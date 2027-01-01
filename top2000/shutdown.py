"""Handle the Supervisor's stop request in the foreground container process."""
import signal


def _stop(signum, frame):
    # A requested stop is not a crash. Unwind the HTTP server's finally
    # blocks and return zero, rather than waiting for a forced SIGKILL.
    raise SystemExit(0)


def install_shutdown_handler():
    """Install only when starting the app, not when importing it for tests."""
    signal.signal(signal.SIGTERM, _stop)
