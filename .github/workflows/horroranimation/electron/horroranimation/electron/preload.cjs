const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("DreadRulesDesktop", {
  chooseExportFolder: () =>
    ipcRenderer.invoke("dreadrules:choose-export-folder"),

  saveFile: (payload) =>
    ipcRenderer.invoke("dreadrules:save-file", payload),

  isDesktop: true
});
