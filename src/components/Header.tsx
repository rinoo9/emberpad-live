'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CHAIN_ID, explorerAddressUrl } from '@/lib/ammora';
import { useWallet } from './WalletProvider';

export default function Header() {
  const {
    address,
    chainId,
    ethBalance,
    tammBalance,
    wallets,
    injectedAvailable,
    connecting,
    error,
    connect,
    disconnect,
    switchToGiwa,
  } = useWallet();
  const [showWallets, setShowWallets] = useState(false);
  const wrongNetwork = address !== null && chainId !== CHAIN_ID;

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-lg font-black text-white">
            E
          </span>
          <span className="text-xl font-black tracking-tight text-stone-900">
            Ember<span className="text-orange-600">Pad</span>
          </span>
        </Link>
        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-700">
          LIVE · GIWA Sepolia
        </span>
        <nav className="ml-2 flex flex-wrap gap-4 text-sm font-semibold text-stone-700">
          <Link href="/">Discover</Link>
          <Link href="/live">Live Swap</Link>
          <Link href="/create">Create</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {address === null ? (
            <div className="relative">
              <button
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:bg-stone-300"
                disabled={connecting}
                onClick={() => setShowWallets((v) => !v)}
              >
                {connecting ? 'Connecting…' : 'Connect wallet'}
              </button>
              {showWallets && (
                <div className="absolute right-0 z-10 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-3 shadow-lg">
                  {wallets.length > 0 ? (
                    wallets.map((w) => (
                      <button
                        key={w.uuid}
                        className="mb-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold text-stone-800 hover:bg-orange-50"
                        onClick={() => {
                          setShowWallets(false);
                          connect(w.provider);
                        }}
                      >
                        {w.icon && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={w.icon} alt="" className="h-6 w-6 rounded" />
                        )}
                        {w.name}
                      </button>
                    ))
                  ) : (
                    <button
                      className="w-full rounded-lg px-2 py-2 text-left text-sm font-semibold text-stone-800 hover:bg-orange-50"
                      onClick={() => {
                        setShowWallets(false);
                        connect();
                      }}
                    >
                      Injected wallet (MetaMask / browser wallet)
                    </button>
                  )}
                  <p className="mt-2 text-xs text-stone-500">
                    {injectedAvailable
                      ? 'Only injected (EIP-6963) wallets are supported right now.'
                      : 'No injected wallet detected. Install MetaMask or another EIP-6963 wallet.'}{' '}
                    WalletConnect QR is not configured yet — see SETUP_REQUIRED.md.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href={explorerAddressUrl(address)}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-stone-100 px-3 py-2 font-mono text-xs text-stone-800"
              >
                {address.slice(0, 6)}…{address.slice(-4)}
              </a>
              <span className="hidden text-xs text-stone-600 sm:inline">
                {ethBalance ?? '—'} ETH · {tammBalance ?? '—'} $tAMM
              </span>
              {wrongNetwork && (
                <button
                  className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white"
                  onClick={switchToGiwa}
                >
                  Switch to GIWA Sepolia
                </button>
              )}
              <button
                className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700"
                onClick={disconnect}
              >
                Disconnect
              </button>
            </div>
          )}
        </div>
      </div>
      {error && (
        <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {error}
        </p>
      )}
      {address !== null && (
        <p className="border-t border-stone-100 bg-stone-50 px-4 py-1 text-center text-xs text-stone-500">
          Disconnect clears EmberPad&apos;s session only — your wallet keeps its
          site authorisation until you revoke it inside the wallet.
        </p>
      )}
    </header>
  );
}
