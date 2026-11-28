// Gera as zonas marítimas de cada mapa (v88) e grava em maps.json, na chave "zones" de cada mapa:
//   zones: [{ n: nome, x, y: ponto do rótulo, t: [índices dos territórios com costa na zona], a: [zonas vizinhas] }]
// As sementes com nome ficam em maps/zonas-sementes.json ({ mapa: [[nome, x, y], ...] }). O mapa é rasterizado no
// Chromium (2 pixels por unidade); cada semente é encaixada no pixel de mar mais próximo e a água é dividida
// andando por ela (busca em largura de várias fontes): a zona de um ponto é a da semente que chega primeiro pela água,
// sem atravessar penínsulas. Costa = território com 3+ pixels encostando num corpo d'água grande (400+ pixels; lagoas
// pequenas não contam). Zonas vizinhas = zonas cujos pixels se encostam.
// Uso: node zonas.js [mapa ...] (sem mapa, todos os da lista de sementes). Rodar de novo se maps.json for refeito.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const F = path.join(__dirname, 'maps.json'), M = JSON.parse(fs.readFileSync(F, 'utf8'));
const SEEDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'zonas-sementes.json'), 'utf8'));
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SEEDS).filter(k => k[0] !== '_');
  const b = await chromium.launch(), p = await b.newPage();
  for (const id of ids) {
    const m = M[id], seeds = SEEDS[id];
    if (!m || !seeds) throw new Error('mapa ou sementes ausentes: ' + id);
    const out = await p.evaluate(([m, seeds]) => {
      const S = 2, W = m.w * S, H = m.h * S, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.scale(S, S);
      const mask = new Int16Array(W * H); // 0 mar, 1 terra fora do jogo, 2+k território k
      const paint = (d, v) => { x.clearRect(0, 0, m.w, m.h); x.fillStyle = '#fff'; x.fill(new Path2D(d)); const px = x.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 127) mask[i] = v; };
      if (m.bg) paint(m.bg, 1);
      m.terr.forEach((t, k) => paint(t.d, 2 + k));
      const nb = i => { const X = i % W, Y = (i - X) / W, r = []; if (X > 0) r.push(i - 1); if (X < W - 1) r.push(i + 1); if (Y > 0) r.push(i - W); if (Y < H - 1) r.push(i + W); return r; };
      // corpos d'água
      const comp = new Int32Array(W * H).fill(-1), csz = [];
      for (let s = 0; s < W * H; s++) if (!mask[s] && comp[s] < 0) { const q = [s]; comp[s] = csz.length; for (let h = 0; h < q.length; h++) for (const j of nb(q[h])) if (!mask[j] && comp[j] < 0) { comp[j] = csz.length; q.push(j); } csz.push(q.length); }
      // zonas: busca em largura a partir das sementes encaixadas no mar
      const zone = new Int16Array(W * H).fill(-1), q = [], pos = [];
      seeds.forEach(([n, sx, sy], z) => {
        let best = -1, bd = 1e9; const cx = Math.round(sx * S), cy = Math.round(sy * S);
        for (let dy = -30; dy <= 30; dy++) for (let dx = -30; dx <= 30; dx++) { const a = cx + dx, e = cy + dy; if (a < 0 || e < 0 || a >= W || e >= H) continue; const j = e * W + a; if (!mask[j] && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = j; } }
        if (best < 0 || zone[best] >= 0) throw new Error('semente fora do mar: ' + n);
        zone[best] = z; q.push(best); pos.push([Math.round(sx), Math.round(sy)]);
      });
      for (let h = 0; h < q.length; h++) for (const j of nb(q[h])) if (!mask[j] && zone[j] < 0) { zone[j] = zone[q[h]]; q.push(j); }
      const coast = m.terr.map(() => new Map()), adj = seeds.map(() => new Set());
      for (let i = 0; i < W * H; i++) {
        const k = mask[i] - 2;
        if (k >= 0) { for (const j of nb(i)) if (!mask[j] && csz[comp[j]] >= 400 && zone[j] >= 0) coast[k].set(zone[j], (coast[k].get(zone[j]) || 0) + 1); }
        else if (!mask[i] && zone[i] >= 0) for (const j of nb(i)) if (!mask[j] && zone[j] >= 0 && zone[j] !== zone[i]) adj[zone[i]].add(zone[j]);
      }
      return seeds.map(([n], z) => ({ n, x: pos[z][0], y: pos[z][1], t: m.terr.map((t, k) => (coast[k].get(z) || 0) >= 3 ? k : -1).filter(k => k >= 0), a: [...adj[z]].sort((a, b) => a - b) }));
    }, [m, seeds]);
    // ligações que o raster não vê: mar que sai por uma borda do mapa e volta pela outra (o Pacífico no mapa-múndi)
    for (const [a, b] of (SEEDS._ligar || {})[id] || []) { const A = out.findIndex(z => z.n === a), B = out.findIndex(z => z.n === b); if (A < 0 || B < 0) throw new Error('ligação com zona desconhecida: ' + a + ' / ' + b); out[A].a = [...new Set([...out[A].a, B])].sort((x, y) => x - y); out[B].a = [...new Set([...out[B].a, A])].sort((x, y) => x - y); }
    m.zones = out;
    console.log(id, out.length, 'zonas;', out.map(z => z.n + ' (' + z.t.length + ' costas, ' + z.a.length + ' viz.)').join(', '));
  }
  await b.close();
  fs.writeFileSync(F, JSON.stringify(M) + '\n');
})();
