// Décodeur de METAR et de TAF. Tout se passe dans le navigateur : rien n'est envoyé.
// Chaque fonction renvoie [anglais, français].

const both = (en, fr) => [en, fr];
const COMPASS = [['north', 'nord'], ['north-east', 'nord-est'], ['east', 'est'], ['south-east', 'sud-est'], ['south', 'sud'], ['south-west', 'sud-ouest'], ['west', 'ouest'], ['north-west', 'nord-ouest']];
const compass = degrees => COMPASS[Math.round(degrees / 45) % 8];
const SECTORS = { N: 0, NE: 1, E: 2, SE: 3, S: 4, SW: 5, W: 6, NW: 7 };
const number = (value, lang) => value.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB');
const the = name => `${/^[eo]/.test(name) ? 'l’' : 'le '}${name}`;
const dayFr = day => Number(day) === 1 ? '1er' : String(Number(day));
const time = (hour, minute = '00') => both(`${hour}:${minute} UTC`, `${Number(hour)} h ${minute} UTC`);
const height = hundreds => {
	const feet = Number(hundreds) * 100;
	if (!feet) return both('at ground level', 'au ras du sol');
	const metres = Math.round(feet * 0.3048 / 10) * 10;
	return both(`at ${number(feet, 'en')} feet (about ${number(metres, 'en')} m)`, `à ${number(feet, 'fr')} pieds (environ ${number(metres, 'fr')} m)`);
};

const FIXED = {
	METAR: ['A METAR: the weather observed at an airport.', 'Un METAR : la météo observée à un aéroport.'],
	SPECI: ['A SPECI: an extra report, published because the weather changed quickly.', 'Un SPECI : un bulletin supplémentaire, publié car la météo a vite changé.'],
	TAF: ['A TAF: the weather forecast for an airport.', 'Un TAF : la prévision météo d’un aéroport.'],
	AUTO: ['Written by an automatic station, without a human observer.', 'Rédigé par une station automatique, sans observateur humain.'],
	COR: ['This report corrects a previous one.', 'Ce bulletin corrige un bulletin précédent.'],
	AMD: ['This forecast replaces a previous one.', 'Cette prévision remplace la précédente.'],
	NIL: ['No report is available.', 'Aucun bulletin n’est disponible.'],
	CNL: ['This forecast is cancelled.', 'Cette prévision est annulée.'],
	CAVOK: ['Visibility of 10 km or more, no significant weather and no cloud that matters for flying.', 'Visibilité de 10 km ou plus, pas de temps significatif ni de nuage gênant pour le vol.'],
	NSC: ['No significant cloud.', 'Pas de nuage significatif.'],
	NCD: ['The automatic station detected no cloud.', 'La station automatique n’a détecté aucun nuage.'],
	SKC: ['Clear sky.', 'Ciel clair.'],
	CLR: ['The automatic station detected no low cloud.', 'La station automatique n’a détecté aucun nuage bas.'],
	NSW: ['The significant weather ends.', 'Fin du temps significatif.'],
	NOSIG: ['No significant change expected in the next two hours.', 'Pas de changement significatif attendu dans les deux heures.'],
	TEMPO: ['Temporarily: what follows comes and goes, for less than an hour each time.', 'Temporairement : ce qui suit va et vient, moins d’une heure à chaque fois.'],
	BECMG: ['Becoming: the weather gradually changes to what follows.', 'Évolution : le temps change peu à peu vers ce qui suit.'],
	$: ['The station needs maintenance.', 'La station a besoin d’un entretien.'],
};

const COLOURS = {
	BLU: ['blue: very good conditions', 'bleu : très bonnes conditions'], WHT: ['white: good conditions', 'blanc : bonnes conditions'], GRN: ['green: fair conditions', 'vert : conditions correctes'],
	YLO: ['yellow: poor conditions', 'jaune : conditions médiocres'], AMB: ['amber: bad conditions', 'orange : mauvaises conditions'], RED: ['red: very bad conditions', 'rouge : très mauvaises conditions'],
};

const CLOUDS = { FEW: ['A few clouds', 'Quelques nuages'], SCT: ['Scattered clouds', 'Nuages épars'], BKN: ['Broken clouds, covering most of the sky,', 'Nuages fragmentés, couvrant la plus grande partie du ciel,'], OVC: ['Overcast sky, with the cloud base', 'Ciel couvert, avec la base des nuages'] };

const PHENOMENA = {
	DZ: ['drizzle', 'bruine'], RA: ['rain', 'pluie'], SN: ['snow', 'neige'], SG: ['snow grains', 'neige en grains'], IC: ['ice crystals', 'cristaux de glace'], PL: ['ice pellets', 'granules de glace'],
	GR: ['hail', 'grêle'], GS: ['small hail', 'grésil'], UP: ['unidentified precipitation', 'précipitation non identifiée'], BR: ['mist', 'brume'], FG: ['fog', 'brouillard'], FU: ['smoke', 'fumée'],
	VA: ['volcanic ash', 'cendres volcaniques'], DU: ['dust', 'poussière'], SA: ['sand', 'sable'], HZ: ['haze', 'brume sèche'], PO: ['dust whirls', 'tourbillons de poussière'], SQ: ['squalls', 'grains'],
	FC: ['funnel cloud', 'trombe'], SS: ['sandstorm', 'tempête de sable'], DS: ['dust storm', 'tempête de poussière'],
};
const DESCRIPTORS = {
	SH: [x => `showers of ${x}`, x => `averses de ${x}`], TS: [x => `thunderstorm with ${x}`, x => `orage avec ${x}`],
	FZ: [x => `freezing ${x}`, x => x === 'brouillard' ? 'brouillard givrant' : `${x} verglaçante`], MI: [x => `shallow ${x}`, x => `${x} mince, près du sol`],
	BC: [x => `patches of ${x}`, x => `bancs de ${x}`], PR: [x => `${x} over part of the airport`, x => `${x} sur une partie de l’aéroport`],
	DR: [x => `${x} blown along the ground`, x => `${x} chassée par le vent au ras du sol`.replace('sable chassée', 'sable chassé')], BL: [x => `blowing ${x}`, x => `${x} soulevée par le vent`.replace('sable soulevée', 'sable soulevé')],
};
const ALONE = { SH: ['showers', 'averses'], TS: ['thunderstorm', 'orage'] };

const WEATHER = new RegExp(`^(RE)?(\\+|-|VC)?(${Object.keys(DESCRIPTORS).join('|')})?((?:${Object.keys(PHENOMENA).join('|')}){0,3})$`);
function weather(token) {
	const match = token.match(WEATHER);
	if (!match) return null;
	const [, recent, strength, descriptor, codes] = match;
	if (!codes && !ALONE[descriptor]) return null;
	if (token === '+FC') return both('Tornado or waterspout.', 'Tornade ou trombe marine.');
	const texts = [0, 1].map(lang => {
		const names = (codes.match(/../g) ?? []).map(code => PHENOMENA[code][lang]).join(lang ? ' et ' : ' and ');
		return names ? (descriptor ? DESCRIPTORS[descriptor][lang](names) : names) : ALONE[descriptor][lang];
	});
	let [en, fr] = texts;
	if (strength === '-') { en = `light ${en}`; fr += ', intensité faible'; }
	if (strength === '+') { en = `heavy ${en}`; fr += ', intensité forte'; }
	if (strength === 'VC') { en += ' near the airport'; fr += ' à proximité de l’aéroport'; }
	if (recent) { en = `recently: ${en}`; fr = `récemment : ${fr}`; }
	return [en, fr].map(text => `${text[0].toUpperCase()}${text.slice(1)}.`);
}

function wind(direction, speed, gust, unit) {
	const names = { KT: ['knots', 'nœuds'], MPS: ['metres per second', 'mètres par seconde'], KMH: ['km/h', 'km/h'] }[unit];
	const kmh = value => Math.round(value * { KT: 1.852, MPS: 3.6, KMH: 1 }[unit]);
	const value = Number(speed);
	if (!value && !gust) return both('No wind.', 'Pas de vent.');
	const strength = lang => `${value} ${names[lang]}${unit === 'KMH' ? '' : ` (${kmh(value)} km/h)`}`;
	const gusts = gust ? both(`, with gusts of ${Number(gust)} ${names[0]}`, `, avec des rafales à ${Number(gust)} ${names[1]}`) : ['', ''];
	if (direction === 'VRB') return both(`The wind has no steady direction, at ${strength(0)}${gusts[0]}.`, `Le vent n’a pas de direction stable, à ${strength(1)}${gusts[1]}.`);
	const [en, fr] = compass(Number(direction));
	return both(`The wind blows from ${direction}°, the ${en}, at ${strength(0)}${gusts[0]}.`, `Le vent vient du ${direction}°, ${the(fr)}, à ${strength(1)}${gusts[1]}.`);
}

const metres = (value, lang) => value >= 5000 ? `${number(value / 1000, lang)} km` : `${number(value, lang)} m`;
function visibility(value, sector) {
	const where = sector ? both(` towards the ${COMPASS[SECTORS[sector]][0]}`, ` vers ${the(COMPASS[SECTORS[sector]][1])}`) : ['', ''];
	if (value === '9999') return both(`Visibility is 10 km or more${where[0]}.`, `La visibilité est de 10 km ou plus${where[1]}.`);
	if (value === '0000') return both(`Visibility is less than 50 m${where[0]}.`, `La visibilité est de moins de 50 m${where[1]}.`);
	return both(`Visibility is ${metres(Number(value), 'en')}${where[0]}.`, `La visibilité est de ${metres(Number(value), 'fr')}${where[1]}.`);
}

function miles(sign, text) {
	const value = text.split(' ').reduce((sum, part) => { const [a, b = 1] = part.split('/').map(Number); return sum + a / b; }, 0);
	const km = value * 1.609344;
	const round = Number(km.toFixed(km < 3 ? 1 : 0));
	const prefix = { P: ['more than ', 'plus de '], M: ['less than ', 'moins de '] }[sign] ?? ['', ''];
	return both(`Visibility is ${prefix[0]}${text} statute miles (about ${number(round, 'en')} km).`, `La visibilité est de ${prefix[1]}${text} milles terrestres (environ ${number(round, 'fr')} km).`);
}

function runwayRange(match) {
	const [, runway, sign1, value1, sign2, value2, feet, trend] = match;
	const unit = feet ? ['feet', 'pieds'] : ['m', 'm'];
	const part = (sign, value, lang) => `${{ P: ['more than ', 'plus de '], M: ['less than ', 'moins de '] }[sign]?.[lang] ?? ''}${number(Number(value), lang ? 'fr' : 'en')}`;
	const range = lang => value2 ? `${lang ? 'entre ' : 'between '}${part(sign1, value1, lang)}${lang ? ' et ' : ' and '}${part(sign2, value2, lang)}` : part(sign1, value1, lang);
	const change = { U: [', improving', ', en amélioration'], D: [', getting worse', ', en baisse'], N: [', steady', ', stable'] }[trend] ?? ['', ''];
	return both(`On runway ${runway}, a pilot can see ${value2 ? '' : 'about '}${range(0)} ${unit[0]} ahead${change[0]}.`, `Sur la piste ${runway}, un pilote voit à ${value2 ? '' : 'environ '}${range(1)} ${unit[1]} devant lui${change[1]}.`.replace('à entre', 'entre'));
}

const degrees = text => Number(text.replace('M', '-')) || 0;
const pressure = (hpa, inches) => both(`The pressure to set on the altimeter: ${hpa} hPa (${inches} inHg).`, `La pression à régler sur l’altimètre : ${hpa} hPa (${inches.replace('.', ',')} inHg).`);

// Du plus précis au plus général.
const PATTERNS = [
	[/^(\d{2})(\d{2})(\d{2})Z$/, ([, day, hour, minute]) => {
		const [en, fr] = time(hour, minute);
		return both(`Published for day ${Number(day)} of the month, at ${en}.`, `Établi le ${dayFr(day)} du mois, à ${fr}.`);
	}],
	[/^(\d{2})(\d{2})\/(\d{2})(\d{2})$/, ([, day1, hour1, day2, hour2]) =>
		both(`From day ${Number(day1)} at ${time(hour1)[0]} to day ${Number(day2)} at ${time(hour2)[0]}.`, `Du ${dayFr(day1)} à ${time(hour1)[1]} au ${dayFr(day2)} à ${time(hour2)[1]}.`)],
	[/^(\d{3}|VRB)P?(\d{2,3})(?:GP?(\d{2,3}))?(KT|MPS|KMH)$/, ([, direction, speed, gust, unit]) => wind(direction, speed, gust, unit)],
	[/^(\d{3})V(\d{3})$/, ([, from, to]) => both(`Its direction varies between ${from}° and ${to}°.`, `Sa direction varie entre ${from}° et ${to}°.`)],
	[/^(\d{4})(?:NDV)?$/, ([, value]) => visibility(value)],
	[/^(\d{4})(NE|NW|SE|SW|N|E|S|W)$/, ([, value, sector]) => visibility(value, sector)],
	[/^([PM])?(\d+ \d\/\d{1,2}|\d\/\d{1,2}|\d{1,2})SM$/, ([, sign, value]) => miles(sign, value)],
	[/^R(\d{2}[LCR]?)\/([PM])?(\d{4})(?:V([PM])?(\d{4}))?(FT)?\/?([UDN])?$/, runwayRange],
	[/^R(\d{2}[LCR]?)\/(?:CLRD(?:\d{2}|\/\/)|[\d/]{6})$/, ([, runway]) => both(`State of the surface of runway ${runway}: deposits and braking.`, `État de la surface de la piste ${runway} : dépôts et freinage.`)],
	[/^(FEW|SCT|BKN|OVC)(\d{3}|\/\/\/)(CB|TCU|\/\/\/)?$/, ([, cover, base, type]) => {
		const where = base === '///' ? both('at an unknown height', 'à une hauteur inconnue') : height(base);
		const kind = { CB: [', with storm clouds (cumulonimbus)', ', avec des nuages d’orage (cumulonimbus)'], TCU: [', with towering cumulus', ', avec des cumulus bourgeonnants'] }[type] ?? ['', ''];
		return both(`${CLOUDS[cover][0]} ${where[0]}${kind[0]}.`, `${CLOUDS[cover][1]} ${where[1]}${kind[1]}.`);
	}],
	[/^\/\/\/(\d{3})(?:CB|TCU|\/\/\/)?$/, ([, base]) => both(`Clouds ${height(base)[0]}, in an unknown amount.`, `Des nuages ${height(base)[1]}, en quantité inconnue.`)],
	[/^VV(\d{3})$/, ([, base]) => both(`The sky is hidden. Vertical visibility: ${number(Number(base) * 100, 'en')} feet.`, `Le ciel est invisible. Visibilité verticale : ${number(Number(base) * 100, 'fr')} pieds.`)],
	[/^VV\/\/\/$/, () => both('The sky is hidden. Vertical visibility is not known.', 'Le ciel est invisible. La visibilité verticale n’est pas connue.')],
	[/^(M?\d{2})\/(M?\d{2})$/, ([, air, dew]) => both(`The air is at ${degrees(air)} °C and the dew point at ${degrees(dew)} °C.`, `L’air est à ${degrees(air)} °C et le point de rosée à ${degrees(dew)} °C.`)],
	[/^(M?\d{2})\/(?:\/\/)?$/, ([, air]) => both(`The air is at ${degrees(air)} °C. The dew point is not known.`, `L’air est à ${degrees(air)} °C. Le point de rosée n’est pas connu.`)],
	[/^Q(\d{4})$/, ([, value]) => pressure(Number(value), (Number(value) / 33.86389).toFixed(2))],
	[/^A(\d{4})$/, ([, value]) => pressure(Math.round(Number(value) / 100 * 33.86389), (Number(value) / 100).toFixed(2))],
	[/^T([XN])(M?\d{2})\/(\d{2})(\d{2})Z$/, ([, kind, value, day, hour]) => kind === 'X'
		? both(`Highest temperature: ${degrees(value)} °C, on day ${Number(day)} at ${time(hour)[0]}.`, `Température maximale : ${degrees(value)} °C, le ${dayFr(day)} à ${time(hour)[1]}.`)
		: both(`Lowest temperature: ${degrees(value)} °C, on day ${Number(day)} at ${time(hour)[0]}.`, `Température minimale : ${degrees(value)} °C, le ${dayFr(day)} à ${time(hour)[1]}.`)],
	[/^PROB(\d{2})$/, ([, chance]) => both(`There is a ${chance}% chance of what follows.`, `Il y a ${chance} % de chances d’avoir ce qui suit.`)],
	[/^(FM|TL|AT)(\d{2})?(\d{2})(\d{2})$/, ([, kind, day, hour, minute]) => {
		const [en, fr] = time(hour, minute);
		const when = both(`${day ? `day ${Number(day)} at ` : ''}${en}`, `${day ? `le ${dayFr(day)} à ` : ''}${fr}`);
		return { FM: both(`From ${when[0]}:`, `À partir de ${when[1]} :`.replace('de le', 'du')), TL: both(`Until ${when[0]}.`, `Jusqu’à ${when[1]}.`.replace('Jusqu’à le', 'Jusqu’au')), AT: both(`At ${when[0]}.`, `À ${when[1]}.`.replace('À le', 'Le')) }[kind];
	}],
	[/^WS (?:ALL RWY|R(?:WY)?(\d{2}[LCR]?))$/, ([, runway]) => runway
		? both(`Wind shear on runway ${runway}: the wind changes suddenly near the ground.`, `Cisaillement de vent sur la piste ${runway} : le vent change brusquement près du sol.`)
		: both('Wind shear on all runways: the wind changes suddenly near the ground.', 'Cisaillement de vent sur toutes les pistes : le vent change brusquement près du sol.')],
	[/^WS(\d{3})\/(\d{3})(\d{2,3})KT$/, ([, base, direction, speed]) => both(`Wind shear: ${height(base)[0]}, the wind is ${direction}° at ${Number(speed)} knots.`, `Cisaillement de vent : ${height(base)[1]}, le vent est du ${direction}° à ${Number(speed)} nœuds.`)],
	[/^(BLACK)?(BLU|WHT|GRN|YLO|AMB|RED)\+?$/, ([, , colour]) => both(`Military colour code, ${COLOURS[colour][0]}.`, `Code couleur militaire, ${COLOURS[colour][1]}.`)],
	[/^(?=.*\/\/)[A-Z\d/]+$/, () => both('The station could not measure this.', 'La station n’a pas pu mesurer cette valeur.')],
];

function explain(token) {
	if (Object.hasOwn(FIXED, token)) return FIXED[token];
	for (const [pattern, describe] of PATTERNS) {
		const match = token.match(pattern);
		if (match) return describe(match);
	}
	return weather(token);
}

// Texte collé -> [{ token, text: [anglais, français], known }]
function decode(input) {
	const [body, ...rest] = input.toUpperCase().replace(/[=\s]+/g, ' ').trim().split(/ ?\bRMK\b ?/);
	const tokens = body.match(/WS (?:ALL RWY|R(?:WY)?\d{2}[LCR]?)\b|\d+ \d\/\d{1,2}SM\b|\S+/g) ?? [];
	let station = false;
	const rows = tokens.map(token => {
		// Le code du terrain est le premier groupe de quatre lettres, avant la date.
		if (!station && !Object.hasOwn(FIXED, token) && /^[A-Z][A-Z\d]{3}$/.test(token)) {
			station = true;
			return { token, known: true, text: both(`${token} is the code of the airport.`, `${token} est le code de l’aéroport.`) };
		}
		if (/^\d{6}Z$/.test(token)) station = true;
		const text = explain(token);
		return { token, known: Boolean(text), text: text ?? both('This part is not recognised.', 'Cette partie n’est pas reconnue.') };
	});
	if (rest.length) rows.push({ token: 'RMK', known: true, text: both(`Remarks for specialists, not decoded here: ${rest.join(' ')}`, `Remarques pour les spécialistes, non décodées ici : ${rest.join(' ')}`) });
	return rows;
}

if (typeof document === 'undefined') module.exports = { decode };
else {
	document.addEventListener('DOMContentLoaded', () => {
		const form = document.querySelector('.decoder');
		const input = form.querySelector('textarea');
		const list = document.querySelector('.decoded');
		const status = document.querySelector('.decoder-status');

		// Toujours du texte simple : le bulletin collé n'est jamais lu comme du code.
		const element = (name, text, lang) => {
			const node = document.createElement(name);
			node.textContent = text;
			if (lang) node.lang = lang;
			return node;
		};
		const joined = text => text.replace(/(\d) (?=(?:m|km|km\/h|hPa|inHg|°C|h|%|UTC)(?![\wà-ÿ]))/g, '$1\u00a0').replace(/ (?=[:;?!])/g, '\u00a0');
		const bilingual = (parent, [en, fr]) => { parent.replaceChildren(element('span', joined(en), 'en'), element('span', joined(fr), 'fr')); return parent; };

		const show = () => {
			const rows = decode(input.value);
			const known = rows.filter(row => row.known).length;
			// Un mot de quatre lettres seul ressemble à un code d'aéroport, mais n'est pas un bulletin.
			if (known < 2) {
				list.replaceChildren();
				bilingual(status, both('Paste a full report, for example one that starts with METAR or TAF.', 'Colle un bulletin complet, par exemple un texte qui commence par METAR ou TAF.'));
				return;
			}
			const missing = rows.length - known;
			bilingual(status, missing
				? both(`${known} of ${rows.length} parts decoded.`, `${known} parties décodées sur ${rows.length}.`)
				: both(`${rows.length} parts decoded.`, `${rows.length} parties décodées.`));
			list.replaceChildren(...rows.map(row => {
				const line = document.createElement('div');
				line.className = row.known ? 'command' : 'command unknown';
				line.append(element('dt', row.token), bilingual(document.createElement('dd'), row.text));
				return line;
			}));
		};

		form.addEventListener('submit', event => { event.preventDefault(); show(); });
		input.addEventListener('keydown', event => {
			if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); show(); }
		});
		show();
	});
}
