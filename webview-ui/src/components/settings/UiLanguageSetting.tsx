import { DEFAULT_UI_LANGUAGE, uiLanguageOptions } from "@shared/Languages"
import { VSCodeDropdown, VSCodeOption } from "@vscode/webview-ui-toolkit/react"
import React from "react"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { updateSetting } from "./utils/settingsHandlers"

const UiLanguageSetting: React.FC = () => {
	const { uiLanguage } = useExtensionState()

	return (
		<div style={{ marginTop: 10 }}>
			<label className="block mb-1 text-base font-medium" htmlFor="ui-language-dropdown">
				UI Language / 界面语言
			</label>
			<VSCodeDropdown
				currentValue={uiLanguage || DEFAULT_UI_LANGUAGE}
				id="ui-language-dropdown"
				onChange={(e: any) => {
					updateSetting("uiLanguage", e.target.value)
				}}
				style={{ width: "100%" }}>
				{uiLanguageOptions.map((option) => (
					<VSCodeOption key={option.key} value={option.key}>
						{option.display}
					</VSCodeOption>
				))}
			</VSCodeDropdown>
			<p className="text-sm text-description mt-1">
				保存插件界面语言偏好；完整界面翻译会逐步接入。Stores the extension UI language preference; full UI
				translation will be applied incrementally.
			</p>
		</div>
	)
}

export default React.memo(UiLanguageSetting)
