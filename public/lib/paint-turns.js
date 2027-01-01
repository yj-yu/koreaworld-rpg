// Pictures drawn at run time (boards, food, wall paintings, the letters of a street) in turns of the shared queue (build-turn.js).
// The first word in a new size or script costs 2 to 15 ms, because the browser looks for a font that has the letters. A sheet with
// thirty of them used to be drawn in a handful of frames, each of which was dropped.
//   const cells = await inTurns(paint(sheet));   paint is a generator that yields wherever it may be left for the next frame
//   const cells = atOnce(paint(sheet));          the same picture in one go
// Nobody else may draw on the same canvas in between: a clip or a transform may be open while the painter waits.
import { nextTurn } from './build-turn.js';

export const PART = 3; // ms of a turn

/** runs a generator to its end, some ms per frame; stop() answers true once nobody wants the result (then: undefined) */
export function inTurns(it, { ms = PART, stop } = {}) {
  return new Promise((done, fail) => {
    const step = () => {
      const t0 = performance.now();
      try {
        do {
          if (stop?.()) { it.return?.(); return done(); }
          const r = it.next();
          if (r.done) return done(r.value);
        } while (performance.now() - t0 < ms);
      } catch (e) { return fail(e); }
      nextTurn(step);
    };
    nextTurn(step);
  });
}

export function atOnce(it) { for (;;) { const r = it.next(); if (r.done) return r.value; } }

/** what a drawing function answered: a generator is drawn step by step, anything else is finished already */
export function* parts(r) { if (r && typeof r.next === 'function') yield* r; }
