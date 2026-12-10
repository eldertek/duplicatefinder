<template>
	<dialog
		ref="proDialog"
		class="pro-upgrade-dialog"
		:aria-modal="open ? 'true' : null"
		:aria-hidden="open ? null : 'true'"
		aria-labelledby="pro-upgrade-dialog-title"
		aria-describedby="pro-upgrade-dialog-subtitle"
		@cancel.prevent="handleClose"
		@close="handleNativeClose"
		@click="handleBackdropClick">
		<div class="pro-upgrade-dialog__surface">
			<header class="pro-upgrade-dialog__header">
				<div class="pro-upgrade-dialog__heading">
					<div class="pro-upgrade-dialog__title-row">
						<svg
							class="pro-upgrade-dialog__icon"
							xmlns="http://www.w3.org/2000/svg"
							width="20"
							height="20"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true">
							<polygon points="12 2 2 7 12 12 22 7 12 2" />
							<polyline points="2 17 12 22 22 17" />
							<polyline points="2 12 12 17 22 12" />
						</svg>
						<h3 id="pro-upgrade-dialog-title" class="pro-upgrade-dialog__title">
							{{ t('duplicatefinder', 'Duplicate Finder Pro') }}
						</h3>
					</div>
					<p id="pro-upgrade-dialog-subtitle" class="pro-upgrade-dialog__subtitle">
						{{ t('duplicatefinder', 'Optional companion app for Nextcloud administrators and power users. Duplicate Finder Community stays 100% open source under AGPL-3.0.') }}
					</p>
				</div>
				<button
					type="button"
					class="pro-upgrade-dialog__close"
					:title="t('duplicatefinder', 'Close')"
					:aria-label="t('duplicatefinder', 'Close')"
					@click="handleClose">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true">
						<line x1="18" y1="6" x2="6" y2="18" />
						<line x1="6" y1="6" x2="18" y2="18" />
					</svg>
				</button>
			</header>

			<div class="pro-upgrade-dialog__body">
				<div class="pro-upgrade-dialog__facts" role="list">
					<div class="pro-upgrade-dialog__fact" role="listitem">
						<span class="pro-upgrade-dialog__fact-value">{{ t('duplicatefinder', '19 EUR one-time') }}</span>
						<span class="pro-upgrade-dialog__fact-label">{{ t('duplicatefinder', 'No subscription') }}</span>
					</div>
					<div class="pro-upgrade-dialog__fact" role="listitem">
						<span class="pro-upgrade-dialog__fact-value">{{ t('duplicatefinder', '100% offline license') }}</span>
						<span class="pro-upgrade-dialog__fact-label">{{ t('duplicatefinder', 'Ed25519 key, zero telemetry') }}</span>
					</div>
					<div class="pro-upgrade-dialog__fact" role="listitem">
						<span class="pro-upgrade-dialog__fact-value">{{ t('duplicatefinder', 'AGPL-3.0 preserved') }}</span>
						<span class="pro-upgrade-dialog__fact-label">{{ t('duplicatefinder', 'Community remains free') }}</span>
					</div>
				</div>

				<div
					v-if="hasProPreview"
					class="pro-upgrade-dialog__preview"
					role="region"
					:aria-label="t('duplicatefinder', 'Pro Format Preview')">
					<div class="pro-upgrade-dialog__preview-header">
						<span class="pro-upgrade-dialog__preview-title">
							{{ t('duplicatefinder', 'Pro Format Preview') }}
						</span>
						<span class="pro-upgrade-dialog__preview-badge">
							{{ t('duplicatefinder', '100% local server count') }}
						</span>
					</div>
					<p class="pro-upgrade-dialog__preview-summary">
						{{ t('duplicatefinder', '{count} PDF/Office, HEIC/RAW, Video & Archive files ({size}) on your Nextcloud can be analyzed for near-duplicates with Duplicate Finder Pro.', {
							count: formattedTotalFiles,
							size: formattedTotalBytes,
						}) }}
					</p>
					<div v-if="activePackChips.length > 0" class="pro-upgrade-dialog__preview-packs">
						<span
							v-for="pack in activePackChips"
							:key="pack.id"
							class="pro-upgrade-dialog__preview-pack">
							{{ pack.label }}
						</span>
					</div>
				</div>

				<ul class="pro-upgrade-dialog__features">
					<li
						v-for="feature in features"
						:key="feature.id"
						class="pro-upgrade-dialog__feature">
						<svg
							class="pro-upgrade-dialog__feature-check"
							xmlns="http://www.w3.org/2000/svg"
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2.2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true">
							<polyline points="20 6 9 17 4 12" />
						</svg>
						<div class="pro-upgrade-dialog__feature-copy">
							<span class="pro-upgrade-dialog__feature-title">{{ feature.title }}</span>
							<span class="pro-upgrade-dialog__feature-desc">{{ feature.description }}</span>
						</div>
					</li>
				</ul>
			</div>

			<footer class="pro-upgrade-dialog__footer">
				<label class="pro-upgrade-dialog__dismiss-label">
					<input
						v-model="dontShowAgain"
						type="checkbox"
						class="pro-upgrade-dialog__checkbox">
					<span>{{ t('duplicatefinder', 'Do not show again') }}</span>
				</label>
				<div class="pro-upgrade-dialog__actions">
					<button
						type="button"
						class="pro-upgrade-dialog__secondary-btn"
						@click="handleClose">
						{{ t('duplicatefinder', 'Continue with Community') }}
					</button>
					<a
						class="pro-upgrade-dialog__primary-btn"
						:href="proUrl"
						target="_blank"
						rel="noopener noreferrer"
						@click="handleOpenLink">
						<span>{{ t('duplicatefinder', 'Explore Duplicate Finder Pro') }}</span>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="14"
							height="14"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							aria-hidden="true">
							<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
							<polyline points="15 3 21 3 21 9" />
							<line x1="10" y1="14" x2="21" y2="3" />
						</svg>
					</a>
				</div>
			</footer>
		</div>
	</dialog>
</template>

<script>
export const PRO_UPGRADE_URL = 'https://eclipse-technology.eu/duplicatefinder-pro/?src=nc_app'

function toPositiveInt(value) {
	const num = Number(value)
	return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0
}

function formatPreviewBytes(bytes) {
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

function formatPreviewCount(count) {
	return String(toPositiveInt(count)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export default {
	name: 'ProUpgradeModal',
	props: {
		open: {
			type: Boolean,
			default: false,
		},
		proUrl: {
			type: String,
			default: PRO_UPGRADE_URL,
		},
		initialDontShowAgain: {
			type: Boolean,
			default: false,
		},
		proPreview: {
			type: Object,
			default: null,
		},
	},
	data() {
		return {
			dontShowAgain: Boolean(this.initialDontShowAgain),
			lastFocusedElement: null,
		}
	},
	computed: {
		normalizedProPreview() {
			const raw = this.proPreview && typeof this.proPreview === 'object' ? this.proPreview : {}
			const rawPacks = raw.packs && typeof raw.packs === 'object' ? raw.packs : {}
			const readPack = key => {
				const item = rawPacks[key] && typeof rawPacks[key] === 'object' ? rawPacks[key] : {}
				return {
					files: toPositiveInt(item.files),
					bytes: toPositiveInt(item.bytes),
				}
			}
			const packs = {
				documents: readPack('documents'),
				photos: readPack('photos'),
				media: readPack('media'),
				archives: readPack('archives'),
			}
			const sumFiles = packs.documents.files + packs.photos.files + packs.media.files + packs.archives.files
			const sumBytes = packs.documents.bytes + packs.photos.bytes + packs.media.bytes + packs.archives.bytes
			const explicitFiles = toPositiveInt(raw.totalFiles)
			const explicitBytes = toPositiveInt(raw.totalBytes)
			return {
				totalFiles: explicitFiles > 0 ? explicitFiles : sumFiles,
				totalBytes: explicitBytes > 0 ? explicitBytes : sumBytes,
				packs,
			}
		},
		hasProPreview() {
			return this.normalizedProPreview.totalFiles > 0 && this.normalizedProPreview.totalBytes > 0
		},
		formattedTotalFiles() {
			return formatPreviewCount(this.normalizedProPreview.totalFiles)
		},
		formattedTotalBytes() {
			return formatPreviewBytes(this.normalizedProPreview.totalBytes)
		},
		activePackChips() {
			const packs = this.normalizedProPreview.packs
			const entries = [
				{
					id: 'documents',
					data: packs.documents,
					buildLabel: (count, size) => this.t('duplicatefinder', 'Documents & PDF ({count}, {size})', { count, size }),
				},
				{
					id: 'photos',
					data: packs.photos,
					buildLabel: (count, size) => this.t('duplicatefinder', 'HEIC, RAW & bursts ({count}, {size})', { count, size }),
				},
				{
					id: 'media',
					data: packs.media,
					buildLabel: (count, size) => this.t('duplicatefinder', 'Video & Audio ({count}, {size})', { count, size }),
				},
				{
					id: 'archives',
					data: packs.archives,
					buildLabel: (count, size) => this.t('duplicatefinder', 'Archives ({count}, {size})', { count, size }),
				},
			]
			return entries
				.filter(entry => entry.data.files > 0 && entry.data.bytes > 0)
				.map(entry => ({
					id: entry.id,
					label: entry.buildLabel(formatPreviewCount(entry.data.files), formatPreviewBytes(entry.data.bytes)),
				}))
		},
		features() {
			return [
				{
					id: 'governance',
					title: this.t('duplicatefinder', 'Multi-user governance and GDPR privacy mode'),
					description: this.t('duplicatefinder', 'Audit duplicates across all Nextcloud users with anonymized reporting via --privacy-mode.'),
				},
				{
					id: 'storage-trend',
					title: this.t('duplicatefinder', 'Storage Trend and quota forecast'),
					description: this.t('duplicatefinder', 'Track duplicate growth over time and anticipate storage saturation before quotas fill up.'),
				},
				{
					id: 'perceptual-dhash',
					title: this.t('duplicatefinder', 'Perceptual photo clustering (dHash)'),
					description: this.t('duplicatefinder', 'Find visually identical or recompressed photos and keep the best version with smart_master.'),
				},
				{
					id: 'cleanup-policies',
					title: this.t('duplicatefinder', 'Automated dry-run cleanup policies'),
					description: this.t('duplicatefinder', 'Run scheduled rule-based cleanup plans with full dry-run verification prior to removal.'),
				},
				{
					id: 'audit-alerts',
					title: this.t('duplicatefinder', 'SHA-256 chained audit log and alerts'),
					description: this.t('duplicatefinder', 'Keep a tamper-evident cleanup audit log with Slack and Matrix notifications.'),
				},
			]
		},
	},
	watch: {
		initialDontShowAgain(value) {
			this.dontShowAgain = Boolean(value)
		},
		open(isOpen) {
			if (isOpen) {
				this.dontShowAgain = Boolean(this.initialDontShowAgain)
				this.openNativeDialog()
			} else {
				this.closeNativeDialog()
			}
		},
	},
	mounted() {
		if (this.open) {
			this.openNativeDialog()
		}
	},
	beforeDestroy() {
		this.closeNativeDialog()
	},
	methods: {
		openNativeDialog() {
			this.lastFocusedElement = typeof document !== 'undefined' ? document.activeElement : null
			this.$nextTick(() => {
				const dialog = this.$refs.proDialog
				if (!dialog) {
					return
				}
				if (typeof dialog.showModal === 'function') {
					if (!dialog.open) {
						dialog.showModal()
					}
				} else {
					dialog.setAttribute('open', '')
				}
				const closeBtn = dialog.querySelector('.pro-upgrade-dialog__close')
				if (closeBtn && typeof closeBtn.focus === 'function') {
					closeBtn.focus()
				}
			})
		},
		closeNativeDialog() {
			const dialog = this.$refs.proDialog
			if (dialog) {
				if (typeof dialog.close === 'function') {
					if (dialog.open) {
						dialog.close()
					}
				} else {
					dialog.removeAttribute('open')
				}
			}
			const previous = this.lastFocusedElement
			this.lastFocusedElement = null
			if (previous && typeof previous.focus === 'function' && previous.isConnected) {
				previous.focus()
			}
		},
		handleClose() {
			this.closeNativeDialog()
			this.$emit('close', { dontShowAgain: Boolean(this.dontShowAgain) })
		},
		handleNativeClose() {
			if (this.open) {
				this.$emit('close', { dontShowAgain: Boolean(this.dontShowAgain) })
			}
		},
		handleBackdropClick(event) {
			if (event && event.target === this.$refs.proDialog) {
				this.handleClose()
			}
		},
		handleOpenLink() {
			this.$emit('open-pro-link', { dontShowAgain: Boolean(this.dontShowAgain) })
		},
	},
}
</script>

<style scoped>
.pro-upgrade-dialog {
	padding: 0;
	border: none;
	background: transparent;
	max-inline-size: min(680px, calc(100vw - 24px));
	inline-size: 100%;
	max-block-size: calc(100vh - 32px);
	margin: auto;
	color: var(--color-main-text);
	font-family: var(--df-font-family, var(--font-face, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif));
	overflow: visible;
}

.pro-upgrade-dialog:not([open]) {
	display: none;
}

.pro-upgrade-dialog::backdrop {
	background-color: rgba(0, 0, 0, 0.56);
}

.pro-upgrade-dialog__surface {
	display: flex;
	flex-direction: column;
	max-block-size: calc(100vh - 32px);
	background-color: var(--color-main-background, #ffffff);
	color: var(--color-main-text, #222222);
	border: 1px solid var(--color-border-dark, var(--color-border, #d4d4d4));
	border-radius: var(--border-radius-large, 12px);
	box-shadow: 0 18px 44px rgba(0, 0, 0, 0.32);
	overflow: hidden;
	box-sizing: border-box;
}

.pro-upgrade-dialog__header {
	display: flex;
	align-items: flex-start;
	justify-content: space-between;
	gap: 12px;
	padding-block: 18px 14px;
	padding-inline: 22px;
	border-block-end: 1px solid var(--color-border, #e5e5e5);
}

.pro-upgrade-dialog__heading {
	display: flex;
	flex-direction: column;
	gap: 6px;
	min-inline-size: 0;
}

.pro-upgrade-dialog__title-row {
	display: flex;
	align-items: center;
	gap: 10px;
}

.pro-upgrade-dialog__icon {
	flex-shrink: 0;
	color: var(--color-primary-element, #00679e);
}

.pro-upgrade-dialog__title {
	margin: 0;
	font-size: 1.125rem;
	font-weight: 700;
	line-height: 1.3;
	color: var(--color-main-text);
}

.pro-upgrade-dialog__subtitle {
	margin: 0;
	font-size: var(--df-font-size-base, 0.875rem);
	line-height: 1.45;
	color: var(--color-text-maxcontrast, #595959);
}

.pro-upgrade-dialog__close {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	inline-size: 44px;
	block-size: 44px;
	min-inline-size: 44px;
	min-block-size: 44px;
	margin: -8px -8px 0 0 !important;
	padding: 0 !important;
	border: 1px solid transparent !important;
	border-radius: var(--border-radius-large, 8px);
	background-color: transparent !important;
	background-image: none !important;
	box-shadow: none !important;
	color: var(--color-main-text) !important;
	cursor: pointer;
	transition: background-color 0.15s ease, border-color 0.15s ease;
}

.pro-upgrade-dialog__close:hover {
	background-color: var(--color-background-hover) !important;
	border-color: var(--color-border-dark, var(--color-border)) !important;
}

.pro-upgrade-dialog__close:focus:not(:focus-visible) {
	outline: none !important;
	border-color: transparent !important;
	box-shadow: none !important;
}

.pro-upgrade-dialog__close:focus-visible {
	outline: 2px solid var(--color-primary-element, #0082c9) !important;
	outline-offset: 2px;
}

.pro-upgrade-dialog__body {
	display: flex;
	flex-direction: column;
	gap: 16px;
	padding-block: 16px;
	padding-inline: 22px;
	overflow-y: auto;
}

.pro-upgrade-dialog__facts {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 8px;
}

.pro-upgrade-dialog__fact {
	display: flex;
	flex-direction: column;
	gap: 2px;
	padding-block: 10px;
	padding-inline: 12px;
	border: 1px solid var(--color-border-dark, var(--color-border));
	border-radius: var(--border-radius-large, 8px);
	background-color: var(--color-background-hover);
	box-sizing: border-box;
}

.pro-upgrade-dialog__fact-value {
	font-size: var(--df-font-size-base, 0.875rem);
	font-weight: 700;
	line-height: 1.25;
	color: var(--color-main-text);
	font-variant-numeric: tabular-nums;
}

.pro-upgrade-dialog__fact-label {
	font-size: var(--df-font-size-xs, 0.75rem);
	line-height: 1.3;
	color: var(--color-text-maxcontrast, #595959);
}

.pro-upgrade-dialog__preview {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding-block: 12px;
	padding-inline: 14px;
	border: 1px solid var(--color-border-dark, var(--color-border));
	border-radius: var(--border-radius-large, 8px);
	background-color: var(--color-background-hover);
	box-sizing: border-box;
}

.pro-upgrade-dialog__preview-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 8px;
}

.pro-upgrade-dialog__preview-title {
	font-size: var(--df-font-size-base, 0.875rem);
	font-weight: 700;
	line-height: 1.3;
	color: var(--color-main-text);
}

.pro-upgrade-dialog__preview-badge {
	display: inline-flex;
	align-items: center;
	padding-block: 2px;
	padding-inline: 8px;
	border: 1px solid var(--color-border-dark, var(--color-border));
	border-radius: 999px;
	background-color: var(--color-main-background);
	font-size: var(--df-font-size-xs, 0.75rem);
	font-weight: 600;
	line-height: 1.3;
	color: var(--color-text-maxcontrast, #595959);
}

.pro-upgrade-dialog__preview-summary {
	margin: 0;
	font-size: var(--df-font-size-sm, 0.8125rem);
	line-height: 1.45;
	color: var(--color-main-text);
	font-variant-numeric: tabular-nums;
}

.pro-upgrade-dialog__preview-packs {
	display: flex;
	flex-wrap: wrap;
	gap: 6px;
}

.pro-upgrade-dialog__preview-pack {
	display: inline-flex;
	align-items: center;
	padding-block: 3px;
	padding-inline: 8px;
	border: 1px solid var(--color-border-dark, var(--color-border));
	border-radius: var(--border-radius-large, 6px);
	background-color: var(--color-main-background);
	font-size: var(--df-font-size-xs, 0.75rem);
	font-weight: 500;
	line-height: 1.3;
	color: var(--color-main-text);
	font-variant-numeric: tabular-nums;
}

.pro-upgrade-dialog__features {
	list-style: none;
	margin: 0;
	padding: 0;
	display: flex;
	flex-direction: column;
	border: 1px solid var(--color-border-dark, var(--color-border));
	border-radius: var(--border-radius-large, 8px);
	overflow: hidden;
}

.pro-upgrade-dialog__feature {
	display: flex;
	align-items: flex-start;
	gap: 10px;
	padding-block: 10px;
	padding-inline: 14px;
	background-color: var(--color-main-background);
}

.pro-upgrade-dialog__feature + .pro-upgrade-dialog__feature {
	border-block-start: 1px solid var(--color-border);
}

.pro-upgrade-dialog__feature-check {
	flex-shrink: 0;
	margin-block-start: 2px;
	color: var(--color-primary-element, #00679e);
}

.pro-upgrade-dialog__feature-copy {
	display: flex;
	flex-direction: column;
	gap: 2px;
	min-inline-size: 0;
}

.pro-upgrade-dialog__feature-title {
	font-size: var(--df-font-size-base, 0.875rem);
	font-weight: 600;
	line-height: 1.3;
	color: var(--color-main-text);
}

.pro-upgrade-dialog__feature-desc {
	font-size: var(--df-font-size-sm, 0.8125rem);
	line-height: 1.4;
	color: var(--color-text-maxcontrast, #595959);
}

.pro-upgrade-dialog__footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	flex-wrap: wrap;
	gap: 12px;
	padding-block: 14px 16px;
	padding-inline: 22px;
	border-block-start: 1px solid var(--color-border);
	background-color: var(--color-background-hover);
}

.pro-upgrade-dialog__dismiss-label {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	min-block-size: 44px;
	font-size: var(--df-font-size-sm, 0.8125rem);
	font-weight: 500;
	color: var(--color-main-text);
	cursor: pointer;
	user-select: none;
}

.pro-upgrade-dialog__checkbox {
	appearance: none !important;
	-webkit-appearance: none !important;
	display: inline-flex !important;
	align-items: center !important;
	justify-content: center !important;
	flex-shrink: 0;
	width: 18px !important;
	height: 18px !important;
	min-width: 18px !important;
	min-height: 18px !important;
	max-width: 18px !important;
	max-height: 18px !important;
	margin: 0 !important;
	padding: 0 !important;
	border: 1.5px solid var(--color-border-maxcontrast, var(--color-border-dark, #767676)) !important;
	border-radius: 4px !important;
	background-color: var(--color-main-background) !important;
	box-shadow: none !important;
	outline: none !important;
	cursor: pointer !important;
	transition: background-color 0.15s ease, border-color 0.15s ease;
}

.pro-upgrade-dialog__checkbox:checked {
	border-color: var(--color-primary-element, #00679e) !important;
	background-color: var(--color-primary-element, #00679e) !important;
	background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23ffffff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='3.5 8.5 6.5 11.5 12.5 4.5'/%3E%3C/svg%3E") !important;
	background-repeat: no-repeat !important;
	background-position: center !important;
	background-size: 12px 12px !important;
}

.pro-upgrade-dialog__checkbox:focus-visible {
	outline: 2px solid var(--color-primary-element, #0082c9) !important;
	outline-offset: 2px;
}

.pro-upgrade-dialog__actions {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	flex-wrap: wrap;
	gap: 8px;
	margin-inline-start: auto;
}

.pro-upgrade-dialog__secondary-btn,
.pro-upgrade-dialog__primary-btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	min-block-size: 44px;
	padding-block: 8px !important;
	padding-inline: 14px !important;
	margin: 0 !important;
	border-radius: var(--border-radius-large, 8px);
	font-size: var(--df-font-size-base, 0.875rem);
	font-weight: 600;
	line-height: 1.2;
	white-space: nowrap;
	text-decoration: none;
	cursor: pointer;
	box-sizing: border-box;
	transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.1s ease;
}

.pro-upgrade-dialog__secondary-btn {
	border: 1px solid var(--color-border-dark, var(--color-border)) !important;
	background-color: var(--color-main-background) !important;
	background-image: none !important;
	color: var(--color-main-text) !important;
}

.pro-upgrade-dialog__secondary-btn:hover {
	background-color: var(--color-background-dark) !important;
}

.pro-upgrade-dialog__primary-btn {
	border: 1px solid var(--color-primary-element, #00679e) !important;
	background-color: var(--color-primary-element, #00679e) !important;
	color: var(--color-primary-element-text, #ffffff) !important;
}

.pro-upgrade-dialog__primary-btn:hover {
	background-color: var(--color-primary-element-hover, #005a8b) !important;
	border-color: var(--color-primary-element-hover, #005a8b) !important;
	color: var(--color-primary-element-text, #ffffff) !important;
	text-decoration: none;
}

.pro-upgrade-dialog__primary-btn:active,
.pro-upgrade-dialog__secondary-btn:active {
	transform: translateY(1px);
}

.pro-upgrade-dialog__secondary-btn:focus-visible,
.pro-upgrade-dialog__primary-btn:focus-visible {
	outline: 2px solid var(--color-primary-element, #0082c9);
	outline-offset: 2px;
}

@media (max-width: 600px) {
	.pro-upgrade-dialog__header,
	.pro-upgrade-dialog__body,
	.pro-upgrade-dialog__footer {
		padding-inline: 16px;
	}

	.pro-upgrade-dialog__facts {
		grid-template-columns: minmax(0, 1fr);
	}

	.pro-upgrade-dialog__footer {
		flex-direction: column;
		align-items: stretch;
	}

	.pro-upgrade-dialog__actions {
		margin-inline-start: 0;
		flex-direction: column-reverse;
		align-items: stretch;
	}

	.pro-upgrade-dialog__secondary-btn,
	.pro-upgrade-dialog__primary-btn {
		inline-size: 100%;
	}
}
</style>
