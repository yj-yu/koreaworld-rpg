// stdin [[lat, lon], ...] → 자치구 이름 배열 (src/districts.js 경계 판정)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setSeoulDistrictBoundaries, detectSeoulDistrict } from '../../src/districts.js';
import '../lib/world-static.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
setSeoulDistrictBoundaries(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-district-boundaries.json'), 'utf8')));
const pts = JSON.parse(fs.readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(pts.map(([lat, lon]) => detectSeoulDistrict(lat, lon)?.name ?? null)));
