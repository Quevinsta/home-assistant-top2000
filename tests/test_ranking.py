"""Regression checks for v1.5.0 ranking and estimates."""
import unittest
from datetime import timedelta
from unittest.mock import patch
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("top2000_ranking_test", Path(__file__).resolve().parents[1] / "top2000/app.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class RankingTests(unittest.TestCase):
    def test_search_paging_and_estimates(self):
        positions = {i: dict(position=i, artist="Queen" if i == 1 else "Other",
                              title="Bohemian Rhapsody" if i == 1 else "Song")
                     for i in range(1, 2001)}
        client = server.app.test_client()
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
            first = client.get("/ranking").get_json()
            self.assertEqual(len(first["tracks"]), 50)
            self.assertEqual(first["total"], 2000)
            self.assertTrue(first["official"])
            self.assertEqual(client.get("/ranking?q=Queen").get_json()["total"], 1)
            self.assertEqual(client.get("/ranking?q=Bohemian%20Rhapsody").get_json()["total"], 1)
            self.assertEqual(client.get("/ranking?q=%231").get_json()["tracks"][0]["position"], 1)
            self.assertEqual(client.get("/ranking?offset=50").get_json()["tracks"][0]["position"], 51)
            self.assertEqual(client.get("/ranking?q=absent").get_json()["total"], 0)
            self.assertEqual(client.get("/ranking?offset=bad").status_code, 400)
            self.assertEqual(server.estimated_playtime(2000, (server.START, 2000)), server.START.isoformat())
            self.assertIsNone(server.estimated_playtime(1500, (server.START + timedelta(days=1), 1000)))
            self.assertIsNone(server.estimated_playtime(500, (server.START + timedelta(days=1), None)))
            with patch.object(server, "list_year", server.YEAR - 1):
                historical = client.get("/ranking").get_json()
                self.assertFalse(historical["official"])
                self.assertIsNone(historical["tracks"][0]["estimated_time"])

    def test_day_planning(self):
        positions = {i: dict(position=i, artist="Example", title="Song") for i in range(1, 2001)}
        client = server.app.test_client()
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
            first = client.get("/day-planning?day=0").get_json()
            self.assertEqual(first["status"], "ready")
            self.assertEqual(first["tracks"][0]["position"], 2000)
            self.assertEqual(len(first["tracks"]), 50)
            self.assertEqual(len(first["days"]), 7)
            self.assertEqual(first["days"][0], f"{server.YEAR}-12-25")
            self.assertEqual(first["tracks"][0]["estimated_time"], server.START.isoformat())
            next_page = client.get("/day-planning?day=0&offset=50").get_json()
            self.assertEqual(client.get("/day-planning?day=0&offset=51").get_json(), next_page)
            self.assertEqual(next_page["tracks"][0]["position"], 1950)
            last = client.get("/day-planning?day=6&offset=2000").get_json()
            self.assertEqual(last["tracks"][-1]["position"], 1)
            self.assertEqual(client.get("/day-planning?day=7").status_code, 400)
            self.assertEqual(client.get("/day-planning?offset=-1").status_code, 400)
            with patch.object(server, "list_year", server.YEAR - 1):
                self.assertEqual(client.get("/day-planning").get_json()["status"], "waiting")
            with patch.object(server, "estimate_anchor", return_value=(server.START + timedelta(days=2), 1200)):
                result = client.get("/day-planning").get_json()
                self.assertEqual(result["day"], 2)
                self.assertEqual(result["tracks"][0]["position"], 1199)
                self.assertEqual(client.get("/day-planning?day=0").get_json()["total"], 0)
            with patch.object(server, "estimate_anchor", return_value=(server.START + timedelta(days=2), None)):
                self.assertEqual(client.get("/day-planning").get_json()["status"], "unavailable")
            with patch.object(server, "estimate_anchor", return_value=(server.END, None)):
                self.assertEqual(client.get("/day-planning").get_json()["status"], "finished")

    def test_artist_display_spelling(self):
        for artist in ("Abba", "abba", "ABBA"):
            self.assertEqual(server.repair_metadata(artist, "Gimme Gimme Gimme"),
                             ("ABBA", "Gimme Gimme Gimme"))
            self.assertEqual(server.normalize_artist(artist), "abba")
        self.assertEqual(server.repair_metadata("Abba Tribute", "Song"),
                         ("Abba Tribute", "Song"))
        self.assertEqual(server.display_artist("a-ha"), "a-ha")
        self.assertIsNone(server.display_artist(None))
