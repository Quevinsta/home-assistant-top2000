## 2.3.0-beta.5 – Clean app shutdown

- The Top 2000 app handles Home Assistant stop requests (SIGTERM) and exits successfully rather than waiting for forced termination. (#27)

## 2.3.0-beta.4 – Ko-fi support

- A subtle Ko-fi coffee icon next to Home and a more prominent support link in the footer of Control Center and Discover.
- Links open Quevinsta's Ko-fi page in a new tab. No external widgets, pop-ups or automatic requests.
- Support links are hidden in fullscreen. Existing settings and behavior remain unchanged.

## 2.3.0-beta.3 – Discover: NL Radio, statistics and AWTRIX

- Optional NL Radio link in Discover: choose a station (off by default). See known chart positions of current songs across available editions; ambiguous matches are not presented as certain.
- Additional daily track statistics: best, first and last known ranking and number of known entries.
- New track-of-the-day sensor using the same Amsterdam-time daily selection as Discover.
- Separate optional AWTRIX Discover blueprint for AWTRIX 3 and NG (TC001/TC002), with text and background colors. Outside the live broadcast and test mode only; display expires within 90 seconds.
- Control Center, official logo, Home button and automatic switching remain unchanged.

## 2.3.0-beta.2 – Discover: personal voting draft, quiz and Music Assistant

- Discover uses the same official NPO Radio 2 Top 2000 logo, red/petrol header, Home and spoiler-free controls as Control Center. Home follows the configured local dashboard link.
- Personal voting draft of up to 35 tracks per edition, stored locally per Home Assistant user. Add manually, from the track of the day or ranking search. Remove and copy tracks; no automatic NPO submission. Existing imported voting lists and favorites are unchanged.
- Music quiz: five chart and artist questions from the imported ranking, with score and answer feedback. Audio and Music Assistant are not required.
- Optional playback through a selected Music Assistant player from the track of the day, ranking search or draft. Tracks are searched by artist and title; availability depends on the user's own music providers.
- Automatic switching and manual view selection remain available. NL Radio integration and additional AWTRIX functions are planned for a later beta.

## 2.3.0-beta.1 – Top 2000 Discover

- New year-round Discover dashboard, with a daily track from the latest imported ranking, artwork, chart history and artist statistics.
- Automatic view: Discover outside the broadcast; the familiar Control Center during the broadcast. Users can select Automatic, Control Center or Discover per browser and user.
- Existing Control Center, fullscreen layouts, test mode and spoiler-free mode are preserved.
- Compact countdown, current NPO Radio 2 metadata, ranking search, favorites and Insights. NL Radio and Music Assistant are not required for Discover.
- Phase 1: personal voting list features, music quiz, Music Assistant and NL Radio integration are planned for later betas.

## 2.2.3-beta.1 – Preparing for Top 2000 2027

- The edition year follows the Dutch calendar at app startup by default; manual year selection remains available.
- The countdown targets the new edition. The publication date remains unknown until confirmed.
- From December, the app looks for the official Excel ranking and PDF broadcast schedule of the new edition and validates their year and completeness.
- Existing rankings, vote lists and dashboard settings are retained; the ten-list limit now applies per edition.
- The official 2027 schedule and presenters are not yet confirmed; 2026 data is not reused as 2027.

## 2.2.2-beta.1 – HACS download statistics

- Releases include a verified `top2000.zip` asset for HACS. Download statistics per version and channel, automatic daily snapshots, README download badge and 1-, 7- and 30-day changes when earlier snapshots are available (#17, #18).
- No installation telemetry; previously published releases without ZIP assets cannot be measured. The beta app retains its separate identity and data directory.

## 2.2.1-beta.3 – Long lyrics in fullscreen

- #26: the configured lyrics sensor is preserved when changing fullscreen presets.
- New optional Long lyrics preset: the full right half for lyrics, with a more compact Now playing tile and other tiles on the left. The standard layout is unchanged.

## 2.2.1-beta.2 – Automatic app discovery

- #26: alternate internal beta hostname and automatic discovery using the Supervisor installed-app list. No automatic fallback from beta to stable.

## 2.2.1-beta.1 – Optional lyrics tile

- #26: select an existing HA lyrics sensor per screen profile under Edit dashboard → Now playing → Lyrics. Text appears only for the matching live track; no built-in lyrics service.
- The tile is optional, movable and available in fullscreen. Existing layouts are preserved.

## 2.2.0 – More choice in the Control Center and AWTRIX

- Stable release incorporating beta 1–11 and the final TC001 font correction. See the detailed changes below. The original dashboard layout and stable app identity and storage are retained.

## 2.2.0-beta.11 – Tile sizing and AWTRIX NG TC001

- Fullscreen: Tile sizes is now directly above the long tile list in Layout. The editor also displays the integration version.
- AWTRIX: separate firmware selection for AWTRIX NG on TC001 (32 × 8). It uses the NG MQTT protocol with a single scrolling text row, without the unsupported layout field.
- The TC001 option supports optional text colors, background and voting alerts; AWTRIX 3 and AWTRIX NG on TC002 retain their existing behavior.

## 2.2.0-beta.10 – Flexible fullscreen tile sizing

- Fullscreen: optional flexible tile sizing under Layout → Tile sizes. Choose 25%, 33%, 50%, 67% or 100% width and compact, normal or tall height for each tile.
- Automatic sizing allocates space based on tile type and selected information; manual sizes are placed in a non-overlapping grid.
- Changes appear in the live preview. Save, Cancel, Restore defaults and export/import support the new preferences.
- Existing fullscreen layouts remain unchanged by default. Many large tiles may require scrolling; on narrow screens tiles stack.

## 2.2.0-beta.9 – Separate fullscreen panels

- Fixed: separate Track information & history and Artist statistics panels are no longer hidden by fullscreen styles.
- Both panels expand when enabled or when entering fullscreen, including the live layout editor preview.
- During programmes, news and advertisements without an active track, a clear waiting message is shown; details update when the next track starts.
- Original display remains the default and existing layout preferences are preserved.

## 2.2.0-beta.8 – Browser volume on iPhone and iPad

- Local browser playback hides the slider, +/− buttons and mouse-wheel settings on iPhone, iPad and browsers that do not support web volume.
- A clear message directs users to their device’s volume buttons. Playback, stop and mute remain available.
- Sonos and other Home Assistant media players keep their volume controls, including on iOS. Existing preferences are preserved.

## 2.2.0-beta.7 – Volume controls and clearer track settings

- Volume control: choose the existing slider (default) or +/− buttons (1% per step).
- Mouse-wheel volume is optional and disabled by default, including local browser playback. Both preferences are remembered per user and browser.
- Rapid volume changes are serialized without a forced dashboard repaint after each successful command.
- Edit dashboard > Tracks gives track information a full-width selection and aligns the two counts; fields stack on small screens.
- AWTRIX NG: optional background color, black by default.

## 2.2.0-beta.6 – Simpler dashboard editor and AWTRIX colors

- Edit dashboard has four categories: Layout, Now playing, Tracks and Other. Only the chosen category is visible, with Save and Cancel readily available.
- Artwork, history, lists, programme, monitoring and management settings are grouped logically. Screen profiles and saved preferences are preserved.
- AWTRIX NG: optional independent colors for TOP, 2000, rank and bottom row. The compact live TOP#rank layout remains when an icon is enabled.

## 2.2.0-beta.5 – Original display by default for everyone

- New and existing profiles without an explicit choice retain the original Now playing information placement. Other preferences never implicitly select separate panels.
- Explicit separate-panel selections and other dashboard preferences are preserved.

## 2.2.0-beta.4 – Independent Now playing layout

- New setting per screen profile: original Now playing track information or separate movable track history and artist statistics panels.
- Independent from recent/upcoming list presentation; previously enabled independent panels are preserved.
- Includes the recent history fix from beta 3.

## 2.2.0-beta.3 – Track history and original display

- Recent tracks load history by confirmed edition and ranking, even when broadcast metadata differs from the official listing.
- Original display restores expandable history and artist statistics inside Now playing. Matching list presentation and separate tiles remain available.
- AWTRIX NG: optional independent rank color.

## 2.2.0-beta.2 – Optional matching track information

- Choose Existing display or Match recent and upcoming in Edit dashboard independently for desktop, mobile and fullscreen. Existing preferences remain unchanged by default.
- In matching mode both lists expand identically on desktop/mobile and open the same track history and statistics directly in fullscreen. Ranking changes are shown for both lists; only additional Now playing information is separately configurable.
- Missing track history loads on demand, validates edition, position, artist and title and retains expanded details for the correct track during live updates.
- The beta app retains its separate app ID and data directory.

## 2.2.0-beta.1 – Browser player, recent history and independent tiles

- #22: optional playback on this device using the existing NPO radio stream without an extra media player. Play, stop, mute and volume; buffering depends on the browser. Existing Music Assistant players remain supported; this is not an embedded Sendspin client.
- #23: open recently played tracks for chart history and statistics, including fullscreen. History is resolved using the correct edition, position, artist and title. Ranking-derived entries remain labelled.
- #24: track information & history and artist statistics are independently movable tiles. Existing fullscreen layouts keep the new tiles hidden by default; enable them in Edit dashboard. Spoiler-free mode is respected.

## 2.1.5 – Correct display of normal radio breaks

- When the NPO playlist indicates a normal break and the stream temporarily provides no usable title, the Control Center, standalone card, sensor and AWTRIX blueprint display Radio programme instead of Track information unknown. Confirmed news and advertisements retain their labels. The seven- and fifteen-minute thresholds and confirmed ranking history remain unchanged.

## 2.1.4 – Earlier warning for missing NPO metadata

- Server monitoring distinguishes current NPO metadata, radio programme, delayed (7 minutes) and likely unavailable (15 minutes), measured from the published end of the last track during the Top 2000. Long tracks therefore do not count as outages. The latest NPO start time is visible; API errors are reported immediately and missing data remains unknown. The radio stream status and last confirmed chart position remain independent, with automatic recovery on new metadata.

## 2.1.3 – Resilience to NPO metadata outages

- The Control Center warns when playlist retrieval fails or the last track ended over ten minutes ago. During the live edition, fresh, uniquely matched ICY metadata remains usable; a frozen title or uncertain match does not advance the ranking. The last confirmed position, recent tracks and upcoming rankings remain available. Recovery is automatic when the playlist becomes current again.
- Mouse-wheel volume control (suggestion #20) is optional and disabled by default. The preference is remembered per user and browser for the Control Center and standalone radio card; dragging the slider still works.

## 2.1.2 – Correct Top 2000 presenters

- For the twelve daily slots of 25–31 December 2026, the app uses the official NPO presenter schedule if the programme guide disagrees. This also applies to the next presenter, standalone cards and Home Assistant sensors. Outside the confirmed slots the regular programme API remains authoritative.

## 2.1.1 – Fullscreen artwork and Music Facts

- In fullscreen, Music Facts stays in the text column alongside the artwork. Long information can be scrolled within that column without shrinking the cover. The reading position is retained on updates to the same track and resets on the next track.
- The ranking badge scales to the actual artwork width, including tablets. Desktop and mobile views are unchanged.
- Optional artwork style with a partially visible vinyl record, only for Now playing. Configurable per layout; off by default. The record appears only with successfully loaded artwork.
- Music Facts displays a Read more on Wikipedia action for available articles, retaining source and licence attribution. Fullscreen excerpts are compact.

## 2.1.0 – Music Facts & Insights

- Optionally highlight the next track inside the existing queue with adjustable artwork size, without changing its track count.
- Music Facts shows known release and chart history; expanded mode adds a short, unambiguously matched Wikipedia excerpt (Dutch, then English) with attribution.
- Live statistics in Ranking Progress use passed chart positions, not measured listening history.
- Insights adds debut and return categories, uninterrupted chart entries when the full archive is loaded, oldest/newest known tracks and average age.
- New options are enabled separately per layout and respect spoiler-free mode. Off by default.

## 2.0.6 – More reliable track recognition

- During the Top 2000, the official NPO Radio 2 playlist also supplies the position in the title (for example #1842: Waterloo Sunset). The app uses that explicit position for all 2,000 tracks when the playlist item is current and unique and the complete current edition is loaded. News, advertisements, conflicting confirmed matches and stale playlist data do not supply a new position; existing recognition remains available without a usable rank. The rank is separated from the title, including for artwork.
- Prince – I Would Die For You is matched to Prince & The Revolution – I Would Die 4 U when the official ranking contains a unique equivalent. Exact matches take precedence; distinct recordings are not automatically merged.

## 2.0.5 – Complete recent ranks and stable mobile scrolling

- Recently played fills missing ranks from the official list once confirmed live progress has passed them. Added rows are labelled 'According to ranking'; observed timeline and recognition counts are unchanged.
- Taylor Swift tracks with an omitted Taylor’s Version credit are matched when the base title is unambiguous. Exact matches take precedence.
- The mobile Control Center preserves the visible scroll position on automatic updates. Companion retains existing content while refreshing.

## 2.0.4 – Companion: accurate voting-list progress

- Companion counts voting-list tracks as played when confirmed ranking progress has passed their positions, even if they were not individually observed. The current track counts only after confirmed completion. Progress survives temporary interruptions; test data and elapsed scheduled airtimes do not count. The separate observed count remains available in the details.

## 2.0.3 – Improved artist recognition and volume control

- Artists with an inverted trailing article (such as Script, The) are also recognized as The Script. The correction applies to ranking, playlist and artwork matching while retaining unique-match checks.
- The Control Center and standalone radio card support mouse-wheel volume adjustment (suggestion #20). Scroll over the slider to change volume by one percentage point per wheel event; scrolling elsewhere remains unchanged.

## 2.0.2 – More stable radio connection and fullscreen Home

- A sustained discrepancy between ICY radio metadata and the NPO playlist no longer forces a reconnection. Actual stream or network failures still trigger automatic reconnection.
- The configurable Home button is now available in fullscreen. It exits fullscreen and opens the selected Home Assistant dashboard. The button remains hidden when no dashboard path is configured.

## 2.0.1 – Live ranking continuity

- The Control Center and standalone cards retain the last confirmed ranking position and upcoming tracks during interruptions, including after a restart.
- Radio programme, advertising or news segments move the last observed track into recently played. Unknown metadata or disconnection does not imply completion.
- AWTRIX 3 and AWTRIX NG show a status instead of a blank screen during the live broadcast. Re-import the updated AWTRIX display blueprint and reload automations.

## 2.0.0 – Top 2000 Companion and a more compact Control Center

- **Top 2000 Companion:** personal planning with your next voting-list or favorite track, artwork, rank and official hourly window where available. Compact tile with expandable upcoming tracks and settings.
- Select a voting list and favorites list, choose 0–10 additional upcoming tracks (default 3), and view daily counts, matched votes and observed completed tracks. Ranks are deduplicated; personal listening time is not tracked.
- Live badges for voting-list tracks and favorites, with a warning within five ranks of a favorite. Filter the daily schedule by voting lists, favorites or both.
- Companion is optional in fullscreen (off by default). Desktop retains independent columns and configurable tile order; fullscreen scales the programme, Companion, countdown and ranking progress to fit.
- Select Normal or Compact radio programme size per screen profile, with the same information. The original size remains the default.
- Compact icon controls with accessible labels on desktop, mobile and fullscreen. Server monitoring defaults to a colored status button opening a live-updating dialog; the original tile and hidden mode remain available per profile.
- The Christmas hat scales with the logo and retains its relative position across views. Layout preferences remain stored separately per screen profile and can be exported.

## 1.9.9

- Fullscreen countdown digits and labels fit the available tile width, including narrow tiles in the long playlist layout.
- Desktop profile: choose Normal, Large or Extra large artwork independently of mobile and fullscreen. Artwork fits the tile.

## 1.9.8

- Edit directly in fullscreen with a live preview, without leaving the mode.
- Rank movements for upcoming and recently played tracks compared with the previous edition. Hidden in spoiler-free mode; fullscreen uses the existing preference.
- Older observations without comparisons remain unchanged.

- Optional current-track statistics in fullscreen, including year-on-year movement and best known position (suggestion #16).
- Ranking changes and entries new to the previous edition for up to 50 upcoming tracks.
- Open track history in fullscreen using a mouse or keyboard: historical chart, year selector and known rankings. Detailed history beyond the first five tracks loads on demand.
- Three separate opt-in settings, preserving existing profiles, export/import and spoiler-free mode.

## 1.9.7

- Dedicated TOP 2000 APP and CC sidebar icons that follow the Home Assistant theme; the app icon requires the loaded integration. The Control Center can switch back to its standard icon.
- Separate fullscreen profile with four presets, adjustable artwork and text size, visible cards, header and upcoming/recent track counts.
- Auto-fitting or 1–50 upcoming tracks; Long playlist defaults to a full-height right column for upcoming tracks (suggestion #16).
- Reorder tiles with drag-and-drop or arrows; custom order is saved separately and supported by export/import. Existing settings are retained.

## 1.9.6

- Official NPO 2026 schedule: all 2000 ranks in 168 hourly windows, automatically loaded from the bundled schedule and checked at NPO every six hours.
- Ranking search, voting lists, favorites, daily schedule and calendar show scheduled hourly windows, with clearly labeled estimate fallback.
- Live alerts remain based on confirmed ranks; no exact-minute predictions.

## v1.9.1

## 1.9.5

- Corrects Bente & Blof to Bente & BLØF in radio metadata and rankings, preserving distinct artist matches.
- Applies known spellings and unambiguous artist names from imported editions to collaborations, preserving the full artist credit and order.
- Matches unambiguous short and extended live titles in existing voting lists, without merging studio recordings or different live performances.
- Preserves each voting list's scroll position and expanded sections during live updates.
- Keeps the first available cover throughout a track; a later-discovered artwork variant is used on a subsequent play.
- Uses a shared comparison for new/removed tracks, rises/falls and track history; recognizes artist variants and specific title credits that change across editions. Ambiguous comparisons are reported.

## 1.9.4

- Added the official 2026 Excel download for automatic and manual import.
- Recognizes the edition year in the compact NPO filename.

## 1.9.3

- Matches unique bracketed-year title variants, e.g. André Hazes – Zij Gelooft In Mij (2000).
- Preserves exact matches and rejects ambiguous year variants.
- Restores artist spelling for unique matches.

## 1.9.2

- Fullscreen adapts to viewport dimensions; Save comes first and Export/Import last.

- Improved ranking import, metadata recovery, artwork prefetch, programme scheduling, listening summaries and compact layout with import/export.


- Issue #15: standalone Next tracks and Recently played cards configurable from 1–50 (defaults 5 and 3).
- Control Center: configure both counts separately via Edit, per mobile or desktop layout.
- Existing sensor attributes and notifications remain compatible. Recently played only includes observed live tracks.
- Extended upcoming rows beyond the first five use compact metadata; track history remains available via ranking search.

## v1.9.0

- Live timeline, daily schedule and spoiler-free mode.
- Separate mobile and desktop layouts, compact dashboard and fullscreen view.
- Faster artwork with local cache, NPO playlist and safe fallback.
- Improved artist names and radio metadata; news and commercials require explicit recognition.
- Announcement countdown and official ranking auto-import from December 14 at 12:30 Amsterdam time.
- Edition comparison, live simulation and privacy-conscious diagnostics.
- Sixteen dashboard cards. The 2026 live broadcast has not yet been field-tested.

## v1.9.0-beta.19

- Announcement countdown for 14 December 2026, 12:30–13:00.
- Official Excel auto-import every five minutes from 12:30 (respects disabled setting); stops after import.
- Insights shows new and departed tracks compared to the prior edition.

## v1.9.0-beta.18

- Official combined Top 2000 logo during the live edition, NPO Radio 2 otherwise.
- Rename TV mode to Fullscreen, next to spoiler-free; hide on phones. Three equal mobile controls.

## v1.9.0-beta.17

- Official NPO playlist artwork and time-bounded supplementary recognition; Apple Music remains fallback.
- New broadcast type sensor and periodic raw metadata logging. Never infer news/ads from gaps.

## v1.9.0-beta.16

- Artwork lookup prefers exact matches, with a conservative fallback to unique abbreviated titles by the same artist (e.g. Tag Team – Whoomp).
- Second search when no exact match is found; retry older negative cache entries.
- Correct Tag Team artist capitalization.

## v1.9.0-beta.15

- Recognize explicit advertisement and NOS news broadcast metadata in Control Center, TV mode, dashboard card and Now Playing sensor.
- No schedule-based guessing; ambiguous metadata retains neutral presentation. Recognition depends on the stream metadata.

## v1.9.0-beta.14

- Recognize radio metadata with en/em dashes; distinguish unknown metadata from programme metadata.
- Keep the last known track for up to 15 seconds during temporary programme metadata, explicitly marked as a transition. Process new songs immediately.
- Closing TV mode also exits native fullscreen in Home Assistant (shadow DOM and WebKit).

## v1.9.0-beta.13

- Independent mobile/tablet (up to 1000 px) and desktop Control Center layouts, retaining existing browser/user preferences.
- TV mode with larger artwork, track, countdown, programme, upcoming tracks and progress; native fullscreen when available and spoiler-free mode respected.
- Daily schedule grouped by estimated hour with favorites and voting-list markers.

## v1.9.0-beta.12

- Immediately replace old artwork with the Top 2000 logo until the correct artwork loads.
- Ignore late responses from previous artwork requests and distinguish proxy cache keys by artwork ID.
- Keep artwork across unrelated dashboard updates.

## v1.9.0-beta.11

- Store actual artwork locally, with bounded disk usage and external fallback.
- Now Playing and Control Center use the local Home Assistant image proxy when available.
- Subtle fade on track changes, respecting reduced-motion preferences.

## v1.9.0-beta.10

- Compact expandable tools in a three-column desktop grid and two-column mobile grid; expanded tools use the full width.
- Automatically correct artist capitalization using all imported editions, with explicit exceptions and preservation of unknown or ambiguous names.
- Correct ABBA capitalization in radio metadata, rankings and artwork lookups, without automatically modifying unrelated artist names.

## v1.9.0-beta.9

- Mobile Control Center follows the dashboard editor order; Recently played no longer jumps to the top.
- Custom card ordering and visibility are preserved.

## v1.9.0-beta.8

- Request artwork on new radio metadata, prioritizing the current track.
- Prefetch the next three official tracks during the live broadcast.
- Shared persistent URL cache, including negative results and previously successful artwork during temporary failures.
- Local Top 2000 placeholder in Control Center and Now Playing card.

## v1.9.0-beta.7

- Day planning retains the selected day and page after connection errors.
- Consistent pagination and automatic updates when using buttons.
- Robust recovery from malformed stored live history.

## v1.9.0-beta.6

- Privacy-conscious diagnostics via native Home Assistant integration diagnostics and a JSON download in server management.
- Explicit allowlist of technical fields, excluding server addresses, personal lists, names, tracks and raw errors.

## v1.9.0-beta.5

- Spoiler-free toggle moved into the header with a compact mobile icon.
- Daily schedule with estimated broadcast times, 50 tracks per page and automatic recalculation. Upcoming tracks only, hidden in spoiler-free mode.

## v1.9.0-beta.4

- Optional spoiler-free Control Center mode, saved per user in the browser.
- Hides upcoming tracks, ranking search, voting lists, favorites and statistics; preserves live history and radio. Standalone cards and automations are unchanged.

## v1.9.0-beta.3

- Standalone Live timeline dashboard card with automatic instance detection, paging, refresh, configurable title and theme.
- Shares the Control Center live history; test mode and simulation remain excluded.

## v1.9.0-beta.2

- Live timeline with up to 2000 actually observed rankings from the latest observed edition, stored locally.
- First observation time, cover art when available, paging and automatic first-page updates.
- No test tracks, duplicate or rewound positions, or reconstruction of missed tracks.

## v1.9.0-beta.1

- Safe accelerated live simulation in server management with eight scenarios; no real alerts or changes to radio state.
- Stale radio contact (older than 60 seconds) is no longer exposed as current music.
- Tests for broadcast boundaries, connection loss, recovery and incorrect rankings.

## v1.8.0

- Historical archive 1999–2025, interactive track history and artist statistics.
- Edition Insights and standalone Insights card.
- Favorites, voting-list import, notifications and optional estimated broadcast calendar.
- Personalized Control Center with reorderable sections, compact search results and mobile improvements.
- Fifteen dashboard cards with automatic instance selection and optional manual settings.
- Persistent recent playback history independent of open dashboards.
- Test mode automatically switches off during live broadcasts.
- The 2026 live broadcast still requires field testing.

## 1.8.0-beta.9
- Fix voting-list binding in favorites before the official ranking is published.
- Refresh available voting lists when sensor data changes.

## 1.8.0-beta.8
- Control Center: hide, reorder and locally save segments.
- Import voting lists into favorites.
- Estimated broadcast schedule and optional calendar.

[Nederlands](CHANGELOG.md) | **English**

# Changelog

## v1.8.0-beta.7

- Favorite track and artist lists, dashboard card and notifications.

## V1.8.0-beta.6

- Artist statistics in Now Playing, collapsed by default; all loaded editions, unique tracks, best rank and trend.
- API via the existing permission-checked Home Assistant WebSocket.

## V1.8.0-beta.5

- Fixed Insights for historical editions, overlapping chart labels and expanded history state. Permanent credit to Erwin Groenhof.

## V1.8.0-beta.4

- Track history: statistics tiles, readable historical rankings and red chart across all views.

## V1.8.0-beta.3

- Optional historical archive from 1999, expandable track details and compact now-playing card.

## V1.8.0-beta.2

- Expandable track history in ranking search, chart and ranking extremes; missing and ambiguous editions remain distinct.

## V1.8.0-beta.1

- Edition insights: artist counts, decades and ranking changes.

## V1.7.0-beta.12

- App and integration version numbers aligned; server management preserves the view after actions. Optional Home button and improved voting list visibility. AWTRIX and automation blueprints refined.

## V1.7.0-beta.1

- AWTRIX via MQTT and seven optional automation blueprints. Integration 0.12.0-beta.1; server app unchanged. Field testing pending.

## V1.6.0 – 7 December 2026

- App 0.5.0 and integration 0.11.0: festive themes, historical rankings from 2020, rank movements and best known position.
- Selective downloads and removal of historical editions; optional automatic import of the new official edition with a one-time Home Assistant event.
- Existing stable storage is preserved; live 2026 import has not yet been field-tested.

## V1.6.0-beta.4

- Historical editions, year-on-year comparison, movement and ranking history. App 0.5.0-beta.1 / integration 0.11.0-beta.4.

## V1.6.0-beta.3

- New Year's Day on 1 January: Happy New Year with fireworks and confetti, also in preview mode. Integration 0.11.0-beta.3; app unchanged.

## V1.6.0-beta.2

- Snowflakes fade at the lower edge; festive animations retain their progress across dashboard refreshes. Integration 0.11.0-beta.2; app unchanged.

## V1.6.0-beta.1

- Automatic Christmas and New Year's Eve themes in the Control Center, optional animation and preview. Integration 0.11.0-beta.1; app 0.4.1 unchanged.

## V1.5.1

- Ranking search shows the result range and page number; navigation is hidden when all results fit on one page.
- Integration 0.10.1; app 0.4.1 unchanged.

## App 0.4.1

- Use the app manifest version for the management page, footer and health API. Integration remains 0.10.0.

## V1.5.0 – 6 December 2026

- Personal voting-list progress, ranking search, indicative playing times and Quevinsta device attribution.
- Search and typing confirmed on an existing Home Assistant installation; live 2026 broadcast testing remains pending.
- App 0.4.0, integration 0.10.0.

## V1.5.0-beta.2

- Preserve search input focus and suppress Home Assistant keyboard shortcuts while typing.
- Distinguish missing server route, connection errors and invalid responses.
- App 0.4.0-beta.2, integration 0.10.0-beta.2.

## V1.5.0-beta.1

- Personal voting-list statistics and the new **Mijn Top 2000** (My Top 2000) card.
- Search the loaded ranking by artist, title or position in the Control Center or **Ranglijst zoeken** (Search ranking) card (50 results per page).
- Approximate playing times for the current edition, distributed evenly across the broadcast period before the event and recalculated from the recognised live position during it. Not official broadcast times; no estimates for historical rankings or missing live data.
- Device manufacturer: Quevinsta. Existing entity IDs are preserved.
- Beta: app 0.4.0-beta.1, integration 0.10.0-beta.1. Update both components and back up first. Home Assistant and live-broadcast testing are still required.

## V1.4.2

- Expanded local server discovery, suggesting the internal hostname by default.
- Dutch and English configuration help and installation instructions.
- Integration 0.9.3; app remains 0.3.1.

## App 0.3.1

- Readable Dutch date and time for Last contact on the administration page; API timestamps unchanged.

## V1.4.1 – 6 December 2026

- My voting list starts collapsed in the Control Center and preserves its expanded state during updates. The standalone card is unchanged.
- Integration 0.9.2; app remains 0.3.0.

## V1.4.0 – 5 December 2026

- My voting list: NPO link import and manual entry, local storage, exact edition-specific matching, dashboard card and notification sensors.
- Event `top2000_stemlijst` at distances of 5, 3, 1 and 0 songs with persistent deduplication.
- Administrators can send test notifications from the voting list card, selecting a list and distance. Test events do not affect real notifications.
- App 0.3.0, integration 0.9.1. Beta field test passed on one installation; actual live processing of the 2026 chart has not yet been tested.

## V1.3.3 – 5 December 2026

- Browser Mod: automatically unmute after starting radio, with a manual fallback in both radio cards.
- Integration 0.8.8; app remains 0.2.8. Android field testing is pending.

## App 0.2.8

- New responsive administration page with Top 2000 logo and red/petrol styling.
- Displays radio connection, last contact, edition year and chart completeness.
- Import procedure and access control unchanged; integration remains 0.8.7.

## V1.3.2 – 5 December 2026

- Optional Control Center access for regular signed-in users, disabled by default.
- Test mode button in the panel visible only to administrators; existing permissions preserved.
- Field test confirmed on one installation.
- Integration 0.8.7; app 0.2.7 unchanged.

## V1.3.1 – 5 December 2026

- Optional Control Center visibility in the sidebar, enabled by default.
- Standalone dashboard cards and sensors remain available.
- Toggle tested on one Home Assistant installation.
- Integration 0.8.5; app 0.2.7 unchanged.

## V1.3.0 – 5 December 2026

- Eight standalone dashboard cards with visual configuration.
- Automatic entity discovery, including alternative IDs.
- Red/petrol styling independent of the Home Assistant theme; theme styling optional.
- Larger album artwork with ranking badge overlaid.
- Integration 0.8.3; app remains 0.2.7.
- Card picker and Now playing display tested on one installation; live chart processing not yet tested.

## V1.2.0 – 5 December 2026

- Optional NPO Radio 2 live audio via Home Assistant media players.
- Speaker selection, locally stored preferences, playback, stop and volume.
- Stream recognition for Sonos and Music Assistant; confirmation for unrecognized media.
- Integration 0.7.4; app remains 0.2.7.
- Radio controls tested on one installation. The actual transition to the live 2026 Top 2000 has not yet been tested.

## V1.1.1 – 4 December 2026

- Test mode automatically disabled during the live broadcast, even without a current chart.
- Test button hidden during the broadcast; activation through Home Assistant blocked.
- Integration 0.6.1; app remains 0.2.7.
- Automated and privacy checks passed; beta appears to work on one installation.
- Actual live transition not yet tested.

## V1.1.0 – 4 December 2026

- Integration 0.6.0: 17 additional entities and device grouping.
- Existing unique IDs preserved.
- Chart validation via the local health API.
- App remains 0.2.7.
- Automated and privacy checks passed; field testing of all new entities, Control Center and existing automations passed on one installation.
- Live processing of the 2026 chart has not yet been tested during the broadcast.

## V1.0.1

- App 0.2.7: handle presenters as text, a list or a name object.
- Integration 0.5.12: display the programme name when the DJ is missing.
- Field testing with live NPO data still required.

## V1.0.0 – 4 December 2026

- First public project release, with app 0.2.6 and integration 0.5.11.
- Automated API, Excel and privacy checks passed.
- Live processing of the 2026 chart remains to be tested.

## Project structure

- The standalone Docker server and old manual REST configuration have been removed. Home Assistant OS is the recommended and supported installation route. The app Dockerfile is retained.

## Integration 0.5.11

- API responses validated individually.
- Sensors remain independently available during partial outages.
- Automatic recovery on the next successful update.

## Integration 0.5.10

- API responses bounded and validated; HTTP redirects rejected.
- Server address validated; unavailable sensors not displayed as current data.
- External images loaded without a referrer; defensive handling of upcoming chart entries.
- Field testing still required.

## Integration 0.5.9

- Compact mobile header and cards, countdown at the top and server monitoring at the bottom.

## Integration 0.5.8

- Custom Marketplace icon added and field-tested.

## Integration 0.5.7

- NPO Radio 2 logo as a fallback during radio programmes; display still to be checked.

## Integration 0.5.6 – 0.5.2

- Red/petrol Control Center with album artwork, ranking badge, countdown updated every second, programme progress and server monitoring.
- Publicly loaded Top 2000 logo.
- Played and remaining chart entries.

## Integration 0.5.1

- Automatic sidebar panel without additional card dependencies.
- Uses actual entity IDs.

## Integration 0.3.1

- Automatic connection to the app from this repository.
- Manual configuration for external servers.

## App 0.2.6

- Further Excel parser limits, including worksheet count and encrypted archives.
- Backup of the previous canonical chart and synchronized database readers.
- Standalone Docker uses the same core code.
- Field testing still required.

## App 0.2.5

- Custom app icon and logo added, matching the integration style.

## App 0.2.4

- Import request token, file limits, concurrent import blocking and safe error messages.
- Canonical Excel files take precedence.
- Host port disabled by default for new installations.
- Field testing still required.

## App 0.2.3

- Official Excel chart import through the administration page; 2025 XLS import tested successfully.

## V1.0 – planned

- Mobile field testing, final privacy and security review, and documentation.
- Live processing of the 2026 chart not yet tested during the broadcast.


