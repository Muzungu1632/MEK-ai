// MEK-ai beta · Dial <-> telefoon protocol (WebSocket events)
export const PROTOCOL_VERSIE = "0.1";

export function maakEvent(type, payload) {
  return { v: PROTOCOL_VERSIE, t: Date.now(), type, payload };
}

export function valideerEvent(event) {
  if (!event || typeof event !== "object") return false;
  if (event.v !== PROTOCOL_VERSIE) return false;
  const toegestaneTypes = ["draai", "bevestig", "vertel-meer", "shift", "buzz", "rfid", "aarzel", "status"];
  return toegestaneTypes.includes(event.type);
}

export function pingPong(lastPongMs, nu, drempelMs = 5000) {
  return lastPongMs == null || nu - lastPongMs > drempelMs;
}
