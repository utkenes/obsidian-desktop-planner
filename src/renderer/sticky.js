const params = new URLSearchParams(window.location.search);
const stickyId = params.get("id");

const COLORS = [
  { id: "amber", hex: "#f59e0b" },
  { id: "emerald", hex: "#10b981" },
  { id: "sky", hex: "#0ea5e9" },
  { id: "violet", hex: "#8b5cf6" },
  { id: "rose", hex: "#f43f5e" },
];

let currentSticky = null;
let typingTimer = null;

function computeProgress(st) {
  const subs = Array.isArray(st.subtasks) ? st.subtasks : [];
  if (subs.length > 0) {
    const done = subs.filter((s) => s.done).length;
    return Math.round((done / subs.length) * 100);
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

  const contentEl = document.getElementById("stickyContent");
  if (document.activeElement !== contentEl) {
    contentEl.value = currentSticky.content || "";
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

  document.getElementById("subList").innerHTML = subs
    .map(
      (s) => `
      <div class="sub-row">
        <input type="checkbox" data-sub-toggle="${s.id}" ${s.done ? "checked" : ""} />
        <span class="sub-title ${s.done ? "done" : ""}">${escapeHtml(s.title)}</span>
        <button class="sub-remove" data-sub-del="${s.id}" title="Çıkar">✕</button>
      </div>`
    )
    .join("");
}

async function savePatch(patch) {
  if (!currentSticky) return;
  currentSticky = { ...currentSticky, ...patch };
  renderSticky();
  await window.plannerAPI.upsertSticky(currentSticky);
}

document.addEventListener("DOMContentLoaded", async () => {
  const state = await window.plannerAPI.getState();
  currentSticky = (state.stickies || []).find((s) => s.id === stickyId);
  renderSticky();

  window.plannerAPI.onStateUpdated((nextState) => {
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
    const title = inp.value.trim();
    if (!title || !currentSticky) return;
    inp.value = "";
    const subs = [...(currentSticky.subtasks || []), { title, done: false }];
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
