"""Simulate ICY metadata and transport failures without opening an audio stream."""
from io import BytesIO
from itertools import count
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, Mock, patch

from top2000 import app as server


class StopMonitor(BaseException):
    """Stop the infinite worker without treating the stop as a network error."""


def response(*, eof=False):
    # The bytes before each metadata block are synthetic padding, not audio.
    title = b"StreamTitle='Example Artist - Example Song';"
    metadata = title.ljust(((len(title) + 15) // 16) * 16, b"\x00")
    first = b"\x00" + bytes([len(metadata) // 16]) + metadata
    data = BytesIO(first + b"\x00\x00" * 6)

    def read(length):
        value = data.read(length)
        if not value and not eof:
            raise StopMonitor
        return value

    result = MagicMock()
    result.__enter__.return_value = result
    result.headers = {"icy-metaint": "1"}
    result.raw.read.side_effect = read
    return result


class RadioMonitorTests(unittest.TestCase):
    def simulate(self, responses, active, stop_on_sleep=False):
        ticks = count(0, 100)
        sleep = Mock(side_effect=StopMonitor if stop_on_sleep else None)
        get = Mock(side_effect=responses)
        with patch.object(server, "radio", dict(server.radio)), \
                patch.object(server, "time", SimpleNamespace(monotonic=lambda: next(ticks), sleep=sleep)), \
                patch.object(server.requests, "get", get), \
                patch.object(server, "playlist_snapshot", return_value=([], None)), \
                patch.object(server, "active_track", return_value=active), \
                patch.object(server, "repair_metadata", side_effect=lambda a, t: (a, t)), \
                patch.object(server, "find_track", return_value=(None, None, None)), \
                patch.object(server, "prefetch_covers"), \
                patch("builtins.print") as log:
            with self.assertRaises(StopMonitor):
                server.radio_monitor()
            return dict(server.radio), get.call_count, sleep, [str(c.args[0]) for c in log.call_args_list]

    def test_sustained_playlist_disagreement_does_not_disconnect(self):
        state, connections, sleep, log = self.simulate(
            [response()], {"artist": "Different Artist", "title": "Different Song"}, True)
        self.assertTrue(state["connected"])
        self.assertTrue(state["playing_music"])
        self.assertEqual(state["title"], "Example Song")
        self.assertEqual(connections, 1)
        sleep.assert_not_called()
        self.assertEqual(sum("ICY en playlist wijken af" in line for line in log), 1)
        self.assertNotIn("[RADIO2] Fout:", log)

    def test_real_transport_failure_still_reconnects(self):
        state, connections, sleep, log = self.simulate([response(eof=True), response()], None)
        self.assertEqual(connections, 2)
        sleep.assert_called_once_with(5)
        self.assertIn("[RADIO2] Fout:", log)
        self.assertTrue(state["connected"])
        self.assertEqual(state["title"], "Example Song")
