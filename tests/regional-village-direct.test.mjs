import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { render } from '../public/app-ext/regional/district/village-view.js';
import { regionalGuide } from '../public/app-ext/regional/guide.js';

function session(t) {
  const controller = new AbortController();
  const requests = [];
  const previousFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = previousFetch; });
  globalThis.fetch = async (url, {signal}) => {
    assert.equal(signal, controller.signal);
    requests.push(url.pathname.split('/').at(-1));
    if (url.pathname.endsWith('/regional-index.json')) {
      return Response.json({version: 1, areas: [], districts: [['경남', 1, 'regional']]});
    }
    assert.match(url.pathname, /\/data\/village-rides\/\d+-\d+\.json$/);
    return new Response(await readFile(url));
  };
  let page;
  async function open(action) {
    page = await regionalGuide(action, {
      signal: controller.signal, previous: page, pos: {x: 0, z: 0}
    });
    return page;
  }
  function choose(text) {
    const buttons = [...page.head.matchAll(/<button\b[^>]*data-region="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)];
    const matches = buttons.filter(([, , label]) => label.includes(text));
    assert.equal(matches.length, 1, 'Expected one button for ' + text + ' in ' + page.head);
    return open(matches[0][1]);
  }
  return {requests, open, choose, controller};
}

test('district menu loads one village timetable and uses the actual return platform', async t => {
  const {requests, open, choose} = session(t);
  const menu = await open('district:open');
  assert.match(menu.head, /district:rural:open/);
  await choose('마을 간 직행버스');
  await choose('경남');
  await choose('창녕군');
  assert.deepEqual(requests, ['regional-index.json']);
  await choose('창녕읍');
  await choose('하리');
  const outbound = await choose('상월마을');
  assert.match(outbound.head, /8-21/);
  assert.match(outbound.head, /청학/);
  const pins = page => page.rows.map(([name, , , x, z]) => [name, x, z]);
  assert.deepEqual(pins(outbound), [['하리',133978,222971], ['상월마을',136877,221743]]);
  const inbound = await open('district:village:reverse');
  assert.match(inbound.head, /월미/);
  assert.deepEqual(pins(inbound), [['상월마을',136876,221747], ['하리',133978,222971]]);
  assert.deepEqual(pins(await open('district:village:reverse')), pins(outbound));
  for (let i = 0; i < 3; i++) await open('district:village:up');
  assert.deepEqual(requests, ['regional-index.json', '189-0.json']);
});

test('stale selections and a cancelled search do not request a timetable', async t => {
  const {requests, open, controller} = session(t);
  await open('district:village:open');
  await assert.rejects(open('district:village:target0'));
  controller.abort();
  await assert.rejects(open('district:village:open'), {name: 'AbortError'});
  assert.deepEqual(requests, []);
});

test('translated village and destination buttons retain a single full-width text flow', () => {
  const labels = {하리:'Ha-ri', 고암면:'Goam-myeon', 상월마을:'Sangwolmaeul'};
  const name = text => '<span translate="no">'+(labels[text] ?? text)+' ('+text+')</span>';
  const pack = {
    towns:[['창녕읍',0,1]], names:[['하리',0,2]], targets:[['상월마을',0,0,3,'고암면']],
    lines:[['8-21',7,0]], legs:[[0,1,0],[0,0,0]]
  };
  const state = {province:'경남', region:['경남 창녕군',pack.towns], town:'창녕읍',
    pack, index:null, day:1, kind:null, pairs:false, at:0};
  function check(action, label) {
    const {head} = render(state,name);
    const start = '<button data-region="district:village:'+action+'"';
    const button = head.split(start)[1]?.split('</button>')[0];
    assert.ok(button);
    assert.match(button, /grid-column:1\/-1/);
    assert.match(button, /display:block/);
    assert.match(button, /overflow-wrap:anywhere/);
    assert.equal(button.slice(button.indexOf('>')+1),label);
  }
  const local = name('하리'), remote = name('고암면')+' '+name('상월마을');
  check('name0',local+'<small>양방향</small>');
  state.index = 0;
  check('target0',local+' ↔ '+remote+'<small>양방향</small>');
  pack.names[0][2] = 1;
  check('target0',local+' → '+remote+'<small>한 방향만 확인됨</small>');
  pack.legs.shift();
  check('target0',remote+' → '+local+'<small>한 방향만 확인됨</small>');
});
