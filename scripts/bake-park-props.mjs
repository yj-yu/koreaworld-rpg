#!/usr/bin/env node
// 공원, 하천, 산 소품 39종의 세 버전을 만든다: X.glb 일반, X-hi.glb 디테일, X-far.glb 멀리 (public/models).
// 겉모습은 직접 그린 추정이고 치수, 바닥 면적, 앉는 자리는 옛 모델과 같다. 사용: node scripts/bake-park-props.mjs [--out 폴더] [이름 일부...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Kit, finish, glb } from './lib/park-props/kit.mjs';
import * as F from './lib/park-props/furniture.mjs';
import * as S from './lib/park-props/structures.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { loadGlowRule } from './lib/park-props/glow.mjs';

// 등급별 삼각형 예산 [멀리, 일반, 디테일] (design-principle/static-assets)
export const BUDGET = { small: [150, 500, 1000], ordinary: [300, 1000, 2000], big: [900, 3000, 6000] };
export const PARK_PROPS = [
  ['park-bench-illustrative-front-stretcher-gussets-vc', F.bench, 'ordinary'], ['park-pavilion', S.pavilionWood, 'big'], ['park-bench-lamp', F.benchLamp, 'big'],
  ['park-litter-bin-illustrative-service-hinges', F.litterBin, 'small'], ['park-drinking-fountain-illustrative-drain-grid', F.fountain, 'ordinary'], ['park-trail-sign-illustrative-frame-fasteners', F.trailSign, 'ordinary'],
  ['seoul-trail-waymarker-illustrative-vc', F.waymarker, 'small'], ['hanriver-railing', S.hanRailing, 'ordinary'], ['hanriver-shade-pergola', S.pergola, 'big'], ['hanriver-ramen-kiosk', S.ramenKiosk, 'big'],
  ['stream-stepping-stones', S.steppingStones, 'ordinary'], ['stream-promenade-lamp', S.promenadeLamp, 'ordinary'], ['seoul-park-waist-twister-illustrative-tapered-tread', S.waistTwister, 'ordinary'], ['park-parallel-bars-illustrative-formed-feet', S.parallelBars, 'ordinary'],
  ['park-situp-bench-illustrative-foot-bar-plugs', S.situpBench, 'ordinary'], ['park-pull-up-bar-illustrative', S.pullupBar, 'ordinary'], ['park-table-tennis-illustrative-eased-deck', F.tableTennis, 'ordinary'], ['park-rain-shelter-illustrative-split-clamps-vc', F.rainShelter, 'big'],
  ['seoul-park-picnic-table-illustrative-slat-fasteners', F.picnicTable, 'ordinary'], ['seoul-park-seat-block-illustrative-tapered-supports', F.seatBlock, 'ordinary'], ['park-bag-dispenser-illustrative-folded-bag', F.bagDispenser, 'small'], ['seoul-stream-path-light-illustrative-aperture-hood', F.pathLight, 'small'],
  ['seoul-trail-rope-barrier-illustrative-flanged-ferrules', F.ropeBarrier, 'ordinary'], ['park-scoreboard-illustrative-wind-retainers', F.scoreboard, 'ordinary'], ['seoul-stream-stepping-stone-illustrative-mottled-tread', S.steppingStone, 'small'], ['seoul-spring-rider-illustrative', S.springRider, 'ordinary'],
  ['seoul-trail-water-bar-illustrative', S.waterBar, 'small'], ['park-lantern-illustrative-drip-edge', F.lantern, 'ordinary'], ['park-pavilion-illustrative-tile-ends', S.pavilionTile, 'big'], ['seoul-trail-deck-illustrative', F.trailDeck, 'small'],
  ['seoul-tree-watering-bag-illustrative-lifting-straps', F.wateringBag, 'small'], ['seoul-park-valve-box-illustrative-rounded-grip-ribs', F.valveBox, 'small'], ['seoul-trail-culvert-illustrative-smooth-bore', S.culvert, 'small'], ['seoul-park-timber-bollard-illustrative-shaft-grain', F.timberBollard, 'small'],
  ['park-baduk-table-illustrative-bearing-pads-vc', F.badukTable, 'ordinary'], ['seoul-park-soil-rake-illustrative-vc', F.soilRake, 'small'], ['seoul-trail-dust-station-illustrative', F.dustStation, 'ordinary'], ['trail-boot-scraper-illustrative-chamfered-cheeks-vc', F.bootScraper, 'small'], ['seoul-mountain-deck', S.mountainDeck, 'big'],
];
// 밤에 빛나야 하는 것 (나머지에 빛나는 색이 섞이면 멈춘다)
export const GLOW = new Set(['park-bench-lamp', 'hanriver-ramen-kiosk', 'stream-promenade-lamp']); // 전망 데크의 계단등은 제 셰이더(decks.js)가 고른다

if (process.argv[1] === fileURLToPath(import.meta.url)) bake(process.argv.slice(2));
function bake(argv) {
  const oi = argv.indexOf('--out'), out = oi >= 0 ? argv.splice(oi, 2)[1] : path.resolve(import.meta.dirname, '../public/models');
  const glows = loadGlowRule(); let bad = 0;
  for (const [name, make, cls] of PARK_PROPS) {
    if (argv.length && !argv.some(a => name.includes(a))) continue;
    const row = [];
    for (const L of [0, 1, 2]) {
      const k = new Kit(L); make(k);
      const g = finish(k, { ground: name === 'seoul-mountain-deck' ? null : 0 }), file = name + ['-far', '', '-hi'][L], r = glb(file, g);
      let lit = 0; for (let i = 0; i < g.P.length / 3; i++) if (glows(g.C[i * 4] / 65535, g.C[i * 4 + 1] / 65535, g.C[i * 4 + 2] / 65535, g.P[i * 3 + 1])) lit++;
      if (!!lit !== GLOW.has(name)) { console.error('빛 색 확인', file, lit); bad++; }
      if (g.tris > BUDGET[cls][L]) { console.error('예산 넘음', file, g.tris, BUDGET[cls][L]); bad++; }
      fs.writeFileSync(path.join(out, file + '.glb'), watermarkGlbBuffer(r.buf, `models/${file}.glb`).buffer);
      row.push(g.tris, L === 1 ? [r.lo, r.hi].map(a => a.map(v => v.toFixed(2)).join()).join(' ') : (r.buf.length / 1024 | 0) + 'K');
    }
    console.log(name.slice(0, 44).padEnd(45), cls.padEnd(9), row.join('  '));
  }
  if (bad) process.exitCode = 1;
}
