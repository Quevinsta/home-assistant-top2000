"""Optional calendar of planned favorite broadcasts."""
from datetime import datetime, timedelta
from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .api import lees_api
from .favorites import key

async def async_setup_entry(hass, entry, async_add_entities):
    async_add_entities([FavoritesCalendar(hass, entry)])

class FavoritesCalendar(CalendarEntity):
    _attr_name = "Top 2000 Favorieten"
    _attr_entity_registry_enabled_default = False
    _attr_should_poll = False

    def __init__(self, hass, entry):
        self._hass = hass
        self._entry = entry
        self._attr_unique_id = entry.entry_id + "_favorites_calendar"
        self._cache = []
        self._expires = None
        self._revision = None

    @property
    def event(self):
        from homeassistant.util import dt
        return next((e for e in self._cache if e.end > dt.utcnow()), None)

    async def async_get_events(self, hass, start_date, end_date):
        from homeassistant.util import dt
        state = hass.data["top2000_favorites"][self._entry.entry_id]["data"]
        revision = state.get("revision", 0)
        now = dt.utcnow()
        if self._expires is None or now >= self._expires or revision != self._revision:
            items = [i for row in state["lists"] for i in row["items"]]
            events = []
            if items:
                for offset in range(0, 2000, 50):
                    result = await lees_api(async_get_clientsession(hass), self._entry.data["url"].rstrip("/"), "ranking", params={"offset": offset})
                    if not result["official"]:
                        events = []
                        break
                    for track in result["tracks"]:
                        if not any(key(i["artist"]) == key(track["artist"]) and (not i["title"] or key(i["title"]) == key(track["title"])) for i in items):
                            continue
                        official = track.get("airtime_source") == "official"
                        start = dt.parse_datetime((track.get("broadcast_start") if official else track.get("estimated_time")) or "")
                        if start is None or start.tzinfo is None:
                            continue
                        end = dt.parse_datetime(track.get("broadcast_end") or "") if official else start + timedelta(minutes=1)
                        if end is None or end.tzinfo is None or end <= start:
                            continue
                        description = "Officieel NPO-uurblok; exacte minuut onbekend / Official NPO hour; exact minute unknown" if official else "Geschatte uitzendtijd / Estimated broadcast time"
                        events.append(CalendarEvent(start=start, end=end, summary=f"#{track['position']} {track['artist']} – {track['title']}", description=description))
                    if offset + 50 >= result["total"]:
                        break
            self._cache = sorted(events, key=lambda e: e.start)
            self._expires = now + timedelta(minutes=5)
            self._revision = revision
        return [e for e in self._cache if e.start < end_date and e.end > start_date]
