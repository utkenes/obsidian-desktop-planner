const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

function resolveVaultRoot() {
  if (process.env.OBSIDIAN_VAULT_PATH) return path.resolve(process.env.OBSIDIAN_VAULT_PATH);
  const studioVault = "D:\\ai-studio\\memory\\vault";
  if (fs.existsSync(studioVault)) return studioVault;
  return path.join(os.homedir(), "Documents", "Obsidian-Planner-Vault");
}

const LOCALES = {
  tr: {
    files: {
      summary: "PLANNER_OZET.md",
      tasks: "GOREVLER.md",
      events: "SINAV_VE_TESLIMLER.md",
      stickies: "YAPISKAN_NOTLAR.md",
      archive: "ARSIV.md",
      calendar: "PLANNER_CALENDAR.ics",
    },
    defaultCategory: "Genel",
    newTaskTitle: "Yeni Görev",
    newEventTitle: "Yeni Etkinlik",
    newStickyTitle: "Yapışkan Not",
    priority: { urgent: "Acil", high: "Yüksek", medium: "Orta", low: "Düşük" },
    eventType: { exam: "Sınav / Sınav Haftası", deadline: "Proje Teslimi", event: "Takvim Etkinliği" },
    drift: {
      completed: "✅ Tamamlandı",
      on_track: "🟢 Takvimde",
      at_risk: "🟡 Riskli",
      behind_schedule: "🔴 Takvim Gerisinde",
      overdue: "🔴 Süresi Geçti",
      unscheduled: "⚪ Tarihsiz",
    },
    remaining: (diff) => {
      if (diff === null) return "-";
      if (diff < 0) return `${Math.abs(diff)} gün geçti`;
      if (diff === 0) return "BUGÜN!";
      if (diff === 1) return "Yarın (1 gün)";
      return `${diff} gün kaldı`;
    },
    headers: {
      summaryTitle: "# 🎯 Obsidian Masaüstü & Ajan Planlayıcı — Canlı Kokpit",
      lastUpdated: "Son Güncelleme",
      overallProgress: "Genel Görev İlerlemesi",
      tasksCompleted: "görev tamamlandı",
      scheduleHealth: "Takvim Sağlığı",
      nextActionTitle: "## ⚡ Sıradaki Tek Aksiyon (Oturum Çapası)",
      noOpenTasks: "Tüm aktif görevler tamamlandı.",
      upcomingDeadlines: "## ⏳ Yaklaşan Sınav Haftası & Proje Teslimleri",
      deadlineTableCols: "| Tür | Başlık | Ders / Proje | Tarih | Kalan Süre | Durum |",
      noDeadlines: "| - | Kayıtlı sınav veya teslim yok | - | - | - | - |",
      doneWord: "Tamamlandı",
      tasksSection: "## ✅ Görevler, Projeler ve Sapma Durumu",
      stickiesSection: "## 📌 Masaüstü HUD & Yapışkan Notlar",
      onDesktop: "Masaüstünde",
      openWord: "Açık",
      closedWord: "Kapalı",
      tasksFileTitle: "# 📋 Yapılacak Görevler ve Alt Görevler",
      tasksFileHint:
        "> Bu dosya Masaüstü Planlayıcı uygulaması ve AI ajanlarıyla **çift yönlü** senkronizedir. Kutucukları (`[ ]` / `[x]`) değiştirebilir veya yeni alt görev (`- [ ] ...`) ekleyebilirsiniz.",
      eventsFileTitle: "# 📅 Takvim, Sınav Haftası ve Yaklaşan Proje Teslimleri",
      stickiesFileTitle: "# 📌 Masaüstü Yapışkan Notlar",
      typeLabel: "Tür",
      courseLabel: "Ders / Alan",
      dateLabel: "Tarih",
      notesLabel: "Notlar",
      sessionLabel: "Oturum Notu",
      blockedByLabel: "Beklenen Ön Koşul",
      archiveFileTitle: "# 🗄️ Tamamlanan Görev Arşivi ve Oturum Geçmişi",
      archivedAtLabel: "Arşivlendi",
      historyLabel: "Oturum Geçmişi",
    },
  },
  en: {
    files: {
      summary: "PLANNER_SUMMARY.md",
      tasks: "TASKS.md",
      events: "DEADLINES.md",
      stickies: "STICKY_NOTES.md",
      archive: "ARCHIVE.md",
      calendar: "PLANNER_CALENDAR.ics",
    },
    defaultCategory: "General",
    newTaskTitle: "New Task",
    newEventTitle: "New Milestone",
    newStickyTitle: "Sticky Note",
    priority: { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" },
    eventType: { exam: "Exam / Exam Week", deadline: "Project Deadline", event: "Calendar Milestone" },
    drift: {
      completed: "✅ Completed",
      on_track: "🟢 On Track",
      at_risk: "🟡 At Risk",
      behind_schedule: "🔴 Behind Schedule",
      overdue: "🔴 Overdue",
      unscheduled: "⚪ No Due Date",
    },
    remaining: (diff) => {
      if (diff === null) return "-";
      if (diff < 0) return `${Math.abs(diff)}d overdue`;
      if (diff === 0) return "DUE TODAY!";
      if (diff === 1) return "Tomorrow (1d)";
      return `${diff}d left`;
    },
    headers: {
      summaryTitle: "# 🎯 Obsidian Agent Planner — Live Execution Cockpit",
      lastUpdated: "Last Updated",
      overallProgress: "Overall Task Progress",
      tasksCompleted: "tasks completed",
      scheduleHealth: "Schedule Health",
      nextActionTitle: "## ⚡ Next Single Action (Session Anchor)",
      noOpenTasks: "All scheduled tasks are complete.",
      upcomingDeadlines: "## ⏳ Upcoming Deadlines, Milestones & Exams",
      deadlineTableCols: "| Type | Title | Project / Course | Date | Countdown | Status |",
      noDeadlines: "| - | No active deadlines or exams | - | - | - | - |",
      doneWord: "Completed",
      tasksSection: "## ✅ Project Plans & Drift Status",
      stickiesSection: "## 📌 Desktop HUD & Sticky Widgets",
      onDesktop: "Desktop HUD",
      openWord: "Pinned",
      closedWord: "Hidden",
      tasksFileTitle: "# 📋 Active Tasks & Subtasks",
      tasksFileHint:
        "> Bidirectional sync enabled: toggle `[ ]` / `[x]` checkboxes or add `- [ ] ...` lines directly in Obsidian. Your AI agent and Desktop HUD sync changes automatically.",
      eventsFileTitle: "# 📅 Project Deadlines, Milestones & Exam Schedule",
      stickiesFileTitle: "# 📌 Desktop HUD & Sticky Note Widgets",
      typeLabel: "Type",
      courseLabel: "Project / Course",
      dateLabel: "Date",
      notesLabel: "Notes",
      sessionLabel: "Checkpoint",
      blockedByLabel: "Blocked by",
      archiveFileTitle: "# 🗄️ Completed Plan Archive & Session History",
      archivedAtLabel: "Archived",
      historyLabel: "Session History",
    },
  },
};

const VAULT_ROOT = resolveVaultRoot();
const PLANNER_DIR = path.join(VAULT_ROOT, "00-Planner");

function resolveLanguage(plannerDir = PLANNER_DIR) {
  const envLang = String(process.env.OBSIDIAN_PLANNER_LANG || "").toLowerCase();
  if (envLang === "tr" || envLang === "en") return envLang;
  if (fs.existsSync(path.join(plannerDir, "TASKS.md")) && !fs.existsSync(path.join(plannerDir, "GOREVLER.md"))) {
    return "en";
  }
  return "tr";
}

const ACTIVE_LANG = resolveLanguage(PLANNER_DIR);
const ACTIVE_FILES = LOCALES[ACTIVE_LANG].files;

const DATA_FILE = path.join(PLANNER_DIR, "planner-data.json");
const LOCK_FILE = path.join(PLANNER_DIR, "planner-data.lock");
const SUMMARY_MD = path.join(PLANNER_DIR, ACTIVE_FILES.summary);
const TASKS_MD = path.join(PLANNER_DIR, ACTIVE_FILES.tasks);
const EVENTS_MD = path.join(PLANNER_DIR, ACTIVE_FILES.events);
const STICKIES_MD = path.join(PLANNER_DIR, ACTIVE_FILES.stickies);
const ARCHIVE_MD = path.join(PLANNER_DIR, ACTIVE_FILES.archive);
const CALENDAR_ICS = path.join(PLANNER_DIR, ACTIVE_FILES.calendar);

function makeId(prefix = "id") {
  return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}

function sha256(text) {
  return crypto.createHash("sha256").update(String(text), "utf8").digest("hex");
}

function todayIsoDate(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(dateStr, offsetDays) {
  const dt = parseLocalDate(dateStr) || new Date();
  dt.setDate(dt.getDate() + offsetDays);
  return todayIsoDate(dt);
}

function nextWorkdayIso(dateStr) {
  const dt = parseLocalDate(dateStr) || new Date();
  while (dt.getDay() === 0 || dt.getDay() === 6) {
    dt.setDate(dt.getDate() + 1);
  }
  return todayIsoDate(dt);
}

function addWorkdaysIso(dateStr, workdays) {
  const dt = parseLocalDate(nextWorkdayIso(dateStr)) || new Date();
  let remaining = Math.max(0, Number(workdays) || 0);
  while (remaining > 0) {
    dt.setDate(dt.getDate() + 1);
    if (dt.getDay() !== 0 && dt.getDay() !== 6) remaining -= 1;
  }
  return todayIsoDate(dt);
}

function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return null;
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const [y, m, d] = trimmed.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (
    Number.isNaN(dt.getTime()) ||
    dt.getFullYear() !== y ||
    dt.getMonth() !== m - 1 ||
    dt.getDate() !== d
  ) {
    return null;
  }
  return dt;
}

function daysBetween(fromDateStr, toDateStr) {
  const a = parseLocalDate(fromDateStr);
  const b = parseLocalDate(toDateStr);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function fmtPct(value, lang = ACTIVE_LANG) {
  return lang === "tr" ? `%${value}` : `${value}%`;
}

function sanitizeMeta(value) {
  return String(value ?? "")
    .replace(/-->/g, "")
    .replace(/<!--/g, "")
    .replace(/\|/g, "/")
    .replace(/\r?\n/g, " ")
    .trim();
}

function sleepSyncMs(ms) {
  const duration = Math.max(1, Number(ms) || 10);
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, duration);
  } catch {
    const end = Date.now() + duration;
    while (Date.now() < end) {}
  }
}

function normalizeWikiLink(rawLink) {
  if (!rawLink) return "";
  let cleaned = String(rawLink).trim();
  if (cleaned.startsWith("[[") && cleaned.endsWith("]]")) {
    cleaned = cleaned.slice(2, -2).trim();
  }
  const pipeIdx = cleaned.indexOf("|");
  if (pipeIdx !== -1) cleaned = cleaned.slice(0, pipeIdx).trim();
  return sanitizeMeta(cleaned).replace(/\\/g, "/");
}

function stripYamlFrontmatter(markdownText) {
  return String(markdownText ?? "").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "");
}

function yamlScalar(val) {
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  return `"${String(val ?? "").replace(/"/g, '\\"')}"`;
}

function buildYamlFrontmatter(fields) {
  const lines = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      lines.push(value.length === 0 ? `${key}: []` : `${key}: [${value.map((v) => yamlScalar(v)).join(", ")}]`);
    } else {
      lines.push(`${key}: ${yamlScalar(value)}`);
    }
  }
  lines.push("---", "");
  return lines.join("\n");
}

const VALID_RECURRENCES = new Set(["daily", "weekly", "biweekly", "monthly"]);

function normalizeRecurrence(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  return VALID_RECURRENCES.has(clean) ? clean : "";
}

function recurrenceToRrule(recurrence) {
  switch (normalizeRecurrence(recurrence)) {
    case "daily":
      return "RRULE:FREQ=DAILY";
    case "weekly":
      return "RRULE:FREQ=WEEKLY";
    case "biweekly":
      return "RRULE:FREQ=WEEKLY;INTERVAL=2";
    case "monthly":
      return "RRULE:FREQ=MONTHLY";
    default:
      return null;
  }
}

function advanceDateByRecurrence(dateStr, recurrence) {
  const dt = parseLocalDate(dateStr);
  const rec = normalizeRecurrence(recurrence);
  if (!dt || !rec) return dateStr;
  if (rec === "daily") dt.setDate(dt.getDate() + 1);
  else if (rec === "weekly") dt.setDate(dt.getDate() + 7);
  else if (rec === "biweekly") dt.setDate(dt.getDate() + 14);
  else if (rec === "monthly") {
    const origDay = dt.getDate();
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + 1);
    const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    dt.setDate(Math.min(origDay, maxDay));
  }
  return todayIsoDate(dt);
}

function normalizeDependsOn(rawDeps, selfId = "") {
  if (!rawDeps) return [];
  const list = Array.isArray(rawDeps) ? rawDeps : String(rawDeps).split(",");
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = sanitizeMeta(item).replace(/,/g, "").trim();
    if (!clean || clean === "-" || clean === selfId || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

function getUnmetDependencies(task, tasksById) {
  if (!task || !Array.isArray(task.dependsOn) || task.dependsOn.length === 0 || !tasksById) return [];
  const map = tasksById instanceof Map ? tasksById : new Map((tasksById || []).map((t) => [t.id, t]));
  const unmet = [];
  for (const depId of task.dependsOn) {
    const depTask = map.get(depId);
    if (depTask && !depTask.completed) unmet.push(depId);
  }
  return unmet;
}

function detectDependencyCycles(tasks) {
  const list = Array.isArray(tasks) ? tasks : [];
  const tasksById = new Map(list.map((t) => [t.id, t]));
  const color = new Map();
  const stack = [];
  const cycles = [];
  const cyclicTaskIds = new Set();
  const seenCycleKeys = new Set();

  const dfs = (id) => {
    color.set(id, 1);
    stack.push(id);
    const task = tasksById.get(id);
    if (task && !task.completed && Array.isArray(task.dependsOn)) {
      for (const depId of task.dependsOn) {
        const dep = tasksById.get(depId);
        if (!dep || dep.completed) continue;
        const depState = color.get(depId) || 0;
        if (depState === 0) dfs(depId);
        else if (depState === 1) {
          const idx = stack.indexOf(depId);
          if (idx !== -1) {
            const cyclePath = [...stack.slice(idx), depId];
            const key = cyclePath.slice(0, -1).sort().join("|");
            if (!seenCycleKeys.has(key)) {
              seenCycleKeys.add(key);
              cycles.push(cyclePath);
            }
            for (const cid of cyclePath) cyclicTaskIds.add(cid);
          }
        }
      }
    }
    stack.pop();
    color.set(id, 2);
  };

  for (const t of list) {
    if (!t.completed && (color.get(t.id) || 0) === 0) dfs(t.id);
  }
  return { cycles, cyclicTaskIds };
}

function hasCascadingDrift(task, tasksById, referenceDateStr, visited = new Set()) {
  if (!task || !tasksById || !Array.isArray(task.dependsOn) || task.dependsOn.length === 0) return false;
  const map = tasksById instanceof Map ? tasksById : new Map((tasksById || []).map((t) => [t.id, t]));
  visited.add(task.id);
  for (const depId of task.dependsOn) {
    if (visited.has(depId)) continue;
    const dep = map.get(depId);
    if (!dep || dep.completed) continue;
    const depDrift = computeTaskDrift(dep, referenceDateStr);
    if (depDrift.status === "overdue" || depDrift.status === "behind_schedule") return true;
    if (task.dueDate && dep.dueDate && dep.dueDate > task.dueDate) return true;
    if (hasCascadingDrift(dep, map, referenceDateStr, visited)) return true;
  }
  return false;
}

function parseSubtaskEntry(raw, idPrefix = "sub") {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    const weightMatch = trimmed.match(/^(.+?)\s*@(\d+(?:\.\d+)?)$/);
    if (weightMatch) {
      const w = Number(weightMatch[2]);
      return { id: makeId(idPrefix), title: weightMatch[1].trim(), done: false, weight: Number.isFinite(w) && w > 0 ? w : 1 };
    }
    return { id: makeId(idPrefix), title: trimmed, done: false, weight: 1 };
  }
  const w = Number(raw?.weight);
  return {
    id: raw?.id || makeId(idPrefix),
    title: String(raw?.title || "").trim(),
    done: Boolean(raw?.done),
    weight: Number.isFinite(w) && w > 0 ? w : 1,
  };
}

function normalizeSessionHistory(rawHistory, currentNote, timestamp) {
  const history = Array.isArray(rawHistory)
    ? rawHistory
        .map((entry) => ({ note: String(entry?.note || "").trim(), at: String(entry?.at || timestamp) }))
        .filter((entry) => entry.note.length > 0)
    : [];
  const trimmedNote = String(currentNote || "").trim();
  if (trimmedNote && (history.length === 0 || history[history.length - 1].note !== trimmedNote)) {
    history.push({ note: trimmedNote, at: timestamp });
  }
  return history.slice(-15);
}

function computeProgress(item) {
  const subs = Array.isArray(item.subtasks) ? item.subtasks : [];
  if (subs.length > 0) {
    const totalWeight = subs.reduce((acc, s) => acc + (Number(s.weight) > 0 ? Number(s.weight) : 1), 0);
    const doneWeight = subs.reduce(
      (acc, s) => acc + (s.done ? (Number(s.weight) > 0 ? Number(s.weight) : 1) : 0),
      0
    );
    return totalWeight > 0 ? Math.round((doneWeight / totalWeight) * 100) : 0;
  }
  if (item.completed || item.done) return 100;
  const manual = Number(item.manualProgress ?? item.progress ?? 0);
  return Math.max(0, Math.min(100, Number.isFinite(manual) ? Math.round(manual) : 0));
}

function computeTaskDrift(task, referenceDateStr = todayIsoDate(), tasksById = null) {
  const progress = computeProgress(task);
  const daysRemaining = task.dueDate ? daysBetween(referenceDateStr, task.dueDate) : null;
  const blockedBy = getUnmetDependencies(task, tasksById);
  const blocked = !(task.completed || progress >= 100) && blockedBy.length > 0;
  const cascadingRisk = blocked ? hasCascadingDrift(task, tasksById, referenceDateStr) : false;
  let cycleDetected = false;
  if (blocked && tasksById) {
    const list = tasksById instanceof Map ? [...tasksById.values()] : tasksById;
    cycleDetected = detectDependencyCycles(list).cyclicTaskIds.has(task.id);
  }

  if (task.completed || progress >= 100) {
    return {
      status: "completed",
      progress: 100,
      expectedProgress: 100,
      driftPercent: 0,
      daysRemaining,
      blocked: false,
      blockedBy: [],
      cascadingRisk: false,
      cycleDetected: false,
    };
  }

  if (!task.dueDate || daysRemaining === null) {
    return {
      status: "unscheduled",
      progress,
      expectedProgress: null,
      driftPercent: 0,
      daysRemaining: null,
      blocked,
      blockedBy,
      cascadingRisk,
      cycleDetected,
    };
  }

  if (daysRemaining < 0) {
    return {
      status: "overdue",
      progress,
      expectedProgress: 100,
      driftPercent: Math.max(1, 100 - progress),
      daysRemaining,
      blocked,
      blockedBy,
      cascadingRisk,
      cycleDetected,
    };
  }

  const startStr = task.startDate || (task.createdAt ? String(task.createdAt).slice(0, 10) : referenceDateStr);
  const totalWindow = Math.max(1, daysBetween(startStr, task.dueDate) ?? 1);
  const elapsed = Math.max(0, daysBetween(startStr, referenceDateStr) ?? 0);

  let expectedProgress = Math.max(0, Math.min(100, Math.round((elapsed / totalWindow) * 100)));
  if (daysRemaining === 0) expectedProgress = Math.max(expectedProgress, 90);
  else if (daysRemaining === 1) expectedProgress = Math.max(expectedProgress, 65);

  const driftPercent = Math.max(0, expectedProgress - progress);

  if (driftPercent >= 25 || (daysRemaining <= 1 && progress < 60)) {
    return { status: "behind_schedule", progress, expectedProgress, driftPercent, daysRemaining, blocked, blockedBy, cascadingRisk, cycleDetected };
  }
  if (driftPercent >= 10 || (daysRemaining <= 3 && progress < 40)) {
    return { status: "at_risk", progress, expectedProgress, driftPercent, daysRemaining, blocked, blockedBy, cascadingRisk, cycleDetected };
  }
  return { status: "on_track", progress, expectedProgress, driftPercent, daysRemaining, blocked, blockedBy, cascadingRisk, cycleDetected };
}

function normalizeTask(t, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const subtasks = Array.isArray(t.subtasks)
    ? t.subtasks.map((s) => parseSubtaskEntry(s, "sub")).filter((s) => s.title.length > 0)
    : [];

  let completed = Boolean(t.completed);
  let manualProgress = Number(t.manualProgress ?? t.progress ?? 0);
  if (!Number.isFinite(manualProgress)) manualProgress = 0;

  if (subtasks.length > 0) {
    completed = subtasks.every((s) => s.done);
  } else if (completed) {
    manualProgress = 100;
  }

  const createdAt = t.createdAt || new Date().toISOString();
  const updatedAt = t.updatedAt || new Date().toISOString();
  const sessionNote = String(t.sessionNote || "").trim();
  const id = t.id || makeId("task");
  const normalized = {
    id,
    title: String(t.title || dict.newTaskTitle).trim(),
    description: String(t.description || "").trim(),
    project: String(t.project || "").trim(),
    category: String(t.category || dict.defaultCategory).trim(),
    priority: ["urgent", "high", "medium", "low"].includes(t.priority) ? t.priority : "medium",
    startDate: String(t.startDate || createdAt.slice(0, 10)).trim(),
    dueDate: String(t.dueDate || "").trim(),
    recurrence: normalizeRecurrence(t.recurrence),
    dependsOn: normalizeDependsOn(t.dependsOn, id),
    wikiLink: normalizeWikiLink(t.wikiLink),
    completed,
    completedAt: completed ? String(t.completedAt || updatedAt) : "",
    manualProgress: Math.max(0, Math.min(100, Math.round(manualProgress))),
    sessionNote,
    sessionHistory: normalizeSessionHistory(t.sessionHistory, sessionNote, updatedAt),
    pinToHud: Boolean(t.pinToHud),
    subtasks,
    createdAt,
    updatedAt,
  };
  normalized.progress = computeProgress(normalized);
  return normalized;
}

function normalizeEvent(ev, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  return {
    id: ev.id || makeId("evt"),
    title: String(ev.title || dict.newEventTitle).trim(),
    type: ["exam", "deadline", "event"].includes(ev.type) ? ev.type : "deadline",
    course: String(ev.course || ev.project || "").trim(),
    date: ev.date || todayIsoDate(),
    endDate: String(ev.endDate || "").trim(),
    time: String(ev.time || "23:59").trim(),
    recurrence: normalizeRecurrence(ev.recurrence),
    notes: String(ev.notes || "").trim(),
    completed: Boolean(ev.completed),
    linkedTaskId: String(ev.linkedTaskId || "").trim(),
  };
}

function normalizeSticky(st, idx = 0, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const subtasks = Array.isArray(st.subtasks)
    ? st.subtasks.map((s) => parseSubtaskEntry(s, "ssub")).filter((s) => s.title.length > 0)
    : [];

  let manualProgress = Number(st.manualProgress ?? st.progress ?? 0);
  if (!Number.isFinite(manualProgress)) manualProgress = 0;

  const sticky = {
    id: st.id || makeId("sticky"),
    title: String(st.title || dict.newStickyTitle).trim(),
    content: String(st.content || ""),
    color: ["amber", "emerald", "sky", "violet", "rose"].includes(st.color) ? st.color : "amber",
    pinnedOnDesktop: st.pinnedOnDesktop !== undefined ? Boolean(st.pinnedOnDesktop) : idx === 0,
    alwaysOnTop: st.alwaysOnTop !== undefined ? Boolean(st.alwaysOnTop) : true,
    collapsed: Boolean(st.collapsed),
    manualProgress: Math.max(0, Math.min(100, Math.round(manualProgress))),
    linkedTaskId: String(st.linkedTaskId || "").trim(),
    subtasks,
    bounds: {
      x: Number.isFinite(st.bounds?.x) ? st.bounds.x : undefined,
      y: Number.isFinite(st.bounds?.y) ? st.bounds.y : undefined,
      width: Number.isFinite(st.bounds?.width) ? Math.max(250, st.bounds.width) : 320,
      height: Number.isFinite(st.bounds?.height) ? Math.max(220, st.bounds.height) : 390,
    },
    updatedAt: st.updatedAt || new Date().toISOString(),
  };
  sticky.progress = computeProgress(sticky);
  return sticky;
}

function getDefaultState(lang = ACTIVE_LANG) {
  const today = todayIsoDate();
  const dueSoon = addDaysIso(today, 5);
  const starterTaskId = "task_starter_roadmap";

  return {
    version: 2,
    locale: lang,
    updatedAt: new Date().toISOString(),
    updatedBy: "system-init",
    markdownHashes: {},
    tasks: [
      normalizeTask(
        {
          id: starterTaskId,
          title: lang === "tr" ? "AI Ajan & Proje Yol Haritası" : "AI Agent & Project Roadmap",
          description:
            lang === "tr"
              ? "Obsidian çift yönlü senkronizasyonu, takvim sapma bekçisini (Drift Guard) ve Canlı Masaüstü HUD bağlantısını dene."
              : "Test two-way Obsidian sync, Schedule Drift Guard, and Live Desktop HUD pinning.",
          project: "core-workspace",
          category: lang === "tr" ? "Yazılım" : "Engineering",
          priority: "high",
          startDate: today,
          dueDate: dueSoon,
          sessionNote:
            lang === "tr"
              ? "Kurulum tamamlandı; sıradaki adım ilk gerçek proje görevini eklemek."
              : "Setup complete; next step is adding your first active project milestone.",
          pinToHud: true,
          subtasks: [
            {
              id: "sub_init_1",
              title: lang === "tr" ? "Obsidian 00-Planner klasör bağlantısını doğrula" : "Verify Obsidian 00-Planner sync",
              done: true,
            },
            {
              id: "sub_init_2",
              title: lang === "tr" ? "MCP üzerinden AI ajan oturum çapasını test et" : "Test AI agent session checkpoint via MCP",
              done: false,
            },
            {
              id: "sub_init_3",
              title: lang === "tr" ? "PLANNER_CALENDAR.ics takvim akışını takvime bağla" : "Import PLANNER_CALENDAR.ics calendar feed",
              done: false,
            },
          ],
        },
        lang
      ),
    ],
    events: [
      normalizeEvent(
        {
          id: "evt_starter_release",
          title: lang === "tr" ? "v1.0 Sprint Teslimi" : "v1.0 Sprint Milestone",
          type: "deadline",
          course: "core-workspace",
          date: dueSoon,
          time: "23:59",
          notes: lang === "tr" ? "Otomatik .ics hatırlatıcılı örnek kilometre taşı." : "Sample milestone with automatic .ics alarm.",
          completed: false,
          linkedTaskId: starterTaskId,
        },
        lang
      ),
    ],
    stickies: [],
  };
}

const DRIFT_RANK = {
  overdue: 0,
  behind_schedule: 1,
  at_risk: 2,
  on_track: 3,
  unscheduled: 4,
  completed: 5,
};

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };

function pickNextAction(state, referenceDateStr = todayIsoDate(), projectFilter = "") {
  const tasksById = new Map((state.tasks || []).map((t) => [t.id, t]));
  const openTasks = (state.tasks || []).filter((t) => {
    if (t.completed) return false;
    if (projectFilter && (t.project || "").toLowerCase() !== projectFilter.toLowerCase()) return false;
    return true;
  });

  if (openTasks.length === 0) return null;

  const withDrift = openTasks.map((task) => ({
    task,
    drift: computeTaskDrift(task, referenceDateStr, tasksById),
  }));
  const unblocked = withDrift.filter((entry) => !entry.drift.blocked);
  const candidates = unblocked.length > 0 ? unblocked : withDrift;

  const ranked = candidates.sort((a, b) => {
    const dDiff = (DRIFT_RANK[a.drift.status] ?? 9) - (DRIFT_RANK[b.drift.status] ?? 9);
    if (dDiff !== 0) return dDiff;
    const pDiff = (PRIORITY_RANK[a.task.priority] ?? 9) - (PRIORITY_RANK[b.task.priority] ?? 9);
    if (pDiff !== 0) return pDiff;
    const aDue = a.task.dueDate || "9999-99-99";
    const bDue = b.task.dueDate || "9999-99-99";
    return aDue.localeCompare(bDue);
  });

  const top = ranked[0];
  const nextSubtask = (top.task.subtasks || []).find((s) => !s.done) || null;
  return {
    taskId: top.task.id,
    taskTitle: top.task.title,
    project: top.task.project || null,
    priority: top.task.priority,
    dueDate: top.task.dueDate || null,
    progress: top.drift.progress,
    expectedProgress: top.drift.expectedProgress,
    driftStatus: top.drift.status,
    driftPercent: top.drift.driftPercent,
    daysRemaining: top.drift.daysRemaining,
    blocked: top.drift.blocked,
    blockedBy: top.drift.blockedBy,
    cascadingRisk: top.drift.cascadingRisk,
    nextStep: nextSubtask ? nextSubtask.title : top.task.title,
    nextSubtaskId: nextSubtask ? nextSubtask.id : null,
    sessionNote: top.task.sessionNote || null,
    pinToHud: Boolean(top.task.pinToHud),
  };
}

function hudColorForDrift(driftStatus) {
  if (driftStatus === "overdue" || driftStatus === "behind_schedule") return "rose";
  if (driftStatus === "at_risk") return "amber";
  if (driftStatus === "completed") return "sky";
  return "emerald";
}

function reconcileHudStickies(state, lang = ACTIVE_LANG, referenceDateStr = todayIsoDate(), stickyEditedFirst = false) {
  const tasksById = new Map((state.tasks || []).map((t) => [t.id, t]));

  if (stickyEditedFirst) {
    for (const st of state.stickies || []) {
      if (!st.linkedTaskId) continue;
      const linkedTask = tasksById.get(st.linkedTaskId);
      if (!linkedTask) continue;
      if (st.subtasks.length > 0) {
        linkedTask.subtasks = st.subtasks.map((s, idx) => ({
          id: linkedTask.subtasks[idx]?.id || makeId("sub"),
          title: s.title,
          done: Boolean(s.done),
          weight: Number(s.weight) > 0 ? Number(s.weight) : linkedTask.subtasks[idx]?.weight ?? 1,
        }));
      } else {
        linkedTask.manualProgress = st.manualProgress;
        linkedTask.completed = st.manualProgress >= 100;
      }
      const refreshed = normalizeTask(linkedTask, lang);
      Object.assign(linkedTask, refreshed);
    }
  }

  for (const task of state.tasks || []) {
    const existingIdx = (state.stickies || []).findIndex((s) => s.linkedTaskId === task.id);
    if (!task.pinToHud) continue;

    const drift = computeTaskDrift(task, referenceDateStr, tasksById);
    const dict = LOCALES[lang] || LOCALES.tr;
    const hudContentParts = [];
    if (task.project) hudContentParts.push(`[${task.project}]`);
    hudContentParts.push(dict.drift[drift.status]);
    if (drift.blocked) hudContentParts.push(`🔒 ${dict.headers.blockedByLabel}: ${drift.blockedBy.join(", ")}`);
    if (task.dueDate) hudContentParts.push(dict.remaining(drift.daysRemaining));
    if (task.sessionNote) hudContentParts.push(`→ ${task.sessionNote}`);

    const syncedSubtasks = (task.subtasks || []).map((s, i) => ({
      id: (existingIdx !== -1 && state.stickies[existingIdx].subtasks[i]?.id) || makeId("ssub"),
      title: s.title,
      done: Boolean(s.done),
      weight: Number(s.weight) > 0 ? Number(s.weight) : 1,
    }));

    const prevSticky = existingIdx !== -1 ? state.stickies[existingIdx] : null;
    const payload = {
      ...(prevSticky || {}),
      title: task.title.startsWith("🎯") ? task.title : `🎯 ${task.title}`,
      content: hudContentParts.join(" • "),
      color: hudColorForDrift(drift.status),
      pinnedOnDesktop: prevSticky ? Boolean(prevSticky.pinnedOnDesktop) : true,
      alwaysOnTop: prevSticky ? Boolean(prevSticky.alwaysOnTop) : true,
      linkedTaskId: task.id,
      manualProgress: task.manualProgress,
      subtasks: syncedSubtasks,
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx !== -1) {
      state.stickies[existingIdx] = normalizeSticky(payload, existingIdx, lang);
    } else {
      state.stickies.unshift(normalizeSticky({ ...payload, pinnedOnDesktop: true }, 0, lang));
    }
  }
}

function parseMetaComment(metaRaw) {
  const meta = {};
  if (!metaRaw) return meta;
  for (const part of metaRaw.split("|")) {
    const idx = part.indexOf(":");
    if (idx !== -1) {
      meta[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  }
  return meta;
}

function finalizeParsedTask(draft, prev, lang = ACTIVE_LANG) {
  if (draft.subtasks.length === 0) {
    if (draft.completed) {
      draft.manualProgress = 100;
    } else if (prev?.completed && draft.manualProgress === 100) {
      draft.manualProgress = 0;
    }
  } else if (!prev?.completed && draft.completed && draft.subtasks.some((s) => !s.done)) {
    draft.subtasks = draft.subtasks.map((s) => ({ ...s, done: true }));
  } else if (prev?.completed && !draft.completed && draft.subtasks.every((s) => s.done)) {
    draft.subtasks = draft.subtasks.map((s) => ({ ...s, done: false }));
  }
  return normalizeTask(draft, lang);
}

function parseTasksMarkdownIntoState(markdownText, currentState, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const lines = stripYamlFrontmatter(markdownText).split(/\r?\n/);
  const existingById = new Map((currentState.tasks || []).map((t) => [t.id, t]));
  const parsedTasks = [];
  let current = null;
  let currentPrev = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^##\s+\[([ xX])\]\s+(.+?)(?:\s+\(%\d+\)|\s+\(\d+%\))?(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (headingMatch) {
      if (current) parsedTasks.push(finalizeParsedTask(current, currentPrev, lang));
      const completed = headingMatch[1].toLowerCase() === "x";
      const title = headingMatch[2].trim();
      const meta = parseMetaComment(headingMatch[3] || "");
      const prev = meta.id ? existingById.get(meta.id) : null;
      currentPrev = prev;
      current = {
        ...(prev || {}),
        id: meta.id || makeId("task"),
        title,
        completed,
        project: meta.proj && meta.proj !== "-" ? meta.proj : prev?.project || "",
        category: meta.cat || prev?.category || dict.defaultCategory,
        priority: meta.pri || prev?.priority || "medium",
        startDate: meta.start && meta.start !== "-" ? meta.start : prev?.startDate || todayIsoDate(),
        dueDate: meta.due && meta.due !== "-" ? meta.due : prev?.dueDate || "",
        recurrence: meta.rec ? (meta.rec === "-" ? "" : normalizeRecurrence(meta.rec)) : prev?.recurrence || "",
        dependsOn: meta.deps ? (meta.deps === "-" ? [] : normalizeDependsOn(meta.deps)) : prev?.dependsOn || [],
        wikiLink: meta.link ? (meta.link === "-" ? "" : normalizeWikiLink(meta.link)) : prev?.wikiLink || "",
        manualProgress:
          meta.mprog !== undefined ? Number(meta.mprog) : prev?.manualProgress ?? (completed ? 100 : 0),
        pinToHud: meta.hud !== undefined ? meta.hud === "true" : Boolean(prev?.pinToHud),
        description: "",
        sessionNote: prev?.sessionNote || "",
        subtasks: [],
      };
      continue;
    }

    if (!current) continue;

    if (line.startsWith("> ")) {
      const quoteBody = line.slice(2).trim();
      const checkpointPrefixEn = "Checkpoint:";
      const checkpointPrefixTr = "Oturum Notu:";
      if (quoteBody.startsWith("🔗 ") || quoteBody.toLowerCase().startsWith("link:")) {
        const rawTarget = quoteBody.startsWith("🔗 ") ? quoteBody.slice(2).trim() : quoteBody.slice(5).trim();
        const wikiMatch = rawTarget.match(/^\[\[(.+?)\]\]$/);
        current.wikiLink = normalizeWikiLink(wikiMatch ? wikiMatch[1] : rawTarget);
      } else if (quoteBody.startsWith(checkpointPrefixEn)) {
        current.sessionNote = quoteBody.slice(checkpointPrefixEn.length).trim();
      } else if (quoteBody.startsWith(checkpointPrefixTr)) {
        current.sessionNote = quoteBody.slice(checkpointPrefixTr.length).trim();
      } else {
        current.description = current.description ? `${current.description} ${quoteBody}` : quoteBody;
      }
      continue;
    }

    const subMatch = line.match(/^-\s+\[([ xX])\]\s+(.+?)(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (subMatch) {
      const subMeta = parseMetaComment(subMatch[3] || "");
      const parsedEntry = !subMatch[3] ? parseSubtaskEntry(subMatch[2], "sub") : null;
      const metaWeight = subMeta.w !== undefined ? Number(subMeta.w) : undefined;
      current.subtasks.push({
        id: subMeta.sub || parsedEntry?.id || makeId("sub"),
        done: subMatch[1].toLowerCase() === "x",
        title: parsedEntry ? parsedEntry.title : subMatch[2].trim(),
        weight:
          metaWeight !== undefined && Number.isFinite(metaWeight) && metaWeight > 0
            ? metaWeight
            : parsedEntry?.weight ?? 1,
      });
    }
  }

  if (current) parsedTasks.push(finalizeParsedTask(current, currentPrev, lang));
  if (parsedTasks.length === 0 && (currentState.tasks || []).length > 0 && !markdownText.includes("## [")) {
    return null;
  }
  return parsedTasks;
}

function parseEventsMarkdownIntoState(markdownText, currentState, lang = ACTIVE_LANG) {
  const lines = stripYamlFrontmatter(markdownText).split(/\r?\n/);
  const existingById = new Map((currentState.events || []).map((e) => [e.id, e]));
  const parsedEvents = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^##\s+\[([ xX])\]\s+(.+?)(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (!headingMatch) continue;
    const completed = headingMatch[1].toLowerCase() === "x";
    const title = headingMatch[2].trim();
    const meta = parseMetaComment(headingMatch[3] || "");
    const prev = meta.id ? existingById.get(meta.id) : null;
    parsedEvents.push(
      normalizeEvent(
        {
          ...(prev || {}),
          id: meta.id || makeId("evt"),
          title,
          completed,
          type: meta.type || prev?.type || "deadline",
          date: meta.date || prev?.date || todayIsoDate(),
          endDate: meta.end && meta.end !== "-" ? meta.end : prev?.endDate || "",
          time: meta.time || prev?.time || "23:59",
          recurrence: meta.rec ? (meta.rec === "-" ? "" : normalizeRecurrence(meta.rec)) : prev?.recurrence || "",
        },
        lang
      )
    );
  }

  if (parsedEvents.length === 0 && (currentState.events || []).length > 0 && !markdownText.includes("## [")) {
    return null;
  }
  return parsedEvents;
}

function parseStickiesMarkdownIntoState(markdownText, currentState, lang = ACTIVE_LANG) {
  const lines = stripYamlFrontmatter(markdownText).split(/\r?\n/);
  const existingById = new Map((currentState.stickies || []).map((s) => [s.id, s]));
  const parsedStickies = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^##\s+(.+?)(?:\s+\(%\d+\)|\s+\(\d+%\))?(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (headingMatch) {
      if (current) parsedStickies.push(normalizeSticky(current, parsedStickies.length, lang));
      const title = headingMatch[1].trim();
      const meta = parseMetaComment(headingMatch[2] || "");
      const prev = meta.id ? existingById.get(meta.id) : null;
      current = {
        ...(prev || {}),
        id: meta.id || makeId("sticky"),
        title,
        color: meta.color || prev?.color || "amber",
        pinnedOnDesktop: meta.pinned !== undefined ? meta.pinned === "true" : prev?.pinnedOnDesktop ?? true,
        alwaysOnTop: meta.top !== undefined ? meta.top === "true" : prev?.alwaysOnTop ?? true,
        linkedTaskId: meta.task && meta.task !== "-" ? meta.task : prev?.linkedTaskId || "",
        content: "",
        subtasks: [],
      };
      continue;
    }

    if (!current) continue;

    const subMatch = line.match(/^-\s+\[([ xX])\]\s+(.+?)(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (subMatch) {
      const subMeta = parseMetaComment(subMatch[3] || "");
      const parsedEntry = !subMatch[3] ? parseSubtaskEntry(subMatch[2], "ssub") : null;
      const metaWeight = subMeta.w !== undefined ? Number(subMeta.w) : undefined;
      current.subtasks.push({
        id: subMeta.ssub || parsedEntry?.id || makeId("ssub"),
        done: subMatch[1].toLowerCase() === "x",
        title: parsedEntry ? parsedEntry.title : subMatch[2].trim(),
        weight:
          metaWeight !== undefined && Number.isFinite(metaWeight) && metaWeight > 0
            ? metaWeight
            : parsedEntry?.weight ?? 1,
      });
    } else if (line.length > 0 && !line.startsWith("# ")) {
      current.content = current.content ? `${current.content}\n${line}` : line;
    }
  }

  if (current) parsedStickies.push(normalizeSticky(current, parsedStickies.length, lang));
  if (parsedStickies.length === 0 && (currentState.stickies || []).length > 0 && !markdownText.includes("## ")) {
    return null;
  }
  return parsedStickies;
}

function formatProjectReference(projectSlug, vaultRoot = VAULT_ROOT) {
  if (!projectSlug) return "";
  if (vaultRoot) {
    const projectDir = path.join(vaultRoot, "10-Projects", projectSlug);
    if (fs.existsSync(path.join(projectDir, "CURRENT_STATE.md"))) {
      return `[[10-Projects/${projectSlug}/CURRENT_STATE|${projectSlug}]]`;
    }
    if (fs.existsSync(path.join(projectDir, "PROJECT.md"))) {
      return `[[10-Projects/${projectSlug}/PROJECT|${projectSlug}]]`;
    }
  }
  return `\`[${projectSlug}]\``;
}

function renderArchiveMarkdown(state, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const H = dict.headers;
  const archivedTasks = Array.isArray(state.archivedTasks) ? state.archivedTasks : [];
  const archivedEvents = Array.isArray(state.archivedEvents) ? state.archivedEvents : [];

  const fm = buildYamlFrontmatter({
    planner_role: "archive",
    planner_version: state.version || 2,
    locale: lang,
    updated_at: state.updatedAt || new Date().toISOString(),
    archived_tasks: archivedTasks.length,
    archived_events: archivedEvents.length,
    tags: ["obsidian-planner", "archive"],
  });

  const lines = [H.archiveFileTitle, ""];
  for (const t of archivedTasks) {
    const projBadge = t.project ? ` \`[${t.project}]\`` : "";
    const linkBadge = t.wikiLink ? ` | 🔗 [[${t.wikiLink}]]` : "";
    lines.push(
      `## [x] ${t.title}${projBadge} <!-- id:${sanitizeMeta(t.id)} | archived:${sanitizeMeta(
        t.archivedAt || t.completedAt || t.updatedAt
      )} -->`
    );
    lines.push(`- **${H.archivedAtLabel}:** ${(t.archivedAt || t.completedAt || t.updatedAt || "").slice(0, 10)}${linkBadge}`);
    if (t.description) lines.push(`- **${H.notesLabel}:** ${t.description}`);
    if (Array.isArray(t.sessionHistory) && t.sessionHistory.length > 0) {
      lines.push(`- **${H.historyLabel}:**`);
      for (const h of t.sessionHistory) {
        lines.push(`  - \`${String(h.at || "").slice(0, 19)}\` — ${h.note}`);
      }
    }
    for (const s of t.subtasks || []) {
      lines.push(`- [${s.done ? "x" : " "}] ${s.title}`);
    }
    lines.push("");
  }

  for (const ev of archivedEvents) {
    lines.push(`## [x] ${ev.title} (${ev.date}) <!-- id:${sanitizeMeta(ev.id)} | type:${ev.type} -->`);
    if (ev.course) lines.push(`- **${H.courseLabel}:** ${ev.course}`);
    if (ev.notes) lines.push(`- **${H.notesLabel}:** ${ev.notes}`);
    lines.push("");
  }

  return fm + lines.join("\n") + "\n";
}

function renderMermaidDependencyGraph(tasks, tasksById, lang = ACTIVE_LANG, referenceDateStr = todayIsoDate()) {
  const edges = [];
  const involvedIds = new Set();
  for (const t of tasks) {
    for (const depId of t.dependsOn || []) {
      if (tasksById.has(depId)) {
        edges.push([depId, t.id]);
        involvedIds.add(depId);
        involvedIds.add(t.id);
      }
    }
  }
  if (edges.length === 0) return [];

  const safeNodeId = (id) => `n_${String(id).replace(/[^a-zA-Z0-9_]/g, "_")}`;
  const iconFor = (status) => {
    if (status === "completed") return "✅";
    if (status === "overdue" || status === "behind_schedule") return "🔴";
    if (status === "at_risk") return "🟡";
    return "🟢";
  };

  const titleHeader =
    lang === "tr" ? "## 🕸️ Görev Bağımlılık ve Sapma Grafiği" : "## 🕸️ Dependency & Schedule Drift Graph";
  const lines = ["", titleHeader, "", "```mermaid", "flowchart LR"];
  for (const id of involvedIds) {
    const t = tasksById.get(id);
    if (!t) continue;
    const d = computeTaskDrift(t, referenceDateStr, tasksById);
    const cleanTitle = t.title.replace(/"/g, "'").replace(/[<>]/g, "");
    lines.push(`  ${safeNodeId(id)}["${iconFor(d.status)} ${cleanTitle} (${fmtPct(d.progress, lang)})"]`);
  }
  for (const [fromId, toId] of edges) {
    lines.push(`  ${safeNodeId(fromId)} --> ${safeNodeId(toId)}`);
  }
  lines.push("```");
  return lines;
}

const DAILY_BLOCK_START = "<!-- OBSIDIAN_PLANNER_DAILY_START -->";
const DAILY_BLOCK_END = "<!-- OBSIDIAN_PLANNER_DAILY_END -->";

function renderDailyFocusBlock(state, lang = ACTIVE_LANG, targetDate = todayIsoDate(), maxItems = 5) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const H = dict.headers;
  const summaryName = dict.files.summary.replace(/\.md$/, "");
  const tasksName = dict.files.tasks.replace(/\.md$/, "");
  const tasksById = new Map((state.tasks || []).map((t) => [t.id, t]));
  const nextAction = pickNextAction(state, targetDate);

  const heading =
    lang === "tr"
      ? `## 🎯 AI Planlayıcı — Günlük Odak & Teslimler (${targetDate})`
      : `## 🎯 AI Planner — Daily Execution Focus (${targetDate})`;
  const hint =
    lang === "tr"
      ? `> 📊 [[00-Planner/${summaryName}|Canlı Kokpit]] • [[00-Planner/${tasksName}|Tüm Görevler]] — Kutucukları (\`[x]\`) burada işaretleyip senkronlayarak ana plana geri işleyebilirsiniz.`
      : `> 📊 [[00-Planner/${summaryName}|Live Cockpit]] • [[00-Planner/${tasksName}|All Tasks]] — Check off (\`[x]\`) items here and sync to reconcile back into your master roadmap.`;

  const lines = [DAILY_BLOCK_START, heading, hint, ""];

  if (!nextAction) {
    lines.push(`- ✅ ${H.noOpenTasks}`);
  } else {
    const label = lang === "tr" ? "⚡ Sıradaki Tek Adım" : "⚡ Next Single Action";
    const projPart = nextAction.project ? ` \`[${nextAction.project}]\`` : "";
    lines.push(`- **${label}:**${projPart} **${nextAction.taskTitle}** → **${nextAction.nextStep}** (\`${fmtPct(nextAction.progress, lang)}\` — ${dict.drift[nextAction.driftStatus]})`);
    if (nextAction.sessionNote) lines.push(`  - 💬 *${H.sessionLabel}:* ${nextAction.sessionNote}`);
  }

  const unblockedTasks = (state.tasks || [])
    .filter((t) => !t.completed)
    .map((task) => ({ task, drift: computeTaskDrift(task, targetDate, tasksById) }))
    .filter((entry) => !entry.drift.blocked)
    .sort((a, b) => {
      const dDiff = (DRIFT_RANK[a.drift.status] ?? 9) - (DRIFT_RANK[b.drift.status] ?? 9);
      if (dDiff !== 0) return dDiff;
      const pDiff = (PRIORITY_RANK[a.task.priority] ?? 9) - (PRIORITY_RANK[b.task.priority] ?? 9);
      if (pDiff !== 0) return pDiff;
      return (a.task.dueDate || "9999-99-99").localeCompare(b.task.dueDate || "9999-99-99");
    });

  const focusChecklist = [];
  const cap = Math.max(1, Number(maxItems) || 5);
  for (const { task, drift } of unblockedTasks) {
    if (focusChecklist.length >= cap) break;
    const openSubs = (task.subtasks || []).filter((s) => !s.done);
    if (openSubs.length > 0) {
      for (const sub of openSubs.slice(0, 2)) {
        if (focusChecklist.length >= cap) break;
        const wBadge = sub.weight && sub.weight !== 1 ? ` \`(w:${sub.weight})\`` : "";
        focusChecklist.push(
          `- [ ] **${task.title}:** ${sub.title}${wBadge} <!-- planner-sub:${sanitizeMeta(task.id)}:${sanitizeMeta(sub.id)} -->`
        );
      }
    } else {
      focusChecklist.push(
        `- [ ] **${task.title}** (\`${fmtPct(drift.progress, lang)}\`) <!-- planner-task:${sanitizeMeta(task.id)} -->`
      );
    }
  }

  if (focusChecklist.length > 0) {
    lines.push("", lang === "tr" ? "### 📋 Bugünün Odak Adımları" : "### 📋 Today's Focus Steps", ...focusChecklist);
  }

  const upcomingEvents = (state.events || [])
    .filter((ev) => {
      if (ev.completed) return false;
      const diff = daysBetween(targetDate, ev.date);
      return diff !== null && diff >= -1 && diff <= 7;
    })
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  if (upcomingEvents.length > 0) {
    lines.push("", lang === "tr" ? "### ⏳ 7 Gün İçindeki Teslim & Sınavlar" : "### ⏳ Deadlines & Exams Within 7 Days");
    for (const ev of upcomingEvents) {
      const diff = daysBetween(targetDate, ev.date);
      lines.push(`- **${ev.date}** (${dict.remaining(diff)}) — **${ev.title}**${ev.course ? ` \`[${ev.course}]\`` : ""}`);
    }
  }

  lines.push(DAILY_BLOCK_END);
  return {
    blockMarkdown: lines.join("\n"),
    focusItemsCount: focusChecklist.length,
    upcomingDeadlinesCount: upcomingEvents.length,
  };
}

function reconcileDailyBlockIntoState(dailyMarkdown, state) {
  const startIdx = dailyMarkdown.indexOf(DAILY_BLOCK_START);
  const endIdx = dailyMarkdown.indexOf(DAILY_BLOCK_END);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) return 0;

  const blockText = dailyMarkdown.slice(startIdx, endIdx);
  const tasksById = new Map((state.tasks || []).map((t) => [t.id, t]));
  let reconciled = 0;

  for (const rawLine of blockText.split(/\r?\n/)) {
    const line = rawLine.trim();
    const subMatch = line.match(/^-\s+\[([ xX])\]\s+.+?<!--\s*planner-sub:([^\s:|]+):([^\s>|]+)\s*-->$/);
    if (subMatch) {
      const checked = subMatch[1].toLowerCase() === "x";
      const task = tasksById.get(subMatch[2]);
      const sub = task?.subtasks?.find((s) => s.id === subMatch[3]);
      if (sub && Boolean(sub.done) !== checked) {
        sub.done = checked;
        task.updatedAt = new Date().toISOString();
        reconciled += 1;
      }
      continue;
    }
    const taskMatch = line.match(/^-\s+\[([ xX])\]\s+.+?<!--\s*planner-task:([^\s>|]+)\s*-->$/);
    if (taskMatch) {
      const checked = taskMatch[1].toLowerCase() === "x";
      const task = tasksById.get(taskMatch[2]);
      if (task && task.subtasks.length === 0 && Boolean(task.completed) !== checked) {
        task.completed = checked;
        task.manualProgress = checked ? 100 : 0;
        task.updatedAt = new Date().toISOString();
        reconciled += 1;
      }
    }
  }
  return reconciled;
}

function renderMarkdownFiles(state, lang = ACTIVE_LANG, referenceDateStr = todayIsoDate()) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const H = dict.headers;
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const avgProgress =
    totalTasks > 0
      ? Math.round(state.tasks.reduce((acc, t) => acc + computeProgress(t), 0) / totalTasks)
      : 0;

  const tasksById = new Map(state.tasks.map((t) => [t.id, t]));
  const driftCounts = { overdue: 0, behind_schedule: 0, at_risk: 0, on_track: 0 };
  let blockedCount = 0;
  for (const t of state.tasks) {
    if (t.completed) continue;
    const d = computeTaskDrift(t, referenceDateStr, tasksById);
    if (d.status in driftCounts) driftCounts[d.status] += 1;
    if (d.blocked) blockedCount += 1;
  }

  const projectsList = [...new Set(state.tasks.map((t) => t.project).filter(Boolean))];
  const sharedFrontmatter = {
    planner_version: state.version || 2,
    locale: lang,
    updated_at: state.updatedAt || new Date().toISOString(),
    projects: projectsList,
    tags: ["obsidian-planner", "ai-cockpit"],
  };

  const nextAction = pickNextAction(state, referenceDateStr);

  // 1. PLANNER_OZET.md / PLANNER_SUMMARY.md
  const summaryFm = buildYamlFrontmatter({
    planner_role: "cockpit",
    ...sharedFrontmatter,
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
    open_tasks: totalTasks - completedTasks,
    blocked_tasks: blockedCount,
    overall_progress: avgProgress,
    on_track: driftCounts.on_track,
    at_risk: driftCounts.at_risk,
    behind_or_overdue: driftCounts.behind_schedule + driftCounts.overdue,
  });

  const { cycles } = detectDependencyCycles(state.tasks);
  const summaryLines = [
    H.summaryTitle,
    "",
    `- **${H.lastUpdated}:** ${state.updatedAt} (${state.updatedBy || "desktop-ui"})`,
    `- **${H.overallProgress}:** **${fmtPct(avgProgress, lang)}** (${completedTasks}/${totalTasks} ${H.tasksCompleted})`,
    `- **${H.scheduleHealth}:** 🟢 ${driftCounts.on_track} | 🟡 ${driftCounts.at_risk} | 🔴 ${
      driftCounts.behind_schedule + driftCounts.overdue
    }`,
  ];

  if (cycles.length > 0) {
    const cycleText = cycles.map((c) => c.join(" → ")).join("; ");
    summaryLines.push(
      "",
      lang === "tr"
        ? `> [!WARNING] Döngüsel Bağımlılık Tespit Edildi: \`${cycleText}\``
        : `> [!WARNING] Circular Dependency Detected: \`${cycleText}\``
    );
  }

  summaryLines.push("", H.nextActionTitle, "");

  if (!nextAction) {
    summaryLines.push(`> ✅ ${H.noOpenTasks}`);
  } else {
    const projBadge = nextAction.project ? `${formatProjectReference(nextAction.project)} ` : "";
    summaryLines.push(
      `- **Görev / Task:** ${projBadge}**${nextAction.taskTitle}** (\`${fmtPct(nextAction.progress, lang)}\` — ${
        dict.drift[nextAction.driftStatus]
      }${nextAction.dueDate ? `, ${dict.remaining(nextAction.daysRemaining)}` : ""})`,
      `- **Sıradaki Adım / Next Step:** **${nextAction.nextStep}**`
    );
    if (nextAction.sessionNote) {
      summaryLines.push(`- **${H.sessionLabel}:** ${nextAction.sessionNote}`);
    }
  }

  summaryLines.push("", H.upcomingDeadlines, "", H.deadlineTableCols, "| :--- | :--- | :--- | :--- | :--- | :--- |");

  if (state.events.length === 0) {
    summaryLines.push(H.noDeadlines);
  } else {
    for (const ev of [...state.events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))) {
      const dateDisp = ev.endDate ? `${ev.date} → ${ev.endDate}` : `${ev.date} ${ev.time || ""}`.trim();
      const diff = daysBetween(referenceDateStr, ev.date);
      summaryLines.push(
        `| ${dict.eventType[ev.type] || ev.type} | ${ev.title} | ${ev.course || "-"} | ${dateDisp} | **${
          ev.completed ? H.doneWord : dict.remaining(diff)
        }** | ${ev.completed ? "✅" : "⏳"} |`
      );
    }
  }

  summaryLines.push("", H.tasksSection, "");
  for (const t of state.tasks) {
    const d = computeTaskDrift(t, referenceDateStr, tasksById);
    const projPart = t.project ? ` ${formatProjectReference(t.project)}` : "";
    const recPart = t.recurrence ? ` | 🔁 \`${t.recurrence}\`` : "";
    const linkPart = t.wikiLink ? ` | 🔗 [[${t.wikiLink}]]` : "";
    const blockedPart = d.blocked ? ` | 🔒 ${H.blockedByLabel}: \`${d.blockedBy.join(", ")}\`` : "";
    summaryLines.push(
      `- [${t.completed ? "x" : " "}]${projPart} **${t.title}** — \`${fmtPct(d.progress, lang)}\` | ${
        dict.drift[d.status]
      } | \`${dict.priority[t.priority]}\`${
        t.dueDate ? ` | \`${t.dueDate}\` (${dict.remaining(d.daysRemaining)})` : ""
      }${recPart}${linkPart}${blockedPart}`
    );
    if (t.sessionNote) {
      summaryLines.push(`  - 💬 *${H.sessionLabel}:* ${t.sessionNote}`);
    }
    for (const s of t.subtasks) {
      const wBadge = s.weight && s.weight !== 1 ? ` \`(w:${s.weight})\`` : "";
      summaryLines.push(`  - [${s.done ? "x" : " "}] ${s.title}${wBadge}`);
    }
  }

  summaryLines.push(...renderMermaidDependencyGraph(state.tasks, tasksById, lang, referenceDateStr));

  summaryLines.push("", H.stickiesSection, "");
  for (const st of state.stickies) {
    summaryLines.push(
      `### ${st.title} (\`${fmtPct(computeProgress(st), lang)}\` | ${H.onDesktop}: ${
        st.pinnedOnDesktop ? H.openWord : H.closedWord
      })`
    );
    if (st.content) summaryLines.push(st.content);
    for (const s of st.subtasks) {
      summaryLines.push(`- [${s.done ? "x" : " "}] ${s.title}`);
    }
    summaryLines.push("");
  }

  // 2. GOREVLER.md / TASKS.md
  const tasksFm = buildYamlFrontmatter({
    planner_role: "tasks",
    ...sharedFrontmatter,
    total_tasks: totalTasks,
    open_tasks: totalTasks - completedTasks,
    overall_progress: avgProgress,
  });
  const tasksLines = [H.tasksFileTitle, "", H.tasksFileHint, ""];
  for (const t of state.tasks) {
    const p = computeProgress(t);
    const metaParts = [
      `id:${sanitizeMeta(t.id)}`,
      `cat:${sanitizeMeta(t.category)}`,
      `pri:${sanitizeMeta(t.priority)}`,
      `due:${sanitizeMeta(t.dueDate) || "-"}`,
      `mprog:${t.manualProgress}`,
    ];
    if (t.project) metaParts.push(`proj:${sanitizeMeta(t.project)}`);
    if (t.startDate) metaParts.push(`start:${sanitizeMeta(t.startDate)}`);
    if (t.pinToHud) metaParts.push(`hud:true`);
    if (t.recurrence) metaParts.push(`rec:${sanitizeMeta(t.recurrence)}`);
    if (Array.isArray(t.dependsOn) && t.dependsOn.length > 0) {
      metaParts.push(`deps:${t.dependsOn.map(sanitizeMeta).join(",")}`);
    }
    if (t.wikiLink) metaParts.push(`link:${sanitizeMeta(t.wikiLink)}`);

    tasksLines.push(
      `## [${t.completed ? "x" : " "}] ${t.title} (${fmtPct(p, lang)}) <!-- ${metaParts.join(" | ")} -->`
    );
    if (t.wikiLink) {
      tasksLines.push(`> 🔗 [[${t.wikiLink}]]`);
    }
    if (t.description) {
      tasksLines.push(`> ${t.description.replace(/\r?\n/g, " ")}`);
    }
    if (t.sessionNote) {
      tasksLines.push(`> ${H.sessionLabel}: ${t.sessionNote.replace(/\r?\n/g, " ")}`);
    }
    for (const s of t.subtasks) {
      const subComment = s.weight && s.weight !== 1 ? `sub:${s.id} | w:${s.weight}` : `sub:${s.id}`;
      tasksLines.push(`- [${s.done ? "x" : " "}] ${s.title} <!-- ${subComment} -->`);
    }
    tasksLines.push("");
  }

  // 3. SINAV_VE_TESLIMLER.md / DEADLINES.md
  const eventsFm = buildYamlFrontmatter({
    planner_role: "deadlines",
    ...sharedFrontmatter,
    active_events: state.events.filter((e) => !e.completed).length,
  });
  const eventsLines = [H.eventsFileTitle, ""];
  for (const ev of [...state.events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))) {
    const evMetaParts = [
      `id:${ev.id}`,
      `type:${ev.type}`,
      `date:${ev.date}`,
      `end:${ev.endDate || "-"}`,
      `time:${ev.time || "23:59"}`,
    ];
    if (ev.recurrence) evMetaParts.push(`rec:${ev.recurrence}`);
    const meta = evMetaParts.join(" | ");
    const diff = daysBetween(referenceDateStr, ev.date);
    eventsLines.push(`## [${ev.completed ? "x" : " "}] ${ev.title} <!-- ${meta} -->`);
    eventsLines.push(`- **${H.typeLabel}:** ${dict.eventType[ev.type] || ev.type}`);
    if (ev.course) eventsLines.push(`- **${H.courseLabel}:** ${ev.course}`);
    eventsLines.push(
      `- **${H.dateLabel}:** ${ev.date}${ev.endDate ? ` — ${ev.endDate}` : ""} (${ev.time || "23:59"}) — **${
        ev.completed ? H.doneWord : dict.remaining(diff)
      }**`
    );
    if (ev.notes) eventsLines.push(`- **${H.notesLabel}:** ${ev.notes}`);
    eventsLines.push("");
  }

  // 4. YAPISKAN_NOTLAR.md / STICKY_NOTES.md
  const stickiesFm = buildYamlFrontmatter({
    planner_role: "stickies",
    ...sharedFrontmatter,
    pinned_stickies: state.stickies.filter((s) => s.pinnedOnDesktop).length,
  });
  const stickiesLines = [H.stickiesFileTitle, ""];
  for (const st of state.stickies) {
    const p = computeProgress(st);
    const metaParts = [
      `id:${st.id}`,
      `color:${st.color}`,
      `pinned:${st.pinnedOnDesktop}`,
      `top:${st.alwaysOnTop}`,
    ];
    if (st.linkedTaskId) metaParts.push(`task:${st.linkedTaskId}`);
    stickiesLines.push(`## ${st.title} (${fmtPct(p, lang)}) <!-- ${metaParts.join(" | ")} -->`);
    if (st.content) stickiesLines.push(st.content);
    for (const s of st.subtasks) {
      const ssubComment = s.weight && s.weight !== 1 ? `ssub:${s.id} | w:${s.weight}` : `ssub:${s.id}`;
      stickiesLines.push(`- [${s.done ? "x" : " "}] ${s.title} <!-- ${ssubComment} -->`);
    }
    stickiesLines.push("");
  }

  return {
    summaryMd: summaryFm + summaryLines.join("\n") + "\n",
    tasksMd: tasksFm + tasksLines.join("\n") + "\n",
    eventsMd: eventsFm + eventsLines.join("\n") + "\n",
    stickiesMd: stickiesFm + stickiesLines.join("\n") + "\n",
  };
}

function escapeIcsText(text) {
  return String(text || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function formatIcsDateOnly(dateStr, addDaysOffset = 0) {
  const dt = parseLocalDate(dateStr);
  if (!dt) return null;
  if (addDaysOffset !== 0) dt.setDate(dt.getDate() + addDaysOffset);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function renderIcsCalendar(state, referenceDateStr = todayIsoDate()) {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Obsidian Desktop & Agent Planner//Schedule Drift Guard v2//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Obsidian AI Agent Plans",
  ];

  for (const ev of state.events || []) {
    if (ev.completed) continue;
    const startVal = formatIcsDateOnly(ev.date, 0);
    if (!startVal) continue;
    const endVal = ev.endDate ? formatIcsDateOnly(ev.endDate, 1) : formatIcsDateOnly(ev.date, 1);
    const prefix = ev.type === "exam" ? "[EXAM]" : "[DEADLINE]";
    const summary = `${prefix} ${ev.title}${ev.course ? ` (${ev.course})` : ""}`;
    const descParts = [];
    if (ev.notes) descParts.push(ev.notes);
    if (ev.time) descParts.push(`Target time: ${ev.time}`);

    const rrule = recurrenceToRrule(ev.recurrence);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@obsidian-desktop-planner.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${startVal}`,
      `DTEND;VALUE=DATE:${endVal || startVal}`,
      ...(rrule ? [rrule] : []),
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT24H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(summary)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }

  for (const task of state.tasks || []) {
    if (task.completed || !task.dueDate) continue;
    const startVal = formatIcsDateOnly(task.dueDate, 0);
    const endVal = formatIcsDateOnly(task.dueDate, 1);
    if (!startVal || !endVal) continue;
    const drift = computeTaskDrift(task, referenceDateStr);
    const openSubs = (task.subtasks || []).filter((s) => !s.done).map((s) => `- [ ] ${s.title}`);
    const descParts = [
      `Progress: ${drift.progress}% (${drift.status})`,
      task.project ? `Project: ${task.project}` : "",
      task.sessionNote ? `Checkpoint: ${task.sessionNote}` : "",
      openSubs.length > 0 ? `Remaining Steps:\n${openSubs.join("\n")}` : "",
    ].filter(Boolean);

    const rrule = recurrenceToRrule(task.recurrence);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${task.id}@obsidian-desktop-planner.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${startVal}`,
      `DTEND;VALUE=DATE:${endVal}`,
      ...(rrule ? [rrule] : []),
      `SUMMARY:${escapeIcsText(`[${drift.progress}%] ${task.title}`)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT12H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Task due: ${task.title} (${drift.progress}%)`)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

class PlannerStore {
  constructor({ onExternalChange } = {}) {
    this.onExternalChange = onExternalChange;
    this.isWriting = false;
    this.lastWriteTs = 0;
    this.watcher = null;
    this.debounceTimer = null;
    this._lockDepth = 0;
    this.lang = ACTIVE_LANG;
    this.ensureInitialized();
  }

  withLock(fn, { timeoutMs = 3000, staleMs = 10000 } = {}) {
    if (this._lockDepth > 0) return fn();
    fs.mkdirSync(PLANNER_DIR, { recursive: true });
    const deadline = Date.now() + timeoutMs;
    let acquired = false;
    while (!acquired) {
      try {
        const fd = fs.openSync(LOCK_FILE, "wx");
        fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, ts: Date.now() }), "utf8");
        fs.closeSync(fd);
        acquired = true;
      } catch (err) {
        if (err && err.code === "EEXIST") {
          try {
            const stat = fs.statSync(LOCK_FILE);
            if (Date.now() - stat.mtimeMs > staleMs) {
              fs.unlinkSync(LOCK_FILE);
              continue;
            }
          } catch {
            continue;
          }
          if (Date.now() >= deadline) throw new Error(`Timed out acquiring planner lock: ${LOCK_FILE}`);
          sleepSyncMs(25);
        } else {
          throw err;
        }
      }
    }
    this._lockDepth += 1;
    try {
      return fn();
    } finally {
      this._lockDepth -= 1;
      try {
        fs.unlinkSync(LOCK_FILE);
      } catch {}
    }
  }

  ensureInitialized() {
    fs.mkdirSync(PLANNER_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      const initial = getDefaultState(this.lang);
      this.saveState(initial, "initial-seed");
    } else {
      this.state = this.readFromDisk();
      if (!fs.existsSync(SUMMARY_MD) || !fs.existsSync(TASKS_MD) || !fs.existsSync(CALENDAR_ICS)) {
        this.saveState(this.state, this.state.updatedBy || "sync-init");
      }
    }
  }

  readFromDisk() {
    try {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return this.normalizeFullState(parsed);
    } catch {
      return getDefaultState(this.lang);
    }
  }

  normalizeFullState(raw) {
    return {
      version: 2,
      locale: raw.locale || this.lang,
      updatedAt: raw.updatedAt || new Date().toISOString(),
      updatedBy: raw.updatedBy || "desktop-ui",
      markdownHashes: raw.markdownHashes && typeof raw.markdownHashes === "object" ? raw.markdownHashes : {},
      tasks: Array.isArray(raw.tasks) ? raw.tasks.map((t) => normalizeTask(t, this.lang)) : [],
      events: Array.isArray(raw.events) ? raw.events.map((e) => normalizeEvent(e, this.lang)) : [],
      stickies: Array.isArray(raw.stickies) ? raw.stickies.map((s, i) => normalizeSticky(s, i, this.lang)) : [],
      archivedTasks: Array.isArray(raw.archivedTasks)
        ? raw.archivedTasks.map((t) => ({
            ...normalizeTask(t, this.lang),
            archivedAt: t.archivedAt || t.completedAt || t.updatedAt || new Date().toISOString(),
          }))
        : [],
      archivedEvents: Array.isArray(raw.archivedEvents)
        ? raw.archivedEvents.map((e) => ({
            ...normalizeEvent(e, this.lang),
            archivedAt: e.archivedAt || new Date().toISOString(),
          }))
        : [],
    };
  }

  enrichWithRuntimeTelemetry(state) {
    const refDate = todayIsoDate();
    const tasksById = new Map((state.tasks || []).map((t) => [t.id, t]));
    const tasksWithDrift = (state.tasks || []).map((t) => ({
      ...t,
      drift: computeTaskDrift(t, refDate, tasksById),
    }));
    const driftCounts = { overdue: 0, behind_schedule: 0, at_risk: 0, on_track: 0, unscheduled: 0, completed: 0, blocked: 0 };
    for (const t of tasksWithDrift) {
      if (t.drift.status in driftCounts) driftCounts[t.drift.status] += 1;
      if (t.drift.blocked) driftCounts.blocked += 1;
    }
    const { cycles } = detectDependencyCycles(state.tasks);
    return {
      ...state,
      tasks: tasksWithDrift,
      scheduleHealth: driftCounts,
      dependencyCycles: cycles,
      nextAction: pickNextAction(state, refDate),
      calendarIcsPath: CALENDAR_ICS,
      archiveMdPath: ARCHIVE_MD,
    };
  }

  getState() {
    this.state = this.readFromDisk();
    return this.enrichWithRuntimeTelemetry(this.state);
  }

  writeMirrorsAndHashes(state) {
    const refDate = todayIsoDate();
    const { summaryMd, tasksMd, eventsMd, stickiesMd } = renderMarkdownFiles(state, this.lang, refDate);
    const icsContent = renderIcsCalendar(state, refDate);

    fs.writeFileSync(SUMMARY_MD, summaryMd, "utf8");
    fs.writeFileSync(TASKS_MD, tasksMd, "utf8");
    fs.writeFileSync(EVENTS_MD, eventsMd, "utf8");
    fs.writeFileSync(STICKIES_MD, stickiesMd, "utf8");
    fs.writeFileSync(CALENDAR_ICS, icsContent, "utf8");
    if ((state.archivedTasks && state.archivedTasks.length > 0) || (state.archivedEvents && state.archivedEvents.length > 0) || fs.existsSync(ARCHIVE_MD)) {
      fs.writeFileSync(ARCHIVE_MD, renderArchiveMarkdown(state, this.lang), "utf8");
    }

    state.markdownHashes = {
      summary: sha256(summaryMd),
      tasks: sha256(tasksMd),
      events: sha256(eventsMd),
      stickies: sha256(stickiesMd),
    };

    const projDir = path.join(VAULT_ROOT, "10-Projects", "obsidian-planlayici");
    if (fs.existsSync(projDir)) {
      fs.writeFileSync(path.join(projDir, "CURRENT_STATE.md"), summaryMd, "utf8");
    }
  }

  saveState(nextState, updatedBy = "desktop-ui", options = {}) {
    return this.withLock(() => {
      this.isWriting = true;
      this.lastWriteTs = Date.now();
      try {
        const normalized = this.normalizeFullState({
          ...nextState,
          updatedAt: new Date().toISOString(),
          updatedBy,
        });

        reconcileHudStickies(normalized, this.lang, todayIsoDate(), Boolean(options.stickyEditedFirst));
        this.writeMirrorsAndHashes(normalized);

        this.state = normalized;
        const tmpFile = `${DATA_FILE}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2), "utf8");
        fs.renameSync(tmpFile, DATA_FILE);
        return this.enrichWithRuntimeTelemetry(normalized);
      } finally {
        this.lastWriteTs = Date.now();
        setTimeout(() => {
          this.isWriting = false;
        }, 350);
      }
    });
  }

  rebalanceSchedule({
    project = "",
    maxPerDay = 2,
    bufferDays = 2,
    includeAtRisk = false,
    skipWeekends = false,
    dryRun = false,
  } = {}) {
    return this.withLock(() => {
      const refDate = todayIsoDate();
      const state = this.readFromDisk();
      const maxCap = Math.max(1, Number(maxPerDay) || 2);
      const buffer = Math.max(1, Number(bufferDays) || 2);
      const tasksById = new Map(state.tasks.map((t) => [t.id, t]));

      const openTasks = state.tasks.filter((t) => {
        if (t.completed) return false;
        if (project && (t.project || "").toLowerCase() !== project.toLowerCase()) return false;
        return true;
      });

      const sortedBase = [...openTasks].sort((a, b) => {
        const pDiff = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
        if (pDiff !== 0) return pDiff;
        return (a.dueDate || "9999-99-99").localeCompare(b.dueDate || "9999-99-99");
      });
      const openSet = new Set(sortedBase.map((t) => t.id));
      const visited = new Set();
      const ordered = [];
      const visit = (t) => {
        if (visited.has(t.id)) return;
        visited.add(t.id);
        for (const depId of t.dependsOn || []) {
          if (openSet.has(depId)) {
            const depTask = tasksById.get(depId);
            if (depTask) visit(depTask);
          }
        }
        ordered.push(t);
      };
      for (const t of sortedBase) visit(t);

      const dailySlots = new Map();
      for (const t of state.tasks) {
        if (t.completed || !t.dueDate) continue;
        const d = computeTaskDrift(t, refDate, tasksById);
        if (d.status === "on_track") {
          dailySlots.set(t.dueDate, (dailySlots.get(t.dueDate) || 0) + 1);
        }
      }

      const adjustments = [];
      const nowIso = new Date().toISOString();
      for (const task of ordered) {
        const drift = computeTaskDrift(task, refDate, tasksById);
        let maxDepDue = "";
        for (const depId of task.dependsOn || []) {
          const dep = tasksById.get(depId);
          if (dep && !dep.completed && dep.dueDate && dep.dueDate > maxDepDue) maxDepDue = dep.dueDate;
        }
        const isDrifting =
          drift.status === "overdue" ||
          drift.status === "behind_schedule" ||
          (includeAtRisk && drift.status === "at_risk");
        const violatesDepOrder = Boolean(maxDepDue && (!task.dueDate || task.dueDate <= maxDepDue));
        if (!isDrifting && !violatesDepOrder) continue;

        const openSubEffort =
          task.subtasks.length > 0
            ? task.subtasks
                .filter((s) => !s.done)
                .reduce((acc, s) => acc + (Number(s.weight) > 0 ? Number(s.weight) : 1), 0)
            : 1;
        const minHealthyWindow = drift.progress < 40 ? 4 : 2;
        const durationDays = Math.max(minHealthyWindow, Math.ceil(openSubEffort / 2) + buffer);
        const rawStart = maxDepDue && maxDepDue > refDate ? maxDepDue : refDate;
        const newStart = skipWeekends ? nextWorkdayIso(rawStart) : rawStart;
        let candidateDue = skipWeekends ? addWorkdaysIso(newStart, durationDays) : addDaysIso(newStart, durationDays);

        while ((dailySlots.get(candidateDue) || 0) >= maxCap) {
          const nextDay = addDaysIso(candidateDue, 1);
          candidateDue = skipWeekends ? nextWorkdayIso(nextDay) : nextDay;
        }
        if (task.startDate === newStart && task.dueDate === candidateDue) continue;

        adjustments.push({
          taskId: task.id,
          title: task.title,
          previousStartDate: task.startDate,
          previousDueDate: task.dueDate,
          newStartDate: newStart,
          newDueDate: candidateDue,
          reason: violatesDepOrder && !isDrifting ? "dependency_shift" : drift.status,
        });
        task.startDate = newStart;
        task.dueDate = candidateDue;
        task.updatedAt = nowIso;
        dailySlots.set(candidateDue, (dailySlots.get(candidateDue) || 0) + 1);
      }

      const finalState = !dryRun && adjustments.length > 0 ? this.saveState(state, "mcp-rebalance") : this.enrichWithRuntimeTelemetry(state);
      return {
        status: dryRun ? "dry_run" : "rebalanced",
        referenceDate: refDate,
        adjustedCount: adjustments.length,
        adjustments,
        nextAction: pickNextAction(finalState, refDate, project),
      };
    });
  }

  archiveCompleted({ olderThanDays = 0, project = "", rollRecurring = true } = {}) {
    return this.withLock(() => {
      const refDate = todayIsoDate();
      const state = this.readFromDisk();
      const minAge = Math.max(0, Number(olderThanDays) || 0);
      const nowIso = new Date().toISOString();
      const remainingTasks = [];
      const removedIds = new Set();
      let archivedTasksCount = 0;
      let rolledRecurringTasksCount = 0;

      for (const task of state.tasks) {
        if (!task.completed || (project && (task.project || "").toLowerCase() !== project.toLowerCase())) {
          remainingTasks.push(task);
          continue;
        }
        const doneDate = (task.completedAt || task.updatedAt || refDate).slice(0, 10);
        const age = daysBetween(doneDate, refDate) ?? 0;
        if (minAge > 0 && age < minAge) {
          remainingTasks.push(task);
          continue;
        }
        state.archivedTasks.unshift({
          ...task,
          id: task.recurrence && rollRecurring ? `${task.id}_cycle_${doneDate}` : task.id,
          archivedAt: nowIso,
        });
        archivedTasksCount += 1;

        if (task.recurrence && rollRecurring) {
          remainingTasks.push({
            ...task,
            completed: false,
            completedAt: "",
            manualProgress: 0,
            startDate: task.startDate ? advanceDateByRecurrence(task.startDate, task.recurrence) : refDate,
            dueDate: task.dueDate ? advanceDateByRecurrence(task.dueDate, task.recurrence) : "",
            subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
            updatedAt: nowIso,
          });
          rolledRecurringTasksCount += 1;
        } else {
          removedIds.add(task.id);
        }
      }

      state.tasks = remainingTasks.map((t) => ({
        ...t,
        dependsOn: Array.isArray(t.dependsOn) ? t.dependsOn.filter((depId) => !removedIds.has(depId)) : [],
      }));
      if (removedIds.size > 0) {
        state.stickies = state.stickies.filter((s) => !removedIds.has(s.linkedTaskId));
      }

      const remainingEvents = [];
      let archivedEventsCount = 0;
      for (const ev of state.events) {
        if (!ev.completed || (project && (ev.course || "").toLowerCase() !== project.toLowerCase())) {
          remainingEvents.push(ev);
          continue;
        }
        const evAge = daysBetween(ev.endDate || ev.date, refDate) ?? 0;
        if (minAge > 0 && evAge < minAge) {
          remainingEvents.push(ev);
          continue;
        }
        state.archivedEvents.unshift({ ...ev, archivedAt: nowIso });
        archivedEventsCount += 1;
        if (ev.recurrence && rollRecurring) {
          remainingEvents.push({
            ...ev,
            completed: false,
            date: advanceDateByRecurrence(ev.date, ev.recurrence),
            endDate: ev.endDate ? advanceDateByRecurrence(ev.endDate, ev.recurrence) : "",
          });
        }
      }
      state.events = remainingEvents;

      const saved = this.saveState(state, "mcp-archive");
      fs.writeFileSync(ARCHIVE_MD, renderArchiveMarkdown(saved, this.lang), "utf8");
      return {
        status: "archived",
        archiveFile: ARCHIVE_MD,
        archivedTasksCount,
        rolledRecurringTasksCount,
        archivedEventsCount,
        activeTasksRemaining: saved.tasks.length,
      };
    });
  }

  resolveDailyNotePath(dateStr = todayIsoDate(), explicitDailyDir = "") {
    const validDate = parseLocalDate(dateStr) ? dateStr.trim() : todayIsoDate();
    let relDir = explicitDailyDir ? String(explicitDailyDir).trim() : "";
    if (!relDir) {
      const candidates = ["Daily Notes", "00-Daily", "Journal", "Journals", "Günlük"];
      relDir = candidates.find((c) => fs.existsSync(path.join(VAULT_ROOT, c))) || "00-Daily";
    }
    const resolvedDir = path.resolve(VAULT_ROOT, relDir);
    const rootWithSep = VAULT_ROOT.endsWith(path.sep) ? VAULT_ROOT : `${VAULT_ROOT}${path.sep}`;
    if (resolvedDir !== VAULT_ROOT && !resolvedDir.startsWith(rootWithSep)) {
      throw new Error("Daily notes directory must reside inside the Obsidian vault root.");
    }
    return path.join(resolvedDir, `${validDate}.md`);
  }

  syncDailyNote({ date = todayIsoDate(), dailyDir = "", maxItems = 5 } = {}) {
    return this.withLock(() => {
      const targetDate = parseLocalDate(date) ? date.trim() : todayIsoDate();
      const dailyFile = this.resolveDailyNotePath(targetDate, dailyDir);
      let state = this.readFromDisk();
      let reconciledFromDailyNote = 0;
      let existingText = "";

      if (fs.existsSync(dailyFile)) {
        existingText = fs.readFileSync(dailyFile, "utf8");
        reconciledFromDailyNote = reconcileDailyBlockIntoState(existingText, state);
        if (reconciledFromDailyNote > 0) {
          state = this.saveState(state, "daily-note-sync");
        }
      }

      const { blockMarkdown, focusItemsCount, upcomingDeadlinesCount } = renderDailyFocusBlock(
        state,
        this.lang,
        targetDate,
        maxItems
      );

      fs.mkdirSync(path.dirname(dailyFile), { recursive: true });
      let nextText;
      if (existingText) {
        const sIdx = existingText.indexOf(DAILY_BLOCK_START);
        const eIdx = existingText.indexOf(DAILY_BLOCK_END);
        if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
          nextText = existingText.slice(0, sIdx) + blockMarkdown + existingText.slice(eIdx + DAILY_BLOCK_END.length);
        } else {
          nextText = `${existingText.trimEnd()}\n\n${blockMarkdown}\n`;
        }
      } else {
        nextText = `# 📅 ${targetDate}\n\n${blockMarkdown}\n`;
      }

      fs.writeFileSync(dailyFile, nextText, "utf8");
      return {
        status: "daily_synced",
        date: targetDate,
        dailyNoteFile: dailyFile,
        reconciledFromDailyNote,
        focusItemsCount,
        upcomingDeadlinesCount,
        nextAction: pickNextAction(state, targetDate),
      };
    });
  }

  startWatching() {
    if (this.watcher) return;
    try {
      this.watcher = fs.watch(PLANNER_DIR, { persistent: true }, (_eventType, filename) => {
        if (!filename) return;
        if (this.isWriting || Date.now() - this.lastWriteTs < 450) return;
        if (filename.endsWith(".tmp") || filename.endsWith(".ics") || filename.endsWith(".lock")) return;

        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          try {
            if (filename === "planner-data.json") {
              const diskState = this.readFromDisk();
              this.state = diskState;
              this.writeMirrorsAndHashes(diskState);
              if (this.onExternalChange) {
                this.onExternalChange(this.enrichWithRuntimeTelemetry(diskState), "json-sync");
              }
            } else if (filename === ACTIVE_FILES.tasks && fs.existsSync(TASKS_MD)) {
              const md = fs.readFileSync(TASKS_MD, "utf8");
              const current = this.readFromDisk();
              if (current.markdownHashes?.tasks && sha256(md) === current.markdownHashes.tasks) return;
              const updatedTasks = parseTasksMarkdownIntoState(md, current, this.lang);
              if (updatedTasks) {
                const merged = this.saveState({ ...current, tasks: updatedTasks }, "obsidian-markdown");
                if (this.onExternalChange) this.onExternalChange(merged, "obsidian-markdown");
              }
            } else if (filename === ACTIVE_FILES.events && fs.existsSync(EVENTS_MD)) {
              const md = fs.readFileSync(EVENTS_MD, "utf8");
              const current = this.readFromDisk();
              if (current.markdownHashes?.events && sha256(md) === current.markdownHashes.events) return;
              const updatedEvents = parseEventsMarkdownIntoState(md, current, this.lang);
              if (updatedEvents) {
                const merged = this.saveState({ ...current, events: updatedEvents }, "obsidian-markdown");
                if (this.onExternalChange) this.onExternalChange(merged, "obsidian-markdown");
              }
            } else if (filename === ACTIVE_FILES.stickies && fs.existsSync(STICKIES_MD)) {
              const md = fs.readFileSync(STICKIES_MD, "utf8");
              const current = this.readFromDisk();
              if (current.markdownHashes?.stickies && sha256(md) === current.markdownHashes.stickies) return;
              const updatedStickies = parseStickiesMarkdownIntoState(md, current, this.lang);
              if (updatedStickies) {
                const merged = this.saveState(
                  { ...current, stickies: updatedStickies },
                  "obsidian-markdown",
                  { stickyEditedFirst: true }
                );
                if (this.onExternalChange) this.onExternalChange(merged, "obsidian-markdown");
              }
            }
          } catch (err) {
            console.error("Watch sync error:", err);
          }
        }, 250);
      });
    } catch (err) {
      console.error("Failed to watch Obsidian planner dir:", err);
    }
  }

  stopWatching() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}

module.exports = {
  VAULT_ROOT,
  PLANNER_DIR,
  DATA_FILE,
  SUMMARY_MD,
  TASKS_MD,
  EVENTS_MD,
  STICKIES_MD,
  ARCHIVE_MD,
  CALENDAR_ICS,
  ACTIVE_LANG,
  PlannerStore,
  makeId,
  computeProgress,
  computeTaskDrift,
  pickNextAction,
  renderIcsCalendar,
  normalizeTask,
  normalizeEvent,
  normalizeSticky,
};
