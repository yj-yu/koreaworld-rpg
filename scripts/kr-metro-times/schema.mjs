// The shape of public/data/metro-times/<city>.json. The bake refuses to write a table that fails this and
// tests/kr-metro-times.mjs runs it over the shipped files.
//   { v: 1, city, source, license, release 'YYYY-MM-DD', upstream { repo, commit, path, built }, note,
//     lines: { <id>: { key, name, st: [station...] in line order, aka?: { other name: st name },
//       run: [[tenths of a minute st[i] -> st[i+1]], [tenths st[i+1] -> st[i]]], -1 where upstream has no time,
//       wd, sat?, hol: per station [first, last, trains] toward st[last] then [first, last, trains] toward st[0],
//         minutes from midnight, -1 where no train leaves that way (a terminus) } } }
// A line without sat runs its holiday table on Saturdays (upstream has two day types for it).
const int = v => Number.isInteger(v);

export function validate(t) {
  const errors = [], bad = m => errors.push(m);
  if (t?.v !== 1) bad('v');
  for (const k of ['city', 'source', 'license', 'note']) if (typeof t?.[k] !== 'string' || !t[k]) bad(k);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t?.release || '')) bad('release');
  if (!/^[0-9a-f]{40}$/.test(t?.upstream?.commit || '') || !t?.upstream?.repo || !t?.upstream?.path) bad('upstream');
  const lines = Object.entries(t?.lines || {});
  if (!lines.length) bad('no lines');
  for (const [id, l] of lines) {
    const at = m => bad(id + ': ' + m), n = l.st?.length;
    if (typeof l.key !== 'string' || typeof l.name !== 'string') at('key or name');
    if (!(n >= 2) || new Set(l.st).size !== n || l.st.some(s => typeof s !== 'string' || !s)) { at('st'); continue; }
    for (const [from, to] of Object.entries(l.aka || {})) if (!l.st.includes(to) || l.st.includes(from)) at('aka ' + from);
    if (l.run?.length !== 2 || l.run.some(r => r.length !== n - 1 || r.some(v => !int(v) || (v !== -1 && (v < 5 || v > 200))))) at('run');
    if (!l.wd || !l.hol) at('wd and hol are required');
    for (const day of ['wd', 'sat', 'hol']) {
      const a = l[day]; if (a === undefined) continue;
      if (!Array.isArray(a) || a.length !== n * 6 || !a.every(int)) { at(day + ' length'); continue; }
      for (let i = 0; i < a.length; i += 3) {
        const [first, last, count] = a.slice(i, i + 3), where = `${day} ${l.st[i / 6 | 0]} way ${i % 6 ? 1 : 0}`;
        if (first === -1 && last === -1 && count === -1) continue;
        if (!(first >= 180 && first <= last && last < 1740 && count >= 1 && count < 1000)) at('row ' + where);
        else if ((last - first) / Math.max(1, count - 1) > 180) at('gap over three hours ' + where);
      }
      // The line ends are the only places where no train may leave one way
      for (let i = 1; i < n - 1; i++) if (a[i * 6] < 0 && a[i * 6 + 3] < 0) at(`${day} ${l.st[i]} has no train either way`);
    }
  }
  return errors;
}
