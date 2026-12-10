<div align="center">

**Nederlands** | [English](README.en.md)

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000 community-icoon">

# Top 2000 voor Home Assistant

**De lijst der lijsten, rechtstreeks in jouw Home Assistant.**

![Integratie](https://img.shields.io/badge/integratie-1.8.0--beta.7-06434b)
![App](https://img.shields.io/badge/app-1.8.0--beta.7-e50914)
[![Release](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=release&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automatische controles](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)

[![Privacycontrole](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)

[Installatie](#installatie) · [Functies](#functies) · [Screenshots](#screenshots) · [Veelgestelde vragen](#veelgestelde-vragen)

</div>

> Onafhankelijk communityproject van Quevinsta. Stabiel: **v1.7.0**. Deze branch bevat **v1.8.0-beta.7**. De live-uitzending van 2026 is nog niet in de praktijk getest.

**Historische database:** met dank aan **Erwin Groenhof**, maker en beheerder van de [Top 2000 Database](https://top2000database.wordpress.com/). Zijn onafhankelijke archief vormt de bron voor de historische edities vanaf 1999.

## Functies

- Live NPO Radio 2-metadata, albumhoes, DJ en programma.
- Countdown, testmodus, live ranglijst en volgende vijf noteringen.
- Historische ranglijsten vanaf 1999 (optioneel archief), stijgers/dalers en beste bekende notering.
- Ranglijstzoeker, indicatieve afspeeltijden en persoonlijke stemlijsten met meldingen.
- Optionele radiobediening via Home Assistant-mediaspelers.
- Elf dashboardkaarten, optionele zijbalk, Home-knop en toegang voor gewone gebruikers.
- Feestdagenthema’s, AWTRIX-schermen en zeven automatiseringsblueprints.
- Automatisch ophalen van officiële ranglijsten en lokaal ranglijstbeheer.
- Insights per editie en uitklapbare nummerhistorie.

## Nieuw

- **v1.8.0-beta.7:** Favorietenlijsten voor nummers en artiesten, een losse kaart en meldingen.
- **v1.8.0-beta.6:** Artiestenstatistieken bij Nu op de radio: unieke nummers, beste bekende notering en noteringen per geladen editie.
- **v1.8.0-beta.5:** Insights hersteld, grafieklabels en behoud van uitklapstatus.
- **v1.8.0-beta.4:** Overzichtelijke statistiektegels en rode historische grafiek.
- **v1.8.0-beta.3:** Nummerdetails direct openen en optionele historische database 1999–2025.
- **v1.8.0-beta.2:** Interactieve nummerhistorie met grafiek en uiterste noteringen.
- **v1.8.0-beta.1:** Insights per editie, artiesten, decennia en ranglijstbewegingen.
- **v1.7.0:** Automatiseringsblueprints, AWTRIX, verbeterd serverbeheer, gelijke versienummers en optionele Home-knop.

[Volledig wijzigingsoverzicht](CHANGELOG.md) · [Alle releases](https://github.com/Quevinsta/home-assistant-top2000/releases)

## Installatie

Je hebt Home Assistant OS met Apps en Marketplace nodig. Voor de basisinstallatie is geen handmatige YAML, Docker, MQTT of button-card nodig. MQTT is alleen nodig voor AWTRIX. Gebruik een actuele Home Assistant-versie met ondersteuning voor deze functies. De app ondersteunt amd64 en aarch64.

### 1. Installeer de Top 2000-app

[![Repository toevoegen](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FQuevinsta%2Fhome-assistant-top2000)

Of open Instellingen → Apps → appwinkel → repositories en voeg deze URL toe:

```
https://github.com/Quevinsta/home-assistant-top2000
```

Installeer Top 2000, start de app en open de webinterface. Controleer het editiejaar in de appconfiguratie.

### 2. Laad de ranglijst

Open de webinterface van de app. Vink de gewenste edities aan om ze direct bij NPO Radio 2 op te halen, of upload handmatig het officiële XLS/XLSX-bestand voor het juiste jaar. Controleer 2000 / 2000 nummers. De vorige editie blijft bruikbaar totdat de nieuwe verschijnt.

### Officiële ranglijsten ophalen
Open de app, vink gewenste edities aan en kies **Importeer geselecteerde edities**, of kies **Importeer alle ontbrekende officiële edities** om historische Excel-lijsten (2020–2025) rechtstreeks bij NPO Radio 2 op te halen. Bestaande edities worden overgeslagen. Onder **Geïmporteerde ranglijsten beheren** kun je historische edities na bevestiging verwijderen; de actieve editie is beschermd. Handmatig importeren blijft beschikbaar. Schakel **Nieuwe officiële editie automatisch ophalen** in de app in om maximaal elke zes uur de officiële publicatie te controleren. Na succesvolle import stopt de controle. Het Home Assistant-event `top2000_ranglijst_geimporteerd` bevat `year` en `entry_id` (één keer per editie en integratie).

Kies **Importeer historische database 1999–2025** om ontbrekende jaren rechtstreeks te downloaden van [Top 2000 Database – Erwin Groenhof](https://top2000database.wordpress.com/). Dit is een onofficieel archief; officiële edities hebben voorrang en het archief wordt nooit de actieve ranglijst. Open nummerinformatie bij Nu op de radio, volgende noteringen, Insights of zoekresultaten.

### 3. Installeer de integratie

[![Voeg toe aan Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Klik op de knop om de repository rechtstreeks in je eigen Home Assistant te openen. Bevestig het toevoegen indien gevraagd en kies Installeren. Je kunt de repository ook handmatig toevoegen:

Open Marketplace en voeg deze GitHub-repository toe als aangepaste repository voor een integratie. Installeer Top 2000 en herstart Home Assistant indien gevraagd. Open de integratie en voeg deze toe. De app uit deze repository wordt normaal automatisch gevonden.

### Serveradres handmatig instellen

De integratie probeert de lokale app automatisch te vinden. Start eerst de app en wacht tot deze draait. Als een serveradres wordt gevraagd:

1. Gebruik `http://9ab1dc9c-top2000:5060` voor de gebruikelijke interne installatie.
2. Bij een andere repository of ontwikkelbranch: gebruik de hostnaam uit de informatie van de geïnstalleerde app, met `http://` ervoor en `:5060` erachter.
3. Gebruik bij een bestaande externe server het volledige lokale URL-adres inclusief poort, bijvoorbeeld `http://192.168.1.100:5060` (voorbeeldadres).
4. Controleer bij een foutmelding of de app draait en het adres vanuit Home Assistant bereikbaar is. De webinterface via Ingress is niet het API-adres.

Laat bij de interne app de hostpoort uitgeschakeld. De API is niet geauthenticeerd; stel poort 5060 niet bloot aan internet.

### 4. Open het Control Center

Open **Top 2000 Control Center** in de zijbalk (beschikbaar voor beheerders). kan een beheerder via de integratieopties toegang voor gewone gebruikers toestaan. Standaard blijft het paneel alleen voor beheerders. Het paneel gebruikt de automatisch aangemaakte entiteiten, ook wanneer hun ID afwijkt. Bestaande dashboards worden niet overschreven. Probeer de testmodus om de ranglijstweergave te bekijken.

### Control Center in de zijbalk verbergen

Open **Instellingen → Apparaten en diensten → Top 2000 → Configureren** en schakel **Control Center in de zijbalk tonen** uit. De losse kaarten, sensoren en automatiseringen blijven werken. De optie staat standaard aan en kan altijd opnieuw worden ingeschakeld. kun je ook **Control Center ook voor gewone gebruikers tonen** inschakelen. Testmodusbediening in het Control Center blijft voor beheerders; radiobediening volgt de normale Home Assistant-rechten.

### Personaliseer het Control Center

Stel via de integratieopties een optionele Home-knop in met een lokaal dashboardpad, bijvoorbeeld `/dashboard-tablet/home`. Feestdagenthema’s en animaties zijn afzonderlijk uit te schakelen; zet de voorbeeldmodus daarna terug op `auto`. Entiteits-ID’s kunnen op `_2` eindigen wanneer Home Assistant al een gelijknamige entiteit heeft; gebruik de werkelijke ID’s in eigen YAML.

### 5. Maak je eigen dashboard (optioneel)

Open Dashboard bewerken → Kaart toevoegen en zoek op **Top 2000**. Kies een van de elf kaarten. De entiteiten worden automatisch ingevuld waar mogelijk. Zie de [handleiding dashboardkaarten](documentatie/dashboardkaarten.md).

### Live radio gebruiken

Zet **Live radio** aan in het Control Center, kies een beschikbare speaker en druk op **Luisteren**. Via **Speakers instellen** kun je dubbele of ongewenste entiteiten verbergen. **Stop** stopt de gekozen speler (of pauzeert wanneer stoppen niet wordt ondersteund); bij onbekende media wordt om bevestiging gevraagd. Volumeregeling verschijnt alleen wanneer de speler dit ondersteunt. De stream wordt rechtstreeks door de mediaspeler afgespeeld; de integratie levert geen video of eigen audioproxy.

## Ondersteunde installaties

| Installatie | Ondersteuning |
| --- | --- |
| Home Assistant OS (amd64/aarch64) | Aanbevolen; app en integratie in de praktijk getest |
| Andere installaties | Niet afzonderlijk getest |

De twee optionele YAML-dashboards staan in `home-assistant/`. Het ingebouwde Control Center vereist geen YAML.

## Bijwerken

Maak eerst een back-up. Werk de server-app bij via Apps en de integratie via Marketplace. Kies overeenkomstige stabiele of betaversies en herstart Home Assistant na de integratie-update. Verwijder de bestaande integratie of entiteiten niet.

## Stemlijsten en meldingen

Open de webinterface van de Top 2000-app, geef een lijst een naam en plak de persoonlijke NPO-link. Handmatige invoer is ook mogelijk (Artiest | Titel per regel). Maximaal 35 nummers per lijst, tien lijsten per installatie. De URL wordt niet opgeslagen. Stemlijsten zijn gedeeld met alle gebruikers met toegang tot de lokale API en de Home Assistant-entiteiten; gebruik geen persoonlijke namen als dat ongewenst is. Houd de API-poort intern.

De nieuwe kaart Mijn stemlijst toont koppelingen aan de officiële ranglijst van hetzelfde jaar. Geen exacte match betekent dat het nummer niet automatisch gekoppeld is, niet noodzakelijk dat het ontbreekt. Meldingen zijn events, onafhankelijk van een geopend dashboard. Maak een Home Assistant-automatisering met eventtype `top2000_stemlijst` en eventgegevens `distance: 1` (of 3, 5, 0 voor nu live). Kies zelf een notificatieactie. Elke combinatie van lijst, editie, notering en afstand wordt maximaal eenmaal gemeld per integratie-installatie. Meldingen zijn gebaseerd op de ranglijstvolgorde, geen gegarandeerde uitzendplanning. Testmodus genereert geen echte meldingen. Beheerders kunnen via de stemlijstkaart een expliciet testevent versturen met een gekozen lijst en afstand; `test: true` onderscheidt dit van echte events (`test: false`). Laat de testfilter weg om beide te ontvangen, of filter op `test: false` voor uitsluitend echte meldingen. Het testevent beïnvloedt de deduplicatie niet.

### Voorbeeld: pushmelding via Home Assistant

Maak een automatisering in de YAML-editor en vervang `notify.telefoon_voorbeeld` door de eigen notificatie-entiteit. Dit voorbeeld meldt het eerstvolgende nummer uit je stemlijst en ontvangt ook testmeldingen.

```yaml
alias: Top 2000 - Mijn stemlijst
description: Meld wanneer een gekozen nummer het volgende nummer is
triggers:
  - trigger: event
    event_type: top2000_stemlijst
    event_data:
      distance: 1
conditions: []
actions:
  - action: notify.send_message
    target:
      entity_id: notify.telefoon_voorbeeld
    data:
      title: "Top 2000 – jouw nummer komt eraan!"
      message: >-
        {{ trigger.event.data.artist }} – {{ trigger.event.data.title }}
        (positie {{ trigger.event.data.position | default('onbekend', true) }})
        uit {{ trigger.event.data.list_name }}.
mode: queued
```

Voeg `test: false` toe onder `event_data` als je uitsluitend echte meldingen wilt ontvangen.

Zie de [handleiding stemlijsten en meldingen](documentatie/stemlijsten.md) voor installatie, testen en automatiseringsvoorbeelden.

## Automatiseringsblueprints

Importeer de gewenste blueprint via Instellingen → Automatiseringen & scènes → Blauwdrukken → Blauwdruk importeren.

- [AWTRIX-scherm](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix.yaml)
- [AWTRIX-stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix_vote.yaml)
- [Stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_notification.yaml)
- [Ranglijstimport](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_ranking_notification.yaml)
- [Mijlpaal](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_milestone.yaml)
- [Start uitzending](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_start.yaml)
- [Favoriet speelt](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_actions.yaml)

AWTRIX vereist MQTT in Home Assistant en AWTRIX 3 of AWTRIX NG. Kies in beide AWTRIX-blueprints de firmware (AWTRIX 3 blijft standaard; kies AWTRIX NG voor je TC002). Importeer de bijgewerkte blueprints opnieuw en herlaad automatiseringen. Gebruik de MQTT-prefix uit je klokinstellingen (zonder / aan het einde) en optioneel een reeds geïnstalleerd icoon, bijvoorbeeld `nporadio2`. Kies Now Playing, Countdown, Test en Testmodus van dezelfde Top 2000-integratie; ook entiteiten met een suffix zoals _2 werken. Het scherm ververst elke 30 seconden en verdwijnt bij afloop, ongeldige livegegevens of uiterlijk 90 seconden na de laatste update. Testmodus toont een herkenbare TEST-aanduiding tijdens de countdown. Op AWTRIX NG (TC002) toont de schermblueprint twee regels: TOP2000 met positie bovenaan in een kleine vaste regel (6 pixels) en artiest – titel onderaan in een grotere regel (10 pixels, scrollt indien nodig). Het grotere NG-lettertype is instelbaar; de countdown gebruikt een smal lettertype voor de leesbaarheid. Met icoon wordt de kop ingekort tot TOP#positie. De countdown toont dagen, uren en minuten (bijv. 17D 22U 07M), waarbij resterende seconden naar de volgende hele minuut worden afgerond. Beide regels worden in hoofdletters weergegeven. Het icoon is standaard uit, maar optioneel in te schakelen. AWTRIX 3 behoudt één regel. De klokhelderheid blijft bewust ongemoeid. Schakel oude eigen Top 2000-klokautomatiseringen uit om dubbele weergave te voorkomen. Stemlijstevents kunnen optioneel op lijstnaam worden gefilterd; hoofdletters, rechte of gebogen apostrofs en extra spaties maken geen verschil. Testmeldingen staan standaard uit. Schakel ze in bij de notificatie- of AWTRIX-stemlijstblueprint om de testknop in het Control Center te gebruiken; kies dezelfde lijst en afstand. De blueprint voor eigen acties reageert uitsluitend op echte uitzendingen. Mijlpaalacties kunnen opnieuw afgaan bij verlies en herstel van dezelfde live notering. Startacties reageren uitsluitend op de overgang countdown → live. 
- Het display reageert direct op sensor- en attribuutwijzigingen, met een extra controle elke 30 seconden.

## Vaste beta-app

Voeg `https://github.com/Quevinsta/home-assistant-top2000#beta` toe in de appwinkel. Installeer **Top 2000 (Beta)** afzonderlijk. De beta gebruikt `/share/top2000_beta`; de stabiele app gebruikt `/share/top2000`. Beide kunnen tegelijk draaien met de standaard uitgeschakelde hostpoort. Als externe toegang nodig is, kies verschillende hostpoorten. Gebruik de interne hostnaam van de beta-app met poort 5060 in de integratie. De integratie zelf is één installatie per Home Assistant; wissel de serververbinding om te testen. Importeer ranglijsten en stemlijsten afzonderlijk in de beta; bestaande stabiele bestanden worden niet gewijzigd. Automatische updates voor de beta komen voortaan via deze vaste branch.

### Server wisselen zonder herinstallatie
Ga naar Instellingen → Apparaten en diensten → Top 2000 → Opnieuw configureren. Kies Stabiel, Beta of Extern/handmatig. Bestaande entiteits-ID’s en opties blijven behouden. Importeer lijsten afzonderlijk in de beta-app.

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

## Veelgestelde vragen

**Waarom zie ik geen rangnummer?** Buiten de live Top 2000 wordt alleen een historische notering getoond wanneer het nummer in de geladen lijst voorkomt.

**Zijn de volgende vijf nummers een radiovoorspelling?** Nee. Buiten de live uitzending zijn dit volgende noteringen in de historische lijst.

**Waarom zie ik Radioprogramma in plaats van een artiest?** De stream geeft niet voortdurend muziekmetadata door.

**Waarom zie ik de programmanaam in plaats van de huidige DJ?** De NPO-programmering bevat niet altijd een presentatornaam. Sinds v1.0.1 toont het ingebouwde Control Center dan de programmanaam; het DJ-attribuut blijft leeg.

**Waarom is de volgende DJ onbekend?** De beschikbare programmering bevat niet altijd een volgende uitzending.

**Kan ik de lijst van 2025 gebruiken?** Ja, totdat de editie van 2026 beschikbaar is. Selecteer het juiste editiejaar bij import.

**De server is niet bereikbaar. Wat nu?** Controleer of de app draait. Bekijk de app- en integratielogboeken.

## Privacy en veiligheid

De API op poort 5060 heeft geen authenticatie. Bij nieuwe app-installaties is de hostpoort standaard uitgeschakeld. Stel deze niet rechtstreeks bloot aan internet. De app haalt openbare radio- en programmagegevens op; albumhoezen worden gezocht via iTunes. Afbeeldingen, waaronder het officiële logo, kunnen rechtstreeks vanaf externe servers in de browser worden geladen. De ranglijst wordt lokaal opgeslagen. De optionele radiobediening gebruikt Home Assistant-mediaspeleracties en bewaart speakerkeuzes lokaal in de browser. Deel geen persoonlijke configuratie of logboeken met gevoelige gegevens in GitHub-issues. De automatische controles op geheimen en historische bestandsnamen zijn geslaagd. De handmatige controle van afbeeldingen en overige persoonlijke gegevens is nog niet afgerond.

Lees ook de [privacy-informatie](documentatie/privacy.md) en de [handleiding voor probleemoplossing](documentatie/probleemoplossing.md).

## Onafhankelijk project

Dit project is niet verbonden aan of goedgekeurd door NPO, NPO Radio 2 of Home Assistant. Merken, afbeeldingen en ranglijstgegevens blijven eigendom van hun rechthebbenden. De officiële ranglijst en het officiële logo worden niet als bestanden meegeleverd.

Vragen of problemen? Gebruik [GitHub Issues](https://github.com/Quevinsta/home-assistant-top2000/issues). Bekijk ook het [wijzigingsoverzicht](CHANGELOG.md).


## Documentatie

- [Dashboard](documentatie/dashboard.md)
- [Dashboardkaarten](documentatie/dashboardkaarten.md)
- [Integratie](documentatie/integratie.md)
- [Marketplace](documentatie/marketplace.md)
- [Stemlijsten en meldingen](documentatie/stemlijsten.md)
- [Privacy en veiligheid](documentatie/privacy.md)
- [Probleemoplossing](documentatie/probleemoplossing.md)
- [Ontwikkelplan](documentatie/ontwikkelplan.md)
- [Testplan](documentatie/testplan.md)
- [Eerste release](documentatie/release-v1.0.0.md)
- [App-documentatie](top2000/DOCS.md)


### Favorieten (beta 7)
Open **Favorieten** in het Control Center of voeg de losse kaart toe (`custom:top2000-favorites-card`). Maak als beheerder maximaal tien lijsten met ieder maximaal honderd favorieten. Laat de titel leeg om alle nummers van een artiest te volgen. De lijsten worden lokaal per integratie opgeslagen en staan los van de officiële stemlijst. Gebruikers met leesrechten op de integratie kunnen de lijsten bekijken. Importeer de blueprint [Favorietenmelding](blueprints/automation/quevinsta/top2000_favorite_notification.yaml) voor een melding bij 0, 1, 3 of 5 nummers afstand tijdens de echte uitzending.

## Beta 8 – persoonlijke indeling en planning
Bewerk het Control Center om segmenten te verbergen of te verplaatsen. De indeling wordt per gebruiker in de browser opgeslagen. Importeer stemlijsten als nieuwe of bestaande favorietenlijst. De planning toont geschatte tijden en wordt elke vijf minuten vernieuwd zolang deze geopend is. Schakel de standaard uitgeschakelde kalenderentiteit Top 2000 Favorieten in via Instellingen → Apparaten en diensten → Entiteiten. Kalenderitems zijn schattingen, geen officiële uitzendtijden.


### Extra dashboardkaarten (1.8.0-beta.15)

```yaml
type: custom:top2000-recent-tracks-card
style: top2000
```
Toont maximaal drie waargenomen live nummers; de geschiedenis wordt lokaal in de browser opgeslagen.

```yaml
type: custom:top2000-vote-statistics-card
style: top2000
```
Toont noteringen en, indien beschikbaar, stijgers en dalers.

```yaml
type: custom:top2000-countdown-card
hide_during_live: true
```
Verbergt de kaart zelf tijdens de livefase; de dashboardindeling kan afhankelijk van de gebruikte layout een lege ruimte behouden.
