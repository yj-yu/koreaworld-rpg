// Seoul International Tower, 203 Teheran-ro. The projecting glazed
// entrance belongs to the south elevation. Its roof stops below the grid.
import { officeKit } from './teheran-office.mjs';
import { siWindows } from './yeoksam-facades.mjs';

const chalk=0xc9cbc7, warm=0xb4b4af, light=0xe1e0d6, inset=0x818988;
const stone=0x858887, shade=0x485763, silver=0xacc0c1;
const W=-28,E=28,N=-19.08,S=9.53,base=10.42,body=base+21*4,top=103.55;

export async function siTower(site) {
  const {face,block,rect,sides,roof,uv,nameplate,entry,plant,helipad,finish}=officeKit(site,siWindows);
  const plan=rect(W,E,N,S),walls=sides(plan);
  const coll=[[W,E,N,S,top,site.ry,5]];
  roof(plan,top,0x939993);
  for(const [i,wall] of walls.entries()){
    const {length:w,extrusion:rib,surface}=wall;
    const n=i%2?9:18,bay=w/n;
    // The office glass is continuous behind deep pale returns. Model the
    // returns as strips so each mullion shades all twenty-one window rows.
    surface(0,w,base,body,0,uv('office',0,n/18));
    for(let j=0;j<=n;j++){
      const x=j*bay,d=j===0||j===n?.44:.307;
      rib(x-d,x+d,base-.02,body+.03,-.018,.42,chalk,light,warm);
      rib(x-d,x-d+.112,base,body,.42,.465,warm);
    }
    for(let j=0;j<=21;j++){
      const y=base+4*j,a=Math.max(base-.5,y-.86),b=Math.min(body+.5,y+.67);
      rib(0,w,a,b,.015,.368,warm,light,inset);
      rib(0,w,a+.11,b-.15,.366,.396,chalk,light);
      rib(0,w,b-.15,b-.075,.37,.442,stone,light,inset);
    }

    // A tall mechanical screen, narrow shadow gaps and a projecting coping.
    surface(0,w,body,top,0,uv('vent'));
    for(let j=0;j<n;j++){
      const s=bay*j;
      rib(s+.68,s+bay-.68,body+.77,top-.92,.01,.284,warm,light);
      rib(s+.88,s+bay-.88,body+.87,top-1.04,.28,.311,chalk);
    }
    for(let j=0;j<=n;j++)rib(j*bay-.3,j*bay+.3,body,top-.24,0,.54,chalk,light);
    rib(-.32,w+.32,body,body+.75,-.05,.58,chalk,light);
    rib(-.52,w+.52,top-.83,top-.35,-.14,.57,stone,light);
    rib(-.58,w+.58,top-.39,top,-.29,.63,chalk,light);

    // Stone base, broad clerestory and full-height piers above the shops.
    surface(0,w,5.25,base,.018,uv('lobby',0,n/18,.43,.01));
    for(let j=0;j<=n;j++){
      const x=j*bay,half=j%3===0?.45:.115;
      rib(x-half,x+half,5.18,base,-.01,.42,j%3===0?warm:shade,light);
    }
    rib(-.43,w+.43,5.37,5.9,0,.48,stone,chalk);
    rib(-.38,w+.38,base-1,base-.39,.01,.512,warm,light);
  }
  nameplate(walls[2],E-W-17,body+2.92,.79,2.71);

  const hall=rect(-7.89,7.89,S-.34,19.08),Y=11.6;
  const [,east,front,west]=sides(hall);
  roof(hall,Y,0x6e9591);
  coll.push([-7.89,7.89,S-.34,19.08,Y,site.ry,5]);
  for(const side of [east,west]){
    side.surface(0,side.length,5.03,Y,0,uv('lobby',.04,.46,.58,.02));
    for(let j=1;j<6;j++){
      const x=j*side.length/6;
      side.extrusion(x-.055,x+.055,5.1,Y,.008,.21,silver);
    }
    side.extrusion(0,side.length,Y-.26,Y,0,.31,shade,silver);
  }
  coll.push(...entry(hall[2],hall[3],-.38,Y));
  // The steel X is visible through the upper panels above the doors.
  for(const [a,b] of [[.25,front.length-.25],[front.length-.25,.25]]){
    const points=[[a,4.26],[a,4.54],[b,Y-.32],[b,Y-.6]];
    if(a>b)points.reverse();
    face(points.map(([x,y])=>front.p(x,y,a>b?.32:.34)),silver);
  }
  for(let j=1;j<12;j++){
    const x=-7.89+j*15.78/12;
    block(x-.04,x+.04,S,19.08,Y,Y+.083,silver);
  }

  // In plan the landing is centred on a long bar at the back of the slab.
  const z=-12.95,deck=106.8;
  block(-18.6,18.6,-18.61,-7.29,top,deck,stone,0xc3c5bc);
  for(const side of sides(rect(-18.6,18.6,-18.61,-7.29)))
    side.surface(.15,side.length-.15,top+.38,deck-.32,.022,uv('vent'));
  coll.push([-18.6,18.6,-18.61,-7.29,deck,site.ry,top]);
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      const x=k*23.03,z=-15.94+i*5.07;
      plant(x,z,6.87,4.21,top,2.76);
      coll.push([x-3.435,x+3.435,z-2.105,z+2.105,top+2.8,site.ry,top]);
    }
    block(k*16-.13,k*16+.13,-7.35,6.7,top,top+.18,light);
  }
  coll.push(helipad(0,z,10.75,10.75,deck,site.h,0xb3b9ab));
  const far=[
    [W,E,N,S,5,body,0x829cae],
    [W,E,N,S,body,top,chalk],
    [-18.6,18.6,-18.61,-7.29,top,site.h,warm],
    [-7.89,7.89,S,19.08,5,Y,0x5a8784],
  ];
  return {asset:await finish(),coll,far};
}
