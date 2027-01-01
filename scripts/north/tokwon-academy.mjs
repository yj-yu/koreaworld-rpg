// Former Tokwon Abbey, Wonsan. The mapped court and the extra rear bay
// line up with the old plan. Local +Z faces the southwest entrance.
import {PI,TAU,cos,sin,hypot,tint} from './model-kit.mjs';

const sides=[-1,1],white=0xffffff,ivory=0xeee9dd,granite=0xb5b0a6,portland=0xcbbfa9;
const rim=0x948677,lead=0x6d7471,shadow=0x625a50,slate=0x4d5451;
const art={
  plaster:[7,4,4,135,112],brick:[7,145,4,252,112],stone:[7,4,120,152,190],
  slabs:[7,4,197,152,252],ivy:[7,161,119,252,252],
  arch:[8,4,5,79,131],short:[8,91,5,166,131],open:[8,177,5,252,131],
  cellar:[8,4,141,63,216],vent:[8,4,225,64,250],glassDoor:[8,71,142,164,251],paired:[8,173,142,252,251],
  portrait:[9,4,4,160,108],rock:[9,169,5,252,109],oak:[9,169,118,251,251],pond:[9,5,118,157,251]
};
const uv=([x,y])=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
const rand=k=>{const x=sin(k*7.457+61.9)*18238.67;return x-Math.floor(x);};
function panel(m,key,a,b,c,d,color=white) {
  const [cell,x,y,u,v]=art[key];
  m.face(a,b,c,d,color,cell,[[x,v],[u,v],[u,y],[x,y]].map(uv));
}
function face(m,x,z,w,y,t,c,key){
  const l=x-w/2,r=x+w/2,p=[[l,y,z],[r,y,z],[r,t,z],[l,t,z]];
  if(key)panel(m,key,...p,c);
  else m.face(...p,c);
}
function floor(m,x,z,w,d,y,c,key) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2,p=[[l,y,b],[r,y,b],[r,y,a],[l,y,a]];
  if(key)panel(m,key,...p,c);
  else m.face(...p,c);
}
function band(m,x,z,w,y,t,projection,color,top){
  const l=x-w/2,r=x+w/2,s=z+projection;
  m.face([l,y,s],[r,y,s],[r,t,s],[l,t,s],color);
  m.face([l,t,s],[r,t,s],[r,t,z],[l,t,z],top??tint(color,1.108));
  if(!m.near)return;
  m.face([l,y,z],[r,y,z],[r,y,s],[l,y,s],tint(color,.717));
  for(const a of [l,r])m.face([a,y,z],[a,y,s],[a,t,s],[a,t,z],tint(color,.849));
}
function course(m,a,b,z,y,h,material='plaster',color=white) {
  if(!m.near)return face(m,(a+b)/2,z,b-a,y,h,color,material);
  const rows=Math.ceil((h-y)/(material==='brick'?1.71:material==='stone'?2.17:5.5));
  const n=Math.ceil((b-a)/(material==='brick'?4.21:6.3)),w=(b-a)/n;
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const t=k=>y+(h-y)*k/rows;
    face(m,a+(i+.5)*w,z,w,t(j),t(j+1),tint(color,.964+.036*rand(8*i+j)),material);
  }
}
function bay(m,x,z,y,w,h,key,depth=0){
  const color=tint(white,.936+rand(x+y*9)*.064);
  face(m,x,z+.038,w,y,y+h,color,key);
  if(!depth||!m.near)return;
  const left=x-w/2,right=x+w/2,r=key==='short'?w*.194:w*.485;
  const top=y+h-r;
  const pt=(i,off,t)=>{
    const a=i*PI/8;
    return [x+(w/2+off)*cos(a),top+(r+off)*sin(a),z+t];
  };
  for(let i=0;i<8;i++){
    const a=pt(i,0,depth),b=pt(i+1,0,depth);
    m.face(a,b,pt(i+1,.105,depth),pt(i,.105,depth),i===3||i===4?0xd9cfbb:0xc2b6a3);
    m.face(pt(i,0,.026),a,b,pt(i+1,0,.026),tint(rim,.814+sin(i*.571)*.172));
  }
  for(const a of [left,right]){
    const b=a+(a<x?-.105:.105);
    m.face([a,y,z+.026],[a,y,z+depth],[a,top,z+depth],[a,top,z+.026],a<x?shadow:rim);
    face(m,(a+b)*.5,z+depth,.105,y,top,portland);
  }
  band(m,x,z+.015,w+.37,y-.113,y,depth+.064,0xcac2b0,ivory);
}

// The four wall runs enclose the existing courtyard. The old church was
// damaged in the war. Its low end and the attic parapet follow the campus
// perspective drawing, not the prewar silhouette of the much taller belfry.
const west=-26.42,east=29.94,back=-21.75,front=24.77,apse=-27.19,returnX=-7.1;
const l=-5.45,r=18.78,garden=-5.62,cloister=12.15,axis=10.45;
function mass(m){
  const slab=(x,b,z,q,t)=>{
    m.rect((x+b)/2,(z+q)/2,b-x,q-z,t);
    floor(m,(x+b)/2,(z+q)/2,b-x,q-z,t-.346,slate);
    floor(m,(x+b)/2,(z+q)/2,b-x,q-z,-3.615,shadow);
  };
  slab(west,l,back,front,15.73);
  slab(west,returnX,apse,back,15.73);
  slab(l,east,back,garden,16.25);
  slab(l,east,cloister,front,16.25);
  slab(r,east,garden,cloister,16.25);
  // Sills, stone string courses, corner strips and climbing plants stand
  // proud of the footprint. Keep the shoulder camera off their outer face.
  m.rect((west+20.5)/2,front,20.5-west,.558,16.26);
  m.rect(25.223,front+.216,9.511,.771,16.94);
  m.rect(.213,front+.216,11.967,.521,15.94);
  m.rect(west,(apse+front)/2,.618,front-apse,15.72);
  m.rect(east,(back+front)/2,.578,front-back,16.26);
  m.rect(axis,front-.14,9.66,.91,18.54);
  m.rect(25.16,front-.18,9.47,1.13,16.92);
  const joint=(x,z,q,y,t)=>m.face([x,y,z],[x,y,q],[x,t,q],[x,t,z],rim);
  joint(l,back,garden,15.381,16.25);joint(l,cloister,front,15.381,16.25);
  if(!m.near)return;
  for(const [x,z,w,d,t]of [[-16.92,1,18,43,15.4],[7,-13,23,11,15.91],[24.47,1.5,8.38,39,15.91],[7.21,18.7,23.3,9.3,15.91]]){
    const n=Math.ceil(w/2.1);
    for(let i=0;i<n;i++)floor(m,x+w*((i+.5)/n-.5),z,.063,d,t+.026,0x737773);
    for(const s of sides){
      const u=x+s*w*.349,v=z+s*d*.335;
      m.box(u,v,.714,.64,t-.161,t+.573,0x9c998e);
      m.box(u,v,.874,.795,t+.545,t+.678,0x8d8e87);
      floor(m,u,v,.544,.554,t+.709,0x363938);
    }
  }
}
// A thin metal coping, two shallow incised lines and a rainwater hopper.
function eave(m,a,b,z,t){
  const x=(a+b)/2,w=b-a;
  band(m,x,z-.05,w+.045,t-.48,t,.356,0xa59c8d,0xb3aea6);
  if(!m.near)return;
  band(m,x,z-.012,w+.164,t-.067,t+.039,.418,lead);
  face(m,x,z+.03,w,t-.713,t-.622,rim);
  face(m,x,z+.046,w,t-.601,t-.537,ivory);
}
function downpipe(m,x,z,y,t){
  if(!m.near)return;
  const metal=0x817c73;
  m.box(x,z+.146,.122,.144,y+.351,t-.437,metal);
  m.beam([x,y+.411,z+.14],[x,y+.212,z+.41],.143,metal,4);
  m.box(x,z+.176,.231,.281,t-.893,t-.38,0x666761);
  for(let a=y+1.32;a<t-1;a+=3.771)m.box(x,z+.15,.191,.192,a,a+.079,shadow);
}
function frontWing(m){
  const z=front,l=-6.674;
  course(m,l,east,z,-3.62,.484,'stone');
  course(m,l,east,z,.484,16.25);
  eave(m,l,5.64,z,16.25);eave(m,15.26,20.42,z,16.25);
  const pilasters=[5.845,8.915,11.985,15.055];
  course(m,5.63,15.27,z+.103,0,18.482,'plaster',0xf9f5ef);
  band(m,axis,z-.579,9.749,17.891,18.456,.736,0xae9c8e);
  course(m,20.486,east,z+.288,-.946,16.811,'plaster',0xf8f8f1);
  band(m,25.208,z-.464,9.54,15.85,16.942,1.113,0xaaa295);
  if(m.near){
    face(m,25.227,z+.323,9.353,15.55,15.657,rim);
    m.face([20.486,-.948,z],[20.486,-.948,z+.295],[20.486,16.812,z+.295],[20.486,16.812,z],rim);
    m.face([east,-.948,z],[east,-.948,z+.295],[east,16.81,z+.295],[east,16.81,z],portland);
    face(m,axis,z+.153,9.338,16.894,16.958,rim);
    face(m,axis,z+.164,9.336,16.97,17.043,ivory);
  }
  for(const x of pilasters){
    band(m,x,z+.112,.482,.491,18.502,.16,0x9d7a61);
    if(m.near)for(const s of sides)band(m,x+s*.284,z+.121,.146,.482,18.54,.213,ivory);
  }
  for(let i=0;i<3;i++){
    const a=axis+3.07*(i-1);
    for(const j of [-1,0,1]){
      const x=a+.792*j;
      if(m.near){
        for(const s of sides)band(m,x+.311*s,z+.168,.136,17.129,18.523,.113,ivory);
        band(m,x,z+.18,.777,17.113,17.307,.076,ivory);
      }else face(m,x,z+.253,.133,17.21,18.475,ivory);
    }
  }
  for(const [i,x]of [-5.364,-2.082,1.146,4.282,7.38,axis,13.52,16.44,19.244,22.042,25.196,28.34].entries()){
    const center=i>=4&&i<=6,offset=center?.113:i>=9?.292:0;
    for(let j=0;j<4;j++){
      if(!j&&i===5)continue;
      const key=j<2&&!(i===5&&j===1)?'short':(i*5+j)%7===1?'open':'arch';
      bay(m,x,z+offset,[1.298,5.37,9.265,12.937][j],j<2?1.386:1.448,j<2?2.283:2.224,key,.161);
    }
    if(m.near&&!center){
      if(i<8&&i!==3)band(m,x+(i<4?1.607:1.411),z-.03,.134,.607,15.57,.174,0xc4b49f);
      for(const y of [4.06,7.981,11.887])face(m,x,z+offset+.03,2.697,y,y+.044,0xafa390);
    }
  }
  downpipe(m,l+.23,z,.041,16.1);
  downpipe(m,20.346,z+.31,-1.5,16.13);
}
function oldWing(m){
  const z=front,l=-6.674;
  course(m,west,l,z,-3.622,.615,'stone');
  course(m,west,l,z,.615,15.73,'plaster',0xecece3);
  eave(m,west,l,z,15.73);
  // Former left belfry bay. Only the coursed corner and paired arch
  // rhythm are interpreted here, with a low parapet like its neighbours.
  course(m,west,-21.1,z+.14,.126,16.21,'plaster',0xece5d9);
  band(m,-23.762,z-.229,5.545,15.61,16.255,.659,0xa9a192);
  m.rect(-23.76,z-.063,5.445,.825,16.26);
  for(const a of [west+.186,-21.27,-18.952,-12.359,-7.068]){
    band(m,a,z,.242,.59,15.143,.219,0xb7ad9c);
    if(m.near)face(m,a-.17,z+.076,.06,.733,15.062,rim);
  }
  for(const x of [-23.691,-17.263,-14.024,-10.824,-7.933]){
    const tower=x<-21;
    if(tower)for(const y of [1.86,6.62,11.54])face(m,x,z+.188,2.427,y,y+3.033,0xf0ece2,'paired');
    else for(let j=0;j<3;j++){
      if(!j)continue;
      bay(m,x,z,[1.264,6.342,11.235][j],1.737,2.8,j===2?'arch':j===1?'open':'short',.172);
    }
  }
  if(!m.near)return;
  for(const y of [5.361,10.241]){
    band(m,-23.78,z+.138,4.93,y,y+.161,.104,0xb5a38b);
    face(m,-13.298,z+.03,15.226,y+.11,y+.178,rim);
  }
  for(const x of [-20.07])for(const y of [1.089,5.928,10.817]){
    face(m,x,z+.039,1.254,y,y+3.64,0xada594);
    face(m,x,z+.069,1.154,y+.087,y+3.559,0xc6bda8);
  }
  downpipe(m,-21.687,z+.155,.183,15.79);
}


// The southeast walk is below the front terrace. Its exposed basement,
// small panes, and low arched door follow the oblique photograph of 2017.
function lowerWing(m) {
  const z=east,a=-front,b=-back;
  course(m,a,b,z,-3.62,.731,'stone',0xfff4df);
  course(m,a,b,z,.731,16.25,'plaster',0xeeeadd);
  eave(m,a,b,z,16.25);
  band(m,(a+b)*.5,z,b-a,.614,.834,.202,0xb2a794);
  const door=-12.24;
  downpipe(m,a+.33,z,-2.044,16.12);downpipe(m,-3.86,z,-2.102,16.12);
  downpipe(m,b-.387,z,-2.117,16.12);
  for(let i=0;i<16;i++){
    const x=a+1.442+2.899*i;
    for(let j=0;j<4;j++){
      const key=i%6===1&&j===2?'open':j===0&&i%2?'short':'arch';
      bay(m,x,z,1.832+3.661*j,1.414,2.321,key,j===0&&(i<6||i===12)?.169:0);
    }
    if(Math.abs(x-door)>1.68){
      face(m,x,z+.041,.933,-.889,.147,0xf1eee3,'cellar');
      if(m.near){
        band(m,x,z+.039,1.044,-.971,-.89,.134,0xb5aa99);
        face(m,x+.502,z+.063,.084,-.885,.166,rim);
      }
    }
    if(!m.near)continue;
    if(i%4===1)band(m,x-1.47,z,.24,.742,15.636,.137,0xb7ad9f);
    if(i===9||i===13)face(m,x,z+.048,1.02,15.327,15.647,0xd5d8d1,'vent');
  }
  bay(m,door,z,-2.087,1.684,2.671,'arch',.247);
  face(m,door,z+.066,1.472,-2.061,-.123,0xeeeadf,'oak');
  if(m.near){
    m.box(door,z+.379,1.93,.886,-2.416,-2.036,granite);
    m.tread(door,z+.379,1.93,.886,-2.036);
    band(m,a+2.07,z,3.98,15.761,16.962,.34,0x9f9589);
  }
}
// On the less visible elevations, the surviving room module and the
// rhythm of the round-headed openings supply the spacing. Brick shows
// through on the returns at the back, where the finish is uncertain.
function elevation(m,a,b,z,top,n,options={}){
  const {brick=false,westSide=false,inside=false,rear=false}=options;
  const shade=brick?0xffefe1:inside?0xf8ede1:0xf0e9df;
  course(m,a,b,z,-3.62,.681,'stone',0xf6e8d6);
  course(m,a,b,z,.681,top,brick?'brick':'plaster',shade);
  eave(m,a,b,z,top);
  const count=westSide?3:4,w=(b-a)/n;
  for(let i=0;i<n;i++){
    const x=a+(i+.5)*w;
    if(rear)face(m,x,z+.041,.973,-.944,.14,white,'cellar');
    for(let j=0;j<count;j++){
      if(!m.near&&inside)continue;
      const y=westSide?1.531+j*4.879:1.507+j*3.766;
      if(!j&&i===Math.floor(n*.5)&&!rear&&!westSide){
        face(m,x,z+.056,1.706,.128,3.108,white,'glassDoor');
        continue;
      }
      if(westSide&&i%5===2&&j===2){
        face(m,x,z+.053,2.166,y,y+2.71,0xede1d3,'paired');
      }else bay(m,x,z,y,westSide?1.63:1.391,westSide?2.797:2.186,
        (!j&&!westSide?'short':(i+3*j)%9===3?'open':'arch'),j===0&&(westSide||brick)?.152:0);
    }
    if(!m.near)continue;
    if(westSide&&i%2===0)band(m,x+w*.413,z,.381,.605,top-.488,.271,0xb1a38f);
    if(!inside&&i%6===1)downpipe(m,x-w*.431,z,rear?-1.67:0,top);
    if(!inside&&i%3===1)face(m,x,z+.041,.921,top-.962,top-.661,0xe1ddda,'vent');
  }
  if(!m.near)return;
  band(m,(a+b)/2,z,b-a-(n===1?.119:0),.568,.762,.166,0xa89983);
  if(westSide||brick){
    for(const y of westSide?[5.249,10.122]:[4.448,8.421,12.095]){
      band(m,(a+b)/2,z,b-a,y,y+.128,.087,brick?0xbea189:0xbab19d);
    }
  }
}
function exterior(m){
  mass(m);frontWing(m);oldWing(m);
  m.frame(0,0,-PI/2,()=>lowerWing(m));
  m.frame(0,0,PI/2,()=>{
    elevation(m,apse,front,-west,15.73,15,{westSide:true});
    elevation(m,garden,cloister,-r,16.25,6,{inside:true});
  });
  m.frame(0,0,PI,()=>{
    elevation(m,-east,-l,-back,16.25,12,{rear:true});
    elevation(m,-l,-returnX,-back,15.73,1);
    elevation(m,-returnX,-west,-apse,15.73,5,{westSide:true,brick:true});
    elevation(m,-r,-l,-cloister,16.25,8,{inside:true});
  });
  m.frame(0,0,-PI/2,()=>{
    elevation(m,-back,-apse,returnX,15.73,1,{brick:true,westSide:true});
    elevation(m,-cloister,-garden,l,15.73,5,{inside:true,westSide:true});
  });
  elevation(m,l,r,garden,16.25,8,{inside:true});
}
function court(m){
  if(m.near){
    m.turf(()=>floor(m,(l+r)/2,(cloister+garden)/2,r-l+1,cloister-garden+.87,.042,0x889c60));
    m.tread((l+r)/2,(cloister+garden)/2,r-l+1,cloister-garden+.87,.042);
    for(const x of [-3.36,16.703]){
      floor(m,x,3.206,3.985,17.932,.072,white,'slabs');
      m.tread(x,3.206,3.985,17.932,.072);
    }
    for(const z of [-3.651,9.979]){
      floor(m,6.658,z,16.27,4.226,.061,white,'slabs');
      m.tread(6.658,z,16.27,4.226,.061);
    }
  }
}
function step(m,x,z,w,d,low,y,color,cover='slabs') {
  const left=x-w/2,right=x+w/2,a=z-d/2,b=z+d/2;
  floor(m,x,z,w+(w>7?.041:0),d,y,color,cover);
  face(m,x,b,w,low,y,tint(color,.738));
  for(const s of [left,right])m.face([s,low,a],[s,low,b],[s,y,b],[s,y,a],tint(color,.69));
  m.tread(x,z,w,d,y);
}
function pillar(m,x,z,y,t,w,d) {
  const stone=0x9c9b96;
  m.box(x,z,w,d,y-.078,t+.033,stone);
  m.rect(x,z,w,d,t+.05);
  if(!m.near)return;
  for(const s of sides)face(m,x,z+s*(d*.5+.027),w*.89,y+.091,t-.063,0xd5d7db,'stone');
  m.box(x,z,w+.156,d+.166,y-.021,y+.098,0x9d9b94);
  m.box(x,z,w+.19,d+.19,t-.122,t+.048,0xb3b2af);
}
function portal(m){
  const z=front+.202,c=axis,base=.921;
  const W=11.414,D=5.24;
  if(m.near){
    step(m,c,z+2.311,10.86,5.068,base-.199,base,0xf9f8f7);
    for(let i=0;i<5;i++){
      const w=10.86+.732*(i+1),top=base-.16*(i+1);
      step(m,c,z+4.845+(i+.5)*.368,w,.368,-.65,top,0xfafafa);
      for(const s of sides){
        const a=c+s*(5.43+.366*(i+.5)),d=5.068+i*.368;
        step(m,a,z-.223+d/2,.366,d,-1.033,top,0xf5f5f5);
      }
    }
  }else m.box(c,z+2.676,12.311,5.793,-.38,base,granite);
  // Four freestanding square piers and two engaged jambs.
  for(const dx of [-4.52,-1.822,1.822,4.52])pillar(m,c+dx,z+4.271,base,4.691,.721,.794);
  for(const dx of [-4.52,4.52])pillar(m,c+dx,z+.302,base,4.691,.713,.687);
  m.box(c,z+2.582,W,D,4.658,5.155,0xd7d7cc);
  m.rect(c,z+2.582,W,D,5.169,4.562);
  face(m,c,z+5.24,W+.07,4.811,5.201,0x989899);
  if(m.near){
    m.box(c,z+2.62,W+.196,D+.208,5.116,5.224,0xacaeac);
    for(const dx of [-4.52,-1.822,1.822,4.52]){
      m.box(c+dx,z+2.352,.465,4.371,4.541,4.67,0xd8d6cf);
    }
    for(const dx of [-3.09,0,3.09])m.disc(c+dx,z+2.16,.167,4.586,4.655,0xeed9a7,8);
  }
  const wall=z-.019;
  face(m,c,wall,2.234,base,4.092,white,'oak');
  if(m.near){
    for(const s of sides)band(m,c+1.196*s,wall,.167,base-.068,4.176,.231,ivory);
    band(m,c,wall,2.563,4.089,4.261,.248,ivory);
    for(const dx of [-.68,0,.68])face(m,c+dx,wall+.038,.044,3.438,4.035,0xbcafa0);
  }
  const pz=z+4.119,pw=4.631;
  m.box(c,pz-.191,pw+.289,.471,5.173,8.537,0x989ea1);
  m.rect(c,pz-.19,pw+.374,.597,8.57,5.159);
  face(m,c,pz+.108,pw,5.337,8.425,white,'portrait');
  if(!m.near)return;
  for(const dx of [-pw/2,0,pw/2]){
    band(m,c+dx,pz+.105,.098,5.319,8.459,.058,0xc59448);
    face(m,c+dx-.018,pz+.192,.034,5.332,8.436,0xf0d396);
  }
  for(const y of [5.318,8.404])band(m,c,pz+.109,pw+.138,y,y+.068,.079,0xd5a451);
  band(m,c,pz+.077,pw+.322,5.248,5.294,.143,0x777875);
}
function sideEntry(m){
  const x=-13.417,z=front+.106,y=.131;
  face(m,x,z,2.548,.089,3.798,white,'glassDoor');
  // The visit photograph shows a narrow red panel under the left canopy.
  // Keep its colour and dimensions without reproducing the lettering.
  const board=x+4.427;
  face(m,board,z+.112,1.093,.807,3.417,0xa22525);
  m.rect(x,z+.101,2.881,.379,4.084);
  if(m.near){
    step(m,x,z+1.112,12.831,2.512,-.202,y,0xf4f2e7);
    for(const dx of [-1.319,1.319])band(m,x+dx,z,.142,0,3.855,.21,ivory);
    band(m,x,z,2.766,3.732,3.903,.216,0xe2d8c4);
    for(const s of sides)for(const dx of [3.186,5.314]){
      const a=x+dx*s;
      band(m,a,z,.316,.158,3.922,.37,0xbab099);
      band(m,a,z+.016,.462,.12,.735,.397,0xbfb7a7);
      for(const sign of sides){
        const l=a+sign*.173,r=a+sign*.318;
        m.face([l,3.467,z+.082],[l,3.467,z+.427],[r,3.94,z+.541],[r,3.94,z+.082],0xab9f8a);
      }
      m.face([a-.173,3.467,z+.427],[a+.173,3.467,z+.427],
        [a+.318,3.94,z+.541],[a-.318,3.94,z+.541],0xe2ded1);
      m.box(a,z+.31,.661,.476,3.936,4.118,0xe0d6c2);
      m.rect(a,z+.256,.678,.583,4.18);
    }
    for(const s of sides){
      band(m,board+s*.575,z+.035,.063,.734,3.503,.104,0x614432);
      band(m,x+s*4.25,z,1.856,.104,.692,.125,0xb5a88e);
    }
    for(const h of [.75,3.415])band(m,board,z+.04,1.083,h,h+.066,.095,0x78503b);
    for(const dx of [-4.28,3.555]){
      const a=x+dx;
      m.beam([a,2.939,z+.08],[a,3.02,z+.36],.077,lead);
      m.ring(a,z+.379,.082,.082,2.886,.137,.137,3.154,ivory,7);
    }
  }
  m.box(x,z+1.031,13.144,2.245,4.051,4.323,0xc1b9aa);
  m.rect(x,z+1.031,13.21,2.39,4.37,3.964);
  face(m,x,z+2.193,13.27,4.249,4.347,lead);
}


// A clinging vine with intermittent sprays beyond the sheet. The twig
// skeleton belongs to the wall. Only the leaf surfaces change in winter.
function vine(m,x,z,y,h,w,seed,dx=0){
  const levels=m.near?Math.ceil(h/1.18):3;
  const knot=i=>{
    const t=i/levels;
    const a=x+dx*t+sin(t*8+seed)*.189;
    const b=w*(.893-.25*t+.31*rand(seed*2+i));
    return [a,y+t*h,b];
  };
  for(let i=0;i<levels;i++){
    const [a,b,k]=knot(i),[u,v,q]=knot(i+1);
    const s=i%2?-1:1;
    if(m.near){
      const e=z+.069;
      m.face([a-.042,b,e],[a+.037,b,e+.007],[u+.033,v,e+.015],[u-.03,v,e],0x79603e);
      m.tri([a,b+.16,e+.012],[a+.076*s,b+.12,e+.017],[u+.661*q*s,v+.16,e+.004],0x70553d);
    }
    m.foliage(()=>{
      const p=z+.114,r=p+.064;
      panel(m,'ivy',[a-k*.52,b,p],[a+k*.55,b,r],[u+q*.55,v,r],[u-q*.52,v,p],tint(white,.877+.12*rand(seed-i)));
      if(!m.near)return;
      const c=a+.41*k*s,d=u+.217*q*s;
      panel(m,'ivy',[c,b+.135,r],[c+k*.257*s,b+.328,p+.159],
        [d+q*.611*s,v+.076+rand(i+seed)*.34,p+.106],[d,v-.081,r],0xe4ebc4);
      for(let j=0;j<3;j++){
        const v1=b+(j+.68)*(v-b)/3;
        const level=p+.106+.065*rand(7*i+j);
        const t=(j+.5)/3;
        for(const side of sides){
          const X=a+(u-a)*t+side*(k*.41+rand(j+seed)*.123);
          const tip=[X+side*.136,v1-.105,level+.043];
          const h=rand(j*i+seed)*.138;
          const l=[X+side*.068,v1+.112+h,level],r=[X-side*.122,v1+.027,p];
          m.tri(l,r,tip,j===1?0x739136:0x576f31);
          m.tri(l,tip,[X+side*.253,v1+.108,level-.057],j===2?0x81a344:0x72963b);
        }
      }
    });
  }
}
function bed(m,x,z,w,d,y,c,seed){
  const h=y+.45;
  m.box(x,z,w,d,y-.58,h,c,0,4,4,0x60472f);
  m.rect(x,z,w,d,h+.42);
  if(!m.near)return;
  if(c===0x894b39){
    for(let i=0;i<3;i++){
      const x0=x-w/2-.027,x1=x+w/2+.049,t=h-.38+i*.147;
      const col=tint(c,.958+.122*rand(seed+i));
      m.beam([x0,t,z+d/2],[x1,t,z+d/2],.156,col,5);
    }
    // Short upright pieces alternate with the horizontal split logs.
    if(seed===4)for(let j=0;j<9;j++){
      const a=x-w*.5+.051+j*.115,b=z+d/2+.051+.05*sin(j*.424);
      m.beam([a,y,b],[a+.014,h+.021+.035*rand(j),b],.117,tint(c,.854+.423*rand(j)),5);
    }
  }else{
    face(m,x,z+d*.5+.047,w,h-.421,h,0xd4d0cd,'stone');
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const a=x+(i-1.5)*w*.241+.027*(j?1:-1),b=h-.377+j*.179;
      face(m,a,z+d*.5+.075,w*.187,b,b+.116,tint(0x998f82,.857+.306*rand(i*8+j)));
    }
  }
  for(let i=0;i<Math.ceil(w*.915);i++){
    const a=x-w/2+.529+i*.993,b=z+sin(i+seed)*d*.13;
    m.foliage(()=>crown(m,a,h+.153,b,.596,.317,d*.54,i+seed,seed%2?0x586f33:0x536b37));
    m.beam([a,h-.04,b],[a+.071,h+.337,b],.052,0x625037,3);
  }
}
function planting(m){
  const z=front;
  for(const [x,depth,y,h,w,s,dx]of [
    [-4.121,.112,.433,8.12,1.794,3,.517],[-.632,.121,.343,14.87,.962,4,-.418],
    [2.773,.097,.317,13.97,.646,5,.023],[17.77,.141,.049,15.48,.91,13,.122],
    [21.02,.398,-.327,14.23,.956,14,.149],[23.98,.418,-.969,16.18,1.217,16,-.231],
    [27.018,.421,-1.585,16.804,.821,17,.354],[29.59,.422,-1.58,15.414,1.084,18,-.642]
  ])vine(m,x,z+depth,y,h,w,s,dx);
  if(m.near)for(const [x,y,width,s]of [[1.281,4.201,3.879,6],[-2.122,3.554,3.18,9],[26,11.63,6.41,10],[17.764,14.878,4.448,11]]){
    m.foliage(()=>{
      const v=z+.597;
      panel(m,'ivy',[x-width/2,y,v],[x+.322*width,y-.117,v+.074],
        [x+.46*width,y+.49,v],[x-.467*width,y+.51,v+.06],0xdbe0c1);
    });
  }
  if(m.near){
    // Side shoots follow the lintels, then fan out in front of the piers.
    m.rect(-1.041,z+.513,8.167,.762,10.096,1.01);
    m.rect(25.276,z+.633,4.651,.823,12.479,8.013);
    for(const [x,y,dx,t,k]of [[-4.32,1.41,3.611,2.71,21],[-3.68,6.17,2.976,2.28,37],[-1.118,5.3,1.78,2.953,43],[2.89,2.69,-2.336,1.676,56],[23.59,8.73,3.29,2.35,62]]){
      const z0=z+(x>20?.631:.491);
      const point=(s,d)=>[x+s*dx,y+s*t+d,z0+.073*sin(s*6+k)];
      const p=point(0,0),q=point(1,0);
      m.tri(p,[p[0],p[1]+.093,p[2]],q,0x79603e);
      m.foliage(()=>{
        for(let j=0;j<5;j++){
          const f=j*.2,g=f+.225;
          const h=.247+.394*rand(k+j);
          panel(m,'ivy',point(f,-.52*h),point(g,-.682*h),point(g,.91*h),point(f,1.17*h),0xeeefce);
          const [u,v,r]=point(f+.12,h*.233);
          crown(m,u,v,r+.092,h*.83,h*.993,h*.311,k+j,tint(0x577735,.806+.317*rand(k-j)));
        }
      });
    }
  }
  m.rect(17.79,z+.238,2.268,.387,15.723);
  bed(m,-4.076,z+.585,4.071,.926,.072,0x894b39,3);
  bed(m,-.142,z+.569,3.596,.918,.072,0x894b39,4);
  bed(m,2.441,z+.527,.906,.892,.077,0xbbb39e,5);
  m.frame(0,0,-PI/2,()=>{
    if(m.near)for(const [i,x]of [-21.884,-9.677,14.392].entries())vine(m,x,east+.077,-1.879,7.88+i*1.73,.857,21+i,-.161);
  });
}
function lampAndBin(m){
  if(!m.near)return;
  for(const [x,z]of [[-21.48,26.42],[18.759,26.185]]){
    const y=x>0?.062:.098;
    m.disc(x,z,.277,y-.616,y+.843,0x38403c,9);
    for(let i=0;i<10;i++){
      const a=TAU*i/10;
      m.frame(x,z,a,()=>face(m,0,.301,.156,y+.138,y+.776,i%3?0x9c733c:0xa87d41));
    }
    m.disc(x,z,.301,y+.801,y+.881,lead,11);
    m.disc(x,z,.246,y+.865,y+.896,0x33352c,11);
    m.rect(x,z,.611,.615,y+.9);
  }
}
// Compensate for the game's constant metres per longitude at this latitude.
// The wall and collision rings receive the same small shear. The surrounding
// paths and pond are already surveyed in the local map frame.
function mapBuildings(m){
  const project=(a,i,j)=>{
    const x=a[i],z=a[j];
    a[i]=x-.02004*z;
    a[j]=z-.00297*x;
  };
  for(const a of [m.data,m.leaves||[],m.grass||[]])for(let i=0;i<a.length;i+=6)project(a,i,i+2);
  for(const ring of m.obstacles)for(let j=2;j<ring.length;j+=2){
    project(ring,j,j+1);
    ring[j]=Math.round(ring[j]*100)/100;ring[j+1]=Math.round(ring[j+1]*100)/100;
  }
}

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
  const n=m.near?(h<.734?6:7):5,phase=seed*3.2;
  const peak=[x+.13*w,y+h,z-.063*d],bottom=[x-.09*w,y-h*.81,z];
  const v=(i,l)=>{
    const t=i*TAU/n+phase+l*.19,s=.76+rand(seed*2+i%n)*.34;
    return [x+w*s*cos(t),y+h*(m.near?(l?.32:-.24):-.094)+.2*h*rand(i%n+seed),z+d*s*sin(t)];
  };
  for(let i=0;i<n;i++) {
    const a=v(i,0),b=v(i+1,0),c=v(i+1,1),d=v(i,1);
    m.tri(a,b,bottom,tint(col,.76));
    if(m.near) {
      m.face(b,a,d,c,tint(col,.83+.21*rand(i+seed)));
      m.tri(c,d,peak,tint(col,1+.14*rand(i+8*seed)));
    }else m.tri(b,a,peak,col);
  }
}
function tree(m,x,y,z,h,k,wash=false) {
  const bark=tint(0x655040,.84+.19*rand(k)),snow=0xc6c3a8;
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
    const a=k+i*2.416,s=.9+.18*rand(k+i),u=i===4?.38:s;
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
    m.foliage(()=>crown(m,a1,b1,c1,h*(.132+.059*rand(k-i)),h*(.151+.084*rand(6*k+i)),h*(.119+.07*rand(k+i)),k+i,colours[(i+k)%5]));
  }
}


// Narrow walks on the unchanged slope. Each section gives the local
// distance and five sampled terrain heights in centimetres. The visible
// gravel rides a few centimetres above the same surface used for walking.
function backWalk(m){
  if(!m.near)return;
  const strip=(anchor,turned,sections)=>{
    const point=(i,j,shoulder=false)=>{
      const row=sections[i],u=row[0],v=anchor+(j-2)*(shoulder?.854:.66);
      const y=row[1+j]*.01+(shoulder?-.106:.059);
      return turned?[v,y,u]:[u,y,v];
    };
    for(let i=1;i<sections.length;i++){
      for(let j=0;j<4;j++){
        const p=point(i-1,j),q=point(i-1,j+1),r=point(i,j+1),s=point(i,j);
        m.face(p,q,r,s,j===1||j===2?0xbda889:0xb6a17f);
      }
      for(const j of [0,4])m.face(point(i-1,j),point(i,j),point(i,j,true),point(i-1,j,true),0x997f61);
    }
  };

  strip(-32.8,false,[
    [-33.74,15,12,9,7,5],[-30.91,27,23,20,16,12],[-27.16,27,23,20,16,15],
    [-25.24,27,23,22,21,20],[-23.91,28,27,26,25,23],[-23.07,28,27,25,23,22],
    [-22.66,31,26,24,23,21],[-22.16,35,30,24,22,20],[-21.4,41,36,30,25,19],
    [-17.07,75,70,64,59,54],[-16.49,80,74,69,62,55],[-16.15,83,75,68,61,54],
    [-11.65,68,61,54,47,40],[-10.99,71,59,52,45,37],[-10.49,75,63,51,43,36],
    [-10.15,78,66,54,42,35],[-9.74,82,70,58,46,34],[-8.82,90,76,63,50,38],
    [-7.99,90,77,63,50,45],[-6.9,91,78,64,59,53],[-5.82,92,78,73,67,62],
    [-4.74,92,87,81,76,71],[-2.32,111,106,100,95,90],[-1.9,115,109,104,96,88],
    [-1.49,117,109,101,93,86],[0.35,106,98,90,83,75],[0.76,110,96,88,80,73],
    [1.18,113,100,86,78,70],[1.51,116,103,89,76,68],[1.93,120,106,93,79,66],
    [5.02,147,133,120,106,93],[5.6,152,137,122,106,91],[10.1,136,121,105,90,74],
    [11.1,133,117,102,86,78],[12.35,131,113,97,90,84],[12.85,134,115,97,88,80],
    [13.35,136,116,101,86,76],[13.68,136,117,103,89,74],[14.85,139,125,111,97,82],
    [19.6,172,157,143,129,115],[20.1,175,161,144,127,111],[20.35,176,159,142,125,109],
    [23.68,148,131,114,98,81],[24.43,151,129,108,91,75],[24.85,153,131,109,88,71],
    [25.44,156,134,112,90,68],[27.1,163,142,120,98,75],[29.69,163,141,118,95,73],
    [30.69,162,140,117,94,82],[31.77,161,139,116,104,92],[32.94,160,138,126,114,102],
    [33.94,159,147,135,123,111],[34.69,166,154,140,127,113],[35.35,167,153,140,126,112],
    [35.77,173,153,139,126,112],[36.19,180,159,139,125,112],[36.52,185,165,145,125,112],
    [37.02,192,172,152,132,112]
  ]);
  strip(35.7,true,[
    [-31.48,113,113,112,112,112],[-24.48,-31,-31,-32,-32,-33],[-23.98,-41,-42,-42,-43,-40],
    [-23.56,-50,-50,-51,-48,-45],[-22.73,-67,-64,-61,-58,-55],[-16.23,-145,-142,-139,-136,-133],
    [-15.15,-154,-155,-152,-149,-147],[-13.98,-163,-164,-166,-163,-161],[-12.32,-177,-178,-180,-181,-179],
    [-11.57,-184,-185,-184,-183,-184],[-10.9,-189,-187,-186,-185,-186],[-7.9,-196,-195,-193,-195,-196],
    [-1.07,-214,-215,-217,-218,-220],[0.6,-220,-220,-220,-220,-220],[7.26,-220,-220,-220,-220,-220]
  ]);
  strip(-32.42,true,[
    [-31.48,5,5,8,10,12],[-30.4,4,3,2,5,6],[-29.48,2,1,1,0,2],
    [-28.4,0,0,0,0,0],[6.86,0,0,0,0,0],[10.86,-7,-6,-4,-2,0],
    [16.7,-16,-15,-13,-11,-10],[18.86,-19,-16,-13,-10,-8],[24.78,-12,-10,-7,-4,-2],
    [25.62,-12,-9,-6,-3,-1],[26.2,-16,-8,-6,-3,0]
  ]);
}
// The large front landing and east walk are separate levels. The steps
// bridge the local drop toward the partly exposed basement.
function paving(m,a,b,z,q,y,depth,shade=white){
  const n=m.near?Math.ceil((b-a)/5.16):1,v=m.near?Math.ceil((q-z)/3.07):1;
  const w=(b-a)/n,d=(q-z)/v;
  for(let i=0;i<n;i++)for(let j=0;j<v;j++){
    floor(m,a+(i+.5)*w,z+(j+.5)*d,w,d,y,tint(shade,.965+.035*rand(i+7*j)),'slabs');
  }
  m.tread((a+b)/2,(z+q)/2,b-a,q-z,y);
  if(!m.near)return;
  for(const x of [a,b])m.face([x,y-depth,z],[x,y-depth,q],[x,y,q],[x,y,z],rim);
  for(const x of [z,q])face(m,(a+b)/2,x,b-a,y-depth,y,0x9f9688);
}
function lineStair(m,a,b,z,w,y,up){
  m.frame((a+b)*.5,z,up?PI/2:-PI/2,()=>{
    step(m,0,0,w,b-a,y-1.723,y,0xebece8);
    if(m.near){
      const d=(b-a)/2;
      face(m,0,d+.027,w,y-.073,y,0xd7cdbd);
      if(b-a<1.37)floor(m,0,d-.085,w-.084,.087,y+.026,0xd6cabb);
    }
  });
}
function terrace(m){
  paving(m,-29.77,19.17,24.431,36.1,.061,.669);
  paving(m,-32.66,-29.77,25.81,31.941,.083,.85);
  paving(m,31.377,39.29,7.104,36.34,-2.087,.617,0xebe9e3);
  if(m.near){
    paving(m,29.867,31.377,10.851,13.536,-2.061,.623,0xecece9);
    for(let i=0;i<13;i++){
      const a=19.17+i*.939;
      lineStair(m,a,a+.939,34.01,4.168,.061-.162*(i+1),false);
    }
  }else{
    m.face([19.17,.061,31.923],[19.17,.061,36.094],[31.377,-2.083,36.094],[31.377,-2.083,31.923],0xb4ae9d);
  }
  if(!m.near)return;
  for(const z of [31.932,36.057]){
    for(let j=0;j<4;j++){
      const t=x=>.274-2.18*(x-19.089)/12.38;
      const x=19.072+3.101*j,u=x+3.101;
      m.beam([x,t(x),z],[x,t(x)+.561,z],.112,0x9c9f98);
      m.beam([x,t(x)+.55,z],[u,t(u)+.55,z],.082,0xb8b5aa);
      if(j===3)m.beam([u,t(u),z],[u,t(u)+.561,z],.112,0x9c9f98);
    }
    m.beam([19.089,.292,z],[31.469,-1.888,z],.199,0xb5a88f);
    for(let i=0;i<13;i++)m.rect(19.64+.939*i,z,.967,.25,.971-.163*i);
  }
  // Rough retaining stone along the garden on the left.
  for(const [x,z,w,y,t]of [[24.906,28.612,10.384,-2.451,-1.256],[24.718,28.21,9.562,-2.512,-.911]]){
    const b=x+w/2,a=x-w/2;
    m.face([a,.074,z],[b,t,z],[b,y-.376,z],[a,-.632,z],0xb6ae9c);
    m.beam([a,.144,z],[b,t+.068,z],.218,0xd2bfa5);
    m.rect(x,z,w+.14,.292,.18);
  }
  for(const [a,b]of [[-17.933,-2.762],[5.961,15.323]]){
    m.face([a,.06,36.082],[b,.06,36.082],[b,-.126,36.419],[a,-.126,36.419],granite);
  }
}
function pondSteps(m){
  m.frame(-65.6,54.6,-Math.atan(.75),()=>{
    if(!m.near){
      m.face([-6,-8,1.72],[42.8,.145,1.72],[42.8,.145,-1.72],[-6,-8,-1.72],0xb6b099);
      return;
    }
    const runs=[-1.92,8.618,19.504,30.446,42.67];
    lineStair(m,-5.886,runs[0],0,3.492,-8,true);
    for(let j=0;j<4;j++){
      const x=runs[j],next=runs[j+1],y=-8+j*2.04;
      for(let i=0;i<12;i++){
        const a=x+.725*i;
        lineStair(m,a,a+.725,0,3.492,y+.17*(i+1),true);
      }
      lineStair(m,x+8.7,next,0,3.492,y+2.04,true);
      for(const s of sides){
        const z=s*1.731;
        // Small stone cheeks turn horizontal at each rest.
        for(const [a,b,h,t]of [[x,x+8.7,y+.58,y+2.62],[x+8.7,next,y+2.62,y+2.62]]){
          panel(m,'stone',[a,h-1.771,z],[b,t-1.771,z],[b,t,z],[a,h,z],0xeeebd9);
          m.beam([a,h,z],[b,t,z],.213,0xc3bca8);
          const n=b-a>5?3:1;
          for(let i=0;i<n;i++)m.rect(a+(i+.5)*(b-a)/n,z,(b-a)/n+.02,.264,h+(t-h)*(i+1)/n+.119);
        }
        m.box(next-.748,z,.312,.319,y+.912,y+2.833,0xa69883);
        m.box(next-.748,z,.383,.388,y+2.818,y+2.902,0xc1baa8);
        m.rect(next-.748,z,.398,.399,y+2.948);
      }
    }
  });
  paving(m,edge,-66.53,57.821,65.427,-8.041,.797);
  if(!m.near)m.face([edge,-8.838,57.821],[edge,-8.838,65.427],
    [edge,-8.041,65.427],[edge,-8.041,57.821],rim);
  if(m.near){
    for(let i=0;i<2;i++){
      const x=-66.53+i*.424;
      lineStair(m,x,x+.424,62.948+i*.325,4.955-i*.65,-8.142-.03*i,false);
    }
    for(let i=0;i<3;i++)step(m,-69.531,65.427+.473*(i+.5),i===2?3.26:4.682,.473,-8.687,-8.154-i*.102,0xe2ded0);
  }
}


// The intermittent basin is smaller than the game water cells. All water
// and stone edges are local. The bridge has its own shallow arched soffit.
const px=-81.21,pz=62.33,pr=4.32,edge=-71.78,lip=1.432,water=-8.264;
const chord=px+Math.sqrt(pr*pr-lip*lip);
function footbridge(m){
  const L=edge-chord;
  const height=t=>-7.979+1.198*t*(1-t),low=t=>-8.491+2.162*t*(1-t);
  const n=m.near?11:4;
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,x=chord+a*L,u=chord+b*L;
    const y=height(a),t=height(b),r=pz-lip,s=pz+lip;
    panel(m,'slabs',[x,y,s],[u,t,s],[u,t,r],[x,y,r],0xe5e6e6);
    m.tread((x+u)/2,pz,u-x,2*lip,height((a+b)/2));
    for(const z of [r,s]){
      m.face([x,low(a),z],[u,low(b),z],[u,t,z],[x,y,z],0xe1dcd0);
      if(!m.near)continue;
      const v=z+(z<pz?.127:-.127);
      const h=y+.126,k=t+.126;
      m.face([x,y,z],[u,t,z],[u,k,z],[x,h,z],0xeee9dd);
      m.face([x,h,z],[u,k,z],[u,k,v],[x,h,v],0xfffaf0);
      m.face([x,h,v],[u,k,v],[u,t,v],[x,y,v],0xb8b6ae);
      m.rect((x+u)/2,z,u-x+.016,.169,Math.max(h,k)+.53);
    }
    if(m.near){
      m.face([x,low(a),r],[x,low(a),s],[u,low(b),s],[u,low(b),r],0x888376);
      if(i>0)m.face([x,y+.026,r+.146],[x+.036,y+.026,r+.146],[x+.036,y+.026,s-.146],[x,y+.026,s-.146],0xa6a294);
    }
  }
}
function pond(m){
  // March around the shore from one side of the landing to the other.
  // The flat segment at the east is tucked beneath the landing and bridge.
  const shore=[
    [edge,pz+lip],[-74.039,65.759],[-78.587,70.125],[-78.784,73.47],[-79.207,76.422],
    [-81.035,77.525],[-85.469,77.506],[-88.558,75.599],[-89.397,71],[-89.183,64.935],
    [-89.054,59.207],[-86.289,56.462],[-80.269,54.978],[-73.819,55.128],
    [-72.016,57.257],[edge,58.189],[edge,pz-lip]
  ];
  const arcs=[],rimAngles=[];
  for(let i=0;i<shore.length;i++){
    const [x,z]=shore[i],v=Math.atan2(z-pz,x-px);
    const ends=Math.asin(lip/pr);
    const a=i===0?ends:i===shore.length-1?TAU-ends:v<0?v+TAU:v;
    rimAngles.push(a);
  }
  for(let i=0;i<shore.length-1;i++){
    const [x,z]=shore[i],[u,v]=shore[i+1];
    const angle=rimAngles[i],delta=rimAngles[i+1]-angle;
    const n=m.near?Math.ceil(Math.max(delta/.182,hypot(u-x,v-z)/2.37)):Math.ceil(delta/.643);
    for(let j=0;j<n;j++){
      const a=angle+delta*j/n;
      arcs.push([x+(u-x)*j/n,z+(v-z)*j/n,px+pr*cos(a),pz+pr*sin(a)]);
    }
  }
  arcs.push([edge,pz-lip,chord,pz-lip]);
  const at=(p,y)=>[p[0],y,p[1]];
  const radial=([x,z],d)=>{
    const r=hypot(x-px,z-pz);
    return [x+d*(x-px)/r,z+d*(z-pz)/r];
  };
  const wet=(a,b,c,d)=>{
    const coords=[a,b,c,d];
    m.face(...coords.map(p=>at(p,water)),white,9,coords.map(([x,z])=>uv([7+(x+89.55)*8.096,119+(z-54.9)*5.706])));
  };
  const lipStone=(a,b,y,c,d)=>{
    const q=radial(a,d),s=radial(b,d);
    const underside=m.near?y-.082:y;
    panel(m,'rock',at(a,-8.915),at(b,-8.915),at(b,underside),at(a,underside),c);
    m.face(at(q,-8.893),at(s,-8.893),at(s,y),at(q,y),0x807566);
    m.face(at(a,y),at(b,y),at(s,y),at(q,y),0xded5c4);
    if(m.near)m.face(at(a,y-.082),at(b,y-.082),at(b,y),at(a,y),0xbcae96);
  };
  const island=[];
  for(let j=0;j<arcs.length;j++){
    const [x,z,u,v]=arcs[j],a=[x,z],b=[u,v];
    island.push(b);
    if(j===arcs.length-1)break;
    const [r,s,h,t]=arcs[j+1],c=[h,t],d=[r,s];
    wet(a,b,c,d);
    m.block([a,b,c,d],-7.301);
    lipStone(b,c,-7.938,0xf3eed8,-.217);
    // The landing has its own vertical face down to the water.
    if(x!==edge||r!==edge)lipStone(a,d,-8.073,0xe3dfcd,.196);
    m.turf(()=>m.tri([px,-7.987,pz],at(radial(c,-.188),-7.988),at(radial(b,-.188),-7.988),tint(0x648143,.884+rand(j)*.132)));
  }
  const inner=-79.402;
  m.block([...island,[inner,pz-lip],[inner,pz+lip]],-7.312);
  floor(m,(edge+chord)/2,pz,edge-chord,2*lip,water,white,'pond');
  footbridge(m);
  if(!m.near)return;
  paving(m,inner,chord,pz-lip,pz+lip,-7.931,.737,0xe7ded2);
  for(let i=0;i<63;i++){
    const a=7.446*i,r=.473+3.291*rand(i);
    const x=px+cos(a)*r,z=pz+sin(a)*r;
    if(x>inner-.23&&Math.abs(z-pz)<1.53)continue;
    m.foliage(()=>{
      for(const s of sides){
        const dx=rand(i+s)*.234+.084,dz=s*.13,h=.157+rand(4*i+s)*.374;
        m.tri([x-dx,-8.015,z-dz],[x+dx,-8.016,z+dz],[x+.057,-7.98+h,z+.155],i%2?0x91a84f:0x779331);
      }
    });
  }
}


function cheeks(m){
  if(!m.near)return;
  const stone=(x,z,w,d,y)=>{
    const top=y+.693;
    m.box(x,z,w,d,y-.762,top-.073,0xa09683);
    m.box(x,z,w+.057,d+.043,top-.094,top,0xcabfae);
    m.rect(x,z,w+.057,d+.043,top);
    if(w>d)for(const s of sides)face(m,x,z+s*(d/2+.029),w,y-.384,top-.108,0xe4e3d9,'stone');
  };
  stone(19.18,28.321,.355,7.48,.039);
  stone(18.783,36.132,1.448,.271,.039);
  stone(-29.608,34.019,.397,4.17,.049);
  stone(-31.074,31.914,2.745,.344,.064);
  stone(-26.529,36.097,6.352,.458,.056);
  m.frame(-65.6,54.6,-Math.atan(.75),()=>{
    stone(-5.822,-1.086,.266,1.644,-8.043);
    stone(-4.696,-1.741,2.568,.315,-8.082);
  });
  stone(-71.64,65.129,.339,2.347,-8.042);
  stone(-71.302,57.799,1.013,.279,-8.038);
  stone(-66.913,65.489,.997,.301,-8.043);
}

// The site photographs show a narrow row of tall evergreens beside the
// basement walk, whitewashed trunks, and one spreading pine on the island.
function fir(m,x,y,z,h,k){
  const bark=0x634c3a,root=[x,y-.86,z],top=[x+.238,y+h*.993,z+.116];
  m.rect(x,z,.476,.479,y+h*.97);
  m.rect(x,z,h*.428,h*.431,y+h,y+h*.294);
  if(!m.near){
    m.beam(root,top,.292,bark,3);
    crown(m,x,y+h*.564,z,h*.154,h*.233,h*.14,k,0x3c6043);
    crown(m,x+.223,y+h*.794,z,h*.128,h*.224,h*.128,k+1,0x36564a);
    return;
  }
  const stem=t=>[x+.221*t,y+h*t,z+.117*t];
  bough(m,root,stem(.054),.188,.174,0xccc8ae);
  bough(m,stem(.051),stem(.597),.188,.103,bark);
  bough(m,stem(.576),top,.111,0,0x846345);
  for(let j=0;j<7;j++){
    const v=.353+.09*j,a=k+2.3964*j;
    const u=(6-j)/6,w=h*(.056+.077*u);
    for(const i of [0,1]){
      const b=a+i*2.984,d=w*(.785+.322*rand(k*9+i+j));
      const point=(t,z1)=>[x+.15+cos(b)*d*t,y+h*z1,z+.071+sin(b)*d*t];
      const mid=point(.574,v-.021),tip=point(1,v+.013);
      bough(m,stem(v-.062),mid,.071,.043,0x63533d);
      bough(m,mid,tip,.044,0,bark);
      const p=point(.73,v);
      const col=[0x295140,0x426440,0x3a5d42,0x38574a][(k+j+i)%4];
      crown(m,...p,w*.918,h*(.048+.008*rand(i+k)),w*.801,k*17+i+3*j,col);
    }
    if(j%2===0)crown(m,...stem(v+.036),w*.87,h*.093,w*.871,k+j,0x3c6148);
  }
}
function pine(m){
  const x=px-.144,y=-7.965,z=pz+.037;
  const p=(dx,t,dz)=>[x+dx,y+t,z+dz];
  const bark=0x694731,rust=0x985f3a;
  const root=p(0,-.617,0),foot=p(.116,.704,.17),fork=p(-.427,3.633,-.095);
  const bend=p(.071,5.896,-.563),mid=p(-.829,8.041,.12),top=p(-.382,10.467,.561);
  m.rect(x,z,.963,1.264,y+10.891);
  m.rect(x-.129,z,6.7,6.5,y+11.6,y+3.043);
  if(!m.near){
    m.beam(root,bend,.51,bark,3);
    m.beam(bend,top,.31,rust,3);
    for(const [a,h,t,w]of [[-2.52,6.45,.88,2.66],[2.58,6.92,-.45,2.344],[.64,8.379,2.614,2.592],[-.441,10.254,.177,3.333]]){
      m.beam(bend,p(a,h,t),.16,rust,3);
      crown(m,...p(a,h,t),w,1.265,w*.812,a,0x30553f);
    }
    return;
  }
  bough(m,root,foot,.478,.303,0xd1c7ab);
  bough(m,foot,fork,.316,.247,bark);
  bough(m,fork,bend,.262,.223,rust);
  bough(m,bend,mid,.214,.163,0x8d5834);
  bough(m,mid,top,.172,.065,0xad6a41);
  for(let i=0;i<5;i++){
    const a=i*2.688;
    bough(m,foot,p(1.28*cos(a),-.026,1.28*sin(a)),.19,.049,bark);
  }
  const pair=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
  for(let i=0;i<12;i++){
    const a=i*2.461+.187,r=i===11?.93:3.79-.181*i+.621*rand(i);
    const pivot=i<4?pair(fork,bend,i*.25):i<9?pair(bend,mid,(i-4)*.2):pair(mid,top,(i-9)*.38);
    const arm=(s,v,b=0)=>[pivot[0]+cos(a+b)*s*r,pivot[1]+v,pivot[2]+sin(a+b)*s*r];
    const lower=arm(.498,.625,-.16),elbow=arm(.79,.787,.067),high=arm(1,1.781);
    bough(m,pivot,lower,.135,.105,rust);
    bough(m,lower,elbow,.114,.078,0x805336);
    bough(m,elbow,high,.082,.043,bark);
    for(const j of [-1,0,1]){
      const e=arm(j?.816:1.06,j?1.66:2.243,j*.348);
      const v=j?elbow:high;
      bough(m,v,e,.061,0,bark);
      const col=[0x315136,0x325842,0x466b42,0x486739][(i+j+4)%4];
      const width=1.077+.539*rand(i*4+j);
      crown(m,...e,width,.61+.271*rand(j+i+32),width*.921,i*3+j,col);
    }
  }
}
function grove(m){
  pine(m);
  const needles=[
    [30.856,-2.17,23.143,13.52],[31.057,-2.19,17.823,13.3],
    [31.43,-2.15,5.942,12.21],[31.72,-2.1,-4.351,13.24],
    [31.91,-1.56,-14.361,13.8],[29.589,-2.14,26.07,14.76],
    [-29.146,0,21.544,13.6],[-29.662,0,-4,11.3],
    [-60.7,-5.99,42.78,9.42],[-57.22,-6.91,54.23,10.73],
    [-63.01,-8.01,68.791,11.2],[-41.62,0,-18.76,13.1]
  ];
  for(const [i,p]of needles.entries())if(m.near||(i!==1&&i!==3))fir(m,...p,i+2);
  const grove=[
    [-17.68,-.07,37.62,13.3],[-2.16,-.05,44.29,12.6],
    [23.549,-1.22,39.845,12.7],[15.221,-.08,40.283,9.8],
    [-29.89,0,12.49,10.7],[-30.152,0,4.4,10.8],[-29.297,0,-16.226,10.3],
    [-47,-3.08,36.12,12.5],[-50.2,-5.52,51.72,9.7],
    [-84.52,-8.5,52.18,10.9],[-73.431,-7.87,49.2,8.32],
    [-72.66,-8.5,73.5,8.96],[10.39,2.22,-37.612,10.67],
    [11.29,.042,3.69,8.8],[-1.48,.042,.63,8.2],[26.4,-1.96,26.53,10.83],
    [-71.73,-7.28,43.782,12.6],[-39.436,-2.73,42.714,10.861]
  ];
  for(const [i,p]of grove.entries())if(m.near||i%4!==1)tree(m,...p,i+12,true);
}


// Branches visible across the upper left of the 2018 entrance photograph.
// The curved armature remains when the leaves fall.
function shade(m){
  const bark=0x60513d,a=[-12.964,-.713,37.826],p=[-12.74,2.667,37.49];
  const b=[-11.613,4.114,36.795],c=[-9.113,4.92,35.463],d=[-6.966,5.826,34.861];
  m.rect(-12.956,37.734,.744,.802,3.514);
  m.rect(-10.591,36.42,7.84,4.613,9.594,2.737);
  if(!m.near){
    m.beam(a,b,.391,bark,3);
    m.foliage(()=>crown(m,-10.56,6.46,36.026,4.291,2.242,3.275,84,0x66823f));
    return;
  }
  bough(m,a,p,.296,.214,bark);bough(m,p,b,.229,.156,bark);
  bough(m,b,c,.166,.103,bark);bough(m,c,d,.11,.052,bark);
  for(const [i,[start,x,y,z,r]]of [
    [p,-14.111,5.096,37.849,1.56],[p,-12.507,6.598,39.42,1.665],
    [b,-11.956,6.036,35.177,1.883],[b,-10.482,6.926,38.139,1.807],
    [c,-8.721,5.382,34.014,1.633],[c,-8.464,6.276,36.53,1.639],
    [d,-6.35,6.176,33.618,1.512],[d,-5.527,6.545,35.116,1.022]
  ].entries()){
    const q=[x,y,z];
    bough(m,start,q,i<4?.112:.067,.043,bark);
    bough(m,q,[x+.238,y+.744,z-.146],.047,0,bark);
    bough(m,q,[x-.736,y+.442,z+.387],.038,0,bark);
    const green=[0x698238,0x5a783b,0x5c7942][i%3];
    m.foliage(()=>crown(m,x,y+.563,z,r,r*.624,r*.831,47+i,green));
    for(let j=0;j<6;j++){
      const angle=2.427*j+i*.778,dx=cos(angle),dz=sin(angle);
      const length=r*(.681+.253*rand(7*i+j));
      const a=[x+dx*length,y-.152-.307*rand(i+j*8),z+dz*length];
      bough(m,q,a,.041,0,bark);
      m.foliage(()=>{
        for(let k=0;k<5;k++){
          const th=angle+2.39*k,ux=cos(th),uz=sin(th),v=.21+.167*rand(k+i+j);
          const [u,h,t]=a;
          m.tri([u-.08*uz,h+.167,t+.08*ux],[u+.104*uz,h+.126,t-.104*ux],
            [u+ux*v,h-.172-.079*rand(k+i),t+uz*v],tint(green,.796+.38*rand(i+j*k)));
        }
      });
    }
  }
}

export function tokwonAcademy(m){
  exterior(m);
  planting(m);
  lampAndBin(m);
  mapBuildings(m);
  m.frame(-.542,0,-.00297,()=>{
    portal(m);
    sideEntry(m);
  });
  court(m);
  terrace(m);
  backWalk(m);
  pondSteps(m);
  pond(m);
  cheeks(m);
  grove(m);
  shade(m);
}
