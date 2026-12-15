// Funzioni pure: lettura dei pezzi dal testo, confronto con la build, consigli immediati.
export const ROBUSTEZZA = [30e3, 50e3, 80e3, 125e3, 200e3, 320e3, 500e3, 800e3, 1.3e6, 2e6, 3.2e6, 5e6]; // Maxroll, Tormento 1-12
export const SLOT = ['Elmo', 'Torso', 'Guanti', 'Pantaloni', 'Stivali', 'Amuleto', 'Anello 1', 'Anello 2', 'Arma', 'Arma 1', 'Arma 2', 'Arma 3', 'Arma 4', 'Mano secondaria'];
export const piuArmi = classe => /barb|rogue/i.test(classe); // Barbaro (4) e Ladro (3) hanno solo armi: le altre classi un'arma e, se c'è posto, la mano secondaria
const ARMI_D4 = { 9: 1, 10: 2, 11: 3, 12: 4, 14: 3 }; // D4Guides: 11 e 12 le armi a due mani del Barbaro, 13 lo scudo del Paladino, 14 l'arco o la balestra del Ladro
const slotD4 = (n, classe) => n <= 8 ? SLOT[n - 1] : piuArmi(classe) ? ARMI_D4[n] && 'Arma ' + ARMI_D4[n] : { 9: 'Arma', 10: 'Mano secondaria', 13: 'Mano secondaria' }[n];
const TIPI = [['Elmo', /\bhelm\b/i], ['Torso', /\bchest\b/i], ['Guanti', /\bgloves\b/i], ['Pantaloni', /\bpants\b/i], ['Stivali', /\bboots\b/i],
  ['Amuleto', /\bamulet\b/i], ['Anello', /\bring\b/i], ['Talismano', /\bcharm\b/i], ['Sigillo', /\bseal\b/i], ['Mano secondaria', /\b(focus|totem|shield|tome|off-?hand)\b/i],
  ['Arma', /\b(sword|axe|mace|dagger|wand|staff|scythe|polearm|bow|crossbow|glaive|quarterstaff|flail)\b/i]];

export const parole = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]s\b/g, '').match(/[a-z]+|\d[\d.,]*/g) || [];
export function vicine(a, b) { // uguali, o a una lettera di distanza se lunghe: l'OCR sbaglia spesso un carattere
  if (a === b) return true;
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const contiene = (testo, cerca) => { const t = parole(testo), c = parole(cerca); return c.length > 0 && c.every(p => t.some(q => vicine(p, q))); };
export const chiave = nome => (nome || '').replace(/^aspect of( the)?\s+|\s+aspect$/i, '').trim();

// I titoli hanno un carattere decorativo che l'OCR sbaglia molto ("NAMELESS" -> "NATTIELESS"):
// cerca k dentro il testo tollerando fino al 25% di lettere sbagliate.
const lettere = s => parole(s).join('').replace(/[^a-z]/g, '');
export function distanza(t, c) { // errori per trovare c dentro t
  let riga = Array(t.length + 1).fill(0);
  for (let i = 1; i <= c.length; i++) {
    const n = [i];
    for (let j = 1; j <= t.length; j++) n[j] = Math.min(riga[j] + 1, n[j - 1] + 1, riga[j - 1] + (c[i - 1] !== t[j - 1]));
    riga = n;
  }
  return Math.min(...riga);
}
export function somiglia(testo, k) {
  const c = lettere(k);
  return !!c && distanza(lettere(testo), c) <= Math.floor(c.length * 0.25);
}

// Un riquadro oggetto = la riga "Item Power" più le righe vicine nella stessa colonna.
const FINE = /sell value|unsellable|requires level|scroll down|^\W*(store|take|withdraw|equip|unequip|link|drop|compare|mark as junk)\W*$/i;
export function leggiPezzi({ righe = [], larghezza: W, altezza: H }) {
  const out = [];
  for (const a of righe.filter(r => /[il1]tem\s*p.?wer/i.test(r.t))) {
    const col = righe.filter(r => !/^\W*scroll up\W*$/i.test(r.t) && r.x > a.x - 0.012 * W && r.x < a.x + 0.19 * W).sort((p, q) => p.y - q.y || p.x - q.x);
    const i = col.indexOf(a), blocco = [a];
    // sopra: fino alla fascia EQUIPPED se c'è (una riga del titolo può mancare), altrimenti finché le righe sono vicine
    const cima = col.findLastIndex((r, k) => k < i && a.y - r.y < 0.2 * H && /^\W*equipped\W*$/i.test(r.t));
    if (cima >= 0) blocco.unshift(...col.slice(cima, i));
    else for (let k = i - 1, y = a.y; k >= 0 && y - col[k].y < 0.062 * H && a.y - col[k].y < 0.14 * H; y = col[k--].y) blocco.unshift(col[k]);
    for (let k = i + 1, y = a.y; k < col.length && !FINE.test(col[k].t) && col[k].y - y < 0.07 * H; y = col[k++].y) blocco.push(col[k]);
    const testa = blocco.slice(0, blocco.indexOf(a)).map(r => r.t).filter(t => /[a-z]{3}/i.test(t) && !/^\W*equipped\W*$/i.test(t));
    const n = testa.findIndex(t => /^\W*(ancestral|horadric|common|magic|rare|legendary|unique|mythic|set)\b/i.test(t)), classe = testa.slice(n).join(' ');
    const tipo = TIPI.find(([, re]) => re.test(classe))?.[0];
    if (n < 1 || !tipo || blocco.length < testa.length + 2) continue; // riquadro ancora in dissolvenza o coperto: si riprova alla lettura dopo
    out.push({ nome: testa.slice(0, n).join(' '), tipo, potere: +(a.t.match(/\d{3,4}/)?.[0] || 0),
      addosso: blocco.some(r => /^\W*equipped\b/i.test(r.t)), box: { x: a.x, y: blocco[0].y }, righe: blocco.map(r => pulisci(r.t)).filter(Boolean) });
  }
  return out;
}
// Stesso oggetto = quasi le stesse parole E quasi gli stessi numeri. Conta quanto il riquadro più corto sta nell'altro,
// così un riquadro scorso a metà resta lo stesso pezzo e due unici uguali con valori diversi restano due.
function dentro(a, b) {
  const [corto, lungo] = a.size < b.size ? [a, b] : [b, a];
  let n = 0; for (const p of corto) if (lungo.has(p)) n++;
  return corto.size ? n / corto.size : 1;
}
// Potere, armatura di base, intervalli [a - b] e Robustezza non distinguono due pezzi dello stesso tipo: contano solo i valori usciti.
const tiri = righe => new Set(righe.filter(r => !/item\s*p.?wer|^\d[\d.,]* (armor|all resist)|^[+-]?[\d.]+%$|^[\d.,]+\]/i.test(r)).flatMap(r => parole(r.replace(/\[[^\]]*\]?|\([^)]*\)?/g, ' ')).filter(t => /\d/.test(t))));
const intestazione = (p, re) => p.righe.slice(0, Math.max(0, p.righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r)))).some(r => re.test(r));
export const eMitico = p => !!p.mitico || intestazione(p, /^\W*((ancestral|horadric)\W*)*m.{1,2}h[il1]c\b/i); // la riga del tipo: "Mythic Unique Helm", anche letta "Ancestral'Mythic"
export const eComune = p => intestazione(p, /^\W*((ancestral|horadric)\W*)*(common|magic|rare)\b/i);
// Lo stesso riquadro riletto mentre il mouse è fermo: qui il titolo può essere letto male, quindi contano testo e numeri.
export const riletto = (a, b) => a.tipo === b.tipo && !(a.potere && b.potere && a.potere !== b.potere) && dentro(new Set(parole(a.righe.join(' ')).filter(t => !/\d/.test(t))), new Set(parole(b.righe.join(' ')).filter(t => !/\d/.test(t)))) > 0.6 && dentro(tiri(a.righe), tiri(b.righe)) > 0.6;
export function simili(a, b) {
  if (a.tipo !== b.tipo || eMitico(a) !== eMitico(b) || (a.potere && b.potere && a.potere !== b.potere)) return false;
  const nomi = x => new Set(parole(x.join(' ')).filter(t => !/\d/.test(t))), p = proprie(a), q = proprie(b);
  if (a.tipo === 'Talismano' && runa(a) && runa(b) && runa(a) !== runa(b)) return false;
  return dentro(nomi(p), nomi(q)) > 0.75 && dentro(tiri(p), tiri(q)) > 0.6;
}
// I talismani dello stesso set hanno in fondo lo stesso lungo testo del set: conta solo quello che c'è prima.
export function proprie(p) {
  if (p.tipo !== 'Talismano') return p.righe;
  const set = p.righe.find(r => /\(\d\/\d\)$/.test(r))?.replace(/\s*\(\d\/\d\)$/, ''), i = p.righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r));
  const fine = p.righe.findIndex((r, k) => k > i && ((set && lettere(r) === lettere(set)) || /\(\d\) set:|\(\d\/\d\)$/i.test(r)));
  return fine < 0 ? p.righe : p.righe.slice(0, fine);
}
const RUNE = ['phoba', 'fer', 'mlor', 'linta', 'beru'];
const runaIn = t => RUNE.map(r => [Math.min(...parole(t).map(q => q === r ? 0 : distanza(q, r))), r]).filter(([d, r]) => d <= (r === 'fer' ? 0 : 2)).sort((a, b) => a[0] - b[0])[0]?.[1];
export const runa = p => runaIn(p.nome);
// Nel riquadro ci sono i nomi dei cinque pezzi del set, scritti chiari: quello con la runa del titolo è il suo.
export function nomeTalismano(p) {
  const r = runa(p), i = p.righe.findIndex(x => /[il1]tem\s*p.?wer/i.test(x));
  const riga = r && p.righe.slice(i + 1).map(x => x.match(/(\p{L}{3,6}) ((?:of|de[l'’]?\p{L}*) .+?)(?: .)?$/u)).find(x => x && runaIn(x[1]) === r);
  return riga ? `${r === 'beru' ? 'Berú' : r[0].toUpperCase() + r.slice(1)} ${riga[2]}` : null;
}
// Da dove punta il mouse: Anello 1 o 2, Talismano 1-6 in senso orario dall'alto. Distanze dal bordo destro e dall'alto, in altezze di schermo.
const CENTRI = { Anello: [[0.0569, 0.2924], [0.0569, 0.38]], Talismano: [[0.3278, 0.2194], [0.2049, 0.2896], [0.2049, 0.4278], [0.3278, 0.4972], [0.4507, 0.4278], [0.4507, 0.2896]] };
export function postoMouse({ mx, my, larghezza: W, altezza: H }, tipo) {
  const d = (CENTRI[tipo] || []).map(([x, y], i) => [Math.hypot((W - mx) / H - x, my / H - y), i + 1]).sort((a, b) => a[0] - b[0])[0];
  return d && d[0] < 0.06 ? d[1] : undefined;
}
// Quale aspetto della build c'è sul pezzo: dal nome, oppure dal testo dell'effetto. '' = letto, ma è un altro. undefined = non si sa.
export function aspettoDi(p, descrizioni) {
  if (intestazione(p, /\bunique\b/i)) return ''; // un unico non ha un aspetto della build, anche se il suo testo ne ricorda uno
  const nomi = Object.keys(descrizioni), k = nomi.find(n => somiglia(p.nome, chiave(n)));
  if (k) return k;
  const i = p.righe.findIndex(r => /imprinted|impress/i.test(r)), j = p.righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r)), t = parole(p.righe.slice(Math.max(i, j)).join(' ')).filter(q => !/\d/.test(q));
  const voti = nomi.map(n => [Math.max(0, ...descrizioni[n].map(d => { const c = [...new Set(parole(d).filter(q => q.length > 2 && !/\d/.test(q)))]; return c.length ? c.filter(q => t.some(x => vicine(x, q))).length / c.length : 0; })), n]).sort((a, b) => b[0] - a[0]);
  return voti[0]?.[0] > 0.7 ? voti[0][1] : i >= 0 && t.length > 8 && nomi.length ? '' : undefined;
}

// Corregge gli errori tipici dell'OCR su questo gioco: "]%" letto "1%" o "10/0", "%" letto "96" o "0/0", parole attaccate.
export function pulisci(t) {
  return t.replace(/^[^\w+\-[("]+/, '').replace(/^[0op] (?=[+x]\s?\d)/i, '')
    .replace(/(\[[^\]]*-\s*|^\s*-\s+|^)(\d[\d.,]*?)(?:(?<=\d)10\/0)/, '$1$2]%')
    .replace(/(\[[^\]]*-\s*|^\s*-\s+)(\d[\d.,]*?)(?:(?<=\d)1%)/, '$1$2]%')
    .replace(/(\[\d[\d.,]*\s?-\s?\d[\d.,]*)1$/, '$1]').replace(/^(\d,\d{3})1$/, '$1]').replace(/(\d\.\d)96(?=\s|$)/g, '$1%')
    .replace(/(\d)0\/0/g, '$1%')
    .replace(/(?<![\d.,])(\d{1,3})96(?=\s*(?:\[|Movement Speed|Gold|Attack Speed|Critical|Dominance|Cooldown))/gi, '$1%')
    .replace(/\bX[Il1] ?(\d)%/g, 'x1$1%').replace(/(\d) %/g, '$1%').replace(/(\d), (\d{3})\b/g, '$1,$2')
    .replace(/(\d)([A-Z][a-z])/g, '$1 $2').replace(/([a-z]{2})([A-Z][a-z])/g, '$1 $2').trim();
}
// Nome leggibile: quello vero se è in una build, altrimenti il titolo letto, ripulito.
const LETTE_MALE = { Aritior: 'Armor', Mall: 'Mail' }; // parole che l'OCR sbaglia sempre allo stesso modo nel carattere dei titoli
export function nomePulito(p, noti) {
  const tal = p.tipo === 'Talismano' && nomeTalismano(p);
  if (tal) return tal;
  const vero = noti.filter(n => (p.tipo !== 'Talismano' || !runaIn(n)) && somiglia(p.nome, n)).sort((a, b) => b.length - a.length)[0];
  if (vero) return vero;
  return (p.nome.replace(/\bscroll (up|down)\b/gi, '').match(/[\p{L}'’-]{2,}/gu) || [p.tipo]).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).map(w => LETTE_MALE[w] || w).join(' ');
}
// Che pannello è aperto, per salvarne un'immagine senza chiedere niente al giocatore.
export function tipoSchermata({ righe = [], larghezza: W, altezza: H, celle }) {
  if (celle) return 'paragon'; // la linguetta Paragon è quella accesa
  const vede = re => righe.some(r => re.test(r.t));
  if (righe.some(r => /^\W*stash?\W*$/i.test(r.t) && r.x < 0.35 * W && r.y < 0.15 * H)) return 'cassa';
  if (vede(/stats & materials/i)) return 'personaggio';
  if (vede(/paragon/i) && vede(/glyph|points? (available|spent)|board/i)) return 'paragon';
  return vede(/skill tree|skill points?/i) ? 'abilita' : null;
}
// Chi è stato sostituito non è più addosso: tiene i più recenti per ogni tipo.
export function aggiornaAddosso(pezzi, classe = '') {
  const posti = { Anello: 2, Talismano: 6, Arma: /barb/i.test(classe) ? 4 : /rogue/i.test(classe) ? 3 : 1 };
  for (const p of pezzi) if (p.dove === 'addosso' && p.posto && pezzi.some(q => q !== p && q.dove === 'addosso' && q.tipo === p.tipo && q.posto === p.posto && (q.visto || 0) > (p.visto || 0))) p.dove = 'inventario'; // stesso posto: vale l'ultimo visto
  for (const tipo of new Set(pezzi.map(p => p.tipo)))
    pezzi.filter(p => p.tipo === tipo && p.dove === 'addosso').sort((a, b) => (b.visto || 0) - (a.visto || 0)).slice(posti[tipo] || 1).forEach(p => { p.dove = 'inventario'; });
}

// Dal mouse: a destra c'è il personaggio (sopra i pezzi addosso, sotto l'inventario), a sinistra la cassa.
// null = oggetto a terra, dal mercante o altro: non è tuo, non va salvato.
export function doveMouse({ righe = [], mx, my, larghezza: W, altezza: H }) {
  const vede = re => righe.some(r => re.test(r.t));
  if (mx > 0.64 * W && mx <= W) return vede(/^(character|equipment)\b|stats & materials|^\W*(store|equip|unequip|drop|mark as junk)\W*$/i) ? (my < 0.62 * H ? 'addosso' : 'inventario') : null;
  return mx >= 0 && mx < 0.5 * W && vede(/\bstash?\b/i) ? 'cassa' : null;
}

const STAT = { robustezza: /^toughness/i, vita: /^maximum life/i, armatura: /^armor(?! ?&)/i, fisico: /^physical resist/i, fuoco: /^fire resist/i,
  fulmine: /^lightning resist/i, freddo: /^cold resist/i, veleno: /^poison resist/i, ombra: /^shadow resist/i, volonta: /^willpower/i };
const numero = t => { const m = t.replace(/[Øø]/g, '0').match(/(\d{1,3}(?:[.,]\d{3})+|\d+)\s*$/); return m ? +m[1].replace(/[.,]/g, '') : null; };
export function leggiStat({ righe = [], larghezza: W }) {
  const s = {};
  if (!righe.some(r => /armor\s*&\s*resist|^weapon damage$/i.test(r.t)) && righe.filter(r => /^\w+ resistance/i.test(r.t)).length < 4) return s;
  for (const [k, re] of Object.entries(STAT)) for (const r of righe) {
    if (!re.test(r.t)) continue;
    const accanto = righe.filter(q => q !== r && Math.abs(q.y - r.y) < r.h && q.x > r.x && q.x - r.x < 0.2 * W).sort((p, q) => p.x - q.x)[0];
    const sotto = righe.find(q => Math.abs(q.x - r.x) < 0.01 * W && q.y > r.y && q.y - r.y < 2.5 * r.h); // pannello laterale: numero sotto il nome
    const v = numero(r.t) ?? (accanto && numero(accanto.t)) ?? (sotto && numero(sotto.t));
    if (v > 0) { s[k] = v; break; }
  }
  return s;
}
export function leggiTormento({ righe = [] }) {
  const R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  for (const r of righe) { const m = r.t.match(/^torment\s+([IVXl1]+)$/i); if (m) { const n = R.indexOf(m[1].replace(/[l1]/g, 'I').toUpperCase()) + 1; if (n) return n; } }
  return null;
}

const VUOTE = new Set(['primary', 'core', 'stat', 'skill', 'ranks', 'rank', 'to', 'of', 'by', 'the', 'x', 'per', 'second', 'reduce']);
// Il gioco scrive "+[min - max]" solo per la statistica principale: se l'OCR ne ha perso il nome ("+180 +[150 - 180]") lo dice la classe.
const PRINCIPALE = { Barbarian: 'Strength', Paladin: 'Strength', Rogue: 'Dexterity', Spiritborn: 'Dexterity', Sorcerer: 'Intelligence', Necromancer: 'Intelligence', Druid: 'Willpower', Warlock: 'Willpower' };
export const conPrincipale = (righe, classe) => PRINCIPALE[classe] ? righe.map(r => r.replace(/^(\+\d{2,3}) (\+\[[\d\s-]+\])$/, `$1 ${PRINCIPALE[classe]} $2`)) : righe;
// Solo le statistiche del pezzo: senza il testo del potere o dell'aspetto, e senza le gemme che il gioco scrive subito dopo (si tolgono e si rimettono altrove).
const INIZIO = /^([+x]\s?\d|\d[\d.,]*%)/i;
export function soloAffissi(righe) {
  const i = righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r)), punto = i < 0 ? -1 : righe.findIndex((r, k) => k > i && (/^imprinted/i.test(r) || /[^.]\.$/.test(r) && (!INIZIO.test(r) || /set count/i.test(r))));
  if (punto < 0) return righe;
  const ultimo = righe.slice(0, punto).findLastIndex(r => INIZIO.test(r));
  return righe.slice(0, ultimo > i ? Math.min(punto, ultimo + 4) : punto);
}
export function affissoPresente(pezzo, affisso) {
  const cerca = parole(affisso).filter(p => !VUOTE.has(p) && !/\d/.test(p)).join(' ');
  if (!cerca || /weapon damage/i.test(affisso)) return true; // "Primary Core Stat" e simili sono fissi sul pezzo
  // il secondo controllo copre le parole attaccate dall'OCR ("MaximumLife")
  return soloAffissi(pezzo.righe).some((r, i, righe) => contiene(r + ' ' + (righe[i + 1] || ''), cerca) || lettere(r).includes(lettere(cerca)));
}
// visti = unici riconosciuti dall'icona [{nome, dove}]: si sa che ci sono, non con che valori.
export const haAspetto = (p, v) => !v.unico && p.aspetto !== undefined ? p.aspetto === v.nome : somiglia(p.nome, chiave(v.nome));
// Superiore (Greater Affix): il gioco toglie l'intervallo [min - max] solo da quelli. null = non si capisce.
export function superiore(p, n) {
  const pezzi = [];
  for (const r of p.righe) { if (/^[+x]\s?\d|^\d[\d.,]*%/.test(r)) pezzi.push([r]); else if (pezzi.length && !/item power|^(imprinted|requires)/i.test(r)) pezzi.at(-1).push(r); }
  const righe = pezzi.slice(0, 5).map(x => x.slice(0, 3).join(' '));
  if (!righe.some(r => r.includes('['))) return null; // intervalli spenti nelle opzioni del gioco
  // le stelle nel titolo dicono quanti sono: se non tornano, un intervallo è stato letto male e non si afferma niente
  if (righe.filter(r => !r.includes('[')).length > (p.righe.slice(0, 5).join(' ').match(/\*/g) || []).length) return null;
  const i = pezzi.findIndex(x => affissoPresente({ righe: [x.slice(0, 2).join(' ')] }, n));
  return i < 0 || i > 4 ? null : !righe[i].includes('[');
}
export function confronta(variante, pezzi, visti = []) {
  const usati = new Set(), numero = v => +v.slot.match(/ (\d)$/)?.[1] || 0;
  return (variante?.pezzi || []).map(v => {
    const tipo = v.slot.replace(/ \d$/, '');
    const giusti = pezzi.filter(p => !usati.has(p) && p.tipo === tipo && haAspetto(p, v));
    const trovato = giusti.sort((a, b) => (v.mitico ? eMitico(b) - eMitico(a) : 0) || (b.dove === 'addosso') - (a.dove === 'addosso') || b.potere - a.potere)[0];
    if (trovato) usati.add(trovato);
    return { ...v, trovato, nonMitico: !!(v.mitico && trovato && !eMitico(trovato)), stato: !trovato ? 'manca' : trovato.dove === 'addosso' ? 'ok' : 'da mettere',
      mancanti: trovato ? (v.statistiche || []).filter(s => !affissoPresente(trovato, s)) : [] };
  }).map(r => {
    if (r.stato === 'ok') return r;
    const tipo = r.slot.replace(/ \d$/, ''), liberi = pezzi.filter(p => p.dove === 'addosso' && p.tipo === tipo && !usati.has(p)), attuale = liberi.find(p => p.posto === numero(r)) || liberi[0];
    if (attuale) usati.add(attuale);
    const mancanti = attuale ? (r.statistiche || []).filter(s => !affissoPresente(attuale, s)) : [];
    // Un aspetto vale su qualunque pezzo: se lo porti in un altro slot va bene così.
    const altrove = !r.unico && attuale && pezzi.find(p => p.dove === 'addosso' && p !== attuale && haAspetto(p, r));
    if (altrove) return { ...r, stato: 'scambiato', trovato: attuale, su: altrove.tipo + (altrove.posto ? ' ' + altrove.posto : ''), mancanti };
    if (r.stato === 'manca' && !r.unico && attuale) return { ...r, stato: 'aspetto', diverso: attuale.aspetto !== undefined, trovato: attuale, mancanti };
    const icona = r.stato === 'manca' && visti.find(v => v.nome === r.nome);
    if (icona) return { ...r, attuale, stato: 'visto', dove: icona.dove };
    return { ...r, attuale, stato: r.stato === 'manca' && !attuale ? 'da leggere' : r.stato };
  });
}
// Talismani e sigillo. I pezzi dello stesso set si equivalgono: conta quanti ne porti, non quale runa.
export const stessoSet = (p, v) => v.set ? p.righe.some(r => [v.set, v.setIt].some(s => s && lettere(r).length < lettere(s).length + 6 && somiglia(r, s))) : [v.nome, v.nomeIt].some(n => n && somiglia(p.nome, n));
export function confrontaTalismani(variante, pezzi) {
  const miei = pezzi.filter(p => p.tipo === 'Talismano'), usati = new Set(), voluti = (variante?.charm || []).map((v, i) => ({ ...v, unico: !v.set, slot: 'Talismano ' + (i + 1) }));
  const esatto = (p, v) => stessoSet(p, v) && (!v.set || runa(p) === runaIn(v.nome.split(' ')[0])), prendi = (v, prova) => {
    if (v.trovato) return;
    v.trovato = miei.find(p => !usati.has(p) && prova(p, v)); if (v.trovato) usati.add(v.trovato);
  };
  for (const prova of [(p, v) => p.dove === 'addosso' && esatto(p, v), (p, v) => p.dove === 'addosso' && stessoSet(p, v), esatto, stessoSet]) for (const v of voluti) prendi(v, prova);
  const addosso = miei.filter(p => p.dove === 'addosso'), altri = addosso.filter(p => !usati.has(p));
  const out = voluti.map(v => ({ ...v, stato: v.trovato ? v.trovato.dove === 'addosso' ? 'ok' : 'da mettere' : addosso.length < 6 ? 'da leggere' : 'manca', attuale: v.trovato?.dove === 'addosso' ? undefined : altri.shift(),
    mancanti: v.trovato ? (v.statistiche || []).filter(s => !affissoPresente({ righe: proprie(v.trovato) }, s)) : [] }));
  const s = variante?.sigillo, mio = pezzi.filter(p => p.tipo === 'Sigillo').sort((a, b) => (b.dove === 'addosso') - (a.dove === 'addosso')), giusto = s && mio.find(p => stessoSet(p, s)), su = mio.find(p => p.dove === 'addosso');
  if (s) out.unshift({ ...s, unico: true, slot: 'Sigillo', statistiche: [], mancanti: [], trovato: giusto, attuale: giusto === su ? undefined : su, stato: giusto ? giusto.dove === 'addosso' ? 'ok' : 'da mettere' : su ? 'manca' : 'da leggere' });
  return out;
}
const IN_INGLESE = { Elmo: 'Helm', Torso: 'Chest', Guanti: 'Gloves', Pantaloni: 'Pants', Stivali: 'Boots', Amuleto: 'Amulet', Anello: 'Ring', Arma: 'Weapon', 'Mano secondaria': 'Offhand', Talismano: 'Charm', Sigillo: 'Seal',
  addosso: 'equipped', inventario: 'inventory', cassa: 'stash', fisico: 'physical', fuoco: 'fire', fulmine: 'lightning', freddo: 'cold', veleno: 'poison', ombra: 'shadow' };
export const traduci = (x, lingua) => lingua !== 'en' ? x : IN_INGLESE[x] || x.replace(/^(.+) (\d)$/, (_, a, n) => `${IN_INGLESE[a] || a} ${n}`);
export function consigli(confronto, s = {}, lingua = 'it') {
  const out = [], t = (it, en) => lingua === 'en' ? en : it, n_ = x => traduci(x, lingua);
  const num = n => n.toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { useGrouping: 'always' }), nome = p => p.mostra || p.nome;
  for (const c of confronto) if (c.stato === 'da mettere') out.push({ peso: 100, t: t(`Prova ${c.nome}`, `Try ${c.nome}`),
    d: t(`Ce l'hai già (${c.trovato.dove}). Slot: ${c.slot}.`, `You already own it (${n_(c.trovato.dove)}). Slot: ${n_(c.slot)}.`) + (c.attuale ? t(` Ora hai ${nome(c.attuale)}.`, ` You're wearing ${nome(c.attuale)}.`) : '') });
  for (const c of confronto) if (c.stato === 'visto' && c.dove !== 'addosso') out.push({ peso: 95, t: t(`Prova ${c.nome}`, `Try ${c.nome}`),
    d: t(`Dall'icona sembra che tu ce l'abbia (${c.dove}). Slot: ${c.slot}.`, `By its icon you seem to own it (${n_(c.dove)}). Slot: ${n_(c.slot)}.`) });
  const basse = ['fisico', 'fuoco', 'fulmine', 'freddo', 'veleno', 'ombra'].filter(k => s[k] && s[k] < 4000).sort((a, b) => s[a] - s[b]);
  if (basse.length) out.push({ peso: 90, t: t('Alza la resistenza ', 'Raise your resistance: ') + basse.slice(0, 2).map(n_).join(t(' e ', ' and ')),
    d: `${basse.map(k => `${n_(k)} ${num(s[k])}`).join(', ')}. ${t('Primo obiettivo', 'First goal')}: ${num(4000)} ${t('ciascuna', 'each')}.` });
  const daLeggere = confronto.filter(c => c.stato === 'da leggere').map(c => n_(c.slot));
  if (daLeggere.length) out.push({ peso: 30, t: t('Pezzi non ancora visti', 'Items not seen yet'), d: t(`${daLeggere.join(', ')}. Li leggo la prossima volta che ci passi sopra il mouse.`, `${daLeggere.join(', ')}. I'll read them next time you hover over them.`) });
  for (const c of confronto) {
    if (c.stato === 'manca') out.push({ peso: c.unico ? 80 : 60, t: t(`Non trovo ${c.nome}`, `${c.nome} not found`), d: t(`Slot: ${c.slot}. Ora hai ${nome(c.attuale)}. Non è tra i pezzi letti finora.`, `Slot: ${n_(c.slot)}. You're wearing ${nome(c.attuale)}. It isn't among the items read so far.`) });
    if (c.nonMitico) out.push({ peso: 70, t: `${n_(c.slot)}: ${t('serve la versione Mitica', 'needs the Mythic version')}`, d: t(`${c.nome} è giusto, ma la build lo vuole Mitico e il tuo è un unico normale. Cubo Horadrico: unico Ancestrale + 5 Scintille Splendenti, le statistiche restano. Puoi indossarne solo 1 creato così: gli altri devono cadere già Mitici.`, `${c.nome} is right, but the build wants it Mythic and yours is a normal Unique. Horadric Cube: Ancestral Unique + 5 Resplendent Sparks, it keeps its stats. You can wear only 1 made this way: the others must drop as Mythic.`) });
    if (['ok', 'aspetto', 'scambiato'].includes(c.stato) && c.mancanti.length) out.push({ peso: 50 + c.mancanti.length, t: `${n_(c.slot)}: ${t('manca', 'missing')} ${c.mancanti[0]}`, d: `${t('La build vuole anche', 'The build also wants')}: ${c.mancanti.join(', ')}.` });
  }
  if (s.robustezza) {
    const g = ROBUSTEZZA.findIndex(r => r > s.robustezza);
    if (g >= 0) out.push({ peso: 40, t: t(`Robustezza: ${num(ROBUSTEZZA[g] - s.robustezza)} al prossimo gradino`, `Toughness: ${num(ROBUSTEZZA[g] - s.robustezza)} to the next step`),
      d: t(`Maxroll consiglia ${num(ROBUSTEZZA[g])} per Tormento ${g + 1}. È un'indicazione, non un obbligo.`, `Maxroll suggests ${num(ROBUSTEZZA[g])} for Torment ${g + 1}. It's a guideline, not a requirement.`) });
  }
  return out.sort((a, b) => b.peso - a.peso);
}

// talismani: { 'charm 239': {nome, set, icona, nomeIt, setIt} }, dalle pagine elenco di D4Guides.
// abilita, glifi, tabelloni: { id: {nome, icona, di} }, dalle stesse pagine.
const icona = x => /^\/assets\/img\/[\w/-]+\.webp$/.test(x || '') ? x : '';
const mercenari = m => !m ? null : { primo: m.primary?.mercName ? { nome: m.primary.mercName, abilita: (m.primary.skillOrder || []).map(a => ({ nome: a.name, icona: icona(a.icon) })) } : null,
  rinforzo: m.reinforcement?.mercName ? { nome: m.reinforcement.mercName, abilita: m.reinforcement.skillName || '', icona: icona(m.reinforcement.skillIconPath), testo: m.reinforcement.skillDesc || '', quando: m.reinforcement.opportunityName || '', iconaQuando: icona(m.reinforcement.opportunityIconPath) } : null };
// Il sito manda un elenco con dei buchi come oggetto {0: a, 2: b}: qui torna un elenco, con i numeri al loro posto.
const elenco = x => Array.isArray(x) ? x : Object.assign([], x);
// Qualche statistica arriva con i numeri dentro ("+[6.0 - 8.0]% Lucky Hit Chance"): conta solo quale statistica è.
export const statisticaD4 = t => t.replace(/^\+?\[[\d.,\s-]+\]\s*/, '').replace(/^\+?[\d.,]+%\[x\]\s*/, 'x% ').replace(/^\+?[\d.,]+%\s+/, '% ').replace(/^%(?=\S)/, '% ');
export function daD4Guides(d, talismani = {}, { abilita = {}, glifi = {}, tabelloni = {} } = {}) {
  const varianti = (d.variants?.length ? d.variants : [d]).map(v => ({
    nome: v.name || 'Principale',
    pezzi: Object.entries(v.gear_setup || {}).filter(([n, g]) => g?.itemName && slotD4(+n, d.class_name)).map(([n, g]) => ({
      slot: slotD4(+n, d.class_name), nome: g.itemName, unico: g.itemType === 'item', mitico: !!g.mythic, icona: /^\/assets\/img\/[\w/-]+\.webp$/.test(g.iconPath || '') ? g.iconPath : '', statistiche: elenco(g.stats).map(s => s.text).filter(Boolean).map(statisticaD4),
      prioritarie: elenco(g.stats).filter(s => s.ga && s.text).map(s => statisticaD4(s.text)), tempra: statisticaD4(g.tempering?.text || ''), horadric: g.horadric?.text || '', trasfigura: g.transfigureAspect?.text || g.transfigure?.text || '',
      gemme: elenco(g.gems).map(x => x?.gemName || x?.runeName).filter(Boolean) })),
    paragon: elenco(v.paragon_setup).filter(Boolean).map(b => `${b.boardName}: glifo ${b.glyphName || '-'} ${b.glyphLevel || ''}`),
    abilita: [...new Set([...elenco(v.skill_slots), ...Object.keys(v.skill_allocation || {}).map(Number)])].filter(i => abilita[i]).map(i => ({ ...abilita[i], gradi: v.skill_allocation?.[i] || 0, tasto: elenco(v.skill_slots).indexOf(i) + 1 })),
    tabelloni: elenco(v.paragon_setup).filter(Boolean).map(b => ({ nome: b.boardName, icona: tabelloni[b.boardId]?.icona || '', id: b.boardId, padre: b.parentSlot ?? null, uscita: b.parentExitGate || '', rotazione: +b.rotation || 0, nodi: elenco(b.allocatedNodes).filter(n => /^\d+,\d+$/.test(n)), glifo: b.glyphName || '', iconaGlifo: glifi[b.glyphId]?.icona || '', livello: +b.glyphLevel || 0 })),
    charm: elenco(v.talisman_setup?.charms).map((id, i) => talismani['charm ' + id] && { ...talismani['charm ' + id], statistiche: elenco(v.talisman_setup.charm_affixes?.[i]).map(x => x.name) }).filter(Boolean),
    sigillo: talismani['seal ' + v.talisman_setup?.seal_id] || null,
    talismani: elenco(v.talisman_setup?.charm_affixes).map(a => elenco(a).map(x => x.name).join(' + ')),
    mercenari: mercenari(v.mercenaries_setup || d.mercenaries_setup), pregi: elenco(v.strengths_weaknesses?.en?.strengths), difetti: elenco(v.strengths_weaknesses?.en?.weaknesses),
    note: (v.guide_text_en || d.guide_text_en || '').replace(/@\[([^|\]]+)[^\]]*\]\([^)]*\)/g, '$1').slice(0, 20000) }));
  return { titolo: d.title, classe: d.class_name || '', varianti };
}
