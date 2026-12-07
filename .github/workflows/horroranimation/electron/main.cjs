const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: "#050914",
    title: "DreadRules Renderer",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const appHtml = path.join(__dirname, "../index.html");

  if (fs.existsSync(appHtml)) {
    mainWindow.loadFile(appHtml);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../web/index.html"));
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle("dreadrules:choose-export-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Choose export folder",
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled) return null;
  return result.filePaths[0];
});

ipcMain.handle("dreadrules:save-file", async (_event, { defaultPath, data }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath
  });

  if (result.canceled || !result.filePath) return null;

  fs.writeFileSync(result.filePath, Buffer.from(data));
  return result.filePath;
});
