"""Privacy-preserving Home Assistant diagnostics: explicit allowlist only."""
import re

from .const import DOMAIN
from . import VERSION


def _mapping(value):
    return value if isinstance(value, dict) else {}


def _boolean(value):
    return value if type(value) is bool else None


def _year(value):
    return value if type(value) is int and 1999 <= value <= 2100 else None


def _version(value):
    # Reject arbitrary server strings, including URLs and identifiers.
    return value if isinstance(value, str) and re.fullmatch(r"[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}(?:-beta\.[0-9]{1,4})?", value) else None


def build_report(data, update_success, integration_version):
    """Return only bounded technical values; never copy arbitrary dictionaries."""
    data = _mapping(data)
    live = _mapping(data.get("nowplaying"))
    health = _mapping(data.get("health"))
    program = _mapping(data.get("program"))
    phase = live.get("phase")
    return {
        "schema_version": 1,
        "integration_version": _version(integration_version),
        "app_version": _version(health.get("app_version")),
        "coordinator_update_success": _boolean(update_success),
        "api_available": {name: isinstance(data.get(name), dict) for name in
                          ("nowplaying", "countdown", "program", "test", "health", "votes")},
        "broadcast": {
            "phase": phase if phase in ("countdown", "live", "finished") else None,
            "edition": _year(live.get("year")),
            "loaded_edition": _year(health.get("list_year")),
            "ranking_complete": _boolean(health.get("database_loaded")),
            "ranking_active": _boolean(live.get("ranking_active")),
            "radio_connected": _boolean(live.get("connected")),
            "playing_music": _boolean(live.get("playing_music")),
            "matched": _boolean(live.get("matched")),
            "program_available": _boolean(program.get("program_available")),
            "program_stale": _boolean(program.get("program_stale")),
        },
    }


async def async_get_config_entry_diagnostics(hass, config_entry):
    """Home Assistant's built-in Download diagnostics action."""
    coordinator = hass.data.get(DOMAIN, {}).get(config_entry.entry_id)
    return build_report(getattr(coordinator, "data", None),
                        getattr(coordinator, "last_update_success", None), VERSION)
