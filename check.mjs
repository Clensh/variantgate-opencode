// Only --inbox uses credentials. Neither mode executes the proposed tool.
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const NO_KEY = /^Error: VariantGate: No VariantGate agent key/u;
const args = process.argv.slice(2);
const kilo = args[0] === "--kilo";
const inbox = args[Number(kilo)] === "--inbox";
if (args.length !== Number(kilo) + Number(inbox)) {
  process.stderr.write("Usage: node check.mjs [--kilo] [--inbox]\n");
  process.exit(2);
}
const plugin = new URL(kilo ? "./kilo.mjs" : "./index.mjs", import.meta.url);

async function handler() {
  const { VariantGate } = await import(plugin.href);
  const client = { config: { get: () => ({ data: { mcp: {} } }) } };
  const directory = kilo ? "/demo/kilo-file" : "/demo/opencode-file";
  const hooks = await VariantGate({ client, directory });
  return hooks["tool.execute.before"];
}

function shell(before) {
  return before({ tool: "bash" }, { args: { command: "echo hello" } });
}

async function offline() {
  const home = await mkdtemp(join(tmpdir(), "vg-check-"));
  try {
    process.env = {
      HOME: home,
      PATH: dirname(process.execPath),
      VARIANTGATE_CONFIG_DIR: home,
    };
    const before = await handler();
    await before({ tool: "read" }, { args: { filePath: "note.txt" } });
    if (kilo) {
      await before({ tool: "board_read" }, { args: {} });
      await assert.rejects(
        before({ tool: "board_post" }, { args: { message: "hello" } }),
        NO_KEY
      );
    }
    await assert.rejects(shell(before), NO_KEY);
  } finally {
    await rm(home, { force: true, recursive: true });
  }
  return "Read passed. Shell blocked without a key. No command ran.";
}

async function trial() {
  process.stdout.write(
    "Check your inbox for echo hello. No command will run.\n"
  );
  try {
    await shell(await handler());
    return "Plugin accepted the command. No command ran.";
  } catch {
    process.exitCode = 1;
    return "Blocked. If no request arrived, check login and connectivity.";
  }
}

const result = inbox ? await trial() : await offline();
const snippet = JSON.stringify({ plugin: [plugin.href] }, null, 2);
// The plugin keeps a config timeout alive after a successful check.
process.stdout.write(`${result}\n${snippet}\n`, () =>
  process.exit(process.exitCode ?? 0)
);
