// Yeouido Post Office, 60 Yeouinaru-ro. The silver screen follows
// the avenue, then turns up from the projecting lip above the lobby.
// The occupied roof at 150.8 m is distinct from the higher parapet.
import { officeKit } from './teheran-office.mjs';
import { panelField, shopfront, soffit, towerGlass } from './yeouido-facades.mjs';

const ink=0x1c2a3a,steel=0x5b6d82,silver=0xb3bdc9,pearl=0xd4dbe0;
const graphite=0x323d4b,stone=0x828887;
const W=-28.73,E=20.34,S=31.14,N=-5.13;
const top=150.8,base=9.04,pitch=(top-base)/32;
const lip=9.12,start=-28.5,depth=-9.75;
const front=[[W,N],[-10.4,N],[.02,-6.41],[lip,depth],[lip,-.84]];
const plan=[...front,[E,-.84],[E,S],[W,S]];

export async function postTower(site){
  const kit=officeKit(site,towerGlass(true));
  const {face,strip,roof,sides,uv,block,entry,plant,helipad,finish}=kit;
  const coll=[{pts:plan,h:top,low:base}];
  const walls=sides(plan);

  // Continuous spandrels wrap the service core and the inset corner.
  // Each fin projects beyond the glass with a different deep return.
  for(const [i,s] of walls.entries()){
    const w=s.length,frontage=i<3;
    const blocks=Math.max(3,Math.round(w/(frontage?1.63:1.79)));
    const offset=frontage?[0,11,17][i]:i===5?6:1;
    s.surface(0,w,base,top,0,uv('office',offset/30,(offset+blocks)/30));
    for(let j=1;j<blocks;j++){
      const x=j*w/blocks;
      const width=i===3?.033:i===4?.058:.094;
      const recess=frontage?.48:i===3?.126:i===5?.29:.36;
      s.extrusion(x-width,x+width,base,top,-.03,recess,frontage?silver:steel,pearl);
      s.surface(x-width,x-width+.039,base,top,recess+.013,frontage?pearl:silver);
      // The central and rear stacks have paired metal channels.
      if(i>=5 && j%3===0)s.extrusion(x+.12,x+.205,base,top,.01,recess-.06,silver);
    }
    for(let j=1;j<32;j++) {
      const h=base+j*pitch;
      s.surface(0,w,h-.09,h+.065,.018,graphite);
      if((j===8 || j===17 || j===18 || j===26) && i>=6)
        s.extrusion(0,w,h-.56,h+.175,-.013,.409,ink,silver);
    }
    s.extrusion(0,w,base-.24,base+.39,-.09,.23,steel,silver);
    // The dark louvred strip and the light perimeter walls are independent
    // of the heli deck. Leave the level roof walkable inside the parapet.
    const high=(i===0||i===2||i===5||i===7)?site.h:site.h-1.47;
    s.extrusion(0,w,top-.31,high,-.24,.11,graphite,silver);
    s.surface(w,0,top-.04,high,-.25,steel);
    const sections=Math.max(1,Math.round(w/8.2));
    for(let j=0;j<sections;j++){
      const a=j*w/sections,b=(j+1)*w/sections;
      s.surface(a,b,top+.08,high-.21,.137,uv('vent'));
    }
    for(let j=0;j<=blocks;j++){
      const x=w*j/blocks;
      s.extrusion(x-.052,x+.052,top-.23,high,-.01,.27,i<3?silver:steel,pearl);
    }
    s.surface(.12,w-.12,high-.16,high-.07,.16,uv('liner'));
    const rect=[[0,.19],[w,.19],[w,-.26],[0,-.26]].map(([x,d])=>{
      const [u,,v]=s.p(x,0,d);
      return [+u.toFixed(3),+v.toFixed(3)];
    });
    coll.push({pts:rect,low:top-.35,h:high});
  }

  // At street level the metalwork rolls up over several floors, leaving a
  // clear glass lobby visible from the eastern corner. A quarter ellipse in
  // depth and height gives each bar its true soffit, shadow and front face.
  const length=lip-start,back=depth-.72,span=7.61;
  const point=(x,t,d=0)=>{
    const c=Math.cos(t),s=Math.sin(t),rise=26.4;
    const depth=d/Math.hypot(span*c,rise*s);
    return [x,base+.38+rise*(1-c)-span*c*depth,back-span*(1-s)+rise*s*depth];
  };
  const strips=10;
  // The lowest edge of the rolled screen is a continuous cantilever over
  // the forecourt. Tie it to the rear of the stepped glazing, with a
  // shaded soffit. The public footway passes underneath.
  const canopy=[[start,back-span],[lip,back-span],[lip,N],[start,N]];
  roof(canopy,base+.38,steel);
  soffit(kit,canopy,base-.01,graphite);
  for(const s of sides(canopy))
    s.extrusion(0,s.length,base-.013,base+.39,-.07,.09,steel,silver);
  coll.push([start,lip,back-span,N,base+.38,site.ry,base-.02]);
  const edge=strip(canopy[0],canopy[1]);
  for(let i=0;i<11;i++){
    const x=length*(i+.5)/11;
    edge.cap(x-1.15,x+1.15,base-.036,-.87,-1.04,uv('light'));
    edge.cap(x-.34,x+.34,base-.039,-5.88,-6.09,uv('light'));
    edge.extrusion(x-.092,x+.092,base-.29,base-.012,back-span-N,-.04,0x566372,pearl,0x657685);
  }
  const t=i=>Math.PI*.5*i/strips;
  const cut=(i,j)=>point(start+length*j/22,t(i));
  for(let i=0;i<strips;i++){
    const A=t(i),B=t(i+1);
    for(let j=0;j<22;j++) {
      const x=start+length*j/22,u=start+length*(j+1)/22;
      const panel=(j&1)?0x52677f:0x596d84;
      // The illuminated underside extends all the way to the wall
      // behind the outer edge, including the lowest row of the curve.
      face([cut(i,j),cut(i+1,j),cut(i+1,j+1),cut(i,j+1)],uv('office',j/30,(j+1)/30,1-i/38,1-(i+1)/38));
      face([point(x,A,.37),point(u,A,.37),point(u,B,.37),point(x,B,.37)],panel);
    }
    for(let j=0;j<=22;j++){
      const x=start+length*j/22,h=j===0||j===22?.33:.097;
      const d=j===0||j===22?-.23:-.12;
      face([point(x-h,A,d),point(x-h,B,d),point(x+h,B,d),point(x+h,A,d)],silver);
      for(const k of [-1,1]){
        const u=x+h*k;
        const q=[point(u,A,d),point(u,A,.41),point(u,B,.41),point(u,B,d)];
        face(k<0?q:q.reverse(),k<0?steel:graphite);
      }
      face([point(x-h,A,.412),point(x+h,A,.412),point(x+h,B,.412),point(x-h,B,.412)],steel);
    }
    const [,h,z]=point(0,A),[,H,Z]=point(0,B);
    // The first edge belongs to the high end. The roof solver uses the
    // distance from it to interpolate at every point on this pitched strip.
    const r=x=>+x.toFixed(3);
    coll.push({pts:[[lip,r(Z)],[start,r(Z)],[start,r(z)],[lip,r(z)]],
      low:r(h-.25),h:r(H),fall:[r(H-h),r(Z-z)]});
  }
  for(let i=0;i<=strips;i++){
    const a=t(i),[,y,z]=point(0,a);
    block(start-.38,lip+.38,z-.21,z+.39,y-.22,y+.16,i%2===0?graphite:steel,silver);
    coll.push([start-.38,lip+.38,+(z-.21).toFixed(3),+(z+.39).toFixed(3),
      +(y+.16).toFixed(3),site.ry,+(y-.23).toFixed(3)]);
    const under=strip([start,z],[lip,z]);
    under.cap(.13,length-.13,y-.226,.2,-.39,ink);
    if(i===0||i===4)under.surface(.19,length-.19,y-.074,y+.004,.234,uv('light'));
  }
  // Tapered return from the rolled screen to the stepped curtain wall.
  // At either end this triangular truss is visible from the sidewalk.
  for(const x of [start,lip]){
    const z=x===start?N:depth;
    for(const i of [1,3,5,7,9]){
      const [,y,a]=point(x,t(i));
      block(x-.16,x+.16,a,z+.15,y-.16,y+.14,graphite,silver);
      face([[x-.16,y-.16,a],[x+.16,y-.16,a],[x+.16,y-.16,z],[x-.16,y-.16,z]],ink);
    }
  }
  const [,Y,z]=point(0,t(strips));
  for(let j=0;j<3;j++){
    const [a,n]=plan[j],[b,m]=plan[j+1];
    face([[a,Y+.15,z],[a,Y+.15,n],[b,Y+.15,m],[b,Y+.15,z]],steel);
    face([[a,Y-.22,z],[b,Y-.22,z],[b,Y-.22,m],[a,Y-.22,n]],ink);
  }

  // Two narrow blades frame the cut-in corner, away from the postal
  // counters and the entrance under the overhang.
  for(const i of [2,3,4,5,7]){
    const s=walls[i];
    s.extrusion(.035,.46,base,site.h,-.045,.53,i===3?ink:steel,silver);
    s.surface(.092,.165,base,site.h-.1,.552,pearl);
  }

  roof(plan,top,stone);
  soffit(kit,plan,base,steel);
  panelField(kit,W+.6,E-1.2,21.15,S-.5,top+.066,6,16);
  panelField(kit,W+.61,lip-.61,.55,5.62,top+.066,4,15);
  for(let i=0;i<6;i++)
    block(W+.5+i*8.86,W+.58+i*8.86,21.12,S-.5,top,top+.12,steel);
  for(const [x,z,w,d,h] of [[-2.08,12.57,10.94,9.72,3.35],[8.09,12.57,7.29,9.72,2.71],
    [15.7,12.57,5.47,9.72,2.65],[-25.7,12.57,4.15,9.62,2.27]]){
    plant(x,z,w,d,top,h);
    coll.push([x-w/2,x+w/2,z-d/2,z+d/2,top+h+.064,site.ry,top]);
  }
  coll.push(helipad(...site.landing,12.92,12.57,top,154.78,0xbdbcb2));

  coll.push(shopfront(kit,site,base));
  coll.push(...entry([9.52,-.787],[18.94,-.747],site.threshold,base));
  const far=[
    [W,lip,N,S,5,top,0x7d91a1],
    [lip,E,-.84,S,5,top,0x4b6986],
    [-9.8,lip,depth,N,base,top,0x748ba2],
    [W,E,-.84,S,top,site.h,0x4d606f],
    [start,lip,back-span,N,base,base+2,0x566576],
  ];
  return {asset:await finish(),coll,far,walls:[-14,-14,-14,0,0]};
}
