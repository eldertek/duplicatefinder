/**
 * Pure triage preference persistence and folder-prefix filtering helpers.
 * Stores only strictly whitelisted non-sensitive UI preferences (active category
 * filter, sort key, and interface complexity level) with resilient try/catch
 * storage handling.
 */

export const TRIAGE_PREFERENCES_STORAGE_KEY = 'duplicatefinder:triage-preferences'

export const DEFAULT_ALLOWED_CATEGORIES = Object.freeze([
	'all',
	'images',
	'videos',
	'audio',
	'documents',
	'archives',
	'large',
])

export const DEFAULT_ALLOWED_SORT_KEYS = Object.freeze([
	'none',
	'reclaimable-desc',
	'size-desc',
	'size-asc',
])

export const DEFAULT_ALLOWED_UI_LEVELS = Object.freeze([
	'normal',
	'advanced',
	'expert',
])

export const DEFAULT_TRIAGE_PREFERENCES = Object.freeze({
	category: 'all',
	sortKey: 'none',
	uiLevel: 'normal',
})

/**
 * Resolve a Storage-like object safely without throwing in restricted contexts.
 *
 * @param {Storage|object|null|undefined} storage - Injected storage or undefined for window.localStorage.
 * @return {object|null} Storage instance or null when unavailable.
 */
function resolveStorage(storage) {
	if (storage === null) {
		return null
	}
	if (storage !== undefined) {
		return typeof storage === 'object' ? storage : null
	}
	try {
		if (typeof window !== 'undefined' && window.localStorage) {
			return window.localStorage
		}
	} catch (error) {
		return null
	}
	return null
}

/**
 * Resolve a non-empty whitelist of allowed string values.
 *
 * @param {Array<string>|undefined} candidates - Custom whitelist.
 * @param {string[]} fallback - Default whitelist.
 * @return {Set<string>} Validated whitelist set.
 */
function resolveWhitelist(candidates, fallback) {
	if (!Array.isArray(candidates) || candidates.length === 0) {
		return new Set(fallback)
	}
	const filtered = candidates.filter(value => typeof value === 'string' && value.length > 0)
	return filtered.length > 0 ? new Set(filtered) : new Set(fallback)
}

/**
 * Compute the storage key for triage preferences, scoped per Nextcloud user when present.
 *
 * @param {object} [options] - Optional configuration.
 * @param {string} [options.storageKey] - Explicit storage key override.
 * @return {string} Storage key string.
 */
export function getTriagePreferencesStorageKey(options = {}) {
	if (options && typeof options.storageKey === 'string' && options.storageKey.trim().length > 0) {
		return options.storageKey.trim()
	}
	let uid = ''
	try {
		if (typeof window !== 'undefined' && window.OC) {
			if (typeof window.OC.getCurrentUser === 'function') {
				const user = window.OC.getCurrentUser()
				if (user && user.uid) {
					uid = String(user.uid)
				}
			} else if (window.OC.currentUser) {
				uid = String(window.OC.currentUser)
			}
		}
	} catch (error) {
		uid = ''
	}
	return uid ? `${TRIAGE_PREFERENCES_STORAGE_KEY}:${uid}` : TRIAGE_PREFERENCES_STORAGE_KEY
}

/**
 * Validate and sanitize raw triage preferences against strict whitelists.
 * Strips all unknown or potentially sensitive keys.
 *
 * @param {object|null|undefined} raw - Raw preference object.
 * @param {object} [options] - Whitelist options.
 * @param {string[]} [options.allowedCategories] - Allowed category identifiers.
 * @param {string[]} [options.allowedSortKeys] - Allowed sort key identifiers.
 * @param {string[]} [options.allowedUiLevels] - Allowed interface complexity levels.
 * @return {{ category: string, sortKey: string, uiLevel: string }} Sanitized preferences object.
 */
export function sanitizeTriagePreferences(raw, options = {}) {
	const allowedCategories = resolveWhitelist(options && options.allowedCategories, DEFAULT_ALLOWED_CATEGORIES)
	const allowedSortKeys = resolveWhitelist(options && options.allowedSortKeys, DEFAULT_ALLOWED_SORT_KEYS)
	const allowedUiLevels = resolveWhitelist(options && options.allowedUiLevels, DEFAULT_ALLOWED_UI_LEVELS)

	const defaultCategory = allowedCategories.has(DEFAULT_TRIAGE_PREFERENCES.category)
		? DEFAULT_TRIAGE_PREFERENCES.category
		: Array.from(allowedCategories)[0]
	const defaultSortKey = allowedSortKeys.has(DEFAULT_TRIAGE_PREFERENCES.sortKey)
		? DEFAULT_TRIAGE_PREFERENCES.sortKey
		: Array.from(allowedSortKeys)[0]
	const defaultUiLevel = allowedUiLevels.has(DEFAULT_TRIAGE_PREFERENCES.uiLevel)
		? DEFAULT_TRIAGE_PREFERENCES.uiLevel
		: Array.from(allowedUiLevels)[0]

	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
		return {
			category: defaultCategory,
			sortKey: defaultSortKey,
			uiLevel: defaultUiLevel,
		}
	}

	const category = typeof raw.category === 'string' && allowedCategories.has(raw.category)
		? raw.category
		: defaultCategory
	const sortKey = typeof raw.sortKey === 'string' && allowedSortKeys.has(raw.sortKey)
		? raw.sortKey
		: defaultSortKey
	const uiLevel = typeof raw.uiLevel === 'string' && allowedUiLevels.has(raw.uiLevel)
		? raw.uiLevel
		: defaultUiLevel

	return {
		category,
		sortKey,
		uiLevel,
	}
}

/**
 * Safely load triage preferences (category, sortKey, and uiLevel) from storage.
 * Falls back to defaults when storage is unavailable, throws, or contains corrupted JSON.
 *
 * @param {Storage|object|null|undefined} [storage] - Storage instance (defaults to window.localStorage).
 * @param {object} [options] - Whitelist and storageKey options.
 * @return {{ category: string, sortKey: string, uiLevel: string }} Validated triage preferences.
 */
export function loadTriagePreferences(storage, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.getItem !== 'function') {
			return sanitizeTriagePreferences(null, options)
		}
		const key = getTriagePreferencesStorageKey(options)
		const raw = target.getItem(key)
		if (typeof raw !== 'string' || raw.trim() === '') {
			return sanitizeTriagePreferences(null, options)
		}
		const parsed = JSON.parse(raw)
		return sanitizeTriagePreferences(parsed, options)
	} catch (error) {
		return sanitizeTriagePreferences(null, options)
	}
}

/**
 * Safely persist whitelisted triage preferences (category, sortKey, and uiLevel) to storage.
 * Ignores unknown/sensitive fields and catches any storage errors.
 *
 * @param {Storage|object|null|undefined} storage - Storage instance (defaults to window.localStorage).
 * @param {object|null|undefined} prefs - Preferences to persist.
 * @param {object} [options] - Whitelist and storageKey options.
 * @return {boolean} True when persisted, false when storage is unavailable or fails.
 */
export function saveTriagePreferences(storage, prefs, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.setItem !== 'function') {
			return false
		}
		const sanitized = sanitizeTriagePreferences(prefs, options)
		const key = getTriagePreferencesStorageKey(options)
		target.setItem(key, JSON.stringify({
			category: sanitized.category,
			sortKey: sanitized.sortKey,
			uiLevel: sanitized.uiLevel,
		}))
		return true
	} catch (error) {
		return false
	}
}

/**
 * Normalize a file or folder path into a canonical lowercase relative path starting with '/'.
 * Strips Nextcloud '/<user>/files' prefix when present.
 *
 * @param {string} rawPath - File or folder path.
 * @return {string} Normalized path (e.g. '/photos/2024/img.jpg') or empty string.
 */
function normalizeRelativePath(rawPath) {
	if (typeof rawPath !== 'string') {
		return ''
	}
	const slashed = rawPath.trim().replace(/\\/g, '/')
	if (!slashed) {
		return ''
	}
	const withoutNcPrefix = slashed.replace(/^\/[^/]+\/files(?=\/|$)/, '')
	const cleaned = withoutNcPrefix.replace(/^\/+|\/+$/g, '')
	return cleaned ? `/${cleaned.toLowerCase()}` : '/'
}

/**
 * Parse a folder prefix query supporting inclusive ('/Photos') and exclusive ('!/Backups') syntax.
 *
 * @param {string|null|undefined} folderQuery - User folder prefix query.
 * @return {{ active: boolean, exclude: boolean, prefix: string }} Parsed query state.
 */
export function parseFolderPrefixQuery(folderQuery) {
	if (typeof folderQuery !== 'string') {
		return { active: false, exclude: false, prefix: '' }
	}
	const trimmed = folderQuery.trim()
	if (!trimmed) {
		return { active: false, exclude: false, prefix: '' }
	}
	const exclude = trimmed.startsWith('!')
	const rawPrefix = (exclude ? trimmed.slice(1) : trimmed).trim()
	if (!rawPrefix) {
		return { active: false, exclude: false, prefix: '' }
	}
	const prefix = normalizeRelativePath(rawPrefix)
	if (!prefix) {
		return { active: false, exclude: false, prefix: '' }
	}
	return { active: true, exclude, prefix }
}

/**
 * Determine whether a single file entry falls under a normalized folder prefix.
 *
 * @param {object|null|undefined} file - File entry with path.
 * @param {string} normalizedPrefix - Normalized lowercase folder prefix starting with '/'.
 * @return {boolean} True when file path is inside or equals normalizedPrefix.
 */
function fileMatchesFolderPrefix(file, normalizedPrefix) {
	if (!file || typeof file !== 'object' || typeof file.path !== 'string') {
		return false
	}
	const filePath = normalizeRelativePath(file.path)
	if (!filePath) {
		return false
	}
	if (normalizedPrefix === '/') {
		return filePath.startsWith('/')
	}
	return filePath === normalizedPrefix || filePath.startsWith(`${normalizedPrefix}/`)
}

/**
 * Filter duplicate groups by a root folder prefix.
 * Supports inclusive ('/Photos') and exclusive ('!/Backups') queries.
 *
 * @param {Array} duplicates - Array of duplicate group objects.
 * @param {string} [folderQuery=''] - Folder prefix query.
 * @return {Array} Filtered duplicate groups.
 */
export function filterDuplicatesByFolderPrefix(duplicates, folderQuery = '') {
	if (!Array.isArray(duplicates)) {
		return []
	}
	const parsed = parseFolderPrefixQuery(folderQuery)
	if (!parsed.active) {
		return duplicates.filter(Boolean)
	}
	return duplicates.filter(duplicate => {
		if (!duplicate || typeof duplicate !== 'object') {
			return false
		}
		const files = Array.isArray(duplicate.files) ? duplicate.files : []
		if (files.length === 0) {
			return false
		}
		const hasMatch = files.some(file => fileMatchesFolderPrefix(file, parsed.prefix))
		return parsed.exclude ? !hasMatch : hasMatch
	})
}

export const PRO_MODAL_PREFERENCES_STORAGE_KEY = 'duplicatefinder:pro-modal-preferences'

export const DEFAULT_PRO_MODAL_PREFERENCES = Object.freeze({
	dismissed: false,
	autoShown: false,
})

/**
 * Compute the storage key for Duplicate Finder Pro modal preferences, scoped per Nextcloud user.
 *
 * @param {object} [options] - Optional configuration.
 * @param {string} [options.storageKey] - Explicit storage key override.
 * @return {string} Storage key string.
 */
export function getProModalPreferencesStorageKey(options = {}) {
	if (options && typeof options.storageKey === 'string' && options.storageKey.trim().length > 0) {
		return options.storageKey.trim()
	}
	const baseKey = getTriagePreferencesStorageKey()
	if (baseKey.startsWith(`${TRIAGE_PREFERENCES_STORAGE_KEY}:`)) {
		const uidSuffix = baseKey.slice(TRIAGE_PREFERENCES_STORAGE_KEY.length)
		return `${PRO_MODAL_PREFERENCES_STORAGE_KEY}${uidSuffix}`
	}
	return PRO_MODAL_PREFERENCES_STORAGE_KEY
}

/**
 * Sanitize raw Pro modal preferences against a strict boolean whitelist.
 *
 * @param {object|null|undefined} raw - Raw preference object.
 * @return {{ dismissed: boolean, autoShown: boolean }} Sanitized preferences.
 */
export function sanitizeProModalPreferences(raw) {
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
		return {
			dismissed: DEFAULT_PRO_MODAL_PREFERENCES.dismissed,
			autoShown: DEFAULT_PRO_MODAL_PREFERENCES.autoShown,
		}
	}
	return {
		dismissed: Boolean(raw.dismissed),
		autoShown: Boolean(raw.autoShown),
	}
}

/**
 * Safely load Pro modal preferences from storage.
 *
 * @param {Storage|object|null|undefined} [storage] - Storage instance (defaults to window.localStorage).
 * @param {object} [options] - Optional storageKey override.
 * @return {{ dismissed: boolean, autoShown: boolean }} Validated Pro modal preferences.
 */
export function loadProModalPreferences(storage, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.getItem !== 'function') {
			return sanitizeProModalPreferences(null)
		}
		const key = getProModalPreferencesStorageKey(options)
		const raw = target.getItem(key)
		if (typeof raw !== 'string' || raw.trim() === '') {
			return sanitizeProModalPreferences(null)
		}
		return sanitizeProModalPreferences(JSON.parse(raw))
	} catch (error) {
		return sanitizeProModalPreferences(null)
	}
}

/**
 * Safely persist Pro modal preferences to storage.
 *
 * @param {Storage|object|null|undefined} storage - Storage instance (defaults to window.localStorage).
 * @param {object|null|undefined} prefs - Preferences to persist.
 * @param {object} [options] - Optional storageKey override.
 * @return {boolean} True when persisted, false otherwise.
 */
export function saveProModalPreferences(storage, prefs, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.setItem !== 'function') {
			return false
		}
		const sanitized = sanitizeProModalPreferences(prefs)
		const key = getProModalPreferencesStorageKey(options)
		target.setItem(key, JSON.stringify({
			dismissed: sanitized.dismissed,
			autoShown: sanitized.autoShown,
		}))
		return true
	} catch (error) {
		return false
	}
}

/**
 * Detect whether the optional Duplicate Finder Pro companion app is installed in this Nextcloud instance
 * from server-provided initial state or Nextcloud global app metadata.
 *
 * @param {Document|null|undefined} [doc] - Document reference (defaults to global document).
 * @param {Window|object|null|undefined} [win] - Window reference (defaults to global window).
 * @return {boolean} True when duplicatefinder_pro is detected as installed.
 */
export function isProCompanionInstalled(doc, win) {
	const targetDoc = doc !== undefined
		? doc
		: (typeof document !== 'undefined' ? document : null)
	const targetWin = win !== undefined
		? win
		: (typeof window !== 'undefined' ? window : null)

	try {
		if (targetDoc && typeof targetDoc.getElementById === 'function') {
			const stateEl = targetDoc.getElementById('initial-state-duplicatefinder-pro_companion_installed')
			const rawValue = stateEl && typeof stateEl.value === 'string'
				? stateEl.value.trim()
				: (stateEl && typeof stateEl.getAttribute === 'function' ? (stateEl.getAttribute('value') || '').trim() : '')
			if (rawValue) {
				let decoded = rawValue
				if (typeof atob === 'function') {
					try {
						decoded = atob(rawValue)
					} catch (decodeError) {
						decoded = rawValue
					}
				}
				const parsed = JSON.parse(decoded)
				return Boolean(parsed)
			}
		}
	} catch (error) {
		// Ignore malformed DOM initial state and fall back safely
	}

	try {
		if (targetWin && Array.isArray(targetWin._oc_apps)) {
			return targetWin._oc_apps.includes('duplicatefinder_pro')
		}
	} catch (error) {
		return false
	}

	return false
}

/**
 * Determine whether the informational Pro modal should auto-open once on load.
 *
 * @param {object} params - Decision context.
 * @param {boolean} params.hasDuplicates - Whether at least one duplicate group is present.
 * @param {boolean} params.proCompanionInstalled - Whether duplicatefinder_pro is already installed.
 * @param {{ dismissed?: boolean, autoShown?: boolean }|null|undefined} params.preferences - Stored modal prefs.
 * @return {boolean} True only when duplicates exist, Pro is not installed, and user has not seen/dismissed it.
 */
export function shouldAutoOpenProModal({ hasDuplicates, proCompanionInstalled, preferences } = {}) {
	if (!hasDuplicates || proCompanionInstalled) {
		return false
	}
	const prefs = sanitizeProModalPreferences(preferences)
	return !prefs.dismissed && !prefs.autoShown
}

export const PRO_UPGRADE_IN_APP_URL = 'https://eclipse-technology.eu/duplicatefinder-pro/?src=nc_app'
export const PRO_PREVIEW_BANNER_STORAGE_KEY = 'duplicatefinder:pro-preview-banner'

/**
 * Compute per-user storage key for post-scan Pro format preview banner dismissal.
 *
 * @param {object} [options] - Optional configuration.
 * @param {string} [options.storageKey] - Explicit storage key override.
 * @return {string} Storage key string.
 */
export function getProPreviewBannerStorageKey(options = {}) {
	if (options && typeof options.storageKey === 'string' && options.storageKey.trim().length > 0) {
		return options.storageKey.trim()
	}
	const baseKey = getTriagePreferencesStorageKey()
	if (baseKey.startsWith(`${TRIAGE_PREFERENCES_STORAGE_KEY}:`)) {
		const uidSuffix = baseKey.slice(TRIAGE_PREFERENCES_STORAGE_KEY.length)
		return `${PRO_PREVIEW_BANNER_STORAGE_KEY}${uidSuffix}`
	}
	return PRO_PREVIEW_BANNER_STORAGE_KEY
}

/**
 * Load whether the discreet post-scan Pro format preview callout was dismissed by the user.
 *
 * @param {Storage|object|null|undefined} [storage] - Storage instance.
 * @param {object} [options] - Optional storageKey override.
 * @return {boolean} True when dismissed.
 */
export function loadProPreviewBannerDismissed(storage, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.getItem !== 'function') {
			return false
		}
		const raw = target.getItem(getProPreviewBannerStorageKey(options))
		if (typeof raw !== 'string' || raw.trim() === '') {
			return false
		}
		const parsed = JSON.parse(raw)
		return Boolean(parsed && parsed.dismissed)
	} catch (error) {
		return false
	}
}

/**
 * Persist whether the discreet post-scan Pro format preview callout was dismissed.
 *
 * @param {Storage|object|null|undefined} storage - Storage instance.
 * @param {boolean} dismissed - Dismissed state.
 * @param {object} [options] - Optional storageKey override.
 * @return {boolean} True when persisted.
 */
export function saveProPreviewBannerDismissed(storage, dismissed, options = {}) {
	try {
		const target = resolveStorage(storage)
		if (!target || typeof target.setItem !== 'function') {
			return false
		}
		target.setItem(getProPreviewBannerStorageKey(options), JSON.stringify({
			dismissed: Boolean(dismissed),
		}))
		return true
	} catch (error) {
		return false
	}
}

/**
 * Normalize a raw Pro format preview payload returned by GET /api/scan/pro-preview.
 *
 * @param {object|null|undefined} raw - Raw server preview payload.
 * @return {{
 *   totalFiles: number,
 *   totalBytes: number,
 *   packs: {
 *     documents: { files: number, bytes: number },
 *     photos: { files: number, bytes: number },
 *     media: { files: number, bytes: number },
 *     archives: { files: number, bytes: number }
 *   }
 * }}
 */
export function normalizeProFormatPreview(raw) {
	const toNonNegInt = val => {
		const num = Number(val)
		return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0
	}
	const rawPacks = raw && typeof raw === 'object' && raw.packs && typeof raw.packs === 'object'
		? raw.packs
		: {}
	const normalizePack = key => {
		const pack = rawPacks[key]
		if (!pack || typeof pack !== 'object') {
			return { files: 0, bytes: 0 }
		}
		return {
			files: toNonNegInt(pack.files),
			bytes: toNonNegInt(pack.bytes),
		}
	}
	const packs = {
		documents: normalizePack('documents'),
		photos: normalizePack('photos'),
		media: normalizePack('media'),
		archives: normalizePack('archives'),
	}
	const computedFiles = packs.documents.files + packs.photos.files + packs.media.files + packs.archives.files
	const computedBytes = packs.documents.bytes + packs.photos.bytes + packs.media.bytes + packs.archives.bytes
	const explicitFiles = raw && typeof raw === 'object' ? toNonNegInt(raw.totalFiles) : 0
	const explicitBytes = raw && typeof raw === 'object' ? toNonNegInt(raw.totalBytes) : 0

	return {
		totalFiles: explicitFiles > 0 ? explicitFiles : computedFiles,
		totalBytes: explicitBytes > 0 ? explicitBytes : computedBytes,
		packs,
	}
}

/**
 * Format a byte volume into a human-readable unit (B, KB, MB, GB, TB).
 *
 * @param {number} bytes - Byte count.
 * @return {string} Formatted string such as '18.4 GB' or '420 MB'.
 */
export function formatProPreviewBytes(bytes) {
	const units = ['B', 'KB', 'MB', 'GB', 'TB']
	const num = Number(bytes)
	if (!Number.isFinite(num) || num <= 0) {
		return '0 B'
	}
	if (num < 1024) {
		return `${Math.round(num)} B`
	}
	let idx = Math.min(units.length - 1, Math.floor(Math.log(num) / Math.log(1024)))
	let scaled = Math.round((num / Math.pow(1024, idx)) * 10) / 10
	if (scaled >= 1024 && idx < units.length - 1) {
		idx += 1
		scaled = Math.round((num / Math.pow(1024, idx)) * 10) / 10
	}
	return `${scaled} ${units[idx]}`
}

/**
 * Format an integer count using thin space grouping without locale variance in tests.
 *
 * @param {number} count - File count.
 * @return {string} Grouped integer string (e.g. '1 420', '85').
 */
export function formatProPreviewCount(count) {
	const num = Number(count)
	const safe = Number.isFinite(num) && num > 0 ? Math.floor(num) : 0
	return String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}
