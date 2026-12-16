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
    },
  },
  en: {
    files: {
      summary: "PLANNER_SUMMARY.md",
      tasks: "TASKS.md",
      events: "DEADLINES.md",
      stickies: "STICKY_NOTES.md",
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
const SUMMARY_MD = path.join(PLANNER_DIR, ACTIVE_FILES.summary);
const TASKS_MD = path.join(PLANNER_DIR, ACTIVE_FILES.tasks);
const EVENTS_MD = path.join(PLANNER_DIR, ACTIVE_FILES.events);
const STICKIES_MD = path.join(PLANNER_DIR, ACTIVE_FILES.stickies);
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

function computeProgress(item) {
  const subs = Array.isArray(item.subtasks) ? item.subtasks : [];
  if (subs.length > 0) {
    const doneCount = subs.filter((s) => Boolean(s.done)).length;
    return Math.round((doneCount / subs.length) * 100);
  }
  if (item.completed || item.done) return 100;
  const manual = Number(item.manualProgress ?? item.progress ?? 0);
  return Math.max(0, Math.min(100, Number.isFinite(manual) ? Math.round(manual) : 0));
}

function computeTaskDrift(task, referenceDateStr = todayIsoDate()) {
  const progress = computeProgress(task);
  const daysRemaining = task.dueDate ? daysBetween(referenceDateStr, task.dueDate) : null;

  if (task.completed || progress >= 100) {
    return {
      status: "completed",
      progress: 100,
      expectedProgress: 100,
      driftPercent: 0,
      daysRemaining,
    };
  }

  if (!task.dueDate || daysRemaining === null) {
    return {
      status: "unscheduled",
      progress,
      expectedProgress: null,
      driftPercent: 0,
      daysRemaining: null,
    };
  }

  if (daysRemaining < 0) {
    return {
      status: "overdue",
      progress,
      expectedProgress: 100,
      driftPercent: Math.max(1, 100 - progress),
      daysRemaining,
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
    return { status: "behind_schedule", progress, expectedProgress, driftPercent, daysRemaining };
  }
  if (driftPercent >= 10 || (daysRemaining <= 3 && progress < 40)) {
    return { status: "at_risk", progress, expectedProgress, driftPercent, daysRemaining };
  }
  return { status: "on_track", progress, expectedProgress, driftPercent, daysRemaining };
}

function normalizeTask(t, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const subtasks = Array.isArray(t.subtasks)
    ? t.subtasks
        .map((s) => ({
          id: s.id || makeId("sub"),
          title: String(s.title || "").trim(),
          done: Boolean(s.done),
        }))
        .filter((s) => s.title.length > 0)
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
  const normalized = {
    id: t.id || makeId("task"),
    title: String(t.title || dict.newTaskTitle).trim(),
    description: String(t.description || "").trim(),
    project: String(t.project || "").trim(),
    category: String(t.category || dict.defaultCategory).trim(),
    priority: ["urgent", "high", "medium", "low"].includes(t.priority) ? t.priority : "medium",
    startDate: String(t.startDate || createdAt.slice(0, 10)).trim(),
    dueDate: String(t.dueDate || "").trim(),
    completed,
    manualProgress: Math.max(0, Math.min(100, Math.round(manualProgress))),
    sessionNote: String(t.sessionNote || "").trim(),
    pinToHud: Boolean(t.pinToHud),
    subtasks,
    createdAt,
    updatedAt: t.updatedAt || new Date().toISOString(),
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
    notes: String(ev.notes || "").trim(),
    completed: Boolean(ev.completed),
    linkedTaskId: String(ev.linkedTaskId || "").trim(),
  };
}

function normalizeSticky(st, idx = 0, lang = ACTIVE_LANG) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const subtasks = Array.isArray(st.subtasks)
    ? st.subtasks
        .map((s) => ({
          id: s.id || makeId("ssub"),
          title: String(s.title || "").trim(),
          done: Boolean(s.done),
        }))
        .filter((s) => s.title.length > 0)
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
  const openTasks = (state.tasks || []).filter((t) => {
    if (t.completed) return false;
    if (projectFilter && (t.project || "").toLowerCase() !== projectFilter.toLowerCase()) return false;
    return true;
  });

  if (openTasks.length === 0) return null;

  const ranked = openTasks
    .map((task) => ({ task, drift: computeTaskDrift(task, referenceDateStr) }))
    .sort((a, b) => {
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

    const drift = computeTaskDrift(task, referenceDateStr);
    const dict = LOCALES[lang] || LOCALES.tr;
    const hudContentParts = [];
    if (task.project) hudContentParts.push(`[${task.project}]`);
    hudContentParts.push(dict.drift[drift.status]);
    if (task.dueDate) hudContentParts.push(dict.remaining(drift.daysRemaining));
    if (task.sessionNote) hudContentParts.push(`→ ${task.sessionNote}`);

    const syncedSubtasks = (task.subtasks || []).map((s, i) => ({
      id: (existingIdx !== -1 && state.stickies[existingIdx].subtasks[i]?.id) || makeId("ssub"),
      title: s.title,
      done: Boolean(s.done),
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
  const lines = String(markdownText).split(/\r?\n/);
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
      if (quoteBody.startsWith(checkpointPrefixEn)) {
        current.sessionNote = quoteBody.slice(checkpointPrefixEn.length).trim();
      } else if (quoteBody.startsWith(checkpointPrefixTr)) {
        current.sessionNote = quoteBody.slice(checkpointPrefixTr.length).trim();
      } else {
        current.description = current.description ? `${current.description} ${quoteBody}` : quoteBody;
      }
      continue;
    }

    const subMatch = line.match(/^-\s+\[([ xX])\]\s+(.+?)(?:\s*<!--\s*sub:([^\s-]+)\s*-->)?$/);
    if (subMatch) {
      current.subtasks.push({
        id: subMatch[3] || makeId("sub"),
        done: subMatch[1].toLowerCase() === "x",
        title: subMatch[2].trim(),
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
  const lines = String(markdownText).split(/\r?\n/);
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
  const lines = String(markdownText).split(/\r?\n/);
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

    const subMatch = line.match(/^-\s+\[([ xX])\]\s+(.+?)(?:\s*<!--\s*ssub:([^\s-]+)\s*-->)?$/);
    if (subMatch) {
      current.subtasks.push({
        id: subMatch[3] || makeId("ssub"),
        done: subMatch[1].toLowerCase() === "x",
        title: subMatch[2].trim(),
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

function renderMarkdownFiles(state, lang = ACTIVE_LANG, referenceDateStr = todayIsoDate()) {
  const dict = LOCALES[lang] || LOCALES.tr;
  const H = dict.headers;
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const avgProgress =
    totalTasks > 0
      ? Math.round(state.tasks.reduce((acc, t) => acc + computeProgress(t), 0) / totalTasks)
      : 0;

  const driftCounts = { overdue: 0, behind_schedule: 0, at_risk: 0, on_track: 0 };
  for (const t of state.tasks) {
    if (t.completed) continue;
    const d = computeTaskDrift(t, referenceDateStr);
    if (d.status in driftCounts) driftCounts[d.status] += 1;
  }

  const nextAction = pickNextAction(state, referenceDateStr);

  // 1. PLANNER_OZET.md / PLANNER_SUMMARY.md
  const summaryLines = [
    H.summaryTitle,
    "",
    `- **${H.lastUpdated}:** ${state.updatedAt} (${state.updatedBy || "desktop-ui"})`,
    `- **${H.overallProgress}:** **${fmtPct(avgProgress, lang)}** (${completedTasks}/${totalTasks} ${H.tasksCompleted})`,
    `- **${H.scheduleHealth}:** 🟢 ${driftCounts.on_track} | 🟡 ${driftCounts.at_risk} | 🔴 ${
      driftCounts.behind_schedule + driftCounts.overdue
    }`,
    "",
    H.nextActionTitle,
    "",
  ];

  if (!nextAction) {
    summaryLines.push(`> ✅ ${H.noOpenTasks}`);
  } else {
    const projBadge = nextAction.project ? `\`[${nextAction.project}]\` ` : "";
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
    const d = computeTaskDrift(t, referenceDateStr);
    const projPart = t.project ? ` \`[${t.project}]\`` : "";
    summaryLines.push(
      `- [${t.completed ? "x" : " "}]${projPart} **${t.title}** — \`${fmtPct(d.progress, lang)}\` | ${
        dict.drift[d.status]
      } | \`${dict.priority[t.priority]}\`${
        t.dueDate ? ` | \`${t.dueDate}\` (${dict.remaining(d.daysRemaining)})` : ""
      }`
    );
    if (t.sessionNote) {
      summaryLines.push(`  - 💬 *${H.sessionLabel}:* ${t.sessionNote}`);
    }
    for (const s of t.subtasks) {
      summaryLines.push(`  - [${s.done ? "x" : " "}] ${s.title}`);
    }
  }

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

    tasksLines.push(
      `## [${t.completed ? "x" : " "}] ${t.title} (${fmtPct(p, lang)}) <!-- ${metaParts.join(" | ")} -->`
    );
    if (t.description) {
      tasksLines.push(`> ${t.description.replace(/\r?\n/g, " ")}`);
    }
    if (t.sessionNote) {
      tasksLines.push(`> ${H.sessionLabel}: ${t.sessionNote.replace(/\r?\n/g, " ")}`);
    }
    for (const s of t.subtasks) {
      tasksLines.push(`- [${s.done ? "x" : " "}] ${s.title} <!-- sub:${s.id} -->`);
    }
    tasksLines.push("");
  }

  // 3. SINAV_VE_TESLIMLER.md / DEADLINES.md
  const eventsLines = [H.eventsFileTitle, ""];
  for (const ev of [...state.events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))) {
    const meta = `id:${ev.id} | type:${ev.type} | date:${ev.date} | end:${ev.endDate || "-"} | time:${
      ev.time || "23:59"
    }`;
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
      stickiesLines.push(`- [${s.done ? "x" : " "}] ${s.title} <!-- ssub:${s.id} -->`);
    }
    stickiesLines.push("");
  }

  return {
    summaryMd: summaryLines.join("\n") + "\n",
    tasksMd: tasksLines.join("\n") + "\n",
    eventsMd: eventsLines.join("\n") + "\n",
    stickiesMd: stickiesLines.join("\n") + "\n",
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

    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@obsidian-desktop-planner.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${startVal}`,
      `DTEND;VALUE=DATE:${endVal || startVal}`,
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

    lines.push(
      "BEGIN:VEVENT",
      `UID:${task.id}@obsidian-desktop-planner.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${startVal}`,
      `DTEND;VALUE=DATE:${endVal}`,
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
    this.lang = ACTIVE_LANG;
    this.ensureInitialized();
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
    };
  }

  enrichWithRuntimeTelemetry(state) {
    const refDate = todayIsoDate();
    const tasksWithDrift = (state.tasks || []).map((t) => ({
      ...t,
      drift: computeTaskDrift(t, refDate),
    }));
    const driftCounts = { overdue: 0, behind_schedule: 0, at_risk: 0, on_track: 0, unscheduled: 0, completed: 0 };
    for (const t of tasksWithDrift) {
      if (t.drift.status in driftCounts) driftCounts[t.drift.status] += 1;
    }
    return {
      ...state,
      tasks: tasksWithDrift,
      scheduleHealth: driftCounts,
      nextAction: pickNextAction(state, refDate),
      calendarIcsPath: CALENDAR_ICS,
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
  }

  startWatching() {
    if (this.watcher) return;
    try {
      this.watcher = fs.watch(PLANNER_DIR, { persistent: true }, (_eventType, filename) => {
        if (!filename) return;
        if (this.isWriting || Date.now() - this.lastWriteTs < 450) return;
        if (filename.endsWith(".tmp") || filename.endsWith(".ics")) return;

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
