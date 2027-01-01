import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stationEnglish } from '../../scripts/small-stations/names.mjs';
import { decode } from '../../public/props-ext/small-stations/data.js';
import { paintSign } from '../../public/props-ext/small-stations/sign.js';
import { paintNames } from '../../public/props-ext/timetable/name-board.js';

const read = file => JSON.parse(readFileSync(new URL('../../' + file, import.meta.url)));
const source = read('data/transit/regional-trains.json').stations;
const stations = decode(read('public/data/small-stations.json'));
assert.deepEqual(stations.map(s => s.en), stationEnglish(source));
assert.deepEqual(stationEnglish(['A (North)', 'A (South)', 'B', 'C (Hill)', 'B (East)']
  .map(en => [null, null, null, en])), ['A (North)', 'A (South)', 'B', 'C', 'B (East)']);

const qualified = new Map([
  ['김천구미', 'Gimcheon (Gumi)'],
  ['판교(충남)', 'Pangyo (Chungnam)'],
  ['판교(경기)', 'Pangyo (Gyeonggi)']
]);
const title = name => name.startsWith('판교(') ? name : name.replace(/\(.*\)/, '');
const korean = new Set(), english = new Set();
const words = [];
const ctx = {
  fillRect() {},
  fillText(text, x, y, width) {
    const left = x - (this.textAlign === 'center' ? width / 2 : this.textAlign === 'right' ? width : 0);
    assert(left >= 0 && left + width <= 512 && width > 0, text);
    words.push({ text, y, left, right: left + width });
  }
};
for (const [i, station] of stations.entries()) {
  const [name, , , en] = source[i];
  assert.equal(station.name, name);
  assert.equal(station.en, qualified.get(name) ?? en.replace(/ \(.*\)/, ''));
  if (qualified.has(name)) assert.equal(station.en, en);
  korean.add(title(name));
  english.add(station.en);
  words.length = 0;
  paintSign(ctx, name, station.en);
  assert.deepEqual(words.map(w => w.text), [title(name) + '역', station.en + ' Station']);

  // Every incident link appears on both sides of the two-sided atlas.
  for (const [j, id] of station.near.entries()) {
    const a = stations[id], b = stations[station.near[(j + 1) % station.near.length]];
    words.length = 0;
    paintNames(ctx, 512, 256, station, [a, b]);
    assert.equal(words.length, 8);
    for (const [offset, l, r] of [[0, a, b], [4, b, a]]) {
      const face = words.slice(offset, offset + 4);
      assert.deepEqual(face.map(w => w.text),
        [title(name), station.en, '◀ ' + title(l.name), title(r.name) + ' ▶']);
      assert(face[2].right < face[3].left, name);
      assert(face.every(w => w.y >= 256 + offset * 32 && w.y < 384 + offset * 32));
    }
  }
}
assert.equal(korean.size, source.length);
assert.equal(english.size, source.length);
for (const name of qualified.keys()) assert(korean.has(name));
