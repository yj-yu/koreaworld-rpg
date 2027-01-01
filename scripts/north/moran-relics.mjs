// Moran Hill. Three open structures with different roof and bracket treatments.
// +Z faces the river at Chongryu, the pond at Aeryon and south at Chongum.
import { PI, TAU, sin, cos, hypot, max, min, abs, round, mix, TEX, tint } from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,cream=0xf4ead3,stone=0xd7cab3,ash=0xb4a68f,iron=0x41413e;
const ochre=0xcd994d,gold=0xe0b469,red=0x964231,coral=0xc45637,umber=0x6e402b,wood=0x453127;
const pine=0x275546,fir=0x193c33,sea=0x648c73,tile=0x54565a;
const green=0x728346,olive=0x8f9a55,leaf=0x68803c,ivy=0x415f38;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const bays=(w,n)=>seq(n,i=>w*((i+.5)/n-.5));
const span=(w,k=.185)=>[-w/2,-k*w,k*w,w/2];
const shift=([x,y,z],dy,dx=0,dz=0)=>[x+dx,y+dy,z+dz];
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const blocks=patch(131,160,121,42);
const trim=patch(131,207,103,16),lining=patch(131,225,103,26),light=patch(241,208,10,42);
const river={
  post:0x6d392b,beam:0x244c46,bracket:0x406650,shadow:0x382a2b,batten:0x375242,
  plate:patch(3,3,250,38),label:patch(3,116,93,39),roundel:patch(200,124,22,22),
  pan:0x62676d,rib:0x4b4d50,seam:0xe4decd,corner:.786,ridge:.387,project:.852
};
const lotus={
  post:0x953f33,beam:0x94a197,bracket:0x828d81,shadow:0x47534b,batten:0x94a399,
  plate:patch(3,88,250,23),label:patch(102,116,93,39),roundel:patch(228,124,22,22),
  pan:0xf5e5d7,rib:0x987465,seam:0xb48b6f,corner:.672,ridge:.391,project:.689,faded:true
};
const gate={
  post:0x804738,beam:0x39604e,bracket:0xa44b33,shadow:0x2e2726,batten:0x347049,
  plate:patch(3,45,250,38),roundel:patch(200,124,22,22),
  pan:0x68676a,rib:0x535154,seam:0xb6a287,corner:.625,ridge:.317,project:.928,double:true
};
function face(m,x,z,w,y,h,map,c=white){
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,map?TEX.tower:0,map??undefined);
}
function line(m,pts,w,c,n=4){
  for(let i=1;i<pts.length;i++)m.beam(pts[i-1],pts[i],w,c,n);
}
function run(m,[x,z],[u,v],f){
  m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>f(hypot(u-x,v-z)));
}
function walk(m,x,z,w,d,t,c=stone,y=-.24){
  m.box(x,z,w,d,y,t,c);
  m.tread(x,z,w,d,t);
}
function paving(m,x,z,w,d,y,c=stone,bay=.96){
  if(m.near)m.wall([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],
    c,TEX.paving,w/bay,d/(bay*.78));
}
function flight(m,x,z,w,d,y,t,n,c=stone){
  for(let i=0;i<n;i++){
    const h=y+(t-y)*(n-i)/n,k=z+d*(i+.5)/n;
    walk(m,x,k,w,d/n,h,c,y-.173);
    if(m.near){
      face(m,x,k+d/(2*n)+.019,w-.015,h-.049,.034,null,tint(c,1.096));
      for(const u of bays(w,round(w/.764)))face(m,x+u,k+d/(2*n)+.016,.035,h-.132,.086,null,ash);
    }
  }
}
function plaque(m,t,z,y,w,h){
  const x=0;
  m.box(x,z,w+.112,.13,y-.056,y+h+.056,t.faded?wood:0x9b7d4a);
  face(m,x,z+.094,w,y,h,t.label);
  if(!m.near)return;
  for(const s of sides){
    m.box(s*(w*.5+.027),z+.054,.049,.098,y-.049,y+h+.061,t.faded?0x70695b:gold);
    m.box(s*w*.323,z-.035,.077,.151,y+h,y+h+.14,wood);
  }
}

// A paljak roof begins with a continuous skirt on four sides. Above the
// diagonal ridges only the two long pitches continue up to the curved ridge.
// Each family of tiles, brackets and ridge courses follows this same sweep.
function paljak(m,t,width,depth,eave,rise){
  const X=width/2,Z=depth/2,cut=.478,A=X-Z*(t.faded?.718:.676);
  const skin=m.near?.176:.234;
  function locus(side,u,v){
    const x=X-(X-A)*min(1,v/cut),z=Z*(1-v);
    const k=t.corner*(1-v)+t.ridge*v;
    const y=eave+rise*(v*.37+.63*v*v)+k*abs(u)**3.35;
    return side?[z*u,y,x]:[x*u,y,z];
  }
  function crest(p,q,b,hip){
    if(!m.near){
      m.beam(shift(p,b*.53),shift(q,b*.53),b,t.seam);
      return;
    }
    m.beam(shift(p,b*.375),shift(q,b*.375),b,t.seam);
    m.beam(shift(p,b*.943),shift(q,b*.943),b*.547,t.rib);
    if(t.faded||!hip){
      const rows=t.faded?4:2;
      for(let i=0;i<rows;i++){
        const y=b*(.091+.878*i/rows),dx=b*.568+.011;
        const d=hypot(q[2]-p[2],q[0]-p[0]);
        const x=(q[2]-p[2])*dx/d,z=(p[0]-q[0])*dx/d;
        for(const s of sides){
          const a=shift(p,y,x*s,z*s),r=shift(q,y,x*s,z*s);
          m.face(a,r,shift(r,.033),shift(a,.033),t.faded?0x68473a:0x81776d);
        }
      }
    }
  }
  for(let turn=0;turn<4;turn++)m.frame(0,0,turn*PI/2,()=>{
    const side=turn%2;
    const n=m.near?2*round((side?Z:X)/(t.faded?.286:.264)):side?6:8;
    const at=(u,v)=>locus(side,u,v);
    const rows=m.near?[0,.183,.345,cut]:[0,cut];
    if(!side)rows.push(...(m.near?[.736,1]:[1]));
    const last=rows.length-1;
    for(let i=0;i<n;i++){
      const a=2*i/n-1,b=2*(i+1)/n-1;
      for(let j=0;j<last;j++){
        const v=rows[j],q=rows[j+1];
        const p=at(a,v),r=at(b,v),s=at(b,q),u=at(a,q);
        if(t.faded){
          const x=3+(i%6)*20.17,y=202-j*8.236;
          m.face(p,r,s,u,t.pan,TEX.tower,[uv(x,y),uv(x+20.17,y),uv(x+20.17,y-8.21),uv(x,y-8.21)]);
        }else m.face(p,r,s,u,t.pan,m.near?0:TEX.tile);
        if(!m.near)continue;
        // Semi-cylindrical caps over the flat pan tiles. The shadow cast
        // by both facets remains visible when looking along the eave.
        const rib=(x,k,l)=>shift(x,.023+.058*(1-abs(k)),k*.066*l,0);
        const f=1-.428*v,g=1-.428*q;
        const tone=t.faded?tint(t.rib,1+.103*cos(i*2.224+j*5.137)):t.rib;
        m.face(rib(p,-1,f),rib(p,0,f),rib(u,0,g),rib(u,-1,g),tint(tone,1.24));
        m.face(rib(p,0,f),rib(p,1,f),rib(u,1,g),rib(u,0,g),tone);
        const underside=[p,r,s,u].map(k=>shift(k,-skin));
        m.face(...underside,t.faded?0xcac5ae:cream,t.faded?0:TEX.tower,lining);
        if(i%2===0){
          const h=shift(mix(p,r,.5),-skin-.028),k=shift(mix(u,s,.5),-skin-.025);
          m.beam(h,k,.117,t.batten);
        }
      }
      const p=at(a,0),q=at(b,0),d=shift(p,-skin),u=shift(q,-skin);
      const brim=t.faded?0xb08163:t.rib;
      m.face(d,u,q,p,brim);
      if(!m.near)continue;
      m.face(shift(d,-.089),shift(u,-.089),u,d,t.beam);
      // Tile end discs are separate from the larger painted rafter ends.
      const cap=shift(p,-.009,0,.042);
      const round=j=>shift(cap,.083*sin(TAU*j/7),.087*cos(TAU*j/7),-.021);
      for(let j=0;j<7;j++)m.tri(cap,round(j),round(j+1),j%2?brim:tint(brim,1.104));
      if(i%2===0){
        const [x,y,z]=mix(d,u,.5);
        face(m,x,z+.092,.147,y-.116,.151,t.roundel);
        m.box(x,z+.023,.168,.071,y-.119,y+.042,t.shadow);
      }
    }
    if(side){
      // Timber gable boards sit just inside the end of the ridge.
      const bottom=(u)=>shift(at(u,cut),-.196,0,-.022);
      const peak=(u)=>{
        const [,y]=locus(false,1,1-(1-cut)*abs(u));
        return [Z*(1-cut)*u,y-.024,A-.022];
      };
      const g=m.near?14:4;
      for(let i=0;i<g;i++){
        const a=2*i/g-1,b=2*(i+1)/g-1;
        const c=i%2?0x6d5643:0x7c6550;
        m.face(bottom(a),bottom(b),peak(b),peak(a),c);
        if(m.near&&i)m.beam(shift(bottom(a),.014,0,.029),shift(peak(a),.014,0,.029),.052,t.shadow);
      }
      for(const s of sides){
        const v=seq(m.near?7:3,i=>s*i/(m.near?6:2));
        const ridge=v.map(u=>shift(peak(u),.098,0,.042));
        line(m,ridge,.198,t.seam);
        if(t.faded&&m.near)for(let i=0;i<3;i++){
          line(m,ridge.map(p=>shift(p,.074+i*.051)),.213-.018*i,i%2?0xbf956e:0x764c3b);
        }
        if(m.near){
          line(m,v.map(u=>shift(peak(u),-.103,0,.102)),.139,t.beam);
          line(m,v.map(u=>shift(bottom(u),.083,0,.083)),.141,t.shadow);
        }
      }
    }else{
      for(const s of sides){
        for(let j=1;j<rows.length;j++){
          if(rows[j]>cut)break;
          crest(at(s,rows[j-1]),at(s,rows[j]),.256,true);
        }
        if(m.near){
          const tip=at(s,0);
          const h=shift(tip,t.faded?.492:.419,s*.117,.117);
          m.beam(tip,h,.19,t.seam);
          m.beam(shift(tip,.098),shift(h,.077),.144,t.rib);
          for(let k=0;k<4;k++){
            const p=shift(mix(tip,h,.31+.157*k),.052);
            m.disc(p[0],p[2],.162-.013*k,p[1],p[1]+.041,tint(t.rib,1.07+.061*k),7);
          }
        }
      }
    }
  });
  const n=m.near?12:6;
  for(let j=0;j<n;j++){
    const p=i=>locus(false,i*2/n-1,1);
    crest(p(j),p(j+1),.343,false);
  }
}

function paintedTie(m,t,x,z,w,y,h,d=.232){
  m.box(x,z,w,d,y,y+h,t.beam);
  if(!m.near)return;
  const n=max(1,round(w/4.072));
  for(const s of sides)m.frame(x,z,s<0?PI:0,()=>{
    for(const u of bays(w,n))face(m,u,d*.5+.022,w/n,y,h,t.plate);
    const c=t.faded?t.shadow:ochre;
    face(m,0,d*.5+.03,w,y+.027,.033,null,c);
  });
}
function post(m,t,x,z,r,y,e){
  const ankle=t.faded?.152:t.double?.224:.251;
  const y0=y+ankle,top=e-.753;
  const n=m.near?12:7;
  m.ring(x,z,r*1.424,r*1.424,y,r*1.246,r*1.246,y0,ash,n,stone);
  m.ring(x,z,r,r,y0-.018,r*.816,r*.816,top,t.post,n);
  m.rect(x,z,r*2.067,r*2.067,top,y<2?undefined:y);
  m.box(x,z,.398,.398,e-.934,e-.591,t.shadow);
  if(!m.near)return;
  m.ring(x,z,r*1.078,r*1.078,y0,r,r,y0+.112,tint(t.post,.821),n);
  m.disc(x,z,r*.872,top-.28,top-.205,t.faded?t.shadow:0x712e27,n);
  if(!t.faded)for(const [i,c] of [red,gold,fir,sea].entries()){
    m.ring(x,z,r*.865,r*.865,top-.188+.035*i,r*.865,r*.865,top-.153+.035*i,c,n,null);
  }
}
// Salmi wings project from the head of each tapered post. A second pair
// and deeper interlocking timber at the gate correspond to the two ikgong.
function brackets(m,t,e){
  const w=t.project;
  const y=e-.859;
  if(!m.near){
    m.box(0,.212,.171,w+.605,y+.178,y+.78,t.bracket);
    m.box(0,.182,1.037,.192,y+.378,y+.692,t.beam);
    return;
  }
  const wing=(h,v,c)=>{
    const x=.074;
    const shape=[[-.37,h+.128],[-.38,h-.089],[.073,h-.09],[.265,h-.197],
      [v-.188,h-.023],[v+.052,h+.16],[v-.027,h+.206],[v-.25,h+.128]];
    const pt=(j,s)=>[x*s,shape[j][1],shape[j][0]];
    for(let j=0;j<shape.length;j++){
      const k=(j+1)%shape.length;
      m.face(pt(j,-1),pt(j,1),pt(k,1),pt(k,-1),tint(c,j<4?.839:1.1));
      for(const s of sides)m.tri([x*s,h+.037,.327],pt(j,s),pt(k,s),c);
    }
    const boss=t.faded?t.shadow:gold;
    m.box(0,v-.213,.229,.173,h+.113,h+.219,t.bracket);
    m.box(0,v-.248,.263,.218,h+.189,h+.247,boss);
  };
  wing(y+.161,w*(t.double?.728:.893),t.bracket);
  if(t.double)wing(y+.421,w,0x884438);
  const arm=(v,h,r)=>{
    m.box(0,v,r,.181,h,h+.159,t.beam);
    for(const s of sides){
      m.box(s*(r-.161)/2,v,.188,.202,h-.068,h+.171,t.shadow);
      m.box(s*(r-.189)/2,v,.253,.248,h+.157,h+.218,t.bracket);
      face(m,s*(r-.169)/2,v+.128,.154,h-.018,.161,t.roundel);
    }
  };
  arm(w*(t.double?.425:.559),y+.323,.847);
  arm(w*.791,y+.573,1.237);
  m.box(0,w*.145,.191,w*1.841,y+.613,y+.784,t.beam);
  if(!t.faded){
    m.box(0,w*.747,.172,.146,y+.517,y+.661,gold);
    face(m,0,w*.857,.179,y+.521,.144,t.roundel);
  }
}
function timber(m,t,w,d,floor,e,r,gable){
  const xx=span(w),zz=[-d/2,0,d/2];
  for(const x of xx)for(const z of zz){
    if(abs(x)<w*.49&&z===0)continue;
    post(m,t,x,z,r,floor,e);
    if(!abs(z)||abs(x)>.49*w)m.frame(x,z,-Math.sign(x)*PI/2,()=>brackets(m,t,e));
    if(abs(z))m.frame(x,z,z>0?0:PI,()=>brackets(m,t,e));
    if(abs(x)>.49*w&&abs(z)){
      m.frame(x,z,-Math.atan2(x/w,z/d),()=>brackets(m,t,e));
      if(t===river&&m.near){
        // The extra diagonal cantilever inside the corner is peculiar
        // to this pavilion. It turns back toward the open ceiling.
        m.frame(x,z,PI-Math.atan2(x/w,z/d),()=>brackets(m,t,e));
      }
    }
  }
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const u=i%2?d:w,z=(i%2?w:d)*.5;
    paintedTie(m,t,0,z,u+.346,e-.987,.322);
    m.box(0,z+.249,u+1.147,.153,e-.412,e-.241,t.beam);
    m.box(0,z+t.project*.771,u+1.772,.133,e-.152,e+.037,t.faded?t.beam:t.shadow);
    if(!m.near)return;
    const n=max(2,round(u/2.761));
    for(const x of bays(u+1.681,n)){
      face(m,x,z+t.project*.771+.083,(u+1.681)/n,e-.133,.145,t.faded?t.plate:trim);
    }
    const a=[u*.5-.125,e-.696,z-.111],b=[u*.5+1.57,e+.043,z+1.541];
    m.beam(a,b,.267,t.shadow);
    m.beam(shift(a,.141),shift(b,.146),.176,t.bracket);
  });
  // Exposed tie beams, kingposts and the two sloping principal rafters.
  const ridge=e+min(1.219,d*.237);
  m.box(0,0,2*gable,.241,ridge-.238,ridge+.012,t.beam);
  for(const x of xx){
    m.frame(x,0,PI/2,()=>{
      paintedTie(m,t,0,0,d+.522,e-.682,.372,.277);
      if(!m.near)return;
      const end=abs(x)>gable,h=end?e+.219:ridge-.17;
      m.box(0,0,.232,.252,e-.33,h,t.post);
      if(end){
        const v=(abs(x)-gable+.238)*Math.sign(x);
        m.beam([0,h-.116,0],[0,h+.072,v],.222,t.beam);
        m.box(0,v,.232,.286,e-.284,ridge-.162,t.post);
        m.box(0,v,d+.227,.217,e-.569,e-.272,t.beam);
      }
      m.box(0,0,.373,.372,e-.311,e-.075,t.bracket);
      for(const s of sides){
        const a=[s*d*.518,e-.251,0],b=[0,h,0];
        m.beam(a,b,.219,t.beam);
        m.beam([s*d*.311,e-.437,0],[s*d*.311,e+.29,0],.171,t.shadow);
        for(const u of [.061,.12,.167]){
          m.beam(shift(mix(a,b,u),0,0,.127),shift(mix(a,b,u),.043,0,-.127),.045,t.faded?t.shadow:gold);
        }
      }
    });
  }
  if(!t.label)return;
  // The photographed sign faces the water.
  plaque(m,t,d/2+.414,e-1.083,t.faded?1.22:1.384,t.faded?.447:.528);
}

// Garden trees have forked trunks and shallow tiers of hand-pruned foliage.
function foliage(m,x,y,z,r,h,d,c,n=7){
  const ring=(i,k)=>{
    const a=TAU*i/n,q=.791+.074*cos(i*5.714+z+x);
    return [x+r*q*sin(a),y+h*k*.439+.042*sin(i+z),z+d*q*cos(a)];
  };
  const top=[x-.127*r,y+h,z+.077*d],bot=[x+.09*r,y-h,z-.08*d];
  for(let i=0;i<n;i++){
    const a=ring(i,-1),b=ring(i+1===n?0:i+1,-1),p=ring(i,1),q=ring(i+1===n?0:i+1,1);
    m.tri(top,p,q,tint(c,1.061+.033*sin(i*4.63)));
    m.face(a,b,q,p,c);m.tri(bot,b,a,tint(c,.832));
  }
}
function evergreen(m,x,z,y,h,w,seed=0){
  const a=[x,y-.351,z],b=[x+.069*w,y+.41*h,z-.118*w],c=[x-.104*w,y+.801*h,z+.14*w];
  line(m,[a,b,c],.061*h,0x644632,5);
  m.rect(x,z,.072*h,.072*h,y+h*.58);
  const tones=[0x44613b,0x385640,0x547447];
  for(let i=0;i<7;i++){
    const t=i*2.369+seed;
    const u=x+w*(.619-.049*i)*sin(t),v=z+w*(.552-.036*i)*cos(t);
    const k=y+h*(.398+i*.069);
    if(m.near){
      const p=mix(b,c,i/8);
      m.beam(p,[u,k,v],.033*h,wood,5);
      m.beam([u,k,v],[u+.111*w,k+.084*h,v+.024*w],.021*h,umber);
    }
    foliage(m,u,k+.063*h,v,w*(.679-.035*i),h*.126,w*(.629-.029*i),tones[i%3],m.near?8:6);
  }
  foliage(m,c[0],y+.894*h,c[2],w*.438,h*.129,w*.463,tones[1],m.near?8:6);
}
function rock(m,x,z,y,w,h,d,c,k){
  const n=m.near?6:4;
  const p=(i,t)=>{
    const a=TAU*i/n+k,r=(t?.774:1)*(.92+.108*sin(4.12*i+k));
    return [x+w*(r*sin(a)+.114*t),y+h*(t?.8+.229*cos(i*3.1+k):-.342),z+d*r*cos(a)];
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(p(i,0),p(j,0),p(j,1),p(i,1),c);
    m.tri([x,y+h,z],p(i,1),p(j,1),tint(c,1.11));
  }
}
function lowHedge(m,x,z,y,w,d){
  foliage(m,x,y+.47,m.near?z:z-.132*d,m.near?w:1.175*w,.64,m.near?d:d*1.08,0x55753c,m.near?8:6);
  m.rect(x,z,w*1.36,d*1.31,y+.996);
  if(m.near)for(const s of sides){
    foliage(m,x+s*.46*w,y+.292,z-.431*d,w*.593,.561,d*.626,s===1?olive:ivy,6);
  }
}
function pathLight(m,x,z,y=.025){
  m.box(x,z,.272,.304,y-.076,y+.157,ash);
  m.box(x,z,.132,.115,y+.141,y+.686,iron);
  m.box(x,z,.277,.271,y+.654,y+.937,cream);
  m.rect(x,z,.271,.27,y+.958);
  m.ring(x,z,.262,.261,y+.922,.061,.06,y+1.076,tile,6);
  if(m.near)for(let k=0;k<4;k++)m.frame(x,z,k*PI/2,()=>face(m,0,.167,.173,y+.693,.209,light));
}

function meadow(m,x,z,rx,rz,y=.034){
  const n=16;
  const p=i=>{
    const a=i*TAU/n,d=.94+.057*sin(a*5);
    return [x+rx*d*cos(a),y,z+rz*d*sin(a)];
  };
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i),p((i+1)%n),tint(0x7a8b48,.982+.034*cos(i+z)));
}
function tuft(m,x,z,y,h,c){
  if(!m.near)return;
  for(let i=0;i<5;i++){
    const ang=i*2.38+x*7.12,w=.072+.016*sin(i*2.26+z);
    const u=cos(ang),v=sin(ang);
    m.tri([x+u*w,y,z-v*w],[x-u*w,y,z+v*w],
      [x+.72*h*v,y+h*(.91+.28*sin(z+i*2.615)),z+.72*h*u],tint(c,.89+.134*i/4));
  }
}

// Chongryu Pavilion. The granite curb and grassy bank face the Taedong.
export function chongryu(m){
  const y=.72,e=4.019;
  m.box(0,0,12.087,7.223,-.45,y-.214,0xb5a891,m.near?TEX.stone:0,.779,.271);
  walk(m,0,0,12.314,7.514,y,cream,y-.233);
  paving(m,0,0,12.279,7.478,y+.021,stone,.983);
  for(const s of sides){
    m.frame(0,0,s===1?0:PI,()=>{
      if(s<0)flight(m,0,3.757,3.655,1.856,0,y,4);
      else{
        m.rect(0,3.652,3.871,.188,y-.017);
        if(m.near)for(const x of bays(3.9,6)){
          rock(m,x,3.581,.119,.358,.284,.346,0x8e8574,x+.29);
          m.box(x,3.661,.61,.173,.114,.415+.039*sin(x*8.37),0xa99a82);
        }
      }
      for(const k of sides){
        m.rect(k*3.961,3.648,4.21,.189,y-.017);
        if(s>0)continue;
        m.box(k*1.916,4.083,.204,.659,-.146,.61,stone);
        m.box(k*1.916,4.715,.205,.671,-.144,.393,ash);
        m.box(k*1.916,5.31,.205,.624,-.193,.219,stone);
        m.rect(k*1.916,4.091,.211,.677,.623);
      }
      if(m.near){
        for(const x of bays(11.991,13)){
          face(m,x,3.784,.027,y-.193,.182,null,0x968c7f);
        }
        for(const u of bays(4.101,7))for(const k of sides){
          const x=k*(3.961+u),v=.159+.034*sin(x*2.063);
          rock(m,x,3.578,.096,.347,.264,.327,0x8e8574,x);
          m.box(x,3.651,.534,.158,.08,.301+v,0x9d907e);
        }
      }
    });
    m.frame(0,0,s*PI/2,()=>{
      flight(m,-.27,6.157,2.491,1.711,0,y,4);
      m.rect(-2.564,6.065,1.996,.161,y-.012);
      m.rect(2.359,6.065,2.678,.161,y-.012);
    });
  }
  timber(m,river,10.04,5.289,y,e,.184,3.942);
  paljak(m,river,14.988,10.096,e,2.094);

  // Paving follows the riverside curb. Keep the service lane on the
  // uphill side open, including its curves at both ends of the site.
  m.box(0,-6.03,17.625,1.891,-.175,m.near?.04:.066,m.near?ash:stone);
  paving(m,0,-6.03,17.601,1.887,.066,stone,1.146);
  meadow(m,0,6.781,7.187,4.815);
  for(let i=0;i<44;i++){
    const x=6.064*sin(i*3.51),z=3.921+.34*sin(i*7.723);
    tuft(m,x,z,.02,.118+.068*cos(x*4.09),leaf);
  }
  for(const [x,z,r] of [[-5.847,4.713,.87],[-5.156,4.901,.51],[-4.376,4.372,.61],
    [4.243,6.371,.741],[4.629,5.702,.798],[4.159,4.884,.472]]){
    lowHedge(m,x,z,.03,r,.841*r);
  }
  for(const s of sides){
    m.frame(8.261*s,.624,0,()=>{
      m.box(0,0,1.978,11.51,-.161,m.near?.025:.051,m.near?ash:stone);
      paving(m,0,0,1.971,11.451,.051,stone,.968);
    });
    pathLight(m,s*7.112,-4.802);
    for(const [x,z,r] of [[10.452,-.823,1.172],[11.26,1.217,.963],[10.152,2.197,.718]]){
      lowHedge(m,s*x,z,.03,r,r*.949);
    }
  }
  // The small pale marker is visible at the end of the pavilion. No
  // text is invented for its unreadable face.
  m.frame(-6.858,-3.375,-.398,()=>{
    m.box(0,0,1.313,.632,-.174,.267,ash);
    m.box(0,0,1.111,.414,.24,1.502,stone);
    m.box(0,0,1.237,.533,1.474,1.595,cream);
    m.rect(0,0,1.322,.633,1.596);
    if(m.near){
      face(m,0,.223,.983,.358,1.059,null,0xc1b8a9);
      face(m,0,.247,.94,.391,.993,null,0xd4cfbe);
    }
  });
  for(const [x,z,h,w] of [[-11.759,-2.718,5.661,2.549],[-12.876,4.715,6.312,2.317],
    [-10.157,7.752,4.83,2.017],[13.087,-2.614,6.24,2.411],[13.431,4.861,5.99,2.422]]){
    evergreen(m,x,z,.021,h,w,x+z);
  }
}

// The pond and the open dancing court at Aeryon. The water outline follows
// OSM way 922504757 with the masonry at the north edge set into the bank.
const shore=[[-10.66,20.87],[-9.63,22.63],[.59,21.95],[7.28,21.5],[8.73,19.42],
  [10.34,17.12],[11.42,7.81],[9.32,6.24],[6.2,5.19],[-4.67,5.72],
  [-7.4,9.27],[-10.74,17.5]];
function gardenPond(m){
  const surface=.061;
  const map=([x,,z])=>uv(3.6+120*(x+10.66)/22.08,207.3+45.3*(z-5.19)/17.44);
  const n=shore.length;
  m.block(shore,1.21);
  for(let i=0;i<n;i++){
    const a=shore[i],b=shore[(i+1)%n];
    const p=([x,z],k)=>[x*k,surface,13.94+(z-13.94)*k];
    const hub=p(a,0),inset=i=>.76+.062*cos(i*4.357);
    const q=p(a,inset(i)),r=p(b,inset((i+1)%n));
    const t=p(a,1),u=p(b,1);
    m.tri(hub,q,r,0xcde0ba,TEX.tower,[hub,q,r].map(map));
    m.face(q,t,u,r,i===8?0x6d947e:0x97ba94,TEX.tower,[q,t,u,r].map(map));
    if(i===8)continue;
    run(m,a,b,w=>{
      m.box(0,0,w+.14,.285,-.19,.178,0x897d64);
      if(!m.near)return;
      const count=max(2,round(w/.536));
      for(let j=0;j<count;j++){
        const x=w*((j+.5)/count-.5);
        const seed=x*5.24+3.61*i;
        const h=.23+.093*cos(seed*2.31);
        const d=.33+.043*sin(seed*1.32);
        rock(m,x,-.093,.04,w/count*.711,h,d,j%3?0x938973:0x7e7d5f,seed);
        tuft(m,x,.214,.139,.323+.102*sin(seed),j%3?leaf:olive);
      }
    });
  }
  if(!m.near)return;
  // Flecks of sky and small ripples between the reed beds, confined to
  // the surface. No copies of the pavilion or the trees below ground.
  for(let i=0;i<68;i++){
    const x=6.8*sin(i*2.78),z=14.956+4.421*sin(3.631*i);
    const w=.431+.244*sin(6.19*i),c=i%5?0x688d78:0x99ae9e;
    m.tri([x-w,.084,z],[x+w,.084,z-.09],[x+.022,.088,z+.05],c);
  }
  for(const [x,z] of [[-6.351,11.42],[-8.07,19.24],[6.463,19.832],[8.436,10.215]]){
    for(let i=0;i<10;i++){
      const u=x+.823*cos(i*2.323+x),v=z+.701*sin(i*4.399);
      const r=.148+.057*sin(i*3.94);
      const p=j=>[u+r*cos(TAU*j/8),.106,v+r*.722*sin(TAU*j/8)];
      for(let j=0;j<7;j++)m.tri([u,.121,v],p(j),p(j+1),i%2?leaf:green);
      if(i%4===0)for(let j=0;j<5;j++){
        const a=TAU*j/5;
        m.tri([u+.037*cos(a),.132,v+.037*sin(a)],[u+.046*sin(a),.169,v-.046*cos(a)],
          [u+.101*cos(a),.238,v+.106*sin(a)],j%2?0xffdfcf:0xe79a92);
      }
    }
  }
}
function rail(m,w,n,y){
  m.box(0,0,w+.134,.163,y+.518,y+.61,cream);
  m.box(0,0,w+.115,.094,y+.232,y+.286,ash);
  m.rect(0,0,w+.142,.207,y+.646);
  for(let i=0;i<=n;i++){
    const x=w*(i/n-.5);
    m.box(x,0,.108,.127,y-.071,y+.556,stone);
    if(!m.near)continue;
    // Short stepped foot and bracket under the cap rail.
    m.box(x,0,.169,.212,y-.052,y+.122,cream);
    m.box(x,0,.143,.171,y+.091,y+.192,stone);
    m.box(x,0,.162,.163,y+.431,y+.517,cream);
    m.box(x,0,.207,.194,y+.487,y+.552,stone);
  }
}
function willow(m,x,z,h,w,seed){
  const trunk=0x5d4b36;
  const a=[x,-.382,z],b=[x-.091*w,.341*h,z+.136*w],d=[x+.019*w,.611*h,z+.074*w];
  line(m,[a,b,d],.482,trunk,6);
  m.rect(x,z,.593,.59,.47*h);
  const shades=[0x90a751,0x859541,0x93a34d,0x9ba957,0x758e47];
  const branches=9;
  for(let i=0;i<branches;i++){
    const k=i*2.406+seed,u=cos(k),v=sin(k);
    const f=mix(b,d,.123+.862*i/branches);
    const t=w*(.842-.041*i);
    const end=[x+t*u,h*(.671+.024*i+.049*sin(k)),z+t*v];
    const rise=shift(mix(f,end,.561),.136*h,-.106*v,.111*u);
    line(m,[f,rise,end],.162,trunk);
    foliage(m,...end,.432*w,.093*h,.369*w,shades[i%5],6);
    for(const j of m.near?[0,1,2,3,4,5]:[0,1,2,4,5]){
      const angle=k+(j-2.5)*.583,r=.429*w;
      const p=shift(end,-.023*h,.071*w*cos(angle),.091*w*sin(angle));
      const q=shift(end,-.057*h,r*cos(angle),r*sin(angle));
      const drop=h*(.271+.187*cos(i+j*2.724+seed));
      const tip=shift(q,-drop,.151*u,-.174*v);
      const c=shades[(i+j)%5];
      const wing=(p,t)=>shift(p,0,t*sin(angle),-t*cos(angle));
      m.tri(p,wing(q,m.near?.104:.237),wing(q,m.near?-.104:-.237),c);
      m.tri(wing(q,m.near?.104:.237),tip,wing(q,m.near?-.104:-.237),c);
      if(!m.near)continue;
      const half=mix(q,tip,.647);
      const left=shift(half,.038,-.078*v,.074*u),right=shift(half,.034,.087*v,-.084*u);
      m.tri(q,left,right,tint(c,.927));
      m.tri(left,shift(tip,-.148,.057*u,.179*v),right,tint(c,1.072));
      m.tri(wing(q,.177),shift(tip,.271,.33*v,-.219*u),wing(half,.089),leaf);
    }
  }
  foliage(m,d[0],.928*h,d[2],.512*w,.128*h,.541*w,shades[0],6);
}
// A single thin limb over the east bank. Side twigs descend in curved
// strings from the fork, keeping the stone landing and view open.
function pondBough(m,x,z,h,w){
  const limb=[[x-.091*w,.341*h,z+.136*w],[x-1.134,4.543,z-.773],[x-3.73,5.423,z-2.063],
    [x-5.468,5.213,z-3.882],[x-8.123,5.663,z-4.667],[x-10.341,5.156,z-6.146]];
  for(let i=1;i<limb.length;i++){
    const a=limb[i-1],b=limb[i];
    m.beam(a,b,.231-.036*i,wood,5);
    if(i===1)continue;
    for(let k=0;k<3;k++){
      const phase=2.713*i+4.373*k;
      const p=mix(a,b,k*.269+.198+.101*sin(phase)),s=(i+k)%2?1:-1;
      const u=shift(p,.097+.376*cos(phase),-.615-.247*cos(.781*phase),s*(.683+.391*sin(1.617*phase)));
      const t=shift(u,-.032+.297*sin(1.517*phase),-.849-.397*sin(phase),s*(.784+.573*cos(.81*phase)));
      if(m.near){
        m.beam(p,u,.064,0x54422e);
        m.beam(u,t,.039,0x715436);
      }else m.tri(p,shift(u,.063,.061),t,0x6f733d);
      for(let j=0;j<8;j++){
        const w=j*3.81+i*1.286+k;
        const f=j<3?mix(p,u,.157+j*.274):mix(u,t,.137+(j-3)*.202);
        const d=.719+.317*cos(w)+.234*sin(1.714*w);
        const c=[0x658347,0x6f743c,0x7b8644,0x99a256][(i+j+k)%4];
        const mid=shift(f,-.392*d,-.161,.077*sin(w));
        const end=shift(f,-d,-.199,.162*cos(w));
        if(!m.near){
          if(j%2===0)m.tri(f,shift(f,0,.126,.136),end,c);
          continue;
        }
        m.face(f,shift(f,0,.046,.062),shift(mid,.026,.064,.027),mid,c);
        m.tri(mid,shift(mid,.026,.064,.027),end,c);
        for(let h=0;h<4;h++){
          const r=mix(mid,end,h*.17),s=h%2?1:-1;
          m.tri(r,shift(r,.047,.064,.032),shift(r,-.134,-.071,s*.121),tint(c,h%2?1.22:.878));
        }
      }
    }
  }
}
function blossom(m,x,z,h,w,seed){
  const root=[x,-.221,z],limb=[x+.144*w,.471*h,z-.082*w];
  m.beam(root,limb,.228,umber,5);
  m.rect(x,z,.314,.313,.469*h);
  for(let i=0;i<8;i++){
    const a=i*2.393+seed;
    const p=[x+w*(.812-.089*i)*sin(a),(.556+.052*i)*h,z+w*.659*cos(a)];
    const fork=shift(mix(limb,p,.468),.088*h,.256*cos(a),.243*sin(a));
    line(m,[mix(root,limb,.402+.073*i),fork,p],.109,wood);
    foliage(m,...p,.48*w,.129*h,.413*w,i%2?0xd4d8ad:0xe5ddbe,m.near?6:5);
    if(!m.near)continue;
    for(let j=0;j<15;j++){
      const k=j*2.399+a,u=.336*w*sin(k),v=.298*w*cos(k);
      const q=shift(p,.069*h*sin(k*6.239),u,v);
      const c=j%3?0xfff6e9:0xffdfc9;
      m.tri(shift(q,-.093,-.144,.068),shift(q,.047,.108,.13),shift(q,.137,-.024,-.087),c);
      m.tri(shift(q,-.126,.064,-.123),shift(q,.013,-.151,.071),shift(q,.178,.153,.062),c);
    }
  }
}

export function aeryon(m){
  const y=.68,e=3.812;
  // A broad stone court meets the lower step on three sides.
  walk(m,-.107,-2.349,19.582,12.683,.119,ash);
  walk(m,-.107,-2.349,18.914,12.071,.234,0xb8b1a7,.07);
  paving(m,-.107,-2.349,18.892,12.061,.257,0xbcb8af,1.053);
  walk(m,0,.994,11.341,9.18,.456,0x9a9487);
  walk(m,0,1.153,10.668,8.749,y,stone,.369);
  paving(m,0,1.153,10.653,8.734,y+.022,0xbab5aa,.884);
  for(const s of sides){
    m.frame(s*5.449,4.253,PI/2,()=>rail(m,2.248,3,y));
    m.box(s*5.486,4.288,.341,2.45,.412,y,0xb3afa5);
    m.rect(s*5.487,4.391,.328,2.191,y+.132);
  }
  m.box(0,5.487,11.348,.352,-.255,.493,0x77796b,m.near?TEX.stone:0,.785,.286);
  m.box(0,5.418,11.328,.538,.481,y,0xc4c0b0);
  m.frame(0,5.389,0,()=>rail(m,10.89,17,y));
  if(m.near){
    for(const [w,d,z,h] of [[10.668,8.749,1.153,y],[11.341,9.18,.994,.456]]){
      for(let k=1;k<=3;k++)m.frame(0,z,k*PI/2,()=>{
        const u=k%2?d:w,b=k%2?w:d;
        for(const x of bays(u,round(u/.743))){
          face(m,x,b*.5+.02,.024,h-.198,.177,null,0x746e63);
        }
        face(m,0,b*.5+.021,u-.012,h-.048,.034,null,0xc2bfb7);
      });
    }
    for(const x of bays(11.286,15))face(m,x,5.714,.024,.467,.193,null,0x8a8270);
    for(const x of bays(10.691,13))face(m,x,5.691,.043,.092,.342,null,0x696b62);
  }
  timber(m,lotus,7.834,4.503,y,e,.172,2.697);
  paljak(m,lotus,11.966,8.758,e,1.774);
  gardenPond(m);

  // Leave both mapped walks open between the garden and the foot of the hill.
  for(const s of sides){
    meadow(m,14.341*s,11.675,6.917,11.284);
    meadow(m,7.374*s,-12.42,7.379,4.148);
    pathLight(m,s*10.061,-5.075);
    pathLight(m,s*9.676,s<0?23.392:25.798);
  }
  for(const [x,z,h,w] of [[-15.39,7.121,8.621,4.201],[9.437,19.817,8.841,4.016]]){
    willow(m,x,z,h,w,x+z);
    if(x>0)pondBough(m,x,z,h,w);
  }
  for(const [x,z,h,w] of [[-10.571,.826,5.33,2.74],[9.926,5.693,5.389,2.545]]){
    blossom(m,x,z,h,w,x);
  }
  for(const [x,z,h,w] of [[-6.619,-12.723,7.742,2.863],[1.876,-12.819,5.796,2.612],
    [11.08,-11.964,9.021,2.871],[-7.659,8.531,4.754,1.828],[-14.641,16.317,4.387,1.996],
    [11.76,13.452,3.434,1.768],[15.971,10.671,5.941,2.706],[-15.892,20.784,6.586,2.402]]){
    evergreen(m,x,z,.01,h,w,z);
  }
  for(const [x,z,r] of [[-5.927,5.763,.541],[-6.789,7.296,.629],[-7.967,8.686,.716],[-9.162,12.278,.968],
    [-10.072,15.643,.629],[-9.631,21.322,1.071],[-9.522,22.818,.918],[6.873,5.823,1.037],
    [8.674,6.754,1.232],[10.281,7.771,1.417],[11.833,10.169,1.32],[10.688,17.271,1.183],
    [8.747,20.287,1.422],[7.727,21.721,.982],[-7.642,-9.734,1.219],[7.863,-10.149,1.777]]){
    lowHedge(m,x,z,.167,r,r*.94);
  }
}

// Chongum. The restored gatehouse sits over a skewed pair of walls. The
// road axis is 1.13 m west of the mapped roof's centre, so the arch is
// offset but the span of the roof and the road both retain their positions.
const radius=2.223,spring=2.396,band=.391,deep=3.345,plinth=7.041;
const left=5.668,right=6.63,portal=-1.126;
const wallColors=[0xc4ad89,0xd5bb8a,0xceb17f,0xb8a487,0xdbc59d,0xdac599,0xcab99b];
function stoneColor(i,j,s){
  const k=round(126+117.13*sin(i*.781+j*1.981+s));
  return wallColors[k%wallColors.length];
}
// Each course follows the edge of the voussoirs. Broader stones below
// the spring give way to smaller weathered masonry near the parapet.
function courses(m,s,w,lit){
  // Local light falloff from the two low curb lamps on the approach.
  const glow=([x,y])=>uv(202+46*min(1,abs(x)/w),149.4+5.9*(1-min(1,max(0,y/plinth))));
  const outer=radius+band;
  const layers=[-.133,.219,.689,1.083,1.546,1.927,spring,
    2.742,3.063,3.39,3.719,4.036,4.342,4.593,4.806,spring+outer,
    5.319,5.631,5.918,6.17,6.486,6.701,6.968];
  const edge=h=>h<=spring?outer:Math.sqrt(max(0,outer*outer-(h-spring)**2));
  const z=deep+.063;
  for(let j=0;j<layers.length-1;j++){
    const bot=layers[j]+.016,top=layers[j+1]-.017;
    const u=edge(layers[j]),v=edge(layers[j+1]);
    const n=max(3,round((w-(u+v)/2)/(j<6?1.139:.809)));
    const t=k=>k===0?0:k===n?1:(k+.222*sin(k*.829+j*3.068+s))/n;
    for(let i=0;i<n;i++){
      const k=t(i),l=t(i+1);
      const x=(g,t,p)=>s*((t===0?g:u)+(w-u)*t+p);
      const d=.017*sin(i*1.319+j*2.177+s);
      const bump=.026*cos(j*7.63+i*2.532);
      const a=[x(u,k,.016),bot+d,z+bump],b=[x(u,l,-.016),bot-d*.48,z+bump];
      const c=[x(v,l,-.016),top-d*.77,z+bump],q=[x(v,k,.016),top+.692*d,z+bump];
      const tone=tint(stoneColor(i,j,s),.992+.069*sin(j*2.57));
      if(lit)m.face(a,b,c,q,tone,TEX.tower,[a,b,c,q].map(glow));
      else m.face(a,b,c,q,tone);
      m.face(a,b,shift(b,-.01,0,-.065),shift(a,-.01,0,-.065),tint(tone,.627));
      m.face(q,c,shift(c,.017,0,-.052),shift(q,.017,0,-.052),tint(tone,1.11));
      if((i+j*2)%4)continue;
      const h=mix(a,q,.434);
      m.tri(shift(h,.024,s*.085,.028),shift(h,.071,s*.121,.028),
        shift(mix(h,c,.357),-.068,0,.03),tint(tone,.78));
    }
  }
}
function vault(m){
  const n=m.near?23:13;
  const at=(j,r,z)=>[r*cos(PI*j/n),spring+r*sin(PI*j/n),z];
  const fill=m.near?0x8e795d:0xd0bb90;
  for(const s of sides){
    const w=s>0?right:left;
    m.box(s*(w+radius)/2,0,w-radius,2*deep,-.511,plinth-.16,fill);
    m.rect(s*(w+radius-.043)/2,0,w-radius+.043,2*deep+.175,plinth);
    // Stone returns, the inside of the lower jambs, and both side elevations.
    m.frame(s*(w+radius)/2,0,s*PI/2,()=>{
      for(const k of sides)m.frame(0,0,k<0?PI:0,()=>{
        const h=k>0?spring+.024:plinth-.152,r=(w-radius)*.5+.021;
        const c=k>0?0xbeaca0:0xf0e2c9;
        for(let i=0;i<2;i++){
          const u=deep*(i-.5);
          const rows=k>0?2:4;
          for(let j=0;j<rows;j++){
            face(m,u,r,deep,(h+.219)*j/rows-.219,(h+.219)/rows,blocks,c);
          }
        }
      });
    });
  }
  const cap=4.824;
  m.box(0,0,radius*2,deep*2,cap,plinth-.162,fill);
  for(let i=0;i<n;i++){
    const a=at(i,radius,deep),b=at(i+1,radius,deep);
    const low=min(a[1],b[1]);
    if(i%2===0){
      const q=at(min(i+2,n),radius,deep);
      m.rect((a[0]+q[0])/2,0,a[0]-q[0],deep*2,plinth,min(low,q[1]));
    }
    for(const s of sides){
      const p=at(i,radius,s*deep),q=at(i+1,radius,s*deep);
      m.face(p,q,[q[0],cap,q[2]],[p[0],cap,p[2]],fill);
    }
    m.face(a,b,at(i+1,radius,-deep),at(i,radius,-deep),0x594738);
    if(!m.near)continue;
    // A full masonry intrados is visible while walking below the gate.
    const count=i%2?7:8;
    for(let j=0;j<count;j++){
      const z=deep*(2*j/count-1)+.021,u=deep*(2*(j+1)/count-1)-.021;
      const r=radius-.036;
      const c=tint(stoneColor(i,j,4),.697+.144*abs((z+u)/(2*deep)));
      m.face(at(i+.043,r,z),at(i+.957,r,z),at(i+.957,r,u),at(i+.043,r,u),c);
    }
  }
  const w=left+right,x=(right-left)/2;
  m.box(x,0,w+.118,2*deep+.236,plinth-.177,plinth,0xc5b598);
  paving(m,x,0,w-.051,2*deep+.163,plinth+.026,0xb8aa91,.879);
  for(const f of sides)m.frame(0,0,f<0?PI:0,()=>{
    if(m.near)for(const s of sides)courses(m,s,s*f===1?right:left,f===1);
    else{
      face(m,0,deep+.048,radius*2,cap,plinth-cap-.162,blocks);
      for(const s of sides){
        const w=s*f===1?right:left;
        for(let j=0;j<4;j++)face(m,s*(w+radius)/2,deep+.048,w-radius,j*1.719,1.719,blocks);
      }
    }
    for(const s of sides){
      const w=radius+band;
      for(let j=0;j<5;j++){
        const h=spring/5;
        const u=s*(radius-.039),v=s*(w+.012*(j%2));
        const a=j*h+.007,b=(j+1)*h-.007;
        const c=tint(stoneColor(j,1,s),1.062);
        const z=deep+.116;
        face(m,(u+v)/2,z,abs(u-v),a,b-a,null,c);
        m.face([u,a,z],[u,b,z],[u,b,z-.194],[u,a,z-.194],tint(c,.829));
      }
      m.box(s*(radius+band*.493),deep+.063,band+.193,.258,spring-.127,spring+.016,stone);
    }
    for(let i=0;i<n;i++){
      const mid=i===(n-1)/2,r=radius-.042,u=radius+band+(mid?.177:0);
      const z=deep+(mid?.182:.123);
      const inset=m.near?.056:.041;
      const a=at(i+inset,r,z),b=at(i+1-inset,r,z),c=at(i+1-inset,u,z),d=at(i+inset,u,z);
      const tone=mid?0xecdbb6:tint(stoneColor(2,i,f),1.11);
      m.face(a,b,c,d,tone);
      m.face(a,b,shift(b,0,0,-.196),shift(a,0,0,-.196),tint(tone,.733));
      if(!m.near)continue;
      m.face(d,c,shift(c,0,0,-.147),shift(d,0,0,-.147),tint(tone,1.046));
      m.face(a,d,shift(d,0,0,-.172),shift(a,0,0,-.172),tint(tone,.894));
      m.face(shift(a,0,0,.025),shift(b,0,0,.025),shift(mix(b,c,.074),0,0,.025),
        shift(mix(a,d,.074),0,0,.025),tint(tone,.878));
    }
    if(m.near)for(const a of bays(w,round(w/.94)))face(m,x*f+a,deep+.144,.028,plinth-.168,.151,null,0x877a62);
  });
}

// Vines hang against the plane of the stone with the older shoots still
// visible between the leaves. Longest stems gather on the east corner.
function creeper(m,x,z,h,drop,w,seed,dry=false){
  const c=dry?0x9b8a49:0x435c39;
  const branch=dry?0x907047:0x5e5736;
  const n=m.near?7:3;
  for(let i=0;i<n;i++){
    const a=seed+i*3.417;
    const d=drop*(.636+.22*sin(i*2.713+seed)+.139*cos(a));
    const u=x+w*((i+.5)/n-.5);
    const p=t=>[u+.155*sin(a+t*6.62),h-d*t,z+(t?.112+.039*cos(a*2.41+9.714*t):.027)];
    if(!m.near){
      m.tri(p(0),shift(p(0),-.061,w*.472),p(1),c);
      continue;
    }
    const b=seq(6,j=>p(j/5));
    for(let j=1;j<b.length;j++){
      const v=shift(b[j-1],0,.043,.024);
      m.face(b[j-1],v,shift(b[j],0,.045,.025),b[j],branch);
      const leaf=tint(c,.901+.291*cos(a*3+j*.461));
      const s=j%2?1:-1;
      const e=shift(mix(b[j-1],b[j],.631),.062,.186*s,.051);
      m.tri(b[j-1],shift(b[j-1],.047,0,.015),e,branch);
      for(let k=0;k<(dry?1:3);k++){
        const r=(dry?.081:.116)+.031*sin(k+j+a);
        const t=2.095*k+a;
        const p=shift(e,.059*cos(t),.086*sin(t),.023*k);
        m.face(p,shift(p,-r,-.613*r,.038),shift(p,-1.763*r,.082*sin(a+k),.076),
          shift(p,-.81*r,.714*r,.038),tint(leaf,.931+.154*k));
      }
    }
  }
}
function offsetWall(m,from,to,d,seed){
  run(m,from,to,w=>{
    const a=[7.019,6.918,6.809,6.731,6.179,4.867,3.534,2.113],n=a.length-1;
    const X=i=>w*(i/n-.5);
    const edge=(i,s,h)=>[X(i),h,s*(d-.284*i/n)];
    const side=(i,s,t)=>edge(i,s,-.751+(a[i]+.751)*t);
    for(let i=0;i<n;i++){
      const j=i+1;
      const p=edge(i,1,a[i]),q=edge(j,1,a[j]),r=edge(j,-1,a[j]),u=edge(i,-1,a[i]);
      m.face(p,q,r,u,0x9c9868);
      m.block([p,q,r,u].map(([x,,z])=>[x,z]),a[i]+.088);
      for(const s of sides){
        const count=m.near?max(2,round((a[j]+.897)/1.579)):2;
        for(let k=0;k<count;k++){
          const v=k/count,t=(k+1)/count;
          const patch=blocks.map(([x,y])=>[x*.5+(i%2?.497:.256),y]);
          const c=tint(0xeae3d6,.921+.061*sin(1.431*k+i));
          m.face(side(i,s,v),side(j,s,v),side(j,s,t),side(i,s,t),c,TEX.tower,patch);
        }
        const v=edge(i,s,a[i]),t=edge(j,s,a[j]);
        m.beam(v,t,.213,0xbdae92);
        if(!m.near)continue;
        for(let k=0;k<6;k++){
          const [x,y,z]=mix(v,t,(k+.367)/6);
          tuft(m,x,z,.043+y,.291+.12*cos(k*1.441+seed),k%3?leaf:olive);
        }
      }
    }
    for(const i of [0,n])m.face(side(i,1,0),side(i,-1,0),side(i,-1,1),side(i,1,1),0xd2c2a1,TEX.tower,blocks);
    m.frame(0,0,PI,()=>{
      for(const i of [1,2,3,4,5]){
        creeper(m,-X(i),d-.284*i/n,a[i]-.054,i%2===1?2.3:3.412,1.514,i+seed,i%2===0);
      }
    });
  });
}
function hillside(m,x,z,w,d,h,k){
  const n=m.near?11:7;
  const p=(i,t)=>{
    const u=i*TAU/n,r=1-.414*t+.063*cos(3*u+k);
    return [x+w*cos(u)*r,-.773+t*(h+.773),z+d*sin(u)*r];
  };
  const poly=[];
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    m.face(p(i,0),p(j,0),p(j,1),p(i,1),i%3?0x6f783d:0x817447);
    m.tri([x,h,z],p(i,1),p(j,1),green);
    const [u,,v]=p(i,.239);
    poly.push([u,v]);
    if(m.near){
      const [a,y,b]=p(i,.521);
      rock(m,a,b,y,.582,.817,.694,i%3?0x766e56:0x887351,i+2.68);
      tuft(m,a,b,y+.629,.432,olive);
    }
  }
  m.block(poly,h);
}
function gateBeams(m,y){
  if(!m.near)return;
  // Round purlins and painted sleeves under the open rafters.
  for(const s of sides){
    const z=s*1.137;
    m.beam([-3.654,y+.249,z],[3.654,y+.249,z],.226,pine,8);
    for(const x of span(7.654)){
      const u=x*.869;
      for(const [k,c] of [red,ochre,fir,coral,wood].entries()){
        const a=u-.24+.096*k;
        m.beam([a,y+.249,z],[a+.093,y+.249,z],.252,c,8);
      }
    }
    for(const x of bays(7.328,16)){
      const a=[x,y-.171,s*2.082],b=[x,y+.868,0];
      m.beam(a,b,.134,0x32664e,6);
      m.beam(shift(a,-.072,.153),shift(b,-.072,.153),.105,0xcdbd91);
    }
  }
}

export function chongum(m){
  const e=10.533;
  m.frame(portal,0,0,()=>vault(m));
  timber(m,gate,7.654,4.036,plinth,e,.196,3.179);
  gateBeams(m,e);
  paljak(m,gate,12.302,7.72,e,1.821);

  // Staggered walls return in opposite directions and die into the hill.
  offsetWall(m,[-7.463,2.527],[-16.352,11.543],1.157,-.771);
  offsetWall(m,[4.846,-2.301],[8.813,-15.93],1.061,2.316);
  hillside(m,-13.738,.067,6.387,7.376,4.691,.233);
  hillside(m,-16.324,7.561,3.741,4.447,2.491,1.066);
  hillside(m,10.513,-4.429,4.842,7.67,3.193,1.621);
  hillside(m,10.713,-13.122,3.668,5.013,2.236,-4.228);
  for(const [x,z,y,h,w] of [[-13.11,.132,4.691,7.848,3.219],[-15.669,7.291,2.491,5.513,2.453],
    [-9.986,-7.367,.021,8.347,2.319],[-13.614,-11.693,.021,7.956,3.253],
    [10.733,-3.715,3.193,5.718,2.379],[10.221,-13.367,2.236,6.786,2.714],
    [8.467,6.428,.018,5.142,2.546]]){
    evergreen(m,x,z,y,h,w,z+x);
  }
  for(const [x,h,k,d,seed] of [[-6.127,6.912,3.793,1.131,4.17],[-5.813,5.864,2.168,1.311,2.341],
    [-4.412,6.903,2.378,1.703,1.264],[-3.612,5.934,1.43,.851,.553],[-2.581,6.798,1.133,1.413,.852],
    [-.928,4.968,.519,1.117,2.733],[.261,6.831,1.197,2.073,2.264],[3.321,6.94,1.235,1.898,7.641],
    [4.712,6.962,2.843,1.316,3.135],[4.968,6.858,3.877,.801,1.63],[5.053,4.773,4.121,.702,.522]]){
    creeper(m,x,deep+.008,h,k,d,seed,x<-1.76||x>-.542&&x<4.151);
  }
  for(const s of sides)m.frame(5.537,0,-PI/2,()=>{
    creeper(m,2.333*s,0,6.872,5.911,1.92,1.3+s);
    creeper(m,1.091*s,0,6.931,3.147,.816,.335-s,true);
  });
  // The pale round fixture by the left jamb is visible in the frontal
  // photograph. Its function and any markings cannot be read.
  if(m.near)m.frame(-6.146,3.954,-.124,()=>{
    m.box(0,0,.084,.083,-.061,1.438,0x445c4b);
    m.rect(0,0,.131,.132,1.592);
    const p=(i,r,z)=>[r*cos(TAU*i/14),1.463+r*sin(TAU*i/14),z];
    for(let i=0;i<14;i++){
      m.face(p(i,.229,0),p(i+1,.229,0),p(i+1,.229,.104),p(i,.229,.104),iron);
      m.tri([0,1.463,.009],p(i,.229,0),p(i+1,.229,0),ash);
      m.face(p(i,.229,.104),p(i+1,.229,.104),p(i+1,.083,.139),p(i,.083,.139),cream);
      m.tri([0,1.463,.123],p(i,.083,.139),p(i+1,.083,.139),iron);
    }
  });
  // Paved verges leave the existing service road and portal unobstructed.
  for(const s of sides){
    m.frame(0,0,s<0?PI:0,()=>{
      const x=s<0?5.661:-5.786,z=s<0?9.086:11.242;
      const w=s<0?2.438:2.351,d=s<0?10.886:15.254,h=s<0?.127:.089;
      walk(m,x,z,w,d,h,0xb1a991);
      paving(m,x,z,w-.014,d-.018,h+.024,0xbeb49d,1.238);
      m.box(x+s*(w/2-.042),z,.168,d-.017,-.071,h+.062,stone);
      if(m.near)for(const u of bays(d-.08,round(d/.696))){
        m.box(x+s*(w/2-.042),z+u,.174,.024,h+.028,h+.082,ash);
      }
      pathLight(m,x-s*1.536,14.194);
      for(const z of [7.293,9.553,11.167]){
        const k=abs(1.063+.214*cos(z*2.14));
        lowHedge(m,x-s*2.361,z,.014,k,k*.834);
      }
    });
    const w=s<0?1.462:2.579,d=s<0?10.041:11.172;
    m.frame(2.462+w/2,s*(14.786-d/2),0,()=>{
      walk(m,0,0,w,d,.082,0xb3aa93);
      paving(m,0,0,w-.043,d-.033,.113,0xc2b99f,1.481);
      m.box(.056-w/2,0,.089,d-.012,-.117,.149,stone);
      if(m.near)for(const z of bays(d,round(d/.819)))m.box(.056-w/2,z,.114,.027,.111,.171,ash);
    });
  }
  if(m.near)for(const s of sides){
    const x=portal+(s===1?4.071:3.461)*s;
    m.box(x,3.806,.293,.264,.052,.193,iron);
    face(m,x,3.963,.237,.122,.049,light);
    m.face([x-.102,.214,3.873],[x+.102,.214,3.873],[x+.102,.195,3.721],[x-.102,.195,3.721],white,TEX.tower,light);
  }
  meadow(m,8.924,9.652,4.118,6.453);
  for(const [x,z,r] of [[6.298,3.861,.818],[6.531,5.612,1.629],[7.987,8.351,1.227],
    [7.621,10.363,.981],[8.663,11.271,1.315]]){
    lowHedge(m,x,z,.171,r,r*.863);
  }
}
