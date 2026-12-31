// Start the hook with isolated credentials. No proposed tool is executed.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const NO_KEY = /^Error: VariantGate: No VariantGate agent key/u;
const plugin = new URL("./index.mjs", import.meta.url);

async function check() {
  const { VariantGate } = await import(plugin.href);
  const client = { config: { get: () => ({ data: { mcp: {} } }) } };
  const hooks = await VariantGate({ client, directory: "/example" });
  const before = hooks["tool.execute.before"];
  await before({ tool: "read" }, { args: { filePath: "note.txt" } });
  await assert.rejects(
    before({ tool: "bash" }, { args: { command: "echo hello" } }),
    NO_KEY
  );
}

const home = await mkdtemp(join(tmpdir(), "vg-check-"));
try {
  process.env = {
    HOME: home,
    PATH: dirname(process.execPath),
    VARIANTGATE_CONFIG_DIR: home,
  };
  await check();
} finally {
  await rm(home, { force: true, recursive: true });
}

// The plugin keeps a config timeout alive after a successful check.
process.stdout.write(
  `Read passed. Shell blocked without a key. No command ran.\n${JSON.stringify({ plugin: [plugin.href] }, null, 2)}\n`,
  () => process.exit(0)
);
