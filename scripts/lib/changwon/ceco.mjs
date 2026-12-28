// node scripts/gen-changwon-details.mjs changwon-ceco  (Blender 4.3.2 on PATH)
// Plan position and roof axes retained from the existing map-based recipe.
// The floor diagram identifies the halls and the 11F west end.
// https://www.ceco.co.kr/bbx/content.php?co_id=02_01
// Korea Tourism Organization panoramas 3000 to 3005 and 3008 to 3009
// https://k-mice.visitkorea.or.kr/vr/sites/CEC.kto?lang=ko
// Heights (including the 41.5 m estimate), recesses, materials, lighting
// and transitions to the game surface are inferences. No photo is embedded.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { addBox, slab, edge, GLASS, GLOW, createLeveled, exportLeveled } from '../leveled-kit.mjs';
import { panels, fin, parapet, rect } from './modern.mjs';
import { turn, wind } from './giwa.mjs';
import { id, top, degrees, entrances, approaches, corner, siteMeta, forecourtClear } from './ceco-site.mjs';
import { palette, finish } from './ceco-light.mjs';
import { plaza } from './ceco-plaza.mjs';
import { registerFiles } from '../../watermark-assets.mjs';

const root = resolve(import.meta.dirname, '../../..');
const WALL = 0xc7c8c5, GREY = 0x9aa0a3, WHITE = 0xd3d3ce, FRAME = 0xc3c8ca, ROOF = 0xbdb8ab, BASE = 0x7f8383, LOW = -7;

function halls(L) {
  const { b, d } = L, box = (r, i) => edge(r[i], r[(i + 1) % r.length], 1), door = (e, s) => { fin(b, e, s - 2.6, s + 2.6, 0, 4.7, 0, .06, 0x7d8a92); fin(b, e, s - 3, s + 3, 4.8, 5.1, 0, 1.6, GREY); for (let j = 1; j < 9; j++) e.quad(d, s - 2.5, s + 2.5, j * .52, j * .52 + .04, .08, 0x656f75); };
  const plain = (e, y, hex = WALL) => { e.quad(b, 0, e.len, LOW, 1.2, .02, BASE); panels(L, e, 0, e.len, 1.2, y, hex, { w: 6, h: 2 }); };
  const ribbons = (e, y0, floors, h, bay = 7, seed = 0) => { const n = Math.max(1, Math.round(e.len / bay)), w = e.len / n; for (let f = 0; f < floors; f++) { const y = y0 + f * h; for (let c = 0; c < n; c++) { e.quad(b, c * w + .6, (c + 1) * w - .6, y, y + h * .52, .03, 0x587180, GLASS); if ((c * 3 + f * 5 + seed) % 6 === 0) e.quad(b, c * w + .7, (c + .5) * w, y + .1, y + h * .5, .05, 0x97a29f, GLOW); for (const m of [.33, .67]) e.quad(d, (c + m) * w - .04, (c + m) * w + .04, y, y + h * .52, .06, FRAME); } fin(b, e, 0, e.len, y + h * .52, y + h * .52 + .3, 0, .5, WHITE); fin(d, e, 0, e.len, y - .3, y, 0, .18, GREY); } };

  // Twin halls: low pitched flat roofs that meet at a valley, a lower strip along the south, rows of solar panels.
  const W = -95, E = 45, F = -25.5, S = 48.5, top = 22, V = -23, pitch = z => top + 1.6 * (1 - Math.abs((z - 5) / 31)), H = rect(W, E, F, S);
  plain(box(H, 2), top - 1, 0xbfc1bf); box(H, 1).quad(b, 0, S - F, LOW, top - .4, 0, WALL); { const e = box(H, 2); for (let i = 0; i < 9; i++) { const s = 8 + i * 15.5; door(e, s); e.quad(b, s - 2.4, s + 5, top - 4.4, top - 2.6, .05, 0x5b717d, GLASS); } fin(b, e, 0, e.len, top - 1, top - .4, 0, .3, WHITE); }
  slab(b, rect(W, E, 34, S), top - .4, 0xb2aea3);
  for (const [x0, x1] of [[W, V - 1.5], [V + 1.5, E]]) { for (const [z0, z1] of [[F, 5], [5, 34]]) b.pushQuad(0, [x0, pitch(z0), z0], [x1, pitch(z0), z0], [x1, pitch(z1), z1], [x0, pitch(z1), z1], ROOF, [0, 1, 0]); b.pushQuad(0, [x0, top - .4, 34], [x1, top - .4, 34], [x1, pitch(34), 34], [x0, pitch(34), 34], WALL, [0, 0, 1]);
    const n = Math.round((x1 - x0) / 2.6); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n; for (const [z0, z1] of [[F, 5], [5, 34]]) d.pushQuad(0, [x - .06, pitch(z0) + .04, z0], [x + .06, pitch(z0) + .04, z0], [x + .06, pitch(z1) + .04, z1], [x - .06, pitch(z1) + .04, z1], 0xa39f94, [0, 1, 0]); }
    for (let r = 0; r < 8; r++) { const z = -14 + r * 5.6; for (let k = 0, m = Math.floor((x1 - x0 - 12) / 9); k < m; k++) { const x = x0 + 7 + k * 9, y = pitch(z) + .15; (r % 2 ? d : b).pushQuad(0, [x, y, z + .8], [x + 8.3, y, z + .8], [x + 8.3, y + .5, z - .8], [x, y + .5, z - .8], 0x4b5860, [0, .95, .3]); } } }
  addBox(b, V - 1.5, V + 1.5, top - 1, top + 2.3, F, S, 0xc9c5b9); for (const z of [F, S]) addBox(d, V - 1.6, V + 1.6, top + 2.3, top + 2.42, z - .4, z + .4, GREY);

  // Convention hall behind the east entrance.
  { const r = rect(E + .02, 96, -9.5, 46), h = 20.5; for (const i of [0, 2, 3]) { const e = box(r, i); if (i === 2) { plain(e, h, 0xbfc1bf); for (const s of [8, 24, 40]) door(e, s); ribbons(e, 7, 2, 4.8, 7); } else e.quad(b, 0, e.len, i ? LOW : 8, h, 0, WALL); } box(r, 1).quad(b, 0, 55.5, LOW, h, 0, WALL); parapet(b, r, h, .9, WHITE, 0xcfcfc9); addBox(b, E + 1, 95.6, h + .1, h + .45, 17.8, 18.8, 0xbfc0ba); slab(b, rect(E, 70, F, -9.5), 11, 0x77726a); edge([E, -9.5], [E, F], -1).quad(b, 0, 16, 11, top + .1, 0, WALL); for (let i = 0; i < 4; i++) addBox(d, 49 + i * 5, 52 + i * 5, 11, 11.8, -21, -15, 0x8a8478); }
}

function foyer({b,d}) {
  const tmp = mkdtempSync(join(tmpdir(),'ceco-'));
  try {
    const plan=join(tmp,'plan.json'), mesh=join(tmp,'mesh.json');
    const paint=Object.fromEntries(Object.entries(palette).map(([k,[colour]])=>[k,colour]));
    const gates=entrances.map(g=>({...g, slabs:approaches(g).map(p=>p.face)}));
    writeFileSync(plan, JSON.stringify({top,gates,paint,corner}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',join(root,'scripts/blender/gen_hero_changwon_ceco.py'),'--',plan,mesh],{stdio:'inherit'});
    for(const [detail,colour,a,p,q] of JSON.parse(readFileSync(mesh,'utf8'))) {
      (detail?d:b).pushTri(0,a,p,q,colour);
    }
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
}

// The Changwon collection predates the bespoke registry. Update just this
// landmark and its own height and plaza, preserving unrelated rows and -0.
function register(){
  const edit=(name,apply)=>{
    const file=join(root,'public/data/'+name+'.json'), text=readFileSync(file,'utf8');
    const [prev,next]=apply(JSON.parse(text));
    const old=JSON.stringify(prev), start=text.indexOf(old);
    if(start<0||text.indexOf(old,start+1)>=0) throw Error(name+': expected a unique CECO row');
    const result=text.slice(0,start)+JSON.stringify(next)+text.slice(start+old.length);
    if(result!==text)writeFileSync(file,result);
  };
  const {origin}=JSON.parse(readFileSync(join(root,'public/chunks/manifest.json'),'utf8'));
  let clear;
  edit('world-static',({heroLandmarks})=>{
    const row=heroLandmarks.find(h=>h.id===id);
    if(!row?.exclusionPoly?.length)throw Error('missing CECO yard outline');
    clear=forecourtClear(row,origin);
    return [row,{...row,h:top,excludeYards:true}];
  });
  const file=join(root,'public/data/landmark-tree-clear.json'), text=readFileSync(file,'utf8');
  const trees=JSON.parse(text), labels=new Set(clear.map(c=>c[3]));
  trees.circles=trees.circles.filter(c=>!labels.has(c[3]));
  const last=trees.circles.findLastIndex(c=>c[3]==='지방 랜드마크 창원컨벤션센터');
  if(last<0)throw Error('missing CECO tree clearings');
  trees.circles.splice(last+1,0,...clear);
  const updated=JSON.stringify(trees,null,2)+'\n';
  if(updated!==text)writeFileSync(file,updated);
  edit('landmarks-meta',({meta})=>[meta.find(h=>h.id===id),siteMeta()]);
  edit('korea-atlas',({cfg:{pads}})=>{
    const at=pads.findIndex(p=>p[0]===plaza[0]&&p[1]===plaza[1]&&p[2]===plaza[2]);
    return [pads,at<0?[...pads,plaza]:pads.with(at,plaza)];
  });
}

export async function writeCeco(){
  const L=createLeveled({flat:'all'});
  L.everyDevice=true;
  halls(L);
  foyer(L);
  turn(L,degrees);
  wind(L);
  const result=await exportLeveled(L,id,{root:join(root,'public'),finish});
  register();
  registerFiles(['public/models/heroes/' + id + '.glb'], {rootDir:root});
  return result;
}
