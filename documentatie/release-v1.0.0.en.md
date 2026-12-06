[Nederlands](release-v1.0.0.md) | **English**

# Top 2000 for Home Assistant – V1.0.0

**Published on 4 December 2026.** See the [official release](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v1.0.0).

The list of lists, directly in your Home Assistant.

## Features

- Current artist, title and album artwork from NPO Radio 2.
- Historical rankings and current positions during the Top 2000.
- Next five positions and ranking progress.
- Radio programme, presenter and programme progress.
- Countdown and test mode.
- Sidebar Control Center for administrators, suitable for desktop and mobile.
- Excel import through the app, with validation and local backups.
- Automatic sensors, address detection and recovery after connection problems.

## Installation

Use Home Assistant OS. Install the Top 2000 app through the app store, import the official Excel ranking and install the integration through Marketplace. See the [installation guide](../README.en.md).

No manual YAML configuration required. The official ranking is not included.

## Security

The API is intended for local use only and has no authentication of its own. Do not expose the API port to the internet. See [privacy information](privacy.en.md).

## Publication checklist

- [x] App 0.2.6 and integration 0.5.11 tested in practice.
- [x] Automated API and Excel tests passed.
- [x] Automated Gitleaks and historical filename checks passed.
- [x] Six current repository screenshots visually checked; no visible private information. PNG chunks contain no EXIF or text metadata.
- [ ] Embedded colour profiles and historical images were not individually examined; image rights have not been established.
- Clean installation deliberately skipped; existing installation successfully tested.
- [ ] Official 2026 ranking imported and verified.
- [ ] Live ranking processing tested.
- [x] Project version 1.0.0, app 0.2.6 and integration 0.5.11 established.
- [x] GitHub release published.

This is an independent Dutch-language community project, not affiliated with NPO or Home Assistant.
