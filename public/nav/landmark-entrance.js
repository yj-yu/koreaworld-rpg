// The unmodified place pin stays available to the map, flight, taxi and
// driver. A trip begun on foot should finish outside the entrance.
// Local metres in each model's frame. If the door is sheltered, the
// optional third value moves only the landing along the same approach.
const aprons = {
  'civic-incheon-city-hall': [5.6, 60],
  'terminal-cheongju': [0, 44.5],
  'civic-suwon-convention': [17.5, 60],
  'goyang-kintex-1': [-.5, 143],
  'goyang-kintex-2': [93.5, 142],
  'daejeon-national-science-museum': [0, 40.5],
  'naju-kepco': [13, 32],
  'wonju-nhis': [-2, 40],
  'daegu-kogas': [48, 36],
  'jeonju-nps': [23.54, 31],
  'civic-busan-city-hall': [35.41, 14.86],
  'civic-jeonnam-office': [55.1, 22],
  'civic-chungnam-office': [-60.93, -18.87],
  'lib-cheongju-municipal': [-1.75, 16.75, 22.5],
};

function entrance(p, landmarks) {
  if (!p.name || !p.route || p.approach || p.live || p.near || p.daily) return;
  const matches = name => name === p.name || globalThis.window?.__i18n?.place?.(name) === p.name;
  const entry = landmarks?.entries?.find(m => {
    if (!m.parkApron && !Object.hasOwn(aprons,m.id)) return false;
    const d = Math.hypot(m.x - p.x, m.z - p.z);
    if (m.parkApron) return d < 1 && (matches(m.name) || m.pinName && matches(m.pinName));
    // The city index also has a separate KINTEX pin 9 m from Hall 1.
    return d < 1 && matches(m.name) ||
      m.id === 'goyang-kintex-1' && d < 10 && matches('고양 킨텍스(KINTEX)');
  });
  if (!entry) return;
  const [u, v, landingV] = entry.parkApron ?? aprons[entry.id], c = Math.cos(entry.ry || 0), s = Math.sin(entry.ry || 0);
  const point = z => ({ x:entry.x + u*c + z*s, z:entry.z + z*c - u*s });
  const door = point(v);
  if (landingV != null) door.landing = point(landingV);
  return door;
}

// A short taxi request returns the current goal to the phone. Keep the
// same object so an ongoing walk still owns it. A taxi dropping us short
// of the entrance can also start directions again from the original pin.
export function phoneDestination(p, previous, landmarks) {
  if (!p || p === previous && p.walkTo) return p;
  const nav = p.live ? p : { name:p.name, x:p.approach?.[0] ?? p.x, z:p.approach?.[1] ?? p.z, quiet:p.quiet };
  if (p.route) {
    nav.label = p.name;
    nav.daily = !!p.daily;
    const walkTo = entrance(p,landmarks);
    if (walkTo) { nav.walkTo = walkTo; nav.route = true; }
  }
  return nav;
}
