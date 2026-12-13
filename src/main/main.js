const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell, screen } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { PlannerStore, PLANNER_DIR, makeId } = require("./store");

let store;
let mainWindow = null;
let tray = null;
let isQuitting = false;
const stickyWindows = new Map(); // stickyId -> BrowserWindow

// Tek örnek (Single Instance) kilidi
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function createAppIcon() {
  const iconPath = path.join(__dirname, "..", "..", "assets", "icon.png");
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath);
  }
  return nativeImage.createEmpty();
}

function broadcastState(state, source = "app") {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("planner:state-updated", state, source);
  }
  for (const [, win] of stickyWindows.entries()) {
    if (win && !win.isDestroyed()) {
      win.webContents.send("planner:state-updated", state, source);
    }
  }
  syncStickyWindowsWithState(state);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1260,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    backgroundColor: "#0f111a",
    title: "Obsidian Görev & Sınav Planlayıcı",
    icon: createAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));

  mainWindow.on("close", (e) => {
    // Eğer masaüstünde açık yapışkan not varsa sistem tepsisine küçült ki notlar kapanmasın
    if (!isQuitting && stickyWindows.size > 0 && tray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function createOrShowStickyWindow(sticky, indexOffset = 0) {
  if (stickyWindows.has(sticky.id)) {
    const existing = stickyWindows.get(sticky.id);
    if (existing && !existing.isDestroyed()) {
      existing.setAlwaysOnTop(Boolean(sticky.alwaysOnTop), "floating");
      existing.show();
      return existing;
    }
    stickyWindows.delete(sticky.id);
  }

  const display = screen.getPrimaryDisplay();
  const workArea = display.workArea;
  const defaultX = workArea.x + workArea.width - 340 - (indexOffset % 4) * 28;
  const defaultY = workArea.y + 40 + (indexOffset % 5) * 42;

  const width = sticky.bounds?.width || 310;
  const height = sticky.collapsed ? 58 : sticky.bounds?.height || 370;
  const x = Number.isFinite(sticky.bounds?.x) ? sticky.bounds.x : defaultX;
  const y = Number.isFinite(sticky.bounds?.y) ? sticky.bounds.y : defaultY;

  const win = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 250,
    minHeight: 58,
    frame: false,
    transparent: false,
    alwaysOnTop: Boolean(sticky.alwaysOnTop),
    skipTaskbar: false,
    resizable: !sticky.collapsed,
    backgroundColor: "#1b1d2a",
    title: sticky.title || "Yapışkan Not",
    icon: createAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(Boolean(sticky.alwaysOnTop), "floating");
  win.loadFile(path.join(__dirname, "..", "renderer", "sticky.html"), {
    query: { id: sticky.id },
  });

  let moveTimer = null;
  const persistBounds = () => {
    if (win.isDestroyed()) return;
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => {
      if (win.isDestroyed()) return;
      const b = win.getBounds();
      const state = store.getState();
      const idx = state.stickies.findIndex((s) => s.id === sticky.id);
      if (idx !== -1) {
        const current = state.stickies[idx];
        state.stickies[idx] = {
          ...current,
          bounds: {
            x: b.x,
            y: b.y,
            width: b.width,
            height: current.collapsed ? current.bounds?.height || 370 : b.height,
          },
        };
        store.saveState(state, "sticky-bounds");
      }
    }, 400);
  };

  win.on("moved", persistBounds);
  win.on("resized", persistBounds);

  win.on("closed", () => {
    stickyWindows.delete(sticky.id);
  });

  stickyWindows.set(sticky.id, win);
  return win;
}

function syncStickyWindowsWithState(state) {
  const activeIds = new Set();
  (state.stickies || []).forEach((st, idx) => {
    if (st.pinnedOnDesktop) {
      activeIds.add(st.id);
      if (!stickyWindows.has(st.id)) {
        createOrShowStickyWindow(st, idx);
      } else {
        const win = stickyWindows.get(st.id);
        if (win && !win.isDestroyed()) {
          win.setAlwaysOnTop(Boolean(st.alwaysOnTop), "floating");
          win.setResizable(!st.collapsed);
          const b = win.getBounds();
          const targetHeight = st.collapsed ? 58 : st.bounds?.height || 370;
          if (Math.abs(b.height - targetHeight) > 4) {
            win.setBounds({ x: b.x, y: b.y, width: b.width, height: targetHeight });
          }
        }
      }
    }
  });

  // Kapatılmış veya silinmiş yapışkan not pencerelerini temizle
  for (const [id, win] of stickyWindows.entries()) {
    if (!activeIds.has(id)) {
      if (win && !win.isDestroyed()) win.close();
      stickyWindows.delete(id);
    }
  }
}

function setupTray() {
  try {
    const icon = createAppIcon();
    tray = new Tray(icon);
    tray.setToolTip("Obsidian Görev & Sınav Planlayıcı");
    const rebuildMenu = () => {
      const menu = Menu.buildFromTemplate([
        {
          label: "Ana Planlayıcıyı Aç",
          click: () => {
            if (!mainWindow) createMainWindow();
            else {
              mainWindow.show();
              mainWindow.focus();
            }
          },
        },
        {
          label: "Yeni Masaüstü Yapışkan Notu",
          click: () => {
            const state = store.getState();
            const newSticky = {
              id: makeId("sticky"),
              title: "📌 Yeni Yapışkan Not",
              content: "",
              color: "amber",
              pinnedOnDesktop: true,
              alwaysOnTop: true,
              collapsed: false,
              subtasks: [],
            };
            state.stickies.unshift(newSticky);
            const next = store.saveState(state, "tray-new-sticky");
            broadcastState(next, "tray-new-sticky");
          },
        },
        {
          label: "Obsidian Klasörünü Aç (00-Planner)",
          click: () => shell.openPath(PLANNER_DIR),
        },
        { type: "separator" },
        {
          label: "Tamamen Çıkış Yap",
          click: () => {
            isQuitting = true;
            app.quit();
          },
        },
      ]);
      tray.setContextMenu(menu);
    };
    rebuildMenu();
    tray.on("double-click", () => {
      if (!mainWindow) createMainWindow();
      else {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (err) {
    console.error("Tray error:", err);
  }
}

function registerIpcHandlers() {
  ipcMain.handle("planner:get-state", () => store.getState());

  ipcMain.handle("planner:save-state", (_e, nextState, source = "ui") => {
    const saved = store.saveState(nextState, source);
    broadcastState(saved, source);
    return saved;
  });

  ipcMain.handle("planner:upsert-task", (_e, task) => {
    const state = store.getState();
    const idx = state.tasks.findIndex((t) => t.id === task.id);
    if (idx !== -1) state.tasks[idx] = { ...state.tasks[idx], ...task };
    else state.tasks.unshift({ ...task, id: task.id || makeId("task") });
    const saved = store.saveState(state, "ui-task");
    broadcastState(saved, "ui-task");
    return saved;
  });

  ipcMain.handle("planner:delete-task", (_e, taskId) => {
    const state = store.getState();
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    const saved = store.saveState(state, "ui-delete-task");
    broadcastState(saved, "ui-delete-task");
    return saved;
  });

  ipcMain.handle("planner:upsert-event", (_e, evt) => {
    const state = store.getState();
    const idx = state.events.findIndex((x) => x.id === evt.id);
    if (idx !== -1) state.events[idx] = { ...state.events[idx], ...evt };
    else state.events.push({ ...evt, id: evt.id || makeId("evt") });
    const saved = store.saveState(state, "ui-event");
    broadcastState(saved, "ui-event");
    return saved;
  });

  ipcMain.handle("planner:delete-event", (_e, eventId) => {
    const state = store.getState();
    state.events = state.events.filter((x) => x.id !== eventId);
    const saved = store.saveState(state, "ui-delete-event");
    broadcastState(saved, "ui-delete-event");
    return saved;
  });

  ipcMain.handle("planner:upsert-sticky", (_e, sticky) => {
    const state = store.getState();
    const idx = state.stickies.findIndex((s) => s.id === sticky.id);
    if (idx !== -1) state.stickies[idx] = { ...state.stickies[idx], ...sticky };
    else state.stickies.unshift({ ...sticky, id: sticky.id || makeId("sticky") });
    const saved = store.saveState(state, "ui-sticky");
    broadcastState(saved, "ui-sticky");
    return saved;
  });

  ipcMain.handle("planner:delete-sticky", (_e, stickyId) => {
    const state = store.getState();
    state.stickies = state.stickies.filter((s) => s.id !== stickyId);
    const saved = store.saveState(state, "ui-delete-sticky");
    broadcastState(saved, "ui-delete-sticky");
    return saved;
  });

  ipcMain.handle("planner:open-sticky", (_e, stickyId) => {
    const state = store.getState();
    const idx = state.stickies.findIndex((s) => s.id === stickyId);
    if (idx !== -1) {
      state.stickies[idx].pinnedOnDesktop = true;
      const saved = store.saveState(state, "open-sticky");
      broadcastState(saved, "open-sticky");
      const win = stickyWindows.get(stickyId);
      if (win && !win.isDestroyed()) win.focus();
      return saved;
    }
    return state;
  });

  ipcMain.handle("planner:close-sticky", (_e, stickyId) => {
    const state = store.getState();
    const idx = state.stickies.findIndex((s) => s.id === stickyId);
    if (idx !== -1) {
      state.stickies[idx].pinnedOnDesktop = false;
      const saved = store.saveState(state, "close-sticky");
      broadcastState(saved, "close-sticky");
      return saved;
    }
    return state;
  });

  ipcMain.handle("planner:open-obsidian", async () => {
    const obsidianUri = `obsidian://open?vault=studio&file=00-Planner%2FPLANNER_OZET`;
    try {
      await shell.openExternal(obsidianUri);
    } catch {
      await shell.openPath(PLANNER_DIR);
    }
    return true;
  });

  ipcMain.handle("window:control", (event, action) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return;
    if (action === "minimize") win.minimize();
    else if (action === "maximize") {
      if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    } else if (action === "close") {
      win.close();
    } else if (action === "quit-all") {
      isQuitting = true;
      app.quit();
    } else if (action === "show-main") {
      if (!mainWindow) createMainWindow();
      else {
        mainWindow.show();
        mainWindow.focus();
      }
    }
  });
}

app.whenReady().then(() => {
  store = new PlannerStore({
    onExternalChange: (newState, source) => {
      broadcastState(newState, source);
    },
  });
  store.startWatching();
  registerIpcHandlers();
  setupTray();
  createMainWindow();
  syncStickyWindowsWithState(store.getState());

  if (process.argv.includes("--smoke-test")) {
    setTimeout(() => {
      console.log("SMOKE_TEST_OK", JSON.stringify({
        tasks: store.getState().tasks.length,
        events: store.getState().events.length,
        stickies: store.getState().stickies.length,
        openStickyWindows: stickyWindows.size,
      }));
      isQuitting = true;
      app.quit();
    }, 2500);
  }
});

app.on("before-quit", () => {
  isQuitting = true;
  if (store) store.stopWatching();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
