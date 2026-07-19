const { app, BrowserWindow, Tray, Menu, globalShortcut, clipboard, nativeImage, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./database');

let win = null;
let tray = null;
let lastText = '';
let lastImageHash = '';
let pollTimer = null;
let isQuitting = false;

// ===================== 窗口 =====================

function createWindow() {
  win = new BrowserWindow({
    width: 380,
    height: 520,
    minWidth: 320,
    minHeight: 400,
    show: false,
    frame: false,
    resizable: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });

  win.on('blur', () => {
    // 点击窗口外时自动隐藏
    // 注释掉：用户可能需要参考窗口内容，保持 show/hide 由快捷键和托盘控制
  });
}

function toggleWindow() {
  if (!win) return;
  if (win.isVisible()) {
    win.hide();
  } else {
    win.show();
    win.center();
    win.focus();
  }
}

// ===================== 托盘 =====================

function createTray() {
  // 生成 16x16 蓝色图标
  const rgba = createTrayIconRGBA();
  const pngBuffer = createMinimalPNG(rgba);
  const icon = nativeImage.createFromBuffer(pngBuffer, { width: 16, height: 16 });

  tray = new Tray(icon);
  tray.setToolTip('历史粘贴板');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '打开历史粘贴板',
      click: () => {
        win.show();
        win.center();
        win.focus();
      }
    },
    { type: 'separator' },
    { label: '退出', click: () => { isQuitting = true; app.quit(); } }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', toggleWindow);
}

// 生成简单的 16x16 PNG 图标（蓝色圆角方块）
function createTrayIconRGBA() {
  const canvas = Buffer.alloc(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4;
      // 蓝色圆角方块
      const inShape = x >= 2 && x < 14 && y >= 2 && y < 14;
      // 圆角
      const corner = (x < 4 || x >= 12) && (y < 4 || y >= 12);
      const inCornerCut =
        (x === 2 && y === 2) || (x === 13 && y === 2) ||
        (x === 2 && y === 13) || (x === 13 && y === 13) ||
        (x === 2 && y === 1) || (x === 13 && y === 1) ||
        (x === 1 && y === 2) || (x === 1 && y === 13) ||
        (x === 14 && y === 2) || (x === 14 && y === 13);

      if (inShape && !inCornerCut) {
        canvas[i] = 74;     // R
        canvas[i + 1] = 158; // G
        canvas[i + 2] = 255; // B
        canvas[i + 3] = 255; // A
      } else {
        canvas[i + 3] = 0;   // transparent
      }
    }
  }

  return canvas;
}

function createMinimalPNG(rgba) {
  // 最小 PNG 编码 (16x16, RGBA)
  const zlib = require('zlib');

  function crc32(buf) {
    let c;
    const table = [];
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c;
    }
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buf.length; i++) {
      crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const typeB = Buffer.from(type, 'ascii');
    const crcInput = Buffer.concat([typeB, data]);
    const crcVal = Buffer.alloc(4);
    crcVal.writeUInt32BE(crc32(crcInput));
    return Buffer.concat([len, typeB, data, crcVal]);
  }

  // 过滤行: 每行前加 0 过滤字节
  const rawData = Buffer.alloc(16 * (1 + 16 * 4));
  for (let y = 0; y < 16; y++) {
    rawData[y * (1 + 16 * 4)] = 0; // filter none
    for (let x = 0; x < 16; x++) {
      const src = (y * 16 + x) * 4;
      const dst = y * (1 + 16 * 4) + 1 + x * 4;
      rawData[dst] = rgba[src];
      rawData[dst + 1] = rgba[src + 1];
      rawData[dst + 2] = rgba[src + 2];
      rawData[dst + 3] = rgba[src + 3];
    }
  }

  const compressed = zlib.deflateSync(rawData);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(16, 0);  // width
  ihdrData.writeUInt32BE(16, 4);  // height
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // color type (RGBA)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdrData),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// ===================== 剪贴板监听 =====================

function startClipboardPolling() {
  pollTimer = setInterval(() => {
    try {
      // 检查图片
      const img = clipboard.readImage();
      if (!img.isEmpty()) {
        const png = img.toPNG();
        // 简单哈希去重
        const crypto = require('crypto');
        const hash = crypto.createHash('md5').update(png).digest('hex');
        if (hash !== lastImageHash) {
          lastImageHash = hash;
          const filename = `${Date.now()}.png`;
          const filepath = path.join(db.IMAGE_DIR, filename);
          fs.writeFileSync(filepath, png);
          db.insertClip('image', filepath);
          notifyRenderer();
        }
        return;
      }

      // 检查文字
      const text = clipboard.readText();
      if (text && text !== lastText) {
        lastText = text;
        db.insertClip('text', text);
        notifyRenderer();
      }
    } catch (_) {
      // 剪贴板读取失败，忽略
    }
  }, 500);
}

function notifyRenderer() {
  if (win && !win.isDestroyed()) {
    win.webContents.send('new-clip');
  }
}

// ===================== IPC 处理 =====================

function setupIPC() {
  ipcMain.handle('get-clips', (_event, search) => {
    return db.getClips(search);
  });

  ipcMain.handle('copy-to-clipboard', (_event, id) => {
    const clip = db.getClipById(id);
    if (!clip) return false;

    if (clip.type === 'text') {
      clipboard.writeText(clip.content);
    } else if (clip.type === 'image') {
      if (fs.existsSync(clip.content)) {
        const img = nativeImage.createFromPath(clip.content);
        clipboard.writeImage(img);
      }
    }
    return true;
  });

  ipcMain.handle('toggle-pin', (_event, id) => {
    db.togglePin(id);
  });

  ipcMain.handle('delete-clip', (_event, id) => {
    db.deleteClip(id);
  });

  ipcMain.handle('get-settings', () => {
    return {
      retentionDays: parseInt(db.getSetting('retentionDays', '3')),
      autoStart: db.getSetting('autoStart', 'false') === 'true'
    };
  });

  ipcMain.handle('save-settings', (_event, settings) => {
    if (settings.retentionDays !== undefined) {
      db.saveSetting('retentionDays', settings.retentionDays);
    }
    if (settings.autoStart !== undefined) {
      db.saveSetting('autoStart', settings.autoStart);
      app.setLoginItemSettings({
        openAtLogin: settings.autoStart
      });
    }
  });

  ipcMain.handle('minimize-window', () => {
    if (win) win.hide();
  });

  ipcMain.handle('hide-window', () => {
    if (win) win.hide();
  });
}

// ===================== app 生命周期 =====================

// 单实例锁：防止重复启动导致剪贴板被多次捕获
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  return;
}

app.on('second-instance', () => {
  // 用户尝试启动第二个实例时，显示已有窗口
  if (win) {
    win.show();
    win.center();
    win.focus();
  }
});

app.whenReady().then(() => {
  db.init(app.getPath('userData'));

  // 开机自启动
  const autoStart = db.getSetting('autoStart', 'false') === 'true';
  app.setLoginItemSettings({ openAtLogin: autoStart });

  // 清理过期数据
  const retentionDays = parseInt(db.getSetting('retentionDays', '3'));
  db.cleanExpired(retentionDays);
  // 每天检查一次
  setInterval(() => {
    const days = parseInt(db.getSetting('retentionDays', '3'));
    db.cleanExpired(days);
  }, 24 * 60 * 60 * 1000);

  createWindow();
  setupIPC();
  createTray();
  startClipboardPolling();

  // 全局快捷键
  globalShortcut.register('CommandOrControl+Shift+V', toggleWindow);
});

app.on('window-all-closed', () => {
  // 不退出，托盘常驻
});

app.on('before-quit', () => {
  isQuitting = true;
  if (pollTimer) clearInterval(pollTimer);
  globalShortcut.unregisterAll();
});
