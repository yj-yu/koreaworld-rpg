// node scripts/regional-pass/port-build.mjs yeosu.csv [--check]
// Yeosu City passenger ports, 20230919 snapshot, unrestricted reuse.
// https://www.data.go.kr/data/15039994/fileData.do
// https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000002818754&fileDetailSn=1
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { courses } from './port-courses.mjs';
import { meters } from './heritage-geo.mjs';
import { routes as existing } from '../../public/journey/regional-pass/ferry.js';

const target = new URL('../../public/data/regional-pass/port-yeosu.json', import.meta.url);
const header = '지자체,주기항지아이디,부기항지아이디,기항지이름,영문기항지이름,기항지명 줄임,주소,사용여부,경도,위도';

export function register(csv) {
  const [columns, ...records] = csv.trimEnd().split(/\r?\n/);
  if (columns !== header || records.length !== 64) throw Error('Review changed port snapshot');
  const result = new Map();
  for (const record of records) {
    const fields = record.split(',');
    if (fields.length !== 10 || record.includes('"')) throw Error('Unexpected port CSV syntax');
    // Only in this release the axis names are reversed. Never auto-swap a
    // future release. Check the selected island envelope below instead.
    const [province, main, sub, name, , , address, status, lat, lon] = fields;
    if (status !== '사용') continue;
    const key = main + '.' + sub;
    if (result.has(key)) throw Error('Duplicate port ID ' + key);
    result.set(key, {province, name, address, lat: Number(lat), lon: Number(lon)});
  }
  return result;
}

export function build(ports) {
  const used = new Set(existing.flatMap(r => r.stops.map(stop => stop.slice(2).join())));
  const rows = courses.map(({key, name, en, calls}) => {
    let previous;
    const stops = calls.map(([id, expected, english, korean]) => {
      const port = ports.get(id);
      if (port?.name !== expected || port.province !== '전라남도' || !port.address.includes('여수시')) {
        throw Error('Review landing: ' + id + ' ' + expected);
      }
      const {lat, lon} = port;
      if (!(lat > 34.2 && lat < 34.65 && lon > 127.35 && lon < 127.8)) {
        throw Error('Review coordinates: ' + id);
      }
      const position = [lat, lon].join();
      if (used.has(position)) throw Error('Repeated port: ' + id);
      used.add(position);
      if (previous) {
        const length = meters(previous, port);
        if (length < 700 || length > 12000) throw Error('Review checkpoint gap: ' + id);
      }
      previous = port;
      return [korean || expected.replaceAll('_', ' '), english, lat, lon];
    });
    return JSON.stringify([key, name, en, stops]);
  });
  return '{"version":1,"rows":[\n' + rows.join(',\n') + '\n]}\n';
}

export function bake(path) {
  return build(register(new TextDecoder('euc-kr', {fatal: true}).decode(readFileSync(path))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = bake(process.argv[2]);
  if (process.argv.includes('--check')) {
    if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== result) throw Error('Stale port pack');
  } else {
    writeFileSync(target, result);
  }
}
