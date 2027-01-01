const stone=0xb1aa97,sky=0x4a5a61,bone=0xeceadf,brown=0x725c4e;
const sides=[-1,1];
const paint=[0xe3e3d4,0xe4e2d8,0xdcd8c7,0xa3cac7,0xbad4cb,0xe4d7b9,0xc0d6d0];
const metals=[0x625c4f,0x665e52,0x6b706c,0x5c9c92,0x69958c,0x8a6056,0x568476];
function roof(m,i,w,z,h,r){
  const cover=metals[i],trim=i<3?0x5e584e:0xc5d6ce;
  const x=w*.5+.467,b=z+.564;
  for(const d of sides){
    const v=b*d,a=x*d;
    m.face([[a,h,v],[a,h,-v],[a,h+r,0]],i===2?stone:paint[i]);
    m.face([[-a,h,v],[a,h,v],[a,h+r,0],[-a,h+r,0]],cover);
    m.block(0,h-.119,v,w+1.056,.139,.139,trim);
    const n=Math.ceil(w/(i<3?.686:.549)),step=(w+.932)/n;
    for(let j=0;j<n;j++){
      const x0=-x+step*j,x1=x0+d*.109;
      m.face([[x0,h+.067,v],[x1,h+.067,v],[x1,h+r+.067,0],[x0,h+r+.067,0]],
        i<3?0x777165:0x84ada3,true);
    }
  }
  m.block(0,h-.211,0,w+1.014,.214,2*z+1.11,stone);
  m.block(0,h+r-.066,0,w+1.14,.201,.214,trim);
}
function vent(m,u,z,h,d){
  const x=u+1.48*d;
  m.pane(x,h-.942,z+.039,1.178,.441,0x2c363a);
  m.rail(x,h-.549,z+.085,1.274,.091,.183,bone);
  for(const s of sides)m.rail(x+.214*s,h-.937,z+.086,.051,.421,.094,stone);
}
function sash(m,u,z,h,d,col){
  const x=u+1.854*d,y=h-2.346;
  m.pane(x,y,z+.044,1.694,1.317,sky);
  m.rail(x,y-.133,z+.109,1.871,.138,.286,bone);
  m.rail(x,y+1.344,z+.058,1.789,.138,.147,col);
  for(const j of [-1,0,1])m.rail(x+j*.841,y,z+.081,.064,1.36,.105,col);
  m.rail(x,y+.966,z+.092,1.701,.055,.103,col);
}
function entry(m,u,z,i,j){
  const c=i===2?0x65665f:j%2?0x585f67:0x536c6a;
  const w=i===2?2.318:1.385,h=i===2?2.936:2.224;
  m.block(u,.105,z+.046,w+.264,h+.097,.205,bone);
  m.block(u,.105,z+.143,w,h,.084,c);
  m.rail(u,.045,z+.233,w+.269,.143,.591,stone);
  if(i===2)m.rail(u,.119,z+.19,.056,h-.066,.088,0x393e41);
  else m.pane(u,h-.283,z+.212,1.191,.323,0x3b4243);
}
export function house(m,r,i){
  const [,,,,w,depth,h,rise,n]=r,z=depth*.5;
  const tint=paint[i],trim=i===3||i===4||i===6?0xa66c5e:brown;
  m.block(0,-1.481,0,w,h+1.39,depth,tint);
  m.block(0,-1.462,0,w+.101,1.639,depth+.104,0x918977);
  const bay=w/n;
  for(let j=0;j<n;j++){
    const u=(j-(n-1)*.5)*bay;
    if(i===0&&j===n-1||i===1&&j===0)continue;
    entry(m,u,z,i,j);
    for(const d of sides){
      if(i===2||i===1&&j%2)vent(m,u,z,h,d);
      else sash(m,u,z,h,d,trim);
      m.pane(u+1.549*d,h-2.271,-z-.061,1.577,1.262,sky,-1,0);
    }
  }
  for(const d of sides){
    for(let j=0;j<(i===2?3:2);j++){
      const v=i===2?(j-1)*3.312:(j-.5)*z;
      m.pane(w*.5*d+.069*d,h-2.242,v,1.527,1.259,sky,0,-d);
    }
  }
  roof(m,i,w,z,h,rise);
  m.hit(0,0,w+.082,depth+.065,h+rise);
}
