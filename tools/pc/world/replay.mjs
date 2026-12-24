// Portable checks on disposable state. Run under Node, never in the player.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshot } from '../bridge.mjs';
import { regions, nation, residents, lifeAt } from './nation.mjs';
import { shift } from './shift.mjs';
import { accrue, paidIv, noteAdvance, workPay, minWageAt } from '../../../public/npc/life-pay.js';
import { earns, SENIOR_JOB, SENIOR_JOB_H, SENIOR_JOB_PAY } from '../../../public/lib/kr-occupation.js';
import { FARM_J, dayPlan, restPlan, sunRests } from '../../../public/npc/work-day.js';
import { SELF } from '../../../public/god/body.js';

const root = new URL('../../../public/', import.meta.url);
const menu = JSON.parse(readFileSync(new URL('data/city-interact.json', root)));
const sample = JSON.parse(readFileSync(new URL('../beon.json', import.meta.url)));
const now = sample.utcMs;
const provinces = [...new Set(regions.map(r => r.sido))];
function memory() {
  const rows = new Map();
  return { get length() { return rows.size; }, getItem: k => rows.get(k) ?? null,
    setItem: (k, v) => rows.set(k, String(v)), removeItem: k => rows.delete(k) };
}

// Exercise the running web calendar at a controlled instant in a different
// host timezone. No roster, schedule or time key crosses from Node to the page.
async function calendar(page, url) {
  const start = Date.parse('2027-01-04T00:00:00+09:00');
  const dates = [start - 1, ...Array.from({ length: 7 }, (_, i) => start + i * 86400000),
    Date.parse('2026-11-19T09:00:00+09:00')];
  let off=0,hikes=0,checked=0,asleep=0,awake=0,dinners=0;
  for (const t of dates) {
    await page.clock.setFixedTime(t);
    const expected = await page.evaluate(async root => {
      const load = f => import(new URL(f, root).href);
      const [{ directory }, { planForDay, dayKey, attachRoutine }, { placeStationGuide }, { isRestDay, suneungNow },
        { planAt }, { sleepPeriod,dailyNeeds }] = await Promise.all(['npc/national-citizens.js','npc/work-day.js',
        'npc/outing.js','lib/kr-holidays.js','npc/core.js','npc/daily-life.js'].map(load));
      const data = await directory(), routines = await (await fetch(new URL('data/npc/routines.json',root))).json();
      const rest = isRestDay(), exam = !rest && suneungNow(), key = dayKey();
      const rows = data.regions.filter(r => r.key === 'seoul' || r === data.regions.find(a => a.sido === '부산'));
      return rows.map(row => [row.key, data.list(row,rest).map(raw => {
        const n = structuredClone(raw);
        if (!row.stops) { placeStationGuide(n); attachRoutine(n,routines); }
        n.plan=planForDay(n,rest,key,exam);
        const meals=n.plan.filter(row=>row[6]==='work_dinner').map(([a,b])=>(a+b)/2);
        return [n.uuid,n.plan,[.15,7,13.25,23.95,...meals].map(h=>{
          const row=planAt(n,h);
          return [h,!!row && sleepPeriod(n,row,h),dailyNeeds(n,h)];
        })];
      })]);
    }, url);
    assert.equal(expected.length,2);
    for (const [area,plans] of expected) {
      const cohort = residents(area,t);
      assert.deepEqual(cohort.map(n=>[n.uuid,n.plan]),plans.map(([id,p])=>[id,p]),area+' calendar '+new Date(t).toISOString());
      for (const [index,n] of cohort.entries()) {
        for (const [hour,sleeping,needs] of plans[index][2]) {
          const view=lifeAt(n,hour,t);
          assert.equal(view.sleeping,sleeping);
          assert.deepEqual(view.needs,needs);
          if (sleeping) asleep++;
          else awake++;
        }
        checked++;
        for (const row of n.plan) if (row[6]==='work_dinner') {
          const view=lifeAt(n,(row[0]+row[1])/2,t);
          assert.equal(view.activity,row[2]);
          assert.equal(view.firstHourEstimate,null);
          assert.deepEqual(view.planTarget,[n.anchors.work.lat,n.anchors.work.lon]);
          dinners++;
        }
        if (n.planW.some(r => r[2]==='work_focus') && n.planR?.some(r => r[2]==='work_focus')
            && !n.plan.some(r => r[2]==='work_focus')) {
          off++;
          for (const [a,b,activity] of n.planW) if (activity==='work_focus')
            assert.equal(lifeAt(n,(a+b)/2,t).firstHourEstimate,null);
        }
        for (const [a,b,activity,where] of n.plan) if (activity==='hike') {
          hikes++;
          const dest = lifeAt(n,(a+b)/2,t).planTarget;
          assert.ok(dest && dest.every(Number.isFinite) && n.anchors[where]);
        }
      }
    }
  }
  assert.ok(off && hikes && asleep && awake && dinners);
  console.log('[PASS] Calendar, sleep and needs in two timezones, including KST midnight and exam day',
    {checked,off,hikes,asleep,awake,dinners});
}

export async function compareShifts(browser, url) {
  const existing = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const page = browser && await browser.newPage({ timezoneId: 'America/Los_Angeles' });
  try {
    if (page) {
      await page.route('**/*', route => {
        const path = route.request().url();
        if (!path.startsWith(url)) return route.abort();
        if (path === url + 'test') return route.fulfill({ contentType: 'text/html', body: '<title>KO-OP</title>' });
        return route.continue();
      });
      await page.goto(url + 'test');
      await calendar(page,url);
      await page.clock.setFixedTime(now);
    }
    let tested = 0;
    for (const province of provinces) {
      const area = regions.find(r => r.sido === province);
      const resident = residents(area.key, now).find(n => {
        const work = n.plan.find(b => b[2] === 'work_focus');
        return earns(n) && work && work[1]-work[0] >= 1 && n.plan.some(b => b[2] === 'lunch_local' && b[0] >= work[1]);
      });
      assert.ok(resident, province);
      Object.defineProperty(globalThis, 'localStorage', { value: memory(), configurable: true });
      const input = { resident, menu, now, openingWon: 30000 };
      const pc = await shift({ ...input, root: root.href });
      assert.ok(Math.abs(pc.hours - 1) < 1e-12);
      assert.equal(pc.duplicateHours, 0);
      assert.ok(pc.rate>=minWageAt(now));
      assert.equal(pc.wage, pc.rate);
      assert.equal(pc.closingWon, pc.openingWon + pc.wage - pc.item[1]);
      assert.equal(pc.receipts.length, 1);
      assert.equal(pc.receipts[0][2], pc.item[1]);
      assert.equal(pc.completed, true);
      if (page) {
        await page.evaluate(() => localStorage.clear());
        const game = await page.evaluate(shift, { ...input, root: url });
        assert.deepEqual(game, pc, province);
      }
      tested++;
    }
    console.log('[PASS]', tested, 'shifts, lunch orders and reloads in', page ? 'Chromium and Node' : 'Node');
  } finally {
    if (existing) Object.defineProperty(globalThis, 'localStorage', existing);
    else delete globalThis.localStorage;
    await page?.close();
  }
}

export function replayAll() {
  const east = regions.find(r => r.sido === '경북');
  // A busy farm Saturday takes priority over the weekend roster. In winter
  // the same weekend workers can work Saturday but have Sunday and Chuseok off.
  let farmers;
  for (const [day,busy,sundayRule] of [
    ['2026-05-09',true,false], ['2026-12-19',false,false],
    ['2026-12-20',false,true], ['2026-09-25',false,true]
  ]) {
    const t = Date.parse(day+'T03:00:00Z');
    const sample = residents(east.key,t).filter(n=>FARM_J.test(n.occupation) && n.planR && n.planW);
    assert.ok(sample.length);
    const ids=sample.map(n=>n.uuid);
    farmers??=ids;
    assert.deepEqual(ids,farmers);
    let off = 0, working = 0;
    for (const n of sample) {
      const weekend = dayPlan(n.planR,n,day);
      const rests = sundayRule && sunRests(n);
      const expected = busy ? n.planW : rests ? restPlan(n,day,t) : weekend;
      if (expected === n.planR || busy) assert.equal(n.plan,expected,day+' farm schedule');
      else assert.deepEqual(n.plan,expected,day+' winter or holiday schedule');
      if (rests) {
        off++;
        assert.ok(!n.plan.some(r=>r[2]==='work_focus' || r[2]==='commute_transit' || r[3]==='work'),day);
        assert.deepEqual(n.plan.filter(r=>r[2]==='hike'),weekend.filter(r=>r[2]==='hike'),day);
      } else if (n.plan.some(r=>r[2]==='work_focus')) working++;
    }
    assert.ok(working > 0 && (!sundayRule || off > 0),day+' farm roster');
  }
  console.log('[PASS] Farm calendar, spring, winter weekend and Chuseok',farmers.length);
  const seen = new Set();
  const midnight = Date.parse('2027-01-01T00:00:00+09:00');
  // Both earn 1,672,000 won over 209 hours. Only the employee has a wage floor and a holiday premium.
  const job = { uuid: 'pay-check', sim: { wageMan: 167.2 }, anchors: { work: { lat: 37.5, lon: 126.9 } },
    plan: [[9,18,'work_focus','work']] };
  for (const [occupation, before, after] of [
    ['도소매 가게 사장', [8000,8000], [8000,8000]],
    ['도소매 직장인', [10320,10320], [10700,16050]]
  ]) {
    for (const [at, expected] of [[midnight-1,before], [midnight,after]]) {
      const pay = lifeAt({ ...job, occupation }, 10, at);
      assert.deepEqual([pay.hourlyWon, pay.firstHourEstimate], expected, occupation);
    }
  }
  let worked = 0, changed = 0, unpaid = 0, allowances = 0, owners = 0;
  for (const region of regions) for (const n of residents(region.key, now)) {
    assert.ok(!seen.has(n.uuid), 'citizen shared across areas');
    seen.add(n.uuid);
    const past = lifeAt(n, 10, midnight-1), next = lifeAt(n, 10, midnight);
    if (!earns(n)) {
      // School destinations and job seekers do not create paid hours.
      assert.equal(past.hourlyWon,0);
      assert.equal(next.hourlyWon,0);
      assert.equal(next.firstHourEstimate??0,0);
      unpaid++;
      continue;
    }
    // The monthly public service allowance has neither a wage floor nor a holiday premium.
    const allowance = n.occupation === SENIOR_JOB, selfEmployed = SELF.test(n.occupation || '');
    if (allowance) {
      const rate = Math.round(SENIOR_JOB_PAY * 1e4 / SENIOR_JOB_H / 10) * 10;
      assert.equal(past.hourlyWon,rate);
      assert.equal(next.hourlyWon,rate);
      allowances++;
    } else if (selfEmployed) {
      // A shop owner has no wage floor. The new year's minimum leaves the takings as they were.
      assert.equal(next.hourlyWon, past.hourlyWon, 'self-employed income for ' + n.uuid);
      owners++;
    } else {
      assert.ok(past.hourlyWon >= minWageAt(midnight-1));
      assert.equal(next.hourlyWon, Math.max(past.hourlyWon, minWageAt(midnight)));
    }
    const factor = allowance || selfEmployed ? 1 : 1.5;
    if (next.firstHourEstimate != null)
      assert.equal(next.firstHourEstimate, Math.round(next.hourlyWon * factor / 10)*10);
    if (next.hourlyWon !== past.hourlyWon) changed++;
    const work = n.plan?.find(t => t[2] === 'work_focus' && t[1] - t[0] >= 1);
    if (!work) continue;
    const [a,b] = work, ls = memory();
    const first = accrue({ hrs: 0, h: a }, a + 1, b-a);
    noteAdvance(workPay(n,first.hrs,first.iv,undefined,0,now).won, ls, 'work', first.iv);
    const old = first.iv.map(span => span.map(t => +t.toFixed(3)));
    for (const pd of [paidIv('work', ls), old]) {
      const next = accrue({ hrs: 0, h: a, pd }, a + 1, b-a);
      assert.equal(next.hrs, 0, 'duplicate work for ' + n.uuid);
    }
    worked++;
  }
  const full = nation(sample);
  assert.equal(full.count, seen.size);
  assert.ok(worked > 0 && unpaid > 0 && allowances > 0 && owners > 0);
  assert.ok(changed > 0 && changed < seen.size, 'hourly estimates follow the replay date');
  assert.equal(provinces.length, 17);
  assert.deepEqual(new Set(full.economy.map(r => r.sido)), new Set(provinces));
  assert.deepEqual(full.national, snapshot(sample).economy);
  const policy = { ...sample, timeline: [{ week: 1, patch: { minWage: 12000 } }] };
  const local = nation({ ...policy, province: '제주' });
  assert.deepEqual(local.national, snapshot(policy).economy);
  assert.ok(local.count > 0 && local.count < full.count);
  assert.equal(local.economy.length, 1);
  assert.throws(() => nation({ ...sample, province: 'invalid' }));
  assert.throws(() => nation({ ...sample, timeline: [{ week: 2, patch: {} }, { week: 1, patch: {} }] }));
  assert.throws(() => nation({ ...sample, utcMs: -1 }));
  const weekEnd = nation({ ...sample, province: '부산', utcMs: Date.parse('2026-12-19T15:00Z') });
  assert.equal(weekEnd.kst.date, '2026-12-20');
  assert.equal(weekEnd.kst.rest, true);
  assert.equal(weekEnd.kst.hour, 0);
  console.log('[PASS]', regions.length, 'areas,', seen.size, 'synthetic roles,', worked, 'wage replays per ledger format');
  console.log('[PASS]', allowances, 'monthly allowances at the same rate across midnight KST');
  console.log('[PASS]', changed, 'hourly estimates changed at midnight KST');
  console.log('[PASS]', unpaid, 'residents without a wage stay at zero on both dates');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  replayAll();
  await compareShifts();
}
