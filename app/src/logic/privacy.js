// MEK-ai beta · privacy-eerste gegevensopslag
// Principes: lokaal eerst, expliciete toestemming per bestemming, alles inzichtelijk.

export const BESTEMMINGEN = {
  LOKAAL: "lokaal", // blijft op de telefoon
  MISTRAL_API: "mistral-api", // Europese API, alleen bij expliciete actie
};

export function maakPrivacyInstellingen() {
  return {
    lokaleOpslag: true, // altijd aan, is de kern
    apiVoorDiepgang: false, // standaard UIT: de gebruiker moet zelf aanzetten
    telemetry: false, // geen tracking, geen uitzonderingen
    laatsteInzicht: null,
  };
}

export function apiActieToegestaan(instellingen, actie) {
  if (actie.type === "diepgang") {
    return instellingen.apiVoorDiepgang === true;
  }
  // dagelijkse taken gaan nooit over de lijn
  return false;
}

export function inzichtScherm(instellingen, huidigeVerbinding) {
  // wat het privacy-scherm op de Dial toont: eerlijk, actueel
  return {
    lokaleOpslag: instellingen.lokaleOpslag,
    verbindingNu: huidigeVerbinding, // 'geen' | 'telefoon' | 'mistral-api'
    apiAan: instellingen.apiVoorDiepgang,
    tekst:
      huidigeVerbinding === "mistral-api"
        ? "Nu in gesprek met de AI in Parijs. Je vraag gaat erheen."
        : huidigeVerbinding === "telefoon"
          ? "Alles blijft op je telefoon."
          : "Geen verbinding. Alles blijft bij je.",
  };
}

export function wisAlles(opslag) {
  // GDPR-achtig recht: alles wissen, ook de baseline
  opslag.traject = [];
  opslag.baseline = null;
  opslag.avondWoorden = [];
  return opslag;
}
