import importlib.util
import io
import tempfile
import unittest
from unittest.mock import patch, MagicMock
from pathlib import Path
from datetime import datetime
from openpyxl import Workbook
import xlwt

ROOT = Path(__file__).resolve().parents[1]

def laad_module(mapnaam):
    spec = importlib.util.spec_from_file_location("test_" + mapnaam, ROOT / mapnaam / "app.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def excel(jaar, variant="geldig", formaat="xlsx"):
    rijen = [[f"Top 2000 {jaar}"], ["Notering", "Titel", "Artiest"]]
    for i in range(1, 2001):
        if variant == "onvolledig" and i == 2000:
            continue
        rang = 1 if variant == "dubbel" and i == 2000 else i
        titel = "" if variant == "lege_titel" and i == 1 else f"Testnummer {i}"
        rijen.append([rang, titel, f"Testartiest {i}"])
    if variant == "kolommen":
        rijen[1][0] = "Onbekend"
    if variant == "beschadigd":
        return b"geen Excel"
    if variant == "te_groot":
        return b"x" * (5 * 1024 * 1024 + 1)
    buffer = io.BytesIO()
    if formaat == "xls":
        boek = xlwt.Workbook()
        blad = boek.add_sheet("Test")
        for r, rij in enumerate(rijen):
            for k, waarde in enumerate(rij):
                blad.write(r, k, waarde)
        boek.save(buffer)
    else:
        boek = Workbook()
        for rij in rijen:
            boek.active.append(rij)
        boek.save(buffer)
        boek.close()
    return buffer.getvalue()

class ExcelTests(unittest.TestCase):
    def test_database_laden(self):
        for mapnaam in ("top2000",):
            module = laad_module(mapnaam)
            for formaat in ("xls", "xlsx"):
                for variant in ("geldig", "onvolledig", "dubbel", "lege_titel", "kolommen", "beschadigd", "te_groot", "verkeerd_jaar"):
                    with self.subTest(map=mapnaam, formaat=formaat, variant=variant), tempfile.TemporaryDirectory() as tmp:
                        module.DATA_DIR = Path(tmp)
                        module.tracks, module.positions, module.list_year = [], {}, None
                        jaar = module.YEAR
                        inhoud = excel(jaar - 1 if variant == "verkeerd_jaar" else jaar, variant, formaat)
                        (module.DATA_DIR / f"top2000_{jaar}.{formaat}").write_bytes(inhoud)
                        module.load_database()
                        self.assertEqual(len(module.tracks), 2000 if variant == "geldig" else 0)
                        if variant == "geldig":
                            self.assertEqual(set(module.positions), set(range(1, 2001)))
                            self.assertEqual(module.list_year, jaar)

    def test_import_behoud_en_backup(self):
        module = laad_module("top2000")
        with tempfile.TemporaryDirectory() as tmp:
            module.DATA_DIR = Path(tmp)
            client = module.app.test_client()
            jaar = module.YEAR
            def upload(inhoud, token=None):
                return client.post("/beheer", data={"jaar": str(jaar), "csrf_token": module.import_token if token is None else token, "bestand": (io.BytesIO(inhoud), "test.xlsx")}, environ_overrides={"REMOTE_ADDR": "172.30.32.2"})
            geldig = excel(jaar)
            self.assertIn(b"ge\xc3\xafmporteerd", upload(geldig).data)
            doel = module.DATA_DIR / f"top2000_{jaar}.xlsx"
            self.assertEqual(doel.read_bytes(), geldig)
            for variant in ("onvolledig", "dubbel", "lege_titel", "kolommen", "beschadigd", "te_groot", "verkeerd_jaar"):
                with self.subTest(variant=variant):
                    self.assertIn(b"Import mislukt", upload(excel(jaar - 1 if variant == "verkeerd_jaar" else jaar, variant)).data)
                    self.assertEqual(doel.read_bytes(), geldig)
                    self.assertEqual(len(module.tracks), 2000)
                    self.assertEqual(list(module.DATA_DIR.glob("*.tmp")), [])
            self.assertEqual(upload(geldig, "ongeldig").status_code, 403)
            self.assertEqual(client.get("/beheer").status_code, 403)
            self.assertIn(b"ge\xc3\xafmporteerd", upload(geldig).data)
            self.assertEqual(doel.with_suffix(".xlsx.bak").read_bytes(), geldig)
            module.tracks, module.positions, module.list_year = [], {}, None
            module.load_database()
            self.assertEqual(len(module.tracks), 2000)

    def test_history_import_and_comparison(self):
        module = laad_module("top2000")
        with tempfile.TemporaryDirectory() as tmp:
            module.DATA_DIR = Path(tmp)
            year = module.YEAR
            client = module.app.test_client()
            def upload(y):
                return client.post("/beheer", data={"jaar": str(y), "csrf_token": module.import_token, "bestand": (io.BytesIO(excel(y)), "test.xlsx")}, environ_overrides={"REMOTE_ADDR": "172.30.32.2"})
            self.assertIn(b"ge\xc3\xafmporteerd", upload(year).data)
            self.assertIn(b"ge\xc3\xafmporteerd", upload(year-2).data)
            self.assertEqual(module.list_year, year)
            self.assertIsNone(module.history_for(module.positions[1])["previous_position"])
            self.assertFalse(module.history_for(module.positions[1])["new_since_previous"])
            self.assertIn(b"ge\xc3\xafmporteerd", upload(year-1).data)
            self.assertEqual(module.list_year, year)
            module.load_database()
            self.assertEqual(module.list_year, year)
            track = module.positions[1]
            key = (track["_artist"], track["_title"])
            module.history_indexes[year-1][key] = [10]
            result = module.history_for(track)
            self.assertEqual(result["position_change"], 9)
            self.assertEqual(result["best_position"], 1)
            self.assertEqual(len(result["history"]), 3)
            self.assertFalse(result["history_complete"])
            self.assertEqual(client.get("/ranking?q=1").get_json()["tracks"][0]["previous_position"], 10)
            module.history_indexes[year-1].pop(key)
            self.assertTrue(module.history_for(track)["new_since_previous"])
            module.history_indexes[year-1][key] = [10, 20]
            self.assertFalse(module.history_for(track)["new_since_previous"])
            self.assertIsNone(module.history_for(track)["previous_position"])

    def test_official_downloads(self):
        module = laad_module("top2000")
        with tempfile.TemporaryDirectory() as tmp:
            module.DATA_DIR = Path(tmp)
            module.OFFICIAL_RANKINGS = {2023: "https://cms-assets.nporadio.nl/npoRadio2/Top-2000-2023.xlsx", 2024: "https://cms-assets.nporadio.nl/npoRadio2/Top-2000-2024.xlsx", 2025: "https://cms-assets.nporadio.nl/npoRadio2/Top-2000-2025.xlsx"}
            existing = module.DATA_DIR / "top2000_2023.xlsx"
            original = excel(2023)
            existing.write_bytes(original)
            module.load_database()
            def get(url, **kwargs):
                self.assertFalse(kwargs["allow_redirects"])
                response = MagicMock()
                response.__enter__.return_value = response
                response.status_code = 200
                response.iter_content.return_value = [excel(2025) if "2025" in url else b"invalid"]
                return response
            with patch.object(module.requests, "get", side_effect=get) as fetch:
                module.import_lock.acquire()
                module.download_missing_rankings()
                self.assertEqual(fetch.call_count, 2)
            self.assertEqual(existing.read_bytes(), original)
            self.assertIn(2025, module.history_indexes)
            self.assertNotIn(2024, module.history_indexes)
            self.assertIn("2024", module.download_status["message"])
            self.assertFalse(module.download_status["running"])
            self.assertFalse(module.import_lock.locked())
            self.assertEqual(list(module.DATA_DIR.glob("*.tmp")), [])
            self.assertEqual(module.list_year, 2025)
            client = module.app.test_client()
            self.assertEqual(client.post("/beheer", data={"ranking_action":"download_missing"}, environ_overrides={"REMOTE_ADDR":"172.30.32.2"}).status_code, 403)

    def test_selected_download_and_delete(self):
        module = laad_module("top2000")
        with tempfile.TemporaryDirectory() as tmp:
            module.DATA_DIR = Path(tmp)
            active = module.YEAR - 1
            old = active - 1
            for y in (active, old):
                (module.DATA_DIR / f"top2000_{y}.xlsx").write_bytes(excel(y))
            module.load_database()
            client = module.app.test_client()
            def post(**data):
                return client.post("/beheer", data={"csrf_token": module.import_token, **data}, environ_overrides={"REMOTE_ADDR": "172.30.32.2"})
            self.assertIn(b"actieve editie kan niet", post(ranking_action="delete", delete_year=str(active), confirm_delete="yes").data)
            self.assertIn(old, module.history_indexes)
            self.assertIn(b"Bevestig eerst", post(ranking_action="delete", delete_year=str(old)).data)
            self.assertIn(old, module.history_indexes)
            self.assertIn(b"verwijderd", post(ranking_action="delete", delete_year=str(old), confirm_delete="yes").data)
            self.assertNotIn(old, module.history_indexes)
            module.load_database()
            self.assertNotIn(old, module.history_indexes)
            self.assertEqual(module.list_year, active)
            self.assertIn(b"Selecteer minimaal", post(ranking_action="download_selected").data)
            with patch.object(module, "download_ranking") as download:
                module.import_lock.acquire()
                module.download_missing_rankings({old})
                download.assert_called_once_with(old)
            self.assertFalse(module.import_lock.locked())

    def test_auto_import(self):
        module = laad_module("top2000")
        with tempfile.TemporaryDirectory() as tmp:
            module.DATA_DIR = Path(tmp)
            module.save_auto_settings({"enabled": True})
            with patch.object(module, "discover_current_ranking", return_value=None) as discovery:
                module.auto_ranking_check(datetime(module.YEAR, 12, 14, 12, 30, tzinfo=module.TZ))
                module.auto_ranking_check(datetime(module.YEAR, 12, 14, 12, 30, tzinfo=module.TZ))
                discovery.assert_called_once()
            module.save_auto_settings({"enabled": True})
            url = "https://cms-assets.nporadio.nl/npoRadio2/test.xlsx"
            with patch.object(module, "discover_current_ranking", return_value=url), patch.object(module, "download_ranking") as download:
                module.auto_ranking_check(datetime(module.YEAR, 12, 14, 12, 30, tzinfo=module.TZ))
                download.assert_called_once_with(module.YEAR, url)
            self.assertEqual(module.auto_settings()["imported_year"], module.YEAR)
            self.assertFalse(module.import_lock.locked())

    def test_published_2026_download(self):
        module = laad_module("top2000")
        url = "https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2026.xlsx?v=1797239213"
        self.assertEqual(module.OFFICIAL_RANKINGS[2026], url)
        self.assertEqual(module.edition_years("NPORADIO2TOP2000-2026"), [2026])
        with tempfile.TemporaryDirectory() as tmp, patch.object(module, "YEAR", 2026), patch.object(module, "history_indexes", {}):
            module.DATA_DIR = Path(tmp)
            module.save_auto_settings({"enabled": True})
            with patch.object(module, "official_links", side_effect=AssertionError("HTML discovery should not be needed")), patch.object(module, "download_ranking") as download:
                module.auto_ranking_check(datetime(2026, 12, 14, 12, 30, tzinfo=module.TZ))
                download.assert_called_once_with(2026, url)
            self.assertEqual(module.auto_settings()["imported_year"], 2026)
