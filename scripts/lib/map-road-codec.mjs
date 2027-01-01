// Keep the metre encoding byte-for-byte on unchanged roads. A negative
// point count marks a route whose original vertices need decimetres.
export function encodeMapRoads(roads) {
  const out=[];
  function write(x) {
    if (!Number.isSafeInteger(x) || Math.abs(x)>0x7fffffff) throw Error('Invalid map road integer');
    x=x<0?-2*x-1:2*x;
    do {
      const b=x%128;
      x=Math.floor(x/128);
      out.push(x ? b|128 : b);
    } while (x);
  }
  write(roads.length);
  for (const r of roads) {
    const w=Math.round(r[1]*10);
    if (r.length<6 || r.length%2 || Math.abs(r[1]*10-w)>1e-6)
      throw Error('Invalid map road shape or width');
    const scale=r.slice(2).every(Number.isInteger)?1:10;
    write(r[0]); write(w);
    write((r.length-2)/2*(scale===1?1:-1));
    for (let i=2,x=0,z=0;i<r.length;i+=2) {
      const X=Math.round(r[i]*scale), Z=Math.round(r[i+1]*scale);
      if (X/scale!==r[i] || Z/scale!==r[i+1]) throw Error('Map vertex outside the decimetre grid');
      write(X-x); write(Z-z);
      x=X; z=Z;
    }
  }
  return Buffer.from(out);
}
