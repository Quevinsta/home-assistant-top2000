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
