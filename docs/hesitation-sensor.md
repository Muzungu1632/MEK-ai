# Hesitation-sensor (aarzel-knop)

Proof-of-concept: de M5Dial-encoder als sensor voor twijfel.

## Idee

De encoder is per definitie een rijkdomte-meter. Uit de pulsenstroom trekken we per quizvraag kenmerken die samengevat een aarzel-score opleveren:

- `time_to_first_move_ms`: reactietijd vanaf het tonen van de vraag
- `direction_reversals`: heen-en-weer draaien
- `overshoot`: voorbijschieten en terugdraaien
- `dwell_per_option_ms[]: hoelang boven elke optie "gehangen"
- `micro_moves`: schokkerige mini-draaibewegingen

## Pijplijn

1. **Firmware meet** (dit PoC): ruwe kenmerken per antwoordmoment, JSON-event.
2. **Telefoon normaliseert**: aarzel-score 0-100 t.o.v. je eigen baseline per categorie.
3. **AI interpreteert**: Mistral-model krijgt één zin metadata en formuleert de socratische avondvraag ("Je twijfelde lang bij de logica-vraag, vertel er eens over").
4. **Dial toont**: bij hoge score een klein "..." symbool na het antwoord.

## Status

- [x] Firmware-PoC met kenmerk-extractie (seriele JSON-uitvoer)
- [ ] WebSocket-transport naar de telefoon
- [ ] Baseline-kalibratie op de telefoon
- [ ] Avondreflectie-prompt (Mistral API)

PoC: `firmware/hesitation-poc/hesitation_poc.ino`
