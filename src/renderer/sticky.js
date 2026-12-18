const params = new URLSearchParams(window.location.search);
const stickyId = params.get("id");

const COLORS = [
  { id: "amber", hex: "#f59e0b" },
  { id: "emerald", hex: "#10b981" },
  { id: "sky", hex: "#0ea5e9" },
  { id: "violet", hex: "#8b5cf6" },
  { id: "rose", hex: "#f43f5e" },
];

const DRIFT_TEXT = {
  completed: "✅ Tamamlandı",
  on_track: "🟢 Takvimde",
  at_risk: "🟡 Riskli",
  behind_schedule: "🔴 Takvim Gerisinde",
  overdue: "🔴 Süresi Geçti",
  unscheduled: "⚪ Tarihsiz",
};

let fullState = { tasks: [], stickies: [] };
let currentSticky = null;
let typingTimer = null;

function parseWeightedSubInput(raw) {
  const trimmed = String(raw || "").trim();
  const m = trimmed.match(/^(.+?)\s*@(\d+(?:\.\d+)?)$/);
  if (m) {
    const w = Number(m[2]);
    return { title: m[1].trim(), done: false, weight: Number.isFinite(w) && w > 0 ? w : 1 };
  }
  return { title: trimmed, done: false, weight: 1 };
}

function computeProgress(st) {
  const subs = Array.isArray(st.subtasks) ? st.subtasks : [];
  if (subs.length > 0) {
    const totalW = subs.reduce((a, s) => a + (Number(s.weight) > 0 ? Number(s.weight) : 1), 0);
    const doneW = subs.reduce((a, s) => a + (s.done ? (Number(s.weight) > 0 ? Number(s.weight) : 1) : 0), 0);
    return totalW > 0 ? Math.round((doneW / totalW) * 100) : 0;
  }
  return Math.max(0, Math.min(100, Number(st.manualProgress || 0)));
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderSticky() {
  if (!currentSticky) return;
  const colorObj = COLORS.find((c) => c.id === currentSticky.color) || COLORS[0];
  document.body.className = `theme-${colorObj.id}${currentSticky.collapsed ? " collapsed" : ""}`;
  document.getElementById("btnColor").style.background = colorObj.hex;

  const titleEl = document.getElementById("stickyTitle");
  if (document.activeElement !== titleEl) {
    titleEl.value = currentSticky.title || "";
  }

  const linkedTask = currentSticky.linkedTaskId
    ? (fullState.tasks || []).find((t) => t.id === currentSticky.linkedTaskId)
    : null;

  const hudStrip = document.getElementById("hudStrip");
  const contentEl = document.getElementById("stickyContent");
  const tickEl = document.getElementById("hudExpectedTick");

  if (linkedTask) {
    hudStrip.classList.add("visible");
    contentEl.style.display = "none";
    const d = linkedTask.drift || { status: "on_track", expectedProgress: null, daysRemaining: null };
    const remStr =
      d.daysRemaining === null
        ? ""
        : d.daysRemaining < 0
        ? ` • ${Math.abs(d.daysRemaining)}g geçti`
        : d.daysRemaining === 0
        ? " • BUGÜN!"
        : ` • ${d.daysRemaining}g kaldı`;
    const blockedStr = d.blocked ? " • 🔒 Ön Koşul Bekliyor" : "";
    document.getElementById("hudDriftText").textContent = `${DRIFT_TEXT[d.status] || "🟢 Takvimde"}${remStr}${blockedStr}`;

    const nextOpen = (currentSticky.subtasks || []).find((s) => !s.done);
    document.getElementById("hudNextStep").textContent = nextOpen
      ? `⚡ Sıradaki: ${nextOpen.title}`
      : linkedTask.completed
      ? "✅ Tüm adımlar tamamlandı"
      : `⚡ Odak: ${linkedTask.title}`;

    const cpEl = document.getElementById("hudCheckpoint");
    if (linkedTask.sessionNote) {
      cpEl.style.display = "block";
      cpEl.textContent = `💬 ${linkedTask.sessionNote}`;
    } else {
      cpEl.style.display = "none";
    }

    if (!linkedTask.completed && d.expectedProgress !== null && d.expectedProgress > 0) {
      tickEl.style.display = "block";
      tickEl.style.left = `${Math.min(99, d.expectedProgress)}%`;
      tickEl.title = `Beklenen takvim ilerlemesi: %${d.expectedProgress}`;
    } else {
      tickEl.style.display = "none";
    }
  } else {
    hudStrip.classList.remove("visible");
    contentEl.style.display = "block";
    tickEl.style.display = "none";
    if (document.activeElement !== contentEl) {
      contentEl.value = currentSticky.content || "";
    }
  }

  const pct = computeProgress(currentSticky);
  document.getElementById("pctPill").textContent = `%${pct}`;
  document.getElementById("pctFill").style.width = `${pct}%`;

  const topBtn = document.getElementById("btnTop");
  topBtn.classList.toggle("active-pin", Boolean(currentSticky.alwaysOnTop));
  document.getElementById("btnCollapse").textContent = currentSticky.collapsed ? "▸" : "▾";

  const subs = currentSticky.subtasks || [];
  const doneCount = subs.filter((s) => s.done).length;
  document.getElementById("subCounter").textContent = `${doneCount}/${subs.length}`;

  const sliderWrap = document.getElementById("manualSliderWrap");
  if (subs.length === 0) {
    sliderWrap.style.display = "flex";
    document.getElementById("manualSlider").value = pct;
  } else {
    sliderWrap.style.display = "none";
  }

  let firstOpenHighlighted = false;
  document.getElementById("subList").innerHTML = subs
    .map((s) => {
      let highlightCls = "";
      if (linkedTask && !s.done && !firstOpenHighlighted) {
        highlightCls = "next-highlight";
        firstOpenHighlighted = true;
      }
      const wLabel = s.weight && Number(s.weight) !== 1 ? ` (w:${s.weight})` : "";
      return `
      <div class="sub-row ${highlightCls}">
        <input type="checkbox" data-sub-toggle="${s.id}" ${s.done ? "checked" : ""} />
        <span class="sub-title ${s.done ? "done" : ""}">${escapeHtml(s.title)}${escapeHtml(wLabel)}</span>
        <button class="sub-remove" data-sub-del="${s.id}" title="Çıkar">✕</button>
      </div>`;
    })
    .join("");
}

async function savePatch(patch) {
  if (!currentSticky) return;
  currentSticky = { ...currentSticky, ...patch };
  renderSticky();
  await window.plannerAPI.upsertSticky(currentSticky);
}

document.addEventListener("DOMContentLoaded", async () => {
  fullState = await window.plannerAPI.getState();
  currentSticky = (fullState.stickies || []).find((s) => s.id === stickyId);
  renderSticky();

  window.plannerAPI.onStateUpdated((nextState) => {
    fullState = nextState;
    const found = (nextState.stickies || []).find((s) => s.id === stickyId);
    if (found) {
      currentSticky = found;
      renderSticky();
    }
  });

  document.getElementById("btnColor").addEventListener("click", () => {
    if (!currentSticky) return;
    const idx = COLORS.findIndex((c) => c.id === currentSticky.color);
    const next = COLORS[(idx + 1) % COLORS.length];
    savePatch({ color: next.id });
  });

  document.getElementById("btnTop").addEventListener("click", () => {
    if (!currentSticky) return;
    savePatch({ alwaysOnTop: !currentSticky.alwaysOnTop });
  });

  document.getElementById("btnCollapse").addEventListener("click", () => {
    if (!currentSticky) return;
    savePatch({ collapsed: !currentSticky.collapsed });
  });

  document.getElementById("btnNewSticky").addEventListener("click", async () => {
    await window.plannerAPI.upsertSticky({
      title: "📌 Yeni Yapışkan Not",
      content: "",
      color: "emerald",
      pinnedOnDesktop: true,
      alwaysOnTop: true,
      collapsed: false,
      subtasks: [],
    });
  });

  document.getElementById("btnMainWin").addEventListener("click", () => {
    window.plannerAPI.windowControl("show-main");
  });

  document.getElementById("btnCloseSticky").addEventListener("click", () => {
    if (currentSticky) window.plannerAPI.closeStickyWindow(currentSticky.id);
  });

  document.getElementById("stickyTitle").addEventListener("input", (e) => {
    const val = e.target.value;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => savePatch({ title: val }), 400);
  });

  document.getElementById("stickyContent").addEventListener("input", (e) => {
    const val = e.target.value;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => savePatch({ content: val }), 400);
  });

  document.getElementById("manualSlider").addEventListener("change", (e) => {
    savePatch({ manualProgress: Number(e.target.value) });
  });

  const addSub = () => {
    const inp = document.getElementById("newSubInput");
    const raw = inp.value.trim();
    if (!raw || !currentSticky) return;
    inp.value = "";
    const subs = [...(currentSticky.subtasks || []), parseWeightedSubInput(raw)];
    savePatch({ subtasks: subs });
  };

  document.getElementById("btnAddSub").addEventListener("click", addSub);
  document.getElementById("newSubInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSub();
    }
  });

  document.getElementById("subList").addEventListener("click", (e) => {
    if (!currentSticky) return;
    const toggleId = e.target.dataset.subToggle;
    const delId = e.target.dataset.subDel;
    if (toggleId) {
      const subs = (currentSticky.subtasks || []).map((s) =>
        s.id === toggleId ? { ...s, done: e.target.checked } : s
      );
      savePatch({ subtasks: subs });
    } else if (delId) {
      const subs = (currentSticky.subtasks || []).filter((s) => s.id !== delId);
      savePatch({ subtasks: subs });
    }
  });
});
