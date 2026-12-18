# 💎 Obsidian Desktop Planner v2.2 — Live AI Agent Cockpit & Physical HUD (`MCP-Enabled`)

Stop losing AI agent roadmaps in the **"Chat Graveyard"**.  
**Obsidian Desktop Planner v2.0** is an Electron desktop cockpit & floating HUD widget engine that anchors your multi-session AI coding plans (**Claude Code, Cursor, Gemini CLI, Antigravity, Codex**) into **two-way Obsidian Markdown (`00-Planner/`)**, **mathematical Schedule Drift tracking**, **`.ics` mobile/desktop calendar feeds**, and **live color-shifting Windows Desktop HUD widgets**.

100% schema-compatible with the official **[Obsidian Agent Planner](https://agensi.io/skills/obsidian-agent-planner-two-way-sync-drift-guard)** skill.

---

## 🚀 What's New in v2.0 (Live Agent Cockpit Sprint)

- **⚡ Session Anchor (`Next Single Action` & `sessionNote` Checkpoints)**
  - Every task carries a `project` slug and a persistent `sessionNote` (*"Where we left off & what comes next"*).
  - Starting a new AI console/IDE session? `planner_get_overview` immediately tells your agent the exact task, schedule drift status, and single next action.
- **🛡️ Mathematical Schedule Drift Guard (`startDate → dueDate`)**
  - Compares elapsed calendar window (`expectedProgress %`) against actual subtask completion (`progress %`).
  - Classifies every plan in real time (`🟢 On Track`, `🟡 At Risk`, `🔴 Behind Schedule`, `🔴 Overdue`) and draws an expected-timeline tick directly on the progress bar.
- **🎯 Live Bi-Directional Desktop HUD Widgets (`pinToHud`)**
  - Link any roadmap task to a floating Windows Desktop HUD widget.
  - As your AI agent codes or runs `planner_session_checkpoint` (or via Git hook CLI), the floating HUD bar physically fills up (`%30 → %55`) and **automatically shifts color** (`emerald` → `amber` → `rose`) based on schedule drift!
  - Checking off a step on the floating HUD syncs straight back to the parent task and Obsidian Markdown.
- **📅 Real-World Phone & PC Calendar Bridge (`PLANNER_CALENDAR.ics`)**
  - Automatically generates an RFC 5545 `.ics` feed inside `00-Planner/PLANNER_CALENDAR.ics` with 12h/24h `VALARM` reminders for Apple, Google, and Outlook calendars.
- **🌍 Bilingual (`TR` / `EN`) Zero-Dependency Sync Engine**
  - SHA-256 hash-guarded two-way sync across `GOREVLER.md` / `TASKS.md`, `SINAV_VE_TESLIMLER.md` / `DEADLINES.md`, and `YAPISKAN_NOTLAR.md` / `STICKY_NOTES.md`.

---

## 🤖 Built-in MCP Server & Console / Git-Hook CLI (`mcp/obsidian-planner-mcp.mjs`)

### MCP Tools Exposed (`v2.2.0`)
- `planner_get_overview` — Returns `scheduleHealth` (including `blocked`), `dependencyCycles`, DAG-aware `nextAction` (session anchor), `calendarIcsPath`, tasks (with `drift`, `dependsOn`, `wikiLink`, `sessionHistory`), deadlines, and HUD stickies.
- `planner_session_checkpoint` — **One-call agent/commit trigger**: completes a subtask (by name or `completeNextStep: true`), appends `sessionNote` to `sessionHistory`, updates the live Desktop HUD bar, and returns the next unblocked step.
- `planner_rebalance_schedule` — **Topological & Workday-aware auto-rescheduler**: shifts `overdue` / `behind_schedule` tasks forward within daily slot capacity (`maxPerDay`), supports `skipWeekends: true`, and cascades dependent (`dependsOn`) task windows.
- `planner_sync_daily_note` — **Two-way Obsidian Daily Note bridge**: injects/refreshes a non-destructive fenced Daily Focus block inside today's Daily Note (`Daily Notes/` or `00-Daily/`) and reconciles `[x]` checkboxes checked inside the Daily Note back into the master plan.
- `planner_archive_completed` — Moves completed tasks/events into `ARSIV.md` / `ARCHIVE.md` with full `sessionHistory` logs and rolls recurring (`daily`/`weekly`/`biweekly`/`monthly`, RFC 5545 `RRULE`) items to their next cycle.
- `planner_upsert_task` — Supports `project`, `startDate`, `dueDate`, `recurrence`, `dependsOn`, `wikiLink` (`[[Wikilink]]`), `sessionNote`, `pinToHud`, and weighted (`weight`) `%0–%100` `subtasks`.
- `planner_manage_subtask` (`add` | `set_done` | `update` | `remove`) / `planner_upsert_event` / `planner_upsert_sticky` / `planner_export_calendar` / `planner_delete_item`.

### Console & Git Post-Commit CLI Trigger
Update your physical Desktop HUD directly from any terminal or `.git/hooks/post-commit`:

```bash
# Check schedule health & next single action
node mcp/obsidian-planner-mcp.mjs status

# Advance the active project's next step & update Desktop HUD live
node mcp/obsidian-planner-mcp.mjs checkpoint --project core-workspace --complete-next --pin-hud --note "Completed API validation layer"
```

---

## 🛠️ Installation & Run

```bash
git clone https://github.com/utkenes/obsidian-desktop-planner.git
cd obsidian-desktop-planner
npm install
npm start
```

### MCP Configuration (`mcp_config.json` / `settings.json`)

```json
{
  "mcpServers": {
    "obsidian-planner": {
      "command": "node",
      "args": ["D:/obsidian-planlayici/mcp/obsidian-planner-mcp.mjs"],
      "env": {
        "OBSIDIAN_VAULT_PATH": "D:/ai-studio/memory/vault"
      }
    }
  }
}
```

---

## 📄 License

Distributed under the [MIT License](./LICENSE).
