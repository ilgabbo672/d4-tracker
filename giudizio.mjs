// Funzioni pure: tieni o scarta, confronto tra due pezzi, cosa andare a cercare, sessioni di gioco.
import { SLOT, parole, vicine, somiglia, chiave, simili, confronta, affissoPresente, tipoSchermata, haAspetto, eMitico, eComune, stessoSet, proprie, superiore, soloAffissi } from './logica.mjs';

const tipoDi = slot => slot.replace(/ \d$/, '');
const BASE = ['Willpower', 'Strength', 'Intelligence', 'Dexterity'];
const AFFISSI = ['Maximum Life', ...BASE, 'Resistance to All Elements', 'All Resist', 'Physical Resistance', 'Fire Resistance', 'Lightning Resistance', 'Cold Resistance', 'Poison Resistance', 'Shadow Resistance', 'Resistance', 'Armor',
  'Critical Strike Damage', 'Critical Strike Chance', 'Vulnerable Damage', 'Overpower Damage', 'Damage Over Time', 'All Damage', 'Attack Speed', 'Cooldown Reduction', 'Movement Speed', 'Impairment Reduction', 'Life Regeneration', 'Damage Reduction', 'Lucky Hit Chance'];
function affisso(testo) {
  const p = parole(testo), n = AFFISSI.find(a => parole(a).every((q, i) => p[i] && vicine(p[i], q)));
  return n === 'All Resist' ? 'Resistance to All Elements' : n;
}
const senzaParentesi = t => t.replace(/\[[^\]]*\]?%?|\([^)]*\)?/g, ' ');

// { 'Maximum Life': {v: 1420, u: ''}, 'x Vulnerable Damage': {v: 27, u: 'x'}, 'to Occult Skills': {v: 3, u: ''} }
export function valori(righe) {
  const out = {};
  righe = soloAffissi(righe);
  righe.forEach((r, i) => {
    const m = r.match(/^([+x]?)\s?(\d[\d.,]*)(%?)/i);
    if (!m) return;
    const v = parseFloat(m[2].replace(/,(?=\d{3})/g, '')), resto = r.slice(m[0].length), dopo = righe[i + 1] || '', x = /x/i.test(m[1]);
    const gradi = resto.match(/^\s*to ([A-Z][\w'’ ]+)/);
    const nome = gradi ? 'to ' + gradi[1].trim() : affisso(senzaParentesi(resto + (/^[+x]?\s?[\d[(]/i.test(dopo) ? '' : ' ' + dopo)));
    if (!nome || !(v > 0)) return;
    const k = (x ? 'x ' : '') + nome;
    out[k] = { v: Math.round(((out[k]?.v || 0) + v) * 10) / 10, u: x ? 'x' : m[3] };
  });
  return out;
}
// Dalla statistica scritta nella build alla chiave di valori(). null = non è un numero confrontabile.
export function voluta(t) {
  if (/primary core stat/i.test(t)) return 'base';
  const gradi = t.match(/\bto ((?!all\b)[a-z].*)$/i);
  if (gradi) return 'to ' + gradi[1].trim();
  const nome = affisso(t.replace(/^x?\s*%?\s*/i, ''));
  return nome ? (/^x/i.test(t) ? 'x ' : '') + nome : null;
}
export const corrisponde = (k, w) => w === 'base' ? BASE.includes(k) : w?.startsWith('to ') ? k.startsWith('to ') && somiglia(k, w) : k === w;
const cerca = (vals, w) => vals[Object.keys(vals).find(k => corrisponde(k, w))]?.v || 0;

function punteggio(nuovo, mio, v) {
  const a = valori(nuovo.righe), b = valori(mio.righe);
  return (v.statistiche || []).reduce((s, t) => {
    const w = voluta(t), x = w ? cerca(a, w) : +affissoPresente(nuovo, t), y = w ? cerca(b, w) : +affissoPresente(mio, t);
    return s + (v.prioritarie?.includes(t) ? 2 : 1) * (x - y) / (Math.max(x, y) || 1);
  }, 0);
}
export function differenze(nuovo, mio, v, lingua = 'it') {
  const a = valori(nuovo.righe), b = valori(mio.righe), cercate = (v?.statistiche || []).map(voluta);
  const scrivi = x => !x ? '0' : x.u === 'x' ? `x${x.v}%` : x.v.toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { useGrouping: 'always' }) + x.u;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => (a[k]?.v || 0) !== (b[k]?.v || 0)).map(k => {
    const x = a[k]?.v || 0, y = b[k]?.v || 0;
    return { nome: k.replace(/^x /, ''), da: scrivi(b[k]), a: scrivi(a[k]), su: x > y, voluta: cercate.some(w => corrisponde(k, w)), peso: Math.abs(x - y) / Math.max(x, y) };
  }).sort((p, q) => q.voluta - p.voluta || q.peso - p.peso);
}
// La variazione di Robustezza che il gioco stesso scrive nel riquadro, rispetto a quello che avevi addosso in quel momento.
export const robustezzaGioco = p => { const m = p.righe.join(' ').match(/([+-]\s?\d+(?:\.\d+)?)%\s*Toughness/i); return m ? parseFloat(m[1].replace(/\s/, '')) : null; };
const setDi = p => [...p.righe.join(' ').matchAll(/\+1 Set count to ([\w'’ ]+?)\./gi)].map(m => m[1]); // "Chains of Horazon:" seguito da un numero è solo un bonus, non un pezzo del set

// "Come dovrebbe essere" il pezzo sotto il mouse secondo la build. s: true c'è, false manca, null da controllare a occhio.
export function scheda(p, confronto, lingua = 'it') {
  const t = (it, en) => lingua === 'en' ? en : it, tal = ['Talismano', 'Sigillo'].includes(p.tipo), e = c => tal ? stessoSet(p, c) : haAspetto(p, c), slot = confronto.filter(c => tipoDi(c.slot) === p.tipo);
  const suo = slot.find(x => x.trovato && simili(x.trovato, p)), c = (tal && suo) || slot.find(x => e(x) && x.stato !== 'ok') || slot.find(e) || suo || slot.find(x => p.posto && x.slot.endsWith(' ' + p.posto)) || slot.find(x => x.stato !== 'ok') || slot[0];
  if (!c) return null;
  const giusto = e(c);
  if (tal) p = { ...p, righe: proprie(p) };
  const vals = valori(p.righe), testo = p.righe.join(' ').toLowerCase(), altrove = !tal && !c.unico && !giusto && confronto.find(x => !x.unico && e(x));
  const num = x => x.v.toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { useGrouping: 'always' });
  const righe = (c.statistiche || []).map(n => {
    const w = voluta(n), k = w && Object.keys(vals).find(q => corrisponde(q, w)), x = vals[k];
    const sup = superiore(p, n);
    return { ...(sup != null && { sup }), s: !!x || affissoPresente(p, n), t: n, ga: !!c.prioritarie?.includes(n), v: x ? (x.u === 'x' ? `x${num(x)}%` : num(x) + x.u) : '' };
  });
  if (c.mitico) righe.unshift({ s: eMitico(p), t: t('Versione Mitica', 'Mythic version') });
  const nota = (etichetta, v, s = null) => v && righe.push({ s, t: `${etichetta}: ${v}` });
  const tempra = c.tempra && !(c.statistiche || []).some(n => voluta(n) === voluta(c.tempra)) && voluta(c.tempra); nota(t('Tempra', 'Temper'), c.tempra, tempra && Object.keys(vals).some(q => corrisponde(q, tempra)) || null); // se è anche tra le statistiche non si sa quale delle due sia
  nota(t('Bonus set', 'Set bonus'), c.horadric);
  nota(t('Aspetto in più', 'Extra aspect'), c.trasfigura);
  if (c.gemme?.length) nota(t('Gemme e rune', 'Gems and runes'), c.gemme.join(' + '), c.gemme.every(g => testo.includes(g.toLowerCase())) || null);
  return { slot: c.slot, nome: c.nome, set: c.set || '', unico: c.unico, giusto: giusto ? true : altrove ? null : c.unico || tal || p.aspetto !== undefined ? false : null, altrove: altrove ? { nome: altrove.nome, slot: altrove.slot } : null, righe };
}

const testoHtml = h => h.replace(/<[^>]+>/g, ' ').replace(/&#(x27|0?39);/gi, '\'').replace(/&amp;/g, '&').replace(/[\u200b-\u200f\u2060-\u2064\ufeff]/g, '').replace(/\s+/g, ' ').trim();
// L'effetto di un aspetto, dalla sua pagina D4Guides.
export const leggiEffetto = html => testoHtml(html.slice(html.indexOf('<h1'))).match(/(?:Description|Descrizione) (.{20,900}?) (?:Category|Categoria) /)?.[1] || null;
// Righe di una pagina elenco: { '8721': {nome, icona, di} }. di = l'abilità a cui appartiene un potenziamento.
export const leggiElenco = (html, tipo) => Object.fromEntries(html.split('<tr').map(r => [r.match(new RegExp(`data-${tipo}-id="(\\d+)"`))?.[1], r]).filter(([id]) => id)
  .map(([id, r]) => [id, { nome: testoHtml(r.match(/db-table__name[^>]*>([^<]+)</)?.[1] || ''), icona: (r.match(/mask-image:url\((\/assets\/img\/[\w/-]+\.webp)\)/) || r.match(/src="(\/assets\/img\/[\w/-]+\.webp)"/))?.[1] || '', di: r.match(/href="[^"#]*\/([\w-]+)#/)?.[1] || '', cat: testoHtml(r.match(/<td class="hide-mobile">([^<]*)<\/td>/)?.[1] || '') }]).filter(([, x]) => x.nome)); // cat: la sezione dell'albero
// La pagina di un glifo: i bonus nell'ordine in cui sono scritti e quanto serve nella portata per attivare il secondo ("Willpower (40)").
export const leggiGlifo = html => ({ righe: [...html.matchAll(/db-section__title">[^<]*<\/h2>\s*<p class="db-section__text">([\s\S]*?)<\/p>/g)].map(m => testoHtml(m[1]).replace(/ ?(\[[x+]\])/g, '')), serve: testoHtml(html.match(/<dt>(?:Required Attribute|Caratteristica richiesta)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/)?.[1] || '') });
export const pagineGlifi = html => Object.fromEntries(html.split('<tr').map(r => [testoHtml(r.match(/db-table__name[^>]*>([\s\S]*?)<\//)?.[1] || ''), r.match(/href="(\/en\/database\/glyphs\/[\w-]+)/)?.[1]]).filter(([n, u]) => n && u)); // due classi possono avere un glifo con lo stesso nome: conta la pagina
// I nodi scritti in italiano nella pagina di un tabellone: { '9,9': {n nome, t testo} }. I dati per disegnarlo sono solo in inglese.
export const leggiNodi = html => Object.fromEntries(html.split('<li class="pbd-node ').slice(1).flatMap(x => {
  const celle = x.match(/data-cells="([^"]+)"/)?.[1], prendi = re => [...x.matchAll(re)].map(m => testoHtml(m[1]).replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/ ?(\[[x+]\])/g, '$1').replace(/ ([.,;:])/g, '$1')); if (!celle) return [];
  const n = prendi(/pbd-node__title">([\s\S]*?)<\/div>/g)[0] || '', righe = prendi(/<li><span class="gt ?">([\s\S]*?)<\/li>/g).map(r => r.replace(/^([^:]+): \+ ?([\d.]+%?(?:\[[x+]\])?)$/, '+$2 $1'));
  const t = [...righe, ...prendi(/pbd-node__(?:desc|bonus)">([\s\S]*?)<\/p>/g), ...prendi(/pbd-node__req">([\s\S]*?)<\/p>/g)].join('\n');
  return celle.split(/[ ;|]+/).map(c => [c, { n, t }]);
}));
// Le abilità nella pagina di un mercenario: { 'ground-slam': [nome, testo] }, per nome dell'immagine.
export const leggiMercenario = html => Object.fromEntries([...html.matchAll(/<img src="[^"]*\/([\w-]+)\.webp" alt="" class="db-skill-item__icon"[\s\S]{0,200}?db-skill-item__name">([^<]+)<([\s\S]*?)(?=<div class="db-skill-item">|<\/section>|<h[23] |$)/g)].reverse()
  .map(m => [m[1], [testoHtml(m[2]), testoHtml(m[3].match(/db-skill-item__desc">([\s\S]*?)<\/p>/)?.[1] || '')]]));
// L'albero di un mercenario, in ordine: la sua abilità, 2 primarie, 4 passive, 4 secondarie, 8 passive. Solo lì ogni voce dice se è attiva.
export const leggiAlbero = html => [...html.matchAll(/\/([\w-]+)\.webp" alt="" class="db-skill-item__icon"(?:(?!db-skill-item__icon)[\s\S])*?type-badge--(?:active|passive)/g)].map(m => m[1]);
// Elenco di talismani e sigilli: { 'charm 239': {nome, set, icona} }
// L'effetto di un talismano o di un sigillo: per un set solo i bonus, uno per riga.
export function leggiTalismano(html) {
  const t = testoHtml(html.slice(html.indexOf('class="tt-ip"'))).match(/(?:\d+ Item Power|Potere oggetto: \d+) (.+?) ?(?:&quot;|Requires Level|Richiede (?:il )?livello)/)?.[1] || '', set = t.search(/\(2\) Set:|Set da \(2\):/);
  const x = (set < 0 ? t : t.slice(set)).replace(/ ?\[[x+]\]| ?\[[\d.,]+ - [\d.,]+\]%?/g, '').replace(/ ([.,])/g, '$1').replace(/ ?(\(\d\) Set:|Set da \(\d\):)/g, '\n$1').replace(/ ([\w']+) : /g, '\n• $1: ').replace(/(\d (?:Charm Slots|scomparti portafortuna)) /, '$1\n');
  return (x.startsWith('+') ? x.replace(/ (?=\+ )/g, '\n') : x.replace(/(: \+ ?[\d.,]+%?) /g, '$1\n')).trim() || null; // le statistiche di un unico, una per riga
}
export const leggiTalismani = html => Object.fromEntries([...html.matchAll(/data-(charm|seal)-id="(\d+)">\s*<img src="(\/assets\/img\/[\w/-]+\.webp)"[\s\S]{0,300}?db-table__name">([^<]+)<([\s\S]{0,700}?)<\/tr>/g)]
  .map(m => [`${m[1]} ${m[2]}`, { nome: testoHtml(m[4]), set: testoHtml(m[5].match(/data-charm-set-id="\d+"[^>]*>([^<]+)/)?.[1] || ''), icona: m[3] }]));

const VOTI = { tieni: ['TIENI', 'KEEP'], prova: ['MEGLIO DEL TUO', 'BETTER THAN YOURS'], guarda: ['DA VALUTARE', 'CHECK IT'], scarta: ['PROBABILE SCARTO', 'LIKELY TRASH'] };
// null = niente da dire: è già addosso, è un talismano o un sigillo, oppure non c'è una build.
export function giudica(p, pezzi, varianti, attiva, lingua = 'it') {
  const t = (it, en) => lingua === 'en' ? en : it, nome = q => q.mostra || q.nome;
  const slot = (attiva?.pezzi || []).filter(v => tipoDi(v.slot) === p.tipo), mie = pezzi.filter(q => q.dove === 'addosso' && q.tipo === p.tipo);
  if (!slot.length || p.dove === 'addosso' || mie.some(q => simili(p, q))) return null;
  const e = (q, v) => v.unico && somiglia(q.nome, chiave(v.nome));
  const unico = slot.find(v => e(p, v)), gemelli = unico ? mie.filter(q => e(q, unico)) : [];
  const v = unico || slot[0], liberi = gemelli.length ? gemelli : mie.filter(q => !slot.some(x => e(q, x)));
  const contro = (liberi.length ? liberi : mie).map(q => [punteggio(p, q, v), q]).sort((a, b) => b[0] - a[0])[0];
  const mio = contro?.[1], rob = robustezzaGioco(p);
  const esito = (voto, perche) => ({ voto, etichetta: t(...VOTI[voto]), perche, contro: mio ? nome(mio) : '', robustezza: rob, differenze: mio ? differenze(p, mio, v, lingua) : [] });

  if (eMitico(p)) return esito('tieni', t('È un mitico: non buttarlo.', 'It\'s a Mythic: don\'t throw it away.'));
  if (unico && !gemelli.length) return esito('tieni', t('La tua build vuole questo unico.', 'Your build wants this unique.'));
  const altra = !unico && varianti.find(x => x !== attiva && x.pezzi.some(y => tipoDi(y.slot) === p.tipo && e(p, y)));
  if (altra && !pezzi.some(q => q.tipo === p.tipo && !simili(p, q) && altra.pezzi.some(y => e(p, y) && e(q, y)))) return esito('tieni', t(`Lo vuole la variante ${altra.nome}.`, `The ${altra.nome} variant wants it.`));
  // pochi bonus utili: da buttare, qualunque cosa tu indossi. Un raro serve solo come base per un aspetto, quindi deve essere quasi perfetto
  const vals = valori(p.righe), leggibile = Object.keys(vals).length > 1, stat = v.statistiche || [], utili = stat.filter(n => { const w = voluta(n); return w ? cerca(vals, w) : affissoPresente(p, n); }).length, comune = eComune(p);
  if (!unico && stat.length > 2 && (comune ? utili < 3 : leggibile && utili < 2)) return esito('scarta', t(`Ha ${utili} delle ${stat.length} statistiche che vuole la tua build.`, `It has ${utili} of the ${stat.length} stats your build wants.`));
  if (!mio) return esito('guarda', t('Non ho ancora letto quello che indossi in questo slot.', 'I haven\'t read what you\'re wearing in this slot yet.'));
  if (!leggibile) return esito('guarda', t('Non riesco a leggere bene i valori.', 'I can\'t read its stats clearly.'));
  if (!liberi.length) return esito('scarta', t(`Toglieresti ${nome(mio)}, che serve alla build.`, `You'd remove ${nome(mio)}, which your build needs.`));
  const s = contro[0] + Math.max(-1.5, Math.min(1.5, (rob || 0) / 20));
  if (s < -0.5) return esito('scarta', t(`Peggio di ${nome(mio)} per la tua build.`, `Worse than ${nome(mio)} for your build.`));
  const persi = setDi(mio).filter(x => !setDi(p).some(y => somiglia(y, x)));
  if (persi.length) return esito('guarda', t(`Perderesti un pezzo di ${persi[0]}.`, `You'd lose a piece of ${persi[0]}.`));
  if (s > 0.5 && !(rob <= -10)) return esito('prova', t(`Meglio di ${nome(mio)} per la tua build. Metti in conto aspetto, tempre e gemme.`, `Better than ${nome(mio)} for your build. Allow for aspect, tempers and gems.`));
  return esito('guarda', t(`Quasi pari a ${nome(mio)}.`, `Close to ${nome(mio)}.`));
}

// ---------- Cosa cercare ----------
export const slug = nome => nome.normalize('NFD').replace(/[̀-ͯ'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// I testi di un'abilità e dei suoi potenziamenti, in inglese e in italiano. La pagina scrive qualche nome più lungo ("Werewolf Choice modifier"): vale quello dell'elenco della classe.
export function unisciTesti(en, it, lista) {
  const nome = n => lista.some(x => x.nome === n) ? n : lista.find(x => n.startsWith(x.nome + ' '))?.nome || n;
  return { '': [en[''], it['']], ...Object.fromEntries(Object.entries(en).filter(([k]) => k).map(([k, [n, t]]) => [nome(n), [t, it[k]?.[1]]])) };
}
// Pagina oggetto di D4Guides: lista dei boss, [] = nessun boss fisso, null = la pagina non lo dice.
export function leggiFonte(html) {
  const t = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#0?39;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const m = t.match(/(?:drops from|rilasciat[oaie] da): ([^.]{2,150})\./);
  if (m) return m[1].split(/,\s*(?:and )?| and | e | & /).map(x => x.trim()).filter(Boolean);
  return /No fixed boss source|No known boss drops/i.test(t) ? [] : null;
}
// [{boss, pezzi: [{nome, stato: manca|forse|meglio, variante}]}] dal boss più utile. boss '' = nessun boss fisso, null = non si sa.
export function daCercare(varianti, attiva, pezzi, visti, fonti) {
  const nomi = new Map();
  for (const v of [attiva, ...varianti.filter(x => x !== attiva)].filter(Boolean)) for (const c of confronta(v, pezzi, visti)) {
    if (!c.unico || nomi.has(c.nome)) continue;
    const stato = c.stato === 'manca' ? 'manca' : c.stato === 'da leggere' ? 'forse' : c.trovato && (c.mancanti.length || c.nonMitico) && v === attiva ? 'meglio' : null;
    if (stato) nomi.set(c.nome, { nome: c.nome, stato, mancanti: stato === 'meglio' ? [...(c.nonMitico ? ['Mythic'] : []), ...c.mancanti] : [], variante: v === attiva ? '' : v.nome, peso: (v === attiva ? 10 : 3) * { manca: 1, forse: 0.5, meglio: 0.2 }[stato] });
  }
  const gruppi = new Map();
  for (const x of nomi.values()) {
    const boss = fonti[x.nome]?.boss;
    for (const b of !boss ? [null] : boss.length ? boss : ['']) gruppi.set(b, [...(gruppi.get(b) || []), x]);
  }
  const somma = g => g.reduce((n, x) => n + x.peso, 0);
  return [...gruppi].sort(([a, x], [b, y]) => !!b - !!a || somma(y) - somma(x)).map(([boss, g]) => ({ boss, pezzi: g.sort((a, b) => b.peso - a.peso) }));
}

// ---------- Sessioni ----------
export function leggiParagon(f) {
  if (tipoSchermata(f) !== 'personaggio') return null;
  for (const r of f.righe) { const n = +r.t.match(/^\W*paragon(?: level)?\W*(\d{1,3})\W*$/i)?.[1]; if (n) return n; }
  return null;
}
export function aggiornaSessione(sessioni, ora, dati, nuovi = 0) { // mezz'ora senza gioco = sessione nuova
  let u = sessioni.at(-1);
  if (!u || ora - u.fine > 30 * 60e3) sessioni.push(u = { inizio: ora, prima: {}, nuovi: 0 });
  u.fine = ora; u.dopo = { ...dati }; u.nuovi += nuovi;
  for (const k in dati) u.prima[k] ??= dati[k];
  return u;
}

// ---------- Ricerca delle build ----------
// Schede di una pagina elenco di D4Guides.
export const leggiSchede = html => html.split('<article class="build-card-ssr"').slice(1).map(a => {
  const via = a.match(/href="\/en\/build\/([a-z0-9-]+)"/)?.[1], [classe, tipo, ...resto] = testoHtml(a.match(/build-card-ssr__meta">([\s\S]*?)<\/span>/)?.[1] || '').replace(/^—\s*/, '').split(/\s*·\s*/);
  return via && { via, nome: testoHtml(a.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] || ''), classe, tipo: tipo || '', grado: resto.find(x => /-Tier$/i.test(x)) || '', di: resto.find(x => /^by /i.test(x))?.slice(3) || '' };
}).filter(Boolean);
// Le build che le pagine non mostrano: il nome si ricava dall'indirizzo.
export const dallaMappa = xml => [...new Set([...xml.matchAll(/<loc>[^<]*\/en\/build\/([a-z0-9-]+)<\/loc>/g)].map(m => m[1]))].map(via => {
  const [, classe, r] = via.match(/^([a-z]+)-(.+)$/) || [, '', via], su = x => x.replace(/(^|-)([a-z])/g, (_, a, b) => (a && ' ') + b.toUpperCase()), [nome, di = ''] = r.split('-by-'), liv = /-leveling/.test(nome);
  return { via, nome: su(nome.replace(/-leveling/, '').replace(/-(season-\d+)$/, '-$1')), classe: su(classe), tipo: liv ? 'Leveling' : '', grado: '', di };
});
const ALTRI_NOMI = { stregone: 'warlock', strega: 'warlock', wl: 'warlock', incantatore: 'sorcerer', incantatrice: 'sorcerer', mago: 'sorcerer', maga: 'sorcerer', barbaro: 'barbarian', tagliagole: 'rogue', ladro: 'rogue', ladra: 'rogue', paladino: 'paladin', druido: 'druid', negromante: 'necromancer', sb: 'spiritborn', livellamento: 'leveling', livellare: 'leveling', levelling: 'leveling', lvl: 'leveling', lv: 'leveling' };
const INUTILI = new Set('build builds guide guida diablo d4 best migliore migliori top per for the di da con with a an my mia'.split(' '));
const paroleDi = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/end[ -]game/g, 'endgame').split(/[^a-z0-9]+/).filter(Boolean);
function errori(a, b) { // lettere sbagliate, mancanti, in più o scambiate tra due parole
  const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const quantoVale = (p, campo) => campo.includes(p) ? 4 : campo.some(x => x.startsWith(p)) ? 3 : p.length > 2 && campo.join('').includes(p) ? 2 : p.length > 3 && campo.some(x => errori(p, x) <= (p.length > 6 ? 2 : 1)) ? 1 : 0;
// Regge errori di battitura e nomi italiani delle classi. Se nessuna build ha tutte le parole, torna le più vicine con "quasi". A pari merito prima la tua classe.
export function cercaBuild(tutte, q, classe = '') {
  const parole = paroleDi(q).filter(p => !INUTILI.has(p) && !/^(season|stagione|s?\d+)$/.test(p)).map(p => ALTRI_NOMI[p] || p), ordineG = g => 'SABCD'.indexOf(g[0] || 'Z') >>> 0;
  const r = tutte.map(b => {
    const campi = [[paroleDi(b.nome), 3], [paroleDi(`${b.classe} ${b.tipo}`), 2], [paroleDi(`${b.grado} ${b.di}`), 1]], punti = parole.map(p => Math.max(...campi.map(([c, peso]) => quantoVale(p, c) * peso)));
    return { b, trovate: punti.filter(Boolean).length, punti: punti.reduce((x, y) => x + y, 0), mia: +(b.classe === classe) };
  }), meglio = Math.max(0, ...r.map(x => x.trovate)), quasi = meglio < parole.length;
  if (quasi && !meglio) return [];
  return r.filter(x => x.trovate === meglio).sort((x, y) => y.punti - x.punti || y.mia - x.mia || ordineG(x.b.grado) - ordineG(y.b.grado)).slice(0, 200).map(x => quasi ? { ...x.b, quasi } : x.b);
}
