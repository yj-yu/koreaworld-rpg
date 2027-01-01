// A short whitewashed trough with a turquoise stripe and painted
// red petals. The roots and old stems remain visible behind the lip.
export function trough(k,ground,solid){
  const x=4.843,z=2.284,y=ground(x,z);
  const rim=0xdedfd0;
  solid(x,z,1.724,.403,.872);
  k.box(x,y+.18,z,3.397,.294,.773,0xada99b);
  k.box(x,y+.279,z,3.446,.083,.834,0x439ba7);
  k.box(x,y+.405,z,3.438,.242,.824,rim);
  k.box(x,y+.509,z,3.494,.066,.866,0xe8ede6);
  k.box(x,y+.543,z,3.309,.017,.687,0x61513c);
  for(const d of [-1,1])for(const n of [-1,0,1]){
    const a=x+1.014*n,b=z+d*.419;
    for(let j=0;j<5;j++){
      const t=j*1.256637,h=.376+Math.sin(t)*.051;
      const u=a+.075*Math.cos(t);
      k.front(u,y+h,b,.077,.064,j===2?0xba302d:0xbe5241);
    }
    k.front(a,y+.381,b+d*.002,.059,.072,0xe9ab4b);
  }
  let seed=119;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(let i=0;i<56;i++){
    const u=x+(rand()-.5)*3.125,b=z+(rand()-.5)*.569;
    const p=[u,y+.544,b],h=p[1]+.109+.144*rand();
    for(let j=0;j<4;j++){
      const a=Math.cos(j*1.571+i)*.173,r=Math.sin(j*1.571+i)*.173;
      const tip=[u+a,h+.04,b+r],color=i%3?0x697a37:0x455f39;
      for(const d of [-1,1]){
        const edge=[u+a*.563-r*.23*d,h-.03,b+r*.563+a*.23*d];
        if(d<0)k.face(p,tip,edge,null,color,null,.8);
        else k.face(p,edge,tip,null,color);
      }
    }
  }
}
