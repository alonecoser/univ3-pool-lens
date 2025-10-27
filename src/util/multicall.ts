import { Contract, Interface, JsonRpcProvider } from "ethers";
import { MULTICALL3_ABI, MULTICALL3_ADDRESS } from "../abi/Multicall";

export interface BatchCall {
  target: string;
  callData: string;
  // Decoder for the return value. Receives the raw bytes from the multicall.
  decode: (data: string) => unknown;
}

// Different providers have different limits on call payload size. The default
// is conservative; bump LENS_MULTICALL_BATCH if you know yours can take more.
const DEFAULT_BATCH_SIZE = (() => {
  const env = process.env.LENS_MULTICALL_BATCH;
  if (env && Number.isFinite(Number(env))) return Math.max(1, Number(env));
  return 250;
})();

/**
 * Batch many static calls through Multicall3.
 *
 * We chunk the calls because some RPC providers reject large requests.
 * The default batch size of 250 is conservative — Alchemy will accept
 * much more, but Infura starts misbehaving past ~400.
 */
export async function multiStaticCall(
  provider: JsonRpcProvider,
  calls: BatchCall[],
  batchSize: number = DEFAULT_BATCH_SIZE,
): Promise<(unknown | null)[]> {
  const mc = new Contract(MULTICALL3_ADDRESS, MULTICALL3_ABI, provider);
  const results: (unknown | null)[] = [];
  for (let i = 0; i < calls.length; i += batchSize) {
    const chunk = calls.slice(i, i + batchSize);
    const raw = await mc.aggregate3.staticCall(
      chunk.map((c) => ({
        target: c.target,
        allowFailure: true,
        callData: c.callData,
      })),
    );
    raw.forEach((r: { success: boolean; returnData: string }, idx: number) => {
      if (!r.success) {
        results.push(null);
      } else {
        try {
          results.push(chunk[idx].decode(r.returnData));
        } catch {
          results.push(null);
        }
      }
    });
  }
  return results;
}

/** Build a BatchCall for a static read of `iface` at `target`. */
export function buildCall(
  iface: Interface,
  target: string,
  fn: string,
  args: unknown[] = [],
): BatchCall {
  return {
    target,
    callData: iface.encodeFunctionData(fn, args),
    decode: (data) => iface.decodeFunctionResult(fn, data),
  };
}
