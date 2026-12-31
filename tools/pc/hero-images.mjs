// Only these public images can be referenced by an external hero GLB.
// Asset inventory, model import and incremental reuse share the same list.
export const heroImages = Object.freeze(['tex/buam-atlas.jpg','tex/bukchon-atlas.jpg','tex/campus-gloss.png','tex/campus-rooms.png','tex/campus-walls.jpg','tex/church-atlas.jpg','tex/eunpyeong-atlas.jpg','tex/hanyang-wall-courses.jpg','tex/hanyang-wall-stone.jpg','tex/jeonju-atlas.jpg','tex/jeonju-glow.jpg',
  'tex/hwaseong-wall-glow.png','tex/hwaseong-wall.jpg','tex/namsangol-atlas.jpg','tex/palace-atlas.jpg','tex/palace-giwa-n.jpg','tex/palace-giwa.jpg',
  'tex/palace-royal-glow.jpg','tex/palace-royal.jpg','tex/plaza-granite.png']);

export function headerEnd(bytes,length) {
  const end=bytes.length>=20 ? 20+bytes.readUInt32LE(12) : 0;
  if (!end || bytes.toString('ascii',0,4)!=='glTF' || bytes.readUInt32LE(4)!==2 ||
      bytes.readUInt32LE(8)!==length || bytes.toString('ascii',16,20)!=='JSON' || end>length)
    throw Error('Invalid hero GLB');
  return end;
}
