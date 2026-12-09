"""Validatie en begrenzing van Top 2000 API-antwoorden."""
import json

VELDEN = {
    "insights": {"years": list},
    "ranking": {"official": bool, "total": int, "offset": int, "tracks": list},
    "votes": {"year": int, "ready": bool, "lists": list},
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
    if pad == "insights":
        years, stats = gegevens["years"], gegevens.get("stats")
        if len(years) > 102 or any(type(y) is not int or not 1999 <= y <= 2100 for y in years):
            raise ValueError("Ongeldige edities")
        if stats is not None:
            if not isinstance(stats, dict) or stats.get("year") not in years:
                raise ValueError("Ongeldige statistieken")
            for key, limit in (("top_artists", 10), ("decades", 21), ("rises", 10), ("falls", 10)):
                rows = stats.get(key)
                if not isinstance(rows, list) or len(rows) > limit or any(not isinstance(row, dict) for row in rows):
                    raise ValueError("Ongeldige statistieken")
    if pad == "ranking":
        if len(gegevens["tracks"]) > 50 or not 0 <= gegevens["total"] <= 2000:
            raise ValueError("Ongeldige ranglijst")
        for track in gegevens["tracks"]:
            if not isinstance(track, dict) or type(track.get("position")) is not int or not 1 <= track["position"] <= 2000 or not all(isinstance(track.get(k), str) for k in ("artist", "title")):
                raise ValueError("Ongeldig ranglijstnummer")
    if pad == "votes":
        if len(gegevens["lists"]) > 10:
            raise ValueError("Te veel stemlijsten")
        for vote in gegevens["lists"]:
            if not isinstance(vote, dict) or not all(isinstance(vote.get(k), str) for k in ("id", "label")) or not isinstance(vote.get("tracks"), list) or len(vote["tracks"]) > 35:
                raise ValueError("Ongeldige stemlijst")
            for track in vote["tracks"]:
                if not isinstance(track, dict) or not all(isinstance(track.get(k), str) for k in ("artist", "title")) or (track.get("position") is not None and type(track["position"]) is not int):
                    raise ValueError("Ongeldig stemlijstnummer")
    return gegevens

async def lees_api(sessie, url, pad, timeout=10, limiet=262144, params=None):
    async with sessie.get(url + "/" + pad, timeout=timeout, allow_redirects=False, **({"params": params} if params is not None else {})) as antwoord:
        antwoord.raise_for_status()
        if antwoord.status != 200:
            raise ValueError("Onverwachte HTTP-status")
        inhoud = bytearray()
        async for deel in antwoord.content.iter_chunked(16384):
            inhoud.extend(deel)
            if len(inhoud) > limiet:
                raise ValueError("API-antwoord te groot")
        return valideer(pad, json.loads(inhoud))

