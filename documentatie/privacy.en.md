[Nederlands](privacy.md) | **English**

# Privacy and security

The ranking is stored locally. In the Home Assistant app it is stored in the shared top2000 folder. A local .bak copy may remain when replacing it.

The app connects to NPO Radio 2 for stream metadata and programming and to iTunes for album artwork. Artist and title are used in artwork searches. External services may receive connection information such as the public IP address. Your browser may retrieve images directly from external providers.

The local API has no authentication of its own. Leave the host port disabled for the Home Assistant app unless it is needed. Do not expose port 5060 to the internet.

The app's management page is intended for Home Assistant Ingress. The integration makes the Control Center available to administrators by default.

Remove personal information from logs and screenshots before opening a GitHub issue. Do not disclose passwords, tokens or exploit details publicly when reporting potential security issues.

The final review of historical commits and images is not yet complete.


## Sharing diagnostics

From v1.9.0-beta.6, open **Settings → Devices & services → Top 2000 → menu → Download diagnostics**. For the server app, open **Server management → Download diagnostics (JSON)**. The server download is available only through Home Assistant ingress.

The reports use a fixed allowlist of technical fields: versions, edition, ranking, radio, programme and available API status. Top 2000 does not include server URLs, IP addresses, entity IDs, exact contact timestamps, raw errors, tracks/artists, voting lists, favorites or configuration data. Missing values are not invented.

Home Assistant may add general system information to its integration diagnostic file. Always review the entire download before sharing and remove unexpected information. Nothing is sent automatically.

### Optional background information (2.1.0 beta)

Only expanded Music Facts queries Dutch or English Wikipedia using public artist and track titles. No usernames, voting lists, Home Assistant entities or personal listening data are sent. Responses are temporarily cached in server memory. The feature is off by default.
