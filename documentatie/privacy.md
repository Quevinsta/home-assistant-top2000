**Nederlands** | [English](privacy.en.md)

# Privacy en veiligheid

De ranglijst wordt lokaal opgeslagen. Bij de Home Assistant-app staat deze in de gedeelde map top2000. Bij vervanging kan een lokale .bak-versie achterblijven.

De app maakt verbinding met NPO Radio 2 voor streammetadata en programmering, en met iTunes voor albumhoezen. Bij albumhoeszoekopdrachten worden artiest en titel gebruikt. Externe diensten kunnen verbindingsgegevens zoals het openbare IP-adres ontvangen. De browser kan afbeeldingen rechtstreeks bij externe aanbieders ophalen.

De lokale API heeft geen eigen authenticatie. Laat de hostpoort bij de Home Assistant-app uitgeschakeld, tenzij deze nodig is. Stel poort 5060 niet bloot aan internet.

De beheerpagina van de app is bedoeld voor Home Assistant-ingress. De integratie maakt het Control Center beschikbaar voor beheerders.

Verwijder persoonlijke gegevens uit logboeken en screenshots voordat je een GitHub-issue opent. Meld mogelijke beveiligingsproblemen niet met openbare wachtwoorden, tokens of exploitdetails.

De definitieve controle van historische commits en afbeeldingen is nog niet afgerond.


## Diagnostiek delen

Vanaf v1.9.0-beta.6: open **Instellingen → Apparaten en diensten → Top 2000 → menu → Diagnostiek downloaden**. Voor de server-app open je **Serverbeheer → Diagnostiek downloaden (JSON)**. De serverdownload is alleen via Home Assistant-ingress beschikbaar.

De Top 2000-rapporten zijn samengesteld met een vaste lijst toegestane waarden: versies, editiejaar, status van de ranglijst, radio, programmering en beschikbare API-antwoorden. De rapporten bevatten geen server-URL, IP-adressen, entiteits-ID's, exacte contacttijden, ruwe foutteksten, titels/artiesten, stemlijsten, favorieten of configuratiegegevens. Ontbrekende waarden worden niet verzonnen.

De integratiediagnostiek kan door Home Assistant worden aangevuld met algemene systeeminformatie. Controleer vóór delen altijd het volledige bestand en verwijder eventuele onverwachte gegevens. Er wordt niets automatisch verstuurd.

### Optionele achtergrondinformatie (2.1.0-bèta)

Alleen bij uitgebreide Music Facts vraagt de app openbare artiest- en titelgegevens op bij de Nederlandse of Engelse Wikipedia. Er worden geen gebruikersnamen, stemlijsten, Home Assistant-entiteiten of persoonlijke luistergegevens meegestuurd. Antwoorden worden tijdelijk in het geheugen van de server-app gecachet. De functie staat standaard uit.
