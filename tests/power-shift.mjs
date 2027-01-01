import { readFileSync } from 'node:fs';
import { STATIONS } from '../public/powersites/places.js';
import { hash } from '../public/nature/kit.js';
import { down, resting } from '../public/powersites/units.js';
import { HOURS, review, exercise, begin, advance, preview, restore, record } from '../public/powersites/shift/model.js';
import { auditOf, verifyAudit } from '../public/powersites/shift/audit.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const doc = read('public/data/energy/power-plants.json');
const sources = read('data/power/stations.json').stations;
const check = (ok, message) => { if (!ok) throw new Error(message); };
let shifts = 0, unavailable = 0, repairs = 0, exercises = 0;
for (const [id] of STATIONS) {
  const { station } = read('public/data/powersites/' + id + '.json');
  const seed = Math.floor(hash(station.units, [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7)) * 1e6);
  const site = { id, seed, station };
  const supported = ['Coal', 'Gas', 'Biomass'].includes(station.fuel);
  if (supported) exercises++;
  for (let month = 1; month <= 12; month++) {
    const day = Date.UTC(2026, month - 1, 10) / 864e5;
    for (const tempC of [-9, 12, 34]) {
      const q = { day, month, dow: (day + 4) % 7, tempC, wind: 3, rise: 6, set: 19, mode: 'clear' };
      const plan = exercise(site, doc, q);
      const units = Array.from({ length: station.units }, (_, i) => i + 1)
        .filter(n => !station.closed?.includes(n) && !down(seed, n - 1, day, resting(station.fuel, month)));
      if (!supported || !units.length) {
        check(plan === null, id + ' has no eligible crew');
        if (supported) unavailable++;
        continue;
      }
      check(plan.units.join() === units.join() && units.includes(plan.focus), id + ' roster');
      if (sources[id].mw) check(plan.mw.join() === sources[id].mw.join(), id + ' unit ratings');
      const limit = Math.round(units.reduce((a, n) => a + plan.mw[n - 1], 0));
      check(plan.forecast.every(n => n >= 0 && n <= limit), id + ' demand');
      const initial = begin(plan);
      check(!preview(initial, 'service', 'follow') && !preview(initial, 'check', 'reserve'), 'inspection first');
      check(!advance(initial, { period: 1, action: 'wait', mode: 'follow' }), 'stale tap');
      for (const mode of ['reserve', 'economy', 'follow']) {
        let state = initial;
        for (let period = 0; period < HOURS.length; period++) {
          const action = ['inspect', 'service', 'check'][period] || 'wait';
          const row = preview(state, action, mode);
          check(row.output >= 0 && row.output <= limit && row.running.every(n => units.includes(n)), id + ' bounds');
          check(row.reserve === null || !row.running.includes(row.reserve), 'reserve running');
          if (station.heat && tempC < 15) check(!row.reserve && row.running.length === units.length - Number(period === 1), 'district heating');
          if (period === 1) check(!row.running.includes(plan.focus), 'servicing unit running');
          const command = { action, mode, period };
          state = advance(state, command);
          check(!advance(state, command), 'double tap');
          check(JSON.stringify(restore(plan, record(state))) === JSON.stringify(state), 'replay');
          check(state.log[period].output === row.output, 'forecast changed');
        }
        check(!preview(state, 'wait', mode) && state.stage === 'done', 'shift complete');
        check(state.supplied + state.shortfall === 3 * plan.forecast.reduce((a, b) => a + b, 0), 'balance');
        check(!restore(plan, { ...record(state), day: day - 1 }), 'yesterday');
        check(!restore(plan, { ...record(state), commands: [['follow', 'check']] }), 'forged handoff');
        check(initial.log.length === 0 && initial.stage === 'inspect', 'immutable');
        const saved = record(state);
        check(typeof saved.signature === 'string' && saved.signature.length === 8, 'signed handoff');
        check(restore(plan, { ...saved, commands: [['follow', 'wait']] }) === null, 'tampered handoff');
        check(restore(plan, { ...saved, signature: '00000000' }) === null, 'bad signature');
        const audit = auditOf(state);
        check(audit && verifyAudit(plan, audit), 'ui audit');
        check(!verifyAudit(plan, { ...audit, day: day - 1 }), 'ui audit day');
        check(!verifyAudit(plan, { ...audit, commands: [['follow', 'wait']] }), 'ui audit tamper');
        const result = review(state);
        check(!review(initial) && HOURS.slice(1, -1).includes(result.best.hour), 'valid service window');
        if (mode === 'follow') check(result.best.shortfall <= state.shortfall, 'service comparison');
        shifts++;
      }
      const service = advance(advance(initial, { period: 0, action: 'inspect', mode: 'follow' }),
        { period: 1, action: 'service', mode: 'follow' });
      const held = preview(service, 'wait', 'follow');
      check(!held.running.includes(plan.focus) && held.next === 'check', 'cannot restart before sign-off');
      if (preview(service, 'check', 'follow').output > held.output) repairs++;
    }
  }
}
check(exercises === 22 && repairs > 0 && unavailable > 0, 'exercise coverage');
console.log({ exercises, shifts, unavailable, repairs });
