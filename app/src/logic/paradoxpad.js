// MEK-ai beta · Het Paradoxen-pad: elke bocht een keuze, nooit goed/fout
export const PARADOXEN = [
  {
    id: "theseus",
    titel: "Het schip van Theseus",
    tekst: "Elke plank van een schip is vervangen. Is het nog hetzelfde schip? En als iemand van de oude planken een tweede schip bouwt: welk schip is Theseus' schip?",
    deuren: [
      { label: "Het nieuwe schip is het zijne", vervolg: "Waar woont identiteit dan: in de planken of in het verhaal dat je erover vertelt?" },
      { label: "Het schip van oude planken", vervolg: "Dus identiteit zit in materie. Ben jij dan je lichaam, of wat je ermee doet?" },
      { label: "Geen van beide", vervolg: "Misschien is 'hetzelfde schip' een vraag die alleen een havenmeester nodig heeft. Wanneer heb jij dat antwoord zelf nodig?" },
    ],
  },
  {
    id: "zeno",
    titel: "De pijl van Zeno",
    tekst: "Een vliegende pijl staat op elk moment stil op precies één plek. Uit stilte op elke plek kan geen beweging ontstaan. Hoe vliegt de pijl dan?",
    deuren: [
      { label: "Beweging is illusie", vervolg: "Als alles stil staat, waarom ben jij dan moe van een wandeling?" },
      { label: "De som van stiltes beweegt", vervolg: "Dus tijd is niet een rij plaatjes, maar een melodie. Wat is er verloren gegaan als je alleen naar de noten kijkt?" },
      { label: "Zeno speelt met woorden", vervolg: "Wanneer is een denkfout geen fout maar een wenteltrap naar inzicht?" },
    ],
  },
];

export function volgendeBocht(index, deurKeuze) {
  const paradox = PARADOXEN[index % PARADOXEN.length];
  const deur = paradox.deuren[deurKeuze];
  if (!deur) return null;
  return {
    reactie: deur.vervolg,
    nooitFout: true,
    volgendeIndex: (index + 1) % PARADOXEN.length,
  };
}
