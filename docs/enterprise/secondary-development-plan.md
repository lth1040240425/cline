# Cline 企业二次开发计划

## 1. 文档目的

本文档用于指导基于官方 `cline/cline` 的企业版二次开发。目标不是重写 Cline，而是在尽量复用官方能力的前提下，补齐企业内部模型服务、本地缓存模型列表、项目/业务 Agent、中文化、权限控制、版本同步和发布交付能力。

本文档同时作为 MVP 执行看板。开发过程中每完成一项任务，执行人需要把对应任务前的 `[ ]` 改为 `[x]`，并在必要时补充完成说明、测试结果或风险备注。

## 2. 背景与目标

### 2.1 背景

企业内部使用 Cline 时通常会遇到以下问题：

- 官方模型 Provider 和模型列表无法完全覆盖企业内部模型网关。
- 模型新增、下线或重命名后，需要发版或手动维护模型 ID。
- 不同项目、业务域需要不同的规则、知识、上下文范围和权限策略。
- 中文用户容易混淆“助手回复语言”和“插件界面语言”。
- 企业二开如果散改官方核心代码，会显著提高后续同步官方版本的成本。

### 2.2 产品目标

- 提供一个企业内部可控、可配置、可持续升级的 Cline 发行版。
- 支持企业内部模型服务、OpenAI Compatible 服务、OpenRouter、本地模型等多种来源。
- 支持手动刷新模型服务列表并写入本地缓存文件，减少手工维护。
- 支持按项目、业务域选择专属 Agent Profile。
- 默认提供中文优先体验，关键设置项具备清晰中文文案。
- 保留官方 Plan/Act、MCP、Rules、Skills、Workflows、Checkpoints、Subagents 等能力。
- 建立稳定的 upstream 同步、回归测试和企业版发布流程。

### 2.3 技术目标

- 采用 fork + upstream merge/rebase 方式维护企业分支。
- 企业特性尽量收敛到独立模块、适配器、配置和少量 UI 入口。
- Provider、模型缓存、Agent Profile、企业策略、权限判断相互解耦。
- 对官方高变更区域保持小改动，降低同步冲突。
- 所有 MVP 能力必须具备最小可验证测试或手工验收步骤。

## 3. 范围

### 3.1 MVP 范围

MVP 只交付能支撑企业内部试点的最小闭环：

- 仓库 fork、分支规范、构建和 VSIX 打包。
- 企业 OpenAI Compatible 模型服务接入。
- 模型列表本地缓存、手动刷新和失败兜底。
- 助手回复语言中文默认策略和关键设置中文文案。
- 基础 Agent Profile：发现、选择、加载规则、加载知识、限制上下文范围。
- 基础权限控制：读写范围、命令分级、敏感文件保护。
- 只读 Explorer + 单写入 Worker 的多 Agent 流程定义，不实现复杂多写入。
- 官方同步流程、同步报告模板、回归检查清单。

### 3.2 非 MVP 范围

以下能力不进入首个 MVP：

- 完整云端 Agent 平台。
- 多 Worker 同时写代码。
- 企业级计费和成本结算系统。
- 完整审计平台。
- 完整插件市场。
- Web 管理后台。
- 完整替代官方 Cline 架构。
- 复杂自动合并和文件锁系统。

## 4. 总体架构

### 4.1 架构原则

- 官方已有能力优先复用，不重复造轮子。
- 企业能力通过适配器和配置接入，避免散改核心流程。
- UI 改动集中在模型设置、企业设置、Agent 选择器等少量入口。
- 安全策略默认保守，用户显式确认后才能执行高风险操作。
- 所有企业配置必须支持可回滚、可禁用、可诊断。

### 4.2 建议模块

```text
enterprise/
  config/
    enterpriseConfig.ts        # 企业配置读取、合并、校验
    enterprisePolicy.ts        # 企业策略判断
  models/
    modelProviderAdapter.ts    # 模型服务适配器接口
    openAiCompatibleModels.ts  # OpenAI Compatible 模型拉取
    openRouterModels.ts        # OpenRouter 模型拉取
    ollamaModels.ts            # Ollama 模型拉取
    modelCache.ts              # 模型列表缓存
  agents/
    agentProfileSchema.ts      # Agent Profile schema
    agentProfileLoader.ts      # workspace Agent 发现和加载
    agentContextPolicy.ts      # scope、规则、知识加载策略
  permissions/
    filePermission.ts          # 文件读写权限
    commandPermission.ts       # 命令分级
    networkPermission.ts       # 网络访问策略
  i18n/
    enterpriseMessages.ts      # 企业版中文文案
```

实际目录以现有 Cline 代码结构为准，以上只作为二开边界参考。

### 4.3 配置优先级

```text
项目本地配置 > 企业远程配置 > 内置默认配置 > 官方默认行为
```

项目本地配置用于项目差异化，企业远程配置用于统一策略，内置默认配置用于离线可用和兜底。

## 5. 仓库与分支策略

### 5.1 仓库来源

```text
upstream: https://github.com/cline/cline
origin:   企业内部 Git 仓库
```

### 5.2 分支设计

```text
main
  企业稳定分支，只合入已验证版本。

upstream-main
  官方 main 镜像分支，不直接开发。

enterprise/dev
  企业二开集成分支。

enterprise/release/*
  企业发布分支。

feature/*
  单功能开发分支。

sync/upstream-YYYYMMDD
  官方同步临时分支。
```

### 5.3 提交要求

- 单个提交只做一个清晰变更。
- 涉及官方代码核心路径时，在提交说明中标注原因和影响范围。
- 企业新增模块优先放入企业命名空间或清晰目录。
- 每个功能提交至少补充测试说明；无法自动化测试时补充手工验收步骤。

## 6. 功能设计

### 6.1 企业模型服务与本地缓存模型列表

#### 6.1.1 需求说明

企业模型服务新增、下线、重命名模型后，用户点击手动刷新按钮即可拉取最新模型列表并写入本地缓存文件。模型列表刷新失败时不能影响已有模型继续使用。

#### 6.1.2 支持服务

- OpenAI Compatible：`GET /v1/models`
- OpenRouter：`GET https://openrouter.ai/api/v1/models`
- Ollama：`GET /api/tags`
- LM Studio：兼容 `GET /v1/models`
- 企业内部模型网关：建议兼容 `GET /v1/models`

#### 6.1.3 刷新触发

MVP 阶段采用“本地缓存 + 手动刷新”策略，避免用户打开设置页、切换 provider 或修改配置时频繁请求企业模型网关。

- 打开模型设置页时只读取本地缓存，不自动请求远端。
- 切换 provider 时只读取对应 provider/baseUrl 的本地缓存。
- 修改 `baseUrl` 后只读取新 cache key 对应的本地缓存。
- 修改 API Key 后不自动刷新模型列表。
- 用户发现模型缺失或需要更新时，点击“刷新模型列表”按钮手动请求远端。
- 手动刷新成功后，将最新模型列表写入本地磁盘缓存。
- 手动刷新失败时继续使用旧缓存；如果没有缓存，则展示空列表并保留用户手动输入的模型 ID。

#### 6.1.4 缓存策略

缓存 key：

```text
provider + baseUrl + organizationId/tenantId
```

缓存要求：

- 不将 API Key 放入缓存 key。
- 缓存中不保存敏感信息。
- 缓存写入 VS Code extension 的 global storage cache 目录，不写入项目仓库。
- 当前落盘文件为 `HostProvider.get().globalStorageFsPath/cache/enterprise_model_cache.json`。
- 文件内容按 `provider + baseUrl + organizationId/tenantId` 分组存储，后续可扩展多 provider。
- 打开设置页默认只读本地缓存；不做自动后台刷新。
- 拉取失败时保留旧列表，并提示“模型列表可能不是最新”。
- 用户手动输入的模型 ID 不因远程列表缺失而被清空。

#### 6.1.5 模型元数据

```json
{
  "id": "deepseek-chat",
  "displayName": "DeepSeek Chat",
  "provider": "enterprise-openai-compatible",
  "contextWindow": 64000,
  "supportsTools": true,
  "supportsVision": false,
  "supportsPromptCache": false,
  "pricing": {
    "input": 0,
    "output": 0
  },
  "source": "remote",
  "updatedAt": "2026-04-27T00:00:00Z"
}
```

#### 6.1.6 UI 要求

- 模型下拉框显示加载状态。
- 提供手动刷新按钮。
- 显示最近更新时间。
- 支持通过下拉框选择已缓存模型。
- 支持自定义模型 ID。
- 当前模型不在最新列表中时提示用户，但不强制切换。
- 中文文案区分“刷新模型列表”和“测试模型调用”。

### 6.2 中文化与语言策略

#### 6.2.1 问题说明

`Preferred Language` 主要影响助手回复语言，不等同于插件 UI 语言。企业版需要让用户明确知道两者区别。

#### 6.2.2 MVP 目标

- 将 `Preferred Language` 文案调整为“助手回复语言”或 `Assistant Response Language`。
- 企业版默认助手回复语言为简体中文。
- 关键设置项提供中文文案。
- 增加 `UI Language` 雏形，至少支持简体中文和英文。
- 首次启动时根据 VS Code 语言环境设置默认值。

#### 6.2.3 默认规则

```md
- 默认使用简体中文与用户沟通。
- 代码、命令、变量名、文件名保持原文。
- 涉及错误日志和第三方 API 名称时保留原文，并补充中文解释。
```

### 6.3 Agent Profile

#### 6.3.1 需求说明

不同项目、不同业务模块需要不同的知识、规则、工具权限和上下文范围。企业版需要支持用户在当前 workspace 中选择专属 Agent。

#### 6.3.2 配置路径

```text
.cline/agents/*.json
```

#### 6.3.3 Profile 字段

- `id`：唯一标识。
- `name`：展示名称。
- `project`：所属项目。
- `domain`：业务域。
- `description`：描述。
- `model`：默认模型。
- `language`：回复语言。
- `scope`：文件访问范围。
- `rules`：默认加载规则。
- `knowledge`：默认加载知识文件。
- `skills`：可用 Skills。
- `workflows`：可用 Workflows。
- `mcpServers`：可用 MCP 服务。
- `permissions`：文件、命令、网络权限。

#### 6.3.4 示例

```json
{
  "id": "sqlweb-query",
  "name": "SQLWeb 查询业务 Agent",
  "project": "sqlweb",
  "domain": "query",
  "description": "负责 SQL 编辑器、查询执行、结果展示、导出、元数据提示",
  "model": "enterprise/deepseek-v3",
  "language": "zh-CN",
  "scope": [
    "sqlweb-frontend/src/pages/QueryPage.tsx",
    "sqlweb-frontend/src/components/query/**",
    "SQLWebBackendNet8/Controllers/QueryController.cs",
    "SQLWebBackendNet8/Services/QueryService.cs",
    "SQLWebBackendNet8/Models/DTOs/QueryDTOs.cs"
  ],
  "rules": [
    ".cline/rules/common.md",
    ".cline/rules/frontend.md",
    ".cline/rules/backend-dotnet.md"
  ],
  "knowledge": [
    ".cline/knowledge/query-business.md"
  ],
  "skills": [
    "sql-query-review",
    "dotnet-api-change"
  ],
  "workflows": [
    "query-feature-change.md",
    "regression-test.md"
  ],
  "permissions": {
    "read": true,
    "write": true,
    "terminal": true,
    "network": false
  }
}
```

#### 6.3.5 Agent 选择器

- 在 Cline 面板顶部或设置页增加 Agent 选择器。
- 自动发现当前 workspace 下 `.cline/agents/*.json`。
- 支持按项目、业务、权限过滤。
- 显示当前 Agent 的模型、范围、权限摘要。
- 切换 Agent 后重新加载规则、知识和上下文限制。
- Profile 解析失败时展示具体错误，不影响默认 Agent 使用。

#### 6.3.6 上下文控制

- Agent 默认优先读取 `scope` 中的文件。
- 读取超出范围文件时提示用户确认。
- 写入超出范围文件时强确认。
- Agent 规则与项目 Rules 合并时，Agent 规则优先级更高。
- 未选择 Agent 时沿用官方默认行为。

### 6.4 权限与安全

#### 6.4.1 文件权限

- 读文件、写文件、删除文件分级授权。
- Agent Profile 可限制可写目录。
- 默认禁止写入 `.git`、密钥文件、环境变量文件，除非用户确认。
- 禁止把 API Key、Token、Cookie 写入日志。

#### 6.4.2 命令权限

```text
read-only:
  git diff, git status, rg, ls, cat, npm test

safe-write:
  npm install, pnpm install, dotnet restore, format

dangerous:
  rm, git reset, database migration, deployment, credential operation
```

危险命令必须强确认，并在 UI 中展示命令风险说明。

#### 6.4.3 网络权限

- 默认只允许访问配置的模型服务和企业配置服务。
- MCP 服务按 Agent Profile 授权。
- 外网访问可由企业策略关闭。
- 网络失败时需要展示可诊断错误，而不是只显示通用失败。

### 6.5 轻量多 Agent

#### 6.5.1 阶段一：Agent Profile

先实现独立 Agent 配置，不做自动并行。

#### 6.5.2 阶段二：只读 Explorer

复用官方 Subagents 方向，实现并行只读分析。

```text
Explorer Agent A：分析前端影响范围
Explorer Agent B：分析后端接口影响范围
Explorer Agent C：分析测试覆盖范围
Main Agent：汇总结果并制定方案
Worker Agent：执行代码修改
```

约束：

- Explorer 只读。
- 不允许写文件。
- 不允许访问敏感 MCP。
- 不允许嵌套创建 Agent。
- 输出结构化分析报告。

#### 6.5.3 阶段三：单写入 Worker

同一任务中只允许一个 Worker 写代码，降低冲突。

```text
Planner -> 多个只读 Explorer -> Main 汇总 -> Worker 写代码 -> Reviewer 审查 -> Tester 验证
```

#### 6.5.4 阶段四：受控多写入

仅在具备文件锁、任务切片、冲突检测、自动合并策略后考虑。本期不实现。

## 7. 详细开发计划

### 7.1 阶段 P0：项目启动与基线打通

目标：确保官方代码可构建、可调试、可打包，建立最小二开工作流。

开发任务：

- 建立企业 fork 和 upstream。
- 明确 `main`、`upstream-main`、`enterprise/dev`、`enterprise/release/*` 分支职责。
- 跑通本地依赖安装、构建、测试。
- 跑通 VSIX 打包和本地安装。
- 整理官方同步流程和冲突处理规范。
- 建立基础 CI：lint、typecheck、unit test、package。

交付物：

- 企业 Git 仓库。
- 可安装 VSIX。
- CI 配置。
- 官方同步说明。

验收标准：

- 新机器按文档可完成构建。
- VS Code 可安装企业 VSIX 并启动 Cline 面板。
- CI 至少覆盖构建和基础测试。

### 7.2 阶段 P1：模型服务本地缓存与手动刷新

目标：让企业模型服务可以被配置，并通过手动刷新拉取模型列表、写入本地缓存、在设置页展示缓存内容。

开发任务：

- 梳理官方 Provider 配置和模型选择器入口。
- 定义统一模型元数据结构。
- 实现 OpenAI Compatible 模型拉取适配器。
- 实现模型列表磁盘缓存文件。
- 实现手动刷新触发；打开设置页、切换 provider、修改 baseUrl 或 API Key 不自动请求远端。
- 实现拉取失败后的旧缓存兜底。
- 实现当前模型缺失提示。
- 补充模型解析、缓存 key、失败兜底测试。

交付物：

- 企业模型适配器。
- 模型缓存模块。
- 模型设置 UI 增强。
- 单元测试和手工验收记录。

验收标准：

- 企业 `/v1/models` 返回新模型后，用户手动刷新即可显示，客户端无需发版。
- 模型服务不可用时，旧缓存模型仍可继续显示和使用。
- 手动输入模型 ID 不会被远程列表覆盖或清空。

### 7.3 阶段 P2：中文化与语言策略

目标：减少中文用户理解成本，明确回复语言和 UI 语言的边界。

开发任务：

- 梳理设置页语言相关文案。
- 调整 `Preferred Language` 展示文案。
- 增加企业默认中文回复规则。
- 增加 `UI Language` 雏形。
- 根据 VS Code 语言环境初始化默认值。
- 补充中文设置项保存和恢复测试。

交付物：

- 中文设置文案。
- 默认中文回复策略。
- UI Language 配置雏形。

验收标准：

- 新用户首次使用时默认中文回复。
- 用户能明确区分回复语言和界面语言。
- 设置保存后重启仍然生效。

### 7.4 阶段 P3：Agent Profile

目标：支持项目/业务维度的独立 Agent 配置。

开发任务：

- 定义 Agent Profile JSON schema。
- 实现 `.cline/agents/*.json` 自动发现。
- 实现 Profile 解析、校验、错误提示。
- 实现 Agent 选择器 UI。
- 实现 Agent 默认模型和回复语言加载。
- 实现 Agent 规则、知识文件加载。
- 实现 Agent `scope` 上下文限制。
- 补充 Profile 解析、切换、scope 校验测试。

交付物：

- Agent Profile schema。
- Agent Profile loader。
- Agent 选择器。
- 示例 Agent 配置。

验收标准：

- 当前 workspace 放入 `.cline/agents/demo.json` 后可被自动发现。
- 用户切换 Agent 后，对应规则、知识、模型、语言生效。
- 读取或写入 scope 外文件时有确认或拦截。

### 7.5 阶段 P4：权限与企业策略

目标：为文件、命令、网络访问建立 MVP 级安全边界。

开发任务：

- 实现文件读写权限判断。
- 实现敏感路径保护。
- 实现命令分级策略。
- 实现网络访问策略开关。
- 将权限策略和 Agent Profile 关联。
- 增加危险操作确认提示。
- 补充权限判断测试和手工安全用例。

交付物：

- 文件权限模块。
- 命令权限模块。
- 网络权限模块。
- 权限策略测试。

验收标准：

- scope 外写入会被拦截或强确认。
- 危险命令执行前必须确认。
- 企业策略关闭网络访问后，非白名单网络请求不可执行。

### 7.6 阶段 P5：轻量多 Agent 流程

目标：先形成可落地的协作流程，再逐步实现自动化。

开发任务：

- 定义 Explorer 只读 Agent 输出格式。
- 定义 Main 汇总格式。
- 定义单 Worker 写入约束。
- 定义 Review/Test 流程。
- 评估官方 Subagents 接入点。
- MVP 阶段先提供流程模板和手工触发方式。

交付物：

- 多 Agent 流程说明。
- Explorer 报告模板。
- Worker 执行模板。
- Review/Test 验收模板。

验收标准：

- 一个复杂需求能按 Explorer -> Main -> Worker -> Review -> Test 流程执行。
- 同一任务默认只有一个写入者。
- 只读 Agent 不产生文件修改。

### 7.7 阶段 P6：官方同步与发布

目标：保证企业版可持续吸收官方更新。

开发任务：

- 编写 upstream 同步步骤。
- 固化同步报告模板。
- 固化回归测试清单。
- 建立企业版本号规则。
- 建立 VSIX 发布检查清单。
- 建立回滚包保存规则。

交付物：

- 同步脚本或同步命令说明。
- 同步报告模板。
- 回归测试清单。
- 发布检查清单。

验收标准：

- 能从官方 main 同步一次变更到 `enterprise/dev`。
- 同步后能跑通回归检查。
- 企业版发布包可追溯官方基线版本。

## 8. MVP 任务看板

### 8.1 标识规则

- `[ ]`：未开始。
- `[~]`：进行中。
- `[x]`：已完成。
- `[!]`：阻塞，需要补充阻塞原因和负责人。

完成一项任务后，必须同步更新本文档中的状态。涉及代码变更的任务，还需要补充对应测试结果或手工验收说明。

### 8.2 MVP-0：计划与基线

- [x] 整理企业二次开发计划文档，明确 MVP 范围、阶段、任务和验收标准。
- [x] 确认官方 `cline/cline` fork 来源和企业内部仓库地址。
- [x] 建立 `upstream`、`origin` 远程仓库配置。
- [x] 建立 `upstream-main`、`enterprise/dev`、`enterprise/release/*` 分支。
- [x] 在本地跑通依赖安装。
- [x] 在本地跑通构建。
- [x] 在本地生成可安装 VSIX。
- [x] 记录构建环境要求和常见问题。
- [x] 建立最小 CI 流程。

### 8.3 MVP-1：企业模型服务

- [x] 梳理官方模型 Provider 配置入口。
- [x] 梳理模型选择器 UI 数据来源。
- [x] 定义企业模型元数据类型。
- [x] 实现 OpenAI Compatible `/v1/models` 手动拉取。
- [x] 实现企业模型服务 baseUrl 配置。
- [x] 实现 API Key 安全读取，不写入日志。
- [x] 实现模型列表解析和标准化。
- [x] 实现模型列表缓存 key。
- [x] 实现缓存更新时间和 stale 标记，不触发自动刷新。
- [x] 实现模型列表磁盘缓存，文件名为 `enterprise_model_cache.json`。
- [x] 调整为手动刷新远端模型列表，不自动后台刷新。
- [x] 实现手动刷新按钮。
- [x] 实现打开设置页读取本地缓存。
- [x] 实现切换 provider 后读取对应本地缓存。
- [x] 实现 baseUrl 变更后读取对应本地缓存。
- [x] 实现 API Key 变更后不自动请求远端。
- [x] 实现刷新失败后保留旧列表。
- [x] 实现当前模型缺失提示。
- [x] 实现自定义模型 ID 保留。
- [x] 增加模型解析单元测试。
- [x] 增加缓存策略单元测试。
- [x] 增加模型服务失败兜底测试。
- [ ] 完成企业模型服务手工验收。

实现说明：

- 当前 OpenAI Compatible 模型列表采用本地磁盘缓存文件 `enterprise_model_cache.json`。
- 设置页打开、provider 切换、`baseUrl` 变更、API Key 变更只读取本地缓存，不自动请求远端。
- 只有用户点击“Refresh Models”（刷新模型列表）按钮时才请求 `/v1/models` 并更新本地缓存。
- 刷新失败时返回旧缓存；没有缓存时返回空列表，同时保留用户手动输入的模型 ID。

测试记录：

- 已补充模型解析、缓存策略、刷新失败兜底和 `cacheOnly` 读取单元测试。
- 已运行 `npm run test:unit -- --grep "openAiCompatibleModels|modelCache|refreshOpenAiModels"`，10 个相关用例通过。
- 已运行 `npm run check-types`，proto 生成、主扩展、Webview 和 CLI 类型检查通过。
- 手工验收待执行。

### 8.4 MVP-2：中文化

- [x] 梳理语言设置相关代码和文案。
- [x] 调整 `Preferred Language` 文案为“助手回复语言”。
- [x] 增加回复语言和 UI 语言的说明文案。
- [x] 设置企业版默认回复语言为 `zh-CN`。
- [x] 增加默认中文回复规则。
- [x] 增加 `UI Language` 配置雏形。
- [x] 支持根据 VS Code 语言环境初始化默认值。
- [x] 翻译核心设置页关键文案。
- [x] 验证设置保存、重启、恢复行为。
- [x] 完成中文化手工验收。

实现说明：

- `preferredLanguage` 默认值调整为 `Simplified Chinese - 简体中文`。
- 设置页将 `Preferred Language` 调整为 `Assistant Response Language / 助手回复语言`，并说明该设置只影响助手回复，不等同于界面语言。
- 系统提示中的语言规则调整为 `Assistant Response Language`，要求用户可见回复使用所选语言，同时代码、命令、文件名、变量名、日志和第三方 API 名称保持原文。
- 新增 `uiLanguage` 设置，默认 `zh-CN`，设置页提供 `UI Language / 界面语言` 下拉框，当前支持 `zh-CN` 和 `en`；完整 UI 翻译后续逐步接入。
- HostBridge 的 `getHostVersion` 返回 VS Code `env.language`；首次启动时如果用户尚未保存 `uiLanguage`，会根据宿主语言初始化默认界面语言，已保存值不会被覆盖。
- General 设置页语言设置和遥测设置补充中文优先的双语文案，便于中文用户区分“助手回复语言”和“界面语言”。
- 已验证 `preferredLanguage`、`uiLanguage` 写入文件存储后可被新的 storage context 重新读取；删除保存值后会恢复企业版默认中文设置。

测试记录：

- 已运行 `npm run test:unit -- --grep "Languages"`，3 个语言映射用例通过。
- 已运行 `npm run test:unit -- --grep "language settings storage"`，2 个语言设置保存、重启读取和恢复默认值用例通过。
- 已运行 `npm run test:unit -- --grep "State Keys"`，32 个状态键相关用例通过。
- 已运行 `npm run check-types`，proto 生成、主扩展、Webview 和 CLI 类型检查通过。
- 已运行 `npm run build:webview`，Webview TypeScript 构建和 Vite 生产构建通过。
- 已运行 `npm run lint`，Biome lint 通过；`lint:proto` 在当前 WSL 环境打印 `node: not found`，但命令返回码为 0。

### 8.5 MVP-3：Agent Profile

- [ ] 定义 Agent Profile JSON schema。
- [ ] 明确 `.cline/agents/*.json` 配置目录。
- [ ] 实现 workspace Agent 自动发现。
- [ ] 实现 Profile 解析。
- [ ] 实现 Profile 字段校验。
- [ ] 实现 Profile 解析失败提示。
- [ ] 增加 Agent 选择器 UI。
- [ ] 支持按项目过滤 Agent。
- [ ] 支持按业务域过滤 Agent。
- [ ] 显示 Agent 模型、scope、权限摘要。
- [ ] 切换 Agent 后加载默认模型。
- [ ] 切换 Agent 后加载回复语言。
- [ ] 切换 Agent 后加载规则文件。
- [ ] 切换 Agent 后加载知识文件。
- [ ] 实现 scope 内文件优先读取策略。
- [ ] 实现 scope 外读取确认。
- [ ] 实现 scope 外写入强确认。
- [ ] 增加 Profile 解析测试。
- [ ] 增加 Agent 切换测试。
- [ ] 增加 scope 权限测试。
- [ ] 完成 Agent Profile 手工验收。

### 8.6 MVP-4：权限与安全

- [ ] 定义敏感文件路径规则。
- [ ] 实现 `.git` 写入保护。
- [ ] 实现密钥文件写入保护。
- [ ] 实现环境变量文件写入保护。
- [ ] 定义命令分级表。
- [ ] 实现 read-only 命令识别。
- [ ] 实现 safe-write 命令识别。
- [ ] 实现 dangerous 命令识别。
- [ ] dangerous 命令执行前展示强确认。
- [ ] 实现网络访问白名单策略。
- [ ] 将网络访问策略接入 Agent Profile。
- [ ] 将命令权限策略接入 Agent Profile。
- [ ] 将文件权限策略接入 Agent Profile。
- [ ] 增加权限判断单元测试。
- [ ] 增加危险命令手工验收。
- [ ] 完成安全边界手工验收。

### 8.7 MVP-5：轻量多 Agent 流程

- [ ] 定义 Explorer 只读 Agent 角色说明。
- [ ] 定义 Explorer 输出报告模板。
- [ ] 定义 Main 汇总报告模板。
- [ ] 定义 Worker 单写入约束。
- [ ] 定义 Reviewer 检查清单。
- [ ] 定义 Tester 验证清单。
- [ ] 评估官方 Subagents 接入方式。
- [ ] 实现或整理手工触发流程。
- [ ] 用一个真实需求跑通流程演练。
- [ ] 记录流程问题和后续自动化建议。

### 8.8 MVP-6：官方同步与发布

- [ ] 编写 upstream 同步步骤。
- [ ] 编写冲突处理规范。
- [ ] 编写官方同步报告模板。
- [ ] 编写回归测试清单。
- [ ] 定义企业版本号规则。
- [ ] 定义 VSIX 发布检查清单。
- [ ] 定义回滚包保存规则。
- [ ] 完成一次官方 main 同步演练。
- [ ] 完成一次企业 VSIX 发布演练。
- [ ] 记录同步和发布问题。

## 9. 测试计划

### 9.1 单元测试

- 模型列表解析。
- Provider 适配器。
- 缓存 key 生成。
- 本地磁盘缓存读写。
- 手动刷新和 cache-only 读取。
- Agent Profile 解析。
- 配置合并。
- 文件权限判断。
- 命令分级判断。
- 网络权限判断。

### 9.2 集成测试

- OpenAI Compatible `/v1/models` 手动拉取。
- Ollama `/api/tags` 拉取。
- 模型服务失败时使用旧缓存。
- 切换 provider/baseUrl 后仅读取对应本地缓存，不自动请求远端。
- Agent 切换后规则生效。
- Agent 切换后默认模型生效。
- scope 外写入被拦截。
- 企业策略关闭网络后请求被拦截。

### 9.3 UI 测试

- 模型下拉框加载状态。
- 手动刷新按钮。
- 当前模型缺失提示。
- Agent 选择器。
- Agent 权限摘要。
- 中文设置文案。
- 设置保存与恢复。

### 9.4 回归测试

每次同步官方版本后必须验证：

- 扩展可启动。
- 登录或 Provider 配置可用。
- 模型列表可手动刷新，打开设置页默认读取本地缓存。
- Agent Profile 可加载。
- Plan/Act 可用。
- 文件修改和命令执行可用。
- MCP、Rules、Skills、Workflows 不被破坏。
- Checkpoints 不被破坏。
- 已有任务历史不异常。

## 10. 发布计划

### 10.1 版本号

建议使用企业版本后缀：

```text
官方版本: 3.79.0
企业版本: 3.79.0-enterprise.1
```

### 10.2 发布渠道

- 内部 VSIX 包。
- 企业插件市场。
- 自动更新服务。

### 10.3 发布检查

- 更新 changelog。
- 记录官方同步版本。
- 记录企业功能变更。
- 记录已知问题。
- 记录测试结果。
- 生成回滚包。
- 验证 VSIX 可安装、可启动、可卸载。

## 11. 官方同步风险与控制

### 11.1 高冲突区域

- Provider 配置。
- 模型选择器。
- 设置页。
- Chat/Task 状态管理。
- Tool approval 流程。
- Rules/Skills/Workflows 加载逻辑。
- Subagents 调度逻辑。

### 11.2 降低冲突策略

- 通过适配器扩展 provider，而不是直接散改 provider 核心代码。
- 企业配置集中在独立模块。
- UI 增强尽量组件化。
- Agent Profile 作为新能力接入，不覆盖官方 Rules/Skills。
- 对官方文件修改保持小而清晰。
- 每个企业功能配套测试。
- 同步官方版本后优先处理高冲突区域回归。

### 11.3 同步报告模板

```md
# 官方同步报告

## 基本信息

- 同步日期：
- 执行人：
- 官方版本 from：
- 官方版本 to：
- 企业分支：

## 合入内容

- ...

## 冲突文件

- ...

## 冲突处理说明

- ...

## 企业功能影响

- 模型刷新：通过/失败/未验证
- Agent Profile：通过/失败/未验证
- 中文化：通过/失败/未验证
- 权限策略：通过/失败/未验证
- 多 Agent 流程：通过/失败/未验证

## 测试结果

- 单元测试：
- 集成测试：
- 手工冒烟：
- 回归测试：

## 风险

- ...

## 后续动作

- ...
```

## 12. 验收标准

MVP 通过需要满足以下条件：

- 能基于官方 fork 构建企业版 Cline。
- 能生成并安装企业 VSIX。
- 能从企业模型服务手动拉取模型列表并写入本地缓存文件。
- 企业模型服务新增模型后，用户手动刷新即可展示，客户端无需发版。
- 模型服务异常时，旧缓存模型列表可继续使用。
- 用户可以按项目/业务选择 Agent。
- Agent 能加载独立规则、知识、模型、语言和权限。
- scope 外写入有确认或拦截。
- 默认使用简体中文回复。
- 关键 UI 设置支持中文。
- 官方新版本可按流程同步，且企业功能不回退。
- 每个版本有明确变更记录、测试结果和回滚方案。

## 13. 后续演进

- 接入企业账号体系和 SSO。
- 企业策略远程下发。
- 审计日志。
- Agent 使用统计。
- 模型调用成本统计。
- 企业知识库 MCP。
- 自动创建项目 Agent Profile。
- 更细粒度的文件锁和多 Worker 协作。
- Web 管理后台。
- 企业插件市场。

## 14. 参考资料

- Cline GitHub: https://github.com/cline/cline
- Cline Overview: https://docs.cline.bot/introduction/overview
- Cline Customization Overview: https://docs.cline.bot/customization/overview
- Cline Skills: https://docs.cline.bot/features/skills
- Cline Workflows: https://docs.cline.bot/customization/workflows
- Cline Subagents: https://docs.cline.bot/features/subagents
