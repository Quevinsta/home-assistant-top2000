<div align="center">

**Nederlands** | [English](README.en.md)

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000-community-icoon">

# Top 2000 voor Home Assistant

**De lijst der lijsten, rechtstreeks in jouw Home Assistant.**

**Bèta: Top 2000 Discover.** Buiten de uitzending verschijnt automatisch Discover met het nummer van de dag, historie, favorieten en Insights. Via Weergave kun je Automatisch, Control Center of Discover kiezen. Tijdens de uitzending verschijnt in de automatische modus het vertrouwde Control Center. Maak ook een persoonlijke conceptstemlijst (maximaal 35 nummers per editie), speel de muziekquiz en luister optioneel via Music Assistant. De gebruikersspecifieke lijst blijft lokaal; er wordt niet automatisch bij NPO gestemd.

Optioneel kun je een NL Radio-zender koppelen om de Top 2000-historie van actuele nummers te bekijken. Het nummer van de dag is ook beschikbaar als sensor en via de [AWTRIX Discover-blueprint](blueprints/automation/quevinsta/top2000_awtrix_discover.yaml).

[![Stabiele release – app en integratie](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=app%20%2B%20integratie&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automatische controles](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)
[![Privacycontrole](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)
[![Releasebestanden gedownload](https://img.shields.io/github/downloads/Quevinsta/home-assistant-top2000/total?label=Releasebestanden%20gedownload&cacheSeconds=3600)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/download-stats.yml)

[Installatie](#installatie) · [Functies](#functies) · [Screenshots](#screenshots) · [Documentatie](#documentatie) · [Downloads](#downloadstatistieken)

<a href="https://ko-fi.com/quevinsta"><img src="documentatie/ko-fi-support.png" width="420" alt="Steun Quevinsta via Ko-fi"></a>

Blij met de integratie? [Steun de ontwikkeling met een kopje koffie](https://ko-fi.com/quevinsta). De integratie blijft gratis.

</div>

Volg de Top 2000 live, ontdek historische noteringen en mis geen nummer uit je eigen stemlijst. Met een eigen Control Center, afzonderlijke dashboardkaarten en automatiseringen voor Home Assistant.

<p align="center">
  <img src="documentatie/screenshots/top2000-in-de-woonkamer.webp" width="460" alt="Top 2000 Control Center in fullscreen op een iPad naast de live-uitzending op televisie"><br>
  <em>De Top 2000 in de woonkamer: de live-uitzending op tv en het Control Center op de iPad.</em>
</p>

## Functies

- **Live:** huidige notering, albumhoes, dj, radioprogramma, countdown, volgende en recent afgespeelde nummers en ranglijstvoortgang. Officiële NPO-noteringen waar beschikbaar.
- **Control Center:** personaliseer desktop, mobiel en fullscreen onafhankelijk. Pas tegelvolgorde, formaat, aantal nummers, spoilervrije modus en feestdagenthema’s aan. Optioneel: eerstvolgend nummer met albumhoes, Music Facts en live statistieken.
- **Companion:** persoonlijke planning en voortgang van je stemlijst en favorieten, met meldingen en kalender.
- **Insights:** zoek in de ranglijst, bekijk historische edities vanaf 1999, artiestenstatistieken, stijgers, dalers, debuten en terugkeerders.
- **Dagplanning:** officiële NPO-uurblokken waar beschikbaar; anders herkenbare schattingen.
- **Home Assistant:** zestien losse dashboardkaarten, sensoren, live radio via mediaspelers, AWTRIX 3/NG en automatiseringsblueprints.
- **Serverbeheer:** officiële lijsten importeren, monitoring, veilige live-simulatie en privacyvriendelijke diagnostiek.

## Installatie

Aanbevolen: **Home Assistant OS** (amd64 of aarch64), met Apps en Marketplace. Geen handmatige YAML nodig voor de basisinstallatie.

### 1. Installeer de Top 2000-app

[![Repository toevoegen](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Installeer en start de app. Het editiejaar volgt standaard de Nederlandse kalender. De officiële ranglijst wordt automatisch gezocht zodra de editie in december beschikbaar komt; handmatige import blijft mogelijk.

### 2. Installeer de integratie

[![Voeg toe aan Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Installeer de integratie, herstart Home Assistant en voeg **Top 2000** toe via Instellingen → Apparaten en diensten. De server-app wordt normaal automatisch gevonden.

### 3. Open het Control Center

Open **Top 2000 Control Center** in de zijbalk en personaliseer het dashboard via **Bewerken**. Toegang voor gewone gebruikers is optioneel via de integratieconfiguratie.

De [uitgebreide handleiding](documentatie/handleiding.md#installatie) bevat ook handmatige installatie, serverconfiguratie en uitleg over het importeren van historische edities.

**Bijwerken:** maak een back-up, update zowel de app als de integratie naar dezelfde versie en herstart Home Assistant. Verwijder bestaande entiteiten niet.

## Screenshots

![Top 2000 Control Center op desktop](documentatie/screenshots/desktop-control-center.png)

*Illustratieve weergave van een eerdere versie.* [Meer screenshots (desktop en mobiel)](documentatie/handleiding.md#screenshots).

## Documentatie

- [Uitgebreide handleiding](documentatie/handleiding.md)
- [Dashboardkaarten](documentatie/dashboardkaarten.md) · [Stemlijsten en meldingen](documentatie/stemlijsten.md)
- [AWTRIX en automatiseringsblueprints](documentatie/handleiding.md#automatiseringsblueprints) · [Alle blueprints](blueprints/automation/quevinsta)
- [Probleemoplossing](documentatie/probleemoplossing.md) · [Privacy en veiligheid](documentatie/privacy.md)
- [Laatste release](https://github.com/Quevinsta/home-assistant-top2000/releases/latest) · [Volledig wijzigingsoverzicht](CHANGELOG.md)

**Let op:** de lokale API heeft geen authenticatie. Laat de hostpoort uitgeschakeld en stel poort 5060 niet bloot aan internet.

## Over het project

Onafhankelijk communityproject van Quevinsta, niet verbonden aan NPO, NPO Radio 2 of Home Assistant. De officiële ranglijst en het officiële logo worden niet als bestanden meegeleverd.

Met dank aan **Erwin Groenhof** voor de historische [Top 2000 Database](https://top2000database.wordpress.com/).

Vragen, suggesties of problemen? [Open een GitHub-issue](https://github.com/Quevinsta/home-assistant-top2000/issues).

## Downloadstatistieken

De badge telt downloads van GitHub-releasebestanden, niet unieke of actieve installaties. Nieuwe HACS-releases bevatten `top2000.zip`; oudere releases zonder ZIP zijn niet meetbaar. Ook updates en herhaalde downloads tellen mee. De afzonderlijk geïnstalleerde Top 2000-server-app telt niet mee in de integratiestatistieken. De [Download statistics-workflow](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/download-stats.yml) registreert dagelijkse totalen en aantallen per versie, maakt onderscheid tussen stabiel en bèta en toont verschillen over 1, 7 en 30 dagen zodra eerdere snapshots beschikbaar zijn. JSON-snapshots blijven 90 dagen beschikbaar. Er wordt geen tracking toegevoegd aan Home Assistant.
