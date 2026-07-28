/**
 * gitstock.ts — GitBranchStockToken lifecycle management
 *
 * Responsibilities:
 *  1. getOrDeployGitStockToken  — lookup or deploy a gitStock receipt contract via factory
 *  2. mintGitStockOnRh          — mint soul-bound receipt to user's EOA wallet after buy
 *  3. burnGitStockOnRh          — burn soul-bound receipt from user's EOA wallet after sell
 *  4. preDeployAllGitStockTokens — deploy receipt contracts for all canonical tickers at startup
 *  5. verifyCanonicalTokenAddresses — call symbol()/decimals() on each canonical CA to confirm
 *
 * gitToken model:
 *   - ONE GitBranchStockToken per ticker (e.g. gitNVDA), SHARED across all users
 *   - Lives in each user's EOA wallet (ownerAddress) as a soul-bound balance
 *   - Factory.deployer  = DEPLOYER_PRIVATE_KEY   → can call deployStock()
 *   - Factory.minter    = RELAYER_SIGNING_KEY     → can call mint()/burn() on every gitStock token
 *   - The CANONICAL RH ERC-20 (NVDA at 0xd060…) lives INSIDE the vault
 *   - The GitBranchStockToken (gitNVDA at gitStockContracts table) is the receipt in the user's wallet
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  parseAbi,
  defineChain,
  type Address,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { db, gitStockContracts } from "@workspace/db";
import { eq, ne } from "drizzle-orm";
import { logger } from "./logger";
import { getAllTokens } from "./tokens";
import { getAsset } from "@workspace/rwa";

// ── Chain + RPC ────────────────────────────────────────────────────────────────

export const RH_CHAIN = defineChain({
  id: 4663,
  name: "Robinhood Network",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.mainnet.chain.robinhood.com"] } },
  blockExplorers: { default: { name: "Blockscout", url: "https://robinhoodchain.blockscout.com" } },
});

export function getRhRpcUrl(): string {
  return process.env["ROBINHOOD_RPC_URL"] ?? "https://rpc.mainnet.chain.robinhood.com";
}

// ── ABIs ──────────────────────────────────────────────────────────────────────

export const GIT_STOCK_FACTORY_ABI = parseAbi([
  "function deployStock(string calldata ticker, string calldata name, string calldata symbol) external returns (address token)",
  "function getStock(string calldata ticker) external view returns (address)",
]);

export const GIT_STOCK_TOKEN_ABI = parseAbi([
  "function mint(address to, uint256 amount) external",
  "function burn(address from, uint256 amount) external",
  "function balanceOf(address account) view returns (uint256)",
]);

const ERC20_MIN_ABI = parseAbi([
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function name() view returns (string)",
]);

const ZERO_ADDR = "0x0000000000000000000000000000000000000000";

// ── 1. getOrDeployGitStockToken ───────────────────────────────────────────────

/**
 * Return the GitBranchStockToken address for a ticker (gitNVDA, gitAAPL…).
 * Checks DB cache → on-chain factory → deploys if missing.
 * Returns null if RH_GIT_STOCK_FACTORY or DEPLOYER_PRIVATE_KEY is unset.
 */
export async function getOrDeployGitStockToken(
  ticker: string,
  assetName: string,
): Promise<Address | null> {
  const factoryAddress = (
    process.env["RH_GIT_STOCK_FACTORY"] ?? process.env["GIT_STOCK_FACTORY_ADDRESS"]
  ) as Address | undefined;
  if (!factoryAddress) return null;

  // Fast path: DB cache
  const dbRow = await db
    .select({ contractAddress: gitStockContracts.contractAddress })
    .from(gitStockContracts)
    .where(eq(gitStockContracts.ticker, ticker))
    .limit(1);
  if (dbRow[0]) return dbRow[0].contractAddress as Address;

  const pubClient = createPublicClient({ chain: RH_CHAIN, transport: http(getRhRpcUrl()) });

  // Check on-chain
  const onChainAddr = (await pubClient.readContract({
    address: factoryAddress,
    abi: GIT_STOCK_FACTORY_ABI,
    functionName: "getStock",
    args: [ticker],
  })) as Address;

  if (onChainAddr !== ZERO_ADDR) {
    await db
      .insert(gitStockContracts)
      .values({
        ticker,
        name:            `GitBranch ${assetName}`,
        symbol:          `git${ticker}`,
        contractAddress: onChainAddr,
        chainId:         4663,
      })
      .onConflictDoNothing();
    return onChainAddr;
  }

  // Deploy new — requires DEPLOYER_PRIVATE_KEY (factory onlyDeployer)
  const deployerPk = process.env["DEPLOYER_PRIVATE_KEY"] as Address | undefined;
  if (!deployerPk) return null;

  const deployer    = privateKeyToAccount(deployerPk);
  const walletClient = createWalletClient({
    account:   deployer,
    chain:     RH_CHAIN,
    transport: http(getRhRpcUrl()),
  });

  logger.info({ ticker, assetName }, "gitstock: deploying GitBranchStockToken via factory");

  const deployTxHash = await walletClient.writeContract({
    address:      factoryAddress,
    abi:          GIT_STOCK_FACTORY_ABI,
    functionName: "deployStock",
    args:         [ticker, `GitBranch ${assetName}`, `git${ticker}`],
  });

  const deployReceipt = await pubClient.waitForTransactionReceipt({ hash: deployTxHash });
  if (deployReceipt.status !== "success") {
    logger.error(
      { ticker, deployTxHash, status: deployReceipt.status },
      "gitstock: deployStock tx reverted — ticker may already be deployed with a different key",
    );
    return null;
  }

  // RH Chain RPC nodes can lag behind confirmed state — retry getStock() with backoff
  let newAddr: Address = ZERO_ADDR;
  for (let attempt = 1; attempt <= 8; attempt++) {
    await new Promise((r) => setTimeout(r, attempt * 500)); // 500ms, 1s, 1.5s … 4s
    newAddr = (await pubClient.readContract({
      address:      factoryAddress,
      abi:          GIT_STOCK_FACTORY_ABI,
      functionName: "getStock",
      args:         [ticker],
    })) as Address;
    if (newAddr !== ZERO_ADDR) break;
    logger.debug({ ticker, attempt }, "gitstock: getStock still zero — retrying");
  }

  if (newAddr === ZERO_ADDR) {
    logger.error(
      { ticker, deployTxHash },
      "gitstock: getStock returned zero after deploy + retries — skipping DB insert",
    );
    return null;
  }

  await db
    .insert(gitStockContracts)
    .values({
      ticker,
      name:            `GitBranch ${assetName}`,
      symbol:          `git${ticker}`,
      contractAddress: newAddr,
      deployTxHash,
      chainId:         4663,
    })
    .onConflictDoNothing();

  logger.info({ ticker, gitStockAddr: newAddr, deployTxHash }, "gitstock: deployed ✓");
  return newAddr;
}

// ── 2. mintGitStockOnRh ───────────────────────────────────────────────────────

/**
 * Mint gitStock receipt tokens to the user's EOA wallet after a successful vault buy.
 * Uses RELAYER_SIGNING_KEY (the factory's `minter`).
 * Non-throwing — logs errors, returns null on failure.
 */
export async function mintGitStockOnRh(
  ticker:       string,
  ownerAddress: Address,
  amount:       bigint,
): Promise<Address | null> {
  if (!ownerAddress || amount === 0n) return null;

  const relayerKey = process.env["RELAYER_SIGNING_KEY"] as Address | undefined;
  if (!relayerKey) {
    logger.warn({ ticker }, "mintGitStockOnRh: RELAYER_SIGNING_KEY not set — skipping");
    return null;
  }

  // Resolve gitStock contract from DB
  const dbRow = await db
    .select({ contractAddress: gitStockContracts.contractAddress })
    .from(gitStockContracts)
    .where(eq(gitStockContracts.ticker, ticker))
    .limit(1);

  if (!dbRow[0]) {
    logger.warn({ ticker }, "mintGitStockOnRh: gitStock contract not in DB — skipping");
    return null;
  }

  const gitStockAddr = dbRow[0].contractAddress as Address;
  const relayer      = privateKeyToAccount(relayerKey);
  const pubClient    = createPublicClient({ chain: RH_CHAIN, transport: http(getRhRpcUrl()) });
  const walletClient = createWalletClient({
    account:   relayer,
    chain:     RH_CHAIN,
    transport: http(getRhRpcUrl()),
  });

  try {
    const txHash = await walletClient.writeContract({
      address:      gitStockAddr,
      abi:          GIT_STOCK_TOKEN_ABI,
      functionName: "mint",
      args:         [ownerAddress, amount],
    });
    await pubClient.waitForTransactionReceipt({ hash: txHash });
    logger.info(
      { ticker, ownerAddress, amount: amount.toString(), txHash },
      "mintGitStockOnRh: ✓",
    );
    return txHash;
  } catch (err) {
    logger.error({ err, ticker, ownerAddress }, "mintGitStockOnRh: failed");
    return null;
  }
}

// ── 3. burnGitStockOnRh ───────────────────────────────────────────────────────

/**
 * Burn gitStock receipt tokens from the user's EOA wallet after a successful vault sell.
 * Uses RELAYER_SIGNING_KEY (the factory's `minter`).
 * Non-throwing — logs errors, returns null on failure.
 */
export async function burnGitStockOnRh(
  ticker:       string,
  ownerAddress: Address,
  amount:       bigint,
): Promise<Address | null> {
  if (!ownerAddress || amount === 0n) return null;

  const relayerKey = process.env["RELAYER_SIGNING_KEY"] as Address | undefined;
  if (!relayerKey) {
    logger.warn({ ticker }, "burnGitStockOnRh: RELAYER_SIGNING_KEY not set — skipping");
    return null;
  }

  const dbRow = await db
    .select({ contractAddress: gitStockContracts.contractAddress })
    .from(gitStockContracts)
    .where(eq(gitStockContracts.ticker, ticker))
    .limit(1);

  if (!dbRow[0]) {
    logger.warn({ ticker }, "burnGitStockOnRh: gitStock contract not in DB — skipping");
    return null;
  }

  const gitStockAddr = dbRow[0].contractAddress as Address;
  const relayer      = privateKeyToAccount(relayerKey);
  const pubClient    = createPublicClient({ chain: RH_CHAIN, transport: http(getRhRpcUrl()) });
  const walletClient = createWalletClient({
    account:   relayer,
    chain:     RH_CHAIN,
    transport: http(getRhRpcUrl()),
  });

  try {
    const txHash = await walletClient.writeContract({
      address:      gitStockAddr,
      abi:          GIT_STOCK_TOKEN_ABI,
      functionName: "burn",
      args:         [ownerAddress, amount],
    });
    await pubClient.waitForTransactionReceipt({ hash: txHash });
    logger.info(
      { ticker, ownerAddress, amount: amount.toString(), txHash },
      "burnGitStockOnRh: ✓",
    );
    return txHash;
  } catch (err) {
    logger.error({ err, ticker, ownerAddress }, "burnGitStockOnRh: failed");
    return null;
  }
}

// ── 4. preDeployAllGitStockTokens ─────────────────────────────────────────────

/**
 * Pre-deploy GitBranchStockToken receipt contracts for every stock token in tokens.ts.
 * Idempotent: skips tokens already in DB or on-chain.
 * Called at server startup — runs in background, does not block server start.
 */
export async function preDeployAllGitStockTokens(): Promise<void> {
  const stockTokens = getAllTokens().filter(
    (t) => t.symbol !== "WETH" && t.symbol !== "USDG",
  );

  if (!process.env["RH_GIT_STOCK_FACTORY"] && !process.env["GIT_STOCK_FACTORY_ADDRESS"]) {
    logger.warn("gitstock-seed: RH_GIT_STOCK_FACTORY not set — skipping gitStock pre-deploy");
    return;
  }
  if (!process.env["DEPLOYER_PRIVATE_KEY"]) {
    logger.warn("gitstock-seed: DEPLOYER_PRIVATE_KEY not set — skipping gitStock pre-deploy");
    return;
  }

  // Clean up any zero-address entries left by previous runs (RPC sync lag artifact)
  const zeroAddr = "0x0000000000000000000000000000000000000000";
  const deleted = await db
    .delete(gitStockContracts)
    .where(eq(gitStockContracts.contractAddress, zeroAddr));
  if ((deleted as { rowCount?: number }).rowCount) {
    logger.warn(
      { deleted: (deleted as { rowCount?: number }).rowCount },
      "gitstock-seed: cleared stale zero-address entries from git_stock_contracts",
    );
  }

  logger.info({ count: stockTokens.length }, "gitstock-seed: starting gitStock pre-deploy");

  let deployed = 0, existed = 0, failed = 0;

  for (const token of stockTokens) {
    try {
      let assetName = token.symbol;
      try { assetName = getAsset(token.symbol).name; } catch { /* use ticker as fallback */ }

      // Check DB first to avoid unnecessary on-chain calls
      const dbRow = await db
        .select({ contractAddress: gitStockContracts.contractAddress })
        .from(gitStockContracts)
        .where(eq(gitStockContracts.ticker, token.symbol))
        .limit(1);

      if (dbRow[0]) {
        logger.debug({ ticker: token.symbol, addr: dbRow[0].contractAddress }, "gitstock-seed: already in DB");
        existed++;
        continue;
      }

      const addr = await getOrDeployGitStockToken(token.symbol, assetName);
      if (addr) {
        deployed++;
        logger.info(
          { ticker: token.symbol, gitStockAddr: addr },
          "gitstock-seed: ✓ deployed/found on-chain",
        );
      } else {
        failed++;
        logger.warn({ ticker: token.symbol }, "gitstock-seed: returned null");
      }
    } catch (err) {
      failed++;
      logger.error({ err, ticker: token.symbol }, "gitstock-seed: error");
    }
  }

  logger.info(
    { deployed, existed, failed, total: stockTokens.length },
    "gitstock-seed: pre-deploy complete",
  );
}

// ── 5. verifyCanonicalTokenAddresses ──────────────────────────────────────────

/**
 * Verify every canonical RH Chain ERC-20 address in tokens.ts by calling symbol() + decimals()
 * on-chain.  Logs PASS / FAIL for each.  Also checks for mismatches with lib/rwa registry.
 * Called at server startup — does not block.
 */
export async function verifyCanonicalTokenAddresses(): Promise<void> {
  const allTokens = getAllTokens();
  const pubClient  = createPublicClient({ chain: RH_CHAIN, transport: http(getRhRpcUrl()) });

  logger.info({ count: allTokens.length }, "gitstock-verify: checking canonical token CAs on RH Chain");

  // Cross-check with lib/rwa registry
  let registryMismatches: string[] = [];
  try {
    const { RH_REGISTRY } = await import("@workspace/rwa");
    for (const token of allTokens) {
      if (token.symbol === "WETH" || token.symbol === "USDG") continue;
      const reg = RH_REGISTRY[token.symbol];
      if (!reg) continue;
      if (reg.address.toLowerCase() !== token.address.toLowerCase()) {
        registryMismatches.push(
          `${token.symbol}: tokens.ts=${token.address}  registry.ts=${reg.address}`,
        );
      }
    }
  } catch { /* registry import not available */ }

  if (registryMismatches.length > 0) {
    logger.warn(
      { mismatches: registryMismatches },
      `gitstock-verify: ⚠️ ${registryMismatches.length} CA(s) differ between tokens.ts and lib/rwa registry — verify on-chain which is correct`,
    );
  }

  // On-chain symbol() / decimals() check
  let pass = 0, fail = 0;
  const results = await Promise.allSettled(
    allTokens.map(async (token) => {
      const [onChainSymbol, onChainDecimals] = await Promise.all([
        pubClient.readContract({ address: token.address, abi: ERC20_MIN_ABI, functionName: "symbol" }) as Promise<string>,
        pubClient.readContract({ address: token.address, abi: ERC20_MIN_ABI, functionName: "decimals" }) as Promise<number>,
      ]);
      return { token, onChainSymbol, onChainDecimals };
    }),
  );

  for (const res of results) {
    if (res.status === "rejected") {
      const token = allTokens[results.indexOf(res)]!;
      logger.error(
        { ticker: token.symbol, addr: token.address, err: res.reason },
        "gitstock-verify: ✗ FAILED — not a valid ERC-20 on RH Chain",
      );
      fail++;
      continue;
    }

    const { token, onChainSymbol, onChainDecimals } = res.value;
    const expectedDecimals = token.symbol === "USDG" ? 6 : 18;
    const decOk = onChainDecimals === expectedDecimals;

    if (!decOk) {
      logger.warn(
        {
          ticker: token.symbol,
          addr: token.address,
          onChainSymbol,
          expectedDecimals,
          actualDecimals: onChainDecimals,
        },
        "gitstock-verify: ⚠️ decimals mismatch",
      );
      fail++;
    } else {
      logger.info(
        { ticker: token.symbol, addr: token.address, onChainSymbol, decimals: onChainDecimals },
        "gitstock-verify: ✓",
      );
      pass++;
    }
  }

  if (fail > 0) {
    logger.warn(
      { pass, fail },
      "gitstock-verify: some CAs failed — check logs above and update tokens.ts if wrong",
    );
  } else {
    logger.info({ pass }, "gitstock-verify: all canonical token CAs verified ✓");
  }
}
