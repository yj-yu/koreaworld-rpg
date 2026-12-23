// Light triangle lists for the view from afar (scripts/palaces/far-detail.mjs) go behind the full one in one index buffer.
// finishModel in picture-release.js calls this inside the parse, because the loader lets go of the file right after it.
// The function it returns draws the list for a squared distance.
export async function joinFarLists(THREE, parser, result) {
  const lists = [];
  for (const { geometry: g } of result.scene.getObjectsByProperty('isMesh', true)) {
    const { far, farFrom } = g.userData;
    if (far == null || !g.index) continue;
    const arrays = [g.index.array], ranges = [[0, g.index.count, 0]], from = [farFrom].flat();
    let n = g.index.count;
    for (const [i, a] of [far].flat().entries()) {
      const { array } = await parser.getDependency('accessor', a);
      arrays.push(array); ranges.push([n, array.length, from[i] ** 2]); n += array.length;
    }
    const all = new arrays[0].constructor(n);
    ranges.forEach((r, i) => all.set(arrays[i], r[0]));
    g.setIndex(new THREE.BufferAttribute(all, 1)).setDrawRange(0, ranges[0][1]);
    lists.push([g, ranges]);
  }
  return lists.length ? d2 => { for (const [g, ranges] of lists) { const [at, count] = ranges.findLast(r => d2 >= r[2]); g.setDrawRange(at, count); } } : null;
}
