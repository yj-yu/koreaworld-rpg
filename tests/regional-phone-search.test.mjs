import assert from 'node:assert/strict';
import test from 'node:test';
import { findStops } from '../public/phone/transit/directory.js';

// No DOM, game or optional phone app is needed to check the text matcher.
globalThis.document = { baseURI: 'https://offline.invalid/' };
const { match } = await import('../public/phone/phone.js');
delete globalThis.document;

test('every precomposed Hangul syllable keeps its initial in mixed queries', () => {
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  for (let initial = 0; initial < initials.length; initial++) {
    for (let offset = 0; offset < 588; offset++) {
      const syllable = String.fromCharCode(0xac00 + initial * 588 + offset);
      const label = 'A ' + syllable + ' 12';
      assert.equal(match(label, 'a' + initials[initial] + '12'), true);
      assert.equal(match(label, syllable + '1'), true);
      assert.equal(match(label, initials[(initial + 1) % initials.length] + '1'), false);
    }
  }
});

test('literal jamo, foreign names, punctuation and noninitial queries match the original rules', () => {
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  for (const label of ['7-2번 (학교)', 'ㄱㄴ 마을', 'Busan Station', '강릉역 2번', '여수 EXPO🚆', '마을']) {
    const text = label.toLowerCase().replace(/\s+/g, '');
    const converted = text.replace(/[가-힣]/g, c => initials[Math.floor((c.charCodeAt(0) - 44032) / 588)]);
    for (const q of ['', 'ㄱㄴ', '2ㅂ', 'ㄹㅇ2', '🚆', '역', 'expo', '7-2', 'school', 'busan', '마ㅇ', 'ᄆ']) {
      assert.equal(match(label, q), text.includes(q) || converted.includes(q), label + ' / ' + q);
    }
  }
});

test('native labels are matched once per miss, translated names still outrank partial matches', () => {
  const stops = ['마을입구', '학교', '시장'].map((name, i) => ({ name, x: i, z: 0, id: 's' + i }));
  const pack = { stops };
  const calls = [];
  const trace = (name, q) => { calls.push(name); return match(name, q); };
  assert.deepEqual(findStops(pack, stops[0], '없는말', s => s, trace), []);
  assert.deepEqual(calls, stops.flatMap(s => [s.name, s.id]));
  const names = name => name === '학교' ? 'Village' : 'Village road';
  const hits = findStops(pack, stops[0], 'Village', names, match);
  assert.deepEqual(hits.map(([s]) => s.id), ['s1', 's0', 's2']);
});

test('equal-distance hub candidates across grid cells preserve the original cell and platform order', () => {
  const stops = [50, -50, 50, -50, -50, -50, -50].map((x, i) => ({ id: 'k' + i, x, z: 0, name: '마을' }));
  const pack = { stops, hubs: [['station', 'Hillside', 37.5665, 126.978]] };
  const hits = findStops(pack, { x: 0, z: 0 }, 'Hillside', s => s, match);
  assert.deepEqual(hits.map(([s]) => s.id), ['k1', 'k3', 'k4', 'k5']);
});
