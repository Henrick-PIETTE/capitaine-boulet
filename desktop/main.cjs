/* Fenêtre native Windows, sans menu de développement ni accès Node dans le jeu. */
const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');

app.setName('Capitaine Boulet');
app.setAppUserModelId('com.capitaineboulet.game');

let mainWindow = null;
const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 810,
    minWidth: 960,
    minHeight: 540,
    useContentSize: true,
    show: false,
    center: true,
    resizable: true,
    maximizable: true,
    minimizable: true,
    fullscreenable: true,
    autoHideMenuBar: true,
    backgroundColor: '#071722',
    title: 'Capitaine Boulet',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.removeMenu();
  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  // Le jeu est entièrement local : aucune navigation externe n'est ouverte depuis le canvas.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', event => event.preventDefault());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('window-all-closed', () => app.quit());
