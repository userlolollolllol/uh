const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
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

  win.loadFile(
    path.join(__dirname, "../web/index.html")
  );
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle("dr:save-file", async (_e, { name, data }) => {
  const result = await dialog.showSaveDialog(win, {
    defaultPath: name
  });

  if (result.canceled || !result.filePath) return null;

  fs.writeFileSync(result.filePath, Buffer.from(data));
  return result.filePath;
});

ipcMain.handle("dr:open-file", async (_e, { filters }) => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openFile"],
    filters: filters || []
  });

  if (result.canceled || !result.filePaths.length) return null;

  const data = fs.readFileSync(result.filePaths[0]);
  return {
    path: result.filePaths[0],
    name: path.basename(result.filePaths[0]),
    data: Array.from(data)
  };
});

ipcMain.handle("dr:choose-folder", async () => {
  const result = await dialog.showOpenDialog(win, {
    properties: ["openDirectory", "createDirectory"]
  });

  if (result.canceled) return null;
  return result.filePaths[0];
});
