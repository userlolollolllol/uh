const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("DreadDesktop", {
  isDesktop: true,

  loadProject() {
    return ipcRenderer.invoke("dr:load-project");
  },

  resetProject() {
    return ipcRenderer.invoke("dr:reset-project");
  },

  projectStatus() {
    return ipcRenderer.invoke("dr:project-status");
  },

  saveProject(filename, project) {
    return ipcRenderer.invoke("dr:save-project", { filename, project });
  },

  saveFile(filename, bytes) {
    return ipcRenderer.invoke("dr:save-file", { filename, bytes });
  },

  chooseFolder() {
    return ipcRenderer.invoke("dr:choose-folder");
  }
});

window.addEventListener("DOMContentLoaded", () => {
  const path = window.location.pathname || "";
  const isDesktopMenu = path.endsWith("/desktop.html") || path.endsWith("desktop.html");
  const isLunchLady = path.endsWith("/lunchlady.html") || path.endsWith("lunchlady.html");

  if (isDesktopMenu) return;

  window.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      window.location.href = "./desktop.html";
    }
  });

  if (isLunchLady) {
    return;
  }

  const hasBuiltInPreviewUI =
    Boolean(document.getElementById("stage")) ||
    Boolean(document.querySelector("canvas[data-dr-output-canvas]")) ||
    Boolean(document.querySelector(".ui"));

  if (hasBuiltInPreviewUI) {
    return;
  }

  injectSmallPreviewBar();
});

function injectSmallPreviewBar() {
  if (document.getElementById("dr-preview-ui")) return;

  const bar = document.createElement("div");
  bar.id = "dr-preview-ui";
  bar.innerHTML = `
    <div class="dr-left">
      <strong>DreadRules Preview</strong>
      <span id="dr-status">Booting…</span>
    </div>
    <div class="dr-actions">
      <button id="dr-play">Pause</button>
      <button id="dr-restart">Restart</button>
      <button id="dr-render">Render WebM</button>
      <button id="dr-menu">Menu</button>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `
    #dr-preview-ui{
      position:fixed;
      left:12px;
      right:12px;
      bottom:12px;
      z-index:2147483647;
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:12px;
      padding:10px 12px;
      border:1px solid rgba(255,255,255,.16);
      border-radius:14px;
      background:rgba(15,11,10,.88);
      color:#f4ece8;
      font-family:Arial,Helvetica,sans-serif;
      box-shadow:0 18px 50px rgba(0,0,0,.42);
      backdrop-filter:blur(12px);
    }
    #dr-preview-ui .dr-left{
      display:flex;
      align-items:center;
      gap:10px;
      min-width:0;
    }
    #dr-preview-ui strong{
      font-size:13px;
      letter-spacing:.04em;
    }
    #dr-preview-ui span{
      color:#ad9d96;
      font:12px Consolas,"Courier New",monospace;
    }
    #dr-preview-ui .dr-actions{
      display:flex;
      align-items:center;
      gap:8px;
      flex-wrap:wrap;
    }
    #dr-preview-ui button{
      height:32px;
      padding:0 11px;
      border:1px solid rgba(255,255,255,.22);
      border-radius:8px;
      background:rgba(255,255,255,.08);
      color:#f4ece8;
      font-weight:800;
      cursor:pointer;
    }
    #dr-preview-ui button:hover{
      background:rgba(255,255,255,.14);
    }
    @media(max-width:640px){
      #dr-preview-ui{
        flex-direction:column;
        align-items:stretch;
      }
      #dr-preview-ui .dr-actions button{
        flex:1;
      }
    }
  `;

  document.head.appendChild(style);
  document.body.appendChild(bar);

  let playing = true;
  let frame = 0;
  let raf = 0;

  const status = document.getElementById("dr-status");
  const play = document.getElementById("dr-play");
  const restart = document.getElementById("dr-restart");
  const render = document.getElementById("dr-render");
  const menu = document.getElementById("dr-menu");

  const fps = Number(window.fps || window.FPS || window.PLAN?.fps || window.plan?.fps || 30);
  const totalFrames = Number(window.N || window.PLAN?.N || window.plan?.N || fps * 60);

  function setStatus(text) {
    if (status) status.textContent = text;
  }

  function canRenderFrame() {
    return typeof window.renderFrame === "function";
  }

  function tick() {
    if (playing && canRenderFrame()) {
      frame = (frame + 1) % totalFrames;
      window.renderFrame(frame);
      setStatus("Frame " + frame + " / " + totalFrames);
    } else if (!canRenderFrame()) {
      setStatus(window.ready ? "No renderFrame()" : "Waiting for scene…");
    }

    raf = window.requestAnimationFrame(tick);
  }

  play.addEventListener("click", () => {
    playing = !playing;
    play.textContent = playing ? "Pause" : "Play";
  });

  restart.addEventListener("click", () => {
    frame = 0;
    if (canRenderFrame()) window.renderFrame(0);
    setStatus("Restarted");
  });

  menu.addEventListener("click", () => {
    window.location.href = "./desktop.html";
  });

  render.addEventListener("click", async () => {
    try {
      await renderWebM({
        fps,
        totalFrames,
        onFrame(currentFrame) {
          frame = currentFrame;
          if (canRenderFrame()) window.renderFrame(currentFrame);
          setStatus("Rendering " + currentFrame + " / " + totalFrames);
        }
      });
      setStatus("Render finished");
    } catch (err) {
      console.error(err);
      setStatus("Render failed: " + err.message);
    }
  });

  window.addEventListener("keydown", event => {
    if (event.code === "Space") {
      event.preventDefault();
      play.click();
    }

    if (event.key === "ArrowLeft") {
      playing = false;
      play.textContent = "Play";
      frame = Math.max(0, frame - 1);
      if (canRenderFrame()) window.renderFrame(frame);
      setStatus("Frame " + frame + " / " + totalFrames);
    }

    if (event.key === "ArrowRight") {
      playing = false;
      play.textContent = "Play";
      frame = Math.min(totalFrames, frame + 1);
      if (canRenderFrame()) window.renderFrame(frame);
      setStatus("Frame " + frame + " / " + totalFrames);
    }
  });

  setStatus("Ready");
  raf = window.requestAnimationFrame(tick);
}

async function renderWebM(options) {
  const canvas =
    document.querySelector("canvas[data-dr-output-canvas]") ||
    document.querySelector("canvas#stage") ||
    document.querySelector("canvas");

  if (!canvas) {
    throw new Error("No canvas found.");
  }

  if (!canvas.captureStream || !window.MediaRecorder) {
    throw new Error("This runtime cannot record WebM.");
  }

  const fps = options.fps || 30;
  const totalFrames = options.totalFrames || fps * 60;
  const stream = canvas.captureStream(fps);

  const mimeTypes = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm"
  ];

  const mimeType = mimeTypes.find(type => MediaRecorder.isTypeSupported(type)) || "";

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 9000000
  });

  const chunks = [];

  recorder.ondataavailable = event => {
    if (event.data && event.data.size) chunks.push(event.data);
  };

  const stopped = new Promise(resolve => {
    recorder.onstop = resolve;
  });

  recorder.start(250);

  const start = performance.now();

  for (let f = 0; f <= totalFrames; f++) {
    options.onFrame(f);

    const target = start + (f / fps) * 1000;
    const wait = target - performance.now();

    if (wait > 0) {
      await new Promise(resolve => setTimeout(resolve, wait));
    } else {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }

  recorder.stop();
  await stopped;

  stream.getTracks().forEach(track => track.stop());

  const blob = new Blob(chunks, { type: "video/webm" });
  const arrayBuffer = await blob.arrayBuffer();
  const filename = safeFilename((window.PLAN?.title || document.title || "dreadrules") + ".webm");

  if (window.DreadDesktop && window.DreadDesktop.saveFile) {
    const result = await window.DreadDesktop.saveFile(filename, Array.from(new Uint8Array(arrayBuffer)));

    if (result && result.ok) {
      return result;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 10000);

  return { ok: true };
}

function safeFilename(name) {
  return String(name || "dreadrules.webm")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)
    .replace(/^\.+$/, "dreadrules.webm");
}
