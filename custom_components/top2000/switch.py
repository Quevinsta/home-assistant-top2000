from .const import DOMAIN
from homeassistant.components.switch import SwitchEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.exceptions import HomeAssistantError

async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([Testmodus(hass.data[DOMAIN][entry.entry_id], entry)])

class Testmodus(CoordinatorEntity, SwitchEntity):
    _attr_name = "Top 2000 testmodus"
    _attr_is_on = False
    _attr_icon = "mdi:test-tube"

    def __init__(self, coordinator, entry):
        super().__init__(coordinator)
        self._attr_unique_id = entry.entry_id + "_testmodus"
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Top 2000 Community"}
        self.entity_id = "switch.top_2000_testmodus"

    _attr_extra_state_attributes = {"top2000_role": "testmodus"}

    @property
    def _live(self):
        data = self.coordinator.data or {}
        now = data.get("nowplaying", {})
        return (data.get("countdown", {}).get("phase") == "live"
                or now.get("phase") == "live" or now.get("ranking_active") is True)

    def _handle_coordinator_update(self):
        if self._live:
            self._attr_is_on = False
        super()._handle_coordinator_update()

    async def async_turn_on(self, **kwargs):
        data = self.coordinator.data or {}
        if self._live or not self.coordinator.last_update_success or data.get("countdown", {}).get("phase") not in ("countdown", "finished"):
            raise HomeAssistantError("Testmodus is niet beschikbaar tijdens de uitzending of bij onbekende uitzendfase")
        self._attr_is_on = True
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs):
        self._attr_is_on = False
        self.async_write_ha_state()
