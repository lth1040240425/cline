import { DEFAULT_PREFERRED_LANGUAGE, languageOptions } from "@shared/Languages"
import { VSCodeDropdown, VSCodeOption } from "@vscode/webview-ui-toolkit/react"
import React from "react"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { updateSetting } from "./utils/settingsHandlers"

const PreferredLanguageSetting: React.FC = () => {
	const { preferredLanguage } = useExtensionState()

	const handleLanguageChange = (newLanguage: string) => {
		updateSetting("preferredLanguage", newLanguage)
	}

	return (
		<div style={{}}>
			<label className="block mb-1 text-base font-medium" htmlFor="preferred-language-dropdown">
				Assistant Response Language / 助手回复语言
			</label>
			<VSCodeDropdown
				currentValue={preferredLanguage || DEFAULT_PREFERRED_LANGUAGE}
				id="preferred-language-dropdown"
				onChange={(e: any) => {
					handleLanguageChange(e.target.value)
				}}
				style={{ width: "100%" }}>
				{languageOptions.map((option) => (
					<VSCodeOption key={option.key} value={option.display}>
						{option.display}
					</VSCodeOption>
				))}
			</VSCodeDropdown>
			<p className="text-sm text-description mt-1">
				仅控制助手回复语言；界面文字由“界面语言”单独控制。Only controls assistant replies; UI text follows the
				separate interface language setting.
			</p>
		</div>
	)
}

export default React.memo(PreferredLanguageSetting)
