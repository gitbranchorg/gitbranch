# Gitbank x Kimi Code — Work Plan

Status as of: 2026-06-09

---

## Track A — MCP Endpoint (API fixes)

- [x] `GET /api/mcp` handler added (SSE + CORS preflight)
- [x] `github-id.ts` refactored: DB-first lookup, unauthenticated GitHub API fallback
- [x] CORS verified: HTTP 204 for all origins
- [x] `initialize` and `tools/list` MCP calls pass end-to-end

## Track B — Kimi Code Plugin repo

- [x] `kimi-plugin/kimi.plugin.json` created (MCP server URL + skills config)
- [x] `kimi-plugin/skills/gitbank/SKILL.md` created (4 tools documented, IssueOps command table)
- [x] `scripts/push-repos.mjs` updated: README, CONTRIBUTING, REPOS["kimi-plugin"] entry
- [x] Pushed to https://github.com/gitbankio/kimi-plugin (MIT, 3 clean commits)

## Track C — MCP README update

- [x] `README["mcp"]` updated with "## Kimi Code CLI" section
- [x] Architecture diagram updated: added "Kimi Code" to client list
- [x] Re-pushed to https://github.com/gitbankio/mcp

## Track D — Submit to Kimi Marketplace

- [ ] Fork MoonshotAI/kimi-code (user action — your GitHub account, not gitbankio)
- [ ] Edit `plugins/marketplace.json`: add gitbank entry (content ready in `track-d-marketplace-pr.md`)
- [ ] Commit + push branch `feat/add-gitbank-plugin`
- [ ] Open PR: "feat(marketplace): add Gitbank — Web3 vault tools for GitHub-native teams"
- [ ] After PR merges: open issue requesting `curated` badge (template in `track-d-marketplace-pr.md`)

## Track E — PR to kimi-code docs

- [ ] Using same fork, create branch `feat/docs-gitbank-mcp-example`
- [ ] Edit `docs/en/customization/plugins.md`: add Gitbank community example under "MCP Servers in Plugins"
- [ ] Edit `docs/zh/customization/plugins.md`: same in Chinese
- [ ] Commit + open PR: "docs: add Gitbank as community MCP plugin example"
- [ ] Reference Track D PR number in this PR body

## Track F — User-only actions (cannot be done by agent)

- [ ] Create Kimi account at https://kimi.com (if not yet)
- [ ] Install CLI: `npm install -g @moonshot-ai/kimi-code`
- [ ] Test plugin: `/plugins install https://github.com/gitbankio/kimi-plugin` then `/reload`
- [ ] Submit Track D PR from your GitHub account
- [ ] Submit Track E PR from your GitHub account
- [ ] After Track D merged: open curated badge request issue
- [ ] Discord Kimi announce (find Discord link in their README)

---

## Reference files

| File | Purpose |
|---|---|
| `docs/kimi-pr/track-d-marketplace-pr.md` | Full PR instructions + marketplace.json diff + curated badge request template |
| `docs/kimi-pr/track-e-docs-pr.md` | Full PR instructions + EN/ZH docs changes |
| `docs/kimi-pr/track-f-user-checklist.md` | Step-by-step for all user-only actions |
| `docs/kimi-pr/announcement-draft.md` | Public announcement draft (English) |

## Key links

- Plugin repo: https://github.com/gitbankio/kimi-plugin
- MCP package: https://github.com/gitbankio/mcp
- Live MCP endpoint: https://gitbank.io/api/mcp
- Marketplace target: https://github.com/MoonshotAI/kimi-code/blob/main/plugins/marketplace.json
- Docs target: https://github.com/MoonshotAI/kimi-code/blob/main/docs/en/customization/plugins.md
