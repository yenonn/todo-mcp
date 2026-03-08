import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { randomUUID } from "crypto";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve } from "path";

// ── Types ──────────────────────────────────────────────────────────────────

type Priority = "low" | "medium" | "high";

interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  createdAt: string;
}

// ── Storage helpers ────────────────────────────────────────────────────────

const TASKS_FILE = resolve(process.cwd(), "tasks.json");

function loadTasks(): Task[] {
  try {
    if (!existsSync(TASKS_FILE)) {
      writeFileSync(TASKS_FILE, "[]", "utf-8");
      return [];
    }
    return JSON.parse(readFileSync(TASKS_FILE, "utf-8")) as Task[];
  } catch {
    throw new McpError(ErrorCode.InternalError, "Failed to read tasks.json");
  }
}

function saveTasks(tasks: Task[]): void {
  try {
    writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), "utf-8");
  } catch {
    throw new McpError(ErrorCode.InternalError, "Failed to write tasks.json");
  }
}

function findTaskOrThrow(tasks: Task[], id: string): Task {
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new McpError(ErrorCode.InvalidParams, `Task not found: ${id}`);
  return task;
}

// ── Server setup ───────────────────────────────────────────────────────────

const server = new McpServer({ name: "todo-mcp", version: "1.0.0" });

// ── Tools ──────────────────────────────────────────────────────────────────

server.registerTool(
  "add_task",
  {
    description: "Add a new task to the todo list",
    inputSchema: {
      title: z.string().min(1).describe("Task title"),
      priority: z.enum(["low", "medium", "high"]).default("medium").describe("Task priority"),
    },
  },
  async ({ title, priority }) => {
    const task: Task = {
      id: randomUUID(),
      title: title.trim(),
      done: false,
      priority,
      createdAt: new Date().toISOString(),
    };
    const tasks = loadTasks();
    tasks.push(task);
    saveTasks(tasks);
    return { content: [{ type: "text", text: `Task added: [${task.id}] ${task.title} (${task.priority})` }] };
  }
);

server.registerTool(
  "complete_task",
  {
    description: "Mark a task as done",
    inputSchema: { id: z.string().describe("Task ID") },
  },
  async ({ id }) => {
    const tasks = loadTasks();
    const task = findTaskOrThrow(tasks, id);
    task.done = true;
    saveTasks(tasks);
    return { content: [{ type: "text", text: `Task completed: ${task.title}` }] };
  }
);

server.registerTool(
  "delete_task",
  {
    description: "Delete a task by ID",
    inputSchema: { id: z.string().describe("Task ID") },
  },
  async ({ id }) => {
    const tasks = loadTasks();
    findTaskOrThrow(tasks, id); // validate existence
    const index = tasks.findIndex((t) => t.id === id);
    const [removed] = tasks.splice(index, 1);
    saveTasks(tasks);
    return { content: [{ type: "text", text: `Task deleted: ${removed.title}` }] };
  }
);

server.registerTool(
  "list_tasks",
  { description: "List all tasks" },
  async () => {
    const tasks = loadTasks();
    if (tasks.length === 0) {
      return { content: [{ type: "text", text: "No tasks yet." }] };
    }
    const lines = tasks.map(
      (t) => `[${t.done ? "x" : " "}] ${t.id} | ${t.priority.padEnd(6)} | ${t.title}`
    );
    return { content: [{ type: "text", text: lines.join("\n") }] };
  }
);

// ── Resources ──────────────────────────────────────────────────────────────

server.registerResource(
  "All Tasks",
  "tasks://all",
  { description: "Full task list as JSON", mimeType: "application/json" },
  async () => {
    const tasks = loadTasks();
    return {
      contents: [{ uri: "tasks://all", mimeType: "application/json", text: JSON.stringify(tasks, null, 2) }],
    };
  }
);

// ── Prompts ────────────────────────────────────────────────────────────────

server.registerPrompt(
  "daily-focus",
  { description: "Get a recommendation on what to focus on today based on your task list" },
  async () => {
    const tasks = loadTasks();
    const pending = tasks.filter((t) => !t.done);
    const taskSummary =
      pending.length === 0
        ? "No pending tasks."
        : pending.map((t) => `- [${t.priority}] ${t.title}`).join("\n");

    return {
      description: "Daily focus recommendation",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Here are my current pending tasks:\n\n${taskSummary}\n\nGiven these tasks and their priorities, what should I focus on today? Please suggest a focused plan for getting the most important things done.`,
          },
        },
      ],
    };
  }
);

// ── Start ──────────────────────────────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write("todo-mcp server running on stdio\n");
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err}\n`);
  process.exit(1);
});