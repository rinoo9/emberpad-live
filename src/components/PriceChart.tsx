// TradingView Lightweight Charts wrapper (official lightweight-charts package).
//
// This is the Lightweight Charts preview, NOT TradingView Advanced Charts:
// Advanced Charts needs authorised library access/assets the owner has not
// supplied yet (see SETUP_REQUIRED.md). The chart below is labelled
// accordingly wherever it is used.
//
// Two data modes:
// - "live": a line series of live spot prices sampled from the pool quote.
//   No indexed history exists yet, so the series starts empty and fills as
//   quotes are sampled. Honest about its coverage.
// - "demo": deterministic fictional daily candles for a DEMO token.

'use client';

import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  LineSeries,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from 'lightweight-charts';
import type { DemoCandle } from '@/lib/demo-tokens';

export interface LivePoint {
  time: number; // unix seconds
  value: number; // $tAMM per 1 ETH
}

interface Props {
  mode: 'live' | 'demo';
  demoCandles?: DemoCandle[];
  livePoints?: LivePoint[];
  height?: number;
}

export default function PriceChart({
  mode,
  demoCandles,
  livePoints,
  height = 280,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const seriesRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#57534e',
      },
      grid: { vertLines: { color: '#f5f5f4' }, horzLines: { color: '#f5f5f4' } },
      timeScale: { timeVisible: true },
    });
    chartRef.current = chart;
    if (mode === 'demo') {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: '#ea580c',
        downColor: '#78716c',
        wickUpColor: '#ea580c',
        wickDownColor: '#78716c',
        borderVisible: false,
      });
      seriesRef.current = series;
    } else {
      const series = chart.addSeries(LineSeries, {
        color: '#ea580c',
        lineWidth: 2,
        priceFormat: { type: 'price', precision: 2, minMove: 0.01 },
      });
      seriesRef.current = series;
    }
    const onResize = () => {
      chart.applyOptions({ width: containerRef.current?.clientWidth ?? 600 });
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [mode, height]);

  useEffect(() => {
    if (!seriesRef.current) return;
    if (mode === 'demo' && demoCandles) {
      seriesRef.current.setData(
        demoCandles.map((c) => ({
          time: c.time as UTCTimestamp,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        })),
      );
    } else if (mode === 'live' && livePoints) {
      seriesRef.current.setData(
        livePoints.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })),
      );
    }
  }, [mode, demoCandles, livePoints]);

  return (
    <div>
      <div ref={containerRef} style={{ width: '100%' }} />
      <p className="mt-1 text-xs text-stone-500">
        {mode === 'live'
          ? 'TradingView Lightweight Charts preview — live spot price sampled from the $tAMM/WETH pool quote. No indexed history yet; points accumulate while this page is open. Advanced Charts access is not configured.'
          : 'TradingView Lightweight Charts preview — fictional DEMO candles. Not market data.'}
      </p>
    </div>
  );
}
