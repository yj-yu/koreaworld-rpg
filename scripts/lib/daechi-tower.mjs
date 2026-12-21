// DB Financial Center, 432 Teheran-ro. The near end seen from POSCO
// has two overlapping sheets. Their edges move in opposite directions
// and meet partway up the recessed return, leaving a dark triangular bay.
import { officeKit } from './teheran-office.mjs';

const W=-24.6,N=-10.98,S=10.14;
const inner=13.43,blade=16.4,end=20.42;
const pitch=4.1, top=148.3, base=top-34*pitch,depth=S-N;
const silver=0xb2c1c8,nickel=0x758896,slate=0x33475d,ink=0x182938;
const start=6.1, toe=-8.84, sweep=start-N, lean=9.9;
const fold=t=>start-sweep*t;
const second=t=>toe+lean*t;
const joint=(start-toe)/(sweep+lean);
const y=t=>base+t*(top-base);

export async function dbTower(site) {
  const {face,strip,sides,rect,uv,roof,block,plant,entry,helipad,nameplate,finish}=officeKit(site);
  const coll=[[W,inner,N,S,top,site.ry,5]];
  // Thirty-four office rows above the lobby. The last occupied sill is
  // at 144.2 m. Continue the slab lines around the folded east wall.
  const plan=rect(W,inner,N,S);
  const [,,south,west]=sides(plan);
  function flat(s,a,b) {
    s.surface(0,s.length,base,top,0,uv('office',a,b));
    for(let i=0;i<34;i++) {
      const Y=base+i*pitch;
      s.extrusion(0,s.length,Y,Y+.12,0,.084,slate,nickel);
      s.surface(0,s.length,Y+1.01,Y+1.095,.029,silver);
    }
  }
  flat(south,0,27/32);
  flat(west,.125,.625);
  for(const [s,n] of [[south,27],[west,16]])for(let i=1;i<n;i++) {
    const x=s.length*i/n;
    s.extrusion(x-.043,x+.043,base,top,0,.09,i%4?slate:nickel);
  }
  // Slight bow of the horizontal brise-soleil along the avenue.
  const ribs=8;
  const front=i=>[W+(blade-W)*i/ribs,N-.63*Math.sin(Math.PI*i/ribs)];
  for(let i=0;i<ribs;i++){
    const s=strip(front(i),front(i+1)),L=s.length;
    s.surface(0,L,base,top,0,uv('office',i/ribs,(i+1)/ribs));
    // Close the underside of the bowed curtain where it clears the podium.
    const [x,z]=front(i), [X,Z]=front(i+1);
    face([[x,base,z],[X,base,Z],[X,base,N+.13],[x,base,N+.13]],slate);
    for(let j=0;j<34;j++) {
      const h=base+j*pitch;
      for(let k=0;k<3;k++){
        const Y=h+k*pitch/3;
        s.surface(0,L,Y,Y+.124,.171,k?0x6a8294:0x96a6af);
        s.cap(0,L,Y+.124,0,.176,k?nickel:silver);
        s.cap(0,L,Y,.176,0,ink);
      }
    }
    if(i>0)s.extrusion(-.055,.055,base,top,0,.124,slate);
  }

  // Coordinates on the east face advance from the avenue to the rear.
  // Interpolate UVs on the original rectangle so cut windows stay vertical.
  function east(X,a,b,p,q,r,s,cell='office') {
    const point=(z,t)=>[X,y(t),z];
    const tex=(z,t)=>uv(cell,(z-N)/depth*.5+.26,1,1-t)[0];
    const pts=[[a,r],[b,s],[q,s],[p,r]];
    if(Math.abs(b-q)<1e-8)pts.splice(2,1);
    if(Math.abs(a-p)<1e-8)pts.pop();
    face(pts.map(t=>point(...t)),pts.map(t=>tex(...t)));
  }
  // Sloped soffit between the outer lip and the glazing behind it.
  function soffit(x,X,a,b,r,s,flip=false) {
    const points=[[x,y(r),a],[x,y(s),b],[X,y(s),b],[X,y(r),a]];
    if(flip)points.reverse();
    face(points,uv('reveal'));
  }
  function rail(X,a,b,r,s,w){
    const pts=[[X,y(r),a-w],[X,y(s),b-w],[X,y(s),b+w],[X,y(r),a+w]];
    face(pts,silver);
    for(const side of [-1,1]){
      const z=side*w;
      const rim=[[X-.38,y(r),a+z],[X-.38,y(s),b+z],[X,y(s),b+z],[X,y(r),a+z]];
      if(side>0)rim.reverse();
      face(rim,side>0?nickel:slate);
    }
  }
  east(inner,second(0),second(joint),fold(0),fold(joint),0,joint,'reveal');
  east(blade,N,N,second(0),second(joint),0,joint);
  east(blade,N,N,fold(joint),N,joint,1);
  east(end,fold(0),N,S,S,0,1);
  soffit(inner,blade,second(0),second(joint),0,joint,true);
  soffit(inner,end,fold(0),fold(joint),0,joint);
  soffit(blade,end,fold(joint),N,joint,1);
  rail(end+.14,fold(0),N,0,1,.245);
  rail(end+.12,S,S,0,1,.176);
  rail(blade+.14,second(0),second(joint),0,joint,.243);
  rail(blade+.11,N,N,0,1,.157);
  // Fixed vertical glazing bars are clipped at the raking edge.
  for(let i=1;i<16;i++) {
    const z=S-i*depth/16,t=Math.max(0,(start-z+.06)/sweep);
    const edge=strip([end,z-.037],[end,z+.037]);
    edge.extrusion(0,edge.length,y(t),top,0,.085,i%4?slate:nickel);
  }
  for(let i=0;i<34;i++){
    const t=i/34,z=fold(t);
    const s=strip([end,z+.21],[end,S-.18]);
    s.extrusion(0,s.length,y(t),y(t)+.117,0,.096,nickel,silver);
    if(i>1 && i%2===0){
      const q=Math.min(second(t),z);
      if(q>N+.48){
        const returnWall=strip([blade,N+.17],[blade,q-.21]);
        returnWall.surface(0,returnWall.length,y(t),y(t)+.095,.028,nickel);
      }
    }
  }
  // Rear infill is on the same grid. A short return encloses the
  // vertical pilaster behind the top of the diagonal.
  const rear=strip([end,S],[inner,S]);
  flat(rear,27/32,1);
  for(const x of [inner,blade,end])
    block(x-.078,x+.078,S-.12,S+.14,base,top+.53,silver);
  block(W-.15,W+.03,N-.17,N+.13,base,top+.48,nickel);
  block(W-.15,W+.03,S-.13,S+.17,base,top+.48,nickel);
  const apron=rect(W,end,N,S);
  const parapet=sides(apron);
  roof([...Array.from({length:ribs+1},(_,i)=>front(i)),[end,N],[end,S],[W,S]],top,0x818987);
  face([[end-.85,base,start],[end,base,start],[end,base,S],[end-.85,base,S]],slate);
  for(const [i,s] of parapet.entries()) {
    const L=s.length;
    s.extrusion(0,L,top-.36,top+.86,-.12,.161,slate,silver);
    s.surface(.17,L-.17,top+.27,top+.355,.172,uv('liner'));
    if(i===0 || i===2) {
      s.surface(.16,L-.16,top-4.06,top-.35,.72,uv('vent'));
      s.cap(.16,L-.16,top-.35,0,.72,nickel);
      s.cap(.16,L-.16,top-4.06,.72,0,ink);
      for(let j=0;j<=32;j++){
        const x=.16+(L-.32)*j/32;
        s.extrusion(x-.033,x+.033,top-4,top-.34,0,.79,ink);
      }
    }
  }
  nameplate(parapet[0],35.4,144.7,1.03,2.91);
  nameplate(parapet[2],9.09,144.7,1.01,2.91);
  // Large equipment terrace on both sides of an elevated central pad.
  for(const u of [-17.96,13.82]){
    plant(u,4.4,10.1,5.9,top,3.85);
    plant(u,-3.7,10.1,6.5,top,3.61);
    for(let i=0;i<3;i++)block(u-4.7,u+4.7,8.17+i*.32,8.36+i*.32,top,top+.49,nickel,silver);
  }
  const deck=helipad(-2.1,-.6,18.55,16.83,top,site.h,0xb4b4a6);
  coll.push([inner,blade,N,second(0),top,site.ry,base]);
  coll.push([inner,end,fold(0),S,top,site.ry,base]);
  for(let i=0;i<12;i++)
    coll.push([inner,end,+fold((i+1)/12).toFixed(3),+fold(i/12).toFixed(3),top,site.ry,+y(i/12).toFixed(3)]);
  coll.push(deck);

  // Preserve the existing grade and attached commercial records. The
  // shallow cast stone band unites the worker podium and the new glazing.
  block(W,end-.7,N,S,5.4,base,slate,nickel);
  for(const s of sides(rect(W,end-.7,N,S))) {
    s.extrusion(0,s.length,base-.43,base,.03,.43,ink,silver);
    s.surface(0,s.length,5.52,base-.44,.05,uv('lobby',.05,.88,.4,0));
  }
  coll.push(...entry([-9.6,-11.42],[10.8,-11.42],-.104,8.83));
  const far=[
    [W,blade,N,S,5,top,0x355466],
    [blade,end,fold(0),S,base,top,0x486b87],
    [blade,end,fold(.56),fold(0),y(.33),top,0x517797],
    [blade,end,N,fold(.56),y(.75),top,0x597f98],
    [deck[0],deck[1],deck[2],deck[3],top,site.h,0x9ea9ac],
  ];
  return {asset:await finish(),coll,far};
}
