/**
 * Robinhood Chain — canonical stock token registry.
 * Source: https://docs.robinhood.com/chain/contracts/
 * Chain ID: 4663 | All tokens are ERC-20, decimals = 18.
 * Last synced: 2026-07-28 (62 tokens, all on-chain verified via symbol()/decimals())
 *
 * Removed tokens with unverified/fake addresses:
 *   IBM, IOVA, IONQ, GOOG, HOOD, GS, LLY, JPM, MA, MRVL, NIO, NFLX, MVIS,
 *   RKLB, SMCI, PANW, RIVN, INTC (registry address wrong — see tokens.ts for correct INTC)
 */

export interface RhAsset {
  name:    string;
  address: string; // checksummed ERC-20 on Robinhood Chain (4663)
}

export const RH_REGISTRY: Record<string, RhAsset> = {
  AAOI: { name: "Applied Optoelectronics",                        address: "0x521Cf887E6531c6F667b5BC4D896E5d9bfE8EB2E" },
  AAPL: { name: "Apple",                                          address: "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9" },
  AMAT: { name: "Applied Materials",                              address: "0x36046893810a7E7fCE501229d57dc3FC8c8716d0" },
  AMD:  { name: "AMD",                                            address: "0x86923f96303D656E4aa86D9d42D1e57ad2023fdC" },
  AMZN: { name: "Amazon",                                         address: "0x12f190a9F9d7D37a250758b26824B97CE941bF54" },
  APLD: { name: "Applied Digital",                                address: "0xb8DBf92F9741c9ac1c32115E78581f23509916FD" },
  ASML: { name: "ASML Holding NV",                                address: "0x47F93d52cBeC7C6D2CfC080e154002370a60dAEA" },
  ASTS: { name: "AST SpaceMobile",                                address: "0x1AF6446f07eb1d97c546AFC8c9544cBDF3AD5137" },
  AVGO: { name: "Broadcom",                                       address: "0x156E175DD063a8cE274C50654eF40e0032b3fbcF" },
  BA:   { name: "Boeing",                                         address: "0x4D21483a44Bf67a86b77E3dA301411880797D452" },
  BABA: { name: "Alibaba",                                        address: "0xad25Ac6C84D497db898fa1E8387bf6Af3532a1c4" },
  BE:   { name: "Bloom Energy",                                   address: "0x822CC93fFD030293E9842c30BBD678F530701867" },
  CBRS: { name: "Cerebras Systems",                               address: "0x5c90450Bbb4273D7b2f17CF6917AEB237A569679" },
  CCL:  { name: "Carnival Corporation",                           address: "0x9651342CeA770aE9a2969Ba2A52611523146aef9" },
  CELH: { name: "Celsius",                                        address: "0x8cF07C5A878945185d327aAa6e33FAa95F95e7bF" },
  CLSK: { name: "CleanSpark",                                     address: "0xcBB95BBF36099d34dA091dc6Fa6F49EfA257Cee3" },
  COIN: { name: "Coinbase",                                       address: "0x6330D8C3178a418788dF01a47479c0ce7CCF450b" },
  COST: { name: "Costco",                                         address: "0x4EA005168D7F09a7A0Ba9D1DEf21a479950E44C2" },
  CRCL: { name: "Circle Internet Group",                          address: "0xdF0992E440dD0be65BD8439b609d6D4366bf1CB5" },
  CRWD: { name: "CrowdStrike Holdings",                           address: "0xea72Ecca2d0f6bFA1394DBBCff85b52CD4233931" },
  CRWV: { name: "CoreWeave",                                      address: "0x5f10A1C971B69e47e059e1dC91901B59b3fB49C3" },
  DDOG: { name: "Datadog",                                        address: "0x27c99fBde9D0d2AA4f4Bfb4943f237843DdF6958" },
  DELL: { name: "Dell",                                           address: "0x941AE714EC6D8130c7B75d67160Ca08f1e7d11Dd" },
  ELF:  { name: "e.l.f. Beauty",                                  address: "0x39EC44Bee4F6A116c6F9B8De566848a985C53C60" },
  EWY:  { name: "iShares MSCI South Korea ETF",                   address: "0x7f0aBeF0C07280F82c6a08ead09dEd6BAE2C13Fc" },
  F:    { name: "Ford Motor",                                     address: "0x25C288E6D899b9BC30160965aD9644c67e73bE0C" },
  FLNC: { name: "Fluence Energy",                                 address: "0x282e87451E10fA6679BC7D76C69BE44cD3fC777C" },
  FUTU: { name: "Futu Holdings",                                  address: "0xeB30663bDFf0622Ef4e4E5cBb4E975F19f33f51D" },
  GLW:  { name: "Corning",                                        address: "0x7c04E6A3368F2A1DE3874f0e80d2e0A1a9915da6" },
  GME:  { name: "GameStop",                                       address: "0x1b0E319c6A659F002271B69dB8A7df2F911c153E" },
  GOOGL:{ name: "Alphabet Class A",                               address: "0x2e0847E8910a9732eB3fb1bb4b70a580ADAD4FE3" },
  INTC: { name: "Intel",                                          address: "0xc72b96e0E48ecd4DC75E1e45396e26300BC39681" },
  META: { name: "Meta Platforms",                                 address: "0xc0D6457C16Cc70d6790Dd43521C899C87ce02f35" },
  MSTR: { name: "MicroStrategy",                                  address: "0xec262a75e413fAfD0dF80480274532C79D42da09" },
  MSFT: { name: "Microsoft",                                      address: "0xe93237C50D904957Cf27E7B1133b510C669c2e74" },
  MU:   { name: "Micron Technology",                              address: "0xfF080c8ce2E5feadaCa0Da81314Ae59D232d4afD" },
  NVDA: { name: "NVIDIA",                                         address: "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC" },
  ORCL: { name: "Oracle",                                         address: "0xb0992820E760d836549ba69BC7598b4af75dEE03" },
  PLTR: { name: "Palantir Technologies",                          address: "0x894E1EC2D74FFE5AEF8Dc8A9e84686acCB964F2A" },
  QQQ:  { name: "Invesco QQQ Trust",                              address: "0xD5f3879160bc7c32ebb4dC785F8a4F505888de68" },
  RDDT: { name: "Reddit",                                         address: "0x05b37Fb53A299a1b874A619e1c4C404D52C36F4C" },
  SGOV: { name: "iShares 0-3 Month Treasury Bond ETF",            address: "0x92FD66527192E3e61d4DDd13322Aa222DE86F9B5" },
  SNDK: { name: "Sandisk Corporation",                            address: "0xB90A19fF0Af67f7779afF50A882A9CfF42446400" },
  SOFI: { name: "SoFi Technologies",                              address: "0x98E75885157C80992A8D41b696D8c9C6Fb30A926" },
  SOXX: { name: "iShares Semiconductor ETF",                      address: "0x75742c18BC1f1C5c5f448f4C9D9C6F66dafAAa38" },
  SPCX: { name: "Space Exploration Technologies",                 address: "0x4a0E65A3EcceC6dBe60AE065F2e7bb85Fae35eEa" },
  SPMO: { name: "Invesco S&P 500 Momentum ETF",                   address: "0xAd622320e520de39e72d41EF07438C3Fd3354875" },
  SPY:  { name: "SPDR S&P 500 ETF Trust",                        address: "0x117cc2133c37B721F49dE2A7a74833232B3B4C0C" },
  TSEM: { name: "Tower Semiconductor",                            address: "0x89776d4Cd68193597A2fC132cfaC1fDe36CCeA8a" },
  TSLA: { name: "Tesla",                                          address: "0x322F0929c4625eD5bAd873c95208D54E1c003b2d" },
  TSM:  { name: "Taiwan Semiconductor Manufacturing",             address: "0x58FfE4a942d3885bAa22D7520691F611EF09e7AA" },
  TTWO: { name: "Take-Two Interactive Software",                  address: "0x5e81213613b6B86EaB4c6c50d718d34359459786" },
  UMC:  { name: "United Microelectronics",                        address: "0x0E6e67Ba88e7b5d9B67636A215c76779B948dE79" },
  UPS:  { name: "UPS",                                            address: "0xf23250dac154D05Bb671CB0d0eBEf3c635c79CE2" },
  USAR: { name: "USA Rare Earth",                                 address: "0xd917B029C761D264c6A312BBbcDA868658eF86a6" },
  USO:  { name: "United States Oil Fund",                         address: "0xa30FA36Db767ad9eD3f7a60fC79526fB4d56D344" },
  WDAY: { name: "Workday",                                        address: "0x82DA4646242e1D962e96e932269Dc644c94a9CaA" },
  XLK:  { name: "State Street Technology Select Sector SPDR ETF", address: "0x15Cd20759CE7F3285c29A319dE2D1A2e098c6f43" },
  XNDU: { name: "Xanadu Quantum",                                 address: "0xA8eB3BCcbf2017eE7CBfb652eB51CF2E1B153289" },
  XOM:  { name: "ExxonMobil",                                     address: "0xf9B46d3D1B22199D4D1025a9cEDB540A33F1a2d5" },
  ZM:   { name: "Zoom",                                           address: "0x44c4F142009036cF477eD2d09932051843137CF1" },
  ZS:   { name: "Zscaler",                                        address: "0x7dc013eB55e436f30d7ED1AFE4E36d6e45e3c3f7" },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

export function listTickers(): string[] {
  return Object.keys(RH_REGISTRY).sort();
}

export function isValidTicker(ticker: string): boolean {
  return ticker.toUpperCase() in RH_REGISTRY;
}

export function getAsset(ticker: string): RhAsset {
  const asset = RH_REGISTRY[ticker.toUpperCase()];
  if (!asset) throw new Error(`Unknown ticker: ${ticker}`);
  return asset;
}

export function getAddress(ticker: string): string {
  return getAsset(ticker).address;
}

/** Address → ticker reverse lookup. Returns undefined if not a known RH token. */
export function tickerByAddress(address: string): string | undefined {
  const lower = address.toLowerCase();
  return Object.entries(RH_REGISTRY).find(
    ([, v]) => v.address.toLowerCase() === lower
  )?.[0];
}
