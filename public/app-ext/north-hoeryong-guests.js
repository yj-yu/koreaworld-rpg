// A conversation at the first two stone benches. These are local
// figures only. They do not walk through the cycle line or the doorway.
import {portrait,frame} from './north-kimchaek-kit.js';
import {heels} from './north-pedestrian.js';
import {rings,arm} from './north-arm-poses.js';
import {rod} from './north-moorings.js';
import {footprint} from './north-display-kit.js';
const {cos,sin,PI}=Math;
const both=[-1,1],ink=0x394051,linen=0xe1dfdf,brass=0xc8bd96;

function visitor(k,seated){
  const coat=seated?0x455269:0xc44a48,fold=seated?0x313c53:0x992c34;
  const skin=seated?0xb5795f:0xd69579,b=seated?.552:.868;
  for(const s of both){
    const x=.102*s,z=seated?.482:.041*s;
    heels(frame(k,[x,0,z],90-s*8),[0,0,0]);
    rings(k,[[x,.083,z,.07,.068],[x,.173,z,.076,.077,ink],
      [x,b*(seated?.89:.497),seated?.406:z+.025,.084,.089,0x494750],
      [x,b,seated?.396:z,.09,seated?.095:.133,ink]],7);
    if(seated){
      const leg=frame(k,[x,b,.451],0,PI*.5);
      rings(leg,[[0,0,0,.061,.047],[0,.056,0,.095,.073,ink],
        [0,.204,0,.098,.081,0x3d4655],[0,.491,0,.096,.088,ink]],8);
    }
  }
  rings(k,[[0,b-.08,0,.203,.14],[0,b+.041,.022,.196,.144,coat],
    [0,b+.224,.045,.172,.119,fold],[0,b+.362,.062,.209,.133,coat],
    [0,b+.444,.068,.175,.097,coat],[0,b+.462,.067,.074,.074,linen],
    [0,b+.541,.061,.068,.061,skin]],9);
  for(let j=0;j<4;j++)k.box(0,b+.108+.051*j,.181+j*.002,.013,.014,.021,brass);
  for(const s of both){
    const a=[s*.036,b+.447,.166],c=[s*.139,b+.422,.154];
    const d=[s*.048,b+.324,.217],e=[0,b+.258,.203],f=[s*.095,b+.373,.211];
    k.face(a,c,d,null,linen);
    k.face(a,[0,b+.438,.175],[0,b+.36,.208],d,fold);
    k.face(f,d,e,null,fold);
    k.face(c,f,[s*.151,b+.367,.177],null,fold);
    const x=s*(seated?.132:.182);
    const end=seated?[x,b+.161,.319]:s===1?[.242,b-.062,.141]:[-.196,b+.24,.44];
    arm(k,[s*.178,b+.386,.052],end,s,coat,skin);
  }
  if(seated){
    const book=frame(k,[0,b+.172,.329],0,.56);
    for(const s of both)book.box(0,s*.024,0,.214,.009,.137,0x784738);
    book.box(-.103,0,0,.011,.055,.133,0x6b3326);
    book.box(.002,0,0,.199,.04,.127,0xe3d7c1);
    book.box(0,.027,0,.163,.006,.087,0x63322a);
    book.box(0,.031,-.019,.074,.004,.015,brass);
  }else{
    const bag=frame(k,[.242,b-.062,.141]);
    for(const d of both)rod(bag,[d*.093,-.191,0],[0,-.02,0],.009,0xb7b2a4);
    bag.box(0,-.341,0,.272,.301,.174,0xb99f69);
    bag.box(0,-.219,0,.283,.067,.186,0x653d32);
    bag.box(0,-.261,.091,.046,.081,.013,0x70452a);
    bag.box(0,-.273,.1,.029,.027,.01,brass);
    for(const d of both)bag.box(d*.094,-.339,.089,.019,.29,.01,0x796140);
  }
}

export function* shoppers(T,k,groups,site,deck,collider){
  const heads=[],bounds=[],place=[];
  const a=site.angle*PI/180,c=cos(a),s=sin(a);
  const places=[[-5.978,-15.643,-.298],[-4.813,-14.867,2.173]];
  for(const [i,[u,v,turn]]of places.entries()){
    const h=deck.at(u,v),parent=new T.Object3D();
    place.push(()=>{parent.position.set(u,h,v);parent.rotation.y=-turn;});
    groups.push(['guest'+i,[0,0,0],k.count,parent]);
    visitor(k,i===0);
    yield;
    groups.push(['gaze'+i,[0,0,0],k.count,parent]);
    portrait(k,i?0xd69579:0xb5795f,i?0:2);
    const p={x:site.x+u*c-v*s,z:site.z+v*c+u*s,y:site.y+h,angle:site.angle+turn*180/PI};
    heads.push(p);
    bounds.push(footprint(p,.26,-.184,i?.283:.636,i?1.686:1.414));
    yield;
  }
  let local=false;
  return {
    // The skeleton binds the local rest pose at the origin.
    seat(){for(const set of place)set();},
    shown(open,pos){
      const weather=globalThis.__game?.weather?.mode;
      let rest=open&&weather!=='rain'&&weather!=='storm';
      if(!local&&rest&&heads.some(p=>(p.x-pos.x)**2+(p.z-pos.z)**2<.95))rest=false;
      if(rest!==local){
        if(rest)collider?.addExtra(bounds);
        else collider?.removeExtra(bounds);
        local=rest;
      }
      return local;
    },
    chat(j,t){
      j.gaze0.position.set(0,1.167,.063);
      j.gaze1.position.set(0,1.481,.063);
      j.gaze0.rotation.set(-.151+.071*sin(t*2.7),.624+.073*cos(t*.92),-.036);
      j.gaze1.rotation.set(.238+.074*cos(t*1.873),-.092+.091*sin(t*.77),.058);
    },
    dispose(){if(local)collider?.removeExtra(bounds);}
  };
}
