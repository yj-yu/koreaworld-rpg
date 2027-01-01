import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function bakeAtlas(scans, prefix, cell, resolution) {
  const guard = cell / 32, size = cell - 2 * guard, width = cell * 2;
  const tint = new Uint8ClampedArray(width * width * 3), detail = new Uint8ClampedArray(tint.length);
  async function decode(name, key, sha) {
    const file = name + '_' + key + '.jpg';
    let buf;
    if (process.argv[2]) buf = await readFile(join(process.argv[2], file));
    else {
      const stem = name + '_' + (key === 'Diffuse' ? 'diff' : key) + '_' + resolution + '.jpg';
      const response = await fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/' + resolution + '/' + name + '/' + stem);
      if (!response.ok) throw Error(file + ' ' + response.status);
      buf = Buffer.from(await response.arrayBuffer());
    }
    if (createHash('sha256').update(buf).digest('hex') !== sha) throw Error(file + ' changed');
    const image = sharp(buf).resize(size, size);
    const raw = await image.raw().toBuffer();
    const mean = [0, 0, 0];
    for (let i = 0; i < raw.length; i++) mean[i % 3] += raw[i];
    return { raw, mean: mean.map(v => v / (size * size)) };
  }

  for (const [id, [name, hashes]] of scans.entries()) {
    const [albedo, normal, arm] = await Promise.all(['Diffuse','nor_gl','arm'].map((key, k) => decode(name, key, hashes[k])));
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const wrap = i => (i + size - guard) % size;
      const p = (wrap(x) + wrap(y) * size) * 3;
      const q = ((id % 2) * cell + x + ((id >> 1) * cell + y) * width) * 3;
      const cavity = .54 + .46 * arm.raw[p] / arm.mean[0];
      for (let k = 0; k < 3; k++) {
        const v = albedo.raw[p+k] / albedo.mean[k];
        tint[q+k] = 128 * v * cavity;
      }
      // Store centered slopes and roughness deviations, with headroom for filtering.
      detail[q] = 128 + (normal.raw[p] - normal.mean[0]) * 1.45;
      detail[q+1] = 128 + (normal.raw[p+1] - normal.mean[1]) * 1.45;
      detail[q+2] = 128 + (arm.raw[p+1] - arm.mean[1]) * 3;
    }
  }
  for (const [name, pixels] of [[prefix+'_tint',tint], [prefix+'_relief',detail]]) {
    const info = await sharp(Buffer.from(pixels), { raw: { width, height: width, channels: 3 } })
      .webp({ quality: 90, smartSubsample: true, effort: 6 }).toFile('public/textures/' + name + '.webp');
    console.log(name, info.size);
  }
}
