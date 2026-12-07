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
  const path = location.pathname.toLowerCase();
  const params = new URLSearchParams(location.search);

  const isDesktopMenu = path.endsWith("/desktop.html") || path === "/" || path === "";
  const isPreviewPage =
    params.has("fromDesktop") ||
    path.endsWith("/index.html") ||
    path.includes("index.html");

  if (!isDesktopMenu && isPreviewPage) {
    injectPreviewUI();
  }
});

function injectPreviewUI() {
  if (document.getElementById("dr-preview-ui")) return;

  const state = {
    frame: 0,
    playing: true,
    ready: false,
    rendering: false,
    cancelled: false,
    lastError: null
  };

  const style = document.createElement("style");
  style.textContent = `
    :root {
      --dr-bg: #0b0707;
      --dr-panel: rgba(18, 14, 13, 0.86);
      --dr-panel-solid: #181211;
      --dr-line: rgba(255, 255, 255, 0.14);
      --dr-line-strong: rgba(255, 255, 255, 0.24);
      --dr-text: #f4ece8;
      --dr-muted: #a99b94;
      --dr-dim: #746a65;
      --dr-orange: #ff7643;
      --dr-orange-2: #ff9b6f;
      --dr-red: #ff5f57;
      --dr-blue: #60a5fa;
      --dr-green: #55d27d;
      --dr-shadow: 0 18px 60px rgba(0, 0, 0, 0.48);
      --dr-font: Arial, Helvetica, sans-serif;
      --dr-mono: Consolas, "Courier New", monospace;
    }

    html,
    body {
      background: #000 !important;
      margin: 0 !important;
      overflow: hidden !important;
    }

    canvas {
      display: block !important;
      width: auto !important;
      height: 100vh !important;
      max-width: 100vw !important;
      max-height: 100vh !important;
      object-fit: contain !important;
      margin: 0 auto !important;
      background: #000 !important;
    }

    #dr-preview-ui {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      pointer-events: none;
      color: var(--dr-text);
      font-family: var(--dr-font);
    }

    #dr-preview-ui * {
      box-sizing: border-box;
    }

    .dr-topbar,
    .dr-left,
    .dr-bottom,
    .dr-toast {
      pointer-events: auto;
    }

    .dr-topbar {
      position: absolute;
      top: 12px;
      left: 12px;
      right: 12px;
      height: 46px;
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 0 10px;
      border: 1px solid var(--dr-line);
      border-radius: 12px;
      background: var(--dr-panel);
      box-shadow: var(--dr-shadow);
      backdrop-filter: blur(14px);
    }

    .dr-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .dr-mark {
      width: 28px;
      height: 28px;
      display: grid;
      place-items: center;
      border: 1px solid rgba(255, 118, 67, 0.48);
      border-radius: 8px;
      background: rgba(255, 118, 67, 0.14);
      color: var(--dr-orange);
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.04em;
    }

    .dr-brand-title {
      font-size: 13px;
      font-weight: 800;
      line-height: 1.05;
      white-space: nowrap;
    }

    .dr-brand-sub {
      margin-top: 2px;
      color: var(--dr-muted);
      font-family: var(--dr-mono);
      font-size: 10px;
      line-height: 1;
      white-space: nowrap;
    }

    .dr-project {
      min-width: 0;
      overflow: hidden;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--dr-muted);
      font-size: 12px;
      font-weight: 700;
    }

    .dr-top-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .dr-btn {
      height: 32px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      border: 1px solid var(--dr-line-strong);
      border-radius: 8px;
      padding: 0 11px;
      background: rgba(255, 255, 255, 0.07);
      color: var(--dr-text);
      font: 800 12px var(--dr-font);
      cursor: pointer;
      user-select: none;
    }

    .dr-btn:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    .dr-btn:active {
      transform: translateY(1px);
    }

    .dr-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .dr-btn.primary {
      border-color: var(--dr-orange);
      background: var(--dr-orange);
      color: #160d09;
    }

    .dr-btn.primary:hover {
      background: var(--dr-orange-2);
    }

    .dr-btn.blue {
      border-color: rgba(96, 165, 250, 0.7);
      background: rgba(96, 165, 250, 0.18);
      color: #dbeafe;
    }

    .dr-btn.red {
      border-color: rgba(255, 95, 87, 0.7);
      background: rgba(255, 95, 87, 0.18);
      color: #ffe4e1;
    }

    .dr-btn.ghost {
      border-color: transparent;
      background: transparent;
      color: var(--dr-muted);
    }

    .dr-left {
      position: absolute;
      top: 72px;
      left: 12px;
      width: 278px;
      display: grid;
      gap: 10px;
    }

    .dr-card {
      border: 1px solid var(--dr-line);
      border-radius: 14px;
      background: var(--dr-panel);
      box-shadow: var(--dr-shadow);
      backdrop-filter: blur(14px);
      overflow: hidden;
    }

    .dr-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 11px 12px;
      border-bottom: 1px solid var(--dr-line);
    }

    .dr-card-title {
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.1em;
      color: var(--dr-muted);
      text-transform: uppercase;
    }

    .dr-badge {
      display: inline-flex;
      align-items: center;
      height: 21px;
      padding: 0 7px;
      border: 1px solid rgba(85, 210, 125, 0.34);
      border-radius: 999px;
      background: rgba(85, 210, 125, 0.12);
      color: #bbf7d0;
      font: 800 10px var(--dr-font);
      text-transform: uppercase;
    }

    .dr-card-body {
      display: grid;
      gap: 10px;
      padding: 12px;
    }

    .dr-status {
      min-height: 36px;
      color: var(--dr-muted);
      font-size: 12px;
      line-height: 1.45;
    }

    .dr-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .dr-meter {
      height: 7px;
      overflow: hidden;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
    }

    .dr-meter-fill {
      width: 0%;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--dr-orange), var(--dr-blue));
    }

    .dr-facts {
      display: grid;
      gap: 7px;
    }

    .dr-fact {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: var(--dr-muted);
      font-size: 11px;
    }

    .dr-fact strong {
      max-width: 148px;
      overflow: hidden;
      color: var(--dr-text);
      font-family: var(--dr-mono);
      font-size: 11px;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dr-range {
      width: 100%;
      accent-color: var(--dr-orange);
    }

    .dr-bottom {
      position: absolute;
      left: 12px;
      right: 12px;
      bottom: 12px;
      height: 114px;
      display: grid;
      grid-template-rows: 38px 1fr;
      border: 1px solid var(--dr-line);
      border-radius: 14px;
      background: var(--dr-panel);
      box-shadow: var(--dr-shadow);
      backdrop-filter: blur(14px);
      overflow: hidden;
    }

    .dr-transport {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 0 12px;
      border-bottom: 1px solid var(--dr-line);
    }

    .dr-timecode {
      font-family: var(--dr-mono);
      font-size: 12px;
      color: var(--dr-text);
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    .dr-mini {
      color: var(--dr-muted);
      font-family: var(--dr-mono);
      font-size: 10px;
      white-space: nowrap;
    }

    .dr-timeline {
      position: relative;
      overflow: hidden;
      background:
        repeating-linear-gradient(
          to right,
          transparent 0,
          transparent calc(5% - 1px),
          rgba(255,255,255,0.07) calc(5% - 1px),
          rgba(255,255,255,0.07) 5%
        );
    }

    .dr-playhead {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0%;
      width: 1px;
      background: var(--dr-orange);
      z-index: 3;
    }

    .dr-playhead::before {
      content: "";
      position: absolute;
      top: 0;
      left: -5px;
      width: 11px;
      height: 8px;
      border-radius: 0 0 4px 4px;
      background: var(--dr-orange);
    }

    .dr-track {
      position: absolute;
      left: 12px;
      right: 12px;
      height: 22px;
      border-radius: 5px;
      overflow: hidden;
    }

    .dr-track.video {
      top: 10px;
      background: rgba(96, 165, 250, 0.14);
    }

    .dr-track.audio {
      top: 39px;
      background: rgba(20, 184, 166, 0.12);
    }

    .dr-clip {
      position: absolute;
      inset: 2px 0;
      display: flex;
      align-items: center;
      padding: 0 8px;
      border-radius: 4px;
      font: 800 10px var(--dr-font);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .dr-clip.video {
      border: 1px solid rgba(96, 165, 250, 0.72);
      background: rgba(37, 99, 235, 0.42);
      color: #dbeafe;
    }

    .dr-clip.audio {
      border: 1px solid rgba(20, 184, 166, 0.72);
      background: rgba(13, 148, 136, 0.36);
      color: #ccfbf1;
    }

    .dr-toast {
      position: absolute;
      right: 12px;
      top: 72px;
      width: 306px;
      display: none;
      border: 1px solid var(--dr-line);
      border-radius: 14px;
      background: var(--dr-panel);
      box-shadow: var(--dr-shadow);
      backdrop-filter: blur(14px);
      padding: 12px;
    }

    .dr-toast.show {
      display: block;
    }

    .dr-toast-title {
      color: var(--dr-text);
      font-size: 13px;
      font-weight: 900;
    }

    .dr-toast-body {
      margin-top: 4px;
      color: var(--dr-muted);
      font-size: 12px;
      line-height: 1.45;
    }

    .dr-center-help {
      position: absolute;
      left: 50%;
      top: 50%;
      width: min(380px, calc(100vw - 48px));
      transform: translate(-50%, -50%);
      padding: 18px;
      border: 1px solid var(--dr-line);
      border-radius: 16px;
      background: rgba(18, 14, 13, 0.72);
      box-shadow: var(--dr-shadow);
      text-align: center;
      pointer-events: auto;
      backdrop-filter: blur(12px);
    }

    .dr-center-help.hide {
      display: none;
    }

    .dr-center-title {
      font-size: 18px;
      font-weight: 900;
      color: var(--dr-text);
    }

    .dr-center-body {
      margin-top: 7px;
      color: var(--dr-muted);
      font-size: 13px;
      line-height: 1.45;
    }

    @media (max-width: 780px) {
      .dr-project {
        display: none;
      }

      .dr-left {
        width: calc(100vw - 24px);
        right: 12px;
      }

      .dr-card.extra {
        display: none;
      }

      .dr-bottom {
        height: 126px;
      }

      .dr-topbar {
        grid-template-columns: 1fr auto;
      }
    }
  `;
  document.documentElement.appendChild(style);

  const ui = document.createElement("div");
  ui.id = "dr-preview-ui";
  ui.innerHTML = `
    <div class="dr-topbar">
      <div class="dr-brand">
        <div class="dr-mark">DR</div>
        <div>
          <div class="dr-brand-title">DreadRules Preview</div>
          <div class="dr-brand-sub">scene-only renderer</div>
        </div>
      </div>

      <div class="dr-project" id="drProjectName">Waiting for renderer...</div>

      <div class="dr-top-actions">
        <button class="dr-btn ghost" id="drBackBtn">← Menu</button>
        <button class="dr-btn primary" id="drRenderBtn">Render WebM</button>
      </div>
    </div>

    <div class="dr-left">
      <section class="dr-card">
        <div class="dr-card-head">
          <div class="dr-card-title">Preview</div>
          <div class="dr-badge" id="drReadyBadge">Booting</div>
        </div>

        <div class="dr-card-body">
          <div class="dr-status" id="drStatus">Waiting for window.ready and renderFrame...</div>

          <div class="dr-grid-2">
            <button class="dr-btn" id="drPlayBtn">Pause</button>
            <button class="dr-btn" id="drRestartBtn">Restart</button>
          </div>

          <input class="dr-range" id="drScrub" type="range" min="0" max="1799" value="0">

          <div class="dr-meter">
            <div class="dr-meter-fill" id="drMeter"></div>
          </div>
        </div>
      </section>

      <section class="dr-card extra">
        <div class="dr-card-head">
          <div class="dr-card-title">Project</div>
        </div>

        <div class="dr-card-body">
          <div class="dr-facts">
            <div class="dr-fact"><span>Frame</span><strong id="drFrameFact">0 / 1800</strong></div>
            <div class="dr-fact"><span>Time</span><strong id="drTimeFact">0.00s</strong></div>
            <div class="dr-fact"><span>FPS</span><strong id="drFpsFact">30</strong></div>
            <div class="dr-fact"><span>Frames</span><strong id="drTotalFact">1800</strong></div>
            <div class="dr-fact"><span>Canvas</span><strong id="drCanvasFact">waiting</strong></div>
          </div>
        </div>
      </section>
    </div>

    <div class="dr-center-help" id="drCenterHelp">
      <div class="dr-center-title">Preview UI loaded</div>
      <div class="dr-center-body">
        If the scene is still black, the controls are working but the renderer has not produced a visible frame yet.
        Wait a few seconds, or press Ctrl+Shift+I and copy the first red Console error.
      </div>
    </div>

    <div class="dr-toast" id="drToast">
      <div class="dr-toast-title" id="drToastTitle">Status</div>
      <div class="dr-toast-body" id="drToastBody">Message</div>
    </div>

    <div class="dr-bottom">
      <div class="dr-transport">
        <div class="dr-grid-2" style="display:flex;gap:6px">
          <button class="dr-btn" id="drStepBackBtn">−1</button>
          <button class="dr-btn" id="drStepForwardBtn">+1</button>
        </div>

        <div class="dr-timecode" id="drTimecode">00:00:00:00</div>

        <div class="dr-mini" id="drDuration">00:01:00:00</div>
      </div>

      <div class="dr-timeline">
        <div class="dr-playhead" id="drPlayhead"></div>
        <div class="dr-track video">
          <div class="dr-clip video" id="drVideoClip">Scene render</div>
        </div>
        <div class="dr-track audio">
          <div class="dr-clip audio">Audio cues / ambience</div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(ui);

  const els = {
    projectName: document.getElementById("drProjectName"),
    status: document.getElementById("drStatus"),
    readyBadge: document.getElementById("drReadyBadge"),
    playBtn: document.getElementById("drPlayBtn"),
    restartBtn: document.getElementById("drRestartBtn"),
    renderBtn: document.getElementById("drRenderBtn"),
    backBtn: document.getElementById("drBackBtn"),
    scrub: document.getElementById("drScrub"),
    meter: document.getElementById("drMeter"),
    frameFact: document.getElementById("drFrameFact"),
    timeFact: document.getElementById("drTimeFact"),
    fpsFact: document.getElementById("drFpsFact"),
    totalFact: document.getElementById("drTotalFact"),
    canvasFact: document.getElementById("drCanvasFact"),
    playhead: document.getElementById("drPlayhead"),
    timecode: document.getElementById("drTimecode"),
    duration: document.getElementById("drDuration"),
    videoClip: document.getElementById("drVideoClip"),
    centerHelp: document.getElementById("drCenterHelp"),
    toast: document.getElementById("drToast"),
    toastTitle: document.getElementById("drToastTitle"),
    toastBody: document.getElementById("drToastBody"),
    stepBackBtn: document.getElementById("drStepBackBtn"),
    stepForwardBtn: document.getElementById("drStepForwardBtn")
  };

  function toast(title, body, ms = 3600) {
    els.toastTitle.textContent = title;
    els.toastBody.textContent = body;
    els.toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => els.toast.classList.remove("show"), ms);
  }

  function getTotalFrames() {
    const candidates = [
      window.N,
      window.PLAN?.N,
      window.plan?.N,
      window.__PLAN__?.N
    ];

    for (const value of candidates) {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) return Math.floor(n);
    }

    return 1800;
  }

  function getFps() {
    const candidates = [
      window.fps,
      window.FPS,
      window.PLAN?.fps,
      window.PLAN?.render?.fps,
      window.plan?.fps,
      window.__PLAN__?.fps
    ];

    for (const value of candidates) {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) return Math.floor(n);
    }

    return 30;
  }

  function getProjectTitle() {
    return (
      window.PLAN?.title ||
      window.plan?.title ||
      window.__PLAN__?.title ||
      document.title ||
      "DreadRules Scene"
    );
  }

  function fitCanvas() {
    const canvas = document.querySelector("canvas");

    if (!canvas) {
      els.canvasFact.textContent = "missing";
      return null;
    }

    canvas.style.display = "block";
    canvas.style.width = "auto";
    canvas.style.height = "100vh";
    canvas.style.maxWidth = "100vw";
    canvas.style.maxHeight = "100vh";
    canvas.style.objectFit = "contain";
    canvas.style.margin = "0 auto";
    canvas.style.background = "#000";

    els.canvasFact.textContent = `${canvas.width || "?"}×${canvas.height || "?"}`;

    return canvas;
  }

  function updateLabels() {
    const fps = getFps();
    const total = getTotalFrames();
    const frame = Math.max(0, Math.min(state.frame, total - 1));
    const seconds = frame / fps;
    const progress = total > 1 ? frame / (total - 1) : 0;

    els.projectName.textContent = getProjectTitle();
    els.scrub.max = String(total - 1);
    els.scrub.value = String(frame);
    els.meter.style.width = `${Math.round(progress * 100)}%`;
    els.playhead.style.left = `${progress * 100}%`;
    els.frameFact.textContent = `${frame} / ${total}`;
    els.timeFact.textContent = `${seconds.toFixed(2)}s`;
    els.fpsFact.textContent = String(fps);
    els.totalFact.textContent = String(total);
    els.timecode.textContent = toTimecode(seconds, fps);
    els.duration.textContent = toTimecode(total / fps, fps);
    els.videoClip.textContent = `Scene render · ${getProjectTitle()}`;
  }

  function toTimecode(seconds, fps) {
    const totalFrames = Math.max(0, Math.floor(seconds * fps));
    const frames = totalFrames % fps;
    const wholeSeconds = Math.floor(totalFrames / fps);
    const s = wholeSeconds % 60;
    const m = Math.floor(wholeSeconds / 60) % 60;
    const h = Math.floor(wholeSeconds / 3600);

    return [h, m, s, frames]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }

  function rendererReady() {
    return Boolean(window.ready && typeof window.renderFrame === "function");
  }

  function renderOneFrame() {
    fitCanvas();

    if (!rendererReady()) {
      state.ready = false;
      els.readyBadge.textContent = "Booting";
      els.status.textContent = "Waiting for window.ready and renderFrame...";
      updateLabels();
      return false;
    }

    const total = getTotalFrames();

    state.ready = true;
    state.frame = ((state.frame % total) + total) % total;

    try {
      window.renderFrame(state.frame);
      els.readyBadge.textContent = "Ready";
      els.status.textContent = state.playing
        ? "Preview running. Space = pause/play."
        : "Preview paused. Drag the slider to scrub.";
      els.centerHelp.classList.add("hide");
      updateLabels();
      return true;
    } catch (error) {
      state.lastError = error;
      els.readyBadge.textContent = "Error";
      els.status.textContent = "Render error: " + error.message;
      toast("Render error", error.message, 6000);
      console.error(error);
      updateLabels();
      return false;
    }
  }

  function loop() {
    if (!state.rendering) {
      const ok = renderOneFrame();

      if (ok && state.playing) {
        state.frame += 1;
      }
    }

    requestAnimationFrame(loop);
  }

  function chooseMimeType() {
    const types = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];

    for (const type of types) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }

    return "";
  }

  async function waitForRenderer(timeoutMs = 15000) {
    const start = Date.now();

    while (!rendererReady()) {
      if (Date.now() - start > timeoutMs) {
        throw new Error("Renderer did not become ready. window.ready/renderFrame missing.");
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }

  async function renderWebM() {
    if (state.rendering) return;

    await waitForRenderer();

    const canvas = fitCanvas();

    if (!canvas) {
      throw new Error("No canvas found.");
    }

    if (!canvas.captureStream) {
      throw new Error("canvas.captureStream is not supported in this Electron runtime.");
    }

    if (!window.MediaRecorder) {
      throw new Error("MediaRecorder is not available in this Electron runtime.");
    }

    const fps = getFps();
    const total = getTotalFrames();
    const mimeType = chooseMimeType();

    state.rendering = true;
    state.cancelled = false;
    state.playing = false;

    els.playBtn.textContent = "Play";
    els.renderBtn.disabled = true;
    els.renderBtn.textContent = "Rendering...";
    els.readyBadge.textContent = "Export";

    toast("Rendering WebM", "Do not close the window. Export runs in real time.");

    const stream = canvas.captureStream(fps);
    const chunks = [];

    const recorder = new MediaRecorder(
      stream,
      mimeType ? { mimeType, videoBitsPerSecond: 8000000 } : { videoBitsPerSecond: 8000000 }
    );

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };

    const stopped = new Promise((resolve) => {
      recorder.onstop = resolve;
    });

    recorder.start(250);

    for (let frame = 0; frame < total; frame += 1) {
      if (state.cancelled) break;

      state.frame = frame;

      window.renderFrame(frame);
      fitCanvas();
      updateLabels();

      if (frame % Math.max(1, fps) === 0) {
        const percent = Math.round((frame / total) * 100);
        els.status.textContent = `Rendering WebM... ${percent}%`;
      }

      await new Promise((resolve) => setTimeout(resolve, 1000 / fps));
    }

    recorder.stop();
    await stopped;

    stream.getTracks().forEach((track) => track.stop());

    const blob = new Blob(chunks, { type: mimeType || "video/webm" });
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));

    const title = getProjectTitle()
      .replace(/[^\w\-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase() || "dreadrules-render";

    if (window.DreadDesktop?.saveFile) {
      await window.DreadDesktop.saveFile(`${title}.webm`, bytes);
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }

    const mb = blob.size / 1024 / 1024;

    els.status.textContent = `Saved WebM. Size: ${mb.toFixed(1)} MB.`;
    toast("WebM saved", `${title}.webm · ${mb.toFixed(1)} MB`);

    state.rendering = false;
    els.renderBtn.disabled = false;
    els.renderBtn.textContent = "Render WebM";
    els.readyBadge.textContent = "Ready";
  }

  els.backBtn.addEventListener("click", () => {
    location.href = "./desktop.html";
  });

  els.playBtn.addEventListener("click", () => {
    state.playing = !state.playing;
    els.playBtn.textContent = state.playing ? "Pause" : "Play";
    renderOneFrame();
  });

  els.restartBtn.addEventListener("click", () => {
    state.frame = 0;
    renderOneFrame();
  });

  els.stepBackBtn.addEventListener("click", () => {
    state.playing = false;
    els.playBtn.textContent = "Play";
    state.frame = Math.max(0, state.frame - 1);
    renderOneFrame();
  });

  els.stepForwardBtn.addEventListener("click", () => {
    state.playing = false;
    els.playBtn.textContent = "Play";
    state.frame = Math.min(getTotalFrames() - 1, state.frame + 1);
    renderOneFrame();
  });

  els.scrub.addEventListener("input", () => {
    state.playing = false;
    els.playBtn.textContent = "Play";
    state.frame = Number(els.scrub.value);
    renderOneFrame();
  });

  els.renderBtn.addEventListener("click", () => {
    renderWebM().catch((error) => {
      console.error(error);
      state.rendering = false;
      els.renderBtn.disabled = false;
      els.renderBtn.textContent = "Render WebM";
      els.readyBadge.textContent = "Error";
      els.status.textContent = "Export failed: " + error.message;
      toast("Export failed", error.message, 7000);
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      location.href = "./desktop.html";
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      state.playing = !state.playing;
      els.playBtn.textContent = state.playing ? "Pause" : "Play";
      renderOneFrame();
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      state.playing = false;
      els.playBtn.textContent = "Play";
      state.frame = Math.max(0, state.frame - 1);
      renderOneFrame();
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      state.playing = false;
      els.playBtn.textContent = "Play";
      state.frame = Math.min(getTotalFrames() - 1, state.frame + 1);
      renderOneFrame();
    }
  });

  toast("Preview UI loaded", "Waiting for the scene renderer.");

  setTimeout(() => {
    if (!rendererReady()) {
      els.centerHelp.classList.remove("hide");
    }
  }, 2500);

  loop();
}
