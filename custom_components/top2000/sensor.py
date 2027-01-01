from homeassistant.components.sensor import SensorEntity, SensorDeviceClass
from homeassistant.util import dt as dt_util
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from .const import DOMAIN
from homeassistant.helpers.entity import EntityCategory

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([Top2000Sensor(coordinator, entry, pad, naam, entiteit)
        for pad, naam, entiteit in (
            ("nowplaying", "Top 2000 Now Playing", "top_2000_now_playing"),
            ("countdown", "Top 2000 Countdown", "top_2000_countdown"),
            ("program", "NPO Radio 2 Programma", "npo_radio_2_programma"),
            ("test", "Top 2000 Test", "top_2000_test"),
            ("daily_track", "Top 2000 Nummer van de dag", "top_2000_nummer_van_de_dag"),
            ("votes", "Top 2000 Mijn stemlijst", "top_2000_stemlijst"),
        )])
    async_add_entities([VoteDetail(coordinator, entry, key, name) for key, name in (("volgende", "Volgende nummer"), ("gepasseerd", "Gepasseerd"), ("resterend", "Resterend"))])
    async_add_entities([Top2000Detail(coordinator, entry, *spec) for spec in DETAILS])

def planning_rank(live, year):
    if live.get("ranking_active") is not True or year != live.get("list_year"):
        return None
    if type(live.get("last_position")) is int:
        rank = live["last_position"]
        return rank if 1 <= rank <= 2000 else None
    if all(live.get(k) is True for k in ("connected", "playing_music", "matched")):
        return live.get("position")
    return None


class Top2000Sensor(CoordinatorEntity, SensorEntity):
    def __init__(self, coordinator, entry, pad, naam, entiteit):
        super().__init__(coordinator)
        self.pad = pad
        self._attr_name = naam
        self._attr_unique_id = entry.entry_id + "_" + pad
        self.entity_id = "sensor." + entiteit
        self._attr_icon = "mdi:radio"
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Quevinsta"}

    @property
    def available(self):
        return super().available and self.pad in (self.coordinator.data or {})

    @property
    def native_value(self):
        data = (self.coordinator.data or {}).get(self.pad, {})
        if not data:
            return None
        if self.pad == "votes":
            return len(data.get("lists", []))
        if self.pad == "countdown":
            return data.get("text")
        if self.pad == "program":
            return "Actief" if data.get("program_available") else "Niet beschikbaar"
        if self.pad == "nowplaying" and not data.get("playing_music"):
            status = data.get("metadata_status")
            if status == "unknown" and data.get("playlist_state") == "program" and data.get("playlist_delayed") is False:
                status = "program"
            return {"unknown": "Nummerinformatie onbekend", "advertisement": "Reclame", "news": "NOS Journaal"}.get(status, "Radioprogramma") if data.get("connected") else "Offline"
        return (str(data.get("artist") or "") + " - " + str(data.get("title") or ""))[:255]

    @property
    def extra_state_attributes(self):
        data = self.coordinator.data or {}
        attrs = dict(data.get(self.pad, {}))
        if self.pad == "votes":
            live = data.get("nowplaying", {})
            rank = planning_rank(live, attrs.get("year")) if attrs.get("ready") else None
            rank = rank if type(rank) is int and 1 <= rank <= 2000 else None
            attrs["current_position"] = rank
            attrs["current_position_live"] = bool(rank is not None and live.get("position") == rank
                and all(live.get(k) is True for k in ("connected", "playing_music", "matched")))
            attrs["ranking_intermission"] = live.get("ranking_intermission") is True
            phase = live.get("phase")
            known = bool(attrs.get("ready"))
            summaries = []
            for vote in attrs.get("lists", []):
                entries = vote.get("tracks", [])
                matched = [t for t in entries if type(t.get("position")) is int and 1 <= t["position"] <= 2000] if known else []
                passed = sum((t["position"] > rank or (live.get("ranking_intermission") and t["position"] == rank)) for t in matched) if rank is not None else 0 if phase == "countdown" and known else None
                upcoming = sorted((t for t in matched if rank is not None and t["position"] < rank or rank is None and phase == "countdown"), key=lambda t: -t["position"])
                summaries.append({
                    "id": vote["id"], "label": vote["label"], "total": len(entries),
                    "matched": len(matched) if known else None,
                    "unmatched": sum(t.get("position") is None and not t.get("ambiguous") for t in entries) if known else None,
                    "ambiguous": sum(bool(t.get("ambiguous")) for t in entries) if known else None,
                    "passed": passed,
                    "progress": round(100 * passed / len(matched)) if passed is not None and matched else None,
                    "next": upcoming[0] if upcoming else None,
                })
            attrs["summaries"] = summaries
        return {**attrs, "top2000_role": self.pad}

# Additional entities share the existing coordinator and never poll independently.
class Top2000Detail(CoordinatorEntity, SensorEntity):
    def __init__(self, coordinator, entry, key, name, source, field, icon, diagnostic=False, unit=None):
        super().__init__(coordinator)
        self.source = source
        self.field = field
        self._attr_name = "Top 2000 " + name
        self._attr_unique_id = entry.entry_id + "_detail_" + key
        self.entity_id = "sensor.top_2000_" + key
        self._attr_icon = icon
        self._attr_native_unit_of_measurement = unit
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Quevinsta"}
        if key == "laatste_contact":
            self._attr_device_class = SensorDeviceClass.TIMESTAMP
        if diagnostic:
            self._attr_entity_category = EntityCategory.DIAGNOSTIC

    @property
    def available(self):
        return super().available and self.source in (self.coordinator.data or {})

    @property
    def native_value(self):
        data = (self.coordinator.data or {}).get(self.source, {})
        value = data.get(self.field)
        if self.field == "progress" and data.get("ranking_progress") is not None:
            value = data["ranking_progress"]
        if self.field == "last_contact":
            parsed = dt_util.parse_datetime(value) if isinstance(value, str) else None
            return parsed if parsed is not None and parsed.tzinfo is not None else None
        if self._attr_native_unit_of_measurement == "%":
            return value if isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value <= 100 else None
        if self.field == "error":
            return str(value)[:255] if value else "Geen fout"
        return (value.strip()[:255] or None) if isinstance(value, str) else value if isinstance(value, (int, float)) else None

DETAILS = (
    ("broadcast_type", "Broadcast type", "nowplaying", "broadcast_type", "mdi:radio-tower"),
    ("artiest", "Artiest", "nowplaying", "artist", "mdi:account-music"),
    ("titel", "Titel", "nowplaying", "title", "mdi:music-note"),
    ("dj", "DJ", "program", "dj_name", "mdi:microphone"),
    ("programma", "Programma", "program", "program_name", "mdi:radio"),
    ("volgende_dj", "Volgende DJ", "program", "next_dj", "mdi:microphone"),
    ("positie", "Positie", "nowplaying", "position", "mdi:format-list-numbered"),
    ("lijstjaar", "Lijstjaar", "nowplaying", "list_year", "mdi:calendar"),
    ("voortgang", "Voortgang", "nowplaying", "progress", "mdi:progress-clock", False, "%"),
    ("laatste_contact", "Laatste contact", "nowplaying", "last_contact", "mdi:clock", True),
    ("matchbetrouwbaarheid", "Matchbetrouwbaarheid", "nowplaying", "match_confidence", "mdi:check-decagram", True, "%"),
    ("api_fout", "API-fout", "nowplaying", "error", "mdi:alert-circle", True),
)

class VoteDetail(CoordinatorEntity, SensorEntity):
    def __init__(self, coordinator, entry, key, name):
        super().__init__(coordinator)
        self.key = key
        self._attr_name = "Top 2000 Stemlijst " + name
        self._attr_unique_id = entry.entry_id + "_votes_" + key
        self.entity_id = "sensor.top_2000_stemlijst_" + key
    @property
    def available(self):
        return super().available and "votes" in (self.coordinator.data or {})
    @property
    def native_value(self):
        data = self.coordinator.data or {}
        v = data.get("votes", {})
        live = data.get("nowplaying", {})
        if not v.get("ready"):
            return None
        rank = planning_rank(live, v.get("year"))
        entries = [t for l in v.get("lists", []) for t in l["tracks"] if type(t.get("position")) is int]
        if type(rank) is not int:
            if live.get("phase") != "countdown":
                return None
            rank = 2001
        upcoming = sorted((t for t in entries if t["position"] < rank), key=lambda t: -t["position"])
        if self.key == "volgende":
            return (upcoming[0]["artist"] + " - " + upcoming[0]["title"])[:255] if upcoming else None
        return len(upcoming) if self.key == "resterend" else sum(t["position"] > rank or (live.get("ranking_intermission") and t["position"] == rank) for t in entries)
