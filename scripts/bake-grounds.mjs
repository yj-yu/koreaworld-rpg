#!/usr/bin/env node
// Reads the sports grounds outside Seoul from the models that already stand in the game: where the pitch, the diamond or the track lies, how high, and where the
// stands have seats. Writes public/data/grounds/grounds.json and the rows of public/grounds/list.js. --check: only says whether both are up to date.
// What is played where: data/grounds.json. Nothing here is measured outside the models; home plates were read by eye from their top view (within half a metre).
import fs from 'node:fs';
import { seatsOf, trackLine } from './grounds/stands.mjs';
import { findPitch, levelAt } from './grounds/pitch.mjs';
import { layers, triangles } from './grounds/top-view.mjs';

const CHECK = process.argv.includes('--check');
const DATA = 'public/data/grounds/grounds.json';
const LIST = 'public/grounds/list.js';
const MARGIN = 90; // metres from the outer wall at which the life inside is prepared
const { grounds } = JSON.parse(fs.readFileSync('data/grounds.json', 'utf8'));
const heroes = new Map(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.map(h => [h.id, h]));
const metas = new Map(JSON.parse(fs.readFileSync('public/data/landmarks-meta.json', 'utf8')).meta.map(m => [m.id, m]));
const cm = v => Math.round(v * 100) / 100;

const rows = [];
const places = [];
for (const [id, kind, use, given] of grounds) {
  const meta = metas.get(id);
  const hero = heroes.get(id) || meta;
  const model = await triangles(`public/${meta.glb}`);
  const row = { id, name: hero.name, kind, use };
  if (kind === 'baseball') {
    const { home, mound } = given;
    const far = Math.hypot(mound[0] - home[0], mound[1] - home[1]);
    row.dir = cm(Math.atan2(mound[1] - home[1], mound[0] - home[0]) * 180 / Math.PI);
    row.at = [home[0], levelAt(model, home[0] + (mound[0] - home[0]) / far * 32, home[1] + (mound[1] - home[1]) / far * 32), home[1]].map(cm);
  } else if (kind === 'velodrome') {
    const { centre, line } = trackLine(layers(model, 130, 1));
    row.at = centre.map(cm);
    row.line = line.map(p => p.map(cm));
  } else {
    const pitch = findPitch(model, given);
    row.at = [pitch.x, levelAt(model, pitch.x, pitch.z), pitch.z].map(cm);
    row.dir = cm(pitch.dir);
    row.track = pitch.track;
  }
  row.seats = seatsOf(layers(model, 170, 2), row, model, { ...hero, ...meta }).flat().map(v => Math.round(v * 10));
  rows.push(row);
  places.push(`  ['ground-${id}', ${+hero.lat.toFixed(6)}, ${+hero.lon.toFixed(6)}, ${Math.round((meta.r ?? 120) + MARGIN)}, ground('${id}')],`);
  if (!CHECK) console.log(id, row.at, row.dir ?? '', 'track', row.track ?? '', 'seats', row.seats.length / 3);
}

function save(file, text) {
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  if (CHECK) { console.error(`${file} is out of date: node scripts/bake-grounds.mjs`); process.exitCode = 1; } else fs.writeFileSync(file, text);
}
const note = 'Built by scripts/bake-grounds.mjs from the models in public/models/heroes. at: middle of the pitch, home plate or middle of the track, dir: heading of the long side or of the line from home plate to the mound (degrees from x to z), line: x, y, z in metres in the frame of the model, seats the same in decimetres. Seats are a sample. Matches are a model, see public/grounds/calendar.js.';
save(DATA, `{"version":1,"note":${JSON.stringify(note)},"grounds":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`);
save(LIST, `// The sports grounds outside Seoul: [id, latitude, longitude, metres at which its life wakes, loader]. All that the rest of the game loads of them.
// Written by scripts/bake-grounds.mjs from data/grounds.json and the places of the models.
const ground = id => () => import('./site.js').then(m => m.open(id));
export const GROUNDS = [
${places.join('\n')}
];
`);
