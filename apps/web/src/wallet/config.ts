import { createConfig, http } from 'wagmi';
import { defineChain } from 'viem';
import { injected } from 'wagmi/connectors';

// Hardhat's local development chain. Accounts and ETH on this chain are simulated.
export const localChain = defineChain({
  id: 31337,
  name: 'FundFlow Local',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } },
});

export const wagmiConfig = createConfig({
  chains: [localChain],
  connectors: [injected()],
  transports: { [localChain.id]: http() },
});
