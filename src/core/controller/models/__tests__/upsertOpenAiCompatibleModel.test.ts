import axios from "axios"
import fs from "fs/promises"
import os from "os"
import path from "path"
import { expect } from "chai"
import { afterEach, beforeEach, describe, it } from "mocha"
import sinon from "sinon"
import * as disk from "@core/storage/disk"
import { OpenAiModelsRequest, UpsertOpenAiCompatibleModelRequest } from "@/shared/proto/cline/models"
import { resetEnterpriseModelCacheForTests } from "@/enterprise/models/modelCache"
import { refreshOpenAiCompatibleModels } from "../refreshOpenAiModels"
import { upsertOpenAiCompatibleModel } from "../upsertOpenAiCompatibleModel"

describe("upsertOpenAiCompatibleModel", () => {
	let sandbox: sinon.SinonSandbox
	let cacheDir: string

	beforeEach(async () => {
		sandbox = sinon.createSandbox()
		cacheDir = await fs.mkdtemp(path.join(os.tmpdir(), "cline-manual-model-cache-"))
		sandbox.stub(disk, "ensureCacheDirectoryExists").resolves(cacheDir)
		resetEnterpriseModelCacheForTests()
	})

	afterEach(async () => {
		resetEnterpriseModelCacheForTests()
		sandbox.restore()
		await fs.rm(cacheDir, { recursive: true, force: true })
	})

	it("persists manually added model metadata to the enterprise model cache", async () => {
		const getStub = sandbox.stub(axios, "get")

		await upsertOpenAiCompatibleModel(
			{} as any,
			UpsertOpenAiCompatibleModelRequest.create({
				baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
				modelId: "custom-qwen-model",
				modelInfo: {
					contextWindow: 128000,
					maxTokens: 16000,
					supportsPromptCache: true,
					inputPrice: 0.5,
					outputPrice: 1.5,
				},
			}),
		)
		resetEnterpriseModelCacheForTests()

		const result = await refreshOpenAiCompatibleModels(
			{} as any,
			OpenAiModelsRequest.create({
				baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
				cacheOnly: true,
			}),
		)

		expect(result.models["custom-qwen-model"]).to.include({
			contextWindow: 128000,
			maxTokens: 16000,
			supportsPromptCache: true,
			inputPrice: 0.5,
			outputPrice: 1.5,
		})
		expect(getStub.called).to.equal(false)
	})
})
