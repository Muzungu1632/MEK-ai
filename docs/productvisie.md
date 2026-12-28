# MEK-ai: productvisie

*Versie 1.0 · 28 december 2026 · eigenaar: Maarten Klok · ontwikkeling: Vibe (Mistral)*

## 1. Kern

MEK-ai is een persoonlijke, socratische AI in twee gedaanten: **Theaetetus**, de filosoof in de software, en de **M5Dial**, de knop in je hand. Samen zijn ze een gesprekspartner die je voelt. De app hoort bij het persoonlijke ontwikkelingstraject van Maarten (tot eind 2029) maar is ontworpen als product: Europees, privacy-bewust, lokaal draaiend.

## 2. Design-taal: Monument Valley / Escher

- **Draaien is de metafoor**: de hele wereld van de app is gebouwd uit roterende structuren. Menus zijn geen lijsten maar trappen die meedraaien met de knop.
- **Onmogelijke geometrie als sfeer**: Escher-achtige trappen, torens en bruggen in zachte pastelkleuren (zandsteen, terracotta, stoffig teal, crème). serene, contemplatieve uitstraling; geen neon, geen confetti.
- **Socratische bescheidenheid**: geen level-banners, geen beloningen-regen, geen gamification-drift. De app past zich stil aan.
- **Technisch**: flat, geometrisch, uit code te bouwen (CSS/SVG/Lottie): isometrische tegels, roterende blokken, deeltjes als stofjes in licht.

## 3. De twee apparaten

| Rol | Apparaat | Wat het doet |
|---|---|---|
| De hand | M5Dial v1.1 (ESP32-S3) | Draaien, drukken, voelen; buzzer-herinneringen; RFID-sessiechip; aarzel-meter |
| Het toneel | Telefoon (PWA, iOS/Android) | Grote graphics, scènes, gesprek, voortgang; lokaal AI-model; verbinding met Europese API voor diepgang |

De Dial bedient alles wat op de telefoon speelt (WebSocket, 30-80 ms lokaal). De Dial zelf toont alleen korte status: hij is de knop, niet het scherm.

## 4. Bedieningsgrammatica (één laag voor alles)

- **Draaien**: navigatie en waarde (continu, met snelheid en richting als signaal)
- **Kort drukken**: bevestigen
- **Lang drukken (3 s)**: "vertel meer", context naar de telefoon
- **Lang drukken + draaien**: modifier (Shift-modus), bijv. moeilijkheid of volumekarakter
- **RFID-tik**: sessie starten, avond-return
- **Buzzer**: de Dial spreekt (uitnodiging, bevestiging, knetter van het vuur)
- **Aarzel-meter**: encoder-dynamiek (richtingsomkeringen, dwell, micro-moves) als twijfelsignaal (PoC in `firmware/hesitation-poc/`)

## 5. De vijf scènes (kerninteracties)

1. **De Ontwaking** (ochtend): Dial zoemt één keer, toont je avond-woord. Telefoon ontvouwt de dag-scène (roterende zonsopgang in MV-stijl).
2. **De Dialoog van de Dag** (quiz, nuchter vormgegeven): vraag op de telefoon, antwoord via de Dial. Scoren stil, logboek bijgewerkt.
3. **Het Verhoor** (avond): aarzel-data visualiseert waar je twijfelde; Theaetetus stelt de socratische vraag. Draaipatroon als lijntekening.
4. **Het Vuur** (streak): het kampvuur leeft op de telefoon (deeltjes-simulatie); de Dial voedt het (knetter-buzz). Vriendelijk, nooit verwijtend.
5. **De Dichtknop** (avond-woord): letterwiel op de Dial, typografische animatie op de telefoon; wekelijks je zeven woorden als gedicht.

## 6. Spelvormen (op de telefoon, bestuurd met de Dial)

| Vorm | Traint | Kern |
|---|---|---|
| De Tuin | doorzetten, reflectie | je binnenleven als langzaam groeiende tuin; Dial = gieter |
| De Spiegel | zelfkennis | dagelijkse vraag als gleuf tussen twee polen; positie draaien |
| Het Paradoxen-pad | logica, denken | wandeling langs door AI gegenereerde paradoxen; deuren via de Dial |
| De Stilte | aandacht, lichaamsbewustzijn | 2 min de Dial stil houden; trillingen als rimpels |
| De Woord-velden | reflectie | twee begrippen kiezen, AI verbindt ze in één vraag |
| De Akropolis | waarden | tempel van waarden, zuil per week |
| Slang / Kolommen / Pac-Man-rondje | reactie, planning | luchtige spellen; telefoon = scherm, Dial = controller |
| De Codeslot-kraker | logica | Mastermind-achtig; lange druk = AI-hint |

## 7. Het lerende systeem

- **Drie profielen**: kennis (wat/fout), gedrag (aarzel-patroon, reactietijd, speelstijl), persoonlijk (doelen, interesses, traject).
- **Adaptief, stil**: drie keer ruim boven eigen gemiddelde => iets lastiger; structurele aarzeling => zachtere vraag. Nooit zichtbaar als "level up".
- **AI-genereerde spelvormen**: sjabloon (1 fysieke handeling + 1 visualisatie + 1 reflectievraag) + profiel => nieuwe varianten, passend bij de speler.
- **Waakhond (vast):** moeilijkheid aanpassen om te laten groeien, nooit om langer vast te houden. Geen verslavingsmechanica's, geen "nog één potje"-drift.

## 8. Techniek & privacy

- **Firmware**: PlatformIO/Arduino (M5Dial v1.1; encoder zonder drukfunctie, knop onder scherm: drukken+draaien kan via aparte knop; lang-druk-modus heeft de voorkeur).
- **Telefoon**: PWA (React). Animaties uit code; beelden eventueel AI-gegenereerd; video kort per thema via AI-videogeneratoren (Veo/Runway/Sora) of stock/CC-materiaal. Geen YouTube-fragmenten in het product (auteursrecht).
- **AI**: lokaal open source model (Mistral open weights) voor eenvoudige taken; Mistral API voor diepgang. Vereist een performante telefoon; dit is eerlijk gecommuniceerd.
- **Transport**: Wi-Fi, WebSocket/MQTT; latency-eis < 200 ms.
- **Privacy-scherm**: draai naar het slot op de Dial, zie waar data op dat moment heen gaat.

## 9. Besloten bouwvolgorde (werkende software eerst)

1. Besturingslaag: kort/lang druk, draai, lang-druk-modus + WebSocket-transport naar de telefoon.
2. De Dialoog van de Dag (eerste volledige scène, nuchtere MV-vormgeving).
3. De Woord-velden (kern-reflectie-interactie).
4. De aarzel-meter integreren (kalibratie + avondprompt).
5. Stilte, Spiegel, Vuur en de luchtige spellen (Slang eerst).
6. AI-gegenereerde spelvormen (laatste fase).

Bewust gepauzeerd: levende Dial-sfeer-stand, Theaetetus-avatar (tekenklus), gezamenlijke streaks (wacht op tweede gebruiker).

## 10. Repo-overzicht

- `docs/productvisie.md` - dit document
- `docs/hesitation-sensor.md` - aarzel-meter ontwerp
- `firmware/hesitation-poc/hesitation_poc.ino` - PoC aarzel-meter
- Volgende commits: `firmware/controls/` (besturingslaag), `app/` (PWA-scènes)
