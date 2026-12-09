<div align="center">

[Nederlands](README.md) | **English**

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000 community icon">

# Top 2000 for Home Assistant

**The list of lists, directly in your Home Assistant.**

![Integration](https://img.shields.io/badge/integratie-1.8.0--beta.2-06434b)
![App](https://img.shields.io/badge/app-1.8.0--beta.2-e50914)
[![Release](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=release&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automated checks](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)
[![Privacy checks](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)

[Installation](#installation) · [Features](#features) · [Screenshots](#screenshots) · [FAQ](#faq)

</div>

> This is an independent Dutch-language community project with English documentation. The app and integration, including 17 additional entities, have been tested on an existing Home Assistant OS installation. Live processing of the 2026 ranking still needs testing during the broadcast.

## Overview

Follow NPO Radio 2 and the Top 2000 from one Control Center on your phone, tablet or computer. Install the app and integration, import the official ranking yourself and open the sidebar panel.

## New in v1.8.0-beta.2

- Expand a ranking search result for a historical chart, best and worst known rankings, and largest rise and fall. Missing, unranked and ambiguous editions are distinguished.

## New in v1.8.0-beta.1

**Top 2000 Insights:** expand the section in the Control Center and choose an imported edition. View the ten most listed artists, release decades, and biggest rank rises and falls compared with the immediately preceding edition. Unknown release years are counted separately. Update both the integration and beta server app.

## New in v1.7.0

App and integration now use matching version numbers. Server management updates without a full page reload and preserves expanded sections and scroll position.

Optional Home button: open **Settings → Devices & services → Top 2000 → Configure**, enter a local dashboard path (e.g. `/dashboard-tablet/home`) and save. Leave the field empty to hide the button. My voting list remains collapsed on opening; if its sensor is missing, the section now shows troubleshooting guidance. Check that the app and integration use the same server.

The integration version matches the GitHub release. The Control Center and JavaScript cache automatically use the manifest version.

Seven optional automation blueprints, including AWTRIX via MQTT. Open **Settings → Automations & scenes → Blueprints → Import blueprint**, paste a link below, then create an automation from the blueprint.

- [AWTRIX display](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix.yaml)
- [AWTRIX voting alert](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix_vote.yaml)
- [Voting list notification](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_notification.yaml)
- [Ranking import](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_ranking_notification.yaml)
- [Milestone](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_milestone.yaml)
- [Broadcast start](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_start.yaml)
- [Favorite playing](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_actions.yaml)

AWTRIX requires MQTT in Home Assistant and a clock running AWTRIX 3 or AWTRIX NG. Select the firmware in both AWTRIX blueprints (AWTRIX 3 remains the default; select AWTRIX NG for TC002). Re-import the updated blueprints and reload automations. Enter the clock's MQTT prefix without a trailing slash and an installed icon (default `nporadio2`). Select Now Playing, Countdown, Test and Test mode from the same integration; suffixed entities are supported. The display refreshes every 30 seconds and disappears after the broadcast, on invalid live data, or at most 90 seconds after updates stop. Test mode shows a TEST label during countdown. On AWTRIX NG (TC002), the display blueprint uses two rows: TOP2000 with rank in a small static top row (6 pixels), artist – title in a larger bottom row (10 pixels, scrolls when needed). The larger NG font is configurable; the countdown uses a narrow font for readability. With an icon, the heading is shortened to TOP#rank. The countdown displays days, hours and minutes (e.g. 17D 22U 07M), rounding remaining seconds up to the next whole minute. Both rows use uppercase text. The icon is off by default but can be enabled. AWTRIX 3 retains a single row. Global clock brightness is intentionally unchanged. Disable competing custom Top 2000 clock automations to avoid duplicates. Voting alerts can filter the list name; capitalization, straight or curly apostrophes and extra whitespace are ignored. Test alerts are disabled by default. Enable them in the notification or AWTRIX voting alert blueprint to use the Control Center test button; select the same list and distance. The favorite-playing action blueprint only responds to real broadcasts. Milestone actions may retrigger if the same live rank is lost and restored. Start actions only respond to countdown → live. 
- The display reacts immediately to sensor and attribute changes, with a fallback refresh every 30 seconds.

## New in v1.6.0

- Import historical editions (2020–current) in the app. Compare with the previous year and view the best known position with edition year and history. Older editions do not change the active list. Editions before 2020 are not loaded; imports also support Excel files using the NR. column (such as 2020). Missing years are not treated as absence. History requires app 0.5.0.

- Festive Control Center themes: Christmas on 25–26 December, New Year's Eve on 31 December and Happy New Year with fireworks and confetti on 1 January (Amsterdam time). In integration options, disable themes or animations separately, or preview any theme. Return preview to `auto` afterwards. 

## New in v1.5.1

- Clear result ranges and page numbers in ranking search; navigation only for multiple pages.

## App 0.4.1

- Fix version display: the management page and health API now use the app manifest version.

## New in v1.5.0

- Personal voting-list statistics and the new **Mijn Top 2000** (My Top 2000) card.
- Search the loaded ranking by artist, title or position in the Control Center or **Ranglijst zoeken** (Search ranking) card (50 results per page).
- Approximate playing times for the current edition, distributed evenly across the broadcast period before the event and recalculated from the recognised live position during it. Not official broadcast times; no estimates for historical rankings or missing live data.
- Device manufacturer: Quevinsta. Existing entity IDs are preserved.
- App 0.4.0, integration 0.10.0. Update both components and back up first. Search and typing were tested on an existing installation; the live 2026 broadcast still needs testing.

## New in v1.4.2

- Extended automatic server detection and clear Dutch and English configuration instructions.

## New in app 0.3.1

- Last contact on the management page is shown as a readable Dutch date and time, without microseconds or timezone codes.

## New in v1.4.1

- My voting list is collapsed by default in the Control Center. Click its title to expand it.

## New in v1.4.0 – My voting list

Open the Top 2000 app web interface, name your list and paste the personal NPO link. Manual entry is also supported (Artist | Title per line). Up to 35 tracks per list and ten lists per installation. The URL is not stored. Voting lists are shared with anyone with access to the local API and Home Assistant entities; avoid personal names if undesirable. Keep the API port internal.

The My voting list card displays matches against the official ranking of the same year. No exact match means the track has not been automatically linked, not necessarily that it is absent. Notifications are events independent of an open dashboard. Create a Home Assistant automation with event type `top2000_stemlijst` and event data `distance: 1` (or 3, 5, 0 for now live). Choose your own notification action. Each list, edition, ranking and distance combination is notified at most once per integration installation. Notifications follow ranking order, not a guaranteed broadcast timetable. Test mode does not generate real notifications. Administrators can send explicit test events from the voting list card by selecting a list and distance. `test: true` distinguishes test events from real events (`test: false`). Omit the test filter to receive both or filter on `test: false` for real events only. Test events do not affect deduplication.

### Example: Home Assistant push notification

Create an automation in the YAML editor and replace `notify.example_phone` with your own notification entity. This example notifies you when a voted track is next and also receives test notifications.

```yaml
alias: Top 2000 - My voting list
description: Notify when a voted track is next
triggers:
  - trigger: event
    event_type: top2000_stemlijst
    event_data:
      distance: 1
conditions: []
actions:
  - action: notify.send_message
    target:
      entity_id: notify.example_phone
    data:
      title: "Top 2000 – your song is coming up!"
      message: >-
        {{ trigger.event.data.artist }} – {{ trigger.event.data.title }}
        (position {{ trigger.event.data.position | default('unknown', true) }})
        from {{ trigger.event.data.list_name }}.
mode: queued
```

Add `test: false` under `event_data` to receive real notifications only.

See the [voting lists and notifications guide](documentatie/stemlijsten.en.md) for installation, testing and automation examples.

## New in v1.3.3

- Browser Mod: automatically unmute after starting the radio if the player is muted or requires interaction.
- Enable sound button in both radio cards if local browser interaction remains necessary.
- Android testing by the community is pending; integration 0.8.8, app 0.2.8.

## New in app 0.2.8

- Redesigned management page in the Control Center's red and petrol style, with the Top 2000 logo, radio and ranking status.
- Existing import functionality and security retained.

## New in v1.3.2

- Optional Control Center access for regular signed-in users; administrators only by default.
- The test mode button remains visible only to administrators; radio controls follow existing Home Assistant permissions.
- Integration 0.8.7; app 0.2.7 unchanged.

## Previously added in v1.3.1

- Control Center sidebar visibility is optional through integration settings.
- Standalone cards, sensors and automations remain available.
- Integration 0.8.7; app 0.2.7 unchanged.

## Previously added in v1.3.0

- Eight standalone dashboard cards for custom layouts.
- Automatic entity selection, including IDs with suffixes such as `_2`.
- Top 2000 styling or your own Home Assistant theme; larger artwork with ranking badge.
- Visual card editor and optional speaker selection.
- Integration 0.8.3; app 0.2.7 unchanged.

See the [dashboard card guide](documentatie/dashboardkaarten.en.md) for all cards and settings.

## Previously added in v1.2.0

- Optional live NPO Radio 2 controls in the Control Center: play, stop and volume using available Home Assistant media players.
- Choose visible speakers; preferences are stored per browser.
- Stream recognition for Sonos and Music Assistant; confirmation before stopping unrecognised media.
- Integration 0.7.4; app 0.2.7 unchanged. Radio controls tested on one installation.

## Previously added in v1.1.1

Test mode is automatically disabled during the live broadcast. The test button disappears and enabling test mode through Home Assistant is blocked. Automated simulation tests passed; the actual live transition has not yet been tested.

## Previously added in v1.1.0

The integration adds 11 sensors, 4 binary sensors and 2 image entities under the Top 2000 device. Existing entities and unique IDs are preserved. Entity IDs can differ per installation. Ranking checks also use the local health API; no additional NPO requests are needed.

| Type | Entities |
| --- | --- |
| Sensors | Artist, title, DJ, programme, next DJ, position, list year, progress |
| Diagnostics | Last contact, match confidence, API error |
| Binary sensors | Connected, live, ranking match, ranking ready |
| Images | Album artwork, programme |

**Why does an entity ID end in `_2`?** Home Assistant prevents duplicate IDs when, for example, old REST sensors still exist. The built-in Control Center uses the actual IDs. Adapt any custom YAML to your installation's IDs.

## Previously added in v1.0.1

- Improved presenter name processing, including multiple presenters.
- The Control Center shows the programme name when a DJ name is missing, without duplicating the programme name.
- Existing sensors and attributes remain available.
- App 0.2.7 and integration 0.5.12.

See the [release notes](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v1.0.1) for details.

## Features

- Current artist, title and album artwork from NPO Radio 2.
- Optional live audio through Home Assistant media players.
- Historical rankings and current positions during the Top 2000.
- Next five positions and ranking progress.
- Radio programme, presenter, broadcast times and programme progress.
- Countdown to 25 December at 00:00.
- Test mode to preview the Control Center.
- Automatically created sensors and a standalone sidebar Control Center.
- Official XLS and XLSX ranking import through the management page.

## Screenshots

The Control Center adapts automatically to screen width. The screenshots below show version 0.5.9.

### Desktop

**Control Center**

![Control Center on desktop](documentatie/screenshots/desktop-control-center.png)

**Test mode**

![Control Center in test mode](documentatie/screenshots/desktop-testmodus.png)

**Ranking import management page**

![Management page with imported ranking](documentatie/screenshots/desktop-beheer.png)

### Mobile

Mobile view on an iPhone:

<div align="center">
<table>
<tr>
<th>Control Center</th>
<th>Next positions</th>
<th>Server monitoring</th>
</tr>
<tr>
<td><img src="documentatie/screenshots/control-center-mobiel.png" width="240" alt="Countdown, current music and radio programme"></td>
<td><img src="documentatie/screenshots/control-center-noteringen.png" width="240" alt="Next five historical positions"></td>
<td><img src="documentatie/screenshots/control-center-monitoring.png" width="240" alt="Ranking progress and server monitoring"></td>
</tr>
</table>
</div>

Screenshots were taken before the live 2026 Top 2000, using the historical 2025 ranking. Some interface labels remain Dutch.

## Installation

You need Home Assistant OS with Apps and Marketplace. No manual YAML, Docker commands, MQTT or button-card required. Use a current Home Assistant version supporting these features. The app supports amd64 and aarch64.

### 1. Install the Top 2000 app

[![Add repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Or open Settings → Apps → app store → repositories and add:

```
https://github.com/Quevinsta/home-assistant-top2000
```

Install Top 2000, start the app and open its web interface. Check the edition year in the app configuration.

### 2. Import the ranking

Download the original Excel file from [NPO Radio 2](https://www.nporadio2.nl/top2000). On the management page, select the correct edition year, choose the file and click **Ranglijst importeren** (Import ranking). Check that 2,000 / 2,000 tracks are loaded. The previous edition can be used until the new one is available.

### 3. Install the integration

[![Add to Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Click to open the repository directly in your Home Assistant. Confirm adding it if prompted and select Install. You can also add the repository manually:

Open Marketplace and add this GitHub repository as a custom integration repository. Install Top 2000 and restart Home Assistant if prompted. Open the integration and add it. The app from this repository is normally detected automatically.

### Manual server setup

The integration tries to detect the local app automatically. Start the app first and wait until it is running. If prompted for a server address:

1. Use `http://9ab1dc9c-top2000:5060` for a typical internal installation.
2. For another repository or development branch, use the actual hostname from the installed app information, prefixed with `http://` and followed by `:5060`.
3. For an existing external server, use the full local URL including its port, e.g. `http://192.168.1.100:5060` (example).
4. If connection fails, check that the app runs and the address is reachable from Home Assistant. The Ingress web interface is not the API address.

Leave the host port disabled for the internal app. The API has no authentication; do not expose port 5060 to the internet.

### 4. Open the Control Center

Open **Top 2000 Control Center** in the sidebar (available to administrators). Since v1.3.2 administrators can allow regular users through integration options. By default, the panel remains administrators-only. It uses automatically created entities even when their IDs differ. Existing dashboards are not overwritten. Try test mode to preview the ranking display.

### Hide the Control Center from the sidebar (v1.3.1)

Open **Settings → Devices & services → Top 2000 → Configure** and disable **Show Control Center in sidebar**. Standalone cards, sensors and automations remain available. The option is enabled by default and can be restored at any time. Since v1.3.2 you can also enable **Show Control Center to regular users**. Control Center test mode controls remain administrators-only; radio controls follow normal Home Assistant permissions.

### 5. Create your own dashboard (optional)

Open Edit dashboard → Add card and search for **Top 2000**. Choose one of the eleven cards. Entities are prefilled where possible. See the [dashboard card guide](documentatie/dashboardkaarten.en.md).

### Using live radio

Enable Live radio in the Control Center, choose an available speaker and press **Luisteren** (Listen). Use **Speakers instellen** (Configure speakers) to hide duplicate or unwanted entities. **Stop** stops the selected player (or pauses it when stopping is unsupported); unrecognised media requires confirmation. Volume controls appear only when supported by the player. The player streams directly; the integration does not provide video or an audio proxy.

## Supported installations

| Installation | Support |
| --- | --- |
| Home Assistant OS (amd64/aarch64) | Recommended; app and integration tested in practice |
| Other installations | Not tested separately |

Two optional YAML dashboards are in `home-assistant/`. The built-in Control Center requires no YAML.

## Updating

Back up first. Update the beta app to 1.8.0-beta.2 through Apps and select v1.8.0-beta.2 in Marketplace. Do not remove the existing installation or entities. These remain separate components, with matching release versions. Restart Home Assistant after an integration update. Back up your configuration and ranking before major updates.

## FAQ

**Why is no ranking displayed?** Outside the live Top 2000, a historical position appears only when the track is in the loaded ranking.

**Are the next five tracks a radio prediction?** No. Outside the live broadcast, these are subsequent positions in the historical ranking.

**Why do I see Radio programme instead of an artist?** The stream does not continuously provide music metadata.

**Why do I see the programme name instead of the current DJ?** NPO programming does not always contain a presenter name. Since v1.0.1 the built-in Control Center shows the programme name instead; the DJ attribute remains empty.

**Why is the next DJ unknown?** The available programme information does not always include the next broadcast.

**Can I use the 2025 list?** Yes, until the 2026 edition is available. Select the correct edition year during import.

**The server is unreachable. What now?** Check that the app is running and review the app and integration logs.

## Privacy and security

The API on port 5060 has no authentication. The host port is disabled by default for new app installations. Do not expose it directly to the internet. The app retrieves public radio and programme information; album artwork is searched via iTunes. Images, including the official logo, may be loaded directly from external servers in the browser. The ranking is stored locally. Optional radio controls use Home Assistant media player actions and store speaker choices locally in the browser. Do not share personal configuration or sensitive logs in GitHub issues. Automated secret and historical filename checks passed. Manual review of images and other personal information is not yet complete.

See [privacy information](documentatie/privacy.en.md) and the [troubleshooting guide](documentatie/probleemoplossing.en.md).

## Independent project

This project is not affiliated with or endorsed by NPO, NPO Radio 2 or Home Assistant. Brands, images and ranking data remain the property of their respective rights holders. The official ranking and official logo are not distributed as files.

Questions or problems? Use [GitHub Issues](https://github.com/Quevinsta/home-assistant-top2000/issues). See the [changelog](CHANGELOG.en.md).

## Documentation

- [Dashboard setup](documentatie/dashboard.en.md)
- [Dashboard cards](documentatie/dashboardkaarten.en.md)
- [Integration](documentatie/integratie.en.md)
- [Marketplace](documentatie/marketplace.en.md)
- [Voting lists and notifications](documentatie/stemlijsten.en.md)
- [Privacy and security](documentatie/privacy.en.md)
- [Troubleshooting](documentatie/probleemoplossing.en.md)
- [Development plan](documentatie/ontwikkelplan.en.md)
- [Test plan](documentatie/testplan.en.md)
- [Initial release notes](documentatie/release-v1.0.0.en.md)
- [App documentation](top2000/DOCS.en.md)

## Permanent beta app

Add `https://github.com/Quevinsta/home-assistant-top2000#beta` in the app store. Install **Top 2000 (Beta)** separately. Beta data lives in `/share/top2000_beta`; stable data lives in `/share/top2000`. Both can run simultaneously with host port publishing disabled by default. If external access is required, use distinct host ports. Connect the integration using the beta app's internal hostname and port 5060. The integration itself is installed once per Home Assistant; switch its server connection for testing. Import rankings and vote lists separately into beta; stable files remain unchanged. Future beta app updates use this permanent branch.

### Switch server without reinstalling
Use Settings → Devices & services → Top 2000 → Reconfigure. Select Stable, Beta or External/manual. Existing entity IDs and options are retained. The beta app uses its own data, so import lists separately.

### Download official rankings
Open the app, select the desired years and click **Importeer geselecteerde edities** (Import selected editions), or select **Importeer alle ontbrekende edities** to download missing historical Excel rankings (2020–2025) directly from NPO Radio 2. Existing editions are skipped. Under **Geïmporteerde ranglijsten beheren** (Manage imported rankings), historical editions can be removed after confirmation; the active edition is protected. Manual import remains available. Enable **Nieuwe officiële editie automatisch ophalen** (Automatically retrieve the new official edition) in the app to check the official publication at most every six hours. Checks stop after a successful import. The Home Assistant event `top2000_ranglijst_geimporteerd` contains `year` and `entry_id` (once per edition and integration).




