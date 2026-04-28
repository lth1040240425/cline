import { expect } from "chai"
import { afterEach, beforeEach, describe, it } from "mocha"
import { DEFAULT_PREFERRED_LANGUAGE, DEFAULT_UI_LANGUAGE } from "@shared/Languages"
import { createStorageContext, type StorageContext } from "@shared/storage/storage-context"
import fs from "fs"
import os from "os"
import path from "path"
import { setVscodeHostProviderMock } from "@/test/host-provider-test-utils"
import { readGlobalStateFromStorage } from "../utils/state-helpers"

describe("language settings storage", () => {
	let tempDir: string

	beforeEach(() => {
		tempDir = path.join(os.tmpdir(), `language-settings-${Date.now()}-${Math.random().toString(36).slice(2)}`)
		fs.mkdirSync(tempDir, { recursive: true })
		setVscodeHostProviderMock({ globalStorageFsPath: path.join(tempDir, "global-storage") })
	})

	afterEach(() => {
		fs.rmSync(tempDir, { recursive: true, force: true })
	})

	const createContext = (): StorageContext =>
		createStorageContext({
			clineDir: tempDir,
			workspacePath: path.join(tempDir, "workspace"),
		})

	it("persists language settings across storage context recreation", async () => {
		const firstContext = createContext()
		firstContext.globalStateBackingStore.setBatch({
			preferredLanguage: "English",
			uiLanguage: "en",
		})

		const secondContext = createContext()
		const state = await readGlobalStateFromStorage(secondContext.globalState)

		expect(state.preferredLanguage).to.equal("English")
		expect(state.uiLanguage).to.equal("en")
	})

	it("restores enterprise language defaults when saved values are absent", async () => {
		const firstContext = createContext()
		firstContext.globalStateBackingStore.setBatch({
			preferredLanguage: "English",
			uiLanguage: "en",
		})
		firstContext.globalStateBackingStore.setBatch({
			preferredLanguage: undefined,
			uiLanguage: undefined,
		})

		const secondContext = createContext()
		const state = await readGlobalStateFromStorage(secondContext.globalState)

		expect(state.preferredLanguage).to.equal(DEFAULT_PREFERRED_LANGUAGE)
		expect(state.uiLanguage).to.equal(DEFAULT_UI_LANGUAGE)
	})
})
