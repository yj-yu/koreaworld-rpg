// Roadster, in metres. The fork is towards +Z. The rider, rack, mudguards
// and wire basket are original models. The crank, feet and wheels share the
// distance travelled. Only moving vertices are uploaded after the first frame.
const {cos,sin,hypot,sqrt,max,PI}=Math;
const tau=2*PI;
export const rim=.335, axle=.54;
const rubber=0x26272a,chrome=0xc6c9c5,iron=0x4c5156,black=0x202127,brass=0xae8050;
const hipY=.986,hipZ=-.154,thigh=.417,shin=.407,reach=.165;
const wheelAt=[-axle,axle];

export function stride(phase) {
  const y=.318+reach*cos(phase),z=.008+reach*sin(phase);
  const lift=.094*sin(phase)-.086;
  const ay=y+.078*cos(lift)-.076*sin(lift),az=z-.076*cos(lift)-.078*sin(lift);
  const dy=ay-hipY,dz=az-hipZ,L=hypot(dy,dz);
  const t=(thigh*thigh-shin*shin+L*L)/(2*L),h=sqrt(max(0,thigh*thigh-t*t));
  return {y,z,lift,ay,az,ky:hipY+(dy*t+dz*h)/L,kz:hipZ+(dz*t-dy*h)/L};
}

export function utilityBike(T,style,cold=false) {
  const coat=(cold?[0x283246,0x522d37,0x383c40,0x425061]:
    [0x39475a,0x9da8ac,0x737569,0xe2e3dc])[style];
  const pants=[0x24272e,0x313544,0x353a3c,0x41414d][style];
  const frame=[0x26544e,0x19867f,0x263243,0x42483d][style];
  const skin=[0xdb9c75,0xe8b697,0xc78c68,0xdca681][style];
  const pos=[],colors=[],idx=[],cache=new Map();
  function point(x,y,z,c) {
    let col=cache.get(c);
    if(!col)cache.set(c,col=new T.Color(c));
    colors.push(col.r,col.g,col.b);
    pos.push(x,y,z);
    return pos.length/3-1;
  }
  function join(a,b,n) {
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      idx.push(a+i,b+i,a+j, a+j,b+i,b+j);
    }
  }
  function lid(a,n,top) {
    for(let i=1;i<n-1;i++)
      if(top)idx.push(a,a+i+1,a+i);
      else idx.push(a,a+i,a+i+1);
  }
  function loft(x,c,rows,n=8) {
    const first=pos.length/3;
    for(const [y,w,d,z=0,paint=c] of rows){
      const a=pos.length/3;
      for(let k=0;k<n;k++){
        const f=tau*k/n;
        point(x+w*cos(f),y,z+d*sin(f),paint);
      }
      if(a>first)join(a-n,a,n);
    }
    lid(first,n,false);
    lid(pos.length/3-n,n,true);
  }
  function tube(a,b,r,c,n=5,t=r) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const L=hypot(x,y,z),h=hypot(y,z);
    if(L<1e-6)return;
    const ux=h/L,uy=h?-x*y/(h*L):1,uz=h?-x*z/(h*L):0;
    const vy=h?-z/h:0,vz=h?y/h:-Math.sign(x);
    const start=pos.length/3;
    for(const p of [a,b])for(let k=0;k<n;k++) {
      const f=k*tau/n,w=p===a?r:t,u=w*cos(f),v=w*sin(f);
      point(p[0]+ux*u,p[1]+uy*u+vy*v,p[2]+uz*u+vz*v,c);
    }
    join(start,start+n,n);
    if(r>.014){lid(start,n,false);lid(start+n,n,true);}
  }
  function part(build) {
    const start=pos.length;
    build();
    const end=pos.length;
    return {start,end};
  }
  const spokes=wheelAt.map(()=>part(()=>{
    for(let i=0;i<12;i++){
      const f=i*tau/12;
      tube([i%2?.028:-.028,0,0],[0,.302*cos(f),.302*sin(f)],.0038,0x939593,3);
    }
    tube([0,.208,0],[0,.271,0],.012,0xdda24d);
  }));
  const crank=part(()=>{
    for(const d of [-1,1])tube([d*.087,0,0],[d*.087,d*reach,0],.017,chrome);
  });
  const legs=[-1,1].map(d=>{
    const x=d*.122;
    const upper=part(()=>loft(x,pants,[[-.024,.06,.056],[.065,.09,.09],[.25,.078,.077],[thigh,.059,.057]]));
    const lower=part(()=>loft(x,pants,[[-.029,.053,.05],[.107,.064,.066],[shin-.008,.047,.052,0],[shin+.021,.051,.054,0]]));
    const foot=part(()=>{
      loft(x,black,[[.012,.052,.13,-.029],[.03,.056,.138,-.024],[.061,.054,.132,-.028],[.103,.05,.064,-.076]]);
      tube([x-.054,0,0],[x+.054,0,0],.019,rubber,5);
      tube([x-.044,-.002,-.021],[x+.044,-.002,-.021],.007,0xe2a449,4);
    });
    return {upper,lower,foot};
  });
  const dynamic=pos.length,bind=new Float32Array(pos);
  // Separate silver rims, dark treads, curved guards and reflector brackets.
  for(const z of wheelAt) {
    tube([-.082,rim,z],[.082,rim,z],.034,iron,7);
    const stripe=(profile,n,a=0,b=tau)=>{
      const m=profile.length;
      for(let i=0;i<=n;i++) {
        const f=a+(b-a)*i/n,base=pos.length/3;
        for(const [x,r,c] of profile)point(x,rim+r*cos(f),z+r*sin(f),c);
        if(i)join(base-m,base,m);
      }
    };
    stripe([[-.011,.291,chrome],[-.016,.307,chrome],[-.023,.313,rubber],
      [-.013,rim,rubber],[.013,rim,rubber],[.023,.313,rubber],[.016,.307,chrome],[.011,.291,chrome]],28);
    stripe([[-.035,.345,iron],[-.018,.366,chrome],[.018,.366,chrome],[.035,.345,iron]],
      14,z<0?-1.93:-1.47,z<0?.92:.85);
    for(const d of [-1,1])tube([d*.066,rim,z],[d*.033,.41,z-.345],.006,iron);
  }
  for(const d of [-1,1]){
    const h=[d*.064,rim,-axle];
    tube(h,[d*.045,.765,-.135],.0115,frame);
    tube(h,[d*.05,.318,.008],.013,frame);
    tube([d*.063,rim,axle],[d*.028,.898,.347],.019,frame,6,.024);
    tube(h,[d*.081,.776,-.666],.008,chrome);
    tube([d*.08,.778,-.805],[d*.08,.778,-.306],.01,chrome);
  }
  for(let i=0;i<6;i++)tube([-.086,.776,-.79+i*.094],[.086,.776,-.79+i*.094],.009,iron);
  tube([0,.318,.008],[0,.819,-.156],.024,frame,7);
  tube([0,.32,.008],[0,.723,.403],.026,frame,7);
  tube([0,.716,.402],[0,.958,.33],.025,frame);
  tube([0,.791,-.145],[0,.912,-.171],.016,chrome);
  tube([0,.9,.346],[0,1.052,.303],.016,chrome);
  if(style%2===0)tube([0,.79,-.136],[0,.841,.352],.02,frame);
  else tube([0,.505,-.052],[0,.785,.383],.019,frame);
  tube([-.101,.318,.008],[.101,.318,.008],.031,iron);
  tube([-.06,.318,.008],[-.081,.318,.008],.083,chrome,12);
  tube([-.073,.361,-.544],[-.073,.4,.008],.033,frame);
  loft(0,black,[[.883,.078,.101,-.149],[.929,.11,.123,-.152],[.943,.088,.117,-.15]]);
  // Flared open basket with a rolled rim and a fine wire lattice.
  const basket=(x,z,a)=>[x*(.145+.052*a),.727+.232*a,.582+z*(.105+.039*a)];
  for(const s of [-1,1]) {
    for(const a of [0,1]){
      tube(basket(-1,s,a),basket(1,s,a),.008,iron);
      tube(basket(s,-1,a),basket(s,1,a),.008,iron);
    }
    for(let k=0;k<7;k++){
      const q=k/3-1;
      tube(basket(q,s,0),basket(q,s,1),.0038,iron,3);
      tube(basket(s,q,0),basket(s,q,1),.0038,iron,3);
    }
    tube([s*.058,rim,axle],basket(s,.4,0),.007,iron);
    tube([0,1.052,.303],[s*.25,1.09,.207],.014,chrome);
    tube([s*.21,1.081,.222],[s*.299,1.087,.159],.02,rubber);
  }
  if(style!==2)loft(0,style?0x695040:0x3f4d58,[[.74,.13,.088,.582],
    [.883,.15,.10,.582],[.912,.117,.071,.575]],6);
  // A reflector on the carrier, headlamp fixed to the basket's centre wire.
  tube([0,.774,-.789],[0,.754,-.848],.032,0xac3527,7);
  tube([0,.869,.704],[0,.869,.752],.031,iron,7,.042);
  tube([0,.869,.751],[0,.869,.761],.038,0xede8d7,7);
  if(style===2){
    // A cloth parcel pulled down at both ends by cords hooked to the rack.
    loft(0,0xb19b72,[[.785,.141,.192,-.556,0x8f7658],[.85,.18,.213,-.556],
      [.936,.174,.197,-.556,0xc0ab85],[.985,.129,.144,-.556,0xcdb992]]);
    function cord(...path){
      for(let i=1;i<path.length;i++)tube(path[i-1],path[i],.008,iron,4);
    }
    for(const d of [-1,1]){
      const x=d*.07;
      for(const k of [-1,1])cord([x,.774,-.556+k*.206],[x,.941,-.556+k*.172],
        [x,.989,-.556+k*.119],[x,.989,-.556]);
      cord([d*.08,.776,-.556],[d*.148,.786,-.556],[d*.184,.849,-.556],
        [d*.179,.938,-.556],[d*.136,.99,-.556],[0,.99,-.556]);
    }
  }else if(style===1){
    // Low canvas panniers and a leather flap leave room for the heels.
    for(const d of [-1,1]){
      const x=.166*d;
      loft(x,0x55584a,[[.458,.055,.126,-.61],[.487,.078,.151,-.61],
        [.712,.084,.17,-.607],[.779,.071,.154,-.607],[.804,.044,.131,-.607]],8);
      loft(x,0x78624c,[[.676,.092,.162,-.607],[.779,.079,.168,-.607],[.809,.047,.132,-.607]]);
      for(const z of [-.69,-.53]){
        tube([d*.073,.774,z],[d*.159,.796,z],.015,iron,4);
        tube([d*.227,.588,z],[d*.244,.724,z],.011,0x4c3c33,4);
        tube([d*.231,.662,z],[d*.246,.662,z],.017,brass,4);
      }
    }
  }
  // Slight forward lean with wrists over the swept handlebars.
  const pad=cold?.018:0;
  loft(0,pants,[[.91,.138,.117,-.146],[.996,.165,.139,-.145],[1.063,.159,.127,-.13]]);
  loft(0,coat,[[.981,.184+pad,.156+pad,-.163],[1.084,.163+pad,.135+pad,-.115],
    [1.292,.18+pad,.12+pad,-.049],[1.387,.209+pad,.117+pad,-.015],
    [1.465,.144+pad,.096+pad,.019],[1.491,.073,.071,.025]],10);
  loft(0,skin,[[1.435,.061,.061,.024],[1.539,.057,.058,.049]],7);
  loft(0,cold?0x333543:0xdacfc2,[[1.461,.101,.088,.02],[1.501,.084,.078,.025]],8);
  for(const d of [-1,1]){
    tube([.162*d,1.399,-.015],[.232*d,1.183,.012],.078+pad,coat,7,.059+pad);
    tube([.232*d,1.195,.01],[.244*d,1.098,.164],.061+pad,coat,7,.045+pad);
    tube([.245*d,1.118,.146],[.249*d,1.082,.212],.041,cold?rubber:skin,7,.033);
    tube([d*.238,1.07,.192],[d*.276,1.09,.184],.023,cold?rubber:skin);
    tube([d*.094,1.459,.095+pad],[d*.037,1.328,.091+pad],.016,style===3?chrome:iron,4,.008);
    if(style!==3)tube([d*.064,1.218,.034+pad],[d*.117,1.218,.013+pad],.006,iron);
  }
  if(style===0||style===3){
    for(let k=0;k<3;k++)tube([0,1.328-.089*k,.079-k*.021+pad],[0,1.326-.089*k,.09-k*.021+pad],.009,brass);
  }
  loft(0,skin,[[1.482,.049,.048,.092],[1.528,.081,.081,.064],[1.619,.093,.101,.059],
    [1.694,.082,.088,.053],[1.715,.054,.065,.05]],10);
  const hair=style===2?0x494342:0x231e20;
  const capped=style===0||style===2;
  // Cut back the crown under a cap. A full hairstyle can break through
  // the facets of the cloth above the temples.
  loft(0,hair,[[1.539,.081,.057,.019],[1.588,.101,.083,.032],
    ...(capped?[[1.628,.102,.099,.043],[1.652,.095,.106,.05]]:
      [[1.66,.105,.115,.047],[1.716,.092,.094,.043],[1.742,.046,.058,.043]])],10);
  loft(0,skin,[[1.564,.019,.012,.15],[1.578,.017,.016,.159],[1.61,.01,.012,.148]],6);
  for(const d of [-1,1]){
    tube([d*.083,1.56,.048],[d*.091,1.603,.048],.018,skin,6);
    tube([d*.025,1.604,.156],[d*.051,1.606,.144],.0047,hair,5);
  }
  tube([-.021,1.537,.143],[.021,1.537,.143],.0035,0x935349,4);
  if(capped){
    loft(0,style?0x6c6758:0x343842,[[1.629,.112,.129,.052],[1.699,.111,.128,.047],[1.749,.063,.079,.043]],10);
    loft(0,style?0x59574c:0x2d333d,[[1.625,.095,.081,.163],[1.636,.094,.077,.159]],8);
  }else if(style===1)loft(0,hair,[[1.544,.046,.04,-.081],[1.609,.077,.068,-.071],[1.657,.047,.042,-.066]]);
  const g=new T.BufferGeometry();
  const position=new T.Float32BufferAttribute(pos,3);
  position.setUsage(T.DynamicDrawUsage);
  g.setIndex(idx);
  g.setAttribute('position',position);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const norm=g.attributes.normal,normals=norm.array.slice(0,dynamic);
  norm.setUsage(T.DynamicDrawUsage);
  function swing(p,y,z,c,s) {
    const points=position.array,ns=norm.array;
    for(let i=p.start;i<p.end;i+=3){
      points[i+1]=y+c*bind[i+1]+s*bind[i+2];
      points[i+2]=z+c*bind[i+2]-s*bind[i+1];
      ns[i+1]=c*normals[i+1]+s*normals[i+2];
      ns[i+2]=c*normals[i+2]-s*normals[i+1];
    }
  }
  function pedal(distance) {
    // Two wheel revolutions per turn of the crank. The feet stay on
    // their pedals, with a small heel lift on the recovery stroke.
    const a=distance/rim,b=a*.5;
    for(let i=0;i<2;i++) {
      swing(spokes[i],rim,wheelAt[i],cos(a),-sin(a));
      const k=legs[i],p=stride(b+(i?0:PI));
      swing(k.upper,hipY,hipZ,(p.ky-hipY)/thigh,(hipZ-p.kz)/thigh);
      swing(k.lower,p.ky,p.kz,(p.ay-p.ky)/shin,(p.kz-p.az)/shin);
      swing(k.foot,p.y,p.z,cos(p.lift),sin(p.lift));
    }
    swing(crank,.318,.008,cos(b),-sin(b));
    for(const attribute of [position,norm]){
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,dynamic);
      attribute.needsUpdate=true;
    }
  }
  pedal(0);
  g.computeBoundingSphere();
  g.boundingSphere.radius+=.06;
  return {geometry:g,pedal};
}
