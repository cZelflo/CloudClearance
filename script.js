// Langue : choix enregistré, sinon langue du navigateur.
const root = document.documentElement;

function setLanguage(lang) {
	root.dataset.lang = lang;
	root.lang = lang;
	if (root.dataset.titleFr) document.title = lang === 'fr' ? root.dataset.titleFr : root.dataset.titleEn;
}

let saved = null;
try { saved = localStorage.getItem('lang'); } catch { /* stockage bloqué : on s'en passe */ }
setLanguage(saved ?? (navigator.language.startsWith('fr') ? 'fr' : 'en'));

document.addEventListener('DOMContentLoaded', () => {
	document.querySelector('.language').addEventListener('click', () => {
		const next = root.dataset.lang === 'fr' ? 'en' : 'fr';
		setLanguage(next);
		try { localStorage.setItem('lang', next); } catch { /* idem */ }
	});

	// METAR de l'accueil : un clic montre ce que veut dire le groupe.
	const groups = [...document.querySelectorAll('.groups button')];
	const meanings = [...document.querySelectorAll('.meanings p')];
	groups.forEach((group, index) => group.addEventListener('click', () => {
		groups.forEach((other, i) => other.setAttribute('aria-pressed', String(i === index)));
		meanings.forEach((meaning, i) => meaning.classList.toggle('shown', i === index));
	}));
});
