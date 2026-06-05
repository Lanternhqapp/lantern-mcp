# lantern-mcp

An MCP (Model Context Protocol) server for [Lantern](https://www.lanternhq.app) — connects Claude and other AI assistants to your Lantern issue tracker.

Once configured, you can ask Claude things like:

> *"What are the open high-severity issues for Acme Corp?"*
> *"Create an issue for the login bug Sarah reported — client is Acme, high urgency."*
> *"Mark issue abc123 as fixed and assign it to me."*

---

## Tools

| Tool | Description |
|---|---|
| `list_clients` | List all clients in your workspace |
| `list_issues` | List issues with optional filters: `clientId`, `status`, `severity`, `archived` |
| `get_issue` | Full issue detail including description, metadata, and comment thread |
| `create_issue` | Create a new issue with title, description, client, urgency, and optional assignee |
| `update_issue` | Update status, assignee, urgency, or priority on an existing issue |
| `list_team_members` | List team members (useful for finding assignee ids) |

---

## Prerequisites

- Node.js 18 or later
- A Lantern account with an API key (generate one in **Settings → API Keys**)

---

## Installation

### Option A — npx (no install needed)

```bash
npx lantern-mcp
```

### Option B — global install

```bash
npm install -g lantern-mcp
lantern-mcp
```

### Option C — from source

```bash
git clone https://github.com/lanternhq/lantern-mcp
cd lantern-mcp
npm install
npm run build
npm start
```

---

## Configuration

The server is configured via environment variables:

| Variable | Required | Default | Description |
|---|---|---|---|
| `LANTERN_API_KEY` | Yes | — | Your `ltn_…` API key from Lantern Settings |
| `LANTERN_API_URL` | No | `https://www.lanternhq.app` | Override for self-hosted or local dev |

---

## Claude Desktop setup

Add the following to your Claude Desktop config file.

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "lantern": {
      "command": "npx",
      "args": ["-y", "lantern-mcp"],
      "env": {
        "LANTERN_API_KEY": "ltn_your_key_here"
      }
    }
  }
}
```

If you installed globally with `npm install -g lantern-mcp`, use the direct binary instead:

```json
{
  "mcpServers": {
    "lantern": {
      "command": "lantern-mcp",
      "env": {
        "LANTERN_API_KEY": "ltn_your_key_here"
      }
    }
  }
}
```

Restart Claude Desktop after saving. You should see the Lantern tools appear in the tools panel.

---

## Other MCP clients

The server communicates over stdio and follows the MCP 1.x specification, so it works with any MCP-compatible client.

Example for a custom client or shell:

```bash
LANTERN_API_KEY=ltn_your_key_here node dist/index.js
```

---

## Generating an API key

1. Log in to [Lantern](https://www.lanternhq.app) and go to **Settings**
2. Scroll to the **API Keys** section
3. Click **New key**, give it a name (e.g. "Claude Desktop"), and click **Generate**
4. Copy the key immediately — it is shown only once

---

## Development

```bash
npm install
npm run dev       # watch mode (tsc --watch)
npm run build     # compile to dist/
```

To test against a local Lantern instance:

```bash
LANTERN_API_KEY=ltn_yourkey LANTERN_API_URL=http://localhost:3000 node dist/index.js
```

---

## License

MIT — see [LICENSE](LICENSE)
