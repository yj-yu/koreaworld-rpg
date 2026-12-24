// 18차 비평: 출퇴근 칸 목표 역이 서울 반대편이었다 (북가좌동 집, 잠실 일터인데 퇴근길에도 디지털미디어시티역, 62명 중 12명은 집에서도 멀고 일터 쪽도 아닌 역).
// public/npc/life-text.js commuteAnchor가 서울 시민 모두의 출퇴근 칸마다 출발지(출근: 집, 퇴근: 일터) 가까이, 가는 쪽 역을 고르는지 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const { commuteAnchor, censusWorkplace } = await import('../public/npc/life-text.js');
const ST = J('public/data/subway-stations.json').stations.map(s => ({ lat: s.lat, lon: s.lon, label: s.name }));
const C = J('public/data/npc/seoul-citizens.json').citizens, P = J('public/data/npc/routines.json').plans;
const m = (a, b) => Math.hypot((a.lat - b.lat) * 111e3, (a.lon - b.lon) * 88.4e3);
const nearest = p => Math.min(...ST.map(s => m(s, p)));
let n = 0, ok = 0, evening = 0, before = 0;
const bad = [];
for (const c0 of C) {
  const c = { ...c0, plan: P[c0.uuid] || [] };
  for (const b of c.plan.filter(r => r[2] === 'commute_transit' && r[3] !== 'home' && r[3] !== 'work')) {
    const toWork = !c.plan.some(r => r[2] === 'work_focus' && r[1] <= b[0]), from = toWork ? c.anchors.home : c.anchors.work, to = toWork ? c.anchors.work : c.anchors.home;
    const a = commuteAnchor(c, b, ST), raw = c.anchors[b[3]];
    const good = x => m(x, from) <= Math.max(2500, nearest(from) + 50) && (m(from, to) < 1000 || m(x, to) <= m(from, to) + 300) || m(x, from) <= nearest(from) + 50;
    n++; if (good(raw)) before++;
    if (good(a)) ok++; else bad.push(`${c.displayName} ${toWork ? 'to work' : 'home'} ${a.label} ${Math.round(m(a, from))} m`);
    if (!toWork) evening++;
  }
}
assert.ok(n >= 100 && evening >= 40, `commute slots ${n}, evening ${evening}`);
assert.deepEqual(bad, [], 'commute station far from the start or the wrong way:\n' + bad.slice(0, 10).join('\n'));
// 가회동 집 -> 혜화동 일터: 자료 역 광화문역은 반대쪽이라 안국으로. 저녁 퇴근은 일터 쪽 역
const go = C.find(c => c.displayName === '고선미'), gp = { ...go, plan: P[go.uuid] };
assert.equal(commuteAnchor(gp, gp.plan.find(r => r[2] === 'commute_transit'), ST).label, '안국');
assert.notEqual(commuteAnchor(gp, gp.plan.filter(r => r[2] === 'commute_transit')[1], ST).label, '광화문역');
// 역 목록이 아직 없으면 자료 역 그대로, 출퇴근이 아닌 칸은 그 칸의 곳
assert.equal(commuteAnchor(gp, gp.plan.find(r => r[2] === 'commute_transit')), go.anchors.shelter);
assert.equal(commuteAnchor(gp, gp.plan.find(r => r[2] === 'work_focus'), ST), go.anchors.work);

// A job title is a person attribute. Use the workplace coordinates,
// including when a commute ends directly at work without a transfer.
{
  const work = {lat:37.525, lon:126.925, label:'교육 및 훈련 사무원'};
  const person = {occupation:work.label, anchors:{work}, sim:{pop:'census', workplace_id:517, school_id:null}};
  const find = (lat,lon) => {
    assert.equal(lat,work.lat);
    assert.equal(lon,work.lon);
    return {name:'영등포구'};
  };
  const place = censusWorkplace(person,find);
  assert.deepEqual(place,{...work, label:'영등포구 근무지',est:true});
  assert.equal(censusWorkplace(person,()=>null).label,'일터');
  assert.equal(work.label,'교육 및 훈련 사무원');
  assert.equal(censusWorkplace({...person,occupation:'별도 직종'},find),null);
  assert.equal(censusWorkplace({...person,sim:{...person.sim,school_id:27}},find),null);
  assert.equal(censusWorkplace({...person,sim:{pop:'census'}},find),null);
  assert.equal(censusWorkplace({...person,sim:{...person.sim,pop:'regional'}},find),null);
}
console.log(`[PASS] commute station: ${ok}/${n} commute slots (${evening} evening) start at a station near home or work on the way (raw data ${before}/${n})`);
