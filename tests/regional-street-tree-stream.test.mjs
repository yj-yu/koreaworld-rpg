import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { createSurvey } from '../public/props/regional-trees/around.js';
import { createTiles } from '../scripts/lib/regional-trees/tiles.mjs';

function file(x) {
  const tiles = createTiles();
  tiles.add({x,z:8000,code:5});
  return Uint8Array.from([...tiles.pack().values()][0]).buffer;
}

test('a trip while loading the shared survey index only requests the final tile',async()=>{
  const index = Promise.withResolvers();
  const requests = [];
  let changes = 0;
  const survey = createSurvey({
    changed:()=>changes++,
    read:async path=>{
      requests.push(path);
      return path==='index.json' ? index.promise : file(56000);
    }
  });
  survey.follow(8000,8000);
  survey.follow(56000,8000);
  index.resolve({tiles:['0_0','3_0']});
  await flush();
  assert.deepEqual(requests,['index.json','3_0.bin']);
  assert.equal(changes,1);
  assert.equal(survey.at(56000,8000),5);
  survey.dispose();
});

test('a late same-tile response cannot replace the new visit or start a retry delay',async()=>{
  const queue = [];
  let changes = 0;
  const survey = createSurvey({
    changed:()=>changes++,
    read:async (path,signal)=>{
      if (path==='index.json') return {tiles:['0_0','3_0']};
      const request = Promise.withResolvers();
      queue.push({...request,path,signal});
      return request.promise;
    }
  });
  for (const x of [8000,56000,8000]) {
    survey.follow(x,8000);
    await flush();
  }
  assert.deepEqual(queue.map(r=>r.signal.aborted),[true,true,false]);
  queue[2].resolve(file(8000));
  await flush();
  queue[1].reject(Error('aborted'));
  queue[0].resolve(file(8100));
  await flush();
  assert.equal(changes,1);
  assert.equal(survey.at(8000,8000),5);
  assert.equal(survey.at(8100,8000),-1);
  survey.follow(56000,8000);
  await flush();
  assert.equal(queue.length,4);
  survey.dispose();
  assert.ok(queue[3].signal.aborted);
  queue[3].resolve(file(56000));
  await flush();
  assert.equal(changes,1);
  assert.deepEqual(survey.held(),[]);
});

test('resuming at the same coordinates starts the survey and disposal cancels the index',async()=>{
  const pending = Promise.withResolvers();
  let signal;
  const survey = createSurvey({read:(name,s)=>{
    assert.equal(name,'index.json');
    signal=s;
    return pending.promise;
  }});
  survey.follow(8000,8000,0,false);
  assert.equal(signal,undefined);
  survey.follow(8000,8000,0,true);
  assert.equal(signal.aborted,false);
  survey.dispose();
  assert.equal(signal.aborted,true);
  pending.resolve({tiles:['0_0']});
  await flush();
  assert.deepEqual(survey.held(),[]);
});
