**Nederlands** | [English](stemlijsten.en.md)

# Mijn stemlijst – v1.5.0-beta.2

## Installeren en bijwerken

Maak een back-up van Home Assistant en de appgegevens. Werk eerst de Top 2000-app bij naar 0.4.0-beta.2 en daarna de integratie naar 0.10.0-beta.2. Herstart Home Assistant en vernieuw de browser. Verwijder bestaande entiteiten of configuraties niet.

## Stemlijst importeren

1. Open de webinterface van de Top 2000-app (Serverbeheer).
2. Geef je lijst een herkenbare naam en plak de persoonlijke link uit de officiële NPO-bevestigingsmail. Je kunt ook handmatig invoeren, één regel per nummer: `Artiest | Titel`.
3. Sla de lijst op. Er zijn maximaal 35 nummers per lijst en tien lijsten per installatie.
4. Open Mijn stemlijst in het Control Center (standaard ingeklapt; klik op de titel) of voeg de losse kaart toe aan je dashboard.

De URL wordt niet opgeslagen. De lijsten zijn gedeeld met gebruikers met toegang tot de lokale API en Home Assistant-entiteiten. Houd de API intern en gebruik geen gevoelige lijstnamen.

## Meldingen

Importeer de officiële ranglijst van dezelfde editie zodra die beschikbaar is. Alleen exact gekoppelde nummers komen in aanmerking. Tijdens de live-uitzending genereert de integratie het event `top2000_stemlijst` op 5, 3, 1 en 0 noteringen afstand, maximaal eenmaal per lijst, editie, positie en afstand per integratie-installatie. Afstand 0 betekent nu live. De afstand is geen tijdschatting. Buiten de live-uitzending ontstaan geen echte events.

### Mobiele pushmelding

Maak een nieuwe Home Assistant-automatisering, open de YAML-editor en plak het volledige voorbeeld. Vervang `notify.telefoon_voorbeeld` door de eigen notificatie-entiteit van je telefoon. Selecteer zo nodig de gewenste entiteit via de actie-editor van Home Assistant.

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

Dit voorbeeld ontvangt ook testevents. Voeg `test: false` toe onder `event_data` voor uitsluitend echte events. Voeg eventueel `list_name: Mijn lijst` toe om op één lijst te filteren.

### Telegram

Gebruik dezelfde eventtrigger en kies als actie de Telegram-actie van jouw installatie. Gebruik als bericht bijvoorbeeld `{{ trigger.event.data.artist }} – {{ trigger.event.data.title }} komt eraan!`. Selecteer de gewenste chat in de actie-editor.

### AWTRIX

Gebruik dezelfde eventtrigger en kies als actie je bestaande AWTRIX-notificatieactie of script. Gebruik als tekst `{{ trigger.event.data.artist }} – {{ trigger.event.data.title }}` en stel desgewenst een eigen Top 2000-icoon in. De concrete actie en parameters hangen af van jouw AWTRIX-installatie.

## Testen

Open als beheerder Mijn stemlijst, kies een lijst en afstand (5, 3, 1 of 0) en verstuur een testmelding. De automatisering moet actief zijn en mag testevents niet uitsluiten. Je kunt ook via Ontwikkelaarstools → Gebeurtenissen naar `top2000_stemlijst` luisteren. Testevents bevatten `test: true`, echte events `test: false`. Testen beïnvloedt de deduplicatie van echte meldingen niet.

De bèta is op één Home Assistant-installatie getest. De echte uitzending en ranglijst van 2026 moeten nog worden gevalideerd.

## Persoonlijke voortgang

De kaart `custom:top2000-vote-progress-card` toont per stemlijst het aantal stemmen, exacte matches, dubbelzinnige matches en gepasseerde noteringen. De voortgang is gebaseerd op gepasseerde posities, niet op bewezen uitzendhistorie. Zonder actuele lijst blijft de voortgang onbekend. Afspeeltijden zijn grove schattingen; de bestaande meldingen blijven gebaseerd op de livepositie.
