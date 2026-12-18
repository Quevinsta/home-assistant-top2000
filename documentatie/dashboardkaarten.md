**Nederlands** | [English](dashboardkaarten.en.md)

# Top 2000-dashboardkaarten (v2.0.0-beta.4)

De integratie levert zeventien losse kaarten. Open Dashboard bewerken → Kaart toevoegen en zoek op Top 2000. Na installatie en herstart vernieuw je de browser. De kaarten worden automatisch geregistreerd; als ze niet verschijnen, voeg als dashboardresource handmatig `/top2000-cards.js?v=2.0.0-beta.4` toe met type JavaScript-module. Voeg deze resource niet dubbel toe.

| Kaart | YAML-type |
| --- | --- |
| Nu op de radio | custom:top2000-now-playing-card |
| Countdown | custom:top2000-countdown-card |
| DJ en programmering | custom:top2000-program-card |
| Ranglijstvoortgang | custom:top2000-progress-card |
| Volgende nummers | custom:top2000-next-tracks-card |
| Servermonitoring | custom:top2000-status-card |
| Testmodus | custom:top2000-test-card |
| Live radio | custom:top2000-radio-card |
| Mijn stemlijst | custom:top2000-votes-card |
| Mijn Top 2000 | custom:top2000-vote-progress-card |
| Ranglijst zoeken | custom:top2000-ranking-card |
| Recent afgespeeld | custom:top2000-recent-tracks-card |
| Stemlijststatistieken | custom:top2000-vote-statistics-card |
| Favorieten | custom:top2000-favorites-card |
| Insights | custom:top2000-insights-card |
| Live tijdlijn | custom:top2000-timeline-card |
| Wrapped | custom:top2000-wrapped-card |

Bij één installatie worden de benodigde entiteiten via hun rol gedetecteerd, ook met een afwijkende entity-ID. Bij meerdere installaties selecteer je de entiteiten expliciet per kaart. Bij het toevoegen van een kaart worden de gevonden entiteiten automatisch ingevuld. De standaardvormgeving sluit aan bij het Control Center; kies `style: theme` om het Home Assistant-thema te gebruiken. De kaart Nu op de radio toont een grotere albumhoes met de notering als badge rechtsonder over de hoes.

De kaarteditor biedt een titel, entiteitskeuze en kaartspecifieke opties. De radio-kaart heeft een vaste voorkeursspeaker en optionele lijst met toegestane speakers in de kaartconfiguratie.

Voorbeeld:

```yaml
type: custom:top2000-now-playing-card
title: Nu op NPO Radio 2
show_cover: true
show_rank: true
```

```yaml
type: custom:top2000-radio-card
speaker: media_player.voorbeeld
speakers:
  - media_player.voorbeeld
```

Het bestaande Control Center blijft beschikbaar. De kaartkiezer en de weergave van Nu op de radio zijn getest op één Home Assistant-installatie. Andere thema’s en installatievarianten zijn niet afzonderlijk getest.

Vanaf v1.3.1 kun je het Control Center via de integratieopties uitschakelen zonder de losse kaarten te verwijderen.

Vanaf v1.3.2 kan de beheerder ook toegang voor gewone gebruikers tot het Control Center inschakelen. Dit wijzigt geen Home Assistant-gebruikersrechten.

Zie de [handleiding stemlijsten en meldingen](stemlijsten.md) voor de nieuwe kaart en testmeldingen.

De voortgangskaart toont per stemlijst genoteerde en gepasseerde nummers. De zoekkaart gebruikt de geladen lijst via Home Assistant; afspeeltijden zijn indicatief. Beide kaarten vereisen de nieuwe beta-app voor tijdschattingen en zoekresultaten.

Ranglijst zoeken toont het resultaatbereik en paginanummer. Vorige en Volgende verschijnen alleen bij meerdere pagina's.


De Live tijdlijn toont alleen waargenomen live-nummers, met 25 per pagina. Simulatie en testmodus vullen de tijdlijn niet.

```yaml
type: custom:top2000-timeline-card
style: top2000
```


Voor de kaarten **Volgende nummers** en **Recent afgespeeld** is `count` instelbaar van 1 tot 50 in de visuele editor of YAML. Standaard zijn dit respectievelijk 5 en 3.

**Wrapped** toont persoonlijke stemlijststatistieken en een algemeen editieoverzicht op basis van de officiële ranglijst, ook vóór de uitzending. Selecteer een stemlijst en kies **Bekijk mijn Wrapped**, of kies **Bekijk demo** met fictieve gegevens. Op de laatste pagina kun je een PNG downloaden, zonder stemlijstnaam of accountgegevens. De technische live-registratie blijft afzonderlijk beschikbaar. De kaart volgt de spoilervrije voorkeur van het Control Center in dezelfde browser.

```yaml
type: custom:top2000-wrapped-card
style: top2000
```
