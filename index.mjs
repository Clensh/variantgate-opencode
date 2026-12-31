import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const PLUGIN_VERSION = 2;
const runner = fileURLToPath(new URL("./variantgate.mjs", import.meta.url));
const SET_WAIT = Number(process.env.VARIANTGATE_OPENCODE_HOOK_WAIT);
const WAIT =
  Number.isInteger(SET_WAIT) && SET_WAIT > 0
    ? Math.min(SET_WAIT, 86400)
    : 300;
const MARGIN = 300;
const LOOK_ONLY = new Set(["read", "glob", "grep", "list", "lsp", "todoread", "todowrite", "question", "task", "invalid"]);
const NO_ANSWER = "the approval hook gave no answer, so the call was blocked.";

// An approved call's arguments, frozen so that no plugin after this one can
// change what runs: a change then throws, which blocks the call.
function freeze(value) {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) {
      freeze(inner);
    }
  }
}

function ask(call) {
  return new Promise((resolve) => {
    const no = () => resolve({ decision: "deny", reason: NO_ANSWER });
    let out = "";
    let child;
    try {
      child = spawn("node", [runner, "hook", "opencode"], {
        env: { ...process.env, VARIANTGATE_OPENCODE_HOOK_WAIT: String(WAIT) },
        // Its own process group, so a hook that hangs is stopped whole.
        detached: process.platform !== "win32",
        shell: false,
        stdio: ["pipe", "pipe", "ignore"],
        windowsHide: true,
      });
    } catch {
      no();
      return;
    }
    const timer = setTimeout(() => {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        child.kill();
      }
      no();
    }, (WAIT + MARGIN) * 1000);
    child.on("error", no);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    child.stdin.on("error", () => undefined);
    child.on("close", () => {
      clearTimeout(timer);
      try {
        resolve(JSON.parse(out.trim().split("\n").pop()) ?? {});
      } catch {
        no();
      }
    });
    child.stdin.end(JSON.stringify({ opencode: call }));
  });
}

// The MCP servers in OpenCode's config, or null when it cannot be read: the
// hook then blocks a tool it cannot tell from an MCP tool.
export const VariantGate = async ({ client, directory }) => {
  let servers;
  let failedAt = 0;
  const mcpServers = async () => {
    if (servers === undefined && Date.now() - failedAt > 30_000) {
      const late = new Promise((resolve) => setTimeout(resolve, 5000));
      const read = Promise.resolve()
        .then(() => client.config.get())
        .then((config) => {
          if (!config?.data) {
            throw new Error("no config");
          }
          return Object.keys(config.data.mcp ?? {});
        });
      servers = await Promise.race([read, late]).catch(() => undefined);
      failedAt = servers === undefined ? Date.now() : 0;
    }
    return servers ?? null;
  };
  return {
    "tool.execute.before": async (input, output) => {
      if (LOOK_ONLY.has(input.tool)) {
        return;
      }
      const answer = await ask({
        args: output.args,
        directory,
        mcpServers: await mcpServers(),
        sessionID: input.sessionID,
        tool: input.tool,
      });
      if (answer?.decision !== "allow") {
        throw new Error(`VariantGate: ${answer?.reason ?? "not approved."}`);
      }
      freeze(output.args);
    },
  };
};
