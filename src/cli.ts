#!/usr/bin/env node
import "dotenv/config";

import { getProvider, SupportedChain } from "./chain/provider";
import { poolCommand } from "./commands/pool";
import { rangeCommand } from "./commands/range";
import { feesCommand } from "./commands/fees";
import { snapshotCommand } from "./commands/snapshot";

function usage(): never {
  process.stderr.write(
    `usage:
  lens pool     <address> [--chain CHAIN] [--json]
  lens range    <address> --lower TICK --upper TICK [--chain CHAIN] [--json]
  lens fees     <address> [--window SECONDS] [--chain CHAIN] [--json]
  lens snapshot <address> --from BLOCK --to BLOCK [--chain CHAIN] [--json]

chains: mainnet, arbitrum, base, optimism, polygon
`,
  );
  process.exit(1);
}

interface ParsedArgs {
  cmd: string;
  pos: string[];
  chain: SupportedChain;
  json: boolean;
  lower?: number;
  upper?: number;
  window?: number;
  fromBlock?: number;
  toBlock?: number;
}

function parse(argv: string[]): ParsedArgs {
  if (argv.length === 0) usage();
  const cmd = argv[0];
  const pos: string[] = [];
  let chain: SupportedChain = "mainnet";
  let json = false;
  let lower: number | undefined;
  let upper: number | undefined;
  let window: number | undefined;
  let fromBlock: number | undefined;
  let toBlock: number | undefined;
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === "--chain") chain = argv[++i] as SupportedChain;
    else if (argv[i] === "--json") json = true;
    else if (argv[i] === "--lower") lower = Number(argv[++i]);
    else if (argv[i] === "--upper") upper = Number(argv[++i]);
    else if (argv[i] === "--window") window = Number(argv[++i]);
    else if (argv[i] === "--from" || argv[i] === "--block") fromBlock = Number(argv[++i]);
    else if (argv[i] === "--to") toBlock = Number(argv[++i]);
    else pos.push(argv[i]);
  }
  return { cmd, pos, chain, json, lower, upper, window, fromBlock, toBlock };
}

async function main(): Promise<void> {
  const args = parse(process.argv.slice(2));
  const provider = getProvider(args.chain);

  switch (args.cmd) {
    case "pool":
      if (args.pos.length === 0) usage();
      await poolCommand(provider, {
        pool: args.pos[0],
        block: args.fromBlock,
        json: args.json,
      });
      break;
    case "range":
      if (args.pos.length === 0 || args.lower === undefined || args.upper === undefined) usage();
      await rangeCommand(provider, {
        pool: args.pos[0],
        tickLower: args.lower,
        tickUpper: args.upper,
        json: args.json,
      });
      break;
    case "fees":
      if (args.pos.length === 0) usage();
      await feesCommand(provider, {
        pool: args.pos[0],
        chain: args.chain,
        windowSeconds: args.window,
        json: args.json,
      });
      break;
    case "snapshot":
      if (args.pos.length === 0 || args.fromBlock === undefined || args.toBlock === undefined) usage();
      await snapshotCommand(provider, {
        pool: args.pos[0],
        fromBlock: args.fromBlock,
        toBlock: args.toBlock,
        json: args.json,
      });
      break;
    default:
      usage();
  }
}

main().catch((err) => {
  process.stderr.write(`error: ${err.message ?? err}\n`);
  process.exit(1);
});
