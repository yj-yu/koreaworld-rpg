// Three fictional outdoor exhibits. Model dimensions and alignments are
// artistic choices. No operational inventory, real unit or post locations.
// The historical elevations are credited in docs/NORTH_HERITAGE.md.
import { sin,cos,PI,TAU,mix,tint } from './model-kit.mjs';
import { shelf } from '../../public/dmz/goral.js';

const stone=7, lime=8, daub=9, glass=10, tin=11, gravel=12, cloth=13, boards=14;
const ivory=0xe7e1ca, steel=0x505247, rust=0x79563d, base=0x868176, dark=0x30332d;
const pair=[-1,1];
function random(n) {
  return ()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
}
function block(m,x,z,w,d,b,t,col,tex=0,cap=col) {
  m.box(x,z,w,d,b,t,col,m.near?tex:0,.83,.55,cap);
  m.rect(x,z,w,d,t);
}
function path(m,x,z,w,d,y,col=0xe8decc,tex=gravel) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  m.wall([a,y,e],[b,y,e],[a,y,c],[b,y,c],col,m.near?tex:0,w/.72,d/.71);
}
function pad(m,x,z,w,d,y,col,tex=lime) {
  m.box(x,z,w,d,-.44,y,base,m.near?stone:0,.87,.54,col);
  m.tread(x,z,w,d,y);
  if(m.near)path(m,x,z,w,d,y+.022,col,tex);
}
function flight(m,x,z,w,height,n,depth) {
  // z is the front edge of the landing. The 10 cm DEM samples under
  // all three approaches are one decimetre below the model origin.
  // Include that offset in the rise before spacing the steps.
  const ground=-.1,level=j=>ground+(height-ground)*(n-j)/(n+1);
  for(let j=0;j<n;j++) {
    const v=z+depth*(j+.5),y=level(j);
    m.box(x,v,w,depth,-.28,y,0x958e7d,0,1,1,j%2?0xc2b9a3:0xcac2b0);
    m.tread(x,v,w,depth,y);
    if(m.near)m.box(x,v+depth*.43,w+.035,.09,y-.071,y+.008,0xb1a58f);
  }
  if (m.near) for(const side of pair) {
    const u=x+side*(w/2-.09);
    for (const j of [0,n-1]){
      const y=level(j);
      m.box(u,z+depth*(j+.5),.08,.08,y,y+.97,steel);
    }
    m.beam([u,height+.97,z-depth*.5],[u,ground+.97,z+(n+.5)*depth],.072,steel,6);
  }
}
function sideFaces(m,w,d,draw) {
  for(let j=0;j<4;j++)m.frame(0,0,PI*j*.5,()=>draw(j%2?d:w,(j%2?w:d)/2,j));
}
function strip(m,x,z,w,b,h,color,tex) {
  const l=x-w/2,r=x+w/2;
  m.face([l,b,z],[r,b,z],[r,b+h,z],[l,b+h,z],color,tex);
}
function door(m,x,z,y,w,color) {
  m.frame(x,z,0,()=>{
    m.box(0,.05,w+.2,.14,y,y+2.18,dark);
    if (!m.near) return;
    strip(m,0,.136,w,y+.035,2.03,color,boards);
    for(const s of pair) {
      m.box(s*(w/2+.046),.137,.11,.086,y,y+2.2,steel);
      for(const a of [.28,1.74])m.box(s*w*.43,.175,.148,.055,y+a,y+a+.082,rust);
    }
    m.box(0,.137,w+.25,.12,y+2.09,y+2.21,steel);
    for(const a of [.165,1.41]) m.box(0,.182,w-.03,.063,y+a,y+a+.117,0x615744);
    m.box(w*.31,.205,.043,.063,y+.82,y+1.09,0xb4a387);
    m.box(0,.17,w+.48,.57,y+2.3,y+2.42,base);
  });
}
function windowBand(m,w,z,b,h,n,frame,lit=false) {
  const gap=w/n;
  if(!m.near) { strip(m,0,z,w,b,h,0x394741,0);return; }
  for(let i=0;i<n;i++) {
    const x=-w/2+gap*(i+.5);
    strip(m,x,z,gap,b,h,lit?0xb6bca5:0xb3c3b7,glass);
    for(const s of pair)m.box(x+s*(gap/2-.032),z+.038,.063,.104,b,b+h,frame);
    if (gap>1.12) m.box(x,z+.067,.046,.074,b,b+h,frame);
    if (h>1.18) m.box(x,z+.074,gap,.063,b+h*.74,b+h*.74+.065,frame);
  }
  for(const h0 of [b-.08,b+h])m.box(0,z+.067,w+.16,.195,h0,h0+.09,frame);
}
// A projecting concrete cap over a genuinely open gallery. The rear band
// and ceiling can be seen between the square columns at an oblique angle.
function gallery(m,w,d,b,h,n,wall,tex,lip=.47) {
  const y=b+h, frame=0xbcb6a3;
  m.box(0,0,w+.33,d+.33,b-.18,b,base);
  m.box(0,0,w-.63,d-.63,b,y,0x2e3128);
  m.box(0,0,w+2*lip,d+2*lip,y,y+.25,0xc8c3b0,0,1,1,0x8b887e);
  sideFaces(m,w,d,(width,z,i)=>{
    const bays=i%2?Math.max(2,Math.round(n*d/w)):n;
    m.box(0,z-.1,width,.2,b,b+.92,wall,m.near?tex:0,.68,.31,0x9b9684);
    m.box(0,z,width+.18,.29,b+.9,b+1.02,frame);
    m.box(0,z-.03,width+.04,.21,y-.18,y,wall);
    for(let j=0;j<bays;j++) {
      const x=(width-.29)*(j/bays-.5);
      m.box(x,z-.134,.29,.315,b,y,frame);
      if(m.near) {
        const span=(width-.29)/bays;
        m.frame(x+span*.5,z-.245,0,()=>windowBand(m,span-.245,0,b+1.028,h-1.22,1,0x534e3c));
      }
    }
    m.box(0,z+lip-.025,width+2*lip,.087,y+.09,y+.17,0x716b60);
    if(m.near) {
      for(let j=0;j<2*bays;j++) {
        const u=width*((j+.5)/(2*bays)-.5);
        m.beam([u,y-.18,z],[u,y+.01,z+lip-.08],.092,0x8a877a);
      }
      m.box(0,z+lip*.5,width+.36,lip,y-.06,y+.012,0x777565);
    }
  });
  m.rect(0,0,w,d,y+.25,b-.18);
}
function roof(m,w,d,y,rise,shade) {
  for(const s of pair) {
    const a=[-w/2,y,s*d/2],b=[w/2,y,s*d/2],c=[w/2,y+rise,0],e=[-w/2,y+rise,0];
    m.face(a,b,c,e,shade,m.near?tin:0);
    m.tri([s*w/2,y,-d/2],[s*w/2,y,d/2],[s*w/2,y+rise,0],0x706551);
    m.box(0,s*d/2,w,.094,y-.146,y+.018,0x454b42);
    if(!m.near)continue;
    const count=Math.ceil(w/.74);
    for(let j=0;j<=count;j++)m.beam(mix(a,b,j/count),mix(e,c,j/count),.057,tint(shade,.77));
    for(let j=0;j<4;j++){
      const x=w*((j+.5)/4-.5);
      m.box(x,s*(d/2-.24),.13,.59,y-.24,y-.06,0x534c40);
    }
  }
  m.box(0,0,w+.08,.197,y+rise-.052,y+rise+.077,tint(shade,.8));
}
function pole(m,x,z,b,top,s=1) {
  m.box(x,z,.135,.135,b,top,0x95978c);
  m.box(x,z,.28,.28,b,b+.4,base);
  m.box(x,z,.18,.18,top,top+.12,0xa69068);
  const n=m.near?15:5;
  const p=(u,v)=>[x+s*(.086+u*1.96),top-.12-v*.97-.15*u+.074*sin(7*u+v*.5)*u,z+(.18+.165*u)*sin(u*8+v*.51)];
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const a=i/n,b=(i+1)/n,c=j/3,d=(j+1)/3;
    m.face(p(a,d),p(b,d),p(b,c),p(a,c),0xf7f0da,cloth,[[a,1-d],[b,1-d],[b,1-c],[a,1-c]]);
  }
  if(m.near)m.beam([x-.07,top-.28,z],[x-.15,b+.57,z],.031,0xd3c6a7);
}

function boulder(m,r,x,z,w,h,y=-.12) {
  const n=m.near?10:5, color=tint(0xb4ada1,.8+.27*r());
  const a=[],b=[],c=[],rim=[];
  const tilt=(r()-.5)*.29,turn=r()*TAU,tex=m.near?15:0;
  for(let j=0;j<n;j++){
    const t=j*TAU/n+turn,u=w*(.82+.28*r())*cos(t),v=w*(.59+r()*.23)*sin(t);
    const crest=y+h*(.83+.125*r()+tilt*cos(t));
    a.push([x+u*.95,y-.15,z+v*.95]);
    b.push([x+u,y+h*(.27+r()*.23),z+v]);
    c.push([x+u*(.7+.19*r())+.04*w,crest-.14*h,z+v*.88]);
    rim.push([x+u*.44+w*.1,crest,z+v*.58]);
  }
  for(let j=0;j<n;j++) {
    const k=(j+1)%n;
    const light=.91+.14*cos(turn+j*TAU/n);
    if(m.near) {
      m.face(a[k],a[j],b[j],b[k],tint(color,light*.81),tex);
      m.face(b[k],b[j],c[j],c[k],tint(color,light),tex);
      m.face(c[k],c[j],rim[j],rim[k],tint(color,1.02+.075*r()),tex);
    } else m.face(a[k],a[j],rim[j],rim[k],tint(color,light));
    m.tri(rim[k],rim[j],[x+w*.11,y+h,z],tint(color,1.06),tex);
  }
  if(h>1.06) m.rect(x,z,1.43*w,.99*w,y+h);
  if(m.near && w>.62) {
    // Fine grass and small slates fill the seam between rock and soil.
    const rr=random(Math.round(3267*x+10384*z));
    for(let j=0;j<14;j++){
      const t=j*TAU/14+turn,dx=cos(t),dz=sin(t);
      const p=[x+w*dx*.92,y+.071,z+w*dz*.66];
      const q=[p[0]-.12*dz,y+.11,p[2]+.12*dx];
      const far=[p[0]+.17*dx,y+.17+rr()*.13,p[2]+.17*dz];
      if(j%2===0)m.tri(p,q,far,tint(color,.88),tex);
      for(let k=0;k<4;k++) {
        const s=(rr()-.5)*.44,u=p[0]+s*dz,v=p[2]-s*dx;
        m.tri([u,y-.02,v],[u+.033,y+.03,v+.033],
          [u+dx*rr()*.28,y+.2+rr()*.34,v+dz*rr()*.19],tint(0xb6a475,.71+rr()*.42));
      }
    }
  }
}
// The dry, arching heads stand above the leaves. Separate awns leave
// slits of sky between them. Keep widths above the two cm packing grid.
function panicle(m,u,v,k,angle,col){
  const lean=angle*.77-.44;
  const x=cos(lean),z=sin(lean);
  const h=Math.min(k,.98),length=.36*h;
  const root=[u,-.11,v],joint=[u+.119*x,k-length,v+.119*z];
  const stalk=tint(col,.87);
  for(let i=0;i<2;i++){
    const a=lean+i*PI/2,dx=.017*cos(a),dz=.017*sin(a);
    const edge=(p,s)=>[p[0]+dx*s,p[1],p[2]+dz*s];
    m.face(edge(root,1),edge(root,-1),edge(joint,-1),edge(joint,1),stalk);
  }
  const point=t=>{
    const d=h*t*(.1+.16*t);
    return [joint[0]+d*x,joint[1]+length*t*(1.49-.49*t),joint[2]+d*z];
  };
  const base=point(0),mid=point(.56),tip=point(1.06);
  m.tri([base[0]-.019*z,base[1],base[2]+.019*x],
    [base[0]+.019*z,base[1],base[2]-.019*x],mid,stalk);
  m.tri([mid[0]-.016*z,mid[1]-.027,mid[2]+.016*x],
    [mid[0]+.016*z,mid[1]-.027,mid[2]-.016*x],tip,0xc4a771);
  for(let i=0;i<10;i++) {
    const t=i*.081,side=i%2?1:-1,a=lean+i*2.4;
    const p=point(t),q=point(t+.23+.09*(1-t));
    const d=side*h*(.12-.079*t),dx=.019*cos(a),dz=.019*sin(a);
    const offset=t<.52?.034:.009;
    m.tri([p[0]-dx,p[1]-.012,p[2]-dz],[p[0]+dx,p[1]+.026,p[2]+dz],
      [q[0]-z*d,q[1]-offset,q[2]+x*d],i%3===0?0xb79763:i%2?0xd0b077:0xe0c28b);
  }
}

function reedBed(m,r,x,z,w,d,h=1.42) {
  const count=Math.ceil(w*d*(m.near?1.6:.205));
  m.turf(()=>{
    // The raised, irregular sedge mats hold snow between the standing stems.
    // Keep a separate seed so seasonal details do not move other landmarks.
    const soil=random(Math.round(x*2253+z*5753));
    for(let j=0;j<Math.ceil(w*d/4);j++) {
      const u=x+w*(soil()-.5)*.89,v=z+d*(soil()-.5)*.89;
      const n=m.near?9:5, radius=.62+soil()*.84, y=.047+soil()*.071;
      const top=[u,y,v],ring=[],base=[];
      for(let k=0;k<n;k++) {
        const t=k*TAU/n,l=radius*(.69+.46*soil()),a=l*sin(t),b=l*cos(t)*.68;
        ring.push([u+.72*a,y*.66,v+.72*b]);
        base.push([u+a,-.17,v+b]);
      }
      const col=tint(0x858349,.8+.34*soil());
      for(let k=0;k<n;k++){
        const i=(k+1)%n;
        m.tri(top,ring[k],ring[i],col);
        m.face(ring[i],ring[k],base[k],base[i],tint(col,.74));
        if(!m.near) continue;
        const a=ring[k],ang=(k+.34)*TAU/n,tx=sin(ang),tz=cos(ang);
        for(let j=-1;j<=1;j++) {
          const dx=tx+.43*j*tz,dz=tz-.43*j*tx;
          const tip=[a[0]+.27*dx,y+.09+.18*soil(),a[2]+.29*dz];
          m.tri([a[0]-.053*tz,.004,a[2]+.053*tx],[a[0]+.053*tz,.004,a[2]-.053*tx],tip,
            tint(0xa4945a,.78+.28*soil()));
        }
      }
    }
    for(let j=0;j<count;j++){
      const u=x+w*(r()-.5),v=z+d*(r()-.5),k=h*(.54+.73*r());
      const col=tint(0xb69a60,.72+.54*r()),angle=r()*PI;
      for(let i=0;i<(m.near?4:2);i++) {
        const t=angle+i*2.31,dx=sin(t),dz=cos(t),s=m.near ? .03 : .144;
        const a=[u+dz*s,-.12,v-dx*s],b=[u-dz*s,-.12,v+dx*s],p=[u+dx*.35,k*(.46+r()*.3),v+dz*.35];
        // Use one low basal blade and three folded leaves. Reuse the
        // saved faces for the seed heads without shifting later props.
        if(!m.near) m.tri(a,b,p,col);
        else if(i===3)m.tri(a,b,mix([u,0,v],p,.61),tint(col,.87));
        else {
          const c=mix(a,p,.53),d=mix(b,p,.53);
          c[1]+=.125*k;d[1]+=.125*k;
          m.face(a,b,d,c,tint(col,.82));
          m.tri(c,d,p,col);
        }
      }
      if(!m.near || j%4)continue;
      panicle(m,u,v,k,angle,col);
    }
  });
}
// Asymmetric tufts on paired side shoots, with broken edges and an
// overhanging lower skirt. The central trunk stays visible from the trail.
function crown(m,r,p,w,d,color,a) {
  const [x,y,z]=p,N=m.near?11:6;
  const top=[x+.15*w*cos(a),y+.42*w,z+.12*d*sin(a)];
  const base=[x,y-.15*w,z];
  const rim=[],ridge=[];
  for(let i=0;i<N;i++) {
    const t=a+i*TAU/N,rad=.74+.39*r(),u=cos(t)*w,v=sin(t)*d;
    rim.push([x+rad*u,y+(.21*r()-.12)*w,z+rad*v]);
    ridge.push([x+u*.49,y+w*(.19+r()*.17),z+v*.49]);
  }
  for(let i=0;i<N;i++) {
    const j=(i+1)%N;
    const c=tint(color,.83+.26*r());
    if(!m.near){
      m.tri(rim[j],rim[i],top,c);
    } else {
      m.tri(ridge[j],ridge[i],top,tint(c,1.15));
      m.face(rim[j],rim[i],ridge[i],ridge[j],c);
      const e=mix(rim[i],rim[j],.36+.32*r());
      const end=[x+1.17*(e[0]-x),e[1]-.115*w,z+1.17*(e[2]-z)];
      m.tri(rim[i],end,ridge[j],tint(c,.87));
    }
    m.tri(rim[i],rim[j],base,tint(color,.64));
  }
}

function pine(m,r,x,z,h) {
  const a0=r()*TAU,lean=(r()-.5)*.19*h,bark=0x664634,count=m.near?11:6;
  const p=t=>[x+lean*t+.024*h*sin(8*t+a0),h*t-.16,z+.036*h*sin(t*4.1)];
  const feature=random(Math.round(x*32472+z*7177));
  const knots=m.near?6:3;
  for(let i=0;i<knots;i++) {
    const t=i/knots;
    m.beam(p(t),p((i+1)/knots),(.053-.036*t)*h,tint(bark,.79+.29*t),m.near?7:5);
  }
  const foot=p(0);
  m.rect(foot[0],foot[2],.062*h,.062*h,h*.64);
  if(m.near)for(let j=0;j<6;j++){
    const a=a0+j*TAU/6;
    m.beam(p(.069),[foot[0]+.09*h*cos(a),-.06,z+.09*h*sin(a)],h*.026,0x544333,4);
  }
  for(let j=0;j<count;j++) {
    const t=.32+.604*j/count,a=j*2.4+a0,span=h*(1.28-t)*(.14+r()*.23);
    const stem=p(t),b=[stem[0]+span*sin(a),stem[1]+h*.084,stem[2]+span*cos(a)];
    const elbow=mix(stem,b,.54);
    elbow[1]-=.041*h;
    m.beam(stem,elbow,h*.019,bark);
    m.beam(elbow,b,h*.011,0x73583d);
    const k=(1.31-t)*h*(.13+r()*.069),col=tint(0x335638,.73+.57*r());
    crown(m,feature,b,k,k*.78,col,a);
    if(m.near){
      const [u,y,v]=mix(stem,b,.71), side=(j%2?1:-1)*k*.78;
      const shoot=[u+side*cos(a),y+.044*h,v-side*sin(a)];
      m.beam(elbow,shoot,h*.009,bark);
      crown(m,feature,shoot,k*.69,k*.73,tint(col,1.1),a+1.68);
    }
  }
  crown(m,feature,p(.984),.098*h,.088*h,0x3a5737,a0);
}
// Worn paths have an irregular shoulder. Grade and colour are separate,
// so the walker follows the actual terrain or the accessible plinth.
function track(m,r,points,width) {
  const sections=[];
  for(let j=0;j<points.length;j++) {
    const [x,z]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(j+1,points.length-1)];
    const h=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const V=pair.map(s=>{
      const d=width*(.41+r()*.16);
      return [x+s*d*sin(h),-.024,z-s*d*cos(h)];
    });
    sections.push(V);
    if(!j)continue;
    const [l,f]=sections[j-1],[e,q]=V;
    m.face(l,f,q,e,0xddd3bc,m.near?gravel:0);
    if(!m.near)continue;
    for(const side of [0,1])for(let t=0;t<8;t++) {
      const [u,,v]=mix(sections[j-1][side],V[side],(t+r())/8);
      boulder(m,r,u,v,.085+.14*r(),.161+r()*.11);
    }
  }
  trailEnd(m,sections.at(-1),width);
}

// Run the path behind the arrival camera, diminishing to narrow wheel
// marks among tufts of grass. Each elevation follows the local 10 m DEM
// triangles and includes the small offset used for the path above.
const tails={
  pineGP:[[-8.5,29,-.026],[-9.9,33.3,-.008],[-12.1,36.8,.03],[-13.5,39.3,.047]],
  reedGP:[[-6.2,29.4,-.029],[-6.1,33.3,-.03],[-4.6,37,-.045],[-3.8,39.5,-.069]],
  hillGP:[[6.25,31,.017],[5.6,34.3,.19],[5.1,36.9,.369],[4.5,40,.574]]
};
function trailEnd(m,previous,width) {
  const tail=tails[m.site.key],r=random(433);
  const blend=(a,b,left,right)=>[mix(a,b,left),mix(a,b,right)];
  for(let j=0;j<tail.length;j++){
    const [x,z,y]=tail[j],w=width*(.49-j*.062);
    const next=[[x-w,y,z],[x+w,y,z]];
    const tracks=j<2?[[0,1]]:j===2?[[.02,.4],[.54,.95]]:[[.19,.32],[.68,.79]];
    for(const [a,b] of tracks){
      const [l,h]=blend(...previous,a,b);
      const [p,q]=blend(...next,a,b);
      m.face(l,h,q,p,[0xd7ccb3,0xc6bda3,0xaea789,0x958a71][j],m.near?gravel:0);
    }
    if(m.near)m.turf(()=>{
      for(const s of pair)for(let k=0;k<22;k++){
        const seed=mix(previous[s<0?0:1],next[s<0?0:1],(k+r())/22);
        const dx=s*(.06+r()**2*3.85),u=seed[0]+dx,v=seed[2],h=seed[1]-.09;
        const reach=.14+.33*r();
        for(let i=0;i<6;i++){
          const a=i*TAU/6,bx=u+cos(a)*.163,bz=v+sin(a)*.163;
          const c=tint(0xb4a76e,.65+.51*r());
          m.tri([bx-.023,h-.17,bz],[bx+.025,h-.14,bz+.021],
            [bx+.12*cos(a),h+reach*r()+.12,bz+.154*sin(a)],c);
        }
      }
    });
    previous=next;
  }
}
// A continuous folded mesh between the posts. Flat stretches use
// double-sided strips. Keep real depth on the ribs and knuckles.
function lattice(m,x,z,w,b,t,n,yStep,c) {
  const l=x-w*.5,r=x+w*.5;
  for(let i=1;i<n;i++){
    const u=l+w*i/n;
    if(i%6===0)m.beam([u,b,z],[u,t,z],.046,c,3);
    else strip(m,u,z,.033,b,t-b,i%3?steel:c,0);
  }
  for(let i=0,y=b+.11;y<t;y+=yStep,i++)
    strip(m,x,z+.022,w,y,.035,i%5?0x574f3d:c,0);
}
function wireGate(m,x,z,w,h,ang,hinge) {
  m.frame(x,z,ang,()=>{
    const mid=hinge*w/2,c=0x6c5842;
    m.box(mid,0,w,.157,.13,.27,c);
    m.box(mid,0,w,.157,h-.13,h,c);
    for(const v of [0,hinge*w,hinge*w*.51])m.box(v,0,.12,.149,.13,h,c);
    m.beam([0,.2,0],[hinge*w,h-.08,0],.069,rust);
    m.beam([0,h-.08,0],[hinge*w,.2,0],.069,rust);
    m.rect(mid,0,w,.186,h);
    if(!m.near)return;
    lattice(m,mid,0,w,.22,h-.1,23,.214,rust);
    for(const y of [.44,h-.32])m.disc(0,0,.14,y,y+.21,0x927352,8);
    m.box(hinge*(w-.22),.073,.065,.062,.93,1.37,0x938164);
  });
}
function sideWall(m,r,x,z,w,h,stepped=false) {
  const n=Math.max(1,Math.ceil(w/4)),d=w/n;
  for(let j=0;j<n;j++){
    const u=x+d*(j+.5-n/2), t=h-(stepped?j*.16:0);
    block(m,u,z,d,.76,-.29,t,0xdddcc8,stone,0x9d9687);
    m.box(u,z,d+.018,.92,t,t+.151,0x938d7c);
    if(!m.near)continue;
    m.box(u-d/2,z,.35,.94,-.16,t+.24,base);
    for(let k=0;k<5;k++){
      const v=u+d*(r()-.5);
      boulder(m,r,v,z+.44+.68*r(),.13+.27*r(),.22+.32*r());
    }
  }
}
// The split roof, shuttered side elevation and flue are visible from
// the path behind each exhibit, well outside the default arrival view.
function annex(m,x,z,a,w,d,col,roofColor) {
  m.frame(x,z,a,()=>{
    block(m,0,0,w,d,-.41,2.77,col,lime,0x797366);
    m.box(0,0,w+.16,d+.16,-.32,.41,base,m.near?stone:0,.98,.37);
    roof(m,w+.92,d+.92,2.78,.78,roofColor);
    door(m,-w*.265,d/2,.041,1.07,0xccb99b);
    m.frame(w*.184,0,0,()=>windowBand(m,w*.375,d/2+.034,1.05,1.22,3,0x796d55));
    for(const s of pair)m.frame(0,0,s*PI/2,()=>{
      windowBand(m,d*.47,w/2+.043,1.21,1.03,2,0x625e4d);
      if(m.near)for(const j of pair) {
        const v=d*.235*j;
        m.box(v,w/2+.118,.17,.065,1.1,2.37,rust);
      }
    });
    m.box(w*.27,-d*.19,.49,.5,2.99,4.06,0x755346);
    m.box(w*.27,-d*.19,.58,.57,3.95,4.17,0x625f54);
    if(!m.near)return;
    for(const s of pair){
      m.box(s*(w/2+.1),d/2+.16,.128,.125,.045,2.68,steel);
      m.box(s*(w/2+.1),d/2+.25,.128,.38,.08,.215,steel);
    }
    for(let j=0;j<2;j++){
      const u=w*.5+j*.56+.6;
      m.disc(u,d*.29,.275,-.1,.861,0x684c38,12);
      for(const y of [.12,.43,.8]) m.disc(u,d*.29,.296,y,y+.045,steel,12);
    }
  });
}

// The lower floor is a fictional stop on the nature trail. Keep the
// threshold and window openings in the coarse mesh while detail streams.
function marshHouse(m) {
  function streak(x,z,w,b,t) {
    const l=x-w/2,r=x+w/2,u=x>0?.36:.66;
    m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],0xfffff8,lime,[[u,.085],[u+.07,.085],[u+.07,.99],[u,.99]]);
  }
  const plaster=0xdcd8c6, sill=0x978f7c, pine=0x615643;
  const thickness=.34, floor=.56, ceiling=4.23;
  sideFaces(m,5.36,5.38,(w,z,j)=>{
    const face=z-thickness/2, back=z-thickness, end=w/2;
    // Cut both sides of the masonry from one drawing so the stone
    // courses and plaster joints continue around the windows and door.
    function pier(l,r,b,h) {
      m.rect((l+r)/2,face,r-l,thickness,h,b>floor?b:undefined);
      const u=x=>.5+x/w, v=y=>(y-floor)/(ceiling-floor);
      const uv=[[u(l),v(b)],[u(r),v(b)],[u(r),v(h)],[u(l),v(h)]];
      m.face([l,b,z],[r,b,z],[r,h,z],[l,h,z],m.near?0xf1eee5:0xbdb9a9,m.near?5:0,uv);
      m.face([l,b,back],[r,b,back],[r,h,back],[l,h,back],m.near?0xd8d0b8:0x9d988a,m.near?lime:0,uv);
    }
    function opening(l,r,b,h) {
      pier(l,r,b+h,ceiling);
      // Only the returns facing the opening need a surface.
      for(const x of [l,r])m.face([x,b,z],[x,b,back],[x,b+h,back],[x,b+h,z],0xa29a88);
      m.face([l,b+h,z],[r,b+h,z],[r,b+h,back],[l,b+h,back],0x79786a);
      if(b===floor)return;
      const x=(l+r)/2,d=r-l;
      pier(l,r,floor,b);
      if(!m.near){
        m.face([l,b,z],[r,b,z],[r,b,back],[l,b,back],sill);
        return;
      }
      m.box(x,face,d+.19,thickness+.21,b-.12,b+.02,sill);
      m.box(x,face,d+.24,thickness+.12,b+h,b+h+.105,0x706e5d);
      for(const s of pair){
        const jamb=x+s*(d/2-.041);
        m.beam([jamb,b,z-.16],[jamb,b+h,z-.16],.092,pine);
        m.box(x+s*(d/2+.078),z+.05,.12,.08,b-.064,b+h+.127,0xcac2ac);
      }
      m.box(x,face,d,.102,b+h-.103,b+h,pine);
    }
    if(j===0){
      pier(-end,-1.56,floor,ceiling);
      opening(-1.56,-.06,floor,2.369);
      pier(-.06,.46,floor,ceiling);
      opening(.46,2.28,1.55,1.13);
      pier(2.28,end,floor,ceiling);
      // Keep the hardware outside the doorway and the leaf wide enough
      // to cover the opening when closed.
      const left=-2.305;
      m.box(left,z+.215,1.459,.119,.607,2.851,0x52473c);
      if(m.near) {
        strip(m,left,z+.297,1.39,.641,2.164,0xdac099,boards);
        for(const y of [.85,2.41]){
          m.box(left,z+.305,1.452,.081,y,y+.108,0x715944);
          m.box(-1.787,z+.362,.55,.054,y+.017,y+.078,0x3e3832);
        }
        m.beam([-2.916,.97,z+.32],[-1.73,2.41,z+.32],.079,0x735641);
        m.box(-2.845,z+.404,.057,.074,1.45,1.69,steel);
        for(const x of [-1.545,-.08])m.box(x,z+.055,.12,.265,floor,3.016,0xc9c3ae);
        m.box(-.81,z+.17,2,.59,2.91,3.035,0x89867a);
        for(const x of [-1.68,.06])m.beam([x,2.51,z+.04],[x,2.916,z+.42],.075,0x5a574a);
      }
    }else if(j!==2) {
      pier(-end,-1.64,floor,ceiling);
      opening(-1.64,-.155,2.05,.79);
      pier(-.155,.19,floor,ceiling);
      opening(.19,1.64,2.05,.79);
      pier(1.64,end,floor,ceiling);
    }else pier(-end,end,floor,ceiling);
    if(m.near){
      m.box(0,z-.045,w+.11,.19,4.027,4.23,0xa4a090);
      for(const s of pair)streak(s*(w/2-.105),z+.124,.401,.86,4.219);
    }
  });
  // Thin overhangs shelter the dark upper windows. The limewash runs
  // over the stone in one horizontal band and up the square piers.
  m.box(0,0,6.2,6.18,ceiling,4.5,0xaca997);
  m.box(0,0,5.76,5.68,4.5,6.08,0xb4b1a8);
  m.rect(0,0,6.2,6.18,7.475,ceiling);
  m.box(0,0,5.05,5,6.08,7.12,0x302e2b);
  m.box(0,0,6.68,6.59,7.12,7.41,0xaba79b);
  if(m.near)m.box(0,0,6.83,6.74,7.38,7.468,0xcecab9);
  for(const i of pair)for(const j of pair){
    m.beam([i*2.575,.54,j*2.585],[i*2.575,4.23,j*2.585],.429,plaster);
    if(m.near)m.box(i*2.575,j*2.585,.49,.49,.54,.855,0x9a9481);
    m.beam([i*2.736,4.46,j*2.696],[i*2.736,7.143,j*2.696],.515,plaster);
  }
  sideFaces(m,5.76,5.68,(w,z,j)=>{
    m.box(0,z-.074,.409,.331,4.46,7.143,plaster);
    if(!m.near){
      strip(m,0,z+.04,w,5.04,.18,plaster,0);
      return;
    }
    for(const s of pair)streak(s*(w/2-.144),z+.135,.485,4.51,7.11);
    streak(0,z+.115,.394,4.51,7.11);
    m.box(0,z-.087,w,.292,6.824,7.14,plaster);
    m.box(0,z-.038,w+.06,.28,6.04,6.139,0xb4ab96);
    strip(m,0,z+.024,w,4.51,1.54,0xf4f1eb,5);
    m.box(0,z+.015,w,.133,5.04,5.22,plaster);
    m.box(0,z+.386,w+.81,.081,7.183,7.25,0x69675e);
    for(const x of [-w*.233,w*.233]){
      const a=z-.221;
      strip(m,x,a,w*.385,6.091,.784,j===2?0x39403f:0x2b3130,0);
      m.box(x-.66,a+.05,.072,.101,6.075,6.91,0x595347);
    }
    for(let i=-2;i<=2;i++)m.beam([i*1.141,6.926,z],[i*1.141,7.114,z+.365],.084,0x646356);
  });
  marshInterior(m);
  if(m.near)marshIvy(m);
}

function marshInterior(m) {
  const oak=0x70513b, faded=0xb18b60;
  // A low bench looking out over the trail. Both this and the field
  // table have a solid top even during the transition to the near mesh.
  for(const [x,z,w,d,h] of [[1.96,-.26,.55,2.08,1.102],[-1.83,-1.08,.82,1.94,1.34]]){
    m.rect(x,z,w,d,h);
    m.box(x,z,w,d,h-.095,h,oak,0,1,1,faded);
    for(const u of pair)for(const v of pair){
      const a=x+u*(w/2-.099),b=z+v*(d/2-.1);
      m.beam([a,.56,b],[a,h-.09,b],.09,0x604835);
    }
    if(!m.near)continue;
    for(const v of pair)m.box(x,z+v*(d/2-.115),w-.08,.08,.78,.88,oak);
    m.box(x,z,.06,d-.14,.785,.873,0x583c30);
    const a=x-w/2+.018,b=x+w/2-.018,e=z+d/2-.014,c=z-d/2+.014;
    m.face([a,h+.023,e],[b,h+.023,e],[b,h+.023,c],[a,h+.023,c],0xe6cea4,boards);
  }
  m.box(.56,-2.274,1.895,.085,1.112,3.02,oak);
  if(!m.near)return;
  strip(m,.56,-2.203,1.76,1.181,1.76,0xfffffa,6);
  for(const y of [1.128,2.957])m.box(.56,-2.216,1.945,.12,y,y+.062,faded);
  // Open sketchbook. Reuse part of the wall chart on the left leaf.
  m.frame(-1.72,-.884,-PI/2,()=>{
    m.box(0,0,.638,.445,1.36,1.405,0x4b4935);
    for(const s of pair)m.box(.154*s,0,.277,.423,1.4,1.445,0xf3ebd0);
    m.face([-.265,1.46,.172],[-.035,1.46,.172],[-.035,1.46,-.173],[-.265,1.46,-.173],
      0xfffbee,6,[[.069,.123],[.487,.123],[.487,.738],[.069,.738]]);
    for(let i=0;i<8;i++){
      const z=-.14+.04*i;
      m.face([.04,1.46,z],[.251,1.46,z],[.251,1.46,z+.02],[.04,1.46,z+.02],0xd5c9b1);
    }
    m.beam([.134,1.48,-.04],[.244,1.48,.12],.021,0xb13523);
    m.tri([.119,1.485,-.04],[.148,1.485,-.046],[.114,1.485,-.083],0x835332);
  });
  // Flask with a metal neck and a dark rim around the enamel cup.
  m.ring(-1.953,-1.73,.108,.108,1.36,.108,.108,1.71,0x497066,10,null);
  m.ring(-1.953,-1.73,.11,.11,1.71,.078,.078,1.736,0xb5b4a2,10,null);
  m.disc(-1.953,-1.73,.078,1.736,1.825,0x414946,10);
  m.ring(-1.68,-1.53,.067,.067,1.36,.092,.092,1.495,ivory,10,null);
  m.ring(-1.68,-1.53,.092,.092,1.495,.092,.092,1.518,0x364b54,10,null);
  m.ring(-1.68,-1.53,.072,.072,1.51,.057,.057,1.42,0x9b9686,10,null);
  m.disc(-1.68,-1.53,.066,1.4,1.421,0x775135,10);
  for(const h of [1.4,1.47])m.beam([-1.609,h,-1.53],[-1.54,h,-1.53],.022,ivory);
  m.beam([-1.54,1.39,-1.53],[-1.54,1.483,-1.53],.025,ivory);
}

// Tendrils on the jamb and across the blank back wall. Keep the
// woody stems through winter and shed only the outer leaf clusters.
function marshIvy(m) {
  const next=random(38113);
  function vine(points,z) {
    for(let i=1;i<points.length;i++){
      const [a,h,w=z]=points[i-1],[x,y,k=z]=points[i];
      const len=Math.hypot(x-a,y-h),u=(y-h)*.022/len,v=(a-x)*.022/len;
      m.face([a-u,h-v,w],[a+u,h+v,w],[x+u,y+v,k],[x-u,y-v,k],0x57422f);
      if(y<1.24)continue;
      m.foliage(()=>{
        for(let j=0;j<4;j++){
          const t=.22+.23*j,angle=.84+next()*1.45+(j%2)*PI;
          const b=mix([a,h,w],[x,y,k],t),r=.14+next()*.155;
          const d=r*sin(angle),e=r*cos(angle);
          const tip=[b[0]+d,b[1]+e,b[2]+.071+next()*.07];
          const p=[b[0]+.38*d-.35*e,b[1]+.38*e+.35*d,b[2]+.057+next()*.03];
          const q=[p[0]+.7*e,p[1]-.7*d,b[2]+.035];
          const col=tint(0x638044,.72+.51*next());
          m.tri(b,p,tip,col);
          m.tri(b,q,tip,tint(col,.83));
        }
      });
    }
  }
  const edge=[2.297,2.99,2.752],bend=[2.31,1.684,2.84];
  vine([[2.16,.56],[2.28,1.01,2.77],bend,[2.30,2.35,2.841],edge,[2.02,3.29],[1.64,3.52],[1.13,3.76]],2.721);
  vine([edge,[1.96,3.13],[1.49,3.02],[1.08,3.17],[.62,3.021]],2.721);
  vine([bend,[1.914,1.311,2.78],[1.492,1.295],[1.23,1.044]],2.727);
  m.frame(0,0,PI,()=>{
    const fork=[-.924,2.002],arm=[.177,2.885];
    vine([[-1.73,.56],[-1.61,1.213],[-1.29,1.36],fork,[-.305,2.452],arm,
      [.43,3.296],[.972,3.273],[1.387,3.712],[1.72,3.69]],2.717);
    vine([fork,[-1.48,2.56],[-1.72,2.95],[-2.117,3.09],[-2.28,3.616]],2.723);
    vine([arm,[-.53,3.02],[-.81,3.469],[-.784,3.763]],2.721);
  });
}

// Riverine lowland. The 1998 photograph informs the white corner posts,
// mottled stone, deep lintel and short eaves of the two-level silhouette.
export function reedGP(m) {
  const r=random(27637);
  pad(m,0,.42,8.45,8.1,.56,0xb2aa96);
  flight(m,0,4.47,2.85,.56,3,.41);
  marshHouse(m);
  pole(m,1.96,-1.78,7.45,8.52);
  annex(m,-10.37,-2.13,.085,7.43,4.65,0xd0cdae,0x926e56);
  sideWall(m,r,11.24,-1.07,11.72,1.36,true);
  sideWall(m,r,-11.91,-7.4,13.93,1.02);
  track(m,r,[[0,5.71],[0,9.08],[-2.12,14],[-4.4,19],[-5.7,25.48]],2.71);
  for(const [x,z,w,d] of [
    [8.8,9.3,8.1,8], [14.3,16,6,11], [2.4,17,6.2,7.1],
    [-11.1,10.2,7.4,6.2], [-14.6,15.1,5.9,3.8], [-9.6,20.34,4,5.2],
    [4.9,-8.12,12.35,5.4], [-1.32,-12.95,6.6,4.2]
  ])reedBed(m,r,x,z,w,d);
  for(let j=0;j<8;j++) boulder(m,r,5.1+j*1.72,6+sin(j)*1.16,.43+.54*r(),.47+.37*r());
  pine(m,r,-16.7,-8.8,6.51);
  pine(m,r,13,-9,7.41);
  pine(m,r,16.5,-8,4.88);
  if(!m.near)return;
  for(const x of [-3.87,3.87]) {
    for(let j=-3;j<=4;j++) m.box(x,j,.073,.076,.56,1.43,rust);
    for(const y of [.98,1.42])m.box(x,.5,.071,7,y,y+.065,steel);
  }
  for(let i=0;i<6;i++){
    const x=7+i*1.51;
    m.box(x,3.61,.146,.142,-.22,1.19+.19*sin(i),0x534334);
    if(i)m.beam([x-1.51,.83+.19*sin(i-1),3.61],[x,.83+.19*sin(i),3.61],.068,0x78614b);
  }
}

// The low post now houses a fictional field collection. The opening,
// window wells and projecting roof should line up as the player enters.
function fieldHouse(m){
  const h=.93,top=3.98,w=7.06,z=4.06,back=3.74,sill=1.91,head=3.43;
  const green=0xebe4ce,cream=0xd4c9ab,trim=0x777964;
  // Upper volumes all start above the walkable floor.
  m.box(0,0,14.92,8.85,top,4.35,0x9a9a84);
  m.rect(0,0,14.92,8.85,4.35,top);
  m.box(0,.14,7.56,6.2,4.26,4.71,0x9d9b8b,m.near?stone:0,.83,.55);
  gallery(m,7.08,5.51,4.69,2.37,4,0xede9de,daub,.33);
  pole(m,-2.91,-1.75,7.22,9.08,-1);

  function pier(a,b,l=h,t=top){
    const x=(a+b)/2;
    m.rect(x,(z+back)/2,b-a,z-back,t,l===h?undefined:l);
    // Keep each pattern registered along the entire facade.
    const u=x=>.5+x/(2*w),v=y=>(y-h)/(top-h);
    const uv=[[u(a),v(l)],[u(b),v(l)],[u(b),v(t)],[u(a),v(t)]];
    m.face([a,l,z],[b,l,z],[b,t,z],[a,t,z],m.near?green:0x868666,m.near?daub:0,uv);
    if(m.near)m.face([a,l,back],[b,l,back],[b,t,back],[a,t,back],cream,m.near?lime:0,uv);
  }
  function cut(a,b,l,t){
    pier(a,b,t);
    for(const x of [a,b])m.face([x,l,z],[x,l,back],[x,t,back],[x,t,z],0xa9a18b);
    m.face([a,t,z],[b,t,z],[b,t,back],[a,t,back],0x797967);
    if(l===h)return;
    pier(a,b,h,l);
    const x=(a+b)/2;
    m.box(x,3.89,b-a+.22,.56,l-.119,l+.024,0x9c9982);
    if(!m.near)return;
    m.box(x,3.92,b-a,.118,t-.08,t,steel);
    for(const u of [a+.06,x+Math.sign(x)*.507,b-.06])m.beam([u,l,3.9],[u,t,3.9],.092,steel);
    m.box(x,3.9,b-a,.094,t-.414,t-.352,steel);
  }
  pier(-w,-6.06);
  cut(-6.06,-3.28,sill,head);
  pier(-3.28,.73);
  cut(.73,2.87,h,3.27);
  pier(2.87,3.28);
  cut(3.28,6.06,sill,head);
  pier(6.06,w);
  block(m,0,-3.9,w*2,.32,h,top,green,daub);
  for(const s of pair){
    block(m,s*6.9,0,.32,2*back,h,top,green,daub);
    m.frame(0,0,s*PI/2,()=>windowBand(m,5.29,7.1,2.76,.71,5,steel));
    if(m.near)m.box(s*6.48,0,1.69,8.84,.9,1.43,base);
    // The old plinths project into the room as low shelves.
    m.rect(s*6.48,0,1.69,8.84,1.43);
    for(const x of [3.08,6.29,6.91]){
      if(m.near)m.box(s*x,4.09,.25,.39,.91,top,trim);
      else strip(m,s*x,4.12,.25,.91,top-.91,trim,0);
    }
  }
  m.box(1.8,4.8,3.81,1.82,3.44,3.56,0x696e5a);
  m.rect(1.8,4.8,3.81,1.82,3.56,3.44);
  for(const x of [.52,3.08])block(m,x,5.43,.19,.19,.88,3.46,0x626953);
  if(!m.near)return;
  // Retracted sliding timber door, roller straps and a worn grip.
  m.box(-.42,4.2,2.19,.128,.98,3.24,0x594e3e);
  strip(m,-.42,4.281,2.104,1.01,2.198,0xe7c8a0,boards);
  m.rect(-.42,4.23,2.19,.28,3.24);
  for(const x of [-1.183,.35]){
    m.box(x,4.345,.082,.064,2.97,3.386,rust);
    m.frame(x,4.33,0,()=>m.beam([0,3.367,-.041],[0,3.367,.094],.156,steel,8));
  }
  m.box(.59,4.27,5.065,.097,3.285,3.367,0x443d35);
  for(const y of [1.09,2.931])m.box(-.42,4.303,2.18,.057,y,y+.139,trim);
  for(const u of [.76,2.84])m.box(u,3.913,.109,.442,.919,3.268,0x656858);
  for(const y of [1.786,2.121])m.box(.436,4.346,.057,.124,y,y+.059,steel);
  m.box(.436,4.414,.057,.057,1.789,2.17,0xc5ab81);
  m.beam([-1.404,1.209,4.316],[.423,2.931,4.316],.095,0x725f47);
  // Shadow below the coping. Damp follows the downpipes to the stone.
  for(const s of pair)m.frame(0,0,s===1?0:PI,()=>{
    m.box(0,4.39,14.92,.14,4.08,4.23,0x625e4a);
    m.box(0,4.34,14.91,.19,4.29,4.37,0xb1ac95);
    const u=6.601;
    m.beam([u,4.21,4.43],[u,3.67,4.197],.146,0x90745b,6);
    m.beam([u,3.67,4.197],[u,1.6,4.197],.146,0x706656,6);
    m.beam([u,1.6,4.197],[u,1.509,4.436],.14,rust,6);
    for(const y of [1.89,3.33])m.box(u,4.17,.22,.24,y,y+.07,0x49483f);
  });
  fieldCollection(m);
}

// Section of a marsh cut into the specimen cabinet. Each slat has a
// gravel lip, a strip of open water and a shaded, stepped bank. No map
// coordinates. All of the tiny reed heads sit above the packing grid.
function fieldModel(m){
  const r=random(1745),edge=[-.08,-.29,-.24,-.11,.16,.06,-.15,-.21,.11,.17,.23];
  let previous;
  for(let i=0;i<edge.length;i++){
    const x=-1.14+i*.228,a=edge[i],w=.149+.071*cos(i*1.3);
    const row=[.565,a+w+.06,a+w,a-.04,a-.115,-.44,-.562].map((z,j)=>{
      const y=[1.744,1.816,1.775,1.775,1.84,1.919+.089*cos(i*1.75),1.839][j];
      return [x,y,z];
    });
    if(i)for(let j=0;j<6;j++){
      const col=[0x9d9858,0xe7c082,0x589ba6,0xc39863,0x658258,0x385c47][j];
      m.face(previous[j],row[j],row[j+1],previous[j+1],tint(col,.97+.125*r()));
      if(j===2&&i%2)path(m,x-.114,(a+edge[i-1])*.5+.043,.108,.027,1.793,0xb5dadd,0);
    }
    if(i===0||i===10)for(let j=0;j<6;j++){
      const a=row[j],b=row[j+1];
      m.face(a,b,[x,1.702,b[2]],[x,1.702,a[2]],0x877155);
    }
    previous=row;
    if(i>0&&i<10){
      const [u,y,v]=row[i%3?4:1];
      for(let t=0;t<3;t++){
        const x=u+r()*.158-.057,z=v+r()*.049;
        const p=[x,y-.063,z],q=[x+.036,y-.045,z],tip=[x+.038,y+.079+r()*.088,z-.013];
        m.tri(p,q,tip,0x898c43);
        m.tri([x-.03,tip[1]-.067,z],[x+.044,tip[1]-.043,z+.027],[x+.046,tip[1]+.062,z],0xe3b468);
      }
    }
    if(i%3!==1&&i>0&&i<10){
      const [u,y,v]=row[5];
      m.ring(u,v,.089,.071,y-.109,.018,.019,y+.143,0x3b634d,6);
    }
  }
}

function fieldCollection(m){
  const walnut=0x665340, oak=0x95784e, paper=0xfff9e9;
  // Limewashed interior over a timber dado. Carry the old floor line
  // through the entrance and leave a clear path to the windows.
  m.wall([-5.62,.952,3.74],[5.62,.952,3.74],[-5.62,.952,-3.74],[5.62,.952,-3.74],0xbbae9e,boards,56,16);
  strip(m,0,-3.696,13.48,1.47,2.49,0xc1bed1,lime);
  strip(m,0,-3.67,13.48,.956,.732,0xa49273,boards);
  m.box(0,-3.661,13.44,.122,1.636,1.735,walnut);
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    strip(m,0,-6.711,7.474,1.479,2.482,0xc9c7bd,lime);
    strip(m,0,-6.675,7.456,.972,.746,0x9b805d,boards);
    m.box(0,-6.63,7.43,.123,1.619,1.723,walnut);
    m.box(0,-6.177,7.417,1.089,1.419,1.473,0x8b7757,boards);
    m.box(0,-3.9,7.42,.22,3.795,3.989,0x6f6a57);
  });
  // The two plates use free space on the existing frontier atlas.
  function print(x,z,y,w,d,ink){
    m.box(x,z,w+.127,.122,y-.064,y+d+.065,walnut);
    strip(m,x,z+.084,w,y,d,paper,ink);
    for(const v of [y-.052,y+d])m.box(x,z+.093,w+.14,.098,v,v+.056,oak);
  }
  print(1.6,-3.511,1.477,2.599,2.282,4);
  print(-3.18,-3.511,1.655,1.833,2.008,3);
  for(const [x,w] of [[1.6,2.58],[-3.18,1.85]]) {
    m.box(x,-3.294,w+.14,.251,1.311,1.383,0xb9a37c);
    m.rect(x,-3.421,w+.14,.469,1.399);
  }
  for(const x of [-2.93,1.624]){
    m.box(x,0,.213,7.49,3.791,3.985,0x706f5c);
    for(const s of pair)m.box(x,s*.656,.027,.038,3.554,3.861,steel);
    m.box(x,0,.261,1.51,3.52,3.611,0x625e52);
    for(const s of pair)m.beam([x+s*.062,3.508,-.668],[x+s*.062,3.508,.668],.056,0xdbdbc6,6);
  }

  // A tied bunch shows the split panicles and a few loose blades.
  // Each ear has its own rachis, with alternating tapered branches.
  const r=random(91563);
  m.frame(-6.014,-1.249,0,()=>{
    m.ring(0,0,.227,.207,1.465,.282,.248,2.14,0xb18a5d,12,0x5e482f);
    for(const y of [1.531,1.802,2.072]){
      const w=.253+(y-1.45)*.085;
      m.ring(0,0,w,w*.916,y,w,w*.916,y+.053,0x765337,12,null);
    }
    for(let i=0;i<11;i++){
      const a=i*2.4,x=cos(a),z=sin(a),c=i%2?0xb78348:0xd5b16b;
      const h=2.534+.52*r(),span=.192+r()*.251;
      const tip=[x*span,h,z*span],base=[x*.091,2.108,z*.091];
      const edge=(p,s)=>[p[0]+z*s,p[1],p[2]-x*s];
      m.face(edge(base,.016),edge(base,-.016),edge(tip,-.016),edge(tip,.016),0x8b7744);
      const node=mix(base,tip,.48);
      m.tri(edge(node,.036),edge(node,-.036),[x*(span+.218),h-.16,z*(span+.218)],0x92804b);
      for(let j=0;j<8;j++){
        const t=j*.891+.38;
        const p=[tip[0]+.018*j*x,tip[1]+.031*j,tip[2]+.018*j*z];
        const q=[p[0]+.067*cos(t),p[1]+.073,p[2]+.067*sin(t)];
        m.tri(edge(p,.051),edge(p,-.019),q,tint(c,.77+r()*.463));
        m.tri([p[0],p[1]-.037,p[2]],[p[0]+.033,p[1]+.046,p[2]-.041],q,c);
      }
    }
  });
  // Flat collection boxes in the shade of the west window.
  for(let i=0;i<4;i++){
    m.frame(-6.11+i*.038,1.14,.084*i,()=>{
      const h=1.476+i*.168;
      m.box(0,0,.713,1.014,h,h+.152,i%2?0x9b8a69:0x716b51);
      m.box(0,0,.75,1.052,h+.132,h+.178,0xb9a580);
      m.box(.382,.024,.032,.236,h+.047,h+.117,0xe7d9b5);
    });
  }

  // The low bench looks out over the grass. Narrow gaps between the
  // slats let a stripe of the worn floor show through.
  for(const x of [3.471,4.978]) {
    for(const s of pair)m.box(x,-1.258+s*.191,.112,.099,.917,1.346,steel);
    m.box(x,-1.258,.128,.534,1.272,1.354,walnut);
  }
  for(let j=0;j<4;j++)m.box(4.224,-1.465+j*.137,1.943,.12,1.348,1.433,j%2?0xa68a62:0x8e734e);
  m.rect(4.224,-1.258,1.926,.552,1.433);
  m.beam([3.444,1.094,-1.258],[4.99,1.094,-1.258],.066,walnut);

  // Shallow specimen drawers and a brass pull on each one.
  const x=-2.485,z=-.43;
  m.frame(x,z,0,()=>{
    m.box(0,0,2.38,1.234,.947,1.709,walnut,boards);
    m.rect(0,0,2.46,1.29,2.16);
    m.box(0,0,2.479,1.327,1.656,1.727,oak);
    for(const s of pair){
      for(const y of [1.042,1.336]){
        m.box(s*.574,.635,1.06,.069,y,y+.239,0x886d48);
        m.box(s*.574,.694,.178,.038,y+.078,y+.174,0xc0a467);
        m.beam([s*.574-.112,y+.11,.729],[s*.574+.112,y+.11,.729],.044,0x665637,5);
      }
      m.box(s*1.187,0,.091,1.173,1.716,1.829,walnut);
      m.box(0,s*.583,2.472,.085,1.66,1.809,walnut);
    }
    fieldModel(m);
  });
}

// Central plain. A low, spreading silhouette behind a weathered double
// gate. A preserved South Korean post informed the flaking colours and
// gateway material only. The open space and wall plan are invented.
export function hillGP(m) {
  const r=random(43965);
  m.box(0,.24,17,12.44,-.44,.93,base,m.near?stone:0,.87,.54,0xb2ac96);
  m.tread(0,.24,17,12.44,.93);
  if(m.near){
    // Cut the four porch surfaces around the wooden floor. Coplanar
    // layers would occupy the same two-centimetre packing interval.
    path(m,0,5.1,17,2.72,.952,0xb2ac96,lime);
    path(m,0,-4.86,17,2.24,.952,0xb2ac96,lime);
    for(const s of pair)path(m,s*7.06,0,2.88,7.48,.952,0xb2ac96,lime);
  }
  flight(m,1.8,6.46,4.59,.93,5,.41);
  fieldHouse(m);
  for(const s of pair) {
    m.frame(1.8,13.37,0,()=>{
      block(m,s*3.34,0,.43,.47,-.21,3.96,0x6c6d56);
      block(m,s*3.34,0,.71,.73,-.24,.69,0xa39e8c);
      wireGate(m,s*3.24,0,3.18,3.23,s*(s>0?1.26:1.05),-s);
      sideWall(m,r,s*8.52,0,10.12,1.24);
      for(let j=0;j<6;j++) {
        const x=s*(3.46+j*2.018);
        m.box(x,0,.105,.119,1.26,3.46,0x704e3b);
        if(!m.near||!j)continue;
        lattice(m,x-s*1.009,0,2.018,1.28,3.224,14,.153,rust);
        m.box(x-s*1.009,0,2.018,.082,3.194,3.284,0x6b5d4b);
        m.beam([x,3.436,0],[x-s*2.018,3.436,0],.039,rust,3);
      }
    });
  }
  track(m,r,[[1.8,8.5],[1.8,13.4],[2.39,17.8],[4.1,22.3],[5.8,27.7]],4.13);
  m.frame(-12.8,-3.1,.091,()=>{
    sideWall(m,r,0,0,7.9,1.56,true);
    sideWall(m,r,0,6.94,7.8,.68,true);
    for(const s of pair)m.frame(s*3.7,3.54,PI/2,()=>sideWall(m,r,0,0,6.42,.99,true));
  });
  for(let k=0;k<18;k++)boulder(m,r,-10-6*r(),4+5*r(),r()*.77+.2,.23+r()*.65);
  reedBed(m,r,-6.42,18.86,9.22,5.64,1.06);
  reedBed(m,r,11.56,16.83,6.95,3.7,.91);
  reedBed(m,r,11.94,1.34,5.21,12,1.16);
  pine(m,r,12.93,-6.48,8.14);pine(m,r,16,-5.1,6.81);
  pine(m,r,-12.75,-8.12,5.97);
}

// A level granite lip and broken lower course. Keep the grazing surface
// identical at both detail levels and above the pedestrian height limit.
function forestLedge(m) {
  const {x,z,h}=shelf,r=random(6303);
  const rim=[[-1.12,-.09],[-.82,-.68],[.25,-.76],[.98,-.47],
    [1.17,.11],[.73,.74],[-.34,.77],[-.87,.57]];
  const points=[],foot=[],mid=[],top=[];
  for(const [a,b] of rim) {
    points.push([x+a,h,z+b]);
    foot.push([x+a*(1.3+r()*.32),-.16,z+b*1.7]);
    mid.push([x+a*1.39,h*(.49+.15*r()),z+b*1.46]);
    top.push([x+a*1.25,h*(.76+.11*r()),z+b*1.25]);
  }
  for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length;
    m.tri([x,h,z],points[k],points[j],0xbab19f,15);
    m.face(foot[k],foot[j],mid[j],mid[k],tint(0x857b6e,.79+.32*r()),15);
    m.face(mid[k],mid[j],top[j],top[k],tint(0xa99a8a,.76+.38*r()),15);
    m.face(top[k],top[j],points[j],points[k],tint(0xb9b5a9,.82+.22*r()),15);
  }
  m.rect(x,z,2.49,1.85,h);
  boulder(m,r,x+1.14,z+.62,.73,.72);
  boulder(m,r,x+1.82,z+.29,.66,.47);
  boulder(m,r,x-1.07,z-.55,.61,.65);
  if(!m.near)return;
  // The rock top stays dry beneath the hooves. Four short occlusion
  // marks work on devices that do not cast real-time animal shadows.
  m.frame(x,z,shelf.yaw,()=>{
    for(const s of pair)for(const front of [true,false]){
      const u=(front?.248:-.316)+s*(front?.058:-.044)+.013;
      const v=s*(front?.094:.101);
      const edge=a=>[u+cos(a)*.081,h+.017,v+sin(a)*.044];
      for(let j=0;j<8;j++)m.tri([u,h+.017,v],edge((j+1)*TAU/8),edge(j*TAU/8),0x766e5e,15);
    }
  });
  for(const [u,v] of [[-.74,.12],[.63,-.46],[.51,.47],[-.61,-.41]]){
    for(let i=0;i<17;i++){
      const a=r()*TAU,dx=cos(a),dz=sin(a),ray=.04+r()*.13;
      const bx=x+u+dx*ray,bz=z+v+dz*ray;
      m.tri([bx-.012*dz,h-.01,bz+.012*dx],[bx+.012*dz,h-.01,bz-.012*dx],
        [bx+.093*dx,h+.061+r()*.101,bz+.097*dz],tint(0xb0a56d,.66+r()*.53));
    }
  }
}

// An invented public viewing room in a disused exhibit. The stairs,
// furnishings and interior are interpretive, with no real post layout.
const roomLevel=5.14;
function mountainSteps(m) {
  const x=-7.21,w=2.17,start=3.69,end=-1.92,deck=1.75,n=19;
  const step=(start-end)/n,rise=(roomLevel-deck)/(n+1);
  // Wear on the outer stone edges, even risers on the walking line.
  pad(m,-7.83,4.556,1.43,1.75,deck,0xb2ae9f);
  for(let j=0;j<n;j++){
    const z=start-(j+.5)*step,y=deck+(j+1)*rise;
    m.box(x,z,w,step,-.42,y,0xa09a87,0,1,1,0xcecab6);
    m.tread(x,z,w,step+.005,y);
    if(m.near){
      m.box(x,z+.427*step,w+.014,.068,y-.048,y+.009,0x908b7c);
      m.box(x-w/2-.014,z,.052,step,y-.293,y+.092,0x918976);
    }
    for(const s of pair){
      const u=x+s*(w/2-.074);
      m.rect(u,z,.094,step+.01,y+1.02,deck-.079);
      if(m.near&&j%3===0) {
        m.box(u,z,.092,.092,y,y+1.07,steel);
        m.box(u,z,.13,.13,y,y+.08,rust);
      }
    }
  }
  const landing=-2.93;
  pad(m,-7.013,landing,2.606,2.057,roomLevel,0xb3b2a6);
  function guard(u,v,a,b,y,h) {
    const len=Math.hypot(a-u,b-v);
    for(const h0 of [.55,1.02])m.beam([u,y+h0,v],[a,h+h0,b],.074,steel,5);
    if(m.near)for(const t of [0,.5,1]){
      const by=y+(h-y)*t;
      m.box(u+(a-u)*t,v+(b-v)*t,.091,.091,by,by+1.046,steel);
    }
    if(y===h && len>0)m.rect((u+a)/2,(v+b)/2,Math.abs(a-u)+.096,Math.abs(b-v)+.096,h+1.07,y-.02);
  }
  for(const s of pair){
    const u=x+s*(w/2-.074);
    guard(u,start, u,end,deck+.078,roomLevel-.079);
  }
  guard(-8.225,-1.94,-8.225,-3.85,roomLevel,roomLevel);
  guard(-8.225,-3.85,-5.91,-3.85,roomLevel,roomLevel);
  guard(-8.223,5.17,-8.223,3.69,deck,deck);
  guard(-8.223,5.17,-5.43,5.17,deck,deck);
  if(!m.near)return;
  // Raking stone course along the outer face of the solid stair.
  for(let j=0;j<n;j++){
    const z=start-(j+.5)*step,y=deck+(j+1)*rise;
    m.box(-8.298,z,.066,step,-.24,y-.23,0xd3c9b8,stone,.59,.65);
  }
  m.box(-8.311,-2.919,.069,2.03,-.19,roomLevel-.181,0xd3c9b8,stone,.6,.65);
}

function forestRoom(m) {
  // Local origin is above the solid lower storey. The short canopy stays
  // below the front window. The left-hand end bay admits the stair landing.
  const w=11.93,d=6.52,h=roomLevel,top=7.49;
  const wall=0xb7cdad,frame=0xbcb6a3;
  m.box(0,0,w+.33,d+.33,h-.24,h,base,0,1,1,0x918a72);
  m.tread(0,0,w,d,h);
  m.box(0,0,w+.82,d+.82,top,top+.25,0xbebbad);
  m.rect(0,0,w+.82,d+.82,top+.25,top);
  sideFaces(m,w,d,(span,z,side)=>{
    const count=side%2?3:6,unit=(span-.29)/count;
    // Arrive from the open end of the staircase. The doorway and the
    // landings share one level. Every other bay has a solid parapet.
    for(let j=0;j<count;j++) {
      const left=-span/2+.145+j*unit,mid=left+.5*unit;
      const gate=side===1 && !j;
      m.box(left,z-.137,.29,.321,h,top,frame);
      m.rect(left,z-.137,.29,.321,top,h-.13);
      if(gate) {
        if(m.near){
          m.box(mid,z-.13,unit-.29,.272,top-.157,top,steel);
          m.box(mid,z-.137,unit-.284,.376,h,h+.022,0xbaae8b);
          for(const s of pair)m.box(mid+s*(unit*.5-.179),z-.14,.069,.359,h,top-.137,0x576451);
        }
        continue;
      }
      m.box(mid,z-.104,unit,.207,h,h+.866,wall,m.near?lime:0,.68,.32,0xb6b091);
      m.box(mid,z-.035,unit,.354,h+.865,h+.956,frame);
      m.rect(mid,z-.094,unit,.27,h+1.02,h-.062);
      m.box(mid,z-.082,unit,.172,top-.192,top,wall);
      if(!m.near)continue;
      m.box(mid,z-.19,unit-.275,.067,top-.37,top-.171,0x73918a,glass);
      m.box(mid,z-.19,unit-.254,.094,top-.416,top-.36,steel);
      // Narrow glazed end panes flank a continuous open central view.
      const glazed=side===2 || (side===0 && (j===0 || j===count-1)) || (side===3 && j===1);
      if(glazed) {
        m.frame(mid,z-.176,0,()=>windowBand(m,unit-.27,0,h+.964,top-.42-h-.964,1,0x515349));
      }else{
        for(const s of pair) {
          const u=mid+s*(.5*unit-.17);
          m.box(u,z-.19,.061,.12,h+.953,top-.398,steel);
          m.beam([u,h+1.18,z-.19],[u-s*.269,h+.966,z-.19],.045,0x665f50);
        }
      }
    }
    m.box(0,z+.398,span+.82,.087,top+.09,top+.17,0x716b60);
    if(m.near) {
      for(let j=0;j<2*count;j++){
        const u=span*((j+.5)/(2*count)-.5);
        m.beam([u,top-.18,z],[u,top+.01,z+.33],.092,0x8a877a);
      }
      m.box(0,z+.174,span+.35,.389,top-.06,top+.012,0x777565);
    }
  });
  if(!m.near)return;
  const oak=0x886a4b;
  for(let j=0;j<26;j++){
    const z=(j-12.5)*.231;
    m.box(0,z,11.49,.227,h-.032,h+.022,tint(0xc19d78,.96+.086*sin(j*5.67)),boards,2.58,.24);
  }
  for(let j=-2;j<=2;j++){
    const x=j*1.96;
    m.box(x,0,.138,5.96,top-.143,top,0x665c48);
    if(Math.abs(j)!==1)continue;
    m.box(x,0,.28,1.18,top-.213,top-.14,0xa4a091);
    m.box(x,0,.209,1.1,top-.244,top-.211,0xc0bcae);
  }
  function seat(x,z,width) {
    for(const s of pair)for(const t of pair)
      m.box(x+s*(width/2-.08),z+t*.146,.065,.065,h,h+.413,0x4c4438);
    for(const j of [-1,0,1])m.box(x,z+j*.135,width,.126,h+.413,h+.465,oak);
    m.rect(x,z,width,.415,h+.64,h-.012);
  }
  seat(-3.69,1.74,2.63);
  seat(3.22,1.74,2.63);
  seat(3.51,-.82,.48);
  for(const x of [2.39,4.71])for(const z of [-2.51,-1.91]){
    m.box(x,z,.093,.093,h,h+.774,0x585341);
    m.box(x,z,.118,.118,h+.028,h+.082,steel);
  }
  const t=h+.849;
  m.box(3.55,-2.21,2.62,.92,h+.774,t,0xb89468,boards,1.52,.45);
  m.box(3.55,-1.858,2.39,.094,h+.602,h+.778,oak);
  m.rect(3.55,-2.21,2.62,.94,t,h-.039);
  // An open notebook, a pencil, an enamel mug and a two-tone flask.
  for(const s of pair){
    const x=3.56+s*.107;
    m.box(x,-2.013,.214,.291,t,t+.022,0x423a2e);
    m.box(x,-2.013,.203,.278,t+.022,t+.045,0xe7dcc0);
    for(let k=0;k<5;k++)m.box(x,-2.11+k*.038,.158,.011,t+.045,t+.056,0x958778);
  }
  m.beam([3.864,t+.02,-1.899],[3.894,t+.02,-2.082],.022,0xb97a33);
  m.disc(4.32,-2.41,.09,t,t+.294,0x557575,10);
  m.disc(4.32,-2.41,.092,t+.052,t+.083,0xccc2b2,10);
  m.ring(4.32,-2.41,.09,.09,t+.29,.054,.054,t+.35,steel,10);
  m.disc(4.32,-2.41,.065,t+.349,t+.422,0x8b8271,10);
  m.disc(4.115,-2.22,.057,t,t+.109,0xe1d8bf,10);
  m.disc(4.115,-2.22,.059,t+.108,t+.124,0x40596b,10);
  m.disc(4.115,-2.22,.045,t+.124,t+.138,0x7d7461,10);
  m.box(4.187,-2.22,.047,.023,t+.03,t+.087,0xe1d8bf);
}

// Eastern woodland. A longer ribbon of glass and a stepped stone base
// sit beneath a shallow folded roof. The trail curls around a rock outcrop.
export function pineGP(m) {
  const r=random(7923);
  forestLedge(m);
  pad(m,0,0,14.58,11.2,1.75,0xbdb7a5,stone);
  flight(m,-1.13,5.6,2.75,1.75,10,.38);
  mountainSteps(m);
  block(m,0,-.69,11.66,6.43,1.74,5.075,0xd0cdc1,stone);
  for(const s of pair) {
    m.frame(0,-.69,s*PI/2,()=>windowBand(m,4.1,5.89,3.56,.75,3,steel));
    m.frame(s*4.23,0,0,()=>windowBand(m,2.53,2.55,3.56,.75,2,steel));
  }
  door(m,-1.2,2.52,1.75,1.27,ivory);
  m.box(-1.2,3.19,2.47,1.54,4.25,4.45,0x616d57);
  m.frame(0,-.69,0,()=>{
    forestRoom(m);
    roof(m,13.22,7.88,7.77,.92,0x607775);
    pole(m,4.66,-1.85,7.67,10.24);
  });
  for(const s of pair) {
    for(let j=0;j<6;j++){
      const x=s*(3.16+1.3*j)-1.2;
      boulder(m,r,x,6.3+r()*.9,.94+r()*.72,1.18+1.04*r());
    }
  }
  annex(m,11.98,-4.3,.19,5.81,4.12,0xb8bca2,0x698a85);
  track(m,r,[[-1.13,9.4],[-2.77,13.42],[-5.14,17.03],[-6.6,20.6],[-7.81,26.31]],2.51);
  for(const [x,z,h] of [[-13,1,8],[-10.63,3.55,6.83],[-15.2,-8.7,10.13],
    [-11.1,-7.2,8.65],[12.1,7.6,7.75],[14.3,4.5,9.85],[17.3,9.8,6.31],
    [8.63,13.05,7.63],[-13.3,12.6,5.66],[-17,9.2,8.37],[2.44,-10.81,8.27],
    [-4.78,-13.11,10.06],[7.86,-12.68,8.18]])pine(m,r,x,z,h);
  for(let j=0;j<11;j++)boulder(m,r,6.46+j*.77,11+r()*6,.39+r()*1.06,.65+r()*1.05);
  reedBed(m,r,-12.24,9.49,6.1,4.8,1.09);
  reedBed(m,r,2.53,13.31,5.84,6.1,.83);
  if (!m.near)return;
  for(let i=-4;i<=4;i++) {
    if(i===-1||i===0)continue;
    const x=i*1.34;
    m.box(x,5.24,.119,.113,1.72,2.77,0x655444);
    if(i===-2||i===4)continue;
    for(const y of [2.27,2.67])m.box(x+.67,5.24,1.39,.12,y,y+.09,0x584e40);
  }
}
