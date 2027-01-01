// A diagonal joint separates the field of horizontal shades from the
// turquoise glass folding back towards Teheran-ro 26-gil.
import {soffit} from './yeouido-facades.mjs';

const west=-26.49,east=22.26,north=-17.94,south=10.79;
const shoulder=9.82,apex=-4.64,back=6.21,recess=4.52;
const roof=125.51,rows=25;
const ink=0x263a3b,steel=0x557370,satin=0x92aaa6,stone=0xcac7bc,pale=0xdaddd9;
const joint=t=>east-(east-apex)*t;
const plan=t=>[[west,north],[joint(t),north],[east,north+recess*t],
  [shoulder,back],[shoulder,south],[west,south]];

function fold(k,base){
  const at=t=>base+t*(roof-base);
  const u=x=>(x-west)/(east-west),v=x=>(x-apex)/(east-apex);
  const w=k.strip([west,north],[east,north]);
  const skin=(x,y,d=0)=>[x,y,north-d];
  const sample=(key,p,t)=>k.uv(key,p,p,1-t,1-t)[0];
  const map=(key,data)=>data.map(([x,t])=>sample(key,x,t));
  k.face([skin(west,base),skin(west,roof),skin(apex,roof),skin(east,base)],
    map('green',[[0,0],[0,1],[u(apex),1],[1,0]]));
  // The seam and the eastern arris define a single inclined plane.
  // Keep the sill and head of every pane parallel to the real floors.
  const panel=(x,t,d=0)=>[x,at(t),north+recess*(t-1+v(x))-d];
  k.face([panel(east,0),panel(apex,1),panel(east,1)],
    map('fold',[[1,0],[0,1],[1,1]]));
  for(let j=1;j<30;j++){
    const x=west+(east-west)*j/30;
    const h=at(Math.min(1,(east-x)/(east-apex)));
    w.extrusion(x-west-.044,x-west+.044,base,h,0,.165,ink,satin);
    if(j%3===0)w.surface(x-west-.03,x-west+.03,base,h,.185,steel);
  }
  for(let j=1;j<20;j++){
    const x=apex+(east-apex)*j/20,t=1-v(x);
    // The rising glass plane has thin folded mullions. Start each at
    // the diagonal rail and fold it back to the glass on both sides.
    k.face([panel(x,t,.078),panel(x,1,.078),panel(x+.07,1,.078),panel(x+.07,t,.078)],steel);
    k.face([panel(x,t),panel(x,1),panel(x,1,.078),panel(x,t,.078)],ink);
    k.face([panel(x+.07,t,.078),panel(x+.07,1,.078),panel(x+.07,1),panel(x+.07,t)],satin);
  }
  for(let i=0;i<rows*4;i++){
    const t=i/(rows*4),y=at(t),end=joint(t)-west;
    // Broad anodised blades on the dark field stop at the rising seam.
    // A finer polished lip and blade brackets are only needed up close.
    const d=i%4===0?.48:.38;
    w.extrusion(.45,end,y,y+.121,-.026,d,steel,satin,ink);
    k.detail(()=>{
      w.surface(.45,end,y+.076,y+.119,d+.014,0xabc1ba);
      // The cheeks of each bracket now bear on a vertical mullion.
      if(i%2===0)for(let j=3.25;j<end-.52;j+=6.5){
        w.end(j-.032,y-.19,y,.14,d-.06,ink);
        w.end(j+.032,y-.19,y,d-.06,.14,ink);
        w.surface(j-.032,j+.032,y-.19,y,d-.06,steel);
      }
    });
    if(i>0 && i%4===0){
      const a=joint(t),n=t+.0011;
      k.face([panel(a,t,.066),panel(a,n,.066),panel(east,n,.066),panel(east,t,.066)],steel);
    }
  }
  const line=(a,b,d,color)=>k.face([
    skin(east+a,base,d),skin(apex+a,roof,d),skin(apex+b,roof,d),skin(east+b,base,d),
  ],color);
  line(-.32,.36,.56,ink);
  line(-.12,.09,.605,satin);
  // The folded pane recedes behind the east side of the rail.
  // Return both edges and close the ends just inside the roof trims.
  const casing=(l,r,d,a,b)=>{
    for(const [e,D,E] of [[l,a,d],[r,d,b]])k.face([
      skin(east+e,base,D),skin(apex+e,roof,D),
      skin(apex+e,roof,E),skin(east+e,base,E),
    ],steel);
    for(const [y,up] of [[base+.018,false],[roof-.018,true]]){
      const x=joint((y-base)/(roof-base));
      const cap=[skin(x+l,y,d),skin(x+l,y,a),skin(x+r,y,b),skin(x+r,y,d)];
      k.face(up?cap:cap.reverse(),steel);
    }
  };
  casing(-.32,.36,.56,0,-.36*recess/(east-apex)-.01);
  casing(-.12,.09,.605,.56,.56);
  // A continuous pale return on the outside of the vertical west edge.
  w.extrusion(-.12,.57,base,roof,-.15,.52,stone,pale,steel);
  w.extrusion(.56,.94,base,roof,0,.26,ink);
  // The deep spandrel steps over the shop coping and meets the first blade.
  w.extrusion(-.08,w.length+.06,base-.41,base+.036,-.14,.59,ink,pale);
  w.extrusion(-.1,apex-west+.13,roof-.56,roof,0,.43,steel,pale);
}

function returns(k,base){
  const pos=(t,u)=>[east+(shoulder-east)*u,base+t*(roof-base),
    north+recess*t+(back-north-recess*t)*u];
  // Descending around the corner, the side becomes wider as the
  // eastern glass edge comes forward. Use the same points at both seams.
  for(let j=0;j<rows;j++){
    const a=j/rows,b=(j+1)/rows;
    k.face([pos(a,0),pos(b,0),pos(b,1),pos(a,1)],k.uv('fold',0,.9,1-a,1-b));
    const A=pos(a,0),B=pos(a,1),w=k.strip([A[0],A[2]],[B[0],B[2]]);
    w.extrusion(0,w.length,A[1],A[1]+.16,-.07,.11,steel,satin);
    k.detail(()=>{
      for(const u of [.19,.43,.67,.91]){
        const [x,y,z]=pos(a,u),[X,Y,Z]=pos(b,u);
        k.face([[x+.086,y,z],[X+.086,Y,Z],[X+.038,Y,Z+.09],[x+.038,y,z+.09]],satin);
      }
    });
  }
  const [,,,end,rear,side]=k.sides(plan(1));
  end.surface(0,end.length,base,roof,0,stone);
  end.surface(.97,2.39,base,roof,.024,k.uv('green',0,1/30));
  rear.surface(0,rear.length,base,roof,0,k.uv('green',.1,.83));
  side.surface(0,side.length,base,roof,0,stone);
  // The service strip is set between two uninterrupted pale piers.
  side.surface(9.84,16.84,base,roof,.038,k.uv('green',.18,.32));
  for(const x of [9.67,16.91])side.extrusion(x-.17,x+.17,base+.041,roof-.12,0,.273,pale);
  for(let i=1;i<23;i++){
    const x=i*rear.length/23;
    rear.extrusion(x-.056,x+.056,base+.041,roof-.12,0,.149,i%3?steel:satin);
  }
  for(let i=0;i<rows;i++){
    const y=base+(roof-base)*i/rows;
    rear.extrusion(0,rear.length,y,y+.26,0,.31,ink,satin);
    side.surface(0,side.length,y,y+.038,.026,0x929389);
    side.extrusion(9.76,16.93,y,y+.21,.03,.25,steel);
    end.surface(.04,end.length-.05,y,y+.059,.048,steel);
    k.detail(()=>{
      for(const j of [1,2,3]){
        const h=y+(roof-base)*j/(4*rows);
        rear.surface(.15,rear.length-.15,h,h+.089,.054,satin);
      }
    });
  }
  for(const [i,w] of k.sides(plan(1)).entries()){
    k.edge(w,0,w.length,roof,.74);
    if(i>0)w.extrusion(-.06,w.length+.08,roof-.59,roof,0,.24,steel,pale);
  }
}

function services(k){
  const core=[-25.24,-9.39,-16.71,-1.18];
  k.shed(core,roof,130.86);
  k.proxy(core,roof,130.86,stone,0);
  // A steel-framed roof screen continues the fold above the plant.
  const frame=[[-7.74,-16.89],[-4.81,-16.89],[19.92,-12.92],[16.23,-6.29],[-7.74,-6.29]];
  const head=roof+2.63;
  for(const w of k.tier(frame,roof,head,0x3c5559)){
    w.surface(0,w.length,roof,head,0,k.uv('vent'));
    // Return the coping to the vent plane. The screen lid fills the inside.
    w.extrusion(-.11,w.length+.11,head-.29,head,0,.12,steel,satin);
  }
  for(let j=0;j<12;j++){
    const a=-7.53+1.97*j,b=a+1.81;
    const z=x=>-16.67+Math.max(0,x+4.67)*.159;
    k.roof([[a,z(a)],[b,z(b)],[b,-6.59],[a,-6.59]],head+.026,j%3?0x354d54:0x405760);
    k.block(a,a+.071,z(a),-6.55,head,head+.071,steel);
  }
  // A pale north rim and one central cross-member break up the dark
  // roof panels in overhead views. Both follow the diagonal screen.
  for(const [t,r] of [[.043,.23],[.51,.099]]){
    const line=x=>-16.65+Math.max(0,x+4.7)*.159;
    const edge=x=>(1-t)*line(x)-6.58*t;
    for(const [a,b] of [[-7.52,-4.7],[-4.7,15.97]]){
      const w=k.strip([a,edge(a)],[b,edge(b)]);
      w.extrusion(0,w.length,head+.025,head+.102,-r,r,steel,satin);
      w.surface(w.length,0,head+.025,head+.102,-r,steel);
    }
  }
  for(const x of [-19.99,-9.83,.33]){
    k.plant(x,5.67,8.65,4.65,roof,2.1);
    k.volume(k.rect(x-4.325,x+4.325,3.345,7.995),roof,roof+2.16);
  }
  k.shed([-4.08,6.58,-5.24,1.45],roof,roof+2.87);
  k.proxy([-7.58,15.68,-14.56,-6.53],roof,head,steel,0);
}

export function poscoTower(k){
  const {base}=k.site;
  soffit(k,plan(0).filter((_,i)=>i!==2),base,steel);
  k.roof(plan(1),roof,0x8c9d96);
  // The inclined glass moves back 4.52 m over the height of the tower.
  // Bound the collision error at the seam to 38 cm with six sections.
  for(let j=0;j<6;j++)k.volume(plan((j+.5)/6),base+(roof-base)*j/6,base+(roof-base)*(j+1)/6);
  fold(k,base);
  returns(k,base);
  services(k);
  k.proxy([west,shoulder,north,south],base,roof,0x486868);
  k.proxy([shoulder,18.35,-14.68,.21],base,roof,0x518084);
  k.proxy([18.35,east,-13.42,-7.39],base,roof,0x649090);
}
