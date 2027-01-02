"use strict";
/* MEK/ai v2 — zelf-audit: alle knoppen, invoeren, flows. Run: node v2/test/audit.js */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
function makeEl(tag) {
  const el = {
    tag, children: [], className: "", textContent: "", value: "", checked: false,
    dataset: {}, _l: {}, style: {}, scrollTop: 0, scrollHeight: 0,
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); el.className = [...this._s].join(" "); },
      remove(c) { this._s.delete(c); el.className = [...this._s].join(" "); },
      contains(c) { return this._s.has(c); },
      toggle(c, f) { const w = f === undefined ? !this._s.has(c) : f; w ? this._s.add(c) : this._s.delete(c); el.className = [...this._s].join(" "); return w; }
    },
    set innerHTML(v) { if (v === "") el.children = []; el._ih = v; },
    get innerHTML() { return el._ih || ""; },
    appendChild(c) { el.children.push(c); return c; },
    querySelector(sel) { return makeEl(sel); },
    querySelectorAll() { return []; },
    addEventListener(e, f) { el._l[e] = f; },
    click() { if (el.onclick) el.onclick(); }
  };
  return el;
}
const ids = {};
const tabSections = ["chat", "oefening", "taken", "voortgang", "reflectie", "instellingen", "dialoog"].map(t => { const s = makeEl("section"); s.id = "tab-" + t; return s; });
const navButtons = ["chat", "oefening", "taken", "voortgang", "reflectie", "instellingen", "dialoog"].map(t => { const b = makeEl("button"); b.dataset.tab = t; return b; });
const el = id => {
  if (id.startsWith("tab-")) return tabSections.find(s => s.id === id);
  return ids[id] || (ids[id] = makeEl("div"));
};
global.document = {
  body: makeEl("body"),
  getElementById: id => el(id),
  querySelectorAll: s => s === "#main-nav button" ? navButtons : s === ".tab" ? tabSections : [],
  createElement: t => makeEl(t),
  querySelector: s => makeEl(s),
  addEventListener: () => {}
};
global.confirm = () => true;
global.window = global;
global.TEST_FAST = true;
global.addEventListener = () => {};
global.Blob = class { constructor(p) { this.parts = p; } };
global.URL = { createObjectURL: () => "blob:x", revokeObjectURL: () => {} };
global.alert = () => {};
global.FileReader = class { readAsText(f) { this.result = f._content; if (this.onload) this.onload(); } };

const results = [];
function check(name, cond, detail) { results.push({ name, ok: !!cond, detail: detail || "" }); }
function textOf(e) { return (e.textContent || "") + e.children.map(textOf).join(""); }

function loadApp() {
  const src = fs.readFileSync(path.join(ROOT, "app.js"), "utf8") + "\n" + fs.readFileSync(path.join(ROOT, "games.js"), "utf8");
  (0, eval)(src + "\n;globalThis.__app = { routeReply, socraticReply, generateExercise, exportAll, finishExercise, streakOf, TASKS, llm, GAMES, get data() { return data; }, set data(v) { data = v; }, get sessionTokens() { return sessionTokens; }, set sessionTokens(v) { sessionTokens = v; } };");
}

loadApp();
const A = globalThis.__app;

check("init zonder fout", true);
check("welkomstbericht Thea", textOf(el("chat-log").children[0]).includes("Thea"));
check("GEEN blokkeer-overlay meer in HTML", !fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes('id="onboarding"'));
  check("geen ?v= cache-bust meer", !fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes("?v="));
  check("12 spellen in picker (Sudoku + Murdoku)", el("game-picker").children.length === 12, el("game-picker").children.length + " spellen");
  check("games.js geladen in HTML", fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes('src="games.js"'));
  const gs = fs.readFileSync(path.join(ROOT, "games.js"), "utf8");
  check("alle 10 game-functies", ["gameMemory","gameReaction","gameStroop","gameSimon","gameAnagram","gameMaze","gameStacker","gameTiming","gameQuiz","gameBreath","gameMurdoku","gameMoordmysterie"].every(f => gs.includes("function " + f)));
  check("canvas-guards (getContext)", (gs.split("getContext &&").length - 1) >= 2);
  check("game CSS", fs.readFileSync(path.join(ROOT, "styles.css"), "utf8").includes(".mem-grid") && fs.readFileSync(path.join(ROOT, "styles.css"), "utf8").includes(".breath-circle"));
  check("GAMES = 12", A.GAMES.length === 12);
  check("handoff: Dialoog-tab in HTML", fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes('id="tab-dialoog"'));
  check("handoff: dialoog-web.js module", fs.readFileSync(path.join(ROOT, "index.html"), "utf8").includes('src="dialoog-web.js"'));
  check("handoff: MV-palet (crème/terracotta/teal)", (() => { const c = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8"); return c.includes("#FAF3E3") && c.includes("#C4694F") && c.includes("#4E8B84"); })());
  check("handoff: protocol.jsEvents (draai/bevestig)", (() => { const p = fs.readFileSync(path.join(ROOT, "app/src/logic/protocol.js"), "utf8"); return p.includes('"draai"') && p.includes('"bevestig"'); })());

navButtons.forEach((b, i) => { b.click(); check("tab '" + b.dataset.tab + "' active", tabSections[i].classList.contains("active") && b.classList.contains("active")); });

const chatBefore = el("chat-log").children.length;
el("chat-text").value = "ik twijfel over mijn studie";
el("chat-send").click();
check("chat: user+ai na Vertel maar", el("chat-log").children.length === chatBefore + 2);
el("chat-text").value = "weet ik niet hoor";
el("chat-send").click();
check("aporia wordt gevierd", textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("interessantste"));
el("chat-text").value = "test";
el("chat-text")._l["keydown"]({ key: "Escape" });
check("Escape wist invoer", el("chat-text").value === "");
const beforeEmpty = el("chat-log").children.length;
el("chat-text").value = "";
el("chat-send").click();
check("lege invoer geweigerd", el("chat-log").children.length === beforeEmpty);
check("geen directe herhaling", (() => { const qs = []; for (let i = 0; i < 10; i++) qs.push(A.socraticReply("test " + i)); for (let i = 1; i < qs.length; i++) { const a = qs[i - 1], b = qs[i]; if (!a.includes("noemde") && a === b) return false; } return true; })());

for (let i = 0; i < 2; i++) { el("chat-text").value = "ronde " + i; el("chat-send").click(); }
check("taak: 4 rondes -> auto-afgevinkt", textOf(el("task-list")).includes("afgevinkt door Thea"));
check("taken teller", el("stat-tasks").textContent === "1/4", el("stat-tasks").textContent);

el("micro-text").value = "5 min wandelen";
el("micro-add").click();
check("micro toegevoegd", el("micro-list").children.length === 1);
el("micro-text").value = "";
el("micro-add").click();
check("lege micro geweigerd", el("micro-list").children.length === 1);
el("micro-list").children[0].children[0].checked = true;
el("micro-list").children[0].children[0].onchange();
check("micro afvinken -> taak t-micro", textOf(el("task-list")).includes("micro-opdracht") && el("stat-tasks").textContent === "2/4", el("stat-tasks").textContent);

check("oefening gegenereerd door Thea", el("exercise-today").children.length === 1 && !!A.generateExercise().exercise.quote);
const before = A.data.logbook.length;
A.finishExercise({ category: { id: "grieken", name: "Griekse oudheid" }, exercise: { title: "test", why: "omdat" } }, "mijn antwoord");
check("oefening afronden -> punten+logboek", A.data.points >= 50 && A.data.logbook.length === before + 1, "pts=" + A.data.points);
check("media-tip getoond", el("media-tip").textContent.length > 3);
check("logboek rendert", el("logbook").children.length >= 1);

check("categorieën: 8", el("cat-list").children.length === 8, el("cat-list").children.length + "");

el("reflect-text").value = "Vandaag leerde ik...";
el("reflect-save").click();
check("reflectie bewaard", A.data.reflections.length === 1 && el("reflection-list").children.length === 1);
el("reflect-search").value = "nietsmatcht";
el("reflect-search")._l["input"]();
check("reflectie zoekfilter", el("reflection-list").innerHTML.includes("Nog geen"));
el("reflect-search").value = "";
el("reflect-search")._l["input"]();

check("model-select 3 modellen", el("model-select").children.length === 3);
check("model default 4b", el("model-select").value === "qwen35-4b");
el("model-select").value = "qwen35-9b";
el("model-select").onchange();
check("RAM-waarschuwing bij 9B", !el("model-warning").classList.contains("hidden") && textOf(el("model-warning")).includes("16 GB"));
check("model geladen na switch", el("model-status").className.includes("ready"));
check("delete-knop zichtbaar", !el("model-delete").classList.contains("hidden"));
el("model-select").value = "qwen35-4b";
el("model-select").onchange();
el("model-download").click();
check("download sim", el("model-status").textContent.includes("Downloaden"));
el("model-delete").click();
check("model verwijderen", A.llm.loadedModel === null && el("model-status").textContent === "Niet gedownload");

el("ai-temp").value = "0.3";
el("ai-temp").oninput();
check("temperature persistent", JSON.parse(store["mekai-v2"]).settings.temperature === 0.3);
el("ai-style").value = "uitgebreid";
el("ai-style").onchange();
check("stijl persistent", JSON.parse(store["mekai-v2"]).settings.aiStyle === "uitgebreid");
el("exercise-time").value = "08:15";
el("exercise-time").onchange();
check("oefeningstijd persistent", JSON.parse(store["mekai-v2"]).settings.exerciseTime === "08:15");

el("stream-cloud").checked = true;
el("stream-cloud").onchange();
check("cloud-stroom AAN gelogd", A.data.sentLog.some(e => e.stream === "cloud" && e.content.includes("AAN")) && el("sent-log").children.length >= 1);
el("stream-cloud").checked = false;
el("stream-cloud").onchange();
check("intrekken gelogd", A.data.sentLog.some(e => e.content.includes("INGETROKKEN")));

el("api-key").value = "sk-test";
el("api-key").onchange();
el("cloud-fallback").checked = true;
el("cloud-fallback").onchange();
A.data.settings.streams.cloud = true;
A.llm.failNext = true;
el("chat-text").value = "cloud test";
el("chat-send").click();
check("lokaal faalt + cloud aan -> API-pad", textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[API:"));
el("cloud-fallback").checked = false;
el("cloud-fallback").onchange();
A.data.settings.streams.cloud = false;
A.llm.failNext = true;
el("chat-text").value = "geen cloud";
el("chat-send").click();
check("cloud UIT -> nooit API", !textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[API:"));
A.sessionTokens = 999999;
A.data.settings.cloudFallback = true;
A.data.settings.streams.cloud = true;
el("chat-text").value = "limiet";
el("chat-send").click();
check("tokenlimiet -> lokaal", !textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[API:"));
A.sessionTokens = 0;
A.data.settings.cloudFallback = false;
A.data.settings.streams.cloud = false;

check("export JSON+MD+persona", (() => { const s = A.exportAll(); return s.includes("THEA_PERSONA.md") && s.includes("# MEK/ai dossier") && s.includes("MEK/ai v2"); })());

check("API-sleutel lokaal", JSON.parse(store["mekai-v2"]).settings.apiKey === "sk-test");
el("cloud-provider").value = "openai";
el("cloud-provider").onchange();
check("provider persistent", JSON.parse(store["mekai-v2"]).settings.cloudProvider === "openai");

el("set-theme").checked = true;
el("set-theme").onchange();
check("licht thema persistent", JSON.parse(store["mekai-v2"]).settings.lightTheme === true);

el("clear-chat").click();
check("gesprek wissen", A.data.chat.length === 1 && el("chat-log").children.length === 1);

el("rotate-world").click();
check("draai-de-wereld", el("app-shell").classList.contains("spin"));

check("reminder banner bij lege dag", !el("reminder-banner").classList.contains("hidden"));
check("geen externe calls", !/fetch\(|XMLHttpRequest|sendBeacon/.test(fs.readFileSync(path.join(ROOT, "app.js"), "utf8")));
check("geen analytics/ads", !/gtag\(|googletagmanager|adsense\.js|facebook\.com\/tr/i.test(fs.readFileSync(path.join(ROOT, "app.js"), "utf8") + fs.readFileSync(path.join(ROOT, "index.html"), "utf8")));
check("MV-design: gradiënt+3D+geo", (() => { const c = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8"); return c.includes("radial-gradient") && c.includes("perspective(900px)") && c.includes("@keyframes floaty"); })());
check("uitleg per instelling >=5", (fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/setting-explain/g) || []).length >= 5);

  check("god mode: codewoord in chat", (() => { el("chat-text").value = "maarten=god"; el("chat-send").click(); return A.data.settings.godMode === true && A.data.level === 6 && A.data.points === 9999; })());
  check("god mode: alle categorieën aan", A.data.settings.categories.every(c => c.enabled));
el("wipe-data").click();
check("wipe: data reset + sleutel уничтожен", localStorage.getItem("mekai-key-destroyed") === "1" && A.data.chat.length <= 1);

let fail = 0;
for (const r of results) {
  if (!r.ok) fail++;
  console.log((r.ok ? "PASS" : "FAIL") + " | " + r.name + (r.detail ? " | " + r.detail : ""));
}
console.log("---");
console.log(fail === 0 ? "ALLES OK (" + results.length + " checks)" : fail + " FOUTEN van " + results.length);
process.exit(fail === 0 ? 0 : 1);
