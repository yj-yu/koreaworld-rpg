// 공통 외형 규칙(public/avatar/look.js) 시험. 브라우저 없이 돈다.
// 1) 시민 체형 부품이 아바타 부품과 같은지 2) 분포가 근거 값과 맞는지 3) 옷 색이 맨살처럼 보이지 않는지
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as L from '../public/avatar/look.js';

const J = p => JSON.parse(fs.readFileSync(new URL('../public/' + p, import.meta.url)));
const cit = J('models/citizens/manifest.json'), av = J('avatar-assets/manifest.json'), ids = new Set(av.parts.map(p => p.id));

// 1) 체형과 부품: manifest의 원본 부품과 look.js ARCH가 같고, 아바타 부품으로 모두 있다
for (const a of cit.archetypes) {
  const P = L.ARCH[a.id]; assert.ok(P, 'ARCH has ' + a.id);
  assert.deepEqual(P.slice(1), a.quaterniusSourceParts.map(f => f.replace('.glb', '')), a.id + ' parts match the baked citizen');
  for (const id of P.slice(1)) assert.ok(ids.has(id), id + ' exists as an avatar part');
}

// 2) 분포
const hexLab = h => {
  const n = parseInt(h.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const X = (.4124 * c[0] + .3576 * c[1] + .1805 * c[2]) / .95047, Y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2], Z = (.0193 * c[0] + .1192 * c[1] + .9505 * c[2]) / 1.08883;
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
const N = 4000, by = (age, sex, o) => Array.from({ length: N }, (_, i) => L.citizenLook({ uuid: `t${age}${sex}${i}`, age, sex }, o));
const W = by(35, 'f', { month: 12 }), Ls = W.map(x => hexLab(x.skin)[0] - L.SHOW_L), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const mL = mean(Ls), sdL = Math.sqrt(mean(Ls.map(v => (v - mL) ** 2)));
// Jung 2017: 세 분위 평균 60.7, 63.9, 66.7 (전체 평균 약 63.7, 분위 폭으로 본 SD 약 2.9)
assert.ok(Math.abs(mL - 63.7) < .8 && sdL > 2.2 && sdL < 3.4, `women skin L* ${mL.toFixed(1)} sd ${sdL.toFixed(2)}`);
const ab = W.map(x => hexLab(x.skin)), ma = mean(ab.map(v => v[1])), mb = mean(ab.map(v => v[2]));
assert.ok(ma > 9 && ma < 13.5 && mb > 16 && mb < 20, `women skin a* ${ma.toFixed(1)} b* ${mb.toFixed(1)}`);
const gray = age => by(age, 'm', {}).filter(x => [L.HAIR.salt, L.HAIR.gray, L.HAIR.white].includes(x.hair)).length / N;
for (const [age, want] of [[30, 0], [45, .08], [55, .22], [65, .45], [75, .7]]) assert.ok(Math.abs(gray(age) - want) < .03, `gray hair at ${age}: ${gray(age).toFixed(3)} vs ${want}`);
for (const [age, want] of [[9, .25], [16, .5], [30, .45], [50, .4], [70, .3]]) { const g = by(age, 'm', {}).filter(x => x.glasses).length / N; assert.ok(Math.abs(g - want) < .03, `glasses at ${age}: ${g.toFixed(3)}`); }
assert.deepEqual(L.citizenLook({ uuid: 'same', age: 40, sex: 'f' }, { month: 5 }), L.citizenLook({ uuid: 'same', age: 40, sex: 'f' }, { month: 5 }), 'deterministic per person');
// 체형: BMI 25 이상(체형 1, 2) 남 45.6%, 여 27.8% (국민건강영양조사 2023). 수염은 20세 이상 남성만
for (const [sex, want] of [['m', .456], ['f', .278]]) { const o = by(45, sex, {}).filter(x => x.bw >= 1).length / N; assert.ok(Math.abs(o - want) < .03, `obese share ${sex} ${o.toFixed(3)} vs ${want}`); }
assert.ok(by(30, 'f', {}).every(x => !x.bd) && by(15, 'm', {}).every(x => !x.bd), 'no beard for women and teens');
const bd = by(40, 'm', {}).filter(x => x.bd).length / N; assert.ok(bd > .05 && bd < .15, 'visible facial hair share ' + bd);
assert.equal(L.WIDTH[2], 1); assert.ok(L.WIDTH.every((w, i) => !i || w > L.WIDTH[i - 1]), 'build widths increase');
const suit = by(40, 'm', { formal: true }); assert.ok(suit.every(x => x.top === x.bottom), 'formal look is one suit');

// 3) 옷 색이 피부처럼 보이면 안 된다: 모든 계절, 모든 옷 색과 피부 분포 중심(어두움, 보통, 밝음) 사이 CIE76 거리 18 이상
const skins = [[60.7, 12.6, 17.8], [63.9, 11.1, 18.1], [66.7, 9.8, 17.5]].map(([l, a, b]) => [l + L.SHOW_L, a, b]); // 화면용 피부(보정 뒤)와 비교
const clothes = new Set(); for (const mo of [1, 4, 7, 10]) for (const x of by(30, 'f', { month: mo }).slice(0, 1500)) { clothes.add(x.top); clothes.add(x.bottom); }
// Exercise the wardrobe as well as the original manual colour generator.
for (const month of [1, 4, 7]) for (const street of ['office','child','youth','senior','worker']) {
  for (let i=0; i<500; i++) {
    const outfit=L.citizenLook({ uuid:'rack'+i,age:40,sex:i%2 ? 'm':'f' },{street,month,formal:street==='office'});
    clothes.add(outfit.top); clothes.add(outfit.bottom);
    if (outfit.formal) assert.equal(outfit.top,outfit.bottom);
  }
}
for (const c of clothes) { const q = hexLab(c), d = Math.min(...skins.map(s => Math.hypot(q[0] - s[0], q[1] - s[1], q[2] - s[2]))); assert.ok(d >= 18, `cloth ${c} too close to skin (dE ${d.toFixed(1)})`); }

// 셰이더 묶음 값은 float32로 정확해야 한다
for (const h of ['#000000', '#ffffff', '#1b1b1d', '#ba937b']) { const v = L.packLin(h); assert.ok(v >= 1 && v < 2 ** 24 && Math.fround(v) === v, 'packLin ' + h); }

console.log('avatar-look ok: parts match, skin L* %s sd %s, clothes vs skin dE >= 18', mL.toFixed(1), sdL.toFixed(2));
