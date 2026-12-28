// Encode daily destinations as one bit per station. Keep weekday-only,
// weekend and other exceptions sparse instead of seven national matrices.
export function directRail(files) {
  const boards = Array.from(files.values(), text => JSON.parse(text));
  const places = boards.map(board => board.from);
  const key = ([, x, z]) => x + '_' + z;
  const index = new Map(places.map((row, i) => [key(row), i]));
  if (index.size !== places.length) throw Error('Ambiguous station coordinates');
  const links = boards.map((board, from) => {
    const masks = new Uint8Array(places.length);
    const ids = board.places.map(place => {
      const id = index.get(key(place));
      if (id === undefined || id === from || places[id][0] !== place[0]) throw Error('Unknown station');
      return id;
    });
    for (const trip of board.trips) {
      for (let i = 4; i < trip.length; i += 2) masks[ids[trip[i]]] |= trip[0];
    }
    const daily = Buffer.alloc(Math.ceil(places.length / 8));
    const exceptions = [];
    masks.forEach((mask, to) => {
      if (mask === 127) daily[to >> 3] |= 1 << (to & 7);
      else if (mask) exceptions.push(to, mask);
    });
    return [daily.toString('base64'), ...exceptions];
  });
  const text = JSON.stringify({ v: 1, places, links }) + '\n';
  if (Buffer.byteLength(text) > 32768) throw Error('Rail lookup exceeds the mobile page budget');
  return text;
}
