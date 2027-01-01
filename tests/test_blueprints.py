"""Validate blueprint inputs and render representative AWTRIX payloads."""
import json
import pathlib
import unittest
import yaml
from jinja2 import Environment, StrictUndefined

ROOT = pathlib.Path(__file__).resolve().parents[1] / "blueprints/automation/quevinsta"

class Loader(yaml.SafeLoader):
    pass

Loader.add_constructor("!input", lambda loader, node: ("input", loader.construct_scalar(node)))

class BlueprintsTest(unittest.TestCase):
    def test_inputs_and_templates(self):
        paths = list(ROOT.glob("*.yaml"))
        self.assertEqual(len(paths), 9)
        env = Environment()
        env.filters["to_json"] = json.dumps
        for path in paths:
            doc = yaml.load(path.read_text(), Loader=Loader)
            self.assertEqual(doc["blueprint"]["domain"], "automation")
            def walk(value):
                if isinstance(value, tuple):
                    self.assertIn(value[1], doc["blueprint"]["input"])
                elif isinstance(value, dict):
                    for child in value.values():
                        walk(child)
                elif isinstance(value, list):
                    for child in value:
                        walk(child)
                elif isinstance(value, str) and ("{{" in value or "{%" in value):
                    env.parse(value)
            walk(doc)

    def test_discover_awtrix_payload_and_live_guard(self):
        doc = yaml.load((ROOT / "top2000_awtrix_discover.yaml").read_text(), Loader=Loader)
        env = Environment(undefined=StrictUndefined)
        env.filters["to_json"] = json.dumps
        attrs = {"daily": {"position": 1989, "artist": "Artist", "title": 'Song "quoted"'}, "cd": {"phase": "countdown"}}
        states = {"daily": "Artist - Song", "cd": "Countdown", "sw": "off"}
        env.globals.update(state_attr=lambda entity, key: attrs[entity].get(key),
                           has_value=lambda entity: states[entity] not in ("unknown", "unavailable"),
                           is_state=lambda entity, state: states[entity] == state)
        args = dict(daily="daily", cd="cd", sw="sw", prefix="awtrix", color=[255, 255, 255], background=[1, 2, 3])
        action = doc["actions"][0]["data"]
        condition = env.from_string(doc["conditions"][0]["value_template"])
        self.assertEqual(condition.render(**args), "True")
        for firmware in ("awtrix3", "ng_tc001", "ng"):
            payload = json.loads(env.from_string(action["payload"]).render(firmware=firmware, **args))
            topic = env.from_string(action["topic"]).render(firmware=firmware, **args)
            self.assertTrue(topic.endswith("/quevinsta_top2000_discover"))
            self.assertEqual(payload.get("lifetime", payload.get("lifetimeMs", 0) // 1000), 90)
            if firmware == "ng":
                self.assertEqual(payload["layout"]["regions"][0]["text"], "DAG #1989")
                self.assertEqual(payload["layout"]["backgroundColor"], "#010203")
            else:
                self.assertIn('SONG "QUOTED"', payload["text"])
        attrs["cd"]["phase"] = "live"
        self.assertEqual(condition.render(**args), "False")
        attrs["cd"]["phase"] = "countdown"
        states["sw"] = "on"
        self.assertEqual(condition.render(**args), "False")

    def test_awtrix_refresh_triggers(self):
        doc = yaml.load((ROOT / "top2000_awtrix.yaml").read_text(), Loader=Loader)
        triggers = doc["triggers"]
        self.assertIn({"trigger": "homeassistant", "event": "start"}, triggers)
        self.assertIn({"trigger": "time_pattern", "seconds": "/30"}, triggers)
        for entity in ("countdown", "nowplaying", "test_sensor", "test_switch"):
            # No from/to restriction: attribute-only changes must also trigger.
            self.assertIn({"trigger": "state", "entity_id": ("input", entity)}, triggers)

    def test_awtrix_payload(self):
        doc = yaml.load((ROOT / "top2000_awtrix.yaml").read_text(), Loader=Loader)
        env = Environment(undefined=StrictUndefined)
        env.filters["to_json"] = json.dumps
        attrs = {"cd": {"phase": "countdown", "minutes": 7}, "np": {
            "position": 1, "artist": 'Queen', "title": 'Bohemian Rhapsody',
            "position_change": 2, "ranking_active": True, "connected": True,
            "playing_music": True, "matched": True}, "ts": {
            "position": 42, "artist": 'Test', "title": 'Song "quoted"'}}
        states = {"cd": "17D 22U", "np": "playing", "ts": "test", "sw": "off"}
        env.globals.update(state_attr=lambda entity, key: attrs[entity].get(key),
                           states=lambda entity: states[entity],
                           has_value=lambda entity: states[entity] not in ("unknown", "unavailable"),
                           is_state=lambda entity, state: states[entity] == state)
        template = env.from_string(doc["actions"][1]["data"]["payload"])
        def render(firmware='awtrix3', show_icon=False, separate=False, track_color=None, movement=True, color=None, separate_rank=False, rank_color=None, separate_2000=False, color_2000=None, use_background=False, background_color=None, tc001_font="small"):
            return template.render(firmware=firmware, show_icon=show_icon, np="np", cd="cd", ts="ts", sw="sw", icon="nporadio2",
                                   track_font="matrix-chunky8x", tc001_font=tc001_font, scroll=80, color=color if color is not None else [209, 5, 5],
                                   separate_track_color=separate, track_color=track_color if track_color is not None else [255, 255, 255],
                                   separate_2000_color=separate_2000, color_2000=color_2000 if color_2000 is not None else [255, 255, 255],
                                   separate_rank_color=separate_rank, rank_color=rank_color if rank_color is not None else [255, 255, 255],
                                   use_background_color=use_background, background_color=background_color if background_color is not None else [0, 0, 0],
                                   movement=movement, show_countdown=True)
        self.assertIn("17D 22U 07M", json.loads(render())["text"])
        ng_small = json.loads(render("ng_tc001"))
        self.assertEqual(ng_small, {"text": "TOP2000 17D 22U 07M",
            "textColor": "#D10505", "textCase": "upper", "font": "small",
            "scroll": {"mode": "wrap", "speed": 80, "whenFits": "static"},
            "lifetimeMs": 90000, "lifetimeExpiry": "remove"})
        self.assertNotIn("layout", ng_small)
        self.assertNotIn("icon", ng_small)
        supported_fonts = ["small", "large", "matrix-light6", "matrix-chunky8x6"]
        self.assertEqual(doc["blueprint"]["input"]["tc001_font"]["selector"]["select"]["options"], supported_fonts)
        self.assertEqual(doc["blueprint"]["input"]["tc001_font"]["default"], "small")
        for font in supported_fonts:
            self.assertEqual(json.loads(render("ng_tc001", tc001_font=font))["font"], font)
            self.assertEqual(json.loads(render("ng_tc001", tc001_font=font, separate_2000=True))["font"], font)
            self.assertEqual(json.loads(render("ng", tc001_font=font)), json.loads(render("ng")))
            self.assertEqual(json.loads(render("awtrix3", tc001_font=font)), json.loads(render("awtrix3")))
        self.assertEqual(json.loads(render("ng_tc001", tc001_font="matrix-chunky8x"))["font"], "small")

        ng_small_options = json.loads(render("ng_tc001", show_icon=True, use_background=True, background_color=[3, 25, 255]))
        self.assertEqual(ng_small_options["icon"], "nporadio2")
        self.assertEqual(ng_small_options["backgroundColor"], "#0319FF")
        self.assertEqual(ng_small_options["draw"], [["rectFill", 0, 0, 32, 8, "#0319FF"]])
        self.assertIs(ng_small_options["textInFront"], True)
        for key in ("draw", "textInFront", "backgroundColor"):
            self.assertNotIn(key, ng_small)
        def assert_tc001_background(**kwargs):
            original = json.loads(render("ng_tc001", **kwargs))
            self.assertEqual(json.loads(render("ng_tc001", background_color=[3, 25, 255], **kwargs)), original)
            for rgb, expected in (([3, 25, 255], "#0319FF"), ([0, 0, 0], "#000000"), ([255, 0, 16], "#FF0010")):
                changed = json.loads(render("ng_tc001", use_background=True, background_color=rgb, **kwargs))
                self.assertEqual(changed.pop("backgroundColor"), expected)
                self.assertEqual(changed.pop("draw"), [["rectFill", 0, 0, 32, 8, expected]])
                self.assertIs(changed.pop("textInFront"), True)
                self.assertEqual(changed, original)
        assert_tc001_background()
        assert_tc001_background(show_icon=True, separate_2000=True, separate=True)

        self.assertFalse(doc["blueprint"]["input"]["use_background_color"]["default"])
        self.assertEqual(doc["blueprint"]["input"]["background_color"]["default"], [0, 0, 0])
        def assert_backgrounds(**kwargs):
            for firmware in ("awtrix3", "ng"):
                original = json.loads(render(firmware, **kwargs))
                self.assertEqual(json.loads(render(firmware, background_color=[3, 25, 255], **kwargs)), original)
                changed = json.loads(render(firmware, use_background=True, background_color=[3, 25, 255], **kwargs))
                old_layer = original["layout"] if firmware == "ng" else original
                new_layer = changed["layout"] if firmware == "ng" else changed
                key = "backgroundColor" if firmware == "ng" else "background"
                self.assertNotIn(key, old_layer)
                self.assertEqual(new_layer.pop(key), "#0319FF" if firmware == "ng" else [3, 25, 255])
                self.assertEqual(changed, original)
                black = json.loads(render(firmware, use_background=True, **kwargs))
                self.assertEqual((black["layout"] if firmware == "ng" else black)[key], "#000000" if firmware == "ng" else [0, 0, 0])
        assert_backgrounds()
        assert_backgrounds(show_icon=True, separate_2000=True)
        self.assertEqual(json.loads(render("ng"))["lifetimeMs"], 90000)
        regions = json.loads(render("ng"))["layout"]["regions"]
        self.assertEqual(len(regions), 2)
        self.assertEqual(regions[0]["text"], "TOP2000")
        self.assertEqual(regions[1]["text"], "17D 22U 07M")
        self.assertEqual(regions[1]["font"], "large")
        self.assertFalse(doc["blueprint"]["input"]["separate_2000_color"]["default"])
        self.assertEqual(doc["blueprint"]["input"]["color_2000"]["default"], [255, 255, 255])
        self.assertFalse(doc["blueprint"]["input"]["separate_rank_color"]["default"])
        self.assertEqual(doc["blueprint"]["input"]["rank_color"]["default"], [255, 255, 255])
        self.assertEqual(json.loads(render("ng", separate_rank=True))["layout"]["regions"], regions)
        self.assertFalse(doc["blueprint"]["input"]["separate_track_color"]["default"])
        self.assertEqual(doc["blueprint"]["input"]["track_color"]["default"], [255, 255, 255])
        self.assertEqual([r["color"] for r in regions], [[209, 5, 5], [209, 5, 5]])
        colors = lambda **kw: [r["color"] for r in json.loads(render("ng", **kw))["layout"]["regions"] if r["id"] != "logo"]
        self.assertEqual(colors(separate=True, color=[1, 2, 3], track_color=[4, 5, 6]), [[1, 2, 3], [4, 5, 6]])
        self.assertEqual(colors(separate=True, show_icon=True), [[209, 5, 5], [255, 255, 255]])
        self.assertLessEqual(sum(2 if c == " " else 4 for c in "TOP2000 #2000"), 52)
        attrs["cd"]["minutes"] = 6
        self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], "17D 22U 06M")
        attrs["cd"]["minutes"] = 0
        self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], "17D 22U 00M")
        attrs["cd"].pop("minutes")
        self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], "17D 22U")
        attrs["cd"]["minutes"] = 59
        self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], "17D 22U 59M")
        for days, hours, minutes, seconds, expected in [
            (16, 23, 52, 47, "16D 23U 53M"),
            (16, 23, 59, 1, "17D 0U 00M"),
            (0, 12, 59, 59, "0D 13U 00M"),
            (0, 0, 0, 1, "0D 0U 01M"),
            (0, 0, 0, 0, "0D 0U 00M"),
            (16, 23, 52, 0, "16D 23U 52M"),
        ]:
            attrs["cd"].update(days=days, hours=hours, minutes=minutes, seconds=seconds)
            self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], expected)
            self.assertEqual(json.loads(render())["text"], "TOP 2000 " + expected)
        self.assertEqual(regions[0]["scroll"], "static")
        self.assertEqual(regions[1]["scroll"]["speed"], 80)
        self.assertTrue(all(region["textCase"] == "upper" for region in regions))
        self.assertEqual(regions[0]["box"], [0, 0, 52, 6])
        self.assertEqual(regions[1]["box"], [0, 6, 52, 10])
        self.assertFalse(doc["blueprint"]["input"]["show_icon"]["default"])
        self.assertEqual(json.loads(render())["icon"], "")
        self.assertEqual(json.loads(render(show_icon=True))["icon"], "nporadio2")
        regions = json.loads(render("ng", True))["layout"]["regions"]
        self.assertEqual(regions[0]["box"], [16, 0, 36, 6])
        self.assertEqual(regions[2]["icon"], "nporadio2")
        self.assertEqual(regions[2]["box"], [0, 0, 16, 16])
        states["sw"] = "on"
        self.assertEqual(json.loads(render())["text"], 'TEST #42 TEST - SONG "QUOTED"')
        regions = json.loads(render("ng"))["layout"]["regions"]
        self.assertEqual(regions[0]["text"], "TOP2000 #42")
        self.assertEqual(regions[0]["font"], "small")
        self.assertEqual(regions[1]["font"], "matrix-chunky8x")
        self.assertEqual(json.loads(render("ng", True))["layout"]["regions"][0]["text"], "TOP#42")
        self.assertEqual(regions[1]["text"], 'TEST TEST - SONG "QUOTED"')
        self.assertEqual(colors(separate=True), [[209, 5, 5], [255, 255, 255]])
        self.assertEqual(colors(separate_rank=True, rank_color=[10, 20, 30]), [[209, 5, 5], [10, 20, 30], [209, 5, 5]])
        self.assertEqual(json.loads(render("ng", separate_rank=True))["layout"]["regions"][1]["text"], "#42")
        attrs["cd"]["phase"] = "live"
        self.assertEqual(json.loads(render())["color"], [60, 220, 125])
        small_live = json.loads(render("ng_tc001", separate_rank=True, separate_2000=True, separate=True,
            rank_color=[10, 20, 30], color_2000=[7, 8, 9], track_color=[4, 5, 6], movement=False))
        self.assertEqual([x["text"] for x in small_live["text"]], ["TOP", "2000", " #1", " QUEEN - BOHEMIAN RHAPSODY"])
        self.assertEqual([x["color"] for x in small_live["text"]], ["#D10505", "#070809", "#0A141E", "#040506"])
        self.assertNotIn("layout", small_live)
        self.assertEqual(json.loads(render("ng_tc001", movement=False))["text"], "TOP2000 #1 QUEEN - BOHEMIAN RHAPSODY")
        # TC001 movement must never replace a user-selected TOP, year or track color.
        for change, expected_movement in ((2, "#3CDC7D"), (-2, "#FF5A64"), (0, None), (None, None)):
            attrs["np"]["position_change"] = change
            for movement in (False, True):
                for split_rank in (False, True):
                    for split_year in (False, True):
                        for split_track in (False, True):
                            with self.subTest(change=change, movement=movement, rank=split_rank, year=split_year, track=split_track):
                                result = json.loads(render("ng_tc001", color=[1, 2, 3],
                                    separate_rank=split_rank, rank_color=[10, 20, 30],
                                    separate_2000=split_year, color_2000=[7, 8, 9],
                                    separate=split_track, track_color=[4, 5, 6], movement=movement))
                                self.assertEqual(result["textColor"], "#010203")
                                rank_hex = expected_movement if movement and expected_movement else "#0A141E" if split_rank else "#010203"
                                if split_rank or split_year or split_track or (movement and expected_movement):
                                    self.assertEqual([x["color"] for x in result["text"]], [
                                        "#010203", "#070809" if split_year else "#010203",
                                        rank_hex, "#040506" if split_track else "#010203"])
                                    self.assertEqual("".join(x["text"] for x in result["text"]), "TOP2000 #1 QUEEN - BOHEMIAN RHAPSODY")
                                else:
                                    self.assertEqual(result["text"], "TOP2000 #1 QUEEN - BOHEMIAN RHAPSODY")
        attrs["np"]["position_change"] = 2

        self.assertEqual(colors(), [[60, 220, 125], [60, 220, 125]])
        self.assertEqual(colors(separate=True), [[60, 220, 125], [255, 255, 255]])
        self.assertEqual(colors(separate=True, movement=False), [[209, 5, 5], [255, 255, 255]])
        self.assertEqual(json.loads(render(separate=True, track_color=[4, 5, 6]))["color"], [60, 220, 125])
        self.assertEqual(json.loads(render())["lifetime"], 90)
        self.assertEqual(colors(separate_rank=True), [[209, 5, 5], [60, 220, 125], [209, 5, 5]])
        self.assertEqual(colors(separate_rank=True, separate=True), [[209, 5, 5], [60, 220, 125], [255, 255, 255]])
        self.assertEqual(json.loads(render(separate_rank=True, rank_color=[10, 20, 30])), json.loads(render()))
        for rank in (1, 9, 10, 99, 100, 999, 1000, 1989, 2000):
            attrs["np"]["position"] = rank
            for with_icon in (False, True):
                with self.subTest(rank=rank, icon=with_icon):
                    regions = json.loads(render("ng", show_icon=with_icon, separate=True,
                        track_color=[4, 5, 6], separate_rank=True, rank_color=[10, 20, 30],
                        color=[1, 2, 3], movement=False))["layout"]["regions"]
                    heading, rank_region, track = regions[:3]
                    self.assertEqual(heading["text"], "TOP" if with_icon else "TOP2000")
                    self.assertEqual(rank_region["text"], f"#{rank}")
                    self.assertEqual([r["color"] for r in regions[:3]], [[1, 2, 3], [10, 20, 30], [4, 5, 6]])
                    self.assertEqual([heading["align"], rank_region["align"]], ["end", "start"])
                    x = 16 if with_icon else 0
                    self.assertGreaterEqual(heading["box"][0], x)
                    self.assertGreaterEqual(heading["box"][2], len(heading["text"]) * 4)
                    self.assertGreaterEqual(rank_region["box"][2], len(rank_region["text"]) * 4)
                    self.assertLessEqual(heading["box"][0] + heading["box"][2], rank_region["box"][0])
                    self.assertLessEqual(rank_region["box"][0] + rank_region["box"][2], 52)
                    self.assertEqual(track["box"], [x, 6, 52-x, 10])
                    if with_icon:
                        self.assertEqual(regions[3]["id"], "logo")
                        self.assertEqual(regions[3]["box"], [0, 0, 16, 16])
        for rank in (1, 10, 999, 1989, 2000):
            attrs["np"]["position"] = rank
            regions = json.loads(render("ng", separate_2000=True, color_2000=[7, 8, 9], separate_rank=True, rank_color=[10, 20, 30], separate=True, track_color=[4, 5, 6], movement=False))["layout"]["regions"]
            self.assertEqual([r["text"] for r in regions[:3]], ["TOP", "2000", f"#{rank}"])
            self.assertEqual([r["color"] for r in regions], [[209, 5, 5], [7, 8, 9], [10, 20, 30], [4, 5, 6]])
            for left, right in zip(regions[:2], regions[1:3]):
                self.assertLessEqual(left["box"][0]+left["box"][2], right["box"][0])
            self.assertLessEqual(regions[2]["box"][0]+regions[2]["box"][2], 52)
            compact = json.loads(render("ng", show_icon=True, separate_2000=True, separate_rank=True))["layout"]["regions"]
            self.assertEqual([r["id"] for r in compact], ["heading", "rank", "track", "logo"])
            self.assertEqual(json.loads(render(separate_2000=True)), json.loads(render()))
        assert_tc001_background(separate_2000=True, separate_rank=True, separate=True)
        assert_backgrounds(separate_2000=True, separate_rank=True, separate=True)
        assert_backgrounds(show_icon=True, separate_2000=True, separate_rank=True)
        attrs["np"]["position"] = 1
        attrs["np"]["position_change"] = 0
        self.assertEqual(colors(separate_2000=True), [[209, 5, 5], [255, 255, 255], [209, 5, 5], [209, 5, 5]])
        self.assertEqual(colors(separate_rank=True, rank_color=[10, 20, 30]), [[209, 5, 5], [10, 20, 30], [209, 5, 5]])
        attrs["np"]["position_change"] = -2
        self.assertEqual(colors(separate_rank=True), [[209, 5, 5], [255, 90, 100], [209, 5, 5]])
        self.assertEqual(json.loads(render())["color"], [255, 90, 100])
        regions = json.loads(render("ng"))["layout"]["regions"]
        self.assertEqual(regions[0]["text"], "TOP2000 #1")
        self.assertEqual(regions[1]["text"], "QUEEN - BOHEMIAN RHAPSODY")
        self.assertEqual(regions[0]["color"], [255, 90, 100])
        self.assertEqual(colors(), [[255, 90, 100], [255, 90, 100]])
        self.assertEqual(colors(separate=True), [[255, 90, 100], [255, 255, 255]])
        attrs["np"].update(position=2, artist="New artist", title="New song")
        regions = json.loads(render("ng"))["layout"]["regions"]
        self.assertEqual(regions[0]["text"], "TOP2000 #2")
        self.assertEqual(regions[1]["text"], "NEW ARTIST - NEW SONG")
        attrs["np"]["matched"] = False
        self.assertEqual(json.loads(render())["text"], "TOP 2000 NEW ARTIST - NEW SONG")
        for status, label in (("program", "RADIOPROGRAMMA"), ("news", "NOS JOURNAAL"),
                              ("advertisement", "RECLAME"), ("unknown", "NUMMERINFORMATIE ONBEKEND")):
            attrs["np"].update(playing_music=False, artist=None, title=None, position=None, metadata_status=status)
            self.assertEqual(json.loads(render())["text"], "TOP 2000 " + label)
            self.assertEqual(json.loads(render("ng_tc001"))["text"], "TOP2000 " + label)
            regions = json.loads(render("ng", True))["layout"]["regions"]
            self.assertEqual(regions[0]["text"], "TOP2000")
            self.assertEqual(regions[1]["text"], label)
            self.assertEqual(json.loads(render("ng", True, separate_rank=True))["layout"]["regions"], regions)
            self.assertEqual(colors(separate=True), [[209, 5, 5], [255, 255, 255]])
            split = json.loads(render("ng", True, separate_2000=True))["layout"]["regions"]
            self.assertEqual([r["id"] for r in split], ["heading", "year", "track", "logo"])
            self.assertEqual([r["text"] for r in split[:3]], ["TOP", "2000", label])
            assert_backgrounds(show_icon=True, separate_2000=True)
        attrs["np"].update(metadata_status="unknown", playlist_state="program", playlist_delayed=False)
        self.assertEqual(json.loads(render())["text"], "TOP 2000 RADIOPROGRAMMA")
        attrs["np"].update(playlist_state="outage", playlist_delayed=True)
        self.assertEqual(json.loads(render())["text"], "TOP 2000 NUMMERINFORMATIE ONBEKEND")
        attrs["np"]["connected"] = False
        self.assertEqual(json.loads(render("ng"))["layout"]["regions"][1]["text"], "GEEN VERBINDING")
        self.assertEqual(colors(separate=True), [[209, 5, 5], [255, 255, 255]])
        attrs["cd"]["phase"] = "finished"
        self.assertEqual(render(), "")
        self.assertEqual(render("ng"), "")
        self.assertEqual(render("ng_tc001"), "")
        states["cd"] = "unavailable"
        self.assertEqual(render(), "")
        self.assertEqual(render("ng"), "")
        self.assertEqual(render("ng_tc001"), "")

    def test_firmware_topics_and_vote_payload(self):
        env = Environment(undefined=StrictUndefined)
        env.filters["to_json"] = json.dumps
        for filename, suffixes in [
            ("top2000_awtrix.yaml", ("custom/quevinsta_top2000", "cmd/apps/pushed/quevinsta_top2000")),
            ("top2000_awtrix_vote.yaml", ("notify", "cmd/notify")),
        ]:
            doc = yaml.load((ROOT / filename).read_text(), Loader=Loader)
            self.assertEqual(doc["blueprint"]["input"]["firmware"]["default"], "awtrix3")
            self.assertEqual([option["value"] for option in doc["blueprint"]["input"]["firmware"]["selector"]["select"]["options"]], ["awtrix3", "ng_tc001", "ng"])
            data = doc["actions"][-1]["data"]
            for firmware, suffix in zip(("awtrix3", "ng", "ng_tc001"), (*suffixes, suffixes[1])):
                self.assertEqual(env.from_string(data["topic"]).render(prefix="clock/", firmware=firmware), "clock/" + suffix)
                if filename.endswith("_vote.yaml"):
                    result = json.loads(env.from_string(data["payload"]).render(
                        firmware=firmware, icon="nporadio2", trigger={"event": {"data": {
                            "test": False, "position": 5, "artist": "Queen", "title": "Song"}}}))
                    self.assertEqual(result["text"], "#5 Queen - Song")
                    self.assertEqual(result["durationMs" if firmware in ("ng", "ng_tc001") else "duration"], 12000 if firmware in ("ng", "ng_tc001") else 12)


    def test_vote_list_name_normalization(self):
        env = Environment(undefined=StrictUndefined)
        for filename in ("top2000_vote_notification.yaml", "top2000_awtrix_vote.yaml", "top2000_vote_actions.yaml"):
            doc = yaml.load((ROOT / filename).read_text(), Loader=Loader)
            template = env.from_string(doc["conditions"][0]["value_template"])
            def matches(name, incoming, test=False, distance=1, allow_test=True):
                return template.render(list_name=name, prefix="clock", distance="1",
                    allow_test=allow_test, trigger={"event": {"data": {
                    "list_name": incoming, "distance": distance, "test": test}}}) == "True"
            for name in ("Alex's List", " ALEX’S   LIST ", "alex‘s list", "", "   "):
                self.assertTrue(matches(name, "Alex’s List"), (filename, name))
            self.assertFalse(matches("Other list", "Alex’s List"))
            self.assertFalse(matches("Alex's List", None))
            if filename != "top2000_vote_actions.yaml":
                self.assertFalse(matches("", "Alex’s List", test=True, allow_test=False))
                self.assertTrue(matches("Alex's List", "Alex’s List", test=True))
                self.assertFalse(matches("", "Alex’s List", distance=3))
            else:
                self.assertEqual(doc["triggers"][0]["event_data"], {"distance": 0, "test": False})
