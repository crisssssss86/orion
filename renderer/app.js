import { marked } from "../node_modules/marked/lib/marked.esm.js";
import DOMPurify from "../node_modules/dompurify/dist/purify.es.mjs";
import { untex } from "./untex.js";

const $ = (id) => document.getElementById(id);
const api = window.orion;

const ICON = {
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
  retry: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.2 4.2l2.9 2.9M16.9 16.9l2.9 2.9M1 12h4M19 12h4M4.2 19.8l2.9-2.9M16.9 7.1l2.9-2.9"/></svg>',
};

const SUGGESTIONS = [
  { t: "Spiegami un concetto", s: "come funziona un buco nero, in modo semplice", p: "Spiegami in modo semplice come funziona un buco nero." },
  { t: "Scrivi del codice", s: "un gioco del serpente in Python", p: "Scrivimi un gioco del serpente in Python, con commenti in italiano." },
  { t: "Aiutami a studiare", s: "un piano per imparare l'inglese in 3 mesi", p: "Crea un piano di studio per imparare bene l'inglese in 3 mesi, settimana per settimana." },
  { t: "Risolvi un problema", s: "un indovinello di logica, passo per passo", p: "Ho 3 scatole: una con mele, una con arance, una con entrambe. Tutte le etichette sono sbagliate. Pescando un solo frutto da una sola scatola, come capisco cosa c'è in ognuna? Ragiona passo per passo." },
];

// ---------- stato ----------
let chats = [];
let currentId = null;
let settings = { model: "", thinkMode: "auto" };

// Modalità Auto: ragiona solo quando la domanda lo merita
const HARD = /perch[eé]|spiega|dimostra|risolv|calcol|problema|eserciz|indovinell|logic|ragiona|passo per passo|codice|programm|funzion|script|bug|errore|algoritm|python|javascript|java\b|c\+\+|c#|sql|html|css|analizz|confront|differenz|strategi|pianific|piano\b|matematic|equazion|probabilit|percentual|ottimizz|debug|traduc|riassum|scrivi un|scrivimi|crea un|progetta/i;
function shouldThink(msg) {
  if (settings.thinkMode === "on") return true;
  if (settings.thinkMode === "off") return false;
  const t = msg?.text || "";
  if (msg?.files?.length) return true;
  if (t.length > 280) return true;
  if (/\d\s*[-+*/x×:^%=]\s*\d/.test(t)) return true;
  return HARD.test(t);
}
let models = [];           // modelli installati
let catalog = [];
let engineError = null;
let pending = [];          // allegati in attesa
let active = null;         // richiesta in corso
const handlers = new Map();
const pulls = new Map();   // download in corso: id -> { status, pct }

// ---------- utilità ----------
marked.setOptions({ gfm: true, breaks: false });
function renderMd(text) {
  const tpl = document.createElement("template");
  tpl.innerHTML = DOMPurify.sanitize(marked.parse(untex(text || "")));
  tpl.content.querySelectorAll("a").forEach(a => a.setAttribute("target", "_blank"));
  tpl.content.querySelectorAll("pre").forEach(pre => {
    const code = pre.querySelector("code");
    const lang = (code?.className.match(/language-(\S+)/) || [])[1] || "codice";
    const wrap = document.createElement("div");
    wrap.className = "code-wrap";
    wrap.innerHTML = `<div class="code-head"><span>${esc(lang)}</span><button data-copy-code>${ICON.copy}Copia</button></div>`;
    pre.replaceWith(wrap);
    wrap.appendChild(pre);
  });
  return tpl.content;
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-copy-code]");
  if (!btn) return;
  navigator.clipboard.writeText(btn.closest(".code-wrap").querySelector("pre").innerText);
  btn.innerHTML = ICON.check + "Copiato";
  setTimeout(() => (btn.innerHTML = ICON.copy + "Copia"), 1600);
});
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2600);
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const gb = (bytes) => (bytes / 1e9).toFixed(1).replace(".", ",") + " GB";
const modelInfo = (id) => models.find(m => m.id === id);
const modelName = (id) => modelInfo(id)?.name || catalog.find(c => c.id === id)?.name || id || "";

let saveTimer;
function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => api.saveChats(chats), 300); }
function persistSettings() { api.saveSettings(settings); }
const current = () => chats.find(c => c.id === currentId);

// ---------- sidebar ----------
function renderList() {
  const q = $("search").value.trim().toLowerCase();
  const list = $("chatList");
  list.innerHTML = "";
  const items = chats.filter(c => !q || c.title.toLowerCase().includes(q)).sort((a, b) => b.updated - a.updated);
  if (!items.length) { list.innerHTML = `<div class="empty-list">${q ? "Nessun risultato" : "Le tue chat appariranno qui"}</div>`; return; }
  const now = new Date(); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const group = (t) => t >= today ? "Oggi" : t >= today - 864e5 ? "Ieri" : t >= today - 7 * 864e5 ? "Ultimi 7 giorni" : "Più vecchie";
  let last = "";
  for (const c of items) {
    const g = group(c.updated);
    if (g !== last) { list.insertAdjacentHTML("beforeend", `<div class="group-title">${g}</div>`); last = g; }
    const el = document.createElement("div");
    el.className = "chat-item" + (c.id === currentId ? " active" : "");
    el.innerHTML = `<span class="t">${esc(c.title)}</span><button class="del" title="Elimina">${ICON.trash}</button>`;
    el.onclick = () => openChat(c.id);
    el.querySelector(".del").onclick = (e) => { e.stopPropagation(); deleteChat(c.id); };
    list.appendChild(el);
  }
}
function deleteChat(id) {
  if (active && currentId === id) stop();
  chats = chats.filter(c => c.id !== id);
  if (currentId === id) newChat(); else renderList();
  persist();
}
function newChat() {
  if (active) stop();
  currentId = null;
  renderMessages(); renderList();
  $("input").focus();
}
function openChat(id) {
  if (active) stop();
  currentId = id;
  renderMessages(); renderList();
  scrollBottom(true);
}

// ---------- messaggi ----------
function renderMessages() {
  const box = $("messages");
  box.innerHTML = "";
  const chat = current();
  if (!chat || !chat.messages.length) {
    if (!modelsLoaded) box.innerHTML = `<div class="setup"><div class="status-line" style="justify-content:center"><span class="dots"><i></i><i></i><i></i></span><span class="shimmer">Avvio di Orion…</span></div></div>`;
    else box.appendChild(models.length ? welcome() : setupScreen());
    return;
  }
  chat.messages.forEach((m, i) => {
    box.appendChild(m.role === "user" ? userEl(m) : aiEl(m, { index: i }));
  });
  markLast();
}
function markLast() {
  document.querySelectorAll(".msg.ai.last").forEach(e => e.classList.remove("last"));
  const all = document.querySelectorAll(".msg.ai");
  all[all.length - 1]?.classList.add("last");
}
function welcome() {
  const el = document.createElement("div");
  el.className = "welcome";
  el.innerHTML = `<img src="../assets/icon.png" alt=""><h1>Ciao, sono <span>Orion</span></h1>
    <p>Il tuo assistente intelligente, tutto sul tuo PC. Come posso aiutarti?</p><div class="suggestions"></div>`;
  for (const s of SUGGESTIONS) {
    const b = document.createElement("button");
    b.className = "sugg";
    b.innerHTML = `<b>${esc(s.t)}</b><span>${esc(s.s)}</span>`;
    b.onclick = () => { $("input").value = s.p; autosize(); $("input").focus(); };
    el.querySelector(".suggestions").appendChild(b);
  }
  return el;
}
// Prima configurazione: installa il motore (se manca) e scarica il primo modello
const FIRST_MODEL = "qwen3:8b";
let setup = { running: false, engine: null, error: null };
function setupScreen() {
  const el = document.createElement("div");
  el.className = "setup";
  const pull = pulls.get(FIRST_MODEL);
  const engineDone = !engineError;
  const eng = setup.engine;
  const engineText = engineDone ? "Pronto" : !eng ? "Da installare (circa 2 GB)"
    : eng.phase === "download" ? `Download ${eng.pct}%` : eng.phase === "install" ? "Installazione…" : "Avvio…";
  const engPct = engineDone ? 100 : eng?.phase === "download" ? eng.pct : eng ? 100 : 0;
  const modelText = pull ? pull.status : "Qwen 3 · 8B, circa 5,2 GB";
  const busy = setup.running || !!pull;
  el.innerHTML = `<img src="../assets/icon.png" alt=""><h2>Benvenuto in Orion</h2>
    <p>Prepariamo il tuo assistente. Si fa una volta sola: poi Orion funziona anche senza internet.</p>
    <div class="setup-steps">
      <div class="setup-step ${engineDone ? "done" : eng ? "on" : ""}">
        <div class="sn">${engineDone ? ICON.check : "1"}</div>
        <div class="info"><b>Motore di intelligenza artificiale</b><span>${esc(engineText)}</span>
          <div class="progress"><i style="width:${engPct}%"></i></div></div>
      </div>
      <div class="setup-step ${pull ? "on" : ""}">
        <div class="sn">2</div>
        <div class="info"><b>Cervello di Orion</b><span>${esc(modelText)}</span>
          <div class="progress"><i style="width:${pull ? pull.pct : 0}%"></i></div></div>
      </div>
    </div>
    ${setup.error ? `<div class="err-box" style="margin-top:14px"><span>${esc(setup.error)}</span></div>` : ""}
    <button class="primary big" id="runSetup" ${busy ? "disabled" : ""}>${busy ? "Preparazione in corso…" : setup.error ? "Riprova" : "Prepara Orion"}</button>
    <p class="help">Serve una connessione a internet solo per questa preparazione.</p>
    <p><button class="ghost" id="otherModels">Scegli un altro modello</button></p>`;
  el.querySelector("#runSetup").onclick = runSetup;
  el.querySelector("#otherModels").onclick = openSettings;
  el.querySelector("#otherModels").disabled = !!engineError;
  return el;
}
async function runSetup() {
  if (setup.running) return;
  setup = { running: true, engine: null, error: null };
  renderMessages();
  if (engineError) {
    setup.engine = { phase: "download", pct: 0 };
    renderMessages();
    const r = await api.installEngine();
    if (!r.ok) { setup = { running: false, engine: null, error: r.error }; renderMessages(); return; }
    await refreshModels();
  }
  setup.running = false;
  if (!models.length) await startPull(FIRST_MODEL);
  if (!models.length && !setup.error) setup.error = "Il download del modello non è riuscito. Controlla la connessione e riprova.";
  renderMessages();
}
api.onEngine((d) => { if (setup.running) { setup.engine = d; if (!current()) renderMessages(); } });
function userEl(m) {
  const el = document.createElement("div");
  el.className = "msg user";
  const files = document.createElement("div");
  files.className = "files";
  for (const img of m.images || []) files.insertAdjacentHTML("beforeend", `<img src="data:image/png;base64,${img}" alt="">`);
  for (const f of m.files || []) files.insertAdjacentHTML("beforeend", `<span class="chip">${ICON.file}${esc(f.name)}</span>`);
  if (files.children.length) el.appendChild(files);
  if (m.text) { const b = document.createElement("div"); b.className = "bubble"; b.textContent = m.text; el.appendChild(b); }
  return el;
}
function aiEl(m, { index, streaming } = {}) {
  const el = document.createElement("div");
  el.className = "msg ai" + (streaming ? " streaming" : "");
  el.innerHTML = `<img class="avatar" src="../assets/icon.png" alt="">
    <div class="ai-body">
      <div class="ai-name">Orion <small>${esc(modelName(m._model))}</small></div>
      <details class="thinking" hidden><summary>${ICON.chevron}<span class="tl">Ragionamento</span></summary><div class="tbody"></div></details>
      <div class="status-line" hidden></div>
      <div class="md"></div>
      <div class="note" hidden></div>
      <div class="actions"></div>
    </div>`;
  el._m = m;
  paintAi(el);
  if (m._note) { const n = el.querySelector(".note"); n.hidden = false; n.textContent = m._note; }
  if (!streaming) addActions(el, index);
  return el;
}
function paintAi(el) {
  const m = el._m;
  const th = el.querySelector(".thinking");
  if (m.thinking) { th.hidden = false; th.querySelector(".tbody").textContent = m.thinking; }
  el.querySelector(".md").replaceChildren(renderMd(m.content));
  let extra = el.querySelector(".extra");
  if (!extra) { extra = document.createElement("div"); extra.className = "extra"; el.querySelector(".md").after(extra); }
  extra.innerHTML = (m.image ? `<img class="gen-img" src="${m.image}" alt="">` : "") +
    (m.sources?.length ? `<div class="sources">${m.sources.slice(0, 8).map((s, i) => `<a class="source" href="${esc(s.url)}" target="_blank" title="${esc(s.title)}"><b>${i + 1}</b><span>${esc(hostOf(s.url))}</span></a>`).join("")}</div>` : "");
}
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
function addActions(el, index) {
  const acts = el.querySelector(".actions");
  acts.innerHTML = "";
  const copy = document.createElement("button");
  copy.className = "act"; copy.innerHTML = ICON.copy + "Copia";
  copy.onclick = () => { navigator.clipboard.writeText(el._m.content); copy.innerHTML = ICON.check + "Copiato"; setTimeout(() => (copy.innerHTML = ICON.copy + "Copia"), 1600); };
  acts.appendChild(copy);
  const chat = current();
  if (chat && index === chat.messages.length - 1) {
    const re = document.createElement("button");
    re.className = "act"; re.innerHTML = ICON.retry + "Rigenera";
    re.onclick = regenerate;
    acts.appendChild(re);
  }
}

// ---------- scroll ----------
let stick = true;
$("scroll").addEventListener("scroll", () => {
  const s = $("scroll");
  stick = s.scrollHeight - s.scrollTop - s.clientHeight < 80;
});
function scrollBottom(force) { if (force || stick) $("scroll").scrollTop = $("scroll").scrollHeight; }

// ---------- invio ----------
const input = $("input");
function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 260) + "px"; updateSend(); }
function updateSend() {
  const b = $("sendBtn");
  b.classList.toggle("stop", !!active);
  b.title = active ? "Interrompi (Esc)" : "Invia";
  b.disabled = !active && !input.value.trim() && !pending.length;
}
input.addEventListener("input", autosize);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!active) submit(); }
});
$("sendBtn").onclick = () => (active ? stop() : submit());

function submit() {
  const text = input.value.trim();
  if ((!text && !pending.length) || active) return;

  let chat = current();
  if (!chat) {
    chat = { id: uid(), title: (text || pending[0]?.name || "Nuova chat").replace(/\s+/g, " ").slice(0, 60), created: Date.now(), updated: Date.now(), messages: [] };
    chats.push(chat); currentId = chat.id;
    $("messages").innerHTML = "";
  }
  let msg_wantImage = false;
  const msg = { role: "user", text };
  const imgs = pending.filter(p => p.image).map(p => p.image);
  const mimes = pending.filter(p => p.image).map(p => p.mime || "image/png");
  if (settings.model === "cloud" && (/^\/immagine\b/i.test(text) || /^(disegna|genera|crea|fammi)\s+(un[a']?\s+)?(immagine|disegno|illustrazione|logo)\b/i.test(text))) msg_wantImage = true;
  const files = pending.filter(p => p.fileText != null).map(p => ({ name: p.name, text: p.fileText }));
  if (imgs.length) { msg.images = imgs; msg.mimes = mimes; }
  if (msg_wantImage) msg.wantImage = true;
  if (files.length) msg.files = files;
  chat.messages.push(msg);
  chat.updated = Date.now();
  $("messages").appendChild(userEl(msg));
  input.value = ""; pending = []; renderAttachments(); autosize();
  renderList(); persist();
  run(chat);
}
function regenerate() {
  const chat = current();
  if (!chat || active) return;
  if (chat.messages.at(-1)?.role === "assistant") chat.messages.pop();
  renderMessages();
  run(chat);
}
// Converte la chat nel formato che capisce il modello
function toModelMessages(msgs) {
  return msgs.map(m => {
    if (m.role === "assistant") return { role: "assistant", content: m.content };
    let content = m.text || "";
    for (const f of m.files || []) content += `\n\n[File allegato: ${f.name}]\n\`\`\`\n${f.text}\n\`\`\``;
    return { role: "user", content: content.trim(), images: m.images };
  });
}

async function run(chat) {
  const reqId = uid();
  const model = settings.model;
  const lastUser = [...chat.messages].reverse().find(x => x.role === "user");
  const think = !!modelInfo(model)?.caps.includes("thinking") && shouldThink(lastUser);
  const m = { role: "assistant", content: "", thinking: "", _model: model };
  const el = aiEl(m, { streaming: true });
  const status = el.querySelector(".status-line");
  const th = el.querySelector(".thinking");
  const tl = th.querySelector(".tl");
  const setStatus = (html) => { status.hidden = !html; status.innerHTML = html || ""; };
  setStatus(`<span class="dots"><i></i><i></i><i></i></span><span class="shimmer">Orion si sta preparando…</span>`);
  $("messages").appendChild(el);
  markLast(); scrollBottom(true);

  active = { reqId, chatId: chat.id };
  updateSend();

  let raf = 0;
  const repaint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintAi(el); scrollBottom(); }); };
  handlers.set(reqId, (ev) => {
    if (ev.type === "started") setStatus(think ? "" : `<span class="dots"><i></i><i></i><i></i></span><span class="shimmer">Sta scrivendo…</span>`);
    if (ev.type === "thinking") {
      if (th.hidden) { th.hidden = false; tl.className = "tl shimmer"; tl.textContent = "Sta ragionando…"; setStatus(""); }
      m.thinking += ev.text; th.querySelector(".tbody").textContent = m.thinking; scrollBottom();
    }
    if (ev.type === "status") setStatus(`<span class="dots"><i></i><i></i><i></i></span><span class="shimmer">${esc(ev.text)}</span>`);
    if (ev.type === "sources") { m.sources = ev.sources; repaint(); }
    if (ev.type === "text") {
      if (!m.content) { setStatus(""); tl.className = "tl"; tl.textContent = "Ragionamento"; }
      m.content += ev.text; repaint();
    }
  });

  let res;
  if (model === "cloud" && lastUser.wantImage) {
    setStatus(`<span class="dots"><i></i><i></i><i></i></span><span class="shimmer">Disegna l'immagine…</span>`);
    const r = await api.cloudImage(lastUser.text.replace(/^\/immagine\s*/i, ""));
    res = r.ok ? { ok: true, content: "Ecco la tua immagine ✨", image: r.image } : r;
  } else if (model === "cloud") {
    const msgs = chat.messages.map((x) => {
      const base = toModelMessages([x])[0];
      const out = { role: base.role, content: base.content || (x.image ? "(Ho creato un'immagine)" : "") };
      if (x === lastUser && x.images?.length) out.images = x.images.map((b, i) => `data:${x.mimes?.[i] || "image/png"};base64,${b}`);
      return out;
    });
    res = await api.cloudSend({ reqId, messages: msgs, mode: think ? "deep" : "fast" });
  } else {
    res = await api.send({ reqId, messages: toModelMessages(chat.messages), model, think });
  }
  handlers.delete(reqId);
  cancelAnimationFrame(raf);
  const stillHere = currentId === chat.id;
  active = null; updateSend();
  el.classList.remove("streaming");
  setStatus(""); tl.className = "tl"; tl.textContent = "Ragionamento";

  if (res.ok) {
    m.content = (res.content || "").trim();
    m.thinking = (res.thinking || "").trim();
    if (res.sources?.length) m.sources = res.sources;
    if (res.image) m.image = res.image;
    if (res.stopped) m._note = "Risposta interrotta.";
    if (!m.content && !m.thinking && !m.image) {
      const last = chat.messages.pop();
      if (stillHere) { input.value = last.text || ""; autosize(); renderMessages(); }
      persist(); renderList();
      return;
    }
    chat.messages.push(m);
    chat.updated = Date.now();
    persist(); renderList();
    if (stillHere) { renderMessages(); scrollBottom(); }
  } else if (stillHere) {
    const box = document.createElement("div");
    box.className = "err-box";
    box.innerHTML = `<span>${esc(res.error)}</span><button>Riprova</button>`;
    box.querySelector("button").onclick = () => { el.remove(); run(chat); };
    el.querySelector(".md").replaceChildren(box);
  }
}
function stop() { if (active) api.stop(active.reqId); }
api.onEvent((ev) => handlers.get(ev.reqId)?.(ev));

// ---------- allegati ----------
const IMG = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const TEXT_EXT = /\.(txt|md|csv|json|js|ts|py|html|css|xml|yml|yaml|java|c|cpp|h|cs|go|rs|php|rb|sql|log|ini|bat|ps1|sh)$/i;
async function addFiles(files) {
  for (const f of files) {
    if (IMG.includes(f.type)) {
      if (!modelInfo(settings.model)?.caps.includes("vision")) { toast("Questo modello non vede le immagini: scegli Orion Cloud in alto."); continue; }
      if (f.size > 20e6) { toast(`${f.name} è troppo grande`); continue; }
      pending.push({ name: f.name, image: await b64(f), mime: f.type, preview: URL.createObjectURL(f) });
    } else if (f.type.startsWith("text/") || TEXT_EXT.test(f.name)) {
      if (f.size > 400e3) { toast(`${f.name} è troppo lungo per il modello`); continue; }
      pending.push({ name: f.name, fileText: await f.text() });
    } else {
      toast(`Formato non supportato: ${f.name}`);
    }
  }
  renderAttachments(); updateSend();
}
function b64(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = rej; r.readAsDataURL(file); });
}
function renderAttachments() {
  const box = $("attachments");
  box.innerHTML = "";
  pending.forEach((p, i) => {
    const el = document.createElement("div");
    el.className = "att";
    el.innerHTML = (p.preview ? `<img src="${p.preview}" alt="">` : `<span class="chip">${ICON.file}${esc(p.name)}</span>`) + `<button class="x" title="Rimuovi">${ICON.x}</button>`;
    el.querySelector(".x").onclick = () => { pending.splice(i, 1); renderAttachments(); updateSend(); };
    box.appendChild(el);
  });
}
$("attachBtn").onclick = () => $("fileInput").click();
$("fileInput").onchange = (e) => { addFiles([...e.target.files]); e.target.value = ""; };
input.addEventListener("paste", (e) => {
  const files = [...e.clipboardData.files];
  if (files.length) { e.preventDefault(); addFiles(files); }
});
let dragDepth = 0;
window.addEventListener("dragenter", (e) => { if (e.dataTransfer.types.includes("Files")) { dragDepth++; $("dropOverlay").classList.add("on"); } });
window.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; $("dropOverlay").classList.remove("on"); } });
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => { e.preventDefault(); dragDepth = 0; $("dropOverlay").classList.remove("on"); addFiles([...e.dataTransfer.files]); });

// ---------- barra in alto ----------
function renderTopbar() {
  $("modelLabel").textContent = models.length ? modelName(settings.model) : "Nessun modello";
  const menu = $("modelMenu");
  menu.innerHTML = "";
  for (const mo of models) {
    const b = document.createElement("button");
    b.className = "picker-opt" + (mo.id === settings.model ? " sel" : "");
    const extra = [mo.caps.includes("thinking") && "ragiona", mo.caps.includes("vision") && "vede immagini"].filter(Boolean).join(" · ");
    b.innerHTML = `<div><div class="n">${esc(mo.name)}</div><div class="s">${mo.id === "cloud" ? "Online · il più intelligente · web, foto, immagini" : gb(mo.size) + (extra ? " · " + extra : "") + " · sul PC"}</div></div><span class="check">${ICON.check}</span>`;
    b.onclick = () => { settings.model = mo.id; persistSettings(); renderTopbar(); $("modelPicker").classList.remove("open"); };
    menu.appendChild(b);
  }
  if (models.length) menu.insertAdjacentHTML("beforeend", `<div class="picker-sep"></div>`);
  const manage = document.createElement("button");
  manage.className = "picker-opt manage";
  manage.innerHTML = `${ICON.gear}<span>Gestisci modelli…</span>`;
  manage.onclick = () => { $("modelPicker").classList.remove("open"); openSettings(); };
  menu.appendChild(manage);
  const canThink = !!modelInfo(settings.model)?.caps.includes("thinking");
  $("thinkSeg").style.display = canThink ? "" : "none";
  document.querySelectorAll("#thinkSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === settings.thinkMode));
  updateSend();
}
$("modelBtn").onclick = (e) => { e.stopPropagation(); $("modelPicker").classList.toggle("open"); };
document.addEventListener("click", (e) => { if (!e.target.closest("#modelPicker")) $("modelPicker").classList.remove("open"); });
document.querySelectorAll("#thinkSeg button").forEach(b => b.onclick = () => {
  settings.thinkMode = b.dataset.v; persistSettings(); renderTopbar();
  toast({ off: "Veloce: risponde subito, senza ragionare", auto: "Auto: ragiona solo quando serve", on: "Profondo: ragiona sempre prima di rispondere" }[b.dataset.v]);
});

// ---------- modelli ----------
let modelsLoaded = false;
const CLOUD = { id: "cloud", name: "Orion Cloud", size: 0, caps: ["thinking", "vision", "cloud"] };
async function refreshModels() {
  const res = await api.listModels();
  modelsLoaded = true;
  engineError = res.ok ? null : res.error;
  models = [CLOUD, ...(res.ok ? res.models : [])];
  if (!modelInfo(settings.model)) settings.model = "cloud";
  renderTopbar();
  if ($("settings").open) renderModelLists();
  if (!current()) renderMessages();
}
async function startPull(id) {
  id = id.trim();
  if (!id || pulls.has(id)) return;
  pulls.set(id, { status: "Avvio…", pct: 0 });
  rerenderPulls();
  const res = await api.pullModel(id);
  pulls.delete(id);
  if (res.ok) { toast(`${modelName(id)} è pronto!`); settings.model = id; persistSettings(); }
  else if (!res.cancelled) toast(res.error || "Download non riuscito");
  await refreshModels();
  rerenderPulls();
}
api.onPull(({ model, status, completed, total }) => {
  const p = pulls.get(model);
  if (!p) return;
  if (total) p.pct = Math.floor((completed || 0) / total * 100);
  p.status = /pulling|downloading/i.test(status) ? `Download ${p.pct}%` : /verifying/i.test(status) ? "Verifica…" : /writing|success/i.test(status) ? "Quasi pronto…" : "Preparazione…";
  rerenderPulls();
});
function rerenderPulls() {
  if ($("settings").open) renderModelLists();
  if (!current() && !models.length) renderMessages();
}
function renderModelLists() {
  const inst = $("installedList");
  inst.innerHTML = models.length ? "" : `<p class="help">${engineError ? esc(engineError) : "Nessun modello installato. Scaricane uno qui sotto."}</p>`;
  for (const mo of models) {
    const row = document.createElement("div");
    row.className = "model-row";
    row.innerHTML = `<div class="info"><div class="n">${esc(mo.name)}
        ${mo.caps.includes("thinking") ? '<span class="tag t">ragiona</span>' : ""}
        ${mo.caps.includes("vision") ? '<span class="tag v">vede immagini</span>' : ""}</div>
      <div class="s">${esc(mo.id)} · ${gb(mo.size)}</div></div>
      <button class="rm" title="Elimina dal PC">${ICON.trash}</button>`;
    row.querySelector(".rm").onclick = async () => {
      if (!confirm(`Eliminare ${mo.name} dal computer? Potrai riscaricarlo in seguito.`)) return;
      const r = await api.deleteModel(mo.id);
      if (!r.ok) toast(r.error);
      refreshModels();
    };
    inst.appendChild(row);
  }
  const cat = $("catalogList");
  cat.innerHTML = "";
  const ids = new Set([...catalog.map(c => c.id), ...pulls.keys()]);
  for (const id of ids) {
    if (modelInfo(id)) continue;
    const c = catalog.find(x => x.id === id) || { id, name: id, desc: "Modello personalizzato", size: "" };
    const p = pulls.get(id);
    const row = document.createElement("div");
    row.className = "model-row";
    row.innerHTML = `<div class="info"><div class="n">${esc(c.name)}</div>
      <div class="s">${esc(c.desc)}${c.size ? " · " + c.size : ""}</div>
      ${p ? `<div class="progress"><i style="width:${p.pct}%"></i></div><div class="s">${esc(p.status)}</div>` : ""}</div>
      <button class="${p ? "" : "dl"}">${p ? "Annulla" : "Scarica"}</button>`;
    row.querySelector("button").onclick = () => p ? api.cancelPull(id) : startPull(id);
    cat.appendChild(row);
  }
}
$("customPull").onclick = () => { const v = $("customModel").value.trim(); if (v) { $("customModel").value = ""; startPull(v); } };

// ---------- impostazioni ----------
function openSettings() {
  renderModelLists();
  if (!$("settings").open) $("settings").showModal();
}
$("openSettings").onclick = openSettings;
$("closeSettings").onclick = () => $("settings").close();
$("clearAll").onclick = () => {
  if (!confirm("Eliminare tutte le chat? Non si può annullare.")) return;
  if (active) stop();
  chats = []; persist(); newChat(); $("settings").close(); toast("Chat eliminate");
};

// ---------- scorciatoie ----------
$("newChat").onclick = newChat;
$("search").addEventListener("input", renderList);
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key.toLowerCase() === "n") { e.preventDefault(); newChat(); }
  if (e.key === "Escape" && active) stop();
});

// ---------- avvio ----------
(async () => {
  catalog = await api.catalog();
  // si tengono solo le chat nel formato attuale
  chats = (await api.loadChats()).filter(c => c.messages?.every(m => typeof m.content === "string" || m.role === "user" && "text" in m));
  settings = { ...settings, ...(await api.loadSettings()) };
  if (!["off", "auto", "on"].includes(settings.thinkMode)) settings.thinkMode = "auto";
  delete settings.think;
  renderList(); renderMessages(); autosize();
  await refreshModels();
  input.focus();
})();
