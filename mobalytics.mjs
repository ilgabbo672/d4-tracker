// Legge una build dal codice di una pagina Mobalytics copiato dal giocatore (Ctrl+U nel suo browser). Funzioni pure: nessuna richiesta al sito, che blocca i programmi.
import { SLOT, piuArmi } from './logica.mjs';
import { slug } from './giudizio.mjs';

const POSTO = { helm: 'Elmo', 'chest-armor': 'Torso', gloves: 'Guanti', pants: 'Pantaloni', boots: 'Stivali', amulet: 'Amuleto', 'ring-1': 'Anello 1', 'ring-2': 'Anello 2', weapon: 'Arma', offhand: 'Mano secondaria' };
const PICCOLE = new Set(['to', 'of', 'the', 'by', 'per', 'on', 'with', 'for', 'and', 'a']);
export const titolo = id => String(id || '').split('-').map((p, i) => i && PICCOLE.has(p) ? p : p === 'evades' ? 'Evade\'s' : p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
// "critical-strike-damage-multiplier" -> "x% Critical Strike Damage Multiplier", come le scrivono gioco e D4Guides.
export const statistica = id => /-multipl?i?er$/.test(id) ? 'x% ' + titolo(id.replace(/-multipl?i?er$/, '-multiplier')) : titolo(id);
// "worldly-endurance-maximum-life" = ricetta + statistica. Le ricette sono di due parole, a volte con notte o giorno.
const tempra = id => statistica(id.replace(/^[a-z]+-[a-z]+-(?:(?:night|day)-)?/, ''));
const bonusSet = id => id.startsWith('1-set-count-to-') ? '+1 to the set bonus count of ' + titolo(id.slice(15)) : titolo(id);

// Il disegno di un oggetto sul loro sito: "aspects/aphotic-aspect". Solo le icone, e mai altri indirizzi.
const disegno = u => String(u || '').match(/^https:\/\/cdn\.mobalytics\.gg\/assets\/diablo-4\/icons\/([\w-]+\/[\w-]+)\.webp/)?.[1] || '';
// Il testo dell'autore, dal suo formato a Markdown.
function scritto(n) {
  const figli = sep => (n.children || []).map(scritto).join(sep);
  switch (n.type) {
    case 'text': return n.text || '';
    case 'linebreak': return '\n';
    case 'static-data-widget': return n.label || '';
    case 'heading': return `\n${/h[1-3]/.test(n.tag) ? '#####' : '####'} ${figli('').trim()}\n`;
    case 'listitem': return `\n- ${figli('').trim()}`;
    case 'tablecell': return figli(' ').replace(/\s+/g, ' ').replace(/\|/g, '/').replace(/#{4,5} /g, '').trim();
    case 'tablerow': return `\n| ${figli(' | ')} |`;
    case 'list': return `\n${(n.children || []).map((c, i) => scritto(c).replace(/^\n- /, n.listType === 'number' ? `\n${i + 1}. ` : '\n- ')).join('')}\n`;
    case 'paragraph': { const t = figli('').trim(), soli = (n.children || []).filter(c => c.type !== 'linebreak'); return soli.length && t && t.length < 70 && !/[\n.]/.test(t) && soli.every(c => c.type === 'text' && c.format & 1) ? `\n#### ${t}\n` : `\n${figli('')}\n`; } // una riga tutta in grassetto fa da titolo
    case 'table': return `\n${figli('')}\n`;
    default: return figli('');
  }
}
function testi(o, fuori = []) { // ogni testo dentro un riquadro della pagina
  if (o && typeof o === 'object') { if (o.root?.children) fuori.push(scritto(o.root)); else Object.values(o).forEach(x => testi(x, fuori)); }
  return fuori;
}
const SALTA = /Discovery|Promo|LootFilter|Comments|Changelog|TableOfContent|Video|Tracking/;
function guida(contenuto, ids, visti = new Set()) {
  const per = Object.fromEntries(contenuto.map(c => [c.id, c])), out = [];
  (function apri(lista) {
    for (const id of lista || []) {
      const c = per[id]; if (!c || visti.has(id)) continue; visti.add(id);
      const { childrenIds, childrenVariants, ...d } = c.data || {};
      if (!SALTA.test(c.__typename || '') && !/^changelog$/i.test(d.title || '') && !childrenVariants) { const t = testi(d).join('\n').replace(/[\u200b-\u200f\u2060-\u2064\ufeff]/g, '').replace(/\n{3,}/g, '\n\n').trim(); if (t) out.push(`## ${d.title || 'Guide'}\n${t}`); }
      apri(childrenIds);
    }
  })(ids);
  return out;
}

// Nella pagina, col clic del giocatore: l'albero delle abilità che sta guardando (posti, linee, disegni). Il sito lo tiene nella memoria della pagina, non nel codice. Se manca, la build arriva lo stesso.
const ALBERO = `()=>{try{const r=document.querySelector('[data-testid=document-ug-skill-tree-widget]'),q=[r[Object.keys(r).find(k=>k.startsWith('__reactFiber'))].child];for(let n=0;q.length&&n<1e5;n++){const f=q.pop();if(!f)continue;const p=f.memoizedProps;if(p&&p.sections&&p.skills&&p.skills[0]&&p.skills[0].skillTreeX!==undefined){const z=new Set(p.sections.map(s=>s.id));return '<!--D4ALBERO'+JSON.stringify({z:p.sections.map(s=>[s.skillTreeX,s.skillTreeY,s.iconUrl]),n:p.skills.filter(s=>z.has(s.section.id)).map(s=>[s.id,s.type.id,s.skillTreeX,s.skillTreeY,(s.dependsOn[0]||{}).id||'',s.iconUrl,s.name,p.sections.findIndex(x=>x.id===s.section.id)])})+'-->'}q.push(f.sibling,f.child)}}catch(e){}return''}`.replace(/%/g, '%25');
export function alberoDi(testo) { // null = non c'è o non si legge
  const i = testo.lastIndexOf('<!--D4ALBERO'); if (i < 0) return null;
  let a; try { a = JSON.parse(testo.slice(i + 12, testo.indexOf('-->', i))); } catch { return null; }
  const num = x => Number.isFinite(x) && Math.abs(x) < 1e5, nodi = (Array.isArray(a.n) ? a.n : []).filter(n => Array.isArray(n) && /^[\w-]+$/.test(n[0]) && ['basic', 'talent', 'enhancement', 'connector'].includes(n[1]) && num(n[2]) && num(n[3])).slice(0, 900)
    .map(([s, k, x, y, p, i, n, z]) => ({ s, k, x, y, p: String(p), i: disegno(i), n: String(n).slice(0, 90), z: +z || 0 }));
  const hub = (Array.isArray(a.z) ? a.z : []).filter(h => num(h?.[0]) && num(h[1])).slice(0, 12).map(([x, y, i]) => ({ x, y, i: disegno(i) }));
  return nodi.length > 20 && hub.length ? { nodi, hub } : null;
}

// L'albero intero quando Mobalytics non l'ha ancora mandato: dall'elenco delle abilità di D4Guides, disegnato come su Mobalytics.
// Ogni abilità ha 7 potenziamenti: i primi 4 piccoli (due rombi con due tondi), gli ultimi 3 grandi. ordine(s) = i nomi come li scrive la sua pagina.
const SEZIONI = ['basic', 'core', 'defensive', 'agility', 'subterfuge', 'imbuement', 'brawling', 'weapon-mastery', 'companion', 'wrath', 'macabre', 'corruption', 'curse', 'curses', 'conjuration', 'mastery', 'archfiend', 'sigil', 'focus', 'potency', 'ultimate']; // l'ordine dell'albero nel gioco
export function alberoDaElenco(elenco, ordine = () => null) {
  const attive = elenco.filter(x => !x.di && x.cat), figli = s => { const tutti = elenco.filter(x => x.di === s).map(x => x.nome), o = ordine(s) || []; return [...o.filter(n => tutti.includes(n)), ...tutti.filter(n => !o.includes(n))]; };
  const posto = c => { const i = SEZIONI.indexOf(slug(c)); return i < 0 ? SEZIONI.length - 1.5 : i; }; // una sezione nuova va prima dell'Ultimate
  const sezioni = [...new Set(attive.filter(a => figli(slug(a.nome)).length).map(a => a.cat))].sort((a, b) => posto(a) - posto(b)); if (!sezioni.length) return null;
  const nodi = [], hub = [], X = [905, 645, 1165, 645, 905, 905, 645, 1165];
  let y = 535, prima = 0;
  sezioni.forEach((cat, z) => {
    const qui = attive.filter(a => a.cat === cat && figli(slug(a.nome)).length), lati = [qui.filter((_, i) => i % 2), qui.filter((_, i) => !(i % 2))], alto = Math.max(...lati.map(l => l.length));
    if (z) y += (prima + alto) * 120 + 230; prima = alto;
    const hx = X[z % X.length]; hub.push({ x: hx, y, i: 'skillsections/' + ({ imbuement: 'imbuements' }[slug(cat)] || slug(cat)) });
    lati.forEach((l, lato) => l.forEach((a, i) => {
      const m = lato ? 1 : -1, s = slug(a.nome), sx = hx + 190 * m, sy = y + 36 + (i - (l.length - 1) / 2) * 240, f = figli(s);
      const n = (s_, k, x, y_, p, nome) => nodi.push({ s: s_, k, x: Math.round(x), y: Math.round(y_), p, i: '', n: nome, z });
      n(s, 'basic', sx, sy, '', a.nome);
      // la forma di Mobalytics per un'abilità rivolta a destra; a sinistra è allo specchio
      [[56, -74, -55], [93, 0, 56]].forEach(([cx, cy, ty], j) => { const due = f.slice(j * 2, j * 2 + 2); if (!due.length) return; const c = `${s}-c${j}`, X0 = sx + cx * m, Y0 = sy + cy; n(c, 'connector', X0, Y0, s, '');
        due.forEach((t, q) => n(`${s}-${slug(t)}`, 'talent', X0 + q * 47 * m, Y0 + ty, c, `${a.nome}: ${t}`)); });
      const grandi = f.slice(4, 7); if (grandi.length) { const c = `${s}-c2`, X0 = sx + 149 * m, Y0 = sy - 36; n(c, 'connector', X0, Y0, s, '');
        grandi.forEach((t, q) => n(`${s}-${slug(t)}`, 'enhancement', X0 + [56, 93, 56][q] * m, Y0 + [-56, 0, 56][q], c, `${a.nome}: ${t}`)); }
    }));
  });
  return { nodi, hub, finto: true };
}

// Il pulsante nella barra dei preferiti: manda all'app la pagina che il giocatore ha aperto, lo stesso codice di Ctrl+U. Parte solo con un clic. Il meta serve perché da https a 127.0.0.1 il browser scriverebbe "Origin: null", che l'app rifiuta.
export const pulsante = (porta, en) => `javascript:(async()=>{if(!/(^|\\.)mobalytics\\.gg$/.test(location.hostname)||!location.pathname.startsWith('/diablo-4/'))return alert(${JSON.stringify(en ? 'Open a Diablo 4 build on Mobalytics first.' : 'Apri prima una build di Diablo 4 su Mobalytics.')});const f=document.createElement('form'),t=document.createElement('textarea'),m=document.createElement('meta');m.name='referrer';m.content='origin';document.head.append(m);f.method='post';f.enctype='text/plain';f.action='http://127.0.0.1:${porta}/mobalytics';t.name='t';t.value=await(await fetch(location.href)).text()+(${ALBERO})();f.hidden=true;f.append(t);document.body.append(f);f.submit()})()`;
// Aggiunge il pulsante ai preferiti del browser dell'app senza toccare gli altri. null = è già a posto.
export function conPulsante(preferiti, nome, url) {
  const p = preferiti?.roots?.bookmark_bar ? structuredClone(preferiti) : { version: 1, roots: { bookmark_bar: { children: [], id: '1', name: 'Bookmarks bar', type: 'folder' }, other: { children: [], id: '2', name: 'Other bookmarks', type: 'folder' }, synced: { children: [], id: '3', name: 'Mobile bookmarks', type: 'folder' } } };
  const barra = p.roots.bookmark_bar.children ??= [], mio = barra.find(x => /^javascript:.*127\.0\.0\.1.*\/mobalytics/.test(x.url || ''));
  if (mio?.url === url && mio.name === nome) return null;
  const ids = []; (function conta(n) { if (n?.id) ids.push(+n.id || 0); n?.children?.forEach(conta); })({ children: Object.values(p.roots) });
  if (mio) Object.assign(mio, { name: nome, url }); else barra.unshift({ id: String(Math.max(3, ...ids) + 1), name: nome, type: 'url', url });
  delete p.checksum; // il browser lo ricalcola
  return p;
}

export const eMobalytics = testo => testo.includes('__PRELOADED_STATE__');
function documento(testo) {
  const i = testo.indexOf('{', testo.indexOf('__PRELOADED_STATE__')), f = testo.indexOf('</script>', i), pezzo = testo.slice(i, f < 0 ? undefined : f);
  let stato; try { stato = JSON.parse(pezzo.slice(0, pezzo.lastIndexOf('}') + 1).replace(/:undefined\b/g, ':null')); } catch { return null; }
  const query = stato?.diablo4State?.apollo?.graphqlV2?.queries;
  return (Array.isArray(query) ? query : []).flatMap(q => q?.state?.data || []).map(x => x?.game?.documents?.userGeneratedDocumentBySlug?.data).find(d => d?.data?.buildVariants?.values?.length) || null;
}

// I tabelloni hanno una casella sulla griglia (x = in giù, y = a destra): qui diventano "attaccato a quale, da che lato".
function tavole(p, classe, { tabelloni, glifi }) {
  const senza = s => String(s || '').replace(new RegExp(`^${classe}-`), ''), messi = [], numeri = Object.keys(tabelloni).map(Number), restano = (p?.boards || []).filter(b => b?.board?.slug);
  const trova = (tab, s) => Object.entries(tab).find(([, x]) => slug(x.nome) === s);
  while (restano.length) {
    let i = 0, padre = null, uscita = '';
    if (messi.length) {
      const lato = (a, b) => ({ '-1,0': 'top', '1,0': 'bottom', '0,-1': 'left', '0,1': 'right' })[`${b.x - a.x},${b.y - a.y}`];
      i = restano.findIndex(b => messi.some(m => lato(m, b))); if (i < 0) break; // staccato dagli altri: non si può disegnare
      padre = messi.findIndex(m => lato(m, restano[i])); uscita = lato(messi[padre], restano[i]);
    }
    messi.push({ ...restano.splice(i, 1)[0], padre, uscita });
  }
  return messi.map(b => {
    const nome = senza(b.board.slug).replace(/-board$/, ''), t = trova(tabelloni, nome), gl = senza(b.glyph?.slug), g = gl ? trova(glifi, gl) : undefined;
    const nodi = (p.nodes || []).map(n => String(n?.slug)).filter(n => n.startsWith(b.board.slug + '-x')).map(n => n.slice(b.board.slug.length).match(/^-x(\d+)-y(\d+)$/)).filter(Boolean).map(m => `${m[2] - 1},${m[1] - 1}`);
    return { nome: t?.[1].nome || titolo(nome), icona: t?.[1].icona || '', id: t ? +t[0] : nome === 'starter' && numeri.length ? Math.min(...numeri) - 1 : undefined, // l'elenco di D4Guides salta lo Starter: è il numero prima del primo della classe
      padre: b.padre, uscita: b.uscita, rotazione: +b.rotation || 0, nodi, glifo: g?.[1].nome || titolo(gl), iconaGlifo: g?.[1].icona || '', livello: +b.glyphLevel || 0 };
  });
}
function abilitaDi(v, abilita) {
  const conta = {}; for (const x of v.skillTree?.skills || []) if (x?.skill?.slug && x.actionType !== 'DEACTIVATE') conta[x.skill.slug] = (conta[x.skill.slug] || 0) + 1;
  const tasti = {}, nomi = {}; for (const x of v.assignedSkills?.skills || []) if (x?.skill?.slug) { tasti[x.skill.slug] = x.position; nomi[x.skill.slug] = x.skill.name; conta[x.skill.slug] ??= 1; }
  const note = Object.values(abilita), basi = new Set([...Object.keys(nomi), ...Object.keys(conta).filter(s => !Object.keys(conta).some(k => s.startsWith(k + '-'))), ...note.filter(a => !a.di).map(a => slug(a.nome))]);
  return Object.entries(conta).map(([s, gradi]) => {
    const a = note.find(a => (a.di ? `${a.di}-${slug(a.nome)}` : slug(a.nome)) === s), di = a ? a.di : basi.has(s) ? '' : [...basi].filter(b => s.startsWith(b + '-')).sort((x, y) => y.length - x.length)[0] || '';
    return { nome: a?.nome || nomi[s] || titolo(di ? s.slice(di.length + 1) : s), icona: a?.icona || '', di, gradi, tasto: tasti[s] || 0 };
  }).sort((a, b) => (a.tasto || 99) - (b.tasto || 99));
}
// Le meccaniche di classe: incantesimi, maestria, specializzazione, doni, sala degli spiriti, Libro dei Morti. [titolo it, titolo en, voci {nome, testo}]
const ANIMALI = { DEER: 'Deer', EAGLE: 'Eagle', WOLF: 'Wolf', SNAKE: 'Snake' };
export function meccanicheDi(a) {
  if (!a) return [];
  const voce = x => x?.name ? { nome: String(x.name), testo: String(x.enchantment || '') } : null, elenco = l => (Array.isArray(l) ? l : []).map(voce).filter(Boolean);
  const sala = a.spiritGuardians || {}, out = [
    ['Incantesimi', 'Enchantments', elenco(a.enchantments)],
    ['Maestria nelle armi', 'Weapon Expertise', elenco(a.expertise)],
    ['Specializzazione', 'Specialization', elenco(a.specialization)],
    ['Doni degli spiriti', 'Spirit Boons', (Array.isArray(a.boons) ? a.boons : []).flatMap(b => elenco(b?.value).map(v => ({ ...v, nome: `${ANIMALI[b.type] || titolo(String(b.type || '').toLowerCase())}: ${v.nome}` })))],
    ['Sala degli spiriti', 'Spirit Hall', [['Primary', sala.primaryId], ['Secondary', sala.secondaryId]].filter(x => x[1]).map(([k, x]) => ({ nome: `${k}: ${titolo(x)}`, testo: '' }))],
    ['Libro dei Morti', 'Book of the Dead', (Array.isArray(a.summons) ? a.summons : []).map(s => voce(s?.spec)).filter(Boolean)]];
  return out.filter(x => x[2].length).map(([it, en, voci]) => ({ it, en, voci }));
}
const mercenario = s => titolo(String(s || '').split('-the-')[0]);
function mercenariDi(m) {
  if (!m?.primaryMercenary?.slug && !m?.reinforcementMercenary?.slug) return null;
  const icona = (chi, cosa) => `/assets/img/mercenaries/${chi.split('-the-')[0]}/${cosa}.webp`, p = m.primaryMercenary?.slug, r = m.reinforcementMercenary?.slug;
  return { primo: p ? { nome: mercenario(p), abilita: (m.skillTree || []).map(x => x?.skill?.slug).filter(Boolean).map(s => ({ nome: titolo(s).replace(/^Raheirs /, 'Raheir\'s '), icona: icona(p, s) })) } : null,
    rinforzo: r ? { nome: mercenario(r), abilita: titolo(m.skill?.slug), icona: m.skill?.slug ? icona(r, m.skill.slug) : '', testo: '', quando: m.opportunity?.skill?.name || titolo(m.opportunity?.skill?.slug || ''), iconaQuando: '' } : null };
}

// Stessa forma di daD4Guides. null = non è la pagina di una build.
export function daMobalytics(testo, talismani = {}, { abilita = {}, glifi = {}, tabelloni = {} } = {}) {
  const d = documento(testo); if (!d) return null;
  const nomeClasse = d.tags?.data?.find(t => t.groupSlug === 'class')?.name || '', classe = slug(nomeClasse), contenuto = Array.isArray(d.content) ? d.content : [];
  const scelte = contenuto.flatMap(c => c.data?.childrenVariants || []), inizio = d.data.childrenIds?.length ? d.data.childrenIds : ['root'], noti = Object.values(talismani);
  const varianti = d.data.buildVariants.values.map((v, n) => {
    const priorita = new Map([v.equipmentPriorityList, v.talismansPriorityList].flatMap(l => (Array.isArray(l) ? l : []).map((x, i) => [x?.type, i + 1]))); // l'ordine in cui l'autore dice di prenderli
    const voci = (v.genericBuilder?.slots || []).filter(s => s?.gameEntity?.title), pezzi = [], scelta = scelte.find(x => String(x.id) === String(v.id));
    const molte = piuArmi(nomeClasse), eArma = s => /weapon/.test(s.gameSlotSlug) || molte && s.gameSlotSlug === 'offhand';
    const armi = voci.filter(s => eArma(s) && (molte || !POSTO[s.gameSlotSlug])), liberi = molte ? ['Arma 1', 'Arma 2', 'Arma 3', 'Arma 4'] : ['Arma', 'Mano secondaria'].filter(a => !voci.some(s => POSTO[s.gameSlotSlug] === a));
    for (const s of voci) {
      const slot = armi.includes(s) ? liberi[armi.indexOf(s)] : POSTO[s.gameSlotSlug], x = s.gameEntity, m = x.modifiers || {}, vivi = k => (m[k] || []).filter(Boolean); if (!slot) continue;
      const unico = x.type === 'uniqueItems', righe = vivi('gearStats').filter(g => g.id);
      pezzi.push({ slot, priorita: priorita.get(s.gameSlotSlug) || 0, nome: x.title, unico, mitico: unico && !!(m.isMythic || x.entity?.mythic), icona: '', disegno: disegno(x.iconUrl), statistiche: righe.map(g => statistica(g.id)), prioritarie: righe.filter(g => g.isGreater).map(g => statistica(g.id)),
        capolavoro: righe.filter(g => g.isMasterwork).map(g => statistica(g.id)), capolavoroTempra: vivi('temperingStats').filter(t => t.isMasterwork).map(t => tempra(t.id)), // la statistica da affinare: arancione su Mobalytics
        tempra: vivi('temperingStats').map(t => tempra(t.id)).join(' + '), horadric: vivi('horadricStats').map(h => bonusSet(h.id)).join(' + '),
        trasfigura: [...vivi('kulleanTransfiguredStats').map(t => titolo(t.id.replace(new RegExp(`-${classe}$`), ''))), ...vivi('transfiguredStats').map(t => statistica(t.id.replace(/^[a-z]+-(?=.)/, '')))].join(' + '), gemme: vivi('socketStats').map(g => titolo(g.slug)) });
    }
    pezzi.sort((a, b) => SLOT.indexOf(a.slot) - SLOT.indexOf(b.slot));
    const talismano = tipo => voci.filter(s => s.gameEntity.type === tipo).sort((a, b) => a.gameSlotSlug.localeCompare(b.gameSlotSlug)).map(s => ({ nome: s.gameEntity.title, priorita: priorita.get(s.gameSlotSlug) || 0, set: '', icona: '', ...noti.find(t => slug(t.nome) === slug(s.gameEntity.title)), disegno: disegno(s.gameEntity.iconUrl), mitico: s.gameEntity.entity?.rarity === 'Mythic', statistiche: (s.gameEntity.modifiers?.charmStats || []).filter(Boolean).map(g => statistica(g.id)) }));
    const tab = tavole(v.paragon, classe, { tabelloni, glifi }), charm = talismano('charms'), anime = (v.assignedSkills?.soulShards || []).filter(x => x?.shard?.slug).map(x => `- ${[x.shard.slug, ...(x.fragments || []).map(f => f?.slug).filter(Boolean)].map(titolo).join(' + ')}`);
    const visti = new Set(), proprie = guida(contenuto, scelta?.childrenIds, visti), comuni = guida(contenuto, inizio, visti), intro = testi(scelta?.description).join('\n').trim();
    return { nome: scelta?.title || `${n + 1}`, pezzi, paragon: tab.map(t => `${t.nome}: glifo ${t.glifo || '-'} ${t.livello || ''}`), abilita: abilitaDi(v, abilita), tabelloni: tab, charm, sigillo: talismano('seals')[0] || null,
      talismani: charm.map(c => c.statistiche.join(' + ')), mercenari: mercenariDi(v.mercenary), meccaniche: meccanicheDi(v.assignedSkills), pregi: [], difetti: [],
      note: [...(intro ? [`## ${scelta.title}\n${intro}`] : []), ...(anime.length ? [`## Soul Shard\n${anime.join('\n')}`] : []), ...proprie, ...comuni].join('\n\n').slice(0, 30000) };
  }).filter(v => v.pezzi.length);
  const via = d.slugifiedName && testo.match(/https:\/\/mobalytics\.gg\/diablo-4\/(?:builds|profile)\/[\w/-]+(?="[^>]*\/?>)/);
  return varianti.length ? { url: testo.match(/rel="canonical"[^>]*href="(https:\/\/mobalytics\.gg\/diablo-4\/[\w/-]+)"/)?.[1] || via?.[0] || '', titolo: d.data.name || 'Mobalytics', classe: nomeClasse, varianti } : null;
}
