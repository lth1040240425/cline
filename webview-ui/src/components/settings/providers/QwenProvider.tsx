import {
	internationalQwenModels,
	mainlandQwenModels,
	type ModelInfo,
	qwenModelInfoSaneDefaults,
	QwenApiRegions,
} from "@shared/api"
import { Mode } from "@shared/storage/types"
import { VSCodeButton, VSCodeCheckbox, VSCodeDropdown, VSCodeOption, VSCodeTextField } from "@vscode/webview-ui-toolkit/react"
import { useEffect, useMemo, useState } from "react"
import { useExtensionState } from "@/context/ExtensionStateContext"
import { DROPDOWN_Z_INDEX } from "../ApiOptions"
import { ApiKeyField } from "../common/ApiKeyField"
import { ModelInfoView } from "../common/ModelInfoView"
import { DropdownContainer, ModelSelector } from "../common/ModelSelector"
import ThinkingBudgetSlider from "../ThinkingBudgetSlider"
import { normalizeApiConfiguration } from "../utils/providerUtils"
import { useApiConfigurationHandlers } from "../utils/useApiConfigurationHandlers"

const SUPPORTED_THINKING_MODELS = [
	"qwen3-235b-a22b",
	"qwen3-32b",
	"qwen3-30b-a3b",
	"qwen3-14b",
	"qwen3-8b",
	"qwen3-4b",
	"qwen3-1.7b",
	"qwen3-0.6b",
	"qwen-plus-latest",
	"qwen-turbo-latest",
]

/**
 * Props for the QwenProvider component
 */
interface QwenProviderProps {
	showModelOptions: boolean
	isPopup?: boolean
	currentMode: Mode
}

// Turns enum into an array of values for dropdown options
export const qwenApiOptions: QwenApiRegions[] = Object.values(QwenApiRegions)

const qwenApiLineLabels: Record<QwenApiRegions, string> = {
	[QwenApiRegions.CHINA]: "中国 API / China API",
	[QwenApiRegions.INTERNATIONAL]: "国际 API / International API",
}

/**
 * The Alibaba Bailian provider configuration component
 */
export const QwenProvider = ({ showModelOptions, isPopup, currentMode }: QwenProviderProps) => {
	const { apiConfiguration, qwenModels: dynamicQwenModels, refreshQwenModels, upsertQwenModel } = useExtensionState()
	const { handleFieldChange, handleModeFieldChange } = useApiConfigurationHandlers()
	const [customModelId, setCustomModelId] = useState("")
	const [customContextWindow, setCustomContextWindow] = useState(String(qwenModelInfoSaneDefaults.contextWindow ?? 131072))
	const [customMaxTokens, setCustomMaxTokens] = useState(String(qwenModelInfoSaneDefaults.maxTokens ?? 16384))
	const [customInputPrice, setCustomInputPrice] = useState("")
	const [customOutputPrice, setCustomOutputPrice] = useState("")
	const [customCacheWritesPrice, setCustomCacheWritesPrice] = useState("")
	const [customCacheReadsPrice, setCustomCacheReadsPrice] = useState("")
	const [customSupportsPromptCache, setCustomSupportsPromptCache] = useState(false)
	const [customSupportsImages, setCustomSupportsImages] = useState(false)
	const [customModelStatus, setCustomModelStatus] = useState<string | undefined>(undefined)

	// Get the normalized configuration
	const normalizedConfig = normalizeApiConfiguration(apiConfiguration, currentMode)

	// Determine which models to use based on API line selection
	const selectedLine =
		apiConfiguration?.qwenApiLine === QwenApiRegions.INTERNATIONAL ? QwenApiRegions.INTERNATIONAL : QwenApiRegions.CHINA
	const qwenModels = useMemo<Record<string, ModelInfo>>(() => {
		const bundledModels = selectedLine === QwenApiRegions.CHINA ? mainlandQwenModels : internationalQwenModels
		const refreshedModels = dynamicQwenModels[selectedLine] ?? {}

		return {
			...bundledModels,
			...refreshedModels,
		}
	}, [dynamicQwenModels, selectedLine])
	const configuredModelId =
		currentMode === "plan" ? apiConfiguration?.planModeApiModelId : apiConfiguration?.actModeApiModelId
	const selectedModelId =
		configuredModelId && configuredModelId in qwenModels ? configuredModelId : normalizedConfig.selectedModelId
	const selectedModelInfo = qwenModels[selectedModelId] || normalizedConfig.selectedModelInfo

	useEffect(() => {
		void refreshQwenModels(selectedLine, apiConfiguration?.qwenApiKey, { cacheOnly: true })
	}, [apiConfiguration?.qwenApiKey, refreshQwenModels, selectedLine])

	const handleAddCustomModel = async () => {
		const modelId = customModelId.trim()
		if (!modelId) {
			setCustomModelStatus("请输入模型 ID / Enter a model ID")
			return
		}

		await upsertQwenModel(selectedLine, modelId, {
			...qwenModelInfoSaneDefaults,
			maxTokens: parseOptionalNumber(customMaxTokens) ?? qwenModelInfoSaneDefaults.maxTokens,
			contextWindow: parseOptionalNumber(customContextWindow) ?? qwenModelInfoSaneDefaults.contextWindow,
			inputPrice: parseOptionalNumber(customInputPrice),
			outputPrice: parseOptionalNumber(customOutputPrice),
			cacheWritesPrice: parseOptionalNumber(customCacheWritesPrice),
			cacheReadsPrice: parseOptionalNumber(customCacheReadsPrice),
			supportsPromptCache: customSupportsPromptCache,
			supportsImages: customSupportsImages,
			description: "Custom Alibaba Bailian model",
		})
		await handleModeFieldChange({ plan: "planModeApiModelId", act: "actModeApiModelId" }, modelId, currentMode)
		setCustomModelId("")
		setCustomModelStatus("模型已保存到缓存 / Model saved to cache")
	}

	return (
		<div>
			<DropdownContainer className="dropdown-container" style={{ position: "inherit" }}>
				<label htmlFor="qwen-line-provider">
					<span style={{ fontWeight: 500, marginTop: 5 }}>阿里云百炼 API 线路 / Alibaba Bailian API Line</span>
				</label>
				<VSCodeDropdown
					id="qwen-line-provider"
					onChange={(e: any) => handleFieldChange("qwenApiLine", e.target.value as QwenApiRegions)}
					style={{
						minWidth: 130,
						position: "relative",
					}}
					value={apiConfiguration?.qwenApiLine || qwenApiOptions[0]}>
					{qwenApiOptions.map((line) => (
						<VSCodeOption key={line} value={line}>
							{qwenApiLineLabels[line]}
						</VSCodeOption>
					))}
				</VSCodeDropdown>
			</DropdownContainer>
			<p
				style={{
					fontSize: "12px",
					marginTop: 3,
					color: "var(--vscode-descriptionForeground)",
				}}>
				请根据所在地区选择合适的百炼 API 线路：中国大陆用户请选择中国 API，其他地区请选择国际 API。Choose the Bailian API
				line that matches your location.
			</p>

			<ApiKeyField
				initialValue={apiConfiguration?.qwenApiKey || ""}
				onChange={(value) => handleFieldChange("qwenApiKey", value)}
				helpText="密钥仅保存在本地，只会用于此扩展向阿里云百炼发起 API 请求。This key is stored locally and only used for Alibaba Bailian API requests."
				placeholder="输入 API Key / Enter API Key..."
				providerName="Alibaba Bailian"
				signupUrl="https://bailian.console.aliyun.com/"
			/>

			{showModelOptions && (
				<>
					<div style={{ borderTop: "1px solid var(--vscode-panel-border)", marginTop: 10, paddingTop: 10 }}>
						<div style={{ fontWeight: 500, marginBottom: 6 }}>手动添加模型 / Add Model Manually</div>
						<VSCodeTextField
							onInput={(e: any) => setCustomModelId(e.target.value)}
							placeholder="模型 ID / Model ID"
							style={{ width: "100%", marginBottom: 6 }}
							value={customModelId}
						/>
						<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 6 }}>
							<VSCodeTextField
								onInput={(e: any) => setCustomContextWindow(e.target.value)}
								placeholder="上下文 / Context"
								value={customContextWindow}
							/>
							<VSCodeTextField
								onInput={(e: any) => setCustomMaxTokens(e.target.value)}
								placeholder="输出上限 / Max Tokens"
								value={customMaxTokens}
							/>
							<VSCodeTextField
								onInput={(e: any) => setCustomInputPrice(e.target.value)}
								placeholder="输入 $/M / Input $/M"
								value={customInputPrice}
							/>
							<VSCodeTextField
								onInput={(e: any) => setCustomOutputPrice(e.target.value)}
								placeholder="输出 $/M / Output $/M"
								value={customOutputPrice}
							/>
							<VSCodeTextField
								onInput={(e: any) => setCustomCacheWritesPrice(e.target.value)}
								placeholder="缓存写 $/M / Cache Write $/M"
								value={customCacheWritesPrice}
							/>
							<VSCodeTextField
								onInput={(e: any) => setCustomCacheReadsPrice(e.target.value)}
								placeholder="缓存读 $/M / Cache Read $/M"
								value={customCacheReadsPrice}
							/>
						</div>
						<div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 6 }}>
							<VSCodeCheckbox
								checked={customSupportsPromptCache}
								onChange={(e: any) => setCustomSupportsPromptCache(Boolean(e.target.checked))}>
								Prompt Cache
							</VSCodeCheckbox>
							<VSCodeCheckbox
								checked={customSupportsImages}
								onChange={(e: any) => setCustomSupportsImages(Boolean(e.target.checked))}>
								Images
							</VSCodeCheckbox>
							<VSCodeButton appearance="secondary" onClick={() => void handleAddCustomModel()}>
								保存模型 / Save
							</VSCodeButton>
						</div>
						{customModelStatus && (
							<p style={{ fontSize: "12px", margin: "3px 0 8px", color: "var(--vscode-descriptionForeground)" }}>
								{customModelStatus}
							</p>
						)}
					</div>

					<ModelSelector
						label="模型 / Model"
						models={qwenModels}
						onChange={(e: any) =>
							handleModeFieldChange(
								{ plan: "planModeApiModelId", act: "actModeApiModelId" },
								e.target.value,
								currentMode,
							)
						}
						selectedModelId={selectedModelId}
						zIndex={DROPDOWN_Z_INDEX - 2}
					/>

					{SUPPORTED_THINKING_MODELS.includes(selectedModelId) && (
						<ThinkingBudgetSlider currentMode={currentMode} maxBudget={selectedModelInfo.thinkingConfig?.maxBudget} />
					)}

					<ModelInfoView isPopup={isPopup} modelInfo={selectedModelInfo} selectedModelId={selectedModelId} />
				</>
			)}
		</div>
	)
}

function parseOptionalNumber(value: string): number | undefined {
	if (!value.trim()) {
		return undefined
	}

	const parsed = Number(value)
	return Number.isFinite(parsed) ? parsed : undefined
}
