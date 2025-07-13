# univ3-pool-lens

A small CLI for poking at Uniswap V3 pools without firing up a full subgraph or notebook.

## Install

```bash
npm install
npm run build
```

Set up `.env` with at least one of `ETH_RPC_URL`, `ARBITRUM_RPC_URL`, etc.

## Usage

```bash
# Pool summary
lens pool 0x88e6a0c2ddd26feeb64f039a2c41296fcb3f5640

# As JSON for scripting
lens pool 0x... --json

# A different chain
lens pool 0x... --chain arbitrum
```

## What it does (today)

- Read pool immutables and slot0 in one round-trip
- Decimal-aware price conversion
- Active liquidity profile around the current tick
- IL projection for concentrated ranges
- Crude fee APR estimate from feeGrowthGlobal deltas

## What's planned

- A `lens range` subcommand for IL/fee tradeoff plots
- A `lens snapshot` subcommand to diff pool state across two blocks
- Better caching so repeated invocations don't re-fetch immutables

## License

MIT
