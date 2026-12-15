"""Exercise sidebar lifecycle with mocked Home Assistant frontend APIs."""
import ast
import json
import asyncio
from pathlib import Path
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock

SOURCE = Path(__file__).resolve().parents[1] / "custom_components/top2000/__init__.py"


class SidebarTests(IsolatedAsyncioTestCase):
    def setUp(self):
        self.entries = {"a": SimpleNamespace(entry_id="a", options={})}
        self.panels = set()
        self.frontend = SimpleNamespace(
            async_panel_exists=lambda hass, path: path in self.panels,
            add_extra_js_url=Mock(),
            async_remove_panel=Mock(side_effect=lambda hass, path: self.panels.remove(path)),
        )

        async def register(hass, **kwargs):
            self.panels.add(kwargs["frontend_url_path"])

        self.register = AsyncMock(side_effect=register)
        self.hass = SimpleNamespace(
            data={"top2000": {"a": object()}},
            config_entries=SimpleNamespace(async_get_entry=self.entries.get),
            http=SimpleNamespace(async_register_static_paths=AsyncMock()),
        )
        registry = SimpleNamespace(async_get_entity_id=lambda platform, domain, uid: platform + "." + uid)
        tree = ast.parse(SOURCE.read_text())
        selected = [node for node in tree.body if isinstance(node, ast.AsyncFunctionDef)
                    and node.name in ("async_setup", "async_register_sidebar_icons", "async_sync_panel", "async_update_options", "async_unload_entry")]
        namespace = dict(VERSION=json.loads(SOURCE.with_name('manifest.json').read_text())['version'], asyncio=asyncio, DOMAIN="top2000", CONF_SHOW_CONTROL_CENTER="show_control_center", CONF_ALLOW_NON_ADMIN="allow_non_admin",
                         CONF_CUSTOM_SIDEBAR_ICON="custom_sidebar_icon", CONF_FESTIVE_THEME="festive_theme", CONF_FESTIVE_ANIMATIONS="festive_animations", CONF_FESTIVE_PREVIEW="festive_preview",
                         frontend=self.frontend, panel_custom=SimpleNamespace(async_register_panel=self.register),
                         entity_registry=SimpleNamespace(async_get=lambda hass: registry),
                         StaticPathConfig=lambda *args: args, Path=Path, __file__=str(SOURCE), _LOGGER=Mock())
        exec(compile(ast.Module(body=selected, type_ignores=[]), str(SOURCE), "exec"), namespace)
        self.setup = namespace["async_setup"]
        self.icons = namespace["async_register_sidebar_icons"]
        self.sync = namespace["async_sync_panel"]
        self.update = namespace["async_update_options"]
        self.unload = namespace["async_unload_entry"]

    async def test_app_icon_registration_without_connected_entry_or_cc(self):
        self.hass.data["top2000"].clear()
        self.assertTrue(await self.setup(self.hass, {}))
        self.assertTrue(self.hass.data["top2000_sidebar_icons_loaded"])
        self.frontend.add_extra_js_url.assert_called_once()
        await self.sync(self.hass)
        self.register.assert_not_awaited()
        self.hass.data["top2000"]["a"] = object()
        self.entries["a"].options = {"show_control_center": False}
        await self.sync(self.hass)
        self.frontend.add_extra_js_url.assert_called_once()
        self.assertFalse(self.panels)

    async def test_initial_icon_failure_keeps_integration_setup_available(self):
        self.frontend.add_extra_js_url.side_effect = RuntimeError("Not ready")
        self.assertTrue(await self.setup(self.hass, {}))
        self.assertFalse(self.hass.data.get("top2000_sidebar_icons_loaded", False))
        self.frontend.add_extra_js_url.side_effect = None
        self.assertTrue(await self.icons(self.hass))
        self.hass.http.async_register_static_paths.assert_awaited_once()

    async def test_concurrent_icon_setup_registers_once(self):
        results = await asyncio.gather(self.icons(self.hass), self.icons(self.hass))
        self.assertEqual(results, [True, True])
        self.frontend.add_extra_js_url.assert_called_once()
        self.hass.http.async_register_static_paths.assert_awaited_once()

    def test_native_app_config_retains_ingress_and_admin_access(self):
        import yaml
        config = yaml.safe_load((SOURCE.parents[2] / "top2000/config.yaml").read_text())
        self.assertIn(config["slug"], ("top2000", "top2000_beta"))
        self.assertEqual(config["panel_title"], "Top 2000 App (Beta)" if config["slug"] == "top2000_beta" else "Top 2000 App")
        self.assertEqual(config["panel_icon"], "top2000:app")
        self.assertTrue(config["ingress"])
        self.assertEqual(config["ingress_entry"], "beheer")
        self.assertEqual(config["ingress_port"], 5060)
        self.assertTrue(config.get("panel_admin", True))

    async def test_default_and_toggle(self):
        await self.sync(self.hass)
        self.assertIn("top2000-control", self.panels)
        version = json.loads(SOURCE.with_name("manifest.json").read_text())["version"]
        self.assertEqual(self.register.call_args.kwargs["config"]["version"], version)
        self.assertEqual(self.register.call_args.kwargs["module_url"], f"/top2000-panel.js?v={version}")
        self.assertTrue(self.register.call_args.kwargs["require_admin"])
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "top2000:control-center")
        self.frontend.add_extra_js_url.assert_called_once_with(self.hass, f"/top2000-sidebar-icons.js?v={version}")
        paths = [call.args[0][0][0] for call in self.hass.http.async_register_static_paths.await_args_list]
        self.assertEqual(paths, ["/top2000-sidebar-icons.js", "/top2000-panel.js"])
        self.entries["a"].options = {"show_control_center": False}
        await self.update(self.hass, self.entries["a"])
        self.assertFalse(self.panels)
        self.assertIn("a", self.hass.data["top2000"])
        self.entries["a"].options = {"show_control_center": True}
        await self.update(self.hass, self.entries["a"])
        self.assertIn("top2000-control", self.panels)
        self.assertEqual(self.hass.http.async_register_static_paths.await_count, 2)

    async def test_switch_sidebar_icon(self):
        self.entries["a"].options = {"custom_sidebar_icon": False}
        await self.sync(self.hass)
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "mdi:view-dashboard-outline")
        self.frontend.add_extra_js_url.assert_not_called()
        self.entries["a"].options = {"custom_sidebar_icon": True}
        await self.update(self.hass, self.entries["a"])
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "top2000:control-center")
        await self.sync(self.hass)
        self.assertEqual(self.register.await_count, 2)
        self.entries["a"].options = {"custom_sidebar_icon": False}
        await self.update(self.hass, self.entries["a"])
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "mdi:view-dashboard-outline")
        self.frontend.add_extra_js_url.assert_called_once()

    async def test_icon_registration_failure_does_not_hide_panel(self):
        self.frontend.add_extra_js_url.side_effect = RuntimeError("Not ready")
        await self.sync(self.hass)
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "mdi:view-dashboard-outline")
        self.assertIn("top2000-control", self.panels)
        self.frontend.add_extra_js_url.side_effect = None
        await self.sync(self.hass)
        self.assertEqual(self.register.call_args.kwargs["sidebar_icon"], "top2000:control-center")
        self.assertEqual(self.hass.http.async_register_static_paths.await_count, 2)

    async def test_disabled_at_startup(self):
        self.entries["a"].options = {"show_control_center": False}
        await self.sync(self.hass)
        self.register.assert_not_awaited()
        self.assertFalse(self.panels)

    async def test_owner_handover_and_unload(self):
        await self.sync(self.hass)
        self.entries["b"] = SimpleNamespace(entry_id="b", options={})
        self.hass.data["top2000"]["b"] = object()
        await self.sync(self.hass)
        self.register.assert_awaited_once()
        self.entries["a"].options = {"show_control_center": False}
        await self.update(self.hass, self.entries["a"])
        self.assertEqual(self.hass.data["top2000_panel_owner"], "b")
        self.hass.config_entries.async_unload_platforms = AsyncMock(return_value=True)
        self.assertTrue(await self.unload(self.hass, self.entries["b"]))
        self.assertFalse(self.panels)
        self.assertIn("a", self.hass.data["top2000"])

    async def test_access_toggle_and_restore(self):
        await self.sync(self.hass)
        self.assertTrue(self.register.call_args.kwargs["require_admin"])
        self.entries["a"].options = {"allow_non_admin": True}
        await self.update(self.hass, self.entries["a"])
        self.assertFalse(self.register.call_args.kwargs["require_admin"])
        self.assertEqual(self.register.await_count, 2)
        await self.sync(self.hass)
        self.assertEqual(self.register.await_count, 2)
        self.entries["a"].options = {"allow_non_admin": False}
        await self.update(self.hass, self.entries["a"])
        self.assertTrue(self.register.call_args.kwargs["require_admin"])
        self.assertEqual(self.hass.http.async_register_static_paths.await_count, 2)

    async def test_disabled_overrides_access(self):
        self.entries["a"].options = {"show_control_center": False, "allow_non_admin": True}
        await self.sync(self.hass)
        self.register.assert_not_awaited()

    async def test_festive_options_refresh_panel(self):
        await self.sync(self.hass)
        config = self.register.call_args.kwargs["config"]
        self.assertTrue(config["festive_theme"])
        self.assertTrue(config["festive_animations"])
        self.assertEqual(config["festive_preview"], "auto")
        self.entries["a"].options = {"festive_theme": False, "festive_animations": False, "festive_preview": "christmas"}
        await self.update(self.hass, self.entries["a"])
        config = self.register.call_args.kwargs["config"]
        self.assertFalse(config["festive_theme"])
        self.assertFalse(config["festive_animations"])
        self.assertEqual(config["festive_preview"], "christmas")
        self.assertEqual(self.register.await_count, 2)
        await self.sync(self.hass)
        self.assertEqual(self.register.await_count, 2)


    async def test_home_path_refreshes_panel(self):
        await self.sync(self.hass)
        self.assertEqual(self.register.call_args.kwargs["config"]["home_dashboard_path"], "")
        self.entries["a"].options = {"home_dashboard_path": "/dashboard-tablet/home"}
        await self.update(self.hass, self.entries["a"])
        self.assertEqual(self.register.call_args.kwargs["config"]["home_dashboard_path"], "/dashboard-tablet/home")
        self.entries["a"].options = {"home_dashboard_path": ""}
        await self.update(self.hass, self.entries["a"])
        self.assertEqual(self.register.call_args.kwargs["config"]["home_dashboard_path"], "")
        self.assertEqual(self.register.await_count, 3)

    def test_home_path_validation(self):
        import re
        tree = ast.parse(SOURCE.with_name("config_flow.py").read_text())
        node = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "valid_home_path")
        namespace = {"re": re}
        exec(compile(ast.Module(body=[node], type_ignores=[]), "<test>", "exec"), namespace)
        valid = namespace["valid_home_path"]
        for path in ("", "/lovelace/home", "/dashboard-tablet/home", "/dashboard_2"):
            self.assertTrue(valid(path), path)
        for path in ("//example.com", "https://example.com", "/../home", "/%2fexample", "/home?x=1", "/home#fragment"):
            self.assertFalse(valid(path), path)
