// node scripts/textures/build-city-light.mjs [cache directory]
import { FloatType } from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { bakeAtlas } from './scan-atlas.mjs';

const scans = [
  [
    "red_brick_03",
    [
      "c37ef11bb94a533d1c758c5c7d7199264e90f19b23946766c7c59aa189c11ff6",
      "3bcb8714c450369915a9608a9e5318433a5e5df932184519bdbfd993dec16a9f",
      "8866779a31fdda349433ed749b299bf0b4bb7c56b1ca12637ca3d17642a07982"
    ]
  ],
  [
    "granite_tile",
    [
      "758f9b1cdce11bc6f6a805cdea18fb789639befe40608020ab6087c5c1cba1e5",
      "53a80f10b8a8b38ac6551e4a838d1ef77602e74858dfb2364f96be5450c3bc11",
      "d3f326fdddbc57341c15bb7f3dbb93a851d5625709b9aecf70f490c66618f23b"
    ]
  ],
  [
    "painted_plaster_wall",
    [
      "6fd812ed8dd5be1873c29aeef38ce9bf1fb30a22c6d4b3a12db725e98c26a1be",
      "2d601a46ed5ce2af866741c53cafa3cba472620c272e633b6484d4de16a80eb1",
      "8d6a2e391e87130aabb1dc6fea23e6ebcc80aca6559a0aa82e57b75729055be5"
    ]
  ],
  [
    "concrete_wall_007",
    [
      "6399f39d4937d07b41a10f592eef5b4c955810545b889c0ba808fae77e394de4",
      "5ac45b016bcb9bac58c82b5c81bd4b2d49e14cb704795e6cc6b0e82a2db42969",
      "e821fb48a8a1f31fbee196ef8c7a6a67957fd71f77422391d59b7ae436660341"
    ]
  ]
];
await bakeAtlas(scans, 'cladding', 1536, '2k');

// Encode linear radiance, not a tone-mapped preview. The inverse transfer
// in skyline-light.js recovers values above 1 before PMREM integration.
const url = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/urban_street_02_1k.hdr';
const file = process.argv[2] ? await readFile(process.argv[2] + '/street.hdr') : await (await fetch(url)).arrayBuffer();
if (createHash('sha256').update(new Uint8Array(file)).digest('hex') !== 'beb1258603f250f6204da5ea4ddb04d0b948a5ac086699bc132d37c4a6defce5') throw Error('HDR source changed');
const { width, height, data } = new HDRLoader().setDataType(FloatType).parse(new Uint8Array(file).buffer);
const rgb = Buffer.alloc(width * height * 3);
for (let i=0; i<width*height; ++i) for (let j=0; j<3; ++j)
  rgb[3*i+j] = Math.min(255, Math.round(25.5*Math.log2(1+data[4*i+j]*100)));
await sharp(rgb, { raw: { width, height, channels: 3 } })
  .webp({ quality: 95, effort: 6 }).toFile('public/textures/urban_light.webp');
