"""Publication window and conservative year-on-year comparison."""
from datetime import datetime
from pathlib import PurePosixPath
from urllib.parse import urlsplit

def reveal_start(year, tz):
    return datetime(2026, 12, 14, 12, 30, tzinfo=tz) if year == 2026 else None

def import_due(year, now, settings, loaded):
    if loaded or not settings.get("enabled", year == 2026):
        return False
    start = reveal_start(year, now.tzinfo)
    if start and now < start:
        return False
    checked = settings.get("checked_at", 0)
    return (settings.get("checked_year") != year or
            bool(start and checked < start.timestamp()) or
            now.timestamp() - checked >= (300 if start else 21600))

def reveal_status(year, now, settings, loaded):
    start = reveal_start(year, now.tzinfo)
    if not start:
        return None
    status = ("loaded" if loaded else "countdown" if now < start else
              "waiting" if settings.get("enabled", True) else "disabled")
    return dict(year=year, start=start.isoformat(), end=start.replace(hour=13, minute=0).isoformat(),
                status=status, enabled=bool(settings.get("enabled", True)),
                checked_at=settings.get("checked_at") if settings.get("checked_year")==year else None)

def excel_links(links, year, edition_years):
    return [link for link in links if urlsplit(link).scheme=="https"
            and urlsplit(link).netloc=="cms-assets.nporadio.nl"
            and PurePosixPath(urlsplit(link).path).suffix.lower() in (".xls",".xlsx")
            and edition_years(PurePosixPath(urlsplit(link).path).stem)==[year]]

def edition_changes(current, prior):
    def index(rows):
        result={}
        for row in rows:
            result.setdefault((row["_artist"],row["_title"]),[]).append(row)
        return result
    a,b=index(current),index(prior)
    def unique_missing(left,right):
        return sorted([dict(artist=rows[0]["artist"],title=rows[0]["title"],position=rows[0]["position"])
                       for key,rows in left.items() if len(rows)==1 and key not in right],
                      key=lambda x:x["position"])
    return unique_missing(a,b),unique_missing(b,a)
