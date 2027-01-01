import {arm,rings} from './north-arm-poses.js';
import {frame} from './north-kimchaek-kit.js';
import {rod} from './north-moorings.js';
import {hamper} from './north-chonsam-hamper.js';
import {sun,sleeve as coat,denim as hem,bonnet} from './north-chonsam-bonnet.js';

export function worker(land,crop,rose){
  const X=rose?-15.05:-11.69,Z=rose?7.257:6.61;
  // The fruit is the end of an actual twig above the third yard.
  const [x,h,z]=crop.reduce((best,p)=>{
    const d=q=>(q[0]-X)**2+(q[2]-Z)**2;
    return d(p)<d(best)?p:best;
  });
  const angle=rose?14:68,c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
  const a=.184,b=.396,u=x-a*c+b*s,v=z-a*s-b*c;
  const y=land.ground(u,v);
  return {angle,c,s,u,v,y,target:[a,h-y-.139,b],tip:x,rose,
    sleeve:rose?0xc54972:coat,denim:rose?0x70364d:hem};
}

export function* picker(k,land,at){
  const {sleeve,denim,rose}=at;
  const p=frame(k,[at.u,at.y,at.v],at.angle);
  const [u,,v]=p.point([0,0,.099]);
  land.stop(u,v,.513,.683,1.898,at.angle);
  for(const s of [-1,1]){
    const x=.102*s,z=.117*s;
    const [u,,v]=p.point([x,0,z]),h=land.ground(u,v)-at.y;
    rings(p,[[x,h-.014,z+.053,.065,.135],[x,h+.022,z+.053,.065,.136,0x26242a],
      [x,h+.058,z+.068,.071,.115,0x332e2f],[x,h+.117,z,.066,.082,0x2d292c],
      [x,.218,z,.078,.091,0x272426]],8);
    rings(p,[[x,.152,z,.071,.069],[x,.192,z,.087,.093,0x404149],
      [x,.417,z*.71,.084,.097,0x343440],[x,.496,z*.57,.091,.103,0x38363f],
      [x*.82,.83,0,.098,.113,0x403b41]],9);
  }
  rings(p,[[0,.652,0,.208,.157],[0,.688,0,.212,.161,denim],
    [0,.897,0,.185,.151,denim],[0,1.073,.018,.144,.136,sleeve],
    [0,1.283,.021,.185,.132,sleeve],[0,1.342,.027,.185,.103,sleeve],
    [0,1.404,.031,.085,.084,denim],[0,1.527,.047,.06,.06,sun]],12);
  for(const s of [-1,1]){
    p.face([0,1.167,.184],[s*.148,1.339,.125],[s*.06,1.429,.093],
      [s*.03,1.335,.15],denim);
    p.box(s*.102,.847,.136,.117,.154,.026,rose?0xb2446a:0x373848);
  }
  for(let j=0;j<4;j++)p.box(0,.937+.084*j,.166,.019,.019,.016,0x8d969c);
  arm(p,[-.18,1.302,.014],[-.107,1.14,.303],-1,sleeve,sun);
  yield* hamper(p);
  yield;
}

export function* moving(k,{sleeve,denim,rose}){
  const at=[];
  const start=()=>at.push(k.count);
  start();
  rings(k,[[0,-.329,0,.073,.074],[0,-.287,0,.079,.081,denim],
    [0,-.076,0,.089,.086,sleeve],[0,.018,0,.084,.084,sleeve],
    [0,.053,0,.061,.064,sleeve],[0,.073,0,.023,.027,sleeve]]);
  start();
  rings(k,[[0,-.323,0,.037,.031],[0,-.187,0,.057,.054,sun],
    [0,-.184,0,.069,.067,denim],[0,-.131,0,.071,.07,rose?0xfa94af:0x626676],
    [0,-.094,0,.063,.063,sleeve],[0,.014,0,.077,.081,sleeve],
    [0,.063,0,.047,.041,sleeve],[0,.077,0,.018,.017,sleeve]]);
  start();
  rings(k,[[0,-.036,0,.034,.034],[0,.003,0,.052,.041,sun],
    [0,.022,.039,.053,.04,sun],[0,.038,.053,.041,.026,sun]],7);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.019;
    rod(k,[x,.016,.043],[x,.036,.089],.009,sun);
    rod(k,[x,.036,.089],[x,.063,.101],.009,sun);
  }
  rod(k,[-.034,.007,.018],[-.062,.074,.048],.014,sun);
  start();yield;
  bonnet(k,rose);
  start();yield;
  return at;
}
