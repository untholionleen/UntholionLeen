'use strict';

const { app, BrowserWindow, shell, session } = require('electron');

const PORTAL_URL = 'https://untholionleen.github.io/UntholionLeen/';
const PORTAL_ORIGIN = new URL(PORTAL_URL).origin;

let mainWindow;

function openExternalSafely(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'https:' || url.protocol === 'mailto:' || url.protocol === 'tel:') {
      return shell.openExternal(url.href);
    }
  } catch (error) {
    console.warn('Blocked invalid external URL:', error.message);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#000000',
    title: 'UL’s Blog',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      if (new URL(url).origin === PORTAL_ORIGIN) {
        mainWindow.loadURL(url);
      } else {
        openExternalSafely(url);
      }
    } catch (error) {
      console.warn('Blocked unexpected navigation:', error.message);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, rawUrl) => {
    try {
      if (new URL(rawUrl).origin !== PORTAL_ORIGIN) {
        event.preventDefault();
        openExternalSafely(rawUrl);
      }
    } catch (error) {
      event.preventDefault();
      console.warn('Blocked malformed navigation:', error.message);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(PORTAL_URL);
}

app.whenReady().then(() => {
  app.setName('UL’s Blog');
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
    callback(permission === 'notifications');
  });
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
