// MEK-ai beta · De Dichtknop: letterwiel voor het avond-woord
export const ALFABET = "abcdefghijklmnopqrstuvwxyz".split("");

export function letterOpIndex(index) {
  const n = ALFABET.length;
  const i = ((index % n) + n) % n;
  return ALFABET[i];
}

export function woordVoltooid(letters, minLen = 2, maxLen = 20) {
  const w = (letters || []).join("").trim();
  if (w.length < minLen) return { klaar: false, reden: "Te kort voor een dagwoord." };
  if (w.length > maxLen) return { klaar: false, reden: "Eén woord, geen zin." };
  if (!/^[a-z]+$/.test(w)) return { klaar: false, reden: "Alleen letters a tot z." };
  return { klaar: true, woord: w };
}

export function normaliseerWoord(input) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accenten eraf (é -> e)
    .replace(/[^a-z]/g, "");
}
