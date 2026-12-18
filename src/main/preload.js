const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("plannerAPI", {
  getState: () => ipcRenderer.invoke("planner:get-state"),
  saveState: (nextState, source) => ipcRenderer.invoke("planner:save-state", nextState, source),
  upsertTask: (task) => ipcRenderer.invoke("planner:upsert-task", task),
  deleteTask: (taskId) => ipcRenderer.invoke("planner:delete-task", taskId),
  upsertEvent: (evt) => ipcRenderer.invoke("planner:upsert-event", evt),
  deleteEvent: (eventId) => ipcRenderer.invoke("planner:delete-event", eventId),
  upsertSticky: (sticky) => ipcRenderer.invoke("planner:upsert-sticky", sticky),
  deleteSticky: (stickyId) => ipcRenderer.invoke("planner:delete-sticky", stickyId),
  rebalanceSchedule: (options) => ipcRenderer.invoke("planner:rebalance-schedule", options),
  archiveCompleted: (options) => ipcRenderer.invoke("planner:archive-completed", options),
  syncDailyNote: (options) => ipcRenderer.invoke("planner:sync-daily-note", options),
  openObsidianNote: (wikiTarget) => ipcRenderer.invoke("planner:open-obsidian-note", wikiTarget),
  openStickyWindow: (stickyId) => ipcRenderer.invoke("planner:open-sticky", stickyId),
  closeStickyWindow: (stickyId) => ipcRenderer.invoke("planner:close-sticky", stickyId),
  openObsidianFolder: () => ipcRenderer.invoke("planner:open-obsidian"),
  openCalendarIcs: () => ipcRenderer.invoke("planner:open-calendar-ics"),
  windowControl: (action) => ipcRenderer.invoke("window:control", action),
  onStateUpdated: (callback) => {
    const handler = (_event, state, source) => callback(state, source);
    ipcRenderer.on("planner:state-updated", handler);
    return () => ipcRenderer.removeListener("planner:state-updated", handler);
  },
});
