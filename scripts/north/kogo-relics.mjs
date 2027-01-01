// Remains at two separate heights on the Taesong ridge. The Somun lookout
// follows the mapped footprint. Its eaves and the modern stairs are inferred.
import { PI, TAU, sin, cos, abs, min, max, mix, tint, TEX } from './model-kit.mjs';

const signs=[-1,1],seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const white=0xffffff,wood=0x836a55,limestone=0xe9e4d9;
const pine=0x527049,grass=0x9bab59,leaf=0x91ae53,sedge=0xb1a552,moss=0x74854c;
const fracture=[4,4,76,45],courses=[87,3,114,78],bark=[208,4,44,41];
const straw=[4,56,76,25],twig=[208,52,44,29],water=[4,87,86,63];
const flags=[96,87,77,64],tile=[178,86,76,46],lotus=[179,135,74,18];
const marks=[[4,158,22,94],[32,158,94,94],[133,158,119,94]];
const jade=0x27766a,scarlet=0xaa4337,indigo=0x233c45,ivory=0xf4f1de;
const polar=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)];
const floor=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
const front=(x,z,w,y,t)=>[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z]];
function noise(a,b=1){
  const v=24928.73458*sin(164.91*a+74.629*b+.51);
  return v-Math.floor(v);
}
function uv([x,y,w,h],u,v){
  return [(x+w*u-2.304)/251.392,1-(y+h*(1-v)-2.304)/251.392];
}
function panel(m,p,patch,c=white,x=0,y=0,w=1,h=1){
  m.face(...p,c,TEX.dorm,[uv(patch,x,y),uv(patch,x+w,y),uv(patch,x+w,y+h),uv(patch,x,y+h)]);
}
function triangle(m,p,patch,c,q=[[0,0],[1,0],[.44,1]]){
  m.tri(...p,c,TEX.dorm,q.map(a=>uv(patch,...a)));
}
function band(m,a,b,c,patch){
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,p=[a[i],a[j],b[j],b[i]];
    if(patch)panel(m,p,patch,c);
    else m.face(...p,c);
  }
}
function seed(x,z){
  let n=0;
  return ()=>noise(x+.397*n++,z);
}
// A small five-sided scree fragment. A shallow top catches light even at ground level.
function shale(m,x,y,z,w,d,h,c){
  const a=x*7-z*.45,q=seq(5,i=>{
    const u=a+TAU*i/5;
    return [x+w*cos(u),y-h*.17,z+d*sin(u)];
  });
  const tip=[x+w*.17,y+h,z+d*.26];
  for(let i=0;i<5;i++)triangle(m,[q[(i+1)%5],q[i],tip],fracture,tint(c,.83+noise(a,i)*.36));
}
function tuft(m,x,y,z,h,c){
  const r=seed(x,z);
  for(let i=0;i<4;i++){
    const a=(i+r()*.81)*1.571,u=x+h*(r()-.5)*.6,v=z+h*(r()-.5)*.59;
    const w=h*.183+.023,t=h*(.6+.5*r());
    triangle(m,[polar(u,y-.07,v,w,a),polar(u,y-.07,v,-w,a),polar(u,y+t,v,h*.69,a+1.1)],
      straw,tint(c,.84+r()*.4));
  }
}
function canopy(m,x,y,z,r,h,c,n=6){
  if(!m.near)n=min(n,5);
  const a=x*5.4+z,edge=seq(n,i=>polar(x,y+h*(noise(i,a)*.18-.1),z,r*(.75+noise(a,i)*.36),a+i*TAU/n));
  for(let i=0;i<n;i++){
    const j=(i+1)%n,t=tint(c,.86+noise(x+i,z)*.38);
    triangle(m,[edge[j],edge[i],[x-.09*r,y+h*.6,z+.11*r]],twig,tint(t,1.18));
    triangle(m,[edge[i],edge[j],[x+.18*r,y-h*.4,z]],twig,tint(t,.84));
  }
}
// Eccentric trunks and low horizontal pine branches on the windward slope.
function tree(m,x,y,z,h,r,evergreen=false,lean=0,tone=leaf){
  const a=x*2+.37*z,root=[x,y-.42,z],c=evergreen?pine:tone;
  const fork=[x+lean*.47,y+.348*h,z+.12*sin(a)],top=[x+lean,y+.934*h,z+.53*sin(a)];
  const w=min(.562,h*.038),hue=tint(wood,evergreen?.84:.72);
  m.rect(x,z,w,w,y+.48*h);
  if(m.near){
    const circle=(p,r)=>seq(6,i=>polar(...p,r,a-TAU*i/6));
    band(m,circle(root,w*.67),circle(fork,w*.48),hue,bark);
    band(m,circle(fork,w*.48),circle(top,.061),hue,bark);
    for(let i=0;i<4;i++){
      const p=polar(x,y-.2,z,w*1.65,a+i*1.571);
      m.beam(p,mix(root,fork,.199),w*.334,hue,3);
    }
  }else m.beam(root,top,w*.9,hue,3);
  for(let i=0;i<6;i++){
    const b=a+i*2.401,u=i/6;
    const p=mix(fork,top,.04+.74*u);
    const q=polar(p[0],p[1]+h*(evergreen?.09:.145),p[2],r*(.52-.12*u),b);
    const d=polar(q[0],q[1]+h*(evergreen?.095:.159),q[2],r*(.27+.13*noise(i,a)),b+.27);
    const e=polar(q[0],q[1]+h*(evergreen?.086:.123),q[2],r*.45,b-.874);
    if(m.near){
      m.beam(p,q,.105*(1-u*.4),hue,4);
      m.beam(q,d,.066,hue,3);
      m.beam(q,e,.067,tint(hue,.92),3);
    }else{
      const from=mix(root,top,.41+.399*u);
      m.tri([from[0],from[1]-.16,from[2]],from,d,hue);
      m.tri([from[0],from[1]-.11,from[2]],from,e,hue);
    }
    const draw=()=>{
      const t=tint(c,.98+.26*noise(a,i));
      canopy(m,...d,r*(.554-.148*u),h*(evergreen?.129:.254),t);
      canopy(m,...e,r*.37,h*(evergreen?.117:.172),tint(t,.94),5);
    };
    if(evergreen)draw();else m.foliage(draw);
  }
  const crown=()=>canopy(m,...top,r*.58,h*(evergreen?.162:.229),tint(c,1.05));
  if(evergreen)crown();else m.foliage(crown);
}
function bush(m,x,y,z,h,c){
  const a=x*.42+9*z;
  if(m.near){
    for(let i=0;i<3;i++)m.beam([x,y-.09,z],polar(x,y+.61*h,z,h*.4,a+i*2.09),.052,wood,3);
  }
  m.foliage(()=>{
    canopy(m,x,y+.51*h,z,h*.76,h,c);
    for(let i=0;i<3;i++){
      const p=polar(x,y+.39*h,z,h*.61,a+2.09*i);
      canopy(m,...p,h*.441,h*.68,tint(c,1.04),4);
    }
  });
}
// Steles pictured on the upper walk and beside the pool.
function plaque(m,pond){
  const base=pond?.632:.048;
  const c=pond?0xa19483:0xb8b6ad,w=pond?2.12:1.92,b=base+(pond?.49:.91),h=pond?1.34:1.57;
  m.rect(0,0,w+.32,.76,b+h);
  m.box(0,0,w+.44,pond?.94:.86,base-.27,pond?b-.035:.57,c);
  if(!pond){
    m.box(0,0,w+.16,.58,.54,.728,0xdfdcd5);
    m.ring(0,0,.713*(w+.1),.35,.69,.707*w,.26,b,0xeae6db,4,null,PI/4);
  }
  m.box(0,0,w,.204,b-.052,b+h,0xcacbc5);
  if(m.near){
    panel(m,front(0,.13,w,b,b+h),marks[pond?2:1]);
    panel(m,floor(0,0,w,.224,b+h+.032),fracture);
    m.box(0,.123,w-.19,.108,b+.076,b+.117,0xb5b5af);
  }
}
function registerStone(m){
  const h=1.326,w=.276;
  m.rect(0,0,.53,.49,h);
  m.box(0,0,.66,.608,-.08,.127,0xa19b8b);
  m.box(0,0,w,.202,.096,h,0xd6d5cf);
  if(!m.near)return;
  panel(m,front(0,.15,w,.174,h-.036),marks[0]);
  const p=seq(7,i=>[.138*cos(i*PI/6),h+.081*sin(i*PI/6)]);
  for(let i=0;i<6;i++){
    const a=p[i],b=p[i+1];
    m.face([...a,.126],[...b,.126],[...b,-.101],[...a,-.101],0xdeddd6);
    for(const s of signs)m.tri([...a,s*.114],[...b,s*.114],[0,h-.052,s*.114],0xe9e8e2);
  }
}
function stairs(m,w,z,y,b,n,d){
  for(let i=0;i<n;i++){
    const x=z+(i+.5)*d,t=y+(b-y)*i/n;
    m.tread(0,x,w,d+.006,t);
    const top=floor(0,x,w,d,t),rise=(y-b)/n;
    if(m.near)panel(m,top,fracture,tint(0xedeae0,1-.038*(i%2)));
    else m.face(...top,0xd2d2c9);
    const p=front(0,x+d/2,w,t-rise,t);
    if(m.near){
      m.face(...front(0,x+d/2,w,t-rise,t-.051),0xb2afa4);
      m.face(...front(0,x+d/2,w,t-.051,t),0xf6f2e6);
      for(const sign of signs){
        const u=sign*w/2;
        m.face([u,b-.116,x-d/2],[u,b-.116,x+d/2],[u,t,x+d/2],[u,t,x-d/2],0xaca799);
      }
    }else m.face(...p,0xb9b7ad);
  }
  if(m.near)for(const s of signs){
    const u=s*(w*.5+.079);
    m.beam([u,y+.08,z-.02],[u,b+.129,z+n*d+.05],.21,limestone,4);
  }
}
function balustrade(m,x,z,w,angle,y,n){
  m.frame(x,z,angle,()=>{
    m.rect(0,0,w,.134,y+.922);
    m.box(0,0,w-.092,.081,y+.821,y+.917,0xf0efea);
    if(m.near)m.box(0,0,w-.103,.073,y+.194,y+.277,0xd6d9d2);
    for(let i=0;i<n;i++){
      const u=w*(i/n-.5);
      m.box(u,0,.14,.141,y+.077,y+.949,0xe9ebe8);
      if(!m.near)continue;
      m.box(u,0,.194,.19,y-.062,y+.13,0xccccbf);
      m.ring(u,0,.132,.132,y+.9,.083,.083,y+.983,0xe9e8dc,4,0xf7f6f0,PI/4);
    }
  });
}
function column(m,x,z,y,t,pond){
  const r=pond?.164:.18,c=pond?0xc6cdd2:scarlet;
  m.rect(x,z,.482,.482,t+.41);
  if(!m.near){
    m.beam([x,y,z],[x,t,z],r*2,c,5);
    return;
  }
  m.box(x,z,.546,.546,y-.049,y+.164,0xc3beb2);
  m.ring(x,z,.256,.256,y+.164,r+.026,r+.026,y+.287,limestone,8);
  m.disc(x,z,r,y+.262,t-.132,c,12);
  m.disc(x,z,r+.034,y+.266,y+.355,0x605750,8);
  m.disc(x,z,r+.026,t-.422,t-.289,jade,10);
  m.disc(x,z,r+.068,t-.334,t-.218,scarlet,10);
  m.box(x,z,.557,.564,t-.254,t+.054,0x803a33);
  for(let i=0;i<3;i++){
    const b=t+i*.141;
    m.box(x,z,.745+i*.243,.227+i*.071,b,b+.178,i===1?0xc4583c:jade);
    m.box(x,z,.182+i*.067,.68+i*.297,b-.029,b+.145,i===1?jade:0x883d33);
    for(const s of signs)m.box(x+s*(.325+i*.12),z,.145,.463,b+.023,b+.145,0xefd5aa);
  }
}
// A curve at the eave and a second, smaller lift at the ends of the ridge.
function roof(m,w,d,y,rise,pond){
  const k=pond?.752:.51,retreat=pond?w*.759:w*.364;
  const levels=m.near?[0,.21*k,.51*k,.79*k,k,k+(1-k)*.33,k+(1-k)*.68,1]:[0,k,1];
  const surface=(side,dir,s,t)=>{
    const u=w-retreat*min(1,t/k),v=d*(1-t);
    const lift=side?t/k+(1-t/k)*s**4:s**4;
    const h=y+rise*(t*(.568+.432*t)+lift*(.186-.081*t));
    return side?[u*dir,h,s*v]:[s*u,h,dir*v];
  };
  const colour=pond?0xb6bbd2:0xbad1ce;
  for(const dir of signs)for(const side of [false,true]){
    const pos=(s,t)=>surface(side,dir,s,t),edge=s=>pos(s,0);
    const low=(p,h)=>[p[0],p[1]+h,p[2]];
    const n=m.near?2*Math.ceil((side?d:w)/.574):6;
    const l=side?levels.indexOf(k):levels.length-1;
    for(let i=0;i<n;i++){
      const a=-1+2*i/n,b=-1+2*(i+1)/n;
      for(let j=0;j<l;j++){
        const v=levels[j],u=levels[j+1],p=[pos(a,v),pos(b,v),pos(b,u),pos(a,u)];
        const scale=side?d:w,q=min(1,(scale*(b-a))/.99);
        panel(m,p,tile,colour,0,v,q,u-v);
      }
      const a0=edge(a),b0=edge(b);
      m.face(a0,b0,low(b0,-.204),low(a0,-.204),indigo);
      if(!m.near)continue;
      m.face(low(a0,-.204),low(b0,-.204),low(b0,-.266),low(a0,-.266),0xd9ddd4);
      // Painted rafters meet the outside beams, below the lip of the roof.
      const under=s=>{
        const [x,,z]=edge(s);
        return [side?dir*(w-1.3):x*.76,y-.52,side?z*.71:dir*(d-1.37)];
      };
      m.face(low(a0,-.25),low(b0,-.25),under(b),under(a),jade);
      for(let h=0;h<2;h++){
        const s=a+(h+.5)*(b-a)/2,p=low(edge(s),-.272);
        const q=under(s);
        m.beam(q,p,.104,jade,5);
        m.beam(mix(p,q,-.071),mix(p,q,.04),.117,ivory,5);
      }
      // Discrete half-round cover rows cast short shadows over the tile pans.
      for(let j=0;j<l;j++){
        const a1=low(pos(a,levels[j]),.032),b1=low(pos(a,levels[j+1]),.032);
        const ds=(pond?.105:.068)/(side?d:w);
        const a2=pos(a+ds,levels[j]),b2=pos(a+ds,levels[j+1]);
        m.face(a1,b1,b2,a2,0x536463);
      }
    }
    if(side){
      for(const s of signs)for(let j=0;j<l;j++){
        m.beam(low(pos(s,levels[j]),.084),low(pos(s,levels[j+1]),.084),.238,0x6e7d7e,6);
      }
      const a=pos(-1,k),b=pos(1,k),top=surface(false,1,dir,1);
      m.tri(a,b,top,pond?0x32605a:0x7d3c36);
      if(m.near){
        for(const s of signs){
          const seg=t=>surface(false,s,dir,t);
          for(let j=l;j<levels.length-1;j++){
            const t=levels[j],u=levels[j+1];
            m.beam(seg(t),seg(u),.156,0xa3aaaa,5);
          }
        }
        m.beam(a,b,.209,jade,4);
        for(let i=-1;i<=1;i++){
          const h=a[1]+(top[1]-a[1])*(.55-.28*abs(i));
          m.beam([a[0]+dir*.099,a[1]+.068,b[2]*i*.47],[a[0]+dir*.099,h,b[2]*i*.47],.117,ivory,4);
        }
      }
    }
  }
  const peak=s=>surface(false,1,s,1);
  for(let i=0;i<10;i++){
    const a=peak(i*.2-1),b=peak(i*.2-.8);
    m.beam(a,b,.331,0x586a70,6);
    if(m.near)m.beam([a[0],a[1]+.144,0],[b[0],b[1]+.144,0],.128,0xc0c3bb,5);
  }
  for(const dir of signs){
    const p=peak(dir);
    m.beam(p,[p[0]+dir*.15,p[1]+.287,0],.24,0x576667,6);
  }
}
function pavilion(m,pond){
  const y=pond?1.84:1.19,t=y+(pond?2.51:3.08);
  const w=pond?3.535:6.316,d=pond?3.11:4.32,g=pond?1.262:1.767;
  const rx=w-.173,rz=d-.181;
  const a=pond?1.81:4.35,b=pond?1.65:2.57;
  m.tread(0,0,2*w,2*d,y);
  m.box(0,0,2*w-.19,2*d-.19,pond?-.24:-.817,y-.165,pond?0xa2b2bb:0xaba796);
  m.box(0,0,2*w,2*d,y-.186,y-.027,pond?0xdfdfd8:0xdedcce);
  stairs(m,2*g,d,y,.048,pond?12:8,pond?.369:.413);
  if(m.near){
    for(let i=0;i<7;i++){
      const x=w*(2*i/7-1);
      panel(m,floor(x+w/7,0,2*w/7,2*d,y),flags,pond?0xdbddd6:0xe5e5db);
    }
    for(const s of signs){
      if(!pond){
        for(let i=0;i<5;i++)panel(m,front((i-2)*2*w/5,s*(d-.064),2*w/5,.029,y-.197),courses,0xe4e1dc);
      }
      // Tapered side cheeks, topped by a pale moulding.
      const u=s*(g+.163),run=pond?4.428:3.304;
      const p=[u,y+.056,d],q=[u,.145,d+run];
      m.tri(p,q,[u,.013,d],0xb7b0a2);
      m.beam(p,q,.236,0xcdcabb,4);
      m.rect(u,d+run/2,.249,run+.04,y+.134);
    }
  }
  for(const s of signs){
    balustrade(m,s*rx,0,2*rz,PI*s/2,y,pond?5:6);
    balustrade(m,s*(rx+g)/2,rz,rx-g,PI,y,pond?2:3);
    if(!pond)column(m,s*a,0,y,t,pond);
    for(const x of pond?[-a,a]:[-a,-a/3,a/3,a])column(m,x,s*b,y,t,pond);
    for(const side of [true,false]){
      const h=side?b:a;
      m.frame(side?s*a:0,side?0:s*b,side?PI/2:0,()=>{
        m.box(0,0,2*h+.704,.346,t+.381,t+.667,0x285c51);
        if(!m.near)return;
        const n=side?4:6;
        for(let i=0;i<n;i++){
          const x=(2*i+1-n)*h/n;
          for(const r of signs)panel(m,front(x,.217*r,2*h/n-.042,t+.421,t+.601),lotus);
        }
        m.box(0,0,2*h+.887,.398,t+.608,t+.703,0x8c3930);
        m.box(0,0,2*h+.729,.242,t+.265,t+.411,0x9d4739);
        for(let i=0;i<n;i++){
          const x=(2*i+1-n)*h/n;
          m.box(x,0,.083,.466,t+.184,t+.306,jade);
          m.box(x,0,.132,.126,t+.123,t+.218,0xdeb878);
        }
      });
    }
  }
  balustrade(m,0,-rz,2*rx,0,y,pond?6:8);
  if(m.near){
    // Access faces the north bank at Changsu, the south terrace at Somun.
    m.box(g,rz,.146,.145,y-.06,y+.97,0xf1f2eb);
    m.box(0,0,2*a+.172,2*b+.197,t+.628,t+.744,0x376954);
    for(let i=-2;i<=2;i++)m.box(i*a*.408,0,.14,2*b+.132,t+.505,t+.704,0x934339);
    for(const s of signs)m.box(0,b*s*.5,2*a,.133,t+.535,t+.698,0x1c4e4a);
  }
  roof(m,pond?2.974:5.945,pond?2.974:3.895,t+.837,pond?1.824:2.452,pond);
}
// The south face is taller than the inner parapet. Its courses lean back
// towards the walk. Some blocks stand proud of the bed and catch the light.
const brink=x=>19.62+x*(x<0?.099:-.087);
const bed=y=>-.055*y;
function limestoneBlock(m,x,z,w,y,t,dir,c,thick){
  const r=seed(x,t),u=.014+r()*.046;
  const p=[
    [x-w/2+.01,y+.009,z],[x+w/2-.015,y+.008,z-.011*dir],
    [x+w/2-.011-u*.5,t-.016,z],[x-w/2+u,t-.01,z]
  ];
  const q=p.map(([a,b,v])=>[a,b,v+dir*(.041+.019*r())]);
  panel(m,q,fracture,c);
  if(thick){
    m.face(p[3],p[2],q[2],q[3],tint(c,1.06));
    const i=x<0?0:1;
    m.face(q[i],p[i],p[3-i],q[3-i],tint(c,.63));
  }
}
function coping(m,a,b,h,dir){
  const y=h+.124,c=0xb5b0a0;
  const n=Math.ceil((b-a)/.61);
  for(let j=0;j<n;j++){
    const x=a+(b-a)*j/n,r=seed(x,dir),dx=(b-a)/n;
    const z=-.335+r()*.026,w=dx-.021,d=.861+.033*r();
    const p=floor(x+dx/2,z,w,d,h-.031),t=y+.035*r();
    const q=p.map(([u,,v],i)=>[u,t+.025*r(),v+(.06*r()-.03)]);
    panel(m,q,fracture,tint(0xe5e0d1,.89+r()*.26));
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      if(i%2===0)panel(m,[p[i],p[k],q[k],q[i]],fracture,tint(c,.87+r()*.26));
      else m.face(p[i],p[k],q[k],q[i],0x6d6558);
    }
  }
}
function parapet(m,a,b,h,openLeft,openRight){
  const w=b-a;
  m.rect((a+b)/2,-.349,w,.807,h+.106);
  const n=m.near?Math.ceil(w/3.05):Math.ceil(w/7);
  for(let i=0;i<n;i++){
    const x=a+(i+.5)*w/n;
    const f=front(x,0,w/n,.021,h),g=front(x,-.682,w/n,.021,h);
    for(const [p,c] of [[f,0xbdbaae],[g,m.near?0x544c42:0xccc2a9]]){
      if(c===0x544c42)m.face(...p,c);
      else panel(m,p,courses,c,0,0,min(1,w/(n*2.84)),h/1.86);
    }
  }
  for(const [x,edge] of [[a,openLeft],[b,openRight]]){
    if(edge)panel(m,[[x,.022,0],[x,.022,-.682],[x,h,-.682],[x,h,0]],courses);
  }
  m.face(...floor((a+b)/2,-.341,w,.682,m.near?h:h+.107),0x877e69);
  if(!m.near)return;
  const rows=h<.8?3:5;
  for(let j=0;j<rows;j++){
    const r=seed(a,j),rh=(h-.036)/rows;
    for(let x=a;x<b-.078;){
      const u=min(b,x+.218+r()*.251),end=u>b-.17?b:u;
      const c=[0xe6ddc6,0xd8cebb,0xaea99b,0xe0ccb2,0x917c65,0xc58b50][Math.floor(r()*6)];
      limestoneBlock(m,(x+end)/2,-.668,end-x,.036+j*rh,.036+(j+1)*rh,-1,c,r()>.58);
      x=end;
    }
  }
  coping(m,a,b,h,1);
}
function parapetWing(m,s){
  const slope=s<0?.099:-.087,len=38*Math.hypot(1,slope);
  m.frame(0,19.62,Math.atan(slope),()=>{
    const start=s<0?-len:0;
    const n=m.near?13:5,rows=m.near?3:2;
    for(let j=0;j<rows;j++){
      const y=.057-5.131*(j+1)/rows,t=.057-5.131*j/rows;
      for(let i=0;i<n;i++){
        const a=start+i*len/n,b=a+len/n;
        const p=[[a,y,bed(y)],[b,y,bed(y)],[b,t,bed(t)],[a,t,bed(t)]];
        panel(m,p,courses,tint(0xf0ece6,.92+noise(i,j+s)*.134));
      }
    }
    // Apertures in the photographic reference pierce the upper courses only.
    let from=0;
    const run=(a,b,h)=>parapet(m,min(s*a,s*b),max(s*a,s*b),h,s<0||a>0,s>0||a>0);
    for(const u of [3.62,8.16,12.61,15.64,18.67,21.7,24.73,27.76,31.72,35.09]){
      const gap=u>12&&u<29;
      run(from,u,1.016);
      const w=gap?.518:.254;
      run(u,u+w,gap?.585:.408);
      if(!gap){
        m.box(s*(u+w/2),-.345,w-.003,.673,.689,1.011,0x969181);
        if(m.near){
          for(const v of [.032,-.724])panel(m,front(s*(u+w/2),v,w,.695,1.018),fracture);
          coping(m,min(s*u,s*(u+w)),max(s*u,s*(u+w)),1.016,s);
        }
      }
      from=u+w;
    }
    run(from,len,1.016);
    if(!m.near)return;
    for(let j=0;j<22;j++){
      const y=-4.922+j*.214;
      const r=seed(s*25,j);
      for(let x=.3+r()*.728;x<len-.494;x+=.447+.113*r()){
        if(r()>(j<12?.281:.135))continue;
        const c=[0xc6bba3,0x979689,0xa69a88,0xb5b3a3][Math.floor(4*r())];
        limestoneBlock(m,s*x,bed(y)-.024,.277+.159*r(),y,y+.174+r()*.068,1,c,true);
      }
    }
  });
}
function summit(m){
  const y=.048;
  // The rear edge joins the ridge. Keep each tread inside the stone face.
  for(let i=0;i<20;i++){
    const a=-38+i*3.8,b=a+3.8,z=min(brink(a),brink(b))-.108;
    m.tread((a+b)/2,(z-1.65)/2,3.8,z+1.65,y);
  }
  // The paving stops at the two granite markers. Beyond it is earth and turf.
  for(const [u,v,patch,col] of [[-38,-10.7,straw,0xa0ab71],[-10.7,14.3,flags,0xe2e2dd],[14.3,38,fracture,0xb49f78]]){
    const count=m.near?Math.ceil((v-u)/2.774):3,n=m.near?7:2;
    for(let i=0;i<count;i++){
      const a=u+(v-u)*i/count,b=u+(v-u)*(i+1)/count;
      const p=(x,k)=>[x,y,k===n?brink(x)-.172:-1.65+(u===-10.7?18.78:16.69)*k/n];
      for(let j=0;j<n;j++){
        panel(m,[p(a,j+1),p(b,j+1),p(b,j),p(a,j)],patch,tint(col,.954+.08*noise(a,j)));
      }
    }
  }
  for(const s of signs){
    parapetWing(m,s);
    const x=s*38,end=brink(x);
    for(let i=0;i<6;i++){
      const a=-1.65+(end+1.65)*i/6,b=-1.65+(end+1.65)*(i+1)/6;
      for(let j=0;j<3;j++){
        const lo=y-1.704*(j+1),hi=y-1.704*j;
        const z=(v,h)=>v===end?v+bed(h):v;
        panel(m,[[x,lo,z(a,lo)],[x,lo,z(b,lo)],[x,hi,z(b,hi)],[x,hi,z(a,hi)]],courses,0xcac7b7);
      }
    }
  }
  // Retain the flank all the way down to the existing path.
  m.face(...front(0,-1.65,76,-.838,y),0x907854);
  if(m.near){
    const d=brink(-10.71)-11.93;
    m.box(-10.72,10.843+d/2,.206,d,.008,.163,0xc0bbaa);
    for(let i=0;i<13;i++){
      const x=-10.716,z=10.843+(i+.5)*d/13;
      panel(m,floor(x,z,.218,d/13-.018,.193),fracture);
    }
    for(let i=0;i<93;i++){
      const x=-36+noise(i,15)*72,z=brink(x)-1.042-noise(i,58)*.718;
      tuft(m,x,y,z,.072+noise(i,24)*.119,i%2?grass:moss);
    }
  }
}
// Continue the mapped 3.7 m lane over the raised part of the summit.
// Its centre line meets the west end of the paved walk short of the markers.
function lane(m){
  const at=t=>t<.32?mix([-34.52,-.67],[-25.02,2.14],t/.32):mix([-25.02,2.14],[-10.66,8.95],(t-.32)/.68);
  const p=(t,k)=>{
    const [x,z]=at(t),a=.288+min(1,max(0,(t-.22)*5))*.155;
    return [x-sin(a)*k,.091,z+cos(a)*k];
  };
  const cuts=m.near?[-1.85,-1.35,-.723,.723,1.35,1.85]:[-1.85,1.85];
  const n=m.near?14:3;
  for(let i=0;i<n;i++)for(let j=1;j<cuts.length;j++){
    const d=(j%2===0?0xb9a381:0xcebea3),u=i/n,v=(i+1)/n;
    const a=cuts[j-1],b=cuts[j];
    panel(m,[p(u,a),p(u,b),p(v,b),p(v,a)],fracture,tint(d,.956+.067*noise(i,j)));
  }
}
// Small earthen returns conceal the ends of the selected stretch of wall.
function shoulder(m,s){
  const end=brink(s*38),n=m.near?9:4;
  m.rect(s*37.96,(end+4.32)/2,.42,end-4.32,.794);
  for(let i=0;i<n;i++){
    const z=4.32+(end-4.32)*i/n,b=4.32+(end-4.32)*(i+1)/n;
    const at=(k,t)=>[s*(38+t*(1.35+.464*noise(k,s))),.036-.361*(k-4.32)*t-.47*t,k+.06*t];
    const p=at(z,0),q=at(b,0);
    panel(m,[p,q,at(b,1),at(z,1)],straw,0x939657);
    const u=i/n;
    if(m.near){
      const x=s*(37.863+.154*noise(i,s));
      shale(m,x,.035,z,.277+.079*u,.41,.18+.269*u,0xb8ad96);
      tuft(m,x-.068*s,.043,z+.29,.371+.277*u,moss);
    }
  }
}
export function somunWall(m){
  summit(m);
  lane(m);
  for(const s of signs)shoulder(m,s);
  pavilion(m,false);
  m.frame(-11.959,13.91,-PI/2,()=>plaque(m,false));
  m.frame(-11.86,11.734,-PI/2,()=>registerStone(m));
  for(const [x,z,h,r,evergreen,lean] of [
    [-14.6,13.68,5.82,2.29,false,.39],[-16.91,10.76,7.02,2.64,false,-.88],
    [-22.45,7.84,9.81,2.88,true,.794],[22.62,4.91,7.33,2.86,true,1.57],
    [-25.1,24.71,12.71,3.29,true,-1.56],[-35.48,25.95,9.11,2.87,true,1.95],
    [-9.47,25.54,8.82,2.34,false,-1.56],[12.8,23.71,10.7,3.26,true,.714],
    [25.12,20.6,9.49,2.72,false,1.82],[30.51,29.54,9.5,2.59,true,.65],
    [-2.82,28.01,9.682,3.73,true,.92],[21.87,26.08,10.387,3.215,true,-1.13],
    [-34.39,32.35,11.44,3.622,false,-1.08],[31.14,22.98,9.84,3.03,true,-.69],
    [17.06,-5.46,7.956,3.485,false,-.905],[9.06,-10.43,8.19,2.98,true,.456],[-11.35,-8.94,8.49,3.28,false,-1.11]
  ])tree(m,x,z<19?0:-4.706,z,h,r,evergreen,lean);
  for(const [x,z,h] of [[-13.18,11.93,1.1],[-14.89,11.24,1.41],[-19.72,9.35,.853],[23.54,6.13,.86],[10.15,-8.26,1.36]]){
    bush(m,x,0,z,h,leaf);
  }
  for(const [x,z,h] of [[-31.84,25.05,1.56],[-8.87,26.41,1.06],[.91,26.18,1.17],[11.82,24.74,.981],[33.24,23.67,1.159]]){
    bush(m,x,-4.69,z,h,tint(leaf,.805));
  }
  if(!m.near)return;
  for(let i=0;i<142;i++){
    const x=-37.51+noise(i,4)*75,z=brink(x)+.599+1.315*noise(i,5),y=x<0?-4.452+.005*x+max(0,-x-29)*.021:-4.47+.0168*x;
    const w=.106+noise(i,6)*.291;
    shale(m,x,y-.07,z,w,w*.81,w*.939,0xbbb2a0);
    if(i%3===0)shale(m,x+.27,y-.15,z+.24,w*.87,w*.854,w*.943,0x9b998a);
    if(i%2)tuft(m,x,y-.1,z+.451,.276,grass);
  }
  for(let i=0;i<106;i++){
    const x=35.68*noise(i,3)-35.74,z=1.95+11.61*noise(i,21);
    if(x< -11.29&&z>.475*(x+10.66)+11.24)tuft(m,x,.04,z,.227+.112*noise(i,52),grass);
    if(z<.411*(x+10.66)+5.49&&x< -8.95)tuft(m,x,.04,z,.24,leaf);
  }
  for(let i=0;i<71;i++){
    const x=-13.82+noise(i,93)*3.04,z=10.89+noise(i,56)*4.58;
    tuft(m,x,.051,z,.17+noise(i,54)*.15,i%3===0?sedge:grass);
  }
}
// The register gives 27 by 30 m for this pond. Follow the smaller mapped
// water polygon inside the earthen bank, including the oblique northeast side.
const line=[[-7.98,9.17],[10.71,7.81],[8.47,-6.8],[-7.55,-8.45]];
const bank=[[-13.5,15],[13.5,15],[13.5,-15],[-13.5,-15]];
const rimY=.632,pondY=.119;
function wet(u,v,h){
  const a=mix(line[0],line[1],u),b=mix(line[3],line[2],u),[x,z]=mix(a,b,v);
  return [x,h,z];
}
function pool(m){
  m.block(line.map(([x,z])=>[x*1.06,z*1.06]),2.06);
  const n=m.near?7:3;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const p=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>wet(u/n,v/n,pondY));
    const c=tint(i+j===5?0xb2c2b3:0xf8ffe9,.93+noise(j,i)*.13);
    panel(m,p,water,c,i%2,j%2,i%2?-1:1,j%2?-1:1);
  }
  // Narrow grass shoulders above the stone sill, then a compacted path.
  for(let j=0;j<4;j++){
    const k=(j+1)%4,a=line[j],b=line[k],r=seed(j,13);
    const slope=(t,k,h)=>{
      const [x,z]=mix(a,b,t);
      return [x*k,h,z*k];
    };
    const edge=(t,u)=>{
      const [x,z]=mix(bank[j],bank[k],t);
      return mix(slope(t,1.058,rimY),[x,rimY,z],u);
    };
    for(let i=0;i<n;i++){
      const s=i/n,t=(i+1)/n;
      const slab=(u,v,c,mat)=>panel(m,[edge(s,u),edge(t,u),edge(t,v),edge(s,v)],mat,c);
      slab(0,.254,0xb7ba79,straw);
      slab(.254,.746,0xc7b887,fracture);
      slab(.746,1,0xa0a766,straw);
      panel(m,[slope(s,1,.038),slope(t,1,.038),slope(t,1.031,.435),slope(s,1.031,.435)],courses,0x858774,0,0,1,.355);
      panel(m,[slope(s,1.031,.435),slope(t,1.031,.435),edge(t,0),edge(s,0)],straw,0x8f9958);
    }
    if(!m.near)continue;
    const count=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/.429);
    for(let i=0;i<count;i++){
      const u=(i+.017)/count,v=(i+.984)/count;
      if(!j&&u>.769&&u<.827)continue;
      const h=.367+r()*.102;
      const p=slope(u,.998,h+.045*r()),q=slope(v,.997,h);
      panel(m,[slope(u,.991,.098),slope(v,.992,.096),q,p],fracture,tint(0xb0aca1,.72+r()*.27));
      panel(m,[p,q,slope(v,1.041,h-.02),slope(u,1.039,h-.026)],fracture,tint(0xd9d6c4,.73+r()*.305));
      if(r()>.39)tuft(m,...slope(v,1.025,.405),.272+r()*.369,r()>.5?leaf:sedge);
      if(r()>.69)shale(m,...edge(u,.028),.128+r()*.176,.146,.108,0xbca989);
    }
  }
  if(!m.near)return;
  m.foliage(()=>{
    // Fold the sides of each notched lily pad up slightly above the surface.
    for(let j=0;j<16;j++)for(let i=0;i<19;i++){
      const r=seed(i,j),u=(i+.21+r()*.58)/19,v=(j+.2+r()*.52)/16;
      if(r()<.39+.275*sin(14*u+4*v))continue;
      const [x,y,z]=wet(u,v,.158),a=r()*TAU;
      const c=tint([0x7fa64e,0x91ac4d,0xb0c956,0x659443][i%4],.91+r()*.223);
      const extent=.086+.152*r(),p=seq(8,k=>polar(x,y+.036*r(),z,extent*(.84+.174*r()),a+.765*k));
      for(let k=0;k<7;k++)m.tri([x,y,z],p[k],p[k+1],tint(c,.93+.166*r()));
      if(i%4===0)m.tri(...[p[0],p[2],p[4]].map(v=>[v[0],v[1]+.024,v[2]]),tint(c,1.17));
    }
  });
}
function embankment(m){
  pool(m);
  // Keep the middle of the pond out of the rectangular walking strips.
  for(const s of signs){
    m.tread(0,s*12.088,27,5.824,rimY);
    m.tread(s*12.112,0,2.776,18.46,rimY);
  }
  for(let i=0;i<27;i++){
    const x=-8.0+(i+.5)*.696;
    const north=-8.45+1.65*(x+7.55)/16,south=9.17-1.36*(x+7.98)/18.69;
    const a=9.24,b=x>8.47?min(8.15,-6.8+(x-8.81)*6.52):north;
    m.tread(x,(a+south)/2,.696,a-south+.14,rimY);
    m.tread(x,(b-a)/2,.696,b+a+.14,rimY);
  }
  m.tread(-9.25,0,3.67,18.53,rimY);
  // Four low stone-edged levels follow the outer measurements down to the soil.
  for(let i=0;i<4;i++){
    const x=13.5+i*.464,z=x+1.5,h=rimY*(1-i*.25),lo=h-rimY*.25;
    const p=floor(0,0,2*x,2*z,h),q=floor(0,0,2*x+.104,2*z+.104,i===3?-.084:lo);
    const strip=(a,b,c,patch)=>{
      if(!m.near)return band(m,a,b,c,patch);
      for(let k=0;k<4;k++){
        const edge=(p,j)=>mix(p[k],p[(k+1)%4],j/14);
        for(let j=0;j<14;j++){
          panel(m,[edge(a,j),edge(a,j+1),edge(b,j+1),edge(b,j)],patch,
            tint(c,.916+.129*noise(j,i)),0,.11,1,.311);
        }
      }
    };
    strip(p,q,tint(0x93876c,1-.046*i),courses);
    if(i===3)continue;
    const u=x+.464,v=z+.464;
    for(const s of signs){
      m.tread(0,s*(z+.232),u*2,.464,lo);
      m.tread(s*(x+.232),0,.464,z*2,lo);
    }
    strip(q,floor(0,0,2*u,2*v,lo),i===0?0xafa66c:0x94a05e,straw);
    if(m.near)for(let j=0;j<32;j++){
      const a=mix(p[0],p[1],j/32),b=mix(p[0],p[1],(j+.979)/32);
      const stone=tint(0xd8cdac,.742+.26*noise(i,j));
      for(const s of signs){
        const z0=s*(z+.046),top=h+.022*noise(j,i);
        panel(m,[[a[0],lo,z0],[b[0],lo,z0],[b[0],top,z0],[a[0],top,z0]],fracture,stone);
      }
    }
  }
}
// The southern overflow and low, incomplete curb are suggested by the
// archaeological description. Their surface finish and exact offset are inferred.
function spillway(m){
  m.rect(7.08,10.424,1.437,4.51,1.35);
  const z=10.196,h=rimY+.042;
  panel(m,floor(7.08,z+.197,.713,3.873,h),water,0x81909b);
  panel(m,[[6.723,h,8.456],[7.437,h,8.456],[7.52,.128,7.864],[6.64,.128,7.864]],water,0xb5bfb7);
  for(const s of signs)for(let i=0;i<7;i++){
    const x=7.08+s*.47,z=8.246+.445*i,t=h+.127+.09*noise(s,i);
    m.box(x,z,.27,.429,i<2?.093:rimY-.079,t,0x8f8c76);
    if(m.near)panel(m,floor(x,z,.317,.441,t+.026),fracture,0xaaa78f);
  }
  const x=7.08,b=12.06;
  m.disc(x,b,.584,h-.014,h+.057,0x495848,13);
  for(let i=0;i<10;i++){
    const a=.57*i-.983;
    const top=h+.143+noise(a)*.171;
    m.frame(x+.64*cos(a),b+.64*sin(a),a,()=>{
      m.box(0,0,.307,.326,h-.048,top,0x908b77);
      if(m.near)panel(m,floor(0,0,.314,.313,top+.028),fracture,0xbebcaa);
    });
  }
  if(m.near)for(let i=0;i<16;i++){
    const a=.332*i;
    tuft(m,x+.944*cos(a),rimY,b+.843*sin(a),.158+.168*noise(a),moss);
  }
}
export function jangsuPond(m){
  embankment(m);
  spillway(m);
  m.frame(2.61,-14.92,PI,()=>pavilion(m,true));
  m.frame(-8.48,14.02,-PI*.253,()=>plaque(m,true));
  for(const [x,z,h,r,evergreen,lean] of [
    [-17.16,14.32,10.78,3.797,false,-.452],[-20.49,8.237,8.653,3.603,false,1.133],
    [-16.71,5.61,12.88,4.592,true,1.176],[-17.87,-3.06,10.74,3.919,false,.604],
    [-16.71,-11.08,13.84,3.91,true,-1.54],[-12.63,-18.89,9.83,4.073,false,1.46],
    [-8.22,-21.35,13.694,4.282,true,-1.063],[-3.98,-18.62,10.51,3.731,false,2.03],
    [6.54,-21.02,11.523,3.95,false,-1.377],[10.44,-17.81,13.258,4.35,true,-.711],
    [18.13,-16.52,10.42,3.753,false,-1.273],[16.93,-9.32,11.846,4.01,true,-.525],
    [18.87,-2.34,10.515,4.461,false,-1.49],[16.57,4.36,11.23,3.436,false,.773],
    [18.48,13.71,11.677,3.982,true,-1.714],[9.68,19.63,9.06,3.68,false,1.73],
    [-9.849,21.31,8.841,3.406,true,1.61],[-2.86,-25.54,11.4,3.962,false,-1.41]
  ])tree(m,x,0,z,h,r,evergreen,lean,evergreen?pine:tint(leaf,.716+noise(z,x)*.224));
  for(const [x,z,h] of [[-13.35,-18.51,1.25],[17.79,-2.81,1.67],[16.81,12.38,1.39],[-17.08,8.84,1.58],[-16.51,3.87,1.76],
    [15.75,-14.51,1.193],[11.86,-18.51,1.04],[-6.17,-19.31,1.81],[-7.11,-18.54,1.26],[8.35,-19.48,1.01]]){
    bush(m,x,0,z,h,tint(leaf,.713));
  }
  if(!m.near)return;
  // Reed clumps at the corners and a scattering of weathered shore fragments.
  for(const [x,z] of [[-8.113,8.28],[9.75,7.83],[-7.41,-8.38],[8.391,-6.66]]){
    const r=seed(x,z);
    for(let i=0;i<18;i++){
      const a=TAU*r(),t=polar(x,.143,z,r()*.744,a);
      const b=polar(t[0],t[1]+.474+r()*.557,t[2],.176*r(),a);
      m.tri([t[0]-.049,t[1],t[2]],t,b,0x667b38);
      if(i%3===1)m.beam(mix(t,b,.797),b,.044,0x80592e,3);
    }
  }
  for(const s of signs)for(let i=0;i<94;i++){
    const x=s*(15.56+2.6*noise(s,i)),z=30*noise(i,s)-15;
    if(abs(z-1.32)>1.17)tuft(m,x,0,z,.16+noise(i,x)*.33,i%3?grass:moss);
    if(i%4===0)shale(m,x,0,z+.533,.297,.235,.174,0x938f79);
  }
}
