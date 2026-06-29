import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { splitJsonl } from "../src/split.ts";

test("splits records into the requested number of shards", async () => {
  const dir = await mkdtemp(join(tmpdir(), "jsplit-"));
  try {
    const input = join(dir, "input.jsonl");
    const lines = Array.from({ length: 12 }, (_, index) =>
      JSON.stringify({ id: index, payload: "x".repeat(index * 3) }),
    );
    await writeFile(input, `${lines.join("\n")}\n`);

    const result = await splitJsonl(input, {
      shards: 4,
      outDir: join(dir, "parts"),
      prefix: "data",
    });

    assert.equal(result.shards.length, 4);
    const collected: string[] = [];
    for (const shard of result.shards) {
      const text = await readFile(shard.path, "utf8");
      if (text.length > 0) {
        assert.ok(text.endsWith("\n"));
        collected.push(...text.trimEnd().split("\n"));
      }
    }
    assert.deepEqual(collected.sort(), lines.sort());
    const sizes = result.shards.map((shard) => shard.bytes);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) < 120);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("creates empty shard files for empty input", async () => {
  const dir = await mkdtemp(join(tmpdir(), "jsplit-empty-"));
  try {
    const input = join(dir, "empty.jsonl");
    await writeFile(input, "");
    const result = await splitJsonl(input, { shards: 3, outDir: join(dir, "parts") });
    assert.equal(result.shards.length, 3);
    for (const shard of result.shards) {
      assert.equal(shard.lines, 0);
      assert.equal(shard.bytes, 0);
      assert.equal(await readFile(shard.path, "utf8"), "");
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rejects invalid shard counts", async () => {
  await assert.rejects(
    () => splitJsonl("missing.jsonl", { shards: 0, outDir: "parts" }),
    /positive integer/,
  );
});
