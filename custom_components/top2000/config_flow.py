import asyncio
import re
import voluptuous as vol
from urllib.parse import urlsplit
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.selector import SelectSelector, SelectSelectorConfig, SelectSelectorMode
from .const import DOMAIN, DEFAULT_URL, STABLE_URLS, BETA_URLS, CONF_SHOW_CONTROL_CENTER, CONF_ALLOW_NON_ADMIN, CONF_FESTIVE_THEME, CONF_FESTIVE_ANIMATIONS, CONF_FESTIVE_PREVIEW, CONF_CUSTOM_SIDEBAR_ICON
from .api import lees_api

def installed_app_urls(apps, choice):
    """Build internal Supervisor DNS names only for the selected channel."""
    if choice not in ("stable", "beta"):
        return ()
    suffix = "top2000_beta" if choice == "beta" else "top2000"
    pattern = rf"(?:[0-9a-f]{{8}}|local)_{suffix}"
    urls = []
    for app in apps:
        slug = app.get("slug") if isinstance(app, dict) else None
        if isinstance(slug, str) and re.fullmatch(pattern, slug):
            urls.append(f"http://{slug.replace('_', '-')}:5060")
    return tuple(dict.fromkeys(urls))


def supervisor_urls(hass, choice):
    """Use HA's cached installed-app list when available, without requiring HA OS."""
    if choice not in ("stable", "beta"):
        return ()
    try:
        try:
            from homeassistant.components.hassio import get_apps_list
        except ImportError:
            from homeassistant.components.hassio import get_addons_list as get_apps_list
        return installed_app_urls(get_apps_list(hass), choice)
    except Exception:
        # Supervisor may be unavailable, not ready, or absent on HA Container.
        return ()


class Top2000ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return Top2000OptionsFlow()

    async def _bereikbaar(self, url):
        try:
            adres = urlsplit(url)
            if adres.scheme not in ("http", "https") or not adres.hostname or adres.username or adres.password or adres.query or adres.fragment:
                return False
            _ = adres.port
            await lees_api(async_get_clientsession(self.hass), url, "health", timeout=4, limiet=65536)
            return True
        except Exception:
            return False

    async def async_step_user(self, user_input=None):
        return await self._server_step("user", user_input)

    async def async_step_reconfigure(self, user_input=None):
        return await self._server_step("reconfigure", user_input)

    async def _server_step(self, step_id, user_input):
        entry = self._get_reconfigure_entry() if step_id == "reconfigure" else None
        old_url = entry.data["url"] if entry else ""
        choice = entry.data.get("server_type", "beta" if old_url in BETA_URLS else "stable" if old_url in STABLE_URLS or not entry else "external") if entry else "stable"
        address = old_url if choice == "external" else ""
        errors = {}
        if user_input is not None:
            choice = user_input["server_type"]
            address = user_input.get("url", "").strip().rstrip("/")
            candidates = (address,) if choice == "external" else BETA_URLS if choice == "beta" else STABLE_URLS
            if choice in ("stable", "beta"):
                candidates = tuple(dict.fromkeys((*candidates, *supervisor_urls(self.hass, choice))))
            results = await asyncio.gather(*(self._bereikbaar(url) for url in candidates))
            url = next((url for url, ok in zip(candidates, results) if ok), None)
            if url is None:
                errors["base"] = "cannot_connect"
            elif any(other.data.get("url") == url for other in self._async_current_entries() if entry is None or other.entry_id != entry.entry_id):
                errors["base"] = "already_configured"
            elif entry:
                self.hass.config_entries.async_update_entry(entry, data={**entry.data, "url": url, "server_type": choice}, unique_id=url)
                await self.hass.config_entries.async_reload(entry.entry_id)
                return self.async_abort(reason="reconfigure_successful")
            else:
                await self.async_set_unique_id(url)
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title="Top 2000", data={"url": url, "server_type": choice})
        return self.async_show_form(step_id=step_id, data_schema=vol.Schema({
            vol.Required("server_type", default=choice): SelectSelector(SelectSelectorConfig(
                options=["stable", "beta", "external"], translation_key="server_type", mode=SelectSelectorMode.DROPDOWN)),
            vol.Optional("url", default=address): str,
        }), errors=errors)


def valid_home_path(value):
    """Allow only local dashboard paths; empty means disabled."""
    return isinstance(value, str) and (not value or bool(re.fullmatch(r"/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*/?", value)))


class Top2000OptionsFlow(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        errors = {}
        if user_input is not None:
            user_input["home_dashboard_path"] = user_input.get("home_dashboard_path", "").strip()
            if valid_home_path(user_input["home_dashboard_path"]):
                return self.async_create_entry(title="", data={**self.config_entry.options, **user_input})
            errors["home_dashboard_path"] = "invalid_home_path"
        return self.async_show_form(step_id="init", data_schema=vol.Schema({
            vol.Optional("home_dashboard_path", default=self.config_entry.options.get("home_dashboard_path", "")): str,
            vol.Required(CONF_SHOW_CONTROL_CENTER,
                         default=self.config_entry.options.get(CONF_SHOW_CONTROL_CENTER, True)): bool,
            vol.Required(CONF_CUSTOM_SIDEBAR_ICON,
                         default=self.config_entry.options.get(CONF_CUSTOM_SIDEBAR_ICON, True)): bool,
            vol.Required(CONF_ALLOW_NON_ADMIN,
                         default=self.config_entry.options.get(CONF_ALLOW_NON_ADMIN, False)): bool,
            vol.Required(CONF_FESTIVE_THEME, default=self.config_entry.options.get(CONF_FESTIVE_THEME, True)): bool,
            vol.Required(CONF_FESTIVE_ANIMATIONS, default=self.config_entry.options.get(CONF_FESTIVE_ANIMATIONS, True)): bool,
            vol.Required(CONF_FESTIVE_PREVIEW, default=self.config_entry.options.get(CONF_FESTIVE_PREVIEW, "auto")): vol.In(["auto", "christmas", "newyear", "newyear_day"])
        }), errors=errors)

