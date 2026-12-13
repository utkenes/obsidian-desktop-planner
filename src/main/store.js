const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

function resolveVaultRoot() {
  if (process.env.OBSIDIAN_VAULT_PATH) return process.env.OBSIDIAN_VAULT_PATH;
  const studioVault = "D:\\ai-studio\\memory\\vault";
  if (fs.existsSync(studioVault)) return studioVault;
  return path.join(os.homedir(), "Documents", "Obsidian-Planner-Vault");
}

const VAULT_ROOT = resolveVaultRoot();
const PLANNER_DIR = path.join(VAULT_ROOT, "00-Planner");
const DATA_FILE = path.join(PLANNER_DIR, "planner-data.json");
const SUMMARY_MD = path.join(PLANNER_DIR, "PLANNER_OZET.md");
const TASKS_MD = path.join(PLANNER_DIR, "GOREVLER.md");
const EVENTS_MD = path.join(PLANNER_DIR, "SINAV_VE_TESLIMLER.md");
const STICKIES_MD = path.join(PLANNER_DIR, "YAPISKAN_NOTLAR.md");

function makeId(prefix = "id") {
  return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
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

function normalizeTask(t) {
  const subtasks = Array.isArray(t.subtasks)
    ? t.subtasks.map((s) => ({
        id: s.id || makeId("sub"),
        title: String(s.title || "").trim(),
        done: Boolean(s.done),
      })).filter((s) => s.title.length > 0)
    : [];

  let completed = Boolean(t.completed);
  let manualProgress = Number(t.manualProgress ?? t.progress ?? 0);
  if (!Number.isFinite(manualProgress)) manualProgress = 0;

  if (subtasks.length > 0) {
    completed = subtasks.every((s) => s.done);
  } else if (completed) {
    manualProgress = 100;
  }

  const normalized = {
    id: t.id || makeId("task"),
    title: String(t.title || "Yeni Görev").trim(),
    description: String(t.description || "").trim(),
    category: t.category || "Genel",
    priority: ["urgent", "high", "medium", "low"].includes(t.priority) ? t.priority : "medium",
    dueDate: t.dueDate || "",
    completed,
    manualProgress: Math.max(0, Math.min(100, Math.round(manualProgress))),
    subtasks,
    createdAt: t.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  normalized.progress = computeProgress(normalized);
  return normalized;
}

function normalizeEvent(ev) {
  return {
    id: ev.id || makeId("evt"),
    title: String(ev.title || "Yeni Etkinlik").trim(),
    type: ["exam", "deadline", "event"].includes(ev.type) ? ev.type : "deadline",
    course: String(ev.course || "").trim(),
    date: ev.date || new Date().toISOString().slice(0, 10),
    endDate: ev.endDate || "",
    time: ev.time || "23:59",
    notes: String(ev.notes || "").trim(),
    completed: Boolean(ev.completed),
    linkedTaskId: ev.linkedTaskId || "",
  };
}

function normalizeSticky(st, idx = 0) {
  const subtasks = Array.isArray(st.subtasks)
    ? st.subtasks.map((s) => ({
        id: s.id || makeId("ssub"),
        title: String(s.title || "").trim(),
        done: Boolean(s.done),
      })).filter((s) => s.title.length > 0)
    : [];

  let manualProgress = Number(st.manualProgress ?? st.progress ?? 0);
  if (!Number.isFinite(manualProgress)) manualProgress = 0;

  const sticky = {
    id: st.id || makeId("sticky"),
    title: String(st.title || "Yapışkan Not").trim(),
    content: String(st.content || ""),
    color: ["amber", "emerald", "sky", "violet", "rose"].includes(st.color) ? st.color : "amber",
    pinnedOnDesktop: st.pinnedOnDesktop !== undefined ? Boolean(st.pinnedOnDesktop) : idx === 0,
    alwaysOnTop: st.alwaysOnTop !== undefined ? Boolean(st.alwaysOnTop) : true,
    collapsed: Boolean(st.collapsed),
    manualProgress: Math.max(0, Math.min(100, Math.round(manualProgress))),
    subtasks,
    bounds: {
      x: Number.isFinite(st.bounds?.x) ? st.bounds.x : undefined,
      y: Number.isFinite(st.bounds?.y) ? st.bounds.y : undefined,
      width: Number.isFinite(st.bounds?.width) ? Math.max(250, st.bounds.width) : 310,
      height: Number.isFinite(st.bounds?.height) ? Math.max(220, st.bounds.height) : 370,
    },
    updatedAt: new Date().toISOString(),
  };
  sticky.progress = computeProgress(sticky);
  return sticky;
}

function getDefaultState() {
  const mlTaskId = "task_bil4023_ml";
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedBy: "system-init",
    tasks: [
      normalizeTask({
        id: mlTaskId,
        title: "BİL4023 Makine Öğrenmesi Dönem Sonu Projesi",
        description: "Gerçek dünya veri seti üzerinde en az 2 algoritma karşılaştırması, Google Drive kod paylaşımı ve maks. 4 sayfa özgün rapor (%20 AI sınırı!).",
        category: "Proje Teslimi",
        priority: "urgent",
        dueDate: "2026-12-23",
        subtasks: [
          { id: "sub_ml_1", title: "Problem türü ve UCI/Kaggle gerçek dünya veri setini kesinleştir", done: false },
          { id: "sub_ml_2", title: "Veri ön işleme (eksik veri, aykırı değer, encoding, ölçekleme)", done: false },
          { id: "sub_ml_3", title: "En az 2 algoritma + hiperparametre optimizasyonu uygula", done: false },
          { id: "sub_ml_4", title: "ROC, Karmaşıklık Matrisi ve Öğrenme Eğrisi grafiklerini üret", done: false },
          { id: "sub_ml_5", title: "Kodları Google Drive'a herkese açık yükle ve linki test et", done: false },
          { id: "sub_ml_6", title: "Maks. 4 sayfa raporu kendi özgün cümlelerinle yaz ve Classroom'a yükle", done: false },
        ],
      }),
      normalizeTask({
        id: "task_github_vitrin",
        title: "GitHub Profili (utkenes) & Yol Arkadaşım Düzenlemeleri",
        description: "Profil vitrinini ve sabitlenen projeleri teknik işe alım standardına çekme.",
        category: "Yazılım",
        priority: "medium",
        dueDate: "2026-12-20",
        subtasks: [
          { id: "sub_gh_1", title: "Sol profil kartına Bio, Üniversite ve LinkedIn ekle", done: false },
          { id: "sub_gh_2", title: "utkenes/utkenes README.md Markdown başlık ve linklerini düzelt", done: false },
          { id: "sub_gh_3", title: "Sabitlenen 6 repoya Description ve Topics etiketleri gir", done: false },
          { id: "sub_gh_4", title: "Yol Arkadaşım tarih filtresi ve onAuthStateChanged hatalarını gider", done: false },
        ],
      }),
    ],
    events: [
      normalizeEvent({
        id: "evt_bil4023_teslim",
        title: "BİL4023 Makine Öğrenmesi Proje Teslimi",
        type: "deadline",
        course: "BİL4023 Makine Öğrenmesi",
        date: "2026-12-23",
        time: "23:59",
        notes: "Google Classroom otomatik kapanıyor! Drive linki herkese açık olmalı, rapor %20 AI sınırını aşmamalı.",
        completed: false,
        linkedTaskId: mlTaskId,
      }),
      normalizeEvent({
        id: "evt_final_haftasi",
        title: "Güz Dönemi Final Sınav Haftası (BİL4023 250 Kelime Proje Sorusu)",
        type: "exam",
        course: "Genel Sınav Haftası",
        date: "2026-12-28",
        endDate: "2027-01-08",
        time: "09:00",
        notes: "BİL4023 finalinde projenin 250 kelimelik özetini (problem, yöntem, veri, sonuç, katkı) isteyen 1 soru çıkacak.",
        completed: false,
      }),
    ],
    stickies: [
      normalizeSticky(
        {
          id: "sticky_masaustu_1",
          title: "📌 Haftanın Kritik Hedefleri",
          content: "23 Aralık Çarşamba BİL4023 ML projesi son gün! Rapor kendi cümlelerinle maks. 4 sayfa olacak.",
          color: "amber",
          pinnedOnDesktop: true,
          alwaysOnTop: true,
          collapsed: false,
          subtasks: [
            { id: "ssub_1", title: "ML proje konusunu seç", done: false },
            { id: "ssub_2", title: "Veri setini indir & ön işleme yap", done: false },
            { id: "ssub_3", title: "Model karşılaştırma grafiklerini çıkar", done: false },
          ],
        },
        0
      ),
    ],
  };
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function formatRemainingLabel(dateStr) {
  const diff = daysUntil(dateStr);
  if (diff === null) return "-";
  if (diff < 0) return `${Math.abs(diff)} gün geçti`;
  if (diff === 0) return "BUGÜN!";
  if (diff === 1) return "Yarın (1 gün)";
  return `${diff} gün kaldı`;
}

function priorityLabel(p) {
  return { urgent: "Acil", high: "Yüksek", medium: "Orta", low: "Düşük" }[p] || "Orta";
}

function eventTypeLabel(t) {
  return { exam: "Sınav / Sınav Haftası", deadline: "Proje Teslimi", event: "Takvim Etkinliği" }[t] || t;
}

function renderMarkdownFiles(state) {
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const avgProgress =
    totalTasks > 0
      ? Math.round(state.tasks.reduce((acc, t) => acc + computeProgress(t), 0) / totalTasks)
      : 0;

  // 1. PLANNER_OZET.md
  const upcomingEvents = [...state.events]
    .filter((e) => !e.completed)
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  const summaryLines = [
    "# 🎯 Obsidian Masaüstü Planlayıcı — Genel Özet",
    "",
    `- **Son Güncelleme:** ${state.updatedAt} (${state.updatedBy || "app"})`,
    `- **Genel Görev İlerlemesi:** **%${avgProgress}** (${completedTasks}/${totalTasks} görev tamamlandı)`,
    `- **Yaklaşan Sınav & Teslim Sayısı:** ${upcomingEvents.length}`,
    `- **Aktif Yapışkan Not Sayısı:** ${state.stickies.length}`,
    "",
    "## ⏳ Yaklaşan Sınav Haftası & Proje Teslimleri",
    "",
    "| Tür | Başlık | Ders / Alan | Tarih | Kalan Süre | Durum |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  if (state.events.length === 0) {
    summaryLines.push("| - | Kayıtlı sınav veya teslim yok | - | - | - | - |");
  } else {
    for (const ev of [...state.events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))) {
      const dateDisp = ev.endDate ? `${ev.date} → ${ev.endDate}` : `${ev.date} ${ev.time || ""}`.trim();
      summaryLines.push(
        `| ${eventTypeLabel(ev.type)} | ${ev.title} | ${ev.course || "-"} | ${dateDisp} | **${
          ev.completed ? "Tamamlandı" : formatRemainingLabel(ev.date)
        }** | ${ev.completed ? "✅" : "⏳"} |`
      );
    }
  }

  summaryLines.push("", "## ✅ Görevler ve İlerleme Durumu", "");
  for (const t of state.tasks) {
    const p = computeProgress(t);
    summaryLines.push(
      `- [${t.completed ? "x" : " "}] **${t.title}** — \`%${p}\` | Kategori: \`${t.category}\` | Öncelik: \`${priorityLabel(
        t.priority
      )}\`${t.dueDate ? ` | Son Tarih: \`${t.dueDate}\` (${formatRemainingLabel(t.dueDate)})` : ""}`
    );
    for (const s of t.subtasks) {
      summaryLines.push(`  - [${s.done ? "x" : " "}] ${s.title}`);
    }
  }

  summaryLines.push("", "## 📌 Masaüstü Yapışkan Notlar", "");
  for (const st of state.stickies) {
    summaryLines.push(`### ${st.title} (\`%${computeProgress(st)}\` | Masaüstünde: ${st.pinnedOnDesktop ? "Açık" : "Kapalı"})`);
    if (st.content) summaryLines.push(st.content);
    for (const s of st.subtasks) {
      summaryLines.push(`- [${s.done ? "x" : " "}] ${s.title}`);
    }
    summaryLines.push("");
  }

  // 2. GOREVLER.md (İki yönlü parse edilebilir Markdown!)
  const tasksLines = [
    "# 📋 Yapılacak Görevler ve Alt Görevler",
    "",
    "> Bu dosya Masaüstü Planlayıcı uygulaması ve AI ajanlarıyla **çift yönlü** senkronizedir. Kutucukları (`[ ]` / `[x]`) değiştirebilir veya yeni alt görev (`- [ ] ...`) ekleyebilirsiniz.",
    "",
  ];
  for (const t of state.tasks) {
    const p = computeProgress(t);
    const meta = `id:${t.id} | cat:${t.category} | pri:${t.priority} | due:${t.dueDate || "-"} | mprog:${t.manualProgress}`;
    tasksLines.push(`## [${t.completed ? "x" : " "}] ${t.title} (%${p}) <!-- ${meta} -->`);
    if (t.description) {
      tasksLines.push(`> ${t.description.replace(/\r?\n/g, " ")}`);
    }
    for (const s of t.subtasks) {
      tasksLines.push(`- [${s.done ? "x" : " "}] ${s.title} <!-- sub:${s.id} -->`);
    }
    tasksLines.push("");
  }

  // 3. SINAV_VE_TESLIMLER.md
  const eventsLines = [
    "# 📅 Takvim, Sınav Haftası ve Yaklaşan Proje Teslimleri",
    "",
  ];
  for (const ev of [...state.events].sort((a, b) => (a.date || "").localeCompare(b.date || ""))) {
    const meta = `id:${ev.id} | type:${ev.type} | date:${ev.date} | end:${ev.endDate || "-"} | time:${ev.time || "23:59"}`;
    eventsLines.push(`## [${ev.completed ? "x" : " "}] ${ev.title} <!-- ${meta} -->`);
    eventsLines.push(`- **Tür:** ${eventTypeLabel(ev.type)}`);
    if (ev.course) eventsLines.push(`- **Ders / Alan:** ${ev.course}`);
    eventsLines.push(`- **Tarih:** ${ev.date}${ev.endDate ? ` — ${ev.endDate}` : ""} (${ev.time || "23:59"}) — **${formatRemainingLabel(ev.date)}**`);
    if (ev.notes) eventsLines.push(`- **Notlar:** ${ev.notes}`);
    eventsLines.push("");
  }

  // 4. YAPISKAN_NOTLAR.md
  const stickiesLines = [
    "# 📌 Masaüstü Yapışkan Notlar",
    "",
  ];
  for (const st of state.stickies) {
    const p = computeProgress(st);
    const meta = `id:${st.id} | color:${st.color} | pinned:${st.pinnedOnDesktop} | top:${st.alwaysOnTop}`;
    stickiesLines.push(`## ${st.title} (%${p}) <!-- ${meta} -->`);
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

/**
 * Obsidian içinden GOREVLER.md doğrudan düzenlendiğinde değişiklikleri state'e aktarır.
 */
function parseTasksMarkdownIntoState(markdownText, currentState) {
  const lines = markdownText.split(/\r?\n/);
  const existingById = new Map((currentState.tasks || []).map((t) => [t.id, t]));
  const parsedTasks = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^##\s+\[([ xX])\]\s+(.+?)(?:\s+\(%\d+\))?(?:\s*<!--\s*(.+?)\s*-->)?$/);
    if (headingMatch) {
      if (current) parsedTasks.push(normalizeTask(current));
      const completed = headingMatch[1].toLowerCase() === "x";
      const title = headingMatch[2].trim();
      const metaRaw = headingMatch[3] || "";
      const meta = {};
      for (const part of metaRaw.split("|")) {
        const idx = part.indexOf(":");
        if (idx !== -1) {
          meta[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
        }
      }
      const prev = meta.id ? existingById.get(meta.id) : null;
      current = {
        ...(prev || {}),
        id: meta.id || makeId("task"),
        title,
        completed,
        category: meta.cat || prev?.category || "Genel",
        priority: meta.pri || prev?.priority || "medium",
        dueDate: meta.due && meta.due !== "-" ? meta.due : prev?.dueDate || "",
        manualProgress: meta.mprog !== undefined ? Number(meta.mprog) : prev?.manualProgress ?? (completed ? 100 : 0),
        description: "",
        subtasks: [],
      };
      continue;
    }

    if (!current) continue;

    if (line.startsWith("> ")) {
      current.description = current.description
        ? `${current.description} ${line.slice(2).trim()}`
        : line.slice(2).trim();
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

  if (current) parsedTasks.push(normalizeTask(current));
  if (parsedTasks.length === 0 && (currentState.tasks || []).length > 0 && !markdownText.includes("## [")) {
    return null;
  }
  return parsedTasks;
}

class PlannerStore {
  constructor({ onExternalChange } = {}) {
    this.onExternalChange = onExternalChange;
    this.isWriting = false;
    this.lastWriteTs = 0;
    this.watcher = null;
    this.debounceTimer = null;
    this.ensureInitialized();
  }

  ensureInitialized() {
    fs.mkdirSync(PLANNER_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      const initial = getDefaultState();
      this.saveState(initial, "initial-seed");
    } else {
      this.state = this.readFromDisk();
      // Eksik Markdown dosyaları varsa oluştur
      if (!fs.existsSync(SUMMARY_MD) || !fs.existsSync(TASKS_MD)) {
        this.writeMarkdownMirrors(this.state);
      }
    }
  }

  readFromDisk() {
    try {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw);
      return this.normalizeFullState(parsed);
    } catch {
      return getDefaultState();
    }
  }

  normalizeFullState(raw) {
    return {
      version: 1,
      updatedAt: raw.updatedAt || new Date().toISOString(),
      updatedBy: raw.updatedBy || "app",
      tasks: Array.isArray(raw.tasks) ? raw.tasks.map(normalizeTask) : [],
      events: Array.isArray(raw.events) ? raw.events.map(normalizeEvent) : [],
      stickies: Array.isArray(raw.stickies) ? raw.stickies.map((s, i) => normalizeSticky(s, i)) : [],
    };
  }

  getState() {
    this.state = this.readFromDisk();
    return this.state;
  }

  writeMarkdownMirrors(state) {
    const { summaryMd, tasksMd, eventsMd, stickiesMd } = renderMarkdownFiles(state);
    fs.writeFileSync(SUMMARY_MD, summaryMd, "utf8");
    fs.writeFileSync(TASKS_MD, tasksMd, "utf8");
    fs.writeFileSync(EVENTS_MD, eventsMd, "utf8");
    fs.writeFileSync(STICKIES_MD, stickiesMd, "utf8");

    // Proje L0 CURRENT_STATE.md aynalaması
    const projDir = path.join(VAULT_ROOT, "10-Projects", "obsidian-planlayici");
    fs.mkdirSync(projDir, { recursive: true });
    fs.writeFileSync(path.join(projDir, "CURRENT_STATE.md"), summaryMd, "utf8");
  }

  saveState(nextState, updatedBy = "desktop-ui") {
    this.isWriting = true;
    this.lastWriteTs = Date.now();
    try {
      const normalized = this.normalizeFullState({
        ...nextState,
        updatedAt: new Date().toISOString(),
        updatedBy,
      });
      this.state = normalized;
      const tmpFile = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2), "utf8");
      fs.renameSync(tmpFile, DATA_FILE);
      this.writeMarkdownMirrors(normalized);
      return normalized;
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
        if (filename.endsWith(".tmp")) return;

        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          try {
            if (filename === "planner-data.json") {
              this.state = this.readFromDisk();
              this.writeMarkdownMirrors(this.state);
              if (this.onExternalChange) this.onExternalChange(this.state, "json-sync");
            } else if (filename === "GOREVLER.md" && fs.existsSync(TASKS_MD)) {
              const md = fs.readFileSync(TASKS_MD, "utf8");
              const current = this.readFromDisk();
              const updatedTasks = parseTasksMarkdownIntoState(md, current);
              if (updatedTasks) {
                const merged = this.saveState({ ...current, tasks: updatedTasks }, "obsidian-markdown");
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
  PlannerStore,
  makeId,
  computeProgress,
  normalizeTask,
  normalizeEvent,
  normalizeSticky,
};
