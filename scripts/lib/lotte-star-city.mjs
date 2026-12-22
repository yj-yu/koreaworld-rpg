// The department store and its lower covered mall on the station side.
// The public street footprint and its shop/road identities stay with the worker.
// See contributions/assets/lotte-star-city.json for references and estimates.
import { Vector3 } from 'three';
import { retailMesh } from './myeong-retail.mjs';
import { streetGlazing } from './star-city-frontage.mjs';
import { storeSkin } from './star-city-skin.mjs';
import { storeName } from './star-city-name.mjs';

export const store={
  id:'lotte-star-city',name:'롯데백화점 건대스타시티점',
  english:'Lotte Department Store, Konkuk Star City',gu:'광진구',
  previousName:'더클래식500 판매시설동',kind:3,flags:16,tile:'16_6',index:56,previous:578*.1,
  key:'2d59188a550a9d45f3307e04d4965c663daa5d8baedd7b64fa8eb53b940e1dbd',
  x:8246.27,z:3040.24,h:57.8,ry:-Math.acos(.926),r:74,yOff:0,
  lobby:56,porch:[8228.9,3024.5,7.8],
  floors:10,landing:[-26,20],
};
const ash=0xb3a180,ivory=0xe4d4b6,brass=0xd6ae43,glass=0x547d87,ink=0x30444d;
const steel=0x73888f,bright=0xb7c4bf,grey=0x898984,concrete=0xa5998c;
const dark=0x5c5046,leaf=0x415f32;
const low=4.75,garden=53.15,retail=18.6;
// Follow the lower wall clockwise in lot coordinates. South is positive z.
const base=[
  [61.68,1.62],[62.23,23.19],[47.87,23.04],[48.12,16.78],[22.67,16.21],
  [22.1,42.90],[-55.71,41.83],[-55.87,25.8],[-57.65,25.66],
  [-57.58,-.54],[-55.6,-.71],[-55.64,-1.88],[-27.89,-1.63],[-27.4,-5.72],
  [-20.9,-6.62],[-16.1,-7.41],[-14.7,-18.55],[-8.14,-21.65],[-5.08,-21.95],
  [-4.91,-22.88],[24.58,-22.56],[27.53,-21.62],[28.70,-22.64],[55.25,-22.31],
  [61.77,-18.88],
];
const box=(l,r,n,s)=>[[l,n],[r,n],[r,s],[l,s]];

export async function lotteStarCity(){
  const {uv,png}=storeSkin();
  const {face,strip,block,roof,finish}=retailMesh(store.id,0,0,{
    meshopt:false,roughness:.38,metallic:.16,receiveShadow:true,
  });
  const coll=[],far=[],walls=[];
  const sides=pts=>pts.map((p,i)=>strip(p,pts[(i+1)%pts.length]));
  const solid=(pts,low,h)=>coll.push({pts,low,h});
  function distant(l,r,n,s,y,h,tint,tag=0){
    far.push([l,r,n,s,y,h,tint]);walls.push(tag);
  }
  function raised(l,r,n,s,y,h,tint,top=tint){
    block(l,r,n,s,y,h,tint,top);
    solid(box(l,r,n,s),y,h);
  }

  // A single rectangular store rises behind the lower, L-shaped arcade.
  // Let the screen and the roof garden be independent walkable surfaces.
  function hall(){
    const plan=[[-55.64,-1.88],[22.86,-1.19],base[4],base[5],base[6],base[7]];
    const edge=sides(plan);
    solid(plan,low,garden);
    distant(-55.6,22.1,-1.6,42.3,low,garden,0xcab694);
    for(const [i,wall] of edge.entries()){
      const {length:w,surface,extrusion:rib}=wall;
      const n=Math.ceil(w/40);
      for(let j=0;j<n;j++){
        surface(j*w/n,(j+1)*w/n,low,garden,0,uv('stone',0,w/n/41));
      }
      surface(0,w,garden-.66,garden,.034,ash);
      if(i===0 || i===3){
        rib(0,w,low,low+.32,-.04,.18,ash,ivory);
        wall.cap(.2,w-.2,low-.015,.13,.01,uv('light'));
      }
      rib(.015,w-.015,garden-.2,garden+.25,-.12,.2,ivory,bright);
      if(i===0){
        storeName(wall,face,uv,'LOTTE',12.9,44.1,3.4);
        // Narrow horizontal ribbon high above the bowed gallery.
        rib(26,64.6,44.82,47.24,-.03,.27,ink,steel);
        surface(26.3,64.3,45.01,47,.286,uv('arcade',0,1,.25,0));
        for(let j=0;j<15;j++)surface(27+j*2.5,27.11+j*2.5,45.01,47,.3,steel);
      }
      if(i===3){
        for(const u of [12,31,53]){
          rib(u,u+4.7,low,garden-.7,-.04,.31,grey,ivory);
          surface(u+.18,u+4.52,low,garden-.86,.33,uv('vent'));
        }
      }
    }
    roof(plan,garden,concrete);

    // On Neungdong-ro the colored vitrine stands slightly proud of the
    // blind courses above. The narrow vertical bay turns the south corner.
    const west=strip([-57.66,25.68],[-57.59,-.56]);
    const {surface,length:w,extrusion:rib}=west;
    solid(box(-57.61,-55.49,-.57,25.68),low,garden);
    surface(0,w,low,garden,0,uv('stone',0,w/41));
    for(const [p,q] of [[[-55.36,25.68],[-57.66,25.68]],[[-57.59,-.56],[-55.29,-.56]]]){
      const end=strip(p,q);
      end.surface(0,end.length,low,garden,0,uv('stone',0,end.length/41));
    }
    west.cap(0,w,garden,-2.3,0,ivory);
    storeName(west,face,uv,'롯데백화점',w-10.7,45.05,2.45);
    surface(0,w,garden-.66,garden,.04,ash);
    rib(.02,w-.02,garden-.2,garden+.25,-.12,.2,ivory,bright);
    rib(0,w,low,low+.28,-.06,.29,steel,ivory);
    for(const [a,b] of [[1.4,11.7],[16.9,24.45]]){
      rib(a,b,low,10.73,-.04,.42,bright,ivory,steel);
      surface(a+.11,b-.11,low,10.58,.44,uv('mosaic'));
      wallLight(a,b);
      for(let i=1;i<5;i++){
        const u=a+i*(b-a)/5;
        rib(u-.075,u+.075,low,10.62,.44,.51,bright);
      }
    }
    function wallLight(a,b){
      west.cap(a+.12,b-.12,low-.012,.37,.06,uv('light'));
      rib(a,b,10.48,10.67,.08,.62,steel,bright);
      surface(a+.08,b-.08,10.51,10.56,.63,uv('light'));
    }
    const turn=strip(base[6],base[7]);
    turn.surface(0,5.94,low,garden-.18,.16,uv('arcade'));
    for(let i=0;i<60;i++)turn.extrusion(.02,5.93,5+i*.79,5.11+i*.79,.12,.44,steel,bright);
    turn.surface(7.11,turn.length-.34,low,10.48,.16,uv('mosaic'));
  }

  function arcade(){
    solid(base,low,retail);
    roof(base,retail,0x849695);
    distant(-16,61.7,-22.5,16.49,low,retail,0x9fa89c,4);
    const edges=sides(base);
    for(const [i,wall] of edges.entries()){
      if(i>=4 && i<12)continue;
      const {length:w,surface,extrusion:rib}=wall;
      if(i===13 || i===14)continue;
      const glazed=i===12 || i===15 || i===16 || i===21;
      const count=Math.max(1,Math.ceil(w/18));
      for(let j=0;j<count;j++){
        surface(w*j/count,w*(j+1)/count,low,retail,0,
          glazed?uv('arcade',0,Math.min(1,w/13),.52,0):uv('front',0,Math.min(1,w/11)));
      }
      rib(0,w,retail-.63,retail,-.15,.18,ash,ivory);
      if(i>=15){
        rib(0,w,low-.04,low+.29,-.03,.25,steel,bright);
        wall.cap(.07,w-.07,low-.06,.21,.04,uv('light'));
      }
      if(i===19 || i===22){
        // Yellow bent planes along the station concourse.
        for(const t of [1,w-6.1]){
          const p=wall.p;
          face([p(t,low,.27),p(t+3.2,retail+1,.27),p(t+4.8,retail+1,.27),p(t+1.6,low,.27)],brass);
          face([p(t+1.6,low,.27),p(t+4.8,retail+1,.27),p(t+5,retail+1,0),p(t+1.8,low,0)],dark);
          rib(t+3.2,t+5.7,retail-.15,retail+1,-.2,.27,brass);
        }
      }
    }
    entrance();
    gallery();
    skylights();
  }

  function entrance(){
    const wall=strip(base[13],base[15]);
    const {length:w,surface,extrusion:rib,p}=wall;
    const solidBand=(a,b,d,D,y,h)=>{
      const pt=(s,depth)=>{const [x,,z]=p(s,y,depth);return [x,z];};
      solid([pt(a,D),pt(b,D),pt(b,d),pt(a,d)],y,h);
    };
    const depth=.19;
    surface(0,w,-.25,retail,.04,uv('lobby'));
    for(let i=0;i<=6;i++){
      const s=w*i/6;
      rib(s-.056,s+.056,-.21,retail,.04,.175,bright);
    }
    for(let i=0;i<3;i++){
      const a=i*w/3,b=(i+1)*w/3;
      surface(a+.1,b-.1,-.14,3.47,depth,uv('door'));
      const x=(a+b)/2;
      for(const h of [x-.23,x+.23]){
        rib(h-.031,h+.031,1.14,1.88,depth,.34,ivory);
        for(const y of [1.14,1.82])rib(h-.035,h+.035,y,y+.06,depth,.36,steel);
      }
    }
    solidBand(0,w,-.48,depth,-.24,retail);
    for(const y of [3.45,6.42,9.51,12.64,15.77])
      rib(0,w,y,y+.136,.03,.24,steel,bright);
    rib(-.25,w+.25,4.1,4.52,-.1,2.8,ink,steel);
    solidBand(-.25,w+.25,-.1,2.8,4.1,4.52);
    storeName(wall,face,uv,'롯데백화점',w/2,3.99,.52,2.80);
    for(const [a,b] of [[.16,3.6],[w-3.6,w-.16]]){
      surface(a,b,4.24,4.30,2.815,uv('light'));
      wall.cap(a,b,4.08,2.5,.85,uv('light'));
    }
    for(const a of [.29,2.65,w-3.03,w-.67])
      rib(a,a+.35,4.5,4.57,.15,2.62,bright);
  }

  function gallery(){
    const rim=[];
    for(let i=0;i<=12;i++){
      const t=i/12;
      rim.push([-37.6+t*53.3,-1.93+.36*t-9.25*Math.sin(Math.PI*t)]);
    }
    const high=37.04;
    roof(rim,high,0x819da5);
    solid(rim,retail,high);
    distant(-36,13,-9.7,-1.6,retail,high,glass,-8);
    for(const [i,wall] of sides(rim).slice(0,-1).entries()){
      const {length:w,surface,extrusion:rib}=wall;
      const y=i<5?low:retail-.15;
      surface(0,w,y,high,0,uv('arcade',0,.375,(high-y)/(high-low),0));
      if(i<5){
        rib(0,w,low-.08,low+.21,-.05,.26,ink,steel);
        wall.cap(.05,w-.05,low-.09,.19,.04,uv('light'));
        const [u,v]=rim[i],[x,z]=rim[i+1];
        solid([[u,v],[x,z],[x,-1.48],[u,-1.49]],y,retail);
        // The lobby end of the gallery overhangs the footpath.
        face([[u,y,v],[x,y,z],[x,y,-1.48],[u,y,-1.49]],steel);
      }
      for(const a of [0,w/3,2*w/3])rib(a-.055,a+.055,y,high,-.06,.14,bright);
      for(let k=0;k<9;k++){
        const h=high-.04-k*(high-low)/8;
        if(h>y)rib(0,w,h-.12,h,-.04,.18,k%3?steel:bright);
      }
      wall.cap(0,w,high+.02,-.51,-.19,bright);
    }
    // A pale projecting jamb tapers away from the glass toward the street.
    const a=[-34.7,low,-4.14],b=[-41.04,high,-4.09];
    const c=[-36.02,high,-6.35],d=[-31.03,low,-6.4];
    face([a,b,c,d],uv('blade'));
    face([a,d,[d[0],low,-1.56],[a[0],low,-1.56]],steel);
    for(const [p,q] of [[a,b],[c,d]]){
      const back=([x,y])=>[x,y,-1.56];
      face([p,back(p),back(q),q],steel);
    }
    face([b,[b[0],high,-1.51],[c[0],high,-1.51],c],bright);
  }

  function skylights(){
    // The southern roof edge hides the entrance to the curved upper
    // gallery. Two folded roof lanterns identify the lower arcade above.
    const lantern=[[-12.6,-15.6],[.2,-18.12],[9.71,-16.32],[17.24,-10.65],
      [19.4,-6.7],[15.24,-4.14],[4.4,-2.96],[-10.52,-5.22]];
    for(const [plan,h] of [[lantern,23.24],
      [[[30.7,-10.4],[37.6,-18.62],[49.8,-10.16],[58.7,3.61],[56.12,5.37]],24.32]]){
      const [top,n]=[h-.18,plan.length];
      for(let i=0;i<n;i++){
        const side=strip(plan[i],plan[(i+1)%n]);
        side.surface(0,side.length,retail-.08,top,0,uv('arcade',0,.86,.25,0));
        side.extrusion(.01,side.length,top,h,-.12,.14,bright);
      }
      roof(plan,h,0x90b4bd);
      solid(plan,retail,h);
    }
    // A separate, sloping gold return at the east end of the concourse.
    const clad=strip([28.04,-20],[50.57,-7.2]);
    clad.extrusion(0,clad.length,retail,retail+.82,-.42,.42,brass);
    for(let i=0;i<10;i++){
      const x=-7.38+1.98*i;
      const n=-17.5+.031*(x-1)**2,s=-4.81;
      roof(box(x,x+.129,n,s),23.263,ivory);
    }
  }

  function tree(x,z,y,i){
    // A short trunk branches into three overlapping clusters around a
    // taller crown. The crown colours and normals are continuous across
    // each ring. The compact shared vertices also help at walking distance.
    const r=1.79+.18*(i%4),h=4.87+.35*(i%6);
    block(x-.13,x+.13,z-.13,z+.13,y,y+h*.59,dark);
    const greens=[0x2d4925,0x38552d,0x416332,0x55743b,0x5c813f,0x77964a,0x88a554];
    function cluster(cx,cy,cz,radius,rise,n,rows,seed){
      const point=(j,k)=>{
        const a=seed+(j%n)*Math.PI*2/n+k*.28;
        const t=k/(rows+1);
        const sample=Math.sin(a*13+k*7);
        const w=radius*Math.sin(Math.PI*t)*(.97+sample*.21);
        return [cx+w*Math.cos(a),cy+rise*(2*t-1+.14*Math.cos(9*a)),cz+w*Math.sin(a)];
      };
      const shade=(u,v,w)=>{
        const dx=u-cx,dz=w-cz,dy=(v-cy)/rise;
        const noise=Math.sin(13*u+9*w+5*v);
        const tone=Math.min(6,Math.max(0,Math.round(3+dy*2+noise*1.5)));
        const normal=new Vector3(dx/radius,dy+.13,dz/radius).normalize();
        return {color:greens[tone],normal};
      };
      const tip=[cx+.09,cy+rise,cz-.12],root=[cx,cy-rise,cz];
      for(let j=0;j<n;j++){
        face([point(j,1),point(j+1,1),root],shade);
        for(let k=1;k<rows;k++)
          face([point(j,k),point(j,k+1),point(j+1,k+1),point(j+1,k)],shade);
        face([point(j,rows),tip,point(j+1,rows)],shade);
      }
    }
    cluster(x,y+h*.64,z,r,h*.36,8,3,.53*i);
    for(let j=0;j<3;j++){
      const a=2.11*i+j*2.18;
      cluster(x+.69*r*Math.cos(a),y+h*(.5+j*.097),z+.72*r*Math.sin(a),r*.71,h*.21,6,2,a);
    }
  }

  function gardenRoof(){
    // A projecting cornice and six open rails, not an extra lit floor.
    const fence=box(-55.38,21.38,-1.18,41.45);
    for(const wall of sides(fence)){
      const {length:w,extrusion:rib,p}=wall;
      for(let i=0;i<6;i++){
        const top=store.h-i*.724;
        rib(0,w,top-.22,top,-.36,.01,ivory,bright,ash);
      }
      const n=Math.ceil(w/4.31);
      for(let i=0;i<n;i++){
        const u=i*w/n;
        rib(u,u+.25,garden,store.h,-.56,-.19,ivory);
      }
      const point=(u,d)=>{const [x,,z]=p(u,garden,d);return [x,z];};
      solid([point(0,.01),point(w,.01),point(w,-.56),point(0,-.56)],garden,store.h);
    }
    distant(-55.4,21.4,-1.18,41.45,garden,store.h,0xb3af90);
    const floor=box(-51.3,19,2,39.1);
    face([0,3,2,1].map(i=>[floor[i][0],garden+.016,floor[i][1]]),uv('floor'));
    const lawn=(l,r,n,s)=>{
      raised(l,r,n,s,garden,garden+.65,ash,leaf);
      for(const wall of sides(box(l,r,n,s)))wall.cap(0,wall.length,garden+.68,-.23,.03,ivory);
    };
    lawn(-51.2,-40.9,4.1,36.44);
    lawn(-37.7,-13.1,4.41,11.68);
    lawn(-37.7,-13.1,29.47,36.44);
    for(let j=0;j<7;j++){
      for(const x of [-48.47,-43.75])tree(x,6.7+4.38*j,garden+.65,j+(x<-46?1:4));
      for(const z of [7.6,32.9])tree(-35.25+3.32*j,z+Math.sin(j),garden+.65,15+j+(z<10?4:0));
    }
    for(const z of [14.5,25.68])for(let i=0;i<3;i++){
      const x=-35+7.17*i;
      raised(x,x+3.62,z,z+.74,garden,garden+.53,dark,0xae7a52);
      for(let j=1;j<4;j++)roof(box(x+.032,x+3.59,z+j*.171,z+j*.171+.029),garden+.54,dark);
    }
    // Eastern plant enclosure and two rows of rooftop equipment.
    raised(1.36,19.82,3.5,39.71,garden,garden+.32,concrete);
    for(const z of [5,34.35])raised(2.12,18.94,z,z+3.91,garden+.32,garden+3.42,grey,bright);
    for(let j=0;j<4;j++)for(const x of [3.1,11.5]){
      const z=10.71+j*5.78;
      raised(x,x+6.41,z,z+4.39,garden+.32,garden+2.86,bright,0xbabfba);
      const ac=strip([x,z],[x+6.41,z]);
      ac.surface(.18,6.22,garden+.59,garden+2.74,.025,uv('vent',0,1,.41,0));
      for(const q of [1.82,4.59]){
        const fan=Array.from({length:12},(_,k)=>[x+q+1.19*Math.cos(k*Math.PI/6),
          z+2.19+1.19*Math.sin(k*Math.PI/6)]);
        roof(fan,garden+2.88,ink);
        roof(box(x+q-.12,x+q+.12,z+1.01,z+3.37),garden+2.893,steel);
      }
    }
    raised(-10.24,-2.28,15.22,25.16,garden,garden+3.84,ash,bright);
    const hut=strip([-10.24,25.16],[-10.24,15.22]);
    hut.surface(3.22,6.72,garden+.03,garden+2.94,.03,uv('door'));
    hut.extrusion(2.64,7.2,garden+2.93,garden+3.1,-.08,1.09,steel,bright);
    hut.surface(3.56,6.39,garden+2.95,garden+3.04,1.11,uv('light'));
  }

  hall();
  arcade();
  gardenRoof();
  streetGlazing(store,base,{strip,face,uv});
  const asset=await finish(await png());
  return {asset,coll,far,walls};
}
