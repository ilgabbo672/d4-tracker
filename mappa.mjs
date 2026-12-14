// Mappa: dove sono gli ingressi, il punto di trasporto più vicino, e dove cadono sulla mappa aperta nel gioco. Nessuna rete.
import { distanza } from './logica.mjs';
const lettere = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '').replace(/^(the|il|lo|la|i|gli|le)(?=[a-z]{5})/, '');
// I nomi italiani ufficiali dalla mappa di D4Guides; solo "Eco di Tristram" e il palazzo di Belial sono tradotti da noi, sul modello di "Eco del Falso Profeta".
export const IN_ITALIANO = { 'Lord Zir': 'Sire Zir', 'Beast in the Ice': 'Bestia nel Ghiaccio', 'Beast in Ice': 'Bestia nel Ghiaccio', 'The Butcher': 'Il Macellaio', Butcher: 'Il Macellaio', 'Harbinger of Hatred': 'Alfiere dell\'Odio', Harbinger: 'Alfiere dell\'Odio',
  'The Reapers Reborn': 'I mietitori rinati', 'Reaper Council': 'I mietitori rinati', 'Echo of Tristram': 'Eco di Tristram', 'Palace of the Deceiver': 'Palazzo dell\'Ingannatore',
  'Fractured Peaks': 'Vette Frantumate', 'Dry Steppes': 'Steppe Aride', 'Lair Key': 'Chiave del Covo', 'Greater Lair Key': 'Chiave del Covo Superiore', 'Superior Lair Key': 'Chiave del Covo Suprema', 'Crux of the False Prophet': 'Croce del Falso Profeta', 'Wirt\'s Lucky Coins': 'Monete Fortunate di Wirt' };
const ALTRI = { beastinice: 'beastintheice', reapercouncil: 'reapersreborn', harbinger: 'harbingerofhatred' };
// I boss che non hanno un ingresso sulla mappa: si aprono con un oggetto.
export const SENZA_INGRESSO = { Bartuc: ['Non ha un ingresso fisso. Apri le Orde infernali con una Bussola delle Orde Infernali: Bartuc è alla fine.', 'No fixed entrance. Open the Infernal Hordes with an Infernal Hordes Compass: Bartuc is at the end.'],
  Astaroth: ['Non ha un ingresso fisso. Apri una Spedizione da Incubo con un Sigillo dell\'Incremento: Astaroth è alla fine.', 'No fixed entrance. Open a Nightmare Dungeon with an Escalation Sigil: Astaroth is at the end.'] };
// La mappa di D4Guides non lo segna. shortcut: posto messo a mano appena a ovest di Tarsarak, da togliere quando il sito lo aggiunge.
export const conBelial = punti => !punti.length || punti.some(p => p.boss === 'Belial') ? punti : [...punti, { id: 900001, k: 'boss', nome: 'Palace of the Deceiver', nomi: ['Palace of the Deceiver'], u: 0.6455, v: 0.5125, area: 'Amber Sands, approximate spot', areaIt: 'Amber Sands, punto approssimato', boss: 'Belial', regione: 'Kehjistan', chiave: 'Superior Lair Key' }];
const TIPI = { boss: 5, worldboss: 4, dungeon: 3, special: 3, quest: 2, stronghold: 2, waypoint: 2, cellar: 1 };
export function daMondo(en, it) { // en, it: la stessa mappa nelle due lingue, unite dal numero del segnaposto
  const ita = new Map((it?.markers || []).map(m => [m.i, m])), punti = (en.markers || []).filter(m => TIPI[m.k] && m.name && Number.isFinite(m.u) && Number.isFinite(m.v)).map(m => ({
    id: m.i, k: m.k, nome: m.name, nomi: [...new Set([m.name, ita.get(m.i)?.name].filter(Boolean))], u: m.u, v: m.v, area: m.area || '', areaIt: ita.get(m.i)?.area || m.area || '',
    boss: m.k === 'boss' && m.kind === 'Lair' ? m.card?.detail || '' : m.boss || '', regione: m.card?.region || '', chiave: m.card?.keys?.[0]?.name || '' }));
  const porta = (en.markers || []).find(m => m.k === 'portal' && m.name === 'Tristram');
  if (porta) punti.push({ id: porta.i, k: 'boss', nome: porta.name, nomi: [porta.name], u: porta.u, v: porta.v, area: porta.area || '', areaIt: ita.get(porta.i)?.area || porta.area || '', boss: 'Echo of Tristram', regione: '', chiave: 'Wirt\'s Lucky Coins' });
  const tappe = punti.filter(p => p.k === 'waypoint' && p.regione);
  for (const p of punti) p.regione ||= vicino(p, tappe)?.regione || '';
  const etichette = ['towns', 'zones', 'areas'].flatMap(k => (en[k] || []).map((a, n) => ({ nomi: [...new Set([a.name, it?.[k]?.[n]?.u === a.u ? it[k][n].name : ''].filter(Boolean))], u: a.u, v: a.v })));
  return { punti, etichette, tessere: en.tiles };
}
const vicino = (p, tutti) => tutti.map(t => [Math.hypot(t.u - p.u, t.v - p.v), t]).sort((a, b) => a[0] - b[0])[0]?.[1];
export const tappa = (p, punti) => vicino(p, punti.filter(x => x.k === 'waypoint'));
const VERSI = [['→', 'est', 'east'], ['↘', 'sud-est', 'south-east'], ['↓', 'sud', 'south'], ['↙', 'sud-ovest', 'south-west'], ['←', 'ovest', 'west'], ['↖', 'nord-ovest', 'north-west'], ['↑', 'nord', 'north'], ['↗', 'nord-est', 'north-east']];
export const verso = (da, a) => VERSI[(Math.round(Math.atan2(a.v - da.v, a.u - da.u) / (Math.PI / 4)) + 8) % 8];
// Un nome scritto da un'altra parte (boss, tana, dungeon, città) -> il suo punto. I boss vengono prima.
export function trovaPunto(nome, punti) {
  const n = lettere(nome), q = ALTRI[n] || n; if (!q) return null;
  const voti = punti.map(p => { const b = lettere(p.boss), l = p.nomi.map(lettere); return [(b && b === q) || (p.boss && lettere(IN_ITALIANO[p.boss]) === q) ? 100 : l.includes(q) ? 60 : b && q.length > 4 && (b.includes(q) || q.includes(b)) ? 50 : 0, TIPI[p.k], p]; }).filter(v => v[0]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  return voti[0]?.[2] || null;
}
// I boss e le tane nominati in un testo, nell'ordine in cui compaiono.
export function citati(testo, punti) {
  const t = ` ${String(testo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z']+/g, ' ')} `, out = new Map();
  const prova = (nome, dato) => { const i = t.indexOf(` ${nome.toLowerCase().replace(/^the /, '').replace(/[^a-z']+/g, ' ').trim()} `); if (i >= 0 && !(out.get(dato.nome)?.i <= i)) out.set(dato.nome, { ...dato, i }); };
  for (const p of punti) if (p.k === 'boss') { const d = { nome: p.boss || p.nome, id: p.id }; for (const n of [p.boss, IN_ITALIANO[p.boss]]) if (n) prova(n, d); for (const n of p.nomi) prova(n, d); for (const [breve, lungo] of Object.entries({ 'Beast in Ice': 'Beast in the Ice', 'Reaper Council': 'The Reapers Reborn', Harbinger: 'Harbinger of Hatred', Butcher: 'The Butcher' })) if (lungo === p.boss) prova(breve, d); }
  for (const n in SENZA_INGRESSO) prova(n, { nome: n });
  return [...out.values()].sort((a, b) => a.i - b.i).map(({ i, ...d }) => d);
}

// ---------- La mappa aperta nel gioco ----------
// I nomi scritti sulla mappa hanno un posto noto: da due o più si ricava ingrandimento e spostamento, e quindi dove cade qualunque altro punto.
export function preparaEtichette(etichette) {
  const m = new Map();
  for (const e of etichette) for (const n of e.nomi) { const k = lettere(n); if (k.length > 3) m.set(k, [...(m.get(k) || []), e]); }
  return m;
}
export function aggancia(righe, nomi, H) {
  const visti = [];
  for (const r of righe) {
    const t = lettere(r.t); if (t.length < 4) continue;
    const k = nomi.has(t) ? t : t.length > 7 ? [...nomi.keys()].find(n => Math.abs(n.length - t.length) < 2 && distanza(t, n) <= 1 && distanza(n, t) <= 1) : null;
    if (k) for (const e of nomi.get(k)) visti.push({ k, e, x: r.x + r.w / 2, y: r.y + r.h / 2 });
  }
  let meglio = null;
  for (const a of visti) for (const b of visti) {
    if (a.k >= b.k) continue;
    const du = b.e.u - a.e.u, dv = b.e.v - a.e.v, d2 = du * du + dv * dv; if (d2 < 1e-6) continue;
    const s = ((b.x - a.x) * du + (b.y - a.y) * dv) / d2; if (s < H || s > 200 * H) continue;
    const tx = a.x - a.e.u * s, ty = a.y - a.e.v * s, dentro = new Map();
    for (const c of visti) { const e = Math.hypot(tx + c.e.u * s - c.x, ty + c.e.v * s - c.y); if (e < 0.035 * H && !(dentro.get(c.k)?.[0] <= e)) dentro.set(c.k, [e, c]); }
    const errore = [...dentro.values()].reduce((n, [e]) => n + e, 0) / (dentro.size || 1);
    if (!meglio || dentro.size > meglio.quanti || (dentro.size === meglio.quanti && errore < meglio.errore)) meglio = { quanti: dentro.size, errore, usati: [...dentro.values()].map(([, c]) => c) };
  }
  if (!meglio || meglio.quanti < 2) return null;
  if (meglio.quanti === 2) { // due nomi soli bastano se sono lunghi, unici, lontani tra loro e quasi perfettamente in linea
    const [a, b] = meglio.usati;
    if (meglio.errore > 0.01 * H || Math.hypot(a.x - b.x, a.y - b.y) < 0.25 * H || [a, b].some(c => c.k.length < 6 || nomi.get(c.k).length > 1)) return null;
  }
  const u = meglio.usati, m = f => u.reduce((n, c) => n + f(c), 0) / u.length, mu = m(c => c.e.u), mv = m(c => c.e.v), mx = m(c => c.x), my = m(c => c.y); // minimi quadrati su tutti quelli che combaciano
  const s = m(c => (c.e.u - mu) * (c.x - mx) + (c.e.v - mv) * (c.y - my)) / m(c => (c.e.u - mu) ** 2 + (c.e.v - mv) ** 2);
  return { s, tx: mx - mu * s, ty: my - mv * s, quanti: meglio.quanti };
}
export function segna(vista, p, W, H) { // dove disegnare: sul posto, o sul bordo con una freccia se è fuori dallo schermo
  const x = vista.tx + p.u * vista.s, y = vista.ty + p.v * vista.s, mx = 0.06 * H, sx = Math.max(mx, Math.min(W - mx, x)), sy = Math.max(mx, Math.min(H - mx, y));
  return { x: sx / W, y: sy / H, fuori: sx !== x || sy !== y, angolo: Math.round(Math.atan2(y - H / 2, x - W / 2) * 180 / Math.PI) };
}
