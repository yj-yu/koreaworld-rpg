import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { attach } from '../../public/journey/regional-pass/desks/services.js';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { xz } from '../lib/korea-cells.mjs';

export function sourceAreas(rows) {
  const at = boundaryTowns();
  return rows.map(([, , lat, lon]) => {
    const point = xz(lon / 1e6, lat / 1e6);
    const town = at(...point);
    return town === at(...point.map(Math.round)) ? town : null;
  });
}

export function packServices(register, snapshot) {
  const portal = 'https://www.data.go.kr/data/15013112/';
  if (snapshot.version !== 1 || snapshot.source !== portal + 'standard.do' ||
      snapshot.terms !== portal + 'fileData.do' || snapshot.license !== '이용허락범위 제한 없음') {
    throw Error('Review tourist information service terms');
  }
  // Rebuild positional references from the same name, location and survey day.
  const ids = new Map(register.rows.map((row, i) => [JSON.stringify(row.slice(1, 5)), i]));
  const items = snapshot.rows.map(row => {
    if (row.length !== 6) throw Error('Unexpected desk service fields');
    return [ids.get(JSON.stringify(row.slice(0, 4))), row[4], row[5]];
  }).sort((a, b) => a[0] - b[0]);
  const revision = createHash('sha256').update(JSON.stringify(register)).digest('hex').slice(0, 20);
  const extra = { revision, items };
  attach({ ...register, services: revision }, extra);
  const body = JSON.stringify(extra) + '\n';
  if (items.length < 350 || Buffer.byteLength(body) > 16384 || gzipSync(body).length > 6500) {
    throw Error('Review desk service coverage and size');
  }
  return { body, revision };
}
