const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const http = require("http");
const path = require("path");
const fs = require("fs");

let win;
let localServer;

// The currently loaded project plan (the JSON that normally lives in web/plan.js).
// null = use the file baked into web/plan.js.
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

function startLocalServer() {
  const webRoot = path.resolve(__dirname, "../web");

  return new Promise((resolve, reject) => {
    localServer = http.createServer((request, response) => {
      try {
        const requestUrl = new URL(request.url, "http://127.0.0.1");
        let pathname = decodeURIComponent(requestUrl.pathname);

        if (pathname === "/") {
          pathname = "/index.html";
        }

        // Serve the loaded project as plan.js so the renderer uses it
        // without us ever editing the file on disk.
        if (pathname === "/plan.js" && activeProject) {
          const body =
            "// served live by the desktop app (loaded project)\n" +
            "export default " +
            JSON.stringify(activeProject, null, 1) +
            ";\n";
          response.writeHead(200, {
            "Content-Type": "text/javascript; charset=utf-8",
            "Cache-Control": "no-cache"
          });
          response.end(body);
          return;
        }

        const relativePath = pathname.replace(/^[/\\]+/, "");
        const filePath = path.resolve(webRoot, relativePath);

        if (
          filePath !== webRoot &&
          !filePath.startsWith(webRoot + path.sep)
        ) {
          response.writeHead(403, {
            "Content-Type": "text/plain; charset=utf-8"
          });
          response.end("Forbidden");
          return;
        }

        fs.readFile(filePath, (error, data) => {
          if (error) {
            response.writeHead(404, {
              "Content-Type": "text/plain; charset=utf-8"
            });
            response.end(`File not found: ${relativePath}`);
            return;
          }

          const extension = path.extname(filePath).toLowerCase();
          response.writeHead(200, {
            "Content-Type":
              MIME_TYPES[extension] || "application/octet-stream",
            "Cache-Control": "no-cache"
          });
          response.end(data);
        });
      } catch (error) {
        response.writeHead(500, {
          "Content-Type": "text/plain; charset=utf-8"
        });
        response.end(error.message);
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

  win.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL) => {
      dialog.showErrorBox(
        "DreadRules failed to load",
        [`Error ${errorCode}: ${errorDescription}`, validatedURL].join("\n")
      );
    }
  );

  win.webContents.on(
    "console-message",
    (_event, level, message, line, sourceId) => {
      console.log(`[Renderer ${level}] ${message} (${sourceId}:${line})`);
    }
  );

  await win.loadURL(`http://127.0.0.1:${port}/desktop.html`);
}

app.whenReady().then(createWindow).catch((error) => {
  dialog.showErrorBox(
    "DreadRules startup error",
    error.stack || error.message
  );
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

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow().catch(console.error);
  }
});

// Minimal check that an object looks like a DreadRules plan.
function validatePlan(plan) {
  const problems = [];
  if (!plan || typeof plan !== "object") {
    return { ok: false, problems: ["File is not a JSON object."] };
  }
  if (!Array.isArray(plan.rules) || plan.rules.length === 0) {
    problems.push("Missing a non-empty 'rules' array.");
  }
  if (!Array.isArray(plan.beats) || plan.beats.length === 0) {
    problems.push("Missing a non-empty 'beats' array.");
  }
  if (!plan.set && !plan.setting) {
    problems.push("Missing 'set' / 'setting'.");
  }
  if (typeof plan.N !== "number" || plan.N <= 0) {
    problems.push("Missing numeric frame count 'N'.");
  }
  return { ok: problems.length === 0, problems };
}

// Load a project file the user picks. Returns a summary for the UI.
ipcMain.handle("dr:load-project", async () => {
  const result = await dialog.showOpenDialog(win, {
    title: "Open DreadRules project",
    properties: ["openFile"],
    filters: [
      { name: "DreadRules project", extensions: ["dreadrules", "json"] },
      { name: "All files", extensions: ["*"] }
    ]
  });

  if (result.canceled || !result.filePaths.length) {
    return { ok: false, canceled: true };
  }

  const filePath = result.filePaths[0];

  let plan;
  try {
    plan = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return { ok: false, error: "Not valid JSON: " + error.message };
  }

  const check = validatePlan(plan);
  if (!check.ok) {
    return { ok: false, error: check.problems.join(" ") };
  }

  activeProject = plan;

  return {
    ok: true,
    name: path.basename(filePath),
    title: plan.title || "Untitled project",
    rules: plan.rules.length,
    seconds: plan.durationSeconds || Math.round((plan.N || 0) / (plan.fps || 30)),
    set: plan.set || plan.setting,
    object: plan.ruleObject || (plan.ruleObjects && plan.ruleObjects[0]) || "tv"
  };
});

// Go back to the plan.js baked into the build.
ipcMain.handle("dr:reset-project", async () => {
  activeProject = null;
  return { ok: true };
});

// Tell the UI whether a custom project is loaded (used on desktop.html load).
ipcMain.handle("dr:project-status", async () => {
  if (!activeProject) return { loaded: false };
  return {
    loaded: true,
    title: activeProject.title || "Untitled project",
    rules: Array.isArray(activeProject.rules) ? activeProject.rules.length : 0,
    seconds:
      activeProject.durationSeconds ||
      Math.round((activeProject.N || 0) / (activeProject.fps || 30)),
    set: activeProject.set || activeProject.setting
  };
});

// Save the currently loaded project back out as a .dreadrules file.
ipcMain.handle("dr:save-project", async () => {
  if (!activeProject) {
    return { ok: false, error: "No project is loaded." };
  }
  const result = await dialog.showSaveDialog(win, {
    title: "Save DreadRules project",
    defaultPath: (activeProject.title || "project")
      .replace(/[^\w\-]+/g, "-")
      .toLowerCase() + ".dreadrules",
    filters: [{ name: "DreadRules project", extensions: ["dreadrules", "json"] }]
  });
  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }
  fs.writeFileSync(result.filePath, JSON.stringify(activeProject, null, 2));
  return { ok: true, path: result.filePath };
});

// Save arbitrary bytes (a rendered video or a snapshot).
ipcMain.handle("dr:save-file", async (_event, payload) => {
  const name = payload?.name || "dreadrules-render.webm";
  const data = payload?.data;

  const result = await dialog.showSaveDialog(win, { defaultPath: name });
  if (result.canceled || !result.filePath) return null;

  let buffer;
  if (Array.isArray(data)) buffer = Buffer.from(data);
  else if (data instanceof ArrayBuffer) buffer = Buffer.from(data);
  else if (ArrayBuffer.isView(data))
    buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  else buffer = Buffer.from(String(data ?? ""));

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
