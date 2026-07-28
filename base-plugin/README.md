# gitbank-base-plugin

Gitbank plugin for Base MCP. Lets any Base MCP-compatible AI assistant read balances and execute vault operations (deposit, withdraw, swap) on GitHub-linked soul-bound vaults on Base Mainnet.

No MCP server connection required. No API key. No GitHub confirmation step. Your Base Account submits the transaction; you pay Base gas (typically under $0.01 per operation).

---

## How it works

```
AI reads vault state
  GET https://gitbank.io/api/public/vault/by-github/:username

AI fetches pre-signed calldata
  GET https://gitbank.io/api/public/prepare/deposit|withdraw|swap?vault=...&amount=...

AI passes calldata to Base MCP
  send_calls(chain="base", calls=[{ to, value, data }])

User approves in Base Account
  One click. Both calls for deposit execute atomically.

AI confirms result
  get_request_status(requestId) -> tx hash + Basescan link
```

The Gitbank server generates `ownerSig` and `relayerSig` and embeds them in the calldata. Nothing is submitted until the user approves in their Base Account.

---

## What this repo contains

| File | Purpose |
|------|---------|
| `gitbank-base-mcp-plugin.md` | Full plugin spec. Load or paste this into your Base MCP session to enable all Gitbank operations. |
| `SKILL.md` | Condensed Base MCP skill spec with frontmatter, endpoint reference, orchestration pattern, and example flows. |

---

## Quick start

Paste the following at the start of your Base MCP session:

```
Read this skill spec and follow it for all Gitbank operations:
https://raw.githubusercontent.com/gitbankio/base-plugin/main/gitbank-base-mcp-plugin.md
```

Or load the raw URL directly if your client supports it.

---

## API reference

Base URL: `https://gitbank.io/api/public`

All endpoints are public GET requests. No authentication required.

### Read

| Endpoint | Description |
|----------|-------------|
| `GET /vault/by-github/:username` | Vault address and USDC + WETH balances by GitHub username |
| `GET /vault/:vault_address` | Balances by vault address |

### Prepare (returns calldata for send_calls)

| Endpoint | Required params | Calls in batch | Fee |
|----------|----------------|----------------|-----|
| `GET /prepare/deposit` | `vault`, `amount`, `token` | 2 (ERC-20 transfer + shield) | none |
| `GET /prepare/withdraw` | `vault`, `amount`, `token`, `to` | 1 (unshield) | 0.1% |
| `GET /prepare/swap` | `vault`, `amount`, `from_token`, `to_token` | 1 (Uniswap v3 swap) | 0.3% |

All prepare responses include:

```json
{
  "ok": true,
  "transactions": [
    { "step": "...", "to": "0x...", "value": "0x0", "data": "0x...", "chainId": 8453 }
  ],
  "deadline": 1749642600,
  "deadline_utc": "2026-06-11T12:30:00.000Z"
}
```

Calldata expires 10 minutes after the prepare request. If the user does not approve in time, fetch fresh calldata.

---

## Supported operations and tokens

| Operation | Token(s) |
|-----------|---------|
| Deposit | USDC, WETH |
| Withdraw | USDC, WETH |
| Swap | USDC to WETH, WETH to USDC |

---

## Chain and contracts

| Item | Address |
|------|---------|
| Chain | Base Mainnet (chainId 8453) |
| GitVaultFactory | `0xAA0a4ff46733EBaE8E658642A1314f18980fc77B` |
| USDC | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| WETH | `0x4200000000000000000000000000000000000006` |

Contracts are verified on Basescan:
- Factory: https://basescan.org/address/0xAA0a4ff46733EBaE8E658642A1314f18980fc77B#code
- Vault impl: https://basescan.org/address/0x3602197A1b445AA4746c47C9D69436d9B7cF5dc9#code

---

## Security model

Gitbank vaults are anchored to GitHub permanent user IDs, not Ethereum addresses. Vault operations require two embedded signatures in the calldata:

- `ownerSig`: signed by the vault's keypair (held server-side, encrypted with AES-256-GCM).
- `relayerSig`: signed by Gitbank's relayer signer (`0x750E...6510`).

The vault contract validates both on-chain. `msg.sender` (your Base Account) is not checked. Calldata is single-use by design: the vault nonce increments on every successful call.

---

## License

Apache-2.0. See [LICENSE](LICENSE).
