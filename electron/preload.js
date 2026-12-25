const { contextBridge, ipcRenderer } = require('electron');

// Expose safe APIs to the renderer (React app)
contextBridge.exposeInMainWorld('electronAPI', {
  savePDF: () => ipcRenderer.send('save-pdf-dialog'),
  saveAndOpenPDF: (dirPath, filename, base64Data) => ipcRenderer.invoke('save-and-open-pdf', dirPath, filename, base64Data)
});
