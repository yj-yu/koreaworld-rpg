// Mangwon passage. The traffic sign states 3.0 m. The soffit, slats,
// bollard spacing and elevations are model estimates. Keep all pieces in
// the existing structure batch. The road and cycleway never share a floor.
export const mangwon = p => p[0]===-7207 && p[1]===1279.4;
export const mangwonPath = p => p[0]===-7211.5 && p[1]===1276.9;

const black=[.023,.025,.025], yellow=[.93,.55,.035], white=[.86,.86,.81];
const face=[.46,.25,.102],oak=[.67,.38,.148],concrete=[.345,.342,.337];
export function mangwonPortal(B,box,ext,P,Y,ped,asphalt) {
  const w=ped?1.5:3.05, h=ped?2.75:3.32;
  const floor=ped ? [.42,.4,.37] : asphalt;
  const core=P.slice(1,3), H=Y.slice(1,3);
  ext(core,H,[[-w,h],[-w,0]],concrete);
  ext(core,H,[[w,0],[w,h]],concrete);
  ext(core,H,[[w,h],[-w,h]],[.095,.094,.09]);
  // Close the cut in the terrain above and behind both portals.
  ext(core,H,[[-w-.28,-.3],[-w-.28,h+.53],[w+.28,h+.53],[w+.28,-.3]],concrete);
  for(const side of [-1,1]) {
    const a=side*(w-.015);
    ext(core,H,[[a,1.38],[a,1.55]],[.095,.19,.17]);
  }
  if(!ped) {
    // End each stripe squarely beyond the circulating lane on the apron.
    const lead=[P[0][0]*.16+core[0][0]*.84,P[0][1]*.16+core[0][1]*.84];
    for(const o of [-2.68,0,2.68])ext([lead,...P.slice(1)],Y,[[o-.074,.027],[o+.074,.027]],yellow);
  }
  const [x,z]=core[0],dx=core[1][0]-x,dz=core[1][1]-z,L=Math.hypot(dx,dz);
  const ux=dx/L,uz=dz/L;
  // Carry the apron past the terrain cut and return its exposed sides
  // to the embankment just before the adjoining street.
  const apron=P.map(([x,z],i)=>{
    const d=i===0 ? -1.4 : i===3 ? 1.3 : 0;
    return [x+ux*d,z+uz*d];
  });
  ext(apron,Y,[[-w-.29,0],[w+.29,0]],floor);
  for(const sign of [-1,1]){
    const a=sign*w;
    const outer=sign===(ped?-1:1);
    const top=outer?[.02,.19,h+.35,.08]:[.02,.08,.12,.04];
    for(const [i,j] of [[0,2],[2,4]]) {
      const q=apron.slice(i,j),y=Y.slice(i,j),rise=top.slice(i,j);
      const wall=[[a,-.2],[a,rise],[a+sign*.26,rise],[a+sign*.26,-.55]];
      ext(q,y,sign>0 ? wall : wall.reverse(),concrete);
    }
  }
  const put=(s,t,b,l,a,d,c)=>box(B,x+s*ux-t*uz,H[0]+(H[1]-H[0])*s/L+b,z+s*uz+t*ux,l,a,d,c,ux,uz,-1);
  for(let s=2.6;s<L;s+=6.4)for(const side of [-1,1]) {
    put(s,side*(w-.58),h-.17,1.1,.13,.22,[1,.94,.8]);
    if(!ped && side===1)put(s,0,.035,.17,.027,.112,white);
  }
  if(!ped)for(let s=.03;s<L;s+=1.35)for(const side of [-1,1]){
    const l=Math.min(1.35,L-s);
    put(s+l/2,side*(w-.105),0,l,.26,.2,Math.round(s/1.35)%2?yellow:black);
  }
  for(const side of [1,-1]) {
    const p=side>0?0:L;
    // The park frontage is taller. Recess the two independent portals
    // below the elevated access road and put an apron outside each.
    const top=side>0 ? 7.65 : 6.15;
    put(p,0,h,.78,top-h,2*w+.72,face);
    put(p,0,top,.96,.17,2*w+.94,[.036,.177,.189]);
    for(let t=-w;t<=w+.15;t+=.32)put(p-side*.42,t,h,.08,top-h,.18,oak);
    for(const k of [-1,1])put(p,k*(w+.14),0,.85,h,.32,oak);
    if(ped)continue;
    const gate=p-side*1.86;
    for(const k of [-1,1])for(let j=0;j<10;j++)
      put(gate,k*(w-.11),j*.3,.16,.301,.16,j%2?yellow:black);
    for(let j=0;j<22;j++)put(gate,(j-10.5)*.3,3,.17,.17,.301,j%2?black:yellow);
    // Staggered speed humps at the river end only.
    if(side>0)for(const k of [-1,1])for(let j=0;j<7;j++)
      put(k>0 ? -.04 : 2.06,k*(.28+j*.37),.032,1.94,.038,.371,j%2?white:yellow);
  }
}
