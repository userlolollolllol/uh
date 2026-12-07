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

  injectSceneControls();
});

function injectSceneControls() {
  const state = {
    frame: 0,
    playing: true,
    started: false,
    rendering: false
  };

  const style = document.createElement("style");
  style.textContent = `
    .dr-overlay {
      position: fixed;
      left: 14px;
      top: 14px;
      z-index: 99999;
      width: 270px;
      color: #e9eefc;
      font-family: Arial, Helvetica, sans-serif;
      background: rgba(5, 9, 20, 0.78);
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 16px;
      backdrop-filter: blur(10px);
      box-shadow: 0 20px 80px rgba(0,0,0,0.45);
      overflow: hidden;
    }

    .dr-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 12px 8px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
    }

    .dr-title {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: -0.01em;
    }

    .dr-badge {
      font-size: 10px;
      font-weight: 800;
      color: #bae6fd;
      background: rgba(56,189,248,0.13);
      border: 1px solid rgba(56,189,248,0.26);
      padding: 4px 7px;
      border-radius: 999px;
    }

    .dr-body {
      padding: 12px;
      display: grid;
      gap: 9px;
    }

    .dr-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .dr-btn {
      border: 0;
      border-radius: 10px;
      padding: 9px 10px;
      color: white;
      background: #1e293b;
      font: 800 12px Arial, sans-serif;
      cursor: pointer;
    }

    .dr-btn:hover {
      filter: brightness(1.15);
    }

    .dr-btn.primary {
      background: linear-gradient(135deg, #8b5cf6, #5b21b6);
    }

    .dr-btn.blue {
      background: linear-gradient(135deg, #38bdf8, #0369a1);
    }

    .dr-btn.red {
      background: linear-gradient(135deg, #ef4444, #7f1d1d);
    }

    .dr-status {
      font-size: 11px;
      color: #9ca3af;
      line-height: 1.35;
      min-height: 30px;
    }

    .dr-range {
      width: 100%;
      accent-color: #8b5cf6;
    }

    .dr-progress {
      height: 7px;
      background: rgba(255,255,255,0.1);
      border-radius: 999px;
      overflow: hidden;
    }

    .dr-progress > div {
      width: 0%;
      height: 100%;
      background: linear-gradient(90deg, #38bdf8, #8b5cf6);
      border-radius: inherit;
      transition: width 0.12s linear;
    }

    .dr-mini {
      display: flex;
      justify-content: space-between;
      color: #94a3b8;
      font-size: 10px;
    }

    .dr-hide {
      display: none;
    }

    canvas {
      max-width: 100vw !important;
      max-height: 100vh !important;
      width: auto !important;
      height: 100vh !important;
      object-fit: contain !important;
      display: block !important;
      margin: 0 auto !important;
      background: #000 !important;
    }
  `;
  document.documentElement.appendChild(style);

  const overlay = document.createElement("div");
  overlay.className = "dr-overlay";
  overlay.innerHTML = `
    <div class="dr-head">
      <div>
        <div class="dr-title">DreadRules Preview</div>
        <div class="dr-status" id="drStatus">Starting renderer...</div>
      </div>
      <div class="dr-badge">scene-only</div>
    </div>

    <div class="dr-body">
      <div class="dr-row">
        <button class="dr-btn" id="drBack">← Back</button>
        <button class="dr-btn" id="drPlay">Pause</button>
      </div>

      <input class="dr-range" id="drScrub" type="range" min="0" max="1800" value="0">

      <div class="dr-mini">
        <span id="drFrame">Frame 0</span>
        <span id="drTime">0.0s</span>
      </div>

      <div class="dr-progress">
        <div id="drProgress"></div>
      </div>

      <div class="dr-row">
        <button class="dr-btn" id="drRestart">Restart</button>
        <button class="dr-btn blue" id="drRender">Render WebM</button>
      </div>

      <button class="dr-btn red dr-hide" id="drCancel">Cancel Render</button>
    </div>
  `;

  document.body.appendChild(overlay);

  const status = document.getElementById("drStatus");
  const playBtn = document.getElementById("drPlay");
  const scrub = document.getElementById("drScrub");
  const frameLabel = document.getElementById("drFrame");
  const timeLabel = document.getElementById("drTime");
  const progress = document.getElementById("drProgress");
  const renderBtn = document.getElementById("drRender");
  const cancelBtn = document.getElementById("drCancel");

  document.getElementById("drBack").addEventListener("click", () => {
    window.location.href = "./desktop.html";
  });

  document.getElementById("drRestart").addEventListener("click", () => {
    state.frame = 0;
    renderOneFrame();
  });

  playBtn.addEventListener("click", () => {
    state.playing = !state.playing;
    playBtn.textContent = state.playing ? "Pause" : "Play";
  });

  scrub.addEventListener("input", () => {
    state.frame = Number(scrub.value);
    state.playing = false;
    playBtn.textContent = "Play";
    renderOneFrame();
  });

  renderBtn.addEventListener("click", () => {
    renderWebM().catch((error) => {
      console.error(error);
      status.textContent = "Render failed: " + error.message;
      state.rendering = false;
      cancelBtn.classList.add("dr-hide");
      renderBtn.disabled = false;
    });
  });

  cancelBtn.addEventListener("click", () => {
    state.rendering = false;
    status.textContent = "Cancelling render...";
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      window.location.href = "./desktop.html";
    }

    if (event.code === "Space") {
      event.preventDefault();
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? "Pause" : "Play";
    }
  });

  function getTotalFrames() {
    const n = Number(window.N || 1800);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 1800;
  }

  function getFps() {
    const fps = Number(window.fps || window.FPS || 30);
    return Number.isFinite(fps) && fps > 0 ? fps : 30;
  }

  function updateLabels() {
    const total = getTotalFrames();
    const fps = getFps();
    scrub.max = String(total - 1);
    scrub.value = String(Math.min(state.frame, total - 1));
    frameLabel.textContent = `Frame ${Math.min(state.frame, total - 1)} / ${total}`;
    timeLabel.textContent = `${(state.frame / fps).toFixed(1)}s`;
    progress.style.width = `${Math.min(100, (state.frame / Math.max(1, total - 1)) * 100)}%`;
  }

  function fitCanvas() {
    const canvas = document.querySelector("canvas");
    if (!canvas) return null;

    canvas.style.width = "auto";
    canvas.style.height = "100vh";
    canvas.style.maxWidth = "100vw";
    canvas.style.maxHeight = "100vh";
    canvas.style.objectFit = "contain";
    canvas.style.display = "block";
    canvas.style.margin = "0 auto";

    return canvas;
  }

  function renderOneFrame() {
    if (!window.ready || typeof window.renderFrame !== "function") {
      status.textContent = "Waiting for renderer...";
      return false;
    }

    const total = getTotalFrames();
    state.frame = ((state.frame % total) + total) % total;

    fitCanvas();
    window.renderFrame(state.frame);
    updateLabels();

    return true;
  }

  function previewLoop() {
    if (!state.rendering) {
      const ok = renderOneFrame();

      if (ok) {
        status.textContent = state.playing ? "Preview running" : "Preview paused";
        if (state.playing) state.frame += 1;
      }
    }

    requestAnimationFrame(previewLoop);
  }

  function chooseMimeType() {
    const options = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];

    for (const type of options) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    return "";
  }

  async function waitForRenderer() {
    const startedAt = Date.now();

    while (!window.ready || typeof window.renderFrame !== "function") {
      if (Date.now() - startedAt > 12000) {
        throw new Error("Renderer did not become ready.");
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  async function renderWebM() {
    await waitForRenderer();

    const canvas = fitCanvas();
    if (!canvas) {
      throw new Error("No canvas found.");
    }

    if (!canvas.captureStream) {
      throw new Error("This runtime does not support canvas.captureStream.");
    }

    const fps = getFps();
    const total = getTotalFrames();
    const mimeType = chooseMimeType();

    if (!window.MediaRecorder) {
      throw new Error("MediaRecorder is unavailable.");
    }

    state.rendering = true;
    state.playing = false;
    renderBtn.disabled = true;
    cancelBtn.classList.remove("dr-hide");

    status.textContent = "Rendering WebM... do not close the window.";

    const chunks = [];
    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType, videoBitsPerSecond: 8000000 } : { videoBitsPerSecond: 8000000 }
    );

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    const stopped = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    recorder.start(250);

    for (let f = 0; f < total; f += 1) {
      if (!state.rendering) break;

      state.frame = f;
      window.renderFrame(f);
      updateLabels();

      if (f % fps === 0) {
        status.textContent = `Rendering WebM... ${Math.round((f / total) * 100)}%`;
      }

      await new Promise((resolve) => setTimeout(resolve, 1000 / fps));
    }

    recorder.stop();
    await stopped;

    stream.getTracks().forEach((track) => track.stop());

    const blob = new Blob(chunks, { type: mimeType || "video/webm" });
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));

    const title =
      (document.title || "dreadrules-render")
        .replace(/[^\w\-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase() || "dreadrules-render";

    if (window.DreadDesktop && window.DreadDesktop.saveFile) {
      await window.DreadDesktop.saveFile(`${title}.webm`, bytes);
      status.textContent = `Saved WebM (${Math.round(blob.size / 1024 / 1024)} MB).`;
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${title}.webm`;
      a.click();
      status.textContent = "Downloaded WebM.";
    }

    state.rendering = false;
    cancelBtn.classList.add("dr-hide");
    renderBtn.disabled = false;
  }

  const boot = () => {
    if (state.started) return;

    if (!window.ready || typeof window.renderFrame !== "function") {
      status.textContent = "Waiting for renderer...";
      requestAnimationFrame(boot);
      return;
    }

    state.started = true;
    state.frame = 0;
    renderOneFrame();
    previewLoop();
  };

  boot();
}
