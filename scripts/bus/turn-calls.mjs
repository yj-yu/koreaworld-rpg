// The legacy join can use the stop preceding the actual terminal.
// Compare the published terminal against the same call in the provincial
// archive before changing anything. Never search ahead for a similar name.

export function confirmedTurn(route, stops, source) {
  const previous = route.turn;
  if (!source || route.id !== source.id || route.no !== source.no ||
      !Number.isInteger(previous) || previous < 1 || source.turn !== previous + 1 ||
      source.turn >= stops.length || stops.length !== source.stops.length) return previous;
  const end = source.turn;
  // Missing positions may shift an interior call. An exact final stop
  // remains identifiable even when a waypoint is absent in the archive.
  if (source.missing && end !== stops.length - 1) return previous;
  if (route.from !== stops[0].name || route.to !== stops[end].name ||
      route.to === stops[previous].name) return previous;
  for (let i = 0; i < stops.length; i++) {
    const a = source.stops[i], b = stops[i];
    if (!a || a.id !== b.id || a.name !== b.name || !a.city || a.city.includes('서울') ||
        (i !== end && (a.name === route.to || a.id === stops[end].id))) return previous;
  }
  return end;
}
