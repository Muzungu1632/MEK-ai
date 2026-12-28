// MEK-ai beta · aarzel-meter (hesitation scoring)
// Zet encoder-kenmerken om in een aarzelscore 0-100 t.o.v. een persoonlijke baseline.

export function aarzelscore(kenmerken) {
  // kenmerken: { timeToFirstMoveMs, directionReversals, overshoot, microMoves, dwellPerOptionMs[] }
  const reversals = kenmerken.directionReversals || 0;
  const micro = kenmerken.microMoves || 0;
  const ttfm = Math.min(kenmerken.timeToFirstMoveMs || 0, 10000); // cap 10 s
  const dwellSpread = kenmerken.dwellPerOptionMs && kenmerken.dwellPerOptionMs.length > 1
    ? Math.max(...kenmerken.dwellPerOptionMs) - Math.min(...kenmerken.dwellPerOptionMs)
    : 0;

  const score =
    Math.min(reversals, 12) * 6 +
    Math.min(micro, 30) * 1.2 +
    (ttfm / 10000) * 25 +
    Math.min(dwellSpread / 8000, 1) * 10 +
    (kenmerken.overshoot ? 8 : 0);
  return Math.round(Math.min(score, 100));
}

export function kalibreerBaseline(scores) {
  if (!scores || scores.length === 0) return { gemiddelde: 30, bekend: false };
  const som = scores.reduce((s, x) => s + x, 0);
  return { gemiddelde: Math.round(som / scores.length), bekend: true };
}

export function normaalScore(score, baseline) {
  if (!baseline.bekend) return { score, opvallend: false };
  const delta = score - baseline.gemiddelde;
  return {
    score,
    opvallend: delta >= 20,
    zin: delta >= 20
      ? "Je draaide opvallend onzeker aan deze vraag. Wat wist je dat je niet durfde te kiezen?"
      : null,
  };
}
