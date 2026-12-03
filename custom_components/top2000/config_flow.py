import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .const import DOMAIN, DEFAULT_URL

class Top2000ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        fouten = {}
        if user_input is not None:
            url = user_input["url"].strip().rstrip("/")
            try:
                if not url.startswith(("http://", "https://")):
                    raise ValueError("Ongeldig adres")
                async with async_get_clientsession(self.hass).get(url + "/health", timeout=10) as antwoord:
                    antwoord.raise_for_status()
                    gegevens = await antwoord.json()
                    if "database_loaded" not in gegevens:
                        raise ValueError("Geen Top 2000-server")
                await self.async_set_unique_id(url)
                self._abort_if_unique_id_configured()
                return self.async_create_entry(title="Top 2000", data={"url": url})
            except Exception:
                fouten["base"] = "cannot_connect"
        return self.async_show_form(step_id="user", data_schema=vol.Schema({
            vol.Required("url", default=DEFAULT_URL): str
        }), errors=fouten)
