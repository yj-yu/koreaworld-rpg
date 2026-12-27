// Bake with node scripts/patches/yongsan-silhouette.mjs --write.
// The first fifteen boxes and frusta share the original catalogue palette,
// rotation and eaves with the lit walls. Replacing an old domed station
// requires its own survey, so don't interpret its frustum as a box.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// gen_a56_yongsan_station.py의 선상역사. 원래 15개 자리와 처마 높이는
// 야간 벽면에 쓰인다. 상판과 연결통로는 그 뒤에 붙여 불을 켜지 않는다.
export function yongsanFarShapes(source) {
  assert.ok((source.length === 15 || source.length === 25) && source[2][0] === 'b', 'Unexpected station layout');
  const ry = source[0][7], c = Math.cos(ry), s = Math.sin(ry);
  const V = (x, y, z) => [x * c + z * s, y, -x * s + z * c];
  const shapes = source.slice(0, 15), color = i => source[i][8];
  const box = (x, z, w, d, bottom, top, hex = 0x84837d, cap = bottom > 0) =>
    ['b', ...V(x, bottom, z), w, top - bottom, d, ry, hex, 0, 0, cap];
  // 중앙부는 상판 윗면에 닿는다. 아래에서 보이는 면은 상판에만 둔다.
  for (const i of [0, 2, 3, 4]) {
    const shape = source[i].slice();
    shape[5] += shape[2] - 9.25;
    shape[2] = 9.25;
    shapes[i] = shape;
  }
  shapes[6] = box(-105, 18, 68, 79, 9, 38, color(6));
  shapes[7] = box(-105, 72, 54, 29, 9, 34, color(7));
  shapes[8] = box(36.5, 82.5, 73, 37, 8, 30, color(8), false);
  shapes[9] = box(-56, 51, 31, 22, 9.25, 22, color(9));
  shapes[13] = box(-174, -2, 68, 99, 8.2, 17, color(13));
  shapes[14] = box(103, -4, 44, 111, 8.2, 16, color(14));
  shapes.push(
    box(-105, -2, 70, 117, 8.2, 9.25),
    box(0, -1, 140, 115, 8.2, 9.25),
    box(-105, -41, 68, 39, 9.25, 33, color(6), false),
    box(73, 20, 18, 18, 15, 21.8, color(0)),
    box(-19, 61, 29, 20, 10, 19.6, color(0)),
    box(34, 52, 48, 25, 10, 18.7, color(0)),
    box(-56, 68, 31, 12, 21, 22, 0xdbe2eb),
    box(-55.15, 60.75, 19.9, 9.5, 8.15, 9.25, 0xcbc7be),
    box(-105, 78, 54, 16, -4, 9, 0x3a3f43),
    box(36.5, 82.5, 73, 37, -4, 8, 0x3a3f43),
  );
  return shapes;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = new URL('../../public/data/landmarks-meta.json', import.meta.url);
  const original = readFileSync(file, 'utf8');
  const { farShapes, skyline } = JSON.parse(original), id = 'yongsan-station';
  const walls = skyline.walls[id], shapes = yongsanFarShapes(farShapes[id]);
  assert.equal(walls.length, farShapes[id].length);
  const tags = walls.slice(0, 15).concat(Array(shapes.length - 15).fill(0));
  let output = original;
  // Preserve the byte representation of other shared records.
  for (const [prev, next] of [[farShapes[id], shapes], [walls, tags]]) {
    const row = value => JSON.stringify(id) + ':' + JSON.stringify(value);
    assert.equal(output.split(row(prev)).length, 2);
    output = output.replace(row(prev), row(next));
  }
  if (process.argv.includes('--write')) writeFileSync(file, output);
  else assert.ok(output === original, 'Rebuild the Yongsan silhouette with --write');
}
