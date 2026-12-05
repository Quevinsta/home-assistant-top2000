from homeassistant.components.binary_sensor import BinarySensorEntity, BinarySensorDeviceClass
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from .const import DOMAIN

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([VoteBinary(coordinator, entry, distance) for distance in (0,1)])
    async_add_entities([Top2000Binary(coordinator, entry, key, name, field)
        for key, name, field in (
            ("verbonden", "Verbonden", "connected"),
            ("live", "Live", "ranking_active"),
            ("match", "Ranglijstmatch", "matched"),
            ("ranglijst_gereed", "Ranglijst gereed", None),
        )])

class Top2000Binary(CoordinatorEntity, BinarySensorEntity):
    def __init__(self, coordinator, entry, key, name, field):
        super().__init__(coordinator)
        self.field = field
        self._attr_name = "Top 2000 " + name
        self._attr_unique_id = entry.entry_id + "_binary_" + key
        self.entity_id = "binary_sensor.top_2000_" + key
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Top 2000 Community"}
        if key == "verbonden":
            self._attr_device_class = BinarySensorDeviceClass.CONNECTIVITY

    @property
    def available(self):
        return super().available and ("nowplaying" in (self.coordinator.data or {})) and (self.field is not None or "health" in (self.coordinator.data or {}))

    @property
    def is_on(self):
        data = (self.coordinator.data or {}).get("nowplaying", {})
        if self.field is not None:
            value = data.get(self.field)
            return value if isinstance(value, bool) else None
        year, list_year = data.get("year"), data.get("list_year")
        if year is None or list_year is None:
            return None
        health = (self.coordinator.data or {}).get("health", {})
        return year == list_year and health.get("database_loaded") is True

class VoteBinary(CoordinatorEntity, BinarySensorEntity):
    def __init__(self, coordinator, entry, distance):
        super().__init__(coordinator)
        self.distance = distance
        key = "live" if distance == 0 else "op_komst"
        self._attr_name = "Top 2000 Stemlijst " + key.replace("_", " ")
        self._attr_unique_id = entry.entry_id + "_votes_binary_" + key
        self.entity_id = "binary_sensor.top_2000_stemlijst_" + key
    @property
    def available(self):
        return super().available and "votes" in (self.coordinator.data or {})
    @property
    def is_on(self):
        from .votes import alerts
        return any(a["distance"] == self.distance for a in alerts(self.coordinator.data or {}))
