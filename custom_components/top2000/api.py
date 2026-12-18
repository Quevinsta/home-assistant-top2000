"""Validatie en begrenzing van Top 2000 API-antwoorden."""
import json
from urllib.parse import urlsplit
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

VELDEN = {
    "day-planning": {"year": int, "days": list, "day": int, "status": str, "total": int, "offset": int, "page_size": int, "tracks": list},
    "artist-insights": {"artist": str, "years": list, "total": int, "unique_tracks": int, "tracks": list},
    "insights": {"years": list},
    "wrapped-artwork": {"year": int, "position": int},
    "wrapped-summary": {"year": int, "years": list, "lists": list},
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
    if pad == "wrapped-artwork":
        if type(gegevens["year"]) is not int or not 1999 <= gegevens["year"] <= 2100 or type(gegevens["position"]) is not int or not 1 <= gegevens["position"] <= 2000:
            raise ValueError("Ongeldige Wrapped-hoes")
        url = gegevens.get("cover_url")
        if url is not None:
            if not isinstance(url, str) or len(url) > 2048:
                raise ValueError("Ongeldige hoes-URL")
            parts = urlsplit(url)
            if (parts.scheme != "https" or not parts.hostname or parts.username or parts.password or parts.port not in (None, 443)
                    or not (parts.hostname.endswith(".mzstatic.com") or parts.hostname in {"npo-artistdb.b-cdn.net", "i.scdn.co"})):
                raise ValueError("Ongeldige hoes-URL")
    if pad == "wrapped-summary":
        def number(value, low=0, high=2000):
            return type(value) is int and low <= value <= high

        def track(row):
            return row is None or (isinstance(row, dict)
                and number(row.get("position"), 1)
                and all(isinstance(row.get(k), str) and len(row[k]) <= 1000 for k in ("artist", "title"))
                and (row.get("change") is None or number(row["change"], -1999, 1999)))

        def distribution(rows, key, limit):
            return (isinstance(rows, list) and len(rows) <= limit
                    and all(isinstance(r, dict) and number(r.get("count"), 1)
                            and (isinstance(r.get(key), str) if key == "artist"
                                 else number(r.get(key), 1900, 2100) and r[key] % 10 == 0) for r in rows))

        if not number(gegevens["year"],1999,2100) or len(gegevens["years"]) > 102 or any(not number(y,1999,2100) for y in gegevens["years"]) or len(gegevens["lists"]) > 10:
            raise ValueError("Ongeldige Wrapped-editie")
        chart = gegevens.get("chart")
        if chart is not None:
            if (not isinstance(chart, dict) or gegevens["year"] not in gegevens["years"]
                    or chart.get("total") != 2000 or not number(chart.get("artist_count"),1)
                    or not distribution(chart.get("top_artists"),"artist",10)
                    or not distribution(chart.get("decades"),"decade",21)
                    or not all(track(chart.get(k)) for k in ("winner","rises","falls"))
                    or not number(chart.get("unknown_release_year"))
                    or not all(chart.get(k) is None or number(chart[k]) for k in ("new_entries","removed_entries"))):
                raise ValueError("Ongeldige Wrapped-ranglijst")
        elif gegevens["lists"]:
            raise ValueError("Stemlijsten zonder ranglijst")
        for vote in gegevens["lists"]:
            if (not isinstance(vote, dict) or not isinstance(vote.get("label"), str)
                    or not number(vote.get("total"),1,35)
                    or not all(number(vote.get(k),0,vote["total"]) for k in ("matched","ambiguous","top100","decade_known"))
                    or vote["matched"]+vote["ambiguous"] > vote["total"]
                    or max(vote["top100"],vote["decade_known"]) > vote["matched"]
                    or not distribution(vote.get("top_artists"),"artist",35)
                    or not distribution(vote.get("decades"),"decade",21)
                    or not all(track(vote.get(k)) for k in ("best","rise","fall"))):
                raise ValueError("Ongeldige Wrapped-stemlijst")
            for key in ("newcomers","debuts"):
                rows = vote.get(key)
                if rows is not None and (not isinstance(rows,list) or len(rows)>vote["matched"] or any(r is None or not track(r) for r in rows)):
                    raise ValueError("Ongeldige Wrapped-nummers")
            previous = vote.get("previous")
            if previous is not None and (not isinstance(previous,dict) or previous.get("year") != gegevens["year"]-1
                    or not number(previous.get("total"),1,35)
                    or not all(number(previous.get(k),0,previous["total"]) for k in ("matched","ambiguous","top100"))
                    or previous["matched"]+previous["ambiguous"]>previous["total"] or previous["top100"]>previous["matched"]):
                raise ValueError("Ongeldige Wrapped-vergelijking")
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

