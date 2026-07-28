import { createWalletClient, http, privateKeyToAccount } from "viem";
import { base, baseSepolia } from "viem/chains";
import { randomBytes } from "crypto";
import type { Hex, Address } from "viem";
import type { X402PaymentOption, X402PaymentPayload } from "./types.js";

function getChain(chainId: number) {
  if (chainId === 84532) return baseSepolia;
  return base;
}

/**
 * Sign an EIP-3009 TransferWithAuthorization using the provided private key.
 *
 * The signer address must already hold `amount` of the ERC-20 token (asset) before
 * this signature is submitted to the x402 facilitator.
 *
 * x402 v2 payload format: resource + accepted at top level (no top-level scheme/network).
 */
export async function signEip3009Authorization(
  privateKey: Hex,
  paymentOpt: X402PaymentOption,
  amount: bigint,
  chainId = 8453,
): Promise<X402PaymentPayload> {
  const account = privateKeyToAccount(privateKey);
  const chain   = getChain(chainId);

  const walletClient = createWalletClient({
    account,
    chain,
    transport: http(),
  });

  const nonce = `0x${randomBytes(32).toString("hex")}` as Hex;
  // x402 spec: validAfter = 10 min before now; validBefore = now + timeout
  const validAfter  = BigInt(Math.floor(Date.now() / 1000) - 600);
  const validBefore = BigInt(Math.floor(Date.now() / 1000) + paymentOpt.maxTimeoutSeconds);

  const usdcAddress   = paymentOpt.asset as Address;
  const domainName    = paymentOpt.extra?.name    ?? "USD Coin";
  const domainVersion = paymentOpt.extra?.version ?? "2";

  const signature = await walletClient.signTypedData({
    domain: {
      name:              domainName,
      version:           domainVersion,
      chainId:           chain.id,
      verifyingContract: usdcAddress,
    },
    types: {
      TransferWithAuthorization: [
        { name: "from",        type: "address" },
        { name: "to",          type: "address" },
        { name: "value",       type: "uint256" },
        { name: "validAfter",  type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce",       type: "bytes32" },
      ],
    },
    primaryType: "TransferWithAuthorization",
    message: {
      from:        account.address,
      to:          paymentOpt.payTo,
      value:       amount,
      validAfter,
      validBefore,
      nonce,
    },
  });

  return {
    x402Version: 2,
    resource: paymentOpt.resource,
    accepted: {
      scheme:            paymentOpt.scheme ?? "exact",
      network:           paymentOpt.network,
      asset:             paymentOpt.asset,
      payTo:             paymentOpt.payTo,
      amount:            amount.toString(),
      maxTimeoutSeconds: paymentOpt.maxTimeoutSeconds,
      extra:             paymentOpt.extra as Record<string, unknown> | undefined,
    },
    payload: {
      authorization: {
        from:        account.address,
        to:          paymentOpt.payTo,
        value:       amount.toString(),
        validAfter:  validAfter.toString(),
        validBefore: validBefore.toString(),
        nonce,
      },
      signature,
    },
  };
}
