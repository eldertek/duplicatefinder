const { describe, test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const { Vue, loadComponent, loadModule, settle, window, document } = require('./helpers.cjs')

function slotBox(tag) {
	return {
		render(h) {
			return h(tag, [
				this.$scopedSlots.list ? this.$scopedSlots.list() : null,
				this.$slots.default,
			])
		},
	}
}

function createUtils() {
	return loadModule('src/tools/utils.js', {
		'./notifications': { showErrorNotification: () => {} },
	})
}

function createNavigationComponent(overrides = {}) {
	const utils = createUtils()
	const icon = slotBox('span')
	const stub = name => ({
		name,
		props: ['duplicate', 'isActive'],
		render(h) {
			return h('div', { class: `stub-${name}` })
		},
	})
	return loadComponent('src/components/DuplicateNavigation.vue', {
		'@nextcloud/vue': {
			NcAppNavigation: slotBox('nav'),
			NcAppNavigationItem: {
				props: ['name', 'allowCollapse', 'open', 'active'],
				render(h) {
					return h('div', { class: 'nc-nav-item' }, [this.$slots.default])
				},
			},
		},
		'./DuplicateListItem.vue': { __esModule: true, default: stub('list-item') },
		'./SearchBar.vue': { __esModule: true, default: stub('search-bar') },
		'vue-material-design-icons/CloseCircle': icon,
		'vue-material-design-icons/CheckCircle': icon,
		'vue-material-design-icons/Cog': icon,
		'vue-material-design-icons/HelpCircle': icon,
		'vue-material-design-icons/School': icon,
		'vue-material-design-icons/PlayCircle': icon,
		'vue-material-design-icons/FrequentlyAskedQuestions': icon,
		'vue-material-design-icons/FolderMultiple': icon,
		'vue-material-design-icons/FolderCog': icon,
		'vue-material-design-icons/Folder': icon,
		'@/tools/api': { fetchDuplicates: async () => ({ entities: [], pagination: { currentPage: 1, totalPages: 1 } }) },
		'@/tools/utils': utils,
		'@/tools/duplicateFilters': loadModule('src/tools/duplicateFilters.js'),
		'@/tools/duplicatePreferences': loadModule('src/tools/duplicatePreferences.js'),
		'@/tools/duplicateSelectionAndExport': loadModule('src/tools/duplicateSelectionAndExport.js'),
		'@/tools/duplicateSortHelper': loadModule('src/tools/duplicateSortHelper.js'),
		'@/tools/duplicateStats': loadModule('src/tools/duplicateStats.js'),
		...overrides,
	})
}

function createDetailsComponent({ copyCalls = [], downloadCalls = [], successCalls = [] } = {}) {
	const utils = createUtils()
	const selectionMod = loadModule('src/tools/duplicateSelectionAndExport.js')
	const stubFileDisplay = {
		name: 'DuplicateFileDisplay',
		props: ['file', 'index', 'duplicateAcknowledged', 'hasOtherFolders', 'metadataBadges'],
		render(h) {
			return h('div', { class: 'stub-file-display' }, this.file ? this.file.path : '')
		},
	}
	return loadComponent('src/components/DuplicateDetails.vue', {
		'@/tools/api': {
			acknowledgeDuplicate: async () => {},
			unacknowledgeDuplicate: async () => {},
			deleteFiles: async () => ({ success: [], deletedNodeIds: [] }),
			findDuplicates: async () => {},
		},
		'@/tools/clipboardHelper': {
			copyTextSafely: async text => {
				copyCalls.push(text)
				return true
			},
		},
		'@/tools/utils': utils,
		'@/tools/duplicateSelectionAndExport': {
			...selectionMod,
			downloadGroupMarkdown: (dup, filename) => {
				const md = selectionMod.buildGroupMarkdownSummary(dup)
				downloadCalls.push({ filename, content: md })
				return Boolean(md)
			},
		},
		'@/tools/duplicateMetadataBadges': loadModule('src/tools/duplicateMetadataBadges.js'),
		'@/tools/deleteSafetyGuard': loadModule('src/tools/deleteSafetyGuard.js'),
		'@/tools/duplicateGroupSummary': loadModule('src/tools/duplicateGroupSummary.js'),
		'@/tools/duplicateHashHelper': loadModule('src/tools/duplicateHashHelper.js'),
		'@nextcloud/dialogs': {
			showSuccess: msg => successCalls.push(msg),
			showError: () => {},
		},
		'./DuplicateFileDisplay.vue': { __esModule: true, default: stubFileDisplay },
	})
}

function createAppHarness({ unacknowledged = [], acknowledged = [] } = {}) {
	const utils = createUtils()
	const icon = slotBox('span')
	const stub = name => ({
		name,
		props: ['duplicate', 'projectId', 'show', 'isScanning'],
		render(h) {
			return h('div', { class: `stub-${name}` })
		},
	})
	const DuplicateNavigation = createNavigationComponent()
	const ProUpgradeModal = loadComponent('src/components/ProUpgradeModal.vue')

	return loadComponent('src/App.vue', {
		'@nextcloud/vue': {
			NcAppContent: slotBox('main'),
			NcContent: slotBox('div'),
			NcLoadingIcon: slotBox('span'),
			NcAppSettingsDialog: slotBox('section'),
			NcAppSettingsSection: slotBox('div'),
			NcButton: slotBox('button'),
			NcModal: slotBox('div'),
		},
		'./components/DuplicateNavigation.vue': { __esModule: true, default: DuplicateNavigation },
		'./components/DuplicateDetails.vue': { __esModule: true, default: stub('duplicate-details') },
		'./components/OriginFoldersSettings.vue': { __esModule: true, default: stub('origin') },
		'./components/ExcludedFoldersSettings.vue': { __esModule: true, default: stub('excluded') },
		'./components/BulkDeletionSettings.vue': { __esModule: true, default: stub('bulk') },
		'./components/ProjectsSettings.vue': { __esModule: true, default: stub('projects') },
		'./components/ProjectDuplicates.vue': { __esModule: true, default: stub('project-dups') },
		'./components/help/OnboardingGuide.vue': { __esModule: true, default: stub('guide') },
		'./components/help/UsageExamples.vue': { __esModule: true, default: stub('examples') },
		'./components/help/FAQ.vue': { __esModule: true, default: stub('faq') },
		'./components/ProUpgradeModal.vue': { __esModule: true, default: ProUpgradeModal },
		'./components/FilterSettings.vue': { __esModule: true, default: stub('filters') },
		'@/tools/api': {
			fetchDuplicates: async type => ({
				entities: type === 'acknowledged' ? acknowledged : unacknowledged,
				pagination: {
					currentPage: 1,
					totalPages: 1,
					totalItems: type === 'acknowledged' ? acknowledged.length : unacknowledged.length,
					hasMore: false,
				},
			}),
			fetchProjects: async () => [],
		},
		'@/tools/utils': utils,
		'@/tools/duplicatePreferences': loadModule('src/tools/duplicatePreferences.js'),
		'@/tools/keyboardShortcuts': loadModule('src/tools/keyboardShortcuts.js'),
		'vue-material-design-icons/Folder': icon,
		'vue-material-design-icons/FolderRemove': icon,
		'vue-material-design-icons/FolderMultiple': icon,
		'vue-material-design-icons/Delete': icon,
		'vue-material-design-icons/FilterOutline': icon,
	})
}

function sampleDuplicates() {
	return [
		{
			id: 1,
			hash: 'aabbccdd11223344',
			acknowledged: false,
			files: [
				{
					id: 11,
					path: '/alice/files/Origin/report.pdf',
					size: 4 * 1024 * 1024,
					mtime: 1700000000,
					isInOriginFolder: true,
				},
				{
					id: 12,
					path: '/alice/files/Backups/2026/report.pdf',
					size: 4 * 1024 * 1024,
					mtime: 1710000000,
					isInOriginFolder: false,
				},
				{
					id: 13,
					path: '/alice/files/Backups/2026/report-copy.pdf',
					size: 4 * 1024 * 1024,
					mtime: 1720000000,
					isInOriginFolder: false,
				},
			],
		},
		{
			id: 2,
			hash: 'eeff001122334455',
			acknowledged: false,
			files: [
				{
					id: 21,
					path: '/alice/files/Photos/trip.jpg',
					size: 1 * 1024 * 1024,
					mtime: 1705000000,
					isInOriginFolder: false,
				},
				{
					id: 22,
					path: '/alice/files/Downloads/trip.jpg',
					size: 1 * 1024 * 1024,
					mtime: 1715000000,
					isInOriginFolder: false,
				},
			],
		},
	]
}

describe('Duplicate Finder Pro modal and Swiss-army knife features', () => {
	let initialStateEl = null

	beforeEach(() => {
		window.localStorage.clear()
		delete window.OC.currentUser
		delete window._oc_apps
		const existing = document.getElementById('initial-state-duplicatefinder-pro_companion_installed')
		if (existing) {
			existing.remove()
		}
		initialStateEl = null
	})

	afterEach(() => {
		if (initialStateEl && initialStateEl.parentNode) {
			initialStateEl.remove()
		}
		delete window._oc_apps
	})

	test('Pro modal preferences persist per user, recover from corrupted JSON, and detect companion app', () => {
		const prefsMod = loadModule('src/tools/duplicatePreferences.js')

		assert.deepEqual(prefsMod.loadProModalPreferences(window.localStorage), {
			dismissed: false,
			autoShown: false,
		})

		window.OC.currentUser = 'qa-user'
		assert.equal(
			prefsMod.getProModalPreferencesStorageKey(),
			'duplicatefinder:pro-modal-preferences:qa-user',
		)
		assert.equal(
			prefsMod.saveProModalPreferences(window.localStorage, { dismissed: true, autoShown: true, extra: 'ignored' }),
			true,
		)
		assert.deepEqual(prefsMod.loadProModalPreferences(window.localStorage), {
			dismissed: true,
			autoShown: true,
		})

		// Corrupted JSON recovers safely
		window.localStorage.setItem(prefsMod.getProModalPreferencesStorageKey(), '{broken')
		assert.deepEqual(prefsMod.loadProModalPreferences(window.localStorage), {
			dismissed: false,
			autoShown: false,
		})

		// Companion detection via base64 Nextcloud initial state
		initialStateEl = document.createElement('input')
		initialStateEl.id = 'initial-state-duplicatefinder-pro_companion_installed'
		initialStateEl.value = Buffer.from('true', 'utf8').toString('base64')
		document.body.appendChild(initialStateEl)
		assert.equal(prefsMod.isProCompanionInstalled(document, window), true)

		initialStateEl.value = Buffer.from('false', 'utf8').toString('base64')
		assert.equal(prefsMod.isProCompanionInstalled(document, window), false)
		initialStateEl.remove()

		// Companion detection via window._oc_apps fallback
		window._oc_apps = ['files', 'duplicatefinder_pro']
		assert.equal(prefsMod.isProCompanionInstalled(document, window), true)

		// Auto-open decision matrix
		assert.equal(prefsMod.shouldAutoOpenProModal({
			hasDuplicates: true,
			proCompanionInstalled: false,
			preferences: { dismissed: false, autoShown: false },
		}), true)
		assert.equal(prefsMod.shouldAutoOpenProModal({
			hasDuplicates: false,
			proCompanionInstalled: false,
			preferences: { dismissed: false, autoShown: false },
		}), false)
		assert.equal(prefsMod.shouldAutoOpenProModal({
			hasDuplicates: true,
			proCompanionInstalled: true,
			preferences: { dismissed: false, autoShown: false },
		}), false)
		assert.equal(prefsMod.shouldAutoOpenProModal({
			hasDuplicates: true,
			proCompanionInstalled: false,
			preferences: { dismissed: false, autoShown: true },
		}), false)
		assert.equal(prefsMod.shouldAutoOpenProModal({
			hasDuplicates: true,
			proCompanionInstalled: false,
			preferences: { dismissed: true, autoShown: false },
		}), false)
	})

	test('ProUpgradeModal renders verified Pro capabilities, external CTA, dismiss checkbox, and clean markup', async () => {
		const ProUpgradeModal = loadComponent('src/components/ProUpgradeModal.vue')
		const closedPayloads = []
		const linkPayloads = []

		const vm = new Vue({
			data: () => ({ open: true }),
			methods: {
				onClose(payload) {
					closedPayloads.push(payload)
					this.open = false
				},
				onLink(payload) {
					linkPayloads.push(payload)
				},
			},
			render(h) {
				return h(ProUpgradeModal, {
					props: { open: this.open },
					on: {
						close: this.onClose,
						'open-pro-link': this.onLink,
					},
				})
			},
		}).$mount()
		await settle()

		const text = vm.$el.textContent
		assert.ok(text.includes('Duplicate Finder Pro'))
		assert.ok(text.includes('19 EUR one-time'))
		assert.ok(!text.includes('100% offline license'))
		assert.ok(text.includes('Online validation'))
		assert.ok(text.includes('AGPL-3.0'))
		assert.ok(text.includes('--privacy-mode'))
		assert.ok(text.includes('Storage Trend'))
		assert.ok(text.includes('smart_master'))
		assert.ok(text.includes('dry-run'))
		assert.ok(text.includes('SHA-256'))

		const cta = vm.$el.querySelector('a.pro-upgrade-dialog__primary-btn')
		assert.ok(cta)
		assert.equal(cta.getAttribute('href'), 'https://eclipse-technology.eu/duplicatefinder-pro/?src=nc_app')
		assert.equal(cta.getAttribute('target'), '_blank')
		assert.equal(cta.getAttribute('rel'), 'noopener noreferrer')
		assert.equal(vm.$el.querySelector('.pro-upgrade-dialog__preview'), null, 'hidden when no preview data is passed')

		const checkbox = vm.$el.querySelector('.pro-upgrade-dialog__checkbox')
		assert.ok(checkbox)
		checkbox.checked = true
		checkbox.dispatchEvent(new window.Event('change'))
		await settle()

		cta.click()
		assert.deepEqual(linkPayloads, [{ dontShowAgain: true }])

		vm.$el.querySelector('.pro-upgrade-dialog__secondary-btn').click()
		await settle()
		assert.deepEqual(closedPayloads, [{ dontShowAgain: true }])

		// Source code quality checks: zero em/en-dash, zero v-html, zero thick border-left
		const modalSource = readFileSync(resolve(__dirname, '../../src/components/ProUpgradeModal.vue'), 'utf8')
		assert.equal(/[\u2013\u2014]/.test(modalSource), false)
		assert.equal(modalSource.includes('v-html'), false)
		assert.equal(/border-(?:left|inline-start)\s*:\s*[3-9]px/.test(modalSource), false)

		vm.$destroy()
	})

	test('Top Wasted Folders breakdown ranks folders, respects origin protection, and filters on click in Advanced mode', async () => {
		const statsMod = loadModule('src/tools/duplicateStats.js')
		const breakdown = statsMod.computeFolderBreakdown(sampleDuplicates(), 4)
		assert.ok(breakdown.length >= 2)
		assert.equal(breakdown[0].folder, '/Backups/2026')
		assert.equal(breakdown[0].reclaimableBytes, 8 * 1024 * 1024)
		assert.equal(breakdown.some(item => item.folder === '/Origin'), false, 'protected origin folder should not be blamed for reclaimable waste')

		const mdDownloads = []
		const selectionMod = loadModule('src/tools/duplicateSelectionAndExport.js')
		const DuplicateNavigation = createNavigationComponent({
			'@/tools/duplicateSelectionAndExport': {
				...selectionMod,
				downloadDuplicatesMarkdown: (list, filename) => {
					mdDownloads.push({ count: list.length, filename })
					return true
				},
			},
		})

		const vm = new Vue({
			...DuplicateNavigation,
			propsData: {
				acknowledgedDuplicates: [],
				unacknowledgedDuplicates: sampleDuplicates(),
				currentDuplicateId: 1,
				hasDuplicates: true,
			},
		}).$mount()
		await settle()

		// Hidden in Normal mode to keep clean sidebar
		assert.equal(vm.$el.querySelector('.folder-insights-bar'), null)
		assert.equal(vm.$el.querySelector('.export-md-button'), null)

		// Switch to Advanced mode
		vm.setUiLevel('advanced')
		await settle()

		const folderBar = vm.$el.querySelector('.folder-insights-bar')
		assert.ok(folderBar, 'Top wasted folders bar appears in Advanced mode')
		const chips = vm.$el.querySelectorAll('.folder-insight-chip')
		assert.ok(chips.length >= 2)
		assert.equal(chips[0].getAttribute('data-folder'), '/Backups/2026')

		// 1-click folder filter toggle on and off
		chips[0].click()
		await settle()
		assert.equal(vm.folderQuery, '/Backups/2026')
		assert.equal(vm.filteredUnacknowledgedDuplicates.length, 1)

		chips[0].click()
		await settle()
		assert.equal(vm.folderQuery, '')
		assert.equal(vm.filteredUnacknowledgedDuplicates.length, 2)

		// Export Markdown button
		const exportMdBtn = vm.$el.querySelector('.export-md-button')
		assert.ok(exportMdBtn)
		exportMdBtn.click()
		assert.deepEqual(mdDownloads, [{ count: 2, filename: 'duplicates-audit.md' }])

		vm.$destroy()
	})

	test('Quick Copy Comparison panel and Markdown audit summary copy/export work cleanly in DuplicateDetails', async () => {
		const selectionMod = loadModule('src/tools/duplicateSelectionAndExport.js')
		const dup = sampleDuplicates()[0]
		const rows = selectionMod.buildGroupComparisonRows(dup.files)
		assert.equal(rows.length, 3)
		assert.equal(rows[0].recommendedKeep, true)
		assert.equal(rows[0].recommendationReason, 'protected')
		assert.equal(rows[1].recommendedKeep, false)

		const md = selectionMod.buildGroupMarkdownSummary(dup, '2026-11-28T12:00:00Z')
		assert.ok(md.includes('# Duplicate Group Audit - report.pdf'))
		assert.ok(md.includes('| # | File | Folder | Size | Modified (UTC) | Recommendation |'))
		assert.ok(md.includes('Keep (protected)'))
		assert.ok(md.includes('/Backups/2026'))

		const fullMd = selectionMod.buildDuplicatesMarkdown(sampleDuplicates(), '2026-11-28T12:00:00Z')
		assert.ok(fullMd.includes('# Duplicate Finder Audit Report'))
		assert.ok(fullMd.includes('## Top Wasted Folders'))
		assert.ok(fullMd.includes('/Backups/2026'))

		const copyCalls = []
		const downloadCalls = []
		const successCalls = []
		const DuplicateDetails = createDetailsComponent({ copyCalls, downloadCalls, successCalls })
		const vm = new Vue({
			...DuplicateDetails,
			propsData: { duplicate: dup },
		}).$mount()
		await settle()

		// Panel starts collapsed
		assert.equal(vm.$el.querySelector('.copy-comparison-panel'), null)

		// Toggle Compare button
		const compareBtn = vm.$el.querySelector('.compare-copies-button')
		assert.ok(compareBtn)
		compareBtn.click()
		await settle()

		const panel = vm.$el.querySelector('.copy-comparison-panel')
		assert.ok(panel)
		assert.equal(panel.querySelectorAll('tbody tr').length, 3)
		assert.ok(panel.textContent.includes('Keep (protected)'))

		// Copy Markdown from panel
		panel.querySelector('.copy-markdown-button').click()
		await settle()
		assert.equal(copyCalls.length, 1)
		assert.ok(copyCalls[0].includes('aabbccdd11223344'))
		assert.equal(vm.markdownCopyStatus, 'copied')
		assert.equal(successCalls.length, 1)

		// Export Markdown from panel
		panel.querySelector('.export-markdown-button').click()
		await settle()
		assert.equal(downloadCalls.length, 1)
		assert.equal(downloadCalls[0].filename, 'duplicate-group-audit.md')

		// Dropdown also exposes both Markdown actions
		assert.ok(vm.$el.querySelector('.copy-markdown-menu-button'))
		assert.ok(vm.$el.querySelector('.export-markdown-menu-button'))

		vm.$destroy()
	})

	test('The pilot has its own one-shot, user-specific preference independent of the old offer', async () => {
		window.OC.currentUser = 'qa-user'
		const oldKey = 'duplicatefinder:pro-modal-preferences:qa-user'
		const old = JSON.stringify({ dismissed: true, autoShown: true })
		window.localStorage.setItem(oldKey, old)
		const App = createAppHarness({ unacknowledged: sampleDuplicates() })
		const vm = new Vue(App).$mount()
		await settle()
		assert.equal(vm.maybeAutoOpenProModal(), true)
		await settle()
		assert.equal(vm.$el.querySelectorAll('dialog[open]').length, 1)
		assert.equal(vm.$el.querySelectorAll('.pilot .df-compare dd').length, 3)
		assert.equal(vm.$el.querySelector('.pro-upgrade-dialog__surface'), null)
		assert.equal(vm.$el.querySelector('.pilot-foot input').checked, false)
		vm.$el.querySelector('.pilot-foot button').click()
		await settle()
		assert.equal(window.localStorage.getItem(oldKey), old)
		assert.equal(vm.maybeAutoOpenProModal(), false)
		vm.$destroy()
		const same = new Vue(App).$mount()
		await settle()
		assert.equal(same.maybeAutoOpenProModal(), false)
		same.$destroy()
		window.OC.currentUser = 'other-user'
		const other = new Vue(App).$mount()
		await settle()
		assert.equal(other.maybeAutoOpenProModal(), true)
		other.$destroy()
	})

	test('Pilot links use only localized public copy and retain nc_app attribution on the site', () => {
		const { getPilotCampaign } = loadModule('src/tools/pilotCampaign.js', { '@nextcloud/router': { generateFilePath: (...parts) => '/' + parts.join('/') } })
		for (const [locale, page, greeting] of [['fr-FR', 'fr.html', 'Bonjour'], ['de_DE', 'de.html', 'Hallo'], ['en', '', 'Hi'], ['es', '', 'Hola'], ['it', '', 'Hi']]) {
			document.documentElement.lang = locale
			const pilot = getPilotCampaign()
			const url = new URL(pilot.whatsAppUrl)
			assert.equal(url.origin + url.pathname, 'https://wa.me/33765155839')
			assert.deepEqual([...url.searchParams], [['text', pilot.message]])
			assert.ok(pilot.message.startsWith(greeting))
			assert.equal(pilot.proUrl, locale === 'es' ? 'https://eclipse-technology.eu/es/duplicate-finder-pro/?src=nc_app' : 'https://eclipse-technology.eu/duplicatefinder-pro/' + page + '?src=nc_app')
		}
		document.documentElement.lang = ''
	})

	test('App auto-shows Pro modal once when duplicates exist, persists dismissal, allows manual reopen, and hides when Pro companion is installed', async () => {
		const App = createAppHarness({ unacknowledged: sampleDuplicates() })
		const vm = new Vue(App).$mount()
		await settle()

		// Discreet topbar Pro button exists
		assert.ok(vm.$el.querySelector('.topbar-pro-button'))
		assert.equal(vm.proModalOpen, false, 'does not block synchronous mount immediately')

		// Trigger scheduled auto-open once
		assert.equal(vm.maybeAutoOpenProModal(), true)
		await settle()
		assert.equal(vm.proModalOpen, true)
		assert.equal(vm.proModalAutoShown, true)

		// Close with Do not show again
		vm.closeProUpgradeModal({ dontShowAgain: true })
		await settle()
		assert.equal(vm.proModalOpen, false)
		assert.equal(vm.proModalDismissed, true)

		// Reloading does NOT auto-open again
		const vm2 = new Vue(App).$mount()
		await settle()
		assert.equal(vm2.maybeAutoOpenProModal(), false)

		// Manual reopen from topbar button still works
		vm2.$el.querySelector('.topbar-pro-button').click()
		await settle()
		assert.equal(vm2.proModalOpen, true)

		// Manual reopen from Help menu also works
		vm2.closeProUpgradeModal({ dontShowAgain: true })
		await settle()
		const navVm = vm2.$refs.duplicateNavigation
		navVm.toggleHelpMenu()
		await settle()
		const helpProBtn = navVm.$el.querySelector('.pro-upgrade-menu-item')
		assert.ok(helpProBtn)
		helpProBtn.click()
		await settle()
		assert.equal(vm2.proModalOpen, true)

		vm.$destroy()
		vm2.$destroy()

		// When duplicatefinder_pro companion app is installed, Pro UI is completely hidden
		window.localStorage.clear()
		initialStateEl = document.createElement('input')
		initialStateEl.id = 'initial-state-duplicatefinder-pro_companion_installed'
		initialStateEl.value = Buffer.from('true', 'utf8').toString('base64')
		document.body.appendChild(initialStateEl)

		const vmPro = new Vue(App).$mount()
		await settle()
		assert.equal(vmPro.proCompanionInstalled, true)
		assert.equal(vmPro.maybeAutoOpenProModal(), false)
		assert.equal(vmPro.$el.querySelector('.topbar-pro-button'), null)
		assert.equal(vmPro.$el.querySelector('.pro-upgrade-dialog'), null)
		vmPro.$refs.duplicateNavigation.toggleHelpMenu()
		await settle()
		assert.equal(vmPro.$refs.duplicateNavigation.$el.querySelector('.pro-upgrade-menu-item'), null)

		vmPro.$destroy()
	})

	test('Local counts remain available in Pro details and the post-scan banner opens the pilot locally', async () => {
		const ProUpgradeModal = loadComponent('src/components/ProUpgradeModal.vue')
		const samplePreview = {
			totalFiles: 1420,
			totalBytes: Math.round(18.4 * 1024 * 1024 * 1024),
			packs: {
				documents: { files: 620, bytes: 2 * 1024 * 1024 * 1024 },
				photos: { files: 500, bytes: 6 * 1024 * 1024 * 1024 },
				media: { files: 220, bytes: Math.round(9 * 1024 * 1024 * 1024) },
				archives: { files: 80, bytes: Math.round(1.4 * 1024 * 1024 * 1024) },
			},
		}

		const modalVm = new Vue({
			render(h) {
				return h(ProUpgradeModal, {
					props: { open: true, proPreview: samplePreview },
				})
			},
		}).$mount()
		await settle()

		const previewCard = modalVm.$el.querySelector('.pro-upgrade-dialog__preview')
		assert.ok(previewCard, 'Pro Format Preview card renders when server volume > 0')
		assert.ok(previewCard.textContent.includes('Pro Format Preview'))
		assert.ok(previewCard.textContent.includes('1 420'))
		assert.ok(previewCard.textContent.includes('18.4 GB'))
		const packChips = previewCard.querySelectorAll('.pro-upgrade-dialog__preview-pack')
		assert.equal(packChips.length, 4)
		assert.ok(packChips[0].textContent.includes('Documents & PDF (620, 2 GB)'))
		assert.ok(packChips[1].textContent.includes('HEIC, RAW & bursts (500, 6 GB)'))
		assert.ok(packChips[2].textContent.includes('Video & Audio (220, 9 GB)'))
		assert.ok(packChips[3].textContent.includes('Archives (80, 1.4 GB)'))
		modalVm.$destroy()

		// App.vue post-scan discreet banner
		const utils = createUtils()
		const icon = slotBox('span')
		const stub = name => ({
			name,
			props: ['duplicate', 'projectId', 'show', 'isScanning'],
			render(h) {
				return h('div', { class: `stub-${name}` })
			},
		})
		const DuplicateNavigation = createNavigationComponent()
		const AppWithPreview = loadComponent('src/App.vue', {
			'@nextcloud/vue': {
				NcAppContent: slotBox('main'),
				NcContent: slotBox('div'),
				NcLoadingIcon: slotBox('span'),
				NcAppSettingsDialog: slotBox('section'),
				NcAppSettingsSection: slotBox('div'),
				NcButton: slotBox('button'),
				NcModal: slotBox('div'),
			},
			'./components/DuplicateNavigation.vue': { __esModule: true, default: DuplicateNavigation },
			'./components/DuplicateDetails.vue': { __esModule: true, default: stub('duplicate-details') },
			'./components/OriginFoldersSettings.vue': { __esModule: true, default: stub('origin') },
			'./components/ExcludedFoldersSettings.vue': { __esModule: true, default: stub('excluded') },
			'./components/BulkDeletionSettings.vue': { __esModule: true, default: stub('bulk') },
			'./components/ProjectsSettings.vue': { __esModule: true, default: stub('projects') },
			'./components/ProjectDuplicates.vue': { __esModule: true, default: stub('project-dups') },
			'./components/help/OnboardingGuide.vue': { __esModule: true, default: stub('guide') },
			'./components/help/UsageExamples.vue': { __esModule: true, default: stub('examples') },
			'./components/help/FAQ.vue': { __esModule: true, default: stub('faq') },
			'./components/ProUpgradeModal.vue': { __esModule: true, default: ProUpgradeModal },
			'./components/FilterSettings.vue': { __esModule: true, default: stub('filters') },
			'@/tools/api': {
				fetchDuplicates: async () => ({
					entities: sampleDuplicates(),
					pagination: { currentPage: 1, totalPages: 1, totalItems: 2, hasMore: false },
				}),
				fetchProjects: async () => [],
				fetchScanStatus: async () => ({ running: false, completedSeq: 3 }),
				fetchProFormatPreview: async () => samplePreview,
			},
			'@/tools/utils': utils,
			'@/tools/duplicatePreferences': loadModule('src/tools/duplicatePreferences.js'),
			'@/tools/keyboardShortcuts': loadModule('src/tools/keyboardShortcuts.js'),
			'vue-material-design-icons/Folder': icon,
			'vue-material-design-icons/FolderRemove': icon,
			'vue-material-design-icons/FolderMultiple': icon,
			'vue-material-design-icons/Delete': icon,
			'vue-material-design-icons/FilterOutline': icon,
		})

		const appVm = new Vue(AppWithPreview).$mount()
		await settle()

		const banner = appVm.$el.querySelector('.pro-format-preview-banner')
		assert.ok(banner)
		assert.ok(banner.textContent.includes('Become a pilot partner'))
		assert.equal(banner.querySelector('a'), null)
		banner.querySelector('.pro-format-preview-banner__link').click()
		await settle()
		assert.equal(appVm.proModalOpen, true)
		assert.ok(appVm.$el.querySelector('.pilot-apply'))
		assert.equal(appVm.$el.querySelector('.pro-format-preview-banner'), null)
		appVm.closeProUpgradeModal()
		await settle()

		// Dismiss button hides banner and persists per user across mounts
		appVm.$el.querySelector('.pro-format-preview-banner__dismiss').click()
		await settle()
		assert.equal(appVm.$el.querySelector('.pro-format-preview-banner'), null)
		appVm.$destroy()

		const appVmReloaded = new Vue(AppWithPreview).$mount()
		await settle()
		assert.equal(appVmReloaded.$el.querySelector('.pro-format-preview-banner'), null)
		appVmReloaded.$destroy()
	})
})
