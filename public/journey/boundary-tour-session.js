import { createBoundaryTourCore } from './boundary-tour-core.js';

const defaultStorage = () => {
  if (typeof localStorage !== 'undefined') return localStorage;
  const data = new Map();
  return { getItem:k=>data.has(k)?data.get(k):null, setItem:(k,v)=>data.set(k,String(v)), removeItem:k=>data.delete(k) };
};

// Browser-facing boundary-tour entry point. Mutations are checkpointed eagerly.
// A failed write stays in memory and is exposed to the map card for retry.
export function createBoundaryTourSession({routes, storage=defaultStorage(), key='koreaworld.boundary-tour.v1', saved}={}) {
  let state=saved || read();
  const core=createBoundaryTourCore(routes,state);
  let pending = null;
  let attempts = 0;
  let lastError = null;
  let status = 'saved';

  function read() {
    try {
      const parsed=JSON.parse(storage.getItem(key)||'{}');
      return parsed && typeof parsed==='object' ? parsed : {};
    } catch { return {}; }
  }
  function markFailure(error, value) {
    pending = value;
    attempts++;
    lastError = error instanceof Error ? error.message : String(error || 'save failed');
    status = 'pending';
    return false;
  }
  function write() {
    const value = JSON.stringify(state);
    try {
      storage.setItem(key, value);
      pending = null;
      attempts = 0;
      lastError = null;
      status = 'saved';
      return state;
    } catch (error) {
      markFailure(error, value);
      return state;
    }
  }
  function retrySave() {
    if (pending == null) return true;
    try {
      storage.setItem(key, pending);
      pending = null;
      attempts = 0;
      lastError = null;
      status = 'saved';
      return true;
    } catch (error) {
      markFailure(error, pending);
      return false;
    }
  }
  function saveStatus() {
    return { status, attempts, pending: pending != null, lastError };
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
    retrySave,
    saveStatus,
    routeRecord:id=>core.routeRecord(id),
    snapshot:()=>core.snapshot(),
    clear:()=>{ pending=null; status='saved'; attempts=0; lastError=null; return storage.removeItem(key); },
    get saved(){ return state; },
  };
}
