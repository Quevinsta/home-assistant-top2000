"""Regression tests for the 2025/2026 discrepancies shown in Control Center."""
import ast
import re
import unicodedata
from pathlib import Path
import unittest

from top2000.reveal import comparison_key, edition_changes


tree = ast.parse((Path(__file__).resolve().parents[1] / "top2000/app.py").read_text())
functions = {"normalize", "unsort_artist", "normalize_artist", "ranking_index", "history_for", "edition_insights", "artist_insights", "upcoming_rankings"}
constants = {"ARTIST_ALIASES", "ARTIST_CREDIT_SEPARATOR"}
nodes = [n for n in tree.body if
         isinstance(n, ast.FunctionDef) and n.name in functions or
         isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id in constants for t in n.targets)]
scope = dict(re=re, unicodedata=unicodedata, comparison_key=comparison_key,
             edition_changes=edition_changes, ARCHIVE_MIN_YEAR=1999)
exec(compile(ast.Module(body=nodes, type_ignores=[]), "<edition matching>", "exec"), scope)


def row(artist, title, rank, release_year=None):
    return dict(artist=artist, title=title, position=rank, release_year=release_year,
                _artist=scope["normalize_artist"](artist), _title=scope["normalize"](title))


def rankings(current, previous):
    scope["insight_tracks"] = {2025: previous, 2026: current}
    scope["history_indexes"] = {year: scope["ranking_index"](rows)
                                for year, rows in scope["insight_tracks"].items()}
    scope["list_year"] = 2026


class EditionMatchingTests(unittest.TestCase):
    def test_screenshot_examples_in_complete_editions(self):
        previous = [
            row("DJ Paul Elstak", "Rainbow In The Sky", 201),
            row("Proclaimers", "I'm Gonna Be (500 Miles)", 310),
            row("Weather Girls", "It's Raining Men", 1795),
            row("Melissa Etheridge", "Like The Way I Do", 757),
            row("Bente", "Kan Je Me Zien", 391),
            row("Removed", "Gone", 2000),
        ]
        current = [
            row("Paul Elstak", "Rainbow In The Sky", 200),
            row("The Proclaimers", "I'm Gonna Be (500 Miles)", 264),
            row("The Weather Girls", "It's Raining Men", 1621),
            row("Melissa Etheridge", "Like The Way I Do (Live)", 705),
            row("Bente", "Kan Je Me Zien (Beste Zangers)", 315),
            row("New", "New Song", 2000),
        ]
        for rows in (current, previous):
            taken = {t["position"] for t in rows}
            rows.extend(row("Fixture Artist", f"Song {i}", rank)
                        for i, rank in enumerate(r for r in range(1, 2001) if r not in taken))
        rankings(current, previous)
        stats = scope["edition_insights"](2026, current)
        self.assertEqual(stats["total"], 2000)
        self.assertEqual(stats["new_entries"], 1)
        self.assertEqual(stats["removed_entries"], 1)
        self.assertEqual([t["artist"] for t in stats["incoming"]], ["New"])
        self.assertEqual([t["artist"] for t in stats["removed"]], ["Removed"])
        for t, old, rise in zip(current[:5], [201, 310, 1795, 757, 391], [1, 46, 174, 52, 76]):
            history = scope["history_for"](t)
            self.assertEqual(history["previous_position"], old)
            self.assertEqual(history["position_change"], rise)
            self.assertFalse(history["new_since_previous"])
        self.assertIn(174, [t["change"] for t in stats["rises"]])

    def test_additional_verified_excel_variants(self):
        prior = [row("The Alan Parsons Project", "The Turn Of A Friendly Card", 829, 1980),
                 row("Céline Dion", "It's All Coming Back To Me", 835, 1996),
                 row("UB40", "Food For Thought", 1908, 1983),
                 row("The Police", "Don't Stand So Close To Me", 1768, 1980)]
        current = [row("The Alan Parsons Project", "The Turn Of A Friendly Card Part 1", 900, 1980),
                   row("Céline Dion", "It's All Coming Back To Me Now", 459, 1996),
                   row("UB40", "Food For Thought (Live)", 1804, 1983),
                   row("The Police", "Can't Stand Losing You", 1844, 1979)]
        rankings(current, prior)
        stats = scope["edition_insights"](2026, current)
        self.assertEqual(stats["new_entries"], 1)
        self.assertEqual(stats["removed_entries"], 1)
        self.assertEqual([scope["history_for"](t)["position_change"] for t in current[:3]], [-71, 376, 104])
        self.assertEqual(stats["incoming"][0]["title"], "Can't Stand Losing You")
        self.assertEqual(stats["removed"][0]["title"], "Don't Stand So Close To Me")

    def test_article_variants_and_distinct_recordings(self):
        prior = [row("Example", "Song", 1), row("Artist", "Ballad", 2),
                 row("Artist", "Other (Live at Wembley)", 3)]
        current = [row("The Example", "Song", 4), row("Artist", "Ballad (Live)", 5),
                   row("Artist", "Other (Live in Paris)", 6)]
        rankings(current, prior)
        stats = scope["edition_insights"](2026, current)
        self.assertEqual(stats["new_entries"], 2)
        self.assertEqual(stats["removed_entries"], 2)
        self.assertEqual(scope["history_for"](current[0])["previous_position"], 1)
        self.assertEqual(scope["history_for"](current[1])["previous_position"], None)

    def test_ambiguous_alias_does_not_assign_position(self):
        prior = [row("Melissa Etheridge", "Like The Way I Do", 1),
                 row("Melissa Etheridge", "Like The Way I Do (Live)", 2)]
        current = [row("Melissa Etheridge", "Like The Way I Do (Live)", 3)]
        rankings(current, prior)
        stats = scope["edition_insights"](2026, current)
        self.assertEqual(stats["new_entries"], 0)
        self.assertEqual(stats["removed_entries"], 0)
        self.assertEqual(stats["ambiguous_current"], 1)
        self.assertEqual(stats["ambiguous_previous"], 2)
        self.assertEqual(stats["rises"], [])
        self.assertEqual(stats["falls"], [])
        history = scope["history_for"](current[0])
        self.assertIsNone(history["previous_position"])
        self.assertEqual(history["history_ambiguous_years"], [2025])
        self.assertEqual(scope["artist_insights"]("Melissa Etheridge", scope["insight_tracks"])["unique_tracks"], 2)

    def test_extended_playlist_movement_uses_real_history_matching(self):
        current = [row("Example", f"Song {i}", i) for i in range(1, 101)]
        prior = [row("Example", f"Song {i}", i + 10) for i in range(1, 101) if i != 51]
        rankings(current, prior)
        scope["positions"] = {t["position"]: t for t in current}
        rows = scope["upcoming_rankings"](100)
        self.assertEqual(len(rows), 50)
        self.assertEqual(rows[0]["position_change"], 10)
        self.assertIn("history", rows[4])
        self.assertNotIn("history", rows[5])
        self.assertEqual(rows[-1]["position_change"], 10)
        self.assertTrue(rows[-2]["new_since_previous"])
        self.assertIsNone(rows[-2]["previous_position"])
        scope["history_indexes"].pop(2025)
        rows = scope["upcoming_rankings"](100)
        self.assertTrue(all(not t["new_since_previous"] and t["position_change"] is None for t in rows))

    def test_missing_previous_edition(self):
        current = [row("Example", "Track", 1)]
        scope["insight_tracks"] = {2026: current}
        scope["history_indexes"] = {2026: scope["ranking_index"](current)}
        stats = scope["edition_insights"](2026, current)
        self.assertIsNone(stats["new_entries"])
        self.assertIsNone(stats["removed_entries"])
        self.assertFalse(scope["history_for"](current[0])["new_since_previous"])


if __name__ == "__main__":
    unittest.main()

class MusicInsightTests(unittest.TestCase):
    def test_debuts_returns_and_uninterrupted_need_complete_archive(self):
        editions = {y: [row("Always", "Song", 1, 1980)] for y in range(1999, 2027)}
        editions[2024].append(row("Returning", "Song", 2, 2000))
        editions[2026].extend([row("Returning", "Song", 2, 2000), row("Debut", "Song", 3, 2026)])
        scope["insight_tracks"] = editions
        scope["history_indexes"] = {y:scope["ranking_index"](rows) for y,rows in editions.items()}
        stats = scope["edition_insights"](2026, editions[2026])
        self.assertEqual([x["artist"] for x in stats["debuts"]], ["Debut"])
        self.assertEqual([x["artist"] for x in stats["returns"]], ["Returning"])
        self.assertEqual([x["artist"] for x in stats["uninterrupted"]], ["Always"])
        self.assertEqual(stats["oldest"]["release_year"], 1980)
        self.assertEqual(stats["newest"]["release_year"], 2026)
        del scope["history_indexes"][2001]
        stats = scope["edition_insights"](2026, editions[2026])
        self.assertIsNone(stats["debuts"])
        self.assertIsNone(stats["uninterrupted"])

    def test_live_stats_only_count_passed_positions(self):
        nodes = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "live_insight_stats"]
        exec(compile(ast.Module(body=nodes, type_ignores=[]), "<live insights>", "exec"), scope)
        current = [row("One", "Passed", 2000, 1980), row("One", "Also passed", 1999, None), row("Two", "On air", 1998, 2001)]
        previous = [row("One", "Passed", 1990, 1980)]
        rankings(current, previous)
        stats = scope["live_insight_stats"](current, 2, 2026)
        self.assertEqual(stats["played"], 2)
        self.assertEqual(stats["artist_count"], 1)
        self.assertEqual(stats["unknown_release_year"], 1)
        self.assertEqual(stats["decades"], [{"decade":1980,"count":1}])
        self.assertEqual(stats["biggest_fall"]["change"], -10)
        self.assertEqual(stats["incoming"], 1)
