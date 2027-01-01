## 2.3.0-beta.5 – App netjes afsluiten

- De Top 2000-app verwerkt stopverzoeken van Home Assistant (SIGTERM) en sluit af met een succesvolle exitstatus, in plaats van te wachten op geforceerde beëindiging. (#27)

## 2.3.0-beta.4 – Ko-fi ondersteuning

- Een subtiel Ko-fi-koffie-icoon naast de Home-knop en een opvallendere steunlink in de footer van het Control Center en Discover.
- De links openen de Ko-fi-pagina van Quevinsta in een nieuw tabblad. Geen externe widgets, pop-ups of automatische verzoeken.
- De steunlinks zijn niet zichtbaar in fullscreen. Bestaande instellingen en werking blijven ongewijzigd.

## 2.3.0-beta.3 – Discover: NL Radio, statistieken en AWTRIX

- Optionele NL Radio-koppeling in Discover: kies zelf een zender (standaard uit). Bekijk de bekende noteringen van actuele nummers in alle beschikbare edities; onduidelijke matches worden niet als zeker getoond.
- Extra statistieken bij het nummer van de dag: beste, eerste en laatste bekende notering en aantal bekende noteringen.
- Nieuwe sensor Nummer van de dag, met dezelfde dagelijkse selectie in Nederlandse tijd als Discover.
- Losse optionele AWTRIX Discover-blueprint voor AWTRIX 3 en NG (TC001/TC002), met tekst- en achtergrondkleur. Alleen buiten de live-uitzending en testmodus; weergave verloopt binnen 90 seconden.
- Control Center, officiële logo, Home-knop en automatische wisseling blijven behouden.

## 2.3.0-beta.2 – Discover: persoonlijke stemlijst, quiz en Music Assistant

- Discover gebruikt hetzelfde officiële NPO Radio 2 Top 2000-logo, rood-petrolheader, Home- en Spoilervrij-knoppen als het Control Center. De Home-knop volgt dezelfde ingestelde lokale dashboardlink.
- Persoonlijke conceptstemlijst met maximaal 35 nummers per editie, lokaal opgeslagen per Home Assistant-gebruiker. Voeg handmatig, via het nummer van de dag of vanuit de ranglijst nummers toe. Verwijderen en kopiëren zijn mogelijk; er wordt niet automatisch bij NPO gestemd. Bestaande stemlijsten en favorieten blijven ongewijzigd.
- Muziekquiz: vijf vragen over artiesten en noteringen uit de geïmporteerde ranglijst, met score en antwoordfeedback. Geen audio of Music Assistant nodig.
- Optioneel afspelen via een geselecteerde Music Assistant-speler, vanuit het nummer van de dag, ranglijst of conceptstemlijst. Het nummer wordt gezocht op artiest en titel; beschikbaarheid hangt af van de eigen muziekdiensten.
- Automatisch wisselen en handmatige weergave blijven behouden. De NL Radio-koppeling en extra AWTRIX-functies volgen in een latere bèta.

## 2.3.0-beta.1 – Top 2000 Discover

- Nieuw Discover-dashboard voor het hele jaar, met een dagelijkse nummerselectie uit de meest recente geïmporteerde ranglijst, albumhoes, nummerhistorie en artiestenstatistieken.
- Automatische weergave: buiten de uitzending Discover; tijdens de uitzending het vertrouwde Control Center. De keuze Automatisch, Control Center of Discover is per gebruiker en browser instelbaar.
- Het bestaande Control Center, fullscreenindelingen, testmodus en spoilervrije weergave blijven behouden.
- Compacte countdown, huidige NPO Radio 2-metadata, toegang tot ranglijst zoeken, favorieten en Insights. Geen NL Radio of Music Assistant vereist voor Discover.
- Fase 1: persoonlijke stemlijstfuncties, muziekquiz, Music Assistant en NL Radio-koppeling worden in volgende bèta's verder ontwikkeld.

## 2.2.3-beta.1 – Voorbereiding Top 2000 2027

- Het editiejaar volgt standaard de Nederlandse kalender bij het starten van de app; een handmatige jaarkeuze blijft mogelijk.
- De countdown gaat naar de volgende editie. De bekendmakingsdatum blijft onbekend totdat deze is bevestigd.
- Vanaf december wordt automatisch naar de officiële Excel-lijst en PDF-uitzendplanning van de gekozen nieuwe editie gezocht. De gegevens worden op editie en volledigheid gecontroleerd.
- Bestaande ranglijsten, stemlijsten en dashboardinstellingen blijven behouden; de limiet van tien stemlijsten geldt voortaan per editie.
- De officiële uitzendtijden en DJ-indeling van 2027 zijn nog niet bevestigd; 2026 wordt niet als 2027 gebruikt.

## 2.2.2-beta.1 – HACS-downloadstatistieken

- Releases bevatten een gecontroleerd `top2000.zip`-bestand voor HACS. Downloadstatistieken per versie en kanaal, automatische dagelijkse snapshots, README-downloadteller en groei over 1, 7 en 30 dagen zodra vergelijkingsdata bestaan (#17, #18).
- Geen installatietelemetrie; reeds gepubliceerde releases zonder ZIP zijn niet meetbaar. De bèta-app behoudt haar eigen identiteit en gegevensmap.

## 2.2.1-beta.3 – Lange songtekst in fullscreen

- #26: de gekoppelde songtekstsensor blijft behouden bij het kiezen van een andere fullscreen-indeling.
- Nieuwe optionele indeling Lange songtekst: de volledige rechterhelft voor songteksten, met een compactere weergave van Nu op de radio en de overige tegels links. De standaardindeling blijft ongewijzigd.

## 2.2.1-beta.2 – Automatische app-detectie

- #26: alternatieve interne bèta-hostnaam en automatische detectie via de geïnstalleerde apps van de Supervisor. Geen automatische terugval van beta naar stabiel.

## 2.2.1-beta.1 – Optionele songteksttegel

- #26: koppel per schermprofiel een bestaande HA-songtekstsensor via Dashboard bewerken → Nu op de radio → Songtekst. Tekst verschijnt uitsluitend bij het actuele, overeenkomende nummer; geen eigen songtekstservice.
- De tegel is optioneel, verplaatsbaar en beschikbaar in fullscreen. Bestaande indelingen blijven behouden.

## 2.2.0 – Meer keuze in het Control Center en AWTRIX

- Stabiele release met alle verbeteringen uit bèta 1–11 en de laatste TC001-fontcorrectie. Zie de uitgebreide wijzigingen hieronder. De originele dashboardweergave en de stabiele app-ID en gegevensmap blijven behouden.

## 2.2.0-beta.11 – Tegelformaat en AWTRIX NG TC001

- Fullscreen: Tegelformaat staat nu direct boven de lange tegellijst in de categorie Indeling. De editor toont ook de integratieversie.
- AWTRIX: aparte firmwarekeuze voor AWTRIX NG op TC001 (32 × 8). Deze gebruikt het NG MQTT-protocol met één scrollende tekstregel, zonder het niet-ondersteunde layout-veld.
- De TC001-optie ondersteunt de optionele tekstkleuren, achtergrond en stemlijstmeldingen; AWTRIX 3 en AWTRIX NG op TC002 behouden hun bestaande gedrag.

## 2.2.0-beta.10 – Flexibele tegelformaten in fullscreen

- Fullscreen: optionele flexibele tegelformaten via Indeling → Tegelformaat. Kies per tegel een breedte van 25%, 33%, 50%, 67% of 100%, en een compacte, normale of hoge tegel.
- Automatisch passend verdeelt de ruimte naar tegeltype en gekozen informatie; handmatige formaten worden in een raster zonder overlap geplaatst.
- Het live voorbeeld toont wijzigingen direct. Opslaan, annuleren, standaard herstellen en export/import ondersteunen de nieuwe voorkeuren.
- Bestaande fullscreen-indelingen blijven standaard ongewijzigd. Veel grote tegels kunnen scrollen vereisen; op smalle schermen staan de tegels onder elkaar.

## 2.2.0-beta.9 – Losse panelen in fullscreen

- Correctie: losse panelen Nummerinformatie & historie en Artiestenstatistieken worden niet meer verborgen door fullscreen-stijlen.
- Beide panelen openen bij activeren of bij het openen van fullscreen, ook in het live voorbeeld van de dashboardeditor.
- Tijdens radioprogramma's, nieuws en reclame zonder actief nummer wordt een duidelijke wachtmelding weergegeven; bij het volgende nummer worden de details opnieuw bijgewerkt.
- De originele weergave blijft standaard en bestaande gekozen indelingen blijven behouden.

## 2.2.0-beta.8 – Browservolume op iPhone en iPad

- Bij luisteren op dit apparaat (browser) worden de volumeregelaar, +/− knoppen en muiswielinstellingen niet getoond op iPhone, iPad en browsers die webvolume niet ondersteunen.
- Een duidelijke melding verwijst naar de volumeknoppen van het apparaat. Afspelen, stoppen en dempen blijven beschikbaar.
- Sonos en andere Home Assistant-mediaspelers behouden hun eigen volumebediening, ook op iOS. Bestaande voorkeuren blijven behouden.

## 2.2.0-beta.7 – Volumeregeling en overzichtelijke nummerinstellingen

- Volumeregeling: kies de bestaande schuifregelaar (standaard) of knoppen + en − (1% per stap).
- Muiswielbediening is optioneel en standaard uit, ook bij luisteren op dit apparaat (browser). Beide voorkeuren worden per gebruiker en browser onthouden.
- Snelle volumewijzigingen worden op volgorde verwerkt zonder geforceerde dashboardverversing na elke geslaagde opdracht.
- Dashboard bewerken > Nummers heeft een brede keuze voor nummerinformatie en twee uitgelijnde aantallen; op kleine schermen staan de velden onder elkaar.
- AWTRIX NG: optionele achtergrondkleur, standaard zwart.

## 2.2.0-beta.6 – Overzichtelijk dashboard bewerken en AWTRIX-kleuren

- Dashboard bewerken heeft vier categorieën: Indeling, Nu op de radio, Nummers en Overige. Alleen de gekozen categorie is zichtbaar. Opslaan en annuleren blijven direct beschikbaar.
- Instellingen voor de albumhoes, nummerinformatie, speellijsten, radioprogramma, monitoring en beheer staan logisch gegroepeerd. Schermprofielen en opgeslagen voorkeuren blijven behouden.
- AWTRIX NG: TOP, 2000, notering en onderste regel kunnen optioneel afzonderlijk gekleurd worden. Met een icoon blijft de bestaande compacte live-indeling TOP#notering behouden.

## 2.2.0-beta.5 – Originele weergave standaard voor iedereen

- Bij nieuwe én bestaande instellingen zonder expliciete keuze blijft nummerinformatie in Nu op de radio op de originele plek. Losse panelen worden nooit automatisch geselecteerd op basis van andere instellingen.
- Een expliciete keuze voor losse panelen en overige dashboardvoorkeuren blijven bewaard.

## 2.2.0-beta.4 – Eigen keuze voor Nu op de radio

- Nieuwe instelling per schermindeling: originele nummerinformatie in Nu op de radio of losse verplaatsbare panelen voor nummerhistorie en artiestenstatistieken.
- Deze keuze is onafhankelijk van de instelling voor recente en volgende nummers; bestaande bewust ingeschakelde losse panelen blijven behouden.
- Inclusief de historiecorrectie uit bèta 3.

## 2.2.0-beta.3 – Nummerhistorie en originele weergave

- Recente nummers gebruiken de bevestigde editie en notering om historie op te halen, ook als de radiometadata anders gespeld is.
- In de originele weergave staan nummerhistorie en artiestenstatistieken weer uitklapbaar in Nu op de radio. De gelijkgetrokken weergave en losse tegels blijven beschikbaar.
- AWTRIX NG: optionele aparte kleur voor de notering.

## 2.2.0-beta.2 – Nummerinformatie gelijk behandelen (optioneel)

- Via Dashboard bewerken kan per desktop-, mobiele en fullscreenindeling worden gekozen voor Bestaande weergave of Recent en volgende gelijk. De bestaande weergave en voorkeuren blijven standaard behouden.
- In de gelijkgeschakelde modus klappen recente en volgende nummers op desktop/mobiel op dezelfde manier uit en openen beide in fullscreen direct dezelfde nummerhistorie en statistieken. Stijgers en dalers worden voor beide getoond; alleen de extra nummerinformatie bij Nu op de radio is apart instelbaar.
- Nummerhistorie wordt zo nodig pas bij openen opgehaald, gecontroleerd op editie, positie, artiest en titel. Geopende details blijven bij het juiste nummer tijdens live-updates.
- De bèta-app behoudt haar afzonderlijke app-ID en gegevensmap.

## 2.2.0-beta.1 – Browserplayer, historie en onafhankelijke tegels

- #22: optioneel luisteren op dit apparaat via de bestaande NPO-radiostream, zonder extra mediaspeler. Afspelen, stoppen, dempen en volume; ontvangstvertraging is afhankelijk van de browser. Beschikbare Music Assistant-speakers blijven ondersteund; dit is geen ingebouwde Sendspin-client.
- #23: recent afgespeelde nummers zijn aanklikbaar voor nummerhistorie en statistieken, ook in fullscreen. Historie wordt opgehaald op basis van de juiste editie, positie, artiest en titel. De aanduiding Volgens ranglijst blijft behouden.
- #24: Nummerinformatie & historie en Artiestenstatistieken zijn onafhankelijke, verplaatsbare tegels. In bestaande fullscreen-indelingen zijn ze standaard verborgen om de layout te behouden; activeer ze via Dashboard bewerken. Spoilervrij wordt gerespecteerd.

## 2.1.5 – Normale radio-onderbrekingen correct weergegeven

- Als de NPO-playlist een normale onderbreking aangeeft en de stream tijdelijk geen bruikbare titel doorgeeft, tonen het Control Center, de losse kaart, de sensor en de AWTRIX-blueprint Radioprogramma in plaats van Nummerinformatie onbekend. Bevestigd nieuws en reclame behouden hun eigen label. De grenswaarden van zeven en vijftien minuten en de registratie van bevestigde noteringen blijven ongewijzigd.

## 2.1.4 – Snellere waarschuwing bij ontbrekende NPO-metadata

- Servermonitoring onderscheidt actuele NPO-metadata, radioprogramma, vertraagd (7 minuten) en vermoedelijk uitgevallen (15 minuten), gerekend vanaf de gepubliceerde eindtijd van het laatste nummer tijdens de Top 2000. Lange nummers tellen dus niet als storing. De laatste NPO-starttijd is zichtbaar; API-fouten worden direct gemeld en zonder gegevens blijft de status onbekend. De radiostreamstatus en laatst bevestigde ranglijstpositie blijven onafhankelijk. Automatisch herstel bij nieuwe metadata.

## 2.1.3 – Bestand tegen NPO-metadatastoringen

- Bij een mislukte playlist-opvraag of wanneer het laatste nummer meer dan tien minuten geleden eindigde, toont het Control Center een waarschuwing. Tijdens de live-editie blijft verse, eenduidig herkenbare ICY-streammetadata bruikbaar; een vastgelopen titel of onzekere match telt niet mee. De laatst bevestigde notering, recente nummers en volgende noteringen blijven behouden. Zodra de playlist weer actueel is wordt automatisch teruggeschakeld.
- De muiswielbediening van de volumeregelaar (suggestie #20) is optioneel en staat standaard uit. De voorkeur wordt per gebruiker en browser onthouden voor het Control Center en de losse radiokaart; gewoon slepen blijft mogelijk.

## 2.1.2 – Correcte Top 2000-dj’s

- De app gebruikt voor de twaalf vaste tijdblokken van 25–31 december 2026 het officiële NPO-presentatieschema wanneer de programmagids afwijkt. Dit geldt ook voor de volgende dj, de losse kaarten en Home Assistant-sensoren. Buiten de bevestigde tijdblokken blijft de reguliere programma-API leidend.

## 2.1.1 – Fullscreen albumhoes en Music Facts

- In fullscreen staat Music Facts in de tekstkolom naast de albumhoes. Lange informatie kan binnen die kolom worden gescrold, zonder dat de hoes kleiner wordt. De leespositie blijft behouden bij updates van hetzelfde nummer en begint opnieuw bij het volgende nummer.
- De noteringsbadge schaalt mee met de werkelijke breedte van de albumhoes, ook op tablets. Desktop- en mobiele weergaven blijven ongewijzigd.
- Optionele albumhoesstijl met een deels uitstekende vinylplaat, uitsluitend bij Nu op de radio. Afzonderlijk instelbaar per weergave; standaard uit. De LP verschijnt alleen bij geladen albumhoezen.
- Music Facts toont een knop Lees verder op Wikipedia bij een beschikbaar artikel, met bron- en licentievermelding. In fullscreen wordt het fragment compact weergegeven.

## 2.1.0 – Music Facts & Insights

- Optioneel het eerstvolgende nummer uitlichten in de bestaande lijst, inclusief instelbaar albumhoesformaat (of zonder hoes). Het gekozen aantal noteringen blijft ongewijzigd.
- Music Facts bij Nu op de radio: bekende release- en ranglijstgegevens. In uitgebreide modus wordt een kort, eenduidig gekoppeld Wikipedia-fragment opgehaald (NL, daarna EN), met bronvermelding. Ontbrekende gegevens worden niet ingevuld.
- Live statistieken bij Ranglijstvoortgang: artiesten, nummers die niet in de vorige editie stonden, decennia en grootste stijgers/dalers op basis van gepasseerde posities; geen gemeten luisterhistorie.
- Insights onderscheidt debuten en terugkeerders en toont nummers met een onafgebroken notering vanaf 1999 wanneer het volledige archief beschikbaar is, plus oudste/nieuwste bekende nummers en gemiddelde leeftijd.
- Nieuwe dashboardopties staan standaard uit, zijn afzonderlijk instelbaar per weergave en respecteren Spoilervrij.

## 2.0.6 – Betrouwbaardere nummerherkenning

- De officiële NPO Radio 2-playlist levert tijdens de Top 2000 ook de positie in de titel (bijvoorbeeld #1842: Waterloo Sunset). De app gebruikt die expliciete positie voor alle 2.000 nummers bij een actueel, uniek playlistitem en een volledig geladen huidige editie. Nieuws, reclame, tegenstrijdige bevestigde matches en verouderde playlistgegevens krijgen geen nieuwe positie; zonder bruikbare notering blijft de bestaande herkenning beschikbaar. De positie wordt los van de titel verwerkt, ook voor albumhoezen.
- Prince – I Would Die For You wordt gekoppeld aan Prince & The Revolution – I Would Die 4 U wanneer de officiële ranglijst één eenduidige overeenkomst bevat. Exacte matches houden voorrang; verschillende uitvoeringen worden niet automatisch samengevoegd.

## 2.0.5 – Volledige recente noteringen en stabiel mobiel scrollen

- 'Recent afgespeeld' vult ontbrekende posities aan vanuit de officiële ranglijst zodra de live voortgang ze heeft gepasseerd. Aanvullingen krijgen het label 'Volgens ranglijst'; de waargenomen live-tijdlijn en herkenningstellers blijven ongewijzigd.
- Taylor Swift-nummers met een ontbrekende Taylor’s Version-vermelding worden herkend als de basistitel eenduidig overeenkomt. Exacte matches houden voorrang.
- Het mobiele Control Center bewaart de zichtbare scrollpositie bij automatische updates. De Companion behoudt de bestaande inhoud terwijl een nieuwe update wordt opgehaald.

## 2.0.4 – Companion: juiste voortgang stemlijst

- De Companion telt stemlijstnummers als afgespeeld zodra de bevestigde ranglijstvoortgang hun positie gepasseerd is, ook wanneer die nummers niet afzonderlijk zijn herkend. Het huidige nummer telt pas mee na bevestigde afronding. De teller blijft beschikbaar bij tijdelijke onderbrekingen; testgegevens en verstreken geplande uitzendtijden tellen niet mee. De afzonderlijke telling van herkende nummers blijft zichtbaar in de details.

## 2.0.3 – Betere herkenning en volumebediening

- Artiesten met een achteraan geplaatst lidwoord (zoals Script, The) worden ook herkend als The Script. De correctie geldt voor ranglijst-, playlist- en albumhoesmatching, met behoud van de controle op unieke matches.
- De volumeregelaar van het Control Center en de losse radiokaart is bedienbaar met het muiswiel (suggestie #20). Scroll boven de schuifregelaar om het volume in stappen van één procentpunt aan te passen; buiten de regelaar blijft scrollen normaal werken.

## 2.0.2 – Stabielere radiostream en Home in fullscreen

- Een langdurig verschil tussen ICY-radiometadata en de NPO-playlist veroorzaakt niet langer een geforceerde herverbinding. Bij een echte stream- of netwerkfout herstelt de app de verbinding automatisch.
- De instelbare Home-knop is ook in fullscreen beschikbaar. Bij aanklikken wordt fullscreen afgesloten en opent het gekozen Home Assistant-dashboard. Zonder ingesteld dashboardpad blijft de knop verborgen.

## 2.0.1 – Live ranglijst blijft zichtbaar

- Het Control Center en de losse dashboardkaarten bewaren de laatst bevestigde ranglijstpositie en de volgende nummers tijdens tijdelijke onderbrekingen, ook na een herstart.
- Bij radioprogramma, reclame of NOS Journaal wordt het laatst herkende nummer opgenomen in recent afgespeeld. Bij onbekende metadata of verbindingsverlies wordt geen afspeelstatus verzonnen.
- AWTRIX 3 en AWTRIX NG blijven tijdens de live-uitzending een status tonen in plaats van een leeg scherm. Importeer de bijgewerkte AWTRIX-schermblueprint opnieuw en herlaad de automatiseringen.

## 2.0.0 – Top 2000 Companion en een compacter Control Center

- **Top 2000 Companion:** persoonlijke planning met eerstvolgend stemlijst- of favorietnummer, albumhoes, notering en officieel uurblok waar beschikbaar. Compacte tegel met uitklapbare vervolgnummers en instellingen.
- Kies je stemlijst en favorietenlijst, stel 0–10 extra vervolgnummers in (standaard 3) en bekijk de dagtelling, gekoppelde stemmen en herkende afgeronde nummers. Dubbele noteringen tellen niet dubbel; er wordt geen persoonlijke luistertijd geregistreerd.
- Live-labels bij nummers uit je stemlijst en favorieten, met een waarschuwing binnen vijf noteringen voor een favoriet. Filter de dagplanning op stemlijst, favorieten of beide.
- Companion is optioneel in fullscreen (standaard uit). Desktop behoudt onafhankelijke kolommen met vrij instelbare tegelvolgorde; fullscreen schaalt radioprogramma, Companion, countdown en ranglijstvoortgang binnen de beschikbare ruimte.
- Kies per schermprofiel Normaal of Compact voor het radioprogramma, met dezelfde inhoud. De oorspronkelijke weergave blijft standaard.
- Compacte pictogramknoppen met toegankelijke labels op desktop, mobiel en fullscreen. Servermonitoring opent standaard via een gekleurde statusknop een live bijgewerkt detailvenster; de oorspronkelijke tegel en verbergen blijven per profiel beschikbaar.
- De kerstmuts schaalt mee met het logo en blijft op dezelfde relatieve positie in alle weergaven. Indelingsinstellingen blijven per schermprofiel opgeslagen en exporteerbaar.

## 1.9.9

- Countdown in fullscreen schaalt cijfers en labels naar de beschikbare tegelbreedte, ook bij een smalle tegel in de lange speellijst.
- Desktopprofiel: kies de albumhoesgrootte Normaal, Groot of Extra groot, onafhankelijk van mobiel en fullscreen. De hoes past binnen de tegel.

## 1.9.8

- Fullscreen rechtstreeks bewerken met live voorbeeld, zonder de modus te verlaten.
- Stijgingen en dalingen bij volgende noteringen én recent afgespeeld, op basis van de vorige editie. Spoilervrij verbergt deze informatie; fullscreen gebruikt de bestaande optie.
- Historische waarnemingen zonder vergelijking blijven ongewijzigd.

- Optionele fullscreenstatistieken bij het huidige nummer, met vergelijking met vorig jaar en beste bekende notering (suggestie #16).
- Stijgers, dalers en nieuwe noteringen ten opzichte van de vorige editie voor maximaal 50 volgende nummers.
- Open nummerhistorie in fullscreen met een muis of toetsenbord: historische grafiek, editie-selectie en bekende noteringen. Uitgebreide historie buiten de eerste vijf nummers wordt op verzoek geladen.
- Drie afzonderlijke opties, standaard uit, met behoud van bestaande profielen, export/import en spoilervrije weergave.

## 1.9.7

- Eigen TOP 2000 APP- en CC-zijbalkiconen die het Home Assistant-thema volgen; het app-icoon vereist de geladen integratie. Het Control Center kan terugschakelen naar het standaardicoon.
- Afzonderlijk fullscreenprofiel met vier presets, instelbare albumhoes- en tekstgrootte, zichtbare kaarten, bovenste balk en aantallen volgende/recent afgespeelde nummers.
- Volgende nummers automatisch passend of 1–50; Lange speellijst toont standaard de nummers in een hoge rechterkolom (suggestie #16).
- Tegels verslepen of verplaatsen met de pijltjes; eigen volgorde afzonderlijk opgeslagen en ondersteund bij export/import. Bestaande instellingen blijven behouden.

## 1.9.6

- Officiële NPO-uitzendplanning 2026: alle 2000 posities in 168 uurblokken, automatisch geladen uit de meegeleverde planning en elke zes uur gecontroleerd bij NPO.
- Ranglijst zoeken, stemlijst, favorieten, dagplanning en kalender tonen geplande uurblokken; schattingen blijven herkenbaar als fallback.
- Live-meldingen blijven afhankelijk van echte noteringen. Geen exacte minuutvoorspelling.

## v1.9.1

## 1.9.5

- Corrigeert Bente & Blof naar Bente & BLØF in de radiometadata en ranglijsten, met behoud van afzonderlijke artiestenmatches.
- Past bekende schrijfwijzen en eenduidige artiestennamen uit geïmporteerde edities ook toe bij samenwerkingen; behoudt de volledige artiestencredit en volgorde.
- Herkent eenduidige korte en uitgebreide live-titels in bestaande stemlijsten, zonder studio-opnamen of verschillende live-uitvoeringen samen te voegen.
- Behoudt de scrollpositie en geopende onderdelen van elke stemlijst tijdens live-updates.
- Houdt de eerste beschikbare albumhoes vast tijdens een nummer; een later gevonden hoesvariant wordt pas bij een volgende uitzending gebruikt.
- Gebruikt dezelfde vergelijking voor nieuwe/verdwenen nummers, stijgers/dalers en historische noteringen; herkent artiestenvarianten en specifieke titelaanduidingen die tussen edities veranderen. Bij dubbelzinnige koppelingen verschijnt een melding.

## 1.9.4

- Officiële Excel-download van de Top 2000 2026 toegevoegd voor automatische en handmatige import.
- Herkent het editiejaar in de compacte NPO-bestandsnaam.

## 1.9.3

- Herkent unieke titelvarianten met een jaartal tussen haakjes, bijvoorbeeld André Hazes – Zij Gelooft In Mij (2000).
- Behoudt exacte matches en weigert dubbelzinnige jaartalvarianten.
- Herstelt artiestenspelling bij een unieke match.

## 1.9.2

- Fullscreen past zich aan het schermformaat aan; Opslaan vooraan en Exporteren/Importeren achteraan.

- Verbeterde lijstimport, herstel radiometadata, albumhoesprefetch, programmering, luisteroverzicht en compacte indeling met import/export.


- Suggestie #15: losse kaarten Volgende nummers en Recent afgespeeld instelbaar van 1–50 (standaard 5 en 3).
- Control Center: stel beide aantallen afzonderlijk in via Bewerken, per mobiele of desktopindeling.
- Bestaande sensorattributen en notificaties behouden hun oorspronkelijke werking. Alleen werkelijk geregistreerde live-nummers tellen als recent afgespeeld.
- Uitgebreide lijst bevat compacte gegevens voor noteringen buiten de eerste vijf; nummerhistorie blijft beschikbaar via Ranglijst zoeken.

## v1.9.0

- Live tijdlijn, dagplanning en spoilervrije modus.
- Aparte mobiele en desktopindeling, compact dashboard en fullscreenweergave.
- Snellere albumhoezen met lokale cache, NPO-playlist en veilige terugval.
- Verbeterde artiestennamen en radiometadata; NOS Journaal en reclame alleen bij expliciete herkenning.
- Bekendmakingscountdown en automatische officiële lijstimport vanaf 14 december 12:30 (Nederlandse tijd).
- Insights met nieuwe en verdwenen nummers, live-simulatie en privacyvriendelijke diagnostiek.
- Zestien dashboardkaarten. De live-uitzending van 2026 is nog niet in de praktijk getest.

## v1.9.0-beta.19

- Bekendmakingscountdown voor 14 december 2026, 12:30–13:00.
- Automatische officiële Excel-import vanaf 12:30 iedere vijf minuten (respecteert uitgeschakelde instelling); stopt na import.
- Insights toont nieuwe en verdwenen nummers tegenover vorige editie.

## v1.9.0-beta.18

- Tijdens de live-editie het officiële gecombineerde Top 2000-logo bij radioprogramma; daarbuiten NPO Radio 2.
- Fullscreen in plaats van TV-modus, naast Spoilervrij; verborgen op telefoons. Mobiele bediening in drie gelijke knoppen.

## v1.9.0-beta.17

- Officiële NPO-playlist met albumhoezen en tijdgebonden aanvullende herkenning; Apple Music blijft terugval.
- Nieuwe uitzendsensor en periodieke ruwe metadatalogging. Geen NOS/reclame afleiden uit tijdgaten.

## v1.9.0-beta.16

- Albumhoezen zoeken met exacte match en een veilige terugval op unieke afgekorte titels van dezelfde artiest (bijv. Tag Team – Whoomp).
- Tweede zoekpoging bij ontbrekende exacte match; eerder opgeslagen negatieve resultaten worden opnieuw geprobeerd.
- Artiestennaam Tag Team gecorrigeerd.

## v1.9.0-beta.15

- Expliciete radiometadata voor reclame en NOS Journaal herkennen en direct tonen in Control Center, tv-modus, dashboardkaart en Now Playing-sensor.
- Geen tijdschema of aannames gebruiken; bij generieke metadata blijft de neutrale weergave. Herkenning hangt af van wat de radiostream doorgeeft.

## v1.9.0-beta.14

- Radiometadata met gedachtestreepjes herkennen; onbekende metadata niet als radioprogramma presenteren.
- Bij tijdelijke programmametadata het laatst bekende nummer maximaal 15 seconden behouden, expliciet gemarkeerd als overgang. Nieuw nummer direct verwerken.
- Tv-modus sluiten verlaat ook native fullscreen in Home Assistant (shadow DOM en WebKit).

## v1.9.0-beta.13

- Aparte Control Center-indelingen voor mobiel/tablet (tot 1000 px) en desktop, met behoud van bestaande instellingen per browser en gebruiker.
- Tv-modus met grote albumhoes, huidige nummer, countdown, programma, volgende nummers en voortgang; fullscreen waar ondersteund en behoud van spoilervrije modus.
- Dagplanning per geschat uurblok, met markeringen voor favorieten en stemlijsten.

## v1.9.0-beta.12

- Albumhoes bij nummerwisseling direct vervangen door het Top 2000-logo totdat de juiste afbeelding beschikbaar is.
- Vertraagde antwoorden van een eerdere hoes negeren; lokale proxycache per hoes onderscheiden.
- Afbeelding behouden bij updates van andere dashboardgegevens.

## v1.9.0-beta.11

- Albumhoezen worden daadwerkelijk lokaal opgeslagen, met begrensde schijfruimte en terugval op de externe afbeelding.
- De Nu op de radio-kaart en het Control Center gebruiken de lokale Home Assistant-afbeeldingsproxy wanneer beschikbaar.
- Subtiele fade bij een nummerwisseling, met respect voor verminderde beweging.

## v1.9.0-beta.10

- Compacte uitklapbare functies in een raster van drie kolommen op desktop en twee op mobiel; geopende onderdelen gebruiken de volledige breedte.
- Automatische schrijfwijzecontrole aan de hand van alle geïmporteerde edities, met bekende uitzonderingen en behoud van onbekende of dubbelzinnige namen.
- Correcte schrijfwijze ABBA in radiometadata, ranglijsten en albumhoeszoekopdrachten, zonder andere artiestennamen automatisch te wijzigen.

## v1.9.0-beta.9

- Mobiele Control Center-volgorde volgt de dashboardeditor; Recent afgespeeld staat niet meer onbedoeld bovenaan.
- Aangepaste kaartvolgorde en zichtbaarheid blijven behouden.

## v1.9.0-beta.8

- Albumhoes direct aanvragen bij nieuwe radiometadata, met voorrang voor het actuele nummer.
- Volgende drie officiële nummers vooraf opzoeken tijdens de live-uitzending.
- Gedeelde persistente URL-cache, inclusief negatieve resultaten en behoud van eerder gevonden hoes bij tijdelijke storing.
- Lokale Top 2000-placeholder in Control Center en Nu speelt-kaart.

## v1.9.0-beta.7

- Dagplanning behoudt de gekozen dag en pagina bij een verbindingsfout.
- Consistente paginering en automatische updates bij gebruik van knoppen.
- Robuust herstel bij ongeldige opgeslagen livehistorie.

## v1.9.0-beta.6

- Privacyvriendelijke diagnostiek via de native Home Assistant-integratiediagnostiek en een JSON-download in Serverbeheer.
- Expliciet toegestane technische velden, zonder serveradressen, persoonlijke lijsten, namen, nummers of ruwe foutmeldingen.

## v1.9.0-beta.5

- Spoilervrij-knop geïntegreerd in de bovenste balk, met compacte pictogramknop op mobiel.
- Dagplanning per uitzenddag met indicatieve uitzendtijden, 50 nummers per pagina en automatische herberekening. Alleen komende nummers, verborgen in spoilervrije modus.

## v1.9.0-beta.4

- Optionele spoilervrije modus in het Control Center, per gebruiker in de browser opgeslagen.
- Verbergt toekomstige tracks, ranglijstzoeken, stemlijsten, favorieten en statistieken; livehistorie en radio blijven zichtbaar. Losse kaarten en automatiseringen blijven ongewijzigd.

## v1.9.0-beta.3

- Losse Live tijdlijn-dashboardkaart met automatische instantieherkenning, paginering, verversen en instelbare titel en stijl.
- Dezelfde livehistorie als het Control Center; testmodus en simulatie blijven uitgesloten.

## v1.9.0-beta.2

- Live tijdlijn met maximaal 2000 werkelijk waargenomen noteringen van de laatst waargenomen editie, lokaal opgeslagen.
- Tijdstip van eerste waarneming, albumhoes indien beschikbaar, paginering en automatische verversing van de eerste pagina.
- Geen opname van testnummers, dubbele of teruglopende posities; geen reconstructie van gemiste nummers.

## v1.9.0-beta.1

- Veilige versnelde live-simulatie in Serverbeheer met acht scenario’s; geen echte meldingen of wijziging van radiostatus.
- Verouderd radiocontact (langer dan 60 seconden) wordt niet als actuele muziek aangeboden.
- Tests voor uitzendgrenzen, wegvallende verbinding, herstel en onjuiste noteringen.

## v1.8.0

- Historische database 1999–2025, interactieve nummerhistorie en artiestenstatistieken.
- Insights per editie en als losse dashboardkaart.
- Favorieten, stemlijstimport, meldingen en optionele kalender met geschatte uitzendtijden.
- Persoonlijk Control Center met verplaatsbare segmenten, compacte zoekresultaten en mobiele verbeteringen.
- Vijftien dashboardkaarten met automatische instantieselectie en optionele handmatige instellingen.
- Centrale opslag van recent afgespeelde nummers, onafhankelijk van open dashboards.
- Testmodus wordt tijdens de live-uitzending automatisch uitgeschakeld.
- De live-uitzending van 2026 moet nog in de praktijk worden getest.

## 1.8.0-beta.9
- Herstel koppeling tussen stemlijsten en favorieten, ook vóór publicatie van de officiële ranglijst.
- Vernieuw beschikbare stemlijsten bij gewijzigde sensorgegevens.

## 1.8.0-beta.8
- Control Center: segmenten verbergen, verplaatsen en lokaal opslaan.
- Stemlijsten importeren naar favorieten.
- Geschatte uitzendplanning en optionele kalender.

**Nederlands** | [English](CHANGELOG.en.md)

# Wijzigingen

## v1.8.0-beta.7

- Favorietenlijsten voor nummers en artiesten, dashboardkaart en meldingen.

## V1.8.0-beta.6

- Artiestenstatistieken bij Nu op de radio, standaard ingeklapt; alle geladen edities, unieke nummers, beste notering en trend.
- API via de bestaande beveiligde Home Assistant-websocket.

## V1.8.0-beta.5

- Insights hersteld voor historische edities; grafieklabels overlappen niet en historische details blijven open. Permanente bronvermelding voor Erwin Groenhof.

## V1.8.0-beta.4

- Nummerhistorie: statistiektegels, leesbare historische noteringen en rode grafiek in alle weergaven.

## V1.8.0-beta.3

- Optionele historische database vanaf 1999, direct uitklapbare nummerinformatie en compacte hoofdkaart.

## V1.8.0-beta.2

- Uitklapbare nummerhistorie in de ranglijstzoeker, grafiek en uiterste noteringen; ontbrekende en dubbelzinnige edities blijven onderscheiden.

## V1.8.0-beta.1

- Insights per editie: artiesten, decennia en ranglijstbewegingen.

## V1.7.0-beta.12

- Versienummers app en integratie gelijkgetrokken; serverbeheer behoudt de weergave na handelingen. Optionele Home-knop en verbeterde zichtbaarheid van stemlijsten. AWTRIX en automatiseringsblueprints verfijnd.

## V1.7.0-beta.1

- AWTRIX via MQTT en zeven optionele automatiseringsblueprints. Integratie 0.12.0-beta.1; server-app ongewijzigd. Praktijktest volgt.

## V1.6.0 – 7 december 2026

- App 0.5.0 en integratie 0.11.0: feestdagenthema’s, historische ranglijsten vanaf 2020, stijgers/dalers en beste bekende notering.
- Selectief downloaden en verwijderen van historische edities; optionele automatische import van de nieuwe officiële editie met eenmalig Home Assistant-event.
- Bestaande stabiele opslag blijft behouden; live import 2026 nog niet in de praktijk getest.

## V1.6.0-beta.4

- Historische edities, vergelijking, stijging/daling en noteringshistorie. App 0.5.0-beta.1 / integratie 0.11.0-beta.4.

## V1.6.0-beta.3

- Nieuwjaar op 1 januari: Gelukkig Nieuwjaar met vuurwerk en confetti, ook in voorbeeldmodus. Integratie 0.11.0-beta.3; app ongewijzigd.

## V1.6.0-beta.2

- Sneeuwvlokken verdwijnen geleidelijk aan de onderrand; feestanimaties behouden hun voortgang bij dashboardupdates. Integratie 0.11.0-beta.2; app ongewijzigd.

## V1.6.0-beta.1

- Automatische kerst- en oudjaarsthema’s in het Control Center, optionele animaties en voorbeeldmodus. Integratie 0.11.0-beta.1; app 0.4.1 ongewijzigd.

## V1.5.1

- Ranglijst zoeken toont het resultaatbereik en paginanummer; navigatie verdwijnt als alle resultaten op één pagina passen.
- Integratie 0.10.1; app 0.4.1 ongewijzigd.

## App 0.4.1

- Appversie op beheerpagina, footer en health-API uit de appconfiguratie. Integratie blijft 0.10.0.

## V1.5.0 – 6 december 2026

- Persoonlijke stemlijstvoortgang, ranglijst zoeken, indicatieve afspeeltijden en Quevinsta als apparaatfabrikant.
- Zoeken en typen bevestigd op een bestaande Home Assistant-installatie; praktijktest tijdens de live-uitzending van 2026 volgt nog.
- App 0.4.0, integratie 0.10.0.

## V1.5.0-beta.2

- Zoekveld behoudt focus; Home Assistant-sneltoetsen worden tijdens het typen onderdrukt.
- Afzonderlijke foutmeldingen voor ontbrekende serverroute, verbindingsproblemen en ongeldige antwoorden.
- App 0.4.0-beta.2, integratie 0.10.0-beta.2.

## V1.5.0-beta.1

- Persoonlijke stemlijststatistieken en de nieuwe kaart **Mijn Top 2000**.
- Zoek de geladen ranglijst op artiest, titel of positie via het Control Center of de kaart **Ranglijst zoeken** (50 resultaten per pagina).
- Indicatieve afspeeltijden voor de huidige editie: vóór de uitzending gelijkmatig verdeeld over de uitzendperiode, tijdens de uitzending herberekend vanaf de herkende livepositie. Geen officiële uitzendtijden; bij historische lijsten of ontbrekende livegegevens worden geen tijden getoond.
- Apparaatfabrikant: Quevinsta. Bestaande entiteits-ID's blijven behouden.
- Beta: app 0.4.0-beta.1, integratie 0.10.0-beta.1. Werk beide onderdelen bij; maak eerst een back-up. Praktijktest in Home Assistant en live-uitzending nog vereist.

## V1.4.2

- Uitgebreidere lokale serverdetectie met interne hostnaam als standaardvoorstel.
- Nederlandstalige en Engelstalige configuratiehulp en installatie-instructies.
- Integratie 0.9.3; app blijft 0.3.1.

## App 0.3.1

- Leesbare Nederlandse datum en tijd bij Laatste contact in de beheerpagina; API-tijdstempels ongewijzigd.

## V1.4.1 – 6 december 2026

- Mijn stemlijst opent standaard ingeklapt in het Control Center en behoudt de gekozen openstand tijdens updates. De losse kaart blijft ongewijzigd.
- Integratie 0.9.2; app blijft 0.3.0.

## V1.4.0 – 5 december 2026

- Mijn stemlijst: NPO-linkimport en handmatige invoer, lokale opslag, editiegebonden exacte koppeling, dashboardkaart en meldingssensoren.
- Event `top2000_stemlijst` op 5, 3, 1 en 0 nummers afstand met persistente deduplicatie.
- Testmelding vanuit de stemlijstkaart voor beheerders, met keuze voor lijst en afstand. Testevents beïnvloeden echte meldingen niet.
- App 0.3.0, integratie 0.9.1. Bètapraktijktest geslaagd op één installatie; echte live ranglijstverwerking van 2026 nog niet getest.

## V1.3.3 – 5 december 2026

- Browser Mod: automatisch geluid inschakelen na starten van radio, met handmatige terugvaloptie in beide radiokaarten.
- Integratie 0.8.8; app blijft 0.2.8. Android-praktijktest volgt.

## App 0.2.8

- Nieuwe responsieve beheerpagina met Top 2000-logo en rood-petrolvormgeving.
- Radioverbinding, laatste contact, editiejaar en ranglijstvolledigheid zichtbaar.
- Importprocedure en toegangscontrole ongewijzigd; integratie blijft 0.8.7.

## V1.3.2 – 5 december 2026

- Optionele toegang tot het Control Center voor gewone ingelogde gebruikers, standaard uitgeschakeld.
- Testmodusknop in het paneel alleen zichtbaar voor beheerders; bestaande gebruikersrechten blijven behouden.
- Praktijktest bevestigd op één installatie.
- Integratie 0.8.7; app 0.2.7 ongewijzigd.

## V1.3.1 – 5 december 2026

- Control Center optioneel zichtbaar in de zijbalk, standaard ingeschakeld.
- Losse dashboardkaarten en sensoren blijven beschikbaar.
- Schakelaar in de praktijk getest op één Home Assistant-installatie.
- Integratie 0.8.5; app 0.2.7 ongewijzigd.

## V1.3.0 – 5 december 2026

- Acht zelfstandige dashboardkaarten met visuele configuratie.
- Automatische entiteitsdetectie, inclusief afwijkende ID’s.
- Rood-petrolvormgeving onafhankelijk van het Home Assistant-thema; thema optioneel.
- Grotere albumhoes en noteringsbadge over de hoes.
- Integratie 0.8.3; app blijft 0.2.7.
- Kaartkiezer en weergave van Nu op de radio getest op één installatie; live ranglijstverwerking nog niet getest.

## V1.2.0 – 5 december 2026

- Optionele live audio van NPO Radio 2 via Home Assistant-mediaspelers.
- Speakerselectie, lokaal bewaarde voorkeuren, afspelen, stoppen en volume.
- Streamherkenning voor Sonos en Music Assistant; bevestiging bij onbekende media.
- Integratie 0.7.4; app blijft 0.2.7.
- Radiobediening in de praktijk getest op één installatie. De daadwerkelijke liveovergang van de Top 2000 2026 is nog niet getest.

## V1.1.1 – 4 december 2026

- Testmodus automatisch uit tijdens de live-uitzending, ook zonder actuele ranglijst.
- Testknop verborgen tijdens de uitzending; inschakelen via Home Assistant geblokkeerd.
- Integratie 0.6.1; app blijft 0.2.7.
- Automatische controles en privacycontrole geslaagd; bèta lijkt goed te functioneren op één installatie.
- Werkelijke liveovergang nog niet getest.

## V1.1.0 – 4 december 2026

- Integratie 0.6.0: 17 aanvullende entiteiten en apparaatgroepering.
- Bestaande unieke ID's behouden.
- Ranglijstcontrole via de lokale health-API.
- App blijft 0.2.7.
- Automatische controles en privacycontrole geslaagd; praktijktest van alle nieuwe entiteiten, Control Center en bestaande automatiseringen geslaagd op één installatie.
- Live ranglijstverwerking van 2026 nog niet tijdens de uitzending getest.

## V1.0.1

- App 0.2.7: presentatoren als tekst, lijst of naamobject verwerken.
- Integratie 0.5.12: programmanaam tonen als de DJ ontbreekt.
- Praktijktest met live NPO-data nog vereist.

## V1.0.0 – 4 december 2026

- Eerste publieke projectrelease, met app 0.2.6 en integratie 0.5.11.
- Automatische API-, Excel- en privacycontroles geslaagd.
- Live ranglijstverwerking van 2026 moet nog worden getest.

## Projectstructuur

- De zelfstandige Docker-server en oude handmatige REST-configuratie zijn verwijderd. Home Assistant OS is de aanbevolen en ondersteunde installatieroute. De app-Dockerfile blijft behouden.

## Integratie 0.5.11

- API-antwoorden per onderdeel gevalideerd.
- Sensoren blijven onafhankelijk beschikbaar bij gedeeltelijke uitval.
- Automatisch herstel bij volgende geslaagde update.

## Integratie 0.5.10

- API-antwoorden begrensd en gecontroleerd; HTTP-doorverwijzingen geweigerd.
- Serveradres gecontroleerd en onbeschikbare sensoren niet als actuele gegevens weergegeven.
- Externe afbeeldingen zonder verwijzende URL; defensieve verwerking van volgende noteringen.
- Praktijktest nog vereist.

## Integratie 0.5.9

- Compacte mobiele header en kaarten, countdown bovenaan en servermonitoring onderaan.

## Integratie 0.5.8

- Eigen Marketplace-icoon toegevoegd en in de praktijk getest.

## Integratie 0.5.7

- NPO Radio 2-logo als alternatief tijdens radioprogramma's; weergave nog te controleren.

## Integratie 0.5.6 – 0.5.2

- Rood-petrol Control Center met albumhoezen, rangnummerbadge, countdown per seconde, programmavoortgang en servermonitoring.
- Openbaar geladen Top 2000-logo.
- Afgespeelde en resterende noteringen.

## Integratie 0.5.1

- Automatisch zijbalkpaneel zonder extra kaartafhankelijkheden.
- Gebruik van de werkelijke entiteits-ID's.

## Integratie 0.3.1

- Automatische verbinding met de app uit deze repository.
- Handmatige configuratie voor externe servers.

## App 0.2.6

- Excel-parser verder begrensd, inclusief aantal werkbladen en versleutelde archieven.
- Back-up van vorige canonieke ranglijst en gesynchroniseerde databaselezers.
- Standalone Docker gebruikt dezelfde kerncode.
- Praktijktest nog vereist.

## App 0.2.5

- Eigen app-icoon en logo toegevoegd, in dezelfde stijl als de integratie.

## App 0.2.4

- Verzoektoken voor imports, bestandslimieten, gelijktijdige imports blokkeren en veilige foutmeldingen.
- Canonieke Excel-bestanden krijgen voorrang.
- Hostpoort standaard uitgeschakeld voor nieuwe installaties.
- Praktijktest nog vereist.

## App 0.2.3

- Import van officiële Excel-ranglijsten via de beheerpagina; XLS-import van 2025 succesvol getest.

## V1.0 – gepland

- Mobiele praktijktest, definitieve privacy- en veiligheidscontrole en documentatie.
- Live ranglijstverwerking van 2026 nog niet in de uitzending getest.


