import { createBoundaryTourCore } from './boundary-tour-core.js';

const defaultStorage = () => {
  if (typeof localStorage !== 'undefined') return localStorage;
  const data = new Map();
  return { getItem:k=>data.has(k)?data.get(k):null, setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k) };
};

// Browser-facing boundary-tour entry point. Every mutating action writes a
// small checkpoint, so map navigation and a reload share one resume path.
export function createBoundaryTourSession({routes, storage=defaultStorage(), key='koreaworld.boundary-tour.v1', saved}={}) {
  let state=saved || read();
  const core=createBoundaryTourCore(routes,state);
  // Recreate the active route immediately after a reload so the map pin and
  // journal card expose the same next stop without a second manual start.
  core.resumeSaved?.();
  function write() { storage.setItem(key, JSON.stringify(state)); return state; }
  function read() {
    try { const parsed=JSON.parse(storage.getItem(key)||'{}'); return parsed && typeof parsed==='object' ? parsed : {}; }
    catch { return {}; }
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
    restore:record=>mutate(()=>core.restore(record)),
    resumeSaved:(id)=>mutate(()=>core.resumeSaved(id)),
    revisit:id=>mutate(()=>core.revisit(id)),
    checkpoint:()=>core.checkpoint(),
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    clear:()=>storage.removeItem(key),
    get saved(){ return state; },
  };
}
