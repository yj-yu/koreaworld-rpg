// One anonymous field hand. Bending the shoulder and looking down
// at the same tuber leave the knees, boots and sacks on the soil.
import {fieldKit,print,cloth as weave,heap} from './north-taehongdan-paint.js';
import {arm,rings} from './north-arm-poses.js';
import {features,skinned} from './north-pedestrian.js';

const {cos,sin,PI,max}=Math;
const shoe=0x352d29,trouser=0x544f4b,cloth=0x385777,hem=0x465d73;
const skin=0xc58a68,palm=0xb67859,hair=0x342c29,mitt=0xddd5bd;
const straw=0xb0905f,reed=0xcaa372,shade=0x896337;

export const picker=[2.186,3.887];

// Five uneven sides and two rings with different widths keep the
// potatoes off the straight lines of the tyre marks and the furrows.
export function potato(kit,x,y,z,r,t,col){
  const point=(i,up)=>{
    const a=i*2*PI/5+t+up*.43;
    return [x+1.121*r*sin(a),y+r*(up*.817-.399),z+.741*r*cos(a)];
  };
  for(let j=0;j<5;j++){
    const a=point(j,0),b=point(j+1,0),c=point(j+1,1),d=point(j,1);
    kit.face(a,b,c,d,col,null,.73);
    kit.face([x+r*.17,y+r*.798,z],d,c,null,col);
    kit.face([x-r*.21,y-r*.78,z],b,a,null,col);
  }
}

// A squatting thigh runs forward almost horizontally. Use sections
// across the trouser leg so that there is room beneath the knee.
function thigh(kit,side){
  let last;
  for(const [u,v,z,w,r] of [
    [.118,.362,.243,.07,.064],[.121,.355,.145,.12,.11],
    [.172,.405,-.116,.105,.099],[.199,.446,-.226,.091,.087],
    [.198,.438,-.298,.065,.061],[.199,.432,-.318,.031,.028]
  ]){
    const row=[];
    for(let j=0;j<8;j++){
      const a=PI*j/4;
      row.push([u*side+w*cos(a),v-r*sin(a),z]);
    }
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      if(last)kit.face(last[j],last[k],row[k],row[j],trouser,null,.889);
      else kit.face([u*side,v,z],row[k],row[j],null,trouser);
    }
    last=row;
  }
  for(let j=0;j<8;j++)kit.face([side*.199,.432,-.324],last[j],last[(j+1)%8],null,trouser);
}

// A half-filled sack folds down at the rim. The far glove
// holds up one corner. Keep the pleats aligned across the fold.
function openSack(kit,ground){
  const [x,z]=picker,base=ground(x,z);
  const u=-.142,v=-.765;
  const row=(w,y,held=0)=>Array.from({length:9},(_,j)=>{
    const t=2*PI*j/9,m=u+w*sin(t),n=v+w*cos(t);
    return [m,y+baseAt(m,n)+.014*cos(3*t)+(j===8?held:0),n];
  });
  const baseAt=(m,n)=>ground(x+m,z+n)-base;
  const low=row(.135,-.004),belly=row(.199,.151),edge=row(.191,.314,.066);
  const flap=row(.209,.265,.043),inner=row(.168,.225);
  const a=[u,.203,v];
  for(let j=0;j<9;j++){
    const k=(j+1)%9;
    kit.face(low[j],low[k],belly[k],belly[j],0xeae8da,weave,.728);
    kit.face(belly[j],belly[k],edge[k],edge[j],0xeeeadd,weave,.818);
    kit.face(flap[j],flap[k],edge[k],edge[j],0xecebdd,weave,.794);
    kit.face(edge[j],edge[k],inner[k],inner[j],0xdad8cb,weave,.904);
    kit.face(a,inner[j],inner[k],null,0xf6e9d3,heap);
  }
  for(let i=0;i<4;i++){
    const t=i*PI/2+.391;
    potato(kit,u+.104*cos(t),.228,v+.105*sin(t),.057,t,i%2===0?0xd2a776:0xc58e57);
  }
}

export function* gather(T,map,ground){
  const kit=fieldKit(T),groups=[];
  const [x,z]=picker,y=ground(x,z)+.03;
  const group=(id,u,v,w)=>groups.push([id,[x+u,y+v,z+w],kit.count]);
  group('boots',0,.3,0);
  for(const side of [-1,1])print(kit,ground,x+.199*side,z-.042,.133,.25);
  print(kit,ground,x-.142,z-.765,.262,.243);
  kit.place(x,y,z,0);
  for(const side of [-1,1]){
    const u=.199*side,h=ground(x+u,z)-y+.029;
    rings(kit,[[u,h-.011,-.046,.069,.151],[u,h+.026,-.046,.076,.151,shoe],
      [u,h+.082,-.043,.069,.142,shoe],[u,h+.119,.008,.059,.082,shoe]],8);
    rings(kit,[[u,h+.068,.012,.054,.061],[u,h+.126,.009,.07,.079,trouser],
      [u,h+.146,.013,.084,.081,trouser],[u,h+.177,0,.083,.079,trouser],
      [u,.312,-.136,.081,.093,trouser],[u,.426,-.224,.08,.086,trouser]],8);
    thigh(kit,side);
  }
  rings(kit,[[0,.26,.144,.105,.078],[0,.291,.121,.195,.148,trouser],
    [0,.369,.109,.199,.162,trouser],[0,.393,.121,.214,.166,hem],
    [0,.422,.107,.214,.186,cloth],[0,.543,-.018,.172,.168,cloth],
    [0,.712,-.21,.244,.154,cloth],[0,.765,-.244,.161,.129,hem],
    [0,.793,-.261,.102,.096,cloth],[0,.808,-.269,.094,.087,hem],
    [0,.847,-.299,.062,.08,palm],[0,.916,-.334,.074,.074,skin]],10);
  openSack(kit,ground);
  arm(kit,[-.187,.706,-.249],[-.263,.381,-.617],-1,cloth,mitt);
  yield;
  group('grip',.195,.706,-.249);
  arm(kit,[.195,.706,-.249],[.115,.149,-.477],1,cloth,mitt);
  group('tuber',.107,.111,-.533);
  potato(kit,.107,.111,-.533,.059,.33,0xd2a475);
  yield;
  const h=.913;
  group('face',0,h,-.379);
  kit.place(x,y+h-1.52,z-.379,-90);
  features(kit,0,hair,skin,palm);
  kit.place(x,y+h-.937,z,0);
  rings(kit,[[0,.84,-.306,.081,.054],[0,.979,-.325,.105,.082,hair],
    [0,1.046,-.349,.094,.087,hair]],8);
  // Broad woven brim, dark underside, plaited binding and crown.
  kit.barrel(0,-.381,[[1.018,.096,shade],[1.003,.196,shade],[.974,.25,shade],
    [.989,.261,reed],[1.004,.248,straw],[1.033,.165,reed],
    [1.056,.124,shade],[1.083,.114,straw],[1.127,.102,reed],[1.161,.079,straw]],12);
  const rig=skinned(T,kit,groups,map,'KP Taehongdan harvest',new T.Vector3(x,y+.59,z-.19),1.316);
  rig.mesh.geometry.setDrawRange(0,rig.mesh.geometry.index.count);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const rest=ground(x+.107,z-.533)+.064;
  const release=new T.Vector3(-.088,-.595,-.284)
    .applyEuler(new T.Euler(.839,.446,0,'YXZ')).add(rig.joints.grip.position);
  let last;
  function pose(instant,quiet=false){
    const time=still?.matches||quiet?0:instant;
    if(time===last)return;
    last=time;
    const t=(time%6350)/6350,q=.5+.5*cos(t*2*PI),lift=q*q;
    const across=max(0,(lift-.716)/.284);
    const turn=across*across*(3-2*across);
    const {grip,tuber,face}=rig.joints;
    grip.rotation.set(.839*lift,.446*turn,0,'YXZ');
    // The hand releases over the opening. The potato drops vertically
    // and disappears inside. Start the next lift from the ground.
    const p=tuber.position;
    if(t>=.5)p.set(-.088,-.595,-.284).applyQuaternion(grip.quaternion).add(grip.position);
    else if(t<.118){
      const fall=6.35*t;
      p.copy(release);
      p.y=max(y+.133,p.y-4.905*fall*fall);
    }else{
      const reach=max(0,(t-.458)/.042);
      p.set(x+.107,rest+(y+.111-rest)*reach*reach,z-.533);
    }
    face.rotation.set(-.559+.324*lift,.132+.241*turn,0,'YXZ');
    rig.root.updateMatrixWorld(true);
  }
  pose(0,true);
  return {mesh:rig.mesh,pose};
}
