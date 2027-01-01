import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { checkApproach, checkBlock, withApproach } from './lib/landmark-block.mjs';
import { readSurfaces } from './lib/packed-surfaces.mjs';

// The ID belongs to the first tower. The other doors in a file can be
// at a different elevation. Test both surfaces of each landing deck.
const buildings = [
  // ID, sampled datum, [X, Z, height, difference from the main entrance].
  ['sokcho-dongmyeong-rise-a',11.82,[[142564,-71560,127,0]]],
  ['daejeon-seokbong-rise-a',35.24,[[38984,123557,170,0]]],
  ['daejeon-seokbong-rise-b',35.6,[[39001,123649,170,0]]],
  ['daejeon-seokbong-rise-c',34.59,[[39017,123740,170,0]]],
  ['gwangju-cheomdan-rise-b',24.3,[[-10877,260668,116,0]]],
  ['gwangju-cheomdan-rise-c',22.9,[[-11005,260854,116,0]]],
  ['gwangju-cheomdan-rise-a',24.06,[[-11002,260667,138,0]]],
  ['ulsan-taehwa-river-rise-a',11.66,[[205758,223913,182,0],[205799,223900,182,-0.77]]],
  ['sokcho-dongmyeong-101',10.95,[[142522,-71516,119,0]]],
  ['sokcho-dongmyeong-103',11.32,[[142604,-71588,130,0]]],
  ['daejeon-seokbong-101-102',33.95,[[38930,123755,170,0],[38948,123848,123,-2.49]]],
  ['daejeon-seokbong-103-104',35.6,[[38914,123664,170,0],[38893,123570,123,0]]],
  ['daejeon-seokbong-108-109',32.18,[[39034,123832,170,0],[39143,123811,123,0.03]]],
  ['daejeon-seokbong-110-111-112',33.1,[[39092,123629,170,0],[39108,123721,170,0.01],[39082,123531,123,1.8]]],
  ['gwangju-cheomdan-101-109',24.3,[[-10947,260664,116,0],[-10993,260734,116,-0.43]]],
  ['gwangju-cheomdan-103-104',24.3,[[-10823,260674,107,0],[-10864,260721,107,0]]],
  ['gwangju-cheomdan-105-106',23.98,[[-10903,260782,107,0],[-10969,260859,98,-1.08]]],
  ['gwangju-cheomdan-108',23.31,[[-10994,260791,116,0]]],
];
const ids = buildings.map(row => row[0]);
const read = key => JSON.parse(readFileSync('public/'+key+'.json'));
const world = read('data/world-static'), meta = read('data/landmarks-meta');
const en = read('i18n/en');
const { origin } = read('chunks/manifest');
const X = lon => (lon-origin.lon)*origin.kx, Z = lat => (origin.lat-lat)*origin.kz;
let towers = 0;
for (const [i,[id,datum,units]] of buildings.entries()) {
  const [first] = units;
  const found = world.heroLandmarks.filter(t => t.id === id);
  assert.equal(found.length,1,id);
  const [site] = found, shape = meta.meta.find(t => t.id === id);
  const far = meta.farShapes[id];
  assert.ok(site.groundsByOutline && shape.approxDims && shape.approxFacade);
  assert.equal(!!site.preserveRelief, i >= 8, id);
  assert.ok(en[site.name] && !/[가-힣]/.test(en[site.name]),id);
  assert.equal(world.landmarkDemY[id],datum);
  assert.equal(site.h,first[2]);
  assert.equal(far.length,3*units.length);
  assert.deepEqual(meta.skyline.walls[id],units.flatMap(()=>[2,10,0]),id);
  assert.ok(Math.hypot(X(site.lon)-first[0],Z(site.lat)-first[1])<.01,id);
  const bounds = heroLandmarkExclusion(site,X,Z);
  const ray = await readSurfaces(id);
  for (const [j,[x,z,h,diff]] of units.entries()) {
    const u = x-first[0], v = z-first[1];
    // The eastern tower in Ulsan uses an empty site beside the old
    // tile. It does not need a second terrain suppression polygon.
    if (!(i===7 && j===1)) assert.ok(inHeroLandmarkExclusion(bounds,x,z),id+' '+j);
    const cap = far[3*j+2];
    assert.ok(Math.hypot(cap[1]-u,cap[3]-v)<.02,id+' skyline');
    assert.ok(Math.abs(cap[2]+cap[8]-h-diff)<.001,id+' cap');
    assert.ok(shape.coll.some(t => Math.abs(t.h-h-diff+10)<.001),id+' wall');
    for (const low of [false,true]) {
      const hit = ray(u,h+diff+12,v,0,-1,0,low);
      assert.ok(Math.abs(hit-12)<.06,id+' roof '+j+' '+hit);
    }
    towers++;
  }
  // These are real buildings in the courtyards, outside the new towers.
  for (const [u,v] of [[39092,123569],[-10982,260682]]) {
    assert.ok(!inHeroLandmarkExclusion(bounds,u,v),id+' neighbour');
  }
  for (const t of shape.coll) for (const p of t.pts)
    assert.ok(Math.hypot(...p)<shape.r,id+' radius');
  const file = readFileSync('public/'+shape.glb);
  const { issues } = await validateBytes(file);
  assert.equal(issues.numErrors + issues.numWarnings,0,id);
  const stat = inspectGlb(file);
  assert.equal(stat.drawCalls,3,id);
  assert.ok(stat.tris<6500 && file.length<320000,id);
  assert.deepEqual(stat.textures.map(t => [t.w,t.h]),[[256,256],[128,256]]);
}
assert.equal(towers,27);

// X moves first through the 10 m grids. Heights are decimetres.
// Keep both Sokcho profiles where the harbour roads change the datum.
const paths = [
  [0,[142570,-71580,3,2],[16.81,-17.49],[13.05,-14.21],[[11.8168,[126,119,117,122,112,106]], [6.0904,[66,61,57,63,58,54]]]],
  [1,[38990,123550,3,2],[21.83,-1.77],[17.04,-3.14],[[35.2361,[352,352,352,353,353,353]]]],
  [2,[39010,123640,3,2],[21.86,-2.34],[17.07,-3.71],[[35.6,Array(6).fill(356)]]],
  [3,[39030,123730,2,2],[21.73,-2.08],[16.94,-3.44],[[34.5842,[349,349,344,344]]]],
  [4,[-10870,260670,2,2],[13.66,8.5],[10.15,4.97],[[24.3,Array(4).fill(243)]]],
  [5,[-11000,260840,2,2],[9.97,-8.09],[6.12,-4.93],[[22.9,Array(4).fill(229)]]],
  [6,[-11000,260650,3,2],[12.74,-11.9],[9.09,-8.51],[[24.0641,[240,241,242,240,241,242]]]],
  [7,[205740,223880,3,3],[-8.43,-25.19],[-6.92,-20.44],[[11.6591,[120,117,114,120,117,114,121,117,114]]]],
  [7,[205750,223890,7,5],[48.55,10.73],[47.04,5.99],[[11.6591,[117,114,112,110,109,108,104,117,114,112,110,110,109,106,117,114,112,110,110,110,107,117,114,112,110,110,110,108,117,114,111,110,110,110,109]]]],
  [7,[205750,223890,3,6],[7.68,25.62],[6.17,20.88],[[11.6591,[117,114,112,117,114,112,117,114,112,117,114,112,117,114,111,116,111,110]]]],
  [7,[205750,223870,6,4],[33.76,-35.77],[35.27,-31.03],[[11.6591,[114,111,109,108,106,104,117,114,112,110,108,107,117,114,112,110,109,108,117,114,112,110,110,109]]]],
  [8,[142510,-71510,2,2],[-6.17,14.92],[-4.75,10.15],[[10.9453,[117,110,110,103]], [7.7667,[84,76,83,75]]]],
  [9,[142580,-71590,3,3],[-14.74,5.9],[-11.37,9.57],[[11.3229,[129,125,121,119,117,113,112,106,102]], [5.5027,[64,60,57,61,57,53,58,54,51]]]],
  [9,[142580,-71580,3,4],[-17.7,28.1],[-15.5,23.8],[[11.3229,[119,117,113,112,106,102,105,97,95,98,91,89]], [5.5027,[61,57,53,58,54,51,56,52,49,53,51,47]]]],
  [9,[142580,-71600,5,5],[-15.5,23.8],[8.8,-4.2],[[11.3229,[135,132,129,124,120,129,125,121,115,111,119,117,113,108,103,112,106,102,101,99,105,97,95,95,93]], [5.5027,[69,65,61,58,55,64,60,57,55,52,61,57,53,51,49,58,54,51,48,46,56,52,49,46,44]]]],
  [9,[142590,-71610,6,5],[8.8,-4.2],[27.59,-17.4],[[11.3229,[138,136,132,127,121,115,132,129,124,120,113,103,125,121,115,111,104,95,117,113,108,103,96,90,106,102,101,99,95,89]], [5.5027,[69,66,62,59,57,56,65,61,58,55,53,52,60,57,55,52,50,48,57,53,51,49,47,46,54,51,48,46,45,43]]]],
  [9,[142590,-71580,4,4],[7,33],[7,17.6],[[11.3229,[117,113,108,103,106,102,101,99,97,95,95,93,91,89,90,88]], [5.5027,[57,53,51,49,54,51,48,46,52,49,46,44,51,47,45,42]]]],
  [10,[38930,123740,3,2],[13.43,-10.89],[9.38,-7.99],[[33.9473,[344,344,344,338,338,338]]]],
  [10,[38930,123740,3,11],[14.47,76.73],[17.55,80.64],[[33.9473,[344,344,344,338,338,338,331,330,330,323,323,323,316,316,317,311,312,314,311,314,315,315,314,314,315,314,314,316,314,314,317,315,315]]]],
  [11,[38920,123650,2,2],[13.84,-11.15],[9.79,-8.25],[[35.6,Array(4).fill(356)]]],
  [11,[38900,123580,4,9],[-9.63,-77.19],[-12.75,-81.07],[[35.6,Array(36).fill(356)]]],
  [12,[39050,123820,2,3],[23.06,-1.13],[18.27,-2.5],[[32.1841,[318,319,322,323,326,327]]]],
  [12,[39050,123790,11,5],[106.12,-36.94],[109.21,-33.03],[[32.1841,[304,309,311,311,311,315,320,322,324,324,324,302,307,310,310,310,312,314,318,321,322,322,308,314,316,316,316,316,317,319,322,322,322,318,319,320,321,322,322,322,322,323,323,324,322,323,324,325,325,325,325,325,325,325,326]]]],
  [13,[39070,123630,3,2],[-14.74,10.22],[-10.67,7.35],[[33.0989,[342,327,321,341,336,330]]]],
  [13,[39080,123630,3,12],[2.81,101.71],[6.87,98.84],[[33.0989,[327,321,324,336,330,331,336,334,331,336,334,331,336,334,331,336,334,331,336,334,331,336,334,331,336,334,331,335,333,331,334,333,331,333,332,331]]]],
  [13,[39060,123520,4,13],[-26.16,-103.76],[-23.08,-99.84],[[33.0989,[348,348,348,348,349,349,349,348,350,350,349,349,351,350,349,349,352,351,350,349,352,351,350,349,353,352,351,349,352,350,348,347,351,348,346,344,349,346,337,335,348,344,327,323,347,342,327,321,346,341,336,330]]]],
  [14,[-10940,260670,2,2],[13.19,14.37],[9.6,10.92],[[24.3,Array(4).fill(243)]]],
  [14,[-10990,260670,7,10],[-29.79,86.57],[-33.37,83.1],[[24.3,[241,242,242,243,243,243,243,241,242,242,243,243,243,243,241,242,242,243,243,243,243,240,242,242,243,243,243,243,239,241,242,243,243,243,243,238,241,242,243,243,243,243,238,240,241,243,243,243,243,237,239,241,243,243,243,243,236,239,241,243,243,243,243,236,238,241,243,243,243,243]]]],
  [15,[-10850,260680,2,3],[-24.04,16.29],[-20.55,12.75],[[24.3,Array(6).fill(243)]]],
  [15,[-10900,260680,7,8],[-68.53,68.61],[-69.31,63.69],[[24.3,Array(56).fill(243)]]],
  [16,[-10940,260780,2,2],[-31.6,-1.49],[-30.05,3.24],[[23.9777,[241,241,239,239]]]],
  [16,[-10970,260780,5,10],[-65.6,87.67],[-65.68,82.69],[[23.9777,[239,241,241,241,241,237,239,239,239,239,236,237,237,237,237,234,235,235,235,235,232,232,232,232,232,230,231,231,231,231,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229,229]]]],
  [17,[-10990,260800,2,2],[12.35,17.07],[9.16,13.25],[[23.3102,[233,234,232,233]]]],
];
for (const [slot,grid,from,to,profiles] of paths)
  await checkApproach(ids[slot],grid,from,to,profiles);

// The lane and its side spur in Sokcho are public. Test the width
// including both approach curves and the ceiling at the crossing.
for (const index of [13,14,15,16]) {
  const [n,grid,start,end,profiles] = paths[index];
  assert.equal(ids[n],'sokcho-dongmyeong-103');
  await withApproach(ids[n],grid,({ load,coll,world,ray }) => {
    for (const [base,samples] of profiles) {
      load(samples,base);
      for (let j=0;j<=80;j++) {
        const [u,v] = start.map((x,k)=>x+(end[k]-x)*j/80);
        const [x,z] = world(u,v);
        assert.ok(!coll.push({x,z},1.3,base+.45),'Lane width '+index);
      }
      if (index===14) {
        const [x,z] = world(6,-.97);
        for (const low of [true,false]) {
          assert.ok(Math.abs(1+ray(6,1,-.97,0,1,0,low)-10.61)<.025,'Soffit');
          // Both rows of flush lights continue past the bend. Their
          // covers project about 4 cm below the centre of the deck.
          for (const [u,v] of [[-7.46,11.78],[-4.71,14.16],[17.01,-12.19],[19.1,-9.21]])
            assert.ok(Math.abs(1+ray(u,1,v,0,1,0,low)-10.566)<.012,'Lane lights');
        }
        assert.ok(coll.push({x,z},.27,base+11.3),'Missing wall above the lane');
      }
    }
  });
}

await checkBlock(ids[0],ids,{close:68000,standard:30000,bytes:3300000,trees:0});
console.log('[PASS] Four regional skylines, 27 towers, doors, decks and port lane');
