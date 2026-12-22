// Twenty apartment rows. The office rows reuse the lower fifteen with
// darker spandrels and a different grouping of night lights.
const {floor,exp,round}=Math;
function seed(u,v){
  const x=Math.imul(u+124,1376312589)^Math.imul(v+384,1588635695);
  const h=Math.imul(x^(x>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
const mix=(a,b,t)=>a.map((x,i)=>round(x+(b[i]-x)*t));
const shade=(a,t)=>a.map(x=>Math.min(255,round(x*t)));
const black=[4,8,11],dark=[14,29,36],silver=[193,196,190];

export function yongsanGlass(phase){
  return cell=>{
    // Use the narrow band between the glass and metal for soffit panels.
    // A transverse joint every 1.8 m lines up with the lights on both sides.
    cell('ceiling',412,0,12,364,(u,v,i,j)=>{
      if(i===0||j%10===0)return [[153,154,149],[15,16,16]];
      if(j%10===1)return [[209,209,203],[29,29,28]];
      return [[193,193,188],[23,23,22]];
    });
    // The gallery reuses the same stone strips on either side of the
    // joint. The central tiles catch light from the two linear fittings.
    cell('paving',412,364,12,48,(u,v,i,j)=>{
      const row=Math.min(j,43-j);
      const edge=row<=3,band=row===4;
      const colour=edge?[107,124,127]:band?[77,102,99]:[204,201,193];
      const reflection=.23*exp(-((row-9)**2)/7)+.12*exp(-((row-15)**2)/4);
      const joint=i===0||row%8===4,grain=.075*seed(i,j);
      return [shade(colour,(joint?.83:.965)+.54*grain+reflection*.27),
        shade([163,155,138],(joint?.19:.24)+grain+reflection)];
    });
    cell('bow',0,0,412,324,(u,v,i,j)=>{
      const x=i%12,y=j%16,col=floor(i/12),row=floor(j/16);
      const group=seed(floor(col/3)+phase,row),pane=seed(col+91,row+phase);
      const edge=u+.016*(pane-.5);
      const light=.43+.18*(.8-v)+.17*exp(-((edge-.53)**2)/.024)+.11*pane;
      const sky=mix([15,31,42],[151,199,219],light);
      let day=v>.59+.22*seed(floor(edge*8),52)?shade(sky,.66):sky;
      let night=group>.52 && pane>.06?
        shade(group>.68?[243,193,138]:[167,209,217],.71+.25*pane):black;
      if(y<1 || y>=14)return [mix(sky,silver,.95),black];
      if(x===0 || y===11 || y===2)return [shade(day,.56),shade(night,.1)];
      if(y>11)return [shade(day,.76),black];
      if(x===11)return [mix(day,silver,.35),shade(night,.36)];
      if(x===1 && col%4===1)return [dark,black];
      if(y<2+8*pane**4){
        day=mix(day,[211,212,200],.25);
        night=shade(night,.38);
      }
      if(x>2 && x<10 && y===3)night=shade(night,1.39);
      return [day,night];
    });
    // Punched stone panels over the shops. Set the returns in shade and
    // reflect sky in the upper part of each recessed window.
    cell('hall',0,394,412,18,(u,v,i,j)=>{
      const x=i%17,room=seed(floor(i/17)+phase,43);
      const day=mix([60,93,102],[146,189,191],.9-.53*v+.17*room);
      if(x<2 || j===4 || j===11)return [shade(day,.63),black];
      if(x===16 || j===0)return [silver,black];
      return [day,room>.51?[196,177,140]:[63,96,110]];
    });
    cell('arcade',0,324,412,70,(u,v,i,j)=>{
      const x=i%12,y=j%11,col=floor(i/12),n=seed(col+phase,floor(j/11));
      if(x===0 || y===0)return [[146,140,125],black];
      if(x<3 || y<3 || x>10 || y>9)return [[207,200,183],black];
      if(y===3 || x===3)return [[71,70,66],black];
      return [mix(dark,[86,117,117],.7-y/23),n>.57?[165,133,92]:black];
    });
  };
}
