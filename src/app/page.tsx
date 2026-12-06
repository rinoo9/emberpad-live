'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import LiveSwap from '@/components/LiveSwap';
import { DEMO_TOKENS } from '@/lib/demo-tokens';

type Phase = 'All' | 'New' | 'Near graduation' | 'Graduated';

export default function Home() {
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<Phase>('All');

  const tokens = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_TOKENS.filter(
      (t) =>
        (phase === 'All' || t.phase === phase) &&
        (q === '' ||
          t.symbol.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q)),
    );
  }, [query, phase]);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-black tracking-tight text-stone-900">
          Ember<span className="text-orange-600">Pad</span> — live on GIWA Sepolia
        </h1>
        <p className="mt-2 max-w-3xl text-stone-600">
          Discover demo launches below, and swap real testnet ETH for $tAMM on
          the live Ammora pool. The two are kept separate on purpose: demo
          tokens are fictional UI data, the swap reads and writes the real
          GIWA Sepolia chain (testnet only).
        </p>
      </section>

      <LiveSwap />

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-stone-900">
            Discover launches{' '}
            <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-bold text-stone-700">
              DEMO
            </span>
          </h2>
          <input
            className="w-full max-w-xs rounded-lg border border-stone-300 px-3 py-2 text-sm"
            placeholder="Search name or symbol…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['All', 'New', 'Near graduation', 'Graduated'] as Phase[]).map(
            (p) => (
              <button
                key={p}
                onClick={() => setPhase(p)}
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  phase === p
                    ? 'bg-orange-600 text-white'
                    : 'bg-stone-100 text-stone-700'
                }`}
              >
                {p}
              </button>
            ),
          )}
        </div>
        <p className="mt-2 text-xs text-stone-500">
          Fictional demo tokens for UI preview only. They have no on-chain
          price, no pool and no trading — the only live market on this site is
          the ETH → $tAMM swap above.
        </p>
        {tokens.length === 0 && (
          <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
            No demo tokens match. Clear the search or pick another phase.
          </p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tokens.map((t) => (
            <Link
              key={t.symbol}
              href={`/launch/${t.symbol.toLowerCase()}`}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-orange-400"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-lg font-black text-orange-700">
                  {t.symbol[0]}
                </span>
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">
                  {t.phase}
                </span>
              </div>
              <p className="mt-3 font-bold text-stone-900">
                {t.name}{' '}
                <span className="text-stone-500">${t.symbol}</span>
              </p>
              <p className="text-sm text-stone-600">
                ${t.priceUsd.toFixed(4)} ·{' '}
                <span
                  className={t.change24h >= 0 ? 'text-orange-600' : 'text-stone-500'}
                >
                  {t.change24h >= 0 ? '+' : ''}
                  {t.change24h}%
                </span>{' '}
                · {t.holders.toLocaleString()} holders
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full bg-orange-500"
                  style={{ width: `${t.progress}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-stone-500">
                Graduation {t.progress}% of 6.5 WETH target (demo)
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
