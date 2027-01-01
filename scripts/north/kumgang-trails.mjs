// Granite trails of Outer and Inner Kumgang. The documented dimensions of
// the relief and stupa, mapped paths and broad valley profiles guide the
// models. Joints, folds, vegetation and local changes of grade are inferred.
import { TEX, PI, TAU, DEG, cos, sin, abs, min, max, round, mix, tint } from './model-kit.mjs';

const pair=[-1,1],up=(p,h)=>[p[0],p[1]+h,p[2]];
const dark=0x736f65, rock=0xafa596;
const steel=0x667e8a, oak=0x624735, iron=0x444944;
const jitter=n=>sin(41.38*n+9.72*cos(17.39*n+.227));
const range=n=>Array.from({length:n},(_,i)=>i);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(x,y,w,h){
  return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
}
const smooth=patch(6,193,69,57),strata=patch(158,157,92,92),ripple=patch(6,157,142,28);
function fracture(seed,tall){
  const x=8+17*(1+jitter(seed)),y=9+14*(1+jitter(seed+1)),w=114-x,h=148-y;
  return patch(tall?x:149-w,y,w,h);
}

// A cross-section is [elevation, offset E, offset S, radii E/S] in local
// metres. Joint lines run from one lift to the next, with intermittent
// inward splits and separate high points along the cap.
function crag(m,x,z,levels,c=rock,key=0,block=-1,spokes=12) {
  const tall=levels.length>3;
  const n=m.near?spokes:max(5,round(spokes*.51)),jag=tall?.109:.138;
  const rings=levels.map(([h,u,v,w,d],k)=>range(n).map(i=>{
    const t=TAU*i/n,a=t+key*.438+.038*jitter(key+41*i+5*k);
    const nick=m.near&&tall&&i%4===1?.227:0;
    const r=1+jag*jitter(6*i+key)-nick+.052*jitter(key+16*i+8*k);
    const gap=min(k?h-levels[k-1][0]:d,k+1<levels.length?levels[k+1][0]-h:w);
    return [x+u+w*r*cos(a),h+min(.26*gap,.25*(w+d))*jitter(9*i+key+3*k),z+v+d*r*sin(a)];
  }));
  if(m.near&&block>=0){
    const [h,u,v,w,d]=levels[block];
    // The collision hull stays convex even when the granite has deep splits.
    m.block(range(10).map(i=>[x+u+.96*w*cos(i*TAU/10),z+v+.96*d*sin(i*TAU/10)]),levels.at(-1)[0]);
  }
  let s=rings[0];
  for(let k=1;k<rings.length;k++){
    if(!m.near&&k>1&&k<rings.length-2&&k%2===0)continue;
    const r=rings[k];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const shade=.96+.094*jitter(4*i+key)+.052*jitter(i+k+key);
      const color=tint(c,shade*(k===1&&tall?.886:1)*(m.near&&tall&&i%4===1?.695:1));
      const tex=tall?fracture(i+7*k+key,i%2===0):smooth;
      m.face(s[j],s[i],r[i],r[j],color,TEX.arch,tex);
      if(m.near&&tall&&n>12&&k>1&&levels[k][3]>1.8&&jitter(key+i+k)>.04){
        // Thin, broken overhangs where a frost crack crosses a joint.
        const [,u,v]=levels[k];
        const lip=(q,f)=>[x+u+(r[q][0]-x-u)*f,r[q][1],z+v+(r[q][2]-z-v)*f];
        const a=lip(i,1.044),b=lip(j,1.021);
        m.face(b,a,r[i],r[j],tint(color,1.195),TEX.arch,smooth);
        m.face(up(b,-.104),up(a,-.17),a,b,tint(color,.512));
      }
      if(m.near&&n>12&&k>1&&levels[k][0]-levels[k-1][0]>3.16&&jitter(key+i+12*k)>.174){
        // Thin clefts follow the exposed triangular facets of the outcrop.
        const a=s[i],b=s[j],d=r[j];
        const e=[(a[0]+b[0])*.5-x,(a[2]+b[2])*.5-z],length=Math.hypot(...e);
        if(length<1.25)continue;
        const point=(u,v,h)=>{
          const p=mix(mix(b,a,u/(1-v)),d,v);
          return [p[0]+e[0]*h/length,p[1],p[2]+e[1]*h/length];
        };
        const stroke=[[.422,.073],[.284,.328],[.317,.438],[.196,.598],[.13,.815]];
        for(let q=1;q<stroke.length;q++){
          const [u,v]=stroke[q-1],[w,t]=stroke[q];
          m.face(point(u,v,.062),point(u+.033,v,.041),point(w+.033,t,.041),
            point(w,t,.062),tint(color,q===1?.772:.621));
        }
      }
    }
    s=r;
  }
  const r=rings.at(-1),[h,u,v,w,d]=levels.at(-1);
  for(let i=0;i<n;i++){
    m.tri([x+u,h+min(w,d)*.245,z+v],r[(i+1)%n],r[i],tint(c,1.028+.08*jitter(i+key)),TEX.arch,smooth);
  }
}

function boulder(m,x,z,y,w,d,h,c=rock,solid=true) {
  const k=x*.628+z*.362+y*.71;
  crag(m,x,z,[[y-max(1.54,h*.92),0,0,w*.92,d*.91],[y+.14*h,0,0,w,d],
    [y+.91*h,w*.26*jitter(k),d*.27*jitter(k+1),w*.586,d*.565]],c,k,solid&&h>.39?1:-1,m.near?(w<1.13?6:7):5);
}

// Wind-scoured crowns with low, overlapping shelves of needles or leaves.
function foliage(m,x,z,y,w,d,h,c,k,small=false) {
  const detailed=m.near&&!small;
  const n=detailed?6:5,cap=[x+w*.125,y+h,z-d*.13],base=[x,y-h*.684,z];
  const p=range(n).map(i=>{
    const r=1+.226*jitter(k+2*i),t=i*TAU/n+k;
    return [x+w*cos(t)*r,y+h*.226*jitter(k+i),z+d*sin(t)*r];
  });
  const rim=detailed?p.map(([u,,v],i)=>{
    const r=.63+.126*jitter(i+k+1);
    return [x+(u-x)*r,y+h*(.621+.211*jitter(k-i)),z+(v-z)*r];
  }):null;
  for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n];
    if(rim){
      const u=rim[i],v=rim[(i+1)%n];
      m.face(b,a,u,v,tint(c,.967+.144*jitter(k+i)),TEX.arch,smooth);
      m.tri(v,u,cap,tint(c,1.113+.153*jitter(i-k)),TEX.arch,smooth);
    }else m.tri(b,a,cap,tint(c,1+.135*jitter(k+i)));
    m.tri(a,b,base,tint(c,.702+.09*jitter(k+i+2)));
  }
}
const fir=[0x3f6343,0x345642,0x48724b,0x536e43];
const leaf=[0x729443,0x869e49,0x658042,0x627d3a,0x90a24e];
const autumn=[0xb04025,0xe65c26,0xbe451e,0xd58e26,0x933724,0xb88c35,0xd83d22];
function tree(m,x,z,y,h,i,palette=fir,lean=0,cliff=false){
  const k=2.849*i+z*.361,needle=palette===fir;
  const color=palette[Math.abs(round(i+3*x+5*z))%palette.length];
  const origin=[x,y-(cliff?1.23:6.56),z],b=[x+.43*lean,y+h*.351,z+.064*h*jitter(k)];
  const crown=[x+lean,y+h*.88,z-.049*h*jitter(k+2)];
  const w=max(.104,h*(needle?.039:.034));
  const knee=[x+.199*lean,y+.138*h,z+.027*h*jitter(k+2)];
  if(!m.near){
    // Both distant crowns grow on one continuous trunk. Keep the lower
    // skirt and upper tuft overlapping even on the steepest cliff pines.
    m.beam(origin,crown,w,oak);
    for(let j=0;j<2;j++){
      const mid=y+h*((needle?.412:.49)+j*.278);
      const [u,,v]=mix(origin,crown,(mid-origin[1])/(crown[1]-origin[1]));
      const d=h*(needle?.315-.119*j:.29-.048*j);
      foliage(m,u,v,mid,d,d*.89,h*(j?.326:.281),tint(color,.862+.19*j),k+j);
    }
    return;
  }
  if(cliff)m.beam(origin,b,w,oak);
  else{
    m.beam(origin,knee,w,oak,5);
    m.beam(up(knee,-.036),b,w*.89,0x5a3b29,5);
  }
  m.beam(b,crown,.715*w,0x533a2e);
  if(!cliff&&h>3)m.rect(x,z,w,w,y+.44*h);
  const n=5;
  for(let j=0;j<n;j++){
    const t=j/(n-1),a=2.41*j+k,p=mix(b,crown,t);
    const r=h*(.156*(1.09-.63*t))*(needle?1:1.15);
    const x=p[0]+r*cos(a),z=p[2]+r*sin(a);
    const y=p[1]+h*(.087+.044*jitter(j+k));
    m.beam(p,[x,y,z],w*(.44-.18*t),oak,3);
    const d=h*(needle?.227-.081*t:.192);
    const top=tint(color,.816+.247*t+.143*jitter(i+7*j));
    foliage(m,x,z,y,d,d*.86,h*(needle?.103:.18),top,k+j,j===0&&!cliff);
    if(j%2===1){
      const d2=d*.62;
      foliage(m,x+d*.65*cos(a),z+d*.61*sin(a),y-.027*h,d2,d2,.544*d2,tint(top,1.093),k-j,true);
    }
  }
}
function scrub(m,x,z,y,w,i,p=leaf) {
  const c=p[i%p.length];
  foliage(m,x,z,y+w*.398,w,w*.91,.746*w,c,i);
  if(!m.near)return;
  for(const s of pair)foliage(m,x+.67*s*w,z+.29*w*jitter(i+s),y+.33*w,w*.66,w*.68,w*.57,tint(c,1+.16*s),2+i+s,true);
}


// A dark wooden post with the peaked cover and green direction blades seen
// on the route. Unverified distances are deliberately left off the signs.
function waymark(m,x,z,y,yaw,boards) {
  if(!m.near)return;
  m.frame(x,z,yaw*DEG,()=>{
    m.box(0,0,.23,.23,y-.58,y+2.44,oak);
    m.box(0,0,.247,.247,y+.44,y+.717,0xd8d8c4);
    m.box(0,0,.43,.253,y+1.927,y+2.435,0x544335);
    for(const s of pair){
      m.beam([0,y+2.58,.17],[.36*s,y+2.42,.17],.081,oak);
      m.face([0,y+2.61,.21],[0,y+2.61,-.21],[.418*s,y+2.425,-.21],[.418*s,y+2.425,.21],0x463d34);
      m.face([-.198,y+2,.14*s],[.198,y+2,.14*s],[.198,y+2.367,.14*s],[-.198,y+2.367,.14*s],0x365669);
      m.tri([-.156,y+2.081,.16*s],[.156,y+2.081,.16*s],[.04,y+2.298,.16*s],0x91b26c);
    }
    m.rect(0,0,.29,.29,y+2.45);
    boards.forEach(([k,d],i)=>{
      const h=y+1.597-i*.386;
      m.box(0,0,1.32,.296,h,h+.279,0x91aa49);
      for(const s of pair){
        const p=(x,t)=>[s*x,h+t,.161*s];
        const a=patch(199.5,3+25*k,53,20);
        m.face(p(-.48,0),p(.48,0),p(.48,.279),p(-.48,.279),0xffffff,TEX.arch,a);
        m.tri(p(.639*d*s,0),p(.786*d*s,.14),p(.639*d*s,.279),0xa7c049);
      }
    });
  });
}

// A flight has its low end at +Z. The mesh, guard rails and step footprints
// share the same rotation so a traveller can use either side of a landing.
function platform(m,x,z,w,d,base,y,color=rock) {
  m.box(x,z,w,d,base,y,0x8f8676,TEX.stone,1.08,.58,color);
  m.tread(x,z,w,d,y);
}
function guard(m,x,z,d,a,b,color=iron) {
  const n=m.near?Math.ceil(d/2.25):2;
  const p=(i,h)=>[x,a+h+(b-a)*i/n,z+d*(i/n-.5)];
  for(let i=0;i<=n;i++){
    m.beam(p(i,-.085),p(i,1.026),.091,color);
    if(m.near)m.beam(p(i,-.08),p(i,.141),.144,tint(color,.81));
  }
  m.beam(p(0,.996),p(n,.996),.098,color);
  if(m.near)m.beam(p(0,.504),p(n,.504),.055,color);
  m.rect(x,z,.113,d,max(a,b)+1.015);
}
function flight(m,x,z,w,h0,h1,n,d,angle=0,rails=pair) {
  const step=(h1-h0)/n,len=d/n;
  m.frame(x,z,angle*DEG,()=>{
    for(let j=0;j<n;j++){
      const u=(j+.5)*len,y=h1-j*step;
      const hue=tint(rock,.984+.117*jitter(j+x+5*z));
      const breadth=w+(m.near?.151*jitter(j+x):0);
      platform(m,0,u,breadth,len,y-5.755,y,hue);
      if(!m.near)continue;
      m.box(0,u,breadth+.016,len+.034,y-.109,y+.022,tint(hue,1.098));
    }
    for(const s of rails)guard(m,s*(w/2-.108),d/2,d-.21,h1,h0+.113,steel);
  });
}

// Deck length is measured between abutments. The footway at Manchon has
// a straight girder below the pale rails. The historic arch did not survive.
function crossing(m,x,z,y,l,w,yaw,high=false) {
  const c=high?0xadae9e:steel;
  m.frame(x,z,yaw*DEG,()=>{
    m.box(0,0,w,l,y-.263,y,0x6e7269,0,1,1,0xb3b1a5);
    m.tread(0,0,w,l,y);
    for(const s of pair){
      const v=s*(w/2-.114),q=s*(l/2-.531);
      m.box(v,0,.217,l,y-.41,y-.113,c);
      m.box(0,q,w+.66,1.061,y-5.72,y-.273,dark,TEX.stone,1.321,.61);
      // The deck already blocks its submerged abutments in plan.
      const n=high?16:9;
      const p=(i,h)=>[v,y+h,l*(i/n-.5)];
      const chord=high?-.897:-.684;
      m.rect(v,0,.112,l-.074,y+1.061,y-.452);
      for(let i=0;i<=n;i++){
        m.beam(p(i,-.392),p(i,1.073),high?.166:.097,c);
        if(high&&(i===0||i===n))m.box(v,p(i,0)[2],.293,.281,y-.094,y+1.274,0xb8b6a9);
        if(i===n)continue;
        m.beam(p(i,chord),p(i+1,chord),high?.213:.109,high?iron:c);
        if(!m.near)continue;
        m.beam(p(i,-.28),p(i,chord),.105,c);
        m.beam(p(i,-.35),p(i+1,chord),.087,c);
        if(!high){
          m.beam(p(i,chord),p(i+1,-.35),.076,c);
          for(const h of [.061,.738])m.beam(p(i,h),p(i+1,.813-h),.044,tint(c,1.21));
        }
      }
      for(const h of (m.near?(high?[.487,1.029]:[.113,.44,.792,1.044]):[1.044]))m.beam(p(0,h),p(n,h),high?.149:h>1?.112:.053,c);
      if(m.near){
        const q=(i,h)=>[-v,y+h,l*(i/n-.5)];
        for(let i=0;i<n;i++){
          if(s===1)m.beam(p(i,-.338),q(i,-.338),.143,c);
          m.beam(p(i,-.31),q(i+1,-.31),.071,c);
        }
      }
    }
    if(m.near){
      const n=Math.ceil(l/.402),d=l/n;
      for(let i=0;i<n;i++)m.box(0,-l/2+(i+.5)*d,w-.348,d-.023,y-.08,y+.018,tint(high?0xb9b6a6:0xaaa69b,1+.078*jitter(i)));
    }
  });
}

// Rows of a stream run downstream at the mapped bends. Banks are cut in
// the 10 m grade grid. The small bed and its whitewater are local artwork.
function stream(m,path,hue=0x548f84){
  const bands=m.near?[0,.1,.24,.452,.696,.874,1]:[0,.34,.77,1];
  const banks=path.map(([x,z,y,w],i)=>{
    const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
    const t=Math.atan2(a[0]-b[0],b[1]-a[1]);
    return pair.map(s=>[x+s*w*cos(t),y,z+s*w*sin(t)]);
  });
  for(let i=1;i<path.length;i++){
    const edge=(u,t)=>mix(mix(...banks[i-1],u),mix(...banks[i],u),t);
    for(let j=1;j<bands.length;j++){
      const a=bands[j-1],b=bands[j];
      const c=j===1||j===bands.length-1?0x899988:tint(hue,j===3?.884:1.057);
      m.face(edge(a,0),edge(a,1),edge(b,1),edge(b,0),tint(c,1+.051*jitter(i+j)),TEX.arch,ripple);
    }
    for(const s of pair){
      const foot=(j,t,h)=>up(mix(...banks[j],.5+s*t),h);
      const section=j=>[foot(j,.498,.013),foot(j,.569+.026*jitter(j),.135+.086*jitter(j*5)),
        foot(j,.641+.029*jitter(j*3),-.439),foot(j,.717,-1.725)];
      const a=section(i-1),b=section(i);
      for(let j=1;j<a.length;j++){
        m.face(a[j-1],a[j],b[j],b[j-1],j===1?0xb9b299:0x928574,TEX.arch,smooth);
      }
    }
    if(!m.near)continue;
    for(let j=0;j<23;j++){
      const u=.49+.432*jitter(i*47+j),t=.486+.433*jitter(j*6+i*3),k=.023+.012*jitter(i+j);
      const p=(a,b)=>up(edge(a,b),.04);
      const light=j%7===0?0xd6decb:j%3===0?0x82aea1:0x6b9d90;
      const skew=.017*jitter(i*3+j);
      m.face(p(u-k,t),p(u,t+.006),p(u+k*1.434,t+skew),p(u,t-.004),light);
    }
    for(const s of pair)for(let j=0;j<6;j++){
      const t=(j+.53)/6,[x,y,z]=edge(.5+s*(.561+.111*jitter(i+5*j)),t);
      const w=.747+.33*jitter(i+3*j);
      boulder(m,x,z,y-.115,w,.834*w,.63*w,j%3?0x918c7f:0xb2ad9d);
    }
  }
}


// Samsonam. The rear crown is broad and rounded, the middle blade has a
// saddle, and a much narrower split needle rises over the water.
function immortals(m) {
  m.frame(-3,21,0,()=>{
    crag(m,-26,5,[[-9,0,0,15,13],[2,-.4,.2,11,10],[14,-1,.2,10,8],[25,-2,-2,8.1,6.2],
      [32,-2,-3,6.01,5.85],[36.7,-1.5,-3,3.87,3.45],[37.9,-1,-3.5,2.1,1.94]],0xc5b5a1,1.82,1,19);
    crag(m,-18,9,[[-8,0,0,8,8],[6,.5,-1,6.7,6.31],[18,.81,-2,5.09,6.3],[29,-1,-3.3,4.7,4.8],
      [33,-1.6,-4,2.63,2.7]],0xbfb4a5,6.1,1,15);
  });

  m.frame(-1,5,0,()=>{
    crag(m,1,2,[[-8,0,0,15.4,14.5],[5,-.4,0,12.16,10.51],[17,1,.2,11.47,9.3],
      [24,1.5,-1.81,9.47,8.58],[34,1.5,-2.38,7.61,6.44],[41,.5,-2.54,7.13,5.667],
      [44.19,.61,-2.86,4.944,5.08]],0xd2b99a,14.81,1,23);
    crag(m,.1,4,[[8,-1,1,7.71,8.44],[23,-.9,1,6.51,6.83],[38,-.35,-.92,4.95,5.13],
      [46,.14,-1.45,3.67,4.56],[48.47,.96,-2.14,2.03,3.01]],0xdebb92,4.61,-1,17);
    crag(m,7,-.82,[[11,0,2,5.817,6.35],[26,.14,.62,5.146,5.24],[35,.47,.31,4.83,3.63],
      [44,.27,-.26,3.15,2.89],[47.36,-.18,-.74,1.7,1.888]],0xb5a38d,7.54,-1,17);
    crag(m,-6.1,8,[[.1,0,0,8.2,6.1],[9.71,-1,.333,7,5.6],[24.2,.37,-.75,5.92,5.1],
      [34,.74,-1.166,3.106,3.636],[37,.16,-1.76,1.81,1.48]],0xcab395,2.75,1,13);
  });

  m.frame(0,-16,0,()=>{
    crag(m,31.8,21,[[-7,0,0,9.87,11],[2,.3,0,8.13,9.68],[10,1,-1.11,7.1,8.4],
      [19.4,1.122,-1.33,6.31,6.52],[24.6,1.625,-2,5.68,6.38],[30.57,1.5,-2.56,4.89,5.57],
      [33.5,.725,-3.55,4.15,3.81]],0xc7b08c,3.01,1,21);
    crag(m,33,17.7,[[21,0,0,5.46,5.18],[34.8,.195,-.87,3.31,3.62],[38,.459,-.397,2.39,2.54],
      [39.25,.549,-.611,1.545,1.59],[41.38,.13,-.22,.561,.775],[42.37,.125,-.131,.24,.298]],0xe2bd8b,5.67,-1,15);
    crag(m,34.6,16.14,[[29.2,0,0,2.61,2.61],[36.72,.41,-.2,1.704,1.6],
      [39.5,.56,.26,.63,.535],[41,.171,.27,.23,.33]],0xbdac90,1.41,-1,11);
    crag(m,29,27.75,[[-6,0,1.21,9,10.5],[.63,.16,1.2,7.36,8.07],[7.32,1,-.44,6.338,6.88],
      [16.44,1.83,-1.58,4.35,5.339],[24.88,2.184,-3,3.08,4.96],[29.7,2.23,-3.4,1.93,3.61]],0xc7ae8e,8.73,1,17);
  });

  // Secondary spalls, ledges and trees rooted along a few of the joints.
  for(const [x,z,h,r,y] of [[-29,28,28,9.2,0],[-20,30,27,4.48,2],[1,8,35,9.38,5],[30,8,27,6.57,1]]){
    // Three forward buttresses support the middle crown's pines even
    // in the distant mesh, where the smaller chips disappear.
    const count=m.near?11:x===1?3:0;
    for(let j=0;j<count;j++){
      const a=j*.566,p=x+r*cos(a),q=z+r*sin(a);
      const top=h*(.754+.278*jitter(3*p+j)),w=1.829+.718*jitter(q+j);
      crag(m,p,q,[[y-4,0,0,1.97*w,2.58*w],[y+.366,0,0,1.716*w,1.92*w],
        [y+top*.51,-1.019*cos(a),-1.3*sin(a),1.31*w,1.52*w],
        [y+top*.87,-2*cos(a),-2*sin(a),.95*w,.826*w],
        [y+top,-2.42*cos(a),-3*sin(a),.41*w,.54*w]],j%3?0xab987e:0xd1b695,p+j,-1,8);
    }
  }
  for(const [i,[x,z,y,h,k]] of [
    [-22,7,32,3.74,1],[-24,9,25,5.82,1.8],[-16,9,28,3.4,.7],
    [-8,11.7,24,4.6,-1.2],[-3,8.4,34,4.1,-1.34],[6,9.8,28,4.8,1.7],
    [11.8,6.3,20,5.43,2.1],[7.5,7.1,12,5.2,2.49],
    [33.4,21.5,32.3,3.1,.987],[31.1,26.6,27.4,3.7,-1.22],[28.9,29.1,20.7,3.24,-.88],
    [36.7,24.1,18.6,3.64,1.86],[34.7,30.2,10.8,4.49,2.35]
  ].entries()){
    const a=x< -14?x-3:x<18?x-1:x,b=z+(x< -14?21:x<18?5:-16);
    boulder(m,a,b,y-.54,1.42,1.744,.833,0xb09c7d,false);
    tree(m,a,b,y,h,i,i%4?fir:autumn,k,true);
    if(m.near)scrub(m,a,b,y,1.044,i,i%3?leaf:autumn);
  }
}

export function samsonam(m) {
  immortals(m);
  // South approach, crossing and the three stepped runs on the upper bank.
  platform(m,65,71,8.3,10,-1.087,4.46,0xb5a184);
  flagstones(m,65,71,8.186,9.917,4.46,6,8,0xb8a891);
  flight(m,65,66,2.82,.5,4.46,22,11.88,180);
  platform(m,63.86,52,5.72,4.24,-4.951,.5,0xb9afa1);
  crossing(m,52,52,.5,18,2.68,-90);
  platform(m,40.93,52,4.14,6,-5.04,.5);
  flight(m,41,36,2.66,.5,3.38,16,13,0,[1]);
  platform(m,41,33,2.86,6,-2.5,3.38);
  flight(m,41,16.5,2.684,3.38,6.62,18,13.5,0,[1]);
  platform(m,41,14,2.84,5,.66,6.62);
  flight(m,41,-3,2.68,6.62,10.4,21,14.5,0,[1]);
  platform(m,41,-6.6,3.1,7.2,4.65,10.4,0xb7a78c);
  guard(m,42.21,33,5.97,3.38,3.38,steel);
  guard(m,42.21,14,4.97,6.62,6.62,steel);
  m.frame(63.86,50.03,PI/2,()=>guard(m,0,0,5.443,.5,.5,steel));
  waymark(m,68.66,66.51,4.46,-16,[[0,-1],[1,-1]]);
  waymark(m,39.31,49.94,.5,-11,[[1,1],[0,-1]]);
  earthPath(m,[[39.848,-18.645,10.396],[40.517,-16.3],[41.08,-13],[41.03,-10.19]],1.184,10.328,0xb39e80);
  stream(m,[[49,16,2.52,2.7],[50,24,1.857,2.69],[50,32,.055,3.46],[51,38,-1.77,4.1],
    [51.25,46,-2.783,4],[52.41,54,-2.823,4.56],[53.4,59,-3.013,4.03],[54,69,-3.394,3],[54,74,-3.53,2.6]]);

  // A lower shoulder behind the three spires, visible on the lateral path.
  crag(m,-19.7,-29,[[-2,0,0,16,13],[11,.4,0,13.1,10.36],[15.6,1.1,-1.3,11.1,8.6],
    [20,1.42,-1.56,8.98,7.1],[23.41,1.779,-2.01,5.627,5.781]],0xb8ab94,16.31,1,13);
  // The warm canopy is concentrated near the autumn view of the bridge.
  for(const [i,[x,z,y,n]] of [
    [-34,24,-4,9],[-20,22,-3,9],[-6,23,-.9,9],[8,21,1.4,9],[16,14,2,8],
    [18,35,.51,7],[15,45,-2.48,8],[19,57,-4.16,6],[20,70,-6.47,6],
    [28,66,-3.8,6],[39,74,-4.23,5],[49,79,-3,5],[50,89,-3,6],
    [62,31,5.84,7],[71,39,6.33,7],[80,48,10.93,6],[76,65,5.42,6],
    [74,80,4,6],[65,20,8.91,6],[48,-10,10,7],[20,-13,11,6],[-10,-15,8,7],
    [22,26,2.2,5],[32,32,2.71,5],[32,41,1.39,5],[31,53,-.49,6],[58,29,5.8,4]
  ].entries()){
    for(let j=0;j<(m.near?round(n*.69):2);j++){
      const a=j*2.53+i,k=i*9+j,r=2+3.5*j/n;
      const h=8.8+3.41*jitter(k)+(i<6?2.83:0);
      const u=x+r*cos(a),v=z+r*sin(a);
      tree(m,u,v,y,h,k,j%3===0?fir:(k%4?autumn:leaf),1.542*jitter(k+2));
      if(m.near&&j%2===0)scrub(m,u,v,y-.29,2.96,k,leaf);
    }
  }
  if(!m.near)return;
  // A rubble bed frames the bridge and hides the abrupt break between
  // the timber landing and the natural bank. The deck itself stays clear.
  for(const [i,[x,z,y,w,d,h]] of [
    [37.526,53.8,-.947,1.826,2.086,1.564],[39.652,56.26,-1.675,2.427,1.679,2.196],
    [42.313,56.119,-2.244,1.736,1.65,1.975],[44.646,54.839,-2.612,1.973,1.783,1.904],
    [46.212,57.427,-3.581,1.845,1.524,1.862],[59.36,46.344,-1.54,2.016,2.439,1.877],
    [58.486,43.171,-1.748,2.047,1.944,2.895],[58.027,39.373,-1.48,2.217,3.401,3.959],
    [60.441,35.976,.063,3.25,2.382,4.389],[62.493,31.341,2.9,3.113,3.817,3.889],
    [60.339,70.143,1.732,1.778,2.442,2.694],[59.653,66.959,.312,2.149,1.937,3.767]
  ].entries()){
    boulder(m,x,z,y,w,d,h,i%3?0xaaa18a:0xb6a78d);
    if(i%3!==2)scrub(m,x,z,y+h-.153,1.379,i,i%2?leaf:autumn);
  }
  tree(m,34.158,58.14,-2.509,7.037,144,autumn,-1.332);
  tree(m,61.11,43.758,-.88,8.913,146,leaf,1.346);
  for(let j=0;j<31;j++){
    const z=-4+j*1.717,x=36.18+.527*jitter(4*j),y=10.4-10*(z+4)/54;
    boulder(m,x,z,y-.704,1.21,.89,.855,0xaa9c82);
    if(j%2)scrub(m,x,z,y+.121,1.55,j,autumn);
  }
  for(let i=0;i<19;i++){
    const z=14+i*1.914,x=44.661+.364*jitter(i),y=5.17-(z-14)*.19;
    boulder(m,x,z,y-2.43,1.786,1.74,1.57+.35*jitter(i+1),0xb3a189);
    if(i%3)scrub(m,x,z,y-1.12,1.326,i,leaf);
  }
  for(let j=0;j<21;j++){
    const z=33+j*.74,x=56.53+1.312*jitter(j),y=1.25-(z-33)*.191;
    boulder(m,x,z,y-.928,1.46,1.182,1.32,0xb2a696);
    if(j%3===1)scrub(m,x+.67,z,y-.15,1.64,j,j%2?autumn:leaf);
  }
  for(const s of pair)for(let i=0;i<14;i++){
    const z=55.6+i*.83,x=65+s*(3.72+.45*jitter(i)),h=.5+(z-54.12)*.333;
    boulder(m,x,z,h-1.05,1.26,1.131,1.04,0xa9947c);
    if(i%2&&(s===1||i<8))scrub(m,x,z,h-.751,1.08,i,s===1?autumn:leaf);
  }
}


// Myogilsang. Work in the carving plane, with y measured from the folded
// hem. The drapery, hands, ears and brows all follow the relief's depth.
const plinth=2.04, saffron=0xd0ac80,skin=0xe0bc8a,chisel=0x896444;
function slice(levels,y){
  const i=levels.findIndex(q=>q[0]>=y);
  if(i<0)return levels.at(-1);
  if(i===0)return levels[0];
  const a=levels[i-1],b=levels[i];
  return mix(a,b,(y-a[0])/(b[0]-a[0]));
}
function relief(m,levels,c,n,base,bump=()=>0){
  function z(x,y){
    const [,w,h]=slice(levels,y),u=min(1,abs(x)/w);
    return base+h*Math.pow(max(0,1-u**3.58),.486)+bump(x,y);
  }
  const rows=levels.map(([y,w])=>range(n+1).map(i=>{
    const x=w*(2*i/n-1);
    return [x,plinth+y,z(x,y)];
  }));
  for(let j=1;j<rows.length;j++)for(let i=1;i<=n;i++){
    const a=rows[j-1],b=rows[j];
    const q=tint(c,.997+.023*jitter(i+j));
    m.face(a[i-1],a[i],b[i],b[i-1],q,TEX.arch,smooth);
  }
  // Return the edges to the cliff. This keeps the chin, ears and lower
  // hem connected even when the player is right beside the carving.
  const backing=p=>[p[0],p[1],-.043];
  for(const edge of [rows[0],rows.at(-1),rows.map(r=>r[0]),rows.map(r=>r.at(-1))]){
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],b=edge[i];
      m.face(a,b,backing(b),backing(a),tint(c,.722),TEX.arch,smooth);
    }
  }
  return z;
}

// A low raised lip with one shadow edge, laid out as a continuous ribbon
// on the actual curved stone. Hermite tangents keep the long folds supple.
function cut(m,z,knots,w=.084,c=chisel,bevel=0xe3c191,raise=.035) {
  const points=[];
  for(let i=1;i<knots.length;i++){
    const a=knots[max(0,i-2)],b=knots[i-1],d=knots[i],e=knots[min(i+1,knots.length-1)];
    const n=m.near?max(1,round(Math.hypot(d[0]-b[0],d[1]-b[1])/min(.245,w*1.438))):1;
    for(let j=0;j<n;j++){
      const t=j/n,h=t*t,k=t*h;
      points.push(b.map((x,q)=>x*(2*k-3*h+1)+d[q]*(-2*k+3*h)+
        .5*((d[q]-a[q])*(k-2*h+t)+(e[q]-x)*(k-h))));
    }
  }
  points.push(knots.at(-1));
  let prev;
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],a=points[max(0,i-1)],b=points[min(i+1,points.length-1)];
    const t=Math.atan2(b[1]-a[1],b[0]-a[0]),size=w*(i===0||i===points.length-1?.81:1);
    const pt=(r,h)=>{
      const u=x-size*r*sin(t),v=y+size*r*cos(t);
      return [u,plinth+v,z(u,v)+h];
    };
    const row=[pt(-.685,raise),pt(.129,raise+.027),pt(.699,raise+.052)];
    if(prev){
      m.face(prev[0],row[0],row[1],prev[1],c);
      if(m.near&&bevel)m.face(prev[1],row[1],row[2],prev[2],bevel);
    }
    prev=row;
  }
}
function bell(x,y,a,b,w,d){
  return Math.exp(-(((x-a)/w)**2+((y-b)/d)**2));
}

function visage(m) {
  const hair=relief(m,[[11.66,1.21,.59],[12.78,1.493,.776],[13.994,1.452,1.064],
    [14.36,1.313,1.081],[14.67,1.115,.946],[14.876,.827,.721],[15,.532,.305]],
    0xc4a277,m.near?30:10,.092);
  const levels=[[11.21,.59,.853],[11.32,.91,1.021],[11.461,1.117,1.112],[11.708,1.203,1.175],
    [12.15,1.251,1.206],[12.5,1.28,1.201],[12.96,1.291,1.177],[13.23,1.296,1.18],
    [13.62,1.3,1.201],[14.02,1.266,1.155],[14.217,1.094,1.116],[14.31,.74,1.041]];
  // Soft cheeks and a bridge broadening into the low, squared nose.
  const bump=(x,y)=>{
    const u=abs(x);
    return .085*bell(u,y,.67,12.43,.414,.369)+.08*bell(u,y,.587,13.611,.491,.16)
      -.062*bell(u,y,.617,13.145,.412,.176)+.197*bell(x,y,0,13.04,.149,.615)
      +.369*bell(x,y,0,12.671,.243,.191)+.083*bell(x,y,0,11.755,.491,.18);
  };
  const rows=m.near?levels.flatMap((v,i)=>{
    if(!i)return [v];
    const a=levels[i-1],n=Math.ceil((v[0]-a[0])/.108);
    return range(n).map(k=>mix(a,v,(k+1)/n));
  }):levels;
  const face=relief(m,rows,skin,m.near?34:14,.146,bump);
  for(const s of pair){
    const path=(points,w,c,b,h)=>cut(m,face,points.map(([x,y])=>[x*s,y]),w,c,b,h);
    path([[.164,13.508],[.415,13.623],[.716,13.674],[1.026,13.597],[1.13,13.533]],.135,0x8a6443,0xf1cc98);
    path([[.128,13.016],[.323,13.022],[.614,13.071],[.883,13.073],[1.123,13.006]],.073,0x715338,0xe4b981);
    if(m.near){
      path([[.142,13.101],[.259,13.21],[.534,13.248],[.891,13.201],[1.099,13.086]],.087,0xb88f61,0xe8ca9f);
      path([[.17,12.967],[.401,12.923],[.685,12.918],[.873,12.963],[1.063,12.991]],.061,0xac865e,0xf2cc96);
      path([[.15,13.411],[.177,13.12],[.194,12.881],[.289,12.648]],.055,0xbb9168,0xe8c892);
      path([[.04,12.504],[.147,12.565],[.238,12.56],[.312,12.609]],.08,0x926846,0xd4aa7b);
    }
    // Elongated lobes, 1.50 m from the upper edge to the hanging tip.
    m.frame(1.396*s,0,0,()=>{
      const ear=relief(m,[[11.48,.123,.502],[11.636,.187,.788],[12.08,.177,.891],
        [12.61,.208,.881],[12.849,.181,.736],[12.98,.108,.558]],skin,m.near?6:4,.122);
      if(m.near)cut(m,ear,[[.013,11.648],[.013,11.994],[-.049*s,12.439],[.043*s,12.705],[.061*s,12.81]],.057,0xab845d);
    });
  }
  cut(m,face,[[-.388,12.123],[-.226,12.133],[0,12.089],[.226,12.133],[.388,12.123]],.095,0x805b3e,0xdeac7c);
  if(!m.near)return;
  cut(m,face,[[-.357,12.152],[-.12,12.212],[0,12.181],[.12,12.212],[.357,12.152]],.079,0xba8c60,0xeac697);
  cut(m,face,[[-.369,12.098],[-.207,12.014],[0,11.986],[.207,12.014],[.369,12.098]],.101,0xb78b5f,0xe6bb89);
  cut(m,face,[[-1.08,14.098],[-.723,14.214],[-.271,14.228],[0,14.266],[.653,14.205],[1.103,14.093]],.072,0x96714e);
  cut(m,hair,[[-.586,14.889],[-.242,14.921],[.076,14.885],[.596,14.876]],.085,0xb18c62);
  // Small white urna at the root of the brows.
  const z=face(0,13.771)+.089;
  for(let j=0;j<12;j++){
    const p=i=>[.084*cos(TAU*i/12),plinth+13.771+.09*sin(TAU*i/12),z];
    m.tri(p(j),p(j+1),[0,plinth+13.771,z+.047],0xefe0c3);
  }
}


// Blend the palm, wrist and separate tapering finger joints into one
// gridded surface per hand. The two gestures have different outlines.
function hand(m,torso,raised) {
  const bones=raised?[
    [[-1.429,7.369,.484],[-1.278,8.048,.622],[-1.344,8.713,.582]],
    [[-1.91,8.181,.22],[-2.045,8.627,.213],[-2.043,9.211,.163],[-1.874,9.291,.152]],
    [[-1.726,8.513,.232],[-1.75,9.417,.198],[-1.585,9.508,.167]],
    [[-1.41,8.701,.236],[-1.417,9.541,.188],[-1.214,9.588,.158]],
    [[-1.041,8.793,.216],[-1.004,9.421,.193],[-.776,9.524,.173],[-.61,9.354,.149]],
    [[-1.086,7.864,.358],[-.751,8.284,.298],[-.487,8.849,.241],[-.524,9.241,.153]]
  ]:[
    [[1.579,6.829,.528],[.811,6.465,.582],[.132,6.127,.556]],
    [[.663,6.82,.288],[.064,6.637,.242],[-.568,6.506,.226],[-.761,6.355,.167]],
    [[.279,6.219,.299],[-.422,6.052,.223],[-.68,6.18,.177]],
    [[.184,6.021,.241],[-.333,5.624,.206],[-.921,5.364,.166]],
    [[.374,5.993,.246],[.022,5.373,.194],[-.456,4.804,.152]],
    [[.812,6.089,.229],[.452,5.402,.187],[-.043,4.714,.145]]
  ];
  const segments=[];
  for(const points of bones)for(let i=1;i<points.length;i++){
    const [x,y,w]=points[i-1],[u,v,r]=points[i],dx=u-x,dy=v-y;
    segments.push([x,y,w,dx,dy,r-w,dx*dx+dy*dy]);
  }
  function depth(x,y){
    let q=-.085;
    for(const [a,b,r,u,v,d,l] of segments){
      const t=min(1,max(0,((x-a)*u+(y-b)*v)/l)),w=r+d*t;
      const rr=((x-a-u*t)**2+(y-b-v*t)**2)/(w*w);
      if(rr<1.41)q=max(q,(.181+.195*w)*Math.sqrt(1.41-rr)-.052);
    }
    return torso(x,y)+q;
  }
  const [x,y,w,h]=raised?[-2.524,6.802,2.361,3.171]:[-1.197,4.451,3.42,3.073];
  const n=m.near?round(w*15):10,k=m.near?round(h*15):11;
  const grid=range(k+1).map(j=>range(n+1).map(i=>{
    const u=x+w*i/n,v=y+h*j/k;
    return [u,plinth+v,depth(u,v)];
  }));
  for(let j=1;j<=k;j++)for(let i=1;i<=n;i++){
    const a=grid[j-1],b=grid[j];
    const cell=[a[i-1],a[i],b[i],b[i-1]];
    if(cell.some(([u,v,d])=>d>torso(u,v-plinth)))m.face(...cell,skin,TEX.arch,smooth);
  }
  if(!m.near)return;
  const lines=raised?[
    [[-1.884,8.785],[-1.519,8.896],[-1.171,8.825],[-.903,8.921]],
    [[-1.848,8.239],[-1.478,8.421],[-1.277,8.396],[-1.108,8.073]],
    [[-1.875,7.681],[-1.661,7.514],[-1.326,7.486],[-1.04,7.544]],
    [[-1.866,9.195],[-1.851,9.033],[-1.816,8.847]],
    [[-1.545,9.402],[-1.52,9.163],[-1.487,8.881]],
    [[-1.211,9.449],[-1.221,9.228],[-1.187,8.954]]
  ]:[
    [[-.566,6.271],[-.181,6.364],[.114,6.366],[.431,6.511]],
    [[-.238,5.725],[.066,5.845],[.177,6.061]],
    [[.127,5.374],[.368,5.641],[.551,5.946]],
    [[.81,6.241],[1.231,6.436],[1.588,6.582]]
  ];
  for(const p of lines)cut(m,depth,p,.057,0x9c754f,0xd5b489,.039);
}

function carving(m) {
  const robe=relief(m,[
    [0,3.72,.203],[.078,4.313,.301],[.349,4.658,.444],[.734,4.7,.529],
    [1.571,4.584,.578],[2.031,4.358,.571],[2.425,4.154,.472],[2.733,3.923,.455],
    [3.284,3.645,.487],[4.63,3.491,.521],[6.131,3.453,.566],[7.241,3.356,.587],
    [8.798,3.381,.604],[9.55,3.205,.586],[10.216,2.926,.572],
    [10.824,2.38,.536],[11.137,1.82,.51],[11.345,1.017,.455],[11.621,.734,.424]
  ],saffron,m.near?32:12,.031,(x,y)=>.113*bell(x,y,0,8.93,1.13,2.0));
  // Neck rings and the falling, overlapping sleeves.
  for(let i=0;i<3;i++){
    const y=10.918-i*.249;
    cut(m,robe,[[-1.034,y+.139],[-.69,y-.062],[0,y-.183],[.688,y-.14],[1.167,y+.105]],.076);
  }
  const seams=[
    [[-1.052,11.062],[-1.387,10.497],[-1.64,9.311],[-1.946,8.253],[-2.108,7.583],[-2.844,7.056],[-3.351,6.376]],
    [[-3.368,5.673],[-2.814,6.416],[-2.128,6.947],[-1.75,7.341],[-1.205,7.336],[-.858,7.006],[-1.426,6.269],[-1.756,5.502],[-2.026,4.338],[-2.674,3.384],[-3.597,2.966]],
    [[1.457,10.957],[1.126,9.801],[1.018,8.477],[.754,7.792],[.237,7.442],[-.357,7.418],[-.89,7.524]],
    [[1.262,7.025],[1.943,7.316],[2.317,6.871],[2.562,5.431],[2.891,4.321],[3.716,3.119]],
    [[-4.147,2.104],[-3.458,2.526],[-2.439,2.562],[-1.434,2.323],[-.337,1.91],[.692,1.691],[1.611,1.7],[2.363,1.82],[3.216,2.132],[3.527,1.964],[3.663,1.7]],
    [[-4.452,1.764],[-3.614,1.314],[-2.202,.604],[-1.49,.472],[-.791,.656],[-.1,1.003],[.475,1.198],[1.808,1.211],[3.696,1.488],[4.153,1.794]]
  ];
  for(const a of seams)cut(m,robe,a,.111,0x976d46);
  if(m.near){
    for(let i=0;i<4;i++){
      const k=.259*i;
      cut(m,robe,[[-1.529-k,10.961-k*.51],[-1.813-k,9.583],[-2.121-k,8.392+k*.72],
        [-2.679-k*.61,7.666+k],[-3.221,7.319+k*1.63]],.076);
      cut(m,robe,[[1.064,8.236+.698*i],[1.477,9.043+.452*i],[2.137,9.551+.263*i],[2.813-.093*i,9.807+.253*i]],.081);
      cut(m,robe,[[2.138+k,7.471+.424*i],[2.346+k,6.585+.163*i],
        [2.838+.174*i,5.026+.217*i],[3.401,4.035+.381*i]],.078);
      cut(m,robe,[[-3.274,4.541+.388*i],[-2.791,4.977+.392*i],
        [-2.073,5.704+.279*i],[-1.648,6.529+.135*i]],.067);
    }
    for(let i=0;i<5;i++){
      const y=3.365+i*.434;
      cut(m,robe,[[-2.077,y+.695],[-1.512,y+.244],[-.625,y-.077],[.186,y-.172],
        [1.086,y-.052],[1.942,y+.371],[2.366,y+.894]],.075);
    }
    // Alternating hem rolls at the crossed legs and the exposed foot.
    for(let i=0;i<3;i++){
      const y=.808+i*.304;
      cut(m,robe,[[-4.213+.49*i,y+.861],[-3.289+.512*i,y+.366],[-2.383+.4*i,y-.022],
        [-1.38+.224*i,y-.059],[-.824+.212*i,y+.11],[-.26+.136*i,y+.433]],.083);
      cut(m,robe,[[.374+.544*i,y-.447],[1.605+.368*i,y-.548],[2.69+.193*i,y-.48],
        [3.572+.18*i,y-.25],[4.471-.108*i,y+.156]],.075);
    }
    cut(m,robe,[[.428,1.708],[1.223,1.899],[1.972,2.077],[2.661,2.239],[2.954,2.395],
      [3.361,2.341],[3.632,2.134]],.087);
    for(let i=0;i<4;i++)cut(m,robe,[[2.827+.165*i,2.215],[2.806+.161*i,2.076],[2.851+.152*i,1.969]],.057);
  }
  hand(m,robe,true);
  hand(m,robe,false);
  visage(m);
}


// Three characters of brush strokes become shallow bevels in the face. These
// are hand drawn glyphs, with the irregular slant of the vertical legend.
function inscription(m) {
  const glyphs=[
    [
      [[2.4,.85],[1.651,3.244],[.891,5.045],[2.616,5.733],[3.976,6.943]],
      [[.147,3.777],[2.353,3.094],[4.491,2.848],[3.497,5.388],[1.446,7.543],[.143,8.295]],
      [[6.846,.229],[6.556,4.328],[6.186,5.445],[5.432,5.173]],
      [[5.078,2.153],[4.889,3.582],[4.147,4.463]],
      [[8.286,1.794],[9.24,2.328],[9.621,3.334]],
      [[8.944,4.48],[7.865,6.012],[6.463,7.278],[4.379,8.498],[2.231,9.526]]
    ],
    [
      [[.437,2.915],[1.795,2.552],[5.471,2.175],[8.178,1.872],[9.52,2.14]],
      [[4.411,.168],[4.963,.498],[4.481,4.698]],
      [[1.864,5.195],[4.737,4.538],[7.862,4.114],[8.631,4.301]],
      [[2.023,6.273],[2.213,7.52],[2.894,9.738]],
      [[2.139,6.449],[5.359,5.975],[7.532,5.844],[7.772,6.585],[7.363,8.789]],
      [[2.712,9.36],[4.441,8.901],[7.246,8.663]]
    ],
    [
      [[1.01,.57],[2.112,.914],[2.839,1.547]],
      [[.12,3.342],[1.521,3.039],[3.354,2.828],[2.887,3.733],[.247,5.987]],
      [[1.994,4.628],[1.877,9.416]],
      [[2.611,4.612],[3.435,4.964],[3.839,5.461]],
      [[4.265,.767],[4.941,1.223],[5.536,1.885]],
      [[8.189,.198],[7.493,1.481],[6.732,2.184]],
      [[3.969,2.894],[6.224,2.476],[8.816,2.262]],
      [[4.143,4.741],[6.062,4.291],[8.39,4.142]],
      [[3.24,6.942],[5.547,6.356],[8.878,6.058],[9.394,6.176]],
      [[6.284,2.528],[6.155,6.735],[6.189,9.54]]
    ]
  ];
  glyphs.forEach((glyph,i)=>glyph.forEach((points,j)=>{
    const p=points.map(([x,y])=>[-8.364+.198*x+.011*(10-y),9.274-3.12*i-.293*y]);
    cut(m,()=>.4,p,j%3===0?.153:.119,0x736257,0xc4b297,.014);
  }));
}

// Long, cleft walls leave an almost planar patch at the base of the cliff.
// The left inscription occupies real rock faces beside the image, with no
// applied signboard. A broken arch of rock shelters the head.
function recess(m) {
  const xs=[-14,-11,-9.17,-8.41,-6.25,-5.06,-3.92,-2.112,-1.152,0,.868,2.477,4.56,5.141,6.39,8.172,9.836,12,14];
  const ys=[-4,2.04,5.19,8.34,11.49,14.33,16.26,17.49,19.77,22.17,24.6,27.44,30.49,34.39];
  function point(i,j){
    const x=xs[i],y=ys[j],k=31*i+5*j;
    if(abs(x)<5.1&&y<=17.49)return [x,y,0];
    if((i===3||i===4)&&y<=11.49)return [x+(i===3?-.098:.101)+.102*jitter(k),y,.392];
    const side=(abs(x)-6)/8;
    const h=y<=16.26?max(0,side):1;
    const a=(y>22?-(y-22)*.334:0);
    return [x+h*.214*jitter(k),y+h*.731*jitter(k+4),.361+a+h*(1.566+.884*jitter(i)+.601*jitter(k+3))];
  }
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){
    const inside=abs(xs[i])<5.1&&ys[j]<17.49;
    let color=inside?0xb7a28b:tint(i%3===2?0x948a7f:0xb5a695,.916+.101*jitter(i*4)+.055*jitter(i+j));
    let tex=fracture(31*i+j,j%2===0);
    if(i===3&&j>=1&&j<=3){
      tex=patch(154,4+48*(3-j),42,48);
      color=0xb29f8b;
    }
    m.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color,TEX.arch,tex);
  }
  inscription(m);
  const contour=[[-5.1,7.6],[-4.871,10.591],[-4.424,12.62],[-3.511,13.82],
    [-3.193,15.061],[-2.511,15.541],[-2.111,16.128],[-1.324,16.521],
    [-.87,16.983],[.438,17.291],[1.12,17.139],[1.765,16.85],[2.495,16.194],
    [3.167,15.638],[3.845,14.783],[4.446,13.898],[4.934,12.571],[5.045,10.698],[5.463,8.868]];
  const rim=contour.map(([x,y],i)=>{
    const u=x*.078,v=(y-9)*.098,d=.222+.134*jitter(i);
    return [[x,y,.022],[x+u*.6,y+v*d,.33+d],[x+u*.49,y+v*.676,1.086+d],
      [x+u*1.96,y+v*2.56,1.324+.548*jitter(i+6)],[x+2.86*u,y+v*3.37,.039]];
  });
  for(let i=1;i<rim.length;i++){
    for(let j=1;j<rim[i].length;j++){
      const a=rim[i-1],b=rim[i],c=[0,0x867562,0x736459,0xa79683,0xb2a594][j];
      m.face(a[j-1],b[j-1],b[j],a[j],tint(c,1+.154*jitter(i)),TEX.arch,fracture(i+j,true));
    }
  }
  m.rect(0,-6.138,25.9,15.484,34.39);
  // Back mass, with a sloping crown meeting the high valley floor.
  crag(m,0,-13.89,[[-3,0,0,22,11.97],[14,-1,0,19.2,10.01],[26,1,.03,19.91,10.95],
    [33,-.48,0,18.93,11.68],[37,-1,-1,17.68,11.74],[39,-2,-2,13.48,8.4]],0xa8a396,8.541,2,17);
  for(const s of pair){
    crag(m,17.56*s,-3.84,[[-4,0,0,9,9],[2,s*.35,.6,8.1,9.47],[8,.2,.1,7.7,8.57],
      [18.35,0,-.42,7.832,8.3],[25.6,-.978*s,-1.3,8.7,7.366],[31,-.92*s,-2.694,7.095,6.36],
      [34.41,-1.45*s,-4,4.781,4.988]],s===1?0xa1907f:0x9a9287,32.14*s,1,17);
    crag(m,s*24.6,-2.1,[[-6,0,0,8.972,11.92],[4,.51,0,8.061,10.391],
      [9.6,.26,1,7.84,9.33],[18,.241,-1,7.566,9.201],[23,.3,-2.431,6.536,7.541],
      [29,s,-2.93,4.44,5.45]],s===1?0xb0977a:0x989285,2.676*s,1,17);
  }
  if(!m.near)return;
  for(let j=0;j<8;j++){
    const s=j%2?1:-1,p=Math.floor(j/2);
    const x=s*(12.71+2.952*p),z=2.82+.41*p,h=11.31+4.371*jitter(j);
    crag(m,x,z,[[-1,0,0,3.46,4.755],[1.154,.111,.35,3.231,4.6],[h*.56,.81*s,-1,2.87,3.85],
      [h,.48*s,-1.362,1.91,2.35],[h+1.12,.18*s,-1.911,.898,1.58]],j%3?0xab9f8d:0x999286,12.78+j,1,11);
  }
}

// Narrow courses are chipped out of a backing wall, rather than painted
// onto the ruin. Each block has a different exposed front and chamfer.
function masonry(m,x,z,w,y,t,rows) {
  const h=(t-y)/rows;
  for(let j=0;j<rows;j++){
    let u=x-w/2,k=0;
    while(u<x+w/2-.05){
      const q=41*j+13*k+x+z;
      const b=min(x+w/2,u+h*(2.19+1.044*jitter(q)));
      const d=b+.213>=x+w/2?x+w/2:b;
      const a=y+j*h+.009,c=a+h-.028,e=z+.128+.064*jitter(q+1);
      const f=min((d-u)*.166,.089);
      const ring=[[u+.03,a+f],[u+f,a],[d-1.341*f,a],[d-.018,a+1.083*f],
        [d-.018,c-f],[d-f,c],[u+1.377*f,c],[u+.02,c-.76*f]];
      const color=tint(k%3===1?0xbcb4a2:0xaaa08b,1+.148*jitter(q));
      const center=[(u+d)/2,(a+c)/2,e+.029];
      for(let i=0;i<8;i++){
        const v=ring[i],r=ring[(i+1)%8];
        const p=(v,h)=>[v[0],v[1],h];
        m.tri(p(v,e),p(r,e),center,color,TEX.arch,smooth);
        m.face(p(r,e),p(v,e),p(v,z-.022),p(r,z-.022),tint(color,.693));
      }
      u=d;k++;
    }
  }
}

function lotusLamp(m,x,z,y) {
  m.frame(x,z,0,()=>{
    const slab=(w,d,h,t,c)=>m.box(0,0,w,d,y+h,y+t,c);
    slab(1.265,1.17,0,.223,0x827d71);
    slab(1.106,1.038,.223,.377,0x948f81);
    m.ring(0,0,.394,.394,y+.377,.389,.39,y+.465,dark,8);
    m.ring(0,0,.387,.387,y+.465,.291,.291,y+.566,rock,8,null);
    m.ring(0,0,.291,.291,y+.566,.278,.278,y+1.366,0xaaa698,8);
    m.ring(0,0,.279,.279,y+1.366,.378,.378,y+1.491,dark,8,null);
    m.ring(0,0,.373,.373,y+1.494,.532,.532,y+1.565,rock,8);
    slab(1.041,1.041,1.565,1.648,0x8b887b);
    slab(1.173,1.173,1.648,1.827,0xaaa28f);
    for(const u of pair)for(const v of pair){
      m.box(.422*u,.422*v,.187,.187,y+1.828,y+2.482,0x969487);
      if(m.near)for(const h of [1.827,2.417])m.box(.422*u,.422*v,.21,.21,y+h,y+h+.059,dark);
    }
    slab(1.251,1.251,2.475,2.574,0x77756b);
    const n=m.near?8:2;
    for(let j=0;j<4;j++)m.frame(0,0,j*PI/2,()=>{
      const points=range(n+1).map(i=>{
        const u=2*i/n-1,lift=.108*u**4;
        return [[u*.61,y+2.527,.61],[u*.792,y+2.608+.39*lift,.792],
          [u*.837,y+2.712+lift,.837],[u*.651,y+2.759+lift*.825,.651],[u*.228,y+2.93,.228]];
      });
      for(let i=1;i<=n;i++)for(let k=1;k<=4;k++){
        const a=points[i-1],b=points[i];
        m.face(a[k-1],b[k-1],b[k],a[k],tint([0,dark,0x79796d,0xa5a596,0xaba998][k],1+.087*jitter(j+i)),TEX.arch,smooth);
      }
    });
    slab(.456,.456,2.873,2.935,0x89897d);
    const profile=[[2.935,.163],[3.044,.191],[3.156,.15],[3.211,.111],[3.255,.152],[3.302,.103],[3.373,.116],[3.495,.039]];
    for(let i=1;i<profile.length;i++){
      const [a,u]=profile[i-1],[b,v]=profile[i];
      m.ring(0,0,u,u,y+a,v,v,y+b,i%3?0x827f71:0x76786a,m.near?10:6,i===profile.length-1?dark:null);
    }
    m.rect(0,0,1.265,1.17,y+2.415);
    for(let i=0;i<3;i++){
      m.box(.814,0,.417,.971-.279*i,y+.218*i,y+.218*(i+1),0x99958b);
      m.rect(.814,0,.417,.971-.279*i,y+.218*(i+1));
    }
  });
}


// A stone-dust surface broken up by jointed slabs and a scatter of chips.
function flagstones(m,x,z,w,d,y,n,k,color){
  if(!m.near)return;
  const u=w/n,v=d/k;
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
    const a=x-w/2+i*u+.022,b=z-d/2+j*v+.022,h=y+.021;
    const c=tint(color,.998+.044*jitter(i+24*j+d));
    m.face([a,h,b+v-.043],[a+u-.043,h,b+v-.043],[a+u-.043,h,b],[a,h,b],c,TEX.arch,smooth);
  }
}
function bankGrove(m,grove,palette=leaf,bankDrop=0){
  for(const [i,[x,z,y,h,count]] of grove.entries()){
    for(let j=0;j<(m.near?count:1);j++){
      const a=i*.637+j*2.381,r=j===0?0:3.729+.761*jitter(j);
      const u=x+r*cos(a),v=z+r*sin(a),k=i*14+j;
      tree(m,u,v,y,h*(1+.218*jitter(k)),k,k%3?palette:fir,1.611*jitter(21+k));
      if(m.near&&k%2)scrub(m,u,v,y-.24-bankDrop,2.42,k,palette);
    }
  }
}

// The approach runs obliquely over the ten-metre valley mesh. Match the
// separate heights at the cliff and river edges of the packed-earth trail.
function manphokWalk(m) {
  const rows=[[-24,.066,.068],[-19,.066,.066],[-13,.068,.067],[-7,.064,.057],[-3,.061,.041],
    [1,-.034,-.065],[6,-.112,-.193],[11,-.224,-.382],[15.1,-.394,-.527],[17.89,-.397,-.643],
    [21,-.537,-.779],[24,-.689,-.946]];
  const rim=rows.map(([x,a,b],i)=>[[x,a,19.093+.149*jitter(i)],[x,b,21.037+.131*jitter(3*i)]]);
  verge(m,rim.map(([a,b])=>[b,a]));
  for(let j=1;j<rim.length;j++){
    const [a,b]=rim[j-1],[u,v]=rim[j];
    m.face(b,v,u,a,tint(0xc3ad8e,.977+.057*jitter(j)),TEX.arch,smooth);
    if(!m.near)continue;
    for(let k=0;k<12;k++){
      const t=.51+.422*jitter(37*j+k),s=.5+.443*jitter(31*k-j);
      const [x,y,z]=mix(mix(a,u,t),mix(b,v,t),s);
      m.tri([x-.075,y+.026,z],[x,y+.026,z+.077],[x+.133,y+.022,z-.045],k%2?0xcebfac:0x92876e);
    }
  }
  // Short rails leave an opening down to the river opposite the steps.
  m.frame(-16.32,22.082,-PI/2,()=>guard(m,0,0,13.77,-.092,-.083,0x845948));
  m.frame(14.721,21.917,-PI/2,()=>guard(m,0,0,15.479,-.343,-1.041,0x795447));
  if(!m.near)return;
  for(let j=0;j<11;j++){
    const x=9.334+j*1.241;
    boulder(m,x,23.796+.403*jitter(j),-.762-.049*x,1.146,.989,.786,0x918468);
    if(j%2)scrub(m,x,24.23,-1.1-.037*x,1.208,j,leaf);
  }
}

export function myogilsang(m) {
  recess(m);
  carving(m);
  manphokWalk(m);
  // Relief base and the retaining wall of the lower forecourt.
  platform(m,0,7.8,22.8,16.8,-2.94,.94,0xb2a181);
  m.box(0,.92,20.3,2.23,.939,plinth,0x766d60);
  m.rect(0,.92,20.3,2.23,plinth);
  if(m.near){
    masonry(m,0,2.034,20.295,.945,plinth,4);
    masonry(m,-9.235,16.184,4.32,0,.922,3);
    masonry(m,5.368,16.184,11.958,0,.922,3);
    flagstones(m,0,9.405,22.681,13.487,.94,8,5,0xb59e7e);
  }
  flight(m,-3.84,16.2,5.523,.04,.94,5,2.717,0,[]);
  for(const s of pair){
    for(let j=0;j<5;j++){
      const y=.94-.18*j;
      m.box(-3.84+s*2.744,16.48+j*.543,.288,.545,-.23,y+.17,rock);
    }
    m.rect(-3.84+s*2.744,17.564,.288,2.715,1.124);
  }
  lotusLamp(m,0,7.568,.94);
  if(m.near){
    // A low stone marker at the left of the lamp and a separate post.
    m.frame(-5.83,8.913,17*DEG,()=>{
      m.box(0,0,1.878,.762,.94,1.123,dark);
      m.box(0,0,1.496,.342,1.123,2.265,0xc2b9aa);
      m.face([-.607,1.195,.194],[.607,1.195,.194],[.607,2.196,.194],[-.607,2.196,.194],0xf3ecdc,TEX.arch,patch(79,193,70,58));
      m.rect(0,0,1.878,.762,2.265);
    });
    waymark(m,9.377,8.67,.94,-33,[[2,-1],[3,-1]]);
    waymark(m,-8.7,21.7,.04,16,[[2,1],[3,-1]]);
  }
  stream(m,[[51,9,-1.01,2.91],[42,21,-1.627,4.524],[31,31,-1.947,4.53],
    [19,34,-2.037,4.737],[6,37,-2.147,4.673],[-7,40,-2.174,5.276],
    [-21,41,-2.215,4.674],[-34,37,-2.36,5.225],[-42,30,-2.431,4.836],
    [-49,18,-2.528,4.998],[-52,6,-2.641,4.388],[-55,-3,-2.69,3.162]],0x548d7e);

  // Pines cling to ledges above the alcove. Only flank trees project over
  // the court, keeping the small lantern and the principal sightline clear.
  for(const [i,[x,z,y,h,lean]] of [
    [-13.332,-2,32.41,7.673,-1.61],[-8.1,-.62,34.12,7.36,-2.36],[-3.681,-1.17,34.01,8.19,.68],
    [4.28,-.89,34.11,7.66,-.33],[9.48,-.82,33.28,6.64,.87],[15.487,-1.967,32.447,8.673,1.731],
    [-14.636,4.326,17.68,5.134,-1.41],[12.181,4.119,18.222,6.377,2.422]
  ].entries()){
    const radius=i<6?4.78:2.087;
    boulder(m,x,z,y-.973,radius,radius*1.012,1.276,0xaaa192,false);
    tree(m,x,z,y,h,i,fir,lean,true);
    if(m.near)scrub(m,x,z,y-.034,1.673,i);
  }
  bankGrove(m,[[-30,12,.12,14.44,5],[-21,14,.25,10.1,5],[-25,28.8,-1.35,8.3,5],[-17,29,-.469,8.428,4],
    [28,12,.09,11.7,5],[21,6,.1,9.32,4],[18,27,-.18,6.97,4],[34,5,2.85,13.128,4],
    [-4,53,-.678,10.231,4],[12,50,-1.363,11.716,3],[26,46,-.781,11.49,3]],leaf,1.344);
  if(!m.near)return;
  for(const s of pair){
    for(let j=0;j<7;j++){
      const x=s*(13.26+.701*jitter(j+s)),z=6+j*1.769;
      boulder(m,x,z,-.326,1.469,1.471,1.511,0xada38e);
      if(j%3!==2)scrub(m,x,z,.684,1.644,j,leaf);
    }
    for(let j=0;j<9;j++){
      const x=s*(9.76+5.64*jitter(j*5+s)),h=21.18+4.52*jitter(j+2*s);
      const d=abs(x)>10?2.68:1.046;
      boulder(m,x,d,h-.833,1.482,1.944,1.092,0x918878,false);
      scrub(m,x,d,h-.07,.771+.29*jitter(j+s),j,j%3?leaf:fir);
    }
  }
}


// Jangansa is a temple site today. Keep the grassy court open, with the
// standing stupa, scattered round column stones and the lower terrace.
function dressed(m,x,z,y,rings,c,n=8,start=PI/8,algae=0) {
  const p=(k,i)=>{
    const [h,r]=rings[k],a=start+TAU*i/n;
    return [x+r*cos(a),y+h,z+r*sin(a)];
  };
  for(let i=0;i<n;i++)for(let j=1;j<rings.length;j++){
    const color=tint(c,.973+.07*jitter(13*i+j));
    const tone=algae&&jitter(4*i-j)>.623?algae:color;
    m.face(p(j-1,i+1),p(j-1,i),p(j,i),p(j,i+1),tone,TEX.arch,smooth);
    if(j===rings.length-1)m.tri([x,y+rings[j][0],z],p(j,i+1),p(j,i),tone,TEX.arch,smooth);
  }
}

// Eight facets carry paired carved lotus leaves. The central vein projects
// beyond the folded edges, so the petal still reads in silhouette.
function lotusBand(m,y,h,r0,r1,c,leaves=2) {
  if(!m.near)return;
  for(let i=0;i<8;i++)m.frame(0,0,TAU*i/8,()=>{
    for(let j=0;j<leaves;j++){
      const k=2*(j+.5)/leaves-1;
      const petal=[[0,.391],[.29,.917],[.667,1],[1,.284]].map(([t,w],q)=>{
        const r=r0+(r1-r0)*t,d=r*cos(PI/8),u=r*sin(PI/8),z=d+.027;
        const p=s=>[u*(k+s*w/leaves),y+h*t,z+(s===0&&q!==3?.035:0)];
        return [p(-1),p(0),p(1)];
      });
      for(let k=1;k<petal.length;k++)for(let q=0;q<2;q++){
        const a=petal[k-1],b=petal[k];
        m.face(a[q],a[q+1],b[q+1],b[q],tint(c,q?.882:1.127),TEX.arch,smooth);
      }
    }
  });
}

function stoneStupa(m) {
  const base=.158;
  // The square basal slab is 1.69 m across. Dimensions above it were
  // scaled from the roughly 4 m height and the profile of the surviving cap.
  m.box(0,0,1.69,1.69,base,base+.108,0x686751);
  m.rect(0,0,1.69,1.69,base+4);
  dressed(m,0,0,base,[[.091,.728],[.16,.777],[.246,.761],[.309,.719],
    [.369,.691],[.465,.556],[.508,.434]],0x85836d,8,PI/8,0x6b714e);
  lotusBand(m,base+.457,-.196,.552,.743,0x969078);
  dressed(m,0,0,base,[[.499,.437],[.548,.399],[.86,.396],[.92,.416]],0xa2957a);
  dressed(m,0,0,base,[[.901,.42],[.957,.54],[1.027,.598],[1.148,.635],
    [1.197,.646],[1.321,.642],[1.353,.588]],0xad9979);
  lotusBand(m,base+.974,.174,.544,.622,0xbca781);
  if(m.near)for(let i=0;i<8;i++)m.frame(0,0,TAU*i/8,()=>{
    // The narrow upper register has a recessed panel in each face.
    // A worn pair of annular grooves below each upper panel.
    for(const s of pair)for(let j=0;j<9;j++){
      const p=(q,r)=>{
        const a=q*TAU/9;
        return [s*.114+r*.963*cos(a),base+1.071+r*.729*sin(a),.634+.023*sin(a)];
      };
      m.face(p(j,.108),p(j+1,.108),p(j+1,.068),p(j,.068),j<5?0xb6a681:0x88785b);
    }
    m.box(0,.597,.415,.033,base+1.186,base+1.291,0x8c7b63);
    m.box(0,.625,.357,.033,base+1.203,base+1.275,0xb8a586);
    for(const s of pair)m.box(s*.211,.608,.035,.054,base+1.171,base+1.311,0xc2ae86);
  });

  // Oblate body. A thin horizontal join runs round the worn stone.
  const egg=[[1.343,.397],[1.413,.482],[1.487,.515],[1.568,.54],[1.647,.546],
    [1.706,.538],[1.841,.523],[1.96,.477],[2.048,.409],[2.092,.343]];
  dressed(m,0,0,base,egg,0xc3a477,m.near?28:12,PI/8);
  if(m.near)dressed(m,0,0,base,[[1.614,.551],[1.644,.557]],0xa38968,28,PI/8);

  // A concave octagonal canopy, weathered ribs, chipped tips and dark
  // patches on the top facets. Each eave turns up at the corners.
  const eaves=[[.42,2.058,0],[.634,2.096,.031],[.802,2.174,.092],[.814,2.242,.123],
    [.716,2.284,.111],[.542,2.424,.076],[.44,2.622,.031],[.397,2.742,.012]];
  for(let j=0;j<8;j++)m.frame(0,0,j*TAU/8,()=>{
    const n=m.near?8:2;
    const point=(i,k)=>{
      const [r,y,h]=eaves[k],u=i/n*2-1;
      return [r*sin(PI/8)*u,base+y+h*u**4,r*cos(PI/8)];
    };
    for(let i=0;i<n;i++)for(let k=1;k<eaves.length;k++){
      const c=k<3?0x737263:k===3?0x85857a:k===4?0x979581:0xaaa38e;
      const lichen=k>3&&jitter(j*74+7*k+11*i)>.631;
      m.face(point(i,k-1),point(i+1,k-1),point(i+1,k),point(i,k),
        lichen?0x767963:tint(c,.975+.096*jitter(i+j*8)),TEX.arch,smooth);
    }
    if(m.near)for(let k=4;k<eaves.length;k++){
      m.beam(up(point(0,k-1),.014),up(point(0,k),.014),.061,0x938e7c,5);
    }
  });
  dressed(m,0,0,base,[[2.744,.411],[2.8,.405],[2.957,.334],[3.01,.317]],0x8e8d79);
  lotusBand(m,base+2.802,.174,.389,.31,0xaca687,1);
  const n=m.near?16:8;
  dressed(m,0,0,base,[[3.001,.343],[3.058,.337],[3.159,.32],[3.27,.288],
    [3.362,.237],[3.411,.206]],0x939280,n,0,0x777857);
  dressed(m,0,0,base,[[3.4,.211],[3.485,.237],[3.54,.231],[3.581,.176]],0x848370);
  lotusBand(m,base+3.431,.116,.231,.213,0xa29b83,1);
  dressed(m,0,0,base,[[3.576,.171],[3.614,.198],[3.671,.189],[3.713,.147],
    [3.788,.177],[3.864,.159],[3.933,.11],[3.995,.052]],0x797b69,8,PI/8,0x697052);
}


// A loose sand walk through the grassy field. Short, irregular verges
// and occasional stone chips keep it separate from the stone terraces.
function verge(m,edge){
  if(!m.near)return;
  // Roll the compacted earth down into the bank. The trail follows the
  // ten-metre height field closely but otherwise has paper-thin edges.
  const toe=edge.map(([a,b])=>[up(mix(a,b,-.092),-.227),up(mix(b,a,-.092),-.227)]);
  const side=(a,b,c,d)=>m.face(a,b,c,d,0x998266,TEX.arch,smooth);
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[u,v]=edge[i];
    const [p,q]=toe[i-1],[r,s]=toe[i];
    side(u,a,p,r);
    side(b,v,s,q);
    if(i===1)side(a,b,q,p);
    if(i===edge.length-1)side(v,u,r,s);
  }
}
function earthPath(m,nodes,w,y,c){
  const edge=nodes.map(([x,z],i)=>{
    const a=nodes[max(0,i-1)],b=nodes[min(nodes.length-1,i+1)];
    const t=Math.atan2(a[0]-b[0],b[1]-a[1]);
    return pair.map(s=>[x+w*s*cos(t)*(1+.115*jitter(i+s)),nodes[i][2]??y,z+w*s*sin(t)*(1+.115*jitter(i+s))]);
  });
  verge(m,edge);
  for(let i=1;i<edge.length;i++){
    const [a,b]=edge[i-1],[u,v]=edge[i];
    m.face(a,u,v,b,tint(c,1+.056*jitter(i)),TEX.arch,smooth);
    if(!m.near)continue;
    for(let j=0;j<18;j++){
      const t=.47+.426*jitter(i*31+j);
      const [x,h,z]=mix(mix(a,u,t),mix(b,v,t),.498+.447*jitter(i+17*j));
      m.tri([x-.064,h+.021,z],[x,h+.021,z+.057],[x+.137,h+.021,z-.049],tint(c,j%2?1.146:.662));
    }
  }
}
function wildflower(m,x,z,y,i,color) {
  const h=.423+.168*jitter(i+x),u=x+.14*jitter(i+z),v=z+.134*jitter(i+x);
  const p=[u,y+h,v];
  m.beam([x,y-.03,z],p,.037,0x557531,3);
  for(let j=0;j<5;j++){
    const a=j*TAU/5+i;
    const tip=t=>[u+.109*cos(t),y+h+.069,v+.109*sin(t)];
    m.tri(p,tip(a+.588),tip(a-.589),color);
  }
  m.tri([u-.031,y+h+.043,v],[u,y+h+.043,v+.049],[u+.051,y+h+.043,v-.029],0xf0c24b);
}
function meadow(m,x,z,y,n,k,r,flowers,scale=1) {
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const q=k*31+j;
    const a=2.431*j+k,d=r*Math.sqrt(j/n),u=x+d*cos(a),v=z+d*sin(a);
    for(let i=0;i<6;i++){
      const c=leaf[(i+j)%leaf.length],b=a+i*1.927;
      const h=(.328+.226*jitter(q*7+i))*scale,l=(.226+.094*jitter(q+i*3))*scale;
      const p=(s,t)=>[u+s*cos(b)-t*sin(b),y-.036,v+s*sin(b)+t*cos(b)];
      m.tri(p(.074,-.064),p(.077,.068),[u+l*cos(b),y+h,v+l*sin(b)],c);
      m.tri(p(.21,.045),p(.217,-.052),[u+1.7*l*cos(b),y+.581*h,v+1.7*l*sin(b)],tint(c,.793));
    }
    if(flowers&&j%3===1)wildflower(m,u,v,y,q,j%2?0xc794bf:0xf2ebcc);
  }
}

function firTree(m,x,z,y,h,k){
  m.beam([x,y-4.631,z],[x,y+h*.915,z],.028*h,oak,5);
  m.rect(x,z,.028*h,.028*h,y+h*.492);
  const n=m.near?9:4;
  for(let i=0;i<n;i++){
    const t=i/(n-1),r=.193*h*(1-.787*t),d=y+h*(.233+.677*t);
    const c=fir[(i+k)%4],a=k+i*1.571;
    if(!m.near){
      foliage(m,x,z,d,r,r*.89,h*.194,c,a);
      continue;
    }
    const cap=[x+.163*jitter(i),d+h*(.213-.104*t),z],base=[x,d-.032*h,z];
    // Irregular whorls of drooping branches with darker undersides.
    const rim=range(12).map(j=>{
      const l=a+TAU*j/12,u=r*((j%2?.613:1.124)+.151*jitter(a-j));
      const v=d-r*(j%2?-.261:.163)+.081*r*jitter(a+j);
      return [x+cos(l)*u,v,z+sin(l)*u];
    });
    for(let j=0;j<12;j++){
      const u=rim[j],v=rim[(j+1)%12];
      m.tri(v,u,cap,tint(c,(j%2?1.013:.87)+.174*jitter(j+i)),TEX.arch,smooth);
      m.tri(u,v,base,tint(c,.624+.087*jitter(j+k)));
      if(i<2&&j%4===0)m.beam(base,u,.077,oak,3);
    }
  }
}
function remains(m) {
  // The body sits on a square basal stone, inside a more recent low verge.
  m.frame(10.4,-4.8,-11*DEG,()=>{
    platform(m,0,0,5.18,5.04,-.53,.158,0x86924f);
    stoneStupa(m);
    if(!m.near)return;
    for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
      const w=i%2?5.04:5.18,z=i%2?2.59:2.52;
      for(let j=0;j<6;j++){
        const a=w*(j-2.5)/6;
        m.box(a,z-.025,w/6-.016,.128,-.218,.17,tint(0x89816d,1+.156*jitter(i*8+j)));
      }
      m.face([-3.78,.003,3.8],[3.78,.003,3.8],[2.44,.003,2.44],[-2.44,.003,2.44],tint(0xc5af8b,1+.062*jitter(i)),TEX.arch,smooth);
      meadow(m,-2.14,2.126,.157,12,i,.286,false,.421);
    });
  });
  for(const [i,[x,z,r,h]] of [
    [-16.4,2.8,.861,.391],[-11.916,2.531,.732,.227],[-7.587,2.46,.764,.29],
    [-16.721,8.417,.779,.26],[-12.19,8.31,.775,.401],[-7.192,8.56,.743,.25],
    [-10.44,20.418,.846,.174],[7.146,22.172,.682,.286],[14.344,18.654,.784,.331]
  ].entries()){
    dressed(m,x,z,-.087,[[0,r],[.141,r*.976],[h+.054,.828*r],[h+.117,.678*r]],
      0x827e6d,m.near?13:7,.38*i,0x687347);
    m.block(range(8).map(j=>[x+.884*r*cos(j*PI/4),z+.884*r*sin(j*PI/4)]),h+.03);
    meadow(m,x+.709,z+.426,-.026,14,14+i,1.51,true);
  }
  if(!m.near)return;
  // The few worn stringers and curved tile fragments barely project
  // through the weeds. No walls or intact halls are inferred from them.
  for(const s of pair)m.frame(-11.766+s*1.47,12.37,(s*2.813+1.482)*DEG,()=>{
    m.box(0,0,.46,2.451,-.246,.129,0x878473);
    m.box(0,-.588,.417,1.184,.108,.27,0x918c79);
    m.rect(0,0,.46,2.451,.27);
    m.face([-.202,.132,1.216],[.202,.132,1.216],[.202,.27,0],[-.202,.27,0],rock);
  });
  for(let i=0;i<25;i++){
    const x=-12+4.784*jitter(i),z=6.155+5.473*jitter(i+7);
    m.frame(x,z,i*2.467,()=>{
      for(let j=0;j<4;j++){
        const p=(i,z)=>[(i-2)*.063,.04+.019*(i-2)**2,z];
        m.face(p(j,.142),p(j+1,.142),p(j+1,-.144),p(j,-.144),i%3?0x58564c:0x986041);
      }
    });
  }
}


function manchon(m) {
  // OSM w589959602. The abutment centres meet the two surviving footways
  // at [1.16,117.42] and [31.92,129.97] in this frame.
  const yaw=-67.804668,length=33.22168;
  crossing(m,16.54,123.695,-3.3,length,3.416,yaw,true);
  m.frame(16.54,123.695,yaw*DEG,()=>{
    platform(m,0,length/2+1.28,5.272,2.56,-6.981,-3.3,0xb6ad99);
  });
  stream(m,[[41.637,84.474,-5.843,4.586],[35.493,96.674,-6.112,5.639],
    [30.045,107.41,-6.379,5.963],[25.122,117.123,-6.533,6.417],[21.13,125.06,-6.659,6.43],
    [16.107,134.899,-6.726,6.628],[10.638,145.71,-6.775,5.945],
    [6.55,153.87,-6.93,5.11],[1.169,165.666,-7.01,4.477]],0x4e8977);
  waymark(m,35.889,130.821,-3.39,37,[[4,-1],[5,-1]]);
  waymark(m,-2.699,119.084,-3.39,-52,[[4,1],[5,1]]);
  for(const [i,[x,z,y,w,d,h]] of [
    [11.65,112.7,-5.756,2.439,2.148,1.932],[15.823,105.149,-4.895,2.665,3.41,1.977],
    [8.231,125.67,-5.121,2.89,2.441,1.721],[5.267,133.462,-5.919,2.691,2.712,1.987],
    [29.461,135.584,-6.225,1.966,2.134,1.716],[25.646,142.15,-6.49,2.812,2.99,1.878],
    [35.451,117.67,-5.336,3.639,3.624,2.974],[39.338,105.081,-4.376,4.813,3.618,2.861]
  ].entries()){
    boulder(m,x,z,y,w,d,h,i%2?0x9b988a:0xa8a28e);
    if(m.near)scrub(m,x-.63,z+.74,y+h-.58,1.68,i,leaf);
  }
}

export function jangansa(m) {
  remains(m);
  manchon(m);
  // Restored access through the remnant retaining terrace. The adjacent
  // through-route from Manchon Bridge to the north remains unaltered.
  platform(m,-5,29.5,6.291,11,-5.12,0,0xb69f81);
  flagstones(m,-5,29.5,6.17,10.897,0,5,9,0xbbad8d);
  flight(m,-5,35,3.88,-3.02,0,17,11.05,0,[]);
  platform(m,-5,55.717,4.096,19.334,-5.23,-3.02,0xb4a282);
  flagstones(m,-5,55.717,4.024,19.25,-3.02,3,14,0xb7a487);
  for(const s of pair){
    const x=-5+6.789*s;
    m.box(x,34.241,9.512,1.483,-4.713,.01,0x796f5e,TEX.stone,1.28,.48,0xa49b83);
    m.rect(x,34.241,9.512,1.483,.01);
    if(m.near){
      for(let j=0;j<3;j++){
        const a=x+(j-1)*3.154;
        m.face([a-1.566,-3.314,35.01],[a+1.566,-3.314,35.01],[a+1.566,.006,35.01],[a-1.566,.006,35.01],0xd0c6a9,TEX.arch,strata);
      }
      for(let i=0;i<7;i++){
        const z=35.58+i*1.666,y=-(z-35)*.273;
        boulder(m,-5+s*3.479,z,y-.927,1.31,1.1,.996,0x91846f);
        if(i%2)scrub(m,-5+s*4.19,z,y-.548,1.501,i);
      }
    }
  }
  waymark(m,-7.28,33.248,0,9,[[4,1],[5,-1]]);
  waymark(m,-4.195,88.342,-3.347,18,[[4,1],[5,-1]]);
  earthPath(m,[[-5,65.284,-3.136],[-4.843,69.27,-3.166],[-4.432,72.811,-3.198],
    [-3.368,77.542,-3.261],[-2.882,81.048,-3.283],[-2.617,84.732],[-2.077,89.852]],
    1.197,-3.33,0xbca882);
  earthPath(m,[[8.812,-1.407],[8.323,1.894],[6.45,5.312],[4.51,8.9],[1.851,14.116],
    [-.268,18.276],[-3.134,22.031],[-4.663,24.215,-.023]],1.319,-.013,0xc9af8a);

  // Small granite shoulders breaking through the forest beyond the field.
  crag(m,33,-73,[[2,0,0,14.8,15.1],[11.5,.06,-.5,13.4,12.68],[17,-1,-.714,12.45,10.71],
    [22.78,-1.94,-1.381,9.871,10.64],[28.2,-3.484,-3.01,7.66,8.39],[33.71,-4.41,-4.78,4.136,5.43]],
    0xb5ab99,8.284,1,17);
  crag(m,18.95,-66,[[4,0,0,11.816,9.847],[14,1.148,0,9.014,8.434],[21,.816,-1.248,8.114,7.845],
    [24.5,1.11,-2.519,5.14,6.97],[29.17,2.04,-3.45,3.176,4.411]],0xaaa18f,6.492,1,14);

  // Mature, irregular forest margins and a clear view down the grassy
  // meadow. The dark needles along the river remain separate from the ruin.
  bankGrove(m,[[-20,2,-.04,10.16,5],[-19,19,-.04,9.32,4],[-21,-14,.11,12.121,4],
    [-6,-16,-.04,9.21,4],[8,-19,-.04,10.34,4],[21,-12,-.04,11.22,5],
    [20,4,-.04,10.717,4],[23,22,-.04,11.138,4],[-17,42,-2.84,8.24,4],
    [5,54,-3.18,10.343,3],[-13,74,-3.35,8.484,4],[14.6,82,-3.38,10.886,3],
    [-12,110,-3.43,12.71,4],[3,137,-3.731,11.271,4],[42,110,-3.177,9.731,3],
    [29,150,-3.481,10.151,3]]);
  for(const [i,[x,z,y,h]] of [
    [-22,-7,0,16.5],[-13,-18,.04,22.4],[-3,-21,.58,20.263],[3.481,-18,.05,23.41],
    [12,-20,.2,18.832],[16.36,-16,.1,21.35],[24,-4,0,18.741],[25,9,0,17.673],
    [-22,28,0,18.651],[18.389,29,-.038,17.32],[17.833,50,-2.105,19.451],
    [7,-31,1.65,15.611],[17,-29,.931,14.473],[26,-37,2.09,15.917],[21.472,-36,2.84,16.891],
    [-15,66,-3.25,15.621],[-9,100,-3.316,19.342],[9.327,92,-3.333,16.841],
    [46.61,123,-2.182,17.992],[-10.948,121,-3.321,17.26]
  ].entries())firTree(m,x,z,y,h,i);

  if(!m.near)return;
  for(const s of pair)for(let i=0;i<7;i++){
    const x=-5+3.517*s,z=46.788+i*2.663;
    meadow(m,x,z,-3.147,11,i+9,1.038,true);
    if(i%2)scrub(m,x+s*.721,z,-3.177,.834,i,leaf);
  }
  // A mixed understorey behind the grass verge and a thinner band of
  // scattered thistles towards the old foundations.
  for(let j=0;j<25;j++){
    const x=1+19.711*jitter(j+6),z=-17.33+3.586*jitter(j-9);
    scrub(m,x,z,-.079,1.833+.732*jitter(2*j),j,j%3?leaf:fir);
  }
  for(let i=0;i<26;i++){
    const a=i*TAU/26+.044*jitter(i);
    if(a<1.548||a>2.638)meadow(m,10.4+6.831*cos(a),-4.8+6.813*sin(a),-.012,7,i,1.024,true);
  }
  for(let i=0;i<33;i++){
    const x=16.38*jitter(4*i),z=8.24+14*jitter(5*i);
    if(Math.hypot(x-10.4,z+4.8)<7.88||abs(x+z*.552-9.36)<3.128)continue;
    meadow(m,x,z,-.028,13,39+i,2.02,true);
  }
}
