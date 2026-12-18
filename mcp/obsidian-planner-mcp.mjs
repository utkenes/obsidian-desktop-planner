import { createInterface } from "node:readline";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const {
  PlannerStore,
  makeId,
  computeProgress,
  computeTaskDrift,
  pickNextAction,
  PLANNER_DIR,
  CALENDAR_ICS,
} = require(path.join(__dirname, "..", "src", "main", "store.js"));

const SERVER_NAME = "obsidian-planner";
const SERVER_VERSION = "2.2.0";
const store = new PlannerStore();

function respond(id, result) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

function fail(id, code, message) {
  process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } })}\n`);
}

function ok(data) {
  return { content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}

function errRes(msg) {
  return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
}

const tools = [
  {
    name: "planner_get_overview",
    description:
      "Read the full state of the Desktop Obsidian Planner & Live Agent Cockpit: schedule drift health, Next Single Action (session anchor), tasks/subtasks, deadlines, sticky HUD widgets, and .ics calendar path.",
    inputSchema: {
      type: "object",
      properties: {
        filter: { type: "string", enum: ["all", "open_only", "completed_only", "drift_only", "blocked_only", "ready_only"], default: "all" },
        project: { type: "string", description: "Optional project slug filter" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_upsert_task",
    description:
      "Create or update a task/roadmap in the Desktop Planner & Obsidian vault, including project context, Schedule Drift window (startDate -> dueDate), sessionNote checkpoint, and Live Desktop HUD pinning (pinToHud).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        project: { type: "string", description: "Project slug or repository name" },
        category: { type: "string" },
        priority: { type: "string", enum: ["urgent", "high", "medium", "low"] },
        startDate: { type: "string", description: "YYYY-MM-DD" },
        dueDate: { type: "string", description: "YYYY-MM-DD" },
        recurrence: { type: "string", enum: ["daily", "weekly", "biweekly", "monthly"] },
        dependsOn: { type: "array", items: { type: "string" }, description: "Prerequisite task IDs" },
        wikiLink: { type: "string", description: "Obsidian note path or [[Wikilink]]" },
        completed: { type: "boolean" },
        manualProgress: { type: "integer", minimum: 0, maximum: 100 },
        sessionNote: { type: "string", description: "Session checkpoint summary for next agent turn (appended to sessionHistory)" },
        pinToHud: { type: "boolean", description: "Mirror task to floating Desktop HUD sticky widget" },
        subtasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              done: { type: "boolean" },
              weight: { type: "number", minimum: 0.1, description: "Effort weight (default 1)" },
            },
            required: ["title"],
          },
        },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "planner_session_checkpoint",
    description:
      "One-call AI agent/commit checkpoint: mark the completed step (by name or completeNextStep=true), write a session handoff note, auto-update the live Desktop HUD progress bar & drift color, and return the next action.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        project: { type: "string" },
        completedSubtask: { type: "string", description: "Subtask ID or substring of completed subtask title" },
        completeNextStep: { type: "boolean", description: "Automatically mark the first open subtask as done" },
        sessionNote: { type: "string", description: "Where we left off and what comes next" },
        manualProgress: { type: "integer", minimum: 0, maximum: 100 },
        pinToHud: { type: "boolean" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_manage_subtask",
    description: "Add, complete/uncomplete, rename/re-weight ('update'), or remove a subtask inside a task and recalculate progress & drift.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        action: { type: "string", enum: ["add", "set_done", "update", "remove"] },
        subtaskId: { type: "string" },
        subtaskTitle: { type: "string" },
        newTitle: { type: "string", description: "New title when action='update'" },
        done: { type: "boolean" },
        weight: { type: "number", minimum: 0.1, description: "Optional effort weight when adding or updating a subtask" },
      },
      required: ["taskId", "action"],
      additionalProperties: false,
    },
  },
  {
    name: "planner_upsert_event",
    description: "Add or update an Exam Week ('exam'), Project Deadline ('deadline'), or Calendar Event ('event').",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        type: { type: "string", enum: ["exam", "deadline", "event"], default: "deadline" },
        course: { type: "string" },
        date: { type: "string" },
        endDate: { type: "string" },
        time: { type: "string" },
        recurrence: { type: "string", enum: ["daily", "weekly", "biweekly", "monthly"] },
        notes: { type: "string" },
        completed: { type: "boolean" },
      },
      required: ["title", "date"],
      additionalProperties: false,
    },
  },
  {
    name: "planner_upsert_sticky",
    description: "Create or update a floating Windows Desktop Sticky Note / HUD widget.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        content: { type: "string" },
        color: { type: "string", enum: ["amber", "emerald", "sky", "violet", "rose"] },
        pinnedOnDesktop: { type: "boolean" },
        alwaysOnTop: { type: "boolean" },
        manualProgress: { type: "integer", minimum: 0, maximum: 100 },
        linkedTaskId: { type: "string" },
        subtasks: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              done: { type: "boolean" },
            },
            required: ["title"],
          },
        },
      },
      required: ["title"],
      additionalProperties: false,
    },
  },
  {
    name: "planner_export_calendar",
    description: "Refresh and return the RFC 5545 PLANNER_CALENDAR.ics file path for mobile/desktop calendar sync.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "planner_rebalance_schedule",
    description:
      "Automatically reschedule overdue/behind_schedule tasks in topological dependency order (dependsOn), respecting daily slot capacity and shifting dependent task windows.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Optional project slug filter" },
        maxPerDay: { type: "integer", minimum: 1, default: 2 },
        bufferDays: { type: "integer", minimum: 1, default: 2 },
        includeAtRisk: { type: "boolean", default: false },
        skipWeekends: { type: "boolean", default: false, description: "Avoid scheduling start or due dates on Saturday/Sunday" },
        dryRun: { type: "boolean", default: false },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_sync_daily_note",
    description:
      "Inject or refresh a non-destructive two-way fenced Daily Focus block inside today's Obsidian Daily Note (Daily Notes/ or 00-Daily/), reconciling any [x] checkboxes checked inside the Daily Note back into the master plan.",
    inputSchema: {
      type: "object",
      properties: {
        date: { type: "string", description: "YYYY-MM-DD (defaults to today)" },
        dailyDir: { type: "string", description: "Relative folder inside vault (auto-detects Daily Notes, 00-Daily, Journal)" },
        maxItems: { type: "integer", minimum: 1, default: 5 },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_archive_completed",
    description:
      "Move completed tasks/events into ARCHIVE.md (ARSIV.md) with their full sessionHistory trail, and automatically roll recurring tasks/events forward to their next cycle.",
    inputSchema: {
      type: "object",
      properties: {
        olderThanDays: { type: "integer", minimum: 0, default: 0 },
        project: { type: "string" },
        rollRecurring: { type: "boolean", default: true },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_delete_item",
    description: "Delete a task, exam/deadline event, or sticky note by kind and id.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["task", "event", "sticky"] },
        id: { type: "string" },
      },
      required: ["kind", "id"],
      additionalProperties: false,
    },
  },
];

function executeCheckpoint(args = {}) {
  const state = store.getState();
  let task = null;
  if (args.taskId) {
    task = state.tasks.find((t) => t.id === args.taskId);
  } else if (args.project) {
    task = state.tasks.find((t) => !t.completed && (t.project || "").toLowerCase() === args.project.toLowerCase());
  }
  if (!task) {
    const next = pickNextAction(state);
    if (next) task = state.tasks.find((t) => t.id === next.taskId);
  }
  if (!task) return { error: "No matching active task found for checkpoint." };

  let completedStepTitle = null;
  if (args.completedSubtask) {
    const q = args.completedSubtask.toLowerCase();
    const sub = (task.subtasks || []).find((s) => s.id === args.completedSubtask || s.title.toLowerCase().includes(q));
    if (sub) {
      sub.done = true;
      completedStepTitle = sub.title;
    }
  } else if (args.completeNextStep) {
    const sub = (task.subtasks || []).find((s) => !s.done);
    if (sub) {
      sub.done = true;
      completedStepTitle = sub.title;
    }
  }

  if (args.sessionNote !== undefined) task.sessionNote = String(args.sessionNote).trim();
  if (args.manualProgress !== undefined) {
    task.manualProgress = Number(args.manualProgress);
    if (task.subtasks.length === 0) task.completed = task.manualProgress >= 100;
  }
  if (args.pinToHud !== undefined) task.pinToHud = Boolean(args.pinToHud);

  const saved = store.saveState(state, "agent-checkpoint");
  const updatedTask = saved.tasks.find((t) => t.id === task.id);
  return {
    status: "checkpoint_saved",
    completedStep: completedStepTitle,
    task: updatedTask,
    nextAction: saved.nextAction,
    calendarIcsPath: CALENDAR_ICS,
  };
}

function callTool(name, args = {}) {
  try {
    if (name === "planner_get_overview") {
      const state = store.getState();
      let tasks = state.tasks;
      if (args.project) {
        tasks = tasks.filter((t) => (t.project || "").toLowerCase() === args.project.toLowerCase());
      }
      if (args.filter === "open_only") tasks = tasks.filter((t) => !t.completed);
      else if (args.filter === "completed_only") tasks = tasks.filter((t) => t.completed);
      else if (args.filter === "drift_only") {
        tasks = tasks.filter((t) => ["overdue", "behind_schedule", "at_risk"].includes(t.drift?.status));
      } else if (args.filter === "blocked_only") {
        tasks = tasks.filter((t) => Boolean(t.drift?.blocked));
      } else if (args.filter === "ready_only") {
        tasks = tasks.filter((t) => !t.completed && !t.drift?.blocked);
      }

      const total = state.tasks.length;
      const done = state.tasks.filter((t) => t.completed).length;
      const avgProgress = total > 0 ? Math.round(state.tasks.reduce((a, t) => a + computeProgress(t), 0) / total) : 0;

      return ok({
        obsidianFolder: PLANNER_DIR,
        calendarIcsPath: CALENDAR_ICS,
        updatedAt: state.updatedAt,
        scheduleHealth: state.scheduleHealth,
        dependencyCycles: state.dependencyCycles || [],
        nextAction: pickNextAction(state, undefined, args.project || ""),
        summary: {
          totalTasks: total,
          completedTasks: done,
          remainingTasks: total - done,
          averageProgressPercent: avgProgress,
          upcomingEventsCount: state.events.filter((e) => !e.completed).length,
          stickyNotesCount: state.stickies.length,
        },
        tasks,
        events: state.events,
        stickies: state.stickies,
      });
    }

    if (name === "planner_upsert_task") {
      const state = store.getState();
      const idx = state.tasks.findIndex(
        (t) => (args.id && t.id === args.id) || (!args.id && t.title.toLowerCase() === args.title.toLowerCase())
      );
      if (idx !== -1) state.tasks[idx] = { ...state.tasks[idx], ...args, id: state.tasks[idx].id };
      else state.tasks.unshift({ ...args, id: args.id || makeId("task") });
      const saved = store.saveState(state, "mcp-agent");
      return ok({
        status: "saved",
        task: saved.tasks.find((t) => t.title === args.title || t.id === args.id),
        nextAction: saved.nextAction,
      });
    }

    if (name === "planner_session_checkpoint") {
      const res = executeCheckpoint(args);
      if (res.error) return errRes(res.error);
      return ok(res);
    }

    if (name === "planner_manage_subtask") {
      const state = store.getState();
      const task = state.tasks.find((t) => t.id === args.taskId);
      if (!task) return errRes(`Task '${args.taskId}' not found.`);

      if (args.action === "add") {
        if (!args.subtaskTitle) return errRes("subtaskTitle is required for action='add'.");
        const w = Number(args.weight);
        task.subtasks.push({
          id: makeId("sub"),
          title: args.subtaskTitle,
          done: Boolean(args.done),
          weight: Number.isFinite(w) && w > 0 ? w : 1,
        });
      } else if (args.action === "set_done") {
        const sub = task.subtasks.find(
          (s) =>
            (args.subtaskId && s.id === args.subtaskId) ||
            (args.subtaskTitle && s.title.toLowerCase().includes(args.subtaskTitle.toLowerCase()))
        );
        if (!sub) return errRes("Matching subtask not found.");
        sub.done = args.done !== undefined ? Boolean(args.done) : true;
      } else if (args.action === "update") {
        const sub = task.subtasks.find(
          (s) =>
            (args.subtaskId && s.id === args.subtaskId) ||
            (args.subtaskTitle && s.title.toLowerCase().includes(args.subtaskTitle.toLowerCase()))
        );
        if (!sub) return errRes("Matching subtask not found for update.");
        if (args.newTitle && String(args.newTitle).trim()) sub.title = String(args.newTitle).trim();
        if (args.weight !== undefined) {
          const w = Number(args.weight);
          if (!Number.isFinite(w) || w <= 0) return errRes("weight must be a positive number.");
          sub.weight = w;
        }
      } else if (args.action === "remove") {
        task.subtasks = task.subtasks.filter(
          (s) =>
            !(
              (args.subtaskId && s.id === args.subtaskId) ||
              (args.subtaskTitle && s.title.toLowerCase() === args.subtaskTitle.toLowerCase())
            )
        );
      }

      const saved = store.saveState(state, "mcp-agent");
      const updated = saved.tasks.find((t) => t.id === args.taskId);
      return ok({ status: "updated", progress: updated?.progress, drift: updated?.drift, task: updated });
    }

    if (name === "planner_upsert_event") {
      const state = store.getState();
      const idx = state.events.findIndex(
        (e) => (args.id && e.id === args.id) || (!args.id && e.title.toLowerCase() === args.title.toLowerCase())
      );
      if (idx !== -1) state.events[idx] = { ...state.events[idx], ...args, id: state.events[idx].id };
      else state.events.push({ ...args, id: args.id || makeId("evt") });
      const saved = store.saveState(state, "mcp-agent");
      return ok({ status: "saved", eventsCount: saved.events.length, calendarIcsPath: CALENDAR_ICS });
    }

    if (name === "planner_upsert_sticky") {
      const state = store.getState();
      const idx = state.stickies.findIndex(
        (s) => (args.id && s.id === args.id) || (!args.id && s.title.toLowerCase() === args.title.toLowerCase())
      );
      if (idx !== -1) state.stickies[idx] = { ...state.stickies[idx], ...args, id: state.stickies[idx].id };
      else {
        state.stickies.unshift({
          pinnedOnDesktop: true,
          alwaysOnTop: true,
          color: "amber",
          ...args,
          id: args.id || makeId("sticky"),
        });
      }
      const isLinked = Boolean(args.linkedTaskId || (idx !== -1 && state.stickies[idx].linkedTaskId));
      const saved = store.saveState(state, "mcp-agent", { stickyEditedFirst: isLinked });
      return ok({ status: "saved", stickiesCount: saved.stickies.length });
    }

    if (name === "planner_export_calendar") {
      const state = store.getState();
      const saved = store.saveState(state, "calendar-export");
      return ok({
        status: "exported",
        calendarIcsPath: CALENDAR_ICS,
        exportedEvents: saved.events.filter((e) => !e.completed).length,
        exportedDueTasks: saved.tasks.filter((t) => !t.completed && t.dueDate).length,
      });
    }

    if (name === "planner_rebalance_schedule") {
      return ok(store.rebalanceSchedule(args));
    }

    if (name === "planner_sync_daily_note") {
      return ok(store.syncDailyNote(args));
    }

    if (name === "planner_archive_completed") {
      return ok(store.archiveCompleted(args));
    }

    if (name === "planner_delete_item") {
      const state = store.getState();
      if (args.kind === "task") {
        state.tasks = state.tasks
          .filter((t) => t.id !== args.id)
          .map((t) => ({
            ...t,
            dependsOn: Array.isArray(t.dependsOn) ? t.dependsOn.filter((depId) => depId !== args.id) : [],
          }));
        state.stickies = state.stickies.filter((s) => s.linkedTaskId !== args.id);
      } else if (args.kind === "event") {
        state.events = state.events.filter((e) => e.id !== args.id);
      } else if (args.kind === "sticky") {
        state.stickies = state.stickies.filter((s) => s.id !== args.id);
      }
      store.saveState(state, "mcp-agent");
      return ok({ status: "deleted", kind: args.kind, id: args.id });
    }

    return errRes(`Unknown tool: ${name}`);
  } catch (e) {
    return errRes(e instanceof Error ? e.message : String(e));
  }
}

// Console / Git-Hook CLI Mode (`node mcp/obsidian-planner-mcp.mjs status | checkpoint ...`)
const cliArgs = process.argv.slice(2);
if (cliArgs.length > 0 && ["status", "checkpoint", "rebalance", "archive", "sync-daily"].includes(cliArgs[0])) {
  const cmd = cliArgs[0];
  const flags = {};
  for (let i = 1; i < cliArgs.length; i++) {
    const a = cliArgs[i];
    if (a === "--complete-next") flags.completeNextStep = true;
    else if (a === "--pin-hud") flags.pinToHud = true;
    else if (a === "--dry-run") flags.dryRun = true;
    else if (a === "--include-at-risk") flags.includeAtRisk = true;
    else if (a === "--skip-weekends") flags.skipWeekends = true;
    else if (a === "--no-roll-recurring") flags.noRollRecurring = true;
    else if (a.startsWith("--") && cliArgs[i + 1] && !cliArgs[i + 1].startsWith("--")) {
      flags[a.slice(2)] = cliArgs[++i];
    }
  }
  if (cmd === "status") {
    const st = store.getState();
    process.stdout.write(
      JSON.stringify({ scheduleHealth: st.scheduleHealth, nextAction: st.nextAction, calendarIcsPath: CALENDAR_ICS }, null, 2) + "\n"
    );
  } else if (cmd === "checkpoint") {
    const res = executeCheckpoint({
      taskId: flags.task,
      project: flags.project,
      completedSubtask: flags.step,
      completeNextStep: Boolean(flags.completeNextStep),
      sessionNote: flags.note,
      pinToHud: flags.pinToHud,
    });
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
    if (res.error) process.exitCode = 1;
  } else if (cmd === "rebalance") {
    const res = store.rebalanceSchedule({
      project: flags.project || "",
      maxPerDay: flags["max-per-day"] !== undefined ? Number(flags["max-per-day"]) : 2,
      bufferDays: flags["buffer-days"] !== undefined ? Number(flags["buffer-days"]) : 2,
      includeAtRisk: Boolean(flags.includeAtRisk),
      skipWeekends: Boolean(flags.skipWeekends),
      dryRun: Boolean(flags.dryRun),
    });
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
  } else if (cmd === "sync-daily") {
    const res = store.syncDailyNote({
      date: flags.date,
      dailyDir: flags["daily-dir"] || "",
      maxItems: flags["max-items"] !== undefined ? Number(flags["max-items"]) : 5,
    });
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
  } else if (cmd === "archive") {
    const res = store.archiveCompleted({
      olderThanDays: flags["older-than"] !== undefined ? Number(flags["older-than"]) : 0,
      project: flags.project || "",
      rollRecurring: !flags.noRollRecurring,
    });
    process.stdout.write(JSON.stringify(res, null, 2) + "\n");
  }
  process.exit();
}

function handleRequest(message) {
  if (!message || message.jsonrpc !== "2.0" || typeof message.method !== "string") return;
  if (!("id" in message)) return;

  if (message.method === "initialize") {
    respond(message.id, {
      protocolVersion: message.params?.protocolVersion ?? "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
    });
    return;
  }
  if (message.method === "ping") {
    respond(message.id, {});
    return;
  }
  if (message.method === "tools/list") {
    respond(message.id, { tools });
    return;
  }
  if (message.method === "tools/call") {
    respond(message.id, callTool(message.params?.name, message.params?.arguments));
    return;
  }
  fail(message.id, -32601, `Method not found: ${message.method}`);
}

const reader = createInterface({ input: process.stdin, crlfDelay: Infinity });
reader.on("line", (line) => {
  if (!line.trim()) return;
  try {
    handleRequest(JSON.parse(line));
  } catch {
    process.stderr.write("Invalid JSON-RPC input.\n");
  }
});
