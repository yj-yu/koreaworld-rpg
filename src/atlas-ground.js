// ESA WorldCover classes remapped by the regional terrain pipeline.
const ink = ['f8f6f1','c4e2b2','dcf0c9','a8d2f4','f2e4c7','dcedc7','e5e4df',
  'd4edbf','f4e8ce','e1daca','b6d9bc','edf0cd','eee8db','a8d2f4','a8d2f4']
  .map(c => [0,2,4].map(i => parseInt(c.slice(i,i+2),16)));
export function groundPixels(data) {
  const view = new DataView(data.buffer,data.byteOffset,data.length);
  if (data.length < 160008 || view.getUint32(0,true) !== 0x434c4b53 ||
      view.getUint16(4,true) !== 400 || view.getUint16(6,true) !== 40) throw Error('Invalid ground');
  const pixels = new Uint8ClampedArray(400*400*4);
  for (let i=0; i<160000; i++) {
    const c = ink[data[i+8]];
    if (!c) continue;
    pixels.set(c,i*4);
    pixels[i*4+3] = 255;
  }
  return pixels;
}
