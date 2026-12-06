[Nederlands](privacy.md) | **English**

# Privacy and security

The ranking is stored locally. In the Home Assistant app it is stored in the shared top2000 folder. A local .bak copy may remain when replacing it.

The app connects to NPO Radio 2 for stream metadata and programming and to iTunes for album artwork. Artist and title are used in artwork searches. External services may receive connection information such as the public IP address. Your browser may retrieve images directly from external providers.

The local API has no authentication of its own. Leave the host port disabled for the Home Assistant app unless it is needed. Do not expose port 5060 to the internet.

The app's management page is intended for Home Assistant Ingress. The integration makes the Control Center available to administrators by default.

Remove personal information from logs and screenshots before opening a GitHub issue. Do not disclose passwords, tokens or exploit details publicly when reporting potential security issues.

The final review of historical commits and images is not yet complete.
