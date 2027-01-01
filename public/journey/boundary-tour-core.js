// Province-boundary circuit state: closures, detours, reverse hub resumes, merge and revisit.
export const BOUNDARY_REACH_M = 120;
const MAX = 32, okKey = v => typeof v === 'string' && v.length > 0 && v.length <= 160;
const finite = Number.isFinite;
const names = r => r.stops.map(s => s.name);
const uniq = a => [...new Set(a)];
const clone = s => ({name:s.name,kind:s.kind,icon:s.icon,x:s.x,z:s.z});
const validate = r => {
  if (!r || !okKey(r.id) || !Array.isArray(r.stops) || r.stops.length < 3 || r.stops.length > MAX ||
      r.stops.some(s => !okKey(s?.name) || !finite(s.x) || !finite(s.z)) ||
      new Set(names(r)).size !== r.stops.length) throw Error('Invalid boundary route');
  return r;
};
const stateOf = (S,r) => {
  const old=S.routes[r.id], allowed=new Set(names(r));
  for (const section of Object.values(S.closed[r.id] || {})) {
    for (const choice of section.options || []) if (old?.active?.detours?.includes(choice.id)) {
      for (const stop of choice.stops || []) allowed.add(stop.name);
    }
  }
  const visited=uniq(Array.isArray(old?.visited) ? old.visited.filter(n=>allowed.has(n)) : []);
  const active=old?.active && typeof old.active==='object' ? {
    direction:old.active.direction===-1?-1:1, hub:allowed.has(old.active.hub)?old.active.hub:r.stops[0].name,
    detours:Array.isArray(old.active.detours)?old.active.detours.filter(okKey):[]
  } : null;
  return {visited,active};
};
const option = o => {
  if (!o || !okKey(o.id) || !Array.isArray(o.stops) || !o.stops.length || o.stops.length>MAX) throw Error('Invalid detour option');
  const stops=o.stops.map(clone);
  if (stops.some(s=>!okKey(s.name)||!finite(s.x)||!finite(s.z)) || new Set(stops.map(s=>s.name)).size!==stops.length) throw Error('Invalid detour stop');
  return {id:o.id,label:okKey(o.label)?o.label:o.id,stops};
};
const ensure = saved => {
  if (!saved || typeof saved!=='object' || Array.isArray(saved)) throw Error('Invalid boundary save');
  const S=saved.boundary && typeof saved.boundary==='object'&&!Array.isArray(saved.boundary)?saved.boundary:(saved.boundary={});
  for (const k of ['routes','closed','done']) if (!S[k] || typeof S[k]!=='object' || Array.isArray(S[k])) S[k]={};
  return S;
};
const save = (S,r,s) => {
  const visited=uniq(s.visited).slice(0,MAX);
  if (visited.length) S.routes[r.id]={visited,active:s.active&&{direction:s.active.direction===-1?-1:1,hub:s.active.hub,detours:uniq(s.active.detours||[]).slice(0,MAX)}};
  else delete S.routes[r.id];
};
const closure = (S,id,edge) => S.closed[id]?.[String(edge)] || null;

export function mergeBoundarySaves(left,right,routes=[]) {
  const out={boundary:{routes:{},closed:{},done:{}}};
  for (const source of [left?.boundary,right?.boundary]) {
    if (!source || typeof source!=='object') continue;
    for (const [id,t] of Object.entries(source.done||{})) if (finite(t)) out.boundary.done[id]=Math.max(out.boundary.done[id]||0,t);
    for (const [id,edges] of Object.entries(source.closed||{})) for (const [edge,c] of Object.entries(edges||{})) {
      if (!c || !Array.isArray(c.options)) continue;
      const target=out.boundary.closed[id]??={};
      const prior=target[edge];
      target[edge]=prior ? {...prior,options:[...prior.options,...c.options]} : structuredClone(c);
      target[edge].options=[...new Map(target[edge].options.filter(o=>okKey(o?.id)).map(o=>[o.id,o])).values()];
    }
    for (const [id,s] of Object.entries(source.routes||{})) if (s && typeof s==='object') {
      const t=out.boundary.routes[id]??={visited:[],active:null};
      t.visited=uniq([...t.visited,...(Array.isArray(s.visited)?s.visited:[])]).slice(0,MAX);
      if (!t.active && s.active) t.active=structuredClone(s.active);
    }
  }
  for (const r of routes) {
    const s=out.boundary.routes[r.id], all=new Set(names(r));
    if (!s) continue;
    const trusted=stateOf(out.boundary,r).visited;
    s.visited=[...names(r).filter(n=>trusted.includes(n)),...trusted.filter(n=>!all.has(n))];
    if (names(r).every(n=>s.visited.includes(n))) { out.boundary.done[r.id]??=Date.now(); delete out.boundary.routes[r.id]; }
  }
  return out;
}

export function createBoundaryTourCore(routes,saved={}) {
  const catalog=routes.map(validate), byId=id=>catalog.find(r=>r.id===id)||null, S=ensure(saved);
  let route=null, progress=null, order=[], cursor=0, pending=null;
  const detours=new Map();
  const persist=()=>route&&progress&&save(S,route,progress);
  const selectedFor=(edge,active=progress?.active) => {
    const c=closure(S,route.id,edge), id=active?.detours?.find(v=>c?.options?.some(o=>o.id===v));
    return id&&option(c.options.find(o=>o.id===id));
  };
  const build=(direction,hub,missingOnly=false) => {
    const base=direction===-1?route.stops.slice().reverse():route.stops.slice();
    const at=base.findIndex(s=>s.name===hub), rotated=at<0?base:[...base.slice(at),...base.slice(0,at)], out=[];
    for (const stop of rotated) {

      const index=route.stops.findIndex(s=>s.name===stop.name);
      // A closed section is bypassed before its entry point. Forward travel skips the closed stop.
      const edge=direction===-1?(index-1+route.stops.length)%route.stops.length:index;
      const selected=selectedFor(edge);
      if (selected) { detours.set(selected.id,selected); out.push(...selected.stops); }
      if (!selected || direction === -1) out.push(stop);
    }
    return missingOnly?out.filter(s=>!progress.visited.includes(s.name)):out;
  };
  function open(id,{direction=1,hub,revisit=false}={}) {
    // A finished route is immutable: replaying it must never mint progress or rewards.
    if (S.done[id]) return null;
    route=byId(id); if (!route) return null;
    progress=stateOf(S,route); const h=hub&&names(route).includes(hub)?hub:progress.active?.hub||route.stops[0].name;
    progress.active={direction:direction===-1?-1:1,hub:h,detours:progress.active?.detours||[]};
    order=build(progress.active.direction,h,revisit); cursor=0; pending=null; persist(); return route;
  }
  function close(edge,reason,choices) {
    if (!route||!Number.isInteger(edge)||edge<0||edge>=route.stops.length||!okKey(reason)||!Array.isArray(choices)||!choices.length) return false;
    const parsed=choices.map(option), rows=S.closed[route.id]??={};
    rows[String(edge)]={reason,options:parsed.map(o=>({id:o.id,label:o.label,stops:o.stops}))};
    pending={edge,reason,options:parsed}; return true;
  }
  function choose(id) {
    if (!pending) return null; const picked=pending.options.find(o=>o.id===id); if (!picked) return null;
    detours.set(id,picked); progress.active.detours=uniq([...(progress.active.detours||[]),id]); pending=null;
    order=build(progress.active.direction,progress.active.hub);
    const detourNames=new Set(picked.stops.map(s=>s.name));
    const detourCursor=order.findIndex(s=>detourNames.has(s.name));
    cursor=detourCursor>=0?detourCursor:Math.max(0,order.findIndex(s=>!progress.visited.includes(s.name)));
    persist(); return picked;
  }
  const edgeBetween=(from,to) => {
    if (!from||!to) return -1;
    const a=route.stops.findIndex(s=>s.name===from.name), b=route.stops.findIndex(s=>s.name===to.name);
    if (a<0||b<0) return -1;
    return progress.active.direction===-1?(b-1+route.stops.length)%route.stops.length:b;
  };
  function next() {
    if (!route||!progress?.active) return null;
    while(cursor<order.length&&progress.visited.includes(order[cursor].name)) cursor++;
    if(cursor>=order.length) return null;
    const current=order[cursor], prior=cursor?order[cursor-1]:null;
    if(prior) { const edge=edgeBetween(prior,current), c=edge>=0?closure(S,route.id,edge):null;
      if(c&&!selectedFor(edge)) { pending={edge,reason:c.reason,options:c.options.map(option)}; return {type:'closure',edge,reason:c.reason,options:pending.options}; } }
    return {type:'stop',stop:current,i:route.stops.findIndex(s=>s.name===current.name),direction:progress.active.direction};
  }
  function missing(id=route?.id) {
    const r=byId(id); if(!r || S.done[id]) return []; const visited=new Set(S.routes[id]?.visited||progress?.visited||[]);
    return names(r).filter(n=>!visited.has(n));
  }
  function step(x,z,now=Date.now()) {
    const target=next(); if(!target||target.type!=='stop'||!finite(x)||!finite(z)) return target?.type==='closure'?target:null;
    if(Math.hypot(target.stop.x-x,target.stop.z-z)>=BOUNDARY_REACH_M) return null;
    progress.visited=uniq([...progress.visited,target.stop.name]); cursor++;
    if(names(route).every(n=>progress.visited.includes(n))) {
      S.done[route.id]=finite(now)?now:Date.now(); delete S.routes[route.id];
      const result={type:'complete',route:target,done:true}; route=progress=null; order=[]; cursor=0; pending=null; return result;
    }
    persist(); return {type:'stop',route:target,done:false,missing:missing()};
  }
  function revisit(id=route?.id) {
    const r=byId(id); if(!r) return null; if(!open(id,{revisit:true})) return null;
    // Revisit the original missed stops, not the already completed bypass.
    const ordered=progress.active.direction===-1?[...r.stops].reverse():r.stops;
    order=ordered.filter(s=>!progress.visited.includes(s.name)); cursor=0; persist();
    return {route,missing:missing(id),next:next()};
  }
  function resumeAt(hub,direction=1) { return route&&open(route.id,{hub,direction,revisit:true}); }
  function cancelChoice() { if (!pending) return false; pending=null; return true; }
  // Re-enter an unfinished route after the caller recreated the tour controller.
  function resumeSaved(id,opts={}) { return open(id,{...opts,revisit:true}); }
  function snapshot() {
    if (!route||!progress) return {active:null,missing:[],next:null,pending:null};
    const upcoming=next();
    return {active:{id:route.id,direction:progress.active.direction,hub:progress.active.hub},
      visited:progress.visited.slice(),missing:missing(route.id),next:upcoming,
      pending:pending&&{edge:pending.edge,reason:pending.reason,options:pending.options.map(option)}};
  }
  function refreshActive() {
    if (!route || !progress?.active) return;
    const active = progress.active;
    order = build(active.direction, active.hub, true);
    cursor = 0;
    pending = null;
  }

  // Merge a browser checkpoint into the durable ledger. This is deliberately
  // additive: visited stops and closure choices are unioned, while a finished
  // route is normalized once and cannot be reopened for a second reward.
  function mergeRecord(record) {
    if (!record || record.schema !== 1 || !okKey(record.routeId) || !Array.isArray(record.visited)) return null;
    const closed = {};
    if (record.pending && Number.isInteger(record.pending.edge) &&
        okKey(record.pending.reason) && Array.isArray(record.pending.options)) {
      try {
        closed[String(record.pending.edge)] = {
          reason: record.pending.reason,
          options: record.pending.options.map(option).map(o => ({ id:o.id, label:o.label, stops:o.stops })),
        };
      } catch { return null; }
    }
    const incoming = { boundary: {
      routes: { [record.routeId]: {
        visited: uniq(record.visited).slice(0, MAX),
        active: record.active && {
          direction: record.active.direction === -1 ? -1 : 1,
          hub: record.active.hub,
          detours: Array.isArray(record.active.detours) ? record.active.detours.filter(okKey).slice(0, MAX) : [],
        },
      } },
      closed: { [record.routeId]: closed },
      done: {},
    } };
    const combined = mergeBoundarySaves(saved, incoming, catalog);
    Object.assign(S, combined.boundary);
    if (route?.id === record.routeId && progress) {
      progress = stateOf(S, route);
      refreshActive();
    }
    return combined;
  }

  function stop() { persist(); route=progress=null; order=[]; cursor=0; pending=null; }
  // A versioned hand-off record lets the map UI survive reloads and merge
  // progress from another device without exposing mutable internal objects.
  function checkpoint() {
    if (!route || !progress?.active) return null;
    return {schema:1, routeId:route.id, active:{direction:progress.active.direction,hub:progress.active.hub,detours:[...(progress.active.detours||[])]}, visited:[...progress.visited], pending:pending && {edge:pending.edge,reason:pending.reason,options:pending.options.map(option)}};
  }
  function restore(record) {
    if (!record || record.schema !== 1 || !okKey(record.routeId) || !Array.isArray(record.visited)) return null;
    const r=byId(record.routeId); if (!r || S.done[r.id]) return null;
    const active=record.active && typeof record.active==='object' ? record.active : {};
    const direction=active.direction===-1?-1:1, hub=names(r).includes(active.hub)?active.hub:r.stops[0].name;
    const detours=Array.isArray(active.detours)?active.detours.filter(okKey).slice(0,MAX):[];
    const safe={boundary:{routes:{[r.id]:{visited:uniq(record.visited).filter(n=>names(r).includes(n)).slice(0,MAX),active:{direction,hub,detours}}},closed:{},done:{}}};
    const merged=mergeBoundarySaves(saved,safe,[r]);
    Object.assign(S,merged.boundary);
    const opened=open(r.id,{direction,hub,revisit:true});
    if (!opened) return null;
    if (record.pending && Number.isInteger(record.pending.edge)) {
      const c=closure(S,r.id,record.pending.edge);
      if (c) pending={edge:record.pending.edge,reason:c.reason,options:c.options.map(option)};
    }
    persist();
    return snapshot();
  }
  function records() { return catalog.map(r => routeRecord(r.id)); }

  function mergeRecords(recordsToMerge) {
    if (!Array.isArray(recordsToMerge)) return null;
    let result = null;
    for (const record of recordsToMerge) {
      const merged = mergeRecord(record);
      if (merged) result = merged;
    }
    return result;
  }

  function routeRecord(id=route?.id) {
    const r=byId(id); if (!r) return null;
    const visited=stateOf(S,r).visited;
    return {id:r.id,done:!!S.done[id],visited,missing:S.done[id]?[]:names(r).filter(n=>!visited.includes(n)),active:S.routes[id]?.active?structuredClone(S.routes[id].active):null};
  }
  return {byId,open,close,choose,cancelChoice,resumeSaved,snapshot,checkpoint,restore,routeRecord,next,step,revisit,resumeAt,missing,stop,
    merge(other){const combined=mergeBoundarySaves(saved,other,catalog); Object.assign(S,combined.boundary); if (route&&progress) { progress=stateOf(S,route); refreshActive(); } return combined; },
    mergeRecord, mergeRecords, records,
    get active(){return route},get saved(){return saved},get got(){return progress?progress.visited.slice():[]}};
}
