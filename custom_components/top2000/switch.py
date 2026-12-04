from .const import DOMAIN
from homeassistant.components.switch import SwitchEntity

async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Testmodus(entry)])

class Testmodus(SwitchEntity):
    _attr_name = "Top 2000 testmodus"
    _attr_is_on = False
    _attr_icon = "mdi:test-tube"

    def __init__(self, entry):
        self._attr_unique_id = entry.entry_id + "_testmodus"
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Top 2000 Community"}
        self.entity_id = "switch.top_2000_testmodus"

    async def async_turn_on(self, **kwargs):
        self._attr_is_on = True
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs):
        self._attr_is_on = False
        self.async_write_ha_state()
