# indices-lens

A small local proxy and trace viewer for debugging Streamable-HTTP MCP servers (built while experimenting with [Indices](https://indices.io)).

*Note: This is an independent side project, not an official Indices tool.*

---

## Why I built this

When you connect Claude Code or Cursor to a remote MCP endpoint like `https://mcp.indices.io`, the tool calls happen out of sight. If a multi-step web task slows down or errors out, it's hard to see which call took the time or whether auth headers and API keys are being logged in plain text.

`indices-lens` sits on `localhost:4318` between your MCP client and the upstream server:

```text
Claude Code / Cursor  --->  localhost:4318/mcp (indices-lens)  --->  https://mcp.indices.io
```

It forwards the HTTP/SSE stream as-is, records how long each step took in a local SQLite file, strips out sensitive keys before saving, and shows the timeline in a local React UI.

## What it does

- **Pass-through proxy (`/mcp`):** Forwards JSON-RPC and `text/event-stream` traffic while keeping `Authorization` and `Mcp-Session-Id` headers intact.
- **Secret scrubbing:** Masks `Authorization`, `Cookie`, `api_key`, `token`, and `password` fields (plus raw `Bearer` / `sk-` strings) with `[REDACTED]` before anything hits SQLite, and lists the exact scrubbed paths in an audit tab.
- **Live session view:** Groups calls by `mcp-session-id`, pushes updates to the browser over SSE (`/api/events`), and draws a latency bar per step.
- **1-click demo data:** Includes a `Seed Demo Trace` button that inserts a 4-step sample session (`initialize`, `tools/list`, `web_navigate`, `web_extract`) so you can test the UI without setting up API keys.

## Running it locally

Requires **Node.js 22+** (uses Node's built-in `node:sqlite`, so there are no native database dependencies to compile).

```bash
git clone https://github.com/<your-username>/indices-lens.git
cd indices-lens
npm install
npm run dev
```

- Dashboard: `http://localhost:4317`
- Proxy endpoint: `http://localhost:4318/mcp`

Open `http://localhost:4317` and click **Seed Demo Trace** to load a sample run.

## Connecting an MCP client

Point your client to `http://localhost:4318/mcp` instead of `https://mcp.indices.io`:

**Claude Code:**
```bash
claude mcp add --transport http indices-lens http://localhost:4318/mcp
```

**Cursor / Claude Desktop (`mcp.json`):**
```json
{
  "mcpServers": {
    "indices-lens": {
      "url": "http://localhost:4318/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_INDICES_API_KEY"
      }
    }
  }
}
```

## Env vars

Optional overrides (place in `packages/server/.env`):

```env
PORT=4318
UPSTREAM_MCP_URL=https://mcp.indices.io
DB_PATH=./indices-lens.db
```

## Repo layout

```text
indices-lens/
├── package.json              # npm workspaces root (runs server + web via concurrently)
└── packages/
    ├── server/               # Express proxy, redactor, and node:sqlite storage
    └── web/                  # React + Vite + Tailwind trace viewer
```

## License

MIT