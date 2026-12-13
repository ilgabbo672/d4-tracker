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
const ATTIVITA = [['fossa', /^\W*(the )?pit\W*$|^\W*(la )?fossa\W*$|artificer|artefici/i], ['orda', /infernal hordes?|burning aether|orde? infernal/i], ['citta', /undercity|citt. sotterranea|sottocitt/i], ['torre', /^\W*the tower\b|^\W*la torre\b/i]];
const num = (t, re) => { const n = +t.match(re)?.[1]; return n || undefined; };
// "The Pit - Tier 78", "Pit Level 78", "La Fossa 78": il grado scritto accanto al nome, a inizio riga.
const gradoScritto = t => { const n = num(t, /^\W*(?:(?:the|la)\s+)?(?:pit|fossa)\b(?: of the artificers| degli artefici)?\W{0,4}(?:tier|level|grado|livello)?\W{0,3}(\d{1,3})\W*$/i); return n <= GRADO_MAX ? n : undefined; };
export function leggiPista(pista, altezza, luoghi) { // pista: righe dell'angolo in alto a destra
  const cima = pista.filter(r => r.y < 0.035 * altezza).map(r => r.t.replace(/\b(tab|\d{1,2}:\d\d|[ap]m)\b/gi, ' ').replace(/[^\p{L}' ’-]/gu, ' ').trim()).filter(t => lettere(t).length > 2), sotto = pista.filter(r => r.y >= 0.035 * altezza).map(r => r.t);
  const o = { zona: cima[0] || '', tipo: null, nome: '' }, tutto = sotto.join('\n');
  // gli obiettivi nominano spesso un altro luogo ("raggiungi la Fossa"): lì valgono solo le parole che esistono dentro
  const att = ATTIVITA.find(([, re]) => cima.some(t => re.test(t))) || (/(speed|survival) mastery|maestria (della|di) (velocit|sopravviv)/i.test(tutto) && ATTIVITA[0]);
  const chiuso = cima.map(t => trova(t, luoghi.chiusi)).find(Boolean);
  if (att) o.tipo = att[0]; else if (chiuso) { o.tipo = 'dungeon'; o.nome = chiuso; }
  o.fuori = !o.tipo && cima.some(t => trova(t, luoghi.aperti));
  if (o.tipo === 'fossa') o.grado = pista.map(r => gradoScritto(r.t)).find(Boolean);
  for (const t of sotto) {
    const m = t.match(/(?:^|\s)(\d{1,2})[:.](\d\d)\W*$/);
    if (m && +m[1] <= 15 && +m[2] < 60) o.restano ??= +m[1] * 60 + +m[2];
    o.grado ??= num(t, /\b(?:tier|grado|livello)\W{0,3}(\d{1,3})\b/i); o.piano ??= num(t, /\b(?:floor|piano)\W{0,3}(\d)\b/i);
  }
  return o;
}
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
export function leggiGlifi({ righe, altezza: H }, nomi) { // riquadro o elenco dei glifi: il livello è scritto accanto o sotto al nome
  const out = {};
  for (const r of righe) {
    const n = nomi.find(n => lettere(r.t.replace(/\b(glyph|glifo|level|rank|livello|grado)\b/gi, '')) === lettere(n)); if (!n) continue;
    const vicine = [r, ...righe.filter(q => q !== r && Math.abs(q.x - r.x) < 0.2 * H && q.y >= r.y - 0.005 * H && q.y - r.y < 0.08 * H).sort((a, b) => a.y - b.y)];
    const l = vicine.map(q => num(q.t, /\b(?:level|rank|livello|grado)\W{0,3}(\d{1,3})\b/i)).find(Boolean);
    if (l <= GLIFO_MAX) out[n] = l;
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
    for (const k of ['grado', 'piano', 'restano']) if (o[k] != null) c[k] = o[k];
    if (dati.livello) { c.da ??= dati.livello; c.a = dati.livello; }
    return '';
  }
  if (!o.tipo || m.viste < 2) return '';
  m.corsa = { inizio: ora, vista: ora, tipo: o.tipo, nome: o.nome, grado: o.grado || (o.tipo === 'fossa' ? dati.grado : undefined), piano: o.piano, restano: o.restano, da: dati.livello, a: dati.livello, bottino: [] };
  return 'inizio';
}
export function raccogli(c, nome, ora, extra = {}) { // lo stesso nome resta a terra per molte letture: conta una volta al minuto
  const g = c.bottino.filter(b => b.nome === nome).at(-1);
  if (g && ora - g.visto < 60e3) { g.visto = ora; return false; }
  c.bottino.push({ nome, visto: ora, ...extra }); if (c.bottino.length > 60) c.bottino.shift();
  return true;
}
