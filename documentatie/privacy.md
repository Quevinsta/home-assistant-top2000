# Privacy en veiligheid

De ranglijst wordt lokaal opgeslagen. Bij de Home Assistant-app staat deze in de gedeelde map top2000; bij Docker in de gekoppelde datamap. Bij vervanging kan een lokale .bak-versie achterblijven.

De app maakt verbinding met NPO Radio 2 voor streammetadata en programmering, en met iTunes voor albumhoezen. Bij albumhoeszoekopdrachten worden artiest en titel gebruikt. Externe diensten kunnen verbindingsgegevens zoals het openbare IP-adres ontvangen. De browser kan afbeeldingen rechtstreeks bij externe aanbieders ophalen.

De lokale API heeft geen eigen authenticatie. Laat de hostpoort bij de Home Assistant-app uitgeschakeld, tenzij deze nodig is. Beperk externe Docker-toegang tot vertrouwde lokale apparaten en stel poort 5060 niet bloot aan internet.

De beheerpagina van de app is bedoeld voor Home Assistant-ingress. De integratie maakt het Control Center beschikbaar voor beheerders.

Verwijder persoonlijke gegevens uit logboeken en screenshots voordat je een GitHub-issue opent. Meld mogelijke beveiligingsproblemen niet met openbare wachtwoorden, tokens of exploitdetails.

De definitieve controle van historische commits en afbeeldingen is nog niet afgerond.
