// Only act on the reservation created here. Never pick the first connected phone.
import { setTimeout as wait } from 'node:timers/promises';

export function reservationId(output, before, after) {
  const words = output.split(/[^a-zA-Z0-9_-]+/);
  const candidates = after.filter(id => /^[\w-]+$/.test(id) && !before.includes(id) && words.includes(id));
  if (candidates.length !== 1) throw Error('Cannot identify reservation. Check android device remote list and remove the new reservation manually.');
  return candidates[0];
}

export function connectedDevice(output, before, after) {
  const ports = output.match(/\b\d{2,5}\b/g) || [];
  const found = after.filter(id => !before.includes(id) && /^(?:localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(id) &&
    ports.includes(id.split(':').at(-1)));
  if (found.length > 1) throw Error('Ambiguous ADB port');
  return found[0];
}

export async function withReservation({ remote, devices, model, use, signal, log = console.log }) {
  async function list() {
    try { return (await remote('list', '--short')).trim().split(/\s+/); }
    catch (error) {
      // Android CLI reports an empty list on stdout and exits with status 1.
      if (error.code === 1 && error.stdout?.trim() === 'No reservations found.') return [];
      throw error;
    }
  }
  const before = await list();
  signal?.throwIfAborted();
  const output = await remote('create', model, '--connect=false');
  log(output);
  // CLI create prints a connect command. Use its ID even if a later list request fails.
  const hint = output.match(/device remote connect\s+([a-zA-Z0-9][\w-]*)\b/)?.[1];
  const id = hint && !before.includes(hint) ? hint : reservationId(output, before, await list());
  let connected = false;
  try {
    log('Reserved ' + id);
    signal?.throwIfAborted();
    const existing = await devices();
    const result = await remote('connect', id);
    connected = true;
    for (let i = 0; i < 20; i++) {
      const serial = connectedDevice(result, existing, await devices());
      if (serial) return await use(serial);
      await wait(500, undefined, { signal });
    }
    throw Error('Remote ADB device did not appear on the reported port');
  } finally {
    if (connected) await remote('disconnect', id).catch(e => log(e.message));
    try { await remote('remove', id); }
    catch (e) {
      log('Release failed, retrying ' + id + ': ' + e.message);
      await remote('remove', id);
    }
    log('Released ' + id);
  }
}

// Each call runs locally inside the phone's WebView. Only completed samples cross ADB.
export async function evaluate(port, expression, signal, preload) {
  const views = await (await fetch('http://127.0.0.1:' + port + '/json', { signal })).json();
  const target = views.find(v => v.type === 'page');
  if (!target) throw Error('WebView not ready');
  const url = new URL(target.webSocketDebuggerUrl);
  const ws = new WebSocket('ws://127.0.0.1:' + port + url.pathname);
  try {
    return await new Promise((resolve, reject) => {
      signal.onabort = () => reject(signal.reason);
      ws.onerror = () => reject(Error('WebView unavailable'));
      ws.onclose = () => reject(Error('WebView closed'));
      const evaluate = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate',
        params: { expression, returnByValue: true, awaitPromise: true } }));
      // Retain the DevTools connection until the new document has actually run the probe.
      ws.onopen = () => preload ? ws.send(JSON.stringify({ id: 4, method: 'Page.enable' })) : evaluate();
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.id === 4 && !m.error) return ws.send(JSON.stringify({ id: 2, method: 'Page.addScriptToEvaluateOnNewDocument',
          params: { source: preload } }));
        if (m.id === 2 && !m.error) return evaluate();
        if (!m.id) return;
        const err = m.result?.exceptionDetails;
        if (m.error || err) reject(Error(m.error?.message || err.exception?.description || err.text));
        else if (!preload || (m.id === 1 && !m.result.result.value)) resolve(m.result.result.value);
        else {
          const check = () => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: 3, method: 'Runtime.evaluate',
              params: { expression: 'typeof window.__glBytes === "function"' } }));
          };
          if (m.id === 3 && m.result.result.value) resolve(true);
          else setTimeout(check, 250);
        }
      };
    });
  } finally { signal.onabort = null; ws.close(); }
}
