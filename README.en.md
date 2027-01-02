<div align="center">

# 🗑️ DSH Session Deleter

[English](https://github.com/Bright9025/dsh-session-deleter/blob/main/README.en.md) | [简体中文](https://github.com/Bright9025/dsh-session-deleter/blob/main/README.md)

Adds a **Delete conversation** action to the DeepSeek Harness (DSH) Web sidebar: permanently delete only the archived conversation you picked, without touching any other archived conversation.

[![DeepSeek Harness 0.4.0-rc.2](https://img.shields.io/badge/DeepSeek%20Harness-0.4.0--rc.2-4f7cf7)](https://github.com/deepseek-ai/deepseek-harness)
[![npm](https://img.shields.io/npm/v/@bright9025/dsh-session-deleter?logo=npm&color=cb3837)](https://www.npmjs.com/package/@bright9025/dsh-session-deleter)
[![License: MIT](https://img.shields.io/badge/License-MIT-22b394.svg)](https://github.com/Bright9025/dsh-session-deleter/blob/main/LICENSE)

[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-%23FE5196?logo=conventionalcommits&logoColor=white)](https://conventionalcommits.org)
[![DSH plugin: archived sessions only](https://img.shields.io/badge/DSH%20plugin-archived%20sessions%20only-6b7280)](https://github.com/Bright9025/dsh-session-deleter)

> Current version: **v1.0.4** · [GitHub Releases](https://github.com/Bright9025/dsh-session-deleter/releases)

</div>

> ⚠️ **DSH `0.4.1-alpha.2` and later no longer need this plugin.** The official app now includes the **Delete conversation** feature — use the built-in action instead; if this plugin is already installed, you can uninstall or disable it. Enabling this plugin on that version does not produce duplicate menu entries (tested).

## ✨ Features

- 🗑️ **Per-conversation delete** – Adds a red **Delete conversation** row with a separator at the bottom of an archived conversation's “…” menu, and acts only on the conversation you opened.
- 🛡️ **Archived sessions only** – The entry is hidden for non-archived conversations, and the Host re-checks the archive set to refuse accidental deletion.
- ✅ **Confirmation dialog** – Names the conversation and warns that deletion is permanent and cannot be undone; you can cancel, click the backdrop, or press Escape.
- 🧹 **Complete removal** – On DSH 0.4 the plugin deletes the session and its descendant histories through the official `workspaceRegistry.deleteSession()`, removes archive/workspace registry entries, clears matching projection caches, and tells connected clients to remove the row immediately.
- 🛑 **Official stop and release** – On DSH 0.4, live Agents and session write handles are stopped and released before deletion; DSH 0.3 keeps the legacy idle-Agent cleanup fallback.
- 📦 **Zero dependencies** – Both Host and Client are plain JavaScript with no build step, no third-party runtime dependencies, and no external network requests.

## 📁 Project structure

```text
dsh-session-deleter/
├── src/
│   ├── index.js            # Host: authenticated delete route, checks, log/cache cleanup
│   └── client.js           # Client: menu row, confirmation dialog, zh/en dictionaries
├── test/
│   └── session-delete.test.js  # Host deletion, route, and release-manifest tests
├── locale/
│   ├── en.json             # Plugin display metadata (English)
│   └── zh.json             # Plugin display metadata (Chinese)
├── cordis.patch.yml        # Inserts the Host plugin row
├── icon.svg                # Plugin icon
├── package.json
├── LICENSE
├── README.md
├── README.en.md
├── CONTRIBUTING.md
├── .gitignore
└── .gitattributes
```

## 🚀 Quick start

### Requirements

- DeepSeek Harness (DSH) Desktop or Web GUI, with a Web interface in the current profile
- Requires DSH `^0.3.0-rc.2` or `^0.4.0-rc.1` (verified on `0.4.0-rc.2` and `0.3.0-rc.2`; 0.4 uses the official session deletion API)
- No extra services or API keys
- Node.js ≥ 20 is needed only for development and tests

### Option 1: Install from npm (recommended)

```bash
dsh plugin --profile <profile> add @bright9025/dsh-session-deleter
```

Package page: <https://www.npmjs.com/package/@bright9025/dsh-session-deleter>

You can also ask inside a DSH conversation:

> Install the npm package `@bright9025/dsh-session-deleter`

Refresh the DSH page after installation.

### Option 2: Install from source (development)

1. Clone the repository into a permanent directory (not a temporary download folder):

```bash
git clone https://github.com/Bright9025/dsh-session-deleter.git
```

2. In a DSH conversation, send (replace the path with your own):

> Install this directory as a local bundle: `C:\path\to\dsh-session-deleter`

Source installation is for development; the npm package is for everyday use. Do not install both at once.

### Check after installation

- Switch the sidebar to archived conversations (for example “Archived only”); the “…” menu should show a red **Delete conversation** row at the bottom.
- Settings → Plugins should list the plugin (Delete Conversation in English, 删除对话 in Chinese).
- Regular non-archived conversations must not show this entry in their “…” menu.

If the entry does not appear, refresh the page first; if it is still missing, restart DSH.

### Upgrade and uninstall

- **Upgrade**: uninstall the old version, then run the install command above again. For source installs, run `git pull` and reinstall.
- **Uninstall**: Settings → Plugins → uninstall this plugin. Uninstalling removes only the plugin and never deletes any conversation data.

## 🧭 Usage

1. Switch the left sidebar to archived conversations (“Archived only” or “All conversations (show archived)”).
2. Open the “…” menu of the target conversation and choose the red **Delete conversation** row at the bottom.
3. Check that the title in the confirmation dialog is the one you want, then click **Delete**.

The row disappears immediately after deletion, with no page refresh required. Other archived conversations, non-archived conversations, and your workspace files are not affected.

> ⚠️ Confirming is a **permanent delete**. There is no recycle bin and no undo. Cancel if you are not sure.

## ⚙️ Configuration

No configuration is required. No API key is needed and no external network is contacted. Everything happens locally inside the DSH data directory.

## 🧠 How it works

- **UI entry**: the Client contributes a native `session` context-menu action through DSH's `ctx.contextMenus.register()` (`order: 700`, `afterContent: true`, `danger: true`). It resolves only when `archivedSessionIds` contains that session; the confirmation dialog is registered in `shell.overlay`.
- **Host route**: `POST /api/session.deleteArchived` lives inside DSH Connection's authenticated `/api` fence, accepts only authenticated owner requests, and requires the custom `x-dsh-session-delete: delete-archived-session` header.
- **Checks before deleting**: the session must still be archived. On DSH 0.4 the Host calls `ctx.workspaceRegistry.deleteSession(sessionId)`; the official implementation dispatches `workspace/session-stop` to stop and release live Agents and session handles, deletes the root and its subagent / side / rewind descendant histories, updates archive/workspace membership, and broadcasts `workspace/session-deleted`.
- **Cache and client sync**: the official deletion returns every deleted id (root first). This plugin removes the matching `storages/session_projcache/sessions/<id>.json` projection-cache files and emits `api-session/removed` for each id so connected clients drop the row.
- **DSH 0.3 fallback**: older hosts have no `deleteSession()` and keep the original archive check, idle-Agent `scope.dispose()`, and direct log/cache/registry cleanup. On DSH 0.4 the plugin no longer edits log files or `workspace.json` directly.

## ⚠️ Limitations

- **Permanent**: no recycle bin and no undo. Confirm the title in the dialog before clicking Delete.
- **Archived sessions only**: non-archived sessions get no delete entry and are never touched by this plugin.
- **Attachments are kept**: DSH attachments are content-addressed and shared across sessions, so this plugin does not delete them. Unreferenced attachment objects may remain on disk.
- **Descendants follow the root**: DSH 0.4's official API also deletes subagent / side / rewind descendant histories; attachments stay content-addressed and shared, so they are not garbage-collected. The DSH 0.3 fallback deletes only the root session itself.
- **Refused on release timeout or held write lock**: DSH 0.4 first tries to stop and release live holders. If release times out, the storage backend does not support deletion, or another process holds the write lock, the deletion is refused without changing data and the dialog asks you to try again later.
- **Version-bound**: DSH 0.4 relies on the official `workspaceRegistry.deleteSession()`; the DSH 0.3 fallback relies on `agent.scope.dispose()`. Verified on `0.4.0-rc.2` and `0.3.0-rc.2`; after upgrading DSH, update this plugin or open an issue if something fails.
- **Workspace files stay**: the workspace directory, exported files, and your own content are out of scope.

## 🧪 Development and testing

```bash
npm test
```

Tests use Node's built-in `node:test` and always run against a temporary `DSH_HOME`; they never read or modify real DSH sessions. Coverage includes:

- DSH 0.4 delegates log and descendant deletion to `workspaceRegistry.deleteSession()` and only removes matching projection caches and broadcasts client removal;
- the DSH 0.3 fallback deletes only the chosen archived session's log and projection cache while other archived and non-archived sessions stay intact;
- refusing non-archived sessions, release timeouts, held write locks, unsupported storage backends, and missing files;
- tearing down an idle resident Agent before removing files in the legacy fallback;
- validating the Host route header and its JSON success/error responses;
- checking that `package.json`, `cordis.patch.yml`, the Client module id, the version line, and the publish file whitelist agree;
- checking that the Client uses the native `ctx.contextMenus` action instead of the legacy menu slot.

Manual verification:

1. Install the repository as a local bundle in a test profile and restart DSH.
2. Archive a disposable test conversation and confirm the red **Delete conversation** row appears in its “…” menu.
3. Click Delete and confirm that only that row disappears while other archived conversations remain.
4. Confirm that the entry is absent from a non-archived conversation's menu.

## 🤝 Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](https://github.com/Bright9025/dsh-session-deleter/blob/main/CONTRIBUTING.md) first.

## 📄 License

Released under the [MIT License](https://github.com/Bright9025/dsh-session-deleter/blob/main/LICENSE).

## 📧 Contact

- Bugs / feature requests: GitHub Issues
- Security issues: contact the maintainer privately on GitHub; do not post exploitation details in a public issue
