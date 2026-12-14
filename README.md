<div align="center">

# 🗑️ DSH Session Deleter

[English](https://github.com/Bright9025/dsh-session-deleter/blob/main/README.en.md) | [简体中文](https://github.com/Bright9025/dsh-session-deleter/blob/main/README.md)

为 **DeepSeek Harness（DSH）** 的 Web 侧边栏增加「删除对话」：只永久删除你选中的那条已归档会话，其他归档对话不受影响。

[![DeepSeek Harness 0.3.0-rc.2](https://img.shields.io/badge/DeepSeek%20Harness-0.3.0--rc.2-4f7cf7)](https://github.com/deepseek-ai/deepseek-harness)
[![npm](https://img.shields.io/npm/v/@bright9025/dsh-session-deleter?logo=npm&color=cb3837)](https://www.npmjs.com/package/@bright9025/dsh-session-deleter)
[![License: MIT](https://img.shields.io/badge/License-MIT-22b394.svg)](https://github.com/Bright9025/dsh-session-deleter/blob/main/LICENSE)

[![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-%23FE5196?logo=conventionalcommits&logoColor=white)](https://conventionalcommits.org)
[![DSH plugin: archived sessions only](https://img.shields.io/badge/DSH%20plugin-archived%20sessions%20only-6b7280)](https://github.com/Bright9025/dsh-session-deleter)

> 当前版本：**v1.0.0** · [GitHub Releases](https://github.com/Bright9025/dsh-session-deleter/releases)

</div>

## ✨ 功能特点

- 🗑️ **单条删除** – 在已归档对话的「…」菜单最下方显示带分隔线的红色「删除对话」，只处理你点开的这一条会话。
- 🛡️ **只删已归档会话** – 未归档对话不显示入口；Host 端还会再次核对归档集合与 Agent 状态，拒绝误删。
- ✅ **二次确认** – 弹窗写明要永久删除的会话标题，并说明此操作不可撤销；可以取消、点遮罩或按 Esc。
- 🧹 **干净移除** – 删除该会话的日志目录与投影缓存，从归档集合和工作区成员中移除，并通知已连接的前端立即移除这一行。
- 🛑 **运行中保护** – 仍有进行中工作的会话会被拒绝；已归档但仍空闲驻留内存的 Agent，会先释放其会话句柄再删除文件。
- 📦 **零依赖** – Host 与 Client 都是纯 JavaScript，无构建步骤、无第三方运行时依赖，也没有外部网络请求。

## 📁 项目结构

```text
dsh-session-deleter/
├── src/
│   ├── index.js            # Host：鉴权删除路由、校验归档状态、清理日志与缓存
│   └── client.js           # Client：菜单项、确认弹窗与中英文字典（单文件浏览器模块）
├── test/
│   └── session-delete.test.js  # Host 删除逻辑、路由与发布清单测试
├── locale/
│   ├── en.json             # 插件展示元数据（英文）
│   └── zh.json             # 插件展示元数据（中文）
├── cordis.patch.yml        # 插入 Host 插件行
├── icon.svg                # 插件图标
├── package.json
├── LICENSE
├── README.md
├── README.en.md
├── CONTRIBUTING.md
├── .gitignore
└── .gitattributes
```

## 🚀 快速开始

### 环境要求

- DeepSeek Harness（DSH）Desktop 或 Web GUI，且当前 profile 具备 Web 界面
- 要求 DSH `^0.3.0-rc.2`（已在 `0.3.0-rc.2` 验证）
- 无需额外服务或 API Key
- 仅开发/测试需要 Node.js ≥ 20

### 方式一：从 npm 安装（推荐）

```bash
dsh plugin --profile <profile> add @bright9025/dsh-session-deleter
```

包地址：<https://www.npmjs.com/package/@bright9025/dsh-session-deleter>

也可以在 DSH 对话里直接说：

> 安装 npm 包 `@bright9025/dsh-session-deleter`

安装完成后刷新 DSH 页面即可生效。

### 方式二：从源码安装（开发）

1. 克隆仓库到一个固定目录（不要放在临时下载目录）：

```bash
git clone https://github.com/Bright9025/dsh-session-deleter.git
```

2. 在 DSH 对话中发送（把路径换成你的实际路径）：

> 把这个目录安装为本地 bundle：`C:\path\to\dsh-session-deleter`

本地源码安装适合调试，npm 安装适合日常使用；两者不要同时装。

### 安装后检查

- 侧边栏筛选到已归档对话（例如「仅显示已归档」），其「…」菜单最下方出现红色「删除对话」；
- 设置 → 插件中能看到本插件（中文显示「删除对话」，英文显示 Delete Conversation）；
- 普通未归档对话的「…」菜单不会出现这个入口。

如果入口没有出现：先刷新页面；仍然没有就重启 DSH。

### 升级与卸载

- **升级**：有新版后重新安装（先卸载旧版，再执行上面的安装命令）；源码方式则 `git pull` 后重装。
- **卸载**：设置 → 插件 → 卸载本插件。卸载只移除插件本身，不会删除任何会话数据。

## 🧭 使用

1. 在左侧边栏切到已归档对话（「仅显示已归档」或「全部对话（显示已归档）」）。
2. 点击目标对话右侧的「…」，选择最下方的红色 **删除对话**。
3. 确认弹窗里显示的标题是要删的那一条，再点击 **删除**。

删除完成后这一行会立即消失，不需要刷新页面。其他归档对话、未归档对话以及工作区里的业务文件都不受影响。

> ⚠️ 确认后是**永久删除**，没有回收站，也无法撤销。拿不准时请先取消。

## ⚙️ 配置说明

无需任何配置项，不需要 API Key，也不会访问外部网络。所有操作只在本机 DSH 数据目录内完成。

## 🧠 核心机制

- **界面入口**：Client 通过 DSH 原生的 `ctx.contextMenus.register()` 向 `session` 菜单贡献动作（`order: 700`、`afterContent: true`、`danger: true`），只在 `archivedSessionIds` 包含该会话时返回；确认弹窗注册在 `shell.overlay`。
- **Host 路由**：`POST /api/session.deleteArchived` 挂在 DSH Connection 的 `/api` 鉴权围栏内，只接受已认证的 owner 请求；同时要求自定义请求头 `x-dsh-session-delete: delete-archived-session`。
- **删除前校验**：会话必须仍在归档集合中；Agent 状态必须是空闲。空闲驻留的 Agent 会先走 `scope.dispose()` 关闭会话写句柄并注销，真正仍在运行的会话会被拒绝。
- **删除范围**：只清理该会话 id 对应的 `sessions/<project>/<sessionId>/` 日志目录、`storages/session_projcache/sessions/<sessionId>.json` 投影缓存，并通过运行中的 `workspaceRegistry` 取消归档、从各工作区成员中移除该 id，最后发出 `api-session/removed` 让前端同步。
- **不直接改注册表文件**：归档/工作区状态通过 DSH 自己的服务更新，避免与运行中的 Host 争写 `workspace.json`。

## ⚠️ 已知限制

- **永久删除**：没有回收站，不能撤销；只能在点击前通过确认弹窗核对标题。
- **只处理已归档会话**：普通会话没有删除入口，也不会被本插件删除。
- **附件不回收**：DSH 附件对象按内容寻址、跨会话共享，本插件不会删除它们，因此磁盘上可能仍留有未被引用的附件对象。
- **不级联其他记录**：子会话（subagent）的独立日志、引用该会话的定时任务不会被连带删除，可能成为不可见的孤立记录。
- **仍被占用时拒绝**：如果 DSH 仍持有该会话且无法热释放，会提示重启 DSH 后再删除；此时不会删除任何文件。
- **版本绑定**：空闲 Agent 的释放走的是 DSH 运行时的 `agent.scope.dispose()` 路径，已在 DSH `0.3.0-rc.2` 验证；更新 DSH 后如遇异常请先升级本插件或提 Issue。
- **不删除业务文件**：工作区目录、导出文件、你自己的工作内容都不在删除范围内。

## 🧪 开发与自测

```bash
npm test
```

测试使用 Node 内置 `node:test`，全部在临时构造的 `DSH_HOME` 上进行，不读取也不修改真实的 DSH 会话。覆盖：

- 只删除指定归档会话的日志与投影缓存，其他归档/未归档会话保持不动；
- 拒绝未归档会话、运行中 Agent、无法释放的占用状态与缺失文件；
- 空闲驻留 Agent 先被释放再删除文件；
- Host 路由校验请求头并按 JSON 返回成功/错误；
- `package.json`、`cordis.patch.yml`、Client 模块 id、版本号与发布文件白名单的一致性；
- 客户端使用原生 `ctx.contextMenus` 动作且不再依赖旧版菜单插槽。

手动验证：

1. 把仓库作为本地 bundle 安装到测试 profile，重启 DSH；
2. 归档一个可丢弃的测试会话，确认「…」菜单出现红色「删除对话」；
3. 点击并确认，确认只有这一条消失，且其他归档会话仍在；
4. 在未归档会话的菜单里确认看不到这个入口。

## 🤝 贡献

欢迎提交 Issue 或 Pull Request。请先阅读 [CONTRIBUTING.md](https://github.com/Bright9025/dsh-session-deleter/blob/main/CONTRIBUTING.md)。

## 📄 许可证

本项目采用 [MIT License](https://github.com/Bright9025/dsh-session-deleter/blob/main/LICENSE) 开源。

## 📧 联系方式

- Bug / 功能建议：GitHub Issues
- 安全问题：请通过 GitHub 私下联系维护者，不要在公开 Issue 中贴出利用细节
