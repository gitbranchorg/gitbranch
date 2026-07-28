# IBM AI Builders Challenge — BeMyApp Submission Form
# Copy-paste content for each field on bemyapp.com

---

## PROJECT NAME
Gitbank

---

## TAGLINE (one line)
AI-powered IssueOps for Web3 teams — manage on-chain budgets via GitHub bot mentions, with live vault data accessible to any MCP-compatible AI.

---

## TRACK
Wildcard: Future of Work

---

## IBM TECHNOLOGY USED
- IBM watsonx.ai (IBM Bob MCP integration)
- IBM AI Builders Challenge MCP connector

---

## SHORT DESCRIPTION (tweet-length)
Gitbank lets Web3 teams lock funds, assign bounties, and trigger payouts via @gitbankbot mentions in GitHub. We built an MCP server so IBM Bob and any AI assistant can read live vault balances, transactions, and project budgets on Base Mainnet in natural language.

---

## FULL DESCRIPTION (500-800 words)

Web3 teams using GitHub face a coordination gap: their treasury is on-chain, but their workflow is in GitHub issues and PRs. Checking a vault balance means opening Basescan, copying an address, and manually reading contract state. Asking "do we have budget for this task?" requires leaving the conversation entirely.

Gitbank closes that gap.

**What Gitbank does**

Gitbank is an IssueOps platform for Web3 teams on Base L2. Developers mention @gitbankbot in GitHub issues and PRs using natural-language commands:

- `@gitbankbot deposit 100 USDC` — lock funds into the vault
- `@gitbankbot create project v2-launch budget 500 USDC` — deploy an on-chain project budget
- `@gitbankbot assign bounty 50 USDC to @contributor for task #42` — escrow a bounty
- PR merge triggers automatic bounty payout, no manual steps

Every operation runs via the GitHub bot. No wallet UI, no gas fees for users. The relayer pays all gas.

**The MCP server: IBM Bob integration**

We built an MCP (Model Context Protocol) server that exposes the vault layer to any AI assistant, including IBM Bob via watsonx.ai.

Endpoint: `https://gitbank.io/api/mcp`
Transport: Streamable HTTP (MCP 1.0)
Auth: none required for read-only tools

Four tools are live:

1. `get_vault_balance` — WETH and USDC locked in any GitHub user's vault on Base Mainnet
2. `get_transactions` — recent transaction history with operation type, amount, fee, and Basescan link
3. `get_project_status` — project budget, amount spent, remaining, task count, completion rate, and contributor assignments
4. `list_repos` — GitHub repos where the Gitbank bot is installed for a user

With IBM Bob connected, a project manager can ask:
- "What is the current vault balance for teamgitbank?" — answer in seconds, live on-chain data
- "Show me the last 10 transactions." — full history with amounts and operation types
- "What is the status of the v2-launch project?" — budget breakdown and task progress

No copy-paste, no Basescan, no leaving the assistant.

**Why this fits Future of Work**

AI assistants are becoming the primary interface for information work. But most tools still require humans to manually bridge AI and live data. Gitbank MCP makes IBM Bob a financial co-pilot for Web3 engineering teams: it can reason over treasury data, track project burn rate, and surface budget status inside the natural language conversation where work is already happening.

The pattern is replicable across any on-chain protocol. The Gitbank MCP server is open source (Apache-2.0) and serves as a reference implementation for Web3 x MCP integrations.

**Technical stack**

- Smart contracts: Solidity 0.8.24 + OpenZeppelin 5, deployed on Base Mainnet (EIP-1167 minimal proxy clones)
- Bot: Express 5 + GitHub App webhooks + Claude Haiku NLP for command parsing
- MCP server: @modelcontextprotocol/sdk, Streamable HTTP transport, viem for on-chain reads
- Database: PostgreSQL + Drizzle ORM for transaction history and project state
- Chain: Base L2 (chainId 8453), deployed 2026-05-19

**Live links**

- MCP endpoint: https://gitbank.io/api/mcp
- MCP page: https://gitbank.io/mcp
- GitHub repo: https://github.com/gitbankio/mcp
- Web app: https://gitbank.io
- Contract (Basescan): https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B

---

## GITHUB REPO URL
https://github.com/gitbankio/mcp

---

## DEMO VIDEO URL
[Add YouTube/Loom URL after recording]

---

## LIVE DEMO URL
https://gitbank.io/mcp

---

## IBM WATSONX.AI CONNECTION
The Gitbank MCP server connects to IBM Bob via the watsonx.ai Agent Lab MCP connector.
Config:
{
  "mcp_servers": [{
    "name": "gitbank",
    "transport": "streamable_http",
    "url": "https://gitbank.io/api/mcp"
  }]
}

No API key, no registration. IBM Bob can query live vault data immediately.

---

## TEAM NAME
Gitbank

---

## TEAM SIZE
Solo / small team

---

## COUNTRY
[Your country]

---

## CONTACT EMAIL
[Your email registered on IBM AI Builders]
