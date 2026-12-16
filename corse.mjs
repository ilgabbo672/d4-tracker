// Corse: riconosce Fossa e dungeon da quello che il gioco scrive in alto a destra, e fa i conti su gradi e glifi. Nessuna rete, nessun file.
import { distanza } from './logica.mjs';
const lettere = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const uguale = (a, b) => { const x = lettere(a), y = lettere(b); return !!y && (x === y || (y.length > 7 && Math.abs(x.length - y.length) <= 2 && Math.max(distanza(x, y), distanza(y, x)) <= (y.length < 12 ? 1 : 2))); }; // stretto: un nome sbagliato è peggio di uno perso
export const trova = (t, nomi) => nomi.find(n => lettere(n) === lettere(t)) || nomi.find(n => uguale(t, n));

// ---------- Regole della Fossa (Maxroll e D4Guides, stagione 16) ----------
const SCATTI = [[80, 1, 5], [60, 1, 4], [40, 1, 3], [20, 1, 2], [10, 1, 1], [8, 0.9, 1], [6, 0.8, 1], [0, 0.7, 1], [-1, 0.55, 1], [-2, 0.45, 1], [-3, 0.35, 1], [-4, 0.25, 1], [-10, 0.16, 1], [-20, 0.08, 1], [-30, 0.04, 1], [-40, 0.02, 1], [-50, 0.01, 1]];
export function potenziamento(grado, livello) { // quanto rende un tentativo su un glifo di quel livello
  const [, probabilita, livelli] = SCATTI.find(([d]) => grado - livello >= d) || [0, 0, 0];
  return { probabilita, livelli };
}
export const TENTATIVI = 4, SECONDI = 900, GRADO_MAX = 150, GLIFO_MAX = 150; // più 1 senza morire, più quelli dei Piani di guerra
export function vitaFossa(grado) { // vita dei mostri rispetto al grado 1
  let v = 1;
  for (let g = 2; g <= grado; g++) v *= g === 2 ? 1.5 : g === 3 ? 1.33 : g <= 10 ? 1.265 : g <= 110 ? 1.17 : 1.32;
  return v;
}
const TORMENTO = [10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100];
export const tormentoFossa = grado => TORMENTO.filter(g => g <= grado).length; // 0 = sotto il Tormento 1
// Prima la portata (25 e 50), poi il resto; a parità l'ordine dei tabelloni della build.
const tappa = l => l < 25 ? 25 : l < 50 ? 50 : l < 100 ? 100 : GLIFO_MAX;
export function pianoGlifi(tabelloni, livelli, grado) {
  return tabelloni.filter(t => t.glifo).map((t, i) => {
    const livello = livelli[t.glifo] || 0, obiettivo = t.livello || 100;
    return { nome: t.glifo, livello, obiettivo, tappa: Math.min(tappa(livello), obiettivo), i, ...(grado && livello ? potenziamento(grado, livello) : {}) };
  }).sort((a, b) => (a.livello >= a.obiettivo) - (b.livello >= b.obiettivo) || !a.livello - !b.livello || a.tappa - b.tappa || a.i - b.i);
}

// Come spendere i potenziamenti di questa corsa, uno per uno: la prima tappa raggiungibile, poi la resa migliore.
export function questaCorsa(tabelloni, livelli, grado, tentativi) {
  const l = { ...livelli }, out = new Map();
  for (let n = 0; n < tentativi; n++) {
    const p = pianoGlifi(tabelloni, l, grado).filter(g => g.livello && g.livello < g.obiettivo && g.probabilita), g = p.find(x => x.probabilita >= 0.7) || p.sort((a, b) => b.probabilita - a.probabilita)[0];
    if (!g) break;
    const x = out.get(g.nome) || { nome: g.nome, volte: 0, da: g.livello, probabilita: g.probabilita };
    l[g.nome] = Math.min(GLIFO_MAX, g.livello + g.livelli); out.set(g.nome, { ...x, volte: x.volte + 1, a: l[g.nome], probabilita: Math.min(x.probabilita, g.probabilita) });
  }
  return [...out.values()];
}

// ---------- Cosa c'è scritto sullo schermo ----------
const ATTIVITA = [['fossa', /^\W*(the )?pit ?(depth)?\W*$|^\W*(la )?fossa\W*$|artificer|artefici/i], ['orda', /infernal hordes?|burning aether|orde? infernal/i], ['citta', /undercity|citt. sotterranea|sottocitt/i], ['torre', /^\W*the tower\b|^\W*la torre\b/i]];
const num = (t, re) => +(t.match(re)?.slice(1).find(Boolean)) || undefined;
// "Artificer's Pit (Tier 100)", "Pit Level: 100": il grado ha sempre la sua parola. "Pit 1" e "Pit Depth 1" sono il piano.
const gradoScritto = t => { const n = num(t, /(?:\bpit|fossa)\b.{0,20}?\b(?:tier|level|grado|livello)\W{0,3}(\d{1,3})\b/i); return n <= GRADO_MAX ? n : undefined; };
export function leggiPista(pista, altezza, luoghi) { // pista: righe dell'angolo in alto a destra
  const cima = pista.filter(r => r.y < 0.035 * altezza).map(r => r.t.replace(/\b(tab|\d{1,2}:\d\d|[ap]m)\b/gi, ' ').replace(/[^\p{L}' ’-]/gu, ' ').trim()).filter(t => lettere(t).length > 2), sotto = pista.filter(r => r.y >= 0.035 * altezza).map(r => r.t);
  const o = { zona: cima[0] || '', tipo: null, nome: '' }, tutto = sotto.join('\n');
  // gli obiettivi nominano spesso un altro luogo ("raggiungi la Fossa"): lì valgono solo le parole che esistono dentro
  const att = ATTIVITA.find(([, re]) => cima.some(t => re.test(t))) || (/(speed|survival) mastery|maestria (della|di) (velocit|sopravviv)|pit\W{1,3}tier\W{0,3}\d/i.test(tutto) && ATTIVITA[0]);
  const chiuso = cima.map(t => trova(t, luoghi.chiusi)).find(Boolean);
  if (att) o.tipo = att[0]; else if (chiuso) { o.tipo = 'dungeon'; o.nome = chiuso; }
  o.fuori = !o.tipo && cima.some(t => trova(t, luoghi.aperti));
  if (o.tipo === 'fossa') o.grado = pista.map(r => gradoScritto(r.t)).find(Boolean);
  for (const { t } of pista) o.piano ??= num(t, /(?:floor|piano|depth|profondit\p{L}*)\W{0,3}(\d)\b/iu) || (o.tipo === 'fossa' ? num(t, /^\W*(?:the )?pit\W{0,3}([1-9])\b(?!\d|:)/i) : undefined);
  if (/vival mastery fail|sopravvivenza.{0,12}fallit/i.test(tutto)) o.morto = true;
  if (/eed mastery fail|velocit\S{0,2}.{0,12}fallit/i.test(tutto)) o.lento = true;
  for (const t of sotto) {
    const m = t.match(/(?:^|\s)(\d{1,2})[:.](\d\d)\W*$/);
    if (m && +m[1] <= 15 && +m[2] < 60) o.restano ??= +m[1] * 60 + +m[2];
    if (o.tipo === 'fossa') { const n = num(t, /^\W*(?:tier|grado)\W{0,3}(\d{1,3})\W*$|\((?:tier|grado)\W{0,3}(\d{1,3})\b/i); if (n <= GRADO_MAX) o.grado ??= n; }
  }
  return o;
}
// Fossa finita: lo dice l'obiettivo, si apre il menu dei glifi, oppure la pietra è scritta in mezzo allo schermo (a destra la nomina già l'obiettivo).
export const fossaFinita = ({ righe, pista = [], larghezza: W, altezza: H }) => [...righe, ...pista].some(r => /dungeon (cleared|complet|ripulit|superat)|upgrades available|potenziamenti disponibili/i.test(r.t)) || righe.some(r => r.x + r.w < W - 0.36 * H && /awakened glyphstone|pietra.{0,14}glif/i.test(r.t));
// Il menu dell'obelisco elenca i gradi ("Tier 100 - Torment 12"): vale solo se se ne vede uno.
export function leggiObelisco(righe) {
  const scritto = righe.map(r => gradoScritto(r.t)).find(Boolean); if (scritto) return scritto;
  if (!righe.some(r => /artificer|obelis|artefici/i.test(r.t))) return;
  const g = new Set(righe.map(r => num(r.t, /\b(?:tier|grado)\W{0,3}(\d{1,3})\b/i)).filter(n => n <= GRADO_MAX));
  return g.size === 1 ? [...g][0] : undefined;
}
export function leggiLivello({ righe, larghezza: W, altezza: H }) { // il numero nel rombo a sinistra della barra dell'esperienza
  const r = righe.find(r => /^\W*\d{1,3}\W*$/.test(r.t) && Math.abs(r.x + r.w / 2 - (W / 2 - 0.177 * H)) < 0.02 * H && Math.abs(r.y / H - 0.875) < 0.012);
  return r ? +r.t.replace(/\D/g, '') : undefined;
}
// nomi: i glifi della build, oppure [nome scritto nel gioco, glifo] per il gioco in italiano.
export function leggiGlifi({ righe, altezza: H }, nomi) { // riquadro o elenco dei glifi: il livello è scritto accanto o sotto al nome
  const voci = new Map(nomi.map(n => Array.isArray(n) ? n : [n, n])), scritti = [...voci.keys()], out = {};
  const glifo = r => voci.get(trova(r.t.replace(/\b(glyph|glifo|level|rank|livello|grado)\b|\d+/gi, ''), scritti)), capi = righe.filter(glifo);
  for (const r of capi) {
    const sotto = righe.filter(q => q !== r && Math.abs(q.x - r.x) < 0.2 * H && q.y >= r.y - 0.005 * H && q.y - r.y < 0.08 * H).sort((a, b) => a.y - b.y), fine = sotto.findIndex(q => capi.includes(q) && q.y > r.y);
    const l = [r, ...(fine < 0 ? sotto : sotto.slice(0, fine))].map(q => num(q.t, /\b(?:level|rank|livello|grado)\W{0,3}(\d{1,3})\b/i)).find(Boolean); // non il livello del glifo sotto
    if (l <= GLIFO_MAX) out[glifo(r)] = l;
  }
  return out;
}
export const leggiOggetti = (righe, nomi) => [...new Set(righe.map(r => r.t).filter(t => lettere(t).length > 7).map(t => trova(t, nomi)).filter(Boolean))];

// ---------- La corsa in corso ----------
// memoria: {corsa, viste} viste = letture di fila che dicono la stessa cosa. Torna 'inizio', 'fine' o ''.
export function aggiornaCorsa(m, o, ora, dati) {
  const chiave = o.tipo ? o.tipo + '/' + o.nome : o.fuori ? 'fuori' : null, c = m.corsa; // null: schermata di caricamento o pannello aperto
  m.viste = chiave === m.chiave ? (m.viste || 0) + 1 : 1; m.chiave = chiave;
  if (c) {
    const uguale = chiave === c.tipo + '/' + c.nome;
    if (uguale) { c.vista = ora; c.mano = false; }
    if (c.mano) c.vista = ora; // avviata a mano: finisce a mano, o quando ne comincia una riconosciuta
    const via = !uguale && m.viste >= 2 && !!chiave && !(c.mano && chiave === 'fuori');
    if (via || ora - c.vista > 20 * 60e3) { c.fine = via ? ora : c.vista; m.corsa = null; return 'fine'; }
    for (const k of ['restano', 'morto', 'lento']) if (o[k] != null) c[k] = o[k];
    if (o.piano && o.piano !== c.piano) { c.piano = o.piano; (c.piani ??= {})[o.piano] ??= ora - c.inizio; }
    if (o.grado) { const v = c.voti ??= {}; v[o.grado] = (v[o.grado] || 0) + 1; c.grado = +Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]; } // vince il grado letto più volte: una lettura storta non conta
    if (dati.livello) { c.da ??= dati.livello; c.a = dati.livello; }
    return '';
  }
  if (!o.tipo || m.viste < 2) return '';
  m.corsa = { inizio: ora, vista: ora, tipo: o.tipo, nome: o.nome, grado: o.grado || (o.tipo === 'fossa' ? dati.grado : undefined), voti: o.grado ? { [o.grado]: 1 } : {}, piano: o.piano, piani: o.piano ? { [o.piano]: 0 } : {}, restano: o.restano, da: dati.livello, a: dati.livello, bottino: [] };
  return 'inizio';
}
export function raccogli(c, nome, ora, extra = {}) { // lo stesso nome resta a terra per molte letture: conta una volta al minuto
  const g = c.bottino.filter(b => b.nome === nome).at(-1);
  if (g && ora - g.visto < 60e3) { g.visto = ora; return false; }
  c.bottino.push({ nome, visto: ora, ...extra }); if (c.bottino.length > 60) c.bottino.shift();
  return true;
}

// ---------- Com'è andata una Fossa: solo regole fisse su quello che si è letto ----------
// d: {robustezza consigliata, mia, basse: [[nome, valore]], consigli: [{t, d}], tentativi}. Torna [{s: true bene | false da migliorare | null da sapere, t, d}].
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function revisione(c, d, lingua = 'it') {
  const t = (it, en) => lingua === 'en' ? en : it, out = [], di = (s, a, b = '') => out.push({ s, t: a, d: b }), num = n => n.toLocaleString(lingua === 'en' ? 'en-US' : 'it-IT', { useGrouping: 'always' });
  const usati = c.vinta ? c.vinta / 1000 : 0, g = c.grado;
  if (c.vinta) di(true, t(`Finita in ${mmss(usati)}`, `Cleared in ${mmss(usati)}`), t(`Ti restavano ${mmss(Math.max(0, SECONDI - usati))}.`, `You had ${mmss(Math.max(0, SECONDI - usati))} left.`));
  else if (c.restano != null && c.restano < 20) di(false, t('Tempo scaduto', 'You ran out of time'), t('Ti manca danno per questo grado, oppure hai perso tempo tra i gruppi.', 'You lack damage for this tier, or you lost time between packs.'));
  else di(null, t('Non ho visto la fine', 'I didn\'t see the end'), t('Sei uscito prima, oppure l\'app non ha letto la fine. Se l\'hai finita, segnala qui sotto.', 'You left early, or the app missed the ending. If you cleared it, mark it below.'));
  if (c.morto) di(false, t('Sei morto almeno una volta', 'You died at least once'), t('Hai perso 1 potenziamento dei glifi.', 'That cost you 1 glyph upgrade.') + (d.robustezza && d.mia && d.mia < d.robustezza ? t(` La tua robustezza è ${num(d.mia)}: per questo grado se ne consigliano ${num(d.robustezza)}.`, ` Your toughness is ${num(d.mia)}: ${num(d.robustezza)} is suggested for this tier.`) : '') + (d.basse?.length ? t(` Resistenze più basse: `, ` Lowest resistances: `) + d.basse.map(([n, v]) => `${n} ${num(v)}`).join(', ') + '.' : ''));
  else if (c.vinta) di(true, t('Mai morto', 'You never died'), t('Hai preso 1 potenziamento in più.', 'That gave you 1 extra upgrade.'));
  if (!c.morto && d.robustezza && d.mia && d.mia < d.robustezza) di(null, t('Robustezza sotto quella consigliata', 'Toughness under the suggested value'), t(`Hai ${num(d.mia)}, se ne consigliano ${num(d.robustezza)}. A questo grado basta un errore per morire.`, `You have ${num(d.mia)}, ${num(d.robustezza)} is suggested. At this tier one mistake can kill you.`));
  const p1 = c.piani?.[2] != null && c.piani?.[1] != null ? (c.piani[2] - c.piani[1]) / 1000 : 0;
  if (p1 && usati && p1 > usati * 0.65) di(false, t(`Il primo piano ha preso ${mmss(p1)} su ${mmss(usati)}`, `Floor 1 took ${mmss(p1)} of ${mmss(usati)}`), t('Salta i mostri isolati e vai ai gruppi con gli élite: riempiono la barra molto più in fretta.', 'Skip lone monsters and go for packs with elites: they fill the bar much faster.'));
  else if (c.lento) di(false, t('Troppo lento per il bonus di velocità', 'Too slow for the speed bonus'), t('Salta i mostri isolati, raggruppa gli élite e tieni pronte le abilità forti per il guardiano.', 'Skip lone monsters, group elites, and keep your big skills ready for the guardian.'));
  if (c.vinta && g) {
    let su = 0; while (g + su < GRADO_MAX && usati * vitaFossa(g + su + 1) / vitaFossa(g) <= SECONDI * 0.9) su++;
    if (su) di(c.morto ? null : true, t(`Il tuo danno basta fino a circa la Fossa ${g + su}`, `Your damage is enough up to about Pit ${g + su}`), c.morto ? t('Prima però devi smettere di morire: migliora la difesa, poi sali.', 'But stop dying first: fix your defence, then go up.') : t(`Conto fatto sulla vita dei mostri. Sali di ${Math.min(5, su)} alla volta.`, `Worked out from monster health. Go up ${Math.min(5, su)} at a time.`));
    else di(null, t('Sei al limite del tuo danno', 'You\'re at the limit of your damage'), t('Resta su questo grado finché non migliori un pezzo o un glifo.', 'Stay on this tier until you improve an item or a glyph.'));
  } else if (!c.vinta && g > 10 && c.restano != null && c.restano < 20) di(null, t(`Prova la Fossa ${g - 5}`, `Try Pit ${g - 5}`), t(`I mostri hanno il ${Math.round((1 - vitaFossa(g - 5) / vitaFossa(g)) * 100)}% di vita in meno.`, `Monsters have ${Math.round((1 - vitaFossa(g - 5) / vitaFossa(g)) * 100)}% less health.`));
  for (const x of (d.consigli || []).slice(0, 3)) di(false, x.t, x.d);
  return out;
}

// ---------- Quanto rende ogni attività ----------
// [{nome, tipo, corse, minuti medi, oggetti e voluti all'ora, livelli all'ora}], dalla più lunga in totale. nome: corsa -> testo.
export function rese(corse, nome, voluto) {
  const g = new Map();
  for (const c of corse) {
    const ms = c.fine - c.inizio; if (!(ms > 30e3)) continue; // avviata e chiusa subito
    const k = c.tipo === 'fossa' ? 'fossa' : nome(c), x = g.get(k) || { nome: nome(c).replace(c.tipo === 'fossa' ? / \d+$/ : /$^/, ''), tipo: c.tipo, corse: 0, ms: 0, oggetti: 0, voluti: 0, livelli: 0, msLivelli: 0 };
    x.corse++; x.ms += ms; x.oggetti += c.bottino.length; x.voluti += c.bottino.filter(b => voluto(b.nome)).length; if (c.da && c.a >= c.da) { x.livelli += c.a - c.da; x.msLivelli += ms; } g.set(k, x);
  }
  const ora = (n, ms) => ms ? n / (ms / 36e5) : null;
  return [...g.values()].sort((a, b) => b.ms - a.ms).map(x => ({ nome: x.nome, corse: x.corse, minuti: x.ms / x.corse / 60e3, oggetti: ora(x.oggetti, x.ms), voluti: ora(x.voluti, x.ms), livelli: ora(x.livelli, x.msLivelli), pochi: x.ms < 30 * 60e3 }));
}
