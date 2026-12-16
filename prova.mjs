import assert from 'node:assert/strict';
import * as L from './logica.mjs';
import * as G from './giudizio.mjs';
import * as E from './eventi.mjs';
import * as I from './italiano.mjs';
import * as C from './corse.mjs';
import * as P from './paragon.mjs';
import * as O from './officina.mjs';
import * as R from './resistenze.mjs';
import * as M from './mappa.mjs';
import * as W from './wiki.mjs';

const r = (x, y, t) => ({ x, y, w: 300, h: 22, t });
const tip = (x, y, nome, tipo, pot, ...a) => [r(x, y, nome), r(x, y + 35, tipo), r(x, y + 70, `${pot} ltem Power`),
  ...a.map((t, i) => r(x + 20, y + 140 + i * 35, t)), r(x, y + 160 + a.length * 35, 'Requires Level 70')];
const f = righe => ({ larghezza: 2560, altezza: 1440, righe });

// due riquadri affiancati (confronto), più etichette a terra da ignorare
const due = L.leggiPezzi(f([...tip(300, 100, 'Rictus of Terror', 'Unique Helm', 850, '+700 Maximum Life', 'Equipped'),
  ...tip(1000, 100, 'Bane-Link Trousers', 'Legendary Pants', 900, '+80 WiIlpower', '+1,400 Armor'), r(1700, 800, 'Magic Charm'), r(1700, 840, 'Ring')]));
assert.deepEqual(due.map(p => [p.nome, p.tipo, p.potere, p.addosso]), [['Rictus of Terror', 'Elmo', 850, true], ['Bane-Link Trousers', 'Pantaloni', 900, false]]);
assert.ok(L.simili(due[0], due[0]) && !L.simili(due[0], due[1]));

// il gioco scrive lo zero barrato
const st = L.leggiStat(f([r(1200, 300, 'Armor & Resistances'), r(1200, 400, 'Toughness'), r(1550, 402, '1Ø4,824'), r(1200, 450, 'Armor'), r(1550, 450, '13,704'), r(1200, 500, 'Shadow Resistance 681')]));
assert.deepEqual(st, { robustezza: 104824, armatura: 13704, ombra: 681 });
assert.equal(L.leggiTormento(f([r(1, 1, 'Torment IX')])), 9);

const m = (mx, my, ...t) => L.doveMouse({ ...f(t.map(x => r(1, 1, x))), mx, my });
assert.equal(m(2000, 400, 'CHARACTER'), 'addosso');
assert.equal(m(2000, 1100, 'Equipment'), 'inventario');
assert.equal(m(400, 600, 'STASH', 'Equipment'), 'cassa');
assert.equal(m(400, 600, 'Equipment'), null); // mercante
assert.equal(m(2000, 400), null); // oggetto a terra

const pezzi = [{ ...due[0], dove: 'addosso' }, { ...due[1], dove: 'cassa' }];
const c = L.confronta({ pezzi: [
  { slot: 'Elmo', nome: 'Rictus of Terror', unico: true, statistiche: ['Primary Core Stat', 'Maximum Life', 'Cooldown Reduction'] },
  { slot: 'Pantaloni', nome: 'Bane-Link Aspect', statistiche: ['Willpower', 'Armor'] },
  { slot: 'Arma', nome: 'Scourge of Duriel', unico: true, statistiche: [] }] }, pezzi);
assert.deepEqual(c.map(x => x.stato), ['ok', 'da mettere', 'da leggere']);
assert.deepEqual(c.map(x => x.mancanti), [['Cooldown Reduction'], [], []]);
assert.equal(L.consigli(c, st)[0].t, 'Prova Bane-Link Aspect');
// lettura vera dal gioco, 13 dicembre 2026: riquadro lungo con "Scroll Down" e titolo letto male
const vera = f([[417, 118, 'STAS'], [1331, 130, 'BERU OF THE'], [1673, 130, '(4'], [1331, 173, 'NATTIELESS'], [1331, 222, 'Set Charm'], [1331, 258, '850 Item Power'], [1239, 269, 'Bom'],
  [1239, 317, 'Tyraj'], [1363, 324, '+696 Gold Drop Rate - 910/0'], [1363, 362, 'Lucky Hit: Up to a 40% Chance to'], [1363, 395, 'Deal +900 Fire Damage [550 - 1,000]'],
  [1330, 433, 'Rite of the Nameless'], [1497, 1073, 'Scroll Down'], [1351, 1143, 'Store'], [1364, 1300, 'Mark as Junk']].map(a => r(...a)));
const ch = L.leggiPezzi(vera);
assert.equal(ch.length, 1);
assert.deepEqual([ch[0].nome, ch[0].tipo, ch[0].potere], ['BERU OF THE NATTIELESS', 'Talismano', 850]);
assert.ok(L.somiglia(ch[0].nome, 'Berú of the Nameless') && !L.somiglia(ch[0].nome, 'Scourge of Duriel') && !L.somiglia('Overwhelming Ring', 'Calamity'));
assert.equal(L.doveMouse({ ...vera, mx: 1844, my: 1109 }), 'inventario');
assert.deepEqual(L.leggiStat(f([r(1742, 448, 'Weapon Damage'), r(1744, 476, '3,668'), r(1742, 553, 'Toughness'), r(1744, 582, '184,852'), r(1686, 785, 'Willpower'), r(1851, 786, '1,855')])), { robustezza: 184852, volonta: 1855 });
// torso Horadric vero: la classe va su due righe e l'aspetto non è nel nome
const [torso] = L.leggiPezzi(f(['EXCEPTIONAL ARrnoR', 'Ancestral Horadric', 'Legendary Chest Armor', '900 Item Power', '2,805 Armor', '+111 Willpower +[100- 121]', '+1,420 Maximum Life [1,226- 1,450]', '+500 Resistance to All Elements'].map((t, i) => r(1331, 100 + i * 40, t))));
assert.deepEqual([torso.nome, torso.tipo, torso.potere], ['EXCEPTIONAL ARrnoR', 'Torso', 900]);
const [ct] = L.confronta({ pezzi: [{ slot: 'Torso', nome: 'Aspect of Rallying Reversal', unico: false, statistiche: ['Maximum Life', 'Willpower', 'Resistance to All Elements', 'Cooldown Reduction'] }] }, [{ ...torso, dove: 'addosso' }]);
assert.deepEqual([ct.stato, ct.mancanti], ['aspetto', ['Cooldown Reduction']]);
assert.ok(L.affissoPresente({ righe: ['+1,214MaximumLife [1,016- 1,225]'] }, 'Maximum Life'));
assert.ok(!L.affissoPresente({ righe: ['+96 Willpower'] }, 'Maximum Life'));
assert.deepEqual(G.unisciTesti({ '': 'A', 1: ['Werewolf Choice modifier', 'W'], 2: ['Stun', 'S'] }, { '': 'B', 1: ['x', 'L'] }, [{ nome: 'Werewolf' }, { nome: 'Stun' }]), { '': ['A', 'B'], Werewolf: ['W', 'L'], Stun: ['S', undefined] });
assert.equal(L.statisticaD4('+[6.0 - 8.0]% Lucky Hit Chance'), '% Lucky Hit Chance');
assert.equal(L.statisticaD4('100%[x] Critical Strike Damage Multiplier'), 'x% Critical Strike Damage Multiplier');
assert.equal(L.statisticaD4('[150 - 180] All Stats'), 'All Stats');
assert.equal(L.statisticaD4('x% All Damage Multiplier'), 'x% All Damage Multiplier');
// Barbaro, Ladro e Paladino: ogni arma e lo scudo hanno il loro posto, e le armi addosso si riconoscono tutte
const armi = (classe, n) => L.daD4Guides({ title: 'x', class_name: classe, gear_setup: Object.fromEntries(n.map(k => [k, { itemType: 'item', itemName: 'Lama ' + 'abcdefghijklmno'[k].repeat(4), stats: [] }])) }).varianti[0];
assert.deepEqual(armi('Barbarian', [9, 10, 11, 12]).pezzi.map(p => p.slot), ['Arma 1', 'Arma 2', 'Arma 3', 'Arma 4']);
assert.deepEqual(armi('Rogue', [9, 10, 14]).pezzi.map(p => p.slot), ['Arma 1', 'Arma 2', 'Arma 3']);
assert.deepEqual(armi('Paladin', [9, 13]).pezzi.map(p => p.slot), ['Arma', 'Mano secondaria']);
const ladro = armi('Rogue', [9, 10, 14]);
assert.ok(L.confronta(ladro, ladro.pezzi.map((p, i) => ({ id: String(i), nome: p.nome, tipo: 'Arma', dove: 'addosso', potere: 900, righe: [p.nome, '900 Item Power'] }))).every(c => c.stato === 'ok'));
// Le gemme e il testo del potere non sono statistiche del pezzo
const conGemma = ['DURIEL *', '900 Item Power', '+2,198 Maximum Life [1,831 - 2,200]', '+90 Willpower', 'Umbral Chains deals 76% [60 -', '80]% increased damage.', 'x22% Shadow Damage Multiplier', '+60 Willpower'];
assert.ok(!L.affissoPresente({ righe: conGemma }, 'x% Shadow Damage Multiplier'));
assert.equal(G.valori(conGemma).Willpower.v, 90);
assert.deepEqual(L.conPrincipale(['+180 +[150- 180]', '+3 to Occult Skills'], 'Warlock'), ['+180 Willpower +[150- 180]', '+3 to Occult Skills']);
// errori OCR visti davvero nel gioco
for (const [a, b] of [['x27% Vulnerable Damage [16 - 281%', 'x27% Vulnerable Damage [16 - 28]%'], ['[12.0-15.010/0', '[12.0-15.0]%'], ['8.010/0', '8.0]%'], ['+2096 Movement Speed [15 - 251%', '+20% Movement Speed [15 - 25]%'],
  ['+1396 [11 - 151% Dominance', '+13% [11 - 15]% Dominance'], ['XI 7% Vulnerable', 'x17% Vulnerable'], ['+2, 750 Maximum Life', '+2,750 Maximum Life'], ['+1,173MaximumLife [1,016- 1,225]', '+1,173 Maximum Life [1,016- 1,225]'],
  ['0 +1,420 Maximum Life [1,226- 1,450]', '+1,420 Maximum Life [1,226- 1,450]'], ['-25.9%', '-25.9%'], ['-21% Toughness)', '-21% Toughness)'], ['+196 Willpower', '+196 Willpower']]) assert.equal(L.pulisci(a), b);
const anello = (id, visto) => ({ id, tipo: 'Anello', dove: 'addosso', visto });
const tre = [anello('a', 1), anello('b', 3), anello('c', 2)]; L.aggiornaAddosso(tre);
assert.deepEqual(tre.map(p => p.dove), ['inventario', 'addosso', 'addosso']);
assert.equal(L.nomePulito({ nome: 'THE HEmAT STONE *', tipo: 'Amuleto' }, ['The Hemat Stone', 'Scourge of Duriel']), 'The Hemat Stone');
assert.equal(L.traduci('Anello 2', 'en'), 'Ring 2');
assert.ok(L.simili(torso, { ...torso, righe: torso.righe.slice(0, 6) }));
assert.ok(!L.simili({ tipo: 'Guanti', potere: 900, righe: ['Hand of Apotheosis', '+154 Willpower', '+2,750 Maximum Life', 'x33% Damage'] }, { tipo: 'Guanti', potere: 900, righe: ['Hand of Apotheosis', '+153 Willpower', 'x17% Vulnerable Damage', 'x37% Critical Damage'] }));
const unico = { slot: 'Arma', nome: 'Scourge of Duriel', unico: true, statistiche: [] };
assert.equal(L.confronta({ pezzi: [unico] }, [], [{ nome: 'Scourge of Duriel', dove: 'addosso' }])[0].stato, 'visto');
assert.equal(L.confronta({ pezzi: [unico] }, [], [])[0].stato, 'da leggere');
// giudizio sui pezzi: righe vere lette dal gioco
const tuo = { tipo: 'Torso', dove: 'addosso', nome: 'ARMOR', righe: ['ARMOR', '900 Item Power', '2,805 Armor', '+111 Willpower +[100- 121]', '+1,420 Maximum Life [1,226- 1,450]', '+500 Resistance to All Elements', '+2,510 Resistance [2,275 -', '2,800]'] };
assert.deepEqual(G.valori(tuo.righe), { Armor: { v: 2805, u: '' }, Willpower: { v: 111, u: '' }, 'Maximum Life': { v: 1420, u: '' }, 'Resistance to All Elements': { v: 500, u: '' }, Resistance: { v: 2510, u: '' } });
assert.deepEqual(G.valori(['x37% Critical Strike Damage', 'Multiplier [26 - 50]%', '+3 to Occult Skills', '6.5% Cooldown Reduction [5.0 -', '8.0]%']), { 'x Critical Strike Damage': { v: 37, u: 'x' }, 'to Occult Skills': { v: 3, u: '' }, 'Cooldown Reduction': { v: 6.5, u: '%' } });
const vuole = { nome: 'Endgame', pezzi: [{ slot: 'Torso', nome: 'Aspect of X', unico: false, statistiche: ['Maximum Life', 'Willpower', 'Armor', 'Resistance to All Elements'], prioritarie: ['Maximum Life'] }, { slot: 'Elmo', nome: 'Rictus of Terror', unico: true, statistiche: ['Maximum Life'] }] };
const nuovo = { tipo: 'Torso', nome: 'CUIRASS', righe: ['CUIRASS', '900 Item Power', '2,805 Armor (', '-25.9%', 'Toughness)', '+117 Willpower +[100- 121]', '+230 Life Regeneration', '+2,361 Armor [1,963 - 2,500]'] };
const voto = (p, q = [tuo]) => G.giudica(p, q, [vuole], vuole, 'en')?.voto;
// rari e leggendari con poche statistiche utili: sempre scarto, anche senza sapere cosa indossi o se toglie un pezzo di set
const raro = { tipo: 'Torso', nome: 'WEAPON HATE', righe: ['WEAPON HATE', 'Rare Chest Armor', '850 Item Power', '2,231 Armor (', 'Toughness)', '+14.6% Healing Received [11.0 -', '15.0]%', '+2,268 Poison Resistance [1,800 -', '2,274]'] };
assert.deepEqual([voto(raro), voto(raro, []), voto(raro, [{ ...tuo, righe: [...tuo.righe, '+1 Set count to Chains of Horazon.'] }])], ['scarta', 'scarta', 'scarta']);
const buono = { tipo: 'Torso', nome: 'PLATE', righe: ['PLATE', 'Legendary Chest Armor', '900 Item Power', '2,805 Armor', '+121 Willpower', '+2,900 Maximum Life', '+900 Resistance to All Elements'] };
assert.deepEqual([voto(buono), voto(buono, [{ ...tuo, righe: [...tuo.righe, '+1 Set count to Chains of Horazon.'] }])], ['prova', 'guarda']);
// lo stesso Mitico letto due volte, una con il titolo storto: resta Mitico e resta lo stesso pezzo
const spada = t => ({ tipo: 'Arma', potere: 900, nome: 'DOOMBRINGER', righe: ['DOOMBRINGER', t, 'Sword', '900 Item Power', '+157 Weapon Damage [94 - 157]', '+632 Life On Hit [526 - 632]', '15.0% Maximum Life'] });
assert.ok(L.eMitico(spada('Ancestral\'Mythic Unique')) && L.simili(spada('Ancestral\'Mythic Unique'), spada('Ancestral Mythic Unique')) && L.riletto(spada('Ance Unique'), spada('Ancestral Mythic Unique')));
assert.equal(L.riletto(due[0], due[1]), false);
assert.equal(G.robustezzaGioco(nuovo), -25.9);
assert.equal(voto(nuovo), 'scarta');
assert.equal(voto({ ...tuo, dove: null }), undefined); // è quello che indossi
assert.equal(voto({ tipo: 'Torso', nome: 'PLATE', righe: ['PLATE', '900 Item Power', '2,805 Armor', '+121 Willpower', '+2,900 Maximum Life', '+900 Resistance to All Elements'] }), 'prova');
assert.equal(voto({ tipo: 'Elmo', nome: 'RICTUS OF TERROR *', righe: ['RICTUS OF TERROR', '900 Item Power', '+700 Maximum Life'] }), 'tieni');
assert.equal(voto(nuovo, []), 'guarda'); // non so cosa indossi
assert.deepEqual(G.leggiFonte('<p>Rictus of Terror drops from: <a>Duriel</a>, <a>Andariel</a>. Altro.</p>'), ['Duriel', 'Andariel']);
assert.deepEqual(G.leggiFonte('No known boss drops — this item is a world drop.'), []);
assert.equal(G.slug('Hellhound\'s Sabatons'), 'hellhounds-sabatons');
assert.deepEqual(G.daCercare([vuole], vuole, [tuo], [], { 'Rictus of Terror': { boss: ['Duriel'] } }).map(g => [g.boss, g.pezzi[0].stato]), [['Duriel', 'forse']]);
const ses = []; G.aggiornaSessione(ses, 0, { vita: undefined }); G.aggiornaSessione(ses, 60e3, { vita: 10 }, 2); G.aggiornaSessione(ses, 120e3, { vita: 15 }); G.aggiornaSessione(ses, 3600e3, { vita: 15 });
assert.deepEqual([ses.length, ses[0].prima.vita, ses[0].dopo.vita, ses[0].nuovi], [2, 10, 15, 2]);
// orari: lista pubblicata da D4Guides il 13 dicembre 2026
const boss = E.prossimiBoss(Date.UTC(2026, 11, 13, 11, 0));
assert.deepEqual(boss.map(b => b.boss.map(n => n[1].split(/[ ,]/)[0]).join('+')), ['Wandering', 'Wandering+Avarice', 'Avarice', 'Avarice', 'Ashava', 'Ashava+Avarice', 'Azmodan', 'Azmodan']);
assert.equal(boss[7].t, Date.UTC(2026, 11, 14, 12, 0));
assert.deepEqual(E.leggiAncora('The next world boss is Azmodan. The fight starts on Dec 13, 2026 at 08:00 UTC and is announced 30 minutes earlier. After that comes Wandering Death at 11:30 UTC.'), { t: Date.UTC(2026, 11, 13, 8, 0), i: 6 });
assert.deepEqual(E.prossimeMaree(Date.UTC(2026, 0, 1, 10, 40)), { base: Date.UTC(2026, 0, 1, 11), espansioni: Date.UTC(2026, 0, 1, 11, 30) });
// gioco in italiano: testo delle pagine italiane di D4Guides
const ita = I.traduciSchermata(f(tip(300, 100, 'Scisma di Ae\'grom', 'Ancestrale Unica Protezione per torso', 'x').flatMap((x, i) => i === 2 ? [{ ...x, t: 'Potere oggetto: 900' }, r(320, 240, '2.805 Armatura (+3,5% Robustezza)'), r(320, 275, 'Vita massima: +1.450 [1.226 - 1.450]'), r(320, 310, 'Moltiplicatore danni ai nemici'), r(320, 345, 'vulnerabili: x27% [16 - 28]%'), r(320, 380, 'Catene dell\'Ombra: +3 [2 - 3]'), r(320, 415, 'Tempo di recupero ridotto del 8,0% [5,0 - 8,0]%')] : i === 3 ? [] : [x])));
const [pi] = L.leggiPezzi(ita); pi.righe = I.traduciRighe(pi.righe, { 'catene dell\'ombra': 'Umbral Chains' });
assert.deepEqual([pi.nome, pi.tipo, pi.potere, G.robustezzaGioco(pi)], ['Scisma di Ae\'grom', 'Torso', 900, 3.5]);
assert.deepEqual(G.valori(pi.righe), { Armor: { v: 2805, u: '' }, 'Maximum Life': { v: 1450, u: '' }, 'x Vulnerable Damage': { v: 27, u: 'x' }, 'to Umbral Chains': { v: 3, u: '' }, 'Cooldown Reduction': { v: 8, u: '%' } });
assert.deepEqual(L.leggiStat(I.traduciSchermata(f([r(1200, 300, 'Armatura e resistenze'), r(1200, 400, 'Robustezza'), r(1550, 402, '104.824'), r(1200, 500, 'Resistenza a Ombra 681'), r(1200, 550, 'Resistenza a Fuoco'), r(1550, 550, '1.301')]))), { robustezza: 104824, fuoco: 1301, ombra: 681 });
assert.equal(I.nodoItaliano('+3.0% Healing Received\nAnother +15.0% Damage to Elites if requirements met:\n+10% Damage\n+5 Willpower'), '+3.0% Cure ricevute\nAltri +15.0% Danni agli élite con il requisito:\n+10% Danni\n+5 Volontà');
assert.equal(I.nomiItaliani('+2 – 3 ranks to Occult Skills, +7.0%[x] Occult Skill Damage, Capture Damage'), '+2 – 3 gradi alle abilità Occulto, +7.0%[x] Danni abilità Occulto, Capture Damage');
assert.equal(I.nomiItaliani('Maximum Fury, Fury Regeneration, Maximum Mana, Life Regeneration'), 'Furia massima, Rigenerazione furia, Mana massimo, Rigenerazione vitale');
assert.equal(I.nomiItaliani('x% All Damage Multiplier, Skill Ranks to Occult Skills, Resistance to All Elements'), 'x% Tutti i danni, Gradi abilità Occulto, Resistenza a tutti gli elementi');
// le righe di un gioco in italiano tornano ai nomi inglesi, e i dettagli di un oggetto in inglese si mostrano in italiano
assert.deepEqual(I.traduciRighe(['Moltiplicatore danni: Ombra x9% [5 - 10]%', 'Abilità Fuoco Infernale: +3', 'Abilità Occulto: +3 [2 - 3]', 'Danni periodici: +12%', 'Durata effetti debilitanti:', '+14.2%', 'Velocità di movimento: +20%', 'Vita per colpo: +288', 'Danni ai nemici vulnerabili: +20%']),
  ['x9% Shadow Damage [5 - 10]%', '+3 to Hellfire Skills', '+3 to Occult Skills [2 - 3]', '+12% Damage Over Time', '+14.2% Crowd Control Duration', '+20% Movement Speed', '+288 Life On Hit', '+20% Vulnerable Damage']);
assert.deepEqual(['+1,813 Maximum Life Willpower ro', '+3 to Hellfire Skills', '+4 to Umbral Chains', "Attacks Reduce Evade's Cooldown by 1.5 Seconds", '7.0% increased damage'].map(t => I.statistica(t)), ['+1.813 Vita massima', '+3 alle abilità Fuoco Infernale', '+4 a Catene dell\'Ombra', 'Gli attacchi riducono di 1,5 s il recupero di Elusione', '']);
assert.deepEqual([M.trovaPunto('Il Macellaio', [{ k: 'boss', nome: 'G', nomi: ['G'], boss: 'The Butcher' }])?.boss, M.citati('Vai dalla Bestia nel Ghiaccio', [{ id: 1, k: 'boss', nome: 'G', nomi: ['G'], boss: 'Beast in the Ice' }])], ['The Butcher', [{ nome: 'Beast in the Ice', id: 1 }]]);
assert.deepEqual(I.leggiNomi('<p>900 Item Power 1.20 Attacks + 3 to Umbral Chains [2 - 3]</p>', '<h1>Flagello di Duriel</h1><p>Potere oggetto: 900 (Molto veloce) Catene dell&#x27;Ombra : + 3 [2 - 3]</p>'), { it: 'Flagello di Duriel', gradi: { 'catene dell\'ombra': 'Umbral Chains' } });
assert.equal(L.nomePulito({ nome: 'ARITIOR Scroll Up', tipo: 'Torso' }, []), 'Armor');
// scheda "come dovrebbe essere": i pantaloni veri, con l'aspetto che la build mette sul torso
const pant = { tipo: 'Pantaloni', nome: 'RALLYING REVERSAL', righe: ['RALLYING', 'REVERSAL', 'Legendary Pants', '900 Item Power', '2,004 Armor', '+109 Willpower +[100 - 121]', '+1,305 Maximum Life [1,226- 1,450]', '+2,017 Armor [1,963 - 2,500]', 'Nagu Ohm'] };
const bv = { pezzi: [{ slot: 'Torso', nome: 'Aspect of Rallying Reversal', unico: false, statistiche: [] }, { slot: 'Pantaloni', nome: 'Bane-Link Aspect', unico: false, statistiche: ['Maximum Life', 'Resistance to All Elements'], prioritarie: ['Maximum Life'], tempra: 'Maximum Life', gemme: ['Nagu', 'Ohm'] }] };
const sch = G.scheda(pant, L.confronta(bv, [{ ...pant, dove: 'addosso' }]), 'en');
assert.deepEqual([sch.nome, sch.giusto, sch.altrove.slot], ['Bane-Link Aspect', null, 'Torso']);
assert.deepEqual(sch.righe, [{ sup: false, s: true, t: 'Maximum Life', ga: true, v: '1,305' }, { s: false, t: 'Resistance to All Elements', ga: false, v: '' }, { s: null, t: 'Temper: Maximum Life' }, { s: true, t: 'Gems and runes: Nagu + Ohm' }]);
// letture vere, 13 dicembre 2026: anello con una riga del titolo persa, aspetti scambiati tra torso e pantaloni, talismani dello stesso set
const an = L.leggiPezzi(f([[2129, 10, 'Ring'], [2081, 61, 'EQUIPPED'], [1934, 137, 'OVERWHELITIING'], [1934, 175, 'BLOOD-STAUNCH'], [1933, 257, 'Horadric Legendary Ring'], [1933, 296, '850 Item Power'], [1935, 364, '118 All Resist'], [1966, 405, '+88 Willpower +[83 - 991'], [1966, 483, 'x19% Critical Strike Damage'], [1966, 553, '13.1% Resource Generation [11.0 -'], [1966, 623, '+4.5% Damage Per Overpower Stack'], [1966, 695, '+1 Set count to Chains of Horazon.'],
  [1966, 732, 'Imprinted: Occult Skills deal 5.00%'], [1967, 766, '[x] [5.00 - 7.001% increased damage'], [1966, 798, 'against Elite enemies per stack of'], [1966, 832, 'Overpower you have. This bonus is'], [1966, 864, 'doubled if the enemy is Hexed.']].map(a => r(...a))))[0];
assert.deepEqual([an.tipo, an.addosso, an.righe.includes('+88 Willpower +[83 - 99]')], ['Anello', true, true]);
const effetti = { 'Overwhelming Aspect': ['Occult Skills deal [5.00 - 7.00]%[x] increased damage against Elite enemies per stack of Overpower you have. This bonus is doubled if the enemy is Hexed.'], 'Bane-Link Aspect': ['Hexed enemies are Slowed by [50 - 70]% for 3 seconds when you make them Vulnerable or become Vulnerable for 3 seconds when you attempt to Slow them.'] };
assert.equal(L.aspettoDi({ ...an, nome: 'BLOOD STAUNCH' }, effetti), 'Overwhelming Aspect');
assert.equal(L.aspettoDi(an, { 'Bane-Link Aspect': effetti['Bane-Link Aspect'] }), '');
assert.deepEqual([[2500, 431], [2499, 541]].map(([mx, my]) => L.postoMouse({ mx, my, larghezza: 2560, altezza: 1440 }, 'Anello')), [1, 2]);
assert.deepEqual([[2092, 696], [1944, 648], [1946, 454]].map(([mx, my]) => L.postoMouse({ mx, my, larghezza: 2560, altezza: 1440 }, 'Talismano')), [4, 5, 6]);
const petto = { tipo: 'Torso', nome: 'ARITIOR', dove: 'addosso', aspetto: 'Bane-Link Aspect', righe: ['900 Item Power'] };
assert.deepEqual(L.confronta(bv, [petto, { ...pant, dove: 'addosso', aspetto: 'Aspect of Rallying Reversal' }]).map(c => [c.stato, c.su]), [['scambiato', 'Pantaloni'], ['scambiato', 'Torso']]);
const tal = (nome, ...x) => ({ tipo: 'Talismano', dove: 'addosso', nome, righe: [nome, 'Ancestral Set Charm', '900 Item Power', ...x, 'Rite of the Nameless', 'Phoba of the Nameless', 'e Fer of the Nameless', 'Linta of the Nameless', 'e Ber\u00fc of the Nameless', 'Rite of the Nameless (3/5)', '(2) Set:', '60 seconds that grants 100%[x]', 'damage which intensifies up to 200%', 'Ritual by 6 seconds and when the'] });
const t1 = tal('BERU OF THE NATTIELESS', '+4 to Demonology Skills', '12.5% Impairment Reduction'), t2 = tal('PHOBA OF THE NAmELESS', '+2 to Occult Skills', '+11% Gold Drop Rate');
assert.equal(L.simili(t1, t2), false);
assert.deepEqual([t1, t2].map(L.nomeTalismano), ['Ber\u00fa of the Nameless', 'Phoba of the Nameless']);
const ctal = L.confrontaTalismani({ charm: [{ nome: 'Fer of the Nameless', set: 'Rite of the Nameless', statistiche: ['Ranks to Occult Skills'] }, { nome: 'Ber\u00fa of the Nameless', set: 'Rite of the Nameless', statistiche: ['Ranks to Occult Skills'] }, { nome: 'Hellfire Torch', set: '', statistiche: [] }] }, [t1, t2]);
assert.deepEqual(ctal.map(c => [c.stato, c.mancanti.length]), [['ok', 0], ['ok', 1], ['da leggere', 0]]);
// la build vuole l'elmo Mitico: l'unico normale non basta
const elmo = tipo => ({ tipo: 'Elmo', nome: 'RICTUS OF TERROR', dove: 'addosso', potere: 900, righe: ['EQUIPPED', 'RICTUS OF', 'TERROR', tipo, '900 Item Power', '+1,356 Maximum Life', 'Mythic'] });
const vm = { pezzi: [{ slot: 'Elmo', nome: 'Rictus of Terror', unico: true, mitico: true, statistiche: ['Maximum Life'] }] };
const [norm, mit] = [elmo('Ancestral Unique Helm'), elmo('Ancestral Mythic Unique Helm')];
assert.deepEqual([norm, mit].map(L.eMitico), [false, true]);
assert.deepEqual([norm, mit].map(p => L.confronta(vm, [p])[0].nonMitico), [true, false]);
assert.equal(L.confronta(vm, [norm, { ...mit, dove: 'inventario' }])[0].stato, 'da mettere');
assert.equal(L.simili(norm, mit), false);
assert.equal(G.scheda(norm, L.confronta(vm, [norm]), 'en').righe[0].s, false);
assert.equal(L.aspettoDi({ ...norm, righe: [...norm.righe, effetti['Bane-Link Aspect'][0]] }, effetti), '');
// corse
assert.deepEqual([C.potenziamento(50, 10), C.potenziamento(60, 51), C.potenziamento(41, 50), C.potenziamento(1, 60)], [{ probabilita: 1, livelli: 3 }, { probabilita: 0.9, livelli: 1 }, { probabilita: 0.16, livelli: 1 }, { probabilita: 0, livelli: 0 }]);
assert.ok(Math.abs(C.vitaFossa(10) - 8.19) < 2.5); assert.ok(Math.abs(C.vitaFossa(51) / C.vitaFossa(50) - 1.17) < 1e-9);
assert.deepEqual([9, 10, 75, 150].map(C.tormentoFossa), [0, 1, 9, 12]);
assert.deepEqual(C.pianoGlifi([{ glifo: 'A', livello: 100 }, { glifo: 'B', livello: 100 }, { glifo: 'C', livello: 100 }, { glifo: 'D', livello: 100 }], { A: 60, B: 30, C: 100 }, 70).map(g => g.nome), ['B', 'A', 'D', 'C']);
const luoghi = { chiusi: ['Infected Delve'], aperti: ['Temis'] }, hud = (...t) => t.map((x, i) => ({ t: x, x: 2300, y: i ? 350 + i * 40 : 18, w: 100, h: 20 }));
const temis = C.leggiPista(hud('Temis TAB 7:54 AM', 'Torment IX', 'Travel to the Pit of Artificers'), 1440, luoghi), fossa = C.leggiPista(hud('The Pit TAB 7:54 AM', 'Tier 62', '12:31', 'Floor 2'), 1440, luoghi);
assert.deepEqual([temis.tipo, temis.fuori], [null, true]);
assert.deepEqual([fossa.tipo, fossa.grado, fossa.restano, fossa.piano], ['fossa', 62, 751, 2]);
assert.equal(C.leggiPista(hud('Infected Deive TAB'), 1440, luoghi).nome, 'Infected Delve');
assert.equal(C.leggiPista(hud('Fetid Pit TAB'), 1440, luoghi).tipo, null);
const mem = {}; assert.deepEqual([[fossa, 0], [fossa, 1], [fossa, 2], [{ tipo: null }, 3], [{ tipo: null }, 4], [temis, 5], [temis, 6]].map(([o, t]) => C.aggiornaCorsa(mem, o, t, { livello: 116 + t / 10 })), ['', 'inizio', '', '', '', '', 'fine']);
assert.equal(C.leggiLivello({ larghezza: 2560, altezza: 1440, righe: [{ t: '116', x: 1012, y: 1260, w: 27, h: 15 }, { t: '70', x: 290, y: 494, w: 20, h: 14 }] }), 116);
assert.deepEqual(C.leggiOggetti([{ t: 'RICTUS OF TERR0R' }, { t: 'Gold' }], ['Rictus of Terror', 'Doombringer']), ['Rictus of Terror']);
assert.equal(C.leggiObelisco([{ t: 'Artificer\'s Obelisk' }, { t: 'Tier 75 - Torment 9' }]), 75);
assert.deepEqual(C.leggiOggetti([{ t: 'Severity' }, { t: 'Temerlty' }], ['Temerity']), ['Temerity']);
const mano = { corsa: { inizio: 0, vista: 0, mano: true, tipo: 'mano', nome: '', bottino: [] } }; assert.deepEqual([temis, temis, temis, fossa, fossa].map((o, t) => C.aggiornaCorsa(mano, o, t, {})), ['', '', '', '', 'fine']);
// Superiori: senza intervallo [min - max]. Letture vere: una stella nel titolo, un solo affisso senza intervallo
const bane = { righe: ['ARMOR *', '900 Item Power', '2,805 Armor', '+111 Willpower +[100-121]', '+1,420 Maximum Life [1,226 - 1,450]', '+500 Resistance to All Elements', '+2,510 Poison Resistance [2,275 -', '2,800]'] };
assert.deepEqual(['Maximum Life', 'Willpower', 'Resistance to All Elements', 'Armor'].map(n => L.superiore(bane, n)), [false, false, true, null]);
assert.equal(L.superiore({ righe: ['900 Item Power', '+151 Willpower', '+80 Maximum Life'] }, 'Willpower'), null);
assert.equal(L.superiore({ righe: bane.righe.map(r => r.replace(' [1,226 - 1,450]', '')) }, 'Maximum Life'), null); // intervallo perso dalla lettura
// scritte vere dentro una Fossa 100: "Pit 1" e "Pit Depth 2" sono il piano, il grado sta tra parentesi
const f100 = (...t) => C.leggiPista(hud(...t), 1440, luoghi), dentroFossa = ['Torment IX', 'Artificer\'s Pit (Tier 100)', 'Speed Mastery: Complete in time to spawn', 'an Awakened Glyphstone', '13:04'];
assert.deepEqual([f100('Pit 1 TAB 8:44 AM', ...dentroFossa), f100('PitDepth 2 TAB 8:52 AM', 'Artificer\'s Pit (Tier\' 100)')].map(x => [x.tipo, x.grado, x.piano]), [['fossa', 100, 1], ['fossa', 100, 2]]);
assert.deepEqual([f100('Pit 1 TAB 8:44 AM', 'Survival Mastery Failed')].map(x => [x.tipo, x.grado, x.morto]), [['fossa', undefined, true]]);
const m100 = {}; for (const [i, g] of [100, 100, 1, 100, 10].entries()) C.aggiornaCorsa(m100, { tipo: 'fossa', nome: '', grado: g, piano: i > 2 ? 2 : 1 }, i * 1000, {}); assert.deepEqual([m100.corsa.grado, m100.corsa.piani[2]], [100, 2000]);
const inGioco = (...righe) => C.fossaFinita({ larghezza: 2560, altezza: 1440, righe }); assert.deepEqual([inGioco({ t: 'an Awakened Glyphstone', x: 2200, w: 300 }), inGioco({ t: 'Awakened Glyphstone', x: 1090, w: 270 }), inGioco({ t: 'Dungeon cleared', x: 2310, w: 180 })], [false, true, true]);
assert.equal(C.leggiObelisco([{ t: 'Pit Level: 100 | Success Chance: 55%' }]), 100); assert.equal(C.leggiObelisco([{ t: 'Pit 1' }]), undefined);
// officina: statistiche del pezzo, incanto e tempra lette dallo schermo (righe vere dell'OCR)
const corazza = { tipo: 'Torso', nome: 'X', mostra: 'Petto', righe: ['X', 'Ancestral Legendary Chest Armor', '900 Item Power', '2,805 Armor', '+111 Willpower +[100-121]', '+500 Resistance to All Elements', '+3 Wrath Regeneration [3 - 4]', '+2,510 Poison Resistance [2,275 -', '2,800]', 'P', '+42% Critical Strike Damage [30 -', '501%', 'Imprinted: Hexed enemies are'] };
assert.deepEqual(O.affissi(corazza).map(a => [a.v, a.nome, a.sup]), [[111, 'Willpower', false], [500, 'Resistance to All Elements', true], [3, 'Wrath Regeneration', false], [2510, 'Poison Resistance', false], [42, 'Critical Strike Damage', false]]);
assert.equal(Math.round(O.tempra(corazza).quota * 100), 60);
const riga = (x, y, t) => ({ x, y, w: 200, h: 20, t }), postoT = { slot: 'Torso', statistiche: ['Maximum Life', 'Willpower', 'Armor', 'Resistance to All Elements'], prioritarie: ['Maximum Life'], tempra: 'Maximum Life' };
const banco = [riga(240, 83, 'To replace afix of'), riga(183, 402, '+111 Willpower'), riga(137, 464, '3 • +500 Resistance to All Elements'), riga(183, 531, '+3 Wrath Regeneration'), riga(162, 601, '• +2,510 Poison Resistance')];
const lavora = (righe, p = corazza) => O.officina({ larghezza: 2560, altezza: 1440, righe }, [p], null, () => postoT, [postoT], 'en'), dice = o => o.righe.map(r => r.t).join('|');
assert.match(dice(lavora(banco)), /Replace this one: \+3 Wrath Regeneration.*Aim for\|Maximum Life\|Armor/);
const possibili = [...banco, riga(907, 59, '+3 Wrath Regeneration'), riga(800, 243, '+[1,226 - 1,4501 Maximum Life'), riga(800, 295, '+[153 - 1841 Life Regeneration'), riga(883, 465, '- 2,5001 Armor'), riga(800, 562, '+[3 - 4] Wrath Regeneration')];
assert.match(dice(lavora(possibili)), /Replacing: Wrath Regeneration\|You can get here, best first\|Maximum Life\|Armor$/);
const uscite = lavora([...banco, riga(930, 30, 'Affix to be replaced'), riga(907, 59, '+3 Wrath Regeneration'), riga(800, 243, '+1,320 Maximum Life'), riga(800, 295, '+160 Life Regeneration')]); assert.match(dice(uscite), /Take: Maximum Life/); assert.ok(uscite.segno.y > 0.17 && uscite.segno.y < 0.18);
assert.match(dice(lavora([...banco, riga(930, 30, 'Affix to be replaced'), riga(907, 59, '+3 Wrath Regeneration'), riga(800, 295, '+160 Life Regeneration')])), /Keep the old one/);
assert.match(dice(lavora([riga(50, 50, 'To add affixes onto'), riga(50, 400, '+42% Critical Strike Damage'), riga(50, 300, '+111 Willpower')])), /Temper to use: Maximum Life\|It has a different temper/);
assert.match(dice(lavora([riga(240, 83, 'To replace affix of'), riga(183, 402, '+111 Willpower'), riga(150, 900, 'Item already has an enchanted affix')], { ...corazza })), /Temper|Hover over/); // un solo numero in comune non basta a riconoscere il pezzo
assert.match(dice(O.officina({ larghezza: 2560, altezza: 1440, righe: [riga(240, 83, 'To replace affix of'), riga(183, 402, '+111 Willpower'), riga(150, 900, 'Item already has an enchanted affix')] }, [corazza], corazza, () => postoT, [postoT], 'en')), /Replacing: Willpower\|Aim for: Maximum Life\. Open/);
assert.equal(O.officina({ larghezza: 2560, altezza: 1440, righe: [riga(5, 5, 'TRADE')] }, [corazza], null, () => postoT, []), null);
// piano: incanta la statistica inutile, tempra quella giusta
assert.deepEqual(O.piano([{ ...postoT, nome: 'Aspetto', stato: 'ok', trovato: corazza, mancanti: ['Maximum Life', 'Armor'] }], 'en').map(x => x.t), ['Chest: enchant Wrath Regeneration → Maximum Life', 'Chest: temper Maximum Life']);
// resistenze: il gioco mostra 1.24 * (1000 + singola). L'anello 1 non è letto: la sua gemma (+900 veleno) si deduce
const mette = (tipo, nome, righe, altro) => ({ tipo, nome, mostra: nome, dove: 'addosso', righe: ['900 Item Power', ...righe], ...altro }), g4 = n => Math.round(1.24 * (1000 + n));
const vestito = [mette('Amuleto', 'A', ['+1,750 Physical Resistance']), mette('Anello', 'B', ['+900 Lightning Resistance'], { posto: 2 }), mette('Talismano', 'Linta of X', ['+1,801 Fire Resistance [1,800 - 2,274]']), mette('Talismano', 'Berú of X', ['+3 to Hellfire Skills [2 - 3]'])];
const resiste = { fisico: g4(1750), fuoco: g4(1801), fulmine: g4(900), freddo: g4(0), veleno: g4(900), ombra: g4(0) }, freddo = mette('Talismano', 'Fer of X', ['+2,217 Cold Resistance [1,800 - 2,274]'], { dove: 'inventario' });
assert.equal(R.modello(resiste, vestito).molt.toFixed(2), '1.24');
const rp = R.pianoResistenze(resiste, [...vestito, freddo], null, 'en'), dopoDi = n => rp.righe.find(r => r.nome === n).dopo;
assert.equal(rp.passi[0].t, 'Wear Fer of X instead of Berú of X'); assert.ok(dopoDi('cold') >= 3980, JSON.stringify(rp)); assert.ok(rp.passi.some(p => /^Ring 1: Flawless Emerald → /.test(p.t)));
assert.equal(R.pianoResistenze(resiste, [...vestito, mette('Talismano', 'Linta of X', ['+2,217 Cold Resistance'], { dove: 'cassa' })], null, 'en').passi.some(p => /^Wear/.test(p.t) && !/instead of Linta/.test(p.t)), false); // due rune uguali dello stesso set non contano due volte
assert.deepEqual(R.pianoResistenze({ ...resiste, fuoco: 100, freddo: 2000 }, vestito, null, 'en').passi, []); // conti che non tornano: nessun consiglio inventato
assert.equal(R.pianoResistenze(Object.fromEntries(Object.keys(resiste).map(k => [k, 4100])), vestito, null), null);
// resa delle attività
assert.deepEqual(C.rese([{ tipo: 'fossa', grado: 60, inizio: 0, fine: 36e5, da: 10, a: 12, bottino: [{ nome: 'A' }, { nome: 'B' }] }, { tipo: 'fossa', inizio: 0, fine: 5e3, bottino: [] }], () => 'The Pit 60', n => n === 'A'), [{ nome: 'The Pit', corse: 1, minuti: 60, oggetti: 2, voluti: 1, livelli: 2, pochi: false }]);
// ricerca delle build
const schede = G.leggiSchede('<article class="build-card-ssr"><a href="/en/build/warlock-umbral-chains"><strong>Umbral Chains</strong><span class="build-card-ssr__meta"> — Warlock · Endgame · S-Tier · by Chrix </span></a></article>');
assert.deepEqual(schede, [{ via: 'warlock-umbral-chains', nome: 'Umbral Chains', classe: 'Warlock', tipo: 'Endgame', grado: 'S-Tier', di: 'Chrix' }]);
const mp = G.dallaMappa('<loc>https://x/en/build/warlock-doom-shadow-by-sayra2990</loc><loc>https://x/en/build/druid-pulverize-leveling</loc>'); assert.deepEqual(mp.map(b => [b.nome, b.classe, b.tipo, b.di]), [['Doom Shadow', 'Warlock', '', 'sayra2990'], ['Pulverize', 'Druid', 'Leveling', '']]);
assert.deepEqual(G.cercaBuild([...mp, ...schede], 'warlock').map(b => b.via), ['warlock-umbral-chains', 'warlock-doom-shadow-by-sayra2990']);
for (const q of ['umbrel chians', 'umbralchains', 'catene umbral stregone', 'best Umbral Chains build', 'umbral end game']) assert.equal(G.cercaBuild([...mp, ...schede], q)[0]?.via, 'warlock-umbral-chains', q); // errori, parole attaccate, italiano
assert.deepEqual(G.cercaBuild([...mp, ...schede], 'druido livellamento').map(b => [b.via, b.quasi]), [['druid-pulverize-leveling', undefined]]);
assert.equal(G.cercaBuild([...mp, ...schede], 'umbral xyzzy')[0].quasi, true); assert.deepEqual(G.cercaBuild(mp, 'xyzzy'), []);
assert.equal(G.cercaBuild([...schede, ...mp], '', 'Druid')[0].via, 'druid-pulverize-leveling');
// revisione di una Fossa
const riv = (c, d = {}) => C.revisione(c, d, 'en').map(x => [x.s, x.t]);
assert.deepEqual(riv({ grado: 100, vinta: 420e3, piani: { 1: 0, 2: 300e3 } }), [[true, 'Cleared in 7:00'], [true, 'You never died'], [false, 'Floor 1 took 5:00 of 7:00'], [true, 'Your damage is enough up to about Pit 104']]);
assert.deepEqual(riv({ grado: 100, restano: 3, morto: true }).map(x => x[0]), [false, false, null]);
assert.match(C.revisione({ grado: 100, morto: true }, { robustezza: 5e6, mia: 188560 }, 'en')[1].d, /188,560: 5,000,000/);
// Paragon: ordine sempre collegato, e tabellone riconosciuto dalle celle anche girato
const griglia = [...Array(441).keys()].map(i => ({ r: Math.floor(i / 21), c: i % 21 })).filter(n => Math.abs(Math.sin(n.r * 12.9898 + n.c * 78.233) * 43758.5) % 1 > 0.4 || n.c === 10).map(n => ({ ...n, k: n.r === 20 && n.c === 10 ? 'start' : n.r === 12 && n.c === 10 ? 'glyph_socket' : 'normal', t: '+5' }));
const tb = [{ id: 1, nome: 'Uno', padre: null, uscita: '', rotazione: 0, nodi: griglia.filter(n => n.c === 10 && n.r > 8).map(n => `${n.r},${n.c}`) }], ord = P.ordine(P.caselle(tb, { 1: griglia }), ['0:19,10']);
assert.deepEqual([ord.length, ord[0].id, ord[0].f, ord[0].verso.k, ord[6].id], [10, '0:18,10', '↑', 'glyph_socket', '0:12,10']);
const mappa90 = new Map(griglia.map(n => [`${20 - n.r},${n.c}`, n])), finestra = []; for (let a = -5; a < 5; a++) for (let b = -4; b < 5; b++) { const n = mappa90.get(`${10 + a},${8 + b}`); finestra.push([a, b, !n ? 15 : n.c === 10 ? 175 : 95, n?.c === 10 ? 48 : 3]); }
const ric = P.riconosci(finestra, tb, { 1: griglia }); assert.deepEqual([ric.giro, ric.X, ric.Y, ric.presi.every(x => x.endsWith(',10')), P.daCentro(ric, 10, 8)], [90, 10, 8, true, [0, 0]]);
assert.equal(P.giraFreccia('↑', 0, 90), '→'); assert.equal(P.giraFreccia('↑', 90, 0), '←');
assert.equal(P.riconosci(finestra.map(([a, b, , r]) => [a, b, 60, r]), tb, { 1: griglia }), null);
// glifi di questa corsa e grado scritto accanto al nome
const tab = [{ glifo: 'A', livello: 100 }, { glifo: 'B', livello: 100 }];
assert.deepEqual(C.questaCorsa(tab, { A: 23, B: 41 }, 78, 4).map(x => [x.nome, x.volte, x.da]), [['A', 4, 23]]);
assert.deepEqual(C.questaCorsa(tab, {}, 78, 4), []);
// albero intero senza Mobalytics: 4 potenziamenti piccoli e 3 grandi per abilità, sezioni nell'ordine del gioco
{ const B = await import('./mobalytics.mjs'), el = [{ nome: 'Hit', cat: 'Core', di: '' }, { nome: 'Poke', cat: 'Basic', di: '' }, ...'abcdefg'.split('').map(x => ({ nome: x, di: 'hit' })), { nome: 'q', di: 'poke' }];
  const a = B.alberoDaElenco(el, () => ['g', 'f', 'e', 'd', 'c', 'b', 'a']), k = t => a.nodi.filter(n => n.k === t).map(n => n.s);
  assert.deepEqual(a.hub.map(h => h.i), ['skillsections/basic', 'skillsections/core']);
  assert.deepEqual([k('talent').filter(s => s.startsWith('hit')), k('enhancement')], [['hit-g', 'hit-f', 'hit-e', 'hit-d'], ['hit-c', 'hit-b', 'hit-a']]); }
// glifi: il livello giusto anche se manca il suo, col nome letto un po' male e col gioco in italiano
const gl = rows => ({ altezza: 1440, righe: rows.map(([t, y]) => ({ t, x: 300, y })) });
assert.deepEqual(C.leggiGlifi(gl([['Exploit', 400], ['Territorial', 440], ['Level 21', 470]]), ['Exploit', 'Territorial']), { Territorial: 21 });
assert.deepEqual(C.leggiGlifi(gl([['Territoria1', 400], ['Level 46', 430]]), ['Territorial']), { Territorial: 46 });
assert.deepEqual(C.leggiGlifi(gl([['Sfruttamento', 400], ['Livello 46', 430], ['Exploit Level 9', 600]]), ['Exploit', ['Sfruttamento', 'Exploit']]), { Exploit: 9 });
assert.equal(C.leggiObelisco([{ t: 'The Pit - Tier 78' }]), 78); assert.equal(C.leggiObelisco([{ t: 'Reach the Pit 20 times' }]), undefined);
// mappa: tre nomi bastano per sapere dove cade un quarto punto; due solo se sono in linea
const nomi = { Kyovashad: [0.80369, 0.39687], Cerrigar: [0.74634, 0.28087], Zarbinzet: [0.69657, 0.55739] }, et = M.preparaEtichette(Object.entries(nomi).map(([n, [u, v]]) => ({ nomi: [n], u, v }))), S_ = 4000;
const scritte = Object.entries(nomi).map(([t, [u, v]]) => ({ t, w: 100, h: 20, x: u * S_ - 2000 - 50, y: v * S_ - 900 - 10 }));
const vista = M.aggancia(scritte, et, 1440); assert.ok(Math.abs(vista.s - S_) < 1 && Math.abs(vista.tx + 2000) < 1); assert.ok(Math.abs(M.aggancia(scritte.slice(0, 2), et, 1440).s - S_) < 1); assert.equal(M.aggancia([scritte[0], { ...scritte[1], y: scritte[1].y + 150 }], et, 1440), null); assert.equal(M.aggancia(scritte.slice(0, 1), et, 1440), null);
assert.equal(M.trovaPunto('Belial', M.conBelial([{ id: 1, k: 'boss', nome: 'X', nomi: ['X'], boss: 'Duriel', u: 0, v: 0 }])).nome, 'Palace of the Deceiver');
assert.equal(M.segna(vista, { u: 0.1, v: 0.4 }, 2560, 1440).fuori, true); assert.equal(M.verso({ u: 0, v: 0 }, { u: 1, v: 1 })[2], 'south-east');
// wiki: la domanda in italiano trova la voce inglese
const ind = W.indice([{ t: 'Upgrade to Mythic', k: 'cube', x: 'Ancestral Unique Item 5x Resplendent Spark' }, { t: 'Varshan', k: 'boss', x: 'lair boss' }]);
assert.equal(W.cerca(ind, 'come faccio un mitico con le scintille?')[0].t, 'Upgrade to Mythic'); assert.deepEqual(W.cerca(ind, 'xyz'), []);

// Build da Mobalytics: il codice della pagina copiato dal giocatore
{
  const B = await import('./mobalytics.mjs');
  const slot = (gameSlotSlug, title, type, modifiers) => ({ gameSlotSlug, gameEntity: { title, type, modifiers } });
  const doc = { tags: { data: [{ groupSlug: 'class', name: 'Rogue' }] }, data: { name: 'Prova', childrenIds: ['root'], buildVariants: { values: [{ id: '3', equipmentPriorityList: [{ type: 'ranged-weapon' }, { type: 'helm' }],
    genericBuilder: { slots: [slot('dual-wield-weapon-1', 'Lama', 'uniqueItems', { gearStats: [{ id: 'critical-strike-damage-multiplier', isGreater: true }, { id: 'ranks-to-core-skills' }], temperingStats: [{ id: 'worldly-endurance-maximum-life' }], horadricStats: [null, { id: '1-set-count-to-rite-of-the-nameless' }], isMythic: true }), slot('ranged-weapon', 'Arco', 'aspects', null), slot('helm', 'Elmo X', 'aspects', null), slot('season-12-charm-1', 'Fer', 'charms', null)] },
    skillTree: { skills: [{ skill: { slug: 'dash' } }, { skill: { slug: 'dash' } }, { skill: { slug: 'dash-fast' } }] }, assignedSkills: { skills: [{ position: 1, skill: { slug: 'dash', name: 'Dash' } }] },
    paragon: { nodes: [{ slug: 'rogue-b-x11-y2' }], boards: [{ x: 0, y: 0, board: { slug: 'rogue-starter-board' } }, { x: -1, y: 1, board: { slug: 'rogue-c' } }, { x: -1, y: 0, rotation: 90, board: { slug: 'rogue-b' }, glyph: { slug: 'rogue-canny' } }] } }] } },
    content: [{ id: 'root', data: { childrenIds: ['1'] } }, { id: '1', data: { childrenVariants: [{ id: '3', title: 'Push', childrenIds: ['2'] }] } }, { id: '2', data: { title: 'Equipment', x: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Usa ' }, { type: 'static-data-widget', label: 'Dash' }] }] } } } }] };
  const pagina = d => `<link rel="canonical" href="https://mobalytics.gg/diablo-4/builds/prova"/><script>window.__PRELOADED_STATE__=${JSON.stringify({ diablo4State: { apollo: { graphqlV2: { queries: [{ state: {} }, { state: { data: [{ game: { documents: { userGeneratedDocumentBySlug: { data: d } } } }] } }] } } } })};</script>`;
  const r = B.daMobalytics(pagina(doc), {}, { tabelloni: { 7: { nome: 'B', icona: 'i' } } }), v = r.varianti[0];
  assert.deepEqual([r.url, r.titolo, r.classe, v.nome], ['https://mobalytics.gg/diablo-4/builds/prova', 'Prova', 'Rogue', 'Push']);
  assert.deepEqual(v.pezzi.map(p => [p.slot, p.nome, p.mitico]), [['Elmo', 'Elmo X', false], ['Arma 1', 'Lama', true], ['Arma 2', 'Arco', false]]);
  assert.deepEqual(v.pezzi.map(p => p.priorita), [2, 0, 1]);
  assert.deepEqual([v.pezzi[1].statistiche, v.pezzi[1].prioritarie, v.pezzi[1].tempra, v.pezzi[1].horadric], [['x% Critical Strike Damage Multiplier', 'Ranks to Core Skills'], ['x% Critical Strike Damage Multiplier'], 'Maximum Life', '+1 to the set bonus count of Rite of the Nameless']);
  assert.deepEqual(v.abilita.map(a => [a.nome, a.di, a.gradi, a.tasto]), [['Dash', '', 2, 1], ['Fast', 'dash', 1, 0]]);
  assert.deepEqual(v.tabelloni.map(t => [t.nome, t.id, t.padre, t.uscita, t.nodi.join()]), [['Starter', 6, null, '', ''], ['B', 7, 0, 'top', '1,10'], ['C', undefined, 1, 'right', '']]);
  assert.match(v.note, /## Equipment\nUsa Dash/);
  assert.equal(B.daMobalytics(pagina({ data: {} })), null); assert.equal(B.daMobalytics('__PRELOADED_STATE__={rotto'), null);
}
{ // Paragon da Mobalytics: incavo e porta mancanti si aggiungono, una build già completa resta uguale
  const P = await import('./paragon.mjs'), nodi = { 1: [{ r: 0, c: 10, k: 'gate' }, { r: 10, c: 0, k: 'gate' }, { r: 5, c: 5, k: 'glyph_socket' }, { r: 1, c: 10, k: 'normal' }], 2: [{ r: 20, c: 10, k: 'gate' }] };
  const t = [{ id: 1, padre: null, uscita: '', rotazione: 0, glifo: 'A', nodi: ['1,10'] }, { id: 2, padre: 0, uscita: 'top', rotazione: 0, glifo: '', nodi: [] }], x = P.completa(t, nodi);
  assert.deepEqual(x[0].nodi, ['1,10', '5,5', '0,10']); assert.deepEqual(P.completa(x, nodi), x); assert.deepEqual(t[0].nodi, ['1,10']);
  const G = await import('./giudizio.mjs');
  assert.deepEqual(G.leggiNodi('<li class="pbd-node pbd-node--magic" data-cells="3,14 4,2"><div class="pbd-node__title">Prova</div><ul class="pbd-node__attrs"><li><span class="gt">Vita massima: +4,0%</li></ul></li>')['4,2'], { n: 'Prova', t: '+4.0% Vita massima' });
  const voce = (f, tipo) => `<div class="db-skill-item"><img src="/a/${f}.webp" alt="" class="db-skill-item__icon" loading="lazy"><h3 class="db-skill-item__name">${f}</h3>${tipo ? `<span class="type-badge type-badge--${tipo}">x</span>` : `<p class="db-skill-item__desc">testo ${f}</p>`}</div>`;
  assert.deepEqual(G.leggiGlifo('<h2 class="db-section__title">Bonus</h2> <p class="db-section__text">For \u2060every 5, +1.0%.</p><h2 class="db-section__title">Additional Bonus</h2> <p class="db-section__text">You gain 17%[x] more.</p><dt>Required Attribute</dt> <dd>Willpower (40)</dd>'), { righe: ['For every 5, +1.0%.', 'You gain 17% more.'], serve: 'Willpower (40)' });
  const h = voce('a') + voce('b') + '<h2>Skill Tree</h2>' + voce('b', 'active') + voce('a', 'passive'); assert.deepEqual(G.leggiAlbero(h), ['b', 'a']); assert.deepEqual(G.leggiMercenario(h).a, ['a', 'testo a']);
}
// pulsante di Mobalytics nei preferiti: si aggiunge una volta e non tocca gli altri
{ const B = await import('./mobalytics.mjs'), u = B.pulsante(1, true); new Function(u.slice(11)); const x = B.conPulsante(null, 'Send', u); assert.equal(x.roots.bookmark_bar.children[0].url, u); assert.equal(B.conPulsante(x, 'Send', u), null);
  x.checksum = 'a'; x.roots.bookmark_bar.children.push({ id: '9', name: 'Mio', type: 'url', url: 'https://x/' }); const y = B.conPulsante(x, 'Manda', B.pulsante(2, false)); assert.deepEqual(y.roots.bookmark_bar.children.map(b => b.name), ['Manda', 'Mio']); assert.equal(y.checksum, undefined); }
// L'albero delle abilità mandato dal pulsante: si tiene solo quello che ha la forma giusta
{ const { alberoDi } = await import('./mobalytics.mjs'), nodi = Array.from({ length: 25 }, (_, i) => ['a' + i, 'basic', i, i, 'p', '', 'A', 0]), pagina = n => `x<!--D4ALBERO${JSON.stringify({ z: [[0, 0, '']], n })}-->`;
  assert.equal(alberoDi(pagina([...nodi, ['<b>', 'basic', 1, 1], ['b', 'altro', 1, 1], ['c', 'basic', 'x', 1]])).nodi.length, 25); assert.equal(alberoDi('niente'), null); assert.equal(alberoDi('<!--D4ALBERO{rotto-->'), null); }
// meccaniche di classe da Mobalytics (forma vera, accorciata)
{ const { meccanicheDi } = await import('./mobalytics.mjs');
  const m = meccanicheDi({ enchantments: [{ name: 'Frozen Orb', enchantment: 'Casting a Skill...' }], boons: [{ type: 'DEER', value: [{ name: 'Wariness' }] }, { type: 'EAGLE', value: null }], spiritGuardians: { primaryId: 'eagle', secondaryId: null }, summons: [{ type: 'SKELETAL_MAGES', spec: { name: 'Skeletal Mages: Cold' } }], expertise: null });
  assert.deepEqual(m.map(x => x.en), ['Enchantments', 'Spirit Boons', 'Spirit Hall', 'Book of the Dead']);
  assert.equal(m[1].voci[0].nome, 'Deer: Wariness'); assert.equal(m[2].voci[0].nome, 'Primary: Eagle'); assert.deepEqual(meccanicheDi(null), []); }
// percorso Paragon: due nodi della build vicini, la strada non ne salta uno
{ const n = [[10, 20, 'start'], [10, 19], [10, 18], [10, 17, 'rare'], [11, 19], [11, 18]].map(([r, c, k = 'normal']) => ({ r, c, k }));
  const t = P.caselle([{ id: 1, nodi: n.map(x => x.r + ',' + x.c), rotazione: 0 }], { 1: n }), o = P.ordine(t, []);
  assert.equal(o.length, 5); assert.ok(o.findIndex(x => x.c === 19 && x.r === 11) < o.findIndex(x => x.k === 'rare')); }
console.log('Prove superate');
