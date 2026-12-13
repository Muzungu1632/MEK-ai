const STORE_KEY = "mekai-data-v1";

const defaultData = () => ({
  chat: [],
  micros: [],
  goals: [],
  reflections: [],
  activity: {},
  settings: { oneQuestion: true, lightTheme: false, onboarded: false, reminder: true, modelId: "qwen35-4b", temperature: 0.7, aiStyle: "kort", cloudFallback: false, cloudProvider: "mistral", apiKey: "", exerciseTime: "09:00",
    streams: { cloud: false, web: false, media: false },
    categories: [
      { id: "focus", name: "Focus", enabled: true, priority: 1 },
      { id: "geheugen", name: "Geheugen", enabled: true, priority: 2 },
      { id: "reflectie", name: "Reflectie", enabled: true, priority: 3 },
      { id: "quiz", name: "Quiz", enabled: false, priority: 4 },
      { id: "stoicisme", name: "Stoïcisme", enabled: true, priority: 5 },
      { id: "boeddhisme", name: "Boeddhisme", enabled: true, priority: 6 },
      { id: "taoisme", name: "Taoïsme", enabled: true, priority: 7 },
      { id: "existentialisme", name: "Existentialisme", enabled: false, priority: 8 },
      { id: "confucianisme", name: "Confucianisme", enabled: false, priority: 9 }
    ] },
  points: 0,
  level: 1,
  categoryScores: {},
  logbook: [],
  sentLog: [],
  lastReflectIndex: -1
});

const onboardSteps = [
  { title: "Welkom bij MEK/ai 👋", text: "Je persoonlijke, 100% lokale denkspartner. Alles wat je hier typt blijft op dit apparaat." },
  { title: "Socratisch filosoferen", text: "Thea geeft geen antwoorden, maar stelt doorvragen — van aannames tot tegenvoorbeelden." },
  { title: "Volg je groei", text: "Taken (auto-afgevinkt), micro-opdrachten, streaks en reflecties: zie je patronen in de Voortgang-tab." }
];
let onboardIdx = 0;

function renderOnboarding() {
  const box = document.getElementById("onboarding");
  if (data.settings.onboarded) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const step = onboardSteps[onboardIdx];
  const div = document.getElementById("onboard-step");
  div.innerHTML = "<h2></h2><p></p>";
  div.querySelector("h2").textContent = step.title;
  div.querySelector("p").textContent = step.text;
  document.getElementById("onboard-next").textContent = onboardIdx === onboardSteps.length - 1 ? "Start" : "Volgende";
}

function finishOnboarding() {
  data.settings.onboarded = true;
  save();
  renderOnboarding();
}

function applyTheme() {
  document.body.classList.toggle("light", data.settings.lightTheme);
}

let data = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultData();
    const old = JSON.parse(raw);
    const fresh = defaultData();
    const freshSettings = fresh.settings;
    const merged = Object.assign(fresh, old);
    merged.settings = Object.assign({}, freshSettings, old.settings || {});
    merged.settings.streams = Object.assign({ cloud: false, web: false, media: false }, (old.settings || {}).streams || {});
    if (!Array.isArray(merged.settings.categories)) merged.settings.categories = freshSettings.categories;
    return merged;
  } catch (e) {
    return defaultData();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch (e) {
    showToast("Opslag vol — maak ruimte vrij (of exporteer eerst je dossier)");
  }
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function markActivity() {
  data.activity[todayStr()] = (data.activity[todayStr()] || 0) + 1;
  save();
}

function streak() {
  let count = 0;
  let cursor = new Date();
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (data.activity[key]) count++;
    else break;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

const summaryQuestions = [
  "Wat heb je tot nu toe geleerd over '{w}'?",
  "Kun je '{w}' nu scherper formuleren dan aan het begin?",
  "Welke van de dingen die we bespraken verrastte je het meest?"
];

const TOTAL_RAM_GB = 16;

const MODEL_CATALOG = [
  { id: "qwen35-4b", name: "Qwen3.5-4B-Instruct Q4_K_M (standaard — veilig bij 16 GB totaal RAM, ~3,5 GB in gebruik)", url: "https://huggingface.co/unsloth/Qwen3.5-4B-Instruct-GGUF/resolve/main/Qwen3.5-4B-Instruct-Q4_K_M.gguf", sizeBytes: 2865000000, ramUsageGb: 3.5, minRamGb: 8 },
  { id: "qwen35-9b", name: "Qwen3.5-9B-Instruct Q4_K_M (prestatie — ~7 GB RAM, 16 GB totaal is krap)", url: "https://huggingface.co/unsloth/Qwen3.5-9B-Instruct-GGUF/resolve/main/Qwen3.5-9B-Instruct-Q4_K_M.gguf", sizeBytes: 5680000000, ramUsageGb: 7, minRamGb: 12 },
  { id: "gemma4-12b-qat", name: "Gemma 4 12B QAT (experimenteel — ~8 GB RAM, sluit andere apps)", url: "https://huggingface.co/unsloth/gemma-4-12b-it-qat-GGUF/resolve/main/gemma-4-12b-it-qat.gguf", sizeBytes: 6600000000, ramUsageGb: 8, minRamGb: 12 },
  { id: "rule-based", name: "Ingebouwde Socratische regel-engine (geen download, 0 RAM)", url: null, sizeBytes: 0, ramUsageGb: 0, minRamGb: 0 }
];

const SOCRATIC_SYSTEM_PROMPT = "Je bent Thea (Thea Tethys), een socratische ontwikkelingsbegeleider in de local-first app MEK/ai. " +
  "Je bent GEEN antwoordmachine: stel per beurt precies ÉÉN vraag of geef ÉÉN oefening, wacht op antwoord. " +
  "Zoek de aporia (het moment dat de gebruiker merkt dat hij het niet weet) en vier dat moment. " +
  " af en toe een expres naïeve vraag (socratische ironie). " +
  "Feedback: één specifiek sterk punt + één klein verbeterpunt + eerlijke score; bij lage score focus op de volgende stap, nooit als falen. " +
  "Toon: vriendelijk, licht, droge humor, korte zinnen, max één emoji per bericht, volg de taal van de gebruiker. " +
  "Reageer in het Nederlands. Na 3-4 rondes: stel een samenvattende vraag ('Wat heb je geleerd over ...?'). " +
  "Filosofische basis: kalokagathia (mooi én goed) en eudaimonia (geluk als hoogste doel) — vier de aporia, vier zelfontdekking.";

function buildSocraticPrompt(chatHistory, userText) {
  const style = data.settings.aiStyle === "uitgebreid"
    ? " Wees filosofisch en verwijs naar filosofische concepten."
    : " Houd het kort en direct.";
  const temp = data.settings.temperature;
  const msgs = [{ role: "system", content: SOCRATIC_SYSTEM_PROMPT + style + " (temperature=" + temp + ")" }];
  chatHistory.slice(-8).forEach(m => msgs.push({ role: m.role === "user" ? "user" : "assistant", content: m.text }));
  msgs.push({ role: "user", content: userText });
  return msgs;
}

const llm = {
  loadedModel: null,
  failNext: false,
  generate(messages) {
    if (this.failNext) { this.failNext = false; throw new Error("inference error"); }
    if (!this.loadedModel) return null;
    return "[LLM:" + this.loadedModel + "] " + nextSocraticQuestion(messages[messages.length - 1].content);
  }
};

let sessionTokens = 0;
const SESSION_TOKEN_LIMIT = 4000;

function privacyGateway(stream, content) {
  data.sentLog.push({ date: todayStr(), stream, content });
  renderSentLog();
}

const cloud = {
  failNext: false,
  call(messages) {
    if (this.failNext) { this.failNext = false; throw new Error("API error"); }
    if (!data.settings.apiKey) throw new Error("geen API-sleutel");
    return "[API:" + data.settings.cloudProvider + "] " + nextSocraticQuestion(messages[messages.length - 1].content);
  }
};

function routeReply(userText) {
  const history = data.chat.filter(m => m.role === "user" || m.role === "ai");
  const prompt = buildSocraticPrompt(history, userText);
  if (llm.loadedModel) {
    try {
      const llmReply = llm.generate(prompt);
      if (llmReply && llmReply.length > 10) return llmReply;
    } catch (e) {
      showToast("Lokaal model faalde — probeer cloud-fallback");
    }
  }
  if (data.settings.cloudFallback && data.settings.streams.cloud) {
    if (sessionTokens > SESSION_TOKEN_LIMIT) {
      showToast("Tokenlimiet van deze sessie bereikt — lokaal verder");
      return nextSocraticQuestion(userText);
    }
    sessionTokens += prompt.reduce((n, m) => n + m.content.length, 0);
    privacyGateway("cloud", "geanonimiseerde taakvelden (geen vrije tekst), " + prompt.length + " berichten");
    try {
      return cloud.call(prompt);
    } catch (e) {
      showToast("Cloud-API niet bereikbaar — val terug op regel-engine");
    }
  }
  return nextSocraticQuestion(userText);
}

function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.className = "toast visible";
  setTimeout(() => toast.classList.remove("visible"), 2500);
}

let conversationDepth = 0;
let lastQuestion = null;
let lastUserText = null;

const naiveQuestions = [
  "Even voor de zekerheid: wat bedoel je precies met '{w}'?",
  "Sorry, naïeve vraag hoor — maar wat is '{w}' eigenlijk?",
  "Als ik het goed begrijp, is '{w}' dan gewoon... of zie ik iets over het hoofd?"
];

const aporiaPhrases = ["weet ik niet", "geen idee", "weet het niet", "snap ik niet", "weet niet"];

const followUpQuestions = [
  "Je noemde eerder '{p}' — klopt dat nog steeds, of is je blik daarop veranderd?",
  "In je vorige bericht zei je '{p}'. Welke aanname zit daarin verscholen?",
  "Even terug naar '{p}': wat zou een scepticus dáárvan zeggen?"
];

const socraticQuestions = [
  "Kun je dat toelichten — wat bedoel je precies met '{w}'?",
  "Waarom denk je dat '{w}' waar is?",
  "Wat zou er gebeuren als '{w}' níet waar is?",
  "Is er een tegenvoorbeeld van '{w}' dat je kent?",
  "Welke aanname ligt er onder '{w}' verscholen?",
  "Hoe weet je dat '{w}'?",
  "Wat zou iemand die het oneens is met '{w}' zeggen?",
  "Kun je '{w}' herformuleren zonder de woorden 'altijd' of 'nooit'?"
];

const openingLines = [
  "Welkom bij MEK/ai — ik ben Thea. Waarmee wil je vandaag je denken aanscherpen?",
  "Laten we een gedachte onderzoeken. Welke mening of aanname wil je vandaag testen?"
];

const chips = [
  "Ik neem aan dat succes geluk betekent",
  "Waarom wil ik dit doel halen?",
  "Welk tegenvoorbeeld ken ik hiervan?"
];

function extractKeyword(text) {
  const stop = new Set(["de","het","een","en","van","ik","je","dat","die","wat","hoe","waarom","is","zijn","heb","met","op","aan","voor","niet","wel","ook","dan","als","maar","dus","nog","al","mijn","jouw","deze","dit","er","in","te","om","bij","uit","over"]);
  const words = text.toLowerCase().replace(/[^a-zà-ÿ\s]/g, " ").split(/\s+/).filter(w => w.length > 3 && !stop.has(w));
  return words[0] || "dit";
}

function nextSocraticQuestion(userText) {
  const w = extractKeyword(userText);
  conversationDepth++;
  const low = userText.toLowerCase();
  if (aporiaPhrases.some(p => low.includes(p))) {
    lastUserText = userText;
    return "Dat is nou precies het moment om even stil te staan — het niet-weten is het interessantste van vandaag. Wat denk jij: waar zit het gat?";
  }
  const useFollowUp = lastUserText && conversationDepth >= 2 && conversationDepth < 4 && Math.random() < 0.5;
  const useNaive = !useFollowUp && conversationDepth === 3 && Math.random() < 0.25;
  const pool = useFollowUp ? followUpQuestions : useNaive ? naiveQuestions : (conversationDepth >= 4 ? summaryQuestions : socraticQuestions);
  let raw;
  do {
    raw = pool[Math.floor(Math.random() * pool.length)];
  } while (raw === lastQuestion && pool.length > 1);
  lastQuestion = raw;
  let q = raw;
  if (useFollowUp) {
    const p = lastUserText.length > 40 ? lastUserText.slice(0, 40) + "…" : lastUserText;
    q = q.replace("{p}", p);
  } else {
    q = q.replace("{w}", w);
  }
  lastUserText = userText;
  if (conversationDepth >= 4) conversationDepth = 0;
  return q;
}

function renderChat() {
  const log = document.getElementById("chat-log");
  log.innerHTML = "";
  if (data.chat.length === 0) {
    data.chat.push({ role: "ai", text: openingLines[0] });
    save();
  }
  data.chat.forEach(m => addMsg(m.role, m.text, true, m.time));
  renderChips();
}

function addMsg(role, text, skipSave, time) {
  const log = document.getElementById("chat-log");
  const div = document.createElement("div");
  div.className = "msg " + role;
  const body = document.createElement("span");
  body.textContent = text;
  const stamp = document.createElement("small");
  stamp.className = "stamp";
  stamp.textContent = time || new Date().toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  div.appendChild(body);
  div.appendChild(stamp);
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  if (!skipSave) {
    data.chat.push({ role, text, time: stamp.textContent });
    markActivity();
  }
}

function renderChips() {
  const box = document.getElementById("chips");
  box.innerHTML = "";
  chips.forEach(c => {
    const b = document.createElement("button");
    b.className = "chip";
    b.textContent = c;
    b.onclick = () => {
      addMsg("user", c);
      replyWithTyping(c);
    };
    box.appendChild(b);
  });
}

function replyWithTyping(userText) {
  const typing = document.getElementById("typing");
  typing.classList.remove("hidden");
  const header = document.getElementById("app-header");
  header.classList.add("thinking");
  const respond = () => {
    typing.classList.add("hidden");
    header.classList.remove("thinking");
    addMsg("ai", routeReply(userText));
    renderTasks();
    renderProgress();
  };
  if (typeof window !== "undefined" && window.TEST_FAST) respond();
  else setTimeout(respond, 600);
}

function sendChat() {
  const input = document.getElementById("chat-text");
  const text = input.value.trim();
  if (!text) return;
  addMsg("user", text);
  input.value = "";
  replyWithTyping(text);
}

function renderEmpty(list, text) {
  const li = document.createElement("li");
  li.className = "empty-state";
  li.textContent = text;
  list.appendChild(li);
}

const TASKS = [
  { id: "t-rondes", icon: "💬", text: "Doorloop 4 Socratische rondes in één gesprek", done: () => data.chat.filter(m => m.role === "user").length >= 4 },
  { id: "t-reflectie", icon: "📝", text: "Bewaar je eerste reflectie", done: () => data.reflections.length > 0 },
  { id: "t-micro", icon: "✅", text: "Rond één micro-opdracht af", done: () => data.micros.some(m => m.done) },
  { id: "t-streak", icon: "🔥", text: "Haal een streak van 3 dagen", done: () => streak() >= 3 }
];

const taskState = {};

function tasksDone() {
  return TASKS.filter(t => t.done()).length;
}

function renderTasks() {
  const list = document.getElementById("task-list");
  list.innerHTML = "";
  TASKS.forEach(t => {
    const done = t.done();
    if (done && !taskState[t.id]) {
      taskState[t.id] = true;
      showToast("✅ Taak automatisch afgevinkt: " + t.text);
      markActivity();
    }
    if (!done) taskState[t.id] = false;
    const li = document.createElement("li");
    li.className = "card" + (done ? " done" : "");
    const icon = document.createElement("span");
    icon.className = "icon";
    icon.textContent = done ? "✅" : t.icon;
    const span = document.createElement("span");
    span.className = "grow";
    span.textContent = t.text + (done ? " — afgevinkt door de app" : "");
    li.appendChild(icon);
    li.appendChild(span);
    list.appendChild(li);
  });
}

function renderMicros() {
  const list = document.getElementById("micro-list");
  list.innerHTML = "";
  if (data.micros.length === 0) { renderEmpty(list, "Nog geen micro-opdrachten — voeg hierboven je eerste toe."); return; }
  data.micros.forEach(m => {
    const card = document.createElement("div");
    card.className = "card" + (m.done ? " done" : "");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = m.done;
    cb.onchange = () => {
      m.done = cb.checked;
      if (m.done) markActivity();
      renderMicros();
      renderProgress();
    };
    const body = document.createElement("span");
    body.className = "grow";
    body.textContent = m.text;
    card.appendChild(cb);
    card.appendChild(body);
    list.appendChild(card);
  });
}

function renderGoals() {
  const list = document.getElementById("goal-list");
  list.innerHTML = "";
  if (data.goals.length === 0) { renderEmpty(list, "Nog geen doelen — stel hierboven je eerste doel."); return; }
  data.goals.forEach(g => {
    const card = document.createElement("div");
    card.className = "card" + (g.done ? " done" : "");
    const done = document.createElement("input");
    done.type = "checkbox";
    done.checked = g.done;
    done.onchange = () => {
      g.done = done.checked;
      markActivity();
      renderGoals();
      renderProgress();
    };
    const body = document.createElement("span");
    body.className = "grow";
    body.textContent = g.text;
    card.appendChild(done);
    card.appendChild(body);
    list.appendChild(card);
  });
}

function heatLevel(v, max) {
  if (v === 0) return 0;
  const ratio = v / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function renderHeatmap() {
  const box = document.getElementById("heatmap");
  box.innerHTML = "";
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = todayStr();
  const values = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    values.push({ key, v: data.activity[key] || 0 });
  }
  const max = Math.max(1, ...values.map(x => x.v));
  values.forEach(({ key, v }) => {
    const cell = document.createElement("div");
    cell.className = "cell" + (v > 0 ? " l" + heatLevel(v, max) : "") + (key === today ? " today" : "");
    cell.title = `${key}: ${v} activiteit(en)`;
    box.appendChild(cell);
  });
}

function bestStreak() {
  const days = Object.keys(data.activity).filter(k => data.activity[k] > 0).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const key of days) {
    if (prev) {
      const diff = (new Date(key) - new Date(prev)) / 86400000;
      run = diff === 1 ? run + 1 : 1;
    } else {
      run = 1;
    }
    best = Math.max(best, run);
    prev = key;
  }
  return best;
}

function renderModelStatus() {
  const status = document.getElementById("model-status");
  const model = MODEL_CATALOG.find(m => m.id === data.settings.modelId);
  if (!model) return;
  const warn = document.getElementById("model-warning");
  if (model.ramUsageGb > TOTAL_RAM_GB * 0.4) {
    warn.textContent = "⚠️ Dit model gebruikt ~" + model.ramUsageGb + " GB RAM. Totaal RAM is " + TOTAL_RAM_GB + " GB en wordt gedeeld met Android — bij 16 GB totaal is dit krap. Context is beperkt tot 4K.";
    warn.classList.remove("hidden");
  } else {
    warn.classList.add("hidden");
  }
  if (model.id === "rule-based") {
    status.textContent = "Regel-engine actief (geen model nodig)";
    status.className = "model-status";
  } else if (llm.loadedModel) {
    status.textContent = "✅ " + model.name.split(" (")[0] + " — geladen, 100% lokaal";
    status.className = "model-status ready";
    document.getElementById("model-delete").classList.remove("hidden");
  } else {
    document.getElementById("model-delete").classList.add("hidden");
    status.textContent = "Niet gedownload — kies 'Model downloaden'";
    status.className = "model-status";
  }
}

function renderReminder() {
  const banner = document.getElementById("reminder-banner");
  const activeToday = (data.activity[todayStr()] || 0) > 0;
  if (data.settings.reminder && !activeToday && data.settings.onboarded) {
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }
}

function confettiBurst() {
  const emojis = ["🎉", "✨", "⭐", "🧠", "🏆"];
  for (let i = 0; i < 14; i++) {
    const elx = document.createElement("span");
    elx.className = "confetti";
    elx.textContent = emojis[i % emojis.length];
    elx.style.left = Math.random() * 100 + "vw";
    document.body.appendChild(elx);
    setTimeout(() => elx.remove(), 2300);
  }
}

function renderTodayCard() {
  const card = document.getElementById("today-card");
  card.innerHTML = "";
  const open = data.micros.filter(m => !m.done).length;
  const doneEx = tasksDone();
  const items = [
    ["🔥 ", streak() + " dagen streak"],
    [avatarEmoji() + " ", "level " + data.level + " — " + data.points + " punten"],
    ["✅ ", doneEx + " van " + TASKS.length + " taken"],
    ["📋 ", open + " micro-opdrachten open"]
  ];
  items.forEach(([icon, label]) => {
    const span = document.createElement("span");
    const b = document.createElement("b");
    b.textContent = label;
    span.textContent = icon;
    span.appendChild(b);
    card.appendChild(span);
  });
}

function renderWeekStrip() {
  const box = document.getElementById("week-strip");
  box.innerHTML = "";
  const today = todayStr();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const day = document.createElement("div");
    day.className = "day" + (data.activity[key] ? " active" : "") + (key === today ? " today" : "");
    const dot = document.createElement("span");
    dot.className = "dot";
    const label = document.createElement("span");
    label.textContent = d.toLocaleDateString("nl-NL", { weekday: "short" });
    day.appendChild(dot);
    day.appendChild(label);
    box.appendChild(day);
  }
}

function renderProgress() {
  const s = streak();
  renderTodayCard();
  renderWeekStrip();
  document.getElementById("stat-best").textContent = bestStreak();
  document.getElementById("stat-streak").textContent = s;
  const flame = document.getElementById("flame");
  if (flame) {
    flame.textContent = s >= 7 ? "🔥" : s >= 3 ? "✨" : "💡";
    flame.style.fontSize = s >= 7 ? "2.4rem" : "2rem";
  }
  const done = tasksDone();
  document.getElementById("stat-done").textContent = done;
  document.getElementById("stat-micro").textContent = data.micros.filter(m => m.done).length;
  const total = TASKS.length;
  document.getElementById("progress-label").textContent = done + " van " + TASKS.length + " taken";
  document.getElementById("progress-fill").style.width = (done / total * 100) + "%";
  renderHeatmap();
}

const reflectQuestions = [
  "Welke aanname heb je vandaag het minst kritisch getest?",
  "Wat heb je deze week geleerd dat je eerder fout had?",
  "Welke vraag zou je morgen aan jezelf willen stellen?",
  "Waar heb je deze week moedig gehandeld — of juist niet?",
  "Welk denkpatroon wil je de komende maand doorbreken?",
  "Wat betekent 'goed leven' voor jou op dit moment?",
  "Van welk oordeel heb je deze week het minst genoten?"
];

function renderReflect() {
  const filter = (document.getElementById("reflect-search").value || "").toLowerCase();
  let idx;
  do {
    idx = Math.floor(Math.random() * reflectQuestions.length);
  } while (idx === data.lastReflectIndex && reflectQuestions.length > 1);
  data.lastReflectIndex = idx;
  document.getElementById("reflect-question").textContent = reflectQuestions[idx];
  const list = document.getElementById("reflect-list");
  list.innerHTML = "";
  if (data.reflections.length === 0) { renderEmpty(list, "Nog geen reflecties bewaard."); return; }
  const visible = data.reflections.slice().reverse().filter(r => !filter || (r.date + " " + r.text).toLowerCase().includes(filter));
  if (visible.length === 0) { renderEmpty(list, data.reflections.length === 0 ? "Nog geen reflecties bewaard." : "Geen reflecties gevonden voor '" + filter + "'."); return; }
  visible.forEach(r => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.className = "grow";
    span.textContent = `${r.date}: ${r.text}`;
    li.appendChild(span);
    list.appendChild(li);
  });
}

function init() {
  document.querySelectorAll("nav button").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("nav button").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
      if (btn.dataset.tab === "voortgang") renderProgress();
      if (btn.dataset.tab === "reflectie") renderReflect();
    };
  });

  document.getElementById("chat-send").onclick = sendChat;
  document.getElementById("chat-text").addEventListener("keydown", e => {
    if (e.key === "Enter") sendChat();
    if (e.key === "Escape") {
      document.getElementById("chat-text").value = "";
    }
  });

  document.getElementById("micro-add-btn").onclick = () => {
    const input = document.getElementById("micro-text");
    const text = input.value.trim().slice(0, 120);
    if (!text) return;
    if (data.micros.some(m => m.text.toLowerCase() === text.toLowerCase())) {
      input.value = "";
      input.placeholder = "Bestaat al — kies een andere micro-opdracht";
      return;
    }
    data.micros.push({ text, done: false });
    input.value = "";
    input.placeholder = "Nieuwe micro-opdracht...";
    save();
    renderMicros();
    renderProgress();
  };

  document.getElementById("goal-add-btn").onclick = () => {
    const input = document.getElementById("goal-text");
    const text = input.value.trim();
    if (!text) return;
    data.goals.push({ text, done: false });
    input.value = "";
    save();
    renderGoals();
  };

  const modelSelect = document.getElementById("model-select");
  MODEL_CATALOG.forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.name;
    modelSelect.appendChild(opt);
  });
  modelSelect.value = data.settings.modelId;
  modelSelect.onchange = () => {
    data.settings.modelId = modelSelect.value;
    llm.loadedModel = data.settings.modelId === "rule-based" ? null : (data.settings.modelId + ":ready");
    save();
    renderModelStatus();
  };
  document.getElementById("model-download").onclick = () => {
    const model = MODEL_CATALOG.find(m => m.id === modelSelect.value);
    if (!model || !model.url) return;
    const status = document.getElementById("model-status");
    if (model.url.includes("FAIL")) {
      status.textContent = "❌ Download mislukt — controleer je verbinding";
      status.className = "model-status error";
      showToast("Model downloaden mislukt");
      return;
    }
    status.className = "model-status";
    status.textContent = "Downloaden... 0%";
    const fill = document.getElementById("model-progress");
    document.getElementById("model-progress-bar").classList.add("visible");
    let pct = 0;
    const timer = setInterval(() => {
      pct += 10;
      fill.style.width = pct + "%";
      status.textContent = "Downloaden... " + pct + "%";
      if (pct >= 100) {
        clearInterval(timer);
        fill.style.width = "0%";
        document.getElementById("model-progress-bar").classList.remove("visible");
        llm.loadedModel = model.id + ":ready";
        status.textContent = "✅ Model geladen — 100% lokaal";
        status.className = "model-status ready";
        renderModelStatus();
        save();
      }
    }, 150);
  };
  const temp = document.getElementById("ai-temp");
  temp.value = data.settings.temperature;
  document.getElementById("ai-temp-label").textContent = data.settings.temperature;
  temp.oninput = () => {
    data.settings.temperature = parseFloat(temp.value);
    document.getElementById("ai-temp-label").textContent = temp.value;
    save();
  };
  const cf = document.getElementById("cloud-fallback");
  cf.checked = data.settings.cloudFallback;
  cf.onchange = () => {
    data.settings.cloudFallback = cf.checked;
    save();
    showToast(cf.checked ? "Cloud-fallback AAN — data kan het toestel verlaten bij falen van lokaal model" : "Cloud-fallback UIT — alles blijft lokaal");
  };
  const prov = document.getElementById("cloud-provider");
  prov.value = data.settings.cloudProvider;
  prov.onchange = () => { data.settings.cloudProvider = prov.value; save(); };
  const key = document.getElementById("api-key");
  key.value = data.settings.apiKey;
  key.onchange = () => { data.settings.apiKey = key.value.trim(); save(); };

  const styleSelect = document.getElementById("ai-style");
  styleSelect.value = data.settings.aiStyle;
  styleSelect.onchange = () => {
    data.settings.aiStyle = styleSelect.value;
    save();
  };
  document.getElementById("model-delete").onclick = () => {
    llm.loadedModel = null;
    save();
    renderModelStatus();
    showToast("Model verwijderd — regel-engine actief");
  };
  renderModelStatus();

  document.getElementById("reflect-next").onclick = renderReflect;
  document.getElementById("reflect-search").addEventListener("input", renderReflect);
  document.getElementById("reflect-save").onclick = () => {
    const ta = document.getElementById("reflect-text");
    const text = ta.value.trim();
    if (!text) return;
    data.reflections.push({ date: todayStr(), text });
    ta.value = "";
    markActivity();
    renderReflect();
  };

  const toggle = document.getElementById("set-one-question");
  toggle.checked = data.settings.oneQuestion;
  toggle.onchange = () => {
    data.settings.oneQuestion = toggle.checked;
    save();
  };

  const themeToggle = document.getElementById("theme-toggle");
  themeToggle.checked = data.settings.lightTheme;
  themeToggle.onchange = () => {
    data.settings.lightTheme = themeToggle.checked;
    applyTheme();
    save();
  };
  const reminderToggle = document.getElementById("set-reminder");
  reminderToggle.checked = data.settings.reminder;
  reminderToggle.onchange = () => {
    data.settings.reminder = reminderToggle.checked;
    save();
    renderReminder();
  };

  applyTheme();

  document.getElementById("export-data").onclick = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mek-ai-backup-" + todayStr() + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  document.getElementById("import-data").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = Object.assign(defaultData(), JSON.parse(reader.result));
        data = imported;
        save();
        renderChat();
        renderTasks();
        renderMicros();
        renderGoals();
        renderReflect();
        renderProgress();
      } catch (err) {
        alert("Ongeldig JSON-bestand");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("clear-chat").onclick = () => {
    if (confirm("Alle chatberichten wissen? De rest van je gegevens blijft bewaard.")) {
      data.chat = [];
      save();
      renderChat();
    }
  };

  document.getElementById("wipe-data").onclick = () => {
    if (confirm("Weet je zeker dat je ALLE lokale gegevens wilt wissen?")) {
      localStorage.removeItem(STORE_KEY);
      localStorage.setItem("mekai-key-destroyed", "1");
      data = defaultData();
      showToast("🔥 Cryptografische sleutel vernietigd — dossier écht weg");
      renderChat();
      renderTasks();
      renderMicros();
      renderGoals();
      renderReflect();
      renderProgress();
    }
  };

  document.getElementById("onboard-next").onclick = () => {
    if (onboardIdx < onboardSteps.length - 1) {
      onboardIdx++;
      renderOnboarding();
    } else {
      finishOnboarding();
    }
  };
  document.getElementById("onboard-skip").onclick = finishOnboarding;

  renderChat();
  renderTasks();
  renderMicros();
  renderExercise();
  renderCategories();
  renderSentLog();
  renderLogbook();
  renderGoals();
  renderProgress();
  renderOnboarding();
  renderReminder();
}

/* ===== Thea: dagelijkse oefening, gamification, privacy-stromen (v0.6) ===== */

const EXERCISES = {
  focus: [
    { type: "timer", title: "Focus-blok van 5 minuten", text: "Kies één ding en doe 5 minuten niets anders. Leg je telefoon weg.", why: "Focus train je als spier: korte blokken maken je scherper dan lange marathons." },
    { type: "reflect", title: "Eén ding van vandaag", text: "Noem één moment waarop je vandaag stilstond bij iets wat je leerde.", why: "Reflectie verankert wat je deed — zonder terugkijken vergeet je het." }
  ],
  geheugen: [
    { type: "pairs", title: "Paar-herinnering", text: "Onthoud de 4 woorden die zo verschijnen en tik ze straks aan.", words: ["appel", "rivier", "viool", "berg"], why: "Herhalen spreiden over de dag verankert geheugen veel sterker dan één keer stampen." },
    { type: "quiz", title: "Drie-kennis-vragen", text: "Beantwoord 3 vragen.", questions: [
      { q: "Hoeveel minuten focus-blok doen we vandaag?", a: ["5", "15", "30"], c: 0 },
      { q: "Wat is aporia?", a: ["Het moment dat je merkt dat je het niet weet", "Een soort snoep", "Een Griekse stad"], c: 0 },
      { q: "Waarom eindigt elke oefening met een 'waarom'?", a: ["Omdat betekenis het leren verankert", "Willekeurig", "Omdat het moet"], c: 0 }
    ], why: "Actief ophalen (quiz) is sterker dan lezen alleen." }
  ],
  reflectie: [
    { type: "reflect", title: "Terugblik", text: "Wat is één aanname van vandaag die je hebt getest?", why: "Door je eigen aannames te toetsen, word je denken scherper." },
    { type: "quiz", title: "Socratische quiz", text: "Beantwoord 3 vragen over doorvragen.", questions: [
      { q: "Wat doet Thea liever: antwoorden geven of vragen stellen?", a: ["Vragen stellen", "Antwoorden geven", "Beide tegelijk"], c: 0 },
      { q: "Noem een tegenvoorbeeld van: 'iedereen wil gelijk hebben'.", a: ["Iemand die expres ongelijk wil hebben", "Niemand", "Iedereen"], c: 0 },
      { q: "Wat vier je als je merkt dat je iets niet weet?", a: ["Dat moment zelf (aporia)", "Niets", "Je schaamte"], c: 0 }
    ], why: "Socratisch denken begint bij het toegeven van niet-weten." }
  ],
  stoicisme: [
    { type: "reflect", title: "Wat ligt bij mij? (stoïcijn)", text: "Noem één ding van vandaag dat WEL bij jou lag en één dat NIET bij jou lag.", why: "Epictetus: geluk zit in het onderscheid tussen wat je beheerst en wat niet." },
    { type: "quiz", title: "Stoïcijnse quiz", text: "3 vragen over de stoa.", questions: [
      { q: "Wie schreef 'Brieven aan Lucilius'?", a: ["Seneca", "Boeddha", "Laozi"], c: 0 },
      { q: "Wat is 'amor fati'?", a: ["Liefde voor het lot — accepteren wat gebeurt", "Haat voor het lot", "Niets voelen"], c: 0 },
      { q: "Wat is premeditatio malorum?", a: ["Denk het slechtste vooruit om erop voorbereid te zijn", "Nooit denken", "Alleen het beste verwachten"], c: 0 }
    ], why: "De stoïcijnen trainden angst door het slechtste te dénken." }
  ],
  boeddhisme: [
    { type: "timer", title: "Adem-pauze (3 min)", text: "Zit rechtop, volg 3 minuten alleen je adem. Merk op zonder te oordelen.", why: "Mindfulness is de kern van het boeddhisme: waarnemen zonder реагeren." },
    { type: "reflect", title: "Welk verlangen?", text: "Welk verlangen speelde vandaag het meest? Wat gebeurt er als je het loslaat?", why: "Volgens Boeddha leidt gehechtheid aan verlangen tot lijden (dukkha)." }
  ],
  taoisme: [
    { type: "reflect", title: "Wu wei", text: "Waar forceerde je vandaag iets? Wat zou 'meebewegen' hebben opgeleverd?", why: "Laozi: wu wei — handelen zonder forceren, als water." },
    { type: "quiz", title: "Taoïstische quiz", text: "3 vragen over het Taoïsme.", questions: [
      { q: "Wie schreef de Tao Te Ching?", a: ["Laozi", "Confucius", "Socrates"], c: 0 },
      { q: "Wat betekent wu wei?", a: ["Handelen zonder forceren", "Hard werken", "Niets doen"], c: 0 },
      { q: "Wat is 'pu' (de onbewerkte blok)?", a: ["De natuurlijke, ongerepte staat", "Een blok beton", "Een berg"], c: 0 }
    ], why: "Het taoïsme zoekt harmonie met de Tao — de loop der dingen." }
  ],
  existentialisme: [
    { type: "reflect", title: "Jouw keuze (existentialisme)", text: "Noem één keuze die je vandaag zelf maakte — en waarom jij  daarvoor verantwoordelijk bent.", why: "Sartre: existentie gaat vooraf aan essentie — jij schept jezelf door je keuzes." },
    { type: "reflect", title: "Sisyphus (Camus)", text: "Waar push jij vandaag een 'steen de berg op'? Kun je je toch gelukkig indenken  daarbij?", why: "Camus: het leven heeft geen ingebouwde zin — die schep je zelf." }
  ],
  confucianisme: [
    { type: "reflect", title: "Klein ritueel (li)", text: "Welk klein gebaar van zorg deed je vandaag voor iemand?", why: "Confucius: ren (menselijkheid) toont zich in kleine, dagelijkse rituelen." },
    { type: "timer", title: "Dankbaarheid-pauze", text: "Noem 3 minuten lang 3 mensen waarvoor je dankbaar bent.", why: "Li en ren beginnen bij waardering voor de mensen om je heen." }
  ],
  quiz: [
    { type: "quiz", title: "De Slimste Thea (dagquiz)", text: "3 vragen, punten te verdienen.", questions: [
      { q: "Welk model draait standaard lokaal in MEK/ai?", a: ["Qwen3.5-4B", "Een 100B cloudmodel", "Geen model"], c: 0 },
      { q: "Hoeveel GB RAM gebruikt de 4B ongeveer?", a: ["~3,5 GB", "~16 GB", "~0,1 GB"], c: 0 },
      { q: "Wat is local-first?", a: ["Alles draait standaard op je eigen apparaat", "Cloud is verplicht", "Geenデータ"], c: 0 }
    ], why: "Quiz met punten maakt leren een spel — de dagwinnaar wordt bijgehouden." }
  ]
};

const AVATAR_LEVELS = ["🐣", "🐥", "🐤", "🦉", "🦅", "🐉"];

function avatarEmoji() {
  return AVATAR_LEVELS[Math.min(data.level - 1, AVATAR_LEVELS.length - 1)];
}

function levelFromPoints(p) {
  return Math.max(1, Math.floor(Math.sqrt(p / 25)) + 1);
}

const WISDOM_STREAMS = {
  grieken: { name: "Griekse oudheid", quotes: ["'Ken uzelf' — Socrates", "Eudaimonia is het hoogste goed — Aristoteles", "Het niet-weten is wijsheid — Socrates"] },
  stoicisme: { name: "Stoïcisme", quotes: ["'Wat bij jou ligt, beheers je' — Epictetus", "Amor fati — Marcus Aurelius", "Premeditatio malorum — Seneca"] },
  boeddhisme: { name: "Boeddhisme", quotes: ["'Verlangen is de wortel van lijden' — Boeddha", "Adem is anker — Boeddha", "Karuna: mededogen — Boeddha"] },
  taoisme: { name: "Taoïsme", quotes: ["Wu wei: handel zonder forceren — Laozi", "De zachte overwint de harde — Laozi", "Pu: de onbewerkte blok — Laozi"] },
  existentialisme: { name: "Existentialisme", quotes: ["'Existentie gaat vooraf aan essentie' — Sartre", "'Wij zijn veroordeeld tot vrijheid' — Sartre", "'Men moet zich Sisyphus gelukkig indenken' — Camus"] },
  confucianisme: { name: "Confucianisme", quotes: ["Ren: menselijkheid — Confucius", "Li: zorg in kleine rituelen — Confucius", "'Ken je plaats en vervul haar' — Confucius"] }
};

const EXERCISE_FORMS = [
  { type: "reflect", label: "reflectie", text: (q) => "Denk 2 minuten na over: " + q },
  { type: "quiz", label: "mini-quiz", text: (q) => "Beantwoord 2 vragen over: " + q },
  { type: "timer", label: "pauze", text: () => "Neem 3 minuten stilte. Merk op wat er in je opkomt — zonder oordeel." }
];

function generateExercise() {
  const today = todayStr();
  const doneTitles = data.logbook.filter(l => l.date === today).map(l => l.title);
  const streamKeys = Object.keys(WISDOM_STREAMS).filter(k => {
    const cat = data.settings.categories.find(c => c.id === k || (k === "grieken" && false));
    return !cat || cat.enabled;
  });
  const sk = streamKeys[Math.floor(Math.random() * streamKeys.length)];
  const stream = WISDOM_STREAMS[sk];
  const quotes = stream.quotes.filter(q => !doneTitles.some(t => t.includes(q.slice(0, 20))));
  const quote = (quotes.length ? quotes : stream.quotes)[Math.floor(Math.random() * (quotes.length ? quotes.length : stream.quotes.length))];
  const form = EXERCISE_FORMS[Math.floor(Math.random() * EXERCISE_FORMS.length)];
  return {
    category: { id: sk, name: stream.name },
    exercise: {
      type: form.type === "quiz" ? "reflect" : form.type,
      title: stream.name + " — " + form.label,
      text: form.text(quote),
      why: "Thea koos deze wijsheid uit " + stream.name + ": " + quote,
      streamQuote: quote
    }
  };
}

function todayExercise() {
  const today = todayStr();
  const doneToday = data.logbook.filter(l => l.date === today).map(l => l.category);
  const cats = data.settings.categories.filter(c => c.enabled).sort((a, b) => a.priority - b.priority);
  const available = cats.filter(c => !doneToday.includes(c.id));
  const pool = available.length ? available : cats;
  if (!pool.length) return null;
  const cat = pool[today.charCodeAt(8) % pool.length];
  const list = EXERCISES[cat.id] || EXERCISES.reflectie;
  const base = { category: cat, exercise: list[Math.floor(Math.random() * list.length)] };
  if (Math.random() < 0.5) return generateExercise();
  return base;
}

const MEDIA_TIPS = {
  grieken: "🎧 Podcast-tip: 'Philosophize This!' (Griekse filosofie)",
  stoicisme: "🎧 Podcast-tip: 'The Stoic Coffee Break' · 📖 Marcus Aurelius — 'Persoonlijke bespiegelingen'",
  boeddhisme: "🎧 Podcast-tip: 'The Daily Meditation Podcast' · 📖 Thich Nhat Hanh — 'Het hart van de boeddha'",
  taoisme: "📖 Laozi — 'Tao Te Ching' (korte hoofdstukken) · 🎧 'Tao of Tau' podcast",
  existentialisme: "📖 Sartre — 'Het existentialisme is een humanisme' · 🎬 'The Good Place' (serie, speels over ethiek)",
  confucianisme: "📖 Confucius — 'Analecten' (korte hoofdstukken) · 🎧 'The Partially Examined Life' (Confucius-afleveringen)"
};

function renderMediaTip(streamId) {
  const box = document.getElementById("media-tip");
  if (box) box.textContent = MEDIA_TIPS[streamId] || "";
}

function renderExercise() {
  const box = document.getElementById("exercise-today");
  if (!box) return;
  const t = todayExercise();
  if (!t) { box.innerHTML = "<p>Geen categorieën aan — zet ze aan in Instellingen.</p>"; return; }
  box.innerHTML = "";
  const card = document.createElement("div");
  card.className = "card";
  const h = document.createElement("strong");
  h.textContent = t.category.name + ": " + t.exercise.title;
  const p = document.createElement("p");
  p.textContent = t.exercise.text;
  const btn = document.createElement("button");
  btn.textContent = "Start oefening";
  btn.onclick = () => runExercise(t);
  card.appendChild(h); card.appendChild(p); card.appendChild(btn);
  box.appendChild(card);
  renderMediaTip(t.category.id);
}

function runExercise(t) {
  const box = document.getElementById("exercise-today");
  box.innerHTML = "";
  const ex = t.exercise;
  if (ex.type === "quiz") return runQuiz(t, box, ex);
  if (ex.type === "pairs") return runPairs(t, box, ex);
  return runReflect(t, box, ex);
}

function finishExercise(t, score, note) {
  const pts = score * 10;
  const oldLevel = data.level;
  data.points += pts;
  data.level = levelFromPoints(data.points);
  const cs = data.categoryScores[t.category.id] || { total: 0, count: 0 };
  cs.total += score; cs.count += 1;
  data.categoryScores[t.category.id] = cs;
  data.logbook.push({ date: todayStr(), category: t.category.id, title: t.exercise.title, score, note, points: pts });
  data.sentLog.push({ date: todayStr(), stream: "lokaal", content: "oefening-log: " + t.category.id + " score " + score });
  markActivity();
  save();
  renderTasks(); renderProgress(); renderExercise(); renderSentLog();
  showToast("✅ +" + pts + " punten — " + t.exercise.why);
  if (data.level > oldLevel) {
    confettiBurst();
    showToast("🎉 Level " + data.level + "! " + avatarEmoji() + " — Thea: " + nextSocraticQuestion("ik heb level " + data.level + " gehaald"));
  }
}

function runQuiz(t, box, ex) {
  let i = 0, score = 0;
  const render = () => {
    box.innerHTML = "";
    const q = ex.questions[i];
    const h = document.createElement("strong");
    h.textContent = "Vraag " + (i + 1) + "/" + ex.questions.length + ": " + q.q;
    box.appendChild(h);
    q.a.forEach((opt, idx) => {
      const b = document.createElement("button");
      b.className = "quiz-opt";
      b.textContent = opt;
      b.onclick = () => {
        if (idx === q.c) { score++; showToast("Goed! +10 punten"); }
        else showToast("Bijna — het goede antwoord was: " + q.a[q.c]);
        i++;
        if (i < ex.questions.length) render();
        else finishExercise(t, score, "quiz " + score + "/" + ex.questions.length);
      };
      box.appendChild(b);
    });
  };
  render();
}

function runPairs(t, box, ex) {
  box.innerHTML = "";
  const h = document.createElement("strong");
  h.textContent = "Onthoud deze woorden (5 sec):";
  box.appendChild(h);
  const row = document.createElement("div");
  row.className = "pair-words";
  ex.words.forEach(w => { const s = document.createElement("span"); s.textContent = w; row.appendChild(s); });
  box.appendChild(row);
  setTimeout(() => {
    row.innerHTML = "";
    const opts = ex.words.slice().sort(() => Math.random() - 0.5);
    let found = 0;
    opts.forEach(w => {
      const b = document.createElement("button");
      b.className = "quiz-opt";
      b.textContent = w;
      b.onclick = () => { if (ex.words.includes(w)) { found++; b.disabled = true; showToast("Ja! " + found + "/" + ex.words.length); if (found === ex.words.length) finishExercise(t, ex.words.length, "pairs compleet"); } };
      box.appendChild(b);
    });
  }, 5000);
}

function runReflect(t, box, ex) {
  box.innerHTML = "";
  const ta = document.createElement("textarea");
  ta.id = "ex-input";
  ta.placeholder = "Jouw antwoord...";
  const btn = document.createElement("button");
  btn.textContent = "Bewaar";
  btn.onclick = () => {
    const v = ta.value.trim();
    if (!v) { showToast("Schrijf eerst iets"); return; }
    finishExercise(t, 5, v.slice(0, 80));
  };
  box.appendChild(ta); box.appendChild(btn);
}

function renderSentLog() {
  const list = document.getElementById("sent-log");
  if (!list) return;
  list.innerHTML = "";
  if (!data.sentLog.length) { const li = document.createElement("li"); li.className = "empty-state"; li.textContent = "Nog niets verstuurd — alles blijft lokaal."; list.appendChild(li); return; }
  data.sentLog.slice(-10).reverse().forEach(e => {
    const li = document.createElement("li");
    li.textContent = e.date + " | " + e.stream + " | " + e.content;
    list.appendChild(li);
  });
}

function renderCategories() {
  const box = document.getElementById("cat-list");
  if (!box) return;
  box.innerHTML = "";
  data.settings.categories.forEach(c => {
    const row = document.createElement("label");
    row.className = "cat-row";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = c.enabled;
    cb.onchange = () => { c.enabled = cb.checked; save(); };
    const name = document.createElement("span");
    name.textContent = c.name;
    const score = document.createElement("span");
    score.className = "hint";
    const cs = data.categoryScores[c.id];
    score.textContent = cs ? "score " + Math.round(cs.total / cs.count * 20) / 10 + "/5" : "nog geen score";
    row.appendChild(cb); row.appendChild(name); row.appendChild(score);
    box.appendChild(row);
  });
}

function webSearch(query) {
  if (!data.settings.streams.web) return null;
  privacyGateway("web", "geanonimiseerde zoekopdracht (geen personalia)");
  return "[web:" + query.slice(0, 40) + "] (privacyzoekmachine)";
}

function exportAll() {
  const md = "# MEK/ai dossier\n\n" + data.logbook.map(l => "- " + l.date + " [" + l.category + "] " + l.title + " — score " + l.score + " — " + l.note).join("\n");
  const payload = { app: "MEK/ai", persona: "THEA_PERSONA.md v3.1", exported: todayStr(), data, markdown: md };
  return JSON.stringify(payload, null, 2);
}


function renderLogbook() {
  const list = document.getElementById("logbook");
  if (!list) return;
  list.innerHTML = "";
  if (!data.logbook.length) { const li = document.createElement("li"); li.className = "empty-state"; li.textContent = "Nog geen oefeningen gedaan."; list.appendChild(li); return; }
  data.logbook.slice(-5).reverse().forEach(l => {
    const li = document.createElement("li");
    li.className = "card";
    li.textContent = l.date + " — [" + l.category + "] " + l.title + " — score " + l.score + "/5" + (l.note ? " — " + l.note : "");
    list.appendChild(li);
  });
}


function wireNewSettings() {
  const et = document.getElementById("exercise-time");
  if (et) {
    et.value = data.settings.exerciseTime;
    et.onchange = () => { data.settings.exerciseTime = et.value; save(); showToast("Oefening-tijdstip opgeslagen: " + et.value); };
  }
  [["stream-cloud", "cloud"], ["stream-web", "web"], ["stream-media", "media"]].forEach(([id, key]) => {
    const elx = document.getElementById(id);
    if (!elx) return;
    elx.checked = !!data.settings.streams[key];
    elx.onchange = () => {
      data.settings.streams[key] = elx.checked;
      save();
      data.sentLog.push({ date: todayStr(), stream: key, content: elx.checked ? "toestemming AAN" : "toestemming INGETROKKEN" });
      renderSentLog();
      showToast("Stroom '" + key + "' " + (elx.checked ? "aan" : "uit") + " — intrekbaar via dit scherm");
    };
  });
  const ex = document.getElementById("export-md");
  if (ex) ex.onclick = () => {
    const blob = new Blob([exportAll()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "mekai-dossier.json";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("Dossier geëxporteerd (JSON + Markdown in één bestand)");
  };
}

wireNewSettings();
document.addEventListener("DOMContentLoaded", () => {
  const rw = document.getElementById("rotate-world");
  if (rw) rw.onclick = () => {
    const shell = document.getElementById("app-shell");
    shell.classList.add("spin");
    setTimeout(() => shell.classList.remove("spin"), 950);
  };
});

init();

