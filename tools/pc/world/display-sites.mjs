// Read the browser's registrations. Only reviewed stationary factories
// qualify here. Anything with a watch, frame or season belongs to live play.
import { lstatSync,readFileSync,realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { parseSync } from 'vite';
import * as world from '../../../public/app-ext/north-world.js';
import { paintModules } from './transport-paint.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const entries=new Set(['kaesong-gantry','haeju-steps','taebong','bipa-pier','fuel-court',
  'jungphyong-green','koryo-map','postboxes','posters','cycle-parking'].map(k=>'north-'+k+'.js'));
const grounded=new Set(['north-kaesong-gantry.js','north-haeju-steps.js','north-jungphyong-green.js']);

export function displaySites(code=readFileSync(join(root,'public/app-ext/north-world.js'),'utf8'),sites=world) {
  const {program,errors}=parseSync('north-world.js',code);
  if (errors.length) throw Error('Invalid north scenery registry');
  const load=program.body.find(n=>n.declaration?.id?.name==='loadNorth')?.declaration;
  const rows=[],seen=new Set();
  for (const {init} of load?.body.body.flatMap(n=>n.declarations??[])??[]) {
    if (init?.type!=='CallExpression' || init.callee?.name!=='streetDisplays') continue;
    const [selection,script]=init.arguments,file=script?.value;
    if (!entries.has(file)) continue;
    const single=selection?.type==='ArrayExpression' && selection.elements.length===1;
    const ref=single?selection.elements[0]:selection;
    if (ref?.type!=='Identifier' || !Object.hasOwn(sites,ref.name) || seen.has(file))
      throw Error('Check scenery registration '+file);
    seen.add(file);
    const places=single?[sites[ref.name]]:sites[ref.name];
    if (!Array.isArray(places) || !places.length || rows.length+places.length>128)
      throw Error('Invalid scenery sites '+file);
    for (const [i,site] of places.entries()) {
      const {x,y=0,z}=site;
      if (![x,y,z].every(Number.isFinite) || Math.max(Math.abs(x),Math.abs(z))>=1e6 || Math.abs(y)>4000)
        throw Error('Invalid scenery anchor '+file);
      const tx=Math.floor(x/1000),tz=Math.floor(z/1000);
      rows.push({module:'app-ext/'+file,id:'exhibits/'+file.slice(6,-3)+'/'+i,site,
        anchor:[x,y,z],placement:[tx,tz,(tz*1000-z)*100,(x-tx*1000)*100,y*100],terrain:grounded.has(file)});
    }
  }
  return rows;
}

// The north reader samples a 105 x 105 grid, including its 20 m apron.
// Resolve only terrain pages, using the source directory rather than
// embedding content hashes. The actual page reads are checked at cook.
export function displayPages(rows,meta) {
  const keys=new Set(),paths=[];
  for (const row of rows) if (row.terrain) {
    const [tx,tz]=row.placement;
    for (const x of [-20,1020]) for (const z of [-20,1020])
      keys.add(Math.floor((tx*1000+x)/16000)+'_'+Math.floor((tz*1000+z)/16000));
  }
  for (const [name,...items] of meta.pages) {
    if (!/^[a-f0-9]{16}$/.test(name) || items.length%4) throw Error('Invalid terrain page');
    for (let i=0;i<items.length;i+=4) {
      if (items[i]===0 && keys.has(items[i+1]+'_'+items[i+2])) {
        paths.push('north/p_'+name+'.bin');
        break;
      }
    }
  }
  return paths.sort();
}

export function displaySources(dir,rows) {
  const atlas=join(dir,'north/atlas.bin');
  if (realpathSync(atlas)!==atlas) throw Error('Linked landscape directory');
  const meta=JSON.parse(inflateRawSync(readFileSync(atlas),{maxOutputLength:64*1024*1024}));
  const modules=paintModules(dir,new Set(rows.map(p=>p.module)),'street display');
  const terrain=['north/atlas.bin','north/surface.bin',...displayPages(rows,meta)];
  return {modules,terrain};
}

// Static exhibits and the Han construction meshes share the tile upload queue.
const hanInputs=[
  'public/data/han-river.json','public/data/streamer-shaders.json','public/chunks/manifest.json',
  'public/app-ext/han-river.js','public/app-ext/han-parts.js','public/app-ext/mapo-bridge.js',
  'public/lib/view-runs.js','src/han-river-build.js','src/han-river-deps.js','src/han-geo.js',
  'src/han-exits.js','src/hanriver.js','src/mapo-section.js','src/mapo-grade.js','src/mapo-survey.js',
  'src/three-ns.js','src/spent.js','src/zero-hitch.js','src/tree-wind.js',
];

export function displayInputs(folder) {
  const dir=join(realpathSync(folder),'public'),path=join(dir,'app-ext/north-world.js');
  const barrier=[...hanInputs,'public/app-ext/north-world.js','public/north/atlas.bin','public/north/surface.bin'];
  if (!lstatSync(path,{throwIfNoEntry:false})) return barrier;
  if (realpathSync(path)!==path) throw Error('Linked scenery registry');
  const rows=displaySites(readFileSync(path,'utf8'));
  if (!rows.length) return barrier;
  const {modules,terrain}=displaySources(dir,rows);
  const registry=paintModules(dir,['app-ext/north-world.js'],'scenery registry');
  return [...hanInputs,...[...registry,...modules,...terrain].map(n=>'public/'+n)];
}
