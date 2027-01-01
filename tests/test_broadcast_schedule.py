from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch
import importlib.util
import unittest
import tempfile
from top2000.broadcast_schedule import schedule_for, build_schedule, OFFICIAL_HOURS, parse_schedule_text

spec = importlib.util.spec_from_file_location("top2000_schedule_test", Path(__file__).resolve().parents[1] / "top2000/app.py")
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)

class ScheduleTests(unittest.TestCase):
    def test_complete_source(self):
        blocks = schedule_for(2026)
        self.assertEqual(len(blocks), 2000)
        self.assertEqual(len(set(blocks.values())), 168)
        self.assertEqual(blocks[2000][0].isoformat(), "2026-12-25T00:00:00+01:00")
        self.assertEqual(blocks[1][1].isoformat(), "2027-01-01T00:00:00+01:00")
        self.assertEqual(blocks[330][0].isoformat(), "2026-12-30T16:00:00+01:00")
        self.assertEqual(blocks[330][1].isoformat(), "2026-12-30T17:00:00+01:00")
        self.assertEqual(blocks[336], blocks[326])
        self.assertNotEqual(blocks[337], blocks[336])
        self.assertNotEqual(blocks[325], blocks[326])
        self.assertEqual(schedule_for(2027), {})
        for invalid in ([], OFFICIAL_HOURS[2026][:-1], [2000]*168):
            with self.assertRaises(ValueError):
                build_schedule(2026, invalid)

    def test_api_official_schedule_even_without_metadata(self):
        positions = {i: dict(position=i, artist="Example", title="Song") for i in range(1, 2001)}
        positions[330].update(artist="Lee Towers", title="Mijn Feyenoord")
        client = server.app.test_client()
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
            track = client.get("/ranking?q=Feyenoord").json["tracks"][0]
            self.assertEqual(track["airtime_source"], "official")
            self.assertEqual(track["broadcast_start"], "2026-12-30T16:00:00+01:00")
            self.assertEqual(track["broadcast_end"], "2026-12-30T17:00:00+01:00")
            self.assertIsNone(track["estimated_time"])
            rows = []
            offset = 0
            while True:
                result = client.get(f"/day-planning?day=5&offset={offset}").json
                self.assertEqual(result["schedule_source"], "official")
                rows.extend(result["tracks"])
                offset += 50
                if offset >= result["total"]:
                    break
            self.assertIn(330, [r["position"] for r in rows])
            self.assertEqual(len(rows), len([v for v in schedule_for(2026).values() if v[0].day == 30]))
            with patch.object(server, "estimate_anchor", return_value=(datetime(2026,12,30,16,30,tzinfo=server.TZ), None)):
                result = client.get("/day-planning?day=5").json
                self.assertEqual(result["status"], "ready")
                self.assertEqual(result["tracks"][0]["position"], 336)
                self.assertEqual(client.get("/day-planning?day=4").json["total"], 0)
            with patch.object(server, "estimate_anchor", return_value=(datetime(2026,12,30,16,30,tzinfo=server.TZ), 330)):
                self.assertEqual(client.get("/day-planning?day=5").json["tracks"][0]["position"], 329)
            with patch.object(server, "list_year", 2025):
                track = client.get("/ranking?q=Feyenoord").json["tracks"][0]
                self.assertIsNone(track["broadcast_start"])
                self.assertIsNone(track["estimated_time"])

    def test_companion_schedule_and_artwork(self):
        positions = {i: dict(position=i, artist="Example", title="Song") for i in range(1, 2001)}
        positions[330].update(artist="Lee Towers", title="Mijn Feyenoord")
        client = server.app.test_client()
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
            with patch.object(server, "datetime", wraps=datetime) as clock:
                clock.now.return_value = server.START - timedelta(days=1)
                result = client.get("/companion-schedule").json
            self.assertEqual(result["phase"], "countdown")
            self.assertTrue(result["ready"])
            self.assertEqual(len(result["tracks"]), 2000)
            track = next(t for t in result["tracks"] if t["position"] == 330)
            self.assertEqual(track["broadcast_start"], "2026-12-30T16:00:00+01:00")
            self.assertEqual(result["year"], server.YEAR)
            with patch.object(server, "cover_url", return_value="https://is1-ssl.mzstatic.com/image.jpg") as cover:
                result = client.get(f"/companion-artwork?year={server.YEAR}&position=330").json
                self.assertEqual(result["position"], 330)
                self.assertTrue(result["cover_url"].startswith("https://"))
                cover.assert_called_once_with("Lee Towers", "Mijn Feyenoord", priority=2)
            self.assertEqual(client.get("/companion-artwork?year=1900&position=330").status_code, 404)
            with patch.object(server, "list_year", 2025):
                result = client.get("/companion-schedule").json
                self.assertFalse(result["ready"])
                self.assertEqual(result["tracks"], [])

    def test_discover_artwork_for_previous_edition(self):
        track = dict(position=330, artist="Example", title="Song")
        client = server.app.test_client()
        with patch.object(server, "YEAR", 2027), patch.object(server, "list_year", 2026), \
                patch.object(server, "positions", {330: track}), \
                patch.object(server, "cover_url", return_value="https://is1-ssl.mzstatic.com/image.jpg") as cover:
            result = client.get("/companion-artwork?year=2026&position=330")
            self.assertEqual(result.status_code, 200)
            self.assertEqual(result.json["year"], 2026)
            self.assertEqual(result.json["position"], 330)
            cover.assert_called_once_with("Example", "Song", priority=2)
            self.assertEqual(client.get("/companion-artwork?year=2027&position=330").status_code, 404)

    def test_pdf_structure(self):
        starts = OFFICIAL_HOURS[2026]
        lines = []
        for i, (start, following) in enumerate(zip(starts, starts[1:]+[0])):
            lines.append(f"{25+i//24} december {i%24}.00-{(i+1)%24}.00 uur")
            lines.extend(f"{rank} Track Artist" for rank in range(start, following, -1))
        lines.append("Editie 2026")
        self.assertEqual(parse_schedule_text(2026, "\n".join(lines)), starts)
        for changed in (lines[:-1], lines[:2]+lines[3:], [*lines[:-1], "Editie 2025"],
                        ["25 december 1.00-2.00 uur", *lines[1:]]):
            with self.assertRaises(ValueError):
                parse_schedule_text(2026, "\n".join(changed))

    def test_future_schedule_discovery(self):
        good = "https://cms-assets.nporadio.nl/npoRadio2/NPORADIO2TOP2000-2027.pdf"
        with patch.object(server, "YEAR", 2027), patch.object(server, "official_links", return_value=[
            good.replace("2027", "2026"), good.replace("cms-assets.nporadio.nl", "example.org"), good
        ]):
            self.assertEqual(server.discover_current_schedule(), good)
        with tempfile.TemporaryDirectory() as tmp, patch.object(server, "YEAR", 2027), \
                patch.object(server, "DATA_DIR", Path(tmp)), patch.object(server, "broadcast_schedule", {}), \
                patch.object(server, "discover_current_schedule", return_value=good), \
                patch.object(server, "download_schedule", return_value=OFFICIAL_HOURS[2026]) as download:
            self.assertTrue(server.refresh_broadcast_schedule())
            download.assert_called_once_with(2027, good)
            self.assertEqual(len(server.broadcast_schedule), 2000)
            self.assertEqual(server.broadcast_schedule[2000][0].year, 2027)

    def test_refresh_and_offline_cache(self):
        revised = OFFICIAL_HOURS[2026].copy()
        revised[1] -= 1
        with tempfile.TemporaryDirectory() as tmp, patch.object(server, "DATA_DIR", Path(tmp)), \
                patch.object(server, "broadcast_schedule", schedule_for(2026)):
            with patch.object(server, "download_schedule", return_value=revised):
                self.assertTrue(server.refresh_broadcast_schedule())
            expected = build_schedule(2026, revised)
            self.assertEqual(server.broadcast_schedule, expected)
            with patch.object(server, "download_schedule", side_effect=ValueError("Invalid PDF")):
                self.assertFalse(server.refresh_broadcast_schedule())
            self.assertEqual(server.broadcast_schedule, expected)
            server.broadcast_schedule = {}
            server.load_schedule_cache()
            self.assertEqual(server.broadcast_schedule, expected)
