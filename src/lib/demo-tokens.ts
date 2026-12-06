// DEMO tokens — fictional data, clearly separated from the LIVE swap.
// These tokens do NOT exist on-chain. They are the same demo catalog as the
// public EmberPad demo site, kept so Discover / token detail still work
// without a wallet. Never mix demo balances, prices or receipts into the
// LIVE section; live mode reads only from GIWA Sepolia (see src/lib/ammora).

export interface DemoToken {
  symbol: string;
  name: string;
  description: string;
  priceUsd: number;
  change24h: number;
  marketCapUsd: number;
  holders: number;
  progress: number; // graduation progress 0-100
  phase: 'New' | 'Near graduation' | 'Graduated';
  seed: number;
}

export const DEMO_TOKENS: DemoToken[] = [
  { symbol: 'EMBER', name: 'Ember Core', description: 'The flagship EmberPad demo token. Fictional — for UI preview only.', priceUsd: 0.0042, change24h: 18.4, marketCapUsd: 420000, holders: 1284, progress: 82, phase: 'Near graduation', seed: 11 },
  { symbol: 'FLARE', name: 'Flare Fox', description: 'A playful fox-themed demo token.', priceUsd: 0.0011, change24h: -6.2, marketCapUsd: 110000, holders: 642, progress: 34, phase: 'New', seed: 22 },
  { symbol: 'SPARK', name: 'Sparkline', description: 'Chart-loving demo token with a steady climb.', priceUsd: 0.0098, change24h: 42.7, marketCapUsd: 980000, holders: 3102, progress: 91, phase: 'Near graduation', seed: 33 },
  { symbol: 'CINDER', name: 'Cinder Cat', description: 'Slow-burning cat coin, demo only.', priceUsd: 0.0006, change24h: 3.1, marketCapUsd: 60000, holders: 311, progress: 12, phase: 'New', seed: 44 },
  { symbol: 'BLAZE', name: 'Blaze Runner', description: 'Graduated demo token — shows the post-graduation view.', priceUsd: 0.021, change24h: 8.9, marketCapUsd: 2100000, holders: 5400, progress: 100, phase: 'Graduated', seed: 55 },
  { symbol: 'ASH', name: 'Ash Protocol', description: 'Governance-flavoured demo token.', priceUsd: 0.0027, change24h: -12.5, marketCapUsd: 270000, holders: 918, progress: 47, phase: 'New', seed: 66 },
  { symbol: 'KINDLE', name: 'Kindle DAO', description: 'Community demo token.', priceUsd: 0.0055, change24h: 22.3, marketCapUsd: 550000, holders: 1876, progress: 68, phase: 'Near graduation', seed: 77 },
  { symbol: 'PYRO', name: 'Pyro Pepe', description: 'Meme demo token.', priceUsd: 0.0003, change24h: 64.1, marketCapUsd: 30000, holders: 2044, progress: 21, phase: 'New', seed: 88 },
  { symbol: 'COAL', name: 'Coal Miner', description: 'Mining-themed demo token.', priceUsd: 0.0018, change24h: -2.4, marketCapUsd: 180000, holders: 523, progress: 55, phase: 'New', seed: 99 },
  { symbol: 'INFERNO', name: 'Inferno Inu', description: 'Graduated demo token with a live-looking pool card.', priceUsd: 0.013, change24h: 11.2, marketCapUsd: 1300000, holders: 4210, progress: 100, phase: 'Graduated', seed: 111 },
  { symbol: 'LANTERN', name: 'Lantern Finance', description: 'DeFi-flavoured demo token.', priceUsd: 0.0074, change24h: 5.6, marketCapUsd: 740000, holders: 1533, progress: 73, phase: 'Near graduation', seed: 122 },
  { symbol: 'SMOKE', name: 'Smoke Signal', description: 'Signal-boosting demo token.', priceUsd: 0.0009, change24h: -8.8, marketCapUsd: 90000, holders: 401, progress: 18, phase: 'New', seed: 133 },
  { symbol: 'HEARTH', name: 'Hearthstone', description: 'Cosy home-base demo token.', priceUsd: 0.0033, change24h: 14.9, marketCapUsd: 330000, holders: 1102, progress: 61, phase: 'New', seed: 144 },
  { symbol: 'WILDFIRE', name: 'Wildfire', description: 'Fast-moving demo token.', priceUsd: 0.015, change24h: 31.5, marketCapUsd: 1500000, holders: 3890, progress: 96, phase: 'Near graduation', seed: 155 },
];

/** Deterministic pseudo-random generator so demo charts are stable per token. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DemoCandle {
  time: number; // unix seconds, daily bars
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** 60 deterministic daily demo candles ending 2026-12-06. Fictional data.
 *  The end date is a fixed constant (not Date.now()) so the pages can be
 *  statically prerendered. */
export function demoCandles(seed: number, startPrice: number): DemoCandle[] {
  const rand = mulberry32(seed);
  const out: DemoCandle[] = [];
  let price = startPrice * 0.6;
  const day = 86400;
  const today = 1796515200; // 2026-12-06 00:00 UTC
  for (let i = 59; i >= 0; i--) {
    const t = today - i * day;
    const open = price;
    const drift = (rand() - 0.47) * 0.22;
    const close = Math.max(0.00001, open * (1 + drift));
    const high = Math.max(open, close) * (1 + rand() * 0.06);
    const low = Math.min(open, close) * (1 - rand() * 0.06);
    out.push({ time: t, open, high, low, close, volume: Math.round(1000 + rand() * 9000) });
    price = close;
  }
  return out;
}
