// 공원, 하천, 산 소품 39종의 세 버전: 삼각형 예산, 옛 모델과 같은 자리와 크기, 뜻밖의 밤 불빛 (design-principle/static-assets)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { BUDGET, GLOW, PARK_PROPS } from '../scripts/bake-park-props.mjs';
import { loadGlowRule } from '../scripts/lib/park-props/glow.mjs';

// 다시 만들기 전 모델의 바깥 치수 [x, y, z 아래, x, y, z 위]. 배치와 충돌이 이 크기를 쓴다
const BOX = {
  'park-pull-up-bar-illustrative': [-1.35,0,-0.08,1.35,2.21,0.08],
  'park-pavilion-illustrative-tile-ends': [-2.93,-0.45,-2.57,2.93,4.44,2.79],
  'seoul-park-seat-block-illustrative-tapered-supports': [-0.8,0,-0.22,0.8,0.46,0.22],
  'stream-stepping-stones': [-3.18,-0.45,-0.47,3.17,0.31,0.44],
  'seoul-trail-rope-barrier-illustrative-flanged-ferrules': [-0.81,-0.18,-0.06,0.81,0.9,0.06],
  'seoul-trail-culvert-illustrative-smooth-bore': [-0.5,0,-0.16,0.5,0.64,0.16],
  'park-pavilion': [-2.93,-0.45,-2.57,2.93,4.44,2.79],
  'park-scoreboard-illustrative-wind-retainers': [-0.32,0,-0.14,0.32,1.3,0.14],
  'seoul-trail-waymarker-illustrative-vc': [-0.06,0,-0.05,0.06,1.2,0.06],
  'park-bag-dispenser-illustrative-folded-bag': [-0.15,0,-0.13,0.15,1.22,0.1],
  'hanriver-shade-pergola': [-2.12,-0.35,-1.61,2.12,2.85,1.61],
  'seoul-trail-dust-station-illustrative': [-0.35,0,-0.16,0.35,1.14,0.22],
  'seoul-park-valve-box-illustrative-rounded-grip-ribs': [-0.16,-0.24,-0.16,0.16,0.01,0.16],
  'park-bench-lamp': [-1.8,-0.25,-0.36,1.24,2.79,0.25],
  'hanriver-railing': [-2.42,-0.35,-0.16,2.42,1.08,0.21],
  'park-lantern-illustrative-drip-edge': [-0.22,-0.25,-0.19,0.22,2.79,0.19],
  'seoul-park-picnic-table-illustrative-slat-fasteners': [-0.86,0,-0.75,0.86,0.76,0.75],
  'seoul-spring-rider-illustrative': [-0.35,0,-0.17,0.38,0.71,0.17],
  'stream-promenade-lamp': [-1.6,-0.35,-0.17,1.6,2.58,0.3],
  'seoul-tree-watering-bag-illustrative-lifting-straps': [-0.33,0,-0.31,0.3,0.63,0.32],
  'seoul-park-timber-bollard-illustrative-shaft-grain': [-0.08,-0.18,-0.08,0.08,0.78,0.08],
  'park-drinking-fountain-illustrative-drain-grid': [-0.25,0,-0.17,0.25,1.01,0.28],
  'seoul-park-waist-twister-illustrative-tapered-tread': [-0.33,0,-0.35,0.33,1.1,0.35],
  'hanriver-ramen-kiosk': [-2.46,-0.35,-1.43,2.46,3.15,1.43],
  'park-situp-bench-illustrative-foot-bar-plugs': [-0.23,0,-0.69,0.23,0.82,0.69],
  'park-bench-illustrative-front-stretcher-gussets-vc': [-0.9,0,-0.34,0.9,0.87,0.24],
  'seoul-stream-stepping-stone-illustrative-mottled-tread': [-0.45,0,-0.34,0.45,0.4,0.34],
  'park-rain-shelter-illustrative-split-clamps-vc': [-1.67,0,-1.19,1.67,2.7,1.01],
  'park-table-tennis-illustrative-eased-deck': [-1.37,0,-0.91,1.37,0.91,0.91],
  'park-litter-bin-illustrative-service-hinges': [-0.3,0,-0.23,0.3,1.04,0.23],
  'seoul-park-soil-rake-illustrative-vc': [-0.17,0,-0.32,0.17,1.43,0.03],
  'park-baduk-table-illustrative-bearing-pads-vc': [-0.39,0,-0.39,0.39,0.75,0.39],
  'seoul-mountain-deck': [-2.82,-4.5,-2.34,2.82,2.45,1.82],
  'seoul-trail-water-bar-illustrative': [-0.78,-0.11,-0.08,0.78,0.05,0.08],
  'park-parallel-bars-illustrative-formed-feet': [-0.8,0,-0.36,0.8,1.25,0.36],
  'park-trail-sign-illustrative-frame-fasteners': [-0.34,-0.25,-0.07,0.34,1.47,0.07],
  'seoul-stream-path-light-illustrative-aperture-hood': [-0.1,-0.07,-0.11,0.1,0.84,0.11],
  'seoul-trail-deck-illustrative': [-0.75,-0.26,-0.9,0.75,0,0.9],
  'trail-boot-scraper-illustrative-chamfered-cheeks-vc': [-0.27,0,-0.16,0.27,0.09,0.16],
};
const read = f => { const b = fs.readFileSync(new URL(`../public/models/${f}.glb`, import.meta.url)); const g = Object.values(parseGlbGeometries(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); assert.equal(g.length, 1, f + ' must hold one geometry'); return g[0]; };
const glows = loadGlowRule(), SLACK = .09;
assert.equal(PARK_PROPS.length, 39);
for (const [name, , cls] of PARK_PROPS) {
  ['-far', '', '-hi'].forEach((ext, L) => {
    const f = name + ext, g = read(f), P = g.getAttribute('position'), C = g.getAttribute('color'), tris = g.index.count / 3;
    assert.ok(tris <= BUDGET[cls][L], `${f} ${tris} triangles is over the ${cls} budget ${BUDGET[cls][L]}`);
    g.computeBoundingBox();
    const box = [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()];
    box.forEach((v, i) => assert.ok(Math.abs(v - BOX[name][i]) <= SLACK, `${f} edge ${i} moved from ${BOX[name][i]} to ${v.toFixed(3)}`));
    let lit = 0;
    for (let i = 0; i < P.count; i++) if (glows(C.getX(i), C.getY(i), C.getZ(i), P.getY(i))) lit++;
    assert.equal(lit > 0, GLOW.has(name), `${f} night glow vertices: ${lit}`);
    g.dispose();
  });
}
console.log(`park-prop-levels OK: ${PARK_PROPS.length} props in three versions, same size as before`);
