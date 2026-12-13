import { createInterface } from "node:readline";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { PlannerStore, makeId, computeProgress, PLANNER_DIR } = require(path.join(__dirname, "..", "src", "main", "store.js"));

const SERVER_NAME = "obsidian-planner";
const SERVER_VERSION = "1.0.0";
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
      "Read the full state of the Desktop Obsidian Planner: completed vs remaining tasks/subtasks, progress percentages, upcoming exam weeks, project deadlines, and desktop sticky notes.",
    inputSchema: {
      type: "object",
      properties: {
        filter: { type: "string", enum: ["all", "open_only", "completed_only"], default: "all" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "planner_upsert_task",
    description: "Create or update a task (including subtasks and progress percentage) in the Desktop Planner & Obsidian vault.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
        category: { type: "string" },
        priority: { type: "string", enum: ["urgent", "high", "medium", "low"] },
        dueDate: { type: "string", description: "YYYY-MM-DD" },
        completed: { type: "boolean" },
        manualProgress: { type: "integer", minimum: 0, maximum: 100 },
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
    name: "planner_manage_subtask",
    description: "Add, complete/uncomplete, or remove a subtask inside a task and recalculate progress percentage.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string" },
        action: { type: "string", enum: ["add", "set_done", "remove"] },
        subtaskId: { type: "string" },
        subtaskTitle: { type: "string" },
        done: { type: "boolean" },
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
        notes: { type: "string" },
        completed: { type: "boolean" },
      },
      required: ["title", "date"],
      additionalProperties: false,
    },
  },
  {
    name: "planner_upsert_sticky",
    description: "Create or update a floating Windows Desktop Sticky Note widget with subtasks and progress %.",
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

function callTool(name, args = {}) {
  try {
    if (name === "planner_get_overview") {
      const state = store.getState();
      let tasks = state.tasks;
      if (args.filter === "open_only") tasks = tasks.filter((t) => !t.completed);
      else if (args.filter === "completed_only") tasks = tasks.filter((t) => t.completed);

      const total = state.tasks.length;
      const done = state.tasks.filter((t) => t.completed).length;
      const avgProgress = total > 0 ? Math.round(state.tasks.reduce((a, t) => a + computeProgress(t), 0) / total) : 0;

      return ok({
        obsidianFolder: PLANNER_DIR,
        updatedAt: state.updatedAt,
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
      return ok({ status: "saved", task: saved.tasks.find((t) => t.title === args.title || t.id === args.id) });
    }

    if (name === "planner_manage_subtask") {
      const state = store.getState();
      const task = state.tasks.find((t) => t.id === args.taskId);
      if (!task) return errRes(`Task '${args.taskId}' not found.`);

      if (args.action === "add") {
        if (!args.subtaskTitle) return errRes("subtaskTitle is required for action='add'.");
        task.subtasks.push({ id: makeId("sub"), title: args.subtaskTitle, done: Boolean(args.done) });
      } else if (args.action === "set_done") {
        const sub = task.subtasks.find(
          (s) =>
            (args.subtaskId && s.id === args.subtaskId) ||
            (args.subtaskTitle && s.title.toLowerCase().includes(args.subtaskTitle.toLowerCase()))
        );
        if (!sub) return errRes("Matching subtask not found.");
        sub.done = args.done !== undefined ? Boolean(args.done) : true;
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
      return ok({ status: "updated", progress: updated?.progress, task: updated });
    }

    if (name === "planner_upsert_event") {
      const state = store.getState();
      const idx = state.events.findIndex(
        (e) => (args.id && e.id === args.id) || (!args.id && e.title.toLowerCase() === args.title.toLowerCase())
      );
      if (idx !== -1) state.events[idx] = { ...state.events[idx], ...args, id: state.events[idx].id };
      else state.events.push({ ...args, id: args.id || makeId("evt") });
      const saved = store.saveState(state, "mcp-agent");
      return ok({ status: "saved", eventsCount: saved.events.length });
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
      const saved = store.saveState(state, "mcp-agent");
      return ok({ status: "saved", stickiesCount: saved.stickies.length });
    }

    if (name === "planner_delete_item") {
      const state = store.getState();
      if (args.kind === "task") state.tasks = state.tasks.filter((t) => t.id !== args.id);
      else if (args.kind === "event") state.events = state.events.filter((e) => e.id !== args.id);
      else if (args.kind === "sticky") state.stickies = state.stickies.filter((s) => s.id !== args.id);
      store.saveState(state, "mcp-agent");
      return ok({ status: "deleted", kind: args.kind, id: args.id });
    }

    return errRes(`Unknown tool: ${name}`);
  } catch (e) {
    return errRes(e instanceof Error ? e.message : String(e));
  }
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
