import voluptuous as vol
from homeassistant import config_entries
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from .const import DOMAIN, DEFAULT_URL

class Top2000ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def _bereikbaar(self, url):
        if not url.startswith(("http://", "https://")):
            return False
        try:
            async with async_get_clientsession(self.hass).get(url + "/health", timeout=4) as antwoord:
                antwoord.raise_for_status()
                gegevens = await antwoord.json()
                return isinstance(gegevens, dict) and "database_loaded" in gegevens and "radio_connected" in gegevens
        except Exception:
            return False

    async def async_step_user(self, user_input=None):
        fouten = {}
        voorstel = DEFAULT_URL
        if user_input is None:
            # Het eerste adres is de interne DNS-naam van de app uit deze repository.
            # Bij een andere repository of externe server blijft handmatige invoer mogelijk.
            for adres in ("http://9ab1dc9c-top2000:5060", "http://localhost:5060", "http://homeassistant:5060"):
                if await self._bereikbaar(adres):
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
