const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, shell, screen } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { PlannerStore, VAULT_ROOT, PLANNER_DIR, CALENDAR_ICS, makeId } = require("./store");

let store;
let mainWindow = null;
let tray = null;
let isQuitting = false;
const stickyWindows = new Map(); // stickyId -> BrowserWindow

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
    width: 1280,
    height: 850,
    minWidth: 980,
    minHeight: 650,
    frame: false,
    backgroundColor: "#0f111a",
    title: "Obsidian Planlayıcı — Canlı Ajan Kokpiti & Masaüstü HUD",
    icon: createAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));

  mainWindow.on("close", (e) => {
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
  const defaultX = workArea.x + workArea.width - 350 - (indexOffset % 4) * 28;
  const defaultY = workArea.y + 40 + (indexOffset % 5) * 42;

  const width = sticky.bounds?.width || 320;
  const height = sticky.collapsed ? 58 : sticky.bounds?.height || 390;
  const x = Number.isFinite(sticky.bounds?.x) ? sticky.bounds.x : defaultX;
  const y = Number.isFinite(sticky.bounds?.y) ? sticky.bounds.y : defaultY;

  const win = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 260,
    minHeight: 58,
    frame: false,
    transparent: false,
    alwaysOnTop: Boolean(sticky.alwaysOnTop),
    skipTaskbar: false,
    resizable: !sticky.collapsed,
    backgroundColor: "#1b1d2a",
    title: sticky.title || "Masaüstü HUD",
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
            height: current.collapsed ? current.bounds?.height || 390 : b.height,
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
          const targetHeight = st.collapsed ? 58 : st.bounds?.height || 390;
          if (Math.abs(b.height - targetHeight) > 4) {
            win.setBounds({ x: b.x, y: b.y, width: b.width, height: targetHeight });
          }
        }
      }
    }
  });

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
    tray.setToolTip("Obsidian Planlayıcı — Canlı Ajan Kokpiti & HUD");
    const rebuildMenu = () => {
      const menu = Menu.buildFromTemplate([
        {
          label: "Ana Kokpiti Aç",
          click: () => {
            if (!mainWindow) createMainWindow();
            else {
              mainWindow.show();
              mainWindow.focus();
            }
          },
        },
        {
          label: "Yeni Masaüstü Yapışkan Notu / HUD",
          click: () => {
            const state = store.getState();
            state.stickies.unshift({
              id: makeId("sticky"),
              title: "📌 Yeni Yapışkan Not",
              content: "",
              color: "amber",
              pinnedOnDesktop: true,
              alwaysOnTop: true,
              collapsed: false,
              subtasks: [],
            });
            const next = store.saveState(state, "tray-new-sticky");
            broadcastState(next, "tray-new-sticky");
          },
        },
        {
          label: "Takvim Dosyasını Göster (PLANNER_CALENDAR.ics)",
          click: () => shell.showItemInFolder(CALENDAR_ICS),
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

    // Eğer görev HUD'a sabitlendiyse ve daha önce gizlenmiş bir HUD kartı varsa yeniden masaüstünde aç
    if (task.pinToHud) {
      const targetId = idx !== -1 ? state.tasks[idx].id : state.tasks[0].id;
      const linkedSticky = state.stickies.find((s) => s.linkedTaskId === targetId);
      if (linkedSticky) linkedSticky.pinnedOnDesktop = true;
    }

    const saved = store.saveState(state, "ui-task");
    broadcastState(saved, "ui-task");
    return saved;
  });

  ipcMain.handle("planner:delete-task", (_e, taskId) => {
    const state = store.getState();
    state.tasks = state.tasks
      .filter((t) => t.id !== taskId)
      .map((t) => ({
        ...t,
        dependsOn: Array.isArray(t.dependsOn) ? t.dependsOn.filter((depId) => depId !== taskId) : [],
      }));
    state.stickies = state.stickies.filter((s) => s.linkedTaskId !== taskId);
    const saved = store.saveState(state, "ui-delete-task");
    broadcastState(saved, "ui-delete-task");
    return saved;
  });

  ipcMain.handle("planner:rebalance-schedule", (_e, options = {}) => {
    const result = store.rebalanceSchedule(options);
    const next = store.getState();
    broadcastState(next, "ui-rebalance");
    return { result, state: next };
  });

  ipcMain.handle("planner:archive-completed", (_e, options = {}) => {
    const result = store.archiveCompleted(options);
    const next = store.getState();
    broadcastState(next, "ui-archive");
    return { result, state: next };
  });

  ipcMain.handle("planner:sync-daily-note", async (_e, options = {}) => {
    const result = store.syncDailyNote(options);
    const next = store.getState();
    broadcastState(next, "ui-daily-sync");
    if (options.openAfterSync && result.dailyNoteFile) {
      const relPath = path.relative(VAULT_ROOT, result.dailyNoteFile).replace(/\\/g, "/").replace(/\.md$/i, "");
      const vaultName = path.basename(VAULT_ROOT);
      try {
        await shell.openExternal(`obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(relPath)}`);
      } catch {
        shell.showItemInFolder(result.dailyNoteFile);
      }
    }
    return { result, state: next };
  });

  ipcMain.handle("planner:open-obsidian-note", async (_e, wikiTarget = "") => {
    const cleanRel = String(wikiTarget || "00-Planner/PLANNER_OZET").replace(/^\[\[|\]\]$/g, "").trim();
    const vaultName = path.basename(VAULT_ROOT);
    try {
      await shell.openExternal(`obsidian://open?vault=${encodeURIComponent(vaultName)}&file=${encodeURIComponent(cleanRel)}`);
    } catch {
      await shell.openPath(PLANNER_DIR);
    }
    return true;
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
    const isLinked = Boolean(sticky.linkedTaskId || (idx !== -1 && state.stickies[idx].linkedTaskId));
    const saved = store.saveState(state, "ui-sticky", { stickyEditedFirst: isLinked });
    broadcastState(saved, "ui-sticky");
    return saved;
  });

  ipcMain.handle("planner:delete-sticky", (_e, stickyId) => {
    const state = store.getState();
    const target = state.stickies.find((s) => s.id === stickyId);
    if (target?.linkedTaskId) {
      const linkedTask = state.tasks.find((t) => t.id === target.linkedTaskId);
      if (linkedTask) linkedTask.pinToHud = false;
    }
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

  ipcMain.handle("planner:open-calendar-ics", async () => {
    if (fs.existsSync(CALENDAR_ICS)) {
      shell.showItemInFolder(CALENDAR_ICS);
    } else {
      await shell.openPath(PLANNER_DIR);
    }
    return CALENDAR_ICS;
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
      const st = store.getState();
      console.log(
        "SMOKE_TEST_OK",
        JSON.stringify({
          version: st.version,
          tasks: st.tasks.length,
          events: st.events.length,
          stickies: st.stickies.length,
          scheduleHealth: st.scheduleHealth,
          hasNextAction: Boolean(st.nextAction),
          icsExists: fs.existsSync(CALENDAR_ICS),
          openStickyWindows: stickyWindows.size,
        })
      );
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
