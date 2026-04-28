import type { OpenAiCompatibleModelInfo } from "@/shared/api"
import type { EnterpriseModelMap, EnterpriseModelMetadata, EnterpriseModelProvider } from "./types"

export interface OpenAiCompatibleModelListResponse {
	data?: unknown
}

export interface ParseOpenAiCompatibleModelsOptions {
	provider?: EnterpriseModelProvider
	now?: Date
	defaultModelInfo?: Partial<OpenAiCompatibleModelInfo>
}

interface OpenAiCompatibleRemoteModel {
	id?: unknown
	name?: unknown
	display_name?: unknown
	displayName?: unknown
	context_window?: unknown
	contextWindow?: unknown
	max_tokens?: unknown
	maxTokens?: unknown
	supports_tools?: unknown
	supportsTools?: unknown
	supports_vision?: unknown
	supportsVision?: unknown
	supports_images?: unknown
	supportsImages?: unknown
	supports_prompt_cache?: unknown
	supportsPromptCache?: unknown
	input_price?: unknown
	inputPrice?: unknown
	output_price?: unknown
	outputPrice?: unknown
	pricing?: {
		input?: unknown
		output?: unknown
	}
}

export function normalizeOpenAiCompatibleBaseUrl(baseUrl: string): string | undefined {
	const trimmed = baseUrl.trim()
	if (!trimmed || !URL.canParse(trimmed)) {
		return undefined
	}

	const url = new URL(trimmed)
	url.pathname = url.pathname.replace(/\/+$/, "")
	url.search = ""
	url.hash = ""

	if (url.pathname.endsWith("/models")) {
		url.pathname = url.pathname.slice(0, -"/models".length) || "/"
		url.pathname = url.pathname.replace(/\/+$/, "")
	}

	return url.toString().replace(/\/+$/, "")
}

export function getOpenAiCompatibleModelsUrl(baseUrl: string): string | undefined {
	const normalized = normalizeOpenAiCompatibleBaseUrl(baseUrl)
	if (!normalized) {
		return undefined
	}

	return `${normalized}/models`
}

export function parseOpenAiCompatibleModels(
	response: OpenAiCompatibleModelListResponse,
	options: ParseOpenAiCompatibleModelsOptions = {},
): EnterpriseModelMap {
	const provider = options.provider ?? "openai-compatible"
	const updatedAt = (options.now ?? new Date()).toISOString()
	const items = Array.isArray(response.data) ? response.data : []
	const models: EnterpriseModelMap = {}

	for (const item of items) {
		if (!isRemoteModel(item) || typeof item.id !== "string" || !item.id.trim()) {
			continue
		}

		const id = item.id.trim()
		models[id] = {
			...buildDefaultModelInfo(options.defaultModelInfo),
			id,
			displayName: getDisplayName(item, id),
			provider,
			contextWindow: getNumber(item.contextWindow, item.context_window, options.defaultModelInfo?.contextWindow),
			maxTokens: getNumber(item.maxTokens, item.max_tokens, options.defaultModelInfo?.maxTokens),
			supportsTools: getBoolean(item.supportsTools, item.supports_tools, options.defaultModelInfo?.supportsTools),
			supportsImages: getBoolean(
				item.supportsImages,
				item.supports_images,
				item.supportsVision,
				item.supports_vision,
				options.defaultModelInfo?.supportsImages,
			),
			supportsPromptCache: getBoolean(
				item.supportsPromptCache,
				item.supports_prompt_cache,
				options.defaultModelInfo?.supportsPromptCache,
				false,
			),
			inputPrice: getNumber(item.inputPrice, item.input_price, item.pricing?.input, options.defaultModelInfo?.inputPrice),
			outputPrice: getNumber(
				item.outputPrice,
				item.output_price,
				item.pricing?.output,
				options.defaultModelInfo?.outputPrice,
			),
			source: "remote",
			updatedAt,
		}
	}

	return models
}

export function toModelIdList(models: EnterpriseModelMap): string[] {
	return Object.keys(models).sort((a, b) => a.localeCompare(b))
}

function buildDefaultModelInfo(defaultModelInfo?: Partial<OpenAiCompatibleModelInfo>): Partial<EnterpriseModelMetadata> {
	return {
		supportsPromptCache: false,
		...defaultModelInfo,
	}
}

function isRemoteModel(value: unknown): value is OpenAiCompatibleRemoteModel {
	return typeof value === "object" && value !== null
}

function getDisplayName(model: OpenAiCompatibleRemoteModel, fallback: string): string {
	for (const value of [model.displayName, model.display_name, model.name]) {
		if (typeof value === "string" && value.trim()) {
			return value.trim()
		}
	}

	return fallback
}

function getNumber(...values: unknown[]): number | undefined {
	for (const value of values) {
		if (typeof value === "number" && Number.isFinite(value)) {
			return value
		}

		if (typeof value === "string" && value.trim()) {
			const parsed = Number(value)
			if (Number.isFinite(parsed)) {
				return parsed
			}
		}
	}

	return undefined
}

function getBoolean(...values: unknown[]): boolean {
	for (const value of values) {
		if (typeof value === "boolean") {
			return value
		}

		if (typeof value === "string") {
			const normalized = value.trim().toLowerCase()
			if (normalized === "true") {
				return true
			}
			if (normalized === "false") {
				return false
			}
		}
	}

	return false
}
