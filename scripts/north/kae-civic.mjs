// Kaesong's gate, station square and Panmungwan. Footprints are from OSM.
// Namdaemun follows fig. 13 of UNESCO nomination 1278rev. The other
// elevations and the unseen faces of all three sites are interpretations.
import { PI, TAU, sin, cos, tint, mix, TEX } from './model-kit.mjs';

const sides=[-1,1], stone=0xb7b09f, ash=0x968f83, lime=0xe4dfd1, shade=0x514d43;
const chestnut=0x73392c, vermilion=0x863f33, wood=0x492d26, green=0x356357;
const slate=0x525358, pine=0x294937, bronze=0x534731, buff=0xcebeaa, steel=0x4a5654;
const art={
  ivy:[4,4,124,106], sign:[129,4,251,90], plaque:[129,95,251,130],
  beam:[4,112,124,133], eave:[4,138,124,156], rafters:[4,160,124,186],
  casting:[4,192,64,226], script:[4,229,64,250], window:[69,191,95,252], door:[100,191,126,252],
  name:[132,136,251,170], sash:[132,175,174,251], glass:[179,175,221,250],
  glazing:[134,196,171,248], transom:[134,178,171,192],
  frame:[226,176,252,207], relief:[226,211,252,236], lamp:[226,242,252,251],
  hedge:[4,8,124,41]
};
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function patch(m,a,b,c,d,key,color=0xffffff){
  const [l,t,r,h]=art[key];
  m.face(a,b,c,d,color,TEX.clock,[uv(l,h),uv(r,h),uv(r,t),uv(l,t)]);
}
function panel(m,x,z,w,y,h,key,col){
  const a=x-w/2,b=x+w/2;
  patch(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],key,col);
}
function bottom([x,y,z],dy){return [x,y-dy,z];}
function walk(m,x,z,w,d,y,low=-.32,col=stone){
  m.box(x,z,w,d,low,y,ash,m.near?TEX.stone:0,1.05,.42,col);
  m.tread(x,z,w,d,y);
}
function paving(m,x,z,w,d,y,col){
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  m.wall([a,y,e],[b,y,e],[a,y,c],[b,y,c],col,TEX.paving,w/.74,d/.56);
}
// The outer end of each stair lies towards +Z.
function steps(m,x,z,w,d,low,high,n){
  if(!m.near){
    m.face([x-w/2,low,z+d],[x+w/2,low,z+d],[x+w/2,high,z],[x-w/2,high,z],stone);
    return;
  }
  for(let i=0;i<n;i++){
    const y=high-i*(high-low)/n;
    const u=z+i*d/n,v=u+d/n,a=x-w/2,b=x+w/2,h=y-(high-low)/n;
    m.face([a,y,u],[b,y,u],[b,y,v-.048],[a,y,v-.048],tint(stone,i%2?.98:1.02));
    m.face([a,y,v-.048],[b,y,v-.048],[b,y-.033,v],[a,y-.033,v],buff);
    m.face([a,h,v],[b,h,v],[b,y-.033,v],[a,y-.033,v],ash);
    for(const x0 of [a,b])m.face([x0,low-.08,u],[x0,low-.08,v],[x0,y-.033,v],[x0,y,u],ash);
    m.tread(x,(u+v)*.5,w,d/n,y);
  }
}
function crown(m,x,z,y,r,h,col,seed){
  const n=m.near?7:5;
  function p(i,j){
    i%=n;
    const a=i*TAU/n+seed, R=r*[.63,1,.79,.23][j]*(.95+.095*sin(seed+i*17));
    return [x+R*cos(a),y+h*([0,.28,.67,.95][j]+.055*cos(i*5+seed+j)),z+R*sin(a)];
  }
  for(let i=0;i<n;i++){
    for(let j=0;j<3;j++)m.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),
      tint(col,.73+.162*j+.1*cos(seed+i*19+j)));
    m.tri(p(i,3),p(i+1,3),[x,y+h,z],tint(col,1.2));
  }
}
function clipped(m,x,z,y,r,h,k){
  m.disc(x,z,r*.118,y-.47,y+.34*h,0x64533f,5);
  crown(m,x,z,y+.16*h,r,.84*h,k%3===0?0x395833:0x3f6239,k);
  if(h>2.4)m.rect(x,z,.3,.3,y+1.8);
}

// Curved rows end in individual tile caps. Eight centres correspond to
// the painted rafter ends in each strip of the eave.
function gateEaves(m,A,B,C,D){
  const length=Math.hypot(B[0]-A[0],B[2]-A[2]),ux=(B[0]-A[0])/length,uz=(B[2]-A[2])/length;
  const side=ux*(A[2]-D[2])-uz*(A[0]-D[0])>0?1:-1;
  const shift=([x,y,z],u,h,v=0)=>[x+ux*u-uz*v*side,y+h,z+uz*u+ux*v*side];
  for(let i=0;i<8;i++){
    const a=(i+.5)/8,l=mix(A,B,a),r=mix(l,mix(D,C,a),.422);
    const col=tint(0x575355,1+.087*cos(i*23+A[0]));
    const tip=shift(l,0,-.012,.054);
    const p=j=>shift(tip,.103*cos(j*PI/3),.092*sin(j*PI/3));
    for(let j=0;j<6;j++)
      m.tri(shift(tip,0,0,-.021),p(j),p(j+1),tint(col,j<3?1.148:.776));
    for(const s of sides){
      const j=s<0?3:0;
      m.face(p(j),shift(r,s*.085,.008),shift(r,0,.087),shift(tip,0,.082),tint(col,s<0?.956:1.121));
    }
  }
}
function endOrnaments(m,A,B){
  // Small dark ceramic figures and a cap rise over the white swept hip.
  for(let j=1;j<=3;j++){
    const p=mix(A,B,j*.137);
    const [x,y,z]=p;
    const dx=Math.sign(x),dz=Math.sign(z);
    const col=tint(0x403b37,.92+.08*j);
    m.ring(x,z,.093,.078,y+.123,.052,.065,y+.292,col,5,null);
    m.beam([x,y+.263,z],[x+dx*.079,y+.338,z+dz*.071],.085,col);
  }
}


// On the main Panmungwan roofs the blue-green roll tiles carry out past
// the light fascia. A narrow eased edge catches the light from the street.
function glazedEdge(m,A,B,C,D){
  const length=Math.hypot(B[0]-A[0],B[2]-A[2]);
  const dx=(B[0]-A[0])/length,dz=(B[2]-A[2])/length;
  const f=dx*(A[2]-D[2])-dz*(A[0]-D[0])>0?1:-1;
  const n=Math.round(length/.32);
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,[x,y,z]=mix(A,B,t);
    const p=(u,h)=>[x+u*dx-.063*dz*f,y+h,z+u*dz+.063*dx*f];
    const a=p(-.116,-.027),b=p(0,-.128),c=p(.116,-.027),d=p(0,.071);
    m.face(a,b,c,d,j%2?0x265550:0x284c4a);
    const v=bottom(mix([x,y,z],mix(D,C,t),.455),-.07);
    m.tri(a,d,v,0x49877e);
    m.tri(c,d,v,0x35675f);
  }
}
function glazedGable(m,f,Q,K){
  // Two pale returns frame a dark terra-cotta triangle in both dated views.
  const t=Q[1]+.035,h=K[1]-.116-t,w=Q[2]-.11;
  const p=(u,v,x)=>[f*(Math.abs(Q[0])+x),t+h*v,w*u];
  const a=p(-1,0,.183),b=p(1,0,.183),c=p(0,1,.183);
  const l=p(-.742,.122,.183),r=p(.742,.122,.183),k=p(0,.808,.183);
  m.face(a,b,r,l,0xe5e0d0);
  m.face(a,l,k,c,0xe5e0d0);
  m.face(b,c,k,r,0xd2d5cb);
  m.tri(p(-.79,.1,.152),p(.79,.1,.152),p(0,.88,.152),0x693b30);
  for(const s of sides){
    const u=s<0?a:b;
    m.beam(bottom(u,.023),bottom(c,-.054),.103,0x274945);
    for(let i=1;i<=8;i++){
      const v=mix(u,c,i/9);
      m.beam([v[0],v[1],v[2]],[v[0]+.171*f,v[1]-.041,v[2]],.089,0x56766c);
    }
  }
  m.beam([K[0],K[1]+.184,0],[K[0]+f*.291,K[1]+.474,0],.193,0x254742);
  m.beam([K[0]+f*.289,K[1]+.475,0],[K[0]+f*.398,K[1]+.298,0],.147,0x32574e);
}

// Concave roof slopes meet in four swept corner ridges. The gable starts
// at the shoulder. Its base closes exactly on the short roof underneath.
function paljak(m,w,d,y,h,civic=false,small=false){
  const a=w/2,b=d/2,stop=small?0:.54,cut=small?0:Math.min(a*.46,b*.5);
  const lift=small?.11:Math.min(.84,h*.26), thick=small?.19:.32;
  const hall=!small&&!civic, glazed=civic&&y>9;
  const field=civic?0x43766e:slate, cap=civic?0x264d49:0x353234;
  const span=t=>a-cut*(stop?Math.min(t/stop,1):1);
  const base=t=>y+h*t*(.34+.66*t);
  const curl=(u,t)=>lift*u**4*(1-t*.69);
  const p=(f,u,t)=>[span(t)*u,base(t)+curl(u,t),f*b*(1-t)];
  const end=(f,u,t)=>[f*span(t),base(t)+curl(1,t)*(u**4+(1-u**4)*t/stop),u*b*(1-t)];
  const rows=small?[0,.44,1]:m.near?[0,.27,stop,.79,1]:[0,stop,1];
  const n=small?2:m.near?Math.ceil(w/6)*2:civic?2:4;
  function skin(P,f,L,R,t,v,j){
    const A=P(f,L,t),B=P(f,R,t),C=P(f,R,v),D=P(f,L,v);
    if(m.near){
      const k=Math.min(1,Math.hypot(A[0]-B[0],A[2]-B[2])/(small?2.25:2.55));
      m.face(A,B,C,D,tint(field,1+t*.116),TEX.tile,[[0,0],[k,0],[k,1],[0,1]]);
    }else m.face(A,B,C,D,tint(field,1+t*.09));
    if(m.near&&hall){
      const u=bottom(A,thick),v=bottom(B,thick),r=bottom(C,thick),q=bottom(D,thick);
      if(j===1)patch(m,u,v,r,q,'rafters',0xd0bea4);
      else m.face(u,v,r,q,tint(0x734933,.91+.081*cos(12*R+8*t)));
    }
    if(j!==1)return;
    const U=bottom(A,thick),V=bottom(B,thick);
    if(!m.near){
      if(!civic)m.face(U,V,B,A,wood);
      return;
    }
    if(glazed)glazedEdge(m,A,B,C,D);
    if(civic)m.face(U,V,B,A,lime);
    else patch(m,U,V,B,A,'eave');
    const lower=q=>[q[0],y-thick-.15,q[2]];
    if(hall)gateEaves(m,A,B,C,D);
    else patch(m,U,V,lower(C),lower(D),'rafters',civic?0xc3ccc3:0xffffff);
    m.beam(bottom(A,thick*.72),bottom(B,thick*.72),small?.064:.096,civic?cap:wood);
  }
  function crest(A,B,width,q){
    m.face(A,B,bottom(B,-q),bottom(A,-q),civic&&!glazed?0x8ca69a:lime);
    m.beam(bottom(A,-q),bottom(B,-q),width,cap);
  }
  for(const f of sides){
    for(let j=1;j<rows.length;j++){
      const t=rows[j-1],v=rows[j];
      for(let i=0;i<n;i++)skin(p,f,2*i/n-1,2*(i+1)/n-1,t,v,j);
      if(t<stop)for(let i=0;i<(m.near?6:2);i++){
        const count=m.near?6:2;
        skin(end,f,2*i/count-1,2*(i+1)/count-1,t,v,j);
      }
      for(const s of sides){
        const A=p(s,f,t),B=p(s,f,v);
        if(t>=stop){
          const K=p(s,f,stop),M=[K[0],K[1],0];
          m.tri(A,B,M,civic?0x834f40:chestnut);
          if(m.near)m.beam(bottom(A,.14),bottom(B,.14),small?.116:.215,civic?lime:wood);
        }
        if(!m.near)continue;
        crest(A,B,small?.12:.168,small?.14:t<stop?(hall?.173:glazed?.204:.085):glazed?.221:civic?.14:.32);
        if(hall&&t===0)endOrnaments(m,A,p(s,f,stop));
      }
    }
    if(!m.near)continue;
    const Q=p(1,f,stop),K=p(1,f,1);
    m.beam(Q,p(-1,f,stop),small?.13:.225,civic?lime:wood);
    if(glazed)glazedGable(m,f,Q,K);
    if(!small){
      const count=hall?7:4;
      for(let i=1-count;i<count;i++){
        const r=Math.abs(i)/count;
        m.beam([Q[0],Q[1],i*Q[2]/count],[Q[0],K[1]-(K[1]-Q[1])*r**.78,i*Q[2]/count],
          i?.085:.146,civic?0x744238:0x5d3024);
      }
      for(const s of sides){
        const [x,u,z]=p(s,f,0);
        m.beam([x,u,z],[x+f*.09,u+.37,z+.04*s],.135,cap);
      }
    }
    const v=small?.26:civic?.45:.79;
    if(!glazed)m.beam(bottom(K,-v*.74),[K[0]+f*.16,K[1]+v,0],small?.13:.227,cap);
  }
  for(let i=0;i<n;i++){
    const A=p(1,2*i/n-1,1),B=p(1,2*(i+1)/n-1,1),r=small?.16:civic?.23:.56;
    if(m.near)crest(A,B,small?.17:.238,r);
    else m.face(A,B,bottom(B,-r),bottom(A,-r),civic?pine:lime);
  }
  if(m.near){
    if(hall){
      // Inner boards remain visible above the purlins through the open hall.
      for(const f of sides)for(let i=1;i<24;i++){
        const u=i/12-1;
        for(let j=2;j<rows.length;j++){
          const a=bottom(p(f,u,rows[j-1]),.354),b=bottom(p(f,u,rows[j]),.354);
          m.beam(a,b,i%3?.094:.132,i%3?0x4e3326:0x30584c);
        }
      }
      return;
    }
    const u=span(rows[1]),v=b*(1-rows[1]),t=y-thick-.15;
    m.face([-u,t,v],[u,t,v],[u,t,-v],[-u,t,-v],civic?0x8b7964:wood);
  }
}

// UNESCO 1278rev, fig. 13. The central timber floor sits a few steps
// above the side bays. The bell hangs in the western bay.
const deck=3.928, half=11.397, stairRun=4.071, gateDepth=5.46;
function gateFloor(m,r,soffit) {
  const x=2.699, z=-.0265, w=2*x, depth=8.225, y=deck+.618;
  // The raised middle ends at the column axes. Both narrow aprons
  // outside it remain level with the stone landings beside the stairs.
  m.loft(0,z,2*r+.06,depth,y,soffit);
  for(const s of sides){
    const v=z+s*depth/2,end=s*gateDepth;
    m.loft(0,(v+end)/2,2*r+.06,Math.abs(end-v)+.038,deck,soffit);
    m.tread(s*(r+x)/2,z,x-r,depth,y);
  }
  m.box(0,z,w,depth,deck+.39,m.near?y-.048:y,wood);
  for(const s of sides) {
    // The short stone steps on each side line up with the doors.
    for(let i=0;i<2;i++) {
      const u=s*(x+.134+.268*i), k=deck+.206*(2-i);
      m.box(u,0,.268,1.39,deck-.02,m.near?k-.05:k,stone);
      if(m.near)m.box(u+s*.013,0,.292,1.46,k-.054,k,buff);
      m.tread(u,0,.268,1.39,k);
    }
    if(!m.near)continue;
    m.box(s*x,z,.168,depth+.02,deck+.378,y,chestnut);
    m.box(0,z+s*(depth/2-.048),w-.14,.12,deck+.378,y,chestnut);
    for(let i=-3;i<=3;i++) {
      const v=z+i*1.25;
      m.box(s*(x-.123),v,.269,.2,deck,deck+.406,wood);
      m.box(s*(x+.071),v,.099,.121,deck+.496,deck+.574,buff);
    }
  }
  if(!m.near)return;
  // Eleven rows of boards set between the transverse timbers.
  const l=(depth-.22)/11, width=(w-.2)/17;
  for(let i=0;i<11;i++) {
    const v=z+(i-5.5)*l;
    for(let j=0;j<17;j++) {
      const a=(j-8.5)*width+.015,b=a+width-.022;
      const col=tint(0x946c4a,.94+.086*cos(i*9+j*13));
      m.face([a,y,v+l-.053],[b,y,v+l-.053],[b,y,v+.048],[a,y,v+.048],col);
    }
    if(i)m.box(0,v,w-.18,.09,y-.043,y,0x6e4733);
  }
}

// AKS E0001646 describes drainage at all four corners of the stone base.
function scupper(m,x,z,y) {
  m.box(x,z,.412,.688,y-.254,y-.146,stone);
  m.box(x,z+.092,.172,.492,y-.145,y-.114,shade);
  for(const s of sides)m.box(x+.154*s,z,.115,.677,y-.151,y-.034,buff);
}

function gateFlight(m) {
  const w=1.87,n=19,r=w/2,d=stairRun/n,h=deck/n;
  if(!m.near)return steps(m,0,0,w,stairRun,0,deck,n);
  for(let i=0;i<n;i++){
    // Chamfer the nosing into the front of the riser, with one top plane.
    const y=deck-i*h,z=i*d,b=z+d,a=b-.046;
    m.face([-r,y,z],[r,y,z],[r,y,a],[-r,y,a],tint(stone,i%2?.972:1.036));
    m.face([-r,y,a],[r,y,a],[r,y-.044,b],[-r,y-.044,b],buff);
    m.face([-r,y-.044,b],[r,y-.044,b],[r,y-h,b],[-r,y-h,b],ash);
    m.tread(0,(z+b)/2,w,d,y);
    for(const x of [-r,r]){
      m.face([x,-.21,z],[x,-.21,b],[x,y-.044,b],[x,y,a],ash);
      m.tri([x,-.21,z],[x,y,a],[x,y,z],stone);
    }
  }
}

// The lighter cut faces sit just proud of the mortar joints. The central
// keystone spans the crown and the courses turn through the full tunnel.
const arcSteps=26, ivyDepth=.136;
const leafRadius=(j,A,s)=>A-.208-.136*sin(j*1.58+s);
function vault(m,Y,R,A) {
  const n=m.near?arcSteps:9, arc=(i,r,z)=>[r*cos(i*PI/n),Y+r*sin(i*PI/n),z];
  const top=(x,z)=>[x,deck,z];
  for(let i=0;i<n;i++){
    const l=arc(i,R,gateDepth),u=arc(i+1,R,gateDepth);
    const v=arc(i+1,R,-gateDepth),r=arc(i,R,-gateDepth);
    m.face(l,r,v,u,m.near?0x514940:0x716a5f);
    if(m.near) {
      const j=Math.floor(i/2);
      const cuts=[-gateDepth];
      for(let k=1;k<9;k++)cuts.push(-gateDepth+(2*gateDepth/9)*(k+.36*(j%2-.5)+.099*sin(12*j+k*7)));
      cuts.push(gateDepth);
      const a=i+.029*(1-i%2),b=i+1-.029*(i%2);
      for(let k=1;k<cuts.length;k++){
        const z=cuts[k-1]+.018,w=cuts[k]-.018;
        const q=R-.032;
        const col=tint(0x847a6b,.836+.076*sin(j*11+k*4)+.221*Math.abs(k-5)/4);
        m.face(arc(a,q,z),arc(b,q,z),arc(b,q,w),arc(a,q,w),col);
      }
    }
    for(const s of sides){
      const z=s*gateDepth,p=arc(i,R,z),q=arc(i+1,R,z),t=arc(i,A,z),u=arc(i+1,A,z);
      m.face(p,q,u,t,m.near?0x62574a:0x908675);
      const corners=[t,u,top(u[0],z),top(t[0],z)];
      m.face(...corners,ash,m.near?TEX.stone:0,corners.map(([x,y])=>[(x+A)/8,(y+.35)/5.135]));
      if(m.near){
        const j=Math.floor(i/2),a=i+.038*(1-i%2),b=i+1-.038*(i%2);
        const k=j===6?.109:.066;
        const front=(x,r)=>arc(x,r,z+s*k);
        const c=tint(j===6?0xc4b49d:0xafa087,.949+.087*cos(j*13));
        const v=front(a,R+.052),w=front(b,R+.052),h=front(b,A-.021),g=front(a,A-.021);
        m.face(v,w,h,g,c);
        m.face(arc(a,R-.031,z),arc(b,R-.031,z),w,v,tint(c,.79));
        m.face(g,h,arc(b,A,z),arc(a,A,z),ash);
        if(!(i%2))m.face(arc(a,R-.031,z),v,g,arc(a,A,z),shade);
      }
      const ivyZ=z+s*ivyDepth;
      m.foliage(()=>{
        if(!m.near)m.face([t[0],t[1],ivyZ],[u[0],u[1],ivyZ],top(u[0],ivyZ),top(t[0],ivyZ),0x46512f);
        else{
          const end=j=>arc(j,leafRadius(j,A,s),ivyZ);
          ivy(m,[end(i),end(i+1),top(u[0],ivyZ),top(t[0],ivyZ)],
            x=>64+x*59/A,0xc2c6b0);
        }
      });
    }
  }
}

// Only green matter belongs in the seasonal range. Project a continuous
// crop of the leaf bed onto each bay, including the narrow arch segments.
function ivy(m,surface,uvX,col) {
  const coords=surface.map(([x,y])=>uv(uvX(x),4+26*(deck-y)));
  m.face(...surface,col,TEX.clock,coords);
}

// The foliage reaches further down one shoulder. Use asymmetric folds
// along the bottom edge, and let individual runners cross that edge.
function sideIvy(m,side,s,A,Y) {
  const length=half-A, count=48, seed=s*5.6+side*2.3;
  const x=i=>s*(A+length*i/count);
  const low=i=>{
    const u=i/count;
    const base=side*s>0 ? .81+.47*sin(u*6.6+.4) : 1.6+.21*cos(u*9.2);
    return Math.max(.28,base+.16*sin(i*.82+seed)+.076*sin(i*3.85)
      +.35*cos(i*.21+seed)+.05*sin(i*6.42));
  };
  // The first strip shares both edge positions with the arch.
  const edge=s*leafRadius(s<0?arcSteps:0,A,side);
  const bottom=i=>i
    ? [x(i),low(i),side*(gateDepth+.083+.024*sin(.52*i+seed))]
    : [edge,Y,side*(gateDepth+ivyDepth)];
  const top=i=>i
    ? [x(i),deck-.065,side*(gateDepth+.123+.037*cos(.49*i+seed))]
    : [x(0),deck,side*(gateDepth+ivyDepth)];
  m.foliage(()=>{
    for(let i=0;i<count;i++){
      const x0=x(i-i%16),a=bottom(i),b=bottom(i+1);
      ivy(m,[a,b,top(i+1),top(i)], v=>4+120*Math.max(0,(v-x0)*s*3/length),
        tint(0xcccdbd,.95+.083*sin(i*.47+seed)));
      // The tucked edge falls into shade where it touches the wall.
      const tip=mix(a,b,.46+.21*sin(i*4.64));
      tip[1]-=.067+.047*sin(i*7.59);
      tip[2]+=side*.046;
      m.tri(a,b,tip,0x384729);
      const [u,y,z]=mix(a,b,i%3?.28:.82),f=i%2?1:-1;
      const p=[u-.039,y+.032,z+side*.023],q=[u+.065,y+.047,z+side*.045];
      m.tri(p,q,[u+f*.043,y-.088-.052*cos(i*6.1),z+side*.053],
        i%2?0x425532:0x39462c);
    }
  });
  for(let i=1;i<count;i+=4) {
    const y=low(i),k=seed+i*4.27;
    runner(m,side,x(i)+.13*sin(k),Math.max(.18,y-.18-.26*(1+cos(k))),Math.min(deck-.13,y+.62),k,.115);
  }
}

// Short side shoots and an irregular leader emerge from a woody
// runner. Each joint remains attached to the wall in the winter view.
function runner(m,s,x,y,h,k,depth) {
  const point=t=>[x+.141*sin(k*4.48+t*4.71)+.07*cos(k*2.93+t*8.6),y+(h-y)*t,
    s*(gateDepth+depth+.02*sin(k+t*4)-.066*t*t)];
  function stem(a,b,w) {
    const edge=p=>[p[0]+w,p[1],p[2]+.013*s];
    m.face(a,b,edge(b),edge(a),0x514732);
  }
  const root=point(1),anchor=[x+.37*sin(k*6.7),deck-.04,s*(gateDepth+.021)];
  const mid=mix(anchor,root,.37+.25*sin(k));
  mid[0]+=.19*sin(k*12);
  stem(root,mid,.026);
  stem(mid,anchor,.033);
  for(let j=0;j<3;j++){
    const a=point(j/3),b=point((j+1)/3);
    stem(a,b,.022);
    if(j===1 || j===2 && sin(k)<0){
      const f=j===1?1:-1;
      const q=[a[0]+f*(.112+.132*cos(k*1.8)),a[1]-.06,s*(gateDepth+depth)];
      stem(a,q,.021);
      m.tri(q,[q[0]+.025,q[1],q[2]+.02*s],
        [q[0]+f*.12,q[1]-.11-.102*sin(k),q[2]-.04*s],0x584c38);
    }
    m.foliage(()=>{
      for(const f of sides){
        const phase=k*9.6+j*14.6+f;
        const w=.083+.032*cos(phase),l=.109+.042*sin(phase*2.72);
        const p=mix(a,b,f<0?.22:.63);
        const q=(u,v,z)=>[p[0]+w*f*u,p[1]+l*v,p[2]+s*z];
        const tip=q(.63+.34*sin(k),-.91,.051);
        const c=[0x415437,0x506537,0x384631,0x425330][Math.abs(Math.round(phase))%4];
        const lobe=q(1.12,.19,.026);
        m.tri(p,lobe,tip,c);
        m.tri(tip,q(-.19,-.41,.034),p,tint(c,.72));
      }
    });
  }
}

function archVines(m,s) {
  for(let i=-9;i<=9;i++) {
    const x=.286*i,k=5*i+s*1.38;
    const edge=.83+Math.sqrt(7.51-x*x);
    const h=Math.min(deck-.081,edge+.63);
    runner(m,s,x,edge-.092+.117*cos(k),h,k,.176);
  }
}
function baseGate(m){
  const Y=.777,R=2.532,A=R+.443;
  vault(m,Y,R,A);
  if(m.near)for(const s of sides)archVines(m,s);
  for(const s of sides){
    const x=s*(half+A)/2;
    // In the culture atlas, cell 10 contains only weathered stone.
    m.box(x,0,half-A,gateDepth*2,-.35,deck,m.near?0xa8a299:ash,m.near?TEX.ivy:0,1.05,.532,stone);
    if(m.near) {
      // Courses of dressed stone run from the springing to each portal.
      m.box(s*(R+.081),0,.321,gateDepth*2+.185,Y-.129,Y+.055,0xaa9981);
      m.box(s*(R+.116),0,.321,gateDepth*2+.024,.15,.291,ash);
      for(let k=0;k<9;k++) {
        const u=s*(3.24+k*.964);
        for(const f of sides)m.box(u,f*(gateDepth-.592),.922,.331,deck-.044,deck+.028,tint(stone,.93+.056*sin(k*15)));
      }
      m.frame(s*(half-.525),s*gateDepth,s>0?0:PI,()=>scupper(m,0,0,deck));
      m.frame(s*(half-.525),-s*gateDepth,s<0?0:PI,()=>scupper(m,0,0,deck));
    }
    m.wall([s*R,-.3,-gateDepth],[s*R,-.3,gateDepth],[s*R,Y,-gateDepth],[s*R,Y,gateDepth],
      0x968b77,m.near?TEX.stone:0,12,3);
    for(const z of [-gateDepth,gateDepth]){
      m.face([s*R,-.3,z],[s*A,-.3,z],[s*A,Y,z],[s*R,Y,z],0x968b77);
    }
    m.tread(s*(half+R)/2,0,half-R,gateDepth*2,deck);
    for(const side of sides){
      const z=side*gateDepth,face=z+side*.04;
      if(m.near)sideIvy(m,side,s,A,Y);
      else m.foliage(()=>{
        const y=side*s>0?.84:1.52;
        m.face([s*A,y,face],[s*half,y-.21,face],[s*half,3.8,face],[s*A,3.8,face],0x46522f);
      });
      m.box(s*(half+2.6)/2,z-side*.121,half-2.658,.231,deck-.079,deck+.49,ash,m.near?TEX.stone:0,.9,.245);
      m.box(s*(half+2.6)/2,z-side*.121,half-2.58,.287,deck+.448,deck+.58,stone);
      m.rect(s*(half+2.6)/2,z-side*.121,half-2.6,.254,deck+.78);
    }

    // Two side flights, stone cheeks and ivy on the triangular banks.
    m.frame(s*half,0,-s*PI/2,()=>{
      gateFlight(m);
      for(const f of sides){
        const q=f*1.074,back=f*gateDepth,front=f*5.73;
        const a=[q,deck,0],b=[q,-.07,stairRun],c=[front,-.07,stairRun],d=[back,deck,0];
        m.face(a,b,c,d,0x826f4e);
        m.foliage(()=>{
          if(m.near)patch(m,bottom(b,-.062),bottom(c,-.062),bottom(d,-.062),bottom(a,-.062),'ivy',0xbec991);
          else m.face(bottom(a,-.062),bottom(b,-.062),bottom(c,-.062),bottom(d,-.062),0x566730);
        });
        m.tri(d,c,[back,-.07,0],ash,m.near?TEX.stone:0);
        m.foliage(()=>{
          const face=back+.056*f;
          m.tri([face,deck,0],[front+.056*f,-.07,stairRun],[face,-.07,0],
            m.near?0xc6cfa7:0x465535,m.near?TEX.clock:0,[uv(6,7),uv(122,81),uv(6,91)]);
        });
        m.tri(a,b,[q,-.07,0],ash);
        m.block([[q,0],[back,0],[front,stairRun],[q,stairRun]],deck+.36);
        m.box(f*3.03,-.18,4.086,.274,deck-.046,deck+.49,ash,m.near?TEX.stone:0,.9,.245);
        m.box(f*3.013,-.18,4.095,.43,deck+.49,deck+.58,stone);
        m.rect(f*3.03,-.18,4.14,.38,deck+.73);
        if(!m.near)continue;
        m.beam([q,deck+.11,0],[q,.16,stairRun+.04],.213,stone);
        m.box(q,stairRun,.269,.29,-.15,.24,stone);
        for(let j=0;j<3;j++){
          const x=f*(1.86+j*1.46),dy=1.13+.53*sin(j*11+s+f);
          crown(m,x,stairRun*(1-dy/deck),dy-.45,.72,.97,0x505e2f,j);
        }
      }
    });
  }
  m.face([-A,deck,gateDepth],[A,deck,gateDepth],[A,deck,-gateDepth],[-A,deck,-gateDepth],stone);
  // Narrow stone caps leave both aprons outside the raised floor passable.
  for(const s of sides){
    m.box(0,s*5.339,5.346,.184,deck-.033,deck+.29,stone);
    m.box(0,s*5.339,5.427,.296,deck+.253,deck+.37,ash);
    m.rect(0,s*5.339,5.23,.266,deck+.706,deck-.1);
  }
  gateFloor(m,R,Y+R-.13);
}
function smallDoor(m,x){
  m.frame(x,0,x>0?-PI/2:PI/2,()=>{
    for(const s of sides){
      m.box(s*.96,0,.164,1.84,deck,6.31,lime);
      m.rect(s*.96,0,.21,1.96,6.34);
      for(const f of sides)m.box(s*.956,f*.85,.266,.241,deck-.061,6.44,chestnut);
      if(m.near){
        m.box(s*.953,0,.211,1.449,deck+.77,deck+.87,chestnut);
        m.box(s*.953,0,.214,1.449,deck+.1,deck+.21,wood);
        m.box(s*.827,-.21,.072,.89,deck+.08,6.15,chestnut);
        for(const y of [4.29,5.58,6.029]){
          m.box(s*.788,-.21,.055,.866,y,y+.069,wood);
          for(let i=0;i<3;i++){
            const v=i*.292-.495;
            m.face([s*.745,y+.01,v],[s*.745,y+.031,v+.031],
              [s*.745,y+.062,v],[s*.745,y+.039,v-.031],0x9e8c63);
          }
        }
        m.disc(s*.787,-.521,.039,4.84,5,0x8c754e,5);
        for(let j=0;j<3;j++)m.box(s*.836,-.542+j*.322,.157,.044,deck+.105,6.05,0x793f30);
        for(const h of [4.493,6.052])m.box(s*.997,0,.183,1.521,h,h+.097,vermilion);
      }
    }
    m.box(0,0,2.26,2,6.19,6.48,wood);
    if(m.near)for(const s of sides){
      panel(m,0,s*1.022,2.234,6.198,.263,'beam',0xd6bda1);
      m.box(s*.966,0,.261,1.652,6.121,6.434,chestnut);
      for(const j of [-1,0,1])m.box(j*.621,s*1.08,.068,.207,6.29,6.37,wood);
    }
    paljak(m,3.41,3.02,6.7,.605,false,true);
  });
}
// The lower edge of each arm steps back from the coloured end block.
function bracketArm(m,reach,half,y,col,cap){
  for(const f of sides){
    const p=(x,h,z)=>[x*f,y+h,z*half];
    const a=p(0,0,1),b=p(reach-.192,.026,1),c=p(reach+.023,.142,1),d=p(reach,.206,1),e=p(0,.159,1);
    const opposite=([x,h,z])=>[x,h,-z];
    const A=opposite(a),B=opposite(b),C=opposite(c),D=opposite(d),E=opposite(e);
    m.face(a,b,c,e,col);m.tri(c,d,e,col);
    m.face(A,B,C,E,col);m.tri(C,D,E,col);
    m.face(a,b,B,A,tint(col,.75));
    m.face(b,c,C,B,cap);m.face(c,d,D,C,cap);
    m.face(d,e,E,D,col);
  }
}

// The two exposed tie beams lift gently towards each column head.
function paintedTie(m,length,y,depth,col,decorated){
  const p=(u,s,h)=>[u*(length/2-.076),y+.061*u*u+h,s*depth*.5];
  for(let j=0;j<4;j++){
    const u=j/2-1,v=u+.5;
    const [x,t,r,b]=art.beam,l=x+(r-x)*j/4,w=x+(r-x)*(j+1)/4;
    for(const h of [0,decorated?.253:.119]){
      m.face(p(u,-1,h),p(v,-1,h),p(v,1,h),p(u,1,h),h?col:tint(col,.76));
    }
    for(const s of sides){
      const h=decorated?.253:.119;
      const a=p(u,s,0),c=p(v,s,0),d=p(v,s,h),e=p(u,s,h);
      if(decorated)m.face(a,c,d,e,0xdac7af,TEX.clock,[uv(l,b),uv(w,b),uv(w,t),uv(l,t)]);
      else m.face(a,c,d,e,col);
    }
  }
}

function pavilionColumn(m,x,z){
  m.rect(x,z,.57,.57,7.89);
  if(!m.near){m.box(x,z,.39,.39,deck,8.19,chestnut);return;}
  // A metre of stone under the spindle-shaped red shaft. Corner shafts
  // lean slightly into the hall and carry a marginally higher capital.
  const corner=Math.abs(x)>6&&z!==0, lean=corner?.064:0;
  const a=x-Math.sign(x)*lean,b=z-Math.sign(z)*lean;
  const y=deck+1,t=7.637+(corner?.046:0);
  m.box(x,z,.686,.686,deck-.051,deck+.135,ash);
  m.ring(x,z,.345,.345,deck+.135,.286,.286,y-.082,stone,8,null,PI/8);
  m.ring(x,z,.301,.301,y-.082,.272,.272,y,buff,8,stone,PI/8);
  const point=(j,r,h)=>[x+(a-x)*h+r*cos(j*PI/5),y+(t-y)*h,z+(b-z)*h+r*sin(j*PI/5)];
  const profile=[[.244,0],[.258,.309],[.238,.704],[.212,1]];
  for(let j=0;j<10;j++)for(let i=1;i<profile.length;i++){
    const k=profile[i-1],q=profile[i];
    m.face(point(j,...k),point(j+1,...k),point(j+1,...q),point(j,...q),
      tint(vermilion,.89+.027*i+.047*sin(j*17+x)));
  }
  m.box(a,b,.564,.564,t-.093,t+.147,wood);
  for(let i=0;i<3;i++){
    const y=t+.118+i*.216,q=.406+i*.164;
    m.frame(a,b,0,()=>bracketArm(m,q,.181,y,i===1?green:chestnut,0x768467));
    m.frame(a,b,PI/2,()=>bracketArm(m,q+.11,.095,y+.045,green,chestnut));
    if(i===2)for(const f of sides){
      m.beam([a,y+.183,b+f*.701],[a,y+.333,b+f*.956],.116,0x718164);
      m.beam([a+f*.671,y+.172,b],[a+f*.935,y+.286,b],.116,0x834839);
    }
  }
}
function tie(m,length){
  for(const h of [7.496,7.776]){
    if(m.near)paintedTie(m,length,h,.398,green,true);
    else m.box(0,0,length,.347,h,h+.281,green);
  }
  if(!m.near)return;
  // Paired longitudinal members with short painted struts between them.
  paintedTie(m,length,8.085,.264,wood,false);
  paintedTie(m,length,8.445,.274,0x2b5145,false);
  const n=Math.round(length/1.31);
  for(let i=0;i<n;i++){
    const x=length*((i+.5)/n-.5);
    m.box(x,0,.249,1.06,8.124,8.411,green);
    m.box(x,0,.159,1.33,8.288,8.513,0x8e5331);
    m.box(x,0,.38,.605,8.011,8.154,chestnut);
    for(const s of sides){
      const z=.217*s;
      m.face([x-.118,8.227,z],[x+.118,8.227,z],[x+.369,8.481,z],[x-.369,8.481,z],0x726e43);
      m.tri([x-.167,8.434,z+.04*s],[x,8.268,z+.04*s],[x+.167,8.434,z+.04*s],0xb9915c);
      m.box(x,s*.629,.203,.148,8.352,8.535,0x4c7661);
    }
  }
}
// Open trusses take the two slopes up to the ridge. Their exact joinery
// and the underside of the rear eaves are reconstructed from section A.
function gateFrame(m){
  for(const x of [-6.884,-2.699,2.699,6.884]){
    m.box(x,0,.357,9.724,8.391,8.732,0x364f40);
    for(const s of sides){
      const z=s*3.012;
      m.box(x,z,.291,.39,8.676,9.455,chestnut);
      m.box(x,z,.458,.546,9.183,9.327,green);
      m.beam([x,8.632,s*2.248],[x,9.299,z],.173,wood);
      m.beam([x,8.632,s*3.817],[x,9.299,z],.172,wood);
    }
    m.box(x,0,.228,7.042,9.287,9.536,wood);
    if(Math.abs(x)>6)continue;
    m.box(x,0,.229,3.817,10.108,10.352,wood);
    m.box(x,0,.293,.228,10.309,11.284,vermilion);
    for(const s of sides){
      m.box(x,s*1.442,.266,.265,9.516,10.185,green);
      m.beam([x,9.443,s*2.876],[x,10.264,s*1.126],.154,vermilion);
      m.beam([x,10.222,s*1.449],[x,11.199,0],.114,0x614430);
    }
  }
  for(const s of sides){
    // Diagonal hip timbers meet the fly rafters above each corner.
    m.box(s*7.553,0,.216,9.675,8.506,8.857,0x2b4b40);
    for(const f of sides){
      m.beam([s*6.72,8.592,f*3.911],[s*10.11,9.286,f*6.63],.253,0x503128);
      m.beam([s*6.85,8.476,f*3.864],[s*9.452,9.088,f*5.277],.138,0x365744);
      m.beam([s*6.85,8.476,f*3.864],[s*8.37,9.021,f*6.669],.147,0x365744);
      for(let i=0;i<5;i++){
        const x=s*(7.447+.29*i),z=f*(3.934-i*.153);
        m.beam([s*6.792,8.753,z],[x,9.346+.076*cos(i),z],.092,0x5e4032);
      }
    }
    m.box(0,s*4.564,14.95,.294,8.439,8.898,0x25473d);
    m.box(0,s*3.01,13.886,.228,9.401,9.647,0x514137);
    m.box(0,s*1.448,13.433,.246,10.24,10.482,0x4f3a2a);
    for(let i=-5;i<=5;i++){
      const x=i*1.207;
      m.frame(x,s*4.744,s<0?PI:0,()=>panel(m,0,0,1.197,8.516,.208,'beam',0xbdab94));
    }
  }
  m.box(0,0,13.417,.291,11.143,11.43,0x57392b);
  m.box(0,4.562,2.92,.155,7.383,8.321,wood);
  panel(m,0,4.656,2.859,7.44,.833,'plaque');
  for(const s of sides){
    m.box(s*1.444,4.609,.117,.192,7.426,8.305,0xb59961);
    m.box(0,4.604,2.966,.164,7.8+s*.466,7.901+s*.466,0x683c2c);
  }
}

// Yonbok bell, 1346. AKS E0036787 records a 3.24 m casting, a mouth of
// 1.88 m, a 23 cm lip, eight scallops and four seated groups in relief.
// All surface marks and dragon details are drawn for the game.
const bellY=4.12, metal=0x494535, worn=0x82714e, oxide=0x3e392c;
function bronzeShell(m){
  // At the bottom the two walls turn in through the thickness of the lip.
  const profile=[[.414,1.886],[.62,.536],[.71,0],[.94,0],[.935,.081],
    [.918,.131],[.89,.301],[.88,.413],[.87,.485],[.81,1.222],
    [.788,1.535],[.772,1.698],[.717,2.29],[.684,2.4],[.608,2.504],
    [.459,2.596],[.21,2.637]];
  const radius=y=>{
    const i=profile.findIndex((p,i)=>i>=4&&p[1]>=y);
    const [r,h]=profile[i-1],[q,t]=profile[i];
    return r+(q-r)*(y-h)/(t-h);
  };
  const shell=(a,y,d=0,r=radius(y)+d)=>[r*sin(a),
    bellY+y+.079*(1-cos(a*8))*Math.max(0,1-y/.49),r*cos(a)];
  for(let j=1;j<profile.length;j++){
    const [r,y]=profile[j-1],[t,h]=profile[j],col=j<3?0x2e2a22:j===3?bronze:j===4?worn:metal;
    for(let i=0;i<48;i++){
      const a=i*TAU/48,b=(i+1)*TAU/48;
      m.face(shell(a,y,0,r),shell(b,y,0,r),shell(b,h,0,t),shell(a,h,0,t),
        tint(col,.964+.067*sin(9*i+2*j)));
    }
  }
  for(let i=0;i<24;i++){
    const a=i*TAU/24,b=(i+1)*TAU/24;
    m.tri([0,bellY+1.886,0],shell(a,1.886,0,.414),shell(b,1.886,0,.414),0x221f19);
  }
  // Cast ridges stand proud of the curved shell and follow its scallops.
  for(const y of [.108,.361,.438,1.235,1.306,1.473,1.542,1.61,2.313,2.417]){
    const n=y<.49?48:32;
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n;
      const crest=t=>shell(t,y+.024,.029);
      m.face(shell(a,y),shell(b,y),crest(b),crest(a),bronze);
      m.face(crest(a),crest(b),shell(b,y+.052),shell(a,y+.052),tint(worn,.92+.047*sin(i*21)));
    }
  }
  return shell;
}

// Dais, mandorla and three robes follow the surviving close-up. The relief
// is built directly on the taper and follows the curve of each side.
function bellTriad(m,shell){
  for(const side of [0,-1,1]){
    const scale=side?.742:1;
    const p=(x,y,z)=>shell(side*.217+x*scale,1.733+y*scale,.012+.71*z);
    // Attach the shadow under the robes and petals to the bell itself.
    const edge=[[-.141,.109],[0,.027],[.141,.109],[.101,.241],
      [.076,.34],[.058,.426],[0,.461],[-.058,.426],[-.076,.34],[-.101,.241]];
    for(let j=0;j<edge.length;j++){
      const a=edge[j],b=edge[(j+1)%edge.length];
      m.face(p(...a,-.021),p(...b,-.021),p(...b,.066),p(...a,.066),0x66543a);
    }
    const fan=(a,b,h,w,d,c,n=10)=>{
      const edge=i=>p(a+w*cos(i*TAU/n),b+h*sin(i*TAU/n),d);
      const center=p(a,b,d+.021);
      for(let i=0;i<n;i++)m.tri(edge(i),edge(i+1),center,tint(c,.95+.113*sin(i*TAU/n)));
    };
    fan(0,.277,.196,.135,.002,0x988359);
    fan(0,.277,.17,.111,.013,oxide);
    fan(0,.4,.101,.118,.029,0xa28855);
    fan(0,.399,.077,.091,.049,0x50422d);
    // Crossed legs over two rows of lotus petals.
    fan(0,.08,.057,.157,.042,oxide,8);
    for(let j=-2;j<=2;j++){
      const x=j*.058,y=.026+.008*j*j;
      m.tri(p(x-.041,y+.06,.064),p(x,y,.073),p(x+.041,y+.06,.064),j%2?worn:0x9f855b);
      m.tri(p(x-.041,y+.06,.064),p(x,y,0),p(x,y,.073),0x675538);
      m.tri(p(x+.041,y+.06,.064),p(x,y,.073),p(x,y,0),0x725d42);
    }
    fan(0,.12,.046,.123,.061,worn,8);
    // Taper to the neck, with two raised cuffs over the robe.
    m.face(p(-.11,.144,.072),p(.11,.144,.072),p(.066,.326,.065),p(-.066,.326,.065),0x776141);
    for(const s of sides){
      m.face(p(.052*s,.312,.065),p(.102*s,.249,.091),p(.091*s,.158,.101),p(.014*s,.21,.094),
        s===side?0x816a49:0x9e865e);
    }
    fan(0,.211,.044,.046,.107,0xb39a6d,6);
    fan(0,.357,.065,.067,.092,0x9d855e,8);
    m.face(p(-.045,.323,.066),p(.045,.323,.066),p(.04,.276,.071),p(-.04,.276,.071),worn);
    m.tri(p(-.054,.401,.126),p(.054,.401,.126),p(0,.461,.088),bronze);
  }
}

function bellPanels(m,shell,sector){
  function strip(a,b,y,t,d,col){
    m.face(shell(a,y,d),shell(b,y,d),shell(b,t,d),shell(a,t,d),col);
  }
  // The rubbing shows a long dedication below the raised waist. Only the
  // rhythm and scale of the tooling survive at this resolution.
  for(const [y,t,half,key] of [[.515,1.19,.342,'casting'],[1.365,1.462,PI/8,'script'],
    [1.697,2.249,.263,null]]){
    if(key){
      const [l,top,r,bottom]=art[key];
      for(let j=0;j<4;j++){
        const a=half*(j/2-1),b=half*((j+1)/2-1),u=l+(r-l)*j/4,v=l+(r-l)*(j+1)/4;
        m.face(shell(a,y,.021),shell(b,y,.021),shell(b,t,.021),shell(a,t,.021),0xffffff,TEX.clock,
          [uv(u,bottom),uv(v,bottom),uv(v,top),uv(u,top)]);
      }
    }
    if(key==='script')continue;
    for(const s of sides){
      const width=y>1.5?.322:.359;
      const x=width*s;
      m.beam(shell(x,y,.026),shell(x,t,.026),.036,0x8c744c);
      for(const h of [y,t])for(let i=0;i<3;i++)strip(x*i/3,x*(i+1)/3,h-.017,h+.017,.037,worn);
    }
  }
  if(sector%2)bellTriad(m,shell);
  else {
    // Frame the broader upper fields separately from the dense lower text.
    for(const x of [-.263,0,.263])m.beam(shell(x,1.713,.047),
      shell(x,2.233,.047),.029,0x756342);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.134;
      strip(x-.057,x+.057,1.723,2.224,.039,0x57503b);
      for(let j=0;j<4;j++){
        const v=1.786+j*.113,l=.038+.011*sin(9*i+sector+j);
        strip(x-l,x+l,v,v+.042,.067,0x6b6044);
      }
    }
  }
  // Eight different trigram groups. Their exact bearings are inferred.
  const broken=[0,1,2,3,7,6,5,4][sector];
  for(let j=0;j<3;j++){
    const h=.162+j*.061;
    if(broken&(1<<j)){
      for(const s of sides)strip(s*.027,s*.125,h,h+.037,.031,0xac905e);
    }else strip(-.125,.125,h,h+.037,.031,0xac905e);
  }
  for(const s of sides)for(let j=0;j<5;j++){
    const p=i=>shell(s*(.149+i*.046),.236+.036*sin(i*1.91),.032);
    const a=p(j),b=p(j+1);
    m.face(a,b,bottom(b,-.044),bottom(a,-.044),0x89744b);
  }
}

// Two back-to-back dragons interlock over the crown. The hanger descends
// through the space between their necks and is strapped to the beam.
function bellHook(m){
  m.ring(0,0,.329,.329,bellY+2.585,.21,.21,bellY+2.674,bronze,16);
  m.box(0,0,.316,8.45,7.443,7.86,wood);
  m.box(0,0,.142,.128,bellY+3.131,7.489,0x382e2b);
  for(const s of sides){
    m.box(.168*s,0,.048,.223,7.413,7.893,0x3a322b);
    m.frame(0,0,s<0?PI:0,()=>{
      const head=(x,z,w,d,y,t,col)=>m.ring(x,z,w,d,bellY+y,w*.93,d*.94,bellY+t,col,7);
      const neck=[[-.016,3.143,-.029],[.149,3.162,.041],[.264,3.087,.097],
        [.255,2.982,.08],[.154,2.877,.037],[.184,2.764,-.036],[.345,2.716,-.04]];
      const p=([x,y,z])=>[x,bellY+y,z];
      for(let i=1;i<neck.length;i++){
        m.beam(p(neck[i-1]),p(neck[i]),.127,i%2?0x867145:0x71603d,6);
        if(i===1)continue;
        const [x,y,z]=neck[i];
        m.beam([x,y+bellY,z-.075],[x,y+bellY,z+.071],.066,0xa08a59,5);
      }
      head(.384,-.051,.146,.113,2.608,2.759,metal);
      head(.392,-.051,.124,.103,2.749,2.804,bronze);
      head(.532,-.051,.115,.091,2.551,2.614,bronze);
      head(.547,-.051,.136,.092,2.653,2.731,worn);
      for(const f of sides){
        const link=(a,b,t,c)=>m.beam(p(a),p(b),t,c,5);
        link([.47,2.742,.069*f-.048],[.265,2.931,.152*f-.048],.049,0xa38852);
        link([.38,2.766,.087*f-.048],[.244,2.793,.196*f-.048],.039,worn);
        link([.482,2.654,.055*f-.048],[.584,2.513,.155*f-.048],.044,bronze);
        head(.457,.102*f-.051,.042,.036,2.683,2.745,0xb39a6a);
        m.face([.443,bellY+2.7,.142*f-.051],[.471,bellY+2.704,.142*f-.051],
          [.471,bellY+2.733,.142*f-.051],[.443,bellY+2.733,.142*f-.051],oxide);
        head(.627,.046*f-.051,.029,.022,2.721,2.766,oxide);
      }
    });
  }
}
function yonbok(m){
  m.frame(-4.8,0,0,()=>{
    m.block(Array.from({length:12},(_,i)=>[.95*cos(i*TAU/12),.95*sin(i*TAU/12)]),7.49,deck+.168);
    if(!m.near){
      const p=(i,r,y)=>[r*cos(i*TAU/12),bellY+y,r*sin(i*TAU/12)];
      const profile=[[.94,.056],[.77,1.74],[.692,2.4],[.24,2.665]];
      for(let j=1;j<profile.length;j++)for(let i=0;i<12;i++)
        m.face(p(i,...profile[j-1]),p(i+1,...profile[j-1]),p(i+1,...profile[j]),p(i,...profile[j]),tint(metal,.93+.074*sin(i*15)));
      return;
    }
    const shell=bronzeShell(m);
    for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>bellPanels(m,shell,i));
    bellHook(m);
  });
}

function hedge(m,vertices,high=.828){
  for(let i=1;i<vertices.length;i++){
    const [x,z]=vertices[i-1],[u,v]=vertices[i],w=Math.hypot(u-x,v-z);
    m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      m.box(0,0,w+.18,.89,-.57,high,tint(0x30452a,.91+.129*sin(i)),0,3,3,0x4b6134);
      m.rect(0,0,w,.89,high);
      if(m.near){
        m.box(0,0,w,.973,-.59,.126,ash);
        for(const side of sides){
          const n=Math.ceil(w/3);
          for(let j=0;j<n;j++)panel(m,w*((j+.5)/n-.5),side*.464,w/n,.132,high-.132,'hedge',0x9bb896);
        }
      }
    });
  }
}
export function namdae(m){
  baseGate(m);
  for(const s of sides){
    smallDoor(m,s*10.18);
    for(const z of [-4.139,0,4.086])pavilionColumn(m,s*6.945,z);
    for(const z of [-4.139,4.086])pavilionColumn(m,s*2.699,z);
    for(const z of [-2.07,2.043])m.frame(s*6.945,z,PI/2,()=>tie(m,z<0?4.139:4.086));
    for(const z of [-4.139,4.086])m.frame(s*4.822,z,0,()=>tie(m,4.246));
    m.frame(0,s<0?-4.139:4.086,0,()=>tie(m,5.398));
  }
  if(m.near)gateFrame(m);
  else m.box(0,0,14.85,9.3,8.1,8.981,wood);
  paljak(m,20.32,13.42,8.934,2.812);
  yonbok(m);
  // Four clipped planting islands keep both axes of the roundabout open.
  hedge(m,[[3.03,-7.04],[3.2,-16.08],[7.15,-15.42],[13.68,-12.82],[18.72,-8.08],[21.1,-4.54],[21.29,-1.7],[16.67,-1.7]]);
  hedge(m,[[2.91,7],[2.91,15.69],[9.87,14.04],[16.64,10.48],[19.94,6.53],[21.14,1.88],[16.59,1.73]]);
  hedge(m,[[-2.932,-7.03],[-2.903,-16.31],[-6.57,-15.8],[-13.27,-12.51],[-18.66,-8.12],[-19.62,-6.11],[-20.33,-1.84],[-16.78,-1.84]]);
  hedge(m,[[-2.86,7],[-2.98,15.59],[-10.12,13.37],[-13.58,11.4],[-16.99,8.61],[-19.5,5.28],[-20.17,1.61],[-16.66,1.66]]);
  if(!m.near)return;
  for(const [z,d,col] of [[0,10.92,0x938774],[-11.4,11.88,0xd0c9b7],[11.4,11.88,0xc6bfae]]){
    paving(m,0,z,4.935,d,.108,col);
  }
  m.tread(0,0,4.935,34.68,.108);
  for(const s of sides){
    paving(m,s*18.344,0,5.752,2.14,.08,0xc5bca5);
    m.tread(s*18.344,0,5.752,2.14,.08);
  }
  m.frame(5.91,-14.55,PI-.13,()=>{
    for(const x of [-.755,.755])m.box(x,0,.116,.116,-.33,3.28,0xa6a9a3);
    m.box(0,0,3.16,.186,1.23,3.474,0x9fa09a);
    panel(m,0,.12,3.12,1.26,2.188,'sign');
    m.rect(0,0,3.16,.21,3.46);
  });
}

// Kaesong Station. OSM distinguishes the newer drum and covered walkway
// from the annex, the older hall and the split garden on the east forecourt.
const pearl=0xe2dfd7, concrete=0xc3c1b9, glass=0x597772;
function portal(m,x,z,w,y,h,col=lime,recess=0){
  m.box(x,z,w+.29,.31,y-recess,y+h+.151+recess,shade);
  for(const s of sides){
    m.box(x+s*(w/2+.083),z+.094,.181,.39,y,y+h+.15,col);
    panel(m,x+s*w*.25,z+.176,w*.5-.021,y+.041,h-.063,'door',0xf9f8ef);
  }
  m.box(x,z+.136,w+.51,.386,y+h,y+h+.185,col);
  m.box(x,z+.248,.073,.061,y+.024,y+h-.018,0xa4aca3);
  m.box(x,z+.229,w-.136,.047,y+h*.643,y+h*.672,0xbebfaf);
  for(const s of sides){
    const a=x+s*w*.084;
    m.beam([a,y+.911,z+.24],[a,y+1.379,z+.24],.043,0xc1ad7e);
    for(const u of [.96,1.331])m.beam([a,y+u,z+.177],[a,y+u,z+.247],.038,steel);
  }
}
function windowRow(m,x,z,w,n,y,h,width,frame=lime){
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    panel(m,u,z+.038,width,y,h,'window',i%4===1?0xb9c4bb:0xe8f0ec);
    m.box(u,z+.08,width+.127,.213,y-.107,y+.054,frame);
  }
}
// Low rectangular lights are conspicuous on the trackside blocks. The
// grouping follows the two 2015 panoramas. The glazing colours are inferred.
function stripWindows(m,x,z,width,y,h,count=3){
  const w=width/count,top=y+h;
  m.box(x,z+.069,width+.175,.089,y-.058,top+.07,0x454e50);
  for(let i=0;i<count;i++){
    const a=x+w*(i+.5-count/2);
    panel(m,a,z+.148,w-.044,y,h,'glass',i%2?0xc8d4d3:0x99acae);
    if(i)m.box(a-w*.5,z+.213,.077,.073,y-.016,top+.038,0xc4c7be);
  }
  m.box(x,z+.191,width+.384,.236,y-.121,y+.038,concrete);
  m.box(x,z+.158,width+.319,.199,top-.054,top+.126,pearl);
  for(const s of sides)m.box(x+s*(width*.5+.065),z+.231,.115,.162,y-.037,top+.027,0xb6b9af);
}

// Open-backed mouldings sit over an existing wall.
function moulding(m,x,w,y,t,inner,outer,col){
  const a=x-w/2,b=x+w/2;
  m.face([a,y,outer],[b,y,outer],[b,t,outer],[a,t,outer],col);
  for(const u of [a,b])m.face([u,y,inner],[u,y,outer],[u,t,outer],[u,t,inner],tint(col,.918));
  for(const h of [y,t])m.face([a,h,inner],[b,h,inner],[b,h,outer],[a,h,outer],h===y?tint(col,.74):col);
}
// Square reveals and inset bands survive above the older postwar roofline.
// The street side repeats that profile at a smaller depth.
function oldCornice(m,z,f){
  m.frame(0,z,f<0?PI:0,()=>{
    const d=f<0?.664:.606;
    m.box(0,0,11.925,.666,12.318,12.975,pearl);
    m.box(0,0,9.422,.708,12.953,13.231,pearl);
    moulding(m,0,10.928,11.808,12.889,.197,.46,0x8a8880);
    moulding(m,0,7.756,12.164,12.694,.432,.502,0xbab7ab);
    for(const s of sides){
      moulding(m,s*5.289,.676,11.681,13.16,.314,d,pearl);
      moulding(m,s*4.386,.672,12.278,13.263,.31,d-.08,lime);
      moulding(m,s*2.962,.362,11.891,12.642,.414,d+.034,pearl);
      moulding(m,s*1.772,2.11,12.224,12.617,.455,d-.057,0x77756a);
      moulding(m,s*1.772,2.257,12.595,12.969,.418,d-.021,pearl);
    }
    moulding(m,0,1.19,11.988,12.717,.431,d+.023,pearl);
    moulding(m,0,11.244,11.562,11.911,.205,d+.111,pearl);
    moulding(m,0,11.804,11.361,11.548,.21,d-.033,0xaba699);
  });
}

function plazaTree(m,x,z,h,seed){
  if(!m.near)return clipped(m,x,z,0,1.545,h,seed);
  const bark=0x64533f;
  const angle=seed*.83;
  const p=(r,t,a)=>[x+r*cos(a),h*t,z+r*sin(a)];
  m.rect(x,z,.3,.3,1.8);
  m.ring(x,z,.217,.206,-.13,.167,.155,.936,0xc4bda6,7,null);
  const knot=p(.135,.446,angle);
  m.beam([x,.905,z],knot,.279,bark,6);
  for(let i=0;i<5;i++){
    const a=angle+i*TAU/5,r=1.05+.18*sin(i+seed);
    const fork=p(.683,.496+.048*cos(i*19),a);
    const tip=p(r,.691+.07*sin(i*13),a-.366);
    m.beam(knot,fork,.153,bark,5);
    m.beam(fork,tip,.089,0x514535);
    m.beam(fork,p(r+.229,.577,a+.491),.061,0x625041);
    m.foliage(()=>crown(m,tip[0],tip[2],tip[1]-.898,1.05+.161*sin(a),1.86+.3*cos(a),
      i%2?0x536f35:0x3c5d37,a));
  }
  m.beam(knot,p(.196,.869,angle),.134,bark);
  m.foliage(()=>crown(m,x,z,h*.61,1.636,h*.405,0x617735,seed));
}


function hall(m,x,z,w,d,h,c=pearl){
  m.box(x,z,w,d,-.64,h,c,m.near?0:TEX.office,2.71,4.5,concrete);
  m.rect(x,z,w,d,h);
  if(!m.near)return;
  m.box(x,z,w+.16,d+.16,-.53,.65,0x918e83,TEX.stone,1.31,.44);
  m.box(x,z,w+.22,d+.22,h-.61,h-.404,ash);
  m.box(x,z,w+.38,d+.38,h-.404,h-.228,lime);
  for(const s of sides){
    m.box(x,z+s*(d/2-.14),w,.287,h,h+.304,c);
    m.box(x+s*(w/2-.14),z,.287,d-.574,h,h+.304,c);
  }
}
function rotunda(m){
  const R=9.51,N=m.near?24:16;
  const D=R*cos(PI/N),w=2*R*sin(PI/N);
  m.frame(-.06,.278,0,()=>{
    const rim=[];
    for(let i=0;i<N;i++){
      const angle=i*TAU/N;
      rim.push([-R*sin(angle-PI/N),R*cos(angle-PI/N)]);
      m.frame(0,0,angle,()=>{
        if(!m.near){
          m.face([-w/2,-.51,D],[w/2,-.51,D],[w/2,12.56,D],[-w/2,12.56,D],glass);
          return;
        }
        const bay=Math.min(i%(N/2),N/2-i%(N/2)),entrance=bay<2;
        if(!entrance)m.face([-w/2,-.42,D],[w/2,-.42,D],[w/2,.65,D],[-w/2,.65,D],steel);
        for(let j=0;j<3;j++){
          const y=[.65,4.604,8.611][j];
          const col=tint(0xffffff,.86+.12*cos(3*angle-.91*j));
          if(!j&&entrance)portal(m,0,D,w-.175,.149,3.98);
          else{
            const h=[3.812,3.85,3.929][j];
            panel(m,0,D,w,y,h,'glass',col);
            if(j===2&&i%3===2)panel(m,0,D+.043,w-.15,10.803,1.661,'glass',0xb5c9ba);
            if(j<2&&i%3===0)m.box(0,D+.076,.061,.088,y+.033,y+h-.038,steel);
          }
        }
        const pier=i%2===0;
        m.box(-w/2,D,pier?.127:.088,pier?.222:.143,bay<3?4.354:.26,12.61,pier?0xc5c8bd:0x98a699);
        if(pier)m.box(-w/2,D+.142,.087,.102,bay<3?4.411:.714,12.364,0xe5e4db);
        for(const y of [4.46,8.45]){
          m.box(0,D,w-.063,.19,y,y+.171,0xbabdba);
          m.box(0,D+.104,w-.139,.066,y-.113,y-.053,steel);
        }
      });
    }
    m.block(rim,13.69);
    m.disc(0,0,9.96,12.54,13.69,pearl,N);
    m.disc(0,0,5.42,m.near?13.589:13.69,17.63,0xece9df,N);
    if(!m.near){
      for(const y of [4.53,8.51])m.ring(0,0,9.679,9.679,y,9.679,9.679,y+.254,concrete,N,null,PI/N);
      return;
    }
    m.ring(0,0,10.09,10.09,12.437,10.09,10.09,12.689,steel,N,null);
    m.ring(0,0,10,10,13.195,10,10,13.34,ash,N,null);
    m.ring(0,0,10.066,10.066,12.912,10.066,10.066,13.034,0xb7b6ae,N,null);
    m.ring(0,0,9.69,9.69,12.177,9.69,9.69,12.466,0x5d6a61,N,null,PI/N);
    m.disc(0,0,10.108,13.647,13.883,concrete,N);
    m.ring(0,0,5.49,5.49,13.822,5.49,5.49,14.27,ash,N,null);
    m.disc(0,0,5.542,17.578,17.797,concrete,N);
    for(let i=0;i<12;i++)m.frame(0,0,(i+.5)*TAU/12,()=>{
      m.box(0,5.406,.049,.125,14.25,17.616,pearl);
    });
    m.frame(0,0,PI,()=>{
      m.box(0,5.29,4.51,.499,14.14,17.43,0xc6c5bc);
      for(const s of sides)panel(m,s*1.085,5.57,2.09,14.25,3.07,'frame');
    });
    m.box(0,5.232,7.81,.701,14.323,17.253,pearl);
    panel(m,0,5.619,7.63,14.713,2.197,'name');
  });
}
function stationWings(m){
  for(const s of sides){
    hall(m,s*14.06,.35,11.14,7.46,9.072,concrete);
    hall(m,s*23.31,0,7.45,11.57,9.406);
    if(!m.near)continue;
    for(const side of sides){
      m.frame(s*14.256,.35+side*3.73,side<0?PI:0,()=>{
        for(const y of [.89,5.085]){
          m.box(0,.046,9.91,.163,y,y+2.643,steel);
          for(let i=0;i<6;i++){
            const x=1.624*(i-2.5);
            panel(m,x,.153,1.622,y+.05,2.516,'glass',i%2?0xe1ddd2:0xb1baae);
          }
          m.box(0,.072,10.011,.48,y-.066,y+.087,pearl);
        }
        // Raised letter boards are visible from the tracks. The text is
        // unresolved in the panorama so only their painted relief is indicated.
        if(side<0){
          m.box(0,-.28,10.216,.42,9.01,10.811,pearl);
          for(let i=0;i<12;i++){
            const x=(i-5.5)*.769;
            panel(m,x,-.047,(i%3?1:-1)*(.677+.08*cos(i*3)),9.461+.06*cos(i),.947+.093*sin(5*i),'relief');
          }
        }
      });
      m.frame(s*23.31,side*5.785,side<0?PI:0,()=>{
        if(side<0)stripWindows(m,0,0,5.071,5.147,1.597);
        else windowRow(m,0,0,5.99,4,5.03,2.352,.968);
        portal(m,0,0,3.495,.179,3.38);
        m.box(0,.46,6.037,1.566,3.779,4.06,pearl);
        for(const v of sides)m.box(v*2.89,.134,.269,.328,.14,8.68,lime);
      });
    }
    m.frame(s*27.035,0,-s*PI/2,()=>{
      stripWindows(m,0,0,7.517,5.284,1.526,5);
      windowRow(m,0,0,8.44,5,1.13,2.2,1.166);
    });
  }
}
function coveredWalk(m){
  m.frame(-.414,9.4,.0388,()=>{
    m.box(0,8.036,8.73,17.854,4.425,4.838,concrete,0,3,3,pearl);
    for(const s of sides){
      for(let i=0;i<4;i++){
        const z=1.32+4.98*i,x=s*3.76;
        m.box(x,z,.369,.454,0,4.479,pearl);
        m.rect(x,z,.56,.637,4.602);
        if(!m.near)continue;
        m.box(x,z,.669,.753,.12,.56,ash);
        m.box(x,z,.542,.662,4.06,4.24,steel);
      }
      if(!m.near)continue;
      m.box(s*3.76,8.135,.488,17.047,4.214,4.446,pearl);
      m.box(s*4.365,8.036,.089,17.91,4.82,4.98,steel);
    }
    if(!m.near)return;
    for(let i=0;i<4;i++){
      const z=1.32+4.98*i;
      m.box(0,z,7.413,.428,4.23,4.452,concrete);
      for(const s of sides){
        const x=1.72*s;
        m.box(x,z,1.46,.278,4.16,4.245,steel);
        patch(m,[x-.655,4.14,z-.1],[x+.655,4.14,z-.1],[x+.655,4.14,z+.1],[x-.655,4.14,z+.1],'lamp');
      }
    }
    // Recessed beam bays and slim channels drain the long street canopy.
    for(const s of sides){
      m.box(s*4.37,8.081,.068,17.655,4.409,4.669,0xa6b2a9);
      m.box(s*2.568,8.092,.071,17.576,4.348,4.431,0x8c958d);
      for(const z of [1.32,16.26])
        m.box(s*3.988,z,.106,.138,.26,4.384,0x7c8a82);
    }
    m.box(0,16.94,8.882,.167,4.332,5.076,pearl);
    m.box(0,17.026,8.92,.124,4.292,4.394,steel);
    for(let i=-5;i<=5;i++)m.box(i*.762,8.016,.055,17.674,4.82,4.897,0xaaa89f);
  });
  m.frame(-.06,-8.516,PI,()=>{
    m.box(0,1.628,10.72,4.922,4.192,4.77,pearl);
    for(const s of sides){
      m.box(s*4.93,3.17,.299,.369,0,4.21,concrete);
      m.rect(s*4.93,3.17,.36,.42,4.25);
    }
    if(!m.near)return;
    m.box(0,4.094,10.894,.187,4.211,4.92,0xb4b3a7);
    for(let i=-5;i<=5;i++)m.box(i*.919,4.2,.053,.052,4.217,4.878,ash);
  });
}
function annex(m){
  hall(m,-41.4,2.25,24.04,12.778,8.11,0xccc6b5);
  m.box(-41.84,1.829,7.458,6.168,8.065,10.73,pearl);
  if(!m.near)return;
  m.box(-41.84,1.829,7.873,6.553,10.694,10.92,ash);
  for(const s of sides){
    m.frame(-41.4,2.25+s*6.389,s>0?0:PI,()=>{
      for(const u of sides){
        for(const h of [1.04,4.83])windowRow(m,u*6.876,0,9.334,5,h,1.977,1.386);
        m.box(u*2.241,.227,.343,.523,.139,7.582,concrete);
      }
      m.box(0,.128,23.963,.388,3.956,4.146,pearl);
      portal(m,0,.098,3.775,.134,2.96);
      m.box(0,.646,5.237,1.61,3.317,3.61,0x84958b);
      windowRow(m,0,0,3.597,2,4.738,2.056,1.626);
    });
    m.frame(-41.84,1.829+s*3.084,s>0?0:PI,()=>{
      m.box(0,.044,5.817,.127,8.741,10.146,steel);
      for(const x of [-1.81,0,1.81])panel(m,x,.136,1.781,8.78,1.323,'glass');
    });
    m.frame(-41.4+s*12.02,2.25,-s*PI/2,()=>{
      for(const h of [1.04,4.83])windowRow(m,0,0,10.241,4,h,1.977,1.397);
    });
  }
}

function earlierHall(m){
  m.frame(-110.69,2.73,0,()=>{
    hall(m,0,0,11.756,21.18,12.35,0xe6dfcb);
    if(m.near){
      // A stepped parapet and deep vertical reveals on the central tower.
      for(const f of sides){
        oldCornice(m,f*10.36,f);
        m.frame(0,f*10.59,f<0?PI:0,()=>{
          for(const s of sides)m.box(s*5.641,.195,.674,.619,.161,11.829,lime);
          m.box(0,.159,9.691,.45,4.94,10.827,steel);
          for(let i=-2;i<=2;i++){
            panel(m,1.82*i,.442,1.649,5.101,5.423,'window');
            m.box(i*1.82-.897,.379,.177,.42,4.874,10.91,pearl);
          }
          m.box(4.564,.379,.177,.42,4.874,10.91,pearl);
          m.box(0,.322,10.338,.748,10.836,11.126,lime);
          for(const x of [-3.078,0,3.078])portal(m,x,.016,2.543,.134,3.992,stone);
          m.box(0,1.597,12.102,3.977,4.377,4.768,lime);
          m.box(0,1.665,12.194,4.097,4.633,4.722,0x82928a);
          for(const x of [-4.852,-2.21,2.21,4.852]){
            m.box(x,3.1,.352,.459,.11,4.398,lime);
            m.box(x,3.1,.482,.547,.098,.631,ash);
            m.rect(x,3.1,.45,.49,4.396);
          }
        });
      }
    }
    for(const s of sides){
      const len=s<0?20.94:22.551,x=s*(5.848+len*.5);
      hall(m,x,1.723,len,21.287,8.291,0xd7c8b0);
      if(!m.near)continue;
      for(const f of sides){
        m.frame(x,1.723+f*10.6435,f<0?PI:0,()=>{
          for(const y of [1.1,4.562])windowRow(m,0,.04,len-1.42,8,y,2.382,1.55,stone);
          for(let j=0;j<=4;j++){
            const u=(len-.788)*(j/4-.5);
            m.box(u,.115,.523,.318,.43,7.772,pearl);
            m.box(u,.152,.69,.423,7.431,7.753,lime);
          }
          m.box(0,.113,len,.346,4.012,4.224,pearl);
          if(f<0){
            m.box(0,.232,len-.594,.148,7.289,7.518,0x998d73);
            for(let j=0;j<4;j++){
              const a=(len-.788)*((j+.5)/4-.5);
              m.box(a,.27,3.759,.159,7.331,7.589,pearl);
            }
          }
        });
      }
      m.frame(x+s*len*.5,1.723,-s*PI/2,()=>{
        for(const y of [1.1,4.562])windowRow(m,0,0,17.835,7,y,2.382,1.447);
        for(const p of sides)m.box(p*9.818,.056,.422,.279,.55,7.711,lime);
      });
      for(let j=0;j<3;j++){
        const v=x+5.88*(j-1);
        m.box(v,1.004,1.86,2.195,8.27,8.869,concrete);
        m.box(v,1.004,2.05,2.394,8.849,9.017,ash);
      }
    }
  });
}
function platformSeat(m,x,z,angle){
  m.frame(x,z,angle,()=>{
    for(const s of sides){
      m.box(.73*s,0,.125,.48,.113,.59,steel);
      m.beam([.73*s,.448,-.19],[.73*s,1.08,-.348],.098,steel);
    }
    for(let i=0;i<4;i++)m.box(0,-.21+.144*i,2.023,.129,.569,.642,0x826442);
    for(let i=0;i<3;i++)m.box(0,-.273-.043*i,2.023,.067,.741+.141*i,.862+.141*i,0x916f46);
    m.rect(0,0,2.032,.606,1.15);
  });
}
function mast(m,x,z,y){
  m.frame(x,z,0,()=>{
    m.disc(0,0,.205,y-.61,y+.638,ash,6);
    m.beam([0,y+.586,0],[0,y+5.254,0],.148,steel,6);
    m.beam([-.944,y+4.866,0],[.944,y+4.866,0],.089,steel);
    for(const s of sides){
      m.disc(.827*s,0,.219,y+4.784,y+4.945,steel,6);
      for(let j=0;j<6;j++)m.frame(.827*s,0,j*TAU/6,()=>panel(m,0,.157,.183,y+4.54,.239,'lamp'));
    }
    m.rect(0,0,.362,.362,y+5.24);
  });
}
function forecourt(m){
  // Platform edges stop short of the mapped tracks. Keep the centre
  // footpaths, station service loop and bridge onto the square clear.
  walk(m,-54,-15.49,173,16.064,.144,-.53,0xb3b0a2);
  walk(m,-9.035,24.053,90.966,24.846,.133,-.37,0xc2beb0);
  walk(m,-9.035,7.253,90.966,8.754,.133,-.37,0xbdbbab);
  walk(m,-110.25,14.885,55.459,5.548,.133,-.46,0xbfbbaa);
  for(const s of sides){
    // Half oval lawns on either side of the old station approach.
    const x=-111.236+s*7.551,z=31.579;
    m.frame(x,z,s<0?PI:0,()=>{
      const p=[0,.192,0];
      const edge=t=>[12.56*sin(t*PI)**.64,.192,-8.897*cos(t*PI)];
      for(let i=0;i<12;i++){
        const a=edge(i/12),b=edge((i+1)/12);
        m.tri(p,a,b,0x667c40);
        if(m.near)m.beam(a,b,.207,stone);
      }
      if(m.near)m.box(0,0,.211,17.92,-.13,.27,stone);
    });
    for(let j=0;j<4;j++)clipped(m,x+s*(4+1.033*sin(j)),z+(j-1.5)*3.889,.11,1.16,1.74,j);
  }
  if(!m.near)return;
  paving(m,-54,-15.49,173,16.064,.167,0xd9d4c6);
  paving(m,-9.035,24.053,90.966,24.846,.158,0xd6d1c3);
  for(const s of sides)m.frame(-.414,9.4,.0388,()=>{
    const x=s*3.16;
    m.face([x-.104,.182,-.69],[x+.104,.182,-.69],
      [x+.104,.182,22.65],[x-.104,.182,22.65],0x857e70);
    for(let i=0;i<19;i++){
      const z=.13+i*1.252;
      m.face([x-.077,.202,z],[x+.077,.202,z],[x+.077,.202,z+.125],[x-.077,.202,z+.125],0x514e47);
    }
  });
  paving(m,-9.035,7.253,90.966,8.754,.158,0xd6ccba);
  paving(m,-110.25,14.885,55.459,5.548,.158,0xddd7cc);
  for(const x of [-29.14,12.203])m.box(x,20.929,.244,31.07,.159,.191,ash);
  m.box(-9.035,32.977,90.966,.326,.159,.191,ash);
  m.box(-54,-22.1,173,.233,.157,.203,0xc4a65d);
  m.box(-54,-23.16,173,.41,.158,.197,lime);
  for(let i=0;i<26;i++)m.box(-137+i*6.56,-22.711,.064,1.49,.159,.203,ash);
  for(const x of [-129,-94,-69,-46,-17,19]){
    platformSeat(m,x,-14.603,PI);
    mast(m,x-3.861,-13.996,.146);
  }
  for(const x of [-48.41,-32.23,-13.27,14.48,31.936]){
    mast(m,x,34.406,.13);
    platformSeat(m,x+1.944,34.15,PI);
  }
  for(let i=0;i<6;i++){
    const x=-77.68+4.08*i;
    clipped(m,x,7.391,0,1.269,2.18,i);
    clipped(m,x,32.817,0,1.521,2.618,i+1);
  }
  for(let i=0;i<4;i++){
    plazaTree(m,-76.26,12.11+5.811*i,5.71+1.064*sin(i*2),i+1);
    plazaTree(m,-58.421,12.081+5.833*i,5.19+.617*sin(i*2),i+6);
  }
}
export function kaestation(m){
  forecourt(m);
  rotunda(m);
  stationWings(m);
  coveredWalk(m);
  annex(m);
  earlierHall(m);
}

// Panmungwan. The stepped facade follows the three offsets of the street
// frontage, with two gaps between wings opening away from the avenue.
const dressed=0xbeb19c, projecting=0xe5e1d2;
function bay(m,x,z,y,w,h,lit){
  // The upper light has its own reveal, separated by a strip of masonry.
  function light(low,height,width,key){
    const ring=(d,r)=>[[x-width/2-r,low-r,z+d],[x+width/2+r,low-r,z+d],
      [x+width/2+r,low+height+r,z+d],[x-width/2-r,low+height+r,z+d]];
    const pane=ring(.039,0),lip=ring(.139,.014),outer=ring(.141,.105),wall=ring(-.021,.131);
    patch(m,...pane,key,lit?0xf3fcf7:0xc8ceca);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.face(pane[i],pane[j],lip[j],lip[i],i===0?stone:0x968f7e);
      m.face(lip[i],lip[j],outer[j],outer[i],projecting);
      m.face(outer[i],outer[j],wall[j],wall[i],0xb5a98d);
    }
  }
  const rise=h*.687;
  light(y,rise,w,'glazing');
  light(y+h*.822,h*.174,w*.944,'transom');
  moulding(m,x,w+.33,y-.169,y-.061,z+.022,z+.246,0xddd5c1);
  moulding(m,x,.054,y+.021,y+rise-.047,z+.013,z+.097,0xa4ada6);
  moulding(m,x,w-.071,y+.739*rise,y+.764*rise,z+.014,z+.128,0xc2c3b4);
}
function facade(m,x,z,angle,len,n,base,eave,tier=true,skip=-1){
  if(!m.near)return;
  m.frame(x,z,angle,()=>{
    const h=eave-base;
    const sill=base+Math.max(.993,h*.204);
    for(let i=0;i<n;i++){
      const u=len*((i+.5)/n-.5);
      if(i!==skip)bay(m,u,0,sill,Math.min(2.207,len/n*.596),h*.548,i%3!==0);
      if(tier&&i!==skip&&base>2.36){
        panel(m,u,.07,1.537,1.163,1.427,'window',0xa7b3ae);
        moulding(m,u,1.689,1.093,1.191,.016,.116,stone);
      }
      if(i+1<n){
        const x=u+len/n/2;
        moulding(m,x,.286,base+.796,eave-.705,-.064,.195,0xb09e88);
        if(base>2.36){
          moulding(m,x,.372,eave-1.018,eave-.789,.041,.231,0xcebea4);
          moulding(m,x,.347,base+.846,base+.989,.033,.229,0xd5c7af);
        }
      }
    }
    moulding(m,0,len-.415,eave-.866,eave-.605,-.093,.307,projecting);
    m.box(0,.126,len+.026,.327,base+.593,base+.764,lime);
    for(const s of sides)moulding(m,s*(len/2-.234),.243,base+.814,eave-.739,-.066,.164,buff);
  });
}
function wing(m,x,z,w,d,base,eave,rise,side=false,lip=1.78){
  m.box(x,z,m.near?w-.056:w,m.near?d-.056:d,-.986,m.near?base+.173:base,0x9c8d78,m.near?TEX.stone:0,.84,.424);
  m.box(x,z,w,d,base,eave-.124,dressed,m.near?TEX.stone:TEX.office,m.near?1.028:.608,m.near?.552:.303);
  m.rect(x,z,w,d,eave);
  if(m.near){
    m.box(x,z,w+.29,d+.29,base-.265,base+.09,lime);
    m.box(x,z,w+.47,d+.47,eave-.78,eave-.521,shade);
    m.box(x,z,w+.79,d+.79,eave-.563,eave-.291,0xb8a081);
  }
  m.frame(x,z,side?PI/2:0,()=>paljak(m,(side?d:w)+lip*2,(side?w:d)+lip*2,eave,rise,true));
}
function cityBlocks(m){
  // Three successive street fronts. Their roof ridges run in two directions.
  wing(m,20.434,19.411,12.596,10.612,3.642,9.877,3.534);
  facade(m,20.434,24.717,0,12.596,4,3.642,9.877,false);
  facade(m,26.732,19.411,-PI/2,10.612,3,3.642,9.877,false);
  facade(m,14.136,19.411,PI/2,10.612,3,3.642,9.877,false);
  wing(m,7.111,.849,11.327,35.765,3.604,10.351,3.396,true,2.048);
  facade(m,7.111,18.7315,0,11.327,3,3.604,10.351,true,0);
  facade(m,7.111,-17.0335,PI,11.327,3,3.604,10.351);
  facade(m,12.7745,15.973,-PI/2,5.514,1,3.604,10.351,true);
  facade(m,1.4475,13.711,PI/2,10.044,3,3.604,10.351,true);
  facade(m,1.4475,-10.969,PI/2,12.061,3,3.604,10.351,true);
  wing(m,-8.552,1.876,19.997,13.646,3.492,9.658,3.565,false,1.957);
  facade(m,-8.552,8.699,0,19.997,5,3.492,9.658,true,2);
  facade(m,-6.879,-4.947,PI,16.651,5,3.492,9.658);
  facade(m,-18.5505,6.069,PI/2,5.174,1,3.492,9.658);
  // Lower cross wing behind the northern gable and a pair of links.
  wing(m,20.799,6.897,8.387,14.429,1.416,5.787,2.236,true,1.066);
  facade(m,24.9925,6.897,-PI/2,14.429,4,1.416,5.787,false,2);
  facade(m,20.799,-.3175,PI,8.387,2,1.416,5.787,false);
  wing(m,14.712,9.723,3.922,7.036,1.688,5.449,1.634,false,.763);
  wing(m,14.938,-7.429,4.439,11.977,1.141,5.69,1.803,true,.815);
  facade(m,17.1575,-7.429,-PI/2,11.977,3,1.141,5.69,false);
  // Rear court inside the return. Roof joins and windows here are inferred.
  wing(m,-21.33,-8.269,12.283,23.568,.949,7.38,2.899,true,1.47);
  facade(m,-27.4715,-10.71,PI/2,18.607,5,.949,7.38,false);
  facade(m,-15.1885,-10.019,-PI/2,10.11,3,.949,7.38,false);
  facade(m,-22.17,3.515,0,7.197,2,.949,7.38,false);
  wing(m,-17.693,-19.615,16.159,8.879,.917,7.894,2.405,false,1.195);
  facade(m,-17.693,-24.0545,PI,16.159,4,.917,7.894,false);
  facade(m,-12.403,-15.1755,0,5.579,1,.917,7.894,false);
  if(!m.near)return;
  m.frame(24.9925,5.094,-PI/2,()=>portal(m,0,.203,2.727,1.433,3.111));
  portal(m,4.089,19.056,3.102,3.694,4.248,projecting,.108);
  m.box(4.089,19.069,4.416,.852,8.235,8.496,projecting);
  m.frame(-8.552,8.809,0,()=>{
    portal(m,0,0,3.996,.596,2.786,projecting);
    bay(m,0,.063,4.189,2.631,4.043,true);
    m.box(0,.806,5.876,2.211,3.564,3.872,lime);
    for(const s of sides){
      m.box(s*2.643,.953,.326,.356,.56,3.571,projecting);
      m.rect(s*2.643,.953,.326,.356,3.57);
    }
  });
}
const incline=-Math.atan2(1,.365), run=19.108, landing=3.631;
function risingWalk(m){
  // A continuous, shallow sloping surface over short collision strips.
  // The landing turns towards the inset entrance beyond the south rail.
  walk(m,4.48,20.203,4.03,3.079,landing,-.59);
  for(const [x,z,d] of [[2.557,19.881,2.19],[6.403,20.217,3.034]]){
    m.box(x,z,.154,d-.252,landing-.096,landing+.861,buff);
    m.box(x,z,.249,d+.06,landing+.846,landing+.967,lime);
    m.rect(x,z,.214,d,landing+.98);
  }
  m.frame(5.8,22.982,incline,()=>{
    const w=.866,d=3.297,bottom=1.339;
    walk(m,0,-d/2,w*2,d,landing,-.53);
    const edge=(s,z,h=0)=>[w*s,landing+(bottom-landing)*Math.max(0,z)/run+h,z];
    const a=edge(-1,0),b=edge(1,0),c=edge(1,run),e=edge(-1,run);
    m.wall(e,c,a,b,0xd5c9b7,m.near?TEX.paving:0,4,29);
    for(let i=0;i<23;i++){
      const step=run/23;
      m.tread(0,(i+.5)*step,2*w,step+.014,edge(0,(i+.43)*step)[1]);
    }
    for(const s of sides){
      const u=edge(s,0),v=edge(s,run);
      if(!m.near)m.wall([u[0],-.417,u[2]],[v[0],-.417,v[2]],u,v,0xa08f7a);
      else{
        // Deep shadow below the street fascia. Only the top walk is open.
        const x=s*(w-.069);
        m.wall([x,-.417,0],[x,-.417,run],[x,u[1],0],[x,v[1],run],0x706254,TEX.stone,15,5);
        m.face([x,u[1]-.48,0],[x,v[1]-.48,run],v,u,0x504c44);
      }
      const z0=s<0?-d:.03;
      for(let j=0;j<6;j++){
        const length=(run-z0)/6;
        m.rect(s*w,z0+(j+.5)*length,.214,length,edge(s,z0+j*length,1.1)[1]);
      }
      const rail=(l,r)=>{
        if(!m.near){
          m.beam(edge(s,l,.118),edge(s,r,.118),.231,projecting);
          m.beam(edge(s,l,.929),edge(s,r,.929),.161,projecting);
          return;
        }
        // A mostly solid parapet with a horizontal opening under the rail.
        const p=(z,h,d)=>[s*(w+d),edge(0,z,h)[1],z];
        for(const side of sides){
          const offset=.073*side;
          m.face(p(l,-.231,offset),p(r,-.231,offset),p(r,.548,offset),p(l,.548,offset),0xd4c6af);
        }
        m.beam(edge(s,l,.576),edge(s,r,.576),.168,projecting);
        m.beam(edge(s,l,.989),edge(s,r,.989),.187,projecting);
        m.beam(edge(s,l,-.216),edge(s,r,-.216),.191,0xa79f8f);
      };
      if(s<0)rail(z0,0);
      rail(0,run);
      const span=s<0?12:10;
      for(let i=0;i<=span;i++){
        const z=i*(run-z0)/span+z0,[x,h]=edge(s,z);
        m.box(x,z,.266,.255,h-(m.near?.334:.109),h+1.059,lime);
        if(!m.near)continue;
        m.box(x,z,.314,.312,h+1.037,h+1.147,buff);
        const a=s*1.023;
        m.face([a,h-.172,z-.078],[a,h-.172,z+.078],[a,h+.884,z+.078],[a,h+.884,z-.078],0xb6a589);
        if(i%2===0&&z>0&&i<span)m.box(s*.798,z,.162,.337,-.245,h-.281,0x908577);
      }
    }
    if(m.near)m.frame(-w,-d*.51,PI/2,()=>{
      panel(m,0,.038,1.401,.985,1.58,'window',0xc0cddd);
      moulding(m,0,1.573,.896,1.022,.01,.113,projecting);
    });
    m.face([-w,-.417,run],[w,-.417,run],c,e,ash);
    m.box(0,-d+.034,w*2,.194,landing-.077,landing+.851,buff);
    m.rect(0,-d+.034,w*2,.194,landing+.92);
  });
  // The lower entrance and its two stone cheeks are on the flatter south side.
  walk(m,-8.552,9.737,5.85,2.145,.596);
  // Four equal rises join the actual -0.10 m terrain to the porch.
  steps(m,-8.552,10.8095,4.863,1.277,-.10,.596,4);
  for(const s of sides){
    m.box(-8.552+2.67*s,11.359,.447,1.657,-.23,.69,buff);
    m.rect(-8.552+2.67*s,11.359,.447,1.657,.742);
  }
}
// One tapering evergreen and three round street trees sit beside the
// raised approach. The winter range keeps the evergreen and pale trunks.
function streetTree(m,x,z,y,h,r,seed){
  m.rect(x,z,.3,.3,y+1.8);
  m.ring(x,z,.184,.159,y-.382,.106,.116,y+.912,0xbcb7a7,6,null);
  const base=[x,y+.879,z];
  m.beam(base,[x+.097,y+h*.75,z-.058],.176,0x554a36,6);
  if(h>5){
    for(let i=0;i<5;i++){
      const t=y+1+i*.904,q=r*(1-i*.128);
      const point=(j,top)=>{
        j%=11;
        const a=j*TAU/11+i*.84;
        const width=q*(top?.164:1)*(.918+.104*sin(11*a+j));
        return [x+width*cos(a),Math.min(y+h,t+(top?1.659:.09*sin(j*4))),z+width*sin(a)];
      };
      for(let j=0;j<11;j++){
        const a=point(j,0),b=point(j+1,0);
        m.face(a,b,point(j+1,1),point(j,1),tint(0x375538,.90+.085*sin(j+i*2)+i*.028));
        m.tri(a,b,[x,t+.307,z],0x223e2b);
        if(i===4)m.tri(point(j,1),point(j+1,1),[x,y+h,z],0x496438);
      }
    }
    return;
  }
  const top=y+h,mid=top-r*.903;
  for(let j=0;j<6;j++){
    const a=j*TAU/6+seed;
    const q=[x+.494*r*cos(a),mid-.084*r*sin(3*a),z+.499*r*sin(a)];
    m.beam(base,q,.081,0x5a4e38);
    m.beam(q,[q[0]+.38*cos(a),mid+.27,q[2]+.38*sin(a)],.054,0x594c36);
    m.foliage(()=>crown(m,q[0],q[2],mid-.626*r,.622*r,1.204*r,
      j%2?0x3d5d31:0x405e36,a));
  }
  m.foliage(()=>crown(m,x,z,mid-.102*r,.804*r,top-mid,0x49693b,seed));
}

export function panmungwan(m){
  cityBlocks(m);
  risingWalk(m);
  if(!m.near)return;
  for(const [x,z,y,h,r] of [
    [27.678,23.662,1.2,5.876,1.033],[27.951,18.442,1.187,3.954,1.593],
    [28.055,14.563,1.184,4.101,1.554],[27.703,10.524,1.125,4.356,1.643],
    [-16.941,11.711,-.132,3.12,1.203],[-13.361,11.946,-.12,2.85,1.389],
    [-3.336,12.519,-.12,3.651,1.331],[-22.099,5.947,-.296,2.975,1.286],
    [-9.553,-11.036,-.191,2.117,1.147],[-5.059,-10.723,-.11,1.649,1.191]
  ]){
    if(h>2.4)streetTree(m,x,z,y,h,r,Math.round(x+z));
    else clipped(m,x,z,y,r,h,Math.round(x+z));
  }
  for(let i=0;i<5;i++)clipped(m,-8.43+2.49*i,-23.85,-.146,.72,.993,i);
}
