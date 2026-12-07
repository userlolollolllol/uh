const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("DreadDesktop", {
  isDesktop: true,

  saveFile: (name, data) =>
    ipcRenderer.invoke("dr:save-file", { name, data }),

  openFile: (filters) =>
    ipcRenderer.invoke("dr:open-file", { filters }),

  chooseFolder: () =>
    ipcRenderer.invoke("dr:choose-folder")
});

// Inject a floating Back button when the scene is running
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  if (!params.has("fromDesktop")) return;

  const btn = document.createElement("button");
  btn.textContent = "← Back";
  btn.style.cssText = [
    "position:fixed",
    "top:14px",
    "left:14px",
    "z-index:99999",
    "background:rgba(0,0,0,0.65)",
    "color:#fff",
    "border:1px solid rgba(255,255,255,0.25)",
    "border-radius:8px",
    "padding:7px 14px",
    "font:700 13px Arial,sans-serif",
    "cursor:pointer",
    "backdrop-filter:blur(6px)"
  ].join(";");

  btn.addEventListener("click", () => {
    window.location.href = "./desktop.html";
  });

  // Wait for body to exist
  const insert = () => {
    if (document.body) {
      document.body.appendChild(btn);
    } else {
      setTimeout(insert, 50);
    }
  };
  insert();
});
