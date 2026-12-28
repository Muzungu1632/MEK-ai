// MEK-ai beta · Het Vuur: vriendelijke streak, nooit straffen
const DAG_MS = 24 * 60 * 60 * 1000;

export function vuurStatus(laatsteDagen) {
  // laatsteDagen: [{datum: 'YYYY-MM-DD', geoefend: bool}] chronologisch
  if (laatsteDagen.length === 0) return { vlam: 0, knetter: false, zin: "Het vuur wacht op zijn eerste vonk." };
  let vlam = 0;
  for (let i = laatsteDagen.length - 1; i >= 0; i--) {
    const dag = laatsteDagen[i];
    if (!dag.geoefend) break;
    vlam++;
    // datum-contiguïteit: een ontbrekende dag doorbreekt de vlam
    const vorige = laatsteDagen[i - 1];
    if (vorige && !aaneengesloten(vorige.datum, dag.datum)) break;
  }
  return {
    vlam,
    knetter: vlam > 0,
    zin:
      vlam === 0
        ? "De kooltjes zijn dof, maar het vuur is niet uit. Vandaag mag opnieuw."
        : `Je vuur brandt ${vlam} dag${vlam > 1 ? "en" : ""}. Voed het gerust nog even.`,
  };
}

function aaneengesloten(eerdere, latere) {
  const e = new Date(eerdere + "T12:00:00Z").getTime();
  const l = new Date(latere + "T12:00:00Z").getTime();
  if (Number.isNaN(e) || Number.isNaN(l)) return false;
  return Math.round((l - e) / DAG_MS) === 1;
}

export function voerVuur(dagen) {
  const vandaag = dagen.length > 0 ? dagen[dagen.length - 1] : null;
  if (vandaag && !vandaag.geoefend) {
    return { ...vandaag, geoefend: true, knetterGeluid: true };
  }
  return vandaag ? { ...vandaag, knetterGeluid: true } : null;
}
