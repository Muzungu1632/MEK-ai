"use strict";
/* MEK/ai — 10 mini-games & oefeningen (canvas + DOM), Monument Valley-stijl */

const GAMES = [
  { id: "memory", name: "🃏 Geheugen-paren", desc: "Vind alle 8 paaren in zo min mogelijk beurten." },
  { id: "reaction", name: "⚡ Reactietijd", desc: "Klik zodra het scherm groen wordt. Hoe sneller, hoe meer punten." },
  { id: "stroop", name: "🎨 Stroop-test", desc: "Noem de KLEUR van het woord, niet het woord zelf. 10 rondes." },
  { id: "simon", name: "🔮 Simon zegt", desc: "Herhaal delichtende reeks. Elke ronde +1." },
  { id: "anagram", name: "🔤 Anagram", desc: "Maak een woord van de geschudde letters. 5 rondes." },
  { id: "maze", name: "🟡 Doolhof (Pac-Man-stijl)", desc: "Beweeg de stip door het doolhof en eet alle kruimels op." },
  { id: "stacker", name: "🧱 Stapelaar (Tetris-lite)", desc: "Laat blokken vallen en vul hele rijen. 10 levels." },
  { id: "timing", name: "🎯 Timing-bar", desc: "Stop de marker in de groene zone. 5 rondes." },
  { id: "quiz", name: "🧠 De Slimste Thea", desc: "5 quizvragen over filosofie & de app." },
  { id: "breath", name: "🫁 Adem-oefening", desc: "Volg de cirkel: 4 sec in, 4 sec uit. 30 seconden." },
  { id: "sudoku", name: "🔢 Sudoku", desc: "Vul het 9x9 rooster — elke rij, kolom en blok 1-9. 3 fouten = game over." },
  { id: "murdoku", name: "🕵️ Murdoku (moordmysterie)", desc: "Plaats de verdachten (één per rij/kolom). Wie zit alléén bij het slachtoffer? Dat is de dader." }
];

function renderGamePicker() {
  const box = $("game-picker");
  if (!box) return;
  box.innerHTML = "";
  GAMES.forEach(g => {
    const card = document.createElement("div");
    card.className = "card game-card";
    const t = document.createElement("strong");
    t.textContent = g.name;
    const d = document.createElement("p");
    d.className = "hint";
    d.textContent = g.desc;
    const b = document.createElement("button");
    b.textContent = "Speel";
    b.onclick = () => startGame(g.id);
    card.appendChild(t); card.appendChild(d); card.appendChild(b);
    box.appendChild(card);
  });
}

function startGame(id) {
  const stage = $("game-stage");
  stage.innerHTML = "";
  stage.classList.remove("hidden");
  const g = GAMES.find(x => x.id === id);
  const wrap = document.createElement("div");
  wrap.className = "card game-wrap";
  const h = document.createElement("h3");
  h.textContent = g.name;
  const area = document.createElement("div");
  area.className = "game-area";
  const back = document.createElement("button");
  back.textContent = "← Terug";
  back.onclick = () => { stage.classList.add("hidden"); stage.innerHTML = ""; };
  wrap.appendChild(h); wrap.appendChild(area); wrap.appendChild(back);
  stage.appendChild(wrap);
  if (stage.scrollIntoView) stage.scrollIntoView({ behavior: "smooth", block: "start" });
  ({ memory: gameMemory, reaction: gameReaction, stroop: gameStroop, simon: gameSimon,
     anagram: gameAnagram, maze: gameMaze, stacker: gameStacker, timing: gameTiming,
     quiz: gameQuiz, breath: gameBreath, sudoku: gameMurdoku, murdoku: gameMoordmysterie })[id](area);
}

function gameDone(score, max, label) {
  const pts = Math.max(1, Math.round(score / max * 5)) * 10;
  finishExercise({ category: { id: "quiz", name: "Spelletjes" }, exercise: { title: label, why: "Spelenderwijs train je je geest — Spaß und Entwicklung in één." } }, Math.max(1, Math.round(score / max * 5)));
  toast("🎮 " + label + ": " + score + "/" + max + " → +" + pts + " punten");
}

/* 1 — Geheugen-paren */
function gameMemory(area) {
  const emojis = ["🍎", "🌊", "🏛️", "🦉", "☀️", "🌿", "🔥", "⭐"];
  const deck = emojis.concat(emojis).sort(() => Math.random() - 0.5);
  let open = [], lock = false, turns = 0, found = 0;
  const grid = document.createElement("div");
  grid.className = "mem-grid";
  area.appendChild(grid);
  const info = document.createElement("p");
  info.className = "hint";
  area.appendChild(info);
  deck.forEach(e => {
    const c = document.createElement("button");
    c.className = "mem-card";
    c.textContent = "❔";
    c.onclick = () => {
      if (lock || c.classList.contains("open")) return;
      c.textContent = e;
      c.classList.add("open");
      open.push({ c, e });
      if (open.length === 2) {
        turns++;
        if (open[0].e === open[1].e) { found++; open = []; info.textContent = "Gevonden: " + found + "/8 — beurten: " + turns; if (found === 8) gameDone(Math.max(0, 24 - turns * 2), 24, "Geheugen-paren"); }
        else { lock = true; setTimeout(() => { open.forEach(o => { o.c.textContent = "❔"; o.c.classList.remove("open"); }); open = []; lock = false; info.textContent = "Bijna! Beurten: " + turns; }, 700); }
      }
    };
    grid.appendChild(c);
  });
  info.textContent = "Beurten: 0";
}

/* 2 — Reactietijd */
function gameReaction(area) {
  const box = document.createElement("div");
  box.className = "reaction-box";
  box.textContent = "Wacht op groen...";
  area.appendChild(box);
  let t0 = null, rounds = 0, total = 0;
  box.onclick = () => {
    if (box.classList.contains("green")) {
      const ms = Date.now() - t0;
      total += ms; rounds++;
      box.classList.remove("green");
      if (rounds >= 5) { gameDone(Math.round(total / rounds), 1000, "Reactietijd"); box.textContent = "Gemiddeld: " + Math.round(total / rounds) + " ms — prima!"; return; }
      box.textContent = ms + " ms! Opnieuw...";
      box.classList.add("wait");
      setTimeout(() => { box.classList.remove("wait"); box.classList.add("green"); box.textContent = "NU!"; t0 = Date.now(); }, 800 + Math.random() * 1500);
    } else if (box.classList.contains("wait")) {
      box.textContent = "Te vroeg! Opnieuw...";
      box.classList.remove("wait");
      setTimeout(() => { box.classList.add("green"); box.textContent = "NU!"; t0 = Date.now(); }, 800 + Math.random() * 1500);
    }
  };
  setTimeout(() => { box.classList.add("green"); box.textContent = "NU!"; t0 = Date.now(); }, 1200 + Math.random() * 2000);
}

/* 3 — Stroop-test */
function gameStroop(area) {
  const colors = [["ROOD", "#d64545"], ["BLAUW", "#457b9d"], ["GROEN", "#81b29a"], ["GEEL", "#e8b93e"], ["PAARS", "#8e6bbf"]];
  let round = 0, good = 0;
  const word = document.createElement("div");
  word.className = "stroop-word";
  const opts = document.createElement("div");
  opts.className = "stroop-opts";
  const info = document.createElement("p");
  info.className = "hint";
  area.appendChild(word); area.appendChild(opts); area.appendChild(info);
  function next() {
    if (round >= 10) { gameDone(good, 10, "Stroop-test"); return; }
    round++;
    info.textContent = "Ronde " + round + "/10 — klik de KLEUR van het woord";
    const correct = colors[Math.floor(Math.random() * colors.length)];
    const shown = colors[Math.floor(Math.random() * colors.length)];
    word.textContent = correct[0];
    word.style.color = shown[1];
    opts.innerHTML = "";
    colors.slice().sort(() => Math.random() - 0.5).forEach(c => {
      const b = document.createElement("button");
      b.className = "quiz-opt";
      b.textContent = c[0];
      b.onclick = () => { if (c[0] === shown[0]) { good++; toast("✅"); } else toast("❌ het was " + shown[0]); next(); };
      opts.appendChild(b);
    });
  }
  next();
}

/* 4 — Simon zegt */
function gameSimon(area) {
  const pads = ["#e07a5f", "#457b9d", "#81b29a", "#f2cc8f"];
  let seq = [], step = 0, accepting = false;
  const wrap = document.createElement("div");
  wrap.className = "simon-grid";
  const info = document.createElement("p");
  info.className = "hint";
  info.textContent = "Kijk en herhaal — klik op Start";
  const start = document.createElement("button");
  start.textContent = "Start";
  area.appendChild(wrap); area.appendChild(info); area.appendChild(start);
  const padEls = pads.map((c, i) => {
    const p = document.createElement("button");
    p.className = "simon-pad";
    p.style.background = c;
    p.onclick = () => { if (!accepting) return; flash(i); if (i === seq[step]) { step++; if (step === seq.length) { setTimeout(next, 600); } } else { gameDone(seq.length - 1, 10, "Simon zegt"); accepting = false; info.textContent = "Helaas — reeks was " + seq.length + ". Opnieuw?"; start.textContent = "Opnieuw"; } };
    wrap.appendChild(p);
    return p;
  });
  function flash(i) { padEls[i].classList.add("lit"); setTimeout(() => padEls[i].classList.remove("lit"), 250); }
  function next() {
    seq.push(Math.floor(Math.random() * 4));
    step = 0;
    info.textContent = "Reeks: " + seq.length;
    let i = 0;
    const iv = setInterval(() => { flash(seq[i]); i++; if (i >= seq.length) { clearInterval(iv); accepting = true; } }, 600);
  }
  start.onclick = () => { seq = []; next(); };
}

/* 5 — Anagram */
function gameAnagram(area) {
  const words = ["FILOSOFIE", "WIJSHEID", "DENKEN", "APORIA", "THEA", "GELUK", "VRIJHEID", "WAARHEID"];
  let round = 0, good = 0;
  const w = document.createElement("div");
  w.className = "anagram-word";
  const input = document.createElement("input");
  input.className = "chat-input";
  input.style.marginTop = "8px";
  input.placeholder = "jouw woord...";
  const btn = document.createElement("button");
  btn.textContent = "Check";
  const info = document.createElement("p");
  info.className = "hint";
  const row = document.createElement("div");
  row.className = "chat-input";
  row.appendChild(input); row.appendChild(btn);
  area.appendChild(w); area.appendChild(row); area.appendChild(info);
  let current = "";
  function next() {
    if (round >= 5) { gameDone(good, 5, "Anagram"); return; }
    round++;
    current = words[Math.floor(Math.random() * words.length)];
    w.textContent = current.split("").sort(() => Math.random() - 0.5).join(" ");
    input.value = "";
    info.textContent = "Ronde " + round + "/5";
  }
  btn.onclick = () => { if (input.value.trim().toUpperCase() === current) { good++; toast("✅"); } else toast("❌ was: " + current); next(); };
  next();
}

/* 6 — Doolhof (canvas) */
function gameMaze(area) {
  const cv = document.createElement("canvas");
  cv.width = 300; cv.height = 300;
  cv.className = "game-canvas";
  const ctx = cv.getContext && cv.getContext("2d");
  area.appendChild(cv);
  const info = document.createElement("p");
  info.className = "hint";
  info.textContent = "Gebruik de pijltjes onder het veld";
  area.appendChild(info);
  const ctrl = document.createElement("div");
  ctrl.className = "maze-ctrl";
  area.appendChild(ctrl);
  const N = 10, cell = 30;
  // simple maze: random walls
  const walls = new Set();
  for (let i = 0; i < 28; i++) walls.add(Math.floor(Math.random() * N) + "," + Math.floor(Math.random() * N));
  walls.delete("0,0"); walls.delete("9,9");
  let px = 0, py = 0, dots = new Set();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!walls.has(x + "," + y) && !(x === 0 && y === 0) && !(x === 9 && y === 9)) dots.add(x + "," + y);
  function draw() {
    if (!ctx) return;
    ctx.fillStyle = "#2b2d42";
    ctx.fillRect(0, 0, 300, 300);
    ctx.fillStyle = "#f2cc8f";
    walls.forEach(k => { const [x, y] = k.split(",").map(Number); ctx.fillRect(x * cell, y * cell, cell, cell); });
    ctx.fillStyle = "#e07a5f";
    dots.forEach(k => { const [x, y] = k.split(",").map(Number); ctx.beginPath(); ctx.arc(x * cell + 15, y * cell + 15, 4, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#a8dadc";
    ctx.beginPath(); ctx.arc(px * cell + 15, py * cell + 15, 9, 0, 7); ctx.fill();
  }
  function move(dx, dy) {
    const nx = px + dx, ny = py + dy;
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) return;
    if (walls.has(nx + "," + ny)) return;
    px = nx; py = ny;
    dots.delete(px + "," + py);
    draw();
    if (dots.size === 0) gameDone(10, 10, "Doolhof");
  }
  [["⬆️", 0, -1], ["⬇️", 0, 1], ["⬅️", -1, 0], ["➡️", 1, 0]].forEach(([label, dx, dy]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => move(dx, dy);
    ctrl.appendChild(b);
  });
  draw();
  window.addEventListener("keydown", (e) => {
    const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (map[e.key]) { move(map[e.key][0], map[e.key][1]); e.preventDefault(); }
  });
}

/* 7 — Stapelaar (Tetris-lite, canvas) */
function gameStacker(area) {
  const cv = document.createElement("canvas");
  cv.width = 240; cv.height = 300;
  cv.className = "game-canvas";
  const ctx = cv.getContext && cv.getContext("2d");
  area.appendChild(cv);
  const info = document.createElement("p");
  info.className = "hint";
  info.textContent = "⬅️ ➡️ bewegen, ⬇️ vallen. Vul een hele rij!";
  area.appendChild(info);
  const ctrl = document.createElement("div");
  ctrl.className = "maze-ctrl";
  area.appendChild(ctrl);
  const W = 8, H = 10, cell = 24;
  const grid = Array.from({ length: H }, () => Array(W).fill(0));
  let piece = { x: 3, y: 0, shape: [[1, 1], [1, 1]] };
  let score = 0, over = false;
  function draw() {
    if (!ctx) return;
    ctx.fillStyle = "#2b2d42"; ctx.fillRect(0, 0, 240, 300);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x]) { ctx.fillStyle = "#e07a5f"; ctx.fillRect(x * cell, y * cell, cell - 2, cell - 2); }
    ctx.fillStyle = "#a8dadc";
    piece.shape.forEach((row, dy) => row.forEach((v, dx) => { if (v) ctx.fillRect((piece.x + dx) * cell, (piece.y + dy) * cell, cell - 2, cell - 2); }));
  }
  function collide(dx, dy) {
    return piece.shape.some((row, dy) => row.some((v, dx2) => v && (piece.x + dx + dx2 < 0 || piece.x + dx + dx2 >= W || piece.y + dy + dy >= H || (piece.y + dy + dy >= 0 && grid[piece.y + dy + dy][piece.x + dx + dx2]))));
  }
  function lock() {
    piece.shape.forEach((row, dy) => row.forEach((v, dx) => { if (v) grid[piece.y + dy][piece.x + dx] = 1; }));
    for (let y = H - 1; y >= 0; y--) if (grid[y].every(v => v)) { grid.splice(y, 1); grid.unshift(Array(W).fill(0)); score += 2; }
    piece = { x: 3, y: 0, shape: [[1, 1], [1, 1]] };
    if (collide(0, 0)) { over = true; gameDone(score, 20, "Stapelaar"); }
  }
  function step() { if (!over) { if (!collide(0, 1)) piece.y++; else lock(); draw(); if (!over) setTimeout(step, 500); } }
  [["⬅️", () => { if (!collide(-1, 0)) { piece.x--; draw(); } }], ["➡️", () => { if (!collide(1, 0)) { piece.x++; draw(); } }], ["⬇️", () => { if (!collide(0, 1)) piece.y++; else lock(); draw(); }]].forEach(([label, fn]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    ctrl.appendChild(b);
  });
  draw(); step();
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" && !collide(-1, 0)) { piece.x--; draw(); }
    if (e.key === "ArrowRight" && !collide(1, 0)) { piece.x++; draw(); }
    if (e.key === "ArrowDown") { if (!collide(0, 1)) piece.y++; else lock(); draw(); }
    if (["ArrowLeft","ArrowRight","ArrowDown"].includes(e.key)) e.preventDefault();
  });
}

/* 8 — Timing-bar */
function gameTiming(area) {
  const track = document.createElement("div");
  track.className = "timing-track";
  const marker = document.createElement("div");
  marker.className = "timing-marker";
  const zone = document.createElement("div");
  zone.className = "timing-zone";
  zone.style.left = "42%"; zone.style.width = "16%";
  track.appendChild(zone); track.appendChild(marker);
  const btn = document.createElement("button");
  btn.textContent = "STOP!";
  const info = document.createElement("p");
  info.className = "hint";
  area.appendChild(track); area.appendChild(btn); area.appendChild(info);
  let pos = 0, dir = 1, raf = null, round = 0, good = 0;
  const rafFn = (typeof requestAnimationFrame === "function") ? requestAnimationFrame : (f) => setTimeout(f, 16);
  const cafFn = (typeof cancelAnimationFrame === "function") ? cancelAnimationFrame : clearTimeout;
  function loop() {
    pos += dir * 1.2;
    if (pos > 100) { pos = 100; dir = -1; }
    if (pos < 0) { pos = 0; dir = 1; }
    marker.style.left = pos + "%";
    raf = rafFn(loop);
  }
  btn.onclick = () => {
    cancelAnimationFrame(raf);
    round++;
    const inZone = pos >= 42 && pos <= 58;
    if (inZone) good++;
    info.textContent = "Ronde " + round + "/5 — " + (inZone ? "✅ raak! (" + Math.round(pos) + "%)" : "mis (" + Math.round(pos) + "%)");
    if (round >= 5) gameDone(good, 5, "Timing-bar");
    else raf = rafFn(loop);
  };
  info.textContent = "Stop in de groene zone!";
  raf = rafFn(loop);
}

/* 9 — Quiz */
function gameQuiz(area) {
  const qs = [
    { q: "Wat is aporia?", a: ["Het moment dat je merkt dat je het niet weet", "Een snoepje", "Een berg"], c: 0 },
    { q: "Wie schreef de Tao Te Ching?", a: ["Laozi", "Socrates", "Seneca"], c: 0 },
    { q: "Wat betekent wu wei?", a: ["Handelen zonder forceren", "Hard werken", "Niets doen"], c: 0 },
    { q: "Van wie is 'existentie gaat vooraf aan essentie'?", a: ["Sartre", "Confucius", "Boeddha"], c: 0 },
    { q: "Wat is eudaimonia?", a: ["Geluk als hoogste goed", "Een stad", "Een rivier"], c: 0 }
  ];
  let i = 0, good = 0;
  function next() {
    if (i >= qs.length) { gameDone(good, qs.length, "De Slimste Thea"); return; }
    const q = qs[i];
    area.innerHTML = "";
    const h = document.createElement("strong");
    h.textContent = "Vraag " + (i + 1) + "/" + qs.length + ": " + q.q;
    area.appendChild(h);
    q.a.forEach((opt, idx) => {
      const b = document.createElement("button");
      b.className = "quiz-opt";
      b.textContent = opt;
      b.onclick = () => { if (idx === q.c) { good++; toast("✅ +"); } else toast("❌"); i++; next(); };
      area.appendChild(b);
    });
  }
  next();
}

/* 11 — Murdoku (Sudoku) */
function sudokuGen() {
  const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
  function fill() {
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      if (!grid[r][c]) {
        const nums = [1,2,3,4,5,6,7,8,9].sort(() => Math.random() - 0.5);
        for (const n of nums) if (sOk(grid, r, c, n)) { grid[r][c] = n; if (fill()) return true; grid[r][c] = 0; }
        return false;
      }
    }
    return true;
  }
  fill();
  const puzzle = grid.map(r => r.slice());
  let removed = 0;
  while (removed < 42) {
    const r = Math.floor(Math.random() * 9), c = Math.floor(Math.random() * 9);
    if (!puzzle[r][c]) continue;
    const backup = puzzle[r][c];
    puzzle[r][c] = 0;
    if (telOplossingen(puzzle.map(x => x.slice())) !== 1) puzzle[r][c] = backup;
    else removed++;
  }
  return puzzle;
}
function telOplossingen(g, count = 0) {
  if (count > 1) return count;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    if (!g[r][c]) {
      for (let n = 1; n <= 9; n++) {
        if (sOk(g, r, c, n)) { g[r][c] = n; count = telOplossingen(g, count); if (count > 1) return count; g[r][c] = 0; }
      }
      return count;
    }
  }
  return count + 1;
}
function sOk(g, r, c, n) {
  for (let i = 0; i < 9; i++) if (g[r][i] === n || g[i][c] === n) return false;
  const br = r - r % 3, bc = c - c % 3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (g[br + i][bc + j] === n) return false;
  return true;
}

function gameMurdoku(area) {
  const puzzle = sudokuGen();
  const sol = puzzle.map(r => r.slice());
  // los op voor de oplossing
  (function solve(g) {
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      if (!g[r][c]) {
        for (let n = 1; n <= 9; n++) if (sOk(g, r, c, n)) { g[r][c] = n; if (solve(g)) return true; g[r][c] = 0; }
        return false;
      }
    }
    return true;
  })(sol);
  let fouten = 0, ingevuld = 0;
  const grid = document.createElement("div");
  grid.className = "sudoku-grid";
  const info = document.createElement("p");
  info.className = "hint";
  const numpad = document.createElement("div");
  numpad.className = "maze-ctrl";
  area.appendChild(grid); area.appendChild(numpad); area.appendChild(info);
  let geselecteerd = null;
  const cells = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    const cell = document.createElement("button");
    cell.className = "sudoku-cell" + (puzzle[r][c] ? " given" : "");
    if ((r % 3 === 2 && r !== 8) || (c % 3 === 2 && c !== 8)) cell.classList.add("blk");
    cell.textContent = puzzle[r][c] || "";
    if (!puzzle[r][c]) cell.onclick = () => { cells.forEach(x => x.classList.remove("sel")); cell.classList.add("sel"); geselecteerd = { cell, r, c }; };
    grid.appendChild(cell);
    cells.push(cell);
  }
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement("button");
    b.textContent = n;
    b.onclick = () => {
      if (!geselecteerd || faults()) return;
      const { cell, r, c } = geselecteerd;
      if (sol[r][c] === n) {
        cell.textContent = n; cell.classList.add("good"); cell.classList.remove("sel");
        if (++ingevuld === 81 - cells.filter(x => x.classList.contains("given")).length) gameDone(10, 10, "Murdoku");
        info.textContent = "Ingevuld: " + ingevuld + " · fouten: " + fouten;
      } else {
        fouten++;
        cell.classList.add("bad");
        setTimeout(() => cell.classList.remove("bad"), 400);
        info.textContent = "Fout! (" + fouten + "/3)";
        if (fouten >= 3) gameDone(0, 10, "Murdoku");
      }
    };
    numpad.appendChild(b);
  }
  function faults() { return fouten >= 3; }
  info.textContent = "Kies een leeg vakje, tik een getal. 3 fouten = klaar.";
}

/* 12 — Echte Murdoku: moordmysterie-logigrid */
function gameMoordmysterie(area) {
  const N = 4;
  const namen = ["Anna", "Brechtje", "Cobus"];
  const emojis = ["👩", "🧔", "👨‍🦰"];
  // genereer geldige plaatsing: één per rij en kolom
  const cols = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const rows = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  const victim = { r: rows[3], c: cols[3] };
  const suspects = namen.map((n, i) => ({ naam: n, emoji: emojis[i], r: rows[i], c: cols[i] }));
  // kamers: linkerhelft vs rechterhelft (kolommen 0-1 / 2-3)
  const roomOf = c => (c < 2 ? "woonkamer" : "keuken");
  const killer = suspects.find(s => roomOf(s.c) === roomOf(victim.c));
  const grid = document.createElement("div");
  grid.className = "sudoku-grid murdoku-grid";
  const info = document.createElement("p");
  info.className = "hint";
  const chips = document.createElement("div");
  chips.className = "maze-ctrl";
  const accuse = document.createElement("button");
  accuse.textContent = "🚨 Wie is de dader?";
  area.appendChild(grid); area.appendChild(chips); area.appendChild(accuse); area.appendChild(info);
  const cells = [];
  let gekozen = null;
  const geplaatste = {};
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const cell = document.createElement("button");
    cell.className = "sudoku-cell room-" + (c < 2 ? "a" : "b");
    cell.textContent = (r === victim.r && c === victim.c) ? "💀" : "";
    cell.onclick = () => {
      if (!gekozen || (r === victim.r && c === victim.c)) return;
      if (Object.values(geplaatste).some(p => p.r === r || p.c === c)) { info.textContent = "❌ Rij/kolom bezet!"; return; }
      Object.values(geplaatste).forEach(p => { p.cell.textContent = ""; });
      geplaatste[gekozen.naam] = { r, c, cell };
      cell.textContent = gekozen.emoji;
      info.textContent = "Verdachten geplaatst: " + Object.keys(geplaatste).length + "/" + namen.length + " — klik dan op de beschuldiging.";
    };
    grid.appendChild(cell);
    cells.push(cell);
  }
  namen.forEach((n, i) => {
    const b = document.createElement("button");
    b.textContent = emojis[i] + " " + n;
    b.onclick = () => { chips.querySelectorAll("button").forEach(x => x.style.outline = ""); b.style.outline = "3px solid #C4694F"; gekozen = { naam: n, emoji: emojis[i] }; info.textContent = n + " geselecteerd — klik een leeg vakje."; };
    chips.appendChild(b);
  });
  accuse.onclick = () => {
    if (Object.keys(geplaatste).length < namen.length) { info.textContent = "Plaats eerst alle 3 de verdachten!"; return; }
    const inRoom = Object.entries(geplaatste).filter(([n, p]) => roomOf(p.c) === roomOf(victim.c));
    const dader = inRoom.length === 1 && inRoom[0][0] === killer.naam;
    info.textContent = dader
      ? "🎉 " + killer.naam + " is de dader! (alleen bij het slachtoffer in de " + roomOf(victim.c) + ")"
      : "❌ Niet " + (inRoom[0] ? inRoom[0][0] : "iemand") + " — de dader is degene alléén bij de 💀.";
    if (dader) gameDone(10, 10, "Murdoku");
    else gameDone(0, 10, "Murdoku");
  };
  info.textContent = "Regels: 1 per rij/kolom. Kamers: " + "links = woonkamer, rechts = keuken. 💀 = slachtoffer.";
}

/* 10 — Ademhaling */
function gameBreath(area) {
  const circle = document.createElement("div");
  circle.className = "breath-circle";
  const label = document.createElement("p");
  label.className = "hint";
  label.textContent = "In... vasthouden... uit...";
  area.appendChild(circle); area.appendChild(label);
  let phase = 0, secs = 0, total = 30, done = false;
  const phases = ["Inademen (4s)", "Vasthouden (4s)", "Uitademen (4s)"];
  label.textContent = phases[0];
  const iv = setInterval(() => {
    secs++;
    circle.classList.toggle("big", phase !== 2);
    if (secs >= 4) { secs = 0; phase = (phase + 1) % 3; label.textContent = phases[phase]; }
    if (phase === 0 && secs === 0) total -= 4;
    const left = Math.max(0, total - secs - phase * 4);
    if (total - (phase * 4 + secs) <= 0 && !done) {
      done = true;
      clearInterval(iv);
      circle.classList.remove("big");
      gameDone(5, 5, "Adem-oefening");
    }
  }, 1000);
}

if (typeof renderGamePicker === 'function') renderGamePicker();
