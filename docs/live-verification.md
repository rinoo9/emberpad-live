# Live verification — EmberPad LIVE

Date: **2026-12-06** (UTC ~05:20–05:35). All reads below are real on-chain
reads against GIWA Sepolia (chain 91342), public RPC
`https://sepolia-rpc.giwa.io`. Raw outputs are saved alongside this file:
`docs/live-read-2026-12-06.json` and `docs/live-verify-pool-2026-12-06.txt`.

## Environment

- Node `v24.22.1`, npm `10.9.4`
- `@ammora-protocol/sdk@0.3.9` (exact), `viem@2.58.10`,
  `lightweight-charts@5.3.0`, `next@16.5.0`
- SDK exports inspected: 1,095 top-level exports. Verified present and used:
  `giwaSepoliaAutoRouteDeployment`, `ArlV5FactoryClient`,
  `ArlV5PoolClient`, `buildV3NativePoolExactInput`, `arlV5PoolAbi`.
  (`swapPoolExactInNative` and `createAmmoraClient` do **not** exist as
  top-level exports — the swap calldata comes from
  `buildV3NativePoolExactInput`, exactly as the Race Swap reference does.)

## Verified live

### 1. SDK deployment catalog (no RPC)
- `giwaSepoliaAutoRouteDeployment.chain.id` = **91342**, slot
  `v4-auto-route-20260917`, source commit
  `258e87b608b8f998e550142531d108e21c7282f6`
- Launch factory `0x35353a2Dab7426EcCAe6f5FB267702a542ab68fA`,
  config registry `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`,
  protocol version 4.

### 2. Live pool state — block 43189391
Pool `0x1EF92A6a9BB4bBed2b385Dd5E688F88e7965BCf8` ($tAMM/WETH, ARL V5),
read with the SDK's `arlV5PoolAbi`:
- `baseToken` = `0x10B3Cc2fc981277Ada576891CF649D0ABA768B06` ($tAMM)
- `quoteToken` = `0x4200000000000000000000000000000000000006` (WETH)
- `currentFeeBps` = **100** (1%)
- `reserveBase` = `859709452011` raw = **859,709.452011 $tAMM**
- `reserveQuote` = `3183213070677296540353` raw = **3.183213070677296540 WETH**

### 3. $tAMM token (ERC20 reads)
- Address `0x10B3Cc2fc981277Ada576891CF649D0ABA768B06`
- name **"tAmm Coin"**, symbol **tAMM**, decimals **6**

### 4. Live quote — `quoteExactIn(WETH, 0.01 ETH)`
- Run 1 (block 43189391): out `2673744` raw = **2.673744 $tAMM**,
  min-out at 50 bps slippage `2660375` raw.
- Run 2 (~10 min later): out `2722490` raw = **2.72249 $tAMM** — the quote
  moves with the pool, as a live quote should.
- No demo numbers anywhere in this path.

### 5. Swap calldata plan (SDK, pure function — no RPC, no signing)
- `buildV3NativePoolExactInput(pool, 0.01 ETH, minOut, 0x0 recipient…,
  deadline now+600s, 0x0 referrer)` →
  `to: 0x4FC91b90087288520A7bB4aA7Ab5441bb4E9C496` (V5 native router),
  `value: 10000000000000000` (0.01 ETH),
  `data: 0xdb73c039…` (330 chars, `swapPoolExactInNative` selector),
  deadline `1796535271`.

### 6. SDK on-chain deployment + pool verification — block 43189556
- `ArlV5FactoryClient.verifyDeploymentAtBlock` → **OK**,
  block hash `0xa85119f6e473dc3ca0eac66adbcef89f1d21024fba10d218041eca5b63bce74d`,
  catalog revision `giwa-v5-derived-2026-11-22`.
- `verifyPoolAtBlock(pool)` → **OK**: creation caller
  `0x6818A34e8590024129eA5cCc91a9bf65849E59af`, initial position id 1,
  base amount `155258092307693`, quote amount `6487000000000000000`
  (6.487 WETH), fee 100 bps, compounding fee 10000 bps, pool creator
  `0x13cD27a6E337097dB858C9C4FA472FbAd2F2c637`.
- The deployment pins used are the public Race Swap derived V5 deployment
  (see `src/lib/v5-deployment.ts`); the SDK re-verified every pin's runtime
  code hash on-chain at that block.

### 7. Typecheck, lint, production build, smoke test
- `npm run typecheck` (`tsc --noEmit`) — **PASS** (tsconfig target raised
  ES2017 → ES2022 for BigInt literals; a stale `tsconfig.tsbuildinfo` had
  to be deleted once).
- `npm run lint` — **PASS**, zero errors/warnings (two data-fetching
  effects were restructured so state updates happen only in async
  callbacks / event handlers).
- `npm run build` — **PASS**. 21 static pages: `/`, `/live`, `/create`,
  `/launch/[token]` × 14 demo tokens, `/_not-found`. (Two build issues
  were fixed along the way: the dynamic token route needed
  `generateStaticParams`, and demo candles needed a fixed reference date
  instead of `Date.now()` for prerendering.)
- Production smoke test (`npm start`, port 3102): `/`, `/live`,
  `/create`, `/launch/ember`, `/launch/wildfire` all **200**; home page
  contains "Discover launches", token page contains "Ember Core", and the
  pool address `0x1EF92A…BCf8` plus the `swapPoolExactInNative` ABI are
  present in the shipped client bundles. Server stopped after the test;
  no dev/prod server was left running.

## NOT verified (honest gaps)

- **No wallet transaction has been submitted.** No swap hash, no receipt,
  no received $tAMM yet — that needs the owner's wallet + test ETH.
  The swap flow in the app is fully wired (quote → review → sign →
  receipt → balance-delta reconciliation), but its end-to-end proof is
  pending the owner step in the README.
- **No live token creation / graduation.** No qualified Config exists
  (Config #6 blocked; see SETUP_REQUIRED.md). `/create` is an honest
  status page, not a working launch flow.
- **No TradingView Advanced Charts.** Lightweight Charts only; no indexed
  trade history exists to feed a datafeed.
- **No WalletConnect.** Injected/EIP-6963 wallets only.
- **No deployment.** Nothing has been pushed to Vercel/Netlify or
  submitted to Ammora. The public demo site
  (https://muse.ai/s/emberpad-website-xzt6xtxq0xy0xkxyz/jiu7eYwZ1oqBTjMG9bcTfgMIzhLDi7K0n2qpanB8KO4)
  is the separate DEMO build and is not this repo.

## How to re-verify

```bash
npm run verify:live   # scripts/live-read.mjs
npm run verify:pool   # scripts/verify-pool.mjs
```
