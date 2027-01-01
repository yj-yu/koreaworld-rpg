// Seungam's historic school and the Balhae stone rows near Hoemun-ri.
// The school faces east. The platform at Hoemun is reconstructed on
// approximate terrain from the measured north-south excavation plan.
import {PI,TAU,cos,sin,hypot,mix,tint,TEX} from './model-kit.mjs';

const sides=[-1,1],cloud=0xeee4d4,slate=0x645f57;
const red=0x9c4134,russet=0x71392a,granite=0xb2a18c,iron=0x443e34;
const art={
  main:[10,5,5,96,185],west:[10,101,5,192,185],lime:[10,199,4,211,186],marker:[10,215,4,251,186],frieze:[10,5,194,251,250],
  basalt:[11,5,4,124,127],broken:[11,131,4,250,127],rubble:[11,4,132,252,189],soil:[11,5,196,251,251],
  plank:[12,5,5,114,168],rail:[12,125,5,149,40],rose:[12,124,49,164,113],bracket:[12,125,49,250,113],
  beam:[12,125,124,251,170],rafters:[12,4,179,252,250]
};
const uv=([i,j])=>[(i-2.304)/251.392,1-(j-2.304)/251.392];
function image(m,key,a,b,c,d,color=0xffffff){
  const [cell,x,y,u,v]=art[key];
  m.face(a,b,c,d,color,cell,[[x,v],[u,v],[u,y],[x,y]].map(uv));
}
function flat(m,x,z,w,y,t,c,mark){
  const a=x-w/2,b=x+w/2,pts=[[a,y,z],[b,y,z],[b,t,z],[a,t,z]];
  if(mark)image(m,mark,...pts,c);
  else m.face(...pts,c);
}
function cap(m,x,z,w,d,y,c){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z+d/2],[b,y,z+d/2],[b,y,z-d/2],[a,y,z-d/2],c);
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
// The curved hips end below the paired gables. The lower course of rafter
// ends follows the rim, including the lifted last two rows at each corner.
function roof(m,W,D,y,h,rise,{hip=.42,small=false,slateColor=slate,step=.341}={}){
  const a=W*.5,b=D*.5,e=a-Math.min(a*.486,b*.553),base=slateColor;
  const ridge=tint(base,.836),under=0x4a443b;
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
      m.face(a,b,q,r,0x443f38);
      m.face(r,q,inner(b),inner(a),under);
      if(!m.near)continue;
      const d=.065;
      const at=([x,h,z],k,v)=>[x+(side?s*k:0),h+v,z+(side?0:s*k)];
      const j0=at(a,.041,-nd-d),j1=at(b,.041,-nd-d);
      image(m,'rafters',j0,j1,at(b,.041,-.033),at(a,.041,-.033),0xe8d8bd);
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
        const lo=.018,hi=.082;
        const C=f(0,hi,.046),A0=f(-.085,lo,.046),B0=f(.085,lo,.046);
        m.tri(A0,C,B0,tint(c,.78));
        m.face(A0,B0,f(.064,-.074,.055),f(-.064,-.074,.055),ridge);
        if(!small||j%2===0){
          for(let k=1;k<steps.length;k++){
            const u=k===1?C:roll(k-1,0,hi),v=roll(k,0,hi);
            const l=k===1?A0:roll(k-1,-.075,lo),r=k===1?B0:roll(k-1,.075,lo);
            m.face(l,u,v,roll(k,-.075,lo),tint(c,1.226));
            m.face(u,r,roll(k,.075,lo),v,tint(c,.723));
          }
        }
        if(j%2||small)continue;
        const end=f(0,-nd-.097,-.123),foot=down(inner(mix(a,b,u)),.129);
        m.beam(end,foot,.131,0x6e6152);
      }
    }
  }
  for(const s of sides){
    strip(s,false);strip(s,true);
    const r=slope(1,hip,1),top=slope(1,1,1);
    const low=[s*e,r[1],0],peak=[s*e,top[1],0];
    for(const d of sides){
      const f=t=>slope((1+s)/2,t,d),mid=f(.721),end=f(hip);
      const c=0xb7ac91;
      if(m.near&&!small){
        m.tri(low,end,mid,c);m.tri(low,mid,peak,tint(c,.94));
      }else m.tri(low,end,peak,c);
      if(!m.near)continue;
      const q=small?[0,hip,1]:[0,hip*.48,hip,.721,1];
      for(let j=1;j<q.length;j++){
        const u=f(q[j-1]),v=f(q[j]);
        m.beam(u,v,small?.214:.248,tint(base,1.35));
        if(q[j-1]<hip)m.beam([u[0],u[1]+.116,u[2]],[v[0],v[1]+.116,v[2]],.139,ridge);
        else m.beam([u[0],u[1]-.118,u[2]],[v[0],v[1]-.118,v[2]],.244,0x594639);
      }
      const [x,y,z]=f(0);
      m.beam([x*.978,y+.045,z*.967],[x+s*.082,y+.267,z+.068*d],.211,ridge);
    }
    if(m.near){
      m.beam([s*e,r[1]+.062,-r[2]],[s*e,r[1]+.062,r[2]],.178,0x614a35);
      m.beam(low,peak,.151,0x5b5043);
      m.box(s*e,0,.232,.238,peak[1]-.04,peak[1]+.324,ridge);
    }
  }
  const n=m.near?6:2;
  for(let i=0;i<n;i++){
    const p=slope(i/n,1,1),q=slope((i+1)/n,1,1);
    m.beam(p,q,small?.245:.312,tint(base,1.124));
    if(m.near)m.beam([p[0],p[1]+.162,0],[q[0],q[1]+.162,0],.182,ridge);
  }
  cap(m,0,0,W*.713,D*.709,y+.081,under);
  cover(m,0,0,W+.449,D+.449,y-.97,y+h+.44,1.08);
}

function shaded(m,p,c){
  for(const i of [0,1,3,1,2,3])m.vertex(p[i],c[i],0,[.5,.5]);
}
const variable=n=>{const v=sin(n*12.987+4.112)*24652.31;return v-Math.floor(v);};
function bough(m,p,q,r,s,c) {
  // Open, tapered limbs. The small tips are triangles, so no nearly
  // coincident vertices survive the two-centimetre position quantizer.
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
  const b=Math.atan2(hypot(q[2]-p[2],q[0]-p[0]),q[1]-p[1]);
  const point=([x,y,z],R,k)=>{
    const u=R*cos(k),v=R*sin(k);
    return [x+u*cos(a)*cos(b)-v*sin(a),y-u*sin(b),z+u*sin(a)*cos(b)+v*cos(a)];
  };
  const n=r>.125?5:3;
  for(let i=0;i<n;i++) {
    const u=i*TAU/n,v=(i+1)*TAU/n;
    if(!s)m.tri(point(p,r,v),point(p,r,u),q,c);
    else m.face(point(p,r,v),point(p,r,u),point(q,s,u),point(q,s,v),c);
  }
}
function crown(m,x,y,z,w,h,d,seed,col) {
  const n=m.near?8:4,phase=seed*3.2;
  const peak=[x+.13*w,y+h,z-.063*d],bottom=[x-.09*w,y-h*.81,z];
  const v=(i,l)=>{
    const t=i*TAU/n+phase+l*.19,s=.76+variable(seed*2+i%n)*.34;
    return [x+w*s*cos(t),y+h*(l?.32:-.24)+.2*h*variable(i%n+seed),z+d*s*sin(t)];
  };
  for(let i=0;i<n;i++) {
    const a=v(i,0),b=v(i+1,0),c=v(i+1,1),d=v(i,1);
    m.tri(a,b,bottom,tint(col,.76));
    if(m.near) {
      m.face(b,a,d,c,tint(col,.83+.21*variable(i+seed)));
      m.tri(c,d,peak,tint(col,1+.14*variable(i+8*seed)));
    }else m.tri(b,a,peak,col);
  }
}
function tree(m,x,y,z,h,k,wash=false) {
  const bark=tint(0x655040,.84+.19*variable(k)),snow=0x8b7461;
  const foot=[x,y-.78,z],stub=[x+.04,y+.92,z-.02],fork=[x+.14*cos(k),y+h*.34,z+.12*sin(k)];
  const r=.019*h;
  if(!m.near) {
    m.beam(foot,[x,y+h*.72,z],.029*h,bark,3);
    m.foliage(()=>crown(m,x,y+h*.71,z,h*.298,h*.369,h*.264,k,0x708944));
    return;
  }
  m.rect(x,z,.53,.54,h*.58+y);
  // The armature extends beyond the trunk. Keep the walking camera
  // outside the first fork without adding a wall at pedestrian height.
  m.rect(x,z,h*.57,h*.57,h*.991+y,y+2.257);
  m.rect(x,z,h*.262,h*.265,h*.984+y,y+2.231);
  bough(m,foot,stub,r*1.26,r,wash?snow:bark);
  bough(m,stub,fork,r*1.045,r*.77,bark);
  const colours=[0x687f3e,0x697f36,0x819947,0x667e43,0x728f47];
  for(let i=0;i<5;i++) {
    const a=k+i*2.416,s=.9+.18*variable(k+i),u=i===4?.38:s;
    const p=(t,b,q=0)=>[fork[0]+t*h*cos(a+q),y+b*h,fork[2]+t*h*sin(a+q)];
    const bend=p(.116*u,.486+i*.025),arm=p(.222*u,.616+i*.042,.16);
    bough(m,fork,bend,.075,.054,bark);bough(m,bend,arm,.054,.034,bark);
    bough(m,bend,p(.238*u,.62+.059*i,-.28),.035,0,bark);
    bough(m,arm,p(.298*u,.716+i*.046,.35),.028,0,bark);
    bough(m,arm,p(.226*u,.79+i*.046,-.11),.032,0,bark);
    const [a1,b1,c1]=p(.173*u,.646+i*.039,.126);
    if(i===1||i===3){
      const [u,v,w]=p(.225*s,.573+i*.042,-.156);
      bough(m,bend,[u,v,w],.045,0,bark);
      m.foliage(()=>crown(m,u,v,w,.111*h,.122*h,.087*h,k+i-1,colours[(k+i+2)%5]));
    }
    m.foliage(()=>crown(m,a1,b1,c1,h*(.132+.059*variable(k-i)),h*(.151+.084*variable(6*k+i)),h*(.119+.07*variable(k+i)),k+i,colours[(i+k)%5]));
  }
}
function scrub(m,x,y,z,w,k) {
  if(!m.near)return;
  bough(m,[x,y-.274*w,z],[x,y+.48*w,z],.054,.027,0x5f513d);
  // A broad skirt, staggered midway ring and small domed top.
  const c=k%2?0x4c6545:0x526844;
  const p=(i,j)=>{
    const a=i*.25*PI+k+.081*j,b=(.9+variable(k+i%8)*.163)*w;
    const t=[.446,.523,.314][j]*b;
    return [x+t*cos(a),y+[-.29,.398,.722][j]*b,z+t*sin(a)];
  };
  for(let i=0;i<8;i++){
    const a=p(i,1),b=p(i+1,1),d=p(i,2),q=p(i+1,2);
    m.face(p(i,0),p(i+1,0),b,a,tint(c,.817+.132*variable(i+k)));
    m.face(a,b,q,d,tint(c,.902+.158*variable(i+7*k)));
    m.tri(q,d,[x+.057*w,y+.835*w,z],tint(c,1.116));
  }
  if(w>1.01)m.rect(x,z,1.113*w,1.113*w,y+.913*w,y-.56*w);
}

// At Seungam the front sill, not the ridge, establishes the five equal
// bays. The lower three-bay shrine is turned inwards to look across the yard.
function head(m,x,z,y,span,gate){
  if(!m.near)return;
  m.frame(x,z,0,()=>{
    m.box(0,0,.434,.456,y-.081,y+.101,gate?0x873f36:0x8d5a43);
    for(let i=0;i<(gate?2:3);i++){
      const t=y+.114+i*(gate?.192:.155),a=.28+.092*i,b=(gate?.449+.402*i:.36+.218*i)*span;
      const c=gate?[0x6c886f,0x994837,0x496758][i]:[0x9c8665,0x784931,0xb49b78][i];
      const z=.127*i,p=(s,k)=>[s*(a+.114*k),t+.169*k,z+.146];
      m.face(p(-1,0),p(1,0),p(1,1),p(-1,1),c);
      for(const s of sides){
        const a0=p(s,0),a1=p(s,1);
        m.face(a0,a1,[a1[0],a1[1],z-.134],[a0[0],a0[1],z-.134],tint(c,.66));
      }
      const h=t+.179;
      m.box(0,(b-.182)*.5,.152,b+.182,t+.017,h,tint(c,.84));
      flat(m,0,b+.018,.164,t+.01,h+.014,gate?0xf4e0c9:0xe0cda5,'rose');
    }
    for(const s of sides)m.beam([s*.174,y+.197,.419],[s*.416,y+.675,.419],.101,russet);
  });
}
function post(m,x,z,y,t,rad,foot,color=red){
  if(!m.near){
    m.box(x,z,rad*1.86,rad*1.86,y,t,color);
    return;
  }
  if(foot){
    m.ring(x,z,foot,foot,y-.022,foot*.934,foot*.934,y+.126,granite,8,tint(granite,1.24),.219);
    m.ring(x,z,foot*.922,foot*.922,y+.115,rad+.036,rad+.036,y+.195,0xc3b79d,8,null,.219);
  }
  m.ring(x,z,rad,rad,y+(foot?.158:0),rad*.878,rad*.878,t,color,10,null,.237);
  m.ring(x,z,rad*.961,rad*.961,t-.274,rad*.962,rad*.962,t-.179,tint(color,.795),8,null,.137);
}
function leaves(m,x,z,w,y,t,key){
  if(!m.near){
    flat(m,x,z+.023,w,y,t,0xe5e0d6,key);
    return;
  }
  const c=key==='plank'?0x773e30:0x64422d;
  m.box(x,z+.048,w+.164,.11,y-.068,t+.07,tint(c,.67));
  flat(m,x,z+.123,w,y,t,0xfdf9e9,key);
  for(const s of sides)m.box(x+s*(w+.061)*.5,z+.107,.068,.104,y-.069,t+.057,c);
  m.box(x,z+.132,w+.118,.108,t-.052,t+.048,c);
  m.box(x,z+.117,.041,.058,y,t-.021,key==='main'?0x595637:c);
  m.box(x,z+.151,w+.14,.159,y-.053,y+.037,tint(c,.84));
  for(const s of sides){
    const p=x+s*w*.071,h=y+(t-y)*.417;
    flat(m,p,z+.139,.055,h-.051,h+.044,iron);
    m.beam([p-.034,h,z+.161],[p+.034,h,z+.161],.041,0xb29b68);
  }
}
function hall(m,main){
  const base=main?1.042:-5.651,wall=main?3.15:1.823,half=main?5.75:4.349;
  const front=main?5:3,end=main?3:2,capY=main?4.092:-2.773;
  const sw=main?14.979:11.124,sd=main?9.765:5.705;
  const wood=main?0x977759:0xae7e4f;
  m.box(0,0,2*half-.081,2*wall-.104,base-.045,capY+.723,cloud);
  m.rect(0,0,half*2+.483,wall*2+.485,capY+.876);
  for(let j=0;j<4;j++){
    const z=j%2?half:wall,w=j%2?wall*2:half*2,bays=j%2?end:front;
    const mod=w/bays;
    m.frame(0,0,PI*j/2,()=>{
      for(let i=0;i<bays;i++){
        const x=(i+.5)*mod-w*.5;
        if(m.near)flat(m,x,z-.022,mod,base+.026,capY+.384,0xfff8ed,'lime');
        if(!j)leaves(m,x,z,main?1.398:1.339,base+.316,capY-.245,main?'main':'west');
      }
      const lintelY=capY-.112,width=w+.566;
      m.box(0,z,width,.326,lintelY,capY+.695,wood);
      if(m.near){
        m.box(0,z+.023,w,.099,base+.201,base+.308,0x5e3829);
        m.box(0,z+.117,w+.078,.15,capY-.228,lintelY+.075,russet);
        row(m,0,z+.184,width,bays,capY+.008,capY+.354,'frieze',main?0xdec7a6:0xe8bf8a);
        m.box(0,z+.141,width+.181,.158,capY+.348,capY+.463,0x633f2e);
        row(m,0,z+.229,width,bays,capY+.492,capY+.652,'beam',0xe2ceb3);
        const depth=main?.841:.522;
        m.beam([-w*.5-.863,capY+.736,z+depth],[w*.5+.863,capY+.736,z+depth],.23,wood);
      }
      for(let i=0;i<=bays;i++){
        const x=i*mod-w*.5;
        if(i<bays)post(m,x,z,base,capY+.052,main?.188:.148,main?.298:.228);
        if(j%2===0||i>0&&i<bays)head(m,x,z,capY,main?1.169:.748,false);
      }
    });
  }
  if(main)roof(m,sw,sd,5.073,2.329,.667,{step:.306,hip:.419,slateColor:0x706b63});
  else roof(m,sw,sd,-1.836,1.618,.531,{step:.294,small:true,slateColor:0x726e61});
}
function schoolDais(m){
  const h=1.042,w=14.834,d=9.268;
  m.box(0,0,w,d,-.291,h,0x918271,0,0,0,0xbfae93);
  m.tread(0,0,w,d,h);
  m.rect(0,0,w+.13,d+.13,h+.039,-.261);
  for(let j=0;j<4;j++)m.frame(0,0,PI*j*.5,()=>{
    const W=j%2?d:w,Z=(j%2?w:d)*.5;
    if(j)m.rect(0,Z-.028,W,.095,h);
    else for(const s of sides)m.rect(s*(W*.25+.551),Z-.018,W*.5-1.103,.091,h);
    if(!m.near)return;
    for(let i=0;i<4;i++){
      const y=h*(i*.25),count=Math.round(W/.732),dx=W/count;
      const b=.5*(i%2);
      for(let k=0;k<count+Number(b>0);k++){
        const a=Math.max(0,k-b)*dx-W*.5,e=Math.min(count,k+1-b)*dx-W*.5;
        if(!j&&a<1.087&&e> -1.087)continue;
        const C=variable(51*i+j+11*k),col=tint(0xe2dac6,.879+.177*C);
        const left=a+.017,right=e-.012,top=y+.243+.011*C;
        const z=Z+.025+.012*C,p=Z+.062+.016*C;
        image(m,(k+2*i+j)%5?'broken':'basalt',[left+.037,y-.004,p],[right-.031,y-.004,p],[right,top,p],[left,top,p],col);
        m.face([left,top,p],[right,top,p],[e,top+.018,z-.031],[a,top+.018,z-.031],0xbeb09a);
        m.face([left,top,p],[left+.037,y-.004,p],[a,y,z-.034],[a,top+.023,z-.034],0x635947);
      }
    }
  });
  // The landing is the fifth and last rise. Project the two cheeks
  // just beyond the fourth course of masonry, as in the uphill view.
  for(let i=0;i<4;i++){
    const t=h*(4-i)/5,z=d*.5+.268+.535*i;
    m.box(0,z,2.178,.546,-.189,t,0x92806a,0,0,0,tint(0xbdaa8c,1-.021*i));
    m.tread(0,z,2.172,.541,t);
    if(m.near){
      const y=t-h/5;
      // Keep the nosing clear of the riser after 2 cm quantization.
      m.box(0,z+.251,2.194,.116,y+.096,t-.037,0xbeac93);
      const split=.124*cos(1.924*i);
      flat(m,split,z+.342,.036,y+.077,t-.034,0x746856);
    }
  }
  for(const s of sides){
    const x=s*1.152;
    m.rect(x,5.414,.237,1.498,.666);
    for(let i=0;i<3;i++){
      const t=h*(4-i)/5+.046,z=d*.5+.267+.535*i;
      m.box(x,z,.206,.533,-.041,t,tint(0x91826c,1.044-.069*i),0,0,0,0xb0a087);
      if(m.near)flat(m,x,z+.29,.204,t-.216,t-.012,0xe1cdb8,'broken');
    }
  }
}
function westernDais(m){
  m.box(0,0,10.865,5.597,-6.164,-5.651,0x92795d,0,0,0,0xbaa585);
  m.tread(0,0,10.842,5.578,-5.651);
  if(m.near)for(let j=0;j<4;j++)m.frame(0,0,j*PI*.5,()=>{
    const w=j%2?5.57:10.86,d=j%2?5.453:2.821;
    row(m,0,d,w,j%2?2:3,-5.99,-5.676,'rubble',0xe3cfaf);
  });
}

// The gallery is an overhead obstruction, including its lower cross beams.
// Keep the lane under its centre bay entirely on the original ground.
function gate(m){
  const y=-5.8,deck=y+3.44,soffit=y+3.122,cornice=y+5.317;
  const piers=[-3.771,-1.617,1.617,3.771];
  for(const s of sides){
    const x=2.741*s,z=2.535;
    m.box(x,0,2.751,6.081,y-.35,y+.151,0x9a8572,0,0,0,0xbbb197);
    m.rect(x,0,2.762,6.086,deck);
    m.box(s*3.732,0,.136,5.075,y+.112,soffit+.053,cloud);
    m.box(2.697*s,-.474,2.073,.18,y+.097,soffit,cloud);
    m.frame(x,-.474,0,()=>{
      for(const a of [0,PI])m.frame(0,0,a,()=>{
        leaves(m,0,.071,1.503,y+.225,y+2.718,'plank');
      });
    });
    if(m.near){
      for(const a of [0,PI])m.frame(0,0,a,()=>{
        row(m,x,3.059,2.691,1,y-.337,y+.138,'rubble');
        if(s<0)row(m,0,2.731,7.683,4,cornice-.055,cornice+.143,'beam',0xf3cbb6);
      });
      // The timber centre doors are folded along the reveals.
      m.frame(s*1.542,-1.158,s*PI*.5,()=>{
        m.box(0,0,1.428,.127,y+.115,soffit-.018,0x643929);
        flat(m,0,.087,1.327,y+.197,soffit-.13,0xece2cc,'plank');
        for(const t of [.361,1.298,2.47])m.box(0,.097,1.35,.056,y+t,y+t+.132,russet);
      });
      m.frame(s*3.734,0,-s*PI*.5,()=>{
        for(const u of sides){
          flat(m,u*1.241,.101,2.438,y+.393,soffit-.026,0xece0c5,'lime');
          row(m,u*1.185,.124,2.366,1,y+.139,y+1.278,'beam',0xbba88c);
        }
        for(const t of [.25,1.322,2.93])m.box(0,.068,5.223,.225,y+t-.058,y+t+.1,red);
      });
    }
    for(const x of piers){
      post(m,x,z*s,y+.142,soffit+.085,.165,.232);
      post(m,x,z*s,deck-.01,cornice+.168,.144,0);
    }
    post(m,s*3.766,-.442,y+.138,soffit,.171,.231);
    post(m,s*1.617,-.463,y+.128,soffit,.172,.226);
    post(m,s*3.766,-.064,deck-.054,cornice+.028,.137,0);
  }
  m.box(0,0,8.491,6.264,soffit,deck,0x712f2b,0,1,1,0x936c4c);
  cap(m,0,0,8.492,6.264,soffit,0x453329);
  cover(m,0,0,8.637,6.427,y+2.925,cornice+.309,1.04);
  if(m.near){
    for(let i=-4;i<=4;i++){
      const z=i*.684;
      m.box(0,z,7.826,.164,soffit-.166,soffit+.031,0x533b2e);
      cap(m,0,z,7.824,.16,soffit-.166,0x3c2d21);
      row(m,0,z+.101,7.814,5,soffit-.155,soffit-.025,'beam');
    }
    for(const s of sides){
      m.box(s*1.634,0,.323,5.585,soffit-.191,soffit+.028,russet);
      cap(m,s*1.634,0,.324,5.586,soffit-.191,0x4f3026);
    }
  }
  for(let j=0;j<4;j++)m.frame(0,0,j*PI*.5,()=>{
    const [w,z,p,u,list,count]=j%2?[6.263,4.123,5.076,3.771,[-2.535,0,2.535],10]:[8.388,3.068,7.541,2.535,piers,13];
    m.box(0,z,w,.161,deck-.027,deck+.329,0xe3d7b5);
    m.box(0,z,w+.244,.132,deck+.647,deck+.761,0x6f3427);
    m.box(0,u,p+.717,.345,cornice-.059,cornice+.266,0x8a4032);
    if(!m.near) {
      for(const s of sides)m.box(w*.474*s,z,.128,.159,deck+.291,deck+.692,russet);
      return;
    }
    row(m,0,z+.105,w,count,deck+.041,deck+.287,'rail');
    cap(m,0,z,w+.244,.132,deck+.647,0x4f3026);
    m.box(0,z,w+.063,.226,deck+.309,deck+.386,russet);
    for(let i=0;i<=count;i++){
      const x=w*(i/count-.5);
      m.box(x,z,.081,.227,deck-.086,deck+.71,russet);
      if(i%3===0){
        m.box(x,z,.12,.163,deck+.715,deck+.86,0x72372a);
        m.box(x,z,.142,.182,deck+.849,deck+.904,0xd0a05f);
      }
    }
    m.box(0,u+.111,p+.572,.285,cornice+.21,cornice+.422,0x839076);
    row(m,0,u+.28,p+.567,list.length,cornice+.202,cornice+.454,'frieze',0xddd1b1);
    for(let i=0;i<list.length;i++){
      if(j%2===0||i>0&&i<list.length-1)head(m,list[i],u,cornice+.006,.991,true);
      if(!i)continue;
      const x=(list[i-1]+list[i])*.5;
      m.box(x,u+.192,.797,.146,cornice-.262,cornice+.053,0x3c6457);
      flat(m,x,u+.33,.669,cornice-.23,cornice+.047,0xded5c0,'bracket');
    }
  });
  roof(m,11.119,8.364,y+6.119,1.81,.61,{hip:.433,step:.268,slateColor:0x69635e});
}

// The walls rise with the hillside. Short sloping spans avoid a horizontal
// string of coping stones suspended over the middle of the court.
function enclosure(m){
  function run([x,y,z],[u,t,v]){
    span(m,[x,z],[u,v],w=>{
      const h=i=>y+(t-y)*i;
      const p=(i,j,d)=>[w*(i-.5),h(i)+j,d];
      const n=m.near?Math.ceil(w/4.13):1;
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n;
        for(const s of sides){
          const face=(y,k,z,c,mark)=>{
            const pts=[p(a,y,s*z),p(b,y,s*z),p(b,k,s*z),p(a,k,s*z)];
            if(mark&&m.near)image(m,mark,...pts,c);
            else m.face(...pts,c);
          };
          face(-.79,1.046,.288,0xc2ac91);
          if(m.near){
            face(-.38,.417,.308,0xe3d4b6,'rubble');
            face(.409,1.057,.308,0xfff3dc,'rubble');
            face(1.039,1.14,.321,0xa28264);
            image(m,'rafters',p(a,1.092,s*.442),p(b,1.092,s*.442),p(b,1.226,s*.442),p(a,1.226,s*.442),0xbfb9ac);
          }
          const a0=p(a,1.208,.456*s),b0=p(b,1.208,.456*s);
          const a1=p(a,1.341,0),b1=p(b,1.341,0);
          if(m.near)m.wall(a0,b0,a1,b1,slate,TEX.tile,Math.round(w/n/.258),1);
          else m.face(a0,b0,b1,a1,slate);
        }
        if(m.near)m.beam(p(a,1.344,0),p(b,1.344,0),.127,0x595348);
      }
      m.rect(0,0,w+.079,.744,Math.max(y,t)+1.437);
    });
  }
  function line(v){for(let j=1;j<v.length;j++)run(v[j-1],v[j]);}
  const edge=21.735,back=-11.734,fore=63.195;
  for(const s of sides){
    line([[back,s<0?.984:.729],[-8.271,.154],[9.231,0],[15.42,-.636],[20.314,-1.39],
      [23.48,-2.367],[29.062,-4.15],[34.742,-5.144],[41.971,-5.773],[fore,-5.8]].map(([z,y])=>[edge*s,y,z]));
    run([edge*s,-5.8,fore],[-.552+s*3.714,-5.8,fore]);
  }
  line([[-edge,.984],[-16.375,1.15],[-8.665,.678],[-4,0],[11.64,0],[edge,.729]].map(([x,y])=>[x,y,back]));
}
function pebbleEdge(m,a,b,k){
  if(!m.near)return;
  const n=Math.ceil(hypot(a[0]-b[0],a[2]-b[2])/.235);
  for(let i=0;i<n;i++){
    const [x,y,z]=mix(a,b,(i+.5)/n);
    const w=.085+variable(k+i)*.044,h=.064+variable(k+i+1)*.058;
    const top=[x,y+h,z],base=[x,y-.163,z],c=tint(0xe8dbbb,.826+.253*variable(k-3*i));
    const point=j=>[x+w*cos(j*PI*.5+k),y-.03,z+.112*sin(j*PI*.5+k)];
    for(let j=0;j<4;j++){
      m.tri(point(j),point(j+1),top,c);
      m.tri(point(j+1),point(j),base,tint(c,.77));
    }
  }
}
function garden(m){
  for(const [k,[x,y,z,h]]of [
    [-16.83,-.04,1.374,8.72],[-14.411,-.724,16.775,8.31],[-8.412,-3.992,29.469,11.51],
    [-7.857,-5.776,48.323,9.52],[-16.437,-5.789,53.09,6.7],[-13.282,-5.767,41.337,8.7],
    [15.729,0,3.988,7.7],[8.043,-1.112,20.481,7.3],[15.602,-4.65,32.273,8.25],
    [7.043,-5.73,39.419,7.1],[8.219,-5.794,51.474,8.94],[16.987,-5.8,57.655,7.41]
  ].entries())tree(m,x,y,z,h,51+k);
  if(!m.near)return;
  // Pale edgings and clipped scrub in the uphill view along the lane.
  const stages=[[11.64,-.024],[15.512,-.122],[20.434,-1.407],[23.761,-2.311],
    [28.09,-3.529],[31.464,-4.413],[35.221,-5.563],[37.833,-5.796],[43,-5.8],[48.271,-5.8],[54.834,-5.8]];
  for(const s of sides){
    const to=([z,y])=>[-.139-z*.0069+s*2.033,y-.103,z];
    for(let j=0;j<stages.length-1;j++){
      const a=to(stages[j]),b=to(stages[j+1]);
      if(j===8)continue;
      const p=(u,l,d)=>{
        const [x,y,z]=mix(a,b,u);return [x+l,y+d,z];
      };
      const n=Math.ceil((b[2]-a[2])/1.32);
      for(let i=0;i<n;i++){
        const u=i/n,v=(i+1)/n,t=.573+variable(i+61*j)*.128;
        for(const w of sides){
          const top=p(u,.209*w,t),low=p(v,.207*w,t-.013);
          m.face(p(u,w*.271,-.366),p(v,w*.274,-.364),low,top,0x476032);
          m.face(top,low,p(v,0,t+.048),p(u,0,t+.075),w===1?0x657c3e:0x6d8649);
        }
      }
      for(const r of j===0||j===9?[0,1]:[1])m.face(p(r,-.243,-.312),p(r,.243,-.312),p(r,.204,.547),p(r,-.204,.547),0x495d39);
    }
    for(const z of [38.972,41.851,48.347,54.638]) {
      const y=-5.839;
      scrub(m,-.14-z*.007+s*2.113,y,z,.796,12+Math.round(z)+s);
    }
    pebbleEdge(m,[s*1.33,0,6.466],[s*7.524,0,6.466],s);
    pebbleEdge(m,[s*1.33,0,6.311],[s*1.33,0,4.778],2*s);
    pebbleEdge(m,[s*7.524,0,6.311],[s*7.524,0,4.778],3*s);
    // Earthen planting strips stop at the white pebble borders.
    for(let i=0;i<3;i++){
      const a=s*(1.358+i*2.038),b=a+s*2.038;
      image(m,'soil',[a,.021,6.431],[b,.021,6.431],[b,.021,4.666],[a,.021,4.666],tint(0xdec8ae,.915+.066*variable(i+s)));
    }
    m.turf(()=>{
      for(let i=0;i<22;i++){
        const x=s*(1.497+variable(19*s+i)*5.844),z=4.777+variable(31*s+i)*1.363;
        // The rosette lies above the soil and catches snow between upright blades.
        const r=.052+.032*variable(2*i+s),y=.026+variable(i*3)*.002;
        m.face([x-r,y,z],[x,y,z+r*.72],[x+r,y,z],[x+.025,y,z-r],0x89924c);
        grasses(m,x,z,.02,.093+.047*variable(i+401*s),i+53*s);
      }
    });
    for(const [i,[x,y,z,r]] of [[14.733,-.19,9.866,1.353],[6.88,-1.76,21.962,1.836],[6.943,-4.381,30.746,1.825],[7.362,-5.771,42.872,1.43],[6.572,-5.817,50.882,1.461],[13.91,-5.855,58.856,1.54],[18.512,-3.797,28.133,1.866]].entries()){
      scrub(m,x*s,y-.158,z,r,101+s+i);
    }
  }
  const x=-2.597,y=-5.8,z=45.686;
  m.box(x,z,.497,.44,y-.183,y+.097,0xa69a7f);
  m.box(x,z,.272,.262,y+.085,y+1.344,0xcfc2a6);
  m.ring(x,z,.199,.188,y+1.305,.061,.062,y+1.414,0xbfae8f,4,0xc2b495,.25*PI);
  flat(m,x,z+.156,.232,y+.153,y+1.306,0xe7dfcd,'marker');
  m.rect(x,z,.447,.457,y+1.409);
}
export function kyongsongSchool(m){
  schoolDais(m);
  hall(m,true);
  m.frame(16.177,46.294,89.15*PI/180,()=>{
    westernDais(m);
    hall(m,false);
  });
  m.frame(-.552,63.49,0,()=>gate(m));
  enclosure(m);
  garden(m);
}

// Hoemun-ri. The low bank is measured at half height. The sides are a
// continuous battered earth surface. Nine narrow treads follow that slope
// instead of floating the tops of twenty-four stones above a level field.
function mound(m){
  const edges=[0,.11,.22,.33,.44,.55,.66,.77,.88,1];
  const c=[0x7f8152,0x84884f,0x868953,0x969864,0x93965f,0x9c9e62,0x919359,0x939560,0x939661,0x93955f];
  const radius=(i,d)=>7.978-i*.27+d*2.85;
  const weather=(p,c)=>{
    if(!m.near)return shaded(m,p,c);
    const [cell,x,y,u,v]=art.soil;
    const q=[[x,v],[u,v],[u,y],[x,y]].map(uv);
    for(const i of [0,1,3,1,2,3]){
      const col=c[i];
      const r=Math.min(255,Math.round((col>>16)*1.312));
      const g=Math.min(255,Math.round((col>>8&255)*1.532));
      const b=Math.min(255,Math.round((col&255)*1.99));
      m.vertex(p[i],r<<16|g<<8|b,cell,q[i]);
    }
  };
  const n=m.near?9:0;
  for(let i=0;i<n;i++){
    const w=radius(i,0)*2,d=radius(i,1)*2,y=.055+i*.11;
    for(const s of sides){
      m.tread(0,s*(d/2-.135),w+.012,.286,y);
      m.tread(s*(w/2-.135),0,.286,d-.524,y);
    }
  }
  const w=radius(9,0)*2,d=radius(9,1)*2;
  m.tread(0,0,w+.013,d+.013,1);
  m.rect(0,0,w+.064,d+.064,1.074,-.061);
  m.turf(()=>{
    for(const s of sides)for(let a=0;a<2;a++){
      const count=m.near?(a?14:10):1;
      const p=(i,j)=>{
        const u=radius(i,a)*(j*2/count-1),v=radius(i,1-a)*s;
        return a?[v,edges[i],u]:[u,edges[i],v];
      };
      for(let j=0;j<count;j++){
        if(m.near){
          const edge=(k,f)=>{
            const q=p(0,k),j=a?0:2;
            q[j]+=s*(f?(.327+variable(k+s*3)*.871):-.079);
            q[1]=f?-.012:.046;
            return q;
          };
          const t=variable(110*j+s)*.196;
          weather([edge(j,0),edge(j+1,0),edge(j+1,1),edge(j,1)],
            [c[0],c[0],tint(0xa4926f,.891+t),tint(0xb4a976,.901+t)]);
        }
        const keys=m.near?[0,2,4,6,8,9]:[0,9];
        for(let k=1;k<keys.length;k++){
          const i=keys[k-1],r=keys[k];
          const tone=(n,t)=>tint(c[n],.819+.318*variable(n*137+t*11+5*s));
          weather([p(i,j),p(i,j+1),p(r,j+1),p(r,j)],
            [tone(i,j),tone(i,j+1),tone(r,j+1),tone(r,j)]);
        }
      }
    }
    const W=radius(9,0)*2,D=radius(9,1)*2;
    if(!m.near){cap(m,0,0,W,D,1,c[7]);return;}
    const ground=(i,j)=>[-W*.5+W*i/10,1,-D*.5+D*j/15];
    const tintAt=(i,j)=>tint(c[7],.813+.32*variable(i*57+j));
    for(let i=0;i<10;i++)for(let j=0;j<15;j++){
      const pts=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
      weather(pts.map(a=>ground(...a)),pts.map(a=>tintAt(...a)));
    }
  });
}
function standingStone(m,x,z,k){
  const r=s=>variable(1298+k*79+s);
  const w=.354+.039*r(1),d=.351+.045*r(2),t=1.402+.082*r(3);
  const color=tint(0x838074,.796+.29*r(43)),tone=tint(0xfff8ec,.775+.193*r(4));
  const angle=k===7?-.302:k===22?.242:(r(0)-.5)*.332;
  m.frame(x,z,angle,()=>{
    if(!m.near){
      m.box(0,0,w*2,d*2,.966,t,color,0,1,1,tint(color,1.127));
      return;
    }
    // A few stones lean towards one corner. Each face has a chipped
    // shoulder and a separate abraded top, with no repeated crack direction.
    const u=k===7?-.121:(r(5)-.5)*.148,v=k===13?.127:(r(6)-.5)*.136;
    const slope=k===7?.163:k===19?-.129:(r(7)-.5)*.112;
    const ends=(s,a)=>.674+.247*r(50+2*s+a);
    const box=[[-ends(0,0),1],[ends(0,1),1],[1,ends(1,0)],[1,-ends(1,1)],
      [ends(2,0),-1],[-ends(2,1),-1],[-1,-ends(3,0)],[-1,ends(3,1)]];
    const p=(i,l)=>{
      const j=i%8,[a,b]=box[j],s=[1.021,.953+.047*r(232+j),.715+.176*r(91+j)][l];
      const a1=a*w*s+u*[0,.842,1][l],b1=b*d*s+v*[0,.842,1][l];
      const h=t+slope*(a*.68-b*.242)+.082*(r(67+j)-.5);
      return [a1,l===0?.701:l===1?h-.037-.089*r(92+j):h,b1];
    };
    for(let i=0;i<8;i++){
      const A=p(i,0),B=p(i+1,0),C=p(i+1,1),D=p(i,1);
      const E=p(i,2),F=p(i+1,2);
      const mark=r(130+i)>.655?'broken':'basalt';
      const [cell,x0,y0,x1,y1]=art[mark];
      const point=(a,b)=>uv([x0+a*(x1-x0),y0+b*(y1-y0)]);
      const cu=r(136+i)*.38,cv=r(146+i)*.39;
      const f=j=>point(cu+.581*j,cv);
      const g=j=>point(cu+.581*j,cv+.552);
      const vertices=[A,B,C,D],q=[g(0),g(1),f(1),f(0)];
      const side=i%2?tint(tone,.833):tone;
      const shift=Math.floor(r(93+i)*4);
      m.face(...vertices,side,cell,q.map((a,j)=>q[(j+shift)%4]));
      m.face(D,C,F,E,tint(tone,1.096),cell,[f(0),f(1),point(cu+.581,cv+.184),point(cu,cv+.184)]);
      const top=[[u,t+.013,v],E,F],face=art[k%3?'basalt':'broken'];
      m.tri(...top,tint(tone,1.112),cell,top.map(([x,,z])=>uv([
        (face[1]+face[3])*.5+(x-u)/w*(face[3]-face[1])*.54,
        (face[2]+face[4])*.5+(z-v)/d*(face[4]-face[2])*.54
      ])));
    }
    // A narrow buried base is intentional. Preserve an unbroken path
    // between the rows even where a corner has settled sideways.
    m.rect(u*.5,v*.5,2*w+Math.abs(u)+.075,2*d+Math.abs(v)+.075,Math.max(t+.059,1.597));
  });
}
function gravel(m,x,z,y,w,k){
  const c=tint([0x9f9277,0xbba988,0x826e5a,0x8e8873,0x746b56][k%5],.816+.317*variable(k));
  const n=5,t=(j,a)=>{
    const u=j*TAU/n+k*.412,h=w*(.57+.287*variable(k+j%n+2));
    const s=a?.718:1;
    return [x+s*h*cos(u),y+w*(a?.197:-.157),z+s*h*.716*sin(u)];
  };
  const top=[x+.081*w,y+.459*w,z-.043*w];
  for(let i=0;i<n;i++){
    const a=t(i,1),b=t(i+1,1);
    m.face(t(i,0),t(i+1,0),b,a,tint(c,.656+.272*variable(i+3*k)));
    m.tri(a,b,top,tint(c,.84+.262*variable(i+3*k)));
  }
}
function tilePiece(m,x,z,k){
  const c=k%2?0x93573f:0x645f54;
  m.frame(x,z,2.356*k,()=>{
    const point=(i,s)=>{
      const u=.099*i,v=s>0?.085+.031*sin(i*5.14+k):-.113;
      return [u,1.064-.027*Math.abs(i)+.007*sin(k+i),v];
    };
    const lower=([a,b,d])=>[a,b-.021,d];
    for(let i=-1;i<=0;i++){
      const a=point(i,1),b=point(i+1,1),d=point(i,-1),q=point(i+1,-1);
      m.face(a,b,q,d,tint(c,i?.946:1.118));
      m.face(lower(a),lower(b),b,a,tint(c,.761));
      m.face(lower(d),lower(q),q,d,tint(c,.866));
      const p=i?a:b,r=i?d:q;
      m.face(lower(p),lower(r),r,p,tint(c,.718));
    }
  });
}
function grasses(m,x,z,y,h,k){
  for(let j=0;j<4;j++){
    const a=j*2.43+3.17*k,r=h*.638;
    m.tri([x,y-.024,z],[x+r*cos(a),y-.016,z+r*sin(a)],
      [x+r*1.076*cos(a+.192),y+h*(.705+.463*variable(k+j)),z+r*1.085*sin(a+.226)],
      j%2?0x96934b:0xa39c5c);
  }
}
export function hoemunStones(m){
  mound(m);
  for(let i=0;i<3;i++){
    const x=(i-1)*3.9;
    for(let j=0;j<8;j++){
      const z=-5+j*(10/7),k=i*8+j;
      standingStone(m,x,z,k);
    }
    if(!m.near)continue;
    // Hints of the reported continuous beds. No reconstruction of the
    // lost superstructure, nor any opening into the excavated trenches.
    for(let j=0;j<12;j++){
      const z=-5.422+j*.895,r=x+.017*sin(1.412*j);
      const p=(u,v)=>[r+u,1.024,z+v];
      image(m,'soil',p(-.482,.896),p(.462,.896),p(.474,0),p(-.467,0),0xe9dbb3);
    }
    for(let j=0;j<48;j++){
      const u=x+(j%2?1:-1)*(.286+.173*variable(j+i*212));
      const z=-5.331+.227*j;
      gravel(m,u,z,1.031,.091+.096*variable(j-3*i),i*58+j);
    }
    for(let j=0;j<5;j++){
      const z=-4.29+(j===4&&i!==1?6:j)*10/7+.114*sin(i*3+j*1.733);
      tilePiece(m,x+.256*sin(i*3.56+j),z,j+7*i);
    }
  }
  for(const [i,[x,z,h]]of [[-16.742,-6.716,5.82],[-13.703,-17.593,4.84],[2.944,-17.704,5.63],
    [16.875,-15.041,5.134],[15.936,6.931,6.11],[18.743,11.696,4.718]].entries())tree(m,x,0,z,h,i+106);
  if(!m.near)return;
  m.turf(()=>{
    for(let j=0;j<181;j++){
      const side=j%2?1:-1,xSide=j%4<2,t=.052+variable(j+491)*2.336;
      const x=xSide?side*(7.978-t):(variable(130+j)-.5)*11.494;
      const z=xSide?(variable(804+j)-.5)*16.806:side*(10.828-t);
      const y=t*.408;
      grasses(m,x,z,y,.068+.031*variable(3*j),j+451);
    }
    for(let j=0;j<185;j++){
      const x=10.763*variable(112+j)-5.379,z=16.324*variable(381+j)-8.142;
      if(Math.abs(Math.abs(x)-1.95)<.697||Math.abs(Math.abs(z)-7.22)<.609)continue;
      if(Math.abs(x)<.549||Math.abs(Math.abs(x)-3.9)<.467)continue;
      grasses(m,x,z,1,.079+.085*variable(j+65),j);
    }
    for(let i=0;i<250;i++){
      const x=27.66*variable(155+i)-13.818,z=30.922*variable(833+i)-15.519;
      if(Math.abs(x)<8.09&&Math.abs(z)<10.952)continue;
      grasses(m,x,z,0,.096+.069*variable(31+i),i+140);
    }
  });
  for(const s of sides)for(let j=0;j<8;j++){
    const x=s*(12.71+variable(212+j*s)*2.86);
    scrub(m,x,-.087,-13.42+3.385*j,.591+.418*variable(j*41-s),54+j+s);
  }
}
