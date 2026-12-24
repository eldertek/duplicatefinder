import { generateFilePath } from '@nextcloud/router'

// Only public, translated invitation text is used to build the outgoing link.
// Do not append the instance URL, the current user or any scan information.
const messages = {
	fr: {
		label: 'Programme pilote',
		title: 'Construisons ensemble la prochaine version de Duplicate Finder Pro',
		lead: 'Vous administrez une instance Nextcloud ou accompagnez des clients dans la gestion de leurs fichiers ?',
		intro: 'Je recherche des partenaires pilotes pour faire évoluer Duplicate Finder Pro en fonction de vos besoins réels.',
		offer: 'Ce que je vous propose',
		benefits: [
			'Un accès gratuit à Duplicate Finder Pro pendant le pilote',
			'Un échange direct avec le développeur',
			'La possibilité d’influencer les prochaines fonctionnalités',
			'Aucun engagement d’achat',
		],
		feedback: 'En contrepartie, je vous demande simplement de tester l’application et de partager votre retour d’expérience.',
		cta: 'Participer au programme pilote',
		more: 'Découvrir Duplicate Finder Pro',
		hide: 'Ne plus afficher cette annonce',
		stay: 'Continuer avec la version gratuite',
		close: 'Fermer',
		free: 'Accès gratuit',
		banner: 'Devenez partenaire pilote',
		short: 'Testez gratuitement Duplicate Finder Pro et partagez vos besoins avec le développeur.',
		details: 'En savoir plus',
		message: 'Bonjour Théo, je suis intéressé par le programme pilote de Duplicate Finder Pro.\n\nJ’utilise Nextcloud et j’aimerais échanger avec vous pour participer au programme.',
	},
	en: {
		label: 'Pilot programme',
		title: 'Help shape the next version of Duplicate Finder Pro',
		lead: 'Do you manage a Nextcloud instance or help clients manage their files?',
		intro: 'I’m looking for pilot partners to help me develop Duplicate Finder Pro around real storage problems.',
		offer: 'What I’m offering',
		benefits: [
			'Free access to Duplicate Finder Pro during the pilot',
			'Direct contact with the developer',
			'A say in which features we build next',
			'No obligation to buy',
		],
		feedback: 'In return, I’d just like you to test the app and tell me how it worked for you.',
		cta: 'Join the pilot programme',
		more: 'Explore Duplicate Finder Pro',
		hide: 'Don’t show this announcement again',
		stay: 'Continue with the free edition',
		close: 'Close',
		free: 'Free access',
		banner: 'Become a pilot partner',
		short: 'Try Duplicate Finder Pro for free and share your needs directly with the developer.',
		details: 'Learn more',
		message: 'Hi Théo, I’m interested in the Duplicate Finder Pro pilot programme.\n\nI use Nextcloud and would love to talk about joining the pilot.',
	},
	de: {
		label: 'Pilotprogramm',
		title: 'Gestalten Sie die nächste Version von Duplicate Finder Pro mit',
		lead: 'Verwalten Sie eine Nextcloud-Instanz oder unterstützen Sie Kunden bei der Dateiverwaltung?',
		intro: 'Ich suche Pilotpartner, um Duplicate Finder Pro an Ihren konkreten Anforderungen auszurichten.',
		offer: 'Was ich Ihnen anbiete',
		benefits: [
			'Kostenloser Zugang zu Duplicate Finder Pro während der Pilotphase',
			'Direkter Austausch mit dem Entwickler',
			'Mitgestaltung kommender Funktionen',
			'Keine Kaufverpflichtung',
		],
		feedback: 'Im Gegenzug bitte ich Sie, die App zu testen und mir von Ihren Erfahrungen zu berichten.',
		cta: 'Am Pilotprogramm teilnehmen',
		more: 'Duplicate Finder Pro entdecken',
		hide: 'Diese Ankündigung nicht mehr anzeigen',
		stay: 'Kostenlose Version weiter nutzen',
		close: 'Schließen',
		free: 'Kostenloser Zugang',
		banner: 'Werden Sie Pilotpartner',
		short: 'Testen Sie Duplicate Finder Pro kostenlos und besprechen Sie Ihre Anforderungen direkt mit dem Entwickler.',
		details: 'Mehr erfahren',
		message: 'Hallo Théo, ich interessiere mich für das Pilotprogramm von Duplicate Finder Pro.\n\nIch nutze Nextcloud und würde gerne mit dir über die Teilnahme sprechen.',
	},
}

export function getPilotCampaign() {
	const locale = window.OC?.getLanguage?.() || document.documentElement.lang || 'en'
	const language = locale.toLowerCase().split(/[-_]/)[0]
	const lang = ['fr', 'de'].includes(language) ? language : 'en'
	const copy = messages[lang]
	const page = lang === 'en' ? '' : lang + '.html'
	return {
		...copy,
		whatsAppUrl: 'https://wa.me/33765155839?text=' + encodeURIComponent(copy.message),
		proUrl: 'https://eclipse-technology.eu/duplicatefinder-pro/' + page + '?src=nc_app',
		illustration: generateFilePath('duplicatefinder', 'img', 'pilot.svg'),
	}
}
