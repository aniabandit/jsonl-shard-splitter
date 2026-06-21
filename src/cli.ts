import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { splitJsonl } from "./split.ts";

export interface CliOptions {
  input: string;
  shards: number;
  outDir: string;
  prefix?: string;
}

export function parseCli(argv: string[]): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      shards: { type: "string", short: "s" },
      out: { type: "string", short: "o", default: "." },
      prefix: { type: "string", short: "p" },
    },
  });

  if (positionals.length === 0) {
    throw new Error("usage: jsplit <input.jsonl> --shards <n> [--out <dir>]");
  }
  if (positionals.length > 1) {
    throw new Error("only one input file is supported");
  }

  const rawShards = values.shards;
  if (rawShards === undefined) {
    throw new Error("--shards is required");
  }

  const shards = Number(rawShards);
  if (!Number.isInteger(shards) || shards < 1) {
    throw new Error("--shards must be a positive integer");
  }

  return {
    input: positionals[0],
    shards,
    outDir: values.out as string,
    prefix: values.prefix as string | undefined,
  };
}

export async function run(argv: string[]): Promise<number> {
  try {
    const options = parseCli(argv);
    const result = await splitJsonl(options.input, {
      shards: options.shards,
      outDir: options.outDir,
      prefix: options.prefix,
    });
    for (const shard of result.shards) {
      console.log(`${shard.path}\t${shard.lines} lines\t${shard.bytes} bytes`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`jsplit: ${message}`);
    return 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2));
}
