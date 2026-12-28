# v2.2.1-beta.1

**Optionele songteksttegel / Optional lyrics tile**

## Nederlands

- #26: optionele songteksttegel in het Control Center voor desktop, mobiel en fullscreen. Kies bij Dashboard bewerken → Nu op de radio → Songtekst een bestaande Home Assistant-sensor.
- De tegel leest alleen de lokaal beschikbare sensorwaarden `media_lyrics`, `media_artist` en `media_title`; Top 2000 haalt zelf geen songteksten op.
- Alleen wanneer de sensor aan staat, het aangesloten live nummer overeenkomt en muziek wordt afgespeeld, wordt de tekst getoond. Tijdens onderbrekingen, bij een ontbrekende tekst of bij een nummerwissel wordt oude tekst niet getoond.
- Verplaats en verberg de tegel via Indeling; bestaande dashboards blijven standaard ongewijzigd. De afzonderlijke bèta-app behoudt haar eigen ID en gegevensmap.
- Inclusief de laatste TC001-blueprintcorrecties.

## English

- #26: optional lyrics tile for desktop, mobile and fullscreen. Select an existing Home Assistant sensor under Edit dashboard → Now playing → Lyrics.
- The tile reads only locally available attributes `media_lyrics`, `media_artist` and `media_title`; Top 2000 does not retrieve lyrics itself.
- Text appears only when the sensor is on and the current live recording matches. Interruptions, missing text and track changes clear stale text.
- Move and hide the tile under Layout. Existing dashboards are unchanged by default; the beta app retains its separate identity and data directory.
- Includes the latest TC001 blueprint corrections.
