// Mapa inventado desenhado à mão (v97): o autor dá o contorno aproximado das terras, os lagos e a posição de cada
// território com nome e região; o resto sai daqui, sem sorteio de lugar:
//  1. a costa é o contorno deslocado por ruído fractal (golfos, cabos e enseadas de verdade, não um polígono liso);
//  2. cada território cresce a partir do seu ponto por um caminho de custo com ruído (fronteiras sinuosas, tamanhos
//     desiguais como num mapa real), só pela terra;
//  3. as fronteiras são traçadas uma vez só, como trechos entre encontros de três territórios ou da costa, e cada trecho
//     é simplificado e suavizado uma vez: dois vizinhos compartilham exatamente a mesma linha, sem frestas.
import fs from 'fs';
import { W, H, inside, finish } from './geom.mjs';

const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t);
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi), a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, s, o = 5) => { let t = 0, a = .5, n = 0; for (let k = 0; k < o; k++) { t += a * vnoise(x, y, s + k * 17); n += a; x *= 2.03; y *= 2.03; a *= .5; } return t / n; };

// spec: { seed, lands: [[[x,y],...]], lakes: [[[x,y],...]], warp: px, terr: [[nome, região, x, y, peso?]], sea: [[a, b]] }
export function drawn(id, spec) {
  const r = 2, GW = W / r, GH = H / r, N = GW * GH, S = spec.seed, A = spec.warp || 22;
  // 1. terra e água
  const land = new Uint8Array(N);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const x = (gx + .5) * r, y = (gy + .5) * r;
    const wx = x + A * (fbm(x / 110, y / 110, S) - .5) * 2 + A * .55 * (fbm(x / 28, y / 28, S + 5) - .5) * 2 + A * .2 * (fbm(x / 8, y / 8, S + 7) - .5) * 2;
    const wy = y + A * (fbm(x / 110 + 9, y / 110 + 4, S + 1) - .5) * 2 + A * .55 * (fbm(x / 28 + 3, y / 28 + 8, S + 6) - .5) * 2 + A * .2 * (fbm(x / 8 + 5, y / 8 + 2, S + 8) - .5) * 2;
    land[gy * GW + gx] = spec.lands.some(p => inside([p], wx, wy)) && !(spec.lakes || []).some(p => inside([p], wx, wy)) ? 1 : 0;
  }
  // 2. cada território cresce do seu ponto (Dijkstra com custo ruidoso; montanhas pesam mais pelo campo `peso`)
  const T = spec.terr, lab = new Int16Array(N).fill(-1), dist = new Float64Array(N).fill(Infinity);
  const heap = []; const push = (d, k, t) => { heap.push([d, k, t]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  T.forEach(([n, , x, y], t) => { let gx = Math.floor(x / r), gy = Math.floor(y / r), k = gy * GW + gx; if (!land[k]) { let best = -1, bd = 1e9; for (let j = 0; j < N; j++) if (land[j]) { const d = (j % GW - gx) ** 2 + (Math.floor(j / GW) - gy) ** 2; if (d < bd) { bd = d; best = j; } } k = best; console.warn(id, n, 'caiu no mar; movido', Math.round(Math.sqrt(bd) * r), 'px'); } dist[k] = 0; push(0, k, t); });
  const cost = k => { const x = k % GW * r, y = Math.floor(k / GW) * r; return .55 + 1.1 * fbm(x / 34, y / 34, S + 11, 4); };
  while (heap.length) {
    const [d, k, t] = pop(); if (d > dist[k] || lab[k] !== -1) continue; lab[k] = t;
    const gx = k % GW, gy = (k / GW) | 0, w = T[t][4] || 1;
    for (const [dx, dy, f] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]]) {
      const nx = gx + dx, ny = gy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = ny * GW + nx; if (!land[j] || lab[j] !== -1) continue;
      const nd = d + f * cost(j) / w; if (nd < dist[j]) { dist[j] = nd; push(nd, j, t); }
    }
  }
  if (process.env.DBG) fs.writeFileSync(process.env.DBG, `P2 ${GW} ${GH} 255\n` + Array.from(lab, (v, k) => process.env.DBGL ? land[k] * 200 : v < 0 ? 0 : 40 + (v * 37) % 215).join(' '));
  // 3. fronteiras: arestas entre células de rótulos diferentes, em vértices de canto (gx, gy) com chave gy*(GW+1)+gx
  const L = (gx, gy) => gx < 0 || gy < 0 || gx >= GW || gy >= GH ? -1 : lab[gy * GW + gx];
  const VW = GW + 1, edges = new Map(), adjV = new Map(); // aresta "u|v" -> par; vértice -> arestas
  const addE = (u, v, a, b) => { const key = u < v ? u + '|' + v : v + '|' + u; edges.set(key, [Math.min(a, b), Math.max(a, b)]); for (const z of [u, v]) { if (!adjV.has(z)) adjV.set(z, []); adjV.get(z).push(key); } };
  for (let gy = 0; gy <= GH; gy++) for (let gx = 0; gx <= GW; gx++) {
    if (gx < GW) { const a = L(gx, gy - 1), b = L(gx, gy); if (a !== b) addE(gy * VW + gx, gy * VW + gx + 1, a, b); }
    if (gy < GH) { const a = L(gx - 1, gy), b = L(gx, gy); if (a !== b) addE(gy * VW + gx, (gy + 1) * VW + gx, a, b); }
  }
  const other = (key, v) => { const [a, b] = key.split('|').map(Number); return a === v ? b : a; };
  const isNode = v => { const es = adjV.get(v); return es.length !== 2 || edges.get(es[0]).join() !== edges.get(es[1]).join(); };
  const used = new Set(), chains = [];
  const walk = (v0, e0) => { const pts = [v0]; let v = v0, e = e0; for (;;) { used.add(e); v = other(e, v); pts.push(v); if (isNode(v) || v === v0) break; const nx = adjV.get(v).find(k => !used.has(k)); if (!nx) break; e = nx; } return pts; };
  for (const [v, es] of adjV) if (isNode(v)) for (const e of es) if (!used.has(e)) chains.push({ pair: edges.get(e), pts: walk(v, e) });
  for (const [e] of edges) if (!used.has(e)) { const v = +e.split('|')[0]; chains.push({ pair: edges.get(e), pts: walk(v, e), loop: 1 }); }
  // simplifica (Ramer-Douglas-Peucker) e suaviza (Chaikin) cada trecho uma vez, com as pontas fixas
  const xy = v => [v % VW * r, Math.floor(v / VW) * r];
  const rdp = (P, eps) => { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]]; let im = 0, dm = 0; for (let i = 1; i < P.length - 1; i++) { const d = segD(P[i], a, b); if (d > dm) { dm = d; im = i; } } return dm > eps ? [...rdp(P.slice(0, im + 1), eps).slice(0, -1), ...rdp(P.slice(im), eps)] : [a, b]; };
  const segD = ([px, py], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
  const chaikin = (P, loop) => { let Q = P; for (let it = 0; it < 2; it++) { const o = loop ? [] : [Q[0]]; const n = Q.length - (loop ? 0 : 1); for (let i = 0; i < n; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; o.push([.75 * p[0] + .25 * q[0], .75 * p[1] + .25 * q[1]], [.25 * p[0] + .75 * q[0], .25 * p[1] + .75 * q[1]]); } if (!loop) o.push(Q[Q.length - 1]); Q = o; } return Q; };
  for (const c of chains) { let P = c.pts.map(xy); if (c.loop) { P = rdp(P, 1.6); if (P.length < 4) P = c.pts.map(xy); c.P = chaikin(P.slice(0, -1), 1); c.P.push(c.P[0]); } else c.P = chaikin(rdp(P, 1.6), 0); c.a = c.pts[0]; c.b = c.pts[c.pts.length - 1]; }
  // anéis de cada território: junta os trechos que o tocam pelas pontas
  const rings = T.map((_, t) => {
    const mine = chains.filter(c => c.pair[0] === t || c.pair[1] === t), out = [], left = new Set(mine.map((c, i) => i));
    for (const i of [...left]) if (mine[i].loop) { out.push(mine[i].P.slice(0, -1)); left.delete(i); }
    while (left.size) {
      const i0 = left.values().next().value; left.delete(i0); let ring = [...mine[i0].P], start = mine[i0].a, end = mine[i0].b;
      while (end !== start) { const i = [...left].find(i => mine[i].a === end || mine[i].b === end); if (i == null) break; left.delete(i); const c = mine[i]; const P = c.a === end ? c.P : [...c.P].reverse(); ring.push(...P.slice(1)); end = c.a === end ? c.b : c.a; }
      out.push(ring.slice(0, -1));
    }
    return out.filter(q => q.length >= 3);
  });
  const defs = T.map(([n, reg]) => [n, reg]);
  T.forEach(([n], t) => { if (!rings[t].length) console.warn(id, n, 'sem área'); });
  return finish(id, defs, rings, '', { tol: 1.5, sea: spec.sea || [], credit: 'Mapa original desenhado para o jogo.' });
}
