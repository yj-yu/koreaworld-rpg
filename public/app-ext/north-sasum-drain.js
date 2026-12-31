// A shallow swale below the stonework. Model the pebbles, drying
// silt and broken banks on the existing ground so the field stays
// walkable even where the footbridge ends.
export function* drain(k,ground){
  const stone=[0x716753,0x9b8868,0x846e56,0xb59872,0x675d51,0x706652];
  const mud=[0x736448,0x8a785b,0x746449];
  let state=179921;
  const rnd=()=>(state=state*16807%2147483647)/2147483647;
  function pebble(x,h,z,r,i){
    const colour=stone[i%stone.length];
    const a=[x-r,h-.052,z],b=[x-.311*r,h-.068,z+.774*r];
    const c=[x+r,h-.034,z+.142*r],d=[x+.216*r,h-.043,z-.732*r];
    const top=[x+.231*r,h+.472*r,z-.137*r];
    k.face(a,b,top,null,colour);
    k.face(b,c,top,null,colour);
    k.face(c,d,top,null,colour);
    k.face(d,a,top,null,colour);
  }
  const p=[-1.344,-.98,-.719,-.18,.523,.74,.966,1.38];
  let back;
  for(let j=0;j<=72;j++){
    const x=-8.48+j*.424,y=20.147+.231*Math.sin(x*.746);
    const row=p.map((v,i)=>{
      const z=y+v+(rnd()-.5)*.133;
      const h=ground(x,z)+(i===0||i===7?-.043:i===1||i===6?.092+.064*rnd():.022);
      return [x,h,z];
    });
    if(back)for(let i=1;i<p.length;i++){
      k.face(back[i],row[i],row[i-1],back[i-1],
        i===1||i===7?0x80834a:mud[Math.floor(rnd()*3)]);
    }
    for(let i=0;i<5;i++){
      const z=y+(i%2?-.861:.882)+.54*(rnd()-.5);
      const a=x+.33*(rnd()-.5);
      pebble(a,ground(a,z)+.093,z,.092+.237*rnd(),j+i);
    }
    back=row;
    if(j%11===10)yield;
  }
}
