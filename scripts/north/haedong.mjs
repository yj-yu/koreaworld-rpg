// Josan-ri in Rason and the walled shrine east of Seungam Station.
// The plans use a local +Z entrance axis. Source photographs are references
// for shape and colour. All relief, painted work and signs are drawn here.
import {PI,DEG,cos,sin,hypot,abs,mix,tint,TEX} from './model-kit.mjs';

const sides=[-1,1],limestone=0xdacfc0,cloud=0xeee4d4,jade=0x52817d;
const red=0x963b2e,russet=0x6c3728,moss=0x456153,slate=0x615e58;
const art={
  seung:[7,4,4,165,59],stoneBud:[7,178,5,245,58],scroll:[7,5,65,251,100],
  soffit:[7,5,106,251,153],cut:[7,5,160,40,250],name:[7,48,160,84,250],
  guide:[7,91,160,251,251],jongbuk:[8,4,4,121,49],yanghyon:[8,128,4,251,49],
  paper:[8,4,54,118,95],rail:[8,126,54,251,95],frieze:[8,5,98,251,136],
  bloom:[8,5,141,64,199],rafters:[8,72,142,251,195],ashlar:[8,4,205,251,251]
};
function image(m,key,a,b,c,d,color=0xffffff){
  const [cell,x,y,u,v]=art[key];
  m.face(a,b,c,d,color,cell,[[x,v],[u,v],[u,y],[x,y]].map(
    ([i,j])=>[(i-2.304)/251.392,1-(j-2.304)/251.392]));
}
function flat(m,x,z,w,y,t,c,mark){
  const a=x-w/2,b=x+w/2,pts=[[a,y,z],[b,y,z],[b,t,z],[a,t,z]];
  if(mark)image(m,mark,...pts,c);
  else m.face(...pts,c);
}
// A projection on a solid wall. The wall supplies the inner face.
function trim(m,x,z,w,d,y,t,c){
  const a=x-w/2,b=x+w/2,e=z-d;
  flat(m,x,z,w,y,t,c);
  m.face([a,t,z],[b,t,z],[b,t,e],[a,t,e],tint(c,1.1));
  for(const u of [a,b])m.face([u,y,e],[u,y,z],[u,t,z],[u,t,e],tint(c,.83));
}
function cap(m,x,z,w,d,y,c){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z+d/2],[b,y,z+d/2],[b,y,z-d/2],[a,y,z-d/2],c);
}
function walk(m,x,z,w,d,b,t,color,top=color){
  m.box(x,z,w,d,b,t,color,0,1,1,top);
  m.tread(x,z,w,d,t);
}
function cover(m,x,z,w,d,y,t,step=1.28){
  if(!m.near)return;
  // The shoulder camera also needs edges inside a deep overhang.
  const n=Math.ceil(w/step),k=Math.ceil(d/step);
  for(let i=0;i<n;i++)m.rect(x+w*((i+.5)/n-.5),z,w/n,d,t,y);
  for(let i=0;i<k;i++)m.rect(x,z+d*((i+.5)/k-.5),w,d/k,t,y);
}
function span(m,[x,z],[u,v],f){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>f(hypot(u-x,v-z)));
}
function row(m,x,z,w,n,y,t,mark,c=0xffffff){
  for(let i=0;i<n;i++)flat(m,x+w*((i+.5)/n-.5),z,w/n,y,t,c,mark);
}
function stair(m,x,edge,w,y,t,n,pace,col){
  const step=(t-y)/n;
  for(let i=0;i<n;i++){
    const z=edge+(n-i-.5)*pace,top=y+(i+1)*step;
    walk(m,x,z,w,pace,y-.114,top,tint(col,.844),tint(col,1+.034*cos(3.2*i)));
    if(!m.near)continue;
    flat(m,x,z+pace/2+.031,w-.02,top-.052,top,tint(col,1.074));
    const r=w<3?2:Math.ceil(w/1.23);
    for(let k=1;k<r;k++){
      const u=x+w*((k-.5*(i%2))/r-.5);
      flat(m,u,z+pace/2+.035,.024,top-step+.017,top-.009,tint(col,.581));
    }
  }
}
function plaque(m,key,x,z,w,h,y,stone){
  const c=stone?0x957453:0x6b5239;
  m.box(x,z,w,.137,y,y+h,c);
  flat(m,x,z+.101,w-.065,y+.033,y+h-.032,0xffffff,key);
  for(const s of sides){
    m.box(x+s*(w*.5-.014),z+.066,.038,.069,y-.006,y+h+.006,0xb39366);
    m.box(x,z+.068,w+.065,.073,y+(s===1?h-.028:-.019),y+(s===1?h+.016:.025),0x967147);
  }
}

// The curved hips end below the paired gables. The lower course of rafter
// ends follows the rim, including the lifted last two rows at each corner.
function roof(m,W,D,y,h,rise,{mineral=false,hip=.42,small=false,slateColor=slate,step=.324}={}){
  const a=W*.5,b=D*.5,e=a-Math.min(a*.486,b*.553),base=mineral?jade:slateColor;
  const ridge=mineral?0x315755:tint(base,.836),under=mineral?0xc3b9aa:0x4a443b;
  function slope(u,t,s){
    const x=2*u-1;
    return [x*(a-(a-e)*Math.min(t/hip,1)),y+h*(.346*t+.654*t*t)+rise*x**6*(1-.573*t),s*b*(1-t)];
  }
  function flank(u,t,s){
    const [x,v,z]=slope(1,t,1),r=2*u-1;
    return [s*x,v-rise*(1-r**4)*(1-t/hip),r*z];
  }
  function strip(s,side){
    const p=side?flank:slope,L=side?D:W;
    const n=m.near?Math.max(4,Math.ceil(L/3.24)*2):(side?2:4);
    const steps=m.near&&!small?[0,hip*.48,hip,.721,1]:[0,hip,1];
    if(side)steps.splice(steps.indexOf(hip)+1);
    const rolls=Math.max(1,Math.round(L/n/step));
    const down=([x,t,z],k)=>[x,t-k,z];
    const inner=([x,t,z])=>[x*.68,y+.043+(t-y)*.283,z*.66];
    const nd=small?.154:.201;
    for(let i=0;i<n;i++){
      const A=k=>p(i/n,steps[k],s),B=k=>p((i+1)/n,steps[k],s);
      const a=A(0),b=B(0),r=down(a,nd),q=down(b,nd);
      for(let k=1;k<steps.length;k++){
        const l=A(k-1),u=B(k-1),v=A(k),d=B(k);
        const c=tint(base,.925+.034*k+.03*cos(i*3.45));
        if(m.near)m.wall(l,u,v,d,c,TEX.tile,rolls,hypot(l[0]-v[0],l[2]-v[2])/.479);
        else m.face(l,u,d,v,c);
      }
      m.face(a,b,q,r,mineral?0xded6c3:0x443f38);
      m.face(r,q,inner(b),inner(a),under);
      if(!m.near)continue;
      const d=mineral?.084:.065;
      const at=([x,h,z],k,v)=>[x+(side?s*k:0),h+v,z+(side?0:s*k)];
      const j0=at(a,.041,-nd-d),j1=at(b,.041,-nd-d);
      image(m,mineral?'soffit':'rafters',j0,j1,at(b,.041,-.033),at(a,.041,-.033),mineral?0xeee7d7:0xe8d8bd);
      m.face(j0,j1,at(b,-.227,-nd-d*.86),at(a,-.227,-nd-d*.86),under);
      // A clay roll is two narrow strips. The lighter side catches the sun
      // even when the repeated tile surface is viewed nearly edge on.
      for(let j=0;j<rolls;j++){
        const u=(j+.5)/rolls;
        const roll=(k,l,v)=>{
          const [x,h,z]=mix(A(k),B(k),u);
          return [x+(side?0:l),h+v,z+(side?l:0)];
        };
        const f=(l,v,z)=>at(roll(0,l,v),z,0);
        const c=tint(base,1+.064*sin(11.38*i+1.49*j+s*.623));
        const lo=mineral?.011:.018,hi=mineral?.103:.082;
        const C=f(0,hi,.046),A0=f(-.085,lo,.046),B0=f(.085,lo,.046);
        if(mineral){
          const p=f(-.059,hi-.022,.047),q=f(.059,hi-.022,.047);
          m.face(A0,p,q,B0,tint(c,.761));
          m.tri(p,q,C,tint(c,.902));
          m.face(A0,p,roll(1,-.053,hi-.043),roll(1,-.077,.016),tint(c,1.097));
          m.face(B0,q,roll(1,.053,hi-.043),roll(1,.077,.016),tint(c,.656));
        }else m.tri(A0,C,B0,tint(c,.78));
        m.face(A0,B0,f(.064,-.074,.055),f(-.064,-.074,.055),ridge);
        if(mineral||!small||j%2===0){
          for(let k=1;k<steps.length;k++){
            const u=k===1?C:roll(k-1,0,hi),v=roll(k,0,hi);
            const l=k===1?A0:roll(k-1,-.075,lo),r=k===1?B0:roll(k-1,.075,lo);
            m.face(l,u,v,roll(k,-.075,lo),tint(c,1.226));
            m.face(u,r,roll(k,.075,lo),v,tint(c,.723));
          }
        }
        if(j%2||small)continue;
        const end=f(0,-nd-.097,-.123),foot=down(inner(mix(a,b,u)),.129);
        m.beam(end,foot,.131,mineral?0xdfd5c4:0x6e6152);
        if(mineral)m.face(f(-.068,-nd-.175,-.063),f(.068,-nd-.175,-.063),
          f(.068,-nd-.039,-.063),f(-.068,-nd-.039,-.063),0xeadfc9);
      }
    }
  }
  for(const s of sides){
    strip(s,false);strip(s,true);
    const r=slope(1,hip,1),top=slope(1,1,1);
    const low=[s*e,r[1],0],peak=[s*e,top[1],0];
    for(const d of sides){
      const f=t=>slope((1+s)/2,t,d),mid=f(.721),end=f(hip);
      const c=mineral?0xd4caba:0xb7ac91;
      if(m.near&&!small){
        m.tri(low,end,mid,c);m.tri(low,mid,peak,tint(c,.94));
      }else m.tri(low,end,peak,c);
      if(!m.near)continue;
      const q=small?[0,hip,1]:[0,hip*.48,hip,.721,1];
      for(let j=1;j<q.length;j++){
        const u=f(q[j-1]),v=f(q[j]);
        m.beam(u,v,small?.214:.248,mineral?0xccc6b3:tint(base,1.35));
        if(q[j-1]<hip)m.beam([u[0],u[1]+.116,u[2]],[v[0],v[1]+.116,v[2]],.139,ridge);
        else m.beam([u[0],u[1]-.118,u[2]],[v[0],v[1]-.118,v[2]],.244,mineral?0xbdb6a8:0x594639);
      }
      const [x,y,z]=f(0);
      m.beam([x*.978,y+.045,z*.967],[x+s*.082,y+.267,z+.068*d],.211,ridge);
    }
    if(m.near){
      m.beam([s*e,r[1]+.062,-r[2]],[s*e,r[1]+.062,r[2]],.178,mineral?0xbeb5a1:0x614a35);
      m.beam(low,peak,.151,mineral?0xc0b49e:0x5b5043);
      m.box(s*e,0,.232,.238,peak[1]-.04,peak[1]+.324,ridge);
    }
  }
  const n=m.near?6:2;
  for(let i=0;i<n;i++){
    const p=slope(i/n,1,1),q=slope((i+1)/n,1,1);
    m.beam(p,q,small?.245:.312,mineral?0xe5dac7:tint(base,1.124));
    if(m.near)m.beam([p[0],p[1]+.162,0],[q[0],q[1]+.162,0],.182,ridge);
  }
  cap(m,0,0,W*.713,D*.709,y+.081,under);
  cover(m,0,0,W+.449,D+.449,y-(mineral?.465:1.097),y+h+.44,mineral?2.149:.746);
}

function spray(m,x,z,y,w,d,h,c,n) {
  const p=[];
  for(let i=0;i<n;i++){
    const t=2*PI*i/n,r=1+.163*sin(i*4.917+2.32*x);
    p.push([x+r*w*cos(t),y+h*(.452+.112*cos(i+z)),z+r*d*sin(t)]);
  }
  for(let i=0;i<n;i++){
    const u=p[i],v=p[(i+1)%n];
    m.tri([x+.096*w,y+h,z-.125*d],u,v,tint(c,1+.097*cos(i*5.618+x)));
    m.tri(v,u,[x,y,z],tint(c,.736+.063*cos(i*3.693+z)));
  }
}
// A tapered limb follows one or two bends. Its narrow end converges to
// one vertex, so omitting the seasonal leaf range still leaves a fine tip.
function bough(m,nodes,radii,bark,sides=3){
  const [x,y,z]=nodes[0],[u,v,w]=nodes.at(-1);
  const a=Math.atan2(w-z,u-x),b=Math.atan2(v-y,hypot(u-x,w-z));
  const p=(j,i)=>{
    const [x,y,z]=nodes[j],r=radii[j],t=i*2*PI/sides+.48;
    const s=r*sin(t),c=r*cos(t);
    return [x-c*sin(a)-s*cos(a)*sin(b),y+s*cos(b),z+c*cos(a)-s*sin(a)*sin(b)];
  };
  for(let i=0;i<sides;i++){
    const c=tint(bark,.927+.118*cos(2*PI*i/sides+.714));
    for(let j=1;j<nodes.length;j++){
      const a=p(j-1,i),b=p(j-1,i+1);
      if(!radii[j])m.tri(a,b,nodes[j],c);
      else m.face(a,b,p(j,i+1),p(j,i),c);
    }
  }
}
// Two intersecting tapered faces keep fine twigs visible from either side.
// Their bases are wide enough to survive the 2 cm mesh grid.
function twig(m,p,q,bark,r=.029){
  const [x,y,z]=p,a=Math.atan2(q[2]-z,q[0]-x);
  const b=Math.atan2(q[1]-y,hypot(q[0]-x,q[2]-z));
  const u=r*sin(a),v=r*cos(a),h=r*cos(b);
  m.tri([x+u,y,z-v],[x-u,y,z+v],q,bark);
  m.tri([x-v*sin(b),y+h,z-u*sin(b)],[x+v*sin(b),y-h,z+u*sin(b)],q,bark);
}
// The broad needle pads have two offset shoulders. The more irregular
// outer sprays break up their contour and remain visible in winter.
function needles(m,x,z,y,w,d,h,c){
  const pt=(j,k)=>{
    const a=(j%7)*2*PI/7+.239*k+x*.637,r=(k?.749:1)*(1+.091*sin(3*a+z));
    return [x+w*r*cos(a),y+h*((k?.744:.346)+.062*cos(a*3+z)),z+d*r*sin(a)];
  };
  const low=[x-.086*w,y,z],top=[x+.123*w,y+h,z+.114*d];
  for(let j=0;j<7;j++){
    const a=pt(j,0),b=pt(j+1,0),p=pt(j,1),q=pt(j+1,1);
    m.tri(a,b,low,tint(c,.79));
    m.face(a,b,q,p,tint(c,.923+.073*cos(j+z)));
    m.tri(p,top,q,tint(c,1.056+.065*sin(j*2+x)));
  }
}
function tree(m,x,z,b,h,sway,pine=false){
  const bark=pine?0x574234:0x635548;
  const root=[x,b-.451,z],knee=[x+sway*.39,b+h*.374,z+.194],tip=[x+sway,b+h*.892,z-.258];
  const r=h*(pine?.178:.187);
  if(!m.near){
    if(pine)m.beam(root,tip,.299,bark);
    else {
      bough(m,[root,knee,tip],[.21,.149,0],bark);
      for(let j=0;j<3;j++){
        const a=x+j*2.0944;
        twig(m,knee,[x+sway+.174*h*cos(a),b+h*(.725+.079*sin(a)),z+.172*h*sin(a)],bark,.094);
      }
    }
    if(pine)spray(m,tip[0],z,b+h*.301,r*1.533,r*1.421,h*.713,0x3c5939,6);
    else m.foliage(()=>spray(m,tip[0],z,b+h*.456,r*1.57,r*1.52,h*.55,0x658147,6));
    return;
  }
  m.rect(x+.245*sway,z,.858+abs(sway)*.493,.949,b+h*.61);
  cover(m,x+sway,z,h*.797,h*.778,b+h*.261,b+h*1.119,1.822);
  const lead=mix(knee,tip,.438);
  lead[0]+=.187*sin(x);lead[2]+=.231*cos(z);
  if(pine){
    m.beam(root,knee,.376,bark,6);m.beam(knee,tip,.245,bark,5);
  }else {
    const crown=[tip[0]+.387*sin(z),tip[1]+.045*h,tip[2]+.326*cos(x)];
    bough(m,[root,knee,lead,tip,crown],[.228,.184,.132,.057,0],bark,6);
    for(const s of sides)twig(m,mix(lead,tip,.651),
      [tip[0]+.078*h*s,tip[1]+.072*h,tip[2]+.083*h*cos(x)*s],bark,.043);
  }
  const n=pine?9:7;
  for(let i=0;i<n;i++){
    const a=i*2.4+x*.358,k=.84+.155*cos(i*.815+z);
    const t=.22+.71*i/n,y=b+h*(pine?.403+.506*i/n:.531+.369*i/n);
    const q=r*k*(pine?1.341-.781*t:1.115);
    const u=x+sway+q*cos(a),v=z+q*sin(a),fork=[u,y,v];
    if(pine){
      m.beam(mix(knee,tip,t-.217),fork,.131-.047*t,bark);
      const green=tint(0x426241,.997+.154*cos(i*4.26+z));
      needles(m,u,v,y-.103*h,1.184*q,1.048*q,.227*h,green);
      spray(m,u-q*.573*cos(a),v-q*.606*sin(a),y-.058*h,.893*q,.969*q,.251*h,tint(green,1.074),6);
    }else {
      const p=[u+.596*r*cos(a+.84),y+.096*h,v+.619*r*sin(a+.84)];
      const d=[u+.357*r*cos(a-1.18),y+.132*h,v+.413*r*sin(a-1.18)];
      const f=.146+.694*i/n;
      const origin=f<.438?mix(knee,lead,f/.438):mix(lead,tip,(f-.438)/.562);
      const elbow=mix(origin,fork,.518);
      elbow[0]+=.194*cos(a);elbow[1]+=.168*sin(4*a);elbow[2]-=.196*sin(a);
      const end=[u+.917*r*cos(a+.614),y+.134*h,v+.847*r*sin(a+.614)];
      bough(m,[origin,elbow,fork,p,end],[.087,.063,.049,.031,0],bark);
      bough(m,[fork,mix(fork,d,.514),d],[.046,.033,0],bark);
      const at=(origin,a,k,y)=>[origin[0]+k*r*cos(a),origin[1]+y*h,origin[2]+k*r*sin(a)];
      twig(m,elbow,at(elbow,a-1.172,.667,.088),bark,.045);
      twig(m,elbow,at(elbow,a+.751,.373,.129),bark);
      twig(m,p,at(p,a+1.649,.34,.041),bark);
      twig(m,mix(fork,p,.571),at(p,a-.19,.368,.015),bark);
      twig(m,mix(fork,d,.641),at(d,a-1.896,.427,.007),bark);
      twig(m,mix(fork,d,.329),at(d,a-.683,.293,-.011),bark);
      m.foliage(()=>{
        const c=tint(0x678543,.926+.141*sin(4.372*i+z));
        tuft(m,u,v,y-.129*h,q*1.127,q*1.08,.263*h,c,7);
        tuft(m,p[0],p[2],y-.036*h,q*.743,q*.857,.204*h,tint(c,1.096),6);
        tuft(m,d[0],d[2],y+.002*h,q*.693,q*.714,.169*h,tint(c,1.044),5);
      });
    }
  }
}
// Graduated edges on the branches and cup-shaped sprays preserve small
// irregular silhouettes without translucent billboard leaves.
function shaded(m,p,c){
  for(const i of [0,1,3,1,2,3])m.vertex(p[i],c[i],0,[.5,.5]);
}
function tuft(m,x,z,y,w,d,h,c,n=8){
  const a=x*.892-z*.437;
  const p=(i,k)=>{
    const t=2*PI*(i%n)/n+a+.114*k;
    const r=(k===0?.708:k===1?1:.76)*(1+.1*cos(3*t+z)+.05*sin(4*t+a));
    return [x+r*w*cos(t),y+h*(.172+.328*k+.051*sin(5*t+z)),z+r*d*sin(t)];
  };
  for(let i=0;i<n;i++){
    const b=tint(c,.941+.063*cos(i*3.183+a));
    const u=tint(b,.803),v=tint(b,1.144);
    m.tri([x,y,z],p(i,0),p(i+1,0),u);
    shaded(m,[p(i,0),p(i+1,0),p(i+1,1),p(i,1)],[u,u,b,b]);
    shaded(m,[p(i,1),p(i+1,1),p(i+1,2),p(i,2)],[b,b,v,v]);
    m.tri([x+.088*w,y+h,z+.051*d],p(i,2),p(i+1,2),v);
  }
}
// Slim, upright crowns break the roof line in the view across the yard.
// The ascending branch forks stay visible after the leaves have fallen.
function tallTree(m,x,z,b,h){
  const bark=0x655a50,green=0x566b41;
  const p=t=>[x+h*(.027*sin(t*4.5+x)-.014),b+t*h,z+.413*t*cos(x)];
  const base=[x,b-.143,z],high=p(.992);
  if(!m.near){
    bough(m,[base,p(.55),high],[.18,.112,0],bark);
    m.foliage(()=>spray(m,x,z,b+h*.32,1.41,1.548,h*.73,green,5));
    return;
  }
  m.rect(x-.18,z,1.563,1.257,b+h*.592);
  cover(m,x,z,4.521,4.743,b+h*.247,b+h*1.102,1.14);
  bough(m,[base,p(.24),p(.61),p(.79),high],[.177,.144,.109,.072,0],bark,5);
  for(let i=0;i<9;i++){
    const a=i*2.412+x,t=.252+i*.058,q=.929+.209*sin(a*1.68);
    const v=p(t),d=(k,v,q)=>[v[0]+k*cos(a+q),v[1]+h*(.152+.031*cos(a)),v[2]+k*sin(a+q)];
    const fork=d(.671*q,v,.131),end=d(.251*q,fork,-.079);
    bough(m,[v,fork,end],[.078,.053,0],tint(bark,1+.143*sin(a)));
    for(const s of sides){
      const tip=d(.833*q,fork,1.19*s);
      twig(m,fork,tip,bark,.044);
      twig(m,mix(fork,tip,.554),d(.374*q,fork,2.291*s),bark);
    }
    m.foliage(()=>tuft(m,fork[0],fork[2],fork[1]-h*.094,q*.957,q*1.031,h*.289,
      tint(green,.919+.141*sin(a)+t*.173),6));
  }
  m.foliage(()=>tuft(m,high[0],high[2],high[1]-h*.233,.971,.858,.273*h,0x718554,6));
}
function clippedFir(m,x,z,h,width){
  m.rect(x,z,width*1.728,width*1.716,h+.223);
  if(!m.near){
    spray(m,x,z,0,width,width,h,0x394629,6);
    return;
  }
  m.disc(x,z,.08,-.178,.89*h,0x524331,6);
  m.ring(x,z,.56*width,.54*width,.141,.132,.135,h-.121,0x354325,7);
  for(let i=0;i<5;i++){
    const u=i*.25,k=x+i*2.187,y=h*(.081+u*.69),r=width*(1-.645*u);
    for(let j=0;j<4;j++){
      const a=k+j*PI*.5+.179*cos(i*3+j);
      const X=x+r*.571*cos(a),Z=z+r*.572*sin(a),Y=y+.081*sin(3*a+z);
      const c=tint(0x415333,1+.141*sin(3.741*a+z)+.111*u);
      tuft(m,X,Z,Y,.662*r,.613*r,h*(.236+.042*cos(4.27*a)),c,6);
      if(i<4)twig(m,[x,y-.126,z],[X+.221*r*cos(a),Y+.261,Z+.221*r*sin(a)],0x564235,.055);
    }
  }
}
function youngFir(m,x,z,h,w){
  if(!m.near){
    spray(m,x,z,.08,w,w,h,0x414831,6);
    return;
  }
  m.rect(x,z,3.056*w,3.082*w,h+.186);
  bough(m,[[x-.065,-.106,z],[x,.276*h,z],[x-.011,h+.068,z+.094]],[.088,.064,0],0x514638,5);
  for(let i=0;i<6;i++){
    const y=h*(.154+.139*i),r=w*(1.189-.158*i);
    for(let j=0;j<5;j++){
      const a=j*PI*.4+i*2.13+x+.198*sin(j*4.87+i),l=r*(.931+.142*cos(j*5.789+i+z));
      const p=[x,y,z+.032],q=[x+l*cos(a),y+.231+.097*sin(j*4.89+i),z+l*sin(a)];
      const t=mix(p,q,.508);
      twig(m,p,q,0x5d4e39,.046);
      const c=tint(0x414b30,.956+.148*sin(j*5.671+i*3.535)+.027*i);
      tuft(m,t[0],t[2],t[1]-.233,l*.533,l*.466,.536,c,6);
      spray(m,q[0],q[2],q[1]-.161,l*.283,l*.293,.373,tint(c,1.071),5);
      if(i===5)continue;
      const k=a+.541;
      twig(m,t,[t[0]+.682*l*cos(k),t[1]+.329,t[2]+.619*l*sin(k)],0x495035);
    }
  }
}
function turfEdge(m,a,b,c,d,initial){
  if(!m.near)return;
  const along=(p,y)=>[p[0],y,p[1]];
  const n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/.178);
  for(let i=0;i<n;i++){
    const phase=i*5.812+initial;
    const u=mix(a,b,(i+.5)/n),x=u[0]+.032*cos(phase),z=u[1]+.033*sin(phase);
    const p=mix(a,b,i/n),q=mix(a,b,(i+1)/n);
    const A=along(p,.031),B=along(q,.031);
    const C=along(mix(c,d,(i+1)/n),.046),D=along(mix(c,d,i/n),.046);
    const col=tint(0xb3a584,.993+.074*sin(phase*6.397));
    m.turf(()=>shaded(m,[A,B,C,D],[0x897c50,0x8c7d51,0x7a864e,0x90935a]));
    if(i%3===2)continue;
    spray(m,x,z,.009,.108,.084,.076+.04*sin(phase*2.121),col,4);
  }
}


function hedge(m,x,z,y,w,d,h,c){
  m.rect(x,z,w*1.094,d*1.102,y+h+.04);
  if(!m.near){
    spray(m,x,z,y,w*.62,d*.625,h,c,5);
    return;
  }
  m.turf(()=>cap(m,x,z,w*.894,d*.897,y+.019,tint(c,.746)));
  tuft(m,x,z,y-.032,w*.537,d*.502,h,c);
  for(let i=0;i<5;i++){
    const a=i*PI*.4+x,r=.234+.064*sin(i+z);
    tuft(m,x+r*w*cos(a),z+r*d*sin(a),y+.153*h,w*.331,d*.327,h*(.811-.075*cos(a+z)),tint(c,1.083+.092*sin(a)),6);
  }
}
function post(m,x,z,b,y,r,stone=false,shod=true){
  const c=stone?limestone:red;
  if(!m.near){
    flat(m,x,z,r*2,b,y,c);
    m.face([x,b,z-r],[x,b,z+r],[x,y,z+r],[x,y,z-r],c);
    return;
  }
  m.rect(x,z,2.6*r,2.6*r,y+.275,b-.021);
  const foot=shod?b+.148:b;
  if(shod){
    m.ring(x,z,r*1.288,r*1.288,b-.062,1.23*r,1.23*r,foot-.055,0x918d7f,9,null);
    m.ring(x,z,r*1.23,r*1.23,foot-.055,r*1.25,r*1.25,foot,0xb3aea0,9);
  }
  const start=stone?0xaea495:0x89503d,top=stone?0xd2cabb:0x8e382b;
  const p=(i,r,y)=>[x+r*cos(i*PI/5),y,z+r*sin(i*PI/5)];
  for(let i=0;i<10;i++){
    const j=i+1,k=.978+.049*cos(i*1.335+x+z);
    const q=tint(start,k),v=tint(top,k);
    shaded(m,[p(i,r,foot),p(j,r,foot),p(j,r*.871,y),p(i,r*.871,y)],[q,q,v,v]);
  }
  m.box(x,z,r*2.13,r*2.13,y-.051,y+.113,stone?0xc3b7a7:russet);
}
// A stepped bracket head, tie beam and curved nose. The gallery is
// painted timber. The balcony in Josan carries a pale carved version.
function cornice(m,xs,z,y,t,stone=false,tiers=1){
  const w=xs.at(-1)-xs[0],c=stone?limestone:moss;
  if(!m.near){
    flat(m,0,z+.141,w+.483,y-.087,t,c);
    return;
  }
  m.box(0,z,w+.591,.292,y-.07,t,c);
  m.rect(0,z+.322,w+.859,1.073,t+.229,y-.118);
  m.box(0,z+.202,w+.693,.49,t-.118,t+.081,stone?0xc8bdad:russet);
  for(let i=0;i<xs.length;i++){
    const x=xs[i];
    if(i){
      const width=x-xs[i-1];
      flat(m,x-width/2,z+.169,width-.141,y-.041,t-.129,stone?0xfff8e9:0xe7dab9,stone?'scroll':'frieze');
      if(!stone)flat(m,x-width/2,z+.476,width-.189,t-.105,t+.057,0xbfb59d,'frieze');
    }
    for(let j=0;j<tiers;j++){
      const base=y+j*.176,u=.265+.175*j,d=.517+.177*j,flare=stone?cloud:0x537060;
      m.box(x,z+u,.587+.254*j,.155,base+.014,base+.126,c);
      m.box(x,z+d*.45,.185,d+.031,base-.028,base+.123,stone?limestone:russet);
      const p=a=>[x+a,base-.017,z+d*.704],q=a=>[x+a,base+.049,z+d+.128];
      const r=a=>[x+a,base+.212,z+d+.198],v=a=>[x+a,base+.142,z+d*.708];
      for(const s of sides)m.face(p(.083*s),q(.083*s),r(.083*s),v(.083*s),flare);
      m.face(p(-.083),p(.083),q(.083),q(-.083),tint(flare,.813));
      m.face(v(-.083),v(.083),r(.083),r(-.083),flare);
      image(m,stone?'stoneBud':'bloom',q(-.083),q(.083),r(.083),r(-.083));
    }
  }
}
function guard(m,x,z,w,y,stone,n){
  const body=stone?limestone:0x422b21,high=stone?y+.773:y+.876;
  if(!m.near){flat(m,x,z,w,y,y+.456,body);return;}
  m.rect(x,z,w+.146,.21,high+.076,y-.139);
  m.box(x,z,w+.121,.174,high-.105,high+.011,body);
  m.box(x,z,w,.159,y+.049,y+.136,tint(body,.921));
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    m.box(u,z,.118,.127,y,high+.082,body);
    if(!i)continue;
    const span=w/n,a=u-span*.5;
    if(stone){
      m.box(a,z,span-.084,.127,y+.387,y+.515,limestone);
      for(const d of sides)m.box(a+d*span*.288,z,.075,.076,y+.128,y+.427,0xcabdac);
    }else{
      m.box(a,z,span-.073,.102,y+.137,y+.358,0x563425);
      for(const s of sides)flat(m,a,z+s*.067,span-.132,y+.156,y+.331,0xd3c4af,'rail');
      m.box(a,z,span-.052,.106,y+.35,y+.411,0x513325);
    }
  }
}

function tabletFence(m,w,x,z,panels=9,sill=true){
  const c=0x8d4033;
  if(sill){
    m.box(x,z,w,.189,.124,.901,0xb1ab9e);
    m.box(x,z,w+.021,.217,.874,.947,0x9e9588);
  }
  const y=sill?.915:.231;
  m.rect(x,z,w+.035,.258,2.792);
  m.box(x,z,w,.132,y,y+.091,c);
  m.box(x,z,w,.137,2.317,2.398,c);
  if(m.near){
    m.box(x,z,w,.156,2.48,2.576,c);
    if(sill){
      flat(m,x,z+.101,w,.538,.562,0x888378);
      for(let i=0;i<3;i++)flat(m,x+w*(i-1)*.317,z+.103,.026,i%2?.572:.241,i%2?.869:.528,0x817d73);
    }
    for(let i=0;i<panels;i++){
      const u=x+w*((i+.5)/panels-.5);
      m.box(u,z,.055,.057,y+.036,2.602,c);
      m.tri([u-.052,2.59,z],[u+.052,2.59,z],[u,2.734,z],0x632f27);
    }
  }
}
function graniteMarker(m){
  const g=0xb8b4ac;
  m.rect(0,-.059,1.437,.977,2.455);
  m.box(0,0,1.422,.946,.185,.337,0x968e83);
  m.box(0,0,1.278,.824,.334,.436,0xb9afa0);
  m.box(0,0,.716,.416,.436,2.096,g);
  m.box(0,0,1.037,.586,2.077,2.148,0xa39c8e);
  m.box(0,0,1.213,.674,2.136,2.237,0xb5afa3);
  if(!m.near)return;
  flat(m,0,.226,.699,.459,2.079,0xfbf9f6,'cut');
  // A shallow granite hipped cap. Its corners sweep above the centre.
  for(const s of sides){
    const lip=[0,2.18,s*.407],ridge=[0,2.392,s*.024];
    for(const d of sides){
      const tip=[d*.701,2.234,s*.405],end=[d*.353,2.447,s*.025];
      m.face(lip,tip,end,ridge,0xb7afa4);
      m.face(lip,tip,[tip[0],2.146,tip[2]],[0,2.123,lip[2]],0x918a7f);
      m.beam(tip,end,.078,0xbcb6a8);
      m.beam(ridge,end,.067,0xc4baab);
    }
    m.tri([s*.701,2.234,.405],[s*.701,2.234,-.405],[s*.353,2.447,0],0xa79f90);
    m.face([s*.701,2.234,.405],[s*.701,2.234,-.405],[s*.701,2.146,-.405],[s*.701,2.146,.405],0x918a7f);
  }
}
function stoneNotice(m){
  m.rect(0,0,3.18,1.021,1.729);
  m.box(.424,0,2.185,.802,-.051,.248,0xb1aa9d);
  m.box(.424,0,1.92,.467,.217,.373,0x9c9587);
  m.box(.424,0,1.886,.341,.351,1.61,0xbab6ad);
  m.box(-1.128,0,.461,.291,-.061,1.118,0xaaa69f);
  if(!m.near)return;
  flat(m,.424,.193,1.826,.391,1.579,0xf7f2e8,'guide');
  flat(m,-1.128,.166,.35,.094,1.104,0xebe8e4,'name');
  for(let j=0;j<8;j++){
    const v=(i,s)=>[-1.128+.23*cos(i*PI/8),1.118+.223*sin(i*PI/8),.146*s];
    m.face(v(j,1),v(j+1,1),v(j+1,-1),v(j,-1),0xb8b4ac);
    for(const s of sides)m.tri(v(j,s),v(j+1,s),[-1.128,1.117,.146*s],0xaaa69f);
  }
}
// The protective shelter is separate from the taller stone lookout. Its
// exact offset north of the main entrance is inferred from the open bank.
function josanTablet(m){
  walk(m,0,0,5.277,4.732,-.214,.165,0x9c9284,0xc4b7a4);
  for(const s of sides){
    for(const d of sides)post(m,s*1.995,d*1.47,.165,2.693,.144);
    m.frame(s*1.995,0,-s*PI/2,()=>tabletFence(m,2.92,0,0));
    tabletFence(m,1.226,s*1.376,1.47,5);
    m.box(s*.795,1.47,.133,.173,.166,2.681,0x894137);
    m.frame(.791*s,1.47,s*1.198,()=>tabletFence(m,.721,-s*.359,0,3,false));
    m.frame(0,0,s===1?0:PI,()=>cornice(m,[-1.995,0,1.995],1.469,2.694,3.113));
  }
  tabletFence(m,3.984,0,-1.471,15);
  graniteMarker(m);
  roof(m,5.291,4.47,3.184,1.11,.216,{small:true,slateColor:0x506458});
  if(m.near){
    cover(m,0,0,4.681,4.12,2.379,3.102,.886);
    cap(m,0,0,4.058,3.021,2.98,0x48614b);
    for(let j=-2;j<=2;j++)m.box(.825*j,0,.117,2.88,2.907,3.102,0x6e3b30);
    m.box(0,1.491,1.522,.141,2.543,2.764,0x86382e);
    for(let i=0;i<55;i++){
      const x=1.756*sin(i*9.83),z=1.25*cos(i*2.712);
      if(abs(x)<.774&&z>-.567)continue;
      spray(m,x,z,.17,.087,.079,.09,tint(0x817961,.918+.24*sin(i)),5);
    }
  }
}

function glazing(m,x,z,w,y,t,bays,doors=false){
  const metal=0x493b35,edge=0x675548,glass=doors?0x564b50:0x495759;
  flat(m,x,z,w,y,t,metal);
  if(!m.near)return;
  const pitch=(w-.111)/bays;
  for(let i=0;i<bays;i++){
    const u=x+(i-(bays-1)/2)*pitch;
    flat(m,u,z+.024,pitch-.067,y+.087,t-.079,tint(glass,.954+.075*cos(3.2*i)));
    trim(m,u-pitch*.5,z+.089,.069,.092,y+.021,t-.02,metal);
    trim(m,u,z+.056,pitch-.071,.03,t-.487,t-.426,edge);
    flat(m,u,z+.027,pitch-.101,t-.41,t-.105,doors?0x6d6165:0x546666);
  }
  trim(m,x+w/2-.048,z+.092,.073,.097,y+.021,t-.02,metal);
  trim(m,x,z+.096,w,.097,t-.091,t+.022,edge);
  if(!doors){
    trim(m,x,z+.07,w,.075,y+.01,y+.111,0x51473d);
    return;
  }
  for(const s of sides){
    const u=x+s*.138;
    trim(m,u,z+.168,.053,.054,y+.82,y+1.318,0xbfab89);
    for(const a of [.823,1.275])trim(m,u,z+.131,.051,.112,y+a,y+a+.047,0x9f906e);
  }
}
function lamp(m,x,z,b,wall=false){
  const metal=0x3f3930;
  m.rect(x,z,.419,.411,b+1.51);
  if(!m.near)return;
  if(!wall){
    m.disc(x,z,.172,-.074,b+.21,0x716655,7);
    m.disc(x,z,.128,b+.174,b+1.141,metal,7);
    m.disc(x,z,.146,b+.812,b+1.003,0x716049,7);
    m.ring(x,z,.285,.285,b+1.389,.134,.134,b+1.517,0x3b3431,9);
    m.ring(x,z,.257,.257,b+.934,.158,.158,b+1.046,0x54493b,9);
  }else m.box(x,z-.084,.163,.21,b+.876,b+1.356,0x756454);
  m.disc(x,z,.136,b+1.039,b+1.369,0xd4c49b,7);
  for(const y of [1.012,1.353,1.431])m.disc(x,z,.161,b+y,b+y+.055,metal,8);
  for(const i of sides)for(const j of sides)m.box(x+i*.092,z+j*.098,.027,.028,b+1.068,b+1.36,metal);
}
// The dark central doors sit in the projecting bay of the T-shaped plan.
// A lower ridge joins the two side roofs just beneath a band of glazing.
function porch(m){
  m.frame(-.449,5.164,0,()=>{
    m.box(0,0,6.121,3.427,.148,3.695,limestone);
    m.rect(0,.061,6.147,3.632,3.74);
    m.box(0,1.731,4.102,.127,.28,3.185,0xb9aa9a);
    m.box(0,1.792,3.889,.126,.334,3.092,0x574b43);
    glazing(m,0,1.875,3.536,.364,2.903,4,true);
    for(const s of sides){
      m.frame(0,0,s*PI/2,()=>{
        glazing(m,.079,3.079,2.068,.945,2.981,2);
      });
      if(m.near)lamp(m,s*2.246,1.891,.869,true);
      post(m,s*2.864,1.697,.345,3.144,.196,true);
    }
    cornice(m,[-2.864,2.864],1.697,3.073,3.579,true,2);
    roof(m,7.829,4.923,3.681,1.172,.341,{mineral:true,small:true,step:.296});
    walk(m,0,2.449,5.862,1.375,.052,.361,0xb4a794,0xc8bda9);
    stair(m,0,3.136,5.869,.032,.361,2,.443,0xd8cdb9);
  });
  if(m.near){
    cover(m,-.449,7.341,7.961,1.853,2.797,3.828,.779);
    m.rect(-.449,7.073,4.142,.342,3.071);
    // Small raised ridge ornaments appear on the lower hipped roof.
    for(const s of sides){
      const x=-.449+2.279*s;
      m.beam([x,4.951,5.164],[x-.137*s,5.316,5.164],.161,0x456361);
      m.box(x-.183*s,5.164,.246,.224,5.197,5.337,0x4c6762);
    }
  }
}
function lookout(m){
  // Upper lookout and stone balustrade. Doorways behind the rail are
  // represented by shadowed openings, with an opaque backing on all sides.
  m.frame(-.417,-.256,0,()=>{
    m.box(0,0,10.316,7.928,2.974,6.173,0xb7ad9e);
    m.rect(0,0,10.438,8.025,6.181);
    for(const s of sides){
      m.frame(0,0,s===1?0:PI,()=>glazing(m,0,3.992,9.606,3.761,5.968,5));
      m.frame(0,0,s*PI/2,()=>glazing(m,0,5.192,7.228,4.324,5.976,4));
    }
    m.box(0,0,13.263,9.106,6.042,6.361,limestone);
    cover(m,0,0,13.336,9.171,5.924,6.389,2.65);
    if(m.near){
      m.box(0,0,13.103,8.934,5.903,6.068,0xb0b1a3);
      for(let i=-3;i<=3;i++)for(const s of sides)
        m.box(i*1.869,s*4.151,.205,.739,5.733,5.997,0xc3b9a8);
    }
    const xs=[-5.025,-1.675,1.675,5.025];
    for(const s of sides){
      m.frame(0,0,s===1?0:PI,()=>{
        guard(m,0,4.379,12.983,6.359,true,6);
        cornice(m,xs,3.376,8.307,8.926,true,2);
        for(const x of xs)post(m,x,3.376,6.357,8.343,.193,true,false);
        if(!m.near)return;
        m.box(0,1.256,10.017,.267,6.354,8.746,0xc5baaa);
        for(let j=-1;j<=1;j++)glazing(m,j*3.014,1.429,1.745,6.415,7.688,2);
      });
      m.frame(0,0,s*PI/2,()=>{
        guard(m,0,6.468,8.482,6.357,true,4);
        cornice(m,[-3.376,-1.123,1.123,3.376],5.028,8.306,8.912,true,2);
        for(const x of [-1.123,1.123])post(m,x,5.027,6.359,8.344,.192,true,false);
        if(m.near)m.box(0,4.929,2.51,.184,6.347,8.536,0xb4aa96);
      });
    }
    if(m.near){
      cap(m,0,0,10.477,7.431,8.637,0xd4cbbb);
      for(const x of xs)m.box(x,0,.188,7.598,8.465,8.751,0xb9ae9b);
      m.box(0,2.72,7.382,.161,8.451,8.656,0xada191);
      plaque(m,'seung',0,3.765,1.873,.759,7.914,true);
      m.disc(0,2.753,.186,8.369,8.475,0xe9dfce,12);
    }else m.box(0,0,10.047,2.61,6.355,8.652,0xb4aa99);
    roof(m,14.21,9.918,9.034,1.836,.562,{mineral:true,step:.341});
    if(m.near)for(const s of sides){
      const x=4.317*s;
      m.beam([x,11.011,0],[x-.115*s,11.599,0],.168,0x416765);
      m.box(x-.214*s,0,.362,.231,11.531,11.683,0x3d5958);
    }
  });
}
function annex(m){
  // The short rear rectangle is on the map. Its wall treatment, ridge
  // and the recessed covered link are inferred.
  m.box(-.472,-7.806,7.013,4.036,-.349,2.866,0xbdb39e);
  m.box(-.478,-5.334,6.224,1.063,.025,2.891,0x958c7f);
  m.rect(-.472,-7.795,7.11,4.179,3.275);
  m.rect(-.472,-5.316,6.324,1.156,2.916);
  m.frame(-.472,-7.806,0,()=>{
    m.frame(0,0,PI,()=>{
      glazing(m,0,2.054,1.695,.037,2.41,2,true);
      for(const s of sides)glazing(m,s*2.124,2.052,1.532,.844,2.354,2);
    });
    roof(m,7.756,4.875,2.908,1.141,.211,{mineral:true,small:true});
  });
}
// A narrow worn patch links the entrance paving to the road. The softer
// track turning past the guide stones is a reconstruction on level ground.
function wornPath(m,sections,seed){
  if(!m.near)return;
  const line=(i,t)=>{
    const [x,z,u,v]=sections[i];
    return [x+(u-x)*t,.026,z+(v-z)*t];
  };
  for(let i=0;i+1<sections.length;i++){
    const point=(j,k)=>line(j,k*.25);
    const tintAt=(j,k)=>tint(k===0||k===4?0x949158:0xb19e74,1+.06*cos(j*2.163+seed+k*3.211));
    for(let k=0;k<4;k++){
      const p=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]];
      m.turf(()=>shaded(m,p.map(([j,k])=>point(j,k)),p.map(([j,k])=>tintAt(j,k))));
    }
    for(const k of [0,1])for(let j=0;j<9;j++){
      const v=seed+2.679*i+j*4.296+k*.602;
      const t=(j+.312)/9,u=k+(k?1:-1)*.052*sin(v);
      const [x,y,z]=mix(line(i,u),line(i+1,u),t);
      if(j%4===2)spray(m,x,z,.018,.103,.076,.061,0xb4a183,4);
      else m.turf(()=>spray(m,x,z,.011,.143,.118,.084+.028*sin(v),tint(0x837944,.986+.117*sin(v)),4));
    }
  }
}
function frontGarden(m){
  // Patch of compacted ground between the low stair and w251126030.
  walk(m,-.449,13.193,3.204,8.492,-.211,.055,0xa7967d,0xc1ae92);
  wornPath(m,[[-2.166,17.387,1.181,17.387],[-2.071,19.025,.965,19.268],
    [-2.267,20.861,1.133,20.714],[-2.624,22.073,1.277,21.931]],6.079);
  wornPath(m,[[1.184,12.709,1.189,14.667],[3.871,12.068,4.636,13.842],
    [6.422,11.433,7.256,13.21],[8.65,10.345,9.809,11.771],[10.357,8.49,12.281,9.96],
    [10.924,7.04,13.266,8.001],[11.938,4.464,13.788,6.359],[13.968,2.446,14.349,4.748]],3.741);
  if(m.near)for(const s of sides) {
    m.box(-.449+s*1.647,13.19,.104,8.48,-.031,.093,0x9a9483);
    for(let i=1;i<=8;i++){
      const x=-.449+s*.803,z=9.012+i*.958;
      cap(m,x,z,1.57,.923,.083,tint(0xb6aa97,.967+.054*cos(4.74*i+s)));
    }
  }
  for(const s of sides){
    for(const i of [0,1]){
      const x=-.449+s*(3.385+i*3.187),z=i?7.489:9.982;
      hedge(m,x,z,0,1.345,1.384,1.343-abs(s)*.089,0x505e32);
      if(!i)lamp(m,x-1.292*s,z+.368,.364);
    }
    hedge(m,-.449+s*5.675,9.403,0,1.061,.945,.891,0x4d5e34);
    youngFir(m,-.449+s*5.20,7.612,3.627,1.041);
    const a=-.449+s*1.776,b=-.449+s*7.752;
    turfEdge(m,[a,9.28],[a,10.981],[-.449+s*3.67,8.677],[-.449+s*3.67,10.966],s);
    turfEdge(m,[a,10.982],[b,9.905],[a,9.208],[b,4.646],s*1.763);
  }
  tree(m,11.042,-8.336,0,9.14,.549);
  tree(m,21.134,9.795,0,8.47,-.571);
  tree(m,19.455,-4.813,0,10.511,.86,true);
  tree(m,.541,-14.683,0,8.05,-.171);
}
export function josanSeungjon(m){
  const w=17.214;
  m.box(0,-.748,w,8.407,-.319,3.746,limestone);
  m.box(0,-.748,w+.279,8.514,-.281,.364,0xaaa28f);
  m.rect(0,-.748,w+.306,8.72,3.767);
  for(const s of sides){
    m.frame(0,0,s*PI/2,()=>{
      for(let i=-1;i<=1;i++)glazing(m,-s*.75+2.351*i,8.642,1.902,.824,2.821,2);
      cornice(m,[-3.331,-1.109,1.109,3.331],8.576,3.071,3.594,true);
    });
    m.frame(0,0,PI,()=>glazing(m,s*6.201,4.989,3.416,.885,2.964,3));
    m.frame((s>0?5.632:-6.031),-.708,0,()=>{
      if(s>0)glazing(m,0,4.208,3.261,.774,2.947,3);
      else{
        // Only the end of the pale framed wall is visible at the left
        // of the reference view. Keep it on the mapped wing.
        glazing(m,1.155,4.208,1.863,.771,2.939,2);
        post(m,-.071,4.138,.32,3.125,.183,true);
        if(m.near){
          trim(m,-1.257,4.279,2.169,.153,.598,2.926,0xc6bcad);
          trim(m,-1.257,4.346,2.218,.117,2.608,2.727,0xd2c8b4);
          trim(m,-1.257,4.339,2.021,.079,2.538,2.591,0xb4a593);
          trim(m,-1.257,4.487,2.298,.178,.319,.673,0xb9ad99);
          trim(m,-1.257,4.499,2.312,.188,.988,1.125,0xd0c8b4);
          for(const q of sides)trim(m,-1.257+q*1.061,4.479,.173,.153,.626,1.079,0xb4a797);
        }
      }
      const width=s>0?5.534:4.889;
      cornice(m,s>0?[-width*.5,width*.5]:[-width*.5,-.071,width*.5],4.129,2.993,3.551,true,2);
      for(const q of sides)post(m,width*.5*q,4.138,.32,3.125,.189,true);
      roof(m,width+1.605,9.901,3.682,1.477,.322,{mineral:true,small:true,step:.33});
    });
  }
  annex(m);
  lookout(m);
  porch(m);
  m.frame(16.142,3.416,1.73,()=>josanTablet(m));
  m.frame(16.023,7.884,1.633,()=>stoneNotice(m));
  turfEdge(m,[14.45,7.391],[16.851,10.051],[14.883,6.568],[18.156,9.163],4.19);
  turfEdge(m,[16.851,10.051],[18.631,6.624],[16.448,9.413],[17.869,6.571],1.52);
  hedge(m,18.316,7.738,.007,1.105,1.342,.732,0x4b602f);
  frontGarden(m);
}


// Jongbuk Shrine. The approach runs through a two-level pavilion in
// the south wall. Mapped buildings start on either side of the inner yard.
const pinewood=0x683d29,ivory=0xe4d9bd,granite=0xbbaf99,loam=0xb39a75;
function openGallery(m){
  const deck=2.69,l=-3.393,r=-1.789,start=-6.211,end=.126,width=r-l;
  const n=m.near?16:5,step=(end-start)/n;
  // The western cutout continues to the back balustrade. The loft remains
  // separate from the plane at ground level all the way through the gate.
  function floor(x0,x1,z0,z1){
    const x=.5*(x0+x1),z=.5*(z0+z1),w=x1-x0,d=z1-z0;
    m.loft(x,z,w,d,deck,deck-.283);
    m.box(x,z,w,d,deck-.214,deck-.021,0x5d3226);
    if(!m.near)return;
    cover(m,x,z,w,d,deck-.618,deck-.01,.64);
    const n=Math.ceil(d/.331);
    for(let i=0;i<n;i++){
      const t=z0+(i+.5)*d/n,c=tint(0x92583a,.947+.086*sin(i*3.794+x));
      cap(m,x,t,w,d/n-.022,deck,c);
    }
    const k=Math.ceil(w/.862);
    for(let i=0;i<k;i++)m.box(x0+w*(i+.5)/k,z,.115,d-.021,deck-.354,deck-.207,0x523122);
  }
  floor(-4.722,l,-3.198,end);
  floor(r,4.722,-3.198,end);
  floor(-4.722,4.722,end,3.206);
  const center=(l+r)/2,base=.071,climb=u=>base+(deck-base)*(u-start)/(end-start);
  for(let i=0;i<n;i++){
    const z=start+step*(i+.5),h=climb(z+.5*step);
    walk(m,center,z,width,step,h-(m.near?.116:.241),h,0x613826,0x8d5639);
    if(m.near)m.box(center,z-step*.5+.046,width-.039,.074,h-.09,h+.022,0xac724a);
  }
  if(m.near){
    m.box(center,end+.057,width+.054,.102,.067,2.438,0x563527);
    m.rect(center,end+.073,width+.083,.183,2.555);
    for(const x of [l-.049,r+.049]){
      m.rect(x,(start+end)/2,.191,end-start+.152,deck+.969);
      m.beam([x,base-.019,start],[x,deck+.035,end],.183,pinewood);
      m.beam([x,base+.889,start],[x,deck+.902,end],.103,0x5d3021);
      for(let i=0;i<=8;i++){
        const z=start+(end-start)*i/8;
        m.box(x,z,.094,.109,climb(z)-.019,climb(z)+.91,0x704028);
      }
      m.box(x,(end-3.12)*.5,.092,end+3.12,deck+.795,deck+.913,0x663a25);
      for(let i=0;i<8;i++){
        const z=-3.1+i*.385;
        m.box(x+.041,z,.06,.068,deck,deck+.812,0x603320);
      }
    }
    for(const s of sides){
      const x=center+s*.487;
      m.beam([x,base+.023,start],[x,deck-.143,end],.182,0x4d3124);
      m.beam([x,.082,-.086],[x,1.846,-1.76],.121,0x674431);
    }
  }
  guard(m,0,3.158,9.343,deck,false,5);
  guard(m,(-4.671+l)/2,-3.123,l+4.671,deck,false,1);
  guard(m,(4.671+r)/2,-3.123,4.671-r,deck,false,4);
  for(const s of sides)m.frame(s*4.681,.012,PI/2,()=>guard(m,0,0,6.188,deck,false,4));
}
function sideDoor(m,x,z,w){
  const y=.136,t=2.263;
  m.box(x,z,w,.122,y,t,0xc7beac);
  m.rect(x,z,w+.04,.218,t+.047);
  if(!m.near)return;
  for(let i=0;i<9;i++){
    const u=x+w*((i+.5)/9-.5);
    for(const s of sides)flat(m,u,z+s*.081,w/9-.029,y+.019,t-.031,
      tint(0xe6dcc6,.94+.076*cos(i*1.712)));
  }
  for(const s of sides)m.box(x+s*(w/2-.024),z,.142,.19,y-.032,t+.039,russet);
  m.box(x,z,w+.181,.178,y-.036,y+.067,0x713e2b);
  m.box(x,z,w+.146,.173,t-.042,t+.066,0x552a1e);
}
function jongbukGate(m){
  walk(m,0,0,9.526,6.531,-.249,.136,0x867460,0xb0a68d);
  const xs=[-3.997,-1.589,1.589,3.997],zs=[-2.627,-.871,.871,2.627];
  openGallery(m);
  for(const s of sides){
    for(const x of xs)post(m,x,s*2.627,.134,5.167,.184);
    for(const z of [-.871,.871])post(m,3.997*s,z,.134,5.166,.17);
    m.frame(0,0,s===1?0:PI,()=>cornice(m,xs,2.627,5.142,5.723,false,2));
    m.frame(0,0,s*PI/2,()=>cornice(m,zs,3.997,5.142,5.723,false,2));
    // The pale doors at the sides stay closed, the two leaves of the
    // central bay fold back against their jambs.
    sideDoor(m,2.796*s,.909,2.278);
    m.frame(s*1.523,-.061,PI/2,()=>sideDoor(m,0,0,1.901));
    m.frame(s*4.003,0,PI/2,()=>{
      m.box(0,0,5.219,.162,.068,.351,russet);
      m.box(0,0,5.219,.104,1.372,1.503,0x6e432e);
      m.rect(0,0,5.237,.21,2.339);
      if(m.near)for(let i=0;i<10;i++)m.box((i-4.5)*.517,0,.077,.09,.29,2.423,0x5f3929);
    });
  }
  if(m.near){
    m.box(0,.953,8.013,.242,2.196,2.433,0x653724);
    cover(m,0,.998,8.071,.822,2.047,2.459,.411);
    for(const x of xs)m.box(x,0,.193,5.721,5.198,5.482,0x684133);
    for(const z of zs)m.box(0,z,8.772,.193,5.432,5.717,moss);
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const x=xs[i],u=xs[i+1],z=zs[j],v=zs[j+1];
      const hull=(a,b,y)=>[[a,y,z],[b,y,z],[b,y,v],[a,y,v]];
      cap(m,(x+u)/2,(z+v)/2,u-x,v-z,5.643,0x644936);
      image(m,'bloom',...hull(x+.521,u-.521,5.612),0xa3ad89);
    }
    for(const s of sides){
      for(let i=0;i<5;i++)if(i!==1||s!==-1)m.box((i-2)*2.333,3.151*s,.122,.181,2.333,3.162,0x503121);
    }
  }
  roof(m,11.575,8.918,5.816,2.154,.523,{slateColor:0x5c534b});
}

function shutters(m,x,z,w,y,t,leaves,high=false){
  const oak=0x5e4b3d;
  flat(m,x,z,w,y,t,0x313530);
  if(!m.near)return;
  const span=(w-.124)/leaves;
  for(let i=0;i<leaves;i++){
    const u=x+span*(i+.5-leaves/2);
    const floor=y+(high?.148:.398);
    flat(m,u,z+.031,span-.046,floor,t-.086,0xc9d2bc,'paper');
    flat(m,u,z+.028,span-.034,y+.065,floor-.019,0x47493d);
    trim(m,u-span/2,z+.071,.056,.081,y,t,oak);
    for(const v of [floor,t-.157])trim(m,u,z+.064,span-.037,.062,v-.042,v+.025,0x76654b);
    if(!high)trim(m,u,z+.059,span-.063,.056,y+.221,y+.262,0x726348);
  }
  trim(m,x+w*.5-.048,z+.071,.059,.081,y,t,oak);
  for(const s of sides)trim(m,x+s*(w*.5+.038),z+.105,.11,.128,y-.048,t+.061,0x824333);
  trim(m,x,z+.101,w+.218,.13,t-.037,t+.064,russet);
  trim(m,x,z+.125,w+.253,.14,y-.073,y+.044,0x674431);
}
function chimney(m,x,z,y){
  if(!m.near)return;
  m.box(x,z,.238,.281,y-.465,y+.563,0x9c8f7d);
  m.box(x,z,.289,.337,y+.518,y+.616,0x817565);
  flat(m,x,z+.154,.123,y+.331,y+.491,0x494238);
}
// Five bays in Yanghyondang. The two end rooms have solid plaster and
// smaller grilles. The main shrine behind has a documented span of 7.5 m.
function ceremonyHall(m,back){
  const b=back?2.439:.061,top=b+(back?.484:.524);
  const xs=back?[-3.75,-1.36,1.36,3.75]:[-5.444,-3.51,-1.211,1.211,3.51,5.444];
  const a=xs.at(-1),d=back?2.197:2.122,y=top+(back?2.981:2.621);
  const w=back?10.276:12.967,z=back?3.398:3.119;
  const g=back?3.32:w;
  walk(m,0,0,w,z*2,b-.168,top,0x9e9483,0xaca38f);
  stair(m,0,z,g,b,top,3,.372,granite);
  const recess=back?.619:.22,front=d-recess;
  m.box(0,-recess/2,a*2,d*2-recess,top,y+.279,ivory);
  m.rect(0,-recess/2,a*2+.23,d*2-recess+.346,y+.311);
  m.box(0,-recess/2,a*2+.061,2*d-recess+.057,top,top+.104,0x5d4431);
  for(const s of sides){
    for(const x of xs)post(m,x,d*s,top,y,.163);
    post(m,a*s,.014,top,y,.145);
    m.frame(0,0,s===1?0:PI,()=>cornice(m,xs,d,y,y+.544,false,back?2:1));
    m.frame(0,0,PI/2*s,()=>{
      cornice(m,[-d,0,d],a,y+.022,y+.529);
      if(m.near){
        trim(m,0,a+.072,2*d,.134,top+1.021,top+1.134,0x864533);
        for(const j of sides)shutters(m,j*d*.468,a+.027,d*.533,top+1.622,y-.201,2,true);
      }
    });
  }
  for(let i=0;i<xs.length-1;i++){
    const x=(xs[i]+xs[i+1])*.5,span=xs[i+1]-xs[i],room=!back&&(i===0||i===4);
    shutters(m,x,front+.025,span*(room?.571:.844),top+.093,y-(room?.394:.139),room?2:4);
    if(m.near){
      if(room)flat(m,x,front+.034,span*.593,y-.291,y-.131,0x453a32);
      m.frame(0,0,PI,()=>trim(m,x,d+.046,span-.106,.061,top+.956,top+1.069,0x904333));
    }
  }
  if(m.near){
    // The front fascia and the black board sit below the second bracket.
    plaque(m,back?'jongbuk':'yanghyon',0,d+.941,back?1.787:1.309,back?.685:.46,y-.128);
    for(const s of sides){
      if(back){
        m.box(s*(g/2+.107),z+.517,.202,1.132,b-.09,top+.034,0x9a8e76);
        m.rect(s*(g/2+.107),z+.517,.381,1.24,top+.741);
      }
      m.box(s*(a+.205),0,.264,d*2+.071,top+.022,top+.148,0x806851);
    }
    m.frame(0,0,PI,()=>row(m,0,z+.021,w,4,b+.031,top-.012,'ashlar',0xc8bda6));
    cover(m,0,d+.503,3.04,.961,y-.2,y+.635);
  }
  roof(m,back?10.517:13.249,back?7.207:6.951,y+.682,back?2.014:1.836,
    back?.42:.336,{slateColor:back?0x585550:0x69655d});
}
function wing(m,west){
  const a=west?5.466:4.747,b=1.943,base=.239,y=2.785;
  const xs=[-a,-a/2,0,a/2,a],w=2*a+1.238;
  m.box(0,0,w+.073,5.083,-.071,base,0x82735d,0,1,1,0xa89378);
  m.tread(0,0,w,4.998,base);
  const inset=west?1.013:.68;
  m.box(0,-inset/2,2*a,2*b-inset,base,y+.241,ivory);
  m.rect(0,-inset/2,2*a+.211,2*b-inset+.347,y+.32);
  for(const s of sides){
    for(const x of xs)post(m,x,s*b,base,y,.155);
    m.frame(0,0,s===1?0:PI,()=>cornice(m,xs,b,y,y+.431));
    m.frame(0,0,s*PI/2,()=>{
      const k=-s*inset*.5;
      post(m,k,a,base,y,.128);
      trim(m,k,a+.08,2*b-inset,.088,base+.817,base+.935,red);
      if(m.near)shutters(m,k-s*.741,a+.026,west?.855:.982,base+1.312,base+1.953,2,true);
      flat(m,0,a+.05,2*b,base,base+.161,0x886949);
      cornice(m,[-b,0,b],a,y+.026,y+.408);
    });
  }
  for(let i=0;i<4;i++){
    const u=a*(i-1.5)*.5;
    if(west&&i<2){
      // The west hall has a shadowed doorway next to a deep porch.
      const z=b-inset+.036,x=u-(i?.197:.482),w=i?1.282:1.029;
      flat(m,x,z,w,base+.082,y-.139,0x272321);
      if(m.near){
        for(const s of sides)trim(m,x+s*w*.5,z+.072,.079,.113,base+.042,y-.081,0x69402b);
        trim(m,x,z+.081,w+.14,.132,y-.149,y-.032,0x78422c);
        trim(m,x,z+.079,w,.093,base+.05,base+.166,0x68412c);
        for(let j=0;j<6;j++)flat(m,x+w*((j+.5)/6-.5),z+.027,w/6-.02,base+.178,y-.164,tint(0x36302c,.903+.079*cos(j*4.711)));
      }
    }else shutters(m,u,b-inset+.023,i===0?.976:1.268,base+.11,y-.221,i===1?2:1);
    if(m.near){
      trim(m,u+a*.203,b-inset+.073,.102,.093,base+.096,y,red);
      m.frame(0,0,PI,()=>trim(m,u,b+.067,a*.483,.086,base+.874,base+.977,red));
    }
  }
  if(m.near){
    m.box(.07,b-1.473,1.891,.134,y-.012,y+.222,moss);
    trim(m,0,b+.031,2*a,.216,base+.026,base+.188,0x65432e);
    trim(m,0,b+.066,2*a,.187,base+.128,base+.188,0x946549);
    for(let i=-4;i<=4;i++)trim(m,i*a*.236,b+.021,.152,.168,base+.018,base+.215,0x6a4732);
    m.box(0,b-.445,2*a+.177,1.092,base+.04,base+.149,0x5f3d2c);
    for(let i=0;i<=10;i++)cap(m,0,b+.016-i*.094,2*a+.174,.081,base+.172,tint(0x875736,.954+.047*cos(i*3.47)));
    m.tread(0,b-.445,2*a+.115,1.016,base+.172);
    m.frame(0,0,PI,()=>row(m,0,2.571,w,3,.024,base-.016,'ashlar',0xcebb93));
  }
  roof(m,west?13.024:11.833,5.886,y+.592,1.479,.272,{small:true,slateColor:0x666356});
  chimney(m,1.553,-.067,4.902);
}


// A narrow tiled crown covers the river stones. The boundary uses the
// surveyed corners of w533742473, including its two short north returns.
function gardenWall(m,a,b,y,t,{low=y-.372,raised=false}={}){
  span(m,a,b,l=>{
    const h=y+t,w=raised?.636:.514,e=w*.5,d=e+.143;
    m.rect(0,0,l+.037,d*2,h+.248);
    m.box(0,0,l,w,low,h-.104,0x92826a);
    const u=[-l/2,l/2],v=(x,z,q)=>[x,q,z];
    for(const s of sides){
      m.face(v(u[0],d*s,h-.103),v(u[1],d*s,h-.103),v(u[1],0,h+.132),v(u[0],0,h+.132),slate);
      if(!m.near)continue;
      const n=Math.max(1,Math.round(l/3.76));
      const rows=Math.ceil((h-low-.211)/1.16);
      for(let j=0;j<rows;j++){
        const z=s*(e+.029),f=k=>low+.043+(h-low-.211)*k/rows;
        row(m,0,z,l,n+(j%2),f(j),f(j+1),'ashlar',j?0xe7ddc7:0xd5c6aa);
      }
      row(m,0,d*s,l,Math.max(1,Math.round(l/1.832)),h-.198,h-.068,'rafters',0xe6d1ae);
      for(let i=0;i<n;i++){
        const x=l*((i+.5)/n-.5);
        m.wall(v(x-l/n/2,d*s,h-.071),v(x+l/n/2,d*s,h-.071),
          v(x-l/n/2,0,h+.166),v(x+l/n/2,0,h+.166),0x6f6a5f,TEX.tile,Math.round(l/n/.29),1);
      }
    }
    if(m.near){
      m.box(0,0,l+.063,w+.159,h-.273,h-.178,0x9a8f80);
      m.box(0,0,l+.042,.14,h+.12,h+.214,0x605d55);
    }
  });
}
function shrineTablet(m){
  const w=1.352,d=1.177;
  walk(m,0,0,3.543,3.217,-.097,.22,0x938473,0xaea28b);
  for(const s of sides){
    for(const v of sides)post(m,w*s,d*v,.22,2.42,.148);
    m.frame(0,0,s===1?0:PI,()=>{
      cornice(m,[-w,0,w],d,2.412,2.831,false,2);
      m.rect(0,d,w*2,.179,2.66);
      m.box(0,d,w*2,.131,1.183,1.328,0x754130);
      m.box(0,d,w*2,.132,.286,.397,0x633b2e);
      if(m.near)for(let i=-5;i<=5;i++)m.box(i*.217,d,.049,.044,.381,2.49,0x52311e);
    });
    m.frame(0,0,s*PI/2,()=>{
      m.rect(0,w,d*2,.189,2.659);
      m.box(0,w,d*2,.172,.23,.865,0x8f8672);
      m.box(0,w,d*2,.147,1.193,1.334,0x634032);
      if(m.near)for(let i=-4;i<=4;i++)m.box(i*.226,w,.044,.052,.861,2.427,russet);
    });
  }
  m.box(0,0,1.221,.86,.219,.434,0x6a6357);
  m.box(0,0,.722,.328,.431,2.244,0x655f55);
  m.rect(0,0,1.223,.86,2.334);
  m.box(0,0,1.043,.526,2.238,2.357,0x635c4d);
  if(m.near){
    for(let i=0;i<8;i++)for(let j=0;j<11;j++){
      const x=(i-3.5)*.067,y=.609+j*.128;
      if((7*i+3*j)%13>1)flat(m,x,.189,.034,y,y+.067,0x766f61);
    }
    m.box(0,d,2.639,.181,2.214,2.31,0x493127);
    cover(m,0,0,3.316,2.948,2.168,2.471);
  }
  roof(m,4.628,3.986,2.936,1.021,.236,{small:true});
  for(const s of sides)gardenWall(m,[s*1.267,d],[s*3.938,d],.065,1.081);
}
function terrace(m){
  const front=-14.506,depth=15.244,t=2.439,w=3.788;
  walk(m,.008,front-depth/2,38.68,depth,.327,t,0x9d8765,0xb29a74);
  stair(m,0,front,w,.061,t,14,.389,0xb9aa8f);
  for(const s of sides){
    const x=s*10.579,lower=front+8*.389;
    walk(m,x,front+1.556,17.129,3.112,-.06,1.081,0x917f66,0x908760);
    const inner=2.007*s,outer=19.173*s;
    gardenWall(m,[inner,front+.081],[outer,front+.081],t,.808,{low:1.031,raised:true});
    gardenWall(m,[inner,lower+.041],[outer,lower+.041],1.083,.306,{low:-.043});
    if(m.near){
      for(let i=0;i<4;i++){
        const x=s*(4.177+i*4.171);
        hedge(m,x,front+1.546,1.099,1.586,1.331,.706,0x556637);
      }
    }
    // Sloping kerbs sit beside the stairs. Keep a full stride between
    // their inner faces and the broad approaches from the two halls.
    const z0=front+.213,z1=front+14*.389+.142;
    m.rect(s*2.031,(z0+z1)/2,.443,z1-z0+.673,t+.973);
    m.beam([s*2.031,t+.331,z0],[s*2.031,.496,z1],.362,0xb8a98f);
    for(let i=0;i<7;i++){
      const z=z0+(z1-z0)*(i+.5)/7,h=t+.305-(t-.11)*(i+.419)/7;
      m.box(s*2.031,z,.347,(z1-z0)/7+.004,-.072,h,0x908371);
    }
    for(const [z,h] of [[z0,t],[z1,.085]]){
      m.box(s*2.031,z,.507,.584,h-.071,h+.668,0xb6a68b);
      m.box(s*2.031,z,.568,.609,h+.623,h+.743,0xc3b397);
    }
  }
}
function boundary(m){
  const a=[-21.799,30.072],b=[-19.564,-27.344],c=[-17.972,-30.277];
  const d=[18.008,-30.434],e=[20.194,-28.253],f=[19.913,32.004];
  gardenWall(m,a,[-4.279,30.881],0,1.426);
  gardenWall(m,[3.461,31.239],f,0,1.425);
  for(const [p,q] of [[b,c],[c,d],[d,e]])gardenWall(m,p,q,2.432,1.673,{low:1.381});
  for(const [p,q] of [[a,b],[f,e]]){
    const z=h=>mix(p,q,(h-p[1])/(q[1]-p[1]));
    gardenWall(m,p,z(-11.297),0,1.596);
    gardenWall(m,z(-11.297),z(-14.233),1.097,1.514,{low:-.12});
    gardenWall(m,z(-14.233),q,2.431,1.539,{low:.027});
  }
}
function gateApron(m){
  if(!m.near)return;
  // The middle stays below the existing 2.1 m footpath, whose first
  // segment bends a little to the west at the centre of the gallery.
  const bands=[[32.251,5.18],[33.775,5.476],[35.12,4.352],[36.838,2.446]];
  const worn=(k,i)=>{
    const [z,w]=bands[k],u=i/6,x=-.411-.10366*(z-31.092);
    const d=.138*cos(i*1.838+k);
    return [x+w*u+d,.034,z+.224*cos(i*2.6+k)];
  };
  for(let j=0;j+1<bands.length;j++)for(let i=-6;i<6;i++){
    const v=[worn(j,i),worn(j,i+1),worn(j+1,i+1),worn(j+1,i)];
    const t=k=>tint(0xb2a07d,1-.126*(abs(k)/6)**3+.041*cos(k*6.62-j));
    shaded(m,v,[t(i),t(i+1),t(i+1),t(i)]);
  }
  for(const s of sides){
    // Tufts and pale pebbles trace the changing width of the verge.
    for(let j=0;j<38;j++){
      const t=j/38,x=-.671+s*(5.008-2.338*t**2+.324*sin(j*4.322));
      const z=33.17+t*3.515+.144*cos(j*1.07);
      if(j%3){
        const v=.16+.061*sin(j*1.416);
        m.turf(()=>spray(m,x,z,.014,v,v*.799,.091+.037*sin(1.583*j),tint(0x737a3e,1+.151*sin(j+s)),4));
      }else spray(m,x,z,.018,.086,.074,.071,tint(0xb6a689,1+.132*sin(j)),4);
    }
  }
}
function courtyard(m){
  // A pale compacted court and the two low beds with white stone edging
  // repeat the axial approach in the view of Yanghyondang.
  walk(m,-.547,9.164,40.147,41.23,-.17,.061,0x9d8b73,loam);
  if(!m.near)return;
  gateApron(m);
  for(const s of sides){
    const x=s*4.145,z=13.237,d=6.612,w=2.989;
    m.turf(()=>cap(m,x,z,w,d,.091,0x938554));
    for(const a of sides){
      for(const v of sides){
        const l=a===1?w:d,n=Math.ceil(l/.214);
        for(let i=0;i<n;i++){
          const u=l*((i+.5)/n-.5),q=.023*sin(61*i+v*1.72);
          const X=x+(a===1?u:v*w*.5+q),Z=z+(a===1?v*d*.5+q:u);
          spray(m,X,Z,.071,.124,.111,.101+.031*cos(3.786*i),tint(0xdbceae,.96+.12*cos(4.836*i+s)),4);
        }
      }
    }
    clippedFir(m,x-.351*s,11.024,1.785,.427);
    clippedFir(m,x+.322*s,15.411,1.446,.364);
    for(let i=0;i<14;i++){
      const u=x+.967*cos(5.153*i+z),v=z+2.32*sin(i+1.525);
      m.turf(()=>spray(m,u,v,.091,.166,.19,.154,tint(0x788540,1+.13*cos(i*3.292)),5));
    }
    for(let j=0;j<7;j++){
      const u=s*(4.597+j*2.294),v=32.432+u*.047;
      hedge(m,u,v,.017,2.31,1.147,.826+.089*sin(j*1.637),0x415428);
    }
    for(let j=0;j<35;j++){
      const u=(s===1?11.173:-12.786)+.143*cos(3.714*j),v=8.794+.318*j;
      spray(m,u,v,.069,.182,.153,.094+.036*sin(j*1.282),tint(0xc8b592,.976+.123*cos(4.84*j)),4);
    }
    for(let j=0;j<25;j++){
      const x=s*(1.987+.468*j),z=18.237+2.791*cos(j*5.761+s);
      if(abs(x)>8.6)continue;
      const v=.122+.137*sin(2.72*j)**2;
      const a=[x-v,.084,z+.018],b=[x,.084,z+.141],c=[x+v,.084,z+.044],d=[x,.084,z-.117];
      shaded(m,[a,b,c,d],[0xac9370,loam,0xa99172,loam]);
    }
  }
}
export function kyongsongJongbuk(m){
  courtyard(m);
  boundary(m);
  terrace(m);
  m.frame(-.409,31.059,2.656*DEG,()=>jongbukGate(m));
  ceremonyHall(m,false);
  m.frame(.559,-22.36,-1.31*DEG,()=>ceremonyHall(m,true));
  m.frame(-15.657,14.029,-87.564*DEG,()=>wing(m,true));
  m.frame(13.817,13.917,90.297*DEG,()=>wing(m,false));
  m.frame(15.317,-4.127,0,()=>shrineTablet(m));
  tree(m,-14.552,-.91,.063,11.317,.417);
  tree(m,-15.531,-19.921,2.437,12.841,-.614,true);
  tree(m,14.521,-24.152,2.439,11.081,.948);
  tree(m,12.334,-7.451,.074,9.906,-.809);
  tree(m,-14.441,25.269,.061,9.633,.771);
  tree(m,18.118,24.817,.017,8.988,-.359,true);
  tallTree(m,-9.018,-24.947,2.441,13.347);
  tallTree(m,9.641,-24.619,2.439,14.158);
  tallTree(m,-11.313,-5.367,.061,10.498);
}
