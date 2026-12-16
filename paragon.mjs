// In che ordine prendere i nodi Paragon della build. Il sito li elenca per riga, non nell'ordine di gioco: qui si ricostruisce un percorso sempre collegato. Nessuna rete.
const VERSI = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }, VICINI = [[0, -1, '↑'], [1, 0, '→'], [0, 1, '↓'], [-1, 0, '←']];
const GIRA = { 90: (r, c) => [20 - r, c], 180: (r, c) => [20 - c, 20 - r], 270: (r, c) => [r, 20 - c] };
// tabelloni: quelli della variante. nodi: numero del tabellone -> [{r, c, k tipo, n nome, t testo}]
export function caselle(tabelloni, nodi) {
  const tutte = new Map(), posti = [];
  tabelloni.forEach((t, i) => {
    const p = posti[t.padre ?? i - 1] || [0, 1], v = i ? VERSI[t.uscita] || [0, -1] : [0, -1], gira = GIRA[t.rotazione] || ((r, c) => [c, r]), presi = new Set(t.nodi);
    posti[i] = [p[0] + v[0], p[1] + v[1]];
    for (const n of nodi[t.id] || []) {
      const id = n.r + ',' + n.c, porta = n.k === 'start' || (n.k === 'gate' && !presi.has(id)); if (!presi.has(id) && !porta) continue;
      const [x, y] = gira(n.r, n.c); tutte.set(`${posti[i][0] * 22 + x},${posti[i][1] * 22 + y}`, { ...n, id: `${i}:${id}`, i, x: posti[i][0] * 22 + x, y: posti[i][1] * 22 + y, gratis: porta }); // il punto di partenza e la porta d'arrivo non costano punti
    }
  });
  return tutte;
}
// Mobalytics non elenca gli incavi dei glifi né le porte usate per attaccare un tabellone: senza, il percorso si spezza. D4Guides li ha già, e lì non cambia niente.
const LATO = { top: (x, y) => y === 0, bottom: (x, y) => y === 20, left: x => x === 0, right: x => x === 20 };
export function completa(tabelloni, nodi) {
  const fuori = tabelloni.map(t => ({ ...t, nodi: [...t.nodi] })), metti = (t, n) => { const id = n && n.r + ',' + n.c; if (id && !t.nodi.includes(id)) t.nodi.push(id); };
  fuori.forEach((t, i) => {
    if (t.glifo) metti(t, nodi[t.id]?.find(n => n.k === 'glyph_socket'));
    const padre = i && fuori[t.padre ?? i - 1]; if (!padre) return;
    const gira = GIRA[padre.rotazione] || ((r, c) => [c, r]); metti(padre, nodi[padre.id]?.find(n => n.k === 'gate' && LATO[t.uscita]?.(...gira(n.r, n.c))));
  });
  return fuori;
}
const attorno = (tutte, n) => VICINI.flatMap(([a, b, f]) => {
  const q = tutte.get(`${n.x + a},${n.y + b}`), oltre = n.k === 'gate' && tutte.get(`${n.x + 2 * a},${n.y + 2 * b}`);
  return q ? [[q, f]] : oltre?.k === 'gate' && oltre.i !== n.i ? [[oltre, f]] : [];
});
// Il percorso più corto da quello che hai già fino a un nodo. null = irraggiungibile.
function strada(tutte, presi, buono) {
  const da = new Map([...presi].map(n => [n, null])), coda = [...presi];
  for (const n of coda) {
    if (!presi.has(n) && buono(n)) { const out = []; for (let q = n; q && !presi.has(q); q = da.get(q)[0]) out.unshift({ n: q, f: da.get(q)[1] }); return out; }
    for (const [q, f] of attorno(tutte, n)) if (!da.has(q) && !(q.gratis && n.k !== 'gate')) { da.set(q, [n, f]); coda.push(q); }
  }
  return null;
}
// Quelli che hai, più le porte che si aprono da sole.
function partenza(tutte, gia) {
  const avuti = new Set(gia), presi = new Set([...tutte.values()].filter(n => n.k === 'start' || avuti.has(n.id)));
  for (const n of presi) for (const [q] of attorno(tutte, n)) if (q.gratis && n.k === 'gate') presi.add(q);
  return presi;
}
// Prima, tabellone per tabellone, l'incavo del glifo e il nodo leggendario; poi i rari, i magici e il resto.
// visti: numeri dei tabelloni già letti nel gioco. Si consiglia prima su quelli, perché degli altri non si sa cosa è preso.
export function ordine(tutte, gia = [], visti = []) {
  const presi = partenza(tutte, gia), out = [], tabelloni = [...new Set([...tutte.values()].map(n => n.i))].sort((a, b) => a - b), ok = visti.length ? visti : tabelloni;
  const prendi = (n, f, verso) => { presi.add(n); if (!n.gratis) out.push({ ...n, f, verso }); };
  // lungo la strada prende anche i nodi della build accanto: tirando dritto ne saltava uno e tornava a prenderlo molto dopo
  const vai = buono => { const s = strada(tutte, presi, buono); if (!s) return false; const verso = s.at(-1).n, sulla = new Set(s.map(x => x.n));
    for (const { n, f } of s) { prendi(n, f, verso); for (const [q, g] of attorno(tutte, n)) if (!presi.has(q) && !sulla.has(q) && !q.gratis && q.i === n.i && q.k !== 'gate') prendi(q, g, verso); }
    return true; };
  for (const buoni of [ok, tabelloni]) {
    for (const i of buoni) for (const k of ['glyph_socket', 'legendary']) vai(n => n.i === i && n.k === k);
    for (const k of ['rare', 'magic', '']) while (vai(n => !n.gratis && buoni.includes(n.i) && (!k || n.k === k)));
  }
  return out;
}
// ---------- Il tabellone aperto nel gioco ----------
// celle: [[colonna, riga, luce, anello rosso]] attorno al centro. Un nodo spento è grigio, uno preso è chiaro con l'anello rosso, il vuoto è nero.
const stato = ([, , m, a]) => m < 30 && a < 45 ? 0 : (m > 124 && a > 19) || (m > 60 && a > 35) ? 2 : m > 77 && m < 113 ? 1 : -1;
export const leggiCelle = t => { const [c, r] = String(t || '').split('|'); return r ? { centro: c.split(',').map(Number), celle: r.split(';').filter(Boolean).map(x => x.split(',').map(Number)) } : null; };
// Dove sta un nodo sullo schermo, rispetto a quello al centro: [colonna, riga].
// La build e tu potete aver girato il tabellone in modo diverso: la freccia segue il tuo.
export const giraFreccia = (f, da, a) => { const i = VICINI.findIndex(v => v[2] === f); return i < 0 ? f : VICINI[(i + (a - da) / 90 + 8) % 4][2]; };
export const daCentro = (x, r, c) => { const [a, b] = (GIRA[x.giro] || ((r, c) => [c, r]))(r, c); return [a - x.X, b - x.Y]; };
// Quale tabellone si vede, e quali dei suoi nodi sono presi. null = non si capisce (schermo coperto, tabellone di un'altra build).
export function riconosci(celle, tabelloni, nodi) {
  const viste = celle.map(c => [c[0], c[1], stato(c)]).filter(c => c[2] >= 0), prove = [];
  tabelloni.forEach((t, i) => { for (const giro of [0, 90, 180, 270]) {
    const gira = GIRA[giro] || ((r, c) => [c, r]), m = new Map((nodi[t.id] || []).map(n => [gira(n.r, n.c).join(), n])); if (!m.size) continue;
    for (let X = -4; X < 25; X++) for (let Y = -4; Y < 25; Y++) {
      let giuste = 0, dentro = 0, pieni = 0; const presi = [], liberi = [];
      for (const [a, b, s] of viste) {
        const x = X + a, y = Y + b; if (x < 0 || y < 0 || x > 20 || y > 20) continue;
        const n = m.get(x + ',' + y); dentro++; if (!!n === s > 0) giuste++; if (n && s) { pieni++; (s === 2 ? presi : liberi).push(`${i}:${n.r},${n.c}`); }
      }
      if (pieni > 14 && dentro > 29 && giuste / dentro > 0.9) prove.push({ i, giro, X, Y, voto: giuste / dentro, pieni, presi, liberi });
    } } });
  prove.sort((a, b) => b.voto - a.voto || b.pieni - a.pieni);
  return prove[0] && !(prove[1] && prove[1].voto > prove[0].voto - 0.04) ? prove[0] : null; // due posti quasi uguali: meglio non dire niente
}
