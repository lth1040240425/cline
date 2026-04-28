import { OpenRouterCompatibleModelInfo, UpsertOpenAiCompatibleModelRequest } from "@shared/proto/cline/models"
import { qwenModelInfoSaneDefaults } from "@shared/api"
import { Controller } from ".."
import {
	createEnterpriseModelCacheKey,
	readEnterpriseModelCacheEntry,
	writeEnterpriseModelCacheEntry,
} from "@/enterprise/models/modelCache"
import type { EnterpriseModelMap, EnterpriseModelProvider } from "@/enterprise/models/types"
import { toProtobufModels } from "@/shared/proto-conversions/models/typeConversion"

export async function upsertOpenAiCompatibleModel(
	_controller: Controller,
	request: UpsertOpenAiCompatibleModelRequest,
): Promise<OpenRouterCompatibleModelInfo> {
	const modelId = request.modelId.trim()
	if (!modelId) {
		return OpenRouterCompatibleModelInfo.create({ models: {} })
	}

	const provider = getProviderCacheKey(request.baseUrl)
	const cacheKey = createEnterpriseModelCacheKey({
		provider,
		baseUrl: request.baseUrl,
	})
	const cached = await readEnterpriseModelCacheEntry(cacheKey)
	const models: EnterpriseModelMap = cached?.models ?? {}
	const updatedAt = new Date().toISOString()
	const modelInfo = request.modelInfo ?? qwenModelInfoSaneDefaults

	models[modelId] = {
		...modelInfo,
		id: modelId,
		displayName: modelInfo.name || modelId,
		provider,
		source: "custom",
		updatedAt,
		supportsPromptCache: modelInfo.supportsPromptCache,
	}

	await writeEnterpriseModelCacheEntry(cacheKey, models)

	return OpenRouterCompatibleModelInfo.create({ models: toProtobufModels(models) })
}

function getProviderCacheKey(baseUrl?: string): EnterpriseModelProvider {
	const normalizedBaseUrl = baseUrl?.trim().toLowerCase() ?? ""
	return normalizedBaseUrl.includes("dashscope") ? "qwen" : "openai-compatible"
}
