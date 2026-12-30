// Only checked-in public source snapshots. This module never downloads
// raw housing, address or parking data, and never runs in the game client.
//
// 출처 및 변경 사항 / Provenance and modifications
// - 행정안전부 전국주차장정보표준데이터 (KOGL Type 1), via iseohyun/transit
//   https://www.data.go.kr/data/15012896/standard.do
//   https://github.com/iseohyun/transit/tree/7e18f771f700eee5c8331ecd2150be90a9c7b597/countries/kr/parking
//   Converted published lot points back to coordinates, omitting private
//   lots and points the source shares between multiple lots.
// - 전국공중화장실표준데이터 https://www.data.go.kr/data/15012892/standard.do
// - 전국도서관표준데이터 https://www.data.go.kr/data/15013109/standard.do
// - 전국관광안내소표준데이터 https://www.data.go.kr/data/15013112/standard.do
//   The three portal extracts above state 이용허락범위 제한 없음. Only
//   source names and positions are used. The toilet records are historical.
// - SGIS (KOGL Type 1), modified by vuski/admdongkor under CC BY 4.0,
//   https://github.com/vuski/admdongkor, see docs/REGIONAL-AREAS.md.
//   Municipality joins are estimates from the simplified district polygons.
// - Stops used for offline selection only: MOLIT/KOTSA via data.go.kr,
//   OpenStreetMap contributors via Overture Maps (ODbL), see the relay
//   catalogue credits in scripts/regional-relay/README.md.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { O } from '../lib/korea-cells.mjs';
import { includeDesignated } from './designated.mjs';
import { decodeLots, tileErrors, TILE } from '../../public/traffic-ext/parking-lots-tile.js';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
export const KINDS = ['parking', 'toilet', 'library', 'info'];

// Data dates apply to the entire source, not individual opening dates.
// Fail rather than silently publish fresh data under stale UI credits.
export const SOURCE_DATES = {
  parking: ['2026-11-20'],
  toilet: ['2017-01-01', '2020-06-02'],
  library: ['2019-09-17', '2026-11-26'],
  info: ['2021-10-26', '2026-11-26'],
};

function provenance(kind, url, dates, license, count) {
  if (!url?.startsWith('https://www.data.go.kr/data/') || !license ||
      !Number.isSafeInteger(count) || count < 1) throw Error('Missing source metadata: ' + kind);
  if (JSON.stringify(dates) !== JSON.stringify(SOURCE_DATES[kind])) {
    throw Error('Review the source dates in the access panel and scripts: ' + kind);
  }
  return { kind, url, dates, license, count };
}

export function parkingPoints(view, X, Z) {
  const errors = tileErrors(view);
  if (errors.length) throw Error('Invalid parking tile ' + X + ',' + Z + ': ' + errors[0]);
  // The header describes estimated stalls. The trailer is the only source
  // of published lot points. Never substitute an invented individual bay.
  const { lots } = decodeLots(view, X, Z);
  const rows = [];
  for (const lot of lots) {
    if (lot.div !== 'public' || lot.shared) continue;
    const lat = Number((O.lat - lot.z / O.kz).toFixed(6));
    const lon = Number((O.lon + lot.x / O.kx).toFixed(6));
    rows.push([lot.name, lat, lon]);
  }
  return { count: lots.length, rows };
}

function parking(root) {
  const directory = join(root, 'public/data/parking-std');
  const meta = read(join(root, 'data/parking-standard/meta.json'));
  if (meta.tile !== TILE || !meta.home?.includes('/15012896/')) throw Error('Unexpected public parking source');
  const rows = [];
  let count = 0;
  for (const file of readdirSync(directory).sort()) {
    const match = /^p_(-?\d+)_(-?\d+)\.bin$/.exec(file);
    if (!match) continue;
    const buf = readFileSync(join(directory, file));
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const tile = parkingPoints(view, Number(match[1]), Number(match[2]));
    count += tile.count;
    rows.push(...tile.rows);
  }
  if (count !== meta.lots) throw Error('Incomplete public parking snapshot: ' + count + '/' + meta.lots);
  return {
    rows,
    credit: provenance('parking', meta.home, [meta.release], meta.license, count),
  };
}

function portal(kind, source, expected) {
  if (!source?.url?.includes('/' + expected + '/') || !Array.isArray(source.rows)) {
    throw Error('Unexpected source for ' + kind);
  }
  const { url, dates, license, rows } = source;
  return { rows, credit: provenance(kind, url, dates, license, rows.length) };
}

export function accessSources(root, lookup) {
  const places = join(root, 'data/places');
  const { groups } = read(join(places, 'portal-regions.json'));
  const toilets = read(join(places, 'regional-restrooms.json'));
  const designated = read(join(places, 'relay-designated.json'));
  // portal-attractions lists destinations, not visitor information desks.
  return [
    parking(root),
    portal('toilet', includeDesignated(toilets, designated, lookup), '15012892'),
    portal('library', groups.library, '15013109'),
    portal('info', groups.touristinfo, '15013112'),
  ];
}
