// MEK-ai beta · adaptieve moeilijkheid (stil, nooit zichtbaar)
export function volgendeMoeilijkheid(historie) {
  // historie: laatste resultaten [{goed, punten}], nieuwste eerst
  const laatste = historie.slice(0, 3);
  if (laatste.length < 3) return 0; // te weinig historie: niets veranderen
  const alleGoed = laatste.every((r) => r.goed);
  const alleFout = laatste.every((r) => !r.goed);
  if (alleGoed) return 1; // omhoog: volgende ronde steviger
  if (alleFout) return -1; // omlaag: zachtere vraag
  return 0;
}

export function pasVraagAan(vraag, richting) {
  if (richting > 0) {
    return { ...vraag, moeilijkheid: (vraag.moeilijkheid || 1) + 1, punten: vraag.punten + 1 };
  }
  if (richting < 0) {
    return { ...vraag, moeilijkheid: Math.max((vraag.moeilijkheid || 1) - 1, 1), punten: Math.max(vraag.punten - 1, 1) };
  }
  return vraag;
}
