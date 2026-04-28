import { expect } from "chai"
import { afterEach, describe, it } from "mocha"
import {
	createEnterpriseModelCacheKey,
	getEnterpriseModelCacheEntry,
	resetEnterpriseModelCacheForTests,
	setEnterpriseModelCacheEntry,
} from "../modelCache"
import type { EnterpriseModelMap } from "../types"

describe("modelCache", () => {
	afterEach(() => {
		resetEnterpriseModelCacheForTests()
	})

	it("creates stable cache keys without sensitive values", () => {
		const key = createEnterpriseModelCacheKey({
			provider: "OpenAI-Compatible",
			baseUrl: "https://models.example.com/v1/",
			organizationId: "Tenant-A",
		})

		expect(key).to.equal("openai-compatible|https://models.example.com/v1|tenant-a|")
	})

	it("marks cache entries stale after ttl", () => {
		const models: EnterpriseModelMap = {
			"deepseek-chat": {
				id: "deepseek-chat",
				displayName: "DeepSeek Chat",
				provider: "openai-compatible",
				source: "remote",
				updatedAt: "2026-04-28T00:00:00.000Z",
				supportsPromptCache: false,
			},
		}
		const key = "openai-compatible|https://models.example.com/v1||"

		setEnterpriseModelCacheEntry(key, models, 1000)

		expect(getEnterpriseModelCacheEntry(key, { now: 1500, ttlMs: 1000 })?.stale).to.equal(false)
		expect(getEnterpriseModelCacheEntry(key, { now: 2501, ttlMs: 1000 })?.stale).to.equal(true)
	})

	it("returns cloned model maps", () => {
		const key = "openai-compatible|https://models.example.com/v1||"
		setEnterpriseModelCacheEntry(key, {
			"a-model": {
				id: "a-model",
				displayName: "A Model",
				provider: "openai-compatible",
				source: "remote",
				updatedAt: "2026-04-28T00:00:00.000Z",
				supportsPromptCache: false,
			},
		})

		const first = getEnterpriseModelCacheEntry(key)
		if (!first) {
			throw new Error("Expected cache entry")
		}
		first.models["a-model"].displayName = "Mutated"

		const second = getEnterpriseModelCacheEntry(key)
		expect(second?.models["a-model"].displayName).to.equal("A Model")
	})
})

