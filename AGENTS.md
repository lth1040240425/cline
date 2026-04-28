# AGENTS.md

本文件是本仓库面向 AI 编码助手的统一入口。任何 AI Agent 在本仓库工作前，应先阅读本文件，再按任务需要阅读 `AI_CONTEXT.md`、`AI_RULES.md`、`.clinerules/` 和相关源码。

## 1. 必读顺序

1. `AGENTS.md`：了解协作入口、工作方式和交付要求。
2. `AI_CONTEXT.md`：了解项目结构、核心模块、常用命令和企业二开背景。
3. `AI_RULES.md`：了解代码修改、测试、安全、文档和 Git 规则。
4. `.clinerules/general.md`：了解 Cline 官方开发约定。
5. 按任务类型继续阅读：
   - CLI 相关：`.clinerules/cli.md`
   - 网络请求和代理：`.clinerules/network.md`
   - 存储状态：`.clinerules/storage.md`
   - Protobuf/gRPC：`.clinerules/protobuf-development.md`
   - 企业二开计划：`docs/enterprise/secondary-development-plan.md`

## 2. 项目定位

本仓库基于官方 Cline 源码，当前目标是保留官方核心能力，同时为企业内部二次开发补齐统一模型服务、动态模型列表、项目/业务 Agent、中文化、权限控制和官方同步流程。

AI Agent 的首要任务是维护项目可持续演进能力：尽量复用官方架构，减少散改，保持变更清晰、可测试、可同步。

## 3. 工作方式

- 开始修改前先理解现有实现，不凭空假设模块边界。
- 优先使用 `rg`、`rg --files`、`git diff`、`git status` 搜索和确认上下文。
- 只修改与当前任务直接相关的文件。
- 不覆盖用户未提交或未说明的改动。
- 不删除、重置、回滚他人改动，除非用户明确要求。
- 涉及架构、Provider、存储、权限、Protobuf、Webview 通信时，要先定位现有模式并沿用。
- 对企业二开能力，优先做成独立模块、适配层或配置入口，避免散落在官方核心流程中。

## 4. 默认交付标准

每次任务完成后，AI Agent 应说明：

- 修改了哪些文件。
- 解决了什么问题。
- 做了哪些验证。
- 如果没有运行测试，说明原因。
- 如果留下风险或后续事项，要明确列出。

文档类任务至少检查 Markdown 结构和链接语义。代码类任务至少运行与改动范围相匹配的 lint、typecheck、unit test 或手工验证。

## 5. 常用命令

```bash
npm run install:all
npm run protos
npm run check-types
npm run lint
npm run format:fix
npm run test:unit
npm run test
npm run compile
npm run package
npm run dev
npm run build:webview
npm run test:webview
```

按任务选择最小必要命令，不要为了小文档改动运行完整测试矩阵。

## 6. 企业二开任务跟踪

企业二开相关任务以 `docs/enterprise/secondary-development-plan.md` 为计划和看板。完成 MVP 看板中的任务后，应同步更新任务状态：

- `[ ]`：未开始。
- `[~]`：进行中。
- `[x]`：已完成。
- `[!]`：阻塞。

更新状态时，必要时补充测试结果、完成说明或阻塞原因。

## 7. 安全底线

- 不在日志、文档、测试快照或示例中写入真实 API Key、Token、Cookie、密码。
- 不主动访问或外传敏感文件内容。
- 不执行破坏性命令，例如 `git reset --hard`、递归删除、生产部署、数据库迁移，除非用户明确要求且风险已说明。
- 修改认证、权限、模型调用、网络代理、MCP、命令执行相关代码时，必须额外关注安全影响。

