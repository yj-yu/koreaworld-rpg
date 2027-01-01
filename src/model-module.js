// A failed dynamic import can stick to its URL for the rest of the page.
// Share the request (including retries) across all tiles and loader instances.
// A longer outage gets one probe per cooldown, only while there is demand.
export function modelModule(file) {
  let task, failures = 0, resume = 0;
  async function request() {
    for (;;) {
      const url = new URL(file, document.baseURI);
      if (failures) url.searchParams.set('retry', failures);
      try {
        return await import(/* @vite-ignore */ url.href);
      } catch (err) {
        if (++failures > 2) {
          resume = performance.now() + Math.min(30000, 1000 * 2 ** (failures - 3));
          throw err;
        }
        await new Promise(done => setTimeout(done, 250 * failures));
      }
    }
  }
  return () => {
    if (!task || resume && performance.now() >= resume) {
      resume = 0;
      task = request();
    }
    return task;
  };
}

// Share a successful load, but let the next caller rebuild a rejected
// pack or manager. Prefetch has no caller waiting for the result.
export function modelTask(load) {
  let task;
  return (...args) => {
    if (!task) {
      task = load(...args);
      task.catch(() => { task = null; });
    }
    return task;
  };
}

// Decoders are requested after a binary has arrived. Keep those bytes
// through the first cooldown, sharing one timer across the waiting models.
// If the probe fails, release them back to the owner's normal retry policy.
export function bufferedDecoder(load) {
  return modelTask(async () => {
    try { return await load(); }
    catch {
      await new Promise(done => setTimeout(done, 1100));
      return load();
    }
  });
}

// The world, palace fences and local street props share the same module.
// One import() for all: the module reads its table first, and Safari hands it to a second caller before that is done.
export const landmarkModule = modelTask(() => import('./landmarks/index.js'));

export const meshoptModule = modelModule('lib/meshopt_decoder.js');
export const bufferedMeshopt = bufferedDecoder(meshoptModule);
