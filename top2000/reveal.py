"""Publication window and conservative year-on-year comparison."""
from datetime import datetime
from pathlib import PurePosixPath
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

def reveal_start(year, tz):
    return datetime(2026, 12, 14, 12, 30, tzinfo=tz) if year == 2026 else None

def configured_year(settings, now=None):
    """Existing installs follow the Amsterdam calendar unless manually pinned."""
    tz = ZoneInfo("Europe/Amsterdam")
    if settings.get("automatisch_jaar", True):
        return (now.astimezone(tz) if now is not None else datetime.now(tz)).year
    return int(settings["jaar"])


def import_due(year, now, settings, loaded):
    if loaded or not settings.get("enabled", year >= 2026):
        return False
    start = reveal_start(year, now.tzinfo)
    # Unknown publication date: check conservatively during December, not all year.
    earliest = start or datetime(year, 12, 1, tzinfo=now.tzinfo)
    if now < earliest or now.year != year:
        return False
    checked = settings.get("checked_at", 0)
    return (settings.get("checked_year") != year or
            bool(start and checked < start.timestamp()) or
            now.timestamp() - checked >= (300 if start else 21600))


def reveal_status(year, now, settings, loaded):
    if year < 2026 or now.year != year:
        return None
    start = reveal_start(year, now.tzinfo)
    enabled = bool(settings.get("enabled", True))
    status = ("loaded" if loaded else "countdown" if start and now < start else
              "waiting" if enabled else "disabled")
    return dict(year=year, start=start.isoformat() if start else None,
                end=start.replace(hour=13, minute=0).isoformat() if start else None,
                status=status, enabled=enabled,
                checked_at=settings.get("checked_at") if settings.get("checked_year")==year else None)

def excel_links(links, year, edition_years):
    return [link for link in links if urlsplit(link).scheme=="https"
            and urlsplit(link).netloc=="cms-assets.nporadio.nl"
            and PurePosixPath(urlsplit(link).path).suffix.lower() in (".xls",".xlsx")
            and edition_years(PurePosixPath(urlsplit(link).path).stem)==[year]]

# Edition-specific naming conventions, not a general studio/live equivalence.
# Keep the original display title and only use these aliases for comparisons.
ARTIST_COMPARISON_ALIASES = {
    "djpaulelstak": "paulelstak",
    "theproclaimers": "proclaimers",
    "theweathergirls": "weathergirls",
}
TITLE_COMPARISON_ALIASES = {
    ("bente", "kanjemezienbestezangers"): "kanjemezien",
    ("melissaetheridge", "likethewayidolive"): "likethewayido",
    ("alanparsonsproject", "theturnofafriendlycardpart1"): "theturnofafriendlycard",
    ("celinedion", "itsallcomingbacktome"): "itsallcomingbacktomenow",
    ("ub40", "foodforthoughtlive"): "foodforthought",
}


def comparison_key(row):
    """Match catalog naming variants without deleting arbitrary version tags."""
    artist = row["_artist"]
    # A leading English article is often omitted in older NPO editions.
    # Require the full normalized title as well; any collision in either
    # edition is kept ambiguous, not assigned to a specific rank.
    if row["artist"].strip().casefold().startswith("the ") and artist.startswith("the") and artist != "thethe":
        artist = artist[3:]
    artist = ARTIST_COMPARISON_ALIASES.get(artist, artist)
    title = row["_title"]
    return artist, TITLE_COMPARISON_ALIASES.get((artist, title), title)


def edition_changes(current, prior):
    def index(rows):
        result={}
        for row in rows:
            result.setdefault(comparison_key(row),[]).append(row)
        return result
    a,b=index(current),index(prior)
    def unique_missing(left,right):
        return sorted([dict(artist=rows[0]["artist"],title=rows[0]["title"],position=rows[0]["position"])
                       for key,rows in left.items() if len(rows)==1 and key not in right],
                      key=lambda x:x["position"])
    return unique_missing(a,b),unique_missing(b,a)
