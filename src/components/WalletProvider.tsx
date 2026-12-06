// Wallet connection for EmberPad LIVE — injected wallets only (EIP-6963).
// No WalletConnect project ID is configured yet (see SETUP_REQUIRED.md), so
// mobile QR / deep-link wallets are marked unavailable in the UI.
// No seed phrase or private key is ever requested. The wallet signs each
// swap itself; EmberPad never holds keys.
//
// Behaviour:
// - Providers are discovered via EIP-6963 announce events, with a
//   window.ethereum (EIP-1193) fallback.
// - Accounts are requested ONLY after the user clicks Connect.
// - Wrong network -> explicit switch to GIWA Sepolia 91342; if the chain is
//   missing from the wallet we add it first, then switch.
// - accountsChanged / chainChanged update state; disconnect clears only the
//   app's session (injected wallets keep their site authorisation — the UI
//   says so plainly).

'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createWalletClient, custom, formatEther, type Address } from 'viem';
import {
  CHAIN_ID,
  CHAIN_ID_HEX,
  EXPLORER_URL,
  RPC_URL,
  TAMM_ADDRESS,
  WETH_ADDRESS,
  ERC20_ABI,
  explorerAddressUrl,
  giwaSepolia,
  publicClient,
} from '@/lib/ammora';

export interface DiscoveredWallet {
  uuid: string;
  name: string;
  icon: string;
  rdns: string;
  provider: EIP1193Provider;
}

export interface EIP1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    handler: (...args: unknown[]) => void,
  ) => void;
  isMetaMask?: boolean;
}

interface WalletState {
  address: Address | null;
  chainId: number | null;
  ethBalance: string | null;
  tammBalance: string | null;
  wethBalance: string | null;
  wallets: DiscoveredWallet[];
  injectedAvailable: boolean;
  connecting: boolean;
  error: string | null;
  connect: (provider?: EIP1193Provider) => Promise<void>;
  disconnect: () => void;
  switchToGiwa: () => Promise<void>;
  refreshBalances: () => Promise<void>;
}

const WalletContext = createContext<WalletState | null>(null);

const GIWA_CHAIN_PARAMS = {
  chainId: CHAIN_ID_HEX,
  chainName: 'GIWA Sepolia',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: [RPC_URL],
  blockExplorerUrls: [EXPLORER_URL],
};

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [ethBalance, setEthBalance] = useState<string | null>(null);
  const [tammBalance, setTammBalance] = useState<string | null>(null);
  const [wethBalance, setWethBalance] = useState<string | null>(null);
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const providerRef = useRef<EIP1193Provider | null>(null);

  const injectedAvailable = useMemo(
    () =>
      wallets.length > 0 ||
      typeof window !== 'undefined' &&
        typeof (window as unknown as { ethereum?: unknown }).ethereum !==
          'undefined',
    [wallets],
  );

  const refreshBalances = useCallback(async (forAddress?: Address) => {
    const target = forAddress ?? address;
    if (!target) return;
    try {
      const [eth, tamm, weth] = await Promise.all([
        publicClient.getBalance({ address: target }),
        publicClient.readContract({
          address: TAMM_ADDRESS,
          abi: ERC20_ABI,
          functionName: 'balanceOf',
          args: [target],
        }),
        publicClient.readContract({
          address: WETH_ADDRESS,
          abi: ERC20_ABI,
          functionName: 'balanceOf',
          args: [target],
        }),
      ]);
      setEthBalance(formatEther(eth));
      // $tAMM has 6 decimals; WETH has 18.
      setTammBalance((Number(tamm) / 1e6).toFixed(6));
      setWethBalance(formatEther(weth));
    } catch {
      // Balances are best-effort; the swap flow re-reads before signing.
    }
  }, [address]);

  // EIP-6963 discovery.
  useEffect(() => {
    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent).detail as {
        info: { uuid: string; name: string; icon: string; rdns: string };
        provider: EIP1193Provider;
      };
      setWallets((prev) => {
        if (prev.some((w) => w.uuid === detail.info.uuid)) return prev;
        return [...prev, { ...detail.info, provider: detail.provider }];
      });
    };
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    return () =>
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
  }, []);

  const switchToGiwa = useCallback(async () => {
    const provider = providerRef.current;
    if (!provider) throw new Error('No wallet provider connected.');
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: CHAIN_ID_HEX }],
      });
    } catch (e) {
      const err = e as { code?: number };
      // 4902 = chain not added to the wallet yet.
      if (err?.code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [GIWA_CHAIN_PARAMS],
        });
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: CHAIN_ID_HEX }],
        });
      } else {
        throw e;
      }
    }
    setChainId(CHAIN_ID);
  }, []);

  const connect = useCallback(
    async (provider?: EIP1193Provider) => {
      setConnecting(true);
      setError(null);
      try {
        const injected =
          provider ??
          wallets[0]?.provider ??
          (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
        if (!injected) {
          throw new Error(
            'No injected wallet found. Install MetaMask or another EIP-6963 wallet, then retry.',
          );
        }
        providerRef.current = injected;
        const client = createWalletClient({
          chain: giwaSepolia,
          transport: custom(injected),
        });
        walletClientRefHolder.current = client;
        const [account] = await client.requestAddresses();
        if (!account) throw new Error('Wallet returned no account.');
        const id = await client.getChainId();
        setAddress(account);
        setChainId(id);
        void refreshBalances(account);
        if (id !== CHAIN_ID) {
          await switchToGiwa();
        }
        const onAccountsChanged = (accounts: unknown) => {
          const list = accounts as string[];
          if (!list || list.length === 0) {
            setAddress(null);
            setEthBalance(null);
            setTammBalance(null);
            setWethBalance(null);
          } else {
            setAddress(list[0] as Address);
            void refreshBalances(list[0] as Address);
          }
        };
        const onChainChanged = (idHex: unknown) => {
          setChainId(parseInt(String(idHex), 16));
        };
        injected.on?.('accountsChanged', onAccountsChanged);
        injected.on?.('chainChanged', onChainChanged);
      } catch (e) {
        const err = e as { code?: number; message?: string; shortMessage?: string };
        if (err?.code === 4001) {
          setError('Connection rejected in your wallet. Nothing was connected.');
        } else if (err?.code === -32002) {
          setError('A wallet request is already pending. Check your wallet and try again.');
        } else {
          setError(err?.shortMessage || err?.message || 'Wallet connection failed.');
        }
        throw e;
      } finally {
        setConnecting(false);
      }
    },
    [wallets, switchToGiwa, refreshBalances],
  );

  const disconnect = useCallback(() => {
    providerRef.current = null;
    walletClientRefHolder.current = null;
    setAddress(null);
    setChainId(null);
    setEthBalance(null);
    setTammBalance(null);
    setWethBalance(null);
    setError(null);
    // Note: this clears EmberPad's session only. Injected wallets keep their
    // site authorisation until revoked inside the wallet itself.
  }, []);

  const value: WalletState = {
    address,
    chainId,
    ethBalance,
    tammBalance,
    wethBalance,
    wallets,
    injectedAvailable,
    connecting,
    error,
    connect,
    disconnect,
    switchToGiwa,
    refreshBalances,
  };

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>.');
  return ctx;
}

export function getWalletClient() {
  return walletClientRefHolder.current;
}

// Exposed for the swap flow: the viem wallet client of the connected wallet.
// Kept outside React state so the send step can use the live client.
export const walletClientRefHolder: {
  current: ReturnType<typeof createWalletClient> | null;
} = { current: null };

export { explorerAddressUrl };
