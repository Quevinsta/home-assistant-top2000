"""Validatie en begrenzing van Top 2000 API-antwoorden."""
import json
from urllib.parse import urlsplit
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

VELDEN = {
    "track-history": {"years": list, "history": list, "ambiguous_years": list},
    "music-facts": {"year": int, "position": int},
    "live-insights": {"year": int, "played": int, "artist_count": int, "decades": list, "unknown_release_year": int},
    "companion-schedule": {"year": int, "phase": str, "as_of": str, "ready": bool, "tracks": list},
    "companion-artwork": {"year": int, "position": int},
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

def airtime(track):
    """Return a validated official range or a legacy estimate."""
    source = track.get("airtime_source")
    if source == "official":
        if not all(isinstance(track.get(k), str) for k in ("broadcast_start", "broadcast_end")):
            raise ValueError("Ongeldig officieel uurblok")
        start = datetime.fromisoformat(track["broadcast_start"])
        end = datetime.fromisoformat(track["broadcast_end"])
        local = start.astimezone(ZoneInfo("Europe/Amsterdam")) if start.tzinfo else start
        if (start.tzinfo is None or end.tzinfo is None or end-start != timedelta(hours=1)
                or local.minute or local.second or local.microsecond or track.get("estimated_time") is not None):
            raise ValueError("Ongeldig officieel uurblok")
        return local
    if source not in (None, "estimated") or track.get("broadcast_start") is not None or track.get("broadcast_end") is not None:
        raise ValueError("Ongeldige bron uitzendtijd")
    value = track.get("estimated_time")
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Ongeldige tijdschatting")
    timestamp = datetime.fromisoformat(value)
    if timestamp.tzinfo is None:
        raise ValueError("Ongeldige tijdschatting")
    return timestamp.astimezone(ZoneInfo("Europe/Amsterdam"))


def valideer(pad, gegevens):
    if not isinstance(gegevens, dict):
        raise ValueError("Ongeldig API-antwoord")
    for veld, soort in VELDEN[pad].items():
        if not isinstance(gegevens.get(veld), soort):
            raise ValueError("Ongeldig API-veld: " + veld)
    if pad == "track-history":
        years, history, ambiguous = (gegevens[k] for k in ("years", "history", "ambiguous_years"))
        if any(len(rows) > 102 for rows in (years, history, ambiguous)):
            raise ValueError("Te veel edities")
        if any(type(y) is not int or not 1999 <= y <= 2100 for y in years + ambiguous):
            raise ValueError("Ongeldig editiejaar")
        if years != sorted(set(years)) or ambiguous != sorted(set(ambiguous)) or not set(ambiguous) <= set(years):
            raise ValueError("Ongeldige edities")
        matched = []
        for row in history:
            if (not isinstance(row, dict) or type(row.get("year")) is not int or row["year"] not in years
                    or row["year"] in ambiguous or type(row.get("position")) is not int or not 1 <= row["position"] <= 2000):
                raise ValueError("Ongeldige historie")
            matched.append(row["year"])
        if matched != sorted(set(matched)):
            raise ValueError("Dubbele notering")
    if pad == "music-facts":
        if type(gegevens["year"]) is not int or not 1999 <= gegevens["year"] <= 2100 or type(gegevens["position"]) is not int or not 1 <= gegevens["position"] <= 2000:
            raise ValueError("Ongeldige notering")
        article = gegevens.get("article")
        if article is not None:
            if not isinstance(article, dict) or article.get("language") not in ("nl", "en") or not isinstance(article.get("text"), str) or len(article["text"]) > 1000 or not isinstance(article.get("source"), str) or not isinstance(article.get("url"), str):
                raise ValueError("Ongeldig artikel")
            parts = urlsplit(article["url"])
            if parts.scheme != "https" or parts.netloc != article["language"] + ".wikipedia.org" or not parts.path.startswith("/wiki/"):
                raise ValueError("Ongeldige bron")
    if pad == "live-insights":
        played = gegevens["played"]
        if type(played) is not int or not 0 <= played <= 2000 or not 0 <= gegevens["artist_count"] <= played or not 0 <= gegevens["unknown_release_year"] <= played or len(gegevens["decades"]) > 21:
            raise ValueError("Ongeldige live-statistieken")
        for row in gegevens["decades"]:
            if not isinstance(row, dict) or type(row.get("decade")) is not int or not 1900 <= row["decade"] <= 2100 or row["decade"] % 10 or type(row.get("count")) is not int or not 0 <= row["count"] <= played:
                raise ValueError("Ongeldig decennium")
        if sum(r["count"] for r in gegevens["decades"]) + gegevens["unknown_release_year"] != played:
            raise ValueError("Onjuiste verdeling")
    if pad == "companion-schedule":
        year = gegevens["year"]
        now = datetime.fromisoformat(gegevens["as_of"])
        rows = gegevens["tracks"]
        if (type(year) is not int or not 1999 <= year <= 2100 or now.tzinfo is None
                or gegevens["phase"] not in ("countdown", "live", "finished")
                or len(rows) != (2000 if gegevens["ready"] else 0)):
            raise ValueError("Ongeldige Companion-planning")
        seen = set()
        for row in rows:
            if (not isinstance(row, dict) or type(row.get("position")) is not int
                    or not 1 <= row["position"] <= 2000 or row["position"] in seen
                    or not all(isinstance(row.get(k), str) and 0 < len(row[k]) <= 1000 for k in ("artist", "title"))):
                raise ValueError("Ongeldige Companion-notering")
            seen.add(row["position"])
            stamp = airtime(row)
            if stamp is not None and not datetime(year, 12, 25).date() <= stamp.date() <= datetime(year, 12, 31).date():
                raise ValueError("Ongeldige uitzenddatum")
    if pad == "companion-artwork":
        if type(gegevens["year"]) is not int or not 1999 <= gegevens["year"] <= 2100 or type(gegevens["position"]) is not int or not 1 <= gegevens["position"] <= 2000:
            raise ValueError("Ongeldige Companion-hoes")
        url = gegevens.get("cover_url")
        if url is not None:
            if not isinstance(url, str) or len(url) > 2048:
                raise ValueError("Ongeldige hoes")
            parts = urlsplit(url)
            if (parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.port not in (None, 443)
                    or not (parts.hostname.endswith(".mzstatic.com") or parts.hostname in {"npo-artistdb.b-cdn.net", "i.scdn.co"})):
                raise ValueError("Ongeldige hoes")
    if pad == "day-planning":
        days, tracks = gegevens["days"], gegevens["tracks"]
        day, total, offset = gegevens["day"], gegevens["total"], gegevens["offset"]
        if len(days) != 7 or not 0 <= day < len(days) or not 0 <= total <= 2000 or not 0 <= offset <= total or gegevens["page_size"] != 50 or len(tracks) != min(50, total-offset) or gegevens["status"] not in ("waiting", "finished", "unavailable", "ready"):
            raise ValueError("Ongeldige dagplanning")
        for value in days:
            if not isinstance(value, str) or date.fromisoformat(value).isoformat() != value:
                raise ValueError("Ongeldige datum")
        for track in tracks:
            if not isinstance(track, dict) or type(track.get("position")) is not int or not 1 <= track["position"] <= 2000 or not all(isinstance(track.get(k), str) for k in ("artist", "title")):
                raise ValueError("Ongeldig planningsnummer")
            timestamp = airtime(track)
            if timestamp is None or timestamp.date().isoformat() != days[day]:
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
            for key in ("incoming", "removed", "debuts", "returns", "uninterrupted"):
                if key in stats:
                    rows = stats[key]
                    if key in ("debuts", "returns", "uninterrupted") and rows is None:
                        continue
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
            airtime(track)
    if pad == "votes":
        if len(gegevens["lists"]) > 10:
            raise ValueError("Te veel stemlijsten")
        for vote in gegevens["lists"]:
            if not isinstance(vote, dict) or not all(isinstance(vote.get(k), str) for k in ("id", "label")) or not isinstance(vote.get("tracks"), list) or len(vote["tracks"]) > 35:
                raise ValueError("Ongeldige stemlijst")
            for track in vote["tracks"]:
                if not isinstance(track, dict) or not all(isinstance(track.get(k), str) for k in ("artist", "title")) or (track.get("position") is not None and type(track["position"]) is not int):
                    raise ValueError("Ongeldig stemlijstnummer")
                airtime(track)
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

