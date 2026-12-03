<div align="center">

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000 community-icoon">

# Top 2000 voor Home Assistant

**De lijst der lijsten, rechtstreeks in jouw Home Assistant.**

![Integratie](https://img.shields.io/badge/integratie-0.5.11-06434b)
![App](https://img.shields.io/badge/app-0.2.6-e50914)
![Status](https://img.shields.io/badge/status-ontwikkelversie-orange)
[![Automatische controles](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)

[Installatie](#installatie) · [Functies](#functies) · [Screenshots](#screenshots) · [Veelgestelde vragen](#veelgestelde-vragen)

</div>

> Dit is een onafhankelijk Nederlandstalig communityproject. De installatie is in de praktijk getest; de live ranglijstverwerking van 2026 en de definitieve veiligheidscontrole volgen nog.

## Functies

- Actuele artiest, titel en albumhoes van NPO Radio 2.
- Historische notering en tijdens de Top 2000 de actuele ranglijstpositie.
- Volgende vijf noteringen en ranglijstvoortgang.
- Radioprogramma, presentator, uitzendtijden en programmavoortgang.
- Countdown tot 25 december om 00:00 uur.
- Testmodus om het Control Center vooraf te bekijken.
- Automatisch aangemaakte sensoren en een zelfstandig Control Center in de zijbalk.
- Import van officiële XLS- en XLSX-ranglijsten via de beheerpagina.

## Screenshots

Het Control Center past zich automatisch aan de schermbreedte aan. De onderstaande screenshots tonen versie 0.5.9.

### Desktop

**Control Center**

![Control Center op desktop](documentatie/screenshots/desktop-control-center.png)

**Testmodus**

![Control Center in testmodus](documentatie/screenshots/desktop-testmodus.png)

**Beheerpagina voor ranglijstimport**

![Beheerpagina met geïmporteerde ranglijst](documentatie/screenshots/desktop-beheer.png)

### Mobiel

Hieronder zie je de mobiele weergave op een iPhone.

<div align="center">
<table>
<tr>
<th>Control Center</th>
<th>Volgende noteringen</th>
<th>Servermonitoring</th>
</tr>
<tr>
<td><img src="documentatie/screenshots/control-center-mobiel.png" width="240" alt="Countdown, actuele muziek en radioprogramma"></td>
<td><img src="documentatie/screenshots/control-center-noteringen.png" width="240" alt="Volgende vijf historische noteringen"></td>
<td><img src="documentatie/screenshots/control-center-monitoring.png" width="240" alt="Ranglijstvoortgang en servermonitoring"></td>
</tr>
</table>
</div>

De screenshots zijn gemaakt vóór de live Top 2000 van 2026, met de historische ranglijst van 2025.

## Installatie

De aanbevolen route gebruikt Home Assistant OS met Apps en Marketplace. Geen handmatige YAML, Docker-commando's, MQTT of button-card nodig. Gebruik een actuele Home Assistant-versie met ondersteuning voor deze functies. De app ondersteunt amd64 en aarch64.

### 1. Installeer de Top 2000-app

[![Repository toevoegen](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Of open Instellingen → Apps → appwinkel → repositories en voeg deze URL toe:

```
https://github.com/Quevinsta/home-assistant-top2000
```

Installeer Top 2000, start de app en open de webinterface. Controleer het editiejaar in de appconfiguratie.

### 2. Importeer de ranglijst

Download het originele Excel-bestand via [NPO Radio 2](https://www.nporadio2.nl/top2000). Kies in de beheerpagina het juiste editiejaar, selecteer het bestand en klik op **Ranglijst importeren**. Controleer of 2000 / 2000 nummers zijn geladen. De vorige editie kan worden gebruikt zolang de nieuwe nog niet beschikbaar is.

### 3. Installeer de integratie

[![Voeg toe aan Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Klik op de knop om de repository rechtstreeks in je eigen Home Assistant te openen. Bevestig het toevoegen indien gevraagd en kies Installeren. Je kunt de repository ook handmatig toevoegen:

Open Marketplace en voeg deze GitHub-repository toe als aangepaste repository voor een integratie. Installeer Top 2000 en herstart Home Assistant indien gevraagd. Open de integratie en voeg deze toe. De app uit deze repository wordt normaal automatisch gevonden. Bij een externe server kun je het lokale serveradres handmatig invoeren.

### 4. Open het Control Center

Open **Top 2000 Control Center** in de zijbalk (beschikbaar voor beheerders). Het paneel gebruikt de automatisch aangemaakte entiteiten, ook wanneer hun ID afwijkt. Bestaande dashboards worden niet overschreven. Probeer de testmodus om de ranglijstweergave te bekijken.

## Ondersteunde installaties

| Installatie | Ondersteuning |
| --- | --- |
| Home Assistant OS (amd64/aarch64) | Aanbevolen; app en integratie in de praktijk getest |
| Home Assistant Container met zelfstandige Docker-server | Alternatieve route; definitieve praktijktest volgt |
| Andere installaties | Niet afzonderlijk getest |

## Bijwerken

Werk de app bij via Apps en de integratie via Marketplace. Dit zijn afzonderlijke onderdelen met eigen versienummers. Herstart Home Assistant na een integratie-update. Maak voor belangrijke updates een back-up van je configuratie en ranglijst.

## Alternatief: zelfstandige Docker-server

Kloon de repository, open de map `docker` en voer `docker compose up -d --build` uit. Controleer lokaal `http://localhost:5060/health`. Plaats de officiële ranglijst met editiejaar in de bestandsnaam in `docker/data` en herstart de container. Voeg de integratie toe met het lokale adres van de Docker-server. De bestanden in `home-assistant/` blijven beschikbaar voor handmatige configuratie; het uitgebreide YAML-dashboard vereist button-card.

## Veelgestelde vragen

**Waarom zie ik geen rangnummer?** Buiten de live Top 2000 wordt alleen een historische notering getoond wanneer het nummer in de geladen lijst voorkomt.

**Zijn de volgende vijf nummers een radiovoorspelling?** Nee. Buiten de live uitzending zijn dit volgende noteringen in de historische lijst.

**Waarom zie ik Radioprogramma in plaats van een artiest?** De stream geeft niet voortdurend muziekmetadata door.

**Waarom is de volgende DJ onbekend?** De beschikbare programmering bevat niet altijd een volgende uitzending.

**Kan ik de lijst van 2025 gebruiken?** Ja, totdat de editie van 2026 beschikbaar is. Selecteer het juiste editiejaar bij import.

**De server is niet bereikbaar. Wat nu?** Controleer of de app draait. Bekijk de app- en integratielogboeken. Bij een externe Docker-server moet het lokale adres vanuit Home Assistant bereikbaar zijn.

## Privacy en veiligheid

De API op poort 5060 heeft geen authenticatie. Bij nieuwe app-installaties is de hostpoort standaard uitgeschakeld. Stel deze niet rechtstreeks bloot aan internet. De app haalt openbare radio- en programmagegevens op; albumhoezen worden gezocht via iTunes. Afbeeldingen, waaronder het officiële logo, kunnen rechtstreeks vanaf externe servers in de browser worden geladen. De ranglijst wordt lokaal opgeslagen. Deel geen persoonlijke configuratie of logboeken met gevoelige gegevens in GitHub-issues. Een definitieve veiligheidscontrole is nog niet afgerond.

Lees ook de [privacy-informatie](documentatie/privacy.md) en de [handleiding voor probleemoplossing](documentatie/probleemoplossing.md).

## Onafhankelijk project

Dit project is niet verbonden aan of goedgekeurd door NPO, NPO Radio 2 of Home Assistant. Merken, afbeeldingen en ranglijstgegevens blijven eigendom van hun rechthebbenden. De officiële ranglijst en het officiële logo worden niet als bestanden meegeleverd.

Vragen of problemen? Gebruik [GitHub Issues](https://github.com/Quevinsta/home-assistant-top2000/issues). Bekijk ook het [wijzigingsoverzicht](CHANGELOG.md).
