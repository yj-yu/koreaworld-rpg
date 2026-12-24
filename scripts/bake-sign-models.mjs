#!/usr/bin/env node
// Landmark models that the streamer does not know from world-static.json, as [x, z, radius] in metres, for look.models in
// public/data/sign-brands.json. Boards on their walls follow the model, not the rule for plain office glass (src/signs.js).
// Run again after adding landmark models: node scripts/bake-sign-models.mjs
import fs from 'node:fs';
import { SEOUL_ORIGIN as O } from '../src/districts.js';

const data = name => new URL('../public/data/' + name, import.meta.url), json = name => JSON.parse(fs.readFileSync(data(name), 'utf8'));
const known = new Set(json('world-static.json').heroLandmarks.map(l => l.id));
const models = json('landmarks-meta.json').meta.filter(m => m.glb && m.lat && !known.has(m.id))
  .flatMap(m => [Math.round((m.lon - O.lon) * O.kx), Math.round((O.lat - m.lat) * O.kz), Math.ceil(Math.min(m.r || 20, 60))]);
const file = data('sign-brands.json'), all = JSON.parse(fs.readFileSync(file, 'utf8'));
all.look.models = models;
fs.writeFileSync(file, JSON.stringify(all) + '\n');
console.log(models.length / 3 + ' models');
