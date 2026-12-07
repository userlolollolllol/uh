const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const http = require("http");
const path = require("path");
const fs = require("fs");

let win;
let localServer;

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
        const requestUrl = new URL(
          request.url,
          "http://127.0.0.1"
        );

        let pathname = decodeURIComponent(requestUrl.pathname);

        if (pathname === "/") {
          pathname = "/index.html";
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
              MIME_TYPES[extension] ||
              "application/octet-stream",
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

  win.once("ready-to-show", () => {
    win.show();
  });

  win.webContents.on(
    "did-fail-load",
    (_event, errorCode, errorDescription, validatedURL) => {
      dialog.showErrorBox(
        "DreadRules failed to load",
        [
          `Error ${errorCode}: ${errorDescription}`,
          validatedURL
        ].join("\n")
      );
    }
  );

  win.webContents.on(
    "console-message",
    (_event, level, message, line, sourceId) => {
      console.log(
        `[Renderer ${level}] ${message} (${sourceId}:${line})`
      );
    }
  );

  await win.loadURL(
    `http://127.0.0.1:${port}/index.html?story=dread`
  );
}

app.whenReady().then(createWindow).catch((error) => {
  dialog.showErrorBox(
    "DreadRules startup error",
    error.stack || error.message
  );
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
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

ipcMain.handle("dr:save-file", async (_event, payload) => {
  const name = payload?.name || "dreadrules-render.webm";
  const data = payload?.data;

  const result = await dialog.showSaveDialog(win, {
    defaultPath: name
  });

  if (result.canceled || !result.filePath) {
    return null;
  }

  let buffer;

  if (Array.isArray(data)) {
    buffer = Buffer.from(data);
  } else if (data instanceof ArrayBuffer) {
    buffer = Buffer.from(data);
  } else if (ArrayBuffer.isView(data)) {
    buffer = Buffer.from(
      data.buffer,
      data.byteOffset,
      data.byteLength
    );
  } else {
    buffer = Buffer.from(String(data ?? ""));
  }

  fs.writeFileSync(result.filePath, buffer);
  return result.filePath;
});

ipcMain.handle("dr:open-file", async (_event, payload) => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openFile"],
    filters: payload?.filters || [
      {
        name: "DreadRules files",
        extensions: [
          "json",
          "dreadrules",
          "glb",
          "gltf",
          "png",
          "webp",
          "jpg",
          "jpeg",
          "mp3",
          "wav",
          "ogg"
        ]
      },
      {
        name: "All files",
        extensions: ["*"]
      }
    ]
  });

  if (result.canceled || !result.filePaths.length) {
    return null;
  }

  const filePath = result.filePaths[0];
  const data = fs.readFileSync(filePath);

  return {
    path: filePath,
    name: path.basename(filePath),
    data: Array.from(data)
  };
});

ipcMain.handle("dr:choose-folder", async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled || !result.filePaths.length) {
    return null;
  }

  return result.filePaths[0];
});
