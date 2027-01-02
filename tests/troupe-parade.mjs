import assert from 'node:assert/strict';
import {
  paradeMap, lineOfMarch, assemble, replayParade, shortMarch, signal, callerAdvice, calls,
} from '../public/journey/troupe/procession.js';
import { parades } from '../public/journey/troupe/parade-calls.js';
import { paradeDesk, paradeLog, marchSlip, checkMarch, retime } from '../public/journey/troupe/parade-log.js';
import { clothOrders } from '../public/journey/troupe/cloth-orders.js';
import { templateSolution } from '../public/journey/troupe/patchwork.js';
import { stitchCode } from '../public/journey/troupe/cloth-book.js';
import { weaveOrders } from '../public/journey/troupe/weave-orders.js';
import { traceWeave, shuttleStart } from '../public/journey/troupe/loom.js';
import { sampler } from '../public/journey/troupe/loom-register.js';
import { advance, departure, ticket, resumeTour } from '../public/journey/troupe/circuit.js';
import { showTextile } from '../public/journey/troupe/textile-tour.js';

const crossing = parades[0];
const paths = [[0,0,'EE'], [2,0,'WW']];
assert.equal(lineOfMarch(3, 3, [0,0,'W']), null);
assert.equal(lineOfMarch(3, 3, [1,2,'S']), null);
assert.equal(lineOfMarch(3, 3, [0,0,'EWX']), null);
assert.equal(paradeMap(3, 3, [[0,0,'EE'],[0,0,'SS']]), null);
assert.equal(paradeMap(3, 3, [[0,0,'E'],[2,0,'W']]), null);
for (const rules of [
  { capacity: 0 }, { capacity: 3 }, { pairs: [[0,1,0,1]] }, { gates: [[1,3,'01']] },
  { pauses: [[1,2]] }, { pauses: [[1,0]] }, { gates: [[0,1,'00']] }, { pairs: [[0,1,2,1]] },
]) assert.equal(paradeMap(3, 3, paths, rules), null);

const narrow = paradeMap(3, 3, paths);
const blocked = shortMarch(narrow, assemble(narrow));
assert.ok(!blocked.best && !blocked.limited);
assert.equal(signal(narrow, assemble(narrow), 3).error, 'meet');
const swap = paradeMap(2, 2, [[0,0,'E'],[1,0,'W']]);
assert.equal(signal(swap, assemble(swap), 3).error, 'pass');
const chase = paradeMap(3, 2, [[0,0,'E'],[1,0,'E']]);
assert.ok(signal(chase, assemble(chase), 3).complete);
assert.equal(signal(chase, assemble(chase), 4).error, 'unknown');
assert.equal(signal(chase, assemble(chase), -1).error, 'unknown');
assert.equal(signal(chase, replayParade(chase, '2'), 2)?.error, 'finish');
assert.equal(replayParade(chase, '30'), null);
assert.equal(replayParade(chase, 'Z'), null);
assert.equal(replayParade(chase, '0'.repeat(49)), null);
assert.equal(replayParade(chase, '3', 0), null);
assert.equal(shortMarch(chase, assemble(chase), 48, 1).limited, true);

const pause = parades[2].map;
assert.equal(signal(pause, replayParade(pause, '33'), 1).error, 'rest');
const gate = parades[3].map;
assert.equal(signal(gate, replayParade(gate, '1'), 1).error, 'gate');
const join = parades[4].map;
assert.equal(signal(join, replayParade(join, '1'), 1).error, 'pair');
const single = parades[5].map;
assert.equal(signal(single, assemble(single), 3).error, 'capacity');
assert.equal(retime(crossing, '32331', 1, 1, '3').failedAt, 2);
assert.equal(retime(crossing, '32331', 0, 0, '0').state.beat, 6);
assert.equal(retime(crossing, '32331', 6, 0, '').error, 'unknown');
assert.equal(retime(crossing, '32331', 1, 1, '000000').error, 'late');
const shelved = paradeDesk(0, paradeLog(null));
shelved.load('32331');
shelved.seek(1);
assert.equal(shelved.set(3, 'replace').error, 'meet');
assert.equal(shelved.full.code, '32331');
assert.equal(shelved.set(0, 'insert').state.code, '302331');
shelved.seek(1);
assert.equal(shelved.remove().state.code, '32331');
shelved.undo();
assert.equal(shelved.full.code, '302331');
shelved.redo();
assert.equal(shelved.full.code, '32331');
shelved.seek(0);
shelved.set(2);
assert.equal(shelved.full.code, '2');
assert.equal(shelved.canRedo, false);

let raw = null;
const storage = { getItem: () => raw, setItem(k, value) {
  assert.equal(k, 'koop.shadow.parades.v1');
  raw = value;
} };
const log = paradeLog(storage);
let beats = 0, checked = 0;
for (const [index, scene] of parades.entries()) {
  const { map, town, limit, par } = scene;
  assert.equal(weaveOrders[index].town, town);
  const start = assemble(map);
  const best = shortMarch(map, start, limit);
  assert.equal(best.best.beat, par);
  assert.equal(shortMarch(map, start, par - 1).best, null);
  const desk = paradeDesk(index, log);
  while (!desk.current.complete) {
    const before = desk.current;
    const hint = callerAdvice(map, before, limit);
    assert.equal(hint.type, 'send');
    assert.equal(hint.finish, par);
    for (const child of calls(map, before)) {
      assert.deepEqual(replayParade(map, child.code), child);
      assert.equal(new Set(child.at).size, map.count);
      checked++;
    }
    assert.ok(!desk.set(hint.mask).error);
    beats++;
  }
  assert.equal(desk.full.beat, par);
  assert.equal(desk.slip, log.best(index));
  assert.equal(checkMarch(desk.slip).stars, 3);
  assert.equal(log.accept(desk.slip), false);
  const cut = clothOrders[index].pattern;
  const curtain = stitchCode(index, templateSolution(cut).rows);
  const spec = weaveOrders[index].spec;
  const strip = sampler(index, traceWeave(spec, shuttleStart(spec)).result.suffix);
  const tour = departure(town, 6);
  const event = advance(tour, showTextile('parade', strip, curtain, desk.slip));
  assert.equal(event.log[0].textile.stars, 3);
  assert.deepEqual(resumeTour(ticket(event)), event);
  assert.equal(advance(tour, showTextile('market', strip, curtain, desk.slip)), null);
  assert.equal(advance(tour, showTextile('parade', strip, curtain, marchSlip(index, ''))), null);
  assert.equal(advance(tour, showTextile('parade', strip, curtain, desk.slip + '0')), null);
}
assert.equal(log.count, 16);
assert.equal(paradeLog(storage).count, 16);
for (const text of ['STM1.0.333', 'STM1.1.8', null, false, 'STM1.0.0a', 'x'.repeat(56)]) {
  assert.equal(checkMarch(text), null);
  assert.equal(log.accept(text), false);
}
for (const s of ['{','null','["STM1.0.1"]','[3]', '{}']) {
  raw = s;
  const safe = paradeLog(storage);
  assert.ok(safe.local);
  safe.accept(log.best(0));
  assert.equal(raw, s);
}
console.log('Processions', parades.length, 'cities,', beats, 'optimal beats,', checked, 'transitions and touring replay passed');
