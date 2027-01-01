// Kaesong Folk Hotel and the adjoining lanes, in metres from OSM n2249846066.
// The arms of each courtyard follow the mapped roof outlines. Doors, roof
// intersections, the stream section and garden planting are photo estimates.
import { PI, DEG, TEX, cos, sin, tint } from './model-kit.mjs';

const both=[-1,1], stone=0xa69b89, slab=0xc0b5a1, timber=0x4a3529;
const tile=0x545556, plaster=0xe4d9c6, earth=0xb9a98b, dark=0x312823;
const art={
  brick:[4,4,126,74], sign:[131,4,252,36], ends:[131,42,252,73], nose:[129,43,147,61], peg:[132,62,144,74],
  paper:[4,78,50,167], window:[53,78,102,167], door:[107,79,158,167],
  blocks:[164,79,252,166], ivy:[4,172,124,252], joists:[130,172,252,252]
};
const artUV=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
function mapped(m,a,b,c,d,cell,col=0xffffff,columns=0){
  let [x,y,u,v]=art[cell];
  if(columns)u=x+16*columns;
  m.face(a,b,c,d,col,TEX.rim,[artUV(x,v),artUV(u,v),artUV(u,y),artUV(x,y)]);
}
function panel(m,x,z,w,y,h,cell,col){
  const a=x-w/2,b=x+w/2;
  mapped(m,[a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],cell,col);
}
function along(m,x,z,a,b,build){
  const d=Math.hypot(a-x,b-z);
  m.frame((x+a)/2,(z+b)/2,Math.atan2(b-z,a-x),()=>build(d));
}
function floor(m,x,z,w,d,h,c=slab){
  m.box(x,z,w,d,-.17,h,c);
  m.tread(x,z,w,d,h);
}
function path(m,x,z,a,b,w,col=0xb8b2a3,y=.03){
  along(m,x,z,a,b,d=>{
    const left=-d/2,right=d/2;
    m.wall([left,y,w/2],[right,y,w/2],[left,y,-w/2],[right,y,-w/2],col,
      m.near?TEX.paving:0,d/.49,w/.47);
  });
}
function steps(m,x,z,width,n){
  const a=x-width/2,b=x+width/2;
  for(let i=0;i<n;i++){
    const p=z+i*.36,q=p+.36,y=(n-i)*.16,c=i%2?stone:slab;
    // Only the front riser is visible between consecutive treads.
    m.face([a,y,p],[b,y,p],[b,y,q],[a,y,q],c);
    m.face([a,y,q],[b,y,q],[b,y-.16,q],[a,y-.16,q],c);
    for(const u of [a,b])m.face([u,-.041,p],[u,y,p],[u,y,q],[u,-.041,q],c);
    m.tread(x,p+.18,width,.36,y);
  }
}
// On the larger roofs the hip stops below a small timber-framed gable.
// The rake, hip ribs and white rafter ends read separately from the court.
function gable(m,s,point,a,y,hip){
  const p=point(1,s,0),q=point(-1,s,0),l=point(1,s,.5),r=point(-1,s,.5);
  const top=point(1,s,1);
  const e=[s*a,y-.04,0],mid=[l[0],l[1],0];
  const out=([x,y,z],d)=>[x+s*d,y,z];
  if(hip){
    m.face(e,p,l,mid,tile,TEX.tile);
    m.face(q,e,mid,r,tile,TEX.tile);
    for(const t of [p,q]){
      const u=[t[0],t[1]-.23,t[2]],v=out([e[0],e[1]-.23,0],.013);
      m.face(t,u,v,e,dark);
      m.beam(t,t===p?l:r,.182,0x777771,5);
    }
  }else{
    for(const [base,k] of [[p,l],[q,r]]){
      m.tri([s*a,y-.28,0],base,k,timber);
      m.tri([s*a,y-.28,0],k,mid,timber);
      m.tri([s*a,y-.28,0],base,[base[0],y-.24,base[2]],dark);
      const lower=([x,v,z])=>[x,v-.134,z];
      m.face(out(base,.035),out(k,.035),out(lower(k),.035),out(lower(base),.035),slab);
    }
  }
  m.tri(l,r,top,plaster);
  for(const b of [l,r]){
    m.beam(out(b,.054),out(top,.054),.149,timber);
    const down=([x,v,z])=>[x,v-.076,z];
    m.face(out(b,.169),out(top,.169),out(down(top),.169),out(down(b),.169),slab);
    const u=[mid[0],mid[1]+.07,b[2]*.59];
    const rail=(v,w)=>[u[0]+s*.057,v,u[2]+w*.049];
    const v=mid[1]+.41*(top[1]-mid[1]);
    m.face(rail(u[1],-1),rail(u[1],1),rail(v,1),rail(v,-1),timber);
  }
  m.beam(out(l,.086),out(r,.086),.122,timber);
  m.beam(out(mid,.047),out(top,.047),.127,timber);
  const x=top[0]+s*.097;
  m.ring(x,0,.139,.161,top[1]-.04,.105,.111,top[1]+.217,tile,5,null);
  const cap=i=>[x+.105*cos(i*.4*PI),top[1]+.217,.111*sin(i*.4*PI)];
  for(let i=0;i<5;i++)m.tri(cap(i),cap(i+1),[x,top[1]+.324,0],0x777570);
}

// Short paired rafters are supported on the exposed purlin.
function eave(m,p,q){
  const at=(t,h,depth)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)+h,p[2]*depth];
  const c=0xbfb09a;
  m.face(at(0,-.198,1.007),at(1,-.198,1.007),at(1,-.149,1.007),at(0,-.149,1.007),dark);
  for(const t of [.232,.748]){
    const w=.048/(q[0]-p[0]);
    m.beam(at(t,-.201,.817),at(t,-.181,1),.119,timber);
    m.face(at(t-w,-.231,1.011),at(t+w,-.231,1.011),at(t+w,-.135,1.011),at(t-w,-.135,1.011),c);
  }
}

// White cut ends below the roll tiles are a conspicuous detail of the
// river frontage. Align the caps with the pale rafter ends and the ridges above.
function drip(m,p,q,l,k,count,joists,gate){
  const face=Math.sign(p[2]),step=(q[0]-p[0])/count,r=Math.min(.096,step*.401);
  const nose=(t,w,h,f)=>[lerp(p[0],q[0],t)+w,lerp(p[1],q[1],t)+h,p[2]+face*f];
  const left=nose(0,0,-.129,.101),right=nose(1,0,-.129,.101);
  m.face(left,right,q,p,0x696866);
  m.face(nose(0,0,-.23,0),nose(1,0,-.23,0),right,left,dark);
  for(let i=0;i<count;i++){
    const t=(i+.5)/count;
    const a=nose(t,-r,-.146,.125),b=nose(t,r,-.146,.125);
    const cap=gate?.482:.764;
    const c=nose(t,r*cap,.016,.161),d=nose(t,-r*cap,.016,.161);
    const f=.353/Math.abs(l[2]-p[2]);
    const root=p.map((v,j)=>lerp(lerp(v,q[j],t),lerp(l[j],k[j],t),f));
    root[1]+=.024;
    const shade=i%3?0xfff8e6:0xece7df;
    if(gate){
      const x=nose(t,-r,-.032,.149),z=nose(t,r,-.032,.149);
      m.face(a,b,z,x,shade,TEX.rim,[artUV(130,61),artUV(146,61),artUV(146,48),artUV(130,48)]);
      m.face(x,z,c,d,shade,TEX.rim,[artUV(130,48),artUV(146,48),artUV(142,43),artUV(134,43)]);
      m.tri(a,x,root,0x4d4c48);
      m.tri(b,z,root,0x43423f);
      m.tri(x,d,root,0x74746e);
      m.tri(z,c,root,0x696964);
    }else{
      mapped(m,a,b,c,d,'nose',shade);
      m.tri(a,d,root,0x595955);
      m.tri(b,c,root,0x514e49);
    }
    m.tri(c,d,root,0x8e8b81);
    if(!joists)continue;
    const u=nose(t,-.062,-.246,.069),v=nose(t,.062,-.246,.069);
    mapped(m,u,v,nose(t,.06,-.138,.085),nose(t,-.06,-.138,.085),'peg',0xf2e9d6);
  }
}

function roof(m,w,d,y,h,hip=false,detail='') {
  const dressed=!!detail;
  const a=w/2,b=d/2,r=hip?Math.max(a*.38,a-b*.53):a;
  if(!m.near){
    for(const s of both){
      m.face([-a,y,s*b],[a,y,s*b],[r,y+h,0],[-r,y+h,0],tile);
      m.tri([s*a,y,b],[s*a,y,-b],[s*r,y+h,0],hip?tile:timber);
    }
    return;
  }
  const lift=Math.min(.42,h*.15),colour=tint(tile,1.02+.087*sin(2*w+d));
  const point=(s,u,t)=>[u*(a+(r-a)*(dressed&&hip?Math.min(1,t*2):t)),y+h*(t*.5+t*t*.5)+lift*Math.pow(u,4)*(1-.57*t),b*s*(1-t)];
  const lower=([x,y,z],d)=>[x,y-d,z];
  const side=([x,y,z],s,h)=>[x+s*.035,y-h,z];
  const trim=detail==='portal'||detail==='bank',ceiling=y-(detail==='portal'?.276:.24);
  const n=Math.max(4,2*Math.ceil(w/(trim?3.5:6)));
  for(const s of both){
    const capped=(detail==='portal'&&(s>0||hip))||(s>0&&detail==='bank');
    const count=capped?Math.min(7,Math.max(2,Math.round(w/n/.232))):0;
    const last=.061+count*.125;
    const uv=capped?[[.061,0],[last,0],[last,1],[.061,1]]:undefined;
    for(let i=0;i<n;i++){
      const u=2*i/n-1,v=2*(i+1)/n-1;
      const p=point(s,u,0),q=point(s,v,0),l=point(s,u,.5),k=point(s,v,.5);
      m.face(p,q,k,l,colour,TEX.tile,uv);
      m.face(l,k,point(s,v,1),point(s,u,1),tint(colour,1.115),TEX.tile,uv);
      if(capped)drip(m,p,q,l,k,count,!hip,detail==='portal');
      else mapped(m,lower(p,.23),lower(q,.23),q,p,'ends');
      mapped(m,lower(p,.23),lower(q,.23),[v*a,ceiling,s*b*.65],[u*a,ceiling,s*b*.65],
        'joists',capped?0xb8a999:0xffffff,count);
      if(dressed&&hip)eave(m,p,q);
    }
    const end=point(1,s,1);
    if(dressed)gable(m,s,point,a,y,hip);
    else for(const f of both){
      const p=point(f,s,0),q=point(f,s,.5),e=[s*a,y-.28,0];
      m.tri(e,p,q,hip?tile:timber);
      m.tri(e,q,end,hip?tile:timber);
      m.tri(e,p,lower(p,.25+lift),dark);
      if(hip){
        m.beam(p,q,.16,0x949184);
        m.beam(q,end,.17,0x848379);
      }else{
        m.face(side(p,s,.13),side(q,s,.13),side(q,s,0),side(p,s,0),plaster);
        m.face(side(q,s,.13),side(end,s,.13),side(end,s,0),side(q,s,0),plaster);
      }
    }
    m.beam(end,[0,y+h,0],.178,0x484946);
    if(dressed)m.beam([end[0],end[1]+.111,0],[0,y+h+.111,0],.098,0x827c6d,5);
  }
  if(trim){
    // Share every soffit vertex with the inner edge of its joist panel.
    // This avoids a narrow band of coplanar faces after quantisation.
    const soffit=(i,s)=>[(2*i/n-1)*a,ceiling,s*b*.65];
    for(let i=0;i<n;i++)m.face(soffit(i,-1),soffit(i+1,-1),soffit(i+1,1),soffit(i,1),dark);
  }else m.face([-a,y-.24,-b*.66],[a,y-.24,-b*.66],[a,y-.24,b*.66],[-a,y-.24,b*.66],dark);
}

function chimney(m,x,z,y) {
  m.box(x,z,.49,.59,y-1.78,y,0x834736);
  if(!m.near)return;
  for(const s of both)for(let i=0;i<6;i++){
    const k=y-i*.164;
    m.face([x-.25,k,z+s*.31],[x+.25,k,z+s*.31],[x+.25,k-.027,z+s*.31],[x-.25,k-.027,z+s*.31],slab);
  }
  m.box(x,z,.63,.73,y-.036,y+.1,timber);
  m.ring(x,z,.21,.21,y+.068,.18,.18,y+.31,0x5c473b,6);
}
function surround(m,w,y,h){
  const a=w*.5,l=y-.082,t=y+h+.083;
  // Three visible faces per strip, with the sides returned to the plaster.
  for(const s of both){
    const x=s*a,u=x+s*.084;
    const y0=s<0?l:t-.083,y1=y0+.083,v=a+.103;
    m.face([x,y,.056],[u,y,.056],[u,y+h,.056],[x,y+h,.056],timber);
    m.face([-v,y0,.079],[v,y0,.079],[v,y1,.079],[-v,y1,.079],timber);
    for(const p of [x,u])m.face([p,y,.056],[p,y,-.049],[p,y+h,-.049],[p,y+h,.056],dark);
    for(const p of [y0,y1])m.face([-v,p,.079],[v,p,.079],[v,p,-.058],[-v,p,-.058],s<0?0x75523d:dark);
  }
}

// Iron bands, a pierced handle and a dark split between the two leaves.
function pull(m,x,y,z,r){
  const at=i=>[x+r*cos(i*PI/3),y+r*sin(i*PI/3),z];
  m.box(x,z-.028,.081,.09,y+r-.03,y+r+.059,0x2f2925);
  for(let j=0;j<6;j++)m.beam(at(j),at(j+1),.029,0x28231f);
}
function hallDoors(m,bay){
  const w=bay*.849;
  m.box(0,0,bay-.116,.14,-.12,3.34,timber);
  for(const s of both){
    panel(m,s*w*.25,.096,-s*w*.491,.483,1.96,'door');
    panel(m,s*w*.25,.117,w*.385,1.372,.945,'paper',0xd2cfbf);
    panel(m,s*w*.245,.084,w*.461,2.638,.505,'window');
    pull(m,s*.163,1.127,.186,.094);
  }
  surround(m,w,.584,1.961);
  m.box(0,.012,w+.23,.298,.437,.536,stone);
  m.box(0,.016,w+.38,.291,3.199,3.35,timber);
  m.box(0,.082,.091,.085,.527,2.511,dark);
}

function gateTrim(m,w,d,h,gap){
  const x=gap*.5,f=d*.5-.55;
  for(const s of both){
    for(const u of [x,w*.5-.415]){
      const v=s*u;
      m.box(v,0,.23,d-.499,h-.475,h-.24,timber);
      for(const t of both){
        m.box(v,t*(f+.176),.203,.19,.259,h-.19,timber);
        m.box(v,t*(f+.187),.301,.284,0,.274,stone);
        m.box(v,t*(f+.182),.354,.309,.242,.365,slab);
        m.box(v,t*(f+.191),.428,.475,h-.558,h-.381,timber);
        m.beam([v,h-.765,t*(f+.21)],[v-s*.507,h-.296,t*(f+.391)],.136,timber);
      }
    }
    const jamb=s*(x-.09);
    m.frame(jamb,0,s*PI/2,()=>{
      for(const u of both)m.box(0,u*.103,gap*.066,.073,.213,h-.379,timber);
      for(const v of [.291,1.093,h-1.092])m.box(-s*gap*.201,0,.413*gap,.218,v,v+.089,dark);
    });
    for(const u of both){
      m.frame(jamb,0,u*PI/2,()=>{
        pull(m,-u*gap*.342,1.263,.156,.109);
      });
    }
    m.box(0,s*(f+.086),gap+.337,.448,h-.702,h-.382,timber);
    m.box(0,s*(f+.317),gap+.368,.123,h-.691,h-.605,0x79503c);
    m.beam([-x-.4,h-.139,s*(f+.12)],[x+.4,h-.139,s*(f+.12)],.208,dark);
    if(s<0){
      m.box(0,s*(f+.049),gap-.255,.148,h-.612,h-.462,0x815845);
      for(let j=-5;j<=5;j++)m.box(.284*j,s*(f+.127),.062,.091,h-.614,h-.385,timber);
    }
  }
}

// The posted hotel map is interpreted here as a small relief showing the
// waterways and crossings. It reuses the lettering on the gate.
function guide(m){
  m.frame(-13.43,6.18,-88.03*DEG,()=>{
    const paper=0xddceb0;
    m.rect(0,.35,2.81,.205,1.97);
    m.box(0,.226,2.832,.23,-.061,1.963,0xb8b0a2);
    m.box(0,.254,2.941,.279,.024,.303,stone);
    m.box(0,.302,2.541,.089,.379,1.753,dark);
    const stamp=(x,y,w,h,z,c)=>{
      const u=x-w*.5,v=x+w*.5;
      m.face([u,y,z],[v,y,z],[v,y+h,z],[u,y+h,z],c);
    };
    for(const s of both){
      m.box(s*1.256,.346,.116,.267,.366,1.776,timber);
      m.box(0,.368,2.6,.251,s<0?.336:1.674,s<0?.438:1.803,0x6e5742);
    }
    stamp(0,.438,2.422,1.251,.37,paper);
    stamp(0,1.207,2.383,.44,.403,0xb4c4b4);
    panel(m,0,.467,1.221,1.38,.276,'sign');
    const t=(i,s)=>[sin(i*1.5)*.076+s*(.154-.012*i),.45+i*.22,.444];
    for(let i=0;i<4;i++){
      const h=.494+i*.221;
      m.face(t(i,-1),t(i,1),t(i+1,1),t(i+1,-1),0x689897);
      stamp(sin(i*1.5)*.069,h+.039,.525,.049,.479,0x716453);
      for(const s of both){
        // Small U-shaped runs along each bank and the four footbridges.
        const x=s*(.682+.069*sin(i*2)),w=.35+.061*cos(i*s);
        const post=x+s*(w-.031);
        stamp(x,h+.064,w*2,.078,.436,0x53534e);
        stamp(post,h,.063,.127,.436,0x625b53);
        stamp(x-s*(w-.033),h,.068,.127,.436,0x855346);
        const u=x-s*.091;
        m.tri([u-.083,h-.038,.456],[u+.082,h-.038,.456],[u,h+.081,.456],0x577146);
        stamp(x+.088,h-.03,.156,.037,.476,0xaa775a);
      }
    }
    for(const s of both){
      m.face([-1.536,1.94,.178+.422*s],[1.536,1.94,.178+.422*s],[1.536,2.121,.178],[-1.536,2.121,.178],tile,TEX.tile);
      panel(m,0,.178+.42*s,3.042,1.831,.122,'ends');
    }
    m.beam([-1.57,2.111,.178],[1.57,2.111,.178],.111,dark);
  });
}

// High brick knee walls and small transoms face the stream. Paired
// chimney stacks and the pale joints between blocks stand out up close.
function riverside(m,width,depth,h,t,front){
  m.beam([-width/2,1.824,front+.108],[width/2,1.824,front+.108],.106,dark);
  for(const s of both){
    const x=s*(width*.5-.105);
    m.frame(x,front+.126,0,()=>{
      panel(m,0,.059,.24,.012,h-.366,'brick',0xeac7ad);
      m.box(0,0,.292,.166,-.018,.187,stone);
      m.box(0,0,.307,.189,h-.43,h-.306,dark);
    });
  }
  if(width>8.5)chimney(m,-width*.32+1.34,-depth*.22,h+t*.98+.054);
}
function endBay(m,width,room,z,h,s,river,shutter){
  m.frame(s*(width*.5+.039),z,-s*PI/2,()=>{
    const w=room*.5;
    if(room>4.46)m.frame(0,.062,0,()=>surround(m,1.14,1.23,h-1.72));
    for(const k of both){
      m.face([k*(w-.14),.05,.055],[k*w,.05,.055],[k*w,h,.055],[k*(w-.14),h,.055],timber);
    }
    if(shutter&&s<0){
      for(const k of both)panel(m,k*.275,.049,.549,1.261,.902,'window');
      m.frame(0,.082,0,()=>surround(m,1.099,1.261,.902));
      m.beam([-.769,1.18,.052],[.769,1.18,.052],.097,timber);
    }
    if(!river)return;
    const n=Math.max(2,Math.round(room/2.12)),bay=room/n;
    for(let i=0;i<n;i++)panel(m,-w+(i+.5)*bay,.041,bay,0,1.117,'brick');
    m.beam([-w,1.119,.025],[w,1.119,.025],.081,timber);
  });
}

// Each bar is one roof run. Type 1 fronts the river, 2 has an open
// maru and paper doors, 3 is part of the taller north dining compound.
function house(m,w,d,type=0,detail=''){
  const hall=detail==='hall',raised=detail.startsWith('court'),river=detail==='bank',deck=raised?.48:.16;
  const port=type===2&&d>=3.85,main=type===3;
  const h=main?3.97:2.95+.17*cos(w*5.3),t=main?2.45:Math.min(2.1,.74+d*.154);
  const width=w-.85,depth=d-.93,back=-depth/2,front=depth/2-(port?1.13:0);
  const z=(front+back)/2,room=front-back;
  m.box(0,z,width,room,-.29,h,port?0xc48e61:plaster);
  m.rect(0,z,width,room,h+.25);
  roof(m,w,d,h+.16,t,main,detail);
  if(!m.near)return;
  const n=Math.max(2,Math.round(width/2.85)),bay=width/n;
  if(port){
    floor(m,0,front+.53,width,1.27,deck,timber);
    if(raised)gallery(m,width,front,deck,bay,detail==='court-return');
    for(let i=0;i<=n;i++){
      const x=i*bay-width/2;
      m.beam([x,.16,depth/2-.11],[x,h,depth/2-.11],.17,timber);
      m.rect(x,depth/2-.11,.17,.17,h);
    }
  }
  for(const f of both){
    const p=f>0?front:back;
    const ht=port&&f>0?deck+.22:river&&f>0?1.83:main?.83:.97;
    for(let i=0;i<n;i++){
      const x=bay*(i+.5)-width/2;
      panel(m,x,p+f*.04,bay,0,ht,'brick');
      if(hall&&f>0&&i===Math.floor(n*.75)){
        m.frame(x,p+.109,0,()=>hallDoors(m,bay));
      }else if(i===Math.floor(n/2)&&f>0&&type===0){
        const leaf=Math.min(.71,bay*.46);
        for(const s of both)panel(m,x+s*leaf*.5,p+.098,-s*leaf,.12,2.15,'door');
      }else if(f>0||i%2){
        const sh=port&&f>0?deck+.25:river&&f>0?1.91:1.14;
        const panelW=bay*(port?.44:.33);
        for(const s of both)panel(m,x+s*panelW/2,p+f*.075,panelW,sh,h-sh-.47,
          port||main?'paper':'window');
        if(detail&&f>0)m.frame(x,p+.112,0,()=>surround(m,2*panelW,sh,h-sh-.47));
      }
    }
    m.beam([-width/2,h-.23,p],[width/2,h-.23,p],.22,timber);
    for(let i=0;i<=n;i++){
      const x=i*bay-width/2,v=p+.11*f;
      m.face([x-.065,0,v],[x+.065,0,v],[x+.065,h,v],[x-.065,h,v],timber);
    }
    const e=f*(width/2+.034);
    mapped(m,[e,0,back],[e,0,front],[e,.84,front],[e,.84,back],'brick');
    m.beam([e,h-.23,back],[e,h-.23,front],.17,timber);
    if(room>4.46){
      const r=e+f*.027;
      mapped(m,[r,1.23,z-.57],[r,1.23,z+.57],[r,h-.49,z+.57],[r,h-.49,z-.57],'window');
    }
    if(detail)endBay(m,width,room,z,h,f,river,detail==='bridge');
    if(type===1&&f>0)for(let j=0;j<n;j++){
      if(river?j%3!==1:(j+Math.round(w))%5===3)continue;
      vine(m,bay*(j+.5)-width/2,p+.14,bay,1.21+.41*sin(j+width));
    }
  }
  if(river)riverside(m,width,depth,h,t,front);
  if(type===1||main)chimney(m,-width*.32,-depth*.22,h+t*.97);
  if(port&&width>6){
    // Exterior heat pump below the lattice, set clear of the threshold.
    const x=width*.29;
    m.box(x,front+.34,.87,.42,deck+.03,deck+.61,0xc6c2ad);
    m.frame(x,front+.58,0,()=>{
      for(let i=0;i<8;i++){
        const disk=a=>[cos(a)*.22,deck+.32+sin(a)*.22,0];
        m.tri([0,deck+.32,0],disk(i*PI/4),disk((i+1)*PI/4),i%2?0x6c7774:0x87938f);
      }
    });
    m.rect(x,front+.34,.87,.42,deck+.61);
  }
}

// A smaller pair of leaves opens inward at each guest house. The straps,
// round pivots and a hanging ring follow the hinge line of the open leaves.
function guestDoor(m,x,s,gap){
  m.frame(x,0,s*PI/2,()=>{
    const iron=0x403630,arm=-s*gap*.384;
    m.beam([0,.014,.171],[0,2.461,.171],.079,iron);
    for(const y of [.465,1.905]){
      m.face([0,y,.133],[arm,y,.133],[arm,y+.084,.133],[0,y+.084,.133],iron);
      m.tri([arm,y,.133],[arm-s*.091,y+.042,.133],[arm,y+.084,.133],iron);
      m.ring(0,.151,.092,.097,y-.062,.092,.097,y+.132,0x54463b,5,null);
    }
    const u=-s*gap*.366;
    const rim=(i,r)=>[u+r*cos(i*PI*.25),1.124+r*sin(i*PI*.25),.156];
    m.beam([u,1.211,.066],[u,1.211,.183],.074,iron);
    for(let i=0;i<8;i++){
      m.face(rim(i,.109),rim(i+1,.109),rim(i+1,.071),rim(i,.071),i<4?0x735a3d:0xb09762);
    }
  });
}

// Strands of deciduous creeper climb across the brickwork. The woody
// forks remain on the wall in winter when the leaves fall away.
function vine(m,x,z,w,h,f=1){
  const t=(u,y,d=0)=>[x+u*w,h*y,z+f*d];
  const a=sin(x*5.1)*.136,b=cos(z*2.4)*.136;
  m.tri(t(-.15,0),t(-.113,0),t(.21,.829),0x68503c);
  m.tri(t(-.01,.351),t(-.052,.334),t(-.304,.739),0x66543c);
  m.foliage(()=>{
    mapped(m,t(-.5,0,.037),t(.486,0,.035),t(.399,.91+a,.028),t(-.476,1.1+b,.039),'ivy');
    // Reserve individual hanging leaves for the narrow bays.
    if(w>3.05)return;
    const c=0x4c6236;
    m.tri(t(-.398,.934,.035),t(-.284,1.206+b,.026),t(-.145,.866,.111),c);
    m.tri(t(.149,.73,.073),t(.266,1.124-a,.03),t(.441,.95+a,.086),tint(c,1.14));
    m.tri(t(.31,.321,.091),t(.487,.433,.03),t(.427,.974+a,.038),0x476137);
    m.tri(t(.103,.596,.08),t(.32,.916,.074),t(.18,.84,.12),0x63743a);
  });
}

function portal(m,w,d,main=false){
  const h=main?4.15:2.61,gap=main?4.03:Math.min(2.21,w-.86);
  roof(m,w,d,h+.18,main?2.33:1.13,main,'portal');
  for(const s of both){
    const u=s*(w+gap-.73)/4,b=(w-gap-.73)/2;
    if(b>.1){
      m.box(u,0,b,d-.74,-.34,h,plaster);
      m.rect(u,0,b,d-.74,h);
      if(m.near)for(const f of both){
        panel(m,u,f*(d*.5-.34),b,0,h*.42,'brick');
        if(main){
          panel(m,u,f*(d*.5-.31),b*.54,h*.44,1.4,'window');
          m.frame(u,f*(d*.5-.27),f>0?0:PI,()=>surround(m,b*.54,h*.44,1.4));
        }
      }
    }
    for(const f of both){
      const x=s*gap*.5,z=f*(d*.5-.55);
      m.beam([x,.03,z],[x,h,z],main?.28:.2,timber);
      m.rect(x,z,.21,.21,h);
      if(m.near)m.box(x,z,.34,.34,0,.3,stone);
    }
    if(m.near){
      const x=s*(gap*.5-.09);
      if(!main)guestDoor(m,x,s,gap);
      m.box(x,-gap*.2,.14,.46*gap,.02,h-.2,timber);
      m.rect(x,-gap*.2,.14,.46*gap,h-.2);
      mapped(m,[x-s*.1,.07,.02],[x-s*.1,.07,-gap*.43],[x-s*.1,h-.32,-gap*.43],[x-s*.1,h-.32,.02],'door');
    }
  }
  for(const s of both)m.beam([-w*.48,h-.21,s*(d*.5-.5)],[w*.48,h-.21,s*(d*.5-.5)],.29,timber);
  if(main&&m.near){
    gateTrim(m,w,d,h,gap);
    m.box(0,d/2-.208,3.14,.19,h-.95,h-.07,timber);
    panel(m,0,d/2-.074,3.1,h-.92,.82,'sign');
  }
}

// Isolated court groups use local [x,z,roof length,depth,yaw,style] runs.
// Negative style selects an open timber gate through a riverside wing.
function group(m,x,z,angle,runs){
  m.frame(x,z,angle*DEG,()=>{
    for(const [u,v,w,d,r=0,k=0,detail] of runs)m.frame(u,v,r*DEG,()=>k<0?portal(m,w,d):house(m,w,d,k,detail));
  });
}
function west(m){
  // Entrance w1080006380 over service way w1110058838. The forecourt
  // covers the canal culvert. The taller rooms turn back along its north edge.
  m.frame(-17.86,-1.3,94.34*DEG,()=>portal(m,10.1,6.41,true));
  group(m,-17.34,-8.12,4.34,[[0,0,3.94,6.38,90,0,'wing']]);
  group(m,-10.04,-18.06,4.75,[[0,-3.75,31.15,10.26,0,3,'hall'],[-11,5.3,8.1,8.73,-90,3,'wing'],[19,-4.83,6.8,8.21,0,2]]);
  group(m,-21.24,19.1,.24,[[0,0,24.31,10.23,-90,2,'wing']]);
  group(m,-18.68,40.14,.24,[[0,-4.4,15.42,9.1,0,2],[-3.4,4.38,9.1,8.6,-90]]);
  group(m,-15.67,49.62,.84,[[0,4.94,19.55,7.95,180],[2.38,-4.22,9.74,8.36,-90,2]]);
  // Joined roofs of w1080006376 and the long river-facing row beyond.
  group(m,-8.62,73.9,.83,[[-13.02,0,30.43,8.24,-90,1],[-.17,10.61,34.05,9.29,180,3],
    [.09,-6.61,17.72,9.41,0,2],[.6,-12.42,9,5.82,180],[8.23,3.04,10.69,5.77,180]]);
  group(m,4.55,100.69,.37,[[0,0,22.57,7.31,-90,1,'bank']]);
  group(m,3.71,128.93,7.44,[[-.04,-9.83,14.19,5.68,-85,1,'bank'],[.72,7.39,19.72,5.81,-90,1]]);
  group(m,-23.78,106.77,3.11,[[0,-2.8,7.83,5.56,180],[-1.89,2.48,5.91,4.21,-90]]);
  group(m,-13.07,108.21,6.29,[[0,0,12.65,6.7,0,2]]);
  group(m,-22.47,139.62,.32,[[0,0,18.29,8.09,-90,1]]);
  group(m,-8.48,138.89,7.47,[[0,0,9.65,8.96,0,2]]);
  group(m,-6.48,159.08,5.35,[[0,0,18.86,5.18,180,2]]);
  group(m,-11.63,173.46,-3.45,[[0,0,10.83,7.5]]);
  group(m,-10.44,188.9,-5.34,[[0,-3.65,11.84,4.21,0,2],[-3.87,1.11,5.84,4.08,-90],[3.78,2.06,7.28,4.38,90]]);
  group(m,-8.39,198.04,-1.65,[[0,-1.46,12.78,3.81],[3.27,1.75,4.28,3.1,180]]);
  group(m,-8.96,210.66,-5.61,[[4.01,.12,15.78,4.7,-90,1],[-1.72,-5.5,6.9,5.21],[-2.37,1.8,8.14,6.04,0,2]]);
  group(m,-7.19,225.22,-9.24,[[0,-2.71,11.1,5.41],[3.4,2.57,5.54,4.26,-90]]);
  group(m,-7.07,236.36,-3.75,[[0,0,14.23,11.16,0,2]]);
  // The separate street houses on the other side of the rear lane.
  group(m,-22.06,178.77,-5.64,[[0,-2.3,8.91,4.62,180],[2.89,2.23,4.62,3.26,-90]]);
  group(m,-21.94,200.59,-4.49,[[-3.41,0,12.09,4.12,-90],[1.9,-3.5,7,5],[1.8,3.67,6.29,4.81]]);
  group(m,-21.82,212.84,-4.27,[[0,-2.16,8.49,4.63,180],[2.55,2.12,4.4,3.43,-90]]);
  group(m,-23.94,222.86,-1.43,[[0,0,11.1,5,-90]]);
  group(m,-22.3,236.66,-2.66,[[0,-4.72,12.39,5.01,0],[-4.04,2.48,9.64,4.36,-90],[.23,5.18,4.09,4.1]]);
}
function east(m){
  group(m,22.04,-19.07,8.15,[[0,-3.92,9.98,5.33],[2.12,2.61,7.54,5.72,90]]);
  group(m,19.03,-2.7,3.23,[[0,-5.05,13.48,5.42,0,2],[-4.63,2.67,10.08,4.13,90],
    [4.51,.49,5.65,4.38,-90],[.97,5.71,7.01,4.08,180]]);
  group(m,8.84,15.15,-10.6,[[0,0,4.46,3.27,180]]);
  group(m,17.11,10.28,3.7,[[0,-2.8,11.14,4.92,180],[3.15,2.35,5.67,4.38,90]]);
  group(m,11.91,19.69,-1.99,[[0,0,11.74,5.61,180,2]]);
  group(m,11.52,30.26,-4.47,[[0,0,9.06,4.42]]);
  // Two inward-turning guest courts along the first bend.
  group(m,20.04,44.82,-19.97,[[0,-10.08,12.09,5.73,0,2,'court'],[-3.95,-5.73,3.2,4.13,90],
    [-3.95,-2.76,2.96,4.14,90,-1],[-3.95,3.19,9.01,4.06,90,1,'bank'],
    [4.05,-3.02,8.21,4.06,90,2],[.09,4.92,10.93,6.08,180,2,'court-return'],[3.46,10.38,5.12,5.16,90]]);
  group(m,19.14,58.18,-21.58,[[0,0,6.61,3.75,0,0,'bridge']]);
  group(m,27.74,66.37,-26.41,[[0,-6.87,16.72,3.72,0,0,'bridge'],[-6.76,-3.47,3,3.41,90],
    [-6.76,-.43,3.17,3.34,90,-1],[-6.76,2.49,2.75,3.43,90],
    [-4.41,6.01,7.83,5.08,180,2,'court'],[6.21,.12,10.44,4.41,90,2],[2.31,1.54,4.81,3.11,180]]);
  group(m,28.57,81.32,-26.45,[[0,0,10.13,4.95,90,1,'bank']]);
  group(m,35.43,114.04,5.56,[[0,0,13.08,4.23,90,1]]);
  group(m,38.52,138.25,12.35,[[0,-9.39,21.68,7.16],[-2,3.54,18.68,8.23,90,2]]);
  group(m,29.65,155.17,9.51,[[0,0,11.6,5.61,0,2,'bridge']]);
  group(m,29.57,166.09,6.16,[[0,0,9.62,5.33,180]]);
  group(m,25.2,175.5,8.79,[[0,-3.27,9.9,5.15],[-2.91,2.51,6.66,4.09,90]]);
  group(m,25.05,191.82,2.03,[[-1.97,-5.42,9.51,5.29],[-4.21,-.12,5.54,4.99,90,-1],
    [0,5.33,13.4,5.26,180,2],[4.46,.34,4.76,4.65,90]]);
  group(m,25.95,213.57,-.19,[[0,-5.43,14.88,6.84,0,2],[-5.28,.9,5.9,4.53,90,-1],
    [-1.03,6.32,12.91,4.98,180],[5.16,-.18,4.6,3.46,90]]);
  group(m,24.96,226.78,.25,[[0,-2.01,12.97,4.53],[-4.06,2.14,4.92,4.27]]);
}

// Stations along O stream w1097382896. Each gives local south, west and east
// water edges and the outside edge of the east bank, short of the street.
const banks=[
  [20,-8.8,1.54,20.3],[32,-5.1,3.94,21.9],[44.7,-.58,6.8,24.4],
  [60.8,4.81,13.36,31.5],[68.4,7.76,16.49,35.4],[81,12.26,21.83,43],
  [90,16.22,24.87,42],[105,17.19,27.16,42],[115,16.4,26.13,40],
  [132,13.78,23.53,40],[146,11.4,21.03,40],[156,10.07,18.97,37],
  [175,7.2,14.63,36],[190,5.82,12.54,35],[205,4.59,11.5,34],
  [219,4.68,10.76,33],[235,5.78,11.81,33],[239,6.11,12.3,33]
];
const crossings=[[4.4,61.9,13.9,60.2],[16,106.2,28.1,106.2],[9.5,155.3,19.7,156.6],[4,234.9,13.9,233.7]];
const walkWest=[[-12.3,-1],[-12.9,17],[2,62.4],[13.1,89.5],[14.3,105.6],[8.3,151.7],[2.5,182.5],[-.2,202.3],[1.4,227.5],[2.9,235.1]];
const walkEast=[[-12.3,-1],[3,15.9],[3.3,20.2],[5.9,34.7],[8.9,45.4],[26.4,89.4],[29.5,101.4],[28,119.1],[26.4,126.8],[16.2,188.1],[16.1,233.4]];
const lerp=(a,b,t)=>a+(b-a)*t;
function interpolate(z,list,index,axis){
  for(let i=1;i<list.length;i++){
    const a=list[i-1],b=list[i];
    if(z<=b[axis])return lerp(a[index],b[index],(z-a[axis])/(b[axis]-a[axis]));
  }
  return list.at(-1)[index];
}
const bank=(z,i)=>interpolate(z,banks,i,0);
// The photographed embankment alternates slanted fieldstones with short
// horizontal courses. Turn the UVs, leaving the mortar in the same stone cell.
function revetment(m,x,z,u,v,f){
  const point=(q,y,d=0)=>[lerp(x,u,q)+f*(d-y*.344),y,lerp(z,v,q)];
  const count=Math.ceil(Math.hypot(u-x,v-z)/2.73);
  const lip=y=>point(y,-.118,.067),foot=y=>point(y,-1.27);
  for(let i=0;i<count;i++){
    const j=i/count,k=(i+1)/count,seed=z+i*5+f;
    const reach=Math.hypot(u-x,v-z)/count;
    const a=reach*.117,b=.142,col=tint(stone,.96+.066*sin(seed));
    const uv=(a,b)=>[.5+a-b,.5+a+b];
    m.face(foot(j),foot(k),point(k,-.118),point(j,-.118),col,TEX.stone,
      [uv(-a,-b),uv(a,-b),uv(a,b),uv(-a,b)]);
  }
  m.face(lip(0),lip(1),point(1,.02,.059),point(0,.02,.059),tint(slab,.89));
  m.face(foot(0),foot(1),point(1,-1.053,.044),point(0,-1.053,.044),0x746d52);
  m.face(lip(0),lip(1),point(1,-.118),point(0,-.118),0x756a59);
  m.face(point(0,.02,.059),point(1,.02,.059),[u-.48*f,.02,v],[x-.48*f,.02,z],slab);
  // The outlets and water stains are placed by eye. No water mesh intersects
  // the dry upper walks or the ends of the four pedestrian spans.
  for(const station of f>0?[48.23,101.11,170.2]:[38.15,93.47,136.5,197.12]){
    if(station<=z||station>v)continue;
    const outlet=(r,t,h)=>point((station-z+r*cos(t))/(v-z),r*sin(t)-.522,h);
    for(let i=0;i<10;i++){
      const t=i*PI*.2,p=t+PI*.2;
      const a=outlet(.201,t,.246),b=outlet(.201,p,.246);
      const c=outlet(.153,t,.246),d=outlet(.153,p,.246);
      m.face(a,b,outlet(.201,p,-.04),outlet(.201,t,-.04),i<5?0x86816e:0x595346);
      m.face(a,b,d,c,i<5?0xbdb6a7:0x979080);
      m.face(c,d,outlet(.153,p,.05),outlet(.153,t,.05),0x403d33);
      m.tri(outlet(.153,p,.05),outlet(.153,t,.05),outlet(0,0,.05),0x231f1c);
    }
    const edge=(a,h)=>point((station-z+a)/(v-z),h,.031);
    m.face(edge(-.132,-.68),edge(.119,-.68),edge(.065,-1.012),edge(-.162,-1.159),0x746446);
    m.tri(edge(.124,-.811),edge(.23,-1.164),edge(.024,-1.087),0x7c704f);
  }
}

// Shallow summer water over a sandy bed. Preserve the narrow thread of
// water along the bank opposite the pavilion, including its two wet edges.
function shallows(m,z,a,b,p,l,r){
  const band=(x,k,c,h,y,t)=>m.face([x,y,z],[k,y,z],[h,y,p],[c,y,p],t);
  band(a-.29,a+.078,l-.29,l+.078,-1.175,0x89745a);
  band(b-.118,b+.29,r-.118,r+.29,-1.175,0x877659);
  band(a,b,l,r,-1.145,0x637870);
  for(const s of both){
    const x=s<0?a:b,y=s<0?l:r;
    const w=t=>.19+.07*cos(t*.8+s);
    band(x-s*w(z),x,y-s*w(p),y,-1.128,s<0?0x666f5f:0x566b61);
  }
  // Scattered damp patches on the sandy margins.
  const s=sin(z*1.37),ripple=cos(p*.82);
  const mark=(x,k,t,d)=>[lerp(x,k,t)+d,-1.171,lerp(z,p,t)];
  if(s>.18)m.tri(mark(a,l,0,-.49),mark(a,l,1,-.392),mark(a,l,.759,-.42-.331*s),0x907558);
  if(ripple<-.224)m.tri(mark(b,r,.02,.36),mark(b,r,.09,.617),mark(b,r,.864,.392),0x866f55);
  // Cut highlights break up the flat water between the bridge piers.
  const h=(z+p)*.5,off=.29+.182*sin(h),t=(lerp(a,b,off)+lerp(l,r,off))*.5;
  const q=.273+.119*sin(z*2.13);
  m.tri([t-q,-1.107,h],[t+q,-1.107,h+.094],[t-q*.21,-1.107,h+.121],0x87958a);
  if(cos(h*1.29)>.3)m.tri([t-.073,-1.105,h+.27],[t+.53,-1.105,h+.24],[t+.24,-1.105,h+.19],0x9fa89a);
}

// Square stone end posts and slender metal bars enclose the culvert at the
// entrance. Their footprint follows the already blocked edge of the apron.
function guard(m,left,right,z){
  const n=Math.round((right-left)/.239),red=0x775246;
  for(const x of [left+.18,right-.18]){
    m.box(x,z,.288,.268,-.183,.679,stone);
    m.box(x,z,.355,.366,.649,.769,slab);
    m.ring(x,z,.21,.21,.741,.159,.159,.863,slab,4,slab,PI*.25);
  }
  const a=left+.31,b=right-.31;
  for(const y of [.148,.692])m.beam([a,y,z],[b,y,z],.071,red);
  for(let i=1;i<n;i++){
    const x=lerp(a,b,i/n);
    if(i%8===0)m.beam([x,-.188,z],[x,.69,z],.071,0x6a4238);
    else m.face([x-.018,.14,z],[x+.018,.14,z],[x+.018,.708,z],[x-.018,.708,z],red);
  }
}

function stream(m){
  const edge=-28.66;
  // The north forecourt lies on a covered section of the channel.
  floor(m,-4.18,-4.55,48.96,49.1,0,earth);
  for(let i=1;i<banks.length;i++){
    const [p,a,b,c]=banks[i-1],[q,x,u,v]=banks[i];
    const land=(l,r,h,k)=>m.face([l,0,p],[r,0,p],[k,0,q],[h,0,q],earth);
    land(edge,a,edge,x);
    land(b,c,u,v);
    for(const [s,t,f] of [[a,x,1],[b,u,-1]]) {
      const l=s+.54*f,r=t+.54*f;
      if(!m.near)m.wall([l,-1.57,p],[r,-1.57,q],[s,0,p],[t,0,q],stone);
      else{
        revetment(m,s,p,t,q,f);
        m.face([s-.48*f,.026,p],[t-.48*f,.026,q],[t-1.04*f,.026,q],[s-1.04*f,.026,p],0x798145);
      }
    }
    // The sand bars leave the shallow ribbon of water off centre.
    const l=lerp(a,b,.69+.05*cos(i)),r=lerp(x,u,.69+.05*cos(i+1));
    const k=lerp(a,b,.36+.08*sin(i)),h=lerp(x,u,.36+.08*sin(i+1));
    m.face([a,-1.2,p],[b,-1.2,p],[u,-1.2,q],[x,-1.2,q],0x9a8065);
    if(!m.near){
      m.face([k,-1.15,p],[l,-1.15,p],[r,-1.15,q],[h,-1.15,q],0x667266);
      continue;
    }
    for(const s of both){
      const x0=s<0?a:b,x1=s<0?x:u;
      const k=s<0?walkWest:walkEast;
      const w0=interpolate(p,k,0,1)+s*1.68,w1=interpolate(q,k,0,1)+s*1.68;
      m.face([x0+1.04*s,.02,p],[x1+1.04*s,.02,q],[w1,.02,q],[w0,.02,p],0x85874c);
    }
    const n=Math.ceil((q-p)/2.56);
    const edgeAt=t=>{
      const z=lerp(p,q,t),bend=Math.max(0,1-Math.abs(z-78)/21);
      const wiggle=.16*sin(z*.562)+.18*sin(z*.236);
      return [z,lerp(k,h,t)+wiggle+bend*1.05,lerp(l,r,t)+wiggle+bend*1.63];
    };
    for(let j=0;j<n;j++){
      const lo=j/n,hi=(j+1)/n,t=(lo+hi)*.5;
      const z=lerp(p,q,t),left=lerp(a,x,t),right=lerp(b,u,t),outer=lerp(c,v,t),dz=(q-p)/n;
      m.tread((left+edge)*.5,z,left-edge,dz,0);
      m.tread((right+outer)*.5,z,outer-right,dz,0);
      if(!crossings.some(([,z1,,z2])=>Math.abs(z-(z1+z2)*.5)<dz*.5+1.76)){
        const l=Math.abs(z-78.61)>dz*.5+3.36?left:15.23;
        if(right-l>.64)m.rect((l+right)/2,z,right-l-.52,dz,1.13);
      }
      shallows(m,...edgeAt(lo),...edgeAt(hi));
    }
  }
  for(const [z,a,b] of [banks[0],banks.at(-1)]){
    m.box((a+b)/2,z,b-a,.3,-1.9,-.17,stone,TEX.stone,.79,.39);
    m.rect((a+b)/2,z,b-a,.3,.82);
    if(m.near)guard(m,a,b,z);
  }
  for(const [route,width] of [[walkWest,2.77],[walkEast,2.03]]){
    for(let i=1;i<route.length;i++) {
      const [x,z]=route[i-1],[u,v]=route[i];
      path(m,x,z,u,v,width,0xbcb4a4);
      if(route===walkWest&&i>1)path(m,x+.81,z,u+.81,v,.43,0xa66b57,.054);
    }
  }
}

// A pierced parapet and flower trough like those seen from the towpath.
// Cut the openings all the way through the slab, including the inner reveals.
function parapet(m,z,w,s){
  const stone=0x968c7c,a=w*.5,n=4,width=(a-1.033)/n;
  for(const side of both){
    for(let i=0;i<n;i++){
      const u=side*(.878+(i+.5)*width);
      const edge=(x,y,t)=>[u+x,y,z+t*.073];
      const frame=t=>[edge(-width*.5,.195,t),edge(width*.5,.195,t),edge(width*.5,.794,t),edge(-width*.5,.794,t)];
      const hole=t=>[edge(0,.329,t),edge(.204,.501,t),edge(0,.674,t),edge(-.204,.501,t)];
      for(const d of both){
        const p=frame(d),q=hole(d);
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          m.face(p[i],p[j],q[j],q[i],stone);
          if(d>0)m.face(q[i],q[j],hole(-1)[j],hole(-1)[i],i<2?slab:0x6a6359);
        }
      }
    }
    const x=side*(a-.108);
    m.box(x,z,.227,.194,.121,.934,stone);
    m.box(x,z,.273,.227,.893,1.007,slab);
  }
  m.box(0,z,w-.227,.166,.073,.216,stone);
  m.box(0,z,w-.227,.208,.769,.865,slab);
  m.box(0,z,1.756,.154,.188,.819,stone);
  m.box(0,z+s*.113,1.894,.333,.602,.912,0x87785e);
  m.box(0,z+s*.106,2.007,.394,.893,.982,slab);
  const d=z+s*.106;
  m.face([-.915,1.002,d-.152],[.915,1.002,d-.152],[.915,1.002,d+.152],[-.915,1.002,d+.152],0x554530);
  m.foliage(()=>{
    for(let i=-5;i<=5;i++){
      const x=i*.163,h=1.2+.103*cos(2*i),a=z+s*.121;
      m.tri([x-.087,.997,a],[x-.156,h,a-.112],[x+.152,1.03,a+.087],0x6a7f43);
      m.tri([x-.059,.996,a+.118],[x+.162,h+.074,a-.074],[x+.098,1.017,a-.143],0x4f653a);
      m.tri([x-.076,h-.036,a-.131],[x-.169,h+.037,a-.124],[x-.146,h-.072,a-.084],i%2?0xb95546:0xdbc26b);
    }
  });
}

function bridge(m,x,z,u,v,kind){
  along(m,x,z,u,v,w=>{
    const rail=kind===0||kind===2,span=w+1.14,width=rail?2.02:1.87;
    m.box(0,0,span,width,-.23,.106,rail?stone:0xb4a993);
    m.tread(0,0,span,width,.106);
    if(m.near&&rail){
      m.box(0,0,.673,width,-1.47,-.394,stone,TEX.stone,.347,.237);
      m.box(0,0,.853,width+.17,-.423,-.226,slab);
    }else for(const f of both){
      m.box(f*w*.21,0,.62,width,-1.52,-.32,stone);
      m.box(f*w*.21,0,.88,width+.15,-.32,-.23,slab);
    }
    if(!m.near)return;
    if(rail)for(const s of both){
      const z=s*(width/2-.08),railWidth=w-1.03;
      m.rect(0,z,railWidth,.13,.96);
      if(kind===2){
        parapet(m,z,railWidth,s);
        continue;
      }
      for(const h of [.19,.764,.91])m.beam([-railWidth/2,h,z],[railWidth/2,h,z],h>.9?.087:.044,0x493e36);
      for(let i=0;i<=28;i++){
        const x=railWidth*(i/28-.5);
        if(i%14===0){
          m.box(x,z,.148,.149,.121,1.006,stone);
          m.box(x,z,.193,.187,.983,1.057,slab);
        }else m.beam([x,.177,z],[x,.911,z],.038,dark,3);
      }
    }
    m.wall([-span/2,.13,width/2],[span/2,.13,width/2],[-span/2,.13,-width/2],[span/2,.13,-width/2],slab,TEX.paving,w/.56,3);
  });
}

function fence(m,x,z,u,v,ivy=false){
  along(m,x,z,u,v,w=>{
    m.box(0,0,w,.29,-.25,1.92,plaster);
    m.rect(0,0,w,.29,2.07);
    for(const f of both){
      m.face([-w/2,1.91,f*.31],[w/2,1.91,f*.31],[w/2,2.13,0],[-w/2,2.13,0],tile);
      if(!m.near)continue;
      const n=Math.ceil(w/3.8);
      for(let i=0;i<n;i++){
        const a=w*((i+.5)/n-.5);
        panel(m,a,.17*f,w/n,0,1.25,'brick');
        if(ivy&&i%4!==3)vine(m,a,.21*f,w/n,1.57+.22*sin(a),f);
      }
      m.beam([-w/2,1.82,.13*f],[w/2,1.82,.13*f],.14,timber);
    }
  });
}

// One closed low-poly crown per bough, with no hidden caps between rings.
function crown(m,x,z,r,low,mid,top,c){
  const twist=low<0?x*.79+z*.347:0;
  const node=(i,k,y)=>[x+k*cos(i*PI*.4+twist),y,z+k*sin(i*PI*.4+twist)];
  for(let i=0;i<5;i++){
    const j=low<0?i+.389:i;
    const a=node(i,r,mid),b=node(i+1,r,mid),h=node(j,.561*r,top),k=node(j+1,.561*r,top);
    if(low>0){
      const bottom=j=>node(j,r*.48,low+(mid-low)*(.16+.09*sin(z+2*j*PI*.4)));
      const p=bottom(i),q=bottom(i+1);
      m.tri([x,low,z],p,q,tint(c,.78));
      m.face(p,q,b,a,tint(c,.88));
    }else m.tri([x,low,z],a,b,tint(c,.86));
    m.face(a,b,k,h,c);
    m.tri([x,top+(low<0?.186:.08)*r,z],h,k,tint(c,1.06));
  }
}
// The dome breaks into hanging sprays. Keep an open skirt so the branches
// and the water behind it remain visible when walking past the willow.
function willowCrown(m,x,z,a,r,y,c){
  const node=(i,d,h,turn=0)=>{
    const t=a+i*PI/3+turn;
    return [x+r*d*cos(t),Math.max(2.186+.124*sin(z+i),y+r*h),z+r*d*sin(t)];
  };
  const limb=i=>{
    const u=sin(a+2*i*PI/3),v=cos(x+i*PI/3);
    return [node(i,.581+.093*u,.427+.117*v,.114),
      node(i,1.02+.093*v,-.128+.128*u),
      node(i,.998+.127*v,-.811+.165*v,-.081*u)];
  };
  const top=node(0,.169,.792),base=node(0,.15,-.541);
  for(let i=0;i<6;i++){
    const [p,q,b]=limb(i),[u,v,d]=limb(i+1);
    const f=sin(a+i*2.93),tone=tint(c,1+.098*f);
    m.tri(top,p,u,tint(tone,1.094));
    m.face(p,q,v,u,tone);
    m.tri(q,v,base,tint(c,.684));
    m.tri(q,v,b,tint(tone,.886));
    m.tri(b,v,d,tint(tone,.948));
    // Narrow outer sprays divide the skirt into two uneven fringes.
    const joint=node(i+.46,1.031+.078*f,-1.044+.116*f);
    m.tri(b,joint,d,tint(tone,.912));
    m.tri(b,joint,node(i+.18,1+.103*f,-1.618-.318*f),tint(tone,.817));
    m.tri(joint,d,node(i+.81,1.051-.131*f,-1.81+.401*f),tint(tone,.867));
  }
}

function twigs(m,x,z,t,u,v,y,r,a,willow){
  for(const s of both){
    const k=a+s*.771,w=.049;
    const px=lerp(x,u,.817),pz=lerp(z,v,.817),h=lerp(t,y,.817);
    const qx=u+r*cos(k)*.73,qz=v+r*sin(k)*.73,l=y+r*(s<0?.17:.224);
    const b=[px-w*sin(k),h,pz+w*cos(k)];
    m.tri([px+w*sin(k),h,pz-w*cos(k)],b,[qx,l,qz],0x655040);
    const dx=cos(k),dz=sin(k),ax=u+r*.894*dx,az=v+r*.894*dz,d=y-r*.149;
    m.tri([px,h-w,pz],[px,h+w,pz],[ax,d,az],0x563f33);
    if(willow){
      const down=Math.max(2.315,y-r*(1.867+.129*sin(k)));
      const mx=ax+.273*dx,mz=az+.273*dz,my=lerp(d,down,.219);
      const t1=[mx+.031*dz,my,mz-.031*dx],t2=[mx-.031*dz,my,mz+.031*dx];
      m.tri([ax,d,az],t1,t2,0x604735);
      m.tri(t1,t2,[mx+.163*dx+.146*dz,down,mz+.163*dz-.146*dx],0x675343);
      m.tri([mx,my-.027,mz],[mx,my+.027,mz],[mx+.46*dx-.22*dz,my-.67,mz+.46*dz+.22*dx],0x59432e);
      const fx=mx+.382*dx-.182*dz,fz=mz+.382*dz+.182*dx,fy=my-.557;
      m.tri([fx-.026,fy,fz-.018],[fx+.026,fy,fz+.018],[fx-.139*dz,down+.311,fz+.139*dx],0x66553c);
    }
    const a1=lerp(px,qx,.64),a2=lerp(pz,qz,.64),a3=lerp(h,l,.64);
    m.tri([a1-w*.58,a3,a2],[a1+w*.58,a3,a2],[qx+r*.12*cos(k+.9),l+r*.246,qz+r*.163*sin(k+.9)],0x59432e);
  }
}

function tree(m,x,z,h,willow=false){
  const c=willow?(m.near?0x71894f:0x516d40):0x647a43;
  if(!m.near){
    m.ring(x,z,h*.33,h*.31,h*.48,h*.16,h*.15,h*.91,c,5);
    return;
  }
  m.ring(x,z,h*.026,h*.026,-.4,h*.005,h*.005,h*.86,0x5d4937,5,null);
  m.rect(x,z,.27,.27,h*.53);
  m.beam([x,0,z],[x,.85,z],h*.054,0xdedacc,5);
  // Lean the riverward limbs slightly out over the bank. The winter trunk stays put.
  const leaves=4,lean=willow&&z>=20?(x<(bank(z,1)+bank(z,2))*.5?1:-1)*h*.094:0;
  for(let i=0;i<leaves;i++){
    const a=z+2.4*i,r=(willow?.216:.184)*h,u=x+(i?r*cos(a)+lean:0),v=z+(i?r*sin(a):0);
    const t=i?h*(.72+(willow?.035*sin(a*.943):0)):h*.86;
    if(i)m.beam([x,h*.37,z],[u,t,v],.11,0x665443);
    const hue=tint(c,1+cos(a)*.092);
    twigs(m,x,z,i?h*.37:0,u,v,t,r,a,willow&&i);
    m.foliage(()=>{
      if(willow)willowCrown(m,u,v,a,r,t,hue);
      else crown(m,u,v,r,t-r*1.21,t,t+r*.68,hue);
    });
  }
}
function shrub(m,x,z,r){
  const c=tint(0x4e6538,1+sin(x*.9)*.1);
  crown(m,x,z,r,-.49,r*.47,r*.991,c);
}
function seat(m,x,z,angle){
  m.frame(x,z,angle*DEG,()=>{
    for(const s of both)m.box(s*.69,0,.19,.4,0,.39,stone);
    m.box(0,0,1.99,.47,.39,.53,slab);
    m.rect(0,0,1.99,.47,.54);
  });
}
// The old guest courtyards have a stone step under the timber gallery.
// Align the steps to a clear bay between the gallery columns.
function gallery(m,width,front,y,bay,returnWall){
  const z=front+1.165,offset=returnWall?bay/2:-bay/2;
  steps(m,offset,z,2.01,2);
  const outer=width*.5-.102,inner=1.098;
  for(const s of both){
    // At the south room the returning west wall meets the last step.
    if(s>0&&returnWall)continue;
    const r=outer-inner-s*offset,x=s*(outer-r*.5);
    m.box(x,z-.133,r,.13,y+.072,y+.163,timber);
    m.box(x,z-.133,r+.084,.125,y+.477,y+.546,dark);
    const pots=s*offset<0;
    m.rect(x,pots?z-.02:z-.133,r,pots?.39:.138,y+.601);
    const count=Math.ceil(r/.297);
    for(let j=0;j<count;j++){
      const u=offset+s*(inner+j*r/count);
      if(!j){
        m.box(u,z-.133,.129,.144,y,y+.578,timber);
        m.ring(u,z-.133,.093,.093,y+.577,.052,.052,y+.678,timber,6);
        m.box(u,z-.133,.146,.169,y-.055,y+.208,slab);
      }else m.beam([u,y+.146,z-.133],[u,y+.497,z-.133],.052,timber);
    }
  }
  for(let i=1;i<3;i++){
    const p=z-.303*i;
    m.face([-outer,y+.022,p],[outer,y+.022,p],[outer,y+.022,p+.031],[-outer,y+.022,p+.031],dark);
  }
  for(let j=0;j<5;j++){
    const x=Math.sign(offset)*(-width*.5+.49+j*.276);
    m.ring(x,z+.098,.069,.074,0,.123,.119,.234,0x744431,5,0x4c4932);
    for(const s of both)m.tri([x,.191,z+.051],[x+.128*s,.421,z+.021],[x+.065*s,.367,z+.179],0x42653e);
    m.tri([x-.034,.212,z+.097],[x+.033,.212,z+.098],[x,.427,z+.109],0x325236);
    m.tri([x-.102,.411,z+.119],[x+.102,.411,z+.13],[x,.336,z+.116],j%2?0xe0b955:0xb34739);
  }
}

// Twin globes on a white pole below a small inclined solar panel.
function lamp(m,x,z,a){
  m.frame(x,z,a*DEG,()=>{
    const pole=0xdad5c9;
    m.rect(0,0,.172,.172,2.73);
    m.box(0,0,.234,.234,0,.271,slab);
    m.beam([0,.25,0],[0,2.86,0],.097,pole);
    m.beam([-.247,2.263,0],[.247,2.263,0],.077,pole);
    for(const s of both){
      const u=s*.239;
      m.ring(u,0,.073,.072,2.126,.15,.15,2.25,pole,5,null);
      m.ring(u,0,.15,.15,2.25,.089,.089,2.357,0xf2eddf,5,null);
      m.ring(u,0,.1,.095,2.35,.05,.05,2.419,0x778078,5,null);
    }
    const at=(x,v,off)=>[x,2.876+v,.113-v*.607+off];
    function bar(x,u,v,t,z,c){
      m.face(at(x,v,z),at(u,v,z),at(u,t,z),at(x,t,z),c);
    }
    bar(-.437,.437,-.234,.234,0,pole);
    bar(-.404,.404,-.206,.206,.032,0x374763);
    for(const u of [-.2,0,.2])bar(u-.014,u+.014,-.208,.208,.064,0x91a1ab);
    bar(-.4,.4,-.016,.016,.063,0x91a1ab);
    m.beam([0,2.586,0],[0,2.722,.205],.064,slab);
  });
}

function promenade(m){
  // Keep the street furniture on the grass shoulders, outside the crossings.
  for(const [x,z] of [[-9.57,33],[-4.32,49],[1.96,67],[9.34,85],[11.74,97],[7.51,143]])
    lamp(m,x,z,-54);
  for(const [x,z] of [[9.1,41],[23.69,79],[30.12,111],[25.13,143]])lamp(m,x,z,115);
}

function pavilionRibs(m,node,i){
  const darkGreen=0x244d44,cyan=0x497868;
  const [x,,z]=node(i,1.76,0);
  m.ring(x,z,.149,.149,2.57,.181,.181,2.719,0x804731,6);
  const local=(k,r,h)=>node(i+k,r,h);
  m.beam(local(0,1.53,2.583),local(0,2.19,2.649),.163,darkGreen);
  m.beam(local(0,1.49,2.692),local(0,2.42,2.847),.117,cyan);
  m.beam(local(0,1.884,2.683),local(1,1.884,2.683),.08,0x8b4336);
  m.beam(local(0,1.903,2.79),local(1,1.903,2.79),.053,0xb79966);
  // Place the tiled ribs on the folded facets below, so the edge of every
  // cylindrical tile meets its eave even where a corner sweeps upwards.
  const chord=(t,r,h,q,y)=>{
    const a=local(t<.5?0:1,r,h),b=local(.5,q,y),u=t<.5?2*t:2-2*t;
    return a.map((v,j)=>lerp(v,b[j],u));
  };
  for(let j=1;j<6;j++){
    const t=j/6;
    const p=chord(t,2.74,3.281,2.33,2.998),q=chord(t,1.43,3.571,1.21,3.497);
    m.beam(p,q,.104,cyan);
    m.beam(q,local(t,.34,4.414),.088,cyan);
    // Exposed tile end faces point outwards, with a low rounded lip.
    const a=(i+1)*PI/3;
    const end=(t,h)=>[p[0]+.058*cos(a)-t*sin(a),p[1]+h,p[2]+.058*sin(a)+t*cos(a)];
    m.face(end(-.064,-.06),end(.064,-.06),end(.064,.042),end(-.064,.042),0xb19f7e);
    m.tri(end(-.064,-.059),end(0,-.118),end(.064,-.059),0x8b8169);
  }
  for(const t of [0,.5]){
    const p=chord(t,2.74,3.24,2.33,2.96),q=chord(t+.5,2.74,3.24,2.33,2.96);
    m.tri([0,2.883,0],p,q,darkGreen);
  }
  const p=local(0,2.72,3.274);
  m.beam(p,local(0,2.884,3.409),.108,0xaca085,5);
  const k=local(.5,1.66,-.234);
  m.frame(k[0],k[2],i*PI/3-PI/6,()=>{
    m.box(0,0,.394,.108,-.487,-.181,0x3e3a2f);
  });
}

function basin(m,x,z){
  const p=(i,r,h)=>{
    const a=i*PI/8,k=(1+sin(3*a)*.16)*r;
    return [x+k*cos(a),h,z+1.36*k*sin(a)];
  };
  for(let i=0;i<16;i++){
    m.face(p(i,.64,.19),p(i+1,.64,.19),p(i+1,.75,.2),p(i,.75,.2),i%2?stone:slab);
    m.face(p(i,.79,.01),p(i+1,.79,.01),p(i+1,.75,.2),p(i,.75,.2),stone);
    m.tri([x,.18,z],p(i,.65,.18),p(i+1,.65,.18),0x6f8474);
  }
  m.ring(x,z-.76,.24,.26,.15,.13,.16,.56,0x898572,6);
  for(const [u,v,r,h,c] of [[-.281,-.719,.166,.481,0x967757],[.239,-.65,.178,.352,0xb3a17f],
      [-.115,-.537,.156,.414,0xab8e65],[.125,-.519,.126,.289,0x7a8464]]){
    m.ring(x+u,z+v,r,r*.844,.153,r*.63,r*.571,h,c,5);
  }
  m.tri([x-.36,.205,z+.24],[x+.19,.205,z+.19],[x+.068,.205,z+.258],0x91a19a);
  m.rect(x,z,1.47,1.92,.58);
}
function patio(m,x,z,angle,w,d,jars=true) {
  m.frame(x,z,angle*DEG,()=>{
    mapped(m,[-w/2,.04,d/2],[w/2,.04,d/2],[w/2,.04,-d/2],[-w/2,.04,-d/2],'blocks');
    if(!jars)return;
    for(let i=0;i<3;i++){
      const u=w*.29-i*.51,r=.16+(i%2)*.064,v=d*.36;
      m.ring(u,v,r*.76,r*.76,.04,r,r,.29,0x583c2c,8,null);
      m.ring(u,v,r,r,.29,r*.75,r*.75,.48,0x654738,8,null);
      m.disc(u,v,r*.86,.48,.53,0x442d23,8);
    }
  });
}

// Three stumps and the opposite abutment by the pavilion do not support
// a continuous deck. Their slight lean and the old high-water line survive.
function piers(m){
  for(const [x,s] of [[2.76,.036],[4.28,-.074],[5.8,.087]]){
    const at=(f,g,t)=>[x+f*(.215-.033*t)+s*t,t*1.064-1.266,g*(.211-.035*t)-.07*t];
    const sides=[[-1,-1],[1,-1],[1,1],[-1,1]];
    for(let j=0;j<4;j++){
      const p=sides[j],q=sides[(j+1)%4];
      const a=t=>at(...p,t),b=t=>at(...q,t);
      m.face(a(0),b(0),b(.237),a(.237),0x665a46);
      m.face(a(.237),b(.237),b(.91),a(.91),tint(0xad9e87,.94+.061*sin(x+j)));
      m.face(a(.91),b(.91),b(1),a(1),0x958771);
    }
    m.face(...sides.map(p=>at(...p,1)),slab);
    if(x>3){
      for(const f of both){
        const p=(a,z)=>[x+a,-1.085,z*f];
        m.tri(p(-.29,.163),p(.174,.303),p(.357,.384),0x9da698);
        m.tri(p(-.162,.26),p(.343,.375),p(-.037,.384),0x82928a);
      }
    }
  }
  const p=(x,z,y)=>[x+z*.052,y,z];
  for(const f of both){
    const a=f*.687;
    m.face(p(6.646,a,-1.34),p(7.5,a,-1.34),p(7.54,a,-.248),p(6.699,a,-.248),0x90806c);
  }
  m.wall(p(6.646,-.687,-1.34),p(6.646,.687,-1.34),p(6.699,-.687,-.248),p(6.699,.687,-.248),0x998b77,TEX.stone,3,4);
  m.face(p(6.699,-.687,-.248),p(6.699,.687,-.248),p(7.54,.687,-.248),p(7.54,-.687,-.248),slab);
}


// Six-sided waterside pavilion and remnants of piles across the channel.
function pavilion(m){
  m.frame(12.79,78.61,-20.1*DEG,()=>{
    const node=(i,r,h)=>[r*cos(i*PI/3+PI/6),h,r*sin(i*PI/3+PI/6)];
    m.ring(0,0,1.88,1.88,-1.52,1.88,1.88,.03,stone,6,stone,PI/6);
    m.ring(0,0,2.14,2.14,.03,2.22,2.22,.17,slab,6,slab,PI/6);
    m.tread(-.22,0,4.19,2.14,.17);
    m.tread(0,0,2.02,3.55,.17);
    for(let i=0;i<6;i++){
      const [x,,z]=node(i,1.76,0);
      if(m.near)m.ring(x,z,.24,.24,.131,.165,.165,.5,0xb6a995,8);
      else m.disc(x,z,.23,.17,.49,stone,7);
      m.beam([x,.48,z],[x,2.93,z],.213,timber,6);
      m.rect(x,z,.39,.39,2.94);
      m.beam(node(i,1.87,2.79),node(i+1,1.87,2.79),.21,0x315e55);
      const a=node(i,2.74,3.24),b=node(i+1,2.74,3.24),c=node(i+.5,2.33,2.96);
      const e=node(i,1.43,3.53),f=node(i+1,1.43,3.53),g=node(i+.5,1.21,3.45);
      const tip=[0,4.6,0];
      m.face(a,c,g,e,0x436563,TEX.tile);
      m.face(c,b,f,g,0x426560,TEX.tile);
      m.tri(e,g,tip,0x467269,TEX.tile);
      m.tri(g,f,tip,0x507672,TEX.tile);
      if(m.near){
        pavilionRibs(m,node,i);
        m.beam(a,e,.13,0x84735a);
        m.beam(e,tip,.13,0x84735a);
        m.beam(a,c,.12,timber);m.beam(c,b,.12,timber);
        m.beam([x,2.58,z],a,.14,0x385d52);
      }
    }
    m.ring(0,0,.18,.18,4.49,.047,.047,4.93,0x756c5c,8);
    if(m.near)piers(m);
    else for(const x of [2.76,4.28,5.8])m.box(x,0,.39,.37,-1.28,-.23,baseStone);
  });
}
const baseStone=0x857d70;

function gardens(m){
  // Paved entrance court with a narrow stripe of red setts on the main way.
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    const x=-12.56+i*4,z=-13.45+4.34*j;
    mapped(m,[x,.024,z],[x+4,.024,z],[x+4,.024,z+4.34],[x,.024,z+4.34],'blocks');
  }
  path(m,-28.65,0,-10.6,-1.02,3.23,0xbeb5a3,.062);
  path(m,-12.26,-1.37,2.76,15.11,.51,0xa96051,.069);
  for(const f of both) {
    const x=f*6;
    floor(m,x,-7.05,3.2,2.59,.13,0x7e8951);
    tree(m,x,-7.07,6.29);
    seat(m,x,-4.66,0);
    for(let i=0;i<5;i++){
      const a=x+i*.53-1.08;
      shrub(m,a,-6.24,.25);
      m.foliage(()=>m.disc(a,-6.24,.126,.21,.36,i%2?0xb54232:0xd8b04c,6));
    }
  }
  tree(m,-5,13.2,6.79,true);
  tree(m,8.4,7.4,6.2);
  seat(m,-6.2,11.3,0);
  seat(m,6.75,9.3,90);
  path(m,-8.5,-11.3,8,-11.3,3.05,slab,.08);
  // Extend the landing back to the angled dining-room threshold.
  floor(m,-1.8,-15.86,4.36,2.06,.48,stone);
  steps(m,-1.8,-14.83,4.36,3);
  patio(m,19.68,44.13,-19.97,4.04,8.6,false);
  m.frame(20.04,44.82,-19.97*DEG,()=>{
    for(let i=0;i<3;i++){
      const z=-5.39-.61*i;
      m.face([-2.286,.037,z+.281],[-.526,.037,z+.281],[-.526,.037,z-.281],[-2.286,.037,z-.281],i%2?stone:slab);
    }
    basin(m,.69,-.68);
    tree(m,.97,-5.67,4.31);
  });
  patio(m,27.24,65.48,-26.41,6.8,7.07,false);
  m.frame(27.74,66.37,-26.41*DEG,()=>{
    m.face([-3.56,.037,2.558],[-1.77,.037,2.558],[-1.77,.037,3.152],[-3.56,.037,3.152],slab);
  });
  tree(m,28.72,64.4,4.79);
  patio(m,25.19,191.52,2.03,4.66,5.5);
  patio(m,25.89,214.32,-.19,5.61,5.72);
  patio(m,-9.89,189.87,-5.34,3.5,5.22);
  // A planted courtyard off the long western row.
  patio(m,-9.6,124.6,1,10.2,8.56);
  basin(m,-8.59,124.84);
  seat(m,-13.29,125.1,-90);
  tree(m,-11.62,121.59,5.29);
  tree(m,-21,118.5,8.44,true);
  tree(m,34.9,93,6.67,true);
  tree(m,35.7,100.3,7.71);
  tree(m,-3.91,150.7,7.06,true);
  tree(m,-4.9,165.1,6.46);
  for(let i=0;i<2;i++)seat(m,1.69+i*2.3,151.5,0);
  for(const [x,z] of [[-8,29],[-5.2,34],[4,82],[6.3,92],[-2.1,178],[19.5,141.1]]) {
    const u=x<bank(z,1)?bank(z,1)-1.13:bank(z,2)+1.13;
    tree(m,u,z,5.9+sin(z)*1.1,z<85||z>160);
  }
  for(let z=22;z<232;z+=z<88?1.58:2.48) {
    if(crossings.some(([,a,,b])=>Math.abs(z-(a+b)/2)<2.7)||Math.abs(z-78.61)<3.6)continue;
    if(z>88&&z<149&&z%2<1.06)continue;
    for(const f of both){
      if(f>0&&z>45&&z<126)continue;
      const x=bank(z,f<0?1:2),vx=x+f*.55;
      if(Math.abs(interpolate(z,f<0?walkWest:walkEast,0,1)-vx)>1.18)
        shrub(m,vx,z,.64+.13*cos(x+z));
    }
  }
}

function lanes(m){
  // Leave both ends of the service passage and every cross-alley clear.
  for(const [a,b] of [[-26,-5.11],[4.02,45],[45,87],[100,113],[130,149],[174,207],[210,228]])
    fence(m,-28.13,a,-28.13,b);
  for(const [x,z,a,b] of [[-28.13,-5.11,-20.8,-5.11],[-28.13,4.02,-20.8,4.02],[-13.29,2,-14.04,23.81],
    [6.32,1.09,6.17,12.51],[23.7,74.29,28.02,84.57],[31.32,91.36,32.58,104.85],
    [30.24,119.53,25.4,146.19],[24.52,151.33,34.88,152.95],[20.68,174.89,19.49,181.23],
    [-15.15,26.1,-14.97,30.04],[-9.47,35.62,-9.46,39.81],[-2.18,53.9,.25,59.52],
    [10.22,109.47,8.63,138.74],[-7.5,167,-3.52,178.11],[-2.97,181.3,-3.02,193.62],[-19,114,-19,132]])
    fence(m,x,z,a,b,true);
  for(const [x,z,a,b] of [[-27.87,94.72,-1.08,94.72],[-4.11,94.73,-4.46,116.81],
    [-4.46,116.81,-16.2,116.81],[-16.2,116.81,-16.31,149.09],[-16.31,149.09,-18.1,153.62],
    [-18.1,153.62,-18.72,166.78],[-18.72,166.78,-28.53,166.78],
    [-23.58,124.4,-.65,124.49],[-25.76,152.76,-.99,152.75],[7.45,155.1,20.8,156.88]])
    path(m,x,z,a,b,1.88,0xb9ae94);
}

export function folkhotel(m) {
  stream(m);
  for(let i=0;i<crossings.length;i++)bridge(m,...crossings[i],i);
  pavilion(m);
  west(m);
  east(m);
  lanes(m);
  // Whitewashed trunks flank the older street. The river willows sit off
  // the two mapped footways and leave clear approaches to all four bridges.
  for(let i=0;i<9;i++)tree(m,-29.62,11+i*24,6.1+.8*sin(i*2.4));
  for(const [x,z,h] of [[-9.41,25.4,6.71],[-8.62,46.76,7.74],[-3.5,52.85,8.1],
    [6.18,75.3,6.25],[27.2,97.08,6.42],[12.06,112.83,7.6],[10.49,130,6.74],
    [4.08,169.37,7.86],[.7,190.6,6.22],[12.92,208,7.34],[14.21,225,7.1]])tree(m,x,z,h,true);
  if(m.near){gardens(m);guide(m);promenade(m);}
}
