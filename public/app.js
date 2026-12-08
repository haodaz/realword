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
    castTitle: "Meet your cast", recoTitle: "Recommended for you", sWords: "Words", sThinking: "Head", sHeart: "Heart", modeProAi: "AI is the consultant", modeProMe: "I'm the consultant", modeProHint: "By default the AI shows how a top consultant talks and you play the customer. Switch to practise selling yourself; the AI plays a tricky customer.", attach: "Materials", attachHint: "Give the AI your materials: PDF, Word, text or images", uploading: "uploading…",
    quickStarts: [
      { scene: "interview", title: "A phone interview", text: "I have a phone interview next week for a product manager role and want to practise the tough questions." },
      { scene: "pm-standup", title: "Run a stand-up", text: "I'm a PM and want to practise running a stand-up where I get real progress and blockers from my team." },
      { scene: "consultant-demo", title: "Hear a great consultant", text: "Show me how a great education consultant would talk to a worried parent. I'll play the parent." },
      { scene: "lab-meeting", title: "Lab meeting report", text: "I need to report my research progress to my supervisor this week, including a result that didn't work." },
      { scene: "language-cafe", title: "Practise Japanese", text: "I'm learning Japanese and want to practise booking a restaurant by phone." },
      { scene: "vent-friend", title: "Talk it through", text: "I've had a hard month and want to practise telling a friend how I really feel." },
    ], stepUnderstand: "Reading what you need", traceDone: (n) => `How I set this up (${n} steps)`, callMeTitle: "Call my phone", callMe: "Call me", callMeHint: "Your phone will ring in a few seconds. Feedback appears in Recent practices after you hang up.", callMeOff: "Phone calls aren't switched on yet.", callMeRinging: "Calling you now… pick up!", fMode: "Mode", modeYou: "I'll speak", modeDemo: "Hear a pro first", modeHint: "In the demo, the AI plays a skilled professional and you play the other side. Ask \"why did you say it that way?\" any time.", fBriefing: "Notes before the call", briefingHint: "Facts, what matters, terms to know. The other side knows these too.", playbookTitle: "How a pro thinks about this call", notesBtn: "Notes", yourTurnNow: "Now you try", thinkingH: "Head: how it was organised", heartH: "Heart: how you treated them", demoTag: "Demo", waysTitle: "Three ways to practise", wayAi: "Tell the AI", wayAiD: "Describe your call in any language; it sets up the practice.", wayScenes: "Pick a scene", wayScenesD: "Interviews, language, small talk, dates, tough calls.", wayPhone: "Call the line", wayPhoneD: "Dial in and type your practice code. Voice only, like the real thing.", wayPhoneHow: (n) => n ? `Call ${n}, then type the 4-digit code of a saved practice.` : "Phone practice opens once the phone number is set up. Every practice you save gets a 4-digit code for it.", streak: (n) => `${n}-day streak`, heroTitleHtml: "Rehearse the words <em>that matter.</em>", brand: "Rehearsal Line", callComplete: "Call complete!", callWith: (n) => `You talked with ${n}`, minutesStat: "minutes", linesStat: "things you said", newPhrases: "new phrases", camera: "Camera",
    navStory: "Our story", navRecords: "My records", recordsTitle: "My records", recordsLede: "Every practice you did, with what you said, what they said, and the feedback.", allChannels: "All", saidN: (n) => `${n} lines from you`, waitedLabel: "they started speaking after", navHome: "Home", navNew: "New practice", navScenes: "Scenes", navRecent: "Recent", noPractices: "No practices yet",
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
    startWeb: "Start video call", byPhone: "Practise by phone", codeShown: "Phone code shown",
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
    castTitle: "认识你的练习对象", recoTitle: "推荐场景", sWords: "表达", sThinking: "脑子", sHeart: "心", modeProAi: "AI 做顾问打样", modeProMe: "我来做顾问", modeProHint: "默认 AI 演金牌顾问给你打样，你演客户。切换后你来做顾问，AI 演一位难缠的客户。", attach: "资料", attachHint: "把资料交给 AI：PDF、Word、文本或图片", uploading: "上传中…",
    quickStarts: [
      { scene: "interview", title: "电话面试", text: "我下周有个产品经理的英文电话面试，想练一下难的问题。" },
      { scene: "pm-standup", title: "主持晨会", text: "我是产品经理，想练习主持晨会，问出同事的真实进度和阻碍。" },
      { scene: "consultant-demo", title: "金牌顾问打样", text: "给我演示一下优秀的教育顾问怎么和焦虑的家长沟通，我来演家长。" },
      { scene: "lab-meeting", title: "组会汇报", text: "这周组会我要向导师汇报研究进展，其中有一个实验结果不好。" },
      { scene: "language-cafe", title: "练日语", text: "我在学日语，想练习打电话订餐厅。" },
      { scene: "vent-friend", title: "说说烦心事", text: "这个月过得很难，想练习跟朋友说出我真实的感受。" },
    ], stepUnderstand: "理解你的需求", traceDone: (n) => `我是怎么安排的（${n} 步）`, callMeTitle: "打到我的手机", callMe: "打给我", callMeHint: "几秒后你的手机会响。挂断后，反馈会出现在「最近的练习」里。", callMeOff: "电话功能还没开通。", callMeRinging: "正在给你打电话……请接听！", fMode: "练习方式", modeYou: "我来说", modeDemo: "先听示范", modeHint: "示范模式里，AI 演一位老手来说，你演对方。随时可以问「为什么这么说？」听它的思路。", fBriefing: "通话前备忘", briefingHint: "要知道的事实、重点、关键词。对方也知道这些。", playbookTitle: "老手的思路", notesBtn: "备忘", yourTurnNow: "换我来练", thinkingH: "脑子：怎么组织的", heartH: "心：怎么对待对方", demoTag: "示范", waysTitle: "三种练法", wayAi: "跟 AI 说", wayAiD: "用中文说说这通电话，AI 帮你安排好练习。", wayScenes: "自己挑场景", wayScenesD: "面试、外语、闲聊、约会、不好开口的电话。", wayPhone: "打电话练", wayPhoneD: "拨号后输入练习码，只有声音，最像真的。", wayPhoneHow: (n) => n ? `拨打 ${n}，再输入保存好的练习的 4 位数字码。` : "电话号码设置好以后就能打电话练。每个保存的练习都有一个 4 位数字码。", streak: (n) => `连续 ${n} 天`, heroTitleHtml: "重要的话，<em>先彩排。</em>", brand: "真话热线", callComplete: "通话完成！", callWith: (n) => `你和 ${n} 聊了一通`, minutesStat: "分钟", linesStat: "你说了几句", newPhrases: "个新短语", camera: "摄像头",
    navStory: "产品故事", navRecords: "我的记录", recordsTitle: "我的记录", recordsLede: "每一次练习都在这里：你说了什么、对方怎么回的、反馈是什么。", allChannels: "全部", saidN: (n) => `你说了 ${n} 句`, waitedLabel: "对方开口用了", navHome: "首页", navNew: "新的练习", navScenes: "场景", navRecent: "最近", noPractices: "还没有练习",
    eyebrow: "真话热线", heroTitle: "想先彩排哪一通电话？",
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
    startWeb: "开始视频练习", byPhone: "用电话练", codeShown: "已显示电话码",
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
const GROUPS_ZH = { "Interviews": "面试", "Work talk": "职场沟通", "Research and academia": "科研学术", "Language practice": "语言练习", "Everyday talk": "日常聊天", "Social and dating": "社交与约会" };
const groupName = (g) => (ui === "zh" && GROUPS_ZH[g]) || g;
function applyChrome() {
  document.documentElement.lang = ui === "zh" ? "zh-CN" : "en";
  document.title = t("brand");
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
let art = {};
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
    (a.dataset.route === "home" && path === "/") || (a.dataset.route === "chat" && path === "/chat") || (a.dataset.route === "scenes" && path === "/scenes") || (a.dataset.route === "records" && path === "/records")));
  if (path !== "/chat") room.stop();
  if (path === "/") return renderHome();
  if (path === "/scenes") return renderScenes();
  if (path === "/records") return renderRecords();
  if (path.startsWith("/practice/")) return renderRecord(decodeURIComponent(path.slice(10)));
  if (path === "/chat") {
    if (params.get("new")) { chat = blankChat(); panel = null; saveChat(); history.replaceState(null, "", "#/chat"); }
    const pick = params.get("scene");
    if (pick && sceneById(pick)) { startManual(pick); history.replaceState(null, "", "#/chat"); }
    const ask = params.get("ask");
    renderChat();
    if (ask) { history.replaceState(null, "", "#/chat"); const atts = store.get("rl.pendingAtts", []); store.set("rl.pendingAtts", []); sendToPlanner(ask, atts); }
    return;
  }
  renderHome();
}

// ---------- home ----------
const shortName = (character = "") => character.split(/[,、，]/)[0].trim();
const roleOf = (character = "") => character.split(/[,、，]/).slice(1).join(", ").trim();
const groupKey = (g = "") => g.split(" ")[0] || "Interviews";
function playbookHtml(text) {
  return `<ul>${text.split("\n").map((l) => l.replace(/^[-*]\s*/, "").trim()).filter(Boolean).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
}
/** The character's frames for this practice language (e.g. a Tokyo host for ja-JP). */
function artFor(scene, lang = "", mode = "you") {
  if (mode === "demo") return scene?.pro || {};
  const v = scene?.variants?.[lang.split("-")[0]];
  return v?.image ? v : { image: scene?.image, talk: scene?.talk, blink: scene?.blink };
}
function avatar(scene, size = "md", name, lang, mode) {
  const img = artFor(scene, lang, mode).image;
  const n = name || shortName(scene?.character) || "?";
  const initial = n.replace(/^(Professor|Dr\.?|Mr\.?|Ms\.?)\s+/i, "").charAt(0).toUpperCase();
  return `<span class="avatar ${size} bg-${groupKey(scene?.group)}">${img ? `<img src="/${esc(img)}" alt="">` : esc(initial)}</span>`;
}
/** Days in a row with at least one practice, ending today or yesterday. */
function streakDays(practices) {
  const days = new Set(practices.map((p) => new Date(p.startedAt).toDateString()));
  let n = 0;
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const flame = '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.3 1.2-3.8 2.4-5 .3 1.6 1 2.6 2.1 3.1C11 8.6 11 5.8 12 3z"/></svg>';
const STARTER_SCENES = ["interview", "language-cafe", "tough-call"];

async function renderHome() {
  const starters = t("starters");
  main.innerHTML = `
  <div class="home">
    <section class="home-hero"><div class="home-inner ${art.hero ? "" : "no-art"}">
      <div>
        <div class="hero-top"><span class="eyebrow">${t("eyebrow")}</span><span id="streak"></span></div>
        <h1>${t("heroTitleHtml")}</h1>
        <div class="composer">
          <textarea id="homeInput" rows="2" placeholder="${esc(t("heroPlaceholder"))}"></textarea>
          <div class="att-chips" id="attChips"></div>
          <div class="composer-bar">
            ${attachButtonHtml()}
            <a class="chip" href="#/scenes"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>${t("pickScene")}</a>
            <span class="spacer"></span>
            <button class="send" id="homeSend" disabled aria-label="${t("send")}"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
          </div>
        </div>
        <div class="starters">${starters.map((s, i) => `<button class="starter" data-i="${i}">${avatar(sceneById(STARTER_SCENES[i]), "sm")}<div><b>${esc(s.title)}</b><span class="d">${esc(s.text.length > 46 ? s.text.slice(0, 46) + "…" : s.text)}</span></div></button>`).join("")}</div>
      </div>
      ${art.hero ? `<div class="hero-art"><img src="/${esc(art.hero)}" alt=""></div>` : ""}
    </div></section>
    <section class="desk">
      <h2>${t("recoTitle")} <a href="#/scenes">${t("allScenes")} →</a></h2>
      <div class="reco">${recommended().map((s) => `
        <button class="rcard" data-scene="${esc(s.id)}">
          <div class="rc-art g-soft-${groupKey(s.group)}">${s.cover ? `<img src="/${esc(s.cover)}" alt="">` : avatar(s, "xl")}</div>
          <div class="rc-body"><span class="rc-group">${esc(groupName(s.group))}</span><b>${esc(sceneTitle(s))}</b><span>${esc(sceneBlurb(s))}</span></div>
        </button>`).join("")}</div>
      <div class="tabs" id="deskTabs">${[["recent", t("recent")], ["saved", t("saved")], ["cast", t("castTitle")]].map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join("")}<a class="tabs-more" href="#/records">${t("navRecords")} →</a></div>
      <div id="deskPane"></div>
    </section>
  </div>`;
  const input = $("#homeInput"), send = $("#homeSend");
  input.oninput = () => { send.disabled = !input.value.trim(); autoGrow(input); };
  const go = (text) => { chat = blankChat(); panel = null; saveChat(); store.set("rl.pendingAtts", pendingAtts); pendingAtts = []; location.hash = `#/chat?ask=${encodeURIComponent(text)}`; };
  send.onclick = () => input.value.trim() && go(input.value.trim());
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } };
  document.querySelectorAll(".starter").forEach((b) => (b.onclick = () => go(starters[b.dataset.i].text)));
  document.querySelectorAll(".rcard").forEach((b) => (b.onclick = () => { location.hash = `#/chat?new=1&scene=${b.dataset.scene}`; }));

  bindAttach();
  const recent = await refreshRecent();
  const streak = streakDays(recent);
  if (streak) $("#streak").innerHTML = `<span class="streak">${flame}${t("streak", streak)}</span>`;
  const plans = await api("/api/plans").catch(() => []);
  const panes = {
    recent: () => recent.length ? recent.slice(0, 4).map(practiceCard).join("") : `<div class="muted-box">${t("recentEmpty")}</div>`,
    saved: () => plans.length ? plans.slice(0, 4).map((p) => `
      <div class="desk-row">
        ${avatar(sceneById(p.sceneId), "sm", shortName(p.character), p.language)}
        <div class="grow"><div class="title">${esc(p.title)}</div><div class="summary">${esc(shortName(p.character))} · ${esc(langName(p.language))}</div></div>
        <div class="meta">${t("phoneCode")} <b>${esc(p.code)}</b></div>
        <button class="btn" data-plan="${esc(p.id)}">${t("again")}</button>
      </div>`).join("") : `<div class="muted-box">${t("savedEmpty")}</div>`,
    cast: () => `<div class="cast-strip">${scenes.filter((s) => s.image).map((s) => `<button class="person" data-scene="${esc(s.id)}">${avatar(s, "lg")}<div class="n">${esc(shortName(s.character))}</div><div class="r">${esc(sceneTitle(s))}</div></button>`).join("")}</div>`,
  };
  const show = (k) => {
    store.set("rl.deskTab", k);
    document.querySelectorAll("#deskTabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === k));
    $("#deskPane").innerHTML = `<div class="desk-list">${panes[k]()}</div>`;
    document.querySelectorAll("#deskPane [data-plan]").forEach((b) => (b.onclick = () => reopenPlan(b.dataset.plan)));
    document.querySelectorAll("#deskPane .person").forEach((b) => (b.onclick = () => { location.hash = `#/chat?new=1&scene=${b.dataset.scene}`; }));
  };
  document.querySelectorAll("#deskTabs [data-tab]").forEach((b) => (b.onclick = () => show(b.dataset.tab)));
  show(store.get("rl.deskTab", recent.length ? "recent" : "cast"));
}
/** A few scenes worth trying: one from each main category, newest first, those with artwork preferred. */
const RECO = ["consultant-demo", "pm-standup", "interview", "lab-meeting", "language-cafe", "negotiation", "vent-friend", "founder-pitch"];
function recommended() {
  return RECO.map(sceneById).filter(Boolean).sort((a, b) => (b.cover ? 1 : 0) - (a.cover ? 1 : 0)).slice(0, 6);
}

/** One finished practice: clay cover, title, summary, and its scores. */
function practiceCard(p) {
  const s = sceneById(p.scene);
  const sc = p.scores;
  const ring = sc ? `<div class="ring" style="--v:${Math.max(0, Math.min(100, sc.overall))}"><b>${Math.round(sc.overall)}</b></div>` : `<div class="ring none"><b>—</b></div>`;
  const bar = (k, v) => `<div class="bar"><span>${t(k)}</span><i><em style="width:${(Math.max(0, Math.min(5, v)) / 5) * 100}%"></em></i></div>`;
  return `<a class="pcard" href="#/practice/${esc(p.callSid)}">
    <div class="pc-art g-soft-${groupKey(s?.group)}">${s?.cover ? `<img src="/${esc(s.cover)}" alt="">` : avatar(s, "md")}</div>
    <div class="pc-body">
      <div class="pc-title">${esc(p.title)}${p.mode === "demo" ? ` <span class="demo-tag">${t("demoTag")}</span>` : ""}</div>
      <div class="pc-meta">${p.channel === "web" ? t("browser") : t("phone")} · ${Number(p.minutes || 0).toFixed(1)} ${t("min")} · ${ago(p.startedAt)}</div>
      <div class="pc-sum">${esc(p.summary || t("noFeedbackShort"))}</div>
    </div>
    <div class="pc-score">${ring}${sc ? `<div class="bars">${bar("sWords", sc.words)}${bar("sThinking", sc.thinking)}${bar("sHeart", sc.heart)}</div>` : ""}</div>
  </a>`;
}

async function reopenPlan(id) {
  const plan = await api(`/api/plans/${id}`);
  chat = blankChat(); chat.title = plan.title; chat.plan = plan; chat.proposal = { ...plan };
  chat.items.push({ kind: "ai", text: t("againIntro", plan.title) });
  saveChat(); panel = { view: "setup" }; location.hash = "#/chat";
}
function autoGrow(el) { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 220) + "px"; }

// ---------- scenes page (one tab per category) ----------
const GROUP_ORDER = ["Work talk", "Interviews", "Research and academia", "Language practice", "Everyday talk", "Social and dating"];
function renderScenes(tab) {
  const groups = [...new Set([...GROUP_ORDER, ...scenes.map((s) => s.group)])].filter((g) => scenes.some((s) => s.group === g));
  const current = tab || store.get("rl.sceneTab", groups[0]);
  const g = groups.includes(current) ? current : groups[0];
  store.set("rl.sceneTab", g);
  main.innerHTML = `
  <div class="page"><div class="page-inner">
    <h1>${t("scenesTitle")}</h1>
    <p class="lede">${t("scenesLede")}</p>
    <div class="tabs big" id="sceneTabs">${groups.map((x) => `<button data-g="${esc(x)}" class="${x === g ? "on" : ""}"><span class="dot g-${groupKey(x)}"></span>${esc(groupName(x))}<small>${scenes.filter((s) => s.group === x).length}</small></button>`).join("")}</div>
    <div class="grid">
      ${scenes.filter((s) => s.group === g).map((s) => `
        <button class="scard" data-scene="${esc(s.id)}">
          <div class="stage-art g-soft-${groupKey(s.group)}">${s.cover ? `<img src="/${esc(s.cover)}" alt="">` : `<div class="no-art">${avatar(s, "xl")}</div>`}</div>
          <div class="body"><div class="title">${esc(sceneTitle(s))}</div><div class="meta">${esc(sceneBlurb(s))}</div>
            <div class="byline">${avatar(s, "sm")}<span><b>${esc(shortName(s.character))}</b> · ${esc(langName(s.language))}</span></div></div>
        </button>`).join("")}
    </div>
  </div></div>`;
  document.querySelectorAll("#sceneTabs [data-g]").forEach((b) => (b.onclick = () => renderScenes(b.dataset.g)));
  document.querySelectorAll("[data-scene]").forEach((b) => (b.onclick = () => { location.hash = `#/chat?new=1&scene=${b.dataset.scene}`; }));
  refreshRecent();
}

function startManual(sceneId) {
  const s = sceneById(sceneId);
  chat = blankChat();
  chat.title = sceneTitle(s);
  chat.proposal = { sceneId: s.id, title: sceneTitle(s), character: s.character, language: s.language, greeting: s.greeting, details: "", level: "realistic", pace: "normal", mode: "you", briefing: "", feedbackLanguage: t("defaultFeedbackLang") };
  chat.items.push({ kind: "ai", text: t("manualIntro", sceneTitle(s), s.setup) });
  panel = { view: "setup" };
  saveChat();
}

// ---------- conversation ----------
/** Tiny, safe markdown for planner messages: escape first, then **bold**. */
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const BOT = '<svg viewBox="0 0 24 24"><path d="M3 12h2l2-5 3 10 3-13 3 11 2-3h3"/></svg>';
function renderChat() {
  const empty = !chat.items.length && !panel && !live;
  const composer = `<div class="composer">
        <textarea id="chatInput" rows="${empty ? 3 : 1}" placeholder="${esc(t(empty ? "heroPlaceholder" : "chatPlaceholder"))}"></textarea>
        <div class="att-chips" id="attChips"></div>
        <div class="composer-bar">${attachButtonHtml()}<span class="spacer"></span>
          <button class="send" id="chatSend" disabled aria-label="${t("send")}"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>
      </div>`;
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
      ${empty ? `<div class="empty-center">
        ${art.empty ? `<div class="art"><img src="/${esc(art.empty)}" alt=""></div>` : ""}
        <h2>${t("emptyChatTitle")}</h2><p>${t("emptyChatText")}</p>
        ${composer}
        <div class="quick">${t("quickStarts").map((q, i) => `<button class="qcard" data-q="${i}">${avatar(sceneById(q.scene), "sm")}<div><b>${esc(q.title)}</b><span>${esc(q.text)}</span></div></button>`).join("")}</div>
      </div>` : `<div class="stream" id="stream"><div class="stream-inner" id="streamInner"></div></div>
      <div class="convo-composer">${composer}</div>`}
    </section>
    ${panel ? `<aside class="app ${panel.wide ? "wide" : ""}" id="app"></aside>` : ""}
  </div>`;
  if (panel && innerWidth < 1440) shell.classList.add("collapsed");
  if (empty) {
    document.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => sendToPlanner(t("quickStarts")[b.dataset.q].text)));
    setTimeout(() => $("#chatInput")?.focus(), 0);
  } else renderStream();
  const input = $("#chatInput"), send = $("#chatSend");
  input.oninput = () => { send.disabled = !input.value.trim(); autoGrow(input); };
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send.click(); } };
  send.onclick = () => { const v = input.value.trim(); if (!v) return; input.value = ""; send.disabled = true; autoGrow(input); const atts = pendingAtts; pendingAtts = []; paintAttChips(); sendToPlanner(v, atts); };
  bindAttach();
  $("#togglePanel").onclick = () => { panel = panel ? null : { view: room.active ? "room" : "setup" }; renderChat(); };
  $("#widePanel").onclick = () => { if (panel) { panel.wide = !panel.wide; renderChat(); } };
  if (panel) renderPanel();
  refreshRecent();
}

function renderStream(thinking = false) {
  const inner = $("#streamInner");
  if (!inner) return;
  if (!chat.items.length && !thinking) {
    const qs = t("quickStarts");
    inner.innerHTML = `<div class="empty-chat">${art.empty ? `<div class="art"><img src="/${esc(art.empty)}" alt=""></div>` : ""}<h2>${t("emptyChatTitle")}</h2><p>${t("emptyChatText")}</p></div>
      <div class="quick">${qs.map((q, i) => `<button class="qcard" data-q="${i}">${avatar(sceneById(q.scene), "sm")}<div><b>${esc(q.title)}</b><span>${esc(q.text)}</span></div></button>`).join("")}</div>`;
    inner.querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => sendToPlanner(qs[b.dataset.q].text)));
    return;
  }
  inner.innerHTML = chat.items.map((it, i) => {
    if (it.kind === "user") return `<div class="msg user">${esc(it.text)}${it.atts?.length ? `<div class="msg-atts">${it.atts.map((a) => `<span>📎 ${esc(a.name)}</span>`).join("")}</div>` : ""}</div>`;
    if (it.kind === "trace") return `<details class="trace"><summary>${t("traceDone", it.steps.length)}</summary><ol>${it.steps.map((s) => `<li>${esc(s.text)}</li>`).join("")}</ol></details>`;
    if (it.kind === "ai") return `<div class="msg ai"><span class="bot">${BOT}</span><div class="body">${md(it.text)}</div></div>`;
    if (it.kind === "card") return `<button class="inline-card" data-open="${esc(it.view)}" data-i="${i}">${avatar(sceneById(it.sceneId), "sm", undefined, it.lang, it.mode)}
        <div class="grow"><div class="title">${esc(it.title)}</div><div class="meta">${esc(it.meta)}</div></div><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`;
    return "";
  }).join("") + (thinking ? liveHtml() : "");
  inner.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => {
    const it = chat.items[b.dataset.i];
    if (it.view === "feedback" && it.callSid) { location.hash = `#/practice/${it.callSid}`; return; }
    panel = { view: it.view === "room" && !room.active ? "setup" : it.view }; renderChat();
  }));
  const stream = $("#stream");
  stream.scrollTop = stream.scrollHeight;
}

// ---------- materials the person gives the AI ----------
let pendingAtts = [];
const attachButtonHtml = () => `<button class="chip" id="attachBtn" type="button" title="${t("attachHint")}"><svg viewBox="0 0 24 24"><path d="M20 11.5l-8.2 8.2a5 5 0 0 1-7.1-7.1l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>${t("attach")}</button><input type="file" id="attachInput" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,image/*">`;
function paintAttChips() {
  const el = $("#attChips");
  if (el) el.innerHTML = pendingAtts.map((a, i) => `<span class="att-chip ${a.uploading ? "busy" : ""}">📎 ${esc(a.name)}${a.uploading ? ` · ${t("uploading")}` : `<button data-rm="${i}" aria-label="remove">×</button>`}</span>`).join("");
  el?.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { pendingAtts.splice(Number(b.dataset.rm), 1); paintAttChips(); }));
}
function bindAttach() {
  const btn = $("#attachBtn"), input = $("#attachInput");
  if (!btn || !input) return;
  btn.onclick = () => input.click();
  input.onchange = async () => {
    for (const f of [...input.files].slice(0, 5)) {
      const entry = { name: f.name, uploading: true };
      pendingAtts.push(entry); paintAttChips();
      try {
        const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });
        const meta = await api("/api/upload", { name: f.name, type: f.type, data });
        Object.assign(entry, { id: meta.id, uploading: false });
      } catch (err) { pendingAtts.splice(pendingAtts.indexOf(entry), 1); alert(`${f.name}: ${err.message}`); }
      paintAttChips();
    }
    input.value = "";
  };
  paintAttChips();
}

/** What the planner is doing right now: steps as they happen, then its reply as it is written. */
let live = null;
function liveHtml() {
  const steps = live?.steps?.length ? live.steps : [{ text: t("stepUnderstand"), done: false }];
  return `<div class="msg ai live"><span class="bot">${BOT}</span><div class="body">
    <ol class="steps">${steps.map((s) => `<li class="${s.done ? "done" : "doing"}">${esc(s.text)}</li>`).join("")}</ol>
    ${live?.text ? `<div class="live-text">${md(live.text)}</div>` : ""}</div></div>`;
}
function paintLive() { renderStream(true); }

async function sendToPlanner(text, atts = []) {
  chat.items.push({ kind: "user", text, ...(atts.length ? { atts } : {}) });
  if (!chat.title) chat.title = text.slice(0, 48);
  saveChat();
  live = { steps: [], text: "" };
  if (!$("#streamInner")) renderChat();
  renderStream(true);
  try {
    // Tell the planner about edits the person made on the card.
    const note = chat.proposal && chat.proposalEdited ? `\n\n(Current practice card, edited by me: ${JSON.stringify(chat.proposal)})` : "";
    const out = await streamPlanner({ messages: chat.messages, text: text + note, lang: ui, attachments: atts });
    if (live.steps.length) chat.items.push({ kind: "trace", steps: live.steps.map((s) => ({ text: s.text })) });
    live = null;
    chat.messages = out.messages;
    if (out.text) chat.items.push({ kind: "ai", text: out.text });
    if (out.proposal) {
      chat.proposal = out.proposal; chat.proposalEdited = false; chat.plan = null;
      chat.title = out.proposal.title || chat.title;
      const s = sceneById(out.proposal.sceneId);
      chat.items.push({ kind: "card", view: "setup", sceneId: out.proposal.sceneId, lang: out.proposal.language, title: out.proposal.title, meta: `${out.proposal.character} · ${langName(out.proposal.language)} · ${t("tapToAdjust")}` });
      panel = { view: "setup" };
    }
  } catch (err) {
    live = null;
    chat.items.push({ kind: "ai", text: t("wentWrong", err.message) });
  }
  saveChat();
  renderChat();
}

/** Planner with live progress (NDJSON events); falls back to the plain endpoint. */
async function streamPlanner(body) {
  const res = await fetch("/api/planner/stream", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 404) return api("/api/planner", body);
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  const reader = res.body.getReader(); const dec = new TextDecoder();
  let buf = "", out = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      const ev = JSON.parse(line);
      if (ev.type === "step") { live.steps.forEach((s) => (s.done = true)); live.steps.push({ text: ev.text, done: false }); }
      else if (ev.type === "text") live.text += ev.delta;
      else if (ev.type === "done") { live.steps.forEach((s) => (s.done = true)); out = ev; }
      else if (ev.type === "error") throw new Error(ev.message);
      paintLive();
    }
  }
  if (!out) throw new Error("no reply");
  return out;
}

// ---------- app panel ----------
function renderPanel() {
  const app = $("#app");
  const head = (title, extra = "") => `<div class="app-head"><div class="t">${esc(title)}</div>${extra}
    <button class="icon-btn" id="closePanel" title="${t("closePanel")}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  if (panel.view === "setup") app.innerHTML = head(t("setupTitle")) + setupHtml();
  if (panel.view === "room") app.innerHTML = room.html();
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
    <div class="banner g-soft-${groupKey(s.group)}">${avatar(s, "xl", shortName(p.mode === "demo" ? (s.proScene ? s.customerRole : s.demoRole) || p.character : p.character), p.language, s.proScene ? "you" : p.mode)}<div class="who"><div class="title">${esc(shortName(p.mode === "demo" ? (s.proScene ? s.customerRole : s.demoRole) || p.character : p.character))}${p.mode === "demo" && !s.proScene ? ` <span class="demo-tag">${t("demoTag")}</span>` : ""}</div><div class="meta">${esc(sceneTitle(s))} · ${esc(langName(p.language))}</div></div>${s.cover ? `<img class="banner-art" src="/${esc(s.cover)}" alt="">` : ""}</div>
    <div class="field"><label>${t("fScene")}</label><select name="sceneId">${scenes.map((x) => `<option value="${esc(x.id)}" ${x.id === s.id ? "selected" : ""}>${esc(sceneTitle(x))}</option>`).join("")}</select></div>
    <div class="field"><label>${t("fName")}</label><input name="title" value="${esc(p.title)}"></div>
    <div class="field"><label>${t("fWho")}</label><input name="character" value="${esc(p.character)}"></div>
    <div class="field"><label>${t("fSituation")}</label>
      <textarea name="details" placeholder="${esc(s.setup)}">${esc(p.details)}</textarea>
      <div class="hint">${t("fSituationHint")}</div></div>
    <div class="field"><label>${t("fMode")}</label>${s.proScene ? seg("mode", [["you", t("modeProAi")], ["demo", t("modeProMe")]]) : seg("mode", [["you", t("modeYou")], ["demo", t("modeDemo")]])}<div class="hint">${s.proScene ? t("modeProHint") : t("modeHint")}</div></div>
    <div class="field"><label>${t("fBriefing")}</label><textarea name="briefing" placeholder="${esc(t("briefingHint"))}">${esc(p.briefing || "")}</textarea></div>
    ${s.playbook ? `<details class="playbook"><summary>${t("playbookTitle")}</summary><div>${playbookHtml(s.playbook)}</div></details>` : ""}
    <div class="field"><label>${t("fLevel")}</label>${seg("level", [["gentle", t("gentle")], ["realistic", t("realistic")], ["tough", t("tough")]])}</div>
    <div class="field"><label>${t("fPace")}</label>${seg("pace", [["normal", t("normal")], ["slow", t("slow")]])}</div>
    <div class="row2">
      <div class="field"><label>${t("fCallLang")}</label><select name="language">${langOptions(p.language)}</select></div>
      <div class="field"><label>${t("fFeedbackLang")}</label><input name="feedbackLanguage" value="${esc(p.feedbackLanguage)}"></div>
    </div>
    <div class="field"><label>${t("fGreeting")}</label><input name="greeting" value="${esc(p.greeting)}"></div>
    ${panel.phone ? `<div class="phone-box" id="phoneBox">
      <div class="pb-title">${t("callMeTitle")}</div>
      <div class="pb-row"><input id="myPhone" inputmode="tel" placeholder="+1 212 555 1234" value="${esc(store.get("rl.phone", ""))}"><button class="btn primary" id="callMe" ${status.phone?.callMe ? "" : "disabled"}>${t("callMe")}</button></div>
      <div class="hint" id="callMeStatus">${status.phone?.callMe ? t("callMeHint") : t("callMeOff")}</div>
      ${chat.plan ? `<div class="pb-or">${t("phoneCode")} <b>${esc(chat.plan.code)}</b>${phone ? t("phoneReady", esc(phone)) : t("phoneLater")}</div>` : ""}
    </div>` : ""}
  </div>
  <div class="app-foot">
    <button class="btn primary big" id="startWeb"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3"/></svg>${t("startWeb")}</button>
    <button class="btn big" id="getCode"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>${t("byPhone")}</button>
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
  // The phone-number field is not part of the practice; typing in it must not reset the plan.
  app.querySelectorAll("input:not(#myPhone), textarea").forEach((el) => (el.oninput = changed));
  app.querySelector("select[name=language]").onchange = changed;
  app.querySelector("select[name=sceneId]").onchange = (e) => {
    const s = sceneById(e.target.value);
    chat.proposal = { ...readSetup(), sceneId: s.id, title: sceneTitle(s), character: s.character, language: s.language, greeting: s.greeting, feedbackLanguage: chat.proposal.feedbackLanguage || t("defaultFeedbackLang") };
    chat.proposalEdited = true; chat.plan = null; saveChat(); renderPanel();
  };
  app.querySelectorAll("[data-seg] button").forEach((b) => (b.onclick = () => {
    b.parentElement.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); changed();
    if (b.parentElement.dataset.seg === "mode") { const top = $("#app .app-body").scrollTop; renderPanel(); $("#app .app-body").scrollTop = top; }
  }));
  const ensurePlan = async () => {
    chat.proposal = readSetup();
    if (!chat.plan) chat.plan = await api("/api/plans", chat.proposal);
    saveChat();
    return chat.plan;
  };
  $("#startWeb").onclick = async () => {
    const plan = await ensurePlan();
    chat.items.push({ kind: "card", view: "room", sceneId: plan.sceneId, lang: plan.language, mode: plan.mode, title: t("practising", plan.title), meta: `${plan.character} · ${t("inBrowser")}` });
    saveChat();
    panel = { view: "room" };
    room.start(plan);
    renderChat();
  };
  $("#getCode").onclick = async () => { await ensurePlan(); panel.phone = true; renderPanel(); const b = $("#phoneBox"); if (b) b.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const callBtn = $("#callMe");
  if (callBtn) callBtn.onclick = async () => {
    const to = $("#myPhone").value.trim();
    store.set("rl.phone", to);
    const st = $("#callMeStatus");
    callBtn.disabled = true;
    try {
      const plan = await ensurePlan();
      await api("/api/call", { planId: plan.id, to });
      st.textContent = t("callMeRinging");
      chat.items.push({ kind: "card", view: "setup", sceneId: plan.sceneId, lang: plan.language, mode: plan.mode, title: t("practising", plan.title), meta: `${t("phone")} · ${to}` });
      saveChat(); renderStream();
    } catch (err) { st.textContent = err.message; }
    setTimeout(() => { if (callBtn.isConnected) callBtn.disabled = false; }, 8000);
  };
}

function feedbackBody(r) {
  const f = r.feedback;
  return f ? `
    <p>${esc(f.summary)}</p>
    <div class="fb-block good"><h4>${t("saidWell")}</h4>${esc(f.said_well)}</div>
    <div class="fb-block better"><h4>${t("sayDifferently")}</h4>${esc(f.say_differently)}</div>
    ${f.thinking ? `<div class="fb-block mind"><h4>${t("thinkingH")}</h4>${esc(f.thinking)}</div>` : ""}
    ${f.heart ? `<div class="fb-block heart"><h4>${t("heartH")}</h4>${esc(f.heart)}</div>` : ""}
    <div class="fb-block"><h4>${t("phrases")}</h4><ul>${f.phrases.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`
    : `<div class="muted-box">${t("tooShort")}</div>`;
}
function feedbackHtml(r) {
  if (!r) return `<div class="app-body"><div class="muted-box">${t("writing")}</div></div>`;
  const scene = sceneById(room.plan?.sceneId);
  const lines = room.lines.filter((l) => l.who === "caller").length;
  const mins = room.startedAt ? Math.max(1, Math.round((Date.now() - room.startedAt) / 60000)) : 1;
  return `<div class="confetti" id="confetti"></div><div class="app-body">
    <div class="celebrate">${art.celebrate ? `<img class="trophy" src="/${esc(art.celebrate)}" alt="">` : avatar(scene, "lg", shortName(room.plan?.character), room.plan?.language)}
      <h3>${t("callComplete")}</h3><div class="meta" style="color:var(--sub);font-size:13.5px">${t("callWith", esc(shortName(room.plan?.character)))}</div>
      <div class="stats"><div class="stat"><b>${mins}</b><span>${t("minutesStat")}</span></div><div class="stat"><b>${lines}</b><span>${t("linesStat")}</span></div>${r.feedback ? `<div class="stat"><b>3</b><span>${t("newPhrases")}</span></div>` : ""}</div>
    </div>
    ${feedbackBody(r)}<div class="fb-cost">${t("cost", Number(r.total || 0).toFixed(3))}</div></div>
  <div class="app-foot">${room.plan?.mode === "demo" ? `<button class="btn primary big" id="tryNow">${t("yourTurnNow")}</button>` : ""}<button class="btn ${room.plan?.mode === "demo" ? "" : "primary"} big" id="again">${t("again")}</button><a class="btn big" href="#/practice/${esc(r.callSid)}">${t("fullTranscript")}</a></div>`;
}
function bindFeedback() {
  const again = $("#again");
  if (again) again.onclick = () => { panel = { view: "setup" }; renderChat(); };
  const tryNow = $("#tryNow");
  if (tryNow) tryNow.onclick = () => { chat.proposal = { ...chat.proposal, mode: "you" }; chat.plan = null; saveChat(); panel = { view: "setup" }; renderChat(); };
  const box = $("#confetti");
  if (box && !panel.celebrated) {
    panel.celebrated = true;
    const colors = ["#ff5b3a", "#ffb020", "#3e63ff", "#16a56f", "#e2458f"];
    box.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${Math.random() * 0.5}s"></i>`).join("");
  }
}

// ---------- practice room: a video-call screen in the browser ----------
// Same conversation engine as the phone line; the browser does listening
// (speech recognition) and speaking (speech synthesis), and the character's
// portrait moves its mouth while it talks.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const ICON = {
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  micOff: '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M9 9v2a3 3 0 0 0 5 2.2M15 10V6a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.5 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3"/></svg>',
  cut: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 7.5L20 18M8.5 16.5L20 6"/></svg>',
  coach: '<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3z"/><path d="M9.5 20h5"/></svg>',
  slow: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 3h4"/></svg>',
  hang: '<svg viewBox="0 0 24 24"><path d="M3 14.5c5-4.7 13-4.7 18 0l-2.4 2.6-3.6-1.8v-2.5a10 10 0 0 0-6 0v2.5l-3.6 1.8z"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const room = {
  active: false, ws: null, plan: null, scene: null, title: "", lang: "", lines: [], interim: "", state: "connecting",
  spoken: [], speakingReply: false, buffer: "", recog: null, micOn: false, micPaused: false, overlap: store.get("rl.overlap", false),
  cam: null, startedAt: 0, timer: null, mouth: null, blinker: null,

  start(plan) {
    this.stop();
    Object.assign(this, { active: true, plan, scene: sceneById(plan.sceneId), title: plan.title, lang: plan.language, lines: [], interim: "", state: "connecting", spoken: [], buffer: "", speakingReply: false, startedAt: 0 });
    const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/practice`);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: "setup", customParameters: { plan: plan.id } }));
    ws.onmessage = (e) => this.onMessage(JSON.parse(e.data));
    ws.onclose = () => { if (this.ws === ws) { this.active = false; this.setState("ended"); } };
  },
  onMessage(msg) {
    if (msg.type === "started") {
      this.startedAt = Date.now();
      clearInterval(this.timer);
      this.timer = setInterval(() => { const el = $("#callTimer"); if (el) el.textContent = this.clock(); }, 1000);
      this.setState("ready");
      if (SR && store.get("rl.autoMic", true)) this.startMic();
      return;
    }
    if (msg.type === "language") {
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
      this.active = false; this.stopMic(); this.stopCam(); clearInterval(this.timer); try { speechSynthesis.cancel(); } catch {}
      chat.items.push({ kind: "card", view: "feedback", callSid: msg.callSid, sceneId: this.plan?.sceneId, lang: this.plan?.language, title: t("feedbackFor", this.title), meta: msg.feedback?.summary || t("finished") });
      saveChat();
      panel = { view: "feedback", result: msg };
      if (location.hash.startsWith("#/chat")) renderChat();
    }
  },
  clock() {
    const s = Math.floor((Date.now() - this.startedAt) / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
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
    const talking = ("speechSynthesis" in window && speechSynthesis.speaking) || this.speakingReply;
    if (!talking) return;
    try { speechSynthesis.cancel(); } catch {}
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
    try { speechSynthesis.cancel(); } catch {}
    this.stopMic(); this.stopCam();
    this.setState("ending");
    this.send({ type: "hangup" });
  },
  stop() {
    if (this.ws) { try { this.ws.close(); } catch {} }
    this.ws = null; this.active = false; this.stopMic(); this.stopCam(); clearInterval(this.timer); this.animate(false);
    try { speechSynthesis.cancel(); } catch {}
  },
  // ---- microphone (browser speech recognition) ----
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
        this.interim = interim; this.paintCaption();
      };
      r.onend = () => { if (this.micOn && !this.micPaused) { r.lang = this.lang; try { r.start(); } catch {} } };
      r.onerror = (e) => { if (e.error === "not-allowed") { this.micOn = false; store.set("rl.autoMic", false); alert(t("micBlocked")); renderPanel(); } };
      this.recog = r;
    }
    this.recog.lang = this.lang;
    this.micOn = true; this.micPaused = false;
    store.set("rl.autoMic", true);
    try { this.recog.start(); } catch {}
    this.setState(speechSynthesis.speaking ? "speaking" : "listening");
    this.paintDock();
  },
  pauseMic() { if (this.micOn && this.recog) { this.micPaused = true; try { this.recog.stop(); } catch {} } },
  resumeMic() { if (this.micOn && this.micPaused && this.recog) { this.micPaused = false; this.recog.lang = this.lang; try { this.recog.start(); } catch {} } },
  stopMic() { this.micOn = false; this.micPaused = false; try { this.recog?.stop(); } catch {} this.paintDock(); },
  // ---- your camera, shown only to you (never sent anywhere) ----
  async toggleCam() {
    if (this.cam) { this.stopCam(); return; }
    try {
      this.cam = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 426 }, audio: false });
    } catch { this.cam = null; }
    this.paintSelf(); this.paintDock();
  },
  stopCam() { this.cam?.getTracks().forEach((tr) => tr.stop()); this.cam = null; this.paintSelf(); this.paintDock(); },
  // ---- talking portrait ----
  animate(on) {
    clearTimeout(this.mouth); this.mouth = null;
    const imgs = document.querySelectorAll("#portrait img");
    const show = (name) => imgs.forEach((im) => im.classList.toggle("on", im.dataset.f === name || (name === "talk" && !a.talk && im.dataset.f === "base")));
    const a = artFor(this.scene, this.plan?.language, this.plan?.mode);
    if (on && a.talk) {
      let open = false;
      const tick = () => { open = !open; show(open ? "talk" : "base"); this.mouth = setTimeout(tick, open ? 110 + Math.random() * 90 : 90 + Math.random() * 140); };
      tick();
    } else show("base");
    if (!this.blinker && a.blink) {
      const blink = () => {
        if (!this.mouth && $("#portrait")) { show("blink"); setTimeout(() => !this.mouth && show("base"), 140); }
        this.blinker = setTimeout(blink, 2800 + Math.random() * 2600);
      };
      this.blinker = setTimeout(blink, 2000);
    }
  },
  setState(s) {
    this.state = s;
    if (s === "listening") this.resumeMic();
    const face = $("#face");
    if (face) face.className = `face ${s === "speaking" ? "speaking" : s === "listening" && this.micOn ? "listening" : ""}`;
    const st = $("#callStatus");
    if (st) st.textContent = this.statusText();
    this.animate(s === "speaking");
  },
  statusText() {
    return {
      connecting: t("connecting"), ready: t("pickingUp"),
      speaking: this.overlap ? t("talkOver") : t("pressCut"),
      listening: this.micOn ? t("yourTurnListening") : (SR ? t("micOrType") : t("cantListen")),
      ending: t("writing"), ended: t("callEnded"),
    }[this.state] || "";
  },
  html() {
    const s = { group: this.scene?.group, ...artFor(this.scene, this.plan.language, this.plan.mode) };
    const frames = s?.image
      ? `<img data-f="base" class="on" src="/${esc(s.image)}" alt="">${s.talk ? `<img data-f="talk" src="/${esc(s.talk)}" alt="">` : ""}${s.blink ? `<img data-f="blink" src="/${esc(s.blink)}" alt="">` : ""}`
      : `<div class="fallback bg-${groupKey(s?.group)}">${esc(this.speakerName().charAt(0))}</div>`;
    return `<div class="call">
      <div class="call-top"><span class="dot"></span><span class="grow">${esc(this.title)}</span><span id="callTimer">${this.startedAt ? this.clock() : "00:00"}</span>
        <button class="x" id="closePanel" title="${t("closePanel")}">${ICON.close}</button></div>
      <div class="stage">
        <div class="selfview" id="selfview"></div>
        <div class="notes-pane" id="notesPane" hidden></div>
        <div class="face" id="face"><div class="ring"></div><div class="portrait" id="portrait">${frames}</div></div>
        <div class="who-big"><div class="n">${esc(this.speakerName())}${this.plan.mode === "demo" ? ` <span class="demo-tag">${t("demoTag")}</span>` : ""}</div><div class="r" id="callStatus">${esc(this.statusText())}</div></div>
        <div class="caption" id="caption"></div>
      </div>
      <div class="call-log" id="callLog"></div>
      <div class="call-input"><input id="typeLine" placeholder="${esc(t("typeLine"))}"><select id="switchLang" title="${t("switchLang")}">${langOptions(this.lang)}</select></div>
      <div class="dock" id="dock"></div>
      <label class="toggle"><input type="checkbox" id="overlap" ${this.overlap ? "checked" : ""}> ${t("headphones")}</label>
    </div>`;
  },
  speakerName() {
    if (this.plan.mode === "demo") return shortName((this.scene?.proScene ? this.scene?.customerRole : this.scene?.demoRole) || t("character"));
    return shortName(this.plan.character);
  },
  dockHtml() {
    const b = (id, icon, label, cls = "") => `<button class="round ${cls}" id="${id}"><span class="b">${icon}</span>${label}</button>`;
    return (SR ? b("mic", this.micOn ? ICON.mic : ICON.micOff, this.micOn ? t("micOff") : t("micOn"), this.micOn ? "" : "on") : "")
      + b("camBtn", ICON.cam, t("camera"), this.cam ? "on" : "")
      + b("notes", ICON.notes, t("notesBtn"), this.showNotes ? "on" : "")
      + b("cut", ICON.cut, t("cutIn"))
      + b("coach", ICON.coach, t("coachBtn"))
      + b("slower", ICON.slow, t("slower"))
      + b("hang", ICON.hang, t("hangUp"), "hang");
  },
  paintDock() {
    const dock = $("#dock");
    if (!dock) return;
    dock.innerHTML = this.dockHtml();
    const mic = $("#mic");
    if (mic) mic.onclick = () => (this.micOn ? this.stopMic() : this.startMic());
    $("#camBtn").onclick = () => this.toggleCam();
    $("#notes").onclick = () => { this.showNotes = !this.showNotes; this.paintNotes(); this.paintDock(); };
    $("#cut").onclick = () => this.cutIn();
    $("#coach").onclick = () => this.caller(t("coachLine"));
    $("#slower").onclick = () => this.caller(t("slowerLine"));
    $("#hang").onclick = () => this.hangup();
  },
  paintNotes() {
    const el = $("#notesPane");
    if (!el) return;
    const pb = this.scene?.playbook;
    el.hidden = !this.showNotes;
    el.innerHTML = `${this.plan.briefing ? `<h4>${t("fBriefing")}</h4><div class="pre">${esc(this.plan.briefing)}</div>` : ""}${pb ? `<h4>${t("playbookTitle")}</h4>${playbookHtml(pb)}` : ""}` || "—";
  },
  paintSelf() {
    const el = $("#selfview");
    if (!el) return;
    if (this.cam) {
      el.innerHTML = `<video autoplay muted playsinline></video>`;
      el.querySelector("video").srcObject = this.cam;
    } else el.innerHTML = `<div class="off">${ICON.person}</div>`;
  },
  bind() {
    const typed = $("#typeLine");
    const sendTyped = () => { this.caller(typed.value); typed.value = ""; };
    typed.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) sendTyped(); };
    $("#switchLang").onchange = (e) => this.switchLanguage(e.target.value);
    $("#overlap").onchange = (e) => { this.overlap = e.target.checked; store.set("rl.overlap", this.overlap); };
    this.paintDock(); this.paintSelf(); this.paintNotes(); this.paint(); this.setState(this.state);
  },
  paint() {
    const log = $("#callLog");
    if (!log) return;
    const name = esc(this.speakerName());
    const past = this.lines.slice(0, -1);
    log.innerHTML = past.map((l) => `<div class="l ${l.who} ${l.cut ? "cut" : ""}"><b>${l.who === "caller" ? t("you") : l.who === "coach" ? t("coach") : name}</b>${esc(l.text)}</div>`).join("");
    log.scrollTop = log.scrollHeight;
    this.paintCaption();
  },
  paintCaption() {
    const el = $("#caption");
    if (!el) return;
    const last = this.lines[this.lines.length - 1];
    const text = this.interim || last?.text || "";
    el.textContent = text;
    el.classList.toggle("you", !!this.interim || last?.who === "caller");
  },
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

// ---------- my records ----------
async function renderRecords(channel = "") {
  main.innerHTML = `<div class="page"><div class="page-inner" style="max-width:860px"><h1>${t("recordsTitle")}</h1><p class="lede">${t("recordsLede")}</p>
    <div class="seg" style="max-width:320px;margin-bottom:16px" id="recSeg">${[["", t("allChannels")], ["web", t("browser")], ["phone", t("phone")]].map(([v, l]) => `<button data-v="${v}" class="${v === channel ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="desk-list" id="recList"><div class="muted-box">${t("loading")}</div></div></div></div>`;
  document.querySelectorAll("#recSeg button").forEach((b) => (b.onclick = () => renderRecords(b.dataset.v)));
  const list = (await refreshRecent()).filter((p) => !channel || p.channel === channel);
  $("#recList").innerHTML = list.length ? list.map(practiceCard).join("") : `<div class="muted-box">${t("recentEmpty")}</div>`;
}

// ---------- one finished practice ----------
async function renderRecord(sid) {
  main.innerHTML = `<div class="page"><div class="page-inner" style="max-width:760px"><div class="muted-box">${t("loading")}</div></div></div>`;
  const r = await api(`/api/practices/${encodeURIComponent(sid)}`).catch(() => null);
  if (!r) { main.innerHTML = `<div class="page"><div class="page-inner"><div class="muted-box">${t("notFound")}</div></div></div>`; return; }
  main.innerHTML = `<div class="page"><div class="page-inner" style="max-width:760px">
    <div class="cast tint-${groupKey(sceneById(r.scene)?.group)}">${avatar(sceneById(r.scene), "lg")}<div><h1 style="font-size:22px;margin:0">${esc(r.title || r.scene)}</h1>
      <div class="meta">${r.channel === "web" ? t("browser") : t("phone")} · ${new Date(r.startedAt).toLocaleString()} · ${Number(r.minutes || 0).toFixed(1)} ${t("min")}${r.coachCount ? ` · ${t("coachTimes", r.coachCount)}` : ""}</div></div></div>
    ${feedbackBody(r)}
    <h3 style="font-size:14px;color:var(--sub);margin:22px 0 8px">${t("transcript")}</h3>
    <div class="transcript" style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px">
      ${r.turns.filter((x) => x.role !== "system").map((x) => `<div class="line ${x.role === "caller" ? "caller" : x.role} ${x.interrupted ? "cut" : ""}"><div class="who">${x.role === "caller" ? t("you") : x.role === "coach" ? t("coach") : t("character")}${x.at != null ? ` · ${String(Math.floor(x.at / 60000)).padStart(2, "0")}:${String(Math.floor(x.at / 1000) % 60).padStart(2, "0")}` : ""}${x.waitMs != null ? ` · ${t("waitedLabel")} ${(x.waitMs / 1000).toFixed(1)}s` : ""}</div><span class="bubble">${esc(x.text)}</span></div>`).join("")}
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
  let sceneData;
  [sceneData, languages, status] = await Promise.all([api("/api/scenes"), api("/api/languages").catch(() => []), api("/api/status").catch(() => ({}))]);
  scenes = sceneData.scenes; art = sceneData.art || {};
  if (chat.proposal && !panel && location.hash.startsWith("#/chat")) panel = { view: "setup" };
  addEventListener("hashchange", route);
  route();
})();
