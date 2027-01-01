import importlib.util
import pathlib
import unittest

spec = importlib.util.spec_from_file_location("drafts", pathlib.Path(__file__).resolve().parents[1] / "custom_components/top2000/drafts.py")
drafts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(drafts)


class DraftsTest(unittest.TestCase):
    def test_isolation_and_revision(self):
        track = {"artist": "Artist", "title": "Track"}
        data = drafts.update_draft({}, "user-a", 2027, 0, [track])
        self.assertEqual(drafts.get_draft(data, "user-a", 2027)["tracks"], [track])
        self.assertEqual(drafts.get_draft(data, "user-b", 2027)["tracks"], [])
        self.assertEqual(drafts.get_draft(data, "user-a", 2028)["tracks"], [])
        with self.assertRaises(RuntimeError):
            drafts.update_draft(data, "user-a", 2027, 0, [])
        changed = drafts.update_draft(data, "user-a", 2027, 1, [])
        self.assertEqual(drafts.get_draft(changed, "user-a", 2027)["revision"], 2)
        self.assertEqual(drafts.get_draft(changed, "user-a", 2027)["tracks"], [])
        self.assertEqual(drafts.get_draft(data, "user-a", 2027)["tracks"], [track])

    def test_validation(self):
        track = {"artist": " Artist ", "title": "Track", "private": "ignored"}
        self.assertEqual(drafts.clean_draft([track]), [{"artist": "Artist", "title": "Track"}])
        self.assertEqual(drafts.clean_draft([]), [])
        with self.assertRaises(ValueError):
            drafts.clean_draft([track, {"artist": "artist", "title": "TRACK"}])
        with self.assertRaises(ValueError):
            drafts.clean_draft([{"artist": "A", "title": str(i)} for i in range(36)])
        with self.assertRaises(ValueError):
            drafts.clean_draft([{"artist": "A", "title": ""}])


class DraftWebsocketTests(unittest.IsolatedAsyncioTestCase):
    async def test_private_access_and_active_edition(self):
        import ast
        import asyncio
        from types import SimpleNamespace
        from unittest.mock import AsyncMock, Mock

        path = pathlib.Path(__file__).resolve().parents[1] / "custom_components/top2000/__init__.py"
        tree = ast.parse(path.read_text())
        fn = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef) and node.name == "websocket_draft")
        fn.decorator_list = []
        entity = SimpleNamespace(platform="top2000", unique_id="entry_nowplaying", config_entry_id="entry")
        registry = SimpleNamespace(async_get=lambda hass: SimpleNamespace(async_get=lambda entity_id: entity))
        ns = {"entity_registry": registry, "DOMAIN": "top2000", "POLICY_READ": "read",
              "get_draft": drafts.get_draft, "update_draft": drafts.update_draft}
        exec(compile(ast.Module(body=[fn], type_ignores=[]), str(path), "exec"), ns)
        handler = ns["websocket_draft"]
        data = {"store": SimpleNamespace(async_save=AsyncMock()), "lock": asyncio.Lock(), "data": {}}
        hass = SimpleNamespace(data={"top2000_drafts": {"entry": data}, "top2000": {"entry": SimpleNamespace(data={"countdown": {"year": 2027}})}})
        def connection(user, allowed=True):
            return SimpleNamespace(user=SimpleNamespace(id=user, permissions=SimpleNamespace(check_entity=lambda *args: allowed)), send_error=Mock(), send_result=Mock())
        msg = {"id": 1, "entity_id": "sensor.now", "year": 2027}
        first, second = connection("first"), connection("second")
        await handler(hass,first,{**msg,"tracks":[{"artist":"A","title":"B"}],"revision":0})
        first.send_result.assert_called_once_with(1,{"year":2027,"revision":1,"tracks":[{"artist":"A","title":"B"}]})
        await handler(hass,second,msg)
        second.send_result.assert_called_once_with(1,{"year":2027,"revision":0,"tracks":[]})
        denied = connection("denied", False)
        await handler(hass,denied,msg)
        self.assertEqual(denied.send_error.call_args.args[1],"unauthorized")
        await handler(hass,first,{**msg,"year":2026,"tracks":[],"revision":0})
        self.assertEqual(first.send_error.call_args.args[1],"edition_changed")
        await handler(hass,first,{**msg,"tracks":[],"revision":0})
        self.assertEqual(first.send_error.call_args.args[1],"conflict")
        data["store"].async_save.assert_awaited_once()
