const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("orion", {
  loadChats: () => ipcRenderer.invoke("chats:load"),
  saveChats: (c) => ipcRenderer.invoke("chats:save", c),
  loadSettings: () => ipcRenderer.invoke("settings:load"),
  saveSettings: (s) => ipcRenderer.invoke("settings:save", s),
  catalog: () => ipcRenderer.invoke("catalog"),
  listModels: () => ipcRenderer.invoke("models:list"),
  pullModel: (m) => ipcRenderer.invoke("models:pull", m),
  cancelPull: (m) => ipcRenderer.invoke("models:cancelPull", m),
  deleteModel: (m) => ipcRenderer.invoke("models:delete", m),
  send: (payload) => ipcRenderer.invoke("chat:send", payload),
  stop: (reqId) => ipcRenderer.invoke("chat:stop", reqId),
  onEvent: (cb) => ipcRenderer.on("chat:event", (_e, d) => cb(d)),
  onPull: (cb) => ipcRenderer.on("pull:progress", (_e, d) => cb(d)),
  installEngine: () => ipcRenderer.invoke("engine:install"),
  cloudSend: (payload) => ipcRenderer.invoke("cloud:chat", payload),
  cloudImage: (prompt) => ipcRenderer.invoke("cloud:image", prompt),
  onEngine: (cb) => ipcRenderer.on("engine:progress", (_e, d) => cb(d)),
});
