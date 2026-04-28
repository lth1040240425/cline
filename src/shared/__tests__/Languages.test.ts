import { expect } from "chai"
import { describe, it } from "mocha"

import { getUiLanguageFromHostLanguage } from "../Languages"

describe("Languages", () => {
	describe("getUiLanguageFromHostLanguage", () => {
		it("maps English VS Code locales to English UI language", () => {
			expect(getUiLanguageFromHostLanguage("en")).to.equal("en")
			expect(getUiLanguageFromHostLanguage("en-US")).to.equal("en")
			expect(getUiLanguageFromHostLanguage("en_GB")).to.equal("en")
		})

		it("maps Chinese VS Code locales to Simplified Chinese UI language", () => {
			expect(getUiLanguageFromHostLanguage("zh")).to.equal("zh-CN")
			expect(getUiLanguageFromHostLanguage("zh-cn")).to.equal("zh-CN")
			expect(getUiLanguageFromHostLanguage("zh_TW")).to.equal("zh-CN")
		})

		it("falls back to Simplified Chinese for unknown or empty locales", () => {
			expect(getUiLanguageFromHostLanguage()).to.equal("zh-CN")
			expect(getUiLanguageFromHostLanguage("")).to.equal("zh-CN")
			expect(getUiLanguageFromHostLanguage("fr")).to.equal("zh-CN")
		})
	})
})
