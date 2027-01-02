const fs = require("fs");

const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};

function makeEl(tag) {
  const el = {
    tag, children: [], className: "", textContent: "", value: "", checked: false,
    style: {}, dataset: {}, title: "",
    innerHTML: "",
    classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); return c; },
    querySelector() { return makeEl("span"); },
    addEventListener() {},
    set onclick(fn) { this._onclick = fn; },
    get onclick() { return this._onclick; },
    set onchange(fn) { this._onchange = fn; },
    get onchange() { return this._onchange; }
  };
  return el;
}

const ids = {};
global.document = {
  getElementById(id) {
    if (!ids[id]) ids[id] = makeEl("div");
    return ids[id];
  },
  querySelectorAll() { return []; },
  createElement: tag => makeEl(tag)
};
global.confirm = () => true;

const src = fs.readFileSync("./app.js", "utf8");
eval(src);

const log = [];
const chatInput = document.getElementById("chat-text");
const chatSend = document.getElementById("chat-send");

log.push("== SIMULATIE: gebruiker opent app ==");
log.push("chat-log berichten na init: " + document.getElementById("chat-log").children.length);

chatInput.value = "Ik denk dat succes gelijk staat aan geluk";
chatSend.onclick();
log.push("== gebruiker typt: '" + "Ik denk dat succes gelijk staat aan geluk" + "' ==");
const messages = document.getElementById("chat-log").children.map(c => c.className + ": " + c.textContent);
log.push("chat nu: " + JSON.stringify(messages, null, 1));

const microInput = document.getElementById("micro-text");
const microBtn = document.getElementById("micro-add-btn");
microInput.value = "Vijf minuten stilzitten";
microBtn.onclick();
log.push("micro-opdracht toegevoegd; micro-list kaarten: " + document.getElementById("micro-list").children.length);

const heat = document.getElementById("heatmap");
log.push("heatmap cellen deze maand: " + heat.children.length + ", vandaag gemarkeerd: " + heat.children.some(c => c.className.includes("today")));
log.push("streak teller: " + document.getElementById("stat-streak").textContent);
log.push("opgeslagen in localStorage: " + (Object.keys(store).length > 0 ? "ja (" + Object.keys(store)[0] + ")" : "nee"));

console.log(log.join("\n"));
