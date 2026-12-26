"""Small, conservative Wikipedia lookup for a known official ranking entry."""
import re
import threading
import time
import unicodedata
from urllib.parse import quote

import requests

_cache = {}
_lock = threading.Lock()
_pending = set()


def words(value):
    return " ".join(re.findall(r"[^\W_]+", unicodedata.normalize("NFKD", value).casefold().encode("ascii", "ignore").decode()))


def select_article(pages, artist, title, language):
    """Reject ambiguous titles, unrelated performers and non-song pages."""
    wanted = words(title)
    credit = words(artist)
    candidates = []
    for page in pages:
        if not isinstance(page, dict) or "disambiguation" in page.get("pageprops", {}):
            continue
        name, extract = page.get("title", ""), page.get("extract", "")
        if not isinstance(name, str) or not isinstance(extract, str):
            continue
        base = re.sub(r"\s*\([^()]+\)$", "", name)
        if wanted not in (words(name), words(base)) or not credit:
            continue
        intro = words(extract[:800])
        if f" {credit} " not in f" {intro} " or not re.search(r"\b(?:is|was|werd|wordt|betreft)\b(?:\s+\w+){0,7}\s+(?:song|single|nummer|lied|liedje)\b", intro):
            continue
        # A short extract, not a reconstruction or a collection of lyrics.
        tokens = extract.split()
        if not tokens:
            continue
        summary = " ".join(tokens[:25]) + ("…" if len(tokens) > 25 else "")
        candidates.append({"text": summary, "source": "Wikipedia (" + language.upper() + ")",
                           "url": "https://" + language + ".wikipedia.org/wiki/" + quote(name.replace(" ", "_"), safe=""), "language": language})
    return candidates[0] if len(candidates) == 1 else None


def background(artist, title):
    key = (artist, title)
    now = time.monotonic()
    with _lock:
        if key in _cache and _cache[key][0] > now:
            return _cache[key][1]
        if _pending:  # Bound concurrent outbound work, also across browsers.
            return None
        _pending.add(key)
    article = None
    failed = False
    try:
        for language in ("nl", "en"):
            response = requests.get("https://" + language + ".wikipedia.org/w/api.php",
                params={"action": "query", "generator": "search", "gsrnamespace": 0, "gsrlimit": 5,
                        "gsrsearch": 'intitle:"' + title.replace('"', '') + '" "' + artist.replace('"', '') + '"',
                        "prop": "extracts|pageprops", "exintro": 1, "explaintext": 1,
                        "exlimit": 5, "format": "json", "formatversion": 2},
                headers={"User-Agent": "Top2000HomeAssistant/2.1 (https://github.com/Quevinsta/home-assistant-top2000)"},
                timeout=(2, 3), allow_redirects=False)
            response.raise_for_status()
            if response.status_code != 200:
                raise ValueError("Unexpected status")
            article = select_article(response.json().get("query", {}).get("pages", []), artist, title, language)
            if article:
                break
    except (requests.RequestException, ValueError, TypeError, AttributeError):
        failed = True
    finally:
        with _lock:
            _pending.discard(key)
            if len(_cache) >= 128:
                _cache.pop(next(iter(_cache)))
            _cache[key] = (time.monotonic() + (60 if failed else 86400), article)
    return article
