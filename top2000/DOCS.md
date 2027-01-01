**Nederlands** | [English](DOCS.en.md)

# Top 2000-app

De beheerpagina toont het Top 2000-logo, serverstatus en ranglijststatus in rood-petrolstijl. Start de app, open de webinterface en kies het editiejaar van het officiële Excel-bestand. Selecteer het XLS- of XLSX-bestand en klik op **Ranglijst importeren**. Controleer of 2000 / 2000 nummers zijn geladen.

**Editiejaar:** standaard automatisch (`automatisch_jaar: true`), volgens Europe/Amsterdam bij het starten van de app. Zet dit uit en kies `jaar` om een historische editie te gebruiken. Bestaande lijsten en stemmen blijven bewaard. Zonder bevestigde bekendmakingsdatum wordt vanaf 1 december naar de officiële lijst gezocht. Herstart de app na de volgende jaarwisseling.

Installeer vervolgens de Top 2000-integratie via Marketplace. De app uit deze repository wordt normaal automatisch gevonden. Het Control Center verschijnt standaard in de zijbalk voor beheerders; dit is instelbaar in de integratie.

De API is intern beschikbaar op poort 5060 en heeft geen authenticatie. De hostpoort is standaard uitgeschakeld bij nieuwe installaties. Schakel deze alleen in voor een externe lokale integratie; controleer bij bestaande installaties de netwerkinstellingen. De interne app-DNS blijft beschikbaar. Stel deze poort niet rechtstreeks open naar internet. De import accepteert maximaal 5 MB en 32 MB uitgepakte XLSX-inhoud. Maak een back-up van de ranglijst in de gedeelde map `share/top2000`.

Zie de [installatiehandleiding](https://github.com/Quevinsta/home-assistant-top2000) voor meer informatie. Dit is een onafhankelijk communityproject.

Bij vervanging van een ranglijst wordt de vorige canonieke Excel-versie bewaard als `.bak` in de gedeelde map. Deze back-up wordt niet automatisch geladen.

De lokale route `/ranking` ondersteunt `q` (artiest, titel of positie) en `offset` (50 resultaten per pagina). De route `/votes` bevat indicatieve afspeeltijden waar mogelijk. De API blijft lokaal; zoekopdrachten vanuit Home Assistant respecteren leesrechten voor de gekoppelde entiteit.

## Historische ranglijsten
Importeer officiële Excel-lijsten vanaf 2020. Alleen de huidige of vorige editie wordt actief. Oudere edities worden gebruikt voor historie. Beheer behoudt opengeklapte onderdelen en scrollpositie na handelingen.
