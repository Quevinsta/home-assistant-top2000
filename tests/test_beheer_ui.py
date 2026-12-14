import importlib.util
import json
import re
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("top2000_server_ui", Path(__file__).resolve().parents[1] / "top2000" / "app.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class BeheerUITest(unittest.TestCase):
    def setUp(self):
        self.client = server.app.test_client()
        self.ingress = {"REMOTE_ADDR": "172.30.32.2"}

    def test_access_and_csrf(self):
        self.assertEqual(self.client.get("/beheer").status_code, 403)
        self.assertEqual(self.client.post("/beheer", environ_overrides=self.ingress).status_code, 403)

    def test_empty_and_current_list(self):
        with patch.object(server, "tracks", []), patch.object(server, "list_year", None):
            page = self.client.get("/beheer", environ_overrides=self.ingress)
            self.assertEqual(page.status_code, 200)
            html = page.get_data(as_text=True)
            for item in ("0 / 2000", "Nog niet geladen", server.APP_VERSION, "NPO-Radio-2-Top-2000-Logo-RGB.png", 'name="csrf_token"', 'name="bestand"', 'name="jaar"', 'referrerpolicy="no-referrer"'):
                self.assertIn(item, html)
        with patch.object(server, "tracks", [None] * 2000), patch.object(server, "list_year", server.YEAR):
            html = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
            self.assertIn("2000 / 2000", html)
            self.assertIn("Gereed", html)

    def test_previous_edition_and_radio(self):
        with patch.object(server, "tracks", [None] * 2000), patch.object(server, "list_year", server.YEAR - 1), patch.object(server, "get_radio", return_value={"connected": True, "last_contact": "2026-12-06T00:44:34.555943+01:00"}):
            html = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
            self.assertIn("Vorige editie geladen", html)
            self.assertIn("Verbonden", html)
            self.assertIn("06-12-2026 om 00:44:34", html)
            self.assertNotIn("555943", html)

    def test_diagnostics_download_private_and_ingress_only(self):
        private = "PRIVATE_SECRET_123"
        self.assertEqual(self.client.get("/beheer?diagnostics=1").status_code, 403)
        with patch.object(server, "get_radio", return_value={"connected": True, "playing_music": True, "artist": private, "title": private, "error": private, "last_contact": private}), patch.object(server, "program_data", return_value={"program_available": True, "program_stale": False, "program_error": private}), patch.object(server, "tracks", [{"artist": private}]*2000), patch.object(server, "list_year", server.YEAR), patch.object(server, "read_votes", side_effect=AssertionError("Must not read votes")):
            response = self.client.get("/beheer?diagnostics=1", environ_overrides=self.ingress)
            self.assertEqual(response.status_code, 200)
            self.assertIn('attachment; filename="top2000-server-diagnostics.json"', response.headers["Content-Disposition"])
            self.assertEqual(response.headers["Cache-Control"], "no-store")
            self.assertNotIn(private, response.get_data(as_text=True))
            data = response.get_json()
            self.assertTrue(data["broadcast"]["ranking_complete"])
            self.assertEqual(data["broadcast"]["ranking_count"], 2000)
            self.assertTrue(data["broadcast"]["radio_connected"])
            self.assertEqual(set(data), {"schema_version", "app_version", "broadcast"})
        page = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
        self.assertIn('href="?diagnostics=1"', page)

    def test_version_consistency(self):
        config = Path(server.__file__).with_name("config.yaml").read_text()
        expected = next(line.split(":", 1)[1].strip().strip("'\"")
                        for line in config.splitlines() if line.startswith("version:"))
        self.assertEqual(server.APP_VERSION, expected)
        html = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
        self.assertIn(f'<span>Appversie</span><strong>{expected}</strong>', html)
        self.assertIn(f"Server-app v{expected}", html)
        self.assertEqual(self.client.get("/health").get_json()["app_version"], expected)
        with patch.object(server, "APP_VERSION", "9.8.7-beta.1"):
            html = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
            self.assertIn("<span>Appversie</span><strong>9.8.7-beta.1</strong>", html)
            self.assertIn("Server-app v9.8.7-beta.1", html)
            self.assertEqual(self.client.get("/health").get_json()["app_version"], "9.8.7-beta.1")

    def test_management_preserves_view(self):
        html = self.client.get("/beheer", environ_overrides=self.ingress).get_data(as_text=True)
        for section in ("ranking-management", "ranking-manual", "vote-manual"):
            self.assertIn(f'<details id="{section}">', html)
        self.assertIn('document.addEventListener("submit"', html)
        self.assertIn('new FormData(form)', html)
        self.assertIn('data.append(button.name, button.value)', html)
        self.assertIn('details[open]', html)
        self.assertIn('window.scrollTo(0, y)', html)
        self.assertIn('main.replaceWith(next)', html)
        self.assertIn('a[data-refresh]', html)

    def test_live_simulation_uses_ranking_without_changing_radio(self):
        rows = [
            dict(position=rank, artist="Example", title=f"Song {rank}",
                 _artist=server.normalize_artist("Example"), _title=server.normalize(f"Song {rank}"))
            for rank in range(1, 2001)
        ]
        with patch.object(server, "tracks", rows), patch.object(server, "positions", {r["position"]: r for r in rows}), patch.object(server, "list_year", server.YEAR - 1):
            before = server.radio.copy()
            page = self.client.get("/beheer", environ_overrides=self.ingress)
            self.assertEqual(page.status_code, 200)
            data = re.search(r'<script type="application/json" id="simulation-steps">(.*?)</script>', page.get_data(as_text=True))
            self.assertIsNotNone(data)
            steps = json.loads(data.group(1))
            self.assertEqual([s["position"] for s in steps], [None, 2000, 1999, None, None, 1998, 1, None])
            self.assertTrue(all(s["ok"] and s["mode"] == "simulation" for s in steps))
            self.assertEqual(before, server.radio)

    def test_insights_statistics(self):
        def track(artist, title, rank, year):
            return dict(artist=artist, title=title, position=rank, release_year=year,
                        _artist=server.normalize_artist(artist), _title=server.normalize(title))
        current = [track("Queen", "A", 1, 1975), track("Queen", "B", 2, None),
                   track("Other", "C", 3, 2020)]
        previous = [track("Queen", "A", 8, 1975), track("Other", "C", 1, 2020)]
        with patch.object(server, "insight_tracks", {2025: current, 2024: previous, 1999: previous}), patch.object(server, "history_indexes", {1999: server.ranking_index(previous), 2024: server.ranking_index(previous), 2025: server.ranking_index(current)}):
            result = self.client.get("/insights").get_json()
            stats = result["stats"]
            self.assertEqual(result["years"], [2025, 2024, 1999])
            self.assertEqual(stats["artist_count"], 2)
            self.assertEqual(stats["top_artists"][0], {"artist": "Queen", "count": 2})
            self.assertEqual(stats["unknown_release_year"], 1)
            self.assertEqual(stats["new_entries"], 1)
            self.assertEqual(stats["rises"][0]["change"], 7)
            self.assertEqual(stats["rises"][0]["previous_position"], 8)
            self.assertEqual(stats["rises"][0]["history_years"], [1999, 2024, 2025])
            self.assertEqual(stats["falls"][0]["change"], -2)
            self.assertEqual(self.client.get("/insights?year=2023").status_code, 404)
        with patch.object(server, "insight_tracks", {}):
            self.assertEqual(self.client.get("/insights").get_json(), {"years": [], "stats": None})

    def test_track_history_ambiguous_editions(self):
        track = {"artist": "Queen", "title": "A", "position": 12}
        key = (server.normalize_artist("Queen"), server.normalize("A"))
        indexes = {2020: {}, 2022: {key: [100]}, 2023: {key: [40, 50]},
                   2024: {key: [12]}, 2025: {key: [50]}, 2026: {key: [12]}}
        with patch.object(server, "history_indexes", indexes), patch.object(server, "list_year", 2026):
            result = server.history_for(track)
            self.assertEqual(result["history_ambiguous_years"], [2023])
            self.assertEqual(result["history_years"], sorted(indexes))
            self.assertEqual(result["best_position"], 12)
            self.assertEqual(result["position_change"], 38)
            self.assertFalse(result["history_complete"])
            self.assertNotIn(2023, [row["year"] for row in result["history"]])

    def test_contact_format(self):
        self.assertEqual(server.format_contact("2026-12-05T23:44:34+00:00"), "06-12-2026 om 00:44:34")
        self.assertEqual(server.format_contact("2026-07-01T10:00:00+00:00"), "01-07-2026 om 12:00:00")
        self.assertIsNone(server.format_contact(None))
        self.assertIsNone(server.format_contact("<test>"))



class ArchiveTest(unittest.TestCase):
    def test_archive_import_preserves_official(self):
        import tempfile
        from io import BytesIO
        from openpyxl import Workbook
        book = Workbook()
        sheet = book.active
        sheet.title = "1999"
        sheet.append(["Notering 1999", "Artiest", "Titel", "Jaar"])
        for rank in range(1, 2001):
            sheet.append([rank, "Artist", 1999 if rank == 1 else f"Track {rank}", 1982])
        data = BytesIO()
        book.save(data)
        with tempfile.TemporaryDirectory() as directory, patch.object(server, "DATA_DIR", Path(directory)), patch.object(server, "YEAR", 2001), patch.object(server, "history_indexes", {2000: {}}), patch.object(server, "insight_tracks", {}), patch.object(server, "list_year", None), patch.object(server, "load_database"):
            self.assertEqual(server.import_archive(data.getvalue()), 1)
            self.assertTrue((Path(directory) / "archive_1999.json").exists())
            self.assertFalse((Path(directory) / "archive_2000.json").exists())
