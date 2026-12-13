import { test } from "node:test";
import assert from "node:assert/strict";
import { splitJsonl } from "../src/split.ts";

test("rejects zero shards", async () => {
  await assert.rejects(
    () => splitJsonl("missing.jsonl", { shards: 0, outDir: "parts" }),
    /positive integer/,
  );
});
