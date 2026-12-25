<div align="center">

**Nederlands** | [English](README.en.md)

<img src="custom_components/top2000/brand/icon@2x.png" width="120" alt="Top 2000-community-icoon">

# Top 2000 voor Home Assistant

**De lijst der lijsten, rechtstreeks in jouw Home Assistant.**

[![Stabiele release – app en integratie](https://img.shields.io/github/v/release/Quevinsta/home-assistant-top2000?label=app%20%2B%20integratie&cacheSeconds=300)](https://github.com/Quevinsta/home-assistant-top2000/releases/latest)
[![Automatische controles](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/tests.yml)

[![Privacycontrole](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml/badge.svg)](https://github.com/Quevinsta/home-assistant-top2000/actions/workflows/privacy.yml)

[Nieuw in v2.0.6](#nieuw-in-v206) · [Installatie](#installatie) · [Functies](#functies) · [Screenshots](#screenshots) · [Veelgestelde vragen](#veelgestelde-vragen)

</div>

> Onafhankelijk communityproject van Quevinsta. Huidige stabiele versie: [**v2.0.6**](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v2.0.6) voor zowel de app als de integratie. De officiële ranglijst en uurplanning van 2026 zijn beschikbaar. De live-uitzending van 2026 is begonnen.


## Functies

**Live volgen**
- NPO Radio 2-metadata, albumhoes, dj, radioprogramma, countdown en ranglijstvoortgang.
- Volgende en recent afgespeelde nummers (instelbaar van 1–50, standaard 5 en 3), live tijdlijn en spoilervrije weergave.
- Dagplanning met officiële NPO-uurblokken (2026), herkenbare schattingen voor edities zonder planning en testmodus.

**Persoonlijk dashboard**
- Top 2000 Companion voor persoonlijke planning, voortgang en live-labels.
- Aanpasbaar Control Center met afzonderlijke desktop-, mobiele en fullscreenindeling en compacte weergave.
- Zestien losse dashboardkaarten, optionele zijbalk en Home-knop, toegang voor gewone gebruikers.
- Live radio via Home Assistant-mediaspelers, feestdagenthema’s, AWTRIX en automatiseringsblueprints.

**Ranglijsten en statistieken**
- Automatische import van officiële ranglijsten, lokaal ranglijstbeheer en historische noteringen vanaf 1999.
- Ranglijstzoeker, interactieve nummerhistorie, artiestenstatistieken, Insights, stijgers en dalers.
- Persoonlijke stemlijsten, favorieten, meldingen en kalender met officiële uurblokken indien beschikbaar.

**Beheer en betrouwbaarheid**
- Servermonitoring, live-simulatie zonder echte meldingen en privacyvriendelijke diagnostiek.

## Nieuw in v2.0.6

- De officiële NPO Radio 2-playlist levert tijdens de Top 2000 ook de positie in de titel (bijvoorbeeld #1842: Waterloo Sunset). De app gebruikt die expliciete positie voor alle 2.000 nummers bij een actueel, uniek playlistitem en een volledig geladen huidige editie. Nieuws, reclame, tegenstrijdige bevestigde matches en verouderde playlistgegevens krijgen geen nieuwe positie; zonder bruikbare notering blijft de bestaande herkenning beschikbaar. De positie wordt los van de titel verwerkt, ook voor albumhoezen.
- Prince – I Would Die For You wordt gekoppeld aan Prince & The Revolution – I Would Die 4 U wanneer de officiële ranglijst één eenduidige overeenkomst bevat. Exacte matches houden voorrang; verschillende uitvoeringen worden niet automatisch samengevoegd.

### Nieuw in v2.0.5

- 'Recent afgespeeld' vult ontbrekende posities aan vanuit de officiële ranglijst zodra de live voortgang ze heeft gepasseerd. Aanvullingen krijgen het label 'Volgens ranglijst'; de waargenomen live-tijdlijn en herkenningstellers blijven ongewijzigd.
- Taylor Swift-nummers met een ontbrekende Taylor’s Version-vermelding worden herkend als de basistitel eenduidig overeenkomt. Exacte matches houden voorrang.
- Het mobiele Control Center bewaart de zichtbare scrollpositie bij automatische updates. De Companion behoudt de bestaande inhoud terwijl een nieuwe update wordt opgehaald.

### Nieuw in v2.0.4

- De Companion telt stemlijstnummers als afgespeeld zodra de bevestigde ranglijstvoortgang hun positie gepasseerd is, ook wanneer die nummers niet afzonderlijk zijn herkend. Het huidige nummer telt pas mee na bevestigde afronding. De teller blijft beschikbaar bij tijdelijke onderbrekingen; testgegevens en verstreken geplande uitzendtijden tellen niet mee. De afzonderlijke telling van herkende nummers blijft zichtbaar in de details.

### Nieuw in v2.0.3

- Artiesten met een achteraan geplaatst lidwoord (zoals Script, The) worden ook herkend als The Script. De correctie geldt voor ranglijst-, playlist- en albumhoesmatching, met behoud van de controle op unieke matches.

- De volumeregelaar van het Control Center en de losse radiokaart is bedienbaar met het muiswiel (suggestie #20). Scroll boven de schuifregelaar om het volume in stappen van één procentpunt aan te passen; buiten de regelaar blijft scrollen normaal werken.

### Nieuw in v2.0.2

- Een langdurig verschil tussen ICY-radiometadata en de NPO-playlist veroorzaakt niet langer een geforceerde herverbinding. Bij een echte stream- of netwerkfout herstelt de app de verbinding automatisch.
- De instelbare Home-knop is ook in fullscreen beschikbaar. Bij aanklikken wordt fullscreen afgesloten en opent het gekozen Home Assistant-dashboard. Zonder ingesteld dashboardpad blijft de knop verborgen.

### Nieuw in v2.0.1

- Het Control Center en de losse dashboardkaarten bewaren de laatst bevestigde ranglijstpositie en de volgende nummers tijdens tijdelijke onderbrekingen, ook na een herstart.
- Bij radioprogramma, reclame of NOS Journaal wordt het laatst herkende nummer opgenomen in recent afgespeeld. Bij onbekende metadata of verbindingsverlies wordt geen afspeelstatus verzonnen.
- AWTRIX 3 en AWTRIX NG blijven tijdens de live-uitzending een status tonen in plaats van een leeg scherm. Importeer de bijgewerkte AWTRIX-schermblueprint opnieuw en herlaad de automatiseringen.

### Nieuw in v2.0.0

- **Top 2000 Companion:** persoonlijke planning met eerstvolgend stemlijst- of favorietnummer, albumhoes, notering en officieel uurblok waar beschikbaar. Compacte tegel met uitklapbare vervolgnummers en instellingen.
- Kies je stemlijst en favorietenlijst, stel 0–10 extra vervolgnummers in (standaard 3) en bekijk de dagtelling, gekoppelde stemmen en herkende afgeronde nummers. Dubbele noteringen tellen niet dubbel; er wordt geen persoonlijke luistertijd geregistreerd.
- Live-labels bij nummers uit je stemlijst en favorieten, met een waarschuwing binnen vijf noteringen voor een favoriet. Filter de dagplanning op stemlijst, favorieten of beide.
- Companion is optioneel in fullscreen (standaard uit). Desktop behoudt onafhankelijke kolommen met vrij instelbare tegelvolgorde; fullscreen schaalt radioprogramma, Companion, countdown en ranglijstvoortgang binnen de beschikbare ruimte.
- Kies per schermprofiel Normaal of Compact voor het radioprogramma, met dezelfde inhoud. De oorspronkelijke weergave blijft standaard.
- Compacte pictogramknoppen met toegankelijke labels op desktop, mobiel en fullscreen. Servermonitoring opent standaard via een gekleurde statusknop een live bijgewerkt detailvenster; de oorspronkelijke tegel en verbergen blijven per profiel beschikbaar.
- De kerstmuts schaalt mee met het logo en blijft op dezelfde relatieve positie in alle weergaven. Indelingsinstellingen blijven per schermprofiel opgeslagen en exporteerbaar.

### Fullscreenfuncties sinds v1.9.8

- Bewerk je indeling rechtstreeks in fullscreen: een paneel naast een geschaald live voorbeeld toont wijzigingen direct. Opslaan bewaart alleen het fullscreenprofiel; Annuleren herstelt de eerdere indeling.
- Volgende noteringen en recent afgespeeld tonen de bevestigde stijging/daling tegenover de vorige editie. In fullscreen is dit optioneel; spoilervrij verbergt deze informatie. Oudere waarnemingen zonder vergelijkingsdata blijven leeg.

Via **Bewerken → Fullscreen** kun je drie optionele functies afzonderlijk inschakelen: statistieken bij het huidige nummer, stijgers en dalers bij volgende en recent afgespeelde nummers en klikbare nummerinformatie. Klik op een nummer om de bekende noteringen en de grafiek te bekijken. De uitgebreide historie wordt op aanvraag geladen; de bestaande spoilervrije modus verbergt deze functies. Alle opties staan standaard uit.

### Fullscreenfuncties sinds v1.9.7

**Fullscreen op maat en eigen zijbalkiconen.** Personaliseer het Control Center voor je tv of monitor, onafhankelijk van de desktop- en mobiele weergave.

- Vier fullscreenindelingen: Standaard, Lange speellijst, Albumhoes centraal en Compact overzicht.
- Versleep tegels of verplaats ze met pijltjes; kies de zichtbare onderdelen, albumhoes- en tekstgrootte en het aantal volgende en recent afgespeelde nummers.
- Automatisch passend aantal volgende nummers, of stel zelf 1–50 in. Instellingen zijn afzonderlijk opgeslagen en kunnen worden geëxporteerd en geïmporteerd.
- Afzonderlijke TOP 2000 APP- en CC-zijbalkiconen, passend bij het Home Assistant-thema. Het app-icoon vereist de geladen integratie.

Werk zowel de app als de integratie bij en herstart Home Assistant na de integratie-update. De officiële ranglijst en uurplanning van 2026 blijven behouden; opnieuw importeren is niet nodig.

[Release notes](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v2.0.6) · [Volledig wijzigingsoverzicht](CHANGELOG.md) · [Alle releases](https://github.com/Quevinsta/home-assistant-top2000/releases)

**Historische database:** met dank aan **Erwin Groenhof**, maker en beheerder van de [Top 2000 Database](https://top2000database.wordpress.com/). Zijn onafhankelijke archief vormt de bron voor de historische edities vanaf 1999.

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
Open de app, vink de gewenste edities aan en kies **Importeer geselecteerde edities**, of kies **Importeer alle ontbrekende officiële edities** om historische Excel-lijsten (2020–2026) rechtstreeks bij NPO Radio 2 op te halen. Bestaande edities worden overgeslagen. Onder **Geïmporteerde ranglijsten beheren** kun je historische edities na bevestiging verwijderen; de actieve editie is beschermd. Handmatig importeren blijft beschikbaar. Schakel **Nieuwe officiële editie automatisch ophalen** in de app in om de officiële publicatie automatisch te controleren. Na succesvolle import stopt de controle. Het Home Assistant-event `top2000_ranglijst_geimporteerd` bevat `year` en `entry_id` (één keer per editie en integratie).

De officiële editie van 2026 is beschikbaar. Selecteer editiejaar 2026 in de app en importeer de lijst als deze nog niet geladen is. Automatische import accepteert alleen een complete Excel-lijst met 2.000 unieke posities. Een eerder uitgeschakelde import blijft uitgeschakeld. Na succesvolle import verdwijnt de bekendmakingscountdown; editie 2025 blijft als historie bewaard.

Kies **Importeer historische database 1999–2025** om ontbrekende jaren rechtstreeks te downloaden van [Top 2000 Database – Erwin Groenhof](https://top2000database.wordpress.com/). Dit is een onofficieel archief; officiële edities hebben voorrang en het archief wordt nooit de actieve ranglijst. Open nummerinformatie bij Nu op de radio, volgende noteringen, Insights of zoekresultaten.

### 3. Installeer de integratie

[![Voeg toe aan Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Quevinsta&repository=home-assistant-top2000&category=integration)

Klik op de knop om de repository rechtstreeks in je eigen Home Assistant te openen. Bevestig het toevoegen indien gevraagd en kies Installeren. Je kunt de repository ook handmatig toevoegen:

Open Marketplace en voeg deze GitHub-repository toe als aangepaste repository voor een integratie. Installeer Top 2000 en herstart Home Assistant indien gevraagd. Open de integratie en voeg deze toe. De app uit deze repository wordt normaal automatisch gevonden.

### Serveradres handmatig instellen

De integratie probeert de lokale app automatisch te vinden. Start eerst de app en wacht tot deze draait. Als een serveradres wordt gevraagd:

1. Gebruik `http://9ab1dc9c-top2000:5060` voor de gebruikelijke interne installatie.
2. Bij een andere repository of ontwikkelbranch: gebruik de hostnaam uit de informatie van de geïnstalleerde app, met `http://` ervoor en `:5060` erachter.
3. Gebruik bij een bestaande externe server het volledige lokale URL inclusief poort, bijvoorbeeld `http://192.168.1.100:5060` (voorbeeldadres).
4. Controleer bij een foutmelding of de app draait en het adres vanuit Home Assistant bereikbaar is. De webinterface via Ingress is niet het API-adres.

Laat bij de interne app de hostpoort uitgeschakeld. De API is niet geauthenticeerd; stel poort 5060 niet bloot aan het internet.

### 4. Open het Control Center

Open **Top 2000 Control Center** in de zijbalk (beschikbaar voor beheerders). Een beheerder kan via de integratieopties toegang voor gewone gebruikers toestaan. Standaard blijft het paneel alleen voor beheerders. Het paneel gebruikt de automatisch aangemaakte entiteiten, ook wanneer hun ID afwijkt. Bestaande dashboards worden niet overschreven. Probeer de testmodus om de ranglijstweergave te bekijken.

### Control Center in de zijbalk

Vanaf v1.9.7 krijgen de server-app (**Top 2000 App**) en het Control Center afzonderlijke TOP 2000-iconen met APP en CC. De iconen volgen het Home Assistant-thema. Het app-icoon is experimenteel en vereist de geladen integratie; zonder integratie kan het pictogram ontbreken, maar de app blijft beschikbaar via **Instellingen → Apps → Top 2000 → Webinterface openen**. Schakel **Eigen Top 2000-zijbalkicoon gebruiken** uit voor het standaard Control Center-dashboardicoon en vernieuw Home Assistant.

Open **Instellingen → Apparaten en diensten → Top 2000 → Configureren** en schakel **Control Center in de zijbalk tonen** uit. De losse kaarten, sensoren en automatiseringen blijven werken. De optie staat standaard aan en kan altijd opnieuw worden ingeschakeld. Je kunt ook **Control Center ook voor gewone gebruikers tonen** inschakelen. Testmodusbediening in het Control Center blijft voor beheerders; radiobediening volgt de normale Home Assistant-rechten.

### Personaliseer het Control Center

Stel via de integratieopties een optionele Home-knop in met een lokaal dashboardpad, bijvoorbeeld `/dashboard-tablet/home`. Feestdagenthema’s en animaties zijn afzonderlijk uit te schakelen; zet de voorbeeldmodus daarna terug op `auto`. Entiteits-ID’s kunnen op `_2` eindigen wanneer Home Assistant al een gelijknamige entiteit heeft; gebruik de werkelijke ID’s in eigen YAML.

### Fullscreen instellen

1. Open het Control Center en klik op **Bewerken**.
2. Selecteer **Fullscreen** als indeling en kies een van de vier profielen. Kies **Lange speellijst** voor de komende nummers in een hoge rechterkolom.
3. Stel de zichtbaarheid, volgorde en grootte van de tegels en het aantal nummers naar wens in. Bij een eigen volgorde in Lange speellijst plaats je de tegel Volgende nummers als laatste om deze rechts te houden.
4. Klik op **Opslaan** en open **Fullscreen** vanuit de bovenste balk.

De fullscreenmodus is een schermvullende weergave voor een monitor of tv; deze functie cast of streamt het dashboard niet naar een ander apparaat.

### 5. Maak je eigen dashboard (optioneel)

Open Dashboard bewerken → Kaart toevoegen en zoek op **Top 2000**. Kies een van de zestien kaarten. De entiteiten worden automatisch ingevuld waar mogelijk. Zie de [handleiding dashboardkaarten](documentatie/dashboardkaarten.md).

### Live radio gebruiken

Zet **Live radio** aan in het Control Center, kies een beschikbare speaker en druk op **Luisteren**. Via **Speakers instellen** kun je dubbele of ongewenste entiteiten verbergen. **Stop** stopt de gekozen speler (of pauzeert wanneer stoppen niet wordt ondersteund); bij onbekende media wordt om bevestiging gevraagd. Volumeregeling verschijnt alleen wanneer de speler dit ondersteunt. Gebruik het muiswiel boven de volumeschuifregelaar om het volume te wijzigen. De stream wordt rechtstreeks door de mediaspeler afgespeeld; de integratie levert geen video of eigen audioproxy.

## Ondersteunde installaties

| Installatie | Ondersteuning |
| --- | --- |
| Home Assistant OS (amd64/aarch64) | Aanbevolen; app en integratie in de praktijk getest |
| Andere installaties | Niet afzonderlijk getest |

De twee optionele YAML-dashboards staan in `home-assistant/`. Het ingebouwde Control Center vereist geen YAML.

## Bijwerken

Maak eerst een back-up. Werk de server-app bij via Apps en de integratie via Marketplace. Kies overeenkomstige stabiele of betaversies en herstart Home Assistant na de integratie-update. Verwijder de bestaande integratie of entiteiten niet.

Open Serverbeheer → Live-simulatie, nadat een volledige ranglijst is geïmporteerd. Start een veilige oefening met acht scenario’s, zonder echte meldingen of wijzigingen in de radiostatus. De oefening is geen praktijktest van de live-uitzending.

Als je via de bèta hebt getest, werk dan de **stabiele** Top 2000-app bij en configureer de bestaande integratie zo nodig opnieuw naar de stabiele server. De bèta- en stabiele app bewaren ranglijsten en stemlijsten afzonderlijk; gegevens uit de bèta worden niet automatisch overgezet.

### Bètaversies testen (optioneel)

Voeg `https://github.com/Quevinsta/home-assistant-top2000#beta` toe in de appwinkel om **Top 2000 (Beta)** afzonderlijk te installeren wanneer een bèta beschikbaar is. De beta gebruikt `/share/top2000_beta`; de stabiele app gebruikt `/share/top2000`. Laat de hostpoorten uitgeschakeld. Configureer de bestaande integratie opnieuw met de hostnaam van de beta-app en poort 5060; verwijder de integratie of entiteiten niet. De integratie zelf kan niet dubbel worden geïnstalleerd. Importeer ranglijsten en stemlijsten afzonderlijk. Kies bijpassende bètaversies van app en integratie.

## Stemlijsten en meldingen

Open de webinterface van de Top 2000-app, geef een lijst een naam en plak de persoonlijke NPO-link. Handmatige invoer is ook mogelijk (`Artiest | Titel` per regel). Maximaal 35 nummers per lijst, tien lijsten per installatie. De URL wordt niet opgeslagen. Stemlijsten zijn gedeeld met alle gebruikers met toegang tot de lokale API en de Home Assistant-entiteiten; gebruik geen persoonlijke namen als dat ongewenst is. Houd de API-poort intern.

De kaart **Mijn stemlijst** toont koppelingen aan de officiële ranglijst van hetzelfde jaar. Geen exacte match betekent dat het nummer niet automatisch gekoppeld is, niet noodzakelijk dat het ontbreekt. Meldingen zijn events, onafhankelijk van een geopend dashboard. Maak een Home Assistant-automatisering met eventtype `top2000_stemlijst` en eventgegevens `distance: 1` (of 3, 5, 0 voor nu live). Kies zelf een notificatieactie. Elke combinatie van lijst, editie, notering en afstand wordt maximaal eenmaal gemeld per integratie-installatie. Meldingen zijn gebaseerd op de ranglijstvolgorde, geen gegarandeerde uitzendplanning. Testmodus genereert geen echte meldingen. Beheerders kunnen via de stemlijstkaart een expliciet testevent versturen met een gekozen lijst en afstand; `test: true` onderscheidt dit van echte events (`test: false`). Laat de testfilter weg om beide te ontvangen, of filter op `test: false` voor uitsluitend echte meldingen. Het testevent beïnvloedt de deduplicatie niet.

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

### Favorieten
Open **Favorieten** in het Control Center of voeg de losse kaart toe (`custom:top2000-favorites-card`). Maak als beheerder maximaal tien lijsten met ieder maximaal honderd favorieten. Laat de titel leeg om alle nummers van een artiest te volgen. De lijsten worden lokaal per integratie opgeslagen en staan los van de officiële stemlijst. Gebruikers met leesrechten op de integratie kunnen de lijsten bekijken. Importeer de blueprint [Favorietenmelding](blueprints/automation/quevinsta/top2000_favorite_notification.yaml) voor een melding bij 0, 1, 3 of 5 nummers afstand tijdens de echte uitzending.

### Persoonlijke indeling en planning
Bewerk het Control Center om segmenten te verbergen of te verplaatsen. De indeling wordt per gebruiker in de browser opgeslagen. Importeer stemlijsten als nieuwe of bestaande favorietenlijst. De planning toont officiële NPO-uurblokken (2026) indien beschikbaar en anders geschatte tijden en wordt elke vijf minuten vernieuwd zolang deze geopend is. Schakel de standaard uitgeschakelde kalenderentiteit Top 2000 Favorieten in via Instellingen → Apparaten en diensten → Entiteiten. Kalenderitems beslaan het officiële uurblok als dit bekend is; anders zijn ze gemarkeerd als schatting.

- **Companion:** kies de tegel via Bewerken en kies een stemlijst en favorietenlijst onder Meer nummers & instellingen. Tijdens de countdown toont de dagtelling 25 december; tijdens het evenement de actuele dag. Voortgang telt uitsluitend herkende afgeronde stemlijstnummers. In spoilervrij is de tegel verborgen; in fullscreen is hij standaard uit.
- **Servermonitoring:** standaard via de compacte statusknop bovenin (groen, oranje of rood). Per weergave kun je via Bewerken kiezen voor Statusknop, Dashboardtegel of Verbergen.
- **Indeling:** afzonderlijk voor desktop, mobiel en fullscreen, met compacte weergave en export/import van instellingen.
- **Desktop:** kies per hoofdtegel links, midden of rechts en wijzig de volgorde binnen elke kolom. Tegels groeien onafhankelijk in hoogte; de uitklapbare onderdelen blijven onder de drie kolommen. Kies via Bewerken → Desktop de albumhoesgrootte Normaal, Groot of Extra groot.
- **Radioprogramma:** kies via **Bewerken → Formaat radioprogramma** per schermprofiel Normaal (origineel) of Compact. Beide tonen dezelfde informatie; de oorspronkelijke weergave is standaard.
- **Spoilervrij:** verbergt toekomstige nummers, ranglijstzoeken, stemlijsten, favorieten en statistieken in het Control Center. Live-nummers, recente nummers en de tijdlijn blijven zichtbaar. De browser onthoudt de keuze; losse kaarten, sensoren en meldingen veranderen niet.
- **Live tijdlijn:** registreert uitsluitend herkende live-noteringen, ook zonder geopend dashboard (25 per pagina). Testmodus en simulatie vullen de tijdlijn niet.
- **Dagplanning:** 25–31 december, 50 nummers per pagina. Officiële Nederlandse uurblokken voor 2026 worden automatisch geladen met de server-app. De officiële NPO-PDF wordt om de zes uur gecontroleerd; bij een storing blijft de laatst geldige planning beschikbaar. Als er geen officiële planning voor de editie beschikbaar is, worden tijden bij een live-match geschat en elke vijf minuten ververst zolang de planning open is. Exacte minuten zijn niet bekend. Een volledige officiële ranglijst is vereist; meldingen blijven gebaseerd op de livepositie.
- **Fullscreen:** kies via **Bewerken → Fullscreen** een eigen profiel: Standaard, Lange speellijst (rechts over de volledige hoogte), Albumhoes centraal of Compact overzicht. Pas de albumhoes, tekstgrootte, zichtbare kaarten, bovenste balk en aantal volgende/recent afgespeelde nummers aan (1–50, of automatisch passend voor volgende nummers). De instellingen zijn onafhankelijk van desktop en mobiel en worden meegenomen bij export/import. Langere handmatig ingestelde lijsten kunnen binnen hun kaart scrollen; de bediening voor het verlaten van fullscreen blijft zichtbaar. Je kunt ook de volgorde van alle fullscreen-tegels aanpassen via slepen of de pijltjes. Bij een eigen volgorde krijgt de eerste zichtbare tegel de grote bovenste plek; bij Lange speellijst krijgt in een eigen volgorde de laatste zichtbare tegel de hoge rechterkolom. De volgorde wordt afzonderlijk opgeslagen, geëxporteerd en geïmporteerd.

### Extra dashboardkaarten

```yaml
type: custom:top2000-recent-tracks-card
style: top2000
```
Toont standaard drie daadwerkelijk waargenomen, eerder afgespeelde live nummers (instelbaar van 1–50). De geschiedenis wordt centraal per integratie opgeslagen en blijft behouden wanneer het dashboard gesloten is of Home Assistant opnieuw opstart.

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

### Insights

```yaml
type: custom:top2000-insights-card
```

## Automatiseringsblueprints

Importeer de gewenste blueprint via Instellingen → Automatiseringen & scènes → Blauwdrukken → Blauwdruk importeren.

- [AWTRIX-scherm](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_awtrix.yaml)
- [AWTRIX-stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_awtrix_vote.yaml)
- [Stemlijstmelding](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_vote_notification.yaml)
- [Ranglijstimport](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_ranking_notification.yaml)
- [Mijlpaal](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_milestone.yaml)
- [Start van de uitzending](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_start.yaml)
- [Favorietenmelding](blueprints/automation/quevinsta/top2000_favorite_notification.yaml)
- [Favoriet speelt](https://github.com/Quevinsta/home-assistant-top2000/blob/main/blueprints/automation/quevinsta/top2000_vote_actions.yaml)

AWTRIX vereist MQTT in Home Assistant en AWTRIX 3 of AWTRIX NG. Kies in beide AWTRIX-blueprints de firmware (AWTRIX 3 blijft standaard; kies AWTRIX NG voor je TC002). Importeer de bijgewerkte blueprints opnieuw en herlaad automatiseringen. Gebruik de MQTT-prefix uit je klokinstellingen (zonder / aan het einde) en optioneel een reeds geïnstalleerd icoon, bijvoorbeeld `nporadio2`. Kies Now Playing, Countdown, Test en Testmodus van dezelfde Top 2000-integratie; ook entiteiten met een suffix zoals _2 werken. Het scherm ververst elke 30 seconden en verdwijnt bij afloop of uiterlijk 90 seconden na de laatste update; tijdens de uitzending wordt bij ontbrekende muziekmetadata een status getoond. Testmodus toont een herkenbare TEST-aanduiding tijdens de countdown. Op AWTRIX NG (TC002) toont de schermblueprint twee regels: TOP2000 met positie bovenaan in een kleine vaste regel (6 pixels) en artiest – titel onderaan in een grotere regel (10 pixels, scrollt indien nodig). Het grotere NG-lettertype is instelbaar; de countdown gebruikt een smal lettertype voor de leesbaarheid. Met icoon wordt de kop ingekort tot TOP#positie. De countdown toont dagen, uren en minuten (bijv. 17D 22U 07M), waarbij resterende seconden naar de volgende hele minuut worden afgerond. Beide regels worden in hoofdletters weergegeven. Het icoon is standaard uit, maar optioneel in te schakelen. AWTRIX 3 behoudt één regel. Schakel **Aparte kleur onderste regel (NG)** in om de kleur van artiest, titel, countdown en status onafhankelijk van de bovenste regel te kiezen. De bestaande tekstkleur is de kleur van de bovenste regel; stijgers en dalers kleuren dan uitsluitend de bovenste regel, tenzij die optie is uitgeschakeld. Met de afzonderlijke kleur uit (standaard) behouden bestaande automatiseringen hun oorspronkelijke gedrag. Importeer de schermblueprint opnieuw om de opties te krijgen; een app- of integratie-update is niet nodig. De klokhelderheid blijft bewust ongemoeid. Schakel oude eigen Top 2000-klokautomatiseringen uit om dubbele weergave te voorkomen. Stemlijstevents kunnen optioneel op lijstnaam worden gefilterd; hoofdletters, rechte of gebogen apostrofs en extra spaties maken geen verschil. Testmeldingen staan standaard uit. Schakel ze in bij de notificatie- of AWTRIX-stemlijstblueprint om de testknop in het Control Center te gebruiken; kies dezelfde lijst en afstand. De blueprint voor eigen acties reageert uitsluitend op echte uitzendingen. Mijlpaalacties kunnen opnieuw afgaan bij verlies en herstel van dezelfde livenotering. Startacties reageren uitsluitend op de overgang countdown → live.
- Het display reageert direct op sensor- en attribuutwijzigingen, met een extra controle elke 30 seconden.

## Screenshots

Het Control Center past zich automatisch aan de schermbreedte aan. De onderstaande screenshots zijn illustratief en tonen een oudere interface.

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

**Zijn de volgende nummers een radiovoorspelling?** Nee. Buiten de live-uitzending zijn dit volgende noteringen in de historische lijst.

**Waarom zie ik Radioprogramma in plaats van een artiest?** De stream geeft niet voortdurend muziekmetadata door.

**Waarom zie ik de programmanaam in plaats van de huidige dj?** De NPO-programmering bevat niet altijd een presentatornaam. Het ingebouwde Control Center toont dan de programmanaam; het dj-attribuut blijft leeg.

**Waarom is de volgende dj onbekend?** De beschikbare programmering bevat niet altijd een volgende uitzending.

**Kan ik de lijst van 2025 gebruiken?** Ja, als historische editie. Gebruik de volledige editie 2026 voor de actuele ranglijst en officiële planning.

**Waarom zie ik een uurblok en geen exacte minuut?** NPO Radio 2 publiceert de geplande uitzendtijden per uur. De werkelijke uitzendtijd kan afwijken; een ontbrekende officiële planning wordt herkenbaar als schatting weergegeven.

**De server is niet bereikbaar. Wat nu?** Controleer of de app draait. Bekijk de app- en integratielogboeken.

## Privacy en veiligheid

Download privacyvriendelijke **Diagnostiek** via de Top 2000-integratie in Home Assistant of via Serverbeheer → Diagnostiek downloaden. Het Top 2000-rapport bevat alleen vaste technische statusvelden, geen serveradressen, logboeken, namen, nummers, stemlijsten of favorieten. Controleer het volledige downloadbestand vóór delen; Home Assistant kan algemene systeeminformatie toevoegen.

De API op poort 5060 heeft geen authenticatie. Bij nieuwe app-installaties is de hostpoort standaard uitgeschakeld. Stel deze niet rechtstreeks bloot aan het internet. De app haalt openbare radio- en programmagegevens op; albumhoezen worden gezocht via iTunes. Afbeeldingen, waaronder het officiële logo, kunnen rechtstreeks vanaf externe servers in de browser worden geladen. De ranglijst wordt lokaal opgeslagen. De optionele radiobediening gebruikt Home Assistant-mediaspeleracties en bewaart speakerkeuzes lokaal in de browser. Deel geen persoonlijke configuratie of logboeken met gevoelige gegevens in GitHub-issues. De automatische controles op geheimen en historische bestandsnamen zijn geslaagd. De handmatige controle van afbeeldingen en overige persoonlijke gegevens is nog niet afgerond.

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
- [App-documentatie](top2000/DOCS.md)
