const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("DreadDesktop", {
  isDesktop: true,

  saveFile: (name, data) =>
    ipcRenderer.invoke("dr:save-file", { name, data }),

  openFile: (filters) =>
    ipcRenderer.invoke("dr:open-file", { filters }),

  chooseFolder: () =>
    ipcRenderer.invoke("dr:choose-folder")
});
