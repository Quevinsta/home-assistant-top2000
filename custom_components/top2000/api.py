"""Validatie en begrenzing van Top 2000 API-antwoorden."""
import json
from datetime import date, datetime

VELDEN = {
    "day-planning": {"year": int, "days": list, "day": int, "status": str, "total": int, "offset": int, "page_size": int, "tracks": list},
    "artist-insights": {"artist": str, "years": list, "total": int, "unique_tracks": int, "tracks": list},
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
    if pad == "day-planning":
        days, tracks = gegevens["days"], gegevens["tracks"]
        day, total, offset = gegevens["day"], gegevens["total"], gegevens["offset"]
        if len(days) != 7 or not 0 <= day < len(days) or not 0 <= total <= 2000 or not 0 <= offset <= total or gegevens["page_size"] != 50 or len(tracks) != min(50, total-offset) or gegevens["status"] not in ("waiting", "finished", "unavailable", "ready"):
            raise ValueError("Ongeldige dagplanning")
        for value in days:
            if not isinstance(value, str) or date.fromisoformat(value).isoformat() != value:
                raise ValueError("Ongeldige datum")
        for track in tracks:
            if not isinstance(track, dict) or type(track.get("position")) is not int or not 1 <= track["position"] <= 2000 or not all(isinstance(track.get(k), str) for k in ("artist", "title", "estimated_time")):
                raise ValueError("Ongeldig planningsnummer")
            timestamp = datetime.fromisoformat(track["estimated_time"])
            if timestamp.tzinfo is None or timestamp.date().isoformat() != days[day]:
                raise ValueError("Ongeldige tijdschatting")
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
            for key in ("incoming", "removed"):
                if key in stats:
                    rows = stats[key]
                    if not isinstance(rows, list) or len(rows) > 2000 or any(not isinstance(row, dict) or type(row.get("position")) is not int or not 1 <= row["position"] <= 2000 or not all(isinstance(row.get(k), str) for k in ("artist", "title")) for row in rows):
                        raise ValueError("Ongeldige lijstvergelijking")
    if pad == "artist-insights":
        years, tracks = gegevens["years"], gegevens["tracks"]
        if len(years) > 102 or len(tracks) > 204000 or gegevens["unique_tracks"] != len(tracks):
            raise ValueError("Ongeldige artiestenstatistieken")
        for row in years:
            if not isinstance(row, dict) or type(row.get("year")) is not int or not 1999 <= row["year"] <= 2100 or type(row.get("count")) is not int or not 0 <= row["count"] <= 2000:
                raise ValueError("Ongeldige artiesteneditie")
        for row in tracks:
            if not isinstance(row, dict) or not isinstance(row.get("title"), str) or type(row.get("count")) is not int or not 1 <= row["count"] <= 204000 or type(row.get("best_position")) is not int or not 1 <= row["best_position"] <= 2000 or type(row.get("best_year")) is not int or not 1999 <= row["best_year"] <= 2100:
                raise ValueError("Ongeldige artiestennotering")
        best = gegevens.get("best")
        if best is not None and (not isinstance(best, dict) or not isinstance(best.get("title"), str) or type(best.get("position")) is not int or not 1 <= best["position"] <= 2000 or type(best.get("year")) is not int or not 1999 <= best["year"] <= 2100):
            raise ValueError("Ongeldige beste notering")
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

