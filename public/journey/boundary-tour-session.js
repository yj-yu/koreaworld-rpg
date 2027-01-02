import { createBoundaryTourCore } from './boundary-tour-core.js';

const defaultStorage = () => {
  if (typeof localStorage !== 'undefined') return localStorage;
  const data = new Map();
  return { getItem:k=>data.has(k)?data.get(k):null, setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k) };
};

const clone = value => typeof structuredClone === 'function'
  ? structuredClone(value)
  : JSON.parse(JSON.stringify(value));

function routeMap(core, routes) {
  return routes.map(route => {
    const record = core.routeRecord(route.id);
    const saved = core.saved?.boundary;
    const closed = saved?.closed?.[route.id] || {};
    return {
      id: route.id,
      stops: route.stops.map(stop => ({
        ...stop,
        visited: !!record?.visited?.includes(stop.name),
        missing: !!record && !record.done && record.missing.includes(stop.name),
      })),
      done: !!record?.done,
      visited: record ? route.stops.reduce((count, stop) => count + (record.visited.includes(stop.name) ? 1 : 0), 0) : 0,
      total: route.stops.length,
      missing: record?.missing || [],
      active: record?.active ? clone(record.active) : null,
      closures: Object.entries(closed).map(([edge, section]) => ({
        edge: Number(edge),
        reason: section.reason,
        options: (section.options || []).map(option => ({
          id: option.id,
          label: option.label,
          stops: (option.stops || []).map(stop => ({ ...stop, visited: !!record?.visited?.includes(stop.name) })),
          selected: !!record?.active?.detours?.includes(option.id),
        })),
      })),
      canResume: !!record && !record.done && (record.visited.length > 0 || !!record.active),
    };
  });
}

// Browser-facing boundary-tour entry point. Every mutating action writes a
// checkpoint, then notifies the map so an interrupted route is immediately
// visible after reload or a hub hand-off.
export function createBoundaryTourSession({routes, storage=defaultStorage(), key='koreaworld.boundary-tour.v1', saved}={}) {
  if (!Array.isArray(routes) || !routes.length) throw Error('Boundary routes are required');
  let state=saved || read();
  const core=createBoundaryTourCore(routes,state);
  const listeners=new Set();

  function write() {
    storage.setItem(key, JSON.stringify(state));
    const snapshot = mapState();
    for (const listener of listeners) {
      try { listener(snapshot); } catch {}
    }
    return state;
  }
  function read() {
    try { const parsed=JSON.parse(storage.getItem(key)||'{}'); return parsed && typeof parsed==='object' ? parsed : {}; }
    catch { return {}; }
  }
  function mapState() {
    return {
      routes: routeMap(core, routes),
      active: core.snapshot(),
      checkpoint: core.checkpoint(),
    };
  }
  function mutate(fn) { const result=fn(); write(); return result; }

  return {
    core,
    open:(id,opts)=>mutate(()=>core.open(id,opts)),
    close:(edge,reason,choices)=>mutate(()=>core.close(edge,reason,choices)),
    choose:id=>mutate(()=>core.choose(id)),
    cancelChoice:()=>mutate(()=>core.cancelChoice()),
    step:(x,z,now)=>mutate(()=>core.step(x,z,now)),
    resumeSaved:(id,opts)=>mutate(()=>core.resumeSaved(id,opts)),
    resumeOrStart:(id,opts={})=>mutate(()=>core.resumeSaved(id,opts) || core.open(id,opts)),
    restore:record=>mutate(()=>core.restore(record)),
    revisit:id=>mutate(()=>core.revisit(id)),
    merge:other=>mutate(()=>core.merge(other)),
    checkpoint:()=>core.checkpoint(),
    mapState,
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    subscribe:listener=> {
      if (typeof listener !== 'function') return ()=>{};
      listeners.add(listener);
      listener(mapState());
      return ()=>listeners.delete(listener);
    },
    clear:()=>mutate(()=>storage.removeItem(key)),
    get saved(){ return state; },
  };
}
