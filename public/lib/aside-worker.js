// The shared helper worker behind aside.js. It loads the module a job names and answers with the function's result.
const load = new Map();
self.onmessage = async ({ data: { i, url, name, args } }) => {
  try {
    if (!load.has(url)) load.set(url, import(url));
    const r = await (await load.get(url))[name](...args);
    if (r?.__give) self.postMessage({ i, value: r.value }, r.move); else self.postMessage({ i, value: r });
  } catch (e) { self.postMessage({ i, error: String(e?.message || e) }); }
};
