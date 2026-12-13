// Come alzare le resistenze: prova tutte le combinazioni di talismani che hai già e gemme nei gioielli. Solo conti, nessuna rete.
import { traduci } from './logica.mjs';

export const META = 4000;
const ELEMENTI = { fisico: ['Physical', 'Skull'], fuoco: ['Fire', 'Ruby'], fulmine: ['Lightning', 'Topaz'], freddo: ['Cold', 'Sapphire'], veleno: ['Poison', 'Emerald'], ombra: ['Shadow', 'Amethyst'] }, CHIAVI = Object.keys(ELEMENTI);
const GRADI = ['Crude', 'Chipped', '', 'Flawless', 'Royal', 'Grand', 'Horadric', 'Flawless Horadric'], VALORI = [50, 250, 450, 900, 1750, 2625, 3500, 4375], DIAMANTE = [7, 35, 65, 125, 250, 375, 500, 625];
const gemma = g => g ? `${GRADI[g.grado]} ${g.k === 'tutte' ? 'Diamond' : ELEMENTI[g.k][1]}`.trim() : '';
// Le resistenze a un solo elemento scritte sul pezzo.
export function singole(p) {
  return p.righe.flatMap((r, i) => { const m = r.match(/\+\s?([\d,.]+) (Physical|Fire|Lightning|Cold|Poison|Shadow) Resistance/i); return m ? [{ k: CHIAVI.find(k => ELEMENTI[k][0].toLowerCase() === m[2].toLowerCase()), v: +m[1].replace(/\D/g, ''), i }] : []; });
}
const eGioiello = p => p.tipo === 'Amuleto' || p.tipo === 'Anello';
// La gemma è l'ultima riga di resistenza del gioiello, con un valore esatto da gemma e senza intervallo.
function gemmaDi(p) {
  const x = singole(p).at(-1), grado = x ? VALORI.indexOf(x.v) : -1; if (grado >= 0 && !p.righe[x.i].includes('[')) return { k: x.k, grado };
  const d = p.righe.map(r => r.match(/^\+(\d+) Resistance to All Elements$/i)).filter(Boolean).at(-1), g = d ? DIAMANTE.indexOf(+d[1]) : -1; return g >= 0 ? { k: 'tutte', grado: g } : null;
}
// Il gioco mostra: moltiplicatore * (base uguale per tutti + quella del singolo elemento). Si ricavano i primi due numeri da quelli letti.
export function modello(stat, addosso) {
  if (!CHIAVI.every(k => stat[k] > 0)) return null;
  const s = Object.fromEntries(CHIAVI.map(k => [k, 0])); for (const p of addosso) for (const x of singole(p)) s[x.k] += x.v;
  let meglio = null;
  for (const a of CHIAVI) for (const b of CHIAVI) {
    if (s[a] - s[b] < 200) continue;
    const molt = (stat[a] - stat[b]) / (s[a] - s[b]), base = stat[b] / molt - s[b]; if (!(molt >= 1 && molt < 2.5 && base >= 0)) continue;
    const tornano = CHIAVI.filter(k => Math.abs(molt * (base + s[k]) - stat[k]) < 15).length;
    if (!meglio || tornano > meglio.tornano) meglio = { molt, base, s, tornano };
  }
  return meglio?.tornano >= 4 ? meglio : null; // meno di 4 su 6: pezzi e statistiche letti in momenti diversi, meglio non inventare
}
const runa = p => (p.mostra || p.nome).split(' ')[0].toLowerCase(), setDi = p => (p.mostra || p.nome).match(/\bof (.+)$/i)?.[1].toLowerCase() || '';

export function pianoResistenze(stat, pezzi, variante, lingua = 'it') {
  const t = (it, en) => lingua === 'en' ? en : it, basse = CHIAVI.filter(k => stat[k] && stat[k] < META); if (!basse.length) return null;
  const addosso = pezzi.filter(p => p.dove === 'addosso'), m = modello(stat, addosso), nome = p => p.mostra || p.nome, el = k => traduci(k, lingua), num = n => Math.round(n).toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { useGrouping: 'always' });
  if (!m) return { basse: basse.map(el), righe: CHIAVI.filter(k => stat[k]).map(k => ({ nome: el(k), ora: stat[k], dopo: null })), passi: [], nota: t('Per fare i conti apri la scheda del personaggio e passa il mouse su amuleto, anelli e talismani che indossi.', 'To do the maths I need your character sheet open once, and your mouse over the amulet, rings and charms you wear.') };
  // Gioielli: quelli letti, più gli anelli mai letti di cui si indovina la gemma da quello che avanza nei conti.
  const anelli = addosso.filter(p => p.tipo === 'Anello'), amuleto = addosso.find(p => p.tipo === 'Amuleto'), incavi = [amuleto && { slot: 'Amuleto', g: gemmaDi(amuleto) }, ...[1, 2].map(n => { const p = anelli.find(a => +a.posto === n) || anelli.find(a => !a.posto); if (p) anelli.splice(anelli.indexOf(p), 1); return { slot: 'Anello ' + n, g: p && gemmaDi(p), ignoto: !p }; })].filter(Boolean);
  for (const k of CHIAVI) { const avanzo = stat[k] / m.molt - m.base - m.s[k], grado = VALORI.findIndex(v => Math.abs(v - avanzo) < 15), q = incavi.find(x => x.ignoto && !x.g); if (grado >= 1 && q) { q.g = { k, grado }; q.dedotta = true; } }
  const conosciuti = incavi.filter(x => !x.ignoto || x.g), dellaBuild = (variante?.pezzi || []).filter(p => /^(Amuleto|Anello)/.test(p.slot)).flatMap(p => p.gemme || []).map(g => GRADI.indexOf(g.replace(/\s*(Skull|Ruby|Topaz|Sapphire|Emerald|Amethyst|Diamond)$/, ''))), base = Math.max(5, ...dellaBuild);
  // Talismani nello zaino o nella cassa: stesso set e runa non ancora indossata, così i bonus del set restano.
  const miei = addosso.filter(p => p.tipo === 'Talismano'), ranghi = p => { const r = p.righe.join(' ').match(/\+(\d) to ([\w' ]+?) Skills/i); return r ? (variante?.charm || []).some(c => (c.statistiche || []).some(s => s.toLowerCase().includes(r[2].toLowerCase()))) ? 10 + +r[1] : +r[1] : 0; };
  const cambi = pezzi.filter(p => p.tipo === 'Talismano' && p.dove !== 'addosso' && singole(p).length && !miei.some(q => runa(q) === runa(p) && setDi(q) === setDi(p)))
    .flatMap(p => miei.filter(q => setDi(q) && setDi(q) === setDi(p)).map(via => ({ metti: p, via, perdi: ranghi(via) }))).slice(0, 24);
  const somma = (ass, scambi) => { // resistenze finali con queste gemme e questi talismani
    const r = { ...m.s }; let tutte = m.base;
    for (const [i, x] of conosciuti.entries()) { if (x.g && x.g !== ass[i]) { if (x.g.k === 'tutte') tutte -= DIAMANTE[x.g.grado]; else if (!x.dedotta) r[x.g.k] -= VALORI[x.g.grado]; }
      if (ass[i] && x.g !== ass[i]) { if (ass[i].k === 'tutte') tutte += DIAMANTE[ass[i].grado]; else r[ass[i].k] += VALORI[ass[i].grado]; } else if (x.dedotta) r[x.g.k] += VALORI[x.g.grado]; }
    for (const c of scambi) { for (const x of singole(c.via)) r[x.k] -= x.v; for (const x of singole(c.metti)) r[x.k] += x.v; }
    return Object.fromEntries(CHIAVI.map(k => [k, m.molt * (tutte + r[k])]));
  };
  const gruppi = [[]]; for (const a of cambi) { gruppi.push([a]); for (const b of cambi) if (cambi.indexOf(b) > cambi.indexOf(a) && b.metti !== a.metti && b.via !== a.via && !(runa(a.metti) === runa(b.metti) && setDi(a.metti) === setDi(b.metti))) gruppi.push([a, b]); } // shortcut: al massimo 2 talismani cambiati, bastano per 3 incavi e 6 elementi
  let assegnazioni = [[]]; for (const x of conosciuti) { const grado = Math.max(base, x.g?.grado ?? 0); assegnazioni = assegnazioni.flatMap(a => [x.g || null, ...[...CHIAVI, 'tutte'].map(k => ({ k, grado })).filter(g => !(x.g && x.g.k === g.k && x.g.grado === grado))].map(g => [...a, g])); }
  let top = null;
  for (const scambi of gruppi) for (const ass of assegnazioni) {
    const dopo = somma(ass, scambi), diverse = ass.filter((g, i) => g !== conosciuti[i].g && g);
    // conta solo fino all'obiettivo; a parità meno cambi, e meglio un talismano che hai già di una gemma da fare
    const punti = CHIAVI.reduce((n, k) => n + Math.min(META, dopo[k]) + (dopo[k] >= META - 1 ? 150 : 0), 0) - diverse.length * 120 - scambi.reduce((n, c) => n + 60 + c.perdi * 8, 0) + diverse.filter(g => conosciuti[ass.indexOf(g)].g?.k === g.k).length * 10;
    if (!top || punti > top.punti) top = { punti, scambi, ass, dopo };
  }
  const passi = [...top.scambi.map(c => ({ t: t(`Metti ${nome(c.metti)} al posto di ${nome(c.via)}`, `Wear ${nome(c.metti)} instead of ${nome(c.via)}`), d: `${t(`Ce l'hai già (${c.metti.dove}).`, `You already own it (${traduci(c.metti.dove, lingua)}).`)} ${singole(c.metti).map(x => `+${num(x.v * m.molt)} ${el(x.k)}`).join(', ')}. ${t('Lo stesso set, i bonus restano', 'Same set, so you keep its bonuses')}. ${t('Perdi', 'You lose')}: ${c.via.righe.filter(r => /^\+?\d/.test(r) && !/item power/i.test(r)).slice(0, 2).map(r => r.replace(/\s*[[(].*$/, '')).join(', ') || '?'}.` })),
    ...top.ass.flatMap((g, i) => { const x = conosciuti[i]; return !g || g === x.g ? [] : [{ t: `${traduci(x.slot, lingua)}: ${x.g ? `${gemma(x.g)} → ` : ''}${gemma(g)}`, d: `+${num((g.k === 'tutte' ? DIAMANTE : VALORI)[g.grado] * m.molt)} ${g.k === 'tutte' ? t('a tutte', 'to all') : el(g.k)}. ${t('Gioielliere', 'Jeweler')}.${x.dedotta ? t(' Questo anello non l\'ho letto: la gemma di adesso la deduco dalle tue resistenze.', ' I haven\'t read this ring: I worked out its current gem from your resistances.') : ''}` }]; })];
  const ancora = CHIAVI.filter(k => top.dopo[k] < META - 1), mai = incavi.filter(x => x.ignoto && !x.g).map(x => traduci(x.slot, lingua));
  return { basse: basse.map(el), righe: CHIAVI.map(k => ({ nome: el(k), ora: stat[k], dopo: Math.round(top.dopo[k]) })), passi, nota: [ancora.length && t(`Restano sotto: ${ancora.map(el).join(', ')}. Cerca talismani o pezzi con quella resistenza.`, `Still low: ${ancora.map(el).join(', ')}. Look for charms or items with that resistance.`), mai.length && t(`Non ho ancora letto: ${mai.join(', ')}.`, `Not read yet: ${mai.join(', ')}.`)].filter(Boolean).join(' ') };
}
