# Track E — PR ke kimi-code docs

## Context

Tambah Gitbank sebagai contoh MCP integration di `docs/en/customization/plugins.md`.
Tidak ada halaman "third-party-tools/other-coding-agents" di repo ini — titipkan
sebagai contoh di bagian "MCP Servers in Plugins" yang sudah ada.

---

## Step 1: Sama fork dari Track D

Kalau sudah fork untuk Track D, gunakan branch yang sama atau buat branch baru:
```
git checkout -b feat/docs-gitbank-mcp-example
```

---

## Step 2: Edit `docs/en/customization/plugins.md`

Cari section:
```
## MCP Servers in Plugins
```

Tepat sebelum `## Notes` (di akhir section itu), tambah blok ini:

```markdown
### Community example: Gitbank

[Gitbank](https://github.com/gitbankio/kimi-plugin) is an open-source plugin that
connects Kimi Code to a Web3 vault management MCP server on Base L2. It is a
practical example of an HTTP MCP plugin with a bundled agent skill:

```json
{
  "name": "gitbank",
  "version": "1.0.0",
  "mcpServers": {
    "gitbank": {
      "url": "https://gitbank.io/api/mcp"
    }
  },
  "skills": "./skills/",
  "sessionStart": { "skill": "gitbank" }
}
```

Install:
```
/plugins install https://github.com/gitbankio/kimi-plugin
/reload
```

Once installed, Kimi Code can answer questions like "What is my vault balance on
Base?" or "How much budget is left in the backend-sprint project?" without any
additional configuration.
```

---

## Step 3: Also edit `docs/zh/customization/plugins.md`

Same change in Chinese docs (Moonshot team prefers bilingual PRs). Add after the
Chinese equivalent of "## MCP Servers in Plugins":

```markdown
### 社区示例：Gitbank

[Gitbank](https://github.com/gitbankio/kimi-plugin) 是一个开源插件，将 Kimi Code 连接到
Base L2 上的 Web3 金库管理 MCP 服务器。这是一个带有内置 Agent Skill 的 HTTP MCP 插件的
实际示例。

安装：
```
/plugins install https://github.com/gitbankio/kimi-plugin
/reload
```

安装后，Kimi Code 可以回答"我的 Base 上的金库余额是多少？"或"backend-sprint 项目还剩多少预算？"等问题，无需任何额外配置。
```

---

## Step 4: Commit & push

```bash
git add docs/en/customization/plugins.md docs/zh/customization/plugins.md
git commit -m "docs: add gitbank as community MCP plugin example"
git push origin feat/docs-gitbank-mcp-example
```

---

## Step 5: Open PR

Judul:
```
docs: add Gitbank as community MCP plugin example
```

Body:
```
Adds Gitbank (https://github.com/gitbankio/kimi-plugin) as a concrete example
of an HTTP MCP plugin with a bundled agent skill in the "MCP Servers in Plugins"
section.

Gitbank is a Web3 vault management tool for GitHub-native dev teams. The plugin
is a minimal, real-world example showing:
- HTTP MCP server declaration (remote `url` field)
- Bundled `SKILL.md` with tool usage guide
- `sessionStart` skill auto-load

No changes to core documentation structure — this is additive content only.
Related marketplace PR: #<pr-number-from-track-d>
```
