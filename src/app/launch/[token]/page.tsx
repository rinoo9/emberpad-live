import { notFound } from 'next/navigation';
import Link from 'next/link';
import PriceChart from '@/components/PriceChart';
import { DEMO_TOKENS, demoCandles } from '@/lib/demo-tokens';

/** Prerender one static page per demo token (all 14 are known at build time). */
export function generateStaticParams() {
  return DEMO_TOKENS.map((t) => ({ token: t.symbol.toLowerCase() }));
}

export default async function TokenDetailPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const t = DEMO_TOKENS.find(
    (d) => d.symbol.toLowerCase() === token.toLowerCase(),
  );
  if (!t) notFound();

  const candles = demoCandles(t.seed, t.priceUsd);

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-semibold text-orange-600">
        ← Back to Discover
      </Link>
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-2xl font-black text-orange-700">
            {t.symbol[0]}
          </span>
          <div>
            <h1 className="text-2xl font-black text-stone-900">
              {t.name} <span className="text-stone-500">${t.symbol}</span>
            </h1>
            <p className="text-sm text-stone-600">{t.description}</p>
          </div>
          <span className="ml-auto rounded-full bg-stone-200 px-3 py-1 text-xs font-bold text-stone-700">
            DEMO TOKEN — NOT ON-CHAIN
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Price (demo)</p>
            <p className="font-bold">${t.priceUsd.toFixed(4)}</p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-stone-500">24h (demo)</p>
            <p className="font-bold">{t.change24h}%</p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Market cap (demo)</p>
            <p className="font-bold">${t.marketCapUsd.toLocaleString()}</p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3">
            <p className="text-xs text-stone-500">Holders (demo)</p>
            <p className="font-bold">{t.holders.toLocaleString()}</p>
          </div>
        </div>
        <div className="mt-4">
          <PriceChart mode="demo" demoCandles={candles} />
        </div>
        <div className="mt-3">
          <div className="h-2 overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full bg-orange-500"
              style={{ width: `${t.progress}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Graduation progress {t.progress}% of the 6.5 WETH demo target ·
            phase: {t.phase}
          </p>
        </div>
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          This token is fictional. There is no pool, no curve and no trading
          for it. To trade something real on this site, use the live ETH →{' '}
          $tAMM swap on the{' '}
          <Link href="/live" className="font-semibold underline">
            Live Swap page
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
