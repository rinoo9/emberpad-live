// Attempt SDK deployment/pool verification using the public Race Swap derived
// V5 deployment pins (https://wldrc.github.io/ammora-race-swap/, revision
// giwa-v5-derived-2026-11-22). Read-only, no signing.
import { createPublicClient, http } from 'viem';
import { ArlV5FactoryClient, normalizeArlV5Deployment } from '@ammora-protocol/sdk';

const RPC = 'https://sepolia-rpc.giwa.io';
const POOL = '0x1EF92A6a9BB4bBed2b385Dd5E688F88e7965BCf8';
const deployment = normalizeArlV5Deployment({
  schemaVersion: 1,
  abiVersion: 'arl-public-v5.1',
  chainId: 91342,
  revision: 'giwa-v5-derived-2026-11-22',
  contracts: {
    controller: { address: '0x4Dd884649Fb2DAB27B918cd3e875Cf934a6fFc78', runtimeCodeHash: '0x4c7476883fdeb3f221460c04136a1fd87d72171a125388a1f261d0635d448f10', startBlock: 36388505n },
    factory: { address: '0xC0Fc168DeD39DA53C11D5082D9303216C3c37375', runtimeCodeHash: '0xb1d6bafe3ae8d33cd7ef6644f8d4aba6291366de48eda543993e4782c2b29fb4', startBlock: 36388500n },
    feePolicy: { address: '0x268E008734335411816739c5c3091bbF61eD3641', runtimeCodeHash: '0x740e954bc72b72e0c1661ef54399fbbda7bedd0d116c8daf2f16ba42346d58f3', startBlock: 36388482n },
    implementation: { address: '0x13bF46FF9d0aEc90f32766205859117475b0FA1C', runtimeCodeHash: '0x9c3dd430818667536993f73183f6942282faa7a43f52eecd3fa6bba3c1bbe6ea', startBlock: 36388500n },
    tokenPolicy: { address: '0xcD2b401124cc3C01998147CfB0F52111c2ac7611', runtimeCodeHash: '0xdb5e4bb300c932111ac68fe35f79752b6532217abecd31535ac7e59b06eda010', startBlock: 36388476n },
    vault: { address: '0x1D296F4cf59B378414ba347bd20bAE49B0DfF04c', runtimeCodeHash: '0x2a8e4fc029cd2bafe85ce509a09b4dc326485c64cc3d7548160e13f5298a8562', startBlock: 36388500n },
  },
  capabilities: { version: 1, revision: 'race-wallet-2026-11-22', mode: 'active', actions: ['swap'], reason: 'Builder swap app: ETH->tAMM swap quotes and plans only; no pool creation, no liquidity ops.' },
});
const client = createPublicClient({
  chain: { id: 91342, name: 'GIWA Sepolia', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [RPC] } }, blockExplorers: { default: { name: 'Explorer', url: 'https://sepolia-explorer.giwa.io' } } },
  transport: http(RPC),
});
try {
  const block = await client.getBlockNumber();
  const factory = new ArlV5FactoryClient(client, deployment);
  const dep = await factory.verifyDeploymentAtBlock(block);
  console.log('verifyDeploymentAtBlock OK:', JSON.stringify(dep, (k, v) => typeof v === 'bigint' ? v.toString() : v));
  const pool = await factory.verifyPoolAtBlock(POOL, block);
  console.log('verifyPoolAtBlock OK:', JSON.stringify(pool, (k, v) => typeof v === 'bigint' ? v.toString() : v).slice(0, 2000));
} catch (e) {
  console.log('VERIFY_FAILED:', e?.shortMessage || e?.message || String(e));
  console.log('code:', e?.code, 'cause:', e?.cause?.message || '');
}
