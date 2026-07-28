# IBM AI Builders Challenge — BeMyApp Submission Form

## Project name
Gitbank

## Category
Wildcard: Future of Work

## One-line description
AI-powered GitHub bot that pays developers automatically via smart contracts on Base L2, with an MCP server so any AI agent can audit the treasury in plain English.

## Problem statement
Web3 development teams have no native way to connect GitHub workflow with on-chain treasury operations. Bounty payouts require manual wallet transactions, context-switching between three or four tools, and someone with private key access to execute each payment. For distributed teams with contributors across time zones, this creates bottlenecks, errors, and delays. No existing tool lets an AI assistant observe or report on on-chain treasury state in real time without a custom API integration.

## Solution description
Gitbank is a GitHub bot that runs entirely through issue and PR comments. Teams deposit assets into a soul-bound vault on Base Mainnet, assign bounties to issues with a single comment, and contributors receive automatic payouts when a PR merges. No wallet UI. No gas required from users. The deployer wallet pays all gas.

On top of this, we built an MCP (Model Context Protocol) server at gitbank.io/api/mcp. Any MCP-compatible AI agent, including IBM Bob via watsonx.ai, can connect to this server with one URL and no API key. The agent can then answer real-time questions about vault balances, transaction history, project budgets, and bot installation status — all reading from Base Mainnet and our PostgreSQL database.

IBM Bob can answer questions like:
- "What is the USDC balance in teamgitbank's vault right now?"
- "Has the v2-launch project exceeded its budget?"
- "Show me the last 5 transactions for user alice on Base mainnet."

## IBM technology used
IBM watsonx.ai agent (IBM Bob) connected to the Gitbank MCP server via HTTP transport. The MCP server exposes four read-only tools using the Model Context Protocol standard (protocol version 2025-03-26, StreamableHTTP transport).

## How it uses MCP
The MCP server at https://gitbank.io/api/mcp implements four tools:
- get_vault_balance: reads WETH and USDC balance from Base Mainnet via viem
- get_transactions: queries PostgreSQL for recent vault activity
- get_project_status: queries project budgets, spend, and per-task bounty status
- list_repos: returns GitHub repos where the Gitbank bot is installed

IBM Bob connects using a single JSON config block with no authentication required. The connection is stateless HTTP — each tool call is an independent POST request.

## Why Future of Work
The future of work for software teams is async, global, and automated. Gitbank removes the human bottleneck from the most friction-heavy part of open-source and Web3 project management: getting paid. A contributor in any timezone submits a PR. It merges. The vault pays them in seconds. No coordinator needed. IBM Bob can audit the entire treasury on demand, in plain English, without touching a blockchain explorer or a spreadsheet.

## Deployed links
- Web app: https://gitbank.io
- MCP server: https://gitbank.io/api/mcp
- GitHub App: https://github.com/apps/gitbankbot
- MCP source: https://github.com/gitbankio/mcp
- Smart contract (Base Mainnet): https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B

## Team
Solo submission. GitHub: @teamgitbank

## Video
[paste YouTube unlisted URL here after recording]

## Source code
https://github.com/gitbankio/mcp
