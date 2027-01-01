// Two Kaesong sites with surviving stonework. The Oryongsa dimensions and
// reverse title are recorded. Jaan's hillside, rear face and width are inferred.
import { TEX, PI, TAU, sin, cos, min, max, abs, mix, tint, hypot } from './model-kit.mjs';

const signs=[-1,1], stone=0xada99d, shadow=0x645f53, ash=0x848176, pale=0xbfc1ba;
const wood=0x5c4835, path=0xb39a74, earth=0x816c51, dry=0xb79d56, olive=0x807f45;
const paintings = {
  inscription:[4,4,66,132], title:[73,4,103,126], shell:[111,4,187,65], cloud:[111,73,187,132],
  bark:[195,4,252,132], granite:[4,140,85,192], moss:[93,140,175,192], soil:[183,140,252,192],
  straw:[4,200,85,252], sand:[93,200,175,252], green:[183,200,252,252]
};

function art(m,a,b,c,d,key,color=0xffffff,u=0,v=0,U=1,V=1) {
  const [l,t,r,end]=paintings[key];
  const uv=(x,y)=>[((l+x*(r-l))/256-.009)/.982,1-((end+y*(t-end))/256-.009)/.982];
  m.face(a,b,c,d,color,TEX.clock,[uv(u,v),uv(U,v),uv(U,V),uv(u,V)]);
}

function finish(m,q,key,far,gain=1) {
  if(m.near)art(m,...q,key,tint(0xfffdf7,gain));
  else m.face(...q,tint(far,gain));
}

// Use the same rectangles for the visible walking planes and the ground solver.
function landing(m,x,z,w,d,y=0,key='straw',base=-.54) {
  const nu=m.near?Math.ceil(w/3.15):1,nv=m.near?Math.ceil(d/3.15):1;
  const p=(i,j,h=y)=>[x+w*(i/nu-.5),h,z+d*(j/nv-.5)];
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const shade=.951+.049*sin(i*4.68+j*3.04);
    finish(m,[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],key,key==='sand'?path:olive,shade);
  }
  for(const i of [0,nu])for(let j=0;j<nv;j++){
    finish(m,[p(i,j,base),p(i,j+1,base),p(i,j+1),p(i,j)],'soil',earth,.86);
  }
  for(const j of [0,nv])for(let i=0;i<nu;i++){
    finish(m,[p(i,j,base),p(i+1,j,base),p(i+1,j),p(i,j)],'soil',earth,.84);
  }
  m.tread(x,z,w,d,y);
}

function trail(m,pts,width,y=.02,portal=false) {
  const q=(i,s)=>{
    const [x,z]=pts[i],[a,b]=pts[max(0,i-1)],[c,d]=pts[min(i+1,pts.length-1)];
    const k=width*s*(.5+.049*sin(3.43*i+z+s))/hypot(c-a,d-b);
    return [x+k*(d-b),y,z+k*(a-c)];
  };
  for(let j=0;j<pts.length-1;j++){
    const v=[q(j,-1),q(j,1),q(j+1,1),q(j+1,-1)];
    const dim=portal?min(1,.572+.121*abs(pts[j][1]+pts[j+1][1])):1;
    finish(m,v,'sand',path,(.94+.045*cos(2.17*j))*dim);
    if(!m.near)continue;
    for(let i=0;i<2;i++)for(const t of [.14,.43,.79]){
      const dir=mix(v[1-i],v[2+i],t+.061);
      const a=mix(v[i],v[3-i],t),b=mix(v[i],v[3-i],t+.129);
      const c=mix(mix(a,b,.72),dir,-.08-.066*sin(t*21+j-i));
      m.tri(a,b,c,tint(path,(.9+.037*sin(i+9*t))*dim));
    }
  }
}

function oval(m,x,z,rx,rz,top,n=8,angle=0) {
  m.block(Array.from({length:n},(_,j)=>[x+rx*cos(angle+TAU*j/n),z+rz*sin(angle+TAU*j/n)]),top);
}

// A chipped granite outcrop, or a small earthen bank with its own footprint.
function knoll(m,x,z,y,w,d,h,a,key,base,solid=true) {
  const n=m.near?7:5;
  const p=(j,k,t,da=0)=>{
    const q=a+TAU*j/n+da;
    return [x+.5*k*w*cos(q),y+h*t,z+.5*k*d*sin(q)];
  };
  const crest=[x+.077*w,y+h,z-.041*d];
  const edge=j=>p(j,.88,.43+.12*cos(a+TAU*j/n),.068);
  const ridge=j=>p(j,.52,.769+.147*sin(2*a+TAU*j/n),.19);
  const foot=j=>p(j,1,-.53);
  for(let i=0;i<n;i++){
    const f=.91+.075*sin(3.42*i+a);
    if(!m.near){
      m.face(foot(i),foot(i+1),ridge(i+1),ridge(i),tint(base,f*.9));
      m.tri(ridge(i),ridge(i+1),crest,tint(base,f*1.05));
      continue;
    }
    art(m,foot(i),foot(i+1),edge(i+1),edge(i),key,tint(0xe5d6c0,f));
    art(m,edge(i),edge(i+1),ridge(i+1),ridge(i),key,tint(0xfffcf2,f));
    m.tri(ridge(i),ridge(i+1),crest,tint(base,1.12*f));
  }
  if(solid)oval(m,x,z,w*.467,d*.467,y+h,n,a);
}

function grass(m,x,z,y,h,color=dry,count=5) {
  if(!m.near)return;
  for(let i=0;i<count;i++){
    const a=i*2.399+x*.988-z*.67,r=h*(.41+.15*sin(5*i+x));
    const tip=(l,v,s)=>[x+r*l*cos(a)+s*sin(a),y+h*v,z+r*l*sin(a)-s*cos(a)];
    const left=tip(.41,.315,-.034),right=tip(.4,.32,.035);
    m.tri(tip(.09,-.28,0),left,right,tint(color,.6));
    m.tri(left,right,tip(1.21,.85+.15*sin(i*7.31+z),0),tint(color,.978+.14*cos(a)));
  }
}

// Irregular tongues of loam and small seed heads soften the edge of a clearing.
function verge(m,w,d,z) {
  if(!m.near){
    for(const s of signs)for(const cross of [false,true]){
      const t=(cross?d:w)/3;
      const edge=(i,r,y)=>cross?[s*(w+r),y,z+t*i]:[t*i,y,z+s*(d+r)];
      const tip=i=>edge(i,1.123+.479*sin(i+s),-.23);
      for(let i=-3;i<3;i++){
        m.face(edge(i,0,0),edge(i+1,0,0),tip(i+1),tip(i),tint(olive,.999+.127*cos(i*2.61)));
      }
    }
    return;
  }
  for(const side of signs)for(const cross of [false,true]){
    const step=(cross?d:w)/14;
    const pt=(v,r,h)=>cross?[side*(w+r),h,z+v]:[v,h,z+side*(d+r)];
    for(let j=-14;j<14;j++){
      const i=j*step,t=cos(i*2.68+side),r=.33+.32*t;
      const k=pt(i,-.86*r,.014),q=pt(i+step,.084,-.042);
      const tip=pt(i+.34*step,.832+r,-.269);
      const lip=j=>pt(j,.816+.323*cos(3.124*j),-.184+.048*sin(j));
      m.face(pt(i,0,0),pt(i+step,0,0),lip(i+step),lip(i),tint(olive,.991+.089*t));
      m.tri(k,q,tip,tint(olive,.996+.124*t));
      const [x,,v]=pt(i+step*.62,-.117-r*.48,.025);
      grass(m,x,v,.027,.341+.11*t,j%3?olive:dry,3);
      if(j%4===0){
        const u=pt(i+step*.22,-.34,.036),f=pt(i+step*.519,-.68,.025);
        m.tri(k,u,f,tint(0x997f4d,.95+.08*t));
      }
    }
  }
}

function field(m,x,z,w,d,amount,y=0) {
  if(!m.near)return;
  const colors=[0x88743d,0xb19252,0x8f7748,0x737837,0xc0a359];
  for(let i=0;i<amount;i++){
    const a=x+2.4*i,r=.42+.52*sin(z+8.43*i)**2;
    const t=.48+.53*cos(z+1.59*i)**2;
    grass(m,x+r*w*cos(a),z+r*d*sin(a),y,t*.68,colors[i%5],4);
  }
}

// Pine crowns are dark beneath and broken into flattened fans at the tips.
function pine(m,x,z,h,a,base=0) {
  m.frame(x,z,a,()=>{
    const p=(u,v,w)=>[u*h,base+v*h,w*h];
    const trunk=[p(0,-.144,0),p(-.047,.32,.022),p(.061,.625,.078),p(.018,.945,.023)];
    const root=.054*h;
    oval(m,0,0,.62*root,.6*root,base+h*.43,6);
    if(!m.near){
      m.beam(trunk[0],trunk[3],root,wood,4);
      for(const [u,v,w,k] of [[-.106,.539,.049,1],[.139,.68,.121,.931],[.031,.855,.046,.803]]){
        m.ring(h*u,h*w,h*.25*k,h*.231*k,base+h*v,h*.129*k,h*.115*k,base+h*(v+.177*k),
          tint(0x455538,.84+.25*v),5,0x516338);
      }
      return;
    }
    const side=(i,j)=>{
      const [u,v,w]=trunk[i],radius=root*(.547-.128*i),q=TAU*j/6+.19*i;
      return [u+radius*cos(q),v,w+radius*sin(q)];
    };
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      art(m,side(i,j),side(i,j+1),side(i+1,j+1),side(i+1,j),'bark',tint(0xfffce7,.89+.11*sin(j*2+i)));
    }
    for(let i=0;i<5;i++){
      const q=TAU*i/5;
      m.beam(p(-.013,.07,0),p(.084*cos(q),-.023,.084*sin(q)),root*.48,wood,4);
    }
    for(let i=0;i<8;i++){
      const q=i*2.4,r=i===7?0:.302-.024*i,v=.472+.068*i;
      const b=p(.02+r*cos(q),v,.043+r*sin(q));
      const stem=trunk[i<3?1:2],elbow=mix(stem,b,.73);
      elbow[1]-=.054*h;
      m.beam(stem,elbow,root*.391,wood,4);m.beam(elbow,b,root*.244,wood,4);
      const R=(.182-.004*i)*h,c=tint(0x4e613c,.868+.041*i);
      const fan=(k,l,t)=>{
        const f=q+TAU*k/7+.23*t;
        return [b[0]+R*l*cos(f),b[1]+R*t,b[2]+R*l*.85*sin(f)];
      };
      for(let k=0;k<7;k++){
        const lo=j=>fan(j,1+.095*cos(TAU*j/7),0);
        const hi=j=>fan(j,.668,.386+.071*cos(TAU*j/7+q));
        m.tri(lo(k),lo(k+1),fan(0,0,-.245),tint(c,.54));
        m.face(lo(k),lo(k+1),hi(k+1),hi(k),tint(c,.94+.104*cos(k+q)));
        m.tri(hi(k),hi(k+1),fan(0,0,.643),tint(c,1.23));
        const tuft=fan(k+.56,1.16+.13*sin(k+a),-.061);
        m.tri(lo(k),lo(k+1),tuft,tint(c,.82+.064*cos(k+q)));
        m.tri(hi(k),lo(k),tuft,tint(c,.897+.197*cos(k+q)));
      }
    }
  });
}

// Convex courses are shared by the stepped plinth and the carved cap. The
// zigzag at a cut corner keeps the chamfer visible after centimetre packing.
function course(m,rows,color,key) {
  const pts=([y,w,d,k,z=0])=>[
    [-w+k,y,z+d],[w-k,y,z+d],[w,y,z+d-k],[w,y,z-d+k],
    [w-k,y,z-d],[-w+k,y,z-d],[-w,y,z-d+k],[-w,y,z+d-k]
  ];
  let low=pts(rows[0]);
  for(let j=1;j<rows.length;j++){
    const high=pts(rows[j]);
    for(let i=0;i<8;i++){
      const b=(i+1)%8,q=[low[i],low[b],high[b],high[i]];
      if(m.near&&key&&i%2===0)art(m,...q,key,tint(0xfffcf1,.903+.074*sin(i*2+j)));
      else m.face(...q,tint(color,.88+.115*sin(i+j)));
    }
    low=high;
  }
  const cap=p=>{
    const center=mix(p[0],p[4],.5);
    for(let i=0;i<8;i++)m.tri(center,p[i],p[(i+1)%8],color);
  };
  cap(low);
  if(rows[0][0]>0)cap(pts(rows[0]));
}

function carving(m,x,y,z,w,h,d,color,n=7) {
  const p=(j,r,t)=>[x+w*r*cos(TAU*j/n),y+h*t,z+d*r*sin(TAU*j/n)];
  for(let i=0;i<n;i++){
    m.tri(p(i,.88,-.19),p(i+1,.88,-.19),p(0,0,-1),tint(color,.7));
    m.face(p(i,.88,-.19),p(i+1,.88,-.19),p(i+1,.797,.54),p(i,.797,.54),tint(color,.9+.07*cos(i*2)));
    m.tri(p(i,.797,.54),p(i+1,.797,.54),p(0,0,1),tint(color,1.066));
  }
}

function tortoise(m) {
  course(m,[[-.19,1.105,1.54,.239,.123],[.108,1.093,1.521,.245,.124],[.169,1.01,1.454,.254,.12]],ash,'moss');
  const shape=m.near?[
    [.131,.81,1.104],[.231,.918,1.215],[.31,.966,1.262],[.398,.94,1.224],
    [.601,.831,1.097],[.749,.653,.842],[.869,.34,.511]
  ]:[[.13,.896,1.176],[.39,.96,1.241],[.86,.42,.537]];
  const n=m.near?24:10;
  const p=(i,j)=>{
    const [y,x,z]=shape[i],a=TAU*j/n;
    return [x*cos(a),y,-.047+z*sin(a)];
  };
  for(let j=0;j<n;j++){
    for(let i=0;i<shape.length-1;i++){
      const q=[p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)],shade=.899+.077*cos(3.7*j+2*i);
      if(!m.near)m.face(...q,tint(stone,shade));
      else if(i<3)art(m,...q,i===1?'moss':'granite',tint(0xe1dfda,shade));
      else art(m,...q,'shell',tint(0xfffefa,shade+.084),j%4/4,(i-3)/3,(j%4+1)/4,(i-2)/3);
    }
    const top=shape.length-1;
    m.tri(p(top,j),p(top,j+1),[0,.91,0],stone);
  }
  if(m.near){
    for(const s of signs)for(const t of signs){
      m.frame(s*.599,t*.754,t>0?-s*.429:PI+s*.386,()=>{
        carving(m,0,.28,.024,.257,.19,.294,ash,8);
        for(let i=-1;i<=1;i++){
          const x=i*.126;
          m.beam([x*.76,.291,.107],[x,.196,.357-.041*abs(i)],.107,0x9a9685,5);
          m.tri([x-.054,.173,.349],[x+.051,.17,.349],[x,.247,.381],stone);
        }
      });
    }
    carving(m,0,.252,-1.245,.142,.118,.186,ash);
    const ridge=(k,s,t)=>{
      const [u,v,w]=p(k,6);
      return [u+s*t,v+.048,w+.023];
    };
    for(let i=2;i<6;i++)for(const s of signs){
      m.beam(ridge(i,s,.286),ridge(i+1,s,.286),.06,ash);
    }
  }
  course(m,[[.544,.635,.277,.075],[.89,.655,.29,.078],[.996,.594,.226,.062]],stone,'granite');
  // Blunt forward-facing head with deeply recessed cheeks, broad brow and a
  // raised neck. These curves are independent of the horizontal shell rings.
  const face=[[.632,.554,.223,.224],[.776,.781,.294,.242],[.858,.96,.327,.286],
    [1.034,.952,.338,.286],[1.216,.899,.319,.256],[1.413,.824,.241,.194],[1.488,.823,.146,.148]];
  const sides=m.near?12:6;
  const head=(i,j)=>{
    const [z,y,w,d]=face[i],a=TAU*j/sides;
    return [w*cos(a),y+d*sin(a),z];
  };
  for(let j=0;j<sides;j++){
    const step=m.near?1:3;
    for(let i=0;i<6;i+=step){
      const q=[head(i,j),head(i+step,j),head(i+step,j+1),head(i,j+1)];
      finish(m,q,'granite',stone,.84+.118*sin(TAU*j/sides));
    }
    m.tri(head(6,j),head(6,j+1),[0,.831,1.531],stone);
  }
  if(m.near){
    for(const s of signs){
      carving(m,s*.304,.879,1.151,.032,.077,.105,0x373427);
      carving(m,s*.273,1.041,1.192,.058,.059,.065,shadow);
      carving(m,s*.295,1.045,1.202,.057,.043,.044,ash);
      m.beam([s*.145,1.131,1.239],[s*.333,1.123,1.116],.071,stone,5);
      m.beam([s*.298,.804,1.192],[s*.182,.761,1.468],.048,shadow);
      m.beam([s*.142,.813,1.479],[s*.101,.841,1.523],.049,0x615b52);
      for(let i=0;i<3;i++){
        m.beam([s*(.282-.037*i),.735-.044*i,1.206],
          [s*(.188-.042*i),.695-.039*i,1.409-.041*i],.041,i%2?stone:ash);
      }
    }
    m.beam([-.195,.761,1.466],[0,.747,1.534],.045,shadow);
    m.beam([0,.747,1.534],[.195,.761,1.466],.045,shadow);
  }
  m.rect(0,.126,2.132,2.998,1.226);
}

function dragon(m,s,t) {
  const p=(u,v,w)=>[s*u,v,t*w];
  const curve=[p(.123,3.273,.294),p(.228,3.36,.3),p(.471,3.305,.318),
    p(.597,3.377,.275),p(.574,3.536,.246),p(.46,3.551,.239),p(.384,3.487,.31)];
  const complete=s<0||t<0;
  if(!m.near){
    m.beam(curve[0],curve[3],.178,shadow,4);
    if(complete)carving(m,...p(.446,3.481,.233),.173,.151,.15,ash,5);
    return;
  }
  for(let i=0;i<(complete?6:3);i++){
    m.beam(curve[i],curve[i+1],.133,tint(ash,.88+.104*cos(3*i)),6);
    if(i>0)carving(m,...curve[i],.087,.084,.088,0x777264,5);
    const a=mix(curve[i],curve[i+1],.46);
    m.beam([a[0],a[1],a[2]+.038*t],[a[0]+.052*s,a[1]+.072,a[2]+.064*t],.044,stone);
  }
  if(!complete){
    carving(m,...p(.482,3.411,.243),.118,.075,.11,shadow);
    return;
  }
  carving(m,...p(.399,3.488,.277),.129,.124,.101,ash,8);
  carving(m,...p(.288,3.453,.334),.128,.078,.088,0x928d7d);
  m.beam(p(.432,3.431,.333),p(.232,3.393,.338),.049,shadow);
  m.beam(p(.349,3.502,.387),p(.41,3.54,.377),.05,0x4e4a41);
  carving(m,...p(.398,3.522,.385),.039,.037,.031,stone,5);
  carving(m,...p(.384,3.52,.407),.027,.025,.024,0x544d3e,4);
  m.beam(p(.339,3.542,.381),p(.479,3.607,.358),.037,stone);
  m.beam(p(.274,3.388,.379),p(.177,3.434,.37),.041,shadow);
  m.beam(p(.474,3.47,.357),p(.596,3.441,.346),.047,stone);
  m.beam(p(.433,3.54,.285),p(.5,3.649,.265),.054,stone,5);
  m.beam(p(.5,3.649,.265),p(.594,3.664,.224),.053,ash,5);
  m.beam(p(.368,3.541,.333),p(.394,3.64,.301),.049,stone);
  m.beam(p(.217,3.46,.369),p(.218,3.551,.341),.051,stone);
  m.beam(p(.33,3.42,.34),p(.204,3.338,.399),.05,ash);
}

function monument(m) {
  tortoise(m);
  // The undecorated shaft follows the recorded 2.08 by 1.01 by 0.21 m.
  const shaft=(s,y,t)=>[s*.505,y,t*.105];
  for(const t of signs){
    const side=(s,y)=>shaft(t*s,y,t);
    finish(m,[side(-1,.996),side(1,.996),side(1,3.076),side(-1,3.076)],'inscription',pale);
    finish(m,[shaft(t,.996,t),shaft(t,.996,-t),shaft(t,3.076,-t),shaft(t,3.076,t)],'granite',stone,.956);
  }
  m.rect(0,0,1.035,.245,3.34,1);
  course(m,[[3.075,.595,.194,.046],[3.147,.71,.324,.059],[3.23,.739,.352,.068]],ash,'moss');
  course(m,[[3.191,.686,.309,.085],[3.335,.681,.279,.099],[3.407,.582,.214,.082]],shadow,'cloud');
  carving(m,0,3.406,0,.251,.225,.324,shadow,m.near?10:6);
  carving(m,0,3.568,.024,.136,.132,.204,ash,m.near?7:4);
  for(const s of signs){
    for(const t of signs)dragon(m,s,t);
    if(m.near){
      m.beam([s*.1,3.5,.272],[s*.118,3.331,.351],.066,stone,5);
      m.beam([s*.118,3.331,.351],[s*.183,3.296,.345],.072,ash);
      m.beam([s*.614,3.268,.191],[s*.672,3.39,.076],.094,ash);
      m.beam([s*.672,3.39,.076],[s*.628,3.524,.021],.091,ash);
    }
  }
  if(m.near){
    m.box(0,-.294,.19,.137,3.201,3.614,shadow);
    art(m,[.082,3.227,-.379],[-.082,3.227,-.379],[-.082,3.591,-.379],[.082,3.591,-.379],'title');
  }
  m.rect(0,0,1.452,.781,3.7,3.07);
}

// Four low earth risers give access to the grassy shoulder on the west.
function shoulder(m,x,z,s,width,run,count) {
  const depth=run/count;
  for(let i=0;i<count;i++){
    const y=.14*(i+1),u=x+s*(i+.5)*depth;
    landing(m,u,z,depth,width,y,'sand',-.082);
    if(!m.near)continue;
    for(let j=0;j<3;j++){
      const v=z+width*(j-1)/3;
      const rim=(a,h,q)=>[u-s*(depth*.5+q),y+h,v+width*a/3];
      const h=-.071+.031*cos(i*2+j);
      art(m,rim(-.46,-.14,.04),rim(.481,-.14,.04),rim(.43,h,.023),rim(-.42,h,.023),
        j%2?'moss':'soil',tint(0xfffcf1,.91+.041*sin(i+j*.84)));
    }
  }
}

export function oryong(m) {
  landing(m,0,.04,23.12,20.24);
  trail(m,[[2.38,10.1],[2.04,8.65],[1.098,6.4],[.12,4.23],[-.066,2.71]],2.15);
  trail(m,[[-.143,2.87],[-1.98,2.441],[-2.684,1.215],[-2.85,-.81],[-2.28,-2.44],
    [-.25,-3.11],[1.946,-2.73],[2.711,-1.42],[2.875,.64],[2.097,2.27],[.071,2.895]],1.476,.04);
  trail(m,[[-2.921,-.467],[-4.584,-.516]],1.839,.02);
  shoulder(m,-4.58,-.515,-1,3.246,1.84,4);
  landing(m,-8.2,-.516,3.56,4.276,.56,'green',-.099);
  monument(m);
  for(const [x,z,w,d,h,key] of [
    [-8.785,-3.654,5.17,2.941,1.228,'straw'],[-7.947,2.86,5.94,2.68,.964,'green'],
    [-10.726,-.729,2.293,5.713,1.534,'green'],[-1.445,-8.711,4.041,1.9,.809,'straw'],
    [1.728,-9.316,4.881,2.618,1.374,'green'],[6.546,-9.172,5.745,2.744,1.079,'straw'],
    [10.72,2.531,2.974,6.374,.926,'straw'],[9.571,7.401,3.94,4.128,.759,'green'],
    [-2.497,9.194,4.85,2.183,.547,'straw'],[-9.364,-8.615,4.871,3.69,1.472,'green']
  ]){
    knoll(m,x,z,0,w,d,h,x,key,olive);
    field(m,x,z,w*.51,d*.51,9,h*.26);
  }
  for(const [x,z,w,d,h] of [
    [3.986,-8.431,2.633,2.221,1.537],[-10.042,-2.657,1.879,1.481,1.472],
    [-5.746,-2.845,1.346,1.065,.529],[-6.408,1.986,1.486,1.034,.67],
    [8.186,7.516,1.086,1.547,.673],[9.912,-.52,1.979,2.765,1.061],
    [-10.468,5.354,2.421,1.783,1.226],[-9.909,6.712,1.363,1.141,.589]
  ])knoll(m,x,z,0,w,d,h,z,'moss',ash);
  pine(m,3.712,-7.64,5.778,.58);
  pine(m,-10.19,-5.748,6.062,-.925);
  pine(m,10.115,1.193,4.98,.49);
  verge(m,11.56,10.12,.04);
  if(!m.near)return;
  for(const [x,z,w,d] of [[-8.56,5.4,2.41,1.45],[-10.42,-6.3,1.735,3.273],[7.1,8.135,1.081,1.411],
    [-1.468,6.881,.942,1.356],[-2.786,-5.953,2.313,1.288],[5.229,-6.981,2.956,.92],[8.961,2,1.116,3.103],
    [-4.99,2.139,1.977,.865],[-4.876,-2.763,1.856,.9]])field(m,x,z,w,d,12);
  // Short dry stems round the foot of the turtle echo the hillside photograph.
  for(let i=0;i<35;i++){
    const a=TAU*i/35,r=1.087+.19*cos(i*3.61)**2;
    if(sin(a)>.81)continue;
    grass(m,r*cos(a),.141+1.46*r*sin(a),.018,.231+.19*cos(i*2.1)**2,i%2?dry:olive);
  }
}

// Jaan Gate. The crown is a surviving stone barrel, with grass rather than
// timber works on top. The irregular apron and reverse courses are inferred.
function ashlar(m,q,normal,key,gain,id) {
  if(!m.near){
    m.face(...q,tint(key==='moss'?ash:stone,gain));
    return;
  }
  const nick=.018+.041*sin(id*4.31)**2;
  const sample=(u,v,j)=>{
    const p=mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
    const e=.031+.025*cos(id*3.78+j)**2;
    return p.map((a,i)=>a+e*normal[i]);
  };
  const nudge=key==='moss'?.058:.021;
  const face=[sample(nick,.064+nudge*cos(id),0),sample(.969,.068+nudge*sin(id+1),1),
    sample(1-nick,.939+nudge*cos(id*1.458),2),sample(.051,.933+nudge*sin(id*2.36),3)];
  const k=.105+.096*sin(3.78*id);
  art(m,...face,key,tint(0xfffef1,gain),k,.092,1-k/2,.994);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(q[i],q[j],face[j],face[i],tint(i===2?ash:shadow,gain));
  }
}

function barrel(m) {
  const r=1.36,R=1.883,h=2.04,D=2.26,n=9;
  const arc=(i,k,z)=>[k*cos(PI*i/n),h+k*sin(PI*i/n),z];
  const edge=i=>R+.037*cos(i*4.82)**2;
  const rim=[[2.76,h],[2.76,3.156],[2.76,4.468],[1.611,4.423],[.56,4.392],
    [-.579,4.284],[-1.617,4.233],[-2.76,4.064],[-2.76,3.121],[-2.76,h]];
  const outer=(i,t)=>[...rim[i],t*D];
  for(let i=0;i<n;i++){
    for(const t of signs){
      const p=j=>arc(j,r,t*D),s=j=>arc(j,edge(j),t*D);
      const f=outer(i,t),b=outer(i+1,t);
      ashlar(m,[p(i),p(i+1),s(i+1),s(i)],[0,0,t],'granite',.94+.052*cos(i*3.686+t),18+i);
      const divisions=m.near&&i!==4?2:1;
      for(let j=0;j<divisions;j++){
        const a=mix(s(i),f,j/divisions),c=mix(s(i+1),b,j/divisions);
        const d=mix(s(i+1),b,(j+1)/divisions),e=mix(s(i),f,(j+1)/divisions);
        ashlar(m,[a,c,d,e],[0,0,t],(j+i)%3?'granite':'moss',.826+.077*sin(i*4.1+j*2-t),j*21+i);
      }
    }
    const count=m.near?6:1;
    for(let j=0;j<count;j++){
      const left=D*(2*j/count-1),right=D*(2*(j+1)/count-1);
      const q=[arc(i,r,left),arc(i+1,r,left),arc(i+1,r,right),arc(i,r,right)];
      const theta=PI*(i+.5)/n;
      const shade=m.near?.44+.343*abs((left+right)/(2*D))+.066*sin(i*2.79+j):.69;
      ashlar(m,q,[-cos(theta),-sin(theta),0],'granite',shade,i+j*13);
    }
    if(i<2||i>6)continue;
    const top=(j,t)=>{
      const [x,y,z]=outer(j,t);
      return [x,y+.266+.087*sin(j+t),z*.922];
    };
    for(const t of signs){
      finish(m,[outer(i,t),outer(i+1,t),top(i+1,t),top(i,t)],'soil',earth);
      if(!m.near)continue;
      for(let j=0;j<4;j++){
        const [x,y,z]=mix(top(i,t),top(i+1,t),(j+.18)/4);
        grass(m,x,z,y-.073,.278+.19*cos(j+3*i)**2,j===1?olive:dry);
      }
    }
    finish(m,[top(i,1),top(i+1,1),top(i+1,-1),top(i,-1)],'green',olive);
  }
  const y=[-.365,.479,1.011,1.497,h];
  for(const s of signs){
    for(const t of signs)for(let i=0;i<4;i++){
      const k=(i+(s>0?1:0))%2===0?2.16:2.284;
      for(const [a,b] of [[r,k],[k,2.76]]){
        const p=(u,j)=>[u*s,y[j],t*D];
        ashlar(m,[p(a,i),p(b,i),p(b,i+1),p(a,i+1)],[0,0,t],
          b===k?'granite':'moss',.892+.094*sin(i+t*1.56-4*s),4*i+t);
      }
    }
    for(let i=0;i<4;i++){
      const count=m.near?5:1;
      const p=(j,k)=>[s*r,y[k],D*(2*j/count-1)];
      for(let j=0;j<count;j++){
        const g=m.near?.481+.371*abs(1-(2*j+1)/count)+.045*cos(1.46*i+2*j):.694;
        ashlar(m,[p(j,i),p(j+1,i),p(j+1,i+1),p(j,i+1)],[-s,0,0],'granite',g,i*11+j);
      }
    }
    m.rect(s*2.043,0,1.477,2*D+.09,4.632);
  }
  m.rect(0,0,2*r,2*D+.094,4.72,2.319);
}

// Each inferred profile gives a local offset, the centre and half depth of
// the wall, and the height of the highest intact course at that point.
function flank(m,s,stations) {
  const pt=(k,t,v)=>{
    const [x,z,w,h]=stations[k];
    const taper=k===0?1:1+.136*(1-v);
    return [s*x,-.365+(.365+h)*v,z+t*w*taper];
  };
  const top=(i,t)=>{
    const [x,y,z]=pt(i,t,1);
    if(i===0){
      const j=s<0?7:2;
      return [x,y+.266+.087*sin(j+t),z*.922];
    }
    return [x,y+.196+.182*sin(i*3.04+s+t)**2,z*.937];
  };
  for(let i=0;i<stations.length-1;i++){
    const [x,,,h]=stations[i],[u,,,y]=stations[i+1];
    const rows=m.near?max(2,Math.round((h+y+1)/(s<0?.615:.775))):1;
    const n=m.near?max(1,Math.ceil((u-x)/.933)):1;
    for(const t of signs){
      for(let j=0;j<rows;j++){
        const count=n+(m.near&&(i+3*j+t)%5===0?1:0);
        const tile=(k,r)=>{
          const shift=k===0||k===count?0:.218*sin(t*3.741+j*3.183+2*i+3.7*k);
          const fraction=index=>(r+(r===0||r===rows?0:.136*sin(5*index+3.631*r+2.94*s)))/rows;
          return mix(pt(i,t,fraction(i)),pt(i+1,t,fraction(i+1)),(k+shift)/count);
        };
        for(let k=0;k<count;k++){
          const id=i*71+j*9+k+t*13;
          const f=sin(id*42.764+sin(id*4.776)*41),shade=.838+.084*f;
          ashlar(m,[tile(k,j),tile(k+1,j),tile(k+1,j+1),tile(k,j+1)],
            [0,0,t],f<.4||j===0?'moss':'granite',shade,id);
        }
      }
      finish(m,[pt(i,t,1),pt(i+1,t,1),top(i+1,t),top(i,t)],'soil',earth,.908);
      if(!m.near)continue;
      for(let j=0;j<2*n;j++){
        const [a,b,c]=mix(top(i,t),top(i+1,t),(j+.32)/(2*n));
        grass(m,a,c,b-.033,.28+.235*cos(a*2.81)**2,j%3?dry:olive);
        if(j%2===0)grass(m,a+.069,c+(.061+.028*cos(c))*t,b-.117,.318,olive);
      }
    }
    finish(m,[top(i,1),top(i+1,1),top(i+1,-1),top(i,-1)],i%2?'straw':'green',olive,.913);
    m.block([pt(i,-1,0),pt(i+1,-1,0),pt(i+1,1,0),pt(i,1,0)].map(([a,,c])=>[a,c]),max(h,y)+.25);
  }
  const e=stations.length-1;
  finish(m,[pt(e,-1,0),pt(e,1,0),pt(e,1,1),pt(e,-1,1)],'moss',ash,.77);
  finish(m,[pt(e,-1,1),pt(e,1,1),top(e,1),top(e,-1)],'soil',earth);
}

function sapling(m,x,z,y,h,a) {
  m.frame(x,z,a,()=>{
    const p=(u,v,w)=>[u*h,y+v*h,w*h];
    const joints=[p(0,-.2,0),p(-.054,.324,.014),p(.037,.621,.067),p(.061,.812,-.021)];
    oval(m,0,0,.024*h,.024*h,y+h*.486,6);
    if(!m.near){
      m.beam(joints[0],joints[2],.033*h,wood,4);
      for(const t of signs){
        const limb=p(t*.179,.768,.078);
        m.beam(joints[2],p(t*.178,.994,.01),.017*h,wood,4);
        m.beam(joints[1],limb,.013*h,wood,4);
        m.beam(limb,p(t*.302,.832,.169),.009*h,wood,4);
      }
      return;
    }
    for(let i=0;i<3;i++)m.beam(joints[i],joints[i+1],(.036-.009*i)*h,wood,5);
    for(let j=0;j<13;j++){
      const q=j*2.4,t=.481+.039*j,r=(.309-.011*j)*(.83+.17*cos(j));
      const root=j<3?joints[1]:j<8?joints[2]:joints[3];
      const branch=p(.046+r*cos(q),t,.051+r*sin(q)),elbow=mix(root,branch,.574);
      elbow[1]-=.041*h;
      m.beam(root,elbow,h*(.0165-.00065*j),wood,4);
      m.beam(elbow,branch,.042,wood,4);
      for(const s of signs){
        const u=mix(elbow,branch,.46);
        const v=p(.031+r*cos(q+s*.341),t+.065,.056+r*sin(q+s*.429));
        m.tri(u,[u[0]+.044,u[1]-.024,u[2]-.043],v,wood);
      }
    }
  });
}

// The front path drops along the outside of the descending wall. The gate
// and the higher shoulder beside it are reached directly from either side.
export function pukchang(m) {
  landing(m,0,-1.034,23.76,19.668,0,'green');
  trail(m,[[-.739,8.739],[-.384,6.571],[-.031,4.147],[.011,2.413],[-.009,1.393],[0,-.034],
    [.019,-1.358],[.026,-2.427],[.133,-4.291],[.74,-6.712],[1.629,-8.096],[2.031,-10.777]],2.634,.02,true);
  trail(m,[[-11.671,5.169],[-9.63,5.297],[-6.877,5.672],[-3.941,5.574],
    [-1.35,5.515],[.963,5.186],[3.16,5.137],[5.782,5.124]],1.976,.04);
  shoulder(m,5.812,5.124,1,2.989,2.18,5);
  landing(m,9.787,5.124,3.59,3.454,.7,'straw',-.096);
  barrel(m);
  flank(m,-1,[[2.76,0,2.26,4.064],[3.416,-.116,2.138,3.804],[4.623,-.169,1.994,2.729],
    [6.064,-.483,1.823,2.276],[8.371,-.629,1.514,1.618],[10.741,-.204,1.415,1.228],
    [12.615,.041,1.22,.814],[14.1,.123,1.05,.316]]);
  flank(m,1,[[2.76,0,2.26,4.468],[3.236,-.36,2.004,4.535],[4.345,-.642,1.86,3.173],
    [6.031,-.855,1.605,2.859],[8.451,-1.029,1.647,2.527],[10.326,-.94,1.584,2.024],
    [12.747,-.773,1.497,1.778],[14.429,-.697,1.278,1.093]]);
  for(const [x,z,w,d,h,key] of [
    [3.693,2.065,2.249,2.513,.792,'soil'],[4.629,1.259,3.266,2.974,2.025,'green'],
    [6.283,1.551,3.726,3.517,1.886,'straw'],[8.467,1.08,4.445,4.107,2.508,'green'],
    [10.286,1.424,4.033,4.157,2.092,'straw'],[11.986,4.013,1.226,5.728,1.723,'green'],
    [9.283,7.049,5.224,1.583,1.188,'straw'],[-8.697,-2.156,4.074,2.634,1.318,'straw'],
    [-9.77,2.583,4.072,2.937,1.173,'green'],[-6.473,2.056,2.998,2.339,.804,'straw'],
    [9.632,-3.556,3.289,2.786,1.286,'green'],[11.262,-7.143,2.347,4.073,1.964,'straw']
  ]){
    knoll(m,x,z,0,w,d,h,x,key,olive);
    field(m,x,z,w*.46,d*.49,6,h*.29);
  }
  for(const [x,z,w,d,h] of [
    [-3.074,2.356,1.171,1.485,.779],[-4.131,2.167,1.381,1.294,.437],
    [-8.749,2.862,1.997,1.768,.725],[2.986,2.966,.94,1.151,.462],[4.042,2.712,1.494,1.625,1.102],
    [6.519,2.957,1.311,1.372,.993],[7.767,2.799,1.861,1.426,1.332],
    [9.258,-4.414,2.068,1.385,1.194],[-10.892,-8.514,1.731,1.472,1.166]
  ])knoll(m,x,z,0,w,d,h,z,'moss',ash);
  sapling(m,-8.488,-2.587,.779,5.856,.157);
  sapling(m,-11.174,-.784,.716,4.666,-1.663);
  pine(m,9.621,-3.584,6.373,.331,.761);
  verge(m,11.88,9.834,-1.034);
  if(!m.near)return;
  for(const [x,z,w,d] of [[-4.361,2.877,1.645,.823],[-8.146,2.172,2.826,.983],
    [3.811,2.752,1.055,.736],[10.303,-5.021,1.622,.912],[6.341,-3.035,1.887,.555],
    [-10.287,-6.872,.791,2.996],[5.24,7.452,1.568,1.061],[-1.783,-8.984,1.461,.77]]){
    field(m,x,z,w,d,13);
  }
  for(let i=0;i<34;i++){
    const a=i*2.4;
    const s=i%2?-1:1;
    grass(m,s*(1.346+.11*sin(a)),2.41*s+.122*cos(a),0,.23+.137*cos(i*4.16)**2,i%2?olive:dry);
  }
}
