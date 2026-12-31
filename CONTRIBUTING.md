# 贡献指南 / Contributing to DSH Session Deleter

感谢你愿意改进 DSH Session Deleter。无论是 Bug 报告、文档修订、测试补充还是代码提交，都欢迎。

> English speakers: the commands and PR checklist below apply to everyone. Feel free to open an issue in English.

## 开始之前

1. 先阅读 [README.md](./README.md) 和 [English README](./README.en.md)，确认当前功能与已知边界。
2. 搜索现有 [Issues](https://github.com/Bright9025/dsh-session-deleter/issues)，避免重复报告。
3. 本插件会**永久删除**会话数据，较大的改动请先开 Issue 讨论方向，不要直接提交一个难以评审的大 PR。
4. **不要提交个人数据**：真实会话标题、工作区路径、`~/.dsh` 下的任何文件、`sessions/` 或 `storages/` 快照。

## 开发环境

- DeepSeek Harness（DSH）Desktop 或 Web GUI，要求 DSH `^0.3.0-rc.2` 或 `^0.4.0-rc.1`（已在 `0.4.0-rc.2` 验证；DSH 0.4 走官方 `workspaceRegistry.deleteSession()`）
- Node.js ≥ 20（仅测试需要）
- 无需安装依赖、无需构建

```bash
git clone https://github.com/Bright9025/dsh-session-deleter.git
cd dsh-session-deleter
npm test
```

在 DSH 中手动测试时，只把这个目录作为本地 bundle 安装到**测试 profile**，并准备一条可丢弃的已归档会话。

## 修改后如何验证

1. 运行 `npm test`，确认全部用例通过；测试只能在临时构造的 `DSH_HOME` 上运行，绝不能指向真实用户目录；
2. 安装/重新安装本地 bundle，重启 DSH（Host 改动必须重启，Client 改动刷新页面即可）；
3. 检查：
   - 已归档对话的「…」菜单最下方出现红色「删除对话」；
   - 确认弹窗显示正确的会话标题，取消 / 遮罩 / Esc 都不会删除；
   - 只有目标会话消失，其他归档会话、未归档会话与工作区文件仍在；
   - 未归档对话的菜单没有这个入口；
4. 如改动涉及删除范围、路由或客户端载荷，请同步更新 `test/session-delete.test.js` 与中英文 README。

## 代码约定

- Host 代码放在 `src/index.js`；Client 代码放在 `src/client.js`。
- Client 是单个浏览器模块，`id` 必须与 `package.json` 的包名一致；不要引入外部 UI 库，也不要 `require` 其他 DSH Client 包。
- 样式使用 DSH 主题变量（`--dsw-alias-*`、`--dsw-*`），不要写死颜色；弹窗与菜单要同时适配明暗主题。
- 可见文案通过 Client locale 注册；修改文案时同步补齐 `zh` / `en` 两份字典并保持键一致。
- Host 的删除逻辑保持可导出、可测试；DSH 0.4 必须通过 `ctx.workspaceRegistry.deleteSession()` 删除会话与派生历史，只允许插件额外清理对应投影缓存并广播移除事件；DSH 0.3 的回退路径才允许直接清理日志，且路径必须来自 `DSH_HOME` 或显式传入的临时目录。
- 不新增运行时依赖；确需新增时先开 Issue 说明理由。
- 不修改、不归档、不删除任何非目标会话；不直接改写 `workspace.json`，通过 DSH 的 live registry 更新状态。
- 不在日志、错误消息或提交内容中暴露个人数据与凭据。

## 分支与提交

- 从 `main` 拉出功能分支：

```bash
git switch -c feat/your-feature
# 或
git switch -c fix/your-bug
```

- 一个提交只做一件事，提交信息使用 [约定式提交](https://www.conventionalcommits.org/zh-hans/v1.0.0/)：

```text
feat: 增加批量归档清理选项
fix(client): 修复窄屏下弹窗溢出
docs: 更新安装说明
test: 覆盖占用中的会话
```

- 描述用中文、动词开头、不超过 40 字；正文说明原因与影响。
- 不要提交 `node_modules/`、日志、个人截图、临时文件或构建产物。
- 提交前先同步 `main`，解决冲突后再发起 PR。

## Pull Request 检查清单

- [ ] 已关联对应 Issue（如有）
- [ ] `npm test` 通过
- [ ] 手动验证了删除、取消与拒绝路径，且只影响目标会话
- [ ] 中英文 README 已同步（如涉及行为或界面变化）
- [ ] 没有提交个人数据、真实会话文件、日志或构建产物
- [ ] 改动聚焦，提交信息符合约定式提交

## 许可证

提交代码即表示你同意以本项目的 [MIT License](./LICENSE) 授权你的贡献。

## 联系方式

- Bug / 功能建议：GitHub Issues
- 安全问题：请通过 GitHub 私下联系维护者，不要在公开 Issue 中贴出利用细节
