# VariantGate for OpenCode

Review a shell command, file change or MCP call from your phone before OpenCode runs it. This file plugin ships with its own VariantGate runner. You need Git and Node.js 20+ on macOS or Linux. Tested with OpenCode CLI 1.19.6.

## Check the plugin without an account

Clone it outside the projects your agent edits. Keep the folder in place.

```sh
git clone --depth 1 --branch v0.1.0 https://github.com/Clensh/variantgate-opencode.git
cd variantgate-opencode
node check.mjs
```

Look for **Read passed. Shell blocked without a key. No command ran.** The check calls the plugin directly with a fictional read and shell command. It ignores saved and environment keys, works offline and prints a configuration snippet for this checkout.

## Connect one project

1. Copy the printed file URL into the `plugin` array of your trusted project's local `opencode.json`. If the file doesn't exist, use the whole snippet. Preserve other plugins and permissions. Keep the machine-specific path out of Git. Use only one VariantGate plugin, including any installed by `variantgate setup opencode`.
2. From the cloned plugin folder, run `node variantgate.mjs login --name opencode-file`. Match the browser and terminal codes before connecting. Login replaces a saved CLI key. Skip this step if already connected. For a limited test, [open an inbox](https://variantgate.com/login?from=opencode-file&utm_source=github&utm_medium=readme&utm_campaign=opencode_file) and set a short-lived key scoped to `shell.run` in OpenCode's private environment instead. Keep keys out of project files and chat.
3. Restart OpenCode in that project with Node on its PATH. Ask it to run only `echo hello` using Bash. **Deny** the matching request in the inbox. Verify the tool result contains a VariantGate refusal. A model's final message alone tells you nothing about whether the command ran.
4. Ask again and approve the new request without edits. Check for `hello` in the tool output. OpenCode's own permissions still apply. Each attempt sends one request with the command and project path. Use a workspace without automatic rules for this test.

If the command runs without a request, stop. Check the file URL, the selected configuration and plugin loading errors. OpenCode can skip a plugin that fails to load. After loading, the plugin blocks a gated call when the runner fails or cannot get approval. The runner uses Node directly without invoking npx.

## Limits and removal

Reads, searches and several planning tools pass through. Keep [OpenCode read permissions](https://variantgate.com/articles/stop-opencode-reading-env-files?utm_source=github&utm_medium=readme&utm_campaign=opencode_file) in place. Tool arguments can contain private data. Use trusted projects and plugins only. A process with access to the agent's environment or files may also have access to its key.

Remove the file URL and restart OpenCode before moving or deleting the clone. Revoke the test key in **Agents**. If you used login, run `node variantgate.mjs logout` in the clone to remove the saved login.

[Plugin source](index.mjs) · [Bundled runner](variantgate.mjs) · [Report a problem](https://github.com/Clensh/variantgate-agent/issues)
