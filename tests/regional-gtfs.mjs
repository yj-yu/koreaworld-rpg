// Integration test for the offline compiler and the same planner used in game.
// Run with node tests/regional-gtfs.mjs. Set PYTHON to choose a Python executable.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPlanner } from '../public/app-ext/regional-transit/planner.js';

const root = mkdtempSync(join(tmpdir(), 'regional-gtfs-'));
const output = join(root, 'output');
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const table = (name, rows) =>
  writeFileSync(join(root, name + '.txt'), '\uFEFF' + rows.join('\r\n') + '\r\n');
const read = name => JSON.parse(readFileSync(join(output, name + '.json'), 'utf8'));
function run(input, id, date, flags = [], error) {
  const child = spawnSync(python, ['-B', 'scripts/regional-gtfs/build.py', input, '--output', output,
    '--id', id, '--date', date, '--name', 'County', '--kind', 'rural', '--source', 'Fixture', ...flags],
  { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } });
  if (child.error) throw child.error;
  if (error) {
    assert.notEqual(child.status, 0, 'invalid input accepted');
    assert.match(child.stderr, error);
  } else {
    assert.equal(child.status, 0, child.stderr);
    return read(id);
  }
}

try {
  table('agency', ['agency_name,agency_timezone', 'County,Asia/Seoul']);
  table('calendar', [
    'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date',
    'normal,1,1,1,1,1,0,0,20251201,20251231',
    'other,1,1,1,1,1,1,1,20251201,20251231',
  ]);
  table('calendar_dates', [
    'service_id,date,exception_type', 'other,20251201,2', 'holiday,20251201,1',
    'holiday,20260101,1',
  ]);
  table('routes', [
    'route_id,route_short_name,route_type', 'bus,001,3', 'extra,H,3', 'train,K,2',
  ]);
  table('stops', [
    'stop_id,stop_name,stop_lat,stop_lon',
    '01,"A, ferry",35,127', '02,Station,35.002,127.004', '03,Station,35.0021,127.004',
    '04,Terminal,35.021,127.062', '05,Unused,35.6,128.4',
  ]);
  table('trips', [
    'route_id,service_id,trip_id,direction_id,trip_headsign',
    'bus,normal,t1,0,Terminal', 'bus,normal,t2,0,Terminal', 'bus,normal,t3,0,Terminal',
    'bus,normal,t4,1,Ferry', 'extra,holiday,h,,Station', 'train,normal,rail,,',
    'bus,other,removed,,',
  ]);
  const calls = [
    'trip_id,stop_sequence,stop_id,arrival_time,departure_time,pickup_type,drop_off_type',
    't1,70,04,08:30:00,08:30:00,1,0', 't1,10,01,08:00:00,08:00:00,0,1',
    't1,30,02,08:10:00,08:10:00,0,0', 't2,10,01,09:00:00,09:00:00,0,1',
    't2,20,02,09:10:00,09:10:00,0,0', 't2,30,04,09:30:00,09:30:00,1,0',
    't3,10,01,10:00:00,10:00:00,0,1', 't3,20,02,10:09:00,10:11:00,0,0',
    't3,30,04,10:32:00,10:32:00,1,0', 't4,1,04,23:56:20,23:56:20,0,1',
    't4,2,03,24:06:00,24:06:00,0,0', 't4,3,01,24:17:00,24:17:00,1,0',
    'h,1,02,24:00:00,24:00:00,0,1', 'h,2,03,24:08:00,24:08:00,0,0',
    'h,3,02,24:15:00,24:15:00,1,0',
  ];
  table('stop_times', calls);
  const pack = run(root, 'local', '20251201', ['--direction-0', 'up']);
  assert.equal(pack.serviceDate, '2025-12-01');
  assert.equal(pack.source, 'Fixture');
  assert.equal(pack.stops.length, 4);
  assert.equal(pack.stops[0].name, 'A, ferry');
  assert.equal(pack.routes.length, 4);
  const [fast, slow, back, loop] = pack.routes;
  assert.equal(fast.kind, 'rural');
  assert.equal(fast.name, '001');
  assert.equal(fast.direction, 'up');
  assert.deepEqual(fast.stops, [0, 1, 3]);
  assert.deepEqual(fast.departures, [480, 540]);
  assert.deepEqual(fast.offsets, [0, 10, 30]);
  assert.deepEqual(slow.offsets, [0, 11, 32]);
  assert.equal(slow.offsetsEstimated, true);
  assert.equal(back.direction, 'down');
  assert.equal(back.departuresEstimated, true);
  assert.deepEqual(back.stops, [3, 2, 0], 'keep opposite platform');
  assert.equal(loop.direction, 'loop');
  assert.deepEqual(loop.stops, [1, 2, 1]);
  assert.deepEqual(loop.departures, [1440]);
  assert.deepEqual(read('index').regions[0].bbox, [127, 35, 127.062, 35.021]);
  const planner = createPlanner(pack);
  const ride = planner.plan(0, 3, 481);
  assert.equal(ride.arrive, 570);
  assert.equal(ride.estimated, false);
  assert.equal(planner.plan(0, 3, 580).estimated, true);
  assert.equal(planner.plan(3, 0, 1430).arrive, 1457);
  run(root, 'local', '20251201', [], /Region exists/);
  run(root, 'local', '20251201', ['--replace', '--max-bytes', '100'], /Pack uses/);
  assert.deepEqual(read('local'), pack, 'rejected update leaves prior pack intact');

  rmSync(join(root, 'calendar.txt'));
  const archive = join(root, 'snapshot.zip');
  const zipped = spawnSync(python, ['-B', '-c',
    'import pathlib,zipfile; f=zipfile.ZipFile("snapshot.zip","w"); [f.write(p) for p in pathlib.Path(".").glob("*.txt")]; f.close()'],
  { cwd: root, encoding: 'utf8' });
  assert.equal(zipped.status, 0, zipped.stderr);
  const holiday = run(archive, 'special', '20260101');
  assert.equal(holiday.routes.length, 1);
  assert.equal(read('index').regions.length, 2);
  run(archive, 'closed', '20260102', [], /No active service/);
  run(archive, 'unknown', '20260101', ['--route-id', 'train'], /Unknown bus route/);
  run(archive, '../ignored', '20260101', [], /Invalid regional id/);
  table('stop_times', [...calls, calls.at(-1)]);
  run(root, 'duplicate', '20260101', [], /duplicate stop_sequence/);
  table('stop_times', calls.map(row => row.replaceAll('24:08:00', '00:08:00')));
  run(root, 'invalid', '20260101', [], /Non-monotonic/);
  table('stop_times', calls.map(row => row.startsWith('h,2') ? row.replace(/,0,0$/, ',1,0') : row));
  run(root, 'restricted', '20260101', [], /Restricted pickup/);
  table('frequencies', ['trip_id,start_time,end_time,headway_secs', 'h,06:00:00,18:00:00,600']);
  run(root, 'freq', '20260101', [], /Frequency-based/);
  console.log('GTFS service day, variant and planner integration tests passed.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
