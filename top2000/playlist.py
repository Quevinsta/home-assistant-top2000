"""NPO Radio 2 playlist adapter; never infer news from gaps."""
from datetime import datetime, timedelta
import re
from urllib.parse import urlsplit

URL = "https://www.nporadio2.nl/api/tracks"

def trusted_image(url):
    try:
        p = urlsplit(url)
        return (p.scheme == "https" and not p.username and not p.password
                and p.port in (None, 443) and p.hostname in
                {"npo-artistdb.b-cdn.net", "i.scdn.co"})
    except (TypeError, ValueError, AttributeError):
        return False

def split_ranked_title(title):
    """Only explicit NPO #rank: prefixes; ordinary numeric titles stay intact."""
    match = re.fullmatch(r"\s*#([0-9]{1,4})\s*:\s*(\S.*)", title)
    if match and 1 <= int(match.group(1)) <= 2000:
        return int(match.group(1)), match.group(2).strip()
    return None, title


def parse_playlist(payload, tz):
    if not isinstance(payload, dict) or payload.get("success") is not True or not isinstance(payload.get("data"), list):
        raise ValueError("Invalid NPO playlist")
    result = []
    for row in payload["data"][:200]:
        try:
            artist, title = row["artist"], row["title"]
            if not isinstance(artist, str) or not isinstance(title, str) or not artist.strip() or not title.strip():
                continue
            start, end = [datetime.fromisoformat(row[k]) for k in ("startdatetime", "enddatetime")]
            start, end = [d.replace(tzinfo=tz) if d.tzinfo is None else d.astimezone(tz) for d in (start, end)]
            if not timedelta(0) < end-start <= timedelta(hours=1):
                continue
            image = next((row.get(k) for k in ("image_url_400x400", "image_url_200x200") if trusted_image(row.get(k))), None)
            position, title = split_ranked_title(title)
            result.append(dict(artist=artist, title=title, start=start, end=end, image=image,
                               position=position))
        except (KeyError, TypeError, ValueError, OverflowError):
            continue
    return sorted(result, key=lambda x: x["start"], reverse=True)

def matching_track(rows, artist, title, normalize_artist, normalize):
    return next((r for r in rows if normalize_artist(r["artist"]) == normalize_artist(artist)
                 and normalize(r["title"]) == normalize(title)), None)

def active_track(rows, now):
    active = [r for r in rows if r["start"] <= now < r["end"]]
    return active[0] if len(active) == 1 else None

def broadcast_type(current):
    if not current.get("connected"):
        return "unknown"
    kind = current.get("metadata_status")
    if kind in {"news", "advertisement", "program", "music"}:
        return kind
    # The display can show a normal programme break even if ICY is silent.
    # Do not change metadata_status: history requires an actual observation.
    if (kind in {"unknown", None} and current.get("playing_music") is False
            and current.get("playlist_state") == "program"
            and current.get("playlist_delayed") is False):
        return "program"
    return "unknown"


# Long gaps between songs (news, ads, presenter links) are normal. A successful
# HTTP response can nevertheless contain only old tracks.
PLAYLIST_GAP_GRACE = timedelta(minutes=10)
ICY_OUTAGE_MAX_AGE = timedelta(minutes=15)
# Measure silence after the expected track end, not the start or an HTTP heartbeat.
LIVE_PLAYLIST_GAP_GRACE = timedelta(minutes=7)
PLAYLIST_OUTAGE_GRACE = timedelta(minutes=15)


def playlist_status(rows, failure, now, *, live=False):
    """Report source-data freshness, not the age of the HTTP response."""
    started = [row for row in rows if row["start"] <= now]
    latest = max(started, key=lambda row: row["start"], default=None)
    grace = LIVE_PLAYLIST_GAP_GRACE if live else PLAYLIST_GAP_GRACE
    delayed = bool(failure) or latest is None or now >= latest["end"] + grace
    return delayed, latest


def fresh_icy_during_outage(current, now):
    """A stream heartbeat does not prove that the song metadata has changed."""
    try:
        updated = datetime.fromisoformat(current.get("last_updated"))
        if updated.tzinfo is None:
            return False
        return -timedelta(seconds=5) <= now - updated <= ICY_OUTAGE_MAX_AGE
    except (TypeError, ValueError, OverflowError):
        return False
