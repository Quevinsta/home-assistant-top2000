[Nederlands](testplan.md) | **English**

# Pre-publication checks

- Build and start the app on Home Assistant OS.
- Check Ingress and Excel import, including preservation of the existing ranking on errors.
- Install the integration through Marketplace and check automatic address detection.
- Check sensors, test mode and Control Center on desktop and mobile.
- Check automated GitHub tests.
- Review source files, images and Git history for private information.
- Test the live broadcast. A separate clean installation was deliberately skipped.

App 0.2.6 and integration 0.5.11 were tested in practice. Final privacy review and live testing remain outstanding (historical test record).

## v1.5.0-beta.1

- Check artist, title and position searches, empty results and pagination.
- Check estimated times before and during the broadcast, historical rankings and offline radio.
- Check per-list progress, non-admin permissions and preservation of existing entities.
