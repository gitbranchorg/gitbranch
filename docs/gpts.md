# Gitbank — GPT Store, MCP, and OpenAPI Integration

## Architecture Overview

ChatGPT GPT Store and MCP are two different things and require different approaches.

---

## MCP Server (Claude, Cursor, Windsurf, etc.)

**Endpoint:** `https://gitbank.io/api/mcp`

All MCP-compatible clients connect directly to this endpoint. No additional setup required.

Supported clients:
- Claude Desktop
- Cursor
- Windsurf
- Cline
- Roo Code
- OpenCode
- Goose
- VS Code AI extensions
- All other MCP clients

**How to connect (Claude Desktop example):**
```json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
```

**Available tools via MCP:**
- `get_vault` — check vault balance
- `prepare_swap` — prepare token swap
- `prepare_withdraw` — prepare withdrawal
- `prepare_deposit` — prepare deposit
- `get_pending_status` — check pending tx status
- And more

---

## ChatGPT GPT Store

ChatGPT GPT Builder **cannot** directly consume a remote MCP server. For ChatGPT, one of the following is required:

1. **OpenAPI Action** (recommended — already available)
2. Custom backend wrapping MCP as a REST API
3. Native MCP support from OpenAI (not yet available)

### How to Create a ChatGPT Action

1. Go to https://chat.openai.com/gpts/editor
2. Tab **Configure** → **Actions** → **Create new action**
3. **Import from URL** → enter `https://gitbank.io/api/openapi.json`
4. ChatGPT auto-reads all endpoints (vault, lock, withdraw, swap, etc.)
5. Configure GPT name, description, and instructions
6. Publish → GPT Store listing ready

---

## OpenAPI Endpoint

**URL:** `https://gitbank.io/api/openapi.json`

Public endpoint serving the OpenAPI spec in JSON format. Auto-generated from `lib/api-spec/openapi.yaml`.

**Features:**
- `Access-Control-Allow-Origin: *` — accessible from any browser, ChatGPT builder, or tool
- `Cache-Control: public, max-age=300` — 5 minute cache
- 28 paths available (vault, lock, withdraw, swap, auth, etc.)
- Version: `0.2.0`

**Use cases:**
| Tool | How to use |
|---|---|
| ChatGPT Actions | Import from URL in GPT Builder |
| Postman | Import → Link → enter URL |
| SDK generation | `openapi-generator-cli generate -i https://gitbank.io/api/openapi.json` |
| OpenAPI MCP wrapper | Use tools like `openapi-mcp-server` |
| API docs (Scalar/Swagger) | Point to this URL |

---

## Recommended Priority Order

```
1. MCP Server (/api/mcp)            ✅ Live
2. OpenAPI Spec (/api/openapi.json) ✅ Live
3. ChatGPT Action                   → set up in GPT Builder using openapi.json
4. GPT Store listing                → after ChatGPT Action is ready
```

With this setup:
- **Claude users** can use Gitbank via MCP
- **Cursor users** can use Gitbank via MCP
- **Windsurf users** can use Gitbank via MCP
- **ChatGPT users** can use the Gitbank Action
- All powered by the same backend, one source of truth

---

## One Source of Truth

```
lib/api-spec/openapi.yaml
        │
        ├── /api/openapi.json          ← public JSON endpoint
        │         │
        │         ├── ChatGPT Actions
        │         ├── Postman collections
        │         ├── SDK generation (TS, Python, etc.)
        │         └── OpenAPI MCP wrappers
        │
        └── /api/mcp                   ← MCP endpoint
                  │
                  ├── Claude Desktop
                  ├── Cursor
                  ├── Windsurf
                  └── All MCP clients
```

One YAML spec, all integrations follow automatically when the spec is updated.
