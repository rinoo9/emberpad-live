import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Create a token — EmberPad',
  description:
    'Live token creation on EmberPad is not enabled yet: it needs a qualified, graduation-ready Config. Status and next steps.',
};

export default function CreatePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black tracking-tight text-stone-900">
        Create a token
      </h1>
      <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
        <h2 className="text-lg font-bold text-amber-900">
          Live creation is BLOCKED — no qualified Config yet
        </h2>
        <p className="mt-2 text-sm text-amber-900">
          Creating a real token goes through the Ammora LaunchFactory with a
          reviewed, graduation-qualified Config. EmberPad does not have one
          yet, and it must not invent one: a wrong Config can sell out its
          whole supply and then fail migration.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-900">
          <li>
            <strong>Config #6 is blocked</strong> for new launches (chain
            91342 / Registry 0x6d043014972b87406C4757a5f2d655A24e0b0aF9 /
            hash 0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667):
            its curve can sell all 1,000,000,000 base tokens but needs
            another ~333,333,333 base tokens for the graduation pool.
          </li>
          <li>
            Config #10 has a historical testnet graduation example, but it is{' '}
            <strong>not an automatic replacement</strong> and not the 6.5 WETH
            profile.
          </li>
          <li>
            The recommended default is a 6.5 WETH net-quote-reserve target
            (6,500,000,000,000,000,000 raw units, 18 decimals), with total
            supply ≥ curve base sold + migration base required + locked base.
          </li>
        </ul>
      </section>
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-stone-900">
          What the owner must do next
        </h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-stone-700">
          <li>
            Author a complete Config (supply, curve segments, fees,
            recipients, LP allocation/locks, vesting, 6.5 WETH threshold) and
            reconcile the curve + migration budgets — see{' '}
            <code>SETUP_REQUIRED.md</code> and the launchpad graduation guide
            at docs.ammora.org.
          </li>
          <li>
            Preview it with the SDK (<code>launch:fee-config</code> /{' '}
            <code>launch:config-json</code>) and register it once from the
            Config-owner wallet.
          </li>
          <li>
            Record the real chain + registry + configId + configHash in{' '}
            <code>SETUP_REQUIRED.md</code>, then the Create wizard can be
            wired to <code>launch:create-launch</code> with receipt
            reconciliation.
          </li>
          <li>
            Until then, the live part of EmberPad is the ETH → $tAMM swap on
            the <Link href="/live" className="font-semibold text-orange-600 underline">Live Swap page</Link> —
            that is the flow to submit for the Ammora Builder mission first.
          </li>
        </ol>
      </section>
    </div>
  );
}
