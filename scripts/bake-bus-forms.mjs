#!/usr/bin/env node
// 노선 종류별 버스 모델(광역, 2층, 마을)과 경찰 버스를 한 대에 한 파일로 굽는다: public/models/bus-forms/<이름>.fmb
// 파일마다 near(25 m 안), std(60 m 안), far 세 형상이 들어 있고, 그 노선이 다가올 때만 받는다(public/traffic-ext/bus-forms.js).
import fs from 'node:fs';
import { setFleetSpecs } from '../src/fleet/specs.js';
import { createPacker } from './lib/fleet-bake/packer.js';
import { setFleetDetails } from './lib/fleet-bake/details.js';

setFleetSpecs(JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8')).fleetSpecs);
setFleetDetails(JSON.parse(fs.readFileSync('scripts/lib/fleet-bake/fleet-details.json', 'utf8')));
const FM = await import('./lib/fleet-bake/models.js'), dir = process.env.OUT || 'public/models/bus-forms';
fs.mkdirSync(dir, { recursive: true });
for (const form of process.argv.slice(2).length ? process.argv.slice(2) : ['metro', 'double', 'village', 'police']) {
  const P = createPacker(), models = {};
  for (const [name, level] of [['near', ''], ['std', '~std'], ['far', '~far']]) {
    const g = FM.parkedGeometry('shuttle', form, level); models[name] = P.addGeo(g);
    console.log(`${form} ${name}: ${g.attributes.position.count / 3} triangles`);
  }
  const bin = P.serialize(models); fs.writeFileSync(`${dir}/${form}.fmb`, bin); console.log(`${form}.fmb ${(bin.length / 1024).toFixed(0)} KB`);
}
