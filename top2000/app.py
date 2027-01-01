# Register the stop handler before imports or startup work, because the app
# is the container's foreground/PID 1 process (start.py execs this script).
if __name__ == "__main__":
    if __package__:
        from .shutdown import install_shutdown_handler
    else:
        from shutdown import install_shutdown_handler
    install_shutdown_handler()

import os
import secrets
import hmac
import hashlib
from urllib.parse import urlsplit
import zipfile
from functools import wraps
from io import BytesIO
import requests
import re
import time
import threading
import json
import unicodedata

from pathlib import Path
from difflib import SequenceMatcher
from flask import Flask, jsonify, request, render_template_string, send_file, abort
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
if __package__:
    from .broadcast_schedule import schedule_for, build_schedule, download_schedule, OFFICIAL_PDF_URLS
    from .cover_matching import LOOKUP_VERSION, select_artwork, title_words
    from .playlist import URL as PLAYLIST_URL, trusted_image, parse_playlist, matching_track, active_track, broadcast_type, playlist_status, fresh_icy_during_outage, LIVE_PLAYLIST_GAP_GRACE, PLAYLIST_OUTAGE_GRACE
    from .reveal import reveal_status, import_due, excel_links, edition_changes, comparison_key
    from .live_checks import phase_at, radio_snapshot, simulation_steps, classify_stream_title, metadata_transition, settle_metadata
    from .music_facts import background
    from .presenters import official_presenter
elif __name__ == "__main__":
    from broadcast_schedule import schedule_for, build_schedule, download_schedule, OFFICIAL_PDF_URLS
    from cover_matching import LOOKUP_VERSION, select_artwork, title_words
    from playlist import URL as PLAYLIST_URL, trusted_image, parse_playlist, matching_track, active_track, broadcast_type, playlist_status, fresh_icy_during_outage, LIVE_PLAYLIST_GAP_GRACE, PLAYLIST_OUTAGE_GRACE
    from reveal import reveal_status, import_due, excel_links, edition_changes, comparison_key
    from live_checks import phase_at, radio_snapshot, simulation_steps, classify_stream_title, metadata_transition, settle_metadata
    from music_facts import background
    from presenters import official_presenter
else:
    from top2000.broadcast_schedule import schedule_for, build_schedule, download_schedule, OFFICIAL_PDF_URLS
    from top2000.cover_matching import LOOKUP_VERSION, select_artwork, title_words
    from top2000.playlist import URL as PLAYLIST_URL, trusted_image, parse_playlist, matching_track, active_track, broadcast_type, playlist_status, fresh_icy_during_outage, LIVE_PLAYLIST_GAP_GRACE, PLAYLIST_OUTAGE_GRACE
    from top2000.reveal import reveal_status, import_due, excel_links, edition_changes, comparison_key
    from top2000.live_checks import phase_at, radio_snapshot, simulation_steps, classify_stream_title, metadata_transition, settle_metadata
    from top2000.music_facts import background
    from top2000.presenters import official_presenter

def lees_appversie():
    """Read the version from the same manifest Home Assistant uses."""
    try:
        config = Path(__file__).with_name("config.yaml").read_text(encoding="utf-8")
        match = re.search(r"""^version:\s*['"]?([0-9]+\.[0-9]+\.[0-9]+(?:[-+][\w.-]+)?)['"]?\s*$""", config, re.MULTILINE)
        if match:
            return match.group(1)
    except OSError:
        pass
    return "Onbekend"


APP_VERSION = lees_appversie()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 6 * 1024 * 1024
import_lock = threading.Lock()
database_lock = threading.RLock()

def database_lezer(functie):
    @wraps(functie)
    def beschermd(*args, **kwargs):
        with database_lock:
            return functie(*args, **kwargs)
    return beschermd

import_token = secrets.token_urlsafe(32)

TZ = ZoneInfo("Europe/Amsterdam")
YEAR = int(os.environ.get("TOP2000_YEAR", str(datetime.now(TZ).year)))
MIN_EDITION_YEAR = 2020
ARCHIVE_MIN_YEAR = 1999
ARCHIVE_URL = "https://top2000database.wordpress.com/wp-content/uploads/2025/12/251225-top-2000-database-2025.xlsx"

START = datetime(YEAR, 12, 25, 0, 0, tzinfo=TZ)
END = datetime(YEAR + 1, 1, 1, 0, 0, tzinfo=TZ)

broadcast_schedule = schedule_for(YEAR)

DATA_DIR = Path(os.environ.get("TOP2000_DATA_DIR", "/app/data"))

STREAM_URL = "https://icecast.omroep.nl/radio2-bb-mp3"

HEADERS = {
    "Icy-MetaData": "1",
    "User-Agent": "Top2000-Monitor/3.5"
}

lock = threading.Lock()

radio = {
    "station": "NPO Radio 2",
    "artist": None,
    "title": None,
    "raw": None,
    "program": None,
    "connected": False,
    "playing_music": False,
    "last_updated": None,
    "last_contact": None,
    "error": None
}

tracks = []
positions = {}
list_year = None



def schedule_cache_path():
    return DATA_DIR / f"broadcast_hours_{YEAR}.json"


def load_schedule_cache():
    global broadcast_schedule
    try:
        record = json.loads(schedule_cache_path().read_text(encoding="utf-8"))
        if record["year"] != YEAR:
            raise ValueError("Wrong edition")
        schedule = build_schedule(YEAR, record["first_ranks"])
        with database_lock:
            broadcast_schedule = schedule
    except (OSError, ValueError, TypeError, KeyError):
        # The bundled schedule remains available even without internet.
        pass


def refresh_broadcast_schedule():
    """Never replace a valid schedule with an incomplete or failed download."""
    global broadcast_schedule
    import tempfile
    temp = None
    try:
        if YEAR in OFFICIAL_PDF_URLS:
            ranks = download_schedule(YEAR)
        else:
            url = discover_current_schedule()
            if not url:
                return False
            ranks = download_schedule(YEAR, url)
        schedule = build_schedule(YEAR, ranks)
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=DATA_DIR, delete=False) as f:
            temp = Path(f.name)
            json.dump(dict(year=YEAR, first_ranks=ranks), f)
        temp.replace(schedule_cache_path())
        with database_lock:
            broadcast_schedule = schedule
        print(f"[TOP2000] Officiële uitzendplanning {YEAR}: {len(schedule)} nummers", flush=True)
        return True
    except Exception as error:
        print(f"[TOP2000] Uitzendplanning: {type(error).__name__}; bestaande planning behouden", flush=True)
        return False
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)


def broadcast_schedule_worker():
    if YEAR < 2026:
        return
    while datetime.now(TZ) < END:
        # The next edition's PDF is not expected before December.
        if YEAR not in OFFICIAL_PDF_URLS and datetime.now(TZ) < datetime(YEAR, 12, 1, tzinfo=TZ):
            time.sleep(6 * 3600)
            continue
        success = refresh_broadcast_schedule()
        time.sleep(6 * 3600 if success or YEAR not in OFFICIAL_PDF_URLS else 30 * 60)


def timestamp():
    return datetime.now(TZ).isoformat()


def format_contact(value):
    """Format the contact timestamp for the Dutch management page only."""
    if not value:
        return None
    try:
        contact = datetime.fromisoformat(value)
        if contact.tzinfo is None:
            contact = contact.replace(tzinfo=TZ)
        return contact.astimezone(TZ).strftime("%d-%m-%Y om %H:%M:%S")
    except (TypeError, ValueError, OverflowError):
        return None


def phase():
    return phase_at(datetime.now(TZ), START, END)


def normalize(value):

    value = str(value or "").lower()

    value = unicodedata.normalize("NFKD", value)

    value = "".join(
        c for c in value
        if not unicodedata.combining(c)
    )

    value = value.replace("&", " and ")

    value = re.sub(
        r"\s*[\(\[]"
        r"(albumversie|album version|single version|"
        r"singleversie|radio edit|remastered)"
        r"[\)\]]",
        "",
        value
    )

    value = re.sub(r"[^a-z0-9]", "", value)

    return value


# Explicit aliases only: avoid merging unrelated artists.
ARTIST_ALIASES = {
    "zuccherofornaciari": "zucchero",
    "zuccherosugarfornaciari": "zucchero",
    "thebeatles": "beatles",
    "pnk": "pink",
    "blf": "blof",
    "djpaulelstak": "paulelstak",
    "theproclaimers": "proclaimers",
    "theweathergirls": "weathergirls",
}
ARTIST_SEARCH_NAMES = {"zucchero": "Zucchero", "beatles": "The Beatles"}


# Explicit stage-name spellings, independent of matching aliases.
ARTIST_DISPLAY_NAMES = {name.casefold(): name for name in (
    "ABBA", "a-ha", "AC/DC", "BLØF", "DI-RECT", "HAEVN", "INXS",
    "KISS", "OutKast", "R.E.M.", "RAYE", "MGMT", "LP", "U2",
    "UB40", "ZZ Top", "P!nk", "10cc", "2Pac", "BAP", "HUNTR/X",
    "REO Speedwagon", "S10", "Beyoncé", "Motörhead", "FLEMMING",
    "Cuby & the Blizzards", "Tag Team", "Bente & BLØF", "BLØF & Bente",
)}
# Explicit spellings have priority, including known full collaborations.
ARTIST_DISPLAY_NAMES.update({
    "blof": "BLØF", "motorhead": "Motörhead",
    "bente & blof": "Bente & BLØF", "blof & bente": "BLØF & Bente",
})


def artist_case_key(value):
    return unicodedata.normalize("NFC", value.strip()).casefold()


# Keep credits intact: only split explicit, whitespace-delimited collaboration
# markers. Never split on a bare slash, hyphen, comma or a substring of a name.
ARTIST_CREDIT_SEPARATOR = re.compile(r"(\s+(?:&|feat\.?|ft\.?|featuring)\s+)", re.IGNORECASE)


def unsort_artist(value):
    """Expand explicit trailing articles in catalog-style artist credits.

    Do not strip articles, reverse personal names, or reorder collaborators.
    """
    if not isinstance(value, str):
        return value
    def unsort_part(part):
        match = re.fullmatch(r"\s*([^,]+?),\s*(the|de|het)\s*", part, re.IGNORECASE)
        return f"{match.group(2).capitalize()} {match.group(1).strip()}" if match else part
    return "".join(unsort_part(part) if i % 2 == 0 else part
                   for i, part in enumerate(ARTIST_CREDIT_SEPARATOR.split(value)))


def display_artist(value):
    if not isinstance(value, str):
        return value
    known = ARTIST_DISPLAY_NAMES.get(artist_case_key(value))
    if known is not None:
        return known
    parts = ARTIST_CREDIT_SEPARATOR.split(value)
    if len(parts) == 1:
        return value
    return "".join(ARTIST_DISPLAY_NAMES.get(artist_case_key(part), part)
                   if i % 2 == 0 else part for i, part in enumerate(parts))


artist_spellings = {}


def build_artist_spellings(editions):
    """Prefer the newest edition; preserve ambiguous spellings rather than guess."""
    result = {}
    for year in sorted(editions, reverse=True):
        candidates = {}
        for track in editions[year]:
            name = display_artist(track["artist"])
            candidates.setdefault(artist_case_key(name), set()).add(name)
        for key, names in candidates.items():
            result.setdefault(key, next(iter(names)) if len(names) == 1 else None)
    return result


def radio_artist(value):
    value = display_artist(unsort_artist(value))
    if not isinstance(value, str):
        return value
    key = artist_case_key(value)
    if key in artist_spellings:
        return artist_spellings[key] or value
    parts = ARTIST_CREDIT_SEPARATOR.split(value)
    # A complete official spelling always takes priority. For a new credit,
    # only use exact case-insensitive standalone names from the imported lists.
    return "".join((artist_spellings.get(artist_case_key(part)) or part)
                   if i % 2 == 0 else part for i, part in enumerate(parts))


def normalize_artist(value):
    if not isinstance(value, str):
        return normalize(value)
    # Normalize explicit aliases for each member without dropping any credit
    # or changing its order. Keep the existing separator normalization.
    parts = ARTIST_CREDIT_SEPARATOR.split(unsort_artist(value))
    if len(parts) > 1:
        return "".join(ARTIST_ALIASES.get(normalize(part), normalize(part))
                       if i % 2 == 0 else normalize(part)
                       for i, part in enumerate(parts))
    key = normalize(parts[0])
    return ARTIST_ALIASES.get(key, key)


# Artwork lookup is independent of the radio monitor and HTTP requests.
COVER_FILE = DATA_DIR / "cover_cache.json"
cover_lock = threading.Lock()
cover_cache = {}
cover_pending = set()
cover_jobs = {}
cover_ready = threading.Condition(cover_lock)


def load_cover_cache():
    try:
        data = json.loads(COVER_FILE.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            cover_cache.update({k: v for k, v in data.items()
                                if isinstance(v, dict)
                                and isinstance(v.get("expires"), (int, float))
                                and (v.get("url") is None or
                                     isinstance(v["url"], str) and v["url"].startswith("https://"))})
    except (OSError, ValueError):
        pass


MAX_COVER_BYTES = 512 * 1024
MAX_COVER_FILES = 2400


def artwork_id(url):
    if not isinstance(url, str):
        return None
    try:
        parts = urlsplit(url)
        if (parts.scheme != "https" or not parts.hostname or
                not (parts.hostname.endswith(".mzstatic.com") or trusted_image(url)) or parts.username or
                parts.password or parts.port not in (None, 443)):
            return None
    except ValueError:
        return None
    return hashlib.sha256(url.encode()).hexdigest()


def artwork_path(ident):
    return DATA_DIR / "album_artwork" / (ident + ".jpg")


def local_cover_id(url):
    ident = artwork_id(url)
    return ident if ident and artwork_path(ident).is_file() else None


def cache_artwork(url):
    ident = artwork_id(url)
    if not ident or local_cover_id(url):
        return
    path = artwork_path(ident)
    try:
        with requests.get(url, stream=True, timeout=(3, 5), allow_redirects=False) as response:
            if response.status_code != 200 or response.headers.get("Content-Type", "").split(";")[0].lower() != "image/jpeg":
                return
            data = bytearray()
            for chunk in response.iter_content(16384):
                data.extend(chunk)
                if len(data) > MAX_COVER_BYTES:
                    return
            if not data.startswith(b"\xff\xd8\xff") or not data.endswith(b"\xff\xd9"):
                return
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(".tmp")
        temp.write_bytes(data)
        temp.replace(path)
        # Bound disk usage; no unbounded image accumulation.
        files = sorted(path.parent.glob("*.jpg"), key=lambda f: f.stat().st_mtime, reverse=True)
        for old in files[MAX_COVER_FILES:]:
            old.unlink(missing_ok=True)
    except (OSError, requests.RequestException):
        pass


@app.route("/artwork/<ident>")
def serve_artwork(ident):
    if not re.fullmatch(r"[a-f0-9]{64}", ident):
        abort(404)
    path = artwork_path(ident)
    if not path.is_file():
        abort(404)
    return send_file(path, mimetype="image/jpeg", conditional=True, max_age=86400)


playlist_lock = threading.Lock()
playlist_rows = []
playlist_updated = 0
playlist_error = None

def playlist_worker():
    global playlist_rows, playlist_updated, playlist_error
    while True:
        try:
            response = requests.get(PLAYLIST_URL, timeout=(3, 5), allow_redirects=False)
            response.raise_for_status()
            rows = parse_playlist(response.json(), TZ)
            with playlist_lock:
                playlist_rows = rows
                playlist_updated = time.time()
                playlist_error = None
        except Exception as error:
            with playlist_lock:
                playlist_error = type(error).__name__
            print("[PLAYLIST]", type(error).__name__, flush=True)
        time.sleep(15)

def playlist_snapshot():
    with playlist_lock:
        # Keep the last known rows for stale-title detection. A failed or old
        # fetch is explicitly marked, so cached rows cannot become live tracks.
        expired = time.time() - playlist_updated > 90
        return list(playlist_rows), playlist_error or ("StaleFetch" if expired else None)

def npo_cover(artist, title):
    rows, _ = playlist_snapshot()
    row = matching_track(rows, artist, title, normalize_artist, normalize)
    return row["image"] if row else None

def cover_url(artist, title, *, priority=0):
    """Return cached artwork immediately; promote queued prefetches on air."""
    if not artist or not title:
        return None
    key = normalize_artist(artist) + "|" + normalize(title)
    official = npo_cover(artist, title)
    with cover_ready:
        entry = cover_cache.get(key, {})
        if official and entry.get("url") != official:
            cover_cache[key] = entry = {"url": official, "expires": time.time() + 30 * 86400, "lookup_version": LOOKUP_VERSION, "image_retry": 0}
        if entry.get("expires", 0) > time.time() and (entry.get("url") or entry.get("lookup_version") == LOOKUP_VERSION):
            url = entry.get("url")
            if not artwork_id(url) or local_cover_id(url) or entry.get("image_retry", 0) > time.time():
                return url
        if key in cover_jobs:
            job = cover_jobs[key]
            cover_jobs[key] = (min(priority, job[0]), artist, title)
        elif key not in cover_pending:
            if len(cover_jobs) >= 32 and priority == 0:
                # A current track can displace an old speculative request.
                victim = max(cover_jobs, key=lambda k: cover_jobs[k][0])
                if cover_jobs[victim][0] > 0:
                    del cover_jobs[victim]
            if len(cover_jobs) < (32 if priority == 0 else 8):
                cover_jobs[key] = (priority, artist, title)
                cover_ready.notify()
        return entry.get("url")


# Pin the first available cover for a continuous on-air track. The cache may
# subsequently discover a better (official) image for the next broadcast.
live_cover_selection = {"key": None, "url": None}


def live_cover_url(current, official_artwork=None):
    artist, title = current.get("artist"), current.get("title")
    key = (normalize_artist(artist), normalize(title))
    if not current.get("playing_music") or not all(key):
        live_cover_selection.update(key=None, url=None)
        return None
    if live_cover_selection["key"] != key:
        live_cover_selection.update(key=key, url=None)
    candidate = official_artwork or cover_url(artist, title)
    if not live_cover_selection["url"] and candidate:
        live_cover_selection["url"] = candidate
    return live_cover_selection["url"]


def next_cover_job():
    with cover_ready:
        while not cover_jobs:
            cover_ready.wait()
        key = min(cover_jobs, key=lambda k: cover_jobs[k][0])
        _, artist, title = cover_jobs.pop(key)
        cover_pending.add(key)
        return key, artist, title


def fetch_cover(key, artist, title):
    url = None
    ttl = 86400
    try:
        with cover_lock:
            existing = cover_cache.get(key, {})
        official = npo_cover(artist, title)
        if official:
            url, ttl = official, 30 * 86400
        elif existing.get("expires", 0) > time.time() and existing.get("url"):
            url = existing["url"]
            ttl = max(1, existing["expires"] - time.time())
        else:
            search_artist = ARTIST_SEARCH_NAMES.get(normalize_artist(artist), display_artist(artist))
            def search(term):
                response = requests.get(
                    "https://itunes.apple.com/search",
                    params={"term": term, "country": "NL", "media": "music",
                            "entity": "song", "limit": 50},
                    timeout=(3, 5)
                )
                response.raise_for_status()
                result = response.json().get("results", [])
                return result if isinstance(result, list) else []

            rows = search(f"{search_artist} {title}")
            url = select_artwork(artist, title, rows, normalize_artist, normalize, exact_only=True)
            if not url:
                # A second query without punctuation or with the artist alone
                # broadens results, then both result sets must agree.
                cleaned = " ".join(title_words(title))
                alternate = f"{search_artist} {cleaned}" if cleaned.casefold() != title.casefold() else search_artist
                rows.extend(search(alternate))
                url = select_artwork(artist, title, rows, normalize_artist, normalize)
            if url:
                ttl = 30 * 86400
        if url:
            cache_artwork(url)
    except Exception as error:
        ttl = 300
        print("[COVER] Lookup error:", type(error).__name__, flush=True)
    finally:
        with cover_lock:
            # Keep previously successful artwork during temporary lookup failures.
            if not url and ttl == 300:
                url = cover_cache.get(key, {}).get("url")
            cover_cache[key] = {"url": url, "expires": time.time() + ttl,
                                "image_retry": time.time() + 300, "lookup_version": LOOKUP_VERSION}
            cover_pending.discard(key)
            snapshot = dict(cover_cache)
        try:
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            temp = COVER_FILE.with_suffix(".tmp")
            temp.write_text(json.dumps(snapshot, ensure_ascii=False), encoding="utf-8")
            temp.replace(COVER_FILE)
        except OSError as error:
            print("[COVER] Cache error:", type(error).__name__, flush=True)


def cover_worker():
    while True:
        fetch_cover(*next_cover_job())
        time.sleep(3)


@database_lezer
def prefetch_covers(artist, title):
    """Warm the next five official tracks only during the live edition."""
    cover_url(artist, title)
    if list_year != YEAR or phase() != "live" or len(positions) != 2000:
        return
    track, _, method = find_track(artist, title)
    if not track or method == "fuzzy":
        return
    for distance in range(1, 6):
        upcoming = positions.get(track["position"] - distance)
        if upcoming:
            cover_url(upcoming["artist"], upcoming["title"], priority=distance)


def edition_years(label):
    """Extract edition years, excluding the Top 2000 brand itself."""
    label = re.sub(r"^npo[\s_.-]*radio[\s_.-]*2[\s_.-]*(?=top)", "", label, flags=re.IGNORECASE)
    label = re.sub(r"(?<![A-Za-z0-9])top[\s_.-]*2000(?!\d)", "", label, flags=re.IGNORECASE)
    return [int(value) for value in re.findall(r"(?<!\d)(?:19|20)\d{2}(?!\d)", label)]


def lees_excel(bestand, jaar):
    from openpyxl import load_workbook

    # Herken het werkelijke formaat, ook bij een afwijkende extensie.
    if hasattr(bestand, "read"):
        inhoud = bestand.read(5 * 1024 * 1024 + 1)
    else:
        with Path(bestand).open("rb") as bron:
            inhoud = bron.read(5 * 1024 * 1024 + 1)
    if len(inhoud) > 5 * 1024 * 1024:
        raise ValueError("Excel-bestand is groter dan 5 MB.")
    if inhoud.startswith(bytes.fromhex("D0CF11E0A1B11AE1")) or inhoud[:2] in (b"\x09\x08", b"\x09\x04", b"\x09\x02"):
        import xlrd
        oud = xlrd.open_workbook(file_contents=inhoud, on_demand=True)
        from openpyxl import Workbook
        werkboek = Workbook()
        werkboek.remove(werkboek.active)
        try:
            if oud.nsheets > 20:
                raise ValueError("Te veel Excel-bladen.")
            for index in range(oud.nsheets):
                blad = oud.sheet_by_index(index)
                if blad.nrows > 10000 or blad.ncols > 100:
                    raise ValueError("Excel-blad is te groot.")
                nieuw = werkboek.create_sheet()
                for rij in range(blad.nrows):
                    nieuw.append([v if v != "" else None for v in blad.row_values(rij)])
        finally:
            oud.release_resources()
    else:
        with zipfile.ZipFile(BytesIO(inhoud)) as archief:
            delen = archief.infolist()
            if any(d.flag_bits & 1 for d in delen):
                raise ValueError("Versleutelde Excel-bestanden worden niet ondersteund.")
            if len(delen) > 1000 or sum(d.file_size for d in delen) > 32 * 1024 * 1024:
                raise ValueError("Uitgepakte Excel-inhoud is te groot.")
        werkboek = load_workbook(BytesIO(inhoud), read_only=True, data_only=True, keep_links=False)
    try:
        if len(werkboek.sheetnames) > 20:
            raise ValueError("Te veel Excel-bladen.")
        for blad in werkboek:
            if (blad.max_row or 0) > 10000 or (blad.max_column or 0) > 100:
                raise ValueError("Excel-blad is te groot.")
            kolommen = None
            nummers = []
            editie = None
            for rij in blad.iter_rows(max_row=min(blad.max_row or 10000, 10000), max_col=min(blad.max_column or 100, 100), values_only=True):
                if kolommen is None:
                    for cel in rij:
                        if isinstance(cel, str) and re.search(r"(?<![A-Za-z0-9])top[\s_.-]*2000(?!\d)", cel, re.IGNORECASE):
                            gevonden = edition_years(cel)
                            if gevonden:
                                editie = gevonden[-1]
                    kop = {str(v).strip().lower(): i for i, v in enumerate(rij) if v is not None}
                    if "notering" not in kop:
                        for alias in ("positie", "nr.", "nr", "rang", "rangnummer"):
                            if alias in kop:
                                kop["notering"] = kop[alias]
                                break
                    if "jaartal" not in kop and "jaar" in kop:
                        kop["jaartal"] = kop["jaar"]
                    if {"notering", "titel", "artiest"} <= kop.keys():
                        kolommen = kop
                    continue
                positie = rij[kolommen["notering"]]
                if positie is None or positie == "":
                    continue
                try:
                    rang = float(positie)
                except (ValueError, TypeError):
                    continue
                if not rang.is_integer() or not 1 <= rang <= 2000:
                    continue
                titel = rij[kolommen["titel"]]
                artiest = rij[kolommen["artiest"]]
                def tekst(v):
                    if v is None:
                        return ""
                    if isinstance(v, float) and v.is_integer():
                        return str(int(v))
                    return str(v).strip()
                titel, artiest = tekst(titel), tekst(artiest)
                if not titel or not artiest:
                    raise ValueError(f"Titel of artiest ontbreekt bij notering {int(rang)}")
                nummer = {"position": int(rang), "artist": display_artist(artiest.strip()), "title": titel.strip()}
                if "jaartal" in kolommen:
                    nummer["release_year"] = rij[kolommen["jaartal"]]
                nummers.append(nummer)
            if kolommen is not None:
                if editie is not None and editie != jaar:
                    raise ValueError("Excel-bestand heeft een ander editiejaar")
                return {"year": jaar, "tracks": nummers}
        raise ValueError("Kolommen Notering, Titel en Artiest ontbreken")
    finally:
        werkboek.close()


def ranking_index(loaded):
    """Index edition comparison keys; duplicate or variant collisions stay ambiguous."""
    index = {}
    for track in loaded:
        key = comparison_key(track)
        index.setdefault(key, []).append(track["position"])
    return index


history_indexes = {}
insight_tracks = {}


def history_for(track, edition=None):
    list_year = edition if edition is not None else globals()["list_year"]
    if list_year not in history_indexes:
        return {}
    key = comparison_key({**track, "_artist": track.get("_artist") or normalize_artist(track["artist"]),
                          "_title": track.get("_title") or normalize(track["title"])})
    if len(history_indexes.get(list_year, {}).get(key, [])) != 1:
        return {}
    years = sorted(y for y in history_indexes if y <= list_year)
    matches = {y: history_indexes[y].get(key, []) for y in years}
    history = [{"year": y, "position": ranks[0]} for y, ranks in matches.items() if len(ranks) == 1]
    previous = matches.get(list_year - 1)
    previous_position = previous[0] if previous and len(previous) == 1 else None
    return {
        "history": history,
        "history_years": years,
        "history_ambiguous_years": [y for y, ranks in matches.items() if len(ranks) > 1],
        "previous_position": previous_position,
        "position_change": previous_position - track["position"] if previous_position is not None else None,
        "new_since_previous": previous == [],
        "best_position": min((r["position"] for r in history), default=None),
        "history_complete": years == list(range(ARCHIVE_MIN_YEAR, list_year + 1)) and all(len(r) <= 1 for r in matches.values()),
    }


def load_database():
    global tracks, positions, list_year, history_indexes, insight_tracks, artist_spellings
    indexes = {}
    editions = {}
    active = None
    for year in range(YEAR, ARCHIVE_MIN_YEAR - 1, -1):
        kandidaten = sorted(p for p in DATA_DIR.glob("*")
                            if p.is_file() and p.suffix.lower() in (".xls", ".xlsx") and edition_years(p.stem) == [year]
                            and not p.name.startswith("~$"))
        kandidaten.sort(key=lambda p: (p.stem != f"top2000_{year}", -p.stat().st_mtime_ns, p.name))
        kandidaten.append(DATA_DIR / f"top2000_{year}.json")
        kandidaten.append(DATA_DIR / f"archive_{year}.json")
        for filename in kandidaten:
            if not filename.exists():
                continue
            try:
                if filename.suffix.lower() in (".xls", ".xlsx"):
                    data = lees_excel(filename, year)
                else:
                    with filename.open(encoding="utf-8-sig") as file:
                        data = json.load(file)
                if int(data["year"]) != year:
                    raise ValueError("Onjuist jaartal")
                loaded = [{**track, "artist": display_artist(track["artist"]), "position": int(track["position"]),
                           "_artist": normalize_artist(track["artist"]),
                           "_title": normalize(track["title"])} for track in data["tracks"]]
                ranks = {t["position"]: t for t in loaded}
                if len(loaded) != 2000 or set(ranks) != set(range(1, 2001)):
                    raise ValueError("Onvolledige ranglijst")
                indexes[year] = ranking_index(loaded)
                editions[year] = loaded
                if active is None and year in (YEAR, YEAR - 1) and not filename.name.startswith("archive_"):
                    active = (loaded, ranks, year)
                print(f"[TOP2000] Database {year} geladen: {len(loaded)} nummers", flush=True)
                break
            except Exception as error:
                print("[TOP2000] Databasefout:", type(error).__name__, flush=True)
    with database_lock:
        history_indexes = indexes
        insight_tracks = editions
        artist_spellings = build_artist_spellings(editions)
        if active is not None:
            tracks, positions, list_year = active
    if active is None:
        print("[TOP2000] Geen geldige actieve database gevonden", flush=True)


def title_year_variant(value):
    """Only recognize a trailing, bracketed recording year; keep all other digits."""
    value = str(value or "").strip()
    match = re.search(r"\s*(?:\(((?:19|20)[0-9]{2})\)|\[((?:19|20)[0-9]{2})\])$", value)
    return (normalize(value[:match.start()]), (match.group(1) or match.group(2))) if match else (normalize(value), None)


def year_variant_matches(artist, title):
    a = normalize_artist(artist)
    base, year = title_year_variant(title)
    if not a or not base:
        return []
    matches = []
    for track in tracks:
        if track["_artist"] != a:
            continue
        other_base, other_year = title_year_variant(track["title"])
        if base == other_base and (year or other_year):
            matches.append((track, other_year))
    # Do not silently choose between different recordings or conflicting years.
    return matches


def taylor_version_matches(artist, title):
    """Bridge the omitted Taylor's Version credit for a unique Taylor Swift song."""
    artist_key = normalize_artist(artist)
    if artist_key != normalize_artist("Taylor Swift"):
        return []
    def variant(value):
        value = str(value or "").strip()
        match = re.search(r"\s*(?:\(Taylor['’]s Version\)|\[Taylor['’]s Version\])$", value, re.IGNORECASE)
        return (normalize(value[:match.start()]), True) if match else (normalize(value), False)
    base, tagged = variant(title)
    if not base:
        return []
    candidates = []
    for track in tracks:
        if track["_artist"] != artist_key:
            continue
        other_base, other_tagged = variant(track["title"])
        if base == other_base and (tagged or other_tagged):
            candidates.append(track)
    return candidates


# Known equivalent credits for individual recordings. Never normalize a
# collaboration or a number/word substitution for every song by an artist.
TRACK_ALIASES = {
    (normalize_artist(artist), normalize(title)): "prince_i_would_die_4_u"
    for artist in ("Prince", "Prince & The Revolution")
    for title in ("I Would Die 4 U", "I Would Die For You")
}


@database_lezer
def find_track(artist, title):

    if not artist or not title:
        return None, None, None

    a = normalize_artist(artist)
    t = normalize(title)

    if not a or not t:
        return None, None, None

    exact = [
        track for track in tracks
        if track["_artist"] == a
        and track["_title"] == t
    ]

    if len(exact) == 1:
        return exact[0], 100.0, "exact"

    if len(exact) > 1:
        return None, None, "ambiguous"

    alias = TRACK_ALIASES.get((a, t))
    if alias is not None:
        equivalent = [
            track for track in tracks
            if TRACK_ALIASES.get((track["_artist"], track["_title"])) == alias
        ]
        if len(equivalent) == 1:
            return equivalent[0], 100.0, "track_alias"
        # A known alias must not silently resolve to a different recording.
        return None, None, "ambiguous" if equivalent else None

    variants = year_variant_matches(artist, title)
    if variants:
        _, year = title_year_variant(title)
        if len(variants) == 1 and (not year or not variants[0][1] or year == variants[0][1]):
            return variants[0][0], 100.0, "year_variant"
        return None, None, "ambiguous"

    versions = taylor_version_matches(artist, title)
    if versions:
        return (versions[0], 100.0, "title_variant") if len(versions) == 1 else (None, None, "ambiguous")

    candidates = []

    for track in tracks:

        artist_score = SequenceMatcher(
            None, a, track["_artist"]
        ).ratio()

        if artist_score < 0.90:
            continue

        title_score = SequenceMatcher(
            None, t, track["_title"]
        ).ratio()

        if title_score < 0.92:
            continue

        score = (
            artist_score * 0.45
            + title_score * 0.55
        )

        if score >= 0.94:
            candidates.append((score, track))

    candidates.sort(
        key=lambda item: item[0],
        reverse=True
    )

    if not candidates:
        return None, None, None

    if (
        len(candidates) > 1
        and candidates[0][0] - candidates[1][0] < 0.03
    ):
        return None, None, "ambiguous"

    score, track = candidates[0]

    return track, round(score * 100, 1), "fuzzy"


def update_radio(**values):

    with lock:
        radio.update(values)


def get_radio():

    with lock:
        snapshot = radio_snapshot(radio, datetime.now(TZ))
        snapshot["artist"] = radio_artist(snapshot.get("artist"))
        return snapshot


def read_exact(stream, length):

    data = stream.read(length)

    if len(data) != length:
        raise ConnectionError("Stream onderbroken")

    return data


def decode_metadata(data):
    for encoding in ("utf-8", "cp1252", "latin-1"):
        try:
            return unicodedata.normalize("NFC", data.decode(encoding))
        except UnicodeDecodeError:
            continue


@database_lezer
def repair_metadata(artist, title):
    artist = radio_artist(artist)
    # Only replace damaged characters when the complete pair uniquely matches.
    def compatible(raw, canonical, artist_field=False):
        raw = unicodedata.normalize("NFC", raw)
        canonical = unicodedata.normalize("NFC", canonical)
        if not any(c in raw for c in "?\ufffd"):
            fn = normalize_artist if artist_field else normalize
            return fn(raw) == fn(canonical)
        pattern = "".join(
            r"[^\x00-\x7f]" if c in "?\ufffd" else re.escape(c)
            for c in raw
        )
        # A literal question mark is also valid and must not be removed.
        return (raw.casefold() == canonical.casefold()
                or re.fullmatch(pattern, canonical, re.IGNORECASE) is not None)

    if not any(c in artist + title for c in "?\ufffd"):
        # Restore accents/punctuation only with an exact, uniquely matched song.
        if artist_case_key(artist) not in artist_spellings:
            a, t = normalize_artist(artist), normalize(title)
            candidates = [row for row in tracks
                          if row.get("_artist") == a and row.get("_title") == t]
            if a and t and len(candidates) == 1:
                return radio_artist(candidates[0]["artist"]), title
            if a and t and not candidates:
                variants = year_variant_matches(artist, title)
                _, year = title_year_variant(title)
                if len(variants) == 1 and (not year or not variants[0][1] or year == variants[0][1]):
                    return radio_artist(variants[0][0]["artist"]), title
        return artist, title
    candidates = [t for t in tracks
                  if compatible(artist, t["artist"], True)
                  and compatible(title, t["title"])]
    if len(candidates) == 1:
        track = candidates[0]
        return (display_artist(track["artist"]) if any(c in artist for c in "?\ufffd") else artist,
                track["title"] if any(c in title for c in "?\ufffd") else title)
    # Explicit, narrowly scoped artist spelling; works outside the ranking too.
    if artist.casefold() in ("andr? hazes", "andr\ufffd hazes"):
        return "André Hazes", title
    return artist, title


def radio_monitor():

    while True:

        try:
            print("[RADIO2] Verbinden...", flush=True)

            with requests.get(
                STREAM_URL,
                headers=HEADERS,
                stream=True,
                timeout=(10, 20)
            ) as response:

                response.raise_for_status()

                interval = int(
                    response.headers.get("icy-metaint", 0)
                )

                if interval <= 0:
                    raise RuntimeError(
                        "Geen ICY-metadata beschikbaar"
                    )

                update_radio(
                    connected=True,
                    error=None,
                    playing_music=False,
                    artist=None,
                    title=None,
                    raw=None,
                    last_updated=None,
                    metadata_status="unknown",
                    metadata_pending_since=None,
                    last_contact=timestamp()
                )

                print(
                    "[RADIO2] Verbonden:",
                    interval,
                    flush=True
                )

                last_metadata = None
                last_diagnostic = 0
                mismatch_since = None
                mismatch_pair = None
                mismatch_reported = False

                while True:

                    read_exact(response.raw, interval)

                    length = read_exact(response.raw, 1)
                    metadata_length = length[0] * 16

                    update_radio(
                        last_contact=timestamp()
                    )

                    # Empty ICY blocks are normal. The web playlist and the ICY
                    # stream can differ in timing or naming, even for long tracks.
                    # Disagreement is diagnostic, not a transport failure.
                    snapshot = get_radio()
                    rows, failure = playlist_snapshot()
                    active = active_track(rows, datetime.now(TZ)) if not failure else None
                    mismatch = (active and snapshot.get("playing_music") and
                                snapshot.get("metadata_status") == "music" and
                                (normalize_artist(active["artist"]), normalize(active["title"])) !=
                                (normalize_artist(snapshot.get("artist")), normalize(snapshot.get("title"))))
                    if mismatch:
                        pair = (snapshot["artist"], snapshot["title"], active["artist"], active["title"])
                        if pair != mismatch_pair:
                            mismatch_since, mismatch_pair = time.monotonic(), pair
                            mismatch_reported = False
                        if not mismatch_reported and time.monotonic() - mismatch_since >= 90:
                            print("[METADATA] ICY en playlist wijken af; radiostream blijft verbonden", flush=True)
                            mismatch_reported = True
                    else:
                        mismatch_since, mismatch_pair = None, None
                        mismatch_reported = False

                    if metadata_length == 0:
                        if time.monotonic() - last_diagnostic >= 60:
                            print("[METADATA] heartbeat: empty block; last title:", repr(last_metadata), flush=True)
                            last_diagnostic = time.monotonic()
                        continue

                    metadata = read_exact(
                        response.raw,
                        metadata_length
                    ).rstrip(b"\x00")

                    text = decode_metadata(metadata)

                    match = re.search(
                        r"StreamTitle='(.*?)';",
                        text
                    )

                    if not match:
                        if time.monotonic() - last_diagnostic >= 60:
                            print("[METADATA] unparsed:", repr(text[:500]), flush=True)
                            last_diagnostic = time.monotonic()
                        continue

                    full_title = match.group(1).strip()

                    if full_title == last_metadata:
                        if time.monotonic() - last_diagnostic >= 60:
                            print("[METADATA] unchanged:", repr(text[:500]), flush=True)
                            last_diagnostic = time.monotonic()
                        continue
                    print("[METADATA] raw:", repr(text[:500]), flush=True)
                    last_diagnostic = time.monotonic()

                    last_metadata = full_title

                    kind, artist, title = classify_stream_title(full_title)
                    if kind == "music":
                        artist, title = repair_metadata(artist, title)
                    now = datetime.now(TZ)
                    with lock:
                        previous = settle_metadata(dict(radio), now)
                    values = {"raw": full_title, "last_updated": now.isoformat(),
                              **metadata_transition(previous, kind, now, artist, title)}
                    if kind == "program":
                        values["program"] = full_title
                    if kind == "music":
                        print("[MUZIEK]", artist, "-", title, flush=True)
                    else:
                        print("[METADATA]", kind, full_title, flush=True)

                    if kind == "music":
                        found, _, method = find_track(values["artist"], values["title"])
                        if found is None:
                            print("[GEEN MATCH]", values["artist"], "-", values["title"],
                                  f"({method or 'niet gevonden'})", flush=True)

                    update_radio(**values)
                    if kind == "music":
                        prefetch_covers(values["artist"], values["title"])

        except Exception as error:

            update_radio(
                connected=False,
                playing_music=False,
                artist=None,
                title=None,
                metadata_status="unknown",
                metadata_pending_since=None,
                error=str(error)
            )

            print(
                "[RADIO2] Fout:",
                error,
                flush=True
            )

            time.sleep(5)


def upcoming_rankings(position):
    rows = []
    # Keep full history for the legacy five; extended rows carry only movement.
    # Detailed history for other rows is available via the existing ranking API.
    for rank in range(position - 1, max(0, position - 51), -1):
        if rank not in positions:
            continue
        row = positions[rank]
        history = history_for(row)
        if position - rank > 5:
            history = {key: history[key] for key in ("previous_position", "position_change", "new_since_previous") if key in history}
        rows.append(dict({k: row[k] for k in ("position", "artist", "title")}, **history))

    return rows


def preceding_rankings(position):
    """Official rows already passed by a confirmed live ranking cursor."""
    rows = []
    for rank in range(position + 1, min(2001, position + 51)):
        row = positions.get(rank)
        if row is None:
            continue
        history = history_for(row)
        rows.append(dict({k: row[k] for k in ("position", "artist", "title")},
                         **{k: history[k] for k in ("previous_position", "position_change", "new_since_previous") if k in history}))
    return rows


@database_lezer
def ranking_data(artist, title, test=False, *, official_track=None, require_confirmed=False):

    if artist and title:
        artist, title = repair_metadata(artist, title)
    if (official_track is not None and not test and list_year == YEAR
            and phase() == "live" and positions.get(official_track.get("position")) is official_track):
        track, confidence, method = official_track, 100.0, "npo_position"
    else:
        track, confidence, method = find_track(artist, title)
        if require_confirmed and method == "fuzzy":
            track, confidence, method = None, None, None

    active = (
        list_year == YEAR
        and phase() == "live"
        and not test
    )

    result = {
        "list_year": list_year,
        "matched": track is not None,
        "match_method": method,
        "match_confidence": confidence,
        "historical_position": None,
        "position": None,
        "total": 2000,
        "progress": None,
        "next_artist": None,
        "next_title": None,
        "next_position": None,
        "next_tracks": [],
        "next_tracks_extended": [],
        "preceding_rankings": [],
        "ranking_active": active
    }

    if track is None:
        return result

    position = track["position"]
    result.update(history_for(track))
    result["release_year"] = track.get("release_year")
    artist_key = normalize_artist(track["artist"])
    result["artist_edition_count"] = sum((t.get("_artist") or normalize_artist(t["artist"])) == artist_key for t in positions.values())

    next_track = positions.get(position - 1)
    result["next_tracks_extended"] = upcoming_rankings(position)

    result["next_tracks"] = result["next_tracks_extended"][:5]
    if active:
        result["preceding_rankings"] = preceding_rankings(position)

    if not active and not test:
        result["historical_position"] = position
        if next_track:
            result.update(next_artist=next_track["artist"],
                          next_title=next_track["title"],
                          next_position=next_track["position"])
        return result

    result.update({
        "position": position,
        "progress": round(
            (2001 - position) / 2000 * 100,
            2
        ),
        "next_artist": (
            next_track["artist"] if next_track else None
        ),
        "next_title": (
            next_track["title"] if next_track else None
        ),
        "next_position": (
            next_track["position"] if next_track else None
        )
    })

    return result


PROGRAM_URL = 'https://www.nporadio2.nl/api/broadcasts'
program_lock = threading.Lock()
program_schedule = []
program_updated = None
program_error = None


def presenter_names(value):
    """Normalize presenter names without inventing missing metadata."""
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, dict):
        return presenter_names(value.get('name'))
    if isinstance(value, list):
        names = [presenter_names(item) for item in value]
        return ', '.join(dict.fromkeys(name for name in names if name))
    return ''


def parse_schedule(payload):
    if payload.get('success') is not True or not isinstance(payload.get('data'), list):
        raise ValueError('Ongeldige programmering')
    result = []
    for item in payload['data']:
        start = datetime.fromisoformat(item['startdatetime'])
        end = datetime.fromisoformat(item['stopdatetime'])
        start = start.replace(tzinfo=TZ) if start.tzinfo is None else start.astimezone(TZ)
        end = end.replace(tzinfo=TZ) if end.tzinfo is None else end.astimezone(TZ)
        if end <= start:
            continue
        result.append(dict(start=start, end=end, name=item['title'].strip(),
                           dj=official_presenter(start, end, item['title'], presenter_names(item.get('presenters'))),
                           image=item.get('image_url_200x200') or item.get('image_url')))
    if not result:
        raise ValueError('Lege programmering')
    return sorted(result, key=lambda x: x['start'])


def merge_schedule(previous, incoming, now):
    # Fresh schedule wins over any overlapping older item. Keep known
    # future broadcasts on either side of the API's publication window.
    retained = [p for p in previous if p["end"] > now and
                not any(p["start"] < n["end"] and n["start"] < p["end"] for n in incoming)]
    return sorted(retained + incoming, key=lambda p: p["start"])


def program_worker():
    global program_schedule, program_updated, program_error
    while True:
        try:
            response = requests.get(PROGRAM_URL, timeout=(5, 10), headers={'User-Agent': 'Top2000-Monitor/3.5'})
            response.raise_for_status()
            schedule = parse_schedule(response.json())
            with program_lock:
                now = datetime.now(TZ)
                program_schedule = merge_schedule(program_schedule, schedule, now)
                program_updated = timestamp()
                program_error = None
        except Exception as error:
            with program_lock:
                program_error = str(error)
            print('[PROGRAMMA API]', error, flush=True)
        time.sleep(60)


def program_data(now=None):
    now = now or datetime.now(TZ)
    with program_lock:
        schedule = list(program_schedule)
        updated, error = program_updated, program_error
    current = next((p for p in reversed(schedule) if p['start'] <= now < p['end']), None)
    upcoming = next((p for p in schedule if p['start'] > now), None)
    return dict(program_name=current['name'] if current else None,
                dj_name=current['dj'] if current else None,
                program_image=current['image'] if current else None,
                program_start=current['start'].isoformat() if current else None,
                program_end=current['end'].isoformat() if current else None,
                program_progress=round(100*(now.timestamp()-current['start'].timestamp())/(current['end'].timestamp()-current['start'].timestamp()), 1) if current else None,
                next_program=upcoming['name'] if upcoming else None,
                next_dj=upcoming['dj'] if upcoming else None,
                next_program_start=upcoming['start'].isoformat() if upcoming else None,
                program_available=current is not None, program_stale=error is not None,
                program_updated=updated, program_error=error)


@app.route('/program')
def program_endpoint():
    return jsonify(program_data())


@app.route("/")
@database_lezer
def home():

    current = get_radio()

    return jsonify({
        "service": "Top 2000 Server",
        "version": "3.5",
        "status": "online",
        "year": YEAR,
        "list_year": list_year,
        "tracks_loaded": len(tracks),
        "phase": phase(),
        "radio_connected": current["connected"]
    })


def live_playlist_status(rows, failure, now):
    # Source health is independent of audio transport and ICY recognition.
    # An expected long track stays current until its published end.
    delayed, latest = playlist_status(rows, failure, now, live=START <= now < END)
    active = not delayed and active_track(rows, now) is not None
    if latest is None:
        state = "unknown"
    elif now >= latest["end"] + PLAYLIST_OUTAGE_GRACE:
        state = "outage"
    elif delayed:
        state = "delayed"
    elif active:
        state = "current"
    elif now >= latest["end"]:
        state = "program"
    else:
        state = "unknown"  # Ambiguous overlapping rows.
    return {
        "playlist_state": state,
        "playlist_delayed": delayed,
        "playlist_active": active,
        "playlist_last_track_start": latest["start"].isoformat() if latest else None,
        "playlist_last_track_end": latest["end"].isoformat() if latest else None,
    }, latest


@app.route("/health")
@database_lezer
def health():

    current = get_radio()
    rows, failure = playlist_snapshot()
    playlist, _ = live_playlist_status(rows, failure, datetime.now(TZ))

    return jsonify({
        "status": "healthy",
        **playlist,
        "app_version": APP_VERSION,
        "ranking_search": True,
        "radio_connected": current["connected"],
        "last_contact": current["last_contact"],
        "error": current["error"],
        "database_loaded": len(tracks) == 2000,
        "list_year": list_year,
        "auto_imported_year": auto_settings().get("imported_year")
    })


@app.route("/radio2")
def radio2():
    return jsonify(get_radio())


@database_lezer
def resolve_live_metadata(current, rows, playlist_failure, now):
    """Use a fresh, unique, explicitly ranked NPO track, not a time estimate.

    ICY remains authoritative for interruptions and a conflicting confirmed
    song (the web and audio streams do not always change at the same instant).
    """
    current = dict(current)
    current.setdefault("metadata_source", "icy")
    playlist, latest = live_playlist_status(rows, playlist_failure, now)
    current.update(playlist)
    delayed = playlist["playlist_delayed"]
    active = active_track(rows, now) if not delayed else None
    # In a live edition, generic programme markers during an outage cannot
    # establish that a song ended. An unchanged ICY title cannot either.
    if delayed and START <= now < END and current.get("connected"):
        stale = not fresh_icy_during_outage(current, now)
        if latest and current.get("playing_music") and now >= latest["end"] + LIVE_PLAYLIST_GAP_GRACE:
            # Reconnecting may re-deliver the old title with a new timestamp.
            stale = stale or (normalize_artist(current.get("artist")) == normalize_artist(latest["artist"])
                              and normalize(current.get("title")) == normalize(latest["title"]))
        if stale or current.get("metadata_status") in {"program", "transition", "unknown"}:
            current.update(artist=None, title=None, playing_music=False,
                           metadata_status="unknown", metadata_source="unavailable")
    # When the playlist recovers, an old unchanged ICY title must not veto an
    # actually current playlist entry forever. Keep normal short disagreements.
    if active and START <= now < END and current.get("connected"):
        stale = bool(current.get("last_updated")) and not fresh_icy_during_outage(current, now)
        if current.get("playing_music"):
            old_row = matching_track(rows, current.get("artist"), current.get("title"), normalize_artist, normalize)
            stale = stale or (old_row is not None and now >= old_row["end"] + LIVE_PLAYLIST_GAP_GRACE)
        if stale:
            current.update(artist=None, title=None, playing_music=False,
                           metadata_status="unknown", metadata_source="unavailable")
    official = None
    artwork = None
    kind = current.get("metadata_status")
    if not current.get("connected") or kind in {"news", "advertisement", "transition"}:
        return current, official, artwork
    if (active and START <= now < END and list_year == YEAR and phase() == "live"
            and len(positions) == 2000 and len(tracks) == 2000):
        rank = active.get("position")
        row = positions.get(rank) if type(rank) is int and 1 <= rank <= 2000 else None
        if row is not None:
            # Never transfer a contradictory explicit credit to another rank.
            # Unmatched names are expected: the numbered NPO entry itself is
            # authoritative even when artist AND title use different spellings.
            api_track, _, api_method = find_track(active["artist"], active["title"])
            icy_track, _, icy_method = (find_track(current.get("artist"), current.get("title"))
                                        if current.get("playing_music") else (None, None, None))
            api_conflict = api_track is not None and api_track["position"] != rank and api_method != "fuzzy"
            icy_conflict = icy_track is not None and icy_track["position"] != rank and icy_method != "fuzzy"
            if not api_conflict and not icy_conflict and kind in {"music", "program", "unknown"}:
                official = row
                artwork = active.get("image")
                current.update(artist=radio_artist(row["artist"]), title=row["title"],
                               playing_music=True, metadata_status="music",
                               metadata_source="npo_position")
                return current, official, artwork

    # Keep the existing ordinary playlist fallback; a numbered row that could
    # not be validated must not bypass the checks above during the live edition.
    if active and not current.get("playing_music") and kind in {"unknown", "program"} and (
            active.get("position") is None or not START <= now < END):
        artist, title = repair_metadata(active["artist"], active["title"])
        current.update(artist=artist, title=title, playing_music=True, metadata_status="music",
                       metadata_source="npo_playlist")
    return current, official, artwork


@app.route("/nowplaying")
@database_lezer
def nowplaying():

    rows, playlist_failure = playlist_snapshot()
    current, official, official_artwork = resolve_live_metadata(
        get_radio(), rows, playlist_failure, datetime.now(TZ))
    current["broadcast_type"] = broadcast_type(current)
    current["playlist_available"] = bool(rows) and not playlist_failure
    current["playlist_error"] = playlist_failure
    if list_year == YEAR and phase() == "countdown" and len(positions) == 2000:
        if datetime.now(TZ) >= START - timedelta(minutes=30):
            for rank in range(2000, 1995, -1):
                track = positions.get(rank)
                if track:
                    cover_url(track["artist"], track["title"], priority=rank * -1 + 2001)
    if current["connected"] and current["playing_music"]:
        prefetch_covers(current["artist"], current["title"])

    artwork = live_cover_url(current, official_artwork)
    return jsonify({
        **current,
        **program_data(),
        "cover_url": artwork,
        "cover_id": local_cover_id(artwork),
        **ranking_data(
            current["artist"],
            current["title"],
            official_track=official,
            require_confirmed=current["playlist_delayed"] and phase() == "live"
        ),
        "year": YEAR,
        "phase": phase(),
        "mode": "live"
    })


@app.route("/test")
@database_lezer
def test():

    artist = "Billy Joel"
    title = "We Didn't Start The Fire"

    return jsonify({
        "station": "NPO Radio 2",
        "artist": artist,
        "title": title,
        "cover_url": cover_url(artist, title),
        **ranking_data(
            artist,
            title,
            test=True
        ),
        "year": list_year,
        "mode": "test"
    })


def estimate_anchor():
    now = datetime.now(TZ)
    if now < START:
        return START, 2000
    rows, playlist_failure = playlist_snapshot()
    current, official, _ = resolve_live_metadata(get_radio(), rows, playlist_failure, now)
    if now >= END or not current.get("connected") or not current.get("playing_music"):
        return now, None
    match = ranking_data(current.get("artist"), current.get("title"), official_track=official,
                         require_confirmed=current["playlist_delayed"])
    return now, match.get("position")


def estimated_playtime(position, anchor):
    """Coarse estimate, never an official schedule."""
    if list_year != YEAR or len(positions) != 2000 or type(position) is not int or not 1 <= position <= 2000:
        return None
    now, rank = anchor
    if type(rank) is not int or not 1 <= position <= rank <= 2000:
        return None
    if now != START and position == rank:
        return None
    return (now + (END - now) * ((rank - position) / rank)).isoformat()



def airtime_fields(position, anchor):
    """Official hour ranges take precedence, never pretend they are minute estimates."""
    if list_year == YEAR and len(positions) == 2000:
        block = broadcast_schedule.get(position)
        if block:
            return dict(broadcast_start=block[0].isoformat(), broadcast_end=block[1].isoformat(),
                        airtime_source="official", estimated_time=None)
    estimate = estimated_playtime(position, anchor)
    return dict(broadcast_start=None, broadcast_end=None,
                airtime_source="estimated" if estimate else None, estimated_time=estimate)


def edition_insights(edition, loaded):
    from collections import Counter
    artists = Counter()
    labels = {}
    decades = Counter()
    unknown = 0
    release_years = []
    for track in sorted(loaded, key=lambda t: t["position"]):
        artist = track["_artist"]
        artists[artist] += 1
        labels.setdefault(artist, track["artist"])
        try:
            year = float(track.get("release_year"))
            if not year.is_integer() or not 1900 <= year <= edition:
                raise ValueError()
            decades[int(year) // 10 * 10] += 1
            release_years.append((int(year), track))
        except (ValueError, TypeError, OverflowError):
            unknown += 1
    previous = history_indexes.get(edition - 1)
    current = ranking_index(loaded)
    rises, falls = [], []
    if previous is not None:
        for track in loaded:
            key = comparison_key(track)
            if len(current[key]) != 1:
                continue
            ranks = previous.get(key, [])
            if len(ranks) == 1:
                delta = ranks[0] - track["position"]
                row = {**history_for(track, edition), "artist": track["artist"], "title": track["title"], "position": track["position"], "previous_position": ranks[0], "change": delta}
                if delta > 0:
                    rises.append(row)
                elif delta < 0:
                    falls.append(row)
    incoming, removed = edition_changes(loaded, insight_tracks.get(edition - 1, [])) if previous is not None else ([], [])
    ambiguous_keys = {key for key, ranks in current.items() if len(ranks) > 1}
    if previous is not None:
        ambiguous_keys.update(key for key, ranks in previous.items() if len(ranks) > 1)
    ambiguous_current = sum(len(current.get(key, [])) for key in ambiguous_keys)
    ambiguous_previous = sum(len((previous or {}).get(key, [])) for key in ambiguous_keys)
    # Only distinguish a debut from a return, or claim an unbroken run,
    # if every historical edition is present and the identity is unambiguous.
    complete_archive = all(y in history_indexes for y in range(ARCHIVE_MIN_YEAR, edition + 1))
    by_rank = {t["position"]: t for t in loaded}
    debuts, returns, uninterrupted = [], [], []
    if complete_archive:
        for item in incoming:
            original = by_rank[item["position"]]
            h = history_for(original, edition)
            if h.get("history_complete"):
                (returns if len(h["history"]) > 1 else debuts).append(item)
        for t in loaded:
            h = history_for(t, edition)
            if h.get("history_complete") and len(h["history"]) == edition - ARCHIVE_MIN_YEAR + 1:
                uninterrupted.append(dict(position=t["position"], artist=t["artist"], title=t["title"]))
    def release_row(item):
        year, t = item
        return dict(position=t["position"], artist=t["artist"], title=t["title"], release_year=year)
    extra = dict(archive_complete=complete_archive,
                 debuts=debuts if complete_archive and previous is not None else None,
                 returns=returns if complete_archive and previous is not None else None,
                 uninterrupted=sorted(uninterrupted, key=lambda t:t["position"]) if complete_archive else None,
                 oldest=release_row(min(release_years, key=lambda t:(t[0], t[1]["position"]))) if release_years else None,
                 newest=release_row(min(release_years, key=lambda t:(-t[0], t[1]["position"]))) if release_years else None,
                 average_age=round(edition - sum(y for y, _ in release_years)/len(release_years), 1) if release_years else None)
    return dict(year=edition, total=len(loaded), artist_count=len(artists),
                top_artists=[dict(artist=labels[k], count=v) for k,v in sorted(artists.items(), key=lambda kv: (-kv[1], kv[0]))[:10]],
                decades=[dict(decade=k, count=v) for k,v in sorted(decades.items())],
                unknown_release_year=unknown, previous_available=previous is not None,
                new_entries=len(incoming) if previous is not None else None,
                removed_entries=len(removed) if previous is not None else None, incoming=incoming, removed=removed,
                ambiguous_current=ambiguous_current if previous is not None else None,
                ambiguous_previous=ambiguous_previous if previous is not None else None,
                rises=sorted(rises, key=lambda t: (-t["change"], t["position"]))[:10],
                falls=sorted(falls, key=lambda t: (t["change"], t["position"]))[:10], **extra)


@app.route("/insights")
@database_lezer
def insights():
    years = sorted(insight_tracks, reverse=True)
    try:
        edition = int(request.args.get("year", years[0] if years else 0))
    except ValueError:
        return jsonify(error="Ongeldige editie"), 400
    if not years:
        return jsonify(years=[], stats=None)
    if edition not in insight_tracks:
        return jsonify(error="Editie niet beschikbaar"), 404
    return jsonify(years=years, stats=edition_insights(edition, insight_tracks[edition]))


def artist_insights(artist, editions):
    key = normalize_artist(artist)
    years = sorted(editions)
    songs = {}
    counts = []
    best = None
    def title_key(t):
        return comparison_key({**t, "artist": t.get("artist", artist)})[1]
    ambiguous_titles = set()
    for edition in editions.values():
        seen = set()
        for t in edition:
            if t["_artist"] == key:
                canonical = title_key(t)
                if canonical in seen:
                    ambiguous_titles.add(canonical)
                seen.add(canonical)
    for year in years:
        matches = [t for t in editions[year] if t["_artist"] == key]
        counts.append({"year": year, "count": len(matches)})
        for t in sorted(matches, key=lambda t: t["position"]):
            canonical = title_key(t)
            distinct = t["_title"] if canonical in ambiguous_titles else canonical
            song = songs.setdefault(distinct, {"title": t["title"], "count": 0, "best_position": t["position"], "best_year": year})
            song["title"] = t["title"]
            song["count"] += 1
            if t["position"] <= song["best_position"]:
                song.update(best_position=t["position"], best_year=year)
            if best is None or t["position"] <= best["position"]:
                best = {"position": t["position"], "year": year, "title": t["title"]}
    return {"artist": artist, "years": counts, "total": sum(r["count"] for r in counts),
            "unique_tracks": len(songs), "best": best,
            "tracks": sorted(songs.values(), key=lambda t: (t["best_position"], t["title"]))}


def live_insight_stats(loaded, played, edition):
    from collections import Counter
    rows = [t for t in loaded if t["position"] > 2000 - played]
    artists, decades = Counter(), Counter()
    unknown, incoming, movements = 0, 0, []
    previous_available = edition - 1 in history_indexes
    for t in rows:
        artists[normalize_artist(t["artist"])] += 1
        try:
            year = float(t.get("release_year"))
            if not year.is_integer() or not 1900 <= year <= edition:
                raise ValueError()
            decades[int(year)//10*10] += 1
        except (ValueError, TypeError, OverflowError):
            unknown += 1
        h = history_for(t, edition)
        incoming += int(h.get("new_since_previous") is True)
        if h.get("position_change") is not None:
            movements.append(dict(position=t["position"], artist=t["artist"], title=t["title"], change=h["position_change"]))
    return dict(year=edition, played=len(rows), artist_count=len(artists),
                decades=[dict(decade=k,count=v) for k,v in sorted(decades.items())],
                unknown_release_year=unknown, incoming=incoming if previous_available else None,
                biggest_rise=max((t for t in movements if t["change"]>0), key=lambda t:t["change"], default=None),
                biggest_fall=min((t for t in movements if t["change"]<0), key=lambda t:t["change"], default=None))


@app.route("/live-insights")
@database_lezer
def live_insights():
    try:
        year, played = int(request.args["year"]), int(request.args["played"])
    except (KeyError, ValueError):
        return jsonify(error="Ongeldige voortgang"), 400
    if not 0 <= played <= 2000 or year != YEAR or list_year != year or len(positions) != 2000:
        return jsonify(error="Ranglijst niet beschikbaar"), 404
    return jsonify(live_insight_stats(positions.values(), played, year))


@app.route("/music-facts")
def music_facts():
    try:
        year, rank = int(request.args["year"]), int(request.args["position"])
    except (KeyError, ValueError):
        return jsonify(error="Ongeldige notering"), 400
    with database_lock:
        track = positions.get(rank) if year == list_year else None
        if not track:
            return jsonify(error="Notering niet beschikbaar"), 404
        artist, title = track["artist"], track["title"]
    # External metadata must never hold the database lock or block live polling.
    return jsonify(year=year, position=rank, article=background(artist, title))


@app.route("/artist-insights")
@database_lezer
def artist_lookup():
    artist = request.args.get("artist", "").strip()
    if not artist or len(artist) > 160 or not normalize_artist(artist):
        return jsonify(error="Ongeldige artiest"), 400
    return jsonify(artist_insights(artist, insight_tracks))


@app.route("/companion-schedule")
@database_lezer
def companion_schedule():
    """Only public ranking data; personal selection stays in Home Assistant."""
    now = datetime.now(TZ)
    anchor = estimate_anchor()
    ready = list_year == YEAR and len(positions) == 2000
    rows = [dict(position=position, artist=track["artist"], title=track["title"],
                 **airtime_fields(position, anchor))
            for position, track in sorted(positions.items(), reverse=True)] if ready else []
    return jsonify(year=YEAR, phase=phase_at(now, START, END), as_of=now.isoformat(),
                   ready=ready, tracks=rows)


@app.route("/companion-artwork")
@database_lezer
def companion_artwork():
    try:
        year = int(request.args["year"])
        position = int(request.args["position"])
    except (ValueError, KeyError):
        return jsonify(error="Ongeldige notering"), 400
    if list_year != year or not 1 <= position <= 2000 or position not in positions:
        return jsonify(error="Notering niet beschikbaar"), 404
    track = positions[position]
    url = cover_url(track["artist"], track["title"], priority=2)
    return jsonify(year=year, position=position, cover_url=url if artwork_id(url) else None)


@app.route("/day-planning")
@database_lezer
def day_planning():
    """Upcoming estimated tracks for one broadcast day, in broadcast order."""
    days = [(START + timedelta(days=i)).date().isoformat() for i in range((END - START).days)]
    now, rank = estimate_anchor()
    try:
        day = int(request.args.get("day", max(0, min(len(days)-1, (now.date()-START.date()).days))))
        offset = int(request.args.get("offset", 0))
        if not 0 <= day < len(days) or not 0 <= offset <= 2000:
            raise ValueError()
    except ValueError:
        return jsonify(error="Ongeldige dag of offset"), 400
    official = list_year == YEAR and len(positions) == 2000
    has_schedule = official and bool(broadcast_schedule)
    known_rank = type(rank) is int and 1 <= rank <= 2000
    status = "waiting" if not official else "finished" if now >= END else "unavailable" if not (has_schedule or known_rank) else "ready"
    rows = []
    if status == "ready":
        for position, track in sorted(positions.items(), reverse=True):
            fields = airtime_fields(position, (now, rank))
            planned = fields["broadcast_start"] or fields["estimated_time"]
            if fields["airtime_source"] == "official" and now > START:
                if known_rank and position >= rank:
                    continue
                if not known_rank and datetime.fromisoformat(fields["broadcast_end"]) <= now:
                    continue
            if planned and datetime.fromisoformat(planned).date().isoformat() == days[day]:
                rows.append(dict(position=position, artist=track["artist"], title=track["title"], **fields))
    offset = min((offset//50)*50, max(0, ((len(rows)-1)//50)*50))
    return jsonify(year=YEAR, days=days, day=day, status=status, total=len(rows), offset=offset, page_size=50, schedule_source="official" if has_schedule else "estimated", tracks=rows[offset:offset+50])


def archive_track_history(artist, title):
    """Only unambiguous matches in loaded editions; no fuzzy title search."""
    key = comparison_key({"artist": artist, "_artist": normalize_artist(artist), "_title": normalize(title)})
    years = sorted(history_indexes)
    matches = {year: history_indexes[year].get(key, []) for year in years}
    return {"years": years,
            "history": [{"year": year, "position": ranks[0]} for year, ranks in matches.items() if len(ranks) == 1],
            "ambiguous_years": [year for year, ranks in matches.items() if len(ranks) > 1]}


@app.route("/track-history")
@database_lezer
def track_history():
    artist = request.args.get("artist", "").strip()
    title = request.args.get("title", "").strip()
    if not artist or not title or len(artist) > 300 or len(title) > 300:
        return jsonify(error="Ongeldige artiest of titel"), 400
    return jsonify(archive_track_history(artist, title))


@app.route("/ranking")
@database_lezer
def ranking_search():
    query = request.args.get("q", "").strip()
    if len(query) > 120:
        return jsonify(error="Zoekterm te lang"), 400
    limit = 50
    try:
        offset = max(0, min(2000, int(request.args.get("offset", "0"))))
    except ValueError:
        return jsonify(error="Ongeldige offset"), 400
    term = normalize(query)
    rank_query = query.lstrip("#")
    matches = []
    for rank, track in sorted(positions.items()):
        if query and (rank != int(rank_query) if rank_query.isascii() and rank_query.isdecimal() else not term or term not in normalize(track["artist"] + " " + track["title"])):
            continue
        matches.append(track)
    anchor = estimate_anchor()
    return jsonify(year=list_year, official=list_year == YEAR and len(positions) == 2000,
                   total=len(matches), offset=offset,
                   tracks=[dict(position=t["position"], artist=t["artist"], title=t["title"], **airtime_fields(t["position"], anchor), **history_for(t)) for t in matches[offset:offset+limit]])


@app.route("/track/<int:position>")
@database_lezer
def track_lookup(position):

    track = positions.get(position)

    if not track:
        return jsonify({
            "error": "Positie niet gevonden"
        }), 404

    return jsonify({
        "year": list_year,
        **history_for(track),
        **{
            key: value
            for key, value in track.items()
            if not key.startswith("_")
        }
    })


@app.route("/countdown")
@database_lezer
def countdown():

    now = datetime.now(TZ)

    seconds = max(
        0,
        int((START - now).total_seconds())
    )

    days, remaining = divmod(seconds, 86400)
    hours, remaining = divmod(remaining, 3600)
    minutes, seconds = divmod(remaining, 60)

    return jsonify({
        "year": YEAR,
        "phase": phase(),
        "days": days,
        "hours": hours,
        "minutes": minutes,
        "seconds": seconds,
        "text": f"{days}D {hours:02d}U",
        "start": START.isoformat(),
        "end": END.isoformat(),
        "reveal": reveal_status(YEAR, now, auto_settings(), YEAR in history_indexes)
    })




# Personal vote lists: only artist/title and a local label are persisted.
vote_lock = threading.Lock()
VOTE_LIMIT = 10
VOTE_URL = re.compile(r"https://npo\.nl/luister/stem/npo-radio-2-top-2000-(\d{4})/inzending/([0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12})")

def clean_votes(items):
    if not isinstance(items, list) or not 1 <= len(items) <= 35:
        raise ValueError("Kies 1 tot 35 nummers.")
    result = []
    seen = set()
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Ongeldig nummer.")
        artist, title = item.get("artist"), item.get("title")
        if not all(isinstance(v, str) and 0 < len(v.strip()) <= 300 for v in (artist, title)):
            raise ValueError("Ongeldige artiest of titel.")
        key = (normalize_artist(artist), normalize(title))
        if not all(key) or key in seen:
            raise ValueError("Dubbel of ongeldig nummer.")
        seen.add(key)
        result.append(dict(artist=artist.strip(), title=title.strip()))
    return result

def parse_vote_page(html, submission):
    from html.parser import HTMLParser
    class Payload(HTMLParser):
        def __init__(self):
            super().__init__()
            self.in_script = False
            self.parts = []
        def handle_starttag(self, tag, attrs):
            if tag == "script":
                self.in_script = True
        def handle_endtag(self, tag):
            if tag == "script":
                self.in_script = False
        def handle_data(self, data):
            if not self.in_script:
                return
            match = re.fullmatch(r"\s*self\.__next_f\.push\((\[.*\])\)\s*;?\s*", data, re.S)
            if match:
                frame = json.loads(match.group(1))
                if len(frame) >= 2 and frame[0] == 1 and isinstance(frame[1], str):
                    self.parts.append(frame[1])
    parser = Payload()
    parser.feed(html)
    def walk(obj, depth=0):
        if depth > 80:
            return
        if isinstance(obj, dict):
            if isinstance(obj.get("tracks"), list) and obj["tracks"] and all(isinstance(t, dict) and "artist" in t and "title" in t for t in obj["tracks"]):
                yield obj["tracks"]
            for value in obj.values():
                yield from walk(value, depth + 1)
        elif isinstance(obj, list):
            for value in obj:
                yield from walk(value, depth + 1)
    found = []
    payload = "".join(parser.parts)
    if json.dumps(submission) not in payload:
        raise ValueError("Onbekende inzending.")
    for line in payload.splitlines():
        _, _, raw = line.partition(":")
        try:
            value = json.loads(raw)
        except ValueError:
            continue
        found.extend(walk(value))
    if len(found) != 1:
        raise ValueError("Stemlijst niet herkenbaar. Gebruik handmatige invoer.")
    return clean_votes(found[0])

def fetch_vote_list(url):
    match = VOTE_URL.fullmatch(url.strip())
    if not match or int(match[1]) != YEAR:
        raise ValueError("Gebruik een officiële NPO-stemlijstlink voor de ingestelde editie.")
    # Fixed host/path only, no redirects, cookies or credentials.
    with requests.get(match[0], timeout=(5, 10), stream=True, allow_redirects=False) as response:
        if response.status_code != 200:
            raise ValueError("Stemlijst niet beschikbaar.")
        data = bytearray()
        for chunk in response.iter_content(16384):
            data.extend(chunk)
            if len(data) > 2 * 1024 * 1024:
                raise ValueError("Stemlijstpagina te groot.")
    return parse_vote_page(data.decode("utf-8"), match[2])

def read_votes():
    path = DATA_DIR / "stemlijsten.json"
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []

def save_votes(lists):
    import tempfile
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=DATA_DIR, delete=False) as tmp:
        path = Path(tmp.name)
        try:
            json.dump(lists, tmp, ensure_ascii=False)
            tmp.flush()
            os.fsync(tmp.fileno())
            path.replace(DATA_DIR / "stemlijsten.json")
        finally:
            path.unlink(missing_ok=True)

def manage_votes(form):
    action = form.get("vote_action")
    if action == "delete":
        with vote_lock:
            save_votes([v for v in read_votes() if v["id"] != form.get("vote_id")])
        return "Stemlijst verwijderd."
    label = form.get("vote_label", "").strip()
    if not 1 <= len(label) <= 60:
        raise ValueError("Geef de stemlijst een naam (maximaal 60 tekens).")
    if action == "import":
        items = fetch_vote_list(form.get("vote_url", ""))
    elif action == "manual":
        lines = [line.split(" | ", 1) for line in form.get("vote_manual", "").splitlines() if line.strip()]
        if any(len(line) != 2 for line in lines):
            raise ValueError("Gebruik per regel Artiest | Titel.")
        items = clean_votes([dict(artist=a, title=t) for a,t in lines])
    else:
        raise ValueError("Onbekende actie.")
    with vote_lock:
        lists = read_votes()
        existing = next((v for v in lists if v["year"] == YEAR and v["label"] == label), None)
        if existing:
            existing["tracks"] = items
        else:
            if sum(v["year"] == YEAR for v in lists) >= VOTE_LIMIT:
                raise ValueError("Maximaal tien stemlijsten per editie; verwijder eerst een lijst.")
            lists.append(dict(id=secrets.token_hex(12), label=label, year=YEAR, tracks=items))
        save_votes(lists)
    return "Stemlijst opgeslagen."

def vote_live_variant(title):
    """Recognize explicit live credits, including truncated NPO vote titles.

    Do not strip arbitrary parentheses or match a live recording to a studio
    recording. A named performance is not interchangeable with another one.
    """
    match = re.fullmatch(
        r"(.+?)\s*(?:\((live(?:\s+(?:from|at|in|on)\s+[^()]+)?)\)?"
        r"|\[(live(?:\s+(?:from|at|in|on)\s+[^\[\]]+)?)\]?)",
        str(title or "").strip(), re.IGNORECASE,
    )
    if not match:
        return None
    base = normalize(match[1])
    credit = normalize(match[2] or match[3])
    return (base, credit) if base and credit else None


def vote_match_indexes(ranking):
    exact, live = {}, {}
    for track in ranking:
        artist = normalize_artist(track["artist"])
        exact.setdefault((artist, normalize(track["title"])), []).append(track)
        variant = vote_live_variant(track["title"])
        if variant:
            live.setdefault((artist, variant[0]), []).append((variant[1], track))
    return exact, live


def vote_matches(item, exact, live):
    artist = normalize_artist(item["artist"])
    candidates = exact.get((artist, normalize(item["title"])), [])
    if candidates:  # Exact or ambiguous exact matches always take precedence.
        return candidates
    variant = vote_live_variant(item["title"])
    if variant:
        base, credit = variant
        candidates = live.get((artist, base), [])
        # Only bridge generic and detailed live credits when unambiguous.
        # Conflicting named performances must not be assigned a rank.
        if len(candidates) > 1:
            return [track for _, track in candidates]
        return [track for other, track in candidates if credit == "live" or other == "live"]
    return []


@app.route("/votes")
@database_lezer
def votes_endpoint():
    with vote_lock:
        lists = read_votes()
    ready = list_year == YEAR and len(tracks) == 2000
    exact, live = vote_match_indexes(tracks if ready else [])
    output = []
    anchor = estimate_anchor()
    for vote in lists:
        if vote["year"] != YEAR:
            continue
        entries = []
        for item in vote["tracks"]:
            matches = vote_matches(item, exact, live)
            matched = matches[0] if len(matches) == 1 else None
            position = matched["position"] if matched is not None else None
            # Return the official credit/title for matched entries, without
            # changing the stored vote list. This also helps favorites imports.
            display = dict(artist=display_artist(item["artist"]), title=item["title"])
            if matched is not None:
                display = dict(artist=display_artist(matched["artist"]), title=matched["title"])
            entries.append(dict(**display, position=position, ambiguous=len(matches)>1, **airtime_fields(position, anchor)))
        output.append(dict(id=vote["id"], label=vote["label"], tracks=entries))
    return jsonify(year=YEAR, ready=ready, lists=output)

# Official Excel downloads; never accept arbitrary URLs from the browser.
OFFICIAL_RANKINGS = {
    2020: "https://cms-assets.nporadio.nl/npoRadio2/TOP-2000-2020.xlsx",
    2021: "https://cms-assets.nporadio.nl/npoRadio2/TOP-2000-2021.xlsx?v=1639653660",
    2022: "https://cms-assets.nporadio.nl/npoRadio2/NPORadio2Top2000-2022.xlsx?v=1671017631",
    2023: "https://cms-assets.nporadio.nl/npoRadio2/Top-2000-2023.xlsx?v=1702626713",
    2024: "https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-2024.xlsx?v=1733863989",
    2025: "https://cms-assets.nporadio.nl/npoRadio2/TOP2000-2025.xls?v=1765830938",
    2026: "https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2026.xlsx?v=1797239213",
}
download_status = {"running": False, "message": ""}

def store_ranking(tijdelijk, jaar, extensie):
    with tijdelijk.open("rb") as bron:
        gegevens = lees_excel(bron, jaar)
    nummers = gegevens["tracks"]
    if len(nummers) != 2000 or {n["position"] for n in nummers} != set(range(1, 2001)):
        raise ValueError("De lijst moet alle 2000 unieke posities bevatten.")
    # Bereid alle gegevens voor voordat de bestaande lijst wordt vervangen.
    geladen = [{**n, "artist": display_artist(n["artist"]), "_artist": normalize_artist(n["artist"]), "_title": normalize(n["title"])} for n in nummers]
    rangen = {n["position"]: n for n in geladen}
    doel = DATA_DIR / f"top2000_{jaar}{extensie}"
    andere_extensie = ".xlsx" if extensie == ".xls" else ".xls"
    alternatief = DATA_DIR / f"top2000_{jaar}{andere_extensie}"
    # Bewaar de vorige bestanden; een mislukte vervanging mag ze niet wissen.
    import shutil
    for oud_pad in (doel, alternatief):
        if oud_pad.exists():
            shutil.copy2(oud_pad, oud_pad.with_suffix(oud_pad.suffix + ".bak"))
    tijdelijk.replace(doel)
    (DATA_DIR / f"archive_{jaar}.json").unlink(missing_ok=True)
    # Bij twee canonieke bestanden krijgt de laatst gewijzigde voorrang.
    with database_lock:
        global tracks, positions, list_year, artist_spellings
        history_indexes[jaar] = ranking_index(geladen)
        insight_tracks[jaar] = geladen
        artist_spellings = build_artist_spellings(insight_tracks)
        if jaar in (YEAR, YEAR - 1) and (list_year is None or jaar >= list_year):
            tracks, positions, list_year = geladen, rangen, jaar


def download_ranking(jaar, url=None):
    import tempfile
    from urllib.parse import urlsplit
    url = url or OFFICIAL_RANKINGS[jaar]
    extensie = Path(urlsplit(url).path).suffix.lower()
    tijdelijk = None
    try:
        with requests.get(url, stream=True, timeout=(5, 15), allow_redirects=False) as response:
            if response.status_code != 200:
                raise ValueError("Download niet beschikbaar")
            with tempfile.NamedTemporaryFile(dir=DATA_DIR, suffix=".tmp", delete=False) as tmp:
                tijdelijk = Path(tmp.name)
                totaal = 0
                for chunk in response.iter_content(chunk_size=65536):
                    totaal += len(chunk)
                    if totaal > 5 * 1024 * 1024:
                        raise ValueError("Het bestand is groter dan 5 MB.")
                    tmp.write(chunk)
        store_ranking(tijdelijk, jaar, extensie)
    finally:
        if tijdelijk is not None:
            tijdelijk.unlink(missing_ok=True)

# Only follow public official pages and explicit Excel links for the configured edition.
def official_links(url, host):
    from urllib.parse import urlsplit, urljoin
    from html.parser import HTMLParser
    class Links(HTMLParser):
        def __init__(self):
            super().__init__()
            self.links = []
        def handle_starttag(self, tag, attrs):
            if tag == "a":
                href = dict(attrs).get("href")
                if href:
                    self.links.append(urljoin(url, href))
    with requests.get(url, stream=True, timeout=(5, 15), allow_redirects=False) as response:
        if response.status_code != 200:
            return []
        raw = bytearray()
        for chunk in response.iter_content(chunk_size=65536):
            raw.extend(chunk)
            if len(raw) > 5 * 1024 * 1024:
                return []
    parser = Links()
    parser.feed(raw.decode("utf-8", errors="replace"))
    return [link for link in parser.links if urlsplit(link).scheme == "https"
            and urlsplit(link).netloc == host]

def discover_current_ranking():
    # Prefer the exact verified URL when the edition is known.
    if YEAR in OFFICIAL_RANKINGS:
        return OFFICIAL_RANKINGS[YEAR]
    return discover_current_document(lambda links: excel_links(links, YEAR, edition_years))


def discover_current_schedule():
    def pdf_links(links):
        return [link for link in links if urlsplit(link).scheme == "https"
                and urlsplit(link).netloc == "cms-assets.nporadio.nl"
                and Path(urlsplit(link).path).suffix.lower() == ".pdf"
                and edition_years(Path(urlsplit(link).path).stem) == [YEAR]
                and "top2000" in normalize(Path(urlsplit(link).path).stem)]
    return discover_current_document(pdf_links)


def discover_current_document(filter_links):
    from urllib.parse import urlsplit
    roots = ["https://www.nporadio2.nl/top2000", "https://www.nporadio2.nl/"]
    articles = set()
    for root in roots:
        try:
            direct = filter_links(official_links(root, "cms-assets.nporadio.nl"))
            if direct:
                return direct[0]
            pages = official_links(root, "www.nporadio2.nl")
        except requests.RequestException:
            continue
        articles.update(p for p in pages if ("/nieuws/top2000/" in urlsplit(p).path or
                        "/top2000/nieuws/" in urlsplit(p).path) and str(YEAR) in urlsplit(p).path
                        and "lijst" in urlsplit(p).path)
    for article in sorted(articles)[:8]:
        try:
            links = filter_links(official_links(article, "cms-assets.nporadio.nl"))
        except requests.RequestException:
            continue
        if links:
            return links[0]
    return None

def auto_settings():
    try:
        data = json.loads((DATA_DIR / "auto_ranking.json").read_text(encoding="utf-8"))
        if isinstance(data, dict):
            if data.get("checked_year") != YEAR:
                data = {k: v for k, v in data.items() if k not in
                        {"checked_year", "checked_at", "imported_year", "status", "last_error"}}
            return {"enabled": YEAR >= 2026, **data}
        return {"enabled": YEAR >= 2026}
    except (OSError, ValueError):
        return {"enabled": YEAR >= 2026}

def save_auto_settings(data):
    import tempfile
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=DATA_DIR, delete=False) as f:
        path = Path(f.name)
        json.dump(data, f)
    try:
        path.replace(DATA_DIR / "auto_ranking.json")
    finally:
        path.unlink(missing_ok=True)

def auto_ranking_check(moment=None):
    if not import_lock.acquire(blocking=False):
        return
    settings = {}
    try:
        settings = auto_settings()
        moment = moment or datetime.now(TZ)
        if not import_due(YEAR, moment, settings, YEAR in history_indexes):
            return
        now = moment.timestamp()
        settings.update(checked_year=YEAR, checked_at=now, status="Nog niet beschikbaar")
        save_auto_settings(settings)
        url = discover_current_ranking()
        if url:
            download_ranking(YEAR, url)
            settings.update(imported_year=YEAR, status="Geïmporteerd", last_error=None)
            save_auto_settings(settings)
    except Exception as error:
        settings.update(status="Opnieuw proberen", last_error=type(error).__name__)
        try:
            save_auto_settings(settings)
        except OSError:
            pass
        print(f"[TOP2000] Automatische import: {type(error).__name__}", flush=True)
    finally:
        import_lock.release()

def auto_ranking_worker():
    while True:
        auto_ranking_check()
        time.sleep(15)

def import_archive(content):
    from openpyxl import load_workbook
    if len(content) > 10 * 1024 * 1024:
        raise ValueError("Archive too large")
    with zipfile.ZipFile(BytesIO(content)) as archive:
        parts = archive.infolist()
        if len(parts) > 1000 or sum(p.file_size for p in parts) > 128 * 1024 * 1024 or any(p.flag_bits & 1 for p in parts):
            raise ValueError("Invalid archive")
    book = load_workbook(BytesIO(content), read_only=True, data_only=True, keep_links=False)
    editions = {}
    try:
        for year in range(ARCHIVE_MIN_YEAR, min(YEAR - 1, 2025) + 1):
            if year in history_indexes:
                continue
            sheet = book[str(year)]
            rows = sheet.iter_rows(min_row=1, max_row=2001, max_col=4, values_only=True)
            header = next(rows)
            if [str(v).strip().lower() for v in header[:3]] != [f"notering {year}", "artiest", "titel"]:
                raise ValueError("Invalid header")
            songs = []
            for position, artist, title, release_year in rows:
                if type(position) is not int or not isinstance(artist, str) or not artist.strip() or not isinstance(title, (str, int)) or not str(title).strip():
                    raise ValueError("Invalid row")
                songs.append(dict(position=position, artist=artist.strip(), title=str(title).strip(), release_year=release_year if type(release_year) is int else None))
            if len(songs) != 2000 or {t["position"] for t in songs} != set(range(1, 2001)):
                raise ValueError("Incomplete edition")
            editions[year] = songs
    finally:
        book.close()
    for year, songs in editions.items():
        path = DATA_DIR / f"archive_{year}.json"
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(dict(year=year, tracks=songs, source=ARCHIVE_URL), ensure_ascii=False), encoding="utf-8")
        tmp.replace(path)
    load_database()
    return len(editions)


def download_archive():
    try:
        content = bytearray()
        with requests.get(ARCHIVE_URL, stream=True, timeout=(5, 30), allow_redirects=False) as response:
            response.raise_for_status()
            if response.status_code != 200:
                raise ValueError("Download unavailable")
            for chunk in response.iter_content(chunk_size=65536):
                content.extend(chunk)
                if len(content) > 10 * 1024 * 1024:
                    raise ValueError("Archive too large")
        count = import_archive(content)
        download_status["message"] = f"Historische database: {count} edities toegevoegd."
    except Exception as error:
        print("[TOP2000] Archive:", type(error).__name__, flush=True)
        download_status["message"] = "Historische database kon niet worden geïmporteerd."
    finally:
        download_status["running"] = False
        import_lock.release()


def download_missing_rankings(jaren=None):
    try:
        geslaagd, mislukt = [], []
        for jaar in sorted(OFFICIAL_RANKINGS if jaren is None else set(jaren) & OFFICIAL_RANKINGS.keys(), reverse=True):
            if not MIN_EDITION_YEAR <= jaar <= YEAR:
                continue
            with database_lock:
                if jaar in history_indexes and not (DATA_DIR / f"archive_{jaar}.json").exists():
                    continue
                download_status["message"] = f"Editie {jaar} ophalen..."
            try:
                download_ranking(jaar)
                geslaagd.append(str(jaar))
            except Exception as fout:
                print(f"[TOP2000] Download {jaar}: {type(fout).__name__}", flush=True)
                mislukt.append(str(jaar))
        with database_lock:
            download_status["message"] = "Geïmporteerd: " + (", ".join(geslaagd) or "geen nieuwe edities") + (". Niet gelukt: " + ", ".join(mislukt) if mislukt else ".")
    finally:
        with database_lock:
            download_status["running"] = False
        import_lock.release()

def delete_ranking(jaar):
    global artist_spellings
    if not ARCHIVE_MIN_YEAR <= jaar <= YEAR:
        raise ValueError("Ongeldige editie.")
    with database_lock:
        if jaar == list_year:
            raise ValueError("De actieve editie kan niet worden verwijderd.")
        if jaar not in history_indexes:
            raise ValueError("Deze editie is niet geïmporteerd.")
        for pad in DATA_DIR.glob("*"):
            if not pad.is_file() or pad.name.startswith("~$"):
                continue
            bron = pad.with_suffix("") if pad.suffix == ".bak" else pad
            if (bron.suffix.lower() in (".xls", ".xlsx") and edition_years(bron.stem) == [jaar]) or bron.name in (f"top2000_{jaar}.json", f"archive_{jaar}.json"):
                pad.unlink()
        history_indexes.pop(jaar, None)
        insight_tracks.pop(jaar, None)
        artist_spellings = build_artist_spellings(insight_tracks)

@database_lezer
def diagnostic_report():
    """Only fixed public broadcast and technical status; never raw metadata."""
    current = get_radio()
    program = program_data()
    return {
        "schema_version": 1,
        "app_version": APP_VERSION if isinstance(APP_VERSION, str) and re.fullmatch(r"[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}(?:-beta\.[0-9]{1,4})?", APP_VERSION) else None,
        "broadcast": {
            "phase": phase(),
            "edition": YEAR if type(YEAR) is int and 1999 <= YEAR <= 2100 else None,
            "loaded_edition": list_year if type(list_year) is int and 1999 <= list_year <= 2100 else None,
            "ranking_complete": len(tracks) == 2000,
            "ranking_count": min(len(tracks), 2000),
            "historical_editions_count": min(len(history_indexes), 102),
            "radio_connected": current.get("connected") is True,
            "playing_music": current.get("playing_music") is True,
            "program_available": program.get("program_available") is True,
            "program_stale": program.get("program_stale") is True,
        },
    }


# Beheer uitsluitend via de beveiligde Home Assistant-ingress.
@app.route("/beheer", methods=["GET", "POST"])
def beheer():
    if request.remote_addr != "172.30.32.2":
        return "Alleen toegankelijk via Home Assistant.", 403
    if request.method == "GET" and request.args.get("diagnostics") == "1":
        response = jsonify(diagnostic_report())
        response.headers["Content-Disposition"] = 'attachment; filename="top2000-server-diagnostics.json"'
        response.headers["Cache-Control"] = "no-store"
        return response
    melding = ""
    gekozen_jaar = YEAR
    if request.method == "POST":
        if not hmac.compare_digest(request.form.get("csrf_token", "").encode("utf-8"), import_token.encode("ascii")):
            return "Ongeldig verzoek. Open de beheerpagina opnieuw.", 403
        if request.form.get("vote_action"):
            try:
                melding = manage_votes(request.form)
            except Exception:
                # Do not log request URLs, personal votes or exception text.
                melding = "Stemlijstactie mislukt. Controleer de link of voer nummers handmatig in."
            return beheer_page(melding, gekozen_jaar)
        if not import_lock.acquire(blocking=False):
            return "Er loopt al een import. Probeer het opnieuw.", 409
        if request.form.get("ranking_action") == "auto_settings":
            try:
                settings = auto_settings()
                settings["enabled"] = request.form.get("auto_enabled") == "yes"
                save_auto_settings(settings)
                melding = "Automatische import ingesteld."
            except OSError:
                melding = "Instelling kon niet worden opgeslagen."
            finally:
                import_lock.release()
            return beheer_page(melding, gekozen_jaar)
        if request.form.get("ranking_action") == "delete":
            try:
                jaar = int(request.form["delete_year"])
                if request.form.get("confirm_delete") != "yes":
                    raise ValueError("Bevestig eerst het verwijderen.")
                delete_ranking(jaar)
                melding = f"Ranglijst {jaar} verwijderd."
            except (ValueError, KeyError) as fout:
                melding = str(fout)
            except OSError:
                melding = "Verwijderen mislukt. Controleer de opslag."
            finally:
                import_lock.release()
            return beheer_page(melding, gekozen_jaar)
        if request.form.get("ranking_action") == "download_archive":
            download_status.update(running=True, message="Historische database ophalen...")
            try:
                threading.Thread(target=download_archive, daemon=True).start()
            except Exception:
                download_status.update(running=False, message="Download kon niet starten.")
                import_lock.release()
            return beheer_page("", gekozen_jaar)
        if request.form.get("ranking_action") in ("download_missing", "download_selected"):
            jaren = None
            if request.form.get("ranking_action") == "download_selected":
                try:
                    jaren = {int(j) for j in request.form.getlist("download_year")}
                    if not jaren or not jaren <= OFFICIAL_RANKINGS.keys() or any(not MIN_EDITION_YEAR <= j <= YEAR for j in jaren):
                        raise ValueError()
                except ValueError:
                    import_lock.release()
                    return beheer_page("Selecteer minimaal één beschikbare editie.", gekozen_jaar)
            with database_lock:
                download_status.update(running=True, message="Download gestart...")
            try:
                threading.Thread(target=download_missing_rankings, args=(jaren,), daemon=True).start()
            except Exception:
                with database_lock:
                    download_status.update(running=False, message="Download kon niet starten.")
                import_lock.release()
            return beheer_page("", gekozen_jaar)
        tijdelijk = None
        try:
            import tempfile
            jaar = int(request.form["jaar"])
            gekozen_jaar = jaar
            if not MIN_EDITION_YEAR <= jaar <= YEAR:
                raise ValueError("Kies een editie vanaf 2020.")
            bestand = request.files["bestand"]
            extensie = Path(bestand.filename).suffix.lower()
            if extensie not in (".xls", ".xlsx"):
                raise ValueError("Selecteer een Excel-bestand (.xls of .xlsx).")
            with tempfile.NamedTemporaryFile(dir=DATA_DIR, suffix=".tmp", delete=False) as tmp:
                tijdelijk = Path(tmp.name)
                bestand.save(tmp)
            if tijdelijk.stat().st_size > 5 * 1024 * 1024:
                raise ValueError("Het bestand is groter dan 5 MB.")
            store_ranking(tijdelijk, jaar, extensie)
            melding = f"Ranglijst {jaar} geïmporteerd. Actieve editie: {list_year}."
        except Exception as fout:
            print(f"[TOP2000] Importfout: {type(fout).__name__}: {fout}", flush=True)
            melding = "Import mislukt. Controleer het Excel-bestand en het gekozen editiejaar."
        finally:
            try:
                if tijdelijk is not None:
                    tijdelijk.unlink(missing_ok=True)
            finally:
                import_lock.release()
    return beheer_page(melding, gekozen_jaar)

def beheer_page(melding, gekozen_jaar):
    with database_lock:
        editie, aantal = list_year, len(tracks)
        history_years = sorted(history_indexes, reverse=True)
        download_info = dict(download_status)
        simulation = simulation_steps(
            START, END, positions, lambda artist, title: ranking_data(artist, title, test=True)
        ) if len(positions) == 2000 else []
    with vote_lock:
        try:
            vote_lists = read_votes()
        except (OSError, ValueError):
            vote_lists = []
    current = get_radio()
    return render_template_string("""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Top 2000 beheer</title>
<style>
*{box-sizing:border-box}
body{background:#04131f;color:#fff;font:15px system-ui;margin:0;padding:24px}
main{max-width:920px;margin:auto}
header{background:linear-gradient(125deg,#901c20,#e50914 43%,#06434b 44%,#04131f);border-radius:20px;padding:22px;display:flex;align-items:center;justify-content:space-between;gap:18px;margin-bottom:16px}
.brand{display:flex;align-items:center;gap:18px;min-width:0}
.brand img{width:146px;height:76px;object-fit:contain}
h1{font-size:26px;margin:0}h2{font-size:20px;margin:0 0 12px}
p{margin:8px 0;overflow-wrap:anywhere}
.eyebrow{font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#b4cbd0;margin:0 0 12px}
.muted{color:#b4cbd0;font-size:13px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}
section{min-width:0;background:linear-gradient(145deg,#102c35,#071923 75%);border:1px solid #ffffff12;border-radius:18px;padding:20px;box-shadow:0 6px 20px #0002}
.status{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:9px 0;border-bottom:1px solid #ffffff16}
.status:last-child{border:0}
.status strong{text-align:right;overflow-wrap:anywhere}
.ok{color:#70e4a4}.warn{color:#ffc56b}
.big{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}
progress{display:block;width:100%;height:9px;margin:12px 0;accent-color:#e50914}
label{display:block;font-weight:650;margin:16px 0 7px}
input,select,button{font:inherit;max-width:100%}
select,input[type=file]{width:100%;padding:11px;border:1px solid #ffffff24;border-radius:9px;background:#04131f;color:#fff}
button{display:block;width:100%;background:#c90920;color:white;border:0;border-radius:10px;padding:13px;margin-top:18px;font-weight:750;cursor:pointer}
button:disabled{opacity:.55;cursor:wait}
button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid #fff;outline-offset:3px}
a{color:#ff9ca5}
.notice{padding:12px;border:1px solid #ffffff20;border-radius:10px;background:#ffffff09;margin:12px 0}
footer{text-align:right;color:#b4cbd0;font-size:12px;padding:16px 2px}
@media(max-width:600px){body{padding:12px}.grid{grid-template-columns:1fr}header{padding:16px}.brand{gap:12px}.brand img{width:96px;height:55px}h1{font-size:21px}section{padding:16px}}
</style>
</head>
<body><main>
<header><div class="brand"><img src="https://cms-assets.nporadio.nl/npoRadio2/NPO-Radio-2-Top-2000-Logo-RGB.png" alt="NPO Radio 2 Top 2000" referrerpolicy="no-referrer"><div><h1>Top 2000</h1><p>Serverbeheer</p></div></div></header>
<div class="grid">
<section aria-label="Ranglijststatus"><div class="eyebrow">Ranglijst</div><div class="big">{{ aantal }} / 2000</div>
<progress value="{{ aantal }}" max="2000" aria-label="Aantal geladen nummers"></progress>
<div class="status"><span>Geladen editie</span><strong>{{ editie or 'Geen' }}</strong></div>
<div class="status"><span>Ingestelde editie</span><strong>{{ jaar }}</strong></div>
<div class="status"><span>Ranglijst</span><strong class="{{ 'ok' if aantal == 2000 and editie == jaar else 'warn' }}">{{ 'Gereed' if aantal == 2000 and editie == jaar else ('Vorige editie geladen' if aantal == 2000 else 'Nog niet geladen') }}</strong></div>
</section>
<section aria-label="Serverstatus"><div class="eyebrow">Servermonitoring</div>
<div class="status"><span>Server</span><strong class="ok">Actief</strong></div>
<div class="status"><span>Radiostream</span><strong class="{{ 'ok' if verbonden else 'warn' }}">{{ 'Verbonden' if verbonden else 'Niet verbonden' }}</strong></div>
<div class="status"><span>Laatste contact</span><strong>{{ laatste_contact or 'Onbekend' }}</strong></div>
<div class="status"><span>Appversie</span><strong>{{ app_version }}</strong></div>
<p class="muted">Deel alleen technische statusgegevens bij een foutmelding. Adressen, logboeken, nummers en persoonlijke lijsten worden niet opgenomen.</p>
<p><a href="?diagnostics=1" download="top2000-server-diagnostics.json">Diagnostiek downloaden (JSON)</a></p>
</section></div>
<section style="margin-bottom:14px"><details id="live-simulation"><summary>Live-simulatie (veilig voorbeeld)</summary>
<p class="muted">Versnelde oefening met de geladen editie. Geen echte uitzending, geen wijzigingen in de radiostatus en geen Home Assistant-meldingen.</p>
{% if simulation %}<p class="muted">Oefeneditie: {{ editie }} · 8 scenario’s</p>
<div id="simulation-result" role="status" class="notice">Druk op Start simulatie.</div>
<button type="button" data-simulation-start>Start simulatie</button>
<button type="button" data-simulation-stop>Stop simulatie</button>
<script type="application/json" id="simulation-steps">{{ simulation|tojson }}</script>
{% else %}<p class="muted">Importeer eerst een volledige ranglijst van 2000 nummers.</p>{% endif %}
</details></section>
<section><div class="eyebrow">Ranglijst importeren</div><h2>Officiële Top 2000-lijst</h2>
<p class="muted">Download de officiële Excel-ranglijst bij <a href="https://www.nporadio2.nl/top2000" target="_blank" rel="noopener noreferrer">NPO Radio 2</a>. Kies het bijbehorende editiejaar. De lijst moet alle 2000 unieke posities bevatten.</p>
{% if melding %}<p class="notice" role="status" data-action-message>{{ melding }}</p>{% endif %}
<form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}">
{% for j in official_years %}<div class="status"><label style="margin:0"><input type="checkbox" name="download_year" value="{{ j }}" {% if (j in history_years and j not in archive_years) or download_info.running %}disabled{% endif %}> {{ j }}</label><strong class="{{ 'ok' if j in history_years else 'muted' }}">{{ "Geïmporteerd" if j in history_years else "Nog niet geïmporteerd" }}</strong></div>{% endfor %}
{% if download_info.message %}<p class="notice" role="status">{{ download_info.message }}</p>{% endif %}
{% if download_info.running %}<p class="muted">Download loopt. <a href="" data-refresh>Bekijk de voortgang</a>.</p>{% else %}<button name="ranking_action" value="download_selected">Importeer geselecteerde edities</button><button name="ranking_action" value="download_missing">Importeer alle ontbrekende officiële edities</button><button name="ranking_action" value="download_archive">Importeer historische database 1999–2025</button><p class="muted">Vrijwillige download van <a href="https://top2000database.wordpress.com/" target="_blank" rel="noopener noreferrer">Top 2000 Database – Erwin Groenhof</a> (onofficieel; alleen ontbrekende edities).</p>{% endif %}</form>
<form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}"><h2 style="margin-top:20px">Automatische import {{ jaar }}</h2><label><input type="checkbox" name="auto_enabled" value="yes" {% if auto.enabled %}checked{% endif %}> Nieuwe officiële editie automatisch ophalen</label><p class="muted">Bij een bevestigde bekendmaking: vanaf het aangekondigde tijdstip elke vijf minuten. Zonder bevestigde datum: vanaf 1 december maximaal elke zes uur. De controle stopt zodra de lijst is geïmporteerd. {{ "Editie geladen; controle gestopt." if jaar in history_years else auto.status|default("Nog niet gecontroleerd") }}</p><button name="ranking_action" value="auto_settings">Instelling opslaan</button></form><details id="ranking-management"><summary>Geïmporteerde ranglijsten beheren</summary>{% for j in history_years %}<div class="status"><span>{{ j }}{% if j in archive_years %} · Top 2000 Database{% endif %}</span>{% if j == editie %}<strong class="ok">Actieve editie · beschermd</strong>{% elif download_info.running %}<span class="muted">Download loopt</span>{% else %}<form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}"><input type="hidden" name="delete_year" value="{{ j }}"><label><input type="checkbox" name="confirm_delete" value="yes" required> Verwijderen bevestigen</label><button name="ranking_action" value="delete">Verwijder {{ j }}</button></form>{% endif %}</div>{% else %}<p class="muted">Geen edities geïmporteerd.</p>{% endfor %}</details><details id="ranking-manual"><summary>Handmatig importeren</summary><form method="post" enctype="multipart/form-data"><input type="hidden" name="csrf_token" value="{{ csrf_token }}">
<label for="jaar">Editie</label><select id="jaar" name="jaar">{% for j in range(jaar, min_edition_year - 1, -1) %}<option {% if gekozen_jaar == j %}selected{% endif %}>{{ j }}</option>{% endfor %}</select>
<p class="muted">Beschikbare edities: {{ history_years|join(", ") or "Geen" }}. Oudere edities worden alleen voor historie gebruikt.</p>
<label for="bestand">Officieel Excel-bestand</label><input id="bestand" name="bestand" type="file" accept=".xls,.xlsx" required aria-describedby="bestand-hulp">
<p id="bestand-hulp" class="muted">XLS of XLSX · maximaal 5 MB</p>
<button type="submit">Ranglijst importeren</button></form></details></section>
<section style="margin-top:14px"><div class="eyebrow">Mijn stemlijst</div>
<h2>Stemlijst {{ jaar }} importeren</h2><p class="muted">Plak de persoonlijke link uit je NPO-mail. Alleen artiest, titel en de gekozen naam worden opgeslagen. Alle lokale API-gebruikers kunnen de stemlijsten lezen.</p>
<form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}">
<label for="vote_label">Naam stemlijst</label><input id="vote_label" name="vote_label" maxlength="60" required>
<label for="vote_url">NPO-stemlijstlink</label><input id="vote_url" name="vote_url" type="url" autocomplete="off" maxlength="300" required>
<button name="vote_action" value="import">Stemlijst importeren</button></form>
<details id="vote-manual"><summary>Handmatig invoeren</summary><form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}">
<label>Naam stemlijst<input name="vote_label" maxlength="60" required></label>
<label>Artiest | Titel (één nummer per regel)<textarea name="vote_manual" rows="6" maxlength="22000" required></textarea></label>
<button name="vote_action" value="manual">Stemlijst opslaan</button></form></details>
{% for vote in vote_lists %}<form method="post"><input type="hidden" name="csrf_token" value="{{ csrf_token }}"><input type="hidden" name="vote_id" value="{{ vote.id }}"><p>{{ vote.label }} · {{ vote.year }} · {{ vote.tracks|length }} nummers</p><button name="vote_action" value="delete">Verwijder deze stemlijst</button></form>{% endfor %}
</section><footer>Top 2000 · Server-app v{{ app_version }} · Onafhankelijk communityproject</footer>
</main>
<script>
(() => {
  let busy = false;
  let simulationTimer = null;
  const stopSimulation = () => { clearInterval(simulationTimer); simulationTimer = null; };
  const labels = {countdown: "Countdown", start: "Start uitzending", next: "Volgend nummer",
    outage: "Verbinding weg", stale: "Verouderde metadata", recovery: "Verbinding hersteld",
    final: "Nummer 1", finished: "Uitzending afgelopen"};
  document.addEventListener("click", event => {
    if (event.target.closest("[data-simulation-stop]")) {
      stopSimulation();
      document.querySelector("#simulation-result").textContent = "Simulatie gestopt.";
    }
    if (!event.target.closest("[data-simulation-start]")) return;
    stopSimulation();
    const output = document.querySelector("#simulation-result");
    const steps = JSON.parse(document.querySelector("#simulation-steps").textContent);
    let index = 0;
    function show() {
      if (index >= steps.length) {
        stopSimulation();
        output.textContent = "Simulatie voltooid · " + steps.filter(s => s.ok).length + "/" + steps.length + " controles geslaagd.";
        return;
      }
      const step = steps[index++];
      output.textContent = index + "/" + steps.length + " · " + labels[step.step] +
        " · " + (step.connected ? "Verbonden" : "Niet verbonden") +
        (step.position ? " · #" + step.position + " " + step.artist + " – " + step.title : "") +
        " · " + (step.ok ? "OK" : "Controleer match");
    }
    show();
    simulationTimer = setInterval(show, 2000);
  });
  async function update(url, options, source) {
    if (busy) return;
    busy = true;
    const main = document.querySelector("main");
    const controls = [...main.querySelectorAll("button:not(:disabled)")];
    controls.forEach(button => button.disabled = true);
    main.setAttribute("aria-busy", "true");
    try {
      const response = await fetch(url, options);
      if (!response.ok) throw new Error("request failed");
      const next = new DOMParser().parseFromString(await response.text(), "text/html").querySelector("main");
      if (!next || !next.querySelector("header")) throw new Error("invalid response");
      const opened = new Set([...main.querySelectorAll("details[open]")].map(d => d.id));
      const y = window.scrollY;
      next.querySelectorAll("details").forEach(d => d.open = opened.has(d.id));
      const message = next.querySelector("[data-action-message]");
      const sectionIndex = [...main.querySelectorAll("section")].indexOf(source.closest("section"));
      if (message && sectionIndex >= 0) {
        const section = next.querySelectorAll("section")[sectionIndex];
        const target = source.closest("details");
        (target ? next.querySelector("#" + target.id) : section)?.append(message);
      }
      stopSimulation();
      main.replaceWith(next);
      window.scrollTo(0, y);
    } catch (error) {
      const notice = document.createElement("p");
      notice.className = "notice";
      notice.setAttribute("role", "alert");
      notice.textContent = "Actie of vernieuwing mislukt. Controleer de actuele status voordat je opnieuw probeert.";
      source.after(notice);
    } finally {
      controls.forEach(button => button.disabled = false);
      main.removeAttribute("aria-busy");
      busy = false;
    }
  }
  document.addEventListener("submit", event => {
    const form = event.target;
    if (!form.closest("main") || form.method !== "post") return;
    event.preventDefault();
    if (busy) return;
    const data = new FormData(form);
    const button = event.submitter;
    if (button && button.name) data.append(button.name, button.value);
    update(form.action || location.href, {method: "POST", body: data, credentials: "same-origin"}, form);
  });
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-refresh]");
    if (!link) return;
    event.preventDefault();
    update(location.href, {method: "GET", credentials: "same-origin"}, link);
  });
})();
</script>
</body></html>""", editie=editie, aantal=aantal, jaar=YEAR, min_edition_year=MIN_EDITION_YEAR, melding=melding,
        auto=auto_settings(), history_years=history_years, archive_years=[j for j in history_years if (DATA_DIR / f"archive_{j}.json").exists()], download_info=download_info, official_years=sorted((j for j in OFFICIAL_RANKINGS if MIN_EDITION_YEAR <= j <= YEAR), reverse=True), gekozen_jaar=gekozen_jaar, csrf_token=import_token,
        simulation=simulation, verbonden=current["connected"], laatste_contact=format_contact(current["last_contact"]), vote_lists=vote_lists, app_version=APP_VERSION)


if __name__ == "__main__":

    load_database()
    load_cover_cache()
    load_schedule_cache()
    threading.Thread(target=broadcast_schedule_worker, daemon=True).start()
    threading.Thread(target=auto_ranking_worker, daemon=True).start()
    threading.Thread(target=program_worker, daemon=True).start()
    threading.Thread(target=playlist_worker, daemon=True).start()
    threading.Thread(target=cover_worker, daemon=True).start()

    monitor = threading.Thread(
        target=radio_monitor,
        daemon=True
    )

    monitor.start()

    app.run(
        host="0.0.0.0",
        port=5060,
        debug=False,
        threaded=True
    )

