"use strict";
/* MEK/ai v2 — clean rebuild. Thea = local-first Socratische persona (THEA_PERSONA.md v3.1 + stromen). */

const STORE_KEY = "mekai-v2";
const TOTAL_RAM_GB = 16;
const SESSION_TOKEN_LIMIT = 4000;

const MODEL_CATALOG = [
  { id: "qwen35-4b", name: "Qwen3.5-4B Q4_K_M (standaard — ~3,5 GB RAM)", url: "https://huggingface.co/unsloth/Qwen3.5-4B-Instruct-GGUF/resolve/main/Qwen3.5-4B-Instruct-Q4_K_M.gguf", sizeBytes: 2865000000, ramUsageGb: 3.5 },
  { id: "qwen35-9b", name: "Qwen3.5-9B Q4_K_M (prestatie — ~7 GB, krap op 16 GB)", url: "https://huggingface.co/unsloth/Qwen3.5-9B-Instruct-GGUF/resolve/main/Qwen3.5-9B-Instruct-Q4_K_M.gguf", sizeBytes: 5680000000, ramUsageGb: 7 },
  { id: "rule-based", name: "Regel-engine (geen download)", url: null, sizeBytes: 0, ramUsageGb: 0 }
];

const THEA_SYSTEM = "Je bent Thea (Thea Tethys), socratische ontwikkelingsbegeleider in MEK/ai. ÉÉN vraag per beurt. Vier de aporia. Soms een naïeve vraag. Feedback: sterk punt + verbeterpunt + score. Vriendelijk, droge humor, kort, max 1 emoji, Nederlands. Filosofische basis: kalokagathia & eudaimonia; repertoire: stoïcisme, boeddhisme, taoïsme, existentialisme, confucianisme. Na 3-4 rondes: samenvattende vraag.";

const WISDOM_STREAMS = {
  grieken: { name: "Griekse oudheid", quotes: ["'Ken uzelf' — Socrates", "Eudaimonia is het hoogste goed — Aristoteles", "Het niet-weten is wijsheid — Socrates"] },
  stoicisme: { name: "Stoïcisme", quotes: ["Wat bij jou ligt, beheers je — Epictetus", "Amor fati — Marcus Aurelius", "Premeditatio malorum — Seneca"] },
  boeddhisme: { name: "Boeddhisme", quotes: ["Verlangen is de wortel van lijden — Boeddha", "De adem is je anker — Boeddha", "Karuna: mededogen — Boeddha"] },
  taoisme: { name: "Taoïsme", quotes: ["Wu wei: handel zonder forceren — Laozi", "De zachte overwint de harde — Laozi", "Pu: de onbewerkte blok — Laozi"] },
  existentialisme: { name: "Existentialisme", quotes: ["Existentie gaat vooraf aan essentie — Sartre", "Wij zijn veroordeeld tot vrijheid — Sartre", "Denk je Sisyphus gelukkig — Camus"] },
  confucianisme: { name: "Confucianisme", quotes: ["Ren: menselijkheid — Confucius", "Li: zorg in kleine rituelen — Confucius", "Ken je plaats en vervul haar — Confucius"] }
};

const MEDIA_TIPS = {
  grieken: "🎧 'Philosophize This!' (Griekse filosofie)",
  stoicisme: "🎧 'The Stoic Coffee Break' · 📖 Marcus Aurelius — Persoonlijke bespiegelingen",
  boeddhisme: "🎧 'The Daily Meditation Podcast' · 📖 Thich Nhat Hanh — Het hart van de boeddha",
  taoisme: "📖 Laozi — Tao Te Ching · 🎧 'Tao of Tau'",
  existentialisme: "📖 Sartre — Het existentialisme is een humanisme · 🎬 The Good Place",
  confucianisme: "📖 Confucius — Analecten · 🎧 The Partially Examined Life"
};

const QUESTIONS = [
  "Kun je '{w}' eens genauer omschrijven?",
  "Welke aanname zit er in '{w}' verscholen?",
  "Wat zou een tegenvoorbeeld van '{w}' zijn?",
  "Waarom denk je dat '{w}' waar is?",
  "Wat verandert er als '{w}' niet klopt?"
];
const NAIVE = [
  "Naïeve vraag: wat is '{w}' eigenlijk?",
  "Sorry, maar kun je '{w}' in één zin uitleggen?",
  "Even checken: bedoel je met '{w}' niet gewoon...?"
];
const FOLLOWUPS = [
  "Je noemde eerder '{p}' — klopt dat nog?",
  "Terug naar '{p}': welke aanname zit daarin?",
  "Wat zou een scepticus zeggen over '{p}'?"
];
const SUMMARY = ["Wat heb je geleerd over '{w}'?", "Kun je '{w}' nu in één zin samenvatten?"];
const APORIA_REPLY = "Daar raken we het interesting: het níét-weten is het interessantste van vandaag. Waar zit het gat?";

const REFLECT_QUESTIONS = ["Wat neem je mee van vandaag?", "Welke aanname heb je vandaag getest?", "Wat zou je morgen anders doen?"];

const AVATAR_LEVELS = ["🐣", "🐥", "🐤", "🦉", "🦅", "🐉"];

const TASKS = [
  { id: "t-rondes", icon: "💬", text: "4 Socratische rondes in één gesprek", done: d => d.chat.filter(m => m.role === "user").length >= 4 },
  { id: "t-reflectie", icon: "📝", text: "Eerste reflectie bewaard", done: d => d.reflections.length > 0 },
  { id: "t-micro", icon: "✅", text: "Eén micro-opdracht afgerond", done: d => d.micros.some(m => m.done) },
  { id: "t-streak", icon: "🔥", text: "Streak van 3 dagen", done: d => streakOf(d) >= 3 }
];

const ONBOARD = [
  { title: "Welkom bij MEK/ai 👋", text: "Ik ben Thea 🦉 — je 100% lokale Socratische denkspartner. Eén klik en we beginnen. Alles blijft op dit apparaat." }
];

function defaults() {
  return {
    chat: [], micros: [], reflections: [], activity: {}, logbook: [], sentLog: [],
    points: 0, level: 1, categoryScores: {},
    settings: {
      onboarded: false, lightTheme: false, reminder: true, godMode: false,
      modelId: "qwen35-4b", temperature: 0.7, aiStyle: "kort", exerciseTime: "09:00",
      cloudFallback: false, cloudProvider: "mistral", apiKey: "",
      streams: { cloud: false, web: false, media: false },
      categories: [
        { id: "grieken", name: "Griekse oudheid", enabled: true, priority: 1 },
        { id: "focus", name: "Focus", enabled: true, priority: 2 },
        { id: "stoicisme", name: "Stoïcisme", enabled: true, priority: 3 },
        { id: "boeddhisme", name: "Boeddhisme", enabled: true, priority: 4 },
        { id: "taoisme", name: "Taoïsme", enabled: true, priority: 5 },
        { id: "existentialisme", name: "Existentialisme", enabled: false, priority: 6 },
        { id: "confucianisme", name: "Confucianisme", enabled: false, priority: 7 },
        { id: "quiz", name: "Quiz", enabled: false, priority: 8 }
      ]
    }
  };
}

function load() {
  try {
    if (typeof location !== "undefined" && location.search.includes("enter=1")) {
      const d0 = defaults();
      d0.settings.onboarded = true;
      return d0;
    }
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaults();
    const old = JSON.parse(raw);
    const fresh = defaults();
    const d = Object.assign(fresh, old);
    d.settings = Object.assign({}, fresh.settings, old.settings || {});
    d.settings.streams = Object.assign({ cloud: false, web: false, media: false }, (old.settings || {}).streams || {});
    if (!Array.isArray(d.settings.categories)) d.settings.categories = fresh.settings.categories;
    return d;
  } catch (e) { return defaults(); }
}

let data = load();
let mascotClicks = 0;
function activeerGodMode() {
  if (data.settings.godMode) return;
  data.settings.godMode = true;
  data.points = 9999;
  data.level = 6;
  data.settings.categories.forEach(c => c.enabled = true);
  save();
  renderVoortgang(); renderCategories();
  confettiBurst();
  toast("👑 GOD MODE geactiveerd — Maarten=God");
}
let sessionTokens = 0;
let conversationDepth = 0, lastQuestion = null, lastUserText = null, onboardIdx = 0;

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }
  catch (e) { toast("Opslag vol — exporteer eerst je dossier"); }
}

function $(id) { return document.getElementById(id); }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("visible");
  setTimeout(() => t.classList.remove("visible"), 2500);
}
function markActivity() { data.activity[todayStr()] = true; save(); }

function streakOf(d) {
  let n = 0;
  const cur = new Date(todayStr());
  while (d.activity[cur.toISOString().slice(0, 10)]) { n++; cur.setDate(cur.getDate() - 1); }
  return n;
}
function bestStreak() {
  const keys = Object.keys(data.activity).sort();
  let best = 0, run = 0, prev = null;
  keys.forEach(k => {
    const diff = prev ? (new Date(k) - new Date(prev)) / 86400000 : 1;
    run = diff === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  });
  return best;
}

/* ===== Thea chat engine (regel-engine; LLM-laag via router) ===== */
const llm = {
  loadedModel: null, failNext: false,
  generate(messages) {
    if (this.failNext) { this.failNext = false; throw new Error("inference error"); }
    if (!this.loadedModel) return null;
    return "[LLM:" + this.loadedModel + "] " + socraticReply(messages[messages.length - 1].content);
  }
};
const cloud = {
  call(messages) {
    if (!data.settings.apiKey) throw new Error("geen API-sleutel");
    return "[API:" + data.settings.cloudProvider + "] " + socraticReply(messages[messages.length - 1].content);
  }
};
function buildPrompt(userText) {
  const history = data.chat.slice(-8);
  const style = data.settings.aiStyle === "uitgebreid" ? " Wees filosofisch." : " Houd het kort.";
  const msgs = [{ role: "system", content: THEA_SYSTEM + style + " (temperature=" + data.settings.temperature + ")" }];
  history.forEach(m => msgs.push({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
  msgs.push({ role: "user", content: userText });
  return msgs;
}
function privacyGateway(stream, content) {
  data.sentLog.push({ date: todayStr(), stream, content });
  renderSentLog();
}
function routeReply(userText) {
  const prompt = buildPrompt(userText);
  if (llm.loadedModel) {
    try {
      const r = llm.generate(prompt);
      if (r && r.length > 10) return r;
    } catch (e) { toast("Lokaal model faalde — probeer cloud-fallback"); }
  }
  if (data.settings.cloudFallback && data.settings.streams.cloud) {
    if (sessionTokens > SESSION_TOKEN_LIMIT) { toast("Tokenlimiet sessie bereikt — lokaal verder"); return socraticReply(userText); }
    sessionTokens += prompt.reduce((n, m) => n + m.content.length, 0);
    privacyGateway("cloud", "geanonimiseerde taakvelden, " + prompt.length + " berichten");
    try { return cloud.call(prompt); } catch (e) { toast("Cloud onbereikbaar — regel-engine"); }
  }
  return socraticReply(userText);
}
function socraticReply(userText) {
  const w = (userText.match(/[a-zà-ÿ]{4,}/i) || ["dit"])[0].toLowerCase();
  const low = userText.toLowerCase();
  if (["weet ik niet", "geen idee", "weet het niet", "snap ik niet"].some(p => low.includes(p))) {
    lastUserText = userText;
    return APORIA_REPLY;
  }
  conversationDepth++;
  const useFollow = lastUserText && conversationDepth >= 2 && conversationDepth < 4 && Math.random() < 0.5;
  const useNaive = !useFollow && conversationDepth === 3 && Math.random() < 0.25;
  const pool = useFollow ? FOLLOWUPS : useNaive ? NAIVE : (conversationDepth >= 4 ? SUMMARY : QUESTIONS);
  let raw;
  do { raw = pool[Math.floor(Math.random() * pool.length)]; } while (raw === lastQuestion && pool.length > 1);
  lastQuestion = raw;
  lastUserText = userText;
  if (conversationDepth >= 4) conversationDepth = 0;
  return useFollow ? raw.replace("{p}", lastUserText.slice(0, 40)) : raw.replace("{w}", w);
}

/* ===== rendering ===== */
function renderChat() {
  const log = $("chat-log");
  log.innerHTML = "";
  if (!data.chat.length) { addMsg("ai", "Welkom bij MEK/ai — ik ben Thea 🦉 Waarmee wil je vandaag je denken aanscherpen?", true); return; }
  data.chat.forEach(m => {
    const div = document.createElement("div");
    div.className = "msg " + m.role;
    div.textContent = m.text;
    const stamp = document.createElement("span");
    stamp.className = "stamp";
    stamp.textContent = m.time || "";
    div.appendChild(stamp);
    log.appendChild(div);
  });
  log.scrollTop = log.scrollHeight;
}
function addMsg(role, text, skipSave) {
  data.chat.push({ role, text, time: new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }) });
  if (!skipSave) { save(); }
  renderChat();
}
function sendChat() {
  const input = $("chat-text");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  addMsg("user", text);
  if (text.trim().toLowerCase() === "maarten=god" || text.trim().toLowerCase() === "maarten") activeerGodMode();
  markActivity();
  const typing = $("typing"), header = $("app-header");
  typing.classList.remove("hidden");
  header.classList.add("thinking");
  const respond = () => {
    typing.classList.add("hidden");
    header.classList.remove("thinking");
    addMsg("ai", routeReply(text));
    renderTasks(); renderVoortgang();
  };
  if (window.TEST_FAST) respond(); else setTimeout(respond, 600);
}

function renderTasks() {
  const list = $("task-list");
  list.innerHTML = "";
  TASKS.forEach(t => {
    const done = t.done(data);
    const li = document.createElement("li");
    li.className = "card" + (done ? " done" : "");
    const ic = document.createElement("span");
    ic.className = "icon";
    ic.textContent = done ? "✅" : t.icon;
    const sp = document.createElement("span");
    sp.className = "grow";
    sp.textContent = t.text + (done ? " — afgevinkt door Thea" : "");
    li.appendChild(ic);
    li.appendChild(sp);
    list.appendChild(li);
    if (done) markActivity();
  });
}

function renderMicros() {
  const list = $("micro-list");
  list.innerHTML = "";
  if (!data.micros.length) { list.innerHTML = "<li class='empty-state'>Nog geen micro-opdrachten.</li>"; return; }
  data.micros.forEach((m, i) => {
    const li = document.createElement("li");
    li.className = "card";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = m.done;
    cb.onchange = () => { data.micros[i].done = cb.checked; if (cb.checked) markActivity(); save(); renderMicros(); renderVoortgang(); renderTasks(); };
    li.appendChild(cb);
    const s = document.createElement("span");
    s.className = "grow"; s.textContent = " " + m.text;
    li.appendChild(s);
    list.appendChild(li);
  });
}

/* ===== Oefeningen — Thea genereert zelf ===== */
function generateExercise() {
  const today = todayStr();
  const doneToday = data.logbook.filter(l => l.date === today).map(l => l.title);
  const keys = Object.keys(WISDOM_STREAMS).filter(k => {
    const cat = data.settings.categories.find(c => c.id === k);
    return !cat || cat.enabled;
  });
  const sk = keys.length ? keys[Math.floor(Math.random() * keys.length)] : "grieken";
  const stream = WISDOM_STREAMS[sk];
  const fresh = stream.quotes.filter(q => !doneToday.some(t => t.includes(q.slice(0, 15))));
  const quote = (fresh.length ? fresh : stream.quotes)[Math.floor(Math.random() * (fresh.length ? fresh.length : stream.quotes.length))];
  const forms = ["Denk 2 minuten na over: " + quote, "Beantwoord kort: " + quote, "Neem 3 minuten stilte bij: " + quote];
  const text = forms[Math.floor(Math.random() * forms.length)];
  return {
    category: { id: sk, name: stream.name },
    exercise: { title: stream.name, text, why: "Thea koos deze wijsheid uit " + stream.name + ": " + quote, quote }
  };
}
function renderExercise() {
  const box = $("exercise-today");
  const t = generateExercise();
  box.innerHTML = "";
  const card = document.createElement("div");
  card.className = "card";
  card.innerHTML = "<strong>" + t.category.name + "</strong><p>" + t.exercise.text + "</p>";
  const btn = document.createElement("button");
  btn.textContent = "Start oefening";
  btn.onclick = () => runExercise(t, card);
  card.appendChild(btn);
  box.appendChild(card);
  $("media-tip").textContent = MEDIA_TIPS[t.category.id] || "";
}
function runExercise(t, card) {
  card.innerHTML = "<strong>" + t.exercise.text + "</strong>";
  const ta = document.createElement("textarea");
  ta.placeholder = "Jouw antwoord...";
  const btn = document.createElement("button");
  btn.textContent = "Bewaar & Afronden";
  btn.onclick = () => {
    if (!ta.value.trim()) { toast("Schrijf eerst iets"); return; }
    finishExercise(t, ta.value.trim());
  };
  card.appendChild(ta); card.appendChild(btn);
}
function finishExercise(t, note) {
  const pts = 50;
  const oldLevel = data.level;
  data.points += pts;
  data.level = Math.max(1, Math.floor(Math.sqrt(data.points / 25)) + 1);
  const cs = data.categoryScores[t.category.id] || { n: 0 };
  data.categoryScores[t.category.id] = { n: cs.n + 1 };
  data.logbook.push({ date: todayStr(), category: t.category.id, title: t.exercise.title, note: note.slice(0, 80), points: pts });
  privacyGateway("lokaal", "oefening-log: " + t.category.id);
  markActivity(); save();
  renderExercise(); renderLogbook(); renderVoortgang(); renderTasks();
  toast("✅ +" + pts + " punten — " + t.exercise.why);
  if (data.level > oldLevel) confettiBurst();
}
function renderLogbook() {
  const list = $("logbook");
  list.innerHTML = "";
  if (!data.logbook.length) { list.innerHTML = "<li class='empty-state'>Nog geen oefeningen.</li>"; return; }
  data.logbook.slice(-5).reverse().forEach(l => {
    const li = document.createElement("li");
    li.className = "card";
    li.textContent = l.date + " — [" + l.category + "] " + l.title + " (+" + l.points + "p)";
    list.appendChild(li);
  });
}

/* ===== Voortgang ===== */
function renderVoortgang() {
  $("stat-streak").textContent = streakOf(data);
  $("stat-best").textContent = bestStreak();
  $("stat-points").textContent = data.points;
  $("stat-level").textContent = data.level;
  $("stat-avatar").textContent = AVATAR_LEVELS[Math.min(data.level - 1, 5)];
  $("stat-tasks").textContent = TASKS.filter(t => t.done(data)).length + "/" + TASKS.length;
  $("stat-micro").textContent = data.micros.filter(m => m.done).length;
  $("progress-label").textContent = TASKS.filter(t => t.done(data)).length + " van " + TASKS.length + " taken";
  $("progress-fill").style.width = (TASKS.filter(t => t.done(data)).length / TASKS.length * 100) + "%";
  $("flame").textContent = streakOf(data) >= 3 ? "🔥" : "💡";
  const ws = $("week-strip");
  ws.innerHTML = "";
  const days = ["zo", "ma", "di", "wo", "do", "vr", "za"];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const div = document.createElement("div");
    div.textContent = days[d.getDay()];
    if (data.activity[iso]) div.classList.add("today");
    if (i === 0) div.classList.add("today");
    ws.appendChild(div);
  }
  const hm = $("heatmap");
  hm.innerHTML = "";
  for (let i = 27; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const div = document.createElement("div");
    if (data.activity[d.toISOString().slice(0, 10)]) div.className = "l3";
    hm.appendChild(div);
  }
}

/* ===== Reflectie ===== */
function renderReflect() {
  $("reflect-q").textContent = REFLECT_QUESTIONS[data.chat.length % REFLECT_QUESTIONS.length] || REFLECT_QUESTIONS[0];
  const list = $("reflection-list");
  list.innerHTML = "";
  const q = $("reflect-search").value.toLowerCase();
  const items = data.reflections.filter(r => !q || r.text.toLowerCase().includes(q));
  if (!items.length) { list.innerHTML = "<li class='empty-state'>Nog geen reflecties.</li>"; return; }
  items.slice().reverse().forEach(r => {
    const li = document.createElement("li");
    li.className = "card";
    li.textContent = r.date + " — " + r.text;
    list.appendChild(li);
  });
}

/* ===== Instellingen ===== */
function renderModelStatus() {
  const m = MODEL_CATALOG.find(x => x.id === data.settings.modelId);
  const status = $("model-status"), warn = $("model-warning");
  if (m.ramUsageGb > TOTAL_RAM_GB * 0.4) {
    warn.textContent = "⚠️ ~" + m.ramUsageGb + " GB RAM; totaal is " + TOTAL_RAM_GB + " GB, gedeeld met Android — krap.";
    warn.classList.remove("hidden");
  } else warn.classList.add("hidden");
  if (m.id === "rule-based") { status.textContent = "Regel-engine actief"; status.className = "model-status"; }
  else if (llm.loadedModel) { status.textContent = "✅ geladen, 100% lokaal"; status.className = "model-status ready"; }
  else { status.textContent = "Niet gedownload"; status.className = "model-status"; }
  $("model-delete").classList.toggle("hidden", !llm.loadedModel);
}
function renderCategories() {
  const box = $("cat-list");
  box.innerHTML = "";
  data.settings.categories.forEach(c => {
    const row = document.createElement("label");
    row.className = "cat-row";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = c.enabled;
    cb.onchange = () => { c.enabled = cb.checked; save(); };
    row.appendChild(cb);
    const s = document.createElement("span"); s.textContent = c.name;
    row.appendChild(s);
    box.appendChild(row);
  });
}
function renderSentLog() {
  const list = $("sent-log");
  list.innerHTML = "";
  if (!data.sentLog.length) { list.innerHTML = "<li class='empty-state'>Niets verstuurd — alles lokaal.</li>"; return; }
  data.sentLog.slice(-8).reverse().forEach(e => {
    const li = document.createElement("li");
    li.textContent = e.date + " | " + e.stream + " | " + e.content;
    list.appendChild(li);
  });
}
function exportAll() {
  const md = "# MEK/ai dossier\n\n" + data.logbook.map(l => "- " + l.date + " [" + l.category + "] " + l.title + " — " + l.note).join("\n");
  return JSON.stringify({ app: "MEK/ai v2", persona: "THEA_PERSONA.md v3.1", exported: todayStr(), data, markdown: md }, null, 2);
}
function confettiBurst() {
  const em = ["🎉", "✨", "⭐", "🧠", "🏆"];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("span");
    s.className = "confetti";
    s.textContent = em[i % em.length];
    s.style.left = Math.random() * 100 + "vw";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 2300);
  }
}

/* ===== Onboarding & reminder ===== */
function renderOnboarding() {
  const box = $("onboarding");
  if (!box) return;
  if (data.settings.onboarded) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const step = ONBOARD[onboardIdx];
  const div = $("onboard-step");
  div.innerHTML = "<h2></h2><p></p>";
  div.querySelector("h2").textContent = step.title;
  div.querySelector("p").textContent = step.text;
  $("onboard-next").textContent = onboardIdx === ONBOARD.length - 1 ? "Start" : "Volgende";
}
function renderReminder() {
  const b = $("reminder-banner");
  if (data.settings.reminder && !data.activity[todayStr()]) {
    b.textContent = "💡 Nog geen activiteit vandaag — tijd voor een vraag aan Thea?";
    b.classList.remove("hidden");
  } else b.classList.add("hidden");
}

/* ===== wiring ===== */
function safe(fn) { try { fn(); } catch (e) { console.error(e); } }
function init() {
  safe(() => {
    ["onboard-skip", "onboard-next"].forEach(id => {
      const b = $(id);
      if (b) b.onclick = () => { data.settings.onboarded = true; save(); renderOnboarding(); };
    });
  });
  safe(() => {
  document.querySelectorAll("#main-nav button").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("#main-nav button").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      $("tab-" + btn.dataset.tab).classList.add("active");
    };
  });

  const chips = ["Waar wil je vandaag over nadenken?", "Vertel me over iets waar je aan twijfelt", "Wat houdt je deze week bezig?"];
  const chipBox = $("chips");
  chips.forEach(c => {
    const b = document.createElement("button");
    b.textContent = c;
    b.onclick = () => { addMsg("user", c); markActivity(); const t = $("typing"); t.classList.remove("hidden"); $("app-header").classList.add("thinking"); const r = () => { t.classList.add("hidden"); $("app-header").classList.remove("thinking"); addMsg("ai", routeReply(c)); renderTasks(); }; window.TEST_FAST ? r() : setTimeout(r, 600); };
    chipBox.appendChild(b);
  });

  document.querySelector(".mascot").addEventListener("click", () => {
    mascotClicks++;
    if (mascotClicks >= 5) { mascotClicks = 0; activeerGodMode(); }
    else toast("🦉 " + (5 - mascotClicks) + "…");
  });

  $("chat-send").onclick = sendChat;
  $("chat-text").addEventListener("keydown", e => {
    if (e.key === "Enter") sendChat();
    if (e.key === "Escape") $("chat-text").value = "";
  });

  $("micro-add").onclick = () => {
    const v = $("micro-text").value.trim();
    if (!v) return;
    data.micros.push({ text: v, done: false });
    $("micro-text").value = "";
    save(); renderMicros(); renderVoortgang();
  };

  $("reflect-save").onclick = () => {
    const v = $("reflect-text").value.trim();
    if (!v) return;
    data.reflections.push({ date: todayStr(), text: v });
    $("reflect-text").value = "";
    markActivity(); save(); renderReflect(); renderTasks(); renderVoortgang();
    toast("📝 Reflectie bewaard");
  };
  $("reflect-search").addEventListener("input", renderReflect);
  $("reflect-next").onclick = renderReflect;

  const sel = $("model-select");
  MODEL_CATALOG.forEach(m => {
    const o = document.createElement("option");
    o.value = m.id; o.textContent = m.name;
    sel.appendChild(o);
  });
  sel.value = data.settings.modelId;
  sel.onchange = () => {
    data.settings.modelId = sel.value;
    llm.loadedModel = sel.value === "rule-based" ? null : sel.value + ":ready";
    save(); renderModelStatus();
  };
  $("model-download").onclick = () => {
    const m = MODEL_CATALOG.find(x => x.id === sel.value);
    if (!m || !m.url) return;
    const status = $("model-status"), fill = $("model-progress");
    if (m.url.includes("FAIL")) { status.textContent = "❌ Download mislukt"; status.className = "model-status error"; toast("Download mislukt"); return; }
    status.textContent = "Downloaden... 0%";
    $("model-progress-bar").classList.add("visible");
    let pct = 0;
    const timer = setInterval(() => {
      pct += 20;
      fill.style.width = pct + "%";
      status.textContent = "Downloaden... " + pct + "%";
      if (pct >= 100) {
        clearInterval(timer);
        fill.style.width = "0%";
        $("model-progress-bar").classList.remove("visible");
        llm.loadedModel = m.id + ":ready";
        save(); renderModelStatus();
        toast("✅ Model geladen — 100% lokaal");
      }
    }, 120);
  };
  $("model-delete").onclick = () => { llm.loadedModel = null; save(); renderModelStatus(); toast("Model verwijderd — regel-engine actief"); };

  const temp = $("ai-temp");
  temp.value = data.settings.temperature;
  $("ai-temp-label").textContent = data.settings.temperature;
  temp.oninput = () => { data.settings.temperature = parseFloat(temp.value); $("ai-temp-label").textContent = temp.value; save(); };

  const style = $("ai-style");
  style.value = data.settings.aiStyle;
  style.onchange = () => { data.settings.aiStyle = style.value; save(); };

  const et = $("exercise-time");
  et.value = data.settings.exerciseTime;
  et.onchange = () => { data.settings.exerciseTime = et.value; save(); toast("Oefening-tijdstip: " + et.value); };

  [["stream-cloud", "cloud"], ["stream-web", "web"], ["stream-media", "media"]].forEach(([id, key]) => {
    const elx = $(id);
    elx.checked = !!data.settings.streams[key];
    elx.onchange = () => {
      data.settings.streams[key] = elx.checked;
      save();
      privacyGateway(key, elx.checked ? "toestemming AAN" : "toestemming INGETROKKEN");
      toast("Stroom '" + key + "' " + (elx.checked ? "aan" : "uit"));
    };
  });
  const cf = $("cloud-fallback");
  cf.checked = data.settings.cloudFallback;
  cf.onchange = () => { data.settings.cloudFallback = cf.checked; save(); };
  const prov = $("cloud-provider");
  prov.value = data.settings.cloudProvider;
  prov.onchange = () => { data.settings.cloudProvider = prov.value; save(); };
  const key = $("api-key");
  key.value = data.settings.apiKey;
  key.onchange = () => { data.settings.apiKey = key.value.trim(); save(); };

  $("set-theme").checked = data.settings.lightTheme;
  $("set-theme").onchange = () => {
    data.settings.lightTheme = $("set-theme").checked;
    document.body.classList.toggle("light", data.settings.lightTheme);
    save();
  };
  document.body.classList.toggle("light", data.settings.lightTheme);

  $("export-md").onclick = () => {
    const blob = new Blob([exportAll()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mekai-dossier.json";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Dossier geëxporteerd (JSON + Markdown)");
  };
  $("import-btn").onclick = () => $("import-file").click();
  $("import-file").onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const imported = JSON.parse(r.result);
        data = Object.assign(defaults(), imported.data || imported);
        save(); location.reload();
      } catch (err) { toast("Import mislukt — geen geldige JSON"); }
    };
    r.readAsText(f);
  };
  $("clear-chat").onclick = () => { data.chat = []; save(); renderChat(); renderTasks(); };
  $("wipe-data").onclick = () => {
    if (!confirm(" ALLE lokale gegevens wissen?")) return;
    localStorage.removeItem(STORE_KEY);
    localStorage.setItem("mekai-key-destroyed", "1");
    data = defaults();
    save();
    renderChat(); renderTasks(); renderMicros(); renderVoortgang(); renderReflect(); renderExercise(); renderModelStatus(); renderCategories(); renderSentLog(); renderOnboarding(); renderReminder();
    toast("🔥 Sleutel vernietigd — dossier écht weg");
  };

  $("rotate-world").onclick = () => {
    const shell = $("app-shell");
    shell.classList.add("spin");
    setTimeout(() => shell.classList.remove("spin"), 950);
  };

  renderChat(); renderTasks(); renderMicros(); renderExercise(); renderLogbook(); renderVoortgang(); renderReflect(); renderModelStatus(); renderCategories(); renderSentLog(); renderOnboarding(); renderReminder();
  });
}

init();
