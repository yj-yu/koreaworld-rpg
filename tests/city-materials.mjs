// Fragment hook costs are source-level bounds, not counts of machine instructions.
import '../scripts/patches/wet-pavement.mjs';
import '../scripts/patches/vegetation.mjs';
import { prepareLandmarkMaterial, softenHighlights } from '../src/surface-highlights.js';
import { MeshStandardMaterial, ShaderLib } from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sh = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url)));
const src = ['wall', 'px', 'hlod', 'road'].map(k => JSON.stringify(sh[k])).join('\n');
const count = re => src.match(re)?.length || 0;
// Each window shader has one conditional lookup into the live panorama.
const localReads = count(/\btextureLod\(panorama,/g);
assert.equal(localReads, 2);
assert.ok(count(/\btexture(?:Grad|Lod)?\(/g) - localReads <= 8);
assert.ok(count(/\b(?:pow|exp)\(/g) <= 3);
assert.ok(count(/\bfwidth\(/g) <= 11);

const mix = (a, b, f) => a + (b - a) * f;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = x => x - Math.floor(x);
const mean = values => values.reduce((a, v) => a + v, 0) / values.length;
const sample = f => Array.from({ length: 1024 }, (_, i) => f((i + .5) / 1024));
const variance = values => { const m = mean(values); return mean(values.map(x => (x - m) ** 2)); };

// Exercise the scalar terrain expressions from the renderer. The parking
// surface mask must survive distance fading. Only grain fades with distance.
{
  const terrain = sh.terrain[1], rough = sh.terrain[2];
  assert.ok(terrain.includes('lotAsphalt=tAs;') && terrain.includes('lotGroove=paving*'));
  // Stone joints must flatten puddles even after the fine grain texture
  // has faded. Read the field mask from the actual terrain hook.
  const field = terrain.match(/float lotStone=([^;]+);/)[1];
  const stone = new Function('S','tU','tAs','tN','uFw','return '+field);
  assert.equal(stone(smooth,1,0,{y:1},.18),1);
  assert.equal(stone(smooth,1,1,{y:1},.18),0);
  assert.equal(stone(smooth,0,0,{y:1},.18),0);
  assert.equal(stone(smooth,1,0,{y:.6},.18),0);
  assert.equal(stone(smooth,1,0,{y:1},1.5),0);
  assert.ok(terrain.includes('lotGroove=max(lotGroove,lotStone*mortar)'));
  assert.ok(rough.includes('wetGround,uWet),.55,trSn),mix(.45,.18,uNight),wM)'));
  const expr = rough.slice(rough.indexOf('float lotPool='), rough.indexOf('roughnessFactor='));
  const response = new Function('S', 'mix', 'max', 'tMs', 'tMi', 'lotGroove', 'lotAsphalt', 'tU', 'gM', 'tRk',
    expr.replaceAll('float ', 'const ') + 'return wetGround;');
  const wet = (noise, asphalt, gap = 0, urban = 1, rock = 0) =>
    response(smooth, mix, Math.max, noise, noise, gap, asphalt, urban, rock, rock);
  for (const n of sample(x => x)) {
    assert.ok(.38 <= wet(n, 1) && wet(n, 1) < wet(n, 0) && wet(n, 0) <= .70);
    assert.equal(wet(n, 0, 1), wet(0, 0));
    assert.equal(wet(n, 0, 0, 0), .28);
    assert.equal(wet(n, 0, 0, 1, 1), .22);
  }
  assert.ok(wet(0, 0) - wet(1, 0) > .15);
  assert.ok(wet(0, 1) - wet(1, 1) > .12);
  const walk = sh.road[1][1];
  assert.ok(walk.includes('if(isWalk>.5)rdPud*=') && walk.includes('walkHeight='));
  assert.ok(walk.includes('float rdDrain=gtr*(.26+.08*mac)'));
  assert.ok(walk.includes('S(.50,.70,mac+rdPud)'));
  // Co-located road ends can carry unrelated station coordinates.
  // Near lights must agree there, and a drain must end inside the ribbon.
  const roadField = name => walk.match(new RegExp('float '+name+'=([^;]+);'))[1];
  const blend = new Function('S','uTrace','distanceToEye','NUM_SPOT_LIGHTS','return '+roadField('stationMix'));
  const drain = new Function('S','inset','return '+roadField('trough'));
  assert.ok(walk.includes('rdSpill=mix(ambient,estimate,stationMix);'));
  assert.equal(blend(smooth,2,10,0),0);
  assert.equal(blend(smooth,2,100,0),1);
  assert.equal(blend(smooth,1,10,0),1);
  // With the lamp map on, no road piece paints lamp pools of its own within the reach of the map.
  for (const quality of [0,1,2]) assert.deepEqual([10,100,290,440].map(d=>blend(smooth,quality,d,1)),[0,0,0,1]);
  assert.equal(drain(smooth,0),0);
  assert.equal(drain(smooth,.17),1);
  assert.equal(drain(smooth,.5),0);
  const roadPool = (macro, wheel, gutter) => smooth(.50, .70,
    macro + wheel * .23 + gutter * (.26 + .08 * macro));
  assert.equal(roadPool(.42, 0, 0), 0, 'the road crown keeps a textured rain film');
  assert.ok(roadPool(.42, 1, 0) > .8, 'wheel depressions retain standing water');
  assert.equal(roadPool(.42, 0, 1), 1, 'curb gutters retain standing water');
  assert.ok(sh.road[3][1].includes('dFdx(stHeight)'));
}

// Embedded lane masks and independent crosswalk meshes should wear alike.
// Keep road signs legible even at a fully chipped sample. Fade before minification.
{
  const code = sh.road[1][1];
  assert.ok(code.includes('lanePaint=anyP;stRoad*=1.-anyP;'));
  assert.ok(code.includes('pathEdge=pe-(pn*.9-.12);if(pathEdge<0.)discard;'));
  assert.ok(code.includes('edge*(1.-rdSn)*(1.-S(.05,.13,rdFw))'));
  const coatingStart = code.indexOf('if(uTrace>1.5',code.indexOf('float coat=0.'));
  assert.ok(coatingStart>0);
  const extract = name => code.slice(coatingStart).match(new RegExp('(?:^| )'+name+'=([^;]+);','m'))[1];
  const coating = new Function('S','max','lanePaint','decal','rdSn','rdFw','return '+extract('coat'));
  const chips = new Function('S','mix','pits','fade','return '+extract('chips'));
  for (const [lane,crossing] of [[1,0],[0,1]]) {
    assert.equal(coating(smooth,Math.max,lane,crossing,0,.004),1);
    assert.equal(coating(smooth,Math.max,lane,crossing,1,.004),0);
    assert.equal(coating(smooth,Math.max,lane,crossing,0,.14),0);
  }
  assert.equal(coating(smooth,Math.max,0,0,0,.004),0);
  assert.equal(chips(smooth,mix,.5,1),0);
  assert.ok(chips(smooth,mix,.9,1)<.81);
  assert.ok(chips(smooth,mix,.9,0)<chips(smooth,mix,.9,1));
}

// Sample the baked response, including the boundaries between puddles,
// wet asphalt and rough paving. A wet pavement must retain its grain.
{
  const rough = sh.road[2][1];
  const film = rough.match(/rdFilm=mix\(([.\d]+),([.\d]+),rdPud\)/);
  const paving = Number(rough.match(/mix\(([.\d]+),rdFilm,stRoad\),uWet\)/)?.[1]);
  assert.ok(film && paving >= .55 && paving < .82);
  const wet = Number(film[1]), pool = Number(film[2]);
  // Evaluate the baked Fresnel term at both ends of the roughness range.
  const response = sh.road[3][1].match(/rdFresnel=(\.02037[^;]+);/)[1];
  const water = new Function('g', 'roughnessFactor', 'return ' + response);
  assert.ok(Math.abs(water(0, pool) - ((1.333 - 1) / (1.333 + 1)) ** 2) < .0001);
  for (let i = 0; i < 128; i++) {
    const g = i / 128, next = (i + 1) / 128;
    assert.ok(water(g, pool) <= water(next, pool) && water(next, pool) <= 1);
    assert.ok(water(g, wet) <= water(g, pool) && water(g, wet) > 0);
  }
  assert.ok(sh.road[6][1].includes('rdWater*rdFresnel') && sh.road[5][1].includes('rdWater*rdFresnel'));
  assert.ok(pool >= .25 && pool < wet && wet < paving);
  assert.ok(wet >= .58, 'ordinary wet asphalt must not become a mirror');
  assert.ok(sh.ui.mats.glass.mt <= .05 && sh.ui.mats.glass.r >= .28);
  for (const [key, mask] of [['wall','wWm'], ['px','gPm'], ['shop','shG']]) {
    const value = (index) => Number(sh[key][index][1].match(new RegExp(',([.0-9]+)[^,]*,' + mask + '[)]'))?.[1]);
    assert.ok(value(2) >= (key === 'shop' ? .28 : .18) && value(3) <= .05, key + ' pane response');
  }
  const shader = { fragmentShader: ShaderLib.standard.fragmentShader };
  softenHighlights(shader, 'road');
  const src = shader.fragmentShader;
  const start = src.indexOf('vec3 glint ='), end = src.indexOf('}', start);
  assert.ok(start > src.indexOf('#include <lights_fragment_end>') && end < src.indexOf('vec3 outgoingLight'));
  const knee = src.slice(start, end);
  assert.ok(knee.includes('directSpecular *= gain') && knee.includes('indirectSpecular *= gain'));
  assert.doesNotMatch(knee, /Diffuse|emissive/i);
  for (const name of ['Jonggak_Glazing', 'CurtainWall']) {
    const pane = new MeshStandardMaterial({ name, roughness: .25, metalness: .49 });
    prepareLandmarkMaterial(pane);
    assert.equal(pane.metalness, .04);
    assert.equal(pane.roughness, .25);
    const materialShader = { fragmentShader: ShaderLib.standard.fragmentShader };
    pane.onBeforeCompile(materialShader);
    assert.ok(materialShader.fragmentShader.includes('directSpecular *= gain'));
    assert.notEqual(materialShader.fragmentShader, shader.fragmentShader);
  }
  const stone = new MeshStandardMaterial({ name: 'DressedGranite', roughness: .84, metalness: .02 });
  prepareLandmarkMaterial(stone);
  assert.equal(stone.onBeforeCompile, MeshStandardMaterial.prototype.onBeforeCompile);
}

// On a vertical pane the reflected upward component equals minus the eye vector's y.
for (const [hook, eye] of [['wall', 'wEye'], ['px', 'gEye']]) {
  assert.ok(sh[hook][1][1].includes('(.62+.56*S(-.16,.4,-' + eye + '.y))'));
}
assert.ok(sh.px[4][1].includes('pmd*(.78-fr*.5)'), 'keep a glass layer on near interiors');
assert.ok(sh.hlod[1].includes('mix(.3808,hG,hA)') && sh.hlod[1].includes('(hR-.5)*hA'));
assert.ok(Math.abs(.68 * .56 - .3808) < 1e-6, 'resolved and averaged window area match');
assert.ok(sh.wall[2][1].includes('.58,wLod)') && sh.wall[4][1].includes('.65*(1.-wLod)'));

// At the Donhwamun-ro corner a pixel spans ~.2-.4 bays, but only ~.06
// floors. An all-axis cutoff at .18 removed even the horizontal rails.
// Use the actual GLSL dimensions and integrate a bay at 8 subpixel offsets.
{
  const glass = sh.px[1][1];
  const read = re => glass.match(re)?.[1].split(',').map(Number);
  const widths = read(/vec3 width=vec3\(([.\d,]+)\)/);
  const rows = glass.match(/vec3 dist=abs\(pu\.xyy-\(fl==0\.\?vec3\(([.\d,]+)\):vec3\(([.\d,]+)\)\)\)/);
  const lo = read(/vec2 detail=1\.-S\(vec2\(([.\d,]+)\)/);
  const hi = read(/vec2 detail=1\.-S\(vec2\([.\d,]+\),vec2\(([.\d,]+)\),gFw\)/);
  assert.ok(widths && rows && lo && hi && glass.includes('gPm*=open;'), 'green glass grid masks lit rooms');
  const centersByFloor = rows.slice(1).map(r => r.split(',').map(Number));
  assert.deepEqual(centersByFloor, [[0,.035,.775],[0,.055,.195]]);
  assert.ok(glass.includes('min(min(width,pitch),.5*(width+pitch)-min(dist,1.-dist))') &&
    glass.includes('joint=cover.x*detail.x') && glass.includes('rails=(cover.y+cover.z)*detail.y'));
  for (const centers of centersByFloor) for (let i = 0; i < 3; i++) {
    const axis = i ? 1 : 0, width = widths[i];
    const gain = f => 1 - smooth(lo[axis], hi[axis], f);
    assert.ok(gain(i ? .06 : .24) > .75 && gain(.5) === 0, 'keep resolved lines, fade at two pixels');
    for (const n of [4, 7, 16, 32]) for (let k = 0; k < 8; k++) {
      const line = Array.from({length:n}, (_, j) => {
        const d = Math.abs(fract((j + k / 8) / n - centers[i] + .5) - .5);
        return n * Math.max(0, Math.min(width, 1 / n, .5 * (width + 1 / n) - d));
      });
      assert.ok(Math.abs(mean(line) - width) < 1e-6, 'stable coverage as the camera moves');
    }
  }
}

// Integrate an entire marking period at different pixel footprints. Distant dashes
// should converge to the paint fraction without changing average brightness.
const road = sh.road[1][1], helpers = sh.road[0][1];
// At a shallow driving angle, polished covers flashed white in the dry noon sun.
// At normal incidence the peak GGX term scales as 1 / roughness^4.
const cover = Number(road.match(/rdRough=mix\(rdRough,([.0-9]+),mhM\)/)?.[1]);
assert.ok((.48 / cover) ** 4 <= .15, 'limit the dry cover highlight to 15% of the old peak');
// laneF folds opposite directions together on two-way streets. Only unfold
// the cover seeds, keeping the lane centre and one-way placement unchanged.
assert.ok(road.includes('mhI=isOne<.5&&ac<0.?-mhL-1.:mhL'));
assert.ok(road.includes('trH(vec2(mhN,mhI)') && road.includes('trH(vec2(mhI,mhN))'));

assert.ok(road.includes('rdDash(al,pt,du,rdAz)') && helpers.includes('du,S(.32,1.,f)'));
assert.ok(helpers.includes('if(fw<.5)') && helpers.includes('if(fw<.12)'));
for (const duty of [.375, .45]) {
  let prev = 1;
  for (const f of [.001, .1, .3, .6, 1, 2]) {
    const a = Math.max(.002, Math.min(.18, f * .5));
    const pixels = sample(u => {
      const d = Math.abs(fract(u - .5 * duty + .5) - .5);
      return mix(1 - smooth(.5 * duty - a, .5 * duty + a, d), duty, smooth(.32, 1, f));
    });
    assert.ok(Math.abs(mean(pixels) - duty) < 1e-4);
    const v = variance(pixels);
    assert.ok(v <= prev + 1e-6);
    prev = v;
  }
  assert.ok(prev < 1e-8);
}

// Match the former pair of Gaussian wheel tracks without pow on negative inputs.
assert.ok(road.includes('track*track*track,.54,S(.22,.82,rdAx)'));
const tracks = sample(u => Math.max(0, 1 - ((Math.abs(u - .5) - .23) * 3.38) ** 2) ** 3);
const original = sample(u => [.27, .73].reduce((s, v) => s + Math.exp(-(((u - v) * 6.5) ** 2)), 0));
assert.ok(Math.abs(mean(tracks) - mean(original)) < .01);
assert.ok(Math.abs(mean(tracks) - .54) < .01);
assert.ok(tracks[276] > .99 && tracks[747] > .99 && tracks[512] < .1);
console.log('[PASS] city materials, window LOD, paint coverage, wheel tracks and shader budget');
