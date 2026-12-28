// The trail browser can show an ongoing walk without loading the tracker.
const live = new WeakMap();

export function register(game, trip) {
  live.set(game, trip);
  return () => {
    if (live.get(game) === trip) live.delete(game);
  };
}

export function activeTrip(ctx) {
  const trip = live.get(ctx.game);
  if (trip && !trip.current()) {
    trip.stop(false);
    return null;
  }
  return trip ?? null;
}
