"""Validatie en begrenzing van Top 2000 API-antwoorden."""
import json

VELDEN = {
    "health": {"database_loaded": bool, "radio_connected": bool},
    "nowplaying": {"connected": bool, "playing_music": bool},
    "countdown": {"text": str},
    "program": {"program_available": bool},
    "test": {"artist": str, "title": str},
}

def valideer(pad, gegevens):
    if not isinstance(gegevens, dict):
        raise ValueError("Ongeldig API-antwoord")
    for veld, soort in VELDEN[pad].items():
        if not isinstance(gegevens.get(veld), soort):
            raise ValueError("Ongeldig API-veld: " + veld)
    return gegevens

async def lees_api(sessie, url, pad, timeout=10, limiet=262144):
    async with sessie.get(url + "/" + pad, timeout=timeout, allow_redirects=False) as antwoord:
        antwoord.raise_for_status()
        if antwoord.status != 200:
            raise ValueError("Onverwachte HTTP-status")
        inhoud = bytearray()
        async for deel in antwoord.content.iter_chunked(16384):
            inhoud.extend(deel)
            if len(inhoud) > limiet:
                raise ValueError("API-antwoord te groot")
        return valideer(pad, json.loads(inhoud))
