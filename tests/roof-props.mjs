// 옥상 소품 열두 가지의 세 버전: 삼각형 예산, 같은 크기, 바깥을 보는 면, 밤에 켜지는 색, 구운 파일이 원본과 같은지 검사
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MODELS, SHEET } from '../scripts/lib/roof-props/models.mjs';
import * as LOW from '../public/props/roof-models.js';

const KIND = { small: [150, 500, 1000], ordinary: [300, 1000, 2000], big: [900, 3000, 6000] };
// 이전 모델의 경계(최소, 최대). 새 모델도 같은 자리를 차지한다
const PROPS = {
  'roof-helipad': ['big', [-5.01, -.36, -5.01], [5.01, 4.58, 5.01]],
  'roof-hvac-tower': ['big', [-4.6, -.35, -4.3], [4.65, 4.82, 4.3]],
  'roof-crown-frame': ['big', [-4.7, -.34, -4.7], [4.7, 12.94, 4.7]],
  'apt-gable-crown': ['big', [-9.98, -.3, -4.97], [9.98, 4.68, 4.97]],
  'seoul-rooftop-sign': ['big', [-4.78, -.35, -1.73], [4.78, 5.75, 1.15]], // 앞으로 나온 조명 0.55 m만 새로 생김
  'church-cross': ['ordinary', [-1.4, -.3, -.7], [1.4, 9.2, .7]],
};
const step = (e, v) => +(v >= e);
// meta.frag가 색 c, 로컬 높이 y에서 밤에 켜는 부분(이름)
function glow([r, g, b], y) {
  const mn = Math.min(r, g, b), hit = [], sg = step(6.2, y);
  const t = (n, ...v) => { if (v.every(Boolean)) hit.push(n); };
  t('red', y >= .8, r - Math.max(g, b) >= .6); t('green', g - Math.max(r, b) >= .5); t('warm', Math.min(r, g) >= .9, b <= .7);
  t('white', sg, mn >= .75); t('sign', sg, (g >= .08 && r <= .03) || (b >= .3 && r <= .05) || (r >= .45 && g >= .12 && b <= .05));
  t('c', y >= .8, y <= 2.2, r >= .75, g >= .38, b <= .025); t('d', y >= .7, y <= 1.6, r >= .75, g >= .06, g <= .22, b <= .02);
  t('r', y >= .45, y <= .95, mn >= .88); t('k', y >= .74, y <= 1.8, g >= .78, b >= .6, r <= .48);
  t('h', y >= 1.64, y <= 2.02, (g >= .3 && b >= .08 && r <= .05) || mn >= .85); t('w', y >= 2.2, y <= 5.25, r >= .86, g >= .68, b >= .26, b <= .48);
  t('u', y >= 1.55, y <= 5.65, (b >= .48 && g >= .48 && r <= .15) || (r >= .7 && b >= .22 && g <= .25) || (r >= .88 && g >= .44 && g <= .65 && b >= .1 && b <= .24) || (b >= .94 && r >= .8));
  t('i', y >= .45, y <= 2.55, r >= .86, g >= .74, g <= .86, b >= .52, b <= .68); t('p', y >= 1.98, y <= 2.18, r >= .5, r <= .56, g >= .6, g <= .66, b >= .58, b <= .64);
  return hit;
}
const ALLOW = { 'seoul-rooftop-sign': ['warm'], default: ['red', 'green'] };

function shape(name, g, tag, both = false) {
  const { position: P, normal: N, color: C, index: I } = g, at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  assert.ok([...P, ...N, ...C].every(Number.isFinite), `${tag} finite`);
  assert.ok(C.every(v => v >= 0 && v <= 1), `${tag} colours in range`);
  let bad = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [at(P, I[i]), at(P, I[i + 1]), at(P, I[i + 2])], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = at(N, I[i]).map((v, k) => v + at(N, I[i + 1])[k] + at(N, I[i + 2])[k]);
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < -1e-9) bad++;
  }
  assert.equal(bad, 0, `${tag} normals face the drawn side`);
  const box = [Math.min, Math.max].map(f => [0, 1, 2].map(k => { let m = P[k]; for (let i = k; i < P.length; i += 3) m = f(m, P[i]); return m; }));
  return { tris: I.length / 3, box };
}

const src = fs.readFileSync(new URL('../public/app-ext/rooftops.js', import.meta.url), 'utf8');
assert.ok(src.includes(`vec3(${SHEET.map(v => String(v).replace(/^0/, ''))})`), 'the board shader looks for the sheet colour');
{ // shader and lettering agree on the layout of a board, west and north of the origin too
  const { boardLayout, BOARD_TEXT } = await import('../public/props-ext/sign-extras.js');
  assert.ok(src.includes('mod(floor(instanceMatrix[3].x)+3.*floor(instanceMatrix[3].z),24.)'));
  const seen = new Set(), mod = (a, b) => a - b * Math.floor(a / b);
  for (let i = 0; i < 200; i++) { const x = i * 97.3 - 9000, z = 7000 - i * 61.7, l = boardLayout(x, z); assert.equal(l, mod(mod(Math.floor(Math.fround(x)) + 3 * Math.floor(Math.fround(z)), 24), 4)); seen.add(l); }
  assert.equal(seen.size, 4);
  for (const [x, hw, y, h] of BOARD_TEXT) assert.ok(Math.abs(x) + hw < 4.5 && y > 1.9 && y + h < 5.5, 'lettering stays on the sheet');
}
const rows = [];
assert.deepEqual(Object.keys(MODELS).sort(), Object.keys(PROPS).sort());
for (const [name, make] of Object.entries(MODELS)) {
  const [kind, lo, hi] = PROPS[name], n = [];
  for (const L of [0, 1, 2]) {
    const g = make(L), tag = `${name} L${L}`, s = shape(name, g, tag);
    n.push(s.tris);
    assert.ok(s.tris <= KIND[kind][L] * (L === 1 ? 1.1 : 1), `${tag}: ${s.tris} triangles over the ${kind} budget`);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(s.box[0][k] - lo[k]) < .15 && Math.abs(s.box[1][k] - hi[k]) < .15, `${tag}: size changed ${JSON.stringify(s.box)}`);
    const lit = new Set();
    for (let i = 0; i < g.position.length; i += 3) for (const h of glow(g.color.slice(i, i + 3), g.position[i + 1])) lit.add(h);
    const ok = ALLOW[name] || ALLOW.default;
    assert.ok([...lit].every(h => ok.includes(h)), `${tag}: unexpected night glow ${[...lit]}`);
    if (name !== 'seoul-rooftop-sign') assert.ok(lit.has('red'), `${tag}: red lamps stay lit`);
    else {
      assert.ok(lit.has('warm'), `${tag}: lamps stay lit`);
      let sheet = 0; for (let i = 0; i < g.color.length; i += 3) sheet += SHEET.every((v, k) => g.color[i + k] === v);
      assert.equal(sheet, 4, `${tag}: one sheet in the colour the board shader looks for`);
    }
    // 구운 파일: 삼각형 수와 정점 자리(워터마크가 흔드는 1 mm 안)가 원본과 같다
    const b = fs.readFileSync(new URL(`../public/models/${name}${['-far', '', '-hi'][L]}.glb`, import.meta.url)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), base = 28 + b.readUInt32LE(12), p = j.meshes[0].primitives[0], acc = i => { const a = j.accessors[i]; return [a, base + (j.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0)]; };
    const [ia, io] = acc(p.indices), [pa, po] = acc(p.attributes.POSITION);
    assert.equal(ia.count, g.index.length, `${tag}: run node scripts/bake-roof-props.mjs`); assert.equal(pa.componentType, 5126);
    for (let i = 0; i < ia.count; i += 7) for (let k = 0; k < 3; k++) assert.ok(Math.abs(b.readFloatLE(po + b.readUInt16LE(io + i * 2) * 12 + k * 4) - g.position[g.index[i] * 3 + k]) < .002, `${tag}: baked file differs, run node scripts/bake-roof-props.mjs`);
  }
  assert.ok(n[0] < n[1] && n[1] < n[2]);
  rows.push(`${name} ${n.join('/')}`);
}
for (const [name, kind] of Object.entries({ tank: 'ordinary', stair: 'ordinary', condenser: 'ordinary', dish: 'small', rail: 'small', bed: 'ordinary', coping: 'small', room: 'ordinary', lid: 'small', yard: 'ordinary' })) for (const dry of name === 'bed' ? [false, true] : [false]) {
  const n = [0, 1, 2].map(L => { const s = shape(name, LOW[name](L, dry), `${name} L${L}`); assert.ok(s.box[0][1] >= (name === 'coping' ? -.901 : -1e-6), 'rests on the roof') /* a coping sits .9 m up and reaches down to the foot of the parapet */; assert.ok(s.tris <= KIND[kind][L], `${name} L${L}: ${s.tris} triangles over the ${kind} budget`); return s.tris; });
  rows.push(`${name}${dry ? ' (winter)' : ''} ${n.join('/')}`);
}
console.log(`[PASS] roof-props far/standard/detailed ${rows.join(', ')}`);
