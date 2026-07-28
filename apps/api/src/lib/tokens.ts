import type { Address } from "viem";

export interface TokenInfo {
  symbol:             string;
  name:               string;
  address:            Address;
  decimals:           number;
  /** True for WETH/USDG only — the generic @gitbranchbot swap command is restricted to these.
   *  Stock buy/sell goes through handleBuyStock/handleSellStock, not handleSwap. */
  swapOutputAllowed:  boolean;
  /** False for USDG/WETH — stock tokens can be deposited directly and generate gitStock receipts. */
  isStock:            boolean;
}

// ── Robinhood Network (chain ID 4663) canonical addresses ─────────────────────

const WETH_ADDR: Address = "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73";
const USDG_ADDR: Address = "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168";

/**
 * All tokens supported for deposit/withdraw/buy/sell on GitBranch.
 * Addresses verified on-chain via symbol() + decimals() on 2026-07-28.
 * 62 stock tokens (18 decimals each) + WETH (18 dec) + USDG (6 dec) = 64 total.
 */
const TOKENS_MAINNET: TokenInfo[] = [
  // ── Base tokens ────────────────────────────────────────────────────────────
  { symbol: "WETH",  name: "Wrapped Ether",                                address: WETH_ADDR,                                          decimals: 18, swapOutputAllowed: true,  isStock: false },
  { symbol: "USDG",  name: "Global Dollar",                                address: USDG_ADDR,                                          decimals: 6,  swapOutputAllowed: true,  isStock: false },
  // ── Stock tokens (all 18 decimals, all verified on-chain) ─────────────────
  { symbol: "AAOI",  name: "Applied Optoelectronics",                      address: "0x521Cf887E6531c6F667b5BC4D896E5d9bfE8EB2E",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "AAPL",  name: "Apple",                                        address: "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "AMAT",  name: "Applied Materials",                            address: "0x36046893810a7E7fCE501229d57dc3FC8c8716d0",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "AMD",   name: "AMD",                                          address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "AMZN",  name: "Amazon",                                       address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "APLD",  name: "Applied Digital",                              address: "0xb8DBf92F9741c9ac1c32115E78581f23509916FD",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ASML",  name: "ASML Holding NV",                              address: "0x47F93d52cBeC7C6D2CfC080e154002370a60dAEA",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ASTS",  name: "AST SpaceMobile",                              address: "0x1AF6446f07eb1d97c546AFC8c9544cBDF3AD5137",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "AVGO",  name: "Broadcom",                                     address: "0x156E175DD063a8cE274C50654eF40e0032b3fbcF",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "BA",    name: "Boeing",                                       address: "0x4D21483a44Bf67a86b77E3dA301411880797D452",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "BABA",  name: "Alibaba",                                      address: "0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "BE",    name: "Bloom Energy",                                 address: "0x822CC93fFD030293E9842c30BBD678F530701867",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CBRS",  name: "Cerebras Systems",                             address: "0x5c90450Bbb4273D7b2f17CF6917AEB237A569679",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CCL",   name: "Carnival Corporation",                         address: "0x9651342CeA770aE9a2969Ba2A52611523146aef9",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CELH",  name: "Celsius",                                      address: "0x8cF07C5A878945185d327aAa6e33FAa95F95e7bF",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CLSK",  name: "CleanSpark",                                   address: "0xcBB95BBF36099d34dA091dc6Fa6F49EfA257Cee3",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "COIN",  name: "Coinbase",                                     address: "0x6330D8C3178a418788dF01a47479c0ce7CCF450b",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "COST",  name: "Costco",                                       address: "0x4EA005168D7F09a7A0Ba9D1DEf21a479950E44C2",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CRCL",  name: "Circle Internet Group",                        address: "0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CRWD",  name: "CrowdStrike Holdings",                         address: "0xea72Ecca2d0f6bFA1394DBBCff85b52CD4233931",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "CRWV",  name: "CoreWeave",                                    address: "0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "DDOG",  name: "Datadog",                                      address: "0x27c99fBde9D0d2AA4f4Bfb4943f237843DdF6958",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "DELL",  name: "Dell",                                         address: "0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ELF",   name: "e.l.f. Beauty",                                address: "0x39EC44Bee4F6A116c6F9B8De566848a985C53C60",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "EWY",   name: "iShares MSCI South Korea ETF",                 address: "0x7f0aBeF0C07280F82c6a08ead09dEd6BAE2C13Fc",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "F",     name: "Ford Motor",                                   address: "0x25C288E6D899b9BC30160965aD9644c67e73bE0C",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "FLNC",  name: "Fluence Energy",                               address: "0x282e87451E10fA6679BC7D76C69BE44cD3fC777C",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "FUTU",  name: "Futu Holdings",                                address: "0xeB30663bDFf0622Ef4e4E5cBb4E975F19f33f51D",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "GLW",   name: "Corning",                                      address: "0x7c04E6A3368F2A1DE3874f0e80d2e0A1a9915da6",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "GME",   name: "GameStop",                                     address: "0x1b0E319c6A659F002271B69dB8A7df2F911c153E",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "GOOGL", name: "Alphabet Class A",                             address: "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "INTC",  name: "Intel",                                        address: "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "META",  name: "Meta Platforms",                               address: "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "MSTR",  name: "MicroStrategy",                                address: "0xec262a75e413fAfD0dF80480274532C79D42da09",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "MSFT",  name: "Microsoft",                                    address: "0xe93237C50D904957Cf27E7B1133b510C669c2e74",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "MU",    name: "Micron Technology",                            address: "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "NVDA",  name: "NVIDIA",                                       address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ORCL",  name: "Oracle",                                       address: "0xb0992820E760d836549ba69BC7598b4af75dEE03",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "PLTR",  name: "Palantir Technologies",                        address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "QQQ",   name: "Invesco QQQ Trust",                            address: "0xD5f3879160bc7c32ebb4dC785F8a4F505888de68",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "RDDT",  name: "Reddit",                                       address: "0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SGOV",  name: "iShares 0-3 Month Treasury Bond ETF",          address: "0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SNDK",  name: "Sandisk Corporation",                          address: "0xB90A19fF0Af67f7779afF50A882A9CfF42446400",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SOFI",  name: "SoFi Technologies",                            address: "0x98E75885157C80992A8D41b696D8c9C6Fb30A926",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SOXX",  name: "iShares Semiconductor ETF",                    address: "0x75742c18BC1f1C5c5f448f4C9D9C6F66dafAAa38",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SPCX",  name: "Space Exploration Technologies",               address: "0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SPMO",  name: "Invesco S&P 500 Momentum ETF",                 address: "0xAd622320e520de39e72d41EF07438C3Fd3354875",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "SPY",   name: "SPDR S&P 500 ETF Trust",                      address: "0x117cc2133c37B721F49dE2A7a74833232B3B4C0C",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "TSEM",  name: "Tower Semiconductor",                          address: "0x89776d4Cd68193597A2fC132cfaC1fDe36CCeA8a",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "TSLA",  name: "Tesla",                                        address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "TSM",   name: "Taiwan Semiconductor Manufacturing",           address: "0x58FfE4a942d3885bAa22D7520691F611EF09e7AA",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "TTWO",  name: "Take-Two Interactive Software",                address: "0x5e81213613b6B86EaB4c6c50d718d34359459786",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "UMC",   name: "United Microelectronics",                      address: "0x0E6e67Ba88e7b5d9B67636A215c76779B948dE79",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "UPS",   name: "UPS",                                          address: "0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "USAR",  name: "USA Rare Earth",                               address: "0xd917B029C761D264c6A312BBbcDA868658eF86a6",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "USO",   name: "United States Oil Fund",                       address: "0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "WDAY",  name: "Workday",                                      address: "0x82DA4646242e1D962e96e932269Dc644c94a9CaA",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "XLK",   name: "State Street Technology Select Sector SPDR ETF", address: "0x15Cd20759CE7F3285c29A319dE2D1A2e098c6f43", decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "XNDU",  name: "Xanadu Quantum",                               address: "0xA8eB3BCcbf2017eE7CBfb652eB51CF2E1B153289",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "XOM",   name: "ExxonMobil",                                   address: "0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ZM",    name: "Zoom",                                         address: "0x44c4F142009036cF477eD2d09932051843137CF1",     decimals: 18, swapOutputAllowed: false, isStock: true  },
  { symbol: "ZS",    name: "Zscaler",                                      address: "0x7dc013eB55e436f30d7ED1AFE4E36d6e45e3c3f7",     decimals: 18, swapOutputAllowed: false, isStock: true  },
];

// Robinhood Network has no testnet — all environments point to mainnet.
function getTokenList(): TokenInfo[] {
  return TOKENS_MAINNET;
}

/** Return all supported tokens (stocks + WETH + USDG). */
export function getAllTokens(): TokenInfo[] {
  return getTokenList();
}

/** Return only stock tokens (excludes WETH and USDG). */
export function getStockTokens(): TokenInfo[] {
  return getTokenList().filter((t) => t.isStock);
}

/** Resolve a symbol (case-insensitive) to its TokenInfo. Returns undefined if unknown. */
export function resolveToken(symbol: string): TokenInfo | undefined {
  return getTokenList().find((t) => t.symbol.toLowerCase() === symbol.toLowerCase());
}

/** Resolve an on-chain address to its TokenInfo. Returns undefined if not a known token. */
export function resolveTokenByAddress(address: string): TokenInfo | undefined {
  const lower = address.toLowerCase();
  return getTokenList().find((t) => t.address.toLowerCase() === lower);
}

/** Resolve a symbol to its on-chain address. Throws if the symbol is unknown. */
export function requireTokenAddress(symbol: string): Address {
  const token = resolveToken(symbol);
  if (!token) {
    const known = getTokenList().map((t) => t.symbol).join(", ");
    throw new Error(`Unknown token "${symbol}". Supported: ${known}`);
  }
  return token.address;
}

/** Return all tokens that are allowed as swap output for the generic swap command. */
export function swapOutputTokens(): TokenInfo[] {
  return getTokenList().filter((t) => t.swapOutputAllowed);
}

/** Validate that a given address is an allowed swap output. */
export function isSwapOutputAllowed(address: Address): boolean {
  return getTokenList().some(
    (t) => t.swapOutputAllowed && t.address.toLowerCase() === address.toLowerCase()
  );
}
