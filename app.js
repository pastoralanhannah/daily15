/* Daily 15: app logic. Plain JS, no build step. Data lives on the phone (localStorage). */
"use strict";

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => dstr(new Date());
const fmtDay = s => parseD(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtLong = s => parseD(s).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const ICON = {
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M6 5l9 7-9 7zM18 5v14"/></svg>'
};
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }

/* ---------- Data ---------- */
const KEY = "daily15.v1";
const defaults = () => ({
  v: 1, sessions: [], balance: [], checks: [],
  settings: { voice: true, beeps: true, coach: true, pace: 1, getReady: 10, level: "closed", remind: "07:00" }
});
let db = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw) return defaults();
    const d = defaults();
    return Object.assign(d, raw, { settings: Object.assign(d.settings, raw.settings || {}) });
  } catch { return defaults(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- Stats ---------- */
function dayMap() {
  const m = {};
  for (const s of db.sessions) { if (m[s.date] !== "done") m[s.date] = s.done ? "done" : "part"; }
  return m;
}
function streakNow() {
  const m = dayMap(); let d = new Date(); let n = 0;
  if (m[dstr(d)] !== "done") d = addDays(d, -1);
  while (m[dstr(d)] === "done") { n++; d = addDays(d, -1); }
  return n;
}
function streakBest() {
  const days = Object.entries(dayMap()).filter(([, v]) => v === "done").map(([k]) => k).sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) { run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
function balanceBest(side, sinceDays) {
  const since = sinceDays ? dstr(addDays(new Date(), -sinceDays)) : "0000";
  return db.balance.filter(b => b.side === side && b.date >= since).reduce((mx, b) => Math.max(mx, b.best), 0);
}
const lastCheck = () => db.checks.length ? db.checks[db.checks.length - 1] : null;
const checkDue = () => dstr(addDays(parseD(lastCheck() ? lastCheck().date : SCREEN.date), 28));
const sideName = s => s === "R" ? "Right" : "Left";
const sideLabel = (m, s) => !s ? "" : (m.sideLabel ? m.sideLabel(s) : `${sideName(s)} side`);

/* ---------- Stick figures ---------- */
const FAR = "#5b6168", NEAR = "#b5e550", BODY = "#f2f4f5";
function figSVG(id, mirror) {
  const f = FIGS[id]; let props = "";
  for (const p of f.props) {
    if (p === "floor") props += '<line x1="0" y1="127" x2="200" y2="127" stroke="#2c3036" stroke-width="2"/>';
    if (p === "mat") props += '<rect x="6" y="6" width="188" height="128" rx="10" fill="#22262b"/>';
    if (p === "bench") props += '<rect x="141" y="88" width="56" height="9" rx="2" fill="#3a3f46"/><rect x="146" y="97" width="5" height="30" fill="#3a3f46"/><rect x="187" y="97" width="5" height="30" fill="#3a3f46"/>';
    if (p === "wall") props += '<rect x="30" y="0" width="140" height="126" rx="4" fill="#1f2328"/>';
  }
  const g = mirror ? '<g class="f" transform="translate(200 0) scale(-1 1)"></g>' : '<g class="f"></g>';
  return `<svg viewBox="0 0 200 140" data-fig="${id}" aria-hidden="true">${props}${g}</svg>`;
}
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
function normPose(p) { const q = Object.assign({}, p); q.nSh = q.nSh || q.neck; q.fSh = q.fSh || q.neck; q.nHip = q.nHip || q.hip; q.fHip = q.fHip || q.hip; return q; }
function poseAt(id, t) {
  const fr = FIGS[id].frames, total = fr.reduce((a, f) => a + f.move + f.hold, 0);
  let x = t % total;
  for (let i = 0; i < fr.length; i++) {
    const f = fr[i], prev = fr[(i - 1 + fr.length) % fr.length];
    if (x < f.move) {
      const k = ease(x / f.move), a = normPose(prev.p), b = normPose(f.p), out = {};
      for (const key in b) { if (a[key]) out[key] = [a[key][0] + (b[key][0] - a[key][0]) * k, a[key][1] + (b[key][1] - a[key][1]) * k]; }
      return out;
    }
    x -= f.move;
    if (x < f.hold) return normPose(f.p);
    x -= f.hold;
  }
  return normPose(fr[0].p);
}
const L = (a, b, c, col, w) => `<polyline points="${a.join(",")} ${b.join(",")}${c ? " " + c.join(",") : ""}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
function drawPose(p) {
  let s = "";
  if (p.fEl) s += L(p.fSh, p.fEl, p.fHa, FAR, 5);
  if (p.fKn) s += L(p.fHip, p.fKn, p.fFt, FAR, 5.5);
  const c = [2 * p.mid[0] - (p.neck[0] + p.hip[0]) / 2, 2 * p.mid[1] - (p.neck[1] + p.hip[1]) / 2];
  s += `<path d="M${p.neck} Q${c} ${p.hip}" fill="none" stroke="${BODY}" stroke-width="7" stroke-linecap="round"/>`;
  if (p.nSh[0] !== p.neck[0] || p.nSh[1] !== p.neck[1]) s += L(p.fSh, p.nSh, null, BODY, 6);
  if (p.nHip[0] !== p.hip[0] || p.nHip[1] !== p.hip[1]) s += L(p.fHip, p.nHip, null, BODY, 6);
  s += `<circle cx="${p.head[0]}" cy="${p.head[1]}" r="8.5" fill="${BODY}"/>`;
  if (p.pv) s += L(p.hip, p.pv, null, "#f2b84b", 4);
  if (p.nKn) s += L(p.nHip, p.nKn, p.nFt, NEAR, 5.5);
  if (p.nEl) s += L(p.nSh, p.nEl, p.nHa, NEAR, 5);
  return s;
}
let figT0 = performance.now(), lastDraw = 0;
function figLoop(now) {
  if (now - lastDraw > 33 && !document.hidden) {
    lastDraw = now;
    const t = (now - figT0) / 1000;
    document.querySelectorAll("svg[data-fig]").forEach(svg => {
      const g = svg.querySelector("g.f"); if (!g || svg.dataset.paused) return;
      g.innerHTML = drawPose(poseAt(svg.dataset.fig, t));
    });
  }
  requestAnimationFrame(figLoop);
}
requestAnimationFrame(figLoop);
const FIGCAP = { side: "Side view", top: "View from above", front: "Front view" };

/* ---------- Sound, voice, screen ---------- */
let voiceObj = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices();
  voiceObj = vs.find(v => /^en[-_]US/.test(v.lang) && /Samantha|Ava|Allison|Susan|Nicky|Evan|Tom/.test(v.name))
    || vs.find(v => /^en[-_]US/.test(v.lang)) || vs.find(v => /^en/.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!db.settings.voice || !("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voiceObj) u.voice = voiceObj;
    u.rate = 1.02;
    speechSynthesis.speak(u);
  } catch {}
}
let actx = null;
function beep(freq = 880, dur = 0.12) {
  if (!db.settings.beeps) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch {}
}
function unlockAudio() { beep(1, 0.01); if ("speechSynthesis" in window && db.settings.voice) { try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch {} } }
let wakeLock = null;
async function wake(on) {
  try {
    if (on && "wakeLock" in navigator) wakeLock = await navigator.wakeLock.request("screen");
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && PL.open) wake(true); });

/* ---------- Views ---------- */
function setTab(name) { document.querySelectorAll(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.tab === name)); }

function viewToday() {
  setTab("today");
  const m = dayMap(), t = today(), doneToday = m[t] === "done";
  const now = new Date(), hr = now.getHours();
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const mon = addDays(now, -((now.getDay() + 6) % 7));
  let week = "";
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), ds = dstr(d);
    week += `<div class="${ds === t ? "today" : ""}"><i class="${m[ds] || ""}"></i>${"MTWTFSS"[i]}</div>`;
  }
  const s = streakNow();
  const bl = balanceBest("L", 7), br = balanceBest("R", 7);
  const due = checkDue(), dueIn = daysBetween(t, due);
  let html = `
    <p class="eyebrow">Daily 15</p>
    <h1 class="title">${greet}</h1>
    <div class="card">
      <div class="streak"><div class="num">${s}</div><div><b>day streak</b><div class="lbl">Best: ${streakBest()} · ${db.sessions.filter(x => x.done).length} routines done</div></div></div>
      <div class="week">${week}</div>
    </div>
    <div style="margin-top:14px">
      ${doneToday ? `<div class="donebadge">${ICON.check.replace("<svg", '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="3"')} Done for today</div>
        <button class="btn secondary" id="go">Go again</button>`
      : `<button class="btn primary" id="go">${ICON.play} Start today's routine</button>
        <p class="sub" style="text-align:center;margin-top:8px">9 moves · about 15 minutes · the coach counts your reps</p>`}
    </div>`;
  if (!db.sessions.length) html += `
    <div class="note why" style="margin-top:16px"><div><b>First time?</b>Every move has a how-to card with an animation. Open the Moves tab to look them over, or tap "How to do it" during the routine. The coach talks you through each rep, so turn your ringer on.</div></div>`;
  html += `
    <p class="sec">Balance this week · goal 16 s</p>
    <div class="stats">
      <div class="stat ${bl >= 16 ? "lime" : ""}"><b>${bl ? bl.toFixed(1) + " s" : "–"}</b><span>Left leg, best</span></div>
      <div class="stat ${br >= 16 ? "lime" : ""}"><b>${br ? br.toFixed(1) + " s" : "–"}</b><span>Right leg, best</span></div>
    </div>
    <a class="card row" href="#/check" style="margin-top:10px;text-decoration:none;color:inherit">
      <div class="grow"><b>Monthly self-check</b><div class="sub" style="font-size:14px">${dueIn <= 0 ? "Due now: see how far you've come" : `Next one ${fmtDay(due)} (in ${dueIn} day${dueIn === 1 ? "" : "s"})`}</div></div>
      ${dueIn <= 0 ? '<span class="pill warn">Due</span>' : ""}${ICON.chev}
    </a>
    <p class="sec">Today's moves</p>
    <div class="mlist">${MOVES.map((mv, i) => `
      <a class="mrow" href="#/moves/${mv.id}"><span class="n">${i + 1}</span><span class="fig">${figSVG(mv.id)}</span>
      <span class="grow"><div class="nm">${esc(mv.name)}</div><div class="ds">${esc(mv.dose)}</div></span>${ICON.chev}</a>`).join("")}
    </div>`;
  $("#view").innerHTML = html;
  $("#go").onclick = () => openPlayer();
}

function viewMoves() {
  setTab("moves");
  $("#view").innerHTML = `
    <p class="eyebrow">Learn the moves</p>
    <h1 class="title">Moves</h1>
    <p class="sub" style="margin:-8px 0 16px">Tap any move for step-by-step instructions and why it's in your routine.</p>
    <div class="mlist">${MOVES.map((mv, i) => `
      <a class="mrow" href="#/moves/${mv.id}"><span class="n">${i + 1}</span><span class="fig">${figSVG(mv.id)}</span>
      <span class="grow"><div class="nm">${esc(mv.name)}</div><div class="ds">${esc(mv.short)} · ${esc(mv.dose)}</div></span>${ICON.chev}</a>`).join("")}
    </div>
    <p class="sec">Your screen</p>
    <div class="card"><p class="sub" style="margin-bottom:8px">${esc(SCREEN.label)} · Fitness Handicap ${SCREEN.handicap}</p>
      <ul style="margin:0;padding-left:18px;line-height:1.6;font-size:15px">${SCREEN.limits.map(l => `<li>${esc(l)}</li>`).join("")}</ul>
      <p class="sub" style="margin-top:10px">Strong: ${SCREEN.strengths.join(", ").toLowerCase()}.</p>
    </div>`;
}

function howToHTML(mv) {
  return `
    <ol class="steps">${mv.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
    <div class="note feel"><div><b>Feel it</b>${esc(mv.feel)}</div></div>
    <div class="note avoid"><div><b>Avoid</b>${esc(mv.avoid)}</div></div>`;
}

function viewMove(id) {
  setTab("moves");
  const mv = MOVES.find(m => m.id === id); if (!mv) return viewMoves();
  const i = MOVES.indexOf(mv);
  $("#view").innerHTML = `
    <a class="back" href="#/moves">${ICON.back} Moves</a>
    <p class="eyebrow">Move ${i + 1} of 9 · ${esc(mv.short)}</p>
    <h1 class="title" style="margin-bottom:10px">${esc(mv.name)}</h1>
    <div class="pmeta" style="margin-bottom:14px"><span class="pill">${esc(mv.dose)}</span>${mv.sides === "both" ? '<span class="pill grey">Both sides</span>' : ""}</div>
    <div class="figbox">${figSVG(mv.id)}<div class="figcap">${FIGCAP[mv.fig]}${mv.sides === "both" ? " · shown on one side" : ""}</div></div>
    <div class="note why" style="margin-top:12px"><div><b>Why it's in your routine</b>${esc(mv.why)}</div></div>
    <p class="sec">How to do it</p>
    ${howToHTML(mv)}
    <a class="btn secondary" style="margin-top:16px;text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(mv.video)}" target="_blank" rel="noopener">Watch videos on YouTube</a>
    <div class="row" style="margin-top:10px">
      ${i > 0 ? `<a class="btn ghost" href="#/moves/${MOVES[i - 1].id}" style="text-decoration:none">‹ ${esc(MOVES[i - 1].name)}</a>` : '<span class="grow"></span>'}
      ${i < 8 ? `<a class="btn ghost" href="#/moves/${MOVES[i + 1].id}" style="text-decoration:none">${esc(MOVES[i + 1].name)} ›</a>` : ""}
    </div>`;
}

/* Self-check fields: options run worst to best; base = index on the Dec 9 screen. */
const CHECKS = [
  { id: "toe", name: "Toe touch", how: "Feet together, knees straight, bend down slowly. Where do your fingertips reach?", opts: ["Knees", "Shins", "Ankles", "Toes", "Palms flat"], base: 1, baseText: "Failed" },
  { id: "ohs", name: "Overhead squat with a club", how: "Hold a club overhead, arms straight, and squat as deep as you can with heels down.", opts: ["Club falls forward", "Partway down", "Full squat"], base: 0, baseText: "Only without club" },
  { id: "rotR", name: "Seated rotation, to the right", how: "Sit on a chair, club across the front of your shoulders. Turn right without moving your hips.", opts: ["Under 45°", "About 45°", "About 60°", "75° or more"], base: 1, baseText: "45°" },
  { id: "rotL", name: "Seated rotation, to the left", how: "Same as above, turning left.", opts: ["Under 45°", "About 45°", "About 60°", "75° or more"], base: 1, baseText: "45°" },
  { id: "lat", name: "Lats: arms overhead at a wall", how: "Back flat against a wall, low back touching. Raise straight arms overhead. Do your thumbs reach the wall?", opts: ["Well off the wall", "Almost", "Touch the wall"], base: 0, baseText: "120–170°" },
  { id: "erR", name: "Right shoulder turning out", how: "Upper arm out to the side at shoulder height, elbow bent 90° (hand up). Rotate the hand back. Where does the forearm stop?", opts: ["Short of straight up", "Straight up (90°)", "Past straight up"], base: 0, baseText: "Under 90°" },
  { id: "erL", name: "Left shoulder turning out", how: "Same as above with the left arm.", opts: ["Short of straight up", "Straight up (90°)", "Past straight up"], base: 0, baseText: "Under 90°" },
  { id: "pelvis", name: "Pelvic tilts in golf posture", how: "In posture, tip your pelvis forward and back without moving your chest.", opts: ["Can't separate", "Some control", "Smooth both ways"], base: 0, baseText: "Poor" },
  { id: "hipR", name: "Right hip (backswing)", how: "In the 90/90 position, how does turning into the right hip feel?", opts: ["Tight", "Better", "Easy"], base: 0, baseText: "Limited" },
  { id: "hipL", name: "Left hip (downswing)", how: "In the 90/90 position, how does turning into the left hip feel?", opts: ["Tight", "Better", "Easy"], base: 0, baseText: "Limited" }
];

function viewProgress() {
  setTab("progress");
  const m = dayMap(), t = today();
  const done = db.sessions.filter(s => s.done);
  const month = t.slice(0, 7);
  // calendar: 12 weeks, Monday first
  const thisMon = addDays(new Date(), -((new Date().getDay() + 6) % 7));
  const start = addDays(thisMon, -77);
  let cal = "";
  for (let i = 0; i < 84; i++) {
    const ds = dstr(addDays(start, i));
    cal += `<i class="${ds > t ? "future" : (m[ds] || "")}${ds === t ? " today" : ""}" title="${ds}"></i>`;
  }
  const lc = lastCheck();
  const rows = CHECKS.map(c => {
    const v = lc ? lc[c.id] : null, up = v != null && v > c.base;
    return `<tr><td>${esc(c.name)}</td><td>${esc(c.baseText)}</td><td class="${up ? "up" : ""}">${v == null ? "–" : esc(c.opts[v]) + (up ? " ↑" : "")}</td></tr>`;
  }).join("");
  const balRow = side => { const v = lc && lc.bal ? lc.bal[side] : null; return `<tr><td>Balance, eyes closed, ${side === "L" ? "left" : "right"}</td><td>0–5 s</td><td class="${v > 5 ? "up" : ""}">${v == null ? "–" : v + " s" + (v > 5 ? " ↑" : "")}</td></tr>`; };
  const feelings = db.sessions.filter(s => s.feel || s.note).slice(-8).reverse();
  const FEEL = { good: "Felt good", tight: "Felt tight", hurt: "Something hurt" };
  $("#view").innerHTML = `
    <p class="eyebrow">Your progress</p>
    <h1 class="title">Progress</h1>
    <div class="stats">
      <div class="stat lime"><b>${streakNow()}</b><span>Current streak</span></div>
      <div class="stat"><b>${streakBest()}</b><span>Best streak</span></div>
      <div class="stat"><b>${done.length}</b><span>Routines done</span></div>
      <div class="stat"><b>${done.filter(s => s.date.startsWith(month)).length}</b><span>This month</span></div>
    </div>
    <p class="sec">Last 12 weeks</p>
    <div class="card"><div class="cal">${cal}</div>
      <div class="legend"><span><i style="background:var(--lime)"></i>Done</span><span><i style="background:#4b5f22"></i>Partly</span><span><i style="background:var(--card2)"></i>Missed</span></div></div>
    <p class="sec">Balance, eyes closed</p>
    <div class="card chart">${balanceChart()}</div>
    <div class="row" style="justify-content:space-between;margin:14px 2px 10px"><p class="sec" style="margin:0">Self-check vs. your screen</p></div>
    <div class="card">
      <table class="cmp"><tr><th></th><th>Dec 9</th><th>${lc ? fmtDay(lc.date) : "Latest"}</th></tr>${balRow("L")}${balRow("R")}${rows}</table>
      <a class="btn secondary" href="#/check" style="margin-top:12px;text-decoration:none">${lc ? "Do a new self-check" : "Do your first self-check"}</a>
      <p class="sub" style="text-align:center;margin-top:8px;font-size:13px">Next one due ${fmtDay(checkDue())}. Every 4 weeks.</p>
    </div>
    ${feelings.length ? `<p class="sec">How it felt</p><div class="card log">${feelings.map(s => `
      <div class="row"><span style="width:58px;color:var(--muted)">${fmtDay(s.date)}</span><div class="grow">
      ${s.feel ? `<b style="color:${s.feel === "hurt" ? "var(--danger)" : s.feel === "tight" ? "var(--warn)" : "var(--lime)"}">${FEEL[s.feel]}</b>` : ""}
      ${s.hurt && s.hurt.length ? `<div class="sub" style="font-size:13px">${s.hurt.map(h => esc((MOVES.find(m => m.id === h) || {}).name)).join(", ")}</div>` : ""}
      ${s.note ? `<div style="margin-top:2px">${esc(s.note)}</div>` : ""}</div></div>`).join("")}</div>` : ""}`;
}

function balanceChart() {
  const byDate = {};
  for (const b of db.balance) { byDate[b.date] = byDate[b.date] || {}; byDate[b.date][b.side] = Math.max(byDate[b.date][b.side] || 0, b.best); }
  const dates = Object.keys(byDate).sort().slice(-30);
  if (!dates.length) return '<p class="sub" style="padding:10px 0;text-align:center">Your balance times will chart here after your first routine.</p>';
  const W = 320, H = 170, l = 26, r = 8, tp = 10, bt = 22;
  const maxY = Math.max(20, ...dates.flatMap(d => [byDate[d].L || 0, byDate[d].R || 0])) + 2;
  const x = i => dates.length === 1 ? (l + W - r) / 2 : l + i * (W - l - r) / (dates.length - 1);
  const y = v => tp + (H - tp - bt) * (1 - v / maxY);
  let s = `<svg viewBox="0 0 ${W} ${H}">`;
  for (const v of [0, 10, 20, 30].filter(v => v <= maxY)) s += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="#2c3036"/><text x="${l - 6}" y="${y(v) + 3}" text-anchor="end">${v}</text>`;
  s += `<line x1="${l}" x2="${W - r}" y1="${y(16)}" y2="${y(16)}" stroke="#b5e550" stroke-dasharray="4 4" opacity=".7"/><text x="${W - r}" y="${y(16) - 4}" text-anchor="end" style="fill:#b5e550">goal 16 s</text>`;
  for (const [side, col] of [["L", "#b5e550"], ["R", "#8fd3ff"]]) {
    const pts = dates.map((d, i) => byDate[d][side] != null ? [x(i), y(byDate[d][side])] : null).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`;
    s += pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${col}"/>`).join("");
  }
  s += `<text x="${l}" y="${H - 6}">${fmtDay(dates[0])}</text>`;
  if (dates.length > 1) s += `<text x="${W - r}" y="${H - 6}" text-anchor="end">${fmtDay(dates[dates.length - 1])}</text>`;
  s += "</svg>";
  return s + '<div class="legend"><span><i style="background:#b5e550"></i>Left leg</span><span><i style="background:#8fd3ff"></i>Right leg</span></div>';
}

function viewCheck() {
  setTab("progress");
  const prev = lastCheck();
  const form = { bal: { L: balanceBest("L", 7) || "", R: balanceBest("R", 7) || "" } };
  $("#view").innerHTML = `
    <a class="back" href="#/progress">${ICON.back} Progress</a>
    <p class="eyebrow">Every 4 weeks</p>
    <h1 class="title" style="margin-bottom:8px">Self-check</h1>
    <p class="sub" style="margin-bottom:20px">Quick versions of the tests from your screen. Answer honestly: this is how you'll see progress. Skip any you can't do today.</p>
    <div class="field"><span class="lab">Single-leg balance, eyes closed</span>
      <div class="hint">Best time in seconds. Filled in from this week's routines; change it if you test again now.</div>
      <div class="numin"><label>Left <input id="balL" type="number" inputmode="decimal" min="0" max="120" step="0.1" value="${form.bal.L}"></label>
      <label>Right <input id="balR" type="number" inputmode="decimal" min="0" max="120" step="0.1" value="${form.bal.R}"></label></div></div>
    ${CHECKS.map(c => `<div class="field"><span class="lab">${esc(c.name)}</span><div class="hint">${esc(c.how)}${prev && prev[c.id] != null ? ` Last time: ${esc(c.opts[prev[c.id]])}.` : ""}</div>
      <div class="seg" data-id="${c.id}">${c.opts.map((o, i) => `<button data-v="${i}">${esc(o)}</button>`).join("")}</div></div>`).join("")}
    <div class="field"><label for="cnote">Notes</label><textarea id="cnote" placeholder="Anything that felt different"></textarea></div>
    <button class="btn primary" id="savecheck">Save self-check</button>`;
  document.querySelectorAll(".seg").forEach(seg => seg.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    const on = b.classList.contains("on");
    seg.querySelectorAll("button").forEach(x => x.classList.remove("on"));
    if (!on) b.classList.add("on");
  });
  $("#savecheck").onclick = () => {
    const rec = { date: today(), bal: {} };
    const n = v => v === "" ? null : Math.round(parseFloat(v) * 10) / 10;
    rec.bal.L = n($("#balL").value); rec.bal.R = n($("#balR").value);
    document.querySelectorAll(".seg").forEach(seg => { const on = seg.querySelector(".on"); rec[seg.dataset.id] = on ? Number(on.dataset.v) : null; });
    rec.note = $("#cnote").value.trim();
    db.checks = db.checks.filter(c => c.date !== rec.date); db.checks.push(rec); save();
    toast("Self-check saved"); location.hash = "#/progress";
  };
}

function viewSettings() {
  setTab("settings");
  const st = db.settings;
  const sw = (k, t, h) => `<div class="toggle"><div><div class="t">${t}</div>${h ? `<div class="h">${h}</div>` : ""}</div><button class="switch ${st[k] ? "on" : ""}" data-k="${k}" role="switch" aria-checked="${!!st[k]}" aria-label="${t}"></button></div>`;
  const seg = (k, opts) => `<div class="seg" data-k="${k}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(st[k]) === String(v) ? "on" : ""}">${l}</button>`).join("")}</div>`;
  $("#view").innerHTML = `
    <p class="eyebrow">Daily 15</p>
    <h1 class="title">Settings</h1>
    <div class="card">
      ${sw("voice", "Voice coach", "Announces each move and counts your reps out loud.")}
      ${sw("coach", "Count reps for me", "Starts counting by itself after the get-ready countdown. Off: tap +1 yourself.")}
      ${sw("beeps", "Beeps", "Short tones for countdowns. Your ringer needs to be on.")}
    </div>
    <p class="sec">Rep speed</p><div class="card">${seg("pace", [[1.25, "Slower"], [1, "Normal"], [0.8, "Faster"]])}</div>
    <p class="sec">Get-ready time between moves</p><div class="card">${seg("getReady", [[5, "5 s"], [10, "10 s"], [15, "15 s"], [20, "20 s"]])}</div>
    <p class="sec">Balance level</p><div class="card">${seg("level", [["open", "Eyes open"], ["closed", "Eyes closed"], ["pillow", "Eyes closed on a pillow"]])}
      <p class="sub" style="font-size:13px;margin-top:10px">Eyes closed is your test. Drop to eyes open if you need to; move to the pillow once you're holding 16+ seconds.</p></div>
    <p class="sec">Daily reminder</p>
    <div class="card">
      <div class="row"><span class="grow">Time</span><input type="time" id="remind" value="${esc(st.remind)}"></div>
      <button class="btn secondary" id="addcal" style="margin-top:12px">Add a daily reminder to Calendar</button>
      <p class="sub" style="font-size:13px;margin-top:8px">Adds a repeating 15-minute event with an alert. If nothing happens, ask Siri: "Remind me every day at 7 AM to do Daily 15."</p>
    </div>
    <p class="sec">Your data</p>
    <div class="card">
      <p class="sub" style="font-size:14px;margin-bottom:12px">Your history is saved on this phone only. Save a backup now and then (to Files or iCloud Drive).</p>
      <div class="row"><button class="btn secondary small grow" id="export">Save backup</button><button class="btn secondary small grow" id="import">Restore backup</button></div>
      <input type="file" id="importfile" accept="application/json,.json" hidden>
    </div>
    <p class="sec">About</p>
    <div class="card"><p class="sub" style="font-size:14px">Built from your ${esc(SCREEN.label)} (Fitness Handicap ${SCREEN.handicap}). Check any changes to the routine with your TPI provider first. Stop any move that causes sharp pain.</p></div>`;
  document.querySelectorAll(".switch").forEach(b => b.onclick = () => { const k = b.dataset.k; st[k] = !st[k]; save(); b.classList.toggle("on", st[k]); b.setAttribute("aria-checked", st[k]); });
  document.querySelectorAll(".seg[data-k]").forEach(s => s.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    const k = s.dataset.k, v = b.dataset.v; st[k] = isNaN(Number(v)) ? v : Number(v); save();
    s.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });
  $("#remind").onchange = e => { st.remind = e.target.value || "07:00"; save(); };
  $("#addcal").onclick = addReminder;
  $("#export").onclick = exportData;
  $("#import").onclick = () => $("#importfile").click();
  $("#importfile").onchange = importData;
}

function addReminder() {
  const [h, mi] = (db.settings.remind || "07:00").split(":");
  const d = addDays(new Date(), 1), n = new Date();
  const start = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${h}${mi}00`;
  const stamp = n.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const url = location.href.split("#")[0];
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daily 15//EN", "BEGIN:VEVENT", `UID:daily15-${Date.now()}`, `DTSTAMP:${stamp}`,
    `DTSTART:${start}`, "DURATION:PT15M", "RRULE:FREQ=DAILY", "SUMMARY:Daily 15", "DESCRIPTION:Open Daily 15 and press Start.", `URL:${url}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Time for Daily 15", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
  a.download = "Daily15-reminder.ics";
  document.body.appendChild(a); a.click(); a.remove();
}
async function exportData() {
  const text = JSON.stringify(db, null, 1), name = `Daily15-backup-${today()}.json`;
  try {
    const file = new File([text], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Daily 15 backup" }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
function importData(e) {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => {
    const d = JSON.parse(t);
    if (!d || !Array.isArray(d.sessions)) throw new Error("bad");
    if (!confirm(`Restore this backup? It has ${d.sessions.length} routines and replaces what's on this phone.`)) return;
    localStorage.setItem(KEY, JSON.stringify(d)); db = load(); toast("Backup restored"); route();
  }).catch(() => toast("That file isn't a Daily 15 backup"));
  e.target.value = "";
}

/* ---------- Player ---------- */
const PL = { open: false };
function buildSteps() {
  const out = [];
  for (const m of MOVES) { if (m.sides === "both") out.push({ m, side: "R" }, { m, side: "L" }); else out.push({ m, side: null }); }
  return out;
}
function openPlayer() {
  unlockAudio();
  Object.assign(PL, { open: true, steps: buildSteps(), i: 0, mode: "upnext", timer: null, session: { id: Date.now(), date: today(), started: new Date().toISOString(), done: false, moves: [] }, saved: false });
  const p = $("#player"); p.hidden = false; document.body.style.overflow = "hidden";
  wake(true);
  upNext();
}
function closePlayer(confirmFirst) {
  if (confirmFirst && PL.mode !== "finish") {
    const n = PL.session.moves.length;
    if (!confirm(n ? `End the routine? The ${n} move${n === 1 ? "" : "s"} you finished will be saved.` : "End the routine?")) return;
  }
  stopTimers(); if ("speechSynthesis" in window) speechSynthesis.cancel();
  PL.open = false; $("#player").hidden = true; $("#player").innerHTML = ""; document.body.style.overflow = "";
  wake(false); route();
}
function stopTimers() { clearInterval(PL.timer); PL.timer = null; PL.running = false; }
function markDone(m) {
  if (!PL.session.moves.includes(m.id)) PL.session.moves.push(m.id);
  if (!PL.saved) { db.sessions.push(PL.session); PL.saved = true; }
  save();
}
function stepIsLastOfMove() { const s = PL.steps[PL.i], n = PL.steps[PL.i + 1]; return !n || n.m !== s.m; }
function progressPct() { return Math.round((PL.i / PL.steps.length) * 100); }
function moveNo(m) { return MOVES.indexOf(m) + 1; }

function shell(inner) {
  const s = PL.steps[PL.i];
  $("#player").innerHTML = `
    <div class="ptop"><button class="x" id="px" aria-label="End routine">${ICON.x}</button>
      <div class="pbar"><i style="width:${progressPct()}%"></i></div><div class="pcount">${s ? moveNo(s.m) + " of 9" : ""}</div></div>
    <div class="pbody">${inner}</div>`;
  $("#px").onclick = () => closePlayer(true);
}

function upNext() {
  stopTimers();
  const s = PL.steps[PL.i]; if (!s) return finish();
  const prev = PL.steps[PL.i - 1], sameMove = prev && prev.m === s.m;
  let secs = sameMove ? 5 : db.settings.getReady + (s.m.id === "lats" ? 5 : 0);
  PL.mode = "upnext";
  shell(`
    <div><p class="eyebrow">${sameMove ? "Switch sides" : PL.i === 0 ? "First up" : "Up next"}</p>
      <div class="pname">${esc(s.m.name)}</div>
      <div class="pmeta"><span class="pill">${esc(s.m.dose)}</span>${s.side ? `<span class="pill grey">${esc(sideLabel(s.m, s.side))}</span>` : ""}</div></div>
    <div class="pfig">${figSVG(s.m.id, s.side === "L")}</div>
    <p style="font-size:17px;line-height:1.45">${esc(sameMove ? "Same move, other side." : s.m.setup)}</p>
    <div class="upnext"><div class="big" id="cd">${secs}</div><p class="sub" style="text-align:center">${db.settings.coach || s.m.balance ? "Get into position" : "Get into position, then start"}</p></div>
    <button class="btn primary" id="startnow">${ICON.play} Start now</button>
    <div class="row"><button class="btn ghost grow" id="hold">${ICON.pause} Wait</button><button class="btn ghost grow" id="skip">Skip move</button></div>
    <details class="howto"><summary>How to do it <span>＋</span></summary>${howToHTML(s.m)}</details>`);
  const label = sideLabel(s.m, s.side);
  say(sameMove ? `Switch sides. ${label}.` : `${PL.i === 0 ? "First" : "Next"}: ${s.m.name}. ${label ? label + ". " : ""}${s.m.setup}`);
  let paused = false;
  PL.timer = setInterval(() => {
    if (paused) return;
    secs--; const cd = $("#cd"); if (cd) cd.textContent = Math.max(secs, 0);
    if (secs <= 3 && secs > 0) beep(660, 0.1);
    if (secs <= 0) { stopTimers(); work(true); }
  }, 1000);
  $("#startnow").onclick = () => { stopTimers(); work(true); };
  $("#hold").onclick = e => {
    paused = !paused;
    e.currentTarget.innerHTML = paused ? `${ICON.play} Resume countdown` : `${ICON.pause} Wait`;
    if (paused && "speechSynthesis" in window) speechSynthesis.cancel();
  };
  $("#skip").onclick = () => skipMove();
}
function skipMove() {
  stopTimers();
  const m = PL.steps[PL.i].m;
  while (PL.steps[PL.i] && PL.steps[PL.i].m === m) PL.i++;
  upNext();
}

function work(auto) {
  const s = PL.steps[PL.i];
  PL.mode = "work";
  if (s.m.balance) return balanceWork();
  PL.rep = 0; PL.ph = 0; PL.running = false; PL.remain = null;
  const m = s.m, target = m.reps;
  const ringC = 2 * Math.PI * 50;
  shell(`
    <div><div class="pname">${esc(m.name)}</div>
      <div class="pmeta"><span class="pill">${esc(m.dose)}</span>${s.side ? `<span class="pill grey">${esc(sideLabel(m, s.side))}</span>` : ""}</div></div>
    <div class="pfig">${figSVG(m.id, s.side === "L")}</div>
    <div class="coach">
      <div class="grow"><div class="phase idle" id="phase">${db.settings.coach ? "Ready" : "Count your reps"}</div><div class="secs" id="secs"></div></div>
      <div class="repring"><svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="50" fill="none" stroke="#23272c" stroke-width="9"/>
        <circle id="ring" cx="56" cy="56" r="50" fill="none" stroke="#b5e550" stroke-width="9" stroke-linecap="round" stroke-dasharray="${ringC}" stroke-dashoffset="${ringC}"/></svg>
        <div class="lbl"><b id="repn">0</b><span>of ${target} ${m.hold ? "holds" : "reps"}</span></div></div>
    </div>
    <div class="pctrl"><button class="round" id="minus" aria-label="One fewer rep">−</button>
      <button class="btn primary" id="toggle">${db.settings.coach ? ICON.play + " Start counting" : "+1 rep"}</button>
      <button class="round" id="plus" aria-label="One more rep">+</button></div>
    <button class="btn secondary" id="done">${ICON.next} ${stepIsLastOfMove() ? "Done, next move" : "Done, other side"}</button>
    <details class="howto"><summary>How to do it <span>＋</span></summary>${howToHTML(m)}</details>`);
  const ui = () => {
    $("#repn").textContent = PL.rep;
    $("#ring").setAttribute("stroke-dashoffset", ringC * (1 - Math.min(PL.rep / target, 1)));
  };
  const setToggle = () => { $("#toggle").innerHTML = !db.settings.coach ? "+1 rep" : PL.running ? `${ICON.pause} Pause` : `${ICON.play} ${PL.rep || PL.ph ? "Resume" : "Start counting"}`; };
  const phases = m.phases;
  const startPhase = () => {
    const ph = phases[PL.ph];
    const dur = ph.sec * db.settings.pace * 1000;
    PL.phEnd = Date.now() + dur; PL.phDur = dur; PL.lastBeep = null;
    let word = ph.say;
    if (m.sides === "alternate" && PL.ph === 0) word += PL.rep % 2 === 0 ? " right arm" : " left arm";
    if (PL.ph === 0 && PL.rep > 0) word = (PL.rep === target - 1 ? "Last one. " : `${PL.rep + 1}. `) + word;
    say(word);
    const el = $("#phase"); el.classList.remove("idle"); el.textContent = ph.say + (m.sides === "alternate" && PL.ph === 0 ? (PL.rep % 2 === 0 ? " · right arm" : " · left arm") : "");
  };
  const complete = () => {
    if (PL.mode !== "work") return;
    stopTimers(); ui();
    if (stepIsLastOfMove()) markDone(m);
    const nextIsSame = !stepIsLastOfMove();
    say(nextIsSame ? "Good. Switch sides." : "Done. Nice work.");
    beep(990, 0.18);
    PL.i++;
    PL.mode = "between";
    setTimeout(() => { if (PL.open && PL.mode === "between") upNext(); }, 1600);
  };
  const tick = () => {
    if (!PL.running) return;
    const now = Date.now(), left = PL.phEnd - now;
    if (phases[PL.ph].sec >= 6) {
      const s2 = Math.ceil(left / 1000); $("#secs").textContent = `${Math.max(s2, 0)} s`;
      if (s2 <= 3 && s2 > 0 && PL.lastBeep !== s2) { PL.lastBeep = s2; beep(660, 0.08); }
    } else $("#secs").textContent = "";
    if (left <= 0) {
      PL.ph++;
      if (PL.ph >= phases.length) { PL.ph = 0; PL.rep++; ui(); if (PL.rep >= target) return complete(); }
      startPhase();
    }
  };
  const start = () => {
    PL.running = true;
    if (PL.remain != null) { PL.phEnd = Date.now() + PL.remain; PL.remain = null; say("Go"); }
    else startPhase();
    clearInterval(PL.timer); PL.timer = setInterval(tick, 100); setToggle();
  };
  const pause = () => { PL.remain = Math.max(PL.phEnd - Date.now(), 0); stopTimers(); $("#phase").textContent = "Paused"; $("#phase").classList.add("idle"); $("#secs").textContent = ""; say("Paused"); setToggle(); };
  $("#toggle").onclick = () => {
    if (!db.settings.coach) { PL.rep++; ui(); if (PL.rep >= target) complete(); return; }
    PL.running ? pause() : start();
  };
  $("#plus").onclick = () => { PL.rep = Math.min(PL.rep + 1, target); ui(); if (PL.rep >= target) complete(); };
  $("#minus").onclick = () => { PL.rep = Math.max(PL.rep - 1, 0); ui(); };
  $("#done").onclick = complete;
  if (auto && db.settings.coach) start();
}

function balanceWork() {
  const s = PL.steps[PL.i], m = s.m, level = db.settings.level;
  const eyes = level === "open" ? "Eyes open" : level === "pillow" ? "Eyes closed, on a pillow" : "Eyes closed";
  const B = PL.bal = { attempts: [], legStart: null, running: false, t0: 0, said: 0 };
  const LEG_MS = 60000;
  shell(`
    <div><div class="pname">${esc(m.name)}</div>
      <div class="pmeta"><span class="pill">${esc(sideLabel(m, s.side))}</span><span class="pill grey">${eyes}</span></div></div>
    <button class="tapzone" id="tz"><div class="t" id="tt">0.0</div><div class="h" id="th">Lift your ${s.side === "R" ? "left" : "right"} foot, then tap here to start</div></button>
    <div class="row"><span class="sub grow" id="left">1:00 for this leg</span><span class="sub" id="best"></span></div>
    <div class="attempts" id="att"></div>
    <button class="btn secondary" id="finleg">${ICON.next} ${stepIsLastOfMove() ? "Finish, wrap up" : "Finish this leg"}</button>
    <details class="howto"><summary>How to do it <span>＋</span></summary>${howToHTML(m)}</details>`);
  say(`Lift your ${s.side === "R" ? "left" : "right"} foot. Tap the screen to start${level === "open" ? "" : ", then close your eyes"}.`);
  const best = () => B.attempts.reduce((a, b) => Math.max(a, b), 0);
  const paint = () => {
    $("#att").innerHTML = B.attempts.map(a => `<span class="pill ${a >= 16 ? "" : "grey"}">${a.toFixed(1)} s</span>`).join("");
    $("#best").textContent = B.attempts.length ? `Best ${best().toFixed(1)} s` : "";
  };
  const finishLeg = () => {
    if (PL.mode !== "work") return;
    stopTimers();
    if (B.attempts.length) { db.balance.push({ date: today(), side: s.side, best: best(), attempts: B.attempts.slice(), level }); save(); }
    const last = stepIsLastOfMove();
    if (last) markDone(m);
    say(B.attempts.length ? `Best: ${Math.floor(best())} seconds.${last ? "" : " Switch legs."}` : last ? "" : "Switch legs.");
    PL.i++;
    PL.mode = "between";
    setTimeout(() => { if (PL.open && PL.mode === "between") upNext(); }, 1800);
  };
  const stop = () => {
    const secs = Math.round((Date.now() - B.t0) / 100) / 10;
    B.running = false; B.attempts.push(secs);
    $("#tz").classList.remove("running"); $("#tt").textContent = secs.toFixed(1);
    beep(520, 0.15);
    paint();
    if (Date.now() - B.legStart >= LEG_MS) { $("#th").textContent = "That's the minute"; say(`${Math.floor(secs)} seconds. That's the minute.`); setTimeout(finishLeg, 1500); return; }
    say(`${Math.floor(secs)} seconds${secs >= 16 ? ". Great hold" : ""}`);
    $("#th").textContent = "Tap to try again";
  };
  const tick = () => {
    const now = Date.now();
    if (B.legStart) { const rem = Math.max(0, Math.ceil((LEG_MS - (now - B.legStart)) / 1000)); $("#left").textContent = rem ? `0:${pad(rem)} left for this leg` : "Minute's up: finish this try"; }
    if (!B.running) return;
    const secs = (now - B.t0) / 1000;
    $("#tt").textContent = secs.toFixed(1);
    const whole = Math.floor(secs);
    if (whole > B.said && (whole % 5 === 0 || whole === 16)) { B.said = whole; say(whole === 16 ? "Sixteen. Goal" : String(whole)); }
    if (secs >= 30) { say("Thirty. Great"); stop(); }
  };
  $("#tz").onclick = () => {
    if (PL.mode !== "work") return;
    if (B.running) return stop();
    if (B.legStart && Date.now() - B.legStart >= LEG_MS) return finishLeg();
    B.running = true; B.t0 = Date.now(); B.said = 0; if (!B.legStart) B.legStart = B.t0;
    $("#tz").classList.add("running"); $("#th").textContent = "Tap anywhere when your foot touches down";
    beep(880, 0.12); say(level === "open" ? "Go" : "Eyes closed. Go");
    if (!PL.timer) PL.timer = setInterval(tick, 100);
  };
  $("#finleg").onclick = () => { if (B.running) stop(); finishLeg(); };
}

function finish() {
  stopTimers();
  PL.mode = "finish";
  PL.session.done = true; PL.session.ended = new Date().toISOString();
  if (!PL.saved) { db.sessions.push(PL.session); PL.saved = true; }
  save();
  const st = streakNow();
  say(`Routine done. ${st > 1 ? `That's ${st} days in a row.` : "Great start."}`);
  const sess = PL.session;
  $("#player").innerHTML = `
    <div class="ptop"><button class="x" id="px" aria-label="Close">${ICON.x}</button><div class="pbar"><i style="width:100%"></i></div><div class="pcount">Done</div></div>
    <div class="pbody">
      <div class="bigcheck">${ICON.check}</div>
      <h2 style="text-align:center;font-size:28px">Routine done</h2>
      <p class="sub" style="text-align:center">${st} day streak · ${sess.moves.length} of 9 moves</p>
      <p class="sec">How did it feel?</p>
      <div class="feelbtns">
        <button data-f="good"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.5 2.4 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01"/></svg>Good</button>
        <button data-f="tight"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 15h8M9 9.5h.01M15 9.5h.01"/></svg>Tight</button>
        <button data-f="hurt"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 16c1-1.5 2.4-2 4-2s3 .5 4 2M9 9.5h.01M15 9.5h.01"/></svg>Something hurt</button>
      </div>
      <div id="hurtbox" hidden><p class="sec">Which move?</p><div class="chips">${MOVES.map(m => `<button data-id="${m.id}">${esc(m.name)}</button>`).join("")}</div></div>
      <p class="sec">Note (optional)</p>
      <textarea id="fnote" placeholder="Hips felt looser, left balance better…"></textarea>
      <button class="btn primary" id="fsave" style="margin-top:6px">Save and close</button>
    </div>`;
  const fb = document.querySelectorAll(".feelbtns button");
  fb.forEach(b => b.onclick = () => { fb.forEach(x => x.classList.toggle("on", x === b)); sess.feel = b.dataset.f; $("#hurtbox").hidden = sess.feel !== "hurt"; });
  sess.hurt = [];
  document.querySelectorAll(".chips button").forEach(b => b.onclick = () => {
    b.classList.toggle("on"); const id = b.dataset.id;
    sess.hurt = b.classList.contains("on") ? [...sess.hurt, id] : sess.hurt.filter(x => x !== id);
  });
  const done = () => { sess.note = $("#fnote").value.trim(); if (sess.feel !== "hurt") sess.hurt = []; save(); closePlayer(false); toast("Saved. See you tomorrow"); };
  $("#fsave").onclick = done;
  $("#px").onclick = done;
}

/* ---------- Router ---------- */
function route() {
  if (PL.open) return;
  const [, a, b] = (location.hash.slice(1) || "/").split("/");
  window.scrollTo(0, 0);
  if (a === "moves" && b) viewMove(b);
  else if (a === "moves") viewMoves();
  else if (a === "progress") viewProgress();
  else if (a === "check") viewCheck();
  else if (a === "settings") viewSettings();
  else viewToday();
}
window.addEventListener("hashchange", route);
route();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
