// Blender 4.3 with Pillow, Noto Sans CJK and npm ci. Run from the repository root.
// An old station command should never replace a split block with an obsolete
// single-tower facade. Keep these outputs together, including the paired decks.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const models = {
  hapjeong: {
    court: ['hapjeong-mecenat-court'],
    mecenat: ['mecenatpolis-hapjeong'],
    mecres: ['hapjeong-mecenat-homes'],
    seah: ['hapjeong-seah-tower'],
    delight: ['hapjeong-delight-tower', 'hapjeong-mapohangang'],
    prugio2: ['hapjeong-mapohangang-2'],
  },
  hongdae: { l7: ['l7-hongdae'], lg: ['lg-palace-hongdae'] },
  sinchon: { hyundai: ['sinchon-dept-store'], uplex: ['uplex-sinchon'] },
  yongsan: { prugio: ['yongsan-prugio-summit'], residence: ['yongsan-summit-residence'], ls: ['ls-yongsan-tower'] }
};
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });

export function buildStation(station) {
  const { values, positionals } = parseArgs({
    options: { out: { type: 'string', default: 'public/models/heroes' } }, allowPositionals: true
  });
  const entries = Object.entries(models[station]);
  const chosen = positionals[0];
  if (positionals.length > 1 || (chosen !== undefined && !entries.some(([, ids]) => ids.includes(chosen)))) {
    throw new Error('Expected one of ' + Object.values(models[station]).flat().join(', '));
  }
  const temp = mkdtempSync(join(tmpdir(), 'station-'));
  try {
    const products = [];
    for (const [source, ids] of entries) {
      if (chosen && !ids.includes(chosen)) continue;
      const dir = join(temp, source);
      mkdirSync(dir);
      const raw = ids.map((_, i) => join(dir, i ? 'raw-upper.glb' : 'raw.glb'));
      const out = ids.map(id => join(dir, id + '.glb'));
      run(process.env.BLENDER || 'blender', ['-b', '-t', '1', '--factory-startup', '--python-exit-code', '1',
        '-P', 'scripts/blender/west_' + source + '.py', '--', ...raw]);
      for (const [i, path] of out.entries()) {
        if (chosen && ids[i] !== chosen) continue;
        // L7 packs its vertex colours in its generator. LG is already plain
        // glTF. Registered facades retain the community format (no meshopt).
        if (source === 'lg') copyFileSync(raw[i], path);
        else if (i === 0 && ['hyundai', 'uplex', 'ls', 'prugio', 'mecenat', 'delight'].includes(source)) {
          run(process.execPath, ['node_modules/gltfpack/cli.js', '-i', raw[i], '-o', path,
            '-km', '-vpi', '-vp', '16', '-vt', '13', '-vn', '8']);
        } else if (source !== 'l7') {
          copyFileSync(raw[i], path);
          run(process.execPath, ['scripts/compress-heroes.mjs', path]);
        }
        const data = readFileSync(path);
        if (data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(8) !== data.length) throw new Error(path);
        products.push([path, resolve(values.out, ids[i] + '.glb')]);
      }
    }
    mkdirSync(values.out, { recursive: true });
    for (const [from, to] of products) copyFileSync(from, to);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
