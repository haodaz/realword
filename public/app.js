// Rehearsal Line web app (no build step). Interface in English or Chinese.
// Routes:
//   #/            home: composer + starters + desk (recent practices, saved practices)
//   #/chat        conversation with the planner; app panel shows setup, practice room, feedback
//   #/scenes      scene library (pick one yourself)
//   #/practice/ID one finished practice: transcript + feedback
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const main = $("#main");
const api = async (path, body) => {
  const res = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
};
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ---------- interface language ----------
const T = {
  en: {
    navHome: "Home", navNew: "New practice", navScenes: "Scenes", navRecent: "Recent", noPractices: "No practices yet",
    eyebrow: "Rehearsal Line", heroTitle: "Which call do you want to rehearse?",
    heroPlaceholder: "Tell me about the call: who it's with, what it's for, what worries you. Any language is fine.",
    pickScene: "Pick a scene myself", send: "Send",
    recent: "Recent practices", allScenes: "All scenes", saved: "Saved practices", loading: "Loading…",
    noFeedbackShort: "No feedback (short call)", browser: "Browser", phone: "Phone",
    recentEmpty: "Your practices will show up here, with feedback after each one.",
    savedEmpty: "Practices you set up keep a 4-digit code, so you can redo them any time, in the browser or by phone.",
    phoneCode: "Phone code", again: "Practise again",
    againIntro: (t) => `Ready to run “${t}” again. Check the setup on the right, then start.`,
    scenesTitle: "Scenes", scenesLede: "Pick a call to rehearse, then add your own situation. Or just tell the AI on the home page what you need.",
    manualIntro: (t, setup) => `Let's set up “${t}”. Add your own situation on the right (${setup}), then start. You can also just tell me about it here and I'll fill it in.`,
    newPractice: "New practice", togglePanel: "Show or hide the practice panel", widen: "Widen the panel",
    chatPlaceholder: "Tell me what you need, or ask to change the practice…",
    emptyChatTitle: "What call is coming up?", emptyChatText: "Tell me who it's with and what worries you. I'll set up a practice you can do in the browser now, or by phone.",
    planner: "Planner", thinking: "Thinking…", tapToAdjust: "tap to adjust and start", wentWrong: (m) => `Sorry, something went wrong (${m}). Please try again.`,
    setupTitle: "Practice setup", practiceTitle: "Practice", feedbackTitle: "Feedback", closePanel: "Close panel", hangUpConfirm: "Hang up this practice?",
    fScene: "Scene", fName: "Practice name", fWho: "Who you'll talk to", fSituation: "Your situation and what you want to practise",
    fSituationHint: "The character uses this. Write it in any language.", fLevel: "How hard", gentle: "Gentle", realistic: "Realistic", tough: "Tough",
    fPace: "Pace", normal: "Normal", slow: "Slower, simpler", fCallLang: "Call language", fFeedbackLang: "Feedback language", fGreeting: "First line",
    phoneReady: (n) => `: call ${n} and type it on the keypad.`, phoneLater: ". Phone calls start once the phone number is set up; the browser works now.",
    startWeb: "Start in browser", byPhone: "Practise by phone", codeShown: "Phone code shown",
    practising: (t) => `Practising: ${t}`, inBrowser: "in the browser", feedbackFor: (t) => `Feedback: ${t}`, finished: "Practice finished",
    writing: "Writing your feedback…", tooShort: "The practice was too short for feedback. Try saying a few things next time.",
    saidWell: "Said well", sayDifferently: "Say it differently", phrases: "Phrases to practise", cost: (c) => `Estimated cost of this practice: $${c}`,
    fullTranscript: "Full transcript", transcript: "Transcript", you: "You", coach: "Coach", character: "Character",
    connecting: "Connecting…", connected: "Connected", pickingUp: "The character is picking up.",
    isTalking: (n) => `${n} is talking`, talkOver: "Talk over them any time.", pressCut: "Press Cut in to interrupt.",
    yourTurnListening: "Your turn, I'm listening", yourTurn: "Your turn", speakNaturally: "Speak naturally; pauses end your turn.",
    micOrType: "Turn on the mic, or type below.", cantListen: "This browser can't listen; type below. Chrome or Safari can.",
    hangingUp: "Hanging up…", callEnded: "Call ended",
    typeLine: "Type what you'd say, then Enter", say: "Say", headphones: "I'm wearing headphones (let me talk over the character)",
    micOn: "Turn on mic", micOff: "Mute mic", cutIn: "Cut in", coachBtn: "Coach", slower: "Slower", hangUp: "Hang up",
    switchLang: "Switch language", coachLine: "Coach, please. What should I say here?", slowerLine: "Could you speak slower and more simply, please?",
    micBlocked: "Microphone access was blocked. You can still type.", notFound: "Not found.", redo: "Practise this again", coachTimes: (n) => `coach ×${n}`,
    justNow: "just now", minAgo: (m) => `${m} min ago`, hAgo: (h) => `${h} h ago`, min: "min",
    defaultFeedbackLang: "English",
    starters: [
      { title: "Job interview on Friday", text: "I have a phone interview on Friday for a junior data analyst job. I get nervous and my English is not perfect." },
      { title: "Practise Japanese on the phone", text: "I'm learning Japanese (beginner) and want to practise calling a restaurant in Tokyo to make a reservation." },
      { title: "Ask my landlord for a repair", text: "My heater has been broken for two weeks and I need to call my landlord. I'm bad at being firm." },
    ],
  },
  zh: {
    navHome: "首页", navNew: "新的练习", navScenes: "场景", navRecent: "最近", noPractices: "还没有练习",
    eyebrow: "彩排热线 · Rehearsal Line", heroTitle: "想先彩排哪一通电话？",
    heroPlaceholder: "说说这通电话：打给谁、为了什么、你担心什么。用中文说就行。",
    pickScene: "我自己选场景", send: "发送",
    recent: "最近的练习", allScenes: "全部场景", saved: "保存的练习", loading: "加载中…",
    noFeedbackShort: "通话太短，没有反馈", browser: "网页", phone: "电话",
    recentEmpty: "练过的电话会出现在这里，每次都有反馈。",
    savedEmpty: "设置好的练习会留一个 4 位数字码，随时可以在网页或电话上再练一次。",
    phoneCode: "电话码", again: "再练一次",
    againIntro: (t) => `准备再练一次「${t}」。右边可以看看设置，然后开始。`,
    scenesTitle: "场景", scenesLede: "选一通要彩排的电话，再补充你自己的情况。也可以回首页，直接跟 AI 说你需要什么。",
    manualIntro: (t, setup) => `来设置「${t}」。在右边写上你自己的情况，然后开始。也可以直接在这里跟我说，我来帮你填。`,
    newPractice: "新的练习", togglePanel: "显示或隐藏练习面板", widen: "放大面板",
    chatPlaceholder: "说说你需要什么，或者让我改一下练习…",
    emptyChatTitle: "接下来要打哪通电话？", emptyChatText: "告诉我打给谁、你担心什么。我来安排一场练习，现在就能在网页上练，也能打电话练。",
    planner: "助手", thinking: "思考中…", tapToAdjust: "点开调整并开始", wentWrong: (m) => `抱歉，出了点问题（${m}），请再试一次。`,
    setupTitle: "练习设置", practiceTitle: "练习中", feedbackTitle: "反馈", closePanel: "关闭面板", hangUpConfirm: "要挂断这次练习吗？",
    fScene: "场景", fName: "练习名称", fWho: "对方是谁", fSituation: "你的情况，以及想练什么",
    fSituationHint: "角色会用到这些信息。用中文写就可以。", fLevel: "难度", gentle: "温和", realistic: "真实", tough: "严格",
    fPace: "语速", normal: "正常", slow: "慢一点、简单一点", fCallLang: "通话语言", fFeedbackLang: "反馈语言", fGreeting: "对方的第一句话",
    phoneReady: (n) => `：拨打 ${n}，在键盘上输入这个码。`, phoneLater: "。电话号码设置好以后就能打电话练；现在可以先在网页上练。",
    startWeb: "在网页上开始", byPhone: "用电话练", codeShown: "已显示电话码",
    practising: (t) => `练习中：${t}`, inBrowser: "网页", feedbackFor: (t) => `反馈：${t}`, finished: "练习结束",
    writing: "正在写反馈…", tooShort: "这次练习太短，写不了反馈。下次多说几句试试。",
    saidWell: "说得好的一句", sayDifferently: "可以换个说法", phrases: "值得练的短语", cost: (c) => `这次练习的估算花费：$${c}`,
    fullTranscript: "完整对话", transcript: "对话记录", you: "你", coach: "教练", character: "对方",
    connecting: "连接中…", connected: "已接通", pickingUp: "对方正在接起电话。",
    isTalking: (n) => `${n} 正在说话`, talkOver: "随时可以插话。", pressCut: "想插话就点「打断」。",
    yourTurnListening: "轮到你了，我在听", yourTurn: "轮到你了", speakNaturally: "自然地说，停顿一下就算说完。",
    micOrType: "打开麦克风，或者在下面打字。", cantListen: "这个浏览器不能听写，请在下面打字。Chrome 或 Safari 可以。",
    hangingUp: "正在挂断…", callEnded: "通话结束",
    typeLine: "输入你要说的话，按回车", say: "说", headphones: "我戴着耳机（允许我直接插话）",
    micOn: "打开麦克风", micOff: "关闭麦克风", cutIn: "打断", coachBtn: "教练", slower: "慢一点", hangUp: "挂断",
    switchLang: "切换语言", coachLine: "Coach, please. What should I say here?", slowerLine: "Could you speak slower and more simply, please?",
    micBlocked: "麦克风被拦住了，你仍然可以打字。", notFound: "没找到。", redo: "再练一次", coachTimes: (n) => `教练 ×${n}`,
    justNow: "刚刚", minAgo: (m) => `${m} 分钟前`, hAgo: (h) => `${h} 小时前`, min: "分钟",
    defaultFeedbackLang: "Chinese (Simplified)",
    starters: [
      { title: "周五的英文电话面试", text: "我周五有一个初级数据分析师的英文电话面试，我很紧张，英语也不太好。" },
      { title: "用日语打电话订餐厅", text: "我在学日语（初级），想练习打电话预约东京的一家餐厅。" },
      { title: "让房东修暖气", text: "家里暖气坏了两个星期了，我要给房东打电话，但我不太会坚持自己的要求。" },
    ],
  },
};
let ui = store.get("rl.ui", navigator.language?.startsWith("zh") ? "zh" : "en");
const t = (k, ...a) => { const v = T[ui][k] ?? T.en[k]; return typeof v === "function" ? v(...a) : v; };
const sceneTitle = (s) => (ui === "zh" && s?.title_zh) || s?.title || "";
const sceneBlurb = (s) => (ui === "zh" && s?.blurb_zh) || s?.blurb || "";
const GROUPS_ZH = { "Interviews": "面试", "Language practice": "语言练习", "Everyday talk": "日常聊天", "Social and dating": "社交与约会" };
const groupName = (g) => (ui === "zh" && GROUPS_ZH[g]) || g;
function applyChrome() {
  document.documentElement.lang = ui === "zh" ? "zh-CN" : "en";
  document.title = ui === "zh" ? "彩排热线 · Rehearsal Line" : "Rehearsal Line";
  document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
  $("#uiLangLabel").textContent = ui === "zh" ? "English" : "中文";
}
$("#uiLang").onclick = () => { ui = ui === "zh" ? "en" : "zh"; store.set("rl.ui", ui); applyChrome(); route(); };

const ICONS = {
  interview: '<path d="M4 8h16v11H4z"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M4 13h16"/>',
  "school-interview": '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4"/>',
  "language-cafe": '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16"/>',
  "small-talk": '<path d="M5 6h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3V8a2 2 0 0 1 2-2"/><path d="M17 10h2a2 2 0 0 1 2 2v7l-3-2h-5"/>',
  "first-date": '<path d="M12 19s-7-4.4-7-9.5A3.8 3.8 0 0 1 12 7a3.8 3.8 0 0 1 7 2.5C19 14.6 12 19 12 19z"/>',
  "tough-call": '<path d="M12 4v16M6 8h12"/><path d="M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z"/>',
};
const groupClass = (g = "") => "g-" + (g.split(" ")[0] || "Interviews");
const sceneIcon = (scene) => `<span class="sicon ${groupClass(scene?.group)}"><svg viewBox="0 0 24 24">${ICONS[scene?.id] || ICONS.interview}</svg></span>`;
const ago = (iso) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return t("justNow");
  if (m < 60) return t("minAgo", m);
  if (m < 1440) return t("hAgo", Math.round(m / 60));
  return new Date(iso).toLocaleDateString();
};

let scenes = [];
let languages = [];
let status = {};
const sceneById = (id) => scenes.find((s) => s.id === id);
const langName = (code) => { const l = languages.find((x) => x.code === code); return l ? (ui === "zh" ? `${l.native}` : l.name) : code; };

// ---------- sidebar ----------
const shell = $("#shell");
if (store.get("rl.collapsed", false) || innerWidth < 900) shell.classList.add("collapsed");
$("#railToggle").onclick = () => { shell.classList.toggle("collapsed"); store.set("rl.collapsed", shell.classList.contains("collapsed")); };
async function refreshRecent() {
  const list = await api("/api/practices").catch(() => []);
  $("#railRecent").innerHTML = list.length
    ? list.slice(0, 12).map((p) => `<a href="#/practice/${esc(p.callSid)}" title="${esc(p.title)}">${esc(p.title)}</a>`).join("")
    : `<div class="empty">${t("noPractices")}</div>`;
  return list;
}

// ---------- chat state (one ongoing conversation, kept in this browser) ----------
const blankChat = () => ({ messages: [], items: [], proposal: null, plan: null, title: "" });
let chat = store.get("rl.chat", blankChat());
const saveChat = () => store.set("rl.chat", chat);
let panel = null; // { view: "setup" | "room" | "feedback", wide?: boolean, result? }

// ---------- router ----------
async function route() {
  const hash = location.hash || "#/";
  const [path, query] = hash.slice(1).split("?");
  const params = new URLSearchParams(query || "");
  document.querySelectorAll(".rail-item").forEach((a) => a.classList.toggle("active",
    (a.dataset.route === "home" && path === "/") || (a.dataset.route === "chat" && path === "/chat") || (a.dataset.route === "scenes" && path === "/scenes")));
  if (path !== "/chat") room.stop();
  if (path === "/") return renderHome();
  if (path === "/scenes") return renderScenes();
  if (path.startsWith("/practice/")) return renderRecord(decodeURIComponent(path.slice(10)));
  if (path === "/chat") {
    if (params.get("new")) { chat = blankChat(); panel = null; saveChat(); history.replaceState(null, "", "#/chat"); }
    const pick = params.get("scene");
    if (pick && sceneById(pick)) { startManual(pick); history.replaceState(null, "", "#/chat"); }
    const ask = params.get("ask");
    renderChat();
    if (ask) { history.replaceState(null, "", "#/chat"); sendToPlanner(ask); }
    return;
  }
  renderHome();
}

// ---------- home ----------
async function renderHome() {
  const starters = t("starters");
  main.innerHTML = `
  <div class="home">
    <section class="home-hero"><div class="home-inner">
      <div class="eyebrow">${t("eyebrow")}</div>
      <h1>${t("heroTitle")}</h1>
      <div class="composer">
        <textarea id="homeInput" rows="2" placeholder="${esc(t("heroPlaceholder"))}"></textarea>
        <div class="composer-bar">
          <a class="chip" href="#/scenes"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>${t("pickScene")}</a>
          <span class="spacer"></span>
          <button class="send" id="homeSend" disabled aria-label="${t("send")}"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
        </div>
      </div>
      <div class="starters">${starters.map((s, i) => `<button class="starter" data-i="${i}"><b>${esc(s.title)}</b><span>${esc(s.text.length > 64 ? s.text.slice(0, 64) + "…" : s.text)}</span></button>`).join("")}</div>
    </div></section>
    <section class="desk">
      <h2>${t("recent")} <a href="#/scenes">${t("allScenes")}</a></h2>
      <div class="desk-list" id="deskRecent"><div class="muted-box">${t("loading")}</div></div>
      <h2>${t("saved")}</h2>
      <div class="desk-list" id="deskPlans"></div>
    </section>
  </div>`;
  const input = $("#homeInput"), send = $("#homeSend");
  input.oninput = () => { send.disabled = !input.value.trim(); autoGrow(input); };
  const go = (text) => { chat = blankChat(); panel = null; saveChat(); location.hash = `#/chat?ask=${encodeURIComponent(text)}`; };
  send.onclick = () => input.value.trim() && go(input.value.trim());
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } };
  document.querySelectorAll(".starter").forEach((b) => (b.onclick = () => go(starters[b.dataset.i].text)));

  const recent = await refreshRecent();
  $("#deskRecent").innerHTML = recent.length
    ? recent.slice(0, 5).map((p) => `
      <a class="desk-row" href="#/practice/${esc(p.callSid)}">
        ${sceneIcon(sceneById(p.scene))}
        <div class="grow"><div class="title">${esc(p.title)}</div><div class="summary">${esc(p.summary || t("noFeedbackShort"))}</div></div>
        <div class="meta">${p.channel === "web" ? t("browser") : t("phone")} · ${ago(p.startedAt)}</div>
      </a>`).join("")
    : `<div class="muted-box">${t("recentEmpty")}</div>`;
  const plans = await api("/api/plans").catch(() => []);
  $("#deskPlans").innerHTML = plans.length
    ? plans.slice(0, 4).map((p) => `
      <div class="desk-row">
        ${sceneIcon(sceneById(p.sceneId))}
        <div class="grow"><div class="title">${esc(p.title)}</div><div class="summary">${esc(p.character)} · ${esc(langName(p.language))}</div></div>
        <div class="meta">${t("phoneCode")} <b>${esc(p.code)}</b></div>
        <button class="btn" data-plan="${esc(p.id)}">${t("again")}</button>
      </div>`).join("")
    : `<div class="muted-box">${t("savedEmpty")}</div>`;
  document.querySelectorAll("[data-plan]").forEach((b) => (b.onclick = () => reopenPlan(b.dataset.plan)));
}
async function reopenPlan(id) {
  const plan = await api(`/api/plans/${id}`);
  chat = blankChat(); chat.title = plan.title; chat.plan = plan; chat.proposal = { ...plan };
  chat.items.push({ kind: "ai", text: t("againIntro", plan.title) });
  saveChat(); panel = { view: "setup" }; location.hash = "#/chat";
}
function autoGrow(el) { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 220) + "px"; }

// ---------- scenes page ----------
function renderScenes() {
  const groups = [...new Set(scenes.map((s) => s.group))];
  main.innerHTML = `
  <div class="page"><div class="page-inner">
    <h1>${t("scenesTitle")}</h1>
    <p class="lede">${t("scenesLede")}</p>
    ${groups.map((g) => `
      <div class="shelf"><h3>${esc(groupName(g))}</h3><div class="grid">
        ${scenes.filter((s) => s.group === g).map((s) => `
          <button class="scard" data-scene="${esc(s.id)}">${sceneIcon(s)}
            <div><div class="title">${esc(sceneTitle(s))}</div><div class="meta">${esc(sceneBlurb(s))}</div><div class="who">${esc(s.character)} · ${esc(langName(s.language))}</div></div>
          </button>`).join("")}
      </div></div>`).join("")}
  </div></div>`;
  document.querySelectorAll("[data-scene]").forEach((b) => (b.onclick = () => { location.hash = `#/chat?new=1&scene=${b.dataset.scene}`; }));
  refreshRecent();
}

function startManual(sceneId) {
  const s = sceneById(sceneId);
  chat = blankChat();
  chat.title = sceneTitle(s);
  chat.proposal = { sceneId: s.id, title: sceneTitle(s), character: s.character, language: s.language, greeting: s.greeting, details: "", level: "realistic", pace: "normal", feedbackLanguage: t("defaultFeedbackLang") };
  chat.items.push({ kind: "ai", text: t("manualIntro", sceneTitle(s), s.setup) });
  panel = { view: "setup" };
  saveChat();
}

// ---------- conversation ----------
function renderChat() {
  main.innerHTML = `
  <div class="convo">
    <section class="convo-main">
      <div class="convo-top">
        <div class="t">${esc(chat.title || t("newPractice"))}</div>
        <div class="controls">
          <button class="icon-btn ${panel ? "on" : ""}" id="togglePanel" title="${t("togglePanel")}" ${chat.proposal ? "" : "disabled"}>
            <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M14 4v16"/></svg></button>
          <button class="icon-btn" id="widePanel" title="${t("widen")}" ${panel ? "" : "disabled"}>
            <svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 20h5v-5M4 4l6 6M20 20l-6-6"/></svg></button>
          <a class="icon-btn" href="#/chat?new=1" title="${t("newPractice")}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></a>
        </div>
      </div>
      <div class="stream" id="stream"><div class="stream-inner" id="streamInner"></div></div>
      <div class="convo-composer"><div class="composer">
        <textarea id="chatInput" rows="1" placeholder="${esc(t("chatPlaceholder"))}"></textarea>
        <div class="composer-bar"><span class="spacer"></span>
          <button class="send" id="chatSend" disabled aria-label="${t("send")}"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>
      </div></div>
    </section>
    ${panel ? `<aside class="app ${panel.wide ? "wide" : ""}" id="app"></aside>` : ""}
  </div>`;
  if (panel && innerWidth < 1440) shell.classList.add("collapsed");
  renderStream();
  const input = $("#chatInput"), send = $("#chatSend");
  input.oninput = () => { send.disabled = !input.value.trim(); autoGrow(input); };
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } };
  send.onclick = () => { const v = input.value.trim(); if (!v) return; input.value = ""; send.disabled = true; autoGrow(input); sendToPlanner(v); };
  $("#togglePanel").onclick = () => { panel = panel ? null : { view: room.active ? "room" : "setup" }; renderChat(); };
  $("#widePanel").onclick = () => { if (panel) { panel.wide = !panel.wide; renderChat(); } };
  if (panel) renderPanel();
  refreshRecent();
}

function renderStream(thinking = false) {
  const inner = $("#streamInner");
  if (!inner) return;
  if (!chat.items.length && !thinking) {
    inner.innerHTML = `<div class="empty-chat"><h2>${t("emptyChatTitle")}</h2><p>${t("emptyChatText")}</p></div>`;
    return;
  }
  inner.innerHTML = chat.items.map((it, i) => {
    if (it.kind === "user") return `<div class="msg user">${esc(it.text)}</div>`;
    if (it.kind === "ai") return `<div class="msg ai"><div class="who">${t("planner")}</div>${esc(it.text)}</div>`;
    if (it.kind === "card") return `<button class="inline-card" data-open="${esc(it.view)}" data-i="${i}">${sceneIcon(sceneById(it.sceneId))}
        <div class="grow"><div class="title">${esc(it.title)}</div><div class="meta">${esc(it.meta)}</div></div><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`;
    return "";
  }).join("") + (thinking ? `<div class="msg ai typing"><div class="who">${t("planner")}</div>${t("thinking")}</div>` : "");
  inner.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => {
    const it = chat.items[b.dataset.i];
    if (it.view === "feedback" && it.callSid) { location.hash = `#/practice/${it.callSid}`; return; }
    panel = { view: it.view === "room" && !room.active ? "setup" : it.view }; renderChat();
  }));
  const stream = $("#stream");
  stream.scrollTop = stream.scrollHeight;
}

async function sendToPlanner(text) {
  chat.items.push({ kind: "user", text });
  if (!chat.title) chat.title = text.slice(0, 48);
  saveChat();
  renderStream(true);
  try {
    // Tell the planner about edits the person made on the card.
    const note = chat.proposal && chat.proposalEdited ? `\n\n(Current practice card, edited by me: ${JSON.stringify(chat.proposal)})` : "";
    const out = await api("/api/planner", { messages: chat.messages, text: text + note });
    chat.messages = out.messages;
    if (out.text) chat.items.push({ kind: "ai", text: out.text });
    if (out.proposal) {
      chat.proposal = out.proposal; chat.proposalEdited = false; chat.plan = null;
      chat.title = out.proposal.title || chat.title;
      const s = sceneById(out.proposal.sceneId);
      chat.items.push({ kind: "card", view: "setup", sceneId: out.proposal.sceneId, title: out.proposal.title, meta: `${out.proposal.character} · ${langName(out.proposal.language)} · ${t("tapToAdjust")}` });
      panel = { view: "setup" };
    }
  } catch (err) {
    chat.items.push({ kind: "ai", text: t("wentWrong", err.message) });
  }
  saveChat();
  renderChat();
}

// ---------- app panel ----------
function renderPanel() {
  const app = $("#app");
  const head = (title, extra = "") => `<div class="app-head"><div class="t">${esc(title)}</div>${extra}
    <button class="icon-btn" id="closePanel" title="${t("closePanel")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  if (panel.view === "setup") app.innerHTML = head(t("setupTitle")) + setupHtml();
  if (panel.view === "room") app.innerHTML = head(t("practiceTitle"), `<span style="font-size:12.5px;color:var(--sub)">${esc(room.title || "")}</span>`) + room.html();
  if (panel.view === "feedback") app.innerHTML = head(t("feedbackTitle")) + feedbackHtml(panel.result);
  $("#closePanel").onclick = () => {
    if (panel.view === "room" && room.active && !confirm(t("hangUpConfirm"))) return;
    if (panel.view === "room") room.hangup();
    panel = null; renderChat();
  };
  if (panel.view === "setup") bindSetup();
  if (panel.view === "room") room.bind();
  if (panel.view === "feedback") bindFeedback();
}

const langOptions = (selected) => {
  const list = languages.some((l) => l.code === selected) ? languages : [...languages, { code: selected, name: selected, native: selected }];
  return list.map((l) => `<option value="${esc(l.code)}" ${l.code === selected ? "selected" : ""}>${esc(ui === "zh" ? `${l.native}` : l.name)}${l.native !== l.name && ui !== "zh" ? ` · ${esc(l.native)}` : ""}</option>`).join("");
};

function setupHtml() {
  const p = chat.proposal || {};
  const s = sceneById(p.sceneId) || scenes[0];
  const seg = (name, opts) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${p[name] === v ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const phone = status.phone?.number;
  return `<div class="app-body">
    <div class="scene-head">${sceneIcon(s)}<div><div class="title">${esc(sceneTitle(s))}</div><div class="meta">${esc(sceneBlurb(s))}</div></div></div>
    <div class="field"><label>${t("fScene")}</label><select name="sceneId">${scenes.map((x) => `<option value="${esc(x.id)}" ${x.id === s.id ? "selected" : ""}>${esc(sceneTitle(x))}</option>`).join("")}</select></div>
    <div class="field"><label>${t("fName")}</label><input name="title" value="${esc(p.title)}"></div>
    <div class="field"><label>${t("fWho")}</label><input name="character" value="${esc(p.character)}"></div>
    <div class="field"><label>${t("fSituation")}</label>
      <textarea name="details" placeholder="${esc(s.setup)}">${esc(p.details)}</textarea>
      <div class="hint">${t("fSituationHint")}</div></div>
    <div class="field"><label>${t("fLevel")}</label>${seg("level", [["gentle", t("gentle")], ["realistic", t("realistic")], ["tough", t("tough")]])}</div>
    <div class="field"><label>${t("fPace")}</label>${seg("pace", [["normal", t("normal")], ["slow", t("slow")]])}</div>
    <div class="row2">
      <div class="field"><label>${t("fCallLang")}</label><select name="language">${langOptions(p.language)}</select></div>
      <div class="field"><label>${t("fFeedbackLang")}</label><input name="feedbackLanguage" value="${esc(p.feedbackLanguage)}"></div>
    </div>
    <div class="field"><label>${t("fGreeting")}</label><input name="greeting" value="${esc(p.greeting)}"></div>
    ${chat.plan ? `<div class="phone-note">${t("phoneCode")} <b>${esc(chat.plan.code)}</b>${phone ? t("phoneReady", esc(phone)) : t("phoneLater")}</div>` : ""}
  </div>
  <div class="app-foot">
    <button class="btn primary" id="startWeb"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>${t("startWeb")}</button>
    <button class="btn" id="getCode"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>${chat.plan ? t("codeShown") : t("byPhone")}</button>
  </div>`;
}

function readSetup() {
  const app = $("#app");
  const p = { ...chat.proposal };
  app.querySelectorAll("input[name], textarea[name], select[name]").forEach((el) => (p[el.name] = el.value));
  app.querySelectorAll("[data-seg]").forEach((seg) => { const on = seg.querySelector(".on"); if (on) p[seg.dataset.seg] = on.dataset.v; });
  return p;
}
function bindSetup() {
  const app = $("#app");
  const changed = () => { chat.proposal = readSetup(); chat.proposalEdited = true; chat.plan = null; saveChat(); };
  app.querySelectorAll("input, textarea").forEach((el) => (el.oninput = changed));
  app.querySelector("select[name=language]").onchange = changed;
  app.querySelector("select[name=sceneId]").onchange = (e) => {
    const s = sceneById(e.target.value);
    chat.proposal = { ...readSetup(), sceneId: s.id, title: sceneTitle(s), character: s.character, language: s.language, greeting: s.greeting, feedbackLanguage: chat.proposal.feedbackLanguage || t("defaultFeedbackLang") };
    chat.proposalEdited = true; chat.plan = null; saveChat(); renderPanel();
  };
  app.querySelectorAll("[data-seg] button").forEach((b) => (b.onclick = () => {
    b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); changed();
  }));
  const ensurePlan = async () => {
    chat.proposal = readSetup();
    if (!chat.plan) chat.plan = await api("/api/plans", chat.proposal);
    saveChat();
    return chat.plan;
  };
  $("#startWeb").onclick = async () => {
    const plan = await ensurePlan();
    chat.items.push({ kind: "card", view: "room", sceneId: plan.sceneId, title: t("practising", plan.title), meta: `${plan.character} · ${t("inBrowser")}` });
    saveChat();
    panel = { view: "room" };
    room.start(plan);
    renderChat();
  };
  $("#getCode").onclick = async () => { await ensurePlan(); renderPanel(); };
}

function feedbackBody(r) {
  const f = r.feedback;
  return f ? `
    <p>${esc(f.summary)}</p>
    <div class="fb-block good"><h4>${t("saidWell")}</h4>${esc(f.said_well)}</div>
    <div class="fb-block better"><h4>${t("sayDifferently")}</h4>${esc(f.say_differently)}</div>
    <div class="fb-block"><h4>${t("phrases")}</h4><ul>${f.phrases.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`
    : `<div class="muted-box">${t("tooShort")}</div>`;
}
function feedbackHtml(r) {
  if (!r) return `<div class="app-body"><div class="muted-box">${t("writing")}</div></div>`;
  return `<div class="app-body">${feedbackBody(r)}<div class="fb-cost">${t("cost", Number(r.total || 0).toFixed(3))}</div></div>
  <div class="app-foot"><button class="btn primary" id="again">${t("again")}</button><a class="btn" href="#/practice/${esc(r.callSid)}">${t("fullTranscript")}</a></div>`;
}
function bindFeedback() {
  const again = $("#again");
  if (again) again.onclick = () => { panel = { view: "setup" }; renderChat(); };
}

// ---------- practice room: browser voice through the same engine as the phone ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const room = {
  active: false, ws: null, plan: null, title: "", lang: "", lines: [], interim: "", state: "connecting",
  spoken: [], speakingReply: false, buffer: "", recog: null, micOn: false, micPaused: false, overlap: store.get("rl.overlap", false),

  start(plan) {
    this.stop();
    Object.assign(this, { active: true, plan, title: plan.title, lang: plan.language, lines: [], interim: "", state: "connecting", spoken: [], buffer: "", speakingReply: false });
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/practice`);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: "setup", customParameters: { plan: plan.id } }));
    ws.onmessage = (e) => this.onMessage(JSON.parse(e.data));
    ws.onclose = () => { if (this.ws === ws) { this.active = false; this.setState("ended"); } };
  },
  onMessage(msg) {
    if (msg.type === "started") { this.setState("ready"); return; }
    if (msg.type === "language") {
      // The call switched language: listen and speak in the new one.
      this.lang = msg.ttsLanguage || msg.transcriptionLanguage || this.lang;
      if (this.recog) { this.recog.lang = this.lang; if (this.micOn) { try { this.recog.stop(); } catch {} } }
      const sel = $("#switchLang"); if (sel) sel.value = this.lang;
      return;
    }
    if (msg.type === "text") {
      if (!this.speakingReply) { this.speakingReply = true; this.spoken = []; this.lines.push({ who: "character", text: "" }); }
      const line = this.lines[this.lines.length - 1];
      line.text += msg.token;
      if (/^\s*Coach here/i.test(line.text)) line.who = "coach";
      this.buffer += msg.token;
      this.flushSpeech(msg.last);
      if (msg.last) this.speakingReply = false;
      this.paint();
      return;
    }
    if (msg.type === "feedback") {
      this.active = false; this.stopMic(); speechSynthesis.cancel();
      chat.items.push({ kind: "card", view: "feedback", callSid: msg.callSid, sceneId: this.plan?.sceneId, title: t("feedbackFor", this.title), meta: msg.feedback?.summary || t("finished") });
      saveChat();
      panel = { view: "feedback", result: msg };
      if (location.hash.startsWith("#/chat")) renderChat();
    }
  },
  // Speak whole sentences as they arrive, so speech starts before the reply is complete.
  flushSpeech(final) {
    const parts = this.buffer.split(/(?<=[.!?。！？…])\s*/);
    this.buffer = final ? "" : parts.pop();
    for (const p of parts) if (p.trim()) this.say(p.trim());
  },
  say(text) {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.lang;
    const voice = pickVoice(this.lang);
    if (voice) u.voice = voice;
    u.rate = this.plan.pace === "slow" ? 0.85 : 1;
    u.onstart = () => this.setState("speaking");
    u.onend = () => { this.spoken.push(text); if (!speechSynthesis.pending && !speechSynthesis.speaking) this.setState("listening"); };
    if (!this.overlap) this.pauseMic();
    speechSynthesis.speak(u);
  },
  cutIn() {
    if (!speechSynthesis.speaking && !this.speakingReply) return;
    speechSynthesis.cancel();
    this.buffer = "";
    const heard = this.spoken.join(" ");
    const line = [...this.lines].reverse().find((l) => l.who !== "caller");
    if (line) { line.text = heard ? heard + " —" : "—"; line.cut = true; }
    this.speakingReply = false;
    this.send({ type: "interrupt", utteranceUntilInterrupt: heard, durationUntilInterruptMs: 0 });
    this.setState("listening");
  },
  caller(text) {
    if (!text.trim() || !this.active) return;
    this.cutIn();
    this.lines.push({ who: "caller", text });
    this.send({ type: "prompt", voicePrompt: text, lang: this.lang, last: true });
    this.paint();
  },
  switchLanguage(code) {
    if (!this.active || code === this.lang) return;
    this.cutIn();
    this.lines.push({ who: "caller", text: `→ ${langName(code)}` });
    this.send({ type: "switchLanguage", code, name: languages.find((l) => l.code === code)?.name || code });
    this.paint();
  },
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); },
  hangup() {
    if (!this.active) return;
    speechSynthesis.cancel(); this.stopMic();
    this.setState("ending");
    this.send({ type: "hangup" });
  },
  stop() {
    if (this.ws) { try { this.ws.close(); } catch {} }
    this.ws = null; this.active = false; this.stopMic(); try { speechSynthesis.cancel(); } catch {}
  },
  // microphone (browser speech recognition)
  startMic() {
    if (!SR) return;
    if (!this.recog) {
      const r = new SR();
      r.continuous = true; r.interimResults = true;
      r.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) { this.interim = ""; this.caller(res[0].transcript); }
          else interim += res[0].transcript;
        }
        if (interim && this.overlap && speechSynthesis.speaking && interim.trim().length >= 4) this.cutIn();
        this.interim = interim; this.paintInterim();
      };
      r.onend = () => { if (this.micOn && !this.micPaused) { r.lang = this.lang; try { r.start(); } catch {} } };
      r.onerror = (e) => { if (e.error === "not-allowed") { this.micOn = false; alert(t("micBlocked")); renderPanel(); } };
      this.recog = r;
    }
    this.recog.lang = this.lang;
    this.micOn = true; this.micPaused = false;
    try { this.recog.start(); } catch {}
    this.setState(speechSynthesis.speaking ? "speaking" : "listening");
  },
  pauseMic() { if (this.micOn && this.recog) { this.micPaused = true; try { this.recog.stop(); } catch {} } },
  resumeMic() { if (this.micOn && this.micPaused && this.recog) { this.micPaused = false; this.recog.lang = this.lang; try { this.recog.start(); } catch {} } },
  stopMic() { this.micOn = false; this.micPaused = false; try { this.recog?.stop(); } catch {} },
  setState(s) {
    this.state = s;
    if (s === "listening") this.resumeMic();
    const el = $("#roomStatus");
    if (el) el.outerHTML = this.statusHtml();
  },
  statusHtml() {
    const name = this.plan?.character?.split(/[,、，]/)[0] ?? t("character");
    const text = {
      connecting: [t("connecting"), ""], ready: [t("connected"), t("pickingUp")],
      speaking: [t("isTalking", name), this.overlap ? t("talkOver") : t("pressCut")],
      listening: [this.micOn ? t("yourTurnListening") : t("yourTurn"), this.micOn ? t("speakNaturally") : (SR ? t("micOrType") : t("cantListen"))],
      ending: [t("hangingUp"), t("writing")], ended: [t("callEnded"), ""],
    }[this.state] || ["", ""];
    const cls = this.state === "speaking" ? "speaking" : this.state === "listening" && this.micOn ? "listening" : "";
    return `<div class="room-status" id="roomStatus"><span class="pulse ${cls}"></span><div class="s">${esc(text[0])}<small>${esc(text[1])}</small></div></div>`;
  },
  html() {
    return `<div class="app-body"><div class="room">
      ${this.statusHtml()}
      <div class="transcript" id="transcript"></div>
      <div class="interim" id="interim"></div>
      <div class="room-input"><input id="typeLine" placeholder="${esc(t("typeLine"))}"><button class="btn" id="typeSend">${t("say")}</button></div>
      <div class="room-tools"><span>${t("switchLang")}</span><select id="switchLang">${langOptions(this.lang)}</select></div>
      <label class="toggle"><input type="checkbox" id="overlap" ${this.overlap ? "checked" : ""}> ${t("headphones")}</label>
    </div></div>
    <div class="app-foot">
      ${SR ? `<button class="btn ${this.micOn ? "" : "primary"}" id="mic">${this.micOn ? t("micOff") : t("micOn")}</button>` : ""}
      <button class="btn" id="cut">${t("cutIn")}</button>
      <button class="btn" id="coach">${t("coachBtn")}</button>
      <button class="btn" id="slower">${t("slower")}</button>
      <span style="flex:1"></span>
      <button class="btn danger" id="hang">${t("hangUp")}</button>
    </div>`;
  },
  bind() {
    this.paint();
    const typed = $("#typeLine");
    const sendTyped = () => { this.caller(typed.value); typed.value = ""; };
    $("#typeSend").onclick = sendTyped;
    typed.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) sendTyped(); };
    const mic = $("#mic");
    if (mic) mic.onclick = () => { this.micOn ? this.stopMic() : this.startMic(); renderPanel(); };
    $("#cut").onclick = () => this.cutIn();
    $("#coach").onclick = () => this.caller(t("coachLine"));
    $("#slower").onclick = () => this.caller(t("slowerLine"));
    $("#hang").onclick = () => this.hangup();
    $("#switchLang").onchange = (e) => this.switchLanguage(e.target.value);
    $("#overlap").onchange = (e) => { this.overlap = e.target.checked; store.set("rl.overlap", this.overlap); };
  },
  paint() {
    const el = $("#transcript");
    if (!el) return;
    const name = esc(this.plan.character.split(/[,、，]/)[0]);
    el.innerHTML = this.lines.map((l) => `<div class="line ${l.who} ${l.cut ? "cut" : ""}"><div class="who">${l.who === "caller" ? t("you") : l.who === "coach" ? t("coach") : name}</div><span class="bubble">${esc(l.text)}</span></div>`).join("");
    el.scrollTop = el.scrollHeight;
    this.paintInterim();
  },
  paintInterim() { const el = $("#interim"); if (el) el.textContent = this.interim; },
};

function pickVoice(lang) {
  if (!("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  const base = lang.split("-")[0];
  const exact = voices.filter((v) => v.lang.replace("_", "-") === lang);
  const near = exact.length ? exact : voices.filter((v) => v.lang.startsWith(base));
  const score = (v) => (/(natural|premium|enhanced|neural)/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  return near.sort((a, b) => score(b) - score(a))[0] || null;
}

// ---------- one finished practice ----------
async function renderRecord(sid) {
  main.innerHTML = `<div class="page"><div class="page-inner" style="max-width:760px"><div class="muted-box">${t("loading")}</div></div></div>`;
  const r = await api(`/api/practices/${encodeURIComponent(sid)}`).catch(() => null);
  if (!r) { main.innerHTML = `<div class="page"><div class="page-inner"><div class="muted-box">${t("notFound")}</div></div></div>`; return; }
  main.innerHTML = `<div class="page"><div class="page-inner" style="max-width:760px">
    <div class="scene-head">${sceneIcon(sceneById(r.scene))}<div><h1 style="font-size:22px;margin:0">${esc(r.title || r.scene)}</h1>
      <div class="meta">${r.channel === "web" ? t("browser") : t("phone")} · ${new Date(r.startedAt).toLocaleString()} · ${Number(r.minutes || 0).toFixed(1)} ${t("min")}${r.coachCount ? ` · ${t("coachTimes", r.coachCount)}` : ""}</div></div></div>
    ${feedbackBody(r)}
    <h3 style="font-size:14px;color:var(--sub);margin:22px 0 8px">${t("transcript")}</h3>
    <div class="transcript" style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px">
      ${r.turns.filter((x) => x.role !== "system").map((x) => `<div class="line ${x.role === "caller" ? "caller" : x.role} ${x.interrupted ? "cut" : ""}"><div class="who">${x.role === "caller" ? t("you") : x.role === "coach" ? t("coach") : t("character")}</div><span class="bubble">${esc(x.text)}</span></div>`).join("")}
    </div>
    ${r.planId ? `<p style="margin-top:18px"><button class="btn primary" id="redo">${t("redo")}</button></p>` : ""}
  </div></div>`;
  const redo = $("#redo");
  if (redo) redo.onclick = () => reopenPlan(r.planId);
  refreshRecent();
}

// ---------- boot ----------
(async () => {
  applyChrome();
  [scenes, languages, status] = await Promise.all([api("/api/scenes"), api("/api/languages").catch(() => []), api("/api/status").catch(() => ({}))]);
  if (chat.proposal && !panel && location.hash.startsWith("#/chat")) panel = { view: "setup" };
  addEventListener("hashchange", route);
  route();
})();
