import ast
import asyncio
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock

ROOT = Path(__file__).resolve().parents[1] / "custom_components/top2000"
constants = {}
exec((ROOT / "const.py").read_text(), constants)
tree = ast.parse((ROOT / "config_flow.py").read_text())
method = next(n for c in tree.body if isinstance(c, ast.ClassDef) and c.name == "Top2000ConfigFlow"
              for n in c.body if isinstance(n, ast.AsyncFunctionDef) and n.name == "async_step_user")
namespace = dict(constants, asyncio=asyncio, vol=SimpleNamespace(
    Required=lambda key, default: (key, default), Schema=lambda fields: fields))
exec(compile(ast.Module(body=[method], type_ignores=[]), "config_flow.py", "exec"), namespace)


class DiscoveryTest(IsolatedAsyncioTestCase):
    async def run_flow(self, reachable, user_input=None):
        flow = SimpleNamespace(
            _bereikbaar=AsyncMock(side_effect=lambda url: url in reachable),
            async_set_unique_id=AsyncMock(),
            _abort_if_unique_id_configured=lambda: None,
            async_create_entry=lambda **kw: kw,
            async_show_form=lambda **kw: kw,
        )
        result = await namespace["async_step_user"](flow, user_input)
        return result, flow

    async def test_internal_address_priority(self):
        urls = constants["DISCOVERY_URLS"]
        result, flow = await self.run_flow({urls[0], urls[-1]})
        self.assertEqual(result["data"]["url"], urls[0])
        self.assertEqual(flow._bereikbaar.await_count, len(urls))

    async def test_alternate_repository(self):
        url = constants["DISCOVERY_URLS"][1]
        result, _ = await self.run_flow({url})
        self.assertEqual(result["data"]["url"], url)

    async def test_manual_fallback(self):
        result, _ = await self.run_flow(set())
        self.assertIn(("url", constants["DEFAULT_URL"]), result["data_schema"])

    async def test_manual_url(self):
        url = "http://192.0.2.10:5060"
        result, flow = await self.run_flow({url}, {"url": url + "/"})
        self.assertEqual(result["data"]["url"], url)
        flow._bereikbaar.assert_awaited_once_with(url)

    async def test_manual_failure(self):
        result, _ = await self.run_flow(set(), {"url": "http://192.0.2.10:5060"})
        self.assertEqual(result["errors"]["base"], "cannot_connect")
