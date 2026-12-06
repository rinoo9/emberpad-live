# EmberPad LIVE

EmberPad as a **live** Ammora launchpad on **GIWA Sepolia (chain 91342)** —
Next.js App Router + TypeScript + viem + `@ammora-protocol/sdk@0.3.9`.

English UI, white + orange. **Testnet only. No real funds, no private keys.**

## What is live, what is demo

| Area | Status |
| --- | --- |
| ETH → $tAMM swap on the ARL V5 pool `0x1EF92A…BCf8` | **LIVE** — on-chain quote, SDK calldata, wallet-signed tx, receipt + balance-delta reconciliation, explorer link |
| Wallet connect (injected / EIP-6963, GIWA Sepolia) | **LIVE** — connect, switch/add chain, accounts/chain change handling |
| SDK deployment + pool verification | **LIVE** — `ArlV5FactoryClient.verifyDeploymentAtBlock` / `verifyPoolAtBlock` run in the app |
| Live price chart | **LIVE (sampled)** — TradingView Lightweight Charts fed by pool quotes sampled every 15s. No indexed history yet |
| Discover / token detail (14 tokens) | **DEMO** — fictional data, clearly labelled, never mixed into live flows |
| Create a token / graduation | **BLOCKED** — needs a qualified, graduation-ready Config (see `SETUP_REQUIRED.md`) |
| TradingView Advanced Charts | **NOT CONFIGURED** — Lightweight Charts preview only |

## Quick start (clean checkout)

```bash
node -v   # must be v24 (v24.22.1 verified)
npm ci    # or: npm install
npm run dev      # http://localhost:3000
npm run typecheck
npm run build    # production build
npm start        # serve the production build
```

Live-read verification scripts (read-only, no signing):

```bash
npm run verify:live   # pool state + quote + swap calldata plan
npm run verify:pool   # SDK verifyDeploymentAtBlock + verifyPoolAtBlock
```

## Try the live swap (owner steps)

1. `npm run dev` and open http://localhost:3000 (or deploy — see below).
2. Install MetaMask (or another EIP-6963 wallet) in your browser.
3. Get **test ETH** on GIWA Sepolia from the GIWA faucet linked on
   https://ammora.org (test ETH only — worthless, never send real funds).
4. Click **Connect wallet**, approve in the wallet, switch to GIWA Sepolia
   (91342) when asked.
5. On **Live Swap**, enter an amount (default 0.01 ETH), check the live
   quote, click **Review swap**, read the review, then **Confirm swap** and
   sign in your wallet.
6. Wait for the receipt. The page shows the transaction hash, the explorer
   link, and the actual $tAMM received (balance before vs after, read
   on-chain). If the page reloads, reconcile the same hash on the explorer
   before trying again — never re-send because a read is slow.

## Deploy free on Vercel (public link for the Ammora Builder submission)

1. Push this folder to a GitHub repo (no secrets in the repo — there are none;
   the RPC URL is a public testnet endpoint, overridable via
   `NEXT_PUBLIC_GIWA_RPC`).
2. In Vercel: **Add New → Project → import the repo**. Framework: Next.js.
   No build settings to change (`npm run build`). No environment variables
   required.
3. Deploy. Vercel gives you a free `*.vercel.app` URL — that is the website
   link to post on X and submit at https://ammora.org (Builder mission:
   Project name `EmberPad`, website link, X post link).
4. Open the deployed URL, connect a wallet, and do one small test swap
   (e.g. 0.01 ETH) to confirm the live flow works on the public link before
   submitting.

## Project layout

- `src/lib/ammora.ts` — chain/RPC/pool/router/token constants, viem public
  client, pool reads, quote, slippage math (all bigint).
- `src/lib/v5-deployment.ts` — pinned ARL V5 deployment (Race Swap public
  reference, revision `giwa-v5-derived-2026-11-22`) + SDK verification.
- `src/lib/demo-tokens.ts` — the 14 fictional DEMO tokens.
- `src/components/WalletProvider.tsx` — EIP-6963 wallet connection.
- `src/components/LiveSwap.tsx` — quote → review → sign → receipt flow.
- `src/components/PriceChart.tsx` — TradingView Lightweight Charts wrapper.
- `src/app/` — `/` Discover, `/live` Live Swap, `/launch/[token]` demo
  detail, `/create` launch status (blocked pending Config).
- `scripts/live-read.mjs`, `scripts/verify-pool.mjs` — read-only verification.
- `docs/live-verification.md` — what was actually verified live vs BLOCKED.

## References

- Ammora SDK quickstart: https://docs.ammora.org/ai/sdk-quickstart.md
- Build a launchpad: https://docs.ammora.org/ai/launchpad.md
- Race Swap reference: https://wldrc.github.io/ammora-race-swap/
- GIWA explorer: https://sepolia-explorer.giwa.io
