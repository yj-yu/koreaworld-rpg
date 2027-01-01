// The two northern buildings have projecting blue corners, pale flank
// walls and a round deck set above the roof. The side facing the court
// turns through forty-five degrees at the end of the long glazed wall.
import {white,stone,trim,steel,ink,glass,paint,alloy,ivory,pad,rail} from './hyperion-ii-glass.mjs';
import {roofFinish} from './hyperion-ii-finishes.mjs';

const {round,max,min,cos,sin,PI}=Math;
function elevation(k,w,site,i,base,roof){
  const {surface,rib,cap,post,length:l}=w;
  if(l<2.26){
    surface(0,l,base,roof,0,trim);
    return;
  }
  const rows=site.floors-2,step=(roof-base)/rows;
  // On the northern elevation the recessed stair is visible between the
  // forward stack of louvers and the wider stone pier with band windows.
  if(i===3){
    surface(0,l,base,roof,0,k.uv('suites',0,1/12,rows/38,0));
    for(let j=0;j<rows;j++){
      const y=base+step*j;
      surface(0,l,y,y+.47,.47,stone);
      cap(0,l,y+.47,0,.47,trim);
      k.fine(()=>cap(0,l,y,.47,0,steel));
    }
    return;
  }
  const north=i===1,n=max(1,round(l/(north?3.66:2.76))),pitch=l/n;
  const glassBay=i===5||i===7||i===9;
  const belt=north?round(rows*.43):8;
  for(let j=0;j<n;j++){
    const a=j*pitch,b=a+pitch,band=(i+j+site.number)%6+(glassBay?0:6);
    if(north&&j===(site.number===205?n-1:0)){
      const v=band-6,y=roof-step*belt;
      surface(a,b,base,y,0,k.uv('suites',band/12,(band+1)/12,rows/38,belt/38));
      surface(a,b,y,roof,0,k.uv('suites',v/12,(v+1)/12,belt/38,0));
    }else surface(a,b,base,roof,0,k.uv('suites',band/12,(band+1)/12,rows/38,0));
    if(!glassBay&&j>0&&j%3===0)rib(a,a+.43,base,roof,-.09,.28,stone,white,trim);
    else if(j>0)surface(a,a+.083,base,roof,.056,steel);
    if(glassBay)k.fine(()=>{
      const t=(a+b)/2;
      post(t-.043,t+.043,base,roof,0,.127,steel);
      cap(t-.043,t+.043,base,.127,0,steel);
    });
  }
  const width=min(l/6,glassBay?.18:.57);
  for(const a of [0,l-width])rib(a,a+width,base,roof,-.06,.36,glassBay?steel:white,stone,trim);
  rib(0,l,roof-.53,roof,-.24,.47,white,white,steel);
  if(!glassBay){
    const y=roof-step*belt;
    rib(0,l,y,y+step*.46,-.11,.42,stone,white,trim);
    const next=y+step;
    for(let j=0;j<n;j++){
      const a=j*pitch;
      surface(a+.31,a+pitch-.29,next+.16,next+step-.24,.07,k.uv('vent'));
    }
    return;
  }
  // The projecting stack has a continuous line of metal sunshades.
  if(i===7)return;
  if(i===5)for(let j=1;j<rows;j+=2){
    const y=roof-step*j;
    surface(0,l,y-.085,y+.07,.199,trim);
  }
  for(let j=2;j<rows;j+=2){
    const y=roof-j*step;
    surface(0,l,y-.09,y+.085,.205,alloy);
    k.fine(()=>{
      cap(0,l,y+.085,0,.21,white);
      cap(0,l,y-.09,.21,0,ink);
    });
  }
}

function roundDeck(k,site,x,z,y){
  const h=site.h,r=11.72;
  const house=k.rect(x-6.7,x+6.7,z-6.74,z+6.74);
  k.prism(house,y,h-1.09,stone,alloy);
  k.volume(house,y,h-1.09);
  // At skyline distance the ribs and posts are absent. The smaller
  // support block meets the plate without thickening its overhang.
  const farSoffit=h-.54;
  k.proxy([x,z],13.4,13.48,y,farSoffit,0,white,0);
  for(const w of k.sides(house)){
    for(let i=0;i<3;i++){
      const s=1.08+i*2.15;
      w.surface(s,s+1.18,h-5.62,h-1.53,.024,k.uv('vent'));
      w.rib(s-.14,s+.02,h-6.36,h-1.14,-.06,.22,white,trim);
    }
    w.surface(8.03,12.34,y+1.13,y+3.36,.036,k.uv('vent'));
  }
  for(let j=0;j<8;j++){
    const a=j*PI/4,u=x+9.63*cos(a),v=z+9.63*sin(a);
    const post=k.rect(u-.29,u+.29,v-.29,v+.29);
    k.prism(post,y,h-.38,stone);
    k.volume(post,y,h-.38);
  }
  const disc=k.circle(x,z,r,40);
  k.cover(disc,h,pad);
  k.cover(disc,h-.48,steel,true);
  k.volume(disc,h-.48,h,true);
  k.stop([x,z]);
  k.proxy([x,z],20.55,20.55,farSoffit,h,0,stone,0);
  // The deck is circular. Keep the lamps and edge band independent of
  // the collision outline so the lift also works on the low tier.
  for(const [i,w] of k.sides(disc).entries()){
    w.cap(0,w.length,h+.024,-.73,-.46,paint);
    w.surface(0,w.length,h-.097,h,0,white);
    w.surface(0,w.length,h-.409,h-.097,0,alloy);
    w.surface(0,w.length,h-.48,h-.409,0,rail);
    if(i%5===0)w.surface(.45,w.length-.45,h-.39,h-.12,.032,k.uv('light'));
  }
  // The street photograph shows an exposed supporting frame beneath
  // the deck. Keep all ribs between the existing house and slab levels.
  function support(a){
    const c=cos(a),s=sin(a);
    const start=Math.min(6.7/Math.abs(c),6.74/Math.abs(s));
    const p=(r,d)=>[x+r*c+d*s,z+r*s-d*c];
    const w=k.strip(p(start-.02,-.115),p(11.55,-.115));
    w.post(0,w.length,h-1.03,h-.48,0,.23,alloy,steel);
    w.cap(0,w.length,h-1.03,.23,0,stone);
    const back=k.strip(p(11.55,.115),p(start-.02,.115));
    back.surface(0,w.length,h-1.03,h-.48,.23,alloy);
  }
  for(let j=0;j<8;j++){
    support(j*PI/4);
    k.fine(()=>support((j+.5)*PI/4));
  }
  // Only the circular patch is distinct in the oblique views.
  const mark=k.circle(x,z,4.38,28);
  k.cover(mark,h+.026,paint);
  for(const w of k.sides(mark))w.cap(-.026,w.length+.026,h+.027,0,.17,ivory);
}

export function suites(k,site,plan,top){
  const west=site.number===205,roof=site.h-10.72;
  const place=([a,b])=>west?[a,b]:[5.2-a,b-.84];
  const points=[[-27.55,-8.4],[-23.7,-12.8],[-8.76,-12.8],[-8.76,-11.22],
    [-5.44,-11.22],[-5.44,-12.51],[7.09,-12.51],[7.09,-10.67],
    [14.51,-6.23],[20.86,.81],[4.35,16.7],[3.2,16.7],
    [3.2,29.38],[-7.35,29.38],[-7.35,27.32],[-14.11,27.32],
    [-14.11,29.38],[-27.55,29.38]].map(place);
  if(!west)points.reverse();
  k.volume(points,top,roof);
  roofFinish(k,points,roof,'ivory');
  k.cover(points,top-.016,trim,true);
  for(const [i,w] of k.sides(points).entries()){
    const index=west?i:(points.length*2-2-i)%points.length;
    elevation(k,w,site,index,top,roof);
  }
  for(const w of k.sides(plan)){
    if(w.length<2.51)continue;
    w.rib(.05,w.length-.05,top-.68,top,-.06,.53,stone,white,trim);
  }
  k.proxy(place([-12.22,8.58]),30.44,41.62,-7,roof,0,glass);
  k.proxy(place([5.72,.37]),18.22,22.72,-7,roof,west?PI/4:-PI/4,0x779692);
  const landing=place([5.81,1.02]);
  roundDeck(k,site,...landing,roof);
  const box=(a,b,p,q)=>{
    const pts=k.rect(a,b,p,q).map(place);
    return west?pts:pts.reverse();
  };
  const shaft=box(-26.81,-12.29,-11.04,-1.54);
  k.prism(shaft,roof,roof+4.11,white,ivory);
  k.volume(shaft,roof,roof+4.11);
  for(const w of k.sides(shaft)){
    w.surface(.59,w.length-.59,roof+.77,roof+3.22,.034,k.uv('vent'));
    w.rib(0,w.length,roof+3.9,roof+4.11,-.06,.22,white);
  }
  for(let j=0;j<3;j++){
    const unit=box(-25.91,-21.88,4+j*5.75,8.17+j*5.75);
    k.prism(unit,roof,roof+1.84,steel,alloy);
    k.volume(unit,roof,roof+1.84);
    for(const w of k.sides(unit))w.surface(.24,w.length-.24,roof+.22,roof+1.67,.027,k.uv('vent'));
    k.fine(()=>{
      const [x,z]=place([-23.9,6.09+5.75*j]);
      k.cover(k.circle(x,z,1.52,12),roof+1.87,rail);
      for(let i=-2;i<=2;i++){
        const u=x+i*.45;
        k.cover(k.rect(u-.052,u+.052,z-1.25,z+1.25),roof+1.93,alloy);
      }
    });
  }
}
