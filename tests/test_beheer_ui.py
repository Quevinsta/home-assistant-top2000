import importlib.util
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
            for item in ("0 / 2000", "Nog niet geladen", "0.4.0-beta.2", "NPO-Radio-2-Top-2000-Logo-RGB.png", 'name="csrf_token"', 'name="bestand"', 'name="jaar"', 'referrerpolicy="no-referrer"'):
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

    def test_contact_format(self):
        self.assertEqual(server.format_contact("2026-12-05T23:44:34+00:00"), "06-12-2026 om 00:44:34")
        self.assertEqual(server.format_contact("2026-07-01T10:00:00+00:00"), "01-07-2026 om 12:00:00")
        self.assertIsNone(server.format_contact(None))
        self.assertIsNone(server.format_contact("<test>"))
