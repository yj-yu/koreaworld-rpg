import {rod} from './north-moorings.js';
import {lamp} from './north-sabong-prints.js';

const blue=0x266988,grey=0x5d6567,white=0xe6e0d0,cast=0x929a97;
function hood(k){
  const curve=t=>[0,7.864+2.83*t-1.317*t*t,-1.381*t-1.044*t*t];
  for(let j=0;j<9;j++){
    rod(k,curve(j/9),curve((j+1)/9),.069-j*.0037,grey);
  }
  rod(k,[0,7.683,0],curve(.794),.032,grey);
  const p=(n,b,h)=>{
    const a=n*Math.PI/6;
    return [.218*b*Math.cos(a),h,-2.592+.484*b*Math.sin(a)];
  };
  for(let i=0;i<12;i++){
    const a=p(i,1,9.36),b=p(i+1,1,9.36);
    k.face(a,b,p(i+1,.484,9.52),p(i,.484,9.52),grey);
    k.face(p(i,.484,9.52),p(i+1,.484,9.52),p(i,0,9.532),null,cast);
    k.face(a,b,p(i+1,.681,9.259),p(i,.681,9.259),white);
    k.face(p(i,.681,9.259),p(i+1,.681,9.259),p(i,0,9.216),null,0xfff6df,lamp);
  }
}
function shaft(k){
  k.barrel(0,0,[[-.075,.271,cast],[.134,.269,blue],
    [.191,.213,blue],[1.228,.168,white],[1.389,.173,white],
    [1.443,.184,cast],[1.571,.141,grey],[7.693,.098,cast],
    [7.747,.119,cast],[7.832,.117,grey],[8.389,.087]],10);
  for(const h of [1.611,1.915,7.984]){
    k.barrel(0,0,[[h,.146,white],[h+.053,.149]],8);
  }
  k.box(0,.678,.192,.224,.417,.089,blue);
  k.box(0,.678,.242,.183,.368,.025,0x2f5570);
  k.box(.06,.641,.263,.019,.079,.027,cast);
  for(let j=0;j<3;j++)k.box(0,.764+.028*j,.258,.126,.012,.023,grey);
}
// One blue plinth and curved arm, as on the street with the
// ochre apartments in the Chongjin series. Spacing is inferred.
export function* lamps(k,block,west,east){
  for(const [v,read,a,xs] of [[3.927,west,0,[-29.67,15.21]],
    [-23.816,east,180,[-26.44,10.61]]]){
    for(const x of xs){
      const h=read(x,v);
      k.place(x,h,v,a);
      shaft(k);
      hood(k);
      block(x,h,v,.467,.485,8.47);
      yield;
    }
  }
  k.place(0,0,0,0);
}
