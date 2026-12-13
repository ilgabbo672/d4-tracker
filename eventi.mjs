// Funzioni pure: orari dei boss mondiali e delle Maree infernali (Stagione 16, patch 3.3.0).
const M = 60e3, OGNI = 210 * M;
const BOSS = { morte: ['Morte Errante', 'Wandering Death'], avarizia: ['Avarizia, il Maledetto dall\'Oro', 'Avarice, the Gold Cursed'], ashava: ['Ashava l\'Appestata', 'Ashava the Pestilent'], azmodan: ['Azmodan', 'Azmodan'] };
// Ordine fisso di 8 comparse; alla prima e alla quinta compare anche Avarizia in un'altra arena.
const GIRO = [['morte', 'avarizia'], ['avarizia'], ['avarizia'], ['ashava'], ['ashava', 'avarizia'], ['azmodan'], ['azmodan'], ['morte']];
export const ANCORA = { t: Date.UTC(2026, 11, 13, 11, 30), i: 7 }; // D4Guides, 13 dicembre 2026

export function prossimiBoss(ora, ancora = ANCORA, quanti = 8) { // resta in lista per i 15 minuti del combattimento
  const n = Math.ceil((ora - 15 * M - ancora.t) / OGNI);
  return Array.from({ length: quanti }, (_, k) => ({ t: ancora.t + (n + k) * OGNI, boss: GIRO[(((ancora.i + n + k) % 8) + 8) % 8].map(b => BOSS[b]) }));
}
// Dalla note di patch 3.3.0: zone del gioco base allo scoccare dell'ora, Nahantu e Skovos alla mezza.
export function prossimeMaree(ora) {
  const H = 60 * M, dopo = sfasa => Math.floor((ora - sfasa) / H + 1) * H + sfasa;
  return { base: dopo(0), espansioni: dopo(30 * M) };
}
// Riallinea gli orari leggendo la pagina inglese di D4Guides: una patch può spostarli. null = pagina cambiata, si tiene l'ancora di prima.
export function leggiAncora(html) {
  const m = html.match(/next world boss is ([^.]+?)\. The fight starts on (\w+ \d+, \d{4}) at (\d\d:\d\d) UTC[^.]*\. After that comes (.+?) at \d\d:\d\d/);
  if (!m) return null;
  const chi = s => Object.keys(BOSS).find(b => s.replace(/&#(x27|0?39);/gi, '\'').startsWith(BOSS[b][1])), t = Date.parse(`${m[2]} ${m[3]} UTC`);
  const i = GIRO.findIndex((g, k) => g[0] === chi(m[1]) && GIRO[(k + 1) % 8][0] === chi(m[4]));
  return i < 0 || !t ? null : { t, i };
}
