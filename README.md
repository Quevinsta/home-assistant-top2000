# Top 2000 voor Home Assistant

Volg de NPO Radio 2 Top 2000 vanuit Home Assistant, met actuele muziek, albumhoezen, radioprogrammering, presentatoren, countdown en ranglijst.

**Status: ontwikkelversie 1.0.0.** De praktijktest is nog niet afgerond.

## Benodigdheden

- Docker met Docker Compose.
- Home Assistant met de aangepaste kaart `button-card` (via HACS).
- Het officiële Excel-bestand van NPO Radio 2 voor de ranglijstfuncties.

## Installatie

1. Download of kloon deze repository.
2. Open een terminal in de map `docker`.
3. Voer `docker compose up -d --build` uit.
4. Controleer `http://localhost:5060/health` op de Docker-computer.
5. Vervang `SERVERADRES` in `home-assistant/sensoren.yaml` door het lokale adres van je Docker-server. Voeg de inhoud toe onder `rest:` in de Home Assistant-configuratie. Maak geen tweede `rest:`-sleutel aan.
6. Voeg de inhoud van `home-assistant/helpers.yaml` toe onder `input_boolean:`. Controleer de configuratie en herstart Home Assistant.
7. Voeg een handmatige kaart toe aan een dashboard en plak de inhoud van `home-assistant/dashboard.yaml`.

## Ranglijst

Download het officiële Excel-bestand via [NPO Radio 2 Top 2000](https://www.nporadio2.nl/top2000). Plaats het ongewijzigd in `docker/data`. De bestandsnaam moet het editiejaar bevatten, bijvoorbeeld `top2000_2026.xlsx`. De server leest de kolommen Notering, Titel, Artiest en eventueel Jaartal rechtstreeks in. Alle 2000 unieke posities zijn vereist. De huidige editie heeft voorrang op de vorige; Excel heeft per editie voorrang op JSON. Herstart de container na het plaatsen van de lijst met `docker compose restart`. Zonder geldige lijst blijven rangnummers en volgende nummers niet beschikbaar. JSON blijft optioneel ondersteund.

## Bijwerken

Voer vanuit de map `docker` opnieuw `docker compose up -d --build` uit nadat je de bronbestanden hebt bijgewerkt. De lokale gegevens blijven in de gekoppelde data-map staan.

## Veiligheid

De lokale API heeft geen authenticatie. Stel poort 5060 niet rechtstreeks beschikbaar op internet. Er is geen MQTT of aanvullende hardware nodig. Deel geen persoonlijke configuratie of lokale gegevens via Git.

## Onafhankelijk project

Dit hobbyproject is niet verbonden aan NPO Radio 2. Rechten op merken, afbeeldingen en ranglijstgegevens blijven bij de rechthebbenden. De ranglijst en het officiële logo worden niet meegeleverd.
