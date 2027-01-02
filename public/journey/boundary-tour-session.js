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
    checkpoint:()=>core.checkpoint(),
    // Pull a newer localStorage snapshot and merge it into the running map
    // session. This is intentionally explicit so a background tab never
    // moves the player's destination without an input event.
    sync:()=>mutate(()=>core.merge(read())),
    listen(target=typeof window !== 'undefined' ? window : null) {
      if (!target?.addEventListener) return () => {};
      const onStorage=event => { if (!event || event.key === key) this.sync(); };
      target.addEventListener('storage',onStorage);
      return () => target.removeEventListener?.('storage',onStorage);
    },
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    clear:()=>storage.removeItem(key),
    get saved(){ return state; },
  };
}
