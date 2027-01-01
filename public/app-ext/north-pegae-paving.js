// The skier's walk stays on the local relief. Sample each band rather
// than spanning the hollow between the ticket hut and the clock tower.
const edge=0x7a7972,border=0xaf7661;
const slab=[0xbdb6a7,0xb6afa2,0xb8b2a7,0xbcb6ab,0xbab2a4];
function* flags(k,ground,route,width){
  const bands=[-1,-.914,-.776,-.269,.269,.776,.914,1];
  const colour=[edge,border,null,null,null,border,edge];
  let count=0,prev;
  function direction(a,b){
    const [u,v]=route[a],[x,z]=route[b],d=Math.hypot(x-u,z-v);
    return [(v-z)/d,(x-u)/d,d];
  }
  function corner(i){
    const p=i===0?direction(0,1):direction(i-1,i);
    const q=i+1<route.length?direction(i,i+1):p;
    const w=width*.5/(1+p[0]*q[0]+p[1]*q[1]);
    return [(p[0]+q[0])*w,(p[1]+q[1])*w];
  }
  for(let i=1;i<route.length;i++){
    const [u,v]=route[i-1],[x,z]=route[i];
    const [a,b]=corner(i-1),[c,d]=corner(i);
    const steps=Math.ceil(direction(i-1,i)[2]/1.04);
    for(let j=i===1?0:1;j<=steps;j++){
      const t=j/steps;
      const row=bands.map(lane=>{
        const px=u+t*(x-u)+lane*(a+t*(c-a));
        const pz=v+t*(z-v)+lane*(b+t*(d-b));
        return [px,ground(px,pz)+.048,pz];
      });
      if(prev){
        for(let n=0;n<7;n++){
          const shade=colour[n]||(count%9===0?0x949189:slab[(count+3*n)%5]);
          k.face(prev[n],prev[n+1],row[n+1],row[n],shade);
        }
        for(const j of [0,7]){
          const [l,m,n]=row[j],[r,h,p]=prev[j];
          k.face([l,m-.095,n],[r,h-.095,p],prev[j],row[j],edge);
        }
        if(++count%16===0)yield;
      }
      prev=row;
    }
  }
}

export function* walkway(k,ground){
  k.place(0,0,0,0);
  yield* flags(k,ground,[[-9.84,-23.18],[44,-23.18],[53.9,-29.624],
    [63.781,-41.153],[67.53,-37.832]],3.362);
  yield* flags(k,ground,[[11.33,-21.501],[11.33,-4.413],[6.246,-4.413]],2.755);
  yield* flags(k,ground,[[8.051,-13.86],[9.949,-13.758]],2.619);
  yield* flags(k,ground,[[41.366,-21.501],[41.366,-11.86],[51.417,-10.994]],2.904);
}
