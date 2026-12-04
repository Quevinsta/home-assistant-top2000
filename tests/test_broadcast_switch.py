"""Exercise the switch against simulated coordinator updates without HA."""
import asyncio
import importlib.util
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

class Entity:
    def __init__(self, coordinator):
        self.coordinator = coordinator
    def async_write_ha_state(self):
        pass
    def _handle_coordinator_update(self):
        self.async_write_ha_state()

class Switch:
    pass

class HAError(Exception):
    pass

class TestBroadcastSwitch(unittest.TestCase):
    def setUp(self):
        modules = {}
        for name, attrs in {
            "homeassistant.components.switch": {"SwitchEntity": Switch},
            "homeassistant.helpers.update_coordinator": {"CoordinatorEntity": Entity},
            "homeassistant.exceptions": {"HomeAssistantError": HAError},
            "test_top2000.const": {"DOMAIN": "top2000"},
        }.items():
            modules[name] = types.ModuleType(name)
            modules[name].__dict__.update(attrs)
        spec = importlib.util.spec_from_file_location(
            "test_top2000.switch", Path(__file__).resolve().parents[1] /
            "custom_components/top2000/switch.py")
        module = importlib.util.module_from_spec(spec)
        with patch.dict(sys.modules, modules):
            spec.loader.exec_module(module)
        self.coordinator = types.SimpleNamespace(data={}, last_update_success=True)
        self.switch = module.Testmodus(self.coordinator, types.SimpleNamespace(entry_id="test"))

    def phase(self, phase):
        self.coordinator.data = {"countdown": {"phase": phase}}
        self.switch._handle_coordinator_update()

    def test_transition(self):
        self.phase("countdown")
        asyncio.run(self.switch.async_turn_on())
        self.assertTrue(self.switch._attr_is_on)
        self.phase("live")
        self.assertFalse(self.switch._attr_is_on)
        with self.assertRaises(HAError):
            asyncio.run(self.switch.async_turn_on())
        self.phase("finished")
        self.assertFalse(self.switch._attr_is_on)
        asyncio.run(self.switch.async_turn_on())
        self.assertTrue(self.switch._attr_is_on)

    def test_live_without_ranking(self):
        self.phase("countdown")
        asyncio.run(self.switch.async_turn_on())
        self.coordinator.data = {"nowplaying": {"phase": "live", "ranking_active": False}}
        self.switch._handle_coordinator_update()
        self.assertFalse(self.switch._attr_is_on)

    def test_unknown_or_failed_update(self):
        with self.assertRaises(HAError):
            asyncio.run(self.switch.async_turn_on())
        self.phase("countdown")
        self.coordinator.last_update_success = False
        with self.assertRaises(HAError):
            asyncio.run(self.switch.async_turn_on())
