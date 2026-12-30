// Older WebViews support AbortController but not throwIfAborted or reason.
// Keep the original signal for fetch and never mutate its prototype.
export function checkAbort(signal) {
  if (!signal) return;
  if (typeof signal.throwIfAborted === 'function') return signal.throwIfAborted();
  if (!signal.aborted) return;
  if (signal.reason !== undefined) throw signal.reason;
  throw new DOMException('Regional search cancelled', 'AbortError');
}
