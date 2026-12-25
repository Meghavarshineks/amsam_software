const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { fork } = require('child_process');
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow;
let backendProcess = null;

if (!isDev) {
  try {
    const backendPath = path.join(__dirname, '../backend/server.js');
    backendProcess = fork(backendPath, [], {
      env: { ...process.env, NODE_ENV: 'production' }
    });
    
    backendProcess.on('error', (err) => {
      console.error('Failed to start backend process:', err);
    });
  } catch (err) {
    console.error('Error forking backend process:', err);
  }
}


function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'Amsam Agency ERP',
    icon: path.join(__dirname, '../icon.ico'),
  });

  // Keep menu bar visible for development debugging
  mainWindow.setMenuBarVisibility(true);

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../frontend/dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('save-pdf-dialog', async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  const options = {
    title: 'Save Party Ledger Statement PDF',
    defaultPath: path.join(app.getPath('downloads'), 'Ledger_Statement.pdf'),
    buttonLabel: 'Save PDF',
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }]
  };

  try {
    const { canceled, filePath } = await dialog.showSaveDialog(window, options);
    if (!canceled && filePath) {
      const pdfOptions = {
        marginsType: 0,
        pageSize: 'A4',
        printBackground: true,
        printSelectionOnly: false,
        landscape: true
      };
      
      const data = await window.webContents.printToPDF(pdfOptions);
      fs.writeFileSync(filePath, data);
      event.reply('pdf-saved-success', filePath);
    }
  } catch (err) {
    console.error("PDF generation failed:", err);
  }
});

ipcMain.handle('save-and-open-pdf', async (event, dirPath, filename, base64Data) => {
  try {
    const pdfDir = dirPath || 'D:\\Amsam PDFs';
    if (!fs.existsSync(pdfDir)) {
      fs.mkdirSync(pdfDir, { recursive: true });
    }
    const cleanFilename = filename.replace(/[/\\?%*:|"<>]/g, '_');
    const filePath = path.join(pdfDir, cleanFilename);
    const buffer = Buffer.from(base64Data, 'base64');
    fs.writeFileSync(filePath, buffer);

    return { success: true, filePath };
  } catch (err) {
    console.error("Save PDF failed on target path:", err);
    // Fallback: save to downloads/Amsam PDFs
    try {
      const pdfDir = path.join(app.getPath('downloads'), 'Amsam PDFs');
      if (!fs.existsSync(pdfDir)) {
        fs.mkdirSync(pdfDir, { recursive: true });
      }
      const cleanFilename = filename.replace(/[/\\?%*:|"<>]/g, '_');
      const filePath = path.join(pdfDir, cleanFilename);
      const buffer = Buffer.from(base64Data, 'base64');
      fs.writeFileSync(filePath, buffer);
      return { success: true, filePath };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (backendProcess) {
    backendProcess.kill();
  }
});
