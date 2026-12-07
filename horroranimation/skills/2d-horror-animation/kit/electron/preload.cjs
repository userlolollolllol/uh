const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("DreadDesktop", {
  isDesktop: true,

  loadProject: () => ipcRenderer.invoke("dr:load-project"),
  resetProject: () => ipcRenderer.invoke("dr:reset-project"),
  projectStatus: () => ipcRenderer.invoke("dr:project-status"),
  saveProject: () => ipcRenderer.invoke("dr:save-project"),

  saveFile: (name, data) => ipcRenderer.invoke("dr:save-file", { name, data }),
  chooseFolder: () => ipcRenderer.invoke("dr:choose-folder")
});

// Floating Back button when the scene is running (?fromDesktop=1)
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  if (!params.has("fromDesktop")) return;

  const btn = document.createElement("button");
  btn.textContent = "\u2190 Back";
  btn.style.cssText = [
    "position:fixed", "top:14px", "left:14px", "z-index:99999",
    "background:rgba(0,0,0,0.65)", "color:#fff",
    "border:1px solid rgba(255,255,255,0.25)", "border-radius:8px",
    "padding:7px 14px", "font:700 13px Arial,sans-serif",
    "cursor:pointer", "backdrop-filter:blur(6px)"
  ].join(";");
  btn.addEventListener("click", () => {
    window.location.href = "./desktop.html";
  });

  const insert = () => {
    if (document.body) document.body.appendChild(btn);
    else setTimeout(insert, 50);
  };
  insert();
});
