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
  if (key !== 'bus' || (id && !id.startsWith('transit-extra-rail-'))) {
    return mod.extraRoutes(key,{id,signal});
  }
  const [routes, {railRelays}] = await Promise.all([
    mod.extraRoutes(key,{signal}),
    import('./rail-relay.js')
  ]);
  signal?.throwIfAborted();
  const relays = railRelays(routes,id);
  return id ? relays : routes.concat(relays);
}

// A saved trip is read before the player can reopen the pass. Release the
// caller even when a module import or a response body ignores cancellation.
// Only abort the child so the session can offer a fresh retry.
export async function checkpoint(parent,read) {
  if (parent?.aborted) return false;
  const controller = new AbortController();
  let cancel;
  const cancelled = new Promise(resolve => {
    cancel = () => {
      controller.abort();
      resolve(false);
    };
  });
  const timer = setTimeout(cancel,15000);
  parent?.addEventListener('abort',cancel,{once:true});
  try {
    return await Promise.race([cancelled,read(controller.signal)]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener('abort',cancel);
  }
}

export async function restore(pass,trip,sections,load=extend,{signal:parent,valid}={}) {
  if (!trip) return true;
  if (parent?.aborted || (valid && !valid())) return false;
  const {category,id,index} = trip;
  if ((!sections.has(category) && category!=='relay') || typeof id !== 'string' || !Number.isSafeInteger(index) || index<0) {
    pass.stop();
    return true;
  }
  return checkpoint(parent,async signal=>{
    const stale = () => signal.aborted || (valid && !valid());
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
  });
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
