# Announcement Draft — Gitbank x Kimi.ai

---

## X/Twitter — single post (X Premium, long form)

```
Gitbank x Kimi.ai — Coming Soon

We are building a native Kimi.ai plugin for Gitbank, open source from day one.

---

What it will do

Connect your Kimi.ai session directly to your Gitbank vault on Base L2. Ask the AI about your on-chain balance, project budgets, and transaction history — without leaving the editor.

/plugins install https://github.com/gitbankio/kimi-plugin

---

What is Gitbank?

Gitbank is a Web3 workspace for GitHub-native dev teams. Lock funds, assign bounties, and pay contributors entirely through @gitbankbot mentions in Issues and PRs. Soul-bound vaults on Base mainnet. Zero gas for contributors. No wallet popups.

---

Building in public

The plugin is being built openly on GitHub. Star and watch to follow progress:

https://github.com/gitbankio/kimi-plugin

The MCP server package is also open source:
https://github.com/gitbankio/mcp

---

Links

Plugin repo:      https://github.com/gitbankio/kimi-plugin
MCP server:       https://github.com/gitbankio/mcp
Web:              https://gitbank.io
GitHub App:       https://github.com/apps/gitbankbot
Contract on Base: https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B

@Kimi_Moonshot @KimiDevs
```

---

## Discord / dev community version

```
Gitbank x Kimi.ai — Coming Soon

We are building a native Kimi.ai plugin for Gitbank, open source from day one.

What it will do:
Connect your Kimi.ai session directly to your Gitbank vault on Base L2.
Ask the AI about your on-chain balance, project budgets, and transaction history
— without leaving the editor.

/plugins install https://github.com/gitbankio/kimi-plugin

What is Gitbank?
A Web3 workspace for GitHub-native dev teams. Lock funds, assign bounties, and
pay contributors through @gitbankbot mentions in Issues and PRs.
Soul-bound vaults on Base mainnet. Zero gas for contributors. No wallet popups.

Building in public:
Plugin repo:  https://github.com/gitbankio/kimi-plugin  (MIT)
MCP server:   https://github.com/gitbankio/mcp           (Apache-2.0)
Web:          https://gitbank.io
```

---

## Detailed version (GitHub Discussions / blog)

We just open-sourced everything we built to connect Gitbank to any AI assistant.

### The problem we were solving

Gitbank is a platform where dev teams manage their on-chain budgets and bounties entirely through GitHub — no dashboards, no wallet popups, no context switching. Everything happens via `@gitbankbot` mentions in Issues and PRs.

But there was a gap: when you are deep in a coding session, you still had to open a browser to check your vault balance, confirm a budget before assigning a bounty, or see if a project was overspent. We wanted to close that gap.

The solution: build an MCP server so any AI assistant can read live vault data directly, without leaving the editor.

### What is MCP?

MCP (Model Context Protocol) is an open standard that lets AI assistants call external tools in real time. Instead of the AI guessing or hallucinating numbers, it makes an actual API call to a live data source and returns the real answer.

When you ask Kimi.ai "what is my vault balance on Base?", it does not guess — it calls our MCP server, which reads directly from the Base L2 blockchain and our database, and returns the exact current number.

### What we built

**The MCP server package**

A TypeScript package (`@gitbank/mcp`) that exposes four read-only tools:

- `get_vault_balance` — reads WETH and USDC locked in a user's GitVault smart contract on Base mainnet, via a live RPC call using viem
- `get_transactions` — queries our PostgreSQL database for recent deposits, withdrawals, swaps, and bounty payouts
- `get_project_status` — returns project budget, amount spent, remaining funds, and per-task bounty breakdown
- `list_repos` — lists GitHub repos where the Gitbank bot is installed for a given user

Source: https://github.com/gitbankio/mcp (Apache-2.0)

**The Kimi.ai plugin**

A plugin that bundles two things:

1. `kimi.plugin.json` — the plugin manifest that declares our MCP server URL so Kimi.ai connects to it automatically on install
2. `skills/gitbank/SKILL.md` — an agent skill file that teaches Kimi.ai how to use Gitbank's tools, what the IssueOps commands are, and when to suggest each one

Install:
```
/plugins install https://github.com/gitbankio/kimi-plugin
/reload
```

Source: https://github.com/gitbankio/kimi-plugin (MIT)

### Works with any MCP client

The MCP server is not Kimi.ai-exclusive. The same endpoint works with Claude Desktop, Cursor, VS Code Copilot, IBM watsonx.ai, or any MCP 2025-03-26 compatible client.

Config:
```json
{
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
```

### Everything is open source

| Repo | What it contains | License |
|---|---|---|
| `gitbankio/kimi-plugin` | Kimi.ai plugin manifest + agent skill | MIT |
| `gitbankio/mcp` | MCP server TypeScript package (4 tools) | Apache-2.0 |
| `gitbankio/contracts` | GitVaultFactory + GitVault on Base mainnet | Apache-2.0 |
| `gitbankio/server` | Express API + webhook handler + relayer | Apache-2.0 |
| `gitbankio/app` | React web app (onboarding + dashboard) | MIT |

Live MCP endpoint: https://gitbank.io/api/mcp
Contract on Base: https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B
GitHub App: https://github.com/apps/gitbankbot
Web: https://gitbank.io
