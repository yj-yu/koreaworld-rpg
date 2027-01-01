import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {provinces} from '../public/journey/local-quiz/load.js';
import {cases} from '../public/journey/local-quiz/expedition/decision-cases.js';
import {scenarios} from '../public/journey/local-quiz/expedition/decision.js';
import {missions, assignment, progress} from '../public/journey/local-quiz/expedition/campaign.js';
import {chapters} from '../public/journey/local-quiz/expedition/chapters.js';
import {indexPlaces, restoreStops, sequence} from '../public/journey/local-quiz/expedition/itinerary.js';
import {startSession} from '../public/journey/local-quiz/expedition/session.js';
import * as models from '../public/journey/local-quiz/expedition/decision-models.js';

// Replay the process on individual jobs. In particular, verify the crew
// optimizer by counting completed jobs every minute, without splitting work.
function reference(model, [a, b, c, d], n) {
  let elapsed = 0, count = 0;
  switch (model) {
    case models.crews:
      while (Math.floor(elapsed / b) + Math.max(0, Math.floor((elapsed - a) / c)) < n) elapsed++;
      return elapsed;
    case models.batches:
      elapsed = a;
      for (let left = n; left > 0; left -= b) elapsed += c;
      return elapsed;
    case models.cut:
      for (let used = 0; used < n; used += a - b) count++;
      return count * c;
    case models.packs: {
      let available = 0;
      for (let show = 0; show < n; show++) {
        if (available < b) {
          available = a;
          count++;
        }
        available -= b;
      }
      return count * c;
    }
    case models.departure:
      elapsed = a;
      while (elapsed < n) elapsed += b;
      return elapsed + c;
    case models.kits:
      while (n >= a && b >= c) {
        n -= a;
        b -= c;
        count++;
      }
      return count;
    case models.pipeline:
      for (let job = 1; job <= n; job++) elapsed = Math.max(elapsed, a + job * b) + c;
      return elapsed;
    case models.shifts: {
      const desks = Array(a).fill(0);
      for (let task = 0; task < n; task++) {
        if (task >= a * c && task % (a * c) < a) desks[task % a] += d;
        desks[task % a] += b;
      }
      return Math.max(...desks);
    }
    case models.deadline:
      for (let end = a + b; end <= n; end += b) count += c;
      return count;
    case models.contract:
      for (let i = 1; i <= n; i++) if (i > b) a += c;
      return a;
    case models.buffer:
      for (let hour = 0; hour < n; hour++) {
        const loss = Math.min(a, b);
        b -= loss;
        count = Math.min(c, count + a - loss);
      }
      return count;
    default:
      assert.fail('Missing reference calculation');
  }
}

let verified = 0, ties = 0;
for (const [kind, model] of Object.entries(cases)) {
  const groups = scenarios(model);
  assert.ok(groups.every(group => group.length >= 2), kind);
  for (let n = model.range[0]; n <= model.range[1]; n++) {
    const scores = model.offers.map(offer => reference(model.evaluate, offer, n));
    assert.deepEqual(model.offers.map(offer => model.evaluate(offer, n).score), scores, kind + '/' + n);
    const best = model.maximize ? Math.max(...scores) : Math.min(...scores);
    const winners = scores.filter(s => s === best).length;
    if (winners > 1) ties++;
    for (const [index, pool] of groups.entries()) {
      assert.equal(pool.includes(n), winners === 1 && scores[index] === best);
    }
    verified++;
  }

  // Re-read what the player actually sees, including shuffled bid labels.
  for (let seed = 0; seed < 40; seed++) {
    const make = en => chapters[kind]({random: sequence(kind + '/' + seed), en});
    const ko = make(false), en = make(true);
    assert.equal(en.length, 5);
    assert.equal(new Set(en.map(card => card.question)).size, 5);
    for (const [i, card] of en.entries()) {
      const [prompt, , ...lines] = card.question.split('\n');
      assert.equal(lines.length, 3);
      const n = Number(prompt.match(/\d+/)[0]);
      const scores = lines.map((line, j) => {
        assert.equal(line[0], 'ABC'[j]);
        const offer = line.slice(1).trim().split(' / ').map(Number);
        return reference(model.evaluate, offer, n);
      });
      const best = model.maximize ? Math.max(...scores) : Math.min(...scores);
      assert.equal(card.correct, 'ABC'[scores.indexOf(best)], kind);
      assert.equal(card.correct, ko[i].correct);
      assert.equal(new Set([card.correct, ...card.wrong]).size, 3);
      assert.doesNotMatch(card.question + card.why, /[가-힣]|NaN|undefined|\{n\}/);
      assert.match(ko[i].question, /모의 실습/);
      assert.notEqual(card.correct, en[i - 1]?.correct);
    }
  }
}

const routes = missions.filter(m => m.kinds.some(k => Object.hasOwn(cases, k)));
assert.deepEqual(routes.flatMap(m => m.kinds).sort(), Object.keys(cases).sort());
const base = new URL('../public/journey/local-quiz/packs/', import.meta.url);
let completed = 0;
for (const {id} of provinces) {
  const rows = JSON.parse(readFileSync(new URL(id + '.json', base)));
  const index = indexPlaces(rows);
  for (const m of routes) {
    const seed = id + '/' + m.id;
    const stops = assignment(m.kinds, index, chapters, rows, seed, false, []);
    assert.equal(stops.length, 3);
    const restored = restoreStops(stops.map(s => s.key), index, chapters, rows, seed, true);
    const session = startSession(stops);
    const stamps = [];
    for (let i = 0; i < 15; i++) {
      const {card} = session.current();
      assert.ok(session.answer((card.answer + Number(i % 5 === 0)) % 3));
      const copy = startSession(restored, JSON.parse(JSON.stringify(session.snapshot())));
      assert.deepEqual(copy.current().card.options, card.options);
      assert.equal(copy.current().card.answer, card.answer);
      assert.ok(session.advance());
    }
    assert.equal(session.summary().correct, 12);
    assert.ok(session.review());
    while (session.current()) {
      assert.ok(session.answer(session.current().card.answer));
      assert.ok(session.advance());
    }
    session.summary().visits.forEach(({correct}, i) => {
      assert.equal(correct, 4);
      stamps.push({region: id, kind: m.kinds[i], correct, total: 5});
    });
    assert.equal(progress(m, stamps, id).done, 3);
    completed++;
  }
}
console.log({verified, ties, completed});
