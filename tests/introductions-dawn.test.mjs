import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  event, rise, time, restricted, friends, trail, departure, take, summit, retrace, advice,
} from '../public/god/introductions/dawn-trail.js';
import { albumGuide, memento } from '../public/god/introductions/dawn-album.js';
import { memories, anniversary, readLetter, seal } from '../public/god/introductions/dawn-letter.js';
import { bellSound } from '../public/god/introductions/dawn-scene.js';

const midnight = Date.UTC(2026, 11, 31, 15);
const nextYear = Date.UTC(2027, 11, 31, 15);
const steps = script => [...script].map(Number);
const morning = steps('1012200');

test('the archived 2026 ceremony spans midnight, with the closure ending before the calculated sunrise', () => {
  assert.equal(time(event.start), '23:15');
  assert.equal(time(event.end), '00:25');
  assert.equal(time(event.bell), '00:00');
  assert.equal(event.end - event.start, 70);
  assert.equal(event.strokes, 33);
  assert.equal(restricted(-361), false);
  assert.equal(restricted(-360), true);
  assert.equal(restricted(event.end), true);
  assert.equal(restricted(419), true);
  assert.equal(restricted(420), false);
  assert.equal(time(rise), '07:47');
  assert.equal(new URL(event.source).hostname, 'www.seoul.go.kr');
});

test('the companions are authored Seoul citizens, and the recap never treats lifetime counts as annual counts', () => {
  const cast = JSON.parse(readFileSync(new URL('../public/data/npc/seoul-citizens.json', import.meta.url))).citizens;
  for (const f of friends) assert.equal(cast.find(p => p.uuid === f.id).displayName, f.name[0]);
  const id = friends[0].id;
  const saved = { b: {
    [id]: [15, '2026-08-04'], a: [1, '2026-12-31'], b: [4, '2027-01-01'],
    c: [1, '2026-02-29'], d: [0, '2026-02-01'], e: [1, null], f: ['9', '2026-06-22'],
  } };
  const before = structuredClone(saved);
  const facts = memories(saved, new Set([id]), 0);
  assert.deepEqual(facts, { helped: 2, shared: 15, last: '2026-08-04', connected: true });
  assert.deepEqual(saved, before);
  assert.deepEqual(memories(null, null, 1), { helped: 0, shared: 0, last: null, connected: false });
});

test('tea is consumed before walking and a blocked step never mutates the current walk', () => {
  const s = departure(1);
  const after = take(s, 4);
  assert.equal(after.warmth, 6);
  assert.equal(after.minutes, event.end + 5 + 28);
  assert.equal(after.tea, 1);
  assert.equal(take({ ...s, tea: 0 }, 4), null);
  assert.equal(take({ ...s, warmth: 1 }, 1), null);
  assert.deepEqual(s, departure(1));
  for (const pick of [-1, 6, null, '1', {}, true, 1.5]) assert.equal(take(s, pick), null);
  for (const bad of [null, {}, Array(1), Array(8).fill(0)]) assert.equal(retrace(0, bad), null);
  assert.equal(retrace(9, []), null);
  assert.equal(take(retrace(0, morning).state, 0), null);
});

test('every complete half hour at the summit consumes warmth, equality does not miss the sun', () => {
  const s = { ...retrace(0, morning).state, minutes: rise, warmth: 1, tea: 0 };
  assert.equal(summit(s).ending, 'sunrise');
  assert.equal(summit({ ...s, minutes: rise + 1 }).ending, 'late');
  assert.equal(summit({ ...s, minutes: rise - 29 }).ending, 'sunrise');
  assert.equal(summit({ ...s, minutes: rise - 30 }).ending, 'shelter');
  assert.equal(summit({ ...s, minutes: rise - 90, tea: 1 }).ending, 'sunrise');
  assert.equal(summit({ ...s, minutes: rise - 120, tea: 1 }).ending, 'shelter');
});

// Independent enumeration with no memo table. Compare the entire first
// choice forecast and the guide's three-level optimisation for each cast.
test('all seven-leg itineraries agree with forecasts and the three companion goals', () => {
  const winners = new Set();
  for (let i = 0; i < friends.length; i++) {
    const counts = Array(6).fill(0), found = new Set();
    let best = -1;
    function visit(j, min, warmth, tea, story, quiet, photo, first) {
      if (j === 7) {
        const loss = Math.floor((rise - min) / 30);
        if (min > rise) return found.add('late');
        if (warmth + tea * 3 <= loss) return found.add('shelter');
        found.add('sunrise');
        counts[first]++;
        const cups = tea - Math.max(0, Math.ceil((1 + loss - warmth) / 3));
        if (i === 0 && (story < 4 || photo < 2 || min > rise - 20)) return;
        if (i === 1 && (quiet < 4 || !story || !photo || !cups)) return;
        if (i === 2 && (photo < 5 || story < 2 || min < rise - 30)) return;
        const common = [story, quiet, photo - 1][i];
        best = Math.max(best, (warmth + 3 * tea - loss) * 100 + common * 10 + cups);
        return;
      }
      for (let move = 0; move < (tea ? 6 : 3); move++) {
        const index = move % 3, drink = move >= 3 ? 1 : 0;
        const action = trail[j].actions[index];
        const temp = Math.min(8, Math.min(8, warmth + 3 * drink) + action.warmth);
        if (temp > 0) visit(j + 1, min + action.minutes + 5 * drink, temp, tea - drink,
          story + Number(index === 0), quiet + Number(index === 1), photo + Number(index === 2), first ?? move);
      }
    }
    visit(0, event.end, friends[i].warmth, friends[i].tea, 0, 0, Number(i === 2));
    assert.equal(found.size, 3);
    assert.deepEqual(advice(departure(i)), counts);
    const guide = albumGuide(departure(i));
    assert.equal(guide.reserve * 100 + guide.common * 10 + guide.cups, best);
    assert.ok(memento(retrace(i, guide.path).state));
    winners.add(guide.path.join(''));
    const partial = retrace(i, guide.path.slice(0, 3)).state;
    const rest = albumGuide(partial);
    assert.ok(memento(retrace(i, [...guide.path.slice(0, 3), ...rest.path]).state));
  }
  assert.equal(winners.size, 3);
});

test('a portable wish reopens on the Korean calendar date, including leap-day replays', () => {
  const note = '다음에는 동생과 함께 🌅';
  const code = seal(0, morning, note, midnight + 45500000);
  assert.match(code, /^DAWN1-/);
  assert.equal(readLetter(code, midnight), null);
  const closed = readLetter(code, nextYear - 1);
  assert.equal(closed.note, null);
  assert.equal(closed.date, '2027-01-01');
  assert.equal(closed.opens, '2028-01-01');
  assert.equal(readLetter(code, nextYear).note, note);
  assert.deepEqual(readLetter(code, nextYear).choices, morning);
  assert.equal(anniversary(Date.UTC(2028, 1, 28, 15)), Date.UTC(2029, 1, 27, 15));
  assert.equal(anniversary(Date.UTC(2027, 5, 11, 14, 59)), Date.UTC(2028, 5, 10, 15));
  assert.equal(anniversary(NaN), null);
});

test('no early gift from unfinished, late, shelter, malformed or oversized records', () => {
  for (const path of [[], steps('0000012'), steps('0033521')]) assert.equal(seal(0, path, 'wish', midnight), null);
  for (const note of [' ', null, 'a'.repeat(121), '\u0000', 'a\u202eb', '\ud800']) {
    assert.equal(seal(0, morning, note, midnight), null);
  }
  const good = seal(0, morning, 'wish', midnight);
  for (const bad of [null, '', {}, 'DAWN2-abc', 'DAWN1-a', 'DAWN1-' + '0'.repeat(1111), good + '=',
    'DAWN1-' + btoa(JSON.stringify([midnight, 0, morning, 'wish', 1]))]) {
    assert.equal(readLetter(bad, nextYear), null);
  }
});

test('no sound context is required for the visual-only ceremony', async () => {
  const controller = new AbortController();
  const sound = bellSound(controller.signal);
  sound.strike();
  controller.abort();
  assert.equal(await sound.enable(), false);
  sound.close();
});
