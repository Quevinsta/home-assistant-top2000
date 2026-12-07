[Nederlands](DOCS.md) | **English**

# Top 2000 app

App version 0.5.0. The management page shows the Top 2000 logo, server status and ranking status in a red and petrol colour scheme. Start the app, open its web interface and select the edition year of the official Excel file. Select the XLS or XLSX file and click **Ranglijst importeren** (Import ranking). Check that 2,000 / 2,000 tracks have loaded.

Next install the Top 2000 integration through Marketplace. The app from this repository is normally detected automatically. The Control Center appears in the sidebar for administrators by default; this is configurable in the integration.

The API is available internally on port 5060 and has no authentication. The host port is disabled by default for new installations. Enable it only for an external local integration; check network settings for existing installations. Internal app DNS remains available. Do not expose this port directly to the internet. Import accepts at most 5 MB and 32 MB of uncompressed XLSX content. Back up the ranking in the shared `share/top2000` folder.

See the [installation guide](https://github.com/Quevinsta/home-assistant-top2000/blob/main/README.en.md) for more information. This is an independent community project.

When replacing a ranking, the previous canonical Excel version is saved as a `.bak` file in the shared folder. This backup is not loaded automatically.

The local `/ranking` route supports `q` (artist, title or position) and `offset` (50 results per page). The `/votes` route includes approximate playing times where available. The API remains local; Home Assistant searches respect read permissions for the associated entity.

## Historical rankings and automatic import

Import official editions from 2020 onward, selectively or all at once. Remove historical editions after confirmation; the active edition is protected. Optionally enable automatic import of the new official edition. The app checks at most every six hours, validates all 2,000 positions and stops after successful import. Integration 0.11.0 supports the `top2000_ranglijst_geimporteerd` event. Live 2026 import has not yet been tested.
