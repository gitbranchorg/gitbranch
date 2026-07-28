import {
  createPublicClient,
  createWalletClient,
  http,
  fallback,
  parseAbi,
  encodeFunctionData,
  encodeAbiParameters,
  keccak256,
  encodePacked,
  type Hash,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { defineChain } from "viem";
import { randomBytes } from "crypto";
import { decryptPrivateKey } from "./key-engine";
import { logger } from "./logger";

// Robinhood Network — chain ID 4663
const robinhoodNetwork = defineChain({
  id: 4663,
  name: "Robinhood Network",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.mainnet.chain.robinhood.com"] },
  },
  blockExplorers: {
    default: { name: "Blockscout", url: "https://robinhoodchain.blockscout.com" },
  },
});

const CHAIN = robinhoodNetwork;

// Primary RPC from env, with public Robinhood Network RPC as fallback.
const PRIMARY_RPC = process.env["ROBINHOOD_RPC_URL"];

const PUBLICNODE_RPCS: string[] = []; // No publicnode for Robinhood Network yet

const FALLBACK_RPCS = ["https://rpc.mainnet.chain.robinhood.com"];

const rpcTransports = [
  ...PUBLICNODE_RPCS.map(url => http(url)),
  ...(PRIMARY_RPC ? [http(PRIMARY_RPC)] : []),
  ...FALLBACK_RPCS.map(url => http(url)),
];

const sendRpcTransports = rpcTransports;

export const publicClient = createPublicClient({
  chain: CHAIN,
  transport: fallback(rpcTransports),
});

export const FACTORY_ADDRESS = (process.env["GIT_VAULT_FACTORY_ADDRESS"] ?? "") as Address;

// ABI fragments -- only what the Relayer needs to call
export const FACTORY_ABI = parseAbi([
  "function createGitVault(uint256 githubUserId, address ownerAddress) returns (address vault)",
  "function getVaultByGithubId(uint256 githubUserId) view returns (address)",
  "function hasVault(uint256 githubUserId) view returns (bool)",
]);

export const VAULT_ABI = parseAbi([
  // Meta-tx signatures: deployer submits, owner signs intent, relayer authorizes
  "function gitShield(address tokenAddress, uint256 amount, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function gitUnshield(address tokenAddress, uint256 amount, address destination, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function gitSwap(address tokenIn, address tokenOut, uint256 amountIn, uint256 minAmountOut, address dexRouter, bytes routerData, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function initTransfer(bytes32 initHash, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function finalizeTransfer(address tokenAddress, address to, uint256 amount, uint256 expectedNonce, uint256 initNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function createProject(uint256 projectId, address token, uint256 totalBudget, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function assignTaskBounty(uint256 projectId, uint256 issueId, address contributorVault, uint256 amount, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function executeBountyPayout(uint256 issueId, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function reclaimBounty(uint256 issueId, uint256 expectedNonce, uint256 deadline, bytes ownerSig, bytes relayerSig) external",
  "function nonce() view returns (uint256)",
  "function owner() view returns (address)",
  "function githubUserId() view returns (uint256)",
  "function getGitTokenAddress(address tokenAddress) view returns (address)",
  "function getGitLockedBalance(address tokenAddress) view returns (uint256)",
  "function getAvailableDeposit(address tokenAddress) view returns (uint256)",
  "function getProjectAvailableBudget(uint256 projectId) view returns (uint256)",
]);

export interface TxResult {
  txHash: Hash;
  status: "pending" | "confirmed" | "failed";
  blockNumber?: bigint;
}

// ── Deployer wallet (pays all gas) ───────────────────────────────────────────

function getDeployerAccount() {
  const pk = process.env["DEPLOYER_PRIVATE_KEY"];
  if (!pk) throw new Error("DEPLOYER_PRIVATE_KEY is not set");
  return privateKeyToAccount(pk as Hex);
}

/**
 * Submit a transaction from the deployer wallet.
 * All vault operations and vault deployments go through this path.
 * The user's execution keypair (ownerAddress) only signs intent off-chain.
 */
// EIP-1559 gas floors on Base mainnet (typical baseFee = 0.001-0.01 gwei)
const MIN_PRIORITY_FEE = 100_000_000n; // 0.1 gwei tip — generous enough to be picked up quickly
const MIN_MAX_FEE    = 200_000_000n; // 0.2 gwei maxFee floor

async function sendTxFromDeployer(
  to: Address,
  data: Hex,
  retries = 3,
  value?: bigint,
): Promise<TxResult> {
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const account = getDeployerAccount();
      const walletClient = createWalletClient({
        account,
        chain: CHAIN,
        transport: fallback(sendRpcTransports),
      });

      // Always read fresh nonce from "pending" tag so replacement txs use correct nonce.
      const nonce = await publicClient.getTransactionCount({ address: account.address, blockTag: "pending" });

      const gasEstimate = await publicClient.estimateGas({ account: account.address, to, data, ...(value ? { value } : {}) });
      const gasLimit = (gasEstimate * 130n) / 100n; // +30% buffer

      // EIP-1559 type-2 transaction — Base canonical chain prefers this over legacy type-0.
      // Scale both priority fee and maxFee with each retry attempt.
      const feeMultiplier = BigInt(100 + attempt * 50); // +50% per retry
      const priorityFee = (MIN_PRIORITY_FEE * feeMultiplier) / 100n;
      // maxFeePerGas = 2× baseFee + priorityFee gives comfortable headroom for block inclusion.
      const latestBlock = await publicClient.getBlock({ blockTag: "latest" });
      const baseFee = latestBlock.baseFeePerGas ?? 1_000_000n;
      const maxFeePerGas = (baseFee * 2n) + priorityFee < MIN_MAX_FEE
        ? MIN_MAX_FEE + priorityFee
        : (baseFee * 2n) + priorityFee;

      const txHash = await walletClient.sendTransaction({
        to, data, gas: gasLimit, nonce,
        maxFeePerGas,
        maxPriorityFeePerGas: priorityFee,
        ...(value ? { value } : {}),
      });

      logger.info(
        { txHash, attempt, maxFeePerGas: maxFeePerGas.toString(), priorityFee: priorityFee.toString(), nonce },
        "Transaction submitted from deployer (EIP-1559)"
      );
      return { txHash, status: "pending" };
    } catch (err) {
      lastError = err;
      logger.warn({ err, attempt }, "Deployer transaction attempt failed");
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
  }

  throw lastError;
}

// ── Owner signing (intent only, no gas) ──────────────────────────────────────

/**
 * Sign a hash with the owner's encrypted execution keypair.
 * The owner never submits transactions -- only signs intent.
 */
async function generateOwnerSig(encryptedPk: string, hash: Hex): Promise<Hex> {
  const pk = decryptPrivateKey(encryptedPk);
  const signer = privateKeyToAccount(pk as Hex);
  return signer.signMessage({ message: { raw: hash } });
}

// ── Relayer signing ──────────────────────────────────────────────────────────

/**
 * Generate a short-lived ECDSA authorization signature for a vault operation.
 * Hash: keccak256(abi.encodePacked(vaultAddress, githubUserId, deadline))
 * Mirrors the requireRelayerAuth modifier in GitBranchVault.sol.
 */
async function generateRelayerSig(
  vaultAddress: Address,
  githubUserId: bigint,
  deadline: bigint,
): Promise<Hex> {
  const key = process.env["RELAYER_SIGNING_KEY"];
  if (!key) throw new Error("RELAYER_SIGNING_KEY is not set");
  const signer = privateKeyToAccount(key as Hex);
  const hash = keccak256(encodePacked(
    ["address", "uint256", "uint256"],
    [vaultAddress, githubUserId, deadline],
  ));
  return signer.signMessage({ message: { raw: hash } });
}

/**
 * Call a vault function via the deployer wallet.
 * Owner signs intent (ownerSig), relayer authorizes (relayerSig), deployer pays gas.
 *
 * ownerSig hash rules (mirrors GitBranchVault.sol modifiers):
 *   - gitUnshield: keccak256(vault, githubUserId, destination, nonce, deadline) -- destination bound!
 *   - initTransfer: keccak256(vault, githubUserId, initHash, deadline)
 *   - all others: keccak256(vault, githubUserId, nonce, deadline)
 *
 * args layout (before appending deadline, ownerSig, relayerSig):
 *   gitShield:        [token, amount, nonce]
 *   gitUnshield:      [token, amount, destination, nonce]
 *   gitSwap:          [tokenIn, tokenOut, amountIn, minOut, router, routerData, nonce]
 *   initTransfer:     [initHash]
 *   finalizeTransfer: [token, to, amount, nonce, initNonce]
 *   createProject:    [projectId, token, budget, nonce]
 *   assignTaskBounty: [projectId, issueId, contributorVault, amount, nonce]
 *   executeBountyPayout: [issueId, nonce]
 *   reclaimBounty:    [issueId, nonce]
 */
export async function callVault(
  encryptedPk: string,
  vaultAddress: Address,
  githubUserId: bigint,
  functionName: string,
  args: readonly unknown[],
): Promise<TxResult> {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 300); // 5-minute window

  // Build ownerSig hash based on function type
  let ownerSigHash: Hex;

  if (functionName === "initTransfer") {
    // ownerSig covers initHash (args[0]) instead of nonce
    const initHash = args[0] as Hex;
    ownerSigHash = keccak256(encodePacked(
      ["address", "uint256", "bytes32", "uint256"],
      [vaultAddress, githubUserId, initHash, deadline],
    ));
  } else if (functionName === "gitUnshield") {
    // destination (args[2]) is bound in hash to prevent fund redirection
    const destination = args[2] as Address;
    const nonce = args[3] as bigint;
    ownerSigHash = keccak256(encodePacked(
      ["address", "uint256", "address", "uint256", "uint256"],
      [vaultAddress, githubUserId, destination, nonce, deadline],
    ));
  } else {
    // Generic nonce-based: nonce is the last arg
    const nonce = args[args.length - 1] as bigint;
    ownerSigHash = keccak256(encodePacked(
      ["address", "uint256", "uint256", "uint256"],
      [vaultAddress, githubUserId, nonce, deadline],
    ));
  }

  const [ownerSig, relayerSig] = await Promise.all([
    generateOwnerSig(encryptedPk, ownerSigHash),
    generateRelayerSig(vaultAddress, githubUserId, deadline),
  ]);

  const data = encodeFunctionData({
    abi: VAULT_ABI,
    functionName: functionName as never,
    args: [...args, deadline, ownerSig, relayerSig] as never,
  });

  return sendTxFromDeployer(vaultAddress, data);
}

/**
 * Build signed calldata for a vault function WITHOUT submitting.
 * Returns the ABI-encoded calldata and deadline so callers can pass it
 * to Base MCP send_calls (user pays gas) instead of the deployer.
 *
 * Same signature logic as callVault -- see that function for hash rules.
 */
export async function prepareVaultCalldata(
  encryptedPk: string,
  vaultAddress: Address,
  githubUserId: bigint,
  functionName: string,
  args: readonly unknown[],
  deadlineSeconds = 600,
): Promise<{ data: Hex; deadline: bigint }> {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + deadlineSeconds);

  let ownerSigHash: Hex;
  if (functionName === "gitUnshield") {
    const destination = args[2] as Address;
    const nonce = args[3] as bigint;
    ownerSigHash = keccak256(encodePacked(
      ["address", "uint256", "address", "uint256", "uint256"],
      [vaultAddress, githubUserId, destination, nonce, deadline],
    ));
  } else {
    const nonce = args[args.length - 1] as bigint;
    ownerSigHash = keccak256(encodePacked(
      ["address", "uint256", "uint256", "uint256"],
      [vaultAddress, githubUserId, nonce, deadline],
    ));
  }

  const [ownerSig, relayerSig] = await Promise.all([
    generateOwnerSig(encryptedPk, ownerSigHash),
    generateRelayerSig(vaultAddress, githubUserId, deadline),
  ]);

  const data = encodeFunctionData({
    abi: VAULT_ABI,
    functionName: functionName as never,
    args: [...args, deadline, ownerSig, relayerSig] as never,
  });

  return { data, deadline };
}

/**
 * Deploy a new GitBranchVault clone for the given GitHub user ID.
 * Deployer pays gas; ownerAddress is passed explicitly (meta-tx model).
 */
export async function deployVault(
  encryptedPk: string,
  githubUserId: bigint,
  ownerAddress: Address,
): Promise<TxResult> {
  const data = encodeFunctionData({
    abi: FACTORY_ABI,
    functionName: "createGitVault",
    args: [githubUserId, ownerAddress],
  });
  // encryptedPk unused here (deployer pays), but kept in signature for API consistency
  void encryptedPk;
  return sendTxFromDeployer(FACTORY_ADDRESS, data);
}

/**
 * Lock ERC-20 tokens that have been sent to the vault address.
 * No approve needed -- gitShield uses balance-based detection.
 */
export async function lockDeposit(
  encryptedPk: string,
  vaultAddress: Address,
  githubUserId: bigint,
  tokenAddress: Address,
  amount: bigint,
  nonce: bigint,
): Promise<TxResult> {
  return callVault(encryptedPk, vaultAddress, githubUserId, "gitShield", [tokenAddress, amount, nonce]);
}

/**
 * ERC-20 ETH sentinel — passed as the `tokenAddress` argument to gitShield/gitUnshield
 * when the asset being locked/unlocked is native ETH.
 * Mirrors the ETH_SENTINEL constant in GitBranchVault.sol.
 */
export const ETH_SENTINEL = "0xEeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE" as Address;

/**
 * Lock native ETH that has already been sent to the vault (via receive()).
 * Calls gitShield with ETH_SENTINEL so the vault records the locked ETH balance.
 */
export async function lockEthDeposit(
  encryptedPk: string,
  vaultAddress: Address,
  githubUserId: bigint,
  amount: bigint,
  nonce: bigint,
): Promise<TxResult> {
  return callVault(encryptedPk, vaultAddress, githubUserId, "gitShield", [ETH_SENTINEL, amount, nonce]);
}

/**
 * Withdraw native ETH from the vault to `destination`.
 * Calls gitUnshield with ETH_SENTINEL; the vault transfers ETH via `call{value}`.
 */
export async function withdrawEth(
  encryptedPk: string,
  vaultAddress: Address,
  githubUserId: bigint,
  amount: bigint,
  destination: Address,
  nonce: bigint,
): Promise<TxResult> {
  return callVault(encryptedPk, vaultAddress, githubUserId, "gitUnshield", [ETH_SENTINEL, amount, destination, nonce]);
}

// ── ERC-20 helpers ────────────────────────────────────────────────────────────

const ERC20_BALANCE_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export async function readErc20Balance(tokenAddress: Address, account: Address): Promise<bigint> {
  return publicClient.readContract({
    address: tokenAddress,
    abi: ERC20_BALANCE_ABI,
    functionName: "balanceOf",
    args: [account],
  }) as Promise<bigint>;
}

export async function readVaultNonce(vaultAddress: Address): Promise<bigint> {
  return publicClient.readContract({
    address: vaultAddress,
    abi: VAULT_ABI,
    functionName: "nonce",
  }) as Promise<bigint>;
}

export async function readVaultBalance(
  vaultAddress: Address,
  tokenAddress: Address,
): Promise<bigint> {
  return publicClient.readContract({
    address: vaultAddress,
    abi: VAULT_ABI,
    functionName: "getGitLockedBalance",
    args: [tokenAddress],
  }) as Promise<bigint>;
}

/**
 * Available amount of ERC-20 tokens sitting in the vault waiting to be shielded.
 * Equals vault.balanceOf(token) minus already-locked collateral.
 */
export async function readVaultAvailableDeposit(
  vaultAddress: Address,
  tokenAddress: Address,
): Promise<bigint> {
  return publicClient.readContract({
    address: vaultAddress,
    abi: VAULT_ABI,
    functionName: "getAvailableDeposit",
    args: [tokenAddress],
  }) as Promise<bigint>;
}

export async function getVaultByGithubId(githubUserId: bigint): Promise<Address> {
  return publicClient.readContract({
    address: FACTORY_ADDRESS,
    abi: FACTORY_ABI,
    functionName: "getVaultByGithubId",
    args: [githubUserId],
  }) as Promise<Address>;
}

// ── DEX helpers ───────────────────────────────────────────────────────────────

/** Convert human-readable token amount to on-chain units (wei). */
export function toTokenUnits(amount: number, decimals: number): bigint {
  return BigInt(Math.round(amount * 10 ** decimals));
}

/**
 * Mirror GitBranchVault._collectFee for FEE_BPS = 25 (0.25% flat on all operations).
 * MINIMUM_FEE = 1e5 (0.1 USDG in 6-decimal units).
 */
export function computeSwapNetAmount(grossAmount: bigint): bigint {
  const FEE_BPS         = 25n;
  const BPS_DENOMINATOR = 10_000n;
  const MINIMUM_FEE     = 100_000n; // 1e5 — matches GitBranchVault constant
  let fee = (grossAmount * FEE_BPS) / BPS_DENOMINATOR;
  if (fee < MINIMUM_FEE) fee = MINIMUM_FEE;
  return grossAmount - fee;
}

/**
 * Compute gross gitUnshield/gitUnshieldETH amount needed so that the NET amount
 * received by the destination equals `netRequired`.
 *
 * GitBranchVault._collectFee (FEE_BPS = 25, 0.25%):
 *   fee  = max(gross * 25 / 10000, MINIMUM_FEE)  where MINIMUM_FEE = 100_000
 *   net  = gross - fee
 */
export function computeUnshieldGrossForNet(netRequired: bigint): bigint {
  const FEE_BPS         = 25n;
  const BPS_DENOMINATOR = 10_000n;
  const MINIMUM_FEE     = 100_000n;

  const grossWithMinFee = netRequired + MINIMUM_FEE;
  const feeFromBps      = (grossWithMinFee * FEE_BPS) / BPS_DENOMINATOR;
  if (feeFromBps < MINIMUM_FEE) {
    return grossWithMinFee; // minimum fee branch
  }
  // BPS branch: gross = ceil(net * 10000 / (10000 - 25))
  const denominator = BPS_DENOMINATOR - FEE_BPS; // 9975
  return (netRequired * BPS_DENOMINATOR + denominator - 1n) / denominator;
}

// ── x402 payment helpers ──────────────────────────────────────────────────────

/**
 * Build the (dexRouter, routerData) tuple for a gitSwap vault call.
 * Delegates to 0x Swap API v2 via @workspace/rh-swap.
 *
 * Note: the extra `poolInfo` parameter is kept for call-site compatibility with
 * the old Clanker/Uniswap path — it is ignored on Robinhood Chain.
 */
export async function buildSwapRouterData(
  tokenIn: Address,
  tokenOut: Address,
  amountIn: bigint,
  taker: Address,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _poolInfo?: any,
): Promise<{ routerAddress: Address; routerData: `0x${string}`; minAmountOut: bigint }> {
  const { getSwapQuote } = await import("@workspace/rh-swap");
  const quote = await getSwapQuote({ sellToken: tokenIn, buyToken: tokenOut, sellAmount: amountIn, taker });
  return {
    routerAddress: quote.routerAddress,
    routerData:    quote.routerData,
    minAmountOut:  quote.minBuyAmount,
  };
}

// ── x402 payment helpers ──────────────────────────────────────────────────────

export interface X402PaymentOption {
  scheme: string;
  network: string;
  maxAmountRequired: string;
  /** Full resource field from the top-level 402 body (string URL or object). */
  resource: unknown;
  description?: string;
  mimeType?: string;
  payTo: Address;
  maxTimeoutSeconds: number;
  asset: string;
  extra?: { name?: string; version?: string };
  /** HTTP method to use when retrying the request with X-PAYMENT header. */
  probeMethod: "GET" | "POST";
  /** Body to include on POST retry (from extensions.bazaar.info.input.body). */
  retryBody?: unknown;
}

// USDG contract address on Robinhood Chain (4663, lowercase for comparison)
const USDC_ADDRESSES = new Set([
  "0x5fc5360d0400a0fd4f2af552add042d716f1d168", // USDG on Robinhood Chain
]);

/** Attempt a single probe; returns the Response or null if not reached. */
async function probeOnce(url: string, method: "GET" | "POST"): Promise<Response | null> {
  try {
    return await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "POST" ? "{}" : undefined,
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return null;
  }
}

/**
 * Probe a URL for x402 payment requirements.
 * Tries GET first; if it does not return 402 (e.g. POST-only endpoints like Exa),
 * retries with POST. Normalises the `amount` alias used by some providers (Exa)
 * to the standard `maxAmountRequired` field.
 *
 * Returns null if neither probe returns 402 with a parseable PAYMENT-REQUIRED header.
 * Throws if the URL is completely unreachable.
 */
export async function fetchX402Requirements(url: string): Promise<X402PaymentOption | null> {
  // Try GET, then POST as fallback.
  let res: Response | null = null;
  let probeMethod: "GET" | "POST" = "GET";

  try {
    // Probe GET and POST in parallel.
    // Some endpoints (e.g. Nansen) return 402 for both GET and POST probes but
    // only accept POST for the actual data request. The bazaar.method field in
    // the POST probe's PAYMENT-REQUIRED header is the authoritative signal.
    // We therefore prefer the POST probe when both return 402 and the POST
    // bazaar.method is "POST".
    const [getRes, postRes] = await Promise.all([
      fetch(url, { method: "GET", signal: AbortSignal.timeout(10_000) }).catch(() => null),
      probeOnce(url, "POST"),
    ]);

    const getIs402  = getRes?.status === 402;
    const postIs402 = postRes?.status === 402;

    if (getIs402 && postIs402) {
      // Both return 402 — inspect the POST probe's bazaar.method to decide.
      const postRaw = postRes!.headers.get("PAYMENT-REQUIRED") ?? postRes!.headers.get("X-PAYMENT-REQUIRED");
      let postBazaarMethod: string | undefined;
      if (postRaw) {
        try {
          const postDecoded = JSON.parse(Buffer.from(postRaw, "base64").toString("utf-8")) as {
            extensions?: { bazaar?: { info?: { input?: { method?: string } } } };
          };
          postBazaarMethod = postDecoded?.extensions?.bazaar?.info?.input?.method;
        } catch { /* ignore */ }
      }
      // Prefer POST probe when it explicitly says the retry method is POST.
      if (postBazaarMethod === "POST") {
        res = postRes!;
        probeMethod = "POST";
      } else {
        res = getRes!;
        probeMethod = "GET";
      }
    } else if (postIs402) {
      res = postRes!;
      probeMethod = "POST";
    } else if (getIs402) {
      res = getRes!;
      probeMethod = "GET";
    }
  } catch (err) {
    throw new Error(`Could not reach ${url}: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!res || res.status !== 402) return null;

  // x402 V2 uses PAYMENT-REQUIRED header; V1 used X-PAYMENT-REQUIRED
  const raw = res.headers.get("PAYMENT-REQUIRED") ?? res.headers.get("X-PAYMENT-REQUIRED");
  if (!raw) return null;

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(raw, "base64").toString("utf-8"));
  } catch {
    return null;
  }

  // V2 shape: { accepts: [...] }  |  V1 shape: the option object itself
  const accepts = (decoded as { accepts?: unknown[] }).accepts;
  const rawCandidates: unknown[] = Array.isArray(accepts) && accepts.length > 0
    ? accepts
    : [decoded];

  // Normalise candidates: some providers use `amount` instead of `maxAmountRequired` (Exa v2).
  // Also extract retry method + body from bazaar extensions when present.
  const extensions = (decoded as { extensions?: { bazaar?: { info?: { input?: { method?: string; body?: unknown } } } } }).extensions;
  const bazaarMethod = extensions?.bazaar?.info?.input?.method;
  const rawBazaarBody = extensions?.bazaar?.info?.input?.body;
  // Clean bazaar body: remove deprecated fields that conflict with preferred ones.
  // Nansen's bazaar example includes both `timeframe` and `date` but rejects both together.
  // `date` is explicitly deprecated in their schema — strip it when `timeframe` is present.
  let bazaarBody = rawBazaarBody;
  if (bazaarBody && typeof bazaarBody === "object" && !Array.isArray(bazaarBody)) {
    const b = bazaarBody as Record<string, unknown>;
    if (b["timeframe"] !== undefined && b["date"] !== undefined) {
      const { date: _removed, ...cleaned } = b;
      void _removed;
      bazaarBody = cleaned;
    }
  }
  const retryMethod: "GET" | "POST" = bazaarMethod === "POST" ? "POST" : probeMethod;

  // x402 v2: resource is at top-level of decoded body (not inside each accepts item)
  const topLevelResource = (decoded as { resource?: unknown }).resource;

  const candidates: X402PaymentOption[] = rawCandidates.map((c) => {
    const raw = c as Record<string, unknown>;
    return {
      ...raw,
      // Normalise amount aliases → maxAmountRequired
      maxAmountRequired: String(raw["maxAmountRequired"] ?? raw["amount"] ?? "0"),
      // Propagate top-level resource to each candidate (v2: { url, description, mimeType } or string)
      resource: raw["resource"] ?? topLevelResource,
      probeMethod: retryMethod,
      retryBody:   bazaarBody ?? undefined,
    } as X402PaymentOption;
  });

  // Prefer Robinhood Network (eip155:4663) + USDG
  const robinhoodUSDG = candidates.find((c) =>
    c.network?.includes("4663") &&
    USDC_ADDRESSES.has((c.asset ?? "").toLowerCase()),
  );
  const anyRobinhood = candidates.find((c) => c.network?.includes("4663"));

  return robinhoodUSDG ?? anyRobinhood ?? candidates[0] ?? null;
}

/**
 * Convert x402 atomic amount string to human-readable USDG amount.
 * USDG has 6 decimals.
 */
export function x402AtomicToHuman(atomic: string, decimals = 6): number {
  return Number(atomic) / 10 ** decimals;
}

// ── x402 EIP-3009 signing + request helpers ──────────────────────────────────

/** Return the deployer EOA address (used as intermediate payer for x402 flows). */
export function getDeployerAddress(): Address {
  return getDeployerAccount().address;
}

/**
 * Wait for a transaction to be included in a block.
 * Throws if the tx reverts or is not found within timeoutMs.
 */
export async function waitForTxConfirmation(
  txHash: Hash,
  timeoutMs = 60_000,
): Promise<void> {
  await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: timeoutMs });
}

export interface X402PaymentPayload {
  x402Version: number;
  /** x402 v2: resource field from the 402 body (string URL or { url, description, mimeType }) */
  resource?: unknown;
  /** x402 v2: full accepted payment requirements (from the 402 response) */
  accepted?: {
    scheme: string;
    network: string;
    asset: string;
    payTo: string;
    amount: string;
    maxTimeoutSeconds: number;
    extra?: Record<string, unknown>;
  };
  /** x402 v1 compat: top-level scheme */
  scheme?: string;
  /** x402 v1 compat: top-level network */
  network?: string;
  payload: {
    signature: Hex;
    authorization: {
      from: Address;
      to: Address;
      value: string;
      validAfter: string;
      validBefore: string;
      nonce: Hex;
    };
  };
}

/**
 * Sign an EIP-3009 TransferWithAuthorization using the deployer private key.
 * The deployer must already hold `amount` of the token before this signature
 * is submitted to the x402 facilitator (unshield to deployer first).
 */
export async function signEip3009Authorization(
  paymentOpt: X402PaymentOption,
  amount: bigint,
): Promise<X402PaymentPayload> {
  const account = getDeployerAccount();
  const walletClient = createWalletClient({
    account,
    chain: CHAIN,
    transport: fallback(rpcTransports),
  });

  const nonce = `0x${randomBytes(32).toString("hex")}` as Hex;
  // x402 spec: validAfter = 10 min before now (not 0); validBefore = now + timeout
  const validAfter = BigInt(Math.floor(Date.now() / 1000) - 600);
  const validBefore = BigInt(Math.floor(Date.now() / 1000) + 600);

  const usdcAddress = paymentOpt.asset as Address;
  const domainName = paymentOpt.extra?.name ?? "USD Coin";
  const domainVersion = paymentOpt.extra?.version ?? "2";

  const signature = await walletClient.signTypedData({
    domain: {
      name: domainName,
      version: domainVersion,
      chainId: CHAIN.id,
      verifyingContract: usdcAddress,
    },
    types: {
      TransferWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" },
      ],
    },
    primaryType: "TransferWithAuthorization",
    message: {
      from: account.address,
      to: paymentOpt.payTo,
      value: amount,
      validAfter,
      validBefore,
      nonce,
    },
  });

  // x402 v2 payload format: resource + accepted at top level, no scheme/network
  return {
    x402Version: 2,
    resource: paymentOpt.resource,
    accepted: {
      scheme: paymentOpt.scheme ?? "exact",
      network: paymentOpt.network,
      asset: paymentOpt.asset,
      payTo: paymentOpt.payTo,
      amount: amount.toString(),
      maxTimeoutSeconds: paymentOpt.maxTimeoutSeconds,
      extra: paymentOpt.extra as Record<string, unknown> | undefined,
    },
    payload: {
      authorization: {
        from: account.address,
        to: paymentOpt.payTo,
        value: amount.toString(),
        validAfter: validAfter.toString(),
        validBefore: validBefore.toString(),
        nonce,
      },
      signature,
    },
  };
}

export interface X402ApiResponse {
  status: number;
  body: string;
  paymentResponse?: string;
}

/**
 * Send an HTTP request with the X-PAYMENT header to a paid x402 endpoint.
 * Uses GET by default (matches the initial 402 probe method).
 */
export async function sendX402Request(
  url: string,
  paymentPayload: X402PaymentPayload,
  method: "GET" | "POST" = "GET",
  body?: unknown,
): Promise<X402ApiResponse> {
  const encoded = Buffer.from(JSON.stringify(paymentPayload)).toString("base64");

  // x402 v2 uses PAYMENT-SIGNATURE; v1 used X-PAYMENT
  const paymentHeaderName =
    paymentPayload.x402Version === 2 ? "PAYMENT-SIGNATURE" : "X-PAYMENT";

  const headers: Record<string, string> = {
    [paymentHeaderName]: encoded,
    "Content-Type": "application/json",
  };

  const opts: RequestInit = {
    method,
    headers,
    signal: AbortSignal.timeout(20_000),
    ...(body !== undefined && method === "POST" ? { body: JSON.stringify(body) } : {}),
  };

  const res = await fetch(url, opts);
  const text = await res.text();
  const paymentResponse = res.headers.get("PAYMENT-RESPONSE") ?? undefined;

  return { status: res.status, body: text, paymentResponse };
}

// ── Direct ERC-20 transfer from deployer ─────────────────────────────────────

const ERC20_TRANSFER_ABI = parseAbi([
  "function transfer(address to, uint256 amount) returns (bool)",
]);

// ── GitbankAirdrop contract ───────────────────────────────────────────────────
// Batch push-airdrop: deployer approves the contract, then calls batchTransfer()
// in chunks of up to 400 addresses per tx.

const GITBANK_AIRDROP_ADDRESS = "0xAa29D8644EB53796eE123b09e3D9177CC99C480f" as Address;
const BATCH_SIZE = 400;

const AIRDROP_ABI = parseAbi([
  "function batchTransfer(address token, address[] calldata recipients, uint256[] calldata amounts) external",
]);

const ERC20_APPROVE_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
]);

/**
 * Distribute tokens from the deployer wallet to a list of recipients using
 * the GitbankAirdrop contract. Cheaper and more reliable than 1 tx per holder.
 *
 * Steps:
 *   1. deployer.approve(airdropContract, totalAmount)
 *   2. loop: airdropContract.batchTransfer(token, recipients[], amounts[]) in chunks of BATCH_SIZE
 *
 * Returns total number of recipients that received tokens.
 */
export async function batchAirdropFromDeployer(
  tokenAddress: Address,
  recipients: Address[],
  amounts: bigint[],
): Promise<{ count: number; txHashes: string[] }> {
  if (recipients.length === 0) return { count: 0, txHashes: [] };
  if (recipients.length !== amounts.length) throw new Error("recipients/amounts length mismatch");

  const totalAmount = amounts.reduce((s, a) => s + a, 0n);
  const txHashes: string[] = [];

  // 1. Approve airdrop contract to pull totalAmount from deployer
  const approveData = encodeFunctionData({
    abi: ERC20_APPROVE_ABI,
    functionName: "approve",
    args: [GITBANK_AIRDROP_ADDRESS, totalAmount],
  });
  const approveTx = await sendTxFromDeployer(tokenAddress, approveData);
  txHashes.push(approveTx.txHash);

  // 2. Batch transfer in chunks
  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batchRecipients = recipients.slice(i, i + BATCH_SIZE);
    const batchAmounts = amounts.slice(i, i + BATCH_SIZE);
    const batchData = encodeFunctionData({
      abi: AIRDROP_ABI,
      functionName: "batchTransfer",
      args: [tokenAddress, batchRecipients, batchAmounts],
    });
    const batchTx = await sendTxFromDeployer(GITBANK_AIRDROP_ADDRESS, batchData);
    txHashes.push(batchTx.txHash);
    logger.info(
      { batch: Math.floor(i / BATCH_SIZE) + 1, count: batchRecipients.length, tx: batchTx.txHash },
      "batchAirdropFromDeployer: batch sent",
    );
  }

  return { count: recipients.length, txHashes };
}

/**
 * Send ERC-20 tokens directly from the deployer wallet to a recipient.
 * Used for contest prize payments.
 */
export async function sendErc20FromDeployer(
  tokenAddress: Address,
  to: Address,
  amount: bigint,
): Promise<TxResult> {
  const data = encodeFunctionData({
    abi: ERC20_TRANSFER_ABI,
    functionName: "transfer",
    args: [to, amount],
  });
  return sendTxFromDeployer(tokenAddress, data);
}

// ── MCP launchpad: buy new token with creator ETH deposit ────────────────────

const WETH_ADDRESS = "0x4200000000000000000000000000000000000006" as Address;

const WETH_DEPOSIT_ABI = parseAbi([
  "function deposit() payable",
  "function approve(address spender, uint256 amount) returns (bool)",
]);

/**
 * Buy a newly launched token from the deployer wallet using ETH from the MCP
 * creator buy-in deposit. Steps:
 *   1. Wrap ETH → WETH
 *   2. Approve Uniswap router for WETH
 *   3. Swap WETH → new token (v4 for Clanker tokens, v3 fallback)
 *   4. Return total tokens bought (deployer wallet balance of new token)
 *
 * @param poolInfo  Optional: pass pool info resolved from the deploy tx receipt
 *                  to skip the clanker.world API call (which is unreliable for
 *                  newly deployed tokens). Use getPoolInfoFromDeployReceipt().
 */
export async function buyTokenWithEthFromDeployer(
  newTokenAddress: Address,
  ethAmountWei: bigint,
  poolInfo?: ClankerPoolInfo,
): Promise<{ tokensBought: bigint; buyTxHash: string }> {
  const deployerAddress = getDeployerAddress();

  // 1. Wrap ETH → WETH
  const wrapData = encodeFunctionData({ abi: WETH_DEPOSIT_ABI, functionName: "deposit" });
  await sendTxFromDeployer(WETH_ADDRESS, wrapData, 3, ethAmountWei);

  // 2. Determine router + calldata (use caller-supplied poolInfo to avoid
  //    clanker.world API call, which returns empty for freshly deployed tokens)
  const { routerAddress, routerData } = await buildSwapRouterData(
    WETH_ADDRESS,
    newTokenAddress,
    ethAmountWei,
    deployerAddress,
    poolInfo,
  );

  // 3. Approve WETH for Permit2 (required by Uniswap V4 UniversalRouter) or
  //    direct ERC-20 approval for V3 SwapRouter02.
  //    V4 router calls permit2TransferFrom internally — direct ERC-20 approval
  //    to the router has no effect and the swap will revert.
  const isV4 = routerAddress.toLowerCase() === UNISWAP_V4_ROUTER.toLowerCase();
  if (isV4) {
    // 3a. ERC-20 approve Permit2 to pull WETH from deployer
    const approvePermit2Data = encodeFunctionData({
      abi: WETH_DEPOSIT_ABI,
      functionName: "approve",
      args: [PERMIT2_ADDRESS, ethAmountWei],
    });
    await sendTxFromDeployer(WETH_ADDRESS, approvePermit2Data);

    // 3b. Permit2.approve — grant V4 router allowance via Permit2
    //     amount: uint160 (bigint), expiration: uint48 (number, unix seconds)
    const expiration = Math.floor(Date.now() / 1000) + 1800; // 30 min from now
    const permit2ApproveData = encodeFunctionData({
      abi: PERMIT2_ABI,
      functionName: "approve",
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      args: [WETH_ADDRESS, UNISWAP_V4_ROUTER, ethAmountWei as any, expiration],
    });
    await sendTxFromDeployer(PERMIT2_ADDRESS, permit2ApproveData);
  } else {
    // V3 SwapRouter02 uses direct ERC-20 approval
    const approveData = encodeFunctionData({
      abi: WETH_DEPOSIT_ABI,
      functionName: "approve",
      args: [routerAddress, ethAmountWei],
    });
    await sendTxFromDeployer(WETH_ADDRESS, approveData);
  }

  // 4. Execute swap
  const swapResult = await sendTxFromDeployer(routerAddress, routerData);
  await waitForTxConfirmation(swapResult.txHash as `0x${string}`, 90_000);

  // 5. Read token balance (new token, so deployer had 0 before swap)
  const tokensBought = await publicClient.readContract({
    address: newTokenAddress,
    abi: ERC20_BALANCE_ABI,
    functionName: "balanceOf",
    args: [deployerAddress],
  }) as bigint;

  return { tokensBought, buyTxHash: swapResult.txHash };
}
