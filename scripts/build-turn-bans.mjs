// 회전 금지 자료 줄이기: scripts/fetch-overture-turn-bans.py 결과(public/data/turn-bans.json의 s, 방향 벡터) 중
// AI 교통 그래프가 쓰는 지도 도로(manifest.mapRoads 등급 0..2, 터널 제외)의 꼭짓점 15 m 안 것만 남기고,
// [x, z, 들어오는 방향 각, 나가는 방향 각](m, 도) 정수 4개씩 납작한 배열로 다시 쓴다. 각은 atan2(dz, dx)를 도 단위로.
// 사용: python3 scripts/fetch-overture-turn-bans.py 다음 node scripts/build-turn-bans.mjs
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const f = path.join(ROOT, 'public/data/turn-bans.json'), J = JSON.parse(fs.readFileSync(f, 'utf8'));
if (!Array.isArray(J.s?.[0])) { console.log('[turn-bans] already packed'); process.exit(0); }
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).mapRoads;
const grid = new Set(), key = (x, z) => Math.floor(x / 15) * 100003 + Math.floor(z / 15);
for (const r of R) if (r[0] <= 2) for (let i = 2; i + 1 < r.length; i += 2) grid.add(key(r[i], r[i + 1]));
const near = (x, z) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (grid.has(key(x + i * 15, z + j * 15))) return true; return false; };
const deg = (dx, dz) => Math.round(Math.atan2(dz, dx) * 180 / Math.PI);
const s = [];
for (const [x, z, ax, az, bx, bz] of J.s) if (near(x, z)) s.push(Math.round(x), Math.round(z), deg(ax, az), deg(bx, bz));
const out = { src: J.src, s };
fs.writeFileSync(f, JSON.stringify(out));
console.log(`[turn-bans] ${J.s.length} rules, ${s.length / 4} on the traffic map roads, ${fs.statSync(f).size} bytes`);
