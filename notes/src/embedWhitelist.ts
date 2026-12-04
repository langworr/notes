import {
	DEFAULT_EMBED_DEFINITIONS,
	EmbedShapeUtil,
	Editor,
	createShapeId,
} from 'tldraw'
import whitelistData from './embed-whitelist.json'

export interface EmbedWhitelistConfig {
	allowedEmbedTypes: string[]
	allowedDomains: string[]
}

const config: EmbedWhitelistConfig = {
	allowedEmbedTypes: Array.isArray(whitelistData.allowedEmbedTypes)
		? whitelistData.allowedEmbedTypes
		: [],
	allowedDomains: Array.isArray(whitelistData.allowedDomains)
		? whitelistData.allowedDomains
		: [],
}

export const ALLOWED_EMBED_TYPES = new Set<string>(config.allowedEmbedTypes)
export const ALLOWED_EMBED_DOMAINS: string[] = config.allowedDomains

// Filtra le definizioni embed di tldraw tenendo solo i tipi presenti in embed-whitelist.json
export const CustomEmbedShapeUtil = EmbedShapeUtil.configure({
	embedDefinitions: DEFAULT_EMBED_DEFINITIONS.filter((def) =>
		ALLOWED_EMBED_TYPES.has(def.type)
	),
})

export function isAllowedEmbedUrl(rawUrl: string): boolean {
	const trimmed = rawUrl.trim()
	if (!trimmed) return false

	try {
		const parsed = new URL(trimmed)
		if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false

		const host = parsed.hostname.toLowerCase()
		return ALLOWED_EMBED_DOMAINS.some((allowed) => {
			const cleanAllowed = allowed.trim().toLowerCase()
			return host === cleanAllowed || host.endsWith(`.${cleanAllowed}`)
		})
	} catch {
		return false
	}
}

export function insertWhitelistedEmbed(editor: Editor, rawUrl: string): boolean {
	const url = rawUrl.trim()
	if (!isAllowedEmbedUrl(url)) {
		return false
	}

	const viewport = editor.getViewportPageBounds()
	const w = 640
	const h = 360
	const id = createShapeId()

	editor.createShape({
		id,
		type: 'embed',
		x: viewport.x + (viewport.w - w) / 2,
		y: viewport.y + (viewport.h - h) / 2,
		props: {
			url,
			w,
			h,
		},
	})

	editor.select(id)
	editor.setCurrentTool('select')
	return true
}
