import unittest
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from top2000.reveal import reveal_status, import_due, excel_links, edition_changes, configured_year

TZ=ZoneInfo("Europe/Amsterdam")
START=datetime(2026,12,14,12,30,tzinfo=TZ)

class RevealTests(unittest.TestCase):
    def test_automatic_year_and_manual_override(self):
        rollover = datetime(2026, 12, 31, 23, tzinfo=timezone.utc)
        self.assertEqual(configured_year({"jaar": 2026}, rollover), 2027)
        self.assertEqual(configured_year({"jaar": 2026, "automatisch_jaar": True}, rollover), 2027)
        self.assertEqual(configured_year({"jaar": 2026, "automatisch_jaar": False}, rollover), 2026)
        self.assertEqual(configured_year({}, rollover.replace(year=2027)), 2028)

    def test_future_editions_without_announced_publication_date(self):
        for year in (2027, 2028):
            jan = datetime(year, 1, 1, tzinfo=TZ)
            dec = jan.replace(month=12)
            status = reveal_status(year, jan, {}, False)
            self.assertIsNone(status["start"])
            self.assertIsNone(status["end"])
            self.assertEqual(status["status"], "waiting")
            self.assertFalse(import_due(year, jan, {}, False))
            self.assertTrue(import_due(year, dec, {"checked_year": year-1, "checked_at": dec.timestamp()}, False))
            checked = {"checked_year": year, "checked_at": dec.timestamp()}
            self.assertFalse(import_due(year, dec+timedelta(hours=1), checked, False))
            self.assertTrue(import_due(year, dec+timedelta(hours=6), checked, False))
            self.assertFalse(import_due(year, dec, {"enabled": False}, False))
            self.assertFalse(import_due(year, dec, {}, True))

    def test_schedule(self):
        self.assertFalse(import_due(2026,START-timedelta(seconds=1),{},False))
        self.assertTrue(import_due(2026,START,{},False))
        checked={"checked_year":2026,"checked_at":START.timestamp()}
        self.assertFalse(import_due(2026,START+timedelta(seconds=299),checked,False))
        self.assertTrue(import_due(2026,START+timedelta(seconds=300),checked,False))
        self.assertTrue(import_due(2026,START,{"checked_year":2026,"checked_at":START.timestamp()-1},False))
        self.assertFalse(import_due(2026,START,{"enabled":False},False))
        self.assertFalse(import_due(2026,START,{},True))
    def test_status(self):
        self.assertEqual(reveal_status(2026,START-timedelta(hours=1),{},False)["status"],"countdown")
        self.assertEqual(reveal_status(2026,START,{},False)["status"],"waiting")
        self.assertEqual(reveal_status(2026,START,{"enabled":False},False)["status"],"disabled")
        self.assertEqual(reveal_status(2026,START,{},True)["status"],"loaded")
        self.assertIsNone(reveal_status(2027,START,{},False))
    def test_official_link(self):
        good="https://cms-assets.nporadio.nl/npoRadio2/Top-2000-2026.xlsx"
        self.assertEqual(excel_links([good,good.replace("2026","2025"),good.replace("cms-assets.nporadio.nl","evil.example"),good.replace(".xlsx",".pdf")],2026,lambda name:[2026] if "2026" in name else [2025]),[good])
    def test_comparison(self):
        def row(name,p):
            return dict(artist="Artist",title=name,_artist="artist",_title=name,position=p)
        incoming,removed=edition_changes([row("New",1),row("Same",2),row("Duplicate",3),row("Duplicate",4)],[row("Old",1),row("Same",3)])
        self.assertEqual([r["title"] for r in incoming],["New"])
        self.assertEqual([r["title"] for r in removed],["Old"])
