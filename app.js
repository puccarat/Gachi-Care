import { buildPainSentence, matchesQuery } from "./src/sentence.js";

const $ = (sel) => document.querySelector(sel);
const view = $("#view");
const showEl = $("#show");
const toastEl = $("#toast");
const CARD_KEY = "gachi.card.v1";
const SIZE_KEY = "gachi.size.v1";

const state = { tab: "phrases", cat: "all", q: "", part: null, duration: null, severity: null };
let data = null;
let lastFocus = null;
let toastTimer = null;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- storage (always wrapped: it can be unavailable) ---------- */
function load(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: card just won't persist */ }
}
let card = load(CARD_KEY, {});

/* ---------- small helpers ---------- */
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 3200);
}

function speak(text, lang) {
  if (!("speechSynthesis" in window)) { toast("이 기기는 음성 재생을 지원하지 않아요. Audio is not supported on this device."); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.85;
  speechSynthesis.speak(u);
}

function setSize(n) {
  document.body.dataset.size = n;
  document.querySelectorAll(".sizes button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.size === n)));
  save(SIZE_KEY, n);
}

/* ---------- show-to-staff overlay ---------- */
function openShow({ ko, en, rom, who = "patient", emergency = false }) {
  lastFocus = document.activeElement;
  // Patient sentences: staff must read English. Staff sentences: patient must read Korean.
  const big = who === "patient" ? { text: en, lang: "en-US", label: "For the staff / 직원분께" } : { text: ko, lang: "ko-KR", label: "환자분께 / For the patient" };
  const small = who === "patient" ? ko : en;
  showEl.className = "show" + (emergency ? " emergency" : "");
  showEl.dataset.speak = big.text;
  showEl.dataset.lang = big.lang;
  showEl.innerHTML = `
    <div class="msg">
      <p class="lbl">${esc(big.label)}</p>
      <p class="big" lang="${big.lang === "en-US" ? "en" : "ko"}">${esc(big.text)}</p>
      <p class="small" lang="${big.lang === "en-US" ? "ko" : "en"}">${esc(small)}</p>
      ${rom ? `<p class="romline">${esc(rom)}</p>` : ""}
    </div>
    <div class="bar">
      <button type="button" data-act="play-show">듣기 Play</button>
      <button type="button" class="close" data-act="close-show">닫기 Close</button>
    </div>`;
  showEl.hidden = false;
  showEl.querySelector(".close").focus();
}

function openSheet() {
  lastFocus = document.activeElement;
  const listEn = (arr, src) => arr.map((id) => src.find((x) => x.id === id)).filter(Boolean);
  const alls = listEn(card.allergies || [], data.allergies);
  const conds = listEn(card.conditions || [], data.conditions);
  const meds = (card.meds || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const row = (en, ko, body) => (body ? `<div><dt>${esc(en)} / ${esc(ko)}</dt><dd>${body}</dd></div>` : "");
  const items = (arr) => (arr.length ? `<ul>${arr.map((x) => `<li>${esc(x.en)}<small>${esc(x.ko)}</small></li>`).join("")}</ul>` : "");
  const allergyText = [...alls.map((a) => a.en), card.allergyOther].filter(Boolean).join(", ");
  showEl.className = "show";
  showEl.dataset.speak = "";
  showEl.innerHTML = `
    <div class="msg"><div class="sheet">
      <p class="lbl">For the staff / 직원분께</p>
      <h3>Patient information<small style="display:block;font-size:.5em;font-weight:400">환자 정보</small></h3>
      <dl>
        ${row("Name", "이름", esc([card.nameEn, card.nameKo].filter(Boolean).join("  ")))}
        ${row("Birth year", "출생 연도", esc(card.birthYear))}
        ${card.interpreter ? row("Language", "언어", "I need a Korean interpreter<small>한국어 통역이 필요합니다</small>") : ""}
        ${row("Allergies", "알레르기", allergyText ? esc(allergyText) : "")}
        ${row("Health conditions", "건강 상태", items(conds))}
        ${row("Medicines", "복용 중인 약", meds.length ? `<ul>${meds.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : "")}
        ${row("Insurance", "보험", esc(card.insurance))}
        ${row("Emergency contact", "비상 연락처", esc([card.contactName, card.contactRel, card.contactPhone].filter(Boolean).join(", ")))}
      </dl>
    </div></div>
    <div class="bar">
      <button type="button" data-act="print">인쇄 Print</button>
      <button type="button" class="close" data-act="close-show">닫기 Close</button>
    </div>`;
  showEl.hidden = false;
  showEl.querySelector(".close").focus();
}

function closeShow() {
  showEl.hidden = true;
  speechSynthesis?.cancel?.();
  lastFocus?.focus?.();
}

/* ---------- views ---------- */
function phraseRow(p) {
  const staff = p.who === "staff";
  return `<li class="row ${staff ? "staff" : ""}">
    <span class="who">${staff ? "직원이 말해요 (Staff says)" : "내가 말해요 (I say)"}</span>
    <span class="ko" lang="ko">${esc(p.ko)}</span>
    <span class="en" lang="en">${esc(p.en)}</span>
    <span class="rom">${esc(p.rom)}</span>
    <span class="acts">
      <button type="button" class="btn" data-act="show" data-id="${esc(p.id)}">보여주기 Show</button>
      <button type="button" class="btn ghost" data-act="play" data-id="${esc(p.id)}">듣기 Play</button>
    </span>
  </li>`;
}

function renderPhrases() {
  const list = data.phrases.filter((p) => (state.cat === "all" || p.cat === state.cat) && matchesQuery(state.q, p));
  view.innerHTML = `
    <h2>문구 <small>Phrases</small></h2>
    <p class="sub">문구를 눌러 화면을 직원에게 보여주세요. Tap Show to hold your screen up to the staff.</p>
    <div class="quick" role="group" aria-label="빠른 대답 Quick answers">
      ${data.replies.map((r) => `<button type="button" data-act="reply" data-id="${r.id}"><b>${esc(r.ko)}</b><span>${esc(r.en)}</span></button>`).join("")}
    </div>
    <input class="search" id="q" type="search" value="${esc(state.q)}" placeholder="찾기 Search (한국어 / English)" aria-label="찾기 Search">
    <div class="chips" role="group" aria-label="분류 Category">
      <button type="button" class="chip" data-act="cat" data-id="all" aria-pressed="${state.cat === "all"}">전체<small>All</small></button>
      ${data.categories.map((c) => `<button type="button" class="chip" data-act="cat" data-id="${c.id}" aria-pressed="${state.cat === c.id}">${esc(c.ko)}<small>${esc(c.en)}</small></button>`).join("")}
    </div>
    <ul class="rows" id="rows">${list.length ? list.map(phraseRow).join("") : `<li class="empty">찾는 문구가 없어요. No matching phrases.</li>`}</ul>`;
}

function updateRowsOnly() {
  // Keep the search box focused while typing: only swap the list.
  const list = data.phrases.filter((p) => (state.cat === "all" || p.cat === state.cat) && matchesQuery(state.q, p));
  $("#rows").innerHTML = list.length ? list.map(phraseRow).join("") : `<li class="empty">찾는 문구가 없어요. No matching phrases.</li>`;
}

function renderSymptoms() {
  const sentence = buildPainSentence({ part: state.part, duration: state.duration, severity: state.severity }, data);
  const pick = (key, id) => `aria-pressed="${state[key] === id}" data-act="pick" data-key="${key}" data-id="${id}"`;
  const others = data.phrases.filter((p) => p.cat === "symptoms" && p.who === "patient");
  view.innerHTML = `
    <h2>어디가 아파요? <small>Where does it hurt?</small></h2>
    <p class="sub">세 가지를 고르면 문장이 만들어져요. Pick three things and a sentence is built for you.</p>
    <fieldset class="step"><legend>1. 아픈 곳 <small>Where</small></legend>
      <div class="grid">${data.bodyParts.map((p) => `<button type="button" class="opt" ${pick("part", p.id)}><b>${esc(p.ko)}</b><small>${esc(p.en)}</small></button>`).join("")}</div></fieldset>
    <fieldset class="step"><legend>2. 언제부터 <small>Since when</small></legend>
      <div class="grid">${data.durations.map((d) => `<button type="button" class="opt" ${pick("duration", d.id)}><b>${esc(d.ko)}</b><small>${esc(d.en)}</small></button>`).join("")}</div></fieldset>
    <fieldset class="step"><legend>3. 얼마나 아파요? <small>How bad (1 = a little, 10 = worst)</small></legend>
      <div class="grid nums">${data.severity.map((s) => `<button type="button" class="opt" aria-pressed="${state.severity === s.n}" data-act="pick" data-key="severity" data-id="${s.n}"><b>${s.n}</b></button>`).join("")}</div></fieldset>
    ${sentence ? `<section class="result" aria-live="polite">
        <p class="ko" lang="ko">${esc(sentence.ko)}</p><p lang="en">${esc(sentence.en)}</p><p class="rom">${esc(sentence.rom)}</p>
        <div class="acts"><button type="button" class="btn" data-act="show-pain">보여주기 Show</button><button type="button" class="btn ghost" data-act="play-pain">듣기 Play</button></div>
      </section>` : `<p class="note">위 세 가지를 모두 고르세요. Choose all three above.</p>`}
    <h2>다른 증상 <small>Other symptoms</small></h2>
    <ul class="rows">${others.map(phraseRow).join("")}</ul>`;
}

const CHECK = (name, items, selected) => items.map((i) => `<label class="check"><input type="checkbox" name="${name}" value="${i.id}" ${selected.includes(i.id) ? "checked" : ""}><span>${esc(i.ko)}</span><small>${esc(i.en)}</small></label>`).join("");

function renderCard() {
  const c = card;
  view.innerHTML = `
    <h2>내 정보 <small>My card</small></h2>
    <p class="sub">이 정보는 이 기기에만 저장돼요. Saved only on this device. Nothing is sent anywhere.</p>
    <form class="form" id="cardform" autocomplete="off">
      <div class="field"><label for="nameEn">이름 (영문) <small>Name in English</small></label><input type="text" id="nameEn" name="nameEn" value="${esc(c.nameEn)}"></div>
      <div class="field"><label for="nameKo">이름 (한글) <small>Name in Korean</small></label><input type="text" id="nameKo" name="nameKo" value="${esc(c.nameKo)}" lang="ko"></div>
      <div class="field"><label for="birthYear">태어난 해 <small>Birth year</small></label><input type="number" inputmode="numeric" id="birthYear" name="birthYear" min="1900" max="2100" value="${esc(c.birthYear)}"></div>
      <div class="field"><div class="checks"><label class="check"><input type="checkbox" name="interpreter" ${c.interpreter ? "checked" : ""}><span>한국어 통역이 필요해요</span><small>I need a Korean interpreter</small></label></div></div>
      <div class="field"><span class="lab">알레르기 <small>Allergies</small></span><div class="checks">${CHECK("allergies", data.allergies, c.allergies || [])}</div></div>
      <div class="field"><label for="allergyOther">다른 알레르기 <small>Other allergies</small></label><input type="text" id="allergyOther" name="allergyOther" value="${esc(c.allergyOther)}"></div>
      <div class="field"><span class="lab">건강 상태 <small>Health conditions</small></span><div class="checks">${CHECK("conditions", data.conditions, c.conditions || [])}</div></div>
      <div class="field"><label for="meds">복용 중인 약 <small>Medicines, one per line</small></label><textarea id="meds" name="meds" rows="4">${esc(c.meds)}</textarea></div>
      <div class="field"><label for="insurance">보험 <small>Insurance name</small></label><input type="text" id="insurance" name="insurance" value="${esc(c.insurance)}"></div>
      <div class="field"><label for="contactName">비상 연락처 이름 <small>Emergency contact name</small></label><input type="text" id="contactName" name="contactName" value="${esc(c.contactName)}"></div>
      <div class="field"><label for="contactRel">관계 <small>Relationship</small></label><input type="text" id="contactRel" name="contactRel" value="${esc(c.contactRel)}"></div>
      <div class="field"><label for="contactPhone">전화번호 <small>Phone</small></label><input type="tel" id="contactPhone" name="contactPhone" value="${esc(c.contactPhone)}"></div>
      <button type="button" class="btn big" data-act="show-card">직원에게 보여주기 Show to staff</button>
      <button type="button" class="btn ghost" data-act="clear-card">모두 지우기 Clear everything</button>
    </form>
    <p class="note">약 이름과 이름은 쓰신 그대로 보여요. Names and medicines appear exactly as you type them.</p>`;
}

function renderEmergency() {
  view.innerHTML = `
    <h2 style="color:var(--red)">응급 <small>Emergency</small></h2>
    <p class="sub"><b>위급하면 먼저 911에 전화하세요.</b> If you are in danger, call 911 first. This app is not a substitute for emergency services.</p>
    <ul class="rows">${data.emergency.map((p) => `<li class="row" style="border-left-color:var(--red)">
      <span class="ko" lang="ko">${esc(p.ko)}</span><span class="en" lang="en">${esc(p.en)}</span>
      <span class="acts"><button type="button" class="btn danger" data-act="show-em" data-id="${p.id}">보여주기 Show</button><button type="button" class="btn ghost" data-act="play-em" data-id="${p.id}">듣기 Play</button></span></li>`).join("")}</ul>`;
}

function render() {
  document.querySelectorAll(".tabs button").forEach((b) => (b.dataset.tab === state.tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  ({ phrases: renderPhrases, symptoms: renderSymptoms, card: renderCard, emergency: renderEmergency })[state.tab]();
}

/* ---------- events ---------- */
const byId = (id) => [...data.phrases, ...data.emergency, ...data.replies].find((p) => p.id === id);
const painText = () => buildPainSentence({ part: state.part, duration: state.duration, severity: state.severity }, data);

document.addEventListener("click", (e) => {
  const tab = e.target.closest("[data-tab]");
  if (tab) { state.tab = tab.dataset.tab; render(); view.focus(); window.scrollTo(0, 0); return; }
  const size = e.target.closest(".sizes button");
  if (size) { setSize(size.dataset.size); return; }
  const el = e.target.closest("[data-act]");
  if (!el || !data) return;
  const { act, id, key } = el.dataset;

  if (act === "show") { const p = byId(id); openShow(p); }
  else if (act === "play") { const p = byId(id); p.who === "patient" ? speak(p.en, "en-US") : speak(p.ko, "ko-KR"); }
  else if (act === "reply") { openShow({ ...byId(id), who: "patient" }); }
  else if (act === "show-em") { openShow({ ...byId(id), emergency: true }); }
  else if (act === "play-em") { speak(byId(id).en, "en-US"); }
  else if (act === "cat") { state.cat = id; renderPhrases(); }
  else if (act === "pick") { state[key] = key === "severity" ? Number(id) : id; const y = window.scrollY; renderSymptoms(); window.scrollTo(0, y); }
  else if (act === "show-pain") { const s = painText(); if (s) openShow({ ...s, who: "patient" }); }
  else if (act === "play-pain") { const s = painText(); if (s) speak(s.en, "en-US"); }
  else if (act === "show-card") { readCard(); openSheet(); }
  else if (act === "clear-card") { if (confirm("저장된 정보를 모두 지울까요? Delete all saved information?")) { card = {}; save(CARD_KEY, card); renderCard(); toast("지웠어요. Cleared."); } }
  else if (act === "play-show") { speak(showEl.dataset.speak, showEl.dataset.lang); }
  else if (act === "close-show") { closeShow(); }
  else if (act === "print") { window.print(); }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "q") { state.q = e.target.value; updateRowsOnly(); }
  else if (e.target.closest("#cardform")) { readCard(); }
});
document.addEventListener("change", (e) => { if (e.target.closest("#cardform")) readCard(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !showEl.hidden) closeShow(); });

function readCard() {
  const form = $("#cardform");
  if (!form) return;
  const f = new FormData(form);
  card = {
    nameEn: f.get("nameEn")?.trim() || "", nameKo: f.get("nameKo")?.trim() || "", birthYear: f.get("birthYear") || "",
    interpreter: f.has("interpreter"), allergies: f.getAll("allergies"), allergyOther: f.get("allergyOther")?.trim() || "",
    conditions: f.getAll("conditions"), meds: f.get("meds") || "", insurance: f.get("insurance")?.trim() || "",
    contactName: f.get("contactName")?.trim() || "", contactRel: f.get("contactRel")?.trim() || "", contactPhone: f.get("contactPhone")?.trim() || "",
  };
  save(CARD_KEY, card);
}

/* ---------- boot ---------- */
async function boot() {
  setSize(load(SIZE_KEY, "1"));
  try {
    const res = await fetch("data/phrases.json");
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch {
    view.innerHTML = `<p>불러오지 못했어요. 인터넷에 연결한 뒤 다시 열어 주세요.<br>Could not load the phrases. Connect to the internet once, then reopen the app.</p>`;
    return;
  }
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
