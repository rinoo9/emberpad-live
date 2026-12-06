// ARL V5 deployment pins for SDK on-chain verification.
//
// The pins below are the public derived V5 deployment published by the
// Race Swap reference build (https://wldrc.github.io/ammora-race-swap/,
// revision "giwa-v5-derived-2026-11-22"): factory getters + keccak256 of
// each contract's runtime code + creation blocks from the GIWA explorer.
// The SDK re-verifies every pin and wiring on-chain before any plan
// (ArlV5FactoryClient.verifyDeploymentAtBlock / verifyPoolAtBlock).
//
// Verified live 2026-12-06 at block 43189408 — see docs/live-verification.md.
// Do NOT edit these addresses by hand; if the deployment changes, re-derive
// them from on-chain reads and record the new revision here.

import { createPublicClient, http } from 'viem';
import {
  ArlV5FactoryClient,
  normalizeArlV5Deployment,
} from '@ammora-protocol/sdk';
import { giwaSepolia, publicClient, POOL_ADDRESS } from './ammora';

export const V5_DEPLOYMENT_REVISION = 'giwa-v5-derived-2026-11-22';

export const v5Deployment = normalizeArlV5Deployment({
  schemaVersion: 1,
  abiVersion: 'arl-public-v5.1',
  chainId: 91342,
  revision: V5_DEPLOYMENT_REVISION,
  contracts: {
    controller: {
      address: '0x4Dd884649Fb2DAB27B918cd3e875Cf934a6fFc78',
      runtimeCodeHash:
        '0x4c7476883fdeb3f221460c04136a1fd87d72171a125388a1f261d0635d448f10',
      startBlock: 36388505n,
    },
    factory: {
      address: '0xC0Fc168DeD39DA53C11D5082D9303216C3c37375',
      runtimeCodeHash:
        '0xb1d6bafe3ae8d33cd7ef6644f8d4aba6291366de48eda543993e4782c2b29fb4',
      startBlock: 36388500n,
    },
    feePolicy: {
      address: '0x268E008734335411816739c5c3091bbF61eD3641',
      runtimeCodeHash:
        '0x740e954bc72b72e0c1661ef54399fbbda7bedd0d116c8daf2f16ba42346d58f3',
      startBlock: 36388482n,
    },
    implementation: {
      address: '0x13bF46FF9d0aEc90f32766205859117475b0FA1C',
      runtimeCodeHash:
        '0x9c3dd430818667536993f73183f6942282faa7a43f52eecd3fa6bba3c1bbe6ea',
      startBlock: 36388500n,
    },
    tokenPolicy: {
      address: '0xcD2b401124cc3C01998147CfB0F52111c2ac7611',
      runtimeCodeHash:
        '0xdb5e4bb300c932111ac68fe35f79752b6532217abecd31535ac7e59b06eda010',
      startBlock: 36388476n,
    },
    vault: {
      address: '0x1D296F4cf59B378414ba347bd20bAE49B0DfF04c',
      runtimeCodeHash:
        '0x2a8e4fc029cd2bafe85ce509a09b4dc326485c64cc3d7548160e13f5298a8562',
      startBlock: 36388500n,
    },
  },
  capabilities: {
    version: 1,
    revision: 'race-wallet-2026-11-22',
    mode: 'active',
    actions: ['swap'],
    reason:
      'Builder swap app: ETH->tAMM swap quotes and plans only; no pool creation, no liquidity ops.',
  },
});

export function getV5FactoryClient() {
  return new ArlV5FactoryClient(publicClient, v5Deployment);
}

export interface PoolVerification {
  ok: boolean;
  blockNumber: string;
  blockHash: string;
  catalogRevision: string;
  pool: string;
  creationCaller: string;
  baseToken: string;
  quoteToken: string;
  currentFeeBps: number;
  error?: string;
}

/** Runs the SDK's on-chain deployment + pool verification (read-only). */
export async function verifyLivePool(): Promise<PoolVerification> {
  try {
    const client = getV5FactoryClient();
    const block = await publicClient.getBlockNumber();
    await client.verifyDeploymentAtBlock(block);
    const verified = await client.verifyPoolAtBlock(POOL_ADDRESS, block);
    return {
      ok: true,
      blockNumber: verified.blockNumber.toString(),
      blockHash: verified.blockHash,
      catalogRevision: verified.catalogRevision,
      pool: verified.pool,
      creationCaller: verified.creation.creationCaller,
      baseToken: verified.creation.policy.baseToken,
      quoteToken: verified.creation.policy.quoteToken,
      currentFeeBps:
        verified.current.feeState.currentStaticBaseFeeBps ?? 100,
    };
  } catch (e) {
    return {
      ok: false,
      blockNumber: '',
      blockHash: '',
      catalogRevision: V5_DEPLOYMENT_REVISION,
      pool: POOL_ADDRESS,
      creationCaller: '',
      baseToken: '',
      quoteToken: '',
      currentFeeBps: 0,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export { giwaSepolia };
export type { PublicClient } from 'viem';
export { createPublicClient, http };
