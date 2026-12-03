# Top 2000 voor Home Assistant

Volg de NPO Radio 2 Top 2000 vanuit Home Assistant, met actuele muziek, albumhoezen, radioprogrammering, presentatoren, countdown en ranglijst.

**Status: ontwikkelversie 1.0.0.** De praktijktest is nog niet afgerond.

## Benodigdheden

- Docker met Docker Compose.
- Home Assistant met de aangepaste kaart `button-card` (via HACS).
- Een eigen ranglijstbestand voor de ranglijstfuncties.

## Installatie

1. Download of kloon deze repository.
2. Open een terminal in de map `docker`.
3. Voer `docker compose up -d --build` uit.
4. Controleer `http://localhost:5060/health` op de Docker-computer.
5. Vervang `SERVERADRES` in `home-assistant/sensoren.yaml` door het lokale adres van je Docker-server. Voeg de inhoud toe onder `rest:` in de Home Assistant-configuratie. Maak geen tweede `rest:`-sleutel aan.
6. Voeg de inhoud van `home-assistant/helpers.yaml` toe onder `input_boolean:`. Controleer de configuratie en herstart Home Assistant.
7. Voeg een handmatige kaart toe aan een dashboard en plak de inhoud van `home-assistant/dashboard.yaml`.

## Ranglijst

Plaats een eigen JSON-bestand in `docker/data`, bijvoorbeeld `top2000_2026.json`. De server gebruikt bij ontbreken de lijst van het voorgaande jaar. Het bestand bevat `year` en `tracks`; elk nummer bevat `position`, `artist` en `title`. Alle 2000 unieke posities zijn vereist. Herstart de container na het plaatsen van de lijst. Zonder lijst zijn rangnummers en volgende nummers niet beschikbaar. De testmodus gebruikt Billy Joel – We Didn't Start The Fire; een rangnummer vereist een passende lijst.

## Bijwerken

Voer vanuit de map `docker` opnieuw `docker compose up -d --build` uit nadat je de bronbestanden hebt bijgewerkt. De lokale gegevens blijven in de gekoppelde data-map staan.

## Veiligheid

De lokale API heeft geen authenticatie. Stel poort 5060 niet rechtstreeks beschikbaar op internet. Er is geen MQTT of aanvullende hardware nodig. Deel geen persoonlijke configuratie of lokale gegevens via Git.

## Onafhankelijk project

Dit hobbyproject is niet verbonden aan NPO Radio 2. Rechten op merken, afbeeldingen en ranglijstgegevens blijven bij de rechthebbenden. De ranglijst en het officiële logo worden niet meegeleverd.
