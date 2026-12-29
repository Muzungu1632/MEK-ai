/* MEK/ai web — Dialoog-tab: drive app/src/logic (protocol/dialoog/hesitation) vanuit de PWA.
   Keuze gedocumenteerd (handoff Taak 2): statische Pages-hosting kan geen WS-server draaien,
   dus de Dial wordt hier gesimuleerd met echte protocol-events via verwerkDialEvent. */
import { VRAGEN, maakDialoogSessie, startVraag, verwerkDialEvent } from "./app/src/logic/dialoog.js";
import { maakEvent } from "./app/src/logic/protocol.js";
import { kalibreerBaseline } from "./app/src/logic/hesitation.js";

const sessie = maakDialoogSessie();
let huidigeVraag = null;
let draaiTeller = 0;

function $(id) { return document.getElementById(id); }

function renderVraag() {
  const ev = startVraag(sessie, sessie.vraagIndex);
  huidigeVraag = VRAGEN[sessie.vraagIndex % VRAGEN.length];
  const box = $("dialoog-vraag");
  box.innerHTML = "";
  const cat = document.createElement("p");
  cat.className = "hint";
  cat.textContent = "Categorie: " + ev.payload.categorie + " · moeilijkheid " + "★".repeat(ev.payload.moeilijkheid);
  const t = document.createElement("h3");
  t.textContent = ev.payload.tekst;
  box.appendChild(cat); box.appendChild(t);
  const list = $("dialoog-antwoorden");
  list.innerHTML = "";
  ev.payload.antwoorden.forEach((a, i) => {
    const b = document.createElement("button");
    b.className = "quiz-opt dialoog-opt";
    b.textContent = (i + 1) + ". " + a;
    b.onclick = () => bevestig(i);
    list.appendChild(b);
  });
  $("dialoog-score").textContent = "Score: " + sessie.resultaten.reduce((s, r) => s + r.punten, 0) + " · vraag " + (sessie.vraagIndex + 1) + "/" + VRAGEN.length;
  $("dialoog-aarzel").textContent = "Aarzel-meter: " + (sessie.aarzelscores.length ? sessie.aarzelscores[sessie.aarzelscores.length - 1] + "/100" : "—") +
    " (baseline na " + sessie.aarzelscores.length + " vragen: " + (kalibreerBaseline(sessie.aarzelscores).bekend ? kalibreerBaseline(sessie.aarzelscores).gemiddelde : "nog Onbekend") + ")";
  $("dialoog-feedback").textContent = "";
}

function bevestig(index) {
  const ev = verwerkDialEvent(sessie, maakEvent("bevestig", { index }), Date.now());
  if (ev.type === "feedback") {
    const f = $("dialoog-feedback");
    f.textContent = (ev.payload.resultaat.goed ? "✅ " + huidigeVraag.feedbackGoed : "❌ " + huidigeVraag.feedbackFout) +
      (ev.payload.opvallend ? " 🕰️ Aarzel opgemeten — " + ev.payload.socratischeOpmerking : "") +
      " (aarzel " + ev.payload.aarzelscore + "/100)";
    if (ev.payload.klaar) {
      f.textContent += " — 🏁 Sessie klaar! Totaal: " + ev.payload.totaal + " punten.";
      if (typeof finishExercise === "function") finishExercise({ category: { id: "quiz", name: "Dialoog" }, exercise: { title: "Dialoog-sessie", why: "Socratisch bevraagd via de Dial — aarzel-meting actief." } }, "totaal " + ev.payload.totaal);
    } else {
      sessie.vraagIndex++;
      setTimeout(renderVraag, 1400);
    }
    renderScoreOnly();
  }
}

function renderScoreOnly() {
  $("dialoog-score").textContent = "Score: " + sessie.resultaten.reduce((s, r) => s + r.punten, 0) + " · vraag " + Math.min(sessie.vraagIndex + 1, VRAGEN.length) + "/" + VRAGEN.length;
}

// Mock-Dial: draai-knoppen sturen echte protocol-events door dezelfde pipeline
function mockDraai(delta) {
  draaiTeller++;
  verwerkDialEvent(sessie, maakEvent("draai", { delta }), Date.now());
}

export function initDialoog() {
  const tabBtn = document.querySelector('#main-nav button[data-tab="dialoog"]');
  if (!tabBtn) return;
  $("dialoog-draai-links").onclick = () => mockDraai(-1);
  $("dialoog-draai-rechts").onclick = () => mockDraai(1);
  $("dialoog-nieuw").onclick = () => { sessie.vraagIndex = 0; sessie.resultaten = []; sessie.aarzelscores = []; sessie.klaar = false; renderVraag(); };
  renderVraag();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDialoog);
else initDialoog();
