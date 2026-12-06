[Nederlands](dashboard.md) | **English**

# Adding a dashboard

## Standard dashboard

Use `home-assistant/dashboard-standaard.yaml` with the automatic integration. Create a new empty dashboard under Settings > Dashboards. Open the raw configuration editor and paste the entire file. No additional cards are required. This is currently a one-time copy operation; automatic installation is not implemented.

## Extended Control Center

Install button-card from the community store and add the contents of `home-assistant/dashboard-integratie.yaml` as a manual card. This version uses the extended visual style.

Both variants require the Top 2000 integration and standard entity names. Their appearance still needs testing in Home Assistant.
