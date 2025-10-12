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
    const hint = chain === "mainnet"
      ? "set ETH_RPC_URL in your .env (try Alchemy, Infura, or any other JSON-RPC endpoint)"
      : `set ${ENV_KEY[chain]} in your .env`;
    throw new Error(`no RPC URL configured for chain "${chain}" — ${hint}`);
  }
  return new JsonRpcProvider(url);
}
