// MEK-ai beta · De Woord-velden: twee begrippen, één socratische vraag
export const BEGRIPPEN = [
  "vrijheid", "vader", "tijd", "angst", "geld", "liefde",
  "kennis", "vriendschap", "werk", "stilte", "moed", "verandering",
];

export function koppelVraag(begrip1, begrip2) {
  if (!begrip1 || !begrip2 || begrip1 === begrip2) return null;
  return {
    type: "woordveld",
    begrippen: [begrip1, begrip2],
    vraag: `Je koos '${begrip1}' en '${begrip2}'. Wat heeft '${begrip1}' je geleerd over '${begrip2}', en zou je dat ook zonder woorden kunnen laten zien?`,
  };
}

export function weekGedicht(avondWoorden) {
  if (!avondWoorden || avondWoorden.length === 0) return null;
  return {
    regels: avondWoorden.map((w) => w.woord),
    weerspiegeling: "Zeven woorden, zeven dagen. Zie je een patroon, Maarten?",
  };
}
