// A later bake can append independent structures, so neither a suffix nor a
// shared endpoint identifies a complete run. Compare the stored decimetres,
// including every bend, height and width, and never move a name appendix index.
export function hasBakedRun(items, expected, label, ignore = []) {
  const q = (it, v) => it.w10 == null ? Math.round(v * 10) : v;
  const points = (it, p) => p.map(v => q(it,v));
  const shape = it => JSON.stringify([it.type, it.w10 ?? q(it,it.w),
    it.P.map(p => points(it,p)), it.Y.map(y => q(it,y))]);
  const anchors = expected.map(it => points(it,it.P[0]));
  const at = [];
  for (const [i,it] of items.entries()) {
    if (ignore.includes(it)) continue;
    const [x,z] = points(it,it.P[0]);
    if (anchors.some(([a,b]) => Math.hypot(x-a,z-b) <= 5)) at.push(i);
  }
  if (!at.length) return false;
  if (at.length !== expected.length || at.some((i,j) =>
      i !== at[0]+j || shape(items[i]) !== shape(expected[j]))) {
    throw Error(label + ': partial, changed or duplicate geometry');
  }
  return true;
}
