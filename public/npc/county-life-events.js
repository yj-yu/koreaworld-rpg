// A single optional listener for actual, completed street-story observations.
// The base neighborhood stamp is independent of this book. Nothing is queued
// when the player has not opened the book; no frame loop, DOM or network work.
let listener = null;

export function listenCountyLife(receive, replaced) {
  if (typeof receive !== 'function') throw new TypeError('county-life listener');
  const slot = { receive, replaced };
  const previous = listener;
  // Only the latest active player controller can receive a new observation.
  listener = slot;
  previous?.replaced?.();
  return () => { if (listener === slot) listener = null; };
}

export function observeCountyLife(region, day, a, b, event) {
  const slot = listener;
  // The optional journal must never interrupt a citizen conversation.
  try { slot?.receive(region, day, a, b, event); } catch { /* view may be closing */ }
}
