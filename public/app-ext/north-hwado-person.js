// A worker in rubber boots drawing salt to the side of a shallow pan.
import {frame,portrait} from './north-kimchaek-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const skin=0xad7351,rubber=0x302f2a,lining=0x343b34,welt=0x696052;
const coat=0x48543f,back=0x384234,lapel=0x647055,pants=0x484440;
const towel=0xada086,canvas=0x635848,brim=0x4b4336,mitt=0xb59173;

function shoes(k,x,v,n){
  const shoe=frame(k,[x,0,v],89-12*n);
  // Caulked soles with a raised toe and a wider lip just below the knee.
  const s=[[-.092,.001,.051],[.188,.001,.065],[.218,.027,.058],[.197,.078,.057],
    [.058,.105,.066],[.041,.181,.064],[-.066,.161,.065],[-.089,.054,.062]];
  const p=(i,m)=>[s[i][0],s[i][1],m*s[i][2]];
  for(let i=0;i<s.length;i++){
    const j=(i+1)%s.length;
    shoe.face(p(i,-1),p(j,-1),p(j,1),p(i,1),i===1?welt:rubber);
  }
  for(const m of [-1,1])for(const [i,j,h] of [[0,1,4],[1,2,4],[2,3,4],[0,4,7],[7,4,6],[4,5,6]])
    shoe.face(p(i,m),p(j,m),p(h,m),null,rubber);
  shoe.box(.046,.018,0,.286,.026,.134,welt);
  rings(k,[[x,.089,v,.077,.076],[x,.158,v,.079,.075,rubber],
    [x,.202,v,.071,.069,welt],[x,.318,v,.086,.091,rubber],
    [x,.38,v,.093,.092,rubber],[x,.403,v,.101,.099,welt],
    [x,.416,v,.101,.099,rubber],[x,.418,v,.079,.081,welt]],8);
}

export function* person(k,part){
  const both=[-1,1];
  part('boots',[0,0,0]);
  for(const n of both){
    const x=.172*n,v=n<0?.184:-.234;
    shoes(k,x,v,n);
    rings(k,[[x,.369,v,.077,.078],[x,.448,v+.029,.104,.103,pants],
      [x,.477,v+.044,.116,.11,0x615c54],[x,.53,v+.049,.11,.116,pants],
      [n*.14,.591,v*.64+.027,.131,.127,lining],[n*.101,.736,-.085,.149,.153,pants],
      [n*.098,.827,-.095,.148,.165,pants]],9);
  }
  part('jacket',[0,.802,-.079]);
  rings(k,[[0,.712,-.069,.213,.159],[0,.79,-.069,.25,.208,back],
    [0,.823,-.073,.244,.202,coat],[0,.867,-.061,.218,.19,back],
    [0,.91,-.038,.211,.153,lining],[0,1.036,.023,.204,.152,coat],
    [0,1.225,.121,.243,.163,coat],[0,1.308,.163,.248,.147,coat],
    [0,1.379,.191,.151,.116,lapel],[0,1.396,.204,.113,.094,back]],10);
  for(const n of both){
    k.face([.083*n,1.378,.294],[.153*n,1.307,.29],[.028*n,1.196,.281],
      [0,1.24,.298],lapel);
    k.face([.023*n,.932,.119],[.129*n,.94,.089],[.157*n,1.032,.121],
      [.039*n,1.047,.173],back);
  }
  rings(k,[[0,1.344,.198,.136,.105],[0,1.391,.234,.108,.103,towel],
    [0,1.428,.24,.082,.079,0xdbcaac],[0,1.507,.241,.067,.065,skin]],9);
  k.face([.067,1.393,.324],[.134,1.35,.308],[.135,1.174,.28],
    [.054,1.188,.303],towel);
  yield;
  part('cap',[0,1.424,.226]);
  const head=frame(k,[0,1.522,.257],-8,-.21);
  portrait(head,skin,2);
  rings(head,[[0,.032,-.012,.108,.123],[0,.063,-.014,.119,.137,brim],
    [0,.091,-.009,.122,.134,canvas],[0,.152,-.021,.093,.102,canvas],
    [0,.168,-.028,.029,.041,canvas]],11);
  head.box(0,.058,.138,.208,.023,.146,brim);
  head.box(0,.047,.206,.177,.017,.04,canvas);
  yield;
  for(const n of both){
    const x=n*.208;
    part('sleeve'+n,[x,1.303,.178]);
    rings(k,[[x,.977,.178,.065,.062],[x,1.02,.178,.091,.086,back],
      [x,1.087,.178,.081,.082,coat],[x,1.245,.178,.097,.094,coat],
      [x,1.318,.178,.093,.087,coat],[x,1.361,.178,.043,.047,lapel]],8);
    part('forearm'+n,[0,0,0]);
    rings(k,[[0,-.316,0,.045,.04],[0,-.242,0,.057,.057,mitt],
      [0,-.222,0,.059,.061,lining],[0,-.109,0,.072,.064,skin],
      [0,-.102,0,.091,.083,lapel],[0,-.049,0,.089,.084,coat],
      [0,.042,0,.061,.063,back]],8);
    part('grip'+n,[0,0,0]);
    rings(k,[[0,-.055,0,.034,.038],[0,-.036,0,.051,.059,mitt],
      [0,.028,0,.051,.058,mitt],[0,.047,0,.039,.037,mitt]],7);
    k.box(-n*.041,.012,.025,.033,.044,.067,mitt);
  }
  yield;
  const wood=0x97673e,edge=0x57422f;
  part('pole',[0,0,0]);
  rod(k,[0,0,0],[0,1.743,0],.021,wood);
  k.box(0,1.649,0,.052,.137,.052,edge);
  k.box(0,.084,0,.062,.118,.062,0x796455);
  part('rake',[0,0,0]);
  k.box(0,.053,0,1.047,.109,.052,wood);
  k.box(0,.009,.016,1.082,.027,.052,0x72655a);
  k.box(0,.102,-.017,1.046,.037,.062,edge);
  for(const n of both)
    rod(k,[n*.409,.103,-.009],[n*.023,.073,-.035],.021,edge);

  // A broken line of foam along the working edge. It settles
  // when the board lifts out of the shallow water.
  part('wake',[0,0,0]);
  for(let j=0;j<23;j++){
    const p=j*.044-.5,r=.035+.021*(j%3),t=-.064;
    const a=[p,0,t-r],b=[p+.064,0,t-r*.793];
    const c=[p+.055,.013,t+.028],d=[p,.011,t+.032];
    const e=[p+.035,.028+.008*(j%4),t-.009];
    k.face(a,e,b,null,0xede8d7);
    k.face(b,e,c,null,0xded4c2);
    k.face(c,e,d,null,0xffffff);
    k.face(d,e,a,null,0xfff8e6);
  }
}
