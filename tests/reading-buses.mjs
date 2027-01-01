import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { revisedLibraries } from '../scripts/journey/library-revisions.mjs';
import { busLibraries, source } from '../scripts/journey/reading-buses.mjs';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { districts } from '../public/journey/library-bus-index.js';
import { pins } from '../public/journey/reading-bus-pins.js';
import { libraryConnections } from '../public/journey/reading-bus.js';
import { libraryRows } from '../public/journey/reading-catalog.js';
import { filterConnections } from '../public/journey/connection-core.js';

const read = file=>JSON.parse(readFileSync(file));
const position = {x:0,z:0};
const display = text=>text;

test('the optional pin index is current and does not copy route details',()=>{
  const bytes = readFileSync('public/journey/reading-bus-pins.js');
  assert.equal(bytes.toString().replaceAll('\r\n','\n'),source(busLibraries()));
  assert.ok(gzipSync(bytes).length<4096);
  assert.deepEqual(pins('unknown'),[]);
});

test('every served library keeps only its own buses and reachable terminals',()=>{
  let served = 0, rural = 0, pairs = 0, both = 0;
  for (const [region,,url] of libraryAreas) {
    const rows = libraryRows(read(url),region,position,display);
    const seen = new Set();
    for (const [x,z,id] of pins(region)) {
      const matches = rows.filter(row=>row.x===x && row.z===z);
      assert.equal(matches.length,1);
      const [row] = matches;
      assert.ok(!seen.has(row));
      seen.add(row);
      const [area,,file] = districts.find(entry=>entry[1]===id);
      const pack = read(file);
      assert.equal(area,region===row.area.name ? region : region+' '+row.area.name);
      const data = libraryConnections(pack,area,row,position,display);
      const index = pack.sites.findIndex(([name,a,b])=>a===x && b===z && name===row.name);
      const expected = pack.rows.filter(leg=>leg[1]===index);
      assert.ok(expected.length);
      assert.deepEqual(new Set(data.terms.map(t=>t.id)),new Set(expected.map(leg=>leg[0])));
      assert.equal(data.pairs.flatMap(p=>p.legs.flat()).length,expected.length);
      assert.ok(data.pairs.every(p=>p.site.name===row.name && p.site.x===x && p.site.z===z));
      if (filterConnections(data.pairs,{day:1,both:true}).length) both++;
      if (area.endsWith('군')) rural++;
      pairs+=data.pairs.length;
      served++;
    }
  }
  assert.ok(served>0 && rural>0 && both>0);
  console.log({served,rural,pairs,both});
});

test('renamed or moved libraries never fall back to another route in the district',()=>{
  const [area,,file] = districts.find(([name])=>name.endsWith('순천시'));
  const pack = read(file);
  const [name,x,z] = pack.sites[0];
  for (const row of [{name:name+' 별관',x,z},{name,x:x+1,z}]) {
    assert.throws(()=>libraryConnections(pack,area,row,position,display),/no longer served/);
  }
});

test('reviewed changes regenerate both directions at the new map pin only',()=>{
  const register = read('data/places/portal-regions.json').groups.library.rows;
  const packs = districts.map(([area,id,url])=>({area,id,data:read(url)}));
  const sites = packs.flatMap(({data})=>data.sites);
  const candidates = [], uniqueRoutes = new Set();
  const tuples = [
    [2151,2124,'순천시',4,5],
    [216,2115,'남구',2,4],
    [219,2132,'북구',3,9],
    [217,2123,'광산구',3,14],
    [2149,2121,'보성군',4,8],
  ];
  function point(i,area) {
    const [name,lat,lon] = register[i];
    const [x,z] = xz(lon,lat).map(Math.round);
    candidates.push({name,x,z,area});
    return [name,x,z,'library'];
  }
  for (const [before,after,county,pairs,legs] of tuples) {
    const area = '전남광주 '+county;
    const {id,data} = packs.find(p=>p.area===area);
    const previous = point(before,area), current = point(after,area);
    assert.equal(sites.filter(s=>s[0]===previous[0]).length,0);
    assert.equal(sites.filter(s=>s[0]===current[0]).length,1);
    const i = data.sites.findIndex(s=>s[0]===current[0]);
    assert.deepEqual(data.sites[i],current);
    const index = pins('전남광주').filter(([x,z])=>x===current[1] && z===current[2]);
    assert.deepEqual(index,[[current[1],current[2],id]]);
    const rows = data.rows.filter(r=>r[1]===i);
    assert.equal(rows.length,legs);
    assert.equal(new Set(rows.map(r=>r[0])).size,pairs);
    assert.equal(new Set(rows.map(r=>r[2])).size,2);
    for (const row of rows) {
      const [,,est,key] = data.lines[row[3]];
      assert.equal(est,0);
      uniqueRoutes.add(key);
    }
  }
  assert.equal(uniqueRoutes.size,20);
  const {retired,current} = revisedLibraries(candidates);
  assert.deepEqual([...retired],candidates.filter((_,i)=>i%2===0));
  assert.deepEqual([...current],candidates.filter((_,i)=>i%2===1));
  const first = candidates[1];
  for (const change of [{x:first.x+1},{name:first.name+' 분관'},{area:'전남광주 서구'}]) {
    assert.throws(()=>revisedLibraries(candidates.map(p=>p===first?{...p,...change}:p)),/Review library/);
  }
  assert.throws(()=>revisedLibraries([...candidates,first]),/Review library/);
});

test('the crossed Wonsinheung pin cannot advertise a transfer at Noeun',()=>{
  const wrong = ([x,z]) => x===30214 && z===131409;
  assert.equal((busLibraries().get('대전') ?? []).some(wrong),false);
  assert.equal(pins('대전').some(wrong),false);
});
