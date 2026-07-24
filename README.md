# jsonl-shard-splitter

`jsonl-shard-splitter` splits a JSONL file into a fixed number of output shards. It reads complete lines, tracks byte counts, and writes each record to the currently smallest shard. That keeps output sizes close without loading the whole input into memory.

## Behavior

- Reads the input as UTF-8 line by line.
- Writes one JSON object per line.
- Chooses the least-filled shard for each record.
- Creates every requested shard file, including empty ones.
- Names shards `<prefix>-part-000.jsonl`, `<prefix>-part-001.jsonl`, and so on.
- Uses the input basename as the default prefix.

## Usage

```sh
node --experimental-strip-types src/cli.ts big.jsonl --shards 4 --out parts/
```

Sample output:

```text
parts/big-part-000.jsonl  2510 lines  1048576 bytes
parts/big-part-001.jsonl  2498 lines  1048575 bytes
parts/big-part-002.jsonl  2501 lines  1048577 bytes
parts/big-part-003.jsonl  2499 lines  1048576 bytes
```

## Edge cases

- `--shards` must be a positive integer.
- Input without a final newline gets one newline per record in the output.
- Empty input still creates the requested shard files.
- Lines are never split across shards.
- A single record larger than the average shard size lands in one shard.

## Development

```sh
npm test
npm run check
```

MIT licensed. See `LICENSE`.
