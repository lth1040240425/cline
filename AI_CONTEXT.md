# AI_CONTEXT.md

本文件为 AI 开发提供项目上下文。它不是用户手册，而是帮助 AI 快速建立代码地图和开发判断。

## 1. 项目概览

Cline 是一个 VS Code 扩展，提供 AI 编码助手能力，包括聊天、文件读写、命令执行、浏览器操作、MCP、Rules、Skills、Workflows、Checkpoints 和 Subagents 等能力。

当前仓库还承担企业二次开发目标：在尽量跟随官方 Cline 的基础上，增加企业内部模型服务接入、动态模型列表、项目/业务 Agent Profile、中文化体验、权限策略和官方同步机制。

## 2. 技术栈

- TypeScript / Node.js。
- VS Code Extension API。
- Webview UI。
- esbuild 构建扩展主体。
- Biome 做 lint 和 format。
- Mocha / VS Code Test / Playwright 做测试。
- Protobuf/gRPC 用于部分内部通信和生成代码。

## 3. 根目录结构

```text
src/
  VS Code 扩展主体、核心任务流程、Provider、工具、状态管理等。

webview-ui/
  Cline 面板前端 UI。

cli/
  Cline CLI 相关代码。

docs/
  官方文档和企业二开文档。

docs/enterprise/
  企业二次开发计划、MVP 看板和后续企业文档。

.clinerules/
  Cline 官方和项目级 AI 规则。

.agents/
  本仓库 AI skills、插件或协作配置。

proto/
  Protobuf 定义。

scripts/
  构建、生成、测试、发布等脚本。

tests/
  测试辅助和端到端测试相关内容。

evals/
  评测、烟测和 CLI 评估相关内容。
```

## 4. 关键文件

- `package.json`：脚本、依赖、VS Code 扩展贡献点。
- `esbuild.mjs`：扩展构建入口。
- `biome.jsonc`：格式化和 lint 规则。
- `tsconfig.json`、`tsconfig.test.json`、`tsconfig.unit-test.json`：TypeScript 配置。
- `docs/enterprise/secondary-development-plan.md`：企业二开计划和 MVP 任务看板。
- `.clinerules/general.md`：通用开发规则。
- `.clinerules/network.md`：网络和代理规则。
- `.clinerules/storage.md`：存储架构规则。
- `.clinerules/protobuf-development.md`：Protobuf 开发规则。
- `.clinerules/cli.md`：CLI 开发规则。

## 5. 常见开发场景

### 5.1 Provider 和模型服务

先查找现有 Provider、模型选择器、API handler 和设置页实现。新增企业 Provider 或动态模型能力时，优先通过适配器、缓存和配置接入，避免直接散改多个 Provider 的核心流程。

关注点：

- 模型元数据标准化。
- API Key 只从安全存储读取，不写日志。
- 网络请求遵守 `.clinerules/network.md`。
- 模型列表失败时应保留旧缓存。
- 用户手动输入的模型 ID 不应被远程列表清空。

### 5.2 Webview UI

先定位现有组件和状态流。新增设置项、选择器、提示文案时，尽量复用现有组件、样式变量和状态管理方式。

关注点：

- 不引入不必要的新 UI 框架。
- 设置项要能保存、恢复、重启后生效。
- 中文文案要准确区分“助手回复语言”和“界面语言”。
- UI 改动需要考虑窄面板布局。

### 5.3 存储和状态

新增状态 key 或持久化数据前，必须阅读 `.clinerules/storage.md` 和 `.clinerules/general.md` 中的状态管理约定。优先使用既有 `StateManager`、storage abstraction 和迁移流程。

关注点：

- 不直接绕过项目存储抽象。
- 新状态需要默认值、迁移和测试。
- 敏感信息进入 Secret Storage 或既有安全存储，不进入普通配置。

### 5.4 Protobuf/gRPC

涉及 proto 变更时，必须阅读 `.clinerules/protobuf-development.md`。变更 `.proto` 后需要运行生成脚本，并检查生成文件是否符合项目预期。

常用命令：

```bash
npm run protos
```

### 5.5 企业 Agent Profile

企业 Agent Profile 计划见 `docs/enterprise/secondary-development-plan.md`。实现时优先将 schema、loader、上下文策略和权限策略拆开，避免和官方 Rules、Skills、Workflows 强耦合。

建议配置目录：

```text
.cline/agents/*.json
```

## 6. 常用验证命令

```bash
npm run check-types
npm run lint
npm run test:unit
npm run test:webview
npm run compile
npm run package
```

验证选择原则：

- 文档改动：检查 Markdown 结构即可，通常不需要跑测试。
- 类型或共享逻辑改动：运行 `npm run check-types` 和相关单元测试。
- UI 改动：运行 `npm run build:webview` 或 `npm run test:webview`，必要时截图验证。
- Provider、权限、存储改动：优先补单元测试，再运行相关测试。
- Protobuf 改动：运行 `npm run protos` 和类型检查。

## 7. 企业二开方向

企业二开当前优先级：

1. 仓库、构建、VSIX 和 CI 基线。
2. 企业模型服务和动态模型列表。
3. 中文化与语言策略。
4. Agent Profile。
5. 权限与企业策略。
6. 轻量多 Agent 流程。
7. 官方同步与发布流程。

所有企业二开任务都应尽量减少与官方 upstream 的冲突面，保留同步官方新版本的能力。

