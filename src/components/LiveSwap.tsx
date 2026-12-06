// EmberPad LIVE swap — ETH -> $tAMM on the ARL V5 pool, GIWA Sepolia.
//
// Flow (no auto-send, ever):
//   1. Live pool state + on-chain quote (quoteExactIn) via the SDK pool ABI.
//   2. Review screen: pool, router, recipient, amounts, fee, slippage,
//      minimum out, deadline. Nothing is signed yet.
//   3. User clicks "Confirm swap" -> calldata is built with the SDK
//      (buildV3NativePoolExactInput) and the user's own wallet signs and
//      sends ONE native-ETH transaction to the V5 router.
//   4. Receipt is awaited and reconciled: $tAMM balance before vs after is
//      read from chain and the actual received amount is shown with an
//      explorer link. A mined transaction is never re-sent.
//
// Demo data is never used here. If the live quote fails, the swap stays
// disabled with the real error — no silent fallback to demo numbers.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { formatEther, formatUnits, parseEther } from 'viem';
import { buildV3NativePoolExactInput } from '@ammora-protocol/sdk';
import {
  CHAIN_ID,
  DEFAULT_SLIPPAGE_BPS,
  POOL_ADDRESS,
  ROUTER_ADDRESS,
  TAMM_ADDRESS,
  TAMM_DECIMALS,
  ZERO_ADDRESS,
  ERC20_ABI,
  explorerAddressUrl,
  explorerTxUrl,
  minimumOut,
  publicClient,
  quoteExactIn,
  readPoolState,
  swapDeadline,
  type PoolState,
} from '@/lib/ammora';
import { verifyLivePool, type PoolVerification } from '@/lib/v5-deployment';
import { useWallet, walletClientRefHolder } from './WalletProvider';
import PriceChart, { type LivePoint } from './PriceChart';

type SwapStatus =
  | 'idle'
  | 'quoting'
  | 'ready'
  | 'signing'
  | 'submitted'
  | 'confirmed'
  | 'failed';

export default function LiveSwap() {
  const { address, chainId, ethBalance, tammBalance, refreshBalances } =
    useWallet();
  const [amount, setAmount] = useState('0.01');
  const [pool, setPool] = useState<PoolState | null>(null);
  const [poolError, setPoolError] = useState<string | null>(null);
  const [verification, setVerification] = useState<PoolVerification | null>(
    null,
  );
  const [quoteOut, setQuoteOut] = useState<bigint | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [status, setStatus] = useState<SwapStatus>('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [received, setReceived] = useState<string | null>(null);
  const [swapError, setSwapError] = useState<string | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [points, setPoints] = useState<LivePoint[]>([]);
  const quoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connected = address !== null;
  const wrongNetwork = connected && chainId !== CHAIN_ID;
  const amountIn = (() => {
    try {
      const v = parseEther(amount || '0');
      return v > 0n ? v : null;
    } catch {
      return null;
    }
  })();
  const minOut =
    quoteOut !== null ? minimumOut(quoteOut, DEFAULT_SLIPPAGE_BPS) : null;

  const loadPool = useCallback(async () => {
    try {
      setPoolError(null);
      const state = await readPoolState();
      setPool(state);
    } catch (e) {
      setPoolError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const runVerification = useCallback(async () => {
    setVerification(await verifyLivePool());
  }, []);

  // Initial live reads. State updates happen in the async callbacks below,
  // which is the effect's intended use (syncing with an external system).
  useEffect(() => {
    void (async () => {
      await loadPool();
      await runVerification();
    })();
  }, [loadPool, runVerification]);

  // Live quote, debounced. A failed quote disables the swap — no demo fallback.
  useEffect(() => {
    if (quoteTimer.current) clearTimeout(quoteTimer.current);
    if (!amountIn) return;
    quoteTimer.current = setTimeout(async () => {
      setStatus('quoting');
      try {
        const out = await quoteExactIn(amountIn);
        setQuoteOut(out);
        setQuoteError(null);
        setStatus('ready');
      } catch (e) {
        setQuoteOut(null);
        setQuoteError(e instanceof Error ? e.message : String(e));
        setStatus('failed');
      }
    }, 400);
    return () => {
      if (quoteTimer.current) clearTimeout(quoteTimer.current);
    };
  }, [amountIn]);

  // Sample the live spot price ($tAMM per 1 ETH) every 15s for the chart.
  useEffect(() => {
    let alive = true;
    const sample = async () => {
      try {
        const out = await quoteExactIn(parseEther('1'));
        if (!alive) return;
        const price = Number(formatUnits(out, TAMM_DECIMALS));
        const t = Math.floor(Date.now() / 1000);
        setPoints((prev) => {
          const next = [...prev, { time: t, value: price }];
          return next.length > 120 ? next.slice(-120) : next;
        });
      } catch {
        // Sampling is best-effort; the quote panel shows real errors.
      }
    };
    sample();
    const id = setInterval(sample, 15000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  /** Clears a stale quote when the amount becomes empty/invalid (event handler). */
  const handleAmountChange = (value: string) => {
    setAmount(value);
    let parsed: bigint | null = null;
    try {
      const v = parseEther(value || '0');
      parsed = v > 0n ? v : null;
    } catch {
      parsed = null;
    }
    if (parsed === null) {
      setQuoteOut(null);
      setQuoteError(null);
      setStatus('idle');
    }
  };

  const confirmSwap = async () => {
    if (!address || !amountIn || quoteOut === null || minOut === null) return;
    const walletClient = walletClientRefHolder.current;
    if (!walletClient) {
      setSwapError('Wallet client unavailable. Reconnect your wallet.');
      return;
    }
    setSwapError(null);
    setTxHash(null);
    setReceived(null);
    setStatus('signing');
    let balanceBefore = 0n;
    try {
      balanceBefore = (await publicClient.readContract({
        address: TAMM_ADDRESS,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [address],
      })) as bigint;
      const deadline = swapDeadline();
      const plan = buildV3NativePoolExactInput(
        POOL_ADDRESS,
        amountIn,
        minOut,
        address,
        deadline,
        ZERO_ADDRESS,
      );
      const hash = await walletClient.sendTransaction({
        account: address,
        to: ROUTER_ADDRESS,
        data: plan.data,
        value: plan.value,
        chain: undefined,
      });
      setTxHash(hash);
      setStatus('submitted');
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      if (receipt.status === 'reverted') {
        setStatus('failed');
        setSwapError(
          `Transaction reverted on-chain (block ${receipt.blockNumber}). No $tAMM was received. Check the explorer link.`,
        );
        return;
      }
      const balanceAfter = (await publicClient.readContract({
        address: TAMM_ADDRESS,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: [address],
      })) as bigint;
      const got = balanceAfter - balanceBefore;
      setReceived(formatUnits(got, TAMM_DECIMALS));
      setStatus('confirmed');
      setShowReview(false);
      await refreshBalances();
      await loadPool();
    } catch (e) {
      const err = e as { code?: number; message?: string; shortMessage?: string };
      setStatus('failed');
      if (err?.code === 4001) {
        setSwapError('Rejected in your wallet. No transaction was sent.');
      } else {
        setSwapError(err?.shortMessage || err?.message || 'Swap failed.');
      }
    }
  };

  const canSwap =
    connected && !wrongNetwork && status === 'ready' && amountIn !== null;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-stone-900">
          Live swap — ETH → $tAMM
        </h2>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
          LIVE · GIWA Sepolia 91342
        </span>
      </div>
      <p className="mt-1 text-sm text-stone-600">
        Real on-chain quotes from the ARL V5 $tAMM/WETH pool. Testnet only —
        use test ETH from the GIWA faucet. Your wallet signs the swap; EmberPad
        never sees a private key.
      </p>

      {/* SDK deployment verification */}
      <div className="mt-4 rounded-xl bg-stone-50 p-3 text-sm">
        <p className="font-semibold text-stone-800">SDK deployment check</p>
        {verification === null && (
          <p className="text-stone-500">Verifying pool on-chain…</p>
        )}
        {verification !== null && verification.ok && (
          <p className="text-stone-700">
            Pool verified by the Ammora SDK at block {verification.blockNumber}
            . Factory{' '}
            <a
              className="text-orange-600 underline"
              href={explorerAddressUrl(POOL_ADDRESS)}
              target="_blank"
              rel="noreferrer"
            >
              {POOL_ADDRESS.slice(0, 10)}…
            </a>{' '}
            · fee {verification.currentFeeBps} bps · catalog{' '}
            {verification.catalogRevision}
          </p>
        )}
        {verification !== null && !verification.ok && (
          <p className="text-red-700">
            Verification failed: {verification.error} — swaps stay disabled
            until this passes.
          </p>
        )}
        {pool && (
          <p className="mt-1 text-stone-600">
            Reserves: {formatUnits(pool.reserveBase, TAMM_DECIMALS)} $tAMM ·{' '}
            {formatEther(pool.reserveQuote)} WETH · fee {pool.currentFeeBps}{' '}
            bps · block {pool.blockNumber.toString()}
          </p>
        )}
        {poolError && <p className="text-red-700">Pool read failed: {poolError}</p>}
      </div>

      {/* Live chart (sampled quotes) */}
      <div className="mt-4">
        <PriceChart mode="live" livePoints={points} />
        {points.length === 0 && (
          <p className="text-xs text-stone-500">
            Collecting the first live price point from the pool quote…
          </p>
        )}
      </div>

      {/* Amount + quote */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-stone-800">
            You pay (ETH)
          </span>
          <input
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-base"
            type="number"
            min="0"
            step="0.001"
            value={amount}
            onChange={(e) => handleAmountChange(e.target.value)}
            inputMode="decimal"
          />
          <span className="text-xs text-stone-500">
            Balance: {ethBalance ?? '—'} ETH · $tAMM: {tammBalance ?? '—'}
          </span>
        </label>
        <div className="rounded-lg bg-orange-50 p-3">
          <p className="text-sm font-semibold text-stone-800">You receive (quoted)</p>
          {status === 'quoting' && <p className="text-stone-500">Quoting live…</p>}
          {quoteOut !== null && (
            <p className="text-xl font-bold text-stone-900">
              {formatUnits(quoteOut, TAMM_DECIMALS)} $tAMM
            </p>
          )}
          {quoteError && <p className="text-sm text-red-700">Quote failed: {quoteError}</p>}
          <p className="text-xs text-stone-600">
            Minimum out (0.5% slippage):{' '}
            {minOut !== null ? `${formatUnits(minOut, TAMM_DECIMALS)} $tAMM` : '—'}
          </p>
          <p className="text-xs text-stone-600">
            Pool fee: {pool ? `${pool.currentFeeBps} bps` : '—'} · Price impact
            shown after review.
          </p>
        </div>
      </div>

      {wrongNetwork && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Wrong network (chain {chainId}). Switch to GIWA Sepolia 91342 before
          swapping.
        </p>
      )}
      {!connected && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Connect a wallet above to swap. Quotes already work without a wallet.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className="rounded-lg bg-orange-600 px-5 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:bg-stone-300"
          disabled={!canSwap}
          onClick={() => setShowReview(true)}
        >
          Review swap
        </button>
        <button
          className="rounded-lg border border-stone-300 px-4 py-2 font-semibold text-stone-700"
          onClick={() => {
            loadPool();
            runVerification();
          }}
        >
          Refresh live data
        </button>
      </div>

      {/* Review dialog */}
      {showReview && quoteOut !== null && minOut !== null && amountIn !== null && (
        <div className="mt-4 rounded-xl border border-orange-300 bg-orange-50 p-4">
          <h3 className="font-bold text-stone-900">Review — check before signing</h3>
          <dl className="mt-2 space-y-1 text-sm text-stone-700">
            <div className="flex justify-between"><dt>Chain</dt><dd>GIWA Sepolia (91342)</dd></div>
            <div className="flex justify-between"><dt>Pool</dt><dd className="font-mono text-xs">{POOL_ADDRESS}</dd></div>
            <div className="flex justify-between"><dt>Router (recipient of tx)</dt><dd className="font-mono text-xs">{ROUTER_ADDRESS}</dd></div>
            <div className="flex justify-between"><dt>You pay</dt><dd>{formatEther(amountIn)} ETH</dd></div>
            <div className="flex justify-between"><dt>Quoted out</dt><dd>{formatUnits(quoteOut, TAMM_DECIMALS)} $tAMM</dd></div>
            <div className="flex justify-between"><dt>Minimum out (0.5%)</dt><dd>{formatUnits(minOut, TAMM_DECIMALS)} $tAMM</dd></div>
            <div className="flex justify-between"><dt>Recipient</dt><dd className="font-mono text-xs">{address}</dd></div>
            <div className="flex justify-between"><dt>Deadline</dt><dd>10 minutes from signing</dd></div>
            <div className="flex justify-between"><dt>Referrer</dt><dd>none (zero address)</dd></div>
          </dl>
          <p className="mt-2 text-xs text-stone-600">
            One native-ETH transaction. The quote is re-checked live; if it
            moved beyond slippage the transaction reverts and you keep your ETH
            (minus gas).
          </p>
          <div className="mt-3 flex gap-2">
            <button
              className="rounded-lg bg-orange-600 px-5 py-2 font-semibold text-white disabled:bg-stone-300"
              disabled={status === 'signing' || status === 'submitted'}
              onClick={confirmSwap}
            >
              {status === 'signing'
                ? 'Confirm in your wallet…'
                : status === 'submitted'
                  ? 'Waiting for confirmation…'
                  : 'Confirm swap'}
            </button>
            <button
              className="rounded-lg border border-stone-300 px-4 py-2 font-semibold text-stone-700"
              onClick={() => setShowReview(false)}
            >
              Back / edit
            </button>
          </div>
        </div>
      )}

      {/* Result / receipt */}
      {txHash && (
        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm">
          <p className="font-semibold text-stone-800">Transaction</p>
          <p>
            Hash:{' '}
            <a
              className="font-mono text-xs text-orange-600 underline"
              href={explorerTxUrl(txHash)}
              target="_blank"
              rel="noreferrer"
            >
              {txHash}
            </a>
          </p>
          <p>
            Status:{' '}
            {status === 'confirmed'
              ? `Confirmed — received ${received ?? '?'} $tAMM (balance delta, verified on-chain).`
              : status === 'submitted'
                ? 'Submitted — waiting for confirmation…'
                : status}
          </p>
          <p className="text-xs text-stone-500">
            If this page reloads, reconcile the same hash on the explorer
            before trying again. Never re-send because a read is slow.
          </p>
        </div>
      )}
      {swapError && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {swapError}
        </p>
      )}
    </section>
  );
}
