// A valley for the tests of the waterworks: hills on both sides, a lake at the documented level, a river below, and the dam itself as the soft ridge that a 30 m
// survey makes of it, 10 m lower than its crest (young: a lake but no ridge, empty: only the valley and its river). Gives what the running map gives: H (height) and cover (3: water).
export function valley(work, axis, { young = false, empty = false } = {}) {
  const river = work.type === 'weir' || work.type === 'barrage';
  const high = river ? 4 : work.high;
  const crest = work.crest ?? (work.full ?? work.limit ?? work.flood ?? 120) + 5;
  const bed = river ? 20 : crest - high + 6;
  const lake = empty && !river ? bed + 1 : river ? 20 : (work.full ?? work.limit ?? (work.flood ?? crest - 3) - 2) - 3;
  const half = axis.L / 2;
  const at = (x, z) => { const p = axis.find(x, z); return [p.s - half, p.d]; };
  const flat = work.use === 'run' ? .8 : .18; // a run of the river dam closes a broad flat valley
  const hill = u => { const t = Math.abs(u) / half; return river ? (t > 1 ? bed + 6 : bed) : bed + (crest + 4 - bed) * Math.max(0, (t - flat) / (1 - flat)) ** 1.25; };
  const ridge = d => (young || empty || river ? -1e9 : crest - 10 - Math.max(0, Math.abs(d) - 12) * .42);
  const wet = (u, d) => (river ? Math.abs(u) < half - 4 : d < 0 ? hill(u) < lake : Math.abs(u) < half * (flat - .02) && d > high * 1.2);
  const H = (x, z) => {
    const [u, d] = at(x, z);
    if (river) return hill(u);
    const land = Math.max(hill(u) - (d > 0 ? d * .012 : 0), Math.abs(u) < half ? ridge(d) : -1e9);
    return wet(u, d) ? (d < 0 ? Math.max(lake, ridge(d)) : Math.max(bed - 1, ridge(d))) : land;
  };
  const cover = (x, z) => { const [u, d] = at(x, z); return wet(u, d) && H(x, z) < (river ? 21 : d < 0 ? lake + .5 : bed + .5) ? 3 : 0; };
  return { H, cover, lake, bed, crest };
}
