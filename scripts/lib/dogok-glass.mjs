// Double-width atlas. Each apartment keeps its mullions and lowered
// blinds at night. The last four columns fit the narrow service stacks.
const { floor,round,imul,min,max }=Math;
const ink=[0,0,0];
const tone=(rgb,f)=>rgb.map(x=>max(0,min(255,round(x*f))));
const mix=(a,b,f)=>a.map((v,i)=>round(v+(b[i]-v)*f));

export function palaceGlass(wing){
  const code=wing.charCodeAt(0),cream=wing==='E'||wing==='F';
  const random=(a,b)=>{
    let x=imul(a+code*97,1597334677)^imul(b+31,3812015801);
    x=imul(x^(x>>>15),2246822519);
    return ((x^(x>>>13))>>>0)/4294967296;
  };
  const slab=cream?[221,211,188]:[201,170,147];
  return cell=>{
    cell('pilot',0,391,16,13,()=>[[199,51,30],[250,36,16]]);
    cell('palace',0,0,412,384,(u,v,i,j)=>{
      const x=i%17,y=j%20,a=floor(i/17),b=floor(j/20);
      const slot=a>=20,centre=a>=16&&!slot;
      const flat=random(floor(a/3),b);
      const pane=random(a,b+21),close=random(2*a+(x>=9?1:0),b+45);
      const lintel=cream?4:3;
      const stone=tone(slab,(x===0||x===9?.89:1)*(.95+.08*random(a,b+7)));
      if(y<lintel||y>=18)return [y===0||y===18?tone(stone,y===18?.66:.91):stone,ink];
      if(slot&&(x<5||x>11))
        return [x===0||x===4||x===12?tone(stone,.76):stone,ink];
      const joint=slot?x===5||x===11:x===0||x===9;
      if(joint||y===lintel||y===17||(!slot&&y===13))
        return [tone(cream?[96,110,112]:[122,125,126],joint?.94:y===13?1.17:.79),ink];
      const tint=slot?[30,50,62]:centre?[76,146,155]:cream?[49,101,119]:[56,116,137];
      const reflection=(.73+.36*pane+.1*Math.sin(u*11+v*4))*(y>13?.8:1);
      let day=tone(tint,reflection);
      const curtain=close>.92&&x%9<4;
      const blind=y<=lintel+floor(12*close**5);
      if(curtain||blind)day=mix(day,[191,190,172],curtain?.63:.46);
      if(y===lintel+1)day=tone(day,.74);
      // Warm rooms, desks in cooler light and closed service bays.
      if(slot||flat<.54||pane<.17||close<.13)return [day,[5,11,16]];
      const lamp=flat>.7?[248,200,139]:[176,207,227];
      let light=curtain?.28:blind?.47:y>13?.49:1;
      if(x%9<3&&close>.43)light*=.66;
      if(y===lintel+2)light*=1.18;
      return [day,tone(lamp,light*(.59+.4*pane))];
    });
  };
}

// Whole storeys end on the same UV row on adjacent walls, including
// split sections around the open mechanical level. Shift at each wrap.
export function windows(kit,w,a,b,y,Y,rows,seed,style='normal',depth=0){
  if(b-a<.22)return;
  const alt=style!=='normal',slots=style==='service';
  const cols=max(1,round((b-a)/(slots?2.45:2.87)));
  const pitch=(b-a)/cols,step=(Y-y)/rows;
  const limit=alt?4:16;
  for(let k=0;k<cols;k+=limit){
    const n=min(limit,cols-k);
    for(let j=0;j<rows;){
      const start=(j+seed)%19,run=min(rows-j,19-start);
      const first=(slots?20:alt?16:0)+(seed+k+3*floor((j+seed)/19))%(limit+1-n);
      const glass=kit.uv('palace',first/24,(first+n)/24,(start+run)/19,start/19);
      w.surface(a+k*pitch,a+(k+n)*pitch,Y-(j+run)*step,Y-j*step,depth,glass);
      j+=run;
    }
  }
}
