// MEK-ai beta · sessie-flow: van Ontwaking tot Dichtknop
import { beantwoordVraag, dagoverzicht } from "./quiz.js";
import { aarzelscore, kalibreerBaseline, normaalScore } from "./hesitation.js";
import { volgendeMoeilijkheid, pasVraagAan } from "./difficulty.js";
import { koppelVraag } from "./wordfields.js";

export function startSessie(opslag) {
  return {
    fase: "ontwaking",
    opslag,
    resultaten: [],
    aarzelscores: [],
  };
}

export function verwerkAntwoord(sessie, vraag, gekozenIndex, kenmerken) {
  const resultaat = beantwoordVraag(vraag, gekozenIndex, kenmerken);
  const score = aarzelscore(kenmerken);
  sessie.resultaten.push(resultaat);
  sessie.aarzelscores.push(score);
  const baseline = kalibreerBaseline(sessie.aarzelscores.slice(0, -1)); // baseline zonder vandaag? nee: alle eerdere
  const genormeerd = normaalScore(score, baseline);
  const richting = volgendeMoeilijkheid(sessie.resultaten);
  return { resultaat, aarzelscore: score, genormeerd, moeilijkheidsrichting: richting };
}

export function sluitSessie(sessie, avondWoord) {
  const overzicht = dagoverzicht(sessie.resultaten);
  return {
    ...overzicht,
    avondWoord: avondWoord || null,
    aarzelgemiddelde:
      sessie.aarzelscores.length > 0
        ? Math.round(sessie.aarzelscores.reduce((s, x) => s + x, 0) / sessie.aarzelscores.length)
        : null,
  };
}

export function woordveldSessie(begrip1, begrip2) {
  return koppelVraag(begrip1, begrip2);
}
