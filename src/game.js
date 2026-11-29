// Soberania v6: motor do jogo (guerra de conquista + governo com ações, terreno, zonas e povoamento), IA e interface.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// UI (WCAG AA): clareia a cor da facção até ter contraste 4,5:1 sobre o painel escuro
const lc = c => { const n = parseInt(String(c).replace('#', '').replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3').slice(0, 6), 16); if (isNaN(n)) return c; let rgb = [n >> 16, (n >> 8) & 255, n & 255]; const L = a => a.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); for (let k = 0; k < 10 && (L(rgb) + .05) / .065 < 4.5; k++) rgb = rgb.map(v => Math.round(v + (255 - v) * .2)); return `rgb(${rgb.join(',')})`; };
const rnd = Math.random, d6 = () => 1 + Math.floor(rnd() * 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NEU = { id: 'neu', n: 'Neutros', c: '#4b5361', real: false }, REB = { id: 'reb', n: 'Rebeldes', c: '#7c3a34', real: false }, OFF = { id: 'off', n: 'Fora do mundo conhecido', c: '#1b222b', real: false };
const PHASE = { ref: 'Reforços', atk: 'Ações', mov: 'Remanejamento' };
const SAVE = 'soberania-v5';
let G = null;

// ---------- montagem ----------
function idxOf(m) { const o = {}; m.terr.forEach((t, i) => o[t.n] = i); return o; }
function expand(m, list) {
  const out = [];
  for (const n of list) {
    if (n[0] === '@') { const r = m.regions.indexOf(n.slice(1)); if (r < 0) throw Error('região ' + n); m.terr.forEach((t, i) => { if (t.r === r) out.push(t.n); }); }
    else out.push(n);
  }
  return out;
}
// objetivo do cenário + exigência mínima de expansão (20% do mapa além do território inicial)
function objOf(d, m, relics) {
  const o = { ...d.obj };
  if (o.any) o.any = relics;
  if (!o.txt) o.n = Math.max(o.n || 0, expand(m, d.t).length + Math.ceil(m.terr.length * .2));
  return o;
}
const eraOf = sc => ERA[sc.tech];
const airOf = sc => sc.air || eraOf(sc).air || null;
const NVM = { trv: ['Travessias', 'Qualquer costa de um mar ataca ou remaneja para qualquer outra costa do mesmo mar, gastando 1 travessia (portos e navegação dão mais).'], esq: ['Esquadras', 'Seus navios ficam nos mares: navegam 1 mar por turno, combatem as esquadras inimigas, bloqueiam o litoral e cada navio leva 1 desembarque por turno a uma costa do seu mar.'] }; // v89
function newGame(sc, player, diff, len, nv, nk) {
  const m = MAPS[sc.map], ix = idxOf(m), N = m.terr.length;
  const need = n => { if (!(n in ix)) throw Error(sc.id + ': território desconhecido ' + n); return ix[n]; };
  const L = LEN[len] || LEN.c;
  const g = { sc, m, ix, N, player, diff, lenK: LEN[len] ? len : 'c', len: L, rounds: L.r, era: eraOf(sc), air: airOf(sc), own: Array(N).fill('neu'), tr: Array(N).fill(sc.neu ?? 2), fort: Array(N).fill(0), bld: Array.from({ length: N }, () => []), q: Array.from({ length: N }, () => []), occ: Array(N).fill(0), dis: new Set(), rl: [], mv: [], arr: [], win: Array(N).fill(0), dug: Array(N).fill(0), acted: new Set(), F: { neu: NEU, reb: REB, off: OFF }, order: [], cur: 0, round: 1, phase: 'ref', truce: new Set(), cool: {}, log: [], trades: 0, seaUsed: new Set(), foc: {}, sel: null, tgt: null, over: false, fast: false, auto: false };
  g.A = Array.from({ length: N }, () => []);
  for (const [a, b] of m.adj) { g.A[a].push(b); g.A[b].push(a); }
  g.seaK = new Set(m.sea.map(([a, b]) => a * 1e4 + b).concat(m.sea.map(([a, b]) => b * 1e4 + a)));
  // v88: mares (zonas marítimas com nome, maps/zonas.js); g.zc[i] = mares em que o território i tem costa
  g.mz = m.zones || []; g.zc = Array.from({ length: N }, () => []); g.mz.forEach((z, k) => z.t.forEach(i => g.zc[i].push(k)));
  // v89: nos dois modos navais, duas costas do mesmo mar ficam ligadas pelo mar. Essas ligações valem só para atacar e
  // remanejar (g.AZ); fé, névoa, diplomacia e o resto seguem a vizinhança do mapa (g.A)
  g.nvM = NVM[nv] ? nv : 'trv'; g.nuk = !!nk; g.zUse = {}; g.AZ = g.A.map(a => [...a]);
  for (const z of g.mz) for (const a of z.t) for (const b of z.t) if (a < b && !g.AZ[a].includes(b)) { g.AZ[a].push(b); g.AZ[b].push(a); g.seaK.add(a * 1e4 + b); g.seaK.add(b * 1e4 + a); }
  g.regT = m.regions.map((_, r) => m.terr.map((t, i) => t.r === r ? i : -1).filter(i => i >= 0));
  for (const [n, v] of Object.entries(sc.neuT || {})) g.tr[need(n)] = v;
  expand(m, sc.off || []).forEach(n => { const i = need(n); g.own[i] = 'off'; g.tr[i] = 0; });
  g.relics = (sc.relics || []).map(need);
  g.ruin = new Set((sc.ruins || []).map(need)); g.nat = new Set((sc.nat || []).map(need)); // MC-07, MC-15
  // parte 3: terreno, rio e jazidas (src/geo.js); jazidas de eras futuras ficam escondidas
  const geo = GEO[sc.map] || {}, elv = ERA_LV[sc.tech] ?? 1;
  g.ter = []; g.riv = []; g.dep = [];
  m.terr.forEach((t, i) => { const [a, b] = (geo[t.n] || 'p').split(' '); g.ter[i] = a[0]; g.riv[i] = a.includes('r'); g.dep[i] = (b || '').split(',').filter(d => d && (DEP[d].era || 0) <= elv); });
  g.lv = Array(N).fill(1); g.food = Array(N).fill(0);
  g.routes = []; g.emb = new Set(); // parte 6
  g.fai = Array(N).fill(null); g.faiths = {}; // parte 10
  g.fld = Array(N).fill(0); // v100: rodadas que faltam para a água baixar num território alagado
  g.shd = Array(N).fill(0); // v97: Sombra (FN-02), além dos territórios da própria facção da Sombra
  g.gvr = {}; g.gfc = {}; g.genA = {}; g.evq = []; // parte 11
  g.corp = []; g.cong = { on: false, res: [], pv: {} }; g.banMis = 0; g.polLim = 0; // parte 12
  g.pacts = []; g.ally = new Set(); g.mem = {}; g.cb = new Set(); g.truceT = {}; g.offers = []; g.dem = null; g.cs = {}; // parte 9
  for (const d of sc.f) {
    const F = { ...d, real: true, stab: d.st, cards: [], alive: true, entered: !d.late, capI: need(d.cap), passive: !!d.passive, reinf: 0, conq: false, ofs: false, airX: 0, planes: 0, navLeft: 0, nav: d.nav || 1, gold: 3, sci: 0, pre: 2, tech: [], pa: 0, camp: false, recOn: false, tradeOn: false, bldOn: false, res: null, ww: 0, hold: 0, recQ: {}, upk: 0, nB: 0, cq: 0 };
    F.obj = objOf(d, m, g.relics);
    // parte 7: começa sabendo as tecnologias das eras anteriores (sem doutrinas) e as básicas da Antiguidade
    F.tech = TECH.filter(t => !t.doc && !t.mg && (t.e < (KNOW[sc.tech] ?? Math.min(3, elv)) || (t.e === 0 && !t.req.length))).map(t => t.k); F.tech0 = F.tech.length;
    // v106: cenários do século XX conhecem as cívicas da sua era e podem começar com o governo histórico (gv)
    F.civ = CIVIC.filter(c => c.e < Math.max(Math.min(3, elv), KNOW[sc.tech] || 0) || !c.cost).map(c => c.k); F.gov = d.gv && F.civ.includes(GOV[d.gv].c) ? d.gv : Object.keys(GOV).filter(k => F.civ.includes(GOV[k].c)).pop(); F.pol = []; F.cu = 0; // parte 10
    if (F.obj.hold) F.obj.hold.forEach(need);
    expand(m, d.t).forEach(n => { const i = need(n); g.own[i] = d.id; g.tr[i] = d.tr || 3; });
    for (const [n, v] of Object.entries(d.trT || {})) g.tr[need(n)] = v;
    expand(m, d.t).forEach(n => g.lv[need(n)] = elv >= 3 ? 2 : 1); g.lv[F.capI] = elv >= 3 ? 4 : 3;
    if (d.t.length) g.tr[F.capI] = Math.max(g.tr[F.capI], d.ctr || (d.tr || 3) + 2);
    g.F[d.id] = F; g.order.push(d.id);
  }
  for (const [n, v, l] of sc.rebels || []) { const i = need(n); g.own[i] = 'reb'; g.tr[i] = v; g.rl[i] = l; }
  g.own.forEach((o, i) => { if (!sc.civ && o === 'neu' && i % 3 === 0) g.cs[i] = { t: Object.keys(CS)[i % 6], inf: {}, mis: Object.keys(MIS)[i % 3] }; }); // DP-30
  g.cul = [...g.own]; g.asm = Array(N).fill(0); // S-14, S-22: cultura de cada território
  for (const [a, b] of sc.truces || []) g.truce.add(tk(a, b));
  for (const e of sc.ev) for (const [op, a] of e.fx) {
    if (op === 'rebels' || op === 'place' || op === 'troops') need(a); else if (op === 'give') a.forEach(need); else if (op === 'attrit') expand(m, [].concat(a)).forEach(need);
    else if (op !== 'oil' && op !== 'dry' && a !== '*' && !g.F[a]) throw Error(sc.id + ': facção desconhecida ' + a);
  }
  const G0 = G; G = g; g.order.forEach(f => g.F[f].t0 = g.own.filter(o => o === f).length); if (sc.civ) civInit(); recolor(g.order.map(f => g.F[f])); G = G0;
  return g;
}
const tk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
// paleta com todas as cores bem distantes entre si (testada); a facção fica com a mais próxima da cor original ainda livre
const PAL = ['#d64541', '#3d6fd6', '#e3c13b', '#3aa65a', '#9156c8', '#e67e22', '#2bb3b1', '#e8e2cf', '#6b7380', '#e06fb8', '#8b5a2b', '#76c7f0'];
const rgbOf = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
function colDist(a, b) { const [r1, g1, b1] = rgbOf(a), [r2, g2, b2] = rgbOf(b), rm = (r1 + r2) / 2; return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2); }
function recolor(L) {
  if (L.length > PAL.length) return; const free = [...PAL];
  for (const x of L) { if (!x.c0) x.c0 = x.c; const k = free.reduce((b, c, n) => colDist(c, x.c0) < colDist(free[b], x.c0) ? n : b, 0); x.c = free.splice(k, 1)[0]; }
}
SCEN.forEach(s => s.f && recolor(s.f));
const Fa = id => G.F[id];
const owned = f => { const o = []; for (let i = 0; i < G.N; i++) if (G.own[i] === f) o.push(i); return o; };
const allied = (a, b) => a === b || (!!Fa(a).team && Fa(a).team === Fa(b).team) || (!!G.ally && G.ally.has(tk(a, b)));
const peace = (a, b) => allied(a, b) || G.truce.has(tk(a, b));
const isSea = (i, j) => G.seaK.has(i * 1e4 + j);
const maresOf = i => G.zc[i].map(k => G.mz[k].n); // v88
const power = f => owned(f).reduce((s, i) => s + G.tr[i], 0);
const hostile = (f, i) => { const o = G.own[i]; return o !== f && o !== 'off' && !peace(f, o); };
// v89 (esquadras): navios de f no mar z; navios inimigos (sem paz com f); mares que servem à travessia de i para j
const sqN = (f, z) => (Fa(f).sq || {})[z] || 0;
const sqTot = f => Object.values(Fa(f).sq || {}).reduce((a, b) => a + b, 0);
const sqFoe = (f, z) => G.order.reduce((s, o) => s + (o !== f && real(o) && Fa(o).alive && !peace(f, o) ? sqN(o, z) : 0), 0);
const zLink = (i, j) => G.zc[i].filter(z => G.zc[j].includes(z) || G.zc[j].some(y => G.mz[z].a.includes(y)));
const zFree = (f, z) => sqN(f, z) - (G.zUse[f + ':' + z] || 0);
const zOpen = (f, i, j) => zLink(i, j).filter(z => zFree(f, z) > 0 && sqN(f, z) >= sqFoe(f, z));
const esq = f => G.nvM === 'esq' && real(f);
const seaOk = (f, i, j) => !isSea(i, j) || G.seaUsed.has(tk(i, j)) || (esq(f) ? zOpen(f, i, j).length > 0 : Fa(f).navLeft > 0);
function useSea(f, i, j) { if (!isSea(i, j) || G.seaUsed.has(tk(i, j))) return; if (nb(j, 'cmn') && hostile(f, j) && G.tr[i] > 2) { G.tr[i]--; log(f, `Campo minado em ${tname(j)}: o desembarque de ${fname(f)} perde 1 tropa.`); } if (esq(f)) { const z = zOpen(f, i, j)[0]; if (z != null) G.zUse[f + ':' + z] = (G.zUse[f + ':' + z] || 0) + 1; } else Fa(f).navLeft--; G.seaUsed.add(tk(i, j)); }
const seaNo = () => G.nvM === 'esq' ? 'Travessia por mar: nenhuma esquadra sua com navio livre num mar desta costa, ou a esquadra inimiga lá é maior.' : 'Travessia por mar: a frota não tem mais travessias neste turno. Portos e navegação dão mais.';
// bloqueio: todo mar do litoral de i tem mais navios inimigos que do dono
const blk = i => G.nvM === 'esq' && real(G.own[i]) && G.zc[i].length > 0 && G.zc[i].every(z => sqFoe(G.own[i], z) > sqN(G.own[i], z));
// mar de onde saem os navios novos: o da capital, ou de um porto, ou de qualquer costa sua
function sqHome(f) { const T = [Fa(f).capI, ...owned(f)].filter(i => i != null && G.own[i] === f && G.zc[i].length); if (!T.length) return null; const i = G.zc[Fa(f).capI] && G.own[Fa(f).capI] === f && G.zc[Fa(f).capI].length ? Fa(f).capI : T.find(i => nb(i, 'por')) ?? T[0]; return G.zc[i][0]; }
// no começo do turno: a frota inicial nasce inteira; depois volta 1 navio por turno até o máximo (navOf)
function sqTurn(f) {
  const F = Fa(f); if (!esq(f)) return; F.sq = F.sq || {}; for (const z in F.sq) if (!F.sq[z]) delete F.sq[z];
  const h = sqHome(f), mx = navOf(f), tot = sqTot(f); if (h == null) return;
  if (!F.sqI) { F.sqI = 1; if (mx > tot) F.sq[h] = (F.sq[h] || 0) + mx - tot; } else if (tot < mx) F.sq[h] = (F.sq[h] || 0) + 1;
}
// batalha naval: quem chega rola até 3 dados, quem está rola até 2 e vence o empate, até um lado afundar
function seaBattle(f, o, z) {
  let a = sqN(f, z), d = sqN(o, z); const a0 = a, d0 = d, bnv = G.mz[z].t.some(i => G.own[i] === o && nb(i, 'bnv'));
  while (a > 0 && d > 0) { const ra = Array.from({ length: Math.min(3, a) }, d6).sort((x, y) => y - x), rd = Array.from({ length: Math.min(2, d) }, d6).sort((x, y) => y - x); if (bnv) rd[0]++; for (let k = 0; k < Math.min(ra.length, rd.length); k++) if (ra[k] > rd[k]) d--; else a--; }
  if (a) Fa(f).sq[z] = a; else delete Fa(f).sq[z]; if (d) Fa(o).sq[z] = d; else delete Fa(o).sq[z];
  G.navB = (G.navB || 0) + 1; const t = `Batalha naval em ${G.mz[z].n}: ${fname(f)} perde ${a0 - a} navio(s), ${fname(o)} perde ${d0 - d}.`; log(f, t); return t;
}
// navegar: a esquadra inteira de a vai para o mar vizinho b, uma vez por turno; inimigos em b combatem
function sqMove(f, a, b) {
  const F = Fa(f), n = sqN(f, a); F.sqMv = F.sqMv || {};
  if (!n || F.sqMv[a] === G.round) return 'Nenhuma esquadra pronta para navegar neste mar.';
  if (!G.mz[a].a.includes(b)) return 'Os navios só navegam para um mar vizinho.';
  delete F.sq[a]; F.sq[b] = (F.sq[b] || 0) + n; F.sqMv[b] = G.round;
  const out = [`${n} navio(s) de ${fname(f)} navegam para ${G.mz[b].n}.`];
  for (const o of G.order.filter(o => o !== f && real(o) && Fa(o).alive && !peace(f, o) && sqN(o, b)).sort((x, y) => sqN(y, b) - sqN(x, b))) if (sqN(f, b)) out.push(seaBattle(f, o, b));
  return out.join(' ');
}
// passo do caminho entre dois mares (busca em largura)
function zStep(a, b) { if (a === b) return null; const prev = new Map([[a, -1]]), q = [a]; for (let h = 0; h < q.length; h++) for (const y of G.mz[q[h]].a) if (!prev.has(y)) { prev.set(y, q[h]); if (y === b) { let s = y; while (prev.get(s) !== a) s = prev.get(s); return s; } q.push(y); } return null; }
// IA: junta a frota no mar onde mais costas inimigas encontram as suas; sem guerra, fica no mar de casa
function aiFleet(f) {
  const F = Fa(f); if (!esq(f) || !F.sq) return;
  const own = new Set(owned(f).flatMap(i => G.zc[i])); let tgt = null, sv = 0;
  for (const z of own) { const e = G.mz[z].t.filter(i => G.own[i] !== f && real(G.own[i]) && !peace(f, G.own[i])).length; if (e > sv) { sv = e; tgt = z; } }
  if (tgt == null) tgt = sqHome(f); if (tgt == null) return;
  for (const z of Object.keys(F.sq).map(Number)) {
    if ((F.sqMv || {})[z] === G.round || !sqN(f, z)) continue;
    // esquadra inimiga menor num mar vizinho: ataca
    const prey = G.mz[z].a.filter(y => sqFoe(f, y) && sqN(f, z) > 1.3 * sqFoe(f, y)).sort((a, b) => sqFoe(f, b) - sqFoe(f, a))[0];
    if (prey != null) { sqMove(f, z, prey); continue; }
    if (z === tgt) continue; const nx = zStep(z, tgt); if (nx == null || (sqFoe(f, nx) && sqFoe(f, nx) >= sqN(f, z) + sqN(f, nx))) continue; sqMove(f, z, nx); }
}
// probe: a IA avalia ataques antes de declarar campanha
// freio de ritmo: cada facção conquista no máximo cqMax territórios por turno (+1 com a doutrina militar)
const cqMax = f => Infinity; // v24: ataques ilimitados enquanto houver tropas (escolha do Flavio)
const openR = () => Math.min(8, Math.ceil(G.rounds / 15)); // D-18
const warOn = f => { const F = Fa(f); if (!F.camp) { F.camp = true; F.nC = (F.nC || 0) + 1; log(f, `${fname(f)} parte para o ataque.`); } }; // D-19: campanha automática no primeiro ataque do turno
const canAtk = (f, i, j, probe) => (probe || Fa(f).camp || f === G.player) && (!real(f) || Fa(f).cq < cqMax(f)) && G.own[i] === f && G.tr[i] > 1 && G.AZ[i].includes(j) && hostile(f, j) && seaOk(f, i, j) && !(G.round <= openR() && real(G.own[j]) && Fa(G.own[j]).capI === j) && !(G.nuk && !(f === G.player && !G.auto) && real(f) && nkDeter(f, G.own[j])); // D-18; v109: dissuasão nuclear contra a IA: capitais protegidas na abertura
// conjunto refeito quando a lista de tecnologias muda (push ou troca); a lista fica longa nos cenários modernos
const has = (f, k) => { const F = Fa(f), t = F && F.tech; if (!t) return false; if (F.tS !== t || F.tN !== t.length) { F.tS = t; F.tN = t.length; F.tSet = new Set(t); } return F.tSet.has(k); };
// nb: construção ativa (desativada por falta de ouro não conta); built: existe no território
const built = (i, k) => G.bld[i].includes(k);
const nb = (i, k) => built(i, k) && (!G.dis.size || !G.dis.has(i + ':' + k)) && !(G.spf && G.spf[i] && spOff(i, k));
const countB = (f, k) => owned(f).filter(i => nb(i, k)).length;
const coastal = i => G.A[i].some(j => isSea(i, j));
// zonas de recurso são economia, não legado
const legacy = f => 2 * (Fa(f).tech.length - (Fa(f).tech0 || 0)) + owned(f).reduce((s, i) => s + G.bld[i].reduce((t, k) => t + (STRUCT[k].lg || 0), 0), 0);
const minWin = () => Math.ceil(G.rounds / 3); // D-04: objetivo e legado só contam a partir daqui
const evRound = e => 1 + Math.round((e.t - 1) * G.rounds * .5 / G.sc.turns); // eventos espalhados pela 1ª metade da partida
const occupied = i => G.occ[i] > 0;
const settled = f => owned(f).filter(i => !occupied(i)); // territórios que produzem (D-05)
const sName = k => { const n = STRUCT[k].n; return typeof n === 'string' ? n : n[NG[G.era.cards]]; };
// parte 4: efeitos somados das construções ativas
const hasW = (f, k) => real(f) && owned(f).some(i => nb(i, k)); // maravilha do mundo em posse de f
const sumB = (f, p) => owned(f).reduce((s, i) => s + G.bld[i].reduce((t, k) => t + (nb(i, k) && STRUCT[k][p] || 0), 0), 0);
const tName = k => { const n = TK[k].n; return typeof n === 'string' ? n : n[NG[G.era.cards]]; };
const capOwner = i => G.order.find(f => Fa(f).capI === i && Fa(f).entered);
const capsHeld = f => G.order.filter(o => Fa(o).entered && G.own[Fa(o).capI] === f).length;
const tname = i => G.m.terr[i].n;
const fname = f => Fa(f).n;
const real = f => !!(Fa(f) && Fa(f).real);

function reinfOf(f) {
  const F = Fa(f), T = settled(f), oc = owned(f).length - T.length, parts = [];
  const pop = T.reduce((s, i) => s + G.lv[i], 0); // S-03: cada nível de povoamento conta
  let r = Math.max(3, Math.floor(pop / 3)); parts.push([`povoamento ${pop} ÷ 3 (mín. 3)${oc ? `, ${oc} ocupado(s) não contam` : ''}`, r]);
  const g = goods(f), sg = ['fer', 'cav'].filter(d => g.has(d)); if (sg.length) { r += sg.length; parts.push([sg.map(d => DEP[d].n).join(' e '), sg.length]); } // R-32, R-62
  const rf = sumB(f, 'rf'); if (rf) { r += rf; parts.push(['haras, academias e polvorinhos', rf]); }
  const q = countB(f, 'qua'); if (q) { r += q; parts.push([sName('qua'), q]); }
  if (has(f, 'log')) { r += 2; parts.push([tName('log'), 2]); }
  if (has(f, 'mrc')) { r += 2; parts.push([tName('mrc'), 2]); } // v96
  if (sworn(f)) { r += 1; parts.push(['Juramento à Sombra', 1]); } // v103
  if (G.sc.shadow && f === G.sc.shadow.f) { const k = Math.floor(G.own.filter((o, i) => o !== f && G.shd[i] && o !== 'off').length / 4); if (k) { r += k; parts.push(['Sombra sobre terras alheias', k]); } } // v97: a Sombra alimenta a Hoste
  G.regT.forEach((ts, k) => { if (ts.length && ts.every(i => G.own[i] === f)) { const b = Math.max(1, Math.round(ts.length * .5)); r += b; parts.push([G.m.regions[k], b]); } });
  const c = capsHeld(f); if (c) { r += c; parts.push(['capitais', c]); }
  if (F.ab === 'recrutador') { r += 2; parts.push(['Recrutador', 2]); }
  const lr = ldv(f, 'RF'); if (lr) { r += lr; parts.push([F.L, lr]); } // v40: LD-RF
  if (gov(f) === 'tri') { r += 1; parts.push([GOV.tri.n, 1]); }
  if (gov(f) === 'jun') { r += 2; parts.push([GOV.jun.n, 2]); } // G-107
  if (F.pan === 'grr') { r += 1; parts.push([PANT.grr.n, 1]); } // G-99
  if (gov(f) === 'rme') { const m = -Math.floor(r / 4); r += m; parts.push([GOV.rme.n, m]); }
  if (pol(f, 'mob')) { const m = Math.ceil(r / 2); r += m; parts.push([POL.mob.n, m]); } // G-117
  const cm = csBonus(f, 'mil'); if (cm) { r += cm; parts.push(['cidades-estado militares', cm]); } // DP-30
  if (f !== G.player && !G.auto) { const b = G.diff === 2 ? 2 : G.diff === 0 ? -1 : 0; if (b) { r = Math.max(2, r + b); parts.push(['dificuldade', b]); } }
  if (F.stab < 15) { r = Math.ceil(r / 2); parts.push(['instabilidade: metade', 0]); }
  return { r, parts };
}
const planesOf = f => (G.air ? (G.air.per ?? 1) * capsHeld(f) + countB(f, 'aer') + countB(f, 'bae') + countB(f, 'hng') + (armyOf(f).includes('pta') ? 1 : 0) : 0) + Fa(f).airX; // C-107, A-28
const navOf = f => { const F = Fa(f); return F.nav + (F.ab === 'almirante' ? 1 : 0) + countB(f, 'por') + (has(f, 'nav') ? 1 : 0) + (real(f) && has(f, 'oce') ? 1 : 0) + (real(f) && has(f, 'vap') ? 1 : 0) + sumB(f, 'nav') + ldv(f, 'NV') + (pol(f, 'cor') ? 1 : 0); }; // K-60
function objDone(f) {
  const F = Fa(f), o = F.obj;
  if (G.own[F.capI] !== f) return false;
  if (o.hold && !o.hold.every(n => G.own[G.ix[n]] === f)) return false;
  if (o.n && owned(f).length < o.n) return false;
  if (o.any && o.any.filter(i => G.own[i] === f).length < o.k) return false;
  return legacy(f) >= objLeg(); // D-02: a 2ª etapa do objetivo é desenvolver o império
}
const legWin = () => Math.round(G.len.leg * Math.min(2, Math.max(1, G.N / 30))); // mapas maiores pedem mais legado
const objLeg = () => Math.ceil(legWin() * .6); // v47: 60% do legado (era 50%)
const rlc = () => G.sc.relic || ['ᚱ', 'Runa Antiga', 'Runas Antigas']; // v110: nome e ícone dos territórios do objetivo
function objText(F) {
  const o = F.obj, p = [];
  if (o.txt) return o.txt;
  if (o.hold) p.push('Controle ' + o.hold.join(', '));
  if (o.n) p.push((p.length ? 'e ' : 'Controle ') + o.n + ' territórios');
  if (o.any) p.push('Reúna ' + o.k + ' dos ' + o.any.length + ' ' + rlc()[2] + ' (' + rlc()[0] + ')');
  return p.join(' ') + ', mantendo sua capital, por turnos seguidos.';
}
function objLines(f) {
  const F = Fa(f), o = F.obj, L = [[`Capital: ${F.cap}`, G.own[F.capI] === f]];
  (o.hold || []).forEach(n => L.push([n, G.own[G.ix[n]] === f]));
  if (o.n) { const c = owned(f).length; L.push([`${c}/${o.n} territórios`, c >= o.n]); }
  if (o.any) { const c = o.any.filter(i => G.own[i] === f).length; L.push([`${c}/${o.k} ${rlc()[2]}`, c >= o.k]); }
  L.push([`Desenvolvimento: ${legacy(f)}/${objLeg()} de legado`, legacy(f) >= objLeg()]);
  L.push([`Segurar por ${G.len.hold} turnos seguidos (${F.hold}/${G.len.hold})`, F.hold >= G.len.hold]);
  L.push([`Vitória liberada a partir da rodada ${minWin()}`, G.round >= minWin()]);
  return L;
}
// pontos ao fim das rodadas: quem mais cresceu, não quem começou maior
const score = f => { const F = Fa(f); return owned(f).length - (F.t0 || 0) + 2 * capsHeld(f) + 2 * (F.obj.hold || []).filter(n => G.own[G.ix[n]] === f).length + legacy(f); };
function log(f, msg) { G.logN = (G.logN || 0) + 1; G.log.unshift([f, msg, G.round]); if (G.log.length > 80) G.log.pop(); }

// ---------- governo: recursos e ações ----------
// ---------- parte 3: terreno, zonas, jazidas e povoamento (M-01 a M-10, M-20, M-21, Z-01 a Z-11, R-20 a R-62, S-02 a S-05) ----------
const zonesAt = i => G.bld[i].filter(k => STRUCT[k].z);
const zoneFree = i => G.lv[i] - zonesAt(i).length - G.q[i].filter(x => STRUCT[x.k].z).length;
function zoneOk(k, i) {
  const S = STRUCT[k];
  if (S.lv && G.lv[i] < S.lv) return false;
  if (S.coast) return coastal(i);
  if (!S.ter) return true;
  return S.ter.includes(G.ter[i]) || (S.rio && G.riv[i]) || (S.dz && G.dep[i].some(d => DEP[d].z === S.z));
}
// jazidas exploradas: a zona da jazida está ativa no território e ele não está ocupado
const known = (i, d) => !REVEAL[d] || !real(G.own[i]) || has(G.own[i], REVEAL[d]); // K-02, K-04, K-15
const worked = i => G.dep[i].filter(d => known(i, d) && G.bld[i].some(k => STRUCT[k].z === DEP[d].z && nb(i, k)));
// ---------- parte 5: rede de bens (L-01 a L-03, L-05, C-120 a C-122, C-126) ----------
// rede = capital + territórios seus ligados por estrada (os dois lados com estrada) ou entre portos e cais fluviais (C-141);
// a trilha (C-120) liga também os vizinhos por terra de quem está na rede.
const road = i => nb(i, 'tav') ? 5 : nb(i, 'frv') ? 3 : nb(i, 'pav') || nb(i, 'rdv') ? 2 : nb(i, 'est') ? 1 : 0;
function netOf(f) {
  const F = Fa(f), core = new Set(); if (!real(f) || G.own[F.capI] !== f) return { core, linked: core };
  const q = [F.capI]; core.add(F.capI);
  const port = i => nb(i, 'por') || nb(i, 'cfl'), ports = () => owned(f).filter(port);
  for (let h = 0; h < q.length; h++) {
    const i = q[h], nx = G.A[i].filter(j => G.own[j] === f && !isSea(i, j) && road(j) && (road(i) || i === F.capI));
    if (port(i)) nx.push(...ports());
    for (const j of nx) if (!core.has(j)) { core.add(j); q.push(j); }
  }
  const linked = new Set(core); core.forEach(i => G.A[i].forEach(j => { if (G.own[j] === f && !isSea(i, j)) linked.add(j); }));
  return { core, linked };
}
const goodsAt = T => { const s = new Set(); for (const i of T) if (!occupied(i)) { worked(i).forEach(d => s.add(d)); G.bld[i].forEach(k => { if (STRUCT[k].mk && nb(i, k)) s.add(STRUCT[k].mk); }); } return s; };
const goods = f => { const s = goodsAt(netOf(f).linked); if (real(f)) { routeGoods(f).forEach(d => s.add(d)); bought(f).forEach(d => s.add(d)); } return s; }; // T-21
const goodsAll = f => goodsAt(owned(f));
const luxOf = f => [...goods(f)].filter(d => DEP[d].lux).length;
function yieldOf(i, L) {
  const f = G.own[i], T = TERR[G.ter[i]], lv = G.lv[i], cap = real(f) && Fa(f).capI === i, LN = 'Porte: ' + (PORTE[2 * lv - 1] || '').toLowerCase();
  const y = { pre: 0, stab: 0, food: 0, prod: 0, gold: 0, sci: 0 }, A = (r, v, w) => { if (!v) return; y[r] += v; if (L) L.push([r, v, w]); };
  A('food', T.food, T.n); A('prod', T.prod, T.n); A('gold', T.gold, T.n);
  if (G.riv[i]) { A('food', 1, 'Rio'); A('gold', 1, 'Rio'); }
  if (coastal(i)) A('food', 1, 'Litoral');
  if (hasW(f, 'jar')) A('food', 1, 'Maravilha: ' + sName('jar'));
  if (cap) { A('prod', 2, 'Capital'); A('gold', 1, 'Capital'); }
  A('gold', (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0), LN); A('sci', (lv >= 3 ? 1 : 0) + (lv >= 4 ? 1 : 0), LN);
  if (subOf(i)) { const n = 'Porte: ' + pName(i).toLowerCase(); A('prod', 1, n); A('gold', 1, n); if (lv >= 4) A('sci', 1, n); }
  if (real(f)) A('gold', -jobless(i), 'Desemprego');
  if (G.shd[i] && G.sc.shadow && f !== G.sc.shadow.f && !sworn(f)) { A('food', -1, 'Sombra'); A('stab', -1, 'Sombra'); } // v97
  if (G.sc.seasons) { const se = season(); if (se.k === 'inv') { A('food', G.sc.seasons.cold.includes(G.ter[i]) ? -2 : -1, 'Inverno'); if (nb(i, 'cel')) A('gold', 1, 'Celeiro no inverno'); } else if (se.k === 'ver') A('food', 1, 'Verão'); } // v100
  if (G.fld && G.fld[i] > 0) A('food', -2, 'Alagado'); // v100
  for (const k of G.bld[i]) {
    const S = STRUCT[k], n = sName(k); if (!nb(i, k)) continue; if (S.sciLv) A('sci', lv, n + ' (pelo porte)'); if (real(f)) for (const t of TBY[k] || []) if (has(f, t.k)) A(t.by[1], t.by[2], n + ' · ' + tName(t.k)); /* v38: KN-01 a KN-20 */ if (!S.y) continue;
    if ((k === 'ztc' || k === 'zae') && real(f) && has(f, 'sat')) A('sci', 1, n + ' · ' + tName('sat')); // K-113
    for (const [r, v] of Object.entries(S.y)) A(r, v, n);
    if (k === 'mer' && real(f) && has(f, 'com')) A('gold', 1, n + ' · ' + tName('com'));
    if (k === 'ofi' && real(f) && has(f, 'gui')) A('prod', 1, n + ' · ' + tName('gui')); // K-39
    if (k === 'ofi' && pol(f, 'pro')) A('prod', 1, n + ' · ' + POL.pro.n); // G-24
    if (k === 'aca' && pol(f, 'esc')) A('sci', 1, n + ' · ' + POL.esc.n); // G-26
    if (['faz', 'agr', 'arz'].includes(k) && pol(f, 'agr')) A('food', 1, n + ' · ' + POL.agr.n);
    if (['faz', 'agr', 'arz'].includes(k) && pol(f, 'col')) A('prod', 1, n + ' · ' + POL.col.n); // G-112
    if (k === 'tem' && real(f)) { if (prin(i, 'tdv')) A('prod', 1, n + ' · ' + PRIN.tdv.n); if (prin(i, 'esg')) A('sci', 1, n + ' · ' + PRIN.esg.n); if (prin(i, 'prt')) A('food', 1, n + ' · ' + PRIN.prt.n); }
    if (k === 'tem' && gov(f) === 'teo') A('sci', 1, n + ' · ' + GOV.teo.n); // G-04
    if (k === 'uni' && real(f) && has(f, 'imp')) A('sci', 1, n + ' · ' + tName('imp')); // K-50
    if (k === 'agr' && G.riv[i]) A('food', 1, n + ' · rio');
    if (S.z) A(Object.keys(S.y)[0], Math.min(3, G.A[i].filter(j => G.own[j] === f && nb(j, k)).length), n + ' · vizinhas com o mesmo polo'); // polo
  }
  for (const d of worked(i)) for (const [r, v] of Object.entries(DEP[d].y)) A(r, v, 'Jazida: ' + DEP[d].n);
  const pn = real(f) && Fa(f).pan, pt = pn && 'Crença: ' + PANT[pn].n;
  if (pn === 'col' && G.riv[i]) A('food', 1, pt); if (pn === 'frj' && G.bld[i].includes('min')) A('prod', 1, pt); if (pn === 'mar' && coastal(i)) A('gold', 1, pt); // G-50
  if (pn === 'mtn' && 'mh'.includes(G.ter[i])) A('prod', 1, pt); if (pn === 'rio' && G.riv[i]) A('prod', 1, pt);
  A('prod', G.routes.filter(r => r.k === 'int' && r.b === i && rLive(r)).length, 'Rotas internas'); // T-01
  if (G.nat && G.nat.has(i)) { A('gold', 2, 'Maravilha natural'); A('pre', 1, 'Maravilha natural'); } // MC-07
  if (real(f)) for (const x of Fa(f).fx || []) { const w = '⚜ ' + Fa(f).L; if (x[0] === 'ED') A(x[2], x[3] * G.bld[i].filter(k => k === x[1] && nb(i, k)).length, w); else if (x[0] === 'TR' && x[1].includes(G.ter[i])) A(x[2], x[3], w); else if (x[0] === 'CP' && cap) A(x[1], x[2], w); } // v40: LD-ED, LD-TR, LD-CP
  if (y.gold > 0 && blk(i)) A('gold', -Math.ceil(y.gold / 2), 'Bloqueio naval'); // v89
  if (occupied(i)) for (const r of Object.keys(y)) A(r, Math.floor(y[r] / 2) - y[r], 'Ocupação (metade)');
  return y;
}
// ---------- v25: 8 portes, moradia e empregos ----------
const PORTE = [null, 'Aldeia', 'Povoado', 'Vila', 'Vila grande', 'Cidade', 'Cidade grande', 'Metrópole', 'Megalópole'];
const subOf = i => (G.sub && G.sub[i]) || 0;
const setSub = (i, v) => { if (!G.sub) G.sub = Array(G.N).fill(0); G.sub[i] = v; };
const porte = i => G.lv[i] ? 2 * G.lv[i] - 1 + subOf(i) : 0;
const pName = i => PORTE[porte(i)] || 'Ermo';
// moradia: quantos portes o território comporta (crescer exige moradia acima do porte atual)
function housing(i, L) {
  let h = 0; const A = (v, w) => { if (v) { h += v; if (L) L.push([v, w]); } };
  A(3, 'Base'); A({ p: 1, m: -1, d: -1, t: -1, w: -1 }[G.ter[i]] || 0, TERR[G.ter[i]].n); A(G.riv[i] ? 1 : 0, 'Rio'); A(coastal(i) ? 1 : 0, 'Litoral'); A(real(G.own[i]) && Fa(G.own[i]).capI === i ? 1 : 0, 'Capital');
  for (const [k, v] of [['aqu', 2], ['san', 2], ['hos', 1], ['cel', 1]]) if (nb(i, k)) A(v, sName(k));
  return h;
}
// empregos: serviços do nível, cada zona dá 2 e cada obra que rende dá 1
function jobs(i, L) {
  let j = 0; const A = (v, w) => { if (v) { j += v; if (L) L.push([v, w]); } };
  A(G.lv[i] + 1, 'Serviços do porte'); A(2 * zonesAt(i).length, 'Zonas'); A(G.bld[i].filter(k => !STRUCT[k].z && STRUCT[k].y && nb(i, k)).length, 'Obras que rendem');
  return j;
}
const jobless = i => Math.max(0, porte(i) - jobs(i));
const foodUse = i => 2 * G.lv[i] - 1 + subOf(i);
// livro-razão da região: cada ganho e perda com a causa; o líquido é o que chega ao império
let ledOpen = false; document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ledger')) ledOpen = e.target.open; if (e.target.classList && e.target.classList.contains('supd')) supOpen = e.target.open; }, true);
const RES_IC = { food: ['🍞', 'Comida'], prod: ['⚒', 'Produção'], gold: ['💰', 'Ouro'], sci: ['🔬', 'Saber'], pre: ['⭐', 'Prestígio'] };
function regionNet(i) {
  const L = [], y = yieldOf(i, L), f = G.own[i], cd = capDist(f)[i], c = corrupt(i, cd), lo = tStab(i, cd) < 30, net = { ...y };
  L.push(['food', -foodUse(i), 'Consumo da população']); net.food = y.food - foodUse(i);
  const p = prodOf(i); if (p !== y.prod) L.push(['prod', p - y.prod, 'Governador, obras e governo']); net.prod = p;
  for (const r of G.routes) if (r.k === 'sup' && (r.a === i || r.b === i)) { const v = supAmt(r); if (v) { const s = r.b === i ? v : -v; L.push([r.c, s, r.b === i ? 'Abastecimento de ' + tname(r.a) : 'Abastecimento para ' + tname(r.b)]); net[r.c] += s; } } // v35
  for (const r of ['gold', 'sci']) { const v = y[r] * (1 - c) * (lo ? .5 : 1); if (c && y[r]) L.push([r, -Math.round(y[r] * c * 10) / 10, `Corrupção (${Math.round(c * 100)}%, distância da capital)`]); if (lo && y[r]) L.push([r, -Math.round(y[r] * (1 - c) * 5) / 10, 'Estabilidade baixa (metade)']); net[r] = Math.round(v * 10) / 10; }
  return { L, net };
}
function ledgerHtml(i) {
  const { L, net } = regionNet(i), sg = v => (v > 0 ? '+' : '') + v;
  const rows = Object.keys(RES_IC).map(r => { const it = L.filter(x => x[0] === r); if (!it.length && !net[r]) return ''; return `<tr><td>${RES_IC[r][0]} ${RES_IC[r][1]}</td><td class="n"><b>${sg(net[r])}</b></td><td>${it.map(x => `<span class="${x[1] < 0 ? 'neg' : ''}">${sg(x[1])} ${esc(x[2])}</span>`).join(' · ') || '—'}</td></tr>`; }).join('');
  const HL = [], JL = [], hv = housing(i, HL), jv = jobs(i, JL), pp = porte(i);
  const gr = `<b>${pName(i)}</b> (porte ${pp} de 8). ` + (growMax(i) ? 'Porte máximo.' : `Comida ${G.food[i]}/${growNeed(i)} para virar ${PORTE[pp + 1].toLowerCase()}${growOk(i) ? '' : ' · falta ' + growWhy(i).join(' e ')}${net.food < 0 ? ' · passando fome' : ''}.`) +
    `<br>🏠 Moradia ${hv}: ${HL.map(x => (x[0] > 0 ? '+' : '') + x[0] + ' ' + esc(x[1])).join(' · ')}<br>🛠 Empregos ${jv} para ${pp}: ${JL.map(x => '+' + x[0] + ' ' + esc(x[1])).join(' · ')}${jobless(i) ? ` · <span class="neg">${jobless(i)} sem trabalho (−${jobless(i)} ouro)</span>` : ''}`;
  return `<details class="ledger" ${ledOpen ? 'open' : ''}><summary>Rendimento da região: 🍞 ${sg(net.food)} · ⚒ ${net.prod} · 💰 ${net.gold} · 🔬 ${net.sci}${net.pre ? ' · ⭐ ' + net.pre : ''}</summary><table>${rows}</table><p class="hint">${gr} <button class="mini" data-a="empire">Resumo do império</button></p></details>`;
}
// resumo do império: soma das regiões e os ajustes que valem para o império todo
function empireModal() {
  const f = G.player, T = settled(f), inc = income(f), sum = { food: 0, prod: 0, gold: 0, sci: 0, pre: 0 };
  const rows = T.map(i => { const { net } = regionNet(i); for (const r in sum) sum[r] += net[r] || 0; return [i, net]; }).sort((a, b) => b[1].gold + b[1].prod - a[1].gold - a[1].prod);
  const r1 = v => Math.round(v * 10) / 10, adj = (k, v) => `${r1(v - sum[k]) >= 0 ? '+' : ''}${r1(v - sum[k])}`;
  modal(`<h2>Resumo do império</h2><p class="hint">O império é a soma das regiões. Abaixo, o líquido de cada uma (já com consumo, corrupção e estabilidade) e, no fim, os ajustes que valem para o império todo: governo, felicidade, rotas, maravilhas e dificuldade.</p>
    <div class="techs"><table class="emp"><tr><th>Região</th><th>Porte</th><th>🍞</th><th>⚒</th><th>💰</th><th>🔬</th><th>⭐</th></tr>${rows.map(([i, n]) => `<tr><td><a href="#" data-a="goto" data-i="${i}">${esc(tname(i))}</a></td><td>${pName(i)}</td><td class="${n.food < 0 ? 'neg' : ''}">${n.food}</td><td>${n.prod}</td><td>${r1(n.gold)}</td><td>${r1(n.sci)}</td><td>${n.pre || ''}</td></tr>`).join('')}
    <tr class="tot"><td>Soma das regiões</td><td>${T.length} reg.</td><td>${sum.food}</td><td>${sum.prod}</td><td>${r1(sum.gold)}</td><td>${r1(sum.sci)}</td><td>${sum.pre}</td></tr>
    <tr><td>Ajustes do império</td><td></td><td></td><td></td><td>${adj('gold', inc.gold)}</td><td>${adj('sci', inc.sci)}</td><td>${adj('pre', inc.pre)}</td></tr>
    <tr class="tot"><td>Por turno</td><td></td><td></td><td></td><td>${inc.gold}</td><td>${inc.sci}</td><td>${inc.pre}</td></tr></table></div>`, [['Fechar']]);
}
const growNeed = i => Math.round((LEVEL[G.lv[i]].need || 160) * G.len.k / 2 * (1 - ldv(G.own[i], 'CR') / 100)); // v40: LD-CR
const growWhy = i => [housing(i) <= porte(i) && 'moradia (' + housing(i) + ' para porte ' + porte(i) + ')', jobless(i) > 0 && 'empregos (' + jobless(i) + ' sem trabalho)'].filter(Boolean);
const growOk = i => !growWhy(i).length;
const growMax = i => porte(i) >= 8;
function grow(f) {
  for (const i of settled(f)) {
    G.food[i] += yieldOf(i).food - foodUse(i) + supNet(i, 'food');
    if (G.food[i] < 0) { G.food[i] = 0; if (porte(i) > 1 && !nb(i, 'cel')) { if (subOf(i)) setSub(i, 0); else { G.lv[i]--; setSub(i, 1); } log(f, `Fome em ${tname(i)}: volta a ser ${pName(i).toLowerCase()}.`); } }
    else if (!growMax(i) && G.food[i] >= growNeed(i)) {
      if (growOk(i)) { G.food[i] -= growNeed(i); if (subOf(i)) { G.lv[i]++; setSub(i, 0); } else setSub(i, 1); log(f, `${tname(i)} cresce e vira ${pName(i).toLowerCase()}.`); }
      else G.food[i] = growNeed(i);
    }
  }
}
function income(f) {
  const F = Fa(f), T = settled(f);
  const diff = f !== G.player && !G.auto ? (G.diff === 2 ? 2 : G.diff === 0 ? -1 : 0) : 0;
  const cd = capDist(f), hm = hap(f) < 0 ? .9 : 1; // S-11: infelicidade tira 10%
  const y = T.reduce((s, i) => {
    const v = yieldOf(i), c = 1 - corrupt(i, cd[i]), lo = tStab(i, cd[i]) < 30 ? .5 : 1; // S-20, S-13
    s.gold += v.gold * c * lo; s.sci += v.sci * c * lo; s.pre += v.pre; s.stab += v.stab; return s;
  }, { gold: 0, sci: 0, pre: 0, stab: 0 });
  const gv = gov(f), gm = (gv === 'dem' ? 1.25 : gv === 'mcn' ? 1.15 : 1) * (pol(f, 'amb') ? .9 : 1) * (pol(f, 'our') ? 1.1 : 1) * (pol(f, 'ver') ? .95 : 1) * ({ soc: .9, jun: .9, sdm: 1.1 }[gv] || 1) * (pol(f, 'mob') ? .9 : 1), sm = (gv === 'dem' ? 1.25 : 1) * (gv === 'teo' ? .9 : 1) * (pol(f, 'inq') ? .9 : 1) * ({ soc: 1.1, sdm: 1.1, fun: .75, ddi: 1.2 }[gv] || 1) * (pol(f, 'lrl') ? .85 : 1); // parte 10; v85
  y.gold = Math.round(y.gold * hm * gm * (Fa(f).finT >= G.round ? .5 : 1) * (hasW(f, 'rmd') ? 1.1 : 1) * (G.crise && G.crise.k === 'pet' && G.crise.u >= G.round && !goods(f).has('pet') && !goods(f).has('cmb') ? .85 : 1) * (G.polLim >= G.round && polOf(f) * G.order.filter(o => Fa(o).alive).length > worldPol() ? .9 : 1)) + (gv === 'rep' ? countB(f, 'mer') : 0) - (pol(f, 'pao') ? owned(f).filter(i => G.lv[i] >= 3).length : 0) - (pol(f, 'bes') ? Math.floor(owned(f).length / 3) : 0); y.sci = Math.round(y.sci * hm * sm * (hasW(f, 'rmd') ? 1.1 : 1) * (has(f, 'ia') ? 1.2 : 1) * (gv === 'ppu' ? .85 : 1)); // E-32, C-215, G-09
  return {
    gold: Math.max(1, y.gold + diff + routeGold(f) + ldv(f, 'RT') * myRoutes(f).filter(r => rLive(r) && r.f !== r.o).length + ldv(f, 'OU', 'reg') * Math.floor(T.length / 2)), // v40: LD-RT, LD-OU
    sci: Math.round((1 + y.sci + routeSci(f)) * (hasW(f, 'obi') ? 1.25 : 1) * (has(f, 'cie') ? 1.1 : 1) * (1 + ldv(f, 'SB', 'all') / 100)), stab: y.stab,
    pre: y.pre + capsHeld(f) + countB(f, 'tem') + 2 * countB(f, 'mar') + (has(f, 'ret') ? 1 : 0) + (F.stab >= 70 ? 1 : 0) + (has(f, 'rad') ? countB(f, 'mid') : 0) - (gv === 'ppu' ? Math.floor(y.pre / 2) : 0) + ldv(f, 'PR', 'turn') + (gv === 'fun' ? countB(f, 'tem') : 0) + (pol(f, 'lrl') ? Math.floor(countB(f, 'tem') / 2) : 0),
  };
}
// ---------- parte 8: população e sociedade (S-10 a S-14, S-20 a S-22, S-24, S-26) ----------
// S-20: distância por terra até a capital (passos pelo mapa), usada na corrupção e na estabilidade local
function capDist(f) {
  const d = Array(G.N).fill(9), c = Fa(f).capI; if (c == null || G.own[c] !== f) return d;
  d[c] = 0; const q = [c];
  for (let h = 0; h < q.length; h++) for (const j of G.A[q[h]]) if (d[j] > d[q[h]] + 1) { d[j] = d[q[h]] + 1; q.push(j); }
  return d;
}
const corrupt = (i, d) => Math.min(.4, .05 * d * (gov(G.own[i]) === 'feu' ? 1.5 : gov(G.own[i]) === 'imp' ? .5 : 1)) * (pol(G.own[i], 'cen') ? .75 : 1) * (govrAt(i) === 'mag' ? (govrLv(i) > 1 ? 0 : .5) : 1) * (nb(i, 'tri') || road(i) ? .5 : 1); // S-20
// S-11: felicidade do império. Luxos, templos, arenas e festas sobem; cidades, cansaço de guerra e impostos descem
function hap(f) {
  const F = Fa(f); if (!F.real) return 0;
  return 2 * luxOf(f) + countB(f, 'tem') + countB(f, 'anf') + countB(f, 'tea') + 2 * countB(f, 'col') + (F.festT >= G.round ? 4 : 0) + (has(f, 'mis') ? 1 : 0)
    - owned(f).filter(i => G.lv[i] >= 3).length - Math.floor(F.ww * (1 - ldv(f, 'ES', 'ww') / 100) / (pol(f, 'ppg') ? 8 : 4)) - (F.taxT >= G.round ? 3 : 0) - (gov(f) === 'abs' ? 2 : 0) - (pol(f, 'csc') ? 1 : 0) + (pol(f, 'pao') ? 2 : 0) - (pol(f, 'our') ? 1 : 0) + (pol(f, 'tol') ? 1 : 0) - (F.refT >= G.round ? 2 : 0)
    + sumB(f, 'hp') + 2 * monoOf(f).length + (F.gamesT >= G.round ? 3 : 0) - (gov(f) === 'tcn' && !goods(f).has('bcs') ? 3 : 0) + classHap(f)
    + ({ soc: 2, sdm: 1, ddi: 3 }[gov(f)] || 0) + (pol(f, 'bes') ? 3 : 0) - (pol(f, 'col') ? 1 : 0) - (pol(f, 'mob') ? 2 : 0) + (pol(f, 'lrl') ? 1 : 0); // v85 // parte 12, S-23
}
// S-12: saúde do território. Abaixo de 0, chance de epidemia
const health = i => 2 + (G.riv[i] ? 1 : 0) + (coastal(i) ? 1 : 0) + 2 * ['aqu', 'san', 'hos'].filter(k => nb(i, k)).length - G.lv[i] - (G.bld[i].includes('min') ? 1 : 0) + (pol(G.own[i], 'amb') ? 1 : 0) + (prin(i, 'hos') ? 2 : 0) + hX(i);
// S-13: estabilidade local = do império, menos cultura estrangeira e distância; mais tribunal e guarnição
const tStab = (i, d) => { const f = G.own[i], F = Fa(f); return F.real ? F.stab - (G.cul[i] !== f ? (pol(f, 'tol') ? 5 : 15) : 0) - 3 * Math.max(0, d - 3) + (nb(i, 'tri') ? 15 : 0) + (G.tr[i] >= 3 ? 5 : 0) + (prin(i, 'dev') ? 5 : 0) + (govrAt(i) === 'pre' ? (govrLv(i) > 1 ? 20 : 15) : 0) + (nb(i, 'plc') ? 5 : 0) + (F.age === 'ouro' || F.age === 'heroica' ? 5 : 0) : 50; };
function society(f) {
  const F = Fa(f), d = capDist(f), h = hap(f);
  if (h < -10) F.stab = Math.max(0, F.stab - 3); // S-11
  for (const i of owned(f)) {
    // S-22: assimilação em 8 turnos; templo, monumento e escola aceleram
    if (G.cul[i] !== f) { G.asm[i] = (G.asm[i] || 0) + 1 + ['tem', 'mon', 'aca'].filter(k => nb(i, k)).length; if (G.asm[i] >= 8) { G.cul[i] = f; G.asm[i] = 0; log(f, `${tname(i)} adota a cultura de ${fname(f)}.`); } }
    // S-12: epidemia
    if (health(i) < 0 && rnd() < .1) { if (G.lv[i] > 1) G.lv[i]--; G.tr[i] = Math.max(1, G.tr[i] - 1); G.routes.forEach(r => { if (r.a === i || r.b === i) r.cutU = G.round + 3; }); log(f, `Epidemia em ${tname(i)}: perde população e tropas; quarentena corta as rotas dele por 3 turnos.`); } // E-20
  }
  // S-13: território com estabilidade local abaixo de 10 pode trocar de lado
  const bad = owned(f).filter(i => i !== F.capI && !nb(i, 'tri') && tStab(i, d[i]) < 10);
  if (bad.length && rnd() < .15) { const i = bad[Math.floor(rnd() * bad.length)]; G.own[i] = 'reb'; G.tr[i] = Math.max(2, G.tr[i]); G.rl[i] = 'Separatistas'; log(f, `${tname(i)} se separa de ${fname(f)}: estabilidade local baixa demais.`); }
  // S-21: migração. Império feliz atrai gente de vizinho infeliz
  if (h >= 6) for (const i of owned(f)) {
    if (G.lv[i] >= 4) continue;
    const j = G.A[i].find(j => real(G.own[j]) && G.own[j] !== f && G.lv[j] >= 2 && hap(G.own[j]) < 0);
    if (j != null && rnd() < .1) { G.lv[j]--; G.lv[i]++; log(f, `Migrantes de ${tname(j)} se mudam para ${tname(i)}.`); break; }
  }
}
// ---------- parte 10: governo, cultura e fé ----------
const gov = f => (Fa(f) && Fa(f).gov) || 'tri';
const pol = (f, k) => !!(Fa(f) && Fa(f).pol && Fa(f).pol.includes(k));
const civ = (f, k) => !!(Fa(f) && Fa(f).civ && Fa(f).civ.includes(k));
const anar = f => (Fa(f).anar || 0) >= G.round;
const wwCount = f => owned(f).reduce((s, i) => s + G.bld[i].filter(k => STRUCT[k].ww && nb(i, k)).length, 0);
// R-05 e G-40: cultura por turno
const cultureInc = f => anar(f) ? 0 : Math.round((1 + ['tem', 'mon', 'tea', 'anf', 'cat', 'mos'].reduce((s, k) => s + countB(f, k), 0) + 2 * countB(f, 'mar') + 2 * wwCount(f) + csBonus(f, 'cul') + sumB(f, 'cu') + (has(f, 'tv') ? countB(f, 'mid') : 0)) * (pol(f, 'mec') ? 1.25 : 1));
const civCost = c => Math.round(c.cost * G.len.k);
const civOk = (f, c) => !civ(f, c.k) && c.req.every(r => civ(f, r));
const slots = f => GOV[gov(f)].s;
const facFaith = f => { const c = Fa(f).capI; return c != null && G.own[c] === f ? G.fai[c] : null; };
const faithOf = i => G.fai[i] && G.faiths[G.fai[i]];
const prin = (i, p) => { const F = faithOf(i); return !!F && (F.a === p || F.b === p); };
function polFit(f) { // descarta políticas que não cabem nas vagas do governo
  const F = Fa(f), s = { ...slots(f) }; F.pol = (F.pol || []).filter(k => POL[k] && civ(f, POL[k].c) && s[POL[k].t] > 0 && s[POL[k].t]--);
}
const freeSlot = (f, t) => (slots(f)[t] || 0) - (Fa(f).pol || []).filter(k => POL[k].t === t).length;
function govAct(f, a, x, y) {
  const F = Fa(f);
  if (a === 'civ') {
    const c = CK[x]; if (!c || !civOk(f, c)) return 'Cívica indisponível.';
    if (F.cu < civCost(c)) return 'Cultura insuficiente.';
    F.cu -= civCost(c); F.civ.push(x); F.pfree = G.round; log(f, `${fname(f)} adota ${c.n}.`); gainCard(f); return '';
  }
  if (a === 'gov') {
    const g = GOV[x]; if (!g || !civ(f, g.c) || gov(f) === x) return 'Governo indisponível.';
    if (!spend(f)) return 'Sem pontos de ação.';
    const na = ldv(f, 'GV', 'anar'); F.gov = x; F.anar = na ? 0 : G.round + 2; F.pfree = G.round; polFit(f); log(f, `${fname(f)} adota ${g.n}: ${na ? 'sem anarquia, pelas reformas de ' + F.L : '2 turnos de anarquia, sem saber nem cultura'}.`); return '';
  }
  if (a === 'pol') {
    const p = POL[x]; if (!p || !civ(f, p.c)) return 'Política indisponível.';
    if (pol(f, x)) { F.pol = F.pol.filter(k => k !== x); return ''; }
    if (freeSlot(f, p.t) < 1) return `Sem vaga ${SLOTN[p.t]} livre no governo atual.`;
    if (F.pfree !== G.round && !spend(f)) return 'Trocar política fora do turno de uma cívica nova não é possível agora.';
    F.pol.push(x); return '';
  }
  if (a === 'pan') {
    if (F.pan) return 'O panteão já foi escolhido.';
    if (!has(f, 'mis') || F.cu < 10 || !PANT[x]) return 'Precisa de Misticismo e 10 de cultura.';
    F.cu -= 10; F.pan = x; log(f, `${fname(f)} adota o panteão: ${PANT[x].n}.`); return '';
  }
  if (a === 'fe') {
    if (G.faiths[f]) return 'Você já fundou uma fé.';
    if (!F.pan || F.cu < 30 || !countB(f, 'tem') || !countB(f, 'mos')) return 'Precisa de panteão, templo, mosteiro e 30 de cultura.';
    if (!PRIN[x] || PRIN[x].t !== 'f' || !PRIN[y] || PRIN[y].t !== 's') return 'Escolha um princípio de fundador e um de seguidor.';
    const used = Object.values(G.faiths).map(v => v.n), n = FAITH_N.find(n => !used.includes(n)); if (!n) return 'Não há mais fés a fundar.';
    F.cu -= 30; G.faiths[f] = { n, a: x, b: y, h: F.capI }; G.fai[F.capI] = f; era(f, 2, 'fundou uma fé'); log(f, `${fname(f)} funda a fé ${n}.`); return '';
  }
  return 'Ação desconhecida.';
}
function govTurn(f) {
  const F = Fa(f);
  F.cu += cultureInc(f); F.cuT = (F.cuT || 0) + cultureInc(f); // V-04
  if (gov(f) === 'mon') F.stab = Math.min(100, F.stab + 2);
  if (gov(f) === 'tri') F.gold = Math.max(0, F.gold - 1);
  if (gov(f) === 'mcn') F.stab = Math.min(100, F.stab + 2);
  if (gov(f) === 'oli' || gov(f) === 'jun') F.stab = Math.max(0, F.stab - 1);
  if (gov(f) === 'fun') F.stab = Math.min(100, F.stab + 2);
  if (pol(f, 'cul')) F.stab = Math.min(100, F.stab + 2);
  if (gov(f) === 'imp') F.gold = Math.max(0, F.gold - Math.floor(owned(f).length / 5));
  if (pol(f, 'obr')) F.gold = Math.max(0, F.gold - 2);
  if (pol(f, 'inq')) F.stab = Math.min(100, F.stab + 1);
  if (pol(f, 'agr')) F.pre = Math.max(0, F.pre - 1);
  if (F.pan === 'cmr') F.gold += myRoutes(f).filter(r => rLive(r)).length;
  if (F.pan === 'lar') F.stab = Math.min(100, F.stab + Math.floor(owned(f).length / 4));
  if ((gov(f) === 'dem' && G.round % 20 === 0 || gov(f) === 'ddi' && G.round % 10 === 0) && hap(f) < 0 && F.pol.length) { F.pol = []; log(f, `${fname(f)} perde ${gov(f) === 'ddi' ? 'o plebiscito' : 'a eleição'}: as políticas caem.`); } // G-08, G-111
  if (pol(f, 'per')) F.pre += countB(f, 'tem');
  agTurn(f); // v86
  if (G.spf) for (const i of owned(f)) if (G.spf[i] && G.spf[i].env >= G.round && G.tr[i] > 1) G.tr[i]--; // v87: suprimentos envenenados
  for (const i of owned(f)) { const g = govrAt(i), v = govrLv(i) > 1 ? 3 : 2; if (g === 'tes') F.gold += v; else if (g === 'eru' && !anar(f)) F.sci += v; else if (g === 'cmd' && govrLv(i) > 1 && G.round % 4 === 0) G.tr[i]++; } // F-03, F-06
  const fl = G.faiths[f];
  if (fl) { // G-53: difusão pela vizinhança e pelas rotas
    const fol = G.fai.filter(x => x === f).length;
    if (fl.a === 'diz') F.gold += Math.floor(fol / 3);
    if (fl.a === 'se') F.pre += 2;
    if (fl.a === 'esm') F.stab = Math.min(100, F.stab + Math.min(3, Math.floor(fol / 4)));
    if (fl.a === 'scr') F.sci += Math.floor(fol / 3);
    if (fl.a === 'rlq') F.cu += Math.floor(fol / 3);
    const shut = j => pol(G.own[j], 'inq') && G.fai[j] != null; // Inquisição: a fé de quem a usa não é trocada
    const ch = .08 * (fl.a === 'mis' ? 2 : 1);
    G.fai.forEach((x, i) => { if (x !== f) return; for (const j of G.A[i]) if (G.own[j] !== 'off' && G.fai[j] !== f && !shut(j) && rnd() < ch * (nb(j, 'tem') ? .5 : 1)) G.fai[j] = f; });
    for (const r of G.routes) if (rLive(r) && G.fai[r.a] === f && G.fai[r.b] !== f && !shut(r.b) && rnd() < ch) G.fai[r.b] = f;
  }
  faithResist(f); // v105 (V-07)
  if (G.sc.shadow) shadowTurn(f); // v97 (FN-02)
  if (G.sc.oath) oathTurn(f); // v103
  if (G.sc.heirs || G.sc.wed) houseTurn(f); // v99 (FN-03)
  if (G.sc.seasons) seasonTurn(f); // v100 (FN-03)
  // G-41: cultura muito maior puxa a lealdade de territórios vizinhos de outras facções
  const ci = cultureInc(f);
  for (const i of owned(f)) for (const j of G.A[i]) {
    const o = G.own[j]; if (!real(o) || o === f || allied(f, o) || Fa(o).capI === j || ci < 2 * cultureInc(o) + 2 || rnd() > .03) continue;
    if (G.cul[j] !== f) { G.cul[j] = f; G.asm[j] = 0; log(f, `A cultura de ${fname(f)} conquista o povo de ${tname(j)}.`); }
    else if (tStab(j, capDist(o)[j]) < 25 && G.lv[j] <= 2) { G.own[j] = f; G.tr[j] = Math.max(1, Math.ceil(G.tr[j] / 2)); remember(o, f, 'tomou nossa terra com cultura', -20); log(f, `${tname(j)} troca ${fname(o)} por ${fname(f)} sem guerra.`); checkRoutes(); }
    return;
  }
}
const POL_AI = { mil: ['csc', 'dis', 'pol', 'smp', 'cor', 'sin', 'mob'], eco: ['liv', 'est', 'pro', 'our', 'obr', 'ver', 'tar', 'col'], civ: ['esc', 'pao', 'mec', 'ppg', 'amb', 'cen', 'agr', 'bes', 'cul'], rel: ['per', 'tol', 'inq', 'lrl'] };
function aiGov(f) {
  const F = Fa(f);
  const wantFe = F.pan && !G.faiths[f] && countB(f, 'tem') && countB(f, 'mos'); // junta cultura para fundar a fé
  const c = !wantFe && CIVIC.filter(c => civOk(f, c) && F.cu >= civCost(c)).sort((a, b) => a.cost - b.cost)[0]; if (c) govAct(f, 'civ', c.k);
  const ok = GOV_RANK.filter(k => civ(f, GOV[k].c) && !((k === 'dem' || k === 'ddi') && hap(f) < 0)), id = F.ide || (F.ide = 'lvn'[Math.floor(rnd() * 3)]);
  const best = (ok.some(k => BLOC[k] === id) ? ok.filter(k => !BLOC[k] || BLOC[k] === id) : ok).pop(); // v85: bloco preferido
  if (best && best !== gov(f) && !anar(f) && F.pa > 1 && GOV_RANK.indexOf(best) > GOV_RANK.indexOf(gov(f)) + 1) govAct(f, 'gov', best);
  if (F.pfree === G.round || !F.pol.length) for (const t in slots(f)) for (const k of POL_AI[t]) if (!pol(f, k) && civ(f, POL[k].c) && freeSlot(f, t) > 0) { if (F.pfree !== G.round) F.pfree = G.round; govAct(f, 'pol', k); }
  if (!F.pan && has(f, 'mis') && F.cu >= 10) { const T = owned(f), n = g => T.filter(g).length; govAct(f, 'pan', n(i => G.riv[i]) * 2 >= T.length ? 'col' : n(i => 'mh'.includes(G.ter[i])) * 3 >= T.length ? 'mtn' : n(coastal) * 2 >= T.length ? 'mar' : ['lar', 'grr', 'cmr', 'frj', 'rio'][Math.floor(rnd() * 5)]); }
  if (F.pan && !G.faiths[f] && F.cu >= 30) { const pk = t => { const L = Object.keys(PRIN).filter(k => PRIN[k].t === t); return L[Math.floor(rnd() * L.length)]; }; govAct(f, 'fe', pk('f'), pk('s')); }
}
// v51 (UI-21): governo, políticas, cívicas e crenças em quatro abas. Cada opção diz o que faz, o que pede e por que está bloqueada
let gsub = 'gov', feA = '', feB = '';
function govModal() {
  const me = G.player, F = Fa(me), my = G.turnF === me, ci = cultureInc(me);
  const tabs = [['gov', '🏛 Governo'], ['pol', '📜 Políticas'], ['civ', '🎭 Cívicas'], ['fe', '🙏 Crenças']];
  const head = `<div class="stabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === gsub}" class="${k === gsub ? 'on' : ''}" data-a="gtab" data-k="${k}">${l}</button>`).join('')}</div>`;
  const eta = c => F.cu >= c ? 'cultura suficiente' : ci ? `faltam ${c - F.cu} 🎭, cerca de ${Math.ceil((c - F.cu) / ci)} turno(s)` : `faltam ${c - F.cu} 🎭; sem cultura por turno, construa templos ou teatros`;
  const slotTxt = s => Object.entries(s).map(([t, n]) => n + ' ' + SLOTN[t]).join(', ');
  const sec = (t, rows, empty) => `<h3>${t}</h3><div class="techs">${rows.join('') || `<p class="hint">${empty}</p>`}</div>`;
  let body = '';
  if (gsub === 'gov') {
    const num = () => { const a = income(me); return [a.gold, a.sci, cultureInc(me), hap(me)]; }, now = num();
    const cmp = k => { const g0 = F.gov; F.gov = k; const b = num(); F.gov = g0; return ['💰', '🔬', '🎭', '🙂'].map((ic, n) => b[n] - now[n] ? ic + ' ' + (b[n] > now[n] ? '+' : '') + (b[n] - now[n]) : '').filter(Boolean).join(' · '); };
    const cur = GOV[gov(me)], row = ([k, g]) => { const ok = civ(me, g.c), dis = !my ? 'Espere o seu turno.' : !ok ? `Exige a cívica ${CK[g.c].n}.` : F.pa < 1 ? 'Sem ações neste turno.' : '';
      const d = Object.keys({ ...cur.s, ...g.s }).map(t => [(g.s[t] || 0) - (cur.s[t] || 0), SLOTN[t]]).filter(x => x[0]).map(([n, t]) => (n > 0 ? '+' : '') + n + ' vaga ' + t).join(', ');
      return `<div class="tech ${ok ? '' : 'lock'}"><div><b>${esc(g.n)}</b> <span class="hint">vagas: ${slotTxt(g.s)}</span><p>${esc(g.fx)}</p><p class="hint">Em relação ao atual: ${d || 'mesmas vagas'}.${ok && cmp(k) ? ` Com o seu império de hoje, por turno: <b>${cmp(k)}</b>.` : ''}${ok ? '' : ` 🔒 Exige a cívica ${esc(CK[g.c].n)} (${civCost(CK[g.c])} 🎭).`}</p></div><button class="mini ${dis ? '' : 'pri'}" data-a="gv" data-o="gov" data-k="${k}" title="${esc(dis || 'Trocar de governo traz 2 turnos de anarquia, sem saber nem cultura.')}" ${dis ? 'disabled' : ''}>Adotar</button></div>`; };
    const all = Object.entries(GOV).filter(([k]) => k !== gov(me));
    body = `<div class="fic"><div class="fh2"><b>Governo atual: ${esc(cur.n)}</b><span class="hint">vagas de política: ${slotTxt(cur.s)}</span></div><p>${esc(cur.fx)}</p></div>
      <p class="hint">O governo define quantas políticas de cada tipo você pode usar e dá um bônus fixo. Trocar traz 2 turnos de anarquia (sem saber nem cultura), e as políticas que não couberem nas novas vagas saem.</p>` + sec('Você pode adotar', all.filter(([, g]) => civ(me, g.c)).map(row), 'Nenhum outro governo liberado ainda. Adote cívicas para liberar.') + sec('Ainda bloqueados', all.filter(([, g]) => !civ(me, g.c)).map(row), 'Todos os governos estão liberados.');
  } else if (gsub === 'pol') {
    const free = F.pfree === G.round;
    body = `<p class="hint">Políticas ocupam as vagas do governo (${esc(GOV[gov(me)].n)}: ${slotTxt(slots(me))}). ${free ? '<b class="ok">Trocas grátis neste turno</b>, porque você adotou uma cívica.' : 'Cada política nova custa 1 ação; no turno em que adota uma cívica, as trocas são grátis.'} Retirar é sempre grátis.</p>` + Object.keys(SLOTN).map(t => {
      const L = Object.entries(POL).filter(([, p]) => p.t === t), tot = slots(me)[t] || 0, fr = freeSlot(me, t);
      const rows = L.map(([k, p]) => { const on = pol(me, k), ok = civ(me, p.c), dis = !my ? 'Espere o seu turno.' : on ? '' : !ok ? `Exige a cívica ${CK[p.c].n}.` : fr < 1 ? `Sem vaga ${SLOTN[t]} livre: retire outra ou troque de governo.` : !free && F.pa < 1 ? 'Sem ações neste turno.' : '';
        return `<div class="tech ${on ? 'own' : ok ? '' : 'lock'}"><div><b>${esc(p.n)}</b><p>${esc(p.fx)}</p>${ok ? '' : `<p class="hint">🔒 Exige a cívica ${esc(CK[p.c].n)}.</p>`}</div><button class="mini ${on || dis ? '' : 'pri'}" data-a="gv" data-o="pol" data-k="${k}" title="${esc(dis)}" ${dis ? 'disabled' : ''}>${on ? 'Retirar' : 'Usar'}</button></div>`; });
      return `<h3>Vagas ${{ mil: 'militares', eco: 'econômicas', civ: 'civis', rel: 'religiosas' }[t]} <span class="hint">${tot - fr} de ${tot} em uso</span></h3><div class="techs">${rows.join('')}</div>`;
    }).join('');
  } else if (gsub === 'civ') {
    const row = c => { const own = civ(me, c.k), ok = civOk(me, c), cost = civCost(c), lib = [...Object.values(GOV).filter(g => g.c === c.k).map(g => 'governo ' + g.n), ...Object.values(POL).filter(p => p.c === c.k).map(p => 'política ' + p.n)], nx = CIVIC.filter(x => x.req.includes(c.k)).map(x => x.n);
      const dis = !my ? 'Espere o seu turno.' : !ok ? 'Exige ' + c.req.filter(r => !civ(me, r)).map(r => CK[r].n).join(' e ') + '.' : F.cu < cost ? 'Cultura insuficiente.' : '';
      return `<div class="tech ${own ? 'own' : ok ? '' : 'lock'}"><div><b>${esc(c.n)}</b> <span class="hint">${cost} 🎭${own ? '' : ok ? ' · ' + eta(cost) : ''}</span><p class="hint">Libera: ${esc(lib.join(', ') || 'nada direto')}.${nx.length ? ' Leva a: ' + esc(nx.join(', ')) + '.' : ''}${own || ok ? '' : ' 🔒 ' + esc(dis)}</p>${!own && ok ? `<p class="hint">${pbar(F.cu, cost)}</p>` : ''}</div>${own ? '<span class="ok">✓</span>' : `<button class="mini ${dis ? '' : 'pri'}" data-a="gv" data-o="civ" data-k="${c.k}" title="${esc(dis)}" ${dis ? 'disabled' : ''}>Adotar</button>`}</div>`; };
    const n = (F.civ || []).length;
    body = `<p class="hint">Cívicas se compram com cultura 🎭 e não gastam ação. Cada uma libera governos e políticas e abre o caminho para as seguintes. A cada 4 cívicas você ganha mais 1 governador (tem ${n}; próximo governador com ${4 * (Math.floor(n / 4) + 1)}).</p>` + sec('Prontas para adotar', CIVIC.filter(c => civOk(me, c)).map(row), 'Nenhuma disponível agora.') + sec('Mais adiante', CIVIC.filter(c => !civ(me, c.k) && !civOk(me, c)).map(row), 'Você já vê todas.') + sec('Já adotadas', CIVIC.filter(c => civ(me, c.k)).map(row), 'Nenhuma ainda.');
  } else {
    const fe = G.faiths[me], canP = my && has(me, 'mis') && F.cu >= 10, canF = my && F.cu >= 30 && countB(me, 'tem') && countB(me, 'mos');
    const pan = F.pan ? `<div class="fic"><div class="fh2"><b>Panteão: ${esc(PANT[F.pan].n)}</b></div><p>${esc(PANT[F.pan].fx)}</p></div>` : `<p class="hint">Primeiro passo da fé: escolha um panteão. Exige a tecnologia ${esc(tName('mis'))} ${has(me, 'mis') ? '✓' : '✗'} e 10 🎭 (${F.cu >= 10 ? '✓' : eta(10)}). A escolha é definitiva.</p><div class="techs">${Object.entries(PANT).map(([k, p]) => `<div class="tech"><div><b>${esc(p.n)}</b><p>${esc(p.fx)}</p></div><button class="mini ${canP ? 'pri' : ''}" data-a="gv" data-o="pan" data-k="${k}" ${canP ? '' : 'disabled'}>Escolher</button></div>`).join('')}</div>`;
    const pr = t => Object.entries(PRIN).filter(([, p]) => p.t === t);
    const fs = fe ? `<div class="fic"><div class="fh2"><b>Sua fé: ${esc(fe.n)}</b><span class="hint">${G.fai.filter(x => x === me).length} territórios seguem</span></div><p>${esc(PRIN[fe.a].n)}: ${esc(PRIN[fe.a].fx)}</p><p>${esc(PRIN[fe.b].n)}: ${esc(PRIN[fe.b].fx)}</p></div>`
      : F.pan ? `<h3>Fundar uma fé</h3><p class="hint">Exige ${esc(sName('tem'))} ${countB(me, 'tem') ? '✓' : '✗'}, ${esc(sName('mos'))} ${countB(me, 'mos') ? '✓' : '✗'} e 30 🎭 (${F.cu >= 30 ? '✓' : eta(30)}). Escolha um princípio de fundador (vale para você) e um de seguidor (vale em todo território que seguir a fé).</p>
        ${[['f', 'Princípio de fundador (vale para você)', feA, 'a'], ['s', 'Princípio de seguidor (vale em todo território que seguir a fé)', feB, 'b']].map(([t, h, sel, w]) => `<h3>${h}</h3><div class="techs">${pr(t).map(([k, p]) => `<div class="tech ${sel === k ? 'own' : ''}"><div><b>${esc(p.n)}</b><p>${esc(p.fx)}</p></div><button class="mini ${sel === k ? '' : 'pri'}" data-a="fesel" data-t="${w}" data-k="${k}" aria-pressed="${sel === k}">${sel === k ? '✓ Escolhido' : 'Escolher'}</button></div>`).join('')}</div>`).join('')}
        <div class="row end"><button class="mini pri" data-a="gv" data-o="fe" data-k="${feA}" data-y="${feB}" title="${canF ? feA && feB ? '' : 'Escolha um princípio de cada tipo.' : 'Falta templo, mosteiro ou cultura.'}" ${canF && feA && feB ? '' : 'disabled'}>Fundar a fé</button></div>` : '';
    const others = Object.entries(G.faiths).filter(([f]) => f !== me).map(([f, v]) => `${esc(v.n)} (${esc(fname(f))}, ${G.fai.filter(x => x === f).length} terr.)`).join(' · ');
    body = pan + fs + (others ? `<p class="hint">Outras fés no mundo: ${others}</p>` : '');
  }
  modal(`<h2>Governo, cultura e fé</h2><p class="hint">Cultura: <b>${F.cu} 🎭</b> (+${ci} por turno)${anar(me) ? ' · <b class="warn">anarquia</b>: sem saber nem cultura neste turno' : ''} · governo ${esc(GOV[gov(me)].n)} · ${(F.civ || []).length} cívicas · ${(F.pol || []).length} políticas em uso</p>${head}${body}`, [['Fechar']]);
}
// ---------- parte 11: personagens e eventos (F-01 a F-03, F-10 a F-16, F-30 a F-38, E-10 a E-13, E-20 a E-34) ----------
// F-02: sucessão nas monarquias (25 a 40 turnos) e eleição nas repúblicas (20); E-28: crise com estabilidade baixa
function succession(f) {
  const F = Fa(f); if (!F.ld) F.ld = { n: F.L, r: G.round, d: 25 + Math.floor(rnd() * 16) };
  const rep = ['rep', 'rme', 'dem'].includes(gov(f));
  if (G.round - F.ld.r < (rep ? 20 : F.ld.d)) return;
  F.ld.r = G.round; // v40: o líder escolhido na criação vale a partida toda
  if (!rep && F.stab < 30) { // E-28
    const T = owned(f).filter(i => i !== F.capI).sort(() => rnd() - .5).slice(0, Math.floor(owned(f).length / 4));
    T.forEach(i => { G.own[i] = 'reb'; G.tr[i] = Math.max(2, G.tr[i]); G.rl[i] = 'Pretendentes'; });
    if (T.length) { log(f, `Crise de sucessão em ${fname(f)}: ${T.length} território(s) apoiam um pretendente rival.`); checkRoutes(); }
  }
}
// F-03: governadores. 1 + 1 a cada 4 cívicas; ficam num território
// v81 (F-06, F-07): seis governadores; depois de GOVR_XP turnos no mesmo posto viram veteranos (3º texto). Trocar o tipo recomeça a contagem.
const GOVR = {
  int: ['Intendente', 'obras 25% mais rápidas', 'obras 40% mais rápidas'], pre: ['Prefeito', '+15 de estabilidade local', '+20 de estabilidade local'], tes: ['Tesoureiro', '+2 ouro por turno', '+3 ouro por turno'],
  cmd: ['Comandante', '+1 no maior dado de defesa do território', '+1 na defesa e +1 tropa a cada 4 turnos'], mag: ['Magistrado', 'corrupção do território pela metade', 'território sem corrupção'], eru: ['Erudito', '+2 saber por turno', '+3 saber por turno'],
};
const GOVR_XP = 8;
const govrLv = i => govrAt(i) ? (G.round - (G.gvr[i].r ?? -99) >= GOVR_XP ? 2 : 1) : 0;
const govrFx = i => { const k = govrAt(i); return k ? GOVR[k][govrLv(i)] : ''; };
const govrTip = k => GOVR[k][1] + '. Veterano depois de ' + GOVR_XP + ' turnos no posto: ' + GOVR[k][2] + '.';
const govrMax = f => 1 + Math.floor(((Fa(f).civ || []).length) / 4);
const govrAt = i => G.gvr[i] && G.own[i] === G.gvr[i].f ? G.gvr[i].k : null;
const govrN = f => Object.values(G.gvr).filter((g, n) => g.f === f).length;
function placeGovr(f, i, k) {
  if (G.own[i] !== f || !GOVR[k]) return 'Escolha um território seu.';
  if (!govrAt(i) && govrN(f) >= govrMax(f)) return `Limite de ${govrMax(f)} governador(es); adote mais cívicas.`;
  G.gvr[i] = { f, k, r: G.round }; log(f, `${fname(f)} nomeia ${GOVR[k][0].toLowerCase()} em ${tname(i)}.`); return '';
}
// F-10 a F-16: grandes figuras. Pontos vêm das zonas; quem chega primeiro ao custo leva, e o custo sobe para todos
const GF = {
  sci: { n: 'Grande cientista', b: ['aca', 'uni', 'obs', 'acd'], fx: 'termina a pesquisa atual' },
  eng: { n: 'Grande engenheiro', b: ['ofi', 'fun', 'min', 'frr', 'fab'], fx: 'faz 50% da primeira obra da fila mais cara' },
  mer: { n: 'Grande mercador', b: ['mer', 'por', 'ban', 'car'], fx: '+15 ouro e +1 rota permanente' },
  art: { n: 'Grande artista', b: ['tea', 'anf', 'mon'], fx: '+15 cultura' },
  gen: { n: 'Grande general', b: ['acm', 'qua'], fx: 'fica no território: +1 no ataque saindo dali e dos vizinhos' },
  adm: { n: 'Grande almirante', b: ['stl', 'arm'], fx: '+1 travessia permanente' },
  exp: { n: 'Grande explorador', b: [], fx: 'revela o mapa e dá +2 ouro por maravilha natural do mundo (modo Civilização)' },
  pro: { n: 'Grande profeta', b: ['tem', 'mos', 'cat'], fx: 'funda uma fé sem precisar de templo, mosteiro nem cultura, ou espalha a sua' },
};
const gfCost = t => Math.round((G.gfc[t] || 20) * G.len.k);
function figures(f) {
  const F = Fa(f); F.gp = F.gp || {}; F.gf = F.gf || [];
  for (const t in GF) {
    const p = GF[t].b.reduce((s, k) => s + countB(f, k), 0) + (t === 'gen' ? F.cq : 0) + (t === 'art' && pol(f, 'mec') ? 1 : 0);
    if (!p) continue; F.gp[t] = (F.gp[t] || 0) + p;
    if (F.gp[t] >= gfCost(t)) { F.gp[t] -= gfCost(t); G.gfc[t] = Math.round((G.gfc[t] || 20) * 1.5); F.gf.push(t); log(f, `${GF[t].n} surge em ${fname(f)}.`); if (f !== G.player || G.auto || t === 'gen') useFig(f, F.gf.length - 1); }
  }
}
function useFig(f, n) {
  const F = Fa(f), t = F.gf[n]; if (!t) return 'Figura inexistente.';
  if (t === 'sci') { if (!F.res) return 'Escolha uma pesquisa antes.'; F.sci = Math.max(F.sci, techCost(TK[F.res], f)); }
  else if (t === 'eng') { const q = owned(f).flatMap(i => G.q[i].map((x, m) => [i, m, pCost(f, x.k, i)])).sort((a, b) => b[2] - a[2])[0]; if (!q) return 'Não há obra na fila.'; G.q[q[0]][q[1]].p += Math.ceil(q[2] / 2); }
  else if (t === 'mer') { F.gold += 15; F.rtB = (F.rtB || 0) + 1; }
  else if (t === 'art') F.cu += 15;
  else if (t === 'gen') { const i = owned(f).filter(i => G.A[i].some(j => hostile(f, j))).sort((a, b) => G.tr[b] - G.tr[a])[0] ?? F.capI; G.genA[i] = f; log(f, `O grande general de ${fname(f)} assume em ${tname(i)}.`); }
  else if (t === 'adm') F.nav++;
  else if (t === 'exp') { if (f === G.player && G.seen) for (let i = 0; i < G.N; i++) G.seen.add(i); F.gold += 2 * (G.nat ? G.nat.size : 0); }
  else if (t === 'pro') {
    if (!G.faiths[f]) { const used = Object.values(G.faiths).map(v => v.n), nm = FAITH_N.find(n => !used.includes(n)); if (!nm) return 'Não há mais fés a fundar.'; if (!F.pan) F.pan = 'lar'; G.faiths[f] = { n: nm, a: 'diz', b: 'dev', h: F.capI }; G.fai[F.capI] = f; log(f, `O grande profeta de ${fname(f)} funda a fé ${nm}.`); era(f, 2, 'fundou uma fé'); }
    else owned(f).forEach(i => { G.fai[i] = f; G.A[i].forEach(j => { if (rnd() < .5 && G.own[j] !== 'off') G.fai[j] = f; }); });
  }
  F.gf.splice(n, 1); if (t !== 'gen') log(f, `${fname(f)} usa o ${GF[t].n.toLowerCase()}.`); return '';
}
const genBonus = (f, i) => [i, ...G.A[i]].some(j => G.genA[j] === f && G.own[j] === f) ? 1 : 0;
// F-30 a F-38: espionagem. 3 ouro por missão; desde a v86 só com um agente instalado no território (r = rede exigida)
const SPY = {
  ver: { n: 'Ver obras e tropas', r: 1, fx: 'mostra a fila e as tropas do alvo' },
  tec: { n: 'Roubar tecnologia', r: 2, fx: 'ganha uma tecnologia que o alvo tem (exige biblioteca ou universidade no território)' },
  sab: { n: 'Sabotar obra', r: 2, fx: 'a primeira obra da fila perde metade do progresso' },
  rot: { n: 'Sabotar rota', r: 2, fx: 'corta por 3 turnos as rotas que passam pelo território' },
  rev: { n: 'Fomentar revolta', r: 3, fx: '−15 de estabilidade; com estabilidade abaixo de 30, o território pode virar rebelde' },
  ppg: { n: 'Propaganda', r: 2, t: 'imp', fx: 'o povo do território passa a ter a sua cultura' },
  // v87 (F-50 a F-61): t = tecnologia, c = cívica exigida de quem espiona
  map: { n: 'Mapear defesas', r: 1, fx: 'mostra a defesa do território e dos vizinhos do mesmo dono' },
  int: { n: 'Interceptar planos', r: 2, t: 'imp', fx: 'mostra o próximo ataque que o dono planeja' },
  fal: { n: 'Falsificar moeda', r: 2, t: 'bnc', fx: 'o dono perde 10% do ouro guardado' },
  sub: { n: 'Subornar governador', r: 2, t: 'com', fx: 'o governador do território deixa o posto' },
  sdf: { n: 'Sabotar defesas', r: 2, fx: 'as obras de defesa do território não valem por 2 turnos' },
  gre: { n: 'Incitar greve', r: 2, c: 'c_ide', fx: 'o território produz a metade por 2 turnos' },
  vaz: { n: 'Vazamento', r: 2, t: 'net', fx: 'mostra onde estão todos os agentes do dono' },
  des: { n: 'Destruir estrutura', r: 3, t: 'pvr', fx: 'uma construção comum (não maravilha) do território é destruída' },
  dsc: { n: 'Desacreditar líder', r: 3, t: 'imp', fx: '−15 de opinião de todas as facções sobre o dono' },
  env: { n: 'Envenenar suprimentos', r: 3, t: 'qui', fx: 'o território perde 1 tropa por turno durante 2 turnos' },
  sba: { n: 'Sabotar base', r: 3, t: 'voo', fx: 'aeródromo, base aérea e silo do território param por 2 turnos' },
  cib: { n: 'Ciberataque', r: 3, t: 'cmp', fx: 'apagão: as construções com manutenção do território param por 3 turnos' },
  // v104 (FN-03): intriga de corte, só nos cenários de casas nobres (sc = campo do cenário)
  jur: { n: 'Comprar juramento', r: 2, sc: 'throne', fx: 'por 8 turnos a casa reconhece você para o Trono' },
  car: { n: 'Forjar carta', r: 2, sc: 'wed', fx: 'rompe o casamento ou a aliança da casa com outra, e as duas passam a se odiar' },
  vig: { n: 'Vigiar programa nuclear', r: 2, nk: 1, fx: 'descobre se o dono enriquece urânio em segredo; se sim, o mundo todo fica sabendo' }, // v109 (R-45)
  her: { n: 'Envenenar herdeiro', r: 3, sc: 'heirs', fx: 'o líder da casa morre e a sucessão começa (só na capital da casa)' },
};
// v87: efeitos que duram alguns turnos no território (greve, defesas, base, apagão, veneno)
const spf = i => (G.spf || (G.spf = {}))[i] || (G.spf[i] = {});
const spOff = (i, k) => { const s = G.spf && G.spf[i]; return !!s && (s.sdf >= G.round && !!STRUCT[k].def || s.sba >= G.round && ['aer', 'bae', 'sil'].includes(k) || s.cib >= G.round && !!STRUCT[k].up); };
const spyReq = (f, S) => S.nk && !G.nuk ? 'só com armas nucleares ligadas' : S.sc && !G.sc[S.sc] ? 'só em cenários de casas nobres' : S.t && !has(f, S.t) ? 'exige ' + tName(S.t) : S.c && !civ(f, S.c) ? 'exige ' + CK[S.c].n : '';
const spyDef = i => { const o = G.own[i]; return (pol(o, 'pol') ? 2 : 0) + (pol(o, 'sin') ? 2 : 0) + (nb(i, 'tri') ? 1 : 0) + (G.gvr[i] && govrAt(i) === 'pre' ? 1 : 0) + (nb(i, 'plc') ? 2 : 0) + ([i, ...G.A[i], ...G.A[i].flatMap(j => G.A[j])].some(j => G.own[j] === o && nb(j, 'cri')) ? 1 : 0); }; // F-37, C-152
// v86 (F-40 a F-48): agentes. Cada um vai a um território, monta uma rede de 1 a 3 pontos e faz missões que pedem rede
const agMax = f => has(f, 'esc') ? 1 + Math.floor((Fa(f).civ || []).length / 6) + (has(f, 'imp') ? 1 : 0) + Math.min(2, countB(f, 'agn')) : 0; // F-40, F-62, C-151
const AGL = ['novato', 'experiente', 'mestre'];
function agents(f) { const F = Fa(f); F.ags = F.ags || []; while (F.ags.length < agMax(f)) F.ags.push({ at: null, rdy: 0, em: 0, ok: F.ab === 'espiao' ? 2 : 0 }); return F.ags; }
const agLv = a => a.ok >= 5 ? 2 : a.ok >= 2 ? 1 : 0; // F-41
const agAt = (f, i) => (Fa(f).ags || []).find(a => a.at === i);
const agGrow = f => Fa(f).ab === 'espiao' ? 2 : 3; // turnos por ponto de rede
const agNet = (f, a) => !a || a.at == null || G.own[a.at] === f || G.round < a.rdy ? 0 : Math.min(3, 1 + a.em + Math.floor((G.round - a.rdy) / agGrow(f))); // F-42
function hops(a, b) { if (a == null || b == null) return 9; const d = { [a]: 0 }, q = [a]; for (let h = 0; h < q.length; h++) { if (q[h] === b) return d[b]; if (d[q[h]] >= 12) break; for (const j of G.A[q[h]]) if (d[j] == null) { d[j] = d[q[h]] + 1; q.push(j); } } return d[b] ?? 12; }
// F-46: contraespionagem. Agente em casa protege o território e os vizinhos do mesmo dono
const homeDef = i => { const o = G.own[i]; return real(o) && [i, ...G.A[i]].some(j => G.own[j] === o && agAt(o, j)) ? 2 : 0; };
function agSend(f, n, i) {
  const F = Fa(f), a = agents(f)[n], o = G.own[i];
  if (!a) return 'Agente inexistente.';
  if (o !== f && !real(o)) return 'Escolha um território seu ou de outra facção.';
  if (agAt(f, i)) return 'Já há um agente seu aí.';
  a.at = i; a.em = 0;
  if (o === f) { a.rdy = G.round; return `Agente protege ${tname(i)} e os vizinhos.`; }
  const em = pact(f, o, 'com') && i === Fa(o).capI ? 1 : 0, d = hops(F.capI, i); // F-43: acordo comercial vale como embaixada na capital
  a.em = em; a.rdy = G.round + (em ? 0 : Math.max(1, 1 + (d > 4 ? 1 : 0) + (d > 8 ? 1 : 0) - (F.ab === 'espiao' ? 1 : 0)));
  return em ? `Agente instalado na capital de ${fname(o)} pela embaixada, com rede 1.` : `Agente a caminho de ${tname(i)}: instala-se em ${a.rdy - G.round} turno(s).`;
}
// F-63: missão de contraespionagem. O agente em casa caça os agentes rivais no território e nos vizinhos
function agHunt(f, i) {
  const F = Fa(f), a = agAt(f, i); if (!a || G.own[i] !== f) return 'Ponha um agente seu neste território primeiro.';
  if (F.gold < 3) return 'Ouro insuficiente.';
  if (!spend(f, 'hunt' + i)) return 'Já houve uma caçada aqui neste turno.';
  F.gold -= 3; const got = [];
  for (const j of [i, ...G.A[i]]) if (G.own[j] === f) for (const x of G.order) { const b = x !== f && Fa(x).ags && agAt(x, j); if (b && rnd() < .5 + .1 * agLv(a)) { agBack(x, Fa(x).ags.indexOf(b)); b.ok = Fa(x).ab === 'espiao' ? 2 : 0; G.cb.add(f + '>' + x); remember(f, x, 'espião capturado', -20); got.push(fname(x) + ' em ' + tname(j)); } }
  if (got.length) { a.ok++; log(f, `${fname(f)} captura espiões: ${got.join(', ')}.`); return `Capturados: ${got.join(', ')}. Você ganha motivo de guerra contra eles.`; }
  return 'Nenhum espião rival encontrado por perto.';
}
const agBack = (f, n) => { const a = (Fa(f).ags || [])[n]; if (a) { a.at = null; a.em = 0; } return 'Agente de volta à reserva.'; };
// F-44: chances antes do clique
function spyOdds(f, i, k) {
  const a = agAt(f, i), S = SPY[k], o = G.own[i], net = agNet(f, a), lv = a ? agLv(a) : 0, tu = (Fa(o).tu || {})[f] >= G.round;
  const def = spyDef(i) + homeDef(i) + (tu ? 3 : 0), x = net - S.r;
  const caught = Math.max(3, Math.min(85, 5 + 8 * def + 6 * S.r - 7 * lv - (pol(f, 'sin') ? 8 : 0) - 5 * x));
  const fail = Math.max(0, Math.min(60, 25 - 10 * x - 5 * lv));
  return { ok: 100 - caught - fail, caught, fail, net, def, tu };
}
function agTurn(f) { // rede, custo e contraespionagem
  const F = Fa(f); if (!F.ags) return;
  for (const a of F.ags) if (a.at != null && (G.own[a.at] !== f && !real(G.own[a.at]))) agBack(f, F.ags.indexOf(a));
  const out = F.ags.filter(a => a.at != null).length; F.gold = Math.max(0, F.gold - out); // F-45: 1 ouro por agente em campo
  for (const a of F.ags) { if (a.at == null || G.own[a.at] !== f) continue;
    for (const j of [a.at, ...G.A[a.at]]) for (const x of G.order) { const b = x !== f && Fa(x).ags && agAt(x, j); if (b && G.own[j] === f && rnd() < .15) { const n = Fa(x).ags.indexOf(b); agBack(x, n); b.ok = Fa(x).ab === 'espiao' ? 2 : 0; remember(f, x, 'rede de espiões desmontada', -10); log(f, `${fname(f)} desmonta uma rede de espiões de ${fname(x)} em ${tname(j)}.`); } } }
}
function spy(f, i, k) {
  const F = Fa(f), o = G.own[i], S = SPY[k];
  if (!S || !real(o) || o === f) return 'Escolha um território de outra facção.';
  if (!has(f, 'esc')) return 'Espiões exigem Escrita.';
  if (spyReq(f, S)) return S.n + ': ' + spyReq(f, S) + '.';
  if (k === 'her' && i !== Fa(o).capI) return 'Envenenar herdeiro só na capital da casa.';
  if (k === 'tec' && !nb(i, 'aca') && !nb(i, 'uni')) return 'Roubar tecnologia exige biblioteca ou universidade no território.';
  const a = agAt(f, i); if (!a) return 'Envie um agente a este território primeiro.';
  if (G.round < a.rdy) return `O agente ainda se instala: faltam ${a.rdy - G.round} turno(s).`;
  if (agNet(f, a) < S.r) return `A missão pede rede ${S.r}; a sua aqui tem ${agNet(f, a)}.`;
  if (F.gold < 3) return 'Ouro insuficiente.';
  if (!spend(f, 'spy' + i)) return 'Já há uma missão de espionagem aqui neste turno.';
  F.gold -= 3;
  const P = spyOdds(f, i, k), x = rnd() * 100;
  if (x < P.caught) { // F-38, F-47: agente pego ou virado
    if (rnd() < .3) { Fa(o).tu = Fa(o).tu || {}; Fa(o).tu[f] = G.round + 5; log(o, `${fname(o)} vira um agente de ${fname(f)} em ${tname(i)}.`); return 'Seu agente foi virado: por 5 turnos o alvo vê as suas missões e pega os seus agentes com mais facilidade.'; }
    const em = pact(f, o, 'com'); remember(o, f, 'pegamos um espião seu', em ? -40 : -20); G.cb.add(o + '>' + f);
    if (em) G.pacts = G.pacts.filter(p => !(p.k === 'com' && tk(p.a, p.b) === tk(f, o)));
    agBack(f, F.ags.indexOf(a)); a.ok = F.ab === 'espiao' ? 2 : 0;
    log(f, `Espião de ${fname(f)} é pego em ${tname(i)}: ${fname(o)} ganha motivo de guerra${em ? ' e rompe o acordo comercial' : ''}.`); return 'Seu agente foi pego. Outro, novato, assume o posto na reserva.';
  }
  if (x < P.caught + P.fail) return 'A missão falhou, sem deixar rastro.';
  a.ok++;
  let r = 'Missão cumprida.';
  if (k === 'ver') r = `${tname(i)}: ${G.tr[i]} tropas · tropas ${armyOf(o).map(a => ARMY[a].n).join(', ') || 'milícia'} · fila ${G.q[i].map(x => sName(x.k)).join(', ') || 'vazia'}.`;
  else if (k === 'tec') { const t = Fa(o).tech.filter(t => !has(f, t)); if (!t.length) r = 'Nada de novo para roubar.'; else { const x = t[Math.floor(rnd() * t.length)]; F.tech.push(x); r = `Roubou ${tName(x)}.`; } }
  else if (k === 'sab') { const x = G.q[i][0]; if (x) { x.p = Math.floor(x.p / 2); r = `${sName(x.k)} perdeu metade do progresso.`; } else r = 'Não havia obra.'; }
  else if (k === 'rot') G.routes.forEach(x => { if (x.a === i || x.b === i) x.cutU = G.round + 3; });
  else if (k === 'rev') { Fa(o).stab = Math.max(0, Fa(o).stab - 15); if (Fa(o).stab < 30 && i !== Fa(o).capI && rnd() < .3) { G.own[i] = 'reb'; G.rl[i] = 'Revoltosos'; r = `${tname(i)} se revolta!`; checkRoutes(); } }
  else if (k === 'ppg') { G.cul[i] = f; G.asm[i] = 0; }
  else if (k === 'map') r = `Defesa: ${tname(i)} +${defBonus(i)}${G.A[i].filter(j => G.own[j] === o).map(j => ` · ${tname(j)} +${defBonus(j)}`).join('')}.`;
  else if (k === 'int') { const b = bestAttack(o, 1, true); r = b ? `${fname(o)} planeja atacar ${tname(b[1])} a partir de ${tname(b[0])}.` : `${fname(o)} não tem ataque à vista.`; }
  else if (k === 'fal') { const x = Math.floor(Fa(o).gold / 10); Fa(o).gold -= x; r = `${fname(o)} perde ${x} de ouro.`; }
  else if (k === 'sub') { if (govrAt(i)) { G.gvr[i] = null; r = 'O governador deixou o posto.'; } else r = 'Não havia governador.'; }
  else if (k === 'des') { const L = G.bld[i].filter(x => !STRUCT[x].wonder); if (!L.length) r = 'Não havia construção para destruir.'; else { const x = L[Math.floor(rnd() * L.length)]; G.bld[i].splice(G.bld[i].indexOf(x), 1); checkRoutes(); r = `${sName(x)} destruída.`; } }
  else if (k === 'dsc') { G.order.forEach(x => { if (x !== o && real(x) && Fa(x).alive) remember(x, o, 'escândalo do líder', -15); }); r = `O escândalo derruba a imagem de ${fname(o)}.`; }
  else if (k === 'gre' || k === 'sdf' || k === 'sba' || k === 'env') spf(i)[k] = G.round + 2;
  else if (k === 'cib') spf(i).cib = G.round + 3;
  else if (k === 'jur') { (Fa(o).jurB = Fa(o).jurB || {})[f] = G.round + 8; r = `${fname(o)} reconhece ${fname(f)} para o Trono até a rodada ${G.round + 8}.`; }
  else if (k === 'car') { const p = G.pacts.find(p => p.k === 'cas' && (p.a === o || p.b === o) && p.a !== f && p.b !== f), x = p ? (p.a === o ? p.b : p.a) : G.order.find(x => x !== o && x !== f && allied(o, x));
    if (!x) r = 'A casa não tinha casamento nem aliança com outra.'; else { G.pacts = G.pacts.filter(q => !(q.k === 'cas' && tk(q.a, q.b) === tk(o, x))); G.ally.delete(tk(o, x)); remember(o, x, 'carta insultuosa', -30); remember(x, o, 'carta insultuosa', -30); r = `Uma carta forjada separa ${fname(o)} e ${fname(x)}.`; log(o, `Uma carta insultuosa rompe os laços entre ${fname(o)} e ${fname(x)}.`); } }
  else if (k === 'vig') { const q = nkOf(o); if (q && q.sec) { nkFound(o, f); r = `${fname(o)} enriquece urânio em segredo. O mundo agora sabe.`; } else r = q ? `${fname(o)} tem programa público: ${q.p < NK.enr ? 'enriquecimento ' + q.p + '/' + NK.enr : q.w + ' ogiva(s)'}.` : `${fname(o)} não tem programa nuclear.`; }
  else if (k === 'her') { leaderDies(o, 'envenenado'); r = 'O veneno fez efeito.'; }
  else if (k === 'vaz') { const L = (Fa(o).ags || []).filter(a => a.at != null).map(a => tname(a.at)); r = L.length ? `Agentes de ${fname(o)}: ${L.join(', ')}.` : `${fname(o)} não tem agentes em campo.`; }
  log(f, `Espião de ${fname(f)} em ${tname(i)}: ${S.n.toLowerCase()}.`); return r;
}
// v86 (F-44, F-48): bloco de espionagem na aba Fronteiras
function agHtml(i) {
  const me = G.player, o = G.own[i], A = agents(me), a = agAt(me, i), n = A.findIndex(x => x.at == null);
  if (o === me) return a ? `<p class="hint">🕵 Um agente seu protege este território e os vizinhos. <button class="mini pri" data-a="agh" data-i="${i}" ${Fa(me).gold >= 3 ? '' : 'disabled'} title="Chance de capturar cada agente rival aqui e nos vizinhos: ${50 + 10 * agLv(a)}%">Caçar espiões (3💰)</button> <button class="mini" data-a="agr" data-n="${A.indexOf(a)}">Chamar de volta</button></p>` : n >= 0 ? `<p class="hint">🕵 <button class="mini" data-a="ags" data-n="${n}" data-i="${i}">Proteger com agente</button> +2 contra espiões aqui e nos vizinhos (1💰 por turno)</p>` : '';
  if (!a) return `<p class="hint">🕵 Espionagem: ${n >= 0 ? `<button class="mini pri" data-a="ags" data-n="${n}" data-i="${i}">Enviar agente</button> chega em ${pact(me, o, 'com') && i === Fa(o).capI ? '0 turno (embaixada)' : Math.max(1, 1 + (hops(Fa(me).capI, i) > 4 ? 1 : 0) + (hops(Fa(me).capI, i) > 8 ? 1 : 0) - (Fa(me).ab === 'espiao' ? 1 : 0)) + ' turno(s)'} · 1💰 por turno` : 'todos os seus agentes estão em campo; chame um de volta em Personagens, Espiões.'}</p>`;
  if (G.round < a.rdy) return `<p class="hint">🕵 Seu agente ${AGL[agLv(a)]} se instala aqui: faltam ${a.rdy - G.round} turno(s). <button class="mini" data-a="agr" data-n="${A.indexOf(a)}">Chamar de volta</button></p>`;
  const net = agNet(me, a), lock = Object.values(SPY).filter(s => spyReq(me, s) && !(s.sc && !G.sc[s.sc]) && !(s.nk && !G.nuk)).length, off = [], btn = Object.entries(SPY).filter(([, s]) => !spyReq(me, s)).map(([k, s]) => { const P = spyOdds(me, i, k), why = net < s.r ? `pede rede ${s.r}` : Fa(me).gold < 3 ? 'ouro insuficiente' : k === 'tec' && !nb(i, 'aca') && !nb(i, 'uni') ? 'sem biblioteca ou universidade aqui' : '';
    const b = `<button class="mini" data-a="spy" data-i="${i}" data-k="${k}" title="${esc(s.fx)}${why ? ' · ' + why : ''}" ${why ? 'disabled' : ''}>${s.n} <span class="hint">${why ? why : P.ok + '% · pego ' + P.caught + '%'}</span></button>`;
    if (why) { off.push(b); return ''; } return b; }).filter(Boolean).join(' ');
  const P = spyOdds(me, i, 'ver');
  return `<p class="hint">🕵 Agente ${AGL[agLv(a)]} · rede ${net}/3${net < 3 ? ' (+1 a cada ' + agGrow(me) + ' turnos)' : ''} · defesa do alvo ${P.def}${P.tu ? ' (o alvo virou um agente seu e vê as suas missões)' : ''} · 3💰 por missão <button class="mini" data-a="agr" data-n="${A.indexOf(a)}">Chamar de volta</button></p><p class="hint">${btn || 'Nenhuma missão possível agora.'}</p>${off.length ? `<details class="hint"><summary>${off.length} missão(ões) indisponível(is) agora</summary>${off.join(' ')}</details>` : ''}${lock ? `<p class="hint">Mais ${lock} missão(ões) chegam com novas tecnologias e cívicas.</p>` : ''}<p class="hint">A porcentagem é a chance de sucesso; o resto se divide entre falhar sem rastro e o agente ser pego (perdido, e o alvo ganha motivo de guerra) ou virado.</p>`;
}
// E-10 a E-13: pontos de era por marcos; a cada quarto da partida, era de ouro, sombria ou heroica
function era(f, n, why) { const F = Fa(f); if (!F.real) return; F.ep = (F.ep || 0) + n; if (f === G.player && !G.auto) log(f, `Marco: ${why} (+${n} de era).`); }
const ageLen = () => Math.max(10, Math.round(G.rounds / 4));
function ageCheck() {
  if (G.round % ageLen()) return;
  for (const f of G.order) {
    const F = Fa(f); if (!F.alive || !F.entered) continue;
    const ep = F.ep || 0, prev = F.age;
    F.age = ep >= 6 ? (prev === 'sombria' ? 'heroica' : 'ouro') : ep <= 1 ? 'sombria' : null; F.ep = 0;
    if (F.age === 'sombria') F.stab = Math.max(0, F.stab - 10);
    if (F.age) log(f, `${fname(f)} entra numa era ${F.age === 'ouro' ? 'de ouro' : F.age}.`);
  }
}
const agePA = f => ({ ouro: 1, heroica: 2 }[Fa(f).age] || 0);
// E-20 a E-34: eventos com chance por turno; os com escolha vão para o jogador num quadro
const nomadOk = () => eraLv() <= 2;
function events(f) {
  const F = Fa(f), T = owned(f); if (!T.length || G.round < 3 || rnd() > .16) return; // v80: as duas primeiras rodadas ficam sem evento, para a partida começar calma
  const pick = a => a[Math.floor(rnd() * a.length)];
  const ev = [];
  const riv = T.filter(i => G.riv[i]), mt = T.filter(i => 'mh'.includes(G.ter[i]) && G.bld[i].some(k => !STRUCT[k].wonder && !STRUCT[k].z)), gar = T.filter(i => nb(i, 'gar'));
  ev.push('seca', 'saf', 'jaz', 'com');
  if (epiT(f) != null) ev.push('epi');
  if (incT(f) != null) ev.push('inc');
  if (herT(f).length >= 2) ev.push('her');
  if (eraLv() >= 4 && T.some(i => G.lv[i] >= 3)) ev.push('gre');
  if (embO(f)) ev.push('emb');
  if (T.some(coastal) && navOf(f) < 2) ev.push('pir');
  if (eraLv() >= 4 && hap(f) < 0 && countB(f, 'uni')) ev.push('fug');
  if (riv.length) ev.push('inun');
  if (mt.length) ev.push('terr');
  if (gar.length) ev.push('ouro');
  if (hap(f) < -5) ev.push('camp');
  if (T.some(i => nb(i, 'aca') || nb(i, 'uni'))) ev.push('inv');
  if (countB(f, 'tea') || countB(f, 'anf')) ev.push('mec');
  if (eraLv() >= 4 && !countB(f, 'ban')) ev.push('fin');
  if (G.order.some(o => o !== f && Fa(o).alive && Fa(o).ww >= 5 && T.some(i => G.A[i].some(j => G.own[j] === o)))) ev.push('mig');
  const st = G.own.map((o, j) => j).filter(j => G.own[j] === 'neu' && 'de'.includes(G.ter[j]) && G.A[j].some(i => G.own[i] === f));
  if (nomadOk() && st.length) ev.push('nom');
  const fl = G.faiths[f]; if (fl && G.fai.filter(x => x === f).length >= 12) ev.push('cis');
  const e = pick(ev);
  if (e === 'seca') { const i = pick(T); const w = G.bld[i].find(k => nb(i, k) && STRUCT[k].dry); if (!nb(i, 'cel') && !w) { G.food[i] = Math.max(0, G.food[i] - 10); log(f, `Seca em ${tname(i)}: o estoque de comida cai. Um celeiro, poço, açude ou reservatório teria evitado.`); } else log(f, `Seca em ${tname(i)}, mas ${w ? sName(w).toLowerCase() : 'o celeiro'} segura a fome.`); }
  else if (e === 'inun') { const i = pick(riv); if (nb(i, 'rep')) { log(f, `O rio sobe em ${tname(i)}, mas a represa segura a enchente.`); } else { const k = ['faz', 'agr', 'arz'].find(k => G.bld[i].includes(k)); if (k) G.bld[i].splice(G.bld[i].indexOf(k), 1); G.food[i] += 10; log(f, `Enchente em ${tname(i)}${k ? ': ' + sName(k) + ' destruída' : ''}, mas o solo fica fértil (+10 comida). Uma represa evita a perda.`); } }
  else if (e === 'terr') { const i = pick(mt), ks = G.bld[i].filter(k => !STRUCT[k].wonder && !STRUCT[k].z), k = pick(ks); G.bld[i].splice(G.bld[i].indexOf(k), 1); log(f, `Terremoto em ${tname(i)} destrói ${sName(k)}.`); }
  else if (e === 'ouro') { const i = pick(gar); if (G.lv[i] < 4) G.lv[i]++; F.gold += 5; F.stab = Math.max(0, F.stab - 5); log(f, `Corrida do ouro em ${tname(i)}: gente e ouro chegam, e a ordem sofre.`); }
  else if (e === 'inv') { if (F.res) { F.sci += Math.ceil(techCost(TK[F.res], f) / 2); log(f, `Invenção inesperada em ${fname(f)} adianta a pesquisa.`); } }
  else if (e === 'mec') { F.gp = F.gp || {}; F.gp.art = (F.gp.art || 0) + 10; log(f, `Um mecenas apoia os artistas de ${fname(f)}.`); }
  else if (e === 'nom') { const j = pick(st); G.own[j] = 'reb'; G.tr[j] = 6 + Math.floor(rnd() * 5); G.rl[j] = 'Horda nômade'; log(f, `Uma horda nômade surge em ${tname(j)}, na fronteira de ${fname(f)}!`); }
  else if (e === 'cis') { const out = G.fai.map((x, i) => i).filter(i => G.fai[i] === f && G.own[i] !== f); out.forEach(i => { if (rnd() < .5) G.fai[i] = null; }); fl.b = pick(Object.keys(PRIN).filter(k => PRIN[k].t === 's')); log(f, `Cisma na fé ${fl.n}: parte dos fiéis de fora se afasta, e a reforma adota ${PRIN[fl.b].n}.`); }
  else if (CHOICE[e]) choice(f, e);
}
const CHOICE = {
  camp: { n: 'Revolta camponesa', d: 'O povo infeliz pega em armas.', o: [['Ceder', 'sem impostos por 5 turnos e +10 de estabilidade', f => { Fa(f).taxT = -1; Fa(f).noTax = G.round + 5; Fa(f).stab = Math.min(100, Fa(f).stab + 10); }], ['Reprimir', '−10 de estabilidade e um território pode virar rebelde', f => { const F = Fa(f); F.stab = Math.max(0, F.stab - 10); const T = owned(f).filter(i => i !== F.capI); if (T.length && rnd() < .5) { const i = T[Math.floor(rnd() * T.length)]; G.own[i] = 'reb'; G.tr[i] = Math.max(2, G.tr[i]); G.rl[i] = 'Camponeses'; checkRoutes(); } }]] },
  mig: { n: 'Migração em massa', d: 'Refugiados de uma guerra vizinha pedem abrigo.', o: [['Acolher', '+1 nível num território de fronteira e −2 de felicidade por 5 turnos', f => { const i = owned(f).filter(i => G.lv[i] < 4)[0]; if (i != null) G.lv[i]++; Fa(f).refT = G.round + 5; }], ['Fechar a fronteira', '−10 de relação com os vizinhos em guerra', f => G.order.forEach(o => { if (o !== f && Fa(o).ww >= 5) remember(o, f, 'fechou a fronteira aos nossos', -10); })]] },
};
// v80 (E-50 a E-60): eventos com escolha. A IA fica com a primeira opção; opção paga sem ouro cai na segunda.
const payG = (f, n) => { const F = Fa(f); if (F.gold < n) return false; F.gold -= n; return true; };
const epiT = f => owned(f).filter(i => G.lv[i] >= 2 && !nb(i, 'hos') && !nb(i, 'san')).sort((a, b) => G.lv[b] - G.lv[a])[0];
const incKs = i => G.bld[i].filter(k => !STRUCT[k].wonder && !STRUCT[k].z);
const incT = f => owned(f).filter(i => G.lv[i] >= 2 && !nb(i, 'aqu') && incKs(i).length).sort((a, b) => G.lv[b] - G.lv[a])[0];
const embO = f => G.order.filter(o => o !== f && Fa(o).alive && Fa(o).entered && !allied(f, o)).sort((a, b) => power(b) - power(a))[0];
const herT = f => { const x = facFaith(f); return x == null ? [] : owned(f).filter(i => G.fai[i] === x && i !== Fa(f).capI); };
const stabAdd = (f, n) => { const F = Fa(f); F.stab = Math.max(0, Math.min(100, F.stab + n)); };
Object.assign(CHOICE, {
  epi: { n: 'Epidemia', d: f => 'A doença se espalha em ' + (epiT(f) != null ? tname(epiT(f)) : 'uma cidade') + ', que não tem hospital nem saneamento. Uma dessas obras teria evitado.', o: [
    ['Quarentena', '−6 de ouro e a cidade se salva (sem ouro, vale a outra opção)', f => { if (!payG(f, 6)) CHOICE.epi.o[1][2](f); }],
    ['Deixar correr', 'a cidade perde um porte e o império perde 3 de estabilidade', f => { const i = epiT(f); if (i != null && porte(i) > 1) { if (subOf(i)) setSub(i, 0); else { G.lv[i]--; setSub(i, 1); } } stabAdd(f, -3); }]] },
  inc: { n: 'Grande incêndio', d: f => 'O fogo toma um bairro de ' + (incT(f) != null ? tname(incT(f)) : 'uma cidade') + ', que não tem aqueduto. Um aqueduto teria evitado.', o: [
    ['Reconstruir', '−8 de ouro e nada se perde (sem ouro, vale a outra opção)', f => { if (!payG(f, 8)) CHOICE.inc.o[1][2](f); }],
    ['Deixar queimar', 'uma construção da cidade é destruída', f => { const i = incT(f); if (i == null) return; const ks = incKs(i), k = ks[Math.floor(rnd() * ks.length)]; G.bld[i].splice(G.bld[i].indexOf(k), 1); log(f, 'O incêndio em ' + tname(i) + ' destrói ' + sName(k) + '.'); }]] },
  saf: { n: 'Safra recorde', d: 'Os celeiros não dão conta da colheita deste ano.', o: [
    ['Estocar', '+5 de comida em cada território', f => settled(f).forEach(i => { G.food[i] += 5; })],
    ['Vender', '+2 de ouro por território (até 20)', f => { Fa(f).gold += Math.min(20, 2 * settled(f).length); }]] },
  jaz: { n: 'Descoberta de jazida', d: 'Mineiros acham um veio raro nas suas terras.', o: [
    ['Explorar', '+10 de ouro', f => { Fa(f).gold += 10; }],
    ['Estudar', '+8 de saber', f => { Fa(f).sci += 8; }]] },
  her: { n: 'Heresia', d: 'Um pregador contesta a fé do império e junta seguidores.', o: [
    ['Tolerar', '+8 de cultura e −5 de estabilidade', f => { Fa(f).cu = (Fa(f).cu || 0) + 8; stabAdd(f, -5); }],
    ['Reprimir', '+3 de estabilidade; um território seu deixa a fé', f => { stabAdd(f, 3); const i = herT(f)[0]; if (i != null) G.fai[i] = null; }]] },
  gre: { n: 'Greve', d: 'Os trabalhadores das cidades cruzam os braços.', o: [
    ['Negociar', '−8 de ouro e +5 de estabilidade (sem ouro, vale a outra opção)', f => { if (payG(f, 8)) stabAdd(f, 5); else CHOICE.gre.o[1][2](f); }],
    ['Reprimir', '−8 de estabilidade', f => stabAdd(f, -8)]] },
  com: { n: 'Cometa', d: 'Uma estrela de cauda cruza o céu por várias noites.', o: [
    ['Festejar o presságio', '+5 de estabilidade', f => stabAdd(f, 5)],
    ['Estudar o céu', '+8 de saber e −3 de estabilidade', f => { Fa(f).sci += 8; stabAdd(f, -3); }]] },
  emb: { n: 'Embaixada estrangeira', d: f => 'Enviados de ' + (embO(f) ? fname(embO(f)) : 'uma potência vizinha') + ' pedem audiência.', o: [
    ['Receber com honras', '−5 de ouro e +15 de relação com ela (sem ouro, vale a outra opção)', f => { const o = embO(f); if (!payG(f, 5)) return CHOICE.emb.o[1][2](f); if (o) remember(o, f, 'recebeu bem nossos enviados', 15); }],
    ['Recusar', '+2 de prestígio e −10 de relação com ela', f => { const o = embO(f); Fa(f).pre += 2; if (o) remember(o, f, 'recusou nossos enviados', -10); }]] },
  pir: { n: 'Pirataria', d: 'Piratas rondam o seu litoral. Com 2 ou mais travessias marítimas por turno (porto, estaleiro), eles não aparecem.', o: [
    ['Pagar o resgate', '−8 de ouro (sem ouro, vale a outra opção)', f => { if (!payG(f, 8)) CHOICE.pir.o[1][2](f); }],
    ['Caçar os piratas', 'metade de chance de +8 de ouro e +2 de prestígio; senão, −6 de estabilidade', f => { if (rnd() < .5) { Fa(f).gold += 8; Fa(f).pre += 2; log(f, 'A frota de ' + fname(f) + ' toma o butim dos piratas.'); } else { stabAdd(f, -6); log(f, 'Os piratas escapam e saqueiam o litoral de ' + fname(f) + '.'); } }]] },
  fug: { n: 'Fuga de cérebros', d: 'Com o povo infeliz, os mestres das universidades recebem convites de fora.', o: [
    ['Aumentar salários', '−10 de ouro (sem ouro, vale a outra opção)', f => { if (!payG(f, 10)) CHOICE.fug.o[1][2](f); }],
    ['Deixar partir', '−10 de saber', f => { Fa(f).sci = Math.max(0, Fa(f).sci - 10); }]] },
  fin: { n: 'Crise bancária', d: 'Sem um banco no império, uma corrida aos cofres ameaça o tesouro. Um banco teria evitado.', o: [
    ['Socorrer os credores', '−15 de ouro e a crise passa (sem ouro, vale a outra opção)', f => { if (!payG(f, 15)) CHOICE.fin.o[1][2](f); }],
    ['Deixar quebrar', '−50% de ouro por 5 turnos', f => { Fa(f).finT = G.round + 5; }]] },
});
function choice(f, k) {
  const C = CHOICE[k];
  if (f !== G.player || G.auto || window.__noEv) { /* __noEv: a bateria de testes resolve o evento sem abrir o quadro */ C.o[0][2](f); log(f, `${C.n} em ${fname(f)}: ${C.o[0][0].toLowerCase()}.`); return; }
  G.evq.push(k);
}
function showChoice() {
  const k = G.evq.shift(); if (!k) return; const C = CHOICE[k], me = G.player;
  modal(`<p class="kick">Evento</p><h2>${esc(C.n)}</h2><p>${esc(typeof C.d === 'function' ? C.d(me) : C.d)}</p><ul>${C.o.map(o => `<li><b>${esc(o[0])}</b>: ${esc(o[1])}</li>`).join('')}</ul>`, C.o.map(o => [o[0], () => { o[2](me); log(me, `${C.n}: você escolhe ${o[0].toLowerCase()}.`); render(); showChoice(); }]));
}
// E-21: peste continental na Idade Média com muitas rotas
function plague() {
  if (eraLv() !== 2 || G.routes.filter(rLive).length < 8 || rnd() > .02) return;
  G.own.forEach((o, i) => { if (real(o) && G.lv[i] >= 3 && !nb(i, 'san') && !nb(i, 'mos') && rnd() < .6) G.lv[i]--; });
  log(null, 'Peste continental! As cidades sem saneamento nem mosteiro perdem população.');
}
// v51 (UI-22): personagens em três abas. Líder, grandes figuras (com progresso e de onde vêm os pontos) e governadores (nomeados aqui mesmo)
let fsub = 'lid';
function figModal() {
  const me = G.player, F = Fa(me), my = G.turnF === me;
  const tabs = [['lid', '👑 Líder'], ['fig', `🌟 Grandes figuras${(F.gf || []).length ? ' •' : ''}`], ['gvr', `🧑‍💼 Governadores ${govrN(me)}/${govrMax(me)}`], ['esp', `🕵 Espiões ${agMax(me) ? agents(me).filter(a => a.at != null).length + '/' + agMax(me) : ''}`]];
  const head = `<div class="stabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === fsub}" class="${k === fsub ? 'on' : ''}" data-a="ftab" data-k="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (fsub === 'lid') {
    body = `<div class="fic"><div class="fh2"><b>${esc(F.L)}</b><span class="hint">${F.Ly ? esc(F.Ly) + ' · ' : ''}${esc(fname(me))}</span></div>
      <p><b>${esc(ABIL[F.ab][0])}.</b> ${esc(ABIL[F.ab][1])}</p>${F.fx && F.fx.length ? `<p><b>Poder histórico.</b> ${esc(ldText(F.fx))}.</p>` : ''}
      <p class="hint">O líder vale a partida inteira; foi escolhido na criação do jogo.${F.age ? ` Era ${F.age === 'ouro' ? 'de ouro' : esc(F.age)}.` : ''} Pontos de era: ${F.ep || 0}.</p></div>`;
  } else if (fsub === 'fig') {
    const wait = (F.gf || []).map((t, n) => `<div class="tech own"><div><b>${esc(GF[t].n)}</b><p>Ao usar: ${esc(GF[t].fx)}.</p></div><button class="mini pri" data-a="fig" data-n="${n}" ${my ? '' : 'disabled'}>Usar</button></div>`).join('');
    const rows = Object.keys(GF).map(t => { const v = (F.gp || {})[t] || 0, c = gfCost(t), src = GF[t].b.map(sName).join(', ') + (t === 'gen' ? (GF[t].b.length ? ' e ' : '') + 'conquistas' : ''), n = GF[t].b.reduce((s, k) => s + countB(me, k), 0);
      return `<div class="tech"><div><b>${esc(GF[t].n)}</b> <span class="hint">${v}/${c}</span><p>Ao usar: ${esc(GF[t].fx)}.</p><p class="hint">${pbar(v, c)} Pontos vêm de: ${esc(src || 'descobertas do modo Civilização')}.${GF[t].b.length ? ` Você tem ${n} dessas construções.` : ''}</p></div></div>`; }).join('');
    body = `<p class="hint">Cada construção da lista soma 1 ponto por turno para a figura dela. Quem chega primeiro ao custo leva a figura, e o custo sobe para todos. Usar não gasta ação.</p>${wait ? `<h3>À sua espera</h3><div class="techs">${wait}</div>` : ''}<h3>Progresso</h3><div class="techs">${rows}</div>`;
  } else if (fsub === 'esp') { // v86 (F-48)
    const A = agMax(me) ? agents(me) : [];
    const rows = A.map((a, n) => { const at = a.at, foe = at != null && G.own[at] !== me, net = agNet(me, a);
      return `<div class="tech ${at != null ? 'own' : ''}"><div><b>Agente ${n + 1}</b> <span class="hint">${AGL[agLv(a)]} · ${a.ok} missão(ões) cumprida(s)</span><p class="hint">${at == null ? 'Na reserva. Escolha um território no mapa e use Enviar agente, na aba Fronteiras.' : foe ? `Em ${esc(tname(at))} (${esc(fname(G.own[at]))}) · ${G.round < a.rdy ? 'instala-se em ' + (a.rdy - G.round) + ' turno(s)' : 'rede ' + net + '/3'}` : `Protege ${esc(tname(at))} e os vizinhos: +2 contra espiões e chance de desmontar redes rivais.`}</p></div>${at != null ? `<button class="mini" data-a="agr" data-n="${n}" ${my ? '' : 'disabled'}>Chamar de volta</button>` : ''}</div>`; }).join('');
    body = A.length ? `<p class="hint">Você tem ${A.length} agente(s): 1 com Escrita e mais 1 a cada 6 cívicas. Cada agente em campo custa 1 ouro por turno. Fora de casa, o agente leva de 1 a 3 turnos para se instalar (mais longe da sua capital, mais tempo; com acordo comercial, na capital do parceiro ele chega na hora). A rede cresce 1 ponto a cada ${agGrow(me)} turnos, até 3, e cada missão pede uma rede mínima. Missões cumpridas fazem o agente subir de novato para experiente (2) e mestre (5), o que baixa o risco.</p><div class="techs">${rows}</div>` : '<p class="hint">Espiões exigem a tecnologia Escrita.</p>';
  } else {
    const left = govrMax(me) - govrN(me), n = (F.civ || []).length;
    const T = owned(me).sort((a, b) => (govrAt(b) ? 1 : 0) - (govrAt(a) ? 1 : 0) || G.lv[b] - G.lv[a]);
    const rows = T.map(i => { const g = govrAt(i), cd = capDist(me)[i]; return `<div class="tech ${g ? 'own' : ''}"><div><b>${esc(tname(i))}</b> <span class="hint">${esc(pName(i))} · ${prodOf(i)} ⚒ · estabilidade local ${tStab(i, cd)}${G.q[i].length ? ' · ' + G.q[i].length + ' obra(s) na fila' : ''}</span><p class="hint">${g ? `Governador: <b>${GOVR[g][0]}${govrLv(i) > 1 ? ' veterano' : ''}</b> (${govrFx(i)}${govrLv(i) > 1 ? '' : `; veterano em ${GOVR_XP - (G.round - G.gvr[i].r)} turno(s): ${GOVR[g][2]}`}).` : 'Sem governador.'}</p></div><span class="row">${Object.entries(GOVR).map(([k, x]) => `<button class="mini" data-a="gvr" data-i="${i}" data-k="${k}" title="${esc(govrTip(k))}" ${!my || g === k || (!g && left < 1) ? 'disabled' : ''}>${x[0]}</button>`).join('')}</span></div>`; }).join('');
    body = `<p class="hint">Você tem ${govrN(me)} de ${govrMax(me)} governador(es): 1 de início e mais 1 a cada 4 cívicas (tem ${n}). Nomear não gasta ação e pode ser trocado de tipo depois.</p>
      <ul class="bl">${Object.values(GOVR).map(x => `<li><b>${x[0]}</b> <span class="hint">${x[1]}. ${x[0] === 'Intendente' ? 'Melhor onde a fila de obras é longa.' : x[0] === 'Prefeito' ? 'Melhor em território conquistado ou longe da capital.' : x[0] === 'Comandante' ? 'Melhor na fronteira com um inimigo.' : x[0] === 'Magistrado' ? 'Melhor em território rico e longe da capital.' : x[0] === 'Erudito' ? 'Melhor quando a pesquisa está lenta.' : 'Melhor quando falta ouro para soldo e manutenção.'} Depois de ${GOVR_XP} turnos no posto: ${x[2]}.</span></li>`).join('')}</ul>
      <h3>Seus territórios</h3><div class="techs">${rows}</div>`;
  }
  modal(`<h2>Personagens</h2>${head}${body}`, [['Fechar']]);
}
function aiChars(f) {
  const F = Fa(f);
  if (govrN(f) < govrMax(f)) { const i = owned(f).filter(i => !govrAt(i)).sort((a, b) => G.lv[b] - G.lv[a])[0]; if (i != null) placeGovr(f, i, i === F.capI ? 'int' : tStab(i, capDist(f)[i]) < 40 ? 'pre' : G.A[i].some(j => hostile(f, j)) ? 'cmd' : capDist(f)[i] >= 4 ? 'mag' : nb(i, 'aca') || nb(i, 'uni') ? 'eru' : 'tes'); }
  if (has(f, 'esc') && F.gold >= 10 && rnd() < .2) for (const a of agents(f)) if (a.at != null && G.own[a.at] === f) agHunt(f, a.at); // v87: caçada
  if (has(f, 'esc')) { // v86: o 1º agente vai ao rival mais adiantado; os outros protegem a capital e a fronteira
    const A = agents(f), rv = G.order.filter(o => o !== f && Fa(o).alive && real(o) && !allied(f, o) && owned(o).length).sort((p, q) => Fa(q).tech.length - Fa(p).tech.length)[0];
    A.forEach((a, n) => { if (a.at != null) return; if (n === 0 && rv && F.gold >= 6) { const T = owned(rv), t = T.find(i => nb(i, 'aca') || nb(i, 'uni')) ?? Fa(rv).capI ?? T[0]; if (t != null && G.own[t] === rv) agSend(f, n, t); } else if (n > 0 && F.capI != null && G.own[F.capI] === f && !agAt(f, F.capI)) agSend(f, n, F.capI); });
    if (F.gold >= 8 && rnd() < .4) for (const a of A) { const i = a.at; if (i == null || G.own[i] === f || !real(G.own[i])) continue; const o = G.own[i], hk = ['cib', 'des', 'gre', 'sdf', 'sab'].find(x => !spyReq(f, SPY[x]) && agNet(f, a) >= SPY[x].r) || 'ver', ck = !spyReq(f, SPY.her) && i === Fa(o).capI && !peace(f, o) ? 'her' : !spyReq(f, SPY.jur) && !recog(o, f) ? 'jur' : null, k = ck && agNet(f, a) >= SPY[ck].r ? ck : Fa(o).tech.some(t => !has(f, t)) && (nb(i, 'aca') || nb(i, 'uni')) ? 'tec' : hostile(f, i) && !peace(f, o) ? hk : 'ver'; if (agNet(f, a) >= SPY[k].r && spyOdds(f, i, k).caught < 35) spy(f, i, k); }
  }
}
// ---------- parte 12: eras industrial a informação ----------
// S-15: poluição por território e do mundo; política ambiental corta pela metade
const pluAt = i => Math.max(0, G.bld[i].reduce((s, k) => s + (nb(i, k) && STRUCT[k].plu || 0), 0));
const polOf = f => Math.max(0, Math.round(owned(f).reduce((s, i) => s + G.bld[i].reduce((t, k) => t + (nb(i, k) && STRUCT[k].plu || 0), 0), 0) * (pol(f, 'amb') ? .5 : 1) * (pol(f, 'ver') ? .5 : 1)));
const worldPol = () => turnMemo('wp', '_', () => G.order.reduce((s, f) => s + (Fa(f).alive ? polOf(f) : 0), 0));
// saúde extra da parte 12: hospitais da medicina, antibióticos, farmacêutica, reservas, saneamento moderno; menos poluição local
const hX = i => { const f = G.own[i]; if (!real(f)) return 0; return (has(f, 'mdc') ? 1 : 0) + (has(f, 'atb') ? 2 : 0) + 2 * Math.min(1, countB(f, 'frm')) + G.bld[i].reduce((s, k) => s + (nb(i, k) && STRUCT[k].hl || 0), 0) + (has(f, 'snt') && nb(i, 'san') ? 1 : 0) - pluAt(i); };
// T-20: monopólio. Quem explora 60% de um luxo do mundo (mín. 2) ganha +2 felicidade por luxo e +1 ouro por rota com outra facção
const monoOf = f => turnMemo('mono', f, () => monoOf0(f));
function monoOf0(f) {
  const n = {}, mine = {};
  G.own.forEach((o, i) => { if (!real(o) || occupied(i)) return; for (const d of worked(i)) if (DEP[d].lux) { n[d] = (n[d] || 0) + 1; if (o === f) mine[d] = (mine[d] || 0) + 1; } });
  return Object.keys(mine).filter(d => n[d] >= 3 && mine[d] / n[d] >= .6);
}
// T-22: filiais de corporações (bolsa de valores) em mercados de outras facções em paz
const corpMax = f => 2 * countB(f, 'bol');
const corpsOf = f => G.corp.filter(c => c.f === f);
function openCorp(f, i) {
  const F = Fa(f), o = G.own[i];
  if (!real(o) || o === f || !peace(f, o) || !nb(i, 'mer')) return 'Escolha um mercado de outra facção em paz com você.';
  if (corpsOf(f).length >= corpMax(f)) return 'Cada bolsa de valores permite 2 filiais.';
  if (G.corp.some(c => c.f === f && c.i === i)) return 'Já há uma filial sua aqui.';
  if (F.gold < 5) return 'Ouro insuficiente.';
  if (!spend(f)) return 'Sem pontos de ação.';
  F.gold -= 5; G.corp.push({ f, i }); remember(o, f, 'suas empresas investem aqui', 5); log(f, `${fname(f)} abre uma filial em ${tname(i)}.`); return '';
}
// A-29, v91 (A-66, A-67): mísseis de um silo, alcance em passos como o ar: 4 com Mísseis guiados, 8 com Satélites
// (foguetes intercontinentais). Metade final do alcance: −1 tropa em vez de 2. Radar no caminho ou no alvo pode derrubar
// (6 no dado). Sobrevoo sem permissão: mesmo preço do ar. O Congresso pode proibir
function missile(f, j, lv) {
  const F = Fa(f), I = airInfo(f, j, 'm');
  if (G.banMis >= G.round) return 'O Congresso Mundial proibiu os mísseis.';
  if (F.mslT === G.round) return 'Só um lançamento por turno.';
  if (!hostile(f, j) || !real(G.own[j])) return 'Escolha um alvo inimigo.';
  if (F.gold < 5) return 'Ouro insuficiente.';
  if (!I.ok && !(lv && I.viaBan)) return I.viaBan ? 'Só passando sobre quem não autorizou.' : `Nenhum silo a até ${I.R} passos.`;
  F.gold -= 5; F.mslT = G.round; warOn(f); G.mslN = (G.mslN || 0) + 1;
  for (const o of I.bad) { G.cb.add(o + '>' + f); remember(o, f, 'mísseis cruzaram nosso território sem permissão', -30); }
  remember(G.own[j], f, 'nos atacou com mísseis', -15);
  if (Array.from({ length: I.icp }, d6).some(x => x === 6)) { log(f, `Mísseis de ${fname(f)} contra ${tname(j)} são derrubados pelo radar.`); return 'Mísseis derrubados pelo radar inimigo.'; }
  const k = Math.max(0, Math.min(I.red ? 1 : 2, G.tr[j] - 1)); G.tr[j] -= k;
  log(f, `${fname(f)} lança mísseis contra ${tname(j)}: −${k} tropa(s).`); return '';
}
const msR = f => (has(f, 'sat') ? 8 : 4) + (countB(f, 'ccm') ? 1 : 0);
const msTargs = f => countB(f, 'sil') && G.banMis < G.round ? [...Array(G.N).keys()].filter(j => hostile(f, j) && real(G.own[j]) && airInfo(f, j, 'm').ok) : [];
// v109 (K-102, C-113, E-35, R-45): programa nuclear, só com a opção Armas nucleares ligada ao criar a partida.
// Exige Fissão e uma Usina Nuclear. Enriquecimento secreto (8 turnos, 2 ouro por turno, 6% por turno de ser descoberto),
// teste público, uma ogiva a cada 6 turnos (até 3). Dissuasão: a IA não ataca quem tem a bomba, a menos que também tenha
// ou tenha perdido terra para ele há pouco. O uso, por silo, arrasa o território e une o mundo contra quem usou
const NK = { cost: 12, enr: 8, run: 2, find: .06, every: 6, max: 3, up: 3 };
const nkOf = f => G.nuk && real(f) && Fa(f).nk || null;
const nkArmed = f => { const k = nkOf(f); return !!k && k.w > 0; };
const nkDeter = (f, o) => nkArmed(o) && !nkArmed(f) && !((Fa(f).hitBy || {})[o] >= G.round - 3);
function nkWhy(f) {
  const F = Fa(f);
  if (!G.nuk) return 'Armas nucleares estão desligadas nesta partida.';
  if (F.nk) return 'O programa já existe.';
  if (!has(f, 'fis')) return 'Exige ' + tName('fis') + '.';
  if (!countB(f, 'nuc')) return 'Exige uma ' + sName('nuc') + ' pronta.';
  if (F.gold < NK.cost) return `Falta ouro: custa ${NK.cost} e você tem ${F.gold}.`;
  return '';
}
function nkStart(f) {
  const w = nkWhy(f); if (w) return w;
  Fa(f).gold -= NK.cost; Fa(f).nk = { p: 0, w: 0, sec: true, t: 0 };
  if (f === G.player) log(f, `${fname(f)} começa em segredo a enriquecer urânio.`);
  return '';
}
function nkFound(f, by) {
  const F = Fa(f), k = F.nk; if (!k || !k.sec) return;
  k.sec = false; F.stab = Math.max(0, F.stab - 10);
  G.order.forEach(o => { if (o !== f && real(o) && Fa(o).alive) { remember(o, f, 'programa nuclear secreto', -40); G.cb.add(o + '>' + f); } });
  log(null, `${by ? 'Espiões de ' + fname(by) + ' revelam' : 'O mundo descobre'} o programa nuclear secreto de ${fname(f)}: todos ganham motivo de guerra contra ela.`);
}
function nkTurn(f) {
  const F = Fa(f), k = nkOf(f); if (!k) return;
  if (k.p < NK.enr) {
    if (F.gold >= NK.run) { F.gold -= NK.run; k.p++; }
    if (k.sec && rnd() < NK.find) nkFound(f);
    if (k.p >= NK.enr) {
      k.w = 1; k.t = G.round; k.sec = false;
      G.order.forEach(o => { if (o !== f && real(o) && Fa(o).alive) remember(o, f, 'testou uma bomba atômica', -20); });
      log(null, `${fname(f)} testa a sua primeira bomba atômica. O mundo agora a teme.`);
    }
    return;
  }
  if (F.gold >= NK.up) F.gold -= NK.up; else if (k.w > 0) { k.w--; k.t = G.round; log(f, `Sem ouro, ${fname(f)} desmonta uma ogiva.`); }
  F.stab = Math.max(0, F.stab - 1);
  if (k.w < NK.max && G.round - k.t >= NK.every) { k.w++; k.t = G.round; }
}
function nkFire(f, j) {
  const F = Fa(f), k = nkOf(f), o = G.own[j];
  if (!k || k.w < 1) return 'Nenhuma ogiva pronta.';
  if (!hostile(f, j) || !real(o)) return 'Escolha um alvo inimigo.';
  if (G.banMis >= G.round) return 'O Congresso Mundial proibiu os mísseis.';
  if (!countB(f, 'sil') || !airInfo(f, j, 'm').ok) return 'Nenhum silo seu alcança o alvo.';
  k.w--; k.used = (k.used || 0) + 1; warOn(f); G.nkUse = (G.nkUse || 0) + 1;
  G.tr[j] = 1; G.lv[j] = Math.max(1, G.lv[j] - 2); G.bld[j] = G.bld[j].filter(x => STRUCT[x].wonder); G.q[j] = []; G.occ[j] = 20; G.food[j] = 0;
  for (const i of G.A[j]) if (G.tr[i] > 1) G.tr[i] = Math.max(1, Math.ceil(G.tr[i] / 2));
  F.stab = Math.max(0, F.stab - 20);
  G.order.forEach(x => { if (x === f || !real(x) || !Fa(x).alive) return; Fa(x).stab = Math.max(0, Fa(x).stab - 5); remember(x, f, 'usou a bomba atômica', -100); G.cb.add(x + '>' + f); });
  checkRoutes();
  log(null, `☢ ${fname(f)} lança uma bomba atômica sobre ${tname(j)}. A cidade é arrasada, a poeira cobre o mundo e todos se voltam contra ${fname(f)}.`);
  return '';
}
function aiNuke(f) {
  const F = Fa(f), k = nkOf(f);
  if (!k) { if (G.nuk && !nkWhy(f) && F.gold >= NK.cost + 8 && G.order.some(o => o !== f && real(o) && Fa(o).alive && !peace(f, o) && (nkArmed(o) || power(o) > power(f) * 1.2)) && rnd() < .15) nkStart(f); return; }
  if (k.w < 1 || G.own[F.capI] === f) return; // só no desespero: perdeu a capital
  const t = msTargs(f).sort((a, b) => (G.own[b] === G.own[F.capI]) - (G.own[a] === G.own[F.capI]) || G.tr[b] - G.tr[a])[0];
  if (t != null) nkFire(f, t);
}
const nkState = f => { const k = nkOf(f); return !k ? 'Sem programa. Com Fissão e uma Usina Nuclear, dá para começar.' : k.p < NK.enr ? `Enriquecendo urânio: ${k.p}/${NK.enr}${k.sec ? ', em segredo' : ', já descoberto'}.` : `${k.w} ogiva(s) de ${NK.max}.`; };
function nkModal() {
  const f = G.player, F = Fa(f), k = nkOf(f), w = nkWhy(f), my = G.turnF === f && !G.over;
  const rule = `<p class="hint">Enriquecer leva ${NK.enr} turnos e ${NK.run}💰 por turno, com ${Math.round(NK.find * 100)}% de chance por turno de o mundo descobrir (espiões com a missão Vigiar programa nuclear também descobrem). Descoberto: todas as facções perdem 40 de relação com você e ganham motivo de guerra, e você perde 10 de estabilidade. Pronto o teste, nasce 1 ogiva a cada ${NK.every} turnos, até ${NK.max}; o arsenal custa ${NK.up}💰 e 1 de estabilidade por turno. A IA evita atacar quem tem a bomba, a menos que também tenha ou tenha perdido terra para você há pouco. Para usar: escolha um território inimigo ao alcance de um silo e use ☢ no painel dele.</p>`;
  const now = k ? `<p><b>${esc(nkState(f))}</b>${k.p >= NK.enr && k.w < NK.max ? ` Próxima ogiva em ${Math.max(0, NK.every - (G.round - k.t))} turno(s).` : ''}</p>` : `<p>${w ? esc(w) : 'Tudo pronto para começar: custa ' + NK.cost + '💰.'}</p>`;
  modal(`<h2>☢ Programa nuclear</h2>${now}${rule}`, !k && !w && my ? [['Começar em segredo (' + NK.cost + '💰)', () => { toast(nkStart(f) || 'O enriquecimento começou em segredo.'); render(); }], ['Fechar', null, 1]] : [['Fechar', null, 1]]);
}
// v110: desafios. Petróleo: o dono de cada campo não ocupado recebe o preço em ouro; dependente com menos de 2 campos
// perde estabilidade com o preço alto. Seca: território sem rio perde comida pelo nível (deserto o dobro, metade com
// celeiro, poço, açude ou reservatório); sem estoque, perde um nível de povoamento e o dono perde estabilidade
const oilP = () => G.sc.oil ? (G.oilU && G.round < G.oilU ? G.oilP : G.sc.oil.p0) : 0;
const oilN = f => G.relics.filter(i => G.own[i] === f && !occupied(i)).length;
const dryLv = () => G.sc.dry ? Math.min(4, 1 + Math.floor((G.round - 1) / (G.sc.dry.every * G.len.k)) + (G.dryX || 0)) : 0;
const dryLoss = i => { if (G.riv[i]) return 0; const k = dryLv() * (G.ter[i] === 'd' ? 2 : 1); return nb(i, 'cel') || G.bld[i].some(x => nb(i, x) && STRUCT[x].dry) ? Math.ceil(k / 2) : k; };
function chalTurn(f) {
  const F = Fa(f);
  if (G.sc.oil) {
    const n = oilN(f); F.gold += n * oilP();
    if (G.sc.oil.dep.includes(f) && n < 2 && oilP() >= 3) F.stab = Math.max(0, F.stab - 1);
  }
  if (G.sc.dry) for (const i of owned(f)) {
    const k = dryLoss(i); if (!k) continue;
    if (G.food[i] >= k) { G.food[i] -= k; continue; }
    G.food[i] = 0; if (G.lv[i] < 2) continue;
    G.lv[i]--; F.stab = Math.max(0, F.stab - 2); log(f, `A seca esvazia ${tname(i)}: refugiados partem e o território perde população.`);
  }
}
// DP-40 a DP-42: Congresso Mundial
const votes = f => 1 + Object.keys(G.cs).filter(i => suz(+i) === f).length + (hasW(f, 'sdn') ? 2 : 0);
const CRES = {
  emb: ['Embargo', x => `embargo a ${fname(x)} por 10 turnos`], ban: ['Proibir mísseis', () => 'ninguém lança mísseis por 15 turnos'],
  jog: ['Jogos mundiais', x => `${fname(x)} sedia os jogos: +5 prestígio e +3 felicidade por 5 turnos`], aju: ['Ajuda ao mais fraco', x => `${fname(x)} recebe 10 ouro`],
  plu: ['Limite de poluição', () => 'quem polui acima da média perde 10% do ouro por 15 turnos'],
};
function aiVote(f, r) {
  if (r.k === 'emb') return r.x !== f && !allied(f, r.x) && relOf(f, r.x).v < 30;
  if (r.k === 'ban') return !countB(f, 'sil');
  if (r.k === 'jog' || r.k === 'aju') return r.x === f || relOf(f, r.x).v >= 0;
  return polOf(f) <= worldPol() / Math.max(1, G.order.filter(o => Fa(o).alive).length);
}
function congress() {
  const C = G.cong, alive = G.order.filter(f => Fa(f).alive && Fa(f).entered);
  if (!C.on) { if (alive.filter(f => has(f, 'dipm')).length * 2 >= alive.length && alive.length > 1) { C.on = true; C.next = G.round + 1; log(null, 'Metade do mundo conhece a diplomacia moderna: nasce o Congresso Mundial.'); } return; }
  if (C.res.length && G.round >= C.due) { // apuração
    for (const r of C.res) {
      let yes = 0, no = 0; const vs = {}; for (const f of alive) { const v = f === G.player && !G.auto ? C.pv[r.k] : aiVote(f, r); vs[f] = v; if (v === true) yes += votes(f); else if (v === false) no += votes(f); }
      const ok = yes > no; log(null, `Congresso Mundial: ${CRES[r.k][0]} ${ok ? 'aprovado' : 'rejeitado'} (${yes} a ${no}).`);
      alive.forEach(f => { if (vs[f] === ok) Fa(f).fav = (Fa(f).fav || 0) + 1; }); // V-05: favor de quem votou com a maioria
      if (!ok) continue;
      if (r.k === 'emb') { alive.forEach(f => { if (f !== r.x) G.emb.add(tk(f, r.x)); }); C.embX = r.x; C.embU = G.round + 10; checkRoutes(); }
      if (r.k === 'ban') G.banMis = G.round + 15;
      if (r.k === 'jog') { Fa(r.x).fav = (Fa(r.x).fav || 0) + 2; Fa(r.x).pre += 5; Fa(r.x).gamesT = G.round + 5; }
      if (r.k === 'aju') Fa(r.x).gold += 10;
      if (r.k === 'plu') G.polLim = G.round + 15;
    }
    C.res = []; C.pv = {};
  }
  if (C.embX && G.round >= C.embU) { alive.forEach(f => G.emb.delete(tk(f, C.embX))); C.embX = null; }
  if (G.round >= C.next) { // nova sessão: 2 resoluções, votadas na rodada seguinte
    const rk = alive.slice().sort((a, b) => score(b) - score(a)), host = alive.slice().sort((a, b) => cultureInc(b) - cultureInc(a))[0];
    const all = [{ k: 'emb', x: rk[0] }, { k: 'ban' }, { k: 'jog', x: host }, { k: 'aju', x: rk[rk.length - 1] }, { k: 'plu' }].sort(() => rnd() - .5);
    C.res = all.slice(0, 2); Object.keys(G.cs).forEach(i => { const s = suz(+i); if (s) Fa(s).fav = (Fa(s).fav || 0) + 1; }); // V-05 C.due = G.round + 1; C.next = G.round + 15; C.pv = {};
    log(null, `Congresso Mundial em sessão: ${C.res.map(r => CRES[r.k][1](r.x)).join('; ')}. Votação na próxima rodada.`);
  }
}
function era12Turn(f) {
  const F = Fa(f);
  // L-09: exército grande em território ocupado come da capital; sem comida, perde tropa
  for (const i of owned(f)) if (occupied(i) && G.tr[i] >= 6) { if (G.food[F.capI] > 0) G.food[F.capI]--; else { G.tr[i]--; log(f, `Sem comida, o exército de ${fname(f)} em ${tname(i)} perde 1 tropa.`); } }
  // L-10 e A-26: bloqueio naval e submarinos cortam rotas marítimas
  for (const r of myRoutes(f)) if ((r.k === 'mar' || r.k === 'oce') && rLive(r)) {
    const enemy = G.order.filter(o => o !== f && Fa(o).alive && !peace(f, o));
    if (enemy.some(o => navOf(o) > navOf(f) && [r.a, r.b].some(e => G.A[e].some(j => G.own[j] === o && nb(j, 'por'))))) { r.cut = G.round; log(f, `Bloqueio naval corta a rota de ${tname(r.a)}.`); }
    else if (enemy.some(o => armyOf(o).includes('sub')) && rnd() < 1 / 3) { r.cut = G.round; log(f, `Submarinos inimigos afundam a carga da rota de ${tname(r.a)}.`); }
  }
  // usina nuclear: pequeno risco de acidente
  for (const i of owned(f)) if (nb(i, 'nuc') && rnd() < .005) { G.occ[i] = 20; if (G.lv[i] > 1) G.lv[i]--; F.stab = Math.max(0, F.stab - 10); log(f, `Acidente na usina nuclear de ${tname(i)}: o território fica inutilizável por 20 turnos (E-35).`); }
  // filiais (T-22): +2 ouro cada; a filial fecha sem paz ou sem mercado
  G.corp = G.corp.filter(c => real(G.own[c.i]) && G.own[c.i] !== c.f && peace(c.f, G.own[c.i]) && nb(c.i, 'mer'));
  F.gold += corpsOf(f).length * (2 + (gov(f) === 'tcn' ? 1 : 0));
  nkTurn(f); // v109
  chalTurn(f); // v110
}
// E-25: mudança climática com muita poluição no mundo
function climate() {
  const w = worldPol(); if (w < 12 || rnd() > Math.min(.5, w / 60)) return;
  const c = G.own.map((o, i) => i).filter(i => real(G.own[i]) && coastal(i) && G.lv[i] > 1), d = G.own.map((o, i) => i).filter(i => real(G.own[i]));
  if (c.length) { const i = c[Math.floor(rnd() * c.length)]; G.lv[i]--; log(G.own[i], `O mar sobe em ${tname(i)}: perde população.`); }
  if (d.length) { const i = d[Math.floor(rnd() * d.length)]; G.food[i] = 0; log(G.own[i], `Seca forte em ${tname(i)} com o clima mudado.`); }
}
function aiEra12(f) {
  const F = Fa(f);
  if (corpsOf(f).length < corpMax(f) && F.gold >= 10 && F.pa > 0) { const i = G.own.map((o, i) => i).find(i => real(G.own[i]) && G.own[i] !== f && peace(f, G.own[i]) && nb(i, 'mer') && !G.corp.some(c => c.f === f && c.i === i)); if (i != null) openCorp(f, i); }
  if (countB(f, 'sil') && F.gold >= 8 && F.mslT !== G.round) { const j = msTargs(f).filter(j => G.tr[j] >= 3).sort((a, b) => G.tr[b] - G.tr[a])[0]; if (j != null) missile(f, j); }
  aiNuke(f); // v109
}
// ---------- parte 13: vitórias completas (V-01 a V-08, V-10, aviso de ameaça) ----------
// cada vitória dá o progresso de 0 a 1; o cenário pode limitar as vitórias com sc.vic
const vicMin = () => Math.ceil(G.rounds / 2); // vitórias novas só da metade da partida em diante
const vicOn = k => k === 'sci' && G.sc.tech === 'fan' ? false : k === 'sha' ? !!G.sc.shadow : k === 'tro' ? !!G.sc.throne : !G.sc.vic || G.sc.vic.includes(k);
const rivals = f => G.order.filter(o => o !== f && Fa(o).alive && Fa(o).entered && !allied(f, o));
// V-04: turismo acumulado contra a cultura acumulada de cada rival
const tourInc = f => anar(f) ? 0 : Math.round(cultureInc(f) / 4 + 2 * wwCount(f) + countB(f, 'mus') + countB(f, 'ztu') + countB(f, 'pqn') + (Fa(f).gamesT >= G.round ? 3 : 0));
// V-06: parte do ouro do mundo (reservas e filiais valendo 5 cada)
const wealth = f => Fa(f).gold + 5 * corpsOf(f).length;
const VIC = {
  sci: { n: 'Ciência', fx: 'Programa Espacial, depois satélite, pouso tripulado e colônia espacial no mesmo território', p: f => ['pep', 'sp1', 'sp2', 'sp3'].filter(k => countB(f, k)).length / 4 },
  cul: { n: 'Cultura', fx: 'seu turismo acumulado passa do dobro da cultura acumulada de cada rival (mín. 250)', p: f => { const t = Fa(f).tour || 0, r = rivals(f); return r.length ? Math.min(1, t / (250 * G.len.k), ...r.map(o => t / Math.max(1, 2 * (Fa(o).cuT || 0)))) : 0; } },
  dip: { n: 'Diplomacia', fx: '20 pontos de favor no Congresso Mundial (votar com a maioria, sediar jogos, proteger cidades-estado)', p: f => Math.min(1, (Fa(f).fav || 0) / 20) },
  eco: { n: 'Economia', fx: 'metade do ouro do mundo (reservas e filiais, mín. 120) por 10 turnos, ou 4 monopólios', p: f => Math.max(monoOf(f).length / 4, Math.min(1, (Fa(f).ecoT || 0) / 10)) },
  rel: { n: 'Fé', fx: 'sua fé é a maioria em todas as facções vivas e segue 80% dos territórios do mundo', p: f => { if (!G.faiths[f]) return 0; const fs = G.order.filter(o => Fa(o).alive && Fa(o).entered && owned(o).length); return fs.filter(o => { const T = owned(o); return G.fai.filter((x, i) => x === f && G.own[i] === o).length * 2 > T.length; }).length / Math.max(1, fs.length) * Math.min(1, G.fai.filter((x, i) => x === f && real(G.own[i])).length / Math.max(1, .8 * G.own.filter(real).length)); } },
  sha: { n: 'Sombra', fx: 'a Sombra cobre metade dos territórios do mundo', p: f => G.sc.shadow && f === G.sc.shadow.f ? Math.min(1, shadeN() / (G.sc.shadow.win * G.own.filter(o => o !== 'off').length)) : 0 }, // v97
  tro: { n: 'Trono', fx: 'segurar Vasteira e ser reconhecido por 3 casas vivas (ou por todas, se restarem menos): aliança, casamento, ou trégua com relação de 20 ou mais', p: f => { const T = G.sc.throne; if (!T) return 0; const r = Math.min(1, recN(f) / Math.max(1, Math.min(T.n, rivals(f).length + G.order.filter(o => o !== f && allied(f, o) && Fa(o).alive).length))); return G.own[G.ix[T.cap]] === f ? r : Math.min(.5, r / 2); } }, // v99
  eco2: { n: 'Ecológica', fx: 'mundo com pouca poluição por 20 turnos e você liderando as energias limpas (mín. 2)', p: f => (G.green || 0) >= 1 && greenLead() === f ? Math.min(1, G.green / 20) : 0 },
};
// v97 (FN-02): a Sombra. sc.shadow = { f: facção, ch: chance de avançar por vizinho, flip: chance de um território mal guardado virar, win: fração do mundo para vencer }
const shaded = i => !!G.sc.shadow && G.own[i] !== 'off' && (!!G.shd[i] || G.own[i] === G.sc.shadow.f);
const shadeN = () => G.own.filter((o, i) => shaded(i)).length;
function shadowTurn(f) {
  const S = G.sc.shadow;
  if (f === S.f) {
    const src = G.own.map((o, i) => i).filter(shaded);
    for (const i of src) for (const j of G.A[i]) if (G.own[j] !== 'off' && !shaded(j) && rnd() < S.ch * (nb(j, 'slz') ? .3 : 1)) G.shd[j] = 1;
    if (!Fa(f).alive) return;
    for (let j = 0; j < G.N; j++) {
      const o = G.own[j]; if (!G.shd[j] || o === f || o === 'off' || (real(o) && (Fa(o).capI === j || sworn(o))) || G.tr[j] > 2 || nb(j, 'slz') || !G.A[j].some(i => G.own[i] === f) || rnd() > S.flip) continue;
      G.own[j] = f; G.tr[j] = 2; G.q[j] = []; log(f, `${tname(j)} cede à Sombra e passa para ${fname(f)}.`);
    }
  } else for (const i of owned(f)) if (G.shd[i] && (nb(i, 'slz') || (has(f, 'mal') && rnd() < .2))) G.shd[i] = 0; // Santuário da Luz limpa; com Luz Sagrada, 20% por turno
}
// v105 (V-07): resistência à fé dominante. Enquanto uma fé estiver a 75% ou mais da vitória, cada território de outra
// facção que a segue pode voltar à fé do dono, ou a nenhuma: 10% por turno, 30% com templo ou se o dono usa a Inquisição
function faithResist(f) {
  if (!real(f) || !Fa(f).alive) return;
  const L = Object.keys(G.faiths).find(x => x !== f && real(x) && Fa(x).alive && VIC.rel.p(x) >= .75); if (!L) return;
  let n = 0;
  for (const i of owned(f)) if (G.fai[i] === L && rnd() < (nb(i, 'tem') || pol(f, 'inq') ? .3 : .1)) { G.fai[i] = G.faiths[f] ? f : null; n++; }
  if (n && f === G.player && !G.auto) toast(`O povo resiste à fé de ${fname(L)}: ${n} território(s) seu(s) a deixam.`);
}
// v103 (FN-02): Juramento (sc.oath). Uma coroa fraca pode jurar à Sombra: vira aliada da Hoste, rompe com as outras coroas,
// ganha tropas e +1 reforço por turno, não sofre a Sombra e deixa de ter Escarnegra no objetivo. Não tem volta.
const sworn = f => !!(G.sc.oath && real(f) && Fa(f).oath);
function oathWhy(f) {
  const S = G.sc.shadow, F = Fa(f);
  if (!G.sc.oath || !S) return 'só em A Era da Sombra';
  if (f === S.f) return 'a Hoste não jura a si mesma';
  if (F.oath) return 'já jurou à Sombra';
  if (!Fa(S.f).alive) return 'a Hoste caiu';
  if (F.stab >= 40 && owned(f).length > 5) return 'só coroas fracas juram: estabilidade abaixo de 40 ou até 5 territórios';
  return '';
}
function swear(f) {
  const F = Fa(f), h = G.sc.shadow.f;
  F.oath = 1; G.ally.add(tk(f, h)); G.truce.add(tk(f, h)); remember(h, f, 'jurou à Sombra', 40);
  for (const o of G.order) if (o !== f && o !== h && real(o)) {
    G.pacts = G.pacts.filter(p => tk(p.a, p.b) !== tk(f, o)); G.ally.delete(tk(f, o)); G.truce.delete(tk(f, o));
    remember(o, f, 'jurou à Sombra', -40);
  }
  if (F.obj && F.obj.hold) { F.obj = { ...F.obj }; delete F.obj.hold; }
  for (const i of owned(f)) G.shd[i] = 1;
  if (F.capI != null && G.own[F.capI] === f) G.tr[F.capI] += 4;
  F.stab = Math.min(100, F.stab + 15);
  log(f, `Juramento à Sombra: ${fname(f)} agora serve ao Rei de Brasa, e as outras coroas rompem os tratados.`);
}
function oathTurn(f) { // a IA jura quando está fraca e a Hoste é forte
  if (f === G.player || oathWhy(f)) return;
  const h = G.sc.shadow.f, F = Fa(f);
  if (owned(h).length < 1.5 * owned(f).length || !owned(f).some(i => G.A[i].some(j => G.own[j] === h || G.shd[j]))) return;
  if (rnd() < (F.stab < 25 ? .25 : .1)) swear(f);
}
// v97: artefatos (sc.arts): quem controla o território tem o poder, no formato dos poderes de líder
// v99 (FN-03): casas nobres. sc.throne = { cap, n }: vitória do Trono; sc.heirs: idade, morte e herdeiro; sc.wed: casamentos (pacto 'cas')
const weds = f => G.pacts.filter(p => p.k === 'cas' && (p.a === f || p.b === f)).length;
const recog = (o, f) => allied(o, f) || pact(o, f, 'cas') || ((Fa(o).jurB || {})[f] || 0) >= G.round || (G.truce.has(tk(o, f)) && relOf(o, f).v >= 20);
const recN = f => G.order.filter(o => o !== f && real(o) && Fa(o).alive && Fa(o).entered && recog(o, f)).length;
function houseTurn(f) {
  const F = Fa(f); if (!real(f) || !F.alive) return;
  if (G.sc.wed) F.stab = Math.min(100, F.stab + weds(f));
  if (!G.sc.heirs) return;
  if (F.age == null) F.age = 44 + Math.floor(rnd() * 18);
  F.age++;
  if (F.age < 55 || rnd() > (F.age - 50) * .015) return;
  leaderDies(f);
}
function leaderDies(f, how) {
  const F = Fa(f), d = G.sc.f.find(x => x.id === f), Ls = d ? leadersOf(G.sc.id, d) : [], old = F.L + (how ? ` (${how})` : '');
  F.gen = (F.gen || 0) + 1;
  if (F.gen === 1 && Ls.length > 1) {
    const k = (F.lead + 1) % Ls.length, x = Ls[k];
    Object.assign(F, { lead: k, L: x.n, ab: x.ab, Ly: x.y, Ld: x.d, fx: x.fx, age: 24 + Math.floor(rnd() * 14) });
    F.stab = Math.max(0, F.stab - 5); log(f, `${old} morre. ${F.L} herda ${fname(f)}.`);
  } else {
    const sp = weds(f) > 0, ts = owned(f).filter(i => i !== F.capI && G.tr[i] <= 3);
    F.stab = Math.max(0, F.stab - (sp ? 8 : 15)); F.L = `Herdeiro de ${fname(f)}`; F.fx = []; F.age = 18 + Math.floor(rnd() * 10);
    if (!sp && ts.length) { const i = ts[Math.floor(rnd() * ts.length)]; G.own[i] = 'reb'; G.tr[i] = 3; G.rl[i] = 'Pretendentes rivais'; G.fort[i] = 0; G.q[i] = []; }
    log(f, `${old} morre sem herdeiro claro. ${sp ? 'A casa ligada por casamento garante a sucessão, mas a corte se divide.' : 'Pretendentes rivais pegam em armas.'}`);
  }
  if (f === G.player && !G.auto) toast(`${old} morreu. ${F.L} assume a casa.`);
}
// v100 (FN-03): estações e os Grandes Diques. sc.seasons = { cyc: [[nome, rodadas, ícone, chave]], cold: letras de terreno frio };
// sc.wall = { dikes: territórios dos diques, need: guarnição mínima no primeiro ano (+1 por ano), reg: região que alaga }
const season = () => { const S = G.sc.seasons; if (!S) return null; const L = S.cyc.reduce((t, c) => t + c[1], 0), yr = Math.floor((Math.max(1, G.round) - 1) / L); let r = (Math.max(1, G.round) - 1) % L; for (const [n, d, ic, k] of S.cyc) { if (r < d) return { n, ic, k, yr, first: r === 0 }; r -= d; } };
const dikeNeed = () => G.sc.wall ? G.sc.wall.need + season().yr : 0;
function seasonTurn(f) {
  const F = Fa(f); if (!real(f) || !F.alive) return;
  const se = season();
  if (se.k === 'inv') for (const i of owned(f)) if (G.sc.seasons.cold.includes(G.ter[i]) && G.tr[i] > 4) G.tr[i]--; // o frio leva tropas acampadas
  if (G.sc.wall) for (const n of G.sc.wall.dikes) { const i = G.ix[n]; if (G.own[i] === f && G.tr[i] >= dikeNeed()) F.pre += 1; } // guarnecer os Diques dá prestígio
}
function seasonRound() {
  const S = G.sc.seasons; if (!S) return;
  G.fld = (G.fld || Array(G.N).fill(0)).map(x => Math.max(0, x - 1));
  const se = season(); if (!se.first) return;
  log(G.player, `Começa o ${se.n.toLowerCase()} ${se.ic}.`);
  if (se.k === 'out' && G.sc.wall) storm(se.yr);
}
function storm(yr) {
  const W = G.sc.wall, need = W.need + yr;
  for (const n of W.dikes) {
    const i = G.ix[n]; if (G.own[i] === 'reb' || G.tr[i] >= need || rnd() > .6) continue;
    const o = G.own[i]; G.own[i] = 'reb'; G.tr[i] = 4 + 2 * yr; G.rl[i] = 'Povo das Marés'; G.fort[i] = 0; G.q[i] = []; delete G.cs[i]; if (real(o) && Fa(o).alive && !owned(o).length) { Fa(o).alive = false; if (o === G.player && !G.auto) endGame(null, 'elim'); }
    for (const j of [i, ...G.A[i]]) if (G.m.regions[G.m.terr[j].r] === W.reg) G.fld[j] = 3;
    log(real(o) ? o : G.player, `A tempestade rompe ${n}: o mar alaga a costa baixa e o Povo das Marés desembarca.`);
    if (!G.auto) toast(`A tempestade rompe ${n}!`);
  }
}
const artsOf = f => (G.sc.arts || []).filter(a => G.own[G.ix[a.t]] === f);
const clean = f => countB(f, 'sol') + countB(f, 'hid') + countB(f, 'rsv');
const greenLead = () => { const a = G.order.filter(f => Fa(f).alive && real(f)).sort((x, y) => clean(y) - clean(x)); return a[0] && clean(a[0]) >= 2 && (!a[1] || clean(a[0]) > clean(a[1])) ? a[0] : null; };
// fim de cada turno da facção: acumula turismo, cultura total, economia; confere vitórias e ameaças
function vicTurn(f) {
  const F = Fa(f); if (!real(f)) return;
  F.tour = (F.tour || 0) + tourInc(f);
  const tot = G.order.reduce((s, o) => s + (Fa(o).alive ? wealth(o) : 0), 0);
  F.ecoT = wealth(f) >= 120 * G.len.k && wealth(f) * 2 >= tot ? (F.ecoT || 0) + 1 : 0;
  F.thr = F.thr || {};
  for (const [k, V] of Object.entries(VIC)) {
    if (!vicOn(k)) continue;
    const p = V.p(f);
    if (p >= .75 && !F.thr[k]) { F.thr[k] = 1; log(f, `Alerta: ${fname(f)} está perto da vitória de ${V.n.toLowerCase()}.`); if (f !== G.player && !G.auto) toast(`${fname(f)} está perto da vitória de ${V.n.toLowerCase()}!`); }
    if (p >= 1 && G.round >= vicMin()) return endGame(f, k);
  }
}
// rodada: favor do Congresso e o relógio ecológico
function vicRound() {
  const w = worldPol(); G.green = w <= 6 && greenLead() ? (G.green || 0) + 1 : 0;
}
const threatOf = f => Fa(f).hold > 0 || Object.keys(Fa(f).thr || {}).length > 0;
function vicModal() {
  const me = G.player, fs = G.order.filter(f => Fa(f).alive && Fa(f).entered);
  const rows = Object.entries(VIC).filter(([k]) => vicOn(k)).sort(([a], [b]) => (b === 'sha' || b === 'tro') - (a === 'sha' || a === 'tro')).map(([k, V]) => {
    const lead = fs.slice().sort((a, b) => V.p(b) - V.p(a))[0], pm = V.p(me), pl = lead ? V.p(lead) : 0;
    return `<div class="tech"><div><b>${esc(V.n)}</b> <span class="hint">${esc(V.fx)}</span><p>Você ${pbar(pm, 1)} ${Math.round(100 * pm)}%${lead && lead !== me ? ` · líder ${esc(fname(lead))} ${Math.round(100 * pl)}%` : ''}</p></div></div>`;
  }).join('');
  modal(`<h2>Vitórias</h2><p class="hint">Além de dominação, objetivo e legado, há estas vitórias. Nenhuma delas vale antes da rodada ${vicMin()}. Quem passa de 75% de alguma vira alvo: todos recebem um alerta e as outras facções gostam menos dela.</p><div class="techs">${rows}</div>`, [['Fechar']]);
}
// ---------- parte 14: modo Civilização, gerador de mundo (MC-01 a MC-08, MC-14 a MC-16) ----------
// tudo sai de uma semente: o mesmo código gera o mesmo mundo
const CIV_SEAS = ['Mar das Gaivotas', 'Mar Esmeralda', 'Mar dos Ventos', 'Baía Serena', 'Mar de Âmbar', 'Mar das Tormentas', 'Mar Profundo', 'Mar de Cobalto', 'Estreito dos Corsários', 'Mar das Brumas', 'Mar do Poente', 'Mar das Correntes', 'Golfo de Prata', 'Mar das Baleias', 'Mar Turquesa', 'Mar dos Recifes', 'Mar de Coral', 'Mar Sombrio', 'Golfo das Âncoras', 'Mar do Nascente', 'Mar das Ilhas', 'Mar de Vidro', 'Mar dos Faróis', 'Mar Bravio']; // v88
const CIV_SIZE = { p: { n: 'Pequeno', t: 40, f: 4 }, m: { n: 'Médio', t: 70, f: 6 }, g: { n: 'Grande', t: 110, f: 8 }, e: { n: 'Enorme', t: 160, f: 10 } };
const CIV_TYPE = { cont: 'Continentes', pan: 'Pangeia', arq: 'Arquipélago', mar: 'Mar interior' };
const CIV_START = { ant: 'Antiguidade', med: 'Idade Média', pol: 'Idade Moderna' };
const CIV_CUL = { agr: ['Agrícola', 'recrutador'], mar: ['Marítima', 'almirante'], nom: ['Nômade', 'tatico'], mon: ['Montanhesa', 'tenaz'] };
function seeded(s) { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SYL = ['ar', 'ba', 'ca', 'do', 'el', 'fa', 'gor', 'ha', 'ir', 'ja', 'ka', 'lu', 'ma', 'no', 'or', 'pa', 'que', 'ra', 'sa', 'ta', 'ur', 'va', 'xi', 'za', 'ben', 'cor', 'dal', 'mir', 'nar', 'tor', 'vel', 'sol', 'mon', 'rin', 'tal', 'ves'];
function civName(R, used) {
  for (;;) { const n = 2 + Math.floor(R() * 2); let s = ''; for (let k = 0; k < n; k++) s += SYL[Math.floor(R() * SYL.length)]; s = s[0].toUpperCase() + s.slice(1); if (!used.has(s) && s.length <= 10) { used.add(s); return s; } }
}
// MC-03: células de Voronoi por recorte de semiplanos; cada aresta lembra o vizinho que a criou
function voronoi(pts, w, h, r2) {
  return pts.map((p, i) => {
    let poly = [[0, 0, -1], [w, 0, -1], [w, h, -1], [0, h, -1]]; // [x, y, vizinho da aresta que começa aqui]
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue; const q = pts[j], dx = q[0] - p[0], dy = q[1] - p[1]; if (dx * dx + dy * dy > r2) continue;
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, side = v => (v[0] - mx) * dx + (v[1] - my) * dy; // > 0: lado de j
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], sa = side(a), sb = side(b);
        if (sa <= 0) out.push(a);
        if ((sa <= 0) !== (sb <= 0)) { const t = sa / (sa - sb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), sa <= 0 ? j : a[2]]); }
      }
      poly = out; if (!poly.length) break;
    }
    return poly;
  });
}
function civMap(o) {
  const R = seeded(o.seed), S = CIV_SIZE[o.size], w = 1000, h = 620, frac = { cont: .45, pan: .55, arq: .3, mar: .55 }[o.type];
  const tot = Math.round(S.t / frac), sp = Math.sqrt(w * h / tot), cols = Math.round(w / sp), rows = Math.round(h / sp), pts = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pts.push([(c + .5 + (R() - .5) * .8) * w / cols, (r + .5 + (R() - .5) * .8) * h / rows]);
  const cells = voronoi(pts, w, h, (3 * sp) ** 2);
  const nbr = cells.map((poly, i) => [...new Set(poly.map(v => v[2]).filter(j => j >= 0))]);
  // MC-02: forma das terras por manchas em volta de centros sorteados
  const nc = { cont: 3, pan: 1, arq: 8, mar: 1 }[o.type], C = o.type === 'mar' ? [[w / 2, h / 2, .75 * w]] : Array.from({ length: nc }, () => [w * (.15 + .7 * R()), h * (.2 + .6 * R()), (o.type === 'arq' ? .12 : o.type === 'cont' ? .3 : .55) * w]);
  const noise = pts.map(() => R());
  const sc = pts.map((p, i) => { let v = Math.max(...C.map(([x, y, rr]) => 1 - Math.hypot(p[0] - x, (p[1] - y) * 1.4) / rr)); if (o.type === 'mar') v -= Math.max(0, .6 - Math.hypot(p[0] - w / 2, (p[1] - h / 2) * 1.4) / (.18 * w)); const e = p[0] < sp || p[0] > w - sp || p[1] < sp || p[1] > h - sp ? -1 : 0; return v + .35 * noise[i] + e; });
  const land = new Set(sc.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, S.t).map(x => x[1]));
  const L = [...land].sort((a, b) => pts[a][1] - pts[b][1] || pts[a][0] - pts[b][0]), ix = new Map(L.map((c, k) => [c, k]));
  const adj = [], sea = [], seen = new Set();
  L.forEach((c, a) => nbr[c].forEach(d => { if (ix.has(d) && a < ix.get(d)) adj.push([a, ix.get(d)]); }));
  // travessias: duas terras que tocam a mesma célula de mar e estão perto
  L.forEach((c, a) => nbr[c].filter(d => !land.has(d)).forEach(s => nbr[s].forEach(d => {
    const b = ix.get(d); if (b == null || b === a || nbr[c].includes(d)) return; const k = Math.min(a, b) + ':' + Math.max(a, b);
    if (!seen.has(k)) { seen.add(k); sea.push([Math.min(a, b), Math.max(a, b), 0]); }
  })));
  // ilhas soltas: liga ao território mais próximo pelo mar
  const comp = Array(L.length).fill(-1); let nComp = 0;
  const nb2 = L.map(() => []); adj.concat(sea).forEach(([a, b]) => { nb2[a].push(b); nb2[b].push(a); });
  for (let s = 0; s < L.length; s++) if (comp[s] < 0) { const q = [s]; comp[s] = nComp; for (let k = 0; k < q.length; k++) for (const j of nb2[q[k]]) if (comp[j] < 0) { comp[j] = nComp; q.push(j); } nComp++; }
  for (let c = 1; c < nComp; c++) { let best = null; L.forEach((x, a) => { if (comp[a] !== c) return; L.forEach((y, b) => { if (comp[b] === c) return; const d = Math.hypot(pts[x][0] - pts[y][0], pts[x][1] - pts[y][1]); if (!best || d < best[2]) best = [a, b, d]; }); }); if (best) { sea.push([Math.min(best[0], best[1]), Math.max(best[0], best[1]), 0]); const old = comp[best[0]]; comp.forEach((v, k) => { if (v === old) comp[k] = comp[best[1]]; }); } }
  // MC-03: regiões de 4 a 8 territórios vizinhos por terra
  const nbL = L.map(() => []); adj.forEach(([a, b]) => { nbL[a].push(b); nbL[b].push(a); });
  // travessia só onde por terra o caminho é longo (evita atalhos sobre baías pequenas)
  const near3 = (a, b) => { let fr = [a]; const sn = new Set([a]); for (let s = 0; s < 3; s++) { fr = fr.flatMap(x => nbL[x].filter(y => !sn.has(y) && sn.add(y))); if (sn.has(b)) return true; } return false; };
  for (let k = sea.length - 1; k >= 0; k--) if (near3(sea[k][0], sea[k][1])) sea.splice(k, 1);
  const reg = Array(L.length).fill(-1); let nr = 0;
  for (let s = 0; s < L.length; s++) if (reg[s] < 0) { const want = 4 + Math.floor(R() * 5), q = [s]; reg[s] = nr; for (let k = 0; k < q.length && q.length < want; k++) for (const j of nbL[q[k]]) if (reg[j] < 0 && q.length < want) { reg[j] = nr; q.push(j); } nr++; }
  const size = Array(nr).fill(0); reg.forEach(r => size[r]++);
  reg.forEach((r, a) => { if (size[r] < 3) { const j = nbL[a].find(j => size[reg[j]] >= 3); if (j != null) { size[r]--; reg[a] = reg[j]; size[reg[j]]++; } } });
  const used = [...new Set(reg)], rmap = new Map(used.map((r, k) => [r, k])), names = new Set();
  const regions = used.map(() => civName(R, names));
  const terr = L.map((c, a) => {
    const poly = cells[c], d = 'M' + poly.map(v => v[0].toFixed(1) + ' ' + v[1].toFixed(1)).join('L') + 'Z';
    return { n: civName(R, names), r: rmap.get(reg[a]), d, x: +pts[c][0].toFixed(1), y: +pts[c][1].toFixed(1) };
  });
  // MC-04 e MC-05: clima pela latitude, relevo por ruído suavizado, rios perto das serras
  const el = L.map((c, a) => (noise[c] + nbL[a].reduce((s, b) => s + noise[L[b]], 0)) / (1 + nbL[a].length));
  const elS = el.slice().sort((a, b) => b - a), mT = elS[Math.floor(L.length * .1)], hT = elS[Math.floor(L.length * .24)];
  const coast = L.map((c, a) => nbr[c].some(d => !land.has(d)));
  const geo = {}, POOL = { p: ['tri', 'arr', 'mil', 'alg', 'acu', 'vin'], c: ['tri', 'gad', 'cav', 'tab', 'caf'], f: ['mad', 'pel'], s: ['esp', 'caf', 'acu', 'mad'], h: ['ped', 'cob', 'fer', 'est', 'car', 'pra', 'sal'], m: ['ped', 'fer', 'our', 'gem', 'car', 'sli', 'cob'], d: ['inc', 'sal', 'pet', 'gem'], e: ['cav', 'gad', 'pet'], t: ['pel', 'pet', 'fer'], w: ['arr', 'pei'] };
  const ter = L.map((c, a) => {
    const lat = Math.abs(pts[c][1] / h - .5) * 2, r = R();
    if (el[a] >= mT) return 'm'; if (el[a] >= hT) return 'h';
    if (lat > .82) return 't'; if (lat < .25) return r < .5 ? 's' : r < .75 ? 'f' : 'p';
    if (lat > .35 && lat < .6 && !coast[a] && r < .45) return 'd';
    return r < .3 ? 'p' : r < .55 ? 'c' : r < .75 ? 'f' : r < .9 ? 'e' : 'w';
  });
  L.forEach((c, a) => {
    const t = ter[a], riv = 'mhd'.includes(t) ? false : nbL[a].some(b => 'mh'.includes(ter[b])) && R() < .55, dep = [];
    const pool = POOL[t].concat(coast[a] ? ['pei', 'per'] : [], riv ? ['arg'] : []); // v85: argila nas margens dos rios
    if (R() < .7) dep.push(pool[Math.floor(R() * pool.length)]); if (R() < .25) { const d = pool[Math.floor(R() * pool.length)]; if (!dep.includes(d)) dep.push(d); }
    geo[terr[a].n] = t + (riv ? 'r' : '') + (dep.length ? ' ' + dep.join(',') : '');
  });
  // v88: mares do mundo gerado. As células de mar se juntam em zonas de umas 12 células: a semente de cada zona é a
  // célula de mar mais longe das já escolhidas e a zona cresce pela água. Sem sorteio (não muda o resto do mundo).
  const seaC = cells.map((_, i) => i).filter(i => !land.has(i)), K = Math.max(3, Math.round(seaC.length / 12)), zs = [], dz = new Map(seaC.map(i => [i, 1e9]));
  for (let k = 0; k < K && seaC.length; k++) { let b = -1, bd = -1; for (const i of seaC) if (dz.get(i) > bd) { bd = dz.get(i); b = i; } if (k && bd < 2 * sp) break; zs.push(b); for (const i of seaC) dz.set(i, Math.min(dz.get(i), Math.hypot(pts[i][0] - pts[b][0], pts[i][1] - pts[b][1]))); }
  const zc = new Map(zs.map((c, z) => [c, z])), zq = [...zs];
  for (let k = 0; k < zq.length; k++) for (const d of nbr[zq[k]]) if (!land.has(d) && !zc.has(d)) { zc.set(d, zc.get(zq[k])); zq.push(d); }
  const zones = zs.map((c, z) => { const t = new Set(), a = new Set(); for (const [s, v] of zc) if (v === z) for (const d of nbr[s]) { if (ix.has(d)) t.add(ix.get(d)); else if (zc.has(d) && zc.get(d) !== z) a.add(zc.get(d)); } return { n: CIV_SEAS[(z + o.seed) % CIV_SEAS.length] + (z >= CIV_SEAS.length ? ' ' + (Math.floor(z / CIV_SEAS.length) + 1) : ''), x: Math.round(pts[c][0]), y: Math.round(pts[c][1]), t: [...t].sort((p, q) => p - q), a: [...a].sort((p, q) => p - q) }; });
  return { m: { w, h, regions, terr, adj, sea, zones, credit: `Mundo gerado · semente ${o.seed}` }, geo, ter, nbL, coast, R };
}
// MC-10, MC-14 a MC-16: facções geradas, tribos, ruínas e maravilhas naturais
const CIV_C = ['#c8443a', '#3f6fd1', '#d6b33a', '#3f9a6b', '#8a6bbf', '#c86f3a', '#5fae9a', '#b8892f', '#d16aa0', '#7f95a3'];
const CIV_FORM = ['Reino de', 'Império de', 'Confederação de', 'Povo de', 'República de', 'Sultanato de', 'Clãs de'];
function civScenario(o) {
  const W = civMap(o), { m, R } = W, N = m.terr.length, S = CIV_SIZE[o.size], d2 = (a, b) => Math.hypot(m.terr[a].x - m.terr[b].x, m.terr[a].y - m.terr[b].y);
  // capitais longe umas das outras, em terra boa (MC-06)
  const good = m.terr.map((t, i) => i).filter(i => 'pcfeh'.includes(W.ter[i]) && W.nbL[i].length >= 2), caps = [good[Math.floor(R() * good.length)]];
  while (caps.length < S.f) caps.push(good.filter(i => !caps.includes(i)).sort((a, b) => Math.min(...caps.map(c => d2(b, c))) - Math.min(...caps.map(c => d2(a, c))))[0]);
  // cada capital tem por perto um luxo, um estratégico antigo e terra boa
  caps.forEach(c => { const g = m.terr[c].n, s = W.geo[g].split(' '); const ds = new Set((s[1] || '').split(',').filter(Boolean)); ['tri', 'cav'].forEach(d => ds.add(d)); W.geo[g] = 'p' + (s[0].includes('r') ? 'r' : '') + ' ' + [...ds].join(','); const n = W.nbL[c][0]; const gn = m.terr[n].n, sn = W.geo[gn].split(' '); W.geo[gn] = sn[0] + ' ' + [...new Set((sn[1] || '').split(',').filter(Boolean).concat(['fer', R() < .5 ? 'vin' : 'esp']))].join(','); W.ter[c] = 'p'; });
  const used = new Set(m.terr.map(t => t.n).concat(m.regions)), cul = Object.keys(CIV_CUL);
  const f = caps.map((c, k) => {
    const nm = civName(R, used), cu = o.cul && k === 0 ? o.cul : cul[Math.floor(R() * cul.length)];
    return { id: 'c' + k, n: `${CIV_FORM[Math.floor(R() * CIV_FORM.length)]} ${nm}`, c: CIV_C[k], L: civName(R, used) + ' ' + ['I', 'o Velho', 'o Sábio', 'a Grande', 'II'][Math.floor(R() * 5)], ab: CIV_CUL[cu][1], cul: cu, cap: m.terr[c].n, tr: 3, st: 60, nav: cu === 'mar' ? 2 : 1, t: [m.terr[c].n], obj: { n: Math.ceil(N * .4) } };
  });
  const far = i => Math.min(...caps.map(c => d2(i, c)));
  const free = m.terr.map((t, i) => i).filter(i => !caps.includes(i) && !caps.some(c => W.nbL[c].includes(i)));
  const pick = n => { const out = []; for (let k = 0; k < n && free.length; k++) out.push(free.splice(Math.floor(R() * free.length), 1)[0]); return out; };
  const tribes = pick(Math.round(N * .1)), ruins = pick(Math.max(3, Math.round(N / 12))), nat = pick(Math.max(2, Math.round(N / 20)));
  return {
    id: 'civ', map: 'civ', era: 'Civilização', tech: o.era || 'ant', yr: -3000, y: 'mundo gerado', n: 'Modo Civilização', turns: 30, civ: o,
    d: `Mapa aleatório (${S.n.toLowerCase()}, ${CIV_TYPE[o.type].toLowerCase()}), semente ${o.seed}. Cada povo começa com uma aldeia; o resto é ermo a explorar e povoar. Funde aldeias, encontre ruínas, enfrente tribos e chegue ao futuro próximo.`,
    neu: 0, f, ev: [], rebels: tribes.map(i => [m.terr[i].n, 2 + Math.floor(R() * 2), 'Tribo ' + civName(R, used)]),
    ruins: ruins.map(i => m.terr[i].n), nat: nat.map(i => m.terr[i].n), _m: m, _geo: W.geo,
  };
}
// ---------- parte 14: modo Civilização em jogo (MC-07, MC-10 a MC-16, MC-21, MC-22, S-26, F-17, E-01 a E-07, IA-09) ----------
let civOpt = { seed: 2026, size: 'm', type: 'cont', era: 'ant' };
function civSetup(o) {
  civOpt = { ...civOpt, ...o }; const sc = civScenario(civOpt);
  MAPS.civ = sc._m; GEO.civ = sc._geo; delete sc._m; delete sc._geo;
  const k = SCEN.findIndex(s => s.id === 'civ'); if (k >= 0) SCEN[k] = sc; else SCEN.push(sc);
  return sc;
}
// IA-09: agenda do líder, visível no motivo da relação
const AGENDA = {
  mar: ['admira maravilhas', (a, b) => wwCount(b) ? 10 : 0], exr: ['teme exércitos grandes', (a, b) => power(b) > 1.3 * power(a) ? -10 : 0],
  paz: ['aprecia quem vive em paz', (a, b) => Fa(b).ww ? -5 : 8], cie: ['respeita a ciência', (a, b) => Fa(b).tech.length > Fa(a).tech.length ? 8 : 0],
  // v81 (IA-23): mais quatro, e todo líder da IA passa a ter uma, em qualquer cenário
  com: ['valoriza parceiros de comércio', (a, b) => G.routes.some(r => rLive(r) && tk(r.f, r.o) === tk(a, b)) ? 8 : 0],
  fe: ['zela pela própria fé', (a, b) => facFaith(a) && facFaith(b) ? (facFaith(a) === facFaith(b) ? 8 : -6) : 0],
  exp: ['desconfia de impérios em expansão', (a, b) => owned(b).length > 1.4 * owned(a).length ? -8 : 0],
  pal: ['honra a palavra dada', (a, b) => (Fa(b).agr || 0) ? -10 : 5],
};
const agendaOf = n => { const K = Object.keys(AGENDA); let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return K[h % K.length]; }; // a mesma pessoa tem sempre a mesma agenda
const agendaRel = (a, b) => { const A = a !== G.player && Fa(a).agenda && AGENDA[Fa(a).agenda]; if (!A) return null; const v = A[1](a, b); return v ? [`agenda: ${A[0]}`, v] : null; };
function civInit() {
  for (const f of G.order) { const F = Fa(f); G.lv[F.capI] = Math.max(2, G.lv[F.capI] - 1); F.agenda = Object.keys(AGENDA)[Math.floor(rnd() * Object.keys(AGENDA).length)]; F.nFund = 0; }
  G.seen = new Set(); civSee();
}
// MC-11: névoa de guerra do jogador; satélites (K-113) revelam tudo
function civSee() {
  if (!G.seen) return; const me = G.player;
  if (real(me) && has(me, 'sat')) { for (let i = 0; i < G.N; i++) G.seen.add(i); return; }
  owned(me).forEach(i => { G.seen.add(i); G.A[i].forEach(j => G.seen.add(j)); });
}
// MC-12, MC-13, S-26: fundar aldeia (gasta 1 nível de uma cidade vizinha) ou posto avançado (só ouro)
const fundCost = (f, post) => (post ? 6 : 3) + 2 * (Fa(f).nFund || 0);
function civFound(f, j, post) {
  const F = Fa(f); if (!G.sc.civ) return 'Só no modo Civilização.';
  if (G.own[j] !== 'neu' || csOf(j) || G.tr[j] > 0) return 'Escolha um ermo vazio.';
  const src = G.A[j].filter(i => G.own[i] === f && (post || G.lv[i] >= 2)).sort((a, b) => G.lv[b] - G.lv[a])[0];
  if (src == null) return post ? 'O ermo precisa ser vizinho de um território seu.' : 'Precisa de uma vila ou cidade sua ao lado para mandar colonos.';
  if (F.gold < fundCost(f, post)) return 'Ouro insuficiente.';
  if (!spend(f)) return 'Sem pontos de ação.';
  F.gold -= fundCost(f, post); F.nFund = (F.nFund || 0) + 1; if (!post) G.lv[src]--;
  G.own[j] = f; G.tr[j] = 1; G.lv[j] = 1; G.food[j] = 0; G.cul[j] = f; G.occ[j] = 0;
  log(f, `${fname(f)} ${post ? 'ergue um posto avançado' : 'funda uma aldeia'} em ${tname(j)}.`); civTake(f, j, 'neu'); return '';
}
// MC-14 e MC-15: tribo destruída dá ouro; ruína dá um prêmio a quem chega primeiro
function civTake(f, j, d) {
  const F = Fa(f);
  if (d === 'reb' && /^Tribo/.test(G.rl[j] || '')) { F.gold += 6; log(f, `${fname(f)} dispersa a tribo de ${tname(j)} (+6 ouro).`); }
  if (!G.ruin.has(j)) return; G.ruin.delete(j);
  const r = Math.floor(rnd() * 4), t = TECH.filter(t => !t.doc && techOk(f, t) && !has(f, t.k)).sort((a, b) => a.cost - b.cost)[0];
  if (r === 1 && t) { F.tech.push(t.k); log(f, `Nas ruínas de ${tname(j)}, ${fname(f)} aprende ${tName(t.k)}.`); }
  else if (r === 2) { G.tr[j] += 2; log(f, `Sobreviventes das ruínas de ${tname(j)} se juntam a ${fname(f)} (+2 tropas).`); }
  else if (r === 3 && f === G.player && G.seen) { G.m.terr.forEach((t, i) => { if (t.r === G.m.terr[j].r) G.A[i].concat(i).forEach(k => G.seen.add(k)); }); F.gold += 4; log(f, `Mapas antigos nas ruínas de ${tname(j)} revelam a região.`); }
  else { F.gold += 12; log(f, `${fname(f)} acha um tesouro nas ruínas de ${tname(j)} (+12 ouro).`); }
  F.gp = F.gp || {}; F.gp.exp = (F.gp.exp || 0) + 5; // F-17
}
// E-01 a E-07: o mundo muda de era com a tecnologia mais avançada; tribos viram cidades-estado
const CIV_ERA = ['ant', 'med', 'pol', 'w1', 'w2', 'gf', 'gf', 'gf'];
function civRound() {
  const e = Math.max(0, ...G.order.filter(f => Fa(f).alive).flatMap(f => Fa(f).tech.map(k => TK[k] ? TK[k].e : 0)));
  const k = CIV_ERA[Math.max(ERA_LV[G.sc.tech] ?? 0, e)];
  if (ERA[k] && G.era !== ERA[k]) { G.era = ERA[k]; G.air = airOf({ tech: k }); log(null, `O mundo entra em: ${ERA[k].n}.`); if (G.round > 1) eraCrisis(); }
  for (let i = 0; i < G.N; i++) if (G.own[i] === 'reb' && /^Tribo/.test(G.rl[i] || '') && rnd() < .015) {
    G.own[i] = 'neu'; G.tr[i] = Math.max(4, G.tr[i]); G.cs[i] = { t: Object.keys(CS)[i % 6], inf: {}, mis: Object.keys(MIS)[i % 3] }; log(null, `A tribo de ${tname(i)} se assenta e vira cidade-estado.`);
  }
  civSee();
}
// MC-21: calendário que corre rápido na Antiguidade e devagar no fim
const civYear = () => { const p = Math.min(1, (G.round - 1) / Math.max(1, G.rounds - 1)), y0 = { ant: -3000, med: 600, pol: 1500 }[G.sc.tech] ?? -3000, y = Math.round(y0 + (2025 - y0) * Math.pow(p, .6)); return y < 0 ? `${-y} a.C.` : `${y} d.C.`; };
function aiCiv(f) {
  const F = Fa(f); if (!G.sc.civ) return;
  for (let n = 0; n < 2 && F.pa > 1; n++) {
    const c = G.own.map((o, j) => j).filter(j => G.own[j] === 'neu' && !csOf(j) && !G.tr[j] && G.A[j].some(i => G.own[i] === f));
    const best = c.sort((a, b) => (G.ruin.has(b) * 3 + G.dep[b].length + G.nat.has(b) * 2) - (G.ruin.has(a) * 3 + G.dep[a].length + G.nat.has(a) * 2))[0];
    if (best == null || (civFound(f, best, false) && civFound(f, best, true))) break;
  }
}
function civOptsHtml() {
  const b = (k, v, t) => `<button class="mini ${civOpt[k] === v ? 'pri' : ''}" data-a="civo" data-k="${k}" data-v="${v}">${t}</button>`;
  return `<p><b>Mundo:</b> ${Object.entries(CIV_SIZE).map(([k, s]) => b('size', k, `${s.n} (${s.t}, ${s.f} povos)`)).join(' ')}</p><p>${Object.entries(CIV_TYPE).map(([k, n]) => b('type', k, n)).join(' ')}</p>
    <p><b>Começo:</b> ${Object.entries(CIV_START).map(([k, n]) => b('era', k, n)).join(' ')}</p>
    <p><b>Semente:</b> <input id="civSeed" value="${civOpt.seed}" inputmode="numeric" size="8"> <button class="mini" data-a="civs">Usar</button> <button class="mini" data-a="civr">Sortear</button> <span class="hint">o mesmo código gera o mesmo mundo</span></p>`;
}
civSetup({});
// ---------- parte 15: acabamento (UI-09 a UI-14, E-35, crises de era, S-23, T-21) ----------
// UI-11: bônus de ataque (o mesmo do combate) e chance de vencer atacando até o fim
function atkBonus(i, j) {
  const a = G.own[i], A = Fa(a), aw = armyOf(a), dw = armyOf(G.own[j]), hc = OPEN.includes(G.ter[j]) && (aw.includes('cav') || aw.includes('kni')) && !dw.includes('lin');
  return armyAtk(aw, j) + (hc ? 1 : 0) + ((G.win[i] || 0) >= (pol(a, 'dis') ? 2 : 3) ? 1 : 0) + (prin(i, 'gue') && G.fai[j] !== G.fai[i] ? 1 : 0) + genBonus(a, i) + (A.ofs ? 1 : 0) + (G.bld[i].some(k => STRUCT[k].atk && nb(i, k)) ? 1 : 0) + (A.camp && hasW(a, 'csg') ? 1 : 0) + ldCB(a, j, 'atk') + ((A.asup || {})[j] === G.round ? 1 : 0); // v90: apoio aéreo
}
// v52: guarda o resultado por par e tamanho das tropas; oddsLeft diz quantas tropas sobram, em média, quando o ataque vence
const OC = new Map(); let oddsLeft = 0;
function odds(i, j) { const key = [i, j, G.tr[i], G.tr[j], G.own[i], G.own[j], G.round, G.turnF, Fa(G.own[i]).ofs ? 1 : 0].join(), c = OC.get(key); if (c) { oddsLeft = c[1]; return c[0]; } if (OC.size > 600) OC.clear(); const r = odds0(i, j); OC.set(key, [r, oddsLeft]); return r; }
function odds0(i, j) { // ponytail: 300 simulações com Math.random, sem empates táticos nem canhão
  const [ad0] = diceFor(i, j), cap = ad0 < Math.min(3, G.tr[i] - 1) ? ad0 : 3, up = atkBonus(i, j), db = defBonus(j, i), d6r = () => 1 + Math.floor(Math.random() * 6);
  let win = 0, left = 0;
  for (let n = 0; n < 300; n++) {
    let a = G.tr[i], d = G.tr[j];
    while (a > 1 && d > 0) {
      const R = Array.from({ length: Math.min(cap, a - 1) }, d6r).sort((x, y) => y - x), D = Array.from({ length: Math.min(3, d) }, d6r).sort((x, y) => y - x);
      R[0] = Math.min(6, R[0] + up); D[0] = Math.min(6, D[0] + db);
      for (let k = 0; k < Math.min(R.length, D.length); k++) R[k] > D[k] ? d-- : a--;
    }
    if (d <= 0) { win++; left += a; }
  }
  oddsLeft = win ? left / win : 0;
  return win / 300;
}
// UI-14: pontos de cada facção a cada rodada, para o gráfico do fim
function histPush() { G.hist = G.hist || []; G.hist.push(G.order.reduce((o, f) => (o[f] = Fa(f).alive ? score(f) : null, o), {})); }
function histChart() {
  const H = G.hist || []; if (H.length < 2) return '';
  const vals = H.flatMap(h => Object.values(h).filter(v => v != null)), lo = Math.min(0, ...vals), hi = Math.max(1, ...vals), W = 560, Hh = 160;
  const x = k => (k / (H.length - 1) * W).toFixed(1), y = v => (Hh - (v - lo) / (hi - lo) * Hh).toFixed(1);
  const lines = G.order.filter(f => Fa(f).entered).map(f => `<polyline fill="none" stroke="${Fa(f).c}" stroke-width="2" points="${H.map((h, k) => h[f] == null ? '' : x(k) + ',' + y(h[f])).filter(Boolean).join(' ')}"/>`).join('');
  return `<h4>Pontos ao longo da partida</h4><svg class="hist" viewBox="-4 -4 ${W + 8} ${Hh + 8}" role="img" aria-label="Gráfico de pontos por facção"><line x1="0" y1="${y(0)}" x2="${W}" y2="${y(0)}" stroke="#ffffff22"/>${lines}</svg><p class="hint">Da rodada 1 à ${H.length}. As cores são as da tabela.</p>`;
}
const KEY_EV = /vence|perto da vitória|eliminad|perde a capital|Congresso Mundial:|O mundo entra|maravilha|funda a fé|surge em|Revolta|crise|Crise|Acidente|Era de ouro|era de ouro|sombria|heroica/;
const timeline = () => G.log.filter(l => KEY_EV.test(l[1])).slice(0, 12).reverse().map(l => `<li><b>${l[2]}</b> ${esc(l[1])}</li>`).join('');
// UI-09: o que aconteceu desde o seu último turno
const news = () => { const me = G.player; return G.log.filter(l => l[2] >= G.round - 1 && l[0] !== me && (l[0] == null || KEY_EV.test(l[1]) || /você|sua|seu/i.test(l[1]) || owned(me).some(i => l[1].includes(tname(i))))).slice(0, 5); };
// UI-12: dica curta na primeira vez que cada sistema abre
const TIPS = {
  routes: 'Comércio: rotas rendem ouro e trazem bens para a sua rede. Cada mercado, porto ou banco permite uma rota.',
  dipl: 'Diplomacia: propostas não gastam ação. Passe o mouse num botão para ver se a facção aceita e por quê.',
  govm: 'Governo: a cultura compra cívicas; cada cívica libera governos e políticas, e o governo define quantas políticas cabem.',
  figm: 'Personagens: grandes figuras nascem das construções certas. Use quando quiser; espiões ficam no painel do território inimigo.',
  vicm: 'Vitórias: acompanhe aqui quem está perto de vencer. Quem passa de 75% vira alvo de todos.',
  catalog: 'Catálogo: tudo o que existe para construir, com o que cada obra exige. As obras que cabem agora aparecem no painel de ações.',
  techs: 'Tecnologias: escolher a pesquisa não gasta ação. O saber de cada turno vai para ela sozinho.',
};
function tipOnce(k) {
  if (!TIPS[k] || !G || G.auto) return;
  try { const s = JSON.parse(localStorage.getItem('sob_tips') || '{}'); if (s[k]) return; s[k] = 1; localStorage.setItem('sob_tips', JSON.stringify(s)); } catch (e) { return; }
  toast(TIPS[k]);
}
// T-21: mercado mundial (modo Civilização). Bem raro custa mais; a compra vale 5 turnos
const mktPrice = d => { const n = G.order.filter(f => Fa(f).alive && real(f) && goodsAll(f).has(d)).length; return Math.round((DEP[d].mk ? 10 : 6) * (1 + 1.5 / (1 + n))); };
function buyGood(f, d) {
  const F = Fa(f), p = mktPrice(d); if (!G.sc.civ) return 'Mercado mundial só no modo Civilização.';
  if (!G.order.some(o => o !== f && Fa(o).alive && real(o) && goodsAll(o).has(d))) return 'Ninguém produz esse bem para vender.';
  if (F.gold < p) return 'Ouro insuficiente.';
  F.gold -= p; F.buy = F.buy || {}; F.buy[d] = G.round + 5; log(f, `${fname(f)} compra ${DEP[d].n.toLowerCase()} no mercado mundial por ${p} ouro.`); return '';
}
const bought = f => { const b = Fa(f).buy || {}; return Object.keys(b).filter(d => b[d] >= G.round); };
// S-23: classes sociais (modo Civilização). Cada classe grande cobra o que precisa
function classes(f) {
  const n = { cam: 0, art: 0, mer: 0, eru: 0 }, Z = { agr: 'cam', pec: 'cam', pes: 'cam', flo: 'cam', min: 'art' };
  owned(f).forEach(i => G.bld[i].forEach(k => { const S = STRUCT[k]; if (S.z && Z[S.z]) n[Z[S.z]]++; else if (['ofi', 'fab', 'fun', 'zin'].includes(k)) n.art++; else if (['mer', 'ban', 'por', 'bol'].includes(k)) n.mer++; else if (['aca', 'uni', 'lab', 'bib'].includes(k)) n.eru++; }));
  return n;
}
function classHap(f) {
  if (!G.sc.civ || !real(f)) return 0; const c = classes(f);
  return -(c.eru >= 3 && !countB(f, 'uni') ? 1 : 0) - (c.mer >= 3 && !myRoutes(f).length ? 1 : 0) - (c.art >= 3 && luxOf(f) < 2 ? 1 : 0) - (c.cam >= 6 && !countB(f, 'tem') ? 1 : 0);
}
// crises de era (modo Civilização): na virada de era, uma crise de 10 rodadas para todos
function eraCrisis() {
  const alive = G.order.filter(f => Fa(f).alive && real(f)), k = ['queda', 'inv', 'pet'][Math.floor(rnd() * (G.era === ERA.w1 || G.era === ERA.w2 || G.era === ERA.gf ? 3 : 2))];
  G.crise = { k, u: G.round + 10 };
  if (k === 'queda') { alive.sort((a, b) => owned(b).length - owned(a).length).slice(0, 2).forEach(f => { Fa(f).stab = Math.max(0, Fa(f).stab - 15); }); log(null, 'Crise de era: queda de impérios. Os maiores perdem estabilidade.'); }
  if (k === 'inv') { const e = G.own.map((o, i) => i).filter(i => G.own[i] === 'neu' && !csOf(i)).sort(() => rnd() - .5).slice(0, 3); e.forEach(i => { G.own[i] = 'reb'; G.tr[i] = 4; G.rl[i] = 'Tribo invasora'; }); log(null, `Crise de era: invasões em ondas${e.length ? ' em ' + e.map(tname).join(', ') : ''}.`); }
  if (k === 'pet') log(null, 'Crise de era: crise do petróleo. Quem não tem petróleo nem combustível perde 15% do ouro por 10 rodadas.');
  if (!G.auto) toast(G.log[0][1]);
}
// UI-12: guia em camadas. Primeiro o turno básico; depois comércio, diplomacia, governo e vitórias
const GUIDE = [
  [['ref', 'Posicione os reforços clicando nos seus territórios'], ['atk', 'Para atacar, clique num território seu e depois num vizinho inimigo (é opcional)'], ['obra', 'Clique num território seu e ponha uma obra na fila'], ['res', 'Escolha uma pesquisa'], ['end', 'Encerre o turno']],
  [['routes', 'Abra Comércio e veja onde cabem rotas'], ['dipl', 'Abra Diplomacia e veja o que cada facção aceita'], ['govm', 'Abra Governo e fé'], ['vicm', 'Abra Vitórias e veja quem está perto de vencer']],
  [['lens', 'Troque a lente do mapa (Relevo, Terreno, Recursos…) e leia a legenda'], ['empire', 'Numa região sua, abra o Rendimento da região e depois o Resumo do império'], ['techs', 'Abra a Árvore de tecnologias e veja o que está por descobrir'], ['sup', 'Numa região sua, abra Abastecimento e mande comida ou produção a outra']],
];
let guideLv = (() => { try { return +(localStorage.getItem('sob_guia') || 0); } catch (e) { return 9; } })();
const guideSet = v => { guideLv = v; try { localStorage.setItem('sob_guia', String(v)); } catch (e) { } };
function guideDone(k) {
  const me = G.player, F = Fa(me), g = G.guide || (G.guide = {}); if (g[k]) return true;
  const ok = k === 'ref' ? G.turnF === me && G.phase !== 'ref' : k === 'camp' ? !!F.camp : k === 'obra' ? owned(me).some(i => G.q[i].length) : k === 'res' ? !!F.res : k === 'end' ? G.round > 1 : false;
  if (ok) g[k] = 1; return ok;
}
// v52 (UI-25): conselheiro de turno. Lista o que está parado, esquecido ou em risco, cada item com o atalho que resolve
// maior chance de um vizinho inimigo tomar o território i atacando até o fim
function riskOf(i) {
  const me = G.own[i]; let p = 0, w = -1;
  for (const j of G.A[i]) if (real(G.own[j]) && hostile(G.own[j], i) && G.tr[j] > 1 && G.own[j] !== me) { const x = odds(j, i); if (x > p) { p = x; w = j; } }
  return [p, w];
}
function advice() {
  const me = G.player, F = Fa(me), T = owned(me), L = [];
  if (G.turnF !== me || G.over) return L;
  const add = (ic, t, k, lab, i) => L.push({ ic, t, k, lab, i });
  if (G.offers.length || (G.dem && G.dem.to === me)) add('🤝', 'Há proposta diplomática esperando a sua resposta.', 'dipl', 'Responder');
  if (!F.res && Object.values(TK).some(t => techOk(me, t))) add('🔬', 'Nenhuma pesquisa em andamento: o saber deste turno se perde.', 'techs', 'Escolher pesquisa');
  if ((F.gf || []).length) add('🌟', `${F.gf.map(t => GF[t].n).join(', ')} à sua espera.`, 'fig', 'Usar');
  const cv = CIVIC.filter(c => civOk(me, c) && F.cu >= civCost(c));
  if (cv.length && !anar(me)) add('🎭', `Cultura suficiente para adotar ${cv[0].n}${cv.length > 1 ? ' ou outra cívica' : ''}.`, 'civ', 'Ver cívicas');
  if (Object.keys(slots(me)).some(t => freeSlot(me, t) > 0 && Object.entries(POL).some(([k, p]) => p.t === t && civ(me, p.c) && !pol(me, k)))) add('📜', 'Há vaga de política livre e uma política que cabe nela.', 'pol', 'Ver políticas');
  if (!F.pan && has(me, 'mis') && F.cu >= 10) add('🙏', 'Você já pode escolher um panteão.', 'fe', 'Ver crenças');
  if (govrN(me) < govrMax(me) && T.some(i => !govrAt(i))) add('🧑‍💼', `${govrMax(me) - govrN(me)} governador(es) sem território.`, 'gvr', 'Nomear');
  if (myRoutes(me).length < routeMax(me) && F.gold >= ECON.route && routeCands(me).length) add('🚢', 'Há vaga de rota comercial e uma rota possível.', 'routes', 'Ver rotas');
  const risk = T.map(i => [i, ...riskOf(i)]).filter(x => x[1] >= .5).sort((a, b) => (b[0] === F.capI) - (a[0] === F.capI) || b[1] - a[1]).slice(0, 3);
  for (const [i, p, w] of risk) add('⚠', `${tname(i)}${i === F.capI ? ' (capital)' : ''} em risco: ${tname(w)} tem ${G.tr[w]} tropas contra as suas ${G.tr[i]} e venceria ${Math.round(100 * p)}% das vezes.`, 'sel', 'Ver', i);
  return L;
}
// v55 (UI-29): relatório da rodada. Ao encerrar o turno o jogo guarda um retrato (repMark); quando a vez volta,
// repBuild compara o retrato com o agora e separa a crônica em: seu império, contra você e o mundo.
function repMark() { const me = G.player; G.rep0 = { n: G.logN || 0, mine: owned(me), cnt: Object.fromEntries(G.order.map(f => [f, owned(f).length])), alive: G.order.filter(f => Fa(f).alive) }; }
function repBuild() {
  const z = G.rep0, me = G.player; if (!z) return G.rep = null;
  const L = G.log.slice(0, Math.min(80, (G.logN || 0) - z.n)).reverse(), my = fname(me), now = new Set(owned(me));
  const lost = z.mine.filter(i => !now.has(i)), won = [...now].filter(i => !z.mine.includes(i));
  const mine = L.filter(l => l[0] === me).map(l => l[1]);
  const vs = L.filter(l => l[0] !== me && l[1].includes(my)).map(l => l[1]);
  const conq = {}; L.forEach(l => { if (l[0] !== me && / conquista /.test(l[1]) && !l[1].includes(my)) conq[l[0]] = (conq[l[0]] || 0) + 1; });
  const dl = f => owned(f).length - (z.cnt[f] || 0);
  const world = G.order.filter(f => f !== me && Fa(f).alive && (dl(f) || conq[f])).sort((a, b) => Math.abs(dl(b)) - Math.abs(dl(a))).map(f => `${fname(f)}: ${z.cnt[f] || 0} → ${owned(f).length} território${owned(f).length === 1 ? '' : 's'}${conq[f] ? ` (${conq[f]} conquista${conq[f] > 1 ? 's' : ''})` : ''}.`);
  z.alive.filter(f => !Fa(f).alive).forEach(f => world.unshift(`${fname(f)} foi eliminado.`));
  L.forEach(l => { if (l[0] !== me && !l[1].includes(my) && /Alerta|alian|guerra a |paz com|maravilha|independ|Revolta em|coaliz/i.test(l[1]) && !/ conquista /.test(l[1])) world.push(l[1]); });
  const top = G.order.filter(f => Fa(f).alive).sort((a, b) => owned(b).length - owned(a).length).slice(0, 3).map(f => `${fname(f)} ${owned(f).length}`).join(' · ');
  G.chg = G.own.map((o, i) => i).filter(i => lost.includes(i) || won.includes(i));
  G.rep = { r: G.round, lost: lost.map(i => `${tname(i)} agora é de ${real(G.own[i]) ? fname(G.own[i]) : 'rebeldes'}`), won: won.map(tname), mine, vs, world: world.slice(0, 7), top };
}
function reportHtml() {
  const R = G.rep, opn = G.round <= openR() ? `<p class="hint opn">🛡 Abertura: nenhuma capital pode ser atacada até o fim da rodada ${openR()}. Use esse tempo para crescer e erguer defesas.</p>` : G.heg ? `<p class="hint opn">⚠ ${G.heg === G.player ? 'Você domina o mapa. Os rivais se unem contra você: fazem trégua entre si, miram os seus territórios e podem romper tréguas antigas. Reforce as fronteiras.' : esc(fname(G.heg)) + ' domina o mapa. Os rivais se unem contra ela: é a hora de atacá-la junto com eles ou de propor trégua aos demais.'}</p>` : '';
  if (!R || R.r !== G.round || G.turnF !== G.player) return opn;
  const ul = (t, a, c) => a.length ? `<p class="rph ${c || ''}">${t}</p><ul>${a.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul>` : '';
  const quiet = !(R.lost.length + R.won.length + R.mine.length + R.vs.length + R.world.length);
  return `<details class="advr rep" open><summary><b>Desde o seu último turno</b> <span class="hint">${R.lost.length ? `você perdeu ${R.lost.length} território(s)` : R.vs.length ? 'houve ações contra você' : quiet ? 'rodada calma' : 'veja o que mudou'}</span></summary>
    ${ul('⚠ Territórios perdidos', R.lost, 'bad')}${ul('⚔ Contra você', R.vs, 'bad')}${ul('✓ Territórios ganhos', R.won, 'good')}${ul('🏛 No seu império', R.mine)}${ul('🌍 No mundo', R.world)}
    ${quiet ? '<p class="hint">Nada de relevante aconteceu com você nem com os rivais.</p>' : ''}${opn}<p class="hint">Maiores potências em territórios: ${esc(R.top)}.</p></details>`;
}
function advisorHtml(L) {
  if (G.turnF !== G.player || G.over) return '';
  return `<div class="advr"><b>Conselheiro</b> <span class="hint">${L.length ? L.length + ' ponto(s) de atenção neste turno' : 'nada pendente'}</span>${L.length ? `<ul>${L.map(x => `<li><span>${x.ic} ${esc(x.t)}</span><button class="mini" data-a="adv" data-k="${x.k}"${x.i != null ? ` data-i="${x.i}"` : ''}>${x.lab}</button></li>`).join('')}</ul>` : '<p class="hint">✓ Pesquisa, obras, governo e fronteiras em ordem.</p>'}</div>`;
}
function guideHtml() {
  if (!G || G.auto || G.over || !G.player || guideLv >= GUIDE.length) return '';
  const st = GUIDE[guideLv].map(([k, t]) => [guideDone(k), t]);
  if (st.every(s => s[0])) { guideSet(guideLv + 1); toast(guideLv < GUIDE.length ? 'Guia: próxima etapa liberada.' : 'Guia concluído. Bom jogo!'); return guideHtml(); }
  return `<div class="guide"><b>Guia · etapa ${guideLv + 1} de ${GUIDE.length}</b> <button class="mini" data-a="guidex">Ocultar guia</button><ul>${st.map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${t}</li>`).join('')}</ul></div>`;
}
const mktHtml = me => { const g = goods(me), L = Object.keys(DEP).filter(d => !g.has(d) && G.order.some(o => o !== me && Fa(o).alive && real(o) && goodsAll(o).has(d))); return `<h4>Mercado mundial</h4><p class="hint">Compre o acesso a um bem por 5 turnos. O preço sobe quando poucos produzem.</p><p>${L.map(d => `<button class="mini" data-a="buy" data-d="${d}" ${Fa(me).gold >= mktPrice(d) ? '' : 'disabled'}>${DEP[d].ic} ${esc(DEP[d].n)} ${mktPrice(d)}💰</button>`).join(' ') || 'Nada à venda agora.'}</p>${bought(me).length ? `<p class="hint">Comprado: ${bought(me).map(d => DEP[d].n).join(', ')}</p>` : ''}`; };
const coloPair = f =>{ for (const i of owned(f).filter(i => G.lv[i] >= 3).sort((a, b) => G.lv[b] - G.lv[a])) { const j = G.A[i].find(j => G.own[j] === f && G.lv[j] === 1 && !occupied(j)); if (j != null) return [i, j]; } return null; };
const paOf = f => 99 || ECON.pa + agePA(f) + (has(f, 'adm') ? 1 : 0) + ({ rep: 1, abs: 1, dem: 2 }[gov(f)] || 0) + Math.min(2, Math.floor(owned(f).filter(i => G.lv[i] >= 3).length / 3)); // S-04
const troopCost = f => Math.max(1, Math.round(((has(f, 'con') ? 1 : ECON.troop) - (gov(f) === 'feu' || gov(f) === 'jun' ? 1 : 0)) * (pol(f, 'csc') ? .75 : 1) * (pol(f, 'smp') ? 1.25 : 1))); // G-05, G-20
// ---------- obras em turnos (parte 2: P-01 a P-04, P-08, P-11) ----------
// pedra barateia muralhas, templos e maravilhas; madeira, portos, oficinas e quartéis (R-25, R-26)
const CHEAP = { ped: ['for', 'tem', 'mar', 'cas', 'cat', 'aqu'], mad: ['por', 'ofi', 'qua', 'pal', 'ser'], arg: ['ofi', 'cel', 'aqu'], ura: ['nuc'], bau: ['bae'], trr: ['elc', 'sol'] }; // v84: argila, urânio, bauxita e terras raras
// jazidas que o jogador vê: as de era avançada (hid) só depois da tecnologia que as revela
const depSeen = i => G.dep[i].filter(d => !DEP[d].hid || G.auto || has(G.player, REVEAL[d]));
const STONE = ['for', 'tem', 'mon', 'pdr', 'cas', 'cat']; // Grandes Pirâmides (C-200)
const pCost = (f, k, i) => {
  const g = real(f) ? goods(f) : new Set(), c = Object.entries(CHEAP).some(([d, ks]) => ks.includes(k) && g.has(d)), p = STONE.includes(k) && hasW(f, 'pir');
  const t = i == null || nb(i, 'tun') ? 1 : STRUCT[k].road ? ({ m: 2, w: 2, d: 1.5 }[G.ter[i]] || 1) : ({ m: 1.25, w: 1.25 }[G.ter[i]] || 1); // L-11; v26: relevo encarece obras
  const gv = (!STRUCT[k].wonder && pol(f, 'obr') ? .85 : 1) * (STRUCT[k].road && pol(f, 'est') ? .5 : 1) * (k === 'cas' && gov(f) === 'feu' ? .75 : 1) * (STRUCT[k].wonder && gov(f) === 'abs' ? .75 : 1) * (gov(f) === 'pce' && ['zin', 'zen'].includes(STRUCT[k].need) ? .75 : 1) * (STRUCT[k].wonder ? 1 - ldv(f, 'MV') / 100 : 1); // v40: LD-MV // G-10 // G-22, G-05, G-07
  return Math.round(STRUCT[k].pc * G.len.k * (has(f, 'eng') ? .75 : 1) * (c ? .75 : 1) * (p ? .75 : 1) * t * gv);
};
const qMax = f => has(f, 'adm') ? 5 : 3;
function prodOf(i) {
  return real(G.own[i]) ? Math.max(1, Math.round(yieldOf(i).prod * (govrAt(i) === 'int' ? (govrLv(i) > 1 ? 1.4 : 1.25) : 1) * (1 + G.bld[i].reduce((s, k) => s + (nb(i, k) && STRUCT[k].pm || 0), 0)) * (gov(G.own[i]) === 'ppu' ? 1.25 : 1) * (G.spf && G.spf[i] && G.spf[i].gre >= G.round ? .5 : 1))) : 0; // C-47, G-09 // F-03; v87: greve
}
const queued = (i, k) => G.q[i].some(x => x.k === k);
const hasWonder = f => owned(f).some(j => built(j, 'mar') || queued(j, 'mar'));
const eraLv = () => ERA_LV[G.sc.tech] ?? 1;
const wwTaken = k => G.bld.some(b => b.includes(k)); // maravilha do mundo já existe em algum lugar
const goodOk = (f, alts) => { const g = goods(f); return alts.some(a => a.split('+').every(d => g.has(d))); };
// parte 4: requisitos de uma obra que não dependem do território (era, tecnologia, bens, maravilhas)
function reqF(f, k) {
  const S = STRUCT[k];
  if (S.air && !G.air) return 'sem aviação nesta era';
  if (S.era != null && eraLv() < S.era) return 'era posterior';
  if (S.eraMax != null && eraLv() > S.eraMax) return 'de uma era anterior';
  if (S.tech && !has(f, S.tech)) return 'exige ' + tName(S.tech);
  if (S.wonder && !S.ww && (!has(f, S.req) || hasWonder(f))) return 'exige ' + tName(S.req) + ' (uma por facção)';
  if (S.ww && wwTaken(k)) return 'já construída no mundo';
  if (S.good && !goodOk(f, S.good)) { // UI-03: diz se o bem existe mas está fora da rede
    const all = goodsAll(f), off = S.good.some(a => a.split('+').every(d => all.has(d)));
    return 'exige ' + S.good.map(a => a.split('+').map(d => DEP[d].n).join(' e ')).join(' ou ') + (off ? ' ligado à rede: você explora, mas fora dela; ligue com estrada ou porto' : ' explorado');
  }
  if (S.needE && !countB(f, S.needE)) return 'exige ' + sName(S.needE) + ' no império';
  return '';
}
function canQueue(f, k, i) {
  const S = STRUCT[k];
  if (G.own[i] !== f || built(i, k) || queued(i, k) || G.q[i].length >= qMax(f)) return false;
  if (S.sea && !coastal(i)) return false;
  if (S.z && (zoneFree(i) < 1 || !zoneOk(k, i))) return false;
  if (!S.z && (S.coast && !coastal(i) || S.lv && G.lv[i] < S.lv)) return false;
  if (S.need && ![].concat(S.need).some(b => built(i, b))) return false;
  if (S.dep && !S.dep.some(d => G.dep[i].includes(d))) return false;
  if (S.rioReq && !G.riv[i] || S.noRio && G.riv[i] || S.terReq && !S.terReq.includes(G.ter[i])) return false;
  if (S.needA && !built(i, S.needA)) return false;
  if (S.near && ![i, ...G.A[i]].some(j => S.near.includes(G.ter[j]))) return false;
  if (S.ww && owned(f).some(j => queued(j, k))) return false;
  return !reqF(f, k);
}
// turnos que faltam para cada item da fila, somando a produção atual em sequência
function qEta(i) {
  const p = prodOf(i) + supNet(i, 'prod'), f = G.own[i]; let acc = 0;
  return G.q[i].map(x => { acc += pCost(f, x.k, i) - x.p; return p ? Math.ceil(acc / p) : Infinity; });
}
const rushCost = (f, i, n) => { const x = G.q[i][n]; return x ? (pCost(f, x.k, i) - x.p) * (STRUCT[x.k].wonder ? ECON.rushW : ECON.rush) * (gov(f) === 'rme' ? .75 : 1) : 0; };
const canRush = (f, i, n) => { const x = G.q[i][n]; return !!x && G.own[i] === f && Fa(f).bldOn && x.t < G.round && Fa(f).gold >= rushCost(f, i, n); };
function finishWork(i, n) {
  const f = G.own[i], x = G.q[i].splice(n, 1)[0]; G.bld[i].push(x.k); Fa(f).nB++;
  log(f, `${fname(f)} conclui ${sName(x.k)} em ${tname(i)}.`);
  if (STRUCT[x.k].wonder) era(f, G.bld.filter(b => b.some(k => STRUCT[k].wonder)).length === 1 ? 3 : 1, `concluiu ${sName(x.k)}`); // E-10
  if (STRUCT[x.k].wonder) gainCard(f); // v79: maravilha concluída rende carta de gestão
  if (STRUCT[x.k].ww) for (let j = 0; j < G.N; j++) { const n0 = G.q[j].length; G.q[j] = G.q[j].filter(y => y.k !== x.k); if (G.q[j].length < n0 && real(G.own[j])) log(G.own[j], `${fname(G.own[j])} perde a obra de ${sName(x.k)}: outra facção terminou primeiro.`); }
}
// v63 (P-14): foco de produção. Região sem obra na fila não perde a produção: ela vira o recurso do foco escolhido.
// r = quantos ⚒ valem 1 unidade; tech = tecnologia que libera o foco. O foco padrão é a alimentação. Vale só para o jogador (a IA segue como antes).
const FOCO = {
  com: { ic: '🌾', n: 'Alimentação', un: 'comida', r: 3, d: 'Vira comida no estoque da região, que cresce de porte mais depressa e resiste à fome.' },
  our: { ic: '💰', n: 'Riqueza', un: 'ouro', r: 4, tech: 'com', d: 'Vira ouro no tesouro do império. A república mercantil rende 50% a mais.' },
  sab: { ic: '🔬', n: 'Ciência', un: 'saber', r: 5, tech: 'esc', d: 'Vira saber para a pesquisa em andamento.' },
  cul: { ic: '🎭', n: 'Cultura', un: 'cultura', r: 4, tech: 'alv', d: 'Vira cultura, que paga as cívicas e as crenças.' },
  fes: { ic: '🎉', n: 'Festividades', un: 'estabilidade', r: 6, tech: 'civ', d: 'Vira estabilidade para o império, até +3 por turno somando todas as regiões.' },
};
const focoWhy = (f, k) => { const t = FOCO[k].tech; return t && !has(f, t) ? `exige a tecnologia ${tName(t)}` : ''; };
const focoOf = i => { const f = G.own[i], k = f === G.player && G.foc && G.foc[i]; return k && FOCO[k] && !focoWhy(f, k) ? k : 'com'; };
// v76 (P-14): fila vazia não é pendência. Região sem obra produz o foco dela, sem aviso e sem exigir escolha.
const focoGain = (i, k) => Math.max(1, Math.round((prodOf(i) + supNet(i, 'prod')) / FOCO[k].r * (k === 'our' && gov(G.own[i]) === 'rme' ? 1.5 : 1)));
function focoApply(f, i) {
  const F = Fa(f), k = focoOf(i), g = focoGain(i, k);
  if (k === 'com') G.food[i] += g;
  else if (k === 'our') F.gold += g;
  else if (k === 'sab') F.sci += g;
  else if (k === 'cul') F.cu = (F.cu || 0) + g;
  else if (k === 'fes') { const v = Math.min(g, 3 - (F.fesN || 0)); F.fesN = (F.fesN || 0) + v; F.stab = Math.min(100, F.stab + v); }
}
// caixa do foco na aba de obras da região
function focoBox(i) {
  const me = G.player, fk = focoOf(i), idle = !G.q[i].length, lock = Object.keys(FOCO).filter(k => focoWhy(me, k));
  return `<details class="rbox foco"${idle ? ' open' : ''}><summary><h5>Foco da produção: ${FOCO[fk].ic} ${FOCO[fk].n} <span class="hint">${idle ? 'ativo: a região está produzindo' : 'vale quando a fila esvaziar'}</span></h5></summary>
    <p class="hint">Construir é opcional. Sem obra na fila, os ${prodOf(i) + supNet(i, 'prod')} ⚒ desta região viram o que você escolher aqui.</p>
    <div class="cats">${Object.keys(FOCO).map(k => { const w = focoWhy(me, k); return `<button class="mini ${k === fk ? 'on' : ''}" data-a="foco" data-i="${i}" data-k="${k}" aria-pressed="${k === fk}" ${w ? 'disabled' : ''} title="${esc(FOCO[k].d + (w ? ' Bloqueado: ' + w + '.' : ''))}">${FOCO[k].ic} ${FOCO[k].n} <small>${w ? '🔒' : '+' + focoGain(i, k)}</small></button>`; }).join('')}</div>
    <p class="hint adv">${FOCO[fk].ic} <b>${FOCO[fk].n}:</b> +${focoGain(i, fk)} de ${FOCO[fk].un} por turno. ${esc(FOCO[fk].d)}</p>
    ${lock.length ? `<p class="hint">🔒 ${lock.map(k => `${FOCO[k].n} ${esc(focoWhy(me, k))}`).join('; ')}.</p>` : ''}
    <p class="hint"><button class="mini" data-a="focoAll" data-k="${fk}" title="Põe este foco em todas as suas regiões. Cada uma só o usa quando a fila dela esvazia.">Usar ${FOCO[fk].n} em todas as regiões</button></p></details>`;
}
// produção do território entra no item do topo; o excesso passa ao seguinte
function produce(f) {
  const foc = f === G.player ? !G.auto : G.diff === 2 && real(f); if (foc) Fa(f).fesN = 0; // P-14: vale para o jogador; no Difícil, a IA também aproveita (em comida). Com a IA ligada sempre, as simulações deram mais vitórias por domínio
  for (const i of owned(f)) {
    if (foc && !G.q[i].length) { focoApply(f, i); continue; } // P-14: fila vazia, a produção segue o foco
    let p = prodOf(i) + supNet(i, 'prod') + (G.q[i].length ? ldv(f, 'OB') : 0);
    while (p > 0 && G.q[i].length) {
      const x = G.q[i][0], use = Math.min(p, pCost(f, x.k, i) - x.p);
      x.p += use; p -= use;
      if (x.p >= pCost(f, x.k, i)) finishWork(i, 0);
    }
  }
}
// manutenção (P-11 e A-44): tropas primeiro; sem ouro, desertam. Depois as obras, a mais cara desativa primeiro.
function upkeepOf(f) {
  let b = 0, ex = 0;
  for (const i of owned(f)) { for (const k of G.bld[i]) b += STRUCT[k].up || 0; ex += Math.max(0, G.tr[i] - ECON.freeT - (pol(f, 'smp') ? 2 : 0)); }
  return { b, t: Math.floor(ex / ECON.perT) };
}
function payUpkeep(f) {
  const F = Fa(f), u = upkeepOf(f), T = owned(f);
  T.forEach(i => G.bld[i].forEach(k => G.dis.delete(i + ':' + k)));
  let pay = F.gold;
  if (pay >= u.t) pay -= u.t;
  else {
    let lost = u.t - pay; pay = 0; const n = lost;
    while (lost > 0) { const i = T.slice().sort((a, b) => G.tr[b] - G.tr[a])[0]; if (i == null || G.tr[i] <= ECON.freeT) break; G.tr[i]--; lost--; }
    F.stab = Math.max(0, F.stab - 3);
    log(f, `Sem ouro para o soldo: ${n - lost} tropa(s) de ${fname(f)} desertam.`);
  }
  const list = T.flatMap(i => G.bld[i].filter(k => STRUCT[k].up).map(k => [i, k])).sort((a, b) => STRUCT[b[1]].up - STRUCT[a[1]].up);
  let off = 0;
  for (const [i, k] of list) { if (pay >= STRUCT[k].up) pay -= STRUCT[k].up; else { G.dis.add(i + ':' + k); off++; } }
  if (off) log(f, `${fname(f)} sem ouro: ${off} construção(ões) desativada(s) neste turno.`);
  F.upk = u.b + u.t; F.gold = pay;
}
const techOk = (f, t) => !has(f, t.k) && (!t.mg || G.sc.magic) && (t.req || []).every(r => has(f, r)); // v96: magia só nos cenários com magic
const inflCost = (f, j) => Math.max(1, G.tr[j] + 1 - (has(f, 'ret') ? 1 : 0));
const canRecruitAt = (f, i) => G.own[i] === f && (i === Fa(f).capI || nb(i, 'qua'));
// v49 (UI-16): a influência vale para todo neutro ou rebelde que faça fronteira (terra ou mar) com qualquer território seu; a recusa diz o motivo
function inflWhy(f, j) {
  const o = G.own[j];
  if (o !== 'neu' && o !== 'reb') return 'Só territórios neutros ou rebeldes aderem por influência.';
  if (!G.A[j].some(i => G.own[i] === f)) return `${tname(j)} não faz fronteira com nenhum território seu.`;
  if (capOwner(j)) return 'Capitais não aderem por influência.';
  if (csOf(j) && suz(j) !== f) return `${tname(j)} é uma cidade-estado: só o suserano pode anexá-la. Mande enviados até virar suserano.`;
  if (Fa(f).pre < inflCost(f, j)) return `Prestígio insuficiente: ${tname(j)} custa ${inflCost(f, j)} ⭐ (tropas dele + 1) e você tem ${Fa(f).pre}.`;
  return '';
}
const canInfl = (f, j) => !inflWhy(f, j);
// v49: por que não dá para atacar j a partir de i ('' = pode)
// v62 (D-19): atacar quem está em trégua ou aliança é possível, mas rompe o tratado; brk diz qual ('' = nenhum ou aliado de equipe)
const brk = (f, d) => real(d) && d !== f && peace(f, d) && !(Fa(f).team && Fa(f).team === Fa(d).team) ? (G.ally && G.ally.has(tk(f, d)) ? 'aliança' : 'trégua') : '';
// soft (v78): ignora os reforços ainda por distribuir, que o próprio ataque coloca no território de origem
function atkWhy(f, i, j, soft) {
  if (G.own[i] !== f || !G.AZ[i].includes(j)) return 'Sem fronteira com um território seu.';
  const d = G.own[j], F = Fa(f);
  if (d === f) return 'O território já é seu.';
  if (d === 'off') return 'Território fora deste cenário.';
  if (!hostile(f, j) && !brk(f, d)) return 'Aliado de equipe: não pode ser atacado.';
  const pend = f === G.player && F.reinf > 0 && G.phase !== 'mov' ? F.reinf : 0;
  if (pend && !soft) return `Distribua os reforços antes de atacar (faltam ${F.reinf}).`;
  if (G.phase === 'mov') return 'O remanejamento já começou: os ataques deste turno terminaram.';
  if (G.phase !== 'atk' && !pend) return 'Distribua os reforços antes de atacar.';
  if (pend) { if (G.tr[i] + pend < 2) return `${tname(i)} precisa de 2 ou mais tropas para atacar.`; if (!hostile(f, j) && !brk(f, d)) return 'Ataque indisponível agora.'; if (!seaOk(f, i, j)) return seaNo(); if (G.round <= openR() && real(d) && Fa(d).capI === j) return `Abertura: capitais ficam protegidas até o fim da rodada ${openR()}.`; return ''; }
  if (G.tr[i] < 2) return `${tname(i)} precisa de 2 ou mais tropas para atacar: uma sempre fica guardando o lugar.`;
  if (real(f) && F.cq >= cqMax(f)) return `Limite de ${cqMax(f)} conquista(s) por turno atingido: as tropas precisam consolidar o terreno.`;
  if (!seaOk(f, i, j)) return seaNo();
  if (G.round <= openR() && real(d) && Fa(d).capI === j) return `Abertura: capitais ficam protegidas até o fim da rodada ${openR()}.`;
  return brk(f, d) || canAtk(f, i, j) ? '' : 'Ataque indisponível agora.';
}
// tenta atacar j a partir de i: explica a recusa, avisa das consequências de romper tratado ou abre a batalha
function tryAttack(i, j) {
  const me = G.player, F = Fa(me), n = F.reinf;
  if (n > 0 && G.turnF === me && !atkWhy(me, i, j, true)) { // v78: o ataque não exige distribuir antes; o que falta vai para o território que ataca, com confirmação
    modal(`<h2>Atacar ${esc(tname(j))} a partir de ${esc(tname(i))}?</h2><p>Você ainda tem <b>${n}</b> reforço(s) por distribuir. Para atacar agora, eles vão todos para ${esc(tname(i))}, que fica com ${G.tr[i] + n} tropas.</p>`, [[`Pôr ${n} em ${tname(i)} e atacar`, () => { G.tr[i] += n; F.reinf = 0; G.sel = i; render(); setTimeout(() => tryAttack(i, j), 0); }], ['Voltar e distribuir', null]]);
    return true;
  }
  const w = atkWhy(me, i, j);
  if (w) { toast(w); return false; }
  const b = brk(me, G.own[j]);
  if (b) { warModal(i, j, b); return true; }
  G.sel = i; G.tgt = j; render(); showBattlePanel(); return true;
}
function warModal(i, j, b) {
  const me = G.player, d = G.own[j], F = Fa(me), cb = G.cb.has(me + '>' + d);
  const lost = G.pacts.filter(p => tk(p.a, p.b) === tk(me, d) && (!p.u || p.u >= G.round)).map(p => PACT[p.k].n.toLowerCase());
  const help = G.order.filter(x => x !== me && x !== d && Fa(x).alive && (pact(x, d, 'def') || pact(x, d, 'ali')) && G.truce.has(tk(x, me)));
  const others = G.order.filter(x => x !== me && x !== d && Fa(x).alive).length;
  const L = [
    `Sua estabilidade cai 15: de ${Math.round(F.stab)} para ${Math.max(0, Math.round(F.stab) - 15)}.`,
    b === 'aliança' ? `A aliança e a trégua com ${fname(d)} acabam: vocês passam a ser inimigos.` : `A trégua com ${fname(d)} acaba: os dois lados passam a poder se atacar.`,
    lost.length ? `Acabam junto: ${lost.join(', ')}.` : '',
    cb ? `Você tem motivo de guerra contra ${fname(d)}: as outras facções não tratam isto como traição.` : `${fname(d)} passa a ver você como traidor (opinião −40)${others ? ` e as outras ${others} facções perdem confiança em você (−10 cada)` : ''}. Novos acordos ficam mais difíceis pelo resto da partida.`,
    help.length ? `Entram na guerra contra você, por defesa mútua: ${help.map(fname).join(', ')}.` : 'Nenhuma outra facção entra na guerra por causa deste ataque.',
    'Atacar neste turno soma cansaço de guerra.',
  ].filter(Boolean);
  modal(`<h2>Atacar ${esc(tname(j))} rompe a ${b} com ${esc(fname(d))}</h2><p>O que acontece se você confirmar:</p><ul>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="hint">Chance de vencer esta batalha atacando até o fim: ${Math.round(100 * odds(i, j))}%.</p>`,
    [[`Romper a ${b} e atacar`, () => {
      G.truce.delete(tk(me, d)); F.stab = Math.max(0, F.stab - 15); betray(me, d); log(me, `Você rompe a ${b} com ${fname(d)} ao atacar ${tname(j)} (−15 de estabilidade).`);
      if (canAtk(me, i, j)) { G.sel = i; G.tgt = j; render(); showBattlePanel(); } else render();
    }], ['Não atacar', () => { G.sel = j; G.tab = 'reg'; sideOpen(); render(); }]]);
}
// v24: sem pontos de ação. Com chave, a ação só vale 1 vez por turno (festas, impostos, agitadores, espião, enviado)
const spend = (f, k) => { if (!k) return true; const U = Fa(f).used || (Fa(f).used = {}); if (U[k] === G.round) return false; U[k] = G.round; return true; };
// Cada ação gasta 1 ponto de ação; devolve texto de erro ou '' quando deu certo.
function act(f, a, x, y) {
  const F = Fa(f);
  if (a === 'res') { // escolher a pesquisa não gasta ação; o saber de cada turno vai para ela (P-09)
    const t = TK[x]; if (!t || !techOk(f, t)) return 'Tecnologia indisponível.';
    F.res = x; return '';
  }
  if (a === 'merc') { // A-47: mercenários chegam na hora à capital, pelo dobro do preço, sem gastar ação (1 por turno)
    if (F.merc === G.round) return 'Já contratou mercenários neste turno.';
    if (G.own[F.capI] !== f) return 'Sem capital para receber mercenários.';
    const cu = gov(f) === 'teo' && F.cu >= 2 * troopCost(f); // G-04: mercenários pagos com cultura
    if (!cu && F.gold < 2 * troopCost(f)) return 'Ouro insuficiente.';
    if (cu) F.cu -= 2 * troopCost(f); else F.gold -= 2 * troopCost(f); G.tr[F.capI]++; F.merc = G.round; log(f, `${fname(f)} contrata mercenários em ${tname(F.capI)}.`); return '';
  }
  if (a === 'bld' || a === 'unq' || a === 'rush') { // dentro das obras abertas: sem custo de ação (P-03)
    if (!F.bldOn) return 'Abra as obras primeiro (botão Ordenar obras).';
    if (a === 'bld') {
      if (!canQueue(f, x, y)) return 'Não dá para pôr esta obra aqui (já existe, já está na fila, fila cheia ou requisito faltando).';
      G.q[y].push({ k: x, p: 0, t: G.round });
      if (f === G.player || G.auto) log(f, `${fname(f)} inicia ${sName(x)} em ${tname(y)}.`);
    } else if (a === 'unq') {
      if (G.own[x] !== f || !G.q[x][y]) return 'Item inexistente.';
      G.q[x].splice(y, 1);
    } else {
      if (!canRush(f, x, y)) return G.q[x][y] && G.q[x][y].t >= G.round ? 'Não dá para apressar uma obra no turno em que ela começou.' : 'Ouro insuficiente.';
      F.gold -= rushCost(f, x, y); log(f, `${fname(f)} apressa ${sName(G.q[x][y].k)} com ouro.`); finishWork(x, y);
    }
    return '';
  }
  if (a === 'camp') {
    if (F.camp) return 'A campanha já foi declarada.';
    F.camp = true; F.nC = (F.nC || 0) + 1; log(f, `${fname(f)} parte para o ataque.`);
  } else if (a === 'rec') {
    if (F.recOn) return 'O recrutamento já está aberto neste turno.';
    if (F.gold < troopCost(f)) return 'Ouro insuficiente.';
    spend(f); F.recOn = true;
  } else if (a === 'obras') {
    if (F.bldOn) return 'As obras já estão abertas neste turno.'; spend(f); F.bldOn = true;
  } else if (a === 'fest') {
    if (F.gold < ECON.fest) return 'Ouro insuficiente.';
    if (!spend(f, 'fest')) return 'Festividades só uma vez por turno.'; F.gold -= ECON.fest; F.stab = Math.min(100, F.stab + 15); F.ww = Math.max(0, F.ww - 3); F.festT = G.round + 2; if (G.food[F.capI] != null) G.food[F.capI] = Math.max(0, G.food[F.capI] - 5); // S-24
  } else if (a === 'colo') { // S-26: colonos saem de uma cidade e fazem crescer uma aldeia vizinha sua
    const p = coloPair(f); if (!p) return 'Precisa de uma cidade vizinha de uma aldeia sua.';
    if (F.gold < 3) return 'Ouro insuficiente.';
    spend(f); F.gold -= 3; G.lv[p[0]]--; G.lv[p[1]]++; log(f, `Colonos de ${tname(p[0])} fundam vila em ${tname(p[1])}.`);
  } else if (a === 'tax') {
    if (F.noTax >= G.round) return 'Você prometeu não cobrar impostos por alguns turnos.';
    if (!spend(f, 'tax')) return 'Impostos extraordinários só uma vez por turno.'; const g = Math.ceil(owned(f).length / 2); F.gold += g; F.stab = Math.max(0, F.stab - 8); F.taxT = G.round + 2;
    log(f, `${fname(f)} cobra impostos extraordinários (+${g} ouro).`);
  } else if (a === 'rota') {
    return openRoute(f, x, y);
  } else if (a === 'sup') {
    return openSup(f, x, y, 'food');
  } else if (a === 'trade') {
    if (F.tradeOn) return 'O comércio já está aberto neste turno.'; spend(f); F.tradeOn = true;
  } else if (a === 'infl') {
    if (!canInfl(f, x)) return inflWhy(f, x);
    spend(f); F.pre -= inflCost(f, x); G.own[x] = f; G.tr[x] = Math.max(1, Math.ceil(G.tr[x] / 2)); delete G.rl[x]; G.arr[x] = G.tr[x];
    log(f, `${tname(x)} adere a ${fname(f)} por influência política.`); checkWin();
  } else if (a === 'agit') {
    const o = G.own[x]; if (!real(o) || !hostile(f, x)) return 'Escolha um território de uma facção rival.';
    if (F.pre < ECON.agit) return 'Prestígio insuficiente.';
    if (!spend(f, 'agit' + o)) return 'Já há agitadores contra esta facção neste turno.'; F.pre -= ECON.agit; agitHit(o, pol(o, 'pol') ? 7 : 15); // G-31
    log(f, `${fname(f)} financia agitadores contra ${fname(o)}.`);
  }
  return '';
}
function recruit(f, i) {
  const F = Fa(f); if (!F.recOn || F.gold < troopCost(f) || !canRecruitAt(f, i)) return false;
  F.gold -= troopCost(f); F.recQ[i] = (F.recQ[i] || 0) + 1; return true; // chega no próximo turno (P-10)
}
// pesquisa em turnos: conclui quando o saber acumulado cobre o custo
function research(f) {
  const F = Fa(f), t = F.res && TK[F.res];
  if (!t || !techOk(f, t)) { F.res = null; return; }
  if (F.sci < techCost(t, f)) return;
  F.sci -= techCost(t, f); F.tech.push(t.k); F.res = null;
  log(f, `${fname(f)} desenvolve ${tName(t.k)}.`);
}
// comércio aberto: 2 por 1 (3 por 2 com a tecnologia de comércio)
// ---------- parte 6: comércio e rotas (T-01 a T-03, T-10 a T-14, T-16 a T-18) ----------
// rota = { f: quem abriu, o: parceiro, a: ponta de f, b: ponta do parceiro, k: tipo, gd: bens que f recebe, s: rodada em que começa a render }
const RT = { int: { n: 'Rota interna', ic: '🛒', g: 0 }, car: { n: 'Caravana', ic: '🐪', g: 2 }, mar: { n: 'Rota marítima', ic: '⛵', g: 3 }, oce: { n: 'Rota oceânica', ic: '🚢', g: 5 }, ole: { n: 'Oleoduto', ic: '🛢', g: 2 }, aer: { n: 'Rota aérea de carga', ic: '✈', g: 2 }, dig: { n: 'Rede digital', ic: '🌐', g: 0 } };
const rOk = r => ({ sup: () => true, int: () => nb(r.a, 'mer') && nb(r.b, 'mer'), car: () => nb(r.a, 'car'), mar: () => nb(r.a, 'por') && nb(r.a, 'arm') && nb(r.b, 'por'), oce: () => nb(r.a, 'cia') && nb(r.b, 'por'), ole: () => nb(r.a, 'rfn') && road(r.b) >= 2, aer: () => nb(r.a, 'apt') && nb(r.b, 'apt'), dig: () => has(r.f, 'net') && has(r.o, 'net') }[r.k])();
const routeMax = f => countB(f, 'mer') + countB(f, 'por') + countB(f, 'ban') + csBonus(f, 'por') + (gov(f) === 'rme' ? 1 : 0) + (Fa(f).rtB || 0); // T-11
const myRoutes = f => G.routes.filter(r => r.f === f && r.k !== 'sup'); // abastecimento não conta no limite de comércio
// v35 (plano v27): abastecimento leva a sobra de comida ou produção de uma região sua para outra,
// por terra (até 6 passos por regiões suas não ocupadas) ou por mar (porto nas duas pontas); ocupar o caminho corta a rota.
// A quantidade vem do rendimento próprio da origem (sem o que ela recebe), então não há cadeias nem ciclos.
RT.sup = { n: 'Abastecimento', ic: '🐂', g: 0 };
const CARGO = { food: '🍞 comida', prod: '⚒ produção' };
const supMax = f => 1 + Math.floor(settled(f).length / 4) + ldv(f, 'AB');
const supOf = f => G.routes.filter(r => r.k === 'sup' && r.f === f);
const supWay = (f, a, b) => landSteps(a, b, 6, j => G.own[j] === f && !occupied(j)) < 99 ? 'terra' : nb(a, 'por') && nb(b, 'por') ? 'mar' : '';
const supCut = r => occupied(r.a) || occupied(r.b) || !supWay(r.f, r.a, r.b);
const supCap = r => 2 + (road(r.a) && road(r.b) ? 1 : 0) + ldv(G.own[r.a], 'AB');
const supAmt = r => !rLive(r) || supCut(r) ? 0 : Math.min(supCap(r), Math.max(0, r.c === 'food' ? yieldOf(r.a).food - foodUse(r.a) : prodOf(r.a)));
const supNet = (i, c) => G.routes.reduce((s, r) => s + (r.k === 'sup' && r.c === c && (r.a === i || r.b === i) ? (r.b === i ? 1 : -1) * supAmt(r) : 0), 0);
function openSup(f, a, b, c) {
  if (G.own[a] !== f || G.own[b] !== f || a === b || !G.lv[a] || !G.lv[b] || !CARGO[c]) return 'Escolha duas regiões suas povoadas.';
  if (supOf(f).length >= supMax(f)) return `Limite de ${supMax(f)} rotas de abastecimento (1, mais 1 a cada 4 regiões).`;
  if (G.routes.some(r => r.k === 'sup' && r.a === a && r.b === b && r.c === c)) return 'Essa rota já existe.';
  if (!supWay(f, a, b)) return 'Sem caminho: até 6 passos por regiões suas não ocupadas, ou porto nas duas pontas.';
  if (Fa(f).gold < ECON.route) return 'Ouro insuficiente.';
  Fa(f).gold -= ECON.route; G.routes.push({ f, o: f, a, b, k: 'sup', c, gd: [], s: G.round + 1 });
  log(f, `${fname(f)} abre abastecimento de ${CARGO[c]} de ${tname(a)} para ${tname(b)}.`); return '';
}
let supOpen = false;
function supHtml(i) {
  const f = G.player, my = G.turnF === f, rs = G.routes.filter(r => r.k === 'sup' && (r.a === i || r.b === i));
  const line = r => `${CARGO[r.c]} ${r.a === i ? '→ ' + esc(tname(r.b)) : '← ' + esc(tname(r.a))}: ${r.s > G.round ? 'começa no próximo turno' : supCut(r) ? '<span class="neg">cortada (caminho ocupado)</span>' : (supAmt(r) ? (r.a === i ? '−' : '+') + supAmt(r) + ' por turno' : 'nada agora (a origem não tem sobra)')} <button class="mini" data-a="supx" data-k="${G.routes.indexOf(r)}" ${my ? '' : 'disabled'}>Fechar</button>`;
  const ds = G.lv[i] ? settled(f).filter(j => j !== i && G.lv[j] && supWay(f, i, j)) : [];
  const can = my && ds.length && supOf(f).length < supMax(f) && Fa(f).gold >= ECON.route;
  return `<details class="supd" ${supOpen ? 'open' : ''}><summary>🐂 Abastecimento ${supOf(f).length}/${supMax(f)}${rs.length ? ' · ' + rs.length + ' nesta região' : ''}</summary><p class="hint">Manda a sobra desta região para outra sua: até 2 por turno, 3 com estrada nas duas pontas. Vai por terra, até 6 passos por regiões suas não ocupadas, ou por mar, com porto nas duas pontas. Um inimigo que ocupe o caminho corta a rota. Abrir custa ${ECON.route} ouro.</p>${rs.length ? '<p class="hint">' + rs.map(line).join('<br>') + '</p>' : ''}${can ? `<p class="hint">Para <select id="supTo">${ds.map(j => `<option value="${j}">${esc(tname(j))}</option>`).join('')}</select> <button class="mini" data-a="sup" data-i="${i}" data-c="food">Mandar comida</button> <button class="mini" data-a="sup" data-i="${i}" data-c="prod">Mandar produção</button></p>` : ''}</details>`;
}
const rLive = r => G.round >= r.s && r.cut !== G.round && !(r.cutU >= G.round);
function landSteps(a, b, max, ok) { // passos por terra de a até b, sem passar de max; ok(i) filtra o caminho
  let fr = [a]; const seen = new Set([a]);
  for (let s = 1; s <= max; s++) { fr = fr.flatMap(i => G.A[i].filter(j => !isSea(i, j) && !seen.has(j) && (j === b || ok(j)) && seen.add(j))); if (seen.has(b)) return s; }
  return 99;
}
function routeCands(f) {
  if (myRoutes(f).length >= routeMax(f)) return [];
  const out = [], mine = owned(f), core = netOf(f).core, gf = goods(f), has2 = (a, b) => G.routes.some(r => r.a === a && r.b === b);
  const give = o => [...goods(o)].filter(d => !gf.has(d));
  for (const a of mine) {
    if (nb(a, 'mer')) for (const b of mine) if (b !== a && nb(b, 'mer') && !core.has(b) && !has2(a, b) && landSteps(a, b, 6, j => G.own[j] === f) < 99) out.push({ f, o: f, a, b, k: 'int', gd: [] });
    if (nb(a, 'car')) for (let b = 0; b < G.N; b++) { const o = G.own[b]; if (real(o) && o !== f && peace(f, o) && !G.emb.has(tk(f, o)) && nb(b, 'mer') && !has2(a, b) && landSteps(a, b, 4, () => true) < 99) out.push({ f, o, a, b, k: 'car', gd: give(o).slice(0, 1) }); }
    const ext = (k, okB, gd, near) => { for (let b = 0; b < G.N; b++) { const o = G.own[b]; if (real(o) && o !== f && peace(f, o) && !G.emb.has(tk(f, o)) && okB(b, o) && !has2(a, b) && (!near || landSteps(a, b, near, () => true) < 99)) out.push({ f, o, a, b, k, gd: gd(o) }); } };
    if (nb(a, 'cia') && has(f, 'oce')) ext('oce', b => nb(b, 'por') && !G.A[a].includes(b), o => give(o).slice(0, 3)); // T-04
    if (nb(a, 'rfn') && road(a) >= 2) ext('ole', b => road(b) >= 2, o => give(o).filter(d => ['cmb', 'ene', 'pet'].includes(d)).slice(0, 1), 4); // T-05
    if (nb(a, 'apt')) ext('aer', b => nb(b, 'apt'), o => give(o).slice(0, 2)); // T-06
    if (a === Fa(f).capI && has(f, 'net')) ext('dig', (b, o) => b === Fa(o).capI && has(o, 'net'), () => []); // T-07
    if (nb(a, 'por') && nb(a, 'arm')) for (let b = 0; b < G.N; b++) { const o = G.own[b]; if (real(o) && o !== f && peace(f, o) && !G.emb.has(tk(f, o)) && nb(b, 'por') && !has2(a, b)) out.push({ f, o, a, b, k: 'mar', gd: give(o).slice(0, 2) }); }
  }
  out.forEach(r => r.v = RT[r.k].g + 1.2 * r.gd.length + (r.k === 'int' ? 1.5 : 0) + (r.o !== f && Fa(r.o).tech.some(t => !has(f, t)) ? .8 : 0));
  return out.sort((x, y) => y.v - x.v);
}
function openRoute(f, a, b) {
  const r = routeCands(f).find(r => r.a === a && r.b === b); if (!r) return 'Rota indisponível.';
  if (Fa(f).gold < ECON.route) return 'Ouro insuficiente.';
  if (!spend(f)) return 'Sem pontos de ação.';
  Fa(f).gold -= ECON.route; r.s = G.round + 1; delete r.v; G.routes.push(r); if (r.k === 'mar') era(f, 1, 'abriu uma rota marítima'); // T-10: começa a render no próximo turno
  log(f, `${fname(f)} abre ${RT[r.k].n.toLowerCase()} de ${tname(a)} a ${tname(b)}${r.o !== f ? ' com ' + fname(r.o) : ''}${r.gd.length ? ', trazendo ' + r.gd.map(d => DEP[d].n.toLowerCase()).join(' e ') : ''}.`);
  return '';
}
// rotas que perderam a ponta, a construção ou a paz se desfazem
function checkRoutes() {
  G.routes = G.routes.filter(r => {
    const ok = G.own[r.a] === r.f && G.own[r.b] === r.o && (r.o === r.f || (peace(r.f, r.o) && !G.emb.has(tk(r.f, r.o)))) && rOk(r);
    if (!ok) log(r.f, `A ${RT[r.k].n.toLowerCase()} de ${fname(r.f)} entre ${tname(r.a)} e ${tname(r.b)} se desfaz.`);
    return ok;
  });
}
const routeGold = f => { const m = (pol(f, 'tar') ? 1 : 0) + (gov(f) === 'tcn' ? 1 : 0) + (gov(f) === 'oli' ? 1 : 0) + (monoOf(f).length ? 1 : 0); return Math.round(G.routes.reduce((s, r) => s + (rLive(r) && (r.f === f || r.o === f) && r.f !== r.o ? RT[r.k].g + (pact(r.f, r.o, 'com') ? 1 : 0) + (pol(f, 'liv') ? 1 : 0) + m : 0), 0) * (gov(f) === 'pce' ? .5 : 1)); }; // DP-05, T-19, T-20, G-10, G-11
const routeSci = f => turnMemo('rs', f, () => G.routes.filter(r => rLive(r) && (r.f === f || r.o === f) && r.f !== r.o && r.k === 'car' && Fa(r.f === f ? r.o : r.f).tech.some(t => !has(f, t))).length + 2 * G.routes.filter(r => rLive(r) && r.k === 'dig' && (r.f === f || r.o === f)).length); // T-07; cache por turno: rota nova só rende no turno seguinte
const routeGoods = f => G.routes.filter(r => r.f === f && rLive(r)).flatMap(r => r.k === 'int' ? worked(r.b) : r.gd); // T-13
// T-14: rota com quem já tem a tecnologia barateia 20%
const MILT = new Set([...Object.values(ARMY).map(a => a.tech), ...TECH.filter(t => t.doc).map(t => t.k)]); // v40: ramo militar (LD-SB)
const techCost = (t, f) => Math.round(t.cost * 2 * G.len.k * (f && MILT.has(t.k) ? 1 - ldv(f, 'SB', 'mil') / 100 : 1) * (t.e === 3 && hasW(f, 'exu') ? .8 : 1) * (f && G.routes.some(r => rLive(r) && r.f !== r.o && (r.f === f || r.o === f) && has(r.f === f ? r.o : r.f, t.k)) ? .8 : 1));
// v50 (T-19): rotas ativas podem ser fechadas (libera a vaga para outra); cada tipo explica o que pede e o que rende
const RT_REQ = { int: 'mercado nas duas pontas, ambas suas', car: 'caravançará na origem e um mercado alheio a até 4 territórios', mar: 'porto com armazém alfandegário na origem e um porto alheio', oce: 'companhia de comércio na origem e um porto alheio', ole: 'refinaria e ferrovia ou rodovia', aer: 'aeroporto nas duas pontas', dig: 'Internet, entre capitais' };
const rYield = r => r.k === 'dig' ? '+2 🔬 para cada lado' : RT[r.k].g ? `+${RT[r.k].g} 💰 para cada lado` : '+1 ⚒ no destino e os bens dele entram na sua rede';
function routesModal() {
  const me = G.player, F = Fa(me), my = G.turnF === me, act = G.routes.filter(r => (r.f === me || r.o === me) && r.k !== 'sup'), c = routeCands(me).slice(0, 30), full = myRoutes(me).length >= routeMax(me);
  const st = r => r.s > G.round ? 'começa no próximo turno' : !rLive(r) ? '<span class="neg">cortada neste turno</span>' : 'rendendo';
  const row = (r, btn, extra) => `<div class="tech"><div><b>${RT[r.k].ic} ${RT[r.k].n}</b> <span class="hint">${esc(tname(r.a))} → ${esc(tname(r.b))}${r.o !== r.f ? ' · com ' + esc(fname(r.f === me ? r.o : r.f)) : ''}</span><br><span class="hint">${rYield(r)}${r.gd.length ? ' · traz ' + r.gd.map(d => DEP[d].ic + ' ' + DEP[d].n).join(', ') : ''}${extra ? ' · ' + extra : ''}</span></div>${btn || ''}</div>`;
  const open = c.length ? c.map(r => row(r, `<button class="mini pri" data-a="route" data-i="${r.a}" data-j="${r.b}" ${my && !full && F.gold >= ECON.route ? '' : 'disabled'} title="${full ? 'Sem vaga: feche uma rota ou construa mercado, porto ou banco.' : F.gold < ECON.route ? 'Ouro insuficiente.' : 'Começa a render no próximo turno.'}">Abrir · ${ECON.route}💰</button>`)).join('') : '<p class="hint">Nenhuma rota possível agora. Veja abaixo o que cada tipo pede.</p>';
  modal(`<h2>Comércio e rotas</h2>
    <p class="hint"><b>Vagas: ${myRoutes(me).length} de ${routeMax(me)}</b> (1 por mercado, porto e banco seus). Abrir custa ${ECON.route} ouro e a rota começa a render no turno seguinte. Fechar é grátis e libera a vaga na hora: é assim que você troca uma rota fraca por outra melhor. Guerra, embargo ou a perda de uma ponta cortam a rota.</p>
    <h4>Suas rotas ativas</h4><div class="techs">${act.length ? act.map(r => row(r, r.f === me && my ? `<button class="mini" data-a="routex" data-k="${G.routes.indexOf(r)}" title="Fecha esta rota e libera a vaga.">Fechar</button>` : '', (r.f === me ? 'aberta por você' : 'aberta por ' + esc(fname(r.f)) + ', não ocupa vaga sua') + ' · ' + st(r))).join('') : '<p class="hint">Nenhuma ainda.</p>'}</div>
    <h4>Rotas que você pode abrir ${full ? '<span class="hint">(sem vaga livre)</span>' : ''}</h4><div class="techs">${open}</div>
    <details class="rdet"><summary>O que cada tipo de rota pede e rende</summary><ul>${Object.keys(RT_REQ).filter(k => RT[k]).map(k => `<li><b>${RT[k].ic} ${RT[k].n}:</b> ${RT_REQ[k]}. Rende ${rYield({ k })}.</li>`).join('')}</ul><p class="hint">Bens recebidos por rota contam como ligados para as obras que os exigem, e rota com quem sabe mais barateia a pesquisa em 20%. O abastecimento (comida e produção entre regiões suas) fica na aba Região de cada território.</p></details>${G.sc.civ ? mktHtml(me) : ''}`, [['Fechar']]);
}
function tradeRes(f, a, b) {
  const F = Fa(f), [p, q] = has(f, 'com') ? [3, 2] : [2, 1];
  if (!F.tradeOn || a === b || F[a] < p) return false;
  F[a] -= p; F[b] += q; return true;
}

// ---------- cartas de benefício (nomes da era); usar uma carta não gasta ação ----------
// v79: baralho de guerra (0 a 11) e de gestão (12 a 23). d = 0 compra de guerra, d = 1 de gestão, sem d de qualquer um.
const drawCard = d => ({ k: Math.floor(rnd() * (d == null ? 24 : 12)) + (d ? 12 : 0) });
function gainCard(f) { const F = Fa(f); if (F.cards.length >= 5) return; const c = drawCard(1); F.cards.push(c); if (f === G.player && !G.auto) toast('Nova carta de gestão: ' + cardName(c) + '.'); }
let cardWhy = '';
const cardName = c => CARDS[G.era.cards][c.k];
const cardFx = c => c.k === 7 && G.air ? CARDS.airFx : CARDS.efx[c.k];
// alvo exigido: own, enemy, adj (inimigo vizinho), turn (inimigo vizinho fraco), two (dois territórios seus)
const cardNeeds = k => ({ 1: 'own', 4: 'enemy', 5: 'enemyF', 6: 'two', 7: G.air ? null : 'adj', 8: 'enemyF', 10: 'enemyF', 11: 'turn', 12: 'own', 13: 'own', 17: facFaith(G.turnF) == null ? null : 'faith', 18: 'enemyF', 19: 'own', 21: 'enemyF', 22: 'own' }[k] || null);
function playCard(f, h, target, t2) {
  const F = Fa(f), c = F.cards[h]; if (!c || c.k == null) return false;
  cardWhy = '';
  const k = c.k, o = target != null ? G.own[target] : null;
  const adjOwn = j => G.A[j].some(i => G.own[i] === f);
  if (k === 0) { if (G.phase === 'mov') return false; F.reinf += 4; }
  else if (k === 1) { if (o !== f) return false; G.fort[target] = 2; }
  else if (k === 2) { if (G.phase === 'mov') return false; F.ofs = true; }
  else if (k === 3) F.stab = Math.min(100, F.stab + 20);
  else if (k === 4) { if (!hostile(f, target)) return false; G.tr[target] -= Math.min(3, Math.floor(G.tr[target] / 2)); }
  else if (k === 5 || k === 8 || k === 10) {
    if (!real(o) || allied(f, o) || (k !== 10 && !hostile(f, target))) return false;
    if (k === 5) agitHit(o, 15);
    if (k === 8) { const C = Fa(o).cards; if (!C.length) return false; F.cards.push(C.splice(Math.floor(rnd() * C.length), 1)[0]); }
    if (k === 10) { if (peace(f, o)) return false; G.truce.add(tk(f, o)); }
  }
  else if (k === 6) { if (G.own[target] !== f || G.own[t2] !== f || target === t2 || G.tr[target] < 2) return false; G.tr[t2] += G.tr[target] - 1; G.tr[target] = 1; G.mv[target] = 0; }
  else if (k === 7) {
    if (G.air) F.planes += 2;
    else { if (!hostile(f, target) || !adjOwn(target)) return false; let kill = 0; for (let n = 0; n < 3; n++) if (d6() >= 4 && G.tr[target] - kill > 1) kill++; G.tr[target] -= kill; log(f, `${cardName(c)} eliminam ${kill} tropa(s) em ${tname(target)}.`); }
  }
  else if (k === 9) F.navLeft += 2;
  else if (k === 11) { if (!hostile(f, target) || !adjOwn(target) || G.tr[target] > 3 || capOwner(target)) return false; if (real(o) && Fa(o).stab >= 50) { cardWhy = `${fname(o)} está estável demais (estabilidade ${Math.round(Fa(o).stab)}, precisa estar abaixo de 50).`; return false; } if (real(o)) Fa(o).stab = Math.max(0, Fa(o).stab - 5); G.own[target] = f; G.fort[target] = 0; delete G.rl[target]; if (real(o) && !owned(o).length) eliminate(o, f); }
  if (k >= 12 && (cardWhy = cardMgmt(f, k, target))) return false;
  F.cards.splice(F.cards.indexOf(c), 1);
  log(f, `${fname(f)} usa ${cardName(c)}${target != null ? ' em ' + tname(target) : ''}.`);
  checkWin();
  return true;
}

// v79 (CT-20 a CT-31): cartas de gestão. Devolve o motivo quando não dá para usar; vazio quando o efeito foi aplicado.
const engK = (f, t) => { const q = G.q[t]; G.q[t] = []; const k = ['est', 'pav', 'frv', 'rdv', 'tav'].find(k => canQueue(f, k, t)); G.q[t] = q; return k; };
const pilgT = f => { const x = facFaith(f); return x == null ? [] : G.own.map((o, j) => j).filter(j => G.own[j] !== 'off' && G.fai[j] !== x && G.A[j].some(i => G.fai[i] === x)); };
function cardMgmt(f, k, t) {
  const F = Fa(f), o = t != null ? G.own[t] : null;
  if ([12, 13, 19, 22].includes(k) && o !== f) return 'Escolha um território seu.';
  if (k === 12) { const x = G.q[t][0]; if (!x) return 'Não há obra na fila deste território.'; x.p += 3 * (prodOf(t) + supNet(t, 'prod')); if (x.p >= pCost(f, x.k, t)) finishWork(t, 0); }
  else if (k === 13) { if (occupied(t)) return 'Território ocupado ainda não produz.'; G.food[t] += 8; }
  else if (k === 14) F.gold += myRoutes(f).some(r => rLive(r)) ? 12 : 8;
  else if (k === 15) { if (!F.res) return 'Escolha uma pesquisa antes.'; F.sci += Math.ceil(techCost(TK[F.res], f) / 2); research(f); }
  else if (k === 16) F.cu = (F.cu || 0) + 10;
  else if (k === 17) { const x = facFaith(f); if (x == null) F.cu = (F.cu || 0) + 8; else { if (!pilgT(f).includes(t)) return 'Escolha um território sem a sua fé, vizinho de onde ela já está.'; G.fai[t] = x; } }
  else if (k === 18 || k === 21) { if (!real(o) || o === f) return 'Escolha um território de outra facção.'; if (k === 18) remember(o, f, 'embaixador hábil', 20); else if (f === G.player && !G.auto) intelModal(o); }
  else if (k === 19) { const b = engK(f, t); if (!b) return 'Não há estrada a fazer ou a melhorar aqui.'; let n = G.q[t].findIndex(x => x.k === b); if (n < 0) n = G.q[t].push({ k: b, p: 0, t: G.round }) - 1; finishWork(t, n); }
  else if (k === 20) { F.ww = 0; F.stab = Math.min(100, F.stab + 5); }
  else if (k === 22) { G.tr[t] += 3; (F.mercs = F.mercs || []).push({ u: G.round + 4, n: 3, i: t }); }
  else if (k === 23) F.gold += Math.min(10, owned(f).length);
  return '';
}
function intelModal(o) {
  const X = Fa(o), q = owned(o).filter(i => G.q[i].length).map(i => `<li>${esc(tname(i))}: ${G.q[i].map(x => esc(sName(x.k))).join(', ')}</li>`).join('');
  modal(`<h3>Relatório: ${esc(fname(o))}</h3><p>💰 ${Math.round(X.gold)} de ouro · 🔬 ${X.res ? 'pesquisando ' + esc(tName(X.res)) : 'sem pesquisa em andamento'} · ⚖ estabilidade ${Math.round(X.stab)} · cansaço de guerra ${X.ww || 0}</p><p><b>Cartas na mão:</b> ${X.cards.map(c => esc(cardName(c))).join(', ') || 'nenhuma'}</p><p><b>Obras em fila:</b></p><ul>${q || '<li>nenhuma</li>'}</ul>`, [['Fechar']]);
}
// os mercenários da carta vão embora no fim do contrato (saem de onde chegaram e, se faltar, das maiores pilhas; sempre fica 1)
function mercsLeave(f) {
  const F = Fa(f); if (!F.mercs || !F.mercs.length) return;
  F.mercs = F.mercs.filter(m => {
    if (m.u > G.round) return true;
    let n = m.n; for (const i of [m.i, ...owned(f).sort((a, b) => G.tr[b] - G.tr[a])]) { if (G.own[i] !== f) continue; const d = Math.min(n, G.tr[i] - 1); G.tr[i] -= d; n -= d; if (!n) break; }
    log(f, `Os mercenários de ${fname(f)} encerram o contrato e partem.`); return false;
  });
}
function aiMgmtT(f, k) { // IA: alvo de cada carta de gestão
  const F = Fa(f), T = owned(f);
  if (k === 12) return T.filter(i => G.q[i].length).sort((a, b) => (pCost(f, G.q[b][0].k, b) - G.q[b][0].p) - (pCost(f, G.q[a][0].k, a) - G.q[a][0].p))[0];
  if (k === 13) return settled(f).filter(i => !growMax(i)).sort((a, b) => G.lv[b] - G.lv[a])[0] ?? settled(f)[0];
  if (k === 17) return pilgT(f).sort((a, b) => (G.own[b] === f) - (G.own[a] === f))[0];
  if (k === 18 || k === 21) { const o = G.order.filter(o => o !== f && Fa(o).alive && Fa(o).entered && !allied(f, o)).sort((a, b) => power(b) - power(a))[0]; return o && owned(o)[0]; }
  if (k === 19) return T.find(i => engK(f, i));
  if (k === 22) return T.filter(i => G.A[i].some(j => hostile(f, j))).sort((a, b) => (threat(f, b) - G.tr[b]) - (threat(f, a) - G.tr[a]))[0] ?? T[0];
}

// ---------- combate ----------
// bônus no maior dado da defesa: construção fortificada +1, e mais +1 por carta, muralha da capital ou Defesa Tenaz (máx. +2)
// M-03 a M-06: floresta e selva +1 com 3+ tropas; colinas e montanhas +1
const terrDef = j => { const t = TERR[G.ter[j]].def; return t === 'h' || t === 'm' || (t === 'f' && G.tr[j] >= 3) ? 1 : 0; };
// parte 4: construções com def (muralha, castelo, paliçada…) e a Grande Muralha (só contra ataque por terra)
const bldDef = j => G.bld[j].reduce((s, k) => s + (nb(j, k) && STRUCT[k].def && G.tr[j] >= (STRUCT[k].defMin || 0) ? STRUCT[k].def : 0), 0);
// parte 7: tropas por era (A-01 a A-07). A melhor tropa disponível vale para todo o exército da facção.
// ponytail: cache por turno; um bem ganho no meio do turno só libera a tropa no turno seguinte
const turnMemo = (n, f, fn) => { const k = G.round + ':' + G.cur; if (!G.memo || G.memo.k !== k) G.memo = { k }; const m = G.memo[n] || (G.memo[n] = {}); return f in m ? m[f] : (m[f] = fn()); };
const armyOf = f => turnMemo('army', f, () => armyOf0(f));
const armyOf0 = f => real(f) ? Object.keys(ARMY).filter(k => has(f, ARMY[k].tech) && (!ARMY[k].good.length || goodOk(f, ARMY[k].good))) : [];
const armyDef = j => { const d = G.own[j], a = armyOf(d); return (a.includes('mec') ? 2 : a.includes('msq') || a.includes('lin') || a.includes('gol') || (a.includes('bes') && (nb(j, 'for') || nb(j, 'cas'))) ? 1 : 0) + (G.dug[j] ? (has(d, 'mtr') ? 2 : 1) : 0); }; // A-06 a A-11, A-45, K-89
const armyAtk = (a, j) => Math.max(a.includes('leg') || a.includes('msq') || a.includes('lin') || a.includes('aqf') ? 1 : 0, a.includes('mec') || a.includes('drb') || (a.includes('bld') && !'mfsw'.includes(G.ter[j])) ? 2 : 0); // A-08 a A-11
function defBonus(j, i) { const d = G.own[j]; return terrDef(j) + Math.max(0, (i != null && armyOf(G.own[i]).includes('fes') ? 0 : bldDef(j)) - (i != null && has(G.own[i], 'mat') ? 1 : 0)) + armyDef(j) + (hasW(d, 'gmu') && !(i != null && isSea(i, j)) ? 1 : 0) + (G.fort[j] > 0 || (capOwner(j) && capOwner(j) === d) || (Fa(d).ab === 'tenaz' && G.tr[j] >= 5) ? 1 : 0) + lastStand(j) + (has(d, 'mrg') && nb(j, 'for') ? 1 : 0) + (govrAt(j) === 'cmd' ? 1 : 0) + ldCB(d, j, 'def') + (i != null && isSea(i, j) && nb(j, 'btc') ? 1 : 0) + (i != null && isSea(i, j) && seaSup(i, j) < 0 ? 1 : 0); }
// v45 (D-14): última resistência. A capital de quem tem até 2 territórios defende com +1 (guerrilha e milícias)
const lastStand = j => { const d = G.own[j]; return real(d) && Fa(d).capI === j && owned(d).length <= 2 ? 1 : 0; };
// D-07: distância, por território próprio, até a base de suprimento mais próxima (capital, quartel, porto ou depósito de suprimentos)
function supplyDist(f) {
  const dist = Array(G.N).fill(99), q = owned(f).filter(i => i === Fa(f).capI || nb(i, 'qua') || nb(i, 'por') || nb(i, 'dps') || nb(i, 'efv'));
  q.forEach(i => dist[i] = 0);
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of G.A[i]) if (G.own[j] === f && dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } }
  return dist;
}
// L-04 e L-05: remanejamento. Vizinho seu sempre; pela estrada até 2 territórios (3 com pavimentada), todos com estrada;
// de um porto seu para qualquer outro porto seu.
function moveDests(f, i) {
  const out = new Set(G.AZ[i].filter(j => G.own[j] === f)), r = road(i) && road(i) + (nb(i, 'pnt') ? 1 : 0); // C-142
  if (r) {
    let fr = [i]; const seen = new Set([i]);
    for (let s = 0; s < r + 1; s++) fr = fr.flatMap(a => G.A[a].filter(b => (G.own[b] === f || pact(f, G.own[b], 'pas')) && !isSea(a, b) && road(b) && !seen.has(b) && seen.add(b)));
    seen.forEach(j => { if (G.own[j] === f) out.add(j); }); // DP-04: passa pelas estradas do parceiro
  }
  if (nb(i, 'por')) owned(f).forEach(j => { if (nb(j, 'por')) out.add(j); });
  if (nb(i, 'apt')) owned(f).forEach(j => { if (nb(j, 'apt')) out.add(j); }); // L-06. ponytail: sem limite de 3 tropas
  if (armyOf(f).includes('mot')) [...out].forEach(j => { if (!isSea(i, j)) G.A[j].forEach(k => { if (G.own[k] === f && !isSea(j, k)) out.add(k); }); }); // A-09
  out.delete(i); return [...out];
}
// L-08: na rede de bens não falta suprimento; fora dela vale a distância até capital, quartel ou porto
const lowSupply = (i) => real(G.own[i]) && !netOf(G.own[i]).linked.has(i) && !G.A[i].some(j => pact(G.own[i], G.own[j], 'pas')) && supplyDist(G.own[i])[i] > ECON.sup + (hasW(G.own[i], 'rce') ? 2 : 0);
// v50 (M-12): supremacia naval. Diferença entre a frota (travessias por turno) de quem ataca e de quem defende
const fleet = f => real(f) ? navOf(f) : 0;
const seaSup = (i, j) => { if (!esq(G.own[i])) return fleet(G.own[i]) - fleet(G.own[j]); const zs = zLink(i, j); return zs.length ? Math.max(...zs.map(z => sqN(G.own[i], z) - (real(G.own[j]) ? sqN(G.own[j], z) : 0))) : 0; };
// desembarque limitado a 2 dados: sem porto na origem, sem navegação e sem frota 2 acima da do defensor
const landCap = (i, j) => { const a = G.own[i], A = Fa(a); return isSea(i, j) && A.ab !== 'almirante' && !nb(i, 'por') && !(A.real && (has(a, 'nav') || hasW(a, 'frl'))) && seaSup(i, j) < 2; };
function diceFor(i, j) {
  const a = G.own[i], A = Fa(a);
  let ad = Math.min(3, G.tr[i] - 1); if (landCap(i, j)) ad = Math.min(2, ad);
  if (ad > 1 && lowSupply(i)) ad--;
  if (ad > 1 && TERR[G.ter[j]].def === 'w') ad--; // M-10: pântano
  return [ad, Math.min(3, G.tr[j])];
}
// v50 (UI-11): por que o ataque rola menos de 3 dados, e o que resolve
function diceWhy(i, j) {
  const a = G.own[i], A = Fa(a), w = [];
  if (G.tr[i] - 1 < 3) w.push(`${tname(i)} tem ${G.tr[i]} tropa(s): 1 fica de guarnição e cada dado pede 1 tropa. Traga mais tropas para rolar 3 dados.`);
  if (landCap(i, j)) w.push(`Desembarque pelo mar: no máximo 2 dados. Liberam o 3º dado: um ${sName('por')} em ${tname(i)}, a tecnologia ${tName('nav')} ou uma frota pelo menos 2 travessias maior que a do defensor (a sua tem ${fleet(a)}, a dele ${fleet(G.own[j])}).`);
  if (G.tr[i] - 1 > 1 && lowSupply(i)) w.push(`Longe do suprimento: −1 dado. ${tname(i)} está a mais de ${ECON.sup} territórios da capital, de um ${sName('qua')} ou de um ${sName('por')} seus. Construa um deles mais perto da frente.`);
  if (TERR[G.ter[j]].def === 'w') w.push('Pântano no alvo: −1 dado para quem ataca.');
  return w;
}
function roll(i, j) {
  const a = G.own[i], A = Fa(a), [ad, dd] = diceFor(i, j);
  if (a === G.player) (G.guide = G.guide || {}).atk = 1;
  const R = Array.from({ length: ad }, d6).sort((x, y) => y - x), D = Array.from({ length: dd }, d6).sort((x, y) => y - x);
  const aw = armyOf(a), dw = armyOf(G.own[j]), op = OPEN.includes(G.ter[j]), hc = op && (aw.includes('cav') || aw.includes('kni')) && !dw.includes('lin');
  if (has(a, 'art') && goodOk(a, ['sli']) && G.tr[j] > 1 && d6() >= 5) G.tr[j]--; // K-53: canhão antes do combate
  if (isSea(i, j) && aw.includes('enc') && G.tr[j] > 1 && d6() >= 5) G.tr[j]--; // A-25
  G.dug[i] = 0; G.acted.add(i); // A-45: quem ataca perde o entrincheiramento
  const up = atkBonus(i, j);
  if (up) R[0] = Math.min(6, R[0] + up);
  D[0] = Math.min(6, D[0] + defBonus(j, i));
  const ties = !(hc && dw.includes('lan')) && ((op && aw.includes('kni')) || (TERR[G.ter[j]].def !== 'm' && !G.bld[j].some(k => STRUCT[k].tie && nb(j, k)) && (A.ab === 'tatico' || (A.real && A.camp && has(a, 'tat'))))); // A-02, A-04 // M-06: em montanha o atacante sempre perde empates
  let al = 0, dl = 0; const res = [];
  for (let k = 0; k < Math.min(ad, dd); k++) { const w = R[k] > D[k] || (R[k] === D[k] && ties); w ? dl++ : al++; res.push(w); }
  G.tr[i] -= al; G.tr[j] -= dl;
  return { R, D, al, dl, res, ad, won: G.tr[j] <= 0 };
}
function eliminate(d, a) {
  const D = Fa(d); D.alive = false; log(d, `${fname(d)} foi eliminado por ${fname(a)}.`);
  if (real(a)) { const A = Fa(a); A.cards.push(...D.cards.splice(0)); A.cards.splice(5); A.stab = Math.min(100, A.stab + 10); }
  if (d === G.player && !G.auto) endGame(null, 'elim');
}
// v43: desgaste da blitz. A 4ª conquista do turno em diante custa estabilidade crescente e 1 tropa (guarnição e deserção)
// v46 (D-16): agitação saturada. Na mesma rodada, só a primeira agitação contra uma facção pega inteira; as seguintes valem 1/3
const agitHit = (o, n) => { const O = Fa(o); O.stab = Math.max(0, O.stab - (O.agR === G.round ? Math.ceil(n / 3) : n)); O.agR = G.round; };
const blitzCost = f => Math.max(0, Fa(f).cq + 1 - ECON.blitz) * ECON.blitzS;
function conquer(i, j, n) {
  if (G.sc.shadow) G.shd[j] = G.own[i] === G.sc.shadow.f ? 1 : 0; // v97: quem toma da Sombra limpa o território
  if (G.foc) delete G.foc[j]; // v74: território que troca de dono volta a pedir a decisão de obra ou foco
  const a = G.own[i], d = G.own[j];
  const bc = real(a) ? blitzCost(a) : 0;
  if (bc) { Fa(a).stab = Math.max(0, Fa(a).stab - bc); log(a, `${fname(a)} avança rápido demais: −${bc} de estabilidade e 1 tropa deixada para trás em ${tname(j)}.`); }
  G.own[j] = a; G.tr[j] = bc && n > 1 ? n - 1 : n; G.tr[i] -= n; G.fort[j] = 0; delete G.rl[j];
  G.lv[j] = Math.max(1, G.lv[j] - 1); G.food[j] = 0; // saque e fuga: o território perde um nível
  G.asm[j] = 0; G.win[j] = (G.win[i] || 0) + 1; G.dug[j] = 0; // A-43: veteranos
  G.arr[j] = n; // tropas que entraram por conquista já se moveram neste turno
  // P-08: o conquistador fica com metade do progresso das obras; maravilha em andamento se perde
  G.q[j] = real(a) ? G.q[j].filter(x => !STRUCT[x.k].wonder).map(x => ({ ...x, p: Math.floor(x.p / 2) })).slice(0, qMax(a)) : [];
  if (real(a)) { Fa(a).conq = true; Fa(a).cq++; G.occ[j] = ECON.occ; Fa(a).pre += ldv(a, 'PR', 'conq'); Fa(a).gold += ldv(a, 'OU', 'conq'); } else G.occ[j] = 0;
  // T-16: pilhagem. Quem toma a ponta de uma rota alheia leva o ouro de 2 turnos dela
  if (real(a)) for (const r of G.routes) if ((r.a === j || r.b === j) && r.f !== a && r.o !== a && RT[r.k].g) { Fa(a).gold += 2 * RT[r.k].g; log(a, `${fname(a)} pilha a ${RT[r.k].n.toLowerCase()} em ${tname(j)} (+${2 * RT[r.k].g} ouro).`); }
  checkRoutes();
  if (real(a) && G.sc.civ) civTake(a, j, d);
  if (real(d) && real(a)) { remember(d, a, 'tomou nossa terra', -30); callDefense(a, d); (Fa(d).hitBy || (Fa(d).hitBy = {}))[a] = G.round; }
  if (real(d)) {
    const D = Fa(d); D.stab = Math.max(0, D.stab - 2); if (D.hit !== G.round) D.ww = Math.min(30, D.ww + 2); D.hit = G.round; // v43: guerra defensiva; v46 (D-15): o cansaço por perda conta uma vez por rodada
    if (D.capI === j) era(a, 2, `tomou a capital de ${fname(d)}`);
    if (D.capI === j) { D.stab = Math.max(0, D.stab - 20); log(d, `${fname(d)} perde a capital ${tname(j)}!`); }
    if (!owned(d).length) eliminate(d, a);
  }
  checkWin();
}
// v90 (A-60): alcance em passos; um passo é um território ou um mar. Bases: capitais que você controla, aeródromos e
// bases aéreas; com porta-aviões, também os seus portos. Alcance pela era: 2 na Grande Guerra, 4 na Segunda, 6 na Guerra Fria
const AIR_R = { w1: 2, w2: 4, gf: 6 };
const airR = () => G.air ? AIR_R[G.sc.tech] ?? G.air.r : 0;
const airBases = f => owned(f).filter(i => G.order.some(o => Fa(o).capI === i) || nb(i, 'aer') || nb(i, 'bae') || (armyOf(f).includes('pta') && nb(i, 'por')));
// sobrevoo proibido: terra de facção em paz com você, sem aliança nem acordo de passagem
const airBan = (f, n) => n < G.N && real(G.own[n]) && G.own[n] !== f && peace(f, G.own[n]) && !allied(f, G.own[n]) && !pact(f, G.own[n], 'pas');
const airNb = n => n < G.N ? G.A[n].concat(G.zc[n].map(z => G.N + z)) : G.mz[n - G.N].a.map(z => G.N + z).concat(G.mz[n - G.N].t);
// busca em largura a partir das bases; livre = pode passar por cima de quem não autorizou
const rngOf = (f, m) => m === 'm' ? msR(f) : airR() + (airR() && countB(f, 'ccm') ? 1 : 0); // v91: centro de comando +1
function airBfs(f, free, m = 'a') {
  const M = G.N + G.mz.length, d = Array(M).fill(99), p = Array(M).fill(-1), q = m === 'm' ? owned(f).filter(i => nb(i, 'sil')) : airBases(f), R = rngOf(f, m); q.forEach(i => d[i] = m !== 'm' && nb(i, 'hng') ? -1 : 0);
  for (let h = 0; h < q.length; h++) { const x = q[h]; if (d[x] >= R || (d[x] > 0 && !free && airBan(f, x))) continue; for (const y of airNb(x)) if (d[y] > d[x] + 1) { d[y] = d[x] + 1; p[y] = x; q.push(y); } }
  return { d, p };
}
// guardado por rodada, vez e registro (toda conquista entra no registro e muda as bases)
const AIRC = new Map(); let airK = '';
const airD = (f, free, m = 'a') => { const k = [G.round, G.turnF, G.logN, G.ally && G.ally.size, G.truce && G.truce.size, G.pacts.length].join('|'); if (k !== airK) { AIRC.clear(); airK = k; } const c = f + m + (free ? '+' : ''); if (!AIRC.has(c)) AIRC.set(c, airBfs(f, free, m)); return AIRC.get(c); };
function airInfo(f, j, m = 'a') {
  const c = { s: airD(f, false, m), l: airD(f, true, m) };
  const R = rngOf(f, m), ok = c.s.d[j] <= R, viaBan = !ok && c.l.d[j] <= R, T = ok ? c.s : c.l, path = [];
  if (ok || viaBan) for (let x = T.p[j]; x >= 0 && T.p[x] >= 0; x = T.p[x]) path.unshift(x);
  if (m === 'm') { const bad = [...new Set(path.filter(n => airBan(f, n)).map(n => G.own[n]))]; return { d: Math.max(0, T.d[j]), R, ok, viaBan, path, bad, icp: path.concat(j).filter(n => n < G.N && real(G.own[n]) && G.own[n] !== f && !peace(f, G.own[n]) && nb(n, 'rdr')).length, red: T.d[j] > Math.ceil(R / 2) }; }
  const bad = [...new Set(path.filter(n => airBan(f, n)).map(n => G.own[n]))];
  const icp = path.filter(n => n < G.N && hostile(f, n) && real(G.own[n]) && ['aaa', 'aer', 'bae'].some(k => nb(n, k))).length
    + G.order.filter(o => o !== f && real(o) && Fa(o).alive && Fa(o).pat && !peace(f, o) && airD(o, false).d[j] <= R).length;
  return { d: Math.max(0, T.d[j]), R, ok, viaBan, path, bad, icp, red: T.d[j] > Math.ceil(R / 2) };
}
// quatro missões (A-62 a A-65)
const AIRM = {
  bom: ['Bombardear tropas', 'mata 1 tropa', j => G.tr[j] >= 2],
  est: ['Bombardeio estratégico', 'a obra do topo da fila perde 1 turno de produção; sem fila, as obras de defesa param por 2 turnos', j => G.q[j].length > 0 || G.bld[j].some(k => STRUCT[k].def && nb(j, k))],
  apo: ['Apoio aéreo', '+1 no maior dado dos seus ataques contra este território neste turno', j => G.AZ[j].some(i => G.own[i] === G.player || G.own[i] === G.turnF)],
};
const airHitT = I => G.air.hit + (I.red ? 1 : 0);
const airOdds = (I, k) => { const live = Math.pow((G.air.aa - 1) / 6, 1 + I.icp); return { live: Math.round(100 * live), ok: Math.round(100 * live * (k === 'apo' ? 1 : (7 - airHitT(I)) / 6)) }; };
function airRange(f) {
  const dist = Array(G.N).fill(99), q = owned(f); q.forEach(i => dist[i] = 0);
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of G.A[i]) if (dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } }
  return dist;
}
// alvos: território inimigo ao alcance (lv = aceita passar por cima de quem não autorizou, só o jogador, com aviso)
const airTargs = f => [...new Set(Object.keys(AIRM).flatMap(k => airTargets(f, k, true)))];
const airTargets = (f, k = 'bom', lv) => { if (!Fa(f).planes || !(Fa(f).camp || f === G.player)) return []; return [...Array(G.N).keys()].filter(j => hostile(f, j) && G.own[j] !== 'off' && AIRM[k][2](j) && (I => I.ok || (lv && I.viaBan))(airInfo(f, j)) && !airBases(f).includes(j)); };
function airStrike(f, j, k = 'bom') {
  const F = Fa(f), I = airInfo(f, j); if (!F.planes || !(F.camp || f === G.player) || !hostile(f, j) || !AIRM[k][2](j) || !(I.ok || (f === G.player && I.viaBan))) return null;
  warOn(f); F.planes--; G.airN = (G.airN || 0) + 1;
  // sobrevoo sem permissão: o dono ganha motivo de guerra e perde 30 de opinião (A-61)
  for (const o of I.bad) { G.cb.add(o + '>' + f); remember(o, f, 'sobrevoou nosso território sem permissão', -30); log(o, `Aviões de ${fname(f)} sobrevoam ${fname(o)} sem permissão.`); }
  const ic = Array.from({ length: I.icp }, d6), aa = d6(), down = aa >= G.air.aa || ic.some(x => x >= G.air.aa), hit = down || k === 'apo' ? 0 : d6(), kill = !down && (k === 'apo' || hit >= airHitT(I));
  let fx = '';
  if (kill && k === 'bom') { G.tr[j]--; fx = '1 tropa eliminada'; }
  else if (kill && k === 'est') { const q = G.q[j][0]; if (q) { q.p = Math.max(0, q.p - prodOf(j)); fx = sName(q.k) + ' perde 1 turno de produção'; } else { spf(j).sdf = G.round + 2; fx = 'obras de defesa param por 2 turnos'; } }
  else if (kill && k === 'apo') { (F.asup = F.asup || {})[j] = G.round; OC.clear(); fx = 'apoio aéreo: +1 no maior dado contra este território neste turno'; }
  log(f, `${fname(f)}: ${AIRM[k][0].toLowerCase()} sobre ${tname(j)}: ${down ? 'avião abatido' : kill ? fx : 'errou o alvo'}.`);
  return { aa, ic, down, hit, kill, k, fx, I };
}
// patrulha (A-65): seus aviões ficam em alerta até o seu próximo turno; ataque aéreo inimigo no seu alcance rola interceptação
function airPatrol(f) { const F = Fa(f); if (!F.planes || F.pat) return 'Sem avião livre ou patrulha já no ar.'; F.planes--; F.pat = true; log(f, `${fname(f)} põe aviões em patrulha.`); return 'Patrulha no ar até o seu próximo turno.'; }
// cartão do alvo: distância, caminho, interceptações e as missões com a chance
function airCard(j) {
  const me = G.player, I = airInfo(me, j), nm = n => n < G.N ? tname(n) : G.mz[n - G.N].n;
  const ms = Object.entries(AIRM).filter(([k, m]) => m[2](j)).map(([k, m]) => { const o = airOdds(I, k); return `<div class="tech"><div><b>${m[0]}</b> <span class="hint">${m[1]} · chega ${o.live}% · efeito ${o.ok}%</span></div><button class="mini pri" data-a="airgo" data-i="${j}" data-k="${k}">Enviar</button></div>`; }).join('');
  modal(`<h2>✈ ${esc(tname(j))}</h2><p class="hint">${I.d} passo(s) de ${I.R}${I.red ? ' · metade final do alcance: acerta com 1 a menos no dado' : ' · alcance cheio'} · ${I.icp ? I.icp + ' interceptação(ões) no caminho (antiaéreo, base aérea ou patrulha inimiga)' : 'sem interceptação além do antiaéreo do alvo'}.</p>
  <p class="hint">Caminho: ${I.path.length ? I.path.map(n => esc(nm(n))).join(' → ') + ' → ' : ''}${esc(tname(j))}.</p>
  ${I.bad.length ? `<p class="warn">Passa sobre ${I.bad.map(o => esc(fname(o))).join(', ')} sem acordo de passagem: ganham motivo de guerra contra você e perdem 30 de opinião. Não há outro caminho no alcance.</p>` : ''}
  <div class="techs">${ms || '<p>Nenhuma missão cabe neste alvo.</p>'}</div><p class="hint">${Fa(me).planes} avião(ões) livre(s). <button class="mini" data-a="apat" ${Fa(me).planes && !Fa(me).pat ? '' : 'disabled'}>Patrulha (1 avião)</button></p>`, [['Fechar']]);
}


// ---------- turnos ----------
// ---------- v40 (L1): líderes da partida inteira, com poderes da biblioteca LD (src/leaders.js) ----------
const leadersOf = (sid, d) => (sid === 'civ' && civLeaders(d)) || (LEAD[sid] && LEAD[sid][d.id]) || [{ n: d.L, ab: d.ab, y: '', d: '', fx: [] }];
const lfx = (f, c) => { const F = Fa(f); return F && F.fx ? [...F.fx, ...artsOf(f).flatMap(a => a.fx)].filter(x => x[0] === c) : []; }; // v97: artefatos somam aos poderes do líder
const ldv = (f, c, m) => lfx(f, c).reduce((s, x) => s + (m == null || x[1] === m ? x[x.length - 1] : 0), 0);
const ldCB = (f, j, m) => lfx(f, 'CB').reduce((s, x) => s + (x[1] === m && (!x[2] || (x[2] === 'hm' ? ['h', 'm'].includes(TERR[G.ter[j]].def) : G.cul[j] === f)) ? x[3] : 0), 0);
const RN = { food: 'comida', prod: 'produção', gold: 'ouro', sci: 'saber', pre: 'prestígio', stab: 'estabilidade' };
const bnOf = k => BN[k] || (typeof STRUCT[k].n === 'string' ? STRUCT[k].n : Object.values(STRUCT[k].n)[0]).toLowerCase();
const sgn = v => (v < 0 ? '−' : '+') + Math.abs(v); // v107: defeitos do criador de líder são poderes com valor negativo
const LDX = {
  ED: x => `+${x[3]} ${RN[x[2]]} em cada ${bnOf(x[1])}`,
  TR: x => `+${x[3]} ${RN[x[2]]} em ${[...x[1]].map(t => TERR[t].n.toLowerCase()).join(' e ')}`,
  CP: x => `+${x[2]} ${RN[x[1]]} na capital`,
  RT: x => `${sgn(x[1])} ouro por rota comercial ativa`,
  AB: x => `+${x[1]} rota de abastecimento e +${x[1]} de carga em cada uma`,
  CR: x => `regiões crescem com ${x[1]}% menos comida`,
  SB: x => x[1] === 'mil' ? `tecnologias militares custam ${x[2]}% menos` : `${sgn(x[2])}% de saber`,
  RF: x => `${sgn(x[1])} ${Math.abs(x[1]) > 1 ? 'tropas' : 'tropa'} de reforço por turno`,
  CB: x => `+${x[3]} no maior dado ${x[1] === 'atk' ? 'ao atacar' : 'ao defender'}${x[2] === 'hm' ? ' em colinas e montanhas' : x[2] === 'casa' ? ' nas regiões da própria cultura' : ''}`,
  NV: x => `+${x[1]} travessia marítima por turno`,
  ES: x => x[1] === 'ww' ? `cansaço de guerra pesa ${Math.abs(x[2])}% ${x[2] < 0 ? 'mais' : 'menos'}` : `${sgn(x[2])} estabilidade por turno`,
  PR: x => x[1] === 'conq' ? `+${x[2]} prestígio por região conquistada` : `+${x[2]} prestígio por turno`,
  MV: x => `maravilhas custam ${x[1]}% menos`,
  OB: x => `+${x[1]} produção em cada região com obra na fila`,
  GV: () => 'troca de governo sem anarquia',
  DP: x => `começa com ${sgn(x[1])} de relação com todas as facções`,
  OU: x => x[1] === 'conq' ? `+${x[2]} ouro por região conquistada` : `${sgn(x[2])} ouro a cada 2 regiões povoadas`,
  CT: x => (x[1] ? `+${x[1]} ${x[1] > 1 ? 'cartas' : 'carta'} no início e ` : '') + `uma carta a cada ${x[2]} turnos`,
};
const ldText = fx => (fx || []).map(x => LDX[x[0]](x)).join('; ');
// v107: criador de líder (docs/escopo.md, "Criador de líder e equilíbrio"). Orçamento fixo de 10 pontos, defeitos devolvem
// no máximo 4, teto de 7 pontos por categoria (militar, economia, cultura) e pares proibidos. Os custos saem dos líderes prontos:
// pela mesma tabela, a mediana deles custa 9 e o quarto mais forte, 10 ou mais (13 no máximo), então o criado não passa dos prontos.
const LC_AB = { tatico: ['mil', 4], tenaz: ['mil', 3], recrutador: ['mil', 4], almirante: ['mil', 2], carisma: ['cul', 4], espiao: ['cul', 4] };
const LC_B = {
  rf: ['mil', 3, ['RF', 1]], ca: ['mil', 4, ['CB', 'atk', '', 1]], cd: ['mil', 3, ['CB', 'def', '', 1]], ch: ['mil', 2, ['CB', 'def', 'hm', 1]], cc: ['mil', 2, ['CB', 'def', 'casa', 1]],
  pc: ['mil', 2, ['PR', 'conq', 1]], oc: ['mil', 2, ['OU', 'conq', 2]], sm: ['mil', 2, ['SB', 'mil', 25]], nv: ['mil', 2, ['NV', 1]],
  rt: ['eco', 3, ['RT', 1]], or: ['eco', 3, ['OU', 'reg', 1]], ob: ['eco', 3, ['OB', 1]], cg: ['eco', 2, ['CP', 'gold', 2]], cp: ['eco', 2, ['CP', 'prod', 2]], cr: ['eco', 2, ['CR', 25]], mv: ['eco', 2, ['MV', 25]], ab: ['eco', 1, ['AB', 1]],
  sb: ['cul', 3, ['SB', 'all', 10]], pt: ['cul', 3, ['PR', 'turn', 1]], ct: ['cul', 3, ['CT', 1, 5]], es: ['cul', 2, ['ES', 'stab', 1]], ww: ['cul', 2, ['ES', 'ww', 50]], dp: ['cul', 1, ['DP', 10]], gv: ['cul', 1, ['GV', 'anar', 1]],
};
// defeitos: os que todo país sente (estabilidade, saber, ouro, reforços) devolvem 2; os fáceis de evitar (guerra, rotas, vizinhos) devolvem 1
const LC_D = {
  xes: ['Impopular', 2, ['ES', 'stab', -1]], xsb: ['Avesso ao saber', 2, ['SB', 'all', -10]], xor: ['Gastador', 2, ['OU', 'reg', -1]], xrf: ['Exército mal pago', 2, ['RF', -1]],
  xrt: ['Mau negociante', 1, ['RT', -1]], xww: ['Odeia a guerra', 1, ['ES', 'ww', -50]], xdp: ['Desconfiado', 1, ['DP', -10]],
};
const LC_CAT = { mil: 'militar', eco: 'economia', cul: 'cultura' }, LC_MAX = 10, LC_REF = 4, LC_CAP = 7;
// pares proibidos: bônus e defeito sobre a mesma coisa, e traços que se contradizem
const LC_NO = [['es', 'xes'], ['sb', 'xsb'], ['or', 'xor'], ['rf', 'xrf'], ['rt', 'xrt'], ['ww', 'xww'], ['dp', 'xdp'], ['recrutador', 'xrf'], ['carisma', 'xes'], ['pc', 'xww'], ['oc', 'xww'], ['ca', 'xww']];
const lcName = k => LC_B[k] ? LDX[LC_B[k][2][0]](LC_B[k][2]) : LC_D[k] ? LC_D[k][0] : ABIL[k] ? ABIL[k][0] : k;
function lcCheck(L) {
  const bad = [], cat = { mil: 0, eco: 0, cul: 0 };
  if (!ABIL[L.ab]) bad.push('escolha um traço');
  else cat[LC_AB[L.ab][0]] += LC_AB[L.ab][1];
  (L.pk || []).forEach(k => { if (LC_B[k]) cat[LC_B[k][0]] += LC_B[k][1]; else bad.push('poder desconhecido'); });
  (L.fl || []).forEach(k => { if (!LC_D[k]) bad.push('defeito desconhecido'); });
  const ref = Math.min(LC_REF, (L.fl || []).reduce((s, k) => s + (LC_D[k] ? LC_D[k][1] : 0), 0)), pts = cat.mil + cat.eco + cat.cul;
  if (pts > LC_MAX + ref) bad.push(`passa do orçamento (${pts} de ${LC_MAX + ref})`);
  for (const c in cat) if (cat[c] > LC_CAP) bad.push(`${LC_CAT[c]} passa do teto de ${LC_CAP} (${cat[c]})`);
  if (!(L.pk || []).length) bad.push('escolha ao menos um poder');
  if ((L.pk || []).length > 4) bad.push('no máximo 4 poderes');
  if ((L.fl || []).length > 2) bad.push('no máximo 2 defeitos');
  const all = [L.ab, ...(L.pk || []), ...(L.fl || [])];
  LC_NO.forEach(([a, b]) => { if (all.includes(a) && all.includes(b)) bad.push(`${lcName(a)} não combina com ${lcName(b)}`); });
  if (!String(L.n || '').trim()) bad.push('dê um nome');
  return { pts, ref, cat, bad, left: LC_MAX + ref - pts };
}
const lcLeader = L => ({ n: String(L.n).trim().slice(0, 40), y: 'criado por você', d: String(L.d || '').trim().slice(0, 140) || 'Líder criado por você.', ab: L.ab, fx: [...L.pk.map(k => LC_B[k][2]), ...(L.fl || []).map(k => LC_D[k][2])], own: 1 });
let myLd = (() => { try { const L = JSON.parse(localStorage.getItem('sob_lider') || 'null'); return L && !lcCheck(L).bad.length ? L : null; } catch (e) { return null; } })();
let lcDraft = null;
function lcModal() {
  if (!lcDraft) lcDraft = myLd ? JSON.parse(JSON.stringify(myLd)) : { n: '', d: '', ab: 'tatico', pk: [], fl: [] };
  const L = lcDraft, C = lcCheck(L), on = k => L.ab === k || L.pk.includes(k) || L.fl.includes(k) ? 'on' : '';
  const grp = c => `<p class="hint"><b>${LC_CAT[c][0].toUpperCase() + LC_CAT[c].slice(1)}</b> · ${C.cat[c]} de ${LC_CAP} pontos</p><div class="lcg">${Object.entries(LC_B).filter(([, b]) => b[0] === c).map(([k, b]) => `<button class="mini ${on(k)}" data-a="lct" data-k="${k}">${esc(LDX[b[2][0]](b[2]))} <span class="hint">${b[1]} pt</span></button>`).join('')}</div>`;
  modal(`<h2>Criar líder</h2>
  <p class="hint">Todo líder tem ${LC_MAX} pontos, como os prontos. Defeitos devolvem pontos, no máximo ${LC_REF}. Cada área (militar, economia, cultura) aceita até ${LC_CAP}. O líder vale nas partidas que você começar com ele.</p>
  <p><label>Nome <input id="lcN" maxlength="40" value="${esc(L.n)}" placeholder="Ex.: Regente Ilda Moranes"></label></p>
  <p><label>Quem é <input id="lcD" maxlength="140" value="${esc(L.d)}" placeholder="Uma frase sobre o líder (opcional)"></label></p>
  <p class="lcp"><b>${C.left >= 0 ? `Restam ${C.left} ponto(s)` : `Passou ${-C.left} ponto(s)`}</b> · gastos ${C.pts}, orçamento ${LC_MAX}${C.ref ? ` + ${C.ref} dos defeitos` : ''}</p>
  <p class="hint"><b>Traço</b> (escolha 1)</p><div class="lcg">${Object.entries(LC_AB).map(([k, [, c]]) => `<button class="mini ${on(k)}" data-a="lct" data-k="${k}" title="${esc(ABIL[k][1])}">${ABIL[k][0]} <span class="hint">${c} pt</span></button>`).join('')}</div>
  <p class="hint">${esc(ABIL[L.ab] ? ABIL[L.ab][1] : '')}</p>
  ${['mil', 'eco', 'cul'].map(grp).join('')}
  <p class="hint"><b>Defeitos</b> (até 2)</p><div class="lcg">${Object.entries(LC_D).map(([k, d]) => `<button class="mini ${on(k)}" data-a="lct" data-k="${k}" title="${esc(LDX[d[2][0]](d[2]))}">${d[0]} <span class="hint">${esc(LDX[d[2][0]](d[2]))} · devolve ${d[1]}</span></button>`).join('')}</div>
  ${C.bad.length ? `<p class="warn">${C.bad.map(esc).join(' · ')}</p>` : `<p class="hint">Pronto: ${esc(ABIL[L.ab][0])}; ${esc(ldText(lcLeader(L).fx))}.</p>`}`,
  [['Salvar e escolher', () => lcSave()], ['Cancelar', () => { lcDraft = null; }, 1]]);
}
function lcRead() { const n = $('#lcN'), d = $('#lcD'); if (lcDraft && n) { lcDraft.n = n.value; lcDraft.d = d.value; } }
function lcToggle(k) {
  lcRead(); const L = lcDraft; if (!L) return;
  if (LC_AB[k]) L.ab = k;
  else if (LC_B[k]) L.pk = L.pk.includes(k) ? L.pk.filter(x => x !== k) : [...L.pk, k];
  else if (LC_D[k]) L.fl = L.fl.includes(k) ? L.fl.filter(x => x !== k) : [...L.fl, k];
  const bx = $('#modal .mbox'), st = bx ? bx.scrollTop : 0; lcModal(); if (bx) bx.scrollTop = st; // o modal é redesenhado: a rolagem fica onde estava
}
function lcSave() {
  lcRead(); const C = lcCheck(lcDraft);
  if (C.bad.length) { toast('O líder ainda não está pronto: ' + C.bad[0] + '.'); return lcModal(); }
  myLd = lcDraft; lcDraft = null; pickLd = -1;
  try { localStorage.setItem('sob_lider', JSON.stringify(myLd)); } catch (e) { }
  showSetup();
}
// escolhe o líder de cada facção (jogador: ld; rivais: o primeiro, ou sorteado) e aplica o que vale no início
function ldSetup(ld, rl) {
  for (const f of G.order) {
    const F = Fa(f), d = G.sc.f.find(x => x.id === f), Ls = d ? leadersOf(G.sc.id, d) : [{ n: F.L, ab: F.ab, y: '', d: '', fx: [] }];
    const own = f === G.player && ld === -1 && myLd && !lcCheck(myLd).bad.length, k = own ? -1 : f === G.player ? Math.max(0, Math.min(ld || 0, Ls.length - 1)) : rl ? Math.floor(rnd() * Ls.length) : 0, x = own ? lcLeader(myLd) : Ls[k];
    Object.assign(F, { lead: k, L: x.n, ab: x.ab, Ly: x.y, Ld: x.d, fx: x.fx });
    if (!G.sc.civ) F.agenda = agendaOf(x.n);
  }
  for (const f of G.order) {
    const F = Fa(f);
    if (F.ab === 'espiao') F.cards.push(drawCard(), drawCard());
    for (const x of lfx(f, 'CT')) for (let n = 0; n < x[1]; n++) F.cards.push(drawCard());
    const dp = ldv(f, 'DP'); if (dp) G.order.forEach(o => remember(o, f, 'diplomacia de ' + F.L, dp));
  }
}
function ldPickHtml(sc) {
  const d = sc.f.find(f => f.id === pickF), Ls = leadersOf(sc.id, d); if (pickLd >= Ls.length || (pickLd < 0 && !myLd)) pickLd = 0;
  const mk = `<p class="hint"><button class="mini" data-a="ldc">✎ ${myLd ? 'Editar o seu líder' : 'Criar um líder'}</button> ${myLd ? 'O seu líder vale em qualquer facção.' : 'Monte um líder com 10 pontos, como os prontos, e jogue com ele em qualquer facção.'}</p>`;
  if (Ls.length < 2 && !myLd) return `<p class="hint">Esta facção tem um só líder${Ls[0] ? ': ' + esc(Ls[0].n) : ''}.</p>` + mk;
  return `<div class="ldg">${[...Ls.map((x, k) => [x, k]), ...(myLd ? [[lcLeader(myLd), -1]] : [])].map(([x, k]) => `<button class="ldc ${pickLd === k ? 'on' : ''}" data-a="ldp" data-k="${k}"><b>${esc(x.n)}</b>${x.y ? ` <em>${esc(x.y)}</em>` : ''}<span>${esc(x.d)}</span><small>${ABIL[x.ab][0]}: ${esc(ABIL[x.ab][1])}</small>${x.fx.length ? `<small class="pw">⚜ ${esc(ldText(x.fx))}</small>` : ''}</button>`).join('')}</div>${mk}`;
}
function beginTurn(f) {
  const F = Fa(f);
  // A-49: o cansaço de guerra come a recuperação de estabilidade
  F.stab = Math.max(0, Math.min(100, F.stab + 2 + (F.ab === 'carisma' ? 3 : 0) + ldv(f, 'ES', 'stab') + 2 * countB(f, 'tem') + Math.min(4, luxOf(f)) + Math.min(6, income(f).stab) - Math.floor(F.ww * (1 - ldv(f, 'ES', 'ww') / 100) / (pol(f, 'ppg') ? 10 : 5))));
  // Grande Biblioteca (C-202): tecnologias que duas outras facções já têm
  if (hasW(f, 'gbi')) TECH.forEach(t => { if (!has(f, t.k) && G.order.filter(o => o !== f && Fa(o).alive && has(o, t.k)).length >= 2) { F.tech.push(t.k); log(f, `A Grande Biblioteca dá ${tName(t.k)} a ${fname(f)}.`); } });
  owned(f).forEach(i => { if (G.fort[i] > 0) G.fort[i]--; if (G.occ[i] > 0) G.occ[i]--; });
  F.conq = false; F.cq = 0; F.ofs = false; G.phase = 'ref'; G.sel = G.tgt = null; G.card = null; G.mode = null; G.seaUsed = new Set(); G.zUse = {}; G.mv = []; G.arr = []; G.acted = new Set();
  for (const [i, n] of Object.entries(F.recQ)) if (G.own[i] === f) G.tr[i] += n;
  F.recQ = {};
  // v43: levante nacional. Capital sob ameaça recebe milícia; quem está encurralado (≤ 1/4 do tamanho inicial) recebe mais
  mercsLeave(f);
  checkRoutes();
  for (const r of myRoutes(f)) if (r.k === 'mar' && rLive(r) && navOf(f) < 2 && rnd() < 1 / 6) { r.cut = G.round; log(f, `Piratas atacam a rota marítima de ${fname(f)} saindo de ${tname(r.a)}: ela não rende nesta rodada.`); } // T-17
  const inc = income(f); F.gold += inc.gold; F.sci += anar(f) ? 0 : inc.sci; F.pre += inc.pre; for (const x of lfx(f, 'CT')) if (G.round % x[2] === 0 && F.cards.length < 5) F.cards.push(drawCard()); govTurn(f); succession(f); figures(f); events(f);
  payUpkeep(f); produce(f); grow(f); society(f); diploTurn(f); if (real(f)) era12Turn(f); research(f);
  F.navLeft = navOf(f); F.planes = planesOf(f); sqTurn(f); // v89
  F.pat = false; F.asup = {}; // v90
  F.pa = paOf(f); F.camp = F.recOn = F.tradeOn = F.bldOn = false;
  if (F.stab < 35) {
    let p = (35 - F.stab) / 35 * .5; if (F.ab === 'carisma') p /= 2;
    const all = owned(f).filter(i => i !== F.capI && !nb(i, 'tri')), occ = all.filter(occupied), cand = occ.length ? occ : all;
    if (cand.length && rnd() < p) {
      const i = cand[Math.floor(rnd() * cand.length)];
      G.own[i] = 'reb'; G.tr[i] = Math.max(2, G.tr[i]); G.rl[i] = 'Revoltosos'; F.stab += 8;
      log(f, `Revolta em ${tname(i)}! A província se declara rebelde contra ${fname(f)}.`);
      if (f === G.player && !G.auto) toast(`Revolta em ${tname(i)}! Sua estabilidade está baixa.`);
      if (!owned(f).length) { F.alive = false; if (f === G.player && !G.auto) return endGame(null, 'elim'); }
    }
  }
  F.reinf = reinfOf(f).r;
  // D-03; v47 (V-11): a contagem só começa quando a vitória libera, e todos são avisados para reagir
  F.hold = objDone(f) && G.round >= minWin() ? F.hold + 1 : 0;
  if (F.hold === 1 && G.len.hold > 1) { log(f, `Alerta: ${fname(f)} cumpriu o objetivo e vence se segurá-lo por mais ${G.len.hold - 1} turno(s).`); if (f !== G.player && !G.auto) toast(`${fname(f)} cumpriu o objetivo! Tome um alvo dela em ${G.len.hold - 1} turno(s) ou ela vence.`); }
  vicTurn(f); if (G.over) return; // parte 13
  if (G.round < minWin()) return;
  if (F.hold >= G.len.hold) endGame(f, 'obj');
  else if (legacy(f) >= legWin() && G.own[F.capI] === f) endGame(f, 'leg');
}
function finishTurn(f) {
  if (f === G.player) G.offers = [];
  for (const i of owned(f)) G.dug[i] = G.tr[i] >= 2 && !G.acted.has(i) && !G.arr[i] ? 1 : 0; // A-45: quem fica parado se entrincheira
  const F = Fa(f);
  F.ww = F.camp && gov(f) !== 'ppu' ? Math.min(30, F.ww + (gov(f) === 'rep' || gov(f) === 'sdm' ? 2 : 1)) : Math.max(0, F.ww - 2);
  if ((F.conq || F.ab === 'espiao') && F.cards.length < 5) F.cards.push(drawCard(F.conq ? 0 : undefined)); // conquista rende carta de guerra
  G.sel = G.tgt = null; G.card = null;
}
async function advance() {
  checkWin(); if (G.over) return; // v50: confere eliminação e dominação ao fim de cada turno, não só da rodada
  G.cur++;
  if (G.cur >= G.order.length) {
    G.cur = 0; await rebelsAct(); if (G.over) return;
    G.round++; ageCheck(); plague(); congress(); climate(); vicRound(); seasonRound(); if (G.sc.civ) civRound(); histPush();
    if (G.round > G.rounds) return endGame(null, 'turns');
    for (const e of G.sc.ev.filter(e => evRound(e) === G.round)) { applyEvent(e); render(); if (G.over) return; const g = G; if (!G.auto) await modal(`<p class="kick">${esc(G.sc.n)} · rodada ${G.round}</p><h2>${esc(e.n)}</h2><p>${esc(e.d)}</p>`, [['Continuar']]); live(g); }
    checkWin();
  }
}
const STALE = { stale: 1 };
function live(g) { if (G !== g || g.over) throw STALE; }
async function loop() { try { await loop0(); } catch (e) { if (e !== STALE) throw e; } }
async function loop0() {
  while (!G.over) {
    const f = G.order[G.cur], F = Fa(f);
    if (F.alive && F.entered) {
      G.turnF = f; if (f === G.player && !G.auto) save(); beginTurn(f); if (G.over) return; if (f === G.player && !G.auto && Fa(f).reinf > 0) { cmdOpen = 'mil'; cmdMilX = false; } render();
      if (f === G.player && !G.auto) { hegCheck(); repBuild(); if (G.round > 1) { G.tab = 'imp'; G.isub = 'acoes'; } render(); if (G.round > 1 && innerWidth <= 820) { const e = $('.is-acoes .rep'); if (e) e.scrollIntoView({ block: 'start' }); else scrollTo(0, 0); } if (G.evq.length) showChoice(); return; }
      await aiTurn(f); if (G.over) return;
      finishTurn(f);
    }
    await advance();
  }
}
async function playerEnd() {
  if (G.turnF !== G.player || G.busy || G.over) return;
  if (G.pend) return toast('Ocupe o território conquistado primeiro.');
  if (Fa(G.player).reinf > 0) return toast(`Distribua os reforços antes de encerrar o turno (faltam ${Fa(G.player).reinf}).`);
  repMark(); finishTurn(G.player); hideBattle(); await advance(); render(); loop();
}

// ---------- eventos ----------
function applyEvent(e) {
  log(null, `Evento: ${e.n}. ${e.d}`);
  const killIfEmpty = o => { if (real(o) && Fa(o).alive && !owned(o).length) { Fa(o).alive = false; if (o === G.player && !G.auto) endGame(null, 'elim'); } };
  for (const [op, a, b, c, d] of e.fx) {
    const ids = a === '*' ? G.order : [a];
    if (op === 'stab') ids.forEach(f => { const F = Fa(f); if (F.alive) F.stab = Math.max(0, Math.min(100, F.stab + b)); });
    else if (op === 'addcap') { const F = Fa(a); if (!F.alive || !F.entered) continue; const T = owned(a); if (!T.length) continue; const i = G.own[F.capI] === a ? F.capI : T.sort((x, y) => G.tr[y] - G.tr[x])[0]; G.tr[i] += b; }
    else if (op === 'team') Fa(a).team = b;
    else if (op === 'oil') { G.oilP = a; G.oilU = G.round + b * G.len.k; } // v110: preço do petróleo por um tempo
    else if (op === 'dry') G.dryX = (G.dryX || 0) + a; // v110: a seca aperta
    else if (op === 'truce') { if (!allied(a, b)) G.truce.add(tk(a, b)); }
    else if (op === 'endtruce') G.truce.delete(tk(a, b));
    else if (op === 'wed') { if (Fa(a).alive && Fa(b).alive && !pact(a, b, 'cas')) { G.truce.add(tk(a, b)); G.pacts.push({ k: 'cas', a, b, u: 0 }); } } // v99
    else if (op === 'active') Fa(a).passive = false;
    else if (op === 'leader') { Fa(a).L = b; Fa(a).ab = c; }
    else if (op === 'air') Fa(a).airX += b;
    else if (op === 'troops') G.tr[G.ix[a]] += b;
    else if (op === 'rebels') { const i = G.ix[a], o = G.own[i]; G.own[i] = 'reb'; G.tr[i] = b; G.rl[i] = c; G.fort[i] = 0; killIfEmpty(o); }
    else if (op === 'place') { const i = G.ix[a], o = G.own[i], F = Fa(b); if (!F.alive) continue; G.own[i] = b; G.tr[i] = c; G.fort[i] = 0; delete G.rl[i]; killIfEmpty(o); }
    else if (op === 'give') { const F = Fa(b); F.entered = true; F.alive = true; if (d !== undefined) F.team = d; a.forEach(n => { const i = G.ix[n]; if (G.own[i] === 'neu') { G.own[i] = b; G.tr[i] = c; } }); F.t0 = owned(b).length; if (!F.t0) F.alive = false; }
    else if (op === 'attrit') { expand(G.m, [].concat(a)).forEach(n => { const i = G.ix[n]; if (G.own[i] !== b && real(G.own[i])) G.tr[i] = Math.max(1, Math.floor(G.tr[i] / 2)); }); }
  }
}
async function rebelsAct() {
  for (let i = 0; i < G.N; i++) {
    if (G.own[i] !== 'reb') continue;
    if (G.tr[i] < 8) G.tr[i]++;
    if (G.tr[i] < 5) continue;
    const t = G.A[i].filter(j => real(G.own[j]) && G.tr[j] <= G.tr[i] - 3 && !isSea(i, j)).sort((x, y) => G.tr[x] - G.tr[y])[0];
    if (t == null) continue;
    const d = G.own[t];
    let r; do { r = roll(i, t); } while (!r.won && G.tr[i] > 2);
    if (r.won) { const l = G.rl[i] || 'Rebeldes'; log(d, `${l} tomam ${tname(t)} de ${fname(d)}.`); conquer(i, t, Math.min(r.ad, G.tr[i] - 1)); G.rl[t] = l; if (G.over) return; }
  }
}

// ---------- vitória ----------
function checkWin() {
  if (G.over) return;
  // v50: quem ficou sem território por qualquer via (revolta, golpe, carta, evento, secessão) está eliminado
  for (const f of G.order) { const F = Fa(f); if (F.alive && F.entered && !owned(f).length) { F.alive = false; log(f, `${fname(f)} foi eliminado: perdeu o último território.`); if (f === G.player && !G.auto) return endGame(null, 'elim'); } }
  const alive =G.order.filter(f => Fa(f).alive && Fa(f).entered);
  for (const f of alive) if (!alive.some(o => !allied(f, o)) && !G.order.some(o => Fa(o).late && !Fa(o).entered && !allied(f, o))) {
    if (alive.length === 1 || G.round >= minWin()) return endGame(f, 'dom');
    // cedo demais para a aliança vencer: sem inimigo comum, ela se desfaz numa trégua que pode ser rompida
    for (const a of alive) for (const b of alive) if (a < b) G.truce.add(tk(a, b));
    alive.forEach(a => { Fa(a).team = null; }); G.ally.clear();
    log(null, 'Sem inimigo comum, a aliança se desfaz. Os antigos aliados ficam em trégua, mas agora disputam o mapa entre si.');
    if (!G.auto) toast('A aliança se desfez: os antigos aliados agora são rivais em trégua.');
    return;
  }
}
function endGame(w, why) {
  if (G.over) return; G.over = true;
  try { localStorage.removeItem(SAVE); } catch (e) { }
  const rank = G.order.filter(f => Fa(f).entered).sort((a, b) => score(b) - score(a));
  if (!w && why === 'turns') w = rank[0];
  G.winner = w; G.why = why;
  const pw = w && allied(w, G.player);
  log(w, why === 'elim' ? 'Você foi eliminado.' : `${fname(w)} vence (${why === 'obj' ? 'objetivo cumprido' : why === 'leg' ? 'legado' : why === 'dom' ? 'dominação' : VIC[why] ? 'vitória de ' + VIC[why].n.toLowerCase() : 'maior pontuação ao fim das rodadas'}).`);
  render();
  if (G.auto) return;
  const rows = rank.map(f => `<tr><td><i class="dot" style="background:${Fa(f).c}"></i>${esc(fname(f))}${f === G.player ? ' (você)' : ''}</td><td>${owned(f).length}</td><td>${capsHeld(f)}</td><td>${score(f)}</td></tr>`).join('');
  const t = why === 'elim' ? 'Derrota' : pw ? (w === G.player ? 'Vitória!' : 'Vitória da aliança!') : 'Derrota';
  const sub = why === 'elim' ? 'Seus últimos territórios caíram.' : why === 'obj' ? `${fname(w)} cumpriu o objetivo: ${objText(Fa(w))}` : why === 'leg' ? `${fname(w)} chegou a ${legWin()} pontos de legado: ciência, obras e cultura.` : why === 'dom' ? `${fname(w)} e aliados dominaram o mapa.` : VIC[why] ? `${fname(w)} vence por ${VIC[why].n.toLowerCase()}: ${VIC[why].fx}.` : `Fim das ${G.rounds} rodadas. Vence quem mais cresceu: territórios ganhos desde o início, +2 por capital e +2 por alvo do objetivo controlado.`;
  modal(`<p class="kick">${esc(G.sc.n)}</p><h2>${t}</h2><p>${esc(sub)}</p><table class="rank"><tr><th>Facção</th><th>Terr.</th><th>Cap.</th><th>Pontos</th></tr>${rows}</table>${histChart()}${timeline() ? '<h4>Linha do tempo</h4><ul class="tl">' + timeline() + '</ul>' : ''}`, [['Jogar de novo', () => startScenario(G.sc.id, G.player, G.diff, false, G.lenK, 0, false, G.nvM)], ['Escolher cenário', showSetup]]);
}

// ---------- salvar ----------
// Salvamento automático no início de cada turno seu; 3 espaços manuais e arquivo exportável guardam esse mesmo ponto (D-11).
const SLOT = n => SAVE + '-' + n;
function snapshot() {
  const F = {}; G.order.forEach(f => { const X = Fa(f); F[f] = Object.fromEntries(Object.entries(X).filter(([k]) => !['tS', 'tN', 'tSet'].includes(k))); });
  return JSON.stringify({ v: 5, sc: G.sc.id, player: G.player, diff: G.diff, len: G.lenK, nv: G.nvM, nk: G.nuk, own: G.own, tr: G.tr, fort: G.fort, bld: G.bld, q: G.q, occ: G.occ, lv: G.lv, food: G.food, gvr: G.gvr, gfc: G.gfc, genA: G.genA, fai: G.fai, shd: G.shd, fld: G.fld, oilP: G.oilP, oilU: G.oilU, dryX: G.dryX, faiths: G.faiths, pacts: G.pacts, ally: [...G.ally], mem: G.mem, cb: [...G.cb], truceT: G.truceT, dem: G.dem, cs: G.cs, cul: G.cul, asm: G.asm, win: G.win, dug: G.dug, foc: G.foc || {}, corp: G.corp, cong: G.cong, banMis: G.banMis, polLim: G.polLim, green: G.green || 0, civ: G.sc.civ || null, hist: G.hist || [], crise: G.crise || null, ruin: [...(G.ruin || [])], seen: G.seen ? [...G.seen] : null, routes: G.routes, sub: G.sub || null, emb: [...G.emb], rl: G.rl, F, cur: G.cur, round: G.round, truce: [...G.truce], cool: G.cool, log: G.log.slice(0, 30), trades: G.trades, at: Date.now() });
}
function save() { try { G.snap = snapshot(); localStorage.setItem(SAVE, G.snap); } catch (e) { } }
function loadSave(k = SAVE) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function restore(s) {
  if (s && s.civ) civSetup(s.civ); // MC-08: o mundo volta pela semente
  const sc = s && s.v === 5 && SCEN.find(x => x.id === s.sc); if (!sc) return false;
  startScenario(sc.id, s.player, s.diff, true, s.len, 0, false, s.nv, s.nk);
  Object.assign(G, { own: s.own, tr: s.tr, fort: s.fort, bld: s.bld, q: s.q, occ: s.occ, lv: s.lv || G.lv, food: s.food || G.food, gvr: s.gvr || {}, gfc: s.gfc || {}, genA: s.genA || {}, evq: [], fai: s.fai || G.fai, shd: s.shd || G.shd, fld: s.fld || G.fld, oilP: s.oilP, oilU: s.oilU, dryX: s.dryX, faiths: s.faiths || {}, pacts: s.pacts || [], ally: new Set(s.ally || []), mem: s.mem || {}, cb: new Set(s.cb || []), truceT: s.truceT || {}, dem: s.dem || null, cs: s.cs || {}, offers: [], cul: s.cul || G.cul, asm: s.asm || G.asm, win: s.win || G.win, dug: s.dug || G.dug, foc: s.foc || {}, corp: s.corp || [], cong: s.cong || { on: false, res: [], pv: {} }, banMis: s.banMis || 0, polLim: s.polLim || 0, green: s.green || 0, ruin: new Set(s.ruin || []), hist: s.hist || [], crise: s.crise || null, seen: s.seen ? new Set(s.seen) : G.seen, routes: s.routes || [], emb: new Set(s.emb || []), rl: s.rl, cur: s.cur, round: s.round, truce: new Set(s.truce), cool: s.cool, log: s.log, trades: s.trades });
  for (const [f, v] of Object.entries(s.F)) Object.assign(G.F[f], v);
  G.sub = s.sub || G.sub;
  render(); loop(); return true;
}
function resume(k) { restore(loadSave(k)); }
function saveModal() {
  const row = n => { const s = loadSave(SLOT(n)), sc = s && SCEN.find(x => x.id === s.sc); return `<div class="tech"><div><b>Espaço ${n}</b> <span class="hint">${sc ? esc(sc.n) + ' · rodada ' + s.round + ' · ' + new Date(s.at).toLocaleString('pt-BR') : 'vazio'}</span></div><button class="mini pri" data-a="slot" data-n="${n}">Salvar aqui</button></div>`; };
  modal(`<h2>Salvar partida</h2><p class="hint">Guarda o início do seu turno atual (rodada ${G.round}).</p><div class="techs">${[1, 2, 3].map(row).join('')}</div><div class="row"><button class="mini" data-a="export">Exportar arquivo</button></div>`, [['Fechar']]);
}
let DL = null; // capacidade de downloads do visualizador (null fora dele)
try { window.claude?.use?.('downloads')?.then(d => { DL = d; }, () => {}); } catch (e) { }
function exportSave() {
  const s = G.snap || snapshot(), name = `soberania-${G.sc.id}-rodada${G.round}.json`;
  if (DL) { DL.save({ filename: name, data: s }).then(() => toast('Arquivo da partida salvo.'), e => toast(e && e.code === 'declined' ? 'Exportação cancelada.' : 'Este aparelho não deixou salvar o arquivo. Use os espaços de salvamento.')); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importSave(file) {
  file.text().then(t => { let s; try { s = JSON.parse(t); } catch (e) { } if (!restore(s)) $('#resume').insertAdjacentHTML('beforeend', '<p class="hint">Arquivo de partida inválido ou de uma versão antiga.</p>'); });
}

// ---------- IA ----------
function tval(f, j) {
  const F = Fa(f), o = G.own[j], n = tname(j);
  let v = 1;
  if ((F.obj.hold || []).includes(n) || (F.obj.any || []).includes(j) || F.capI === j) v += 4;
  const co = capOwner(j); if (co && co !== f) v += 2;
  const reg = G.regT[G.m.terr[j].r], mine = reg.filter(k => G.own[k] === f).length;
  v += 2.5 * mine / reg.length;
  if (o === 'neu') v += .4; if (o === 'reb') v += .8;
  if (o === G.player && G.diff === 2) v += .4;
  return v;
}
const threat = (f, i) => G.A[i].reduce((s, j) => s + (real(G.own[j]) && hostile(f, j) ? G.tr[j] : 0), 0);
// IA-20 (v59): hegemonia. Quem tem muito mais terra que o segundo vira a ameaça comum: os rivais priorizam atacá-la, fazem trégua entre si e podem romper a trégua com ela
function hegemon() {
  if (G.round <= openR()) return null;
  const fs = G.order.filter(f => Fa(f).alive && Fa(f).entered).map(f => [f, owned(f).length]).sort((a, b) => b[1] - a[1]);
  if (fs.length < 3) return null;
  const [a, b] = fs; return a[1] >= 5 && a[1] >= 1.35 * b[1] && a[1] >= .18 * G.N ? a[0] : null;
}
function hegCheck() {
  const h = hegemon();
  if (h !== (G.heg || null)) { G.heg = h; if (h) { log(h, `${fname(h)} domina o mapa: os rivais passam a tratá-la como a maior ameaça e se unem contra ela.`); if (!G.auto) toast(h === G.player ? 'Você domina o mapa: os rivais se unem contra você.' : `${fname(h)} domina o mapa: os rivais se unem contra ela.`); } }
  return h;
}
const hegB = (f, j) => G.heg && f !== G.heg && G.own[j] === G.heg && !allied(f, G.heg) ? 4 : 0;
function bestAttack(f, minEdge, probe) {
  let best = null;
  for (const i of owned(f)) {
    if (G.tr[i] < 2) continue;
    for (const j of G.A[i]) {
      if (!canAtk(f, i, j, probe)) continue;
      const edge = G.tr[i] - G.tr[j] - defBonus(j) - (isSea(i, j) ? 1 : 0);
      if (edge < minEdge) continue;
      const d = G.own[j], th = real(d) && Fa(d).hold > 0; // v47: quem está segurando o objetivo vira alvo, sobretudo a capital e os alvos dele
      const s = tval(f, j) * (edge + 1) / (G.tr[j] + 1) + (G.bld[j].length ? 1 : 0) + hegB(f, j) + (th ? 3 + (j === Fa(d).capI || (Fa(d).obj.hold || []).some(n => G.ix[n] === j) ? 4 : 0) : 0);
      if (!best || s > best[2]) best = [i, j, s];
    }
  }
  return best;
}
function aiCards(f, phase) {
  const F = Fa(f), border = owned(f).filter(i => G.A[i].some(j => hostile(f, j)));
  if (phase === 'ref') {
    for (let h = F.cards.length - 1; h >= 0; h--) { const c = F.cards[h]; if (c.k === 0 || (c.k === 3 && F.stab < 55)) playCard(f, h); else if (c.k >= 12) playCard(f, h, aiMgmtT(f, c.k)); }
    if (F.cards.length >= 5) { const h = F.cards.findIndex(c => c.k >= 12); if (h >= 0) F.cards.splice(h, 1); } // mão cheia de carta sem uso: descarta uma para voltar a comprar
    return;
  }
  const use = (k, t, t2) => { const h = F.cards.findIndex(c => c.k === k); return h >= 0 && playCard(f, h, t, t2); };
  const enemyNear = border.flatMap(i => G.A[i]).filter(j => hostile(f, j));
  const big = enemyNear.filter(j => real(G.own[j])).sort((a, b) => G.tr[b] - G.tr[a])[0];
  if (big != null && G.tr[big] >= 6) use(4, big);
  if (big != null && F.camp) use(7, G.air ? null : big);
  const weak = enemyNear.filter(j => G.tr[j] <= 3 && !capOwner(j)).sort((a, b) => tval(f, b) - tval(f, a))[0]; if (weak != null) use(11, weak);
  const shaky = G.order.filter(o => Fa(o).alive && Fa(o).entered && !peace(f, o) && Fa(o).stab < 50).sort((a, b) => Fa(a).stab - Fa(b).stab)[0];
  if (shaky) use(5, owned(shaky)[0]);
  const rich = G.order.filter(o => o !== f && Fa(o).alive && !allied(f, o) && Fa(o).cards.length >= 3)[0]; if (rich) use(8, owned(rich)[0]);
  const hot = border.sort((a, b) => (threat(f, b) - G.tr[b]) - (threat(f, a) - G.tr[a]))[0];
  if (hot != null && threat(f, hot) > G.tr[hot] * 1.5) {
    const foe = G.A[hot].map(j => G.own[j]).filter(o => real(o) && !peace(f, o)).sort((a, b) => power(b) - power(a))[0];
    if (foe && power(foe) > power(f)) use(10, owned(foe)[0]);
    use(1, hot);
  }
  if (F.camp && owned(f).some(i => G.AZ[i].some(j => isSea(i, j) && hostile(f, j)))) use(9);
  if (F.camp && bestAttack(f, 1)) use(2);
}
// ---------- IA de governo: a cada ponto de ação, escolhe a opção de maior valor ----------
const TECH_W = { adm: 6, eng: 4, com: 4.5, tat: 4, nav: 2.5, con: 4, ret: 3.5, log: 4, arq: 5, dou: 4 };
function aiOptions(f) {
  const F = Fa(f), T = owned(f), o = [];
  const border = T.filter(i => G.AZ[i].some(j => hostile(f, j)));
  const hot = border.slice().sort((a, b) => (threat(f, b) - G.tr[b]) - (threat(f, a) - G.tr[a]))[0];
  if (!F.camp && !F.passive) {
    let n = 0; for (const i of T) for (const j of G.AZ[i]) if (canAtk(f, i, j, true) && G.tr[i] - G.tr[j] - defBonus(j) >= 2) n++;
    const dfs = (F.hit || -9) >= G.round - 1 || G.order.some(o => o !== f && real(o) && Fa(o).alive && Fa(o).hold > 0 && !allied(f, o)); // v47: alguém segurando o objetivo também mobiliza; v43: invadida, a IA contra-ataca em vez de se encolher pelo cansaço
    if (n) o.push([4 + Math.min(3, n * .5) + (G.round > 2 ? .5 : 0) + (dfs ? 1.5 : -F.ww * .15) - (F.stab < 30 ? 1.5 : 0), 'camp']); // D-10: cansaço e instabilidade seguram a IA
  }
  if (!F.bldOn) {
    const idle = T.filter(i => !G.q[i].length && aiPick(f, i)).length, rich = F.gold > 14 && T.some(i => G.q[i].some(x => x.t < G.round));
    if (idle || rich) o.push([2.4 + Math.min(3, idle * .8) + (rich ? 1.5 : 0), 'obras']);
  }
  if (!F.recOn && F.gold >= 2 * troopCost(f)) o.push([2.4 + Math.min(3, F.gold / troopCost(f) * .2) + (hot != null && threat(f, hot) > G.tr[hot] ? 1 : 0), 'rec']);
  if ((F.stab < 35 || hap(f) < 0) && F.gold >= ECON.fest) o.push([5, 'fest']);
  const inf = T.flatMap(i => G.A[i]).filter(j => canInfl(f, j)).sort((a, b) => tval(f, b) / inflCost(f, b) - tval(f, a) / inflCost(f, a))[0];
  if (inf != null) o.push([3.4 + tval(f, inf) * .4, 'infl', inf]);
  if (F.pre >= ECON.agit + 2) { const j = border.flatMap(i => G.A[i]).find(j => real(G.own[j]) && hostile(f, j) && Fa(G.own[j]).stab < 45); if (j != null) o.push([1.8, 'agit', j]); }
  if (F.stab > 65) o.push([1.3, 'tax']);
  const next = F.res && TK[F.res];
  if (F.gold >= ECON.route + 2 && supOf(f).length < supMax(f)) { const st = settled(f).filter(i => G.lv[i]), sur = i => yieldOf(i).food - foodUse(i), hun = st.find(i => sur(i) + supNet(i, 'food') < 0), src = hun == null ? null : st.filter(i => i !== hun && sur(i) >= 2 && supWay(f, i, hun)).sort((a, b) => sur(b) - sur(a))[0]; if (src != null) o.push([3.2, 'sup', src, hun]); } // v35: socorre região com fome
  if (F.gold >= ECON.route + 2) { const r = routeCands(f)[0]; if (r) o.push([2.6 + r.v * .45, 'rota', r.a, r.b]); } // parte 6
  if (!F.tradeOn && next && F.gold >= 8 && (techCost(next, f) - F.sci) * 2 <= F.gold - 3) o.push([2.6, 'trade']);
  return o;
}
// IA de obras: valor de cada construção num território; manutenção só se o ouro aguentar
function aiBVal(f, k, i) {
  const F = Fa(f), S = STRUCT[k], n = owned(f).filter(j => built(j, k) || queued(j, k)).length;
  const net = income(f).gold - upkeepOf(f).b - upkeepOf(f).t - owned(f).reduce((s, j) => s + G.q[j].reduce((t, x) => t + (STRUCT[x.k].up || 0), 0), 0);
  if (S.up && net - S.up < 1) return 0;
  const th = threat(f, i), cap = i === F.capI;
  switch (k) {
    case 'ofi': return 3.6 - .25 * n + (cap ? 1.2 : 0);
    case 'mer': return 4.6 - .35 * n;
    case 'aca': return 4.2 - .7 * n + (cap ? .5 : 0);
    case 'qua': return (th ? 2.8 : .6) - .9 * n;
    case 'for': return th >= G.tr[i] * .7 ? (cap ? 3.6 : 2.2) : 0;
    case 'tem': return (F.stab < 55 ? 3.6 : 1.6) - .5 * n;
    case 'por': return G.A[i].some(j => isSea(i, j) && hostile(f, j)) ? 2.6 - 1.2 * n : 0;
    case 'aer': return 3.4 - .9 * n;
    case 'mar': return 7;
  }
  if (!S.z) { // parte 4: catálogo, avaliado pelos rendimentos e efeitos
    const W = { food: G.lv[i] < 4 ? .6 : .15, prod: .7, gold: 1, sci: .8, pre: .5, stab: F.stab < 60 ? .7 : .2 };
    let v = Object.entries(S.y || {}).reduce((s, [r, a]) => s + a * W[r], 0) + (S.lg ? .6 : 0) + (S.ww ? 4.5 : 0) + (S.nav ? .8 : 0) + (S.rf ? 2.2 : 0)
      + (S.vic ? 8 : 0) + (S.mk && !goods(f).has(S.mk) ? 2.5 : 0) + .5 * (S.hp || 0) + .4 * (S.cu || 0) + .5 * (S.hl || 0) + (S.sciLv ? .8 * G.lv[i] : 0) + (S.pm ? 1.5 : 0) + (S.sd ? .3 : 0) - .3 * Math.max(0, S.plu || 0) + (S.ag || 0) + (k === 'rep' && !n && has(f, 'ele') && !goods(f).has('ene') ? 2.5 : 0); // parte 12; v65: ag e represa
    if (S.def) v += th >= G.tr[i] * .7 ? 2 * S.def : .2;
    if (S.atk) v += th ? 1.6 : .3;
    const near = !growMax(i) && G.food[i] >= growNeed(i) * .5;
    if (k === 'aqu') v += G.lv[i] === 2 && near ? 3.5 : 0;
    if (k === 'san') v += G.lv[i] === 3 && near ? 3 : .3;
    if (k === 'tri') v += F.stab < 40 ? 2.5 : 0;
    if (k === 'cel') v += .6;
    if (k === 'est') { const nt = netOf(f); v += !nt.core.has(i) && G.A[i].some(j => nt.core.has(j) && road(j) + (j === F.capI) > 0) ? 1.4 + (worked(i).length ? 1 : 0) + G.A[i].filter(j => G.own[j] === f && worked(j).length && !nt.linked.has(j)).length : .2; }
    if (k === 'pav') v += .3;
    return v - .15 * n;
  }
  // zonas de recurso: rendimento novo + jazidas que passam a ser exploradas
  const y = { ...S.y }, g = goods(f), W = { food: G.lv[i] < 4 ? .6 : .15, prod: .7, gold: 1, sci: .8, pre: .5, stab: .3 };
  if (k === 'agr' && G.riv[i]) y.food++;
  y[Object.keys(S.y)[0]] += Math.min(3, G.A[i].filter(j => G.own[j] === f && built(j, k)).length);
  // v106: a IA abre uma zona de energia (uma por vez) quando já tem Eletricidade e ainda não tem energia
  let v = { zin: 1.5, zen: 1.5 + (built(i, 'rep') && !g.has('ene') ? 2 : 0) + (!g.has('ene') && has(f, 'ele') && !owned(f).some(j => built(j, 'zen') || G.q[j].some(x => x.k === 'zen')) ? 4 : 0), zcu: .4 * S.cu, ztu: .5 * S.hp }[k] || 0; // parte 12: zonas de base
  for (const d of G.dep[i]) if (DEP[d].z === S.z) { for (const [r, a] of Object.entries(DEP[d].y)) y[r] = (y[r] || 0) + a; if (!g.has(d)) v += DEP[d].lux ? 1.2 : d === 'fer' || d === 'cav' ? 1 : 0; }
  for (const [r, a] of Object.entries(y)) v += a * W[r];
  return v;
}
function aiPick(f, i) {
  if (occupied(i)) return null;
  let best = null;
  for (const k of Object.keys(STRUCT)) if (canQueue(f, k, i)) { const v = aiBVal(f, k, i); if (v > 1 && (!best || v > best[1])) best = [k, v]; }
  return best && best[0];
}
function aiWorks(f) {
  const F = Fa(f);
  for (const i of owned(f)) { if (G.q[i].length) continue; const k = aiPick(f, i); if (k) act(f, 'bld', k, i); }
  // apressa com o ouro que sobra, guardando reserva para tropas e manutenção
  for (let n = 0; n < 6; n++) {
    const keep = 6 + upkeepOf(f).b + upkeepOf(f).t;
    let best = null;
    for (const i of owned(f)) G.q[i].forEach((x, m) => { const c = rushCost(f, i, m); if (canRush(f, i, m) && F.gold - c >= keep && (!best || c < best[2])) best = [i, m, c]; });
    if (!best) break;
    act(f, 'rush', best[0], best[1]);
  }
}
function aiResearch(f) {
  const F = Fa(f); if (F.res) return;
  // valor = peso das doutrinas antigas, ou 3 + 1,2 por obra liberada, + tropa liberada; menos se for naval sem costa
  const T = owned(f), cst = T.some(coastal);
  const val = t => ((TECH_W[t.k] || 3 + 1.2 * Object.values(STRUCT).filter(S => S.tech === t.k).length) + (Object.values(ARMY).some(a => a.tech === t.k) ? 2 : 0) - (!cst && ['nav', 'cos', 'oce'].includes(t.k) ? 2 : 0)) / techCost(t, f);
  const t = TECH.filter(t => techOk(f, t)).sort((a, b) => val(b) - val(a))[0];
  if (t) act(f, 'res', t.k);
}
function aiGovern(f) {
  const F = Fa(f);
  aiResearch(f); aiGov(f); aiChars(f); aiEra12(f); aiCiv(f);
  if (G.own[F.capI] === f && threat(f, F.capI) > G.tr[F.capI]) act(f, 'merc'); // A-47
  if (has(f, 'dou') && !F.passive && bestAttack(f, 1, true)) act(f, 'camp');
  for (let n = 0; n < 8 && F.pa > 0; n++) {
    const best = aiOptions(f).sort((a, b) => b[0] - a[0])[0];
    if (!best || best[0] < 1) break;
    const [, a, x, y] = best;
    if (act(f, a, x, y)) break;
    if (a === 'rec') {
      const keep = F.pa > 0 ? 3 : 0, border = owned(f).filter(i => canRecruitAt(f, i)).sort((p, q) => (threat(f, q) - G.tr[q]) - (threat(f, p) - G.tr[p]));
      while (F.gold - troopCost(f) >= keep && border.length && recruit(f, border[0]));
    }
    if (a === 'trade') {
      const next = F.res && TK[F.res];
      while (next && F.sci < techCost(next, f) && F.gold > 6 && tradeRes(f, 'gold', 'sci'));
    }
    if (a === 'obras') aiWorks(f);
  }
}
async function aiTurn(f) {
  const F = Fa(f), g = G, wait = async ms => { if (!G.fast && !G.auto) await sleep(ms); live(g); };
  hegCheck(); aiBreakTruces(f); aiDiplo(f); aiFleet(f); // v89
  aiCards(f, 'ref');
  const T = owned(f), border = T.filter(i => G.AZ[i].some(j => hostile(f, j)));
  if (!border.length) { G.tr[T[0]] += F.reinf; F.reinf = 0; }
  else {
    let stage = null, sv = -1;
    for (const i of border) for (const j of G.AZ[i]) if (hostile(f, j) && seaOk(f, i, j)) { const s = (tval(f, j) + hegB(f, j)) / (G.tr[j] + 2) + G.tr[i] * .05; if (s > sv) { sv = s; stage = i; } }
    if (stage == null) stage = border[0];
    const capHot = border.includes(F.capI) && threat(f, F.capI) > G.tr[F.capI]; // IA-21: capital ameaçada recebe a guarda primeiro
    const hot = capHot ? F.capI : border.slice().sort((a, b) => (threat(f, b) - G.tr[b]) - (threat(f, a) - G.tr[a]))[0];
    const k = F.passive ? 0 : Math.ceil(F.reinf * (capHot ? .4 : .65));
    G.tr[stage] += k; G.tr[hot] += F.reinf - k; F.reinf = 0;
  }
  render(); await wait(250);
  G.phase = 'atk';
  aiGovern(f); render();
  aiCards(f, 'atk');
  if (F.camp) {
    // aviação: castiga a maior pilha inimiga ao alcance, de preferência vizinha
    if (G.air) {
      while (F.planes > 0) {
        const ts = airTargets(f).filter(j => real(G.own[j]) || G.own[j] === 'reb'), es = ts.length ? [] : airTargets(f, 'est').filter(j => real(G.own[j]));
        if (!ts.length && !es.length) { if (!F.pat) airPatrol(f); break; }
        const k = ts.length ? 'bom' : 'est', j = (ts.length ? ts : es).sort((a, b) => (G.tr[b] + (G.A[b].some(i => G.own[i] === f) ? 4 : 0)) - (G.tr[a] + (G.A[a].some(i => G.own[i] === f) ? 4 : 0)))[0];
        const r = airStrike(f, j, k); if (G.own[j] === G.player && !G.fast && !G.auto) { showAir(f, j, r, true); await wait(600); }
      }
    }
    const edge = G.diff === 2 ? 1 : 2;
    for (let n = 0; n < 20 && !G.over; n++) {
      const b = bestAttack(f, n < 2 ? edge - 1 : edge); if (!b) break;
      const [i, j] = b, d = G.own[j];
      if (blitzCost(f) && F.stab - blitzCost(f) < 45 && !(real(d) && Fa(d).capI === j && Fa(d).alive)) break; // v43: a IA pesa o desgaste da blitz
      useSea(f, i, j);
      let r;
      do { r = roll(i, j); } while (!r.won && G.tr[i] > 1 && G.tr[i] >= G.tr[j]);
      if (d === G.player && !G.fast && !G.auto) { showDice(i, j, r, true); await wait(700); }
      if (r.won) {
        log(f, `${fname(f)} conquista ${tname(j)}${real(d) ? ' de ' + fname(d) : ''}${G.bld[j].length ? ' e suas construções' : ''}.`);
        conquer(i, j, Math.min(r.ad, G.tr[i] - 1));
        render(); await wait(220);
      }
    }
    hideBattle();
  }
  aiMove(f);
}
// remanejamento da IA: cada tropa sobrando anda um passo em direção à fronteira mais ameaçada
function aiMove(f) {
  G.phase = 'mov';
  const T = owned(f), dist = Array(G.N).fill(99), q = [];
  T.forEach(i => { if (G.A[i].some(j => hostile(f, j))) { dist[i] = 0; q.push(i); } });
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of G.A[i]) if (G.own[j] === f && !isSea(i, j) && dist[j] > dist[i] + 1) { dist[j] = dist[i] + 1; q.push(j); } }
  const plan = [], free = i => Math.min(G.tr[i] - 1, G.tr[i] - (G.arr[i] || 0));
  for (const i of T) {
    if (free(i) < 1) continue;
    if (dist[i] > 0 && dist[i] < 99) { const j = G.A[i].filter(k => G.own[k] === f && dist[k] < dist[i] && !isSea(i, k)).sort((a, b) => threat(f, b) - threat(f, a))[0]; if (j != null) plan.push([i, j, free(i)]); }
    else if (dist[i] === 0 && threat(f, i) === 0) { const j = G.A[i].filter(k => G.own[k] === f && threat(f, k) > G.tr[k] && !isSea(i, k))[0]; if (j != null) plan.push([i, j, free(i)]); }
  }
  plan.forEach(([i, j, n]) => { G.tr[i] -= n; G.tr[j] += n; });
}
function aiAcceptTruce(f) {
  const pa = power(G.player), pb = power(f);
  let p = pb < pa * .9 ? .8 : pb < pa * 1.3 ? .45 : .15;
  if (owned(G.player).some(i => (Fa(f).obj.hold || []).includes(tname(i)))) p /= 2;
  return rnd() < p;
}
function aiBreakTruces(f) {
  for (const k of [...G.truce]) {
    const [a, b] = k.split('|'); if (a !== f && b !== f) continue;
    const o = a === f ? b : a; if (!Fa(o) || !Fa(o).alive) continue;
    const vsHeg = o === G.heg && !allied(f, o) && G.round - (G.truceT[k] || G.round) >= 5 && rnd() < .15; // IA-20: trégua antiga com a potência dominante não segura a coalizão
    if (owned(f).some(i => G.A[i].some(j => G.own[j] === o)) && (vsHeg || (power(f) > 1.8 * power(o) && rnd() < .12))) {
      G.truce.delete(k); Fa(f).stab = Math.max(0, Fa(f).stab - 15); betray(f, o);
      log(f, `${fname(f)} rompe a trégua com ${fname(o)}!`); if (o === G.player && !G.auto) toast(`${fname(f)} rompeu a trégua com você!`);
    }
  }
}

// ---------- parte 9: diplomacia (DP-01 a DP-08, DP-20 a DP-25, DP-30 a DP-32, IA-06, IA-07, UI-08) ----------
const PACT = {
  pas: { n: 'Passagem livre', fx: 'tropas atravessam as estradas do outro no remanejamento e ficam supridas ao lado dele', min: 10 },
  com: { n: 'Acordo comercial', fx: '+1 ouro por rota entre os dois', min: 0 },
  pes: { n: 'Pacto de pesquisa', fx: 'cada um paga 3 ouro e ganha +2 saber por turno durante 10 turnos (exige biblioteca nos dois)', min: 10 },
  def: { n: 'Defesa mútua', fx: 'quem atacar um dos dois entra em guerra com o outro', min: 40 },
  cas: { n: 'Casamento', fx: 'une as duas casas: uma reconhece a outra para o Trono, +1 estabilidade por turno e sucessão garantida; romper custa relação com todas as casas (só entre casas nobres, até 2 por casa)', min: 5 }, // v99
  ali: { n: 'Aliança', fx: 'defesa mútua, ataques proibidos e vitória por dominação compartilhada (exige 10 turnos de trégua)', min: 60 },
};
const pact = (a, b, k) => k === 'ali' ? G.ally.has(tk(a, b)) : G.pacts.some(p => p.k === k && tk(p.a, p.b) === tk(a, b) && (!p.u || p.u >= G.round));
const pactsOf = (a, b) => Object.keys(PACT).filter(k => pact(a, b, k));
// DP-20 e IA-07: memória de motivos, que perdem força em 30 rodadas
function remember(a, b, t, v) { if (!real(a) || !real(b) || a === b) return; const m = G.mem[tk(a, b)] || (G.mem[tk(a, b)] = []); m.unshift([t, v, G.round]); m.splice(8); }
function relOf(a, b) {
  const why = [];
  for (const [t, v, r] of G.mem[tk(a, b)] || []) { const w = Math.round(v * Math.max(0, 1 - (G.round - r) / 30)); if (w) why.push([t, w]); }
  const nr = G.routes.filter(r => rLive(r) && tk(r.f, r.o) === tk(a, b)).length; if (nr) why.push(['comércio entre nós', 5 * nr]);
  if (facFaith(a) && facFaith(a) === facFaith(b)) why.push(['mesma fé', 10]);
  if (pol(b, 'pro')) why.push(['protecionismo deles', -5]);
  if (pol(b, 'cul')) why.push(['culto ao líder deles', -5]); // G-114
  const ba = BLOC[gov(a)], bb = BLOC[gov(b)]; if (ba && bb) why.push(ba === bb ? ['mesmo ' + BLOCN[ba], 10] : ['ideologias rivais', -10]); // G-118
  if (threatOf(b)) why.push(['perto de vencer', -20]); // aviso de ameaça
  const agd = agendaRel(a, b); if (agd) why.push(agd); // IA-09, IA-23
  if (G.truce.has(tk(a, b))) why.push(['trégua em vigor', 10]);
  if (allied(a, b)) why.push(['aliados', 20]);
  if (owned(a).some(i => G.A[i].some(j => G.own[j] === b))) why.push(['fronteira disputada', -5]);
  const ag = Math.min(30, 5 * (Fa(a).agr || 0)); if (ag) why.push(['quebra acordos', -ag]); // DP-21
  if (G.dem && G.dem.f === b && G.dem.to === a) why.push(['exigência pendente', -10]);
  return { v: Math.max(-100, Math.min(100, why.reduce((s, [, v]) => s + v, 0))), why };
}
// DP-21: agravo para quem rompe trégua ou acordo; DP-22: motivo de guerra (exigência recusada) evita o agravo
function betray(f, o) {
  if (pact(f, o, 'cas')) { Fa(f).stab = Math.max(0, Fa(f).stab - 10); G.order.forEach(x => { if (x !== f) remember(x, f, 'rompeu um casamento', -15); }); log(f, `${fname(f)} rompe o casamento com ${fname(o)}. Todas as casas lembram.`); } // v99
  G.pacts = G.pacts.filter(p => tk(p.a, p.b) !== tk(f, o)); G.ally.delete(tk(f, o));
  if (G.cb.has(f + '>' + o)) { G.cb.delete(f + '>' + o); log(f, `${fname(f)} tem motivo de guerra contra ${fname(o)}.`); return; }
  Fa(f).agr = (Fa(f).agr || 0) + 1; remember(o, f, 'rompeu a trégua conosco', -40);
  G.order.forEach(x => { if (x !== f && x !== o) remember(x, f, 'traiu um tratado', -10); });
  callDefense(f, o);
}
// DP-07: os parceiros de defesa de quem foi atacado entram na guerra
function callDefense(a, d) {
  for (const x of G.order) if (x !== a && x !== d && Fa(x).alive && (pact(x, d, 'def') || pact(x, d, 'ali')) && G.truce.has(tk(x, a))) {
    G.truce.delete(tk(x, a)); G.pacts = G.pacts.filter(p => tk(p.a, p.b) !== tk(x, a)); remember(x, a, 'atacou nosso parceiro', -20);
    log(x, `${fname(x)} entra na guerra contra ${fname(a)} para defender ${fname(d)}.`);
  }
}
const bib = f => owned(f).some(i => nb(i, 'aca') || nb(i, 'uni'));
// IA-06: a IA aceita por cálculo e diz o motivo
function accept(o, f, k, rep) {
  if (!real(o) || !Fa(o).alive) return [false, 'facção fora do jogo'];
  if (allied(o, f) && k !== 'gift') return [false, 'já são aliados'];
  if (k === 'gift') return [true, ''];
  const R = relOf(o, f), worst = R.why.filter(w => w[1] < 0).sort((x, y) => x[1] - y[1])[0], bad = worst ? `não confiamos em vocês: ${worst[0]}` : '';
  if (k === 'truce') {
    if (G.truce.has(tk(o, f))) return [false, 'já há trégua'];
    const pa = power(f), pb = power(o); let p = pb < pa * .9 ? .8 : pb < pa * 1.3 ? .45 : .15; p += R.v / 200 + (rep ? .25 : 0) + (G.heg && o !== G.heg && f !== G.heg ? .25 : 0);
    if (owned(f).some(i => (Fa(o).obj.hold || []).includes(tname(i)))) p /= 2;
    return p >= .5 ? [true, ''] : [false, bad || 'vocês têm o que queremos'];
  }
  if (!G.truce.has(tk(o, f)) && !allied(o, f)) return [false, 'estamos em guerra: proponham trégua antes'];
  if (pact(o, f, k)) return [false, 'acordo já existe'];
  if (k === 'pes' && (!bib(o) || !bib(f) || Fa(o).gold < 3 || Fa(f).gold < 3)) return [false, 'os dois precisam de biblioteca e 3 ouro'];
  if (k === 'cas' && (!G.sc.wed || weds(o) >= 2 || weds(f) >= 2)) return [false, G.sc.wed ? 'não há mais filhos para casar' : 'só entre casas nobres']; // v99
  if (k === 'ali' && G.round - (G.truceT[tk(o, f)] || G.round) < 10) return [false, 'pouco tempo de trégua (10 turnos)'];
  if (k === 'ali' && G.order.filter(x => x !== o && Fa(x).alive && Fa(x).entered && !allied(o, x) && x !== f).length < 1) return [false, 'não há inimigo comum'];
  return R.v >= PACT[k].min ? [true, ''] : [false, (bad || 'relação fria') + ` (relação ${R.v}, precisa de ${PACT[k].min})`];
}
function sign(f, o, k) {
  if (k === 'ali') { G.ally.add(tk(f, o)); G.truce.add(tk(f, o)); }
  else { if (k === 'pes') { Fa(f).gold -= 3; Fa(o).gold -= 3; } G.pacts.push({ k, a: f, b: o, u: k === 'pes' ? G.round + 10 : 0 }); }
  remember(f, o, `assinamos ${PACT[k].n.toLowerCase()}`, 10); remember(o, f, `assinamos ${PACT[k].n.toLowerCase()}`, 10);
  log(f, `${fname(f)} e ${fname(o)} assinam: ${PACT[k].n}.`);
}
// ação de proposta: grátis, 1 por facção a cada 3 rodadas quando recusada
function propose(f, o, k, rep) {
  const F = Fa(f);
  if (k === 'gift') { if (F.gold < 5) return 'Ouro insuficiente.'; F.gold -= 5; Fa(o).gold += 5; remember(o, f, 'nos deu presentes', 15); log(f, `${fname(f)} envia 5 ouro de presente a ${fname(o)}.`); return ''; }
  if (rep && F.gold < 5) return 'Ouro insuficiente para a reparação.';
  const [ok, why] = accept(o, f, k, rep);
  if (!ok) { G.cool[f + '>' + o] = G.round + 3; return `${fname(o)} recusa: ${why}.`; }
  if (k === 'truce') { G.truce.add(tk(f, o)); if (rep) { F.gold -= 5; Fa(o).gold += 5; } remember(o, f, 'fizemos as pazes', 10); log(f, `${fname(f)} e ${fname(o)} assinam trégua${rep ? ' com reparação de 5 ouro' : ''}.`); }
  else sign(f, o, k);
  return '';
}
// DP-30 a DP-32: cidades-estado no lugar de parte dos neutros
const CS = {
  mer: ['mercantil', '+2 ouro por turno'], sci: ['científica', '+2 saber por turno'], mil: ['militar', '+1 tropa nos reforços'],
  rel: ['religiosa', '+2 estabilidade por turno'], cul: ['cultural', '+1 prestígio por turno'], por: ['portuária', '+1 rota comercial'],
};
const MIS = { gold: 'presente de 3 ouro a mais', troop: 'ter 3 tropas num território vizinho', route: 'ter uma rota comercial ativa' };
const csOf = i => G.own[i] === 'neu' && G.cs[i];
const suz = i => { const c = csOf(i); if (!c) return null; const e = Object.entries(c.inf).sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= 3 && Fa(e[0]).alive ? e[0] : null; };
const csBonus = (f, t) => Object.keys(G.cs).filter(i => G.cs[i].t === t && suz(+i) === f).length;
const misOk = (f, i) => { const m = G.cs[i].mis; return m === 'gold' ? Fa(f).gold >= 5 : m === 'troop' ? G.A[i].some(j => G.own[j] === f && G.tr[j] >= 3) : myRoutes(f).some(rLive); };
function envoy(f, i) {
  const F = Fa(f), c = csOf(i); if (!c) return 'Escolha uma cidade-estado.';
  if (F.gold < 2) return 'Ouro insuficiente.';
  if (!spend(f, 'env' + i)) return 'Já mandou um enviado a esta cidade-estado neste turno.';
  const m = misOk(f, i); F.gold -= 2 + (m && c.mis === 'gold' ? 3 : 0);
  c.inf[f] = (c.inf[f] || 0) + (m ? 3 : 1);
  log(f, `${fname(f)} envia um enviado a ${tname(i)}${m ? ' e cumpre a missão' : ''}.`);
  if (m) c.mis = Object.keys(MIS)[Math.floor(rnd() * 3)];
  return '';
}
// DP-23: exigência de tributo. A IA forte exige 5 ouro de quem está em trégua com ela
function aiDiplo(f) {
  const F = Fa(f);
  for (const o of G.order) {
    if (o === f || !Fa(o).alive || !Fa(o).entered) continue;
    const pact2 = G.heg && f !== G.heg && o !== G.heg; // IA-20: diante de uma potência dominante, os outros se procuram
    if ((G.cool[f + '>' + o] || 0) > G.round || rnd() > (pact2 ? .6 : .25)) continue;
    const opts = (G.truce.has(tk(f, o)) ? [...(G.sc.wed ? ['cas'] : []), 'com', 'pas', 'pes', 'def', 'ali'] : ['truce']).filter(k => accept(f, o, k)[0] && accept(o, f, k)[0]);
    const human = o === G.player && !G.auto;
    if (opts.length && !human) { propose(f, o, opts[0]); continue; }
    if (opts.length) { G.offers.push({ f, k: opts[0] }); G.cool[f + '>' + o] = G.round + 4; continue; }
    if (!human && !G.truce.has(tk(f, o)) && accept(o, f, 'truce')[0] === false && power(f) < power(o) * .5 && F.gold >= 6) { propose(f, o, 'truce', 1); continue; } // DP-25
    if (G.truce.has(tk(f, o)) && power(f) > 2 * power(o) && Fa(o).gold >= 5 && rnd() < .2 && !(G.dem && G.dem.to === o)) {
      G.cool[f + '>' + o] = G.round + 6;
      if (human) { G.dem = { f, to: o, g: 5, r: G.round }; log(f, `${fname(f)} exige 5 ouro de tributo de você.`); }
      else if (power(o) * 1.5 < power(f)) { Fa(o).gold -= 5; F.gold += 5; remember(o, f, 'nos cobrou tributo', -15); log(f, `${fname(o)} paga tributo a ${fname(f)}.`); }
      else { G.cb.add(f + '>' + o); remember(f, o, 'recusou nosso tributo', -20); log(f, `${fname(o)} recusa o tributo de ${fname(f)}.`); }
    }
  }
  if (F.gold >= 6 && F.pa > 0) { const i = Object.keys(G.cs).map(Number).filter(i => csOf(i)).sort((a, b) => (G.cs[b].inf[f] || 0) - (G.cs[a].inf[f] || 0))[0]; if (i != null && rnd() < .4) envoy(f, i); }
}
// efeitos por turno: pactos de pesquisa, cidades-estado, idade das tréguas, fim de pactos
function diploTurn(f) {
  const F = Fa(f);
  for (const k of G.truce) if (G.truceT[k] == null) G.truceT[k] = G.round;
  for (const k of Object.keys(G.truceT)) if (!G.truce.has(k)) delete G.truceT[k];
  G.pacts = G.pacts.filter(p => (!p.u || p.u >= G.round) && G.truce.has(tk(p.a, p.b)));
  F.sci += 2 * G.pacts.filter(p => p.k === 'pes' && (p.a === f || p.b === f)).length;
  F.gold += 2 * csBonus(f, 'mer'); F.sci += 2 * csBonus(f, 'sci'); F.stab = Math.min(100, F.stab + 2 * csBonus(f, 'rel')); F.pre += csBonus(f, 'cul');
  if (G.dem && G.dem.to === f && G.dem.r < G.round) { G.cb.add(G.dem.f + '>' + f); remember(G.dem.f, f, 'recusou nosso tributo', -20); log(f, `Você ignorou a exigência de ${fname(G.dem.f)}: agora ela tem motivo de guerra.`); G.dem = null; }
}
function diploModal() {
  const me = G.player, my = G.turnF === me;
  const rows = G.order.filter(o => o !== me && Fa(o).entered && Fa(o).alive).map(o => {
    const R = relOf(o, me), st = allied(me, o) ? 'aliança' : G.truce.has(tk(me, o)) ? 'trégua' : 'guerra', ps = pactsOf(me, o).filter(k => k !== 'ali').map(k => PACT[k].n);
    const cool = (G.cool[me + '>' + o] || 0) > G.round;
    const notes = [];
    const btn = (k, rep) => { const [ok, why] = accept(o, me, k, rep), lb = k === 'truce' ? (rep ? 'Trégua + 5 ouro' : 'Propor trégua') : k === 'gift' ? 'Presente 5💰' : PACT[k].n; notes.push(`<li class="${ok ? 'ok' : ''}"><b>${lb}</b>${PACT[k] ? ': ' + esc(PACT[k].fx) : k === 'gift' ? ': melhora a relação' : ': encerra a guerra entre vocês'}. ${ok ? '✓ Deve aceitar.' : '✗ Deve recusar: ' + esc(why)}</li>`); return `<button class="mini ${ok ? 'pri' : ''}" data-a="dprop" data-f="${o}" data-k="${k}" data-r="${rep ? 1 : 0}" title="${esc(ok ? 'Deve aceitar.' : 'Deve recusar: ' + why)}" ${my && !cool ? '' : 'disabled'}>${lb}${ok ? ' ✓' : ''}</button>`; };
    const opts = st === 'guerra' ? [btn('truce'), btn('truce', 1)] : st === 'trégua' ? Object.keys(PACT).filter(k => !pact(me, o, k) && (k !== 'cas' || G.sc.wed)).map(k => btn(k)) : [];
    return `<div class="tech"><div><b><i class="dot" style="background:${Fa(o).c}"></i>${esc(fname(o))}</b> <span class="hint">${st} · relação ${R.v}${ps.length ? ' · ' + esc(ps.join(', ')) : ''}</span>
      <p class="hint">${R.why.map(([t, v]) => `${esc(t)} (${v > 0 ? '+' : ''}${v})`).join(' · ') || 'sem histórico'}</p><p>${opts.join(' ')} ${btn('gift')}${G.sc.oath && G.sc.shadow && o === G.sc.shadow.f && !Fa(me).oath ? ` <button class="mini" data-a="oath" ${my && !oathWhy(me) ? '' : 'disabled'} title="${esc(oathWhy(me) || 'Aliança com a Hoste; as outras coroas rompem com você.')}">Jurar à Sombra</button>` : ''}${cool ? ' <span class="hint">recusou há pouco: aguarde</span>' : ''}</p><details class="rdet"><summary>O que cada proposta faz e se ${esc(fname(o))} aceita</summary><ul class="bl dn">${notes.join('')}</ul></details></div></div>`;
  }).join('');
  const off = G.offers.map((x, n) => `<p>${esc(fname(x.f))} propõe <b>${x.k === 'truce' ? 'trégua' : PACT[x.k].n}</b>. <button class="mini pri" data-a="doff" data-n="${n}" ${my ? '' : 'disabled'}>Aceitar</button></p>`).join('');
  const dem = G.dem && G.dem.to === me ? `<p>${esc(fname(G.dem.f))} exige <b>${G.dem.g} ouro</b> de tributo. Recusar dá a ela motivo de guerra. <button class="mini" data-a="ddem" ${my && Fa(me).gold >= G.dem.g ? '' : 'disabled'}>Pagar</button></p>` : '';
  const cs = Object.keys(G.cs).map(Number).filter(csOf).map(i => { const c = G.cs[i], s = suz(i); return `<li>${esc(tname(i))}: ${CS[c.t][0]} (${CS[c.t][1]}) · suserano ${s ? esc(fname(s)) : 'nenhum'} · sua influência ${c.inf[me] || 0} · missão: ${MIS[c.mis]}</li>`; }).join('');
  const C = G.cong, cg = C.on ? `<h3>Congresso Mundial</h3><p class="hint">Seus votos: ${votes(me)} (1, mais cidades-estado que você protege e a Sede das Nações). ${C.res.length ? 'Votação na rodada ' + C.due + ':' : 'Próxima sessão na rodada ' + C.next + '.'}</p>${C.res.map(r => `<p>${esc(CRES[r.k][1](r.x))} <button class="mini ${C.pv[r.k] === true ? 'pri' : ''}" data-a="vote" data-k="${r.k}" data-v="1">Sim</button> <button class="mini ${C.pv[r.k] === false ? 'pri' : ''}" data-a="vote" data-k="${r.k}" data-v="0">Não</button></p>`).join('')}` : '';
  modal(`<h2>Diplomacia</h2><p class="hint">Propostas não gastam ação. ✓ no botão = a facção deve aceitar; abra o detalhe de cada uma para ver o que a proposta faz e o motivo de uma recusa. Romper trégua dá agravo com todos, salvo com motivo de guerra.</p>${dem}${off}<div class="techs">${rows || '<p>Nenhuma facção em jogo.</p>'}</div>${cg}${cs ? `<h3>Cidades-estado</h3><p class="hint">Selecione uma no mapa e use “Enviado” (1 ação, 2 ouro; cumprindo a missão vale 3 de influência). Quem tem mais influência (mín. 3) é o suserano e recebe o bônus; só ele pode anexá-la por influência.</p><ul>${cs}</ul>` : ''}`, [['Fechar']]);
}

// ---------- mapa ----------
let svg, vb, P = [], B = [];
// v67 (MC-05): rios desenhados. Nos mapas com relevo real o traçado vem de maps/rios.js (v71, ver o fim desta função).
// Sem relevo, o dado do mapa só diz se o território tem rio e o traçado é calculado aqui, uma vez por mapa:
// nasce na divisa com o vizinho mais alto (montanha, depois colina), passa ao lado da cidade e deságua no litoral
// ou segue para o vizinho que também tem rio. Fica sob o sombreado do relevo, para parecer parte do terreno.
function drawRivers() {
  const m = G.m, g = svg.querySelector('#rivers'); if (!g) return;
  const key = G.sc.map + ':' + G.riv.map(r => r ? 1 : 0).join('');
  if (m.rvK !== key) {
    const pts = i => { const p = P[i], L = p.getTotalLength(), a = []; for (let k = 0; k < 48; k++) { const q = p.getPointAtLength(L * k / 48); a.push([q.x, q.y]); } return a; };
    const near = (a, x, y) => a.reduce((b, q) => Math.hypot(q[0] - x, q[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? q : b);
    const hgt = j => ({ m: 3, h: 2, f: 1, s: 1 })[G.ter[j]] || 0, land = (i, j) => !isSea(i, j) && G.own[j] !== 'off';
    m.rv = []; m.rvK = key;
    for (let i = 0; i < G.N; i++) {
      if (!G.riv[i] || G.own[i] === 'off') continue;
      const t = m.terr[i], o = pts(i), N = G.A[i].filter(j => land(i, j)), r = k => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
      // nascente: vizinho mais alto; sem vizinho por terra, o ponto do contorno mais longe do mar
      const up = N.slice().sort((a, b) => hgt(b) - hgt(a) || a - b)[0];
      const far = () => o.reduce((b, q) => { const d = Math.min(...m.terr.map((u, j) => j === i ? 1e9 : Math.hypot(u.x - q[0], u.y - q[1]))); return d > b[2] ? [q[0], q[1], d] : b; }, [t.x, t.y, -1]);
      const S = up != null ? near(o, m.terr[up].x, m.terr[up].y) : near(o, 2 * t.x - far()[0], 2 * t.y - far()[1]);
      // foz: no litoral, o ponto do contorno mais longe dos outros territórios; no interior, a divisa com um vizinho de rio mais baixo, ou o mais baixo
      let E;
      if (coastal(i)) E = far();
      else { const dn = N.filter(j => j !== up).sort((a, b) => (G.riv[b] ? 1 : 0) - (G.riv[a] ? 1 : 0) || hgt(a) - hgt(b) || a - b)[0]; E = dn != null ? near(o, m.terr[dn].x, m.terr[dn].y) : [2 * t.x - S[0], 2 * t.y - S[1]]; }
      // passa ao lado do centro (a cidade fica na margem) e serpenteia
      const dx = E[0] - S[0], dy = E[1] - S[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, off = Math.min(L * .16, 9) * (r(1) < .5 ? -1 : 1);
      const C = [t.x + nx * off, t.y + ny * off], f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
      // meandros: pontos ao longo de nascente, cidade e foz, deslocados para os lados em zigue-zague irregular e depois suavizados
      const n = Math.max(6, Math.min(16, Math.round(L / 5))), amp = Math.min(3.2, L * .06), q = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, A = u < .5 ? S : C, B = u < .5 ? C : E, v = u < .5 ? u * 2 : u * 2 - 2 + 1, e = k && k < n ? ((k % 2 ? 1 : -1) * (.45 + r(k + 9) * .55)) * amp : 0;
        q.push([A[0] + (B[0] - A[0]) * v + nx * e + (r(k + 40) - .5) * amp * .5, A[1] + (B[1] - A[1]) * v + ny * e + (r(k + 70) - .5) * amp * .5]);
      }
      let d = 'M' + f(q[0]);
      for (let k = 1; k < n; k++) d += 'Q' + f(q[k]) + ' ' + f([(q[k][0] + q[k + 1][0]) / 2, (q[k][1] + q[k + 1][1]) / 2]);
      m.rv.push([i, d + 'L' + f(q[n])]);
    }
  }
  // v71: com relevo real, o traçado vem da elevação (maps/rios.js): rio principal, afluentes e largura que cresce rumo à foz.
  // Primeiro todas as margens, depois toda a água, para os trechos e os rios vizinhos se emendarem sem costura.
  const V = typeof RELIEF !== 'undefined' && RELIEF[G.sc.map] && RELIEF[G.sc.map].v || {}, px = w => .9 + (w - .4) * 1.5, tip = i => G.riv[i] ? `<title>Rio em ${esc(m.terr[i].n)}: permite irrigação, moinho, roda d'água, cais fluvial e represa</title>` : '';
  // v72: os rios reais aparecem em todos os territórios do mapa, não só nos que a regra marca com rio
  const real = Object.keys(V).map(Number).filter(i => G.own[i] !== 'off').map(i => [i]), fake = m.rv.filter(([i]) => !V[i]);
  g.innerHTML = real.map(([i]) => V[i].map(([d, w]) => `<path class="rvk" d="${d}" stroke-width="${(px(w) + 1.3).toFixed(2)}"/>`).join('')).join('')
    + real.map(([i]) => V[i].map(([d, w]) => `<path class="rv" data-i="${i}" d="${d}" stroke-width="${px(w).toFixed(2)}">${tip(i)}</path>`).join('')).join('')
    + fake.map(([i, d]) => `<clipPath id="rvc${i}"><path d="${P[i].getAttribute('d')}"/></clipPath><g clip-path="url(#rvc${i})"><path class="rvk" d="${d}" stroke-width="3.2"/><path class="rv" data-i="${i}" d="${d}" stroke-width="1.9">${tip(i)}</path></g>`).join('');
}
// v106 (MC-05): relevo do mundo gerado, feito no navegador com a mesma receita dos mapas inventados (maps/relevo.js,
// modo fant): altitude pelo terreno de cada território, ruído fractal com hash da semente, costa baixa, sombreado.
// Resolução menor que a dos mapas prontos (S = 1, eles usam 1.6) para sair em uma fração de segundo; estradas seguem o cálculo do jogo.
function civRelief() {
  const m = G.m, key = m.credit + '|' + m.terr.length + '|' + m.terr[0].d;
  if (RELIEF.civ && RELIEF.civ.k === key) return;
  const S = 1, q = S / 1.6, PW = Math.round(m.w * S), PH = Math.round(m.h * S), seed = (G.sc.civ && G.sc.civ.seed) | 0, ter = G.ter, ex = 6, pm = 1500 / q;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const lc = cv(PW, PH), lx = lc.getContext('2d'); lx.scale(S, S); lx.fillStyle = '#fff';
  [m.bg, ...m.terr.map(t => t.d)].filter(Boolean).forEach(d => lx.fill(new Path2D(d)));
  const land = lx.getImageData(0, 0, PW, PH).data;
  const ic = cv(PW, PH), ix = ic.getContext('2d'); ix.scale(S, S);
  m.terr.forEach((t, i) => { ix.fillStyle = `rgb(${(i + 1) & 255},${(i + 1) >> 8},0)`; ix.fill(new Path2D(t.d)); });
  const idd = ix.getImageData(0, 0, PW, PH).data, ID = new Int16Array(PW * PH).fill(-1);
  for (let k = 0; k < ID.length; k++) { const a = idd[k * 4 + 3]; if (a === 255) ID[k] = idd[k * 4] + idd[k * 4 + 1] * 256 - 1; else if (a) ID[k] = -2; }
  const hs = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 144665) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hs(xi, yi), b = hs(xi + 1, yi), c = hs(xi, yi + 1), d = hs(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); a *= .5; f *= 2.03; } return s / (1 - .5 ** o); };
  const rdg = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(2 * vn(x * f + 17, y * f + 31) - 1)) ** 2; a *= .5; f *= 2.03; } return s / (1 - .5 ** o); };
  const blur = (A, r) => { r = Math.max(1, Math.round(r * q)); const B = new Float32Array(A.length); for (let p = 0; p < 3; p++) { for (let y = 0; y < PH; y++) { let s = 0; for (let x = -r; x <= r; x++) s += A[y * PW + Math.min(PW - 1, Math.max(0, x))]; for (let x = 0; x < PW; x++) { B[y * PW + x] = s / (2 * r + 1); s += A[y * PW + Math.min(PW - 1, x + r + 1)] - A[y * PW + Math.max(0, x - r)]; } } for (let x = 0; x < PW; x++) { let s = 0; for (let y = -r; y <= r; y++) s += B[Math.min(PH - 1, Math.max(0, y)) * PW + x]; for (let y = 0; y < PH; y++) { A[y * PW + x] = s / (2 * r + 1); s += B[Math.min(PH - 1, y + r + 1) * PW + x] - B[Math.max(0, y - r) * PW + x]; } } } return A; };
  const BASE = { p: 70, c: 150, f: 240, s: 110, h: 620, m: 950, d: 260, e: 320, t: 280, w: 10 };
  const lnd = k => land[k * 4 + 3] >= 128, tAt = k => { const i = ID[k]; return i >= 0 ? ter[i] : null; };
  const tl = new Array(PW * PH).fill(null); for (let y = 0; y < PH; y++) { let last = null; for (let x = 0; x < PW; x++) { const k = y * PW + x, t = tAt(k); if (t) last = t; tl[k] = t || (lnd(k) ? last : null); } let nx = null; for (let x = PW - 1; x >= 0; x--) { const k = y * PW + x; if (tAt(k)) nx = tAt(k); if (!tl[k] && lnd(k)) tl[k] = nx || 'c'; } }
  const T = new Float32Array(PW * PH), W = {}; for (const c of 'mhdtwfs') W[c] = new Float32Array(PW * PH);
  // coordenadas em "pixels de 1.6": as escalas do ruído ficam iguais às dos mapas prontos
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x; if (!lnd(k)) continue; const X = x / q, Y = y / q, sx = Math.min(PW - 1, Math.max(0, Math.round(x + 90 * q * (fbm(X / 150, Y / 150, 4) - .5)))), sy = Math.min(PH - 1, Math.max(0, Math.round(y + 90 * q * (fbm(X / 150 + 13, Y / 150 + 7, 4) - .5)))), t = tl[sy * PW + sx] || tl[k]; if (!t) continue; T[k] = BASE[t] || 150; if (W[t]) W[t][k] = 1; }
  blur(T, 22); for (const c in W) blur(W[c], c === 'm' ? 20 : 18);
  const dS = new Float32Array(PW * PH); for (let k = 0; k < dS.length; k++) dS[k] = lnd(k) ? 1e4 : 0;
  for (let y = 1; y < PH; y++) for (let x = 1; x < PW - 1; x++) { const k = y * PW + x; dS[k] = Math.min(dS[k], dS[k - 1] + 1, dS[k - PW] + 1, dS[k - PW - 1] + 1.414, dS[k - PW + 1] + 1.414); }
  for (let y = PH - 2; y >= 0; y--) for (let x = PW - 2; x >= 1; x--) { const k = y * PW + x; dS[k] = Math.min(dS[k], dS[k + 1] + 1, dS[k + PW] + 1, dS[k + PW + 1] + 1.414, dS[k + PW - 1] + 1.414); }
  const H = new Float32Array(PW * PH);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const k = y * PW + x; if (!lnd(k)) continue;
    const X = x / q, Y = y / q, wx = X + 34 * (fbm(X / 110, Y / 110, 3) - .5), wy = Y + 34 * (fbm(X / 110 + 9, Y / 110 + 4, 3) - .5);
    let h = T[k] * (.55 + .9 * fbm(wx / 70, wy / 70, 5)) + W.m[k] ** 1.3 * 2600 * Math.max(0, .55 * rdg(wx / 110, wy / 110, 6) + .45 * fbm(wx / 60, wy / 60, 6) - .2) + W.h[k] * 420 * (fbm(wx / 26, wy / 26, 4) - .45) + 160 * (fbm(wx / 38, wy / 38, 5) - .5) + 50 * (fbm(wx / 12, wy / 12, 3) - .5);
    h *= Math.min(1, (dS[k] / q + 1) / 20) ** .7;
    H[k] = Math.max(0, h);
  }
  const az = 315 * Math.PI / 180, alt = 45 * Math.PI / 180, Lx = Math.cos(alt) * Math.sin(az), Ly = -Math.cos(alt) * Math.cos(az), Lz = Math.sin(alt);
  const sc = cv(PW, PH), cc = cv(PW, PH), sx2 = sc.getContext('2d'), cx2 = cc.getContext('2d'), sh = sx2.createImageData(PW, PH), co = cx2.createImageData(PW, PH);
  const ramp = [[0, [118, 150, 92]], [150, [148, 170, 104]], [400, [190, 184, 120]], [800, [176, 148, 98]], [1400, [150, 118, 86]], [2000, [142, 128, 116]], [2700, [196, 190, 184]], [3300, [246, 244, 240]]];
  const tint = h => { for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) { const [h0, a] = ramp[i - 1], [h1, c] = ramp[i], t = (h - h0) / (h1 - h0); return a.map((v, j) => v + (c[j] - v) * t); } return ramp[ramp.length - 1][1]; };
  const TC = { d: [[218, 196, 146], .9], t: [[178, 184, 176], .55], w: [[92, 118, 88], .6], f: [[72, 112, 62], .5], s: [[52, 108, 58], .55] };
  const fmix = (c, k, h) => { for (const t in TC) { const w = W[t][k] * TC[t][1] * (t === 'd' ? Math.max(0, 1 - h / 1600) : 1); if (w > .01) c = c.map((v, j) => v + (TC[t][0][j] - v) * w); } return c; };
  for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
    const k = y * PW + x; if (land[k * 4 + 3] < 128) continue;
    const dzdx = (H[k + 1] - H[k - 1]) / (2 * pm) * ex, dzdy = (H[k + PW] - H[k - PW]) / (2 * pm) * ex;
    const nl = Math.hypot(dzdx, dzdy, 1), s = Math.max(0, (-dzdx * Lx - dzdy * Ly + Lz) / nl), v = s / Lz;
    const g = Math.round(255 * Math.min(1, .22 + .78 * Math.min(1.1, v) / 1.1 + .06));
    sh.data.set([g, g, g, 255], k * 4);
    const c = fmix(tint(H[k]), k, H[k]), f = Math.max(.42, Math.min(1.18, .25 + .75 * v));
    co.data.set([Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f), 255], k * 4);
  }
  sx2.putImageData(sh, 0, 0); cx2.putImageData(co, 0, 0);
  RELIEF.civ = { k: key, s: sc.toDataURL('image/webp', .82), c: cc.toDataURL('image/webp', .82) };
}
function buildMap() {
  const m = G.m; svg = $('#map');
  if (G.sc.map === 'civ') civRelief();
  vb = { x: 0, y: 0, w: m.w, h: m.h };
  // UI (celular): começa aproximado na capital do jogador, que o mapa inteiro fica miúdo em 360 px
  const cap = innerWidth <= 820 && G.player && G.F[G.player] && m.terr[G.F[G.player].capI];
  if (cap) { vb.w = m.w * .5; vb.h = m.h * .5; vb.x = Math.max(0, Math.min(m.w - vb.w, cap.x - vb.w / 2)); vb.y = Math.max(0, Math.min(m.h - vb.h, cap.y - vb.h / 2)); }
  // v69 (UI-38): chão da cidade se desfaz no terreno em vez de ficar num disco com sombra
  const cg = '<radialGradient id="cg_soil"><stop offset="0" stop-color="#5d5138" stop-opacity=".5"/><stop offset=".55" stop-color="#5d5138" stop-opacity=".32"/><stop offset="1" stop-color="#5d5138" stop-opacity="0"/></radialGradient>' + Object.entries(CITY).map(([k, c]) => `<radialGradient id="cg_${k}"><stop offset="0" stop-color="${c.g}" stop-opacity=".8"/><stop offset=".5" stop-color="${c.g}" stop-opacity=".55"/><stop offset="1" stop-color="${c.g}" stop-opacity="0"/></radialGradient>`).join('');
  let h = `<defs>${cg}<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${REB.c}"/><rect width="2" height="6" fill="#00000055"/></pattern><pattern id="fora" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="7" height="7" fill="#2a313b"/><rect width="1.4" height="7" fill="#ffffff12"/></pattern>${terrDefs()}${svDefs()}</defs><rect x="${-m.w}" y="${-m.h}" width="${m.w * 3}" height="${m.h * 3}" class="sea"/>`;
  if (m.bg) h += `<path d="${m.bg}" class="bgl"><title>Terra fora do jogo</title></path>`;
  const RL = typeof RELIEF !== 'undefined' && RELIEF[G.sc.map]; // relevo real (maps/relevo.js)
  if (RL) h += `<image id="relc" href="${RL.c}" x="0" y="0" width="${m.w}" height="${m.h}" preserveAspectRatio="none"/>`;
  h += '<g>' + m.terr.map((t, i) => `<path d="${t.d}" data-i="${i}" class="t"><title>${esc(t.n)}</title></path>`).join('') + '</g><g id="rivers"></g>' + (RL ? `<image id="relS" href="${RL.s}" x="0" y="0" width="${m.w}" height="${m.h}" preserveAspectRatio="none"/>` : '') + '<g id="rib"></g><g id="brd"></g>';
  const sl = seaEnds(m);
  h += '<g class="sealinks">' + m.sea.map(([a, b, w], k) => { const A = m.terr[a], C = m.terr[b], tt = `<title>Travessia por mar: ${esc(A.n)} e ${esc(C.n)}</title>`; if (!w) { const [x1, y1, x2, y2] = sl[k]; return `<g data-k="${k}">${tt}<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><circle cx="${x1}" cy="${y1}" r="2.2"/><circle cx="${x2}" cy="${y2}" r="2.2"/></g>`; } const [L, R] = A.x < C.x ? [A, C] : [C, A]; return `<g data-k="${k}">${tt}<line x1="${L.x}" y1="${L.y}" x2="0" y2="${L.y}"/><line x1="${R.x}" y1="${R.y}" x2="${m.w}" y2="${R.y}"/></g>`; }).join('') + '</g>';
  h += '<g id="seaz" hidden>' + (m.zones || []).map((z, k) => `<text x="${z.x}" y="${z.y}" data-zk="${k}"><title>${esc(z.n)}: costa de ${z.t.length} território(s)</title>${esc(z.n)}</text>`).join('') + '</g><g id="fleets"></g>';
  h += '<g id="roads"></g><g id="hl"></g><g id="badges">' + m.terr.map((t, i) => `<g class="b" data-i="${i}"><g class="sv"></g><circle class="cap" r="14" hidden/><circle class="bc" r="10"/><text class="bn" y="4">0</text><text class="ic" x="13" y="-8"></text><g class="pl"><text class="nm" y="23">${esc(t.n)}</text><text class="lvn" y="32.5"></text></g></g>`).join('') + '</g>';
  svg.innerHTML = h; brdKey = ''; ribOn = false;
  P = [...svg.querySelectorAll('path.t')]; B = [...svg.querySelectorAll('g.b')]; NM = null;
  seaVia();
  drawRivers();
  setVB();
}
// v53: distância de cada território ao vizinho mais próximo; dá a escala das cidades e o zoom máximo do mapa
const inR = () => G.m.inr || (G.m.inr = G.m.terr.map((t, i) => { const p = P[i], L = p.getTotalLength(); let m = 1e9; for (let k = 0; k < 64; k++) { const q = p.getPointAtLength(L * k / 64); m = Math.min(m, Math.hypot(q.x - t.x, q.y - t.y)); } return m; }));
const nnD = () => G.m.nn || (G.m.nn = G.m.terr.map((t, i) => Math.min(...G.m.terr.map((o, j) => j === i ? 1e9 : Math.hypot(o.x - t.x, o.y - t.y)))));
const zMax = () => Math.max(10, Math.min(16, G.m.w / (Math.min(...nnD()) * 7)));
function upp() { const r = svg.getBoundingClientRect(); return r.width ? Math.max(vb.w / r.width, vb.h / r.height) : 1; }
function setVB() {
  svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const r = svg.getBoundingClientRect(), u = upp(), k = u * Math.max(.62, Math.min(1, r.width / 900));
  // v53: cada cidade cabe no próprio território: a escala segue a distância até o vizinho mais próximo
  const nn = nnD(), ir = inR(); // v29; v76: em ilha ou faixa estreita a cidade encolhe para não passar da costa: as construções crescem com o zoom
  B.forEach((g, i) => { const t = G.m.terr[i]; g.setAttribute('transform', `translate(${t.x},${t.y}) scale(${k})`); const z = Math.min(5.5, nn[i] / u / 100, Math.max(ir[i] / u / 14, nn[i] / u / 210)); g.firstChild.toggleAttribute('hidden', z < .8); g.firstChild.setAttribute('transform', `scale(${z.toFixed(2)})`); cstPlace(g, t, k * +z.toFixed(2)); }); // cidade que ficaria miúda não é desenhada: de longe o mapa mostra só cores, tropas e nomes
  svg.classList.toggle('names', (1 / u) * Math.sqrt(G.m.w * G.m.h / G.N) > 85);
  if (svg.classList.contains('names')) declutter(k);
}
let NM = null, brdKey = '', ribOn = false;
const TMARK = {
  p: '<path d="M2 9h4M8 4h3" stroke="#0002" stroke-width=".8"/>',
  c: '<path d="M2 8l1-2 1 2M8 3l1-2 1 2" fill="none" stroke="#0003" stroke-width=".7"/>',
  f: '<circle cx="3" cy="3" r="1.7" fill="#0004"/><circle cx="9" cy="9" r="1.7" fill="#0004"/><circle cx="9" cy="3" r="1" fill="#0003"/>',
  s: '<circle cx="2.5" cy="2.5" r="1.6" fill="#0005"/><circle cx="8.5" cy="4" r="1.6" fill="#0005"/><circle cx="5" cy="9" r="1.6" fill="#0005"/><circle cx="11" cy="10" r="1.2" fill="#0004"/>',
  h: '<path d="M1 8q3-4 6 0M6 3q3-3 6 0" fill="none" stroke="#0005" stroke-width=".9"/>',
  m: '<path d="M1 10l3-6 3 6zM6.5 6l2.8-5 2.7 5z" fill="#fff4" stroke="#0006" stroke-width=".5"/>',
  d: '<circle cx="2" cy="3" r=".7" fill="#0004"/><circle cx="8" cy="7" r=".7" fill="#0004"/><circle cx="4" cy="10" r=".7" fill="#0004"/><path d="M6 2q2-1.5 4 0" fill="none" stroke="#0003" stroke-width=".6"/>',
  e: '<path d="M1 4h3M7 9h3M3 11h2" stroke="#0004" stroke-width=".8"/>',
  t: '<path d="M3 2v3M1.5 3.5h3M9 7v3M7.5 8.5h3" stroke="#fff6" stroke-width=".7"/>',
  w: '<path d="M0 4q1.5-1.5 3 0t3 0 3 0 3 0M0 10q1.5-1.5 3 0t3 0 3 0 3 0" fill="none" stroke="#0005" stroke-width=".7"/>',
};
// v29: construções desenhadas em volta do centro do território. Cada construção cai numa classe visual
// (fazenda, mina, porto…); mesma classe repetida vira um ícone só com o número.
// v53 (UI-27): paisagem em volume. Tudo é desenhado em projeção oblíqua (frente, topo e lado com luz vinda da esquerda),
// como maquete sobre o terreno. bx = bloco; hs = casa de telhado em duas águas; pg = pedaço de chão inclinado.
const bx = (x, y, w, h, d, f, t, s) => `<path d="M${x} ${y}v${-h}h${w}v${h}z" fill="${f}"/><path d="M${x} ${y - h}l${d} ${-d * .6}h${w}l${-d} ${d * .6}z" fill="${t}"/><path d="M${x + w} ${y - h}l${d} ${-d * .6}v${h}l${-d} ${d * .6}z" fill="${s}"/>`;
const hs = (x, y, w, h, d, r, wl, wd, rf, rd) => `<path d="M${x} ${y}v${-h}h${w}v${h}z" fill="${wl}"/><path d="M${x + w} ${y}v${-h}l${d / 2} ${-r}l${d / 2} ${r - d * .6}v${h}z" fill="${wd}"/><path d="M${x - .35} ${y - h}h${w + .7}l${d / 2 - .35} ${-r}h${-w}z" fill="${rf}"/><path d="M${x + d / 2 - .1} ${y - h - r}h${w}" stroke="${rd}" stroke-width=".45" fill="none"/>`;
const pg = (x, y, w, d, f) => `<path d="M${x} ${y}l${d} ${-d * .6}h${w}l${-d} ${d * .6}z" fill="${f}"/>`;
const SHD = '<ellipse cx=".4" cy="2.6" rx="9.5" ry="4.6" fill="url(#cg_soil)" stroke="none"/>';
const tree = (x, y, c1, c2) => `<path d="M${x} ${y}v-1.2" stroke="#5a3d22" stroke-width=".5"/><path d="M${x - 1.5} ${y - 1}l1.5 -2.6l1.5 2.6z" fill="${c1}"/><path d="M${x - 1.1} ${y - 2.4}l1.1 -2.2l1.1 2.2z" fill="${c2}"/>`;
const rt = (x, y, c1, c2) => `<ellipse cx="${x + .4}" cy="${y + .3}" rx="1" ry=".5" fill="#000" fill-opacity=".2" stroke="none"/><circle cx="${x}" cy="${y - .6}" r="1" fill="${c1}" stroke="none"/><circle cx="${x - .28}" cy="${y - .9}" r=".6" fill="${c2}" stroke="none"/>`;
const SV = {
  farm: SHD + '<g stroke="#5f5a26" stroke-opacity=".35" stroke-width=".12">' + pg(-8, 4.6, 4.6, 2.6, '#c9b64c') + pg(-3.2, 4.6, 3.6, 2.6, '#86ad4e') + pg(.6, 4.6, 4.2, 2.6, '#b7c35a') + pg(-5.2, 2.9, 3.8, 2.4, '#9cc05a') + pg(-1.2, 2.9, 3.2, 2.4, '#d6c463') + pg(2.2, 2.9, 3.8, 2.4, '#7fa648') + pg(-2.4, 1.4, 4.4, 2.2, '#c2b550') + pg(2.2, 1.4, 3, 2.2, '#94b855') + '</g><path d="M-7 4l2.6 -1.56M-6 4l2.6 -1.56M-5 4l2.6 -1.56M1.6 4l2.6 -1.56M2.8 4l2.6 -1.56M-.4 2.3l2.4 -1.44M.6 2.3l2.4 -1.44" stroke="#6f6a22" stroke-width=".22" stroke-opacity=".6" fill="none"/>' + hs(4.4, -.7, 1.9, 1, 1.1, .9, '#e6d8b6', '#b9a680', '#a8563a', '#7a3a26') + rt(6.6, -.2, '#3d7d42', '#57a05a'),
  past: SHD + '<path d="M-7.4 2.9q.3 -2.5 3.5 -3q2.3 -1.8 5.7 -1q3.9 -.5 5.1 1.8q1 2.3 -1.9 3.5q-3.1 1.4 -6.6 .9q-4.6 .4 -5.8 -2.2z" fill="#86b257" stroke="#4f6f2c" stroke-opacity=".35" stroke-width=".12"/>' + '<path d="M-5 1.6q2.4 -1.6 5.2 -1.2q2.2 .4 2.6 1.6q-1.6 1.5 -4.4 1.4q-2.6 .1 -3.4 -1.8z" fill="#9cc566" stroke="none"/><path d="M1.6 3.6q2.2 -.2 3.6 -1.3" stroke="#a9cf73" stroke-width=".5" stroke-opacity=".7" fill="none"/>' + '<path d="M-6.9 4q3 1.5 6.9 1.2q3.5 .1 6 -1.5" fill="none" stroke="#6b4a2a" stroke-width=".28"/><path d="M-6.9 4v-.9M-4.6 4.9v-.9M-2.2 5.2v-.9M.2 5.2v-.9M2.6 4.9v-.9M4.8 4.2v-.9" stroke="#6b4a2a" stroke-width=".36" fill="none"/>' + '<ellipse cx="-3.4" cy="1.9" rx=".95" ry=".58" fill="#f2ead8"/><circle cx="-2.45" cy="1.52" r=".36" fill="#f2ead8"/><path d="M-3.9 2.4v.5M-2.9 2.4v.5" stroke="#3a2a1c" stroke-width=".2" fill="none"/><ellipse cx="-0.6" cy="2.9" rx=".95" ry=".58" fill="#8a5a3a"/><circle cx="-1.5499999999999998" cy="2.52" r=".36" fill="#8a5a3a"/><path d="M-1.1 3.4v.5M-0.09999999999999998 3.4v.5" stroke="#3a2a1c" stroke-width=".2" fill="none"/><ellipse cx="1.6" cy="1.5" rx=".95" ry=".58" fill="#f2ead8"/><circle cx="2.55" cy="1.12" r=".36" fill="#f2ead8"/><path d="M1.1 2v.5M2.1 2v.5" stroke="#3a2a1c" stroke-width=".2" fill="none"/><ellipse cx="3.4" cy="2.9" rx=".95" ry=".58" fill="#5a4334"/><circle cx="2.45" cy="2.52" r=".36" fill="#5a4334"/><path d="M2.9 3.4v.5M3.9 3.4v.5" stroke="#3a2a1c" stroke-width=".2" fill="none"/><ellipse cx="-1.2" cy="0.7" rx=".95" ry=".58" fill="#c9a077"/><circle cx="-0.25" cy="0.31999999999999995" r=".36" fill="#c9a077"/><path d="M-1.7 1.2v.5M-0.7 1.2v.5" stroke="#3a2a1c" stroke-width=".2" fill="none"/>' + '<path d="M-5.6 3.1h1.5v.4h-1.5z" fill="#7a5a36"/>' + hs(4.6, -.4, 1.9, 1, 1.1, .9, '#d8c8a4', '#a8966e', '#8a5a3a', '#5e3a22') + rt(-6.2, .4, '#3d7d42', '#57a05a'),
  fish: SHD + pg(-6, 4.2, 9, 4.4, '#3f86b0') + '<path d="M-4 2.8q1 -.6 2 0t2 0M0 4q1 -.6 2 0t2 0" stroke="#9fd0ee" stroke-width=".3" fill="none"/>' + bx(-5.6, 3.4, 3.4, .5, 2.6, '#8a5f33', '#b88a55', '#6b4726') + '<path d="M0 2.4h5l-1 1.5h-3z" fill="#7a4a26"/><path d="M2.4 2.4v-5" stroke="#4a3018" stroke-width=".4"/><path d="M2.6 -2.4l2.8 4.2h-2.8z" fill="#f4efe2"/>',
  wood: SHD + [[-5.2, 1.2], [-2.6, -.2], [.4, -1], [3.2, -.4], [5.6, .8], [-4, 3.2], [-1.2, 2], [1.8, 1.4], [4.4, 2.8], [-2.2, 4.4], [.8, 3.8], [3, 4.8]].map(([x, y], k) => rt(x, y, k % 3 ? '#2c6e3f' : '#25613a', k % 2 ? '#3f9156' : '#4a9d5e')).join('') + '<circle cx="6.2" cy="4.2" r=".55" fill="#b98a55"/><circle cx="7.2" cy="4.2" r=".55" fill="#a87a48"/><circle cx="6.7" cy="3.5" r=".55" fill="#c49a66"/>',
  mine: SHD + '<ellipse cx="0" cy="1.6" rx="6.2" ry="3.2" fill="#a39a8c" stroke-opacity=".4"/><ellipse cx=".3" cy="1.9" rx="4.7" ry="2.35" fill="#8a8175" stroke-opacity=".4"/><ellipse cx=".6" cy="2.2" rx="3.2" ry="1.5" fill="#6f675d" stroke-opacity=".4"/><ellipse cx=".9" cy="2.5" rx="1.7" ry=".75" fill="#4f4841" stroke="none"/><path d="M-5.6 .8q2.6 -2 5.6 -2.2M-3.9 1.4q2 -1.4 4.2 -1.5" stroke="#d9d2c4" stroke-width=".3" stroke-opacity=".7" fill="none"/><path d="M6 2.4q-2.4 .4 -4.4 .2" stroke="#cdb78a" stroke-width=".6" fill="none"/>' + hs(-6.6, -.6, 2, 1, 1.1, .9, '#d8ccb4', '#a89c84', '#7a6a58', '#54483c') + bx(5, 4.6, 1.5, .8, .7, '#6b5a48', '#c9a23a', '#4d4034'),
  ind: SHD + bx(-5.6, 4.2, 6, 3, 2.4, '#b9a28c', '#d6c4ae', '#8c7864') + '<path d="M-5.6 1.2l1.5 -1.4v1.4l1.5 -1.4v1.4l1.5 -1.4v1.4l1.5 -1.4v1.4" fill="#8f7d6a"/><rect x="-4.6" y="2.2" width="1.2" height="2" fill="#3a2c20"/><rect x="-2.4" y="2" width="1.6" height="1" fill="#f2d98a"/>' + bx(1.6, 3.2, 1.5, 6.4, 1, '#9a5a44', '#bd7860', '#6f3d2d') + '<circle cx="3.2" cy="-4.6" r="1.1" fill="#e6e2da" opacity=".85" stroke="none"/><circle cx="4.5" cy="-5.6" r=".8" fill="#e6e2da" opacity=".6" stroke="none"/>',
  mkt: SHD + pg(-6, 4.2, 9, 4.2, '#c2ad84') + '<path d="M-5 3.4l2 -3.4l2 3.4z" fill="#d9483a"/><path d="M-1 3.4l-2 -3.4l1.6 -1l2 3.4z" fill="#a8342a"/><path d="M-4 3.4l1 -3.4M-2 3.4l-1 -3.4" stroke="#f4efe2" stroke-width=".45"/>' + '<path d="M.6 4l2 -3.4l2 3.4z" fill="#e0b83c"/><path d="M4.6 4l-2 -3.4l1.6 -1l2 3.4z" fill="#b08a22"/><path d="M1.6 4l1 -3.4M3.6 4l-1 -3.4" stroke="#fff6d8" stroke-width=".45"/>' + bx(-1.6, 4.4, 1.3, .9, .8, '#a8743e', '#c9955a', '#7a5228'),
  port: SHD + pg(-6.4, 4.4, 10, 4.6, '#3f86b0') + bx(-6, 3.6, 5, .5, 2.8, '#8a5f33', '#b88a55', '#6b4726') + hs(-5.4, 1.2, 2.8, 1.5, 1.4, 1.1, '#e6d8b6', '#b9a680', '#7a5a8a', '#52386a') + '<path d="M.4 2.6h5.6l-1.1 1.7h-3.4z" fill="#6b3f22"/><path d="M3 2.6v-6.2" stroke="#3a2412" stroke-width=".45"/><path d="M3.2 -3.2l3 4.8h-3z" fill="#f4efe2"/><path d="M2.8 -2.6l-2.2 4.2h2.2z" fill="#e2dccb"/><path d="M3 -3.6h1.6l-.5 .5l.5 .5H3" fill="#d9483a"/>',
  tmpl: SHD + bx(-5.4, 4.2, 8.4, .9, 2.6, '#cfc6b6', '#eee7da', '#a59c8c') + '<path d="M-4.6 3.3v-4M-2.8 3.3v-4M-1 3.3v-4M.8 3.3v-4M2.6 3.3v-4" stroke="#f6f1e6" stroke-width=".9"/>' + '<path d="M-5.4 -.7L-1 -3.8L3.4 -.7Z" fill="#e6dccb"/><path d="M3.4 -.7L-1 -3.8l2.4 -1.5l4.6 3.1z" fill="#b5533a"/><path d="M3.4 -.7l2.6 -1.6v4l-2.6 1.6z" fill="#b9af9e"/><circle cx="-1" cy="-1.9" r=".7" fill="#f0c94a"/>',
  civ: SHD + bx(-6, -.6, 10.4, 1.1, 1.4, '#cbbfa6', '#e6dcc6', '#a3977e') + bx(-6, 4.2, 1.2, 4.8, 1.2, '#c4b89f', '#ddd2ba', '#978b73') + bx(-2.6, 4.2, 1.2, 4.8, 1.2, '#c4b89f', '#ddd2ba', '#978b73') + bx(.8, 4.2, 1.2, 4.8, 1.2, '#c4b89f', '#ddd2ba', '#978b73') + bx(4.2, 4.2, 1.2, 4.8, 1.2, '#c4b89f', '#ddd2ba', '#978b73') + '<path d="M-4.8 -.6a1.1 1.3 0 0 1 2.2 0M-1.4 -.6a1.1 1.3 0 0 1 2.2 0M2 -.6a1.1 1.3 0 0 1 2.2 0" fill="#2a2f3a" stroke="none"/><path d="M-6 -1.9l1.4 -.84h10.4" stroke="#6fb5d8" stroke-width=".5" fill="none"/>',
  sci: SHD + bx(-4.8, 4.2, 7, 3.2, 2.4, '#cfd8de', '#e8eef2', '#9aa7b0') + '<path d="M-3.6 1a3.4 3.4 0 0 1 6.8 0z" fill="#5fb3bd"/><path d="M-.2 -2.4a3.4 3.4 0 0 1 3.4 3.4h-3.4z" fill="#3f8f9a"/><path d="M.2 -1.6l3.4 -3.2" stroke="#22323a" stroke-width=".9"/><rect x="-2.2" y="2.4" width="1.4" height="1.8" fill="#3a4650"/>',
  mil: SHD + pg(-6, 4.2, 9.4, 4.6, '#8f7a52') + '<path d="M-6 4.2v-1.6l4.6 -2.76h9.4v1.6" fill="none" stroke="#5f4424" stroke-width=".7"/>' + '<path d="M-3.6 3.6l1.6 -2.8l1.6 2.8z" fill="#c8584a"/><path d="M-.4 3.6l-1.6 -2.8l1.3 -.8l1.6 2.8z" fill="#96382e"/><path d="M1.2 2.6l1.6 -2.8l1.6 2.8z" fill="#c8584a"/><path d="M4.4 2.6l-1.6 -2.8l1.3 -.8l1.6 2.8z" fill="#96382e"/>' + '<path d="M.6 1v-6" stroke="#3a2a18" stroke-width=".4"/><path d="M.6 -5h3l-.8 .9l.8 .9h-3z" fill="#f0d060"/>',
  fort: SHD + bx(-5.6, 4.2, 7.4, 3, 2.6, '#aaa49c', '#cfc9c1', '#7f7971') + bx(-3, 1.6, 3.6, 4.4, 2, '#b8b2aa', '#d8d2ca', '#8a847c') + '<path d="M-3 -2.8v-.9h.9v.9h.9v-.9h.9v.9h.9v-.9" fill="none" stroke="#b8b2aa" stroke-width=".7"/><path d="M-5.6 1.2v-.8h1v.8M1 1.2v-.8h.8" stroke="#aaa49c" stroke-width=".7" fill="none"/><path d="M-2 4.2V2.6a1 1 0 0 1 2 0v1.6z" fill="#221c18"/><path d="M-.2 -3.4v-2.6" stroke="#3a2a18" stroke-width=".4"/><path d="M-.2 -6h2.4l-.7 .7l.7 .7h-2.4z" fill="#d9483a"/>',
  cult: SHD + '<ellipse cx="0" cy="1.2" rx="6" ry="3.2" fill="#b89a6c"/><path d="M-6 1.2a6 3.2 0 0 1 12 0v-2.6a6 3.2 0 0 0 -12 0z" fill="#d6bd92"/><ellipse cx="0" cy="-1.4" rx="6" ry="3.2" fill="#e6d2a8"/><ellipse cx="0" cy="-1" rx="4.2" ry="2.1" fill="#c2a678"/><ellipse cx="0" cy="-.6" rx="2.4" ry="1.1" fill="#ecdcb4"/><path d="M-4.6 2.6v1.4M-2 3.4v1.2M1 3.5v1.2M4 2.8v1.4" stroke="#7a6240" stroke-width=".6"/>',
  air: SHD + pg(-6.4, 4.4, 9.6, 5, '#6f757c') + '<path d="M-4.2 3.5l3.2 -1.9M-.2 3.5l3.2 -1.9" stroke="#f4efe2" stroke-width=".4" stroke-dasharray=".9 .7" fill="none"/>' + bx(1.6, 1, 3.6, 1.8, 1.6, '#b7bcc2', '#dfe3e8', '#878d94') + '<path d="M-3 -1.2l5.4 -1.4l.4 .6l-2.2 1l.6 2l-.8 .3l-1.5 -1.7l-2 .7z" fill="#f2f4f7"/>',
  won: SHD + bx(-5.6, 4.2, 8.4, 1.8, 3, '#d9ae42', '#f6da78', '#a8842a') + bx(-4, 2.6, 5.8, 1.8, 2.4, '#e0b84a', '#f8e08a', '#b08a2a') + bx(-2.4, 1, 3.2, 1.8, 1.8, '#e6c052', '#fbe79a', '#b8922e') + bx(-.9, -.6, 1, 3.6, .8, '#f0cf6a', '#fff2b8', '#c09a34') + '<path d="M-.1 -6.2l.5 1.2l1.3 .1l-1 .8l.3 1.3l-1.1 -.7l-1.1 .7l.3 -1.3l-1 -.8l1.3 -.1z" fill="#fff6c8" stroke="#b08a2a" stroke-width=".25"/>',
};
const SVN = { farm: 'Agricultura', past: 'Pecuária', fish: 'Pesca', wood: 'Floresta', mine: 'Mineração', ind: 'Indústria e ofícios', mkt: 'Comércio', port: 'Porto', tmpl: 'Fé e cultura', civ: 'Obras públicas', sci: 'Saber', mil: 'Exército', fort: 'Defesa', cult: 'Espetáculos', air: 'Aviação', won: 'Maravilha' };
const SVK = { farm: 'agr faz cel irr moi arz pla jar', past: 'pec etc har chq', fish: 'pes psq slg', wood: 'flo ser cvo', mine: 'min pdr mna gar fun', ind: 'ofi frr egh rfn txt rdg efv ola', mkt: 'mer car ban bol arm', port: 'por stl cia frl acn cfl pct bnv', tmpl: 'tem mos cat mon', civ: 'aqu san hos tri frm pco acq rsa rep ete pnt tun', sci: 'aca acd obs uni epb', mil: 'qua ars pov acm sil dps fmu hml mem aaa ccm hng', fort: 'for pal cas fab bkr btc tvg rdr cmn', cult: 'anf tea etd', air: 'aer apt' };
const SVZ = { agr: 'farm', pec: 'past', pes: 'fish', flo: 'wood', min: 'mine', com: 'mkt', por: 'port', rel: 'tmpl', mil: 'mil', sci: 'sci' };
const SVY = { food: 'farm', prod: 'ind', gold: 'mkt', sci: 'sci', pre: 'tmpl', stab: 'civ' };
const svOf = k => { const S = STRUCT[k]; if (!S || S.road) return null; if (S.wonder) return 'won'; for (const c in SVK) if (SVK[c].split(' ').includes(k)) return c; return S.def ? 'fort' : S.air ? 'air' : S.rf || S.atk ? 'mil' : S.nav ? 'port' : SVZ[S.z] || SVY[Object.keys(S.y || {})[0]] || 'ind'; };
// v53 (UI-27): símbolos das melhorias e cidades geradas. A cidade é um conjunto de prédios em volume sobre um chão batido,
// com estilo por era e cenário; cresce de aldeia a metrópole, ganha muralha com porte ou fortificação e um marco no centro.
const svDefs = () => Object.entries(SV).map(([k, d]) => `<symbol id="sv-${k}" viewBox="-7 -7 14 14" overflow="visible"><g stroke="#2b2219" stroke-width=".15" stroke-linejoin="round" stroke-linecap="round">${d}</g></symbol>`).join('');
const CITY = {
  anc: { w: '#dcc79e', d: '#b39a6e', t: '#ead9b4', g: '#bfa878', flat: 1, mix: ['#b5533a', '#7c3524'] },
  med: { w: '#e8dcc2', d: '#b5a585', t: '#b5533a', r: '#7c3524', g: '#b9a67e' },
  jp: { w: '#f1eadb', d: '#c6bca6', t: '#41606b', r: '#27404a', g: '#b5a888' },
  gun: { w: '#e4d9c6', d: '#b3a791', t: '#66727f', r: '#434d58', g: '#b0a58c' },
  ind: { w: '#cdbba2', d: '#96866f', t: '#8a8177', g: '#a39c90', flat: 1, tall: .7 },
  mod: { w: '#a9bfd1', d: '#70869a', t: '#d5e3ee', g: '#8f9499', flat: 1, tall: 1.4 },
};
const cityStyle = () => ({ ant: 'anc', pre: 'anc', med: 'med', fan: 'med', jap: 'jp', pol: 'gun', gf: 'mod' })[G.sc.tech] || 'ind';
const cityMemo = new Map();
// v75 (UI-40): a cidade assenta no terreno. Em vez de um prato oval com prédios soltos, há uma mancha urbana irregular
// que se desfaz no relevo, ruas que saem dela e seguem pelos caminhos, quarteirões de casas pequenas com sombra,
// muralha poligonal acompanhando a mancha, hortas e arvoredo na borda conforme o terreno.
const CQ = .5, cityR = (L, n) => [5.5, 8, 11, 14][L - 1] + n * .7;
const CTREE = { f: [14, '#2c6e3f', '#3f9156'], s: [16, '#1f5f38', '#2f8048'], p: [7, '#3d7d42', '#57a05a'], c: [7, '#3d7d42', '#57a05a'], h: [6, '#44763f', '#5f9655'], e: [3, '#6f8444', '#8aa058'], m: [3, '#3a6a45', '#4f8a5a'], t: [2, '#4a6a58', '#63877a'], d: [0], w: [0] };
const CPLOT = { p: ['#b9b14e', '#86a850', '#cdbb5c'], c: ['#b9b14e', '#86a850', '#cdbb5c'], h: ['#9aa652', '#b5a955', '#7e9c4e'], e: ['#b8a95e', '#a59a52', '#c4b468'], f: ['#86a850', '#9db257', '#7a9c4c'], s: ['#7fa64e', '#93ad52', '#6f9648'] };
function cityHtml(i, lv, wall, cap, urb = [], ter = 'p') {
  const st = cityStyle(), key = [G.sc.id, i, lv, wall, cap, st, ter, urb.map(u => u.join(':'))].join(); if (cityMemo.has(key)) return cityMemo.get(key);
  const C = CITY[st], rx = cityR(lv, urb.length), ry = rx * CQ, f1 = v => v.toFixed(1); let s = i * 7919 + 13;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, B = [], NO = ' stroke="none"';
  // mancha urbana: dez pontos de raio variado, ligados em curva
  const P = Array.from({ length: 10 }, (_, k) => { const a = k * .6283, f = .88 + r() * .26; return [Math.cos(a) * rx * f, Math.sin(a) * ry * f]; });
  const blob = z => { const q = P.map(p => [p[0] * z, p[1] * z]), m = (a, b) => f1((a[0] + b[0]) / 2) + ' ' + f1((a[1] + b[1]) / 2); return 'M' + m(q[9], q[0]) + q.map((p, k) => `Q${f1(p[0])} ${f1(p[1])} ${m(p, q[(k + 1) % 10])}`).join('') + 'Z'; };
  const road = C.tall ? '#6b6f74' : '#dcc898';
  let g = `<path d="${blob(1.7)}" fill="url(#cg_soil)"${NO}/><path d="${blob(1.04)}" fill="${C.g}" fill-opacity=".5"${NO}/>`;
  // ruas: duas vias principais que atravessam a mancha e continuam para fora, mais um anel nas cidades grandes
  const j = () => f1((r() - .5) * ry * .5);
  g += `<g fill="none" stroke="${road}" stroke-linecap="round"><path d="M${f1(-rx * 1.45)} ${j()}Q${f1(-rx * .4)} ${j()} 0 0T${f1(rx * 1.45)} ${j()}" stroke-width=".8"/><path d="M${j()} ${f1(-ry * 1.4)}Q${j()} ${f1(-ry * .5)} 0 0T0 ${f1(ry * 1.5)}" stroke-width=".8"/>${lv >= 3 ? `<path d="${blob(.58)}" stroke-width=".5"/>` : ''}</g>`;
  // hortas e arvoredo em volta, conforme o terreno do território
  const pl = CPLOT[ter], tr = CTREE[ter] || CTREE.p;
  if (pl) for (let k = 0; k < 2 + lv; k++) { const a = r() * 6.283, x = Math.cos(a) * rx * 1.28, y = Math.sin(a) * ry * 1.3; if (Math.abs(x) > 1.6 && Math.abs(y) > .9) g += `<path d="M${f1(x - 1.6)} ${f1(y + .5)}l1.3 -1h2.4l-1.3 1z" fill="${pl[k % 3]}" fill-opacity=".75"${NO}/>`; }
  const tree2 = (x, y) => `<ellipse cx="${f1(x + .35)}" cy="${f1(y + .25)}" rx=".8" ry=".4" fill="#000" fill-opacity=".2"${NO}/><circle cx="${f1(x)}" cy="${f1(y - .5)}" r=".8" fill="${tr[1]}"${NO}/><circle cx="${f1(x - .22)}" cy="${f1(y - .75)}" r=".48" fill="${tr[2]}"${NO}/>`;
  for (let k = 0; k < (tr[0] || 0) * (wall ? .6 : 1); k++) { const a = r() * 6.283, q = 1.12 + r() * .42, x = Math.cos(a) * rx * q, y = Math.sin(a) * ry * q; if (Math.abs(x) > 1.2 && Math.abs(y) > .7) B.push([y < 0 ? -99 : y, tree2(x, y)]); }
  // marco no centro e obras urbanas em seus quarteirões
  if (lv >= 2) {
    const m = st === 'anc' ? bx(-3, 0, 5, 1.2, 2, '#d3bc8c', '#efdfb8', '#a88e60') + bx(-2.1, -1.2, 3.4, 1.2, 1.6, '#d9c394', '#f2e3c0', '#ae9466') + bx(-1.2, -2.4, 1.8, 1.3, 1.1, '#e0cb9c', '#f6e9c8', '#b49a6c') + '<path d="M-2.6 0v-1M-1.4 0v-1M-.2 0v-1M1 0v-1" stroke="#fff6dc" stroke-width=".35"/>'
      : st === 'jp' ? bx(-2.8, 0, 4.6, 1.6, 1.8, '#d9d2c2', '#efe9dc', '#aaa291') + `<path d="M-3.6 -1.5h6.2l1.6 -1h-6.2z" fill="${C.t}"/>` + bx(-2, -1.9, 3.2, 1.5, 1.4, '#f1eadb', '#fbf6ea', '#c6bca6') + `<path d="M-2.8 -3.3h4.8l1.4 -.9h-4.8z" fill="${C.t}"/>` + bx(-1.2, -3.6, 1.8, 1.3, 1, '#f1eadb', '#fbf6ea', '#c6bca6') + `<path d="M-1.9 -4.8l1.6 -1.6l1.7 1.6l1 -.6l-1.6 -1.7z" fill="${C.r}"/><path d="M-1.9 -4.8h3.3l1 -.6" fill="none" stroke="${C.r}" stroke-width=".5"/>`
      : C.tall ? bx(-1.6, 0, 2.6, 3 + lv * C.tall, 1.4, C.w, C.t, C.d) + `<path d="M-1.1 ${-2.4 - lv * C.tall}v${1.8 + lv * C.tall}M-.2 ${-2.4 - lv * C.tall}v${1.8 + lv * C.tall}" stroke="#eaf3fa" stroke-width=".25" opacity=".8"/><path d="M-.3 ${-3.4 - lv * C.tall}v-1.6" stroke="#d9483a" stroke-width=".3"/>`
      : bx(-2, 0, 3.4, 3.6, 1.8, '#b8b2aa', '#d8d2ca', '#8a847c') + '<path d="M-2 -3.6v-.8h.8v.8h.9v-.8h.9v.8h.8v-.8" fill="none" stroke="#b8b2aa" stroke-width=".6"/>' + `<path d="M-1.2 -4l1.4 -3.2l1.4 3.2z" fill="${st === 'med' ? '#b5533a' : '#66727f'}"/><path d="M1.6 -4l-1.4 -3.2l1 -.6l1.4 3.2z" fill="${st === 'med' ? '#7c3524' : '#434d58'}"/><rect x="-.9" y="-1.4" width="1" height="1.4" fill="#2a2420" stroke="none"/>`;
    B.push([-.9, `<path d="M-2.6 -1h5.4l1.6 .9h-5.4z" fill="#000" fill-opacity=".22"${NO}/><g transform="translate(.4,-1) scale(1.15)">${m}</g>`]);
  }
  const U = urb.map(([v, n], k) => { const a = -2.5 + k * 6.283 / urb.length, x = Math.cos(a) * rx * .6, y = Math.sin(a) * ry * .6 + .4; B.push([y, `<g transform="translate(${f1(x)},${f1(y - 2)}) scale(.5)"><title>${SVN[v] + (n > 1 ? ' ×' + n : '')}</title>${SV[v].replace(SHD, '')}</g>`]); return [x, y]; });
  // quarteirões: casas em fileiras, deixando livres as ruas, a praça do marco e os lotes das obras
  const dx = lv >= 4 ? 2.7 : 2.4, dy = 1.5;
  for (let b = -Math.ceil(ry / dy); b <= ry / dy; b++) for (let a = -Math.ceil(rx / dx); a <= rx / dx; a++) {
    const x = a * dx + (b & 1 ? dx / 2 : 0) + (r() - .5) * .6, y = b * dy + (r() - .5) * .4;
    if (Math.hypot(x / rx, y / ry) > .8 || Math.abs(x) < .8 || (y > -.4 && y < 1.3) || (lv >= 2 && Math.abs(x - .6) < 3.6 && y > -2.2 && y < 2.6) || U.some(p => Math.abs(x - p[0]) < 3 && y - p[1] > -1.3 && y - p[1] < 1.5)) continue;
    house(x, y);
  }
  // arrabaldes: casas fora da mancha, ao longo das vias que saem da cidade
  if (lv >= 2) for (let k = 0; k < lv * 3; k++) { const e = k % 4, d = 1.14 + r() * .42, o = (r() < .5 ? -1 : 1) * (.8 + r() * .7); e < 2 ? house((e ? 1 : -1) * rx * d, o + .5) : house(o * 1.3, (e > 2 ? 1 : -1) * ry * d + .4); }
  function house(x, y) {
    const q = Math.min(1, Math.hypot(x / rx, y / ry)), w = 1.25 + r() * .8, t = r(), u = r(), x0 = x - w / 2, h = C.tall ? 1.3 + t * (1 + lv * C.tall) * (1.15 - q) * 1.5 : C.flat ? .8 + t * .7 : .65 + t * .4;
    B.push([y, `<path d="M${f1(x0 + .2)} ${f1(y)}h${f1(w)}l1 .55h${f1(-w)}z" fill="#000" fill-opacity=".22"${NO}/>` + (C.mix && u < .4 ? hs(x0, y, w, .7, 1.1, 1, C.w, C.d, ...C.mix) : C.flat ? bx(x0, y, w, h, 1, C.w, C.t, C.d) + (C.tall && h > 2 ? `<path d="M${f1(x0 + .3)} ${f1(y - h + .7)}h${f1(w - .6)}M${f1(x0 + .3)} ${f1(y - h + 1.5)}h${f1(w - .6)}" stroke="#eaf3fa" stroke-width=".22" opacity=".8"/>` : '') : hs(x0, y, w, h, 1.1, 1, C.w, C.d, C.t, C.r))]);
  }
  B.sort((a, b) => a[0] - b[0]);
  // muralha: polígono que acompanha a mancha, com torre em cada canto e portão onde a rua sai
  const W = P.map(p => [p[0] * 1.08, p[1] * 1.08 + .2]), seg = (a, b, f) => { const d = `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}`; return `<path d="${d}" stroke="#5c564e" stroke-width=".95" fill="none"/><path d="${d}" stroke="${f}" stroke-width=".7" fill="none" transform="translate(0,-.4)"/><path d="${d}" stroke="#ece7dd" stroke-width=".28" stroke-dasharray=".6 .45" fill="none" transform="translate(0,-.78)"/>`; };
  const tw = p => bx(p[0] - .5, p[1] + .35, 1, 1.6, .6, '#b4aea6', '#ded8d0', '#857f77');
  const back = [], front = []; if (wall) W.forEach((p, k) => { const n = W[(k + 1) % 10], fr = p[1] + n[1] > .4; (fr ? front : back).push(seg(p, n, fr ? '#b3ada3' : '#9a948b')); (p[1] > .2 ? front : back).push(tw(p)); });
  const gt = W[2][0] / (W[2][0] - W[3][0]), gyy = W[2][1] + (W[3][1] - W[2][1]) * gt;
  const h = `<g class="city" stroke="#2b2219" stroke-width=".13" stroke-opacity=".75" stroke-linejoin="round" stroke-linecap="round">${g}${back.join('')}${B.map(b => b[1]).join('')}${front.join('')}`
    + (wall ? `<path d="M-.8 ${f1(gyy + .5)}v-1.4a.8 .8 0 0 1 1.6 0v1.4z" fill="#221c18"/>` : '')
    + (cap ? `<path d="M0 ${-ry - 1}v-${lv >= 2 ? 9 : 5}" stroke="#3a2a18" stroke-width=".35" stroke-opacity="1"/><path d="M0 ${-ry - (lv >= 2 ? 10 : 6)}h3l-.9 .9l.9 .9h-3z" fill="#f2c94c"/>` : '') + '</g>';
  cityMemo.set(key, h); return h;
}
// melhorias em volta do emblema; a cidade fica acima dele, sobre o terreno
const SVP = [[-24, 2], [24, 2], [-42, -6], [42, -6], [-36, 16], [36, 16], [-58, -14], [58, -14], [-58, 8], [58, 8]];
const svp = (i, s) => { const m = G.m, key = i * 16 + s; m.svp = m.svp || {}; if (m.svp[key]) return m.svp[key]; const [x0, y0] = SVP[s], h = (i * 2654435761 + s * 40503) >>> 0, x = x0 + h % 11 - 5, y = y0 + (h >>> 8) % 9 - 4, t = m.terr[i], sc = Math.min(nnD()[i] / 100, Math.max(inR()[i] / 14, nnD()[i] / 210)), pt = svg.createSVGPoint(); let r = [x, y];
  for (const f of [1, .72, .5, .34]) { r = [Math.round(x * f), Math.round(y * f) + (f < 1 ? 3 : 0)]; pt.x = t.x + r[0] * sc; pt.y = t.y + r[1] * sc; if (P[i].isPointInFill(pt)) break; }
  return m.svp[key] = r; };
const URB = new Set(['tmpl', 'mkt', 'ind', 'mil', 'civ', 'sci', 'cult', 'won']); // obras que ficam dentro da cidade; as rurais se espalham pelo território
// v77 (UI-42): ponto de mar junto à costa do território, o mais perto do centro. Serve de ancoradouro para porto e pesca.
const coastPt = i => { const m = G.m; m.cst = m.cst || {}; if (i in m.cst) return m.cst[i]; let best = null;
  if (coastal(i)) { const p = P[i], L = p.getTotalLength(), t = m.terr[i], N = [i, ...G.A[i]], pt = svg.createSVGPoint(), o = Math.max(2, nnD()[i] * .045);
    for (let k = 0; k < 96; k++) { const q = p.getPointAtLength(L * k / 96), dx = q.x - t.x, dy = q.y - t.y, d = Math.hypot(dx, dy) || 1; pt.x = q.x + dx / d * o; pt.y = q.y + dy / d * o; if (pt.x > 0 && pt.y > 0 && pt.x < m.w && pt.y < m.h && !N.some(j => P[j].isPointInFill(pt)) && (!best || d < best[2])) best = [+pt.x.toFixed(1), +pt.y.toFixed(1), d]; } }
  return m.cst[i] = best; };
// obras de costa desenhadas sobre o mar do mapa: sem lâmina d'água própria nem chão
const SVC = {
  port: '<path d="M-6.4 3.6q1 -.6 2 0t2 0M1 5q1 -.6 2 0t2 0" stroke="#cfe6f5" stroke-width=".3" stroke-opacity=".7" fill="none"/>' + bx(-7, 1.4, 4.6, .45, 2.4, '#8a5f33', '#b88a55', '#6b4726') + '<path d="M.4 2.6h5.6l-1.1 1.7h-3.4z" fill="#6b3f22"/><path d="M3 2.6v-6.2" stroke="#3a2412" stroke-width=".45"/><path d="M3.2 -3.2l3 4.8h-3z" fill="#f4efe2"/><path d="M2.8 -2.6l-2.2 4.2h2.2z" fill="#e2dccb"/><path d="M3 -3.6h1.6l-.5 .5l.5 .5H3" fill="#d9483a"/><path d="M-4.4 3h2.6l-.5 .9h-1.6z" fill="#7a4a26"/>',
  fish: '<path d="M-1 4.6q1 -.6 2 0t2 0" stroke="#cfe6f5" stroke-width=".3" stroke-opacity=".7" fill="none"/><path d="M0 2.2h4.6l-.9 1.5h-2.8z" fill="#7a4a26"/><path d="M2.2 2.2v-4.6" stroke="#4a3018" stroke-width=".4"/><path d="M2.4 -2.2l2.6 4h-2.6z" fill="#f4efe2"/><circle cx="-3.4" cy="3" r="1.7" fill="none" stroke="#efe8d4" stroke-width=".25" stroke-dasharray=".5 .4"/><circle cx="-5.1" cy="3" r=".32" fill="#d9483a"/><circle cx="-1.7" cy="3" r=".32" fill="#d9483a"/><circle cx="-3.4" cy="1.3" r=".32" fill="#d9483a"/>',
};
// põe cada obra de costa no seu ponto do mapa, qualquer que seja o zoom
const cstPlace = (g, t, s) => (g._cst || []).forEach(e => { const x = (e.dataset.x - t.x) / s, y = (e.dataset.y - t.y) / s; if (e.dataset.gy == null) return e.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
  const gy = +e.dataset.gy, d = Math.hypot(x, y - gy) || 1, k = Math.max(0, 1 - 5 / d), ex = x * k, ey = gy + (y - gy) * k; e.setAttribute('d', `M0 ${gy}Q${(ex * .2).toFixed(1)} ${(gy + (ey - gy) * .75).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`); }); // v83 (UI-62): o caminho para pouco antes do cais
function svHtml(i) {
  const c = new Map(), o = G.own[i], lv = G.lv[i] || 0, has = lv && (G.tr[i] || real(o)); let wall = false;
  for (const k of G.bld[i]) { const v = svOf(k); if (v === 'fort') wall = true; if (v) c.set(v, (c.get(v) || 0) + 1); }
  if (has && wall) c.delete('fort'); // a fortificação vira a muralha da cidade
  const urb = has ? [...c].filter(([v]) => URB.has(v)) : []; urb.forEach(([v]) => c.delete(v));
  const L = Math.min(4, lv), RY = cityR(L, urb.length) * CQ, cy = -14 - RY * 1.6;
  const city = has ? `<g transform="translate(0,${cy}) scale(1.6)"><title>${esc(pName(i))}${wall ? ' · murada' : ''}</title>${cityHtml(i, L, wall || (L >= 3 && !CITY[cityStyle()].tall), !!capOwner(i), urb, G.ter[i])}</g>` : '';
  // caminhos de terra saem do portão até a guarnição e até cada melhoria rural
  const cp = coastPt(i), sea = cp ? [...c].filter(([v]) => SVC[v]) : []; sea.forEach(([v]) => c.delete(v));
  const gy = has ? cy + (RY + .6) * 1.6 : 0, rural = [...c].slice(0, SVP.length);
  const docks = sea.map(([v, n], s) => `<g class="cst" data-x="${cp[0]}" data-y="${cp[1]}"><g transform="translate(${s * -15},${s * 4}) scale(1.45)" stroke="#2b2219" stroke-width=".15" stroke-linejoin="round" stroke-linecap="round"><title>${SVN[v] + (n > 1 ? ' ×' + n : '')}</title>${SVC[v]}${n > 1 ? `<text x="5" y="6.5" class="svn">${n}</text>` : ''}</g></g>`).join('');
  const quay = has && sea.length ? `<path class="svr cst" data-x="${cp[0]}" data-y="${cp[1]}" data-gy="${gy.toFixed(1)}" d=""/>` : ''; // v83: estrada do portão ao cais
  const ways = quay + (has ? `<path class="svr" d="M0 ${gy}V-11${rural.map((_, k) => { const [x, y] = svp(i, k); return `M0 ${gy}Q${x * .25} ${y + 4} ${x} ${y + 4}`; }).join('')}"/>` : '');
  return ways + docks + city + rural.map(([v, n], s) => { const [x, y] = svp(i, s), z = v === 'won' ? 1.5 : 1.45; return `<g transform="translate(${x},${y}) scale(${z})"><title>${SVN[v] + (n > 1 ? ' ×' + n : '')}</title><use href="#sv-${v}" x="-7" y="-7" width="14" height="14"/>${n > 1 ? `<text x="5" y="6.5" class="svn">${n}</text>` : ''}</g>`; }).join('');
}
const terrDefs = () => Object.entries(TERR).map(([k, T]) => `<pattern id="tr-${k}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${T.c}"/>${TMARK[k] || ''}</pattern>`).join('');
// faixa da cor do dono por dentro do contorno (recorte do próprio território); feita só quando a visão de relevo abre
function ribbons() {
  const R = $('#rib'); if (!R) return;
  const on = G.lens === 'rel' || ((G.lens || 'own') === 'own' && !!$('#relc')); R.style.display = on ? '' : 'none'; if (!on) return;
  if (!ribOn) { R.innerHTML = G.m.terr.map((t, i) => `<clipPath id="ck${i}"><path d="${t.d}"/></clipPath><path class="rb" d="${t.d}" clip-path="url(#ck${i})"/>`).join(''); ribOn = true; }
  const ps = R.querySelectorAll('path.rb');
  for (let i = 0; i < G.N; i++) { const o = G.own[i], show = (real(o) || o === 'reb') && !(G.seen && !G.seen.has(i)); ps[i].style.display = show ? '' : 'none'; if (show) ps[i].setAttribute('stroke', Fa(o).c); }
}
// contorno de cada território dividido em segmentos, cada um com o vizinho do outro lado (-1 = costa).
// Segmento colado a outra parte do mesmo território é linha interna e some. Tolerância de 2,5 porque
// alguns mapas desenham os vizinhos com frestas pequenas.
function outlines(m) {
  if (m._ol) return m._ol;
  const segs = [], cell = 10, grid = new Map(), TOL = 2.5;
  m.terr.forEach((t, i) => t.d.split(/(?=M)/).forEach((s, k) => { const a = (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); if (a.length < 6) return; for (let p = 0; p < a.length; p += 2) { const q = (p + 2) % a.length; segs.push([a[p], a[p + 1], a[q], a[q + 1], i, k]); } }));
  segs.forEach((s, n) => { for (let x = Math.floor(Math.min(s[0], s[2]) / cell); x <= Math.floor(Math.max(s[0], s[2]) / cell); x++) for (let y = Math.floor(Math.min(s[1], s[3]) / cell); y <= Math.floor(Math.max(s[1], s[3]) / cell); y++) { const c = x + ',' + y; if (!grid.has(c)) grid.set(c, []); grid.get(c).push(n); } });
  const dps = (px, py, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - s[0]) * dx + (py - s[1]) * dy) / L)) : 0; return Math.hypot(px - s[0] - t * dx, py - s[1] - t * dy); };
  const out = [];
  for (const s of segs) {
    const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, cx = Math.floor(mx / cell), cy = Math.floor(my / cell); let best = TOL, who = -1;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const n of grid.get((cx + dx) + ',' + (cy + dy)) || []) { const o = segs[n]; if (o[4] === s[4] && o[5] === s[5]) continue; const d = dps(mx, my, o); if (d < best) { best = d; who = o[4]; } }
    if (who !== s[4]) out.push([s[0], s[1], s[2], s[3], s[4], who]);
  }
  return m._ol = out;
}
// v28: traçado da estrada entre vizinhos. Com relevo real, vem pronto do maps/relevo.js (contorna serras);
// sem ele, curva suave que cruza a divisa no ponto mais perto da reta entre os centros.
function roadD(i, j) {
  const m = G.m, c = m._rd || (m._rd = {}), k = i + '-' + j; if (c[k]) return c[k];
  const R = typeof RELIEF !== 'undefined' && RELIEF[G.sc.map] && RELIEF[G.sc.map].r; if (R && (R[k] || R[j + '-' + i])) return c[k] = R[k] || R[j + '-' + i];
  const A = m.terr[i], B = m.terr[j], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2; let p = [mx, my], bd = Infinity;
  for (const s of outlines(m)) if ((s[4] === i && s[5] === j) || (s[4] === j && s[5] === i)) { const x = (s[0] + s[2]) / 2, y = (s[1] + s[3]) / 2, d = (x - mx) ** 2 + (y - my) ** 2; if (d < bd) { bd = d; p = [x, y]; } }
  const f = v => +v.toFixed(1), t = .5; // Catmull-Rom por A, p, B
  return c[k] = `M${A.x} ${A.y}C${f(A.x + (p[0] - A.x) * t / 1.5)} ${f(A.y + (p[1] - A.y) * t / 1.5)} ${f(p[0] - (B.x - A.x) / 6)} ${f(p[1] - (B.y - A.y) / 6)} ${f(p[0])} ${f(p[1])}C${f(p[0] + (B.x - A.x) / 6)} ${f(p[1] + (B.y - A.y) / 6)} ${f(B.x - (B.x - p[0]) * t / 1.5)} ${f(B.y - (B.y - p[1]) * t / 1.5)} ${B.x} ${B.y}`;
}
// costa, divisa entre territórios do mesmo dono e divisa entre impérios (destacada); refaz só quando os donos mudam
function drawBorders() {
  const key = G.own.join() + (G.seen ? G.seen.size : ''); if (key === brdKey) return; brdKey = key;
  const O = outlines(G.m), d = { c: '', p: '', e: '' }, last = { c: null, p: null, e: null };
  for (const s of O) {
    const j = s[5], k = j < 0 ? 'c' : G.own[s[4]] === G.own[j] ? (s[4] < j ? 'p' : null) : 'e'; if (!k) continue;
    if (last[k] && last[k][0] === s[0] && last[k][1] === s[1]) d[k] += `L${s[2]} ${s[3]}`; else d[k] += `M${s[0]} ${s[1]}L${s[2]} ${s[3]}`;
    last[k] = [s[2], s[3]];
  }
  $('#brd').innerHTML = `<path class="bc0" d="${d.c}"/><path class="bp" d="${d.p}"/><path class="beh" d="${d.e}"/><path class="be" d="${d.e}"/>`;
}
// ligação marítima: pontos de costa mais próximos entre os dois territórios (guardados no mapa)
function seaEnds(m) {
  if (m._sl) return m._sl;
  const pts = d => (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), V = m.terr.map(t => pts(t.d)), cell = 6, grid = new Map(), key = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);
  V.forEach((A, i) => { for (let p = 0; p < A.length; p += 2) { const k = key(A[p], A[p + 1]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i, A[p], A[p + 1]); } });
  // costa: vértice sem vértice de outro território por perto (a fronteira terrestre fica de fora)
  const coast = i => {
    const A = V[i], out = [];
    for (let p = 0; p < A.length; p += 2) {
      const x = A[p], y = A[p + 1], cx = Math.floor(x / cell), cy = Math.floor(y / cell); let near = false;
      for (let dx = -1; dx <= 1 && !near; dx++) for (let dy = -1; dy <= 1 && !near; dy++) { const c = grid.get((cx + dx) + ',' + (cy + dy)) || []; for (let q = 0; q < c.length; q += 3) if (c[q] !== i && Math.abs(c[q + 1] - x) < 2.5 && Math.abs(c[q + 2] - y) < 2.5) { near = true; break; } }
      if (!near) out.push(x, y);
    }
    return out.length ? out : A;
  };
  return m._sl = m.sea.map(([a, b, w]) => {
    let best = [Infinity, m.terr[a].x, m.terr[a].y, m.terr[b].x, m.terr[b].y]; if (w) return best.slice(1);
    const A = coast(a), C = coast(b);
    for (let p = 0; p < A.length; p += 2) for (let q = 0; q < C.length; q += 2) { const d = (A[p] - C[q]) ** 2 + (A[p + 1] - C[q + 1]) ** 2; if (d < best[0]) best = [d, A[p], A[p + 1], C[q], C[q + 1]]; }
    return best.slice(1).map(v => +v.toFixed(1));
  });
}
// ligação que ainda cruzaria terra vira só os dois portos (a linha some)
function seaVia() {
  const bg = svg.querySelector('.bgl'), tests = bg ? [bg, ...P] : P; if (!tests[0] || !tests[0].isPointInFill) return;
  svg.querySelectorAll('.sealinks > g').forEach(gr => {
    const l = gr.querySelector('line'), s = G.m.sea[+gr.dataset.k]; if (!l || s[2]) return;
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(a => +l.getAttribute(a)), pt = svg.createSVGPoint();
    const land = [.2, .3, .4, .5, .6, .7, .8].some(t => { pt.x = x1 + (x2 - x1) * t; pt.y = y1 + (y2 - y1) * t; return tests.some(e => e.isPointInFill(pt)); });
    gr.classList.toggle('via', land);
  });
}
function declutter(k) { // ponytail: caixas aproximadas pelo número de letras, O(n²) com n até 160
  if (!NM || NM.length !== B.length || !NM[0].isConnected) NM = B.map(g => g.querySelector('.pl'));
  const me = G.player, pr = i => G.own[i] === me ? 0 : real(G.own[i]) && Fa(G.own[i]).capI === i ? 1 : 2, box = [];
  G.m.terr.map((t, i) => i).sort((a, b) => pr(a) - pr(b)).forEach(i => {
    const t = G.m.terr[i], w = t.n.length * 3.1 * k, x = t.x, y = t.y + 25 * k;
    const hit = box.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 21 * k) || G.m.terr.some((o, j) => j !== i && !B[j].hasAttribute('hidden') && Math.abs(o.x - x) < w + 11 * k && Math.abs(o.y - y) < 19 * k);
    NM[i].style.visibility = hit ? 'hidden' : ''; if (!hit) box.push([x, y, w]);
  });
}
function clampVB() {
  const m = G.m; vb.w = Math.max(m.w / zMax(), Math.min(m.w, vb.w)); vb.h = vb.w * m.h / m.w;
  vb.x = Math.max(-vb.w * .15, Math.min(m.w - vb.w * .85, vb.x)); vb.y = Math.max(-vb.h * .15, Math.min(m.h - vb.h * .85, vb.y));
}
function zoomAt(cx, cy, w) {
  const r = svg.getBoundingClientRect(), u = upp(), ox = (r.width - vb.w / u) / 2, oy = (r.height - vb.h / u) / 2;
  const px = vb.x + (cx - r.left - ox) * u, py = vb.y + (cy - r.top - oy) * u, k = Math.max(G.m.w / zMax(), Math.min(G.m.w, w)) / vb.w;
  vb.x = px - (px - vb.x) * k; vb.y = py - (py - vb.y) * k; vb.w *= k; vb.h *= k; clampVB(); setVB();
}
function zoomBtn(f) { const r = svg.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, vb.w * f); }
function initPan() {
  svg = $('#map'); const ptr = new Map(); let dr = null;
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, vb.w * (e.deltaY < 0 ? 1 / 1.2 : 1.2)); }, { passive: false });
  svg.addEventListener('pointerdown', e => {
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) dr = { x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, moved: false, el: e.target };
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()]; dr = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), w: vb.w, moved: true }; }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId) || !dr) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (dr.pinch) { if (ptr.size < 2) return; const [a, b] = [...ptr.values()]; zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dr.w * dr.pinch / Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1]))); return; }
    const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (Math.abs(dx) + Math.abs(dy) > 7) dr.moved = true;
    if (dr.moved) { const u = upp(); vb.x = dr.vx - dx * u; vb.y = dr.vy - dy * u; clampVB(); setVB(); }
  });
  const up = e => {
    ptr.delete(e.pointerId);
    if (dr && !dr.moved && !dr.pinch && !ptr.size && svg.contains(e.target)) { const zk = dr.el.closest && dr.el.closest('[data-zk]'), el = dr.el.closest && dr.el.closest('[data-i]'); if (zk) zoneModal(+zk.dataset.zk); else if (el) onTerr(+el.dataset.i); }
    if (!ptr.size) dr = null;
  };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); // soltar fora do mapa também encerra o toque
  new ResizeObserver(() => G && setVB()).observe(svg);
}
let cstNew = false;
function renderMap() {
  civSee(); if (G.seen) svg.querySelectorAll('.sealinks > g').forEach(l => { const s = G.m.sea[+l.dataset.k]; l.style.display = s && G.seen.has(s[0]) && G.seen.has(s[1]) ? '' : 'none'; });
  const net = G.lens === 'net' ? netOf(G.player) : null;
  drawBorders(); ribbons();
  { const rv = $('#rivers'); if (rv) rv.style.display = G.lens === 'rel' || G.lens === 'ter' ? '' : 'none'; }
  { const sz = $('#seaz'); if (sz) { sz.toggleAttribute('hidden', G.lens !== 'mar' && G.nvM !== 'esq'); sz.querySelectorAll('text').forEach(t => t.style.display = !G.seen || G.mz[+t.dataset.zk].t.some(i => G.seen.has(i)) ? '' : 'none'); } } // v88
  { const fl = $('#fleets'), k = G.nvM === 'esq' ? JSON.stringify(G.order.map(o => Fa(o).sq || 0)) + (G.seen ? G.seen.size : '') : ''; if (fl && fl.dataset.k !== k) { fl.dataset.k = k; fl.innerHTML = !k ? '' : G.mz.map((z, k) => { const s = G.order.filter(o => real(o) && sqN(o, k)); if (!s.length || (G.seen && !z.t.some(i => G.seen.has(i)))) return ''; return `<g class="fz" data-zk="${k}" transform="translate(${z.x} ${z.y + 15})"><title>${esc(z.n)}: ${s.map(o => esc(fname(o)) + ' ' + sqN(o, k)).join(', ')}</title>` + s.map((o, n) => `<g transform="translate(${(n - (s.length - 1) / 2) * 30} 0)"><rect x="-14" y="-8" width="28" height="15" rx="4" fill="${Fa(o).c}"/><text y="4" fill="${light(Fa(o).c) ? '#111' : '#fff'}">⚓${sqN(o, k)}</text></g>`).join('') + '</g>'; }).join(''); } } // v89 // v69: rios só nas lentes de relevo e terreno
  { const b = $('#lens [data-l="sha"]'); if (b) b.hidden = !G.sc.shadow; }
  const hasRL = !!$('#relc'), own = (G.lens || 'own') === 'own', relOn = hasRL && (G.lens === 'rel' || own); if (hasRL) { $('#relc').style.display = relOn ? '' : 'none'; $('#relS').style.display = relOn ? 'none' : ''; } // v75 (UI-40): na lente Dono o relevo colorido fica à mostra sob a cor da facção
  for (let i = 0; i < G.N; i++) {
    const o = G.own[i], F = Fa(o);
    const L = o === 'off' ? 'own' : G.lens || 'own', z = zonesAt(i)[0];
    P[i].setAttribute('fill', L === 'net' ? (net.core.has(i) ? '#c9a227' : net.linked.has(i) ? '#7d6a2a' : o === G.player ? '#5b3a34' : '#2a323d') : L === 'ter' ? TERR[G.ter[i]].c : L === 'rel' ? (hasRL ? '#0000' : `url(#tr-${G.ter[i]})`) : L === 'sha' ? (shaded(i) ? '#4a1a52' : '#2a323d') : L === 'mar' ? (G.zc[i].length > 1 ? '#3f7fb8' : G.zc[i].length ? '#2f5f8a' : '#2a323d') : L === 'zon' ? (z ? ZC[STRUCT[z].z] : '#2a323d') : L === 'res' ? (depSeen(i).some(d => DEP[d].lux) ? '#6d4f86' : depSeen(i).length ? '#4f5d6e' : '#2a323d') : o === 'reb' ? 'url(#hatch)' : o === 'neu' && $('#relS') ? '#8b8a7a' : F.c);
    const fog = !!G.seen && !G.seen.has(i); if (fog) P[i].setAttribute('fill', '#161b22'); // MC-11
    const tint = hasRL && L === 'own' && o !== 'off' && !fog; P[i].setAttribute('fill-opacity', tint ? (o === 'neu' ? .16 : o === 'reb' ? .5 : .36) : 1); P[i].classList.toggle('tint', tint);
    P[i].setAttribute('stroke', (L === 'rel' || tint) && !fog ? (hasRL ? '#0000' : TERR[G.ter[i]].c) : P[i].getAttribute('fill')); // fecha as frestas entre partes do mesmo território
    P[i].classList.toggle('off', o === 'off');
    const g = B[i]; g.toggleAttribute('hidden', o === 'off' || fog);
    g.querySelector('.bc').setAttribute('fill', F.c); g.querySelector('.bn').textContent = G.tr[i];
    g.querySelector('.cap').toggleAttribute('hidden', !capOwner(i));
    const lv = G.tr[i] || real(o) ? G.lv[i] || 0 : 0; g.classList.toggle('chg', !!G.chg && G.turnF === G.player && G.chg.includes(i)); const pl = g.querySelector('.pl'); pl.lastChild.textContent = lv ? pName(i) + (subOf(i) ? ' ▲' : '') : ''; pl.classList.toggle('big', lv >= 2);
    P[i].firstChild.textContent = `${G.m.terr[i].n} · ${lv ? pName(i) : 'ermo'} · ${G.tr[i]} tropas`;
    const drawn = !['res', 'zon', 'ter'].includes(L), sv = drawn ? svHtml(i) : '', sg = g.querySelector('.sv'); if (sg.dataset.k !== sv) { sg.innerHTML = sv; sg.dataset.k = sv; g._cst = [...sg.querySelectorAll('.cst')]; if (g._cst.length) cstNew = true; } // v29
    const ics = L === 'res' ? depSeen(i).map(d => DEP[d].ic) : L === 'zon' ? zonesAt(i).map(k => STRUCT[k].ic) : drawn ? [] : G.bld[i].map(k => STRUCT[k].ic);
    if (L === 'ter') ics.unshift(TERR[G.ter[i]].ic + (G.riv[i] ? '〰' : ''), LEVEL[G.lv[i]].ic);
    g.querySelector('.ic').textContent = (G.relics.includes(i) ? rlc()[0] : '') + ((G.sc.arts || []).some(a => G.ix[a.t] === i) ? '◆' : '') + (G.sc.shadow && G.shd[i] && G.lens !== 'sha' ? '☁' : '') + ics.slice(0, 3).join('') + (ics.length > 3 ? '+' + (ics.length - 3) : '') + (G.fort[i] > 0 ? '⛨' : '') + (occupied(i) ? '⚑' : '') + (o === G.player && G.q[i].length ? '⏳' : '');
    g.classList.toggle('lightbg', light(F.c));
  }
  // parte 5: estradas entre vizinhos que têm estrada (do mesmo dono), com traçado de verdade (roadD); v28
  const T = G.m.terr, rc = [], rl = [];
  for (let i = 0; i < G.N; i++) if (road(i)) for (const j of G.A[i]) if (j > i && road(j) && G.own[i] === G.own[j] && !isSea(i, j)) { const d = roadD(i, j), k = Math.min(road(i), road(j)); rc.push(`<path d="${d}" class="rk rk${k}"/>`); rl.push(`<path d="${d}" class="rd rd${k}"/>`); }
  for (const r of G.routes) { const a = T[r.a], b = T[r.b], dx = b.x - a.x, dy = b.y - a.y; rl.push(`<path d="M${a.x} ${a.y}Q${(a.x + b.x) / 2 - dy * .18} ${(a.y + b.y) / 2 + dx * .18} ${b.x} ${b.y}" class="rt${r.f === G.player || r.o === G.player ? ' me' : ''}${r.k === 'sup' ? ' sup ' + r.c + (supCut(r) ? ' cut' : '') : ''}"/>`); } // parte 6: rota em arco; v35 abastecimento
  $('#roads').innerHTML = rc.join('') + rl.join('');
  if (cstNew) { cstNew = false; setVB(); } // v77: obra de costa recém-desenhada vai para o seu ponto do mapa
  legend(net);
  document.querySelectorAll('#lens button').forEach(b => b.classList.toggle('on', b.dataset.l === (G.lens || 'own')));
  const hl = [], me = G.player, my = G.turnF === me;
  const p = (j, c) => hl.push(`<path d="${G.m.terr[j].d}" class="${c}"/>`);
  if (G.sel != null) { G.A[G.sel].filter(j => G.own[j] !== 'off').forEach(j => p(j, 'hn')); p(G.sel, 'hs'); } // v49: as fronteiras da região selecionada ficam marcadas
  const md = my && modeTest(G.mode);
  if (md) for (let j = 0; j < G.N; j++) if (md(j)) p(j, G.mode === 'air' || G.mode === 'agit' ? 'ha' : 'hm');
  else if (my && G.sel != null && G.tgt == null) {
    if (G.phase === 'atk') G.AZ[G.sel].filter(j => canAtk(me, G.sel, j)).forEach(j => p(j, 'ht'));
    if (G.phase === 'mov' && (G.mv[G.sel] || 0) > 0) moveDests(me, G.sel).filter(j => seaOk(me, G.sel, j)).forEach(j => p(j, 'hm'));
  }
  if (G.tgt != null) p(G.tgt, 'hx');
  $('#hl').innerHTML = hl.join('');
}
// legenda da lente atual (v34): só as cores que aparecem no mapa
function legend(net) {
  const L = G.lens || 'own', el = $('#lgd'); if (!el) return;
  const vis = [...Array(G.N).keys()].filter(i => G.own[i] !== 'off' && (!G.seen || G.seen.has(i)));
  const it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  let h = '';
  if (L === 'ter') h = [...new Set(vis.map(i => G.ter[i]))].map(k => it(TERR[k].c, TERR[k].ic + ' ' + TERR[k].n)).join('');
  else if (L === 'zon') { const zs = [...new Set(vis.flatMap(i => zonesAt(i).map(k => STRUCT[k].z)))]; h = zs.length ? zs.map(z => it(ZC[z], ZONE[z])).join('') : '<span>Nenhuma zona construída ainda: obras como fazendas, minas e mercados criam zonas.</span>'; }
  else if (L === 'mar') h = it('#3f7fb8', 'Costa em 2+ mares') + it('#2f5f8a', 'Costa em 1 mar') + it('#2a323d', 'Sem costa') + '<span>Nomes: os mares do mapa</span>';
  else if (L === 'sha') h = it('#4a1a52', 'Na Sombra: −1 comida e −1 estabilidade') + it('#2a323d', 'Livre') + `<span>${shadeN()} de ${vis.length} territórios</span>`;
  else if (L === 'res') h = it('#6d4f86', 'Tem luxo') + it('#4f5d6e', 'Só jazidas comuns') + it('#2a323d', 'Sem jazidas') + '<span>Ícones: jazidas do território</span>';
  else if (L === 'net') h = it('#c9a227', 'Núcleo da sua rede') + it('#7d6a2a', 'Ligado à rede') + it('#5b3a34', 'Seu, fora da rede') + it('#2a323d', 'Outros');
  el.hidden = !h; el.innerHTML = h ? '<b>' + $('#lens button.on').textContent + '</b>' + h : '';
}
const ZC = { agr: '#8fae3c', pec: '#b69a52', pes: '#3f8fb0', flo: '#2f7a42', min: '#857868', com: '#c9a227', por: '#2f5f8f', rel: '#9a6ac0', mil: '#a33b33', sci: '#3fa7a0' };
function light(c) { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) > 165; }

// ---------- interação ----------
function onTerr(i) {
  if (!G || G.over) return;
  if (!G.mode && !G.card) { G.tab = 'reg'; if (!(G.turnF === G.player && !G.busy && G.own[i] === G.player && Fa(G.player).reinf > 0)) sideOpen(); } // v74: distribuir reforços não abre o painel a cada clique // v49: clicar no mapa abre a aba da região (com modo ou carta ativos o clique é mira)
  const me = G.player, myTurn = G.turnF === me && !G.busy;
  if (myTurn && G.card) {
    const { h } = G.card, k = Fa(me).cards[h].k;
    if (cardNeeds(k) === 'two' && G.card.src == null) { if (G.own[i] !== me || G.tr[i] < 2) return toast('Escolha um território seu com 2+ tropas.'); G.card.src = i; G.sel = i; toast('Agora clique no destino.'); return render(); }
    const ok = cardNeeds(k) === 'two' ? playCard(me, h, G.card.src, i) : playCard(me, h, i);
    if (ok) { G.card = null; toast('Carta usada.'); } else toast(cardWhy || 'Alvo inválido para esta carta.');
    return render();
  }
  if (myTurn && G.mode === 'air') {
    if (!airTargs(me).includes(i)) return toast(`Alvo fora do alcance (${airR()} passos, contando territórios e mares) ou sem missão que caiba.`);
    return airCard(i);
  }
  if (myTurn && G.mode === 'rec') {
    if (!recruit(me, i)) return toast(Fa(me).gold < troopCost(me) ? 'Ouro insuficiente.' : 'Recrute na capital ou num território com ' + sName('qua') + '.');
    G.sel = i; if (Fa(me).gold < troopCost(me)) G.mode = null; return render();
  }
  if (myTurn && G.mode && G.mode !== 'air') {
    const [a, k] = G.mode.split(':'), err = a === 'bld' ? act(me, 'bld', k, i) : act(me, a, i);
    if (err) return toast(err);
    if (a === 'bld') toast(`${sName(k)} entrou na fila de ${tname(i)}. Clique em outro território ou escolha outra obra.`);
    else { G.mode = null; $('#toast').hidden = true; }
    G.sel = i; return render();
  }
  if (!myTurn) { G.sel = i; return render(); }
  if (G.tgt != null) return;
  const s = G.sel, mine = G.own[i] === me;
  if (mine && Fa(me).reinf > 0 && G.phase !== 'mov') { G.sel = i; G.tr[i]++; Fa(me).reinf--; } // reforços por distribuir: cada clique num território seu põe 1 tropa
  else if (G.phase === 'mov') {
    if (s != null && G.own[s] === me && (G.mv[s] || 0) > 0 && moveDests(me, s).includes(i)) {
      if (!seaOk(me, s, i)) return toast(seaNo());
      G.tgt = i; showMovePanel();
    } else G.sel = i;
  } else if (s != null && s !== i && G.own[s] === me && !mine && G.own[i] !== 'off' && G.AZ[s].includes(i)) {
    // território seu e depois um vizinho de outro dono: é um ataque. Em trégua ou aliança, só vira ataque (com aviso) se as tropas permitirem
    const bk = brk(me, G.own[i]);
    if (bk && atkWhy(me, s, i, true)) G.sel = i;
    else if (hostile(me, i) || bk) { if (tryAttack(s, i)) return; G.sel = i; }
    else G.sel = i;
  } else G.sel = i;
  render();
}
const sideOpen = () => $('#game').classList.remove('noside');
// v62: encerrar com pesquisa parada ou proposta sem resposta pede confirmação, porque a perda não volta
function endAsk() {
  if (G.turnF !== G.player || G.busy || G.over) return;
  const L = advice().filter(x => x.k === 'techs' || x.k === 'dipl');
  if (!L.length || Fa(G.player).reinf > 0) return playerEnd();
  modal(`<h2>Encerrar o turno assim?</h2><ul>${L.map(x => `<li>${x.ic} ${esc(x.t)}</li>`).join('')}</ul>`, [['Encerrar mesmo assim', playerEnd], ['Voltar e resolver', () => { G.tab = 'imp'; G.isub = 'acoes'; sideOpen(); render(); }]]);
}
function toPhase(p) {
  if (G.turnF !== G.player || G.busy) return;
  const F = Fa(G.player);
  if (F.reinf > 0) return toast(`Distribua os reforços primeiro (faltam ${F.reinf}).`);
  if (G.pend) return toast('Ocupe o território conquistado primeiro.');
  G.phase = p; G.tgt = null; G.card = null; G.mode = null; hideBattle(); // v49: a seleção fica, para continuar na mesma região
  if (p === 'mov') G.mv = G.tr.map((t, i) => G.own[i] === G.player ? Math.max(0, Math.min(t - 1, t - (G.arr[i] || 0))) : 0);
  render();
}
// territórios válidos para cada modo de clique
function modeTest(m) {
  const me = G.player;
  if (!m) return null;
  if (m === 'air') { const t = new Set(airTargs(me)); return j => t.has(j); }
  if (m === 'rec') return j => canRecruitAt(me, j);
  if (m === 'infl') return j => canInfl(me, j);
  if (m === 'agit') return j => real(G.own[j]) && hostile(me, j);
  if (m.startsWith('bld:')) { const k = m.slice(4); return j => canQueue(me, k, j); }
  return null;
}
// v49 (UI-15): ações disparadas de dentro da região. Recrutamento e obras abrem sozinhos (não custam nada desde a v24)
function regionAct(a, i, k, j) {
  const me = G.player, F = Fa(me);
  if (G.turnF !== me || G.busy || G.over || G.tgt != null) return;
  G.card = null; G.mode = null;
  if (a === 'mvFrom') {
    if (G.phase !== 'mov' || !(G.mv[i] > 0) || !moveDests(me, i).includes(j)) return toast('Sem tropas livres para mover por aqui.');
    if (!seaOk(me, i, j)) return toast(seaNo());
    G.sel = i; G.tgt = j; render(); return showMovePanel();
  }
  if (a === 'atkFrom') return void tryAttack(i, j);
  let err = '';
  if (a === 'recAt') { if (!F.recOn) err = act(me, 'rec'); if (!err && !recruit(me, i)) err = F.gold < troopCost(me) ? 'Ouro insuficiente.' : 'Recrute na capital ou num território com ' + sName('qua') + '.'; if (!err) toast(`Recruta a caminho de ${tname(i)}: chega no seu próximo turno.`); }
  else if (a === 'bldAt') { if (!F.bldOn) err = act(me, 'obras'); if (!err) err = act(me, 'bld', k, i); if (!err) toast(`${sName(k)} entrou na fila de ${tname(i)}.`); }
  else if (a === 'inflAt') { err = act(me, 'infl', i); if (!err) { G.sel = i; toast(`${tname(i)} aderiu ao seu império.`); } }
  if (err) toast(err);
  render();
}
// botões de ação do jogador
function playerAct(a, k) {
  const me = G.player, F = Fa(me);
  if (G.turnF !== me || G.busy) return;
  G.card = null;
  if (G.mode && (G.mode === a || G.mode === 'bld:' + k)) { G.mode = null; return render(); }
  G.mode = null;
  const hint = { infl: 'Clique num território neutro ou rebelde vizinho (custa tropas dele + 1 de prestígio).', agit: 'Clique num território da facção rival.' };
  if (a === 'bld') {
    if (!F.bldOn) return toast('Abra as obras primeiro (botão Ordenar obras).');
    if (!owned(me).some(i => canQueue(me, k, i))) return toast('Nenhum território seu aceita esta obra agora.');
    G.mode = 'bld:' + k; toast(`Clique nos territórios destacados para pôr ${sName(k)} na fila.`); return render();
  }
  if (hint[a]) { G.mode = a; toast(hint[a]); return render(); }
  if (a === 'rec' && F.recOn) { G.mode = 'rec'; return render(); }
  if (a === 'trade' && F.tradeOn) return tradeModal();
  if (a === 'obras' && F.bldOn) return worksModal();
  const err = act(me, a);
  if (err) return toast(err);
  if (a === 'obras') toast('Obras abertas: escolha uma construção e clique nos territórios. Apressar e retirar também ficam livres neste turno.');
  if (a === 'rec') { G.mode = 'rec'; toast(`Clique na capital ou num ${sName('qua')} para comprar tropas (${troopCost(me)} ouro cada).`); }
  if (a === 'trade') tradeModal();
  render();
}
function techModal() {
  const me = G.player, F = Fa(me);
  const si = income(me).sci;
  // revelação: o que você sabe e o que pode pesquisar aparece inteiro; o passo seguinte aparece como silhueta; o resto fica oculto
  const near = t => techOk(me, t) || has(me, t.k), vis = t => near(t) ? 2 : (t.req || []).every(r => near(TK[r])) ? 1 : 0;
  const ghost = t => `<div class="tech lock ghost"><div><b>❔ Por descobrir</b> <span class="hint">${techCost(t, me)} 🔬 · depois de ${esc((t.req || []).filter(r => !has(me, r)).map(tName).join(' e '))}</span></div></div>`;
  const sec = ts => { const v = ts.filter(vis), n = ts.length - v.length, kn = v.filter(t => has(me, t.k)); return v.filter(t => !has(me, t.k)).map(t => vis(t) === 2 ? row(t) : ghost(t)).join('') + (kn.length ? `<details class="known"><summary>✓ ${kn.length} já conhecida(s)</summary>${kn.map(row).join('')}</details>` : '') + (n ? `<p class="hint">+${n} tecnologia(s) ainda ocultas: aparecem quando você chegar perto delas.</p>` : '') || '<p class="hint">Nada aqui.</p>'; };
  const row = t => {
    const own = has(me, t.k), ok = techOk(me, t), on = F.res === t.k, can = ok && !on && G.turnF === me, c = techCost(t, me);
    const req = (t.req || []).map(tName).join(' e '), left = Math.max(0, c - F.sci), eta = left ? Math.ceil(left / si) : 0;
    const lib = [...Object.keys(STRUCT).filter(k => STRUCT[k].tech === t.k).map(sName), ...Object.values(ARMY).filter(a => a.tech === t.k).map(a => a.n)];
    return `<div class="tech ${own ? 'own' : ok ? '' : 'lock'}"><div><b>${esc(tName(t.k))}</b> <span class="hint">${c} 🔬${req ? ' · exige ' + esc(req) : ''}</span><p>${esc(t.fx)}</p>${lib.length ? `<p class="hint">libera: ${esc(lib.join(', '))}</p>` : ''}${on ? `<p class="hint">${pbar(F.sci, c)} ${eta ? `pronta em ${eta} turno(s)` : 'pronta no início do próximo turno'}</p>` : ok ? `<p class="hint">${pbar(F.sci, c)} o saber acumulado cobre ${Math.min(100, Math.round(100 * F.sci / c))}%${si ? ` · cerca de ${Math.max(1, Math.ceil(Math.max(0, c - F.sci) / si))} turno(s)` : ''}</p>` : ''}</div>${own ? '<span class="ok">✓</span>' : on ? '<span class="ok">em pesquisa</span>' : `<button class="mini ${can ? 'pri' : ''}" data-a="tech" data-k="${t.k}" ${can ? '' : 'disabled'}>Pesquisar</button>`}</div>`;
  };
  modal(`<h2>Tecnologias · ${esc(G.era.n)}</h2><p class="hint">Saber acumulado: ${F.sci} 🔬 (+${si} por turno). Escolher a pesquisa não gasta ação: o saber de cada turno vai para ela e ela fica pronta no início do turno em que o custo for atingido. Trocar de pesquisa não perde nada: o saber fica guardado e vai para a próxima escolha. A árvore só mostra o que você já sabe, o que pode pesquisar agora e, como silhueta, o passo seguinte. Cada tecnologia nova vale 2 de legado. Tropas: ${esc(armyOf(me).map(k => ARMY[k].n).join(', ') || 'só milícia')}.</p>${[['Antiguidade', t => !t.doc && t.e === 0], ['Idade Média', t => !t.doc && !t.mg && t.e === 1], ['Idade Moderna', t => !t.doc && !t.mg && t.e === 2], ...(G.sc.magic ? [['Magia: Runas, Natureza e Arcano', t => t.mg]] : []), ['Revolução Industrial', t => t.e === 3], ['Era Moderna', t => t.e === 4], ['Era Atômica', t => t.e === 5], ['Era da Informação', t => t.e === 6], ['Futuro próximo', t => t.e === 7], ['Doutrinas', t => t.doc]].map(([n, fl]) => `<h3>${n}</h3><div class="techs">${sec(TECH.filter(fl))}</div>`).join('')}`, [['Fechar']]);
}
const pbar = (v, max) => `<span class="bar"><i style="width:${Math.min(100, 100 * v / max)}%;background:var(--brass)"></i></span>`;
// fila de um território (UI-02 e UI-06)
function qHtml(i) {
  const me = G.player, F = Fa(me), mine = G.own[i] === me, eta = qEta(i);
  if (!G.q[i].length) return '<p class="hint">Nenhuma obra na fila. A produção daqui vai para o foco.</p>';
  return '<ul class="q">' + G.q[i].map((x, n) => {
    const c = pCost(G.own[i], x.k, i), rc = rushCost(me, i, n);
    const btn = mine && G.turnF === me ? (true ? `<button class="mini" data-a="rush" data-i="${i}" data-n="${n}" ${canRush(me, i, n) ? '' : 'disabled'} title="${x.t >= G.round ? 'Não dá para apressar no turno em que a obra começou.' : ''}">Apressar ${rc}💰</button><button class="mini" data-a="unq" data-i="${i}" data-n="${n}" title="Retirar da fila (perde o progresso)">✕</button>` : '') : '';
    return `<li>${STRUCT[x.k].ic} ${esc(sName(x.k))} ${pbar(x.p, c)} <span class="hint">${x.p}/${c} ⚒ · ${isFinite(eta[n]) ? eta[n] + ' turno(s)' : 'parada'}</span> ${btn}</li>`;
  }).join('') + '</ul>';
}
// parte 4: catálogo com todas as construções e o que falta para cada uma
function reqText(k) {
  const S = STRUCT[k], me = G.player, r = [];
  if (S.z) r.push('zona ' + ZONE[S.z].toLowerCase() + ' (ocupa vaga)');
  if (S.need) r.push('exige ' + [].concat(S.need).map(sName).join(' ou ') + ' no território');
  if (S.dep) r.push('jazida: ' + S.dep.map(d => DEP[d].n).join(', '));
  if (S.rioReq) r.push('rio');
  if (S.noRio) r.push('território sem rio');
  if (S.terReq) r.push('só em ' + [...S.terReq].map(t => TERR[t].n.toLowerCase()).join(' ou '));
  if (S.needA) r.push('exige também ' + sName(S.needA) + ' no território');
  if (S.coast || S.sea) r.push('litoral');
  if (S.ter) r.push('terreno: ' + [...S.ter].map(t => TERR[t].n).join(', ') + (S.rio ? ' ou rio' : '') + (S.dz ? ' ou jazida da zona' : ''));
  if (S.near) r.push([...S.near].map(t => TERR[t].n.toLowerCase()).join(' ou ') + ' no território ou ao lado');
  if (S.lv) r.push(LEVEL[S.lv].n.toLowerCase() + ' ou maior');
  const m = reqF(me, k); if (m) r.push('<b>' + esc(m) + '</b>');
  return r.join(' · ');
}
// v50 (C-300): catálogo por finalidade. Cada grupo abre com o conselho de quando vale a pena; cada ficha diz o que faz, o que abre e o que falta
function catalogModal() {
  const me = G.player, by = {};
  Object.keys(STRUCT).filter(k => !STRUCT[k].air || G.air).forEach(k => (by[sCat(k)] = by[sCat(k)] || []).push(k));
  const row = k => { const S = STRUCT[k], ok = owned(me).some(i => canQueue(me, k, i)), op = sOpens(k); return `<div class="tech${ok ? '' : ' off'}"><div><b>${S.ic || '🏛'} ${esc(sName(k))}</b> <span class="hint">${pCost(me, k)}⚒${S.up ? ' · manutenção ' + S.up + '💰 por turno' : ''}${S.lg ? ' · legado ' + S.lg : ''}</span><br><span class="hint">${esc(S.fx)}</span>${op.length ? `<br><span class="hint">Abre caminho para: ${op.map(x => esc(sName(x))).join(', ')}.</span>` : ''}<br><span class="hint">${ok ? '✓ disponível em algum território seu' : reqText(k)}</span></div></div>`; };
  const secs = Object.keys(SCAT).filter(c => by[c]).map((c, n) => `<details class="rdet"${n ? '' : ' open'}><summary>${SCAT[c][0]} <span class="hint">${by[c].filter(k => owned(me).some(i => canQueue(me, k, i))).length} de ${by[c].length} disponíveis</span></summary><p class="hint adv">${esc(SCAT[c][1])}</p><div class="techs">${by[c].map(row).join('')}</div></details>`).join('');
  modal(`<h2>Catálogo de construções</h2><p class="hint">Agrupado pelo que cada obra faz. A zona abre as construções da cadeia dela; algumas pedem bens explorados em qualquer território seu. Para construir, clique num território seu e abra a sub-aba Obras.</p>${secs}`, [['Fechar']]);
}
// v51 (UI-23): aba Obras. Tudo de construção do império num lugar só: filas, o que construir e as cadeias
const kp = (ic, lab, v, d, tip, cls = '') => `<div class="kp ${cls}" title="${esc(tip)}"><small>${ic} ${lab}</small><b>${v}</b>${d != null ? `<i class="${String(d).startsWith('−') || String(d).startsWith('-') ? 'neg' : ''}">${d}</i>` : ''}</div>`;
function chainHtml(k, seen, d) {
  const me = G.player, S = STRUCT[k], n = countB(me, k), ok = owned(me).some(i => canQueue(me, k, i)), kids = d < 4 ? sOpens(k).filter(x => !seen.has(x)) : [];
  kids.forEach(x => seen.add(x));
  return `<li><span class="cn ${n ? 'has' : ok ? 'can' : 'no'}"><b>${S.ic || '🏛'} ${esc(sName(k))}</b> <span class="hint">${pCost(me, k)}⚒ · ${esc(S.fx || '')}</span><br><span class="hint">${n ? `✓ você tem ${n}` : ok ? '● pode construir agora' : '🔒 ' + reqText(k)}${S.tech ? ` · tecnologia ${esc(tName(S.tech))}${has(me, S.tech) ? ' ✓' : ''}` : ''}</span></span>${kids.length ? `<ul>${kids.map(x => chainHtml(x, seen, d + 1)).join('')}</ul>` : ''}</li>`;
}
function worksTab() {
  const me = G.player, F = Fa(me), T = owned(me), u = upkeepOf(me), my = G.turnF === me && !G.over && !G.busy, can = my;
  const os = ['fil', 'con', 'cad'].includes(G.osub) ? G.osub : 'fil';
  const opt = i => Object.keys(STRUCT).some(k => canQueue(me, k, i)), empty = T.filter(i => !G.q[i].length), busy = T.length - empty.length, free = empty.filter(opt).length;
  const fl = i => { const k = focoOf(i); return `${FOCO[k].ic} ${FOCO[k].n}: +${focoGain(i, k)} de ${FOCO[k].un} por turno`; };
  const tabs = [['fil', '📋 Filas'], ['con', '🔨 Construir'], ['cad', '🌳 Cadeias']];
  let h = `<h4>Obras do império</h4><div class="kpis">${kp('🏗', 'Em obra', busy, `de ${T.length} território(s)`, 'Territórios com alguma obra na fila.')}${kp('🌾', 'Produzindo', empty.length, empty.length ? 'pelo foco' : 'nenhum', 'Territórios sem obra na fila. Nada se perde e nada fica pendente: a produção deles vira o recurso do foco.')}${kp('➕', 'Com obra possível', free, free ? 'se você quiser' : 'nenhum', 'Territórios sem obra na fila onde ainda há algo que dá para construir. Construir é opcional.')}</div>
    <div class="stabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${k === os}" class="${k === os ? 'on' : ''}" data-a="stab" data-g="osub" data-k="${k}">${l}</button>`).join('')}</div>`;
  if (!can) h += `<p class="hint adv">${my ? 'As filas ficam livres assim que a batalha em andamento terminar.' : 'Você pode consultar tudo; para mexer nas filas, espere o seu turno.'}</p>`;
  if (os === 'fil') {
    h += `<p class="hint">A produção ⚒ de cada território avança a obra do topo da fila dele (até ${qMax(me)} na fila). Com a fila vazia, ela vai para o foco da região (comida, ouro, saber, cultura ou estabilidade), sem aviso nem pendência: construir é opcional. Apressar custa ouro; retirar perde o progresso. Manutenção das construções prontas: ${u.b} de ouro por turno.</p>`;
    const fb = i => Object.keys(FOCO).map(k => { const w = focoWhy(me, k); return `<button class="mini ${k === focoOf(i) ? 'on' : ''}" data-a="foco" data-i="${i}" data-k="${k}" aria-pressed="${k === focoOf(i)}" aria-label="${FOCO[k].n}" ${w || !can ? 'disabled' : ''} title="${esc(FOCO[k].n + ': ' + FOCO[k].d + (w ? ' Bloqueado: ' + w + '.' : ''))}">${FOCO[k].ic}${w ? '' : ' +' + focoGain(i, k)}</button>`; }).join('');
    h += [...T.filter(i => G.q[i].length).sort((a, b) => prodOf(b) - prodOf(a)), ...empty].map(i => `<div class="rbox"><h5><button class="lnk" data-a="selObr" data-i="${i}" title="Abrir as obras de ${esc(tname(i))}">${esc(tname(i))}</button> <span class="hint" title="Zonas ${zonesAt(i).length}/${G.lv[i]} · ${G.bld[i].length} construção(ões)">${esc(pName(i))} · ${prodOf(i)} ⚒${occupied(i) ? ' · ocupado' : ''}</span></h5>${G.q[i].length ? qHtml(i) + `<button class="mini" data-a="selObr" data-i="${i}">➕ Escolher obra aqui</button>` : `<p class="hint">Produzindo ${fl(i)}.${opt(i) ? '' : ' Tudo construído por aqui.'}</p><div class="cats fpick" role="group" aria-label="Foco de ${esc(tname(i))}">${fb(i)}</div>${opt(i) ? `<button class="mini" data-a="selObr" data-i="${i}">➕ Construir aqui</button>` : ''}`}</div>`).join('');
  } else if (os === 'con') {
    const by = {}, all = Object.keys(STRUCT).filter(k => !STRUCT[k].air || G.air);
    all.forEach(k => (by[sCat(k)] = by[sCat(k)] || []).push(k));
    const cats = Object.keys(SCAT).filter(c => by[c]); if (!cats.includes(bcat)) bcat = cats[0];
    const where = k => T.filter(i => canQueue(me, k, i)).map(i => { const pr = prodOf(i) + supNet(i, 'prod'), w = G.q[i].reduce((t, x) => t + pCost(me, x.k, i) - x.p, 0) + pCost(me, k, i); return [i, pr ? Math.ceil(w / pr) : Infinity]; }).sort((a, b) => a[1] - b[1]);
    const okN = c => by[c].filter(k => where(k).length).length;
    h += `<p class="hint">Escolha o que construir pela finalidade; cada ficha mostra onde cabe e em quantos turnos fica pronta em cada território.</p><div class="cats">${cats.map(c => `<button class="mini ${c === bcat ? 'on' : ''}" data-a="bcat" data-k="${c}">${SCAT[c][0]} <small>${okN(c)}/${by[c].length}</small></button>`).join('')}</div><p class="hint adv">${esc(SCAT[bcat][1])}</p>`;
    const L = by[bcat].map(k => [k, where(k)]).sort((a, b) => (b[1].length ? 1 : 0) - (a[1].length ? 1 : 0));
    h += L.map(([k, W]) => { const S = STRUCT[k], op = sOpens(k), nd = [].concat(S.need || []);
      return `<div class="fic${W.length ? '' : ' off'}"><div class="fh2"><b>${S.ic || '🏛'} ${esc(sName(k))}</b><span class="hint">${pCost(me, k)} ⚒${S.up ? ` · manutenção ${S.up} 💰 por turno` : ' · sem manutenção'}${S.lg ? ' · legado ' + S.lg : ''} · você tem ${countB(me, k)}</span></div><p>${esc(S.fx || '')}</p>
        <p class="hint">${nd.length ? 'Vem depois de: ' + nd.map(x => esc(sName(x))).join(' ou ') + '. ' : ''}${op.length ? 'Abre caminho para: ' + op.map(x => esc(sName(x))).join(', ') + '.' : ''}</p>
        ${W.length ? `<div class="row">${W.slice(0, 8).map(([i, t]) => `<button class="mini${can ? ' pri' : ''}" data-a="bldAt" data-i="${i}" data-k="${k}" ${can ? '' : 'disabled'} title="Pôr na fila de ${esc(tname(i))}">${esc(tname(i))} · ${isFinite(t) ? t + ' turno(s)' : 'sem produção'}</button>`).join('')}${W.length > 8 ? `<span class="hint">+${W.length - 8} território(s)</span>` : ''}</div>` : `<p class="hint">🔒 ${reqText(k) || 'Não cabe em nenhum território seu agora.'}</p>`}</div>`; }).join('');
  } else {
    const roots = Object.keys(STRUCT).filter(k => !STRUCT[k].need && (!STRUCT[k].air || G.air) && sOpens(k).length), by = {};
    roots.forEach(k => (by[sCat(k)] = by[sCat(k)] || []).push(k));
    h += `<p class="hint">Cada cadeia começa numa obra base e segue para as que dependem dela no mesmo território. <span class="cn has">✓ você tem</span> <span class="cn can">● pode construir</span> <span class="cn no">🔒 falta algo</span></p>`;
    h += Object.keys(SCAT).filter(c => by[c]).map((c, n) => `<details class="rdet"${n ? '' : ' open'}><summary>${SCAT[c][0]} <span class="hint">${by[c].length} cadeia(s)</span></summary><ul class="chain">${by[c].map(k => chainHtml(k, new Set([k]), 0)).join('')}</ul></details>`).join('');
    h += `<p class="hint"><button class="mini" data-a="catalog">Catálogo completo</button> lista também as obras sem cadeia.</p>`;
  }
  return h;
}
function tradeModal() {
  const me = G.player, F = Fa(me), [p, q] = has(me, 'com') ? [3, 2] : [2, 1], ks = Object.keys(RES);
  const btns = ks.flatMap(a => ks.filter(b => b !== a).map(b => `<button class="mini" data-a="trd" data-x="${a}" data-y="${b}" ${F[a] >= p ? '' : 'disabled'}>${p}${RES[a][0]} → ${q}${RES[b][0]}</button>`)).join('');
  modal(`<h2>Comércio</h2><p class="hint">Troque à vontade neste turno. Você tem ${F.gold} 💰 · ${F.sci} 🔬 · ${F.pre} ⭐</p><div class="row">${btns}</div>`, [['Fechar']]);
}
function addAll() { const F = Fa(G.player); if (G.sel == null || G.own[G.sel] !== G.player) return toast('Selecione um território seu.'); G.tr[G.sel] += F.reinf; F.reinf = 0; render(); }
function useCard(h) {
  if (G.turnF !== G.player || G.busy) return;
  const c = Fa(G.player).cards[h];
  if (G.card && G.card.h === h) { G.card = null; return render(); }
  const need = cardNeeds(c.k);
  if (need) { G.card = { h }; G.mode = null; toast({ 12: 'Clique num território seu com obra na fila.', 19: 'Clique num território seu para receber a estrada.', 22: 'Clique no território seu que recebe os mercenários.' }[c.k] || { faith: 'Clique num território sem a sua fé, vizinho de onde ela já está.', own: 'Clique num território seu.', two: 'Clique no território de origem.', adj: 'Clique num inimigo vizinho.', turn: 'Clique num inimigo vizinho com até 3 tropas.' }[need] || 'Clique num território da facção alvo.'); return render(); }
  if (!playCard(G.player, h)) toast(c.k === 0 ? 'Use na fase de Reforços.' : cardWhy || 'Não dá para usar agora.');
  render();
}
function dipl(o, act) {
  const me = G.player;
  if (G.turnF !== me || G.busy) return;
  if (act === 'pro') {
    if ((G.cool[o] || 0) > G.round) return;
    G.cool[o] = G.round + 3;
    const e = propose(me, o, 'truce'); if (!e) { log(me, `${fname(o)} aceita a trégua.`); toast(`${fname(o)} aceitou a trégua.`); }
    else { log(me, `${fname(o)} recusa a trégua.`); toast(e); }
  } else if (act === 'brk') { G.confirmBrk = o; }
  else if (act === 'ok') { G.truce.delete(tk(me, o)); Fa(me).stab = Math.max(0, Fa(me).stab - 15); betray(me, o); G.confirmBrk = null; log(me, `Você rompe a trégua com ${fname(o)} (−15 de estabilidade).`); }
  else G.confirmBrk = null;
  render();
}

// ---------- painel de batalha ----------
const bt = () => $('#battle');
function hideBattle() { bt().hidden = true; G && (G.tgt = null); }
function placeB(j) { const b = bt(); b.hidden = false; const r = B[j].getBoundingClientRect(), w = $('#mapw').getBoundingClientRect(); b.classList.toggle('top', r.top + r.height / 2 > w.top + w.height * .55); }
const dieH = (v, cls) => `<span class="die ${cls}">${v}</span>`;
const diceRows = r => `<div class="dice"><div>${r.R.map((v, k) => dieH(v, 'att' + (r.res[k] === false ? ' lost' : ''))).join('')}</div><div>${r.D.map((v, k) => dieH(v, 'def' + (r.res[k] === true ? ' lost' : ''))).join('')}</div></div>`;
function showDice(i, j, r, ai) {
  const a = G.own[i], d = G.own[j], b = bt(); placeB(j);
  b.innerHTML = `<div class="bh"><b style="color:${lc(Fa(a).c)}">${esc(tname(i))}</b> <span>${G.tr[i]}</span> ⚔ <b style="color:${lc(Fa(d).c)}">${esc(tname(j))}</b> <span>${Math.max(0, G.tr[j])}</span></div>${diceRows(r)}
  <p class="bm">${ai ? esc(fname(a)) + ' ataca você. ' : ''}Ataque perde ${r.al}, defesa perde ${r.dl}.${r.won ? ' Território conquistado!' : ''}</p>`;
}
function showAir(f, j, r, ai) {
  if (!r) return; const b = bt(); placeB(j);
  b.innerHTML = `<div class="bh">✈ ${esc(G.air.n)} de <b style="color:${lc(Fa(f).c)}">${esc(fname(f))}</b> sobre <b>${esc(tname(j))}</b> <span>${G.tr[j]}</span></div>
  <div class="dice"><div>${[r.aa, ...(r.ic || [])].map(x => dieH(x, 'def' + (x >= G.air.aa ? '' : ' lost'))).join('')}</div><div>${r.down || r.k === 'apo' ? '' : dieH(r.hit, 'att' + (r.kill ? '' : ' lost'))}</div></div>
  <p class="bm">${AIRM[r.k || 'bom'][0]}. Antiaéreo ${r.aa}${r.ic && r.ic.length ? ' e interceptação ' + r.ic.join(', ') : ''}${r.down ? ': avião abatido.' : ` (abate com ${G.air.aa}+). ${r.k === 'apo' ? '' : `Ataque ${r.hit}: `}${r.kill ? r.fx + '.' : `errou (precisa de ${airHitT(r.I)}+).`}`}${ai ? '' : ` Restam ${Fa(f).planes} aviões.`}</p>${ai ? '' : '<div class="bb"><button data-a="bclose">Fechar</button></div>'}`;
}
function showBattlePanel(last) {
  const i = G.sel, j = G.tgt, b = bt(); placeB(j);
  const [ad, dd] = diceFor(i, j), d = G.own[j], me = Fa(G.player);
  const notes = [isSea(i, j) ? 'desembarque pelo mar' + (seaSup(i, j) < 0 ? ': a frota do defensor é maior (+1 na defesa)' : seaSup(i, j) >= 2 ? ': sua frota domina o mar' : '') : '', TERR[G.ter[j]].n.toLowerCase(), defBonus(j) ? `defesa +${defBonus(j)} no maior dado` : '', TERR[G.ter[j]].def === 'w' ? 'pântano: 1 dado a menos' : '', TERR[G.ter[j]].def === 'm' ? 'montanha: empate é da defesa' : '', me.ofs ? 'ofensiva +1' : ''].filter(Boolean).join(' · ');
  b.innerHTML = `<div class="bh"><b style="color:${lc(me.c)}">${esc(tname(i))}</b> <span>${G.tr[i]}</span> ⚔ <b style="color:${lc(Fa(d).c)}">${esc(tname(j))}</b> <span>${G.tr[j]}</span></div>
  ${last ? diceRows(last) : `<div class="dice"><div>${'<span class="die att ghost">?</span>'.repeat(ad)}</div><div>${'<span class="die def ghost">?</span>'.repeat(dd)}</div></div>`}
  <p class="bm">${last ? `Você perde ${last.al}, defesa perde ${last.dl}. ` : ''}${ad} contra ${dd} dados${notes ? ' · ' + notes : ''}. <b>Chance de vencer atacando até o fim: ${Math.round(100 * odds(i, j))}%</b>${oddsLeft ? `; vencendo, sobram em média ${Math.round(oddsLeft)} das suas ${G.tr[i]} tropas` : ''}. Empate fica com a defesa${me.ab === 'tatico' ? ', exceto para você (Gênio Tático)' : ''}.${blitzCost(G.player) ? ` <b class="warn">Se vencer: −${blitzCost(G.player)} de estabilidade e 1 tropa (desgaste da blitz).</b>` : ''}</p>
  ${ad < 3 && G.tr[i] > 1 ? `<div class="dwhy"><b>Você rola ${ad} de 3 dados.</b><ul>${diceWhy(i, j).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
  <div class="bb"><button class="pri" data-a="roll1" ${G.tr[i] < 2 ? 'disabled' : ''}>Atacar 1x</button><button data-a="blitz" ${G.tr[i] < 2 ? 'disabled' : ''}>Atacar até o fim</button><button data-a="bclose">Recuar</button></div>`;
}
async function doRoll(blitz) {
  if (G.busy || G.tgt == null) return; G.busy = true;
  const g = G, i = G.sel, j = G.tgt, d = G.own[j]; let r;
  warOn(G.player); useSea(G.player, i, j);
  const ad0 = diceFor(i, j)[0]; // v50: o ataque até o fim para quando os dados caem, para você decidir se segue
  do {
    if (r && diceFor(i, j)[0] < ad0) break;
    if (!G.fast) { for (let k = 0; k < 3; k++) { const [a, b] = diceFor(i, j); showDice(i, j, { R: Array.from({ length: a }, d6), D: Array.from({ length: b }, d6), res: [], al: '…', dl: '…' }); await sleep(blitz ? 35 : 70); if (G !== g) return; } }
    r = roll(i, j);
  } while (blitz && !r.won && G.tr[i] > 1);
  G.busy = false;
  if (r.won) showConquer(i, j, r, d);
  else { showBattlePanel(r); if (G.tr[i] < 2) bt().querySelector('.bm').textContent += ' Sem tropas para continuar.'; else if (blitz) bt().querySelector('.bm').insertAdjacentHTML('beforeend', ' <b class="warn">O ataque parou porque seus dados caíram. Veja o motivo abaixo e decida se continua ou recua.</b>'); }
  renderMap(); renderSide();
}
function showConquer(i, j, r, d) {
  const max = Math.min(r.ad, G.tr[i] - 1), b = bt();
  b.innerHTML = `<div class="bh">Conquistado: <b>${esc(tname(j))}</b></div>${diceRows(r)}
  <label class="mv">Mover tropas (até ${r.ad}, os dados da vitória): <input type="range" id="mvR" min="1" max="${max}" value="${max}"> <b id="mvN">${max}</b></label>
  <div class="bb"><button class="pri" data-a="occupy">Ocupar</button></div>`;
  G.pend = { i, j, d };
  if (max === 1) $('#mvR').disabled = true;
}
function occupy() {
  const { i, j, d } = G.pend, n = +$('#mvR').value; G.pend = null;
  log(G.player, `Você conquista ${tname(j)}${real(d) ? ' de ' + fname(d) : ''}.`);
  conquer(i, j, n); hideBattle(); G.sel = j; render();
}
function showMovePanel() {
  const i = G.sel, j = G.tgt, b = bt(), max = G.mv[i]; placeB(j);
  b.innerHTML = `<div class="bh">Remanejar de <b>${esc(tname(i))}</b> para <b>${esc(tname(j))}</b>${isSea(i, j) ? ' (pelo mar)' : ''}</div>
  <label class="mv">Tropas: <input type="range" id="mvR" min="1" max="${max}" value="${max}"> <b id="mvN">${max}</b></label>
  <div class="bb"><button class="pri" data-a="move">Mover</button><button data-a="bclose">Cancelar</button></div>`;
}
function doMove() {
  const n = +$('#mvR').value, i = G.sel, j = G.tgt;
  useSea(G.player, i, j); G.tr[i] -= n; G.tr[j] += n; G.mv[i] -= n;
  log(G.player, `Você move ${n} tropa(s) de ${tname(i)} para ${tname(j)}.`); hideBattle(); G.sel = G.mv[i] > 0 ? i : null; render();
}

// ---------- painel lateral ----------
function bar(v) { const c = v < 15 ? 'var(--bad)' : v < 35 ? 'var(--warn)' : 'var(--good)'; return `<span class="bar"><i style="width:${v}%;background:${c}"></i></span><b>${Math.round(v)}</b>`; }
function render() {
  if (!G) return;
  const P = G.player && Fa(G.player); // v62: com reforços por distribuir a etapa é Reforços; sem eles, Ataques (até o jogador remanejar)
  if (P && G.turnF === G.player && !G.auto && !G.over && G.phase !== 'mov') G.phase = P.reinf > 0 ? 'ref' : 'atk';
  renderMap(); renderSide();
}
// v50 (C-300): para que serve cada construção. Finalidade, conselho de quando vale a pena e o que ela abre
const SCAT = {
  zona: ['🗺 Zonas de recurso', 'Comece por aqui. A zona ocupa uma vaga do território (aldeia 1, vila 2, cidade 3, metrópole 4), explora as jazidas dele e abre a cadeia de construções dela. Escolha a que casa com o terreno e as jazidas.'],
  food: ['🌾 Comida e crescimento', 'Sobra de comida faz o território crescer de porte, e cada porte abre mais uma vaga de zona e rende mais. Sem comida, ele encolhe.'],
  prod: ['⚒ Produção', 'A produção do território avança a obra do topo da fila. Vale mais onde você ainda vai construir muito: ponha cedo.'],
  gold: ['💰 Ouro e comércio', 'Ouro paga soldo, manutenção, recrutas e obras apressadas. Mercado, porto e banco também dão 1 vaga de rota comercial cada.'],
  sci: ['🔬 Saber', 'O saber de todos os territórios vai para a pesquisa em andamento. Mais saber, tecnologias mais cedo.'],
  stab: ['⚖ Estabilidade e prestígio', 'Estabilidade segura revoltas e o cansaço de guerra. Prestígio paga influência, agitadores e diplomacia.'],
  war: ['⚔ Guerra e defesa', 'Defesas valem na fronteira, onde o inimigo chega. Quartel, depósito de suprimentos e porto perto da frente mantêm o suprimento: sem eles, seus ataques perdem 1 dado.'],
  log: ['🛣 Estradas e mar', 'Estrada liga o território à rede de bens (os bens ligados liberam obras em todo o império) e deixa as tropas andarem mais longe no remanejamento. Porto e estaleiro dão travessias marítimas.'],
  city: ['🏘 Cidade', 'Obras que deixam o território passar de porte ou evitam perdas.'],
  won: ['🏛 Maravilhas', 'Só existe uma de cada no mundo: quem termina primeiro fica com ela. São caras; comece cedo, num território de produção alta.'],
};
function sCat(k) {
  const S = STRUCT[k], y = S.y || {};
  if (S.ww || S.wonder) return 'won';
  if (S.road || S.nav || S.z === 'por' || k === 'est' || k === 'pav' || k === 'stl') return 'log';
  if (S.def || S.defMin || S.tie || S.atk || S.rf || S.air || S.z === 'mil' || ['for', 'pal', 'cas', 'fab', 'bkr', 'ars', 'pov', 'har', 'acm', 'dps', 'btc', 'hml', 'hng', 'ccm', 'cmn'].includes(k)) return 'war';
  if (['agr', 'pec', 'pes', 'flo', 'min'].includes(S.z)) return 'zona';
  if (y.sci) return 'sci';
  if (y.gold > 0) return 'gold';
  if (y.food) return 'food';
  if (y.prod) return 'prod';
  if (y.stab || y.pre || S.z === 'rel') return 'stab';
  return 'city';
}
const sOpens = k => Object.keys(STRUCT).filter(x => [].concat(STRUCT[x].need || []).includes(k));
// ficha de uma construção para o território i (ou geral, sem i)
function sFicha(k, i) {
  const me = G.player, S = STRUCT[k], c = pCost(me, k, i), pr = i != null ? prodOf(i) + supNet(i, 'prod') : 0, wait = i != null ? G.q[i].reduce((t, x) => t + pCost(me, x.k, i) - x.p, 0) : 0;
  const eta = i != null ? (pr ? Math.ceil((wait + c) / pr) + ' turno(s)' : 'parada: sem produção') : '', op = sOpens(k);
  if (i != null) return `<details class="fic fold"><summary><span class="fh2"><b>${S.ic || '🏛'} ${esc(sName(k))}</b><span class="hint">${c} ⚒${eta ? ' · ' + eta : ''}${S.up ? ` · ${S.up} 💰 por turno` : ''}</span></span><button class="mini pri" data-a="bldAt" data-i="${i}" data-k="${k}">Construir</button><span class="fx1">${esc(S.fx || '')}</span></summary>
    <p>${esc(S.fx || '')}</p><p class="hint">${S.up ? `Manutenção de ${S.up} 💰 por turno.` : 'Sem manutenção.'}${S.lg ? ` Legado ${S.lg}.` : ''}${op.length ? ` Abre caminho para: ${op.map(x => esc(sName(x))).join(', ')}.` : ''}</p></details>`;
  return `<div class="fic"><div class="fh2"><b>${S.ic || '🏛'} ${esc(sName(k))}</b><span class="hint">${c} ⚒${eta ? ' · ' + eta : ''}${S.up ? ` · manutenção ${S.up} 💰 por turno` : ' · sem manutenção'}${S.lg ? ' · legado ' + S.lg : ''}</span></div>
    <p>${esc(S.fx || '')}</p>${op.length ? `<p class="hint">Abre caminho para: ${op.map(x => esc(sName(x))).join(', ')}.</p>` : ''}
    ${i != null ? `<button class="mini pri" data-a="bldAt" data-i="${i}" data-k="${k}">Construir</button>` : ''}</div>`;
}
// construções que já existem no território (qualquer dono)
function bldList(i) {
  const B = G.bld[i];
  return `<div class="rbox"><h5>Construções <span class="hint">${B.length}</span></h5>${B.length ? `<ul class="bl">${B.map(k => `<li class="${nb(i, k) ? '' : 'off'}"><b>${STRUCT[k].ic || '🏛'} ${esc(sName(k))}</b> <span class="hint">${esc(STRUCT[k].fx || '')}${nb(i, k) ? '' : ' Desativada: sem ouro para a manutenção.'}</span></li>`).join('')}</ul>` : '<p class="hint">Nenhuma construção aqui ainda.</p>'}</div>`;
}
// v50 (UI-15): ações rápidas de tropas, sempre à vista no topo da aba Região
function quickActs(i) {
  const me = G.player, F = Fa(me);
  if (G.own[i] !== me || G.over || G.turnF !== me || G.busy) return '';
  const tc = troopCost(me);
  return (F.reinf ? `<div class="row qa"><button class="mini pri" data-a="put1" data-i="${i}">+1 tropa aqui</button></div>` : '') +
    (G.phase === 'mov' ? `<p class="hint qa">Pode mover ${G.mv[i] || 0} tropa(s): use Mover na lista de fronteiras.</p>` : '') +
    `<div class="row qa">${canRecruitAt(me, i) ? `<button class="mini" data-a="recAt" data-i="${i}" ${F.gold < tc ? 'disabled' : ''} title="${F.gold < tc ? `Falta ouro: custa ${tc} e você tem ${F.gold}.` : 'A tropa chega aqui no início do seu próximo turno.'}">🪖 Recrutar 1 tropa · ${tc}💰</button>` : `<span class="hint" title="Construa um ${sName('qua')} aqui para recrutar na frente.">Recruta-se na capital ou onde houver ${sName('qua')}.</span>`}</div>`;
}
// v50 (UI-15, C-300): sub-aba Obras. Fila, o que já existe e o que dá para construir, agrupado por finalidade
let bcat = null;
function regionActs(i) {
  const me = G.player;
  if (G.own[i] !== me) return '';
  const can = !G.over && G.turnF === me && !G.busy;
  let h = `<div class="rbox"><h5>Fila de obras <span class="hint">${G.q[i].length}/${qMax(me)} · ${prodOf(i)} ⚒ por turno</span></h5>${qHtml(i)}</div>`;
  if (!can) return h + focoBox(i) + bldList(i);
  const ks = Object.keys(STRUCT).filter(k => canQueue(me, k, i)), full = G.q[i].length >= qMax(me), by = {};
  ks.forEach(k => (by[sCat(k)] = by[sCat(k)] || []).push(k));
  if (!ks.length && !full) return h + focoBox(i) + bldList(i) + `<p class="hint">✓ Nada a construir aqui agora: a produção segue o foco acima. Uma obra nova aparece aqui quando uma tecnologia, uma zona ou outra construção a liberar. <button class="mini" data-a="catalog">Catálogo completo</button></p>`;
  const cats = Object.keys(SCAT).filter(c => by[c]); if (!cats.includes(bcat)) bcat = cats[0];
  h += `<div class="rbox"><h5>Construir aqui <span class="hint">${full ? 'fila cheia' : ks.length + ' opção(ões)'}</span></h5>${ks.length ? `<div class="cats">${cats.map(c => `<button class="mini ${c === bcat ? 'on' : ''}" data-a="bcat" data-k="${c}">${SCAT[c][0]} <small>${by[c].length}</small></button>`).join('')}</div>
    <p class="hint adv">${esc(SCAT[bcat][1])}</p>${by[bcat].map(k => sFicha(k, i)).join('')}` : `<p class="hint">${full ? 'A fila desta região está cheia: espere uma obra terminar ou retire uma.' : 'Nenhuma obra cabe aqui agora.'}</p>`}
    <p class="hint"><button class="mini" data-a="catalog">Catálogo completo</button> mostra também as bloqueadas e o que falta para cada uma.</p></div>`;
  return h + focoBox(i) + bldList(i);
}
// v49 (UI-16): fronteiras da região selecionada, com o que dá para fazer em cada uma
function bordersHtml(i) {
  const me = G.player, o = G.own[i], my = G.turnF === me && !G.busy && !G.over;
  const nbs = G.AZ[i].filter(j => G.own[j] !== 'off');
  if (o === 'off' || !nbs.length) return '';
  const A = (src, dst, lab) => { const w = atkWhy(me, src, dst, true), bk = brk(me, G.own[dst]); return `<button class="mini ${w ? '' : 'bad'}" data-a="atkFrom" data-i="${src}" data-j="${dst}" ${w ? 'disabled' : ''} title="${esc(w || (bk ? `Atacar rompe a ${bk}: o jogo mostra as consequências antes de confirmar.` : `Atacar ${tname(dst)} com as tropas de ${tname(src)}.`))}">⚔ ${lab}${bk ? ` (rompe a ${bk})` : ''}</button>${w ? `<span class="hint why">${esc(w)}</span>` : ''}${G.tr[src] > 1 && hostile(me, dst) ? (pc => `<span class="pct ${pc >= 70 ? 'ok' : pc >= 40 ? 'warn' : 'bad'}" title="Chance de vencer atacando até o fim, com os bônus de dado dos dois lados.">${pc}%</span>`)(Math.round(100 * odds(src, dst))) : ''}`; };
  const I = j => { const w = inflWhy(me, j); return `<button class="mini" data-a="inflAt" data-i="${j}" ${w ? 'disabled' : ''} title="${esc(w || 'Anexa sem lutar; fica com metade das tropas.')}">⭐ Influenciar · ${inflCost(me, j)}</button>`; };
  const rows = nbs.map(j => {
    const d = G.own[j], D = Fa(d), rel = d === me ? 'seu' : !real(d) ? (d === 'reb' ? 'rebelde' : 'neutro') : allied(me, d) ? 'aliado' : peace(me, d) ? 'trégua' : 'inimigo';
    let b = '';
    if (my) {
      if (o === me && d !== me && (rel === 'inimigo' || rel === 'neutro' || rel === 'rebelde' || brk(me, d))) b += A(i, j, 'Atacar');
      if (o === me && (d === 'neu' || d === 'reb')) b += I(j);
      if (o === me && real(d) && hostile(me, j) && G.tr[j] > 1) { const rk = Math.round(100 * odds(j, i)); if (rk >= 30) b += `<span class="pct ${rk >= 50 ? 'bad' : 'warn'}" title="Chance de ${esc(tname(j))} tomar ${esc(tname(i))} se atacar até o fim.">risco ${rk}%</span>`; }
      if (o === me && d === me && G.phase === 'mov') { const ok = (G.mv[i] || 0) > 0 && moveDests(me, i).includes(j) && seaOk(me, i, j); b += `<button class="mini" data-a="mvFrom" data-i="${i}" data-j="${j}" ${ok ? '' : 'disabled'} title="${ok ? 'Mover tropas para lá.' : 'Sem tropas livres ou sem caminho.'}">➜ Mover</button>`; }
      if (o !== me && d === me && (hostile(me, i) || brk(me, o))) b += A(j, i, 'Atacar daqui');
    }
    return `<li><button class="lnk" data-a="sel" data-i="${j}" title="Selecionar ${esc(tname(j))}"><i class="dot" style="background:${D.c}"></i>${esc(tname(j))}</button><span class="hint">${isSea(i, j) ? `<span title="Travessia pelo mar: gasta 1 travessia da frota por turno (restam ${Fa(me).navLeft}). Desembarque rola no máximo 2 dados sem porto na origem, navegação ou frota dominante. Frota maior que a sua dá +1 à defesa.">⚓ por mar</span> · ` : ''}🪖 ${G.tr[j]} · ${rel}${csOf(j) ? ' · cidade-estado' : ''}</span><span class="bt">${b}</span></li>`;
  }).join('');
  let top = '';
  if (my && o !== me && (o === 'neu' || o === 'reb')) top = `<div class="row">${I(i)}${inflWhy(me, i) ? `<span class="hint">${esc(inflWhy(me, i))}</span>` : ''}</div>`;
  return `<div class="rbox"><h5>Fronteiras <span class="hint">${nbs.length} vizinho(s)${o === me ? '' : ' · ' + nbs.filter(j => G.own[j] === me).length + ' seu(s)'}</span></h5>${top}<ul class="nbl">${rows}</ul></div>`;
}
function renderSide() {
  const me = G.player, F = Fa(me), cur = G.turnF, CF = cur && Fa(cur), my = cur === me && !G.over;
  $('#round').title = `A partida acaba na rodada ${G.rounds}. Objetivo e legado valem a partir da rodada ${minWin()}.`;
  $('#round').textContent = `Rodada ${Math.min(G.round, G.rounds)}/${G.rounds} · ${G.len.n}${G.sc.civ ? ' · ' + civYear() : ''}${G.sc.seasons ? ' · ' + season().ic + ' ' + season().n : ''}`;
  $('#turn').innerHTML = CF ? `<i class="dot" style="background:${CF.c}"></i>${my ? 'Seu turno' : esc(CF.n)} · ${PHASE[G.phase]}` : '';
  // v44: quadro do império. Identidade, seis indicadores com variação, atalhos para os painéis, pesquisa, objetivo e alertas.
  const inc = income(me), u = upkeepOf(me), net = inc.gold - u.b - u.t, rt = F.res && TK[F.res], hp = hap(me), sg = v => (v >= 0 ? '+' : '') + v;
  const al = [F.stab < 15 ? 'Crise: reforços pela metade e risco alto de revolta.' : F.stab < 35 ? 'Instável: províncias podem se rebelar no início do turno.' : '', F.ww >= 3 ? `Cansaço de guerra ${F.ww}: −${Math.floor(F.ww / 5)} de estabilidade por turno.` : '', hp < 0 ? 'Povo infeliz: −10% de ouro e saber.' : '', net < 0 && F.gold + net < 0 ? 'O ouro não cobre a manutenção: construções serão desativadas.' : ''].filter(Boolean);
  // v50 (UI-15): sub-abas. Cada função do painel tem o seu lugar, uma de cada vez
  const isub = ['acoes', 'obj', 'facs', 'cron'].includes(G.isub) ? G.isub : 'acoes', adv = advice();
  const stabs = (grp, cur, items) => `<div class="stabs" role="tablist">${items.map(([k, lab]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? 'on' : ''}" data-a="stab" data-g="${grp}" data-k="${k}">${lab}</button>`).join('')}</div>`;
  const nv = (a, ic, lab, k, dot) => `<button class="mini" data-a="${a}" title="${lab} (atalho ${k})">${ic} ${lab}${dot ? ' •' : ''}</button>`;
  const rc = (ic, lab, v, d, tip, cls = '') => `<span class="rc ${cls}" tabindex="0" title="${esc(tip)}" aria-label="${lab} ${v}${d != null ? ', ' + String(d).replace(/<[^>]+>/g, '') : ''}">${ic}<small>${lab}</small><b>${v}</b>${d != null ? `<i class="${String(d).startsWith('−') || String(d).startsWith('-') ? 'neg' : ''}">${d}</i>` : ''}</span>`;
  const idn = `<div class="fh" style="--fc:${F.c}"><div><h3>${esc(F.n)}</h3><p>${esc(F.L)} · <span title="${esc(ABIL[F.ab][1])}">${ABIL[F.ab][0]}</span> · ${esc(GOV[gov(me)].n)}${anar(me) ? ' (anarquia)' : ''}</p></div></div>
    <details class="pw"><summary>Poderes do líder</summary><p class="ab">${esc(ABIL[F.ab][1])}</p>${F.fx && F.fx.length ? `<p class="ab pw">⚜ ${esc(ldText(F.fx))}.</p>` : ''}</details>`;
  // v74 (UI-39): os indicadores ficam no topo, sempre à vista; o painel lateral abre só quando o jogador pede
  $('#res').innerHTML = `
      ${rc('💰', 'Ouro', F.gold, sg(net), `Ouro: tropas, apressar obras e manutenção. Por turno: +${inc.gold} de renda (rotas +${routeGold(me)}), −${u.b} de construções, −${u.t} de soldo.`, net < 0 ? 'warn' : '')}
      ${rc('🔬', 'Saber', F.sci, '+' + inc.sci, `Saber: vai para a pesquisa em andamento${rt ? ' (' + tName(rt.k) + ', custa ' + techCost(rt, me) + ')' : ''}.`)}
      ${rc('⭐', 'Prestígio', F.pre, '+' + inc.pre, 'Prestígio: paga influência, agitadores e diplomacia.')}
      ${rc('⚖', 'Estabilidade', Math.round(F.stab), F.ww >= 3 ? 'cansaço ' + F.ww : null, 'Estabilidade 0–100. Abaixo de 35 províncias podem se rebelar; abaixo de 15 os reforços caem pela metade. Sobe com festas, templos e paz; desce com impostos, cansaço de guerra, agitadores e conquistas em excesso.', F.stab < 15 ? 'bad' : F.stab < 35 ? 'warn' : '')}
      ${rc('🙂', 'Felicidade', hp, `🎭 ${F.cu} (+${cultureInc(me)})`, 'Felicidade: luxos, templos, arenas, teatros e festas sobem; cidades grandes, cansaço de guerra e impostos descem. Abaixo de 0: −10% de ouro e saber; abaixo de −10: perde estabilidade. Abaixo: cultura acumulada e por turno.' + (G.sc.civ ? (c => ` Classes: ${c.cam} camponeses, ${c.art} artesãos, ${c.mer} mercadores, ${c.eru} eruditos.`)(classes(me)) : ''), hp < 0 ? 'warn' : '')}
      ${G.sc.oil ? rc('🛢', 'Petróleo', oilP(), oilN(me) + ' campo(s)', `Preço do petróleo (1 a 4): cada campo seu, fora de ocupação, rende o preço em ouro por turno. Choques mudam o preço por um tempo.${G.sc.oil.dep.includes(me) ? ' Você depende de petróleo: com menos de 2 campos e preço 3 ou mais, perde 1 de estabilidade por turno.' : ''}`, G.sc.oil.dep.includes(me) && oilN(me) < 2 && oilP() >= 3 ? 'warn' : '') : ''}
      ${G.sc.dry ? rc('💧', 'Seca', dryLv(), 'nível', `Nível da seca (1 a 4, sobe com o tempo): cada território seu sem rio perde essa comida por turno, o dobro no deserto e a metade com celeiro, poço, açude ou reservatório. Sem estoque, perde população.`, dryLv() >= 3 ? 'warn' : '') : ''}
      ${rc('🏛', 'Legado', legacy(me), 'meta ' + legWin(), `Legado: 2 por tecnologia, 1 por construção, 5 pela Maravilha. ${legWin()} vence a partir da rodada ${minWin()}.`)}
`;
  $('#me').innerHTML = `${al.length ? `<div class="alert">${al.map(esc).join('<br>')}</div>` : ''}
    ${stabs('isub', isub, [['acoes', '⏳ Turno'], ['obj', '🎯 Objetivo'], ['facs', '👥 Facções'], ['cron', '📜 Crônica']])}
    <div class="is-obj">${idn}<div class="obj"><b>Objetivo</b> ${esc(objText(F))}${facFaith(me) ? ` <span class="hint">· fé ${esc(G.faiths[facFaith(me)].n)}</span>` : ''}<ul>${objLines(me).map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(t)}</li>`).join('')}</ul></div>${news().length ? '<div class="news"><b>Notícias</b><ul>' + news().map(l => '<li>' + esc(l[1]) + '</li>').join('') + '</ul></div>' : ''}</div><div class="is-acoes">${reportHtml()}${advisorHtml(adv)}${guideHtml()}</div>`;
  const forces = `<p class="forces" title="Cada travessia leva um ataque ou um remanejamento pelo mar neste turno. Ganha-se 1 por ${sName('por')}, mais as de navegação e estaleiros. Frota 2 acima da do defensor: desembarque com 3 dados. Frota menor que a dele: ele defende com +1.">${G.nvM === 'esq' ? `⚓ Esquadras: ${sqTot(me)} de ${navOf(me)} navio(s) <button class="mini" data-a="frota">Frota</button>` : `⚓ Frota: ${my ? F.navLeft : navOf(me)} travessia(s)`}${G.air ? ` · ✈ ${esc(G.air.n)}: ${my ? F.planes : planesOf(me)}` : ''}</p>`;
  // v62 (UI-37): as etapas do turno ficam na barra inferior (#actbar, dentro de #cmd); o painel mostra os detalhes da etapa atual
  let ph = '';
  const K = ' title="Atalho: Enter"', repN = my && G.rep && G.rep.r === G.round ? ['lost', 'vs', 'won', 'mine', 'world'].reduce((s, k) => s + G.rep[k].length, 0) : 0, advl = (repN ? ` <button class="lnk warn" data-a="advgo" title="O que mudou desde o seu último turno. Abre o painel do turno.">📜 ${repN} novidade(s)</button>` : '') + (adv.length && my ? ` <button class="lnk warn" data-a="advgo" title="${esc(adv.map(x => x.t).join(' '))}">⚠ ${adv.length} pendência(s)</button>` : '');
  const bar = (hint, btns) => `<div id="actbar" class="cturn" role="region" aria-label="Etapas do turno"><span class="cth">${hint}</span>${btns ? `<span class="tsr">${btns}<!--mx--></span>` : ''}</div>`;
  if (G.over) { ph = `<p>Partida encerrada.</p>`; cmdTurn = bar('Partida encerrada', ''); cmdEnd = `<button class="cb cend" data-a="menu"${K}><span class="ci">🏁</span><span>Novo jogo</span><small class="cs">partida encerrada</small></button>`; }
  else if (!my) { ph = `<p class="hint">Aguardando ${esc(CF ? CF.n : '')}…</p>${forces}`; cmdTurn = bar(`<i class="dot" style="background:${CF ? CF.c : '#888'}"></i>Vez de ${esc(CF ? CF.n : '')}…`, ''); cmdEnd = `<button class="cb cend" data-a="end" aria-disabled="true" title="Vez de ${esc(CF ? CF.n : '')}"><span class="ci">⏳</span><span>Aguarde</span><small class="cs">vez de ${esc(CF ? CF.n : '')}</small></button>`; }
  else {
    const need = F.reinf > 0, mov = G.phase === 'mov', left = mov ? G.mv.reduce((s, v) => s + (v || 0), 0) : 0;
    let hint;
    if (need) {
      const ri = reinfOf(me);
      ph = `<h4>1 · Distribuir reforços: <b class="big">${F.reinf}</b> tropas</h4><p class="hint">Clique nos seus territórios para pôr 1 tropa por clique. É a única etapa obrigatória: sem ela não dá para atacar, remanejar nem encerrar o turno. Obras, pesquisa, governo, diplomacia e comércio já estão liberados.</p>
      <p class="parts">${ri.parts.map(([n, v]) => `${esc(n)}${v ? (v > 0 ? ' +' : ' ') + v : ''}`).join(' · ')}</p>
      <p class="parts">Produção deste turno: +${inc.gold} 💰 · +${inc.sci} 🔬 · +${inc.pre} ⭐</p>
      <p class="hint">Para pôr tudo num lugar só, selecione o território e use Todas em, na barra de baixo.</p>${forces}`;
      hint = `<b>Distribua ${F.reinf} tropa${F.reinf > 1 ? 's' : ''}:</b> toque nos seus territórios.${G.sel != null && G.own[G.sel] === me ? ` <button class="mini" data-a="all" title="Põe de uma vez todos os reforços que faltam no território selecionado.">Todas em ${esc(tname(G.sel))}</button>` : ' O resto do império já pode ser cuidado.'}`;
    } else if (mov) {
      ph = `<h4>3 · Remanejar</h4><p class="hint">Cada tropa sobrando anda uma vez para um território seu vizinho. Pode dividir entre vizinhos; 1 tropa fica sempre. Restam ${left} tropa(s) para mover. Os ataques deste turno terminaram; obras, pesquisa e governo continuam liberados.</p>${forces}`;
      hint = `<b>Remanejar:</b> clique num território seu e num vizinho seu (${left} tropa${left === 1 ? '' : 's'} podem andar).`;
    } else {
      // frentes abertas: o melhor ataque disponível contra cada vizinho, com a chance de vencer
      const best = {};
      if (G.tab === 'imp') for (const i of owned(me)) if (G.tr[i] > 1) for (const j of G.AZ[i]) if (hostile(me, j) && !atkWhy(me, i, j, true)) { const p = odds(i, j); if (!best[j] || p > best[j][1]) best[j] = [i, p]; }
      const fr = Object.entries(best).map(([j, [i, p]]) => [i, +j, p]).sort((a, b) => b[2] - a[2]).slice(0, 6);
      const none = G.round <= openR() ? `Nas primeiras rodadas as capitais estão protegidas (até a rodada ${openR()}); vizinhos neutros podem ser atacados se você tiver 2 ou mais tropas ao lado.` : real(me) && F.cq >= cqMax(me) ? `Limite de ${cqMax(me)} conquista(s) por turno atingido.` : 'Nenhum território seu com 2 ou mais tropas tem um vizinho que possa ser atacado agora.';
      ph = `<h4>2 · Atacar <span class="hint">opcional</span></h4><p class="hint">Clique num território seu e depois no vizinho inimigo, ou escolha uma frente abaixo. Não há nada a declarar. Turnos seguidos com ataques somam cansaço de guerra.</p>
      ${fr.length ? `<ul class="nbl">${fr.map(([i, j, p]) => { const pc = Math.round(100 * p); return `<li><button class="lnk" data-a="sel" data-i="${j}" title="Selecionar ${esc(tname(j))}"><i class="dot" style="background:${Fa(G.own[j]).c}"></i>${esc(tname(j))}</button><span class="hint">🪖 ${G.tr[j]} · a partir de ${esc(tname(i))} (${G.tr[i]})</span><span class="bt"><button class="mini bad" data-a="atkFrom" data-i="${i}" data-j="${j}" title="Abre a batalha: você ainda escolhe atacar uma vez, até o fim ou recuar.">⚔ Atacar</button><span class="pct ${pc >= 70 ? 'ok' : pc >= 40 ? 'warn' : 'bad'}" title="Chance de vencer atacando até o fim.">${pc}%</span></span></li>`; }).join('')}</ul>` : `<p class="hint">${none}</p>`}
      ${F.camp ? `<p class="parts">Em campanha: ${F.cq} conquista(s) neste turno${blitzCost(me) ? ` · a próxima custa −${blitzCost(me)} de estabilidade e 1 tropa (desgaste da blitz)` : ` · as ${ECON.blitz} primeiras não têm desgaste`}.</p>` : ''}${forces}`;
      hint = F.camp ? `<b>Em campanha:</b> ${F.cq} conquista(s)${blitzCost(me) ? ` · a próxima custa −${blitzCost(me)} de estabilidade e 1 tropa` : ''}. Siga atacando, remaneje ou encerre.` : '<b>Seu turno:</b> para atacar, clique num território seu e num vizinho. Atacar e remanejar são opcionais.';
    }
    const S = (n, lab, cls, a, k, tt, dis) => `<button class="ts ${cls}" data-a="${a}"${k ? ` data-k="${k}"` : ''} title="${esc(tt)}"${dis ? ' aria-disabled="true"' : ''}${cls === 'cur' ? ' aria-current="step"' : ''}><i>${cls === 'done' ? '✓' : n}</i><span>${lab}</span></button>`;
    cmdTurn = bar(`<span>${hint}</span>${advl}`,
      S(1, need ? `Distribuir <b>${F.reinf}</b>` : 'Distribuir', need ? 'cur' : 'done', 'tstep', 'ref', need ? 'Etapa militar 1: ponha os reforços no mapa. É a única obrigatória. Toque para ver os detalhes.' : 'Reforços distribuídos.') +
      S(2, 'Atacar', need ? 'off' : mov ? 'done' : 'cur', 'tstep', 'atk', need ? 'Distribua os reforços antes de atacar.' : mov ? 'Os ataques deste turno terminaram quando o remanejamento começou.' : 'Opcional: clique num território seu e num vizinho. Toque para ver as frentes abertas.', need) +
      S(3, mov ? `Remanejar <b>${left}</b>` : 'Remanejar', need ? 'off' : mov ? 'cur' : '', mov ? 'tstep' : 'toMov', mov ? 'mov' : '', need ? 'Distribua os reforços antes de remanejar.' : mov ? 'Mova tropas entre territórios seus vizinhos.' : 'Opcional: encerra os ataques deste turno e libera mover tropas entre territórios seus. Obras, pesquisa e governo continuam liberados.', need));
    cmdEnd = `<button class="cb cend${need ? '' : ' pri'}" data-a="end" title="${need ? 'Distribua os reforços para poder encerrar o turno.' : 'Passa a vez. Atalho: Enter'}"${need ? ' aria-disabled="true"' : ''}><span class="ci">⏭</span><span>Encerrar<span class="cl2"> turno</span></span><small class="cs">${need ? 'distribua antes' : 'tecla Enter'}</small></button>`;
  }
  $('#phase').innerHTML = ph;
  renderCmd(adv);
  let inf = '';
  if (G.sel != null) {
    const i = G.sel, o = G.own[i], O = Fa(o), t = G.m.terr[i], co = capOwner(i);
    const rel = o === 'off' ? 'Fora do mundo conhecido nesta era' : o === me ? 'Seu' : !real(o) ? (o === 'reb' ? (G.rl[i] || 'Rebeldes') : 'Neutro') : allied(me, o) ? 'Aliado' : peace(me, o) ? 'Trégua' : 'Inimigo';
    // v44: cartão do território. Cabeçalho com dono e relação, indicadores, etiquetas de estado e construções como fichas.
    const relC = rel === 'Seu' ? 'ok' : rel === 'Inimigo' ? 'bad' : '', Y = o !== 'off' && real(o) ? yieldOf(i) : null;
    const tags = [co ? ['👑 capital de ' + fname(co), ''] : null, G.relics.includes(i) ? [rlc()[0] + ' ' + rlc()[1], ''] : null, G.fort[i] > 0 ? ['🛡 fortificado', 'ok'] : null, occupied(i) ? [`ocupado por ${G.occ[i]} turno(s)`, 'bad', 'Não conta para renda e reforços; produção pela metade.'] : null, o === me && lowSupply(i) ? ['longe do suprimento', 'bad', 'Ataca com 1 dado a menos.'] : null, o === me && riskOf(i)[0] >= .5 ? [`em risco: ${Math.round(100 * riskOf(i)[0])}%`, 'bad', `Um vizinho inimigo (${tname(riskOf(i)[1])}) venceria um ataque até o fim nessa proporção. Reforce ou fortifique.`] : null, G.phase === 'mov' && my && o === me ? [`pode mover ${G.mv[i] || 0}`, 'ok'] : null, o === me && F.recQ[i] ? [`+${F.recQ[i]} recruta(s) chegando`, 'ok'] : null].filter(Boolean);
    inf = `<div class="th4" style="--fc:${O.c}"><h4>${esc(t.n)}</h4><span class="chip ${relC}">${esc(rel)}</span></div>
      <p class="hint"><i class="dot" style="background:${O.c}"></i>${esc(o === 'reb' ? (G.rl[i] || 'Rebeldes') : O.n)} · ${esc(G.m.regions[t.r])}</p>
      <div class="kpis">${kp('🪖', 'Tropas', G.tr[i], null, 'Tropas no território. Defende com até 3 dados.')}${o !== 'off' ? kp('🏘', 'Porte', esc(pName(i)), real(o) ? `zonas ${zonesAt(i).length}/${G.lv[i]}` : null, 'Porte do território: aldeia, vila, cidade, metrópole. Cada nível abre uma vaga de zona.') : ''}${Y ? kp('🌾', 'Comida', sg(Y.food - foodUse(i)), `${Y.food} − ${foodUse(i)} consumo`, 'Sobra de comida por turno (produção menos consumo): enche o celeiro e faz o território crescer de porte. Detalhes em Rendimento.', Y.food < foodUse(i) ? 'warn' : '') + kp('⚒', 'Produção', '+' + Y.prod, null, 'Produção por turno: avança a obra do topo da fila.') + kp('💰', 'Ouro', '+' + Y.gold, null, 'Ouro que o território rende por turno.') + kp('🔬', 'Saber', '+' + Y.sci, null, 'Saber que o território rende por turno.') : ''}</div>
      ${tags.length ? `<div class="chips">${tags.map(([n, c, tip]) => `<span class="chip ${c}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(n)}</span>`).join('')}</div>` : ''}`;
    // v50 (UI-15): o território se divide em três sub-abas: Fronteiras, Obras e Detalhes
    let fro = bordersHtml(i), obr = regionActs(i), det = '';
    if (my && o === me) obr += `<p class="hint">Governador: ${govrAt(i) ? GOVR[govrAt(i)][0] + (govrLv(i) > 1 ? ' veterano' : '') + ', ' + govrFx(i) : 'nenhum'} (${govrN(me)}/${govrMax(me)}) ${Object.entries(GOVR).map(([k, g]) => `<button class="mini" data-a="gvr" data-i="${i}" data-k="${k}" title="${esc(govrTip(k))}" ${govrAt(i) === k ? 'disabled' : ''}>${g[0]}</button>`).join(' ')}</p>`;
    if (G.nvM === 'esq' && G.zc[i].length) fro += '<p class="hint">⚓ ' + G.zc[i].map(k => `<button class="lnk" data-a="zona" data-zk="${k}" title="Abrir o mar: esquadras e ordens">${esc(G.mz[k].n)}${sqN(me, k) ? ' · seus ' + sqN(me, k) : ''}${sqFoe(me, k) ? ' · inimigos ' + sqFoe(me, k) : ''}</button>`).join(' · ') + (blk(i) ? ' · <b>bloqueado: metade do ouro</b>' : '') + '</p>'; // v89
    if (my && has(me, 'esc') && (o === me || real(o))) fro += agHtml(i); // v86
    if (my && real(o) && o !== me && corpMax(me)) fro += `<p class="hint">Filiais ${corpsOf(me).length}/${corpMax(me)} <button class="mini" data-a="corp" data-i="${i}" ${Fa(me).pa > 0 && Fa(me).gold >= 5 ? '' : 'disabled'}>Abrir filial (5💰)</button></p>`;
    if (my && nkArmed(me) && countB(me, 'sil') && hostile(me, i) && real(o) && airInfo(me, i, 'm').ok) fro += `<p class="hint"><button class="mini" data-a="nkf" data-i="${i}">☢ Bomba atômica</button> arrasa o território e põe o mundo contra você.</p>`; // v109
    if (my && countB(me, 'sil') && hostile(me, i) && real(o)) { const I = airInfo(me, i, 'm'); fro += I.ok || I.viaBan ? `<p class="hint"><button class="mini" data-a="msl" data-i="${i}" ${Fa(me).gold >= 5 && Fa(me).mslT !== G.round ? '' : 'disabled'}>Lançar mísseis (5💰)</button> ${I.d} de ${I.R} passos: ${I.red ? 'metade final, −1 tropa' : '−2 tropas'}${I.icp ? ` · ${I.icp} radar(es) podem derrubar (1 em 6 cada)` : ''}${I.bad.length ? ` · <b class="warn">passa sobre ${I.bad.map(o => esc(fname(o))).join(', ')} sem acordo: motivo de guerra e −30 de opinião</b>` : ''}</p>` : `<p class="hint">Mísseis: fora do alcance (${I.R} passos dos silos).</p>`; }
    for (const a of (G.sc.arts || []).filter(a => G.ix[a.t] === i)) fro += `<p class="hint">◆ <b>${esc(a.n)}</b>: ${esc(a.d)} Quem controla este território tem o poder.</p>`; // v97
    if (shaded(i)) fro += `<p class="hint">☁ Na Sombra: −1 comida e −1 estabilidade${G.own[i] === G.sc.shadow.f ? ' (para quem tomar)' : ''}. Santuário da Luz e conquista limpam; com até 2 tropas, vizinho da ${esc(fname(G.sc.shadow.f))}, pode ceder a ela.</p>`;
    if (G.sc.civ && (G.ruin.has(i) || G.nat.has(i))) fro += `<p class="hint">${G.ruin.has(i) ? '🏚 Ruínas: quem chegar primeiro ganha um prêmio. ' : ''}${G.nat.has(i) ? '🌋 Maravilha natural: +2 ouro e +1 prestígio a quem a tiver.' : ''}</p>`;
    if (my && G.sc.civ && o === 'neu' && !csOf(i) && !G.tr[i] && G.A[i].some(j => G.own[j] === me)) fro += `<p class="hint">Ermo vazio. <button class="mini pri" data-a="fund" data-i="${i}" ${Fa(me).pa > 0 && Fa(me).gold >= fundCost(me) ? '' : 'disabled'}>Fundar aldeia (${fundCost(me)}💰, 1 nível de uma vila vizinha)</button> <button class="mini" data-a="post" data-i="${i}" ${Fa(me).pa > 0 && Fa(me).gold >= fundCost(me, 1) ? '' : 'disabled'}>Posto avançado (${fundCost(me, 1)}💰)</button></p>`;
    if (csOf(i)) { const c = G.cs[i], s = suz(i); fro += `<p class="hint">Cidade-estado ${CS[c.t][0]} (${CS[c.t][1]} ao suserano) · suserano ${s ? esc(fname(s)) : 'nenhum'} · sua influência ${c.inf[me] || 0} · missão: ${MIS[c.mis]}</p>${my ? `<button class="mini" data-a="env" data-i="${i}" ${Fa(me).pa > 0 && Fa(me).gold >= 2 ? '' : 'disabled'}>Enviado (2💰)</button>` : ''}`; }
    if (o !== 'off') {
      const T = TERR[G.ter[i]], isl = G.A[i].length && G.A[i].every(j => isSea(i, j)), wk = worked(i);
      det += `<p class="hint">${T.ic} ${T.n}${G.riv[i] ? ' · rio' : ''}${G.zc[i].length ? ' · litoral: ' + esc(maresOf(i).join(', ')) : coastal(i) ? ' · litoral' : ''}${isl ? ' · ilha' : ''} · <b>${pName(i)}</b>${real(o) ? ` · zonas ${zonesAt(i).length}/${G.lv[i]}` : ''}${o === me ? (n => n.core.has(i) ? ' · na rede' : n.linked.has(i) ? ' · ligado por trilha' : ' · fora da rede de bens')(netOf(me)) : ''}${road(i) ? ' · ' + sName(road(i) > 1 ? 'pav' : 'est').toLowerCase() : ''}</p>
        <p class="hint">Jazidas: ${depSeen(i).length ? depSeen(i).map(d => DEP[d].ic + ' ' + esc(DEP[d].n) + (wk.includes(d) ? ' ✓' : '')).join(', ') : 'nenhuma conhecida'}${depSeen(i).length > wk.length && real(o) ? ' (✓ = explorada; as outras pedem a zona certa)' : ''}</p>${depSeen(i).filter(d => DEP[d].fx).map(d => `<p class="hint">${DEP[d].ic} ${esc(DEP[d].n)}: ${esc(DEP[d].fx)}</p>`).join('')}`;
      if (real(o)) { const cd = capDist(o)[i], ts = tStab(i, cd), hs = health(i); det += `<p class="hint">Saúde ${hs}${hs < 0 ? ' (risco de epidemia)' : ''} · estabilidade local ${ts}${ts < 10 ? ' (pode se separar)' : ts < 30 ? ' (rende metade)' : ''} · corrupção ${Math.round(100 * corrupt(i, cd))}% · cultura ${G.cul[i] === o ? 'própria' : esc(fname(G.cul[i]) || 'local') + ` (assimila ${G.asm[i]}/8)`}</p>`; }
      
      if (real(o)) det += ledgerHtml(i);
      if (o === me) obr += supHtml(i);
    }
    const mine = o === me, rs = ['fro', 'obr', 'det'].includes(G.rsub) ? G.rsub : 'fro';
    inf += quickActs(i) + stabs('rsub', rs, [['fro', '🧭 Fronteiras'], ['obr', mine ? '🏗 Obras' : '🏗 Construções'], ['det', '🔎 Detalhes']]) + `<div class="rs">${rs === 'fro' ? fro : rs === 'obr' ? (obr || bldList(i)) : det}</div>`;
  }
  // v49 (UI-15): duas abas. Império = tudo que é geral; Região = o território selecionado, suas ações e fronteiras
  const tab = ['reg', 'obr'].includes(G.tab) ? G.tab : 'imp', side = $('#side');
  side.classList.toggle('t-reg', tab === 'reg'); side.classList.toggle('t-imp', tab === 'imp'); side.classList.toggle('t-obr', tab === 'obr'); $('#works').innerHTML = tab === 'obr' ? worksTab() : ''; side.dataset.is = isub;
  const ttl = tab === 'reg' ? '📍 Território' :tab === 'obr' ? '🏗 Obras do império' : isub === 'acoes' ? '⏳ Seu turno' : '🏛 ' + esc(F.n);
  $('#ptabs').innerHTML = `<b class="ptt">${ttl}</b><button class="mini" data-a="side" aria-label="Fechar o painel" title="Fechar o painel (Esc). Ele reabre pela barra de baixo ou ao tocar num território.">✕</button>`;
  $('#info').innerHTML = inf || '<p class="hint">Clique num território no mapa. Aqui aparecem as obras, as tropas e as fronteiras dele, com os botões de atacar, influenciar e mover. Arraste para mover o mapa, role ou use + e − para zoom.</p>';
  $('#cards').innerHTML = `<h4>Cartas <span class="hint">${F.cards.length}/5 · usar não gasta ação</span></h4><p class="hint">⚔ Guerra: uma por turno em que conquistar. 🏛 Gestão: uma a cada cívica adotada ou maravilha concluída.</p>` + (F.cards.length ? F.cards.map((c, h) => `<button class="card ${G.card && G.card.h === h ? 'on' : ''}" data-a="card" data-h="${h}" ${my ? '' : 'disabled'}><b><i class="ctag" title="${c.k >= 12 ? 'Carta de gestão' : 'Carta de guerra'}">${c.k >= 12 ? '🏛' : '⚔'}</i> ${esc(cardName(c))}</b><span>${esc(cardFx(c))}</span></button>`).join('') : '<p class="hint">Nenhuma carta.</p>');
  $('#tech').innerHTML = `<h4>Tecnologia · ${esc(G.era.n)}</h4><p class="hint" title="${esc(F.tech.map(k => tName(k)).join(', '))}">${F.tech.length} tecnologias pesquisadas · <button class="mini" data-a="techs">Abrir a árvore</button></p><p class="hint">Regras da era:</p><ul>${G.era.tech.map(t => `<li>${esc(t)}</li>`).join('')}${G.sc.air ? `<li>${esc(G.sc.air.n)}: alcance ${G.sc.air.r}, acertam com ${G.sc.air.hit}+.</li>` : ''}</ul>`;
  const tot = Math.max(1, G.own.filter(o => real(o)).length);
  $('#facs').innerHTML = `<h4>Facções <button class="mini" data-a="dipl">Diplomacia${G.offers.length || (G.dem && G.dem.to === me) ? ' •' : ''}</button></h4>` + G.order.filter(f => Fa(f).entered || Fa(f).late).map(f => {
    const X = Fa(f), alive = X.alive && X.entered;
    const rel = f === me ? 'você' : !X.entered ? 'ainda neutro' : !alive ? 'eliminado' : allied(me, f) ? 'aliado' : peace(me, f) ? 'trégua' : 'guerra';
    let act = '';
    if (my && alive && f !== me && !allied(me, f)) {
      if (G.truce.has(tk(me, f))) act = G.confirmBrk === f ? `<button class="mini bad" data-a="dok" data-f="${f}">Confirmar (−15)</button><button class="mini" data-a="dno">Não</button>` : `<button class="mini" data-a="dbrk" data-f="${f}">Romper</button><button class="mini" data-a="demb" data-f="${f}" title="T-18: corta e proíbe as rotas comerciais com esta facção">${G.emb.has(tk(me, f)) ? 'Suspender embargo' : 'Embargo'}</button>`;
      else act = (G.cool[f] || 0) > G.round ? '<span class="hint">aguarde</span>' : `<button class="mini" data-a="dpro" data-f="${f}">Propor trégua</button>`;
    }
    // v48 (UI-13): barra de poder (fatia dos territórios), ameaça de vitória e opinião sobre você
    const nT = owned(f).length, sh = Math.round(100 * nT / tot), th = alive && threatOf(f), op = alive && f !== me ? relOf(f, me) : null;
    const opT = op ? esc(op.why.map(([t, v]) => `${v > 0 ? '+' : ''}${v} ${t}`).join('; ') || 'sem motivos') : '';
    return `<div class="fr ${alive ? '' : 'dead'}"><i class="dot" style="background:${X.c}"></i><div class="fn"><b>${esc(X.n)}${th ? ` <span class="thr" title="${X.hold ? `Cumpriu o objetivo: vence se segurar por mais ${G.len.hold - X.hold} turno(s)` : 'Passou de 75% de uma vitória'}">⚠ ${X.hold ? 'segurando o objetivo' : 'perto de vencer'}</span>` : ''}</b><span title="Líder · territórios · tropas no mapa · estabilidade (0–100) · cartas na mão">${esc(X.L)} · ${nT} terr. · ⚔ ${power(f)} · ⚖ ${Math.round(X.stab)} · ${X.cards.length} cartas</span>${f !== G.player && alive && X.agenda && AGENDA[X.agenda] ? `<span class="agd" title="O que este líder valoriza. Pesa na relação dele com você: veja os motivos em Diplomacia.">🎯 ${esc(AGENDA[X.agenda][0])}</span>` : ''}${alive ? `<i class="pbar" title="${sh}% dos territórios das facções"><i style="width:${sh}%;background:${X.c}"></i></i>` : ''}</div><div class="fa"><span class="rel ${rel}">${rel}</span>${op ? `<span class="op ${op.v > 10 ? 'ok' : op.v < -10 ? 'bad' : ''}" title="Opinião sobre você: ${opT}">opinião ${op.v > 0 ? '+' : ''}${op.v}</span>` : ''}${act}</div></div>`;
  }).join('');
  $('#log').innerHTML = G.log.slice(0, 40).map(([f, t, r]) => `<li><i class="dot" style="background:${f ? Fa(f).c : 'var(--brass)'}"></i><span>${esc(t)}</span><em>${r}</em></li>`).join('');
  foldInit();
}
// UI (painéis recolhíveis): cartas, tecnologia, facções e crônica abrem e fecham pelo título; no celular começam fechados
const FOLD = ['cards', 'tech', 'facs', 'log'];
function foldInit() {
  let st = {}; try { st = JSON.parse(localStorage.getItem('sob_fold') || '{}'); } catch (e) { }
  for (const s of document.querySelectorAll('#side>section')) {
    const id = s.id || (s.querySelector('#log') ? 'log' : ''), h = s.querySelector(':scope>h4');
    if (!FOLD.includes(id) || !h) continue;
    if (!s.dataset.fk) { s.dataset.fk = id; s.classList.toggle('fold', id in st ? !!st[id] : innerWidth <= 820 && id !== 'facs'); }
    h.classList.add('fh4'); h.tabIndex = 0; h.setAttribute('role', 'button'); h.setAttribute('aria-expanded', String(!s.classList.contains('fold')));
  }
}
function foldToggle(h) {
  const s = h.parentElement, on = s.classList.toggle('fold'); h.setAttribute('aria-expanded', String(!on));
  try { const st = JSON.parse(localStorage.getItem('sob_fold') || '{}'); st[s.dataset.fk] = on ? 1 : 0; localStorage.setItem('sob_fold', JSON.stringify(st)); } catch (e) { }
}
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 2600); }
// v89: janela de um mar (quem está lá e as ordens da sua esquadra) e da frota inteira
function zoneModal(k) {
  const z = G.mz[k], me = G.player, F = Fa(me), my = G.turnF === me && !G.busy && !G.over, ready = q => sqN(me, q) && (F.sqMv || {})[q] !== G.round;
  const who = G.order.filter(o => real(o) && sqN(o, k)).map(o => `<li><i class="dot" style="background:${Fa(o).c}"></i>${esc(fname(o))}: ${sqN(o, k)} navio(s)${o !== me && !peace(me, o) ? ' · inimigo' : ''}</li>`).join('') || '<li>Nenhuma esquadra.</li>';
  let acts = '';
  if (G.nvM === 'esq') {
    if (ready(k)) acts += `<p>Navegar com os seus ${sqN(me, k)} navio(s) para: ${z.a.map(b => `<button class="mini" data-a="sqmv" data-z="${k}" data-b="${b}" ${my ? '' : 'disabled'} title="${sqFoe(me, b) ? 'Há ' + sqFoe(me, b) + ' navio(s) inimigo(s): batalha naval' : 'Mar sem inimigos'}">${esc(G.mz[b].n)}${sqFoe(me, b) ? ' ⚔' + sqFoe(me, b) : ''}</button>`).join(' ')}</p>`;
    else if (sqN(me, k)) acts += '<p class="hint">Sua esquadra aqui já navegou neste turno.</p>';
    const from = z.a.filter(ready); if (from.length) acts += `<p>Trazer para cá: ${from.map(a => `<button class="mini pri" data-a="sqmv" data-z="${a}" data-b="${k}" ${my ? '' : 'disabled'}>${sqN(me, a)} de ${esc(G.mz[a].n)}</button>`).join(' ')}${sqFoe(me, k) ? ' (batalha naval contra ' + sqFoe(me, k) + ')' : ''}</p>`;
  }
  const help = G.nvM === 'esq' ? 'Cada esquadra navega 1 mar por turno. Entrar onde há navios inimigos gera batalha naval (quem chega rola até 3 dados, quem está rola até 2 e vence o empate). Cada navio leva 1 desembarque ou travessia por turno a uma costa do seu mar ou de um mar vizinho, se a esquadra inimiga ali não for maior. Litoral cujos mares têm todos mais navios inimigos fica bloqueado: metade do ouro.' : 'Modo Travessias: qualquer costa deste mar ataca ou remaneja para qualquer outra costa dele, gastando 1 travessia do turno.';
  modal(`<h2>⚓ ${esc(z.n)}</h2><p class="hint">Costa de: ${z.t.map(i => esc(tname(i))).join(', ') || 'nenhum território'}. Mares vizinhos: ${z.a.map(b => esc(G.mz[b].n)).join(', ') || 'nenhum'}.</p><ul>${who}</ul>${acts}<p class="hint">${help}</p>`, [['Fechar']]);
}
function fleetModal() {
  const me = G.player, F = Fa(me), ks = G.mz.map((_, k) => k).filter(k => sqN(me, k));
  modal(`<h2>⚓ Sua frota</h2><p class="hint">${sqTot(me)} de ${navOf(me)} navio(s). O máximo vem de portos, navegação e estaleiros; falta navio, volta 1 por turno no mar da sua capital ou de um porto.</p><div class="techs">${ks.map(k => `<div class="tech"><div><b>${esc(G.mz[k].n)}</b> <span class="hint">${sqN(me, k)} navio(s)${sqFoe(me, k) ? ' · inimigos ' + sqFoe(me, k) : ''}${(F.sqMv || {})[k] === G.round ? ' · já navegou' : ''}</span></div><button class="mini" data-a="zona" data-zk="${k}">Abrir</button></div>`).join('') || '<p>Nenhum navio: sem litoral, sem frota.</p>'}</div>`, [['Fechar']]);
}
function modal(html, btns) {
  return new Promise(res => {
    const m = $('#modal'); m.hidden = false;
    m.querySelector('.mbox').innerHTML = html + '<div class="row end">' + btns.map((b, k) => `<button class="${k ? '' : 'pri'}" data-m="${k}"${b[2] ? ' data-esc' : ''}>${esc(b[0])}</button>`).join('') + '</div>';
    m.querySelectorAll('[data-m]').forEach(el => el.onclick = () => { m.hidden = true; const f = btns[+el.dataset.m][1]; res(); f && f(); });
  });
}
function rules() {
  modal(`<h2>Como jogar</h2>
  <p><b>Duração.</b> Partida curta (60 rodadas), média (120) ou longa (250). Quanto mais longa, mais caras ficam obras e tecnologias e mais turnos o objetivo precisa ser mantido. Os eventos históricos se espalham pela primeira metade da partida.</p>
  <p><b>Três caminhos para vencer.</b> Cumpra o objetivo militar da sua facção e mantenha-o por vários turnos seguidos (3, 3 ou 4, conforme a duração), chegue aos pontos de legado da duração escolhida (ciência, obras e cultura) ou elimine os rivais. Objetivo e legado só valem a partir de 1/3 da partida, e os turnos seguidos do objetivo só começam a contar aí; quem cumpre o objetivo é anunciado a todos e vira alvo. A dominação vale sempre. Se as rodadas acabarem, vence quem mais cresceu: territórios ganhos, +2 por capital, +2 por alvo do objetivo e o legado.</p>
  <p><b>Recursos.</b> No início do turno você recebe 💰 ouro e 🔬 saber somados de cada território (terreno, rio, nível, zonas e jazidas) e ⭐ prestígio (capitais, templos, maravilha). Eles se acumulam de um turno para o outro. Depois paga a manutenção: soldo das tropas (acima de ${ECON.freeT} por território, 1 ouro a cada ${ECON.perT}; sem ouro, elas desertam) e das construções (sem ouro, a mais cara fica desativada no turno).</p>
  <p><b>Água.</b> Território sem rio pode ter Poço (+1 saúde) e Açude (+2 comida, a irrigação de quem não tem rio). O Reservatório dá comida e saúde nas vilas. Com rio, a Roda d'água soma produção à oficina e a Represa acaba com as enchentes e é exigida pela Hidrelétrica. Poço, açude, reservatório e represa protegem o estoque de comida na seca, como o celeiro. A Estação de tratamento tira poluição das cidades.</p>
  <p><b>Construir não é obrigatório.</b> Região sem obra na fila fica produzindo o foco dela e não gera aviso nem pendência. Em Obras, cada região sem obra mostra o que está produzindo e deixa trocar o foco ali mesmo.</p>
  <p><b>Foco da produção.</b> Território com a fila vazia não desperdiça a produção ⚒: ela vira o foco escolhido em Região > Obras. Alimentação (comida para a região, sempre disponível), Riqueza (ouro, com Comércio), Ciência (saber, com Escrita), Cultura (com Alvenaria) ou Festividades (estabilidade, com Construção civil, até +3 por turno no império). Quando nada mais pode ser construído, o jogo deixa de pedir uma obra e mostra só o foco.</p>
  <p><b>Obras em turnos.</b> Cada território tem produção ⚒ (terreno, +2 na capital, oficina, zonas e jazidas) e uma fila de até 3 obras (5 com a tecnologia de administração). A produção avança a obra do topo a cada turno, e o excesso passa à seguinte. Não há limite de construções por território, só uma de cada tipo. Com as obras abertas dá para apressar com ouro (2 por ponto que falta, 3 na maravilha), mas não no turno em que a obra começou. Quem conquista fica com as construções e com metade do progresso das obras; maravilha em andamento se perde.</p>
  <p><b>Pesquisa em turnos.</b> Escolha uma tecnologia na árvore (não gasta ação). O saber acumulado vai para ela, e ela fica pronta no início do turno em que o custo for atingido. Trocar de pesquisa não perde nada. A árvore mostra o que você sabe, o que pode pesquisar e, como silhueta, o passo seguinte; o resto aparece quando você chegar perto.</p>
  <p><b>Regiões.</b> Cada região rende sozinha (relevo, rio, porte, construções e jazidas) e o império é a soma delas. Clique numa região sua e abra o Rendimento da região: cada ganho e cada perda aparece com a causa. Há 8 portes, de aldeia a megalópole; crescer pede sobra de comida, moradia e empregos. Em Abastecimento, uma região manda a sobra de comida ou produção para outra sua (até 2 por turno, 3 com estrada nas duas pontas); ocupar o caminho corta a rota.</p>
  <p><b>Líderes.</b> Na criação da partida você escolhe o líder da sua facção entre dois ou três nomes reais da época. Ele vale a partida toda e traz um traço (Gênio Tático, Defesa Tenaz e outros) e um poder próprio, ligado a construções, rotas, tropas, estabilidade, prestígio ou pesquisa. Os bônus aparecem no Rendimento da região com ⚜ e o nome do líder. Os rivais usam os líderes históricos ou, se você escolher, líderes sorteados.</p>
  <p><b>Criar um líder.</b> Em Escolha o líder, Criar um líder monta o seu: nome, traço, poderes e até 2 defeitos. Todo líder tem 10 pontos, a mesma régua dos prontos (o mais comum deles custa 9 por ela). Defeitos devolvem pontos, no máximo 4 no total; os que todo império sente (estabilidade, saber, ouro, reforços) devolvem 2 e os fáceis de evitar devolvem 1. Cada área (militar, economia, cultura) aceita até 7 pontos, e alguns pares não combinam, como um poder e o defeito sobre a mesma coisa. O líder criado fica guardado neste navegador e vale em qualquer facção; os rivais nunca o usam.</p>
  <p><b>No mapa.</b> O número é a tropa do território; embaixo vêm o nome e, de vila em diante, o porte por extenso. Ao aproximar o mapa, a cidade aparece desenhada com as obras que você construiu. O botão Tutorial, no alto, passa por toda a tela, uma função de cada vez. Linhas tracejadas e pontos azuis na costa são travessias por mar. Terra hachurada fica fora do jogo.</p>
  <p><b>Terra e povo.</b> Cada território tem terreno (lente Terreno, ou a visão Relevo, que desenha o terreno e mostra os impérios só pela faixa colorida da fronteira), talvez rio e litoral, e jazidas (lente Recursos). O relevo pesa: planície fértil dá +1 de moradia; montanha, deserto, tundra e pântano, −1; obras em montanha e pântano custam 25% a mais; colina, montanha, floresta e pântano ajudam a defesa. A comida que sobra enche o estoque e faz o território crescer um porte por vez, em 8 portes: aldeia, povoado, vila, vila grande, cidade, cidade grande, metrópole e megalópole. Para crescer, além da comida, é preciso <b>moradia</b> acima do porte atual (base 3, +1 com rio, litoral ou capital, +2 com aqueduto, +2 com saneamento, +1 com hospital ou celeiro) e ninguém sem <b>emprego</b> (o porte dá alguns empregos, cada zona dá 2 e cada obra que rende dá 1). Cada desempregado custa 1 ouro por turno. Cada porte consome mais comida; com fome, o território perde um porte. Conquistado, perde um nível. Os portes "grandes" dão +1 produção e +1 ouro. O nível (aldeia, vila, cidade, metrópole) dá ouro, saber e vagas de zona: 1, 2, 3 e 4. Zonas de recurso (agrícola, pecuária, pesqueira, florestal, mineração) exigem o terreno certo e exploram as jazidas do território; vizinhos seus com a mesma zona formam polo (+1 cada, até +3). Cada tipo de luxo explorado dá +1 de estabilidade por turno (até +4); pedra e madeira barateiam obras.</p>
  <p><b>Catálogo de construções.</b> Cada zona abre a sua cadeia: lavouras → fazenda → celeiro; minas → mina, pedreira, fundição; mercado → banco → bolsa; biblioteca → academia → universidade; templo → mosteiro e grande templo; muralha → castelo. Algumas pedem bens explorados em qualquer território seu (sal, ferro e madeira, pedra). As maravilhas do mundo são únicas: quem termina primeiro fica com ela. O botão Catálogo, nas obras, mostra tudo e o que falta.</p>
  <p><b>Estradas e rede de bens.</b> Os bens (sal, ferro, pedra, luxos…) só valem para o império quando o território que os explora está na rede: a capital, os territórios seus ligados a ela por estrada (os dois lados com estrada) e os portos seus, que se ligam entre si. Uma trilha liga ainda os vizinhos de quem está na rede. Perder um território de passagem corta a rede. Na rede não falta suprimento. No remanejamento, pela estrada as tropas andam até 2 territórios (3 com estrada pavimentada), e de um porto seu vão a qualquer outro porto seu. Estrada em montanha e pântano custa o dobro; em deserto, 50% a mais. Veja a lente Rede.</p>
  <p><b>Comércio.</b> O botão Rotas (em Economia) abre o painel de comércio. Abrir uma rota custa 1 ação e ${ECON.route} ouro, e ela começa a render no turno seguinte; você abre 1 rota por mercado, porto e banco. Rota interna (mercado nas duas pontas) dá +1 produção no destino e põe os bens dele na rede. Caravana (caravançará até um mercado alheio a 4 territórios) dá +2 ouro a cada lado e traz 1 bem que lhe falta; rota marítima (porto com armazém até um porto alheio) dá +3 a cada lado e traz 2 bens, mas sem frota (2 travessias) os piratas a atacam às vezes. Rota com quem tem uma tecnologia que você não tem barateia essa pesquisa em 20%. Guerra, embargo ou perda da ponta desfazem a rota, e quem toma a ponta de uma rota alheia pilha o ouro de 2 turnos.</p>
  <p><b>Freios da guerra.</b> Desgaste da blitz: as ${ECON.blitz} primeiras conquistas de cada turno são livres; a partir da ${ECON.blitz + 1}ª, cada uma custa ${ECON.blitzS}, depois ${2 * ECON.blitzS}, ${3 * ECON.blitzS}… de estabilidade e deixa 1 tropa para trás. Última resistência: a capital de quem tem até 2 territórios defende com +1. Perder territórios soma cansaço uma vez por rodada, e só a primeira agitação da rodada contra uma facção pega inteira (as outras valem 1/3).Território conquistado fica ocupado por ${ECON.occ} turnos: não conta para renda e reforços, produz metade e é o primeiro a se revoltar. Cada turno em campanha soma cansaço de guerra, que come a estabilidade; turnos de paz e festividades o reduzem. Atacar de um território a mais de ${ECON.sup} passos da capital, de um quartel, de um depósito de suprimentos ou de um porto custa 1 dado. A Bateria costeira soma +1 à defesa contra desembarques, a Fábrica de munições soma +1 aos ataques que saem dela, e a Academia naval dá +1 travessia.</p>
  <p><b>O turno.</b> O turno é livre: obras, pesquisa, governo, diplomacia, comércio e recrutamento podem ser feitos a qualquer momento. Só a parte militar tem ordem: 1 distribuir os reforços, 2 atacar, 3 remanejar. Atacar e remanejar são opcionais; os reforços precisam estar distribuídos para remanejar e encerrar o turno; ao atacar, o jogo oferece pôr os que faltam no território que ataca. Atacar vale a qualquer momento do turno; depois que você começa a remanejar, os ataques do turno terminam, mas o resto continua liberado. As etapas ficam no tema Militar da barra de baixo, que abre sozinho no começo do seu turno para a distribuição. Encerrar turno fica na mesma barra, ao lado de Buscar.</p>
  <p><b>1. Reforços.</b> Tropas grátis: a soma dos níveis dos territórios não ocupados ÷ 3 (mínimo 3), +1 com ferro e +1 com cavalos explorados, mais regiões completas, capitais e quartéis.</p>
  <p><b>Comandos.</b> Os comandos ficam na barra sob o mapa (Militar, Obras, Pesquisa, Governo, Diplomacia, Economia e Vitórias); cada item diz o que faz, o custo e o motivo quando está indisponível. A lupa (tecla B ou /) busca um comando pelo que você quer fazer. Não há limite de ações por turno: o que segura você é o ouro, as tropas e o prestígio. Festividades, impostos e agitadores valem 1 vez por turno.</p>
  <ul>
  <li><b>⚔ Atacar</b> não exige declarar nada nem passar por menu: clique num território seu e no vizinho inimigo. Se ainda houver reforços por distribuir, o jogo oferece colocá-los no território que ataca. Cada turno em que você ataca ou bombardeia soma cansaço de guerra. Atacar quem está em trégua ou é aliado é possível, mas rompe o tratado; o jogo mostra as consequências antes de confirmar.</li>
  <li><b>⚔ Recrutar</b> abre a compra de tropas por ouro, na capital ou num quartel. Elas chegam no início do próximo turno.</li>
  <li><b>🏛 Ordenar obras</b> abre todas as filas por um turno: ponha, retire e apresse obras em quantos territórios quiser. ${['ofi', 'mer', 'aca', 'qua', 'for', 'tem', 'por'].map(sName).join(', ')} e mais de cem outras obras, conforme a era e as tecnologias.</li>
  <li><b>🤝 Festividades</b> (+15 de estabilidade), <b>Influenciar</b> (anexa um vizinho neutro ou rebelde com prestígio, sem lutar) e <b>Agitadores</b> (rival perde estabilidade).</li>
  <li><b>💰 Impostos</b> (ouro agora, estabilidade cai) e <b>Comércio</b> (troque recursos 2 por 1).</li>
  </ul>
  <p><b>Combate.</b> Como nos jogos clássicos de conquista: ataque e defesa rolam até 3 dados, compara-se do maior para o menor e o empate fica com a defesa. Ao vencer, você move até o número de dados da última rolagem. Fortificações, capitais, colinas, montanhas e florestas com 3+ tropas somam +1 ao maior dado da defesa; em montanha o empate é sempre da defesa, e quem ataca um pântano usa 1 dado a menos. Cada facção conquista no máximo 1 território por turno (2 com a doutrina militar).</p>
  <p><b>Ar por alcance.</b> O alcance conta passos, e um passo é um território ou um mar: 2 na Grande Guerra, 4 na Segunda Guerra, 6 na Guerra Fria. As bases são as capitais que você controla, aeródromos e bases aéreas (com porta-aviões, também os portos). Na metade final do alcance o ataque acerta com 1 a menos no dado. O caminho evita quem está em paz com você sem acordo de passagem; se só houver esse caminho, o jogo avisa, e o sobrevoado ganha motivo de guerra e perde 30 de opinião. Antiaéreo, aeródromo e base aérea inimigos no caminho e patrulhas inimigas rolam interceptação. Clique no alvo e escolha a missão: Bombardear tropas, Bombardeio estratégico (atrasa a obra da fila ou desliga as defesas por 2 turnos) ou Apoio aéreo (+1 no maior dado contra o alvo neste turno). Patrulha põe aviões em alerta até o seu próximo turno.</p>
  <p><b>Mísseis.</b> Um silo alcança 4 passos (8 com Satélites), pelo mesmo caminho dos aviões: mata 2 tropas, 1 na metade final do alcance, uma vez por turno, por 5 ouro. Cada radar inimigo no caminho ou no alvo derruba com 6 no dado. Passar sobre quem não autorizou custa o mesmo que no ar. Obras ligadas: Hangar (+1 avião e +1 passo saindo dali), Centro de comando (+1 passo para todos os aviões e mísseis), Base naval (+1 navio e +1 no maior dado das suas esquadras defendendo nos mares da costa) e Campo minado (desembarque inimigo perde 1 tropa).</p>
  <p><b>Armas nucleares (opcional).</b> Vêm desligadas; ligue-as na criação da partida. Com Fissão e uma Usina Nuclear, o Programa nuclear (Militar, Ordens) enriquece urânio em segredo por 8 turnos, 2 ouro por turno, com 6% de chance por turno de ser descoberto (espiões também descobrem). Descoberto, o mundo ganha motivo de guerra contra você. Pronta a bomba, nasce uma ogiva a cada 6 turnos, até 3, por 3 ouro e 1 de estabilidade por turno. A IA evita atacar quem tem a bomba. Usada por um silo, ela arrasa o território alvo, corta pela metade as tropas vizinhas e põe todas as facções contra quem usou.</p>
  <p><b>Desafios.</b> Cenários com uma regra própria, na aba Desafios. <b>Corrida pelo Petróleo:</b> os 10 campos (🛢) rendem por turno o preço do petróleo em ouro (1 a 4, muda com os choques); Estados Unidos, Europa e Japão dependem de petróleo e, com menos de 2 campos e preço alto, perdem estabilidade. <b>Crise Hídrica:</b> a seca (💧, nível 1 a 4) tira comida por turno de cada território sem rio, o dobro no deserto e a metade com celeiro, poço, açude ou reservatório; sem estoque, o território perde população. Nos dois, o objetivo é reunir 5 dos territórios marcados.</p>
  <p><b>Magia.</b> Nos cenários com magia (A Era da Sombra), a janela de tecnologias ganha a seção Magia: doze artes em três círculos de quatro, cada uma exigindo a anterior. Runas: golens de pedra (+1 na defesa), Forja Rúnica (+1 produção por oficina), Runas de Guarda (+1 na defesa onde há bastião) e Runa da Coroa (+2 reforços). Natureza: Círculo de Pedra (+2 comida e +1 produção), Cura dos Bosques (+1 comida por fazenda), arqueiros da floresta (+1 no ataque) e Bênção da Colheita (+2 comida por celeiro). Arcano: Torre de Magos (+2 saber), Santuário da Luz (+2 estabilidade e +1 prestígio), Biblioteca Astral (+1 saber por torre) e dragões de brasa (+2 no ataque).</p>
  <p><b>Sombra e artefatos.</b> Em A Era da Sombra, as terras da Hoste de Escarnegra estão na Sombra, que se espalha a cada turno (lente Sombra, ícone ☁). Território na Sombra que não é da Hoste perde 1 de comida e 1 de estabilidade, e se for vizinho da Hoste e tiver 2 tropas ou menos pode passar para ela. O Santuário da Luz freia e limpa a Sombra, a Luz Sagrada limpa aos poucos e tomar um território da Hoste o limpa. A cada 4 territórios alheios na Sombra a Hoste ganha +1 tropa de reforço, e ela vence se a Sombra cobrir metade do mundo. Seis artefatos (◆) dão poder a quem controla o território onde estão. <b>Juramento:</b> uma coroa fraca (estabilidade abaixo de 40 ou até 5 territórios) pode jurar à Sombra pela Diplomacia. Vira aliada da Hoste, as outras coroas rompem com ela, ganha +4 tropas na capital e +1 reforço por turno, e a Sombra não pesa nas suas terras. Não tem volta.</p>
  <p><b>Casas nobres.</b> Em A Maré de Sal vale a vitória do <b>Trono</b>: segurar Vasteira e ser reconhecido por 3 casas rivais. Uma casa reconhece a outra se forem aliadas, casadas, ou estiverem em trégua com relação de 20 ou mais; se restarem menos de 3 casas, basta o reconhecimento de todas as que sobraram. O <b>Casamento</b> é um acordo de diplomacia (até 2 por casa): as duas casas se reconhecem, ganham +1 estabilidade por turno e têm a sucessão garantida; romper um casamento custa relação com todas as casas. Os líderes envelhecem: a partir dos 55 anos podem morrer a cada rodada, com chance maior quanto mais velhos. O primeiro herdeiro é o outro líder da casa; depois disso, sem casamento, pretendentes rivais tomam um território e a estabilidade cai 15. <b>Intriga:</b> com um agente instalado, há três missões de corte: Comprar juramento (a casa reconhece você para o Trono por 8 turnos), Forjar carta (rompe o casamento ou a aliança da casa com outra) e Envenenar herdeiro (na capital da casa, o líder morre e a sucessão começa).</p>
  <p><b>Estações e Diques.</b> Em A Maré de Sal o ano tem verão (4 rodadas, +1 comida), outono (2), inverno (3) e primavera (2); a estação aparece ao lado da rodada. No inverno cada território perde 1 de comida (2 na tundra e nas montanhas), o celeiro rende +1 ouro e tropas acima de 4 acampadas no frio perdem 1 por turno. No começo de cada outono vem a tempestade: cada um dos três Grandes Diques com menos tropas que o necessário (4 no primeiro ano, +1 a cada ano) pode romper; o mar alaga a costa baixa por 3 rodadas (−2 comida) e o Povo das Marés desembarca como rebeldes. Quem guarnece um dique com tropas suficientes ganha +1 prestígio por turno.</p>
  <p><b>Mar e ar.</b> Atravessar uma linha tracejada gasta uma travessia da frota; o desembarque usa no máximo 2 dados, ou 3 saindo de um porto. Nas eras com aviação, cada capital e aeródromo dá uma unidade aérea que bombardeia depois dos reforços distribuídos: o antiaéreo pode derrubá-la, e ela não conquista.</p>
  <p><b>3. Remanejamento.</b> Cada tropa sobrando anda uma vez para um território seu vizinho. Pode dividir entre vizinhos, e 1 tropa fica sempre. Ao começar a remanejar, os ataques do turno terminam; a gestão do império continua liberada.</p>
  <p><b>Cartas de benefício.</b> São dois baralhos. Cartas de guerra (⚔): uma por turno em que conquistar. Cartas de gestão (🏛): uma a cada cívica adotada ou maravilha concluída; elas aceleram obras, comida, ouro, pesquisa, cultura, fé e diplomacia. A mão guarda até cinco, e usar uma carta não gasta ação.</p>
  <p><b>Governo, políticas e cívicas.</b> A cultura 🎭 compra cívicas. Cada cívica libera governos e políticas. O governo dá um bônus fixo e define quantas políticas de cada tipo (militar, econômica, civil, religiosa) cabem; trocar de governo traz 2 turnos de anarquia. A tela mostra, para cada governo liberado, quanto mudaria por turno no seu império.</p>
  <p><b>Fé.</b> Com Misticismo e 10 de cultura você escolhe um panteão, que vale a partida toda. Com templo, mosteiro e 30 de cultura você funda uma fé com dois princípios: um de fundador, que vale para você, e um de seguidor, que vale em todo território que seguir a fé. A fé se espalha sozinha pelos vizinhos e pelas rotas. <b>Resistência:</b> quando uma fé chega a 75% da vitória, cada território de outra facção que a segue tem 10% de chance por turno de voltar à fé do dono (30% com templo ou com a Inquisição).</p>
  <p><b>Governadores.</b> Você tem 1 governador e ganha mais 1 a cada 4 cívicas. São seis tipos: obras, estabilidade, ouro, defesa, corrupção e saber. Depois de ${GOVR_XP} turnos no mesmo posto ele vira veterano e o efeito cresce; trocar o tipo recomeça a contagem.</p>
  <p><b>Mares.</b> A água de cada mapa é dividida em mares com nome. Um território com costa pertence a um ou mais mares, e a lente Mares mostra os nomes e o litoral. Clique no nome de um mar para abri-lo.</p>
  <p><b>Guerra naval.</b> Escolha o modo na tela de nova partida. <b>Travessias</b>: qualquer costa de um mar ataca ou remaneja para qualquer outra costa do mesmo mar, gastando 1 travessia do turno (portos, navegação e estaleiros dão mais). <b>Esquadras</b>: seus navios (o mesmo total das travessias) ficam nos mares e aparecem no mapa. Cada esquadra navega 1 mar por turno; entrar onde há navios inimigos gera batalha naval. Cada navio leva 1 desembarque ou travessia por turno a uma costa do seu mar ou de um mar vizinho, se a esquadra inimiga ali não for maior. Mais navios que o defensor no mar dão vantagem no desembarque. Litoral cujos mares têm todos mais navios inimigos fica bloqueado e perde metade do ouro. Navio perdido volta, 1 por turno, no mar da sua capital ou de um porto.</p>
  <p><b>Espiões.</b> Com Escrita você ganha 1 agente, e mais 1 a cada 6 cívicas. Envie o agente a um território rival pela aba Fronteiras: ele leva de 1 a 3 turnos para se instalar e monta uma rede que cresce até 3 pontos. Cada missão pede rede mínima e mostra antes a chance de sucesso e a de ser pego. Um agente em casa protege o território e os vizinhos.</p>
  <p><b>Eventos.</b> A partir da 3ª rodada, cada turno tem uma chance pequena de evento. Vários pedem uma escolha entre duas saídas, com o efeito escrito. Os desastres dizem qual obra os teria evitado: hospital ou saneamento contra epidemia, aqueduto contra incêndio, represa contra enchente, celeiro ou poço contra seca, banco contra crise bancária.</p>
  <p><b>Rivais com agenda.</b> Cada líder rival valoriza uma coisa (paz, ciência, comércio, fé, palavra cumprida) ou teme outra (exércitos grandes, impérios em expansão). A agenda aparece com 🎯 na lista de facções e entra na opinião dele sobre você.</p>
  <p><b>Estabilidade.</b> Perder territórios, romper tréguas e cobrar impostos derrubam a estabilidade. Abaixo de 35, províncias podem se rebelar; abaixo de 15, os reforços caem pela metade.</p>`, [['Entendi']]);
}

// ---------- tela inicial ----------
let pickSc = null, pickF = null, pickD = 1, pickL = 'c', pickR = false, pickLd = 0, pickN = 'trv', pickK = false;
function thumb(sc) {
  const m = MAPS[sc.map], own = {};
  sc.f.forEach(f => expand(m, f.t).forEach(n => own[n] = f.c));
  (sc.rebels || []).forEach(([n]) => own[n] = REB.c);
  expand(m, sc.off || []).forEach(n => own[n] = OFF.c);
  return `<svg viewBox="0 0 ${m.w} ${m.h}" class="th"><rect x="-500" y="-500" width="${m.w + 1000}" height="${m.h + 1000}" fill="var(--sea)"/>${m.bg ? `<path d="${m.bg}" fill="#2a313b"/>` : ''}${m.terr.map(t => `<path d="${t.d}" fill="${own[t.n] || NEU.c}"/>`).join('')}</svg>`;
}
const GROUPS = ['Todos', 'Civilização', 'Antiguidade', 'Idade Média', 'Moderna', 'Fantasia', 'Desafios'];
function showSetup() {
  if (G) G.over = true; G = null; $('#game').hidden = true; $('#setup').hidden = false; $('#modal').hidden = true;
  const tab = $('#setup').dataset.tab || 'Todos', s = loadSave(), ssc = s && SCEN.find(x => x.id === s.sc);
  const slots = [1, 2, 3].map(n => [n, loadSave(SLOT(n))]).filter(([, x]) => x && x.v === 5 && SCEN.find(c => c.id === x.sc));
  $('#resume').innerHTML = `<div class="row">${ssc && s.v === 5 ? `<button class="pri" data-a="resume">Continuar partida: ${esc(ssc.n)} · rodada ${s.round}</button>` : ''}${slots.map(([n, x]) => `<button data-a="resume" data-n="${n}">Espaço ${n}: ${esc(SCEN.find(c => c.id === x.sc).n)} · rodada ${x.round}</button>`).join('')}<label class="ab2 file">Importar partida<input type="file" id="imp" accept=".json,application/json" hidden></label></div>`;
  $('#tabs').innerHTML = GROUPS.map(t => `<button class="${t === tab ? 'on' : ''}" data-a="tab" data-t="${t}">${t}</button>`).join('');
  $('#scs').innerHTML = SCEN.slice().sort((a, b) => a.yr - b.yr).filter(s => tab === 'Todos' || (tab === 'Desafios' ? s.chal : tab === 'Civilização' ? s.civ : !s.civ && !s.chal && ERA[s.tech].g === tab)).map(s => `<button class="sc ${pickSc === s.id ? 'on' : ''}" data-a="sc" data-s="${s.id}">${thumb(s)}<div><span class="era ${s.tech === 'fan' ? 'fan' : ''}">${ERA[s.tech].n} · ${esc(s.y)}</span><h3>${esc(s.n)}</h3><p>${esc(s.d)}</p><small>${s.f.length} facções · ${MAPS[s.map].terr.length} territórios${airOf(s) ? ' · ' + airOf(s).n : ''}</small></div></button>`).join('');
  const sc = SCEN.find(s => s.id === pickSc);
  $('#pick').hidden = !sc;
  if (sc) {
    if (!sc.f.some(f => f.id === pickF && !f.late)) pickF = sc.f[0].id;
    $('#pickT').textContent = sc.n;
    $('#pickTech').innerHTML = `<b>${esc(ERA[sc.tech].n)}:</b> ${ERA[sc.tech].tech.map(esc).join(' ')}` + (sc.civ ? civOptsHtml() : '');
    $('#facsPick').innerHTML = sc.f.filter(f => !f.late).map(f => { const F = { ...f, obj: objOf(f, MAPS[sc.map], (sc.relics || []).map(n => idxOf(MAPS[sc.map])[n])) }; return `<button class="fp ${pickF === f.id ? 'on' : ''}" data-a="fp" data-f="${f.id}" style="--fc:${f.c}"><b>${esc(f.n)}</b><span>${esc(f.L)} · ${ABIL[f.ab][0]}</span><em>${esc(ABIL[f.ab][1])}</em><small>${esc(objText(F))}</small><small>${expand(MAPS[sc.map], f.t).length} territórios · estabilidade ${f.st} · frota ${f.nav || 1}${f.team ? ' · aliança' : ''}</small></button>`; }).join('');
    $('#diff').innerHTML = ['Fácil', 'Normal', 'Difícil'].map((t, k) => `<button class="${pickD === k ? 'on' : ''}" data-a="diff" data-d="${k}">${t}</button>`).join('');
    $('#lds').innerHTML = ldPickHtml(sc);
    $('#cons').innerHTML = ['Históricos', 'Sorteados'].map((t, k) => `<button class="${+pickR === k ? 'on' : ''}" data-a="cons" data-c="${k}" title="Históricos: cada rival usa o primeiro líder da lista. Sorteados: cada rival sorteia entre os seus.">${t}</button>`).join('');
    { const f = sc.f.find(x => x.id === pickF), Ls = leadersOf(sc.id, f), L = LEN[pickL] || Object.values(LEN)[0], ld = pickLd === -1 && myLd ? lcLeader(myLd) : Ls[pickLd] || Ls[0];
      $('#setSum').innerHTML = `<b>Resumo.</b> Você comanda ${esc(f.n)}${ld ? ' com ' + esc(ld.n) : ''}. <b>${['Fácil', 'Normal', 'Difícil'][pickD]}:</b> ${['os rivais recebem 1 reforço a menos por turno', 'sem ajustes para os rivais', 'os rivais recebem 2 reforços a mais por turno, atacam com menos vantagem e aproveitam em comida a produção das regiões sem obra'][pickD]}. <b>${L.n}:</b> ${L.r} rodadas, obras e tecnologias custam ×${L.k}, o objetivo precisa ser mantido por ${L.hold} turnos e ${L.leg} de legado vence. <b>Guerra naval, ${NVM[pickN][0]}:</b> ${esc(NVM[pickN][1])} <b>Líderes rivais, ${+pickR ? 'sorteados' : 'históricos'}:</b> ${+pickR ? 'cada rival sorteia um líder entre os seus, com outros traços e poderes, e cada partida fica diferente' : 'cada rival usa o seu líder histórico principal'}. <b>Armas nucleares, ${pickK ? 'ligadas' : 'desligadas'}:</b> ${pickK ? 'com Fissão e uma Usina Nuclear, qualquer um pode enriquecer urânio em segredo (pode ser descoberto) e ter até 3 ogivas; a bomba afasta os ataques da IA, custa caro por turno e, se usada, arrasa o alvo e põe o mundo inteiro contra quem usou' : 'a usina nuclear só dá energia, como no padrão'}.`; }
    $('#nuk').innerHTML = ['Desligadas', 'Ligadas'].map((t, k) => `<button class="${+pickK === k ? 'on' : ''}" data-a="nuk" data-k="${k}" title="${k ? 'Com Fissão e uma Usina Nuclear, dá para montar um programa nuclear e ter a bomba.' : 'A usina nuclear só dá energia.'}">${t}</button>`).join(''); // v109
    $('#nvm').innerHTML = Object.entries(NVM).map(([k, [n, d]]) => `<button class="${pickN === k ? 'on' : ''}" data-a="nvm" data-n="${k}" title="${esc(d)}">${n}</button>`).join(''); // v89
    $('#len').innerHTML = Object.entries(LEN).map(([k, L]) => `<button class="${pickL === k ? 'on' : ''}" data-a="len" data-l="${k}" title="Obras e tecnologias custam ×${L.k}; objetivo mantido por ${L.hold} turnos; ${L.leg} de legado vence.">${L.n} · ${L.r} rodadas</button>`).join('');
  }
}
function startScenario(id, fid, diff, quiet, len, ld = 0, rl = false, nv = 'trv', nk = false) {
  const sc = SCEN.find(s => s.id === id);
  G = newGame(sc, fid, diff, len, nv, nk); ldSetup(ld, rl); G.order.forEach(sqTurn); // v89: as frotas iniciais de todos já no começo // v40: líderes da partida
  $('#setup').hidden = true; $('#game').hidden = false; $('#game').classList.add('noside'); bt().hidden = true; $('#toast').hidden = true;
  $('#scT').textContent = `${sc.n} · ${sc.y}`;
  $('#credit').textContent = MAPS[sc.map].credit;
  buildMap(); render();
  if (quiet) return;
  const F = Fa(fid);
  modal(`<p class="kick">${esc(ERA[sc.tech].n)} · ${esc(sc.y)}</p><h2>${esc(sc.n)}</h2><p>${esc(sc.d)}</p><p>Você comanda <b style="color:${lc(F.c)}">${esc(F.n)}</b>. Líder: ${esc(F.L)}${F.Ly ? ' (' + esc(F.Ly) + ')' : ''}. ${ABIL[F.ab][0]}: ${esc(ABIL[F.ab][1])}${F.fx && F.fx.length ? ' Poder do líder: ' + esc(ldText(F.fx)) + '.' : ''}</p><p><b>Objetivo:</b> ${esc(objText(F))}</p>${sc.throne ? `<p><b>Trono:</b> também vence quem segura ${esc(sc.throne.cap)} e é reconhecido por ${sc.throne.n} casas (aliança, casamento ou trégua amistosa). O tutorial guiado mostra as estações e os diques.</p>` : sc.shadow ? '<p><b>A Sombra:</b> a Hoste espalha a Sombra a cada turno e vence se ela cobrir metade do mapa. O tutorial guiado mostra a Sombra, a magia e os artefatos.</p>' : ''}<p class="hint">Partida ${G.len.n.toLowerCase()}: ${G.rounds} rodadas. Cada turno: reforços, depois as ações que o seu ouro, tropas e prestígio permitirem (guerra, obras, sociedade e economia), e por fim o remanejamento. As obras e a pesquisa andam sozinhas de um turno para o outro. Também dá para vencer por legado: ${legWin()} pontos em tecnologias e construções. Objetivo e legado só valem a partir da rodada ${minWin()}.</p>`, [['Começar', () => loop(), 1], ['Tutorial guiado', () => { loop(); tutOffer(); }], ['Como jogar', () => { rules(); loop(); }]]);
}

// ---------- cliques ----------
// v57 (UI-31): tutorial guiado. Escurece a tela, ilumina a função ensinada e explica em um cartão ao lado.
// UI-35 (v60): barra de comandos sob o mapa. Tudo o que o jogador pode fazer no império fica a um toque, agrupado por tema;
// cada item diz o que faz, quanto custa e, quando está indisponível, o motivo por escrito
let cmdOpen = null, cmdAdv = [], cmdQ = '', cmdTurn = '', cmdEnd = '', cmdMilX = false; // v106: o quadro do turno abre em Militar (cmdMilX: lista de ordens aberta)
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// v61 (UI-36): palavras que o jogador digitaria para achar cada comando na busca
const CMDKW = { atk: 'atacar guerra invadir conquistar batalha frente', toMov: 'mover tropas remanejar deslocar', end: 'passar terminar fim turno vez', rec: 'tropas exercito soldados comprar reforco', merc: 'tropas exercito soldados contratar', air: 'aviao bombardear atacar', govm: 'politica religiao crenca civica panteao anarquia lei', figm: 'lider governador figura heroi nomear', fest: 'estabilidade felicidade revolta festa povo', colo: 'populacao nivel cidade aldeia migrar crescer', dipl: 'paz tregua alianca pacto guerra proposta acordo', infl: 'anexar neutro rebelde prestigio expandir', agit: 'sabotar estabilidade rival espiao revolta', routes: 'comercio ouro bens mercado porto dinheiro', tax: 'ouro dinheiro imposto cobrar', trade: 'trocar recursos comida producao cambio vender', cmdObr: 'construir construcao estrutura fila edificio erguer', techs: 'tecnologia ciencia saber pesquisar arvore', vicm: 'vencer objetivo ganhar legado dominacao', rules: 'manual ajuda como jogar', tut: 'ajuda aprender como jogar', save: 'gravar guardar', keys: 'teclado teclas' };
function cmdGroups() {
  const me = G.player, F = Fa(me), my = G.turnF === me && !G.over, tc = troopCost(me), noPA = F.pa < 1;
  const ph = G.over ? 'Partida encerrada.' : !my ? 'Aguarde a sua vez.' : '', mil = F.reinf > 0 ? 'Distribua os reforços primeiro.' : G.phase === 'mov' ? 'Os ataques deste turno já terminaram.' : '';
  const A = (k, ic, n, cost, d, why, on, a) => ({ a: a || 'act', k, ic, n, cost, d, why: on ? '' : ph || why || '', on });
  const P = (k, ic, n, d) => ({ a: 'ipan', k, ic, n, d, why: '' });
  const M = (a, ic, n, d, dot) => ({ a, k: '', ic, n, d, dot: !!dot, why: G.over ? 'Partida encerrada.' : '' });
  const gold = c => F.gold < c ? `Falta ouro: custa ${c} e você tem ${F.gold}.` : '', pa = noPA ? 'Sem ações disponíveis neste turno.' : '';
  const pend = ks => cmdAdv.some(x => ks.includes(x.k));
  const T = owned(me), rt = F.res && TK[F.res], inc = income(me), u = upkeepOf(me), net = inc.gold - u.b - u.t, nq = T.reduce((s, i) => s + G.q[i].length, 0);
  // [chave, ícone, nome, itens ou null, ação direta, ponto, estado em poucas palavras, pendências do conselheiro, atalho]
  return [
    ['mil', '⚔', 'Militar', [
      { a: 'tstep', k: 'atk', ic: '⚔', n: 'Atacar', cost: 'opcional', d: 'Clique num território seu e depois no vizinho inimigo: é só isso. Aqui você vê a lista de frentes com a chance de vencer em cada uma.', why: ph || mil, on: false },
      A('rec', '🪖', F.recOn ? 'Comprar tropas' : 'Recrutar', tc + '💰 por tropa', `Compre tropas na capital ou num ${sName('qua')}. Elas chegam no início do próximo turno.`, F.recOn ? '' : pa || gold(tc), G.mode === 'rec'),
      A('', '🗡', 'Mercenários', 2 * tc + '💰', 'Uma tropa já na capital, na hora. Uma vez por turno.', F.merc === G.round ? 'Já contratados neste turno.' : gold(2 * tc), false, 'merc'),
      { a: 'cardsGo', k: '', ic: '🃏', n: `Cartas ${F.cards.length}/5`, cost: 'grátis', d: 'Vantagens pontuais: cartas de guerra ao conquistar, cartas de gestão ao adotar uma cívica ou concluir uma maravilha. Usar uma carta não gasta ação. Abre a sua mão no painel do turno.', why: F.cards.length ? '' : 'Nenhuma carta na mão: conquiste um território, adote uma cívica ou conclua uma maravilha.', on: false },
      ...(G.nuk ? [M('nkm', '☢', 'Programa nuclear', nkState(me), false)] : []), // v109
      ...(G.air && F.planes ? [A('', '✈', `${G.air.n} (${F.planes})`, 'grátis', 'Bombardeie um alvo ao alcance. Não conquista território.', mil, G.mode === 'air', 'air')] : [])], null, pend(['sel']), F.camp ? 'atacando' : T.reduce((s, i) => s + G.tr[i], 0) + ' tropas', ['sel'], 'M'],
    ['obr', '🏗', 'Obras', null, 'cmdObr', pend(['works']), nq ? nq + ' na fila' : 'só produzindo', ['works'], 'O', 'Filas de construção e tudo o que dá para erguer em cada território.'],
    ['tec', '🔬', 'Pesquisa', null, 'techs', pend(['techs']), rt ? `${F.sci}/${techCost(rt, me)}` : 'escolher', ['techs'], 'T', 'Árvore de tecnologias: escolha o que pesquisar.'],
    ['gov', '🏛', 'Governo', [
      M('govm', '🏛', 'Governo e fé', 'Forma de governo, políticas, cívicas e crenças.', pend(['pol', 'civ', 'fe'])),
      M('figm', '👤', 'Personagens', 'Líder, grandes figuras e governadores dos territórios.', pend(['gvr', 'fig'])),
      A('fest', '🎉', 'Festividades', ECON.fest + '💰', '+15 de estabilidade e +4 de felicidade por 2 turnos. Gasta 5 de comida da capital.', pa || gold(ECON.fest)),
      A('colo', '🧳', 'Colonos', '3💰', 'Uma cidade sua perde 1 nível e uma aldeia sua vizinha sobe 1 nível.', pa || gold(3) || (coloPair(me) ? '' : 'Precisa de uma cidade sua ao lado de uma aldeia sua.'))], null, pend(['pol', 'civ', 'fe', 'gvr', 'fig']), anar(me) ? 'anarquia' : GOV[gov(me)].n, ['pol', 'civ', 'fe', 'gvr', 'fig'], 'G'],
    ['dip', '🤝', 'Diplomacia', [
      M('dipl', '🤝', 'Relações e acordos', 'Trégua, comércio, pesquisa, defesa mútua e aliança com cada facção.', pend(['dipl'])),
      A('infl', '⭐', 'Influenciar', 'prestígio', 'Anexe um território neutro ou rebelde vizinho sem lutar. Custa as tropas dele + 1 de prestígio.', pa, G.mode === 'infl'),
      A('agit', '🔥', 'Agitadores', ECON.agit + '⭐', 'Uma facção rival perde 15 de estabilidade.', pa || (F.pre < ECON.agit ? `Falta prestígio: custa ${ECON.agit} e você tem ${F.pre}.` : ''), G.mode === 'agit')], null, pend(['dipl']), G.offers.length ? G.offers.length + ' proposta(s)' : F.pre + ' prestígio', ['dipl'], 'D'],
    ['eco', '💰', 'Economia', [
      M('routes', '🚢', `Comércio e rotas ${myRoutes(me).length}/${routeMax(me)}`, 'Abra rotas entre mercados e portos para ganhar ouro, produção e bens.', pend(['routes'])),
      A('tax', '🧾', 'Impostos', 'grátis', `+${Math.ceil(T.length / 2)} de ouro agora, −8 de estabilidade.`, pa),
      A('trade', '⚖', F.tradeOn ? 'Câmbio aberto' : 'Câmbio', 'grátis', 'Troque recursos 2 por 1 (3 por 2 com a tecnologia de comércio) quantas vezes quiser no turno.', F.tradeOn ? '' : pa, F.tradeOn)], null, pend(['routes']), `rotas ${myRoutes(me).length}/${routeMax(me)}`, ['routes'], 'E'],
    ['vic', '🏆', 'Império', [
      M('vicm', '🏆', 'Caminhos de vitória', 'Todos os caminhos para vencer e o avanço de cada facção.'),
      P('obj', '🎯', 'Objetivo e líder', 'A meta do seu cenário, o que falta cumprir e os poderes do seu líder.'),
      P('facs', '👥', 'Facções', 'Poder, opinião e ameaça de cada rival, lado a lado.'),
      P('cron', '📜', 'Crônica', 'Tudo o que já aconteceu na partida e as tecnologias conhecidas.')], null, false, (ol => `objetivo ${ol.filter(x => x[1]).length}/${ol.length}`)(objLines(me)), [], 'V'],
  ];
}
const cmdItem = x => `<button class="cmi${x.on ? ' on' : ''}" role="menuitem" data-a="${x.a}"${x.k ? ` data-k="${x.k}"` : ''}${x.why ? ' aria-disabled="true"' : ''}><span class="ci">${x.ic}</span><span class="ct"><b>${esc(x.n)}${x.dot ? ' •' : ''}</b>${x.cost ? ` <small>${x.cost}</small>` : ''}<span class="cd">${esc(x.d)}</span>${x.why ? `<span class="cw">⚠ ${esc(x.why)}</span>` : x.on ? '<span class="cok">✓ ativo neste turno</span>' : ''}</span></button>`;
// busca: todas as palavras digitadas precisam aparecer no nome, na descrição ou nas palavras-chave do comando
function cmdFind(gs) {
  const X = (a, ic, n, d) => ({ a, k: '', ic, n, d, why: '' });
  const all = gs.flatMap(g => g[3] || [X(g[4], g[1], g[2], g[9])]).concat([X('tut', '🎓', 'Tutorial guiado', 'Um passeio pela tela, função por função.'), X('rules', '📖', 'Regras', 'O manual completo do jogo.'), X('save', '💾', 'Salvar', 'Guarda a partida neste aparelho.'), X('toMov', '➜', 'Remanejar tropas', 'Encerra os ataques do turno e libera mover tropas entre territórios seus vizinhos.'), X('end', '⏭', 'Encerrar turno', 'Passa a vez. Só exige que os reforços estejam distribuídos.')]);
  const ws = norm(cmdQ).split(/\s+/).filter(Boolean), hit = all.filter(x => { const t = norm(`${x.n} ${x.d} ${CMDKW[x.k || x.a] || ''}`); return ws.every(w => t.includes(w)); });
  return hit.length ? hit.map(cmdItem).join('') : '<p class="hint">Nada encontrado. Tente outra palavra, como "tropas", "ouro" ou "paz".</p>';
}
function cmdToggle(g, kb) { cmdOpen = cmdOpen === g ? null : g; cmdMilX = !!kb; cmdQ = ''; renderCmd(); const f = (kb || g === 'bus') && !tut && $('#cmd .cmdm input, #cmd .cmdm button'); if (f) f.focus(); }
function renderCmd(adv) {
  if (adv) cmdAdv = adv;
  const box = $('#cmd'); if (!box || !G || !G.player || !Fa(G.player)) return;
  const gs = cmdGroups(), open = gs.find(g => g[0] === cmdOpen && g[3]), bus = cmdOpen === 'bus';
  const fi = [...box.querySelectorAll('.cmdm input,.cmdm button')].indexOf(document.activeElement), sel = bus && $('#cmq') ? $('#cmq').selectionStart : null;
  const pend = ks => cmdAdv.filter(x => ks.includes(x.k)).map(x => `<div class="cmp"><span>${x.ic} ${esc(x.t)}</span><button class="mini pri" data-a="adv" data-k="${x.k}"${x.i != null ? ` data-i="${x.i}"` : ''}>${x.lab}</button></div>`).join('');
  const mil = cmdOpen === 'mil', mx = `<button class="ts mx${cmdMilX ? ' cur' : ''}" data-a="milx" aria-expanded="${cmdMilX}" title="Recrutar, mercenários, cartas e as outras ordens militares"><i>⚔</i><span>Ordens</span></button>`;
  box.innerHTML = (mil ? cmdTurn.replace('<!--mx-->', mx) : '') + (bus ? `<div class="cmdm" role="dialog" aria-label="Buscar comando"><input id="cmq" type="search" autocomplete="off" aria-label="O que você quer fazer?" placeholder="O que você quer fazer? Ex.: atacar, ouro, paz" value="${esc(cmdQ)}"><div id="cmr">${cmdFind(gs)}</div></div>`
    : open && (!mil || cmdMilX) ? `<div class="cmdm" role="menu" aria-label="${open[2]}"><p class="cmh">${open[1]} ${open[2]}<small>${esc(open[6])}</small></p>${pend(open[7])}${open[3].map(cmdItem).join('')}</div>` : '') +
    `<div class="cbar" role="toolbar" aria-label="Comandos do império">${gs.map(([g, ic, n, its, a, dot, st, , hk]) => { const on = its && its.some(x => x.on); return `<button class="cb${cmdOpen === g ? ' open' : ''}${on ? ' on' : ''}" data-a="${its ? 'cmd' : a}" data-g="${g}"${its ? ` aria-haspopup="menu" aria-expanded="${cmdOpen === g}"` : ''} title="${n}: ${esc(st)}${dot ? ', com pendência' : ''}. Tecla ${hk}."><span class="ci">${ic}</span><span>${n}</span><small class="cs">${esc(st)}</small>${dot ? '<i class="cdot"></i>' : ''}</button>`; }).join('')}<button class="cb bus${bus ? ' open' : ''}" data-a="cmd" data-g="bus" aria-expanded="${bus}" aria-label="Buscar comando" title="Buscar comando: digite o que você quer fazer. Tecla B ou /."><span class="ci">🔎</span><span class="cl">Buscar</span><small class="cs">tecla B</small></button>${cmdEnd}</div>`;
  const bb = $('#battle'); if (bb) bb.style.bottom = innerWidth > 820 ? box.offsetHeight + 18 + 'px' : ''; // a caixa da batalha fica sempre acima da barra (o quadro do turno muda de altura)
  const fs = [...box.querySelectorAll('.cmdm input,.cmdm button')];
  if (fi >= 0 && fs[fi] && !tut) { fs[fi].focus(); if (sel != null && fs[fi].id === 'cmq') fs[fi].setSelectionRange(sel, sel); } // a tela é redesenhada a cada ação: o foco e o cursor ficam onde estavam
}
// Cada passo: [alvo (seletor ou função), título, texto, preparo opcional]. O tutorial não muda a partida: só troca abas e devolve tudo ao sair.
const tutTab = (tab, sub) => () => { cmdOpen = null; sideOpen(); G.tab = tab; if (tab === 'imp') G.isub = sub || 'acoes'; if (tab === 'obr') G.osub = sub || 'fil'; if (tab === 'reg') { G.sel = Fa(G.player).capI; G.rsub = sub || 'fro'; } render(); };
const tutCmd = g => () => { tutTab('imp')(); cmdOpen = g; cmdMilX = true; cmdQ = ''; renderCmd(); const m = $('#cmd .cmdm'); if (m && innerWidth <= 820) m.style.maxHeight = '30dvh'; }; // no celular o menu encolhe para o cartão do tutorial caber acima dele
const tutMil = () => { tutTab('imp')(); cmdOpen = 'mil'; cmdMilX = false; renderCmd(); };
const tutFit = () => { vb = { x: 0, y: 0, w: G.m.w, h: G.m.h }; setVB(); };
const TUT = [
  [null, 'Bem-vindo a Soberania', 'Você comanda uma nação num mapa histórico: cresce, constrói, negocia e, quando precisar, guerreia. Este tutorial passa por toda a tela, uma função de cada vez. A parte iluminada é a que está sendo explicada. Use Avançar e Voltar, as setas do teclado, ou Esc para sair. Nada do que você vê aqui altera a sua partida.'],
  ['#top', 'Barra da partida', 'Aqui ficam o cenário e o ano, a rodada atual e o total de rodadas, e de quem é a vez. Nos botões: IA rápida (acelera os turnos rivais), os atalhos de teclado (no computador), este Tutorial, as Regras completas, Salvar e o Menu para sair.'],
  ['#map', 'O mapa', 'Cada área é um território. A cor mostra o dono; cinza é terra neutra, sem facção. Arraste para mover o mapa e use a roda do mouse ou a pinça dos dedos para aproximar. Clique num território para abrir a ficha dele no painel ao lado.', tutFit],
  [() => `#badges .b[data-i="${Fa(G.player).capI}"]`, 'O marcador de um território', 'O número é a quantidade de tropas. O anel dourado marca uma capital: perder a sua enfraquece muito o império. Embaixo vem o nome e, de Vila em diante, o porte (Vila, Cidade, Metrópole). Ao aproximar o mapa, a cidade aparece desenhada, com as obras que você construiu.', tutFit],
  ['#lens', 'Lentes do mapa', 'Trocam o que o mapa mostra. Dono: quem controla cada território. Relevo: o terreno desenhado, com as fronteiras em faixa. Terreno: planície, montanha, floresta, que mudam a defesa e o que dá para construir. Zonas: o que cada território produz. Recursos: jazidas e bens. Rede: quais territórios estão ligados à sua capital por estrada e porto. Mares: o nome de cada zona marítima e o litoral de cada uma.'],
  ['#zoom', 'Zoom', 'Aproximar, afastar e voltar ao mapa inteiro. De longe você vê cores, tropas e nomes; de perto, cidades, obras e caminhos.'],
  ['#actbar', 'O seu turno, passo a passo', 'O turno é livre: obras, pesquisa, governo, diplomacia e comércio podem ser feitos a qualquer momento. Só a parte militar tem ordem: 1 Distribuir os reforços, 2 Atacar, 3 Remanejar. Atacar e remanejar são opcionais; distribuir é obrigatório para encerrar o turno. Este quadro fica no tema Militar da barra de baixo: abre sozinho no começo do seu turno, para distribuir, e você o fecha ou reabre quando quiser. Depois de distribuir, atacar vale a qualquer momento do turno. Tocar numa etapa abre os detalhes dela no painel. ', tutMil],
  ['#phase', 'Etapa 1: Reforços', 'No começo do turno você recebe tropas novas. A conta aparece aqui: o porte dos seus territórios, as regiões completas, as capitais e os quartéis. Clique nos seus territórios no mapa para posicionar uma tropa por clique; com um território seu selecionado, a barra oferece pôr todas nele de uma vez. Reforce as fronteiras ameaçadas antes de pensar em atacar.', tutTab('imp')],
  ['#ptabs', 'O painel abre quando você pede', 'O painel lateral começa fechado, para o mapa ocupar a tela. Ele abre ao tocar num território (a ficha dele) ou pela barra de baixo: as etapas do turno, Obras e Império. O título diz o que está aberto e o ✕ fecha. O atalho I alterna entre o turno e a região; Esc fecha.', tutTab('imp')],
  ['#me .fh', 'A sua nação e o seu líder', 'O nome da facção, o líder com o traço dele e o governo atual. Em Poderes do líder você vê os bônus que valem a partida inteira. Cada líder puxa para um estilo de jogo: conquista, comércio, ciência ou fé.', tutTab('imp', 'obj')],
  ['#res', 'Os seis indicadores, sempre à vista', 'Ouro paga tropas, obras e manutenção; se faltar, soldados desertam. Saber alimenta a pesquisa. Prestígio é a moeda da diplomacia e da influência. Estabilidade baixa causa revoltas. Felicidade negativa corta 10% do ouro e do saber. Legado soma ciência, obras e cultura e é um dos caminhos para vencer. O número colorido é o ganho por turno; passe o cursor ou toque num indicador para ver de onde ele vem.', tutTab('imp')],
  ['#cmd', 'Barra de comandos', 'Tudo o que você pode fazer no império fica nesta barra, sempre à vista sob o mapa. Um toque abre o tema; cada item diz o que faz, quanto custa e, se estiver apagado, o motivo. Um ponto dourado avisa que há algo pendente naquele tema, e o menu mostra a pendência no alto, com o botão para resolver. No computador, cada tema traz embaixo o estado em poucas palavras: tropas, obras na fila, pesquisa, estabilidade, ouro.', tutCmd(null)],
  ['#cmd .cmdm', 'Militar', 'Atacar não exige declarar nada: basta ter distribuído os reforços. Recrutar compra tropas que chegam no turno seguinte. Mercenários chegam na hora e custam o dobro.', tutCmd('mil')],
  ['#cmd [data-g=obr]', 'Obras', 'Abre a lista de tudo o que dá para construir, separada por finalidade, e mostra em qual território cada obra cabe e em quantos turnos fica pronta.', tutCmd(null)],
  ['#cmd [data-g=tec]', 'Pesquisa', 'Escolha sempre uma pesquisa: sem ela, o saber do turno se perde. Cada tecnologia libera obras, unidades, governos ou bônus, e a árvore mostra o que leva a quê. A pesquisa anda sozinha de um turno para o outro.', tutCmd(null)],
  ['#cmd .cmdm', 'Governo', 'Governo e fé reúne a forma de governo (trocar custa turnos de anarquia), as políticas, as cívicas e as crenças, cada uma com o requisito e o motivo quando está bloqueada. Em Personagens você nomeia governadores para os territórios importantes; quem fica no posto vira veterano e rende mais. Festividades sobem a estabilidade; Colonos transferem população entre territórios vizinhos.', tutCmd('gov')],
  ['#cmd .cmdm', 'Diplomacia', 'Em Relações e acordos você vê a opinião de cada facção, com a agenda do líder dela (🎯), e propõe trégua, acordo comercial, pacto de pesquisa, defesa mútua e aliança; o jogo diz por escrito o que cada proposta faz e por que seria recusada. Influenciar anexa um vizinho neutro sem luta. Agitadores derrubam a estabilidade de um rival.', tutCmd('dip')],
  ['#cmd .cmdm', 'Economia', 'Comércio e rotas: cada mercado, porto e banco permite uma rota, que rende ouro, produção e bens; guerra ou perda de uma ponta desfaz a rota. Impostos dão ouro na hora e custam estabilidade. O Câmbio troca um recurso por outro.', tutCmd('eco')],
  ['#cmd .cmdm', 'Buscar', 'Não sabe onde fica alguma coisa? Toque na lupa e escreva o que quer fazer, com as suas palavras: atacar, ouro, paz, construir. A busca mostra os comandos que servem, já com custo, explicação e o motivo quando estão apagados. No teclado, B ou a barra / abrem a busca e Enter aciona o primeiro resultado.', () => { tutCmd('bus')(); cmdQ = 'ouro'; renderCmd(); }],
  ['#cmd .cmdm', 'Império', 'Caminhos de vitória mostra todos os caminhos para vencer e o quanto você e os rivais avançaram em cada um: além do objetivo do cenário, do legado e da dominação, há vitórias próprias, cada uma com a sua barra de progresso. Quem passa de 75% em alguma vira alvo de todos. Consulte antes de decidir no que investir. Os outros itens abrem no painel o objetivo do cenário e o seu líder, a comparação das facções e a crônica da partida.', tutCmd('vic')],
  ['#me .stabs', 'Seções do painel', 'Turno traz o que fazer agora: novidades, pendências e a etapa militar. Objetivo detalha a meta do cenário e o que falta. Facções compara poder, opinião e ameaça de cada rival. Crônica guarda tudo o que aconteceu na partida.', tutTab('imp')],
  ['.is-acoes .advr:not(.rep)', 'Conselheiro', 'A lista do que está parado ou esquecido neste turno: pesquisa não escolhida, vaga de política livre, governador sem posto, fronteira em risco. Cada linha tem o botão que resolve. Zere a lista antes de encerrar o turno.', tutTab('imp', 'acoes')],
  ['.is-acoes .rep', 'Desde o seu último turno', 'A partir da segunda rodada, este quadro abre o seu turno com o que mudou enquanto os rivais jogavam: territórios que você perdeu e para quem, ações contra você, o que aconteceu no seu império e o saldo de cada rival. O território que mudou de mãos pisca no mapa.', tutTab('imp', 'acoes')],
  ['#cards', 'Cartas', 'Você ganha uma carta de guerra em cada turno em que conquista um território, e uma carta de gestão a cada cívica adotada ou maravilha concluída, até cinco na mão. Cada carta dá uma vantagem pontual, e usá-la não gasta ação. Quem joga em paz também enche a mão.', tutTab('imp', 'acoes')],
  ['#works .kpis', 'Painel de Obras', 'O resumo da construção no império: quantos territórios estão em obra, quantos produzem pelo foco e em quantos ainda há algo a construir. Fila vazia não é pendência: a produção vira o recurso do foco, e você troca o foco na própria lista.', tutTab('obr', 'fil')],
  ['#works .stabs', 'Filas, Construir e Cadeias', 'Filas mostra o que cada território está construindo e quanto falta. Construir lista as obras por finalidade (comida, ouro, saber, defesa, cultura) e diz onde cada uma cabe. Cadeias mostra o que cada obra libera depois, para você planejar com antecedência.', tutTab('obr', 'fil')],
  ['#works .rbox', 'A fila de um território', 'Cada território tem a própria fila, com até três obras (cinco com a tecnologia de administração). A produção do território paga a obra aos poucos, turno a turno, e o prazo estimado aparece ao lado. Escolha a obra aqui ou clicando no território no mapa.', tutTab('obr', 'fil')],
  ['#info .kpis', 'Aba Região: a ficha do território', 'Tropas, porte e o que o território rende por turno em comida, produção, ouro e saber. A sobra de comida faz o território crescer em oito portes, de Aldeia a Megalópole, desde que haja moradia e emprego; portes maiores abrem mais zonas para construir. Com fome, ele encolhe.', tutTab('reg', 'fro')],
  ['#info .stabs', 'Fronteiras, Obras e Detalhes', 'Fronteiras lista os vizinhos com as ações possíveis. Obras mostra o que existe e o que dá para construir neste território. Detalhes traz terreno, jazidas, rede de estradas e explicações de cada número.', tutTab('reg', 'fro')],
  ['#info .rs', 'Fronteiras: atacar, influenciar e mover', 'Para cada vizinho você vê o dono, as tropas e o que pode fazer. Atacar mostra a chance de vencer, já com os bônus dos dois lados. Influenciar tenta trazer um território neutro sem luta, gastando prestígio. Mover leva tropas para um território seu. Quando uma ação não é possível, o motivo aparece escrito.', tutTab('reg', 'fro')],
  ['#actbar', 'Atacar', 'Clique num território seu e depois no vizinho inimigo: não há nada a declarar. Se faltarem reforços por distribuir, o jogo oferece colocá-los no território que ataca. O painel mostra as frentes abertas, com a chance de vencer em cada uma. Turnos seguidos com ataques cansam o povo. Atacar quem está em trégua ou é aliado abre antes um aviso com todas as consequências. ', () => { tutMil(); $('#phase').scrollIntoView({ block: 'nearest' }); }],
  ['#actbar', 'Remanejar e encerrar', 'Remanejar move tropas entre territórios seus vizinhos: cada tropa anda uma vez e sempre fica ao menos uma no lugar. Ao começar o remanejamento, os ataques do turno terminam, mas obras, pesquisa e governo continuam liberados. Encerrar turno fica na barra de baixo, ao lado de Buscar, e passa a vez (atalho Enter); se a pesquisa estiver parada ou houver proposta sem resposta, o jogo avisa antes. ', tutMil],
  ['#me .stabs [data-k=obj]', 'Como vencer', 'Cumpra o objetivo da sua facção e segure-o por alguns turnos seguidos, ou alcance a meta de legado, ou elimine os rivais. Objetivo e legado só valem depois do primeiro terço da partida, então os primeiros turnos são para crescer. Se as rodadas acabarem, vence quem mais cresceu. Você perde se ficar sem territórios.', tutTab('imp', 'acoes')],
  ['#top [data-a=tut]', 'Ajuda sempre à mão', 'Este tutorial pode ser reaberto aqui a qualquer momento. O botão do teclado lista os atalhos, Regras traz o manual completo e o Guia na seção Ações acompanha os seus primeiros turnos. Boa partida.'],
];
let tut = null, tutW = 0;
function tutOffer() { clearInterval(tutW); let n = 0; tutW = setInterval(() => { if (!G || G.over || ++n > 300) return clearInterval(tutW); if (G.turnF === G.player && $('#modal').hidden) { clearInterval(tutW); tutStart(); } }, 200); } // espera a vez do jogador
function tutStart() {
  if (!G || G.over || $('#game').hidden) return;
  if (G.turnF !== G.player || G.busy || !$('#modal').hidden) return toast('O tutorial abre na sua vez, com as janelas fechadas.');
  tut = { i: 0, tab: G.tab, isub: G.isub, osub: G.osub, rsub: G.rsub, sel: G.sel, ns: $('#game').classList.contains('noside'), vb: { ...vb }, foc: document.activeElement }; $('#tut').hidden = false; tutShow();
}
function tutEnd() {
  if (!tut) return; const t = tut; tut = null; $('#tut').hidden = true;
  G.tab = t.tab; G.isub = t.isub; G.osub = t.osub; G.rsub = t.rsub; G.sel = t.sel; cmdOpen = null; vb = t.vb; $('#game').classList.toggle('noside', !!t.ns); render(); setVB();
  try { localStorage.setItem('sob-tut', '1'); } catch (e) { /* armazenamento bloqueado: o tutorial só não fica marcado como visto */ }
  if (t.foc && t.foc.focus) t.foc.focus();
}
// v101 (FN-02, FN-03): um passo a mais, antes de "Como vencer", nos cenários com regras próprias
function tutSteps() {
  const sc = G && G.sc, x = !sc ? null : sc.shadow ? ['[data-l="sha"]', 'A Era da Sombra', 'Este cenário tem três regras próprias. A <b>Sombra</b> parte das terras da Hoste e se espalha a cada turno: território coberto (☁) perde comida e estabilidade, e o que estiver fraco ao lado da Hoste pode passar para ela; a lente Sombra, aqui, mostra o avanço. O Santuário da Luz contém e limpa. A <b>Magia</b> é uma seção própria em Pesquisa, com doze artes em três círculos. Os seis <b>artefatos</b> (◆) dão poder a quem controla o território onde estão. Uma coroa fraca pode ainda fazer o <b>Juramento</b> à Sombra, pela Diplomacia.']
    : sc.throne ? ['#round', 'A Maré de Sal', 'A estação do ano aparece aqui, ao lado da rodada: o verão dá comida, o inverno tira, e no começo de cada outono a tempestade testa os <b>Grandes Diques</b> a oeste; dique sem guarnição rompe, alaga a costa baixa e solta o Povo das Marés. Para vencer pelo <b>Trono</b>, segure Vasteira e seja reconhecido por 3 casas (aliança, casamento, ou trégua amistosa). O <b>Casamento</b> fica na Diplomacia e garante a sucessão quando o seu líder morrer de velho.'] : null;
  return x ? [...TUT.slice(0, -2), x, ...TUT.slice(-2)] : TUT;
}
function tutGo(d) { if (!tut) return; const n = tut.i + d; if (n >= tutSteps().length) return tutEnd(); if (n >= 0) { tut.i = n; tutShow(); } }
function tutShow() {
  const T = tutSteps(), [sel, title, text, pre] = T[tut.i], box = $('#tut'), hole = box.firstElementChild, card = box.lastElementChild;
  if (pre) pre();
  let el = sel ? document.querySelector(typeof sel === 'function' ? sel() : sel) : null;
  if (el && !el.getClientRects().length) el = null; // alvo que não existe agora (por exemplo, o relatório na 1ª rodada): explica com a tela toda escurecida
  if (el && !el.closest('svg')) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const d = el.closest('#side') ? stickB() + 10 - el.getBoundingClientRect().top : 0; if (d > 0) scrollBy(0, -d); }
  const last = tut.i === T.length - 1, miss = sel && !el;
  card.innerHTML = `<p class="kick">Tutorial · passo ${tut.i + 1} de ${T.length}</p><h3 id="tutT">${title}</h3><p>${text}</p>${miss ? '<p class="hint">Esta parte não está na tela agora; ela aparece quando houver o que mostrar.</p>' : ''}<div class="tutp" aria-hidden="true"><i style="width:${(tut.i + 1) / TUT.length * 100}%"></i></div><div class="row"><button data-a="tutx">Sair</button><span class="sp"></span><button data-a="tutp"${tut.i ? '' : ' disabled'}>← Voltar</button><button class="pri" data-a="tutn">${last ? 'Concluir' : 'Avançar →'}</button></div>`;
  tutPlace(el); card.querySelector('[data-a=tutn]').focus({ preventScroll: true });
}
const stickB = () => innerWidth <= 820 ? $('#mapw').getBoundingClientRect().bottom : 0; // base do mapa preso no alto (celular)
function tutPlace(el, again) {
  const box = $('#tut'), hole = box.firstElementChild, card = box.lastElementChild, W = innerWidth, H = innerHeight, m = 10;
  let r = el ? el.getBoundingClientRect() : { left: W / 2, top: H / 2, width: 0, height: 0 };
  const cut = el && W <= 820 && el.closest('#side') && !el.closest('#actbar,#ptabs'); // celular: o foco não invade as abas presas nem a barra de ação fixa
  const lo = cut ? $('#ptabs').getBoundingClientRect().bottom + 2 : 4, hi = cut ? ($('#actbar') || $('#cmd')).getBoundingClientRect().top - 4 : H - 4;
  const x = Math.max(4, r.left - 6), y = Math.max(lo, r.top - 6), w = Math.min(W - 4, r.left + r.width + 6) - x, h = Math.max(0, Math.min(hi, r.top + r.height + 6) - y);
  Object.assign(hole.style, el ? { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' } : { left: W / 2 + 'px', top: H / 2 + 'px', width: '0px', height: '0px' }); hole.classList.toggle('none', !el);
  card.style.maxWidth = Math.min(380, W - 2 * m) + 'px'; const cw = card.offsetWidth, ch = card.offsetHeight;
  let cx = (W - cw) / 2, cy = (H - ch) / 2;
  if (el) { // lado com mais espaço: embaixo, em cima, à esquerda, à direita; se nada couber, o canto oposto ao alvo
    const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const fit = [[x + w / 2 - cw / 2, y + h + m], [x + w / 2 - cw / 2, y - ch - m], [x - cw - m, y + h / 2 - ch / 2], [x + w + m, y + h / 2 - ch / 2]].map(([a, b]) => [cl(a, m, W - cw - m), cl(b, m, H - ch - m)]).find(([a, b]) => b >= y + h || b + ch <= y || a + cw <= x || a >= x + w);
    if (fit) [cx, cy] = fit;
    else if (!again && !el.closest('svg') && h + ch + 3 * m <= H) { // tela baixa: rola o alvo para logo abaixo do cartão e mede de novo
      el.style.scrollMarginTop = Math.max(ch + 2 * m + 6, el.closest('#side') ? stickB() + 10 : 0) + 'px'; el.scrollIntoView({ block: 'start', behavior: 'instant' }); el.style.scrollMarginTop = ''; return tutPlace(el, 1);
    } else { cx = x + w / 2 > W / 2 ? m : W - cw - m; cy = y + h / 2 > H / 2 ? m : H - ch - m; }
  }
  card.style.left = Math.max(m, Math.min(W - cw - m, cx)) + 'px'; card.style.top = Math.max(m, Math.min(H - ch - m, cy)) + 'px';
}
addEventListener('resize', () => { if (tut) tutShow(); });
document.addEventListener('click', e => {
  if (e.target.closest('#cmd [aria-disabled=true]') && !e.target.closest('.cend')) return; // item apagado: o motivo já está escrito nele
  if (e.target.closest('#cmd .cend[aria-disabled=true]') && G && G.turnF === G.player && !G.over) { cmdOpen = 'mil'; cmdMilX = false; renderCmd(); return toast('Distribua os reforços antes de encerrar o turno: toque nos seus territórios.'); }
  if (cmdOpen === 'mil' && e.target.closest('#map,#side,#actbar,#modal,#battle,[data-a=milx]')) { if (cmdMilX && e.target.closest('#map')) setTimeout(() => { cmdMilX = false; renderCmd(); }, 0); }
  else if (cmdOpen && !e.target.closest('[data-a=cmd],#cmq')) setTimeout(() => { cmdOpen = null; renderCmd(); }, 0); // qualquer clique fora fecha o menu de comandos
  const fh = e.target.closest('h4.fh4'); if (fh && !e.target.closest('button')) return foldToggle(fh);
  const el = e.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a;
  if (TIPS[a]) setTimeout(() => tipOnce(a), 0); // UI-12
  if (G && GUIDE.some(L => L.some(s => s[0] === a))) (G.guide = G.guide || {})[a] = 1;
  if (a === 'tab') { $('#setup').dataset.tab = el.dataset.t; showSetup(); }
  else if (a === 'sc') { pickSc = el.dataset.s; showSetup(); $('#pick').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'fp') { pickF = el.dataset.f; pickLd = 0; showSetup(); }
  else if (a === 'ldp') { pickLd = +el.dataset.k; showSetup(); }
  else if (a === 'ldc') { lcDraft = null; lcModal(); } else if (a === 'lct') lcToggle(el.dataset.k); // v107: criador de líder
  else if (a === 'diff') { pickD = +el.dataset.d; showSetup(); }
  else if (a === 'len') { pickL = el.dataset.l; showSetup(); }
  else if (a === 'nvm') { pickN = el.dataset.n; showSetup(); }
  else if (a === 'nuk') { pickK = el.dataset.k === '1'; showSetup(); } // v109
  else if (a === 'sqmv') { const b = +el.dataset.b; toast(sqMove(G.player, +el.dataset.z, b)); render(); zoneModal(b); }
  else if (a === 'zona') zoneModal(+el.dataset.zk);
  else if (a === 'frota') fleetModal();
  else if (a === 'cons') { pickR = !!+el.dataset.c; showSetup(); }
  else if (a === 'civo') { civSetup({ [el.dataset.k]: el.dataset.v }); showSetup(); }
  else if (a === 'civs' || a === 'civr') { const v = a === 'civr' ? Math.floor(Math.random() * 1e6) : Math.abs(parseInt($('#civSeed').value, 10)) || 1; civSetup({ seed: v }); showSetup(); }
  else if (a === 'start') startScenario(pickSc, pickF, pickD, false, pickL, pickLd, pickR, pickN, pickK);
  else if (a === 'resume') resume(el.dataset.n ? SLOT(el.dataset.n) : SAVE);
  else if (a === 'rules') rules(); else if (a === 'keys') keysModal();
  else if (a === 'tut') tutStart(); else if (a === 'tutn') tutGo(1); else if (a === 'tutp') tutGo(-1); else if (a === 'tutx') tutEnd();
  else if (a === 'menu') { if (G && !G.over) modal('<h2>Sair da partida?</h2><p>A partida fica salva do início do seu último turno.</p>', [['Sair', showSetup], ['Continuar jogando']]); else showSetup(); }
  else if (!G) return;
  else if (a === 'catalog') catalogModal();
  else if (a === 'routes') routesModal();
  else if (a === 'merc') { const e = act(G.player, 'merc'); toast(e || 'Mercenários na capital.'); render(); }
  else if (a === 'sup') { const e = openSup(G.player, +el.dataset.i, +$('#supTo').value, el.dataset.c); toast(e || 'Abastecimento aberto: começa no próximo turno.'); render(); }
  else if (a === 'routex') { const k = +el.dataset.k, r = G.routes[k]; if (r && r.k !== 'sup' && r.f === G.player && G.turnF === G.player) { G.routes.splice(k, 1); log(G.player, `Você fecha a ${RT[r.k].n.toLowerCase()} de ${tname(r.a)} a ${tname(r.b)}.`); toast('Rota fechada: a vaga está livre.'); } render(); routesModal(); }
  else if (a === 'supx') { const k = +el.dataset.k, r = G.routes[k]; if (r && r.k === 'sup' && r.f === G.player) { G.routes.splice(k, 1); log(G.player, `Abastecimento de ${tname(r.a)} para ${tname(r.b)} fechado.`); } render(); }
  else if (a === 'route') { const e = act(G.player, 'rota', +el.dataset.i, +el.dataset.j); toast(e || 'Rota aberta: começa a render no próximo turno.'); render(); routesModal(); }
  else if (a === 'demb') { const o = el.dataset.f, k = tk(G.player, o); if (G.emb.has(k)) G.emb.delete(k); else { G.emb.add(k); checkRoutes(); log(G.player, `Você declara embargo a ${fname(o)}.`); } render(); }
  else if (a === 'lens') { G.lens = el.dataset.l; renderMap(); }
  else if (a === 'zin') zoomBtn(1 / 1.4); else if (a === 'zout') zoomBtn(1.4); else if (a === 'zfit') { vb = { x: 0, y: 0, w: G.m.w, h: G.m.h }; setVB(); }
  else if (a === 'toMov') toPhase('mov'); else if (a === 'end') endAsk(); else if (a === 'milx') { cmdMilX = !cmdMilX; renderCmd(); }
  else if (a === 'tstep') { G.tab = 'imp'; G.isub = 'acoes'; sideOpen(); render(); $('#phase').scrollIntoView({ block: 'start' }); }
  else if (a === 'side') { $('#game').classList.toggle('noside'); render(); }
  else if (a === 'all') addAll();
  else if (a === 'ptab') { G.tab = el.dataset.k; sideOpen(); render(); }
  else if (a === 'stab') { G[el.dataset.g] = el.dataset.k; render(); }
  else if (a === 'bcat') { bcat = el.dataset.k; render(); }
  else if (a === 'sel') { if (G.tgt != null) return; G.sel = +el.dataset.i; G.tab = 'reg'; sideOpen(); render(); }
  else if (a === 'put1') { const i = +el.dataset.i, F = Fa(G.player); if (G.turnF === G.player && G.phase === 'ref' && G.own[i] === G.player && F.reinf > 0) { G.tr[i]++; F.reinf--; } render(); }
  else if (a === 'recAt' || a === 'bldAt' || a === 'inflAt' || a === 'atkFrom' || a === 'mvFrom') regionAct(a, +el.dataset.i, el.dataset.k, +el.dataset.j);
  else if (a === 'act') playerAct(el.dataset.k);
  else if (a === 'bld') playerAct('bld', el.dataset.k);
  else if (a === 'techs') techModal();
  else if (a === 'empire') empireModal();
  else if (a === 'goto') { e.preventDefault(); $('#modal').hidden = true; G.sel = +el.dataset.i; G.tab = 'reg'; sideOpen(); renderMap(); render(); }
  else if (a === 'works') { G.tab = 'obr'; sideOpen(); render(); }
  else if (a === 'cardsGo') { G.tab = 'imp'; G.isub = 'acoes'; cmdOpen = null; sideOpen(); render(); $('#cards').scrollIntoView({ block: 'start' }); }
  else if (a === 'ipan') { G.tab = 'imp'; G.isub = el.dataset.k; cmdOpen = null; sideOpen(); render(); }
  else if (a === 'foco' || a === 'focoAll') { const k = el.dataset.k, me = G.player; if (!FOCO[k] || focoWhy(me, k)) return; G.foc = G.foc || {}; (a === 'foco' ? [+el.dataset.i] : owned(me)).forEach(i => { if (G.own[i] === me) G.foc[i] = k; }); if (a === 'focoAll') toast(`${FOCO[k].n} é agora o foco de todas as suas regiões.`); render(); }
  else if (a === 'cmd') cmdToggle(el.dataset.g);
  else if (a === 'cmdObr') { sideOpen(); G.tab = 'obr'; G.osub = 'con'; render(); if (innerWidth <= 820) $('#works').scrollIntoView({ block: 'start' }); }
  else if (a === 'selObr') { G.sel = +el.dataset.i; G.tab = 'reg'; G.rsub = 'obr'; sideOpen(); render(); }
  else if (a === 'advgo') { sideOpen(); G.tab = 'imp'; G.isub = 'acoes'; render(); const e = $('.advr'); if (e) e.scrollIntoView({ block: 'nearest' }); }
  else if (a === 'adv') { const k = el.dataset.k; if (k === 'sel') { G.sel = +el.dataset.i; G.tab = 'reg'; G.rsub = 'fro'; sideOpen(); render(); } else if (k === 'works') { G.tab = 'obr'; G.osub = 'fil'; cmdOpen = null; sideOpen(); render(); } else if (['civ', 'pol', 'fe'].includes(k)) { gsub = k; govModal(); } else if (k === 'gvr' || k === 'fig') { fsub = k; figModal(); } else if (k === 'techs') techModal(); else if (k === 'dipl') diploModal(); else if (k === 'routes') routesModal(); }
  else if (a === 'gtab') { gsub = el.dataset.k; govModal(); }
  else if (a === 'fesel') { if (el.dataset.t === 'a') feA = el.dataset.k; else feB = el.dataset.k; govModal(); }
  else if (a === 'ftab') { fsub = el.dataset.k; figModal(); }
  else if (a === 'rush' || a === 'unq') { const F = Fa(G.player); let e = F.bldOn ? '' : act(G.player, 'obras'); if (!e) e = act(G.player, a, +el.dataset.i, +el.dataset.n); if (e) toast(e); render(); }
  else if (a === 'save') saveModal();
  else if (a === 'slot') { try { localStorage.setItem(SLOT(el.dataset.n), G.snap || snapshot()); toast('Partida salva no espaço ' + el.dataset.n + '.'); } catch (e) { toast('Não foi possível salvar neste navegador.'); } saveModal(); }
  else if (a === 'export') exportSave();
  else if (a === 'tech') { const e = act(G.player, 'res', el.dataset.k); if (e) toast(e); render(); techModal(); }
  else if (a === 'trd') { tradeRes(G.player, el.dataset.x, el.dataset.y); render(); tradeModal(); }
  else if (a === 'airgo') { document.querySelector('#modal').hidden = true; const j = +el.dataset.i, r = airStrike(G.player, j, el.dataset.k); if (!r) return toast('Missão indisponível.'); showAir(G.player, j, r); if (!Fa(G.player).planes) G.mode = null; render(); }
  else if (a === 'apat') { document.querySelector('#modal').hidden = true; toast(airPatrol(G.player)); if (!Fa(G.player).planes) G.mode = null; render(); }
  else if (a === 'air') { G.mode = G.mode === 'air' ? null : 'air'; G.card = null; if (G.mode) toast('Clique num alvo destacado ao alcance.'); render(); }
  else if (a === 'card') useCard(+el.dataset.h);
  else if (a === 'roll1') doRoll(false); else if (a === 'blitz') doRoll(true);
  else if (a === 'bclose') { hideBattle(); render(); }
  else if (a === 'govm') govModal();
  else if (a === 'nkm') nkModal(); // v109
  else if (a === 'nkf') { const j = +el.dataset.i; if (G.turnF !== G.player) return; modal(`<h2>☢ Bomba atômica sobre ${esc(tname(j))}?</h2><p>O território fica com 1 tropa, perde 2 níveis, todas as construções (menos maravilhas) e fica inutilizável por 20 turnos. Os vizinhos perdem metade das tropas. Todas as facções passam a odiar você e ganham motivo de guerra; você perde 20 de estabilidade e o mundo todo perde 5.</p>`, [['Lançar', () => { toast(nkFire(G.player, j) || 'A bomba caiu.'); render(); }], ['Cancelar', null, 1]]); }
  else if (a === 'figm') figModal();
  else if (a === 'fig') { const e = useFig(G.player, +el.dataset.n); if (e) toast(e); render(); figModal(); }
  else if (a === 'gvr') { const e = placeGovr(G.player, +el.dataset.i, el.dataset.k); toast(e || 'Governador nomeado.'); render(); if (el.closest('#modal')) figModal(); }
  else if (a === 'agh') { if (G.turnF !== G.player) return; toast(agHunt(G.player, +el.dataset.i)); render(); }
  else if (a === 'ags' || a === 'agr') { if (G.turnF !== G.player) return; const n = +el.dataset.n; toast(a === 'ags' ? agSend(G.player, n, +el.dataset.i) : agBack(G.player, n)); if (!$('#modal').hidden && a === 'agr') figModal(); render(); }
  else if (a === 'spy') { if (G.turnF !== G.player) return; const e = spy(G.player, +el.dataset.i, el.dataset.k); toast(e); render(); }
  else if (a === 'gv') { if (G.turnF !== G.player) return; const e = govAct(G.player, el.dataset.o, el.dataset.k, el.dataset.y); if (e) toast(e); render(); govModal(); }
  else if (a === 'occupy') occupy(); else if (a === 'move') doMove();
  else if (a === 'dipl') diploModal();
  else if (a === 'vicm') vicModal();
  else if (a === 'dprop') { const e = propose(G.player, el.dataset.f, el.dataset.k, +el.dataset.r); toast(e || 'Proposta aceita.'); render(); diploModal(); }
  else if (a === 'oath') { const w = oathWhy(G.player); if (!w) modal('<h2>Jurar à Sombra</h2><p>Sua facção passa a ser aliada da Hoste de Escarnegra, e não há volta.</p><ul><li>As outras coroas rompem tratados e entram em guerra com você.</li><li>+4 tropas na capital, +15 de estabilidade e +1 reforço por turno.</li><li>A Sombra cobre as suas terras, mas não tira comida nem as vira para a Hoste.</li><li>Escarnegra sai do seu objetivo.</li></ul>', [['Jurar', () => { swear(G.player); render(); }], ['Cancelar', null, 1]]); }
  else if (a === 'doff') { const x = G.offers.splice(+el.dataset.n, 1)[0]; if (x) { if (x.k === 'truce') { G.truce.add(tk(G.player, x.f)); log(G.player, `Você aceita a trégua de ${fname(x.f)}.`); } else sign(G.player, x.f, x.k); } render(); diploModal(); }
  else if (a === 'ddem') { const d = G.dem; if (d && Fa(G.player).gold >= d.g) { Fa(G.player).gold -= d.g; Fa(d.f).gold += d.g; remember(d.f, G.player, 'pagou nosso tributo', 10); remember(G.player, d.f, 'nos cobrou tributo', -15); log(G.player, `Você paga ${d.g} ouro de tributo a ${fname(d.f)}.`); G.dem = null; } render(); diploModal(); }
  else if (a === 'fund' || a === 'post') { if (G.turnF !== G.player) return; toast(civFound(G.player, +el.dataset.i, a === 'post') || (a === 'post' ? 'Posto avançado erguido.' : 'Aldeia fundada.')); render(); }
  else if (a === 'guidex') { guideSet(GUIDE.length); render(); }
  else if (a === 'buy') { toast(buyGood(G.player, el.dataset.d) || 'Bem comprado por 5 turnos.'); render(); routesModal(); }
  else if (a === 'corp') { if (G.turnF !== G.player) return; toast(openCorp(G.player, +el.dataset.i) || 'Filial aberta.'); render(); }
  else if (a === 'msl') { if (G.turnF !== G.player) return; toast(missile(G.player, +el.dataset.i, true) || 'Mísseis lançados.'); render(); }
  else if (a === 'vote') { G.cong.pv[el.dataset.k] = el.dataset.v === '1'; diploModal(); }
  else if (a === 'env') { const e = envoy(G.player, +el.dataset.i); toast(e || 'Enviado recebido.'); render(); }
  else if (a === 'dpro') dipl(el.dataset.f, 'pro'); else if (a === 'dbrk') dipl(el.dataset.f, 'brk'); else if (a === 'dok') dipl(el.dataset.f, 'ok'); else if (a === 'dno') dipl(null, 'no');
});
document.addEventListener('input', e => { if (e.target.id === 'mvR') $('#mvN').textContent = e.target.value; });
document.addEventListener('change', e => { if (e.target.id === 'fast' && G) G.fast = e.target.checked; if (e.target.id === 'imp' && e.target.files[0]) importSave(e.target.files[0]); });
// UI: atalhos de teclado. Enter = ação da fase; 1–6 lentes; + − 0 zoom; T G D V P letras dos painéis; ? lista.
const fire = a => { const b = document.createElement('button'); b.dataset.a = a; b.hidden = true; document.body.append(b); b.click(); b.remove(); };
const KEYS = { t: 'techs', g: 'govm', d: 'dipl', v: 'vicm', p: 'figm', o: 'works', c: 'routes', s: 'save', r: 'rules', '+': 'zin', '=': 'zin', '-': 'zout', '0': 'zfit' };
function keysModal() { modal(`<h2>Atalhos de teclado</h2><table class="rank"><tr><td>Enter</td><td>ação da fase (seguir, remanejar, encerrar turno)</td></tr><tr><td>Esc</td><td>fecha a janela ou cancela a seleção</td></tr><tr><td>1 a 6</td><td>lentes do mapa</td></tr><tr><td>+ − 0</td><td>aproximar, afastar, mapa inteiro</td></tr><tr><td>I</td><td>alterna as abas Império e Região</td></tr><tr><td>B ou /</td><td>buscar um comando pelo nome</td></tr><tr><td>M</td><td>comandos militares</td></tr><tr><td>E</td><td>comandos de economia</td></tr><tr><td>↑ ↓</td><td>andam pelos itens do menu aberto</td></tr><tr><td>T</td><td>tecnologias</td></tr><tr><td>G</td><td>governo e fé</td></tr><tr><td>D</td><td>diplomacia</td></tr><tr><td>V</td><td>vitórias</td></tr><tr><td>P</td><td>personagens</td></tr><tr><td>O</td><td>obras do império</td></tr><tr><td>C</td><td>comércio e rotas</td></tr><tr><td>S</td><td>salvar</td></tr><tr><td>R</td><td>regras</td></tr></table>`, [['Fechar']]); }
document.addEventListener('input', e => { if (e.target.id === 'cmq') { cmdQ = e.target.value; $('#cmr').innerHTML = cmdFind(cmdGroups()); } });
document.addEventListener('keydown', e => {
  const inp = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (e.ctrlKey || e.metaKey || e.altKey || (inp && e.target.id !== 'cmq')) return;
  if (tut) { // o tutorial prende o foco no cartão: Tab circula pelos botões, setas trocam de passo, Esc sai
    const bs = [...$('#tut').querySelectorAll('button:not([disabled])')];
    if (e.key === 'Tab') { e.preventDefault(); bs[(bs.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }
    else if (e.key === 'ArrowRight') tutGo(1); else if (e.key === 'ArrowLeft') tutGo(-1); else if (e.key === 'Escape') tutEnd();
    return;
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('h4.fh4')) { e.preventDefault(); return foldToggle(e.target); }
  const mo = !$('#modal').hidden;
  if (cmdOpen && !mo) { // menu de comandos (com janela aberta, Esc fecha a janela primeiro): Esc fecha, setas andam pelos itens, Enter na busca aciona o primeiro resultado
    if (e.key === 'Escape') { const g = cmdOpen; cmdOpen = null; renderCmd(); const b = $(`#cmd [data-g=${g}]`); if (b) b.focus(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const bs = [...$('#cmd').querySelectorAll('.cmdm input,.cmdm button')]; if (bs.length) { e.preventDefault(); bs[(bs.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); } return; }
    if (inp && e.key === 'Enter') { const b = $('#cmr .cmi:not([aria-disabled])'); if (b) b.click(); return; }
  }
  if (inp) return;
  if (e.key === 'Escape') { if (mo) { const b = $('#modal [data-esc]') || $('#modal [data-m]:last-of-type'); if (b) b.click(); return; } if (G && !G.busy && !G.pend) { hideBattle(); G.sel = null; G.card = null; G.mode = null; G.tab = 'imp'; $('#game').classList.add('noside'); render(); } return; }
  if (mo || !G || $('#game').hidden) return;
  if (e.key.toLowerCase() === 'i') { G.tab = G.tab === 'reg' ? 'imp' : 'reg'; sideOpen(); return render(); } // v49: alterna Império e Região
  const k = e.key.toLowerCase();
  if (k === 'enter') { if (e.target.closest && e.target.closest('button,a,[tabindex]')) return; const b = $('#battle:not([hidden]) button.pri:not(:disabled)') || $('#cmd .cend:not([aria-disabled])'); if (b) { e.preventDefault(); b.click(); } return; }
  if (/^[1-9]$/.test(k)) { const b = document.querySelectorAll('#lens button')[+k - 1]; if (b) b.click(); return; }
  if (k === '?') return keysModal();
  const hk = { m: 'mil', e: 'eco', b: 'bus', '/': 'bus' }[k]; if (hk) { e.preventDefault(); return cmdToggle(hk, true); }
  if (KEYS[k] && (G.turnF === G.player || /^(zin|zout|zfit|rules|vicm|techs)$/.test(KEYS[k]))) fire(KEYS[k]);
});

// v108: app instalável. No site publicado (https) o service worker guarda o jogo para jogar sem internet; a tela inicial
// oferece instalar quando o navegador permite, e no iPhone explica o caminho pelo Compartilhar. Aberto como arquivo, nada muda.
let instEv = null;
function instShow() {
  const el = $('#inst'); if (!el) return;
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  el.hidden = app || !(instEv || (ios && /^https/.test(location.protocol)));
  el.innerHTML = instEv ? '📲 <button class="mini pri" data-a="inst">Instalar o jogo</button> Fica na tela inicial e abre sem internet depois da primeira visita.' : '📲 Para instalar no iPhone ou iPad: toque em Compartilhar e depois em Adicionar à Tela de Início. Depois da primeira visita o jogo abre sem internet.';
}
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; instShow(); });
addEventListener('appinstalled', () => { instEv = null; instShow(); toast('Soberania instalado. Ele abre pela tela inicial, mesmo sem internet.'); });
document.addEventListener('click', e => { if (!e.target.closest('[data-a=inst]') || !instEv) return; const ev = instEv; instEv = null; ev.prompt(); ev.userChoice.finally(instShow); });
instShow();
initPan(); showSetup();
window.__sob = { get G() { return G; }, startScenario, loop, SCEN, resume, render, act, STRUCT };
