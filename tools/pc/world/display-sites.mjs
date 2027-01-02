// Read the browser's registrations. Only reviewed parts are baked. The
// seasonal cuts and practice vehicle still follow the running site.
import { lstatSync,readFileSync,realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import { parseSync } from 'vite';
import * as world from '../../../public/app-ext/north-world.js';
import { paintModules } from './transport-paint.mjs';
import { hanShaders } from './han-inputs.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const entries=new Set(['kaesong-gantry','haeju-steps','taebong','bipa-pier','fuel-court',
  'jungphyong-green','koryo-map','postboxes','posters','cycle-parking',
  'kuju-yard','hoeryong-walk-street','onsong-park'].map(k=>'north-'+k+'.js'));
const grounded=new Set(['north-kaesong-gantry.js','north-haeju-steps.js','north-jungphyong-green.js',
  'north-hoeryong-walk-street.js','north-onsong-park.js']);

// loadNorth projects the named atlas entry by the public chunk origin.
// Match the actual filter. Do not assume a coordinate for the south gate.
function kuju(filter,dir) {
  const [fn]=filter?.arguments??[],v=fn?.params?.[0]?.name,expr=fn?.body;
  if (filter?.type!=='CallExpression' || filter.callee?.object?.name!=='sites' ||
      filter.callee.property?.name!=='filter' || filter.arguments.length!==1 ||
      fn?.type!=='ArrowFunctionExpression' || !v || fn.params.length!==1 ||
      expr?.operator!=='===' || expr.left?.object?.name!==v || expr.left?.property?.name!=='key' ||
      expr.right?.value!=='kuju') throw Error('Review Kuju registration');
  const atlas=join(dir,'north/atlas.bin'),chunks=join(dir,'chunks/manifest.json');
  if (realpathSync(atlas)!==atlas || realpathSync(chunks)!==chunks) throw Error('Linked gate registry');
  const {sites}=JSON.parse(inflateRawSync(readFileSync(atlas),{maxOutputLength:64*1024*1024}));
  const rows=sites.filter(p=>p.key===expr.right.value);
  if (rows.length!==1) throw Error('Expected one Kuju gate');
  const {origin:o}=JSON.parse(readFileSync(chunks,'utf8'));
  const [site]=rows;
  return [{...site,x:(site.lon-o.lon)*o.kx,z:(o.lat-site.lat)*o.kz}];
}

export function displaySites(code=readFileSync(join(root,'public/app-ext/north-world.js'),'utf8'),sites=world,dir=realpathSync(join(root,'public'))) {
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
    const gate=file==='north-kuju-yard.js';
    if (seen.has(file) || (!gate && (ref?.type!=='Identifier' || !Object.hasOwn(sites,ref.name))))
      throw Error('Check scenery registration '+file);
    seen.add(file);
    const places=gate ? kuju(selection,dir) : single?[sites[ref.name]]:sites[ref.name];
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
// English exhibition captions are baked from the web dictionary.
const exhibitInputs=['public/i18n/en.json',
  'public/data/han-river.json','public/data/streamer-shaders.json','public/chunks/manifest.json',
  ...hanShaders,'public/app-ext/han-parts.js',
  'public/hanriver/han-water.js','public/hanriver/pool-season.js','public/data/hangang-pools.json',
  'public/lib/view-runs.js','src/han-river-build.js','src/han-river-deps.js','src/han-geo.js',
  'src/han-exits.js','src/hanriver.js','src/mapo-section.js','src/mapo-grade.js','src/mapo-survey.js',
  'src/three-ns.js','src/spent.js','src/zero-hitch.js','src/tree-wind.js',
];

export function displayInputs(folder) {
  const dir=join(realpathSync(folder),'public'),path=join(dir,'app-ext/north-world.js');
  const barrier=[...exhibitInputs,'public/app-ext/north-world.js','public/north/atlas.bin','public/north/surface.bin'];
  if (!lstatSync(path,{throwIfNoEntry:false})) return barrier;
  if (realpathSync(path)!==path) throw Error('Linked scenery registry');
  const rows=displaySites(readFileSync(path,'utf8'),world,dir);
  if (!rows.length) return barrier;
  const {modules,terrain}=displaySources(dir,rows);
  const registry=paintModules(dir,['app-ext/north-world.js'],'scenery registry');
  return [...exhibitInputs,...[...registry,...modules,...terrain].map(n=>'public/'+n)];
}
