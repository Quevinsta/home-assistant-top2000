"""Diagnostics must never serialize private or untrusted fields."""
import asyncio
import importlib.util
import json
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = "top2000_diagnostics_test"
package = types.ModuleType(PACKAGE)
package.__path__ = [str(ROOT / "custom_components/top2000")]
package.VERSION = "1.9.0-beta.6"
const = types.ModuleType(PACKAGE + ".const")
const.DOMAIN = "top2000"
with patch.dict(sys.modules, {PACKAGE: package, PACKAGE + ".const": const}):
    spec = importlib.util.spec_from_file_location(PACKAGE + ".diagnostics", ROOT / "custom_components/top2000/diagnostics.py")
    diagnostics = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(diagnostics)


class DiagnosticsTests(unittest.TestCase):
    def test_explicit_allowlist(self):
        private = "PRIVATE_SECRET_123"
        data = {
            "nowplaying": {"year": 2026, "phase": "live", "connected": True,
                           "matched": True, "artist": private, "title": private,
                           "error": private, "cover_url": private, "recent_tracks": [private]},
            "health": {"app_version": "1.9.0-beta.6", "list_year": 2026, "database_loaded": True,
                       "last_contact": private, "error": private, "url": private},
            "program": {"program_available": True, "program_stale": False, "program_error": private},
            "votes": {"lists": [{"label": private, "tracks": [private], "id": private}]},
            "favorites": {"lists": [private]},
            "entity_id": private,
        }
        report = diagnostics.build_report(data, True, "1.9.0-beta.6")
        self.assertNotIn(private, json.dumps(report))
        self.assertEqual(report["broadcast"]["edition"], 2026)
        self.assertTrue(report["api_available"]["votes"])
        self.assertEqual(report["app_version"], "1.9.0-beta.6")
        self.assertEqual(set(report), {"schema_version", "integration_version", "app_version", "coordinator_update_success", "api_available", "broadcast"})

    def test_invalid_values_and_missing_state(self):
        report = diagnostics.build_report({"nowplaying": {"phase": "PRIVATE", "year": True, "connected": "PRIVATE"},
                                           "health": {"app_version": "http://PRIVATE", "list_year": 999999}}, "PRIVATE", "PRIVATE")
        self.assertNotIn("PRIVATE", json.dumps(report))
        self.assertIsNone(report["broadcast"]["edition"])
        self.assertIsNone(report["broadcast"]["phase"])
        self.assertIsNone(report["app_version"])
        self.assertIsNone(report["coordinator_update_success"])
        self.assertFalse(any(diagnostics.build_report(None, None, None)["api_available"].values()))

    def test_hook_does_not_read_config_or_other_instances(self):
        private = "PRIVATE_SECRET"
        entry = types.SimpleNamespace(entry_id="a", data={"url": private}, title=private)
        hass = types.SimpleNamespace(data={"top2000": {
            "a": types.SimpleNamespace(data={"health": {"app_version": "1.9.0-beta.6"}}, last_update_success=False),
            "b": types.SimpleNamespace(data={"health": {"app_version": "9.9.9"}}, last_update_success=True),
        }})
        report = asyncio.run(diagnostics.async_get_config_entry_diagnostics(hass, entry))
        self.assertFalse(report["coordinator_update_success"])
        self.assertEqual(report["app_version"], "1.9.0-beta.6")
        self.assertNotIn(private, json.dumps(report))
        self.assertIsNone(asyncio.run(diagnostics.async_get_config_entry_diagnostics(hass, types.SimpleNamespace(entry_id="missing")))["coordinator_update_success"])
