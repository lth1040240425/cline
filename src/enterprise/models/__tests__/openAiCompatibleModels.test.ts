import { expect } from "chai"
import { describe, it } from "mocha"
import {
	getOpenAiCompatibleModelsUrl,
	normalizeOpenAiCompatibleBaseUrl,
	parseOpenAiCompatibleModels,
	toModelIdList,
} from "../openAiCompatibleModels"

describe("openAiCompatibleModels", () => {
	it("normalizes base URLs and avoids duplicate /models suffixes", () => {
		expect(normalizeOpenAiCompatibleBaseUrl(" https://models.example.com/v1/ ")).to.equal(
			"https://models.example.com/v1",
		)
		expect(normalizeOpenAiCompatibleBaseUrl("https://models.example.com/v1/models")).to.equal(
			"https://models.example.com/v1",
		)
		expect(getOpenAiCompatibleModelsUrl("https://models.example.com/v1?token=ignored#hash")).to.equal(
			"https://models.example.com/v1/models",
		)
		expect(getOpenAiCompatibleModelsUrl("not a url")).to.equal(undefined)
	})

	it("parses OpenAI Compatible model responses into enterprise metadata", () => {
		const models = parseOpenAiCompatibleModels(
			{
				data: [
					{
						id: "deepseek-chat",
						display_name: "DeepSeek Chat",
						context_window: "64000",
						max_tokens: 8192,
						supports_tools: true,
						supports_vision: "false",
						pricing: {
							input: "0.14",
							output: 0.28,
						},
					},
					{ id: "  " },
					{ object: "model" },
				],
			},
			{
				provider: "enterprise-openai-compatible",
				now: new Date("2026-04-28T00:00:00.000Z"),
			},
		)

		expect(Object.keys(models)).to.deep.equal(["deepseek-chat"])
		expect(models["deepseek-chat"]).to.deep.include({
			id: "deepseek-chat",
			displayName: "DeepSeek Chat",
			provider: "enterprise-openai-compatible",
			contextWindow: 64000,
			maxTokens: 8192,
			supportsTools: true,
			supportsImages: false,
			supportsPromptCache: false,
			inputPrice: 0.14,
			outputPrice: 0.28,
			source: "remote",
			updatedAt: "2026-04-28T00:00:00.000Z",
		})
	})

	it("returns sorted model IDs", () => {
		const models = parseOpenAiCompatibleModels({
			data: [{ id: "z-model" }, { id: "a-model" }],
		})

		expect(toModelIdList(models)).to.deep.equal(["a-model", "z-model"])
	})
})

