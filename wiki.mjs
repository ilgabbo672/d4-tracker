// Wiki sul PC: pagine di D4Guides ridotte a voci di testo, con una ricerca immediata. Nessuna rete qui dentro.
const pulito = h => h.replace(/<(script|style|svg|nav|aside|form|button)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/[\u200b-\u200f\u2060-\u2064\ufeff]/g, '').replace(/&#(x27|0?39);/gi, '\'').replace(/&quot;/g, '"').replace(/&(nbsp|times|middot|rarr);/g, x => ({ '&times;': 'x', '&middot;': '·' })[x] || ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const corpo = html => { const i = html.search(/<h1/i), f = html.search(/<footer/i); return html.slice(Math.max(0, i), f > i ? f : undefined); };
// Una riga di tabella = una voce: {t titolo, k categoria, x testo, u indirizzo}
export const daElenco = (html, k) => html.split(/<tr[ >]/).filter(r => r.includes('db-table__name')).map(r => {
  const riga = '<tr ' + r.split('</tr>')[0], t = pulito(riga.match(/db-table__name[^>]*>([^<]+)</)?.[1] || ''), tutto = pulito(riga);
  return { t, k, x: tutto.slice(tutto.indexOf(t) + t.length).trim(), u: riga.match(/href="(\/(?:en|it)\/[^"#]+)/)?.[1] || '', ...(k === 'temper' && { i: riga.match(/data-temper-id="(\d+)"/)?.[1] }) };
}).filter(v => v.t);
export function daPagina(html, k, u) { // una guida si divide ai titoli: ogni pezzo si trova da solo
  const c = corpo(html), titolo = pulito(c.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || u), pezzi = c.split(/(?=<h2[ >])/i);
  return pezzi.flatMap((p, i) => {
    const sotto = i ? pulito(p.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1] || '') : '', x = pulito(i ? p.replace(/<h2[\s\S]*?<\/h2>/i, '') : p), out = [];
    for (let n = 0; n < x.length && n < 6000; n += 1500) out.push({ t: titolo + (sotto ? ' - ' + sotto : ''), k, x: x.slice(n, n + 1600), u });
    return out.filter(v => v.x.length > 40);
  });
}
export const titolo = html => pulito(corpo(html).match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
export const pieno = html => pulito(corpo(html)).split(/ Used in \d+ builds? | Usato in \d+ build | Correlati | Uso nelle build | Rarità /)[0].slice(0, 3000);

const VUOTE = new Set('the a an of to in on at is are do does did i my me you your it its and or for with how what where which who when can could should would get go find need want best from this that be have has there much many tell about like most fast way il lo la i gli le un una di da del della dei delle dal dalla nel nella al alla e o che chi come dove quale quali quando quanto quanti mi ti si io mio mia devo posso trovo trovare serve per con su sono ho hai non piu meglio fare vado andare cosa'.split(' '));
const GLOSSARIO = { fossa: 'pit', glifo: 'glyph', glifi: 'glyph', tabellone: 'board', scintilla: 'resplendent spark', scintille: 'resplendent spark', mitico: 'mythic', mitici: 'mythic', unico: 'unique', unici: 'unique', aspetto: 'aspect', aspetti: 'aspect', runa: 'rune', rune: 'rune', gemma: 'gem', gemme: 'gem', cubo: 'cube', chiave: 'key', chiavi: 'key', tana: 'lair', tane: 'lair', orde: 'horde', orda: 'horde', sigillo: 'seal', sigilli: 'seal', talismano: 'charm talisman', talismani: 'charm talisman', tempra: 'temper', tempre: 'temper', anello: 'ring', anelli: 'ring', elmo: 'helm', guanti: 'glove', stivali: 'boot', pantaloni: 'pant', amuleto: 'amulet', arma: 'weapon', livello: 'level', livelli: 'level', esperienza: 'experience xp', tormento: 'torment', mercenario: 'mercenary', mercenari: 'mercenary', materiali: 'material', ricetta: 'recipe', danno: 'damage', danni: 'damage', resistenza: 'resistance', robustezza: 'toughness', vita: 'life', bottino: 'loot', stagione: 'season', incantare: 'enchant', forziere: 'hoard', mappa: 'map', ingresso: 'entrance', evocare: 'summon', potenziare: 'upgrade', creare: 'craft', marea: 'helltide', maree: 'helltide' };
export const termini = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]s\b/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !VUOTE.has(w))
  .flatMap(w => GLOSSARIO[w] ? [w, ...GLOSSARIO[w].split(' ')] : [w]).map(w => w.length > 3 ? w.replace(/(ss)$|s$/, '$1') : w).map(w => w.length > 4 ? w.replace(/[aeio]$/, '') : w); // singolare e plurale italiani insieme
export function indice(voci) {
  const dove = new Map(), lung = [];
  voci.forEach((v, n) => {
    const conta = new Map();
    for (const w of termini(v.x)) conta.set(w, (conta.get(w) || 0) + 1);
    for (const w of termini(`${v.t} ${v.n || ''}`)) conta.set(w, (conta.get(w) || 0) + 4); // il titolo pesa di più
    lung[n] = [...conta.values()].reduce((a, b) => a + b, 0);
    for (const [w, c] of conta) { if (!dove.has(w)) dove.set(w, []); dove.get(w).push([n, c]); }
  });
  return { voci, dove, lung, media: lung.reduce((a, b) => a + b, 0) / (lung.length || 1) };
}
const chiave = t => termini(t).join(' ');
export function cerca(ind, domanda, quante = 8) { // BM25, più un premio se il nome intero è nella domanda
  const punti = new Map(), q = [...new Set(termini(domanda))], frase = ` ${chiave(domanda)} `, N = ind.voci.length;
  for (const w of q) {
    const l = ind.dove.get(w); if (!l) continue;
    const idf = Math.log(1 + (N - l.length + 0.5) / (l.length + 0.5));
    for (const [n, c] of l) punti.set(n, (punti.get(n) || 0) + idf * c * 2.2 / (c + 1.2 * (0.25 + 0.75 * ind.lung[n] / ind.media)));
  }
  const viste = new Map();
  return [...punti].map(([n, p]) => [ind.voci[n], p + ([ind.voci[n].t, ind.voci[n].n].some(t => t && chiave(t) && frase.includes(` ${chiave(t)} `)) ? 12 : 0)]).sort((a, b) => b[1] - a[1])
    .filter(([v]) => { const c = viste.get(v.u || v.t) || 0; viste.set(v.u || v.t, c + 1); return c < 2; }).slice(0, quante).map(([v]) => v);
}
