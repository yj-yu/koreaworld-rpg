// An office bay is one texture cell in daylight and on the night circuit.
// Geometry supplies the deep stone reveals and the open bronze vents.
const {floor,round,min,max,exp}=Math;
const tint=(a,k)=>a.map(v=>min(255,max(0,round(v*k))));
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const sheen=(x,c,w)=>exp(-(((x-c)/w)**2));
function seed(x,y) {
  let k=Math.imul(x+101,39916801)+Math.imul(y+13,16217513);
  k=Math.imul(k^(k>>>11),124976711);
  return ((k^(k>>>13))>>>0)/4294967296;
}

// One lighting circuit spans a few windows. Ceiling lamps and blinds
// stop at the mullions rather than cutting across the whole facade.
function interior(col,row,u,v) {
  const r=seed(col,row),c=seed(floor((col+(row%4))/3),row+41);
  if(c<.55 || r<.09)return [6,11,16];
  const shade=r>.61 && v<(r-.51)*1.5;
  let k=shade?.54+.13*Math.cos(v*58):.84+.14*r;
  if(!shade && (u<.16 || u>.75) && v>.64 && r>.42)k*=.35;
  if(!shade && u>.18 && u<.81 && v>.24 && v<.32)k*=1.5;
  return tint(c>.82?[237,188,116]:[176,203,213],k);
}

// The south slab has eighteen stone bays. The light-blue glass reflects
// the street separately from the much deeper white frame.
export function siWindows(cell) {
  cell('office',0,0,18*23+4,21*19+4,(u,v,i,j)=>{
    const col=floor(i/23),row=floor(j/19),x=i%23,y=j%19;
    const r=seed(col,row);
    const a=u+(r-.5)*.009;
    const low=v>(a<.21?.7:a<.36?.55:a<.52?.58:a<.8?.75:.51);
    const glint=sheen(a,.47,.23);
    let day=mix([31,76,115],[128,190,222],.75-.49*v+.19*glint);
    if(low)day=mix(day,[26,49,66],.63);
    if(y<5+(r-.35)*12 && r>.65)day=mix(day,[164,195,203],.32);
    day=tint(day,.92+.12*r+.14*sheen(a,.4,.022));
    let night=interior(col,row,x/23,y/19);
    if(y<4 || y>14 || x<3 || x>19){
      day=tint([46,74,92],x===2||y===4?1.43:.78);
      night=[4,7,10];
    } else {
      if(y===5 || x===3)day=tint(day,.64);
      if(y===12 && r>.44){day=tint(day,.51);night=tint(night,.32);}
      if(y===14){day=[132,151,167];night=tint(night,.28);}
    }
    return [day,night];
  });
}

export const openVent=(col,row)=>row>0 && row<17 && seed(col+19,row)<.063;

export function ajuWindows(cell) {
  cell('office',0,0,30*14+4,18*22+4,(u,v,i,j)=>{
    const col=floor(i/14),row=floor(j/22),x=i%14,y=j%22;
    const r=seed(col,row),a=u+(r-.5)*.006;
    const low=v>(a<.18?.62:a<.28?.47:a<.43?.49:a<.74?.82:.7);
    const band=y>=14&&y<=19;
    let day=mix([80,76,63],[157,151,134],.36+.29*sheen(a,.73,.24)+.22*(1-v));
    if(low)day=mix(day,[43,44,40],.56);
    if(v>.46 && v<.57)day=mix(day,[123,99,64],.26);
    if(r>.966)day=mix(day,[57,70,78],.45);
    day=tint(day,(band?.945:1)*(.943+.106*r+.24*sheen(a,.31,.011)));
    let night=interior(col,row,x/14,y/16);
    if(band || y>19)night=tint(night,.078);
    if(y===0 || y===14 || x===0){
      day=tint(day,y===14?.83:.59);
      night=tint(night,.15);
    }
    if(y===6 && openVent(col,row))day=[44,43,39];
    return [day,night];
  });
}
