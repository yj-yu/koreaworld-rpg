// The former Capital Tower. The two grey end cores rise above the
// continuous arc, with a narrow opening under each projecting white fin.
const ink=0x303747,steel=0x747e8a,silver=0xbfc7cf,white=0xe1e2db;
const west=-34.08,east=34.73,left=-19.91,right=20.46;
const north=-10.56,south=11.96;
const roof=96.28,top=100.94,bays=16,rows=22;

function windowArc(k,base){
  const cx=(left+right)/2;
  const samples=back=>Array.from({length:bays+1},(_,i)=>{
    const x=left+(right-left)*i/bays;
    const t=(x-cx)**2*.00609;
    return [x,back?15.73-t:-14.36+t];
  });
  const plan=[...samples(false),...samples(true).reverse()];
  const sides=k.tier(plan,base,roof,0x929899);
  const step=(roof-base)/rows;
  for(const [i,w] of sides.entries()){
    const {length:l,surface,extrusion:rib}=w;
    const j=i%(bays+1);
    if(j===bays){
      surface(0,l,base,roof,0,ink);
      continue;
    }
    const uv=i>bays?k.uv('blue',1-j/bays,1-(j+1)/bays):k.uv('blue',j/bays,(j+1)/bays);
    surface(0,l,base,roof,0,uv);
    if(j)rib(-.034,.034,base+.035,roof-.11,-.015,.09,0x576477);
    // Join each spandrel at the same sample on both chords. Independent
    // offsets on the two tangents would overlap at every curved joint.
    const sign=i>bays?1:-1;
    const at=([x,z])=>(y,d)=>[x,y,z+sign*d];
    const a=at(plan[i]),b=at(plan[i+1]);
    const panel=(y,Y,d,c)=>k.face([a(y,d),a(Y,d),b(Y,d),b(y,d)],c);
    const lid=(y,d,D,c)=>k.face([a(y,d),b(y,d),b(y,D),a(y,D)],c);
    const trim=(u,y,v,n)=>({
      color:ink,normal:n.clone().set(.01218*(u-cx),0,sign).normalize(),
    });
    for(let r=0;r<rows;r++){
      const y=base+r*step;
      panel(y,y+.157,.162,trim);
      lid(y,.162,0,steel);
    }
    function band(y,Y,d,c,top){
      panel(y,Y,d,c);
      lid(y,d,-.043,c);
      lid(Y,-.043,d,top);
      if(!j)k.face([a(y,0),a(Y,0),a(Y,d),a(y,d)],c);
      if(j===bays-1)k.face([b(y,d),b(Y,d),b(Y,0),b(y,0)],c);
    }
    band(base-.47,base+.11,1.09,white,silver);
    panel(base-.389,base-.253,1.105,ink);
    panel(base-.346,base-.293,1.122,k.uv('light'));
    band(roof-.48,roof,.23,ink,silver);
    k.edge(w,0,l,roof,.68);
    // Pale coping follows the lower roof. Its return sits within the
    // original parapet profile, leaving the plant aisle unobstructed.
    panel(roof+.49,roof+.651,.053,silver);
    lid(roof+.696,-.24,.046,white);
    // A pale plate spans two chords at each edge. Inset both ends so
    // adjoining covers do not overlap. Leave the walking surface intact.
    if(j%2===0){
      const mid=plan[i+1];
      const end=([x,z])=>[x+.03*(mid[0]-x),z+.03*(mid[1]-z)];
      const rim=[end(plan[i]),mid,end(plan[i+2])];
      k.roof([...rim.map(([x,z])=>[x,z-sign*.31]),
        ...rim.reverse().map(([x,z])=>[x,z-sign*1.73])],roof+.031,0xbec3bc);
    }
    if(j%3===1){
      const [x,,z]=w.p(l/2,0,-1.18);
      k.box([x-.76,x+.76,z-.35,z+.35],roof,roof+.61,steel,white);
    }
  }
  // Stepped boxes keep the bend on the skyline too. The central chords
  // stand several metres ahead of the two service cores.
  k.proxy([left,right,-12.57,14.02],base,roof,0x466ba1);
  k.proxy([-12.9,13.41,-14.12,15.42],base,roof,0x5076a7);
}

function cores(k,base){
  const step=(roof-base)/rows;
  for(const end of [-1,1]){
    const outer=end===1?east:west,inner=end===1?right:left;
    const bounds=[Math.min(outer,inner),Math.max(outer,inner),north,south];
    const walls=k.tier(k.rect(...bounds),base,top,0x95989a);
    k.proxy(bounds,base,top,0x656472);
    for(const [i,w] of walls.entries()){
      const {length:l,surface,extrusion:rib}=w;
      const short=i%2===0;
      const innerWall=i===(end===1?3:1);
      const low=innerWall?roof:base;
      surface(0,l,low,top,0,k.uv('core',0,1,(top-low)/(top-base),0));
      // End the coping at the perimeter. The core lid closes the inside.
      rib(-.044,l+.044,top-.29,top,0,.19,steel,silver);
      if(innerWall)continue;
      if(!short){
        // A vertical slit through the grey stone on the outer return.
        const x=end===1?l*.48:l*.52;
        surface(x-.79,x+.79,base,roof,.04,k.uv('blue',0,1/32));
        for(const p of [x-.86,x+.86])rib(p-.079,p+.079,base,top-.11,0,.106,ink);
        for(let j=1;j<6;j++){
          const q=l*j/6;
          if(Math.abs(x-q)>.86)surface(q-.034,q+.034,base,top,.033,steel);
        }
        continue;
      }
      const start=(end===1)===(i===0);
      const at=d=>start?d:l-d;
      const span=(a,b)=>start?[a,b]:[l-b,l-a];
      surface(...span(0,4.51),base,roof,.027,ink);
      surface(...span(.24,3.92),base,roof,.046,0x29354a);
      rib(at(3.98)-.064,at(3.98)+.064,base,roof-.13,0,.18,steel);
      rib(at(4.52)-.077,at(4.52)+.077,base,roof-.13,0,.097,silver);
      // The fins project from a narrow recessed line of windows at
      // either end. Both the leading edge and the underside are bright.
      for(let n=0;n<rows;n++){
        const y=base+step*n;
        rib(...span(-.19,5.02),y-.32,y+.04,0,1.46,white,steel,0xd0d3d2);
        const [a,b]=span(1.08,2.94);
        // Isolated punched windows have a narrow light reveal, without
        // the double transom on the bowed curtain wall beside them.
        const t=((n*5+i*4+end+11)%32)/32;
        // Return the silver reveal from the glass to the dark stone.
        const rim=(l,r,low,high,d)=>[
          w.p(l,low,d),w.p(l,high,d),w.p(r,high,d),w.p(r,low,d),
        ];
        const back=rim(a-.02,b+.02,y+.70,y+2.92,.039);
        const front=rim(a+.067,b-.067,y+.79,y+2.83,.107);
        for(let j=0;j<4;j++){
          const q=(j+1)%4;
          k.face([back[j],back[q],front[q],front[j]],silver);
        }
        surface(a+.067,b-.067,y+.79,y+2.83,.107,
          k.uv('blue',t+.004,t+.029,(rows-n-.43)/rows,(rows-n-.91)/rows));
        k.detail(()=>w.cap(a,b,y+.724,.034,.209,silver));
      }
      rib(...span(0,4.79),roof-.38,roof,0,1.33,white,silver);
      rib(-.1,l+.1,base-.43,base+.018,.007,.48,steel,silver);
      for(const d of [7.33,10.49]){
        const x=at(d);
        surface(x-.027,x+.027,base,top,.019,0x494c58);
      }
    }
  }
}

function services(k){
  // Three parallel coolers sit on the south side of the lower roof,
  // between the west equipment room and the east landing.
  for(const x of [3.59,8.64,13.69]){
    const l=x-2,r=x+2,a=4.09,b=11.22,h=roof+2.37;
    for(const w of k.box([l,r,a,b],roof,h,steel,0xaab1b0)){
      w.surface(.24,w.length-.24,roof+.24,h-.28,.029,k.uv('vent'));
    }
    for(const z of [5.94,9.36]){
      const vent=k.circle(x,z,1.45,16);
      k.roof(k.circle(x,z,1.56,16),h+.014,steel);
      k.roof(vent,h+.029,ink);
      for(const d of [-.35,.35]){
        k.roof(k.rect(x-1.39,x+1.39,z+d-.031,z+d+.031),h+.043,silver);
      }
      k.detail(()=>{
        for(let i=-3;i<=3;i++){
          const dx=i*.39,dz=Math.sqrt(1.93-dx*dx);
          k.roof(k.rect(x+dx-.042,x+dx+.042,z-dz,z+dz),h+.059,silver);
        }
      });
    }
  }
  k.shed([-18.14,-12.25,-9.75,4.99],roof,roof+3.31);
  for(const z of [-5.21,.48,6.17])k.shed([-10.45,-6.34,z-2.21,z+2.21],roof,roof+1.47);
  k.shed([-33.08,-21.31,-9.42,-5.97],top,top+1.38);
  for(const x of [-31.01,-26.91,-22.81]){
    k.box([x-1.57,x+1.57,6.34,10.5],top,top+.87,steel,silver);
  }
  k.shed([21.21,33.38,-9.51,-6.83],top,top+1.35);
  // A low kerb follows the full edge of the west service platform.
  for(const w of k.sides(k.rect(west,left,north,south))){
    k.edge(w,0,w.length,top,.61);
  }
  for(const x of [-28.76,-24.41]){
    k.box([x-1.91,x+1.91,-3.47,3.19],top,top+.19,steel,0x687980);
    k.detail(()=>{
      for(let j=0;j<9;j++){
        const z=-3.33+j*.756;
        k.roof(k.rect(x-1.79,x+1.79,z,z+.11),top+.214,silver);
      }
    });
  }
  for(const z of [-8.2,-7.71]){
    k.block(-1.71,16.87,z,z+.24,roof,roof+.155,steel,silver);
  }
  for(const x of [-2.41,-1.68]){
    k.block(x,x+.31,-9.76,10.48,roof,roof+.16,silver);
  }
}

export function arcPlace(k){
  const {base}=k.site;
  windowArc(k,base);
  cores(k,base);
  services(k);
}
