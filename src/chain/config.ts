import { SupportedChain } from "./provider";

export interface ChainConfig {
  chainId: number;
  name: string;
  // Chain-specific known addresses we might want later (factory, NFT manager, etc.)
  v3Factory: string;
  positionManager: string;
  // Average block time in seconds — used when picking a "1 day ago" reference block.
  avgBlockSeconds: number;
}

export const CHAINS: Record<SupportedChain, ChainConfig> = {
  mainnet: {
    chainId: 1,
    name: "Ethereum",
    v3Factory: "0x1F98431c8aD98523631AE4a59f267346ea31F984",
    positionManager: "0xC36442b4a4522E871399CD717aBDD847Ab11FE88",
    avgBlockSeconds: 12,
  },
  arbitrum: {
    chainId: 42161,
    name: "Arbitrum",
    v3Factory: "0x1F98431c8aD98523631AE4a59f267346ea31F984",
    positionManager: "0xC36442b4a4522E871399CD717aBDD847Ab11FE88",
    avgBlockSeconds: 0.25,
  },
  base: {
    chainId: 8453,
    name: "Base",
    v3Factory: "0x33128a8fC17869897dcE68Ed026d694621f6FDfD",
    positionManager: "0x03a520b32C04BF3bEEf7BF5d56FD9DEDe5e3a2A0",
    avgBlockSeconds: 2,
  },
  optimism: {
    chainId: 10,
    name: "Optimism",
    v3Factory: "0x1F98431c8aD98523631AE4a59f267346ea31F984",
    positionManager: "0xC36442b4a4522E871399CD717aBDD847Ab11FE88",
    avgBlockSeconds: 2,
  },
  polygon: {
    chainId: 137,
    name: "Polygon",
    v3Factory: "0x1F98431c8aD98523631AE4a59f267346ea31F984",
    positionManager: "0xC36442b4a4522E871399CD717aBDD847Ab11FE88",
    avgBlockSeconds: 2.1,
  },
};
