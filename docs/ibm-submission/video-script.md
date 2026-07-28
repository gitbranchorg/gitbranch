# IBM AI Builders Challenge — Video Script
# Gitbank MCP + IBM Bob Demo (3 minutes)

---

## [0:00 - 0:20] Hook

Open on GitHub. An issue is open titled "Build login page". A comment appears:

> @gitbankbot create task 50 USDC

Bot replies instantly with an on-chain transaction link. The bounty is locked on Base Mainnet.

Narration: "This is Gitbank. Your GitHub bot handles all on-chain treasury operations through issue comments. No wallet UI. No gas from users. Just type."

---

## [0:20 - 0:50] The problem

Show a split screen:
- Left: GitHub issue
- Right: MetaMask, spreadsheet, Gnosis Safe

Narration: "Web3 teams lose hours every week switching between GitHub and their wallet tools. Bounty payouts require someone with private key access to manually execute each transaction. For distributed teams across time zones, this bottleneck kills velocity."

---

## [0:50 - 1:30] Gitbank in action

Screen: GitHub issue with PR merged notification.

Bot comment appears automatically:

> Bounty paid. @contributor received 50 USDC.
> Tx: 0xabc...
> basescan.org/tx/0xabc...

Narration: "When a PR merges, the vault pays automatically. The contributor receives USDC directly on Base L2. Zero gas cost on their side. The Gitbank relayer handles everything."

Show vault dashboard: 186 vaults, 418 commands, 206 transactions on Base Mainnet.

---

## [1:30 - 2:15] IBM Bob connects via MCP

Switch to IBM watsonx.ai. Show the agent config — one JSON block:

```json
{
  "mcpServers": {
    "gitbank": {
      "type": "http",
      "url": "https://gitbank.io/api/mcp"
    }
  }
}
```

Narration: "We built an MCP server that gives IBM Bob direct read access to any Gitbank vault on Base Mainnet. One URL. No API key. No custom integration."

Type a prompt in IBM Bob:

> "What is the USDC balance in teamgitbank's vault right now?"

Bob returns: vault address, WETH balance, USDC balance, Basescan link. Live, from Base Mainnet.

---

## [2:15 - 2:45] More Bob demos

Prompt: "Has the v2-launch project exceeded its budget?"

Bob returns: total budget, spent amount, remaining, utilization percentage, per-task bounty status.

Prompt: "Show me the last 5 transactions for teamgitbank."

Bob returns: table of deposits, swaps, bounty payouts with on-chain links.

Narration: "IBM Bob becomes the treasury analyst for your Web3 team. Audit the vault in plain English. No blockchain explorer. No SQL query."

---

## [2:45 - 3:00] Closing

Show gitbank.io landing page. Show basescan verified contract.

Narration: "Gitbank. Soul-bound vaults on Base L2. GitHub IssueOps. IBM Bob as your AI treasury manager. The future of work for Web3 teams is already here."

Text overlay: gitbank.io | gitbank.io/api/mcp | github.com/apps/gitbankbot

---

## Recording notes

- Record in 1080p minimum
- Use actual live system — not mocks
- IBM Bob connection: use the config block above, test before recording
- Bot demo: use a test repo with @gitbankbot installed
- Vault balance: teamgitbank is a real vault on Base Mainnet
- Total time: keep under 3:00 strict (BeMyApp enforces this)
- Upload to YouTube as Unlisted, paste URL in submission-form.md field
