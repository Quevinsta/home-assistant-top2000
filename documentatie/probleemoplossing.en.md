[Nederlands](probleemoplossing.md) | **English**

# Troubleshooting

## App does not start
Check the app log, configured edition year and available storage. Restart the app after a change.

## Ranking missing
Download the original XLS or XLSX file from NPO Radio 2. Select the correct edition year and check that 2,000 unique positions have been loaded. An invalid import must not replace the existing ranking. Keep your own copy of the original file.

## Integration cannot find the app
Check that the app is running. Try adding the integration again. If prompted for a server address, see [Manual server setup](../README.en.md#manual-server-setup). Leave the host port disabled for an internal app.

## Control Center missing
Check that you are signed in as an administrator and the integration is loaded. Restart Home Assistant after an integration update and refresh the browser.

## Sensors unavailable
Check the app and connection. The integration polls the API every ten seconds; recovery may take longer after timeouts.

## No current ranking
Outside the live broadcast, a historical position appears if the song is in the loaded ranking. Use test mode to check the ranking display.

## Getting help
Open a GitHub issue with versions, installation type and steps to reproduce the problem. Share only anonymised log entries.
