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
        self.assertEqual(len(paths), 7)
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

    def test_awtrix_payload(self):
        doc = yaml.load((ROOT / "top2000_awtrix.yaml").read_text(), Loader=Loader)
        env = Environment(undefined=StrictUndefined)
        env.filters["to_json"] = json.dumps
        attrs = {"cd": {"phase": "countdown"}, "np": {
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
        def render():
            return template.render(np="np", cd="cd", ts="ts", sw="sw", icon="nporadio2",
                                   scroll=80, color=[209, 5, 5], movement=True, show_countdown=True)
        self.assertIn("17D 22U", json.loads(render())["text"])
        states["sw"] = "on"
        self.assertEqual(json.loads(render())["text"], 'TEST #42 Test - Song "quoted"')
        attrs["cd"]["phase"] = "live"
        self.assertEqual(json.loads(render())["color"], [60, 220, 125])
        self.assertEqual(json.loads(render())["lifetime"], 90)
        attrs["np"]["position_change"] = -2
        self.assertEqual(json.loads(render())["color"], [255, 90, 100])
        attrs["np"]["matched"] = False
        self.assertEqual(render(), "")
        attrs["cd"]["phase"] = "finished"
        self.assertEqual(render(), "")
        states["cd"] = "unavailable"
        self.assertEqual(render(), "")
