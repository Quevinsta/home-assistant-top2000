"""Private, edition-scoped draft ballots; no submission to the broadcaster."""
import unicodedata


def track_key(track):
    return tuple(" ".join(unicodedata.normalize("NFKC", track[field]).casefold().split())
                 for field in ("artist", "title"))


def clean_draft(items):
    if not isinstance(items, list) or len(items) > 35:
        raise ValueError("Maximaal 35 nummers.")
    output, seen = [], set()
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Ongeldig nummer.")
        artist, title = item.get("artist"), item.get("title")
        if not all(isinstance(value, str) and 0 < len(value.strip()) <= 300
                   for value in (artist, title)):
            raise ValueError("Ongeldige artiest of titel.")
        track = {"artist": artist.strip(), "title": title.strip()}
        key = track_key(track)
        if key in seen:
            raise ValueError("Dubbel nummer.")
        seen.add(key)
        output.append(track)
    return output


def get_draft(data, user_id, year):
    row = data.get(user_id, {}).get(str(year), {})
    return {"year": year, "revision": row.get("revision", 0), "tracks": row.get("tracks", [])}


def update_draft(data, user_id, year, revision, items):
    current = get_draft(data, user_id, year)
    if type(revision) is not int or revision != current["revision"]:
        raise RuntimeError("Lijst gewijzigd; vernieuw eerst.")
    updated = {"revision": revision + 1, "tracks": clean_draft(items)}
    return {**data, user_id: {**data.get(user_id, {}), str(year): updated}}
