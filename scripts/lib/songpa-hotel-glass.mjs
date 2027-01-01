// Dark grey glazing, the 16th-floor pool and a warm second-floor
// passage face the lake. The room lights and curtains are invented.
// Two panes share one room. One atlas row is exactly one storey.
const {floor,round,exp,cos,min,max}=Math;
const tone=(a,k)=>a.map(v=>max(0,min(255,round(v*k))));
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const peak=(x,m,w)=>exp(-(((x-m)/w)**2));
function noise(a,b){
  let n=Math.imul(a+173,374761393)+Math.imul(b+51,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

export function hotelGlazing(cell){
  cell('office',0,0,420,378,(u,v,i,j)=>{
    const room=floor(i/26),row=floor(j/11),x=i%26,y=j%11;
    const occupied=noise(room,row)>.54,draw=noise(room+41,row);
    const gap=draw<.25?0:4+floor(draw*8);
    const curtain=Math.abs(x-12.5)>gap;
    const side=noise(room,row+87)>.5?x:25-x;
    const shade=.84+.14*cos(1.7*side)+.02*cos(.73*side);
    const pane=noise(floor(i/13),row+13);
    const a=u+.005*(pane-.5);
    const edge=a<.13?.68:a<.22?.5:a<.28?.37:a<.45?.54:a<.67?.74:.63;
    const glint=peak(a,.70,.21)+.23*peak(a,.705,.016);
    const sky=mix([44,61,72],[127,154,171],.17+.4*(1-v)+.27*glint);
    let day=tone(sky,(v>edge?.74:1)*(.9+.11*pane));
    if(curtain)day=mix(day,tone([164,157,139],shade),.27);
    const lamp=peak(side,8.5,2.25)*peak(y,5,1.65);
    const halo=peak(side,8,7)*peak(y,5,3);
    let night=[5,9,12];
    if(occupied){
      const cast=noise(room,row+7);
      const warm=cast>.24?[247,187,111]:[245,215,177];
      const table=side<12 && y>6 || side>17 && y>5;
      const k=curtain?.36*shade:table?.18:.41+.49*halo+.45*lamp;
      night=tone(warm,k*(.76+.34*cast));
      if(y===1 && !curtain)night=tone(warm,.84);
    }
    if(y>8 || y===0)return [[42,52,59],[4,6,8]];
    if(x===0 || x===13 || x===25)return [tone(day,.5),tone(night,.16)];
    return [day,night];
  });
  // Twelve panels across each public room, in the spare row between
  // the hotel windows and the retail lobby. No extra texture or draw.
  cell('gallery',0,378,220,34,(u,v,i,j)=>{
    const x=i%18,s=i%54;
    const lamp=peak(x,9,4)*peak(j,5,1.6);
    const edge=x===0 || x===17;
    const pier=s<6 || s>47;
    const rail=j===18 || j===19 || (j>=20 && x===10);
    const k=pier?.37:rail?.16:j>19?.43:.59+.48*peak(j,6,6);
    if(edge)return [[49,65,71],[8,12,14]];
    return [tone([90,111,119],.7+.35*k),tone([231,184,124],k+.75*lamp)];
  });
  cell('pool',220,378,196,34,(u,v,i,j)=>{
    const x=i%16;
    if(!x)return [[54,72,79],[9,17,21]];
    if(j<=5)return [tone([136,143,135],.73+.14*v),tone([255,215,153],j===5?.99:.44)];
    const k=.83+.09*cos(i*.29+j*1.4)+.08*cos(i*.5-j*.47);
    if(j>=17)return [tone([63,141,154],k),tone([72,183,204],k)];
    return [tone([84,128,144],.81+.2*u),tone([112,152,153],.31+.51*peak(x,8,6))];
  });
}
