// A region stays active after an error so the existing retry button can
// start a fresh request. Never abort the directory itself on a timeout.
export async function readPage(url, owner) {
  if (owner?.aborted) throw owner.reason;
  const request = new AbortController();
  const { signal } = request;
  const cancel = () => request.abort(owner.reason);
  owner?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => request.abort(Error('Market page timeout')), 15000);
  let stop;
  const aborted = new Promise((_, reject) => {
    stop = () => reject(signal.reason);
    signal.addEventListener('abort', stop, { once: true });
  });
  async function read() {
    const response = await fetch(url, { signal });
    if (signal.aborted) throw signal.reason;
    if (!response.ok) throw Error('Market page unavailable');
    return response.json();
  }
  try {
    return await Promise.race([read(), aborted]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', stop);
    owner?.removeEventListener('abort', cancel);
  }
}
