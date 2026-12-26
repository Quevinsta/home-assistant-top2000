import unittest
from datetime import datetime, timedelta, timezone

from top2000.presenters import official_presenter, TZ


class PresenterTests(unittest.TestCase):
    def test_all_slots_each_day(self):
        expected = (
            "Tim Op het Broek", "Tannaz Hajeby", "Klaas van Kruistum",
            "Jorien Renkema", "Daniel Lippens & Roelof de Vries", "Bart Arens",
            "Annemieke Schollaardt", "Paul Rabbering", "Ruud de Wild",
            "Jeroen van Inkel", "Emmely de Wilt", "Morad El Ouakili",
        )
        for day in range(25, 32):
            for i, dj in enumerate(expected):
                with self.subTest(day=day, dj=dj):
                    start = datetime(2026, 12, day, 2*i, tzinfo=TZ)
                    self.assertEqual(official_presenter(
                        start, start+timedelta(hours=2), "NPO Radio 2 Top 2000",
                        "Incorrect guide presenter"), dj)

    def test_reported_mismatch_and_next_slot_in_utc(self):
        start = datetime(2026, 12, 26, 13, tzinfo=timezone.utc)
        self.assertEqual(official_presenter(start, start+timedelta(hours=2),
                         "NPO Radio 2 Top 2000", "Jorien Renkema"), "Paul Rabbering")
        start += timedelta(hours=2)
        self.assertEqual(official_presenter(start, start+timedelta(hours=2),
                         "NPO Radio 2 Top 2000", "Ruud de Wild"), "Ruud de Wild")

    def test_preserve_other_broadcasts_editions_and_irregular_slots(self):
        for start, duration, title in (
            (datetime(2026, 12, 26, 14, tzinfo=TZ), 2, "Dit is Jorien!"),
            (datetime(2025, 12, 26, 14, tzinfo=TZ), 2, "NPO Radio 2 Top 2000"),
            (datetime(2027, 12, 26, 14, tzinfo=TZ), 2, "NPO Radio 2 Top 2000"),
            (datetime(2026, 12, 24, 22, tzinfo=TZ), 2, "NPO Radio 2 Top 2000"),
            (datetime(2027, 1, 1, 0, tzinfo=TZ), 2, "NPO Radio 2 Top 2000"),
            (datetime(2026, 12, 26, 14, 30, tzinfo=TZ), 2, "NPO Radio 2 Top 2000"),
            (datetime(2026, 12, 26, 14, tzinfo=TZ), 1, "NPO Radio 2 Top 2000"),
        ):
            with self.subTest(start=start, duration=duration, title=title):
                self.assertEqual(official_presenter(start, start+timedelta(hours=duration),
                                 title, "Guide presenter"), "Guide presenter")
