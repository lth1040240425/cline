import axios from "axios"
import fs from "fs/promises"
import os from "os"
import path from "path"
import { expect } from "chai"
import { afterEach, beforeEach, describe, it } from "mocha"
import sinon from "sinon"
import * as disk from "@core/storage/disk"
import { OpenAiModelsRequest } from "@/shared/proto/cline/models"
import { Logger } from "@/shared/services/Logger"
import { resetEnterpriseModelCacheForTests } from "@/enterprise/models/modelCache"
import { refreshOpenAiModels } from "../refreshOpenAiModels"

describe("refreshOpenAiModels", () => {
	let sandbox: sinon.SinonSandbox
	let loggerErrorStub: sinon.SinonStub
	let cacheDir: string

	beforeEach(async () => {
		sandbox = sinon.createSandbox()
		loggerErrorStub = sandbox.stub(Logger, "error")
		cacheDir = await fs.mkdtemp(path.join(os.tmpdir(), "cline-openai-model-cache-"))
		sandbox.stub(disk, "ensureCacheDirectoryExists").resolves(cacheDir)
		resetEnterpriseModelCacheForTests()
	})

	afterEach(async () => {
		resetEnterpriseModelCacheForTests()
		sandbox.restore()
		await fs.rm(cacheDir, { recursive: true, force: true })
	})

	it("fetches OpenAI Compatible models and returns sorted model IDs", async () => {
		const getStub = sandbox.stub(axios, "get").resolves({
			data: {
				data: [{ id: "z-model" }, { id: "a-model" }],
			},
		})

		const result = await refreshOpenAiModels(
			{} as any,
			OpenAiModelsRequest.create({
				baseUrl: "https://models.example.com/v1/",
				apiKey: "secret-key",
			}),
		)

		expect(result.values).to.deep.equal(["a-model", "z-model"])
		expect(getStub.calledOnce).to.equal(true)
		expect(getStub.firstCall.args[0]).to.equal("https://models.example.com/v1/models")
		expect(getStub.firstCall.args[1]?.headers).to.deep.equal({ Authorization: "Bearer secret-key" })
	})

	it("uses cached models when refresh fails", async () => {
		const getStub = sandbox.stub(axios, "get")
		getStub.onFirstCall().resolves({
			data: {
				data: [{ id: "cached-model" }],
			},
		})
		getStub.onSecondCall().rejects(new Error("network down"))

		const request = OpenAiModelsRequest.create({
			baseUrl: "https://models.example.com/v1",
			apiKey: "secret-key",
		})

		await refreshOpenAiModels({} as any, request)
		const result = await refreshOpenAiModels({} as any, request)

		expect(result.values).to.deep.equal(["cached-model"])
		expect(loggerErrorStub.calledOnce).to.equal(true)
	})

	it("returns disk cached models without fetching when cacheOnly is true", async () => {
		const getStub = sandbox.stub(axios, "get").resolves({
			data: {
				data: [{ id: "disk-cached-model" }],
			},
		})

		await refreshOpenAiModels(
			{} as any,
			OpenAiModelsRequest.create({
				baseUrl: "https://models.example.com/v1",
				apiKey: "secret-key",
			}),
		)
		resetEnterpriseModelCacheForTests()

		const result = await refreshOpenAiModels(
			{} as any,
			OpenAiModelsRequest.create({
				baseUrl: "https://models.example.com/v1",
				cacheOnly: true,
			}),
		)

		expect(result.values).to.deep.equal(["disk-cached-model"])
		expect(getStub.calledOnce).to.equal(true)
	})

	it("returns an empty list for invalid base URLs", async () => {
		const getStub = sandbox.stub(axios, "get")

		const result = await refreshOpenAiModels(
			{} as any,
			OpenAiModelsRequest.create({
				baseUrl: "not a url",
			}),
		)

		expect(result.values).to.deep.equal([])
		expect(getStub.called).to.equal(false)
	})
})
