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

window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  const fromDesktop = params.has("fromDesktop");

  if (!fromDesktop) return;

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

  document.body.appendChild(btn);

  const label = document.createElement("div");
  label.textContent = "Starting DreadRules preview...";
  label.style.cssText = [
    "position:fixed",
    "right:14px",
    "bottom:14px",
    "z-index:99999",
    "background:rgba(0,0,0,0.65)",
    "color:#cbd5e1",
    "border:1px solid rgba(255,255,255,0.18)",
    "border-radius:8px",
    "padding:7px 10px",
    "font:12px Arial,sans-serif"
  ].join(";");

  document.body.appendChild(label);

  const inject = document.createElement("script");
  inject.textContent = `
    (function () {
      let frame = 0;
      let started = false;

      function fitCanvas() {
        const canvas = document.querySelector("canvas");
        if (!canvas) return;

        canvas.style.width = "auto";
        canvas.style.height = "100vh";
        canvas.style.maxWidth = "100vw";
        canvas.style.maxHeight = "100vh";
        canvas.style.objectFit = "contain";
        canvas.style.display = "block";
        canvas.style.margin = "0 auto";
      }

      function startPreview() {
        if (started) return;

        if (!window.ready || typeof window.renderFrame !== "function") {
          requestAnimationFrame(startPreview);
          return;
        }

        started = true;

        const status = document.querySelector("body > div:last-child");
        if (status) status.textContent = "Preview running";

        const total = Number(window.N || 1800);

        function loop() {
          try {
            fitCanvas();
            window.renderFrame(frame % total);
            frame += 1;
          } catch (error) {
            const status = document.querySelector("body > div:last-child");
            if (status) status.textContent = "Preview error: " + error.message;
            console.error(error);
            return;
          }

          requestAnimationFrame(loop);
        }

        loop();
      }

      window.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
          window.location.href = "./desktop.html";
        }
      });

      startPreview();
    })();
  `;

  document.documentElement.appendChild(inject);
});
