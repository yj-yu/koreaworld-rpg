// First corner and flags in the atlas, centre in this street's frame,
// floor level, side of the projecting room. The road is on the +v side.
export const rows=[
  [44985.3,-166580.1,156,-47.088,.487,7.84,1],
  [44993.6,-166563.7,140,-28.73,.5,7.13,1],
  [45000.3,-166545.5,148,-9.46,1.07,7.779,-1],
  [45010,-166528.5,148,10.09,.03,8.235,-1],
  [45020.1,-166509.2,156,31.87,-.34,9.53,-1],
  [44976.7,-166596.406,156,-65.555,.968,7.979,1],
  [44968.1,-166613.5,148,-84.695,.976,8.11,1]
];
const r=63.35*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
export const origin={x:45012.7,z:-166533.13,angle:63.35};
export function position(row){
  const [,,,u,v,y]=row;
  return {x:origin.x+u*c-v*s,z:origin.z+u*s+v*c,y,angle:origin.angle};
}

// Fall back to ordinary houses if any corner of the outline changes.
export function matches(p,row){
  const {x,z}=position(row);
  const a=7.12,l=4.46,h=2.91;
  const sides=row[6]>0?
    [[-a,h],[-1.55,h],[-1.55,l],[a,l],[a,-l],[-a,-l]]:
    [[-a,l],[1.55,l],[1.55,h],[a,h],[a,-l],[-a,-l]];
  return sides.every(([u,v],i)=>{
    const dx=p[2*i]-x,dz=p[2*i+1]-z;
    return Math.abs(c*dx+s*dz-u)<.19&&Math.abs(c*dz-s*dx-v)<.19;
  });
}

export const cream=0xe9e0cd,blue=0x378491;
export const white=0xf9f4e5;
export const rise=1.723;
export const cornice=2.876;
export const door=s=>-s*2.57;
export const windows=s=>[[-s*5.047,2.91],[s*.486,4.46],[s*5.144,4.46]];
export const verge=(u,i)=>i===4?7.6:i===6?8.214:7.647+.0052*u;
