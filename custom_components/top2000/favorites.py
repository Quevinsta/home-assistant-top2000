"""Local favorites and notifications, independent of official voting lists."""
import unicodedata
import uuid

DISTANCES = (0, 1, 3, 5)


def key(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if c.isalnum())


def clean_lists(value):
    if not isinstance(value, list) or len(value) > 10:
        raise ValueError("Maximaal 10 favorietenlijsten.")
    result = []
    ids = set()
    for row in value:
        label = row.get("label", "").strip()
        ident = row.get("id") or uuid.uuid4().hex
        if not label or len(label) > 60 or not isinstance(ident, str) or len(ident) > 64 or ident in ids:
            raise ValueError("Ongeldige lijst.")
        ids.add(ident)
        items = row.get("items")
        if not isinstance(items, list) or len(items) > 100:
            raise ValueError("Maximaal 100 favorieten per lijst.")
        cleaned = []
        seen = set()
        for item in items:
            artist, title = item.get("artist", "").strip(), item.get("title", "").strip()
            if not key(artist) or len(artist) > 160 or len(title) > 160 or (title and not key(title)):
                raise ValueError("Ongeldige artiest of titel.")
            pair = (key(artist), key(title))
            if pair not in seen:
                cleaned.append({"artist": artist, "title": title})
                seen.add(pair)
        result.append({"id": ident, "label": label, "items": cleaned})
    return result


def events(lists, live):
    """Only real, matched current-edition broadcasts can emit events."""
    rank, year = live.get("position"), live.get("list_year")
    if not (live.get("ranking_active") is True and live.get("connected") is True and live.get("matched") is True and live.get("playing_music") is True and live.get("phase") == "live" and live.get("year") == year and type(rank) is int and 1 <= rank <= 2000 and type(year) is int):
        return []
    output = []
    for track in [live, *(live.get("next_tracks") or [])]:
        if not isinstance(track, dict):
            continue
        position = track.get("position")
        artist, title = track.get("artist"), track.get("title")
        if type(position) is not int or not 1 <= position <= 2000 or not isinstance(artist, str) or not isinstance(title, str):
            continue
        distance = rank - position
        if distance not in DISTANCES:
            continue
        for row in lists:
            if any(key(i["artist"]) == key(artist) and (not i["title"] or key(i["title"]) == key(title)) for i in row["items"]):
                output.append(dict(year=year, list_id=row["id"], list_name=row["label"], artist=artist, title=title, position=position, distance=distance, test=False))
    return output
