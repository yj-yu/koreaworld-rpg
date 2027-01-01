// Optional close-up companion. Keep the KWO1 colours and their original
// linear byte layout intact. sRGB8 gives hair, lashes and dark fabric
// many more steps near black. UE unpacks these values before lighting.
export const surfaces=Object.freeze({
  base:0,skin:1,lips:2,eyes:3,hair:4,brows:5,metal:6,fabric:7,waterline:8
});

export function surface(part) {
  const name=part.name.toLowerCase();
  if (/^skin/.test(name)) return surfaces.skin;
  if (/hair|strands/.test(name)) return surfaces.hair;
  if (name==='earrings' || part.metal>.64) return surfaces.metal;
  if (['lips','eyes','brows','waterline'].includes(name)) return surfaces[name];
  if (part.mesh?.userData.fabric) return surfaces.fabric;
  const slot=part.mesh?.userData.koopGarment?.slot;
  return ['top','bottom','shoes'].includes(slot) ? surfaces.fabric : surfaces.base;
}
export function srgb(x) {
  if (!Number.isFinite(x)) throw Error('Invalid portrait channel');
  const u=Math.min(1,Math.max(0,x));
  return Math.round(255*(u<=.0031308?12.92*u:1.055*Math.pow(u,1/2.4)-.055));
}
export function palette(body,rigid,outfit) {
  const count=outfit.readUInt32LE(12)+outfit.readUInt32LE(20);
  const data=Buffer.alloc(32+4*count);
  outfit.copy(data,0,0,28);
  data.write('KWP1');
  data.writeUInt32LE(4,28);
  let at=32;
  for(const part of [...body,...rigid]) {
    const code=surface(part);
    const c=part.colours;
    for(let j=0;j<c.length;j+=3) {
      data[at++]=srgb(c[j]);
      data[at++]=srgb(c[j+1]);
      data[at++]=srgb(c[j+2]);
      data[at++]=code;
    }
  }
  if (at!==data.length) throw Error('Fitted palette length');
  return data;
}
