// Small green tractor, red hubs and a pair of round headlights.
// The reference view only shows the front half of the cab. Its rear,
// the chassis and the parking position are reconstructed.
import {rod} from './north-moorings.js';

const {sin,cos,PI}=Math;
const tyre=0x2f3031,tread=0x454240,steel=0x4d5554,iron=0x2e3431;
const green=0x267349,light=0x44945c,shade=0x195133,red=0x8e3e32;

function wheel({face},side,x,y,z,r,f,large){
  // End caps, rim, shoulder, tread. Narrow steering tyres wear more
  // evenly than the deep diagonal cleats on the driving wheels.
  const n=large?16:12;
  const pt=(i,u,w)=>{
    const t=side*i*2*PI/n;
    return [side*(x+u*f),y+r*w*cos(t),z+r*w*sin(t)];
  };
  const skin=[[1.06,.164,steel],[.76,.432,red],[.983,.515,0xb35742],
    [1,.819,tyre],[.761,large ? .948:1,tread],[-.761,large ? .948:1,tyre],[-.925,.702,tread]];
  for(let i=0;i<n;i++){
    const p=skin.map(([u,w])=>[pt(i,u,w),pt(i+1,u,w)]);
    face(pt(0,1.06,0),...p[0],null,steel);
    const [a,b]=p.at(-1);
    face(pt(0,-.83,0),b,a,null,iron);
    for(let j=1;j<p.length;j++)
      face(p[j-1][0],p[j][0],p[j][1],p[j-1][1],skin[j][2],null,.876);
    if(large)for(const k of [-1,1]){
      const q=(u,t,w)=>pt(i+side*t+k*.092,k*u,w);
      const x=q(.014,.18,1),z=q(.96,-.327,.976);
      face(z,x,q(.026,-.018,1),null,tread);
      face(z,q(.026,-.018,1),q(.921,-.503,.945),null,tread);
      face(x,z,q(.912,-.332,.845),q(.012,.176,.941),tyre);
    }
  }
  // Tiny hexagonal studs on the rim, recessed inside the hub.
  for(let i=0;i<6;i++){
    const p=(t,u)=>pt(n*i/6+t,u,.29);
    const q=(t,u)=>pt(n*i/6+t,u,.353);
    face(p(-.217,.954),q(-.208,.91),q(.208,.91),p(.217,.954),0xc3ab94);
  }
}

function lamp({face},x,h){
  const on=(v,t,r)=>[x+r*cos(t*PI/5),h+r*sin(t*PI/5),v];
  for(let i=0;i<10;i++){
    const a=on(-1.381,i,.081),b=on(-1.381,i+1,.081);
    face(a,b,on(-1.291,i+1,.094),on(-1.291,i,.094),0x929187);
    face([x,h,-1.412],b,a,null,0xf9ebcd);
  }
}

export function* tractor(kit,ground,block,x=-2.532,v=7.928,bed=.061){
  const {box,face}=kit;
  const y=ground(x,v)+bed;
  kit.place(x,y,v,0);
  for(const s of [-1,1]){
    for(const [u,z,r,f] of [[.661,.763,.681,.188],[.643,-1.017,.359,.111]]){
      wheel(kit,s,u,r-.017+ground(x+s*u,v+z)+bed-y,z,r,f,r>.5);
    }
    yield;
  }
  // Narrow bonnet. Leave the front axle and steering arms exposed.
  box(0,.612,.147,.542,.342,1.842,iron);
  box(0,.682,.763,1.298,.193,.24,steel);
  box(0,.355,-1.017,1.277,.13,.139,steel);
  box(0,.493,-1.017,.182,.245,.224,iron);
  box(0,.907,-.823,.611,.739,1.253,green);
  box(0,1.298,-.804,.651,.083,1.311,light);
  box(0,.901,-1.463,.513,.608,.031,iron);
  for(let i=-5;i<=5;i++)box(i*.042,.906,-1.485,.011,.599,.014,steel);
  box(0,.506,-1.438,.924,.134,.157,steel);
  for(const s of [-1,1]){
    box(s*.317,.904,-.769,.019,.522,.965,iron);
    for(let i=0;i<10;i++){
      const z=-.484-.059*i;
      const a=s*.329,b=s*.346;
      face([a,.767,z],[b,.767,z-.018],[b,1.087,z-.018],[a,1.087,z],steel);
    }
    box(s*.329,1.163,-.769,.021,.032,.974,0xe8bb63);
    rod(kit,[s*.29,.543,-.549],[s*.53,.417,-1.072],.021,steel);
    box(s*.372,.769,-1.271,.167,.083,.09,shade);
    lamp(kit,s*.398,.845);
    box(s*.721,1.426,.764,.463,.069,1.184,green);
    box(s*.937,1.405,.767,.047,.118,1.19,light);
    for(const k of [-1,1]){
      const a=.769+.585*k,b=.769+.771*k;
      face([s*.939,1.453,a],[s*.489,1.453,a],
        [s*.481,1.082,b],[s*.918,1.082,b],green);
    }
    box(s*.529,.525,.038,.311,.082,.281,steel);
    box(s*.489,.718,.076,.103,.362,.134,iron);
  }
  kit.barrel(-.244,-.568,[[1.32,.035,iron],[1.499,.039,steel],
    [1.532,.061,steel],[2.072,.061,iron],[2.116,.034,steel],[2.367,.033]],8);
  rod(kit,[-.244,2.348,-.568],[-.243,2.431,-.678],.031,iron);
  yield;
  box(0,1.153,.541,.996,.639,1.308,green);
  box(0,1.893,.551,1.035,.934,1.343,0x243a3e);
  box(0,1.936,-.134,.944,.809,.036,0x5b7a81);
  box(0,1.879,1.228,.902,.629,.04,0x4e6066);
  rod(kit,[.336,1.551,-.169],[-.207,1.828,-.169],.011,iron);
  for(const s of [-1,1]){
    for(const q of [-.111,1.207])box(s*.513,1.911,q,.075,.972,.091,shade);
    // Sun on the upper panes, the shadow of the cab along the sill.
    for(const [a,b] of [[-.053,.587],[.69,1.15]]){
      const p=(h,z)=>[s*.528,h,z];
      face(p(2.302,b),p(2.302,a),p(1.858,a),p(1.926,b),0x607d7f,null,.825);
      face(p(1.916,b),p(1.849,a),p(1.551,a),p(1.551,b),0x375456,null,.874);
    }
    box(s*.524,1.905,.648,.059,.946,.057,green);
    box(s*.541,1.427,.246,.037,.038,.183,steel);
    box(s*.618,1.312,1.42,.178,.096,.102,red);
    box(s*.507,1.013,1.204,.108,.151,.261,iron);
    rod(kit,[s*.262,.866,1.052],[s*.346,.446,1.482],.041,steel);
    rod(kit,[s*.482,2.278,-.111],[s*.74,2.192,-.221],.012,iron);
    box(s*.743,2.143,-.221,.134,.174,.073,steel);
  }
  box(0,.472,1.359,.718,.105,.113,steel);
  box(0,.472,1.453,.168,.072,.254,iron);
  box(0,2.383,.541,1.176,.111,1.641,green);
  box(0,2.451,.541,1.204,.071,1.665,0xd4d4c6);
  block(x,v-.865,.718,.633,1.492);
  block(x,v+.601,.911,.861,2.501);
  kit.place(0,0,0,0);
}
