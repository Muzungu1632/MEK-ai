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
    title: "", dataset: {}, _listeners: {}, scrollTop: 0, scrollHeight: 0, style: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); el.className = [...this._set].join(" "); },
      remove(c) { this._set.delete(c); el.className = [...this._set].join(" "); },
      contains(c) { return this._set.has(c); },
      toggle(c, force) {
        const want = force === undefined ? !this._set.has(c) : force;
        if (want) this._set.add(c); else this._set.delete(c);
        el.className = [...this._set].join(" ");
        return want;
      }
    },
    set innerHTML(v) { if (v === "") el.children = []; el._innerHTML = v; },
    get innerHTML() { return el._innerHTML || ""; },
    appendChild(c) { el.children.push(c); return c; },
    querySelector() { return makeEl("span"); },
    addEventListener(ev, fn) { el._listeners[ev] = fn; },
    dispatch(ev, obj) { if (el._listeners[ev]) el._listeners[ev](obj); },
    click() { if (el.onclick) el.onclick(); }
  };
  return el;
}

const ids = {};
const tabSections = ["gesprek", "taken", "oefening", "voortgang", "reflectie", "instellingen"].map(t => {
  const s = makeEl("section");
  s.id = "tab-" + t;
  return s;
});
function el(id) {
  if (id.startsWith("tab-")) return tabSections.find(s => s.id === id);
  if (!ids[id]) ids[id] = makeEl("div");
  return ids[id];
}

const navButtons = ["gesprek", "taken", "oefening", "voortgang", "reflectie", "instellingen"].map(tab => {
  const b = makeEl("button");
  b.dataset.tab = tab;
  return b;
});

global.document = {
  body: makeEl("body"),
  getElementById: id => el(id),
  querySelectorAll: sel => (sel === "nav button" ? navButtons : sel === ".tab" ? tabSections : []),
  createElement: tag => makeEl(tag),
  addEventListener: () => {}
};
global.confirm = () => true;
global.window = global;
global.TEST_FAST = true;
let lastExport = null;
global.Blob = class { constructor(parts) { this.parts = parts; } };
global.URL = {
  createObjectURL: blob => { lastExport = blob.parts.join(""); return "blob:fake"; },
  revokeObjectURL() {}
};
global.alert = () => {};
global.FileReader = class {
  readAsText(file) { this.result = file._content; if (this.onload) this.onload(); }
};

function textOf(e) {
  return (e.textContent || "") + e.children.map(textOf).join("");
}

const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: detail || "" });
}

function loadApp() {
  const src = fs.readFileSync("./app.js", "utf8");
  (0, eval)(src + "\n;globalThis.__app = { buildSocraticPrompt, llm, cloud, routeReply, nextSocraticQuestion, MODEL_CATALOG, tasksDone, finishExercise, exportAll, levelFromPoints, avatarEmoji, webSearch, SESSION_TOKEN_LIMIT, generateExercise, get data() { return data; }, get sessionTokens() { return sessionTokens; }, set sessionTokens(v) { sessionTokens = v; } };");
}

loadApp();

check("init draait zonder fout", true);
check("welkomstbericht exact 1x", el("chat-log").children.length === 1, "aantal=" + el("chat-log").children.length);
check("persona: welkomst noemt Thea", textOf(el("chat-log").children[0]).includes("Thea"), textOf(el("chat-log").children[0]).slice(0, 60));
check("microcopy: Thea denkt na-indicator", fs.readFileSync("./index.html","utf8").includes("Thea denkt na"));
check("microcopy: knop Vertel maar", fs.readFileSync("./index.html","utf8").includes("Vertel maar"));
check("aporia: niet-weten wordt gevierd", globalThis.__app.nextSocraticQuestion("weet ik niet hoor") .includes("interessantste"));
check("streak zonder straf", fs.readFileSync("./index.html","utf8").includes("kost niets"));
  check("UX: onboarding noemt Taken", fs.readFileSync("./app.js","utf8").includes("Taken (auto-afgevinkt)"));
  const css2 = fs.readFileSync("./styles.css","utf8");
  check("VIS: quiz-opt style", css2.includes(".quiz-opt"));
  check("VIS: pair-words style", css2.includes(".pair-words"));
  check("VIS: confetti animatie", css2.includes("@keyframes fall"));
  check("VIS: avatar in today-card", fs.readFileSync("./app.js","utf8").includes("avatarEmoji() + "));
  const A5 = globalThis.__app;
  check("AI: tokenlimiet constante", typeof A5.SESSION_TOKEN_LIMIT === "number");
  A5.data.settings.streams.web = true;
  const ws = A5.webSearch("thea socrates");
  check("AI: websearch alleen met toestemming + gelogd", ws !== null && A5.data.sentLog.some(e => e.stream === "web"));
  A5.data.settings.streams.web = false;
  check("AI: websearch geweigerd zonder toestemming", A5.webSearch("x") === null);
  A5.sessionTokens = 999999;
  A5.data.settings.cloudFallback = true;
  A5.data.settings.streams.cloud = true;
  el("chat-text").value = "limiet test";
  el("chat-send").click();
  check("AI: tokenlimiet -> lokaal, geen cloud", !textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[API:"));
  const srcApp = fs.readFileSync("./app.js","utf8");
  check("PRIV: geen fetch/externe calls in app", !/fetch\(|XMLHttpRequest|navigator\.sendBeacon/.test(srcApp));
  check("PRIV: geen analytics/ads", !/gtag|analytics|adsense|facebook\.com\/tr/i.test(srcApp + fs.readFileSync("./index.html","utf8")));
  check("PRIV: wipe vernietigt sleutel", srcApp.includes("mekai-key-destroyed"));
  check("PERF: save() heeft quota-guard", /function save\(\) \{\s*try \{/.test(srcApp));
  store["mekai-data-v1"] = undefined;
  globalThis.__app.data.chat.push({ role: "user", text: "x" });
  let threw = false;
  try { (0,eval)("save")(); } catch (e) { threw = true; }
  check("PERF: save gooit niet bij volle opslag", threw === false);
check("onboarding zichtbaar bij eerste bezoek", !el("onboarding").classList.contains("hidden"));
el("onboard-skip").click();
check("onboarding overslaan verborgen", el("onboarding").classList.contains("hidden"));
check("onboarding flag persistent", JSON.parse(store["mekai-data-v1"]).settings.onboarded === true);
check("reminder banner verborgen na activiteit", el("reminder-banner").classList.contains("hidden"));
const remToggle = el("set-reminder");
remToggle.checked = false;
remToggle.onchange();
check("reminder toggle persistent", JSON.parse(store["mekai-data-v1"]).settings.reminder === false);

check("model-select gevuld (4 modellen)", el("model-select").children.length === 4, el("model-select").children.length + " modellen");
check("model default = qwen35-4b (veilig bij 16GB totaal)", el("model-select").value === "qwen35-4b", el("model-select").value);
check("model status init = niet gedownload", textOf(el("model-status")).includes("Niet gedownload"), textOf(el("model-status")));
const ruleReply = (() => { el("chat-text").value = "test fallback"; el("chat-send").click(); return null; })();
check("router: zonder model = regel-engine", !textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[LLM:"));

el("model-select").value = "qwen35-9b";
el("model-select").onchange();
check("geheugenwaarschuwing bij 9B op 16GB", !el("model-warning").classList.contains("hidden") && textOf(el("model-warning")).includes("16 GB"), textOf(el("model-warning")).slice(0,50));
check("model switch laadt LLM-pad", el("model-status").className.includes("ready"), textOf(el("model-status")));
check("model-delete knop zichtbaar bij geladen model", !el("model-delete").classList.contains("hidden"));
el("model-delete").click();
check("model verwijderen -> regel-engine", globalThis.__app.llm.loadedModel === null && textOf(el("model-status")).includes("Niet gedownload"));
el("model-select").value = "qwen35-9b";
el("model-select").onchange();

for (const b of navButtons) {
  b.click();
  const activeTabs = tabSections.filter(s => s.classList.contains("active"));
  check("tab '" + b.dataset.tab + "' active na klik", activeTabs.length === 1, "actief=" + activeTabs.length);
}

el("chat-text").value = "Ik neem aan dat gelijk hebben gelukkig maakt";
el("chat-send").click();
const roles = el("chat-log").children.map(c => c.className);
const lastTwo = roles.slice(-2);
check("chat: user+ai bericht na envoy", lastTwo[0] === "msg user" && lastTwo[1] === "msg ai", roles.join(","));

el("chat-text").value = "test enter";
el("chat-text").dispatch("keydown", { key: "Enter" });
check("chat: Enter-toets werkt", el("chat-log").children.some(c => textOf(c).includes("test enter")));

el("chat-text").value = "   ";
const before = el("chat-log").children.length;
el("chat-send").click();
check("chat: lege invoer wordt geweigerd", el("chat-log").children.length === before);
const lastMsg = el("chat-log").children[el("chat-log").children.length - 1];
check("chat: bericht heeft timestamp", lastMsg.children.some(c => c.className === "stamp" && /\d{2}:\d{2}/.test(c.textContent)));
for (let i = 0; i < 4; i++) { el("chat-text").value = "diepgaand onderwerp"; el("chat-send").click(); }
const allAi = el("chat-log").children.filter(c => c.className === "msg ai").map(textOf).join(" | ");
check("chat: na 3+ rondes samenvattingsvraag", /geleerd|scherper formuleren|verrast/.test(allAi));

const chipCount = el("chips").children.length;
check("suggestie-chips aanwezig", chipCount === 3, "aantal=" + chipCount);
if (chipCount > 0) {
  const n = el("chat-log").children.length;
  el("chips").children[0].click();
  check("chip-klik voegt user+ai toe", el("chat-log").children.length === n + 2);
}

check("taken: 4 taken Declaration", el("task-list").children.length === 4, el("task-list").children.length + " taken");
check("taken: teller = aantal afgevinkt", String(el("stat-done").textContent) === String(globalThis.__app.tasksDone()), String(el("stat-done").textContent) + " vs " + globalThis.__app.tasksDone());
check("taken: label x van 4", /\d van 4 taken/.test(el("progress-label").textContent), el("progress-label").textContent);

for (let i = 0; i < 4; i++) { el("chat-text").value = "ronde " + i; el("chat-send").click(); }
check("taken: 4 rondes -> t-rondes auto-afgevinkt", textOf(el("task-list")).includes("afgevinkt door de app"), textOf(el("task-list")).slice(0, 60));
check("taken: stat-done nu 1", String(el("stat-done").textContent) === "1", String(el("stat-done").textContent));
check("chat-flow: geen directe herhaling van standaardvraag", (() => {
  const qs = [];
  for (let i = 0; i < 10; i++) qs.push(globalThis.__app.nextSocraticQuestion("onderwerp test " + i));
  for (let i = 1; i < qs.length; i++) {
    const a = qs[i-1], b = qs[i];
    if (!a.includes("noemde eerder") && !b.includes("noemde eerder") && a === b) return false;
  }
  return true;
})());

el("micro-text").value = "";
el("micro-add-btn").click();
check("micro: lege invoer geweigerd", el("micro-list").children.length === 1 && el("micro-list").children[0].className === "empty-state");
check("empty state tekst tonen", textOf(el("micro-list").children[0]).includes("Nog geen micro-opdrachten"));
el("micro-text").value = "Ademhalingsoefening";
el("micro-add-btn").click();
check("micro: toevoegen werkt (empty state weg)", el("micro-list").children.length === 1 && el("micro-list").children[0].className.includes("card"));
el("micro-text").value = "ademhalingsoefening";
el("micro-add-btn").click();
check("micro: duplicaat geweigerd", el("micro-list").children.length === 1 && el("micro-text").placeholder.includes("Bestaat al"));
el("micro-text").value = "x".repeat(200);
el("micro-add-btn").click();
check("micro: max lengte 120", JSON.parse(store["mekai-data-v1"]).micros[1].text.length === 120);
const microCard = el("micro-list").children[0];
const cb = microCard.children[0];
cb.checked = true;
cb.onchange();
check("micro: afvinken werkt + stat", JSON.parse(store["mekai-data-v1"]).micros[0].done === true);

el("goal-text").value = "Wekelijks reflecteren";
el("goal-add-btn").click();
check("doel: toevoegen werkt", el("goal-list").children.length === 1);

check("reflectievraag gevuld", el("reflect-question").textContent.length > 5, el("reflect-question").textContent);
el("reflect-text").value = "";
el("reflect-save").click();
check("reflectie: leeg geweigerd", JSON.parse(store["mekai-data-v1"]).reflections.length === 0);
check("reflectie: empty state zichtbaar", el("reflect-list").children.length === 1 && textOf(el("reflect-list").children[0]).includes("Nog geen reflecties"));
el("reflect-text").value = "Vandaag leerde ik dat aannames verraderlijk zijn";
el("reflect-save").click();
check("reflectie: bewaren werkt", el("reflect-list").children.length === 1);
const q1 = el("reflect-question").textContent;
el("reflect-next").click();
const q2 = el("reflect-question").textContent;
check("reflectie: volgende vraag werkt", q2.length > 5);
check("reflectie: vraag niet direct herhaald", q1 !== q2, q1 + " -> " + q2);
const search = el("reflect-search");
search.value = "aannames";
search.dispatch("input");
const nFiltered = el("reflect-list").children.length;
check("reflectie: filter werkt", nFiltered === 1 && textOf(el("reflect-list").children[0]).includes("aannames"), "n=" + nFiltered);
search.value = "zzz-niet-bestaand";
search.dispatch("input");
check("reflectie: filter lege resultaat", el("reflect-list").children.length === 1 && textOf(el("reflect-list").children[0]).includes("Geen reflecties gevonden"));
search.value = "";
search.dispatch("input");

const heatCells = el("heatmap").children.length;
check("heatmap: cellen voor maand", heatCells >= 28 && heatCells <= 31, "aantal=" + heatCells);
check("heatmap: vandaag gemarkeerd", el("heatmap").children.some(c => c.className.includes("today")));
check("heatmap: niveaux gebruikt", el("heatmap").children.some(c => /l[1-4]/.test(c.className)));
const htmlSrc = fs.readFileSync("./index.html", "utf8");
check("heatmap: legende aanwezig in HTML", htmlSrc.includes('class="legend"'));
check("best streak wordt getoond", Number(el("stat-best").textContent) >= 1, "best=" + el("stat-best").textContent);
check("vandaag-kaart aanwezig (incl. avatar/level)", el("today-card").children.length === 4, el("today-card").children.length + " kaarten");
check("week-strip: 7 dagen", el("week-strip").children.length === 7);
check("week-strip: vandaag gemarkeerd", el("week-strip").children.some(c => c.className.includes("today")));
check("week-strip: actieve dag groen", el("week-strip").children.some(c => c.className.includes("active")));
check("progress: label taken", /van 4 taken/.test(el("progress-label").textContent), el("progress-label").textContent);
check("progress: fill-breedte na taken", el("progress-fill").style.width === "50%", el("progress-fill").style.width);

const toggle = el("set-one-question");
toggle.checked = false;
toggle.onchange();
check("instelling toggle persistent", JSON.parse(store["mekai-data-v1"]).settings.oneQuestion === false);

const themeToggle = el("theme-toggle");
check("thema init donker", !document.body.classList.contains("light"));
themeToggle.checked = true;
themeToggle.onchange();
check("thema switch naar licht", document.body.classList.contains("light"));
check("thema persistent", JSON.parse(store["mekai-data-v1"]).settings.lightTheme === true);
themeToggle.checked = false;
themeToggle.onchange();

const html = fs.readFileSync("./index.html", "utf8");
const js = fs.readFileSync("./app.js", "utf8");
const jsIds = [...js.matchAll(/getElementById\("([^"]+)"\)/g)].map(m => m[1]);
const htmlIds = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const missingInHtml = jsIds.filter(id => !htmlIds.includes(id));
const unusedInJs = htmlIds.filter(id => !jsIds.includes(id) && !id.startsWith("tab-"));
check("alle JS-ids bestaan in HTML", missingInHtml.length === 0, missingInHtml.join(","));
check("geen ongebruikte ids in HTML", unusedInJs.filter(id => !["stream-cloud","stream-web","stream-media"].includes(id)).length === 0, unusedInJs.join(","));

const snapshot = JSON.parse(store["mekai-data-v1"]);
loadApp();
const reloaded = JSON.parse(store["mekai-data-v1"]);
check("persistentie: data overleeft herladen", JSON.stringify(reloaded.chat) === JSON.stringify(snapshot.chat) && reloaded.micros.length === snapshot.micros.length, "chat=" + reloaded.chat.length + " micros=" + reloaded.micros.length);
check("persistentie: chat gerenderd na herladen", el("chat-log").children.length === snapshot.chat.length, el("chat-log").children.length + " vs " + snapshot.chat.length);

el("export-data").click();
check("export genereert geldige JSON", (() => { try { const d = JSON.parse(lastExport); return Array.isArray(d.chat); } catch (e) { return false; } })(), (lastExport || "").slice(0, 40));

const importInput = el("import-data");
const backup = JSON.parse(store["mekai-data-v1"]);
backup.goals = [{ text: "Geïmporteerd doel", done: false }];
importInput.dispatch("change", { target: { files: [{ _content: JSON.stringify(backup) }] } });
check("import herstelt data", JSON.parse(store["mekai-data-v1"]).goals.some(g => g.text === "Geïmporteerd doel"));

el("clear-chat").click();
const cleared = JSON.parse(store["mekai-data-v1"]);
check("clear-chat wist chat, behoudt rest", el("chat-log").children.length === 1 && cleared.micros.length >= 1 && cleared.chat.length === 1, "chat=" + cleared.chat.length + " micros=" + cleared.micros.length);

el("wipe-data").click();
const afterWipe = store["mekai-data-v1"] ? JSON.parse(store["mekai-data-v1"]) : null;
check("wipe reset data (leeg/default)", afterWipe === null || afterWipe.micros.length === 0, afterWipe ? "chat=" + afterWipe.chat.length : "leeg");
check("wipe reset chat", el("chat-log").children.length === 1);

async function finish() {
  el("model-select").value = "qwen35-9b";
  el("model-select").onchange();
  el("model-download").click();
  await new Promise(r => setTimeout(r, 2000));
  check("model download sim: 100% en geladen", el("model-status").className.includes("ready") && textOf(el("model-status")).includes("geladen"), textOf(el("model-status")));
  el("chat-text").value = "LLM test bericht";
  el("chat-send").click();
  await new Promise(r => setTimeout(r, 800));
  check("router: met model = LLM-pad (qwen35-9b)", textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[LLM:qwen35-9b"), textOf(el("chat-log").children[el("chat-log").children.length - 1]).slice(0, 30));
  check("typing indicator verborgen na antwoord", el("typing").classList.contains("hidden"));
  const temp = el("ai-temp");
  temp.value = "0.3";
  temp.dispatch ? null : null;
  temp.oninput ? (temp.value = "0.3", temp.oninput()) : null;
  check("temperature slider persistent", JSON.parse(store["mekai-data-v1"]).settings.temperature === 0.3, String(JSON.parse(store["mekai-data-v1"]).settings.temperature));

  const A = globalThis.__app;
  const p = A.buildSocraticPrompt([{ role: "user", text: "hoi" }], "vraag?");
  check("prompt: system eerst (Thea-persona)", p[0].role === "system" && p[0].content.includes("Thea"));
  check("persona: kalokagathia/eudaimonia in system-prompt", p[0].content.includes("kalokagathia") && p[0].content.includes("eudaimonia"));
  check("persona: bron in THEA_PERSONA.md", fs.readFileSync("./THEA_PERSONA.md","utf8").includes("kalokagathia") && fs.readFileSync("./THEA_PERSONA.md","utf8").includes("eudaimonia"));
  const persona = fs.readFileSync("./THEA_PERSONA.md","utf8");
  check("persona: stromen boeddhisme/taoïsme/stoïcisme", persona.includes("Boeddhisme") && persona.includes("Taoïsme") && persona.includes("Stoïcisme") && persona.includes("Existentialisme"));
  const appsrc = fs.readFileSync("./app.js","utf8");
  check("oefeningen aligned: alle stromen", appsrc.includes("stoicisme") && appsrc.includes("boeddhisme") && appsrc.includes("taoisme") && appsrc.includes("existentialisme") && appsrc.includes("confucianisme"));
  const A6 = globalThis.__app;
  check("Thea genereert zelf oefening (generateExercise)", typeof A6.generateExercise === "function");
  const g = A6.generateExercise();
  check("gegenereerde oefening heeft stroom+wijsheid+vorm", !!g.category.name && !!g.exercise.why && !!g.exercise.streamQuote, g.exercise.title);
  check("media-tips per stroom", appsrc.includes("MEDIA_TIPS") && appsrc.includes("Philosophize This"));
  check("media-tip element in HTML", fs.readFileSync("./index.html","utf8").includes('id="media-tip"'));
  check("prompt: user laatst", p[p.length - 1].role === "user" && p[p.length - 1].content === "vraag?");
  check("prompt: temperature in system", p[0].content.includes("temperature=0.3"));
  el("ai-style").value = "uitgebreid";
  el("ai-style").onchange();
  const p2 = A.buildSocraticPrompt([], "vraag?");
  check("prompt: stijl uitgebreid", p2[0].content.includes("filosofisch"), p2[0].content.slice(-60));
  check("aiStyle persistent", JSON.parse(store["mekai-data-v1"]).settings.aiStyle === "uitgebreid");

  A.llm.failNext = true;
  el("chat-text").value = "foutpad test";
  el("chat-send").click();
  check("router: LLM-fout valt terug + toast", !textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[LLM:") && el("toast").className.includes("visible"));


  el("chat-text").value = "mascot test";
  el("chat-send").click();
  check("mascot thinking-class tijdens typing (TEST_FAST=sync, dus na response weg)", !el("app-header").classList.contains("thinking"));

  check("cloud-fallback standaard UIT (privacy)", fs.readFileSync("./app.js","utf8").includes("cloudFallback: false") && fs.readFileSync("./index.html","utf8").includes("Cloud-fallback naar betaalde API"));
  el("cloud-fallback").checked = true;
  el("cloud-fallback").onchange();
  check("cloud-fallback toggle persistent", JSON.parse(store["mekai-data-v1"]).settings.cloudFallback === true);
  el("api-key").value = "test-key-123";
  el("api-key").onchange();
  check("API-sleutel lokaal opgeslagen", JSON.parse(store["mekai-data-v1"]).settings.apiKey === "test-key-123");
  el("cloud-provider").value = "mistral";
  el("cloud-provider").onchange();
  check("provider persistent", JSON.parse(store["mekai-data-v1"]).settings.cloudProvider === "mistral");

  const A3 = globalThis.__app;
  A3.data.settings.streams.cloud = true;
  A3.llm.failNext = true;
  el("chat-text").value = "cloud pad test";
  el("chat-send").click();
  check("lokaal faalt + cloud aan -> API-pad", textOf(el("chat-log").children[el("chat-log").children.length - 1]).includes("[API:mistral]"), textOf(el("chat-log").children[el("chat-log").children.length - 1]).slice(0, 25));
  el("cloud-fallback").checked = false;
  el("cloud-fallback").onchange();
  A3.llm.failNext = true;
  el("chat-text").value = "cloud uit test";
  el("chat-send").click();
  const lastNoCloud = textOf(el("chat-log").children[el("chat-log").children.length - 1]);
  check("cloud UIT -> nooit API, direct regel-engine", !lastNoCloud.includes("[API:") && !lastNoCloud.includes("[LLM:"));

  const css = fs.readFileSync("./styles.css", "utf8");
  check("VISueel: gradient header", css.includes("linear-gradient"));
  check("VISueel: mascot think-animatie", css.includes("@keyframes think"));
  check("VISueel: toast style", css.includes(".toast"));
  check("VISueel: heatmap legend", css.includes(".legend"));
  check("VISueel: bubble tails", css.includes("border-bottom-right-radius: 4px"));
  check("VISueel: focus ring input", css.includes("input:focus"));

  el("chat-text").value = "weggegooid";
  el("chat-text").dispatch("keydown", { key: "Escape" });
  check("UX: Escape wist invoer", el("chat-text").value === "");

  const A2 = globalThis.__app;
  const origUrl = "https://huggingface.co/unsloth/Qwen3.5-9B-Instruct-GGUF/resolve/main/Qwen3.5-9B-Instruct-Q4_K_M.gguf";
  const cat = A2.MODEL_CATALOG;
  cat[1].url = "FAIL";
  el("model-select").value = "qwen35-9b";
  el("model-select").onchange();
  el("model-download").click();
  check("LLM: download-fout -> error status", el("model-status").className.includes("error"), textOf(el("model-status")));
  check("LLM: download-fout -> toast", el("toast").className.includes("visible"));
  cat[1].url = origUrl;

  store["mekai-data-v1"] = JSON.stringify({ chat: [], micros: [], goals: [], reflections: [], activity: {}, settings: { oneQuestion: true, lightTheme: false, onboarded: true, reminder: true }, lastReflectIndex: -1 });
  loadApp();
  check("MIGRATIE: oud dossier (zonder streams/categories) laadt zonder crash", el("cat-list").children.length === 9, el("cat-list").children.length + " cat-rijen");
  check("MIGRATIE: streams defaults aangevuld", globalThis.__app.data.settings.streams.cloud === false && Array.isArray(globalThis.__app.data.settings.categories));
  el("chat-text").value = "werkt dit na migratie?";
  el("chat-send").click();
  check("MIGRATIE: chat reageert na oude data", el("chat-log").children.length >= 2, el("chat-log").children.length + " berichten");

  const html2 = fs.readFileSync("./index.html","utf8");
  const css3 = fs.readFileSync("./styles.css","utf8");
  check("MV: geometrische header-vormen", (html2.match(/class="geo /g) || []).length === 3);
  check("MV: pastel gradiënt achtergrond", css3.includes("radial-gradient") && css3.includes("--accent-2"));
  check("MV: tab 3D-transitie", css3.includes("perspective(900px) rotateX"));
  check("MV: kaart hover-tilt", css3.includes("rotate(-0.4deg)"));
  check("MV: draai-de-wereld knop", html2.includes("rotate-world") && css3.includes("rotate(360deg)"));
  check("MV: zwevende geometrie animatie", css3.includes("@keyframes floaty"));
  check("UX: uitleg per instelling (>=6)", (html2.match(/setting-explain/g) || []).length >= 6, (html2.match(/setting-explain/g) || []).length + "x");

  let fail = 0;
  for (const r of results) {
    if (!r.ok) fail++;
    console.log((r.ok ? "PASS" : "FAIL") + " | " + r.name + (r.detail ? " | " + r.detail : ""));
  }
  console.log("---");
  console.log(fail === 0 ? "ALLES OK (" + results.length + " checks)" : fail + " FOUTEN van " + results.length);
  process.exit(fail === 0 ? 0 : 1);
}
finish();
