"""Personal Wrapped uses official matches, never the live timeline."""
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch
from top2000 import app as server

spec = importlib.util.spec_from_file_location("wrapped_api", Path(__file__).resolve().parents[1] / "custom_components/top2000/api.py")
api = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api)


def row(artist, title, position, year=None):
    return {"artist":artist,"title":title,"position":position,"release_year":year,
            "_artist":server.normalize_artist(artist),"_title":server.normalize(title)}


class WrappedSummaryTests(unittest.TestCase):
    def setUp(self):
        self.current = [row("ABBA","A",12,1979),row("ABBA","B",88,1981),
                        row("Other","C",500,1988),row("New","D",1000,2026)]
        self.previous = [row("Abba","A",600,1979),row("ABBA","B",99,1981),
                         row("Other","C",200,1988)]
        for rows in (self.current,self.previous):
            ranks={r["position"] for r in rows}
            rows.extend(row("Fixture",f"Song {i}",i,1990) for i in range(1,2001) if i not in ranks)
        self.editions={2026:self.current,2025:self.previous}
        self.votes=[{"label":"Private","year":2026,"tracks":[{"artist":r["artist"],"title":r["title"]} for r in self.current[:4]]+[{"artist":"Missing","title":"Not in chart"}]},
                    {"label":"Private","year":2025,"tracks":[{"artist":"ABBA","title":"A"},{"artist":"Missing","title":"Not in chart"}]}]

    def request(self, query):
        indexes={y:server.ranking_index(rows) for y,rows in self.editions.items()}
        with patch.object(server,"insight_tracks",self.editions),patch.object(server,"history_indexes",indexes),patch.object(server,"read_votes",return_value=self.votes) as read:
            response=server.app.test_client().get("/wrapped-summary"+query)
            self.assertEqual(response.status_code,200)
            result=response.json
            self.assertEqual(api.valideer("wrapped-summary",result),result)
            return result,read.call_count

    def test_chart_has_no_vote_data_by_default(self):
        result,reads=self.request("?year=2026")
        self.assertEqual(reads,0)
        self.assertEqual(result["lists"],[])
        self.assertEqual(result["chart"]["total"],2000)
        self.assertEqual(result["chart"]["winner"]["position"],1)

    def test_personal_statistics_use_actual_rank_and_prior_saved_list(self):
        data,_=self.request("?year=2026&votes=1")
        v=data["lists"][0]
        self.assertEqual((v["matched"],v["total"],v["top100"]),(4,5,2))
        self.assertEqual(v["best"]["position"],12)
        self.assertEqual(v["rise"]["change"],588)
        self.assertEqual(v["fall"]["change"],-300)
        self.assertEqual(v["top_artists"][0]["count"],2)
        self.assertEqual(v["decades"][0],{"decade":1980,"count":2})
        self.assertEqual(v["decade_known"],4)
        self.assertIn("D",[x["title"] for x in v["newcomers"]])
        self.assertIsNone(v["debuts"]) # incomplete archive cannot prove first-ever
        self.assertEqual(v["previous"],{"year":2025,"total":2,"matched":1,"ambiguous":0,"top100":0})

    def test_previous_edition_unavailable_is_not_zero(self):
        self.editions.pop(2025)
        data,_=self.request("?year=2026&votes=1")
        v=data["lists"][0]
        self.assertIsNone(v["newcomers"])
        self.assertIsNone(v["rise"])
        self.assertIsNone(v["previous"])
        self.assertIsNone(data["chart"]["new_entries"])

    def test_historical_list_and_missing_edition(self):
        data,_=self.request("?year=2025&votes=1")
        self.assertEqual(data["lists"][0]["total"],2)
        data,reads=self.request("?year=2024&votes=1")
        self.assertIsNone(data["chart"])
        self.assertEqual(data["lists"],[])
        self.assertEqual(reads,0)

    def test_ambiguous_titles_not_counted_as_charted(self):
        self.current[4]=row("ABBA","A",self.current[4]["position"],1979)
        data,_=self.request("?year=2026&votes=1")
        v=data["lists"][0]
        self.assertEqual(v["ambiguous"],1)
        self.assertEqual(v["matched"],3)

    def test_artwork_uses_exact_edition_and_position(self):
        with patch.object(server,"insight_tracks",self.editions), patch.object(server,"cover_url", return_value="https://i.scdn.co/image/test") as cover:
            client=server.app.test_client()
            result=client.get("/wrapped-artwork?year=2026&position=12")
            self.assertEqual(result.status_code,200)
            self.assertEqual(api.valideer("wrapped-artwork",result.json), {"year":2026,"position":12,"cover_url":"https://i.scdn.co/image/test"})
            cover.assert_called_once_with("ABBA","A",priority=2)
            self.assertEqual(client.get("/wrapped-artwork?year=2024&position=12").status_code,404)
            self.assertEqual(client.get("/wrapped-artwork?year=2026&position=0").status_code,400)

    def test_artwork_rejects_untrusted_url(self):
        with self.assertRaises(ValueError):
            api.valideer("wrapped-artwork",{"year":2026,"position":12,"cover_url":"https://unknown.example/image"})
