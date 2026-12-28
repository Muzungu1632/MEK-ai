// MEK-ai beta · quiz-logica (De Dialoog van de Dag)
// Socratisch: stil scoren, nooit straffen, opbouwend.

export function beantwoordVraag(vraag, gekozenIndex, metadata = {}) {
  const goed = gekozenIndex === vraag.goedIndex;
  const resultaat = {
    vraagId: vraag.id,
    categorie: vraag.categorie,
    gekozenIndex,
    goed,
    punten: goed ? vraag.punten : 0,
    feedback: goed ? vraag.feedbackGoed : vraag.feedbackFout,
    metadata, // aarzel-kenmerken e.d.
  };
  return resultaat;
}

export function dagoverzicht(resultaten) {
  const totaal = resultaten.reduce((s, r) => s + r.punten, 0);
  const max = resultaten.length * 3;
  return {
    totaal,
    max,
    goed: resultaten.filter((r) => r.goed).length,
    text:
      resultaten.length === 0
        ? "Nog geen dialoog vandaag. Theaetetus wacht geduldig."
        : `${totaal} punten uit ${resultaten.length} dialoog${resultaten.length > 1 ? "en" : ""}. ${resultaatZin(totaal, max)}`,
  };
}

function resultaatZin(totaal, max) {
  if (max === 0) return "";
  const verhouding = totaal / max;
  if (verhouding >= 0.8) return "Je liep er vanochtend licht doorheen.";
  if (verhouding >= 0.5) return "Een mooie ochtend om verder te denken.";
  return "Elk gesprek telt, ook de moeilijke.";
}
