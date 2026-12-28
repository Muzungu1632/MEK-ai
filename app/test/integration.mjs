// MEK-ai beta · integratie-test: echte WebSocket-verbinding, Dial-events -> Dialoog
import test from "node:test";
import assert from "node:assert/strict";
import { startWsServer } from "../src/logic/wsserver.js";
import { maakDialoogSessie, startVraag, verwerkDialEvent } from "../src/logic/dialoog.js";
import { maakEvent } from "../src/logic/protocol.js";

function wsClient(port) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const wachtrij = [];
  const wachtOp = [];
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    const i = wachtOp.findIndex((w) => w.type === msg.type && (!w.met || w.met(msg)));
    if (i >= 0) wachtOp.splice(i, 1)[0].resolve(msg);
    else wachtrij.push(msg);
  });
  const bericht = (type, met) =>
    new Promise((resolve, reject) => {
      const bestaand = wachtrij.findIndex((m) => m.type === type && (!met || met(m)));
      if (bestaand >= 0) return resolve(wachtrij.splice(bestaand, 1)[0]);
      const timer = setTimeout(() => reject(new Error(`timeout op ${type}`)), 3000);
      wachtOp.push({ type, met, resolve: (m) => { clearTimeout(timer); resolve(m); } });
    });
  const stuur = (obj) => ws.send(JSON.stringify(obj));
  const open = new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  return { ws, open, bericht, stuur, sluit: () => ws.close() };
}

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

test("integratie: WebSocket + De Dialoog end-to-end", async () => {
  const sessie = maakDialoogSessie();
  let client;
  const { server, port, sluit } = await startWsServer(
    (msg) => client?.stuur(verwerkDialEvent(sessie, msg)),
    (c) => { client = { stuur: c.send }; c.send(startVraag(sessie, 0)); }
  );

  const cl = wsClient(port);
  await cl.open;

  // 1. eerste vraag komt binnen
  const v1 = await cl.bericht("vraag");
  assert.ok(v1.payload.tekst.length > 10);
  assert.equal(v1.payload.antwoorden.length, 4);

  // 2. draai-events met realistische timing (aarzel meten)
  cl.stuur(maakEvent("draai", { delta: 1 }));
  await wacht(120);
  cl.stuur(maakEvent("draai", { delta: -1 })); // richtingswissel
  await wacht(80);
  cl.stuur(maakEvent("draai", { delta: 1 }));
  await wacht(400);

  // 3. bevestig -> feedback met aarzel-score
  cl.stuur(maakEvent("bevestig", { index: v1.payload.antwoorden.indexOf(v1.payload.antwoorden[0]) }));
  const f1 = await cl.bericht("feedback");
  assert.equal(f1.payload.resultaat.vraagId, "q1");
  assert.equal(typeof f1.payload.aarzelscore, "number");
  assert.ok(f1.payload.aarzelscore >= 0 && f1.payload.aarzelscore <= 100);
  assert.equal(f1.payload.klaar, false);

  // 4. nog twee vragen rond (adaptatie check) -> na 3e is de sessie klaar
  for (let i = 1; i <= 2; i++) {
    cl.stuur(maakEvent("draai", { delta: 1 }));
    cl.stuur(maakEvent("bevestig", { index: 0 }));
    const f = await cl.bericht("feedback");
    assert.ok(f.payload.totaal >= 0);
    if (i === 2) assert.equal(f.payload.klaar, true);
  }

  // 5. rfid-event wordt doorgezet (zelfs na afronden)
  cl.stuur(maakEvent("rfid", {}));
  const r = await cl.bericht("sessie-start");
  assert.equal(r.payload.metChip, true);

  // 6. ongeldig event wordt geweigerd zonder crash, sessie Meldt afronding
  cl.stuur({ v: "9.9", type: "hack", payload: {} });
  const s1 = await cl.bericht("status", (m) => m.payload.ok === false);
  assert.equal(s1.payload.reden, "ongeldig-event");
  cl.stuur(maakEvent("bevestig", { index: 2 }));
  const s2 = await cl.bericht("status", (m) => m.payload.reden === "sessie-afgerond");
  assert.equal(s2.payload.ok, false);

  cl.sluit();
  sluit();
});

test("integratie: server overleeft kapotte frames en ongeldige JSON", async () => {
  let count = 0;
  const { server, port, sluit } = await startWsServer(() => { count++; });
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  await new Promise((res, rej) => { ws.addEventListener("open", res); ws.addEventListener("error", rej); });
  ws.send("dit is geen json {{{");
  ws.send(JSON.stringify(maakEvent("draai", { delta: 2 })));
  await wacht(200);
  assert.equal(count, 1, "alleen geldig event telt");
  ws.close();
  sluit();
});
