// Developer audit of game storage names. Never request a profile directory,
// contents of storage, or runtime strings not known from the repository.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync } from 'vite';
import { SCOPE,STORE } from '../../public/god/body.js';
import { ACTIVE,RESUME } from './life-state.mjs';
import { slotKeys } from './world/progress.mjs';

const settings={
  interface:['koop.app','koreaJourneyToasts','koopMessages','koreaworld.lighting.v1',
    'seoulworld.lang.v1','seoulworld.ui.v1','seoulworld_recent_tp_v1','seoulworld.lastpos.v1',
    'seoulworld-rpg.dock.v1','seoulworld-rpg.soundtrack.v1','seoulworld-rpg:hi25',
    'seoulworld-rpg:drive-control','seoulworld-rpg:people-start','seoulworld-rpg.population.v1','seoulworld-rpg.ci.aim',
    'seoulworld-rpg.gl','seoulworld-rpg.renderer.v1','seoulworld-rpg.graphics.v1','seoulworld-rpg.graphics.usual.v1'],
  // Mobile crash recovery includes the in-game position. SW flags store
  // an opt-out deadline and a retry count for this browser's cache.
  device:['koop.run','koop.run.last','koop.sw.off','koop.sw.try','koop.lean','koop.resume','koop.ends','koop.desktop.1.6.13.until',
    'seoulworld-rpg.back.v1','seoulworld-rpg.gpu.v1',
    'seoulworld-rpg.gpu.why','seoulworld-rpg.speed.v1'],
  // The community outbox is an IndexedDB database tied to a local grant.
  // Classify its source name only. Never open that database for a handoff.
  connection:['nationsim','minds','seoulworld-rpg.community','seoulworld-rpg.community.allow',
    'univ.passport.v1','seoulsim.nim.key.llm',
    'seoulworld-rpg.online.v1','seoulworld-rpg.ai-oracle.cfg.v1',
    'seoulworld-rpg.ai-oracle.sec.v1','seoulworld-rpg.twin.v1','seoulworld-rpg.share.v1'],
  private:['seoulworld-rpg.street-pairs.v1','seoulworld-rpg.playlog.v1','seoulworld-rpg.psych.v2','seoulworld-rpg.who.v1','seoulworld-rpg.past.v1','koop:asset-details:v1'],
  cache:['seoulworld-rpg.feed.v1','seoulworld-rpg.news']
};
// Gameplay still waiting for a validated import and restore path. Keep
// these records at the source, separate from preferences and slotKeys.
const unported={
  // Shared by this player's characters. Includes one-time rewards, scores,
  // bills, entitlements, route plans and the timed stop visit journal.
  localplay:['seoulworld-rpg.kiln.v1.','seoulworld-rpg.kiln.v1.album',
    // Workshop practice uses section and place. Prints and field surveys use province.
    'seoulworld-rpg.kiln.v1.practice.','seoulworld-rpg.kiln.v1.prints.','seoulworld-rpg.kiln.v1.survey.',
    'moonware.auction.v1','moonware.auction.shared.v1','moonware.comebacks.v1','moonware.sponsors.v1',
    'moonware.depot.v1','moonware.rally.v1','moonware.excavation.v1','moonware.rim.v1',
    // Reuse workshop receipts belong to an edition of the fair, not a body.
    'seoulworld-rpg.district-fair.v1','seoulworld-rpg.reuse.v1',
    // Shared books and the last selected expedition, independent of the avatar.
    'koop.thirty-seconds.v1','kw.railExpedition.v1.current','seoulworld-rpg.rural-tickets.v1',
    'koop.sites','seoulworld-rpg.places.v1','seoulworld-rpg.haebangchon.v1','seoulworld-rpg.ci.bowl',
    // Theatre creations belong to this device across tours and avatars.
    'koop.shadow.programme.v1',
    'koop.shadow.circuit.v1',
    'koop.shadow.reels.v1',
    'koop.shadow.gala.v1',
    'koop.shadow.rigging.v1',
    'koop.shadow.beads.v1',
    'koop.shadow.stencils.v1',
    'koop.shadow.galleries.v1',
    'koop.shadow.souvenirs.v1',
    'koop.shadow.floorbook.v1',
    'koop.shadow.textiles.v1',
    'koop.shadow.looms.v1',
    'koop.shadow.parades.v1',
    'koop.shadow.festival-cuts.v1',
    // Street relationships, households and county visits belong to
    // the shared local world across changes of the active body.
    'koop.neighbor-stories.v1','koreaworld.county-life.v1',
    // One shared expedition book, one exhibition ledger per region.
    // Record only the static prefix of the latter. Neither travels with a save.
    'seoulworld.journey.expeditions.v1','seoulworld-rpg.exhibitions.v1.',
    'seoulworld-rpg.er-debt.v1','seoulworld-rpg.seongsu-shoes.v1','seoulworld-rpg.yeouido.ticket.v1',
    'seoulworld.trail-plans.v1','koreaworld.intermodal.visits.v1'],
  // Island and rural books nest entries by actor. The other four append an
  // encoded actor ID. Only the literal prefixes belong in a source report.
  localactor:['seoulworld-rpg.islands.v1','seoulworld-rpg.rural.v1','seoulworld-rpg.journey.active.v1.',
    'seoulworld-rpg.journey.plan.v1.','seoulworld-rpg.journey.regional.v1.','seoulworld-rpg.journey.trails.v1.','seoulworld-rpg.postcard.v1.'],
  // Tab-scoped pins and optional detective notes. No transferable rewards.
  session:['koreaworld.field-detectives.tab.v1','koreaworld.night-shifts.tab.v1','seoulworld-rpg.rural-preview.v1',
    'koop:rail-itinerary:1','seoulworld-rpg:day-trip:1']
};
const local=new Map(Object.entries({...settings,...unported}).flatMap(([reason,names])=>names.map(key=>[key,reason])));
export const reviewed=Object.freeze([...new Set([...slotKeys,...local.keys()])].sort());
// Runs only on a disposable local page. Return numeric positions and a
// count. Neither unrecognised identifiers nor any stored values leave it.
export function sampleStorageNames({origin,keys}) {
  if (location.origin!==origin || location.hostname!=='127.0.0.1') throw Error('Expected a local game page');
  const ids=[];
  let unknown=0;
  for (let i=0;i<localStorage.length;i++) {
    const id=keys.indexOf(localStorage.key(i));
    if (id>=0) ids.push(id);
    else unknown++;
  }
  return {ids,unknown};
}
const prefix=/^(?:seoulworld(?:-rpg)?[._:]|seoulsim\.nim\.key\.|koreaCityStamps)/;
const serial=/^[\w.:-]{1,120}$/;
const literal=node=>node?.type==='Literal' && typeof node.value==='string' ? node.value :
  node?.type==='TemplateLiteral' && !node.expressions.length ? node.quasis[0].value.cooked : null;
const field=node=>node?.computed?literal(node.property):node?.property?.name;

// Follow only local, static names. Respect function parameters and lexical
// shadowing. Never import gameplay modules to evaluate an expression, or
// resolve a property by reading an object supplied by a player.
export function discover(file,code,npcKey) {
  const names=new Set(),calls=[],expressions=[],writes=[];
  if (!/localStorage|[gs]etItem|removeItem|[ls][dv]J\(|seoulworld|seoulsim|koreaCityStamps/.test(code))
    return {names,unresolved:0};
  const {program,errors}=parseSync(file,code);
  if (errors.length) throw Error('Storage scan failed in '+file);
  const base={names:new Map()};
  const put=(env,id,expr,keys=false)=>{
    if (!id) return;
    if (id.type==='Identifier') {
      env.names.set(id.name,env.names.has(id.name)?null:{expr,env,keys});
    } else if (id.type==='ObjectPattern') {
      for (const p of id.properties) {
        put(env,p.value??p.argument);
        // Only the original NPC UI factory receives the manifest name in X.
        if (p.shorthand && p.key?.name==='KEY' && expr?.name==='X') {
          const parameter=binding(env,'X'),key=binding(env,'KEY');
          if (file==='public/npc/npc-ui.js' && parameter?.npcUI && key) key.npcUI=true;
        }
      }
    } else if (id.type==='ArrayPattern') {
      for(const p of id.elements) put(env,p);
    } else put(env,id.left??id.argument);
  };
  function binding(env,key) {
    for (let s=env;s;s=s.parent) if (s.names.has(key)) return s.names.get(key);
  }
  const queue=[[program,base,null]];
  while (queue.length) {
    let [node,env,parent]=queue.pop();
    const value=literal(node);
    if (value && prefix.test(value) && serial.test(value)) names.add(value);
    if (node.type==='FunctionDeclaration' || node.type==='ClassDeclaration') put(env,node.id);
    if (node.params || ['BlockStatement','ForInStatement','ForOfStatement','ForStatement',
        'SwitchStatement','CatchClause'].includes(node.type)) {
      env={parent:env,names:new Map()};
      if (node.params) for (const param of node.params) {
        put(env,param);
        if (node.type==='FunctionDeclaration' && node.id?.name==='create' &&
            param===node.params[0] && param.name==='X') binding(env,'X').npcUI=true;
      }
      if (node.type==='CatchClause') put(env,node.param);
      if (node.type==='FunctionExpression') put(env,node.id);
    }
    if (node.type==='ImportDeclaration') for (const s of node.specifiers) put(env,s.local);
    if (node.type==='VariableDeclaration') {
      const loop=parent?.type==='ForInStatement' && parent.left===node;
      for (const d of node.declarations) put(env,d.id,loop?parent.right:d.init,loop);
    }
    if (node.type==='AssignmentExpression' || node.type==='UpdateExpression' ||
        node.type==='UnaryExpression' && node.operator==='delete') writes.push([node.left??node.argument,env]);
    if (node.type==='BinaryExpression' && node.operator==='+' && literal(node.right))
      expressions.push([node,env]);
    if (node.type==='MemberExpression' && node.computed &&
        (node.object.name==='localStorage' || field(node.object)==='localStorage') &&
        parent?.callee!==node) calls.push([node.property,env]);
    if (node.type==='CallExpression') {
      const method=field(node.callee);
      if (['getItem','setItem','removeItem'].includes(method) &&
          node.callee.object?.name!=='sessionStorage' && field(node.callee.object)!=='sessionStorage')
        calls.push([node.arguments[0],env]);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) {
        for (const item of child) if (item?.type) queue.push([item,env,node]);
      } else if (child?.type) queue.push([child,env,node]);
    }
  }
  for (let [target,env] of writes) {
    while (target?.type==='MemberExpression') target=target.object;
    const b=target?.type==='Identifier' && binding(env,target.name);
    if (b) b.mutable=true;
  }
  function properties(node,env) {
    if (node?.type!=='Identifier') return;
    const record=binding(env,node.name);
    if (!record || record.mutable || record.expr?.type!=='ObjectExpression') return;
    const fields=new Map();
    for (const prop of record.expr.properties) {
      if (prop.type!=='Property' || prop.kind!=='init' || prop.computed || prop.method) return;
      const k=literal(prop.key)??prop.key.name;
      if (!k || k==='__proto__' || fields.has(k)) return;
      fields.set(k,prop.value);
    }
    return fields;
  }
  function resolve(node,env,depth=0) {
    if (!node || depth>8) return null;
    const str=literal(node);
    if (str!==null) return str;
    if (node.type==='Identifier') {
      const record=binding(env,node.name);
      if (record && !record.mutable && !record.keys) return resolve(record.expr,record.env,depth+1);
    }
    if (node.type==='BinaryExpression' && node.operator==='+') {
      const right=literal(node.right);
      if (right===null) return null;
      // In npc.js KEY comes from the shared NPC manifest. The UI receives
      // it through create(X). Resolve only the prefixed game storage keys.
      const base=node.left.name==='KEY' && binding(env,'KEY');
      if (node.left.name==='KEY' && !base?.mutable && file.startsWith('public/npc/') &&
          (base===undefined || base?.npcUI ||
           (file==='public/npc/npc.js' && base?.expr?.object?.name==='NID' && base.expr.property?.value===0)))
        return npcKey ? npcKey+right : null;
      const left=resolve(node.left,env,depth+1);
      if (left) return left+right;
    }
    if (node.type==='MemberExpression') {
      const fields=properties(node.object,env);
      if (fields) return literal(fields.get(field(node)));
    }
    return null;
  }
  for (const [node,env] of expressions) {
    const key=resolve(node,env);
    if (key && prefix.test(key) && serial.test(key)) names.add(key);
  }
  let unresolved=0;
  for (const [arg,env] of calls) {
    const key=resolve(arg,env);
    if (key && serial.test(key)) { names.add(key);continue; }
    // A for-in over the literal body schema touches the complete finite
    // set. Parameterised wrappers or rollback journals stay unresolved.
    const loop=arg?.type==='Identifier' && binding(env,arg.name);
    const fields=loop?.keys && !loop.mutable && properties(loop.expr,loop.env);
    if (fields?.size && [...fields.keys()].every(k=>serial.test(k))) {
      for (const name of fields.keys()) names.add(name);
    } else unresolved++;
  }
  return {names,unresolved};
}

function owner(key) {
  if (local.has(key)) {
    if (slotKeys.includes(key)) throw Error('Local-only key in portable storage');
    return local.get(key);
  }
  if (!slotKeys.includes(key)) return 'review';
  if (Object.hasOwn(SCOPE,key)) return SCOPE[key]==='*'?'citizen':'mixed';
  return [STORE,ACTIVE,RESUME].includes(key)?'citizen':'player';
}

export function storageIndex(root,files,samples) {
  const paths=new Map(),computed=[];
  const add=(name,path)=>{
    if (!paths.has(name)) paths.set(name,new Set());
    paths.get(name).add(path);
  };
  const read=file=>readFileSync(join(root,file),'utf8');
  const npcKey=JSON.parse(read('public/data/streamer-shaders.json')).ui.npc.id[0];
  const scan=(name,file,code)=>{
    const {names,unresolved}=discover(name,code,npcKey);
    for (const key of names) add(key,file);
    if (unresolved) computed.push({file,unresolved});
  };
  for (const path of files) scan(path,path,read(path));
  for (const [,attrs,body] of read('index.html').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/ig)) {
    if (!/type\s*=\s*['"](?:application\/json|importmap)/i.test(attrs)) scan('entry.js','index.html',body);
  }
  for (const path of ['data/streamer-shaders.json','data/avatar-meta.json','data/quests-catalog.json','data/npc/templates.json']) {
    const file='public/'+path;
    JSON.parse(read(file),(_,v)=>{
      if (typeof v==='string' && prefix.test(v) && serial.test(v)) add(v,file);
      return v;
    });
  }
  for (const key of slotKeys) if (!paths.has(key)) paths.set(key,new Set());
  const rows=[...paths.keys()].sort().map(key=>({key,owner:owner(key),sources:[...paths.get(key)].sort()}));
  const total={portable:slotKeys.length,review:rows.filter(row=>row.owner==='review').length,
    device:rows.filter(row=>Object.hasOwn(settings,row.owner)).length,unresolved:computed.reduce((n,r)=>n+r.unresolved,0)};
  for (const group of Object.keys(unported)) total[group]=rows.filter(row=>row.owner===group).length;
  if (samples) {
    for (const row of rows) {
      const index=reviewed.indexOf(row.key);
      row.present=samples.filter(s=>s.ids.includes(index)).map(s=>s.phase);
    }
    total.seen=rows.filter(r=>r.present.length).length;
    total.maxUnknown=Math.max(0,...samples.map(s=>s.unknown));
  }
  return {total,rows,computed};
}

export function storageChanges(before,after) {
  if (!before?.rows || !after?.rows) return [];
  const rows=data=>new Map(data.rows.map(row=>{
    if (typeof row.key!=='string' || !serial.test(row.key) ||
        typeof row.owner!=='string' || !/^[a-z]{1,24}$/.test(row.owner) ||
        !Array.isArray(row.sources)) throw Error('Invalid storage inventory');
    return [row.key,row];
  }));
  const a=rows(before),b=rows(after);
  const changes=[];
  for (const key of [...new Set([...a.keys(),...b.keys()])].sort()) {
    const old=a.get(key),next=b.get(key);
    if (old?.owner!==next?.owner || !!old.sources.length!==!!next.sources.length)
      changes.push({key,from:old?.owner,to:next?.owner,sourceLost:!!old?.sources.length && !next?.sources.length});
  }
  return changes;
}
