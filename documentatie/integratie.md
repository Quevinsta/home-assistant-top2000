# Automatische integratie

Ontwikkelversie 0.3.0. Kopieer voor een handmatige test de map `custom_components/top2000` naar de gelijknamige map in de Home Assistant-configuratiemap en herstart Home Assistant. Voeg daarna de integratie Top 2000 toe via Instellingen, Apparaten & diensten. Vul het bereikbare lokale adres van de Top 2000-server in, inclusief poort 5060. Het voorgestelde localhost-adres werkt niet bij iedere installatie.

Gebruik `home-assistant/dashboard-integratie.yaml` voor de integratie. Installeer button-card vooraf. Voeg geen dubbele REST-sensoren of testhelper toe. De vier sensoren en testschakelaar worden automatisch aangemaakt. Bij bestaande entiteiten kunnen afwijkende entiteitsnamen ontstaan.

Marketplace-distributie, automatische adresdetectie en praktijktests volgen nog.
