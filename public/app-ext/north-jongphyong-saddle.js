import {rod} from './north-moorings.js';
import {steel,chrome,blue,rubber} from './north-jongphyong-wheel.js';
const dark=0x122137,leather=0x292e37,vinyl=0x353b43;
const sky=0x299de3,ink=0x2054a1;

// Sections along the spine. Each shoulder rolls into the seat edge.
function shell(q,sections,top,side,base){
  const rings=sections.map(([x,b,t,w])=>[
    [x,b,-w*.79],[x,t-.026,-w],[x,t,-w*.76],
    [x,t,w*.76],[x,t-.026,w],[x,b,w*.79]
  ]);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(const [j,col]of [side,top,top,top,side,base].entries()){
      const n=(j+1)%6;
      q.face(a[j],a[n],b[n],b[j],col,null,.827);
    }
  }
  for(const p of [rings.at(-1),rings[0].slice().reverse()]){
    q.face(p[0],p[1],p[4],p[5],side);
    q.face(p[1],p[2],p[3],p[4],top);
  }
}

export function* saddle(q){
  shell(q,[[-.446,.66,.773,.061],[-.274,.406,.544,.092],
    [-.08,.299,.396,.105],[.112,.322,.414,.107],
    [.239,.388,.716,.136],[.411,.498,.72,.141],[.521,.594,.71,.118]],
    blue,dark,rubber);
  for(const s of [-1,1]){
    const p=(x,y,z)=>[x,y,z*s];
    const a=p(-.418,.686,.069),b=p(-.273,.45,.102),c=p(-.088,.346,.112);
    const d=p(-.254,.485,.1),e=p(-.064,.36,.118);
    q.face(a,b,d,null,sky);
    q.face(b,c,e,d,ink);
    q.face(p(.002,.342,.12),p(.136,.364,.123),p(.197,.408,.143),
      p(.148,.39,.126),sky);
    q.face(p(.197,.408,.143),p(.366,.589,.148),p(.291,.552,.148),
      p(.148,.39,.126),ink);
    rod(q,p(.182,.425,.108),p(.253,.683,.109),.013,steel);
    rod(q,p(.238,.539,.099),p(.512,.694,.11),.014,blue);
  }
  yield;
  shell(q,[[.046,.73,.785,.068],[.094,.697,.8,.103],[.219,.69,.782,.153],
    [.332,.688,.789,.164],[.426,.705,.82,.149],[.459,.743,.803,.104]],
    vinyl,leather,rubber);
  for(const s of [-1,1]){
    let a=[.061,.752,s*.078];
    for(const [x,y,z]of [[.111,.754,.115],[.217,.739,.152],[.333,.745,.165],[.421,.774,.152]]){
      const b=[x,y,z*s];
      rod(q,a,b,.003,steel);a=b;
    }
  }
  yield;
}
