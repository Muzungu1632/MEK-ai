// MEK-ai beta · walkthrough: elke knop en elke scène van de app doorlopen
import test from "node:test";
import assert from "node:assert/strict";
import { startSessie, verwerkAntwoord, sluitSessie, woordveldSessie } from "../src/logic/session.js";
import { vuurStatus, voerVuur } from "../src/logic/streak.js";
import { BEGRIPPEN, koppelVraag, weekGedicht } from "../src/logic/wordfields.js";
import { letterOpIndex, woordVoltooid } from "../src/logic/letterwheel.js";
import { maakPrivacyInstellingen, apiActieToegestaan, inzichtScherm, wisAlles } from "../src/logic/privacy.js";
import { interpreteerEvent } from "../src/logic/dialinput.js";
import { maakEvent, valideerEvent } from "../src/logic/protocol.js";
import { volgendeBocht } from "../src/logic/paradoxpad.js";

const kenmerken = { timeToFirstMoveMs: 700, directionReversals: 1, microMoves: 2, dwellPerOptionMs: [300, 300, 300, 300] };
const vraag = { id: "w1", categorie: "Logica", punten: 3, goedIndex: 0, antwoorden: ["a", "b", "c", "d"], feedbackGoed: "ok", feedbackFout: "kijk" };

test("walkthrough: de hele app, knop voor knop, scène voor scène", () => {
  // 1. Ontwaking: sessie starten
  const s = startSessie({ traject: [], baseline: null, avondWoorden: [] });
  assert.equal(s.fase, "ontwaking");

  // 2. Dialoog: drie vragen beantwoorden (knoppen: draai + bevestig)
  verwerkAntwoord(s, vraag, 0, kenmerken);
  verwerkAntwoord(s, vraag, 1, kenmerken);
  const r3 = verwerkAntwoord(s, vraag, 0, kenmerken);
  assert.ok(r3.aarzelscore >= 0);

  // 3. Woord-velden: elk begrip klikbaar, koppeling werkt
  for (const b of BEGRIPPEN) {
    const v = woordveldSessie(b, BEGRIPPEN[(BEGRIPPEN.indexOf(b) + 1) % BEGRIPPEN.length]);
    assert.ok(v.vraag.includes(b));
  }

  // 4. Vuur: status + voeren (knop: tik)
  let v = vuurStatus([]);
  assert.equal(v.vlam, 0);
  const dag = voerVuur([{ datum: "2026-12-28", geoefend: false }]);
  v = vuurStatus([dag]);
  assert.equal(v.vlam, 1);
  assert.equal(v.knetter, true);

  // 5. Dichtknop: letterwiel per letter + woordvalidatie
  let letters = [];
  for (const l of ["v", "r", "e", "d", "e"]) letters.push(letterOpIndex("abcdefghijklmnopqrstuvwxyz".indexOf(l)));
  const w = woordVoltooid(letters);
  assert.equal(w.klaar, true);
  assert.equal(w.woord, "vrede");
  const gedicht = weekGedicht([{ woord: "vrede" }, { woord: "rust" }]);
  assert.equal(gedicht.regels.length, 2);

  // 6. Privacy: alle standen van het slotje
  const p = maakPrivacyInstellingen();
  assert.equal(apiActieToegestaan(p, { type: "diepgang" }), false);
  assert.ok(inzichtScherm(p, "geen").tekst.includes("blijft"));
  const pAan = { ...p, apiVoorDiepgang: true };
  assert.equal(apiActieToegestaan(pAan, { type: "diepgang" }), true);
  assert.equal(apiActieToegestaan(pAan, { type: "quiz" }), false);
  const schoon = wisAlles({ traject: [1], baseline: 1, avondWoorden: ["x"] });
  assert.equal(schoon.traject.length, 0);

  // 7. Bedieningsgrammatica: alle knop-varianten
  assert.equal(interpreteerEvent({ neerMs: 0, losMs: 100 }, 0, 200).type, "bevestig");
  assert.equal(interpreteerEvent({ neerMs: 0, losMs: 3500 }, 0, 4000).type, "vertel-meer");
  assert.equal(interpreteerEvent({ neerMs: 0 }, 2, 3200).type, "shift");
  assert.equal(interpreteerEvent(null, -3, 100).type, "draai");

  // 8. Protocol: alle event-types valide
  for (const t of ["draai", "bevestig", "vertel-meer", "shift", "buzz", "rfid", "aarzel", "status"]) {
    assert.equal(valideerEvent(maakEvent(t, {})), true, `event ${t}`);
  }

  // 9. Paradoxen-pad: beide paradoxen doorlopen
  const b1 = volgendeBocht(0, 1);
  const b2 = volgendeBocht(b1.volgendeIndex, 0);
  assert.ok(b1.reactie.length > 0 && b2.reactie.length > 0);

  // 10. Sessie afsluiten met avond-woord
  const slot = sluitSessie(s, "vrede");
  assert.equal(slot.avondWoord, "vrede");
  assert.equal(slot.totaal, 6); // twee goede antwoorden van 3 punten
  assert.ok(slot.text.includes("punten"));
});
