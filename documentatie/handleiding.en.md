**[Nederlands](handleiding.md)** | English

[← Project overview](../README.en.md)

# Top 2000 – detailed user guide

[Install](#installation) · [Update](#updating) · [Voting lists](#voting-lists-and-notifications) · [Blueprints](#automation-blueprints) · [Screenshots](#screenshots) · [FAQ](#faq) · [Privacy](#privacy-and-security)

## Installation

You need Home Assistant OS with Apps and Marketplace. No manual YAML, Docker commands, MQTT or button-card required for basic installation. AWTRIX requires MQTT. Use a current Home Assistant version supporting these features. The app supports amd64 and aarch64.

### 1. Install the Top 2000 app

[![Add repository](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Or open Settings → Apps → app store → repositories and add:

```
https://github.com/Quevinsta/home-assistant-top2000
```

Install Top 2000, start the app and open its web interface. Check the edition year in the app configuration.

### 2. Load the ranking

Open the app web interface. Select the desired editions and download them directly from NPO Radio 2, or manually upload the official XLS/XLSX file for the selected year. Verify 2,000 / 2,000 tracks. The previous edition remains usable until the new edition appears.

### Download official rankings
Open the app, select the desired years and click **Importeer geselecteerde edities** (Import selected editions), or select **Importeer alle ontbrekende officiële edities** to download missing historical Excel rankings (2020–2026) directly from NPO Radio 2. Existing editions are skipped. Under **Geïmporteerde ranglijsten beheren** (Manage imported rankings), historical editions can be removed after confirmation; the active edition is protected. Manual import remains available. Enable **Nieuwe officiële editie automatisch ophalen** (Automatically retrieve the new official edition) in the app to check the official publication automatically. Checks stop after a successful import. The Home Assistant event `top2000_ranglijst_geimporteerd` contains `year` and `entry_id` (once per edition and integration).

The official 2026 edition is available. Select edition year 2026 in the app and import the ranking if it is not already loaded. Auto-import accepts only a complete Excel ranking with 2,000 unique positions. Existing disabled settings are preserved. The announcement countdown disappears after a successful import; 2025 remains available as historical data.

Choose **Importeer historische database 1999–2025** to download missing years from [Top 2000 Database – Erwin Groenhof](https://top2000database.wordpress.com/). This unofficial archive never becomes the active ranking; official editions take priority. Expand tracks in now playing, upcoming tracks, Insights or search results.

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

Open **Top 2000 Control Center** in the sidebar (available to administrators). Administrators can allow regular users through integration options. By default, the panel remains administrators-only. It uses automatically created entities even when their IDs differ. Existing dashboards are not overwritten. Try test mode to preview the ranking display.

### Control Center in the sidebar

From v1.9.7, the server app (**Top 2000 App**) and Control Center have separate TOP 2000 icons labelled APP and CC. Both follow your Home Assistant theme. The app icon is experimental and requires the loaded integration; without the integration, the glyph may be missing, but the app remains available in **Settings → Apps → Top 2000 → Open web UI**. Turn off **Use custom Top 2000 sidebar icon** to use the standard Control Center dashboard icon and reload Home Assistant.

Open **Settings → Devices & services → Top 2000 → Configure** and disable **Show Control Center in sidebar**. Standalone cards, sensors and automations remain available. The option is enabled by default and can be restored at any time. You can also enable **Show Control Center to regular users**. Control Center test mode controls remain administrators-only; radio controls follow normal Home Assistant permissions.

### Personalize the Control Center

In the integration options, configure an optional Home button using a local dashboard path, for example `/dashboard-tablet/home`. Holiday themes and animations can be disabled independently; set the preview back to `auto` afterwards. Entity IDs may end in `_2` if Home Assistant already had an entity with the same name; use the actual IDs in custom YAML.

**Lyrics tile (optional):** in Edit dashboard → Now playing → Lyrics, select an existing Home Assistant sensor (for example one from your own Genius setup). It must provide state `on` and attributes `media_lyrics`, `media_artist` and `media_title`. Missing or mismatched content and interruptions leave the lyrics blank. Move or hide the tile under Layout; each screen profile has its own setting. Top 2000 does not retrieve or persist lyrics. In fullscreen, changing presets preserves the selected sensor. Choose Layout → Long lyrics for a full-height lyrics tile on the right and a more compact overview on the left.

### Configure fullscreen

1. Open the Control Center and select **Bewerken** (Edit).
2. Select **Fullscreen** as the layout and choose one of the four presets. Choose **Lange speellijst** (Long playlist) for upcoming tracks in a tall right column.
3. Adjust tile visibility, order, size and track counts. If using a custom order in Long playlist, place the upcoming tracks tile last to keep it on the right.
4. Select **Opslaan** (Save) and open **Fullscreen** from the top bar.

You can edit the layout directly in fullscreen with a live preview. Optional track statistics, rank changes and clickable track history can be enabled separately under Edit → Fullscreen; these are off by default and hidden in spoiler-free mode.

**Optional flexible tile sizes.** Open the fullscreen editor and choose Layout → Tile sizes → Flexible tiles. Select a tile and set width and height independently, or let sizing fit automatically based on tile type and selected information. The original layout is the default and can always be selected again. Sizes are saved for the fullscreen profile and included in export/import. Many large tiles may require scrolling; on narrow screens tiles stack.

Fullscreen fills the local monitor or TV screen; it does not cast or stream the dashboard to another device.

### 5. Create your own dashboard (optional)

Open Edit dashboard → Add card and search for **Top 2000**. Choose one of the sixteen cards. Entities are prefilled where possible. See the [dashboard card guide](dashboardkaarten.en.md).

### Using live radio

Enable Live radio in the Control Center, choose an available speaker and press **Luisteren** (Listen). Use **Speakers instellen** (Configure speakers) to hide duplicate or unwanted entities. **Stop** stops the selected player (or pauses it when stopping is unsupported); unrecognized media requires confirmation. Volume controls appear only when supported by the player. The regular volume slider always works. To adjust it with the mouse wheel, enable **Volume aanpassen met muiswiel** (Adjust volume with mouse wheel). This option is off by default and is remembered per user and browser, including the standalone radio card. The player streams directly; the integration does not provide video or an audio proxy.

## Supported installations

| Installation | Support |
| --- | --- |
| Home Assistant OS (amd64/aarch64) | Recommended; app and integration tested in practice |
| Other installations | Not tested separately |

Two optional YAML dashboards are in the repository’s `home-assistant/`. The built-in Control Center requires no YAML.

## Updating

Back up first. Update the server app via Apps and the integration via Marketplace. Select matching stable or beta versions and restart Home Assistant after the integration update. Do not remove the existing integration or entities.

Open server management → Live simulation after importing a complete ranking. Start a safe eight-scenario preview without actual alerts or changes to radio state. The preview is not a real broadcast field test.

If you tested the beta, update the **stable** Top 2000 app and reconfigure the existing integration to use the stable server if necessary. Beta and stable apps store rankings and voting lists separately; beta data is not transferred automatically.

### Testing beta versions (optional)

Add `https://github.com/Quevinsta/home-assistant-top2000#beta` to the app store to install **Top 2000 (Beta)** separately when a beta is available. The beta uses `/share/top2000_beta`; stable uses `/share/top2000`. Keep host ports disabled. Reconfigure the existing integration to use the beta server hostname and port 5060; do not remove your integration or entities. The integration itself cannot be installed twice. Imports and voting lists must be configured separately. Choose matching beta releases of the app and integration.

## Voting lists and notifications

Open the Top 2000 app web interface, name your list and paste the personal NPO link. Manual entry is also supported (Artist | Title per line). Up to 35 tracks per list and ten lists per installation. The URL is not stored. Voting lists are shared with anyone with access to the local API and Home Assistant entities; avoid personal names if undesirable. Keep the API port internal.

The **My voting list** card displays matches against the official ranking of the same year. No exact match means the track has not been automatically linked, not necessarily that it is absent. Notifications are events independent of an open dashboard. Create a Home Assistant automation with event type `top2000_stemlijst` and event data `distance: 1` (or 3, 5, 0 for the currently playing track). Choose your own notification action. Each list, edition, ranking and distance combination is notified at most once per integration installation. Notifications follow ranking order, not a guaranteed broadcast timetable. Test mode does not generate real notifications. Administrators can send explicit test events from the voting list card by selecting a list and distance. `test: true` distinguishes test events from real events (`test: false`). Omit the test filter to receive both or filter on `test: false` for real events only. Test events do not affect deduplication.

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

See the [voting lists and notifications guide](stemlijsten.en.md) for installation, testing and automation examples.

### Favorites
Open **Favorites** in the Control Center or add the standalone card (`custom:top2000-favorites-card`). Administrators can create up to ten lists with up to one hundred favorites each. Leave the title blank to follow every song by an artist. Lists are stored locally per integration entry, separately from official voting lists. Users with read access to the integration can view them. Import the [Favorites alert blueprint](../blueprints/automation/quevinsta/top2000_favorite_notification.yaml) for notifications at 0, 1, 3 or 5 songs remaining during the real broadcast.

### Personal layout and schedule
Edit the Control Center to hide or reorder segments. Layout preferences are stored per user in the browser. Import voting lists into new or existing favorites lists. The schedule shows official NPO hourly windows (2026) where available, or estimated airtimes and refreshes every five minutes while open. Enable the disabled-by-default Top 2000 Favorites calendar entity in Settings → Devices & services → Entities. Calendar entries cover the official hourly window where available, otherwise they are marked as estimates.

- **Companion:** enable the tile under Edit and select a voting list and favorites list in More tracks & settings. During the countdown the daily count refers to December 25; during the event it refers to the current day. Progress counts voting-list tracks whose rank has been passed by confirmed live progress, including tracks not individually recognized. A separate recognition count is available in the details. Configure 0–10 additional upcoming tracks (default 3). Duplicate ranks are counted once; personal listening time is not measured. The tile is hidden in spoiler-free mode and off by default in fullscreen.
- **Server monitoring:** compact status button by default (green, amber or red). Choose Status button, Dashboard tile or Hide independently for each view under Edit.
- **Layout:** separate desktop, mobile and fullscreen settings, compact view and settings export/import.
- **Desktop:** choose left, middle or right for each main tile and reorder within each column. Tiles grow independently; expandable sections remain below the three columns. Choose Normal, Large or Extra large artwork under Edit → Desktop.
- **Radio programme:** choose Normal (original) or Compact under **Edit → Radio programme size**, independently per screen profile. Both display the same information; the original size is the default.
- **Spoiler-free:** hides upcoming tracks, ranking search, voting lists, favorites and statistics in the Control Center. Current and recent tracks and the live timeline remain visible. The browser remembers the preference; standalone cards, sensors and notifications are unaffected.
- **Live timeline:** records recognized live rankings only, even when the dashboard is closed (25 per page). Test mode and simulation do not populate it.
- **Daily schedule:** December 25–31, 50 tracks per page. Official Dutch local hourly windows for 2026 load automatically with the server app. The official NPO PDF is checked every six hours; the last valid schedule remains available if a check fails. If no official schedule exists for an edition, estimates are recalculated on a live match and refreshed every five minutes while open. Exact minutes are not known. A complete official ranking is required; alerts remain based on live rank.
- **Fullscreen:** select a separate profile via **Edit → Fullscreen**: Standard, Long playlist (full-height right column), Artwork focus or Compact overview. Customize artwork and text size, visible cards, header, and the number of upcoming/recent tracks (1–50, or automatically fit upcoming tracks). Settings are independent of desktop and mobile and included in export/import. Longer manually configured lists scroll within their card; the fullscreen exit control remains visible. Reorder all fullscreen tiles by dragging or using the arrows. With a custom order, the first visible tile occupies the large top slot; in the Long playlist preset with a custom order, the last visible tile occupies the tall right column. The order is stored separately and included in export/import.

### Additional dashboard cards

```yaml
type: custom:top2000-recent-tracks-card
style: top2000
```
Shows three recently played positions by default (configurable from 1–50). Missing positions passed by confirmed live progress may be supplemented from the official ranking and labelled accordingly; they are not counted as individually recognized. History is stored centrally per integration entry and persists when the dashboard is closed or Home Assistant restarts.

```yaml
type: custom:top2000-vote-statistics-card
style: top2000
```
Shows rankings and, when available, risers and fallers.

```yaml
type: custom:top2000-countdown-card
hide_during_live: true
```
Hides the card during the live phase; the dashboard layout may retain an empty slot.

### Insights

```yaml
type: custom:top2000-insights-card
```

## Automation blueprints

Import the desired blueprint under Settings → Automations & scenes → Blueprints → Import blueprint.

- [AWTRIX display](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_awtrix.yaml)
- [AWTRIX voting alert](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_awtrix_vote.yaml)
- [Voting list notification](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_vote_notification.yaml)
- [Ranking import](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_ranking_notification.yaml)
- [Milestone](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_milestone.yaml)
- [Broadcast start](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_start.yaml)
- [Favorites alert](../blueprints/automation/quevinsta/top2000_favorite_notification.yaml)
- [Favorite playing](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_vote_actions.yaml)

AWTRIX requires MQTT in Home Assistant and a clock running AWTRIX 3 or AWTRIX NG. Select the firmware in both AWTRIX blueprints (AWTRIX 3 remains the default; select AWTRIX NG (TC001, 32x8) for TC001 with NG firmware or AWTRIX NG (TC002, 52x16) for TC002). Re-import the updated blueprints and reload automations. Enter the clock's MQTT prefix without a trailing slash and optionally an installed icon, such as `nporadio2`. Select Now Playing, Countdown, Test and Test mode from the same integration; suffixed entities are supported. The display refreshes every 30 seconds and disappears after the broadcast or at most 90 seconds after updates stop; during the broadcast it shows a status when music metadata is missing. Test mode shows a TEST label during countdown. On AWTRIX NG (TC002), the display blueprint uses two rows: TOP2000 with rank in a small static top row (6 pixels), artist – title in a larger bottom row (10 pixels, scrolls when needed). The larger NG font is configurable; the countdown uses a narrow font for readability. With an icon, the heading is shortened to TOP#rank. The countdown displays days, hours and minutes (e.g. 17D 22U 07M), rounding remaining seconds up to the next whole minute. Both rows use uppercase text. The icon is off by default but can be enabled. AWTRIX 3 and AWTRIX NG on TC001 use a single scrolling text row. The NG TC001 option uses the NG protocol without the layout field and supports colored text fragments; the bottom-row font selection applies to TC002 only. For NG on TC001, choose **Lettertype (AWTRIX NG TC001)** separately: small (default), large, matrix-light6 or matrix-chunky8x6. Enable **Separate bottom row color (NG)** to choose the color of the artist, title, countdown and status independently from the top row. On TC001 with NG firmware, TOP, 2000 and artist/title retain their selected colors; rank movement affects only the rank. Disable **Color rises and falls** and enable **Separate rank color (NG)** for a fixed rank color. Enable the separate 2000 and artist/title switches to customize those colors independently. TC002 retains its existing color behavior. With separate colors off (default), existing automations retain their original behavior. Re-import the display blueprint to obtain the options; no app or integration update is required. Global clock brightness is intentionally unchanged. Disable competing custom Top 2000 clock automations to avoid duplicates. Voting alerts can filter the list name; capitalization, straight or curly apostrophes and extra whitespace are ignored. Test alerts are disabled by default. Enable them in the notification or AWTRIX voting alert blueprint to use the Control Center test button; select the same list and distance. The favorite-playing action blueprint only responds to real broadcasts. Milestone actions may retrigger if the same live rank is lost and restored. Start actions only respond to countdown → live.
- The display reacts immediately to sensor and attribute changes, with a fallback refresh every 30 seconds.

## Screenshots

The Control Center adapts automatically to screen width. The screenshots below are illustrative and show an older interface.

### Desktop

**Control Center**

![Control Center on desktop](screenshots/desktop-control-center.png)

**Test mode**

![Control Center in test mode](screenshots/desktop-testmodus.png)

**Ranking import management page**

![Management page with imported ranking](screenshots/desktop-beheer.png)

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
<td><img src="screenshots/control-center-mobiel.png" width="240" alt="Countdown, current music and radio programme"></td>
<td><img src="screenshots/control-center-noteringen.png" width="240" alt="Next five historical positions"></td>
<td><img src="screenshots/control-center-monitoring.png" width="240" alt="Ranking progress and server monitoring"></td>
</tr>
</table>
</div>

Screenshots were taken before the live 2026 Top 2000, using the historical 2025 ranking. Some interface labels remain Dutch.

## FAQ

**Why is no ranking displayed?** Outside the live Top 2000, a historical position appears only when the track is in the loaded ranking.

**Are the upcoming tracks a radio prediction?** No. Outside the live broadcast, these are subsequent positions in the historical ranking.

**Why do I see Radio programme instead of an artist?** The stream does not continuously provide music metadata.

**Why do I see the programme name instead of the current DJ?** NPO programming does not always contain a presenter name. The built-in Control Center shows the programme name instead; the DJ attribute remains empty.

**Why is the next DJ unknown?** The available programme information does not always include the next broadcast.

**Can I use the 2025 list?** Yes, as a historical edition. Use the complete 2026 edition for the current ranking and official schedule.

**Why is an hourly window shown rather than an exact minute?** NPO Radio 2 publishes its planned broadcast times by hour. Actual airtimes may vary; when the official schedule is unavailable, estimates are clearly identified.

**The server is unreachable. What now?** Check that the app is running and review the app and integration logs.

## Privacy and security

Download privacy-conscious **diagnostics** via the Top 2000 integration in Home Assistant or server management → Download diagnostics. The Top 2000 report contains only fixed technical status fields, not server addresses, logs, names, tracks, voting lists or favorites. Review the full downloaded file before sharing; Home Assistant may add general system information.

The API on port 5060 has no authentication. The host port is disabled by default for new app installations. Do not expose it directly to the internet. The app retrieves public radio and programme information; album artwork is searched via iTunes. Images, including the official logo, may be loaded directly from external servers in the browser. The ranking is stored locally. Optional radio controls use Home Assistant media player actions and store speaker choices locally in the browser. Do not share personal configuration or sensitive logs in GitHub issues. Automated secret and historical filename checks passed. Manual review of images and other personal information is not yet complete.

See [privacy information](privacy.en.md) and the [troubleshooting guide](probleemoplossing.en.md).

## Independent project

This project is not affiliated with or endorsed by NPO, NPO Radio 2 or Home Assistant. Brands, images and ranking data remain the property of their respective rights holders. The official ranking and official logo are not distributed as files.

Questions or problems? Use [GitHub Issues](https://github.com/Quevinsta/home-assistant-top2000/issues). See the [changelog](../CHANGELOG.en.md).

## Documentation

- [Dashboard setup](dashboard.en.md)
- [Dashboard cards](dashboardkaarten.en.md)
- [Integration](integratie.en.md)
- [Marketplace](marketplace.en.md)
- [Voting lists and notifications](stemlijsten.en.md)
- [Privacy and security](privacy.en.md)
- [Troubleshooting](probleemoplossing.en.md)
- [Development plan](ontwikkelplan.en.md)
- [Test plan](testplan.en.md)
- [App documentation](../top2000/DOCS.en.md)
