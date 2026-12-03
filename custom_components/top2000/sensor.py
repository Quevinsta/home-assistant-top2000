from homeassistant.components.sensor import SensorEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from .const import DOMAIN

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([Top2000Sensor(coordinator, entry, pad, naam, entiteit)
        for pad, naam, entiteit in (
            ("nowplaying", "Top 2000 Now Playing", "top_2000_now_playing"),
            ("countdown", "Top 2000 Countdown", "top_2000_countdown"),
            ("program", "NPO Radio 2 Programma", "npo_radio_2_programma"),
            ("test", "Top 2000 Test", "top_2000_test"),
        )])

class Top2000Sensor(CoordinatorEntity, SensorEntity):
    def __init__(self, coordinator, entry, pad, naam, entiteit):
        super().__init__(coordinator)
        self.pad = pad
        self._attr_name = naam
        self._attr_unique_id = entry.entry_id + "_" + pad
        self.entity_id = "sensor." + entiteit
        self._attr_icon = "mdi:radio"

    @property
    def available(self):
        return super().available and self.pad in (self.coordinator.data or {})

    @property
    def native_value(self):
        data = (self.coordinator.data or {}).get(self.pad, {})
        if not data:
            return None
        if self.pad == "countdown":
            return data.get("text")
        if self.pad == "program":
            return "Actief" if data.get("program_available") else "Niet beschikbaar"
        if self.pad == "nowplaying" and not data.get("playing_music"):
            return "Radioprogramma" if data.get("connected") else "Offline"
        return (str(data.get("artist") or "") + " - " + str(data.get("title") or ""))[:255]

    @property
    def extra_state_attributes(self):
        return (self.coordinator.data or {}).get(self.pad, {})
