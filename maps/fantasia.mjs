// Mapas inventados (fantasia). `node maps/fantasia.mjs [id...]` gera só estes mapas e os grava no maps.json,
// sem precisar das fontes reais; maps-build.mjs também os inclui ao refazer tudo.
import fs from 'fs';
import { W, H, clipHalf, inside, finish } from './geom.mjs';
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
  // A Era da Sombra (FN-02): cordilheira no miolo; em volta, do norte em sentido horário, planícies, estepe, cratera, rio e floresta; ilhas a oeste
  ondaril: () => fantasy('ondaril', 2207, [
  { n: 'Cordilheira de Grannhal', core: .42, names: ['Grannhal', 'Bigorna Alta', 'Passo do Martelo', 'Salão das Runas', 'Pico Cinzento', 'Garganta Funda', 'Portão de Pedra', 'Minas de Cobre-Velho'] },
  { n: 'Reino de Alvenor', names: ['Alvenor', 'Campos de Linho', 'Torre Alva', 'Vau do Cervo', 'Colina das Bandeiras', 'Mosteiro da Aurora', 'Aldeia dos Moinhos', 'Planície Ventosa', 'Marco do Norte'] },
  { n: 'Estepes de Sarn', names: ['Sarn', 'Mar de Capim', 'Pedra do Khagan', 'Poço dos Cavalos', 'Colinas Vermelhas', 'Kurgan Antigo', 'Rio Seco', 'Acampamento do Vento'] },
  { n: 'Terras de Escarnegra', names: ['Escarnegra', 'Brejo de Cinza', 'Borda da Cratera', 'Campo de Vidro', 'Torre da Brasa', 'Vale das Fumaças', 'Charco Fundo', 'Ermo Queimado'] },
  { n: 'Liga de Ribamar', names: ['Ribamar', 'Foz Dourada', 'Ponte dos Mercadores', 'Porto Salgado', 'Vinhas do Sul', 'Feira de Lúmen', 'Eclusa Velha', 'Cais das Lanternas'] },
  { n: 'Bosques de Elarion', names: ['Elarion', 'Árvore-Mãe', 'Clareira da Lua', 'Bosque Cantante', 'Riacho de Prata', 'Lago das Garças', 'Copa dos Ventos', 'Raiz Antiga'] },
  { n: 'Ilhas do Ocaso', names: ['Farol do Ocaso', 'Ilha das Gaivotas', 'Recife Azul', 'Ilha da Bruma', 'Baía Quieta'] },
], [[530, 315, 370, 270, 2.1], [70, 300, 48, 150, 4.4]], 46, 1),
};
if (process.argv[1] && process.argv[1].endsWith('fantasia.mjs')) {
  const F = new URL('maps.json', import.meta.url), M = JSON.parse(fs.readFileSync(F, 'utf8'));
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(FANT)) { const z = M[id] && M[id].zones; M[id] = FANT[id](); if (z) M[id].zones = z; console.log(id, M[id].terr.length, 'territórios', M[id].adj.length, 'vizinhanças'); }
  fs.writeFileSync(F, JSON.stringify(M));
}
