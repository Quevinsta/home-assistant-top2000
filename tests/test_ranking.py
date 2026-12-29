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
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "broadcast_schedule", {}), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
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
        with patch.object(server, "positions", positions), patch.object(server, "list_year", server.YEAR), patch.object(server, "broadcast_schedule", {}), patch.object(server, "estimate_anchor", return_value=(server.START, 2000)):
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

    def test_artist_reference_all_editions(self):
        editions = {2025: [{"artist": "Fleetwood Mac"}, {"artist": "Abba"},
                           {"artist": "Example Band"}, {"artist": "Example band"}],
                    2024: [{"artist": "Fleetwood MAC"}, {"artist": "Édith Piaf"}]}
        index = server.build_artist_spellings(editions)
        with patch.object(server, "artist_spellings", index):
            for raw, expected in [("fleetwood mac", "Fleetwood Mac"), ("ABBA", "ABBA"),
                                  ("éDITH pIAF", "Édith Piaf"), ("Ac/dc", "AC/DC"),
                                  ("Blof", "BLØF"), ("Motorhead", "Motörhead"),
                                  ("unknown Band", "unknown Band"),
                                  ("CUBY & THE BLIZZARDS", "Cuby & the Blizzards"),
                                  ("EXAMPLE BAND", "EXAMPLE BAND")]:
                self.assertEqual(server.radio_artist(raw), expected)
        self.assertEqual(server.normalize_artist("Blof"), server.normalize_artist("BLØF"))

    def test_artist_accents_only_for_unique_exact_song(self):
        track = {"artist": "Beyoncé", "title": "Halo", "_artist": "beyonce", "_title": "halo"}
        with patch.object(server, "tracks", [track]):
            self.assertEqual(server.repair_metadata("Beyonce", "Halo"), ("Beyoncé", "Halo"))
            self.assertEqual(server.repair_metadata("Beyonce", "Unknown"), ("Beyonce", "Unknown"))
        with patch.object(server, "tracks", [track, track]):
            self.assertEqual(server.repair_metadata("Beyonce", "Halo"), ("Beyonce", "Halo"))

    def test_extended_next_tracks_preserves_legacy_five(self):
        positions = {i: dict(position=i, artist="Example", title=str(i)) for i in range(1, 101)}
        with patch.object(server, "positions", positions), patch.object(server, "find_track", return_value=(positions[100], 100, "exact")), patch.object(server, "history_for", return_value={}):
            result = server.ranking_data("Example", "100", test=True)
            self.assertEqual([t["position"] for t in result["next_tracks"]], list(range(99, 94, -1)))
            self.assertEqual([t["position"] for t in result["next_tracks_extended"]], list(range(99, 49, -1)))
        with patch.object(server, "positions", positions), patch.object(server, "find_track", return_value=(positions[2], 100, "exact")), patch.object(server, "history_for", return_value={}):
            self.assertEqual(len(server.ranking_data("Example", "2", test=True)["next_tracks_extended"]), 1)

    def test_extended_next_tracks_include_movement_without_full_history(self):
        positions = {i: dict(position=i, artist="Example", title=str(i)) for i in range(1, 101)}
        def history(track):
            return dict(history=[{"year": 2025, "position": track["position"] + 3}],
                        previous_position=track["position"] + 3, position_change=3,
                        new_since_previous=False)
        with patch.object(server, "positions", positions), patch.object(server, "find_track", return_value=(positions[100], 100, "exact")), patch.object(server, "history_for", side_effect=history):
            rows = server.ranking_data("Example", "100", test=True)["next_tracks_extended"]
            self.assertEqual(len(rows), 50)
            self.assertTrue(all(row["position_change"] == 3 for row in rows))
            self.assertTrue(all("history" in row for row in rows[:5]))
            self.assertTrue(all("history" not in row for row in rows[5:]))

    def test_preceding_rankings_only_for_current_live_edition(self):
        rows = {p: dict(position=p, artist="Example", title=str(p)) for p in range(1,2001)}
        with patch.object(server, "positions", rows), patch.object(server, "list_year", server.YEAR), patch.object(server, "phase", return_value="live"), patch.object(server, "find_track", return_value=(rows[1856],100,"exact")), patch.object(server, "history_for", return_value={"previous_position":1900, "history":[]}):
            live = server.ranking_data("Example", "1856")
            self.assertEqual([r["position"] for r in live["preceding_rankings"]], list(range(1857,1907)))
            self.assertNotIn("history", live["preceding_rankings"][0])
            self.assertEqual(server.ranking_data("Example","1856",test=True)["preceding_rankings"],[])
            with patch.object(server,"phase",return_value="countdown"):
                self.assertEqual(server.ranking_data("Example","1856")["preceding_rankings"],[])

    def test_taylor_version_credit_unique_title_match(self):
        def row(title, rank):
            return dict(artist="Taylor Swift", title=title, position=rank,
                        _artist=server.normalize_artist("Taylor Swift"), _title=server.normalize(title))
        version = row("Blank Space (Taylor's Version)",1859)
        with patch.object(server, "tracks", [version]):
            self.assertEqual(server.find_track("Taylor Swift","Blank Space"), (version,100.0,"title_variant"))
            self.assertEqual(server.find_track("Taylor Swift","Blank Space (Taylor’s Version)")[0],version)
            self.assertIsNone(server.find_track("Taylor Swift","Blank Space (Live)")[0])
            self.assertIsNone(server.find_track("Other","Blank Space")[0])
        original = row("Blank Space",2000)
        with patch.object(server,"tracks",[version,original]):
            self.assertEqual(server.find_track("Taylor Swift","Blank Space")[0],original)
        with patch.object(server,"tracks",[version,row("Blank Space [Taylor's Version]",1900)]):
            self.assertEqual(server.find_track("Taylor Swift","Blank Space"),(None,None,"ambiguous"))

    def test_prince_track_alias_live_ranking(self):
        def row(artist, title, rank):
            return dict(artist=artist, title=title, position=rank,
                        _artist=server.normalize_artist(artist),
                        _title=server.normalize(title))
        official = row("Prince & The Revolution", "I Would Die 4 U", 1848)
        following = row("Example", "Next song", 1847)
        with patch.object(server, "tracks", [official, following]), \
                patch.object(server, "positions", {1848: official, 1847: following}), \
                patch.object(server, "list_year", server.YEAR), \
                patch.object(server, "phase", return_value="live"), \
                patch.object(server, "history_for", return_value={}):
            for artist, title in (
                ("Prince", "I Would Die For You"),
                ("Prince", "I Would Die 4 U"),
                ("Prince and The Revolution", "I Would Die For You"),
            ):
                with self.subTest(artist=artist, title=title):
                    self.assertEqual(server.find_track(artist, title), (official, 100.0, "track_alias"))
                    result = server.ranking_data(artist, title)
                    self.assertEqual(result["position"], 1848)
                    self.assertEqual(result["next_tracks"][0]["position"], 1847)
                    self.assertTrue(result["ranking_active"])
            self.assertIsNone(server.find_track("Prince Tribute", "I Would Die For You")[0])
            self.assertIsNone(server.find_track("Prince", "I Would Die For You (Live)")[0])
            self.assertIsNone(server.find_track("Prince", "Purple Rain")[0])
        alternate = row("Prince", "I Would Die For You", 1900)
        with patch.object(server, "tracks", [alternate]):
            self.assertEqual(server.find_track(official["artist"], official["title"]),
                             (alternate, 100.0, "track_alias"))
        with patch.object(server, "tracks", [official, alternate]):
            self.assertEqual(server.find_track("Prince", "I Would Die For You"),
                             (alternate, 100.0, "exact"))
            self.assertEqual(server.find_track("Prince", "I Would Die 4 U"),
                             (None, None, "ambiguous"))
        with patch.object(server, "tracks", [row("Prince", "I Would Die For You (Live)", 100)]):
            self.assertEqual(server.find_track("Prince", "I Would Die For You"), (None, None, None))

    def test_recording_year_variant(self):
        def row(title, rank=439):
            return dict(artist="André Hazes", title=title, position=rank,
                        _artist=server.normalize_artist("André Hazes"), _title=server.normalize(title))
        track = row("Zij Gelooft In Mij (2000)")
        with patch.object(server, "tracks", [track]), patch.object(server, "artist_spellings", {}):
            self.assertEqual(server.find_track("Andre Hazes", "Zij gelooft in mij"), (track, 100, "year_variant"))
            self.assertEqual(server.repair_metadata("Andre Hazes", "Zij gelooft in mij"), ("André Hazes", "Zij gelooft in mij"))
            self.assertIsNone(server.find_track("Andre Hazes", "Zij gelooft in mij (1981)")[0])
            self.assertIsNone(server.find_track("Andre Hazes Jr.", "Zij gelooft in mij")[0])
        with patch.object(server, "tracks", [track, row("Zij Gelooft In Mij (1981)", 500)]):
            self.assertEqual(server.find_track("Andre Hazes", "Zij gelooft in mij"), (None, None, "ambiguous"))
            self.assertEqual(server.find_track("Andre Hazes", "Zij gelooft in mij (2000)")[0], track)
        self.assertEqual(server.title_year_variant("1999"), ("1999", None))
        self.assertEqual(server.title_year_variant("Song (Live)"), ("songlive", None))

    def test_bente_blof_collaboration_spelling(self):
        for raw, expected in (("Bente & Blof", "Bente & BLØF"),
                              ("BENTE & BLØF", "Bente & BLØF"),
                              ("Blof & Bente", "BLØF & Bente")):
            self.assertEqual(server.repair_metadata(raw, "Example"), (expected, "Example"))
            self.assertEqual(server.normalize_artist(raw), server.normalize_artist(expected))
        self.assertNotEqual(server.normalize_artist("BLØF"), server.normalize_artist("Bente & BLØF"))
        self.assertEqual(server.display_artist("Blof Tribute"), "Blof Tribute")

    def test_collaboration_spelling_is_general(self):
        editions = {2026: [
            {"artist": "Fleetwood Mac"}, {"artist": "Édith Piaf"},
            {"artist": "Example Band"}, {"artist": "Example band"},
            {"artist": "Simon & Garfunkel"},
        ]}
        with patch.object(server, "artist_spellings", server.build_artist_spellings(editions)):
            examples = (
                ("Blof & Ac/dc", "BLØF & AC/DC"),
                ("Abba feat. motorhead", "ABBA feat. Motörhead"),
                ("fleetwood mac ft. blof", "Fleetwood Mac ft. BLØF"),
                ("éDITH pIAF & abba", "Édith Piaf & ABBA"),
                ("SIMON & GARFUNKEL", "Simon & Garfunkel"),
                ("EXAMPLE BAND & blof", "EXAMPLE BAND & BLØF"),
                ("Abba Tribute & blof", "Abba Tribute & BLØF"),
                ("AC/DC", "AC/DC"),
            )
            for raw, expected in examples:
                with self.subTest(raw=raw):
                    self.assertEqual(server.radio_artist(raw), expected)
                    self.assertEqual(server.normalize_artist(raw), server.normalize_artist(expected))
            self.assertNotEqual(server.normalize_artist("ABBA & BLØF"), server.normalize_artist("BLØF"))
            self.assertNotEqual(server.normalize_artist("ABBA & BLØF"), server.normalize_artist("BLØF & ABBA"))
            self.assertNotEqual(server.normalize_artist("ABBA Tribute"), server.normalize_artist("ABBA"))

    def test_inverted_artist_articles_and_live_ranking(self):
        track = dict(artist="The Script", title="Breakeven", position=1955,
                     _artist=server.normalize_artist("The Script"), _title=server.normalize("Breakeven"))
        following = dict(artist="Example Artist", title="Next Song", position=1954)
        spellings = server.build_artist_spellings({2026: [track]})
        with patch.object(server, "tracks", [track]), patch.object(server, "positions", {1955: track, 1954: following}), \
                patch.object(server, "artist_spellings", spellings), patch.object(server, "list_year", server.YEAR), \
                patch.object(server, "phase", return_value="live"), patch.object(server, "history_for", return_value={}):
            self.assertEqual(server.repair_metadata("Script, The", "Breakeven"), ("The Script", "Breakeven"))
            self.assertEqual(server.find_track("Script, The", "Breakeven"), (track, 100.0, "exact"))
            result = server.ranking_data("Script, The", "Breakeven")
            self.assertTrue(result["matched"])
            self.assertEqual(result["position"], 1955)
            self.assertEqual(result["next_tracks"][0]["position"], 1954)
            self.assertIsNone(server.find_track("Script, The", "Different Song")[0])
            self.assertIsNone(server.find_track("Script", "Breakeven")[0])
        with patch.object(server, "tracks", [track, {**track, "position": 100}]):
            self.assertEqual(server.find_track("Script, The", "Breakeven"), (None, None, "ambiguous"))

    def test_inverted_artist_articles_preserve_other_credits(self):
        for raw, expected in (
            ("Script, The", "The Script"),
            ("BEATLES, THE", "The Beatles"),
            ("Dijk, De", "De Dijk"),
            ("Goede Doel, Het", "Het Goede Doel"),
            ("Script,  the & BLØF", "The Script & BLØF"),
            ("BLØF feat. Script, The", "BLØF feat. The Script"),
        ):
            with self.subTest(raw=raw):
                self.assertEqual(server.normalize_artist(raw), server.normalize_artist(expected))
        for raw in ("Crosby, Stills & Nash", "Smith, John", "The The", "Script The", "Script, The Tribute"):
            self.assertEqual(server.unsort_artist(raw), raw)
        self.assertNotEqual(server.normalize_artist("Script, The"), server.normalize_artist("Script"))
        self.assertNotEqual(server.normalize_artist("Smith, John"), server.normalize_artist("John Smith"))
        self.assertNotEqual(server.normalize_artist("Script, The & BLØF"), server.normalize_artist("BLØF & The Script"))

    def test_inverted_artist_article_official_artwork(self):
        playlist = [{"artist": "Script, The", "title": "Breakeven", "image": "https://i.scdn.co/image/example"}]
        with patch.object(server, "playlist_snapshot", return_value=(playlist, None)):
            self.assertEqual(server.npo_cover("The Script", "Breakeven"), playlist[0]["image"])
            self.assertIsNone(server.npo_cover("The Script", "Different Song"))
