// The short lead loops over the ear cap, coils on the table then
// returns to the case. Tangents keep the windings clear of the wood.
export function cord(k,cream){
  const {sin,cos,hypot}=Math;
  const color=cream?0xeaddc6:0x231d20;
  const path=[[-.132,.135,-.072],[-.148,.136,-.066],[-.159,.123,-.057],[-.16,.108,-.044]];
  const count=108;
  for(let i=0;i<=count;i++){
    const t=i/count,phase=2*Math.PI*t*15,x=-.161-.008*sin(t*Math.PI);
    const r=.007;
    const y=.011+.09*(1-t)**4;
    path.push([x+cos(phase)*r,y+sin(phase)*r,-.041+t*.134]);
  }
  path.push([-.151,.011,.1],[-.134,.009,.103],[-.116,.01,.091],[-.105,.013,.064],[-.096,.015,-.036],[-.089,.019,-.051]);
  const sides=5;
  // Use the parallel transport of a normal for the tight bend at the end.
  let a=[0,1,0],previous;
  for(let i=0;i<path.length;i++){
    const p=path[i],first=path[Math.max(0,i-1)],last=path[Math.min(path.length-1,i+1)];
    const v=last.map((x,j)=>x-first[j]),d=hypot(...v);
    const t=v.map(x=>x/d);
    const dot=a[0]*t[0]+a[1]*t[1]+a[2]*t[2];
    const q=a.map((x,j)=>x-t[j]*dot),length=hypot(...q);
    a=q.map(x=>x/length);
    const b=[t[1]*a[2]-t[2]*a[1],t[2]*a[0]-t[0]*a[2],t[0]*a[1]-t[1]*a[0]];
    const ring=Array.from({length:sides},(_,n)=>{
      const theta=n*Math.PI*2/sides;
      return p.map((x,j)=>x+.00235*(a[j]*cos(theta)+b[j]*sin(theta)));
    });
    if(previous)for(let j=0;j<sides;j++){
      const l=(j+1)%sides;
      k.face(previous[j],previous[l],ring[l],ring[j],color,null,.87);
    }
    previous=ring;
  }
}
