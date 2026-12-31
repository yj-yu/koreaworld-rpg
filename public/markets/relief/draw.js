// Goods of the shared sheets (NAME.webp and NAME.js, made by scripts/market-goods) put into a site's own picture sheet (sites/shape.js), with their relief.
//   const goods = await load(['dry']); await goods.into(shape, cells, pause);   cells.hats, cells.shoesT ...
//   goods.stand(shape, cells, 'hats', at, { w, h })   at(u, h, v) gives a point: u along the wall, h up, v out of it
//     relief: how much of the depth is used (hanging cloth bends too hard on a coarse grid at 1)
//   goods.lay(shape, cells, 'shoesT', at, { w, d, tilt })   a tray, at(0, 0, 0) is the middle of its front edge
const heights = q => q.deep ||= Uint8Array.from(atob(q.h), c => c.charCodeAt(0)); // 17 x 13 bytes, the far or the upper row first
export async function load(names) {
  const list = await Promise.all(names.map(async n => { const url = e => new URL('../sheets/' + n + e, import.meta.url).href, [t, b] = await Promise.all([import(/* @vite-ignore */ url('.js')), fetch(url('.webp')).then(r => r.blob()).then(q => createImageBitmap(q)).catch(() => null)]); return { table: t.default, picture: b }; }));
  const T = Object.assign({}, ...list.map(q => q.table));
  // a grid of quads over a cell; put(a, b, up) gives the point for a, b in 0..1 (b from the lower or near edge) and a height
  function grid(s, C, name, put, { nx = 8, ny = 6, part = [0, 0, 1, 1], flip, color, relief = 1 } = {}) {
    const q = T[name], H = heights(q), c = C[name], P = [], up = (a, b) => H[Math.round((1 - b) * 12) * 17 + Math.round(a * 16)] / 255 * q.up * relief;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let a = part[0] + (part[2] - part[0]) * i / nx; if (flip) a = 1 - a; const b = part[1] + (part[3] - part[1]) * j / ny; P.push([put(i / nx, j / ny, up(a, b)), c[0] + (c[2] - c[0]) * a, c[1] + (c[3] - c[1]) * b]); }
    // points are shared by their quads and bend the light smoothly
    const k0 = s.p.length / 3, row = nx + 1, at = (i, j) => P[Math.min(ny, Math.max(0, j)) * row + Math.min(nx, Math.max(0, i))][0]; s.col.set(color ?? 0xffffff);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [p, u, v] = P[j * row + i], a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), n = s.v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(s.q.set(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize(); s.p.push(...p); s.n.push(n.x, n.y, n.z); s.u.push(u, v); s.c.push(s.col.r, s.col.g, s.col.b); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = k0 + j * row + i; s.i.push(k, k + 1, k + row + 1, k, k + row + 1, k + row); }
  }
  return {
    table: T,
    async into(s, C, pause = () => 0, light = .8, only) {
      for (const { table, picture } of list) for (const [n, q] of Object.entries(table)) { if (only && !only.includes(n)) continue; const draw = c => { c.clearRect(0, 0, 256, 192); if (picture) c.drawImage(picture, q.at % 4 * 256, (q.at >> 2) * 192, 256, 192, 0, 0, 256, 192); }; C[n] = s.cell(256, 192, draw, c => { draw(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(16,8,0,${1 - light})`; c.fillRect(0, 0, 256, 192); c.globalCompositeOperation = 'source-over'; }); await pause(); }
    },
    stand(s, C, n, at, { w = T[n].w, h = T[n].d, ...o } = {}) { grid(s, C, n, (a, b, up) => at((a - .5) * w, b * h, up), o); },
    lay(s, C, n, at, { w = T[n].w, d = T[n].d, tilt = 0, ...o } = {}) { const c = Math.cos(tilt), t = Math.sin(tilt); grid(s, C, n, (a, b, up) => at((a - .5) * w, b * d * t + up * c, -b * d * c + up * t), o); },
    close() { for (const q of list) q.picture?.close?.(); },
  };
}
