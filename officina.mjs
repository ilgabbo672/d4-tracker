// Occultista, fabbro e piano dei miglioramenti: cosa incantare, cosa temprare, in che ordine. Solo regole fisse, nessuna rete.
import { affissoPresente, traduci, eMitico } from './logica.mjs';
import { valori, voluta, corrisponde } from './giudizio.mjs';

const numero = t => parseFloat(String(t).replace(/,(?=\d{3})/g, ''));
const senza = t => t.replace(/\[[^\]]*\]?%?|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
const INIZIO = /^[+x]\s?\d|^\d[\d.,]*%\s|^attacks reduce/i;
// Le statistiche scritte sul pezzo, in ordine: le prime 4 sono sue, la quinta è la tempra.
export function affissi(p) {
  const i = p.righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r)), out = [];
  for (const grezza of p.righe.slice(i + 1)) {
    const r = grezza.replace(/^[A-Z] (?=[+x]?\d)/, ''); if (/^[A-Za-z]{1,2}$/.test(r)) continue; // i simboli accanto alle righe, letti come lettere
    if (/set count/i.test(r)) break;
    if (INIZIO.test(r) && !/block|armor per|quality/i.test(r)) { if (out.length === 5) break; out.push(r); }
    else if (out.length && (/:$|^imprinted|^impress/i.test(r) || (!r.includes('[') && r.split(/\s+/).filter(w => /[a-z]{2}/i.test(w)).length > 3))) break; // comincia l'effetto o il bonus del set
    else if (out.length) out[out.length - 1] += ' ' + r;
  }
  const intervalli = out.some(t => t.includes('['));
  return out.map((t, k) => {
    const x = /^x/i.test(t), v = numero(t.match(/\d[\d.,]*/)?.[0]), m = t.match(/\[\s*([\d.,]+)\s*-\s*([\d.,]+)/);
    let min = m ? numero(m[1]) : null, max = m ? numero(m[2]) : null; if (max > 4 * min && /1$/.test(m[2])) max = numero(m[2].slice(0, -1)); // "]" letta "1"
    const nome = senza(t.replace(/^[+x]?\s?\d[\d.,]*%?/i, '')).replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
    return { nome, x, v, testo: senza(t), quota: max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : null, sup: (max > min && v > max * 1.02) || (k < 4 && intervalli && !t.includes('[')) }; // il gioco non scrive l'intervallo dei Superiori
  }); // un nome non letto resta vuoto: così la quinta è sempre la tempra
}
export const tempra = p => affissi(p)[4] || null;
export const qualita = p => { const m = p.righe.map(r => r.match(/^(\d{1,2})\s*\(.*\/\s*25\)\s*Quality/i)).find(Boolean); return m ? +m[1] : null; };

const vuole = (a, stat) => { // a: {nome, x}
  if (!a.nome) return false;
  const w = voluta(stat), x = a.x || /multiplier/i.test(a.nome);
  return w ? Object.keys(valori([`${x ? 'x' : '+'}5% ${a.nome}`, `${x ? 'x' : '+'}5 ${a.nome}`])).some(k => corrisponde(k, w)) : affissoPresente({ righe: [a.nome] }, stat);
};
const stessa = (a, b) => !!a.nome && !!b.nome && !!a.x === !!b.x && affissoPresente({ righe: [a.nome] }, b.nome) && affissoPresente({ righe: [b.nome] }, a.nome);
// Quanto serve una statistica in quello slot: prima quelle col Superiore, poi l'ordine della build, poi quelle che la build vuole altrove.
export function serve(a, posto, tutti = []) {
  const s = posto?.statistiche || [], i = s.findIndex(n => vuole(a, n));
  if (i >= 0) return 100 - i * 5 + (posto.prioritarie?.includes(s[i]) ? 40 : 0);
  if (posto?.tempra && vuole(a, posto.tempra)) return 60;
  if (/^weapon damage/i.test(a.nome)) return 50;
  return tutti.reduce((n, c) => n + (c.slot !== posto?.slot && (c.statistiche || []).some(q => vuole(a, q)) ? 2 : 0), 0);
}

// Da sostituire senza rimpianti: né Superiore, né un moltiplicatore di danno, né voluta.
const inutile = (a, posto) => !!a.nome && !a.sup && !a.x && serve(a, posto) < 1;

// ---------- Le schermate dell'Occultista e della tempra ----------
// f: lettura dello schermo. ultimo: l'ultimo pezzo passato sotto il mouse. postoDi: pezzo -> slot della build.
export function officina(f, pezzi, ultimo, postoDi, tutti, lingua = 'it', ricetta = () => '') {
  const t = (it, en) => lingua === 'en' ? en : it, { larghezza: W, altezza: H } = f, sx = f.righe.filter(r => r.x < 0.62 * W), vede = re => sx.find(r => re.test(r.t));
  const incanto = vede(/\bto replace af|affix to be rep|already has an ench/i), tempr = !incanto && vede(/to add aff/i);
  if (!incanto && !tempr) return null;
  const ok = '#3FD99B', forse = '#FFB02E', no = '#FF8177', tipo = incanto ? 'incanto' : 'tempra';
  const righe = sx.map(r => ({ ...r, t: r.t.replace(/^.{0,3}[•·]\s*/, '') })).map(r => ({ r, m: r.t.match(/((?:to )?[A-Za-z][A-Za-z'’ ]{3,}?)\W*$/) })).filter(({ r, m }) => m && /^\W*[+x[\d]/i.test(r.t) && /\d/.test(r.t.slice(0, m.index)) && !/level|reroll|required|gold|charge/i.test(r.t))
    .map(({ r, m }) => ({ r, nome: m[1].trim() + (sx.some(q => /^\W*multiplier\W*$/i.test(q.t) && q.y > r.y && q.y - r.y < 2.5 * r.h && Math.abs(q.x - r.x) < 0.05 * W) ? ' Multiplier' : ''), x: /^\W*x/i.test(r.t), v: numero(r.t.match(/\d[\d.,]*/)[0]), gamma: /^\W*[+x]?\s?\[|^\W*[+x]?\d[\d.,]*\s?-\s?\d|^\s*-\s/i.test(r.t) }));
  const uguale = (a, b) => !a.gamma && a.v === b.v && stessa(a, b);
  // quale pezzo c'è nello slot: quello con gli stessi numeri, altrimenti l'ultimo guardato
  const voti = pezzi.filter(p => !['Talismano', 'Sigillo'].includes(p.tipo)).map(p => { const a = affissi(p); return [righe.filter(r => a.some(b => uguale(r, b))).length + (p === ultimo ? 0.5 : 0), p]; }).sort((a, b) => b[0] - a[0]);
  const p = voti[0]?.[0] >= 1.5 ? voti[0][1] : ultimo, posto = p && postoDi(p);
  if (!posto) return { tipo, righe: [{ piccolo: true, t: t('Passa il mouse una volta sull\'oggetto, così so qual è.', 'Hover over the item once, so I know which one it is.') }] };
  const nome = p.mostra || p.nome, suoi = affissi(p), out = [{ piccolo: true, t: `${traduci(p.tipo, lingua)}: ${nome}` }], su = r => ({ x: Math.max(0.01, (r.x - 0.03 * H) / W), y: (r.y + r.h / 2) / H });
  if (tempr) {
    const c = posto.tempra, ora = suoi[4]?.nome ? suoi[4] : null; if (!c) return { tipo, righe: [...out, { t: t('La build non chiede una tempra qui.', 'Your build doesn\'t ask for a temper here.') }] };
    const giusta = ora && affissoPresente({ righe: [ora.nome] }, c), q = ora?.quota;
    out.push({ a: '★', c: forse, t: `${t('Tempra da mettere', 'Temper to use')}: ${c}` }); if (ricetta(c)) out.push({ piccolo: true, t: `${t('Ricetta', 'Recipe')}: ${ricetta(c)}` });
    if (!ora) out.push({ piccolo: true, t: t('Sul pezzo non leggo ancora una tempra.', 'I don\'t see a temper on this item yet.') });
    else if (!giusta) out.push({ a: '✗', c: no, t: t('Ora ha un\'altra tempra: cambiala', 'It has a different temper: replace it'), v: ora.testo });
    else if (eMitico(p) || ora.sup || q >= 0.85) out.push({ a: '✓', c: ok, t: t('Fermati: è già ottima', 'Stop here: it\'s already great'), v: ora.testo });
    else out.push({ a: q == null ? '•' : q >= 0.6 ? '•' : '▲', c: forse, t: q == null ? t('La tempra è giusta', 'Right temper') : q >= 0.6 ? t(`Giusta, al ${Math.round(q * 100)}% del massimo. Riprova solo se hai cariche in più`, `Right one, ${Math.round(q * 100)}% of its range. Reroll only with spare charges`) : t(`Giusta ma bassa (${Math.round(q * 100)}%). Riprova`, `Right one but low (${Math.round(q * 100)}%). Reroll`), v: ora.testo });
    const r = !(giusta && (ora.sup || q >= 0.85)) && sx.find(x => !/\d/.test(x.t.slice(0, 1)) || /\[/.test(x.t) ? affissoPresente({ righe: [x.t] }, c) && x.t.length < c.length + 22 : false);
    return { tipo, righe: out, segno: r ? su(r) : null };
  }
  const testa = vede(/affix to be rep/i), miei = righe.filter(r => suoi.some(b => uguale(r, b))), sotto = testa && righe.filter(r => r.r.y > testa.y && !r.gamma && r.r.y - testa.y < 0.1 * H).sort((a, b) => a.r.y - b.r.y)[0];
  const vecchio = sotto || righe.find(r => !r.gamma && righe.some(q => q !== r && uguale(q, r))) /* scritta due volte: nel pezzo e in cima all'elenco */ || (miei.length === 1 ? miei[0] : null), offerte = righe.filter(r => r !== sotto && !miei.includes(r) && !(miei.filter(m => Math.abs(m.r.x - r.r.x) < 0.05 * H).length > 1)); // nella colonna del pezzo: è sua, letta male
  const altri = suoi.slice(0, 4).filter(a => !vecchio || !stessa(a, vecchio)), punti = a => serve(a, posto, tutti), vale = r => altri.some(a => stessa(a, r)) ? -1 : punti(r); // la stessa statistica non esce due volte
  const base = vecchio ? punti(vecchio) : 0, buone = offerte.filter(r => vale(r) > base).sort((a, b) => vale(b) - vale(a)).filter((r, i, l) => l.findIndex(q => stessa(q, r)) === i);
  const elenco = offerte.filter(r => r.gamma).length * 2 > offerte.length; // intervalli [min - max] = quello che può uscire, non ancora pagato
  if (offerte.length && !elenco) {
    const m = buone[0];
    if (m) out.push({ a: '✓', c: ok, t: `${t('Prendi', 'Take')}: ${m.nome}`, v: vale(m) >= 80 ? t('la vuole la build', 'your build wants it') : t('utile', 'useful') });
    else out.push({ a: '•', c: forse, t: t('Tieni quella vecchia (Nessun cambiamento)', 'Keep the old one (No Change)'), v: vecchio?.nome || '' });
    return { tipo, righe: out, segno: m ? su(m.r) : null };
  }
  if (!vecchio) {
    const f4 = suoi.slice(0, 4), via = f4.filter(a => inutile(a, posto)).sort((a, b) => punti(a) - punti(b))[0], r = via && righe.find(q => uguale(q, via));
    out.push(via ? { a: '✗', c: no, t: `${t('Cambia questa', 'Replace this one')}: ${via.testo}` } : { a: '✓', c: ok, t: t('Le sue statistiche servono tutte: non incantarlo', 'All its stats are useful: leave it') });
    const cerca = (posto.statistiche || []).filter(n => !f4.some(a => vuole(a, n))).slice(0, 3); if (via && cerca.length) out.push({ titolo: true, t: t('Cerca di ottenere', 'Aim for') }, ...cerca.map(n => ({ a: '★', c: forse, t: n })));
    return { tipo, righe: out, segno: r ? su(r.r) : null };
  }
  out.push({ piccolo: true, t: `${t('Cambi', 'Replacing')}: ${vecchio.nome}` });
  const manca = (posto.statistiche || []).filter((n, i) => 100 - i * 5 + (posto.prioritarie?.includes(n) ? 40 : 0) > base && !altri.some(a => vuole(a, n)) && !vuole(vecchio, n) && !offerte.some(r => vuole(r, n)));
  if (buone.length) out.push({ titolo: true, t: t('Qui possono uscire, in ordine', 'You can get here, best first') }, ...buone.slice(0, 4).map(r => ({ a: vale(r) >= 80 ? '★' : '•', c: vale(r) >= 80 ? ok : '#B8A494', t: r.nome })));
  else if (base >= 80 && !manca.length) out.push({ a: '✓', c: ok, t: t('La build vuole già questa: tienila', 'Your build already wants this one: keep it') });
  if (manca.length) out.push({ piccolo: true, t: offerte.length ? t(`Non le vedo in questo elenco (scorri per controllare): ${manca.join(', ')}`, `Not in this list so far (scroll to check): ${manca.join(', ')}`) : t(`Cerca di ottenere: ${manca.join(', ')}. Apri l'elenco con l'occhio per vedere se possono uscire.`, `Aim for: ${manca.join(', ')}. Open the list (eye button) to see if they can appear.`) });
  return { tipo, righe: out };
}

// ---------- Piano dei miglioramenti ----------
const eUnico = p => p.righe.slice(0, Math.max(0, p.righe.findIndex(r => /[il1]tem\s*p.?wer/i.test(r)))).some(r => /\bunique\b/i.test(r));
// Passi sui pezzi che hai addosso e cosa andare a prendere. Stessa forma di L.consigli: {peso, t, d}.
export function piano(confronto, lingua = 'it', fonti = {}) {
  const out = [], t = (it, en) => lingua === 'en' ? en : it, slot = c => traduci(c.slot, lingua), nome = p => p.mostra || p.nome, di = (peso, a, b) => out.push({ peso, t: a, d: b });
  for (const c of confronto) {
    if (/Talismano|Sigillo/.test(c.slot)) { if (c.stato === 'manca') di(55, t(`Non trovo ${c.nome}`, `${c.nome} not found`), t(`Posto: ${c.slot}.`, `Slot: ${slot(c)}.`)); continue; }
    const boss = fonti[c.nome]?.boss?.slice(0, 3).join(', '), p = c.trovato;
    if (c.stato === 'manca' && c.unico) di(80, t(`Trova ${c.nome}`, `Farm ${c.nome}`), (boss && boss !== 'General Unique Pool' ? t(`Lo lascia: ${boss}. `, `Dropped by: ${boss}. `) : '') + t(`Posto: ${c.slot}.`, `Slot: ${slot(c)}.`) + (c.attuale ? t(` Ora hai ${nome(c.attuale)}.`, ` You're wearing ${nome(c.attuale)}.`) : ''));
    if (c.nonMitico) di(60, `${slot(c)}: ${t('serve la versione Mitica', 'needs the Mythic version')}`, t(`${c.nome} è giusto, ma la build lo vuole Mitico. Cubo Horadrico: unico Ancestrale + 5 Scintille Splendenti, le statistiche restano. Puoi indossarne solo 1 creato così: gli altri devono cadere già Mitici.`, `${c.nome} is right, but the build wants it Mythic. Horadric Cube: Ancestral Unique + 5 Resplendent Sparks, it keeps its stats. You can wear only 1 made this way: the others must drop as Mythic.`));
    if (!p || !['ok', 'aspetto', 'scambiato'].includes(c.stato)) continue;
    if (c.stato === 'aspetto' && c.diverso && eUnico(p)) di(52, `${slot(c)}: ${t('serve un leggendario con', 'needs a Legendary with')} ${c.nome}`, t(`Ora hai l'unico ${nome(p)}: su un unico non si imprimono aspetti.`, `You're wearing the Unique ${nome(p)}: Uniques can't be imprinted.`));
    else if (c.stato === 'aspetto' && c.diverso) di(79, `${slot(c)}: ${t('imprimi', 'imprint')} ${c.nome}`, t(`Occultista. Su ${nome(p)} c'è un altro aspetto.`, `Occultist. ${nome(p)} has a different aspect.`));
    const a = affissi(p); if (a.length < 3) continue; // letto male: meglio tacere
    const via = a.slice(0, 4).filter(x => inutile(x, c)).sort((x, y) => serve(x, c, confronto) - serve(y, c, confronto))[0], m = c.mancanti.filter(n => !/evade/i.test(n)), meglio = m.find(n => c.prioritarie?.includes(n)) || m[0];
    if (via && meglio) di(c.prioritarie?.includes(meglio) ? 78 : 74, `${slot(c)}: ${t('incanta', 'enchant')} ${via.nome} → ${meglio}`, t(`Occultista, su ${nome(p)}.${m.length > 1 ? ` Vanno bene anche: ${m.filter(n => n !== meglio).join(', ')}.` : ''} Se l'hai già incantato, puoi cambiare solo quella stessa statistica.`, `Occultist, on ${nome(p)}.${m.length > 1 ? ` Also good: ${m.filter(n => n !== meglio).join(', ')}.` : ''} If you already enchanted it, only that same stat can change.`));
    else if (meglio && !(c.stato === 'aspetto' && eUnico(p))) di(50, `${slot(c)}: ${t('manca', 'missing')} ${meglio}`, t(`Cerca un ${c.nome} migliore: la build vuole anche ${m.join(', ')}.`, `Look for a better ${c.nome}: the build also wants ${m.join(', ')}.`));
    const tm = a[4], giusta = tm && c.tempra && affissoPresente({ righe: [tm.nome] }, c.tempra);
    if (c.tempra && a.length >= 4 && tm?.nome !== '' && !giusta) di(tm ? 70 : 76, `${slot(c)}: ${t('tempra', 'temper')} ${c.tempra}`, t(`Fabbro, su ${nome(p)}. ${tm ? `Ora ha ${tm.testo}.` : 'Non ci leggo una tempra.'}`, `Blacksmith, on ${nome(p)}. ${tm ? `It has ${tm.testo} now.` : 'I don\'t see a temper on it.'}`));
    const q = qualita(p); if (q != null && q < 25 && !via && (!c.tempra || giusta)) di(45, `${slot(c)}: ${t('affinatura', 'masterwork')} ${q} → 25`, t(`Fabbro. ${nome(p)} è a posto: ogni punto dà +1% a tutto.`, `Blacksmith. ${nome(p)} is ready: each point gives +1% to everything.`));
  }
  return out;
}
