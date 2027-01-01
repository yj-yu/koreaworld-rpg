// 놀이용 지역 특보가 평년 날씨 모형(weather.climWeek)을 따름(public/news/news.js climWarn): 모형이 그날 그 시도에 폭염, 한파, 강한 비, 많은 눈을
// 내면 특보가 뜨고, 아니면 안 뜸. 태풍, 황사, 산불은 모형에 없어 예전 확률 그대로. 날씨 모듈이 없으면(노드 시험) 확률
// Run: node tests/news-clim-warn.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { dayEvents, climWarn } from '../public/news/news.js';

assert.equal(climWarn('heat', { hi: 34 }), true); assert.equal(climWarn('heat', { hi: 31 }), false);
assert.equal(climWarn('cold', { lo: -13 }), true); assert.equal(climWarn('cold', { lo: -8 }), false);
assert.equal(climWarn('rain', { wet: true, snow: false, mm: 20 }), true); assert.equal(climWarn('rain', { wet: true, snow: false, mm: 3 }), false);
assert.equal(climWarn('snow', { wet: true, snow: true, mm: 2, cm: 8 }), true); assert.equal(climWarn('snow', { wet: true, snow: true, mm: 2, cm: 3 }), false); assert.equal(climWarn('rain', { wet: true, snow: true, mm: 20 }), false);
assert.equal(climWarn('typhoon', { hi: 40 }), null); assert.equal(climWarn('dust', {}), null); assert.equal(climWarn('heat', null), null);

const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8'));
const PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8'));
const MK = JSON.parse(fs.readFileSync('public/data/seoul-markets.json', 'utf8'));
const KR = JSON.parse(fs.readFileSync('public/data/news/korea.json', 'utf8'));
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
globalThis.__game = { weather: W };
const rule = Object.fromEntries(KR.wx.map(r => [r[0], r]));
let heat = 0, days = 0, rainN = 0, snowN = 0, coldN = 0;
for (const [y, m, kind] of [[2027, 7, 'heat'], [2027, 8, 'heat'], [2027, 7, 'rain'], [2027, 1, 'snow'], [2027, 1, 'cold']]) {
  for (let d = 1; d <= 28; d++) {
    const t = Date.parse(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00+09:00`);
    const ev = dayEvents(t, J, PU, MK, undefined, KR).filter(e => e.k === 'wx' && e.wk === kind);
    for (const sd of rule[kind][3]) {
      if (sd === '서울') continue;
      const c = KR.sido[sd], md = W.climWeek(t, 1, c[0], c[1], NaN)[0], want = climWarn(kind, md);
      assert.equal(ev.some(e => e.sd === sd), want, `${kind} ${sd} ${y}-${m}-${d} 모형과 같아야 ` + JSON.stringify(md));
      if (kind === 'heat') { heat += want; days++; } if (kind === 'rain') rainN += want; if (kind === 'snow') snowN += want; if (kind === 'cold') coldN += want;
    }
  }
}
// 한여름 남부 폭염 특보 날이 아주 드물지도, 매일도 아님 (대구 폭염일수 평년 한 해 약 25일, 추정 범위 넓게)
assert.ok(heat > 0 && heat < days * .8, `heat ${heat}/${days}`);
console.log(`news clim warn OK (heat ${heat}/${days}, rain ${rainN}, snow ${snowN}, cold ${coldN})`);
// 태풍: 평년 모형(climTyphoon)이 정함. 2028년 첫 태풍(6월) 무렵 제주에 특보, 서울에는 없고, 태풍 없는 날은 없음
{ const { typhoons } = await import('../public/app-ext/weather.js'), e = typhoons(2028)[0], d0 = new Date(e.t0 + 9 * 36e5);
  assert.equal(climWarn('typhoon', { ty: .4 }), true); assert.equal(climWarn('typhoon', { ty: .1 }), false);
  const tyOn = t => dayEvents(t, J, PU, MK, undefined, KR).filter(x => x.k === 'wx' && x.wk === 'typhoon');
  const near = [0, 1].flatMap(i => tyOn(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate() + i, 3)));
  assert.ok(near.some(x => x.sd === '제주'), 'Jeju warned: ' + near.map(x => x.sd)); assert.ok(!near.some(x => x.sd === '서울'));
  assert.equal(tyOn(Date.parse('2028-06-01T12:00+09:00')).length, 0, 'no typhoon, no warning');
  const wk = W.climWeek(Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate(), 3), 2, 33.5, 126.53, NaN); assert.ok(wk.some(d => d.ty >= .3 && d.wet), 'climWeek carries the typhoon');
  console.log('typhoon warn OK', near.map(x => x.sd).join(' ')); }
