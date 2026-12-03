from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from datetime import timedelta
import asyncio
import logging
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

async def async_setup_entry(hass, entry):
    sessie = async_get_clientsession(hass)
    url = entry.data["url"].rstrip("/")

    async def ophalen():
        async def lees(pad):
            async with sessie.get(url + "/" + pad, timeout=10) as antwoord:
                antwoord.raise_for_status()
                return await antwoord.json()
        try:
            paden = ("nowplaying", "countdown", "program", "test")
            waarden = await asyncio.gather(*(lees(pad) for pad in paden))
            return dict(zip(paden, waarden))
        except Exception as fout:
            raise UpdateFailed("Top 2000-server niet bereikbaar") from fout

    coordinator = DataUpdateCoordinator(hass, _LOGGER, name=DOMAIN,
        update_method=ophalen, update_interval=timedelta(seconds=10))
    await coordinator.async_config_entry_first_refresh()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor", "switch"])
    return True

async def async_unload_entry(hass, entry):
    gelukt = await hass.config_entries.async_unload_platforms(entry, ["sensor", "switch"])
    if gelukt:
        hass.data[DOMAIN].pop(entry.entry_id, None)
    return gelukt
