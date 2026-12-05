from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from datetime import timedelta
import asyncio
import logging
from pathlib import Path
from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import entity_registry
from .const import DOMAIN, CONF_SHOW_CONTROL_CENTER, CONF_ALLOW_NON_ADMIN
from .api import lees_api

_LOGGER = logging.getLogger(__name__)

async def async_setup_entry(hass, entry):
    sessie = async_get_clientsession(hass)
    url = entry.data["url"].rstrip("/")

    from .votes import VoteEvents
    vote_events = VoteEvents(hass, entry.entry_id)
    await vote_events.load()

    async def ophalen():
        paden = ("nowplaying", "countdown", "program", "test", "health", "votes")
        waarden = await asyncio.gather(
            *(lees_api(sessie, url, pad) for pad in paden),
            return_exceptions=True,
        )
        gegevens = {pad: waarde for pad, waarde in zip(paden, waarden)
                    if isinstance(waarde, dict)}
        if not any(pad in gegevens for pad in paden if pad not in ("health", "votes")):
            raise UpdateFailed("Top 2000-server niet bereikbaar of ongeldig antwoord")
        await vote_events.update(gegevens)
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
        frontend.add_extra_js_url(hass, "/top2000-cards.js?v=0.9.3")
    except Exception:
        _LOGGER.exception("Top 2000-dashboardkaarten konden niet worden geregistreerd")
    entry.async_on_unload(entry.add_update_listener(async_update_options))
    await async_sync_panel(hass)
    return True

async def async_update_options(hass, entry):
    await async_sync_panel(hass)

async def async_sync_panel(hass):
    """Keep the shared panel available for an enabled, loaded entry."""
    lock = hass.data.setdefault("top2000_panel_lock", asyncio.Lock())
    async with lock:
        try:
            active = hass.data.get(DOMAIN, {})
            register = entity_registry.async_get(hass)
            candidates = {}
            for entry_id in active:
                entry = hass.config_entries.async_get_entry(entry_id)
                if entry is None or not entry.options.get(CONF_SHOW_CONTROL_CENTER, True):
                    continue
                entities = {
                    pad: register.async_get_entity_id(
                        "switch" if pad == "testmodus" else "sensor",
                        DOMAIN, entry_id + "_" + pad)
                    for pad in ("nowplaying", "countdown", "program", "test", "testmodus")
                }
                if all(entities.values()):
                    entities["votes"] = register.async_get_entity_id("sensor", DOMAIN, entry_id + "_votes")
                    candidates[entry_id] = (entities, not entry.options.get(CONF_ALLOW_NON_ADMIN, False))
            owner = hass.data.get("top2000_panel_owner")
            exists = frontend.async_panel_exists(hass, "top2000-control")
            if (exists and owner in candidates
                    and hass.data.get("top2000_panel_require_admin", True) == candidates[owner][1]):
                return
            if exists and owner is None:
                return
            if exists:
                frontend.async_remove_panel(hass, "top2000-control")
            previous_owner = owner
            hass.data.pop("top2000_panel_owner", None)
            hass.data.pop("top2000_panel_require_admin", None)
            if not candidates:
                return
            owner = previous_owner if previous_owner in candidates else next(iter(candidates))
            entities, require_admin = candidates[owner]
            if not hass.data.get("top2000_panel_static"):
                await hass.http.async_register_static_paths([
                    StaticPathConfig("/top2000-panel.js", str(Path(__file__).with_name("panel.js")), False)
                ])
                hass.data["top2000_panel_static"] = True
            await panel_custom.async_register_panel(
                hass, frontend_url_path="top2000-control",
                webcomponent_name="top2000-panel", sidebar_title="Top 2000 Control Center",
                sidebar_icon="mdi:radio", module_url="/top2000-panel.js?v=0.9.3",
                config={"entities": entities}, require_admin=require_admin)
            hass.data["top2000_panel_owner"] = owner
            hass.data["top2000_panel_require_admin"] = require_admin
        except Exception:
            _LOGGER.exception("Top 2000-zijbalk kon niet worden bijgewerkt")

async def async_unload_entry(hass, entry):
    gelukt = await hass.config_entries.async_unload_platforms(entry, ["sensor", "switch", "binary_sensor", "image"])
    if gelukt:
        hass.data[DOMAIN].pop(entry.entry_id, None)
        await async_sync_panel(hass)
    return gelukt
