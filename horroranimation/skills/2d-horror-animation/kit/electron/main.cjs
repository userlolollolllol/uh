const { app, BrowserWindow, Menu, dialog, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { URL } = require("url");

const ROOT = path.resolve(__dirname, "..");
const WEB_ROOT = path.join(ROOT, "web");

let server = null;
let serverPort = 0;
let mainWindow = null;
let activeProject = null;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".wasm": "application/wasm"
};

function safeNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function safePositiveInt(value, fallback) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function safeString(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed : fallback;
}

function safeRules(input) {
  if (Array.isArray(input.rules)) {
    return input.rules
      .map((rule, index) => {
        if (typeof rule === "string") {
          return {
            number: index + 1,
            text: rule,
            kind: "phone",
            location: "phone-screen",
            startSeconds: 0,
            endSeconds: 0
          };
        }

        if (rule && typeof rule === "object") {
          return {
            number: safePositiveInt(rule.number, index + 1),
            text: safeString(rule.text, `RULE ${index + 1}`),
            kind: safeString(rule.kind, "phone"),
            location: safeString(rule.location, "phone-screen"),
            startSeconds: safeNumber(rule.startSeconds, 0),
            endSeconds: safeNumber(rule.endSeconds, 0),
            scareLevel: safeNumber(rule.scareLevel, 1),
            environmentChange: safeString(rule.environmentChange, ""),
            cameraStyle: safeString(rule.cameraStyle, ""),
            audioCue: safeString(rule.audioCue, ""),
            editTip: safeString(rule.editTip, ""),
            corrupt: safeNumber(rule.corrupt, 0),
            glitchWord: rule.glitchWord || null,
            forcedBreak: Boolean(rule.forcedBreak),
            breakReason: safeString(rule.breakReason, ""),
            consequence: safeString(rule.consequence, ""),
            final: Boolean(rule.final)
          };
        }

        return null;
      })
      .filter(Boolean);
  }

  return [
    {
      number: 1,
      text: "IF THE LUNCH LADY DOESN'T SERVE FOOD, DON'T EAT.",
      kind: "phone",
      location: "phone-screen",
      startSeconds: 30,
      endSeconds: 52
    }
  ];
}

function safeScenePage(input) {
  const requested = String(
    input?.output?.scenePage ||
    input?.scenePage ||
    "index.html"
  ).trim();

  if (/^[a-zA-Z0-9._-]+\.html$/.test(requested)) return requested;
  return "index.html";
}

function normalizeRuleObjects(input) {
  if (Array.isArray(input.ruleObjects) && input.ruleObjects.length) {
    return input.ruleObjects;
  }

  if (typeof input.ruleObject === "string" && input.ruleObject.trim()) {
    return [
      {
        kind: input.ruleObject.trim(),
        id: `${input.ruleObject.trim()}-rule-object`,
        surface: "screen",
        textStyle: "typed"
      }
    ];
  }

  return [
    {
      kind: "phone",
      id: "student-phone",
      surface: "screen",
      textStyle: "typed-handwriting"
    }
  ];
}

function normalizePlan(input) {
  if (!input || typeof input !== "object") {
    throw new Error("Project file must contain a JSON object.");
  }

  const rules = safeRules(input);

  if (!rules.length) {
    throw new Error("Project must contain at least one rule.");
  }

  const fps = safePositiveInt(input.fps, 30);
  const durationSeconds = safePositiveInt(
    input.durationSeconds || input.seconds || input.duration,
    60
  );
  const N = safePositiveInt(input.N, fps * durationSeconds);
  const scenePage = safeScenePage(input);

  const ruleObject =
    typeof input.ruleObject === "string" && input.ruleObject.trim()
      ? input.ruleObject.trim()
      : "phone";

  const width = safePositiveInt(input.output?.width, 1080);
  const height = safePositiveInt(input.output?.height, 1920);

  const plan = {
    format: safeString(input.format, "dreadrules"),
    formatVersion: safePositiveInt(input.formatVersion, 1),

    title: safeString(input.title, "DreadRules Scene"),
    shortTitle: safeString(input.shortTitle, input.title || "DreadRules"),
    logline: safeString(input.logline, ""),

    mode: "scene_only",
    sceneOnly: true,
    overlayText: false,

    scenePage,

    setting: safeString(input.setting, input.place || "school"),
    set: safeString(input.set, input.setting || input.place || "school"),
    place: safeString(input.place, input.setting || "school"),
    theme: safeString(input.theme, "rules-horror"),
    sceneScale: safeString(input.sceneScale, "spacious"),
    timeOfDay: safeString(input.timeOfDay, "day"),
    scareIntensity: safeNumber(input.scareIntensity, 7),
    jumpscareFrequency: safeString(input.jumpscareFrequency, "low"),
    decayStyle: safeString(input.decayStyle, "red-lights"),
    cameraMode: safeString(input.cameraMode, "first_person_environmental"),
    gore: safeString(input.gore, "environmental"),
    ending: safeString(input.ending, "survival"),

    durationSeconds,
    fps,
    N,
    seed: safePositiveInt(input.seed, 1013),

    output: {
      width,
      height,
      format: "webm",
      scenePage
    },

    style: input.style && typeof input.style === "object" ? input.style : {},
    ruleObject,
    ruleObjects: normalizeRuleObjects(input),
    locations: Array.isArray(input.locations) ? input.locations : [],
    rules,

    narration: Array.isArray(input.narration) ? input.narration : [],
    beats: Array.isArray(input.beats) ? input.beats : [],
    soundCues: Array.isArray(input.soundCues) ? input.soundCues : [],
    props3d: Array.isArray(input.props3d) ? input.props3d : [],
    cards2d: Array.isArray(input.cards2d) ? input.cards2d : [],
    effects: Array.isArray(input.effects) ? input.effects : []
  };

  return plan;
}

function loadJsonFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`Invalid JSON: ${err.message}`);
  }
}

function safeResolveWebPath(requestPath) {
  let pathname = requestPath;

  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    pathname = "/";
  }

  if (pathname === "/" || pathname === "") pathname = "/desktop.html";

  if (pathname === "/plan.js") {
    return { dynamicPlan: true };
  }

  const normalized = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(WEB_ROOT, normalized);

  if (!filePath.startsWith(WEB_ROOT)) {
    return null;
  }

  return { filePath };
}

function send(res, status, body, type) {
  res.writeHead(status, {
    "Content-Type": type || "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*"
  });
  res.end(body);
}

function serveFile(req, res) {
  const parsed = new URL(req.url, `http://127.0.0.1:${serverPort}`);
  const resolved = safeResolveWebPath(parsed.pathname);

  if (!resolved) {
    send(res, 403, "Forbidden");
    return;
  }

  if (resolved.dynamicPlan) {
    const planPath = path.join(WEB_ROOT, "plan.js");

    if (activeProject) {
      const body = `export default ${JSON.stringify(activeProject, null, 2)};\nwindow.PLAN = ${JSON.stringify(activeProject, null, 2)};\nwindow.DREAD_PLAN = window.PLAN;\nwindow.__PLAN__ = window.PLAN;\n`;
      send(res, 200, body, "text/javascript; charset=utf-8");
      return;
    }

    if (fs.existsSync(planPath)) {
      send(res, 200, fs.readFileSync(planPath), "text/javascript; charset=utf-8");
      return;
    }

    const fallback = normalizePlan({
      title: "DreadRules Scene",
      rules: ["IF THE SCREEN TURNS ON BY ITSELF, DO NOT TOUCH IT."],
      setting: "school",
      durationSeconds: 60,
      fps: 30
    });

    const body = `export default ${JSON.stringify(fallback, null, 2)};\nwindow.PLAN = ${JSON.stringify(fallback, null, 2)};\nwindow.DREAD_PLAN = window.PLAN;\nwindow.__PLAN__ = window.PLAN;\n`;
    send(res, 200, body, "text/javascript; charset=utf-8");
    return;
  }

  let filePath = resolved.filePath;

  try {
    if (!fs.existsSync(filePath)) {
      send(res, 404, `Not found: ${path.basename(filePath)}`);
      return;
    }

    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    if (!fs.existsSync(filePath)) {
      send(res, 404, "Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";
    send(res, 200, fs.readFileSync(filePath), type);
  } catch (err) {
    send(res, 500, err.stack || err.message);
  }
}

function startServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer(serveFile);

    server.on("error", reject);

    server.listen(0, "127.0.0.1", () => {
      serverPort = server.address().port;
      resolve(serverPort);
    });
  });
}

async function createWindow() {
  Menu.setApplicationMenu(null);

  if (!server) {
    await startServer();
  }

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    title: "DreadRules Renderer",
    backgroundColor: "#070707",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  const url = `http://127.0.0.1:${serverPort}/desktop.html`;
  await mainWindow.loadURL(url);

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

ipcMain.handle("dr:choose-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choose folder",
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled || !result.filePaths.length) {
    return { ok: false, canceled: true };
  }

  return { ok: true, path: result.filePaths[0] };
});

ipcMain.handle("dr:load-project", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Load DreadRules Project",
    filters: [
      { name: "DreadRules Project", extensions: ["dreadrules", "json"] },
      { name: "All Files", extensions: ["*"] }
    ],
    properties: ["openFile"]
  });

  if (result.canceled || !result.filePaths.length) {
    return { ok: false, canceled: true };
  }

  const filePath = result.filePaths[0];

  try {
    const raw = loadJsonFile(filePath);
    const plan = normalizePlan(raw);
    activeProject = plan;

    return {
      ok: true,
      name: path.basename(filePath),
      title: plan.title,
      rules: plan.rules.length,
      seconds: plan.durationSeconds,
      fps: plan.fps,
      set: plan.set,
      object: plan.ruleObject,
      scenePage: plan.scenePage
    };
  } catch (err) {
    return {
      ok: false,
      error: err.message || String(err)
    };
  }
});

ipcMain.handle("dr:reset-project", async () => {
  activeProject = null;
  return { ok: true };
});

ipcMain.handle("dr:project-status", async () => {
  if (!activeProject) {
    return { loaded: false };
  }

  return {
    loaded: true,
    title: activeProject.title,
    rules: activeProject.rules.length,
    seconds: activeProject.durationSeconds,
    fps: activeProject.fps,
    set: activeProject.set,
    object: activeProject.ruleObject,
    scenePage: activeProject.scenePage || "index.html"
  };
});

ipcMain.handle("dr:save-project", async (_event, payload) => {
  const suggestedName =
    payload && payload.filename
      ? payload.filename
      : "dreadrules-project.dreadrules";

  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Save DreadRules Project",
    defaultPath: suggestedName,
    filters: [
      { name: "DreadRules Project", extensions: ["dreadrules"] },
      { name: "JSON", extensions: ["json"] }
    ]
  });

  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }

  try {
    const data = payload && payload.project ? payload.project : activeProject;
    if (!data) throw new Error("No project is loaded.");

    fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), "utf8");

    return { ok: true, path: result.filePath };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

ipcMain.handle("dr:save-file", async (_event, payload) => {
  try {
    if (!payload || !payload.filename || !payload.bytes) {
      throw new Error("saveFile requires filename and bytes.");
    }

    const result = await dialog.showSaveDialog(mainWindow, {
      title: "Save Render",
      defaultPath: payload.filename,
      filters: [
        { name: "WebM Video", extensions: ["webm"] },
        { name: "All Files", extensions: ["*"] }
      ]
    });

    if (result.canceled || !result.filePath) {
      return { ok: false, canceled: true };
    }

    const bytes = payload.bytes;
    const buffer = Buffer.isBuffer(bytes)
      ? bytes
      : Buffer.from(bytes);

    fs.writeFileSync(result.filePath, buffer);

    return { ok: true, path: result.filePath };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (server) {
    try {
      server.close();
    } catch {}
    server = null;
  }

  if (process.platform !== "darwin") {
    app.quit();
  }
});
