// Both outlines flank the mapped rides. Revert to the district rules
// if either is surveyed again with different corners or a known height.
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';

const plots=[
  // First point, centre, bearing, spans, threshold and old estimate.
  [-227799.8,-282409.91,-227787.048,-282416.698,132.37,26.936,9.48,7.473,8.5], // w573092156
  [-227867,-282371.59,-227856.183,-282369.045,-134.23,18.486,11.587,7.244,13.5] // w573092158
];
const glass=0x415458,putty=0xe8dfba,slate=0x615c53;
// Fine muntins face the street. Keep the same pane index at both LODs.
function sash(m,x,y,z,w,h,a,b=0){
  m.pane(x,y,z,w,h,glass,a,b);
  const at=(u,v,g)=>[x+a*u-b*g,y+v,z+b*u+a*g];
  const bar=(u,v,d,k,t,c)=>m.face([at(u,v,t),at(u+d,v,t),at(u+d,v+k,t),at(u,v+k,t)],c,true);
  bar(-w*.5,h*.71,w,.071,.056,0xccc5a9);
  if(w>2){
    for(const r of [-1,1])bar(.179*r*w-.04,0,.08,h,.063,0xbebca8);
  }else{
    bar(-.046,0,.092,h,.071,0xbfbfa8);
    for(const r of [-.5,.5])bar(r*w-.048,-.026,.096,h+.056,.05,putty);
    bar(-w*.5-.069,h,w+.138,.087,.054,putty);
  }
}
function hall(m,w,d){
  m.block(0,-.997,0,w,7.564,d,0xe0d5b0);
  m.block(0,-.864,0,w+.121,1.159,d+.134,0x958f7e);
  m.block(0,3.643,0,w+.143,.412,d+.124,0xac774b);
  m.block(0,6.391,0,w+.376,.201,d+.469,0x985343);
  m.block(0,6.581,0,w+.598,.187,d+.604,0x645d57);
  for(const s of [-1,1]){
    for(let l=0;l<2;l++){
      const u=1.063+l*3.119;
      m.block(0,u-.127,s*d/2,w-.676,1.857,.139,slate);
      for(let j=-5;j<=5;j++){
        if(!l&&s>0&&Math.abs(j)<=1)continue;
        sash(m,j*2.282,u,(d*.5+.097)*s,2.126,1.572,s,0);
      }
      for(const z of [-2.335,0,2.335])sash(m,s*(w*.5+.062),u,z,1.716,1.572,0,-s);
      m.block(0,u-.146,s*d/2,w-.69,.087,.376,putty,true);
    }
    m.block(s*2.3,.105,d/2,2.243,2.751,.323,putty);
    m.block(s*.74,.109,d/2,1.413,2.656,.269,0x485c5b);
    const dz=d*.5+.186;
    m.block(s*1.501,.081,dz,.167,2.688,.224,slate);
    m.pane(s*.74,.763,dz,1.17,1.807,0x394644);
    m.block(s*.241,1.032,dz+.067,.089,.451,.134,putty,true);
    m.block(s*.647,.232,dz,1.128,.363,.072,0x607878,true);
    m.block(s*3.207,0,d/2+.896,.204,2.861,.234,0xb9b098);
  }
  m.block(0,2.829,d*.5+.556,7.483,.264,2.216,putty);
  m.block(0,2.631,d*.5+.24,3.169,.143,.211,slate);
  m.block(0,.004,d*.5+.557,6.603,.142,1.446,0x9b9686);
  m.block(0,2.993,d*.5+1.595,7.598,.163,.253,0x915043);
  m.block(0,6.72,-1.839,4.173,.582,4.816,0xbcb391);
  m.block(0,7.301,-1.839,4.464,.118,5.183,0x706959);
  m.hit(0,0,w+.122,d+.134,6.775);
}

function shed(m,w,d){
  m.block(0,-.958,0,w,4.139,d,0xdcd3b9);
  m.block(0,-.916,0,w+.126,1.406,d+.122,0x898375);
  const a=w*.5+.51,b=d*.5+.54,h=3.231,r=5.259;
  for(const s of [-1,1]){
    const x=a*s,z=b*s,l=(a-2.19)*s;
    m.face([[-x,h,z],[x,h,z],[l,r,0],[-l,r,0]],0x805f52);
    m.face([[x,h,z],[x,h,-z],[l,r,0]],0x786056);
    m.block(0,3.109,z,w+1.078,.144,.134,0x544d44);
    m.block(x,3.105,0,.134,.149,d+1.077,slate);
    for(let j=-3;j<=3;j++){
      if(s>0&&j===1){
        m.block(2.511,.079,d/2,1.307,2.262,.181,0x526259);
        m.block(2.511,.023,d*.5+.251,1.88,.103,.786,slate);
        m.pane(2.511,1.173,d*.5+.146,1.022,.952,0x414c4c);
        for(const r of [-1,1]){
          m.block(2.511+r*.704,.085,d*.5+.053,.122,2.252,.187,slate);
          m.block(2.511+r*.64,1.947,d*.5+.227,.114,.364,.253,putty,true);
        }
        m.block(2.894,.865,d*.5+.145,.096,.202,.103,putty,true);
        m.block(2.511,.224,d*.5+.115,.955,.517,.091,0x617468,true);
        m.block(2.511,2.318,d/2+.117,1.561,.124,.547,putty,true);
      }else{
        const q=j*2.514;
        sash(m,q,1.031,s*(d*.5+.068),1.448,1.362,s,0);
        m.block(q,.937,s*(d*.5),1.657,.101,.402,putty,true);
      }
    }
    for(const j of [-3,0,3])sash(m,s*(w*.5+.057),1.163,j,1.354,1.252,0,-s);
  }
  m.block(0,3.115,0,2*a,.091,2*b,slate);
  m.block(0,r-.091,0,2*a-4.078,.243,.357,0xb0a998);
  m.block(-6.629,3.852,-2.256,.374,1.534,.439,0x866d59);
  m.block(-6.629,5.327,-2.256,.556,.151,.581,slate);
  m.block(-6.629,5.469,-2.256,.277,.312,.331,0x534937,true);
  m.block(-6.629,5.751,-2.256,.536,.084,.558,slate,true);
  for(const s of [-1,1]){
    m.block(s*(w*.5+.038),2.694,0,.097,.293,1.28,0x655948);
    for(let k=0;k<3;k++)m.block(s*(w*.5+.104),2.649+k*.129,0,.163,.067,1.42,putty,true);
    m.block(s*(w*.5-.237),-.011,-d*.5-.11,.112,3.23,.134,slate,true);
    m.block(s*(w*.5-.236),2.991,-d*.5-.355,.137,.178,.591,slate,true);
  }
  m.hit(0,0,w+.126,d+.122,r+.156);
}

export default Object.assign(build,homes);
function build(...args){
  const {pts:p,k,h,hEst,flags}=args[0];
  if(k===2&&hEst&&flags===28&&p.length===8){
    for(const [i,[a,b,x,z,angle,w,d,y,old]] of plots.entries()){
      if(h!==old||Math.hypot(a-p[0],b-p[1])>.066)continue;
      const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180);
      for(let j=0;j<8;j+=2){
        const u=p[j]-x,v=p[j+1]-z;
        if(Math.abs(Math.abs(u*c+v*s)-w*.5)>.223||
          Math.abs(Math.abs(v*c-u*s)-d*.5)>.223)return homes(...args);
      }
      (i?shed:hall)(mason({x,y,z,angle},args),w,d);
      return true;
    }
  }
  return homes(...args);
}
