let appState = { tasks: [], events: [], stickies: [], archivedTasks: [], archivedEvents: [], scheduleHealth: {}, dependencyCycles: [], nextAction: null };
let activeTab = "tasks";
let taskFilter = "all";
let eventFilter = "all";
let searchQuery = "";

const now = new Date();
let calYear = now.getFullYear();
let calMonth = now.getMonth();
let selectedDateStr = toDateStr(now);

const DRIFT_META = {
  completed: { label: "✅ Tamamlandı", cls: "drift-completed" },
  on_track: { label: "🟢 Takvimde", cls: "drift-ok" },
  at_risk: { label: "🟡 Riskli", cls: "drift-warn" },
  behind_schedule: { label: "🔴 Takvim Gerisinde", cls: "drift-bad" },
  overdue: { label: "🔴 Süresi Geçti", cls: "drift-bad" },
  unscheduled: { label: "⚪ Tarihsiz", cls: "drift-neutral" },
};

function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const RECURRENCE_LABELS = {
  daily: "Günlük",
  weekly: "Haftalık",
  biweekly: "2 Haftada Bir",
  monthly: "Aylık",
};

function parseWeightedSubInput(raw) {
  const trimmed = String(raw || "").trim();
  const m = trimmed.match(/^(.+?)\s*@(\d+(?:\.\d+)?)$/);
  if (m) {
    const w = Number(m[2]);
    return { title: m[1].trim(), done: false, weight: Number.isFinite(w) && w > 0 ? w : 1 };
  }
  return { title: trimmed, done: false, weight: 1 };
}

function computeProgress(item) {
  const subs = Array.isArray(item.subtasks) ? item.subtasks : [];
  if (subs.length > 0) {
    const totalW = subs.reduce((a, s) => a + (Number(s.weight) > 0 ? Number(s.weight) : 1), 0);
    const doneW = subs.reduce((a, s) => a + (s.done ? (Number(s.weight) > 0 ? Number(s.weight) : 1) : 0), 0);
    return totalW > 0 ? Math.round((doneW / totalW) * 100) : 0;
  }
  if (item.completed) return 100;
  return Math.max(0, Math.min(100, Number(item.manualProgress || 0)));
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const t = new Date();
  const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  return Math.round((target - today) / 86400000);
}

function remainingInfo(dateStr) {
  const diff = daysUntil(dateStr);
  if (diff === null) return { text: "Tarihsiz", cls: "" };
  if (diff < 0) return { text: `${Math.abs(diff)} gün geçti`, cls: "countdown-urgent" };
  if (diff === 0) return { text: "BUGÜN!", cls: "countdown-urgent" };
  if (diff <= 3) return { text: `${diff} gün kaldı`, cls: "countdown-urgent" };
  if (diff <= 7) return { text: `${diff} gün kaldı`, cls: "countdown-soon" };
  return { text: `${diff} gün kaldı`, cls: "countdown-safe" };
}

function flashSyncBadge(source, customMessage = "") {
  const badge = document.getElementById("syncBadge");
  if (!badge) return;
  badge.classList.add("flash");
  const isAgent = ["obsidian-markdown", "json-sync", "mcp-agent", "agent-checkpoint"].includes(source);
  const msg =
    customMessage ||
    (isAgent ? "AI Ajan / Obsidian Güncelledi ✓" : "Obsidian & .ics Senkronlandı ✓");
  badge.innerHTML = `<span class="sync-dot"></span> ${escapeHtml(msg)}`;
  setTimeout(() => {
    badge.classList.remove("flash");
    badge.innerHTML = `<span class="sync-dot"></span> Obsidian & AI Canlı Senkron`;
  }, 2400);
}

function renderAll() {
  renderAnchorBanner();
  renderKPIs();
  renderTaskIdDatalist();
  renderTasks();
  renderEvents();
  renderCalendar();
  renderStickies();
  renderArchive();
}

function renderTaskIdDatalist() {
  const dl = document.getElementById("openTaskIdsList");
  if (!dl) return;
  dl.innerHTML = (appState.tasks || [])
    .filter((t) => !t.completed)
    .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.title)}</option>`)
    .join("");
}

function renderAnchorBanner() {
  const banner = document.getElementById("anchorBanner");
  if (!banner) return;
  const na = appState.nextAction;
  if (!na) {
    banner.innerHTML = `
      <div class="anchor-left">
        <span class="anchor-eyebrow">⚡ OTURUM ÇAPASI (SESSION ANCHOR)</span>
        <div class="anchor-title">✅ Tüm aktif proje görevleri tamamlandı!</div>
        <div class="anchor-sub">Yeni bir yol haritası veya görev ekleyerek canlı HUD takibini başlatabilirsin.</div>
      </div>`;
    return;
  }

  const dm = DRIFT_META[na.driftStatus] || DRIFT_META.on_track;
  const projBadge = na.project ? `<span class="proj-chip">[${escapeHtml(na.project)}]</span>` : "";
  const dueText = na.dueDate ? ` • ${remainingInfo(na.dueDate).text}` : "";
  const expText =
    na.expectedProgress !== null && na.expectedProgress !== undefined
      ? ` (Beklenen Takvim: %${na.expectedProgress})`
      : "";

  banner.innerHTML = `
    <div class="anchor-left">
      <div class="anchor-top-row">
        <span class="anchor-eyebrow">⚡ SIRADAKİ TEK ADIM (OTURUM ÇAPASI)</span>
        <span class="badge ${dm.cls}">${dm.label}${na.driftPercent > 0 ? ` (-%${na.driftPercent} sapma)` : ""}</span>
        ${projBadge}
        <span class="anchor-meta">%${na.progress}${escapeHtml(expText)}${escapeHtml(dueText)}</span>
      </div>
      <div class="anchor-step">→ ${escapeHtml(na.nextStep)}</div>
      <div class="anchor-sub">
        <strong>Görev:</strong> ${escapeHtml(na.taskTitle)}
        ${na.sessionNote ? ` &nbsp;|&nbsp; 💬 <strong>Son Oturum Notu:</strong> ${escapeHtml(na.sessionNote)}` : ""}
      </div>
    </div>
    <div class="anchor-actions">
      ${
        na.nextSubtaskId
          ? `<button class="btn-emerald" data-anchor-complete="${na.taskId}" data-anchor-sub="${na.nextSubtaskId}">✓ Bu Adımı Tamamla</button>`
          : ""
      }
      <button class="btn-secondary" data-anchor-hud="${na.taskId}">
        ${na.pinToHud ? "🎯 HUD Masaüstünde" : "🎯 Canlı HUD Aç"}
      </button>
    </div>
  `;
}

function renderKPIs() {
  const tasks = appState.tasks || [];
  const events = appState.events || [];
  const stickies = appState.stickies || [];
  const sh = appState.scheduleHealth || { on_track: 0, at_risk: 0, behind_schedule: 0, overdue: 0 };

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.completed).length;
  const openTasks = totalTasks - doneTasks;
  const avgPct = totalTasks > 0 ? Math.round(tasks.reduce((a, t) => a + computeProgress(t), 0) / totalTasks) : 0;

  let totalSubs = 0;
  let doneSubs = 0;
  tasks.forEach((t) => {
    (t.subtasks || []).forEach((s) => {
      totalSubs++;
      if (s.done) doneSubs++;
    });
  });

  document.getElementById("navCountTasks").textContent = openTasks;
  document.getElementById("navCountEvents").textContent = events.filter((e) => !e.completed).length;
  document.getElementById("navCountStickies").textContent = stickies.length;
  const navArch = document.getElementById("navCountArchive");
  if (navArch) navArch.textContent = (appState.archivedTasks || []).length;

  document.getElementById("overallPctText").textContent = `%${avgPct}`;
  document.getElementById("overallPctBar").style.width = `${avgPct}%`;
  document.getElementById("overallSubSummary").textContent = `${doneTasks}/${totalTasks} görev • ${doneSubs}/${totalSubs} alt görev`;

  const redCount = (sh.behind_schedule || 0) + (sh.overdue || 0);
  const warnCount = sh.at_risk || 0;
  const okCount = sh.on_track || 0;

  document.getElementById("sidebarDriftPills").innerHTML = `
    <span class="d-pill d-ok" title="Takvimde">🟢 ${okCount}</span>
    <span class="d-pill d-warn" title="Riskli">🟡 ${warnCount}</span>
    <span class="d-pill d-bad" title="Takvim Gerisinde / Gecikmiş">🔴 ${redCount}</span>
  `;

  document.getElementById("kpiAvgProgress").textContent = `%${avgPct}`;
  document.getElementById("kpiSubtasksDone").textContent = `${doneSubs}/${totalSubs} alt görev tamamlandı`;

  if (redCount > 0) {
    document.getElementById("kpiDriftValue").textContent = `🔴 ${redCount} Gecikme`;
    document.getElementById("kpiDriftMeta").textContent = `${warnCount} riskli • ${okCount} takvimde`;
  } else if (warnCount > 0) {
    document.getElementById("kpiDriftValue").textContent = `🟡 ${warnCount} Riskli`;
    document.getElementById("kpiDriftMeta").textContent = `${okCount} görev takvimde ilerliyor`;
  } else {
    document.getElementById("kpiDriftValue").textContent = `🟢 ${okCount} Takvimde`;
    document.getElementById("kpiDriftMeta").textContent = `Takvim sapması yok`;
  }

  const openDeadlines = events
    .filter((e) => !e.completed && e.type === "deadline")
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const openExams = events
    .filter((e) => !e.completed && e.type === "exam")
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  document.getElementById("kpiDeadlines").textContent = openDeadlines.length;
  document.getElementById("kpiNearestDeadline").textContent = openDeadlines[0]
    ? `${remainingInfo(openDeadlines[0].date).text} • ${openDeadlines[0].title}`
    : "Bekleyen teslim yok";

  document.getElementById("kpiExams").textContent = openExams.length;
  document.getElementById("kpiNearestExam").textContent = openExams[0]
    ? `${remainingInfo(openExams[0].date).text} • ${openExams[0].title}`
    : "Yaklaşan sınav yok";

  const nextAny = [...events]
    .filter((e) => !e.completed)
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""))[0];

  const nextBox = document.getElementById("nextDeadlineBox");
  if (nextAny) {
    const rem = remainingInfo(nextAny.date);
    nextBox.innerHTML = `<strong>${escapeHtml(nextAny.title)}</strong><br/><span style="color:#fcd34d;">${rem.text}</span> (${nextAny.date})`;
  } else {
    nextBox.textContent = "Yaklaşan sınav veya teslim bulunmuyor.";
  }
}

function renderTasks() {
  const container = document.getElementById("tasksContainer");
  let list = [...(appState.tasks || [])];

  if (taskFilter === "open") list = list.filter((t) => !t.completed);
  else if (taskFilter === "done") list = list.filter((t) => t.completed);
  else if (taskFilter === "drift") {
    list = list.filter((t) => ["overdue", "behind_schedule", "at_risk"].includes(t.drift?.status));
  } else if (taskFilter === "blocked") {
    list = list.filter((t) => Boolean(t.drift?.blocked));
  } else if (taskFilter === "hud") {
    list = list.filter((t) => Boolean(t.pinToHud));
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.project || "").toLowerCase().includes(q) ||
        (t.category || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        (t.sessionNote || "").toLowerCase().includes(q) ||
        (t.subtasks || []).some((s) => s.title.toLowerCase().includes(q))
    );
  }

  if (list.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted); padding:32px;">Bu filtrede görev bulunmuyor. Üstteki "+ Yeni Plan / Görev" butonuyla ekleyebilirsin.</div>`;
    return;
  }

  const priMap = {
    urgent: { label: "🔥 Acil", cls: "badge-urgent" },
    high: { label: "⚡ Yüksek", cls: "badge-high" },
    medium: { label: "📌 Orta", cls: "badge-medium" },
    low: { label: "🌱 Düşük", cls: "badge-low" },
  };

  container.innerHTML = list
    .map((task) => {
      const pct = computeProgress(task);
      const pri = priMap[task.priority] || priMap.medium;
      const subs = task.subtasks || [];
      const doneSubs = subs.filter((s) => s.done).length;
      const drift = task.drift || { status: "unscheduled", expectedProgress: null, driftPercent: 0 };
      const dm = DRIFT_META[drift.status] || DRIFT_META.unscheduled;

      const projBadge = task.project ? `<span class="proj-chip">[${escapeHtml(task.project)}]</span>` : "";
      const dueBadge = task.dueDate
        ? `<span class="badge">📅 ${escapeHtml(task.startDate ? `${task.startDate} → ` : "")}${escapeHtml(
            task.dueDate
          )} (${remainingInfo(task.dueDate).text})</span>`
        : "";
      const driftBadge = `<span class="badge ${dm.cls}">${dm.label}${
        drift.driftPercent > 0 ? ` (-%${drift.driftPercent})` : ""
      }</span>`;

      const tasksById = new Map((appState.tasks || []).map((t) => [t.id, t]));
      const blockedTitles = (drift.blockedBy || []).map((id) => tasksById.get(id)?.title || id);
      const blockedBadge = drift.blocked
        ? `<span class="badge badge-blocked" title="Ön koşul tamamlanana kadar sıradaki aksiyondan atlanır">🔒 Ön Koşul: ${escapeHtml(
            blockedTitles.join(", ")
          )}</span>`
        : "";
      const cycleBadge = drift.cycleDetected
        ? `<span class="badge badge-cycle">⚠️ Döngüsel Bağımlılık!</span>`
        : "";
      const recurBadge = task.recurrence
        ? `<span class="badge badge-recur">🔁 ${escapeHtml(RECURRENCE_LABELS[task.recurrence] || task.recurrence)}</span>`
        : "";
      const wikiBadge = task.wikiLink
        ? `<button type="button" class="badge badge-wikilink" data-action="open-wikilink" data-task="${task.id}" title="Obsidian içinde aç">🔗 [[${escapeHtml(
            task.wikiLink
          )}]]</button>`
        : "";

      const expectedMarker =
        !task.completed && drift.expectedProgress !== null && drift.expectedProgress > 0
          ? `<div class="expected-marker" style="left:${Math.min(99, drift.expectedProgress)}%" title="Bugün itibarıyla beklenen takvim ilerlemesi: %${drift.expectedProgress}"></div>`
          : "";

      const subtasksHtml = subs
        .map((sub) => {
          const wChip = sub.weight && Number(sub.weight) !== 1 ? `<span class="weight-chip">w:${escapeHtml(sub.weight)}</span>` : "";
          return `
          <div class="subtask-item">
            <input type="checkbox" class="chk" data-action="toggle-sub" data-task="${task.id}" data-sub="${sub.id}" ${
            sub.done ? "checked" : ""
          } />
            <span class="subtask-text ${sub.done ? "done" : ""}">${escapeHtml(sub.title)}${wChip}</span>
            <button class="sub-del-btn" data-action="del-sub" data-task="${task.id}" data-sub="${sub.id}" title="Alt görevi çıkar">✕</button>
          </div>`;
        })
        .join("");

      const historyEntries = Array.isArray(task.sessionHistory) ? task.sessionHistory : [];
      const historyDrawerHtml =
        historyEntries.length > 1
          ? `<details class="history-drawer">
               <summary>🕓 Oturum Geçmişi (${historyEntries.length} kayıt)</summary>
               <ul class="history-list">
                 ${[...historyEntries]
                   .reverse()
                   .map(
                     (h) =>
                       `<li><span class="history-ts">${escapeHtml(String(h.at || "").slice(0, 16).replace("T", " "))}</span> — ${escapeHtml(
                         h.note
                       )}</li>`
                   )
                   .join("")}
               </ul>
             </details>`
          : "";

      const manualSliderHtml =
        subs.length === 0
          ? `<div style="display:flex; align-items:center; gap:10px; margin-top:8px;">
               <span style="font-size:11.5px; color:var(--text-muted);">Manuel İlerleme:</span>
               <input type="range" min="0" max="100" step="5" value="${pct}" data-action="slider-prog" data-task="${task.id}" style="flex:1; accent-color:#8b5cf6;" />
             </div>`
          : `<div class="progress-submeta">
               <span>Alt görev ilerlemesi: ${doneSubs}/${subs.length} tamamlandı</span>
               ${
                 drift.expectedProgress !== null && !task.completed
                   ? `<span>Takvim hedefi: <strong>%${drift.expectedProgress}</strong></span>`
                   : ""
               }
             </div>`;

      return `
      <div class="task-card ${task.completed ? "done" : ""} border-${drift.status}">
        <div class="task-top">
          <div class="task-title-group">
            <input type="checkbox" class="chk" data-action="toggle-task" data-task="${task.id}" ${task.completed ? "checked" : ""} />
            <div>
              <div class="task-title">${projBadge} ${escapeHtml(task.title)}</div>
              ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ""}
              <div class="badges-row">
                ${driftBadge}
                <span class="badge ${pri.cls}">${pri.label}</span>
                <span class="badge">🏷️ ${escapeHtml(task.category || "Genel")}</span>
                ${dueBadge}
                ${recurBadge}
                ${blockedBadge}
                ${cycleBadge}
                ${wikiBadge}
                <span class="badge" style="opacity:0.65;" title="Görev ID (dependsOn için kullanabilirsiniz)">#${escapeHtml(task.id)}</span>
              </div>
            </div>
          </div>
          <div class="task-actions">
            <button class="icon-btn ${task.pinToHud ? "hud-active-btn" : ""}" data-action="toggle-hud" data-task="${task.id}" title="Bu görevi Canlı Masaüstü HUD penceresine bağla / ayır">
              ${task.pinToHud ? "🎯 Canlı HUD Aktif" : "🎯 HUD'a Bağla"}
            </button>
            <button class="icon-btn" data-action="edit-task" data-task="${task.id}" title="Düzenle">✎</button>
            <button class="icon-btn icon-btn-danger" data-action="del-task" data-task="${task.id}" title="Sil">🗑</button>
          </div>
        </div>

        <div class="session-note-row">
          <span class="session-icon">💬</span>
          <input type="text" class="session-inline-input" data-session-input="${task.id}" value="${escapeHtml(
            task.sessionNote || ""
          )}" placeholder="Oturum çapası / Nerede kaldık notu ekle (AI ajanlar yeni oturumda burayı okur)..." />
        </div>
        ${historyDrawerHtml}

        <div class="progress-row">
          <div class="progress-track">
            <div class="progress-fill fill-${drift.status}" style="width: ${pct}%"></div>
            ${expectedMarker}
          </div>
          <div class="progress-pct">%${pct}</div>
        </div>
        ${manualSliderHtml}

        <div class="subtasks-box">
          ${subtasksHtml}
          <div class="subtask-add-row">
            <input type="text" placeholder="+ Yeni alt görev ekle (efor için @ağırlık, örn: Model eğitimi@4) ve Enter'a bas..." data-sub-input="${task.id}" />
            <button class="btn-secondary" data-action="add-sub" data-task="${task.id}">+ Ekle</button>
          </div>
        </div>
      </div>`;
    })
    .join("");
}

function renderEvents() {
  const container = document.getElementById("eventsContainer");
  let list = [...(appState.events || [])].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  if (eventFilter !== "all") list = list.filter((e) => e.type === eventFilter);

  if (list.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted); padding:32px;">Kayıtlı sınav veya proje teslimi yok.</div>`;
    return;
  }

  const typeBadge = {
    deadline: "🚀 Proje / Ödev Teslimi",
    exam: "🎓 Sınav / Sınav Haftası",
    event: "📅 Takvim Etkinliği",
  };

  container.innerHTML = list
    .map((ev) => {
      const rem = remainingInfo(ev.date);
      const dateLabel = ev.endDate ? `${ev.date} → ${ev.endDate}` : `${ev.date} • ${ev.time || "23:59"}`;
      return `
      <div class="event-card type-${ev.type}" style="${ev.completed ? "opacity:0.65;" : ""}">
        <div style="display:flex; align-items:flex-start; gap:12px; flex:1;">
          <input type="checkbox" class="chk" data-action="toggle-event" data-id="${ev.id}" ${ev.completed ? "checked" : ""} />
          <div>
            <div style="font-size:15.5px; font-weight:700; ${ev.completed ? "text-decoration:line-through;" : ""}">${escapeHtml(
        ev.title
      )}</div>
            <div class="badges-row">
              <span class="badge">${typeBadge[ev.type] || ev.type}</span>
              ${ev.course ? `<span class="badge">📚 ${escapeHtml(ev.course)}</span>` : ""}
              <span class="badge">🗓️ ${escapeHtml(dateLabel)}</span>
              ${ev.recurrence ? `<span class="badge badge-recur">🔁 ${escapeHtml(RECURRENCE_LABELS[ev.recurrence] || ev.recurrence)}</span>` : ""}
            </div>
            ${ev.notes ? `<div class="task-desc" style="margin-top:6px;">${escapeHtml(ev.notes)}</div>` : ""}
          </div>
        </div>

        <div class="countdown-box ${ev.completed ? "countdown-safe" : rem.cls}">
          <div class="countdown-days">${ev.completed ? "✅ Tamam" : rem.text}</div>
        </div>

        <div class="task-actions">
          <button class="icon-btn" data-action="edit-event" data-id="${ev.id}" title="Düzenle">✎</button>
          <button class="icon-btn icon-btn-danger" data-action="del-event" data-id="${ev.id}" title="Sil">🗑</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderCalendar() {
  const monthNames = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ];
  document.getElementById("calMonthTitle").textContent = `${monthNames[calMonth]} ${calYear}`;

  const firstDay = new Date(calYear, calMonth, 1);
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const startDate = new Date(calYear, calMonth, 1 - startOffset);
  const todayStr = toDateStr(new Date());
  const cells = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    const dStr = toDateStr(d);
    const isCurrentMonth = d.getMonth() === calMonth;
    const dayItems = getItemsForDate(dStr);

    const chips = dayItems
      .slice(0, 3)
      .map((it) => `<div class="cal-chip ${it.chipClass}">${escapeHtml(it.label)}</div>`)
      .join("");
    const more = dayItems.length > 3 ? `<div style="font-size:10px; color:var(--text-muted);">+${dayItems.length - 3} daha</div>` : "";

    cells.push(`
      <div class="cal-cell ${isCurrentMonth ? "" : "other-month"} ${dStr === todayStr ? "today" : ""} ${
      dStr === selectedDateStr ? "selected" : ""
    }" data-caldate="${dStr}">
        <div class="cal-day-num">${d.getDate()}</div>
        ${chips}
        ${more}
      </div>
    `);
  }

  document.getElementById("calendarGrid").innerHTML = cells.join("");
  renderSelectedDayPanel();
}

function getItemsForDate(dStr) {
  const items = [];
  for (const ev of appState.events || []) {
    const inRange = ev.endDate ? dStr >= ev.date && dStr <= ev.endDate : ev.date === dStr;
    if (inRange) {
      items.push({
        kind: ev.type,
        label: `${ev.type === "exam" ? "🎓" : "🚀"} ${ev.title}`,
        sub: `${ev.course || ""} ${ev.time || ""}`.trim(),
        chipClass: ev.type === "exam" ? "chip-exam" : "chip-deadline",
      });
    }
  }
  for (const t of appState.tasks || []) {
    if (t.dueDate === dStr) {
      items.push({
        kind: "task",
        label: `🎯 ${t.title} (%${computeProgress(t)})`,
        sub: `${t.project ? `[${t.project}] ` : ""}${t.category || "Görev"}`,
        chipClass: "chip-task",
      });
    }
  }
  return items;
}

function renderSelectedDayPanel() {
  document.getElementById("selectedDayTitle").textContent = `📅 ${selectedDateStr}`;
  const items = getItemsForDate(selectedDateStr);
  const box = document.getElementById("selectedDayItems");
  if (items.length === 0) {
    box.innerHTML = `<div style="color:var(--text-muted); font-size:12.5px;">Bu tarihte kayıtlı sınav, proje teslimi veya görev bulunmuyor.</div>`;
  } else {
    box.innerHTML = items
      .map(
        (it) => `
        <div class="day-item">
          <div style="font-weight:700;">${escapeHtml(it.label)}</div>
          ${it.sub ? `<div style="color:var(--text-muted); font-size:11.5px; margin-top:3px;">${escapeHtml(it.sub)}</div>` : ""}
        </div>`
      )
      .join("");
  }
}

function renderArchive() {
  const container = document.getElementById("archiveContainer");
  if (!container) return;
  const archived = appState.archivedTasks || [];
  if (archived.length === 0) {
    container.innerHTML = `<div class="card" style="text-align:center; color:var(--text-muted); padding:32px;">Henüz arşivlenmiş görev yok. Tamamlanan görevleri "🗄️ Arşivle" butonuyla buraya taşıyabilirsin.</div>`;
    return;
  }

  container.innerHTML = archived
    .map((t) => {
      const archDate = String(t.archivedAt || t.completedAt || t.updatedAt || "").slice(0, 10);
      const projChip = t.project ? `<span class="proj-chip">[${escapeHtml(t.project)}]</span> ` : "";
      const historyHtml =
        Array.isArray(t.sessionHistory) && t.sessionHistory.length > 0
          ? `<ul class="history-list" style="margin-top:8px;">
               ${t.sessionHistory
                 .map(
                   (h) =>
                     `<li><span class="history-ts">${escapeHtml(String(h.at || "").slice(0, 16).replace("T", " "))}</span> — ${escapeHtml(
                       h.note
                     )}</li>`
                 )
                 .join("")}
             </ul>`
          : "";
      const subsHtml = (t.subtasks || [])
        .map((s) => `<div style="font-size:12px; color:#94a3b8; margin-top:3px;">✓ ${escapeHtml(s.title)}</div>`)
        .join("");

      return `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div style="font-weight:700; font-size:15px;">✅ ${projChip}${escapeHtml(t.title)}</div>
          <span class="badge">🗄️ Arşivlendi: ${escapeHtml(archDate)}</span>
        </div>
        ${t.description ? `<div class="task-desc">${escapeHtml(t.description)}</div>` : ""}
        ${subsHtml ? `<div style="margin-top:8px;">${subsHtml}</div>` : ""}
        ${historyHtml}
      </div>`;
    })
    .join("");
}

function renderStickies() {
  const grid = document.getElementById("stickiesGrid");
  const stickies = appState.stickies || [];
  if (stickies.length === 0) {
    grid.innerHTML = `<div class="card" style="color:var(--text-muted);">Henüz açık HUD veya yapışkan not yok. Görev kartlarındaki "🎯 HUD'a Bağla" butonuyla canlı proje HUD'u açabilirsin.</div>`;
    return;
  }

  const colors = [
    { id: "amber", hex: "#f59e0b" },
    { id: "emerald", hex: "#10b981" },
    { id: "sky", hex: "#0ea5e9" },
    { id: "violet", hex: "#8b5cf6" },
    { id: "rose", hex: "#f43f5e" },
  ];

  grid.innerHTML = stickies
    .map((st) => {
      const pct = computeProgress(st);
      const subs = st.subtasks || [];
      const isHud = Boolean(st.linkedTaskId);
      const dots = colors
        .map(
          (c) =>
            `<span class="color-dot ${st.color === c.id ? "active" : ""}" style="background:${c.hex}" data-action="sticky-color" data-id="${st.id}" data-color="${c.id}"></span>`
        )
        .join("");

      const subsHtml = subs
        .map(
          (s) => `
          <div class="subtask-item">
            <input type="checkbox" class="chk" data-action="sticky-sub-toggle" data-id="${st.id}" data-sub="${s.id}" ${
            s.done ? "checked" : ""
          } />
            <span class="subtask-text ${s.done ? "done" : ""}">${escapeHtml(s.title)}</span>
            <button class="sub-del-btn" data-action="sticky-sub-del" data-id="${st.id}" data-sub="${s.id}">✕</button>
          </div>`
        )
        .join("");

      return `
      <div class="sticky-manage-card theme-${st.color || "amber"}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <input type="text" value="${escapeHtml(st.title)}" data-sticky-title="${st.id}" style="font-weight:700; flex:1;" />
          ${isHud ? `<span class="hud-live-tag">CANLI HUD</span>` : ""}
          <button class="icon-btn icon-btn-danger" data-action="sticky-delete" data-id="${st.id}" title="Notu / HUD Bağlantısını Sil">🗑</button>
        </div>

        <textarea rows="2" placeholder="Yapışkan not / HUD özeti..." data-sticky-content="${st.id}">${escapeHtml(st.content)}</textarea>

        <div class="progress-row" style="margin-top:4px;">
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div class="progress-pct">%${pct}</div>
        </div>

        <div>
          ${subsHtml}
          <div class="subtask-add-row">
            <input type="text" placeholder="+ Alt görev ekle..." data-sticky-sub-input="${st.id}" />
            <button class="btn-secondary" data-action="sticky-sub-add" data-id="${st.id}">+</button>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1);">
          <div class="color-dots">${dots}</div>
          <div style="display:flex; gap:6px;">
            ${
              st.pinnedOnDesktop
                ? `<button class="btn-secondary" data-action="sticky-unpin" data-id="${st.id}">Masaüstünden Gizle</button>`
                : `<button class="btn-primary" data-action="sticky-pin" data-id="${st.id}">📌 Masaüstünde Aç</button>`
            }
          </div>
        </div>
      </div>`;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", async () => {
  appState = await window.plannerAPI.getState();
  renderAll();

  window.plannerAPI.onStateUpdated((nextState, source) => {
    appState = nextState;
    flashSyncBadge(source);
    renderAll();
  });

  document.querySelectorAll("[data-win]").forEach((btn) => {
    btn.addEventListener("click", () => window.plannerAPI.windowControl(btn.dataset.win));
  });
  document.getElementById("btnQuitAll").addEventListener("click", () => window.plannerAPI.windowControl("quit-all"));
  document.getElementById("btnOpenObsidian").addEventListener("click", () => window.plannerAPI.openObsidianFolder());
  document.getElementById("btnOpenIcs").addEventListener("click", () => window.plannerAPI.openCalendarIcs());
  document.getElementById("btnExportIcsTab").addEventListener("click", () => window.plannerAPI.openCalendarIcs());

  document.getElementById("btnSyncDaily").addEventListener("click", async () => {
    const { result, state } = await window.plannerAPI.syncDailyNote({ openAfterSync: true });
    appState = state;
    renderAll();
    flashSyncBadge("ui-daily-sync", `Günlük Nota Aktarıldı (${result.focusItemsCount} adım) ✓`);
  });

  document.getElementById("btnRebalance").addEventListener("click", async () => {
    const { result, state } = await window.plannerAPI.rebalanceSchedule({ skipWeekends: true, maxPerDay: 2, bufferDays: 2 });
    appState = state;
    renderAll();
    flashSyncBadge("ui-rebalance", `${result.adjustedCount} görev iş günlerine dengelendi ✓`);
  });

  const runArchiveAction = async () => {
    const { result, state } = await window.plannerAPI.archiveCompleted({ olderThanDays: 0, rollRecurring: true });
    appState = state;
    renderAll();
    flashSyncBadge(
      "ui-archive",
      `${result.archivedTasksCount} görev arşivlendi${result.rolledRecurringTasksCount ? ` (${result.rolledRecurringTasksCount} rutin yenilendi)` : ""} ✓`
    );
  };
  document.getElementById("btnArchiveCompleted").addEventListener("click", runArchiveAction);
  document.getElementById("btnArchiveFromTab").addEventListener("click", runArchiveAction);

  // Oturum Çapası Kokpit Butonları
  document.getElementById("anchorBanner").addEventListener("click", async (e) => {
    const completeBtn = e.target.closest("[data-anchor-complete]");
    if (completeBtn) {
      const task = appState.tasks.find((t) => t.id === completeBtn.dataset.anchorComplete);
      if (task) {
        const subId = completeBtn.dataset.anchorSub;
        const updatedSubs = (task.subtasks || []).map((s) => (s.id === subId ? { ...s, done: true } : s));
        await window.plannerAPI.upsertTask({ ...task, subtasks: updatedSubs });
      }
      return;
    }
    const hudBtn = e.target.closest("[data-anchor-hud]");
    if (hudBtn) {
      const task = appState.tasks.find((t) => t.id === hudBtn.dataset.anchorHud);
      if (task) {
        await window.plannerAPI.upsertTask({ ...task, pinToHud: true });
      }
    }
  });

  // Sekme Geçişi
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${activeTab}`));
    });
  });

  const createNewSticky = async () => {
    await window.plannerAPI.upsertSticky({
      title: "📌 Yeni Masaüstü Notu",
      content: "",
      color: "amber",
      pinnedOnDesktop: true,
      alwaysOnTop: true,
      collapsed: false,
      subtasks: [],
    });
  };
  document.getElementById("btnNewStickyQuick").addEventListener("click", createNewSticky);
  document.getElementById("btnCreateSticky").addEventListener("click", createNewSticky);

  // Görev Formu
  const taskForm = document.getElementById("taskForm");
  document.getElementById("btnToggleTaskForm").addEventListener("click", () => {
    document.getElementById("taskEditId").value = "";
    taskForm.reset();
    document.getElementById("taskStartDate").value = toDateStr(new Date());
    taskForm.classList.toggle("hidden");
  });
  document.getElementById("btnCancelTaskForm").addEventListener("click", () => taskForm.classList.add("hidden"));

  taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const editId = document.getElementById("taskEditId").value;
    const existing = editId ? appState.tasks.find((t) => t.id === editId) : null;
    const rawDeps = document.getElementById("taskDependsOn").value.trim();
    const dependsOn = rawDeps
      ? rawDeps
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    await window.plannerAPI.upsertTask({
      ...(existing || {}),
      id: editId || undefined,
      title: document.getElementById("taskTitle").value.trim(),
      project: document.getElementById("taskProject").value.trim(),
      category: document.getElementById("taskCategory").value.trim() || "Genel",
      priority: document.getElementById("taskPriority").value,
      startDate: document.getElementById("taskStartDate").value || toDateStr(new Date()),
      dueDate: document.getElementById("taskDueDate").value,
      recurrence: document.getElementById("taskRecurrence").value,
      dependsOn,
      wikiLink: document.getElementById("taskWikiLink").value.trim(),
      pinToHud: document.getElementById("taskPinToHud").checked,
      description: document.getElementById("taskDescription").value.trim(),
      sessionNote: document.getElementById("taskSessionNote").value.trim(),
    });
    taskForm.reset();
    taskForm.classList.add("hidden");
  });

  // Görev Filtre & Arama
  document.querySelectorAll("[data-filter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      taskFilter = pill.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((p) => p.classList.toggle("active", p === pill));
      renderTasks();
    });
  });
  document.getElementById("taskSearch").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderTasks();
  });

  // Görev Kartı Delegasyonu
  const tasksContainer = document.getElementById("tasksContainer");
  tasksContainer.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const taskId = el.dataset.task;
    const task = appState.tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (action === "toggle-task") {
      const checked = el.checked;
      const updatedSubs = (task.subtasks || []).map((s) => ({ ...s, done: checked }));
      await window.plannerAPI.upsertTask({
        ...task,
        completed: checked,
        manualProgress: checked ? 100 : 0,
        subtasks: updatedSubs,
      });
    } else if (action === "toggle-sub") {
      const subId = el.dataset.sub;
      const updatedSubs = (task.subtasks || []).map((s) => (s.id === subId ? { ...s, done: el.checked } : s));
      await window.plannerAPI.upsertTask({ ...task, subtasks: updatedSubs });
    } else if (action === "del-sub") {
      const subId = el.dataset.sub;
      const updatedSubs = (task.subtasks || []).filter((s) => s.id !== subId);
      await window.plannerAPI.upsertTask({ ...task, subtasks: updatedSubs });
    } else if (action === "add-sub") {
      const inp = tasksContainer.querySelector(`[data-sub-input="${taskId}"]`);
      if (inp && inp.value.trim()) {
        const updatedSubs = [...(task.subtasks || []), parseWeightedSubInput(inp.value)];
        inp.value = "";
        await window.plannerAPI.upsertTask({ ...task, subtasks: updatedSubs });
      }
    } else if (action === "open-wikilink") {
      if (task.wikiLink) {
        await window.plannerAPI.openObsidianNote(task.wikiLink);
      }
    } else if (action === "del-task") {
      await window.plannerAPI.deleteTask(taskId);
    } else if (action === "edit-task") {
      document.getElementById("taskEditId").value = task.id;
      document.getElementById("taskTitle").value = task.title;
      document.getElementById("taskProject").value = task.project || "";
      document.getElementById("taskCategory").value = task.category || "";
      document.getElementById("taskPriority").value = task.priority || "medium";
      document.getElementById("taskStartDate").value = task.startDate || "";
      document.getElementById("taskDueDate").value = task.dueDate || "";
      document.getElementById("taskRecurrence").value = task.recurrence || "";
      document.getElementById("taskDependsOn").value = (task.dependsOn || []).join(", ");
      document.getElementById("taskWikiLink").value = task.wikiLink || "";
      document.getElementById("taskPinToHud").checked = Boolean(task.pinToHud);
      document.getElementById("taskDescription").value = task.description || "";
      document.getElementById("taskSessionNote").value = task.sessionNote || "";
      taskForm.classList.remove("hidden");
      taskForm.scrollIntoView({ behavior: "smooth" });
    } else if (action === "toggle-hud") {
      const nextHud = !task.pinToHud;
      if (!nextHud) {
        const linked = (appState.stickies || []).find((s) => s.linkedTaskId === task.id);
        if (linked) await window.plannerAPI.closeStickyWindow(linked.id);
      }
      await window.plannerAPI.upsertTask({ ...task, pinToHud: nextHud });
    }
  });

  tasksContainer.addEventListener("change", async (e) => {
    const el = e.target;
    if (el.dataset.action === "slider-prog") {
      const task = appState.tasks.find((t) => t.id === el.dataset.task);
      if (task) {
        const val = Number(el.value);
        await window.plannerAPI.upsertTask({ ...task, manualProgress: val, completed: val === 100 });
      }
    } else if (el.dataset.sessionInput) {
      const task = appState.tasks.find((t) => t.id === el.dataset.sessionInput);
      if (task) {
        await window.plannerAPI.upsertTask({ ...task, sessionNote: el.value.trim() });
      }
    }
  });

  tasksContainer.addEventListener("keydown", async (e) => {
    if (e.key === "Enter" && e.target.dataset.subInput) {
      e.preventDefault();
      const taskId = e.target.dataset.subInput;
      const task = appState.tasks.find((t) => t.id === taskId);
      if (task && e.target.value.trim()) {
        const updatedSubs = [...(task.subtasks || []), parseWeightedSubInput(e.target.value)];
        e.target.value = "";
        await window.plannerAPI.upsertTask({ ...task, subtasks: updatedSubs });
      }
    } else if (e.key === "Enter" && e.target.dataset.sessionInput) {
      e.target.blur();
    }
  });

  // Sınav & Teslim Formu
  const eventForm = document.getElementById("eventForm");
  document.getElementById("btnToggleEventForm").addEventListener("click", () => {
    document.getElementById("eventEditId").value = "";
    eventForm.reset();
    eventForm.classList.toggle("hidden");
  });
  document.getElementById("btnCancelEventForm").addEventListener("click", () => eventForm.classList.add("hidden"));

  eventForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const editId = document.getElementById("eventEditId").value;
    const existing = editId ? appState.events.find((x) => x.id === editId) : null;
    await window.plannerAPI.upsertEvent({
      ...(existing || {}),
      id: editId || undefined,
      title: document.getElementById("eventTitle").value.trim(),
      type: document.getElementById("eventType").value,
      course: document.getElementById("eventCourse").value.trim(),
      date: document.getElementById("eventDate").value,
      endDate: document.getElementById("eventEndDate").value,
      time: document.getElementById("eventTime").value || "23:59",
      recurrence: document.getElementById("eventRecurrence").value,
      notes: document.getElementById("eventNotes").value.trim(),
    });
    eventForm.reset();
    eventForm.classList.add("hidden");
  });

  document.querySelectorAll("[data-efilter]").forEach((pill) => {
    pill.addEventListener("click", () => {
      eventFilter = pill.dataset.efilter;
      document.querySelectorAll("[data-efilter]").forEach((p) => p.classList.toggle("active", p === pill));
      renderEvents();
    });
  });

  document.getElementById("eventsContainer").addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;
    const ev = appState.events.find((x) => x.id === id);
    if (!ev) return;

    if (action === "toggle-event") {
      await window.plannerAPI.upsertEvent({ ...ev, completed: el.checked });
    } else if (action === "del-event") {
      await window.plannerAPI.deleteEvent(id);
    } else if (action === "edit-event") {
      document.getElementById("eventEditId").value = ev.id;
      document.getElementById("eventTitle").value = ev.title;
      document.getElementById("eventType").value = ev.type;
      document.getElementById("eventCourse").value = ev.course || "";
      document.getElementById("eventDate").value = ev.date || "";
      document.getElementById("eventEndDate").value = ev.endDate || "";
      document.getElementById("eventTime").value = ev.time || "23:59";
      document.getElementById("eventRecurrence").value = ev.recurrence || "";
      document.getElementById("eventNotes").value = ev.notes || "";
      eventForm.classList.remove("hidden");
    }
  });

  // Takvim
  document.getElementById("calPrev").addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById("calNext").addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });
  document.getElementById("calToday").addEventListener("click", () => {
    const t = new Date();
    calYear = t.getFullYear();
    calMonth = t.getMonth();
    selectedDateStr = toDateStr(t);
    renderCalendar();
  });
  document.getElementById("calendarGrid").addEventListener("click", (e) => {
    const cell = e.target.closest("[data-caldate]");
    if (cell) {
      selectedDateStr = cell.dataset.caldate;
      renderCalendar();
    }
  });
  document.getElementById("btnAddEventOnDay").addEventListener("click", () => {
    document.querySelector('[data-tab="deadlines"]').click();
    eventForm.classList.remove("hidden");
    document.getElementById("eventDate").value = selectedDateStr;
    document.getElementById("eventTitle").focus();
  });

  // HUD & Yapışkan Notlar Sekmesi
  const stickiesGrid = document.getElementById("stickiesGrid");
  stickiesGrid.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const id = el.dataset.id;
    const st = appState.stickies.find((s) => s.id === id);
    if (!st) return;

    if (action === "sticky-pin") await window.plannerAPI.openStickyWindow(id);
    else if (action === "sticky-unpin") await window.plannerAPI.closeStickyWindow(id);
    else if (action === "sticky-delete") await window.plannerAPI.deleteSticky(id);
    else if (action === "sticky-color") await window.plannerAPI.upsertSticky({ ...st, color: el.dataset.color });
    else if (action === "sticky-sub-toggle") {
      const subs = (st.subtasks || []).map((s) => (s.id === el.dataset.sub ? { ...s, done: el.checked } : s));
      await window.plannerAPI.upsertSticky({ ...st, subtasks: subs });
    } else if (action === "sticky-sub-del") {
      const subs = (st.subtasks || []).filter((s) => s.id !== el.dataset.sub);
      await window.plannerAPI.upsertSticky({ ...st, subtasks: subs });
    } else if (action === "sticky-sub-add") {
      const inp = stickiesGrid.querySelector(`[data-sticky-sub-input="${id}"]`);
      if (inp && inp.value.trim()) {
        const subs = [...(st.subtasks || []), parseWeightedSubInput(inp.value)];
        inp.value = "";
        await window.plannerAPI.upsertSticky({ ...st, subtasks: subs });
      }
    }
  });

  stickiesGrid.addEventListener("change", async (e) => {
    if (e.target.dataset.stickyTitle) {
      const st = appState.stickies.find((s) => s.id === e.target.dataset.stickyTitle);
      if (st) await window.plannerAPI.upsertSticky({ ...st, title: e.target.value });
    } else if (e.target.dataset.stickyContent) {
      const st = appState.stickies.find((s) => s.id === e.target.dataset.stickyContent);
      if (st) await window.plannerAPI.upsertSticky({ ...st, content: e.target.value });
    }
  });

  stickiesGrid.addEventListener("keydown", async (e) => {
    if (e.key === "Enter" && e.target.dataset.stickySubInput) {
      e.preventDefault();
      const id = e.target.dataset.stickySubInput;
      const st = appState.stickies.find((s) => s.id === id);
      if (st && e.target.value.trim()) {
        const subs = [...(st.subtasks || []), parseWeightedSubInput(e.target.value)];
        e.target.value = "";
        await window.plannerAPI.upsertSticky({ ...st, subtasks: subs });
      }
    }
  });
});
