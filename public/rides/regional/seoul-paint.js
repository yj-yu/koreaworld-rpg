// Seoul Land's Big Carousel has a blue gate, a pink and blue plinth and a
// cream and red fascia with gold medallions. https://seoulland.co.kr/attractions?idx=12
// Work only on this visit's private copy of the static Frame. Preserve the
// roof stripes, original poles, all moving horses and the separate night bulbs.
function finish(frame) {
  // gen-park-rides.mjs writes linear RGB bytes, padded to four. Compare whole
  // palette entries, preserving the boundaries between adjacent parts.
  const { position, normal, color } = frame.geometry.attributes, ink = frame.material.color.clone();
  const packed = new Uint32Array(color.array.buffer, color.array.byteOffset, color.count);
  const word = new Uint32Array(1), channels = new Uint8ClampedArray(word.buffer);
  const rgb = hex => {
    ink.setHex(hex);
    channels[0] = ink.r*255; channels[1] = ink.g*255; channels[2] = ink.b*255;
    return word[0];
  };
  const bronze = rgb(0x764332), brass = rgb(0xb77531), navy = rgb(0x193945), pine = rgb(0x194f53);
  const underside = rgb(0x865139), aqua = rgb(0x80bdbb), red = rgb(0xb12f39), gold = rgb(0xe4aa49);
  const mirror = rgb(0x80a8ab), shade = rgb(0x5d8592), ochre = rgb(0xcf8c36);
  const blue = rgb(0x1985c9), pink = rgb(0xe76c9a), sky = rgb(0x1696c0), rail = rgb(0xb8c9dc);
  const wine = rgb(0x922337), cream = rgb(0xffe7be), panel = rgb(0xede0d2), amber = rgb(0xffb932);
  for (let i=0; i<packed.length; i++) {
    const y = position.getY(i);
    switch (packed[i]) {
      case bronze: {
        const a = Math.atan2(normal.getX(i),normal.getZ(i));
        packed[i] = Math.floor(a*12/Math.PI) & 1 ? pink : sky;
        break;
      }
      case navy: packed[i] = blue; break;
      case brass: if (y < .2) packed[i] = blue; else if (y > 1.07 && y < 1.14) packed[i] = rail; break;
      case pine: packed[i] = y < .38 ? blue : y < 3.6 || y > 6 ? wine : cream; break;
      case underside: packed[i] = panel; break;
      case mirror: packed[i] = ochre; break;
      case shade:
      case aqua: packed[i] = wine; break;
      case gold: if (y > 3.74 && y < 4.27 && Math.abs(normal.getY(i)) < .02) packed[i] = wine; break;
      case red: packed[i] = amber; break;
    }
  }
}

// The landmark may disappear before the park, or outlive it in the cache.
// The owner still disposes the original geometry and the shared material.
export function paintCarousel(site, carriage) {
  const root = carriage.parent, frame = root?.getObjectByName?.('Frame'), geo = frame?.geometry;
  const { color, normal, position } = geo?.attributes || {};
  if (!frame?.visible || frame.parent !== root || !frame.material?.color || !normal || !position ||
      !color?.normalized || color.itemSize !== 3 || color.data?.stride !== 4 || color.offset !== 0) return;
  // Stored buffers may contain placeholders after context loss. Retry on the
  // next step only while the landmark and its visit still own the same node.
  if (globalThis.__koopRest?.whole?.(geo, []) === false || !(color.array instanceof Uint8Array)) return;
  const copy = frame.clone(false);
  copy.name = 'seoulland-carousel-paint';
  copy.geometry = geo.clone();
  finish(copy);
  const mount = site.mount = { restore };
  function restore(event) {
    if (site.mount !== mount) return;
    site.mount = null;
    frame.removeEventListener('removed', restore);
    carriage.removeEventListener('removed', restore);
    copy.geometry.removeEventListener('dispose', restore);
    copy.removeFromParent(); frame.visible = true;
    if (event?.type !== 'dispose') copy.geometry.dispose();
  }
  frame.addEventListener('removed', restore);
  carriage.addEventListener('removed', restore);
  copy.geometry.addEventListener('dispose', restore);
  frame.visible = false; root.add(copy);
}
