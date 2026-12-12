import re
from homeassistant.components.image import ImageEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.helpers.aiohttp_client import async_get_clientsession
import aiohttp
from homeassistant.util import dt as dt_util
from .const import DOMAIN

async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = hass.data[DOMAIN][entry.entry_id]
    async_add_entities([
        Top2000Image(hass, coordinator, entry, "albumhoes", "Albumhoes", "nowplaying", "cover_url"),
        Top2000Image(hass, coordinator, entry, "programma", "Programma", "program", "program_image"),
    ])

class Top2000Image(CoordinatorEntity, ImageEntity):
    def __init__(self, hass, coordinator, entry, key, name, source, field):
        CoordinatorEntity.__init__(self, coordinator)
        ImageEntity.__init__(self, hass)
        self.server_url = entry.data["url"].rstrip("/")
        self.source = source
        self.field = field
        self._attr_name = "Top 2000 " + name
        self._attr_unique_id = entry.entry_id + "_image_" + key
        self.entity_id = "image.top_2000_" + key
        self._attr_device_info = {"identifiers": {(DOMAIN, entry.entry_id)}, "name": "Top 2000", "manufacturer": "Quevinsta"}
        self._refresh_url()

    def _refresh_url(self):
        data = (self.coordinator.data or {}).get(self.source, {})
        url = data.get(self.field)
        ident = data.get("cover_id") if self.source == "nowplaying" else None
        self._cover_id = ident if isinstance(ident, str) and re.fullmatch(r"[a-f0-9]{64}", ident) else None
        url = url if isinstance(url, str) and url.startswith("https://") else None
        if self._cover_id:
            url = self.server_url + "/artwork/" + self._cover_id
        if url != self._attr_image_url:
            self._attr_image_url = url
            self._attr_image_last_updated = dt_util.utcnow()

    async def async_image(self):
        # The default ImageEntity URL cache may still hold bytes from an earlier
        # request. Read the immutable server artwork directly and discard a
        # response if the coordinator changed tracks while it was in flight.
        if self.source != "nowplaying":
            return await super().async_image()
        url = self._attr_image_url
        if not url:
            return None
        try:
            async with async_get_clientsession(self.hass).get(
                url, timeout=aiohttp.ClientTimeout(total=8), allow_redirects=False
            ) as response:
                if response.status != 200:
                    return None
                chunks = []
                size = 0
                async for chunk in response.content.iter_chunked(65536):
                    size += len(chunk)
                    if size > 512 * 1024:
                        return None
                    chunks.append(chunk)
                if size > 512 * 1024 or url != self._attr_image_url:
                    return None
                return b"".join(chunks)
        except (aiohttp.ClientError, TimeoutError):
            return None

    @property
    def extra_state_attributes(self):
        return {"top2000_cover_id": self._cover_id} if self._cover_id else {}

    @property
    def available(self):
        return super().available and self.source in (self.coordinator.data or {}) and bool(self._attr_image_url)

    def _handle_coordinator_update(self):
        self._refresh_url()
        super()._handle_coordinator_update()
