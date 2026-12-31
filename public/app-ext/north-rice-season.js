// Water between newly transplanted rows gives way to shady furrows
// and warm ground as the field drains. Never tint this frame's tint.
export function wardrobe(g,marks,cuts,first){
  const [bank,flood,,spring,summer,stacks]=cuts;
  const colour=g.attributes.color,base=first*3;
  const at=i=>(marks[i]-marks[1])*3;
  const copy=colour.array.slice(base,base+at(4));
  let last;
  function tone(lo,hi,red,green,blue){
    for(let i=at(lo);i<at(hi);i+=3){
      colour.array[base+i]=Math.min(255,copy[i]*red);
      colour.array[base+i+1]=Math.min(255,copy[i+1]*green);
      colour.array[base+i+2]=Math.min(255,copy[i+2]*blue);
    }
  }
  return (season,active)=>{
    const start=season==='bare'?0:bank;
    const end=season==='bare'?flood:season==='spring'?spring:season==='summer'?summer:active?g.index.count:stacks;
    g.setDrawRange(start,end-start);
    if(season===last)return;
    if(season==='autumn'){
      tone(1,2,.748,.409,.174);
      tone(2,3,2.133,.514,.646);
      tone(3,4,3.427,.813,.617);
    }else{
      if(last==='autumn')colour.array.set(copy,base);
      if(season==='summer')tone(1,2,.43,.523,.336);
      else if(last==='summer')colour.array.set(copy.subarray(0,at(2)),base);
    }
    if(last==='autumn'||last==='summer'||season==='autumn'||season==='summer')colour.needsUpdate=true;
    last=season;
  };
}
