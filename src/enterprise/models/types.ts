import type { OpenAiCompatibleModelInfo } from "@/shared/api"

export type EnterpriseModelProvider =
	| "openai-compatible"
	| "qwen"
	| "openrouter"
	| "ollama"
	| "lmstudio"
	| "enterprise-openai-compatible"

export type EnterpriseModelSource = "remote" | "cache" | "custom"

export interface EnterpriseModelMetadata extends OpenAiCompatibleModelInfo {
	id: string
	displayName: string
	provider: EnterpriseModelProvider
	source: EnterpriseModelSource
	updatedAt: string
}

export type EnterpriseModelMap = Record<string, EnterpriseModelMetadata>
