"""Personal vote notifications; persistent deduplication per edition/list/rank."""
from homeassistant.helpers.storage import Store

def alerts(data):
    live = data.get("nowplaying", {})
    votes = data.get("votes", {})
    rank = live.get("position")
    if not (live.get("phase") == "live" and live.get("ranking_active") is True
            and live.get("connected") is True and live.get("playing_music") is True
            and live.get("matched") is True and votes.get("ready") is True
            and votes.get("year") == live.get("year") == live.get("list_year")
            and type(rank) is int and 1 <= rank <= 2000):
        return []
    output = []
    for vote in votes.get("lists", []):
        for track in vote.get("tracks", []):
            pos = track.get("position")
            if type(pos) is not int or not 1 <= pos <= 2000 or rank-pos not in (0,1,3,5):
                continue
            output.append(dict(year=votes["year"], list_id=vote["id"], list_name=vote["label"],
                               artist=track["artist"], title=track["title"], position=pos,
                               distance=rank-pos))
    return output

class VoteEvents:
    def __init__(self, hass, entry_id):
        self.hass = hass
        self.entry_id = entry_id
        self.store = Store(hass, 1, "top2000_votes_" + entry_id)
        self.sent = set()

    async def load(self):
        data = await self.store.async_load()
        self.sent = set(data or [])

    async def update(self, data):
        events = []
        next_sent = set(self.sent)
        for event in alerts(data):
            key = ":".join(str(event[k]) for k in ("year", "list_id", "position", "distance"))
            if key not in next_sent:
                next_sent.add(key)
                events.append(event)
        if not events:
            return
        await self.store.async_save(sorted(next_sent))
        self.sent = next_sent
        for event in events:
            self.hass.bus.async_fire("top2000_stemlijst", dict(event, entry_id=self.entry_id, test=False))
