import { ensureCacheDirectoryExists, GlobalFileNames } from "@core/storage/disk"
import { fileExistsAtPath } from "@utils/fs"
import fs from "fs/promises"
import path from "path"
import { Logger } from "@/shared/services/Logger"
import type { EnterpriseModelMap } from "./types"

export const DEFAULT_ENTERPRISE_MODEL_CACHE_TTL_MS = 5 * 60 * 1000

export interface EnterpriseModelCacheKeyParts {
	provider: string
	baseUrl?: string
	organizationId?: string
	tenantId?: string
}

export interface EnterpriseModelCacheEntry {
	models: EnterpriseModelMap
	updatedAt: number
}

export interface EnterpriseModelCacheReadOptions {
	now?: number
	ttlMs?: number
}

export interface EnterpriseModelCacheReadResult extends EnterpriseModelCacheEntry {
	stale: boolean
}

const cache = new Map<string, EnterpriseModelCacheEntry>()

type PersistedEnterpriseModelCache = Record<string, EnterpriseModelCacheEntry>

export function createEnterpriseModelCacheKey({
	provider,
	baseUrl,
	organizationId,
	tenantId,
}: EnterpriseModelCacheKeyParts): string {
	return [
		provider.trim().toLowerCase(),
		normalizeCachePart(baseUrl),
		normalizeCachePart(organizationId),
		normalizeCachePart(tenantId),
	].join("|")
}

export function getEnterpriseModelCacheEntry(
	key: string,
	options: EnterpriseModelCacheReadOptions = {},
): EnterpriseModelCacheReadResult | undefined {
	const entry = cache.get(key)
	if (!entry) {
		return undefined
	}

	const now = options.now ?? Date.now()
	const ttlMs = options.ttlMs ?? DEFAULT_ENTERPRISE_MODEL_CACHE_TTL_MS

	return {
		models: cloneModels(entry.models),
		updatedAt: entry.updatedAt,
		stale: now - entry.updatedAt > ttlMs,
	}
}

export async function readEnterpriseModelCacheEntry(
	key: string,
	options: EnterpriseModelCacheReadOptions = {},
): Promise<EnterpriseModelCacheReadResult | undefined> {
	const memoryEntry = getEnterpriseModelCacheEntry(key, options)
	if (memoryEntry) {
		return memoryEntry
	}

	const persisted = await readPersistedCache()
	const entry = persisted[key]
	if (!entry) {
		return undefined
	}

	cache.set(key, {
		models: cloneModels(entry.models),
		updatedAt: entry.updatedAt,
	})

	return getEnterpriseModelCacheEntry(key, options)
}

export function setEnterpriseModelCacheEntry(key: string, models: EnterpriseModelMap, now = Date.now()): void {
	cache.set(key, {
		models: cloneModels(models),
		updatedAt: now,
	})
}

export async function writeEnterpriseModelCacheEntry(
	key: string,
	models: EnterpriseModelMap,
	now = Date.now(),
): Promise<void> {
	setEnterpriseModelCacheEntry(key, models, now)

	try {
		const persisted = await readPersistedCache()
		persisted[key] = {
			models: cloneModels(models),
			updatedAt: now,
		}
		await writePersistedCache(persisted)
	} catch (error) {
		Logger.error("Failed to write enterprise model cache:", error)
	}
}

export function resetEnterpriseModelCacheForTests(): void {
	cache.clear()
}

function normalizeCachePart(value?: string): string {
	if (!value) {
		return ""
	}

	return value.trim().replace(/\/+$/, "").toLowerCase()
}

function cloneModels(models: EnterpriseModelMap): EnterpriseModelMap {
	return Object.fromEntries(Object.entries(models).map(([id, model]) => [id, { ...model }]))
}

async function getCacheFilePath(): Promise<string> {
	return path.join(await ensureCacheDirectoryExists(), GlobalFileNames.enterpriseModelCache)
}

async function readPersistedCache(): Promise<PersistedEnterpriseModelCache> {
	try {
		const filePath = await getCacheFilePath()
		if (!(await fileExistsAtPath(filePath))) {
			return {}
		}

		const contents = await fs.readFile(filePath, "utf8")
		return JSON.parse(contents) as PersistedEnterpriseModelCache
	} catch (error) {
		Logger.error("Failed to read enterprise model cache:", error)
		return {}
	}
}

async function writePersistedCache(cacheData: PersistedEnterpriseModelCache): Promise<void> {
	const filePath = await getCacheFilePath()
	await fs.writeFile(filePath, JSON.stringify(cacheData, null, 2), "utf8")
}
