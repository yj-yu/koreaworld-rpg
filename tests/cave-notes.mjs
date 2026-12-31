import assert from 'node:assert/strict';
import { makeNotebook, noteSight } from '../public/caves/field-notes.js';

export function checkFieldNotes(caves, en) {
  function translate(text, slots = {}) {
    let out = en[text];
    assert.ok(out, 'missing English for ' + text);
    for (const [key, value] of Object.entries(slots)) out = out.replaceAll('{' + key + '}', value);
    assert.doesNotMatch(out, /[{}가-힣]|undefined|NaN/);
    return out;
  }
  for (const cave of caves) {
    const book = makeNotebook(cave);
    assert.ok(book, cave.id);
    const stops = book.stops;
    const [outbound, back, last] = book.order;
    assert.equal(new Set(outbound).size, cave.sights.length);
    assert.equal(new Set([...back, ...last]).size, cave.sights.length);
    assert.equal(back.at(-1), 0);
    assert.equal(last.at(-1), stops.length - 1);
    const route = book.order.flat();
    let state = { ticket: [11], seen: [12], sights: { [stops[0].at]: 1 } };
    for (const [i, id] of route.entries()) {
      // Every other formation is a wrong guess. It must give an accurate
      // distance from the observation point without changing the next match.
      for (const wrong of stops) {
        if (wrong === stops[id]) continue;
        const before = JSON.stringify(state);
        const hint = noteSight(book, state, wrong, translate);
        assert.equal(hint.changed, false);
        assert.equal(JSON.stringify(state), before);
        assert.equal(hint.lines[0][1].name, en[stops[id].ko]);
        assert.equal(hint.lines[1][1].m, Math.abs(wrong.at - stops[id].at));
        for (const line of hint.lines) translate(...line);
      }
      const found = noteSight(book, state, stops[id], translate);
      assert.equal(found.changed, true);
      assert.equal(state.caveNotes.matches, i + 1);
      for (const line of found.lines) translate(...line);
      const next = route[i + 1];
      if (next !== undefined) {
        assert.notEqual(next, id);
        // Count on the game trail, not a straight line through the cave walls.
        if (i + 1 >= outbound.length && i + 1 < outbound.length + back.length) {
          assert.ok(next < id);
          assert.ok(found.lines.at(-1)[1].clue.includes(String(id - next)));
        }
        if (i + 1 >= outbound.length + back.length) {
          assert.ok(next > id);
          assert.equal(found.lines.at(-1)[1].m, stops[next].at - stops[id].at);
        }
      }
      state = JSON.parse(JSON.stringify(state));
      assert.equal(noteSight(book, state, stops[id], translate).changed, false);
    }
    for (const s of stops) {
      assert.deepEqual(noteSight(book, state, s, translate), { changed: false, lines: [] });
    }
    assert.deepEqual(state.sights, { [stops[0].at]: 1 });
    assert.deepEqual(state.ticket, [11]);
    assert.deepEqual(state.seen, [12]);
    // Leave unrecognized versions intact and fail closed on ambiguous positions.
    const newer = { caveNotes: { version: 2, matches: 7 } };
    assert.equal(noteSight(book, newer, stops[0], translate).changed, false);
    assert.deepEqual(newer.caveNotes, { version: 2, matches: 7 });
    assert.equal(makeNotebook({ ...cave, sights: [...stops, stops[0]] }), null);
    assert.equal(makeNotebook({ ...cave, sights: stops.slice(0, 2) }), null);
    assert.equal(noteSight(null, {}, stops[0], translate).changed, false);
    const moved = makeNotebook({ ...cave, sights: [{ ...stops[0], at: stops[0].at + 1 }, ...stops.slice(1)] });
    assert.ok(noteSight(moved, state, moved.stops[0], translate).changed);
    assert.equal(state.caveNotes.matches, 1);
  }
}
