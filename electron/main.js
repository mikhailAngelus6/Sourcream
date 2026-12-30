const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { app, BrowserWindow, dialog, shell } = require('electron');

// Load .env before requiring ../app so DbHelper/NeonHelper see DATABASE_URL and JWT_SECRET.
// Order: local project .env (dev) -> OS userData/.env (packaged desktop app).
dotenv.config();
const userEnvPath = path.join(app.getPath('userData'), '.env');
if (fs.existsSync(userEnvPath)) {
  dotenv.config({ path: userEnvPath });
}
if (!process.env.DATABASE_URL) {
  console.log(`[desktop] To connect PostgreSQL in packaged mode, place your .env at: ${userEnvPath}`);
}

const { startServer } = require('../app');

let mainWindow = null;
let serverHandle = null;

function isSameOrigin(targetUrl, baseUrl) {
  try {
    return new URL(targetUrl).origin === new URL(baseUrl).origin;
  } catch (_) {
    return false;
  }
}

function isExternalHttpUrl(targetUrl) {
  try {
    const protocol = new URL(targetUrl).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function resolveAppIcon() {
  if (process.platform === 'win32') {
    return path.join(__dirname, '..', 'build', 'icon.ico');
  }
  return path.join(__dirname, '..', 'build', 'icon.png');
}

function createWindow(baseUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#171717',
    autoHideMenuBar: true,
    icon: resolveAppIcon(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isSameOrigin(url, baseUrl)) {
      return { action: 'allow' };
    }
    if (isExternalHttpUrl(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!isSameOrigin(url, baseUrl)) {
      event.preventDefault();
      if (isExternalHttpUrl(url)) {
        shell.openExternal(url);
      }
    }
  });

  mainWindow.loadURL(baseUrl);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function bootDesktopApp() {
  const userDataDir = app.getPath('userData');
  const chatFile = path.join(userDataDir, 'chat.json');

  // Ensure embedded desktop mode always uses its own local server instead of a hosted BASE_URL.
  serverHandle = await startServer({
    host: '127.0.0.1',
    port: 0,
    chatFile,
    allowEphemeralApiKey: true
  });

  createWindow(serverHandle.baseUrl);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      await bootDesktopApp();
    } catch (error) {
      console.error('Failed to launch Sourcream desktop:', error);
      dialog.showErrorBox(
        'Sourcream Failed to Start',
        `Could not start the local server.\n\n${error?.message || String(error)}`
      );
      app.quit();
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0 && serverHandle) {
        createWindow(serverHandle.baseUrl);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  let isClosing = false;
  app.on('before-quit', async (event) => {
    if (serverHandle && !isClosing) {
      event.preventDefault();
      isClosing = true;
      try {
        await serverHandle.close();
      } catch (error) {
        console.error('Error while closing local server:', error?.message || error);
      }
      serverHandle = null;
      app.quit();
    }
  });
}
