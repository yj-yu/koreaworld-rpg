// 목포 고하도 전망대. The 11.2 by 10.4 m footprint follows OSM way
// 1203890632. The Korea Tourism Organization's ground and aerial views
// show the alternating hull ends, south stair, sea doors and upper lookout.
// The landings and the routes across the exhibition rooms are estimates.
import { model, at, hidden } from './steel.js';

const { sin, cos, min, max, hypot, PI }=Math;
const cedar=0xc0743f, pine=0xde924d, amber=0xe6a163, plank=0xc47a44, copper=0xae582c;
const oak=0x814525, dark=0x623923, iron=0x403b39, rivet=0x899398, brass=0xc59a65;
const glass=0x304c61, light=0x5d7b8e, floor=0x776d63, grey=0x8b8a86;
const A=3.08, H=3, roof=7*H;
const corner=[[-5.92,5.16],[-5.92,3.04],[-3.49,5.16],[-3.49,3.04]];
const survey=[...corner,[-5.58,-5.2],[5.58,-5.2],[5.58,5.2],[5.58,0],[-5.58,0],[0,0]];
function frame(xz){
  const [x,z]=xz(34.777924275,126.3592348);
  return {x,z,u:cos(.068),v:sin(.068)};
}
export function samples({xz}){
  const f=frame(xz);
  return survey.map(p=>at(f,...p));
}

export function build({THREE,x,z,xz,height}){
  const f=frame(xz), kit=model(THREE,x,z);
  const levels=samples({xz}).map(p=>height(...p));
  // The footpath enters from the uphill, southwest corner. Keep its sill
  // just above the hill while the northeast foundation meets the cliff.
  const base=max(...levels.slice(0,4))+.055;
  const origin=(f.x-x)*f.u+(f.z-z)*f.v;
  const view=(swap=false,d=1,r=1)=>tools(kit,f,base,swap,d,r);
  entrance(view,min(...levels)-base-.74);
  for(let i=1;i<=6;i++) room(view,i);
  // Each flight in the frame of the hull it follows. The upper doors
  // alternate to clear the projecting glass ends on the next storey.
  const stairs=[[false,1,1],[false,1,-1],[true,1,-1],[false,-1,-1],
    [true,-1,-1],[false,1,-1],[true,1,1]];
  stairs.forEach(([swap,d,side],i)=>flight(view(swap,d,side),i,swap,d,origin,base));
  lookout(view);
  return {...kit.finish(),axis:[f.u,f.v],datum:base};
}

// s is along a vessel or a stair, w points out to its rail. Both frames
// use the same position, normal and colour buffers.
function tools({block,face,solid},f,y,swap,d,r) {
  const g=swap?{...f,u:-f.v*d,v:f.u*d}:{...f,u:f.u*d,v:f.v*d};
  const side=swap?-d*r:d*r;
  const point=(s,w)=>at(g,s,w*side);
  const p=(s,w,h)=>[g.x+g.u*s-g.v*w*side,y+h,g.z+g.v*s+g.u*w*side];
  function box(a,b,c,e,h,t,k,omit=0){
    const l=side===1?c:-e, u=side===1?e:-c;
    // Keep the hidden sides relative to the doorway when a ship is mirrored.
    if(side<0 && !!(omit&hidden.left)!==!!(omit&hidden.right))omit^=hidden.left|hidden.right;
    block(g,a,b,l,u,y+h,y+t,k,false,l,u,false,omit);
  }
  function wall(a,b,c,e,h,t){
    const pts=[point(a,c),point(b,c),point(b,e),point(a,e)];
    return solid(side===1?pts:pts.reverse(),y+h,y+t);
  }
  function plate(a,b,c,e,h,t){
    const part=wall(a,b,c,e,h,t);
    part.walkableRoof=true;
    return part;
  }
  function deck(a,b,c,e,h,k=plank,omit=0){
    box(a,b,c,e,h-.145,h,k,omit);
    return plate(a,b,c,e,h-.145,h);
  }
  function panel(a,b,c,h,t,k){
    face(p(a,c,h),p(b,c,h),p(b,c,t),p(a,c,t),k);
  }
  // An inclined timber with fixed width in plan.
  function beam(a,b,c,e,h,t,width,depth,k){
    const u=b-a,v=e-c,q=width/(2*hypot(u,v)),x=q*v,z=-q*u;
    const P=p(a-x,c-z,h),Q=p(a+x,c+z,h),R=p(b+x,e+z,t),S=p(b-x,e-z,t);
    const up=([a,b,c])=>[a,b+depth,c];
    face(P,Q,R,S,k);face(up(P),up(S),up(R),up(Q),k);
    face(P,S,up(S),up(P),k);face(Q,up(Q),up(R),R,k);
  }
  // Corners already have posts on the adjacent run. Skip one or both.
  function guard(a,b,c,e,h,t=h,joined=0){
    const length=hypot(b-a,e-c),n=Math.ceil(length/.233);
    beam(a,b,c,e,h+.98,t+.98,.068,.075,copper);
    beam(a,b,c,e,h+.72,t+.72,.033,.035,oak);
    for(let i=joined===2?1:0;i<=(joined?n-1:n);i++){
      const s=a+(b-a)*i/n,w=c+(e-c)*i/n,l=h+(t-h)*i/n;
      const q=(i===0||i===n) ? .043 : .016,dx=(b-a)*q/length,dz=(e-c)*q/length;
      face(p(s-dx,w-dz,l),p(s+dx,w+dz,l),p(s+dx,w+dz,l+1),p(s-dx,w-dz,l+1),oak);
      if(i===0||i===n)face(p(s-dz,w+dx,l),p(s+dz,w-dx,l),p(s+dz,w-dx,l+1),p(s-dz,w+dx,l+1),oak);
    }
    // A lower doorway and landing pass underneath the west flight.
    const under=t>h&&swap&&d<0;
    if(under){
      wall(a-.043,.26,c-.043,e+.043,h-.18,h+2.12);
      wall(.26,b+.043,c-.043,e+.043,h+.82,t+1.055);
    }else wall(min(a,b)-.043,max(a,b)+.043,min(c,e)-.043,max(c,e)+.043,h-.18,t+1.055);
  }
  return {p,box,wall,plate,deck,panel,face,beam,guard};
}

function flight({p,box,plate,deck,face,beam,guard,wall},i,swap,d,origin,base){
  const h=i*H,t=h+H;
  // The west stair returns over its previous landing. Start 20 cm
  // earlier so a person at its rail can still get through underneath.
  const start=i===4?-1.79:i?-1.59:-3.49,end=i===4?3.6:i?3.8:1.62;
  const inner=A,outer=5.13,n=20;
  const q=j=>start+(end-start)*j/n;
  if(!i){
    deck(-5.92,start,inner,outer,h,grey,hidden.bottom);
    guard(-5.92,start,outer,outer,h);
  }else if(i<5){
    deck(-A,start,inner,outer,h,plank,hidden.left);
    guard(-A,start,outer,outer,h);
    guard(-A,-A,inner,outer,h,h,1);
  }
  if(i===0){
    deck(end,3.37,inner,outer,t);
    guard(end,3.37,outer,outer,t);
    guard(3.37,3.37,inner,outer,t,t,1);
  }else if(i===6){
    deck(end,5.55,inner,outer,t);
    guard(end,5.55,outer,outer,t);
    guard(5.55,5.55,inner,outer,t,t,1);
  }else{
    deck(end,5.55,1.59,outer,t);
    deck(A,end,1.59,A,t,plank,hidden.start|hidden.end);
    guard(end,5.55,outer,outer,t);
    if(i===4){
      for(const s of [3.83,5.01]){
        box(s-.075,s+.075,4.975,5.125,h,t-.144,pine,hidden.top|hidden.bottom);
        wall(s-.075,s+.075,4.975,5.125,h,t-.144);
      }
    }else beam(A,5.34,A,4.94,h+1.24,t-.29,.16,.147,copper);
    guard(5.55,5.55,1.59,outer,t,t,2);
    if(i<4)guard(A,5.55,1.59,1.59,t);
    else guard(outer,5.55,1.59,1.59,t);
  }
  // Along the shared coast axis, a single continuous ramp follows the
  // timber treads. Perpendicular stairs use the modelled 15 cm risers.
  if(!swap){
    const part=plate(start,end,inner,outer,h-.28,t);
    part.rise=[origin+d*start,base+h,origin+d*end,base+t];
    part.thickness=.24;
  }
  for(let j=0;j<n;j++){
    const a=q(j),b=q(j+1),z=h+H*j/n,k=h+H*(j+1)/n;
    if(swap)plate(a,b,inner,outer,k-.31,k);
    face(p(a,inner,z),p(a,outer,z),p(a,outer,k),p(a,inner,k),oak);
    face(p(a,inner,k),p(b,inner,k),p(b,outer,k),p(a,outer,k),j%2?plank:cedar);
    face(p(a,inner,k+.004),p(a+.032,inner,k+.004),p(a+.032,outer,k+.004),p(a,outer,k+.004),amber);
  }
  face(p(start,inner,h-.19),p(start,outer,h-.19),p(end,outer,t-.19),p(end,inner,t-.19),dark);
  for(const w of [inner+.039,outer-.039]){
    beam(start,end,w,w,h-.235,t-.235,.104,.39,copper);
    guard(start,end,w,w,h+.11,t+.11);
  }
}

function entrance(view,low){
  const {box,wall}=view();
  // The dark cafe plinth under the light timber grid. Stone supports run
  // down into the hillside to avoid floating on either resolution of DEM.
  box(-5.86,5.58,-5.12,3.07,low,-.12,grey,hidden.bottom);
  wall(-5.86,5.58,-5.12,3.07,low,-.12);
  box(-5.92,-3.48,3.07,5.14,low,-.143,grey,hidden.bottom);
  wall(-5.92,-3.48,3.07,5.14,low,-.143);
  box(-5.84,4.85,-4.32,3.08,-.13,2.71,iron,hidden.top);
  wall(-5.84,4.85,-4.32,3.08,-.13,2.82);
  box(-5.9,5.58,-5.12,3.19,2.71,2.86,iron);
  for(const [swap,side,extent,a,b,n] of [[false,1,3.08,-5.79,4.74,9],[true,-1,5.84,-4.22,3.06,6],
    [false,-1,4.32,-5.76,4.76,9],[true,1,4.85,-4.2,3.01,6]]){
    const {panel,box}=view(swap,1,side);
    const pane=(b-a)/n;
    for(let j=0;j<n;j++){
      const s=a+j*pane;
      panel(s,s+pane-.062,extent+.015,.055,2.55,j%2?glass:0x25363c);
      panel(s,s+pane-.062,extent+.021,1.66,2.47,0x40525a);
    }
    box(a,b,extent,extent+.14,2.59,2.76,iron);
  }
  box(-4.21,-4.167,3.119,3.175,.83,1.37,rivet);
  box(-4.29,-4.205,3.12,3.188,1.07,1.13,brass);
  for(const u of [-5.42,5.34]){
    box(u-.108,u+.108,-5.05,-4.84,-.14,2.85,iron,hidden.top|hidden.bottom);
    wall(u-.108,u+.108,-5.05,-4.84,-.14,2.85);
  }
}

// A protruding end looks out through a single large window. On the next
// tier the projections turn a quarter turn, exposing the stair landings.
function room(view,i){
  const h=i*H, alongZ=i%2===0, hand=i===3||i===4?-1:1;
  view().deck(-A,A,-A,A,h,i%2?floor:0x847970,i===1?hidden.bottom:0);
  for(const side of [-1,1]){
    const wall=view(alongZ,1,side);
    const door=alongZ?-1:side*hand;
    const closed=side>0&&(i===4||i===5)||side<0&&i===6;
    const left=!closed&&door<0, right=!closed&&(door>0||i===4);
    const a=left?-1.49:-A, b=right?1.49:A;
    wall.box(a,b,A-.13,A,h,h+H-.145,oak,hidden.top|hidden.bottom);
    wall.wall(a,b,A-.13,A,h,h+H-.145);
    siding(wall,a,b,A,h,Math.round((b-a)/1.5));
    for(const end of [-1,1]){
      if(end<0?!left:!right)continue;
      const c=end>0?1.49:-A,e=end>0?A:-1.49;
      wall.box(c,e,A-.18,A+.034,h+2.38,h+H-.145,copper,hidden.top|hidden.bottom);
      wall.box(c,e,A-.194,A+.051,h+2.37,h+2.45,brass);
      for(const x of [c+.036,e-.036])
        wall.box(x-.035,x+.035,A-.17,A+.037,h,h+2.38,dark,
          hidden.top|hidden.bottom|(Math.abs(x)>A-.05?hidden.left:0));
    }
    // Recessed panels inside the walk-through galleries.
    for(const m of [.27,.73]){
      const x=a+m*(b-a);
      wall.panel(x-.66,x+.66,A-.139,h+.69,h+2.07,dark);
      wall.panel(x-.615,x+.615,A-.148,h+.75,h+2.01,0x594840);
      wall.panel(x-.53,x+.53,A-.152,h+1.74,h+1.78,brass);
    }

    const out=side*hand*(alongZ?1:-1);
    const end=view(!alongZ,out,side);
    end.box(-A,A,A-.132,A,h,h+H-.145,dark,hidden.top|hidden.bottom);
    end.wall(-A,A,A-.132,A,h,h+H-.145);
    siding(end,-A,0,A,h,2);
    end.panel(.24,A-.23,A-.142,h+.51,h+2.31,glass);
    // Inside the gallery, the upper pane is brighter than the lower glass.
    end.panel(.31,A-.29,A-.151,h+1.77,h+2.25,light);
    for(const t of [.76,1.16])end.panel(.23,A-.22,A-.157,h+t,h+t+.035,brass);
    bow(view(alongZ,side,out),h,side===1&&(i===2||i===6));
  }
}

// Each octagonal opening takes three flat quads, with no centre vertex.
function port(face,ring,k){
  const anchor=ring(0);
  for(let i=1;i<7;i+=2)face(anchor,ring(i),ring(i+1),ring(i+2),k);
}

// Plank rows, corner straps, pintles and alternating circular ports.
function siding({panel,box,p,face},a,b,w,h,n){
  for(let j=0;j<8;j++)
    panel(a,b,w+.016,h+.052+j*.35,h+.378+j*.35,j%2?cedar:plank);
  for(const t of [.09,2.19,2.75])panel(a,b,w+.032,h+t,h+t+.078,pine);
  for(let i=0;i<=n;i++){
    const x=a+.046+i*(b-a-.092)/n;
    box(x-.044,x+.044,w+.017,w+.087,h+.03,h+2.84,copper,hidden.top|hidden.bottom);
    for(const t of [.15,2.08])panel(x-.067,x+.067,w+.092,h+t,h+t+.11,rivet);
  }
  for(let i=0;i<n;i++){
    const x=a+(i+.5)*(b-a)/n;
    panel(x-.057,x+.057,w+.043,h+2.34,h+2.68,dark);
    const end=i%2===0?w+.262:w+.049;
    const ring=(j,s=.141,t=end)=>p(x+s*cos(j*PI/4),t,h+1.32+s*sin(j*PI/4));
    port(face,ring,i%2?iron:0x282629);
    if(i%2===0)for(let j=0;j<8;j++){
      const A=ring(j),B=ring(j+1);
      face(A,B,ring(j+1,.163,w+.021),ring(j,.163,w+.021),iron);
    }
  }
}

function bow({p,face,box,panel,wall,beam},h,beak){
  const b=5.61;
  wall(A,b,0,A,h-.21,h+H-.15);
  box(A,b,0,A,h+.09,h+H-.15,cedar,hidden.bottom|hidden.start);
  for(let i=0;i<9;i++){
    const w=i*A/9,u=(i+1)*A/9;
    const a=p(A,w,h+.04),c=p(b-.55,w,h-.21),d=p(b,w,h+.09);
    face(a,c,p(b-.55,u,h-.21),p(A,u,h+.04),i%2?copper:oak);
    face(c,d,p(b,u,h+.09),p(b-.55,u,h-.21),i%2?plank:copper);
  }
  for(const w of [0,A]){
    const a=p(A,w,h+.04),c=p(b-.55,w,h-.21),d=p(b,w,h+.09);
    face(a,c,d,p(A,w,h+.09),oak);
  }
  for(const w of [A+.015,-.015]){
    for(let i=0;i<7;i++)panel(A,b,w,h+.16+i*.38,h+.512+i*.38,i%2?plank:pine);
    for(const t of [.16,2.66])panel(A,b,w+.008*Math.sign(w),h+t,h+t+.097,copper);
    const back=w>0?hidden.left:hidden.right;
    for(const s of [A+.061,b-.11])box(s-.052,s+.052,w-.056,w+.056,h+.13,h+2.78,copper,hidden.bottom|hidden.top|back);
  }
  const mid=(A+b)*.5;
  box(mid-.046,mid+.046,A+.016,A+.091,h+.13,h+2.78,copper,hidden.bottom|hidden.top);
  for(const s of [mid-.617,mid+.617]){
    panel(s-.058,s+.058,A+.046,h+2.23,h+2.56,dark);
    const ring=j=>p(s+.118*cos(j*PI/4),A+.047,h+1.32+.118*sin(j*PI/4));
    port(face,ring,s<mid?dark:iron);
    for(const t of [.25,1.99]){
      const a=p(s-.492,A+.048,h+t);
      face(p(s-.492,A+.048,h+t+.178),p(s-.31,A+.048,h+t),a,a,rivet);
    }
  }
  const pane=(u,v,a,c,x,k)=>face(p(x,u,h+a),p(x,v,h+a),p(x,v,h+c),p(x,u,h+c),k);
  pane(.081,A-.081,.17,2.77,b+.014,dark);
  pane(.17,A-.17,.238,2.694,b+.022,glass);
  pane(.171,A-.171,1.54,2.69,b+.028,light);
  for(const t of [.71,1.09,1.47])pane(.17,A-.17,t,t+.036,b+.04,brass);
  box(b-.1,b+.12,-.04,A+.04,h+2.734,h+2.83,oak);
  // The short cross-beams curl upwards at the sides of the upper ships.
  if(beak)for(const w of [-.061,-1.66]){
    for(const l of [0,.267]){
      beam(A,A+.74,w,w,h+.23+l,h+.316+l,.127,.233,pine);
      beam(A+.74,A+1.67,w,w,h+.316+l,h+.771+l,.127,.233,pine);
    }
    beam(A,A+.74,w,w,h+.804,h+.89,.146,.07,oak);
    beam(A+.74,A+1.67,w,w,h+.89,h+1.345,.146,.07,oak);
  }
  if(beak){
    beam(A,A+.74,-.861,-.861,h+.23,h+.316,1.58,.12,copper);
    beam(A+.74,A+1.67,-.861,-.861,h+.316,h+.771,1.58,.12,copper);
    box(A+1.61,A+1.73,-1.72,.002,h+.77,h+1.337,copper);
    box(A+1.55,A+1.75,-1.749,.031,h+1.337,h+1.417,oak);
  }
}

// East stair exits beside the south projection. Leave the north-facing
// observation bay and both view corridors through the pergola open.
function lookout(view){
  const {deck,box,p,face,wall}=view();
  deck(-A,A,-A,A,roof,plank);
  deck(-A,0,-5.61,-A,roof,plank,hidden.right);
  deck(0,A,A,5.61,roof,plank,hidden.left);
  const lines=[
    [false,1,-A,0,A],[false,1,0,A,5.61],[false,-1,-A,0,5.61],[false,-1,0,A,A],
    [true,-1,-5.61,A,A],[true,1,-A,3.8,A],[true,1,5.55,5.61,A],
    [true,1,-5.61,-A,0],[true,-1,A,5.61,0]
  ];
  for(const [swap,r,a,b,w] of lines){
    const side=view(swap,1,r),n=Math.max(1,Math.round((b-a)/1.49));
    side.wall(a,b,w-.084,w+.01,roof-.1,roof+1.36);
    // The small rectangular openings go all the way through the timber.
    const post=(u,v)=>side.box(u,v,w-.084,w+.01,roof+.31,roof+1.03,plank,hidden.top|hidden.bottom);
    side.box(a,b,w-.084,w+.01,roof,roof+.31,cedar,hidden.bottom);
    side.box(a,b,w-.084,w+.01,roof+1.03,roof+1.16,cedar,hidden.top);
    let last=a;
    if(b-a>.5)for(let i=0;i<n;i++){
      const x=a+(b-a)*(i+.5)/n;
      post(last,x-.091);
      last=x+.091;
      const d=a+(b-a)*i/n+.043;
      side.panel(d-.043,d+.043,w-.092,roof,roof+1.318,copper);
      side.panel(d-.043,d+.043,w+.017,roof,roof+1.318,copper);
    }
    post(last,b);
    side.box(a,b,w-.119,w+.047,roof+1.16,roof+1.229,amber,hidden.bottom);
    side.beam(a,b,w-.04,w-.04,roof+1.306,roof+1.306,.128,.062,copper);
  }
  for(const u of [-2.67,2.67])for(const v of [-2.58,1.06]){
    box(u-.101,u+.101,v-.101,v+.101,roof,roof+2.87,oak,hidden.top|hidden.bottom);
    wall(u-.101,u+.101,v-.101,v+.101,roof,roof+2.87);
    box(u-.13,u+.13,v-.13,v+.13,roof+2.48,roof+2.74,amber);
    // A tapered lantern faces inward on each post.
    const c=u-Math.sign(u)*.294;
    box(Math.min(c,u),Math.max(c,u),v-.028,v+.028,roof+1.86,roof+1.93,iron,hidden.start|hidden.end);
    const top=p(c,v,roof+2.39), low=p(c,v,roof+1.798);
    const ring=(i,r,y)=>p(c+r*cos(i*PI/3),v+r*sin(i*PI/3),roof+y);
    for(let i=0;i<6;i++){
      const a=ring(i,.083,1.923),b=ring(i,.121,2.257);
      face(a,b,ring(i+1,.121,2.257),ring(i+1,.083,1.923),i%2?0xfff0c0:0xf5d39b);
      face(ring(i,.083,1.923),ring(i+1,.083,1.923),low,low,iron);
      face(ring(i,.147,2.257),ring(i+1,.147,2.257),top,top,iron);
      face(ring(i-.079,.086,1.923),ring(i+.079,.086,1.923),
        ring(i+.079,.125,2.26),ring(i-.079,.125,2.26),iron);
    }
  }
  box(-2.97,2.97,-2.88,1.38,roof+2.806,roof+3,cedar);
  for(let i=0;i<8;i++){
    const u=-2.8+i*.8;
    box(u-.044,u+.044,-2.86,1.36,roof+2.672,roof+2.807,oak,hidden.top);
  }
  // Scalloped eaves frame the bridge to the north and Yudalsan to the east.
  for(const [swap,l,r,n,edges] of [[false,-2.97,2.97,10,[-2.881,1.381]],
    [true,-2.88,1.38,7,[-2.971,2.971]]]){
    const {p,panel}=view(swap);
    for(const v of edges){
      panel(l,r,v,roof+2.80,roof+2.975,pine);
      for(let i=0;i<n;i++){
        const edge=t=>p(l+(r-l)*(i+t)/n,v,roof+2.80-.12*sin(t*PI));
        const a=edge(0),b=edge(.75),c=edge(1);
        face(a,edge(.25),edge(.5),b,pine);
        face(a,b,c,c,pine);
      }
    }
  }
  for(let i=-16;i<=16;i++){
    const v=i*.325;
    const a=v>A?0:-A,b=v<-A?0:A;
    face(p(a,v,roof+.003),p(b,v,roof+.003),p(b,v+.013,roof+.003),p(a,v+.013,roof+.003),oak);
  }
  for(const [u,v] of [[-3.02,-5.55],[3.02,5.55],[-3.02,3.02]])
    box(u-.034,u+.034,v-.034,v+.034,roof+1.09,roof+3.46,brass,hidden.bottom);
}
