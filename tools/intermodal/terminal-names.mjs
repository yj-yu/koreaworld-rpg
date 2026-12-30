// Match the source terminal name to a coach kerb, never to a rail hall or
// a place name in another county. Use the same 60 m limit as coach-hubs.
import { readFileSync } from 'node:fs';
import { xz } from '../../scripts/lib/korea-cells.mjs';

const root = new URL('../../', import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file + '.json', root)));
const close = (x, z, a, b) => Math.hypot(x - a, z - b) <= 60;

export function terminalNames(stops, records, registers) {
  const forms = [''];
  let codes = '';
  for (const [name, x, z] of stops) {
    const candidates = records.filter(([code, label, lat, lon]) =>
      code.startsWith('T:') && label === name &&
      close(x, z, ...xz(lon, lat)));
    const full = candidates.length === 1 ? candidates[0][0].slice(2) : '';
    let form = '';
    // Some source codes are article headings (안양시의 시외버스), not signs.
    if (/(?:터미널|정류장|정류소|환승센터|시청|매표소)$/.test(full) && full !== name &&
        registers.some(([title, a, b, , , , links, , , other = []]) =>
      links.includes(name) && (title === full || other.includes(full)) && close(x, z, a, b))) {
      // Most published names add a common suffix. Preserve unrelated
      // spellings too: e.g. 동광양 and 중마버스터미널 refer to one booking stop.
      form = full.startsWith(name) && !/[\sA-Z]/.test(name) ? '+' + full.slice(name.length) : full;
      form = form.toLowerCase().replace(/\s+/g, '');
    }
    let id = forms.indexOf(form);
    if (id < 0) id = forms.push(form) - 1;
    if (id > 62) throw Error('Terminal name dictionary exceeds printable codes');
    codes += String.fromCharCode(64 + id);
  }
  return { forms, codes };
}

export function coachNames(stops) {
  const records = new Map();
  for (const mode of ['highway', 'intercity']) {
    for (const row of read('data/bus/coach/' + mode).stops) {
      const prior = records.get(row[0]);
      if (prior && JSON.stringify(row) !== JSON.stringify(prior)) throw Error('Conflicting terminal: ' + row[0]);
      records.set(row[0], row);
    }
  }
  const path = 'public/data/bus-terminals/';
  const registers = read(path + 'index').p.filter(([id]) => id !== 'seoul')
    .flatMap(([id]) => read(path + id).t);
  return terminalNames(stops, [...records.values()], registers);
}
