<div align="center">

[Nederlands](README.md) | **English**

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000 community icon">

# Top 2000 for Home Assistant

**The greatest chart, right inside your Home Assistant.**

**Beta: Top 2000 Discover.** Outside the broadcast, Discover automatically displays the track of the day, history, favorites and Insights. Select Automatic, Control Center or Discover in the view selector. Automatic mode returns to the familiar Control Center during the broadcast. Build a personal voting draft (up to 35 tracks per edition), play the music quiz and optionally listen via Music Assistant. The user-specific draft is local; no automatic NPO submission.

Optionally select an NL Radio station to see chart history for current songs. The track of the day is also available as a sensor and through the [AWTRIX Discover blueprint](blueprints/automation/quevinsta/top2000_awtrix_discover.yaml).

[![Stable release – app and integration](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=app%20%2B%20integration&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automated checks](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)
[![Privacy checks](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)
[![Release assets downloaded](https://img.shields.io/github/downloads/Quevinsta/home-assistant-top2000/total?label=Release%20assets%20downloaded&cacheSeconds=3600)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/download-stats.yml)

[Installation](#installation) · [Features](#features) · [Screenshots](#screenshots) · [Documentation](#documentation) · [Downloads](#download-statistics)

<a href="https://ko-fi.com/quevinsta"><img src="documentatie/ko-fi-support.png" width="420" alt="Support Quevinsta on Ko-fi"></a>

Enjoy the integration? [Support development with a coffee](https://ko-fi.com/quevinsta). The integration remains free.

</div>

Follow the Top 2000 live, explore historical rankings and never miss a favorite from your voting list. Includes a dedicated Control Center, standalone dashboard cards and Home Assistant automations.

<p align="center">
  <img src="documentatie/screenshots/top2000-in-de-woonkamer.webp" width="460" alt="Top 2000 Control Center in fullscreen on an iPad alongside the live television broadcast"><br>
  <em>Enjoying the Top 2000 at home: the live broadcast on TV and the Control Center on an iPad.</em>
</p>

## Features

- **Live:** current rank, album artwork, DJ, radio programme, countdown, upcoming and recently played tracks, and chart progress. Official NPO positions where available.
- **Control Center:** customize desktop, mobile and fullscreen layouts independently. Adjust tile order, size, track counts, spoiler-free mode and holiday themes. Optional next-track artwork, Music Facts and live statistics.
- **Companion:** personal schedule and progress for voting lists and favorites, with notifications and a calendar.
- **Insights:** ranking search, historical editions since 1999, artist statistics, risers, fallers, debuts and returns.
- **Daily schedule:** official NPO hourly windows when available; clearly marked estimates otherwise.
- **Home Assistant:** sixteen standalone dashboard cards, sensors, live radio via media players, AWTRIX 3/NG and automation blueprints.
- **Server management:** official ranking imports, monitoring, safe live simulation and privacy-conscious diagnostics.

## Installation

Recommended: **Home Assistant OS** (amd64 or aarch64), with Apps and Marketplace. No manual YAML required for basic installation.

### 1. Install the Top 2000 app

[![Add repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Install and start the app. The edition year follows the Dutch calendar by default. The official ranking is checked automatically in December; manual import remains available.

### 2. Install the integration

[![Add to Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Install the integration, restart Home Assistant and add **Top 2000** via Settings → Devices & services. The server app is normally discovered automatically.

### 3. Open the Control Center

Open **Top 2000 Control Center** in the sidebar and customize your dashboard via **Edit** (Bewerken). Access for regular users is optional in the integration configuration.

The [detailed user guide](documentatie/handleiding.en.md#installation) also covers manual installation, server setup and importing historical editions.

**Updating:** back up first, update the app and integration to matching versions and restart Home Assistant. Do not remove existing entities.

## Screenshots

![Top 2000 Control Center on desktop](documentatie/screenshots/desktop-control-center.png)

*Illustrative screenshot of an earlier version.* [More screenshots (desktop and mobile)](documentatie/handleiding.en.md#screenshots).

## Documentation

- [Detailed user guide](documentatie/handleiding.en.md)
- [Dashboard cards](documentatie/dashboardkaarten.en.md) · [Voting lists and notifications](documentatie/stemlijsten.en.md)
- [AWTRIX and automation blueprints](documentatie/handleiding.en.md#automation-blueprints) · [All blueprints](blueprints/automation/quevinsta)
- [Troubleshooting](documentatie/probleemoplossing.en.md) · [Privacy and security](documentatie/privacy.en.md)
- [Latest release](https://github.com/Quevinsta/home-assistant-top2000/releases/latest) · [Full changelog](CHANGELOG.en.md)

**Important:** the local API has no authentication. Keep the host port disabled and never expose port 5060 to the internet.

## About the project

Independent community project by Quevinsta, not affiliated with NPO, NPO Radio 2 or Home Assistant. The official chart and official logo are not distributed as files.

Thanks to **Erwin Groenhof** for the historical [Top 2000 Database](https://top2000database.wordpress.com/).

Questions, suggestions or problems? [Open a GitHub issue](https://github.com/Quevinsta/home-assistant-top2000/issues).

## Download statistics

The badge counts GitHub release-asset downloads, not unique or active installations. New HACS releases include `top2000.zip`; older releases without the ZIP cannot be measured. Updates and repeated downloads count. The separately installed Top 2000 server app is not included in the integration statistics. The [Download statistics workflow](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/download-stats.yml) records daily totals and per-version counts, distinguishes stable and prerelease versions, and shows 1-, 7- and 30-day changes when earlier snapshots are available. JSON snapshots are retained for 90 days. No tracking is added to Home Assistant.
