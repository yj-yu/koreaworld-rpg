// Brighten Yeouido's zigzag cladding is continuous between the windows.
// Partition the elevation into frames before fitting individual panes.
// A frame can be several stories tall without erasing the recessed slabs.
const {floor,min,max,round}=Math;
const shade=(rgb,k)=>rgb.map(v=>min(255,max(0,round(v*k))));
const noise=(x,y,seed)=>{
  let k=Math.imul(9007+x,786433)+Math.imul(2701+y,104729)+Math.imul(seed,16777619);
  k=Math.imul(k^(k>>>16),2246822519);
  return ((k^(k>>>13))>>>0)/4294967296;
};
const black=[0,0,0],white=[233,234,229],shadow=[109,120,128];

export const bays=24;
export function brightenPanels(wing,rows) {
  const cols=bays,blocks=Array.from({length:rows},()=>[]),apt=wing!==103;
  const grain=(x,y)=>noise(x,y,wing);
  // The officetel has predominantly horizontal pairs. The residential
  // wings break up the longer stacks with open, projecting terraces.
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(blocks[y][x])continue;
    const tall=grain(x,y)<(apt?.61:.37);
    const run=grain(x+53,y);
    const length=run<.2?1:run<.62?2:run<.91?3:4;
    let w=1,h=1;
    if(tall)while(h<length&&h+y<rows&&!blocks[y+h][x])h++;
    else while(w<length&&w+x<cols&&!blocks[y][x+w])w++;
    const b={x,y,w,h};
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)blocks[j][i]=b;
  }
  const paint=cell=>{
    const pw=13,ph=8;
    cell('windows',0,0,pw*cols+4,ph*rows+4,(u,v,i,j)=>{
      const a=floor(i/pw),b=floor(j/ph),x=i%pw,y=j%ph;
      const group=blocks[b][a];
      const side=x<2&&a===group.x||x>=pw-2&&a===group.x+group.w-1;
      const band=y===0&&b===group.y||y===ph-1&&b===group.y+group.h-1;
      if(side||band){
        const seam=x===pw-1&&a===group.x+group.w-1&&y!==0;
        return [shade(white,(seam?.80:.985)+.055*grain(a+35,b)),black];
      }
      const room=grain(a,b+91),unit=grain(floor((a+b%2)/2)+37,b);
      const frame=y===0||y===ph-1||x===0||x===pw-1||x===6;
      if(frame)return [y===0?shadow:[30,42,53],black];
      const reflected=v>.42+.14*Math.sin(u*17);
      const tint=(reflected?.79:1.04)+.2*room-.22*v;
      let day=shade(apt?[59,78,93]:[53,72,86],tint);
      const lived=unit>.55&&room>.14;
      let night=lived?shade(unit>.64?[245,197,133]:[188,206,223],.5+.44*room):[4,9,16];
      if(y===1||y===ph-2||x===3&&room<.55){
        day=shade(day,.62);
        night=shade(night,.37);
      }else if(room>.71&&(x<=3||x>9||y<5&&unit>.85)){
        day=shade([126,143,149],tint);
        night=shade(night,.68);
      }else if(x===7)day=shade(day,1.32);
      return [day,night];
    });
    // The projecting terraces get a sliding door, frame, linen curtains
    // and a rail. Three glazing cells reuse the same day and night mask.
    if(apt)for(let k=0;k<3;k++){
      cell('sliding'+k,320,120*k,102,118,(u,v,i,j)=>{
        const rail=i===0||i===97||i===48||i===49||j<4||j>=110;
        const a=k===2?.33:.18,b=k===1?.64:.88;
        if(rail)return [i===48?[107,118,125]:[38,52,65],black];
        if(u<a||u>b){
          const f=.72+.18*Math.sin(u*98);
          return [shade([152,159,165],f),k===1?shade([195,153,105],f):black];
        }
        if(j>96)return [[41,57,65],k===1?[63,42,15]:black];
        const day=shade([67,94,117],1.1-.57*v+.08*Math.sin(13*u));
        return [day,k===1?shade([222,168,98],v<.2?1:.75):[5,10,16]];
      });
    }
    // The shallow landscape pool mirrors the white panels and the trees.
    // A static, rippled surface stays in the same material as the windows.
    if(!apt)cell('water',320,0,102,169,(u,v,x,y)=>{
      const onBank=Math.hypot(u-.53,v-.49)>.36;
      const r=.031*grain(x,y)+.025*Math.sin(127*v+u*5)+.021*Math.sin(54*v-u*9);
      const grid=((u+r)*10)%1<.23||((v+r)*11)%1<.21;
      const leaves=Math.sin(16*u+v+r)+Math.sin(14*v-7*r)>.99;
      const paint=leaves?[37,66,51]:grid?[133,158,159]:[58,91,101];
      return [shade(paint,(onBank?.56:.92)+r*1.6),grid?[11,16,22]:[4,8,9]];
    });
    cell('solar',0,385,420,24,(u,v,x,y)=>{
      const rim=x%26<2||y===0;
      return [rim?[131,145,153]:shade([35,49,64],.85+.3*u+(x%5===0?.19:0)),black];
    });
  };
  return {paint,blocks};
}
