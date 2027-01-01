import {shaft} from './north-pegae-tube.js';
const skin=0xc88e67,shadow=0xad6a47,hair=0x271d17;
const navy=0x202938,ink=0x273038,welt=0x39424e;
const {cos,sin,PI}=Math;

// Sections are height, half width, front radius and forward offset.
// A short band can have its own colour, for a seam or a folded cuff.
export function cloth(k,x,z,col,row,n=8){
  function at([y,a,b=a,c=0],i){
    const t=(i-.5)*(PI*2/n);
    return [x+a*sin(t),y,z+c+b*cos(t)];
  }
  for(let j=1;j<row.length;j++){
    const a=row[j-1],b=row[j];
    for(let i=0;i<n;i++)k.face(at(a,i),at(a,i+1),at(b,i+1),at(b,i),
      a[4]??col,null,.839);
  }
  const t=row.at(-1);
  for(let i=0;i<n;i++)k.face([x,t[0],z+(t[3]??0)],at(t,i),at(t,i+1),null,col);
}

export function head(k,blue){
  cloth(k,0,0,skin,[
    [-.091,.045,.052,.049],[-.055,.084,.084,.023],[-.001,.094,.097,.009],
    [.076,.091,.104],[.102,.067,.076,0,hair],[.12,.049,.055]
  ],10);
  for(const d of [-1,1]){
    const x=d*.039;
    shaft(k,[x*.54,.028,.103],[x*1.32,.034,.094],.005,hair);
    shaft(k,[x*.65,.013,.105],[x*1.29,.014,.097],.004,ink);
    shaft(k,[d*.089,-.019,-.006],[d*.092,.025,-.002],.016,skin,5,.018,true);
    if(!blue)shaft(k,[d*.086,.022,.028],[d*.085,.067,.023],.011,0x564640);
  }
  k.face([-.014,-.016,.103],[0,-.011,.127],[0,.027,.096],null,skin);
  k.face([.014,-.016,.103],[0,-.011,.127],[0,.027,.096],null,shadow);
  k.face([-.014,-.016,.103],[0,-.011,.127],[.014,-.016,.103],null,shadow);
  k.front(0,-.042,.105,.049,.005,0x884837);
  if(blue){
    // Dark cloth baseball cap with an off-white stitched edge.
    cloth(k,0,0,navy,[
      [-.027,.089,.077,-.033,hair],[.049,.114,.121],
      [.071,.116,.122,0,0x263752],[.121,.093,.098],[.144,.017]
    ],10);
    k.face([-.096,.059,.052],[-.067,.043,.187],[.067,.043,.187],[.096,.059,.052],navy);
    shaft(k,[-.067,.043,.187],[.067,.043,.187],.003,0xc7bfa6);
    k.front(0,.086,.112,.032,.017,0xbdbdb5);
  }else{
    cloth(k,0,0,hair,[
      [-.052,.068,.058,-.042],[.018,.102,.075,-.037],
      [.072,.101,.112,-.008],[.113,.076,.087],[.132,.032]
    ],11);
  }
}

export function coat(k,blue){
  const col=blue?0x264976:0xce5f25,edge=blue?0x19345c:0xb24713;
  cloth(k,0,0,col,[
    [-.089,.153,.12],[-.049,.186,.132],[.157,.177,.123,0,edge],
    [.168,.163,.114],[.187,.166,.121],[.373,.2,.132],
    [.425,.219,.125],[.471,.166,.107],[.48,.086,.08]
  ],10);
  cloth(k,0,0,skin,[[.462,.062],[.588,.052]],7);
  cloth(k,0,0,edge,[[.449,.124,.112],[.48,.1,.092],[.487,.095,.084]],8);
  shaft(k,[0,.16,.115],[0,.431,.12],.006,ink);
  for(const f of [-1,1]){
    const x=f*.099;
    k.front(x,.309,.119,.098,.083,col);
    k.front(x,.364,.124,.113,.027,edge);
    if(!blue){
      shaft(k,[x*.72,.178,.12],[x*1.67,.322,.074],.013,0x9b4215);
      shaft(k,[x*.66,.318,.139],[x*1.38,.318,.101],.006,0xf49b4d);
    }
    shaft(k,[.008*f,.407,.133],[x,.464,.056],.017,blue?0xd3ddd6:0xe5853d);
    if(!blue)shaft(k,[x,.152,.111],[f*.147,.007,.112],.009,navy);
  }
}

export function leg(k,blue,shin){
  const pants=blue?0x172844:0x343636;
  if(!shin){
    cloth(k,0,0,pants,[
      [-.058,.078,.08],[.071,.105,.105],[.321,.08,.079],[.421,.063,.081],[.468,.046]
    ]);
  }else{
    cloth(k,0,0,blue?navy:0x242f30,[
      [-.034,.064],[.049,.076],[.114,.077,.072,0,welt],
      [.137,.074],[.233,.076],[.339,.055],[.36,.062],[.396,.059]
    ],7);
  }
}

export function boot(k,blue){
  cloth(k,0,0,ink,[
    [0,.071,.145,.073,blue?0xaea998:0x181a19],[.03,.073,.149,.073],
    [.077,.069,.144,.073],[.1,.061,.105,.034],[.129,.065,.076]
  ]);
  if(blue)for(const z of [.086,.114])k.box(0,.106,z,.071,.006,.012,0xddd6cb);
}

export function sleeve(k,blue,lower){
  const c=blue?0x25467a:0xd76825,e=blue?0x14274b:0x9e3910;
  if(lower){
    cloth(k,0,0,c,[
      [-.014,.065],[.023,.073],[.096,.068],[.11,.063],[.134,.069],
      [.196,.058],[.216,.064],[.234,.054,.054,0,e],[.251,.049]
    ],7);
  }else{
    cloth(k,0,0,c,[
      [-.067,.036],[-.031,.074],[.066,.081],[.231,.068],[.249,.073],
      [.288,.069],[.314,.049]
    ],7);
  }
  if(blue)for(const f of [-1,1])shaft(k,[.018*f,.007,-.069],
    [.018*f,lower?.237:.282,-.061],.006,0xdcdccf);
}

export function hand(k,f,blue){
  const glove=blue?skin:0xd8cbad;
  cloth(k,0,0,glove,[[-.016,.039],[.052,.042,.033],[.079,.037,.032]],6);
  for(let i=-1;i<=2;i++){
    const x=(i-.5)*.017;
    shaft(k,[x,.064,0],[x,.098,.022],.011,glove,4,.01);
    shaft(k,[x,.098,.022],[x,.09,.049],.01,glove,4,.008,true);
  }
  shaft(k,[-f*.027,.027,.021],[-f*.043,.076,.044],.017,glove,5,.012,true);
}
