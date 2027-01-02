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
    revisit:id=>mutate(()=>core.revisit(id)),
    // Expose the same hub hand-off used by the map so an interrupted boundary
    // circuit can resume in reverse without reaching into the core object.
    resumeAt:(hub,direction)=>mutate(()=>core.resumeAt(hub,direction)),
    stop:()=>mutate(()=>core.stop()),
    merge:other=>mutate(()=>core.merge(other)),
    checkpoint:()=>core.checkpoint(),
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    clear:()=>storage.removeItem(key),
    get saved(){ return state; },
  };
}
