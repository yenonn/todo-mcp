# todo-mcp

A todo list [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server. Lets Claude (or any MCP client) manage a local task list via natural language.

## Tools

| Tool | Description |
|---|---|
| `add_task` | Add a task with a title and optional priority (`low` / `medium` / `high`) |
| `complete_task` | Mark a task as done by ID |
| `delete_task` | Remove a task by ID |
| `list_tasks` | List all tasks with their status and priority |

Tasks are stored in `tasks.json` in the directory where the server is launched.

## Project Setup (from scratch)

If you want to recreate this project yourself rather than cloning it:

**1. Initialise the project**

```bash
mkdir todo-mcp && cd todo-mcp
npm init -y
```

**2. Install dependencies**

```bash
# Runtime
npm install @modelcontextprotocol/sdk

# Dev
npm install -D typescript tsx @types/node
```

**3. Configure TypeScript**

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

> `module: "Node16"` and `moduleResolution: "Node16"` are required so that `.js` extension imports (used by the MCP SDK) resolve correctly.

**4. Add the start script**

In `package.json`, add:

```json
"scripts": {
  "start": "tsx src/index.ts"
}
```

`tsx` runs TypeScript directly without a build step, which is why no compile command is needed during development.

**5. Create your server**

```bash
mkdir src
touch src/index.ts
```

The entry point is `src/index.ts`. Import from `@modelcontextprotocol/sdk/server/mcp.js` for `McpServer` and `@modelcontextprotocol/sdk/server/stdio.js` for `StdioServerTransport`. `zod` is available as a transitive dependency of the SDK and can be imported directly.

---

## Install

**1. Clone and install dependencies**

```bash
git clone <repo-url> todo-mcp
cd todo-mcp
npm install
```

**2. Add to Claude Desktop**

Open your Claude Desktop config file:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

Add the server under `mcpServers`:

```json
{
  "mcpServers": {
    "todo": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/todo-mcp/src/index.ts"]
    }
  }
}
```

Replace `/absolute/path/to/todo-mcp` with the actual path on your machine.

**3. Restart Claude Desktop**

The todo tools will appear automatically once Claude connects to the server.

## Uninstall

**Remove from Claude Desktop** — open `claude_desktop_config.json` and delete the `"todo"` entry from `mcpServers`, then restart Claude Desktop.

**Remove files**

```bash
rm -rf /path/to/todo-mcp
```

This also removes `tasks.json` (your saved tasks). If you want to keep them, copy the file elsewhere first.