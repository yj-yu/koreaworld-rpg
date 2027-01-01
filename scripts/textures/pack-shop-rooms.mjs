// Bake with scripts/textures/bake-shop-rooms.py. Pass the PNG folder as the first argument.
// Row order must match roomKind in signs.js. Extend before compression to isolate mip edges.
import { join } from 'node:path';
import sharp from 'sharp';

const width = 288, height = 160, guard = 6;
const images = [];
for (let i = 0; i < 15; i++) {
  const input = await sharp(join(process.argv[2], 'room-' + (i + 1) + '.png'))
    .removeAlpha().resize(width - 2 * guard, height - 2 * guard, { fit: 'fill' })
    .extend({ extendWith: 'copy', top: guard, bottom: guard, left: guard, right: guard })
    .png().toBuffer();
  images.push({ input, left: width * (i % 3), top: height * Math.floor(i / 3) });
}
const result = await sharp({ create: {
  width: width * 3, height: height * 5, channels: 3, background: '#000',
} }).composite(images).webp({ quality: 78, smartSubsample: true, effort: 6 })
  .toFile('public/textures/shop_rooms_albedo.webp');
console.log(result);
