import assert from 'node:assert/strict';
import { candidateEnding, collectEnding, effectiveClue, fieldFor, fieldProgress, recordObservation, readFieldbook } from '../public/journey/trails/expedition/fieldbook.js';

let book = {};
assert.equal(fieldProgress({id:'olle', legs:[{}, {}, {}]}, book, 3).complete, false);
for (let i = 0; i < 3; i++) book.expedition = recordObservation(book, 'olle', i, fieldFor('olle', i)[i].id);
assert.deepEqual(Object.keys(readFieldbook(book).choices), ['olle:0','olle:1','olle:2']);
assert.equal(fieldProgress({id:'olle', legs:[{}, {}, {}]}, book, 2).candidate, null);
const first = candidateEnding('olle', book, 3);
assert.ok(first && first.id);
assert.match(effectiveClue({id:'olle', legs:[{clue:'기본'}, {clue:'다음'}]}, 1, book), /다음 구간에서는/);
let collected = collectEnding(book, 'olle', 3);
assert.equal(collected.added, true);
book.expedition = collected.state;
assert.equal(collectEnding(book, 'olle', 3).added, false);
book.expedition = recordObservation(book, 'olle', 0, 'water');
assert.notEqual(candidateEnding('olle', book, 3).id, first.id);
console.log('Three Roads field choices, branching clue, conclusion and duplicate reward guard verified');
