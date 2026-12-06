import type { Metadata } from 'next';
import LiveSwap from '@/components/LiveSwap';

export const metadata: Metadata = {
  title: 'Live Swap — EmberPad',
  description:
    'Swap testnet ETH for $tAMM on the live Ammora ARL V5 pool (GIWA Sepolia 91342, SDK 0.3.9).',
};

export default function LivePage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-black tracking-tight text-stone-900">
          Live swap
        </h1>
        <p className="mt-2 max-w-3xl text-stone-600">
          This is the only live market on EmberPad. Everything on this page
          reads from GIWA Sepolia: pool reserves, the on-chain quote, and the
          SDK deployment verification. A swap is one native-ETH transaction
          that your wallet signs — EmberPad never auto-sends, never holds
          keys, and never substitutes demo numbers when a live read fails.
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-stone-700">
          <li>Connect an injected wallet and switch to GIWA Sepolia (91342).</li>
          <li>Get test ETH from the GIWA faucet (see README / SETUP_REQUIRED.md).</li>
          <li>Enter an amount, review the live quote, then confirm in your wallet.</li>
          <li>Wait for the receipt — the actual $tAMM received is reconciled from your on-chain balance delta and linked to the explorer.</li>
        </ol>
      </section>
      <LiveSwap />
    </div>
  );
}
