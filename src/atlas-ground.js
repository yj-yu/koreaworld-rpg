// ESA WorldCover classes remapped by the regional terrain pipeline.
// Write RGBA bytes in display order once, then copy native words into ImageData.
// Unmapped classes keep the zero word (transparent black).
const ink = new Uint32Array(256);
const rgba = new DataView(ink.buffer);
['f8f6f1','c4e2b2','dcf0c9','a8d2f4','f2e4c7','dcedc7','e5e4df',
  'd4edbf','f4e8ce','e1daca','b6d9bc','edf0cd','eee8db','a8d2f4','a8d2f4']
  .forEach((rgb,index) => rgba.setUint32(index*4,parseInt(rgb+'ff',16),false));

export function groundPixels(data) {
  const view = new DataView(data.buffer,data.byteOffset,data.length);
  if (data.length < 160008 || view.getUint32(0,true) !== 0x434c4b53 ||
      view.getUint16(4,true) !== 400 || view.getUint16(6,true) !== 40) throw Error('Invalid ground');
  const words = new Uint32Array(400*400);
  for (let i=0; i<words.length; i++) words[i] = ink[data[i+8]];
  return new Uint8ClampedArray(words.buffer);
}
