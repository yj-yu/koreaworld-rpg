import assert from 'node:assert/strict';
import { grid, routeRuns } from '../scripts/bus/cities/gangwon-wiki.mjs';

const ids = ['30', '30-1', '30-2', '31', '31-1'];
const [[cell]] = grid('{|\n|13회<ref>30번 8회+30-1번 2회+30-2번, 31번, 31-1번 각 1회</ref>\n|-\n|}');
assert.equal(cell.v, '13회');
assert.deepEqual([...routeRuns(ids, 13, cell.note).values()], [8, 2, 1, 1, 1]);
const pair = ['50-4', '50-5'];
assert.equal(routeRuns(pair, 4, '50-5번 3회 + 50-4번 1회').get('50-4'), 1);
for (const note of [
  '50-4번 4회', '50-4번 1회+50-4번 3회', '50-4번 1회+50-6번 3회',
  '50-4번 1회+50-5번 4회', '50-4번, 50-5번 2회', '50-4번 0회+50-5번 4회',
  '주말 50-4번 1회+50-5번 3회', '삼척발 50-4번 1회+50-5번 3회',
]) assert.equal(routeRuns(pair, 4, note), undefined, note);
