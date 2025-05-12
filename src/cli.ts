#!/usr/bin/env node
import "dotenv/config";

import { getProvider, SupportedChain } from "./chain/provider";
import { poolCommand } from "./commands/pool";

function usage(): never {
  process.stderr.write(
    `usage:
  lens pool <address> [--chain CHAIN] [--json]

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
}

function parse(argv: string[]): ParsedArgs {
  if (argv.length === 0) usage();
  const cmd = argv[0];
  const pos: string[] = [];
  let chain: SupportedChain = "mainnet";
  let json = false;
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === "--chain") chain = argv[++i] as SupportedChain;
    else if (argv[i] === "--json") json = true;
    else pos.push(argv[i]);
  }
  return { cmd, pos, chain, json };
}

async function main(): Promise<void> {
  const args = parse(process.argv.slice(2));
  const provider = getProvider(args.chain);

  switch (args.cmd) {
    case "pool":
      if (args.pos.length === 0) usage();
      await poolCommand(provider, { pool: args.pos[0], json: args.json });
      break;
    default:
      usage();
  }
}

main().catch((err) => {
  process.stderr.write(`error: ${err.message ?? err}\n`);
  process.exit(1);
});
