"""Guard the stable and beta Supervisor app identities against release merges."""
import json
from pathlib import Path
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]


class AppChannelTests(unittest.TestCase):
    def test_app_channel_identity_and_storage(self):
        manifest = json.loads((ROOT / "custom_components/top2000/manifest.json").read_text())
        config = yaml.safe_load((ROOT / "top2000/config.yaml").read_text())
        repository = yaml.safe_load((ROOT / "repository.yaml").read_text())
        start = (ROOT / "top2000/start.py").read_text()
        version = manifest["version"]
        beta = "-beta." in version
        self.assertEqual(config["version"], version)
        self.assertEqual(config["slug"], "top2000_beta" if beta else "top2000")
        self.assertEqual(config["name"], "Top 2000 (Beta)" if beta else "Top 2000")
        self.assertEqual(config["panel_title"], "Top 2000 App (Beta)" if beta else "Top 2000 App")
        self.assertEqual(repository["name"], "Top 2000 voor Home Assistant (Beta)" if beta else "Top 2000 voor Home Assistant")
        expected = "/share/top2000_beta" if beta else "/share/top2000"
        self.assertIn(f"map_data = Path('{expected}')", start)
