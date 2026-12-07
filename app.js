const STORE_KEY = "mekai-data-v1";

const defaultData = () => ({
  chat: [],
  exercises: [
    { id: "ex-aanname", icon: "🔍", title: "Onderzoek één aanname", description: "Kies een aanname die je deze week had en test haar met doorvragen.", steps: ["Kies een aanname", "Stel er 3 doorvragen bij", "Vat je conclusie samen"], doneSteps: [] },
    { id: "ex-vijfwaarom", icon: "🪜", title: "Vijf waarom-vragen", description: "Neem een besluit of mening en stel vijf keer 'waarom?' door.", steps: ["Kies een mening", "Vraag 5x 'waarom?'", "Trek een les"], doneSteps: [] },
    { id: "ex-tegenvoorbeeld", icon: "⚖️", title: "Zoek het tegenvoorbeeld", description: "Bedenk één geval dat je eigen stelling onderuit haalt.", steps: ["Formuleer je stelling", "Bedenk een tegenvoorbeeld", "Pas je stelling aan"], doneSteps: [] }
  ],
  micros: [],
  goals: [],
  reflections: [],
  activity: {},
  settings: { oneQuestion: true, lightTheme: false, onboarded: false, reminder: true, modelId: "qwen35-4b", temperature: 0.7, aiStyle: "kort", cloudFallback: false, cloudProvider: "mistral", apiKey: "" },
  lastReflectIndex: -1
});

const onboardSteps = [
  { title: "Welkom bij MEK/ai 👋", text: "Je persoonlijke, 100% lokale denkspartner. Alles wat je hier typt blijft op dit apparaat." },
  { title: "Socratisch filosoferen", text: "MEK/ai geeft geen antwoorden, maar stelt doorvragen — van aannames tot tegenvoorbeelden." },
  { title: "Volg je groei", text: "Opdrachten, micro-opdrachten, streaks en reflecties: zie je patronen in de Voortgang-tab." }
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
    return Object.assign(defaultData(), JSON.parse(raw));
  } catch (e) {
    return defaultData();
  }
}

function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(data));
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

const SOCRATIC_SYSTEM_PROMPT = "Je bent MEK/ai, een persoonlijke, lokaal draaiende Socratische denkspartner. " +
  "Geef NOOIT direct een antwoord of conclusie. Stel één doorvraag per bericht: over definities, aannames, tegenvoorbeelden of gevolgen. " +
  "Wees kort (max 2 zinnen), warm en nieuwsgierig. Reageer in het Nederlands. " +
  "Na 3-4 rondes: stel een samenvattende vraag ('Wat heb je geleerd over ...?').";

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
  if (data.settings.cloudFallback) {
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
  "Welkom bij MEK/ai. Waarmee wil je vandaag je denken aanscherpen?",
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
  const pool = conversationDepth >= 4 ? summaryQuestions : socraticQuestions;
  const q = pool[Math.floor(Math.random() * pool.length)];
  if (conversationDepth >= 4) conversationDepth = 0;
  return q.replace("{w}", w);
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

function exerciseDone(ex) {
  return ex.doneSteps.length === ex.steps.length;
}

function renderExercises() {
  const list = document.getElementById("exercise-list");
  list.innerHTML = "";
  data.exercises.forEach(ex => {
    const done = exerciseDone(ex);
    const card = document.createElement("div");
    card.className = "card" + (done ? " done" : "");
    const icon = document.createElement("span");
    icon.className = "icon";
    icon.textContent = done ? "✅" : ex.icon;
    const body = document.createElement("span");
    body.className = "grow";
    const title = document.createElement("strong");
    title.textContent = ex.title + " (" + ex.doneSteps.length + "/" + ex.steps.length + ")";
    const desc = document.createElement("small");
    desc.textContent = ex.description;
    const stepList = document.createElement("div");
    stepList.className = "steps";
    ex.steps.forEach((s, i) => {
      const row = document.createElement("label");
      row.className = "step" + (ex.doneSteps.includes(i) ? " done" : "");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = ex.doneSteps.includes(i);
      cb.onchange = () => {
        if (cb.checked) ex.doneSteps.push(i); else ex.doneSteps = ex.doneSteps.filter(x => x !== i);
        if (exerciseDone(ex)) markActivity();
        save();
        renderExercises();
        renderProgress();
      };
      const txt = document.createElement("span");
      txt.textContent = s;
      row.appendChild(cb);
      row.appendChild(txt);
      stepList.appendChild(row);
    });
    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(stepList);
    card.appendChild(icon);
    card.appendChild(body);
    list.appendChild(card);
  });
}

function renderEmpty(list, text) {
  if (list.children.length > 0) return;
  const li = document.createElement("li");
  li.className = "empty-state";
  li.textContent = text;
  list.appendChild(li);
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

function renderTodayCard() {
  const card = document.getElementById("today-card");
  card.innerHTML = "";
  const open = data.micros.filter(m => !m.done).length;
  const doneEx = data.exercises.filter(exerciseDone).length;
  const items = [
    ["🔥 ", streak() + " dagen streak"],
    ["✅ ", doneEx + " van " + data.exercises.length + " opdrachten"],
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
  const done = data.exercises.filter(exerciseDone).length;
  document.getElementById("stat-done").textContent = done;
  document.getElementById("stat-micro").textContent = data.micros.filter(m => m.done).length;
  const total = data.exercises.length || 1;
  document.getElementById("progress-label").textContent = done + " van " + data.exercises.length + " opdrachten";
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
        renderExercises();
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
      data = defaultData();
      renderChat();
      renderExercises();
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
  renderExercises();
  renderMicros();
  renderGoals();
  renderProgress();
  renderOnboarding();
  renderReminder();
}

init();
