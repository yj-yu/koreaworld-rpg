// node scripts/regional-access/district-sites.mjs [--check]
// Source terms, dates and derivation in sources.mjs and district-sites.md.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { districts, regions } from '../regional-relay/districts.mjs';
import { loadBoundaries } from '../regional-relay/geography.mjs';
import { accessSources } from './sources.mjs';
import { normalize, tuple } from './points.mjs';
import { directoryTours } from './district-tours.mjs';
import { siteFile } from '../../public/journey/district-sites-data.js';
import { atStop, metres, heading, KINDS } from '../../public/journey/regional-pass/access/ranking.js';

const root = resolve(import.meta.dirname, '../..');
const folder = join(root, 'public/journey/district-sites');
const area = c => c?.region && regions.find(r => r.id === c.region).name + ' ' + c.name;

export function districtSource() {
  const rows = JSON.parse(readFileSync(join(root,'data/gov/korea-sigungu-2025.json'),'utf8')).rows;
  const centers = districts(rows);
  const hosts = new Set(centers.map(area).filter(Boolean));
  const lookup = loadBoundaries(root, centers);
  const { byDistrict } = normalize(accessSources(root, lookup), lookup);
  return { lookup, hosts, byDistrict };
}

export function siteBlocks(tours, { lookup, hosts, byDistrict }) {
  const blocks = new Map();
  for (const { host, mode, route, positions } of tours) {
    if (!hosts.has(host)) throw Error('Unknown district ' + host);
    if (!blocks.has(host)) blocks.set(host, { v:1, host });
    const block = blocks.get(host);
    if (block[mode]) throw Error('Repeated district tour ' + route.id);
    block[mode] = route.stops.map(({name}, i) => {
      const [lat,lon] = positions[i];
      const district = lookup({lat,lon});
      // Reject a cross-border or ambiguous pin before selecting facilities.
      // null means unknown district. An empty list means no nearby entries.
      if (area(district) !== host) return [name,lat,lon,null];
      const points = (byDistrict.get(district.id) || []).map(tuple);
      const hits = atStop(points,[name,null,lat,lon]).flat().map(({row,score}) => {
        const dir = score ? Math.round(heading(lat,lon,row[3],row[4])/45) % 8 : -1;
        return [KINDS.indexOf(row[1]),row[2],Math.round(metres(score)),dir];
      });
      return [name,lat,lon,hits];
    });
  }
  return blocks;
}

export function publishSites(blocks, check) {
  if (!check) mkdirSync(folder,{recursive:true});
  const paths = new Set();
  for (const [host,block] of blocks) {
    const file = siteFile(host);
    const path = join(folder,file);
    const text = JSON.stringify(block) + '\n';
    if (paths.has(file) || gzipSync(text).length > 2048 || Buffer.byteLength(text) > 6144) {
      throw Error('Invalid district budget or duplicate file ' + host);
    }
    paths.add(file);
    if (check) {
      if (readFileSync(path,'utf8').replaceAll('\r\n','\n') !== text) throw Error('Stale district sites ' + host);
    } else writeFileSync(path,text);
  }
  for (const name of readdirSync(folder)) if (!paths.has(name)) throw Error('Unexpected district file ' + name);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.slice(2).some(a=>a!=='--check')) throw Error('Expected --check or no arguments');
  const blocks = siteBlocks(await directoryTours(),districtSource());
  publishSites(blocks,process.argv.includes('--check'));
  console.log('District facility files',blocks.size);
}
