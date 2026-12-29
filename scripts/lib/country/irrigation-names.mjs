// Pumping and drainage stations that a bus stop is named after, and the words on their signs.
const DRAIN = /배수(?:펌프)?장/;
const LIFT = /양수장/;
const SAME = 400; // metres: stops on both sides of a road

export const kindOf = name => (/빗물/.test(name) ? null : DRAIN.test(name) ? 'drain' : LIFT.test(name) ? 'lift' : null);

/** 은대1리.양수장입구 -> 양수장, 학성배수장앞 -> 학성배수장 */
export function signOf(name) {
  const bare = name.replace(/\(.*?\)/g, '').replace(/\s*(?:건너편?|입구|앞)$/, '');
  return bare.split('.').find(part => kindOf(part))?.trim() || '';
}

/** One entry for each station: { kind, name, x, z }. stops: [{ name, x, z }] */
export function stationsOf(stops) {
  const out = [];
  for (const s of stops) {
    const kind = kindOf(s.name);
    if (!kind) continue;
    if (out.some(o => o.kind === kind && Math.hypot(o.x - s.x, o.z - s.z) < SAME)) continue;
    out.push({ kind, name: signOf(s.name), x: s.x, z: s.z });
  }
  return out;
}
