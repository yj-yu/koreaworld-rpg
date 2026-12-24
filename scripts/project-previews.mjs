// The five navigation buttons need only small, uncropped variants.
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = join(import.meta.dirname, '../public/project/img');
await mkdir(join(root, 'previews'), { recursive: true });
for (const place of ['namsan', 'gwanghwamun', 'gangnam', 'yeouido', 'jamsil']) {
  const name = 'seoul-' + place + '.webp';
  await sharp(join(root, name)).resize({ width: 300, withoutEnlargement: true })
    .webp({ quality: 81, effort: 5 }).toFile(join(root, 'previews', name));
}
