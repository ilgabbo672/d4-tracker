// Gioco in italiano: traduce in inglese il testo letto, così tutto il resto dell'app lavora su una lingua sola.
// Nomi degli affissi presi dalle pagine italiane di D4Guides. Le scritte dei pannelli (Forziere, Equipaggia...) sono da verificare nel gioco.
import { AFFISSI } from './affissi.mjs';
// "Ranks to Occult Skills" = "Abilità Occulto: +#", "Ranks to Umbral Chains" = "Catene dell'Ombra: +#"
const pulita = it => it.replace(/:?\s*[+x]?#%?$/, ''), GRADI = new Map(AFFISSI.filter(([en]) => en.startsWith('Ranks to ')).map(([en, it]) => [en.slice(9), pulita(it)]));
const scuola = n => GRADI.get(n + ' Skills')?.replace(/^Abilità /, '') || n;
const piatto = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, '\'').toLowerCase().trim();
const italiano = righe => righe.some(r => /potere\s*oggetto|^\W*(robustezza|vita massima|resistenza (a|al|alla|ai|all')\b|statistiche e materiali|tormento [ivxl1]+\W*$)/i.test(r.t));
// 2.805 -> 2,805 e 8,0 -> 8.0
const numeri = t => t.replace(/\d[\d.,]*\d/g, n => n.replace(/[.,]/g, c => c === '.' ? ',' : '.'));

const RARITA = { ancestral: 'Ancestral', horadric: 'Horadric', comun: 'Common', magic: 'Magic', rar: 'Rare', leggendari: 'Legendary', mitic: 'Mythic', unic: 'Unique' };
const TIPO = { elmo: 'Helm', torso: 'Chest Armor', guanti: 'Gloves', gambe: 'Pants', pantaloni: 'Pants', stivali: 'Boots', amuleto: 'Amulet', anello: 'Ring', talismano: 'Charm', ciondolo: 'Charm', sigillo: 'Seal',
  focus: 'Focus', totem: 'Totem', scudo: 'Shield', tomo: 'Tome', spada: 'Sword', ascia: 'Axe', mazza: 'Mace', pugnale: 'Dagger', bacchetta: 'Wand', bastone: 'Staff', falce: 'Scythe', asta: 'Polearm', arco: 'Bow', balestra: 'Crossbow', falcione: 'Glaive', mazzafrusto: 'Flail' };
const VUOTE = new Set(['protezione', 'per', 'da', 'a', 'in', 'arma', 'due', 'una', 'mano', 'mani', 'set', 'di']);
// "Ancestrale Unica Protezione per torso", o le stesse parole in altro ordine. Se c'è anche una sola parola estranea è un titolo: null.
function classe(t) {
  const rar = [], tipo = [];
  for (const p of piatto(t).match(/[a-z]+/g) || []) {
    const r = Object.keys(RARITA).find(k => new RegExp(`^${k}(o|a|e|i|he)$`).test(p));
    if (r) rar.push(r); else if (TIPO[p]) tipo.push(TIPO[p]); else if (!VUOTE.has(p)) return null;
  }
  return rar.length || tipo.length ? [...Object.keys(RARITA).filter(k => rar.includes(k)).map(k => RARITA[k]), ...tipo].join(' ') : null;
}
const ELEMENTI = [['fisic', 'Physical'], ['fuoco', 'Fire'], ['fulmin', 'Lightning'], ['freddo', 'Cold'], ['veleno', 'Poison'], ['ombra', 'Shadow']];
const resistenza = n => /tutt/.test(n) ? 'Resistance to All Elements' : (ELEMENTI.find(([k]) => n.includes(k))?.[1] || '') + (ELEMENTI.some(([k]) => n.includes(k)) ? ' Resistance' : 'Resistance');
// Righe intere dei pannelli.
const PANNELLI = [[/^equipaggiat[oaie]$/, 'EQUIPPED'], [/^equipaggia$/, 'Equip'], [/^(rimuovi|togli)$/, 'Unequip'], [/^(deposita|riponi)$/, 'Store'], [/^(preleva|ritira|prendi)$/, 'Withdraw'], [/^(getta|lascia)$/, 'Drop'], [/^confronta$/, 'Compare'],
  [/^(segna|contrassegna) come .*/, 'Mark as Junk'], [/^richiede il livello.*/, 'Requires Level'], [/^valore di vendita.*/, 'Sell Value'], [/^(non vendibile|invendibile)$/, 'Unsellable'], [/^scorri .*gi?u.*/, 'Scroll Down'], [/^scorri .*su\b.*/, 'Scroll Up'],
  [/^personaggio$/, 'CHARACTER'], [/^equipaggiamento$/, 'Equipment'], [/^statistiche e materiali$/, 'Stats & Materials'], [/^(forziere|deposito|scrigno)$/, 'STASH'], [/^armatura e resistenze$/, 'Armor & Resistances'], [/^danni (dell')?arma$/, 'Weapon Damage'], [/^albero (delle )?abilita$/, 'Skill Tree']];
const GEMME = { Sapphire: 'Zaffiro', Ruby: 'Rubino', Topaz: 'Topazio', Skull: 'Teschio', Amethyst: 'Ametista', Emerald: 'Smeraldo', Diamond: 'Diamante' };
export const gemmeIt = t => t.replace(/\b(Flawless )?(Horadric |Grand |Royal )?(Sapphire|Ruby|Topaz|Skull|Amethyst|Emerald|Diamond)\b/g, (_, p, q, g) => {
  const f = g === 'Amethyst' ? 'a' : 'o';
  return [GEMME[g], { 'Horadric ': 'Horadric' + f, 'Grand ': 'Grandios' + f, 'Royal ': 'Regale' }[q], p && 'Perfett' + f].filter(Boolean).join(' ');
});
const STAT = [[/^robustezza/i, () => 'Toughness'], [/^vita massima/i, () => 'Maximum Life'], [/^armatura(?! e\b)/i, () => 'Armor'], [/^volont[aà]['’]?/i, () => 'Willpower'], [/^eccellenza/i, () => 'Paragon'], [/^tormento/i, () => 'Torment'],
  [/^resistenza (?:a|al|alla|ai|all['’]|fisica)\s*[\p{L} ]*/iu, m => resistenza(piatto(m)) + ' ']];

// Schermata intera, riga per riga: le posizioni restano le stesse.
export function traduciSchermata(f) {
  if (!f.righe || !italiano(f.righe)) return f;
  return { ...f, italiano: true, righe: f.righe.map(r => {
    const t = numeri(r.t), p = piatto(t).replace(/^\W+|\W+$/g, '');
    const potere = t.match(/potere\s*oggetto\W*(\d{3,4})?/i);
    if (potere) return { ...r, t: `${potere[1] || t.match(/\d{3,4}/)?.[0] || ''} Item Power` };
    const pannello = PANNELLI.find(([re]) => re.test(p));
    if (pannello) return { ...r, t: pannello[1] };
    const c = classe(t);
    if (c) return { ...r, t: c };
    // "Vita massima: +1,450" è un affisso e si traduce dopo, con la riga accanto; "Vita massima 13,985" è il pannello delle statistiche
    if (!/:\s*[+x]?\s*\d/i.test(t)) for (const [re, en] of STAT) if (re.test(t)) return { ...r, t: t.replace(re, en).trim() };
    return { ...r, t: t.replace(/robustezza/gi, 'Toughness') };
  }) };
}

// Il contrario, solo per mostrarli: i dati delle build arrivano in inglese.
const NOMI = [['Damage Per Overpower Stack', 'Danni per accumulo di Sopraffazione'], ['Maximum Wrath', 'Collera massima'], ["Attacks Reduce Evade's Cooldown by Second", 'Gli attacchi riducono il recupero di Elusione (secondi)'], ['to the set bonus count of', 'ai pezzi contati per il set'], ['(?<=\\d )ranks to ([\\w\' ]+?) Skills', 'gradi alle abilità $1'], ['([A-Z]\\w+) Skill Damage', 'Danni abilità $1'], ['Resistance to All Elements', 'Resistenza a tutti gli elementi'], ['Critical Strike Damage', 'Danni critici'], ['Critical Strike Chance', 'Probabilità di critico'], ['Vulnerable Damage', 'Danni ai nemici vulnerabili'], ['Damage Over Time', 'Danni periodici'], ['Overpower Damage', 'Danni da sopraffazione'], ['All Damage', 'Tutti i danni'],
  ['Cooldown Reduction', 'Riduzione tempo di recupero'], ['Impairment Reduction', 'Riduzione effetti debilitanti'], ['Damage Reduction', 'Riduzione danni'], ['Life Regeneration', 'Rigenerazione vitale'], ['Maximum Life', 'Vita massima'], ['Movement Speed', 'Velocità di movimento'], ['Attack Speed', 'Velocità d\'attacco'], ['Lucky Hit Chance', 'Probabilità di colpo fortunato'],
  ['Weapon Damage', 'Danni arma'], ['Primary Core Stat', 'Caratteristica principale'], ['Willpower', 'Volontà'], ['Intelligence', 'Intelligenza'], ['Dexterity', 'Destrezza'], ['Strength', 'Forza'], ['Physical Resistance', 'Resistenza fisica'], ['Fire Resistance', 'Resistenza al fuoco'], ['Lightning Resistance', 'Resistenza al fulmine'], ['Cold Resistance', 'Resistenza al freddo'], ['Poison Resistance', 'Resistenza al veleno'], ['Shadow Resistance', 'Resistenza all\'ombra'], ['Armor', 'Armatura'], ['Resistance', 'Resistenza'],
  ['Shadow Damage', 'Danni da ombra'], ['Fire Damage', 'Danni da fuoco'], ['Cold Damage', 'Danni da freddo'], ['Lightning Damage', 'Danni da fulmine'], ['Poison Damage', 'Danni da veleno'], ['Physical Damage', 'Danni fisici'],
  ['Resource Generation', 'Generazione di risorse'], ['Maximum Resource', 'Risorsa massima'], ...Object.entries({ Fury: 'furia', Spirit: 'spirito', Essence: 'essenza', Energy: 'energia', Mana: 'mana', Vigor: 'vigore', Faith: 'fede', Wrath: 'collera' }).flatMap(([en, it]) => [[en + ' Regeneration', 'Rigenerazione ' + it], ['Maximum ' + en, it[0].toUpperCase() + it.slice(1) + ' massim' + (/a$/.test(it) && it !== 'mana' ? 'a' : 'o')]]),
  ['Crowd Control Duration', 'Durata effetti debilitanti'], ['Item Quality', 'Qualità dell\'oggetto'], ['Damage per Overpower Stack', 'Danni per accumulo di Sopraffazione'], ["Attacks Reduce Evade's Cooldown", 'Gli attacchi riducono il recupero di Elusione'], ['Dominance Generation', 'Generazione di Dominanza'], ...[...GRADI].filter(([en]) => en.endsWith(' Skills')).map(([en, it]) => ['(?<=abilità )' + en.slice(0, -7), it.replace(/^Abilità /, '')]),
  ...AFFISSI.filter(([en]) => / /.test(en) && /^[A-Z][\w' ]+$/.test(en) && !en.startsWith('Ranks to ')).map(([en, it]) => [en, pulita(it)])];
// Solo per i nodi Paragon: parole troppo comuni per cambiarle anche nei nomi di oggetti e abilità.
const NODI = [['Damage to Elites', 'Danni agli élite'], ['Damage to Injured Enemies', 'Danni ai nemici feriti'], ['Damage to Healthy Enemies', 'Danni ai nemici in salute'], ['Damage to Crowd Controlled Enemies', 'Danni ai nemici sotto controllo'], ['Damage to Close Enemies', 'Danni ai nemici vicini'], ['Damage to Distant Enemies', 'Danni ai nemici lontani'], ['Damage while in (\\w+)', 'Danni in $1'], ['(\\w+) Damage Bonus', 'Bonus danni $1'], ['Healing Received', 'Cure ricevute'], ['Total Armatura', 'Armatura totale'], ['(\\w+) Damage$', 'Danni $1'], ['Damage$', 'Danni']];
export const nodoItaliano = t => nomiItaliani(t).split('\n').map(r => {
  if (/[a-z]\.$/.test(r) || /\. /.test(r)) return r; // le frasi intere le traduce l'AI
  const m = /^Another (.+) if requirements met:$/.exec(r), x = NODI.reduce((s, [en, it]) => s.replace(new RegExp(`\\b${en}`), it), m ? m[1] : r);
  return m ? `Altri ${x} con il requisito:` : x;
}).join('\n');
export const nomiItaliani = t => NOMI.reduce((s, [en, it]) => s.replace(new RegExp(`\\b${en}\\b`, 'g'), it), t.replace(/\b(?:Skill )?Ranks to ([\w' ]+?) Skills\b/g, (_, n) => 'Gradi abilità ' + scuola(n)).replace(/(\+ ?\d+) to ([\w' ]+?) Skills\b/g, (_, g, n) => `${g} alle abilità ${scuola(n)}`).replace(/\b(?:Skill )?Ranks to ([A-Z][\w']*(?: (?:of |the )*[A-Z][\w']*)*)/g, (_, n) => 'Gradi a ' + (GRADI.get(n) || n)).replace(/x% ([\w ]+?) Multiplier/g, 'x% $1'));

// Le statistiche di un oggetto, pulite dalle parole lette per sbaglio accanto: "+1,813 Maximum Life Willpower ro" -> "+1.813 Vita massima".
// shortcut: solo le statistiche di questi due elenchi; una che manca resta fuori, va aggiunta qui.
const ALTRE = [['Life on Ki\\w+', 'Vita per uccisione'], ['Life On Hit', 'Vita per colpo'], ['Potion Capacity', 'Capacità pozioni'], ['Healing Received', 'Cure ricevute'], ['Resource Cost Reduction', 'Riduzione costo in risorse'], ['Maximum Evade Charges', 'Cariche massime di Elusione'], ['Thorns', 'Spine'], ['Barrier Generation', 'Generazione della barriera'], ['Fortify Generation', 'Generazione Fortificazione'], ['Dodge Chance', 'Probabilità di schivata'], ['Block Chance', 'Probabilità di parata'], ['Bonus Kill Experience', 'Esperienza bonus per uccisione'], ["Attacks Reduce Evade's Cooldown by ([\\d.]+) Seconds", 'Gli attacchi riducono di $1 s il recupero di Elusione']];
export function statistica(t, abilita = {}) {
  const [, n, resto] = /^([+x]?\s?\d[\d.,]*%?)?\s*(.*)$/.exec(t), g = /^to (.+?)( Skills)?$/.exec(resto), v = n ? numeri(n) + ' ' : '';
  if (g) return g[2] ? `${v}alle abilità ${scuola(g[1])}` : `${v}a ${abilita[g[1]] || GRADI.get(g[1]) || g[1]}`;
  const x = [...ALTRE, ...NOMI.filter(([en]) => /^[A-Z]/.test(en) && !en.includes(' by Second'))].map(([en, it]) => [new RegExp(`^${en}(?![a-z])`, 'i').exec(resto), it]).filter(([m]) => m).sort((a, b) => b[0][0].length - a[0][0].length)[0];
  return x && v + x[1].replace('$1', numeri(x[0][1] || '')).replace(/ \(secondi\)$/, '') || '';
}
const CATEGORIE = { occulto: 'Occult', demonologia: 'Demonology', abisso: 'Abyss', infusione: 'Imbuement' };
function affisso(nome) {
  const n = piatto(nome);
  if (n.startsWith('resistenz')) return resistenza(n);
  return [[/^vita massima/, 'Maximum Life'], [/^armatura/, 'Armor'], [/^volonta/, 'Willpower'], [/^forza$/, 'Strength'], [/^intelligenza/, 'Intelligence'], [/^destrezza/, 'Dexterity'],
    [/probabilita di critico|probabilita critic/, 'Critical Strike Chance'], [/critic/, 'Critical Strike Damage'], [/vulnerabil/, 'Vulnerable Damage'], [/sopraffazione/, 'Overpower Damage'], [/nel tempo|periodic/, 'Damage Over Time'], [/tutti i danni/, 'All Damage'],
    [/velocita d(i |')attacco/, 'Attack Speed'], [/velocita di movimento/, 'Movement Speed'], [/riduzione (degli )?effetti debilitanti/, 'Impairment Reduction'], [/rigenerazione (della )?vita/, 'Life Regeneration'], [/^riduzione (dei )?danni$/, 'Damage Reduction'],
    [/probabilita di colpo fortunato/, 'Lucky Hit Chance']].find(([re]) => re.test(n))?.[1];
}
// Righe di un riquadro oggetto: "Vita massima: +1,450 [1,226 - 1,450]" -> "+1,450 Maximum Life [1,226 - 1,450]".
// gradi: { "catene dell'ombra": "Umbral Chains" }, dalle pagine degli unici.
const RIGHE = AFFISSI.filter(([en]) => !/^Ranks to (Doom|Condemn)$/.test(en)).map(([en, it]) => [new RegExp('^' + piatto(it).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\+#/, '#').replace(/:? *([+x]?)#/, (_, x) => `\\s*:?\\s*([+x]?)\\s*([\\d.,]+)\\s*`).replace(/ /g, '\\s+')), en.replace(/^x?% /, ''), /#%/.test(it), /x#/.test(it)]);
function ufficiale(t) {
  for (const [re, en, pct, per] of RIGHE) { const m = re.exec(piatto(t)); if (!m) continue;
    const v = m[2] + (pct ? '%' : ''), nome = en.replace(/^Ranks to /, 'to ').replace(/^Maximum Evade Charge$/, 'Maximum Evade Charges').replace('Multiplier', '').trim();
    return ((/by Second$/.test(en) ? en.replace('Second', m[2] + ' Seconds') : `${per ? 'x' : m[1] || (pct && !/\+#/.test(AFFISSI.find(a => a[0].endsWith(en))[1]) ? '' : '+')}${v} ${nome}`) + ' ' + t.slice(m[0].length).trim()).trim(); }
}
export function traduciRighe(righe, gradi = {}) {
  const out = [];
  for (let i = 0; i < righe.length; i++) {
    let t = righe[i];
    if (/^[\p{L}' ’]+$/u.test(t) && /^[\p{Ll}]?[\p{L}' ’]*:\s*[+x]?\s*\d/iu.test(righe[i + 1] || '') && affisso(t + ' ' + righe[i + 1].split(':')[0])) t += ' ' + righe[++i]; // nome spezzato su due righe
    const noto = ufficiale(t) || (/^[\p{L}' ’:]+$/u.test(t) && righe[i + 1] && ufficiale(t + ' ' + righe[i + 1])); if (noto) { if (!ufficiale(t)) i++; out.push(noto); continue; }
    const rec = t.match(/^tempo di recupero ridotto de[l'’]+\s*([\d.]+)\s*%(.*)/i), fisso = t.match(/^([\d,]+) (tutte le resistenze|armatura)(.*)/i);
    const m = t.match(/^([\p{L}][^:\d]{2,60}?)\s*:\s*([+x]?)\s*([\d.,]+)\s*(%?)(.*)$/iu);
    if (rec) t = `${rec[1]}% Cooldown Reduction${rec[2]}`;
    else if (fisso) t = `${fisso[1]} ${/^arm/i.test(fisso[2]) ? 'Armor' : 'Resistance to All Elements'}${fisso[3]}`;
    else if (m) {
      const [, nome, segno, v, pct, resto] = m, n = piatto(nome), cat = n.match(/^abilita (?:di |da )?(\w+)$/)?.[1], en = affisso(nome);
      if (en) t = `${/x/i.test(segno) || /moltiplicat/.test(n) ? 'x' : '+'}${v}${pct} ${en}${resto}`;
      else if (!pct && +v > 0 && +v < 20) t = `+${v} to ${cat ? (CATEGORIE[cat] || cat[0].toUpperCase() + cat.slice(1)) + ' Skills' : gradi[n] || nome}${resto}`;
    }
    out.push(t);
  }
  return out;
}
// Dalle due pagine D4Guides dello stesso unico: nome italiano e nomi delle abilità con i gradi.
export function leggiNomi(en, it) {
  const testo = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(x27|0?39);/gi, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const nome = testo(it.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '').trim(), gradi = {};
  const a = testo(en).match(/900 Item Power .{0,120}?\+ ?\d+ to ([A-Z][\w'’ ]+?) \[/)?.[1], b = testo(it).match(/Potere oggetto: 900 .{0,120}?([\p{Lu}][\p{L}'’ ]+?) ?: \+ ?\d+ \[/u)?.[1];
  if (a && b && !/ Skills$/.test(a)) gradi[piatto(b.replace(/^(Armatura|Tutte le resistenze)\s+/, ''))] = a;
  return { it: nome, gradi };
}
