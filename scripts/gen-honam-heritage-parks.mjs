// Generates the 4 Honam UNESCO Sansa, Dolmen, and Classical Garden Heritage Park GLBs,
// their CC-BY-SA-4.0 contribution manifests, and the declarative batch manifest for M3.
import {BufferGeometry, Float32BufferAttribute} from 'three';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUCKET,
  PALETTE,
  mulberry32,
  createHeritageBuilder,
  exportHeritageGlb,
  addQuad,
  addBox,
  addPillar,
  addTaperedBox,
  addStrut,
  addPolyFrustum,
  addEntasisPillar,
  addCurvedLogPillar,
  addBlob,
  addPaljakRoof,
  addMatbaeRoof,
  addSkirtRoof,
  addPagodaTier,
  addStonePodium,
  addDancheongBand,
  addTumulusMound,
  addTerrainPlinthSkirt,
  addKoreanPine,
  addZelkovaTree,
  addCherryTree,
  addBambooGrove,
  addStoneWall,
  addStoneLantern,
  addLotusPond,
  addArchedBridge,
  addFlagstoneWalkway,
  addJeongjaPavilion,
  addMemorialStele,
  addParkBench,
  latLonToXZ,
  sampleDemPoints,
} from './lib/heritage-park-kit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = process.env.TERRARIUM_CACHE || '/tmp/terrarium_m3_honam';

// ============================================================================
// Local Botanical & Architectural Helpers (built on heritage-park-kit primitives)
// ============================================================================

/**
 * Korean Autumn Maple (danpungnamu): slender forked dark trunk with layered crimson,
 * vermilion, and golden-amber foliage clouds.
 */
function addMapleTree(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1, variant = 'crimson' } = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const bark = '#4d3f37';
  const lx = (rng() - 0.5) * 0.45 * s;
  const lz = (rng() - 0.5) * 0.45 * s;
  const forkY = y + 2.05 * s;

  const palettes = {
    crimson: { shade: '#6f1d18', mid: '#b53224', sun: '#df5933' },
    amber: { shade: '#8a3916', mid: '#ce6823', sun: '#eba23b' },
  };
  const pal = palettes[variant] || palettes.crimson;

  addCurvedLogPillar(b, x, z, y - 0.1 * s, forkY, 0.21 * s, 0.13 * s, lx * 0.6, lz * 0.6, bark, 5);

  const a0 = rng() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i / 4) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = (1.35 + rng() * 0.45) * s;
    const tipX = x + lx * 0.5 + Math.cos(a) * dist;
    const tipZ = z + lz * 0.5 + Math.sin(a) * dist;
    const tipY = y + (3.25 + rng() * 0.55) * s;
    addStrut(b, [x + lx * 0.4, forkY - 0.1 * s, z + lz * 0.4], [tipX, tipY, tipZ], 0.055 * s, bark, 0);

    const rr = (1.35 + rng() * 0.35) * s;
    addBlob(b, {
      x: tipX,
      y: tipY + 0.28 * s,
      z: tipZ,
      rx: rr,
      ry: rr * 0.58,
      rz: rr * 0.92,
      shadeHex: pal.shade,
      midHex: pal.mid,
      sunHex: pal.sun,
      jit: 0.15,
      sub: i < 2 ? 1 : 0,
      flattenBottom: 0.66,
      seed: seed + 31 + i * 29,
    });
  }

  addBlob(b, {
    x: x + lx * 0.4,
    y: y + 4.35 * s,
    z: z + lz * 0.4,
    rx: 1.55 * s,
    ry: 0.92 * s,
    rz: 1.48 * s,
    shadeHex: pal.shade,
    midHex: pal.mid,
    sunHex: pal.sun,
    jit: 0.14,
    sub: 1,
    flattenBottom: 0.7,
    seed: seed + 173,
  });
}

/**
 * Duryunsan Camellia Tree (dongbaeknamu): dense evergreen glossy-dark foliage crown
 * studded with vivid ruby-red winter/spring camellia blooms.
 */
function addCamelliaTree(b, { x = 0, z = 0, y = 0, scale = 1, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const s = scale;
  const bark = '#544a42';

  addCurvedLogPillar(b, x, z, y - 0.1 * s, y + 1.85 * s, 0.20 * s, 0.12 * s, 0.16 * s, -0.12 * s, bark, 5);

  const offsets = [
    [0, 3.05, 0, 1.65, 1.25, 1.55, 1],
    [1.0, 2.55, 0.55, 1.25, 0.95, 1.2, 0],
    [-0.95, 2.65, 0.45, 1.2, 0.92, 1.15, 0],
    [0.2, 2.45, -1.0, 1.22, 0.9, 1.15, 0],
  ];
  for (let i = 0; i < offsets.length; i++) {
    const [ox, oy, oz, rx, ry, rz, sub] = offsets[i];
    addBlob(b, {
      x: x + ox * s,
      y: y + oy * s,
      z: z + oz * s,
      rx: rx * s,
      ry: ry * s,
      rz: rz * s,
      shadeHex: '#183322',
      midHex: '#234a31',
      sunHex: '#356642',
      jit: 0.14,
      sub,
      flattenBottom: 0.72,
      seed: seed + 47 + i * 19,
    });
  }

  // Ruby camellia blossom accents around the outer canopy.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng() * 0.4;
    const rad = (1.15 + rng() * 0.55) * s;
    const by = y + (2.35 + rng() * 1.15) * s;
    addPolyFrustum(b, {
      cx: x + Math.cos(a) * rad,
      cz: z + Math.sin(a) * rad,
      y0: by,
      y1: by + 0.20 * s,
      r0: 0.15 * s,
      r1: 0.08 * s,
      sides: 5,
      hex: i % 2 === 0 ? '#c92e36' : '#df454c',
    });
  }
}

/**
 * Mossy valley or streamside granite boulder.
 */
function addBoulder(b, { x = 0, y = 0, z = 0, rx = 1.2, ry = 0.85, rz = 1.0, mossy = true, seed = 1 } = {}) {
  addBlob(b, {
    x,
    y,
    z,
    rx,
    ry,
    rz,
    shadeHex: '#626059',
    midHex: mossy ? '#7e8173' : '#8e8980',
    sunHex: mossy ? '#959d82' : '#aba59a',
    jit: 0.18,
    sub: 0,
    flattenBottom: 0.62,
    skyBias: 0.18,
    seed,
  });
}

// The upright slabs and fractured lip follow the approach photograph
// https://commons.wikimedia.org/wiki/File:Korea-Gwangju-Gochang_Dolmens_5349-06.JPG
// Preserve the six estimated exhibit envelopes rather than claiming surveyed positions.
function addDolmen(b, { x, z, y, ry, capW, capD, capH, supportH, style, seed }) {
  const {sin,cos,sign,abs,PI} = Math;
  const table = style === 'table';
  const rand = mulberry32(seed);
  const surface = b.buckets[BUCKET.MATTE];
  const shape = (v,p) => sign(v) * abs(v)**p;
  const base = y + supportH;
  const tilt = (rand()-.5)*.12;
  const bed = (u,v) => base + tilt*u - .045*v;

  // Each ring shares its vertices, so weathered edges can remain smooth
  // while a narrow recessed layer around the rim catches grazing light.
  function stone(n, profile, sample, brightness) {
    const positions = [], indices = [], colors = [];
    const phase = rand()*PI*2;
    let prev;
    for (const [k,[radius,h,light]] of profile.entries()) {
      const row = [];
      for (let j=0;j<(radius ? n : 1);j++) {
        const a = j*2*PI/n;
        const wear = 1+.062*sin(3*a+phase)+.035*cos(7*a-phase)+.039*(rand()-.5);
        const [u,w,v] = sample(a,radius*wear,h,phase,k);
        row.push(positions.length/3);
        positions.push(x+u*cos(ry)+v*sin(ry),w,z-u*sin(ry)+v*cos(ry));
        const grain = brightness * light * (.83+.27*rand()+.12*sin(u*13+v*17+w*5));
        colors.push(grain*1.09,grain,grain*(.83+.09*rand()));
      }
      if (prev) for(let j=0;j<n;j++) {
        const i=(j+1)%n;
        if(prev.length>1) indices.push(prev[j],row[j%row.length],prev[i]);
        if(row.length>1) indices.push(row[j],row[i],prev[i%prev.length]);
      }
      prev = row;
    }
    const geom = new BufferGeometry();
    geom.setAttribute('position',new Float32BufferAttribute(positions,3));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    const offset=surface.pos.length/3;
    surface.pos.push(...positions);
    surface.norm.push(...geom.attributes.normal.array);
    surface.color.push(...colors);
    for (const i of indices) surface.idx.push(i+offset);
    geom.dispose();
  }

  // Irregular soil at the foot of the stones fades into the existing grass.
  stone(32, [[0,-.58,.4],[.48,-.54,.61],[.83,-.39,.86],[1,-.18,1],[.7,.12,.72],[0,.16,.38]],
    (a,r,h)=>[r*capW*.54*cos(a),y+h,r*capD*.62*sin(a)],.16);
  for (const side of [-1,1]) for (const end of table ? [0] : [-1,1]) {
    const lean = (rand()-.5)*.26;
    stone(20, [[0,0,.4],[.84,.01,.5],[1,.2,.8],[.94,.48,1],[.89,.68,.84],[.76,.9,.93],[.54,1,.7],[0,1,.66]],
      (a,r,h,phase) => {
        const p = table ? .53 : .87;
        const u = capW*(side*((table?.19:.226)-.025*h)+r*shape(cos(a),p)*(table?.113:.115))+lean*h;
        const v = capD*(end*.218+r*shape(sin(a),p)*(table?.358:.142))+.06*sin(phase+4*h);
        return [u,y-.21+h*(bed(u,v)-y+.32),v];
      },table?.29:.21);
  }

  const layers = [[0,0,.46],[.48,.012,.5],[.72,.05,.51],[.88,.12,.65],[.96,.25,.79],
    [.93,.31,.46],[.99,.36,.84],[1,.47,.91],[.97,.58,.72],[.91,.71,1],[.73,.84,1.12],
    [.48,.93,1.18],[.25,.98,1.13],[.1,.99,1.09],[0,1,1.1]];
  stone(48,layers,(a,r,h,phase,k)=>{
    const p = table ? .69 : .94;
    const rim = r*(table ? 1 : 1-.18*h*h);
    const u = capW*.48*rim*shape(cos(a),p);
    const v = capD*.48*rim*shape(sin(a),p);
    const split = .048*sin(4*a+phase)+.025*cos(9*a+k*.35)+.015*sin(19*a);
    return [u,bed(u,v)+capH*(h+split*r+.034*r*sin(11*a+phase)),v];
  },table?.16:.247);
}

// ============================================================================
// Site 1: Suncheon Seonamsa Seungseongyo Bridge & Valley Park
// ============================================================================
// Dimensions from 순천 선암사 승선교 (ko.wikipedia.org). Masonry, pendant and
// bank grades estimated from Commons Seonamsa_Seungseongyo_11-06765.JPG.
// The 14 m span excludes the two trail approaches.
function buildSeungseongyo(b) {
  const plat = [];
  const rng = mulberry32(400);
  const stone = () => ['#938778','#a59d8f','#857e73','#b1a797','#978f80'][Math.floor(rng()*5)];
  const round = n => +n.toFixed(3);
  function tread(a, z, h, left = -3.5, right = .5) {
    plat.push({pts:[[left,a],[right,a],[right,z],[left,z]],h:round(h+.03)});
  }
  const polar = (x,r,t) => [x,.32+r*Math.sin(t),r*Math.cos(t)];
  // Radial joints run into the soffit, staggered between the five rings.
  for (let row=0; row<5; row++) {
    const x = -3.5+row*.8, n = 33+2*(row%2);
    for (let i=0; i<n; i++) {
      const a = Math.PI*i/n, c = Math.PI*(i+1)/n;
      const p = (angle,r) => polar(x,r,angle);
      const q = (angle,r) => polar(x+.8,r,angle);
      addQuad(b,p(a,3.5),p(c,3.5),q(c,3.5),q(a,3.5),row===0||row===4?stone():'#645b50');
      for (const side of [-1,1]) {
        if (side<0 ? row!==0 : row!==4) continue;
        const sx = -1.5+side*2;
        const ring = (lo,hi,color,offset) => {
          const face = [[a,lo],[c,lo],[c,hi],[a,hi]].map(([t,r])=>polar(sx+side*offset,r,t));
          if (side>0) face.reverse();
          addQuad(b,...face,color);
        };
        ring(3.5,4.07,stone(),0);
        const joint = [[a,3.5],[a+.005,3.5],[a+.005,4.07],[a,4.07]].map(([t,r])=>polar(sx+side*.003,r,t));
        if (side>0) joint.reverse();
        addQuad(b,...joint,'#4c453e');
      }
    }
  }
  for (const sign of [-1,1]) {
    const ordered = (a,c) => sign>0 ? [a,c] : [-c,-a];
    addBox(b,-3.5,.5,0,.32,...ordered(3.5,7),'#766d61');
    for (let i=0;i<28;i++) {
      const [a,c] = ordered(i*.25,(i+1)*.25);
      const h = round(4.7-.6*(i/27)**2);
      const start = z => .32+Math.sqrt(Math.max(0,4.04**2-z*z));
      const u=start(a), v=start(c);
      addQuad(b,[-3.5,u,a],[-3.5,v,c],[-3.5,h,c],[-3.5,h,a],'#62594d');
      addQuad(b,[.5,u,a],[.5,h,a],[.5,h,c],[.5,v,c],'#62594d');
      addBox(b,-3.5,.5,h-.14,h,a,c,i%3?'#99886e':'#a18f75');
      tread(a,c,h);
    }
    // Irregular dry stone courses, clipped against the outside of the arch.
    for (let j=0;j<15;j++) {
      const y=.32+j*.28;
      const edge = Math.sqrt(Math.max(0,4.07**2-(y-.32)**2));
      for (let z=edge;z<6.98;) {
        const end=Math.min(7,z+.38+rng()*.64);
        const top=Math.min(y+.255,4.53-.6*(end/7)**2);
        if (top>y+.05) for (const x of [-3.5,.5]) {
          const depth=.02+rng()*.055;
          addBox(b,x-depth,x+depth,y,top,...ordered(z,end-.016),stone());
        }
        z=end;
      }
    }
    addBox(b,-3.5,.5,0,4.1,...ordered(6.9,7),'#887e70');
    for (let i=0;i<20;i++) {
      const h=round(4.1*(20-i)/21);
      const [a,c]=ordered(round(7+i*.33),round(7.33+i*.33));
      addBox(b,-3.25,.25,0,h,a,c,stone());
      tread(a,c,h,-3.25,.25);
      // Recessed spandrels behind the treads hide the tall riser ends.
      if (i%2===0) for (const edge of [-3.25,.25]) {
        const [lo,hi]=ordered(7+i*.33,7.66+i*.33);
        for (let j=0; j<=18-i; j+=2) {
          const depth=.12+rng()*.12;
          addBox(b,edge-depth,edge+depth,j*.195,(j+2)*.195-.014,lo,hi-.014,stone());
        }
      }
    }
  }
  // Carved pendant hangs below the crown, with brow, eyes, muzzle and chin.
  addPolyFrustum(b,{cx:-1.5,cz:0,y0:3.45,y1:3.84,r0:.12,r1:.22,sides:8,hex:'#8e8272'});
  addBox(b,-1.8,-1.45,3.49,3.62,-.12,.12,'#ad9e87');
  addBox(b,-1.77,-1.47,3.41,3.47,-.095,.095,'#776857');
  for (const z of [-.12,.12]) {
    addBox(b,-1.73,-1.55,3.68,3.74,z-.06,z+.06,'#b5aa98');
    addBox(b,-1.72,-1.69,3.63,3.67,z-.03,z+.03,'#382e27');
  }
  return plat;
}

function buildSuncheonSeonamsa(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    waterOpts: { rough: 0.11, metal: 0.18 },
    emissive: [0.76, 0.58, 0.28],
    seed: 3101,
  });

  const hx = 18;
  const hz = 15;
  const skirtDepth = Math.min(5.2, Math.max(3.6, Number((dem.drop + 1.8).toFixed(2))));

  // 1) Valley terrace plinth skirt (mossy forest earth + granite embankment).
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: 0,
    skirtDepth,
    topHex: '#6c7c54',
    sideHex: '#78736a',
    copingHex: '#9d978c',
    batter: 0.45,
    courses: 2,
  });

  // 2) Mountain valley stream channel running E-W across z in [-4.0, 4.0] with glossy WATER bucket.
  const streamW = 17.6;
  const streamSegs = 8;
  const waterY = 0.06;
  for (let i = 0; i < streamSegs; i++) {
    const x0 = -streamW + (i / streamSegs) * (streamW * 2);
    const x1 = -streamW + ((i + 1) / streamSegs) * (streamW * 2);
    const zN0 = -3.7 + Math.sin(i * 0.85) * 0.45;
    const zN1 = -3.7 + Math.sin((i + 1) * 0.85) * 0.45;
    const zS0 = 3.7 + Math.cos(i * 0.75) * 0.45;
    const zS1 = 3.7 + Math.cos((i + 1) * 0.75) * 0.45;
    const zM0 = (zN0 + zS0) * 0.5;
    const zM1 = (zN1 + zS1) * 0.5;

    // 3 longitudinal bands for deep jade center + bright mountain riffle edges.
    addQuad(b, [x0, waterY, zS0], [x1, waterY, zS1], [x1, waterY, zM1 + 1.3], [x0, waterY, zM0 + 1.3], '#3a6f78', BUCKET.WATER);
    addQuad(b, [x0, waterY, zM0 + 1.3], [x1, waterY, zM1 + 1.3], [x1, waterY, zM1 - 1.3], [x0, waterY, zM0 - 1.3], i % 2 === 0 ? '#1d4954' : '#23535f', BUCKET.WATER);
    addQuad(b, [x0, waterY, zM0 - 1.3], [x1, waterY, zM1 - 1.3], [x1, waterY, zN1], [x0, waterY, zN0], '#3c717a', BUCKET.WATER);

    // Dressed stone stream embankments along north and south banks.
    addStoneWall(b, { x0, z0: zN0 - 0.35, x1, z1: zN1 - 0.35, y: 0, height: 0.55, thick: 0.65, style: 'terrace', skirtDepth: 0.4 });
    addStoneWall(b, { x0, z0: zS0 + 0.35, x1, z1: zS1 + 0.35, y: 0, height: 0.55, thick: 0.65, style: 'terrace', skirtDepth: 0.4 });
  }

  // Mossy valley boulders along stream banks and emerging as natural stream cascades.
  const boulders = [
    [-14.5, 0.35, -3.5, 1.8, 1.0, 1.3],
    [-10.2, 0.28, -3.8, 1.5, 0.85, 1.2],
    [-7.4, 0.25, 0.8, 1.35, 0.65, 1.05],
    [-12.8, 0.32, 3.6, 1.75, 0.95, 1.35],
    [-6.6, 0.26, 4.1, 1.35, 0.78, 1.15],
    [4.4, 0.25, -2.9, 1.45, 0.82, 1.15],
    [7.8, 0.24, 1.2, 1.30, 0.62, 1.0],
    [11.4, 0.35, -3.4, 1.65, 0.95, 1.3],
    [14.8, 0.38, 3.3, 1.85, 1.05, 1.4],
    [4.8, 0.28, 4.2, 1.4, 0.8, 1.1],
  ];
  boulders.forEach(([x, y, z, rx, ry, rz], idx) => {
    addBoulder(b, { x, y, z, rx, ry, rz, mossy: true, seed: 4100 + idx * 23 });
  });

  const plat = buildSeungseongyo(b);
  const bankRng = mulberry32(431);
  for (const side of [-1,1]) {
    for (let i=0;i<48;i++) {
      const x=bankRng()*33-16.5;
      if (x>-3.8 && x<.8) continue;
      addBoulder(b,{ x, y:.12, z:side*(2.9+bankRng()*1.35),
        rx:.2+bankRng()*.6, ry:.15+bankRng()*.48, rz:.22+bankRng()*.5, seed:5200+side*i });
    }
  }

  // 4) Gangseollu Two-Story Valley Pavilion on the North bank (cx = 6.2, cz = -9.4).
  const gx = 6.2;
  const gz = -9.4;
  const gTop = addStonePodium(b, {
    cx: gx,
    cz: gz,
    halfX: 5.4,
    halfZ: 3.4,
    y0: 0,
    height: 1.2,
    skirtDepth: 0.5,
    stairs: [{ side: 'S', offset: 0, width: 2.4, steps: 5, run: 1.35 }],
    addGlow: true,
  });

  // Lower numun story: tall crimson timber stilt columns supporting the upper maru deck.
  const deckY = gTop + 2.55;
  const colXs = [-4.2, -1.4, 1.4, 4.2];
  const colZs = [-2.4, 0, 2.4];
  for (const lx of colXs) {
    for (const lz of colZs) {
      if (Math.abs(lx) < 2.0 && lz === 0) continue; // open pass-through beneath center
      addPolyFrustum(b, { cx: gx + lx, cz: gz + lz, y0: gTop, y1: gTop + 0.24, r0: 0.26, r1: 0.20, sides: 8, hex: '#b5afa3' });
      addEntasisPillar(b, gx + lx, gz + lz, gTop + 0.24, deckY, 0.18, 0.20, 0.16, PALETTE.crimson, 8);
    }
  }
  // Upper maru timber floor slab & railings overlooking the creek and Seungseongyo.
  addBox(b, gx - 4.75, gx + 4.75, deckY - 0.18, deckY + 0.12, gz - 2.85, gz + 2.85, PALETTE.walnut, 0);
  addBox(b, gx - 4.65, gx + 4.65, deckY + 0.12, deckY + 0.18, gz - 2.75, gz + 2.75, PALETTE.pineMaru, 0);

  // Upper 3x2-bay pavilion chamber & veranda.
  const uTop = deckY + 2.95;
  for (const lx of colXs) {
    for (const lz of [-2.4, 2.4]) {
      addEntasisPillar(b, gx + lx, gz + lz, deckY + 0.18, uTop, 0.16, 0.18, 0.14, PALETTE.crimson, 8);
    }
  }
  // Wooden veranda balustrades on South, East, West.
  addStrut(b, [gx - 4.2, deckY + 0.88, gz + 2.4], [gx + 4.2, deckY + 0.88, gz + 2.4], 0.055, '#7c4d2f', 0);
  addStrut(b, [gx - 4.2, deckY + 0.48, gz + 2.4], [gx + 4.2, deckY + 0.48, gz + 2.4], 0.045, '#684027', 0);
  for (const sx of [-1, 1]) {
    addStrut(b, [gx + sx * 4.2, deckY + 0.88, gz - 2.4], [gx + sx * 4.2, deckY + 0.88, gz + 2.4], 0.055, '#7c4d2f', 0);
  }
  // Recessed plaster walls + warm hanji sanctuary glow windows.
  addBox(b, gx - 3.6, gx + 3.6, deckY + 0.18, uTop - 0.15, gz - 2.15, gz - 1.85, PALETTE.plaster, 0);
  for (const wx of [-2.4, 0, 2.4]) {
    addQuad(b, [gx + wx - 0.72, deckY + 0.75, gz - 1.82], [gx + wx + 0.72, deckY + 0.75, gz - 1.82], [gx + wx + 0.72, uTop - 0.55, gz - 1.82], [gx + wx - 0.72, uTop - 0.55, gz - 1.82], PALETTE.glowWarm, BUCKET.GLOW);
  }
  // Warm hanging pavilion lantern inside upper veranda.
  addPolyFrustum(b, { cx: gx, cz: gz + 0.6, y0: uTop - 0.95, y1: uTop - 0.45, r0: 0.28, r1: 0.24, sides: 6, hex: PALETTE.glowWarm, bucket: BUCKET.GLOW });

  // Dancheong frieze + glowing Gangseollu plaque + sweeping paljak roof.
  const friezeTop = addDancheongBand(b, {
    cx: gx,
    cz: gz,
    halfX: 4.5,
    halfZ: 2.65,
    y0: uTop,
    height: 0.78,
    dapoCountX: 7,
    dapoCountZ: 4,
    plaque: { side: 'S', width: 1.7, height: 0.66, y0: uTop - 0.15, lit: true },
  });
  addPaljakRoof(b, {
    cx: gx,
    cz: gz,
    eaveX: 6.3,
    eaveZ: 4.35,
    ridgeX: 3.65,
    eaveH: friezeTop - 0.08,
    ridgeH: 10.65,
    topH: 11.35,
    eaveLift: 0.58,
    ridgeLift: 0.26,
    xSegs: 4,
    zSegs: 2,
    addGlow: true,
  });

  // 5) Temple trail walkways, scenic bank plaza, boundary wall, stele, benches, and lanterns.
  addFlagstoneWalkway(b, { x0: -1.5, z0: 14.4, x1: -1.5, z1: 7.4, width: 2.8, y: 0, seed: 3102 });
  addFlagstoneWalkway(b, { x0: -1.5, z0: -7.4, x1: -1.5, z1: -13.6, width: 2.6, y: 0, seed: 3103 });
  addFlagstoneWalkway(b, { x0: -1.5, z0: -6.8, x1: 6.2, z1: -5.4, width: 2.2, y: 0, seed: 3104 });
  addFlagstoneWalkway(b, { x0: -1.5, z0: 10.4, x1: -10.2, z1: 9.2, width: 2.0, y: 0, stepping: true, seed: 3105 });

  // South-west stone overlook terrace with benches looking across the creek at Seungseongyo.
  addBox(b, -13.2, -7.8, 0, 0.16, 7.2, 11.4, '#b0aa9f', 0);
  addParkBench(b, { x: -10.5, z: 8.6, y: 0.16, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 8.8, z: 9.2, y: 0, ry: Math.PI * 0.9, length: 1.9, style: 'granite' });

  // Traditional tiled boundary wall along north bank behind Gangseollu.
  addStoneWall(b, { x0: -16.8, z0: -14.2, x1: -3.5, z1: -14.2, y: 0, height: 1.75, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 1.0, z0: -14.2, x1: 16.8, z1: -14.2, y: 0, height: 1.75, thick: 0.48, style: 'hanok' });

  // Heritage stele near South approach.
  addMemorialStele(b, { x: 4.8, z: 10.6, y: 0, ry: -0.25, scale: 0.95, withPavilion: false });

  // Sculpted stone lanterns flanking Seungseongyo and park lamps along trail.
  addStoneLantern(b, { x: -4.4, z: 6.8, y: 0, scale: 0.95, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 1.4, z: 6.8, y: 0, scale: 0.95, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 1.5, z: -6.8, y: 0, scale: 0.95, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: -8.6, z: 7.8, y: 0.16, scale: 0.95, glow: true, style: 'park' });
  addStoneLantern(b, { x: 11.2, z: -6.4, y: 0, scale: 0.95, glow: true, style: 'park' });

  // 6) Jogyesan valley autumn maples & Korean red pines.
  const pines = [
    [-14.2, -10.4, 1.15, 3110],
    [-9.2, -11.4, 1.02, 3111],
    [14.6, -10.8, 1.18, 3112],
    [14.2, 8.6, 1.08, 3113],
    [-14.8, 11.4, 1.05, 3114],
  ];
  for (const [px, pz, ps, pseed] of pines) {
    addKoreanPine(b, { x: px, z: pz, y: 0, scale: ps, seed: pseed, detail: 'medium' });
  }

  const maples = [
    [-11.8, -6.8, 1.05, 'crimson', 3120],
    [-6.8, -9.8, 0.92, 'amber', 3121],
    [13.4, -5.2, 1.0, 'crimson', 3122],
    [9.4, 6.2, 0.96, 'crimson', 3123],
    [-14.2, 6.2, 0.95, 'amber', 3124],
  ];
  for (const [mx, mz, ms, mv, mseed] of maples) {
    addMapleTree(b, { x: mx, z: mz, y: 0, scale: ms, variant: mv, seed: mseed });
  }

  const coll = [
    [0.8, 11.6, -12.9, -6.0, 11.4], // Gangseollu pavilion
    [-17.4, -3.7, -4.1, 4.1, 1.4],  // West stream gorge + boulders (bridge at x=-3.3..0.3 stays open!)
    [0.7, 17.4, -4.1, 4.1, 1.4],    // East stream gorge + boulders
    [-16.8, -3.5, -14.6, -13.8, 2.0], // North-west wall
    [1.0, 16.8, -14.6, -13.8, 2.0],   // North-east wall
    [4.0, 5.6, 9.8, 11.4, 3.0],     // Memorial stele
  ];

  return { b, coll, plat, yOff: .03 };
}

// ============================================================================
// Site 2: Haenam Daeheungsa Daeungbojeon & Duryunsan Temple Forest
// ============================================================================
function buildHaenamDaeheungsa(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.70, metal: 0.04 },
    emissive: [0.76, 0.58, 0.28],
    seed: 3201,
  });

  const hx = 20;
  const hz = 18;
  const skirtDepth = Math.min(5.2, Math.max(3.4, Number((dem.drop + 2.6).toFixed(2))));

  // 1) Sloped temple compound plinth skirt (warm granite sand madang + dressed ashlar walls).
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: 0,
    skirtDepth,
    topHex: '#bfb39b',
    sideHex: '#847e74',
    copingHex: '#ada79c',
    batter: 0.45,
    courses: 2,
  });

  // Outer forest lawn strips outside the temple enclosure walls.
  addBox(b, -hx + 0.1, -14.6, 0, 0.05, -hz + 0.1, hz - 0.1, '#546b3b', 0);
  addBox(b, 14.6, hx - 0.1, 0, 0.05, -hz + 0.1, hz - 0.1, '#546b3b', 0);
  addBox(b, -14.6, 14.6, 0, 0.05, -hz + 0.1, -14.9, '#546b3b', 0);
  addBox(b, -14.6, 14.6, 0, 0.05, 13.8, hz - 0.1, '#5b7240', 0);

  // 2) Daeungbojeon Grand Main Hall at (cx = 0, cz = -7.4).
  const dz = -7.4;
  const podTop = addStonePodium(b, {
    cx: 0,
    cz: dz,
    halfX: 9.2,
    halfZ: 6.0,
    y0: 0,
    height: 1.6,
    skirtDepth: 0.4,
    stairs: [{side:'S',offset:0,width:3.8,steps:8,run:2.1}],
    addGlow:false,
  });
  const plat = [{pts:[[-9.34,-2.53],[9.34,-2.53],[9.34,-1.4],[-9.34,-1.4]],h:1.6}];
  for(let i=0;i<8;i++){
    const a=-1.4+i*2.1/8, c=-1.4+(i+1)*2.1/8;
    plat.push({pts:[[-1.9,a],[1.9,a],[1.9,c],[-1.9,c]],h:(8-i)/5});
  }
  // 5x4-bay Joseon sanctuary hall body.
  const hallHX = 7.8;
  const hallHZ = 4.6;
  const colTop = podTop + 4.05;

  // Perimeter granite chuseok bases & tapered crimson entasis pillars.
  const colXs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
  const colZs = [-4.3, -2.15, 0, 2.15, 4.3];
  for (const lx of colXs) {
    for (const lz of colZs) {
      if (Math.abs(lx) < 7.4 && Math.abs(lz) < 4.2) continue;
      addPolyFrustum(b, { cx: lx, cz: dz + lz, y0: podTop, y1: podTop + 0.28, r0: 0.30, r1: 0.24, sides: 8, hex: '#bbb5a9' });
      addEntasisPillar(b, lx, dz + lz, podTop + 0.28, colTop, 0.22, 0.25, 0.20, PALETTE.crimson, 8);
    }
  }

  // Main facade: Commons Daeheungsa_11-03921&2.JPG. Recessed lattice,
  // folded white doors in three bays and an open view towards the altar.
  const front = dz + hallHZ;
  const red = '#79352c', teal = '#356456', ink = '#392724';
  addBox(b,-7.55,7.55,podTop,colTop,dz-4.38,dz-4.15,'#a88457');
  addBox(b,-7.55,7.55,podTop,podTop+.14,dz-4.16,front-.16,'#9b673f');
  for(const side of [-1,1]){
    const x = 7.48*side;
    addBox(b,x-.1,x+.1,podTop,colTop,dz-4.3,front-.22,'#c9b391');
    for(const y of [2.3,4.93]) addBox(b,x-.15,x+.15,y,y+.13,dz-4.3,front-.22,red);
  }
  addBox(b,-7.6,7.6,colTop-.28,colTop,front-.4,front,teal);
  for(const x of [-6,-3,0,3,6]){
    const closed = Math.abs(x)===6;
    for(const side of [-1,1]){
      const edge=x+side*1.26;
      addBox(b,edge-.06,edge+.06,1.7,5.36,front-.34,front-.02,ink);
      if (!closed) {
        const leaf=edge-side*.15;
        addBox(b,leaf-.15,leaf+.15,1.76,5.33,front-.35,front+.41,'#ccc6b6');
        addBox(b,leaf-.16,leaf+.16,1.76,2.29,front-.36,front+.42,'#74432d');
        for(const y of [2.27,5.26]) addBox(b,leaf-.17,leaf+.17,y,y+.07,front-.36,front+.43,ink);
      }
    }
    if (closed) {
      addBox(b,x-1.23,x+1.23,1.7,2.44,front-.22,front-.05,'#91664c');
      for (let j=0;j<4;j++){
        const ax=x-1.2+j*.6;
        addQuad(b,[ax,2.44,front-.12],[ax+.6,2.44,front-.12],[ax+.6,5.34,front-.12],[ax,5.34,front-.12],'#ffffff',BUCKET.GLOW);
        addBox(b,ax-.033,ax+.033,1.71,5.36,front-.16,front-.025,ink);
      }
    }
  }
  // Red lacquer altar, stepped gilt seats and three figures in the sanctuary.
  addBox(b,-3.2,3.2,1.74,2.65,dz-2.7,dz-.9,red);
  for(const y of [2.04,2.57]) addBox(b,-3.25,3.25,y,y+.11,dz-2.8,dz-.85,'#c59244');
  for(const cx of [-1.8,0,1.8]){
    const gold='#da9f44';
    const oval=(x,y,z,rx,ry,rz,hex,sub=0)=>addBlob(b,{x:x+cx,y,z:dz-1.8+z,
      rx,ry,rz,hex,sub,flattenBottom:1,jit:0});
    addPolyFrustum(b,{cx,cz:dz-1.8,y0:2.65,y1:2.89,r0:.58,r1:.69,sides:12,hex:gold});
    oval(0,3,0,.64,.22,.42,gold,1);
    oval(0,3.45,0,.42,.55,.35,gold,1);
    oval(0,4.08,0,.262,.31,.26,gold,1);
    oval(0,4.29,0,.259,.19,.256,'#352a26',1);
    oval(0,4.459,0,.105,.078,.1,ink);
    oval(0,4.05,.25,.031,.061,.039,'#fac66c');
    for(const k of [-1,1]){
      oval(k*.253,4.02,0,.05,.142,.062,gold);
      addStrut(b,[cx+k*.05,4.1,dz-1.543],[cx+k*.15,4.12,dz-1.581],.014,ink);
      addStrut(b,[cx+k*.33,3.69,dz-1.8],[cx+k*.46,3.22,dz-1.57],.124,gold);
      addStrut(b,[cx+k*.46,3.22,dz-1.57],[cx+k*.08,3.17,dz-1.42],.095,gold);
      oval(k*.08,3.17,.39,.135,.068,.09,'#ffc86f');
    }
  }
  for(let i=0;i<4;i++) addBox(b,-3.3-i*.14,3.3+i*.14,4.89+i*.15,5.04+i*.15,
    dz-2.95-i*.08,dz-.55+i*.08,[red,teal,'#c49b54',red][i]);
  // Ornate multi-bracket dapo dancheong frieze + glowing Daeungbojeon signboard plaque.
  const friezeTop = addDancheongBand(b, {
    cx: 0,
    cz: dz,
    halfX: hallHX + 0.1,
    halfZ: hallHZ + 0.1,
    y0: colTop,
    height: 1.08,
    dapoCountX: 9,
    dapoCountZ: 5,
  });
  // One paljak roof. Match the raised tile seams to the same four slope
  // samples as the underlying roof so the hips stay closed at the corners.
  const eave = friezeTop+.24;
  addPaljakRoof(b, {
    cz:dz, eaveX:10.6, eaveZ:6.9, ridgeX:6.2, eaveH:eave,
    ridgeH:9.65, topH:10.26, eaveLift:.76, ridgeLift:.28,
    xSegs:16, zSegs:4, gableSplit:.5, addGlow:false,
    tileHexA:'#3d4146', tileHexB:'#414448',
  });
  for(let i=-37;i<=37;i++){
    const u=i/38;
    for(const side of [-1,1]){
      const point=t=>{
        const x=u*(6.2+Math.max(0,2*t-1)*4.4);
        const h=eave+.76*(x/10.6)**2;
        const ridge=9.65+.28*Math.min(1,Math.abs(x)/6.2)**2;
        return [x,h+(ridge-h)*(1-t)**1.44+.027,dz+side*6.9*t];
      };
      for(let j=0;j<4;j++){
        const a=point(j/4), c=point((j+1)/4);
        for(const k of [-1,1]){
          const edge=([x,y,z])=>[x+k*.062,y-.022,z];
          const peak=([x,y,z])=>[x,y+.049,z];
          addQuad(b,edge(a),edge(c),peak(c),peak(a),k===side?'#5e6063':'#282c32');
        }
      }
      const [x,y,z]=point(1);
      addStrut(b,[x,y-.31,z],[x*.79,friezeTop-.06,dz+side*4.7],.063,i%2?teal:'#973d31');
    }
  }
  // Stacked bracket arms carry the eave beyond the pillars.
  for(let i=-8;i<=8;i++){
    const x=i*.94;
    for(let j=0;j<3;j++){
      const y=colTop+.11+j*.285, z=front+.48+j*.32;
      addBox(b,x-.105,x+.105,y,y+.19,front,z,teal);
      addBox(b,x-.24,x+.24,y+.15,y+.26,z-.22,z+.03,j===1?'#b78341':red);
      addBox(b,x-.068,x+.068,y+.024,y+.13,z,z+.028,'#ddbc76');
    }
  }
  addBox(b,-1,1,5.07,6.58,front+1.18,front+1.39,ink);
  addQuad(b,[-.94,5.13,-1.38],[.94,5.13,-1.38],[.94,6.52,-1.38],[-.94,6.52,-1.38],'#ffffff',BUCKET.GLOW);
  // 3) Courtyard Axis: Flagstone ceremonial walkway, octagonal Stone Lantern, 3-Story Pagoda, Bigak Stele.
  addFlagstoneWalkway(b, { x0: 0, z0: 17.2, x1: 0, z1: 0.4, width: 3.4, y: 0, seed: 3202 });
  addFlagstoneWalkway(b, { x0: -13.6, z0: 3.2, x1: 13.6, z1: 3.2, width: 2.2, y: 0, seed: 3203 });

  // Central octagonal granite stone lantern (seokdeung) on the sacred axis.
  addStoneLantern(b, { x: 0, z: 2.0, y: 0, scale: 1.12, glow: true, style: 'seokdeung' });

  // 3-Story Granite Pagoda (Samcheung Seoktap) on East side of courtyard (x = 7.2, z = 2.6).
  const px = 7.2;
  const pz = 2.6;
  addBox(b, px - 1.75, px + 1.75, 0, 0.45, pz - 1.75, pz + 1.75, '#9d978c', 0);
  addBox(b, px - 1.38, px + 1.38, 0.45, 1.05, pz - 1.38, pz + 1.38, '#aea89d', 0);
  addBox(b, px - 1.48, px + 1.48, 1.05, 1.24, pz - 1.48, pz + 1.48, '#c2bcb0', 0);
  let py = addPagodaTier(b, { cx: px, cz: pz, y0: 1.24, bodyW: 1.55, bodyH: 1.12, corbelH: 0.26, eaveW: 2.65, roofH: 0.42, topW: 1.15, addGlow: true });
  py = addPagodaTier(b, { cx: px, cz: pz, y0: py, bodyW: 1.22, bodyH: 0.88, corbelH: 0.22, eaveW: 2.15, roofH: 0.36, topW: 0.90 });
  py = addPagodaTier(b, { cx: px, cz: pz, y0: py, bodyW: 0.94, bodyH: 0.72, corbelH: 0.18, eaveW: 1.72, roofH: 0.32, topW: 0.65 });
  // Granite sangnyun finial.
  addPolyFrustum(b, { cx: px, cz: pz, y0: py, y1: py + 0.28, r0: 0.32, r1: 0.22, sides: 6, hex: '#b8b2a6' });
  addPolyFrustum(b, { cx: px, cz: pz, y0: py + 0.28, y1: py + 0.95, r0: 0.14, r1: 0.03, sides: 6, hex: '#7c766c', capTop: false });

  // Memorial Stele House (Bigak) on West courtyard (x = -7.6, z = 2.6).
  addMemorialStele(b, { x: -7.6, z: 2.6, y: 0, ry: 0, scale: 1.0, withPavilion: true, glow: true });

  // 4) Chimkyeru Two-Story Entrance Gate Pavilion on South axis (cx = 0, cz = 11.4).
  const cz = 11.4;
  // Twin stone side piers leaving a wide 4.8 m open central passage for players!
  addBox(b, -6.8, -2.6, 0, 1.05, cz - 2.2, cz + 2.2, '#9e988d', 0);
  addBox(b, 2.6, 6.8, 0, 1.05, cz - 2.2, cz + 2.2, '#9e988d', 0);
  // Crimson lower stilts.
  const cXs = [-6.2, -3.1, 3.1, 6.2];
  const cZs = [-1.8, 1.8];
  const cDeckY = 3.1;
  for (const lx of cXs) {
    for (const lz of cZs) {
      addEntasisPillar(b, lx, cz + lz, 1.05, cDeckY, 0.16, 0.18, 0.15, PALETTE.crimson, 8);
    }
  }
  // Upper Chimkyeru pavilion floor + columns + railings + warm lantern glow.
  addBox(b, -6.8, 6.8, cDeckY - 0.18, cDeckY + 0.14, cz - 2.35, cz + 2.35, PALETTE.walnut, 0);
  addBox(b, -6.6, 6.6, cDeckY + 0.14, cDeckY + 0.20, cz - 2.2, cz + 2.2, PALETTE.pineMaru, 0);
  const cColTop = cDeckY + 2.55;
  for (const lx of [-6.2, -3.1, 0, 3.1, 6.2]) {
    for (const lz of cZs) {
      addEntasisPillar(b, lx, cz + lz, cDeckY + 0.2, cColTop, 0.15, 0.16, 0.13, PALETTE.crimson, 6);
    }
  }
  addStrut(b, [-6.2, cDeckY + 0.85, cz + 1.8], [6.2, cDeckY + 0.85, cz + 1.8], 0.05, '#7a4d2f', 0);
  addStrut(b, [-6.2, cDeckY + 0.85, cz - 1.8], [6.2, cDeckY + 0.85, cz - 1.8], 0.05, '#7a4d2f', 0);
  addPolyFrustum(b, { cx: 0, cz, y0: cColTop - 0.85, y1: cColTop - 0.40, r0: 0.28, r1: 0.24, sides: 6, hex: PALETTE.glowWarm, bucket: BUCKET.GLOW });
  const cFriezeTop = addDancheongBand(b, {
    cx: 0,
    cz,
    halfX: 6.4,
    halfZ: 2.0,
    y0: cColTop,
    height: 0.68,
    dapoCountX: 7,
    dapoCountZ: 3,
    plaque: { side: 'S', width: 1.8, height: 0.65, y0: cColTop - 0.14, lit: true },
  });
  // Commons Daeheungsa_11-03927&8.JPG. Gabled roof and drum bay.
  addMatbaeRoof(b,{cz,ridgeHalf:7.9,slopeHalf:3.5,eaveH:cFriezeTop-.06,ridgeH:8.65,
    topH:9.25,rSegs:8,sSegs:4,tileHexA:'#414448',tileHexB:'#414448',addGlow:false,addJapsang:false,gableHex:'#844638'});
  for(let i=-26;i<=26;i++){
    const x=i*.29;
    const point=j=>{
      const t=j/4, u=(x/7.9)**2;
      const h=cFriezeTop-.06+.24*u;
      return [x,h+(8.65+.18*u-h)*(1-t)**1.38+.028,cz+t*3.5];
    };
    for(let j=0;j<4;j++){
      const a=point(j), c=point(j+1);
      addQuad(b,a,c,[c[0]+.088,c[1]+.032,c[2]],[a[0]+.088,a[1]+.032,a[2]],'#696967');
    }
  }
  for(const side of [-1,1]){
    const x=side*4.65;
    addBox(b,x-1.4,x+1.4,3.3,5.65,cz+1.6,cz+1.82,teal);
    for(let i=-5;i<=5;i++) addBox(b,x+i*.24-.025,x+i*.24+.025,3.3,5.65,cz+1.81,cz+1.87,red);
    for(let i=0;i<=18;i++){
      const u=side*i*.33;
      addBox(b,u-.04,u+.04,3.3,4.03,cz+1.8,cz+1.91,red);
    }
  }
  for (let j=0;j<24;j++){
    const rim=(k,z,r)=>[-1.55+r*Math.cos(k*Math.PI/12),4.42+r*Math.sin(k*Math.PI/12),cz+z];
    addQuad(b,rim(j,1.53,.94),rim(j+1,1.53,.94),rim(j+1,-.2,.94),rim(j,-.2,.94),j%2?red:ink);
    addQuad(b,rim(j,1.53,.94),rim(j+1,1.53,.94),rim(j+1,1.56,.85),rim(j,1.56,.85),'#bf9a55');
    const [x,y,z]=rim(j,1.56,.89);
    addBox(b,x-.025,x+.025,y-.025,y+.025,z,z+.036,'#5e4428');
    b.pushTri(0,rim(j,1.56,.85),rim(j+1,1.56,.85),rim(0,1.56,0),'#ba9060');
  }
  addBox(b,-2.36,-.74,3.3,3.63,cz-.21,cz+1.58,red);

  // 5) Hanok tiled temple enclosure walls with generous open side gateways.
  addStoneWall(b, { x0: -14.4, z0: -14.6, x1: 14.4, z1: -14.6, y: 0, height: 1.9, thick: 0.50, style: 'hanok' });
  addStoneWall(b, { x0: -14.4, z0: -14.6, x1: -14.4, z1: 1.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -14.4, z0: 5.0, x1: -14.4, z1: 11.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 14.4, z0: -14.6, x1: 14.4, z1: 1.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 14.4, z0: 5.0, x1: 14.4, z1: 11.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: -14.4, z0: 11.4, x1: -7.2, z1: 11.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });
  addStoneWall(b, { x0: 7.2, z0: 11.4, x1: 14.4, z1: 11.4, y: 0, height: 1.85, thick: 0.48, style: 'hanok' });

  // 6) Duryunsan Camellia & Korean Red Pine Temple Forest + park furniture & lanterns.
  const pines = [
    [-17.2, -14.8, 1.18, 3210],
    [-17.5, -5.8, 1.05, 3211],
    [17.2, -14.6, 1.15, 3212],
    [17.5, -5.2, 1.08, 3213],
    [-8.8, -16.4, 1.02, 3214],
    [9.2, -16.2, 1.06, 3215],
  ];
  for (const [x, z, s, seed] of pines) {
    addKoreanPine(b, { x, z, y: 0.05, scale: s, seed, detail: 'medium' });
  }

  const camellias = [
    [-17.2, 0.2, 1.05, 3220],
    [-17.0, 7.6, 1.12, 3221],
    [17.2, 0.4, 1.08, 3222],
    [17.0, 7.8, 1.04, 3223],
    [-11.8, 15.2, 0.98, 3224],
    [11.8, 15.2, 1.02, 3225],
  ];
  for (const [x, z, s, seed] of camellias) {
    addCamelliaTree(b, { x, z, y: 0.05, scale: s, seed });
  }

  addZelkovaTree(b, { x: -16.6, z: 14.8, y: 0.05, scale: 1.08, seed: 3230 });
  addZelkovaTree(b, { x: 16.6, z: 14.8, y: 0.05, scale: 1.05, seed: 3231 });

  // Approach benches and trail lamps.
  addParkBench(b, { x: -5.4, z: 15.2, y: 0.05, ry: 0, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 5.4, z: 15.2, y: 0.05, ry: 0, length: 2.0, style: 'timber' });
  addStoneLantern(b, { x: -3.2, z: 15.4, y: 0.05, scale: 0.95, glow: true, style: 'park' });
  addStoneLantern(b, { x: 3.2, z: 15.4, y: 0.05, scale: 0.95, glow: true, style: 'park' });
  addStoneLantern(b, { x: -11.4, z: -2.2, y: 0, scale: 0.95, glow: true, style: 'park' });
  addStoneLantern(b, { x: 11.4, z: -2.2, y: 0, scale: 0.95, glow: true, style: 'park' });

  const coll = [
    [-9.5, 9.5, -13.6, -2.53, 10.26],  // Daeungbojeon main hall
    [-7.0, -2.5, 9.1, 13.7, 9.2],    // Chimkyeru west pier wing (central x=-2.5..2.5 open!)
    [2.5, 7.0, 9.1, 13.7, 9.2],      // Chimkyeru east pier wing
    [5.4, 9.0, 0.8, 4.4, 6.8],       // 3-story granite pagoda
    [-9.4, -5.8, 0.8, 4.4, 4.8],     // Bigak stele pavilion
    [-0.6, 0.6, 1.4, 2.6, 3.3],      // Courtyard stone lantern
    [-14.7, 14.7, -15.0, -14.2, 2.0], // Rear temple wall
    [-14.8, -14.0, -14.6, 1.4, 2.0],  // West wall north
    [14.0, 14.8, -14.6, 1.4, 2.0],    // East wall north
  ];

  return { b, coll, plat, yOff: 0.0 };
}

// ============================================================================
// Site 3: Damyang Soswaewon Classical Bamboo Garden
// ============================================================================
function buildDamyangSoswaewon(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.72, metal: 0.04 },
    waterOpts: { rough: 0.10, metal: 0.20 },
    emissive: [0.76, 0.58, 0.28],
    seed: 3301,
  });

  const hx = 18;
  const hz = 15;
  const skirtDepth = Math.min(5.2, Math.max(3.8, Number((dem.drop + 1.8).toFixed(2))));

  // 1) Classical hillside garden plinth skirt (mossy garden earth + dressed granite retaining walls).
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: 0,
    skirtDepth,
    topHex: '#637648',
    sideHex: '#807a70',
    copingHex: '#a8a296',
    batter: 0.42,
    courses: 2,
  });

  // 2) Signature Aeyangdan Stepped Earthen-and-Tile Wall with Ogokmun Water Culvert.
  // North wall splits at x = 3.6..6.0 for the Ogokmun granite water culvert bridge!
  addStoneWall(b, { x0: -15.6, z0: -12.6, x1: 3.6, z1: -12.6, y: 0, height: 2.05, thick: 0.50, style: 'kkotdam' });
  addStoneWall(b, { x0: 6.0, z0: -12.6, x1: 15.2, z1: -12.6, y: 0, height: 1.95, thick: 0.50, style: 'kkotdam' });
  // Ogokmun water culvert lintel wall bridging over the incoming mountain brook at x = 3.6..6.0, z = -12.6!
  addBox(b, 3.4, 3.9, 0, 1.35, -13.0, -12.2, '#958f84', 0);
  addBox(b, 5.7, 6.2, 0, 1.35, -13.0, -12.2, '#958f84', 0);
  addBox(b, 3.4, 6.2, 1.15, 1.65, -12.92, -12.28, '#c9ab78', 0);
  addBox(b, 3.3, 6.3, 1.65, 2.02, -13.05, -12.15, PALETTE.giwaDark, 0);
  // Stepped West Aeyangdan wall descending along the bamboo path.
  addStoneWall(b, { x0: -15.6, z0: -12.6, x1: -15.6, z1: -2.0, y: 0, height: 1.85, thick: 0.46, style: 'hanok' });
  addStoneWall(b, { x0: -15.6, z0: -2.0, x1: -15.6, z1: 8.5, y: 0, height: 1.55, thick: 0.46, style: 'hanok' });

  // 3) Terraced Mountain Brook + Glossy Lotus Pool (BUCKET.WATER!).
  // Upper terraced brook flowing from Ogokmun (x = 4.8, z = -12.6) diagonally to the central lotus pool.
  const brookSegs = [
    { x0: 4.8, z0: -13.4, x1: 4.0, z1: -9.8, w: 1.15, y: 0.16 },
    { x0: 4.0, z0: -9.8, x1: 2.6, z1: -6.4, w: 1.25, y: 0.12 },
    { x0: 2.6, z0: -6.4, x1: 1.1, z1: -3.2, w: 1.35, y: 0.09 },
    { x0: 1.1, z0: -3.2, x1: -0.2, z1: 0.2, w: 1.45, y: 0.06 },
  ];
  for (let i = 0; i < brookSegs.length; i++) {
    const seg = brookSegs[i];
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * seg.w;
    const nz = (dx / len) * seg.w;
    addQuad(
      b,
      [seg.x0 - nx, seg.y, seg.z0 - nz],
      [seg.x1 - nx, seg.y, seg.z1 - nz],
      [seg.x1 + nx, seg.y, seg.z1 + nz],
      [seg.x0 + nx, seg.y, seg.z0 + nz],
      i % 2 === 0 ? '#245864' : '#2e6974',
      BUCKET.WATER
    );
    // Mossy granite stepping boulders flanking the brook cascade.
    addBoulder(b, { x: seg.x0 - nx * 1.18, y: seg.y + 0.18, z: seg.z0 - nz * 1.18, rx: 0.72, ry: 0.48, rz: 0.65, seed: 3340 + i * 7 });
    addBoulder(b, { x: seg.x1 + nx * 1.18, y: seg.y + 0.16, z: seg.z1 + nz * 1.18, rx: 0.68, ry: 0.44, rz: 0.62, seed: 3360 + i * 9 });
  }

  // Central Soswaewon Rectangular Lotus Pool (bangji) with glossy WATER surface & lotus pads.
  addLotusPond(b, {
    cx: -4.2,
    cz: 2.0,
    rx: 4.5,
    rz: 3.0,
    y: 0,
    shape: 'rect',
    withIsland: false,
    withBridge: false,
    lotusCount: 15,
    seed: 3308,
  });

  // Rustic Timber Footbridge crossing the brook from the bamboo plaza to Gwangpunggak.
  addArchedBridge(b, {
    x: 2.0,
    z: -4.2,
    y: 0.06,
    span: 6.2,
    width: 2.1,
    archRise: 0.74,
    ry: 0.32,
    style: 'timber',
    segs: 8,
  });

  // 4) Gwangpunggak Stream-Side Scholar's Pavilion (cx = 8.4, cz = -2.2).
  const gx = 8.4;
  const gz = -2.2;
  const gTop = addStonePodium(b, {
    cx: gx,
    cz: gz,
    halfX: 4.1,
    halfZ: 3.1,
    y0: 0,
    height: 1.25,
    skirtDepth: 0.4,
    stairs: [{ side: 'W', offset: 0, width: 1.9, steps: 5, run: 1.2 }],
    addGlow: false,
  });

  // Raised timber maru deck + walnut/crimson scholar's columns + cozy warm glowing ondol room.
  addBox(b, gx - 3.6, gx + 3.6, gTop, gTop + 0.16, gz - 2.6, gz + 2.6, PALETTE.pineMaru, 0);
  const gColTop = gTop + 2.75;
  for (const lx of [-3.3, -1.1, 1.1, 3.3]) {
    for (const lz of [-2.3, 2.3]) {
      addPolyFrustum(b, { cx: gx + lx, cz: gz + lz, y0: gTop + 0.12, y1: gTop + 0.28, r0: 0.20, r1: 0.16, sides: 6, hex: '#b6b0a4' });
      addEntasisPillar(b, gx + lx, gz + lz, gTop + 0.28, gColTop, 0.14, 0.15, 0.13, '#633c25', 6);
    }
  }
  // Enclosed ondol chamber in NE corner of Gwangpunggak with glowing hanji doors.
  addBox(b, gx - 1.1, gx + 3.2, gTop + 0.16, gColTop - 0.1, gz - 2.2, gz + 0.4, PALETTE.plaster, 0);
  addQuad(b, [gx - 0.75, gTop + 0.65, gz + 0.42], [gx + 1.0, gTop + 0.65, gz + 0.42], [gx + 1.0, gColTop - 0.45, gz + 0.42], [gx - 0.75, gColTop - 0.45, gz + 0.42], PALETTE.glowWarm, BUCKET.GLOW);
  addQuad(b, [gx - 1.12, gTop + 0.65, gz - 1.7], [gx - 1.12, gTop + 0.65, gz + 0.05], [gx - 1.12, gColTop - 0.45, gz + 0.05], [gx - 1.12, gColTop - 0.45, gz - 1.7], PALETTE.glowWarm, BUCKET.GLOW);
  // Open veranda timber railings overlooking the brook.
  addStrut(b, [gx - 3.3, gTop + 0.78, gz - 2.3], [gx - 3.3, gTop + 0.78, gz + 2.3], 0.045, '#7a4d2f', 0);
  addStrut(b, [gx - 3.3, gTop + 0.78, gz + 2.3], [gx + 3.3, gTop + 0.78, gz + 2.3], 0.045, '#7a4d2f', 0);
  addBox(b, gx - 3.55, gx + 3.55, gColTop - 0.24, gColTop, gz - 2.55, gz + 2.55, '#593722', 0);
  addPaljakRoof(b, {
    cx: gx,
    cz: gz,
    eaveX: 5.25,
    eaveZ: 4.15,
    ridgeX: 2.95,
    eaveH: gColTop - 0.05,
    ridgeH: 6.95,
    topH: 7.45,
    xSegs: 4,
    zSegs: 2,
    addGlow: true,
  });

  // 5) Jewoldang Upper Scholar's Study Hall (cx = -5.6, cz = -7.8).
  const jx = -5.6;
  const jz = -7.8;
  // Upper garden stone terrace beneath Jewoldang.
  addBox(b, -11.8, 0.6, 0, 0.45, -11.8, -3.6, '#b0a99c', 0);
  const jTop = addStonePodium(b, {
    cx: jx,
    cz: jz,
    halfX: 4.8,
    halfZ: 3.1,
    y0: 0.45,
    height: 1.0,
    skirtDepth: 0.4,
    stairs: [{ side: 'S', offset: 0, width: 2.2, steps: 4, run: 1.15 }],
  });
  const jColTop = jTop + 2.9;
  for (const lx of [-4.2, -1.4, 1.4, 4.2]) {
    for (const lz of [-2.4, 2.4]) {
      addEntasisPillar(b, jx + lx, jz + lz, jTop, jColTop, 0.15, 0.16, 0.14, '#5c3823', 6);
    }
  }
  addBox(b, jx - 4.4, jx + 4.4, jTop, jTop + 0.15, jz - 2.6, jz + 2.6, PALETTE.pineMaru, 0);
  addBox(b, jx - 4.1, jx + 4.1, jTop + 0.15, jColTop - 0.12, jz - 2.3, jz + 0.6, PALETTE.plaster, 0);
  for (const wx of [-2.7, 0, 2.7]) {
    addQuad(b, [jx + wx - 0.85, jTop + 0.68, jz + 0.62], [jx + wx + 0.85, jTop + 0.68, jz + 0.62], [jx + wx + 0.85, jColTop - 0.50, jz + 0.62], [jx + wx - 0.85, jColTop - 0.50, jz + 0.62], PALETTE.glowWarm, BUCKET.GLOW);
  }
  addBox(b, jx - 4.45, jx + 4.45, jColTop - 0.25, jColTop, jz - 2.6, jz + 2.6, '#4f311f', 0);
  addPaljakRoof(b, {
    cx: jx,
    cz: jz,
    eaveX: 6.1,
    eaveZ: 4.35,
    ridgeX: 3.6,
    eaveH: jColTop - 0.04,
    ridgeH: 7.95,
    topH: 8.65,
    eaveLift: 0.55,
    ridgeLift: 0.25,
    xSegs: 4,
    zSegs: 2,
    addGlow: true,
  });

  // 6) Daebongdae Hexagonal Bamboo Viewing Pavilion in SE garden corner (x = 10.6, z = 8.4).
  addJeongjaPavilion(b, {
    x: 10.6,
    z: 8.4,
    y: 0,
    radius: 2.45,
    sides: 6,
    ry: Math.PI / 6,
    podiumH: 0.55,
    colH: 2.35,
    roofH: 1.75,
    openBay: 2,
    glow: true,
  });

  // 7) Winding garden walkways (bamboo trail + stepping stones around the lotus pond).
  addFlagstoneWalkway(b, { x0: 1.8, z0: 14.4, x1: 2.0, z1: 7.4, width: 2.5, y: 0, seed: 3302 });
  addFlagstoneWalkway(b, { x0: 2.0, z0: 7.4, x1: 1.8, z1: 1.6, width: 2.1, y: 0, stepping: true, seed: 3303 });
  addFlagstoneWalkway(b, { x0: 2.0, z0: 7.4, x1: 7.8, z1: 8.2, width: 1.9, y: 0, stepping: true, seed: 3304 });
  addFlagstoneWalkway(b, { x0: 1.8, z0: 7.4, x1: -10.5, z1: 7.6, width: 2.0, y: 0, stepping: true, seed: 3305 });
  addFlagstoneWalkway(b, { x0: -10.5, z0: 7.6, x1: -10.5, z1: -2.2, width: 1.9, y: 0, stepping: true, seed: 3306 });

  // Stone garden tablet, timber benches, and lanterns.
  addMemorialStele(b, { x: 5.8, z: 11.4, y: 0, ry: -0.3, scale: 0.85, withPavilion: false });
  addParkBench(b, { x: -4.2, z: 6.4, y: 0, ry: Math.PI, length: 1.9, style: 'timber' });
  addParkBench(b, { x: -11.4, z: 2.4, y: 0, ry: Math.PI / 2, length: 1.8, style: 'granite' });
  addStoneLantern(b, { x: -0.4, z: 6.2, y: 0, scale: 0.90, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 4.4, z: 3.4, y: 0, scale: 0.92, glow: true, style: 'park' });
  addStoneLantern(b, { x: -10.2, z: -2.8, y: 0, scale: 0.92, glow: true, style: 'seokdeung' });
  addStoneLantern(b, { x: 5.2, z: -8.6, y: 0, scale: 0.90, glow: true, style: 'park' });

  // 8) Signature Lush Emerald Multi-Culm Damyang Bamboo Groves!
  const bambooGroves = [
    [-13.0, 11.4, 11, 2.2, 6.8, 3310],
    [-6.6, 11.8, 10, 2.1, 6.6, 3311],
    [-13.4, 4.6, 10, 1.9, 6.4, 3312],
    [-13.4, -7.8, 11, 2.0, 7.1, 3313],
    [13.8, -9.2, 11, 2.1, 7.2, 3314],
    [14.6, 1.8, 10, 1.9, 6.5, 3315],
    [14.4, 12.2, 9, 1.8, 6.1, 3316],
    [-1.4, -13.8, 10, 1.9, 6.9, 3317],
    [9.4, -13.8, 10, 1.9, 6.8, 3318],
  ];
  for (const [bx, bz, count, radius, height, bseed] of bambooGroves) {
    addBambooGrove(b, { x: bx, z: bz, y: 0, count, radius, height, seed: bseed });
  }

  // Flowering white plum (maehwa), crimson maples, and Korean pines.
  addCherryTree(b, { x: -11.4, z: -5.4, y: 0, scale: 0.92, blossomTint: 'white', seed: 3320 });
  addCherryTree(b, { x: 5.4, z: 6.2, y: 0, scale: 0.88, blossomTint: 'white', seed: 3321 });
  addMapleTree(b, { x: 8.6, z: -8.8, y: 0, scale: 0.94, variant: 'crimson', seed: 3322 });
  addMapleTree(b, { x: -10.8, z: 9.2, y: 0, scale: 0.90, variant: 'amber', seed: 3323 });
  addKoreanPine(b, { x: -14.8, z: -13.2, y: 0, scale: 1.05, seed: 3324, detail: 'low' });
  addKoreanPine(b, { x: 14.8, z: -13.2, y: 0, scale: 1.02, seed: 3325, detail: 'low' });

  const coll = [
    [-10.6, -0.6, -11.0, -4.6, 8.7], // Jewoldang upper study hall
    [4.2, 12.6, -5.4, 1.0, 7.5],     // Gwangpunggak stream pavilion
    [8.0, 13.2, 5.8, 11.0, 5.2],     // Daebongdae viewing pavilion
    [-8.9, 0.5, -1.2, 5.2, 1.0],     // Lotus pond basin
    [-15.9, 15.4, -13.0, -12.2, 2.2], // North Aeyangdan wall
    [-16.0, -15.2, -12.6, 8.5, 2.0],  // West Aeyangdan wall
  ];

  return { b, coll, yOff: -0.25 };
}

// ============================================================================
// Site 4: Gochang UNESCO Dolmen Park
// ============================================================================
function buildGochangDolmenPark(dem) {
  const b = createHeritageBuilder({
    matteOpts: { rough: 0.74, metal: 0.04 },
    emissive: [0.76, 0.58, 0.28],
    seed: 3401,
  });

  const hx = 20;
  const hz = 16;
  const skirtDepth = Math.min(5.0, Math.max(2.6, Number((dem.drop + 2.4).toFixed(2))));

  // 1) Open Bronze Age grassy meadow terrace plinth skirt.
  addTerrainPlinthSkirt(b, {
    x0: -hx,
    x1: hx,
    z0: -hz,
    z1: hz,
    topY: 0,
    skirtDepth,
    topHex: PALETTE.turfMid,
    sideHex: '#7d776d',
    copingHex: '#a59f94',
    batter: 0.40,
    courses: 2,
  });

  // Gentle grassy megalith meadow knoll under the northern dolmen cluster.
  addTumulusMound(b, {
    x: 1.5,
    z: -5.5,
    y: 0,
    rx: 13.8,
    rz: 6.4,
    h: 0.65,
    exponent: 0.85,
    segs: 18,
    rings: 4,
    baseCurb: false,
    grassHex: '#5c773d',
    sunHex: '#76934c',
    shadeHex: '#465e30',
    sink: 0.08,
    seed: 3402,
  });

  // 2) 6 Sculptural Bronze Age Granite Dolmens (table-type takjasik + massive southern badukpansik).
  addDolmen(b, { x: -1.8, z: -4.4, y: 0.52, ry: 0.14, capW: 5.8, capD: 3.7, capH: 1.38, supportH: 2.15, style: 'table', seed: 3411 });
  addDolmen(b, { x: 6.6, z: -5.2, y: 0.48, ry: -0.22, capW: 5.4, capD: 3.9, capH: 1.72, supportH: 0.92, style: 'capstone', seed: 3412 });
  addDolmen(b, { x: -10.2, z: -5.8, y: 0.25, ry: 0.35, capW: 4.3, capD: 2.9, capH: 1.12, supportH: 1.72, style: 'table', seed: 3413 });
  addDolmen(b, { x: 12.6, z: -1.6, y: 0.06, ry: -0.45, capW: 3.9, capD: 2.8, capH: 1.38, supportH: 0.78, style: 'capstone', seed: 3414 });
  addDolmen(b, { x: -11.4, z: 1.8, y: 0.0, ry: 0.20, capW: 3.7, capD: 2.6, capH: 1.05, supportH: 1.35, style: 'table', seed: 3415 });
  addDolmen(b, { x: 3.2, z: 3.6, y: 0.0, ry: -0.18, capW: 3.5, capD: 2.5, capH: 1.18, supportH: 0.72, style: 'capstone', seed: 3416 });

  // Scattered fieldstone accent boulders around meadow margins.
  addBoulder(b, { x: -6.4, y: 0.22, z: -10.8, rx: 1.25, ry: 0.65, rz: 0.95, seed: 3417 });
  addBoulder(b, { x: 11.8, y: 0.20, z: -9.8, rx: 1.35, ry: 0.72, rz: 1.05, seed: 3418 });

  // 3) Thatched Bronze Age Viewing Shelter (reconstructed prehistoric timber & reed-thatch pavilion) at SW (-11.6, 9.2).
  const sx = -11.6;
  const sz = 9.2;
  // Compacted earth & fieldstone plinth circle.
  addPolyFrustum(b, { cx: sx, cz: sz, y0: 0, y1: 0.32, r0: 3.65, r1: 3.45, sides: 10, hex: '#9c968a', altHex: '#8e887d' });
  addPolyFrustum(b, { cx: sx, cz: sz, y0: 0.32, y1: 0.40, r0: 3.25, r1: 3.25, sides: 10, hex: '#8e6d48' });
  // 6 rough-hewn timber posts + open interior bench ring + warm hanging hearth lantern.
  const nPosts = 6;
  const postR = 2.75;
  const eaveY = 2.85;
  for (let i = 0; i < nPosts; i++) {
    const a = (i / nPosts) * Math.PI * 2 + Math.PI / 6;
    const px = sx + Math.cos(a) * postR;
    const pz = sz + Math.sin(a) * postR;
    addCurvedLogPillar(b, px, pz, 0.38, eaveY, 0.14, 0.11, Math.cos(a) * 0.08, Math.sin(a) * 0.08, '#664930', 5);
    // Horizontal ring tie-beam to next post.
    const a2 = ((i + 1) / nPosts) * Math.PI * 2 + Math.PI / 6;
    addStrut(b, [px, eaveY - 0.12, pz], [sx + Math.cos(a2) * postR, eaveY - 0.12, sz + Math.sin(a2) * postR], 0.08, '#5a3f28', 0);
  }
  // Layered golden-brown conical reed-thatch roof (choga style) rising to 5.45 m.
  addPolyFrustum(b, { cx: sx, cz: sz, y0: eaveY - 0.25, y1: eaveY + 0.65, r0: 3.85, r1: 3.15, sides: 12, hex: '#8f784d', altHex: '#846d44', capTop: false });
  addPolyFrustum(b, { cx: sx, cz: sz, y0: eaveY + 0.60, y1: eaveY + 1.55, r0: 3.25, r1: 1.95, sides: 12, hex: '#9e8658', altHex: '#927b50', capTop: false });
  addPolyFrustum(b, { cx: sx, cz: sz, y0: eaveY + 1.50, y1: eaveY + 2.40, r0: 2.02, r1: 0.48, sides: 12, hex: '#ab9262', altHex: '#9f8759', capTop: false });
  addPolyFrustum(b, { cx: sx, cz: sz, y0: eaveY + 2.35, y1: eaveY + 2.68, r0: 0.56, r1: 0, sides: 10, hex: '#7c653e', capTop: false });
  // Warm interior hanging shelter lantern.
  addStrut(b, [sx, eaveY + 0.2, sz], [sx, eaveY - 0.45, sz], 0.03, '#443020', 0);
  addPolyFrustum(b, { cx: sx, cz: sz, y0: eaveY - 0.92, y1: eaveY - 0.45, r0: 0.28, r1: 0.22, sides: 6, hex: PALETTE.glowWarm, bucket: BUCKET.GLOW });

  // 4) UNESCO Heritage Memorial Stele & Info Plaza at SE (x = 9.8, z = 9.4).
  addBox(b, 6.2, 13.8, 0, 0.09, 6.4, 12.6, '#b6b0a4', 0);
  addMemorialStele(b, { x: 10.2, z: 9.2, y: 0.09, ry: -0.25, scale: 1.15, withPavilion: false });
  // Timber UNESCO interpretation board with subtle warm accent strip.
  addPillar(b, 7.1, 7.26, 0.09, 2.05, 7.5, 7.66, '#583d27', 0);
  addPillar(b, 8.74, 8.9, 0.09, 2.05, 7.5, 7.66, '#583d27', 0);
  addBox(b, 7.1, 8.9, 1.0, 1.95, 7.52, 7.64, '#dfd8ca', 0);
  addQuad(b, [7.22, 1.72, 7.65], [8.78, 1.72, 7.65], [8.78, 1.88, 7.65], [7.22, 1.88, 7.65], PALETTE.glowWarm, BUCKET.GLOW);
  addParkBench(b, { x: 11.4, z: 11.4, y: 0.09, ry: Math.PI, length: 2.0, style: 'timber' });
  addParkBench(b, { x: 7.8, z: 11.4, y: 0.09, ry: Math.PI, length: 2.0, style: 'timber' });

  // 5) Flagstone & Stepping-Stone Heritage Park Walkways (fully connected walkable loop!).
  addFlagstoneWalkway(b, { x0: 0, z0: 15.4, x1: 0, z1: 8.6, width: 3.0, y: 0, seed: 3403 });
  addFlagstoneWalkway(b, { x0: 0, z0: 8.6, x1: -7.8, z1: 9.2, width: 2.2, y: 0, seed: 3404 });
  addFlagstoneWalkway(b, { x0: 0, z0: 8.6, x1: 6.4, z1: 9.2, width: 2.2, y: 0, seed: 3405 });
  addFlagstoneWalkway(b, { x0: 0, z0: 8.6, x1: -5.6, z1: 1.4, width: 2.0, y: 0, stepping: true, seed: 3406 });
  addFlagstoneWalkway(b, { x0: -5.6, z0: 1.4, x1: 2.2, z1: -0.4, width: 2.0, y: 0, stepping: true, seed: 3407 });
  addFlagstoneWalkway(b, { x0: 2.2, z0: -0.4, x1: 9.6, z1: 3.4, width: 2.0, y: 0, stepping: true, seed: 3408 });
  addFlagstoneWalkway(b, { x0: 9.6, z0: 3.4, x1: 9.2, z1: 6.6, width: 2.0, y: 0, stepping: true, seed: 3409 });

  // Low fieldstone park entrance walls along South margin.
  addStoneWall(b, { x0: -18.5, z0: 14.8, x1: -4.2, z1: 14.8, y: 0, height: 0.95, thick: 0.52, style: 'terrace' });
  addStoneWall(b, { x0: 4.2, z0: 14.8, x1: 18.5, z1: 14.8, y: 0, height: 0.95, thick: 0.52, style: 'terrace' });

  // 6) Mature Korean Zelkova & Red Pine Groves + Warm Trail Lamps.
  addZelkovaTree(b, { x: -15.6, z: -10.8, y: 0, scale: 1.15, seed: 3420 });
  addZelkovaTree(b, { x: 15.8, z: -10.2, y: 0, scale: 1.12, seed: 3421 });
  addZelkovaTree(b, { x: 15.6, z: 5.4, y: 0, scale: 1.06, seed: 3422 });

  const pines = [
    [-16.4, -2.4, 1.05, 3430],
    [-8.6, -12.6, 1.08, 3431],
    [1.6, -13.2, 1.12, 3432],
    [10.2, -12.6, 1.04, 3433],
    [-16.8, 12.2, 0.96, 3434],
  ];
  for (const [px, pz, ps, pseed] of pines) {
    addKoreanPine(b, { x: px, z: pz, y: 0, scale: ps, seed: pseed, detail: 'medium' });
  }

  // Park trail lamps softly lighting paths and megaliths at night.
  const lamps = [
    [-2.4, 13.4],
    [2.4, 13.4],
    [-5.8, 7.6],
    [5.6, 7.6],
    [-5.8, -1.6],
    [8.2, 1.0],
  ];
  for (const [lx, lz] of lamps) {
    addStoneLantern(b, { x: lx, z: lz, y: 0, scale: 0.95, glow: true, style: 'park' });
  }
  addParkBench(b, { x: -2.8, z: 6.2, y: 0, ry: 0, length: 1.9, style: 'granite' });

  const coll = [
    [-4.8, 1.2, -6.4, -2.4, 4.2],    // Dolmen #1 (hero table)
    [3.8, 9.4, -7.2, -3.2, 3.3],     // Dolmen #2 (hero capstone)
    [-12.4, -8.0, -7.4, -4.2, 3.2],  // Dolmen #3
    [10.6, 14.6, -3.1, -0.1, 2.5],   // Dolmen #4
    [-13.3, -9.5, 0.4, 3.2, 2.6],    // Dolmen #5
    [1.4, 5.0, 2.3, 4.9, 2.2],       // Dolmen #6
    [-15.2, -8.0, 5.6, 12.8, 5.6],   // Thatched Bronze Age viewing shelter
    [9.2, 11.2, 8.2, 10.2, 3.4],     // UNESCO memorial stele
  ];

  return { b, coll, yOff: 0.0 };
}

// ============================================================================
// Site Definitions, Generation, Contribution Manifests & Batch Manifest Output
// ============================================================================

const SITES = [
  {
    id: 'suncheon-seonamsa-seungseongyo',
    prefix: 'seonamsa',
    name: '순천 선암사 승선교와 강선루 계곡공원',
    enName: 'Suncheon Seonamsa Seungseongyo Bridge & Valley Park',
    gu: '전남 순천시',
    enGu: 'Suncheon, Jeonnam',
    lat: 34.99187,
    lon: 127.34510,
    hx: 18,
    hz: 15,
    build: buildSuncheonSeonamsa,
    notes: 'Original procedural GLB exterior of Suncheon Seonamsa Seungseongyo Bridge (Treasure No. 400, UNESCO Sansa), Gangseollu two-story valley pavilion, rocky mountain stream with glossy water bucket, autumn crimson maples, Korean red pines, stone lanterns, and terrain plinth skirt generated by scripts/gen-honam-heritage-parks.mjs. Bridge dimensions 14 x 4 x 4.7 m from ko.wikipedia.org/wiki/순천_선암사_승선교. Masonry and pendant based on Wikimedia Commons Seonamsa_Seungseongyo_11-06765.JPG, no photo pixels used. Individual stones, pavilion, approaches, bank lighting and terrain are estimates.',
  },
  {
    id: 'haenam-daeheungsa-daeungbojeon',
    prefix: 'daeheungsa',
    name: '해남 대흥사 대웅보전과 두륜산 사찰숲',
    enName: 'Haenam Daeheungsa Daeungbojeon & Temple Forest',
    gu: '전남 해남군',
    enGu: 'Haenam, Jeonnam',
    lat: 34.47636,
    lon: 126.61595,
    hx: 20,
    hz: 18,
    build: buildHaenamDaeheungsa,
    notes: 'Original procedural GLB exterior of Haenam Daeheungsa Daeungbojeon Hall (UNESCO Sansa, Historic Site No. 508), Chimgyeru gabled pavilion with drum, courtyard octagonal stone lantern, three-story granite pagoda, memorial stele pavilion, hanok temple walls, Duryunsan camellia and Korean red pine forest, and sloped terrain plinth skirt generated by scripts/gen-honam-heritage-parks.mjs. Single hip and gable roof, open doors and plaques based on Wikimedia Commons Daeheungsa_11-03921&2.JPG and Daeheungsa_11-03927&8.JPG. No photo pixels used. Dimensions, altar, lighting, lettering and site plan are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'damyang-soswaewon',
    prefix: 'soswaewon',
    name: '담양 소쇄원 대나무 정원',
    enName: 'Damyang Soswaewon Classical Bamboo Garden',
    gu: '전남 담양군',
    enGu: 'Damyang, Jeonnam',
    lat: 35.18363,
    lon: 127.01218,
    hx: 18,
    hz: 15,
    build: buildDamyangSoswaewon,
    notes: 'Original procedural GLB exterior of Damyang Soswaewon Classical Bamboo Garden (Scenic Site No. 40), featuring Gwangpunggak stream pavilion, Jewoldang upper study hall, Daebongdae viewing pavilion, Aeyangdan stepped earthen-and-tile wall with Ogokmun water culvert, terraced mountain brook and glossy lotus pool, rustic timber footbridge, emerald bamboo groves, white plum and maple trees, stone lanterns, and terrain plinth skirt generated by scripts/gen-honam-heritage-parks.mjs. Dimensions, facade details, and garden layout are estimated from public cultural heritage descriptions (est, approxFacade, approxDims).',
  },
  {
    id: 'gochang-dolmen-park',
    prefix: 'gochang',
    name: '고창 고인돌 유적 공원',
    enName: 'Gochang UNESCO Dolmen Park',
    gu: '전북 고창군',
    enGu: 'Gochang, Jeonbuk',
    lat: 35.44171,
    lon: 126.65248,
    hx: 20,
    hz: 16,
    build: buildGochangDolmenPark,
    notes: 'Original procedural GLB exterior of Gochang UNESCO Dolmen Park (Historic Site No. 391), featuring six Bronze Age northern table-type and southern capstone granite dolmens on an open grassy megalith meadow, flagstone and stepping-stone walkways, thatched Bronze Age viewing shelter, stone heritage stele, mature zelkova and Korean red pine groves, park benches, warm trail lamps, and terrain plinth skirt generated by scripts/gen-honam-heritage-parks.mjs. Plate edges and supports reference https://commons.wikimedia.org/wiki/File:Korea-Gwangju-Gochang_Dolmens_5349-06.JPG without photo pixels. Dimensions, rock shapes, lighting and park layout are estimates (est, approxFacade, approxDims).',
  },
];

// Keep both inscriptions and the hanji lattice in the existing glow draw.
// The bottom right swatch is reserved for the small courtyard lights.
async function hallDetails(file) {
  const { NodeIO } = await import('@gltf-transform/core');
  const { KHRMeshQuantization } = await import('@gltf-transform/extensions');
  const { default: sharp } = await import('sharp');
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  const doc = await io.read(file);
  const glow = doc.getRoot().listMeshes().find(m=>m.getName()==='daeheungsa_glow').listPrimitives()[0];
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'+
    '<defs><pattern id="wood" width="24" height="40" patternUnits="userSpaceOnUse">'+
    '<rect width="24" height="40" fill="#aa8e6b"/><path d="M0 0L24 40M0 40L24 0M12 0V40" stroke="#39241f" stroke-width="3"/></pattern></defs>'+
    '<rect width="512" height="512" fill="#281a15"/><rect x="6" y="6" width="314" height="244" fill="none" stroke="#a46533" stroke-width="6"/>'+
    '<g font-family="Noto Serif CJK KR" font-size="108" font-weight="bold" text-anchor="middle" fill="#f0d6ad">'+
    '<text x="163" y="112">寶大</text><text x="163" y="226">殿雄</text><text x="225" y="394">樓溪枕</text></g>'+
    '<rect x="344" width="168" height="292" fill="url(#wood)"/><rect y="424" width="512" height="88" fill="#efc481"/></svg>';
  const tex=doc.createTexture('Daeungbojeon and Chimgyeru').setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png');
  const uv=[], pos=glow.getAttribute('POSITION');
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]);
    if(z===-1380) uv.push(x<0?4:322,y<5800?252:4);
    else if(z===-2920) uv.push(356+144*(Math.round(Math.abs(x)/600)%2),y<3000?288:4);
    else if(z===13790) uv.push(x<0?9:438,y<5800?414:286);
    else uv.push(256,468);
  }
  glow.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0])
    .setArray(Float32Array.from(uv,v=>v/512)));
  glow.getMaterial().setBaseColorTexture(tex).setEmissiveTexture(tex).setEmissiveFactor([.5,.39,.27]);
  await io.write(file,doc);
}

async function exportPark(site, b) {
  const outPath = path.join(REPO_ROOT, 'public/models/heroes', `${site.id}.glb`);
  const detail = ['haenam-daeheungsa-daeungbojeon','gochang-dolmen-park','suncheon-seonamsa-seungseongyo'].includes(site.id);
  const stats = await exportHeritageGlb(b, { prefix: site.prefix, outPath, millimetres: detail });
  if (site.prefix === 'daeheungsa') await hallDetails(outPath);
  if (detail) stats.bytes = markHeritageGlb(site.id, outPath);
  return stats;
}

async function main() {
  const landmarks = [];

  for (const site of SITES) {
    const [cx, cz] = latLonToXZ(site.lat, site.lon, REPO_ROOT);
    const demPts = [
      [cx, cz],
      [cx - site.hx, cz - site.hz],
      [cx + site.hx, cz - site.hz],
      [cx + site.hx, cz + site.hz],
      [cx - site.hx, cz + site.hz],
    ];
    const ys = sampleDemPoints(demPts, CACHE_DIR);
    const centerY = ys[0];
    const minCorner = Math.min(...ys.slice(1));
    const maxCorner = Math.max(...ys.slice(1));
    const dem = {
      center: Number(centerY.toFixed(2)),
      drop: Math.max(0, centerY - minCorner),
      rise: Math.max(0, maxCorner - centerY),
    };

    const { b, coll, yOff, plat } = site.build(dem);
    const stats = await exportPark(site, b);

    const halfDiag = Math.hypot(stats.spanX, stats.spanZ) / 2;
    const h = Number(stats.maxY.toFixed(2));
    const r = Math.ceil(halfDiag + 1);
    const exclusionRadius = Math.ceil(halfDiag + 2);
    const treeClearRadius = Math.ceil(halfDiag + 3);

    // Write CC-BY-SA-4.0 contribution manifest (origin is [lon, lat], longitude FIRST!).
    const contribDoc = {
      id: site.id,
      kind: 'landmark',
      name: `${site.enName} (${site.name})`,
      files: [`models/heroes/${site.id}.glb`],
      license: 'CC-BY-SA-4.0',
      attribution: 'KO-OP (yj-yu/koreaworld-rpg)',
      author: 'yj-yu',
      ownWork: true,
      noBrands: true,
      aiAssisted: true,
      origin: [site.lon, site.lat],
      notes: site.notes,
    };
    const contribPath = path.join(REPO_ROOT, 'contributions/assets', `${site.id}.json`);
    fs.mkdirSync(path.dirname(contribPath), { recursive: true });
    fs.writeFileSync(contribPath, JSON.stringify(contribDoc, null, 2) + '\n', 'utf8');

    landmarks.push({
      hero: {
        id: site.id,
        name: site.name,
        gu: site.gu,
        lat: site.lat,
        lon: site.lon,
        h,
        exclusionRadius,
        kr: 1,
        est: 1,
      },
      demY: dem.center,
      meta: {
        id: site.id,
        r,
        far: false,
        near: 1600,
        pre: 300,
        ev: 600,
        approxFacade: true,
        approxDims: true,
        emissiveNight: 1.25,
        glb: `models/heroes/${site.id}.glb`,
        ry: 0,
        coll,
        plat,
        yOff,
      },
      treeClear: [site.lat, site.lon, treeClearRadius, `지방 랜드마크 ${site.name}`],
      i18n: {
        [site.name]: site.enName,
        [site.gu]: site.enGu,
      },
    });

    console.log(
      `[gen-honam] ${site.id}: ${(stats.bytes / 1024).toFixed(1)} KB, ${stats.triangles} tris, ` +
      `${stats.drawCalls} draws, span=${stats.spanX.toFixed(1)}x${stats.spanZ.toFixed(1)}m, ` +
      `y=[${stats.minY.toFixed(2)}, ${stats.maxY.toFixed(2)}], demY=${dem.center}, yOff=${yOff}, r=${r}`
    );
  }

  const batchDoc = {
    batch: 'honam-heritage-parks',
    testFile: 'tests/honam-heritage-parks.mjs',
    landmarks,
  };
  const batchPath = path.join(REPO_ROOT, 'scripts/regional-landmarks/batches/honam-heritage-parks.json');
  fs.mkdirSync(path.dirname(batchPath), { recursive: true });
  fs.writeFileSync(batchPath, JSON.stringify(batchDoc, null, 2) + '\n', 'utf8');
  console.log(`[gen-honam] Wrote batch manifest: ${path.relative(REPO_ROOT, batchPath)}`);
}

if (process.argv.includes('--daeheungsa-only')) {
  const site = SITES[1];
  const { b } = site.build({ drop: 4 });
  console.log(await exportPark(site, b));
} else if (process.argv.includes('--seonamsa-only')) {
  const site = SITES[0];
  const { b } = site.build({ drop: 4 });
  console.log(await exportPark(site, b));
} else if (process.argv.includes('--gochang-only')) {
  // The current DEM at Gochang uses the minimum 2.6 m skirt.
  const site = SITES.find(s => s.id === 'gochang-dolmen-park');
  const { b } = site.build({ drop: 0 });
  console.log(await exportPark(site, b));
} else await main();
