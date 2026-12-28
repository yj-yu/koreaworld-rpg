import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { joinedTable } from './joined-ambiguity.mjs';
import { districtDirectory } from './districts.mjs';
import { loadAreas } from './areas.mjs';
import { portal } from './portal.mjs';
import { outdoors } from './outdoors.mjs';
import { monuments } from './monuments.mjs';
import { stations } from './stations.mjs';
import { attractions } from './attractions.mjs';
import { nature } from './nature.mjs';
import { culture } from './culture.mjs';
import { festivalVenues } from './festival-venues.mjs';
import { venues } from './venues.mjs';
import { leisure } from './leisure.mjs';
import { collectLandmarks } from './shop-landmarks.mjs';
import { fuelSigns } from './fuel-signs.mjs';
import { grocers } from './grocers.mjs';
import { collectTravelSigns, travelSigns } from './travel-signs.mjs';
import { mills } from './mills.mjs';
import { regionalSigns } from './signs.mjs';
import { community } from './community.mjs';
import { schools } from './schools.mjs';
import { transit } from './transit.mjs';
import { townServices } from './town-services.mjs';
import { hamlets } from './hamlets.mjs';
import { attachShoreStarts } from './attach-shore.mjs';
import { attachGateStarts } from './gate-starts.mjs';
import { landingRanges } from './landing-ranges.mjs';
import { attachIslandStarts } from './island-starts.mjs';
import { venueLeaves } from './venue-partition.mjs';
import { localLeaves } from './local-partition.mjs';
import { initialKey, MAX_ROWS } from '../../public/app-ext/regional/indexing.js';
import { nearbyDirectory } from './nearby-directory.mjs';
import { nameLeaves, spatialLeaves, sortedLeaves } from './partition.mjs';

const check = process.argv.includes('--check');
const root = new URL('../../public/', import.meta.url);
const pages = new URL('korea/regional-pages/', root);
const manifest = new URL('app-ext/regional-index.json', root);
if (!check) mkdirSync(pages, { recursive: true });
const stale = new Set(readdirSync(pages).filter(name => /^[a-f0-9]{20}\.json$/.test(name)));
const encode = data => JSON.stringify(data) + '\n';
const hashes = new Set();
let largest = 0;

function save(url, text) {
  if (check) {
    if (readFileSync(url, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + url.pathname);
  } else writeFileSync(url, text);
}

function page(rows) {
  const text = encode(rows);
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
  if (!hashes.has(hash)) {
    const file = hash + '.json';
    // A merge can leave conflict markers under a valid content-addressed
    // filename. Preserve unchanged files, but repair damaged pages on rebuild.
    const url = new URL(file, pages);
    if (check || !stale.has(file) || readFileSync(url, 'utf8').replaceAll('\r\n', '\n') !== text) {
      save(url, text);
    }
    hashes.add(hash);
    stale.delete(hash + '.json');
    largest = Math.max(largest, Buffer.byteLength(text));
  }
  return hash;
}

const areas = loadAreas();
const directory = districtDirectory(areas.names);
const groups = new Map();
const sources = {};
const seen = new Set();
const millCandidates = [], fuelCandidates = [], groceryCandidates = [];
const travel = { homestay: [], garage: [] };
const shops = () => community(collectLandmarks(collectTravelSigns(regionalSigns(), travel),
  millCandidates, fuelCandidates, groceryCandidates));
for (const provider of [nature, culture, schools, shops, transit, portal, attractions, outdoors, stations,
  () => monuments(areas), townServices, () => hamlets(groups), () => mills(millCandidates, groups),
  () => fuelSigns(fuelCandidates, groups), () => leisure(groups, areas), () => venues(groups, areas),
  () => grocers(groceryCandidates, groups), () => travelSigns(travel, groups),
  () => festivalVenues(groups, areas)]) {
  for await (const { name, x, z, kind, source } of provider()) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !/^[a-z]+$/.test(kind) ||
        !name || name.length > 100 || /[<>\p{Cc}\p{Cf}]/u.test(name)) throw Error('Invalid ' + kind + ': ' + name);
    if ((kind === 'park' || kind === 'museum') && (source === 'wikidata' || source === 'dataPortal')) {
      sources[kind] = 'wikidata+dataPortal';
    } else {
      if (sources[kind] && sources[kind] !== source) throw Error('Ambiguous source');
      sources[kind] = source;
    }
    const row = [name, Math.round(x), Math.round(z), kind];
    row.push(areas.at(row[1], row[2]));
    const key = JSON.stringify(row);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind).push(row);
  }
}

function index(partition, kind) {
  const files = [];
  const keys = partition((i, rows) => {
    if (kind) directory.add(kind, i, rows);
    files[i] = page(rows);
  });
  return keys.map((key, i) => [...key, files[i]]);
}

attachIslandStarts(groups.get('island'));
attachShoreStarts(groups);
attachGateStarts(groups.get('hamlet'), areas);
const nearby = {};
const { towns } = JSON.parse(readFileSync(new URL('data/country/towns.json', root)));
for (const [kind, rows] of groups) {
  const local = ['bus', 'school', 'clinic', 'pharmacy', 'restroom'].includes(kind);
  // Keep broad park catchments intact. Compare the 5 km reach of both
  // median cuts only when each half can fit within one page's row limit.
  const split = kind === 'sport' || kind === 'civic' ? (points, emit) => venueLeaves(points, emit, towns)
    : (points, emit) => spatialLeaves(points, emit, kind === 'park' ? 5000 : 0, 2 * MAX_ROWS);
  nearby[kind] = index(emit => local ? localLeaves(rows, emit, kind) : split(rows, emit), kind);
  console.log(kind, rows.length, sources[kind]);
}
const all = [...groups.values()].flat();
const ko = index(emit => nameLeaves(all, false, emit));
const en = index(emit => nameLeaves(all, true, emit));
const directoryRows = directory.finish(page);
const joined = joinedTable(all, { nearby, areas: areas.names, districts: directoryRows });
const catalog = encode({ version: 1, nearby, ko, en, joined, sources, areas: areas.names, districts: directoryRows,
  landings: landingRanges(groups) });
if (Buffer.byteLength(catalog) > 65536) throw Error('Regional catalog exceeds 64 KiB: ' + Buffer.byteLength(catalog));
// No nearby boxes or Latin ranges transfer for consonant searches.
const initials = index(emit => sortedLeaves(all, initialKey, emit));
const districts = directoryRows.map(([province]) => [province]);
const alternate = encode({ version: 1, initials, sources, areas: areas.names, districts });
if (Buffer.byteLength(alternate) > 32768) throw Error('Initial index exceeds 32 KiB');
save(new URL('app-ext/regional-initials.json', root), alternate);
const facilities = nearbyDirectory(nearby, sources, hash =>
  readFileSync(new URL(hash + '.json', pages), 'utf8').replaceAll('\r\n', '\n'));
save(new URL('app-ext/regional/nearby-index.json', root), facilities);
save(manifest, catalog);
if (check && stale.size) throw Error('Unreferenced regional pages');
for (const file of stale) unlinkSync(new URL(file, pages));
console.log({ rows: all.length, pages: hashes.size, largest, catalogBytes: Buffer.byteLength(catalog) });
