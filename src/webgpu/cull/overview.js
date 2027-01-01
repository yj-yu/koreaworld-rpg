// The wide ground around the detailed tiles lies in the cluster store too. As one mesh it was drawn whole in every picture,
// 190,000 triangles from one end of the city to the other. Here the graphics card picks the parts that can be seen.
// One range for each tile of detailed ground, so that hiding the ground under such a tile is one word instead of new indices.

const PER_FRAME = 24;

// overview: what buildOvMesh of src/streamer.js returns. key(tx, tz) names a tile in overview.sv, which holds the indices of the
// tiles that are hidden now. Returns a step for every picture. The old mesh stays until the new one can be seen.
export function shelveOverview(pool, { mesh, sv, nx, nz, x0, z0, cell, iA }, { tile, key }) {
  const { position, normal, color } = mesh.geometry.attributes, tiles = [], local = new Int32Array(position.count).fill(-1);
  const at = (t, from, n) => Math.min(n - 1, Math.max(0, Math.round((t * tile - from) / cell)));
  for (let tz = Math.floor(z0 / tile); tz * tile < z0 + (nz - 1) * cell; tz++) for (let tx = Math.floor(x0 / tile); tx * tile < x0 + (nx - 1) * cell; tx++) {
    const i0 = at(tx, x0, nx), i1 = at(tx + 1, x0, nx), j0 = at(tz, z0, nz), j1 = at(tz + 1, z0, nz);
    if (i0 < i1 && j0 < j1) tiles.push([key(tx, tz), i0, i1, j0, j1]);
  }
  const handles = [];
  let shown = false, done = false;

  function put([k, i0, i1, j0, j1]) {
    const idx = [], from = [], hidden = sv.get(k), wide = (i1 - i0) * 6, whole = iA.array;
    for (let j = j0; j < j1; j++) for (let p = 0; p < wide; p++) {
      const v = hidden ? hidden[(j - j0) * wide + p] : whole[(j * (nx - 1) + i0) * 6 + p];
      if (local[v] < 0) { local[v] = from.length; from.push(v); }
      idx.push(local[v]);
    }
    for (const v of from) local[v] = -1;
    const copy = ({ array }) => { const out = new Float32Array(from.length * 3); from.forEach((v, i) => { for (let c = 0; c < 3; c++) out[i * 3 + c] = array[v * 3 + c]; }); return out; };
    const proxy = { get visible() { return mesh.visible && !!mesh.parent && !sv.has(k); } };
    const work = pool.prepare('overview', mesh.material, false, false, { pos: copy(position), norm: copy(normal), col: copy(color), idx: new Uint32Array(idx) }, proxy);
    let step; do step = work.next(); while (!step.done);
    const page = step.value.page.mesh;
    page.receiveShadow = mesh.receiveShadow; page.renderOrder = mesh.renderOrder;
    page.onReady = () => { shown = true; };
    handles.push(step.value);
  }

  return () => {
    if (done) { if (iA.updateRanges.length) iA.clearUpdateRanges(); return; } // nobody uploads them any more
    if (tiles.length) { for (const t of tiles.splice(0, PER_FRAME)) put(t); return; }
    if (!shown || handles.some(h => !h.ok)) return;
    done = true;
    mesh.layers.mask = 0;
    mesh.geometry.dispose();
  };
}
