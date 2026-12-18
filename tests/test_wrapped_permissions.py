"""Wrapped must respect both now-playing and voting-list entity access."""
import ast
import asyncio
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import Mock, AsyncMock

class ClientError(Exception):
    """Stand-in for the HTTP client exception in the isolated AST test."""


SOURCE = Path(__file__).resolve().parents[1] / "custom_components/top2000/__init__.py"


class WrappedPermissionTests(IsolatedAsyncioTestCase):
    def setUp(self):
        tree = ast.parse(SOURCE.read_text())
        fn = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef)
                  and node.name == "websocket_wrapped")
        fn.decorator_list = []
        self.nowplaying = SimpleNamespace(entity_id="sensor.live", platform="top2000",
                                         unique_id="entry_nowplaying", config_entry_id="entry")
        self.votes = SimpleNamespace(entity_id="sensor.votes", platform="top2000",
                                     unique_id="entry_votes", config_entry_id="entry")
        self.registry = SimpleNamespace(async_get=lambda entity_id:
                                       self.nowplaying if entity_id == "sensor.live" else None)
        self.report = Mock(return_value={"year": 2026, "years": [2026]})
        self.summary = AsyncMock(return_value={"year":2026,"years":[2025,2026],"chart":{"total":2000},"lists":[{"label":"Private"}]})
        self.vote_data = {"ready": True, "lists": []}
        self.hass = SimpleNamespace(data={
            "top2000_timeline": {"entry": SimpleNamespace(state={"history": True})},
            "top2000": {"entry": SimpleNamespace(data={"votes": self.vote_data})},
        })
        self.hass.config_entries = SimpleNamespace(async_get_entry=lambda entry: SimpleNamespace(data={"url":"http://example.test"}))
        namespace = {"ClientError":ClientError,"asyncio":asyncio,"lees_api":self.summary, "async_get_clientsession":lambda hass: None, "DOMAIN": "top2000", "POLICY_READ": "read",
                     "entity_registry": SimpleNamespace(async_get=lambda hass: self.registry,
                         async_entries_for_config_entry=lambda registry, entry: [self.nowplaying, self.votes]),
                     "wrapped_report": self.report}
        exec(compile(ast.Module(body=[fn], type_ignores=[]), str(SOURCE), "exec"), namespace)
        self.endpoint = namespace["websocket_wrapped"]
        self.connection = Mock()
        self.msg = {"id": 1, "entity_id": "sensor.live", "year": 2026}

    async def test_unreadable_entity_not_disclosed(self):
        self.connection.user.permissions.check_entity.return_value = False
        await self.endpoint(self.hass, self.connection, self.msg)
        self.connection.send_error.assert_called_once()
        self.report.assert_not_called()

    async def test_readable_live_does_not_grant_votes(self):
        self.connection.user.permissions.check_entity.side_effect = lambda entity, policy: entity == "sensor.live"
        await self.endpoint(self.hass, self.connection, self.msg)
        self.report.assert_called_once_with({"history": True}, 2026, None)
        self.connection.send_result.assert_called_once_with(1, {"year": 2026, "years":[2026,2025],"chart":{"total":2000},"personal":[]})
        self.assertEqual(self.summary.call_args.kwargs["params"]["votes"],"0")

    async def test_readable_live_and_votes(self):
        self.connection.user.permissions.check_entity.return_value = True
        await self.endpoint(self.hass, self.connection, self.msg)
        self.report.assert_called_once_with({"history": True}, 2026, self.vote_data)
        self.assertEqual(self.summary.call_args.kwargs["params"]["votes"],"1")
        self.assertEqual(self.connection.send_result.call_args.args[1]["personal"],[{"label":"Private"}])

    async def test_old_app_keeps_local_observations(self):
        self.connection.user.permissions.check_entity.return_value = True
        self.summary.side_effect = ClientError("old app")
        await self.endpoint(self.hass, self.connection, self.msg)
        self.connection.send_result.assert_called_once_with(1, {"year":2026,"years":[2026]})

    async def test_artwork_does_not_read_votes_or_history(self):
        self.connection.user.permissions.check_entity.return_value = True
        self.summary.return_value={"year":2026,"position":12,"cover_url":None}
        await self.endpoint(self.hass,self.connection,{**self.msg,"position":12})
        self.report.assert_not_called()
        self.assertEqual(self.summary.call_args.kwargs["params"],{"year":2026,"position":12})
        self.connection.send_result.assert_called_once_with(1,self.summary.return_value)

    async def test_artwork_invalid_identity_rejected(self):
        self.connection.user.permissions.check_entity.return_value = True
        self.summary.return_value={"year":2026,"position":13,"cover_url":None}
        await self.endpoint(self.hass,self.connection,{**self.msg,"position":12})
        self.connection.send_error.assert_called_once()
