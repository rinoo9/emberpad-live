// Live read verification for EmberPad (testnet only, read-only, no signing).
// Run: node scripts/live-read.mjs
import { createPublicClient, http, formatUnits, parseEther } from 'viem';
import {
  giwaSepoliaAutoRouteDeployment as deployment,
  arlV5PoolAbi,
  buildV3NativePoolExactInput,
} from '@ammora-protocol/sdk';

const RPC = 'https://sepolia-rpc.giwa.io';
const EXPLORER = 'https://sepolia-explorer.giwa.io';
const POOL = '0x1EF92A6a9BB4bBed2b385Dd5E688F88e7965BCf8'; // $tAMM/WETH ARL V5 pool (Race Swap reference)
const ROUTER = '0x4FC91b90087288520A7bB4aA7Ab5441bb4E9C496'; // V5 native router (Race Swap reference)
const WETH = '0x4200000000000000000000000000000000000006';
const TAMM = '0x10B3Cc2fc981277Ada576891CF649D0ABA768B06';
const ZERO = '0x0000000000000000000000000000000000000000';
const ERC20_ABI = [
  { type: 'function', name: 'decimals', inputs: [], outputs: [{ type: 'uint8' }], stateMutability: 'view' },
  { type: 'function', name: 'symbol', inputs: [], outputs: [{ type: 'string' }], stateMutability: 'view' },
  { type: 'function', name: 'name', inputs: [], outputs: [{ type: 'string' }], stateMutability: 'view' },
];

const client = createPublicClient({
  chain: { id: 91342, name: 'GIWA Sepolia', nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [RPC] } }, blockExplorers: { default: { name: 'Explorer', url: EXPLORER } } },
  transport: http(RPC),
});

const out = { rpc: RPC, explorer: EXPLORER, pool: POOL, router: ROUTER, weth: WETH, tamm: TAMM };
try {
  if (deployment.chain.id !== 91342) throw new Error('catalog chain mismatch');
  out.catalog = { chainId: deployment.chain.id, slot: deployment.slot, sourceCommit: deployment.sourceCommit,
    launchFactory: deployment.contracts.launch.factory, configRegistry: deployment.contracts.launch.configRegistry,
    protocolVersion: deployment.contracts.launch.protocolVersion };
  out.blockNumber = (await client.getBlockNumber()).toString();
  const [baseToken, quoteToken, feeBps, reserveBase, reserveQuote] = await Promise.all([
    client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'baseToken' }),
    client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'quoteToken' }),
    client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'currentFeeBps' }),
    client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'reserveBase' }),
    client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'reserveQuote' }),
  ]);
  out.poolState = { baseToken, quoteToken, currentFeeBps: Number(feeBps), reserveBase: reserveBase.toString(), reserveQuote: reserveQuote.toString() };
  const [tammDec, tammSym, tammName] = await Promise.all([
    client.readContract({ address: TAMM, abi: ERC20_ABI, functionName: 'decimals' }),
    client.readContract({ address: TAMM, abi: ERC20_ABI, functionName: 'symbol' }),
    client.readContract({ address: TAMM, abi: ERC20_ABI, functionName: 'name' }),
  ]);
  out.tammToken = { address: TAMM, name: tammName, symbol: tammSym, decimals: Number(tammDec) };
  const amountIn = parseEther('0.01');
  const quoteOut = await client.readContract({ address: POOL, abi: arlV5PoolAbi, functionName: 'quoteExactIn', args: [WETH, amountIn] });
  const minOut = quoteOut === 0n ? 0n : (quoteOut * 9950n) / 10000n || 1n;
  out.quote = { amountInEth: '0.01', amountInRaw: amountIn.toString(), amountOutRaw: quoteOut.toString(),
    amountOutFormatted: formatUnits(quoteOut, Number(tammDec)), minOutRaw: (minOut === 0n ? 0n : (quoteOut * 9950n) / 10000n).toString(), slippageBps: 50 };
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const plan = buildV3NativePoolExactInput(POOL, amountIn, BigInt(out.quote.minOutRaw), ZERO, deadline, ZERO);
  out.swapPlan = { to: ROUTER, valueRaw: plan.value.toString(), dataPrefix: plan.data.slice(0, 18), dataLength: plan.data.length, deadline: deadline.toString() };
  out.status = 'LIVE_READS_OK';
} catch (e) {
  out.status = 'FAILED';
  out.error = e?.shortMessage || e?.message || String(e);
}
console.log(JSON.stringify(out, null, 2));
