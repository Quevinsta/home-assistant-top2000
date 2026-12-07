**Nederlands** | [English](DOCS.en.md)

# Top 2000-app

Appversie 0.5.0. De beheerpagina toont het Top 2000-logo, serverstatus en ranglijststatus in rood-petrolstijl. Start de app, open de webinterface en kies het editiejaar van het officiële Excel-bestand. Selecteer het XLS- of XLSX-bestand en klik op **Ranglijst importeren**. Controleer of 2000 / 2000 nummers zijn geladen.

Installeer vervolgens de Top 2000-integratie via Marketplace. De app uit deze repository wordt normaal automatisch gevonden. Het Control Center verschijnt standaard in de zijbalk voor beheerders; dit is instelbaar in de integratie.

De API is intern beschikbaar op poort 5060 en heeft geen authenticatie. De hostpoort is standaard uitgeschakeld bij nieuwe installaties. Schakel deze alleen in voor een externe lokale integratie; controleer bij bestaande installaties de netwerkinstellingen. De interne app-DNS blijft beschikbaar. Stel deze poort niet rechtstreeks open naar internet. De import accepteert maximaal 5 MB en 32 MB uitgepakte XLSX-inhoud. Maak een back-up van de ranglijst in de gedeelde map `share/top2000`.

Zie de [installatiehandleiding](https://github.com/Quevinsta/home-assistant-top2000) voor meer informatie. Dit is een onafhankelijk communityproject.

Bij vervanging van een ranglijst wordt de vorige canonieke Excel-versie bewaard als `.bak` in de gedeelde map. Deze back-up wordt niet automatisch geladen.

De lokale route `/ranking` ondersteunt `q` (artiest, titel of positie) en `offset` (50 resultaten per pagina). De route `/votes` bevat indicatieve afspeeltijden waar mogelijk. De API blijft lokaal; zoekopdrachten vanuit Home Assistant respecteren leesrechten voor de gekoppelde entiteit.

## Historische ranglijsten en automatische import

Importeer officiële edities vanaf 2020, selectief of allemaal tegelijk. Verwijder historische edities na bevestiging; de actieve editie is beschermd. Schakel desgewenst de automatische import van de nieuwe officiële editie in. De app controleert maximaal elke zes uur, valideert alle 2000 posities en stopt na succesvolle import. Integratie 0.11.0 ondersteunt het event `top2000_ranglijst_geimporteerd`. De live import van 2026 is nog niet getest.
