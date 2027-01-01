import {inside} from './north-suyang-jambs.js';
// Align each flat with the white mortar band. The bottom row on
// the street has a segmental fanlight and a deep stone sill.
const glass=[0x687578,0x516066,0x657174,0x526267,0x3e5056,0x627079,0x73818a];
const dark=0x484742,white=0xe8e4d9,iron=0x625c54;
function sash(m,x,b,dir,j,f,near){
  const shop=!f&&dir===1,entry=shop&&[2,7,12].includes(j);
  const h=entry?.36:f?1.025+f*3.08:.845,rise=f?1.84:3.055-h;
  const n=(j*17+f*37+dir+1),color=glass[n%7];
  const frame=f?[0xb7b3a8,0xa3a49e,0xcac9bf][n%3]:white;
  const a=entry?.63:shop?.736:.641;
  const point=(u,y,z)=>[x+dir*u,h+y,dir*(b+z)];
  const line=(u,y,w,d,z,t,detail=false)=>m.face([
    point(u,y,z),point(u+w,y,z),point(u+w,y+d,z),point(u,y+d,z)],t,detail);
  line(-a-.1,-.065,2*a+.2,rise+.152,.048,shop?white:dark);
  line(-a-.071,-.042,2*a+.142,rise+.103,.069,frame);
  m.pane(x,h,dir*(b+.095),2*a,rise,color,dir);
  line(-.036,0,.072,rise,.123,frame);
  line(-a,rise-.563,a*2,.072,.132,frame);
  if(shop){
    const arch=(q,r)=>point(a*q,rise+(1-q*q)*.16+r,.104);
    for(let i=-4;i<4;i++){
      const u=i/4,v=u+.25;
      m.face([point(a*u,rise-.01,.104),point(a*v,rise-.01,.104),arch(v,0),arch(u,0)],color);
      m.face([arch(u,0),arch(v,0),arch(v,.09),arch(u,.09)],white);
    }
    line(-.027,rise-.08,.054,.238,.142,white);
    for(const k of [-1,1])line(k*a*.5-.02,rise-.50,.04,.618,.143,white);
    if(entry){
      line(-a,0,2*a,.7,.122,0xacaea6);
      line(-a+.044,.05,a-.078,.576,.154,0xc7c9c0);
      line(.044,.05,a-.078,.576,.154,0xd2d3c9);
      if(near){
        for(const k of [-1,1])m.block(x+k*.12,h+.905,b+.18,.036,.306,.065,iron,true);
        m.block(x,3.12,b+.114,1.51,.362,.105,dark,true);
        line(-.71,2.82,1.42,.26,.18,0xf2ece4,true);
        for(const k of [-.48,0,.48])line(k-.181,2.94,.36,.063,.2,0xa34434,true);
      }
    }else line(-a,.354,a*2,.05,.142,white);
  }
  if(!near)return;
  inside(m,point,line,a,rise,n,shop,entry);
  if(!entry)m.block(x,h-.082,dir*(b+.109),2*a+.204,.063,.23,f?0x928a7e:0xccc8bd,true);
}

export function fronts(m,a,b,near){
  for(const dir of [1,-1]){
    for(let j=0;j<14;j++){
      const x=(j-6.5)*3;
      for(let f=0;f<3;f++)sash(m,x,b,dir,j,f,near);
      if(!near||j%5!==0)continue;
      const y=4.117;
      m.block(x,y-.12,dir*(b+.194),1.65,.101,.415,iron,true);
      for(let k=-5;k<=5;k++)m.block(x+k*.157,y-.02,dir*(b+.384),.022,.324,.03,iron,true);
      m.block(x,y+.301,dir*(b+.382),1.617,.035,.058,iron,true);
    }
  }
}
