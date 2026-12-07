const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const http = require("http");
const path = require("path");
const fs = require("fs");

let win;
let localServer;
let activeProject = null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg"
};

function safeNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function normalizeRule(rule, index, plan) {
  const number = safeNumber(rule.number ?? rule.n ?? rule.rule ?? index + 1, index + 1);
  const kind =
    rule.kind ||
    rule.displayObject ||
    rule.object ||
    rule.ruleObject ||
    plan.ruleObject ||
    "tv";

  return {
    number,
    text: String(rule.text || rule.ruleText || `Rule ${number}`),
    displayObject: kind,
    kind,
    location: rule.location || plan.place || plan.setting || plan.set || "scene",
    scareLevel: safeNumber(rule.scareLevel ?? rule.fear ?? rule.level, Math.min(10, number + 1)),
    environmentChange: rule.environmentChange || rule.env || rule.change || "The scene gets worse.",
    cameraStyle: rule.cameraStyle || rule.camera?.mode || "medium",
    audioCue: rule.audioCue || rule.sound?.cue || rule.sound || "low hum",
    editTip: rule.editTip || rule.editingInstruction || "slow push-in",
    corrupt: Number(rule.corrupt || 0),
    glitchWord: rule.glitchWord || null,
    final: Boolean(rule.final || number === (plan.rules || []).length)
  };
}

function normalizePlan(input) {
  if (!input || typeof input !== "object") {
    throw new Error("Project file is not a JSON object.");
  }

  const fps = safeNumber(input.fps || input.render?.fps, 30);
  const durationSeconds = safeNumber(
    input.durationSeconds || input.duration || (input.N ? input.N / fps : 60),
    60
  );
  const N = safeNumber(input.N, Math.round(durationSeconds * fps));

  const rawRules = Array.isArray(input.rules) ? input.rules : [];
  if (!rawRules.length) {
    throw new Error("Project is missing a non-empty rules array.");
  }

  const ruleObjectFromFirst =
    rawRules[0]?.kind ||
    rawRules[0]?.displayObject ||
    rawRules[0]?.object ||
    input.ruleObject ||
    "tv";

  const ruleObjects = Array.isArray(input.ruleObjects) && input.ruleObjects.length
    ? input.ruleObjects.map((obj) => {
        if (typeof obj === "string") return obj;
        return obj.kind || obj.type || obj.id || obj.object || ruleObjectFromFirst;
      })
    : [ruleObjectFromFirst];

  const uniqueRuleObjects = [...new Set(ruleObjects.filter(Boolean))];

  const plan = {
    title: input.title || "Untitled DreadRules Project",
    mode: "scene_only",
    sceneOnly: true,

    setting: input.setting || input.set || "school",
    set: input.set || input.setting || "school",
    theme: input.theme || input.style?.look || null,
    place: input.place || input.setting || "empty school hallway",

    ruleObject: input.ruleObject || uniqueRuleObjects[0] || "tv",
    ruleObjects: uniqueRuleObjects.length ? uniqueRuleObjects : ["tv"],

    sceneScale: input.sceneScale || "spacious",
    scareIntensity: safeNumber(input.scareIntensity, 8),
    jumpscareFrequency: input.jumpscareFrequency || "low",
    decayStyle: input.decayStyle || "cracks",
    cameraMode: input.cameraMode || input.camera?.mode || "cinematic",

    durationSeconds,
    fps,
    N,
    seed: safeNumber(input.seed, 1),
    overlayText: false,

    logline:
      input.logline ||
      `${rawRules.length} rules appear on objects inside ${input.place || input.setting || "the scene"}.`,

    rules: [],
    beats: Array.isArray(input.beats) ? input.beats : [],
    soundCues: Array.isArray(input.soundCues) ? input.soundCues : []
  };

  plan.rules = rawRules.map((rule, index) => normalizeRule(rule, index, plan));

  return plan;
}

function validatePlan(plan) {
  const problems = [];

  if (!plan || typeof plan !== "object") {
    problems.push("Project is not an object.");
  }

  if (!Array.isArray(plan.rules) || plan.rules.length === 0) {
    problems.push("Missing non-empty rules array.");
  }

  if (!plan.set && !plan.setting) {
    problems.push("Missing set/setting.");
  }

  if (typeof plan.N !== "number" || plan.N <= 0) {
    problems.push("Missing positive N frame count.");
  }

  if (typeof plan.fps !== "number" || plan.fps <= 0) {
    problems.push("Missing positive fps.");
  }

  if (!Array.isArray(plan.ruleObjects) || plan.ruleObjects.length === 0) {
    problems.push("Missing ruleObjects array.");
  }

  return {
    ok: problems.length === 0,
    problems
  };
}

function startLocalServer() {
  const webRoot = path.resolve(__dirname, "../web");

  return new Promise((resolve, reject) => {
    localServer = http.createServer((request, response) => {
      try {
        const requestUrl = new URL(request.url, "http://127.0.0.1");
        let pathname = decodeURIComponent(requestUrl.pathname);

        if (pathname === "/") pathname = "/desktop.html";

        if (pathname === "/plan.js" && activeProject) {
          const body =
            "// served live by DreadRules Renderer EXE\n" +
            "export default " +
            JSON.stringify(activeProject, null, 2) +
            ";\n";

          response.writeHead(200, {
            "Content-Type": "text/javascript; charset=utf-8",
            "Cache-Control": "no-store"
          });
          response.end(body);
          return;
        }

        const relativePath = pathname.replace(/^[/\\]+/, "");
        const filePath = path.resolve(webRoot, relativePath);

        if (filePath !== webRoot && !filePath.startsWith(webRoot + path.sep)) {
          response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
          response.end("Forbidden");
          return;
        }

        fs.readFile(filePath, (error, data) => {
          if (error) {
            response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
            response.end(`
              <!doctype html>
              <html>
                <body style="background:#050914;color:white;font-family:Arial;padding:40px">
                  <h1>DreadRules file missing</h1>
                  <p>Could not find: ${relativePath}</p>
                </body>
              </html>
            `);
            return;
          }

          const extension = path.extname(filePath).toLowerCase();
          response.writeHead(200, {
            "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
            "Cache-Control": "no-cache"
          });
          response.end(data);
        });
      } catch (error) {
        response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        response.end(error.stack || error.message);
      }
    });

    localServer.once("error", reject);
    localServer.listen(0, "127.0.0.1", () => {
      resolve(localServer.address().port);
    });
  });
}

async function createWindow() {
  const port = await startLocalServer();

  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#050914",
    title: "DreadRules Renderer",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.once("ready-to-show", () => win.show());

  win.webContents.on("console-message", (_event, level, message, line, sourceId) => {
    console.log(`[Renderer ${level}] ${message} (${sourceId}:${line})`);
  });

  win.webContents.on("did-fail-load", (_event, code, desc, url) => {
    dialog.showErrorBox("DreadRules failed to load", `Error ${code}: ${desc}\n${url}`);
  });

  await win.loadURL(`http://127.0.0.1:${port}/desktop.html`);
}

app.whenReady().then(createWindow).catch((error) => {
  dialog.showErrorBox("DreadRules startup error", error.stack || error.message);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
});

ipcMain.handle("dr:load-project", async () => {
  const result = await dialog.showOpenDialog(win, {
    title: "Open DreadRules project",
    properties: ["openFile"],
    filters: [
      { name: "DreadRules Project", extensions: ["dreadrules", "json"] },
      { name: "All Files", extensions: ["*"] }
    ]
  });

  if (result.canceled || !result.filePaths.length) {
    return { ok: false, canceled: true };
  }

  const filePath = result.filePaths[0];

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return { ok: false, error: "Not valid JSON: " + error.message };
  }

  let plan;
  try {
    plan = normalizePlan(raw);
  } catch (error) {
    return { ok: false, error: error.message };
  }

  const check = validatePlan(plan);
  if (!check.ok) {
    return { ok: false, error: check.problems.join(" ") };
  }

  activeProject = plan;

  return {
    ok: true,
    name: path.basename(filePath),
    title: plan.title,
    rules: plan.rules.length,
    seconds: plan.durationSeconds,
    set: plan.set,
    object: plan.ruleObject
  };
});

ipcMain.handle("dr:reset-project", async () => {
  activeProject = null;
  return { ok: true };
});

ipcMain.handle("dr:project-status", async () => {
  if (!activeProject) return { loaded: false };

  return {
    loaded: true,
    title: activeProject.title,
    rules: activeProject.rules.length,
    seconds: activeProject.durationSeconds,
    set: activeProject.set
  };
});

ipcMain.handle("dr:save-project", async () => {
  if (!activeProject) {
    return { ok: false, error: "No project is loaded." };
  }

  const result = await dialog.showSaveDialog(win, {
    title: "Save DreadRules project",
    defaultPath:
      activeProject.title.replace(/[^\w\-]+/g, "-").toLowerCase() + ".dreadrules",
    filters: [
      { name: "DreadRules Project", extensions: ["dreadrules"] },
      { name: "JSON", extensions: ["json"] }
    ]
  });

  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }

  fs.writeFileSync(result.filePath, JSON.stringify(activeProject, null, 2));
  return { ok: true, path: result.filePath };
});

ipcMain.handle("dr:save-file", async (_event, payload) => {
  const name = payload?.name || "dreadrules-render.webm";
  const data = payload?.data;

  const result = await dialog.showSaveDialog(win, { defaultPath: name });
  if (result.canceled || !result.filePath) return null;

  let buffer;
  if (Array.isArray(data)) buffer = Buffer.from(data);
  else if (data instanceof ArrayBuffer) buffer = Buffer.from(data);
  else if (ArrayBuffer.isView(data)) {
    buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  } else {
    buffer = Buffer.from(String(data ?? ""));
  }

  fs.writeFileSync(result.filePath, buffer);
  return result.filePath;
});

ipcMain.handle("dr:choose-folder", async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});
