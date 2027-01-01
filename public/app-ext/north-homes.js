import { span } from './north-spans.js';
// Rough facade colours from street photographs. The RGB swatches use the same
// building class numbers and sRGB space as the worker. No KR tables are modified.
const walls = {
  0: [[.92,.86,.79],[.81,.82,.78],[.90,.88,.83],[.84,.77,.68],[.68,.80,.78]],
  1: [[.96,.92,.84],[.68,.84,.79],[.94,.79,.70],[.83,.88,.91],[.93,.89,.78],[.76,.84,.89],[.91,.87,.83]],
  2: [[.90,.87,.81],[.78,.74,.67],[.90,.86,.83],[.72,.77,.74],[.91,.89,.82],[.81,.74,.70]],
  3: [[.71,.78,.83],[.82,.86,.83],[.78,.84,.83],[.94,.85,.76]],
  4: [[.86,.78,.70],[.89,.88,.85],[.85,.81,.74]],
  5: [[.89,.86,.80],[.74,.73,.68]],
  6: [[.66,.70,.75],[.84,.81,.76]],
  7: [[.83,.80,.74],[.72,.79,.80]],
};

export default Object.assign(draw,walls,{span});

const { min, max, abs, hypot, floor, round, fround, cos, sin, PI } = Math;
const tint = (c, f) => [c[0]*f,c[1]*f,c[2]*f];
const linear = rgb => rgb.map(v => v ** 2.2);
const surfaces = Object.values(walls).map(list=>list.map(linear));
const trim = linear([.91,.90,.84]), lime = linear([.87,.84,.76]), coal = linear([.24,.25,.25]);
const timber = linear([.36,.24,.17]), brick = linear([.61,.40,.29]), slate = linear([.41,.46,.47]);
const finishes = [[.30,.53,.52],[.21,.40,.45],[.42,.50,.44],[.32,.46,.55],[.57,.33,.23]].map(linear);
const bands = [[.79,.53,.38],[.31,.55,.65],[.77,.66,.40],[.46,.66,.62],[.56,.61,.69]].map(linear);
const sheet = linear([.81,.83,.80]), frame = linear([.69,.71,.68]);

// The film diffuses light from the sky. The low ends have a greenish
// cast through the skirt, with no lit storeys or exposed masonry.
const hoop = linear([.39,.41,.39]), strap = linear([.285,.30,.287]);
const veil = linear([.883,.899,.886]), garden = linear([.49,.51,.408]);
// Sixteen chords follow the existing elliptical walking surface.
const divisions=16;
const arch=Array.from({length:divisions+1},(_,i)=>{
  const a=(i/divisions-.5)*PI;
  return [sin(a),cos(a)];
});

// Clip a planar roof face to the mapped outline. Work relative to the
// building centre so a remote footprint keeps its sub-metre cut points.
function clip(poly, a, b, c) {
  const out = [];
  let p = poly[poly.length - 1], h = a*p[0] + b*p[1] + c;
  for (const q of poly) {
    const k = a*q[0] + b*q[1] + c;
    if ((h < 0) !== (k < 0)) {
      const t = h / (h - k);
      out.push([p[0] + (q[0]-p[0])*t, p[1] + (q[1]-p[1])*t]);
    }
    if (k >= 0) out.push(q);
    p = q; h = k;
  }
  return out;
}

// Each plane [a,b,c] drops rise*(a*u+b*v+c) metres below the ridge.
// Clipping their lower envelope also gives the wall tops on angled ends.
// The round span is an inscribed semicircle with a fixed number of ribs.
function slopes(shape, half, run, inset, tunnel) {
  if (!shape) return [[0,0,0]];
  const planes = [];
  if (tunnel) {
    for (let i=0;i<divisions;i++) {
      const [a,b]=arch[i], [c,d]=arch[i+1], m=(b-d)/(c-a);
      planes.push([0,m/run,1-b-m*a]);
    }
  } else if (shape === 3) {
    const step = PI/12;
    for (let i=-6; i<6; i++) {
      const a=i*step, b=a+step;
      const m=(cos(a)-cos(b))/(sin(b)-sin(a));
      planes.push([0,m/run,1-cos(a)-m*sin(a)]);
    }
  } else {
    planes.push([0,-1/run,0], [0,1/run,0]);
    if (inset) planes.push([-1/inset,0,1-half/inset], [1/inset,0,1-half/inset]);
  }
  return planes;
}

// Each street serves opposite rows of workrooms. Project onto the
// direction of travel through a hall. Ryonpho also has a close pair of
// rows across a narrower street. Leave the opposite ends unobstructed.
const jung={x:234200,z:-442458,dx:-.793,dz:-.609};
const ryon={x:48073,z:-246978,dx:-.415,dz:.91};
function coastFarm(x,z){
  if(abs(x-jung.x)<565 && abs(z-jung.z)<505)return jung;
  if(abs(x-ryon.x)<355 && abs(z-ryon.z)<580)return ryon;
}
function loadingSide(farm,x,z){
  const d=(x-farm.x)*farm.dx+(z-farm.z)*farm.dz;
  if(farm===jung)return abs(d-591)<24 || abs(d+131)<19 ? 1 :
    abs(d+575)<22 || abs(d-148)<18 ? -1 : 0;
  return abs(d-568)<17 || abs(d+130)<14 || abs(d-103)<11 ? 1 :
    abs(d+554)<14 || abs(d-140)<15 ? -1 : 0;
}

// Twenty-five short arches share one footprint. The mapped corners are slightly skew. Divide the long
// sides at the same fractions so every gutter meets its neighbour.
const hoops=Array.from({length:7},(_,i)=>{
  const a=(i-3)*PI/6;
  return [(1+sin(a))*.5,cos(a)];
});
function bays(pts,wall,detail,coll,base,top,high,height,quad,counter,farm){
  const jungphyong=farm===jung;
  const corner=i=>[pts[i*2],pts[i*2+1]];
  const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const along=(a,b,t)=>[fround(a[0]+(b[0]-a[0])*t),fround(a[1]+(b[1]-a[1])*t)];
  const vector=(a,b)=>{
    const n=dist(a,b);
    return [(b[0]-a[0])/n,(b[1]-a[1])/n];
  };
  let [a,b,c,d]=[0,1,2,3].map(corner);
  if(dist(a,b)<dist(a,d))[a,b,c,d]=[b,c,d,a];
  // Clockwise in x,z, looking down at the roofs.
  if((b[0]-a[0])*(d[1]-a[1])>(d[0]-a[0])*(b[1]-a[1]))[a,b,c,d]=[d,c,b,a];
  const ex=vector(a,b),ez=vector(d,c);
  const rise=min(1.17,max(.48,top-high-2.16)),sill=top-rise;
  const n=25;
  // An open gutter above each pair of uprights. Keep the rolled
  // curtain and legs on the street side of the thin film.
  const trellis=(p,q)=>{
    const [tx,tz]=vector(p,q),nx=-tz,nz=tx;
    const point=(t,y,s)=>[p[0]+tx*t+nx*s,y,p[1]+tz*t+nz*s];
    const rail=(l,r,y,h,s,col,dy=0)=>{
      quad(detail,[point(l,y,s),point(r,y+dy,s),point(r,h+dy,s),point(l,h,s)],nx,0,nz,col,7000);
    };
    const len=dist(p,q);
    rail(0,len,sill-.41,sill-.252,.063,strap);
    rail(0,len,sill-.302,sill-.194,.137,sheet);
    for(let j=1;j<n;j++){
      const t=len*j/n;
      rail(t-.094,t+.094,base,sill+.024,.196,frame);
      if(j===1 || j===n-1 || abs(j-n*.5)<1)rail(t-.184,t+.184,sill-.164,sill+.042,.227,hoop);
    }
    for(const l of [.19,len-len/n+.19]){
      const r=l+len/n-.38;
      rail(l,r,sill-1.92,sill-1.802,.095,frame,1.395);
      rail(l,r,sill-.526,sill-.408,.124,frame,-1.395);
    }
  };
  const north=linear([.67,.737,.742]),south=linear([.592,.71,.78]);
  const green=linear([.33,.443,.383]);
  const foot=(p,y)=>[p[0],y,p[1]];
  for(let i=0;i<n;i++){
    const u=along(a,b,(i+.5)/n),v=along(d,c,(i+.5)/n),[dx,dz]=vector(u,v);
    const run=-((b[0]-a[0])*dz-(b[1]-a[1])*dx)/(2*n);
    const film=tint(jungphyong?north:south,.953+.013*((i*13)%9));
    const knot=(p,q)=>hoops.map(([s,y])=>foot(along(p,q,(i+s)/n),sill+y*rise));
    const front=knot(a,b),back=knot(d,c);
    const panels=Array(hoops.length-1).fill(4),offset=wall.p.length;
    const last=hoops.length-1;
    const glass=(p,j)=>{
      const [s,y]=hoops[j],k=(s*2-1)*rise,inv=1/hypot(k,y*run);
      const f=max(-.81,min(.81,k*inv)),color=tint(film,1-.38*abs(f));
      wall.v(...p,-dz*f,Math.sqrt(1-f*f),dx*f,color,7000);
    };
    // Adjacent roof chords share their two vertices, including normals.
    for(let j=0;j<=last;j++){
      const o=wall.p.length/3;
      glass(front[j],j);glass(back[j],j);
      if(j)wall.q(o-2,o,o+1,o-1);
    }
    const eaves=wall.p.length;
    const end=(row,nx,nz)=>{
      const low=([x,,z])=>[x,base,z];
      const o=wall.v(...low(row[0]),nx*.86,.51,nz*.86,green,7000);
      wall.v(...low(row[last]),nx*.86,.51,nz*.86,green,7000);
      for(let j=last;j>=0;j--){
        const k=wall.v(...row[j],nx*.86,.51,nz*.86,film,7000);
        wall.t(o,k-1,k);
      }
      panels.push(-last-3);
    };
    end(front,-ex[1],ex[0]);
    end(back.slice().reverse(),ez[1],-ez[0]);
    const edge=(p,q)=>{
      const [x,z]=vector([p[0],p[2]],[q[0],q[2]]);
      const low=([a,,b])=>[a,base,b];
      quad(wall,[low(p),low(q),q,p],-z*.86,.51,x*.86,green,7000);
      panels.push(4);
    };
    if(i===0)edge(back[0],front[0]);
    if(i===n-1)edge(front[last],back[last]);
    if(!detail)continue;
    const outline=[front[0],front[last],back[last],back[0]];
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[2]);
    // Use the existing rounded roof height and film overlay per span.
    // The nearby film overlay takes independent four-corner panels.
    const points=new Float32Array(last*12+wall.p.length-eaves);
    for(let j=0;j<last;j++){
      const a=12*j,b=offset+6*j;
      for(let k=0;k<3;k++){
        points[a+k]=wall.p[b+k];points[a+3+k]=wall.p[b+6+k];
        points[a+6+k]=wall.p[b+9+k];points[a+9+k]=wall.p[b+3+k];
      }
    }
    for(let j=eaves;j<wall.p.length;j++)points[last*12+j-eaves]=wall.p[j];
    (coll.covers ||= []).push({index:coll.length,panels,points});
    coll.push({pts:new Float32Array(outline.flatMap(([x,,z])=>[x,z])),top,k:6,
      x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),
      ridge:[...u,...v,rise,run,0,true],gw:false,win:0,proceduralFacade:0});
  }
  if(detail){
    trellis(a,b);
    trellis(c,d);
    headwall(d,a,detail,quad,height,base,sill,farm);
    headwall(b,c,detail,quad,height,base,sill,farm);
  }
  if(counter){counter.ceiling=sill-.16;counter.storey=top;}
  return true;
}

// A light masonry plinth, steel mullions, green or blue doors and
// a short rain hood. Read the ground at the door, not at the ridge.
function headwall(a,b,detail,quad,height,base,sill,farm){
  const jungphyong=farm===jung;
  const len=hypot(b[0]-a[0],b[1]-a[1]);
  const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len,nx=-tz,nz=tx;
  const cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2;
  const edge=(u,v,d)=>[cx+tx*u+nx*d,v,cz+tz*u+nz*d];
  const panel=(l,r,y,t,d,col,light=0)=>{
    quad(detail,[edge(l,y,d),edge(r,y,d),edge(r,t,d),edge(l,t,d)],light?nx*.86:nx,light,light?nz*.86:nz,col,7000);
  };
  const glass=linear([.38,.507,.53]),ink=linear([.173,.277,.295]);
  const paint=jungphyong?linear([.218,.521,.282]):linear([.284,.534,.619]);
  const half=len*.5,ground=height(cx,cz);
  const head=min(sill-.035,ground+2.42),bottom=ground+.031;
  panel(-half,half,base,sill-.018,.059,glass,.51);
  panel(-half,half,base,min(sill-.45,ground+.256),.108,frame);
  panel(-half,half,sill-.122,sill+.035,.109,trim);
  panel(-half,half,sill-.53,sill-.464,.106,hoop);
  for(let j=-7;j<=7;j++){
    const x=j*(len-.12)/14;
    panel(x-.045,x+.045,base,sill-.017,.141,frame);
  }
  if(head-bottom<1.65 || loadingSide(farm,cx,cz))return;
  panel(-3.54,3.54,base,head,.168,trim);
  panel(-2.91,2.91,bottom,head-.098,.216,ink);
  for(const side of [-1,1]){
    const u=side*1.374;
    panel(u-1.333,u+1.333,bottom+.03,head-.192,.254,paint);
    panel(u-1.21,u+1.21,head-.873,head-.322,.283,trim);
    for(const f of [-1,1]){
      const p=u+f*.591;
      panel(p-.555,p+.555,head-.818,head-.373,.311,glass);
    }
    panel(u*.113-.053,u*.113+.053,bottom+.822,bottom+1.09,.318,coal);
    for(const f of [-1,1])panel(u*1.962-.091,u*1.962+.091,bottom+.81+.472*f,bottom+.87+.472*f,.334,hoop);
  }
  const lip=jungphyong?paint:linear([.826,.707,.623]);
  const e=head+.094,w=4.87;
  quad(detail,[edge(-w,e,.944),edge(w,e,.944),edge(w,e+.142,.09),edge(-w,e+.142,.09)],
    nx*.164,.986,nz*.164,lip,7000);
  panel(-w,w,e-.121,e,.944,lip);
  panel(-w,w,e-.16,e-.121,.951,trim);
}

// The workroom faces the farm lane. A projecting rain hood and a
// divided sash on each side frame the pair of sliding panels.
const sprout=linear([.229,.482,.323]);
function packingDoor(detail,face,side,quad,height,len,base,eave,tx,tz,nx,nz,paint,farm){
  const s=len*.5,[x,,z]=side(s,0);
  const y=height(x,z),head=min(eave-.27,y+2.37);
  const panel=(l,r,a,b,d,c)=>face(detail,s+l,s+r,a,b,d,c,7000);
  const glass=farm===jung ? linear([.253,.357,.339]) : linear([.28,.375,.424]);
  panel(-s,s,base,max(base+.1,min(y+.42,eave-1.41)),.078,slate);
  panel(-s,s,eave-.22,eave,.071,paint);
  if(head-y<1.66)return;
  panel(-1.846,1.846,base,head+.063,.116,frame);
  panel(-1.74,1.74,y+.032,head,.173,recess);
  for(const sign of [-1,1]){
    const u=sign*.849;
    panel(u-.819,u+.819,y+.046,head-.036,.214,paint);
    for(const v of [-.355,.355]){
      const b=u+v;
      panel(b-.337,b+.337,head-.822,head-.172,.272,trim);
      panel(b-.276,b+.276,head-.764,head-.228,.317,glass);
      panel(b-.309,b+.309,y+.23,y+.63,.281,tint(paint,.68));
      panel(b-.251,b+.251,y+.291,y+.612,.332,paint);
    }
    panel(u*.19-.055,u*.19+.055,y+.818,y+1.128,.317,coal);
    const a=(s-2)*.5+1.92,b=sign*a,w=min(1.6,a-2.226),h=head-1.157;
    panel(b-w-.123,b+w+.123,h-.124,head,.092,tint(wash,.63));
    panel(b-w,b+w,h,head-.098,.157,trim);
    panel(b-w+.081,b+w-.081,h+.08,head-.183,.207,glass);
    for(const j of [-1,1])panel(b+w*j/3-.041,b+w*j/3+.041,h+.066,head-.155,.267,trim);
    panel(b-w,b+w,head-.487,head-.428,.265,trim);
    panel(b-w-.166,b+w+.166,h-.14,h-.031,.302,paint);
    const post=sign*(s-.245);
    panel(post-.092,post+.092,base,eave-.03,.168,frame);
    // Inclined stays under the projecting edge.
    const brace=sign*2.03;
    quad(detail,[side(s+brace-.08,head-.452,.044),side(s+brace+.08,head-.452,.044),
      side(s+brace+.08,head-.136,1.105),side(s+brace-.08,head-.136,1.105)],nx*.299,-.954,nz*.299,slate,7000);
  }
  const P=(u,h,d)=>side(s+u,head+h,d);
  for(const sign of [-1,1]){
    const t=2.36*sign;
    quad(detail,[P(t,.178,.018),P(t,.032,1.19),P(t,-.128,1.19),P(t,.047,.018)],
      tx*sign,0,tz*sign,trim,7000);
  }
  quad(detail,[P(-2.36,.178,.018),P(2.36,.178,.018),P(2.36,.032,1.19),P(-2.36,.032,1.19)],
    nx*.124,.992,nz*.124,sheet,7000);
  panel(-2.36,2.36,head-.129,head+.033,1.19,trim);
  panel(-2.36,2.36,head-.164,head-.122,1.199,paint);
  quad(detail,[P(-2.36,.047,.018),P(2.36,.047,.018),P(2.36,-.128,1.19),P(-2.36,-.128,1.19)],
    -nx*.148,-.989,-nz*.148,tint(sheet,.48),7000);
}

// Low gabled service sheds. The vents sit level with the eaves, but
// the door threshold follows the ground at the end of the building.
// Faces share the worker's detail batch and disappear at the middle LOD.
const wash=linear([.88,.87,.83]), blush=linear([.894,.749,.682]);
const peacock=linear([.18,.395,.476]), recess=linear([.103,.172,.191]);
function shedWall(detail,face,side,quad,height,front,len,base,eave,tx,tz,nx,nz,edge,joinery,before,after){
  const patch=(l,r,a,b,d,c)=>face(detail,l,r,a,b,d,c,7000);
  // Intersect the two offset runs at the corner. With pieced walls a
  // butt joint otherwise leaves a strip of bare concrete at each turn.
  patch(before*.033,len+after*.033,eave-.31,eave,.033,tint(wash,.56));
  patch(before*.058,len+after*.058,eave-.17,eave,.058,joinery);
  // The plinth follows the grade. Limit the gap between samples on a
  // long downhill wall, leaving the transoms level above it.
  const step=min(10,Math.ceil(len/8)),d=.043;
  function foot(s){
    const [x,,z]=side(s,0,d);
    return side(s,min(eave-1.51,height(x,z)+.47),d);
  }
  let start=before*d,A=foot(start);
  for(let i=1;i<=step;i++){
    const end=i===step?len+after*d:len*i/step,B=foot(end);
    quad(detail,[side(start,base,d),side(end,base,d),B,A],nx,0,nz,slate,7000);
    start=end;A=B;
  }
  if(len<2) return;
  const l=.23, r=len-l;
  patch(before*.079,l,base,eave-.17,.079,edge);
  patch(r,len+after*.079,base,eave-.17,.079,edge);
  if(front){
    const sill=eave-1.29;
    patch(l,r,sill-.18,sill,.065,edge);
    const bays=min(12,max(1,round(len/5.8))), step=len/bays;
    for(let i=0;i<bays;i++){
      const s=(i+.5)*step,w=min(.66,step*.24);
      // A dark inset and a splayed, sunlit outer reveal. Offset the
      // sash enough to survive packing at the eastern edge of the map.
      const a=s-w,b=s+w,y=sill+.035,Y=eave-.39;
      patch(a,b,y,Y,.038,recess);
      patch(s-.041,s+.041,y,Y,.096,joinery);
      patch(a,b,Y-.288,Y-.21,.097,joinery);
      quad(detail,[side(a,y,.029),side(b,y,.029),side(b+.084,y-.04,.144),
        side(a-.084,y-.04,.144)],nx*.34,.94,nz*.34,wash);
      for(const sign of [-1,1]){
        const x=s+sign*w,u=x+sign*.084;
        quad(detail,[side(x,y,.029),side(x,Y,.029),side(u,Y+.035,.144),side(u,y-.04,.144)],
          nx*.59-sign*tx*.805,0,nz*.59-sign*tz*.805,sign===1?wash:tint(wash,.55));
      }
    }
    return;
  }
  if(len<3.2)return;
  const s=len*.5,[x,,z]=side(s,0),y=height(x,z);
  const Y=min(eave-.39,y+2.18);
  if(Y-y<1.6)return;
  // Recessed blue door, raised plaster surround and surface bolt.
  for(const sign of [-1,1]){
    const a=s+.89*sign,b=s+.69*sign;
    patch(min(a,b),max(a,b),base,Y,.257,edge);
    for(const [l,z,j,c] of [[a,.041,sign,edge],[b,.09,-sign,tint(wash,.63)]]){
      quad(detail,[side(l,base,z),side(l,base,.257),side(l,Y,.257),side(l,Y,z)],tx*j,0,tz*j,c,7000);
    }
  }
  patch(s-.89,s+.89,Y,Y+.19,.257,edge);
  for(const [h,up] of [[Y,-1],[Y+.19,1]]){
    const w=up<0?.69:.89;
    quad(detail,[side(s-w,h,.025),side(s+w,h,.025),side(s+w,h,.257),side(s-w,h,.257)],0,up,0,edge,7000);
  }
  patch(s-.69,s+.69,base,Y,.125,recess);
  patch(s-.615,s+.615,y+.03,Y-.062,.175,joinery);
  for(const h of [.25,.74])patch(s-.61,s-.35,y+h*(Y-y),y+h*(Y-y)+.07,.244,coal);
  patch(s+.18,s+.65,y+.93,y+1.016,.246,coal);
  patch(s+.32,s+.395,y+.794,y+.973,.286,slate);
  patch(s+.306,s+.441,y+.768,y+.882,.315,coal);
}


// In a few sunny bays a small trough sits on a wider portion of the
// coping. Its four sloping sides, soil and six folded leaves cost the
// same as nine quads, including the shelf. Pick colour independently
// of the stair paint. 5000 opts out of automatic wall finishes.
const plants=[[.25,.31,.19],[.44,.51,.24],[.21,.38,.29]].map(linear);
function flowerBox(mesh,side,quad,tx,tz,nx,nz,D,x,y,f){
  const p=(s,h,d)=>side(x+s,y+h,D-d);
  const pot=f<.48 ? brick : slate;
  quad(mesh,[p(-.4,0,0),p(.4,0,0),p(.4,0,.32),p(-.4,0,.32)],0,1,0,trim,5000);
  for(const t of [-1,1]){
    const e=t<0?.282:.038;
    quad(mesh,[p(-.315,0,e-.03*t),p(.315,0,e-.03*t),p(.36,.215,e),p(-.36,.215,e)],
      t*nx,-.138,t*nz,t<0?tint(pot,.7):pot,5000);
    quad(mesh,[p(.315*t,0,.068),p(.315*t,0,.252),p(.36*t,.215,.282),p(.36*t,.215,.038)],
      t*tx,-.205,t*tz,tint(pot,.84),5000);
  }
  quad(mesh,[p(-.36,.215,.038),p(.36,.215,.038),p(.36,.215,.282),p(-.36,.215,.282)],0,1,0,coal,5000);
  // Each pair of pointed leaves shares its base. Three pairs use
  // twelve vertices, the same as three ordinary quads.
  for(let j=0;j<3;j++){
    const a=(j-1)*.23;
    const v=(s,h,d,c)=>mesh.v(...p(a+s,h,d),nx,0,nz,c,5000);
    const l=v(-.104,.204,.21,plants[0]),r=v(.089,.204,.137,plants[0]);
    mesh.t(l,r,v(-.19,.42+.05*j,.035,plants[2]));
    mesh.t(l,r,v(.135,.53-.051*j,.24,plants[1]));
  }
}

// A short cloth wraps the cap. Four folds fan out towards a slack edge.
// Use the remaining allowance for a woven border on taller galleries.
const cloth=[linear([.49,.61,.69]),lime,linear([.61,.34,.27]),linear([.45,.58,.51])];
function airing(mesh,side,quad,nx,nz,D,x,y,f,spare){
  const c=cloth[floor(f*4)],w=.43+.14*f;
  const p=(s,h,d)=>side(x+s,y+h,D+d);
  const a=p(-w,.01,-.21),b=p(w,.01,-.21);
  quad(mesh,[p(-w,.037,.076),p(w,.037,.076),b,a],0,1,0,c,5000);
  quad(mesh,[a,b,p(w,-.31,-.227),p(-w,-.25,-.227)],-nx,0,-nz,tint(c,.65),5000);
  // Two rows of five vertices cost less than separate quads and let
  // the projected folds change shade continuously along their length.
  const column=(s,u,h,d,t)=>{
    const add=(q,color)=>mesh.v(...q,nx,0,nz,color,5000);
    const top=add(p(s*w,.037,.076),tint(c,.94+.11*t));
    const low=add(p(u*w,h,d),tint(c,t));
    if(spare<10)return [top,low];
    const edge=tint(trim,.96*t);
    return [top,low,add(p(u*w,h,d),edge),add(p(u*w,h-.052,d),edge)];
  };
  const cols=[column(-1,-.94,-.564,.069,.85),column(-.61,-.51,-.59,.153,1.19),
    column(-.23,-.16,-.548,.071,.54),column(.25,.32,-.616,.168,1.12),
    column(1,.96,-.489,.087,.73)];
  for(let j=1;j<cols.length;j++){
    const a=cols[j-1],b=cols[j];
    mesh.q(a[0],b[0],b[1],a[1]);
    if(spare>=10)mesh.q(a[2],b[2],b[3],a[3]);
  }
}
// Individual household modules, not a building-wide array. Two small
// triangular brackets carry the return edge against the sill or parapet.
function sillPanel(detail,side,quad,tx,tz,nx,nz,D,x,y,f,g){
  const w=.502+.198*f,drop=.566+.151*g,reach=.379+.203*f;
  const l=hypot(drop,reach),a=drop/l,b=reach/l;
  const p=(u,t,h=0)=>side(x+u,y+.069-t*drop+h,D-.038+t*reach);
  const front=(u,v,r,s,c)=>quad(detail,[p(u,r),p(v,r),p(v,s),p(u,s)],
    nx*a,b,nz*a,c,7000);
  // At the eastern limit one Float32 step in x is 31.25 mm. Leave
  // at least that much after projecting the rim and centre rail.
  const seam=max(.042,.032/nz),k=w-seam,c=.052;
  const frameTop=tint(zinc,.81+.13*g),wire=tint(foil,.66);
  for(const j of [-1,1]){
    const e=w*j;
    front(k*j,e,0,1,frameTop);
    quad(detail,[p(e,0),p(e,1),p(e,1,-.065),p(e,0,-.065)],
      tx*j,0,tz*j,frame,7000);
    const u=(w-.089)*j;
    quad(detail,[p(u,0,-.067),p(u,.896,-.065),p(u,0,-drop*.897)],
      tx*j,0,tz*j,slate,7000);
    // Keep the bus bars in the same plane as the silicon. Decals can
    // disappear into the frame as world coordinates round to Float32.
    for(let r=0;r<4;r++){
      const t=c+r*(1-2*c)/4,end=c+(r+1)*(1-2*c)/4;
      const tone=tint(cell,(j<0?.932:1.056)*(.53+.37*f+.18*(3-r)));
      const top=r?t+.021:t;
      front(.5*seam*j,k*j,top,end,tone);
      if(r)front(.5*seam*j,k*j,t,top,wire);
    }
  }
  front(-k,k,0,c,frameTop);
  front(-k,k,1-c,1,frameTop);
  front(-.5*seam,.5*seam,c,1-c,wire);
  quad(detail,[p(-w,1),p(w,1),p(w,1,-.065),p(-w,1,-.065)],
    nx,0,nz,frame,7000);
  quad(detail,[p(-w,0,-.065),p(w,0,-.065),p(w,1,-.065),p(-w,1,-.065)],
    -nx*a,-b,-nz*a,tint(frame,.66),7000);
}

// Concrete galleries seen in Hamhung, Chongjin, Nampo and Kaesong.
// Join the cheeks vertically through the decks. The divisions land on
// whole sash bays, keeping the original stair windows and their lights.
// Four faces per floor leave three for each full-height screen and nine
// for both ends and the canopy, within the old seven faces per floor.
function gallery(detail,side,face,quad,tx,tz,nx,nz,a,b,D,feet,floorH,rows,eave,slot,panel,frame,g,f,sillAt){
  const levels=rows-1,depth=D-.094;
  const first=feet+floorH,top=eave-.18,w=.16,A=a+w,B=b-w;
  const shade=tint(frame,.69),bottom=tint(panel,.63),upper=tint(panel,1.11);
  const cheek=(x,y,Y,d,sign,color)=>quad(detail,[
    side(x,y,.01),side(x,y,d),side(x,Y,d),side(x,Y,.01)
  ],tx*sign,0,tz*sign,color);
  const slab=(l,r,y,up,c)=>quad(detail,[
    side(l,y,.01),side(l,y,D),side(r,y,D),side(r,y,.01)
  ],0,up,0,c);
  // Wrap the outside of the first slab and the upper cornice.
  for(const s of [-1,1]){
    const outer=s<0?a:b,inner=s<0?A:B;
    cheek(outer,first-.13,eave,D,s,frame);
    cheek(inner,first+.035,top,D,-s,shade);
    face(detail,min(outer,inner),max(outer,inner),first-.13,eave,D,frame);
  }
  slab(A,B,top,-1,shade);
  slab(a,b,eave,1,frame);
  face(detail,A,B,top,eave,D,frame);

  const start=round(a/slot),bays=round(b/slot)-start;
  const groups=min(levels-2,max(1,round(bays/(g<.36?2:3))));
  // Only spend spare faces after the architectural pieces fit. Keep
  // the ornaments in the centre of a bay clear of the dividing walls.
  const spare=3*(levels-2-groups);
  if(spare>=6 && bays>0){
    const x=(start+floor(f*bays)+.5)*slot;
    const y=first+floor(g*levels)*floorH+.82;
    if(sillAt&&spare>=9)sillPanel(detail,side,quad,tx,tz,nx,nz,D,sillAt,y,f,g);
    else if(spare>=9 && g<.62)flowerBox(detail,side,quad,tx,tz,nx,nz,D,x,y,f);
    else airing(detail,side,quad,nx,nz,D,x,y,f,spare);
  }
  for(let i=1;i<groups;i++){
    const x=(start+round(i*bays/groups))*slot;
    cheek(x-.068,first+.035,top,depth,-1,shade);
    cheek(x+.068,first+.035,top,depth,1,shade);
    face(detail,x-.068,x+.068,first+.035,top,depth,frame);
  }

  for(let r=1;r<rows;r++){
    const y=feet+r*floorH;
    if(r===1)slab(a,b,y-.13,-1,shade);
    else slab(A,B,y-.13,-1,shade);
    slab(A,B,y+.035,1,frame);
    // The damp lower edge of each parapet darkens toward the slab.
    // Suppress finish selection here. The darker edge is a continuous
    // gradient, so treating it as a facade code makes the finish flicker.
    const corner=(x,h,c)=>detail.v(...side(x,h,D),nx,0,nz,c,5000);
    detail.q(corner(A,y-.13,bottom),corner(B,y-.13,bottom),
      corner(B,y+.735,upper),corner(A,y+.735,upper));
    face(detail,A,B,y+.735,y+.82,D,frame);
  }
}

// A folded sheet with two closed ends, instead of the five flat faces
// of a heavy beam. Sink the two hems into the actual roof slope.
// Tall metal flues seen on low sheet-roof houses. The two side
// plates carry the rain cap. The rectangular vents are open through
// the shaft, with blackened inside faces visible from the street.
function stovepipe(detail,at,ax,az,u,v,roof,pitch,top,f,g) {
  const foot=roof-.26,rim=top+1.19+f*.59,slot=rim-.196-.102*g;
  const w=.124+.032*f,d=.143+.026*g;
  const rust=tint(f<.46?brick:slate,.49+.66*g),soot=tint(coal,.64);
  const pin=(i,j,h,nx,nz,c)=>detail.v(...at(u+i*w,h,v+j*d),nx,0,nz,c);
  for(const s of [-1,1]){
    const nx=ax*s,nz=az*s,side=tint(rust,s<0?.78:1.15);
    detail.q(pin(s,-1,foot,nx,nz,side),pin(s,1,foot,nx,nz,rust),
      pin(s,1,rim,nx,nz,coal),pin(s,-1,rim,nx,nz,side));
    detail.q(pin(s,-1,slot,-nx,-nz,soot),pin(s,1,slot,-nx,-nz,soot),
      pin(s,1,rim,-nx,-nz,coal),pin(s,-1,rim,-nx,-nz,coal));
    detail.q(pin(-1,s,foot,-nz,nx,rust),pin(1,s,foot,-nz,nx,side),
      pin(1,s,slot,-nz,nx,coal),pin(-1,s,slot,-nz,nx,soot));
  }
  const ash=(i,j)=>detail.v(...at(u+i*w,slot,v+j*d),0,1,0,soot);
  detail.q(ash(-1,-1),ash(1,-1),ash(1,1),ash(-1,1));
  // The folded foot follows the roof pitch. Sink both edges slightly
  // into their neighbours so rounding cannot leave a line of daylight.
  const skirt=[],neck=[],lower=[],upper=[],lid=[],under=[];
  const sheet=tint(slate,.86+.33*g);
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const x=i*ax-j*az,z=i*az+j*ax;
    const a=i*(w+.15),b=j*(d+.15);
    skirt.push(detail.v(...at(u+a,roof+pitch*b-.087,v+b),x*.5,.707107,z*.5,slate));
    neck.push(detail.v(...at(u+i*(w-.046),roof+.36,v+j*(d-.046)),x*.5,.707107,z*.5,sheet));
    const cap=h=>at(u+i*(w+.084),h,v+j*(d+.084));
    lower.push(detail.v(...cap(rim),x*.707107,0,z*.707107,coal));
    upper.push(detail.v(...cap(rim+.062),x*.707107,0,z*.707107,slate));
    lid.push(detail.v(...cap(rim+.062),0,1,0,coal));
    under.push(detail.v(...cap(rim),0,-1,0,soot));
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    detail.q(skirt[i],skirt[j],neck[j],neck[i]);
    detail.q(lower[i],lower[j],upper[j],upper[i]);
  }
  detail.q(...lid);
  detail.q(...under);
}

// A short TV mast, two stays and a horizontal three-element aerial.
// Split off the end normals. Round the centre before adding the radius so
// parallel arms stay visible near the north edge of the Float32 grid.
function aerial(detail,at,span,top,f) {
  const u=-span*.58,peak=top+2.07+.79*f;
  const mast=at(u,peak,0),far=abs(mast[2])>=524288;
  const rod=(a,b,r,c)=>{
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=hypot(x,z),l=hypot(h,y);
    const i=h?z/h:1,j=h?-x/h:0, A=[],B=[],ends=[[],[]];
    for(let k=0;k<3;k++){
      const p=cos(k*2*PI/3),q=sin(k*2*PI/3);
      const nx=p*i+q*y*j/l,ny=q*h/l,nz=p*j-q*y*i/l;
      const pin=(v,e,s)=>{
        const X=fround(v[0]+nx*r),Y=fround(v[1]+ny*r),Z=fround(v[2]+nz*r);
        // Rounding can tip the tiny end facets enough to reverse
        // winding if they reuse the radial normals along the tube.
        ends[e].push(detail.v(X,Y,Z,s*x/l,s*y/l,s*z/l,c));
        return detail.v(X,Y,Z,nx,ny,nz,c);
      };
      A.push(pin(a,0,-1));B.push(pin(b,1,1));
    }
    for(let i=0;i<3;i++){
      const j=(i+1)%3;
      detail.q(A[i],A[j],B[j],B[i]);
    }
    for(const cap of ends) detail.t(...cap);
  };
  const r=far?.051:.036;
  rod(at(u,top-.16,0),mast,r*1.57,coal);
  for(const s of [-1,1])rod(at(u+s*.68,top-.03,0),at(u,top+.84,0),r,slate);
  const boom=peak-.026;
  rod(at(u-.79,boom,0),at(u+.81,boom,0),r,coal);
  for(const j of [-1,0,1]){
    const s=u+j*.67,l=.954-.16*j;
    rod(at(s,peak,-l),at(s,peak,l),r,slate);
  }
}

// A plaster ridge with turned-up ends and four diagonal folds.
// The outer margins sink into the roof. Sharing each crease vertex
// keeps the rounded edges joined at the precision of the world grid.
function hipCovers(detail,at,ax,az,span,inset,run,end,top,rise,color){
  const w=.22,flank=.037,fold=(.081+flank)/w,turn=w*inset/run;
  const pitch=rise/run,steep=rise/inset;
  const shoulder=span-.422,low=top-pitch*w-flank,y=top-rise*end;
  const shade=tint(color,.714);
  function pin(x,h,z,u=0,v=0,c=color){
    const l=hypot(u,1,v);
    return detail.v(...at(x,h,z),(u*ax-v*az)/l,1/l,(u*az+v*ax)/l,c,5000);
  }
  const ridge=x=>[pin(x,low,-w,0,-pitch-fold),pin(x,top+.081,0),
    pin(x,low,w,0,pitch+fold)];
  const west=ridge(-shoulder),east=ridge(shoulder);
  for(const i of [0,2])detail.q(west[1],east[1],east[i],west[i]);
  for(const u of [-1,1]){
    const m=u*(span+end*inset),h=u*(span+turn),endRidge=u<0?west:east;
    const tip=pin(u*span,top+.218,0),joint=pin(h,low,0,u*(steep+fold*run/inset));
    for(const v of [-1,1]){
      const bend=pin(h,top-pitch*w+.081,v*w,u*steep*.5,v*pitch*.5);
      const root=pin(h-u*w,low,v*w,-u*fold,v*(pitch+fold*inset/run));
      detail.q(endRidge[1],tip,root,endRidge[1+v]);
      detail.t(tip,bend,root);
      detail.t(tip,bend,joint);
      const z=run*end*v;
      const corner=pin(m,y+.081,z,u*steep*.5,v*pitch*.5);
      const left=pin(m-u*w,y-flank,z,-u*fold,v*(pitch+fold*inset/run));
      const right=pin(m,y-flank,z-v*w,u*(steep+fold*run/inset),-v*fold);
      detail.q(bend,corner,left,root);
      detail.q(bend,corner,right,joint);
      const toe=pin(m+u*.067,y-.083,z+v*.067,u*.86,v*.86,shade);
      detail.t(left,corner,toe);
      detail.t(right,corner,toe);
    }
  }
}

function flashing(detail,quad,at,ax,az,w,top,pitch,color){
  const low=top-pitch*.175-.018;
  const slope=(top+.068-low)/.175, l=hypot(slope,1);
  const peak=u=>at(u,top+.068,0),edge=(u,s)=>at(u,low,s*.175);
  for(const s of [-1,1]){
    quad(detail,[peak(-w),peak(w),edge(w,s),edge(-w,s)],-s*az*slope/l,1/l,s*ax*slope/l,color);
    quad(detail,[peak(s*w),edge(s*w,1),edge(s*w,-1)],ax*s,0,az*s,color);
  }
}

const cell=linear([.225,.335,.471]), glass=linear([.135,.175,.283]);
const foil=linear([.54,.618,.722]);
const oxblood=linear([.605,.189,.185]), zinc=linear([.82,.845,.854]);
// Two different fittings on the sunny pitch. The lower edge of the
// small electrical panel sits just above the eave. A water heater
// stands up near the ridge, with a separate tank and a rear stay.
function collector(detail,quad,at,ax,az,u,run,top,pitch,f,g,heater){
  const width=heater ? .80 : .35+.16*f;
  const start=heater ? .48 : run-1.27-.21*g;
  const length=heater ? 1.54 : 1.08+.17*f;
  const toe=start+length, foot=top-pitch*toe+.088;
  const slope=heater ? .956 : pitch+.054+.08*g;
  const back=foot+length*slope, l=hypot(1,slope);
  const rail=heater ? oxblood : zinc;
  const p=(x,d,h=0)=>at(u+x,back-slope*d+h,start+d);
  const skin=(a,b,c,d,color)=>quad(detail,[a,b,c,d],-az*slope/l,1/l,ax*slope/l,color,7000);
  for(const s of [-1,1]){
    const w=s*width;
    skin(p(w,0),p(w,length),p(w-s*.049,length),p(w-s*.049,0),rail);
    const end=heater ? -.109 : -.084;
    quad(detail,[p(w,0),p(w,length),p(w,length,end),p(w,0,end)],s*ax,0,s*az,rail,7000);
    if(heater){
      const edge=top-pitch*start-.05;
      const a=w*.91,b=a-s*.08;
      quad(detail,[p(a,0),p(b,0),at(u+b,edge,start),at(u+a,edge,start)],az,0,-ax,rail,7000);
      quad(detail,[p(a,0),p(a,.136),at(u+a,edge,start+.136),at(u+a,edge,start)],s*ax,0,s*az,rail,7000);
      quad(detail,[p(b,.136),p(b,0),at(u+b,edge,start),at(u+b,edge,start+.136)],-s*ax,0,-s*az,rail,7000);
      quad(detail,[p(a,.7,-.078),p(a,.84,-.078),at(u+a,edge+.094,start+.13),at(u+a,edge+.221,start+.13)],s*ax,0,s*az,rail,7000);
    }else{
      // Side brackets reach the pitched sheet even on steep roofs.
      const bottom=d=>at(u+w,top-pitch*(start+d)-.045,start+d);
      quad(detail,[p(w,0,-.08),p(w,length,-.08),bottom(length),bottom(0)],s*ax,0,s*az,coal,7000);
    }
  }
  quad(detail,[p(-width,length),p(width,length),p(width,length,-.15),p(-width,length,-.15)],-az,0,ax,rail,7000);
  quad(detail,[p(-width,0),p(width,0),p(width,0,-.093),p(-width,0,-.093)],az,0,-ax,slate,7000);
  const w=width-.049;
  skin(p(-w,length-.075),p(w,length-.075),p(w,length),p(-w,length),rail);
  skin(p(-w,0),p(w,0),p(w,.075),p(-w,.075),rail);
  if(!heater){
    // Thin conductors join six dark cells. Lay them between the cells
    // to avoid overlapping faces after rounding world coordinates.
    const mark=i=>.075+i*(length-.15)/6;
    for(let i=0;i<6;i++){
      const a=mark(i),b=mark(i+1)-(i===5?0:.015);
      const tone=tint(cell,(i%2?.962:1.066)*(.85+.49*g));
      skin(p(-w,a),p(w,a),p(w,b),p(-w,b),tone);
      if(i<5)skin(p(-w,b),p(w,b),p(w,mark(i+1)),p(-w,mark(i+1)),foil);
    }
    return;
  }
  quad(detail,[p(-width,0,-.088),p(width,0,-.088),p(width,length,-.088),p(-width,length,-.088)],
    az*slope/l,-1/l,-ax*slope/l,slate,7000);
  // Alternating crests share vertices along the run of vacuum tubes.
  let a,b;
  for(let i=0;i<=24;i++){
    const x=w*(i/12-1), h=i%2?.033:-.014;
    const color=i%2?slate:glass;
    const point=d=>detail.v(...p(x,d,h),-az*slope/l,1/l,ax*slope/l,color,7000);
    const c=point(.075),d=point(length-.075);
    if(i)detail.q(a,b,d,c);
    a=c;b=d;
  }
  const side=[];
  for(const s of [-1,1]){
    const rim=[],end=[];
    for(let i=0;i<10;i++){
      const y=cos(i*PI/5),z=sin(i*PI/5);
      const v=at(u+s*.882,back+.109+.216*y,start+.216*z);
      rim.push(detail.v(...v,-az*z,y,ax*z,zinc,7000));
      end.push(detail.v(...v,s*ax,0,s*az,oxblood,7000));
      if(i>1)detail.t(end[0],end[i-1],end[i]);
    }
    side.push(rim);
  }
  for(let i=0;i<10;i++){
    const j=(i+1)%10;
    detail.q(side[0][i],side[1][i],side[1][j],side[0][j]);
  }
}

// Keep the wood short enough to fit under the eaves. Only the top
// row needs the full bark. The stakes close the ends of the stack.
const bark=linear([.392,.315,.24]),split=linear([.751,.599,.433]);
const seasoned=linear([.56,.459,.363]),deep=linear([.251,.202,.166]);

// Earthen storage jars at the gable end. Round the centre first so
// the small mouths keep their shape even near the far northern edge.
// Share each level of the curve between the sides and the raised rims.
const ochre=linear([.53,.336,.249]),ironGlaze=linear([.345,.313,.29]);
const riceStraw=linear([.737,.605,.413]);
function jars(detail,side,height,len,seed,f,g){
  const x=len*(.32+g*.36);
  const locate=(u,d)=>{
    const [a,,b]=side(u,0,d);
    const left=height(a-.152,b-.139),right=height(a+.152,b+.139);
    const near=height(a+.149,b-.149),far=height(a-.149,b+.149);
    const top=max(left,right,near,far),low=min(left,right,near,far);
    return [a,b,low,top-low];
  };
  // Clear the raised plinth and timber strips at coarse map precision.
  const one=locate(x,.305),two=locate(x+.493,.272);
  if(one[3]>.09)return;
  const pair=(seed&1)===0&&two[3]<=.09&&abs(one[2]-two[2])<=.106;
  const [wx,,wz]=side(x,0);
  function turn([a,b,y],w,h,clay,cover){
    const shade=tint(clay,.88+f*.35),lip=tint(clay,.445);
    const lid=cover?riceStraw:tint(ironGlaze,1.083);
    let last;
    function ring(t,r,ny,colour){
      const first=detail.p.length/3,radial=Math.sqrt(1-ny*ny);
      for(let i=0;i<10;i++){
        const theta=i*PI/5,dx=cos(theta),dz=sin(theta);
        const shadow=1+min(0,((one[0]-wx)*dx+(one[1]-wz)*dz)*1.42);
        const streak=cover&&t>.91?(i%2?1.095:.772):(i%3?1.046:.886);
        detail.v(fround(a+w*r*dx),fround(y+t*h),fround(b+w*r*dz),
          dx*radial,ny,dz*radial,tint(colour,shadow*streak),7000);
      }
      if(last!=null)for(let i=0;i<10;i++){
        const j=(i+1)%10;
        detail.q(last+i,first+i,first+j,last+j);
      }
      last=first;
    }
    ring(-.084,.589,-.433,lip);
    ring(.101,.655,-.34,tint(shade,.531));
    ring(.319,.919,-.21,shade);
    ring(.521,1,.018,tint(shade,1.395));
    ring(.556,1,.041,tint(shade,.437));
    ring(.592,.997,.096,tint(shade,1.454));
    ring(.734,.906,.414,tint(shade,1.429));
    ring(.862,.712,.471,tint(clay,.784));
    ring(.897,.635,.041,lip);
    ring(.918,cover?.886:.788,.084,tint(lid,.598));
    ring(.963,cover?.832:.799,.212,lid);
    ring(.992,cover?.738:.691,.917,tint(lid,1.442));
    const centre=detail.v(a,y+h*1.02,b,0,1,0,tint(lid,1.176),7000);
    for(let j=0;j<10;j++)detail.t(last+j,centre,last+(j+1)%10);
  }
  turn(one,.198,.503+f*.034,seed&4?ochre:ironGlaze,!!(seed&8));
  if(pair)turn(two,.164,.403+g*.042,seed&4?ironGlaze:ochre,!(seed&8));
}

function firewood(detail,side,quad,tx,tz,nx,nz,height,len,plain,seed,tiled,feet){
  const toss=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const count=5+floor(3*toss()),layers=plain ? 3+floor(toss()*2):3;
  const pitch=.183+.039*toss(),r=pitch*.5;
  const w=r*count,x=(len-2*w-1)*toss()+w+.5;
  const sample=u=>{
    const [a,,b]=side(u,0,.26);
    return height(a,b);
  };
  const left=sample(x-w),right=sample(x+w),high=max(left,right);
  const top=high+.027,apex=top+(layers-.22)*pitch*.834;
  if(abs(left-right)>.14||!plain&&apex>feet+.551)return;
  const reach=tiled ? .269 : .23,lo=min(left,right)-.077;
  // Through the gaps there is shadow, even in full sun.
  quad(detail,[side(x-w,lo,reach),side(x+w,lo,reach),side(x+w,apex,reach),side(x-w,apex,reach)],
    nx,0,nz,deep,7000);
  quad(detail,[side(x-w,apex,.041),side(x+w,apex,.041),side(x+w,apex,reach),side(x-w,apex,reach)],
    0,1,0,bark,7000);
  for(let j=0;j<layers;j++){
    const h=top+(j*.836+.47)*pitch;
    for(let m=0;m<count-j%2;m++){
      const u=x-w+(m*2+1+j%2+.263*toss()-.131)*r;
      const y=h+r*(.237*toss()-.118),a=r*(.935+.208*toss());
      const color=tint(toss()<.4?seasoned:split,.368+.828*toss());
      const d=reach+.04+.057*toss(),s=.786*toss()-.393;
      const pt=(p,q,l=d)=>side(u+a*(p-s*q),y+a*(q+s*p),l);
      const up=.651+.273*toss(),t=.193+.373*toss();
      const A=pt(-.98,.268),B=pt(-.552,-.755),C=pt(.573,-.749);
      const D=pt(.879,.321),E=pt(-t+.28,up);
      const cut=[A,B,C,D,E].map((p,i)=>{
        const slope=i===1||i===2;
        const k=slope ? .754:1;
        return detail.v(...p,nx*k,slope?-.657:0,nz*k,
          tint(color,i===4 ? 1.28:i===1 ? .467:1),7000);
      });
      detail.q(cut[0],cut[1],cut[2],cut[3]);
      detail.t(cut[0],cut[3],cut[4]);
      // A narrow bevel under the lower edge separates adjacent rows.
      const chip=detail.v(...pt(.194,-.982,reach-.013),nx*.81,-.586,nz*.81,bark,7000);
      detail.t(cut[1],cut[2],chip);
      if(j===layers-1){
        const log=tint(seasoned,.386+.768*toss()),peak=pt(-t+.28,up,.041);
        quad(detail,[E,A,pt(-.98,.268,.041),peak],-tx*.442,.897,-tz*.442,log,7000);
        quad(detail,[D,E,peak,pt(.879,.321,.041)],tx*.49,.872,tz*.49,tint(log,.73),7000);
      }
    }
  }
  if(plain||apex<feet+.486){
    // One or two long pieces cap the pile across the short logs.
    const n=plain&&toss()>.4 ? 2:1;
    for(let i=0;i<n;i++){
      const a=x-w+.068+.139*toss(),b=x+w-.075-.182*toss();
      const z=i ? .108:.223,y=apex+.035+.014*i,q=.043*toss()-.019;
      const A=side(a,y-.056,z),B=side(b,y-.076,z+q);
      const C=side(a,y+.022,z+.064),D=side(b,y+.032,z+.064+q);
      const E=side(a,y+.077,z-.002),F=side(b,y+.065,z-.004+q);
      const G=side(a,y+.014,z-.064),H=side(b,y-.022,z-.064+q);
      quad(detail,[A,B,D,C],nx*.91,-.414,nz*.91,bark,7000);
      quad(detail,[C,D,F,E],nx*.537,.844,nz*.537,seasoned,7000);
      quad(detail,[E,F,H,G],-nx*.883,.47,-nz*.883,bark,7000);
      quad(detail,[A,C,E,G],-tx,0,-tz,split,7000);
      quad(detail,[B,D,F,H],tx,0,tz,seasoned,7000);
    }
  }
  for(const sign of [-1,1]){
    const u=x+sign*w,v=u+.034*sign,t=apex+.121+.125*toss();
    const q=reach+.092;
    quad(detail,[side(u-.055,lo,q),side(u+.055,lo,q),side(v+.05,t,q),side(v-.05,t,q)],
      nx,0,nz,tint(seasoned,.76),7000);
    const a=u+sign*.055,b=v+sign*.05;
    quad(detail,[side(a,lo,.04),side(a,lo,q),side(b,t,q),side(b,t,.04)],tx*sign,0,tz*sign,bark,7000);
    const A=v-sign*.05,B=u-sign*.055;
    quad(detail,[side(B,lo,.04),side(B,lo,q),side(A,t,q),side(A,t,.04)],-tx*sign,0,-tz*sign,deep,7000);
    quad(detail,[side(v-.05,t,.04),side(v+.05,t,.04),side(v+.05,t,q),side(v-.05,t,q)],0,1,0,split,7000);
  }
}

// A small gable over a pair of glazed panels, after houses in the
// Wonsan countryside. Both slopes end inside the main roof. Close
// the underside all the way to the wall for a view from the step.
const brass=linear([.694,.588,.431]);
const indigo=linear([.125,.372,.473]),reed=linear([.249,.439,.414]);
function porch(detail,quad,side,face,s,y,H,w,eave,run,tx,tz,nx,nz,wash,tile,paint){
  const r=w+.447,base=eave-.137,rise=r*.426,tip=base+rise;
  const d=.932,back=.027;
  // Float32 steps in the far north can be 6.25 cm on the z axis.
  // Leave more depth than one step between the front panels.
  const gap=abs(side(s,y)[2])>=524285?.092:.059;
  const leaf=.067+gap;
  H=min(eave-y-.211,H+max(0,eave-y-2.71)*.246);
  const point=(j,h,t)=>side(s+j*r,h,t);
  const middle=point(0,tip,d),ridge=point(0,tip,-run*.736);
  const peak=detail.v(...middle,0,1,0,tile,5000);
  const spine=detail.v(...ridge,0,1,0,tile,5000);
  const length=hypot(r,rise);
  for(const sign of [-1,1]){
    const slope=sign*rise/length;
    const edge=z=>detail.v(...point(sign,base,z),slope*tx,r/length,slope*tz,tile,5000);
    detail.q(peak,edge(d),edge(back),spine);
    const m=s+sign*.056,n=s+sign*(w-.094);
    face(detail,min(m,n),max(m,n),y+H*.612,y+H-.11,leaf+gap,
      sign>0?recess:tint(slate,.497),5000);
  }
  quad(detail,[point(-1,base,d),point(1,base,d),point(1,base,back),point(-1,base,back)],
    0,-1,0,tint(paint,.597));
  quad(detail,[point(-1,base,d),point(1,base,d),middle],nx,0,nz,paint,5000);
  quad(detail,[point(-.694,base+.021,d+gap),point(.694,base+.021,d+gap),
    point(0,tip-.118,d+gap)],nx,0,nz,tint(wash,.924),5000);
  face(detail,s-w,s+w,y-.036,y+H,leaf,paint);
  const a=s-w+.091,b=a+.047+gap,dark=tint(brass,.467);
  const grip=(x,h,c)=>detail.v(...side(x,y+h,leaf+gap+.014),nx,0,nz,c,5000);
  detail.q(grip(a,.804,dark),grip(b,.804,brass),grip(b,1.081,lime),grip(a,1.081,brass));
}

const cobalt=linear([.168,.265,.497]);
// A painted sash above boards, sometimes with a narrow fixed light.
// Use shared edges and vary the colour across the inset panels
// at the coarse Float32 spacing near the far northern edge.
function farmDoor(detail,face,side,quad,s,y,H,w,tx,tz,nx,nz,seed){
  const paint=[indigo,reed,cobalt][seed%3],jamb=tint(paint,.58);
  const wood=tint(paint,1.31),blue=linear([.263,.338,.366]);
  const far=abs(side(s,y)[2])>524284,gap=far?.093:.059;
  const d=.067+gap;
  const panel=(l,r,b,t,z,c)=>face(detail,s+l,s+r,y+b,y+t,z,c,5000);
  const edge=w-.095,split=seed&1?w*.26:0;
  panel(-w,w,-.069,H,d,jamb);
  for(const sign of [-1,1]){
    const p=side(s+sign*w,y-.069),q=side(s+sign*w,y+H);
    quad(detail,[p,q,side(s+sign*w,y+H,d),side(s+sign*w,y-.069,d)],
      tx*sign,0,tz*sign,tint(jamb,.73),5000);
  }
  const lintel=(h,z)=>side(s+h,y+H,z);
  quad(detail,[lintel(-w,0),lintel(-w,d),lintel(w,d),lintel(w,0)],0,1,0,wood,5000);
  const front=d+gap;
  const pin=(x,h,c)=>detail.v(...side(s+x,y+h,front+gap),nx,0,nz,c,5000);
  const light=tint(paint,1.61);
  // Brush highlights on the rails and a thin line of reflected sky.
  function wash(a,b,h,t,low,high){
    detail.q(pin(a,h,low),pin(b,h,low),pin(b,t,high),pin(a,t,high));
  }
  for(const [l,r]of [[-edge,split-.046],[split+.046,edge]]){
    const a=l+.057,b=r-.057;
    panel(l,r,.042,H-.088,front,paint);
    wash(a,b,.145,H*.463,wood,jamb);
    panel(a,b,.089,.145,front+gap,light);
    const glass=l<0?blue:tint(blue,1.26);
    wash(a,b,H*.537,H*.67,tint(glass,.61),glass);
    wash(a,b,H*.67+.062,H-.247,tint(glass,1.54),glass);
    panel(a,b,H*.67,H*.67+.062,front+gap,jamb);
    panel(a,b,H-.247,H-.181,front+gap,wood);
  }
  // Offset the pull from the stile with two small bent ends.
  const p=split-.114;
  const end=(t,h,z,c)=>detail.v(...side(s+p+t,y+h,front+z),nx,0,nz,c,5000);
  const pair=(h,z,c)=>[end(-gap*.61,h,z,c),end(gap*.61,h,z,brass)];
  let last=pair(.77,gap*.107,coal);
  for(const [h,z,c]of [[.824,gap*1.52,strap],[.971,gap*1.52,brass],[1.03,gap*.107,lime]]){
    const next=pair(h,z,c);
    detail.q(last[0],last[1],next[1],next[0]);last=next;
  }
}

function draw({pts, h, k, flags}, wall, detail, coll, base, top, height, box, quad, earcut,
              ax, az, u0, v0, u1, v1, palette, counter) {
  // Glass landmarks retain the common curtain-wall path. Bits 6 and 7 are
  // local to KP slots, the four colour bits below them are shared with KR.
  const shape = flags >>> 6, idx = flags >>> 2 & 15;
  if (flags & 2 || !shape && k !== 2 && k !== 1 && k !== 0 && k !== 6) return false;
  const cx = ((u0+u1)*ax - (v0+v1)*az)*.5, cz = ((u0+u1)*az + (v0+v1)*ax)*.5;
  let half=(u1-u0)*.5, run=(v1-v0)*.5;
  if (min(half,run) < .45) return false;
  if (run > half) {
    [ax,az] = [-az,ax];
    [half,run] = [run,half];
  }
  // The preferred entrance faces south when its frontage is unknown.
  if (ax < 0) { ax=-ax; az=-az; }
  const poly = [];
  let x0=Infinity, z0=Infinity, x1=-Infinity, z1=-Infinity, area=0, high=-Infinity;
  for (let i=0; i<pts.length; i+=2) {
    const x=pts[i], z=pts[i+1], dx=x-cx, dz=z-cz;
    x0=min(x0,x); x1=max(x1,x); z0=min(z0,z); z1=max(z1,z);
    high=max(high,height(x,z));
    const j=(i+2)%pts.length;
    area+=dx*(pts[j+1]-cz) - dz*(pts[j]-cx);
    poly.push([dx*ax+dz*az,dz*ax-dx*az]);
  }
  if (abs(area)<.3) return false;
  const n=poly.length, orient=area>0 ? 1 : -1;
  const rect=n===4 && poly.every(([u,v]) => half-abs(u)<.12 && run-abs(v)<.12);
  const home=k===2 || (k===0 && h<8.6), tiled=shape===2 && (idx===8 || idx===15);
  const barrel=shape===3, industrial=k===6;
  // In the KP map, the 3.5 m utility buildings with round roofs
  // correspond to greenhouse outlines. Other arches keep their finish.
  const tunnel=barrel && industrial && h===3.5;
  // Linked plastic tunnels and the single-storey workrooms at one end.
  const lowShed=industrial && h===3.5 && shape===1;
  const farm=n===4 && (tunnel || lowShed) ? coastFarm(cx,cz) : null;
  if(farm && tunnel && half>95 && half<110 && run>24 && run<28)
    return bays(pts,wall,detail,coll,base,top,high,height,quad,counter,farm);
  const room=farm && lowShed && half>5 && half<9.5 && run>2.8 && run<6.5 &&
    loadingSide(farm,cx,cz);
  // buildings.py uses a 4.5 m ridge for the larger farm service
  // buildings. Similar existing low utility sheds can share this finish.
  const shed=room || industrial && shape===1 && h===4.5 && run>=1.55 && half>1.35*run;
  const gate=home && h===4.5 && abs(cx+119298.4)<1 && abs(cz+66577.1)<1;
  const gyenam=shed && cx>-119300 && cx<-119090 && cz>-66693 && cz<-66534;
  const seed=(Math.imul(round(cx*10),73856093) ^ Math.imul(round(cz*10),19349663))>>>0;
  const f=(seed%997)/997, g=((seed>>>9)%991)/991;
  const paint=finishes[seed%finishes.length], band=bands[(seed>>>8)%bands.length];
  const choices=surfaces[k] || surfaces[0];
  const joinery=room ? (farm===jung ? sprout : peacock) : gyenam ? peacock : paint;
  const wc=counter?.wash || (gate ? linear([.941,.81,.78]) : shed ? tint(wash,.93+.09*g) : barrel ? tint(sheet,.86) : tiled ? tint(trim,.93+.08*f) :
    tint(choices[floor(choices.length*f)],.92+.12*g));
  const rc=counter?.tiles || (tunnel ? tint(veil,.86+.11*f) : barrel ? sheet : tint(linear(palette[idx] || palette[5]),.91+.17*g));
  const ridgeColor=tint(rc,home&&!tiled?1.29:.78), dark=tint(wc,.50), rim=shed ? joinery : tiled ? timber : tint(rc,.71);
  const feet=height(cx,cz), minWall=barrel ? .9 : 2.48;
  const rise=shape ? min(max(.12,top-high-minWall), barrel ? min(3.8,run*.8) :
    industrial ? min(2.45,run*.24) : min(tiled ? 2.65 : 2.1,run*(tiled ? .52 : .36+.12*g))) : 0;
  const eave=top-rise, inset=shape===2 ? min(half*.82,run*(tiled ? .85 : .69)) : 0;
  const span=half-inset, rows=max(1,round((eave-feet)/(home ? 3.18 : industrial ? 4.6 : 3.03)));
  const floorH=max(2.48,(eave-feet)/rows);
  // Material code 7 selects the existing plaster and divided sash. This
  // retains the normal window lights and avoids applying storefront glass
  // or the regional brick replacement to blue-grey residential walls.
  const longBlock=k===0 && rows>=3 && rows<=5 && half>=11 && half>1.55*run;
  const plaster=home || k===1 || longBlock || shed;
  const phase=(1+2*(floor(cx*13.7+cz*17.3)&31))*512+16;
  // Test triangle area in the Float32 coordinates used by the renderer.
  // Two intersections a fraction of a millimetre apart can be the same
  // vertex after packing, especially far from the projection origin.
  const at=(u,y,v)=>[fround(cx+u*ax-v*az),fround(y),fround(cz+u*az+v*ax)];
  const planes=slopes(shape,half,run,inset,tunnel);
  const roofY=(u,v)=>top-rise*max(...planes.map(([a,b,c])=>a*u+b*v+c));
  const ridge=shape ? [cx-span*ax,cz-span*az,cx+span*ax,cz+span*az,rise,run,inset,barrel] : undefined;
  const onRoof=tunnel ? 7000 : tiled || counter?.tiles ? -10000 : undefined;

  // Give rectangular houses a projecting fascia, including the open underside.
  // For L-shaped rows and courtyards preserve each re-entrant corner exactly.
  const lip=rect && shape && !barrel ? min(tiled ? .52 : industrial ? .22 : .32,run*.16) : 0;
  const U=half+(inset ? inset/run*lip : lip), V=run+lip;
  const roofPolys=[];
  // Two courses of tiles with varying slopes carry the dark eaves up at the corners.
  // Use the same parameter t on the long faces and both hips so their
  // seams meet even after conversion to the world's Float32 coordinates.
  const curved=rect && tiled && rise>.58 && run>1.38 && span>.56;
  const tip=curved ? min(.23,rise*.14,lip*.51) : 0;
  const sweep=(t,r)=>top-rise*t*(1.23-.23*t)+tip*t*t*r*r;
  const hip=(sign,z,t,r)=>{
    const a=span+inset*t,b=run*t,y=sweep(t,r);
    return z ? at(a*r,y,sign*b) : at(sign*a,y,b*r);
  };
  if(curved) {
    const end=V/run;
    for(const sign of [-1,1])for(const z of [false,true]) {
      let prev;
      for(const t of [0,.48,end]) {
        const row=[];
        for(const r of [-1,0,1]) {
          if (!z && t===0 && row.length) {
            // The end hip tapers to a single point on the ridge.
            row.push(row[0]);
            continue;
          }
          const slope=rise*(1.23-.46*t)-2*tip*t*r*r;
          const across=z ? -2*tip*t*t*r/(span+inset*t) : -2*tip*t*r/run;
          const a=z ? across : sign*(slope-r*across*run)/inset;
          const b=z ? sign*(slope-r*across*inset)/run : across;
          const l=hypot(a,b,1);
          const vertex=wall.v(...hip(sign,z,t,r),(ax*a-az*b)/l,1/l,(az*a+ax*b)/l,rc,onRoof);
          row.push(vertex);
        }
        if(prev)for(let i=0;i<2;i++)wall.q(prev[i],row[i],row[i+1],prev[i+1]);
        prev=row;
      }
      const rimAt=(r,dy)=>{
        const v=hip(sign,z,end,r);
        v[1]-=dy;
        return v;
      };
      const joint=r=>z?at(half*r,eave-.115,sign*run):at(sign*half,eave-.115,run*r);
      for(const r of [-1,0]) {
        const a=rimAt(r,0),b=rimAt(r+1,0),c=rimAt(r+1,.115),d=rimAt(r,.115);
        quad(wall,[a,b,c,d],sign*(z?-az:ax),0,sign*(z?ax:az),rim);
        if(detail)quad(detail,[d,c,joint(r+1),joint(r)],0,-1,0,rim);
      }
    }
  }
  else if (rect && !tunnel) roofPolys.push([[-U,-V],[U,-V],[U,V],[-U,V]]);
  else if (poly.every(([u,v],i)=>{
    const [a,b]=poly[(i+1)%n], [x,z]=poly[(i+2)%n];
    return ((a-u)*(z-b) - (b-v)*(x-a))*orient>=0;
  })) roofPolys.push(poly);
  else {
    const tris=earcut(pts);
    if (!tris.length) return false;
    if (!shape) {
      // Concave flat roofs have a single plane and material. Triangles
      // sharing an outline corner can also share its GPU vertex.
      const start=wall.p.length/3;
      for (const [u,v] of poly) wall.v(...at(u,top,v),0,1,0,rc,onRoof);
      for (let i=0; i<tris.length; i+=3) wall.t(start+tris[i],start+tris[i+1],start+tris[i+2]);
    } else {
      for (let i=0; i<tris.length; i+=3) roofPolys.push([poly[tris[i]],poly[tris[i+1]],poly[tris[i+2]]]);
    }
  }
  // The near film pass needs exactly the same edge cuts, including
  // Float32 rounding far from the origin. Only keep positions and fan
  // lengths. A negative length marks an end panel across the ridge.
  const panels=tunnel && detail ? [] : null, offset=wall.p.length;
  for (let i=0;i<planes.length;i++) {
    const plane=planes[i];
    const [a,b,c]=plane, norm=hypot(a*rise,b*rise,1);
    const nx=(ax*a-az*b)*rise/norm, nz=(az*a+ax*b)*rise/norm;
    for (const piece of roofPolys) {
      let polygon=piece;
      // Each chord of the half ellipse is bounded by just its neighbours.
      const lo=tunnel ? max(0,i-1) : 0, hi=tunnel ? min(i+2,planes.length) : planes.length;
      for (let j=lo;j<hi;j++) {
        const other=planes[j];
        if (other!==plane) polygon=clip(polygon,a-other[0],b-other[1],c-other[2]);
        if (polygon.length<3) break;
      }
      if (polygon.length<3) continue;
      const start=wall.p.length/3;
      let last;
      for (const [u,v] of polygon) {
        const point=at(u,top-rise*(a*u+b*v+c),v);
        if (last && point[0]===last[0] && point[2]===last[2] && point[1]===last[1]) continue;
        if (tunnel) {
          const r=v/run, t=Math.sqrt(max(0,1-r*r));
          const s=rise*r/hypot(rise*r,run*t);
          const m=min(.86,max(-.86,s));
          wall.v(...point,-az*m,Math.sqrt(1-m*m),ax*m,tint(rc,1-.21*abs(s)),onRoof);
        } else wall.v(...point,nx,1/norm,nz,rc,onRoof);
        last=point;
      }
      panels?.push(wall.p.length/3-start);
      for (let j=start+2; j<wall.p.length/3; j++) wall.t(start,j-1,j);
    }
  }

  let windows=0;
  const doorSide=barrel ? [] : poly.map(([u,v],i)=>{
    const [p,q]=poly[(i+1)%n];
    return (u-p)*orient>2 && abs(v-q)<abs(p-u)*.5 ? v+q+abs(p-u)*.16 : -Infinity;
  });
  const entrance=barrel ? -1 : doorSide.indexOf(max(...doorSide));
  // Fit the hood within the old cost of the door jamb and the
  // four thin strips below the fascias of a rectangular house.
  const porchRoof=detail&&k===2&&rect&&shape&&!barrel&&!gate&&!counter&&
    rows===1&&eave-feet<4.023&&half>4.04&&run>1.93&&rise>.56&&eave-high>2.18&&
    entrance>=0&&(seed>>>14)%5===1;
  const porchTrim=f<.471?indigo:reed;
  for (let i=0; i<n; i++) {
    const [u,v]=poly[i], [p,q]=poly[(i+1)%n], du=p-u, dv=q-v;
    const j=(i+1)%n, x=pts[2*i], z=pts[2*i+1], dx=pts[2*j]-x, dz=pts[2*j+1]-z;
    const len=hypot(dx,dz);
    if (len<.06) continue;
    const tx=dx/len, tz=dz/len, nx=orient*tz, nz=-orient*tx;
    const front=abs(du)>abs(dv), south=nz>.22;
    const side=(s,y,d=0)=>[fround(x+s*tx+d*nx),fround(y),fround(z+s*tz+d*nz)];
    const face=(B,a,b,y,Y,d,color,style)=>quad(B,[side(a,y,d),side(b,y,d),side(b,Y,d),side(a,Y,d)],nx,0,nz,color,style);
    if (tunnel) {
      // Follow the chord junctions in edge order, including oblique cuts.
      // Each vertical section is convex, so a single fan meets the roof.
      const skin=(s,y,c)=>wall.v(...side(s,y),nx*.86,.51,nz*.86,c,7000);
      const start=skin(0,base,garden), film=tint(veil,.86+.098*g);
      let last=skin(0,roofY(u,v),film);
      if (abs(dv)>.001) for (let j=1;j<divisions;j++) {
        const [r,h]=arch[dv>0 ? j : divisions-j];
        const t=(run*r-v)/dv;
        if (t<=1e-6 || t>=.999999) continue;
        const next=skin(t*len,eave+rise*h,film);
        wall.t(start,last,next);
        last=next;
      }
      wall.q(start,last,skin(len,roofY(p,q),film),skin(len,base,garden));
      panels?.push((front?1:-1)*(wall.p.length/3-start));
      if (!detail || len<.28) continue;
      // Soil shows through the gap below the rolled edge. Leave a little
      // extra clearance above the low side of a graded plot.
      const low=(x,z)=>min(eave-.26,height(x,z)+.22+.105*f);
      const a=low(x,z), b=low(pts[2*j],pts[2*j+1]);
      quad(detail,[side(0,base,.037),side(len,base,.037),side(len,b,.037),side(0,a,.037)],nx,0,nz,tint(garden,.71+.31*f));
      quad(detail,[side(0,a-.015,.055),side(len,b-.015,.055),side(len,b+.083,.055),side(0,a+.083,.055)],nx*.86,.51,nz*.86,hoop);
      if (!front && len>1.8 && abs(u+p)>half && v*q<0) {
        // Fit a framed end door beneath the actual roof on both sides.
        const w=min(.86,len*.32,max(.53,run*.36));
        const s=min(len-w-.12,max(w+.12,-v*len/dv));
        const l=s-w, r=s+w;
        const [X,,Z]=side(s,base), y=height(X,Z);
        const lintel=min(y+2.16,roofY(u+du*l/len,v+dv*l/len)-.09,roofY(u+du*r/len,v+dv*r/len)-.09);
        if (lintel-y<1.8) continue;
        face(detail,l,r,base,lintel,.103,strap);
        const rail=(a,b,y,t,d,c)=>quad(detail,[side(a,y,d),side(b,y,d),side(b,t,d),side(a,t,d)],nx*.86,.51,nz*.86,c);
        rail(l+.082,r-.082,y+.062,lintel-.091,.138,tint(veil,.54+f*.17));
        const paired=w>.71, latch=paired ? s+.082 : r-.34;
        if (paired) rail(s-.03,s+.03,y+.048,lintel-.072,.178,strap);
        rail(l,r,y+.971,y+1.03,.185,strap);
        rail(latch,latch+.186,y+1.032,y+1.091,.215,coal);
        const stays=paired ? [[l+.074,s-.027],[r-.074,s+.027]] : [[l+.074,r-.074]];
        for (const [L,R] of stays)
          quad(detail,[side(L,y+.08,.169),side(R,y+.924,.169),side(R,y+.979,.169),side(L,y+.135,.169)],nx,0,nz,hoop);
      }
      continue;
    }
    const shadow=.87+.13*abs(nx), plain=barrel || shed || len<1.6 || (home && !front && len<4.4) ||
      (k===1 && !front && len<run*2.2 && half>1.55*run);
    const bays=max(1,round(len/(industrial ? 4.25 : home ? 2.92+.65*g : 3.07)));
    const tone=tint(wc,plain && k===1 ? .79 : shadow);
    // A surveyed face can have openings cut through the limewash. Keep
    // the footprint, roof and gable above it on the usual building path.
    const elevation=counter?.faces?.[i];
    if(elevation){
      windows+=elevation({wall,detail,face,side,len,base,top,eave,quad,tx,tz,nx,nz,height});
    }else if(room){
      // Short wall panels keep the close view under the rain hood clear.
      // On the east coast a single long triangle across the entire front
      // can clip over the doors when viewed almost edge-on.
      const panels=Math.ceil(len/2.2);
      for(let j=0;j<panels;j++)face(wall,len*j/panels,len*(j+1)/panels,base,eave,0,tone,7000);
    }else if(plain)face(wall,0,len,base,eave,0,tone,plaster?7000:undefined);
    else {
      const vertex=(end,y)=>{
        const pos=side(end*len,y);
        return wall.v(...pos,nx,0,nz,tone,plaster?7000:y-height(pos[0],pos[2]),end*bays,phase+(y-feet)/floorH);
      };
      wall.q(vertex(0,base),vertex(1,base),vertex(1,eave),vertex(0,eave));
      windows+=bays*rows;
    }
    if (shape && (!rect || max(roofY(u,v),roofY(p,q))>eave+.004 || (!front && !inset))) {
      // Break the gable end at the same roof seams as the top.
      for (const [a,b,c] of planes) {
        let lo=0, hi=1;
        for (const [m,l,t] of planes) {
          const d=(a-m)*du+(b-l)*dv, y=(a-m)*u+(b-l)*v+c-t;
          if (d>1e-8) lo=max(lo,-y/d);
          else if (d< -1e-8) hi=min(hi,-y/d);
          else if (y< -1e-7) { hi=-1; break; }
        }
        if (hi-lo<1e-6) continue;
        const L=lo*len, R=hi*len;
        const Y=t=>top-rise*(a*(u+t*du)+b*(v+t*dv)+c);
        if (max(Y(lo),Y(hi))-eave>.004) quad(wall,[side(L,eave),side(R,eave),
          side(R,Y(hi)),side(L,Y(lo))],nx,0,nz,barrel ? sheet : tone);
      }
    }
    if (elevation || !detail || barrel || len<1.1) continue;
    if (shed) {
      const corner=(i,j)=>{
        const dx=pts[j*2]-pts[i*2],dz=pts[j*2+1]-pts[i*2+1];
        return orient*(tx*dz-tz*dx)/max(.001,hypot(dx,dz)+tx*dx+tz*dz);
      };
      const join=(a,b)=>max(-2,min(2,corner(a,b)));
      if(room && front && room*(nx*farm.dx+nz*farm.dz)>.9){
        packingDoor(detail,face,side,quad,height,len,base,eave,tx,tz,nx,nz,joinery,farm);
        continue;
      }
      shedWall(detail,face,side,quad,height,front,len,base,eave,tx,tz,nx,nz,
        gyenam?blush:band,joinery,join((i+n-1)%n,i),join(j,(j+1)%n));
      continue;
    }
    const skirt=min(eave-.24,max(base+.08,feet+(home ? .4 : .64)));
    face(detail,0,len,base,skirt,.035,industrial ? slate : dark);
    if (len>3 && home) {
      // Shade the plaster under both projecting and flush eaves, including
      // every return of a courtyard. The timber posts meet the plinth.
      if (shape&&!porchRoof) face(detail,0,len,eave-.31,eave-.125,.036,dark);
      face(detail,0,len,eave-(shape ? .125 : .16),eave,.046,porchRoof?porchTrim:tiled?timber:paint);
      if (gate) {
        // The low pink fascia continues above the windows and portico.
        face(detail,0,len,eave-.39,eave+.14,.19,wc);
        face(detail,0,len,eave+.14,eave+.216,.217,trim);
      }
      if (tiled) {
        const count=front?bays:1;
        for(let j=0;j<=count;j++){
          const s=max(.08,min(len-.08,len*j/count));
          face(detail,s-.074,s+.074,skirt,eave,.063,timber);
        }
        face(detail,0,len,skirt,skirt+.076,.052,timber);
      }
    }
    // Use one gable away from the door. Reserve the first 17 draws
    // for roof equipment so a house gets at most one of these details.
    if(home && rect && shape && !barrel && !front && !gate && !counter && i!==entrance &&
      rows===1 && half>3.75 && len>=4.083 && len<10.5 && g<.66 &&
      u*(f<.5?1:-1)>0 && (seed>>>17)%127>=17 && (seed>>>19)%100 < (tiled?10:5)){
      firewood(detail,side,quad,tx,tz,nx,nz,height,len,plain,seed,tiled,feet);
    }
    // Keep to a side wall below the eaves. Use different homes
    // from the wood piles, low porch hoods and flue fittings.
    if(k===2&&rect&&shape&&!barrel&&!front&&i!==entrance&&!porchRoof&&!counter&&!gate&&
      rows===1&&h>=3.5&&h<=5.5&&half>3.95&&half<9.84&&len>4.421&&len<9.71&&
      u*(f<.5?1:-1)>0&&(seed>>>17)%127>=17&&(seed>>>19)%100>=26&&(seed>>>19)%100<28&&
      (abs(cx+108000)>=18000||abs(cz+162000)>=18000)){
      jars(detail,side,height,len,seed,f,g);
    }
    const stairs=(k===1 || longBlock) && rows>=3 && front && len>9;
    const stride=stairs ? max(1,round(bays/6)) : 0, slot=len/bays;
    const core=j=>{
      const at=(j+.5)*bays/stride;
      return j*2+1>stride ? Math.ceil(at)-1 : floor(at);
    };
    // An inset, painted plywood door with a high transom and a shallow step.
    if (i===entrance && i!==counter?.edge && len>3.2) {
      const entranceBay=stairs ? core(floor(g*stride)) : floor((bays-1)*(.34+g*.32));
      const s=(entranceBay+.5)*slot;
      const [px,,pz]=side(s,0), y=height(px,pz)+.13, w=min(slot*.43,industrial ? 1.8 : .67);
      const H=min(industrial ? 3.5 : 2.19,eave-y-.16);
      if (H>1.7) {
        let paintedDoor=false;
        // A few single-storey homes have maize tied along one opening
        // beside the entrance in autumn. Send only the anchor. The same
        // plain wall, windows and collision outline serve all seasons.
        if(k===2&&rect&&shape&&!counter&&!gate&&!porchRoof&&front&&south&&
          rows===1&&h>=3.5&&h<=5.5&&bays>=3&&half>3.95&&half<9.84&&
          run>=2.04&&run<=5.08&&rise>.5&&eave-high>2.67&&
          (abs(cx+108000)>=18000||abs(cz+162000)>=18000)&&
          (seed>>>19)%100>=28&&(seed>>>19)%100<39){
          // Hang more strings along the photographed coast.
          const coast=cx>84000&&cx<153000&&cz< -252000&&cz> -325000;
          if(coast||(seed>>>19)%100<33){
            paintedDoor=true;
            const bay=entranceBay>0?entranceBay-1:1;
            const [x,,z]=side((bay+.5)*slot,0);
            (coll.cornRails ||= []).push({x,z,y:eave-.365,nx,nz,width:min(2.11,slot*.78),seed});
          }
        }
        if(paintedDoor){
          // Keep the plaster infill between the existing uprights and
          // leave both the sill and the dark fascia uninterrupted.
          const rim=tiled?slot*.5-.074:slot*.33;
          face(detail,s-rim,s+rim,skirt+(tiled?.076:0),eave-.31,.067,tone,7000);
        }else if(home)face(detail,s-slot*.33,s+slot*.33,skirt,porchRoof?eave-.13:min(eave-.13,max(y+H+.27,feet+.87*floorH)),.067,tiled?timber:wc);
        if(porchRoof){
          porch(detail,quad,side,face,s,y,H,w,eave,run,tx,tz,nx,nz,wc,rc,porchTrim);
        }else if(paintedDoor){
          farmDoor(detail,face,side,quad,s,y,H,w,tx,tz,nx,nz,seed);
        }else{
          face(detail,s-w,s+w,y-.09,y+H,.085,coal);
          face(detail,s-w+.09,s+w-.09,y+.015,y+H-.12,.10,gate?timber:paint);
          face(detail,s-w+.15,s+w-.15,y+.58*H,y+.91*H,.13,tint(slate,.63));
          face(detail,s-.032,s+.032,y+.58*H,y+.91*H,.16,lime);
        }
        // The rear of each slab is embedded in the wall. Cover the
        // underside on sloping ground where the downhill end is exposed.
        const slab=(half,y,Y,d,c,under)=>{
          const a=s-half,b=s+half,back=-.06;
          face(detail,a,b,y,Y,d,c);
          for (const end of [-1,1]) {
            const p=end<0?a:b;
            quad(detail,[side(p,y,back),side(p,y,d),side(p,Y,d),side(p,Y,back)],tx*end,0,tz*end,c);
          }
          const plate=(h,up,f)=>quad(detail,[side(a,h,back),side(a,h,d),side(b,h,d),side(b,h,back)],0,up,0,tint(c,f));
          plate(Y,1,.8);
          if (under) plate(y,-1,.56);
        };
        const exposed=[-1,1].some(t=>{
          const [x,,z]=side(s+t*(w+.16),0,.48);
          return height(x,z)<y-.25;
        });
        slab(w+.16,y-.25,y,.48,slate,exposed);
        if(gate){
          const beam=min(y+H+.42,eave-.44);
          slab(w+1.08,beam,beam+.14,1.14,wc,true);
          for(const j of [-1,1]){
            const [x,,z]=side(s+1.36*j,0,.91);
            box(detail,x,base,z,.23,beam-base,.23,trim,tx,tz);
          }
        }else if (!lip)slab(w+.21,y+H+.02,y+H+.16,.78,trim,true);
      }
    }
    if (stairs) {
      // Pastel stair cores and recessed loggia bands. Keep the blank gable
      // ends of slab blocks clear of balconies and shop signs.
      for (let j=0; j<stride; j++) {
        const s=(core(j)+.5)*slot, w=min(1.25,slot*.42);
        face(detail,s-w,s+w,skirt,eave,.058,band);
        for (let r=1; r<rows; r++) {
          const y=feet+(r+.27)*floorH;
          face(detail,s-.48,s+.48,y,y+floorH*.39,.096,slate);
        }
      }
      // Keep the less certain low-rise blocks to stair windows and paint.
      if (k===1 && (south || ax<.24 && nx>.3)) {
        // Short paired stacks, a central gallery or the continuous gallery
        // of a tall slab. One arrangement for the entire elevation.
        const bay=len/bays, short=rows<=5 && bays>=6 && (rows===3 || f<.62);
        const edge=rows<9 && bays>5 && g<.73 ? bay+.02 : .11;
        const cols=short ? min(core(0),bays-core(stride-1)-1,2,max(1,floor(bays*.19))) : 0;
        const sideGap=short ? min(core(0)-cols,bays-core(stride-1)-1-cols,2,max(1,floor(bays*.14)))*bay : 0;
        const ranges=short?[[sideGap,sideGap+cols*bay],[len-sideGap-cols*bay,len-sideGap]]:[[edge,len-edge]];
        const panel=tint(wc,.88), D=short ? .87 : .77;
        // Keep the low blocks on their original plain gallery budget.
        // Choose a single sunny face on mid-rise slabs outside central
        // Pyongyang. End walls and the stair windows stay clear.
        const solar=i===entrance && nz>.58 && !counter && !shape && rows>=5 && rows<=11 &&
          (abs(cx+108000)>18000 || abs(cz+162000)>18000) && (seed>>>15)%7<3;
        let sillAt=0;
        if(solar && ranges[0][0]>2 && core(0)>0){
          const x=(f<.5?.5:bays-.5)*slot;
          const r=1+floor(g*(rows-1));
          sillPanel(detail,side,quad,tx,tz,nx,nz,.012,x,feet+(r+.27)*floorH,f,g);
        }else if(solar && !short){
          let bay=floor(f*bays);
          for(let j=0;j<stride;j++)if(bay===core(j))bay+=f<.5?1:-1;
          sillAt=(bay+.5)*slot;
        }
        if(rows>=4 && g<.86 && slot>2 && eave>feet+(rows-1)*floorH+1.4){
          const frame=g<.32?tint(band,1.03):trim;
          for(const [a,b] of ranges)gallery(detail,side,face,quad,tx,tz,nx,nz,
            a,b,D,feet,floorH,rows,eave,slot,g<.18?trim:panel,frame,g,f,sillAt);
        }else for(const [a,b] of ranges)for(let r=1;r<rows;r++){
          const y=feet+r*floorH;
          const lip=(d,bottom,up)=>quad(detail,[side(a,bottom,.01),side(a,bottom,d),
            side(b,bottom,d),side(b,bottom,.01)],0,up,0,trim);
          lip(D,y-.13,-1);
          lip(D,y+.035,1);
          face(detail,a,b,y-.13,y+.08,D,trim);
          face(detail,a,b,y+.08,y+.73,D,panel);
          face(detail,a,b,y+.73,y+.82,D,trim);
          for(const end of [-1,1]){
            const s=end<0?a:b;
            quad(detail,[side(s,y-.13,.01),side(s,y-.13,D),side(s,y+.82,D),side(s,y+.82,.01)],
              tx*end,0,tz*end,trim);
          }
        }
      }
      face(detail,0,len,eave-.25,eave,.106,trim);
    }
  }

  if (lip && !curved) {
    const y=eave-rise*lip/run;
    for (const s of [-1,1]) {
      const a=at(-U,y,s*V), b=at(U,y,s*V);
      quad(wall,[a,b,at(U,y-.115,s*V),at(-U,y-.115,s*V)],-az*s,0,ax*s,rim);
      if (detail) quad(detail,[at(-U,y-.115,s*V),at(U,y-.115,s*V),
        at(half,eave-.115,s*run),at(-half,eave-.115,s*run)],0,-1,0,tiled ? timber : dark);
      if (inset) {
        quad(wall,[at(U*s,y,-V),at(U*s,y,V),at(U*s,y-.115,V),at(U*s,y-.115,-V)],ax*s,0,az*s,rim);
        if (detail) quad(detail,[at(U*s,y-.115,-V),at(U*s,y-.115,V),
          at(half*s,eave-.115,run),at(half*s,eave-.115,-run)],0,-1,0,dark);
      } else {
        for (const v of [-1,1]) {
          quad(wall,[at(U*s,y,v*V),at(U*s,top,0),at(U*s,top-.12,0),at(U*s,y-.12,v*V)],ax*s,0,az*s,rim);
          if (detail) quad(detail,[at(U*s,y-.12,v*V),at(U*s,top-.12,0),
            at(half*s,top-.12,0),at(half*s,eave-.12,v*run)],0,-1,0,dark);
        }
      }
    }
  }
  if (detail) {
    const block=(u,y,v,w,b,d,c,closed=false)=>box(detail,...at(u,y,v),w,b,d,c,ax,az,undefined,closed);
    if (shape && !barrel && rect) {
      if(home && !tiled) {
        // Estimate the finish of some low neutral roofs. Keep the
        // mapped roof plane, dark tile hips and porch budget intact.
        const pale=shape===2&&rows===1&&h>=3.5&&h<=5.5&&half>=3.65&&half<=10&&
          run>=1.97&&run<=5.4&&span>=1.8&&rise>=.69&&!counter&&!gate&&!porchRoof&&
          (idx===3||idx===5||idx===7)&&(abs(cx+108000)>=18000||abs(cz+162000)>=18000)&&
          (seed>>>17)%127>=17&&(seed>>>2)%7<2;
        if(pale)hipCovers(detail,at,ax,az,span,inset,run,V/run,top,rise,tint(trim,.865+f*.233));
        else flashing(detail,quad,at,ax,az,inset?span:U,top,rise/run,ridgeColor);
        // Samples of plausible mounts, not a count of panel owners.
        // Keep old tile, courtyard and east-west facing pitches clear.
        const draw=(seed>>>17)%127;
        if(draw<17 && rows<=2 && h<=8.5 && h>=4 && half>3.6 && span>1.24 &&
           run>2.33 && rise>.7 && ax>.674 && !gate){
          const heater=draw<3 && shape===1 && half>=5.4 && run>2.76;
          const u=(span-.99)*(f*1.53-.77);
          collector(detail,quad,at,ax,az,u,run,top,rise/run,f,g,heater);
        }
      } else block(0,top-.055,0,2*(inset ? span : U),tiled?.18:.09,.20,ridgeColor);
      if (tiled) {
        for (const side of [-1,1]) {
          block(side*span,top-.02,0,.28,.25,.25,ridgeColor,true);
          for (const s of [-1,1]) {
            const outer=V/run;
            const cap=t=>at(side*(span+inset*t),(curved?sweep(t,1):top-rise*t)+.075,s*run*t);
            const profile=curved?[0,.48,outer]:[0,outer];
            for(let i=1;i<profile.length;i++)for (const d of [-.105,.105]) {
              const A=cap(profile[i-1]),B=cap(profile[i]);
              const offset=([x,y,z])=>[x+ax*d,y-.09,z+az*d];
              quad(detail,[A,B,offset(B),offset(A)],ax*d*5,.78,az*d*5,ridgeColor);
            }
          }
        }
      }
      if (shed) {
        // Standing seams in the pale roof sheets run down both pitches.
        const count=min(22,round(half*.91)), shade=tint(rc,.73),l=hypot(run,rise);
        for(let i=1;i<count;i++)for(const sign of [-1,1]){
          const u=U*(2*i/count-1);
          const rib=(t,v)=>at(u+t,top+.034-rise*v/run,sign*v);
          quad(detail,[rib(-.044,.09),rib(.044,.09),rib(.044,V),rib(-.044,V)],
            -sign*az*rise/l,run/l,sign*ax*rise/l,shade,7000);
        }
      }
      if (home && rows<=2 && half>3 && g<.66) {
        // Keep the original triangle allowance on houses with a porch.
        const metal=!porchRoof && !tiled && h>=3 && h<=6.4 && half>=3.65 && half<=10 && run>=1.97 &&
          run<=5.4 && span>=2.5 && (abs(cx+108000)>=18000 || abs(cz+162000)>=18000) &&
          (seed>>>17)%127>=17 && (seed>>>1)%11<3 && !gate && !counter;
        if (metal) {
          const u=span*.79,v=-run*.61;
          stovepipe(detail,at,ax,az,u,v,roofY(u,v),rise/run,top,f,g);
          if((seed>>>13)%9===0) aerial(detail,at,span,top,f);
        } else {
          const u=span*.62, v=-run*.53, y=roofY(u,v);
          // The cap covers the flue. Keep the exposed soffit of the
          // cap, but stop the four sides just inside it with no buried lid.
          const point=(s,t,h)=>at(u+.18*s,h,v+.2*t),clay=f<.42?brick:slate;
          const panel=(a,b,c,d,nx,nz)=>quad(detail,[point(a,b,y-.37),point(c,d,y-.37),
            point(c,d,top+.44),point(a,b,top+.44)],nx,0,nz,clay);
          for(const s of [-1,1]){
            panel(s,-1,s,1,ax*s,az*s);
            panel(-1,s,1,s,-az*s,ax*s);
          }
          block(u,top+.4,v,.48,.13,.5,coal,true);
        }
      }
    }
    if (barrel && rect && !tunnel) {
      const spacing=max(1,round(half/2.8));
      for (let j=1; j<spacing; j++) {
        const u=half*(2*j/spacing-1);
        for (let i=-6; i<6; i++) {
          const A=PI*i/12, B=A+PI/12;
          const pt=(d,t)=>at(u+d,eave+(rise+.03)*cos(t),(run+.03)*sin(t));
          const a=(A+B)*.5;
          quad(detail,[pt(-.055,A),pt(.055,A),pt(.055,B),pt(-.055,B)],-az*sin(a),cos(a),ax*sin(a),frame);
        }
      }
    }
    // The array travels by structured clone. Keep the optional drawing
    // data separate from the numbered collision records.
    if (panels) (coll.covers ||= []).push({
      index:coll.length, panels, points:new Float32Array(wall.p.slice(offset)),
    });
    coll.push({pts,x0,z0,x1,z1,top,k,ridge,gw:false,win:windows,proceduralFacade:shape===2 ? 4 : shape===1 ? 2 : 0});
  }
  if (counter) {
    counter.ceiling=eave-.16;
    counter.storey=feet+floorH-.12;
  }
  return true;
}
