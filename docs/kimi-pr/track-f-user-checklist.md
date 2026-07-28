# Track F — User Action Checklist

Yang HANYA bisa kamu lakukan sendiri (bukan bot/agent):

---

## 1. Buat akun Kimi

- Buka https://kimi.com / https://moonshot-ai.com
- Daftar / login dengan GitHub

## 2. Install Kimi Code CLI

```bash
npm install -g @moonshot-ai/kimi-code
kimi-code --version   # verify
```

## 3. Test plugin dengan akun kamu sendiri

```
kimi-code
> /plugins install https://github.com/gitbankio/kimi-plugin
> /reload
> What is the vault balance for GitHub user teamgitbank?
```

Expected: Kimi calls `get_vault_balance` and returns WETH/USDC balance.

## 4. Submit PR marketplace (Track D)

- Fork https://github.com/MoonshotAI/kimi-code dari akun **kamu** (bukan gitbankio)
- Ikuti langkah di `docs/kimi-pr/track-d-marketplace-pr.md`
- Submit PR

## 5. Submit PR docs (Track E)

- Pakai fork yang sama
- Ikuti langkah di `docs/kimi-pr/track-e-docs-pr.md`
- Submit PR

## 6. Request curated badge

- Setelah Track D PR di-merge, buka issue di MoonshotAI/kimi-code
- Copy template dari bagian "Step 5" di `track-d-marketplace-pr.md`

## 7. Discord Kimi

- Cari server Discord Kimi Code (biasanya ada link di README mereka)
- Post di channel #plugins atau #showcase:

```
Hey! Just shipped a Kimi Code plugin for Gitbank — 
a Web3 vault management tool for GitHub-native teams.

Install: /plugins install https://github.com/gitbankio/kimi-plugin

Connects to our MCP server on Base L2. 4 read-only tools: 
vault balance, transactions, project budget, installed repos.
Marketplace PR: <link>

Happy to answer questions!
```

---

## Status ringkasan

| Task | Who | Status |
|---|---|---|
| kimi-plugin repo live | done | https://github.com/gitbankio/kimi-plugin |
| mcp repo updated (Kimi section) | done | https://github.com/gitbankio/mcp |
| marketplace.json PR content | ready | `docs/kimi-pr/track-d-marketplace-pr.md` |
| docs PR content | ready | `docs/kimi-pr/track-e-docs-pr.md` |
| Install CLI + test | **YOU** | - |
| Submit PRs | **YOU** | - |
| Discord announce | **YOU** | - |
