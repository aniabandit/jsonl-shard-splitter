import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";
import { finished } from "node:stream/promises";
import { once } from "node:events";

export interface SplitOptions {
  shards: number;
  outDir: string;
  prefix?: string;
}

export interface ShardSummary {
  path: string;
  bytes: number;
  lines: number;
}

export interface SplitResult {
  inputBytes: number;
  shards: ShardSummary[];
}

interface ShardState {
  path: string;
  stream: ReturnType<typeof createWriteStream>;
  bytes: number;
  lines: number;
}

export async function splitJsonl(inputPath: string, options: SplitOptions): Promise<SplitResult> {
  const shardCount = options.shards;
  if (!Number.isInteger(shardCount) || shardCount < 1) {
    throw new RangeError("shards must be a positive integer");
  }

  const inputStat = await stat(inputPath);
  if (!inputStat.isFile()) {
    throw new Error(`not a file: ${inputPath}`);
  }

  await mkdir(options.outDir, { recursive: true });
  const prefix = options.prefix ?? basename(inputPath).replace(/\.jsonl$/i, "");
  const width = Math.max(3, String(shardCount - 1).length);
  const shards: ShardState[] = Array.from({ length: shardCount }, (_, index) => {
    const path = join(
      options.outDir,
      `${prefix}-part-${String(index).padStart(width, "0")}.jsonl`,
    );
    return {
      path,
      stream: createWriteStream(path, { flags: "w" }),
      bytes: 0,
      lines: 0,
    };
  });

  try {
    const reader = createInterface({
      input: createReadStream(inputPath, { encoding: "utf8" }),
      crlfDelay: Infinity,
    });

    for await (const line of reader) {
      let target = shards[0];
      for (const shard of shards) {
        if (shard.bytes < target.bytes) target = shard;
      }
      const text = `${line}\n`;
      const size = Buffer.byteLength(text, "utf8");
      if (!target.stream.write(text)) {
        await once(target.stream, "drain");
      }
      target.bytes += size;
      target.lines += 1;
    }

    for (const shard of shards) {
      shard.stream.end();
    }
    await Promise.all(shards.map((shard) => finished(shard.stream)));

    return {
      inputBytes: inputStat.size,
      shards: shards.map(({ path, bytes, lines }) => ({ path, bytes, lines })),
    };
  } catch (error) {
    for (const shard of shards) {
      shard.stream.destroy();
    }
    throw error;
  }
}
