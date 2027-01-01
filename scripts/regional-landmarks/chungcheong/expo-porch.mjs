// Build the hotel's south entrance in Blender. All placements refer to the
// existing Expo Tower, never its neighbour. The centimetre keys let the
// second index omit fine close-up work after the vertex weld.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { hexToLinear } from '../../lib/heritage-park-kit.mjs';

export function addPorch(b, coll, close) {
  const dir = mkdtempSync(join(tmpdir(), 'expo-entry-'));
  try {
    const file = join(dir, 'entrance.json');
    const script = resolve(import.meta.dirname, '../../blender/gen_hero_daejeon_expo_tower.py');
    execFileSync(process.env.BLENDER || 'blender', ['-b', '-t', '1', '--factory-startup',
      '--disable-autoexec', '--python-exit-code', '1', '-P', script, '--', file], { stdio: 'inherit' });
    const { triangles, walls, plat } = JSON.parse(readFileSync(file, 'utf8'));
    for (const [layer, a, p, c, fine] of triangles) {
      if (!b.pushTri(layer, a, p, c, a[3])) throw new Error('Invalid entrance face');
      const values = b.buckets[layer].color;
      for (const [offset, pt] of [[-6, p], [-3, c]]) {
        const col = hexToLinear(pt[3]);
        for (let i = 0; i < 3; i++) values[values.length + offset + i] = col[i];
      }
      if (fine) for (const pt of [a,p,c]) close.add(pt.slice(0,3).map(v=>Math.round(Math.fround(v)*100)).join());
    }
    coll.push(...walls);
    return { plat, walkSlope: true, viewColl: coll.map((_,i) => i) };
  } finally {
    rmSync(dir, { recursive: true });
  }
}
