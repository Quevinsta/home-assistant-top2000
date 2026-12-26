"""Companion planning never treats scheduled or simulated tracks as observed."""
from datetime import datetime
import importlib
from pathlib import Path
import sys
import types
import unittest

package = types.ModuleType("companion_test_package")
package.__path__ = [str(Path(__file__).resolve().parents[1] / "custom_components/top2000")]
sys.modules[package.__name__] = package
companion = importlib.import_module(package.__name__ + ".companion")
summary = companion.companion_summary
advance = importlib.import_module(package.__name__ + ".recent").advance


def track(rank, artist="Example", title="Song", date="2026-12-25", hour=1):
    return {"position": rank, "artist": artist, "title": title, "airtime_source": "official",
            "broadcast_start": f"{date}T{hour:02}:00:00+01:00",
            "broadcast_end": f"{date}T{hour+1:02}:00:00+01:00", "estimated_time": None}


def live(rank, mode="live"):
    return dict(year=2026, list_year=2026, phase="live", mode=mode, position=rank,
                artist="Example", title="Song", connected=True, matched=True,
                ranking_active=True, playing_music=True)


class CompanionTests(unittest.TestCase):
    def setUp(self):
        self.rows = [track(2000), track(1999, title="Second"), track(1998, title="Third"),
                     track(1800, artist="Other", date="2026-12-26")]
        self.schedule = dict(year=2026, phase="countdown", as_of="2026-12-18T19:00:00+01:00",
                             ready=True, tracks=self.rows)
        self.votes = dict(year=2026, ready=True, lists=[
            dict(id="v", label="First", tracks=[dict(position=2000), dict(position=1998),
                                               dict(position=None), dict(position=1999, ambiguous=True)]),
            dict(id="other", label="Other", tracks=[dict(position=1800)])])
        self.favorites = [dict(id="f", label="Favorites", items=[dict(artist="Example", title="")]),
                          dict(id="f2", label="Other", items=[dict(artist="Other", title="Song")])]

    def get(self, history=None, actual=None, **options):
        return summary(self.schedule, self.votes, self.favorites, history or {}, actual or {}, **options)

    def test_countdown_uses_first_broadcast_day_and_deduplicates(self):
        result = self.get()
        self.assertEqual(result["day"], "2026-12-25")
        self.assertEqual(result["day_count"], 3)
        self.assertEqual([x["position"] for x in result["upcoming"]], [2000,1999,1998,1800])
        self.assertTrue(result["upcoming"][0]["voted"] and result["upcoming"][0]["favorite"])
        self.assertEqual(result["progress"], dict(total=4, matched=2, observed=0, played=0))

    def test_selection(self):
        result = self.get(vote_id="other", favorite_id="f2")
        self.assertEqual(result["selected_vote"], "other")
        self.assertEqual(result["selected_favorite"], "f2")
        self.assertEqual(result["upcoming_count"], 1)
        self.assertEqual(result["day_count"], 0)

    def test_live_counts_only_completed_observations(self):
        self.schedule.update(phase="live", as_of="2026-12-25T01:10:00+01:00")
        history = advance(advance({}, live(2000)), live(1999))
        history = advance(history, live(1998, mode="test"))
        result = self.get(history, live(1999))
        self.assertEqual(result["progress"]["observed"], 1)
        self.assertEqual(result["progress"]["played"], 1)
        self.assertEqual([x["position"] for x in result["upcoming"]], [1998,1800])
        self.assertFalse(result["schedule_only"])

    def test_offline_elapsed_windows_not_observations(self):
        self.schedule.update(phase="live", as_of="2026-12-25T02:10:00+01:00")
        result = self.get(advance({}, live(2000)))
        self.assertTrue(result["schedule_only"])
        self.assertEqual(result["day_count"], 0)
        self.assertEqual(result["progress"]["observed"], 0)
        self.assertEqual(result["progress"]["played"], 0)
        self.assertEqual([x["position"] for x in result["upcoming"]], [1800])

    def test_missed_vote_is_counted_from_confirmed_ranking_after_restart(self):
        self.schedule.update(phase="live", as_of="2026-12-25T03:16:00+01:00",
                             tracks=[track(1963, hour=2), track(1329, date="2026-12-27", hour=4)])
        self.votes["lists"][0]["tracks"] = [dict(position=1963), dict(position=1329), dict(position=1963)]
        history = advance({}, live(1954))
        result = self.get(history, live(1954))
        self.assertEqual(result["progress"], dict(total=3, matched=2, observed=0, played=1))
        self.assertEqual(result["vote_upcoming_count"], 1)
        self.assertEqual(self.get(history)["progress"]["played"], 1)
        self.assertEqual(self.get(history, live(1965))["progress"]["played"], 1)

    def test_current_vote_counts_only_after_confirmed_completion(self):
        self.schedule.update(phase="live", as_of="2026-12-25T01:10:00+01:00")
        current = live(2000)
        history = advance({}, current)
        self.assertEqual(self.get(history, current)["progress"]["played"], 0)
        unknown = {**current, "playing_music": False, "metadata_status": "unknown"}
        self.assertEqual(self.get(advance(history, unknown), unknown)["progress"]["played"], 0)
        program = {**unknown, "metadata_status": "program"}
        history = advance(history, program)
        self.assertEqual(self.get(history, program)["progress"]["played"], 1)
        self.assertEqual(self.get(history)["progress"]["played"], 1)

    def test_played_progress_ignores_test_historical_and_unverified_positions(self):
        self.schedule.update(phase="live", as_of="2026-12-25T03:16:00+01:00")
        for actual in (live(1997, mode="test"), {**live(1997), "list_year": 2025},
                       {**live(1997), "connected": False},
                       {**live(1997), "metadata_status": "transition"}):
            self.assertEqual(self.get(actual=actual)["progress"]["played"], 0)
        self.assertEqual(self.get(actual=live(1998))["progress"]["played"], 1)
        self.schedule["phase"] = "countdown"
        self.assertEqual(self.get(advance({}, live(1997)), live(1997))["progress"]["played"], 0)

    def test_finished_progress_uses_confirmed_cursor_not_clock(self):
        self.schedule.update(phase="finished", as_of="2027-01-01T00:01:00+01:00")
        self.assertEqual(self.get(advance({}, live(1998)))["progress"]["played"], 1)
        self.assertEqual(self.get()["progress"]["played"], 0)

    def test_offline_no_time_does_not_claim_zero(self):
        self.schedule.update(phase="live", as_of="2026-12-25T01:10:00+01:00")
        self.rows[0].update(broadcast_start=None, broadcast_end=None, airtime_source=None)
        result = self.get()
        self.assertTrue(result["planning_unavailable"])
        self.assertIsNone(result["day_count"])

    def test_finished_and_restricted_votes(self):
        self.schedule.update(phase="finished", as_of="2027-01-01T00:01:00+01:00")
        self.votes = None
        result = self.get()
        self.assertEqual(result["upcoming"], [])
        self.assertFalse(result["vote_available"])
        self.assertIsNone(result["progress"])
        self.assertEqual(result["vote_lists"], [])

    def test_upcoming_limit_and_progress(self):
        self.schedule["tracks"] = [track(rank) for rank in range(2000, 1980, -1)]
        result = self.get()
        self.assertEqual(len(result["upcoming"]), 11)
        self.assertEqual(result["upcoming_count"], 20)
        self.assertEqual(result["vote_upcoming_count"], 2)

    def test_personal_day_filters_before_pagination(self):
        self.schedule["tracks"] = [track(rank, artist="Other", title="Song") for rank in range(2000, 1900, -1)]
        self.schedule["tracks"].append(track(1800, artist="Other", date="2026-12-26"))
        result = companion.personal_day(self.schedule, self.votes, self.favorites, {}, {}, "favorites", 0, 50)
        self.assertEqual(result["total"], 100)
        self.assertEqual(result["tracks"][0]["position"], 1950)
        self.assertEqual(len(result["tracks"]), 50)
        votes = companion.personal_day(self.schedule, self.votes, self.favorites, {}, {}, "votes", 0)
        self.assertEqual([t["position"] for t in votes["tracks"]], [2000,1998])
        self.assertTrue(all(t["favorite"] for t in votes["tracks"]))
        denied = companion.personal_day(self.schedule, None, self.favorites, {}, {}, "votes", 0)
        self.assertFalse(denied["votes_ready"])
        self.assertEqual(denied["tracks"], [])

    def test_live_personal_badges_ignore_unverified_metadata(self):
        current = live(2000)
        current["next_tracks_extended"] = [track(1994), track(1998), track(1999)]
        result = companion.personal_status(self.votes, self.favorites, current)
        self.assertTrue(result["voted"] and result["favorite"])
        self.assertEqual(result["next_favorite"]["distance"], 1)
        self.assertFalse(companion.personal_status(None, self.favorites, current)["voted"])
        for update in (dict(mode="test"), dict(connected=False), dict(matched=False),
                       dict(playing_music=False), dict(metadata_status="transition"), dict(list_year=2025)):
            self.assertIsNone(companion.personal_status(self.votes, self.favorites, {**current, **update}))

    def test_wait_for_edition(self):
        self.schedule.update(ready=False, tracks=[])
        self.assertIsNone(self.get()["day_count"])
        self.assertEqual(self.get()["upcoming"], [])

class CompanionApiTests(unittest.TestCase):
    def test_schedule_validation_and_artwork(self):
        api = importlib.import_module(package.__name__ + ".api")
        data = {"year": 2026, "phase": "countdown", "as_of": "2026-12-18T19:00:00+01:00",
                "ready": True, "tracks": [track(rank) for rank in range(1, 2001)]}
        self.assertEqual(api.valideer("companion-schedule", data), data)
        with self.assertRaises(ValueError):
            api.valideer("companion-schedule", {**data, "tracks": [data["tracks"][0]] * 2000})
        with self.assertRaises(ValueError):
            api.valideer("companion-schedule", {**data, "as_of": "2026-12-18T19:00:00"})
        for url in ("http://is1-ssl.mzstatic.com/image.jpg", "https://example.com/image.jpg"):
            with self.assertRaises(ValueError):
                api.valideer("companion-artwork", {"year":2026,"position":1,"cover_url":url})
        self.assertEqual(api.valideer("companion-artwork", {"year":2026,"position":1,"cover_url":None})["position"], 1)


class CompanionPermissionTests(unittest.IsolatedAsyncioTestCase):
    async def test_permission_checks(self):
        import ast
        import asyncio
        from unittest.mock import AsyncMock, Mock
        target = Path(package.__path__[0]) / "__init__.py"
        tree = ast.parse(target.read_text())
        fn = next(node for node in tree.body if isinstance(node, ast.AsyncFunctionDef) and node.name == "websocket_companion")
        fn.decorator_list = []
        reg = Mock()
        nowplaying = types.SimpleNamespace(platform="top2000", unique_id="entry_nowplaying", config_entry_id="entry")
        votes = types.SimpleNamespace(platform="top2000", unique_id="entry_votes", entity_id="sensor.votes")
        reg.async_get.return_value = nowplaying
        registry = types.SimpleNamespace(async_get=lambda hass: reg, async_entries_for_config_entry=lambda reg, entry: [votes])
        data = {"year":2026,"phase":"countdown","as_of":"2026-12-18T19:00:00+01:00","ready":False,"tracks":[]}
        api = AsyncMock(return_value=data)
        scope = {"entity_registry":registry,"DOMAIN":"top2000","POLICY_READ":"read",
                 "async_get_clientsession":lambda hass: None,"lees_api":api,
                 "companion_summary":summary,"personal_day":companion.personal_day,"personal_status":companion.personal_status,
                 "ClientError":OSError,"asyncio":asyncio}
        exec(compile(ast.Module(body=[fn],type_ignores=[]),str(target),"exec"),scope)
        hass = types.SimpleNamespace(config_entries=types.SimpleNamespace(async_get_entry=lambda _:types.SimpleNamespace(data={"url":"http://example.test"})),
            data={"top2000":{"entry":types.SimpleNamespace(data={"votes":{"year":2026,"ready":True,"lists":[{"id":"private","label":"Private","tracks":[]}]}})}})
        conn = Mock()
        conn.user.permissions.check_entity.return_value = False
        msg = {"entity_id":"sensor.nowplaying","id":1}
        await scope["websocket_companion"](hass,conn,msg)
        conn.send_error.assert_called_once()
        api.assert_not_awaited()
        conn.reset_mock()
        conn.user.permissions.check_entity.side_effect = lambda entity, policy: entity == "sensor.nowplaying"
        await scope["websocket_companion"](hass,conn,msg)
        self.assertEqual(conn.send_result.call_args.args[1]["vote_lists"],[])
        self.assertFalse(conn.send_result.call_args.args[1]["vote_available"])

        hass.data["top2000"]["entry"].data["nowplaying"] = live(2000)
        hass.data["top2000"]["entry"].data["votes"]["lists"][0]["tracks"] = [{"position":2000}]
        api.reset_mock()
        await scope["websocket_companion"](hass,conn,{**msg,"status_only":True})
        self.assertFalse(conn.send_result.call_args.args[1]["voted"])
        api.assert_not_awaited()
        await scope["websocket_companion"](hass,conn,{**msg,"planning_filter":"votes","day":0})
        self.assertFalse(conn.send_result.call_args.args[1]["votes_ready"])
        self.assertEqual(conn.send_result.call_args.args[1]["tracks"],[])
        conn.user.permissions.check_entity.side_effect = None
        conn.user.permissions.check_entity.return_value = True
        await scope["websocket_companion"](hass,conn,{**msg,"status_only":True})
        self.assertTrue(conn.send_result.call_args.args[1]["voted"])
