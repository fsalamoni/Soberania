// Gera o relevo de um mapa a partir de elevação real (AWS Terrain Tiles, formato terrarium, dados abertos):
//   maps/relevo/<id>-s.webp  sombreado em cinza (multiplica sobre as cores dos donos)
//   maps/relevo/<id>-c.webp  relevo colorido por altitude e sombreado (visão Relevo)
// Só a terra do mapa recebe relevo (máscara = territórios + fundo), então costa e divisas casam com o desenho.
// Uso: node relevo.js <id> <pasta de ladrilhos z-x-y.png> <z> <exagero vertical> [world-atlas countries-50m.json]
// Mapas inventados (v93): node relevo.js <id> fant <exagero vertical> [semente]. Sem dado real, a altitude nasce do
// terreno de cada território em src/geo.js (montanha, colina, pântano...), suavizada entre vizinhos e com ruído fractal
// determinístico: serras com cristas, colinas onduladas, costa baixa. Cores do terreno (areia, tundra, alagado, mata) por cima.
// Precisa de playwright (Chromium) e de d3-array, d3-geo e topojson-client em node_modules ao lado.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , ID, TILES, Z0, EX0, W50] = process.argv, FANT = TILES === 'fant', Z = FANT ? 0 : Z0, EX = FANT ? Z0 : EX0, SEED = FANT ? +(EX0 || 7) : 0;
const NM = path.join(__dirname, 'node_modules');
const MAPS = JSON.parse(fs.readFileSync(path.join(__dirname, 'maps.json'), 'utf8')), m = MAPS[ID];
const { PROJ, DRY } = FANT ? { PROJ: {}, DRY: {} } : require('./proj.js')(m);
// terreno de cada território (primeira letra do valor em GEO[id], src/geo.js)
const TER = (() => { if (!FANT) return null; const g = fs.readFileSync(path.join(__dirname, '../src/geo.js'), 'utf8'), a = g.indexOf('\n  ' + ID + ': {'); if (a < 0) throw new Error('sem GEO para ' + ID); const blk = g.slice(a + 1, g.indexOf('\n  },', a + 1)), T = {}; for (const [, n, v] of blk.matchAll(/'([^']+)': '([a-z])/g)) T[n] = v; return m.terr.map(t => { if (!T[t.n]) throw new Error('sem terreno: ' + t.n); return T[t.n]; }); })();
(async () => {
  if (!FANT && !PROJ[ID]) throw new Error('sem projeção para ' + ID);
  const tiles = FANT ? [] : fs.readdirSync(TILES).filter(f => f.startsWith(Z + '-')).map(f => { const [, x, y] = f.replace('.png', '').split('-').map(Number); return { x, y, u: 'data:image/png;base64,' + fs.readFileSync(path.join(TILES, f)).toString('base64') }; });
  const b = await chromium.launch(), p = await b.newPage();
  if (!FANT) for (const f of ['d3-array/dist/d3-array.min.js', 'd3-geo/dist/d3-geo.min.js', 'topojson-client/dist/topojson-client.min.js']) await p.addScriptTag({ path: path.join(NM, f) });
  if (W50) await p.evaluate(s => { window.WORLD50 = JSON.parse(s); }, fs.readFileSync(W50, 'utf8'));
  const out = await p.evaluate(async ({ m, tiles, z, ex, projSrc, dry, ter, seed }) => {
    const proj = ter ? null : eval(projSrc), S = 1.6, PW = Math.round(m.w * S), PH = Math.round(m.h * S);
    // mosaico de elevação
    const tx0 = ter ? 0 : Math.min(...tiles.map(t => t.x)), ty0 = Math.min(...tiles.map(t => t.y)), TW = (Math.max(...tiles.map(t => t.x)) - tx0 + 1) * 256, TH = (Math.max(...tiles.map(t => t.y)) - ty0 + 1) * 256;
    const mc = new OffscreenCanvas(ter ? 1 : TW, ter ? 1 : TH), mx = mc.getContext('2d');
    if (!ter) await Promise.all(tiles.map(async t => { const im = await createImageBitmap(await (await fetch(t.u)).blob()); mx.drawImage(im, (t.x - tx0) * 256, (t.y - ty0) * 256); }));
    const raw = ter ? [] : mx.getImageData(0, 0, TW, TH).data, E = new Float32Array(ter ? 0 : TW * TH);
    for (let i = 0; i < E.length; i++) E[i] = raw[i * 4] * 256 + raw[i * 4 + 1] + raw[i * 4 + 2] / 256 - 32768;
    const N = 2 ** z * 256;
    const elev = (lon, lat) => { const px = (lon + 180) / 360 * N - tx0 * 256, l = lat * Math.PI / 180, py = (1 - Math.log(Math.tan(l) + 1 / Math.cos(l)) / Math.PI) / 2 * N - ty0 * 256; const x0 = Math.floor(px), y0 = Math.floor(py); if (x0 < 0 || y0 < 0 || x0 >= TW - 1 || y0 >= TH - 1) return 0; const fx = px - x0, fy = py - y0, k = y0 * TW + x0; return E[k] * (1 - fx) * (1 - fy) + E[k + 1] * fx * (1 - fy) + E[k + TW] * (1 - fx) * fy + E[k + TW + 1] * fx * fy; };
    // máscara de terra: o mesmo desenho do jogo (antes da altura: o modo inventado usa a costa)
    const lc = new OffscreenCanvas(PW, PH), lx = lc.getContext('2d'); lx.scale(S, S); lx.fillStyle = '#fff';
    [m.bg, ...m.terr.map(t => t.d)].filter(Boolean).forEach(d => lx.fill(new Path2D(d)));
    const land = lx.getImageData(0, 0, PW, PH).data;
    // território de cada pixel (também serve às estradas)
    const ic = new OffscreenCanvas(PW, PH), ix = ic.getContext('2d'); ix.scale(S, S);
    m.terr.forEach((t, i) => { ix.fillStyle = `rgb(${(i + 1) & 255},${(i + 1) >> 8},0)`; ix.fill(new Path2D(t.d)); });
    const idd = ix.getImageData(0, 0, PW, PH).data, ID = new Int16Array(PW * PH).fill(-1);
    for (let k = 0; k < ID.length; k++) { const a = idd[k * 4 + 3]; if (a === 255) ID[k] = idd[k * 4] + idd[k * 4 + 1] * 256 - 1; else if (a) ID[k] = -2; } // -2 = beira (vale para qualquer um)
    // altura em cada pixel do mapa
    const H = new Float32Array(PW * PH), LL = new Float32Array(PW * PH * 2);
    let pm, W = null;
    if (!ter) {
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x; const g = proj.invert([(x + .5) / S, (y + .5) / S]); if (!g) continue; LL[2 * k] = g[0]; LL[2 * k + 1] = g[1]; H[k] = Math.max(0, elev(g[0], g[1])); }
      // tamanho do pixel em metros (no centro) para a inclinação
      const c0 = proj.invert([m.w / 2, m.h / 2]), c1 = proj.invert([m.w / 2 + 1 / S, m.h / 2]); pm = d3.geoDistance(c0, c1) * 6371000;
    } else {
      // v93: relevo inventado. Ruído de valor com hash (sem Math.random: mesma semente, mesmo mapa)
      pm = 1500;
      const hs = (x, y) => { let h = (x * 374761393 + y * 668265263 + seed * 144665) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hs(xi, yi), b = hs(xi + 1, yi), c = hs(xi, yi + 1), d = hs(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
      const fbm = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); a *= .5; f *= 2.03; } return s / (1 - .5 ** o); };
      const rdg = (x, y, o) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(2 * vn(x * f + 17, y * f + 31) - 1)) ** 2; a *= .5; f *= 2.03; } return s / (1 - .5 ** o); };
      // desfoque em caixa separável, 3 passadas (quase gaussiano): o terreno de um território invade de leve o vizinho
      const blur = (A, r) => { const B = new Float32Array(A.length); for (let p = 0; p < 3; p++) { for (let y = 0; y < PH; y++) { let s = 0; for (let x = -r; x <= r; x++) s += A[y * PW + Math.min(PW - 1, Math.max(0, x))]; for (let x = 0; x < PW; x++) { B[y * PW + x] = s / (2 * r + 1); s += A[y * PW + Math.min(PW - 1, x + r + 1)] - A[y * PW + Math.max(0, x - r)]; } } for (let x = 0; x < PW; x++) { let s = 0; for (let y = -r; y <= r; y++) s += B[Math.min(PH - 1, Math.max(0, y)) * PW + x]; for (let y = 0; y < PH; y++) { A[y * PW + x] = s / (2 * r + 1); s += B[Math.min(PH - 1, y + r + 1) * PW + x] - B[Math.max(0, y - r) * PW + x]; } } } return A; };
      const BASE = { p: 70, c: 150, f: 240, s: 110, h: 620, m: 950, d: 260, e: 320, t: 280, w: 10 };
      const lnd = k => land[k * 4 + 3] >= 128, tAt = k => { const i = ID[k]; return i >= 0 ? ter[i] : null; };
      // beira (-2) e fundo herdam o terreno do pixel de território mais próximo na linha
      const tl = new Array(PW * PH).fill(null); for (let y = 0; y < PH; y++) { let last = null; for (let x = 0; x < PW; x++) { const k = y * PW + x, t = tAt(k); if (t) last = t; tl[k] = t || (lnd(k) ? last : null); } let nx = null; for (let x = PW - 1; x >= 0; x--) { const k = y * PW + x; if (tAt(k)) nx = tAt(k); if (!tl[k] && lnd(k)) tl[k] = nx || 'c'; } }
      const T = new Float32Array(PW * PH); W = {}; for (const c of 'mhdtwfs') W[c] = new Float32Array(PW * PH);
      // o terreno é lido num ponto deslocado por ruído: a divisa entre terrenos vira curva natural, não a reta do polígono
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const k = y * PW + x; if (!lnd(k)) continue; const sx = Math.min(PW - 1, Math.max(0, Math.round(x + 90 * (fbm(x / 150, y / 150, 4) - .5)))), sy = Math.min(PH - 1, Math.max(0, Math.round(y + 90 * (fbm(x / 150 + 13, y / 150 + 7, 4) - .5)))), t = tl[sy * PW + sx] || tl[k]; if (!t) continue; T[k] = BASE[t]; if (W[t]) W[t][k] = 1; }
      blur(T, 22); for (const c in W) blur(W[c], c === 'm' ? 20 : 18);
      // distância até o mar (chanfro em duas passadas): costa baixa, sem paredão
      const dS = new Float32Array(PW * PH); for (let k = 0; k < dS.length; k++) dS[k] = lnd(k) ? 1e4 : 0;
      for (let y = 1; y < PH; y++) for (let x = 1; x < PW - 1; x++) { const k = y * PW + x; dS[k] = Math.min(dS[k], dS[k - 1] + 1, dS[k - PW] + 1, dS[k - PW - 1] + 1.414, dS[k - PW + 1] + 1.414); }
      for (let y = PH - 2; y >= 0; y--) for (let x = PW - 2; x >= 1; x--) { const k = y * PW + x; dS[k] = Math.min(dS[k], dS[k + 1] + 1, dS[k + PW] + 1, dS[k + PW + 1] + 1.414, dS[k + PW - 1] + 1.414); }
      for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
        const k = y * PW + x; if (!lnd(k)) continue;
        const wx = x + 34 * (fbm(x / 110, y / 110, 3) - .5), wy = y + 34 * (fbm(x / 110 + 9, y / 110 + 4, 3) - .5); // deformação: nada de borda reta
        let h = T[k] * (.55 + .9 * fbm(wx / 70, wy / 70, 5)) + W.m[k] ** 1.3 * 2600 * Math.max(0, .55 * rdg(wx / 110, wy / 110, 6) + .45 * fbm(wx / 60, wy / 60, 6) - .2) + W.h[k] * 420 * (fbm(wx / 26, wy / 26, 4) - .45) + 160 * (fbm(wx / 38, wy / 38, 5) - .5) + 50 * (fbm(wx / 12, wy / 12, 3) - .5);
        h *= Math.min(1, (dS[k] + 1) / 20) ** .7;
        H[k] = Math.max(0, h);
      }
    }
    const az = 315 * Math.PI / 180, alt = 45 * Math.PI / 180, Lx = Math.cos(alt) * Math.sin(az), Ly = -Math.cos(alt) * Math.cos(az), Lz = Math.sin(alt);
    const sh = new ImageData(PW, PH), co = new ImageData(PW, PH);
    const ramp = [[0, [118, 150, 92]], [150, [148, 170, 104]], [400, [190, 184, 120]], [800, [176, 148, 98]], [1400, [150, 118, 86]], [2000, [142, 128, 116]], [2700, [196, 190, 184]], [3300, [246, 244, 240]]];
    const tint = h => { for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) { const [h0, a] = ramp[i - 1], [h1, c] = ramp[i], t = (h - h0) / (h1 - h0); return a.map((v, j) => v + (c[j] - v) * t); } return ramp[ramp.length - 1][1]; };
    // cinturão desértico (Saara, Arábia): abaixo de ~34°N a terra baixa puxa para areia, de leve até 30°N e toda abaixo de 28°N
    const sand = [218, 196, 146], desert = (c, lon, lat, h) => { let t = 0; for (const [a, b, s, n] of dry) t = Math.max(t, Math.min(1, Math.min(lon - a, b - lon, lat - s, n - lat) / 5)); t *= Math.max(0, 1 - h / 1600); return t > 0 ? c.map((v, j) => v + (sand[j] - v) * t) : c; };
    // cores do terreno no modo inventado: areia, tundra, alagado, mata e selva puxam a cor da altitude
    const TC = { d: [[218, 196, 146], .9], t: [[178, 184, 176], .55], w: [[92, 118, 88], .6], f: [[72, 112, 62], .5], s: [[52, 108, 58], .55] };
    const fmix = (c, k, h) => { for (const t in TC) { const w = W[t][k] * TC[t][1] * (t === 'd' ? Math.max(0, 1 - h / 1600) : 1); if (w > .01) c = c.map((v, j) => v + (TC[t][0][j] - v) * w); } return c; };
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const k = y * PW + x; if (land[k * 4 + 3] < 128) continue;
      const dzdx = (H[k + 1] - H[k - 1]) / (2 * pm) * ex, dzdy = (H[k + PW] - H[k - PW]) / (2 * pm) * ex;
      const nl = Math.hypot(dzdx, dzdy, 1), s = Math.max(0, (-dzdx * Lx - dzdy * Ly + Lz) / nl), v = s / Lz;
      const g = Math.round(255 * Math.min(1, .22 + .78 * Math.min(1.1, v) / 1.1 + .06));
      sh.data.set([g, g, g, 255], k * 4);
      const c = W ? fmix(tint(H[k]), k, H[k]) : desert(tint(H[k]), LL[2 * k], LL[2 * k + 1], H[k]), f = Math.max(.42, Math.min(1.18, .25 + .75 * v));
      co.data.set([Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f), 255], k * 4);
    }
    // estradas: caminho mais barato entre os centros de dois vizinhos, só por dentro dos dois territórios.
    // Custo cresce com a inclinação e a altitude, então o traçado contorna serras e prefere vales e costa.
    const slope = k => Math.hypot(H[k + 1] - H[k - 1], H[k + PW] - H[k - PW]) / (2 * pm);
    const sea = new Set(m.sea.map(([a, b]) => a + '-' + b));
    const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    const snap = i => { const t = m.terr[i]; let x0 = Math.round(t.x * S), y0 = Math.round(t.y * S), best = null, bd = Infinity; for (let r = 0; r < 60 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = x0 + dx, y = y0 + dy; if (x < 1 || y < 1 || x >= PW - 1 || y >= PH - 1 || ID[y * PW + x] !== i) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = y * PW + x; } } return best; };
    const rdp = (P, e) => { if (P.length < 3) return P; let md = 0, mi = 0; const [ax, ay] = P[0], [bx, by] = P[P.length - 1], L = Math.hypot(bx - ax, by - ay) || 1; for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((bx - ax) * (ay - P[i][1]) - (ax - P[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } } return md > e ? [...rdp(P.slice(0, mi + 1), e).slice(0, -1), ...rdp(P.slice(mi), e)] : [P[0], P[P.length - 1]]; };
    const curve = P => { const f = v => +v.toFixed(1); let d = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2; d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; } return d; };
    const roads = {};
    for (const [a, b] of m.adj) {
      if (sea.has(a + '-' + b) || sea.has(b + '-' + a)) continue;
      const s = snap(a), g = snap(b); if (s == null || g == null) continue;
      const dist = new Map([[s, 0]]), prev = new Map(), hp = [[0, s]], gx = g % PW, gy = (g / PW) | 0;
      const push = e => { hp.push(e); let i = hp.length - 1; while (i) { const p = (i - 1) >> 1; if (hp[p][0] <= hp[i][0]) break; [hp[p], hp[i]] = [hp[i], hp[p]]; i = p; } };
      const pop = () => { const top = hp[0], last = hp.pop(); if (hp.length) { hp[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m2 = i; if (l < hp.length && hp[l][0] < hp[m2][0]) m2 = l; if (r < hp.length && hp[r][0] < hp[m2][0]) m2 = r; if (m2 === i) break; [hp[m2], hp[i]] = [hp[i], hp[m2]]; i = m2; } } return top; };
      while (hp.length) {
        const [, k] = pop(); if (k === g) break; const dk = dist.get(k), x = k % PW, y = (k / PW) | 0;
        for (const [dx, dy, w] of D8) { const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= PW - 1 || ny >= PH - 1) continue; const n = ny * PW + nx, id = ID[n]; if (id !== a && id !== b && id !== -2) continue;
          const c = dk + w * (1 + 30 * slope(n) + H[n] / 400 + (id === -2 ? 2 : 0)); if (c < (dist.get(n) ?? Infinity)) { dist.set(n, c); prev.set(n, k); push([c + Math.hypot(nx - gx, ny - gy), n]); } }
      }
      if (!prev.has(g)) continue;
      const P = []; for (let k = g; k != null; k = prev.get(k)) P.push([(k % PW + .5) / S, (((k / PW) | 0) + .5) / S]);
      P.reverse(); P[0] = [m.terr[a].x, m.terr[a].y]; P[P.length - 1] = [m.terr[b].x, m.terr[b].y];
      roads[a + '-' + b] = curve(rdp(P, 1.3));
    }
    const enc = async id => { const c = new OffscreenCanvas(PW, PH); c.getContext('2d').putImageData(id, 0, 0); const bl = await c.convertToBlob({ type: 'image/webp', quality: .82 }); return [...new Uint8Array(await bl.arrayBuffer())]; };
    return { s: await enc(sh), c: await enc(co), pm, roads };
  }, { m, tiles, z: +Z, ex: +EX, projSrc: PROJ[ID], dry: DRY[ID] || [], ter: TER, seed: SEED });
  const D = path.join(__dirname, 'relevo'); fs.mkdirSync(D, { recursive: true });
  fs.writeFileSync(path.join(D, ID + '-s.webp'), Buffer.from(out.s)); fs.writeFileSync(path.join(D, ID + '-c.webp'), Buffer.from(out.c));
  fs.writeFileSync(path.join(D, ID + '-r.json'), JSON.stringify(out.roads));
  console.log(ID, 'pixel', out.pm.toFixed(0) + ' m', 'sombra', (out.s.length / 1024).toFixed(0) + 'KB', 'cor', (out.c.length / 1024).toFixed(0) + 'KB', 'estradas', Object.keys(out.roads).length);
  await b.close();
})();
