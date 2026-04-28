# 企业模型服务开发笔记

本文档记录 MVP-1 “企业模型服务”代码入口、缓存策略和刷新策略，方便后续继续扩展 OpenAI Compatible、OpenRouter、Ollama、LM Studio 和企业内部模型网关。

## 1. 当前结论

企业 OpenAI Compatible 模型服务优先复用现有 `openai-compatible` Provider 入口。MVP 阶段先交付模型 ID 列表选择、手动刷新、磁盘缓存和失败兜底，后续再升级为完整 `ModelInfo` 元数据展示。

当前刷新策略已经调整为“本地磁盘缓存 + 手动刷新”：

- 打开设置页时只读取本地缓存。
- 切换 provider、修改 `baseUrl` 或 API Key 时不自动请求远端。
- 用户发现模型缺失时，点击“Refresh Models”手动刷新。
- 手动刷新成功后写入磁盘缓存。
- 手动刷新失败时优先返回旧缓存。

## 2. 缓存文件位置

缓存文件通过 `src/core/storage/disk.ts` 的 `ensureCacheDirectoryExists()` 创建，文件名定义在 `GlobalFileNames.enterpriseModelCache`：

```text
HostProvider.get().globalStorageFsPath/cache/enterprise_model_cache.json
```

在 VS Code 桌面环境中，`HostProvider.get().globalStorageFsPath` 对应 VS Code extension 的 global storage 目录，通常位于用户目录下的 VS Code 数据目录中，而不是当前项目仓库。这样模型列表缓存不会进入 Git，也不会污染工作区。

缓存内容按 cache key 存储：

```text
provider + baseUrl + organizationId/tenantId
```

API Key 不进入 cache key，也不写入缓存文件。当前 OpenAI Compatible 使用的 key 形如：

```text
openai-compatible|https://models.example.com/v1||
```

## 3. 主要代码入口

- `proto/cline/models.proto`
  - `OpenAiModelsRequest.cache_only` 用于只读本地缓存。

- `src/core/storage/disk.ts`
  - `GlobalFileNames.enterpriseModelCache = "enterprise_model_cache.json"`。

- `src/enterprise/models/modelCache.ts`
  - 负责模型缓存 key、内存缓存、磁盘读写、TTL 判断。

- `src/enterprise/models/openAiCompatibleModels.ts`
  - 负责 OpenAI Compatible baseUrl 规范化、`/models` URL 拼接、响应解析和模型 ID 排序。

- `src/core/controller/models/refreshOpenAiModels.ts`
  - `cacheOnly = true` 时只读磁盘/内存缓存，不请求远端。
  - `cacheOnly = false` 时请求远端，成功后写入磁盘缓存，失败后回退旧缓存。

- `webview-ui/src/context/ExtensionStateContext.tsx`
  - 暴露 `refreshOpenAiModels(baseUrl, apiKey, { cacheOnly })` 给设置页。

- `webview-ui/src/components/settings/providers/OpenAICompatible.tsx`
  - 打开设置页读取本地缓存。
  - 提供手动刷新按钮。
  - 提供远端模型下拉，同时保留自定义 Model ID 输入。

## 4. MVP-1 已完成项

- OpenAI Compatible `/v1/models` 拉取。
- baseUrl 规范化，避免重复拼接 `/models`。
- 模型响应解析为企业模型元数据。
- 模型 ID 排序后返回给 Webview。
- 模型列表缓存 key 不包含 API Key。
- 模型列表写入磁盘缓存。
- 设置页默认只读缓存，不自动刷新远端。
- 手动刷新按钮。
- 刷新失败后保留旧模型列表。
- 当前模型不在缓存列表中时提示，但不清空用户选择。
- 保留自定义 Model ID 输入。

## 5. 后续演进

- 将 OpenAI Compatible 返回结构从 `StringArray` 升级为 `Record<string, ModelInfo>` 兼容结构。
- 复用 `ModelSelector` 和 `ModelInfoView` 展示 context window、vision、tools、pricing 等元数据。
- 支持企业网关自定义字段映射。
- Extension 侧从安全存储读取 API Key，减少 Webview 到 extension 的敏感字段传递。
- 增加缓存清理、缓存诊断和手动导出能力。
