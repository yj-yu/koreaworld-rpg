// Lake Sijung, Majon's seafront and the ridge east of Kaesim Temple.
// Footprints and outlook positions are mapped. The pavilion's upper
// structure and the individual cliff faces are local interpretations.
import { PI, DEG, sin, cos, min, max, abs, round, hypot, tint, mix, TEX } from './model-kit.mjs';

const both=[-1,1],grey=0xbcb4a7,granite=0xd0c8ba,teal=0x365f52,wood=0x813a2d;
const navy=0x3c4b52,tile=0x606970,ink=TEX.station;
function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const sign=patch(3,3,128,42),board=patch(141,3,111,42);
const windows=[0,1,2].map(i=>patch(2+i*54,51,50,54)),doors=patch(167,51,86,54);
const beam=patch(3,111,122,23),rafters=patch(131,111,122,23);
const tuff=patch(4,140,136,112),pavers=patch(146,139,55,51);
const flower=patch(206,140,47,48),stone=patch(146,194,107,59);
const up=([x,y,z],h)=>[x,y+h,z];

function panel(m,x,z,w,y,t,uv,col=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],col,ink,uv);
}

function paving(m,x,z,w,d,y,uv,col,n=1,k=1) {
  const p=(i,j)=>[x+w*(i/n-.5),y,z+d*(j/k-.5)];
  for(let i=0;i<n;i++)for(let j=0;j<k;j++)
    m.face(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),col,ink,uv);
}

function landing(m,x,z,w,d,y,bottom,col=0xffffff) {
  if(!m.near)return m.box(x,z,w,d,bottom,y,grey);
  const corner=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
  for(let i=0;i<4;i++) {
    const [a,b]=corner[i],[p,q]=corner[(i+1)%4];
    const n=max(1,round((i%2?d:w)/4.4)),h=y-bottom;
    for(let j=0;j<n;j++){
      const A=[a+(p-a)*j/n,bottom,b+(q-b)*j/n],B=[a+(p-a)*(j+1)/n,bottom,b+(q-b)*(j+1)/n];
      m.face(A,B,up(B,h),up(A,h),col,ink,stone);
    }
  }
  paving(m,x,z,w,d,y,pavers,col,max(1,round(w/3.5)),max(1,round(d/3.5)));
  m.tread(x,z,w,d,y);
}

// Rise and run share endpoints with the landings, including after rotation.
function steps(m,x,z,w,n,run,high,low,skirt=.4,rock=false) {
  const a=x-w/2-.026,b=x+w/2+.026,end=z+n*run;
  if(!m.near){
    m.face([a,low,end],[b,low,end],[b,high,z],[a,high,z],grey);
    for(const X of [a,b])m.face([X,low-skirt,z],[X,low-skirt,end],[X,low,end],[X,high,z],0x978c80);
    return;
  }
  for(let i=0;i<n;i++){
    const p=z+i*run,q=p+run,h=high+(low-high)*i/n,t=high+(low-high)*(i+1)/n;
    const A=[a,t,p],B=[b,t,p],C=[b,t,q],D=[a,t,q];
    if(rock)m.face(D,C,B,A,i%3?0xc5bfad:0xd2cbbb,ink,tuff);
    else m.face(D,C,B,A,i%3?granite:grey);
    m.face(A,B,up(B,h-t),up(A,h-t),rock?0x726559:0x958977);
    // The nosing covers the step seam and the small footing tolerance.
    const u=[a,h,p+.04],v=[b,h,p+.04];
    m.face(up(u,-.064),up(v,-.064),v,u,0xc1b9ac);
    m.face(u,v,up(B,h-t),up(A,h-t),rock?0xb0a491:granite);
    if(!rock)for(const [u,v] of [[A,D],[B,C]])m.face(up(u,-skirt),up(v,-skirt),v,u,0xa59989);
    m.tread(x,(p+q)/2,w,run,t);
  }
  if(!rock)m.face([a,low-skirt,end],[b,low-skirt,end],[b,low,end],[a,low,end],0x94877c);
  for(const s of both){
    const X=x+s*(w/2+.07);
    m.beam([X,high+.05,z],[X,low+.05,end],.19,rock?0xab9681:grey);
    if(rock){
      const u=[X,high,z],v=[X,low,end],l=[X+s*.67,low-2.45,end],r=[X+s*1.13,high-2.24,z];
      m.face(u,v,l,r,0xa79680,ink,tuff);
      m.face(r,l,up(l,-skirt),up(r,-skirt),0x97856e,ink,tuff);
    }
  }
}

// Asymmetric, swept branches. The same tree can root on a sloping bank
// or inside a rock cap. Distant crowns retain the direction of the wind.
function pine(m,x,z,y,h,rot,rooted=false) {
  m.frame(x,z,rot,()=>{
    const p=(a,b,c=0)=>[h*a,y+h*b,h*c];
    const trunk=[p(0,-.22),p(.025,.28),p(-.078,.55),p(.09,.69),p(.048,.9)];
    if(m.near){
      for(let j=0;j<4;j++)m.beam(trunk[j],trunk[j+1],max(.066,h*(.051-j*.011)),j%2?0x674631:0x55392b);
      if(rooted)m.rect(0,0,max(.38,h*.072),max(.38,h*.072),y+h*.39);
    }else m.beam(p(0,-.2),p(.045,.89),h*.05,0x583c29);
    const clusters=[[.04,.93,0,.242],[-.13,.795,.09,.237],[.242,.745,-.07,.226],
      [-.215,.624,-.14,.217],[.093,.61,.258,.178],[-.024,.812,-.204,.16],[.33,.59,.145,.147]];
    // Pines high on the inaccessible crags need fewer overlapping boughs.
    for(let i=0;i<(m.near?(rooted?clusters.length:5):3);i++){
      const [a,b,c,r]=clusters[i],R=h*r,n=m.near?(rooted?7:5):4;
      const center=p(a,b,c),cap=up(center,R*.39),base=up(center,-R*.33);
      const pts=Array.from({length:n},(_,j)=>{
        const t=2*PI*j/n+i,k=R*(1+.21*sin(3*t-i));
        return [center[0]+k*cos(t),center[1]+.16*k*sin(2*t),center[2]+k*.88*sin(t)];
      });
      if(i&&m.near)m.beam(trunk[i<3||i===5?3:2],center,max(.05,h*.019),0x4d3829,rooted?4:3);
      for(let j=0;j<n;j++){
        const u=pts[j],v=pts[(j+1)%n];
        m.tri(u,v,cap,tint(i%2?0x466143:0x385942,1+.11*cos(1.85*j+i)));
        if(m.near)m.tri(v,u,base,j%3?0x284537:0x304634);
      }
    }
  });
}

// Four pitched planes converge without a degenerate top ring. The hip
// curves are also the endpoints of the ribs and the soffit below each eave.
function lakeRoof(m) {
  const form=[[1,0,.796],[.74,.515,.5],[.43,1.45,.282],[.18,2.34,.085],[0,3.19,0]];
  const y=5.275,n=m.near?10:4;
  for(let face=0;face<4;face++)m.frame(0,0,face*PI/2,()=>{
    const W=face%2?6.36:5.94,D=face%2?5.94:6.36;
    const at=(u,j)=>{
      const [k,rise,lift]=form[j];
      return [u*k*W,y+rise+lift*u**4,k*D];
    };
    for(let i=0;i<n;i++) {
      const a=2*i/n-1,b=2*(i+1)/n-1;
      for(let j=0;j<4;j++){
        if(!m.near&&j===1)continue;
        const p=at(a,j),q=at(b,j),k=!m.near&&!j?2:j+1;
        if(k===4)m.tri(p,q,at(a,k),tile,TEX.tile);
        else m.face(p,q,at(b,k),at(a,k),tile,TEX.tile);
        if(!m.near||i%2===1&&j>=2)continue;
        const hip=i===0,h=hip?.07:.023;
        m.beam(up(p,h),up(at(a,k),h),hip?.182:.06,hip?navy:0x777d7a);
        if(hip)m.beam(up(p,.176),up(at(a,k),.176),.081,0x98968a);
      }
      const p=at(a,0),q=at(b,0),u=up(p,-.21),v=up(q,-.21);
      if(!m.near){m.face(u,v,q,p,navy);continue;}
      const inner=r=>[r[0]*.635,4.59,r[2]*.635];
      const r=inner(u),s=inner(v),l=up(u,-.19),h=up(v,-.19);
      m.face(u,v,q,p,navy);
      m.face(l,h,v,u,0xf8efdc,ink,rafters);
      m.face(r,s,h,l,0xa58960);
      for(let j=0;j<5;j++){
        const f=j/5;
        m.beam(up(mix(r,s,f),-.06),up(mix(l,h,f),.01),.119,j===0?teal:0x354f44);
      }
      if(!i){
        m.disc(p[0],p[2],.145,p[1]-.215,p[1]+.29,navy,7);
        m.disc(p[0],p[2],.094,p[1]+.29,p[1]+.392,0xa59777,6);
      }
    }
  });
  const cap=y+3.19;
  m.ring(0,0,.39,.39,cap-.256,.24,.24,cap+.122,navy,8);
  m.ring(0,0,.216,.216,cap+.106,.098,.098,cap+.473,0x7e8070,8);
  m.disc(0,0,.075,cap+.471,cap+.8,0xae8954,7);
  if(m.near)m.ring(0,0,.168,.168,cap+.44,.17,.17,cap+.593,0xbe9856,8);
}

function lakeHall(m) {
  const W=4.14,D=4.45,base=1.02;
  landing(m,0,0,11.2,11.9,.68,-.12);
  m.box(0,0,9.22,9.84,.68,base,0x6d3e2d,0,1,1,0xa5734f);
  m.tread(0,0,9.22,9.84,base);
  if(m.near){
    // The drip course and timber sill project just beyond the usable floor.
    for(const [x,z,y,c]of [[5.6,5.95,.68,granite],[4.61,4.92,base,0x7f4d2c]])for(const s of both){
      m.box(0,s*(z+.024),2*x+.115,.056,y-.101,y+.018,c);
      m.box(s*(x+.024),0,.056,2*z,y-.101,y+.018,c);
    }
    for(let i=-21;i<=21;i++) {
      const z=i*.219;
      m.face([-4.55,1.035,z],[4.55,1.035,z],[4.55,1.035,z+.191],[-4.55,1.035,z+.191],i%3?0x966445:0x9d6d49);
    }
    for(const x of [-3.88,-1.32,1.32,3.88])m.box(x,0,.103,9.41,1.025,1.051,0x70402a);
  }
  m.box(0,0,8.75,9.29,4.588,4.91,teal);
  m.rect(0,0,8.75,9.29,8.43,4.55);
  if(m.near){
    paving(m,0,0,8.29,8.91,4.555,flower,0xe0d4b9,8,8);
    for(let i=-3;i<=3;i++){
      m.box(i*1.036,0,.135,8.98,4.429,4.566,0x733628);
      m.box(0,i*1.113,8.28,.11,4.461,4.568,teal);
    }
  }
  for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
    const w=j%2?D:W,d=j%2?W:D;
    if(j%2===0){
      steps(m,0,5.95,3.59,4,.51,.68,0);
      steps(m,0,4.92,3.16,2,.48,base,.68);
    }
    m.box(0,d,2*w+.46,.43,3.815,4.109,teal);
    if(m.near){
      m.box(0,d+.325,2*w+.95,.42,4.37,4.598,teal);
      if(j%2===0){
        m.box(0,d+.644,2.23,.138,3.725,4.559,0x935832);
        panel(m,0,d+.737,2.123,3.767,4.513,board);
      }
    }
    for(let i=0;i<3;i++){
      const x=w*(i*2/3-1),length=2*w/3;
      if(m.near){
        panel(m,x+length/2,d+.239,length,3.824,4.096,beam);
        panel(m,x+length/2,d+.556,length,4.38,4.594,beam);
        panel(m,x+length/2,d-.242,length,3.832,4.099,beam);
        m.box(x,d,.583,.604,base,base+.164,granite);
        m.disc(x,d,.284,base+.153,base+.342,0x9c907f,8);
        m.ring(x,d,.214,.214,base+.33,.175,.175,3.93,wood,10,null);
        for(const [a,b,c]of [[3.453,3.6,teal],[3.611,3.722,0xb37337],[3.72,3.857,0x52714d]])
          m.ring(x,d,.194,.194,a,.194,.194,b,c,8,null);
        for(let k=0;k<3;k++){
          const u=x+k*length/3;
          for(let h=0;h<2;h++){
            const v=4.1+.14*h,l=.49+h*.239;
            m.box(u,d+.14+h*.09,.29+.05*h,l+.18,v,v+.144,h?teal:0x964e2d);
            m.box(u,d+.32+h*.162,.55+.22*h,.128,v+.075,v+.176,h?0x95632c:teal);
          }
        }
      } else m.box(x,d,.413,.413,base,3.85,wood);
      m.rect(x,d,.52,.52,3.95);
      if(i!==1||j%2===1){
        m.box(x+length/2,d,length,.143,base+.796,base+.898,wood);
        m.rect(x+length/2,d,length,.2,base+.899);
        if(m.near){
          m.box(x+length/2,d,length,.121,base+.139,base+.242,teal);
          for(let k=1;k<=9;k++){
            const u=x+k*length/10;
            m.box(u,d,.082,.079,base+.215,base+.814,k%5?wood:teal);
            if(k%5===0)m.box(u,d,.193,.147,base+.45,base+.58,0xb18b55);
          }
        }
      }
    }
    if(j%2&&m.near)for(const s of both) {
      const x=s*2.51,z=d-.624;
      m.box(x,z,2.15,.43,base+.366,base+.451,0x845735);
      for(const k of both)m.box(x+k*.84,z,.138,.38,base,base+.366,wood);
      m.rect(x,z,2.15,.43,base+.451);
    }
  });
  lakeRoof(m);
}

export function sijungPavilion(m) {
  landing(m,0,0,18.2,19.4,0,-1.29,0xd0cbbe);
  lakeHall(m);
  // The staircase follows the shoulder down to the existing road. Its
  // four landings avoid grading the whole lakeside into a flat pad.
  landing(m,0,11.2,3.8,3,0,-2.16);
  for(const [z,n,y,t,d] of [[12.7,16,0,-2.88,2.3],[23,18,-2.88,-6.12,2],
    [34,18,-6.12,-9.36,2.6],[45.6,15,-9.36,-12.06,0]]){
    steps(m,0,z,3.8,n,.5,y,t,3);
    const end=z+n*.5;
    if(d)landing(m,0,end+d/2,3.8,d,t,t-3);
    if(m.near)for(const s of both){
      const x=1.92*s,k=round(n/5);
      for(let j=0;j<=k;j++){
        const a=z+j*.5*n/k,b=y+(t-y)*j/k;
        m.box(x,a,.232,.235,b-.21,b+.689,0xa6a290);
        m.box(x,a,.278,.276,b+.672,b+.786,granite);
        m.rect(x,a,.245,.246,b+.77);
      }
      m.beam([x,y+.58,z],[x,t+.58,end],.085,0x77583d);
      for(let j=0;j<k;j++)m.rect(x,z+(j+.5)*(end-z)/k,.13,(end-z)/k,y+.69+(t-y)*(j+.5)/k);
      if(d){
        m.beam([x,t+.58,end],[x,t+.58,end+d],.085,0x77583d);
        m.rect(x,end+d/2,.13,d,t+.69);
      }
    }
  }
  for(const [x,z,h,r] of [[-11.93,-8.4,8.2,1.74],[9.92,8.33,7.7,1.72],
    [-13.68,5.21,5.18,2.9],[8.89,-11.89,6.8,.5],[-6.59,-14.22,5.84,4.28],
    [13.29,1.18,6.23,1.53],[-15.68,-1.29,8.86,3.81]])pine(m,x,z,-.23,h,r,true);
  if(m.near)for(const [x,z,n,dx,dz]of [[-9.14,10.37,6,.86,.076],[4.5,10.4,6,.86,-.034],
    [-10.83,-8.1,12,-.067,1.46],[10.5,-8.54,9,.02,1.86],[-8.73,-11.17,4,1.04,.12],
    [5.19,-11.52,4,1.06,-.128]]){
    for(let i=0;i<n;i++){
      const a=x+dx*i,b=z+dz*i,r=.52+.178*sin(x+5*i),h=.11+.125*cos(i+z);
      const foot=j=>[a+r*cos(j*PI/3),-1.14,b+.89*r*sin(j*PI/3)];
      const cap=j=>[a+.91*r*cos(j*PI/3),h+.096*sin(j*4),b+.68*r*sin(j*PI/3)];
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        m.face(foot(j),foot(k),cap(k),cap(j),i%2?0x908577:0x9e907a,ink,stone);
        m.tri(cap(j),cap(k),[a,h+.058,b],j%2?0xaca393:0x958b78);
      }
      if(i%3!==1){
        thicket(m,[a,h+.025,b],r*.65,x+i*2.47);
        m.rect(a,b,1.36*r,1.16*r,h+r*.8);
      }
    }
  }
}

// The hotel steps towards the beach in three groups. The room elevations
// share bays, but the setbacks and the angle of each wing follow its plan.
const cream=0xf3f1e4,aqua=0xb6d5ce,shadow=0x769894,glass=0x506d72,brass=0xb38b4c;

function wave(m,x,z,w,d,y,r,base,shade=glass) {
  const n=m.near?12:w>12?6:4;
  const p=(i,s,h=0)=>{
    const u=2*i/n-1;
    return [x+u*w*.5,y+h+r*(.5+.5*cos(PI*u)),z+s*d/2];
  };
  for(let i=0;i<n;i++){
    const a=p(i,1),b=p(i+1,1),c=p(i+1,-1),e=p(i,-1);
    m.face(a,b,c,e,0xa6b1ab);
    if(m.near)m.face(up(a,-.28),up(b,-.28),up(c,-.28),up(e,-.28),0x89948b);
    for(const s of both){
      const A=p(i,s),B=p(i+1,s);
      m.face(up(A,-.28),up(B,-.28),B,A,cream);
      const u=[A[0],A[1]-.28,A[2]-s*.53],v=[B[0],B[1]-.28,B[2]-s*.53];
      m.face([u[0],base,u[2]],[v[0],base,v[2]],v,u,shade);
      if(m.near&&i%2===1) {
        const x=u[0],z=u[2]+s*.048;
        m.face([x-.053,base,z],[x+.053,base,z],[x+.053,u[1],z],[x-.053,u[1],z],0xb2c2b7);
      }
    }
  }
  for(const i of [0,n]){
    const a=p(i,1),b=p(i,-1);
    m.face(a,b,up(b,-.28),up(a,-.28),cream);
    const l=[a[0],y-.28,a[2]-.53],q=[b[0],y-.28,b[2]+.53];
    m.face([l[0],base,l[2]],[q[0],base,q[2]],q,l,shade);
  }
}

function rooms(m,x,z,w,d,y,t,j) {
  if(!m.near){
    m.box(x,z,w,d,y,t,0xe1f1ee,TEX.office,3.71,3.65);
    return;
  }
  for(let s=0;s<4;s++)m.frame(x,z,s*PI/2,()=>{
    const W=s%2?d:w,D=s%2?w:d,n=max(1,round(W/3.71)),b=W/n;
    const varied=round(abs(3*x+2*z))+s*7+j*9;
    for(let i=0;i<n;i++){
      const u=(i+.5)*b-W/2,k=(i*7+varied)%11;
      panel(m,u,D/2,b,y,t,windows[k<2?2:k%2]);
      if(j<3&&s%2===0) {
        const a=u-b*.374,c=u+b*.374,z=D/2;
        m.face([a,y+.61,z+.179],[c,y+.61,z+.179],[c,y+.762,z],[a,y+.762,z],cream);
      }
    }
  });
}

function terraces(m,x,z,angle,width,depth,left,right,base=0) {
  m.frame(x,z,angle*DEG,()=>{
    let a=-width*.5,b=width*.5;
    for(let i=0;i<left.length;i++){
      a+=left[i];b-=right[i];
      const u=(a+b)/2,w=b-a,y=base+3.65*i,t=y+3.65;
      rooms(m,u,0,w,depth,i?y-.042:-.4,t-.174,i);
      m.box(u,0,w+1.38,depth+1.34,t-.18,t+.076,cream,0,1,1,0xb2c1b9);
      if(m.near){
        for(const s of both){
          m.box(u,s*(depth/2+.47),w+1.22,.115,t+.07,t+.31,cream);
          m.box(u+s*(w/2+.49),0,.11,depth+.88,t+.07,t+.31,cream);
        }
        for(const side of both){
          const setback=(side<0?left:right)[i+1]||0;
          if(!setback)continue;
          const X=side<0?a-.44:b+.44;
          for(const sign of both){
            const p=sign*depth*.5;
            m.box(X-side*setback/2,p,setback,.088,t+.25,t+.87,0x93b4ad);
            m.box(X-side*setback/2,p,setback+.13,.129,t+.87,t+.966,cream);
          }
          for(let k=0;k<=4;k++){
            const z=(k-2)*depth/4;
            m.face([X,t+.25,z-.061],[X,t+.25,z+.061],[X,t+.945,z+.061],[X,t+.945,z-.061],cream);
          }
          m.box(X,0,.15,depth+.14,t+.867,t+.97,cream);
          m.box(X,0,.074,depth,t+.49,t+.56,0x728d8b);
        }
      }
    }
    m.box(0,0,width+.065,depth+.07,-1.15,.415,0xbcb8ab);
    m.rect(0,0,width,depth,base+3.65*left.length);
  });
}

// Each stair tower terminates in a smaller curved cap above the flanking
// roof. Ceramic ribs separate vertical panes of blue-grey glass.
function lift(m,x,z,w,d,h,lit=true) {
  m.box(x,z,w,d,-.71,h,aqua);
  m.rect(x,z,w,d,h);
  for(const s of both)m.frame(x,z,s===1?0:PI,()=>{
    const e=d/2;
    m.box(0,e+.072,w*.74,.146,.15,h-.18,0x779a9d);
    if(!m.near)return;
    for(const j of both)m.box(j*w*.41,e+.113,.247,.253,.25,h,cream);
    for(let j=0;j<6;j++){
      const y=1.13+j*3.65;
      if(lit&&y<h-3.62){
        m.box(0,e+.162,w*.43,.14,y-.083,y+1.907,cream);
        m.box(0,e+.257,w*.391,.058,y,y+1.774,glass);
        m.box(0,e+.311,.085,.065,y,y+1.774,aqua);
      }
      m.face([-w*.349,y+2.36,e+.242],[w*.349,y+2.36,e+.242],
        [w*.349,y+2.464,e+.242],[-w*.349,y+2.464,e+.242],0xadc8c0);
    }
    for(const j of both)m.box(j*w*.268,e+.182,.082,.134,.29,h-.18,0xabc4be);
  });
  wave(m,x,z,w+1.63,d+1.85,h+.13,.58,h-.316,0x9ab4b0);
}

function arcade(m,x,z,w,d,height,windowsOn=true) {
  m.box(x,z,w,d,-.97,height,aqua);
  m.rect(x,z,w,d,height);
  m.box(x,z,w+1.48,d+1.35,height-.28,height+.149,cream,0,1,1,0xb8c4bc);
  if(!m.near)return;
  m.box(x,z,w+.176,d+.152,-.47,.742,grey,TEX.stone,1.3,.4);
  for(const s of both){
    m.box(x,z+s*(d/2+.105),w+.44,.22,height-.752,height-.564,0x89adab);
    m.box(x+s*(w/2+.103),z,.222,d+.13,height-.752,height-.564,0x89adab);
  }
  if(windowsOn)for(let k=0;k<4;k++)m.frame(x,z,k*PI/2,()=>{
    const u=k%2?d:w,v=k%2?w:d;
    const n=max(1,round(u/6.4)),b=u/n;
    for(let i=0;i<n;i++){
      const j=(i+.5)*b-u/2;
      panel(m,j,v/2+.05,b-.26,1.09,min(4.28,height-1.12),doors,0xd9e2dd);
      m.box(j-b*.5,v/2+.106,.251,.231,.736,height-.79,cream);
    }
    m.box(0,v/2+.162,u,.323,.84,1.07,cream);
    m.box(0,v/2+.193,u,.36,height-1.08,height-.836,cream);
  });
}

function vestibule(m) {
  // Work in a frame facing the approach, opposite the three sea elevations.
  m.frame(-5,-41.46,PI,()=>{
    landing(m,0,3.52,25.6,7.05,.68,-.58);
    steps(m,0,7.045,11.29,4,.67,.68,0);
    m.box(0,3.87,21.96,8.08,5.465,6.977,0xb6b4ac,0,1,1,0xd8d6c9);
    m.rect(0,3.87,21.96,8.08,6.977,5.465);
    for(const s of both)for(const x of [6.52,8.87]){
      m.disc(x*s,5.62,.341,.68,5.57,cream,m.near?10:5);
      m.rect(x*s,5.62,.702,.701,5.62);
      if(!m.near)continue;
      m.disc(x*s,5.62,.424,.688,.98,grey,9);
      m.disc(x*s,5.62,.407,5.27,5.45,0xa99d82,9);
    }
    if(!m.near)return;
    // Small height increments approximate the smooth surface for foot contact.
    const start=7.045,len=9.52,x=-10.76,w=2.81;
    for(let j=0;j<24;j++)m.tread(x,start+(j+.5)*len/24,w,len/24,.68*(23.5-j)/24);
    for(const a of [x-w/2,x+w/2]){
      m.face([a,-.41,start],[a,-.41,start+len],[a,0,start+len],[a,.68,start],grey);
      m.beam([a,.71,start],[a,.037,start+len],.132,granite);
    }
    m.face([x-w/2,0,start+len],[x+w/2,0,start+len],[x+w/2,.68,start],[x-w/2,.68,start],0xaca091);
    m.face([x-w/2,-.4,start+len],[x+w/2,-.4,start+len],[x+w/2,0,start+len],[x-w/2,0,start+len],grey);
    for(const s of both){
      const a=5.95*s;
      panel(m,a,.064,5.25,.711,4.33,doors);
      m.box(s*4.24,.18,.26,.362,.683,4.37,cream);
      m.box(s*8.68,.18,.253,.36,.683,4.37,cream);
      m.box(s*6.13,.249,5.04,.54,4.31,4.65,0xc5bdab);
      m.box(s*8.51,7.913,4.91,.174,5.57,6.87,0xd0cec4);
    }
    // Central glazed revolving-door enclosure within the recess.
    m.ring(0,0,2.677,1.625,.686,2.677,1.625,4.39,0x394850,18);
    for(let j=0;j<=8;j++){
      const a=PI*j/8;
      m.box(2.663*cos(a),1.61*sin(a),.112,.127,.683,4.523,brass);
    }
    m.ring(0,0,2.81,1.81,4.22,2.81,1.81,4.62,0xaca89d,18);
    m.rect(0,.75,5.26,1.52,4.622);
    for(let i=-9;i<=9;i++)m.box(i*1.14,7.976,.046,.08,5.58,6.951,0x898d86);
    m.box(0,7.931,22.08,.305,6.962,7.11,cream);
    m.box(0,7.915,21.93,.275,5.421,5.56,0x8d887e);
    panel(m,0,8.059,5.93,5.578,6.925,sign);
    for(let i=-4;i<=4;i++)for(const z of [2.13,5.95]){
      const u=i*2.17;
      m.face([u-.117,5.417,z-.117],[u+.117,5.417,z-.117],
        [u+.117,5.417,z+.117],[u-.117,5.417,z+.117],0xffefcc);
    }
    for(const s of both){
      const X=7.35*s;
      m.box(X,7.035,3.07,.256,.678,.807,granite);
      m.box(X,6.78,2.55,.482,.804,1.024,0x968a78);
    }
  });
}

function lobby(m) {
  arcade(m,-5,-30.18,25.81,22.56,9.93,false);
  arcade(m,-23.94,-36.71,12.08,17.86,9.94,false);
  arcade(m,13.83,-36.72,11.89,17.88,9.97,false);
  arcade(m,-23.99,-23.32,12.15,9.24,9.11,false);
  arcade(m,13.91,-23.54,12.06,9.09,9.14,false);
  arcade(m,-31.85,-36.24,3.98,10.43,8.9,false);
  arcade(m,-36.87,-11.74,10.33,38.21,10.79);
  arcade(m,21.31,-24.01,3.35,10.14,9.05,false);
  m.box(-4.96,-44.41,49.71,3.98,8.84,10.17,aqua);
  m.box(-4.93,-44.4,50.98,4.91,9.93,10.36,cream);
  m.rect(-4.96,-44.41,49.71,3.98,10.17,8.84);
  wave(m,-5,-36.47,23.48,19.24,10.87,1.26,10.01,0x86abae);
  if(m.near){
    for(const X of [-23.94,13.83]){
      const z=X<0?-45.681:-45.701;
      for(let j=0;j<13;j++)m.box(X+(j-6)*.878,z,.052,.1,.81,9.21,0xa1c5c0);
      for(let j=1;j<11;j++)m.box(X,z,11.86,.133,.815+j*.793,.859+j*.793,0x9ebbb8);
      for(let j=0;j<3;j++){
        const y=2.27+j*2.764;
        m.box(X,z,11.96,.293,y,y+.48,0xd9d6be);
        m.box(X,z-.059,12.01,.223,y+.47,y+.588,cream);
      }
    }
  }
  vestibule(m);
}

function seawardHall(m) {
  arcade(m,-3.5,27.35,39.73,19.33,8.56);
  arcade(m,-3.55,38.52,32.23,6.29,8.61);
  arcade(m,-3.69,42.88,24.54,5.39,8.73);
  m.box(-3.52,32.91,41.24,10.38,8.55,9.14,cream,0,1,1,0xbdcac2);
  wave(m,-3.53,31.65,25.56,22.46,9.78,1.36,9.03,0x6c969f);
  if(m.near){
    for(const s of both){
      for(const x of [4.49,9.45]){
        m.box(-3.68+s*x,45.94,.446,.529,.84,8.67,cream);
        m.rect(-3.68+s*x,45.94,.446,.529,8.67);
      }
    }
    m.box(-3.68,45.77,23.39,.49,5.29,7.18,0x5e7b84);
    for(let j=-6;j<=6;j++)m.box(-3.68+1.787*j,46.045,.116,.117,5.27,7.27,cream);
    m.box(-3.68,45.82,24.32,.612,7.21,7.488,cream);
  }
}

// A loose windbreak leaves both mapped paths to the sand open.
function shorePine(m,x,z,r,h,i) {
  const root=[x,-.74,z],fork=[x-r*.11,h*.46,z+r*.11],tip=[x+r*.39,h*.891,z];
  m.beam(root,fork,.234,0x74533f);
  m.beam(fork,tip,.178,0x654332);
  m.rect(x,z,.378,.386,h*.52);
  for(let k=0;k<5;k++){
    const a=k*1.62+i,u=k?x+r*.613*cos(a):x+r*.39,v=k?z+r*.59*sin(a):z;
    const y=k?h*(.595+.17*sin(a*2)):h*.947,b=r*(.61+.09*cos(a));
    m.beam(fork,[u,y,v],.091,0x624737);
    const rim=j=>{
      const t=a+j*PI/3,r=b*(1+.084*cos(t*4));
      return [u+r*cos(t),y+b*.17*cos(t*3),v+.93*r*sin(t)];
    };
    for(let j=0;j<6;j++){
      const l=rim(j),p=rim(j+1);
      m.tri(l,p,[u,y-b*.62,v],0x37553f);
      m.tri(p,l,[u+.16*b,y+b*.62,v],tint(k%2?0x5c713f:0x46633c,1+.172*cos(j)));
    }
  }
}

export function majonHotel(m) {
  // Centre, left-hand stepped slab and the two radiating arms of the east wing.
  terraces(m,-1.31,-.34,0,60.95,36.99,[0,0,2.63,3.86,5.34,3.42],[0,0,3.42,4.22,5.05,4.18],.84);
  terraces(m,-89.35,28.41,.33,59.32,15.61,[0,0,6.95,8.67,8.89,8.64],[0,0,0,0,0,0]);
  terraces(m,66.48,20.02,-29.4,27.19,19.11,[0,0,3.84,5.46,6.03,5.28],[0,0,0,0,0,0]);
  terraces(m,97.73,23.81,30.98,38.92,19.4,[0,0,0,0,0,0],[0,0,6.26,6.32,6.48,7.94]);
  for(const [x,z,w,d]of [[-77.48,28.41,24.34,16.21],[80.1,16.3,24.88,20.7]]){
    wave(m,x,z,w,d,22.51,1.61,21.9,0x73959c);
  }
  wave(m,-2.08,-.42,28.32,38.7,23.27,2.014,22.74,0x73959c);
  lift(m,-3.71,-4.58,6.368,48.41,25.2,false);
  lift(m,-62.305,29.91,5.621,22.56,24.41);
  lift(m,76.27,16.36,8.14,23.12,24.04);
  if(m.near){
    m.disc(-3.71,-.29,.081,25.216,26.64,0xa3997d,7);
    for(const s of both){
      const z=-4.58+s*24.472;
      m.beam([-3.71,21.79,z],[-3.71,22.93,z],.148,brass,6);
      for(let i=0;i<12;i++){
        const p=j=>[-3.71+.584*cos(j*PI/6),22.22+.566*sin(j*PI/6),z];
        m.beam(p(i),p(i+1),.093,brass);
      }
    }
  }
  arcade(m,-44.21,21.1,26.57,6.11,6.67);
  arcade(m,40.037,22.04,21.03,7.943,6.71);
  arcade(m,-57.69,26.18,3.19,15.31,7.21,false);
  lobby(m);
  seawardHall(m);
  if(!m.near)return;
  landing(m,-5.02,-60.19,58.2,23.34,0,-.617,0xd4ccc0);
  for(const x of [-24.79,14.82])for(const offset of [-1,1]){
    const u=x+offset*2.98;
    m.box(u,-60.13,.094,23.22,.003,.028,grey);
  }
  const rows=[[-101,66],[-93,63],[-90,60],[-83,69],[-69,57],[-63,61],[-58,68],[-51,65],
    [-39,58],[-34,59],[-26,64],[-17,57],[11,66],[25,59],[32,67],[39,63],[42,60],[49,59],
    [61,66],[68,57],[86,69],[94,61],[99,64]];
  rows.forEach(([x,z],i)=>shorePine(m,x,z,2.82+.83*sin(i*1.43),6.23+1.98*cos(i*2.72),i));
}

// Clumps of conifers on the ledges, seen from the opposite ridge.
function thicket(m,[x,y,z],size,phase) {
  for(let i=0;i<3;i++){
    const a=i*2.28+phase,r=size*(.6+.133*cos(phase*3+i));
    const u=x+r*.66*cos(a),v=z+r*.71*sin(a),top=[u+.18*r,y+r*(1.55+.52*sin(i+phase)),v];
    const foot=[u,y-1.19*r,v];
    const edge=j=>[u+r*cos(a+j*PI*.4),y+.33*r*cos(2*j+a),v+r*sin(a+j*PI*.4)];
    for(let j=0;j<5;j++){
      const a=edge(j),b=edge((j+1)%5);
      m.tri(a,b,top,tint(i?0x536640:0x39583a,1+.2*sin(j+phase)));
      m.tri(b,a,foot,0x2e4231);
    }
  }
}

// Rhyolitic cliffs. A broad, grey foot gives way to rusty vertical
// joints, a lighter weathered shoulder and an irregular broken cap.
function crag(m,x,z,w,d,foot,top,phase,tree=0) {
  const H=top-foot,n=m.near?9:6;
  const skew=.35*sin(phase*2.7),rake=.31*cos(phase*1.26);
  const cap=.31+.18*cos(phase*3.8),breakAt=.58+.106*sin(phase*2.31);
  const slices=m.near?[[0,1.26],[.34,1.07],[breakAt,1.023],[breakAt+.04,.924],
    [.793+.047*sin(phase),.56+cap*.72],[.951+.018*cos(phase),cap]]:
    [[0,1.27],[.761,.722+cap*.54],[.953,cap]];
  const limb=(i,t,r)=>{
    const a=i*2*PI/n+phase,s=sin(3*a+phase*1.27);
    const f=r*(1+.217*s+.14*cos(5*a+4.7*t)+.067*cos(9*a));
    const noise=.075*cos(2*a+t+.6*phase)+.036*s;
    return [x+w*(t*skew+f*cos(a)),foot+H*(t+noise*min(1,(1.016-t)*5)),z+d*(t*rake+f*sin(a))];
  };
  const tip=[x+skew*w,top,z+rake*d],core=[];
  const shade=[0x78776c,0xb5a695,0x8b8074,0xe1d2bc,0xe9dfc7];
  for(let i=0;i<n;i++){
    const col=.93+.099*cos(i*4+phase),p=limb(i,.51,1.06);
    core.push([p[0],p[2]]);
    for(let j=1;j<slices.length;j++){
      const a=limb(i,...slices[j-1]),b=limb(i+1,...slices[j-1]),c=limb(i+1,...slices[j]),q=limb(i,...slices[j]);
      if(!m.near)m.face(a,b,c,q,tint(j===1?0x977c69:0xc7ac92,col));
      else {
        const uv=(i+j)%2?tuff:[tuff[1],tuff[0],tuff[3],tuff[2]];
        const k=tint(shade[j-1],col);
        m.tri(a,b,q,k,ink,[uv[0],uv[1],uv[3]]);
        m.tri(b,c,q,tint(k,1+.106*sin(3.11*j+i)),ink,uv.slice(1));
        if(i%3===1&&j===4&&w>6){
          const u=mix(a,b,.092),v=mix(q,c,.117);
          const out=p=>[p[0]+.026*w*cos(phase+2*PI*i/n),p[1],p[2]+.022*d*sin(phase+2*PI*i/n)];
          m.tri(out(a),out(u),out(mix(q,v,.65)),0x66594b);
        }
      }
    }
    const a=limb(i,...slices.at(-1)),b=limb(i+1,...slices.at(-1));
    m.tri(a,b,tip,tint(tree&&i%3?0x878566:0xbba592,col));
  }
  m.block(core,top);
  if(tree>0&&m.near) {
    const perch=limb(2,...slices.at(-1));
    pine(m,perch[0],perch[2],perch[1]-.37,tree,phase*.72);
  }
  if(m.near&&w>5.5) {
    const extent=min(w,d);
    for(let j=0;j<3;j++){
      const span=j===0?4:j===1?2:1,where=limb((2*j+1)%n,...slices[span]);
      thicket(m,where,extent*(span===1?.643:span===2?.45:.23),phase+j);
    }
  }
}

// Stratification and profiles use photographs of Inner Chilbo. Each
// group sits on a DEM spur, separate from the two mapped lookouts.
function pinnacles(m) {
  const groups=[
    [46,-80,-54,[
      [-24,4,10,13,-16,0],[-13,0,13,14,-5,5.9],[-6,9,7,8,-14,0],
      [4,3,14,17,10.4,6.73],[10,11,7,9,4.55,0],[17,1,8,10,-1.78,4.66],
      [15,-13,11,10,5.65,0],[30,-8,9,9,-11,5.22],[4,26,8,13,-19.5,0]
    ]],
    [96,-47,-76,[
      [-18,9,12,13,-12.6,4.3],[-11,-4,16,14,-6.18,0],[4,0,15,12,-2.22,6.18],
      [1,-9,11,14,3.83,0],[12,-8,9,11,-5.14,5.38],[16,2,9,11,-15.1,0],
      [21,15,8,8,-24.19,6.26],[10,20,10,9,-25.62,0]
    ]],
    [145,-100,-94,[
      [-30,-9,16,18,-13.17,5.67],[-10,11,15,19,-2.87,0],[-3,3,14,14,6.38,5.02],
      [4,-6,15,15,15.1,5.09],[13,3,15,18,.64,0],[21,17,12,14,-11.29,0],
      [13,26,11,11,-18.51,5.31]
    ]],
    [119,12,-80,[
      [-30,-5,13,11,-21.3,5.65],[-16,-12,9,12,-28.62,0],[-7,2,15,11,-13.3,4.86],
      [11,2,11,10,-15.29,0],[6,11,13,13,-20.32,5.02],[18,14,8,10,-31.17,0]
    ]],
    [52,-158,-71,[
      [-27,1,18,16,-8.79,0],[-9,6,18,17,1.3,6.08],[10,-4,17,19,11.36,5.14],
      [34,4,21,13,4.93,4.82],[50,-7,12,13,-7.12,0]
    ]]
  ];
  for(const [x,z,y,cluster]of groups)for(const [i,[a,b,w,d,t,h]]of cluster.entries()){
    if(!m.near&&t<-18&&!h)continue;
    crag(m,x+a,z+b,w,d,y,t,i*1.24+x*.061,h);
  }
}

// Gently broken edges outside the level, traversable part of each ledge.
function shelf(m,x,z,w,d,y,bottom,k) {
  m.tread(x,z,w,d,y);
  if(!m.near)return m.box(x,z,w,d,bottom,y,0xa6846b,0,1,1,0xc4ab92);
  const uv=k===2?[tuff[1],tuff[2],tuff[3],tuff[0]]:tuff;
  const nx=max(3,round(w*1.44)),nz=max(2,round(d*1.52));
  const point=(i,j)=>{
    const a=i/nx,b=j/nz,du=sin(a*PI)*.182*cos(2*i+5*j),dv=sin(b*PI)*.21*sin(i+2*j);
    return [x+w*(a-.5)+du,y+.041*sin(a*PI)*sin(b*PI)*cos(i*1.935+j),z+d*(b-.5)+dv];
  };
  const at=(i,j)=>mix(mix(uv[3],uv[2],i/nx),mix(uv[0],uv[1],i/nx),j/nz);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const c=tint(0xd1c8b9,.985+.036*sin(i*2.35+j*1.73));
    m.face(point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j),c,ink,
      [at(i,j+1),at(i+1,j+1),at(i+1,j),at(i,j)]);
  }
  for(let j=0;j<4;j++)m.frame(x,z,j*PI/2,()=>{
    const a=(j%2?d:w)/2,b=(j%2?w:d)/2,N=round(a*1.21)+2;
    const p=(i,h,offset,roughness)=>{
      const u=2*i/N-1,e=sin(i*2.4+j+k);
      const broken=k===2&&j%2===0;
      const r=offset+roughness*(1-abs(u))*(.6+.43*e)*(broken?2.1:1);
      return [u*(a+offset),h+(broken?.52:.27)*roughness*e*(1-abs(u)),b+r];
    };
    for(let i=0;i<N;i++) {
      const u=p(i,y,0,0),v=p(i+1,y,0,0),q=p(i,y-.33,.24,.64),r=p(i+1,y-.33,.24,.64);
      const a=p(i,y-1.65,.61,1.21),b=p(i+1,y-1.65,.61,1.21);
      const c=p(i,bottom,.74,2.14),e=p(i+1,bottom,.74,2.14);
      m.face(u,v,r,q,0xd7c7b1,ink,tuff);
      m.face(q,r,b,a,0xae9688,ink,tuff);
      m.face(a,b,e,c,i%3?0x968777:0xb6a185,ink,tuff);
    }
  });
}

function rails(m,line) {
  const blue=0x3283a3;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz);
    m.frame((a[0]+b[0])*.5,(a[2]+b[2])*.5,Math.atan2(dz,dx),()=>{
      const k=max(1,round(abs(b[1]-a[1])/.36));
      for(let j=0;j<k;j++){
        const f=(j+.5)/k;
        m.rect((f-.5)*l,0,l/k,.141,a[1]+f*(b[1]-a[1])+1.048);
      }
    });
    if(!m.near)continue;
    m.beam(up(a,1.048),up(b,1.048),.082,blue,6);
    m.beam(up(a,.471),up(b,.471),.054,0x357998);
    const n=max(1,round(l/1.79));
    for(let j=0;j<n+(i===line.length-1?1:0);j++){
      const p=mix(a,b,j/n),[x,y,z]=p;
      m.beam(up(p,-.163),up(p,1.076),.076,blue,5);
      m.box(x,z,.169,.173,y-.144,y+.083,0x747469);
    }
  }
}

export function chilboLookout(m) {
  pinnacles(m);
  // The first mapped position lies on the broad shoulder. The second
  // falls on the short rock projection reached by eleven stone treads.
  shelf(m,.72,2.99,13.56,12.62,0,-15,0);
  shelf(m,8.79,5.3,2.58,4.24,0,-14,1);
  shelf(m,19.17,5.3,8.06,4.19,1.98,-33,2);
  m.frame(15.14,5.3,PI/2,()=>steps(m,0,0,3.54,11,.46,1.98,0,21,true));
  rails(m,[[-5.77,0,1],[-5.77,0,-3.07],[7.24,0,-3.07],[7.24,0,3.491],
    [10.08,0,3.491],[15.14,1.98,3.491],[22.96,1.98,3.491],
    [22.96,1.98,7.11],[15.14,1.98,7.11],[10.08,0,7.11],[7.24,0,7.11],[7.24,0,8.98],[3.21,0,8.98]]);
  for(const [i,[x,z,w,d,h,t,tree]]of [
    [5.51,-5.28,4.13,3.29,-23,-.71,0],[9.23,-1.22,3.36,3.21,-22,-.94,0],
    [12.27,1.54,3.11,2.86,-20,-1.39,0],[15.16,-.22,4.13,3.49,-29,-3.09,0],
    [16.94,9.04,2.54,2.31,-23,1.37,0],[20.27,9.65,2.84,2.43,-27,1.12,0],
    [17.77,1.25,2.89,2.81,-29,.91,0],[22.79,1.9,2.45,2.39,-29,.07,0],
    [16.26,9.31,3.83,3.22,-24,-.77,0],[21.6,7.62,2.78,3.61,-28,-2.49,0],
    [23.09,3.72,3.88,3.21,-32,-2.37,0],[24.87,.46,3.69,3.77,-36,-5.87,0],
    [10.64,8.831,2.07,1.49,-17,-.31,0],[28.92,-5.74,4.45,4.06,-38,-7.67,4.34],
    [38.24,-21.42,6.62,6.11,-42,-11.62,5.81],[30.51,15.6,6.13,4.74,-34,-8.3,6.04],
    [9.87,-22.92,9.05,8.94,-43,-9.75,7.15],[-7.72,-11.73,5.62,6.25,-29,-3.96,5.48]
  ].entries())if(m.near||i%2===0)crag(m,x,z,w,d,h,t,i*1.87,tree);
  if(!m.near)return;
  for(const [x,z,h,r]of [[-9.31,-3.17,6.49,2.32],[-7.64,1.99,4.9,2.04],
    [4.87,11.89,5.43,.48],[-5.1,11.22,7.14,4.16],[-12.27,9.36,7.62,1.22]])
    pine(m,x,z,-.36,h,r,true);
}
