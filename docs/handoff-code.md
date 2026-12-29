# Handoff: MEK-ai beta 1.1 → Vibe Code

Dit document is de startramp voor een Vibe Code-sessie. Lees dit eerst, volg daarna de taken in volgorde.

## 0. Context (in één alinea)

MEK-ai is een persoonlijke, socratische AI in twee delen: de **M5Dial** (fysieke knop, ESP32-S3) als hand/controller, en een **telefoon-PWA** als toneel. Design-taal: Monument Valley/Escher (stil, pastel, draaiende werelden). Privacy-eerst: lokaal model op de telefoon, API (Mistral) standaard uit. Alles staat in `docs/productvisie.md`.

## 1. Wat al bestaat (niet opnieuw bouwen)

- `app/src/logic/*.js` — 11 toetsbare kernmodules (quiz, hesitation, difficulty, wordfields, privacy, streak, dialinput, protocol, session, letterwheel, paradoxpad, dialoog, wsserver)
- `app/test/*.mjs` — **32 tests, 10 ronden groen**: run `node --test app/test/run-tests.mjs app/test/integration.mjs app/test/walkthrough.mjs`
- `app/firmware/controls/controls.ino` — bedieningslaag PoC (kort/lang/shift, JSON over serieel)
- `app/firmware/hesitation-poc/hesitation_poc.ino` — aarzel-meter PoC
- `docs/productvisie.md` — volledige productvisie

## 2. Taak 1 (nu): WebSocket in de firmware

**Doel:** `controls.ino` stuurt dezelfde JSON-events (`{"v":"0.1","type":"draai|bevestig|vertel-meer|shift|rfid","payload":{...}}`) over WebSocket in plaats van alleen serieel, naar de telefoon-hub op het lokale netwerk.

- Gebruik een ESP32 WebSocket-client (bijv. `WebSocketsClient` van Links2004, of ArduinoJson + eigen frames als je geen lib wilt).
- Verbind op boot met `ws://<telefoon-ip>:<poort>/ws` (poort vast: 8080). Bij verbroken verbinding: automatisch herverbinden met backoff, en events bufferen (max 50) tot de verbinding terug is.
- Houd de seriële output ernaast voor debug.
- Definieer in `app/src/logic/protocol.js` de server-kant van hetzelfde protocol; breid `wsserver.js` uit tot een hub die meerdere Dial-clients aankan (nu: één client).

**Klaar als:** de integratie-test in `app/test/integration.mjs` ook slaagt tegen een mock-ESP32 (een Node script dat zich als Dial gedraagt en via WS verbinden events stuurt).

## 3. Taak 2: PWA-skelet als WS-client

- `app/pwa/` met een minimale PWA (manifest + service worker) die:
  - de WS-hub draait (hergebruik `wsserver.js` in een kleine Node dev-server, of implementeer de hub in de PWA via een lokale WS-server op de telefoon — kies wat op de telefoon haalbaar is; documenteer de keuze),
  - De Dialoog-scherm toont (vraag + 4 antwoorden + score), Bestand: `app/pwa/dialoog.html` + `app/pwa/dialoog.js`, Monument Valley-kleuren: crème #FAF3E3, zand #E8D5B0, terracotta #C4694F, teal #4E8B84, inkt #2E2A26,
  - reageert op inkomende events via `dialoog.js` (verwerkDialEvent) en stuurt feedback naar de Dial.

**Klaar als:** op de telefoon geopende PWA toont de vraag zodra een (gemockte) Dial verbindt, en een bevestig-event levert feedback + score op beide zijden.

## 4. Taak 3: aarzel-meter in de live flow

Koppel `hesitation.js` aan de binnenkomende draai-events (timestamps), kalibreer baseline na 20 vragen, toon bij `opvallend: true` de socratische opmerking in de PWA (avondsectie "Het Verhoor").

## 5. Werkregels

- Eerst werkend, dan mooi. Elke Änderung heeft een test.
- Run voor elke push: `node --test app/test/*.mjs` — alles moet groen blijven (nu 32 tests).
- Privacy-regels zijn hard: geen telemetry, API default uit, wisAlles moet werken. Tests bewaken dit.
- Commit-boodschappen in het Nederlands, kort.
- Twijfel je over een ontwerpkeuze? Check `docs/productvisie.md` sectie 4/7/8.

## 6. Handige verwijzingen

- Productvisie: `docs/productvisie.md`
- Aarzel-meter ontwerp: `docs/hesitation-sensor.md`
- Hesitation PoC: `app/firmware/hesitation-poc/hesitation_poc.ino`
- Tests: `app/test/` (run-tests.mjs = unit, integration.mjs = WS end-to-end, walkthrough.mjs = hele app doorlopen)
