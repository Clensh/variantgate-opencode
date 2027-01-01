# VariantGate for OpenCode and Kilo Code CLI

Try a phone approval before you give an agent a task. Both file plugins use the Node.js runner in this checkout. You'll need Git and Node.js 20.19+ on macOS or Linux. Tested with OpenCode CLI 1.19.6 and Kilo CLI 7.11.3.

## Check a refusal offline

Clone outside any project your agent edits. Keep the folder in place.

```sh
git clone --depth 1 --branch v0.2.0 https://github.com/Clensh/variantgate-opencode.git
cd variantgate-opencode
```

Choose one row and run its offline check. Save the JSON it prints for later.

| CLI | Offline check | Project file | Plugin |
| --- | --- | --- | --- |
| OpenCode | `node check.mjs` | `opencode.json` | [index.mjs](index.mjs) |
| Kilo | `node check.mjs --kilo` | `kilo.json` | [kilo.mjs](kilo.mjs) |

Expect **Read passed. Shell blocked without a key. No command ran.** The check calls the plugin directly. It ignores saved keys, uses no model and changes no settings. Kilo also checks that reading the board passes and posting to it stops.

## Answer a request yourself

Use a test workspace without automatic rules. Choose [OpenCode](https://variantgate.com/login?from=opencode-file&utm_source=github&utm_medium=readme&utm_campaign=opencode_file) or [Kilo](https://variantgate.com/login?from=kilo-file&utm_source=github&utm_medium=readme&utm_campaign=kilo_file) to open the inbox. From the clone, run the two commands in your row.

| CLI | Connect once | Try a decision |
| --- | --- | --- |
| OpenCode | `node variantgate.mjs login --name opencode-file` | `node check.mjs --inbox` |
| Kilo | `node variantgate.mjs login --name kilo-file` | `node check.mjs --kilo --inbox` |

Match the terminal and browser codes. Login replaces a saved CLI key, so skip it if already connected. Alternatively, set a short-lived agent key scoped to `shell.run` in your private environment. Keep keys out of project files and chat.

Deny **echo hello** in the matching demo directory (`/demo/opencode-file` or `/demo/kilo-file`). Expect **Blocked** and exit 1. Repeat just the trial and approve unchanged within five minutes. Expect **Plugin accepted** and exit 0. Each connected trial submits one synthetic request. Neither decision executes the command. If nothing arrives, check the selected workspace, credentials and connection.

## Connect one trusted project

1. Merge the printed file URL into the project's `plugin` array. Use the whole snippet for a new file. Preserve existing settings and keep the machine-specific path out of Git. Avoid duplicates from CLI setup or global config.
2. Restart your CLI with Node on its PATH. Ask it to run only `echo hello` using Bash. Deny the matching request. Check the actual tool result for a VariantGate refusal. If it runs without a request, stop and check plugin loading and the file URL. The offline check cannot verify that your CLI loaded the plugin.
3. Ask again and approve the new request unchanged. Look for `hello` in the tool output. Your CLI's own permissions still apply.

## Limits and removal

A CLI can skip a plugin that fails to load. Once loaded, the plugin blocks gated calls if the runner fails or cannot get approval. The runner uses Node without npx. Commands, paths and tool arguments sent for review can contain private data. A process with access to your environment or files may also have access to the key.

Reads, searches and some planning tools pass through. Keep [OpenCode read permissions](https://variantgate.com/articles/stop-opencode-reading-env-files?utm_source=github&utm_medium=readme&utm_campaign=opencode_file) in place. See [Kilo tool coverage](https://variantgate.com/docs/integrations/kilo-code?utm_source=github&utm_medium=readme&utm_campaign=kilo_file) for its background jobs and scheduling tools.

Remove the file URL and restart the CLI before moving or deleting the clone. Revoke the test key in **Agents**. If you used login, run `node variantgate.mjs logout` to remove the saved login.

[Bundled runner](variantgate.mjs) · [Report a problem](https://github.com/Clensh/variantgate-agent/issues)
