from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from datetime import timedelta
import asyncio
import logging
from pathlib import Path
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import entity_registry
from .const import DOMAIN
from .api import lees_api

_LOGGER = logging.getLogger(__name__)

async def async_setup_entry(hass, entry):
    sessie = async_get_clientsession(hass)
    url = entry.data["url"].rstrip("/")

    async def ophalen():
        paden = ("nowplaying", "countdown", "program", "test", "health")
        waarden = await asyncio.gather(
            *(lees_api(sessie, url, pad) for pad in paden),
            return_exceptions=True,
        )
        gegevens = {pad: waarde for pad, waarde in zip(paden, waarden)
                    if isinstance(waarde, dict)}
        if not any(pad in gegevens for pad in paden if pad != "health"):
            raise UpdateFailed("Top 2000-server niet bereikbaar of ongeldig antwoord")
        return gegevens

    coordinator = DataUpdateCoordinator(hass, _LOGGER, name=DOMAIN,
        update_method=ophalen, update_interval=timedelta(seconds=10))
    await coordinator.async_config_entry_first_refresh()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = coordinator
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor", "switch", "binary_sensor", "image"])
    try:
        if not hass.data.get("top2000_cards_static"):
            await hass.http.async_register_static_paths([
                StaticPathConfig("/top2000-cards.js", str(Path(__file__).with_name("cards.js")), False)
            ])
            hass.data["top2000_cards_static"] = True
        frontend.add_extra_js_url(hass, "/top2000-cards.js?v=0.8.3")
    except Exception:
        _LOGGER.exception("Top 2000-dashboardkaarten konden niet worden geregistreerd")
    try:
        register = entity_registry.async_get(hass)
        entiteiten = {}
        for pad in ("nowplaying", "countdown", "program", "test", "testmodus"):
            platform = "switch" if pad == "testmodus" else "sensor"
            entiteiten[pad] = register.async_get_entity_id(platform, DOMAIN, entry.entry_id + "_" + pad)
        if all(entiteiten.values()) and not frontend.async_panel_exists(hass, "top2000-control"):
            if not hass.data.get("top2000_panel_static"):
                await hass.http.async_register_static_paths([StaticPathConfig("/top2000-panel.js", str(Path(__file__).with_name("panel.js")), False)])
                hass.data["top2000_panel_static"] = True
            await panel_custom.async_register_panel(hass, frontend_url_path="top2000-control",
                webcomponent_name="top2000-panel", sidebar_title="Top 2000 Control Center",
                sidebar_icon="mdi:radio", module_url="/top2000-panel.js?v=0.8.3",
                config={"entities": entiteiten}, require_admin=True)
            hass.data["top2000_panel_owner"] = entry.entry_id
    except Exception:
        _LOGGER.exception("Top 2000-zijbalk kon niet worden toegevoegd")
    return True

async def async_unload_entry(hass, entry):
    gelukt = await hass.config_entries.async_unload_platforms(entry, ["sensor", "switch", "binary_sensor", "image"])
    if gelukt:
        if hass.data.get("top2000_panel_owner") == entry.entry_id:
            frontend.async_remove_panel(hass, "top2000-control")
            hass.data.pop("top2000_panel_owner", None)
        hass.data[DOMAIN].pop(entry.entry_id, None)
    return gelukt
