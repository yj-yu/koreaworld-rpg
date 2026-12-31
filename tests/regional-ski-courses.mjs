import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout, RESORT, runAt, classes } from '../public/visit/east/ski/plan.js';
import { createCrowd } from '../public/visit/east/ski/crowd.js';

const resorts = {};
for (const id of Object.keys(RESORT)) {
  const data = JSON.parse(readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url)));
  const site = resorts[id] = layout(data);
  assert.equal(site.runs.length, data.runs.length);
  site.runs.forEach((r, i) => {
    assert.equal(r.length, data.runs[i].length);
    assert.equal(r.pts, data.runs[i].pts);
    if (r.rating) assert.ok(r.trail && r.metres > 0);
  });
  let state = 27;
  const crowd = createCrowd({ ...site, rnd: () => (state = state * 16807 % 2147483647) / 2147483647 });
  crowd.want(.5);
  crowd.fill(100, 100);
  for (let i = 1; i <= 120; i++) {
    crowd.step(100 + i, 100 + i, true, null);
    for (const a of crowd.people) if (a.st === 'down') assert.ok(a.k.skill >= a.way.skill, id);
  }
}

const trail = (id, name) => resorts[id].runs.find(r => r.name === name);
const rainbow = trail('yongpyong', '레인보우 파라다이스');
assert.equal(rainbow.metres, 5600);
assert.equal(rainbow.rating, '중급');
assert.equal(trail('yongpyong', '레드').rating, '최상급');
assert.equal(trail('muju', '실크로드 상단').metres + trail('muju', '실크로드 하단').metres, 6100);
assert.equal(trail('muju', '서역기행 상단').trail, trail('muju', '서역기행 하단').trail);
assert.equal(trail('alpensia', 'Eco').trail, 'Echo');
assert.equal(trail('wellihilli', '챌린지 C3').rating, '최상급');
assert.equal(trail('oakvalley', 'I').rating, '초급');
assert.equal(trail('vivaldi', 'Ballards').trail, 'Ballad');
assert.equal(trail('vivaldi', 'Techno').rating, undefined);
const rock = trail('vivaldi', 'Rock');
assert.ok(rock.closed && rock.bare);
assert.equal(runAt([rock], rock.pts[0], rock.pts[1]), null);
assert.deepEqual(classes([trail('alpensia', 'Foxtrot')]), []);
assert.equal(trail('high1', '제우스1').metres, 2328);
assert.equal(trail('high1', '아테나1').rating, undefined);
assert.equal(trail('phoenix', '챔피언(중급)').rating, '상급');
assert.equal(trail('phoenix', '챔피언(중급)').trail, '챔피언');
assert.equal(trail('elysian', 'Jeguar').rating, '최상급');
assert.equal(trail('elysian', 'Rabbit').metres, trail('elysian', 'Rabbit').length);
assert.equal(trail('edenvalley', '고급(비너스)').rating, '상급');
console.log('Regional ski course specifications and crowd routing OK');
