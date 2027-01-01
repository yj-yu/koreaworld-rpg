// Accept a URL resolver for registers whose source list contains statistics instead of URLs.
export function provinceLoader(signal, fetchData, sources) {
  let current;
  const load = async (province, ready, failed) => {
    if (signal.aborted) return;
    current?.abort();
    const request = current = new AbortController();
    const cancel = () => request.abort();
    signal.addEventListener('abort', cancel, { once: true });

    async function read() {
      const url = typeof sources === 'function' ? sources(province) :
        sources.find(([key]) => key === province)?.[2];
      if (!url) throw Error('Unknown region');
      const response = await fetchData(url, { signal: request.signal });
      if (request.signal.aborted) return;
      if (!response.ok) throw Error('Regional directory ' + response.status);
      return response.json();
    }

    // Settle even if a fetch implementation ignores abort during body reads.
    // Only a deadline should surface an error when a request is cancelled.
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      cancel();
    }, 15000);
    const cancelled = new Promise(resolve => {
      request.signal.addEventListener('abort', () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
    });
    try {
      const payload = await Promise.race([read(), cancelled]);
      if (expired) throw Error('Regional directory timeout');
      if (!request.signal.aborted) ready(payload);
    } catch (error) {
      if (current !== request || signal.aborted) return;
      cancel();
      failed(error);
    } finally {
      // End the child signal even after a successful read. Once detached
      // from the modal it would otherwise stay live after the map opens.
      cancel();
      signal.removeEventListener('abort', cancel);
      if (current === request) current = undefined;
    }
  };
  load.cancel = () => current?.abort();
  return load;
}
