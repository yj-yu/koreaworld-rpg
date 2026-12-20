import { citizenMemory } from './citizen-memory.js';

// Coalesce writes. Synchronous flush is reserved for leaving a body or page.
export function memoryStorage(key, read, write, events = globalThis) {
  let journal, pending, dirty = false;
  const idle = events.requestIdleCallback?.bind(events);
  function flush() {
    if (pending != null) {
      if (idle) events.cancelIdleCallback(pending);
      else clearTimeout(pending);
      pending = null;
    }
    if (!dirty) return true;
    // A quota failure on idle must remain retryable at pagehide or handoff.
    // Older adapters return undefined on success, some throw on failure.
    try {
      if (write(key,journal.snapshot()) === false) return false;
    } catch { return false; }
    dirty = false;
    return true;
  }
  function change() {
    dirty = true;
    if (pending == null) pending = idle ? idle(flush,{timeout:3000}) : setTimeout(flush,1200);
  }
  function reload() {
    dirty = false;
    flush();
    journal = citizenMemory(read(key,null),change);
    return journal;
  }
  function beforeSwitch(event) {
    if (!flush()) event.preventDefault();
  }
  events.addEventListener('koop:body-save',beforeSwitch);
  events.addEventListener('pagehide',flush);
  return {reload,flush,dispose() {
    flush();
    events.removeEventListener('koop:body-save',beforeSwitch);
    events.removeEventListener('pagehide',flush);
  }};
}
