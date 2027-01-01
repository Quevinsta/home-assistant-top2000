import ast
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, AsyncMock, Mock
import importlib.util

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("vote_server", ROOT / "top2000/app.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)
tree = ast.parse((ROOT / "custom_components/top2000/votes.py").read_text())
ns = {"Store": lambda *args: None}
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n, (ast.FunctionDef,ast.ClassDef))], type_ignores=[]), "votes", "exec"), ns)

class VoteTests(unittest.TestCase):
    def test_parse(self):
        uid = "00000000-0000-0000-0000-000000000000"
        payload = {"submissionUuid": uid,"tracks":[{"artist":"Artist","title":"Song","id":"private"}]}
        html = "<script>self.__next_f.push(" + json.dumps([1,"1:"+json.dumps(payload)+"\n"]) + ")</script>"
        self.assertEqual(server.parse_vote_page(html,uid),[{"artist":"Artist","title":"Song"}])
        with self.assertRaises(ValueError):
            server.parse_vote_page(html,"other")
        with self.assertRaises(ValueError):
            server.fetch_vote_list("https://example.org/")
    def test_vote_limit_resets_for_new_edition(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server, "DATA_DIR", Path(tmp)), patch.object(server, "YEAR", 2027):
            old = [dict(id=str(i), label=f"Old {i}", year=2026, tracks=[]) for i in range(10)]
            server.save_votes(old)
            for i in range(10):
                server.manage_votes(dict(vote_action="manual", vote_label=f"New {i}", vote_manual="Artist | Song"))
            self.assertEqual(server.read_votes()[:10], old)
            self.assertEqual(len(server.read_votes()), 20)
            with self.assertRaises(ValueError):
                server.manage_votes(dict(vote_action="manual", vote_label="Too many", vote_manual="Artist | Song"))

    def test_storage_and_match(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(server,"DATA_DIR",Path(tmp)):
            server.manage_votes({"vote_action":"manual","vote_label":"Test","vote_manual":"Artist | Song"})
            self.assertEqual(len(server.read_votes()),1)
            with patch.object(server,"tracks",[{"artist":"Artist","title":"Song","position":1}]+[{"artist":"Other","title":str(i),"position":i} for i in range(2,2001)]), patch.object(server,"list_year",server.YEAR):
                data=server.app.test_client().get("/votes").json
                self.assertTrue(data["ready"])
                self.assertEqual(data["lists"][0]["tracks"][0]["position"],1)
            self.assertEqual(server.app.test_client().post("/beheer",data={"vote_action":"delete"}).status_code,403)
            self.assertEqual(server.app.test_client().post("/beheer",data={"vote_action":"delete"},environ_overrides={"REMOTE_ADDR":"172.30.32.2"}).status_code,403)

class VoteLiveMatchingTests(unittest.TestCase):
    artist = "Chris Stapleton & Dua Lipa"
    title = "Think I'm In Love with You"
    detailed = title + " (Live from the 59th ACM Awards)"
    truncated = title + " (Live from the 59th AC"

    def track(self, title, position=1185, artist=None):
        return dict(artist=artist or self.artist, title=title, position=position)

    def matches(self, title, ranking, artist=None):
        return server.vote_matches(self.track(title, artist=artist),
                                   *server.vote_match_indexes(ranking))

    def test_long_and_truncated_live_title(self):
        official = self.track(self.title + " (Live)")
        studio = self.track(self.title, 500)
        for title in (self.detailed, self.truncated):
            self.assertEqual(self.matches(title, [official, studio]), [official])
        self.assertEqual(self.matches(self.title + " (Live)", [self.track(self.detailed)]),
                         [self.track(self.detailed)])

    def test_no_studio_or_other_artist_match(self):
        self.assertEqual(self.matches(self.detailed, [self.track(self.title)]), [])
        self.assertEqual(self.matches(self.title, [self.track(self.title + " (Live)")]), [])
        self.assertEqual(self.matches(self.detailed, [
            self.track(self.title + " (Live)", artist="Chris Stapleton")]), [])
        self.assertEqual(self.matches(self.detailed, [
            self.track(self.title + " (Live at Wembley)")]), [])
        self.assertEqual(self.matches(self.title + " (Remix)", [
            self.track(self.title + " (Live)")]), [])

    def test_ambiguity_and_exact_priority(self):
        generic = self.track(self.title + " (Live)")
        other = self.track(self.title + " (Live at Wembley)", 700)
        exact = self.track(self.detailed, 800)
        self.assertEqual(len(self.matches(self.truncated, [generic, other])), 2)
        self.assertEqual(self.matches(self.detailed, [generic, other, exact]), [exact])
        self.assertEqual(len(self.matches(self.detailed, [exact, self.track(self.detailed, 900)])), 2)

    def test_existing_vote_api(self):
        official = self.track(self.title + " (Live)")
        ranking = [official] + [dict(artist="Other", title=str(i), position=i)
                                for i in range(1, 2001) if i != 1185]
        with tempfile.TemporaryDirectory() as tmp, patch.object(server, "DATA_DIR", Path(tmp)):
            server.manage_votes(dict(vote_action="manual", vote_label="Test",
                                     vote_manual=self.artist + " | " + self.truncated))
            with patch.object(server, "tracks", ranking), patch.object(server, "list_year", server.YEAR), \
                    patch.object(server, "positions", {t["position"]: t for t in ranking}), \
                    patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
                response = server.app.test_client().get("/votes").json
                self.assertTrue(response["ready"])
                entry = response["lists"][0]["tracks"][0]
                self.assertEqual(entry["position"], 1185)
                self.assertEqual(entry["title"], official["title"])
                self.assertFalse(entry["ambiguous"])
                self.assertEqual(entry["airtime_source"], "official")
                self.assertIsNotNone(entry["broadcast_start"])
                self.assertIsNone(entry["estimated_time"])
            self.assertEqual(server.read_votes()[0]["tracks"][0]["title"], self.truncated)


class EventTests(unittest.IsolatedAsyncioTestCase):
    async def test_dedup_and_phase(self):
        data={"votes":{"year":2026,"ready":True,"lists":[{"id":"a","label":"Test","tracks":[{"artist":"A","title":"T","position":11}]}]},"nowplaying":{"year":2026,"list_year":2026,"phase":"live","ranking_active":True,"connected":True,"playing_music":True,"matched":True,"position":12}}
        self.assertEqual(ns["alerts"](data)[0]["distance"],1)
        hass=Mock()
        events=ns["VoteEvents"](hass,"entry")
        events.store=Mock(async_load=AsyncMock(return_value=[]),async_save=AsyncMock())
        await events.load()
        await events.update(data)
        await events.update(data)
        self.assertEqual(hass.bus.async_fire.call_count,1)
        events2=ns["VoteEvents"](hass,"entry")
        events2.store=Mock(async_load=AsyncMock(return_value=list(events.sent)),async_save=AsyncMock())
        await events2.load()
        await events2.update(data)
        self.assertEqual(hass.bus.async_fire.call_count,1)
        data["nowplaying"]["phase"]="countdown"
        self.assertEqual(ns["alerts"](data),[])
