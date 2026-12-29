import ast
import asyncio
import re
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock
from functools import partial

ROOT = Path(__file__).resolve().parents[1] / "custom_components/top2000"
constants = {}
exec((ROOT / "const.py").read_text(), constants)
tree = ast.parse((ROOT / "config_flow.py").read_text())
methods = [n for c in tree.body if isinstance(c, ast.ClassDef) and c.name == "Top2000ConfigFlow"
           for n in c.body if isinstance(n, ast.AsyncFunctionDef) and n.name in
           ("async_step_user", "async_step_reconfigure", "_server_step")]
namespace = dict(constants, asyncio=asyncio, re=re, supervisor_urls=lambda hass, choice: (), vol=SimpleNamespace(
    Required=lambda key, default: (key, default), Optional=lambda key, default: (key, default),
    Schema=lambda fields: fields), SelectSelector=lambda config: config,
    SelectSelectorConfig=lambda **kw: "selector", SelectSelectorMode=SimpleNamespace(DROPDOWN="dropdown"))
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "installed_app_urls"]+methods, type_ignores=[]), "config_flow.py", "exec"), namespace)


class DiscoveryTest(IsolatedAsyncioTestCase):
    async def run_flow(self, reachable, user_input=None, entry=None, others=(), installed=()):
        manager = SimpleNamespace(async_update_entry=Mock(), async_reload=AsyncMock())
        flow = SimpleNamespace(
            _bereikbaar=AsyncMock(side_effect=lambda url: url in reachable),
            async_set_unique_id=AsyncMock(),
            _abort_if_unique_id_configured=lambda: None,
            async_create_entry=lambda **kw: kw,
            async_show_form=lambda **kw: kw,
            async_abort=lambda **kw: kw,
            _get_reconfigure_entry=lambda: entry,
            _async_current_entries=lambda: list(others),
            hass=SimpleNamespace(config_entries=manager),
        )
        flow._server_step = partial(namespace["_server_step"], flow)
        method = "async_step_reconfigure" if entry else "async_step_user"
        old = namespace["supervisor_urls"]
        namespace["supervisor_urls"] = lambda hass, choice: namespace["installed_app_urls"](installed, choice)
        try:
            result = await namespace[method](flow, user_input)
        finally:
            namespace["supervisor_urls"] = old
        return result, flow

    async def test_internal_address_priority(self):
        urls = constants["STABLE_URLS"]
        result, flow = await self.run_flow(set(urls), {"server_type": "stable"})
        self.assertEqual(result["data"]["url"], urls[0])
        self.assertEqual(flow._bereikbaar.await_count, len(urls))

    async def test_alternate_repository(self):
        url = constants["STABLE_URLS"][1]
        result, _ = await self.run_flow({url}, {"server_type": "stable"})
        self.assertEqual(result["data"]["url"], url)

    async def test_explicit_selection(self):
        result, flow = await self.run_flow(set(constants["STABLE_URLS"]))
        self.assertIn(("server_type", "stable"), result["data_schema"])
        flow._bereikbaar.assert_not_awaited()

    async def test_beta_no_stable_fallback(self):
        stable, beta = constants["STABLE_URLS"][0], constants["BETA_URLS"][0]
        result, _ = await self.run_flow({stable, beta}, {"server_type": "beta"})
        self.assertEqual(result["data"]["url"], beta)
        result, _ = await self.run_flow({stable}, {"server_type": "beta"})
        self.assertEqual(result["errors"]["base"], "cannot_connect")

    async def test_manual_url(self):
        url = "http://192.0.2.10:5060"
        result, flow = await self.run_flow({url}, {"server_type": "external", "url": url + "/"})
        self.assertEqual(result["data"]["url"], url)
        flow._bereikbaar.assert_awaited_once_with(url)

    async def test_manual_failure(self):
        result, _ = await self.run_flow(set(), {"server_type": "external", "url": "http://192.0.2.10:5060"})
        self.assertEqual(result["errors"]["base"], "cannot_connect")

    async def test_reconfigure_preserves_entry(self):
        stable, beta = constants["STABLE_URLS"][0], constants["BETA_URLS"][0]
        entry = SimpleNamespace(entry_id="same", data={"url": stable, "extra": 1})
        result, flow = await self.run_flow({beta}, {"server_type": "beta"}, entry=entry)
        self.assertEqual(result["reason"], "reconfigure_successful")
        flow.hass.config_entries.async_update_entry.assert_called_once_with(
            entry, data={"url": beta, "extra": 1, "server_type": "beta"}, unique_id=beta)
        flow.hass.config_entries.async_reload.assert_awaited_once_with("same")

    async def test_reconfigure_invalid_or_duplicate(self):
        stable, beta = constants["STABLE_URLS"][0], constants["BETA_URLS"][0]
        entry = SimpleNamespace(entry_id="same", data={"url": stable})
        other = SimpleNamespace(entry_id="other", data={"url": beta})
        result, flow = await self.run_flow({beta}, {"server_type": "beta"}, entry=entry, others=[other])
        self.assertEqual(result["errors"]["base"], "already_configured")
        flow.hass.config_entries.async_update_entry.assert_not_called()
        result, flow = await self.run_flow(set(), {"server_type": "beta"}, entry=entry)
        self.assertEqual(result["errors"]["base"], "cannot_connect")
        flow.hass.config_entries.async_reload.assert_not_awaited()

    async def test_reported_beta_hostname(self):
        url = "http://ab2b25ce-top2000-beta:5060"
        result, _ = await self.run_flow({url}, {"server_type": "beta"})
        self.assertEqual(result["data"]["url"], url)

    async def test_supervisor_dynamic_discovery_keeps_channels_separate(self):
        apps = [{"slug":"deadbeef_top2000"}, {"slug":"abc01234_top2000_beta"},
                {"slug":"local_top2000_beta"}, {"slug":"abc01234_other_top2000_beta"},
                {"slug":"malicious.example_top2000_beta"}, {}, None]
        beta = "http://abc01234-top2000-beta:5060"
        stable = "http://deadbeef-top2000:5060"
        self.assertEqual(namespace["installed_app_urls"](apps,"beta"),(beta,"http://local-top2000-beta:5060"))
        self.assertEqual(namespace["installed_app_urls"](apps,"stable"),(stable,))
        result, flow = await self.run_flow({beta,stable},{"server_type":"beta"},installed=apps)
        self.assertEqual(result["data"]["url"],beta)
        self.assertNotIn(stable, [call.args[0] for call in flow._bereikbaar.await_args_list])
        result, _ = await self.run_flow({stable},{"server_type":"beta"},installed=apps)
        self.assertEqual(result["errors"]["base"],"cannot_connect")
        result, _ = await self.run_flow({stable,beta},{"server_type":"stable"},installed=apps)
        self.assertEqual(result["data"]["url"],stable)
