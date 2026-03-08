# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start          # Run the MCP server (via tsx, no build step needed)
npx tsc --noEmit   # Type-check without emitting files
```

There is no test suite and no lint config.

## Architecture

This is a single-file MCP (Model Context Protocol) server — all logic lives in `src/index.ts`.

**Runtime:** Executed directly with `tsx` (TypeScript without compilation). `package.json` sets `"type": "commonjs"` but tsx handles ESM imports transparently.

**Transport:** `StdioServerTransport` — the server communicates over stdin/stdout, making it suitable for use as an MCP server in Claude Desktop or other MCP clients.

**Storage:** Tasks are persisted to `tasks.json` in the working directory (`process.cwd()`). The file is created automatically on first use. All reads/writes are synchronous.

**SDK pattern:** Uses `McpServer` (high-level API) from `@modelcontextprotocol/sdk/server/mcp.js`. Capabilities are registered declaratively:
- `server.registerTool(name, { description, inputSchema }, handler)` — inputSchema uses Zod shapes; args arrive typed and pre-validated in the handler
- `server.registerResource(name, uri, metadata, handler)` — static URI resources
- `server.registerPrompt(name, { description }, handler)` — prompt templates

**Adding a new tool:** Define an `async` handler function, then call `server.registerTool(...)` with a Zod `inputSchema`. No dispatch map or separate schema registration needed.

**Error handling:** Throw `McpError(ErrorCode.InvalidParams, message)` for bad input, `McpError(ErrorCode.InternalError, message)` for storage failures. `zod` is available as a transitive dependency of the SDK.