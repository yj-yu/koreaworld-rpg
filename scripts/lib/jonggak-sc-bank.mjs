// SC First Bank, 47 Jong-ro. Local +z points along the short return
// towards Jong-ro. The chamfer faces the intersection. References and
// estimates are recorded in contributions/assets/jonggak-sc-bank.json.
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';

const granite=0xdddcd4,shade=0xa3adb2,chalk=0xf2f0e7,cap=0xb8c1c2;
const silver=0x9daeb1,slate=0x435968,ink=0x172f41;
const podium=22.12,deck=93.2,head=87.6;
const fix=v=>+v.toFixed(3);
const letters={
  H:'11 1a/91 9a/25 85',
  제:'11 51/32 36 19/36 59/55 65/71 7a/91 9a',
  일:'21 51 62 64 55 25 14 12 21/81 85/27 87 88 28 2a 8a',
  은:'31 71 82 83 74 34 23 22 31/16 96/28 2a 8a',
  행:'21 41/13 53/25 45 56 47 27 16 25/71 76/84 94/91 96/38 78 89 7a 3a 29 38',
};

// Day reflections and each group's office lights share an atlas, with a
// separate palette for the night channels. All patterns are procedural.
function paint(cell){
  const shade=(c,k)=>c.map(v=>Math.min(255,Math.max(0,Math.round(v*k))));
  const blend=(a,b,k)=>a.map((c,i)=>Math.round(c*(1-k)+b[i]*k));
  const band=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
  const roll=(x,y)=>((Math.imul(x+47,18721)^Math.imul(y+239,70583))>>>0)%769/769;
  cell('office',0,0,388,242,(u,v,i,j)=>{
    const row=Math.floor(j/14),bay=Math.floor(i/16),x=i%16,y=j%14;
    const noise=roll(bay,row),group=roll(Math.floor((bay+row%3)/3),row+19);
    const reflected=.48+.084*Math.sin(Math.floor(u*8)*17)+.13*(u>.7);
    const glare=band(u,.36+.03*v,.105)+.42*band(u,.895,.021);
    const sky=[67,132,150],deep=[22,55,70];
    let day=blend(deep,sky,.63-.53*v+.23*glare+.11*noise);
    if(v>reflected)day=shade(day,.63+(j%4===0||i%7===1 ? .2 : 0));
    const lit=group>.53 && noise>.11;
    let night=lit?shade(group>.72?[255,206,142]:[185,216,222],.69+.24*noise):[5,12,18];
    if(y<2+Math.floor(noise**3*8)){
      day=shade(day,1.36);
      night=shade(night,.58);
    }
    if(y===4 || y===5 && noise<.6)night=shade(night,1.29);
    if(x===0 || y===2 || y===11)return [[43,66,75],[6,14,18]];
    if(y<2 || y>11)return [[57,88,95],[6,16,21]];
    if(y===8 || x===8)return [shade(day,.66),shade(night,.35)];
    if(x>9 && noise<.45 && y>7)night=shade(night,.52);
    return [day,night];
  });
  // Long reflections on the three-storey glass wall. A line of ceiling
  // lights and the two inner gallery rails remain visible after dark.
  cell('hall',0,246,196,164,(u,v,i,j)=>{
    const bay=i%16,d=Math.abs(u-.5);
    const gleam=.62*band(u,.21+.1*v,.078)+.43*band(u,.81,.05);
    const lamp=band(bay,7.5,3.1)*(band(v,.105,.019)+.57*band(v,.415,.012));
    const reflection=v>.54+d*.27 ? .42 : 0;
    let day=blend([21,62,67],[103,172,168],.53+gleam*.6-reflection);
    let night=shade([238,201,148],.25+.34*(1-v)+lamp*.88+.09*Math.cos(u*50));
    if(bay<2 || v>.91+d*.04)return [[49,75,77],[25,36,41]];
    if(j===52 || j===106)return [[147,168,163],[180,152,116]];
    if(j%54>47 || bay===11 && v>.52){
      day=shade(day,.65);
      night=shade(night,.33);
    }
    return [day,night];
  });
  // Dawn ripples across the three panels in one strip of light.
  cell('display',200,246,212,108,(u,v,i,j)=>{
    const r=Math.sin(u*12.2-v*.53),d=v-.57-.19*r;
    const glow=band(d,0,.064)+.53*band(d,-.14,.024);
    const rim=band(d,.133,.015)+.46*band(d,.194,.012);
    const a=blend([11,36,70],[29,137,164],.25+.5*u+.2*Math.cos(v*6));
    const c=blend(a,[168,247,229],Math.min(1,glow));
    const out=blend(c,[255,193,119],rim);
    const led=i%6===0 || j%6===0 ? .78 : 1;
    return [shade(out,.92*led),shade(out,1.04*led)];
  });
}

// Join only the shared wall. The northern outline ends 0.1 m short of
// the western return on the atrium polygon. Keep both survey records.
function sitePlan({x,z,ry},rings){
  const c=Math.cos(ry),s=Math.sin(ry);
  const [a,b]=rings.map(pts=>Array.from({length:pts.length/2},(_,i)=>{
    const u=pts[i*2]-x,v=pts[i*2+1]-z;
    return [fix(u*c-v*s),fix(v*c+u*s)];
  }));
  return [a[0],a[1],a[2],b[0],b[1],b[2],b[3],b[4],a[4],a[5]];
}

// Deep granite mullions run the full height between the podium and
// crown. A pair of narrow lights sits behind each reveal.
function tower(k){
  const bounds=[-28.45,29.59,-22.36,11.23];
  const walls=k.tier(k.rect(...bounds),podium-.065,deck,0x87938d);
  for(const [i,w] of walls.entries()){
    const L=w.length,m=L/2,n=i%2?10:18,pier=1.26;
    const pitch=(L-2*pier)/n,start=i%2?11:i===2?0:6;
    w.surface(.021,L-.021,podium-.065,head,0,k.uv('office',start/24,(start+n)/24));
    for(let j=0;j<=n;j++){
      const s=pier+j*pitch,broad=j%3===0,width=broad ? .473 : .336;
      const l=j?s-width:0,r=j<n?s+width:L;
      const d=broad ? .526 : .414;
      w.extrusion(l,r,podium-.04,head-.04,-.014,d,granite,chalk,shade);
      w.surface(l+.037,l+.089,podium+.03,head,d+.012,chalk);
      w.surface(r-.11,r-.044,podium+.03,head,d+.016,shade);
      k.detail(()=>{
        for(let row=1;row<17;row++){
          const y=podium+row*(head-podium)/17;
          w.surface(l+.012,r-.012,y-.022,y+.024,d+.024,shade);
        }
      });
      if(j===n)continue;
      const c=s+pitch/2;
      w.extrusion(c-.056,c+.056,podium,head,-.013,.106,slate,silver);
      k.detail(()=>w.surface(c-.019,c+.019,podium,head,.122,silver));
    }
    for(let row=1;row<17;row++){
      const y=podium+row*(head-podium)/17;
      w.extrusion(pier,L-pier,y-.139,y+.128,-.01,.096,ink,slate,slate);
      k.detail(()=>w.surface(pier,L-pier,y-.109,y-.058,.112,silver));
    }
    // Carry the solid crown around all four corners. Only the wall
    // overlooking the intersection carries the illuminated place name.
    w.surface(0,L,head,deck,0,granite);
    w.extrusion(.01,L-.01,head-.14,head+.251,-.02,.61,chalk,cap,slate);
    w.extrusion(.01,L-.01,deck-.62,deck-.14,-.015,.35,granite,chalk,shade);
    for(let j=1;j<n;j++){
      const s=pier+j*pitch;
      w.surface(s-.022,s+.022,head+.25,deck-.61,.013,shade);
    }
    if(i===2){
      k.nameplate(w,m+9.13,head+2.57,.072,1.57,'STANDARD');
      k.nameplate(w,m+9.13,head+.63,.072,1.57,'CHARTERED');
      k.nameplate(w,m-8.48,head+.986,.072,2.88,'SC제일은행');
    }
    const cut=i%2 ? .24 : -.035;
    k.edge(w,cut,L-cut,deck,.82);
  }
  k.proxy(bounds,6.5,deck,0xa1afb0);
}

function lowerFloors(k,plan,grade){
  k.volume(plan,-3,podium);
  k.roof(plan,podium,0x85938c);
  const sides=k.sides(plan);
  // The two streamed 6.5 m walls stay active. Keep the glass 48 mm
  // outboard, mitring at each corner, clear of the street signs.
  const glazing=k.sides(plan.map(([x,z],i)=>{
    const a=sides[(i+sides.length-1)%sides.length],b=sides[i];
    const m=.048/(1+a.dx*b.dx+a.dz*b.dz);
    return [x+(a.dz+b.dz)*m,z-(a.dx+b.dx)*m];
  }));
  for(const [i,w] of sides.entries()){
    const L=w.length,n=Math.max(1,Math.round(L/3.36)),pitch=L/n;
    // The south diagonal is the triple-height atrium. The north
    // return carries five original panels and two projecting signs.
    const hall=i===3;
    const base=hall?14.6:7.4;
    const pane=glazing[i];
    const glass=hall?'hall':'lobby';
    for(let j=0;j<n;j++){
      const a=j*pane.length/n,b=(j+1)*pane.length/n;
      const p=t=>pane.p(t,grade(pane.p(t,0))-.51);
      const m=hall?n:6;
      k.face([p(a),pane.p(a,base),pane.p(b,base),p(b)],k.uv(glass,(j%m)/m,(j%m+1)/m));
    }
    for(let j=0;j<=n;j++){
      const t=j*pitch;
      if(hall && Math.abs(t-L/2)<13.4)continue;
      const wide=!j || j===n || j%3===0,s=wide ? .38 : .069;
      const l=Math.max(t-s,.009),r=Math.min(L-.009,t+s);
      const y=grade(w.p(t,0))-.53;
      w.extrusion(l,r,y,base,-.01,wide ? .119 : .086,wide?granite:slate,silver);
      if(wide)k.detail(()=>{
        for(let y0=y+1.31;y0<base-.1;y0+=1.31)
          w.surface(l+.018,r-.018,y0,y0+.027,.13,shade);
      });
    }
    // Working shopfront is below. The visible upper lintel stays
    // above the tallest projecting sign even on the uphill corner.
    w.extrusion(.008,L-.008,base,base+.65,-.035,.34,granite,chalk,shade);
    w.surface(0,L,base+.51,podium,0,k.uv('office',0,n/24,.99,.99-(hall?2:4)/17));
    const a=base+.65,b=podium-.703;
    for(let j=0;j<=n;j++){
      const s=j*pitch,l=Math.max(0,s-.431),r=Math.min(L,s+.431);
      w.extrusion(l,r,a-.03,b+.03,-.01,.29,granite,chalk,shade);
      w.surface(l+.026,l+.119,a,b,.301,shade);
    }
    const floors=hall?2:4;
    for(let j=1;j<floors;j++){
      const y=a+(b-a)*j/floors;
      w.extrusion(.016,L-.016,y-.128,y+.14,.014,.188,cap,chalk,shade);
    }
    w.extrusion(.008,L-.008,b,podium+.032,-.03,.393,granite,chalk,shade);
    if(i>=2 && i<=7)k.edge(w,.13,L-.13,podium,.84);
  }
  // The two lower blocks step back along the diagonal of the lobby.
  k.proxy([-32.2,20.7,10.76,23.7],6.5,podium,0x8faaa6);
  k.proxy([-25.33,.1,23.7,45.4],6.5,podium,0x8faaa6);
  return sides[3];
}

// Bank the outer bays around the three-storey diagonal glass wall.
// All distances are tangents along the chamfer or depths out from it.
function entrance(k,w,coll,grade,world){
  const m=w.length/2;
  const at=(s,d,y=0)=>w.p(m+s,y,d);
  const face=(a,b,y,Y,d,c)=>w.surface(m+a,m+b,y,Y,d,c);
  const rib=(a,b,y,Y,d,D,c,t=c,u=c)=>w.extrusion(m+a,m+b,y,Y,d,D,c,t,u);
  const lid=(a,b,y,d,D,c)=>w.cap(m+a,m+b,y,d,D,c);
  const volume=(a,b,d,D,low,h,lift=false)=>{
    const pts=[[a,d],[b,d],[b,D],[a,D]].map(([u,v])=>{
      const [x,,z]=at(u,v);
      return [fix(x),fix(z)];
    });
    coll.unshift({pts,low:fix(low),h:fix(h),lift});
  };
  const porch=[...world(at(0,1.23)).map(fix),6.4];
  const ground=grade(at(0,1.23)),sill=u=>grade(at(u,.366));
  const high=ground+4.71,low=high-.746;
  // The glass wall has a pitched return at its upper transom.
  for(let i=-6;i<=6;i++){
    const x=i*2.2;
    const y=Math.abs(i)<=2 ? high : sill(x)-.51;
    rib(x-.083,x+.083,y,12.79,-.033,.286,slate,silver);
    k.detail(()=>face(x-.027,x+.027,y+.03,12.76,.298,silver));
    if(i<6){
      const r=x+2.2;
      k.face([at(x,.273,12.68),at(x,.066,14.62),at(r,.066,14.62),at(r,.273,12.68)],
        k.uv('reveal',0,1,.55,.16));
    }
    const slope=(t,d)=>[at(t,d+.273,12.66),at(t,d+.066,14.62)];
    k.face([...slope(x-.073,.042),...slope(x+.073,.042).reverse()],silver);
  }
  for(const y of [high+.23,8.81,12.68]){
    rib(-13.46,13.46,y-.104,y+.128,.013,.319,slate,silver);
    face(-13.42,13.42,y+.023,y+.081,.33,cap);
  }
  for(const dir of [-1,1]){
    // Dressed granite bookends, a dark plinth and recessed wall lights.
    for(const s of [5.21,13.67]){
      const t=dir*s,y=sill(t),d=s>6 ? .43 : .613;
      rib(t-.45,t+.45,y-.47,14.69,-.028,d,granite,chalk,shade);
      rib(t-.466,t+.466,y-.49,y+.57,d-.11,d+.057,slate,silver);
      for(let j=1;j<11;j++){
        const a=y+.56+1.18*j;
        face(t-.45,t+.45,a,a+.026,d+.012,shade);
      }
      rib(t-.144,t+.144,y+1.74,y+3.63,d-.018,d+.111,slate,silver);
      face(t-.071,t+.071,y+1.84,y+3.53,d+.122,k.uv('light'));
      volume(t-.45,t+.45,-.031,d,y-.52,14.69);
    }
    const b=4.18*dir;
    rib(b-.073,b+.073,sill(b)-.52,low+.22,-.021,.316,silver);
  }
  // Deep portal. Close the inside face of the fascia and the soffit
  // between the two outer stone posts, including the lit address return.
  const a=5.61;
  rib(-a,a,low+.057,high-.053,-.016,4.19,slate,silver,ink);
  rib(-a-.074,a+.074,low,high,4.11,4.382,slate,cap,ink);
  face(a+.074,-a-.074,low,high,4.11,slate);
  for(const side of [-1,1]){
    const x=side*a;
    rib(x-.076,x+.076,low+.018,high-.017,.042,4.194,cap,chalk,slate);
    face(x+.076*side,x-.076*side,low+.08,high-.08,.048,slate);
  }
  face(-a+.043,a-.043,low+.039,low+.13,4.394,silver);
  k.nameplate(w,m,low+.176,4.443,.488,'SC제일은행');
  k.nameplate(w,m+3.71,sill(3.71)+1.69,.076,.36,'47');
  for(let j=-6;j<=6;j++){
    const s=j*.758;
    lid(s-.336,s+.336,low+.041,4.075,.341,0x829297);
    for(const d of [1.32,3.5]){
      lid(s-.236,s+.236,low+.027,d+.131,d-.131,ink);
      lid(s-.197,s+.197,low+.012,d+.085,d-.085,k.uv('light'));
    }
    k.detail(()=>lid(s-.019,s+.019,low+.029,3.18,1.65,cap));
  }
  volume(-a-.074,a+.074,.048,4.382,low,high,0);
  volume(-4.66,4.66,-.038,.318,ground-.82,low+.26,0);

  // Three pairs of automatic glass doors, each with a sensor above
  // the meeting rail. A separate saddle follows the grade of each leaf.
  const width=1.087,y=sill(0),head=y+2.86;
  rib(-3.45,3.45,head,head+.276,-.03,.417,slate,silver);
  for(const i of [-2,0,2]){
    const u=i*width;
    rib(u-.164,u+.164,head+.038,head+.233,.404,.518,ink,cap);
    face(u-.088,u+.088,head+.081,head+.136,.53,k.uv('light'));
  }
  for(let j=-3;j<=3;j++){
    const s=j*width,t=j%2===0 ? .031 : .061;
    rib(s-t,s+t,sill(s)-.41,head+.019,-.023,.362,slate,silver);
    k.detail(()=>face(s-.014,s+.014,sill(s)+.23,head-.01,.376,cap));
    if(j===3)break;
    const b=s+width;
    const p=(t,d,h)=>at(t,d,sill(t)+h);
    k.face([p(s,.03,.068),p(b,.03,.068),p(b,.379,.068),p(s,.379,.068)],cap);
    k.face([p(s,.379,-.32),p(s,.379,.068),p(b,.379,.068),p(b,.379,-.32)],shade);
    k.face([p(s,.338,.034),p(s,.338,.194),p(b,.338,.194),p(b,.338,.034)],slate);
    face(s,b,sill(s)-.46,head,.318,k.uv('lobby',(j+3)/6,(j+4)/6,.988,.43));
    face(s+.068,b-.068,y+1.105,y+1.18,.339,cap);
    k.detail(()=>{
      face(s+.076,b-.076,y+1.218,y+1.249,.339,cap);
      face(s+.093,b-.093,head+.213,head+.242,.433,k.uv('light'));
    });
  }
  return porch;
}

// TRL gives a 16 m by 8 m display. Keep its steel back and feet
// visible from the terrace. The display has no borrowed advertising.
function display(k,w){
  // J-LIVE replaced the original flat board. Keep the 17 m centre on
  // the atrium axis. Split the remaining 26.9 m equally between the
  // returns. The angle and the 76 cm parapet setback are estimates.
  const mid=w.length/2,base=podium+.94,top=base+10.9;
  const half=8.5,wing=13.45,bend=42*Math.PI/180;
  const dx=half+wing*Math.cos(bend),drop=wing*Math.sin(bend);
  const vertex=(s,d)=>{
    const [x,,z]=w.p(mid+s,0,-.76-d);
    return [x,z];
  };
  const path=[vertex(-dx,drop),vertex(-half,0),vertex(half,0),vertex(dx,drop)];
  function skew(strip,half,d,D,y,h,color){
    const [x,,z]=strip.p(strip.length/2,0,(d+D)/2),dz=(D-d)/2;
    k.proxy([x-half,x+half,z-dz,z+dz],y,h,color);
    k.screenAngle(Math.atan2(strip.dz,-strip.dx));
  }
  skew(w,dx+.52,-15.8,-.16,-7,podium,0x8faaa6);
  let start=0;
  for(let i=0;i<3;i++){
    const panel=k.strip(path[i],path[i+1]),L=panel.length;
    const {surface,extrusion,p}=panel;
    // A continuous folded casing needs mitred caps. End faces
    // or overlapping horizontal surfaces would flash at the folds.
    const left=d=>i===0?0:-d*Math.tan(bend/2);
    const right=d=>i===2?L:L+d*Math.tan(bend/2);
    function frame(a,b,y,Y,d,D,c,t=c){
      if(a!==0 || b!==L){
        extrusion(a,b,y,Y,d,D,c,t,ink);
        surface(b,a,y,Y,d,c);
        return;
      }
      surface(left(D),right(D),y,Y,D,c);
      surface(right(d),left(d),y,Y,d,c);
      const cap=h=>[p(left(d),h,d),p(right(d),h,d),p(right(D),h,D),p(left(D),h,D)];
      k.face(cap(Y),t);
      k.face(cap(y).reverse(),ink);
      if(i===0)panel.end(0,y,Y,d,D,c);
      if(i===2)panel.end(L,y,Y,D,d,c);
    }
    function volume(d,D,y,h){
      const pts=[[left(d),d],[right(d),d],[right(D),D],[left(D),D]].map(([s,r])=>{
        const [x,,z]=p(s,0,r);
        return [x,z];
      });
      k.volume(pts,y,h);
    }
    frame(0,L,podium-.042,base-.134,-1.183,.244,shade,cap);
    volume(-1.183,.244,podium,base-.134);
    frame(0,L,base-.15,top+.159,-.73,-.024,ink,slate);
    surface(0,L,base,top,0,k.uv('display',start/43.9,(start+L)/43.9));
    volume(-1.032,.005,base-.15,top+.159);
    // Keep a single continuous image at both folds. A top rail and
    // vertical stiffeners are visible from the offices and the roof.
    const bays=i===1?8:6;
    for(let j=0;j<=bays;j++){
      const x=.56+j*(L-1.12)/bays;
      frame(x-.089,x+.089,base-.159,top+.124,-.986,-.686,slate,silver);
    }
    for(const y of [base+.14,base+5.45,top-.14])
      frame(.47,L-.47,y-.064,y+.064,-1.028,-.721,slate,silver);
    for(const y of [base-.017,top+.017])
      frame(0,L,y-.044,y+.044,-.034,.033,ink,silver);
    skew(panel,L/2,-1.07,.055,podium,top+.159,ink);
    start+=L;
  }

  // Estimate a non-slip service path behind the display and a pair
  // of drain covers on the exposed membrane. All are flush finishes.
  // Keep the glass atrium, parapet and outside silhouette clear.
  const pads=(A,B,n)=>{
    const row=k.strip(A,B),step=row.length/n;
    for(let j=0;j<n;j++){
      row.cap(j*step+.024,(j+1)*step-.024,podium+.023,-.66,.66,
        [0xadb5ac,0xa4aea8,0xb3bab0,0xa3ada5][j%4]);
    }
  };
  pads([-18.5,11.5],[-18.5,38.98],19);
  pads([-17.82,27.8],[8.91,27.8],19);
  pads([-17.82,38.3],[-4.5,38.3],10);
  pads([8.18,27.12],[8.18,14.4],9);
  k.detail(()=>{
    for(const [x,z] of [[-26.8,16],[-15.5,43.4]]){
      const grating=k.strip([x-.57,z],[x+.57,z]);
      grating.cap(0,1.14,podium+.019,-.35,.35,slate);
      for(let j=0;j<9;j++)grating.cap(.057+.123*j,.104+.123*j,podium+.033,-.34,.34,silver);
    }
  });
}

function rooftop(k,h){
  const rim=[-10.55,7.45,-11.9,.9];
  const plan=k.rect(...rim);
  k.volume(plan,deck-.04,h,0);
  const edges=k.sides(plan);
  for(const [j,w] of edges.entries()){
    const L=w.length;
    w.surface(0,L,deck-.04,h,0,shade);
    if(j===1)continue;
    w.surface(.72,L-.72,deck+.57,h-.66,.026,k.uv('vent'));
    w.extrusion(.026,L-.026,h-.485,h-.061,-.016,.201,granite,chalk,slate);
    for(let i=1;i<=4;i++){
      const a=i*L/5;
      w.extrusion(a-.091,a+.091,deck+.38,h-.437,-.015,.125,silver,cap);
    }
  }
  const xs=[-10.55,-10.21,-10.06,6.96,7.11,7.45];
  const zs=[-11.9,-11.56,-11.41,.41,.56,.9];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const c=Math.min(i,j,4-i,4-j);
    k.roof(k.rect(xs[i],xs[i+1],zs[j],zs[j+1]),h,[cap,chalk,0x819489][c]);
  }
  k.proxy(rim,deck,h,shade);
  roofStairs(k,[7.45,-5.5],[1,0],deck,h,{from:4,to:16,clearance:2.51});
  for(const z of [-13.1,1.55]){
    k.plant(-20.12,z,8.35,8.14,deck,2.68);
    k.volume(k.rect(-24.295,-15.945,z-4.07,z+4.07),deck,deck+2.68);
  }
  k.proxy([-24.295,-15.945,-17.17,5.62],deck,deck+2.68,slate);
  return [-1.55,-5.5];
}

export async function jonggakBank(site,rings){
  const kit=officeKit({...site,letters,blueGlass:true,joinLetters:true,strokeRadius:.48,
    encodeAtlas:splitPalette},paint);
  const coll=[],far=[],walls=[];
  const k={...kit,...roofTerraces(kit,coll,far,walls),screenAngle:a=>far.at(-1).push(a)};
  const {x,z,ry,ground}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const grade=p=>ground(...world(p))-base;
  const wall=lowerFloors(k,sitePlan(site,rings),grade);
  const porch=entrance(k,wall,coll,grade,world);
  display(k,wall);
  tower(k);
  const landing=rooftop(k,site.h);
  return {asset:await kit.finish(),coll,far,walls,porch,landing};
}
