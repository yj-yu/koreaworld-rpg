// L'Escape, 67 Toegye-ro. Keep the office wing separate and leave
// the existing Korean hotel sign facing the avenue. The entrance and
// gold grille face the lane. See contributions/assets/lescape-hotel.json.
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';

const ink=0x262223,shadow=0x403738,bronze=0x967043,gold=0xdcb16a;
const pale=0xe8ddca,stone=0xcebea6,grey=0x756e65,steel=0x475862;
const fix=x=>+x.toFixed(3);
const base=6.5,publicFloor=22.5,rooms=30.9,pitch=3.55;
const restaurant=rooms+17*pitch,deck=96.3;
const body=[-18.7,10.8,-5.2,11.6],plantRoom=[-15.97,-4.53,-2.44,8.64];
const portal=10.67;

// The street facade is modern glass and stone. Carry the old gold,
// pleated curtains and shaded lamps of the interiors into the rooms.
function hotelGlass(cell){
  const tone=(a,t)=>a.map(c=>Math.max(0,Math.min(255,Math.round(c*t))));
  function hash(i,j){
    let n=Math.imul(i+83,145640717)^Math.imul(j+23,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  // Seventeen physical bedroom floors. All the faces use a different
  // horizontal slice so room lights do not wrap around a corner.
  cell('rooms',0,0,424,276,(u,v,i,j)=>{
    const bay=Math.floor(i/30),floor=Math.floor(j/16);
    const x=i%30,y=j%16,room=hash(bay,floor);
    const pull=hash(bay+18,floor);
    const shade=1+Math.floor(8*pull**3);
    const curtain=x<3+shade||x>=28-shade;
    const skyline=u<.27?.73:u<.38?.52:u<.57?.61:u<.83?.8:.56;
    const reflected=v>skyline+.018*(pull-.5);
    const day=tone(reflected?[60,84,100]:[97,145,166],
      .77+.21*(1-v)+.09*room+.14*Math.cos(u*16));
    if(y<2||y>13||x<2||x>27)return [[38,50,59],[4,6,8]];
    if(x===14||x===15||y===4)return [[43,56,63],[5,7,10]];
    const lit=room>.54;
    if(curtain){
      const fold=[.62,.79,.96,.83][x%4];
      return [tone([154,161,160],fold),tone(lit?[209,145,92]:[14,16,20],fold)];
    }
    let night=[6,10,15];
    if(lit){
      const lamp=(x>=7&&x<11||x>=19&&x<23)&&y>=8&&y<10;
      const glow=.49+.3*room+.2*Math.cos((y-4)/4);
      night=lamp?[255,231,168]:tone(room>.87?[211,189,162]:[235,175,117],y<11?glow:.29);
    }
    if(y<3+Math.floor(6*room**6))return [[103,121,128],tone(night,.57)];
    return [day,night];
  });
  // Larger panes for the lower retail floors and the two lounges.
  cell('salon',0,276,252,136,(u,v,i,j)=>{
    const x=i%31,y=j%33,light=hash(Math.floor(i/31),Math.floor(j/33));
    if(y<3||y>=29||x===0||x===30)return [[39,55,66],[4,7,9]];
    const lamp=y===7&&x>6&&x<24;
    const edge=v>(u<.4?.47:u<.68?.73:.56);
    const day=tone(edge?[63,94,111]:[100,154,178],.82+.21*light+.09*Math.sin(u*16));
    const night=tone(light>.37?[204,149,98]:[37,49,65],y<21?.92-.021*y:.26);
    return [day,lamp?[248,198,134]:night];
  });
  // Cast-metal diamonds, gilt intersections and twin rows of lamps.
  cell('grille',252,276,172,52,(u,v,i,j)=>{
    const a=(i+j)%24,b=(i-j+48)%24;
    const lamp=(j<6||j>41)&&Math.abs(i%12-5)<2;
    if(lamp||a<3&&b<3)return [[248,207,133],[255,231,157]];
    if(a<2||b<2)return [[156,122,72],[91,57,29]];
    return [[38,33,31],[11,8,6]];
  });
  cell('ceiling',252,328,172,84,(u,v,i,j)=>{
    const bulb=(i%12-6)**2+(j%10-5)**2;
    if(bulb<6)return [[236,207,148],[255,237,182]];
    const level=bulb<13?1:.58;
    return [tone([102,76,43],level),tone([173,116,68],level)];
  });
}

// Keep the full seven-edge base below the dining and lobby floors.
// The lemon and amber reveals project from blue glass over grey stone.
function podium(k,skin){
  const walls=k.tier(skin.pts,base-.04,publicFloor,grey);
  k.proxy([-19.3,11.8,-6.28,12.31],base,publicFloor,0x75858b);
  for(const [i,w] of walls.entries()){
    const {length:L,surface:panel,extrusion:rib}=w;
    const n=Math.max(1,Math.round(L/3.7));
    panel(0,L,base,publicFloor,0,k.uv('salon',0,Math.min(1,n/8)));
    for(let j=0;j<=n;j++){
      const t=L*j/n;
      const l=Math.max(0,t-.194),r=Math.min(L,t+.194);
      const depth=j%2?.244:.365;
      rib(l,r,base,publicFloor,-.026,depth,grey,pale);
      panel(l,r,base+.28,publicFloor-.61,depth+.02,j%2?0xcb8945:0xdcb357);
      k.detail(()=>{
        panel(l+.035,l+.065,base+.32,publicFloor-.65,depth+.04,pale);
      });
    }
    for(let j=0;j<=4;j++){
      const y=base+j*4;
      rib(0,L,y-.31,y+.05,.018,.167,steel,grey);
      panel(0,L,y-.105,y-.026,.181,stone);
    }
    if(i>1)continue;
    // A deep projecting glazed box on the street and a smaller return
    // above the entrance. Both volumes have sides and a solid underside.
    const l=i?L*.28:L*.57,r=i?L*.73:L*.88;
    const low=base+4.06,top=publicFloor-3.94,d=i?.83:1.12;
    const plan=[[l,.015],[r,.015],[r,d],[l,d]].map(([x,z])=>{
      const [u,,v]=w.p(x,0,z);
      return [u,v];
    });
    k.volume(plan,low,top);
    rib(l,r,low,top,.02,d,k.uv('salon',.19,.56,.75,.25),grey,steel);
    for(let a=0;a<=6;a++){
      const x=l+(r-l)*a/6;
      rib(x-.04,x+.04,low,top,d-.01,d+.085,steel,pale);
    }
    for(const y of [low,(low+top)/2,top-.18])
      rib(l-.065,r+.065,y,y+.18,d-.024,d+.112,grey,pale);
  }
}

// The deeper jambs and stone banding frame the room lights. Taller
// uninterrupted panes mark the public levels and the bar at the top.
function suites(k,w,index){
  const {length:L,surface:panel,extrusion:rib}=w;
  const n=index%2?5:9,start=[0,6,5,2][index];
  const width=L/n;
  panel(0,L,publicFloor-.05,rooms,0,k.uv('salon',0,1,.5,0));
  panel(0,L,rooms,restaurant,0,k.uv('rooms',start/14,(start+n)/14));
  panel(0,L,restaurant,deck,0,k.uv('salon',0,1,1,.75));
  for(const y of [publicFloor,publicFloor+4.2,rooms,restaurant,deck-.22]){
    rib(0,L,y-.366,y+.164,-.012,.517,grey,pale);
    panel(0,L,y-.214,y+.163,.532,stone);
    panel(.15,L-.15,y-.34,y-.29,.534,k.uv('light'));
  }
  for(let i=1;i<17;i++){
    const y=rooms+pitch*i;
    rib(.021,L-.021,y-.42,y+.387,.005,.301,grey,stone);
    panel(.022,L-.022,y-.34,y+.38,.321,stone);
    k.detail(()=>{
      panel(.022,L-.022,y+.304,y+.344,.334,pale);
      panel(.022,L-.022,y-.34,y-.27,.334,grey);
    });
  }
  for(let i=0;i<=n;i++){
    const x=i*width,half=i===0||i===n?.46:.248;
    const l=Math.max(0,x-half),r=Math.min(L,x+half);
    rib(l,r,publicFloor,deck-.58,-.023,.414,grey,pale);
    panel(l,r,publicFloor+.17,deck-.6,.431,stone);
    panel(l,l+.054,rooms+.25,restaurant-.38,.447,pale);
    k.detail(()=>{
      for(let row=1;row<17;row++){
        const y=rooms+pitch*row;
        panel(l+.014,r-.014,y-.026,y+.026,.451,grey);
      }
    });
    if(i===n)continue;
    const mid=x+width/2;
    // Narrow frames sit behind the stone jambs. The secondary index
    // range picks out each drip edge without inhibiting the long view.
    rib(mid-.061,mid+.061,rooms+.16,restaurant-.36,.013,.093,steel);
    k.detail(()=>{
      const a=x+.286,b=x+width-.286;
      for(let j=1;j<17;j++){
        const y=rooms+j*pitch+.416;
        k.face([w.p(a,y-.089,.385),w.p(a,y,.287),
          w.p(b,y,.287),w.p(b,y-.089,.385)],pale);
      }
    });
    for(const [a,b] of [[publicFloor+.17,rooms-.37],[restaurant+.17,deck-.6]]){
      rib(mid-.039,mid+.039,a,b,-.021,.121,steel);
      panel(x+.27,x+width-.27,b-.19,b-.14,.094,k.uv('light'));
    }
  }
  if(index===2){
    rib(L/2-6.1,L/2+6.1,restaurant+2.41,deck-.46,.17,.606,shadow,stone);
    k.nameplate(w,L/2,restaurant+2.72,.705,1.42,"L'ESCAPE");
  }
  k.edge(w,.09,L-.09,deck,.86);
}

function roof(k,h){
  const walls=k.tier(k.rect(...body),publicFloor-.046,deck,0xa4a196);
  walls.forEach((w,i)=>suites(k,w,i));
  k.proxy(body,publicFloor,deck,0xb0aa9d);
  const sides=k.box(plantRoom,deck-.046,h,0x958e80,0xc4bdad);
  k.proxy(plantRoom,deck,h,0x968d81);
  for(const [i,w] of sides.entries()){
    if(i===1)continue;
    const L=w.length;
    w.surface(.51,L-.51,deck+.51,h-.45,.039,k.uv('vent'));
    for(let j=1;j<5;j++){
      const x=j*L/5;
      w.extrusion(x-.06,x+.06,deck+.39,h-.36,.025,.15,steel,grey);
    }
    w.cap(.14,L-.14,h+.013,-.44,-.26,pale);
  }
  // Upper landing stays level across all nine lift probes. Descend
  // between the two fan banks with a clear run-out to the east.
  roofStairs(k,[plantRoom[1],3.1],[1,0],deck,h);
  for(const z of [-2.54,8.82]){
    k.plant(2.23,z,6.14,2.7,deck,1.53);
    k.volume(k.rect(-.84,5.3,z-1.35,z+1.35),deck,deck+1.53);
  }
  for(const z of [-4.38,9.74]){
    for(let j=0;j<10;j++){
      const x=-15.84+j*1.13;
      k.roof(k.rect(x,x+1.08,z,z+1.11),deck+.012,0xd4cbba);
    }
  }
  for(const z of [-.37,5.56]){
    for(let i=0;i<10;i++){
      const x=-4.42+i*1.33;
      k.roof(k.rect(x,x+1.28,z,z+1.13),deck+.012,0xd4cbba);
    }
  }
  for(const x of [-17.85,8.32]){
    for(let j=0;j<11;j++){
      const z=-4.38+j*1.39;
      k.roof(k.rect(x,x+1.14,z,z+1.34),deck+.013,0xd4cbba);
    }
  }
  // Lead a player to the unguarded stair opening from the lift.
  // These markings lie flush with the concrete in both ranges.
  for(let i=0;i<5;i++){
    const x=-9.15+i*.846;
    for(const s of [-1,1]){
      const z=3.1+s*.923;
      k.roof(k.rect(x,x+.652,z-.042,z+.042),h+.018,bronze);
    }
  }
  for(const d of [-1,1]){
    const a=3.1+d*1.36;
    k.roof(k.rect(-5.43,-4.66,a-.104,a+.104),h+.017,grey);
  }
  // Keep all the drainage joints, the inspection covers and the
  // condenser pipes outside the walkway around the service core.
  for(let i=1;i<=4;i++){
    const x=plantRoom[0]+i*2.288;
    k.roof(k.rect(x-.022,x+.022,-1.9,1.44),h+.014,0x958e80);
    k.roof(k.rect(x-.022,x+.022,4.76,8.1),h+.014,0x958e80);
  }
  for(const z of [-2.54,8.82]){
    k.box([6.03,7.61,z-.63,z+.63],deck,deck+.29,steel,grey);
    k.roof(k.rect(6.17,7.47,z-.52,z+.52),deck+.302,steel);
    for(const side of [-1,1]){
      const t=z+.37*side;
      k.block(5.28,6.12,t-.074,t+.074,deck+.083,deck+.217,steel,pale);
    }
    k.detail(()=>{
      for(let i=0;i<9;i++){
        const x=6.218+i*.142;
        k.roof(k.rect(x,x+.052,z-.49,z+.49),deck+.323,0x849595);
      }
    });
  }
  return [-10.25,3.1];
}

// Side return of the revolving entrance. A pair of radial doors
// makes a real recess in both the glass and its collision shape.
function drum(k,pt,grade){
  const radius=1.19,cx=2.92;
  const arc=(i,r=radius)=>{
    const a=Math.PI*(i/16-.5);
    return pt(cx+r*Math.sin(a),.213+r*Math.cos(a));
  };
  const plan=r=>Array.from({length:17},(_,i)=>{
    const [x,,z]=arc(i,r);
    return [x,z];
  });
  const glass=plan(radius),hood=plan(radius+.09);
  const sill=grade(pt(cx,.51)),head=sill+2.68;
  const [x,,z]=pt(cx,.409),pivot=[x,z];
  const outline=[...glass.slice(0,7),pivot,...glass.slice(10)];
  k.volume(outline,sill-.51,head,0);
  k.volume(hood,head,head+.32,0);
  k.roof(hood,head+.32,ink);
  const spindle=k.circle(x,z,.092,10);
  for(const w of k.sides(spindle))w.surface(0,w.length,sill-.21,head,0,gold);
  for(const [A,B] of [[glass[6],pivot],[pivot,glass[10]]]){
    const w=k.strip(A,B);
    w.surface(0,w.length,sill-.21,head,0,k.uv('lobby',.13,.21,.974,.52));
    for(const y of [sill+.119,sill+1.23,head-.17]){
      w.extrusion(0,w.length,y,y+.061,-.024,.037,bronze,gold);
    }
  }
  const posts=k.sides(glass);
  for(let i=0;i<16;i++){
    const w=posts[i],l=w.length;
    const low=grade(arc(i));
    const u=(i+4)/24;
    if(i<6||i>=10){
      w.surface(0,l,low-.31,head,0,k.uv('lobby',u,u+1/24,.985,.51));
      w.surface(0,l,low-.28,low+.14,.016,steel);
      w.surface(0,l,sill+1.24,sill+1.293,.012,gold);
      if(i%4===0)w.extrusion(0,.05,low-.26,head,-.027,.037,bronze,steel);
    }
    const [u0,v0]=hood[i],[u1,v1]=hood[i+1];
    k.face([pt(cx,.213,head),[u0,head,v0],[u1,head,v1]],shadow);
    const h=k.strip(hood[i],hood[i+1]);
    h.surface(0,h.length,head,head+.32,0,ink);
    h.surface(0,h.length,head+.043,head+.089,.014,k.uv('light'));
    h.surface(0,h.length,head+.246,head+.30,.017,gold);
    h.cap(0,h.length,head,0,-.125,bronze);
  }
  // The rotating leaves meet the fixed outer panes on two brass stiles.
  for(const side of [-1,1]){
    const [x,,z]=arc(8+side*2,radius+.007);
    const ring=k.circle(x,z,.035,6);
    for(const w of k.sides(ring))w.surface(0,w.length,sill+.04,head,0,gold);
  }
}

function lantern(k,pt,t,grade){
  const y=grade+2.04;
  const w=k.strip(...[-.22,.22].map(d=>{
    const [x,,z]=pt(t+d,.93);
    return [x,z];
  }));
  w.extrusion(.17,.27,y+.29,y+.4,-.58,0,bronze);
  const [x,,z]=pt(t,.923);
  const ring=k.circle(x,z,.232,6);
  for(const side of k.sides(ring)){
    side.surface(0,side.length,y,y+.63,0,k.uv('light'));
    side.extrusion(0,.03,y-.023,y+.67,-.015,.026,ink);
  }
  for(let i=0;i<6;i++){
    const [a,b]=ring[i],[c,d]=ring[(i+1)%6];
    k.face([[a,y+.63,b],[x,y+.94,z],[c,y+.63,d]],ink);
    k.face([[c,y,d],[x,y-.19,z],[a,y,b]],bronze);
  }
  k.roof(k.circle(x,z,.073,8),y+.924,gold);
}

function shrub(k,pt,t,d,y){
  const [x,,z]=pt(t,d),pot=k.circle(x,z,.426,8);
  k.volume(pot,y-.38,y+1.48);
  k.roof(pot,y+.58,0x423327);
  for(const w of k.sides(pot)){
    w.surface(0,w.length,y-.38,y+.58,0,ink);
    w.surface(0,w.length,y+.47,y+.515,.016,gold);
  }
  const p=(i,h,r)=>{
    const a=i*Math.PI/4;
    return [x+r*Math.sin(a),y+h,z-r*Math.cos(a)];
  };
  for(let i=0;i<8;i++){
    const a=p(i,1.03,.493),b=p(i+1,1.03,.493);
    const u=p(i,1.41,.31),v=p(i+1,1.41,.31);
    k.face([p(i,.57,.258),a,b,p(i+1,.57,.258)],0x344533);
    k.face([a,u,v,b],i%3?0x53683d:0x496236);
    k.face([u,[x,y+1.54,z],v],0x728553);
  }
}

// The alley entrance is in a shallow recess behind a projecting sign
// and striped awning. Place the map target at the free door leaves.
function entry(k,w,world,grade,coll){
  const m=portal;
  const pt=(x,d,y=0)=>w.p(m+x,y,d);
  const face=(l,r,y,Y,d,c)=>w.surface(m+l,m+r,y,Y,d,c);
  const beam=(l,r,y,Y,d,D,c,t=c,u=c)=>w.extrusion(m+l,m+r,y,Y,d,D,c,t,u);
  const volume=(l,r,d,D,low,h,lift)=>{
    const pts=[[l,d],[r,d],[r,D],[l,D]].map(([s,t])=>{
      const [x,,z]=pt(s,t);
      return [fix(x),fix(z)];
    });
    coll.unshift({pts,low:fix(low),h:fix(h),lift});
  };
  const porch=[...world(pt(0,1.2)).map(fix),3.2];
  const walk=grade(pt(0,1.2)),sill=grade(pt(0,.32));
  const high=walk+4.27,low=high-.31;
  volume(-4.58,4.58,-.16,.26,sill-.85,base,0);
  face(-4.58,4.58,sill-.75,base-.41,.092,k.uv('lobby'));
  beam(-4.54,4.54,sill+2.88,low,.082,.162,ink);
  face(-4.42,4.42,sill+2.92,low,.184,k.uv('grille'));
  for(const a of [-4.67,-3.28,-1.51,1.51,4.67]){
    const end=Math.abs(a)>4;
    const r=end?.274:.121,y=grade(pt(a,.21));
    beam(a-r,a+r,y-.4,base-.315,.052,end?.43:.22,ink,bronze);
    if(end)volume(a-r,a+r,.054,.43,y-.41,base-.315,false);
    for(const d of [-1,1]){
      const t=a+d*(r-.04);
      face(t-.018,t+.018,y+.26,low-.08,end?.446:.241,bronze);
    }
    for(const h of [y+.19,low-.18])
      beam(a-r-.052,a+r+.052,h,h+.11,.078,end?.48:.257,bronze,gold);
  }

  // Shallow textile roof, toothed fringe, a pierced metal grille and
  // a field of individual warm lamps on the underside.
  volume(-5.03,5.03,.11,3.6,low,high,0);
  beam(-5.03,5.03,low+.041,high-.036,.095,3.56,ink);
  w.cap(m-4.92,m+4.92,low+.017,3.51,.14,k.uv('ceiling'));
  for(let i=0;i<28;i++){
    const x=-4.9+i*.35,X=x+.35;
    const a=high+.033,b=high-.009;
    const c=i%2?ink:bronze;
    k.face([pt(x,.16,a),pt(X,.16,a),pt(X,3.55,b),pt(x,3.55,b)],c);
    face(x,X,low-.15,low+.01,3.581,c);
    k.detail(()=>{
      k.face([pt(x,3.581,low-.15),pt(X,3.581,low-.15),pt(x+.175,3.581,low-.267)],gold);
      face(x+.133,x+.217,low-.341,low-.202,3.602,bronze);
    });
  }
  beam(-5.05,5.05,low,high,3.53,3.6,ink,bronze);
  face(-5,5,low+.014,high-.018,3.618,k.uv('grille'));
  beam(-4.62,4.62,high+.083,base-.335,.101,.325,ink,bronze);
  face(-4.53,4.53,high+.121,base-.384,.34,k.uv('grille'));
  // Bring the name out to the lip. The fabric would hide a sign
  // against the rear wall from anyone already in the lane.
  volume(-4.96,4.96,3.41,3.68,high-.06,high+1.09,false);
  beam(-4.96,4.96,high-.037,high+1.09,3.41,3.68,ink,bronze);
  face(4.96,-4.96,high-.037,high+1.09,3.41,ink);
  for(const a of [-4.91,0])
    face(a,a+4.91,high+.015,high+1.036,3.695,k.uv('grille'));
  for(const a of [-4.95,-3.7,3.7,4.95])
    beam(a-.038,a+.038,high,high+1.09,3.64,3.749,bronze,gold);
  for(const y of [high+.057,high+1.018])
    face(-3.52,3.52,y,y+.03,3.746,gold);
  k.nameplate(w,m,high+.158,3.79,.754,"L'ESCAPE");
  k.detail(()=>{
    for(let i=-20;i<=20;i++){
      const a=i*.241;
      face(a-.047,a+.047,low+.113,low+.197,3.648,k.uv('light'));
    }
  });
  for(const sign of [-1,1]){
    lantern(k,pt,sign*4.67,grade(pt(sign*4.67,.32)));
    for(const d of [1.14,2.44])shrub(k,pt,sign*5.18,d,grade(pt(sign*5.18,d)));
  }
  const head=sill+2.77;
  beam(-1.224,1.224,head,head+.17,.063,.337,ink,bronze);
  face(-1.09,1.09,head+.059,head+.092,.358,k.uv('light'));
  for(const i of [-1,0]){
    const a=i*1.132,b=a+1.132;
    const t=i?-.19:.19,y=grade(pt(t,.32));
    face(a,b,y-.33,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.985,.51));
    face(a,b,y+1.172,y+1.228,.279,bronze);
    beam(a+.034,b-.034,y+.109,y+.18,.251,.293,ink,gold);
    beam(t-.026,t+.026,y+.76,y+1.89,.34,.401,gold,pale);
    for(const h of [y+.89,y+1.76])
      beam(t-.022,t+.022,h,h+.066,.251,.358,bronze);
  }
  for(const x of [-1.132,0,1.132])
    beam(x-.033,x+.033,sill-.26,head,.091,.316,ink,gold);
  // Adapt each short strip of the threshold to the crossfall. The
  // front riser remains below a walking step along the entire door.
  const edge=(s,d,t)=>pt(s,d,grade(pt(s,d))+t);
  for(let j=0;j<10;j++){
    const l=-1.18+.236*j,r=l+.236;
    k.face([edge(l,.219,.081),edge(r,.219,.081),edge(r,.54,.081),edge(l,.54,.081)],stone);
    k.face([edge(l,.54,-.19),edge(l,.54,.081),edge(r,.54,.081),edge(r,.54,-.19)],grey);
  }
  // A checkerboard apron takes up the sloping paving between the
  // brass sill and the lane. Drape it one short course at a time.
  const tile=(i,j,h=.027)=>edge(.322*(i-4),.534+.322*j,h);
  for(let i=0;i<8;i++){
    for(let j=0;j<6;j++){
      k.face([tile(i,j),tile(i+1,j),tile(i+1,j+1),tile(i,j+1)],(i+j)%2?0x363331:0xc7b89f);
      if(i===0||i===7){
        const a=i?i+1:i,b=i?j+1:j,c=i?j:j+1;
        k.face([tile(a,b,-.19),tile(a,b),tile(a,c),tile(a,c,-.19)],grey);
      }
    }
    k.face([tile(i,6,-.19),tile(i,6),tile(i+1,6),tile(i+1,6,-.19)],grey);
  }
  drum(k,pt,grade);
  return porch;
}

export async function lescapeHotel(site){
  const kit=officeKit({...site,encodeAtlas:splitPalette,joinLetters:true,
    strokeRadius:.605,letters:{L:'31 3a aa',"'":'41 33',P:'1a 11 71 93 95 76 16'}},hotelGlass);
  const {x,z,ry,ground}=site,c=Math.cos(ry),s=Math.sin(ry);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const origin=ground(x,z),grade=p=>ground(...world(p))-origin;
  const skin=shopfront(kit,site,base);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls)};
  const edges=k.sides(skin.pts);
  for(const [i,w] of edges.entries()){
    const n=Math.max(1,Math.round(w.length/2.6));
    for(let j=0;j<n;j++){
      const a=j*w.length/n,b=(j+1)*w.length/n;
      if(i===1&&a<portal+5.05&&b>portal-5.05)continue;
      const low=grade(w.p((a+b)/2,0,.12))-.71;
      w.surface(a+.012,b-.012,low,base-.45,.081,j%3?0x706e68:0x62615e);
      // Keep the corner next to lot 265 flat. Reserve a continuous
      // run of stone for the worker's Korean wall sign farther west.
      if(i===0 && (j===0 || a<w.length*.57 && b>w.length*.43))continue;
      w.extrusion(a+.15,b-.15,low+.38,base-1.12,.068,.109,steel);
      w.surface(a+.236,b-.236,low+.59,base-1.27,.129,k.uv('lobby',j%6/6,(j%6+1)/6));
      w.surface(a+.07,a+.118,low,base-.41,.139,stone);
    }
    if(i!==1)w.extrusion(.04,w.length-.04,base-.56,base-.36,.033,.174,grey,stone);
  }
  const porch=entry(k,edges[1],world,grade,coll);
  podium(k,skin);
  const landing=roof(k,site.h);
  coll.find(b=>b.h===site.h).lift=0;
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}
