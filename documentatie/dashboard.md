**Nederlands** | [English](dashboard.en.md)

# Dashboard toevoegen

## Standaarddashboard

Gebruik `home-assistant/dashboard-standaard.yaml` met de automatische integratie. Maak een nieuw leeg dashboard aan via Instellingen > Dashboards. Open de ruwe configuratie-editor en plak de volledige inhoud. Er zijn geen aanvullende kaarten nodig. Dit is voorlopig een eenmalige kopieerhandeling; automatische installatie is nog niet gerealiseerd.

## Uitgebreid Control Center

Installeer button-card via de communitywinkel en voeg de inhoud van `home-assistant/dashboard-integratie.yaml` toe als handmatige kaart. Deze versie bevat de uitgebreide huisstijl.

Beide varianten vereisen de Top 2000-integratie en de standaard entiteitsnamen. De weergave moet nog in Home Assistant worden getest.

## Music Facts & live statistieken (2.1.0)

Via **Bewerken** kies je per weergave of het eerstvolgende nummer wordt uitgelicht, met een kleine, normale, grote of geen albumhoes. Dit nummer telt mee binnen het bestaande aantal volgende nummers. Music Facts verschijnt bij Nu op de radio, live statistieken bij Ranglijstvoortgang. Kies Uit, Compact of Uitgebreid. In uitgebreide Music Facts zoekt de server-app alleen naar de officiële artiest en titel op Wikipedia; de bron staat erbij. Live statistieken gebruiken gepasseerde ranglijstposities, niet daadwerkelijk gemeten luistergedrag. Spoilervrij verbergt deze onderdelen.

In fullscreen staat Music Facts naast de albumhoes in de tekstkolom. Scroll in die kolom als de informatie niet volledig past. De gekozen hoesgrootte krijgt voorrang.

Via **Bewerken → Albumhoesstijl · nu op de radio** kies je per weergave voor de gewone albumhoes of **Albumhoes met LP**. Alleen de huidige albumhoes krijgt de vinylplaat. Bij uitgebreide Music Facts opent **Lees verder op Wikipedia** het bronartikel.
