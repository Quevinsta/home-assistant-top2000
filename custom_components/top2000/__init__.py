from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from datetime import timedelta
import asyncio
from aiohttp import ClientResponseError, ClientError
import logging
import json
from pathlib import Path
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.auth.permissions.const import POLICY_READ
import voluptuous as vol
from homeassistant.components.http import StaticPathConfig
from homeassistant.helpers import entity_registry
from homeassistant.helpers.storage import Store
from .const import DOMAIN, CONF_SHOW_CONTROL_CENTER, CONF_ALLOW_NON_ADMIN, CONF_FESTIVE_THEME, CONF_FESTIVE_ANIMATIONS, CONF_FESTIVE_PREVIEW, CONF_CUSTOM_SIDEBAR_ICON
from .api import lees_api
from .discover import DailyTrackCache
from .favorites import clean_lists, events as favorite_events
from .drafts import get_draft, update_draft
from .recent import RecentHistory, listening_summary
from .companion import companion_summary, personal_day, personal_status

_LOGGER = logging.getLogger(__name__)
VERSION = json.loads(Path(__file__).with_name("manifest.json").read_text(encoding="utf-8"))["version"]

async def async_setup(hass, config):
    """Make app and CC icons available before the server connection is needed."""
    await async_register_sidebar_icons(hass)
    return True


async def async_setup_entry(hass, entry):
    # Also retry if the initial static registration failed. The app sidebar
    # icon must remain independent of CC visibility and server availability.
    await async_register_sidebar_icons(hass)
    if not hass.data.get("top2000_ranking_ws"):
        websocket_api.async_register_command(hass, websocket_ranking)
        hass.data["top2000_ranking_ws"] = True
    if not hass.data.get("top2000_favorites_ws"):
        websocket_api.async_register_command(hass, websocket_favorites)
        hass.data["top2000_favorites_ws"] = True
    if not hass.data.get("top2000_draft_ws"):
        websocket_api.async_register_command(hass, websocket_draft)
        hass.data["top2000_draft_ws"] = True
    if not hass.data.get("top2000_timeline_ws"):
        websocket_api.async_register_command(hass, websocket_timeline)
        hass.data["top2000_timeline_ws"] = True
    if not hass.data.get("top2000_companion_ws"):
        websocket_api.async_register_command(hass, websocket_companion)
        hass.data["top2000_companion_ws"] = True
    sessie = async_get_clientsession(hass)
    url = entry.data["url"].rstrip("/")

    from .votes import VoteEvents
    vote_events = VoteEvents(hass, entry.entry_id)
    await vote_events.load()
    favorite_store = Store(hass, 1, "top2000_favorites_" + entry.entry_id)
    favorite_data = await favorite_store.async_load() or {"lists": [], "sent": []}
    favorite_lock = asyncio.Lock()
    favorites = {"store": favorite_store, "data": favorite_data, "lock": favorite_lock}
    draft_store = Store(hass, 1, "top2000_drafts_" + entry.entry_id, private=True)
    drafts = {"store": draft_store, "data": await draft_store.async_load() or {}, "lock": asyncio.Lock()}
    ranking_store = Store(hass, 1, "top2000_ranking_events_" + entry.entry_id)
    ranking_sent = set(await ranking_store.async_load() or [])

    recent = RecentHistory(Store(hass, 1, "top2000_recent_" + entry.entry_id))
    await recent.load()

    daily = DailyTrackCache()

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
        live = gegevens.get("nowplaying")
        if live is not None:
            try:
                await recent.update(live)
            except OSError:
                _LOGGER.warning("Recente nummers konden niet worden opgeslagen")
            live.update(recent.ranking_snapshot(live))
            live.pop("preceding_rankings", None)  # Internal display input; avoid duplicating recorder attributes.
            live["recent_tracks"] = recent.completed_display(3)
            live["recent_tracks_extended"] = recent.completed_display()
            live["timeline_count"] = len(recent.state["timeline"])
            live["timeline_year"] = (recent.state.get("current") or {}).get("year")
        # Optional historical lookup: never block normal radio polling on a failure.
        if live is not None:
            snapshot = await daily.get(sessie, url, live.get("list_year"), live.get("phase"))
            if snapshot:
                gegevens["daily_track"] = snapshot
        votes = gegevens.get("votes")
        if votes is not None and votes.get("ready"):
            votes["observed_completed"] = listening_summary(
                recent.state, votes.get("lists", []), votes.get("year"))
        await vote_events.update(gegevens)
        async with favorite_lock:
            data = favorites["data"]
            live = gegevens.get("nowplaying", {})
            sent = set(data.get("sent", []))
            if live.get("ranking_active") and type(live.get("list_year")) is int:
                sent = {x for x in sent if x.startswith(str(live["list_year"]) + ":")}
            pending = []
            for event in favorite_events(data["lists"], live):
                ident = f"{event['year']}:{event['list_id']}:{event['position']}:{event['distance']}"
                if ident not in sent:
                    sent.add(ident)
                    pending.append(event)
            if pending:
                updated = {**data, "sent": sorted(sent)}
                try:
                    await favorite_store.async_save(updated)
                except OSError:
                    _LOGGER.warning("Favorietenmeldingen konden niet worden opgeslagen")
                else:
                    favorites["data"] = updated
                    for event in pending:
                        hass.bus.async_fire("top2000_favoriet", {**event, "entry_id": entry.entry_id})
        health = gegevens.get("health", {})
        imported = health.get("auto_imported_year")
        if (type(imported) is int and health.get("list_year") == imported
                and health.get("database_loaded") is True and imported not in ranking_sent):
            await ranking_store.async_save(sorted(ranking_sent | {imported}))
            ranking_sent.add(imported)
            hass.bus.async_fire("top2000_ranglijst_geimporteerd",
                                {"year": imported, "entry_id": entry.entry_id})
        return gegevens

    coordinator = DataUpdateCoordinator(hass, _LOGGER, name=DOMAIN,
        update_method=ophalen, update_interval=timedelta(seconds=10))
    await coordinator.async_config_entry_first_refresh()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = coordinator
    hass.data.setdefault("top2000_favorites", {})[entry.entry_id] = favorites
    hass.data.setdefault("top2000_drafts", {})[entry.entry_id] = drafts
    hass.data.setdefault("top2000_timeline", {})[entry.entry_id] = recent
    await hass.config_entries.async_forward_entry_setups(entry, ["sensor", "switch", "binary_sensor", "image", "calendar"])
    try:
        if not hass.data.get("top2000_cards_static"):
            await hass.http.async_register_static_paths([
                StaticPathConfig("/top2000-cards.js", str(Path(__file__).with_name("cards.js")), False),
                StaticPathConfig("/top2000-artwork-fallback.png", str(Path(__file__).with_name("brand") / "icon.png"), True)
            ])
            hass.data["top2000_cards_static"] = True
        frontend.add_extra_js_url(hass, f"/top2000-cards.js?v={VERSION}")
    except Exception:
        _LOGGER.exception("Top 2000-dashboardkaarten konden niet worden geregistreerd")
    entry.async_on_unload(entry.add_update_listener(async_update_options))
    await async_sync_panel(hass)
    return True

async def async_update_options(hass, entry):
    await async_sync_panel(hass)

async def async_register_sidebar_icons(hass):
    """Install the local icon set independently of the dashboard cards."""
    lock = hass.data.setdefault("top2000_sidebar_icons_lock", asyncio.Lock())
    async with lock:
        if hass.data.get("top2000_sidebar_icons_loaded"):
            return True
        try:
            if not hass.data.get("top2000_sidebar_icons_static"):
                await hass.http.async_register_static_paths([
                    StaticPathConfig("/top2000-sidebar-icons.js", str(Path(__file__).with_name("sidebar-icons.js")), False)
                ])
                hass.data["top2000_sidebar_icons_static"] = True
            frontend.add_extra_js_url(hass, f"/top2000-sidebar-icons.js?v={VERSION}")
            hass.data["top2000_sidebar_icons_loaded"] = True
            return True
        except Exception:
            _LOGGER.warning("Top 2000-icoon kon niet worden geregistreerd; standaard dashboardicoon wordt gebruikt", exc_info=True)
            return False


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
                    entities["albumhoes"] = register.async_get_entity_id("image", DOMAIN, entry_id + "_image_albumhoes")
                    festive = {
                        "home_dashboard_path": entry.options.get("home_dashboard_path", ""),
                        "festive_theme": entry.options.get(CONF_FESTIVE_THEME, True),
                        "festive_animations": entry.options.get(CONF_FESTIVE_ANIMATIONS, True),
                        "festive_preview": entry.options.get(CONF_FESTIVE_PREVIEW, "auto"),
                    }
                    use_custom_icon = entry.options.get(CONF_CUSTOM_SIDEBAR_ICON, True)
                    icon = "top2000:control-center" if use_custom_icon and await async_register_sidebar_icons(hass) else "mdi:view-dashboard-outline"
                    candidates[entry_id] = (entities, not entry.options.get(CONF_ALLOW_NON_ADMIN, False), festive, icon)
            owner = hass.data.get("top2000_panel_owner")
            exists = frontend.async_panel_exists(hass, "top2000-control")
            if (exists and owner in candidates
                    and hass.data.get("top2000_panel_require_admin", True) == candidates[owner][1]
                    and hass.data.get("top2000_panel_festive") == candidates[owner][2]
                    and hass.data.get("top2000_panel_entities") == candidates[owner][0]
                    and hass.data.get("top2000_panel_icon") == candidates[owner][3]):
                return
            if exists and owner is None:
                return
            if exists:
                frontend.async_remove_panel(hass, "top2000-control")
            previous_owner = owner
            hass.data.pop("top2000_panel_owner", None)
            hass.data.pop("top2000_panel_require_admin", None)
            hass.data.pop("top2000_panel_festive", None)
            hass.data.pop("top2000_panel_entities", None)
            hass.data.pop("top2000_panel_icon", None)
            if not candidates:
                return
            owner = previous_owner if previous_owner in candidates else next(iter(candidates))
            entities, require_admin, festive, icon = candidates[owner]
            if not hass.data.get("top2000_panel_static"):
                await hass.http.async_register_static_paths([
                    StaticPathConfig("/top2000-panel.js", str(Path(__file__).with_name("panel.js")), False)
                ])
                hass.data["top2000_panel_static"] = True
            await panel_custom.async_register_panel(
                hass, frontend_url_path="top2000-control",
                webcomponent_name="top2000-panel", sidebar_title="Top 2000 Control Center",
                sidebar_icon=icon, module_url=f"/top2000-panel.js?v={VERSION}",
                config={"entities": entities, "version": VERSION, **festive}, require_admin=require_admin)
            hass.data["top2000_panel_owner"] = owner
            hass.data["top2000_panel_require_admin"] = require_admin
            hass.data["top2000_panel_festive"] = festive
            hass.data["top2000_panel_entities"] = entities
            hass.data["top2000_panel_icon"] = icon
        except Exception:
            _LOGGER.exception("Top 2000-zijbalk kon niet worden bijgewerkt")

async def async_unload_entry(hass, entry):
    gelukt = await hass.config_entries.async_unload_platforms(entry, ["sensor", "switch", "binary_sensor", "image", "calendar"])
    if gelukt:
        hass.data[DOMAIN].pop(entry.entry_id, None)
        hass.data.get("top2000_favorites", {}).pop(entry.entry_id, None)
        hass.data.get("top2000_drafts", {}).pop(entry.entry_id, None)
        hass.data.get("top2000_timeline", {}).pop(entry.entry_id, None)
        await async_sync_panel(hass)
    return gelukt


@websocket_api.websocket_command({
    vol.Required("type"): "top2000/ranking",
    vol.Required("entity_id"): str,
    vol.Optional("query", default=""): vol.All(str, vol.Length(max=120)),
    vol.Optional("insights", default=False): bool,
    vol.Optional("live_insights", default=False): bool,
    vol.Optional("facts_position"): vol.All(int, vol.Range(min=1, max=2000)),
    vol.Optional("day_planning", default=False): bool,
    vol.Optional("day"): vol.All(int, vol.Range(min=0, max=6)),
    vol.Optional("artist"): vol.All(str, vol.Length(min=1, max=160)),
    vol.Optional("track_title"): vol.All(str, vol.Length(min=1, max=300)),
    vol.Optional("track_artist"): vol.All(str, vol.Length(min=1, max=300)),
    vol.Optional("year"): vol.All(int, vol.Range(min=1999, max=2100)),
    vol.Optional("offset", default=0): vol.All(int, vol.Range(min=0, max=2000)),
})
@websocket_api.async_response
async def websocket_ranking(hass, connection, msg):
    entity_id = msg["entity_id"]
    registry = entity_registry.async_get(hass)
    entity = registry.async_get(entity_id)
    if not connection.user.permissions.check_entity(entity_id, POLICY_READ) or entity is None or entity.platform != DOMAIN or not entity.unique_id.endswith("_nowplaying"):
        connection.send_error(msg["id"], "unauthorized", "Geen toegang tot deze ranglijst")
        return
    entry = hass.config_entries.async_get_entry(entity.config_entry_id)
    if entry is None or entry.entry_id not in hass.data.get(DOMAIN, {}):
        connection.send_error(msg["id"], "not_found", "Top 2000 niet geladen")
        return
    try:
        if msg.get("live_insights"):
            coordinator = hass.data[DOMAIN][entry.entry_id]
            live = (coordinator.data or {}).get("nowplaying", {})
            year, played = live.get("list_year"), live.get("ranking_played")
            if not live.get("ranking_active") or type(year) is not int or type(played) is not int:
                connection.send_result(msg["id"], None)
                return
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "live-insights", params={"year":year, "played":played})
        elif "facts_position" in msg:
            if "year" not in msg:
                raise ValueError("Editie ontbreekt")
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "music-facts", timeout=12, params={"year":msg["year"], "position":msg["facts_position"]})
            if result["year"] != msg["year"] or result["position"] != msg["facts_position"]:
                raise ValueError("Onjuiste notering")
        elif msg.get("day_planning"):
            params = {"offset": msg["offset"]}
            if "day" in msg:
                params["day"] = msg["day"]
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "day-planning", params=params)
        elif "track_artist" in msg or "track_title" in msg:
            if "track_artist" not in msg or "track_title" not in msg:
                raise ValueError("Artiest of titel ontbreekt")
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "track-history",
                                    params={"artist": msg["track_artist"], "title": msg["track_title"]})
        elif "artist" in msg:
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "artist-insights", params={"artist": msg["artist"]})
        elif msg.get("insights"):
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "insights", limiet=1024*1024, params={"year": msg["year"]} if "year" in msg else {})
        else:
            result = await lees_api(async_get_clientsession(hass), entry.data["url"].rstrip("/"), "ranking", params={"q": msg["query"], "offset": msg["offset"]})
    except ClientResponseError as error:
        code = "ranking_missing" if error.status == 404 else "ranking_unavailable"
        _LOGGER.warning("Top 2000 ranglijst: HTTP-status %s", error.status)
        connection.send_error(msg["id"], code, "Ranglijst niet beschikbaar")
        return
    except asyncio.TimeoutError:
        connection.send_error(msg["id"], "ranking_timeout", "Server reageert niet")
        return
    except (ValueError, TypeError):
        _LOGGER.warning("Top 2000 ranglijst: ongeldig API-antwoord")
        connection.send_error(msg["id"], "ranking_invalid", "Ongeldig API-antwoord")
        return
    except ClientError:
        connection.send_error(msg["id"], "ranking_unavailable", "Server niet bereikbaar")
        return
    except Exception as error:
        _LOGGER.warning("Top 2000 ranglijst: %s", type(error).__name__)
        connection.send_error(msg["id"], "ranking_unavailable", "Ranglijst niet beschikbaar")
        return
    connection.send_result(msg["id"], result)





@websocket_api.websocket_command({
    vol.Required("type"): "top2000/companion",
    vol.Required("entity_id"): str,
    vol.Optional("vote_id"): vol.All(str, vol.Length(max=64)),
    vol.Optional("favorite_id"): vol.All(str, vol.Length(max=64)),
    vol.Optional("year"): vol.All(int, vol.Range(min=1999, max=2100)),
    vol.Optional("position"): vol.All(int, vol.Range(min=1, max=2000)),
    vol.Optional("status_only", default=False): bool,
    vol.Optional("planning_filter"): vol.In(["personal", "votes", "favorites"]),
    vol.Optional("day"): vol.All(int, vol.Range(min=0, max=6)),
    vol.Optional("offset", default=0): vol.All(int, vol.Range(min=0, max=2000)),
})
@websocket_api.async_response
async def websocket_companion(hass, connection, msg):
    entity_id = msg["entity_id"]
    registry = entity_registry.async_get(hass)
    entity = registry.async_get(entity_id)
    if (entity is None or entity.platform != DOMAIN or not entity.unique_id.endswith("_nowplaying")
            or not connection.user.permissions.check_entity(entity_id, POLICY_READ)):
        connection.send_error(msg["id"], "unauthorized", "Geen toegang")
        return
    entry = hass.config_entries.async_get_entry(entity.config_entry_id)
    coordinator = hass.data.get(DOMAIN, {}).get(entity.config_entry_id)
    if entry is None or coordinator is None:
        connection.send_error(msg["id"], "not_found", "Integratie niet geladen")
        return
    try:
        url = entry.data["url"].rstrip("/")
        session = async_get_clientsession(hass)
        if "position" in msg:
            cover = await lees_api(session, url, "companion-artwork", params={"year":msg["year"], "position":msg["position"]})
            if cover["year"] != msg["year"] or cover["position"] != msg["position"]:
                raise ValueError("Ongeldige hoes")
            if not connection.user.permissions.check_entity(entity_id, POLICY_READ):
                raise ValueError("Geen toegang")
            connection.send_result(msg["id"], cover)
            return
        status_only = msg.get("status_only", False)
        schedule = None if status_only else await lees_api(session, url, "companion-schedule", limiet=2*1024*1024)
        if not connection.user.permissions.check_entity(entity_id, POLICY_READ):
            raise ValueError("Geen toegang")
        data = coordinator.data or {}
        vote_entity = next((e for e in entity_registry.async_entries_for_config_entry(registry, entity.config_entry_id)
                            if e.platform == DOMAIN and e.unique_id.endswith("_votes")), None)
        votes = data.get("votes") if vote_entity and connection.user.permissions.check_entity(vote_entity.entity_id, POLICY_READ) else None
        favorite_state = hass.data.get("top2000_favorites", {}).get(entity.config_entry_id)
        favorites = favorite_state["data"]["lists"] if favorite_state else []
        history = hass.data.get("top2000_timeline", {}).get(entity.config_entry_id)
        live = data.get("nowplaying", {})
        observed = history.state if history else {}
        if status_only:
            result = personal_status(votes, favorites, live)
        elif "planning_filter" in msg:
            result = personal_day(schedule, votes, favorites, observed, live, msg["planning_filter"], msg.get("day"), msg.get("offset", 0))
        else:
            result = companion_summary(schedule, votes, favorites, observed, live,
                                       msg.get("vote_id"), msg.get("favorite_id"))
        connection.send_result(msg["id"], result)
    except (ClientError, asyncio.TimeoutError, ValueError, TypeError, KeyError):
        connection.send_error(msg["id"], "companion_unavailable", "Companion niet beschikbaar")


@websocket_api.websocket_command({
    vol.Required("type"): "top2000/favorites",
    vol.Required("entity_id"): str,
    vol.Optional("lists"): list,
    vol.Optional("revision"): int,
})
@websocket_api.async_response
async def websocket_favorites(hass, connection, msg):
    entity_id = msg["entity_id"]
    entity = entity_registry.async_get(hass).async_get(entity_id)
    if entity is None or entity.platform != DOMAIN or not entity.unique_id.endswith("_nowplaying") or not connection.user.permissions.check_entity(entity_id, POLICY_READ):
        connection.send_error(msg["id"], "unauthorized", "Geen toegang")
        return
    state = hass.data.get("top2000_favorites", {}).get(entity.config_entry_id)
    if state is None:
        connection.send_error(msg["id"], "not_found", "Integratie niet geladen")
        return
    async with state["lock"]:
        if "lists" in msg:
            if not connection.user.is_admin:
                connection.send_error(msg["id"], "unauthorized", "Alleen beheerders kunnen wijzigen")
                return
            try:
                if msg.get("revision") != state["data"].get("revision", 0):
                    connection.send_error(msg["id"], "conflict", "Lijst gewijzigd; vernieuw eerst")
                    return
                lists = clean_lists(msg["lists"])
                updated = {**state["data"], "lists": lists, "revision": state["data"].get("revision", 0) + 1}
                await state["store"].async_save(updated)
                state["data"] = updated
            except (ValueError, TypeError, AttributeError, OSError):
                connection.send_error(msg["id"], "invalid", "Favorieten niet opgeslagen")
                return
        history = hass.data.get("top2000_timeline", {}).get(entity.config_entry_id)
        coordinator = hass.data.get(DOMAIN, {}).get(entity.config_entry_id)
        live = (coordinator.data or {}).get("nowplaying", {}) if coordinator else {}
        observed = listening_summary(history.state, state["data"]["lists"],
                                     live.get("year"), favorites=True) if history else {}
        connection.send_result(msg["id"], {"lists": state["data"]["lists"],
            "revision": state["data"].get("revision", 0), "observed_completed": observed})


@websocket_api.websocket_command({
    vol.Required("type"): "top2000/draft",
    vol.Required("entity_id"): str,
    vol.Required("year"): vol.All(int, vol.Range(min=1999, max=2100)),
    vol.Optional("tracks"): vol.All(list, vol.Length(max=35)),
    vol.Optional("revision"): vol.All(int, vol.Range(min=0)),
})
@websocket_api.async_response
async def websocket_draft(hass, connection, msg):
    entity_id = msg["entity_id"]
    entity = entity_registry.async_get(hass).async_get(entity_id)
    if (entity is None or entity.platform != DOMAIN
            or not entity.unique_id.endswith("_nowplaying")
            or not connection.user.permissions.check_entity(entity_id, POLICY_READ)):
        connection.send_error(msg["id"], "unauthorized", "Geen toegang")
        return
    state = hass.data.get("top2000_drafts", {}).get(entity.config_entry_id)
    coordinator = hass.data.get(DOMAIN, {}).get(entity.config_entry_id)
    if state is None or coordinator is None:
        connection.send_error(msg["id"], "not_found", "Integratie niet geladen")
        return
    user_id, year = connection.user.id, msg["year"]
    # Allow reading a previously prepared edition, but never edits to a different
    # edition than the currently configured countdown.
    active_year = (coordinator.data or {}).get("countdown", {}).get("year")
    async with state["lock"]:
        if "tracks" in msg:
            if type(active_year) is not int or year != active_year:
                connection.send_error(msg["id"], "edition_changed", "Editie gewijzigd; vernieuw eerst")
                return
            try:
                updated = update_draft(state["data"], user_id, year, msg.get("revision"), msg["tracks"])
                await state["store"].async_save(updated)
                state["data"] = updated
            except RuntimeError:
                connection.send_error(msg["id"], "conflict", "Lijst gewijzigd; vernieuw eerst")
                return
            except (ValueError, TypeError, OSError):
                connection.send_error(msg["id"], "invalid", "Stemlijst niet opgeslagen")
                return
        connection.send_result(msg["id"], get_draft(state["data"], user_id, year))


@websocket_api.websocket_command({
    vol.Required("type"): "top2000/timeline",
    vol.Required("entity_id"): str,
    vol.Optional("offset", default=0): vol.All(int, vol.Range(min=0, max=2000)),
})
@websocket_api.async_response
async def websocket_timeline(hass, connection, msg):
    entity_id = msg["entity_id"]
    entity = entity_registry.async_get(hass).async_get(entity_id)
    if (entity is None or entity.platform != DOMAIN
            or not entity.unique_id.endswith("_nowplaying")
            or not connection.user.permissions.check_entity(entity_id, POLICY_READ)):
        connection.send_error(msg["id"], "unauthorized", "Geen toegang")
        return
    history = hass.data.get("top2000_timeline", {}).get(entity.config_entry_id)
    if history is None:
        connection.send_error(msg["id"], "not_found", "Integratie niet geladen")
        return
    connection.send_result(msg["id"], history.page(msg["offset"]))
