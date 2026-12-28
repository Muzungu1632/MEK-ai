// MEK-ai beta · De Dialoog over WebSocket: server-zijde sessie-state machine
// Stroom: telefoon opent WS -> server stuurt vraag -> Dial-events (draai/bevestig) ->
// server meet aarzel uit event-timing -> stuurt feedback + score -> volgende vraag.

import { aarzelscore, kalibreerBaseline, normaalScore } from "./hesitation.js";
import { volgendeMoeilijkheid, pasVraagAan } from "./difficulty.js";
import { valideerEvent, maakEvent } from "./protocol.js";

export const VRAGEN = [
  { id: "q1", categorie: "Logica", tekst: "Alle klagers wonen boven. Boven woont één iemand. Wat volgt er NIET uit?", antwoorden: ["Meer klagers", "Bovenbuur klaagt", "Beneden klaagt ook", "Niets klacht"], goedIndex: 0, punten: 3, moeilijkheid: 1, feedbackGoed: "Mooi. Stil genoteerd.", feedbackFout: "Kijk naar wat de bewering suggereert versus wat het toelaat." },
  { id: "q2", categorie: "Biologie", tekst: "Wat is het enige harde onderdeel van een octopus?", antwoorden: ["De snavel", "De schelp", "De ogen", "Geen"], goedIndex: 0, punten: 3, moeilijkheid: 1, feedbackGoed: "Precies.", feedbackFout: "Denk aan wat een octopus wél heeft om te eten." },
  { id: "q3", categorie: "Filosofie", tekst: "Als alles verandert, wat is dan 'hetzelfde' aan jou?", antwoorden: ["Mijn lichaam", "Mijn herinneringen", "Mijn keuzes", "Niets is hetzelfde"], goedIndex: 2, punten: 4, moeilijkheid: 2, feedbackGoed: "Een socratische wending.", feedbackFout: "Geen fout, wel een andere deur. Vertel eens." },
];

export function maakDialoogSessie() {
  return {
    vraagIndex: 0,
    resultaten: [],
    aarzelscores: [],
    eventLog: [], // {t, type, payload} voor aarzel-meting
    vraagGetoondOp: null,
    klaar: false,
  };
}

export function startVraag(sessie, index) {
  const richting = sessie.resultaten.length >= 3 ? volgendeMoeilijkheid(sessie.resultaten) : 0;
  const basis = VRAGEN[index % VRAGEN.length];
  const vraag = pasVraagAan(basis, richting);
  sessie.vraagIndex = index;
  sessie.vraagGetoondOp = Date.now();
  sessie.eventLog = [];
  return maakEvent("vraag", { id: vraag.id, categorie: vraag.categorie, tekst: vraag.tekst, antwoorden: vraag.antwoorden, moeilijkheid: vraag.moeilijkheid });
}

export function verwerkDialEvent(sessie, event, nu = Date.now()) {
  if (!valideerEvent(event)) return maakEvent("status", { ok: false, reden: "ongeldig-event" });
  if (event.type === "rfid") {
    return maakEvent("sessie-start", { metChip: true });
  }
  if (sessie.klaar) return maakEvent("status", { ok: false, reden: "sessie-afgerond" });

  if (event.type === "draai") {
    sessie.eventLog.push({ t: nu, type: "draai", delta: event.payload?.delta ?? 0 });
    return maakEvent("status", { ok: true, type: "draai" });
  }
  if (event.type === "bevestig") {
    // aarzel-kenmerken uit de event-log
    const log = sessie.eventLog;
    const draaien = log.filter((e) => e.type === "draai");
    const timeToFirstMoveMs = draaien.length ? draaien[0].t - sessie.vraagGetoondOp : nu - sessie.vraagGetoondOp;
    let reversals = 0;
    for (let i = 1; i < draaien.length; i++) {
      if ((draaien[i].delta > 0) !== (draaien[i - 1].delta > 0)) reversals++;
    }
    const micro = draaien.filter((d, i) => i > 0 && d.t - draaien[i - 1].t < 150 && Math.abs(d.delta) <= 1).length;
    const dwellPerOptionMs = [draaien.length ? timeToFirstMoveMs : 0, 0, 0, 0];
    const kenmerken = { timeToFirstMoveMs, directionReversals: reversals, microMoves: micro, dwellPerOptionMs, overshoot: reversals > 0 };
    const score = aarzelscore(kenmerken);
    sessie.aarzelscores.push(score);

    const vraag = VRAGEN[sessie.vraagIndex % VRAGEN.length];
    const gekozen = event.payload?.index ?? (sessie.eventLog.filter((e) => e.type === "draai").length % vraag.antwoorden.length);
    const goed = gekozen === vraag.goedIndex;
    const resultaat = { vraagId: vraag.id, goed, punten: goed ? vraag.punten : 0 };
    sessie.resultaten.push(resultaat);

    const baseline = kalibreerBaseline(sessie.aarzelscores.slice(0, -1));
    const genormeerd = normaalScore(score, baseline);

    const klaar = sessie.resultaten.length >= VRAGEN.length;
    if (klaar) sessie.klaar = true;

    return maakEvent("feedback", {
      resultaat,
      aarzelscore: score,
      opvallend: genormeerd.opvallend,
      socratischeOpmerking: genormeerd.zin,
      volgendeVraag: !klaar ? VRAGEN[(sessie.vraagIndex + 1) % VRAGEN.length].id : null,
      klaar,
      totaal: sessie.resultaten.reduce((s, r) => s + r.punten, 0),
    });
  }
  return maakEvent("status", { ok: true, type: event.type });
}
