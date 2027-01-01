const iron=0x575e5f,blue=0x506f83;
const frames=[0x94a1a0,0x657a80,0x849195,0xb8b4a6,0xbfbeb2,0xbab9ad];
const glass=[0x5c707c,0x627884,0x65747c,0x4b5660,0x4f5e66,0x3d535f];
const cotton=[0xb8ada2,0xc1c2b9,0xd3ccbe,0x99a59d,0x737e81];

// The wall, transom, open sash and curtain are at different depths.
export function sash(m,x,y,z,w,h,dx,dz,id,near){
  const at=(u,v,t)=>[x+dx*u-dz*t,y+v,z+dz*u+dx*t];
  const strip=(u,v,b,a,t,col,detail=false)=>m.face([
    at(u,v,t),at(u+b,v,t),at(u+b,v+a,t),at(u,v+a,t)],col,detail);
  const u=-w/2,col=frames[id%6];
  strip(u-.092,-.095,w+.184,h+.18,.02,iron);
  m.pane(x-dz*.038,y,z+dx*.038,w,h,glass[(id*5+1)%6],dx,dz);
  strip(-.026,0,.052,h,.067,col);
  strip(u,h-.366,w,.05,.076,col);
  strip(u-.11,-.112,w+.22,.067,.115,0xbabbb2);
  if(!near)return;
  for(const side of [-1,1]){
    strip(side*w*.5-.034,-.053,.064,h+.112,.061,col,true);
    if(w>1.53)strip(side*w*.241-.021,0,.044,h,.059,col,true);
  }
  const draw=id%11;
  if(draw===6||draw===9){
    // One lower casement ajar, hinged at the left jamb.
    const p=(t,v)=>at(u+.313*w*t,v,.106+.384*t);
    const bar=(l,d,r,t,c)=>m.face([p(l,d),p(r,d),p(r,t),p(l,t)],c,true);
    bar(0,0,1,h-.355,0x41535c);
    bar(.918,0,1.023,h-.321,col);
    for(const a of [0,h-.412])bar(0,a,1,a+.059,col);
    const back=[p(1,0),p(0,0),p(0,h-.355),p(1,h-.355)];
    m.face(back,0x707d81,true);
  }else if(draw<5){
    const a=.121+.056*draw;
    strip(u+.036,.024,w*a,h-.421,.054,cotton[draw],true);
    strip(u+.058,.028,.036,h-.441,.069,0xd5d4c9,true);
  }
  if(id%3===1)strip(u-.063,-.206,w*.332,.081,.032,0xb9b9ab,true);
}

export function ranges(m,a,b,old,pad,near){
  const n=old?10:14,span=2*(a-1.43)/(n-1),floor=old?2.458:2.71;
  for(const s of [-1,1]){
    const z=s*b;
    for(let i=0;i<n;i++){
      const x=s*((i-(n-1)*.5)*span);
      const landing=i===(old?2:3)||i===(old?7:10);
      for(let r=0;r<3;r++){
        const id=i+7*r+(s<0?3:0),low=.824+floor*r;
        if(landing&&s<0){
          if(r)sash(m,x,low-.278,z,1.087,1.476,s,0,id,near);
          else entry(m,x,pad(x,z),z,old,near);
        }else{
          sash(m,x,low,z,r===2&&old?1.953:1.464,old?1.404:1.562,s,0,id,near);
          if(near&&r===2&&old&&i%3===1)rack(m,x,low,s,b,i);
        }
      }
      if(near&&!(landing&&s<0))skirt(m,x,z,s,span-.136,.824,pad,i+(s<0?7:2));
      if(near&&(old?i===1||i===5||i===8:i%4===0)){
        const v=x+s*span*.5,h=old?7.727:8.617;
        m.block(v,.394,z+s*.067,.103,h-.362,.105,0x838889,true);
        for(let k=0;k<3;k++)m.block(v,1.168+k*floor,z+s*.067,.157,.09,.148,iron,true);
      }
    }
    if(!old)for(const t of [-1,1]){
      const u=t*span*5;
      for(let i=1;i<3;i++){
        const y=.266+i*floor;
        m.block(u,y,z+s*.406,5.471,.169,.904,0xb1b4b2);
        m.block(u,y+.127,z+s*.802,5.38,.841,.131,0xd0d0c9);
        m.block(u,y+.967,z+s*.809,5.407,.069,.157,0x858681);
        for(const t of [-1,1])m.block(u+t*2.621,y+.159,z+s*.431,.125,.794,.792,0xbfbfba);
        if(near){
          const cover=0x9fa7a5,k=(s<0?2:0)+(t<0?1:0);
          if(i===1+k%2)quilt(m,u-.629*t,y+1.034,z,s,k);
          if((k+i)%3)bed(m,u+1.552*t,y+1.028,z+s*.867,s);
          for(let g=0;g<3;g++)m.block(u+g*.17-2.37,y+.457,z+s*.879,.119,.074,.029,cover,true);
        }
      }
    }
  }
}

function entry(m,u,y,v,old,near){
  m.block(u,y-.55,v-.059,2.194,2.851,.179,0xb5b6b1);
  m.block(u,y-.17,v-.161,1.712,2.271,.089,0x414949);
  for(const s of [-1,1]){
    m.block(u+s*.401,y-.06,v-.201,.763,2.062,.097,old?blue:0x526960);
    if(near){
      m.block(u+s*.39,y+1.183,v-.267,.5,.659,.05,0x344d5c,true);
      m.block(u+s*.123,y+.851,v-.309,.047,.159,.081,0xd3c597,true);
    }
  }
  m.block(u,y+2.333,v-.423,2.592,.146,.943,0x8f918a);
  m.block(u,y+2.462,v-.451,2.637,.066,.998,old?blue:0xbcbdb7);
}
function rack(m,x,y,s,b,i){
  const v=b+.266;
  for(const t of [-1,1])m.block(x+t*.875,y+.141,s*v,.052,.047,.59,iron,true);
  m.block(x,y+.168,s*(v+.238),1.819,.043,.042,iron,true);
  for(let k=0;k<2;k++){
    const z=s*(v+.251),u=x+(k-.5)*.647,h=.509+((i+k)%3)*.149;
    m.block(u,y+.198-h,z,.532,h,.037,k===0?0xc7b989:i===1?0xb58646:0x7c8a94,true);
  }
}
// Quilt folded across the coping. The second, shorter flap hangs inside.
function quilt(m,x,y,z,s,k){
  const col=[0x935346,0x9d7955,0x788e95,0x6f8075][k],h=.486+.053*k;
  const at=(u,v,t)=>[x+s*u,y+v,z+s*t];
  const fold=(u,w,d,e,from,to,c,t=0)=>m.face([
    at(u,from,d+t),at(w,from,e+t),at(w,to,e+t),at(u,to,d+t)],c,true);
  for(let j=-3;j<3;j++){
    const a=.209*j,b=a+.209,d=j%2?.942:1.006,e=1.948-d;
    fold(a,b,d,e,-h,.016,col);
    fold(a,b,d,e,-h+.069,-h+.113,0xc4ab8c,.021);
    m.face([at(a,.016,d),at(b,.016,e),at(b,.019,.63),at(a,.019,.63)],col,true);
  }
  m.block(x,y-.286,z+s*.635,1.245,.302,.044,col,true);
}

// Shallow growing boxes and bent leaves, set just inside the rails.
function bed(m,x,y,z,s){
  for(const t of [-1,1])
    m.block(x+t*.371,y-.068,z-.187*s,.075,.073,.349,iron,true);
  m.block(x,y-.036,z-.24*s,1.137,.178,.264,0x795d45,true);
  m.block(x,y+.121,z-.24*s,1.206,.055,.305,0xa77a59,true);
  m.block(x,y+.164,z-.24*s,1.135,.023,.251,0x534537,true);
  for(let j=0;j<5;j++){
    const u=x-.456+.228*j,h=.316+(j%3)*.071,v=z-.238*s;
    for(const t of [-1,1]){
      const p=[[u-.035,y+.18,v],[u+.049,y+.18,v],
        [u+t*.129,y+h,v+s*.125],[u+t*.063,y+h+.044,v+s*.169]];
      m.face(p,0x536438,true);
      m.face(p.reverse(),0x778148,true);
    }
  }
}

// The splash line follows the ground. Leave bare concrete by each door.
function skirt(m,x,z,s,w,low,pad,id){
  const surface=(u,v,t=.041)=>[x+u*s,v,z+t*s];
  const strip=(u,y,d,h,color,t)=>m.face([surface(u,y,t),surface(u+d,y,t),
    surface(u+d,y+h,t),surface(u,y+h,t)],color,true);
  if(id%3===0&&pad(x,z)<.051){
    strip(-.36,.289,.712,.229,0x888a83);
    for(let k=0;k<4;k++)strip(-.311,.312+k*.052,.612,.029,0x5b5e57,.072);
  }
  for(let j=0;j<9;j++){
    const u=w*(j/9-.5),v=w*((j+1)/9-.5);
    const h=pad(x+s*u,z)+.03,k=pad(x+s*v,z)+.03;
    const f=index=>.044+.018*((id*17+index*13+index*id)%7);
    m.face([surface(u,h-.193),surface(v,k-.193),surface(v,k+f(j+1)),
      surface(u,h+f(j))],id%4?0x8f8b7e:0x868577,true);
  }
  if(id%4===1){
    // Small patches below the drips from a sill.
    strip(.12,low-.27,.093,.187,0xc5c1b4);
    strip(.22,low-.218,.291,.119,0xccc9c0);
  }
}
