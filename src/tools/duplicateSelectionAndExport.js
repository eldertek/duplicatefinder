/**
 * Pure keep-rule selection and CWE-1236-safe RFC 4180 CSV export helpers
 * for duplicate file triage.
 */

export const KEEP_RULES = Object.freeze([
	'oldest',
	'newest',
	'shortest_path',
])

/**
 * Resolve a stable identifier for a duplicate file entry (id when available, else path).
 *
 * @param {object|null|undefined} file - Duplicate file entry.
 * @return {string|number|null} Stable file identifier or null when unavailable.
 */
export function getFileSelectionKey(file) {
	if (!file || typeof file !== 'object') {
		return null
	}
	if (file.id !== null && file.id !== undefined && file.id !== '') {
		return file.id
	}
	if (typeof file.path === 'string' && file.path.length > 0) {
		return file.path
	}
	return null
}

/**
 * Parse a timestamp value (number, numeric string, Date, or ISO date string) into a numeric value.
 *
 * @param {*} value - Candidate timestamp field.
 * @return {number|null} Numeric timestamp or null when invalid/missing.
 */
function parseTimestamp(value) {
	if (value === null || value === undefined || value === '') {
		return null
	}
	if (value instanceof Date) {
		const ms = value.getTime()
		return Number.isFinite(ms) ? ms : null
	}
	if (typeof value === 'number') {
		return Number.isFinite(value) ? value : null
	}
	if (typeof value === 'string') {
		const trimmed = value.trim()
		if (!trimmed) {
			return null
		}
		if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
			const numeric = Number(trimmed)
			return Number.isFinite(numeric) ? numeric : null
		}
		const parsed = Date.parse(trimmed)
		return Number.isFinite(parsed) ? parsed : null
	}
	return null
}

/**
 * Extract the best available modification timestamp from a duplicate file entry.
 *
 * @param {object} file - Duplicate file entry.
 * @return {number|null} Numeric timestamp or null when absent.
 */
function getFileTimestamp(file) {
	for (const field of ['mtime', 'modified', 'updatedAt', 'lastModified']) {
		if (Object.prototype.hasOwnProperty.call(file, field)) {
			const ts = parseTimestamp(file[field])
			if (ts !== null) {
				return ts
			}
		}
	}
	return null
}

/**
 * Deterministic locale-independent comparator by file path, falling back to selection key.
 *
 * @param {object} a - First file entry.
 * @param {object} b - Second file entry.
 * @return {number} Negative if a < b, positive if a > b, 0 if equal.
 */
function comparePathsDeterministically(a, b) {
	const pathA = typeof a.path === 'string' ? a.path : ''
	const pathB = typeof b.path === 'string' ? b.path : ''
	if (pathA < pathB) {
		return -1
	}
	if (pathA > pathB) {
		return 1
	}
	const keyA = String(getFileSelectionKey(a) ?? '')
	const keyB = String(getFileSelectionKey(b) ?? '')
	if (keyA < keyB) {
		return -1
	}
	if (keyA > keyB) {
		return 1
	}
	return 0
}

/**
 * Compare two file entries according to the requested keep rule.
 * A return value < 0 means `a` is preferred as the kept master over `b`.
 *
 * @param {object} a - First file entry.
 * @param {object} b - Second file entry.
 * @param {'oldest'|'newest'|'shortest_path'} rule - Keep rule identifier.
 * @return {number} Comparator result.
 */
function compareFilesForKeepRule(a, b, rule) {
	if (rule === 'shortest_path') {
		const lenA = typeof a.path === 'string' ? a.path.length : Number.POSITIVE_INFINITY
		const lenB = typeof b.path === 'string' ? b.path.length : Number.POSITIVE_INFINITY
		if (lenA !== lenB) {
			return lenA - lenB
		}
		return comparePathsDeterministically(a, b)
	}

	const tsA = getFileTimestamp(a)
	const tsB = getFileTimestamp(b)
	if (tsA !== null && tsB !== null && tsA !== tsB) {
		return rule === 'oldest' ? tsA - tsB : tsB - tsA
	}
	if (tsA !== null && tsB === null) {
		return -1
	}
	if (tsA === null && tsB !== null) {
		return 1
	}
	return comparePathsDeterministically(a, b)
}

/**
 * Select duplicate file identifiers (ID when present, else path) to mark for deletion
 * according to a smart keep rule while ALWAYS preserving at least one master file
 * and never selecting protected origin-folder files.
 *
 * @param {Array<object>} files - Files belonging to one duplicate group.
 * @param {'oldest'|'newest'|'shortest_path'} rule - Smart keep rule.
 * @return {Array<string|number>} Identifiers of files to select for deletion.
 */
export function selectDuplicatesByKeepRule(files, rule) {
	if (!Array.isArray(files) || !KEEP_RULES.includes(rule)) {
		return []
	}

	const validFiles = files.filter(file => file && typeof file === 'object')
	if (validFiles.length <= 1) {
		return []
	}

	const hasDeletable = validFiles.some(file => !file.isInOriginFolder)
	if (!hasDeletable) {
		return []
	}

	let masterIndex = 0
	for (let i = 1; i < validFiles.length; i++) {
		if (compareFilesForKeepRule(validFiles[i], validFiles[masterIndex], rule) < 0) {
			masterIndex = i
		}
	}

	const masterKey = getFileSelectionKey(validFiles[masterIndex])
	const keysToDelete = []
	for (let i = 0; i < validFiles.length; i++) {
		if (i === masterIndex) {
			continue
		}
		const candidate = validFiles[i]
		if (candidate.isInOriginFolder) {
			continue
		}
		const key = getFileSelectionKey(candidate)
		if (key !== null && key !== masterKey) {
			keysToDelete.push(key)
		}
	}

	return keysToDelete
}

/**
 * Escape a single CSV cell per RFC 4180 and neutralize CWE-1236 spreadsheet formula injection.
 * Prefixes values starting with '=', '+', '-', '@', '\t', or '\r' (or whitespace followed by
 * a formula trigger) with a single apostrophe and wraps special/neutralized values in quotes.
 *
 * @param {*} value - Raw cell value.
 * @return {string} Safe CSV cell representation.
 */
export function escapeCsvCell(value) {
	if (value === null || value === undefined) {
		return ''
	}
	let text = String(value)
	const hasFormulaTrigger = /^[=+\-@\t\r]|^\s+[=+\-@]/.test(text)
	if (hasFormulaTrigger) {
		text = `'${text}`
	}
	if (hasFormulaTrigger || /[",\r\n]/.test(text)) {
		return `"${text.replace(/"/g, '""')}"`
	}
	return text
}

const CSV_HEADERS = Object.freeze([
	'group_id',
	'hash',
	'status',
	'file_id',
	'path',
	'size_bytes',
	'mimetype',
	'protected',
])

/**
 * Build a CWE-1236-safe RFC 4180 CSV string from a list of duplicate groups.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @return {string} CSV document content with CRLF line endings.
 */
export function buildDuplicatesCsv(duplicates) {
	const lines = [CSV_HEADERS.map(escapeCsvCell).join(',')]
	if (!Array.isArray(duplicates) || duplicates.length === 0) {
		return lines[0]
	}

	for (const duplicate of duplicates) {
		if (!duplicate || typeof duplicate !== 'object') {
			continue
		}
		const groupId = duplicate.id ?? ''
		const hash = duplicate.hash ?? ''
		const status = duplicate.acknowledged ? 'acknowledged' : 'unacknowledged'
		const files = Array.isArray(duplicate.files) ? duplicate.files : []

		for (const file of files) {
			if (!file || typeof file !== 'object') {
				continue
			}
			const fileId = file.id ?? ''
			const path = file.path ?? ''
			const rawSize = Number(file.size)
			const sizeBytes = Number.isFinite(rawSize) && rawSize >= 0 ? Math.floor(rawSize) : 0
			const mimetype = file.mimetype ?? ''
			const isProtected = file.isInOriginFolder ? 'true' : 'false'

			const row = [
				groupId,
				hash,
				status,
				fileId,
				path,
				sizeBytes,
				mimetype,
				isProtected,
			]
			lines.push(row.map(escapeCsvCell).join(','))
		}
	}

	return lines.join('\r\n')
}

/**
 * Trigger a client-side file download from serialized text content using a Blob
 * and a temporary anchor element.
 *
 * @param {string} content - Serialized file content.
 * @param {string} mimeType - MIME type for the Blob.
 * @param {string} filename - Suggested download filename.
 * @return {boolean} True when a download was triggered, false otherwise.
 */
function triggerBlobDownload(content, mimeType, filename) {
	if (
		typeof document === 'undefined'
		|| typeof Blob === 'undefined'
		|| typeof URL === 'undefined'
		|| typeof URL.createObjectURL !== 'function'
	) {
		return false
	}

	const blob = new Blob([content], { type: mimeType })
	const url = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = url
	link.setAttribute('download', filename)
	link.style.display = 'none'
	document.body.appendChild(link)
	try {
		link.click()
	} finally {
		document.body.removeChild(link)
		if (typeof URL.revokeObjectURL === 'function') {
			URL.revokeObjectURL(url)
		}
	}
	return true
}

/**
 * Trigger a client-side CSV download for the provided filtered duplicate groups
 * using a Blob and a temporary anchor element.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @param {string} [filename='duplicates-export.csv'] - Suggested download filename.
 * @return {boolean} True when a download was triggered, false otherwise.
 */
export function downloadDuplicatesCsv(duplicates, filename = 'duplicates-export.csv') {
	if (!Array.isArray(duplicates) || duplicates.length === 0) {
		return false
	}

	const csvContent = buildDuplicatesCsv(duplicates)
	return triggerBlobDownload(`\uFEFF${csvContent}`, 'text/csv;charset=utf-8;', filename)
}

export const JSON_REPORT_SCHEMA = 'duplicatefinder.report.v1'

/**
 * Build a structured JSON report document from a list of duplicate groups.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @param {string} [exportedAt] - Optional ISO-8601 export timestamp override.
 * @return {string} Pretty-printed JSON report document.
 */
export function buildDuplicatesJson(duplicates, exportedAt) {
	const timestamp = typeof exportedAt === 'string' && exportedAt.trim()
		? exportedAt.trim()
		: new Date().toISOString()

	const groups = []
	let totalReclaimableBytes = 0

	if (Array.isArray(duplicates)) {
		for (const duplicate of duplicates) {
			if (!duplicate || typeof duplicate !== 'object') {
				continue
			}

			const rawFiles = Array.isArray(duplicate.files) ? duplicate.files : []
			const normalizedFiles = []
			let unitSize = 0

			for (const file of rawFiles) {
				if (!file || typeof file !== 'object') {
					continue
				}
				const rawSize = Number(file.size)
				const sizeBytes = Number.isFinite(rawSize) && rawSize >= 0 ? Math.floor(rawSize) : 0
				if (unitSize === 0 && sizeBytes > 0) {
					unitSize = sizeBytes
				}
				normalizedFiles.push({
					id: file.id ?? null,
					path: typeof file.path === 'string' ? file.path : String(file.path ?? ''),
					sizeBytes,
					mimetype: typeof file.mimetype === 'string' ? file.mimetype : String(file.mimetype ?? ''),
					protected: Boolean(file.isInOriginFolder),
				})
			}

			let reclaimableBytes = 0
			if (normalizedFiles.length > 1) {
				reclaimableBytes = (normalizedFiles.length - 1) * unitSize
			} else if (!Array.isArray(duplicate.files) && duplicate.count !== undefined) {
				const rawCount = Number(duplicate.count)
				const rawGroupSize = Number(duplicate.size)
				const fallbackSize = Number.isFinite(rawGroupSize) && rawGroupSize >= 0 ? Math.floor(rawGroupSize) : 0
				if (Number.isFinite(rawCount) && rawCount > 1) {
					reclaimableBytes = (Math.floor(rawCount) - 1) * fallbackSize
				}
			}

			totalReclaimableBytes += reclaimableBytes
			groups.push({
				id: duplicate.id ?? null,
				hash: typeof duplicate.hash === 'string' ? duplicate.hash : String(duplicate.hash ?? ''),
				status: duplicate.acknowledged ? 'acknowledged' : 'unacknowledged',
				acknowledged: Boolean(duplicate.acknowledged),
				fileCount: normalizedFiles.length,
				reclaimableBytes,
				files: normalizedFiles,
			})
		}
	}

	return JSON.stringify({
		schema: JSON_REPORT_SCHEMA,
		exportedAt: timestamp,
		groupCount: groups.length,
		totalReclaimableBytes,
		groups,
	}, null, 2)
}

/**
 * Trigger a client-side JSON download for the provided filtered duplicate groups
 * using an application/json Blob and a temporary anchor element.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @param {string} [filename='duplicates-export.json'] - Suggested download filename.
 * @return {boolean} True when a download was triggered, false otherwise.
 */
export function downloadDuplicatesJson(duplicates, filename = 'duplicates-export.json') {
	if (!Array.isArray(duplicates) || duplicates.length === 0) {
		return false
	}

	const jsonContent = buildDuplicatesJson(duplicates)
	return triggerBlobDownload(jsonContent, 'application/json', filename)
}

/**
 * Format a byte count into a compact human-readable size string (B, KB, MB, GB).
 *
 * @param {number} bytes - Byte count.
 * @return {string} Formatted byte size.
 */
function formatBytesCompact(bytes) {
	const units = ['B', 'KB', 'MB', 'GB']
	const numericBytes = Number(bytes)
	if (!Number.isFinite(numericBytes) || numericBytes <= 0) {
		return '0 B'
	}
	if (numericBytes < 1024) {
		return `${Math.round(numericBytes)} B`
	}
	let unitIndex = Math.min(units.length - 1, Math.floor(Math.log(numericBytes) / Math.log(1024)))
	let scaled = Math.round((numericBytes / Math.pow(1024, unitIndex)) * 10) / 10
	if (scaled >= 1024 && unitIndex < units.length - 1) {
		unitIndex += 1
		scaled = Math.round((numericBytes / Math.pow(1024, unitIndex)) * 10) / 10
	}
	return `${scaled} ${units[unitIndex]}`
}

/**
 * Normalize a timestamp value into milliseconds since epoch (accepting Unix seconds or milliseconds).
 *
 * @param {number|null} ts - Parsed numeric timestamp.
 * @return {number|null} Epoch milliseconds or null.
 */
function normalizeEpochMs(ts) {
	if (ts === null || !Number.isFinite(ts) || ts <= 0) {
		return null
	}
	// Values below 1e11 represent Unix seconds (up to year 5138)
	return ts < 1e11 ? Math.round(ts * 1000) : Math.round(ts)
}

/**
 * Format an epoch millisecond timestamp as a deterministic UTC date string (YYYY-MM-DD HH:MM).
 *
 * @param {number|null} epochMs - Epoch milliseconds.
 * @return {string} Formatted UTC date or empty string.
 */
function formatEpochUtc(epochMs) {
	if (epochMs === null || !Number.isFinite(epochMs)) {
		return ''
	}
	const date = new Date(epochMs)
	if (Number.isNaN(date.getTime())) {
		return ''
	}
	const pad = n => String(n).padStart(2, '0')
	return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}

/**
 * Extract relative path, filename, parent folder, and path depth from a Nextcloud file path.
 *
 * @param {string|null|undefined} rawPath - File path.
 * @return {{ relativePath: string, fileName: string, folder: string, depth: number }}
 */
function parseFilePathParts(rawPath) {
	if (typeof rawPath !== 'string' || !rawPath.trim()) {
		return { relativePath: '', fileName: '', folder: '/', depth: 0 }
	}
	const normalized = rawPath.trim().replace(/\\/g, '/')
	const withoutNcPrefix = normalized.replace(/^\/[^/]+\/files(?=\/|$)/, '')
	const cleaned = withoutNcPrefix.replace(/^\/+|\/+$/g, '')
	if (!cleaned) {
		return { relativePath: '/', fileName: '', folder: '/', depth: 0 }
	}
	const segments = cleaned.split('/').filter(Boolean)
	const fileName = segments[segments.length - 1] || ''
	const folderSegments = segments.slice(0, -1)
	const folder = folderSegments.length > 0 ? `/${folderSegments.join('/')}` : '/'
	return {
		relativePath: `/${cleaned}`,
		fileName,
		folder,
		depth: folderSegments.length,
	}
}

/**
 * Escape Markdown table cell characters safely (pipes and line breaks).
 *
 * @param {*} value - Cell content.
 * @return {string} Escaped Markdown cell text.
 */
function escapeMarkdownCell(value) {
	if (value === null || value === undefined) {
		return ''
	}
	return String(value)
		.replace(/\r?\n/g, ' ')
		.replace(/\|/g, '\\|')
		.trim()
}

/**
 * Build deterministic side-by-side comparison rows for all copies in a duplicate group.
 * Identifies the recommended copy to keep (protected origin first, then oldest timestamp, then shortest path).
 *
 * @param {Array<object>} files - Files belonging to a duplicate group.
 * @return {Array<object>} Comparison row descriptors aligned with input files.
 */
export function buildGroupComparisonRows(files) {
	if (!Array.isArray(files) || files.length === 0) {
		return []
	}

	const validFiles = files.filter(file => file && typeof file === 'object')
	if (validFiles.length === 0) {
		return []
	}

	let timestampedCount = 0
	let minTs = Number.POSITIVE_INFINITY
	let maxTs = Number.NEGATIVE_INFINITY
	let minPathLen = Number.POSITIVE_INFINITY
	let maxPathLen = Number.NEGATIVE_INFINITY
	let pathCount = 0

	const entries = validFiles.map((file, index) => {
		const rawPath = typeof file.path === 'string' ? file.path : ''
		const parts = parseFilePathParts(rawPath)
		const rawSize = Number(file.size)
		const sizeBytes = Number.isFinite(rawSize) && rawSize >= 0 ? Math.floor(rawSize) : 0
		const parsedTs = getFileTimestamp(file)
		const mtimeMs = normalizeEpochMs(parsedTs)
		if (mtimeMs !== null) {
			timestampedCount += 1
			if (mtimeMs < minTs) {
				minTs = mtimeMs
			}
			if (mtimeMs > maxTs) {
				maxTs = mtimeMs
			}
		}
		const pathLength = parts.relativePath.length || rawPath.length
		if (pathLength > 0) {
			pathCount += 1
			if (pathLength < minPathLen) {
				minPathLen = pathLength
			}
			if (pathLength > maxPathLen) {
				maxPathLen = pathLength
			}
		}
		return {
			index,
			file,
			key: getFileSelectionKey(file) ?? index,
			path: rawPath,
			relativePath: parts.relativePath || rawPath,
			fileName: parts.fileName || rawPath,
			folder: parts.folder,
			pathDepth: parts.depth,
			pathLength,
			sizeBytes,
			sizeFormatted: formatBytesCompact(sizeBytes),
			mtimeMs,
			modifiedFormatted: formatEpochUtc(mtimeMs),
			isProtected: Boolean(file.isInOriginFolder),
		}
	})

	const hasTimestampSpread = timestampedCount >= 2 && minTs !== maxTs
	const hasPathSpread = pathCount >= 2 && minPathLen !== maxPathLen

	const hasProtected = entries.some(entry => entry.isProtected)
	let recommendedIndex = 0
	let recommendedBasis = 'shortest_path'

	if (hasProtected) {
		recommendedIndex = entries.findIndex(entry => entry.isProtected)
		recommendedBasis = 'protected'
	} else if (hasTimestampSpread) {
		for (let i = 1; i < entries.length; i++) {
			if (compareFilesForKeepRule(entries[i].file, entries[recommendedIndex].file, 'oldest') < 0) {
				recommendedIndex = i
			}
		}
		recommendedBasis = 'oldest'
	} else {
		for (let i = 1; i < entries.length; i++) {
			if (compareFilesForKeepRule(entries[i].file, entries[recommendedIndex].file, 'shortest_path') < 0) {
				recommendedIndex = i
			}
		}
		recommendedBasis = 'shortest_path'
	}

	return entries.map((entry, idx) => {
		const isRecommended = entry.isProtected || idx === recommendedIndex
		let recommendationReason = 'remove'
		if (entry.isProtected) {
			recommendationReason = 'protected'
		} else if (idx === recommendedIndex) {
			recommendationReason = recommendedBasis
		}
		return {
			index: entry.index,
			key: entry.key,
			fileName: entry.fileName,
			folder: entry.folder,
			path: entry.path,
			relativePath: entry.relativePath,
			pathDepth: entry.pathDepth,
			pathLength: entry.pathLength,
			sizeBytes: entry.sizeBytes,
			sizeFormatted: entry.sizeFormatted,
			mtimeMs: entry.mtimeMs,
			modifiedFormatted: entry.modifiedFormatted,
			isProtected: entry.isProtected,
			isOldest: hasTimestampSpread && entry.mtimeMs !== null && entry.mtimeMs === minTs,
			isNewest: hasTimestampSpread && entry.mtimeMs !== null && entry.mtimeMs === maxTs,
			isShortestPath: hasPathSpread && entry.pathLength === minPathLen,
			recommendedKeep: isRecommended,
			recommendationReason,
		}
	})
}

/**
 * Build a share-ready Markdown audit summary for a single duplicate group.
 *
 * @param {object|null|undefined} duplicate - Duplicate group object.
 * @param {string} [exportedAt] - Optional ISO-8601 timestamp override.
 * @return {string} Markdown audit summary text.
 */
export function buildGroupMarkdownSummary(duplicate, exportedAt) {
	if (!duplicate || typeof duplicate !== 'object' || !Array.isArray(duplicate.files) || duplicate.files.length === 0) {
		return ''
	}

	const rows = buildGroupComparisonRows(duplicate.files)
	if (rows.length === 0) {
		return ''
	}

	const timestamp = typeof exportedAt === 'string' && exportedAt.trim()
		? exportedAt.trim()
		: new Date().toISOString()
	const firstFile = rows[0]
	const unitSize = rows.find(row => row.sizeBytes > 0)?.sizeBytes || 0
	const redundantCopies = Math.max(0, rows.length - 1)
	const reclaimableBytes = redundantCopies * unitSize
	const hash = typeof duplicate.hash === 'string' && duplicate.hash.trim() ? duplicate.hash.trim() : 'n/a'
	const status = duplicate.acknowledged ? 'Acknowledged' : 'Unacknowledged'

	const lines = [
		`# Duplicate Group Audit - ${firstFile.fileName || hash.slice(0, 8)}`,
		'',
		`- Generated: ${timestamp}`,
		`- Hash: \`${hash}\``,
		`- Status: ${status}`,
		`- Copies: ${rows.length} (${redundantCopies} redundant)`,
		`- Unit size: ${formatBytesCompact(unitSize)}`,
		`- Reclaimable space: ${formatBytesCompact(reclaimableBytes)}`,
		'',
		'| # | File | Folder | Size | Modified (UTC) | Recommendation |',
		'| --- | --- | --- | --- | --- | --- |',
	]

	for (const row of rows) {
		const roleLabel = row.recommendationReason === 'protected'
			? 'Keep (protected)'
			: row.recommendationReason === 'oldest'
				? 'Keep (oldest)'
				: row.recommendationReason === 'shortest_path'
					? 'Keep (shortest path)'
					: 'Candidate to remove'
		lines.push(
			`| ${row.index + 1} | ${escapeMarkdownCell(row.fileName)} | ${escapeMarkdownCell(row.folder)} | ${escapeMarkdownCell(row.sizeFormatted)} | ${escapeMarkdownCell(row.modifiedFormatted || 'n/a')} | ${roleLabel} |`,
		)
	}

	return lines.join('\n')
}

/**
 * Build a complete Markdown audit report for a list of filtered duplicate groups.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @param {string} [exportedAt] - Optional ISO-8601 timestamp override.
 * @return {string} Markdown audit document.
 */
export function buildDuplicatesMarkdown(duplicates, exportedAt) {
	const timestamp = typeof exportedAt === 'string' && exportedAt.trim()
		? exportedAt.trim()
		: new Date().toISOString()

	const validGroups = Array.isArray(duplicates)
		? duplicates.filter(d => d && typeof d === 'object' && Array.isArray(d.files) && d.files.length > 1)
		: []

	let totalCopies = 0
	let totalRedundant = 0
	let totalReclaimable = 0
	const folderMap = new Map()
	const groupRows = []

	for (const duplicate of validGroups) {
		const rows = buildGroupComparisonRows(duplicate.files)
		if (rows.length <= 1) {
			continue
		}
		const unitSize = rows.find(r => r.sizeBytes > 0)?.sizeBytes || 0
		const redundant = rows.length - 1
		const waste = redundant * unitSize
		totalCopies += rows.length
		totalRedundant += redundant
		totalReclaimable += waste

		const anyUnprotected = rows.some(r => !r.isProtected)
		const localFolderCounts = new Map()
		for (const row of rows) {
			const entry = localFolderCounts.get(row.folder) || { total: 0, unprotected: 0 }
			entry.total += 1
			if (!row.isProtected) {
				entry.unprotected += 1
			}
			localFolderCounts.set(row.folder, entry)
		}
		for (const [folder, counts] of localFolderCounts.entries()) {
			const effective = anyUnprotected ? counts.unprotected : counts.total
			if (effective <= 0) {
				continue
			}
			const fWaste = Math.min(effective, redundant) * unitSize
			const agg = folderMap.get(folder) || { folder, groups: 0, waste: 0 }
			agg.groups += 1
			agg.waste += fWaste
			folderMap.set(folder, agg)
		}

		groupRows.push({
			name: rows[0].fileName || String(duplicate.hash || '').slice(0, 8),
			hash: String(duplicate.hash || '').slice(0, 12),
			status: duplicate.acknowledged ? 'Acknowledged' : 'Unacknowledged',
			copies: rows.length,
			reclaimable: formatBytesCompact(waste),
			paths: rows.map(r => r.relativePath).join(', '),
		})
	}

	const topFolders = Array.from(folderMap.values())
		.sort((a, b) => (b.waste - a.waste) || (b.groups - a.groups) || (a.folder < b.folder ? -1 : 1))
		.slice(0, 5)

	const lines = [
		'# Duplicate Finder Audit Report',
		'',
		`- Generated: ${timestamp}`,
		`- Duplicate groups: ${groupRows.length}`,
		`- Total copies: ${totalCopies} (${totalRedundant} redundant)`,
		`- Reclaimable space: ${formatBytesCompact(totalReclaimable)}`,
	]

	if (topFolders.length > 0) {
		lines.push(
			'',
			'## Top Wasted Folders',
			'',
			'| Folder | Groups | Reclaimable |',
			'| --- | --- | --- |',
		)
		for (const item of topFolders) {
			lines.push(`| ${escapeMarkdownCell(item.folder)} | ${item.groups} | ${escapeMarkdownCell(formatBytesCompact(item.waste))} |`)
		}
	}

	lines.push(
		'',
		'## Duplicate Groups',
		'',
		'| File | Hash | Status | Copies | Reclaimable | Paths |',
		'| --- | --- | --- | --- | --- | --- |',
	)

	for (const group of groupRows) {
		lines.push(
			`| ${escapeMarkdownCell(group.name)} | \`${escapeMarkdownCell(group.hash)}\` | ${group.status} | ${group.copies} | ${escapeMarkdownCell(group.reclaimable)} | ${escapeMarkdownCell(group.paths)} |`,
		)
	}

	return lines.join('\n')
}

/**
 * Trigger a client-side Markdown download for filtered duplicate groups.
 *
 * @param {Array<object>} duplicates - Filtered duplicate group objects.
 * @param {string} [filename='duplicates-audit.md'] - Suggested download filename.
 * @return {boolean} True when a download was triggered, false otherwise.
 */
export function downloadDuplicatesMarkdown(duplicates, filename = 'duplicates-audit.md') {
	if (!Array.isArray(duplicates) || duplicates.length === 0) {
		return false
	}
	const markdown = buildDuplicatesMarkdown(duplicates)
	return triggerBlobDownload(markdown, 'text/markdown;charset=utf-8;', filename)
}

/**
 * Trigger a client-side Markdown download for a single duplicate group audit summary.
 *
 * @param {object|null|undefined} duplicate - Duplicate group object.
 * @param {string} [filename='duplicate-group-audit.md'] - Suggested download filename.
 * @return {boolean} True when a download was triggered, false otherwise.
 */
export function downloadGroupMarkdown(duplicate, filename = 'duplicate-group-audit.md') {
	const markdown = buildGroupMarkdownSummary(duplicate)
	if (!markdown) {
		return false
	}
	return triggerBlobDownload(markdown, 'text/markdown;charset=utf-8;', filename)
}
