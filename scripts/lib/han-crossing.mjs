// Shared clipping surface for the baked terrain and the levee generator.
// Never allow the levee to fill either of these underpasses back in.
export function crossingCeiling(river) {
  const [, ,x0,z0,u,v] = river.packed[river.bridges.findIndex(b=>b[0]==='한강대교')];
  return function ceiling(x,z) {
    const s = (x-x0)*u+(z-z0)*v, l = (z-z0)*u-(x-x0)*v;
    if (Math.abs(l)>350 || s<0 || s>1150) return Infinity;
    // Gangbyeonbuk-ro runs in a cutting. Follow the mapped curve west of
    // the bridge and return to the original levee at 5% longitudinal grade.
    if (s>900) {
      const middle = 997 + l*.02 - Math.max(0,-l-48)*.12;
      return 12.4 + Math.max(0,Math.abs(l+12)-48)*.05 +
        Math.max(0, Math.abs(s-middle)-29)*.47;
    }
    // The three elevated Olympic-daero decks span the low riverbank.
    // Keep the Nodeul-ro junction to the south at its original grade.
    if (l < -170) return 14.2 + Math.max(0,-230-l)*.18 + Math.max(0,10-s,s-51)*.42;
    if (s<9 || l > 263) return Infinity;
    const drift = Math.max(-11, Math.min(9, l*.074));
    return 11 + Math.max(0,(l-50)*.055,(-110-l)*.053)
      + Math.max(0, 21+drift-s, s-76-drift)*.53
      + Math.max(0,l-230)*.25;
  };
}
