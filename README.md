# mcp-ui-server

An MCP server that renders structured input forms in your browser, for terminal-based AI agents that can't handle complex UI.

## The Problem

Terminal AI agents (Claude Code, opencode, etc.) handle text input well, but struggle with:
- Dropdown menus with many options
- Arrays of objects (e.g., list of contacts)
- Nested forms (e.g., address inside a person object)
- HTML input types: dates, color pickers, ranges, file uploads

The [MCP elicitation protocol](https://modelcontextprotocol.io/specification/2025-06-18/client/elicitation) supports only flat objects with primitive types. No arrays, no nesting, no rich widgets.

## The Solution

`mcp-ui-server` exposes one tool: `render_form`. When an agent calls it, your browser opens with a form built from a JSON Schema. You fill it, hit submit, and the data flows back to the agent.

```
Agent calls render_form → Browser opens on localhost →
Form renders from JSON Schema → You fill & submit →
Data returns to the agent
```

### What it supports

| Field type | Example |
|------------|---------|
| Text, email, URL, number, boolean | Standard inputs |
| Date, datetime-local | `format: "date"`, `format: "date-time"` |
| Select / dropdown | `enum: ["a", "b", "c"]` |
| Arrays (primitives or objects) | List with add/remove buttons |
| Nested objects | Fieldsets |
| Color picker | `x-widget: "color"` |
| Range slider | `x-widget: "range"` |
| Textarea | `x-widget: "textarea"` |

## Installation

Requires [Bun](https://bun.sh) v1.3.14+.

```bash
# Clone
git clone https://github.com/yourusername/mcp-ui-server
cd mcp-ui-server

# Install dependencies
bun install

# Build (creates single binary)
bun run build

# Result: ./dist/mcp-ui-server (self-contained, no runtime deps)
```

## Adding to TUI Agents

### Claude Code

Add to your Claude Code config (`~/.claude/CLAUDE.md` or project-level `CLAUDE.md`):

```json
{
  "mcpServers": {
    "ui-forms": {
      "command": "/absolute/path/to/mcp-ui-server/dist/mcp-ui-server",
      "transport": "stdio"
    }
  }
}
```

Or via the Claude CLI:

```bash
claude mcp add ui-forms /absolute/path/to/mcp-ui-server/dist/mcp-ui-server
```

### opencode

Add to your opencode configuration (typically `~/.config/opencode/mcp.json` or project-level `.opencode/mcp.json`):

```json
{
  "mcpServers": {
    "ui-forms": {
      "command": "/absolute/path/to/mcp-ui-server/dist/mcp-ui-server",
      "transport": "stdio"
    }
  }
}
```

### Aider

Aider supports MCP via its `--mcp-config` flag. Create an `aider-mcp.json`:

```json
{
  "mcpServers": {
    "ui-forms": {
      "command": "/absolute/path/to/mcp-ui-server/dist/mcp-ui-server",
      "transport": "stdio"
    }
  }
}
```

Then run:

```bash
aider --mcp-config aider-mcp.json
```

### Generic MCP (any stdio client)

Most terminal MCP clients read a JSON config. The pattern is always:

```json
{
  "mcpServers": {
    "ui-forms": {
      "command": "/absolute/path/to/mcp-ui-server/dist/mcp-ui-server",
      "transport": "stdio"
    }
  }
}
```

Check your client's docs for where to place this config file.

## How it works

When your agent calls `render_form` with a JSON Schema, the server:

1. Spins up a temporary HTTP server on a random localhost port
2. Opens your browser at `http://localhost:{port}/{formId}`
3. Serves a React SPA that renders the form from the schema
4. Waits for your submission (or cancellation)
5. Validates the data and returns it to the agent
6. Closes the tab automatically on submit

If the browser can't be opened automatically, the agent shows the URL for you to open manually.

## Usage Example

Once configured, the agent can call:

```
render_form({
  schema: {
    type: "object",
    properties: {
      name: { type: "string" },
      email: { type: "string", format: "email" },
      role: { type: "string", enum: ["admin", "editor", "viewer"] },
      preferences: {
        type: "object",
        properties: {
          theme: { type: "string", enum: ["light", "dark"] },
          notifications: { type: "boolean" }
        }
      },
      tags: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: ["name", "email"]
  },
  uiOptions: {
    title: "Create New User",
    description: "Fill in the user details below."
  }
})
```

Your browser opens with a form. After you submit, the agent receives:

```json
{
  "action": "accept",
  "data": {
    "name": "Alice",
    "email": "alice@example.com",
    "role": "admin",
    "preferences": { "theme": "dark", "notifications": true },
    "tags": ["engineering", "backend"]
  }
}
```

## Development

```bash
# Run in dev mode (no build step, uses source)
bun run dev

# Run tests
bun test

# Format code
bun run format
```

## License

MIT
