"""Conservative artwork matching, separate from Top 2000 ranking recognition."""
import re
import unicodedata

LOOKUP_VERSION = 2


def title_words(value):
    text = unicodedata.normalize("NFKD", str(value or "").casefold())
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.replace("&", " and ")
    # Only conventional trailing release-version labels are ignored.
    text = re.sub(r"\s*[\[(](?:radio edit|single version|album version|albumversie|singleversie|remastered(?: \d{4})?|\d{4} remaster)[\])]\s*$", "", text)
    return tuple(re.findall(r"[a-z0-9]+", text))


def select_artwork(artist, title, rows, normalize_artist, normalize, *, exact_only=False):
    """Prefer exact title; allow a unique full-word prefix only for same artist."""
    artist_key = normalize_artist(artist)
    requested = title_words(title)
    if not artist_key or not requested:
        return None
    exact, prefixes = [], {}
    for item in rows:
        if not isinstance(item, dict) or not artist_key or normalize_artist(item.get("artistName")) != artist_key:
            continue
        candidate = item.get("trackName")
        url = item.get("artworkUrl100")
        if not isinstance(candidate, str) or not isinstance(url, str) or not url.startswith("https://"):
            continue
        url = url.replace("100x100bb", "300x300bb")
        words = title_words(candidate)
        if normalize(candidate) == normalize(title) or (requested and words == requested):
            exact.append(url)
        elif (not exact_only and len("".join(requested)) >= 6 and
              len(words) > len(requested) and words[:len(requested)] == requested):
            # Versions of the same full title share a family; distinct titles
            # sharing a prefix must not be resolved by search result order.
            prefixes.setdefault(words, url)
    if exact:
        return exact[0]
    if len(prefixes) == 1:
        return next(iter(prefixes.values()))
    return None
