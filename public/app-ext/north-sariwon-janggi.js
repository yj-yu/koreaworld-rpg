// Janggi stones and a pair of players at the far end of the porch.
// The stone top, black grid and two colours follow the Sariwon photographs.
// The position and the exchange on the board are composed for the game.
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {heels} from './north-pedestrian.js';
import {face,playerFrame,skin,limbs} from './north-sariwon-people.js';
import {stone,faceOf} from './north-sariwon-ink.js';

const {sin,cos,min,max,PI,floor}=Math;
const x=10.941,z=4.827,top=.673,dx=.082,dz=.097;
const ink=0x343334,tan=0xf7eddf,red=0xb32e1e,oak=0xb57442;
const sides=[1,-1];

export function slab(kit){
  const marble=0xd2cbbd;
  kit.place(x,0,z,0);
  for(const d of sides){
    // A slab on each end, with space for both pairs of shoes.
    kit.box(0,.296,.397*d,.59,.589,.106,marble,stone);
    kit.box(0,.052,.397*d,.676,.102,.149,0x528782);
    kit.box(0,.564,.397*d,.654,.088,.14,0xcdcac2);
    const u=d*.66;
    kit.barrel(u,0,[[0,.178,0x844b41],[.079,.177,0x974338],
      [.339,.127,0x8c4738],[.374,.186,0x70352a],[.396,.186,0xb97459]],9);
  }
  kit.box(0,top-.063,0,.896,.117,1.123,marble,stone);
  kit.face([-.448,top,.561],[.448,top,.561],[.448,top,-.561],[-.448,top,-.561],0xf4efe2,stone);
  const line=(a,b,c,d,w=.0018)=>rod(kit,[(a-4.5)*dx,top+.0006,(b-4)*dz],
    [(c-4.5)*dx,top+.0006,(d-4)*dz],w,ink);
  for(let i=0;i<10;i++)line(i,0,i,8);
  for(let i=0;i<9;i++)line(0,i,9,i);
  for(const i of [0,7]){
    line(i,3,i+2,5);line(i,5,i+2,3);
  }
  for(const [rank,files]of [[2,[1,7]],[3,[0,2,4,6,8]],[6,[0,2,4,6,8]],[7,[1,7]]]){
    for(const f of files)for(const d of sides)for(const s of sides){
      if(f+s<0||f+s>8)continue;
      line(rank+.05*d,f+.05*s,rank+.13*d,f+.123*s,.0011);
    }
  }
}

function piece(kit,u,v,type,d){
  const big=type>=7,r=big?.039:type<4?.032:.026;
  const bottom=top+.0028,h=bottom+(big?.031:.024);
  kit.barrel(u,v,[[bottom,r*.902,oak],[bottom+.003,r,0xe2c39c],
    [h-.003,r,0xf2dab4],[h,r-.003,tan]],8);
  const e=d*(r-.003)*.731;
  kit.face([u-e,h+.0006,v-e],[u-e,h+.0006,v+e],[u+e,h+.0006,v+e],
    [u+e,h+.0006,v-e],d>0?ink:red,faceOf(type));
}

function suit(kit,d,jacket,pants){
  const pale=d<0,lapel=pale?0xb19d81:0x6d5c52,shirt=pale?0x786258:0x393538;
  for(const s of sides){
    const z=.161*s,u=.35+.029*d*s;
    heels(kit,[u,0,z]);
    rings(kit,[[u,.111,z,.061,.048],[u-.018,.178,z,.065,.055,pants],
      [u-.009,.201,z,.079,.067,pants],[.349,.396,z,.071,.061,pants],
      [.346,.476,z,.079,.081,pants],[.331,.536,z,.059,.061,pants]],7);
    rod(kit,[.002,.47,s*.109],[.351,.473,s*.156],.073,pants);
  }
  rings(kit,[[-.038,.401,0,.134,.154],[-.021,.448,0,.16,.189,pants],
    [.01,.477,0,.159,.191,jacket],[.014,.545,0,.144,.182,jacket],
    [.031,.619,0,.128,.166,jacket],[.035,.765,0,.132,.159,jacket],
    [.052,.864,0,.129,.191,jacket],[.052,.923,0,.113,.158,jacket],
    [.062,.956,0,.092,.115,jacket],[.062,.959,0,.084,.104,lapel],
    [.061,.984,0,.084,.1,jacket],[.062,.991,0,.081,.097,lapel],
    [.065,.994,0,.07,.078,pale?0xcebea6:0x625455],
    [.067,1.037,0,.058,.062,skin]],12);
  for(const s of sides){
    const a=[.139,.941,.086*s],b=[.191,.879,0];
    const fold=[.132,.981,.046*s];
    kit.face(fold,[.071,.99,.098*s],a,null,lapel);
    kit.face(fold,a,[.17,.926,.05*s],null,jacket);
    kit.face(a,[.193,.827,.094*s],[.174,.675,0],null,lapel);
    kit.face(a,b,[.174,.675,0],null,shirt);
    kit.face(a,[.141,.948,.132*s],[.196,.829,.086*s],null,jacket);
    rod(kit,[.152,.56,.037*s],[.126,.568,.141*s],.008,lapel);
  }
  for(let i=0;i<3;i++)kit.box(.172,.529+i*.055,0,.011,.017,.017,shirt);
  if(!pale){
    kit.box(.153,.83,.108,.024,.031,.034,0x952f24);
    kit.box(.166,.824,.108,.003,.004,.033,0xa97648);
    kit.box(.166,.835,.108,.003,.012,.012,0xcb9e6d);
  }
}

const ease=t=>{const f=max(0,min(1,t));return f*f*(3-2*f);};
function player(T,kit,groups,d){
  const suitColor=d>0?0x957e6c:0xd8c7aa;
  const origin=[x-.66*d,0,z],body=playerFrame(T,kit,groups,d>0?'Black':'Red',origin,d>0?0:PI);
  body.joint('Seat',0,0,0);
  suit(kit,d,suitColor,d>0?0x796557:0x34353e);
  const [left,right]=limbs(T,kit,body,.893,suitColor);
  body.joint('Head',.087,.99,0);
  kit.place(.055,-.426,0,0);
  face(kit,d>0?1:2);
  kit.place(0,0,0,0);
  // One chariot on each near file. Their paths never cross.
  body.joint('Rook',0,0,0);
  piece(kit,0,0,0,d);
  return joints=>{
    const get=body.start(joints);
    const head=get('Head'),rook=get('Rook');
    return ms=>{
      const t=ms*.001+(d>0?0:4.96),turn=floor(t/9.92),p=t-9.92*turn;
      const from=turn%2,slide=ease((p-1.972)/.836);
      const lane=1+from+(1-2*from)*slide;
      const lift=.061*ease((p-1.695)/.347)*ease((3.189-p)/.413);
      const u=.66-2.5*dx,v=lane*dz;
      rook.position.set(u,lift,v);
      const lean=ease((p-.393)/.84)*ease((4.653-p)/.89);
      const leanUp=ease((p-.067)/.52)*ease((4.927-p)/.44);
      const fingers=ease((p-1.21)/.461)*ease((3.64-p)/.428);
      right(get,.127+lean*(u-.172),.586+leanUp*.244-.082*fingers+lift,
        .218+lean*(v-.22),-.071*fingers);
      left(get,.128,.592+.009*cos(t*2),-.153,-.18);
      head.rotation.set(0,-.073+.104*sin(t*1.416)-.122*lean,
        -.491-.16*lean+.048*sin(t*2.174),'YXZ');
    };
  };
}

export function* game(T,kit,groups){
  // Rows stay on intersections. Captured pieces rest outside the grid.
  groups.push(['Stones',[0,0,0],kit.count]);
  kit.place(x,0,z,0);
  for(const d of sides){
    const position=[[0,1,1],[0,3,4],[0,5,4],[0,7,2],[1,4,d>0?7:8],
      [1,1,3],[2,7,3],[3,0,d>0?5:6],[3,2,d>0?5:6],[3,4,d>0?5:6],
      [3,6,d>0?5:6],[3,8,d>0?5:6],[1,8,0],[0,9.1,1],[1,9.1,2]];
    for(const [i,j,type]of position)piece(kit,(i-4.5)*dx*d,(j-4)*dz*d,type,d);
    yield;
  }
  kit.place(0,0,0,0);
  const black=player(T,kit,groups,1);
  yield;
  const red=player(T,kit,groups,-1);
  yield;
  return joints=>{
    const play=black(joints),reply=red(joints);
    return ms=>{play(ms);reply(ms);};
  };
}
