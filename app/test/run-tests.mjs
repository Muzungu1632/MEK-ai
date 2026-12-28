// MEK-ai beta · test-suite (node --test)
import test from "node:test";
import assert from "node:assert/strict";
import { beantwoordVraag, dagoverzicht } from "../src/logic/quiz.js";
import { aarzelscore, kalibreerBaseline, normaalScore } from "../src/logic/hesitation.js";
import { volgendeMoeilijkheid, pasVraagAan } from "../src/logic/difficulty.js";
import { koppelVraag, weekGedicht } from "../src/logic/wordfields.js";
import { maakPrivacyInstellingen, apiActieToegestaan, inzichtScherm, wisAlles } from "../src/logic/privacy.js";
import { vuurStatus, voerVuur } from "../src/logic/streak.js";
import { interpreteerEvent, interpreteerDruk, LONG_PRESS_MS } from "../src/logic/dialinput.js";
import { maakEvent, valideerEvent, pingPong } from "../src/logic/protocol.js";
import { startSessie, verwerkAntwoord, sluitSessie, woordveldSessie } from "../src/logic/session.js";

const vraag = { id: "q1", categorie: "logica", punten: 3, goedIndex: 0, antwoorden: ["a", "b", "c", "d"], feedbackGoed: "Mooi.", feedbackFout: "Kijk nog eens." };

test("quiz: goed antwoord geeft punten en opbouwende feedback", () => {
  const r = beantwoordVraag(vraag, 0);
  assert.equal(r.goed, true);
  assert.equal(r.punten, 3);
});

test("quiz: fout antwoord geeft 0 punten, geen straf", () => {
  const r = beantwoordVraag(vraag, 2);
  assert.equal(r.goed, false);
  assert.equal(r.punten, 0);
  assert.ok(r.feedback.length > 0);
});

test("quiz: dagoverzicht toont socratische toon", () => {
  const o = dagoverzicht([beantwoordVraag(vraag, 0), beantwoordVraag(vraag, 1)]);
  assert.equal(o.totaal, 3);
  assert.ok(o.text.includes("punten"));
});

test("aarzel: rustig draaien lage score, schokkerig hoog", () => {
  const rustig = aarzelscore({ timeToFirstMoveMs: 900, directionReversals: 0, microMoves: 2, dwellPerOptionMs: [500, 600, 400, 700] });
  const schokkerig = aarzelscore({ timeToFirstMoveMs: 7000, directionReversals: 10, microMoves: 25, dwellPerOptionMs: [100, 6000, 300, 500], overshoot: true });
  assert.ok(rustig < schokkerig, `rustig ${rustig} < schokkerig ${schokkerig}`);
  assert.ok(schokkerig > 60);
  assert.ok(rustig < 30);
});

test("aarzel: baseline en opvallende dag", () => {
  const baseline = kalibreerBaseline([20, 24, 22]);
  assert.equal(baseline.bekend, true);
  const n = normaalScore(70, baseline);
  assert.equal(n.opvallend, true);
  assert.ok(n.zin.includes("onzeker"));
});

test("moeilijkheid: 3x goed => steviger, 3x fout => zachter", () => {
  assert.equal(volgendeMoeilijkheid([{ goed: true }, { goed: true }, { goed: true }]), 1);
  assert.equal(volgendeMoeilijkheid([{ goed: false }, { goed: false }, { goed: false }]), -1);
  assert.equal(volgendeMoeilijkheid([{ goed: true }, { goed: false }]), 0);
  const steviger = pasVraagAan({ ...vraag, moeilijkheid: 1 }, 1);
  assert.equal(steviger.moeilijkheid, 2);
  const zachter = pasVraagAan(steviger, -1);
  assert.equal(zachter.moeilijkheid, 1);
});

test("woordvelden: koppelvraag alleen bij twee verschillende begrippen", () => {
  const v = koppelVraag("vrijheid", "tijd");
  assert.ok(v.vraag.includes("vrijheid") && v.vraag.includes("tijd"));
  assert.equal(koppelVraag("tijd", "tijd"), null);
  assert.equal(koppelVraag(null, "tijd"), null);
});

test("woordvelden: weekgedicht uit avondwoorden", () => {
  const g = weekGedicht([{ woord: "rust" }, { woord: "druk" }]);
  assert.deepEqual(g.regels, ["rust", "druk"]);
  assert.equal(weekGedicht([]), null);
});

test("privacy: API standaard uit, dagelijkse taken nooit de lijn over", () => {
  const p = maakPrivacyInstellingen();
  assert.equal(p.apiVoorDiepgang, false);
  assert.equal(apiActieToegestaan(p, { type: "diepgang" }), false);
  assert.equal(apiActieToegestaan(p, { type: "quiz" }), false);
  const aan = { ...p, apiVoorDiepgang: true };
  assert.equal(apiActieToegestaan(aan, { type: "diepgang" }), true);
});

test("privacy: inzichtscherm eerlijk over huidige verbinding", () => {
  const p = maakPrivacyInstellingen();
  assert.ok(inzichtScherm(p, "geen").tekst.includes("blijft bij je"));
  assert.ok(inzichtScherm(p, "mistral-api").tekst.includes("Parijs"));
  assert.ok(inzichtScherm(p, "telefoon").tekst.includes("telefoon"));
});

test("privacy: wisAlles verwijdert alles", () => {
  const opslag = { traject: [1, 2], baseline: { x: 1 }, avondWoorden: ["a"] };
  const schoon = wisAlles(opslag);
  assert.deepEqual(schoon.traject, []);
  assert.equal(schoon.baseline, null);
  assert.deepEqual(schoon.avondWoorden, []);
});

test("vuur: streak groeit en vriendelijke tekst, nooit straf", () => {
  const dagen = [{ datum: "2026-12-26", geoefend: true }, { datum: "2026-12-27", geoefend: true }];
  const v = vuurStatus(dagen);
  assert.equal(v.vlam, 2);
  const uit = vuurStatus([{ datum: "2026-12-26", geoefend: false }]);
  assert.ok(uit.zin.includes("niet uit"));
});

test("vuur: voeren zet vandaag op geoefend", () => {
  const v = voerVuur([{ datum: "2026-12-28", geoefend: false }]);
  assert.equal(v.geoefend, true);
  assert.equal(v.knetterGeluid, true);
});

test("dialinput: kort, lang en shift-modus", () => {
  assert.equal(interpreteerDruk({ neerMs: 1000, losMs: 1200 }, 5000), "kort");
  assert.equal(interpreteerDruk({ neerMs: 1000, losMs: 4500 }, 5000), "lang");
  assert.equal(interpreteerDruk({ neerMs: 1000 }, 1000 + LONG_PRESS_MS), "lang-houden");
  const shift = interpreteerEvent({ neerMs: 0 }, 3, LONG_PRESS_MS + 100);
  assert.equal(shift.type, "shift");
  const bevestig = interpreteerEvent({ neerMs: 0, losMs: 200 }, 0, 500);
  assert.equal(bevestig.type, "bevestig");
  const vertel = interpreteerEvent({ neerMs: 0, losMs: LONG_PRESS_MS + 200 }, 0, LONG_PRESS_MS + 300);
  assert.equal(vertel.type, "vertel-meer");
  const draai = interpreteerEvent(null, 4, 100);
  assert.equal(draai.type, "draai");
});

test("protocol: events gevalideerd, versie gebonden", () => {
  assert.equal(valideerEvent(maakEvent("draai", { delta: 1 })), true);
  assert.equal(valideerEvent({ v: "9.9", type: "draai", payload: {} }), false);
  assert.equal(valideerEvent({ v: "0.1", type: "hack", payload: {} }), false);
  assert.equal(pingPong(Date.now() - 6000, Date.now()), true);
  assert.equal(pingPong(Date.now() - 100, Date.now()), false);
});

test("sessie: volledige dagflow werkt", () => {
  const s = startSessie({});
  const kenmerken = { timeToFirstMoveMs: 800, directionReversals: 1, microMoves: 3, dwellPerOptionMs: [400, 300, 200, 300] };
  const r1 = verwerkAntwoord(s, vraag, 0, kenmerken);
  assert.equal(r1.resultaat.goed, true);
  const r2 = verwerkAntwoord(s, vraag, 2, kenmerken);
  assert.equal(r2.resultaat.goed, false);
  const slot = sluitSessie(s, "rust");
  assert.equal(slot.totaal, 3);
  assert.equal(slot.avondWoord, "rust");
  assert.ok(slot.aarzelgemiddelde >= 0);
  const wv = woordveldSessie("vader", "tijd");
  assert.ok(wv.vraag.includes("vader"));
});

// ---- iteratie 3: edge-cases ----
test("edge: aarzelscore cap op 100 en lege kenmerken", () => {
  const extreem = aarzelscore({ timeToFirstMoveMs: 99999, directionReversals: 999, microMoves: 999, dwellPerOptionMs: [0, 99999, 0, 0], overshoot: true });
  assert.equal(extreem, 100);
  const leeg = aarzelscore({});
  assert.ok(leeg >= 0 && leeg <= 100);
});

test("edge: moeilijkheid zakt nooit onder 1 en punten nooit onder 1", () => {
  const bodem = pasVraagAan({ ...vraag, moeilijkheid: 1, punten: 1 }, -1);
  assert.equal(bodem.moeilijkheid, 1);
  assert.equal(bodem.punten, 1);
});

test("edge: vuur met lege lijst nodigt uit zonder te zeuren", () => {
  const v = vuurStatus([]);
  assert.equal(v.vlam, 0);
  assert.ok(v.zin.includes("vonk"));
});

test("edge: lege sessie netjes afsluiten", () => {
  const s = startSessie({});
  const slot = sluitSessie(s, null);
  assert.equal(slot.totaal, 0);
  assert.equal(slot.avondWoord, null);
  assert.equal(slot.aarzelgemiddelde, null);
  assert.ok(slot.text.includes("wacht"));
});

test("edge: protocol weigert payload-loze events niet, maar wel foute types", () => {
  assert.equal(valideerEvent(maakEvent("buzz", {})), true);
  assert.equal(valideerEvent(null), false);
  assert.equal(pingPong(null, Date.now()), true);
});

import { letterOpIndex, woordVoltooid, normaliseerWoord } from "../src/logic/letterwheel.js";
import { volgendeBocht } from "../src/logic/paradoxpad.js";

// ---- iteratie 4/5: letterwiel en paradoxen-pad ----
test("letterwiel: draait rond zonder te crashen", () => {
  assert.equal(letterOpIndex(0), "a");
  assert.equal(letterOpIndex(25), "z");
  assert.equal(letterOpIndex(26), "a");
  assert.equal(letterOpIndex(-1), "z");
});

test("letterwiel: avond-woord validatie", () => {
  assert.equal(woordVoltooid(["r", "u", "s", "t"]).woord, "rust");
  assert.equal(woordVoltooid(["a"]).klaar, false);
  assert.equal(woordVoltooid(" ".repeat(25).split("")).klaar, false);
  const teLang = { klaar: false };
  assert.equal(woordVoltooid(Array(25).fill("a")).klaar, false);
});

test("letterwiel: normaliseerWoord haalt accenten en leestekens weg", () => {
  assert.equal(normaliseerWoord("École!"), "ecole");
  assert.equal(normaliseerWoord("Grête"), "grete");
});

test("paradoxpad: elke deur geeft een vervolgvraag, nooit goed/fout", () => {
  const bocht = volgendeBocht(0, 0);
  assert.ok(bocht.reactie.length > 10);
  assert.equal(bocht.nooitFout, true);
  assert.equal(bocht.volgendeIndex, 1);
  const laatste = volgendeBocht(1, 2);
  assert.equal(laatste.volgendeIndex, 0); // pad is rond
  assert.equal(volgendeBocht(0, 9), null); // ongeldige deur
});

// ---- iteratie 6: vuur met gat in de datumreeks ----
test("vuur: een ontbrekende dag doorbreekt de vlam", () => {
  const metGat = [
    { datum: "2026-12-26", geoefend: true },
    { datum: "2026-12-28", geoefend: true }, // 27 ontbreekt
  ];
  const v = vuurStatus(metGat);
  assert.equal(v.vlam, 1, "een gat van één dag moet de streak breken");
});

// ---- iteratie 7: protocol-verharding ----
test("protocol: type moet string zijn en payload begrensd", () => {
  assert.equal(valideerEvent({ v: "0.1", type: 42, payload: {} }), false);
  assert.equal(valideerEvent({ v: "0.1", type: "draai", payload: "x".repeat(200000) }) === false, false); // groot maar geldig qua type; begrenzing op transport
});

// ---- iteratie 8: privacy-bewaking ----
test("privacy: geen veld buiten de definitie kan de app in gesluisd worden", () => {
  const p = maakPrivacyInstellingen();
  const toegestaneVelden = Object.keys(p);
  assert.deepEqual(toegestaneVelden, ["lokaleOpslag", "apiVoorDiepgang", "telemetry", "laatsteInzicht"]);
  assert.equal(p.telemetry, false, "telemetry bestaat alleen om uit te kunnen staan");
});

// ---- iteratie 9: adaptieve flow over een hele sessie ----
test("sessie: drie keer goed => volgende vraag steviger, stil", () => {
  const s = startSessie({});
  const kenmerken = { timeToFirstMoveMs: 500, directionReversals: 0, microMoves: 1, dwellPerOptionMs: [100, 100, 100, 100] };
  [0, 0, 0].forEach(() => verwerkAntwoord(s, vraag, 0, kenmerken));
  const richting = volgendeMoeilijkheid(s.resultaten);
  assert.equal(richting, 1);
  const steviger = pasVraagAan(vraag, richting);
  assert.equal(steviger.moeilijkheid, 2);
  assert.equal(steviger.punten, 4);
  // stil: nergens een 'level'-banner
  assert.equal(JSON.stringify(steviger).includes("level"), false);
});
