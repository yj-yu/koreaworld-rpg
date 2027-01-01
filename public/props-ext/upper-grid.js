// The shop wall may start above its midpoint on a sloping street
// (structs/road-structs.js, sill). The roof stays put. The worker fits
// whole storeys again above the raised shop, sometimes losing one row.
// Keep both measured opening grids for tiles with and without that rule.
// The same grid must work before relief indexing and on low quality.
export function onSlope(wall, base, ...openings) {
  const grid = wall.bands ? { bands: openings }
    : { lights: openings, top: wall.top + wall.base - base };
  return { ...wall, slope: { ...wall, base, ...grid } };
}

// Match only the measured sill (rounded to millimetres). Width, height
// and orientation still have to pass the district's own checks.
export function atSill(wall, y) {
  return wall.slope && Math.abs(wall.slope.base - y) < .001 ? wall.slope : wall;
}
