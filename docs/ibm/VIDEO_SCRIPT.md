# IBM AI Builders Challenge — Video Script
# Gitbank MCP x IBM Bob
# Duration: ~3 minutes

---

## SCENE 1 — Hook (0:00–0:20)

[Screen: IBM Bob chat open, blank prompt]

VOICEOVER:
"What if your AI assistant could read your team's on-chain treasury — live vault balances,
transaction history, project budgets — without you copying a single address?"

[Type into IBM Bob:]
"What is the vault balance for github user teamgitbank?"

[IBM Bob calls get_vault_balance, result appears]

VOICEOVER:
"That just happened on Base Mainnet. Real on-chain data, read directly inside IBM Bob.
This is Gitbank MCP."

---

## SCENE 2 — Problem (0:20–0:45)

[Screen: GitHub issue thread, someone manually copying wallet addresses into a chat]

VOICEOVER:
"Web3 teams using GitHub have a coordination problem. Vault balances live on-chain.
Project budgets live in smart contracts. Bounties are on-chain escrows.
But AI assistants have no way to reach any of it.

The current workflow: copy address, open Basescan, screenshot balance, paste back.
Every. Single. Time."

---

## SCENE 3 — Solution: Gitbank (0:45–1:05)

[Screen: gitbank.io homepage, then bot mention in GitHub issue]

VOICEOVER:
"Gitbank is an IssueOps platform for Web3 teams on Base L2. 

Developers mention @gitbankbot in GitHub issues and PRs to lock funds, create project
budgets, assign bounties, and trigger automatic payouts when a PR merges.

No wallet UI. No gas fees for users. Everything happens via natural language in GitHub."

---

## SCENE 4 — MCP Integration (1:05–1:55)

[Screen: gitbank.io/mcp page]

VOICEOVER:
"We built an MCP server that exposes the vault layer to any MCP-compatible AI client.
One endpoint: https://gitbank.io/api/mcp

Four tools live right now."

[Screen: show tools list one by one as voiceover names them]

VOICEOVER:
"get_vault_balance — read WETH and USDC locked on Base Mainnet for any GitHub user.
get_transactions — full transaction history: deposits, swaps, sends, bounty payouts.
get_project_status — project budget, tasks, completion rate, contributor assignments.
list_repos — which GitHub repos have the bot installed."

[Screen: IBM Bob / watsonx.ai Agent Lab, add MCP server]

VOICEOVER:
"Connecting IBM Bob is one config block. Set transport to Streamable HTTP,
paste the endpoint, and Bob has live access to your team's vault data."

[Type into IBM Bob:]
"Show me the last 5 transactions for teamgitbank."

[IBM Bob responds with structured transaction list]

"What is the status of the v2-launch project?"

[IBM Bob calls get_project_status, shows budget breakdown]

---

## SCENE 5 — Architecture (1:55–2:25)

[Screen: architecture diagram — AI client -> MCP endpoint -> vault reader -> Base RPC + DB]

VOICEOVER:
"The architecture is simple. IBM Bob sends MCP tool calls over Streamable HTTP POST to
gitbank.io/api/mcp. The server resolves the GitHub username to a permanent numeric ID,
looks up the vault address from the factory contract, and reads balances via viem
directly from Base Mainnet RPC.

No API key needed for read-only queries. No intermediary. No stale data."

---

## SCENE 6 — IBM AI Builders Fit (2:25–2:45)

[Screen: IBM AI Builders Challenge page — Future of Work track]

VOICEOVER:
"This fits the Future of Work track because it closes the gap between where teams
coordinate — GitHub — and where their treasury lives — on-chain.

IBM Bob becomes the team's financial co-pilot. It can answer 'do we have budget for
this task?' or 'what did the team spend last week?' without leaving the AI assistant."

---

## SCENE 7 — CTA (2:45–3:00)

[Screen: GitHub repo github.com/gitbankio/mcp]

VOICEOVER:
"Gitbank MCP is open source under Apache-2.0.
The server is live at gitbank.io/api/mcp.
No installation, no API key — connect IBM Bob today.

github.com/gitbankio/mcp"

[End card: Gitbank logo + URL + IBM AI Builders badge]

---

## PRODUCTION NOTES

- Screen record on Mac, 1920x1080, 60fps
- IBM Bob session: use watsonx.ai Agent Lab (Tool: Add MCP server)
- Show real API calls with real vault data (use test vault teamgitbank)
- No music during demo sections, light ambient music during narration
- Captions: auto-generate and review
- Upload unlisted first, then share link in BeMyApp form
