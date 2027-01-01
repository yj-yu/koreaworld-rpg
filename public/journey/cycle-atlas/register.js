const register = new URL('../../data/cycle-atlas/sites.json', import.meta.url);

export async function readRegister(signal, current) {
  const request = new AbortController();
  const cancel = () => request.abort();
  function check() {
    if (signal.aborted || request.signal.aborted || !current()) {
      throw Error('Inactive cycling register');
    }
  }
  async function read() {
    check();
    const response = await fetch(register, { signal: request.signal });
    check();
    if (!response.ok) throw Error('Cycling register unavailable');
    const content = await response.text();
    check();
    if (content.length > 32000) throw Error('Unexpected cycling register size');
    return JSON.parse(content);
  }

  // A stalled body may ignore abort. Settle the UI even in that case.
  const stopped = new Promise((_, reject) => {
    request.signal.addEventListener('abort', () => reject(Error('Cycling register cancelled')), { once: true });
  });
  signal.addEventListener('abort', cancel, { once: true });
  const deadline = setTimeout(cancel, 15000);
  try {
    return await Promise.race([read(), stopped]);
  } catch (error) {
    cancel();
    throw error;
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener('abort', cancel);
  }
}
