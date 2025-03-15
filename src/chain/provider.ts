import { JsonRpcProvider } from "ethers";

export type SupportedChain =
  | "mainnet"
  | "arbitrum"
  | "base"
  | "optimism"
  | "polygon";

const ENV_KEY: Record<SupportedChain, string> = {
  mainnet: "ETH_RPC_URL",
  arbitrum: "ARBITRUM_RPC_URL",
  base: "BASE_RPC_URL",
  optimism: "OPTIMISM_RPC_URL",
  polygon: "POLYGON_RPC_URL",
};

export function getProvider(chain: SupportedChain = "mainnet"): JsonRpcProvider {
  const url = process.env[ENV_KEY[chain]];
  if (!url) {
    throw new Error(
      `No RPC URL set for ${chain}. Expected env var ${ENV_KEY[chain]}.`,
    );
  }
  return new JsonRpcProvider(url);
}
