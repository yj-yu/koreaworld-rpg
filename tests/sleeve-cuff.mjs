// 반팔 윗옷 위에 덧그리는 긴소매(겨울 거리 시민)는 팔 본이 주인인 삼각형으로 고른다.
// 세 꼭짓점 가운데 둘 이상일 때만 고르면 손목 둘레의 사각형마다 삼각형 하나만 뽑혀 소매 끝이 톱니가 된다.
// 하나라도 팔이면 고르는 규칙이어야 손목 둘레 한 줄이 통째로 소매가 되어 끝이 곧다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../public/avatar/avatar.js', import.meta.url), 'utf8');
const m = src.match(/isArm\[a\[f\]\] \+ isArm\[a\[f \+ 1\]\] \+ isArm\[a\[f \+ 2\]\] >= (\d)/);
assert.ok(m, 'sleeve triangle rule found');
const need = +m[1];
// 둘레 8칸, 고리 3줄(0 = 아래팔, 1 = 아래팔, 2 = 손)의 원통을 삼각형으로 나눈 것
const N = 8, isArm = [], tris = [];
for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) isArm.push(r < 2 ? 1 : 0);
for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) { const a = r * N + i, b = r * N + (i + 1) % N, c = a + N, d = b + N; tris.push([a, b, c], [b, d, c]); }
const cuff = tris.filter(t => t.some(v => v >= 2 * N));           // 손 고리에 닿는 삼각형 (손목 둘레 한 줄)
const drawn = cuff.filter(t => t.reduce((s, v) => s + isArm[v], 0) >= need).length;
assert.equal(drawn, cuff.length, `the wrist ring is sleeve all the way round (${drawn} of ${cuff.length} triangles)`);
console.log('PASS sleeve-cuff');
