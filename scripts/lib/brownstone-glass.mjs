// Three recessed window groups between the ivory piers. Each group
// holds four panes. Keep the room and blind positions when lights turn on.
const { floor, round, min, max, exp }=Math;
const tone=(v,t)=>v.map(n=>max(0,min(255,round(n*t))));
const blend=(a,b,t)=>a.map((n,i)=>round(n+(b[i]-n)*t));
function salt(x,y){
  const v=Math.imul(x+1113,34881)^Math.imul(y+163,976543);
  const k=Math.imul(v^(v>>>12),1103515245);
  return ((k^(k>>>17))>>>0)/4294967296;
}
const dark=[2,4,5],quiet=[6,11,15],metal=[120,130,126];

export function brownstoneGlass(cell){
  // Two runs of 12 panes, one for each orientation. Each half has
  // independent apartment lights and a continuous reflection of the park.
  cell('office',0,0,388,388,(u,v,i,j)=>{
    const x=i%16,y=j%12,col=floor(i/16),row=floor(j/12);
    const group=floor(col/4),room=salt(group,row),pane=salt(col,row+73);
    const t=u+.009*(pane-.5);
    const strip=exp(-((t-.56)**2)/.019)+.39*exp(-((t-.29)**2)/.001);
    const trees=v>(.67+.17*salt(floor(t*9),26));
    const reflection=.39-.29*v+.14*pane+.28*strip-(trees?.19:0);
    let day=blend([13,35,42],[129,181,188],reflection);
    let night=room>.49&&pane>.075?tone(room>.65?[254,197,133]:[162,206,223],.67+.27*pane):quiet;
    if(x===0||y===11)return [tone(day,.51),dark];
    if(x===15||y===0)return [blend(day,metal,.82),dark];
    if(y===8||x===8&&col%4<2)return [tone(day,.62),tone(night,.37)];
    if(y<1+floor(10*pane**4)){
      day=blend(day,[212,205,184],.34);
      night=tone(night,.34);
    }
    if(x===1)day=blend(day,metal,.32);
    if(y===2&&x>2&&x<13)night=tone(night,1.53);
    if(y>8)night=tone(night,.35);
    return [day,night];
  });
  // Narrow luminous crown and the curved skylight above the arcade.
  cell('crown',0,388,92,24,(u,v,i)=>[
    tone([112,166,156],i%8===0?.6:.94),
    tone([74,237,186],(.39+.6*exp(-((v-.39)**2)/.14))*(i%8===0?.56:1)),
  ]);
  cell('skylight',92,388,296,24,(u,v,i,j)=>{
    if(i%24===0||j===1||j===18)return [metal,quiet];
    const t=exp(-((v-.26)**2)/.05);
    return [blend([95,132,134],[214,232,212],.29+.6*t),tone([185,198,160],.16+.22*t)];
  });
}
