// A southern window bay between two splayed wings. Local coordinates
// follow the long front wall and the centre of each individual footprint.
const shell=0xd7d1c9,cream=0xece8df,shade=0x918883;
const brown=0x695655,stone=0xafa29a,deep=0x45424b,lap=0x897673;
const plan=[
  [-16.9,-19.6],[-7.1,-19.6],[-7.1,-17.94],[5.48,-17.94],[5.48,-19.6],[15.4,-19.6],
  [15.4,-11.5],[24.5,.46],[15.57,7.1],[13.53,4.4],[9.92,7.05],[9.92,11.7],
  [12.17,11.7],[12.17,17.72],[-11.62,17.72],[-11.62,12.42],[-9.45,12.42],
  [-9.45,8.3],[-13.19,6.13],[-15.07,8.96],[-24.51,3.25],[-16.9,-8.66],
];
// Widths in bays, and the number of apartments grouped behind each pier.
const groups=[3,0,4,0,3,2,4,3,0,1,1,0,1,6,1,0,1,1,0,3,4,3];
const fins=new Set([5,9,10,12,14,16,17,21]);
const ends=new Set([6,7,13,19,20]);

function faceBays(k,w,i){
  const {site:{base,roof,floors,wing},uv}=k;
  const {length:l,extrusion:rib,surface,cap}=w;
  const n=groups[i],end=ends.has(i),fin=fins.has(i);
  if(!n){
    rib(-.03,l+.03,base,roof,-.075,.05,stone,shell);
    return;
  }
  const width=l/n,band=fin?brown:shell;
  const rows=floors-3,half=Math.floor(rows/2);
  const datum=base+(roof-base)*half/rows;
  const cut=fin?.5:.235;
  const floor=base+.43;
  for(let j=0;j<n;j++){
    const a=j*width,b=a+width;
    const x=fin?18+((i+j)%3)*2:((Number(wing)+4*i+j)%9)*2;
    const pane=(lo,r)=>uv('office',x/24,(x+2)/24,(lo+r)/24,lo/24);
    const start=(i+j)%4;
    surface(a,b,floor,datum-.33,0,pane(start,half));
    surface(a,b,datum+.33,roof-.43,0,pane(3-start,rows-half));
  }
  for(let j=0;j<=n;j++){
    const u=j*width;
    const pier=j===0||j===n?Math.min(width*.32,end?.54:.37):fin?.36:.22;
    rib(Math.max(-.09,u-pier),Math.min(l+.09,u+pier),base,roof,-.06,cut,band,cream,shade);
    if(j===0&&end)k.detail(()=>surface(.02,.18,base+.53,roof-.52,cut+.022,stone));
  }
  rib(-.16,l+.16,base,base+.44,-.15,.43,stone,cream,shade);
  rib(-.13,l+.13,datum-.34,datum+.34,-.11,.28,fin?lap:shell,cream,shade);
  rib(-.12,l+.12,roof-.44,roof,-.085,.44,band,cream);
  // On the broad fronts, reveal each slab edge and the exposed
  // underside. The shorter returns carry the same bands in the glass.
  if(!end)return;
  k.detail(()=>{
    for(const [a,b,r] of [[floor,datum-.33,half],[datum+.33,roof-.43,rows-half]]){
      for(let j=1;j<r;j++){
        const y=a+(b-a)*j/r;
        surface(.115,l-.115,y-.24,y+.25,.162,shell);
        cap(.115,l-.115,y+.25,0,.162,cream);
        cap(.115,l-.115,y-.24,.162,0,shade);
      }
    }
  });
}

export function apartments(k){
  const {offset:[x,z],base,roof}=k.site;
  const ring=plan.map(([a,b])=>[x+a,z+b]);
  const faces=k.tier(ring,base,roof,shell);
  faces.forEach((w,i)=>faceBays(k,w,i));
  // Extend only the tower footprints to grade. Do not enclose the raised
  // garden passage or fill the opening underneath its bridges.
  k.proxy([x-16.9,x+15.4,z-19.6,z+4],-3,roof,0x9d9ca0,-14);
  k.proxy([x-11.62,x+12.17,z+4,z+17.72],-3,roof,0xaaa4a0,-14);
  for(const [a,b,angle] of [[16.86,-1.8,-.93],[-17.45,-.73,1.02]]){
    k.far.push([x+a-7.56,x+a+7.56,z+b-5.45,z+b+5.45,-3,roof,0x928c91,angle]);
    k.walls.push(-14);
  }
  return faces;
}
