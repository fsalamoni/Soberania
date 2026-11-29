// Mapas inventados (fantasia). `node maps/fantasia.mjs [id...]` gera só estes mapas e os grava no maps.json,
// sem precisar das fontes reais; maps-build.mjs também os inclui ao refazer tudo.
import fs from 'fs';
import { W, H, clipHalf, inside, finish } from './geom.mjs';
import { drawn } from './desenho.mjs';
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// regions: [{n, names, core?}]; as primeiras (regions.length - ilhas) ficam no continente principal, em sentido horário a partir do norte; cada ilha vira uma região.
function fantasy(id, seed, regions, blobs, N, lakes) {
  const rnd = mulberry(seed);
  const blob = ([cx, cy, rx, ry, ph]) => { const r = []; for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; const k = 1 + .09 * Math.sin(3 * a + ph) + .06 * Math.sin(5 * a + ph * 2) + .03 * Math.sin(11 * a + ph); r.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return r; };
  const lands = blobs.map(blob);
  const inPoly = (r, x, y) => inside([r], x, y);
  const landOfPt = (x, y) => lands.findIndex(l => inPoly(l, x, y));
  const sites = []; let md = 70, tries = 0;
  while (sites.length < N + lakes) { tries++; if (tries > 6000) { md -= 4; tries = 0; } const x = rnd() * W, y = rnd() * H; if (landOfPt(x, y) < 0) continue; if (sites.every(s => Math.hypot(s[0] - x, s[1] - y) > md)) sites.push([x, y]); }
  const cellOf = i => { let p = [[0, 0], [W, 0], [W, H], [0, H]]; const s = sites[i]; sites.forEach((o, j) => { if (i === j) return; const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2, nx = o[0] - s[0], ny = o[1] - s[1]; p = clipHalf(p, q => (q[0] - mx) * nx + (q[1] - my) * ny); }); return p; };
  const cells = sites.map((_, i) => cellOf(i));
  const [bx, by] = blobs[0];
  const order = sites.map((s, i) => i).filter(i => landOfPt(...sites[i]) === 0).sort((a, b) => Math.hypot(sites[a][0] - bx, sites[a][1] - by) - Math.hypot(sites[b][0] - bx, sites[b][1] - by));
  const lakeIdx = new Set(order.slice(2, 2 + lakes));
  const keep = sites.map((s, i) => i).filter(i => !lakeIdx.has(i));
  const ringsAll = keep.map(i => lands.map(l => { let r = l; const c = cells[i]; for (let k = 0; k < c.length; k++) { const A = c[k], Bq = c[(k + 1) % c.length]; const nx = Bq[1] - A[1], ny = -(Bq[0] - A[0]); const sg = ((sites[i][0] - A[0]) * nx + (sites[i][1] - A[1]) * ny) > 0 ? -1 : 1; r = clipHalf(r, q => sg * ((q[0] - A[0]) * nx + (q[1] - A[1]) * ny)); if (r.length < 3) break; } return r.length >= 3 ? r : null; }).filter(Boolean));
  const pts = keep.map(i => sites[i]); const land = pts.map(p => landOfPt(p[0], p[1]));
  const islands = blobs.length - 1, K = regions.length - islands;
  // setores angulares no continente principal (horário a partir do norte)
  const ang = p => (Math.atan2(p[0] - bx, -(p[1] - by)) + Math.PI * 2) % (Math.PI * 2);
  // região com `core: r` (só a primeira): os territórios a menos de r do centro (em raios da elipse) formam o miolo do continente
  const core = regions[0].core || 0, [, , brx, bry] = blobs[0], C0 = core ? 1 : 0;
  const isCore = p => core && Math.hypot((p[0] - bx) / brx, (p[1] - by) / bry) < core;
  const reg = [];
  pts.forEach((p, i) => { if (land[i] === 0 && isCore(p)) reg[i] = 0; });
  const mainIdx = pts.map((p, i) => i).filter(i => land[i] === 0 && reg[i] === undefined).sort((a, b) => ang(pts[a]) - ang(pts[b]));
  mainIdx.forEach((i, k) => reg[i] = C0 + Math.min(K - C0 - 1, Math.floor(k * (K - C0) / mainIdx.length)));
  pts.forEach((p, i) => { if (land[i] > 0) reg[i] = K + land[i] - 1; });
  const used = regions.map(() => 0);
  const defs = pts.map((p, i) => { const R = regions[reg[i]]; const n = R.names[used[reg[i]]++] || R.n + ' ' + used[reg[i]]; return [n, R.n]; });
  const sea = [];
  for (let a = 0; a < lands.length; a++) for (let b = a + 1; b < lands.length; b++) {
    const pairs = []; pts.forEach((p, i) => pts.forEach((q, j) => { if (land[i] === a && land[j] === b) pairs.push([Math.hypot(p[0] - q[0], p[1] - q[1]), i, j]); }));
    pairs.sort((x, y) => x[0] - y[0]); const u = new Set(); let n = 0; for (const [, i, j] of pairs) { if (n >= 2) break; if (u.has(i) || u.has(j)) continue; u.add(i); u.add(j); sea.push([defs[i][0], defs[j][0]]); n++; }
  }
  return finish(id, defs, ringsAll, '', { tol: 2, sea, credit: 'Mapa original gerado para o jogo.' });
}
export const FANT = {
  cinzas: () => fantasy('cinzas', 1835, [
  { n: 'Norte Gelado', names: ['Fortenorte', 'Gelo-Fundo', 'Torre do Lobo', 'Bruma Alta', 'Vau dos Corvos', 'Pedra-Alva', 'Escarpa Branca'] },
  { n: 'Terras da Coroa', names: ['Trono de Cinzas', 'Porto Régio', 'Colina dos Reis', 'Sete Sinos', 'Ponte Velha', 'Muralha Real', 'Passo do Falcão'] },
  { n: 'Sul Dourado', names: ['Dunas de Âmbar', 'Oásis Partido', 'Salinas Negras', 'Cabo Serpente', 'Vinhedo Real', 'Campos de Ouro', 'Palmeiral'] },
  { n: 'Vale Fértil', names: ['Vale Rubro', 'Lago Prata', 'Bosque Sombrio', 'Matagal', 'Garganta', 'Moinhos', 'Pomar Antigo'] },
  { n: 'Arquipélago das Marés', names: ['Rochedo', 'Ilha Tormenta', 'Recife Sangrento', 'Farol Quebrado', 'Baía das Velas', 'Ilha do Sal', 'Marisma'] },
], [[410, 320, 300, 270, 1.2], [895, 300, 72, 200, 2.5]], 32, 2),
  runas: () => fantasy('runas', 777, [
  { n: 'Florestas Élficas', names: ['Sylvaren', 'Folha-Lua', 'Bosque Eterno', 'Clareira Prata', 'Lago dos Espelhos', 'Vale dos Ecos', 'Copa Alta'] },
  { n: 'Montanhas Anãs', names: ['Pedrafunda', 'Martelo Alto', 'Forja Rubra', 'Minas Fundas', 'Passo dos Gigantes', 'Pico do Dragão', 'Salão de Granito'] },
  { n: 'Ermos Orcs', names: ['Garra Rubra', 'Ermo Cinzento', 'Fosso dos Ossos', 'Planície Uivante', 'Charneca', 'Fenda Escura', 'Totem Negro'] },
  { n: 'Reinos Humanos', names: ['Altamar', 'Porto Claro', 'Campos de Trigo', 'Muralha Branca', 'Templo Solar', 'Brejo das Almas', 'Vila Coroada'] },
  { n: 'Ilha Arcana', names: ['Torre Velada', 'Cidadela das Runas', 'Ilha das Névoas', 'Círculo de Pedra', 'Jardim Astral'] },
  { n: 'Ilhas do Poente', names: ['Ilha Âmbar', 'Coroa do Mar', 'Recife Prateado', 'Dunas Sussurrantes', 'Cinzas Antigas'] },
], [[400, 330, 330, 260, 0.4], [880, 170, 90, 120, 3.1], [870, 480, 90, 100, 5.0]], 32, 2),
  // A Era da Sombra (FN-02), desenhado à mão (v97): península de bosques a noroeste, planícies ao norte com o Golfo das
  // Lanternas, a cordilheira cortando o continente de oeste a leste, estepe no leste, a cratera de Escarnegra com o lago
  // de fogo no sudeste, o delta de Ribamar no sudoeste e o arquipélago do Ocaso a oeste
  ondaril: () => drawn('ondaril', ONDARIL),
  halvorn: () => drawn('halvorn', HALVORN),
};
// v98 (FN-03): Halvorn, de A Maré de Sal. Costa oeste baixa e quase reta (a linha dos Grandes Diques), fiordes ao norte,
// o estuário de Vasteira entrando pela costa sul, colinas de minas a leste, sul semiárido e o arquipélago de Draemar ao largo.
const HALVORN = {
  seed: 4411, warp: 22,
  lands: [
    [[150, 190], [180, 150], [230, 110], [262, 120], [282, 175], [298, 172], [292, 100], [330, 60], [380, 42], [420, 78], [430, 142], [448, 140], [442, 60], [480, 40], [540, 38], [590, 70], [608, 132], [626, 130], [628, 62], [680, 40], [740, 30], [790, 28], [842, 16], [864, 46], [826, 92], [842, 140], [862, 200], [850, 262], [872, 322], [852, 368], [800, 384], [762, 398], [770, 420], [822, 424], [860, 446], [840, 500], [852, 528], [822, 572], [760, 592], [700, 596], [640, 576], [580, 592], [516, 596], [508, 520], [492, 472], [468, 472], [452, 520], [444, 596], [420, 582], [370, 562], [320, 578], [270, 542], [232, 512], [196, 528], [150, 562], [114, 582], [104, 558], [138, 522], [150, 472], [142, 400], [150, 330], [140, 260]],
    [[878, 150], [930, 140], [962, 175], [950, 230], [900, 240], [872, 200]],
    [[880, 280], [940, 268], [985, 300], [975, 360], [920, 372], [885, 340]],
    [[900, 420], [955, 412], [975, 450], [940, 485], [905, 470]],
    [[860, 520], [905, 515], [915, 555], [880, 580], [855, 560]],
  ],
  terr: [
    ['Invernal', 'Norte de Varn', 470, 105, 1.1], ['Fiorde Branco', 'Norte de Varn', 335, 95, 1.1], ['Pinhal Negro', 'Norte de Varn', 240, 150, 1.1], ['Pico Gelado', 'Norte de Varn', 590, 120, 1.1],
    ['Vigia do Norte', 'Norte de Varn', 720, 85, 1.1], ['Lagoa Fria', 'Norte de Varn', 380, 170, 1.1], ['Passo Nevado', 'Norte de Varn', 540, 175, 1.1],
    ['Dique Norte', 'Terras dos Diques', 185, 215], ['Polder Alto', 'Terras dos Diques', 262, 228], ['Grande Dique', 'Terras dos Diques', 170, 305], ['Polder Verde', 'Terras dos Diques', 245, 295],
    ['Polder Fundo', 'Terras dos Diques', 240, 375], ['Dique Sul', 'Terras dos Diques', 175, 412], ['Comporta Velha', 'Terras dos Diques', 215, 470],
    ['Ostrelha', 'Vales de Ostrel', 410, 265], ['Vau das Garças', 'Vales de Ostrel', 330, 235], ['Moinho Real', 'Vales de Ostrel', 495, 250], ['Ribeira Clara', 'Vales de Ostrel', 335, 330],
    ['Campos de Trigo', 'Vales de Ostrel', 425, 340], ['Ponte de Junco', 'Vales de Ostrel', 318, 432], ['Várzea Mansa', 'Vales de Ostrel', 360, 515],
    ['Vasteira', 'Vasteira', 440, 438], ['Mercado Novo', 'Vasteira', 388, 420, .9], ['Colina dos Regentes', 'Vasteira', 500, 382, .9], ['Porta do Sal', 'Vasteira', 540, 445, .9],
    ['Pedra Dourada', 'Colinas de Calder', 680, 285], ['Minas Fundas', 'Colinas de Calder', 755, 200], ['Colina do Touro', 'Colinas de Calder', 615, 225], ['Forja de Calder', 'Colinas de Calder', 770, 330],
    ['Vale do Cobre', 'Colinas de Calder', 610, 330], ['Monte Alto', 'Colinas de Calder', 680, 175], ['Penhasco Leste', 'Colinas de Calder', 830, 268],
    ['Solenne', 'Sul de Solenne', 690, 490, 1.15], ['Poço do Sol', 'Sul de Solenne', 780, 450, 1.15], ['Dunas Rubras', 'Sul de Solenne', 790, 540, 1.15], ['Estância Seca', 'Sul de Solenne', 600, 520, 1.15],
    ['Arroio das Pedras', 'Sul de Solenne', 620, 430, 1.15], ['Cabo do Sul', 'Sul de Solenne', 700, 565, 1.15], ['Vinhas Altas', 'Sul de Solenne', 548, 540, 1.15],
    ['Ilha do Farol', 'Ilhas de Draemar', 905, 172], ['Vela Rota', 'Ilhas de Draemar', 925, 215], ['Draemar', 'Ilhas de Draemar', 915, 308], ['Porto das Âncoras', 'Ilhas de Draemar', 952, 342],
    ['Ilha do Sargaço', 'Ilhas de Draemar', 935, 448], ['Rochedo Sul', 'Ilhas de Draemar', 882, 548],
  ],
  sea: [['Ilha do Farol', 'Minas Fundas'], ['Vela Rota', 'Draemar'], ['Draemar', 'Penhasco Leste'], ['Porto das Âncoras', 'Ilha do Sargaço'], ['Ilha do Sargaço', 'Poço do Sol'], ['Rochedo Sul', 'Dunas Rubras'], ['Ilha do Sargaço', 'Rochedo Sul']],
};
const ONDARIL = {
  seed: 2207, warp: 24,
  lands: [
    // costa norte com o Golfo das Lanternas (entra até Alvenor), cabo do Kurgan, costa leste com a Baía dos Cavalos,
    // o Mar de Cinza ao sul (separa Ribamar de Escarnegra), a península de Foz Dourada a oeste e a Baía das Garças
    [[150, 150], [196, 96], [236, 70], [272, 96], [304, 112], [338, 70], [372, 48], [430, 36], [492, 52], [520, 96], [532, 150], [546, 204], [566, 212], [582, 150], [598, 100], [640, 58], [700, 40], [756, 56], [800, 48], [852, 84], [912, 92], [948, 150],
     [934, 206], [956, 258], [930, 300], [904, 320], [944, 352], [972, 410], [948, 462], [902, 488], [880, 540], [830, 586], [760, 604], [690, 590], [632, 604], [584, 584], [556, 560], [554, 504], [540, 468], [526, 502], [522, 560], [512, 600], [460, 610], [408, 590], [356, 600],
     [300, 576], [262, 540], [222, 514], [176, 506], [150, 480], [176, 452], [228, 444], [246, 420], [232, 392], [196, 370], [156, 358], [130, 318], [148, 278], [124, 236], [136, 196]],
    [[42, 238], [84, 222], [112, 248], [104, 290], [76, 300], [46, 280]],
    [[60, 318], [96, 312], [104, 352], [78, 372], [52, 352]],
    [[52, 404], [100, 392], [126, 424], [112, 472], [74, 482], [46, 450]],
    [[150, 544], [194, 532], [210, 566], [176, 590], [146, 574]],
  ],
  lakes: [[[672, 468], [706, 458], [732, 476], [736, 510], [710, 530], [676, 524], [660, 498]]],
  terr: [
    ['Elarion', 'Bosques de Elarion', 252, 180], ['Árvore-Mãe', 'Bosques de Elarion', 330, 150], ['Clareira da Lua', 'Bosques de Elarion', 196, 252],
    ['Bosque Cantante', 'Bosques de Elarion', 226, 116], ['Riacho de Prata', 'Bosques de Elarion', 302, 236], ['Lago das Garças', 'Bosques de Elarion', 178, 312],
    ['Alvenor', 'Reino de Alvenor', 506, 172, 1.1], ['Campos de Linho', 'Reino de Alvenor', 626, 196, 1.1], ['Torre Alva', 'Reino de Alvenor', 446, 140], ['Vau do Cervo', 'Reino de Alvenor', 404, 214],
    ['Colina das Bandeiras', 'Reino de Alvenor', 706, 132], ['Mosteiro da Aurora', 'Reino de Alvenor', 640, 92], ['Aldeia dos Moinhos', 'Reino de Alvenor', 486, 232], ['Planície Ventosa', 'Reino de Alvenor', 384, 106],
    ['Grannhal', 'Cordilheira de Grannhal', 520, 302, .85], ['Bigorna Alta', 'Cordilheira de Grannhal', 440, 290, .85], ['Passo do Martelo', 'Cordilheira de Grannhal', 604, 290, .85], ['Salão das Runas', 'Cordilheira de Grannhal', 360, 318, .85],
    ['Pico Cinzento', 'Cordilheira de Grannhal', 684, 318, .85], ['Garganta Funda', 'Cordilheira de Grannhal', 566, 362, .85], ['Portão de Pedra', 'Cordilheira de Grannhal', 470, 352, .85],
    ['Sarn', 'Estepes de Sarn', 832, 300, 1.25], ['Mar de Capim', 'Estepes de Sarn', 866, 216, 1.25], ['Pedra do Khagan', 'Estepes de Sarn', 762, 246, 1.25], ['Poço dos Cavalos', 'Estepes de Sarn', 894, 384, 1.25],
    ['Colinas Vermelhas', 'Estepes de Sarn', 772, 398, 1.25], ['Kurgan Antigo', 'Estepes de Sarn', 806, 150, 1.25], ['Rio Seco', 'Estepes de Sarn', 846, 466, 1.25],
    ['Escarnegra', 'Terras de Escarnegra', 650, 452], ['Campo de Vidro', 'Terras de Escarnegra', 742, 446], ['Borda da Cratera', 'Terras de Escarnegra', 774, 520], ['Torre da Brasa', 'Terras de Escarnegra', 704, 560],
    ['Vale das Fumaças', 'Terras de Escarnegra', 628, 546], ['Brejo de Cinza', 'Terras de Escarnegra', 588, 500], ['Charco Fundo', 'Terras de Escarnegra', 618, 404],
    ['Ribamar', 'Liga de Ribamar', 330, 522, 1.1], ['Foz Dourada', 'Liga de Ribamar', 278, 466], ['Ponte dos Mercadores', 'Liga de Ribamar', 420, 452], ['Porto Salgado', 'Liga de Ribamar', 438, 540],
    ['Vinhas do Sul', 'Liga de Ribamar', 366, 398], ['Feira de Lúmen', 'Liga de Ribamar', 504, 446], ['Eclusa Velha', 'Liga de Ribamar', 500, 530],
    ['Farol do Ocaso', 'Ilhas do Ocaso', 74, 268], ['Ilha das Gaivotas', 'Ilhas do Ocaso', 80, 330], ['Ilha da Bruma', 'Ilhas do Ocaso', 88, 418], ['Baía Quieta', 'Ilhas do Ocaso', 94, 462], ['Recife Azul', 'Ilhas do Ocaso', 172, 556],
  ],
  sea: [['Farol do Ocaso', 'Clareira da Lua'], ['Ilha das Gaivotas', 'Lago das Garças'], ['Ilha da Bruma', 'Foz Dourada'], ['Recife Azul', 'Ribamar'], ['Ilha das Gaivotas', 'Ilha da Bruma'], ['Baía Quieta', 'Recife Azul'], ['Farol do Ocaso', 'Ilha das Gaivotas']],
};
if (process.argv[1] && process.argv[1].endsWith('fantasia.mjs')) {
  const F = new URL('maps.json', import.meta.url), M = JSON.parse(fs.readFileSync(F, 'utf8'));
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(FANT)) { const z = M[id] && M[id].zones; M[id] = FANT[id](); if (z) M[id].zones = z; console.log(id, M[id].terr.length, 'territórios', M[id].adj.length, 'vizinhanças'); }
  fs.writeFileSync(F, JSON.stringify(M));
}
