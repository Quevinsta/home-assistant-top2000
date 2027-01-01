"""Regression: Supervisor SIGTERM must exit successfully, even when idle."""
import os
from pathlib import Path
import select
import signal
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class ShutdownTests(unittest.TestCase):
    @unittest.skipUnless(os.name == "posix", "Supervisor app runs on Linux")
    def test_sigterm_exits_cleanly(self):
        # Exercise the real signal handler while a foreground server blocks in
        # its request loop. No remote services or real user data are accessed.
        code = """
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from top2000.shutdown import install_shutdown_handler
install_shutdown_handler()
with ThreadingHTTPServer(("127.0.0.1", 0), BaseHTTPRequestHandler) as server:
    print("ready", flush=True)
    server.serve_forever()
"""
        with subprocess.Popen([sys.executable, "-u", "-c", code], cwd=ROOT,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                              text=True) as process:
            try:
                self.assertTrue(select.select([process.stdout], [], [], 5)[0],
                                "Server did not start")
                self.assertEqual(process.stdout.readline().strip(), "ready")
                process.send_signal(signal.SIGTERM)
                self.assertEqual(process.wait(timeout=5), 0)
                self.assertEqual(process.stderr.read(), "")
            finally:
                if process.poll() is None:
                    process.kill()
                    process.wait(timeout=5)

    def test_handler_is_packaged_and_registered_before_app_start(self):
        app = (ROOT / "top2000/app.py").read_text()
        self.assertIn("from shutdown import install_shutdown_handler", app)
        self.assertLess(app.index("    install_shutdown_handler()"),
                        app.index("import requests"))
        self.assertIn("shutdown.py", (ROOT / "top2000/Dockerfile").read_text())
