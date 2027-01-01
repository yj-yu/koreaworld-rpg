// Gwangju, Mujin-daero. The long display above the barrel canopy faces
// north. Metres along the front and back towards the parking buildings.
import {edges} from './lib/residential-shell.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';

const id='gwangju-mujin-store',x=-8417,z=266946,axis=Math.atan2(2.3,54);
const plan=[ // OpenStreetMap contributors, way 105563570 (ODbL)
  [31.69,-38.48],[32.1,15.75],[29.2,18.07],[20.59,18.24],[16.79,18.3],
  [-14.62,18.64],[-17.92,18.68],[-17.99,17.08],[-25.2,17.09],[-26.55,15.94],
  [-26.77,-38.7],[-24.85,-40.58],[29.2,-40.58],
];
const tin=0xa9aeb5,graphite=0x30333b,opal=0xddd7c7,black=0x1e232b,cream=0xe6e1cf;
const teak=0x775f45,brass=0xb69865,glass=0x49616e,slate=0x656c75;
const rect=(l,r,s,t)=>[[l,s],[r,s],[r,t],[l,t]];
const top=47.82,coping=44.28,base=5.65;

// Two original prints. One uses layers of ridges around a rising sun,
// the other has petals which share their centre with the frame.
function art(x,y){
  const u=(x%128-63.5)/64,v=(y-47.5)/48;
  const radius=Math.hypot(u,v),angle=Math.atan2(v,u);
  const fine=Math.cos(.67*x+1.2*y)*4+Math.sin(y*.26)*2;
  let colour;
  if(x<128){
    colour=[240,223,183];
    if(Math.hypot(u-.173,(v+.356)*1.21)<.35)colour=[209,83,43];
    for(let j=0;j<5;j++){
      const edge=.17*j-.17+.117*Math.sin(u*5+j*3)+.046*Math.cos(u*12+j*7)-.16*Math.abs(u);
      if(v>edge)colour=[[194,158,89],[99,146,137],[54,130,139],[51,84,107],[35,55,75]][j];
    }
    if(v>.76&&v<.81&&Math.abs(u)<.08)colour=[241,193,85];
  }else{
    const petal=.64+.17*Math.cos(8*angle);
    colour=[28,62,74];
    if(radius<petal)colour=[182,70,64];
    if(radius<.56+.11*Math.sin(8*angle))colour=[238,166,115];
    if(radius<.38+.16*Math.cos(8*angle))colour=[220,85,75];
    if(Math.abs(Math.sin(4*angle))<.044&&radius<petal*.94)colour=[244,210,139];
    if(radius<.17)colour=[230,179,81];
  }
  const shade=1-.31*(u**6+v**6);
  return [colour.map(v=>v+fine),colour.map(k=>k*shade*.69)];
}
function paint(x,y){
  if(y<96){
    const line=(x%11===0||y%5===0);
    const shade=(line?-6:0)+Math.sin(.91*x+y*.07)*4+((x>>3)*11+Math.floor(y/5)*3)%9;
    const t=y/96,v=39+27*(1-t)**3+96*t**2*(.7+.3*Math.cos(x*Math.PI/16));
    return [[224,218,203].map(q=>q+shade),[v,v*.88,v*.73]];
  }
  if(y>=192&&y<288)return art(x,y-192);
  if(y>=288&&y<352){
    const tint=(x%12===0||y%4===0?-5:0)+(x>>3)%7+Math.cos(y*.78)*2;
    const h=21+11*Math.sin(.17*x)**2+24*((y-288)/64)**4;
    return [[153,156,158].map(q=>q+tint),[h*.93,h*.96,h]];
  }
  return shopCladding(x,y);
}
const {b,box,quad,beam,hit,flat,face,panel,block,lamp,litQuad,farBox,write}
  =retailShell({x,z,axis,paint,trim:[242,208,155]});
const wall=(a,d,dx,dz)=>(u,h,r=0)=>[a+dx*u+dz*r,h,d+dz*u-dx*r];
const front=wall(1.97,-40.58,1,0),east=wall(31.79,-11.84,0,1);
const west=wall(-26.68,-11.5,0,-1);
const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const glow=(p,l,r,y,h,d,c)=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
function sill(p,l,r,h,a,d,hex){
  quad(p(l,h,a),p(l,h,d),p(r,h,d),p(r,h,a),hex);
}
function cheeks(p,l,r,y,h,a,d,hex){
  for(const u of [l,r])quad(p(u,y,a),p(u,h,a),p(u,h,d),p(u,y,d),hex);
}

function shell(){
  hit(plan,-7,coping);
  flat(plan,coping-.85,slate);
  edges(b,plan,(i,L,p,strip)=>{
    strip(0,1,-7,base,0,black);
    panel(p,0,1,base,coping,0,3,L);
    strip(0,1,coping-.25,coping,.083,tin);
    strip(0,1,coping-.89,coping,-.63,slate);
    quad(p(0,coping,.083),p(1,coping,.083),p(1,coping,-.63),p(0,coping,-.63),tin);
    if(i===0||i===9||i===11)return;
    // The south service side has slit windows and four loading doors.
    const n=Math.ceil(L/2.58);
    if(L<2.1)return;
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n;
      strip(u,u+.12/L,base,coping,.12,tin);
      for(let k=0;k<7;k++){
        const y=base+k*5.19;
        if((j+3*k)%7===4||k>4)lamp(strip,u+.09/n,v-.09/n,y+1.63,y+3.2,.09,k%3===0?'shop':'steel');
      }
    }
    if(i===4){
      for(let j=0;j<4;j++){
        const u=j/4;
        strip(u+.024,u+.226,-.28,4.82,.15,slate);
        for(let k=0;k<18;k++)strip(u+.026,u+.225,.26*k,.26*k+.062,.18,tin);
        lamp(strip,u+.05,u+.2,4.95,5.09,.33,'lobby');
      }
    }else{
      panel(p,0,1,-.46,5.24,.21,1,L);
    }
  });
  // Curved returns to the grey outer frame at the two front corners.
  for(const [a,k] of [[-24.82,-1],[29.2,1]]){
    const r=k<0?1.94:2.49;
    const P=(i,y,t=0)=>[a+k*(r+t)*Math.sin(i*Math.PI/24),y,-40.58+r-(r+t)*Math.cos(i*Math.PI/24)];
    for(let i=0;i<12;i++){
      face([P(i,.18),P(i,coping),P(i+1,coping),P(i+1,.18)],i*7,288,7,64);
      b.pushTri(0,P(i,coping),[a,coping,-40.58+r],P(i+1,coping),tin);
      if(i%3===0)beam(P(i,base,.01),P(i,coping,.01),.035,slate);
    }
  }
  farBox(2.58,-11.21,-7,58,51.28,57.76,tin,3);
}

function picture(p,x,y,w,h,cool){
  // Three rims cast a shadow in front of the illuminated print.
  for(const [margin,r,hex] of [[.71,1.01,graphite],[.51,1.16,tin],[.36,1.25,black]]){
    const l=x-w/2-margin,q=x+w/2+margin;
    band(p,l,q,y-margin,y+h+margin,r,hex);
    cheeks(p,l,q,y-margin,y+h+margin,r-.33,r,hex);
    sill(p,l,q,y-margin,r-.34,r,hex);
    sill(p,l,q,y+h+margin,r-.34,r,hex);
  }
  face([p(x-w/2,y,1.27),p(x-w/2,y+h,1.27),p(x+w/2,y+h,1.27),p(x+w/2,y,1.27)],cool?128:0,192,128,96);
  for(const u of [-.43,-.213,0,.213,.43]){
    const v=x+u*w;
    beam(p(v,y-.54,1.27),p(v,y-.54,1.88),.052,slate);
    glow(p,v-.19,v+.19,y-.58,y-.49,1.9,'lobby');
  }
}
function frame(p,l,r,offset,w,h,cool){
  // The return of the limestone skin is visible from the pavement.
  const start=base-.21,end=39.76;
  const Q=(u,y,d)=>p(l+(r-l)*u,y,.72+d);
  panel(Q,0,1,start,end,0,0,r-l);
  cheeks(p,l,r,start,end,0,.72,opal);
  sill(p,l,r,start,0,.72,graphite);
  sill(p,l,r,end,0,.72,tin);
  for(const u of [l,l+.27,r-.27,r])beam(p(u,start,.75),p(u,end,.75),.069,opal);
  for(const d of [l,r]){
    const side=d===l?-1:1,A=d+side*.46,B=d+side*1.51;
    band(p,A,B,5.18,37.86,.11,black);
    for(let i=0;i<7;i++){
      const y=5.66+4.63*i;
      glow(p,A,B,y,y+4.07,.119,i%3?'steel':'shop');
      band(p,A,B,y+4.07,y+4.43,.22,tin);
    }
  }
  // Deep ventilation slot at level eight, with returns at the end bays.
  const a=l+3.45,q=r-3.45;
  band(p,a-.13,q+.13,34.39,37.43,.76,graphite);
  const n=Math.floor((q-a)/1.34);
  for(let j=0;j<n;j++){
    const u=a+(q-a)*j/n,v=a+(q-a)*(j+1)/n;
    if(j%4)glow(p,u+.08,v-.08,34.63,37.21,.786,j%7?'steel':'shop');
    beam(p(u,34.5,.84),p(u,37.36,.84),.063,j<3||n-j<4?tin:slate);
  }
  for(const y of [34.3,37.53]){
    band(p,a-.17,q+.17,y,y+.15,.91,cream);
    sill(p,a-.17,q+.17,y,.74,.96,opal);
  }
  for(const y of [base,base+1.16]){
    for(let j=0;j<10;j++){
      const u=l+(r-l)*j/10;
      glow(p,u+.31,u+(r-l)*.1-.31,y+.02,y+.12,.74,'shop');
    }
  }
  picture(p,offset,14.19,w,h,cool);
}
function corner(){
  // Smoked glazing wraps the northeast stair and continues above the roof.
  const L=rect(23.47,32.12,-40.87,-33.29);
  hit(L,base,47.29);
  flat(L,47.29,slate);
  edges(b,L,(i,len,p,strip)=>{
    panel(p,0,1,base,47.29,.04,3,len);
    const n=7;
    for(let j=0;j<9;j++){
      const y=base+j*4.61;
      strip(0,1,y,y+.42,.17,slate);
      for(let k=0;k<n;k++){
        const a=k/n;
        strip(a,a+1/n,y+.42,y+4.61,.13,black);
        if(k%2===1||i>=2)lamp(strip,a+.01,a+1/n-.01,y+.52,y+4.49,.146,
          (k+j*11)%13===1?'lobby':(k+j)%3?'steel':'glass');
        if(k%2===0)strip(a,a+1/n,y+.48,y+4.52,.16,0x253245);
      }
    }
    for(let k=0;k<n;k++){
      const u=k/n;
      beam(p(u,base,.25),p(u,47.24,.25),.123,tin);
      if(k%2)beam(p(u,base,.39),p(u,47.24,.39),.184,graphite);
    }
    strip(0,1,46.92,47.3,.44,black);
  });
  box(22.58,33.12,47.26,top,-41.68,-32.42,tin);
  flat(rect(22.58,33.12,-41.68,-32.42),47.26,graphite,false);
  hit(rect(22.58,33.12,-41.68,-32.42),47.26,top);
  farBox(27.85,-37.05,base,10.54,top-base,9.26,glass,1);
}

// Clear glass bays continue behind the door piers and the black half barrel.
function street(p,l,r,c,halfSpan){
  const n=Math.round((r-l)/1.83);
  const point=(u,h,d)=>p(c+u,h,d);
  for(let j=0;j<n;j++){
    const a=l+(r-l)*j/n,q=l+(r-l)*(j+1)/n;
    if(Math.abs((a+q)/2-c)<halfSpan-.31)continue;
    glow(p,a,q,-.36,4.69,.24,j%5===1?'lobby':'glass');
    band(p,a,q,3.54,3.63,.31,teak);
    band(p,a,q,.075,.34,.34,graphite);
    const mid=(a+q)/2;
    if(j%3!==1){
      band(p,a+.22,q-.22,.46,2.73,.254,j%2?glass:slate);
      glow(p,a+.27,q-.27,.6,2.66,.26,j%7?'steel':'shop');
      for(const h of [.43,2.73,3.78]){
        beam(p(a,h,.35),p(q,h,.35),.036,tin);
      }
      if(j%4===2){
        band(p,mid-.36,mid+.36,.61,1.28,.29,opal);
        band(p,mid-.26,mid+.26,1.28,1.97,.29,brass);
      }
    }
    beam(p(a,-.61,.29),p(a,4.61,.29),.071,tin);
    if(j%3===1){
      band(p,a-.44,a+.44,-2.11,5.23,.54,j%6===1?black:opal);
      cheeks(p,a-.44,a+.44,-2.11,5.23,0,.54,graphite);
    }
    glow(p,a+.37,q-.37,4.74,4.89,.63,j%3?'steel':'lobby');
  }
  band(p,l,r,4.93,base,.51,black);
  band(p,l,r,5.15,base-.14,.55,graphite);
  const h=4.56;
  for(let i=0;i<8;i++){
    const a=-halfSpan+i*halfSpan/4,q=a+halfSpan/4;
    const door=i>1&&i<6;
    glow(point,a,q,-.22,h,.64,door?'lobby':'steel');
    beam(point(a,-.33,.77),point(a,h,.77),.084,teak);
    if(door){
      const m=a+.73*(q-a);
      beam(point(m,1.04,.89),point(m,1.91,.89),.051,brass);
      for(const v of [1.04,1.91])beam(point(m,v,.68),point(m,v,.89),.04,brass);
    }
  }
  cheeks(point,-halfSpan,halfSpan,-1.7,h,0,.73,graphite);
  for(const y of [.14,3.41,h])beam(point(-halfSpan,y,.77),point(halfSpan,y,.77),.102,black);
  if(p===west){
    // Silver return at the loading court, visible from the bus terminal.
    const w=8.64;
    for(const u of [-7.91,7.91]){
      beam(point(u,-.68,2.55),point(u,h,2.55),.135,slate);
      beam(point(u,h+1,3.03),point(u,h+3.05,.81),.08,tin);
      const [a,,d]=point(u,0,2.55);
      hit(rect(a-.15,a+.15,d-.15,d+.15),-3,h);
    }
    band(point,-w,w,4.31,5.48,3.14,tin);
    cheeks(point,-w,w,4.31,5.48,.36,3.14,opal);
    for(const h of [4.31,5.48])sill(point,-w,w,h,.36,3.14,h>5?slate:cream);
    for(let i=0;i<11;i++){
      const x=-w+1.48*i;
      band(point,x,x+.076,4.31,5.48,3.18,slate);
      if(i%2===1)litQuad(point(x,4.279,2.74),point(x,4.279,2.87),
        point(x+1,4.279,2.87),point(x+1,4.279,2.74),'trim');
    }
    return;
  }
  const rim=(i,r,t=0)=>{
    const a=i*Math.PI/20;
    return point((halfSpan+.41+t)*Math.cos(a),h+(3.07+t)*Math.sin(a),r);
  };
  for(let j=0;j<20;j++){
    const far=3.87;
    const a=rim(j,far-.06,-.19),c=rim(j+1,far-.06,-.19);
    const m=point(0,h-.01,far-.06);
    b.pushTri(0,m,a,c,j%2?0x26313a:0x2b3743);
    if(j%2===1)beam(point(0,h+.03,far+.01),rim(j,far+.01,-.18),.043,slate);
    litQuad(rim(j,far+.031,-.084),rim(j,far+.031,-.139),
      rim(j+1,far+.031,-.139),rim(j+1,far+.031,-.084),'lobby');
    quad(rim(j,.38),rim(j+1,.38),rim(j+1,far),rim(j,far),j%4===0?0x38404d:0x232a37);
    quad(rim(j,far),rim(j+1,far),rim(j+1,far,-.23),rim(j,far,-.23),black);
    for(const r of [1.17,2.76,far+.02])beam(rim(j,r,.041),rim(j+1,r,.041),.073,slate);
    if(j%4===0)beam(rim(j,.38,.047),rim(j,far,.047),.069,slate);

  }
  for(const u of [-halfSpan-.36,halfSpan+.36]){
    beam(point(u,-.32,3.41),point(u,h,3.41),.167,black);
    beam(point(u,h,.47),point(u,h,3.93),.087,tin);
    const [a,,d]=point(u,0,3.41);
    hit(rect(a-.15,a+.15,d-.15,d+.15),-3,h);
  }
  sill(point,-halfSpan-.42,halfSpan+.42,h-.14,.41,3.89,black);
  band(point,-halfSpan-.48,halfSpan+.48,h-.45,h+.05,3.89,graphite);
  for(const i of [-1,1]){
    const c=(halfSpan+1.21)*i;
    beam(point(c,-.43,.89),point(c,4.87,.89),.168,graphite);
    glow(point,c-.126,c+.126,1.01,3.84,1.05,'lobby');
  }
  for(let j=0;j<6;j++){
    const u=(j-2.5)*1.37;
    const ring=(i,y)=>point(u+.14*Math.cos(i*Math.PI/4),y,3.45+.14*Math.sin(i*Math.PI/4));
    for(let i=0;i<3;i++)litQuad(ring(0,h-.16),ring(i*2+1,h-.16),ring(i*2+2,h-.16),ring(i*2+3,h-.16),'trim');
  }
}

function roof(){
  // The narrow ninth floor and the plant court behind it.
  const suite=rect(-13.32,20.03,-34.81,-13.09);
  block(suite,coping-.86,46.46,opal,0);
  edges(b,suite,(i,L,p,strip)=>{
    const n=Math.ceil(L/2.06);
    for(let j=0;j<n;j++){
      const a=j/n;
      beam(p(a,coping,.088),p(a,46.38,.088),.065,tin);
      lamp(strip,a+.12/n,a+.89/n,44.48,45.79,.069,j%3===0?'shop':'steel');
    }
    strip(0,1,46.14,46.46,.164,tin);
  });
  for(const a of [-22.4,25.58]){
    block(rect(a-2.88,a+2.88,-29.61,10.67),43.43,45.23,tin,3);
    for(let j=0;j<11;j++){
      const z=-28.13+j*3.61;
      box(a-2.23,a+2.23,45.23,45.88,z,z+2.36,slate);
      for(let f=0;f<6;f++){
        const d=z+.23+.37*f;
        box(a-2.12,a+2.12,45.88,45.98,d,d+.14,tin);
      }
    }
  }
  for(const x of [-11.78,-2.35,7.08,16.51]){
    for(const d of [-6.93,1.57]){
      const w=3.48;
      hit(rect(x-w,x+w,d-w,d+w),43.43,46.11);
      box(x-w,x+w,43.43,45.53,d-w,d+w,tin);
      const cap=(r,y,h,hex)=>addPolyFrustum(b,{cx:x,cz:d,y0:y,y1:h,r0:r,r1:r,sides:24,hex});
      cap(3.06,45.53,45.99,slate);
      cap(2.74,45.99,46.05,black);
      for(let m=0;m<6;m++){
        const at=(a,r,y)=>[x+r*Math.sin(a*Math.PI/3),y,d+r*Math.cos(a*Math.PI/3)];
        quad(at(m,.33,46.19),at(m+.25,2.48,46.19),at(m+.36,2.48,46.09),at(m+.43,.33,46.09),tin);
      }
      cap(.47,46.05,46.32,tin);
    }
    box(x-4,x+4,43.43,44.71,7.21,9.41,slate);
    for(let j=0;j<6;j++)box(x-3.86+j*1.36,x-3.65+j*1.36,44.71,44.84,7.18,9.44,tin);
  }
  const at=(x,y,d)=>[x,y,d];
  for(let j=0;j<15;j++){
    const a=-12.94+2.18*j;
    quad(at(a,46.46,-30.61),at(a,46.84,-28.52),at(a+2.1,46.84,-28.52),at(a+2.1,46.46,-30.61),slate);
    quad(at(a,46.84,-28.52),at(a,46.46,-26.41),at(a+2.1,46.46,-26.41),at(a+2.1,46.84,-28.52),glass);
  }
  for(const d of [-31.84,-16.44]){
    box(-12.11,18.89,46.46,46.59,d,d+.49,tin);
    for(let j=0;j<8;j++)box(-11.23+j*4,-11.13+j*4,46.59,46.67,d,d+.49,slate);
  }
  for(const x of [-10,-2.1,5.8,13.7]){
    box(x-2.84,x+2.84,46.46,47.19,-23.74,-20.04,tin);
    for(let j=0;j<8;j++)box(x-2.72+.691*j,x-2.29+.691*j,47.19,47.4,-23.55,-20.27,slate);
    hit(rect(x-2.84,x+2.84,-23.74,-20.04),46.46,47.4);
  }
  farBox(3.35,-23.94,coping,33.35,2.18,21.72,cream);
}
function service(){
  // Vents, loading docks and an access ladder at the back.
  const back=wall(1.34,18.66,-1,0);
  for(const x of [-20,-12.1,-4.2,3.7,11.6,19.5]){
    for(const y of [7.42,12.55,17.68]){
      band(back,x-2.36,x+2.36,y,y+2.23,.13,graphite);
      cheeks(back,x-2.36,x+2.36,y,y+2.23,-.62,.15,tin);
      for(let i=0;i<7;i++){
        const h=y+.17+i*.289;
        quad(back(x-2.34,h,.15),back(x-2.34,h+.138,.29),back(x+2.34,h+.138,.29),back(x+2.34,h,.15),tin);
      }
    }
  }
  for(let i=0;i<4;i++){
    const c=11.78-7.84*i;
    const w=3.57;
    band(back,c-w,c+w,4.66,4.97,1.06,tin);
    sill(back,c-w,c+w,4.95,-.46,1.07,slate);
    sill(back,c-w,c+w,4.67,-.46,1.07,black);
    for(const k of [-1,1]){
      const a=c+k*3.3;
      beam(back(a,4.98,1.04),back(a,5.88,-.22),.073,slate);
      beam(back(a,-.7,.53),back(a,4.66,.53),.15,black);
      for(let j=0;j<3;j++)band(back,a-.16,a+.16,.55+j*.53,.73+j*.53,.71,brass);
    }
    litQuad(back(c-1.83,4.64,.72),back(c-1.83,4.64,.86),
      back(c+1.83,4.64,.86),back(c+1.83,4.64,.72),'lobby');
  }
  for(const k of [-1,1]){
    const a=k*.44-16.94;
    beam(back(a,6.13,.49),back(a,coping+.82,.49),.056,graphite);
    for(let j=0;j<8;j++)beam(back(a,6.13+j*5,-.64),back(a,6.13+j*5,.49),.074,tin);
  }
  for(let j=0;j<92;j++){
    const y=6.13+j*.422;
    beam(back(-17.38,y,.49),back(-16.5,y,.49),.046,slate);
  }
}
shell();
service();
frame(front,-21.71,19.47,-.77,14.68,15.72,false);
frame(east,-17.16,21.64,2.01,13.76,14.34,true);
frame(west,-19.12,18.42,-1.61,13.61,14.33,true);
street(front,-26.74,27.16,-.48,5.61);
street(east,-26.52,27.52,.31,4.88);
street(west,-27.33,27.06,1.14,4.71);
corner();
roof();
await write({id,gu:'광주 서구',top,plan,dem:36.5,radius:62,treeRadius:23,
  name:'광주신세계',title:'Gwangju Shinsegae',
  notes:'Original exterior from scripts/gen-gwangju-mujin-store.mjs. OpenStreetMap contributors (ODbL). Estimated height and bay dimensions. Original art in the poster frames. See audit/regional-landmarks/gwangju-mujin-store.md.'});
