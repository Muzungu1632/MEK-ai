# MEK-ai app (beta 1.0)

Eerste werkende beta van de app-logica en bedieningslaag.

## Wat erin zit
- **Kernlogica** (`src/logic/`, toetsbaar, geen UI-afhankelijkheden):
  - quiz.js: Dialoog van de Dag, stil scoren, opbouwend
  - hesitation.js: aarzel-meter met baseline-kalibratie
  - difficulty.js: stille adaptieve moeilijkheid
  - wordfields.js: Woord-velden en weekgedicht
  - privacy.js: lokaal eerst, API standaard uit, wisrecht
  - streak.js: Het Vuur, vriendelijk, datum-contiguous
  - dialinput.js: grammatica (kort/lang/shift)
  - protocol.js: Dial-telefoon events v0.1
  - session.js: dagflow van Ontwaking tot Dichtknop
  - letterwheel.js / paradoxpad.js: Dichtknop en Paradoxen-pad
- **Tests**: `node --test test/run-tests.mjs` · 29 tests, 10 iteraties, alles groen.
- **Firmware**: `firmware/controls/controls.ino`: besturingslaag (kort/lang/shift), JSON-events over serieel; WebSocket-transport is de volgende stap.

## Gerapporteerde bugs uit de iteraties (gefixt)
1. Te korte historie gaf onterecht moeilijkheid "omhoog" (nu: niets veranderen).
2. wisAlles bevatte een typefout en crashte (opslag.avondWoorden).
3. Het Vuur telde door over een ontbrekende dag (nu: datum-contiguïteit).
