# Design Doc: mcp-ui-server

**Date:** 2026-05-14
**Status:** Approved

## Problem

Terminal-based MCP clients (Claude Code, opencode, etc.) handle simple text input well, but lack UI for structured input: dropdowns, arrays of objects, nested fields, color pickers, date selectors. MCP's built-in elicitation protocol only supports flat objects with primitive types — no arrays of objects, no nested structures, no HTML input types.

## Solution

An MCP server (`mcp-ui-server`) that exposes a single tool (`render_form`). When an agent calls it with a JSON Schema, the server opens a browser-based form on localhost. The user fills the form, submits it, and the data is returned to the agent as the tool result.

## Architecture

```
Agent calls render_form → MCP Server stores {formId, schema, resolve} →
Bun.serve starts (or reuses) HTTP server → Browser opens localhost URL →
React SPA fetches schema, renders form → User fills & submits →
Server validates (Zod), resolves promise → Tool returns data to agent
```

**Components:**
- **MCP Server** (Bun + `@modelcontextprotocol/sdk`) — registers tool, handles JSON-RPC over stdio
- **HTTP Server** (`Bun.serve`) — serves SPA, exposes REST API for form schema + submission
- **React SPA** (bundled at build time, embedded as string) — renders form from JSON Schema
- **Schema Bridge** — JSON Schema → React form renderer; Zod validation on submission

## Tool Interface

### `render_form`

**Input:**
```typescript
{
  schema: object,      // JSON Schema defining form fields
  uiOptions?: {
    title?: string,           // default: "Form Input Required"
    description?: string,
    submitLabel?: string,     // default: "Submit"
    cancelLabel?: string,     // default: "Cancel"
    timeout?: number,         // seconds, default: 300
  }
}
```

**Success response:**
```json
{ "action": "accept", "data": { ... } }
```

**Cancel response** (user cancelled or closed tab):
```json
{ "action": "cancel", "data": null }
```

**Timeout response:**
```json
{ "action": "cancel", "data": null, "isError": true }
```

## Supported Field Types

| JSON Schema type | HTML rendering |
|---|---|
| `string` | `<input type="text">` |
| `string` + `format: "email"` | `<input type="email">` |
| `string` + `format: "uri"` | `<input type="url">` |
| `string` + `format: "date"` | `<input type="date">` |
| `string` + `format: "date-time"` | `<input type="datetime-local">` |
| `string` + `enum` | `<select>` |
| `number` / `integer` | `<input type="number">` |
| `number` + `x-widget: "range"` | `<input type="range">` |
| `boolean` | `<input type="checkbox">` |
| `array` of primitives | Repeatable list with add/remove |
| `array` of objects | Table-like editor with add/remove rows |
| `object` | Nested fieldset |
| `string` + `x-widget: "color"` | `<input type="color">` |
| `string` + `x-widget: "textarea"` | `<textarea>` |

Custom `x-*` properties map to UI hints for HTML input types without JSON Schema equivalents.

## React SPA

- Bundled at build time via Bun's bundler → inlined into server as string constant
- On load: reads `formId` from URL, fetches schema from `GET /api/form/{formId}`
- Custom form renderer (~150 LOC) — no RJSF dependency
- Inline CSS-in-JS, no external CSS frameworks
- **Submit:** POSTs to `/api/form/{formId}`, then `window.close()`. Fallback: displays "Form submitted ✓ — you can close this tab."
- **Cancel:** POSTs cancel to `/api/form/{formId}`, then `window.close()`
- **Tab close:** `beforeunload` + `navigator.sendBeacon` sends cancel signal

## REST API

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/{formId}` | Serves the SPA HTML |
| `GET` | `/api/form/{formId}` | Returns `{ schema, uiOptions }` |
| `POST` | `/api/form/{formId}` | Submits form data, body = `{ data: {...} }` |
| `DELETE` | `/api/form/{formId}` | Cancels the form (user closed/cancelled) |

## Error Handling

- **Timeout:** Default 5 min, configurable. On timeout: resolve with `isError: true`, return 410 Gone on API.
- **Browser open failure:** Return URL in tool response text so agent can display to user.
- **Validation errors:** Client-side JSON Schema validation for instant feedback. Server-side Zod `.parse()` as authoritative check. On 422, SPA shows errors inline — no tab close.
- **Concurrent forms:** Single HTTP server, in-memory `Map<formId, FormEntry>`, each with its own resolve/reject.
- **Server shutdown:** Cancel all pending promises, shut down HTTP server.

## Security

- Binds to `127.0.0.1` only (localhost)
- No auth (same trust model as all local MCP servers)
- Schema controlled by agent/tool author (same as `inputSchema`)

## Project Structure

```
mcp-ui-server/
├── src/
│   ├── index.ts              # Entry — start MCP server
│   ├── server.ts             # Bun.serve, form store, API routes
│   ├── tool.ts               # render_form tool definition & handler
│   ├── schema.ts             # JSON Schema → Zod, validation
│   ├── browser.ts            # Cross-platform open URL
│   ├── form-store.ts         # In-memory Map<formId, FormEntry>
│   └── spa/
│       ├── App.tsx           # Root — fetches schema, renders form
│       ├── FormRenderer.tsx  # Recursive JSON Schema → form
│       ├── FieldWidgets.tsx  # Type-specific renderers
│       ├── validate.ts       # Client-side validation
│       └── entry.tsx         # React mount point
├── public/
│   └── index.html            # SPA shell
├── package.json
├── tsconfig.json
├── bunfig.toml
└── README.md
```

## Build

1. Bundle SPA: `src/spa/` → inlined JS in `public/index.html` → string constant in server
2. Bundle server: `src/index.ts` + inlined SPA → `dist/mcp-ui-server`
3. Single binary via `bun build --compile`. No runtime file dependencies.

## Dependencies

| Package | Purpose |
|---------|---------|
| `@modelcontextprotocol/sdk` | MCP server framework (stdio transport) |
| `zod` | Schema definition & server-side validation |
| `react` + `react-dom` | SPA (dev dep — bundled) |

Use `crypto.randomUUID()` instead of `uuid` package.

## Out of Scope (for MVP)

- File upload fields
- Rich text editors
- Conditional visibility logic
- Custom themes / CSS
- Multiple tools (confirm_action, select_option, etc.)
- Authentication on localhost
- Remote / hosted deployment
