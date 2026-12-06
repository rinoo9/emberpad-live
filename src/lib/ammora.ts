// EmberPad LIVE — Ammora SDK 0.3.9 on GIWA Sepolia (chain 91342).
// Testnet only. No private keys, no mainnet, no real funds.
// Sources:
// - https://docs.ammora.org/ai/sdk-quickstart.md (SDK 0.3.9, Math 0.3.0)
// - Race Swap reference: https://wldrc.github.io/ammora-race-swap/
//   (ETH -> $tAMM swap, live pool quotes, wallet-signed swaps)

import { createPublicClient, http } from 'viem';
import { arlV5PoolAbi, giwaSepoliaAutoRouteDeployment } from '@ammora-protocol/sdk';

export const CHAIN_ID = 91342;
export const CHAIN_ID_HEX = '0x164E6';
export const RPC_URL =
  process.env.NEXT_PUBLIC_GIWA_RPC ?? 'https://sepolia-rpc.giwa.io';
export const EXPLORER_URL = 'https://sepolia-explorer.giwa.io';

/** GIWA Sepolia chain definition for viem (matches the SDK catalog). */
export const giwaSepolia = {
  id: CHAIN_ID,
  name: 'GIWA Sepolia',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: 'Explorer', url: EXPLORER_URL } },
} as const;

/**
 * ARL V5 $tAMM / WETH pool used by the Race Swap reference build.
 * Verified live 2026-12-06: baseToken = $tAMM, quoteToken = WETH,
 * currentFeeBps = 100, reserves read from chain (see docs/live-verification.md).
 */
export const POOL_ADDRESS =
  '0x1EF92A6a9BB4bBed2b385Dd5E688F88e7965BCf8' as const;
/** V5 native router that receives the swapPoolExactInNative call. */
export const ROUTER_ADDRESS =
  '0x4FC91b90087288520A7bB4aA7Ab5441bb4E9C496' as const;
export const WETH_ADDRESS =
  '0x4200000000000000000000000000000000000006' as const;
export const TAMM_ADDRESS =
  '0x10B3Cc2fc981277Ada576891CF649D0ABA768B06' as const;

export const ZERO_ADDRESS =
  '0x0000000000000000000000000000000000000000' as const;

/** $tAMM has 6 decimals (verified live via ERC20 decimals()). */
export const TAMM_DECIMALS = 6;
/** Default slippage for the live swap: 50 bps = 0.5% (Race Swap default). */
export const DEFAULT_SLIPPAGE_BPS = 50n;
/** Swap deadline: 10 minutes from plan time (Race Swap default). */
export const SWAP_DEADLINE_SECONDS = 600n;

export const ERC20_ABI = [
  {
    type: 'function',
    name: 'decimals',
    inputs: [],
    outputs: [{ type: 'uint8' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'symbol',
    inputs: [],
    outputs: [{ type: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'name',
    inputs: [],
    outputs: [{ type: 'string' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [{ name: 'a', type: 'address' }],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
] as const;

/** Read-only public client against the GIWA Sepolia RPC. */
export const publicClient = createPublicClient({
  chain: giwaSepolia,
  transport: http(RPC_URL),
});

/** The SDK's published auto-route V4 deployment catalog (no RPC needed). */
export const autoRouteDeployment = giwaSepoliaAutoRouteDeployment;

export { arlV5PoolAbi };

export interface PoolState {
  baseToken: `0x${string}`;
  quoteToken: `0x${string}`;
  currentFeeBps: number;
  reserveBase: bigint;
  reserveQuote: bigint;
  blockNumber: bigint;
}

export async function readPoolState(): Promise<PoolState> {
  const blockNumber = await publicClient.getBlockNumber();
  const [baseToken, quoteToken, currentFeeBps, reserveBase, reserveQuote] =
    await Promise.all([
      publicClient.readContract({
        address: POOL_ADDRESS,
        abi: arlV5PoolAbi,
        functionName: 'baseToken',
      }),
      publicClient.readContract({
        address: POOL_ADDRESS,
        abi: arlV5PoolAbi,
        functionName: 'quoteToken',
      }),
      publicClient.readContract({
        address: POOL_ADDRESS,
        abi: arlV5PoolAbi,
        functionName: 'currentFeeBps',
      }),
      publicClient.readContract({
        address: POOL_ADDRESS,
        abi: arlV5PoolAbi,
        functionName: 'reserveBase',
      }),
      publicClient.readContract({
        address: POOL_ADDRESS,
        abi: arlV5PoolAbi,
        functionName: 'reserveQuote',
      }),
    ]);
  return {
    baseToken,
    quoteToken,
    currentFeeBps: Number(currentFeeBps),
    reserveBase,
    reserveQuote,
    blockNumber,
  };
}

/** Live on-chain quote: how much $tAMM does `amountIn` ETH buy? */
export async function quoteExactIn(amountIn: bigint): Promise<bigint> {
  return publicClient.readContract({
    address: POOL_ADDRESS,
    abi: arlV5PoolAbi,
    functionName: 'quoteExactIn',
    args: [WETH_ADDRESS, amountIn],
  });
}

/** Minimum output for a quote at the given slippage (bps). Never 0 when out > 0. */
export function minimumOut(amountOut: bigint, slippageBps: bigint): bigint {
  if (amountOut === 0n) return 0n;
  const min = (amountOut * (10000n - slippageBps)) / 10000n;
  return min === 0n ? 1n : min;
}

/** Swap deadline: 10 minutes from now, as a unix timestamp (bigint). */
export function swapDeadline(): bigint {
  return BigInt(Math.floor(Date.now() / 1000)) + SWAP_DEADLINE_SECONDS;
}

export function explorerTxUrl(hash: string): string {
  return `${EXPLORER_URL}/tx/${hash}`;
}

export function explorerAddressUrl(address: string): string {
  return `${EXPLORER_URL}/address/${address}`;
}
