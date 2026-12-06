import asyncio
import voluptuous as vol
from urllib.parse import urlsplit
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .const import DOMAIN, DEFAULT_URL, DISCOVERY_URLS, CONF_SHOW_CONTROL_CENTER, CONF_ALLOW_NON_ADMIN, CONF_FESTIVE_THEME, CONF_FESTIVE_ANIMATIONS, CONF_FESTIVE_PREVIEW
from .api import lees_api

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
        fouten = {}
        voorstel = DEFAULT_URL
        if user_input is None:
            # Probe known local addresses concurrently, keeping the internal app first.
            resultaten = await asyncio.gather(*(self._bereikbaar(adres) for adres in DISCOVERY_URLS))
            for adres, bereikbaar in zip(DISCOVERY_URLS, resultaten):
                if bereikbaar:
                    await self.async_set_unique_id(adres)
                    self._abort_if_unique_id_configured()
                    return self.async_create_entry(title="Top 2000", data={"url": adres})
        else:
            url = user_input["url"].strip().rstrip("/")
            voorstel = url
            if await self._bereikbaar(url):
                await self.async_set_unique_id(url)
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title="Top 2000", data={"url": url})
            fouten["base"] = "cannot_connect"
        return self.async_show_form(step_id="user", data_schema=vol.Schema({
            vol.Required("url", default=voorstel): str
        }), errors=fouten)


class Top2000OptionsFlow(config_entries.OptionsFlow):
    async def async_step_init(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(title="", data={**self.config_entry.options, **user_input})
        return self.async_show_form(step_id="init", data_schema=vol.Schema({
            vol.Required(CONF_SHOW_CONTROL_CENTER,
                         default=self.config_entry.options.get(CONF_SHOW_CONTROL_CENTER, True)): bool,
            vol.Required(CONF_ALLOW_NON_ADMIN,
                         default=self.config_entry.options.get(CONF_ALLOW_NON_ADMIN, False)): bool,
            vol.Required(CONF_FESTIVE_THEME, default=self.config_entry.options.get(CONF_FESTIVE_THEME, True)): bool,
            vol.Required(CONF_FESTIVE_ANIMATIONS, default=self.config_entry.options.get(CONF_FESTIVE_ANIMATIONS, True)): bool,
            vol.Required(CONF_FESTIVE_PREVIEW, default=self.config_entry.options.get(CONF_FESTIVE_PREVIEW, "auto")): vol.In(["auto", "christmas", "newyear", "newyear_day"])
        }))
