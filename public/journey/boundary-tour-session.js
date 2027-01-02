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
  // Re-enter the unfinished boundary route before the map card is rendered.
  // This keeps a reload on the map, rather than forcing the player to search
  // the 48-course directory again.
  const savedRoutes = state.boundary?.routes;
  const resumeId = savedRoutes && Object.keys(savedRoutes).find(id => savedRoutes[id]?.active);
  if (resumeId) core.resumeSaved(resumeId, { revisit: true });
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
    // Map actions use the same checkpoint boundary as location polling.
    resumeAt:(hub,direction)=>mutate(()=>core.resumeAt(hub,direction)),
    restore:record=>mutate(()=>core.restore(record)),
    revisit:id=>mutate(()=>core.revisit(id)),
    stop:()=>mutate(()=>core.stop()),
    checkpoint:()=>core.checkpoint(),
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    clear:()=>storage.removeItem(key),
    get saved(){ return state; },
  };
}
