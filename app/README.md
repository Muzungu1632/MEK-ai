# MEK-ai app (beta 1.1)

## Nieuw in beta 1.1 (WebSocket + De Dialoog)
- `src/logic/wsserver.js`: minimale RFC6455 WebSocket-server zonder externe pakketten (handshake, frames, ping/pong).
- `src/logic/dialoog.js`: server-zijde sessie-state machine: vraag -> draai/bevestig-events -> aarzel-meting uit event-timing -> feedback + score + adaptieve volgende vraag.
- `test/integration.mjs`: end-to-end over een echte WS-verbinding (Node WebSocket client): vraag, aarzel-meting, feedback, klar-afhandeling, rfid, ongeldige events.
- `test/walkthrough.mjs`: loopt elke knop en elke scène van de app door (10 secties).

## Teststatus
`node --test test/run-tests.mjs test/integration.mjs test/walkthrough.mjs` = 32 tests. 10 achtereenvolgende ronden gedraaid: 10 x 32/32 pass, 0 fail.

## Gevonden en gefixt in deze iteratie
- Server hield event-loop vast (sockets werden niet gedestroyd) -> sluit()-helper.
- rfid werd geweigerd ná sessie-aftexprong -> rfid-afhandeling verplaatst vóór de klaar-check.
- draai-eventsWWGaven ongenummerde status-berichten die de test-wachtrij vervuilden -> alle retourwaarden zijn nu events.
- Test-wachtrij matcht nu op type én payload-predicaat.
