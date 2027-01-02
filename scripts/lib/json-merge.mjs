import { deflateRawSync, inflateRawSync } from 'node:zlib';

// Three-way merge of JSON by key, and of lists by each entry's id. Both sides may add entries in the same place.
// Numbers keep the exact digits they were written with, -0 included. Two different answers for one value stay a conflict.
export const parseExact = text => JSON.parse(text, (key, value, { source }) => typeof value === 'number' ? JSON.rawJSON(source) : value);

const text = value => value === undefined ? undefined : JSON.stringify(value);
const isMap = value => value !== null && typeof value === 'object' && !Array.isArray(value) && !JSON.isRawJSON(value);
const idOf = entry => isMap(entry) ? entry.id ?? entry.hero?.id ?? entry.path : undefined;
const isList = value => Array.isArray(value) && value.every(entry => typeof idOf(entry) === 'string') &&
  new Set(value.map(idOf)).size === value.length;
const byId = list => Object.fromEntries(list.map(entry => ['#' + idOf(entry), entry]));

// Totals: what each side added counts. Sets: whole entries are compared, because they have no id.
const TOTALS = /^\/(?:totalAssets|layer2Assets|unitArchAssets|hlod\/(?:blocks|bytes)|stats\/\w+|playgroundsMeta\/(?:count|osm\/\w+)|coverage\/(?:buildings|roads|heightEstimated|kindDefaultOrCommercial))$/;
const SETS = new Set(['/circles', '/namedBuildings', '/cfg/hanok', '/cfg/pads']);
// A sum over all inputs (scripts/build-playgrounds.mjs): the change of each side counts, as in a total.
const SUMS = new Set(['/playgroundsMeta/inputSum']), HEX = /^"[0-9a-f]{64}"$/;
const isNumber = value => typeof value === 'number' || JSON.isRawJSON(value);
const sorted = keys => keys.every((key, i) => !i || keys[i - 1] < key);

// Entries without an id, equal ones counted: the order of `main`, and what only the branch added right after the entry
// it follows there. null when both sides dropped or changed the same entry, or when `near` tells that both added one thing.
export function mergeEntries(base, main, branch, near = () => false) {
  const minus = (list, other) => {
    const count = new Map();
    for (const key of other) count.set(key, (count.get(key) || 0) + 1);
    return list.filter(key => { const n = count.get(key) || 0; if (n) count.set(key, n - 1); return !n; });
  };
  const gone = minus(base, branch), goneOnMain = new Set(minus(base, main));
  if (gone.some(key => goneOnMain.has(key))) return null;
  const added = minus(branch, base), addedOnMain = minus(main, base), known = new Set(addedOnMain);
  if (added.some(key => known.has(key)) || near(addedOnMain, added)) return null;
  const count = list => { const n = new Map(); for (const key of list) n.set(key, (n.get(key) || 0) + 1); return n; };
  const drop = count(gone), fresh = count(added), after = new Map(), have = new Set(main);
  let anchor;
  for (const key of branch) {
    if (fresh.get(key)) { fresh.set(key, fresh.get(key) - 1); after.set(anchor, [...after.get(anchor) || [], key]); }
    else if (have.has(key)) anchor = key;
  }
  const out = [...after.get(undefined) || []];
  let waiting = [];
  for (const key of main) {
    if (!known.has(key)) { out.push(...waiting); waiting = []; }
    if (drop.get(key)) drop.set(key, drop.get(key) - 1); else out.push(key);
    if (after.has(key)) { waiting.push(...after.get(key)); after.delete(key); }
  }
  return [...out, ...waiting];
}

// The order of `main` is kept. What only the branch added follows it, or takes its place where both sides are sorted.
export function mergeJson(base, main, branch, conflicts = [], path = '') {
  if (text(main) === text(branch) || text(branch) === text(base)) return main;
  if (text(main) === text(base)) return branch;
  if (TOTALS.test(path) && [base, main, branch].every(isNumber)) return JSON.rawJSON(String(Number(text(main)) + Number(text(branch)) - Number(text(base))));
  if (SUMS.has(path) && [base, main, branch].every(value => HEX.test(text(value)))) {
    const [old, theirs, ours] = [base, main, branch].map(value => BigInt('0x' + value));
    return BigInt.asUintN(256, theirs + ours - old).toString(16).padStart(64, '0');
  }
  if (path === '/coverage/heightSurveyedShare') return main; // worked out again at the end
  if (SETS.has(path) && [main, branch, base ?? []].every(Array.isArray)) {
    const merged = mergeEntries(...[base ?? [], main, branch].map(list => list.map(text)));
    if (merged) return merged.map(entry => parseExact(entry));
    conflicts.push(path);
    return main;
  }
  if (Array.isArray(main) && [main, branch, base ?? []].every(isList))
    return Object.values(mergeJson(byId(base ?? []), byId(main), byId(branch), conflicts, path));
  // public/data/worker-tables.json: tables that are told apart by their place.
  if (!path && [main, branch, base].every(Array.isArray) && main.length === branch.length && main.length === base.length)
    return main.map((entry, i) => mergeJson(base[i], entry, branch[i], conflicts, '/' + i));
  if (![main, branch, base ?? {}].every(isMap)) {
    conflicts.push(path || '(whole file)');
    return main;
  }
  const merged = {}, sides = [Object.keys(main), Object.keys(branch)], keys = [...new Set(sides.flat())];
  for (const key of sides.every(sorted) ? keys.sort() : keys) {
    const value = mergeJson(base?.[key], main[key], branch[key], conflicts, path + '/' + key);
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

// The watermark registry is keyed by path. Both sides can add the same number
// of different paths, or repair the same old count. Count the rows that survived.
function recountAssets(doc) {
  if (!isNumber(doc?.totalAssets) || !isList(doc.assets) || !doc.assets.every(a => typeof a.path === 'string')) return;
  doc.totalAssets = doc.assets.length;
  if (isNumber(doc.unitArchAssets) && isNumber(doc.layer2Assets)) {
    doc.unitArchAssets = doc.assets.filter(a => a.mode === 'layer1-unit-arch').length;
    doc.layer2Assets = doc.totalAssets - doc.unitArchAssets;
  }
}

export const REGISTRY = 'data/asset-watermark-registry.json';
const writer = main => {
  const indent = /^[{[]\n( *)/.exec(main)?.[1].length ?? 0;
  return value => JSON.stringify(value, null, indent) + (main.endsWith('\n') ? '\n' : '');
};

// Git itself can merge two distant insertions cleanly but keep just one increment.
// Leave malformed input or a different layout untouched for the normal checks.
export function recountRegistry(source) {
  let doc;
  try { doc = parseExact(source); } catch { return source; }
  const write = writer(source);
  if (write(doc) !== source) return source;
  recountAssets(doc);
  return write(doc);
}

export function mergeJsonText(base, main, branch) {
  const conflicts = [], write = writer(main);
  // With several common ancestors git hands over a base that it merged itself, conflict marks and all.
  // A side that is not JSON is a conflict for a person, like any other, and must not stop the caller.
  let parsed, old, mine;
  try { parsed = parseExact(main); old = parseExact(base); mine = parseExact(branch); }
  catch { return { conflicts: ['(one side is not readable as JSON)'] }; }
  if (write(parsed) !== main) return { conflicts: ['(this file has a layout of its own)'] };
  const merged = mergeJson(old, parsed, mine, conflicts), cover = merged.coverage;
  if (!conflicts.length) recountAssets(merged);
  if (cover?.heightSurveyedShare !== undefined) // the same rounding as scripts/build-twin-validation.mjs
    cover.heightSurveyedShare = Math.round((1 - Number(text(cover.heightEstimated)) / Number(text(cover.buildings))) * 1e4) / 1e4;
  return { conflicts, text: write(merged) };
}

// The far skyline of the whole country is one file of 24 byte blocks (encodeHLOD in src/chunk-format.js). Nothing refers to
// a block by its place in the file. Two different answers for one block, or a new block of both sides on one spot, stay a conflict.
export const SKYLINE = 'public/chunks/hlod.bin';
export function mergeSkyline(base, main, branch) {
  const sides = [base, main, branch], refuse = why => ({ conflicts: [why] });
  if (sides.some(side => side.length < 12 || side.length !== 12 + side.readUInt32LE(8) * 24 || !side.subarray(0, 8).equals(main.subarray(0, 8)))) return refuse('(unknown block format)');
  const blocks = side => Array.from({ length: (side.length - 12) / 24 }, (_, i) => side.toString('latin1', 12 + i * 24, 36 + i * 24));
  const spot = block => { const b = Buffer.from(block, 'latin1'); return [b.readFloatLE(0), b.readFloatLE(4)]; };
  const near = (theirs, ours) => {
    const spots = theirs.map(spot);
    return ours.some(block => { const [x, z] = spot(block); return spots.some(([u, v]) => Math.hypot(u - x, v - z) < .6); });
  };
  const merged = mergeEntries(...sides.map(blocks), near);
  if (!merged) return refuse('the same blocks');
  const head = Buffer.from(main.subarray(0, 12));
  head.writeUInt32LE(merged.length, 8);
  return { conflicts: [], data: Buffer.concat([head, Buffer.from(merged.join(''), 'latin1')]) };
}

// Terrain (encodeTerrainTile and encodeTerrainOverview in src/chunk-format.js): a header, then for every cell a height in
// 2 bytes, then for every cell its cover in 1 byte. Cells that one side changed are taken from it. A cell that both
// changed in two ways stays a conflict.
const TERRAIN = /^public\/chunks\/(?:height_-?\d+_-?\d+|terrain_overview)\.bin$/;
export function mergeTerrain(base, main, branch) {
  const refuse = why => ({ conflicts: [why] }), kind = main.toString('latin1', 0, 4), head = kind === 'HDEM' ? 16 : 20;
  if (!['HDEM', 'HDEO'].includes(kind) || main.length < head) return refuse('(unknown terrain format)');
  const cells = kind === 'HDEM' ? main.readUInt16LE(12) ** 2 : main.readUInt16LE(16) * main.readUInt16LE(18);
  const end = head + cells * 3;
  if ([base, main, branch].some(side => side.length < end || !side.subarray(0, head).equals(main.subarray(0, head)))) return refuse('(another grid)');
  // Coarse edits may coexist with identical, complete survey streams.
  if (main.length !== end || base.length !== end || branch.length !== end) {
    if (kind !== 'HDEM' || !base.subarray(end).equals(main.subarray(end)) ||
        !branch.subarray(end).equals(main.subarray(end))) return refuse('(different terrain detail)');
    let offset = end;
    for (const [tag, stride] of [['YDM1', 5206], ['HBM1', 5858], ['HTM1', 4]]) {
      if (main.toString('latin1', offset, offset + 4) !== tag) continue;
      if (offset + 6 > main.length) return refuse('(truncated terrain header)');
      const rows = main.readUInt16LE(offset + 4);
      if (tag === 'HTM1' && offset === end) return refuse('(transition without survey)');
      const start = offset + 6;
      offset = start + rows * stride;
      if (offset > main.length) return refuse('(truncated terrain detail)');
      if (tag === 'HTM1') {
        let last = -1;
        for (let i = start; i < offset; i += stride) {
          const vertex = main.readUInt16LE(i);
          if (vertex <= last || vertex >= cells) return refuse('(invalid terrain transition)');
          last = vertex;
        }
      }
    }
    if (offset !== main.length) return refuse('(unknown terrain detail)');
  }
  const data = Buffer.from(main);
  for (let at = head, i = 0; i < cells * 2; i++) {
    const size = i < cells ? 2 : 1, same = (a, b) => a[at] === b[at] && (size === 1 || a[at + 1] === b[at + 1]);
    if (!same(branch, base)) {
      if (!same(main, base) && !same(main, branch)) return refuse(`(${i < cells ? 'height' : 'cover'} of cell ${i % cells})`);
      branch.copy(data, at, at, at + size);
    }
    at += size;
  }
  return { conflicts: [], data };
}

// Trees of the Han River parks (encode in scripts/build-han-park-trees.mjs): sorted tiles of 250 m, each with its trees.
// Tiles that one side changed are taken from it. A tile that both changed has to be planted again by the script.
export const PARK_TREES = 'public/data/han-park-trees.bin';
export function mergeParkTrees(...sides) {
  const refuse = why => ({ conflicts: [why] }), read = side => {
    if (side.length < 6 || side.toString('latin1', 0, 4) !== 'HPTR') return null;
    const tiles = new Map();
    let at = 6;
    for (let n = side.readUInt16LE(4); n--;) {
      if (at + 6 > side.length) return null;
      const end = at + 6 + side.readUInt16LE(at + 4) * 8;
      tiles.set(side.readInt16LE(at) + ',' + side.readInt16LE(at + 2), side.subarray(at, end));
      at = end;
    }
    return at === side.length ? tiles : null;
  };
  const [base, main, branch] = sides.map(read);
  if (!base || !main || !branch) return refuse('(unknown tree format)');
  const same = (a, b) => a === b || !!a && !!b && a.equals(b), merged = new Map(main);
  for (const key of new Set([...base.keys(), ...branch.keys()])) {
    const [old, theirs, ours] = [base, main, branch].map(tiles => tiles.get(key));
    if (same(ours, old) || same(ours, theirs)) continue;
    if (!same(theirs, old)) return refuse(`(tile ${key})`);
    if (ours) merged.set(key, ours); else merged.delete(key);
  }
  const tiles = [...merged.values()].sort((a, b) => a.readInt16LE(0) - b.readInt16LE(0) || a.readInt16LE(2) - b.readInt16LE(2));
  const head = Buffer.from(sides[1].subarray(0, 6));
  head.writeUInt16LE(tiles.length, 4);
  return { conflicts: [], data: Buffer.concat([head, ...tiles]) };
}

// scripts/ci-tests.mjs: long tables with one entry a line. Git calls it a conflict when two PRs change neighbouring lines.
// Here only a line that both sides changed is one. New entries of both sides stay, those of main first. Anything that is not an
// entry (indented, with a comma at its end) is still a conflict, because the order of statements matters.
export const TABLE = 'scripts/ci-tests.mjs';
export function mergeTable(...sides) {
  const [base, main, branch] = sides.map(side => String(side).split('\n')), entry = line => /^\s+\S.*,$/.test(line);
  // For every line of the base what a side made of it, and what it put in front of it.
  const changes = side => {
    const n = base.length, m = side.length, width = m + 1, common = new Uint16Array((n + 1) * width);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      common[i * width + j] = base[i] === side[j] ? common[(i + 1) * width + j + 1] + 1 : Math.max(common[(i + 1) * width + j], common[i * width + j + 1]);
    }
    const lines = base.map(line => [line]), front = Array.from({ length: n + 1 }, () => []);
    for (let i = 0, j = 0; i < n || j < m;) {
      if (i < n && j < m && base[i] === side[j]) { i++; j++; continue; }
      const from = i, start = j;
      while ((i < n || j < m) && !(i < n && j < m && base[i] === side[j])) {
        if (j >= m || i < n && common[(i + 1) * width + j] >= common[i * width + j + 1]) i++; else j++;
      }
      // As many lines as before: each one was changed in its place. Otherwise lines went or came.
      const now = side.slice(start, j), same = now.length === i - from;
      for (let k = from; k < i; k++) lines[k] = same ? [now[k - from]] : [];
      if (!same) front[from] = now;
    }
    return { lines, front };
  };
  const a = changes(main), b = changes(branch), out = [], conflicts = [];
  const is = (x, y) => x.length === y.length && x.every((line, i) => line === y[i]);
  for (let i = 0; i <= base.length; i++) {
    const x = a.front[i], y = b.front[i];
    if (x.length && y.length && !is(x, y) && ![...x, ...y].every(entry)) conflicts.push(`(line ${i + 1})`);
    out.push(...x, ...y.filter(line => !x.includes(line)));
    if (i === base.length) break;
    const was = [base[i]], p = a.lines[i], q = b.lines[i];
    if (!is(p, was) && !is(q, was) && !is(p, q)) conflicts.push(`(line ${i + 1})`);
    out.push(...is(p, was) ? q : p);
  }
  return conflicts.length ? { conflicts } : { conflicts, data: Buffer.from(out.join('\n')) };
}

// bake-props writes [slot,x,y,z,yaw,sx?,sy?,sz?,part?]. Scan this compact format
// a row at a time: the three copies together contain millions of number tokens.
const BAKE = 'public/chunks/bake.json';
function* bakeRows(source) {
  // Plain decimal tokens only, with integer parts safely representable in JS.
  const n = String.raw`-?(?:0|[1-9]\d{0,14})(?:\.\d+)?`;
  const row = new RegExp(String.raw`\[(0|[1-9]\d{0,14}),(${n}),(${n}),(${n}),${n}(?:,${n}){0,3}(?:,"(?:road|street)")?\]`, 'y');
  if (!source.startsWith('[[') || !source.endsWith(']]')) throw Error('unexpected bake format');
  row.lastIndex = 1;
  for (;;) {
    const match = row.exec(source);
    if (!match) throw Error('unexpected bake row');
    yield match;
    if (row.lastIndex === source.length - 1) return;
    if (source[row.lastIndex++] !== ',') throw Error('unexpected bake separator');
  }
}

// Numeric keys catch aliases such as -0 and 0. Match the full original row
// before replacing it, so even a rounded key cannot select a different prop.
const propKey = ([, slot, x, , z]) => slot + ',' + Number(x) + ',' + Number(z);
function heightEdits(base, side) {
  const rows = bakeRows(side), edits = new Map();
  for (const old of bakeRows(base)) {
    const next = rows.next().value;
    if (!next) return;
    if (old[0] === next[0]) continue;
    if (Number(old[3]) === Number(next[3])) return; // a spelling change is not a height fix
    const fields = old[0].split(',');
    fields[2] = next[3];
    if (fields.join(',') !== next[0]) return;
    edits.set(propKey(old), { from: old[0], to: next[0] });
  }
  if (rows.next().done && edits.size) return edits;
}

function mergeBake(...sides) {
  const [base, main, branch] = sides.map(String), conflict = { conflicts: ['/height'] };
  try {
    const a = heightEdits(base, main), b = heightEdits(base, branch);
    if (!a && !b) return conflict;
    // Only edited keys must be unique. Unrelated fixtures can be stacked.
    const seen = new Set();
    for (const row of bakeRows(base)) {
      const key = propKey(row);
      if (!a?.has(key) && !b?.has(key)) continue;
      if (seen.has(key)) return conflict;
      seen.add(key);
    }
    const edits = b || a, other = b ? main : branch, parts = [];
    let at = 0;
    for (const row of bakeRows(other)) {
      const key = propKey(row), edit = edits.get(key);
      if (!edit) continue;
      if (!seen.delete(key) || (row[0] !== edit.from && row[0] !== edit.to)) return conflict;
      parts.push(other.slice(at, row.index), edit.to);
      at = row.index + row[0].length;
    }
    for (const key of edits.keys()) if (seen.has(key)) return conflict; // target removed
    parts.push(other.slice(at));
    return { conflicts: [], data: Buffer.from(parts.join('')) };
  } catch { return conflict; }
}

// bake-regional-atlas writes one independent block of metro stations between the journey and bus labels.
// Keep every other label and the index of bus tiles together. A name can occur at several places.
const REGIONAL_NAMES = 'public/data/regional-names.json';
function regionalBlocks(side) {
  const bytes = typeof side === 'string' ? Buffer.from(side) : side;
  const { bounds, names, bus } = JSON.parse(bytes);
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isSafeInteger) || bounds[2] <= 0 || bounds[3] <= 0 ||
      !Array.isArray(bus) || !bus.length || !bus.every(k => typeof k === 'string' && /^(?:0|-?[1-9]\d*)_(?:0|-?[1-9]\d*)$/.test(k)) || !sorted(bus) ||
      !Array.isArray(names) || names[0]?.[1] !== 'city' || !Buffer.from(text({ bounds, names, bus })).equals(bytes)) return;
  const order = [['city', 's', 'l', 'a', 'p', 'r'], ['rail'], ['market'], ['metro'], ['bus']];
  const before = [], metro = [], after = [];
  let last = -1;
  for (const row of names) {
    if (!Array.isArray(row)) return;
    const [name, kind, x, z, lines] = row, at = order.findIndex(tags => tags.includes(kind));
    if (at < 0 || at < last || at > last + 1 || typeof name !== 'string' || !name.trim() ||
        !Number.isFinite(x) || !Number.isFinite(z) || row.length !== (kind === 'metro' ? 5 : 4)) return;
    if (kind === 'metro') {
      if (!name.endsWith('역') || !Array.isArray(lines) || !lines.length || !lines.every(i => Number.isSafeInteger(i) && i >= 0) || !sorted(lines)) return;
      metro.push(row);
    } else if (kind === 'bus') after.push(row);
    else {
      if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z)) return;
      before.push(row);
    }
    last = at;
  }
  if (after.length) return { bounds, metro, rest: [before, after, bus] };
}

function mergeRegionalNames(...sides) {
  let blocks;
  try { blocks = sides.map(regionalBlocks); } catch { return { conflicts: ['/names'] }; }
  if (blocks.some(b => !b)) return { conflicts: ['/names'] };
  const { bounds } = blocks[0], conflicts = [];
  if (blocks.some(b => text(b.bounds) !== text(bounds))) return { conflicts: ['/bounds'] };
  const metro = mergeJson(...blocks.map(b => b.metro), conflicts, '/names/metro');
  const [before, after, bus] = mergeJson(...blocks.map(b => b.rest), conflicts, '/names');
  if (conflicts.length) return { conflicts };
  return { conflicts, data: Buffer.from(text({ bounds, names: before.concat(metro, after), bus })) };
}

// scripts/north/atlas.py writes places in survey order. navigation.mjs copies
// that list before the site names. Only insertions in distinct gaps have an
// unambiguous order in both files. Never match or sort by translated name.
const NORTH = 'public/north/atlas.bin', PINS = 'public/data/peninsula.json';
function addPlaces(base, main, branch) {
  const gaps = new Map();
  const used = [0, 1].map(i => new Set(base.map(row => row[i])));
  const pointOf = row => row.slice(2, 4).map(n => Number(text(n))).join(',');
  const points = new Set(base.map(pointOf));
  for (const rows of [main, branch]) {
    let at = 0, group;
    for (const row of rows) {
      if (at < base.length && text(row) === text(base[at])) {
        at++;
        group = undefined;
        continue;
      }
      if (!Array.isArray(row) || row.length !== 5 || row[4] !== 'l' ||
          !row.slice(0, 2).every((name, i) => typeof name === 'string' && name.trim() && !used[i].has(name)) ||
          !row.slice(2, 4).every(n => isNumber(n) && Number.isFinite(Number(text(n)))) || (at && base[at - 1].length !== 5)) return;
      const point = pointOf(row);
      if (points.has(point)) return;
      points.add(point);
      used.forEach((names, i) => names.add(row[i]));
      if (!group) {
        if (gaps.has(at)) return;
        group = [];
        gaps.set(at, group);
      }
      group.push(row);
    }
    if (at !== base.length) return;
  }
  const out = [];
  for (let i = 0; i <= base.length; i++) {
    if (gaps.has(i)) for (const row of gaps.get(i)) out.push(row);
    if (i < base.length) out.push(base[i]);
  }
  return out;
}

// Force an exact round trip, including decimals in Python's compressed
// JSON and the newline in the browser's search list. Do not repair input.
function readNorth(data, packed) {
  const limit = 4 << 20;
  if (data.length > limit) return;
  let bytes = data;
  if (packed) {
    const { engine, buffer } = inflateRawSync(data, { info: true, maxOutputLength: limit });
    if (engine.bytesWritten !== data.length) return;
    bytes = buffer;
  }
  const doc = parseExact(bytes.toString());
  if (!Buffer.from(text(doc) + (packed ? '' : '\n')).equals(bytes)) return;
  if (!Array.isArray(doc.places) || !doc.places.length || !doc.places.every(row =>
    Array.isArray(row) && (row.length === 5 || (!packed && row.length === 6)))) return;
  if (packed) {
    if (doc.country !== 'KP' || !Array.isArray(doc.sites) || !Array.isArray(doc.pages) || !doc.pages.every(Array.isArray)) return;
  } else if (!Array.isArray(doc.cities) || typeof doc.outline !== 'string') return;
  return doc;
}

// A northern page is one immutable p_<hash>.bin. Keep its complete row
// (hash and cumulative end offsets) together. Two independent replacements
// are safe only if every tile is still in its original slot on all sides.
function disjointPages(base, main, branch) {
  if (base.length !== main.length || base.length !== branch.length) return;
  const seen = new Set(), owners = new Map(), pages = [];
  const integer = n => {
    const raw = text(n), value = Number(raw);
    return Number.isSafeInteger(value) && String(value) === raw;
  };
  for (const [i, page] of base.entries()) {
    if (page.length < 5 || page.length % 4 !== 1) return;
    const rows = [page, main[i], branch[i]];
    for (const row of rows) {
      const hash = row[0];
      if (row.length !== page.length || typeof hash !== 'string' || !/^[0-9a-f]{16}$/.test(hash)) return;
      if (owners.has(hash) && (owners.get(hash) !== i || text(row) !== text(page))) return;
      owners.set(hash, i);
      let from = 0;
      for (let j = 1; j < row.length; j += 4) {
        const key = row.slice(j, j + 3), end = row[j + 3];
        const offset = Number(text(end)), tile = text(key);
        if (!key.every(integer) || !integer(end) || offset <= from) return;
        from = offset;
        if (row === page) {
          if (seen.has(tile)) return;
          seen.add(tile);
        } else if (tile !== text(page.slice(j, j + 3))) return;
      }
    }
    if (main[i][0] !== page[0] && branch[i][0] !== page[0]) return;
    pages.push(main[i][0] === page[0] ? branch[i] : main[i]);
  }
  return pages;
}

function mergeNorth(file, ...sides) {
  const packed = file === NORTH, reject = path => ({ conflicts: [path] });
  let docs;
  try { docs = sides.map(data => readNorth(data, packed)); }
  catch { return reject('(unreadable northern atlas)'); }
  if (docs.some(doc => !doc)) return reject('(unknown northern atlas format)');
  const [base, main, branch] = docs;
  const fixed = doc => text(packed ? { ...doc, places: null, pages: null } : { ...doc, places: null });
  const same = fixed(base);
  if (fixed(main) !== same || fixed(branch) !== same) return reject('(other atlas fields)');
  const places = addPlaces(...docs.map(doc => doc.places));
  if (!places) return reject('/places');
  if (!packed) return { conflicts: [], data: Buffer.from(text({ ...base, places }) + '\n') };

  const [old, a, b] = docs.map(doc => text(doc.pages));
  const pages = a === old ? branch.pages : b === old || a === b ? main.pages :
    disjointPages(base.pages, main.pages, branch.pages);
  if (!pages) return reject('/pages');
  return { conflicts: [], data: deflateRawSync(text({ ...base, places, pages }), { level: 9 }) };
}

// One shared file from the bytes of its three sides.
export function mergeShared(file, ...sides) {
  if (file === BAKE) return mergeBake(...sides);
  if (file === NORTH || file === PINS) return mergeNorth(file, ...sides);
  if (file === REGIONAL_NAMES) return mergeRegionalNames(...sides);
  if (file === TABLE) return mergeTable(...sides);
  if (TERRAIN.test(file)) return mergeTerrain(...sides);
  if (file === PARK_TREES) return mergeParkTrees(...sides);
  if (file === SKYLINE) return mergeSkyline(...sides);
  const { conflicts, text } = mergeJsonText(...sides.map(String));
  return { conflicts, data: text === undefined ? undefined : Buffer.from(text) };
}

// Git can join two copies of a translation on distant lines. Compare decoded strings
// but keep the original spelling and order of the first entry. The dictionary is
// formatted with one pair per line. Other forms still pass through the full check.
export const DICTIONARY = 'public/i18n/en.json';
export function sayOnce(text) {
  const seen = new Map(), lines = [];
  let clash, previous;
  for (const line of text.split('\n')) {
    const pair = /^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")(,?)\s*$/.exec(line);
    if (pair) {
      let key, value;
      try {
        key = JSON.parse(pair[1]);
        value = JSON.parse(pair[2]);
      } catch {
        // Malformed input belongs to the dictionary check. Keep the original bytes.
        return { text, clash };
      }
      if (seen.get(key) === value) {
        if (!pair[3]) lines[previous] = lines[previous].replace(/,\s*$/, '');
        continue;
      }
      if (seen.has(key)) clash ??= key;
      seen.set(key, value);
      previous = lines.length;
    }
    lines.push(line);
  }
  return { text: lines.join('\n'), clash };
}

// Lists that many PRs add to at once. Both the merge train and scripts/merge-main.mjs settle them with mergeShared.
const LISTS = ['public/data/landmarks-meta.json', 'public/data/world-static.json', DICTIONARY, 'public/i18n/keep-ko.json', 'scripts/project-atlas/labels.json',
  REGISTRY, NORTH, PINS, BAKE, 'public/data/landmark-tree-clear.json',
  REGIONAL_NAMES, SKYLINE, 'public/chunks/manifest.json', 'public/data/arch-map/index.json', 'public/data/twin/validation.json', 'public/data/korea-atlas.json',
  'public/data/worker-tables.json', 'data/real-shops.json', 'audit/inventory.json'];
export const isSharedList = file => LISTS.includes(file) || file === TABLE || file === PARK_TREES || TERRAIN.test(file) || /^scripts\/regional-landmarks\/reusable\/[\w-]+\.json$/.test(file);

// Files that a script makes from those lists. A PR need not make them again. When a PR and main both changed a group,
// the copy of main is kept whole, so that pictures, labels and counts always belong together, and a PR of its own
// brings the group up to date (scripts/generated-files.mjs --make). `whole` files are made entirely. In `parts` files only the
// matches of the patterns are made, and the rest is written by hand and merges as usual.
const COUNT = /(?<= data-atlas-count>)\d+/g, STAMP = /atlas\.js\?v=[a-f0-9]+/g;
export const GENERATED = [
  { name: 'the landmark sheet of the project page', run: [['python3', 'scripts/project-atlas/render.py']],
    whole: ['public/project/img/landmarks.webp', 'public/project/img/landmarks-full.webp',
      ...Array.from({ length: 25 }, (_, i) => 'public/project/img/landmarks-' + i + '.webp')],
    parts: { 'public/project/atlas.js': [/const names = .*?;\n/g, /const cols = \d+;/g], 'public/project/index.html': [COUNT, STAMP], 'public/project/tour.html': [COUNT, STAMP] },
    // What the pictures are drawn from: scripts/generated-files.mjs draws them again when one of these changed
    // since the last sheet, or when `check` fails (labels, counts). Without `from` the group is cheap and always made.
    // tests/phone-ai-oracle.mjs --fresh compares the repository context with what its script builds.
    from: ['public/data/landmarks-meta.json', 'public/data/world-static.json', 'scripts/project-atlas/', 'public/models/', 'src/landmarks/'],
    check: ['tests/project-atlas.mjs', '--fresh'] },
  // Northern districts change independently of the atlas image. Refresh
  // the small catalogue without rendering the entire contact sheet.
  { name: 'the project model viewer', run: [['node', 'scripts/project-atlas/models.mjs']],
    whole: ['public/project/models.json', ...[
      'bosingak', 'botanic-greenhouse', 'cgp-gate', 'cheongwadae', 'daehanmun',
      'dmc-mbc', 'dokripmun', 'eunpyeong-hanok', 'national-museum',
      'nodeul-island', 'peace-gate', 'seokjojeon', 'seoul-forest', 'war-memorial'
    ].map(id => 'public/project/geometry/' + id + '.bin')], parts: {},
    from: ['public/data/landmarks-meta.json', 'public/data/world-static.json', 'public/north/atlas.bin',
      'public/app-ext/north-world.js', 'src/landmarks/', 'scripts/project-atlas/models.mjs', 'scripts/project-atlas/labels.json'],
    check: ['scripts/project-atlas/models.mjs', '--check'] },
  { name: 'the repository context of the phone', run: [['node', 'scripts/build-repo-context.mjs']],
    whole: ['public/data/repo-context.json'], parts: {} },
];
export const groupOf = file => GENERATED.find(group => group.whole.includes(file) || file in group.parts);

// The name a material gives its compiled shader (three's customProgramCacheKey) is told apart from the others only inside one run of the
// page: nothing keeps it between visits. Threads count its number up with every change to the shader, so two changes to one file meet
// on that line even when the rest joins. Either number names the joined shader, so main's stays and the rest merges as usual.
export const SHADER_KEY = /customProgramCacheKey = \(\) => '[\w-]+'/g;
// The three sides of a file with such names, ready for a merge by lines: [main, common ancestor, branch]. null when it has none or the
// names do not line up (one was added or removed).
export function alignShaderKeys(main, old, branch) {
  if (!SHADER_KEY.test(main)) return null;
  SHADER_KEY.lastIndex = 0;
  const sides = [main, keepParts(old, main, [SHADER_KEY]), keepParts(branch, main, [SHADER_KEY])];
  return sides.includes(null) ? null : sides;
}

// `text` with every made part replaced by the one that `from` has in the same place. null when the two do not line up.
export function keepParts(text, from, patterns) {
  for (const pattern of patterns) {
    const theirs = from.match(pattern) || [], mine = text.match(pattern) || [];
    if (!theirs.length || theirs.length !== mine.length) return null;
    let i = 0;
    text = text.replace(pattern, () => theirs[i++]);
  }
  return text;
}
