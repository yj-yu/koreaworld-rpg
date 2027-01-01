// The east approach to Myeongchon tapers by 2.1 m over 17.4 m. The
// successive two-point ways are too short to survive as separate edges
// in the traffic graph. Retain every surveyed point and use the
// length-weighted width, rounded to SKRR's nearest decimetre.
export function joinMyeongchon(tiles) {
  const roads = tiles.get('420,447').roads;
  const pts = [210299.5,223991.4, 210304,223993.6, 210308.5,223995.8,
    210313,223998, 210315.1,223999];
  const widths = [258,251,244,237];
  const match = (p,w) => roads.filter(r => r.c === 2 && !r.fl && r.w10 === w &&
    r.pts.length === p.length && r.pts.every((x,i) => x === p[i]));
  const parts = widths.map((w,i) => match(pts.slice(i*2, i*2+4), w));
  const joined = match(pts,249);
  if (joined.length === 1 && parts.every(a => !a.length)) return;
  if (joined.length || parts.some(a => a.length !== 1)) {
    throw Error('Inspect changed width transitions east of Myeongchon');
  }
  for (const [r] of parts.slice(1)) roads.splice(roads.indexOf(r),1);
  Object.assign(parts[0][0], { pts, w10:249 });
}
