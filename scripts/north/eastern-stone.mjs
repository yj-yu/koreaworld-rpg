// Two sites in separate valleys of Kosong. The figures, boulders, water and
// trees are original geometry. The published dimensions set the scale. The
// faces obscured by vegetation and the details of the paths are estimates.
import { TEX, TAU, PI, sin, cos, min, max, abs, hypot, mix, tint } from './model-kit.mjs';

const cell=TEX.ryomyong;
const both=[-1,1], list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const clamp=x=>min(1,max(0,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const noise=k=>sin(413.1*sin(k*14.127+2.11)+k*7.3);
const up=([x,y,z],d)=>[x,y+d,z];
const offset=([x,y,z],u,h,v)=>[x+u,y+h,z+v];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const granite=patch(138,4,114,111), patina=patch(197,190,54,61);
const gravel=patch(4,216,124,35), pool=patch(197,123,54,60);
const jet=[cell,139,123,50,129];
const face=(m,a,b,c,d,tone,p=granite)=>m.face(a,b,c,d,tone,cell,p);
const tri=(m,a,b,c,tone,p=granite)=>m.tri(a,b,c,tone,cell,p);
const blend=(x,y,t)=>((lerp(x>>16,y>>16,t)+.5)<<16)|
  ((lerp(x>>8&255,y>>8&255,t)+.5)<<8)|(lerp(x&255,y&255,t)+.5)|0;

// The Academy records a 4.50 m figure carved without a lotus pedestal.
// The halo, cheeks, robes, hands and toes are part of the same continuous
// surface as the rock. Heights in these sections start at the soles.
const habit=[
  [.06,.16,.10],[.12,.86,.14],[.24,.86,.17],[.56,.78,.18],
  [.83,.63,.19],[1.36,.55,.2],[1.83,.53,.23],[2.34,.56,.26],
  [2.8,.65,.24],[3.19,.79,.23],[3.42,.77,.19],[3.55,.62,.16],
  [3.66,.32,.12],[3.72,.08,.07]
];
const cheek=[
  [3.655,.11,.193],[3.7,.2,.223],[3.77,.255,.263],[3.89,.279,.296],
  [4.03,.293,.301],[4.19,.28,.304],[4.29,.274,.278],[4.36,.202,.219],
  [4.39,.133,.195],[4.47,.097,.156],[4.5,.048,.084]
];
const leftSleeve=[
  [.55,.88,.068],[.63,.86,.207],[.78,.79,.276],[1.01,.718,.238],
  [1.37,.692,.203],[1.92,.68,.17],[2.22,.724,.179],
  [2.58,.697,.18],[3.07,.57,.253],[3.39,.54,.19],[3.51,.52,.085]
];
const raisedSleeve=[
  [.49,1.07,.04],[.54,.949,.229],[.65,.837,.331],[.83,.79,.279],
  [1.03,.757,.225],[1.58,.702,.215],[2.14,.733,.211],
  [2.43,.766,.229],[2.73,.706,.252],[2.99,.698,.235],
  [3.21,.624,.22],[3.48,.54,.117],[3.55,.489,.06]
];
function profile(a,y) {
  if(y<a[0][0])return;
  for(let i=1;i<a.length;i++){
    const [h,w,d]=a[i];
    if(h<y)continue;
    const [l,x,b]=a[i-1],t=(y-l)/(h-l);
    return [lerp(x,w,t),lerp(b,d,t)];
  }
}
const cap=x=>Math.sqrt(max(0,1-x*x));
const oval=(x,y,w,h)=>Math.sqrt(max(0,1-(x/w)**2-(y/h)**2));
const skirt=[
  [2.98,.28],[2.85,.39],[2.54,.54],[2.33,.61],[2.1,.59],
  [1.83,.59],[1.54,.59],[1.25,.59],[.96,.59],[.68,.57]
];

function relief(x,y) {
  const a=abs(x),r=hypot(x-.018,y-4.016);
  let h=r<.78?.029*clamp((.78-r)*26):0;
  let light=.91;
  const cut=(d,w=.04,depth=.025)=>{
    const q=d/w;
    if(q< -1.18||q>2.3)return;
    const crease=max(0,1-abs(q));
    const rim=max(0,1-abs(q-1.07)*.91);
    h+=depth*(.73*rim-.79*crease);
    light+=.049*rim-.139*crease;
  };
  if(y>3.54&&r>.62)cut(.765-r,.042,.021);
  if(y<.18){
    const foot=oval(a-.292,y-.082,.239,.083);
    if(foot>0){
      h=.116*foot+.015;
      light=1;
      if(y<.101&&a<.51&&a>.127)cut((a+.01)%.091-.042,.021,.017);
    }
  }
  const shape=profile(habit,y);
  if(shape&&a<shape[0]){
    const [w,d]=shape,f=abs(x/w);
    const edge=Math.sqrt(max(0,1-f**4));
    h=max(h,d*edge);
    light=.84+.167*edge;
    if(y<.94){
      h+=.019*cos(28*x+sin(6*x)-2*y)*edge;
      if(y<.232)cut(y-.134-.028*cos(13*x),.039);
    }
    for(const [low,b] of skirt){
      const u=(x-.032)/(b*.7);
      if(y<low-.09||y>low+.79||abs(u)>1.41)continue;
      const k=max(0,abs(u)-.62);
      const t=y-low-b*(u*u*.327+u*.084+k*k*(u<0?.56:1.14));
      cut(t,.028+.022*abs(u),(.022+.004*low)*clamp((1.38-abs(u))*2.3));
    }
    if(y>2.5){
      cut(x-.421-.276*(y-2.82),.045);
      cut(x-.484-.207*(y-2.71),.04);
      if(y>3.03)cut(y-3.36-.67*(x-.024)**2,.048,.023);
    }
  }
  for(const s of both){
    const p=profile(s===1?leftSleeve:raisedSleeve,y);
    if(!p)continue;
    const [u,w]=p,b=(s*x-u)/w;
    if(abs(b)>1)continue;
    const roll=cap(b),fold=.168*roll+.019*cos(6.3*b+.67*y)*roll;
    h=max(h,fold+clamp(2*(y-.6))*.068*roll);
    light=.856+.111*roll;
    if(y<(s===1?1.91:2.58)){
      cut((b+.57)*w,.031,.031);
      cut((b-.27)*w,.029,.023);
      if(y<1.1)cut(y-(s===1?.68:.58)-.28*(1-b)**2,.04);
    }
  }
  // In the front view, the raised hand is on the viewer's left.
  if(x<-.17&&y>2.29&&y<3.5){
    const t=clamp((y-2.51)*1.76),u=x+.661-t*.266;
    const sleeve=cap(u/.178)*cap((y-2.8)/.351);
    if(sleeve>0)h=max(h,.195+.142*sleeve);
    const palm=oval(x+.413,y-3.151,.133,.212);
    if(palm>0){h=max(h,.296+.096*palm);light=1.017}
    if(y>3.187&&x>-.54&&x<-.296){
      for(let i=0;i<4;i++){
        const f=oval(x+.503-.055*i+.021*sin(21*y),y-3.259,.04,.11-.018*abs(i-1));
        if(f)h=max(h,.332+.055*f);
      }
    }
    const thumb=oval(x+.31-(y-3.17)*.3,y-3.161,.059,.11);
    if(thumb)h=max(h,.338+.063*thumb);
    if(y<3&&abs(u)<.18)cut(u+.08,.032);
  }
  if(y>1.54&&y<2.59&&x>.418){
    const u=x-.736,v=y-2.016,d=hypot(u,v);
    if(v>=0&&d<.315){
      cut(d-.182,.034,.039);
      cut(d-.259,.029);
    }
    const palm=oval(u-(y-2)*.09,y-1.969,.123,.185);
    if(palm)h=max(h,.254+.092*palm);
    if(y<1.96&&y>1.73)for(let i=0;i<4;i++){
      const f=oval(u+.075-i*.05+.028*sin(22*y),y-1.84,.036,.119-.023*abs(1-i));
      if(f)h=max(h,.261+.048*f);
    }
  }
  // Large earlobes, low crown and broad nose carved on a short neck.
  if(y>3.55&&a<.46){
    const p=profile(cheek,y);
    const ear=oval(a-.322-(y-4)*.046,y-4.023,.072,.221);
    if(ear){
      h=max(h,.109+.136*ear);
      cut(hypot(a-.342,(y-4.06)*.31)-.03,.019,.029);
    }
    if(p&&a<=p[0]){
      const [w,d]=p,q=Math.sqrt(max(0,1-(x/w)**4));
      h=max(h,.078+(d-.032)*q);
      light=.866+.162*q;
      h+=.027*oval(a-.172,y-3.954,.103,.098);
      h+=.032*oval(x,y-3.782,.171,.088);
      if(y>4.19){
        cut(y-4.323+.86*x*x,.024,.032);
        if(y>4.332-.86*x*x)light*=.83;
      }
      if(a>.044&&a<.26){
        const t=(a-.147)*10;
        cut(y-4.223+.046*t*t,.022,.018);
        const v=y-4.086+.019*t*t-.012*t;
        if(a<.229){
          h+=.012*oval(a-.135,y-4.117,.089,.046);
          cut(v,.019,.017);
        }
      }
      h+=.076*oval(x,y-4.054,.047,.153);
      h+=.046*oval(x,y-3.975,.092,.044);
      if(a<.113){
        h+=.022*oval(x,y-3.84,.108,.053);
        cut(y-3.827-.012*cos(x*48)-.036*(a/.117)**2,.021,.009);
      }
    }
  }
  return [h,light];
}

// Use a fine lattice at the eyes and hands. Its nodes are no closer than
// one step of the packed grid. Coarser rows continue into the uncut stone.
function carvedPanel(m) {
  const xs=[0],ys=[0];
  for(let i=0;i<74;){
    i=min(74,i+(m.near?(i<20?1:i<54?2:4):i<18?9:19));
    xs.push(i/50);xs.unshift(-i/50);
  }
  for(let i=0;i<242;){
    i=min(242,i+(m.near?(i>=182&&i<=225?1:2):i<180?20:13));
    ys.push(i/50);
  }
  const rows=ys.map(y=>xs.map(x=>{
    const [h,light]=relief(x,y);
    const edge=clamp((abs(x)-1.19+.16*sin(.92*y))*2.15);
    const left=min(0,x+.76)*clamp((y-1.54)/1.98);
    const rim=.71*cos(1.75*x+.76*y)+.26*sin(y*5.1-2.31*x)+.21*sin(y*8.21+6.51*x);
    const z=.936+.042*cos(1.3*x+.38*y)+.018*sin(y*1.92-1.2*x)+h+edge*.189*rim;
    const X=x+edge*(.073*sin(3.61*y)+.023*sin(8.12*y));
    const Y=y+.42+left*.496+clamp(y-4.13)*.168*max(0,x);
    return {p:[X,Y,z],c:tint(0xbababa,light+edge*(.084*rim-.024)),st:uv(67+x*126/2.96,208-y*204/4.84)};
  }));
  for(let j=1;j<rows.length;j++)for(let i=1;i<xs.length;i++){
    const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i],d=rows[j][i-1];
    const diag=abs(a.p[2]-c.p[2])<abs(b.p[2]-d.p[2]);
    for(const v of diag?[a,b,c,c,d,a]:[a,b,d,d,b,c])m.vertex(v.p,v.c,cell,v.st);
  }
  return rows;
}

// Join the dense face to the irregular cleft and the unworked back without
// extending the face's resolution to the rest of the boulder.
function seam(m,a,b,color,texture=granite) {
  const u=a.length-1,v=b.length-1;
  const at=(q,t)=>mix(mix(texture[0],texture[1],q),mix(texture[3],texture[2],q),t);
  for(let i=0,j=0;i<u||j<v;){
    if((i+1)*v<=(j+1)*u){
      tri(m,a[i],a[i+1],b[j],color,[at(i/u,0),at((i+1)/u,0),at(j/v,1)]);
      i++;
    }else{
      tri(m,a[i],b[j+1],b[j],color,[at(i/u,0),at((j+1)/v,1),at(j/v,1)]);
      j++;
    }
  }
}

function standingStone(m) {
  const panel=carvedPanel(m);
  const ends=m.near?[0,.38,.74,1.36,1.7,1.91,2.06,2.26,2.94,3.48,3.86,4.28,4.61,4.84]:[0,.79,1.92,3.6,4.84];
  const shell=ends.map((y,j)=>{
    const q=y/4.84,bend=sin(PI*q),ledge=y>=1.9&&y<2.25?-.135:0;
    const wall=s=>{
      const sag=y>3.38?(y-3.38)*(s<0?-.388:.117):0;
      const edge=1.832+.19*bend+ledge+.048*noise(j+s)+.066*s;
      const u=y+.42+sag,x=s*(edge+.041*sin(2.1*y));
      return [
        [s*(1.607+.027*noise(5*j+s)),u+.049*sin(y*6+s),.799+.072*noise(j+1+s)],
        [s*edge,u+.092*noise(j+4*s),.736+.089*noise(j+s)],
        [x+s*.173,u+.097*sin(3*y+1),.441+.09*noise(3*j+4*s)],
        [x+s*.341,u+.102*noise(j-8*s),-.336+.094*noise(j+4*s)],
        [x+s*.188,u-.056+.077*sin(3*y+s*2),-1.83+.12*noise(j-4*s)],
        [s*(edge-.328),u-.114+.114*noise(j+8*s),-2.352+.134*noise(j+7*s)]
      ];
    };
    return [...wall(-1),[.01+.12*noise(j),y+.333,-2.637-.19*bend],...wall(1).reverse()];
  });
  for(const [i,k] of [[0,0],[-1,-1]]){
    const edge=panel.map(r=>r.at(i).p);
    seam(m,edge,shell.map(r=>r.at(k)),0xaaa89e);
  }
  for(let j=1;j<shell.length;j++)for(let i=1;i<shell[j].length;i++){
    const a=shell[j-1],b=shell[j],q=noise(j+31*i);
    const c=tint(i<4||i>8?0xa39d95:0x797770,.981+.035*q+.029*sin(i));
    const p=ends[j]<1.9||i<3||i>10?granite:patina;
    face(m,a[i-1],a[i],b[i],b[i-1],c,p);
  }
  const row=shell.at(-1),base=shell[0],foot=panel[0].map(v=>v.p);
  const ridge=[row[0],[-1.166,5.164,.854],[-.632,5.381,.878],[.06,5.513,.808],[.79,5.647,.853],row.at(-1)];
  seam(m,panel.at(-1).map(v=>v.p),ridge,0xbcb6ac);
  const crest=[.39,5.711,-.484],lip=[[-1.865,.32,.79],[-.69,.346,.91],[.332,.356,.876],[1.82,.313,.82]];
  for(const curve of [ridge,row])for(let i=1;i<curve.length;i++){
    tri(m,curve[i-1],curve[i],crest,tint(0xaaa69b,.953+.086*noise(i+11)));
  }
  seam(m,foot,lip,0xb7b19e);
  const under=[...base,...lip.slice().reverse()];
  for(let i=0;i<under.length;i++){
    const a=under[i],b=under[(i+1)%under.length];
    const sink=([x,,z])=>[x*.856,-.64,z*.839-.18];
    face(m,a,b,sink(b),sink(a),0x9d9481,patina);
  }
  if(m.near){
    for(const s of both){
      const k=s<0?0:row.length-1;
      for(let i=1;i<shell.length;i++){
        const a=shell[i-1][k],b=shell[i][k],p=shell[i][k-s];
        const stop=mix(b,p,.49+.21*noise(i+s));
        tri(m,offset(a,0,0,.047),offset(b,0,0,.056),offset(stop,0,0,.034),
          i%4===0?0x8c8c7c:0xc8c5b6,patina);
      }
    }
    m.block([[-2.28,-1.634],[-1.46,-2.43],[0,-2.69],[1.68,-2.406],[2.38,-1.43],
      [2.41,.237],[1.55,1.084],[.03,1.31],[-1.55,1.084],[-2.27,.409]],5.79);
  }
}

// Granite slabs, each with a separate break at the weathered upper edge.
function slab(m,x,y,z,rx,rz,h,k,solid=false,tone=0xb9b29f) {
  const n=m.near?5+k%4:rx>3?4:5;
  const ring=(r,l,w,s)=>list(n,i=>{
    const a=k+TAU*i/n,f=r*(1+.116*noise(k+3*i)),t=sin(a+.82*k);
    return [x+rx*(w+f*cos(a)),y+h*(l+s*t+.065*noise(i+k)),z+rz*(f*sin(a)-w*.35)];
  });
  const skew=.145*noise(k+41),slope=.24*noise(k+17);
  const bed=ring(1,-.86,-.017,.074),edge=ring(.95,.28+.13*noise(k+19),.037,.214);
  const lid=ring(.619+.167*noise(k+113),.766+.048*noise(k+92),skew,slope);
  for(let i=0;i<n;i++){
    const j=(i+1)%n,c=tint(tone,1+.072*noise(k+i));
    if(m.near)face(m,bed[i],bed[j],edge[j],edge[i],tint(c,.781),k%3===1?patina:granite);
    const r=m.near?edge:bed;
    face(m,r[i],r[j],lid[j],lid[i],tint(c,.881));
    tri(m,lid[i],lid[j],[x+rx*skew,y+h,z-rz*.08],i%4===1&&k%3===1?0x85805b:c);
  }
  if(m.near&&solid){
    m.block(list(7,i=>[x+.891*rx*cos(k+i*TAU/7),z+.891*rz*sin(k+i*TAU/7)]),y+.929*h);
  }
}

// Lean pines keep their silhouette in winter. The broad leaves are batched
// after the exposed branches in both levels of detail.
function crown(m,p,w,h,k,c,dense) {
  const n=m.near?(dense?8:5):3;
  const edge=list(n,i=>{
    const a=TAU*i/n+k,r=w*(1+.226*noise(k+i*7));
    return offset(p,r*cos(a),.23*h*noise(i*3+k),r*.93*sin(a));
  });
  const tip=offset(p,.155*w,h,-.124*w),base=offset(p,-.153*w,-.516*h,.079*w);
  const shoulder=dense?edge.map((v,i)=>up(mix(v,tip,.327),h*(.295+.175*noise(i+1.9*k)))):edge;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,t=tint(c,.97+.124*noise(i+k));
    m.tri(edge[i],edge[j],base,tint(t,.72));
    if(dense)m.face(edge[i],edge[j],shoulder[j],shoulder[i],t);
    m.tri(shoulder[i],shoulder[j],tip,tint(t,1.186));
  }
}

function tree(m,x,y,z,h,k,pine,lean=0,rich=false,solid=false) {
  const bark=k%2?0x51432e:0x654c3e;
  const root=[x,y-.211*h,z],elbow=[x+lean*.31,y+h*.409,z+.074*h*noise(k)],top=[x+lean,y+h*.909,z-.038*h];
  const r=h*(rich?.025:.021);
  if(m.near&&solid)m.rect(x,z,1.95*r,1.95*r,y+.32*h);
  const green=[0x31582e,0x344d38,0x405d3d,0x385837,0x426142];
  const ochre=[0x748549,0x568243,0x667933,0x8a8739,0x426330,0x60803e,0x877a39,0x4f7134];
  const c=pine?green[k%5]:ochre[k%8];
  const tuft=(point,radius,height,t,tone,detail)=>{
    if(pine)crown(m,point,radius,height,t,tone,detail);
    else m.foliage(()=>crown(m,point,radius,height,t,tone,detail));
  };
  if(!m.near)m.beam(root,top,r*1.54,bark);
  else if(rich){
    const hinge=offset(mix(root,elbow,.541),h*.043*sin(k),0,h*.028*cos(k));
    m.beam(root,hinge,1.902*r,tint(bark,.867),6);
    m.beam(hinge,elbow,1.677*r,bark,6);
    for(let j=0;j<4;j++){
      const a=k*2+j*1.57,d=r*.69;
      const delta=[d*cos(a),0,d*sin(a)];
      const p=offset(hinge,...delta),q=offset(mix(hinge,elbow,.722),...delta);
      m.beam(p,q,max(.056,.371*r),tint(bark,.826+.16*noise(k+j)));
    }
  }else m.beam(root,elbow,1.633*r,bark);
  if(m.near){
    const knot=offset(mix(elbow,top,.59),h*.039*noise(k+1),0,h*.033*noise(k));
    m.beam(elbow,knot,1.21*r,tint(bark,1.07));
    m.beam(knot,top,.676*r,tint(bark,1.21));
  }
  const n=rich?8:4;
  for(let i=0;i<n;i++){
    const a=i*2.471+k,u=i/n,v=.32-u*.116+.057*noise(k+i);
    const attach=mix(elbow,top,u*.79);
    const end=offset(attach,v*h*cos(a),(.117+u*.051)*h,v*h*sin(a));
    const size=h*(.16+.039*noise(k-4*i));
    if(!m.near){
      if(i!==5)tuft(end,size*(pine?1.68:1.447),size*(pine?.762:1.28),i+k,tint(c,.84+.26*u),false);
      continue;
    }
    const mid=offset(mix(attach,end,.566),.017*h*sin(a),-.043*h,.019*h*cos(a));
    m.beam(attach,mid,max(.069,r*(.553-.248*u)),bark);
    m.beam(mid,end,max(.057,r*(.371-.16*u)),bark);
    tuft(end,size*(pine?1.24:1.09),size*(pine?.57:1.09),i+k,tint(c,.85+.25*u),rich);
    if(rich){
      const twig=offset(mid,.59*size*sin(a),size*.412,-.61*size*cos(a));
      m.beam(mid,twig,max(.054,r*.242),bark);
      tuft(twig,.686*size,size*(pine?.38:.672),i+2*k,tint(c,.94+.148*u),false);
    }
  }
  if(!m.near){
    tuft(top,h*.248,h*(pine?.115:.154),k,tint(c,1.112),false);
    return;
  }
  tuft(top,h*.194,h*(pine?.113:.151),k,tint(c,1.123),rich);
  if(rich&&solid)for(let i=0;i<5;i++){
    const a=k+TAU*i/5,d=r*(2.7+1.3*abs(noise(k+i)));
    m.beam([x,y+r*1.95,z],[x+d*cos(a),y-.058,z+d*sin(a)],r*.61,tint(bark,.83));
  }
}

function bracken(m,x,y,z,h,k) {
  if(!m.near)return;
  const c=k%2?0x7a8b34:0x507233;
  m.foliage(()=>{
    for(let i=0;i<9;i++){
      const a=2.41*i+k,t=h*(.63+.37*abs(noise(i+k))),d=t*(.91+.21*sin(i));
      const u=d*cos(a),v=d*sin(a);
      const p=[x,y-.115,z],l=[x+.627*u,y+.899*t,z+.627*v];
      const r=max(.05,.125*t),s=offset(l,-r*sin(a),-.061*t,r*cos(a));
      const b=offset(l,r*sin(a),-.048*t,-r*cos(a)),q=[x+u,y+.626*t,z+v];
      const col=tint(c,1.04+.19*noise(k+4*i));
      m.tri(p,s,l,col);
      m.tri(p,l,b,tint(col,.822));
      m.tri(l,s,q,tint(col,1.11));
      m.tri(l,q,b,tint(col,.88));
    }
  });
}

function glade(m) {
  const n=21,p=[.18,.04,3.82];
  const rim=list(n,i=>{
    const a=TAU*i/n,k=1+.104*noise(i);
    return [6.44*k*cos(a),-.306-.033*noise(i+4),3.43+5.58*k*sin(a)];
  });
  const mid=rim.map((v,i)=>[v[0]*.81,.038+.015*noise(i),3.74+(v[2]-3.43)*.844]);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const earth=points=>points.map(([x,,z])=>uv(66+8.16*x,233+(z-3)*2.586));
    if(!m.near){
      if(i%3===0)tri(m,p,mid[i],mid[(i+3)%n],0xb9ab8a);
      continue;
    }
    tri(m,p,mid[i],mid[j],tint(0xb7a280,.977+.033*noise(i)),earth([p,mid[i],mid[j]]));
    face(m,mid[i],mid[j],rim[j],rim[i],i%4?0xb1a175:0xa29965,earth([mid[i],mid[j],rim[j],rim[i]]));
  }
  m.tread(.11,3.89,6.42,4.73,.04);
  // The route is an estimate. The graded dry shoulder lies to the east
  // of the stream and preserves the mapped channel.
  const trail=[
    [1.1,5.11,1.112,.073],[1.53,6.73,1.05,.087],[1.98,8.2,1.066,.02],
    [2.66,9.46,1.04,-.049],[3.4,11.3,.965,-.123],[3.98,13.2,1.01,-.216],
    [4.46,14.81,1.04,-.307],[4.721,16.6,1.041,-.386],[4.72,17.81,.985,-.526]
  ];
  for(let j=1;j<trail.length;j++){
    const p=([x,z,w,y],s,r=1)=>[x+w*s*r,y-(r-1)*.71,z];
    const a=trail[j-1],b=trail[j];
    face(m,p(a,-1),p(a,1),p(b,1),p(b,-1),0xb7a483,gravel);
    if(m.near)for(const s of both)face(m,p(a,s),p(b,s),p(b,s,1.28),p(a,s,1.28),0x9f966b,gravel);
  }
  if(!m.near){
    face(m,[3.708,-.526,17.81],[5.73,-.526,17.81],[5.742,-3.213,27.54],[3.72,-3.213,27.54],0xb6a790);
    return;
  }
  for(let i=-1;i<=18;i++){
    const x=4.72+.047*noise(i),z=18.51+i*.5;
    const h=i===-1?-.54:i===18?-3.26:Math.round(-30.4-i*7.35)/50;
    const w=1.949+.093*noise(i+47),l=x-w/2,r=x+w/2;
    const rim=[[l-.094,z-.091],[l+.051,z-.25],[r-.094,z-.25],[r+.129,z-.047],
      [r-.029,z+(i===18?.03:.25)],[l+.044,z+(i===18?.03:.25)]];
    const stone=tint(0xb6a790,.965+.102*noise(i));
    const top=rim.map(([u,v])=>[u,h,v]);
    for(let j=0;j<6;j++){
      const a=top[j],b=top[(j+1)%6];
      tri(m,a,b,[x,h,z],stone,granite);
      if(j!==1)face(m,a,b,up(b,-.463),up(a,-.463),tint(stone,.688),patina);
    }
    m.tread(x,z-(i===18?.11:0),w-.196,i===18?.28:.5,h);
  }
}

function clearingWoods(m) {
  const stones=[
    [-3.42,.01,.34,1.15,1.42,1.01],[2.48,.02,.817,.887,1.29,.531],
    [-4.157,.03,1.85,.891,.756,.457],[3.409,.06,-1.86,.972,1.16,.93],
    [4.31,.06,.38,.746,.892,.587],[-1.727,.042,1.476,.471,.324,.283],
    [1.41,.019,1.538,.312,.253,.214],[-4.91,0,-3.77,1.41,1.3,1.48],
    [-7.36,.08,4.25,1.51,1.36,1.38],[6.863,.04,4.663,.95,1.36,1.03],
    [7.65,.01,2.49,.794,.87,.713],[-7.844,.07,2.253,1.35,1.688,1.177],
    [9.211,.75,-4.843,2.3,1.991,1.87],[-8.4,.19,-7.117,2.155,1.73,1.53],
    [-3.3,.41,-6.863,1.68,1.52,1.476],[3.59,.35,-6.49,1.9,1.423,1.737],
    [-8.513,-.21,12.15,1.35,1.391,.93],[.623,-.37,15.27,.914,.94,.841],
    [8.353,-.572,16.39,1.341,1.319,1.21],[.451,-2.123,23.36,1.143,1.31,.926],
    [7.62,-2.244,23.56,1.286,1.413,.791]
  ];
  for(const [i,[x,y,z,w,d,h]] of stones.entries()){
    if(m.near||h>.915)slab(m,x,y,z,w,d,h,i,h>.38);
    if(!m.near)continue;
    for(let j=0;j<3;j++){
      const a=i+j*2.31;
      const u=x+w*cos(a),v=z+d*sin(a);
      if(u>0||abs(v-7.13+.25*u)>1.12)bracken(m,u,y+.039,v,.359+.251*abs(noise(i-j)),i+j);
    }
  }
  const trees=[
    [-4.82,0,.64,10.28,1.47],[-5.93,0,3.821,9.82,-1.136],[5.43,0,1.114,11.01,1.41],
    [3.543,.1,-3.132,11.68,-1.637],[-1.821,.353,-4.064,12.46,-.93],
    [-6.719,.2,-5.32,10.17,1.74],[6.478,.2,-3.854,13.84,-1.77],
    [7.671,.1,3.66,8.67,-.884],[7.33,0,8.813,10.71,.61],
    [-6.16,.04,6.391,9.74,-.736],[.632,.615,-8.198,12.18,.862],
    [-6.789,0,11.63,12.23,-1.095],[-8.764,.2,6.5,11.4,1.56],
    [-11.17,0,1.658,13.38,.72],[-12.35,0,-5.43,11.3,-1.267],
    [12.41,1.01,1.62,11.27,1.58],[10.93,.59,8.27,9.29,-.665],
    [12.738,.747,12.944,13.49,-1.06],[-10.35,-.128,15.761,9.49,-1.141],
    [-2.35,-.316,12.86,8.53,.519],[.921,-.428,16.343,10.78,1.233],
    [8.251,-.712,16.92,9.731,-1.454],[-3.17,-1.39,20.96,10.7,1.18],
    [8.827,-1.93,22.37,10.09,1.31],[.637,-2.62,24.601,8.811,-.65]
  ];
  for(const [i,[x,y,z,h,d]] of trees.entries()){
    tree(m,x,y,z,h,i+17,i%4===1||i%7===0,d,i<10,true);
  }
  if(!m.near)return;
  for(let j=0;j<52;j++){
    const s=j%2?1:-1,a=j*2.618;
    const x=s*(4.816+2.8*abs(noise(j+9))),z=4.312+5.184*cos(a);
    if(x>0||abs(z-7.13+.25*x)>1.12)bracken(m,x,.016,z,.33+.58*abs(noise(9*j)),j+77);
  }
}

function scrub(m,x,y,z,h,k,pine=false) {
  const stem=[x,y-.36*h,z],fork=[x+.058*h*noise(k),y+.276*h,z];
  const c=[0x576732,0x788744,0x657a36,0x465c36,0x495f2d][k%5];
  if(!m.near){
    const tuft=()=>crown(m,[x,y+.382*h,z],.682*h,.617*h,k,c,false);
    if(pine)tuft();else m.foliage(tuft);
    return;
  }
  m.beam(stem,fork,.067*h,0x53452d);
  for(let j=0;j<5;j++){
    const a=k+j*2.372,d=(j===4?.059:.313)*h;
    const u=offset(fork,d*cos(a),(.124+.086*j)*h,d*sin(a));
    m.beam(fork,u,max(.048,.046*h),0x56462e);
    const leaf=()=>crown(m,u,.316*h,.28*h,j+k,tint(c,.89+.066*j),false);
    if(pine)leaf();else m.foliage(leaf);
  }
}

function fernBank(m) {
  for(let j=0;j<23;j++){
    const x=-12.56+1.174*j,z=-6.327-2.21*noise(j);
    scrub(m,x,.58,z,2.432+1.355*abs(noise(j+9)),j,j%4===1);
    if(m.near&&j%2===0)slab(m,x,.47,z+.981,1.264,1.452,1.52+.671*noise(j),j+91,true,0x929384);
  }
  for(let j=0;j<17;j++){
    const s=j%2?1:-1,z=1.091*j-3.767;
    const x=s*(7.562+1.483*noise(2*j))+(s>0&&z>10?2.613:0);
    if(s>0||abs(z-7.13+.25*x)>1.52)scrub(m,x,.046,z,1.39+.971*abs(noise(j+33)),j+31);
  }
  if(!m.near)return;
  for(let j=0;j<17;j++){
    const s=j%2?1:-1,z=-2.871+.311*j;
    const x=s*(3.192+.393*noise(j));
    if(z<1.72)bracken(m,x,.119,z,.574+.516*abs(sin(j)),j+28);
    if(j%3===1&&z<1.05)scrub(m,x,.14,z,1.199+.74*noise(j+6),j+43,true);
  }
  // Detached spalls and last year's litter below the crown of the stone.
  for(let i=0;i<93;i++){
    const a=i*2.328,d=1.71+.836*abs(noise(i));
    const x=(i%2?-1:1)*(.58+d*abs(cos(a))),z=1.212+.698*abs(sin(a*1.18));
    const h=.047+.116*abs(noise(i+13));
    const c=tint(i%4?0x8b795c:0x877a3c,.916+.171*noise(i*3));
    m.tri([x-h,.037,z-.059],[x+.165,.059,z+.027],[x,.073+.61*h,z+.097],c);
  }
}

export function onjongBuddha(m) {
  standingStone(m);
  glade(m);
  clearingWoods(m);
  fernBank(m);
}

// Pibong. The crest is the OSM node. The channel follows way 590117150
// north to the pool at the bend of the main gorge. The drop and nominal
// width are documented. Width changes and ledge heights follow photographs.
// Each section is [east, height above the pool, south, half width].
const descent=[
  [0,139,0,2],[.11,138.42,-1.55,2.03],[.39,136.17,-2.79,2.31],
  [.71,132.15,-4.08,2.45],[1.07,126.92,-4.77,2.51],[1.65,124.1,-5.22,2.63],
  [1.91,122.69,-6.42,2.87],[2.61,118.7,-7.49,3.14],[2.87,110.79,-8.89,3.06],
  [3.15,106.03,-9.52,2.49],[3.36,104.46,-10.08,2.33],[3.67,103.64,-11.73,2.88],
  [4.26,102.51,-13.4,3.51],[4.94,99.22,-15.09,3.69],[5.68,95.4,-16.88,4.15],
  [6.06,93.55,-19.1,4.72],[6.41,92.76,-22.6,4.97],[6.85,90.92,-24.33,3.67],
  [7.71,88.7,-26.13,3.94],[8.91,85.7,-30.38,4.51],[10.74,81.9,-35.31,4.93],
  [11.93,78.1,-39.01,5.71],[13.3,71,-45.1,6.54],[13.78,64.27,-49.2,6.19],
  [13.77,59.06,-52.4,5.432],[12.51,54.09,-56.12,3.29],[11.93,50,-59.17,1.94],
  [10.77,45.7,-63.48,1.58],[10.02,40.1,-68.35,1.49],[9.45,33,-76.21,1.33],
  [9.11,30.35,-79.24,1.62],[7.7,28.49,-82.49,1.88],[6.11,25.2,-86.47,2.53],
  [2.58,20.08,-92.46,2.85],[1.91,17.53,-95.25,2.67],[-.8,15.11,-98.18,3.31],
  [-2.55,14.88,-101.61,3.18],[-3.22,14.76,-102.95,3.87],
  [-3.66,13.85,-104.31,3.89],[-4.38,8.44,-105.53,4.06],[-4,7.6,-106.7,3.92],
  [-3.54,7.23,-110.22,3.21],[-2.61,6.6,-113.12,2.76],[-1.83,4.51,-115.07,2.69],
  [-1.27,1.64,-116.64,2.48],[-1.48,.33,-117.83,2.03],[-1.22,0,-118.23,2.42]
];
const farRows=new Set([0,2,5,7,10,12,15,16,18,21,24,26,29,32,35,37,39,42,44,46]);
const crest=0x817165, graniteLight=0xeddfcd, white=0xf6ffff;
const cut=(a,b,x)=>clamp((x-a)/(b-a));

// Vary the exposed edges of the granite. These share the underlying
// bank's slope. Short cross joints interrupt the longer dipping beds.
function splitRock(m,rows) {
  if(!m.near)return;
  const p=(s,i,j,d)=>{
    const a=Math.floor(i),b=Math.floor(j);
    const point=row=>mix(channelBank(rows[row],s,b),channelBank(rows[row],s,b+1),j-b);
    const face=mix(point(a),point(a+1),i-a);
    return offset(face,0,d*.493,-d*.847);
  };
  const panels=[
    [.4,2.31,1.17,5.91],[2.8,1.08,2.045,6.38],[3.79,1.95,1.36,6.02],
    [5.42,1.21,1.81,7.65],[6.46,1.42,1.15,6.08],[7.98,.91,1.54,8.9],
    [8.62,.79,1.57,7.14],[9.33,1.38,1.21,5.39],[10.81,1.44,1.64,6.4],
    [12.16,.91,1.22,6.34],[12.95,.88,1.14,8.58],[13.89,1.43,1.26,7.33],
    [14.78,1.21,1.63,6.77],[16.34,1.86,1.64,6.47],[18.61,2.53,1.44,6.19],
    [20.92,1.82,1.97,6.81],[22.61,1.82,1.32,5.41],[24.36,2.47,2.03,6.47],
    [26.2,2.226,1.51,5.85],[27.95,3.18,1.69,6.83],[30.32,2.92,1.25,5.66],
    [32.96,1.71,1.21,5.1],[34.79,2.311,1.98,4.38],[36.67,1.43,2.02,5.35],
    [38.12,1.26,1.63,5.68],[39.4,2.81,1.18,6.23],[42.41,1.113,1.69,5.59],
    [43.73,1.53,1.26,6.07]
  ];
  for(const side of both)for(const [j,[row,height,l,r]] of panels.entries()){
    const fan=row>15&&row<34,dim=row>36||row<12,n=fan?5:4;
    const base=dim?0x928172:fan?0xf2dbcd:0xbf9986;
    const strip=list(n+1,k=>{
      const t=k/n,id=j*13+k+104*side;
      const rim=fan&&side===1?r+1.76:r;
      const u=lerp(l,rim,t)+.166*noise(id);
      const a=row+height*(.169*noise(id+16)+side*t*.213)+.255*noise(j+16*side);
      const b=min(45.72,a+height*(.728+.159*noise(id+3)));
      const d=.54+.182*noise(id+133)+t*.457;
      const h=min(45.73,max(.042,a));
      const v=u+.211*noise(id+32);
      return [p(side,h,u,-.97),p(side,h,u,d*.816),p(side,b,v,d*1.32),p(side,b,v,-1.12)];
    });
    for(let k=1;k<=n;k++){
      const a=strip[k-1],b=strip[k],tone=tint(base,1+.127*noise(j*4+k+53*side));
      face(m,a[0],b[0],b[1],a[1],tint(tone,1.22));
      face(m,a[1],b[1],b[2],a[2],tone,patch(147,11,51,57));
      face(m,a[2],b[2],b[3],a[3],tint(tone,.581),patina);
      const start=mix(a[2],b[2],.081+.053*noise(j+k));
      const end=mix(a[1],b[1],.168+.103*noise(j*k));
      const root=offset(mix(start,end,.458),0,.139,-.261);
      tri(m,offset(start,0,.101,-.151),offset(end,0,.047,-.124),root,tint(tone,.71));
      if(fan&&noise(j+4*k)>.342){
        const tip=offset(mix(a[1],b[1],.737),0,.116,-.291);
        m.tri(root,tip,offset(root,.159,.236,-.064),tint(tone,1.123));
      }
    }
    for(const end of [strip[0],strip.at(-1)])face(m,...end,tint(base,.729),patina);
  }
  // Oblique fractures in the broad pale fan meet the horizontal beds.
  for(const [k,[i,j,span,run]] of [
    [16.77,1.24,3.19,4.24],[17.46,5.31,2.19,2.29],[19.31,4.87,3.667,2.61],
    [19.67,1.56,5.17,5.721],[21.421,2.81,3.36,.69],[22.71,1.93,4.61,4.77],
    [23.61,4.17,3.84,2.75],[24.817,2.11,2.63,3.77],[26.4,1.371,4.671,4.661]
  ].entries()){
    const ribs=list(9,t=>{
      const u=i+span*t/8+.214*noise(k*16+t),v=j+run*t/8+.156*noise(k+3*t);
      const d=p(1,u,v,1.36),e=p(1,u+.019+.139*sin(t*.39),v-.117,1.38);
      return [d,e];
    });
    for(let j=1;j<ribs.length;j++){
      const [a,b]=ribs[j-1],[c,d]=ribs[j];
      m.face(a,c,d,b,0x756457);
      m.face(b,d,offset(d,.063,-.537,.313),offset(b,.057,-.452,.281),0xbca68a);
    }
  }
}

function waterfallSections(m) {
  return descent.map(([x,y,z,w],i)=>{
    if(!m.near&&!farRows.has(i))return;
    const n=m.near?10:3;
    const cross=list(n+1,j=>{
      const u=j/n*2-1,rough=noise(j+19*i);
      const foam=1-abs(u);
      const dx=i===0?u*w:u*w+.064*w*rough;
      const height=i===0||i===46?0:min(.097,descent[i-1][1]-y>.29?.09:.024)*(rough+foam*.34);
      return [x+dx,y+height,i===0?z:z-(.124*foam+.073*noise(i+6*j))];
    });
    return {x,y,z,w,i,cross};
  }).filter(Boolean);
}

// Water strips run from the first row at the lip to the last at the pool.
// The animated area is confined to these faces. Wet granite has different
// UV bounds, including where the stream widens into a fan.
function fallingWater(m,rows) {
  m.jet=jet;
  const n=rows[0].cross.length-1;
  for(let k=1;k<rows.length;k++){
    const a=rows[k-1].cross,b=rows[k].cross,i=rows[k].i;
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,d=abs(2*t-1),f=noise(j*21+i);
      const lace=i>17&&i<28;
      const tone=tint(d>.75?0xb8dae4:d>.53?0xe3f4fa:white,1.021+.043*f);
      const u=j/n,v=(j+1)/n;
      const left=140+48*u,right=140+48*v;
      const tiles=[uv(left,251),uv(right,251),uv(right,124),uv(left,124)];
      if(m.near&&lace&&(j===1||j===7||j===4&&i>20&&i<25)){
        // A slightly raised tongue of rock separates adjacent downhill ribbons.
        const striation=(r,k)=>{
          const t=.472+.226*noise(3*k+j),d=.086+.053*noise(3*j+k);
          return [mix(r[j],r[j+1],t-d),mix(r[j],r[j+1],t+d)];
        };
        const [l,r]=striation(a,i-1),[u,v]=striation(b,i);
        face(m,b[j],u,l,a[j],tone,tiles);
        face(m,v,b[j+1],a[j+1],r,tone,tiles);
        face(m,u,v,r,l,0x9daea6,patina);
      }else face(m,b[j],b[j+1],a[j+1],a[j],tone,tiles);
      if(!m.near)continue;
      const bristle=(r,l)=>offset(mix(r[j],r[j+1],l),0,.082,-.119);
      const h=.459+.229*noise(i-3*j);
      if(f>-.43){
        tri(m,bristle(a,h),bristle(a,h+.212),bristle(b,.59),0xeaffff);
      }
      if(lace||i>5&&i<18){
        const p=bristle(a,.73),q=bristle(b,.44+.23*noise(j+i));
        const r=offset(mix(p,q,.641),.098,.062,-.116);
        m.tri(p,r,q,j%2?white:0xe7f7f9);
      }
      if(d>.78&&i>1&&i<45){
        for(let l=0;l<3;l++){
          const p=offset(mix(a[j+(j?1:0)],b[j+(j?1:0)],.168+.269*l),
            (j?1:-1)*(.12+.716*abs(noise(i+j+l))),.25,-.312-.593*abs(noise(i-l)));
          const q=offset(p,.091,-.19,-.19);
          m.tri(p,q,offset(q,.061,-.195-.39*abs(noise(i*2+j)),.021),l===1?0xb4dce2:white);
        }
      }
    }
  }
}

// Runnels stand proud of the bed at the three steepest steps. Each narrow
// stream uses the same moving patch as the wider fan under it.
function runnels(m,rows) {
  if(!m.near)return;
  for(const [k,[first,last,count]] of [[3,11,9],[12,16,7],[18,25,8],[37,40,11],[41,45,9]].entries()){
    for(let q=0;q<count;q++){
      const u=(.63+q)/count,id=193*k+25*q;
      const at=i=>{
        const r=rows[i],a=r.cross,t=(a.length-1)*(u+noise(id+i)*.018);
        const j=Math.floor(t);
        const p=mix(a[j],a[j+1],t-j);
        const f=(i-first)/(last-first),d=sin(PI*f);
        const w=(.071+.079*abs(noise(i+id*3)))*(k===2?1.46:1);
        const shift=.289+.324*d+.082*noise(id*7+i);
        return [[p[0]-w,r.y+.076,p[2]-shift],[p[0]+w,r.y+.064,p[2]-shift]];
      };
      let prev=at(first);
      for(let i=first+1;i<=last;i++){
        const pair=at(i);
        if(noise(id-i)>.284||q%5!==3){
          const tone=q%5===0?0xbcdae5:0xffffff;
          face(m,pair[0],pair[1],prev[1],prev[0],tone,patch(143+29*u,131,8,116));
        }
        prev=pair;
      }
    }
  }
}

function spray(m,x,y,z,w,h,k) {
  if(!m.near)return;
  // Horizontal collars of foam soften the impact around the drop.
  for(let j=0;j<3;j++){
    let end;
    for(let i=0;i<=21;i++){
      const a=PI*(1.029+.048*j+i*.039),u=cos(a),v=sin(a);
      const r=w*(.554+.158*j+.091*noise(k+16*j+i));
      const p=[x+r*u,y+h*(.173+.198*abs(noise(i+9*j))),z+r*v*.429];
      const edge=offset(p,.433*u,-.203,.26*v),q=offset(p,.16*u,.264,.127*v);
      if(end){
        m.face(end[0],p,edge,end[1],tint(white,.941+.067*noise(k+i)));
        m.face(end[0],p,q,end[2],i%3?0xeefafa:0xcde6ed);
      }
      end=[p,edge,q];
    }
  }
  for(let i=0;i<32;i++){
    const a=k+i*2.393,b=.43+.51*abs(noise(k+2*i)),d=h*(.21+.8*abs(noise(3*i-k)));
    const u=cos(a),v=sin(a),p=[x+u*b*w,y+.059,z+v*.57*w*b];
    const edge=offset(p,.156*w*u,.01,.111*w*v);
    const q=offset(p,.29*w*u,d,.206*w*v-.056);
    m.tri(p,edge,q,tint(white,.892+.126*abs(noise(i+k))));
    if(i%2){
      const drop=offset(q,.086*w*u,d*.248,.06*w*v);
      m.tri(drop,offset(drop,.098,.114,.03),offset(drop,-.056,.143,-.041),0xd7f2f4);
    }
  }
}

// Each flank shares its lip with the fractured lining below the stream.
// The west shoulder is taller and squarer than the wooded eastern slope.
const offsets=[0,.83,2.49,5.22,8.87,12.94,17.69,23.38,30.45,38.71,47.93,58.18];
const fold=[0,.23,.39,.68,-.16,.77,1.13,.29,-.25,-.57,.97,.27,-.018,.47,.14,.99,.23,
  -.46,.13,.37,.08,.28,.7,-.31,.54,.63,.02,.82,.33,.19,-.17,.45,.73,.29,.14,.92,
  .73,-.16,.64,.076,.82,.44,.11,.14,.43,.97,.32];

function channelBank(row,s,j) {
  const {x,y,z,w,i,cross}=row;
  const d=offsets[j],end=cross.at(s<0?0:-1);
  if(j===0)return offset(end,-s*.091,-.262,.368);
  const wing=cut(7.6,39,d),lip=cut(0,7.3,d),r=cut(2,43,y);
  const fan=s>0?cut(39,67,y)*cut(112,89,y):0;
  const shoulder=s>0?cut(9,29,d):0;
  const buttress=(s<0?.89:.298+.122*fan)*wing*(1-.63*shoulder);
  const k=noise(11*j+3*i+s);
  const u=lerp(x+s*w,0,d/77)+s*(d+min(.15*d,1.46)*noise(i*.89-j*17+s));
  const ridge=buttress*(5.1+14*r+6.13*r*sin(j*1.21+s))-11.228*shoulder*r;
  const v=z-(1.01+2.483*fold[i])*lip-12.43*buttress*r+wing*(2.71*sin(13*j)+k-3.15*fan)+6.291*shoulder*r;
  const h=y+ridge+wing*(1.13*sin(11*j)+1.24*k)+lip*(.42+.252*sin(3*j+.09*i))+
    s*d*(.054+.079*sin(.077*y));
  return [u,h,v];
}

// A short bend of the source can be seen when approaching from above.
// The animated strip begins exactly at the lip. The creek above it is calm.
function headwaters(m,top) {
  const sections=[
    [0,0,139,2],[-2.94,9.2,139.28,2.36],[-6.86,17.7,139.53,2.74],
    [-9.31,27.9,139.81,2.49],[-11.94,38.7,140.2,2.85],
    [-14.6,49,141.57,2.54],[-16.92,56.41,144.37,2.2],[-20.67,63.54,144.71,1.83],
    [-23.18,74.26,144.9,1.6]
  ];
  let prev=top,left,right;
  for(const [i,[x,z,y,w]] of sections.entries()){
    const a=[x-w,y,z],b=[x+w,y,z];
    if(i){
      face(m,left,right,b,a,i<3?0xc9e5e8:0x7dbac5,pool);
      const row=top.map(([u,v,t])=>{
        const s=u>0?1:-1,q=max(0,abs(u)-1.912),f=clamp(q/32);
        const h=lerp(y-.26+min(4,.81*q),v+1.191*noise(u)+min(0,38-z),f);
        return [lerp(x+s*w,u,f)+s*q*(1-f),h,z+t*(1-i*.12)];
      });
      for(let j=1;j<row.length;j++){
        face(m,prev[j-1],prev[j],row[j],row[j-1],abs(row[j][0]-x)<6?0x8f988e:0x82815f);
      }
      prev=row;
      for(const s of both){
        const k=271+17*i+s;
        const d=x+s*(w+2.7+.43*noise(k));
        if(i<7&&(m.near||i%3===1))slab(m,d,y-.674,z-.59,3.43,4.47,2.39,k,false,0xafa48d);
        if(i<8)fir(m,[d+s*3.34,y+2.59,z],6.413+2.19*noise(k),k,k%3===0);
      }
    }
    left=a;right=b;
  }
  if(!m.near)return;
  // Broken granite follows the stream as the headwater reaches the coarse
  // height field. Small stones break up the join on the upper bank.
  for(const [i,[x,h,z,r]] of [
    [-15.7,140.65,46.88,1.33],[-19.46,143.46,55.94,1.84],
    [-20.01,143.89,59.67,1.47],[-17.32,144.04,61.23,1.82],
    [-22.87,144.35,65.72,1.86],[-20.92,144.39,69.44,1.67],
    [-24.69,144.63,72.57,1.41],[-21.93,144.63,73.22,1.06],
    [-24.05,144.68,74.41,1.26],[-22.41,144.81,74.44,.862],
    [-26.04,144.84,76.35,3.21],[-22.09,144.82,76.77,2.83]
  ].entries()){
    slab(m,x,h,z,r,r*.81,r*(.83+.116*sin(i)),i+1041,false,i%2?0xafab96:0x999789);
    if(i%2===0)fir(m,[x-2.913,h+.293,z+1.18],4.82+1.16*noise(i),i+552,true);
  }
  for(const [i,[x,y,z]] of [
    [-30,145,77],[-27.3,145,79.48],[-23.31,145.35,80.26],[-19.31,145.51,79.46],
    [-18.4,145,75.22],[-14.74,144.68,73.63],[-12.87,144.31,67.75]
  ].entries())fir(m,[x,y,z],7.26+2.11*noise(i),i+821,i%3===1);
}

function graniteCurtain(m,rows) {
  const bands=m.near?list(offsets.length,i=>i):[0,2,5,8,11];
  const sides=both.map(s=>rows.map(row=>bands.map(j=>channelBank(row,s,j))));
  for(let k=1;k<rows.length;k++){
    const {y,i}=rows[k];
    const opening=sides.map(side=>side[k-1][0]),lower=sides.map(side=>side[k][0]);
    face(m,...lower,opening[1],opening[0],0x5a726c,patina);
    for(let side=0;side<2;side++){
      const a=sides[side][k-1],b=sides[side][k];
      const snow=cut(111,82,y)*cut(21,59,y);
      const shade=blend(crest,graniteLight,snow*(side?.98:.846));
      for(let j=1;j<a.length;j++){
        const c=tint(j===1?0x6f8177:shade,1+.047*noise(i*17+j)+.074*noise(i));
        const layer=fold[i]>.62&&j>2&&(i<18||i>35||j>7);
        const vein=patch(139+47*abs(noise(i+3*j)),4+46*abs(noise(j+18*i)),63,55);
        face(m,b[j-1],b[j],a[j],a[j-1],layer?tint(c,.88):c,j===1?patina:vein);
        if(!m.near||j<2)continue;
        if(layer||i%6===1&&(i<18||i>35||j>6)){
          const p=mix(a[j-1],b[j-1],.91),q=mix(a[j],b[j],.93);
          const l=offset(p,0,.203,-.341),r=offset(q,0,.147,-.272);
          face(m,b[j-1],b[j],r,l,tint(c,.517),patina);
          face(m,l,r,mix(q,a[j],.41),mix(p,a[j-1],.3),tint(c,1.159));
        }else if(y>34&&y<96&&j<8){
          // Jagged exfoliation seams run diagonally across the bare fan.
          const point=(u,v)=>offset(mix(mix(a[j-1],b[j-1],v),mix(a[j],b[j],v),u),0,.142,-.178);
          const p=point(.097,.326),q=point(.618,.53),r=point(.78,.901);
          const t=point(.583,.441);
          m.tri(p,q,t,tint(c,.533));
          m.tri(t,q,r,tint(c,.69));
        }
      }
      const drop=([x,h,z])=>[x,min(-16,h-78),z+1.66];
      face(m,a.at(-1),b.at(-1),drop(b.at(-1)),drop(a.at(-1)),0x948974);
    }
  }
  for(const side of sides){
    const row=side.at(-1),bottom=p=>offset(p,0,-19,.721);
    for(let j=1;j<row.length;j++)face(m,row[j-1],row[j],bottom(row[j]),bottom(row[j-1]),0x99947f,patina);
  }
  // Curve the crest into the upper valley behind the visible lip.
  const top=[...sides[0][0].slice().reverse(),...sides[1][0]];
  headwaters(m,top);
}

// The cross sections of the pool meet the foot of the cascade. Its long
// axis and inlet follow the bend of way 35339888. The banks are irregular.
const reach=[
  [-106,16.96,-104,-95],[-97,12.06,-109,-96],[-86,8.51,-116,-97],[-72,6.46,-122,-99],[-61,4.84,-127,-101],
  [-53,3.11,-131,-106],[-46,2.9,-137,-112],[-38,1.76,-141,-116],
  [-31,.766,-143,-117.8],[-25,.24,-145,-116.7],[-19,0,-146.2,-114],
  [-13,0,-150,-112],[-8,0,-151.83,-111.5],[-2,0,-152.11,-111.7],
  [6,0,-153.93,-113],[11,0,-154.2,-115],[16,0,-155.8,-119.4],
  [23,-.17,-158.36,-124.3],[28,-.33,-160.74,-126.1],[34,-.67,-161.6,-128.5],
  [42,-1.01,-163,-132.25],[49,-1.33,-164.15,-134.4],[57,-1.68,-165.3,-135.2],
  [65,-1.97,-166,-141],[73,-2.55,-172.1,-149.3],[85,-3.04,-179.4,-154.5],
  [98,-4.92,-179.26,-159.97],[108,-5.966,-179,-165]
];
// Narrow channels continue into the mapped bends beyond the pool.
const course=[
  [-124,18.48,-91.21,-89.36],[-117,18.29,-97.32,-89.58],[-111,17.91,-101.34,-92.84],
  ...reach,
  [116,-6.681,-180.34,-168.17],[124,-7.741,-181.13,-172.34],
  [133,-8.776,-183.721,-177.93],[141,-9.88,-186.752,-184.81]
];
const wetColor=[0x8aaca1,0x77a49b,0x488982,0x426f6e,0x396b6a,0x427774,0x508983,0x739994,0x899e8e];

function basin(m) {
  const n=m.near?8:2;
  const rows=course.map(([x,y,a,b],k)=>list(n+1,j=>{
    const t=j/n;
    return [x,y+.027*sin(PI*t)*noise(j+8*(k-3)),lerp(a,b,t)];
  }));
  for(let index=1;index<rows.length;index++){
    const i=index-3,a=rows[index-1],b=rows[index];
    for(let j=0;j<n;j++){
      const tone=u=>tint(wetColor[Math.round(8*u/n)],.965+.061*noise(u*13+i));
      const v=[
        [a[j],tone(j),pool[0]],[b[j],tone(j),pool[1]],
        [b[j+1],tone(j+1),pool[2]],[a[j+1],tone(j+1),pool[3]]
      ];
      for(const k of [0,1,3,1,2,3])m.vertex(v[k][0],v[k][1],cell,v[k][2]);
    }
    for(const ix of [0,n]){
      const s=ix===0?-1:1;
      const bank=(p,w)=>offset(p,0,w,w*.774*s);
      const rise=(p,k)=>min(1,(124+p[0])/23,(141-p[0])/29)*(2.26+abs(noise(k))*1.38);
      const u=bank(a[ix],rise(a[ix],i-1)),v=bank(b[ix],rise(b[ix],i));
      const lower=up(a[ix],-.364),next=up(b[ix],-.364);
      if(!m.near||ix)face(m,lower,next,v,u,0x8d8d7b,patina);
      else {
        const count=Math.ceil((v[0]-u[0])/3.61),k=13*i;
        const ribs=list(count+1,j=>{
          const t=j/count,p=mix(lower,next,t),q=mix(u,v,t);
          const x=lerp(p[0],q[0],.425),id=Math.round(x*23.67);
          const b=offset(mix(p,q,.43+.191*noise(id)),0,.111*noise(id+1),.482+.486*noise(id+4));
          return [p,b,q];
        });
        for(let j=1;j<ribs.length;j++){
          const [a,b,c]=ribs[j-1],[d,e,f]=ribs[j];
          face(m,a,d,e,b,tint(0x777665,1+.083*noise(k+j)),patina);
          face(m,b,e,f,c,tint(0xa59b83,.934+.131*noise(k-j)));
          if(i<4||i>24||j!==1)continue;
          const p=mix(b,e,.59);
          slab(m,...p,1.384+.798*abs(noise(k)),1.473,1.39+.486*noise(k-4),k+212,false,0x9d927e);
          if(i%3===1&&(i<10||i>17))fir(m,up(c,-.615),2.367+.623*noise(i),k+677,true);
        }
      }
      const foot=p=>offset(p,0,-16,9*s);
      if(m.near&&abs(v[0])>57&&ix===0){
        const worn=p=>{
          const d=p[0];
          return offset(p,.771*noise(d+47),-2.77+.614*noise(d),s*(4.172+1.36*noise(d*5)));
        };
        const left=worn(u),right=worn(v);
        face(m,u,v,right,left,tint(0x928458,.923+.121*noise(i)),patina);
        face(m,left,right,foot(v),foot(u),0x817452);
        if(index===1||abs(u[0])<=57)tri(m,u,left,foot(u),0x79734f);
        if(index===course.length-1||abs(course[index+1][0])<=57)tri(m,v,right,foot(v),0x79734f);
        if(index>1&&index<course.length-1){
          const p=mix(u,v,.42+.174*noise(i));
          const r=1.742+.74*abs(noise(i+4));
          slab(m,...up(p,-1.177),r,r*.932,2.237,index+421,false,0xaa9c7f);
          if(index%3!==1)fir(m,up(p,.114),3.11+.88*noise(i+2),index+374,index%2===1);
        }
      }else face(m,u,v,foot(v),foot(u),0x867760);
    }
  }
  if(!m.near)return;
  // Loose rock at the two bends covers the narrowing end of each reach.
  for(const [i,[x,y,z,r]] of [
    [-122.67,18.01,-90.24,2.71],[-119.66,17.49,-95.39,3.38],[-117,17.85,-91.68,2.45],
    [-112,17.391,-98.94,3.776],[-108,16.26,-96.51,2.341],[-103,14.048,-103.52,2.33],
    [-101,13.94,-96.37,2.91],[104,-5.68,-166.46,3.617],[109,-6.51,-176.38,2.891],
    [114,-6.74,-174.26,1.34],[115,-7.07,-170.81,2.643],[119,-7.15,-178.64,3.891],
    [124,-7.97,-174.41,2.827],[129,-8.56,-182.36,3.827],[135,-9.16,-181.98,2.94],
    [139,-9.81,-185.43,3.46],[142,-9.77,-185.49,2.891]
  ].entries()){
    slab(m,x,y,z,r,.772*r,1.261+.676*abs(noise(i+3)),i+714,false,i%2?0xb1a289:0x958b75);
    if(i%3===1)fir(m,[x-.639,y+.91,z-.27],3.477+1.387*noise(i),i+742,true);
  }
  // Elliptical wavefronts expand from the splash into the still green pool.
  for(let j=0;j<9;j++){
    const r=1.69+j*1.346,h=.081+.018*(j%2);
    let prev;
    for(let i=0;i<=38;i++){
      const a=-PI*(.057+i*.88/38),q=r*(1+.045*noise(i+j*7));
      const edge=t=>[-1.22+t*1.17*cos(a),h,-118.49+t*sin(a)];
      const p=edge(q),b=edge(q+.301*abs(noise(i+j))+.066);
      if(prev&&noise(i+53*j)<.537){
        m.face(prev[0],prev[1],b,p,blend(0xd7ffff,0x79ada9,j*.104));
      }
      prev=[p,b];
    }
  }
  for(let i=1;i<reach.length-1;i++){
    const [x,y,a,b]=reach[i];
    for(let j=0;j<3;j++){
      const s=j===1?1:-1,u=x+2.53*noise(j+i*9),z=(s>0?b:a)-s*(1.559+2.104*noise(j+i));
      const w=1.33+1.286*abs(noise(j+5*i)),h=.471+.98*abs(noise(j+i));
      if(s===1&&abs(x)<14)continue;
      slab(m,u,y-.16,z,w,.944*w,h,i*3+j,false,0xa59c8c);
      for(let q=0;q<4;q++){
        const t=TAU*q/4+i;
        const p=[u+w*cos(t),y+.089,z+w*sin(t)];
        const r=offset(p,.42*cos(t),0,.219*sin(t));
        m.tri(p,r,offset(r,.56+.182*noise(i+q),0,-.631),0xadc5b8);
      }
    }
    if((x< -27||x>30)&&i%2){
      const z=(a+b)/2+2.7*noise(i);
      slab(m,x,y-.032,z,3.04,1.724,1.09,i+71,false,0xa29884);
      for(let j=0;j<4;j++){
        const p=[x,y+.11,z-1.36+j*.676];
        const v=offset(p,.731,.197,.435);
        const q=offset(p,6.03,-.18,j-1.4);
        m.tri(p,v,q,0xc5eded);
      }
    }
  }
}

// Short horizontal ledges break into tall vertical joints near the summit.
// Return the interpolated position on that flank for each patch of rock.
function summit(m) {
  const rim=[
    [-11,44,-78],[-14,71,-68],[-17,96,-57],[-19,118,-44],
    [-21,132,-31],[-27,144,-24],[-38,148,-19],[-48,153,-15],
    [-57,159,-12],[-63,162,-15],[-69,166,-12],[-76,157,-9],
    [-80,155,-16],[-86,144,-21],[-92,132,-19],[-98,122,-15]
  ];
  const section=x=>{
    let j=1;
    while(j<rim.length-1&&x<rim[j][0])j++;
    return mix(rim[j-1],rim[j],cut(rim[j-1][0],rim[j][0],x));
  };
  const point=(x,y,step=0)=>{
    const [,h,z]=section(x),t=clamp((h-y)/(h+10));
    const shoulder=lerp(z,-117-.239*x,t**.773);
    return [x,y,shoulder+1.46*sin(x*1.16)+step];
  };
  const courses=m.near?[0,.089,.18,.251,.33,.46,.526,.638,.741,.862,1]:[0,.249,.619,1];
  const strips=courses.map(t=>rim.map(([x,h])=>point(x,lerp(h,-10,t))));
  for(let k=1;k<strips.length;k++)for(let j=1;j<rim.length;j++){
    const a=strips[k-1],b=strips[k],c=tint(0x897969,.866+.112*noise(j+3*k));
    face(m,a[j-1],a[j],b[j],b[j-1],c);
  }
  const top=strips[0];
  for(let j=1;j<rim.length;j++){
    const a=top[j-1],b=top[j];
    const p=([x,h,z])=>[x,h+1.53,z+12.4],q=([x,h,z])=>[x,h*.36,z+69.8];
    face(m,a,b,p(b),p(a),0x898569);
    face(m,p(a),p(b),q(b),q(a),0x777458);
  }
  for(const j of [0,rim.length-1]){
    for(let k=1;k<strips.length;k++){
      const a=strips[k-1][j],b=strips[k][j];
      face(m,a,b,offset(b,0,-46,30),offset(a,0,-46,30),0x7f776b);
    }
  }
  const panels=[
    [-21,117,14,7.1],[-30,116,11,13],[-42,123,23,9],[-63,130,9,23],
    [-72,135,12,17],[-78,116,11,24],[-46,111,14,11],[-24,107,18,6],
    [-17,96,13,11],[-34,96,19,12],[-51,85,14,31],[-61,95,13,38],
    [-69,92,11,32],[-40,82,11,19],[-28,88,14,6],[-15,81,16,7],
    [-18,74,13,6],[-31,70,26,11],[-41,48,16,21],[-19,59,14,6],
    [-17,38,9,21],[-28,46,19,13],[-54,71,14,21],[-68,74,9,14],
    [-30,128,24,11],[-47,137,14,8],[-53,143,16,7],[-67,154,9,8],
    [-58,149,7,9],[-78,122,7,14],[-86,124,6,14],[-72,108,8,22]
  ];
  for(const [k,[x,y,w,h]] of panels.entries()){
    if(!m.near&&w*h<280)continue;
    const split=.54+.244*noise(k+39),lip=4.813+2.533*abs(noise(k));
    const a=point(x,y,-lip),b=point(x-w,y+2.3*noise(k-12),-lip*.824);
    const p=point(x+.715*noise(k),y+h,-lip*1.34),q=point(x-w+.722*noise(5*k),y+h+.627*noise(k),-lip);
    const d=offset(mix(a,b,split),-.46,-.93,-1.266),e=offset(mix(p,q,split),.85,.61,-.572);
    const pale=tint(k%4===1?0x938475:k%5===2?0xbb968e:0xd6ae9a,1.036+.127*noise(k*5));
    face(m,a,d,e,p,pale);
    face(m,d,b,q,e,tint(pale,.813+.174*noise(k)));
    const cap=t=>offset(t,0,.53,lip+2.163);
    for(const [l,r,c] of [[a,p,.693],[b,q,.719],[p,e,1.154],[e,q,1.07],[a,d,.579],[d,b,.496]]){
      face(m,l,r,cap(r),cap(l),tint(pale,c),c<1?patina:granite);
    }
    if(!m.near)continue;
    const z=mix(d,e,.33+.181*noise(k));
    const u=offset(mix(p,d,.615),0,.076,-1.3);
    m.tri(offset(p,0,0,-.34),offset(e,0,0,-.261),u,tint(pale,.866));
    m.tri(offset(z,0,0,-.29),offset(q,-.064,.1,-.463),offset(z,-.33,.427,-.419),0x52493b);
    if(k%3!==2)fir(m,up(e,-.261),4.13+2.31*abs(noise(k+9)),k+29,k%3===0);
  }
  for(let j=2;j<rim.length;j++){
    const p=top[j];
    fir(m,p,6.31+2.47*noise(j),j+264,false);
    if(m.near)fir(m,mix(p,top[j-1],.446),5.25+1.312*noise(j),j+144,j%3===1);
  }
}

// Profile the broad wooded bank on the left of the photographs and the
// narrower talus below the west crag. Join both to the existing hillside.
const eastProfiles=[
  [-139,27,-6,43,-3,70,-5,102,-7],
  [-133,18,-3,37,5,58,8,99,14],
  [-123,11,2,24,4,48,9,96,14],
  [-115,7,4,22,8,57,15,101,25],
  [-102,5,13,20,17,48,28,93,35],
  [-93,9,18,22,21,43,37,87,39],
  [-83,12,28,24,32,59,55,101,58],
  [-64,22,39,37,42,64,72,117,78],
  [-46,33,59,46,69,68,103,119,102],
  [-33,29,77,44,89,69,119,117,114],
  [-24,24,96,37,109,61,127,119,111],
  [-13,17,113,31,124,53,142,100,125],
  [-4,15,126,34,135,54,148,104,138],
  [6,11,135,28,142,51,152,102,144],
  [21,8,133,26,145,56,154,99,146],
  [49,6,123,31,139,68,145,114,133],
  [77,15,88,43,93,64,99,116,85]
];
const westProfiles=[
  [-140,-19,-6,-32,-5,-49,-5,-69,-7],
  [-131,-12,-2,-22,2,-41,-2,-72,-4],
  [-120,-8,4,-22,11,-41,9,-69,5],
  [-113,-11,7,-26,22,-42,18,-76,12],
  [-106,-9,12,-26,31,-42,29,-78,21],
  [-99,-8,17,-18,33,-44,45,-84,27],
  [-87,-4,22,-14,41,-38,54,-87,38],
  [-76,-3,28,-17,52,-47,72,-97,44],
  [-68,-5,33,-21,65,-48,94,-101,59],
  [-52,-16,64,-35,112,-75,107,-111,83],
  [-35,-23,69,-49,135,-79,133,-105,114],
  [-21,-17,102,-51,142,-76,144,-108,131],
  [-6,-18,119,-38,151,-68,148,-114,135],
  [10,-12,137,-33,147,-54,155,-108,142],
  [23,-7,136,-23,148,-53,154,-103,148],
  [43,-7,117,-34,141,-65,146,-116,138],
  [57,-8,118,-33,143,-66,139,-117,132],
  [71,-8,95,-31,104,-62,109,-112,113]
];

function fir(m,p,h,k,amber=false) {
  const pine=!amber&&k%4===0;
  const r=(pine?.349:.806)*h*(.962+.112*noise(k+88));
  const t=offset(p,h*.111*sin(k),h*(pine?.625:.326),h*.064*cos(k));
  const c=amber?[0x6c7938,0x7e843d,0x6f8536,0x90803a,0x6a873d][k%5]:
    [0x415e2e,0x567238,0x435b32,0x39513a,0x536f38][k%5];
  if(!m.near){
    const draw=()=>crown(m,t,r*1.24,h*(pine?.501:.686),k,c,false);
    if(amber)m.foliage(draw);else draw();
    return;
  }
  if(pine){
    m.beam(up(p,-h*.39),t,h*.048,0x4c4031,3);
    for(let j=0;j<3;j++)crown(m,up(t,(j-1)*.181*h),r*(1-j*.241),h*.32,k+j,tint(c,.72+.152*j),false);
    return;
  }
  if(amber)m.beam(up(p,-.367*h),t,.064*h,0x51442e,3);
  const canopy=()=>{
    const n=k%2?5:6,base=up(t,-h*.947);
    const edge=list(n,i=>{
      const a=k+i*TAU/n,radius=r*(1+.193*noise(i+29*k));
      return offset(t,radius*cos(a),h*(.233*noise(k*3+i)-.047),radius*sin(a));
    });
    const cap=edge.map((v,i)=>up(mix(v,t,.446),h*(.417+.121*noise(i+k+4))));
    const tip=offset(t,.072*r,.612*h,-.038*r);
    for(let i=0;i<n;i++){
      const j=(i+1)%n,tone=tint(c,.925+.161*noise(i+17*k));
      m.tri(edge[i],edge[j],base,tint(tone,.711));
      m.face(edge[i],edge[j],cap[j],cap[i],tone);
      m.tri(cap[i],cap[j],tip,tint(tone,1.194));
    }
  };
  if(amber)m.foliage(canopy);else canopy();
}

// These heights meet the sampled 10 m DEM outside the crag. An uneven
// talus slope closes the face when seen from either arm of the valley.
const outerEast=[16,21,30,39,50,57,74,101,114,120,126,121,125,128,132,147,163];
const outerWest=[12,11,6,15,16,17,22,25,26,33,47,57,71,92,109,124,139,152];
function forestFloor(m,rows,west) {
  const count=m.near?3:1;
  const shells=rows.map(([z,...rib],i)=>{
    const p=list(4,j=>[rib[2*j],rib[2*j+1],z]);
    return p.flatMap((a,j)=>j===3?[a]:list(count,k=>{
      const t=k/count;
      const q=mix(a,p[j+1],t),r=sin(t*PI);
      return offset(q,.47*r*noise(4*i+j),r*3.91*noise(7*i+k+13*j),r*1.66*noise(i-9*j));
    }));
  });
  const skirt=p=>offset(p,0,-87,.329);
  const flank=(west?outerWest:outerEast).map((grade,i)=>{
    const p=shells[i].at(-1),[x,y,z]=p;
    const width=(west?-1:1)*(17+35*clamp((z+134)/59));
    const foot=[x+width,grade-3.11,z+4.6];
    if(!m.near)return [p,foot];
    return list(5,j=>{
      if(j===0)return p;
      if(j===4)return foot;
      const id=111*i+31*j+(west?71:9),t=j*.25;
      const line=mix(p,foot,t);
      return offset(line,2.671*noise(id),sin(t*PI)*(5.721*noise(id+3)-3.48),1.89*noise(id+15));
    });
  });
  for(let i=1;i<shells.length;i++){
    const a=shells[i-1],b=shells[i];
    for(let j=1;j<a.length;j++){
      const color=tint(i<6&&j>3?0x837653:0x60693f,.95+.084*noise(i+2*j));
      if(m.near){
        const rear=west?i>=16:i>=15;
        if(!rear)face(m,a[j-1],a[j],b[j],b[j-1],color,patina);
        else {
          const k=37*i+29*j+(west?13:6),p=[a[j-1],a[j],b[j],b[j-1]];
          const u=mix(p[0],p[2],.42+.156*noise(k));
          const q=offset(u,1.36*noise(k+5),3.59+.881*noise(k+9),.744);
          for(let t=0;t<4;t++)tri(m,p[t],p[(t+1)%4],q,tint(color,.826+.132*t),t%2?patina:granite);
          if(j>1&&i<17){
            fir(m,q,7.11+2.47*noise(k*4),k,k%3===1);
            if(k%3!==1)slab(m,...mix(p[1],q,.58),5.7,4.43,3.831,k+318,false,0x9a9180);
          }
        }
      }else {
        const id=i*21+13*j+(west?44:13);
        const shade=tint([0x5f6e3d,0x586640,0x516438,0x647544,0x727a4c][id%5],.916+.12*noise(id));
        m.face(a[j-1],a[j],b[j],b[j-1],shade);
        if(i>3&&i<16){
          const p=[a[j-1],a[j],b[j],b[j-1]];
          const centre=mix(mix(p[0],p[2],.428),mix(p[1],p[3],.544),.51);
          const q=offset(centre,1.527*noise(id+4),4.47+3.31*noise(id+7),-2.018);
          for(let k=0;k<4;k++){
            const t=tint(shade,.831+.074*k+.092*noise(id+k));
            m.vertex(p[k],tint(t,.926),TEX.paint,[0,0]);
            m.vertex(p[(k+1)%4],tint(t,.896),TEX.paint,[1,0]);
            m.vertex(q,tint(t,1.271),TEX.paint,[.5,1]);
          }
        }
      }
    }
    face(m,a[0],b[0],skirt(b[0]),skirt(a[0]),0x88806a);
    const u=flank[i-1],v=flank[i];
    for(let j=1;j<u.length;j++){
      const k=i*43+27*j+(west?1:26),rock=noise(k)>.342;
      const tone=tint(rock?0x888570:0x626c40,.971+.122*noise(3*k));
      face(m,u[j-1],u[j],v[j],v[j-1],tone,rock?granite:patina);
      if(!(i>3&&i<16)||!m.near)continue;
      const p=mix(v[j-1],u[j],.288+.151*noise(k+2));
      if(rock)slab(m,...p,6.42,7.16,3.935,k,false,0xaba393);
      if(j<4)fir(m,p,8.37+3.15*sin(k),k+598,k%7===1);
    }
    if(!m.near&&i>=5&&i<=14){
      fir(m,mix(v[0],u[1],.446),10.392+2.97*sin(i),i+344,false);
    }
  }
  for(const row of [shells[0],shells.at(-1)])for(let j=1;j<row.length;j++){
    face(m,row[j-1],row[j],skirt(row[j]),skirt(row[j-1]),0x796d54);
  }
  for(let i=2;i<shells.length-1;i++){
    const row=shells[i];
    for(let j=1;j<row.length;j++){
      const k=11*i+37*Math.round(3*j/count)+(west?9:1);
      const p=row[j];
      if(west&&(i===9||i===10)&&j<2*count)continue;
      const h=(6.454+2.924*noise(k))*(i<6?.71:1);
      if(m.near&&j%3===2){
        slab(m,...p,5.81,5.23,3.83,i+23*j,false,0x9b9882);
      }
      const edge=west||i>10?0:i>5?35:23;
      if(west||p[0]>edge)fir(m,p,m.near?h:h*1.631,k,j%3===1||k%5===1);
      if(!m.near)continue;
      const a=mix(p,row[j-1],.378+.179*noise(2*k));
      const b=mix(a,mix(shells[i-1][j-1],shells[i-1][j],.626),.511);
      if(west||a[0]>edge+2)fir(m,a,h*.922,k+67,k%3===0);
      if(i>2&&(i+j)%3===1&&(west||b[0]>edge+3))fir(m,b,h*1.02,k+13,k%3===1);
    }
  }
}

function ledgePines(m,flanks) {
  // Low scattered pines approach the wet granite but do not cross the lip.
  const positions=[
    [0,5],[1,6],[3,6],[4,5],[6,6],[7,5],[10,5],[10,6],[12,4],[14,5],
    [15,6],[16,5],[17,6],[18,6],[20,7],[21,7],[23,7],[24,6],[26,6],
    [28,6],[29,5],[31,4],[32,5],[33,4],[34,5],[35,4],[36,4],[37,5],
    [39,5],[40,5],[41,5],[42,6],[44,6],[45,7]
  ];
  for(const [side,s] of both.entries()){
    for(const [k,[i,j]] of positions.entries()){
      if(!m.near&&!farRows.has(i))continue;
      if(s<0&&i<24&&j>5||s>0&&(i>16&&i<28||i>=28&&i<=39&&j<6))continue;
      const {x,y,z,w}=flanks[i];
      const pane={x,y,z,w,i,cross:[[x-w,y,z],[x+w,y,z]]};
      const p=channelBank(pane,s,j);
      const id=101+i*11+side*315;
      const h=5.846+2.769*abs(noise(id));
      fir(m,p,h,id,id%4===2);
      if(m.near){
        const q=channelBank(pane,s,j+1);
        slab(m,...q,4.86,4.947,2.79,id,false,0x93866c);
        fir(m,q,h*1.27,id+7,k%3===0);
      }
    }
  }
}

// Bank outcrops separate the water surface from the wooded slopes.
function toe(m) {
  const groups=[
    [-74,1.6,-102,10,11],[-54,.25,-107,8,8],[-37,-.36,-118,11,7],
    [-29,-.24,-116,12,8],[-20,-.14,-116,14,9],[-12,-.36,-113,7,5.8],
    [-13,-.51,-123,6.41,6.916],[-21,-.39,-128,7.36,5.12],[-28,-.183,-131,5.88,4.68],
    [8,-.32,-113,7.61,4.72],[13,-.33,-117,11,6.92],[22,-.71,-124,12,6.69],
    [32,-.81,-129,9.46,5.64],[44,-1.25,-134,12.27,8.16],[56,-1.8,-137,11,7.04],
    [68,-2.47,-143,9.48,6.44],[78,-2.9,-152,12.4,7.04],[89,-3.9,-155,11,8.26]
  ];
  for(const [i,[x,y,z,w,h]] of groups.entries()){
    slab(m,x,y,z,w,.91*w,h,37*i+131,false,0xaaa18c);
    if(!m.near)continue;
    slab(m,x+.42*w,y-.153,z-.427*w,.503*w,.52*w,.377*h,113*i+4,false,0x988e76);
    slab(m,x-.22*w,y-.116,z-.821*w,.369*w,.341*w,.268*h,94*i+44,false,0xc7b498);
    slab(m,x+1.63,y+h*.329,z+4.837,.684*w,.717*w,.941*h,101*i+14,false,0xada397);
    for(let j=0;j<3;j++)fir(m,[x+w*.247*cos(j*2),y+h*.86,z+.32*w*(1+sin(j*3))],
      h*(.431+.183*j),107+11*i+j,j===1);
  }
  for(const [i,p] of [[109,[26,15,-105]],[112,[42,12.4,-117]],[115,[61,9.2,-127]],
      [122,[-32,16.81,-112]],[129,[-51,19.31,-107]],[141,[24,29,-91]],[143,[32,38,-73]]]){
    if(!m.near){
      fir(m,up(p,2.68),10.387,i,false);
      continue;
    }
    slab(m,...p,7.86,8.14,5.41,i,false,0x8e8873);
    tree(m,...p,10.7+1.81*noise(i),i,true,1.6*noise(i+6));
  }
}

// The path stays on the surveyed north bank. Only the handrail, short
// approach and lookout are built here. The trail itself remains traversable
// in the ordinary road mesh all the way upstream and downstream.
const mossPaint=0x37675d,handrail=0x466e65,wetIron=0x25483e,concrete=0xab9e85;

// The path-side rail descends with the terrain. Its collision follows every
// turn but leaves a gap between the two returns at the head of the steps.
function rails(m,line,kerb=false) {
  if(!m.near)return;
  const rail=(p,q,dy,w,c)=>m.beam(up(p,dy),up(q,dy),w,c);
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[2]-a[2],len=hypot(dx,dz);
    const h=Math.atan2(dz,dx),count=Math.ceil(len/1.84);
    m.frame(a[0],a[2],h,()=>m.rect(len/2,0,len+.056,.142,max(a[1],b[1])+1.06));
    if(kerb){
      const l=[.152*sin(h),0,-.152*cos(h)];
      const flank=(p,s)=>[p[0]+l[0]*s,p[1]+.087,p[2]+l[2]*s];
      for(const s of both){
        const p=flank(a,s),q=flank(b,s);
        face(m,p,q,up(q,-.591),up(p,-.591),0x978d7b);
      }
      m.face(flank(a,-1),flank(a,1),flank(b,1),flank(b,-1),0xc3b9a5);
    }
    rail(a,b,1.019,.078,handrail);
    rail(a,b,.746,.05,mossPaint);
    rail(a,b,.341,.055,mossPaint);
    for(let j=0;j<count+(i===line.length-1?1:0);j++){
      if(i===line.length-1&&j===count&&line[0]===line.at(-1))continue;
      const [x,y,z]=mix(a,b,j/count);
      m.box(x,z,.09,.09,y-.151,y+1.067,j%2?mossPaint:handrail);
      if(!kerb){
        m.box(x,z,.179,.179,y+.019,y+.101,wetIron);
        m.box(x,z,.121,.121,y+1.068,y+1.107,0x638a75);
      }
    }
  }
}

function overlook(m) {
  const x=14.18,back=-168.42,front=-162.68,top=4.46;
  const surface=(a,b,w,y,base)=>{
    const d=b-a,z=(a+b)/2;
    m.box(x,z,w,d,base,y,concrete,0,1,1,0xbdb395);
    m.tread(x,z,w,d,y);
    if(!m.near)return;
    const p=[x-w/2+.063,y+.027,b-.043],q=[x+w/2-.063,p[1],b-.043];
    m.wall(p,q,offset(p,0,0,.086-d),offset(q,0,0,.086-d),0xcabfa6,TEX.paving,w/.843,d/.826);
  };
  surface(back,front,7.32,top,3.966);
  surface(-169.68,back,3.62,top,3.663);
  surface(-170.23,-169.68,3.62,4.3,3.574);
  surface(-172.1,-170.23,3.62,4.14,3.491);
  // The slab bears on the concrete bank and two square posts below the
  // cantilever. Only the part projecting over the ravine is exposed.
  m.box(x,-166.39,6.811,3.77,-2.146,3.977,0x8f8777,TEX.stone,2.541,3.34);
  for(const s of both){
    const u=x+s*2.719;
    m.box(u,-163.67,.815,1.154,-3.849,3.978,0x908b80);
    m.box(u,-163.81,1.076,1.67,3.524,3.986,0x9d9380);
  }
  if(!m.near){
    m.box(x,front-.131,7.21,.107,top+.952,top+1.06,mossPaint);
    for(const s of both)m.box(x+3.541*s,(back+front)/2,.106,5.638,top+.954,top+1.061,mossPaint);
    return;
  }
  m.box(x,front-.026,7.386,.176,4.338,4.486,0xbfb398);
  const border=[
    [x-1.71,4.14,-171.697],[x-1.71,4.14,-170.28],[x-1.71,top,-169.65],
    [x-1.71,top,back+.114],[x-3.54,top,back+.114],[x-3.54,top,front-.139],
    [x+3.54,top,front-.139],[x+3.54,top,back+.114],[x+1.71,top,back+.114],
    [x+1.71,top,-169.65],[x+1.71,4.14,-170.28],[x+1.71,4.14,-171.883]
  ];
  rails(m,border);
  for(const s of both){
    const u=x+s*1.69;
    m.box(u,-171.454,.191,.216,3.889,4.272,0x99947b);
    for(let i=0;i<5;i++){
      const v=x+s*(.712*i+.466);
      m.box(v,front+.014,.041,.078,4.02,4.318,0x8d816b);
    }
  }
  rails(m,[
    [-46,14.96,-155.79],[-40.4,13.39,-157.72],[-33.3,11.65,-159.73],
    [-28,10.41,-161.23],[-24,9.17,-162.36],[-20,7.71,-163.5],
    [-16,6.36,-164.63],[-12.5,5.48,-165.62],[-6,4,-167.19],
    [0,4,-168.65],[8,4,-170.59],[10.4,4,-171.17],[12.337,4,-171.5]
  ],true);
  rails(m,[
    [16.04,4,-171.678],[17.9,4,-172.05],[23.5,4,-169.92],[27.1,3.73,-168.55],
    [34.8,3.29,-165.62],[45.3,2.19,-169.21],[50.5,1.39,-170.99],[53.8,.64,-172.12]
  ],true);
}

// Fir, oak and broken granite on the landward side of the trail. Keep
// spaces for the long view upstream and for the camera behind the walker.
// Each base height follows the graded trail or the rising ground beyond.
function northBank(m) {
  const bank=[
    [-46.66,14.58,-163.35,0],[-43.32,13.75,-162.27,1],[-39.83,12.73,-166.09,2],
    [-35.24,12.1,-168.35,0],[-31.85,10.74,-166.41,1],[-28.2,10.15,-168.21,2],
    [-25.18,9.51,-172.29,1],[-18.68,7.01,-172.13,1],[-14.26,5.65,-174.64,0],
    [-10.18,4.86,-172.75,1],[-6.75,4.23,-175.37,2],[-3.62,3.96,-172.97,1],
    [-.27,4.65,-177.12,0],[4.12,4.98,-177.84,1],[7.32,6,-180,2],
    [12.81,7.45,-183.09,1],[17.73,6.48,-182.27,0],[20.76,4.65,-177.84,1],
    [24.14,4.81,-178.43,1],[27.96,3.59,-173.41,2],[31.33,3.28,-175.06,0],
    [34.45,3.06,-175.73,1],[40.89,2.76,-177.76,2],[44.61,2.31,-177.87,0],
    [47.91,1.66,-176.76,1],[50.02,1.46,-177.33,2],[53.75,1.2,-181.44,0],
    [57.51,.5,-180.17,1],[60.84,.03,-181.36,1]
  ];
  for(const [i,[x,y,z,kind]] of bank.entries()){
    const k=451+i,h=8.693+2.371*noise(k);
    if(kind===0){
      if(m.near)tree(m,x,y,z,h,k,i%4===0||k%3===1,1.62*noise(k+11),false,true);
      else fir(m,[x,y,z],h,k,false);
    }
    if(!m.near)continue;
    if(kind===1){
      const w=1.61+.74*abs(noise(k*9));
      slab(m,x,y,z,w,w*.81,1.67+1.21*noise(k+39),k,true,i%2?0x978e78:0xada084);
      slab(m,x+1.204,y-.229,z+.617,.971,.768,.825,k+31,true,0xb4a790);
      bracken(m,x-.443,y-.019,z+.831,.668+.222*noise(3*k),k);
    }else if(kind===2){
      scrub(m,x,y,z,2.265+.683*noise(k+67),k,k%5===0);
      bracken(m,x-.666,y+.095,z+.687,.671,k);
    }else{
      scrub(m,x+1.174,y+.023,z-2.21,3.51+.89*noise(k*7),k+113,k%2===1);
      slab(m,x-.821,y-.072,z+.641,1.02,.861,.942,k-6,true,0x8e8774);
    }
  }
  if(!m.near)return;
  // Broken spurs beneath the kerb. Keep the space over the water directly
  // in front of the platform clear, including the view down into the pool.
  const shore=[
    [-45,14.34,-152.2,1.96],[-41,13.33,-151.1,2.46],[-37,11.56,-152.61,2.29],
    [-33,10.74,-153.65,2.4],[-29,10.43,-157.98,1.36],[-25,9.19,-156.47,2.67],
    [-20,8.26,-157.15,2.18],[-17,6.56,-160.71,1.39],[-13,6.03,-158.86,2.26],
    [-8,4.77,-160.53,1.93],[-3.71,4.01,-161.47,2.1],[.31,3.77,-162.47,1.83],
    [5.63,3.31,-162.33,1.57],[20.81,3.31,-164.41,1.57],[24.62,2.21,-162.27,1.83],
    [28.75,1.74,-162.36,1.95],[33.44,1.78,-162.11,1.73],[38.43,.94,-161.14,2.46],
    [42.07,1.36,-162.51,1.62],[46.92,1.13,-165.23,1.38],[51.06,.41,-165.69,1.89]
  ];
  for(const [i,[x,y,z,r]] of shore.entries()){
    slab(m,x,y-.254,z,r,.87*r,r*(.458+.259*noise(i)),i+731,true,i%3?0x9f957d:0x988c79);
    if(i%3===1)bracken(m,x+.421,y-.048,z-.648,.593+.116*noise(i+3),i+253);
  }
  for(const [i,[x,y,z,h]] of [
    [-40.384,12.433,-148.32,6.176],[-33.07,8.81,-148.43,5.243],
    [-24.69,7.516,-151.58,4.41],[-15.34,5.292,-152.16,5.54],[-5.41,3.345,-156.19,4.732]
  ].entries())tree(m,x,y,z,h,539+i,i%2===0,1.274*noise(i+1),false,true);
}

// The centre of the gorge is much steeper than a 10 m height field can
// represent. Follow the exposed rock footprint, narrowing at both ends.
// Leave the north bank open to the through trail and the terrace.
function gorgeFootprint(m) {
  if(!m.near)return;
  const bands=[
    [-123,-65,29,17],[-112,-94,49,26],[-101,-101,84,41],
    [-92,-106,91,63],[-80,-126,118,79],[-70,-139,141,98],
    [-56,-149,149,119],[-32,-146,148,154],[-4,-154,143,168],
    [16,-141,137,165],[30,-135,116,155],[42,-113,102,154],
    [50,-91,66,146],[56,-72,-36,144]
  ];
  for(let i=1;i<bands.length;i++){
    const [a,l,r,h]=bands[i-1],[b,u,v,y]=bands[i];
    m.block([[l,a],[r,a],[v,b],[u,b]],max(h,y));
  }
  for(let i=2;i<course.length-1;i++){
    const [a,h,l,r]=course[i-1],[b,y,u,v]=course[i];
    m.block([[a,l],[b,u],[b,v],[a,r]],max(h,y)+1.139);
  }
}

export function pibongFalls(m) {
  overlook(m);
  northBank(m);
  gorgeFootprint(m);
  toe(m);
  forestFloor(m,eastProfiles,false);
  forestFloor(m,westProfiles,true);
  ledgePines(m,descent.map(([x,y,z,w])=>({x,y,z,w})));
  basin(m);
  summit(m);
  const rows=waterfallSections(m);
  graniteCurtain(m,rows);
  splitRock(m,rows);
  fallingWater(m,rows);
  runnels(m,rows);
  for(const [i,w,h] of [[11,3.29,1.058],[16,4.94,1.67],[36,3.31,.828],[40,4.17,1.141],[46,3.18,1.224]]){
    spray(m,...descent[i].slice(0,3),w,h,i);
  }
}
