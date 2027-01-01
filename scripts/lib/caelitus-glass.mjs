// A column of paired panes with a transom, sliding sash and spandrel.
// Day and night use the very same mullions, blinds and service vents.
const {floor,imul,round,max,min,exp,sin}=Math;
const steel=[150,175,188],dark=[18,42,58],ink=[0,0,0];
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const scale=(a,t)=>a.map(v=>max(0,min(255,round(v*t))));
const bloom=x=>exp(-x*x);
const hash=(x,y)=>{
  let n=imul(x+71,29341207)+imul(y-41,17095583);
  n=imul(n^(n>>>15),2246822519);
  return ((n^(n>>>16))>>>0)/4294967296;
};

export function riverGlass(wing){
  return cell=>{
    cell('river',0,0,404,404,(u,v,i,j)=>{
      const x=i%20,y=j%20,a=floor(i/20),b=floor(j/20);
      const room=hash(wing*41+floor(a/3),b);
      const pane=hash(a+wing,b+31);
      // Neighbouring rooms share a reflection. A slightly darker band of
      // sky follows each floor slab across the whole row of windows.
      const s=u+(pane-.5)*.017;
      const edge=.51+.056*sin(s*14)+.17*bloom((s-.3)/.08);
      const skyline=.073*bloom((s-.42)/.06)+.2*bloom((s-.81)/.037);
      const shine=.14*bloom((s-.2)/.08)+skyline;
      const tone=min(1,.22+.45*(1-v)+shine+(v<edge?.11:0)+.13*(pane-.5));
      const glass=mix([8,38,66],[102,186,229],tone);
      const pale=scale(steel,.76+.21*tone);
      if(y===0)return [pale,ink];
      if(y===1||y===19||x===0||x===19||x===9)return [dark,ink];
      if(y<5)return [scale(mix(glass,steel,.4),y===2?.72:.91),ink];
      if(y===5||y===15||x===10)return [scale(pale,.84),ink];
      const vent=a>=18;
      if(vent)return [y%2?dark:scale(pale,.64),ink];
      let day=scale(glass,y>=16?.84:(1+.09*bloom((y-7)/2)));
      const blind=6+floor(13*hash(a+wing,b-63));
      if(y<blind && pane<.42)day=mix(day,[208,206,186],y%2?.43:.28);
      const lit=room>.6 && pane>.1 && !(a===0&&x<9);
      if(!lit)return [day,ink];
      const amber=room>.73?[255,203,136]:[186,219,230];
      const dim=y<blind&&pane<.42?.31:y>15?.41:1;
      return [day,scale(amber,dim*(.34+.33*pane+.26*bloom((y-8)/3)))];
    });
    cell('red',404,0,20,16,()=>[[212,71,38],[245,31,10]]);
  };
}
