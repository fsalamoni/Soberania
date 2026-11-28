// Geometria plana comum: recorte, ponto do rótulo, vizinhanças e montagem de um mapa do maps.json.
export const W = 1000, H = 620;

export function clipHalf(ring, f) { // mantém f(p) <= 0, f linear
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const A = ring[i], Bp = ring[(i + 1) % ring.length], da = f(A), db = f(Bp);
    if (da <= 0) out.push(A);
    if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([A[0] + (Bp[0] - A[0]) * t, A[1] + (Bp[1] - A[1]) * t]); }
  }
  return out;
}
export const area = r => { let a = 0; for (let i = 0; i < r.length; i++) { const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length]; a += x0 * y1 - x1 * y0; } return a / 2; };
export function inside(rings, x, y) { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
export function segDist(px, py, [ax, ay], [bx, by]) { const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
export function label(rings) {
  const big = rings.slice().sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9]; big.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  let best = null, bd = -1; const N = 24;
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
    const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N; if (!inside([big], x, y)) continue;
    let d = 1e9; for (const r of rings) for (let k = 0; k < r.length; k++) d = Math.min(d, segDist(x, y, r[k], r[(k + 1) % r.length]));
    if (d > bd) { bd = d; best = [x, y]; }
  }
  if (!best) { const m = big.reduce((a, p) => [a[0] + p[0] / big.length, a[1] + p[1] / big.length], [0, 0]); best = m; }
  return best;
}
export const dstr = rings => rings.filter(r => Math.abs(area(r)) > 0.6).map(r => 'M' + r.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z').join('');
export function adjacency(all, tol = 1.2) {
  const grid = new Map(); const key = (x, y) => Math.round(x / tol) + ',' + Math.round(y / tol);
  all.forEach((rings, i) => rings.forEach(r => r.forEach(([x, y]) => { const k = key(x, y); if (!grid.has(k)) grid.set(k, new Set()); grid.get(k).add(i); })));
  const adj = new Set();
  for (const [k, s] of grid) {
    const [gx, gy] = k.split(',').map(Number);
    const near = new Set(s);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const o = grid.get((gx + dx) + ',' + (gy + dy)); if (o) o.forEach(v => near.add(v)); }
    const arr = [...near]; for (const a of s) for (const b of arr) if (a !== b) adj.add(Math.min(a, b) + '-' + Math.max(a, b));
  }
  return [...adj].map(s => s.split('-').map(Number));
}
export function finish(id, defs, allRings, bgD, opts = {}) {
  const names = defs.map(d => d[0]);
  const regions = [...new Set(defs.map(d => d[1]))];
  const adj = adjacency(allRings, opts.tol);
  const idx = n => { const i = names.indexOf(n); if (i < 0) throw new Error(id + ': território desconhecido ' + n); return i; };
  const sea = (opts.sea || []).map(([a, b, w]) => [idx(a), idx(b), w ? 1 : 0]);
  sea.forEach(([a, b]) => { if (!adj.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) adj.push([a, b]); });
  const terr = defs.map((d, i) => { const [x, y] = label(allRings[i]); return { n: d[0], r: regions.indexOf(d[1]), d: dstr(allRings[i]), x: +x.toFixed(1), y: +y.toFixed(1) }; });
  const lonely = terr.map((t, i) => i).filter(i => !adj.some(([a, b]) => a === i || b === i));
  if (lonely.length) console.warn(id, 'sem vizinhos:', lonely.map(i => names[i]));
  return { w: W, h: H, bg: bgD, regions, terr, adj, sea: sea.map(s => s) , credit: opts.credit };
}
