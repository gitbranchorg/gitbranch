# IBM AI Builders Challenge - Submission Guide

Deadline: July 31, 2026
Platform: https://aibuilderschallenge-bobhub.bemyapp.com/#/register
Theme: Wildcard - "Build Intelligent Systems for the Future of Work"

---

## BeMyApp Registration Form - Suggested Answers

**Project name:** Gitbank

**One-line description:**
AI-powered IssueOps platform that lets Web3 teams manage vault funds and pay contributor bounties entirely through GitHub mentions on Base L2.

**Category:** Wildcard - Intelligent Systems for the Future of Work

**What problem does it solve?**
Web3 teams waste time switching between GitHub (where work happens), wallets (where funds sit), and chat tools (for coordination). Gitbank collapses all three into one IssueOps loop: a team lead mentions `@gitbankbot assign bounty 100 USDC to @contributor` in a GitHub Issue, a Claude Haiku NLP layer parses the intent, and a relayer executes the on-chain transaction automatically. Bounties pay out when PRs merge. No wallet UX. No gas fees for contributors.

**How does IBM Bob fit in?**
Gitbank exposes a live MCP server at `https://gitbank.io/api/mcp`. IBM Bob (and Claude Desktop, Cursor, and any MCP client) can connect to it and use four read-only tools:
- `get_vault_balance` - check WETH/USDC locked in any team's vault on Base mainnet
- `get_transactions` - review recent deposits, withdrawals, swaps, and bounty payouts
- `get_project_status` - see total budget, spent amount, remaining funds, and every task status
- `list_repos` - see which GitHub repos have the bot installed

This means a team lead can ask IBM Bob mid-conversation: "How much USDC is left in our vault?" or "What's the status of the v2-launch project?" and get live on-chain answers without opening a browser.

**Tech stack:**
- AI: Claude Haiku (NLP command parsing), MCP (IBM Bob / Claude Desktop integration)
- Chain: Base L2 (soul-bound vaults, meta-transactions, Uniswap v3 swaps)
- Backend: Express 5, Drizzle ORM, PostgreSQL
- Bot: GitHub App webhooks
- MCP: @modelcontextprotocol/sdk, StreamableHTTP transport

**GitHub repo:** https://github.com/gitbankio/mcp (MCP server)
**Live product:** https://gitbank.io
**MCP endpoint:** https://gitbank.io/api/mcp

---

## 3-Minute Video Script

**[0:00 - 0:20] Hook**
"What if your AI assistant could check your team's crypto vault balance, review bounty payments, and track project budgets - all without leaving your chat? That's Gitbank."

**[0:20 - 0:50] The problem**
"Web3 teams manage contributors through GitHub, but funds live on-chain in wallets. Bridging the two means constant context switching - open wallet, check balance, go back to GitHub, post an update. It's friction that slows teams down."

**[0:50 - 1:30] The product - IssueOps loop**
[Show GitHub issue]
"With Gitbank, a team lead types: @gitbankbot assign bounty 100 USDC to @contributor in any GitHub issue. Claude Haiku parses the intent. A relayer signs and submits the on-chain transaction. The bot replies in the thread with a Basescan confirmation link. When the contributor's PR merges, the bounty auto-pays out. Zero wallet UX for contributors. Zero gas fees."

**[1:30 - 2:10] IBM Bob integration - MCP server**
[Show MCP config or IBM Bob UI]
"Gitbank also runs an MCP server at gitbank.io/api/mcp. Connect IBM Bob once with a single JSON config. Now you can ask: 'What's the USDC balance in the teamgitbank vault?' - and get a live on-chain answer. Or: 'Show me the last 5 transactions for this project.' The AI has real-time access to vault state, transaction history, and project budgets across all teams using Gitbank."

**[2:10 - 2:40] Architecture**
"The soul-bound vault is an ERC-20 position on Base L2, anchored to a GitHub permanent user ID. It cannot be transferred or phished. The relayer pattern means deployer pays all gas - contributors never need ETH. The MCP layer adds a read-only AI interface on top, compatible with any MCP client: Claude Desktop, IBM Bob, Cursor."

**[2:40 - 3:00] Call to action**
"Gitbank is live on Base mainnet. The GitHub App is public. The MCP server is running now. IssueOps is the future of work for Web3 teams - and AI is the interface layer that makes it seamless."

---

## User Action Checklist

Things ONLY you can do (agent cannot do these):

### Before submitting
- [ ] Complete IBM SkillsBuild learning path (required for submission)
  - Go to: https://skills.yourlearning.ibm.com
  - Find the watsonx.ai / IBM AI course and complete it
  - Download the completion badge/certificate

- [ ] Register on BeMyApp
  - URL: https://aibuilderschallenge-bobhub.bemyapp.com/#/register
  - Use the form answers above
  - Upload your IBM SkillsBuild completion proof

- [ ] Create gitbankio/mcp repo on GitHub
  - Go to: https://github.com/organizations/gitbankio/repositories/new
  - Name: `mcp`
  - Description: `AI-powered IssueOps vault tools for IBM Bob - MCP server for Gitbank on Base L2`
  - Visibility: Public
  - Do NOT initialize with README (the push script will create it)

- [ ] Push the MCP repo
  - In Replit terminal: `node scripts/push-repos.mjs mcp`
  - Confirm push succeeded: https://github.com/gitbankio/mcp

- [ ] Record 3-minute video
  - Use the script above as guide
  - Show: live gitbank.io site, a GitHub issue with @gitbankbot, the MCP tools/list response
  - Upload to YouTube (unlisted is fine) or attach directly on BeMyApp

- [ ] Test IBM Bob connection
  - Add to IBM Bob MCP config: `{ "gitbank": { "type": "http", "url": "https://gitbank.io/api/mcp" } }`
  - Ask Bob: "Use the gitbank tool to get vault balance for github user teamgitbank"

### Deadline
July 31, 2026 - submit at https://aibuilderschallenge-bobhub.bemyapp.com
