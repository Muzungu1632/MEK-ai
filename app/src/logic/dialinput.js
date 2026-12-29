// MEK-ai beta · bedieningsgrammatica van de M5Dial
// Kort druk = bevestigen; lang druk (3 s) = "vertel meer"; lang druk + draaien = Shift-modus.

export const LONG_PRESS_MS = 3000;

export function interpreteerDruk(druk, nu) {
  // druk: { neerMs, losMs } | null
  if (!druk || druk.neerMs == null) return null;
  const los = druk.losMs != null ? druk.losMs : nu;
  const duurMs = los - druk.neerMs;
  if (druk.losMs != null) {
    return duurMs >= LONG_PRESS_MS ? "lang" : "kort";
  }
  return duurMs >= LONG_PRESS_MS ? "lang-houden" : "ingedrukt";
}

export function interpreteerEvent(druk, draaiDelta, nu) {
  const drukType = interpreteerDruk(druk, nu);
  if (drukType === "lang-houden" && Math.abs(draaiDelta) > 0) {
    return { type: "shift", delta: draaiDelta };
  }
  if (drukType === "kort") return { type: "bevestig" };
  if (drukType === "lang") return { type: "vertel-meer" };
  if (draaiDelta !== 0) return { type: "draai", delta: draaiDelta };
  return null;
}
