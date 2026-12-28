const extras = new Map([
  ['ferry',['port-extra-',()=>import('./port-extra.js')]],
  ['bus',['transit-extra-',()=>import('./transit-extra.js')]],
  ['tourism',['heritage-tourism-',()=>import('./heritage-extra.js')]],
  ['trails',['heritage-trails-',()=>import('./heritage-extra.js')]],
  ['delivery',['cargo-extra-',()=>import('./market-extra.js')]]
]);

export function supportsMore(key) {
  return extras.has(key);
}

export async function extend(key,signal,id) {
  const loader = extras.get(key);
  if (!loader || (id && !id.startsWith(loader[0]))) return [];
  signal?.throwIfAborted();
  const mod = await loader[1]();
  signal?.throwIfAborted();
  return mod.extraRoutes(key,{id,signal});
}

// No promise cache. A closed sheet must release all parsed route packs.
// A failed network request keeps the player's last checkpoint for a retry.
export async function restore(pass,trip,sections,load=extend,{signal,valid}={}) {
  if (!trip) return true;
  const stale = () => signal?.aborted || (valid && !valid());
  if (stale()) return false;
  const {category,id,index} = trip;
  if ((!sections.has(category) && category!=='relay') || typeof id !== 'string' || !Number.isSafeInteger(index) || index<0) {
    pass.stop();
    return true;
  }
  try {
    if (category==='relay') {
      const {savedRoute} = await import('./relay/packs.js');
      if (stale()) return false;
      const route = await savedRoute(id,{signal});
      if (stale()) return false;
      if (!pass.start(category,route,index,true)) pass.stop();
      return true;
    }
    const routes = extras.has(category) && id.startsWith(extras.get(category)[0])
      ? await load(category,signal,id)
      : (await sections.get(category)[2]()).routes;
    if (stale()) return false;
    const route = routes.find(item=>item.id===id);
    if (!pass.start(category,route,index,true)) pass.stop();
    return true;
  } catch {
    return false;
  }
}

export function requests() {
  let current;
  function cancel() {
    current?.abort();
    current = undefined;
  }
  function begin() {
    cancel();
    current = new AbortController();
    return current.signal;
  }
  return {begin,cancel};
}
