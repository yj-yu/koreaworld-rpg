// Close shapes of the street vehicles, one file for each kind, fetched when a vehicle of that kind comes near (models/traffic-near, cut from
// the traffic pack by scripts/meshopt-lite-glbs.mjs). Until a file is here the kind is drawn with the shape it starts with: the one made for
// 25 to 60 m, or for rare lorries the far one. The new batch takes its place between two frames, once it can be drawn.
const REACH = 90, RARE = 220; // metres; a rare kind also lacks its middle shape, which is due at 60 m
const JACK = 25; // on low quality close shapes are not drawn, only used when the player takes a car

export function nearCars({ files, read, specs, meshList, makeIM, wheelMat, pack, warm, sun, gone }) {
  const kinds = new Map(specs.map(a => [a[0], a[1] + ':' + (a[2] ?? 'default')])), packs = new Map(), wait = [];
  for (const im of meshList) { const key = kinds.get(im.name.slice(8)); if (files[key]) wait.push({ im, key, file: files[key][0], rare: files[key][1], at: 0, fails: 0 }); }
  const turn = () => globalThis.__koopWork?.turn() ?? new Promise(ok => setTimeout(ok, 0));
  let busy = false;

  function distance2(im, x, z) {
    const M = im.instanceMatrix.array; let d = Infinity;
    for (let i = 0; i < im.count; i++) {
      const o = i * 16; if (M[o] * M[o] + M[o + 2] * M[o + 2] < 1e-6) continue;
      d = Math.min(d, (M[o + 12] - x) ** 2 + (M[o + 14] - z) ** 2);
    }
    return d;
  }
  // The same batch as the street makes for its own shapes (src/traffic/index.js lo)
  function batch(im, g, tag, like) {
    const n = im.instanceMatrix.count, I = like.geometry.attributes.aSig.constructor, sigA = new Float32Array(n);
    g.setAttribute('aPool', new I(new Int16Array(n * 4), 4)).setAttribute('aSig', new I(sigA, 1));
    g.busRows = like.geometry.busRows; g.cabOf = like.geometry.cabOf || like.geometry; // the same driver at every distance
    const m = Object.assign(makeIM(g, wheelMat(g, im.name), n, im.name + tag, 1), { sigA, count: 0 });
    pack(g); warm(m); return m;
  }
  async function bring(w) {
    const p = await (packs.get(w.key) || packs.set(w.key, read(w.file)).get(w.key)), im = w.im, old = im.rIM, made = [];
    try {
      for (const [k, tag] of [['near', '-lo'], ['std', '-std']]) if (p.models[k] != null) { await turn(); if (gone()) return; made.push(batch(im, p.getGeo(p.models[k]), tag, old)); }
      // A mesh whose shader is not ready stays hidden. The old shape is drawn until then.
      await new Promise(ok => { const look = () => gone() || made.every(m => m.visible) ? ok() : setTimeout(look, 100); setTimeout(look, 100); });
      if (gone()) return;
      const [near, std] = made;
      near.far = old.far; near.std = std || old; near.own = old.own; near.visible = old.visible;
      if (std) { old.count = 0; old.removeFromParent(); old.geometry.dispose(); old.material.dispose(); old.dispose(); } else { old.name = im.name + '-std'; old.far = old.own = undefined; }
      im.rIM = near; im.wR = near.material.wR; im.wB = near.material.wB; made.length = 0;
    } finally { for (const m of made) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
  }
  async function look() {
    if (gone() || !wait.length) return clearInterval(timer);
    const e = globalThis.__game?.camera?.matrixWorld?.elements, now = performance.now();
    if (busy || !e || document.hidden) return;
    const low = sun && !sun.castShadow; let best = null, near = 1;
    for (const w of wait) {
      if (now < w.at) continue;
      const reach = w.rare ? RARE : low ? JACK : REACH, d = distance2(w.im, e[12], e[14]) / (reach * reach);
      if (d < near) { near = d; best = w; }
    }
    if (!best) return;
    busy = true;
    try { await bring(best); wait.splice(wait.indexOf(best), 1); if (!wait.some(w => w.key === best.key)) packs.delete(best.key); }
    catch (err) { packs.delete(best.key); best.at = performance.now() + Math.min(6e4, 3e3 * 2 ** best.fails++); }
    busy = false;
  }
  const timer = setInterval(look, 250);
  return { get left() { return wait.length; } };
}
