# 💎 Obsidian Desktop Planner & Sticky Widgets (`MCP-Enabled`)

Windows desktop productivity & academic planner built with **Electron**, featuring **real-time two-way Obsidian Vault Markdown synchronization**, **floating desktop sticky-note widgets** with subtask progress bars, **exam week & project deadline countdowns**, and a built-in **Model Context Protocol (MCP) server** so AI agents can read and update tasks live on screen.

---

## ✨ Key Features

- **✅ Task & Subtask Progress Engine (`%0–%100`)**
  - Create, categorize, prioritize (`Urgent`, `High`, `Medium`, `Low`), and search tasks.
  - Inline subtask management (`+ Add` / `✕ Remove` / `[x] Check`) with **automatic percentage calculation** (or manual progress slider for single-step tasks).
  - One-click **Pin Task to Desktop** converts any task + its subtasks into a floating sticky-note window.
- **📌 Floating Desktop Sticky Note Widgets**
  - Independent frameless windows that live directly on the Windows desktop and persist their screen coordinates (`x, y, width, height`).
  - Toggle **Always-on-Top**, collapse into a compact header strip, cycle across **5 color themes** (*Amber, Emerald, Sky, Violet, Rose*), and check/add/remove subtasks with a live `%` progress bar right inside the widget.
  - System tray integration keeps desktop sticky notes alive even when the main dashboard window is closed.
- **⏳ Exam Weeks, Project Deadlines & Monthly Calendar**
  - Dedicated countdown cards (`days remaining`, urgency color coding) for university exam weeks (date ranges) and project submission deadlines.
  - Interactive monthly calendar grid showing color-coded chips for deadlines, exams, and due tasks.
- **🔄 Live Two-Way Obsidian Markdown Sync (`00-Planner/`)**
  - Every change writes human-readable Markdown files into your Obsidian vault (`PLANNER_OZET.md`, `GOREVLER.md`, `SINAV_VE_TESLIMLER.md`, `YAPISKAN_NOTLAR.md`).
  - Checking `- [x]` or adding `- [ ]` subtasks inside `GOREVLER.md` in Obsidian triggers `fs.watch` and **hot-reloads the desktop UI & sticky widgets within ~250ms**.
- **🤖 Built-in MCP Server (`mcp/obsidian-planner-mcp.mjs`)**
  - Zero-dependency stdio MCP server exposing `planner_get_overview`, `planner_upsert_task`, `planner_manage_subtask`, `planner_upsert_event`, `planner_upsert_sticky`, and `planner_delete_item` for AI assistants (Claude, Gemini CLI, Antigravity, Cursor).

---

## 🏗️ Project Structure

```text
obsidian-desktop-planner/
├── src/
│   ├── main/
│   │   ├── main.js          # Electron main process, multi-window sticky manager & system tray
│   │   ├── preload.js       # Context-isolated IPC bridge (contextBridge)
│   │   └── store.js         # Atomic JSON + two-way Obsidian Markdown sync & fs.watch engine
│   └── renderer/
│       ├── index.html       # Main frameless planner UI (Tasks, Deadlines, Calendar, Stickies)
│       ├── styles.css       # Obsidian dark theme & component styling
│       ├── app.js           # Main dashboard state & event controller
│       ├── sticky.html      # Floating desktop sticky-note widget UI
│       └── sticky.js        # Live sticky-note subtask & progress controller
├── mcp/
│   └── obsidian-planner-mcp.mjs  # Model Context Protocol (MCP) server for AI agent access
├── assets/
│   ├── icon.png
│   └── icon.ico
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v20+`
- Optional: **Obsidian** vault path via `OBSIDIAN_VAULT_PATH` environment variable (defaults to `D:\ai-studio\memory\vault` if present, otherwise `~/Documents/Obsidian-Planner-Vault`).

### Installation & Run

```bash
git clone https://github.com/utkenes/obsidian-desktop-planner.git
cd obsidian-desktop-planner
npm install
npm start
```

### Connecting AI Agents via MCP

Add the bundled MCP server to your `mcp_config.json` / `settings.json`:

```json
{
  "mcpServers": {
    "obsidian-planner": {
      "command": "node",
      "args": ["/path/to/obsidian-desktop-planner/mcp/obsidian-planner-mcp.mjs"],
      "env": {
        "OBSIDIAN_VAULT_PATH": "/path/to/your/obsidian/vault"
      }
    }
  }
}
```

---

## 📄 License

Distributed under the [MIT License](./LICENSE).
