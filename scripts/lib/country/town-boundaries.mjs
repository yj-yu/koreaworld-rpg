// Offline labels for the polygons already stored in regional-areas.json.gz.
// Keep the same SGIS source order inside each district. A township can
// contain many islands. See docs/REGIONAL-AREAS.md for attribution and terms.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { areaIndex } from '../../regional-services/areas.mjs';

const root = new URL('../../../data/places/', import.meta.url);
const snapshot = new URL('regional-town-parts.json.gz', root);
const unpack = file => JSON.parse(gunzipSync(readFileSync(file), { maxOutputLength: 16000000 }));
const regional = () => unpack(new URL('regional-areas.json.gz', root));

export function townshipParts(bytes, data) {
  if (createHash('sha256').update(bytes).digest('hex') !== data.digest) throw Error('Boundary release mismatch');
  const groups = new Map();
  for (const { properties, geometry } of JSON.parse(bytes).features) {
    if (properties.sidonm === '서울특별시') continue;
    const { sgg, adm_nm } = properties;
    if (!groups.has(sgg)) groups.set(sgg, []);
    const name = adm_nm.trim().split(/\s+/).at(-1).replace(/\u00b7/g, ',').normalize('NFC');
    const n = geometry.type === 'Polygon' ? 1 : geometry.coordinates.length;
    groups.get(sgg).push([name, n]);
  }
  return {
    digest: data.digest, source: data.source, attribution: data.attribution,
    parts: Object.fromEntries(groups)
  };
}

// Preserve the original province names used by the existing village themes.
export function registryName(label, town) {
  if (label === '세종시') return '세종|세종시|' + town;
  const space = label.indexOf(' ');
  let province = label.slice(0, space);
  const district = label.slice(space + 1);
  if (province === '전남광주') province = district.endsWith('구') ? '광주' : '전남';
  return [province, district, town].join('|');
}

export function boundaryTowns(data = regional(), labels = unpack(snapshot)) {
  if (!data.digest || labels.digest !== data.digest || !labels.attribution?.includes('SGIS')) {
    throw Error('Unmatched township release');
  }
  const polygons = [], names = [''];
  for (const [code, label, rings] of data.districts) {
    let offset = 0;
    for (const [town, n] of labels.parts[code] ?? []) {
      if (!Number.isSafeInteger(n) || n < 1 || !town || /[|<>\p{Cc}]/u.test(town)) throw Error('Invalid township');
      const id = names.length;
      names.push(registryName(label, town));
      polygons.push([String(10000 + id), label, rings.slice(offset, offset + n)]);
      offset += n;
    }
    if (offset !== rings.length) throw Error('Inconsistent township polygon count for ' + code);
  }
  const index = areaIndex(polygons);
  return (x, z) => names[index.at(x, z)] || null;
}

if (import.meta.main) {
  const [file, check] = process.argv.slice(2);
  if (!file) throw Error('Expected --download or path to the original administrative GeoJSON');
  const data = regional();
  const bytes = file === '--download'
    ? Buffer.from(await fetch(data.source, { signal: AbortSignal.timeout(90000) }).then(r => {
      if (!r.ok) throw Error('Township source HTTP ' + r.status);
      return r.arrayBuffer();
    })) : readFileSync(file);
  const parts = townshipParts(bytes, data);
  boundaryTowns(data, parts);
  const encoded = JSON.stringify(parts);
  if (check === '--check') {
    if (JSON.stringify(unpack(snapshot)) !== encoded) throw Error('Stale township parts');
  } else writeFileSync(snapshot, gzipSync(encoded, { level: 9 }));
}
