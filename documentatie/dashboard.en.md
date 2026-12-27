[Nederlands](dashboard.md) | **English**

# Adding a dashboard

## Standard dashboard

Use `home-assistant/dashboard-standaard.yaml` with the automatic integration. Create a new empty dashboard under Settings > Dashboards. Open the raw configuration editor and paste the entire file. No additional cards are required. This is currently a one-time copy operation; automatic installation is not implemented.

## Extended Control Center

Install button-card from the community store and add the contents of `home-assistant/dashboard-integratie.yaml` as a manual card. This version uses the extended visual style.

Both variants require the Top 2000 integration and standard entity names. Their appearance still needs testing in Home Assistant.

## Music Facts & live statistics (2.1.0)

Under **Edit**, enable the next-track highlight per layout and choose small, normal, large or no artwork. The highlighted track counts towards the existing queue limit. Music Facts appears in Now Playing and live statistics in Ranking Progress. Select Off, Compact or Expanded. Expanded Music Facts queries Wikipedia using only the official artist and title and includes attribution. Live statistics use passed chart ranks, not measured listening behavior. Spoiler-free mode hides these additions.

In fullscreen, Music Facts stays alongside the artwork in the text column. Scroll inside this column if the information does not fully fit. The selected artwork size takes priority.

Under **Edit → Artwork style · now playing**, select standard artwork or artwork with vinyl per layout. Only the current album artwork gets the record. In expanded Music Facts, **Read more on Wikipedia** opens the source article.
