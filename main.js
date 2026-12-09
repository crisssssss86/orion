// Orion - processo principale: finestra, salvataggi e collegamento ai modelli locali (Ollama)
const { app, BrowserWindow, ipcMain, shell, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const OLLAMA = process.env.ORION_OLLAMA_URL || "http://127.0.0.1:11434";

const SYSTEM_PROMPT = `Sei Orion, un assistente di intelligenza artificiale capace, preciso e cordiale, che funziona interamente sul computer dell'utente.
- Il tuo nome è Orion. Se ti chiedono chi sei, rispondi che sei Orion.
- Rispondi nella lingua dell'utente (di solito italiano), in modo chiaro e ben organizzato.
- Sui problemi difficili ragiona passo per passo e verifica calcoli e codice prima di rispondere.
- Se non sei sicuro di qualcosa, dillo apertamente invece di inventare.
- Non hai accesso a internet: per fatti molto recenti avvisa che le tue informazioni potrebbero non essere aggiornate.
- Usa Markdown quando aiuta (titoli brevi, elenchi, tabelle, blocchi di codice con il linguaggio indicato).
- Non usare mai LaTeX né il simbolo $ per le formule: scrivile in testo semplice con i simboli normali, per esempio 17 × 23 = 391, 3/4, √81 = 9, x² + 2x.
- Per le domande semplici rispondi in modo breve e diretto.`;

// Modelli consigliati per un PC con ~8 GB di memoria video
const CATALOG = [
  { id: "qwen3:8b", name: "Qwen 3 · 8B", desc: "Il migliore tuttofare: ragiona, scrive codice, parla bene italiano.", size: "5,2 GB" },
  { id: "gemma3:12b", name: "Gemma 3 · 12B", desc: "Di Google. Capisce anche le immagini.", size: "8,1 GB" },
  { id: "deepseek-r1:8b", name: "DeepSeek R1 · 8B", desc: "Specializzato nel ragionamento e nella matematica.", size: "5,2 GB" },
  { id: "llama3.1:8b", name: "Llama 3.1 · 8B", desc: "Di Meta. Veloce e affidabile.", size: "4,9 GB" },
  { id: "qwen3:4b", name: "Qwen 3 · 4B", desc: "Leggero e velocissimo, per PC meno potenti.", size: "2,6 GB" },
];

// ---------- salvataggi ----------
const dataDir = () => app.getPath("userData");
const chatsFile = () => path.join(dataDir(), "chats.json");
const settingsFile = () => path.join(dataDir(), "settings.json");
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}

// ---------- Ollama ----------
function ollamaExe() {
  const candidates = [
    path.join(process.env.LOCALAPPDATA || "", "Programs", "Ollama", "ollama.exe"),
    path.join(process.env.ProgramFiles || "", "Ollama", "ollama.exe"),
  ];
  return candidates.find(p => fs.existsSync(p)) || "ollama";
}
async function ping() {
  try { const r = await fetch(OLLAMA + "/api/version", { signal: AbortSignal.timeout(1500) }); return r.ok; } catch { return false; }
}
let starting = null;
async function ensureOllama() {
  if (await ping()) return { ok: true };
  if (!starting) {
    starting = (async () => {
      try {
        const child = spawn(ollamaExe(), ["serve"], { detached: true, stdio: "ignore", windowsHide: true });
        child.on("error", () => {});
        child.unref();
      } catch {}
      for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 500)); if (await ping()) return true; }
      return false;
    })();
  }
  const ok = await starting;
  starting = null;
  return ok ? { ok: true } : { ok: false, error: "Il motore dei modelli (Ollama) non è installato o non parte. Scaricalo da ollama.com e riapri Orion." };
}
async function ollama(pathname, body, opts = {}) {
  const r = await fetch(OLLAMA + pathname, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    ...opts,
  });
  if (!r.ok) {
    let msg = r.statusText;
    try { msg = (await r.json()).error || msg; } catch {}
    throw new Error(msg);
  }
  return r;
}
// Legge una risposta in streaming riga per riga (NDJSON)
async function* lines(res) {
  const decoder = new TextDecoder();
  let buf = "";
  for await (const chunk of res.body) {
    buf += decoder.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) yield JSON.parse(line);
    }
  }
  if (buf.trim()) yield JSON.parse(buf);
}

const capCache = new Map();
async function capabilities(model) {
  if (capCache.has(model)) return capCache.get(model);
  try {
    const info = await (await ollama("/api/show", { model })).json();
    const caps = info.capabilities || [];
    capCache.set(model, caps);
    return caps;
  } catch { return []; }
}

// ---------- finestra ----------
let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 820, minHeight: 560,
    title: "Orion",
    backgroundColor: "#0d0e12",
    icon: path.join(__dirname, "assets", "icon.png"),
    titleBarStyle: "hidden",
    titleBarOverlay: { color: "#0d0e12", symbolColor: "#c9cbd3", height: 40 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (url !== win.webContents.getURL()) {
      e.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });
}

// I test automatici usano una cartella dati separata, per non toccare le chat vere
if (process.env.ORION_TEST_DIR) app.setPath("userData", path.join(process.env.ORION_TEST_DIR, "userdata"));

// Al primo avvio porta in Orion le chat e le impostazioni del vecchio Fable, se ci sono
function migrateFromFable() {
  if (process.env.ORION_TEST_DIR) return;
  const oldDir = path.join(app.getPath("appData"), "fable");
  for (const name of ["chats.json", "settings.json"]) {
    const from = path.join(oldDir, name), to = path.join(dataDir(), name);
    try { if (fs.existsSync(from) && !fs.existsSync(to)) { fs.mkdirSync(dataDir(), { recursive: true }); fs.copyFileSync(from, to); } } catch {}
  }
}
migrateFromFable();

app.whenReady().then(() => {
  createWindow();
  ensureOllama();
  if (process.env.ORION_TEST_DIR) {
    const log = (m) => fs.appendFileSync(path.join(process.env.ORION_TEST_DIR, "log.txt"), m + "\n");
    log("start");
    runSelfTest(process.env.ORION_TEST_DIR).catch(e => { log("ERR " + e.stack); app.quit(); });
  }
});
app.on("window-all-closed", () => app.quit());

// ---------- IPC: dati ----------
ipcMain.handle("chats:load", () => readJSON(chatsFile(), []));
ipcMain.handle("chats:save", (_e, chats) => { writeJSON(chatsFile(), chats); return true; });
ipcMain.handle("settings:load", () => readJSON(settingsFile(), {}));
ipcMain.handle("settings:save", (_e, s) => { writeJSON(settingsFile(), s); return true; });
ipcMain.handle("catalog", () => CATALOG);

// ---------- IPC: installazione automatica del motore (Ollama) ----------
const OLLAMA_SETUP_URL = "https://ollama.com/download/OllamaSetup.exe";
let engineInstall = null;
ipcMain.handle("engine:install", (event) => {
  if (engineInstall) return engineInstall;
  const send = (d) => { if (!event.sender.isDestroyed()) event.sender.send("engine:progress", d); };
  engineInstall = (async () => {
    try {
      if (await ping()) return { ok: true };
      const file = path.join(app.getPath("temp"), "OllamaSetup.exe");
      send({ phase: "download", pct: 0 });
      const res = await fetch(OLLAMA_SETUP_URL);
      if (!res.ok) throw new Error("download non riuscito (" + res.status + ")");
      const total = Number(res.headers.get("content-length")) || 0;
      const out = fs.createWriteStream(file);
      let got = 0, lastPct = -1;
      for await (const chunk of res.body) {
        got += chunk.length;
        if (!out.write(chunk)) await new Promise(r => out.once("drain", r));
        const pct = total ? Math.floor(got / total * 100) : 0;
        if (pct !== lastPct) { lastPct = pct; send({ phase: "download", pct }); }
      }
      await new Promise((r, j) => out.end(e => (e ? j(e) : r())));
      send({ phase: "install" });
      const code = await new Promise((resolve) => {
        const p = spawn(file, ["/VERYSILENT", "/SUPPRESSMSGBOXES", "/NORESTART", "/SP-"], { windowsHide: true });
        p.on("error", () => resolve(-1));
        p.on("exit", resolve);
      });
      if (code !== 0) throw new Error("l'installazione è stata annullata o non è riuscita");
      try { fs.unlinkSync(file); } catch {}
      send({ phase: "start" });
      const st = await ensureOllama();
      if (!st.ok) throw new Error("il motore è installato ma non si avvia. Riavvia il PC e riapri Orion");
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "Preparazione non riuscita: " + e.message + "." };
    } finally { engineInstall = null; }
  })();
  return engineInstall;
});

// ---------- IPC: modelli ----------
ipcMain.handle("models:list", async () => {
  const st = await ensureOllama();
  if (!st.ok) return st;
  try {
    const { models } = await (await ollama("/api/tags")).json();
    const out = [];
    for (const m of models || []) {
      const caps = await capabilities(m.name);
      const known = CATALOG.find(c => c.id === m.name);
      out.push({ id: m.name, name: known?.name || m.name, size: m.size, caps });
    }
    return { ok: true, models: out };
  } catch (e) { return { ok: false, error: e.message }; }
});

const pulls = new Map();
ipcMain.handle("models:pull", async (event, model) => {
  const st = await ensureOllama();
  if (!st.ok) return st;
  const ctrl = new AbortController();
  pulls.set(model, ctrl);
  try {
    const res = await ollama("/api/pull", { model, stream: true }, { signal: ctrl.signal });
    for await (const p of lines(res)) {
      if (p.error) throw new Error(p.error);
      if (!event.sender.isDestroyed()) event.sender.send("pull:progress", { model, status: p.status, completed: p.completed, total: p.total });
    }
    capCache.delete(model);
    return { ok: true };
  } catch (e) {
    if (ctrl.signal.aborted) return { ok: false, cancelled: true };
    return { ok: false, error: /not found|file does not exist/i.test(e.message) ? `Il modello "${model}" non esiste nella libreria di Ollama.` : e.message };
  } finally { pulls.delete(model); }
});
ipcMain.handle("models:cancelPull", (_e, model) => { pulls.get(model)?.abort(); return true; });
ipcMain.handle("models:delete", async (_e, model) => {
  try { await ollama("/api/delete", { model }, { method: "DELETE" }); return { ok: true }; }
  catch (e) { return { ok: false, error: e.message }; }
});

// ---------- IPC: Orion Cloud (cervello online: più intelligente, web, foto, immagini) ----------
const CLOUD_API = process.env.ORION_API || "https://orionassistant.xyz/api";

ipcMain.handle("cloud:chat", async (event, { reqId, messages, mode }) => {
  const send = (type, data) => { if (!event.sender.isDestroyed()) event.sender.send("chat:event", { reqId, type, ...data }); };
  const ctrl = new AbortController();
  running.set(reqId, ctrl);
  let content = "", thinking = "", sources = [], started = false;
  try {
    const res = await fetch(`${CLOUD_API}/chat`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
      body: JSON.stringify({ messages, mode, web: "auto" }),
    });
    if (!res.ok) {
      let msg = `Errore ${res.status}`;
      try { msg = (await res.json()).error || msg; } catch {}
      return { ok: false, error: msg };
    }
    for await (const ev of lines(res)) {
      if (!started && (ev.t === "text" || ev.t === "think")) { started = true; send("started", {}); }
      if (ev.t === "status" && ev.v === "web") send("status", { text: "Cerca sul web…" });
      if (ev.t === "sources") { sources = ev.v; send("sources", { sources }); }
      if (ev.t === "think") { thinking += ev.v; send("thinking", { text: ev.v }); }
      if (ev.t === "text") { content += ev.v; send("text", { text: ev.v }); }
      if (ev.t === "error") return { ok: false, error: ev.v };
    }
    return { ok: true, content, thinking, sources };
  } catch (e) {
    if (ctrl.signal.aborted) return { ok: true, stopped: true, content, thinking, sources };
    return { ok: false, error: /fetch failed|ENOTFOUND|ECONNREFUSED|network/i.test(e.message) ? "Orion Cloud non è raggiungibile. Controlla la connessione, oppure scegli un modello sul PC." : e.message };
  } finally { running.delete(reqId); }
});

ipcMain.handle("cloud:image", async (_e, prompt) => {
  try {
    const res = await fetch(`${CLOUD_API}/image`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
    const d = await res.json();
    return res.ok && d.image ? { ok: true, image: d.image } : { ok: false, error: d.error || "Immagine non riuscita" };
  } catch { return { ok: false, error: "Orion Cloud non è raggiungibile. Controlla la connessione." }; }
});

// ---------- IPC: chat ----------
const running = new Map();
ipcMain.handle("chat:stop", (_e, reqId) => { running.get(reqId)?.abort(); return true; });

ipcMain.handle("chat:send", async (event, { reqId, messages, model, think }) => {
  const send = (type, data) => { if (!event.sender.isDestroyed()) event.sender.send("chat:event", { reqId, type, ...data }); };
  const st = await ensureOllama();
  if (!st.ok) return st;

  const caps = await capabilities(model);
  const body = {
    model,
    stream: true,
    messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages.map(m => {
      const msg = { role: m.role, content: m.content || "" };
      if (m.images?.length && caps.includes("vision")) msg.images = m.images;
      return msg;
    })],
    // 8192 fa stare un modello da 8B tutto sulla scheda video (8 GB): oltre, una parte finisce sul processore ed è ~2,3 volte più lento
    options: { num_ctx: 8192 },
    keep_alive: "15m",
  };
  if (caps.includes("thinking")) body.think = !!think;

  const ctrl = new AbortController();
  running.set(reqId, ctrl);
  let content = "", thinking = "", doneReason = null;
  try {
    const res = await ollama("/api/chat", body, { signal: ctrl.signal });
    let started = false;
    for await (const chunk of lines(res)) {
      if (chunk.error) throw new Error(chunk.error);
      const m = chunk.message || {};
      if (!started) { started = true; send("started", {}); }
      if (m.thinking) { thinking += m.thinking; send("thinking", { text: m.thinking }); }
      if (m.content) { content += m.content; send("text", { text: m.content }); }
      if (chunk.done) doneReason = chunk.done_reason;
    }
    return { ok: true, content, thinking, doneReason };
  } catch (e) {
    if (ctrl.signal.aborted) return { ok: true, stopped: true, content, thinking };
    let msg = e.message || String(e);
    if (/not found/i.test(msg)) msg = `Il modello "${model}" non è installato. Scaricalo da Impostazioni → Modelli.`;
    else if (/memory|out of memory|CUDA/i.test(msg)) msg = "Memoria insufficiente per questo modello. Prova un modello più piccolo.";
    else if (/fetch failed|ECONNREFUSED/i.test(msg)) msg = "Il motore dei modelli (Ollama) si è fermato. Riprova tra qualche secondo.";
    return { ok: false, error: msg };
  } finally { running.delete(reqId); }
});

// ---------- test automatico (solo con ORION_TEST_DIR) ----------
async function runSelfTest(dir) {
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const shot = async (name) => fs.writeFileSync(path.join(dir, name), (await win.webContents.capturePage()).toPNG());
  const js = (code) => win.webContents.executeJavaScript(code);
  win.webContents.on("console-message", (e) => fs.appendFileSync(path.join(dir, "console.txt"), e.message + "\n"));
  await wait(Number(process.env.ORION_TEST_DELAY) || 3000);
  await shot("1-avvio.png");
  if (process.env.ORION_TEST_OPEN) {
    await js(`document.querySelector(".chat-item")?.click(); document.querySelector(".thinking")?.setAttribute("open", "")`);
    await wait(4000);
    win.webContents.invalidate();
    await wait(500);
    await shot("5-chat.png");
  }
  const prompt = process.env.ORION_TEST_PROMPT;
  if (prompt) {
    await js(`(() => { const i = document.getElementById("input"); i.value = ${JSON.stringify(prompt)}; i.dispatchEvent(new Event("input")); document.getElementById("sendBtn").click(); })()`);
    for (let i = 0; i < 180; i++) {
      await wait(1000);
      if (await js(`!document.querySelector(".msg.ai.streaming")`)) break;
      if (i === 8) await shot("2-durante.png");
    }
    await wait(500);
    await shot("3-risposta.png");
  }
  if (process.env.ORION_TEST_SETTINGS) {
    await js(`document.getElementById("openSettings").click()`);
    await wait(1200);
    await shot("4-impostazioni.png");
  }
  app.quit();
}
