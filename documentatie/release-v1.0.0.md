**Nederlands** | [English](release-v1.0.0.en.md)

# Top 2000 voor Home Assistant – V1.0.0

**Gepubliceerd op 4 december 2026.** Zie de [officiële release](https://github.com/Quevinsta/home-assistant-top2000/releases/tag/v1.0.0).

De lijst der lijsten, rechtstreeks in jouw Home Assistant.

## Functies

- Actuele artiest, titel en albumhoes van NPO Radio 2.
- Historische noteringen en actuele ranglijstposities tijdens de Top 2000.
- Volgende vijf noteringen en ranglijstvoortgang.
- Radioprogramma, presentator en programmavoortgang.
- Countdown en testmodus.
- Control Center in de zijbalk voor beheerders, geschikt voor desktop en mobiel.
- Excel-import via de app, met validatie en lokale back-ups.
- Automatische sensoren, adresdetectie en herstel na verbindingsproblemen.

## Installatie

Gebruik Home Assistant OS. Installeer de Top 2000-app via de appwinkel, importeer de officiële Excel-ranglijst en installeer de integratie via Marketplace. Zie de [installatiehandleiding](../README.md).

Geen handmatige YAML-configuratie nodig. De officiële ranglijst wordt niet meegeleverd.

## Veiligheid

De API is uitsluitend bedoeld voor lokaal gebruik en heeft geen eigen authenticatie. Stel de API-poort niet bloot aan internet. Zie [privacy-informatie](privacy.md).

## Publicatiechecklist

- [x] App 0.2.6 en integratie 0.5.11 in de praktijk getest.
- [x] Automatische API- en Excel-tests geslaagd.
- [x] Automatische Gitleaks- en historische bestandsnaamcontrole geslaagd.
- [x] Zes actuele repository-screenshots visueel gecontroleerd; geen zichtbare privégegevens. PNG-chunks bevatten geen EXIF- of tekstmetadata.
- [ ] Inhoud van ingebedde kleurprofielen en historische afbeeldingen niet afzonderlijk onderzocht; beeldrechten niet vastgesteld.
- Schone installatie bewust overgeslagen; bestaande installatie succesvol getest.
- [ ] Officiële ranglijst van 2026 geïmporteerd en gecontroleerd.
- [ ] Live ranglijstverwerking getest.
- [x] Projectversie 1.0.0, app 0.2.6 en integratie 0.5.11 vastgesteld.
- [x] GitHub-release gepubliceerd.

Dit is een onafhankelijk Nederlandstalig communityproject, niet verbonden aan NPO of Home Assistant.
