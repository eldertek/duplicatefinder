import { generateFilePath } from '@nextcloud/router'

// Only public, translated invitation text is used to build the outgoing link.
// Do not append the instance URL, the current user or any scan information.
const messages = {
	fr: {
		label: 'Programme pilote',
		title: "Quelle copie garder ?",
		rows: [["Free · Gratuit", "Repérez les fichiers identiques et protégez vos dossiers d’origine."], ["Pro", "Retrouvez aussi les photos similaires et estimez l’espace récupérable par compte."], ["Pilote ou abonnement", "Vérifiez jusqu’à 100 copies à la fois. Les miniatures et les chemins montrent ce que vous gardez. Rien n’est supprimé."]],
		feedback: "Vous administrez Nextcloud ? Essayez Pro sur vos dossiers et dites-moi ce qui vous aide. Sans engagement d’achat.",
		cta: "Rejoindre le pilote",
		more: "Comparer les offres",
		login: "Connexion par e-mail",
		online: "Validation en ligne",
		hide: 'Ne plus afficher cette annonce',
		stay: "Continuer avec Free",
		close: 'Fermer',
		free: "Pilote gratuit",
		once: "Licence à vie",
		price: "Dès 19 €",
		banner: 'Devenez partenaire pilote',
		short: "Retrouvez aussi les photos similaires et estimez l’espace récupérable par compte.",
		details: 'En savoir plus',
		message: 'Bonjour Théo, je suis intéressé par le programme pilote de Duplicate Finder Pro.\n\nJ’utilise Nextcloud et j’aimerais échanger avec vous pour participer au programme.',
	},
	en: {
		label: 'Pilot programme',
		title: "Which copy should you keep?",
		rows: [["Free", "Find identical files and protect your original folders."], ["Pro", "Also spot similar photos and estimate how much space each account could save."], ["Pilot or subscription", "Review up to 100 copies in a folder and see which ones to keep. Nothing is deleted."]],
		feedback: "Manage a Nextcloud server? Try Pro on your folders and tell me what helps. No commitment to buy.",
		cta: "Join the pilot",
		more: "Compare plans",
		login: "Email sign-in",
		online: "Online validation",
		hide: 'Don’t show this announcement again',
		stay: "Continue with Free",
		close: 'Close',
		free: "Free pilot",
		once: "Lifetime",
		price: "From €19",
		banner: 'Become a pilot partner',
		short: "Also spot similar photos and estimate how much space each account could save.",
		details: 'Learn more',
		message: 'Hi Théo, I’m interested in the Duplicate Finder Pro pilot programme.\n\nI use Nextcloud and would love to talk about joining the pilot.',
	},
	de: {
		label: 'Pilotprogramm',
		title: "Welche Kopie behalten?",
		rows: [["Free · Kostenlos", "Identische Dateien finden und Ursprungsordner schützen."], ["Pro", "Auch ähnliche Fotos finden und den möglichen Speichergewinn pro Konto ermitteln."], ["Pilot oder Abo", "Bis zu 100 Kopien in einem Ordner mit Vorschaubildern prüfen und sehen, welche bleiben. Nichts wird gelöscht."]],
		feedback: "Sie verwalten Nextcloud? Testen Sie Pro mit Ihren Ordnern und sagen Sie mir, was Ihnen hilft. Ohne Kaufverpflichtung.",
		cta: "Am Pilotprojekt teilnehmen",
		more: "Angebote vergleichen",
		login: "Anmeldung per E-Mail",
		online: "Online-Prüfung",
		hide: 'Diese Ankündigung nicht mehr anzeigen',
		stay: "Kostenlos fortfahren",
		close: 'Schließen',
		free: "Kostenloser Pilot",
		once: "Dauerlizenz",
		price: "Ab 19 €",
		banner: 'Werden Sie Pilotpartner',
		short: "Auch ähnliche Fotos finden und den möglichen Speichergewinn pro Konto ermitteln.",
		details: 'Mehr erfahren',
		message: 'Hallo Théo, ich interessiere mich für das Pilotprogramm von Duplicate Finder Pro.\n\nIch nutze Nextcloud und würde gerne mit dir über die Teilnahme sprechen.',
	},
	es: {
		label: "Programa piloto",
		title: "¿Qué copia conservar?",
		rows: [["Free · Gratis", "Encuentra archivos idénticos y protege tus carpetas de origen."], ["Pro", "Detecta también fotos similares y calcula cuánto espacio podrías liberar por cuenta."], ["Piloto o suscripción", "Revisa hasta 100 copias de una carpeta con miniaturas y comprueba cuáles conservar. No se borra nada."]],
		feedback: "¿Administras Nextcloud? Prueba Pro con tus carpetas y dime qué te resulta útil. Sin compromiso de compra.",
		cta: "Participar en el piloto",
		more: "Comparar planes",
		login: "Acceso por correo",
		online: "Validación en línea",
		hide: "No volver a mostrar",
		stay: "Seguir con Free",
		close: "Cerrar",
		free: "Piloto gratuito",
		once: "Licencia de por vida",
		price: "Desde 19 €",
		banner: "Participa en el piloto",
		short: "Detecta también fotos similares y calcula cuánto espacio podrías liberar por cuenta.",
		details: "Más información",
		message: "Hola Théo, me interesa el programa piloto de Duplicate Finder Pro. Uso Nextcloud y me gustaría hablar contigo sobre cómo participar.",
	},
}

export function getPilotCampaign() {
	const locale = window.OC?.getLanguage?.() || document.documentElement.lang || 'en'
	const language = locale.toLowerCase().split(/[-_]/)[0]
	const lang = ['fr', 'de', 'es'].includes(language) ? language : 'en'
	const copy = messages[lang]
	const page = lang === 'es' ? '/es/duplicate-finder-pro/' : '/duplicatefinder-pro/' + (lang === 'en' ? '' : lang + '.html')
	return {
		...copy,
		whatsAppUrl: 'https://wa.me/33765155839?text=' + encodeURIComponent(copy.message),
		proUrl: 'https://eclipse-technology.eu' + page + '?src=nc_app',
		illustration: generateFilePath('duplicatefinder', 'img', 'pilot.svg'),
	}
}
