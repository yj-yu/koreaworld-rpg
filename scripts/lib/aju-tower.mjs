// Aju Building, 201 Teheran-ro. Keep the southwest cut in the
// dark facade, all the way from the stone plinth to the parapet.
import { officeKit } from './teheran-office.mjs';
import { ajuWindows,openVent } from './yeoksam-facades.mjs';

const W=-19.05,E=19.06,N=-10.19,S=9.92;
const base=9.46,step=4.18,top=base+18*step;
const seal=0x403d38,shadow=0x242526,bronze=0x807d71,limestone=0xb2aba0;
const steel=0x93989b,silver=0xcdd0cc,slate=0x52626a;

export async function ajuTower(site) {
  const {entry,roof,uv,face,sides,block,rect,circle,nameplate,finish}=officeKit(site,ajuWindows);
  const plan=[[W,N],[E,N],[E,S],[-15.48,S],[W,7.16]];
  const walls=sides(plan),south=walls[2];
  const coll=[{pts:plan,h:top,low:4.15}];
  roof(plan,top,0x696d68);
  for(const [i,side] of walls.entries()){
    const {length:w,extrusion:rib,surface,p}=side;
    const n=[30,16,27,4,14][i],bay=w/n;
    surface(0,w,base,top,0,uv('office',0,n/30));
    // Thin gaskets and a warm spandrel band, with only a few tilted
    // opening lights per elevation. The dark triangle is a real return.
    for(let j=0;j<=n;j++){
      const x=j*bay;
      rib(x-.022,x+.022,base,top,-.009,.049,seal,bronze);
    }
    for(let j=1;j<18;j++){
      const y=base+step*j;
      rib(0,w,y-.035,y+.039,.001,.063,seal,bronze);
      rib(0,w,y+1.43,y+1.471,0,.038,bronze);
    }
    for(let col=0;col<n;col++)for(let row=1;row<17;row++){
      if(!openVent(col,row))continue;
      const a=bay*(col+.062),b=a+bay*.876;
      const Y=top-step*(row+.245),y=Y-1.03,d=.23;
      face([p(a,y,d),p(a,Y,.034),p(b,Y,.034),p(b,y,d)],(col+row)%3===0?0xc4c5b7:0x787975);
      face([p(a,y,0),p(a,Y,.034),p(a,y,d)],seal);
      face([p(b,y,d),p(b,Y,.034),p(b,y,0)],seal);
      face([p(a,y,d),p(b,y,d),p(b,y,0),p(a,y,0)],shadow);
      rib(a,b,y-.05,y+.015,.01,d+.023,seal,bronze);
      surface(a,b,y-.19,y,.018,shadow);
    }
    rib(0,w,top-.22,top,.01,.14,bronze,silver);
    rib(0,w,top-.04,top+.57,-.13,.086,seal,steel);
    surface(w,0,top,top+.56,-.13,bronze);

    // Granite podium and second-floor glazing. The original street scene
    // keeps the shops and signs below this band.
    surface(0,w,4.43,base,.018,uv('lobby',0,n/30,.49,.03));
    for(let j=0;j<=n;j++){
      const x=j*bay;
      rib(x-.047,x+.047,4.49,base,0,.14,seal);
      if(j%3===0)rib(x-.26,x+.26,4.42,base,-.016,.28,bronze,limestone);
    }
    rib(0,w,4.48,5.12,.03,.36,seal,steel);
    rib(0,w,base-.53,base,.015,.38,seal,steel);
    rib(0,w,base-.32,base-.14,.35,.416,bronze,silver);
  }

  // Three fins project beyond the roofline on the Teheran-ro side.
  for(let j=-1;j<=1;j++){
    const x=E+1.5+j*2.67;
    const u=E-x;
    coll.push([u-.76,u+.76,S-.19,S+1.21,top+1.16,site.ry,top-5.82]);
    south.extrusion(x-.76,x+.76,top-5.82,top+1.16,-.19,1.13,0x5e6466,silver,seal);
    south.extrusion(x-.54,x+.63,top-5.82,top+1.16,1.128,1.19,silver);
    south.extrusion(x+.64,x+.76,top-5.82,top+1.16,1.129,1.21,steel);
  }
  nameplate(south,south.length-5.55,top-3.51,.26,2.23,'아주');

  const front=rect(-9.34,3.78,S-.08,10.86);
  const hall=8.91;
  const [,east,doors,west]=sides(front);
  roof(front,hall,steel);
  for(const side of [east,west])
    side.surface(0,side.length,4.4,hall,.015,bronze);
  coll.push([-9.34,3.78,S-.08,10.86,hall,site.ry,4.4]);
  coll.push(...entry(front[2],front[3],-.9,hall));
  // A stepped granite surround carries the entrance forward from the
  // curtain wall. The piers stop outside the three pairs of doors.
  for(const m of [0,doors.length-1.16]){
    doors.extrusion(m,m+1.16,-1.57,hall,0,.32,bronze,limestone);
    for(let j=0;j<7;j++){
      const y=-1.58+j*1.445;
      doors.extrusion(m+.025,m+1.135,y+.018,y+1.419,.314,.395,limestone);
    }
    doors.extrusion(m-.08,m+1.24,-1.58,-.45,.12,.45,seal,bronze);
  }
  doors.extrusion(-.04,doors.length+.04,hall-1.03,hall,.01,.48,limestone,silver);
  doors.extrusion(0,doors.length,hall-1.15,hall-1.02,.01,.514,seal,bronze);

  // The rectangular lift core is on the east. Two single-fan cooling
  // units sit closer to the street. Leave a clear path between the rows.
  const core=[9.28,18.34,-8.52,8.7];
  block(...core,top,site.h,0x90928c,0xc2c3bb);
  coll.push([...core,site.h,site.ry,top]);
  const wall=sides(rect(...core))[3];
  wall.surface(.52,4.33,top+.31,site.h-.43,.03,uv('vent'));
  wall.surface(9.8,16.3,top+.31,site.h-.43,.03,uv('vent'));
  for(const x of [-9.1,.25]){
    const z=4.9,Y=top+2.15;
    block(x-3.2,x+3.2,z-3,z+3,top,Y,slate,steel);
    coll.push([x-3.2,x+3.2,z-3,z+3,Y,site.ry,top]);
    const fan=circle(x,z,2.61,32);
    for(const side of sides(fan))side.surface(0,side.length,Y,Y+.22,0,silver);
    roof(fan,Y+.22,shadow);
    coll.push({pts:circle(x,z,2.61,12).map(p=>p.map(v=>+v.toFixed(3))),low:Y-.04,h:Y+.29});
    for(let t=-6;t<=6;t++){
      const X=x+t*.393,r=Math.sqrt(2.55**2-(X-x)**2);
      block(X-.074,X+.074,z-r,z+r,Y+.23,Y+.29,bronze,silver);
    }
  }
  for(const x of [-13,-5,3]){
    block(x-3.3,x+3.3,-8.66,-6.73,top,top+1.8,slate,silver);
    coll.push([x-3.3,x+3.3,-8.66,-6.73,top+1.8,site.ry,top]);
  }
  const far=[
    [W,E,N,S,4.2,top,0x857e6b],
    [...core,top,site.h,0xb2afa2],
  ];
  return {asset:await finish(),coll,far};
}
