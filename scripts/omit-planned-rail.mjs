// Reapply the OSM source exclusion to the shipped tiles without a new
// Overture download. node scripts/omit-planned-rail.mjs [--write].
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { proposedPiece, mastMarks, plannedMast } from './lib/rail-proposal.mjs';

const write = process.argv.includes('--write'), read = path => JSON.parse(fs.readFileSync(path));
const index = 'public/data/railways.json', files = [], pack = read(index);
const marks = [[], []], omit = new Set();
let tracks = 0, posts = 0;
function visit(file, regional) {
  const tile = read(file);
  const group = key => regional ? [tile[key]] : Object.values(tile[key]);
  for (const rows of group('t')) for (const row of rows) {
    if (!proposedPiece(row)) continue;
    omit.add(row);
    marks[+regional].push(...mastMarks(row));
    tracks++;
  }
  files.push({ file, tile, regional });
}

// The selected 4 and 16 km tiles cover both source ways and the
// 2.6 m offsets of their masts. Do not use road status or
// track heights as identifiers. Both can change after a survey.
for (let i = 0; i < pack.s.length; i += 2) {
  const x = pack.s[i], z = pack.s[i + 1];
  if (x >= -2 && x < 0 && z >= -1 && z <= 3)
    visit('public/rail/s_' + x + '_' + z + '.json', false);
}
for (const z of [-1, 0]) visit('public/korea/rw_-1_' + z + '.json', true);

const updates = new Map();
for (const { file, tile, regional } of files) {
  let change = false;
  for (const key of ['t', 'm']) {
    const group = regional ? { [key]: tile[key] } : tile[key];
    for (const [cell, rows] of Object.entries(group)) {
      const keep = rows.filter(row => key === 't' ? !omit.has(row) : !plannedMast(marks[+regional], row, regional));
      if (keep.length === rows.length) continue;
      change = true;
      if (key === 'm') posts += rows.length - keep.length;
      if (regional) tile[key] = keep;
      else if (keep.length) group[cell] = keep;
      else delete group[cell];
    }
  }
  if (!change) continue;
  if (!regional && !Object.values(tile).some(group => Object.keys(group).length)) {
    assert.equal(file, 'public/rail/s_-1_-1.json');
    for (let i = 0; i < pack.s.length; i += 2)
      if (pack.s[i] === -1 && pack.s[i + 1] === -1) pack.s.splice(i, 2);
    updates.set(index, pack);
    updates.set(file, null);
  } else updates.set(file, tile);
}
console.log('Susaek to Gwangmyeong proposal:', { tracks, posts, files: updates.size });
if (write) {
  for (const [file, tile] of updates)
    if (tile) fs.writeFileSync(file, JSON.stringify(tile));
    else fs.unlinkSync(file);
} else assert.equal(updates.size, 0, 'run with --write to omit planned lines');
