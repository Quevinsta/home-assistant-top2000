<div align="center">

**Nederlands** | [English](README.en.md)

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000 community-icoon">

# Top 2000 voor Home Assistant

**De lijst der lijsten, rechtstreeks in jouw Home Assistant.**

![Integratie](https://img.shields.io/badge/integratie-1.8.0--beta.2-06434b)
![App](https://img.shields.io/badge/app-1.8.0--beta.2-e50914)
[![Release](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=release&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automatische controles](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)

[![Privacycontrole](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)

[Installatie](#installatie) · [Functies](#functies) · [Screenshots](#screenshots) · [Veelgestelde vragen](#veelgestelde-vragen)

</div>

> Dit is een onafhankelijk Nederlandstalig communityproject. Release v1.4.0 introduceert Mijn stemlijst (app 0.3.0, integratie 0.9.2). App en integratie, inclusief de 17 nieuwe entiteiten, zijn getest op een bestaande Home Assistant OS-installatie. De live ranglijstverwerking van 2026 moet nog tijdens de uitzending worden getest.

## In het kort

Volg NPO Radio 2 en de Top 2000 vanuit één Control Center op je telefoon, tablet of computer. Je installeert de app en integratie, importeert zelf de officiële ranglijst en opent het paneel in de zijbalk.

## Nieuw in v1.8.0-beta.2

- Klik op een nummer in de ranglijstzoeker voor een historische grafiek, beste en slechtste bekende notering en grootste stijging en daling. Ontbrekende, niet-genoteerde en dubbelzinnige edities worden onderscheiden.

## Nieuw in v1.8.0-beta.1

**Top 2000 Insights:** klap het onderdeel in het Control Center open en kies een geïmporteerde editie. Bekijk de tien artiesten met de meeste noteringen, decennia en grootste stijgers en dalers ten opzichte van de direct voorgaande editie. Onbekende uitgavejaren worden apart geteld. Werk zowel de integratie als de beta-server-app bij.

## Nieuw in v1.7.0

App en integratie gebruiken voortaan gelijke versienummers. Serverbeheer vernieuwt zonder volledige paginaherlading en behoudt opengeklapte onderdelen en scrollpositie.

Optionele Home-knop: ga naar **Instellingen → Apparaten en diensten → Top 2000 → Configureren**, vul het lokale dashboardpad in (bijvoorbeeld `/dashboard-tablet/home`) en sla op. Laat het veld leeg om de knop te verbergen. Mijn stemlijst blijft ingeklapt bij openen; als de sensor ontbreekt, toont de sectie nu uitleg. Controleer of de app en integratie dezelfde server gebruiken.

Het integratieversienummer komt overeen met de GitHub-release. Het Control Center en de JavaScript-cache gebruiken automatisch het manifestversienummer.

Zeven optionele automatiseringsblueprints, inclusief AWTRIX via MQTT. Ga naar **Instellingen → Automatiseringen & scènes → Blauwdrukken → Blauwdruk importeren** en plak de link van de gewenste blauwdruk. Maak daarna een automatisering op basis van de blauwdruk.

- [AWTRIX-scherm](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix.yaml)
- [AWTRIX-stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_awtrix_vote.yaml)
- [Stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_notification.yaml)
- [Ranglijstimport](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_ranking_notification.yaml)
- [Mijlpaal](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_milestone.yaml)
- [Start uitzending](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_start.yaml)
- [Favoriet speelt](https://github.com/Quevinsta/home-assistant-top2000/blob/beta/blueprints/automation/quevinsta/top2000_vote_actions.yaml)

AWTRIX vereist MQTT in Home Assistant en AWTRIX 3 of AWTRIX NG. Kies in beide AWTRIX-blueprints de firmware (AWTRIX 3 blijft standaard; kies AWTRIX NG voor je TC002). Importeer de bijgewerkte blueprints opnieuw en herlaad automatiseringen. Gebruik de MQTT-prefix uit je klokinstellingen (zonder / aan het einde) en een reeds geïnstalleerd icoon (standaard `nporadio2`). Kies Now Playing, Countdown, Test en Testmodus van dezelfde Top 2000-integratie; ook entiteiten met een suffix zoals _2 werken. Het scherm ververst elke 30 seconden en verdwijnt bij afloop, ongeldige livegegevens of uiterlijk 90 seconden na de laatste update. Testmodus toont een herkenbare TEST-aanduiding tijdens de countdown. Op AWTRIX NG (TC002) toont de schermblueprint twee regels: TOP2000 met positie bovenaan in een kleine vaste regel (6 pixels) en artiest – titel onderaan in een grotere regel (10 pixels, scrollt indien nodig). Het grotere NG-lettertype is instelbaar; de countdown gebruikt een smal lettertype voor de leesbaarheid. Met icoon wordt de kop ingekort tot TOP#positie. De countdown toont dagen, uren en minuten (bijv. 17D 22U 07M), waarbij resterende seconden naar de volgende hele minuut worden afgerond. Beide regels worden in hoofdletters weergegeven. Het icoon is standaard uit, maar optioneel in te schakelen. AWTRIX 3 behoudt één regel. De klokhelderheid blijft bewust ongemoeid. Schakel oude eigen Top 2000-klokautomatiseringen uit om dubbele weergave te voorkomen. Stemlijstevents kunnen optioneel op lijstnaam worden gefilterd; hoofdletters, rechte of gebogen apostrofs en extra spaties maken geen verschil. Testmeldingen staan standaard uit. Schakel ze in bij de notificatie- of AWTRIX-stemlijstblueprint om de testknop in het Control Center te gebruiken; kies dezelfde lijst en afstand. De blueprint voor eigen acties reageert uitsluitend op echte uitzendingen. Mijlpaalacties kunnen opnieuw afgaan bij verlies en herstel van dezelfde live notering. Startacties reageren uitsluitend op de overgang countdown → live. 
- Het display reageert direct op sensor- en attribuutwijzigingen, met een extra controle elke 30 seconden.

## Nieuw in v1.6.0

- Historische edities (2020–huidig) importeren via de app. Vergelijk met vorig jaar en bekijk de beste bekende notering met editiejaar en historie. Oudere edities veranderen de actieve lijst niet. Edities vóór 2020 worden niet geladen; de import ondersteunt ook Excel-bestanden met de kolom NR. (zoals 2020). Ontbrekende jaren worden niet als afwezigheid beschouwd. App 0.5.0 of hoger vereist voor historie.

- Feestdagenthema’s in het Control Center: kerst op 25–26 december, oudjaar op 31 december en Gelukkig Nieuwjaar met vuurwerk en confetti op 1 januari (Nederlandse tijd). Schakel thema’s of animaties afzonderlijk uit via de integratieopties, of bekijk een voorbeeld. Zet het voorbeeld daarna terug op `auto`. 

## Nieuw in v1.5.1

- Duidelijk resultaatbereik en paginanummer bij ranglijst zoeken; navigatie alleen bij meerdere pagina's.

## App 0.4.1

- Versieweergave hersteld: beheerpagina en health-API gebruiken voortaan de versie uit de appconfiguratie.

## Nieuw in v1.5.0

- Persoonlijke stemlijststatistieken en de nieuwe kaart **Mijn Top 2000**.
- Zoek de geladen ranglijst op artiest, titel of positie via het Control Center of de kaart **Ranglijst zoeken** (50 resultaten per pagina).
- Indicatieve afspeeltijden voor de huidige editie: vóór de uitzending gelijkmatig verdeeld over de uitzendperiode, tijdens de uitzending herberekend vanaf de herkende livepositie. Geen officiële uitzendtijden; bij historische lijsten of ontbrekende livegegevens worden geen tijden getoond.
- Apparaatfabrikant: Quevinsta. Bestaande entiteits-ID's blijven behouden.
- App 0.4.0, integratie 0.10.0. Werk beide onderdelen bij; maak eerst een back-up. Zoeken en typen zijn getest op een bestaande installatie; de live-uitzending van 2026 moet nog worden getest.

## Nieuw in v1.4.2

- Uitgebreidere automatische serverdetectie en duidelijke Nederlandse en Engelse configuratie-instructies.

## Nieuw in app 0.3.1

- Laatste contact in de beheerpagina wordt getoond als Nederlandse datum en tijd, zonder microseconden of tijdzonecode.

## Nieuw in v1.4.1

- Mijn stemlijst opent standaard ingeklapt in het Control Center. Klik op de titel om deze uit te klappen.

## Nieuw in v1.4.0 – Mijn stemlijst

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

## Nieuw in v1.3.3

- Browser Mod: geluid automatisch inschakelen na het starten van de radio wanneer de speler gedempt is of interactie vereist.
- Knop Geluid inschakelen als lokale browserinteractie nodig blijft, in beide radiokaarten.
- Android-praktijktest door de community volgt; integratie 0.8.8, app 0.2.8.

## Nieuw in app 0.2.8

- Vernieuwde beheerpagina in de rood-petrolstijl van het Control Center, met Top 2000-logo, radio- en ranglijststatus.
- De bestaande importfunctie en beveiliging blijven behouden.

## Nieuw in v1.3.2

- Optionele toegang tot het Control Center voor gewone ingelogde gebruikers; standaard alleen beheerders.
- Testmodusknop in het paneel blijft alleen zichtbaar voor beheerders; radiobediening volgt bestaande Home Assistant-rechten.
- Integratie 0.8.7; app 0.2.7 (ongewijzigd).

## Eerder toegevoegd in v1.3.1

- Het Control Center is optioneel zichtbaar in de zijbalk via de integratie-instellingen.
- De losse kaarten, sensoren en automatiseringen blijven werken.
- Integratie 0.8.7; app 0.2.7 (ongewijzigd).

## Eerder toegevoegd in v1.3.0

- Acht losse dashboardkaarten voor een eigen dashboardindeling.
- Automatische entiteitsselectie, ook bij afwijkende ID’s zoals `_2`.
- Top 2000-stijl of eigen Home Assistant-thema; grotere albumhoes met noteringsbadge.
- Visuele kaarteditor en optionele speakerkeuze.
- Integratie 0.8.3, app 0.2.7 (ongewijzigd).

Zie de [handleiding dashboardkaarten](documentatie/dashboardkaarten.md) voor alle kaarten en instellingen.

## Eerder toegevoegd in v1.2.0

- Optionele live radiobediening in het Control Center: NPO Radio 2 afspelen, stoppen en volume regelen via beschikbare Home Assistant-mediaspelers.
- Kies welke speakers zichtbaar zijn; voorkeuren blijven per browser bewaard.
- Herkenning van de stream bij Sonos en Music Assistant; bij onbekende media vraagt stoppen om bevestiging.
- Integratie 0.7.4, app 0.2.7 (ongewijzigd). Radiobediening getest op één installatie.

## Eerder toegevoegd in v1.1.1

De testmodus wordt automatisch uitgeschakeld tijdens de live-uitzending. De testknop verdwijnt en inschakelen via Home Assistant wordt geblokkeerd. De automatische simulatietests zijn geslaagd; de echte liveovergang is nog niet getest.

## Eerder toegevoegd in v1.1.0

De integratie voegt 11 sensoren, 4 binaire sensoren en 2 afbeeldingsentiteiten toe onder het Top 2000-apparaat. De bestaande entiteiten en unieke ID's blijven behouden. Entiteits-ID's kunnen per installatie verschillen. De ranglijstcontrole gebruikt ook de lokale health-API; er zijn geen extra NPO-verzoeken nodig.

| Type | Entiteiten |
| --- | --- |
| Sensoren | Artiest, titel, DJ, programma, volgende DJ, positie, lijstjaar, voortgang |
| Diagnostiek | Laatste contact, matchbetrouwbaarheid, API-fout |
| Binaire sensoren | Verbonden, live, ranglijstmatch, ranglijst gereed |
| Afbeeldingen | Albumhoes, programma |

**Waarom eindigt een entiteits-ID op `_2`?** Home Assistant voorkomt dubbele ID's wanneer bijvoorbeeld oude REST-sensoren nog bestaan. Het ingebouwde Control Center gebruikt de werkelijke ID's. Pas eventuele eigen YAML aan de ID's van jouw installatie aan.

## Eerder toegevoegd in v1.0.1

- Verbeterde verwerking van presentatornamen, ook bij meerdere presentatoren.
- Het Control Center toont de programmanaam wanneer de DJ-naam ontbreekt, zonder dubbele programmanaam.
- Bestaande sensoren en attributen blijven behouden.
- App 0.2.7 en integratie 0.5.12.

Bekijk de [release notes](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v1.0.1) voor meer informatie.

## Functies

- Actuele artiest, titel en albumhoes van NPO Radio 2.
- Optionele live audio via Home Assistant-mediaspelers.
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

Je hebt Home Assistant OS met Apps en Marketplace nodig. Geen handmatige YAML, Docker-commando's, MQTT of button-card nodig. Gebruik een actuele Home Assistant-versie met ondersteuning voor deze functies. De app ondersteunt amd64 en aarch64.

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

Open Marketplace en voeg deze GitHub-repository toe als aangepaste repository voor een integratie. Installeer Top 2000 en herstart Home Assistant indien gevraagd. Open de integratie en voeg deze toe. De app uit deze repository wordt normaal automatisch gevonden.

### Serveradres handmatig instellen / Manual server setup

De integratie probeert de lokale app automatisch te vinden. Start eerst de app en wacht tot deze draait. Als een serveradres wordt gevraagd:

1. Gebruik `http://9ab1dc9c-top2000:5060` voor de gebruikelijke interne installatie.
2. Bij een andere repository of ontwikkelbranch: gebruik de hostnaam uit de informatie van de geïnstalleerde app, met `http://` ervoor en `:5060` erachter.
3. Gebruik bij een bestaande externe server het volledige lokale URL-adres inclusief poort, bijvoorbeeld `http://192.168.1.100:5060` (voorbeeldadres).
4. Controleer bij een foutmelding of de app draait en het adres vanuit Home Assistant bereikbaar is. De webinterface via Ingress is niet het API-adres.

Laat bij de interne app de hostpoort uitgeschakeld. De API is niet geauthenticeerd; stel poort 5060 niet bloot aan internet.

**English:** Start the Top 2000 app before adding the integration. If automatic detection fails, enter `http://9ab1dc9c-top2000:5060` or use the installed app's actual internal hostname with port 5060. For an existing external server, enter its full local URL including the port. Do not use the Ingress URL or expose the API to the internet.

### 4. Open het Control Center

Open **Top 2000 Control Center** in de zijbalk (beschikbaar voor beheerders). Vanaf v1.3.2 kan een beheerder via de integratieopties toegang voor gewone gebruikers toestaan. Standaard blijft het paneel alleen voor beheerders. Het paneel gebruikt de automatisch aangemaakte entiteiten, ook wanneer hun ID afwijkt. Bestaande dashboards worden niet overschreven. Probeer de testmodus om de ranglijstweergave te bekijken.

### Control Center in de zijbalk verbergen (v1.3.1)

Open **Instellingen → Apparaten en diensten → Top 2000 → Configureren** en schakel **Control Center in de zijbalk tonen** uit. De losse kaarten, sensoren en automatiseringen blijven werken. De optie staat standaard aan en kan altijd opnieuw worden ingeschakeld. Vanaf v1.3.2 kun je ook **Control Center ook voor gewone gebruikers tonen** inschakelen. Testmodusbediening in het Control Center blijft voor beheerders; radiobediening volgt de normale Home Assistant-rechten.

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

Maak een back-up. Werk de beta-app bij naar 1.8.0-beta.2 via Apps en kies v1.8.0-beta.2 via Marketplace. Verwijder de bestaande installatie of entiteiten niet. Dit blijven afzonderlijke onderdelen met gelijke releaseversies. Herstart Home Assistant na een integratie-update. Maak voor belangrijke updates een back-up van je configuratie en ranglijst.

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

## Vaste beta-app

Voeg `https://github.com/Quevinsta/home-assistant-top2000#beta` toe in de appwinkel. Installeer **Top 2000 (Beta)** afzonderlijk. De beta gebruikt `/share/top2000_beta`; de stabiele app gebruikt `/share/top2000`. Beide kunnen tegelijk draaien met de standaard uitgeschakelde hostpoort. Als externe toegang nodig is, kies verschillende hostpoorten. Gebruik de interne hostnaam van de beta-app met poort 5060 in de integratie. De integratie zelf is één installatie per Home Assistant; wissel de serververbinding om te testen. Importeer ranglijsten en stemlijsten afzonderlijk in de beta; bestaande stabiele bestanden worden niet gewijzigd. Automatische updates voor de beta komen voortaan via deze vaste branch.

### Server wisselen zonder herinstallatie
Ga naar Instellingen → Apparaten en diensten → Top 2000 → Opnieuw configureren. Kies Stabiel, Beta of Extern/handmatig. Bestaande entiteits-ID’s en opties blijven behouden. Importeer lijsten afzonderlijk in de beta-app.

### Officiële ranglijsten ophalen
Open de app, vink gewenste edities aan en kies **Importeer geselecteerde edities**, of kies **Importeer alle ontbrekende edities** om historische Excel-lijsten (2020–2025) rechtstreeks bij NPO Radio 2 op te halen. Bestaande edities worden overgeslagen. Onder **Geïmporteerde ranglijsten beheren** kun je historische edities na bevestiging verwijderen; de actieve editie is beschermd. Handmatig importeren blijft beschikbaar. Schakel **Nieuwe officiële editie automatisch ophalen** in de app in om maximaal elke zes uur de officiële publicatie te controleren. Na succesvolle import stopt de controle. Het Home Assistant-event `top2000_ranglijst_geimporteerd` bevat `year` en `entry_id` (één keer per editie en integratie).




