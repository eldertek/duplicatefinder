<template>
	<dialog
		ref="proDialog"
		class="pro-upgrade-dialog"
		:class="{ 'pilot-dialog': pilot }"
		:aria-modal="open ? 'true' : null"
		:aria-hidden="open ? null : 'true'"
		aria-labelledby="pro-upgrade-dialog-title"
		aria-describedby="pro-upgrade-dialog-subtitle"
		@cancel.prevent="handleClose"
		@close="handleNativeClose"
		@click="handleBackdropClick">
		<div v-if="pilot" class="pilot">
			<header class="pilot-head">
				<button type="button" class="pro-upgrade-dialog__close" :aria-label="pilot.close" @click="handleClose">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
						<path d="M6 6l12 12M6 18 18 6" />
					</svg>
				</button>
				<img v-if="pilot.illustration" :src="pilot.illustration" alt="">
				<div class="pilot-label">Duplicate Finder Pro <span>{{ pilot.free }}</span></div>
				<h2 id="pro-upgrade-dialog-title">{{ pilot.title }}</h2>
			</header>
			<div class="pilot-body">
				<dl id="pro-upgrade-dialog-subtitle" class="df-compare">
					<div v-for="row in pilot.rows" :key="row[0]">
						<dt>{{ row[0] }}</dt>
						<dd>{{ row[1] }}</dd>
					</div>
				</dl>
				<p class="pilot-feedback">{{ pilot.feedback }}</p>
				<div class="pilot-actions">
					<a class="pilot-apply" :href="pilot.whatsAppUrl" target="_blank" rel="noopener noreferrer" @click="handleOpenLink">
						<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
							<path d="M4.2 17.4A9.8 9.8 0 1 1 8 21l-5.8 1.2z M8 7c-2 2 3 10 8 10 1.3 0 2-1.6 2-2l-3.1-1.5-1.3 1.2a10 10 0 0 1-4-4L11 9.3 9.6 6.5 8 7z" />
						</svg>
						{{ pilot.cta }}
					</a>
					<a :href="pilot.proUrl" target="_blank" rel="noopener noreferrer" @click="handleOpenLink">
						{{ pilot.more }} <span aria-hidden="true">&#8599;&#65038;</span>
					</a>
				</div>
			</div>
			<footer class="pilot-foot">
				<label>
					<input v-model="dontShowAgain" type="checkbox">
					{{ pilot.hide }}
				</label>
				<button type="button" @click="handleClose">{{ pilot.stay }}</button>
			</footer>
		</div>
		<div v-else class="pro-upgrade-dialog__surface">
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
						<span class="pro-upgrade-dialog__fact-value">{{ comparison.price || t('duplicatefinder', '19 EUR one-time') }}</span>
						<span class="pro-upgrade-dialog__fact-label">{{ comparison.once || t('duplicatefinder', 'No subscription') }}</span>
					</div>
					<div class="pro-upgrade-dialog__fact" role="listitem">
						<span class="pro-upgrade-dialog__fact-value">{{ comparison.login }}</span>
						<span class="pro-upgrade-dialog__fact-label">{{ comparison.online }}</span>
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

				<dl v-if="comparison.rows.length" class="df-compare">
					<div v-for="row in comparison.rows" :key="row[0]">
						<dt>{{ row[0] }}</dt><dd>{{ row[1] }}</dd>
					</div>
				</dl>
				<ul v-else class="pro-upgrade-dialog__features">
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
						:href="comparison.proUrl || proUrl"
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
		comparison: { type: Object, default: () => ({ login: 'Email sign-in', online: 'Online validation', rows: [] }) },
		pilot: {
			type: Object,
			default: null,
		},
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

<style scoped>
dialog.pilot-dialog {
	--ink: var(--color-main-text, #152b40);
	--muted: var(--color-text-maxcontrast, #425668);
	--paper: var(--color-main-background, #fff);
	--accent: var(--color-primary-element, #006ba6);
	--link: var(--color-primary-element-text-dark, #00679e);
	--tint: var(--color-primary-element-light, #edf7ff);
	max-inline-size: min(654px, calc(100vw - 20px));
	max-block-size: calc(100dvh - 20px);
	overflow: auto;
	overscroll-behavior: contain;
	border-radius: 20px;
	box-shadow: 0 26px 90px #001c3d47;
	background: var(--paper);
}
dialog.pilot-dialog::backdrop { background: #09223e70; backdrop-filter: blur(2px); }
.pilot { color: var(--ink); font-size: 15.5px; line-height: 1.44; }
.pilot-head { position: relative; padding: 27px 30px 25px; background: linear-gradient(112deg, var(--tint), color-mix(in srgb, var(--tint), var(--accent) 8%)); }
.pilot-head .pro-upgrade-dialog__close { position: absolute; top: 8px; inset-inline-end: 8px; z-index: 1; }
.pilot-head img { position: absolute; inset-inline-end: 26px; width: 25%; top: 50%; transform: translateY(-46%); }
.pilot-label { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; text-transform: uppercase; letter-spacing: .085em; font-weight: 750; font-size: 12px; color: var(--link); }
.pilot-label span, .pilot li svg { border-radius: 22px; background: #e0f7ed; color: #00694a; }
.pilot-label span { padding: 3px 10px; text-transform: none; letter-spacing: 0; }
.pilot h2 { font-size: 27px; font-weight: 800; letter-spacing: -.032em; line-height: 1.13; text-wrap: balance; margin: 11px 0 0; max-width: 70%; }
.pilot-body { padding: 22px 30px 18px; }
.pilot p { margin: 0; color: var(--muted); text-wrap: pretty; }
.pilot p:first-child { font-size: 16px; font-weight: 650; color: var(--ink); margin-bottom: 6px; }
.pilot h3 { font-size: 16px; font-weight: 750; margin: 18px 0 9px; }
.pilot ul { display: grid; gap: 7px; padding: 0; margin: 0 0 14px; list-style: none; }
.pilot li { display: flex; align-items: flex-start; gap: 9px; }
.pilot svg { flex: none; }
.pilot-feedback { font-size: 14.5px; }
.pilot-actions, .pilot-foot { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.pilot-actions { margin-top: 21px; }
.pilot-actions a, .pilot-foot button, .pilot-foot label { display: inline-flex; gap: 8px; align-items: center; justify-content: center; min-height: 40px; margin: 0; cursor: pointer; }
.pilot-actions a { box-sizing: border-box; border-radius: 22px; color: var(--link); font-size: 14px; font-weight: 650; padding: 8px 15px; }
.pilot-actions .pilot-apply { color: var(--color-primary-element-text, white); background: var(--accent); min-height: 44px; padding: 11px 20px; font-size: 15px; font-weight: 700; }
.pilot-actions a:hover { text-decoration: underline; }
.pilot-foot { justify-content: space-between; padding: 12px 30px; border-top: 1px solid var(--color-border, #dbe5ed); background: var(--color-background-hover, #f4f7fa); color: var(--muted); font-size: 13.5px; }
.pilot-foot input { margin: 0; width: 17px; height: 17px; accent-color: var(--accent); }
.pilot-foot button { color: var(--ink); background: var(--paper); border: 1px solid var(--color-border, #dbe5ed); border-radius: 22px; padding: 8px 15px; font-size: inherit; }
@media (max-height: 740px) and (min-width: 661px) {
	.pilot-head { padding-block: 17px; }
	.pilot h2 { font-size: 24px; }
	.pilot-body { padding-block: 15px; font-size: 14.5px; }
	.pilot-actions { margin-top: 12px; }
	.pilot-foot { padding-block: 7px; }
}
@media (max-width: 660px) {
	.pilot-head { padding: 14px 18px; }
	.pilot-head img { display: none; }
	.pilot-label { font-size: 10px; gap: 6px; padding-inline-end: 24px; }
	.pilot h2 { font-size: 22px; margin-top: 8px; max-width: none; }
	.pilot-body { padding: 13px 18px 8px; font-size: 14.5px; line-height: 1.37; }
	.pilot p:first-child, .pilot h3 { font-size: 15px; }
	.pilot h3 { margin: 10px 0 7px; }
	.pilot ul { gap: 5px; margin-bottom: 10px; }
	.pilot-feedback { font-size: 14px; }
	.pilot-actions, .pilot-foot { flex-direction: column; gap: 0; }
	.pilot-actions { margin-top: 12px; }
	.pilot-actions a, .pilot-foot button { font-size: 14px; width: 100%; padding-inline: 8px; white-space: normal; }
	.pilot-foot { padding: 4px 18px 10px; font-size: 13px; }
}
.df-compare { margin: 0 0 16px; }
.df-compare > div { display:grid; grid-template-columns: 134px 1fr; gap:16px; padding: 14px 0; align-items: baseline; }
.df-compare > div + div { border-top: 1px solid var(--color-border, #dbe5ed); }
.df-compare > div:first-child { padding-top:0; }
.df-compare dt { font-weight: 700; color: var(--color-main-text); }
.df-compare > div:last-child dt { color: var(--color-primary-element-text-dark, #006ba6); }
.df-compare dd { margin:0; line-height:1.4; font-weight:400; }
.pilot .pilot-feedback { border-inline-start: 2px solid var(--accent); padding-inline-start:12px; }
.pilot .pilot-head h2 { max-width:76%; }
.pilot .pilot-label span { color:var(--ink); background:var(--paper); }
@media(max-width:600px){
 .df-compare { margin:0 0 6px; }
 .df-compare > div { grid-template-columns:1fr; gap:3px; padding:10px 0; }
 .pilot .pilot-head h2 { max-width:none; }
 .pilot .pilot-actions a, .pilot .pilot-foot button { min-height:44px; }
}
dialog.pro-upgrade-dialog .df-compare :is(dt,dd) {
 display:block; float:none; width:auto; min-width:0; max-width:none; padding:0; margin:0;
 white-space: normal; text-align:start; line-height:1.38; overflow-wrap:break-word;
}
dialog.pro-upgrade-dialog .df-compare dt { color:var(--color-main-text); }
.pilot .pilot-label, .pilot .pilot-actions a:not(.pilot-apply) { color:var(--ink); }
.pilot .pilot-actions a:not(.pilot-apply) { text-decoration: underline; text-underline-offset:3px; }
.pilot .pilot-label span { color:var(--color-primary-element-text); background:var(--accent); }
.pilot h2 { font-weight:700; }
.pilot .pilot-feedback { color:var(--ink); }
@media(max-width:600px){
 dialog.pro-upgrade-dialog .df-compare > div { gap:3px; padding-block:8px; }
 .pilot .pilot-foot { padding:2px 14px 10px; }
 .pilot .pilot-label { letter-spacing:.03em; }
 .pilot .pilot-body { padding-top:6px; }
}
</style>
