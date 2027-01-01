// Offline only. Fold Blender's arcade and quay details into the terminal palette.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { exportHeritageGlb, hexToLinear } from './heritage-park-kit.mjs';
import { dropHidden } from './drop-hidden.mjs';
import { detailLast } from './detail-last.mjs';
import { markHeritageGlb } from './heritage-watermark.mjs';
import { buildHonamPatch, HONAM_OVERRIDES } from '../patches/place-honam-landmarks.mjs';

// Existing curb cones, keeping all three door pairs clear.
export const bollards = [-4,-1.6,1.94,4.1,6.15,8.35,11.2,13.5,15.58,17.72,20.4,22.4];

export async function writeTerminal(b, id) {
  const dir = mkdtempSync(join(tmpdir(), 'seongsanpo-'));
  try {
    const data = join(dir, 'details.json');
    const script = fileURLToPath(new URL('../blender/gen_hero_ferry_seongsanpo.py', import.meta.url));
    execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
      '--python-exit-code', '1', '-P', script, '--', data], { stdio: 'inherit' });
    for (const [color, kind, points, normals] of JSON.parse(readFileSync(data, 'utf8'))) {
      b.pushIndexedMesh(kind, points, normals, points.map(() => hexToLinear(color)), points.map((_, i) => i));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const out = join(process.env.HERO_OUT || 'public/models/heroes', id + '.glb');
  await exportHeritageGlb(b, { prefix: id, outPath: out, quantum: .002, oneDraw: true });
  const { after } = await dropHidden(out, { width: 1, indoors: 12 });
  const { standard } = await detailLast(out, { width: 1, closeOnMobile: 260, least: 0 });
  await nightPalette(out);
  const bytes = markHeritageGlb(id, out);
  if (!process.env.HERO_OUT) place(id);
  console.log(JSON.stringify({ id, bytes, standard, after }));
}

// The shared one-draw palette uses a four-texel strip for finish and
// night emission. V is free. Give signs, glazing and recessed lamps
// independent night values without changing the daytime vertex colours.
async function nightPalette(file) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(file);
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const uv = prim.getAttribute('TEXCOORD_0'), colors = prim.getAttribute('COLOR_0');
  const glow = prim.getMaterial().getEmissiveTexture();
  const samples = [
    [223,211,193], [137,169,205], [183,195,212], [169,149,111],
    [127,153,154], [104,109,116], [102,123,147], [52,52,50],
  ];
  for (let i=0; i<uv.getCount(); i++) {
    const [u] = uv.getElement(i, []);
    if (Math.floor(4*u)!==2) continue;
    const [r,g,b] = colors.getElement(i, []);
    // In the glow band, linear vertex colours identify ceiling lamps,
    // sign faces, threshold edges, glazing and the existing blue lettering.
    const row = r > .97 ? 0 : r > .74 ? 2 : r > .63 ? 7 : r > .37 ? 3 : r > .24 ? 4 :
      r > .12 ? 5 : b > .30 ? 1 : g > .122 ? 6 : 7;
    uv.setElement(i,[u,(row+.5)/samples.length]);
  }
  const raw = Buffer.alloc(12*samples.length);
  samples.forEach((rgb,j) => raw.set(rgb,12*j+6));
  glow.setImage(await sharp(raw,{raw:{width:4,height:samples.length,channels:3}}).png().toBuffer());
  await io.write(file,doc);
}


// The terminal sits on the existing flat quay. Keep the collision frame,
// neighbouring road, terrain and dock selection independent of this model.
function place(id) {
  const prior = HONAM_OVERRIDES[id];
  const coll = prior.meta.coll.slice(0, 48);
  if (prior.meta.ry !== 0 || prior.meta.yOff !== -3 ||
      coll[14][0] !== 29.4 || coll[39][3] !== 20.5 || coll[47][2] !== 18.9)
    throw Error('Unexpected Seongsanpo terminal footprint');
  const round = x => +x.toFixed(3);
  const ring = (n, r, offset = 0) => Array.from({length:n}, (_, i) => {
    const a = 2*Math.PI*(i + offset)/n;
    return [round(-28.8+r*Math.sin(a)), round(-.6+r*Math.cos(a))];
  });
  const rect = (a,b,p,q) => [[a,p],[b,p],[b,q],[a,q]];
  const floor = (h,...r) => ({pts:rect(...r), h});
  const stairs = (h, rise, run, a, b, p, q) =>
    ({pts:rect(a,b,p,q), slope:[h,-rise/run,-q,0,0,rise]});

  coll[0] = {pts:ring(10,13.5/Math.cos(Math.PI/10),.5), h:8};
  // Keep both broad arch walls behind the door hardware.
  for (const p of coll[0].pts) if (p[1]>12) p[1]=13.1;
  for (const s of [-1,1]) {
    const pts = [[3.59,12.9],[4.39,12.9],[5.07,15],[4.43,17.6]];
    coll[s>0 ? 1 : 2]={pts:pts.map(([x,z])=>[round(-28.8+s*x),z]),h:3.4};
  }
  coll[14]=[29.4,39.2,10,15.16,8.2];
  coll[15]=[29.4,30.68,15,17.6,8.2];
  coll[16]=[37.92,39.2,15,17.6,8.2];
  coll[11] = {pts:ring(20,18.2), h:.3};
  // The old six .6 m stair blocks stopped the player before each group of
  // three treads. Keep the side rails solid, let the stepped deck set height.
  for (let i=0; i<3; i++) for (const [k,x] of [25.4,27.1].entries())
    coll[32+2*i+k] = [x-.05,x+.05,round(13.76-i*2.04),round(15.8-i*2.04),round(3.22+i*1.2)];
  coll.push([24.7,27.2,6.43,6.53,5.8,null,4.78]);
  coll.push([-25.21,-25.09,16.1,19.4,1.47]);
  for (let i=0; i<8; i++) for (const z of [-38.9,-34.9]) {
    const x=-59.55+6*i;
    coll.push([round(x-.07),round(x+.07),round(z-.07),round(z+.07),2.2]);
  }
  for (let i=0; i<4; i++) for (const x of [28.7,35.7]) {
    const z=-45.8+4.8*i;
    coll.push([round(x-.09),round(x+.09),round(z-.09),round(z+.09),2.6]);
  }
  coll.push([-5.22,-.72,20.24,20.36,1.23]);
  for (const x of bollards) coll.push([round(x-.06),round(x+.06),20.79,20.91,.8]);
  const frames = coll.length;
  for (const x of [9,16]) coll.push([x-1.56,x+1.56,-36.276,-36,2.78]);
  for (const x of [.6,9.8,19]) coll.push([round(x-1),round(x+1),19,19.18,2.95]);
  coll.push([32.45,35.55,-27.28,-27,2.78]);
  const step = (4.8-1.03)/19;
  const plat = [
    stairs(.18,.17,.42,26,40.4,17.9,20.42),
    floor(1.03,26,40.4,17.6,17.9), floor(1.03,25,29.4,15.6,18),
    floor(1.2,30.4,38.2,15,17.6),
    stairs(1.03+step,step,.34,25.4,27.1,9.7,15.8),
    floor(4.8,24.7,27.2,6.4,9.7),
    floor(.14,-5.6,24.6,20.5,20.95), floor(.28,-5.6,24.6,19,20.5),
    {pts:ring(40,18.2),d:.30}, {pts:ring(40,16.6),d:.50},
    floor(.51,-32.85,-24.75,12.84,17.1), floor(.34,-32.85,-24.75,17.1,17.82),
    floor(.17,-32.85,-24.75,17.82,18.56),
  ];
  const arch = (x,p,q,bands) => bands.flatMap(([u,h]) => u ?
    [[x-4,round(x-u),p,q,h,5.5],[round(x+u),x+4,p,q,h,5.5]] : [[x-4,x+4,p,q,h,5.5]]);
  const viewWalls = [
    // Match the soffits, away from the walking plane. The camera
    // otherwise exits through the curved reveals when looking sideways.
    ...arch(34.3,15,17.62,[[3.31,1.2],[2.63,3.46],[1.76,4.27],[0,4.94]]),
    ...arch(-28.8,12.98,17.64,[[3.2,.5],[2.64,2.43],[1.87,3.3],[0,3.98]]),
    [24.6,25.11,6.5,12.12,3.18,4.55], [24.6,25.13,13.57,14.14,1,7.6],
    [25.4,27.1,9.68,10.78,3.74,4.64],[25.4,27.1,10.78,11.8,3.08,4.01],
    [-59.6,-14.7,-39,-34.8,2.04,3.55], [28.4,36,-46,-26.8,2.35,3.50],
    [5.4,19.4,-38,-36,3.04,3.3], [-13.4,-5.7,12.6,19.4,3.38,3.9],
  ];
  const viewColl = coll.flatMap((_, i) =>
    i <= 10 || i >= 12 && i <= 24 && i !== 17 || i >= 40 && i <= 43 || i >= frames ? [i] : []);
  const patch = {
    ...prior,
    why:'Same pivot and axes. White arcade and doors from VisitJeju CNTS_000000000022377. Restore walkable front steps, stair, ticket terrace and quay columns. Both game ground modes are level at the quay doors.',
    meta:{...prior.meta, coll, plat, viewColl, viewWalls, walkSlope:true},
    hero:{...prior.hero, excludeYards:true},
  };
  const indent = obj => JSON.stringify(obj,null,1).replaceAll('\n','\n ')
    .replace(/\[\s*(-?[\d.]+(?:,\s+-?[\d.]+)*)\s*\]/g,(_,v)=>'['+v.replace(/\s+/g,' ')+']');
  const original=buildHonamPatch([],{}), proposed=buildHonamPatch([],{[id]:patch});
  const rows=[['scripts/patches/honam-overrides.json',indent(prior),indent(patch)]];
  for (const file of ['public/data/world-static.json','public/data/landmarks-meta.json'])
    rows.push([file,original[file],proposed[file]]);
  for (const [file,before] of rows) {
    if (readFileSync(file,'utf8').split(before).length!==2)
      throw Error('Unexpected registration format '+file);
  }
  for (const [file,before,after] of rows) if (before!==after)
    writeFileSync(file,readFileSync(file,'utf8').replace(before,()=>after));
}
