import { StringArray } from "@shared/proto/cline/common"
import { OpenAiModelsRequest, OpenRouterCompatibleModelInfo } from "@shared/proto/cline/models"
import { toProtobufModels } from "@/shared/proto-conversions/models/typeConversion"
import { internationalQwenModels, mainlandQwenModels, qwenModelInfoSaneDefaults } from "@shared/api"
import type { AxiosRequestConfig } from "axios"
import axios from "axios"
import {
	getOpenAiCompatibleModelsUrl,
	parseOpenAiCompatibleModels,
	toModelIdList,
} from "@/enterprise/models/openAiCompatibleModels"
import {
	createEnterpriseModelCacheKey,
	readEnterpriseModelCacheEntry,
	writeEnterpriseModelCacheEntry,
} from "@/enterprise/models/modelCache"
import type { EnterpriseModelMap } from "@/enterprise/models/types"
import { getAxiosSettings } from "@/shared/net"
import { Logger } from "@/shared/services/Logger"
import { Controller } from ".."

/**
 * Fetches available models from the OpenAI API
 * @param controller The controller instance
 * @param request Request containing the base URL and API key
 * @returns Array of model names
 */
export async function refreshOpenAiModels(_controller: Controller, request: OpenAiModelsRequest): Promise<StringArray> {
	const models = await refreshOpenAiCompatibleModelMap(request)
	return StringArray.create({ values: toModelIdList(models) })
}

export async function refreshOpenAiCompatibleModels(
	_controller: Controller,
	request: OpenAiModelsRequest,
): Promise<OpenRouterCompatibleModelInfo> {
	const models = await refreshOpenAiCompatibleModelMap(request)
	return OpenRouterCompatibleModelInfo.create({ models: toProtobufModels(models) })
}

async function refreshOpenAiCompatibleModelMap(request: OpenAiModelsRequest) {
	const modelsUrl = request.baseUrl ? getOpenAiCompatibleModelsUrl(request.baseUrl) : undefined
	const cacheKey = createEnterpriseModelCacheKey({
		provider: getProviderCacheKey(request.baseUrl),
		baseUrl: request.baseUrl,
	})

	if (request.cacheOnly) {
		const cached = await readEnterpriseModelCacheEntry(cacheKey)
		return cached?.models ?? {}
	}

	try {
		if (!modelsUrl) {
			return {}
		}

		const response = await axios.get(modelsUrl, { ...getAuthConfig(request.apiKey), ...getAxiosSettings() })
		let models = parseOpenAiCompatibleModels(response.data, { provider: getProviderCacheKey(request.baseUrl) })
		if (isQwenBaseUrl(request.baseUrl) && Object.keys(models).length === 0) {
			models = await fetchQwenDeploymentModels(request)
		}
		await writeEnterpriseModelCacheEntry(cacheKey, models)

		return models
	} catch (error) {
		Logger.error("Error fetching OpenAI models:", error)
		if (isQwenBaseUrl(request.baseUrl)) {
			try {
				const models = await fetchQwenDeploymentModels(request)
				if (Object.keys(models).length > 0) {
					await writeEnterpriseModelCacheEntry(cacheKey, models)
					return models
				}
			} catch (qwenError) {
				Logger.error("Error fetching Alibaba Bailian deployment models:", qwenError)
			}
		}

		const cached = await readEnterpriseModelCacheEntry(cacheKey)
		if (cached) {
			return cached.models
		}

		return {}
	}
}

function getProviderCacheKey(baseUrl?: string): "openai-compatible" | "qwen" {
	const normalizedBaseUrl = baseUrl?.trim().toLowerCase() ?? ""
	return normalizedBaseUrl.includes("dashscope") ? "qwen" : "openai-compatible"
}

function isQwenBaseUrl(baseUrl?: string): boolean {
	return getProviderCacheKey(baseUrl) === "qwen"
}

function getAuthConfig(apiKey?: string): AxiosRequestConfig {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
	}
	if (!apiKey) {
		return { headers }
	}

	return {
		headers: {
			...headers,
			Authorization: `Bearer ${apiKey}`,
		},
	}
}

async function fetchQwenDeploymentModels(request: OpenAiModelsRequest): Promise<EnterpriseModelMap> {
	if (!request.baseUrl) {
		return {}
	}

	const url = new URL(request.baseUrl)
	url.pathname = "/api/v1/deployments/models"
	url.search = ""
	url.searchParams.set("page_no", "1")
	url.searchParams.set("page_size", "100")
	url.searchParams.set("version", "v1.0")
	url.searchParams.set("model_source", "base")

	const response = await axios.get(url.toString(), { ...getAuthConfig(request.apiKey), ...getAxiosSettings() })
	return parseQwenDeploymentModels(response.data, request.baseUrl)
}

function parseQwenDeploymentModels(response: unknown, baseUrl?: string): EnterpriseModelMap {
	const items = getQwenDeploymentItems(response)
	const bundledModels = baseUrl?.includes("dashscope-intl") ? internationalQwenModels : mainlandQwenModels
	const updatedAt = new Date().toISOString()
	const models: EnterpriseModelMap = {}

	for (const item of items) {
		if (!item || typeof item !== "object") {
			continue
		}

		const modelId = getQwenModelId(item)
		if (!modelId) {
			continue
		}

		const bundledInfo =
			modelId in bundledModels ? bundledModels[modelId as keyof typeof bundledModels] : qwenModelInfoSaneDefaults
		models[modelId] = {
			...bundledInfo,
			id: modelId,
			displayName: modelId,
			provider: "qwen",
			source: "remote",
			updatedAt,
		}
	}

	return models
}

function getQwenDeploymentItems(response: unknown): unknown[] {
	if (Array.isArray(response)) {
		return response
	}
	if (!response || typeof response !== "object") {
		return []
	}

	const record = response as Record<string, unknown>
	for (const value of [
		record.data,
		record.models,
		record.list,
		(record.output as Record<string, unknown> | undefined)?.models,
		(record.output as Record<string, unknown> | undefined)?.data,
		(record.data as Record<string, unknown> | undefined)?.models,
		(record.data as Record<string, unknown> | undefined)?.list,
	]) {
		if (Array.isArray(value)) {
			return value
		}
	}

	return []
}

function getQwenModelId(item: object): string | undefined {
	const record = item as Record<string, unknown>
	for (const key of ["id", "model", "modelName", "model_name", "name"]) {
		const value = record[key]
		if (typeof value === "string" && value.trim()) {
			return value.trim()
		}
	}

	return undefined
}
