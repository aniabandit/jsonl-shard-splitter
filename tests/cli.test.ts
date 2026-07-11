import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCli } from "../src/cli.ts";

test("parses input, shard count, and output directory", () => {
  const options = parseCli(["big.jsonl", "--shards", "4", "--out", "parts"]);
  assert.equal(options.input, "big.jsonl");
  assert.equal(options.shards, 4);
  assert.equal(options.outDir, "parts");
});

test("uses current directory by default", () => {
  const options = parseCli(["big.jsonl", "--shards", "2"]);
  assert.equal(options.outDir, ".");
});

test("rejects missing or invalid shard counts", () => {
  assert.throws(() => parseCli(["big.jsonl"]), /--shards is required/);
  assert.throws(() => parseCli(["big.jsonl", "--shards", "0"]), /positive integer/);
});
