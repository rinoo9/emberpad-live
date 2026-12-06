# SETUP_REQUIRED.md — EmberPad LIVE

Everything below is a real gap. Nothing here is faked, and no live flow
silently falls back to demo data when one of these is missing — the affected
action stays disabled with the reason shown.

## Already configured (verified live 2026-12-06)

- [x] Node 24 (v24.22.1), Next.js 16 App Router + TypeScript + viem
- [x] `@ammora-protocol/sdk@0.3.9` installed (exact), exports inspected
      (1,095 exports; `ArlV5FactoryClient`, `ArlV5PoolClient`,
      `buildV3NativePoolExactInput`, `arlV5PoolAbi`,
      `giwaSepoliaAutoRouteDeployment` all present)
- [x] GIWA Sepolia chain 91342, public RPC `https://sepolia-rpc.giwa.io`
      (overridable via `NEXT_PUBLIC_GIWA_RPC`), explorer
      `https://sepolia-explorer.giwa.io`
- [x] Live pool: ARL V5 $tAMM/WETH `0x1EF92A6a9BB4bBed2b385Dd5E688F88e7965BCf8`,
      native router `0x4FC91b90087288520A7bB4aA7Ab5441bb4E9C496`,
      $tAMM `0x10B3Cc2fc981277Ada576891CF649D0ABA768B06` (6 decimals),
      WETH `0x4200000000000000000000000000000000000006`
- [x] SDK deployment + pool verification passes on-chain
      (`verifyDeploymentAtBlock` / `verifyPoolAtBlock`, block 43189556)
- [x] Live quote: 0.01 ETH → ~2.67–2.72 $tAMM (moves with the pool),
      50 bps slippage, min-out, 10-minute deadline

## Missing / owner actions

### 1. Owner wallet + test ETH (needed to prove a live swap end-to-end)
- Status: **BLOCKED — needs the owner.**
- No wallet or account was created by the builder (deliberately).
- Owner: install MetaMask, connect on the deployed site, get test ETH from
  the GIWA faucet (linked on https://ammora.org). Do one small swap
  (0.01 ETH) and record the hash + received $tAMM in
  `docs/live-verification.md`. No transaction has been submitted yet.

### 2. Qualified launch Config (needed for live token creation/graduation)
- Status: **BLOCKED — no Config exists yet.**
- Config #6 is **blocked** for new launches (91342 /
  Registry `0x6d043014972b87406C4757a5f2d655A24e0b0aF9` / Config 6 /
  hash `0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667`):
  it can sell all 1,000,000,000 base tokens yet needs ~333,333,333 more base
  tokens for the graduation pool.
- Config #10 is a historical testnet observation, **not** an automatic
  replacement and not the 6.5 WETH profile.
- Required: author a complete Config (supply, curve segments, fees,
  recipients, LP allocation/locks, vesting) with the recommended default
  **6.5 WETH net quote reserve** (`6500000000000000000` raw, 18 decimals),
  reconcile `totalSupply >= curve base sold + migration base required +
  locked base`, preview with `launch:fee-config` / `launch:config-json`,
  register once from the Config-owner wallet, and record chain + registry +
  configId + configHash here. Until then `/create` stays an honest status
  page and live creation stays disabled.

### 3. WalletConnect project ID (mobile QR / deep-link wallets)
- Status: **NOT CONFIGURED — injected wallets only.**
- The app discovers wallets via EIP-6963 and falls back to
  `window.ethereum`. Without a WalletConnect project ID (free at
  https://cloud.walletconnect.com), phone wallets outside an in-wallet
  browser cannot connect. Add the project ID + a wagmi/WalletConnect
  integration to enable it; until then the UI says so plainly.

### 4. TradingView Advanced Charts access
- Status: **NOT CONFIGURED — Lightweight Charts preview only.**
- Advanced Charts needs the owner's authorised TradingView library
  distribution/assets. The app currently uses the official
  `lightweight-charts` package with live sampled quotes (no indexed
  history). Do not claim Advanced Charts until the assets are supplied and
  a datafeed over real trade history is verified.

### 5. Indexed trade history / data API (chart history, Discover feed)
- Status: **NOT CONFIGURED.**
- There is no authorised Ammora Data API key and no indexer in this repo.
  The live chart therefore samples the pool quote (15s) instead of showing
  history, and Discover stays DEMO tokens. Adding a bounded RPC event
  indexer or a Data API client is a separate step; do not invent history.

### 6. Public deployment + Ammora Builder submission
- Status: **NOT DEPLOYED — owner action.**
- Deploy free on Vercel from this repo (see README.md), verify one live
  swap on the public URL, post it on X, then submit at https://ammora.org:
  Project name `EmberPad`, website link (the Vercel URL), X post link.
  Builder review is a bonus draw for $tAMM + SBT (100 approved builders);
  it is not a guaranteed airdrop, and $tAMM → $AMM conversion terms are
  not published.

### 7. RPC reliability (optional, not blocking)
- The public RPC `https://sepolia-rpc.giwa.io` worked for every read in
  verification, but it is a shared public endpoint. If it rate-limits under
  load, set `NEXT_PUBLIC_GIWA_RPC` to the owner's own endpoint. Never put
  a private key or paid API secret in the repo or in a `NEXT_PUBLIC_*`
  variable.
