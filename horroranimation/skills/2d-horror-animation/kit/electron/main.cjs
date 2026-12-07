const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#050914",
    title: "DreadRules Renderer",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false
    }
  });

  win.loadFile(path.join(__dirname, "../web/index.html"));
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle("dr:save-file", async (_event, payload) => {
  const name = payload?.name || "dreadrules-render.webm";
  const data = payload?.data;

  const result = await dialog.showSaveDialog(win, {
    defaultPath: name
  });

  if (result.canceled || !result.filePath) return null;

  let buffer;

  if (Array.isArray(data)) {
    buffer = Buffer.from(data);
  } else if (data instanceof ArrayBuffer) {
    buffer = Buffer.from(data);
  } else if (data?.buffer) {
    buffer = Buffer.from(data.buffer);
  } else {
    buffer = Buffer.from(String(data || ""));
  }

  fs.writeFileSync(result.filePath, buffer);
  return result.filePath;
});

ipcMain.handle("dr:open-file", async (_event, payload) => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openFile"],
    filters: payload?.filters || [
      { name: "DreadRules files", extensions: ["json", "dreadrules", "glb", "gltf", "png", "webp", "jpg", "jpeg", "mp3", "wav", "ogg"] },
      { name: "All files", extensions: ["*"] }
    ]
  });

  if (result.canceled || !result.filePaths.length) return null;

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

  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});
