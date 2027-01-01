import {wood} from './north-sabong-prints.js';

const sides=[-1,1],enamel=0x51847a,stone=0xb6ada1,iron=0x39524e;
function seat(k){
  for(const d of sides){
    const x=d*.794;
    k.box(x,.091,0,.241,.293,.594,stone);
    k.box(x,.298,0,.141,.239,.513,0x918878);
    k.box(x,.566,-.231,.057,.582,.048,iron);
    k.box(x,.492,.096,.041,.318,.041,iron);
    k.box(x,.645,-.038,.061,.037,.416,iron);
  }
  for(let i=-1;i<=1;i++){
    k.box(0,.429,i*.144,2.082,.061,.123,0xe9c9a7,wood);
    k.box(0,.757+i*.129,-.199,2.079,.106,.039,0xe2caa2,wood);
  }
}
function notice(k){
  const cream=0xe4ddc7,white=0xefeadd;
  for(const d of sides){
    k.box(d*.924,.084,0,.284,.264,.291,stone);
    k.box(d*.924,.568,0,.083,.924,.086,iron);
    k.box(d*.924,.318,0,.14,.237,.148,enamel);
  }
  k.box(0,1.526,0,2.291,1.218,.129,enamel);
  k.box(0,1.52,.051,2.157,1.045,.049,cream);
  k.box(0,2.166,0,2.402,.043,.444,iron);
  k.box(0,2.212,0,2.31,.065,.347,enamel);
  for(let i=0;i<4;i++){
    const p=-.757+i*.501;
    k.front(p,1.524,.085,.464,.938,white);
    k.front(p,1.889,.089,i===0?.329:.408,.066,i>1?iron:0xa54d39);
    if(i===0){
      k.front(p,1.577,.089,.39,.455,0x93bab7);
      k.face([p-.195,1.347,.093],[p+.192,1.347,.093],[p-.017,1.743,.093],null,enamel);
      k.face([p-.192,1.347,.097],[p+.144,1.347,.097],[p-.109,1.592,.097],null,iron);
    }
    for(let j=0;j<(i?10:3);j++){
      const w=j%4?.367:.269;
      k.front(p-.183+w*.5,1.113+j*.068,.092,w,.019,j%6?0x7b7f75:0x8c5c45);
    }
  }
  k.box(0,1.523,.1,.04,1.047,.056,enamel);
  k.box(0,1.179,.124,.077,.094,.059,iron);
}
export function* corner(k,block,read){
  for(const [u,v,dir] of [[-13.544,-30.289,1],[2.735,-33.453,-1],[-25.42,-31.445,1]]){
    const h=read(u,v),board=u<-22;
    k.place(u,h,v,dir===1?0:180);
    if(board)notice(k);
    else seat(k);
    block(u,h,v,board?2.31:2.081,board?.294:.581,board?2.22:.914);
    yield;
  }
  k.place(0,0,0,0);
}
