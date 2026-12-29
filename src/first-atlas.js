// streetTiles and the regional streamer await the same early file. Either may
// finish first. Share only that buffer's parse, never a URL or a failed read.
let catalogues;
export function firstAtlas(bytes) {
  catalogues ??= new WeakMap();
  if (!catalogues.has(bytes)) {
    const atlas = JSON.parse(new TextDecoder().decode(bytes));
    catalogues.set(bytes, atlas);
  }
  return catalogues.get(bytes);
}
