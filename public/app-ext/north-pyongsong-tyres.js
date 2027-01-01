import {frame} from './north-kimchaek-kit.js';

const {PI,sin,cos}=Math;
const black=0x1e1e20,side=0x302f30,steel=0x7f8079,dark=0x393b3b,hub=0xd3cdbb;
export function lathe(k,profile,m=20,x=0,y=0){
  for(let j=0;j<m;j++){
    const point=([z,r],i=0)=>{
      const t=(j+i)*2*PI/m;
      return [x+r*cos(t),y+r*sin(t),z];
    };
    for(let i=0;i<profile.length-1;i++){
      const l=profile[i],r=profile[i+1];
      k.face(point(l),point(l,1),point(r,1),r[1]?point(r):null,l[2],null,.91);
    }
  }
}
function* tyre(k,rear){
  const depth=rear?-.429:-.302;
  lathe(k,[
    [depth,.46,black],[depth+.029,.513,side],[depth+.214,.513,black],
    [depth+.199,.478,black],[-.076,.478,black],[-.062,.518,side],
    [.076,.518,black],[.128,.483,side],[.149,.388,black],
    [.136,.323,steel],[.108,.306,hub],[.111,.285,dark],
    [rear?.015:.126,.226,steel],[rear?.035:.163,.167,hub],
    [.174,.143,steel],[.186,.105,hub],[.186,0]
  ],18);
  yield;
  for(let i=0;i<8;i++){
    const a=i*PI/4,x=cos(a),y=sin(a);
    lathe(k,[[.173,.022,dark],[.195,.018,steel],[.195,0]],5,x*.133,y*.133);
    lathe(k,[[rear?.06:.136,.039,black],[rear?.089:.145,0]],6,x*.216,y*.216);
  }
}
export function* rolling(b,{axle,l}){
  b.box(0,.637,0,1.44,.469,l*2-.22,0x262526);
  for(const z of [-axle,axle]){
    b.box(0,.526,z,2.16,.234,.237,dark);
    for(const s of [-1,1]){
      const q=frame(b,[s*1.061,.503,z],-90*s);
      yield* tyre(q,z<0);
      b.box(s*1.012,.419,z-.695,.398,.607,.051,black);
      yield;
    }
  }
}
