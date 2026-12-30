// U-Square in Gwangju, south of Mujin-daero. +z points to the coach bays.
// Metre outlines from OpenStreetMap contributors, ODbL. Way IDs below.
// The public platform and vehicle pass still owns the coaches and shelters.
import {edges} from './lib/residential-shell.mjs';
import {retailShell,shopCladding} from './lib/retail-shell.mjs';
import {addPolyFrustum} from './lib/heritage-park-kit.mjs';

const id='gwangju-mujin-terminal',x=-8706,z=266936;
const main=[ // 419999410
  [0.18,63.71],[-12.3,63.12],[-24.43,61.16],[-38.39,56.11],[-49.02,50.47],
  [-60.64,42.29],[-72.59,31.87],[-80.03,23.51],[-88.14,12.16],[-95.38,-2.8],
  [-99.02,-14.08],[-101.41,-26.99],[-102.08,-44.2],[-102.36,-51.28],[-33.36,-48.79],
  [-33.22,-42.46],[-32.81,-36.12],[-31.21,-29.79],[-27.06,-22.91],[-21.52,-16.22],
  [-17.25,-12.45],[-11.4,-9.23],[-5.44,-7.61],[-0.5,-7.26],[4.66,-7.2],
  [11.84,-8.35],[19.76,-11.89],[24.76,-15.98],[29.04,-20.94],[32.42,-26.64],
  [34.88,-33.5],[36.33,-40.23],[37.12,-46.26],[104.06,-43.83],[103.81,-36.65],
  [103.68,-32.84],[102.91,-10.58],[98.58,-0.49],[93.1,10.09],[82.75,25.12],
  [67.68,39.92],[54.27,49.08],[41.57,56.42],[28.73,60.57],[14.94,62.92],
];
const arc=[ // 1025401415
  [-41.37,-32.95],[-35.92,-19.28],[-26.55,-8.09],[-14.23,-0.5],[-1.02,2.31],
  [14.09,1.2],[27.18,-4.87],[37.75,-14.88],[44.71,-27.8],[61.49,-20.77],
  [60.74,-16.98],[54.97,-19.62],[54.4,-18.3],[73.35,-9.63],[73.93,-10.97],
  [68.11,-13.64],[70.92,-16.82],[86.94,-10.1],[91.73,-8.1],[75.43,19.13],
  [49.93,40.63],[34.73,47.38],[16.51,52.63],[-0.54,53.78],[-15.96,51.97],
  [-31.05,47.48],[-45.18,40.91],[-60.73,29.97],[-70.8,19.55],[-81.39,2.91],
  [-89.35,-16.3],[-71.15,-22.66],[-70.26,-19.9],[-73.92,-18.69],[-73.56,-17.55],
  [-54.06,-24.05],[-54.42,-25.2],[-57.65,-24.18],[-58.54,-26.96],
];
const westVent=[ // 1025401416
  [-73.58,-30.86],[-73.03,-33.2],[-71.74,-35.21],[-69.87,-36.67],[-67.64,-37.39],
  [-65.3,-37.29],[-63.13,-36.4],[-61.45,-34.9],[-60.33,-32.95],[-58.54,-26.96],
  [-57.65,-24.18],[-54.42,-25.2],[-54.06,-24.05],[-73.56,-17.55],[-73.92,-18.69],
  [-70.26,-19.9],[-71.15,-22.66],
];
const eastVent=[ // 1025401417
  [63.85,-18.06],[62.1,-19.77],[61.76,-20.66],[61.19,-21.84],[60.98,-24.24],
  [61.55,-26.57],[62.87,-28.57],[64.75,-30.0],[66.99,-30.69],[69.33,-30.56],
  [71.49,-29.64],[73.15,-28.13],[74.25,-26.16],[74.68,-23.93],[74.4,-21.68],
  [73.44,-19.62],[71.89,-17.99],[70.25,-17.09],[69.92,-16.96],[67.73,-16.62],
  [66.44,-16.87],
];
const eastLift=[ // 1025401418
  [63.85,-18.06],[66.44,-16.87],[67.73,-16.62],[69.92,-16.96],[70.25,-17.09],
  [70.92,-16.82],[68.11,-13.64],[73.93,-10.97],[73.35,-9.63],[54.4,-18.3],
  [54.97,-19.62],[60.74,-16.98],[61.49,-20.77],[61.76,-20.66],[62.1,-19.77],
];
const loft=[ // 1025401419
  [-66.25,-13.16],[-56.58,-18.33],[-50.95,-9.73],[-45.9,-2.01],[-30.92,10.22],
  [-13.04,17.23],[-1.73,17.9],[6.06,18.37],[24.61,13.49],[40.85,3.1],
  [48.02,-4.36],[53.87,-12.39],[64.19,-4.99],[54.91,8.72],[35.77,23.4],
  [13.09,31.09],[-10.79,31.0],[-33.41,23.14],[-52.44,8.31],[-60.18,-0.54],
];
const eastGlass=[ // 1025401420
  [15.58,40.99],[28.69,37.39],[41.32,31.88],[53.27,23.21],[62.79,13.57],
  [72.55,2.44],[75.61,4.84],[63.43,20.27],[55.26,28.15],[47.04,34.08],
  [32.94,41.51],[16.02,45.88],
];
const westGlass=[ // 1025401421
  [-20.69,39.52],[-21.58,44.34],[-38.01,38.31],[-51.34,29.52],[-58.96,22.8],
  [-66.36,14.15],[-77.03,-2.43],[-73.75,-4.51],[-65.09,7.55],[-56.52,18.08],
  [-45.44,27.9],[-33.39,34.64],
];
const eastLight=[ // 1025401422
  [11.47,5.54],[20.44,2.41],[29.58,-1.95],[36.7,-8.16],[43.34,-16.71],
  [46.03,-15.23],[41.19,-8.22],[32.4,-0.23],[23.37,4.87],[12.31,8.56],
];
const westLight=[ // 1025401423
  [-43.6,-21.74],[-38.47,-13.57],[-35.02,-9.18],[-32.13,-5.5],[-24.55,0.09],
  [-14.88,4.64],[-15.62,7.68],[-23.4,4.55],[-33.07,-2.28],[-40.08,-10.05],
  [-46.24,-20.18],
];
const court=[ // 1025401424
  [-33.22,-59.99],[-28.36,-59.75],[-19.96,-59.34],[-9.13,-58.81],[16.29,-57.58],
  [26.54,-57.08],[30.58,-56.88],[37.56,-56.55],[37.12,-46.26],[36.33,-40.23],
  [34.88,-33.5],[32.42,-26.64],[29.04,-20.94],[24.76,-15.98],[19.76,-11.89],
  [11.84,-8.35],[4.66,-7.2],[-0.5,-7.26],[-5.44,-7.61],[-11.4,-9.23],
  [-17.25,-12.45],[-21.52,-16.22],[-27.06,-22.91],[-31.21,-29.79],[-32.81,-36.12],
  [-33.22,-42.46],[-33.36,-48.79],
];
const stageRoof=[ // 1025401427
  [-5.29,-63.72],[11.71,-62.91],[11.29,-53.42],[-5.72,-54.23],
];
const eastWing=[ // 1193728621
  [71.49,-29.64],[75.93,-37.54],[103.81,-36.65],[103.68,-32.84],[95.1,-33.04],
  [93.33,-22.95],[91.15,-14.7],[88.4,-15.08],[86.94,-10.1],[70.92,-16.82],
  [70.25,-17.09],[71.89,-17.99],[73.44,-19.62],[74.4,-21.68],[74.68,-23.93],
  [74.25,-26.16],[73.15,-28.13],
];
const deck=6.48,roof=13.86,top=19.82;
const pearl=0xe9e7de,tin=0xb3b6ba,smoke=0x464851,ink=0x252c35,slate=0x737982,glass=0x365968;
const lime=0xaed93e,cedar=0x95b237,bronze=0x9c7b55,concrete=0xb0aaa0;
const rect=(a,c,d,e)=>[[a,d],[c,d],[c,e],[a,e]];
const plat=[];
// Original lettering of the public terminal name. Each glyph fits a
// 24 px cell. The side facing the road reads from east to west.
const strokes=[
  [[3,3,11,3,10,8],[6,7,6,11],[2,11,13,11],[16,2,16,13],[16,7,20,7]],
  [[4,4,17,4],[11,4,10,7,3,11],[11,5,13,8,18,10],[2,14,20,14],[11,14,11,22]],
  [[4,2,17,2],[11,2,9,5,4,7],[11,3,13,5,18,7],[2,11,20,11],[11,8,11,11]],
  [[6,2,9,2],[2,5,13,5],[16,2,16,13],[16,7,20,7],[5,15,5,22,16,22,16,15],[5,18,16,18]],
  [[3,4,3,19,11,19,11,4],[3,11,11,11],[18,2,18,22],[12,11,18,11]],
  [[11,4,10,8,7,12,3,15],[11,6,14,11,19,15],[2,20,20,20]],
  [[12,4,3,4,3,19,13,19],[3,11,11,11],[12,10,18,10],[18,2,18,22]],
  [[3,4,12,4,12,19,3,19,3,4],[18,2,18,22]],
  [[3,2,3,10,12,10],[16,2,16,11],[10,6,16,6],[5,14,16,14,16,18,5,18,5,22,17,22]],
];
function nameplate(x,y){
  const u=255-x-20,i=Math.floor(u/24),a=u-i*24,d=y-4;
  const at=(X,Z,R,S)=>Math.abs(Math.hypot((a-X)/R,(d-Z)/S)-1)*S;
  let distance=i===0||i===2?at(11,17.8,6.2,3.92):i===3?at(7.7,9.37,3.96,2.41):32;
  for(const path of strokes[i]||[])for(let j=0;j<path.length-2;j+=2){
    const dx=path[j+2]-path[j],dz=path[j+3]-path[j+1],v=a-path[j],w=d-path[j+1];
    const t=Math.max(0,Math.min(1,(dx*v+dz*w)/(dx*dx+dz*dz)));
    distance=Math.min(distance,Math.hypot(v-t*dx,w-t*dz));
  }
  const k=Math.min(1,Math.max(0,distance-.84));
  const glow=49+63*(y/32)**3;
  return [[34+165*k,43+160*k,52+152*k],[242-(242-glow)*k,217-(217-glow)*k,166-(166-glow)*k]];
}
function paint(x,y){
  if(y>=192&&y<224)return nameplate(x,y-192);
  if(y>=224&&y<288){
    if(x<64){
      const u=(x-31.5)/32,v=(y-255.5)/32;
      const mix=94*Math.max(0,1-u*u-v*v)**2;
      return [[204,199,186],[mix,mix*.795,mix*.53]];
    }
    if(x<96){
      const col=[[236,148,27],[23,136,112],[20,114,93],[221,164,36],[208,104,31],[156,192,43]][Math.floor((y-224)/10)%6];
      const t=(y-224)%10;
      return [col.map(q=>q-2*t),col.map(q=>q*(.42-.021*t))];
    }
    const edge=x%12<3,g=10+39*Math.sin(x*Math.PI/32)**2+29*((y-224)/64)**4;
    return [edge?[34,47,61]:[64,79,91],edge?[8,13,26]:[g+7,g+18,g+33]];
  }
  if(y<96){
    const t=y/96,j=x%16,shade=(j===0||y%24===0?-13:0)+3*Math.sin(x*.065)+((x>>4)+(y>>3))%4;
    const wash=38+23*(1-t)**3+91*t**3*(.64+.36*Math.cos((x-8)*Math.PI/16));
    return [[221,222,218].map(q=>q+shade),[wash,wash*.937,wash*.83]];
  }
  if(y<192){
    const a=x%16,v=y%16,j=(x>>4);
    const bar=!a||!v||v===6,dark=(j+2)%4===1;
    const rail=v===12&&(j%3===0||a>6);
    const lamp=(v===2||v===3)&&a>=2&&a<14;
    const frost=v===10||v===11,edge=a<3;
    const shade=(lamp?45:rail?-12:frost?19:0)-3*v+(edge?-11:0);
    const gain=(dark ? .58:1)*(lamp ? .91:rail ? .17:frost ? .61:v>11 ? .26:.43)*(edge ? .76:1);
    return [bar?[45,51,57]:[77,110,122].map(q=>q+shade),bar?[8,12,16]:(j%6<4?[241,194,136]:[166,197,226]).map(q=>q*gain)];
  }
  if(y>=288&&y<352){
    const t=y-288,u=x%16;
    const l=t%8<2||u===0;
    return [l?[43,46,50]:[71,79,84],l?[7,9,12]:[19,25,33]];
  }
  return shopCladding(x,y);
}
const {b,box,quad,beam,hit,flat,face,panel,block,lamp,litQuad,farBox,write}
  =retailShell({x,z,paint,trim:[249,215,156]});
function inset(path,r){
  const norm=([x,z],[a,d])=>{
    const L=Math.hypot(a-x,d-z);
    return [(z-d)/L,(a-x)/L];
  };
  return path.map((q,i)=>{
    const p=norm(path[(i+path.length-1)%path.length],q),n=norm(q,path[(i+1)%path.length]);
    const k=r/(1+p[0]*n[0]+p[1]*n[1]);
    return q.map((v,j)=>+(v+k*(p[j]+n[j])).toFixed(3));
  });
}
const hall=inset(main,3.7);
// The single storey concourse is set back under the continuous eave.
// Only the two long straight ends and the bowl face the shopping court.
function concourse(){
  hit(hall,-8,deck-.62);
  hit(arc,deck-.03,roof);
  plat.push({pts:main,slope:[deck,0,0]});
  flat(main,deck,concrete);
  flat(main,deck-.62,tin,false);
  edges(b,hall,(i,L,p,band)=>{
    const end=i===13||i===32,inner=i>13&&i<32;
    const front=end||inner;
    band(0,1,-8,.66,0,smoke);
    panel(p,0,1,.54,5.62,0,1,L);
    band(0,1,5.57,5.9,0,ink);
    band(0,1,3.47,3.59,.071,tin);
    const n=Math.max(1,Math.round(L/(front?7.25:8.3)));
    for(let j=0;j<n;j++){
      const c=(j+.5)/n,w=Math.min(1.58/L,.32/n),u=j/n,v=(j+1)/n;
      beam(p(u,-.58,.15),p(u,5.93,.15),.181,tin);
      band(u,u+.1/L,-.3,5.83,.284,smoke);
      // The separate platform system brings roof tiles under the eave.
      // Support this edge at the mullions, clear of both doors and tiles.
      if(!front){
        beam(p(u,-.66,1.04),p(u,deck-.53,1.04),.29,tin);
        beam(p(u,3.92,1.04),p(u,deck-.53,.22),.115,slate);
      }
      if(L/n<4)continue;
      band(c-w,c+w,-.37,3.55,.11,ink);
      lamp(band,c-w+.09/L,c-.039/L,.02,3.29,.13,front?'lobby':'glass');
      lamp(band,c+.039/L,c+w-.09/L,.02,3.29,.13,front?'lobby':'glass');
      band(c-w,c+w,2.68,2.78,.14,tin);
      band(c-w,c+w,.12,.32,.17,slate);
      for(const k of [-1,1]){
        const l=c+w*k;
        band(l-.05/L,l+.05/L,-.23,3.47,.174,tin);
        lamp(band,c+k*w*.5-.29/L,c+k*w*.5+.29/L,1.31,1.49,.166,'steel');
      }
      if(front){
        for(const k of [-1,1])beam(p(c+k*.16/L,.92,.2),p(c+k*.16/L,1.69,.2),.037,bronze);
        const a=u+.135/n,d=v-.135/n;
        band(a,d,3.78,4.66,.11,ink);
        lamp(band,a+.16/L,d-.16/L,3.89,4.54,.135,i%3?'shop':'steel');
        lamp(band,c-w*.86,c+w*.86,4.13,4.28,.14,'trim');
      }else{
        const a=c-.61/L,d=c+.61/L;
        band(d,a,3.8,5.44,1.37,ink);
        band(a,d,3.8,5.44,1.39,ink);
        beam(p(c,5.41,1.37),p(c,5.91,1.37),.065,smoke);
        // An arrow towards the doors. No invented bay numbers.
        const q=(a,h)=>p(c+a/L,h,1.4);
        litQuad(q(-.08,4.38),q(-.08,4.96),q(.08,4.96),q(.08,4.38),'trim');
        for(const k of [-1,1]){
          litQuad(q(0,4.28),q(0,4.49),q(k*.37,4.86),q(k*.37,4.65),'trim');
        }
        lamp(band,a+.12/L,d-.12/L,5.15,5.23,1.4,'glass');
        band(a,d,3.94,4.06,1.41,bronze);
      }
      litQuad(p(c-w,5.847,2.23),p(c-w,5.847,2.51),p(c+w,5.847,2.51),p(c+w,5.847,2.23),'trim');
    }
  });
}
function galleries(){
  edges(b,main,(i,L,p,band)=>{
    band(0,1,deck-.63,deck,0,pearl);
    const inner=i>13&&i<32;
    const rim=(left,right)=>{
      if(inner){
        band(left,right,deck,deck+1.11,0,pearl);
        band(left,right,deck+.08,deck+.16,.04,tin);
        band(right,left,deck,deck+1.11,-.19,concrete);
        quad(p(left,deck+1.11),p(right,deck+1.11),p(right,deck+1.11,-.19),p(left,deck+1.11,-.19),tin);
        lamp(band,left,right,deck+.08,deck+.135,.048,'trim');
        const q=(u,d)=>{const [a,,v]=p(u,0,d);return [a,v];};
        hit([q(left,0),q(right,0),q(right,-.19),q(left,-.19)],deck-.06,deck+1.11);
      }else{
        band(left,right,deck,deck+.41,0,tin);
        band(right,left,deck,deck+.41,-.13,slate);
        band(left,right,deck-.52,deck-.31,.017,smoke);
        lamp(band,left,right,deck-.19,deck-.12,.021,'steel');
      }
    };
    if(i===22)rim(0,(-3.42+5.44)/4.94);
    else if(i===23)rim((3.42+.5)/5.16,1);
    else rim(0,1);
    const n=Math.max(1,Math.ceil(L/10));
    for(let j=0;j<n;j++){
      if(i<13||i>32||(i>=19&&i<=27))continue;
      const c=(j+.43)/n;
      beam(p(c,-.66,-.7),p(c,deck-.53,-.7),.29,tin);
      beam(p(c,3.92,-.7),p(c,deck-.53,-2.36),.115,slate);
    }
  });
  flat(arc,roof,0x9c9e99);
  edges(b,arc,(i,L,p,band)=>{
    if((i>=8&&i<18)||i>=30){
      panel(p,0,1,deck,roof,0,L>14?1:0,L);
      return;
    }
    const inner=i<8;
    panel(p,0,1,deck,9.94,0,1,L);
    band(0,1,9.88,11.04,0,ink);
    panel(p,0,1,11.01,12.45,0,3,L);
    panel(p,0,1,12.36,roof,0,0,L);
    for(const y of [9.64,11,12.24]){
      band(0,1,y,y+.28,.217,pearl);
      quad(p(0,y,0),p(1,y,0),p(1,y,.234),p(0,y,.234),slate);
      if(y===9.64)lamp(band,0,1,y+.019,y+.11,.24,inner?'trim':'steel');
    }
    const n=Math.ceil(L/6.9);
    for(let j=0;j<n;j++){
      const c=(j+.5)/n,w=.36/n;
      beam(p(c-w,deck,.12),p(c-w,9.73,.12),.112,tin);
      band(c-w,c+w,9.92,10.86,.11,j%2?0x424956:0x6b5144);
      lamp(band,c-w*.7,c+w*.7,10.23,10.45,.123,j%2?'glass':'lobby');
    }
  });
}
// Match the steps, including the flat tread under a stopped character.
// The top tread extends a few centimetres past the arc of the balcony.
function stairs(){
  const toe=-19.89,end=-7.02,n=39,a=3.42,step=(end-toe)/n,rise=deck/n;
  plat.push({pts:rect(-a,a,toe,end),slope:[rise,rise/step,-toe,0,0,rise]});
  for(let j=0;j<n;j++){
    const d=toe+step*j,h=(j+1)*rise;
    const y=j===0?-.4:h-rise;
    quad([-a,y,d],[-a,h,d],[a,h,d],[a,y,d],slate);
    quad([-a,h,d],[-a,h,d+step],[a,h,d+step],[a,h,d],concrete);
    if(j%3===0)litQuad([-a+.22,h-.065,d-.012],[-a+.22,h-.025,d-.012],
      [a-.22,h-.025,d-.012],[a-.22,h-.065,d-.012],'trim');
  }
  for(const k of [-1,1]){
    const X=k*a;
    hit(rect(X-.16,X+.16,toe,end),-.55,deck+.93);
    const v=X-.124*k;
    quad([X,-.32,toe],[X,.34,toe],[X,deck+.28,end],[X,-.32,end],concrete);
    quad([v,.34,toe],[v,deck+.28,end],[X,deck+.28,end],[X,.34,toe],tin);
    quad([v,-.07,toe],[v,.34,toe],[v,deck+.28,end],[v,deck-.1,end],concrete);
    beam([X,.29,toe],[X,deck+.24,end],.114,tin);
    beam([X,.11,toe],[X,deck+.13,end],.22,pearl);
    const a0=X-k*.188;
    litQuad([a0,.22,toe],[a0,.31,toe],[a0,deck+.25,end],[a0,deck+.16,end],'trim');
  }
  for(const X of [-a,0,a]){
    beam([X,1.03,toe-.38],[X,deck+1.03,end],.066,ink);
    for(let j=0;j<=n;j+=3){
      const d=toe+step*j,h=j*rise;
      beam([X,h,d],[X,h+1.13,d],.048,tin);
    }
  }
}
const grade=z=>.095+z*.00524;
function forecourt(){
  // A very shallow crossfall follows the mapped ground from the stairs
  // to the stage. A matching walk surface keeps the whole apron usable.
  const first=b.buckets[0].pos.length;
  flat(court,0,0xccc7ba);
  const pos=b.buckets[0].pos;
  for(let j=first;j<pos.length;j+=3)pos[j+1]=grade(pos[j+2]);
  plat.push({pts:court,slope:[grade(0),.00524,0]});
  edges(b,court,(i,L,p)=>{
    const at=(u,t=0)=>{
      const [a,,d]=p(u,0);
      return [a,grade(d)+t,d];
    };
    quad(at(0,-.46),at(0),at(1),at(1,-.46),concrete);
  });
  function pool(x,z,w,d){
    const p=(u,v)=>[x+w*u,grade(z+d*v)+.006,z+d*v];
    face([p(-1,-1),p(-1,1),p(1,1),p(1,-1)],0,224,64,64);
  }
  for(const k of [-1,1]){
    pool(k*6.21,-24.21,5.9,6.29);
    pool(k*10.53,-14.62,4.47,3.49);
    pool(k*21.12,-34,4.18,7.53);
    pool(2.5+k*4.23,-47.9,4.14,5.38);
  }
  const mark=(a,c,d,e,hex)=>{
    const P=(x,z)=>[x,grade(z)+.012,z];
    quad(P(a,d),P(a,e),P(c,e),P(c,d),hex);
  };
  for(let j=-16;j<=16;j++){
    const x=1.76*j+.83;
    mark(x,x+.024,-56.31,-15.19-.028*x*x,0xa7a193);
  }
  for(let j=0;j<22;j++){
    const z=-55.81+1.76*j,u=Math.min(31,-z*.84+4.8);
    mark(-u,u,z,z+.023,0xaaa79c);
  }
  for(let k=-5;k<=5;k++){
    const a=k*5.28+.89;
    mark(a,a+(k%3 ? .086:.32),-56.4,-17.54-Math.abs(k)*3.1,k%3?concrete:slate);
  }
  for(let j=0;j<8;j++){
    const d=-55.69+5.28*j,u=Math.min(32,-d*.88+5.6);
    mark(-u,u,d,d+.086,concrete);
  }
  // Three colour bands facing north. Narrow aisles line up with both
  // sides of the stair without closing off the path through the square.
  for(let i=0;i<3;i++){
    const a=3+(i-1)*5.84;
    for(let j=0;j<5;j++){
      const d=-42.6+j*1.16,h=grade(d);
      const hex=[0xed8c1e,0x188576,0x147462,0xe7a328,0xdd711d][j];
      hit(rect(a-1.97,a+1.97,d-.22,d+.31),-.41,.79);
      beam([a-1.96,h+.34,d],[a+1.96,h+.34,d],.082,ink);
      for(const k of [-1,1]){
        const v=a+1.58*k;
        beam([v,h,d],[v,h+.38,d],.065,ink);
      }
      for(let q=0;q<7;q++){
        const l=a+(q-3)*.562-.255,r=l+.51;
        const f=d-.228,t=d+.194;
        const tile=(A,B,C,D)=>face([A,B,C,D],67,224+j*10,24,10);
        tile([l,h+.43,f],[l,h+.41,t],[r,h+.41,t],[r,h+.43,f]);
        tile([l,h+.41,t],[l,h+.78,t+.091],[r,h+.78,t+.091],[r,h+.41,t]);
        tile([l,h+.392,t+.04],[r,h+.392,t+.04],[r,h+.78,t+.129],[l,h+.78,t+.129]);
        quad([l,h+.36,f],[l,h+.43,f],[r,h+.43,f],[r,h+.36,f],hex);
        tile([l,h+.78,t+.091],[l+.04,h+.843,t+.117],[r-.04,h+.843,t+.117],[r,h+.78,t+.091]);
        tile([r,h+.78,t+.129],[r-.04,h+.843,t+.153],[l+.04,h+.843,t+.153],[l,h+.78,t+.129]);
        quad([l+.04,h+.843,t+.117],[l+.04,h+.843,t+.153],[r-.04,h+.843,t+.153],[r-.04,h+.843,t+.117],hex);
        quad([l+.19,h+.741,t+.088],[l+.19,h+.772,t+.091],[r-.19,h+.772,t+.091],[r-.19,h+.741,t+.088],ink);
      }
    }
  }
}
// Green folded screens define the outdoor theatre. Their span and lean
// are estimated from the north and oblique views of the square.
function screens(){
  function fold(A,B,width,depth,n){
    const point=([a,y,d],u)=>[a+width*u,y,d+depth*u];
    for(let j=0;j<=n;j++){
      const u=j/n-.5;
      beam(point(A,u),point(B,u),j===0||j===n ? .158:.072,j===0||j===n?cedar:lime);
    }
    for(const p of [A,B])beam(point(p,-.5),point(p,.5),.13,cedar);
    for(const k of [-1,1]){
      const edge=(v,d)=>[v[0]+.49*k*width,v[1]+d,v[2]+.49*k*depth];
      face([edge(A,-.163),edge(A,.145),edge(B,.145),edge(B,-.163)],67,274,24,9);
    }
  }
  const h=4.22,d=-24.2;
  fold([-12.32,h,d],[12.32,h,d],0,3.21,12);
  for(const k of [-1,1]){
    const X=v=>k*v+.21;
    const base=[X(14.8),-.015,d],join=[X(12.11),h,d];
    fold(base,join,0,3.21,12);
    const toe=[X(12.7),.015,-26.36],ridge=[X(16.09),4.17,-44.4];
    fold(toe,ridge,4.2,.38*k,18);
    fold(ridge,[X(17.61),0,-46],4.2,.38*k,18);
    const slab=[[X(14.06),-45],[X(17.82),-45],[X(14.61),-27.52],[X(11.01),-27.52]];
    hit(slab,-.44,.86);
    block(slab,-.45,.86,slate,0,false);
    hit([toe,ridge].map(([a,,z])=>[a-2.13,z]).concat([[X(17.61)-2.13,-46],
      [X(17.61)+2.13,-46],[ridge[0]+2.13,-44.4],[toe[0]+2.13,-26.36]]),-.48,3.93);
    hit(rect(X(14.42)-.61,X(14.42)+.61,d-1.6,d+1.6),-.34,2.4);
    for(let j=1;j<=3;j++){
      const t=j*.245,a=toe[0]*(1-t)+ridge[0]*t,z=toe[2]*(1-t)+ridge[2]*t;
      beam([a,.84,z],[a,t*4.16,z],.129,pearl);
    }
    for(const v of [5.14,10.55]){
      beam([X(v+.71),-.17,d],[X(v),h,d],.139,pearl);
      hit(rect(X(v+.58)-.34,X(v+.58)+.34,d-.17,d+.17),-.39,h);
    }
    litQuad([X(.27),h-.17,d-.6],[X(.27),h-.17,d-.46],[X(11.98),h-.17,d-.46],[X(11.98),h-.17,d-.6],'trim');
    const X0=X(.2),X1=X(12.11);
    litQuad([X0,h-.151,d-1.716],[X0,h-.086,d-1.716],[X1,h-.086,d-1.716],[X1,h-.151,d-1.716],'trim');
    const p=toe[0]-1.93*k,q=ridge[0]-1.93*k;
    litQuad([p,.09,-26.36],[q,4.28,-44.4],[q+.12*k,4.28,-44.4],[p+.12*k,.09,-26.36],'trim');
  }
}
function stage(){
  block(stageRoof,-.74,.61,0x8f775d,3);
  flat(stageRoof,5.86,0x726f6a);
  flat(stageRoof,5.45,ink,false);
  hit(stageRoof,5.45,5.86);
  edges(b,stageRoof,(i,L,p,band)=>{
    band(0,1,5.45,5.86,0,tin);
    lamp(band,0,1,5.57,5.69,.01,'trim');
    if(i%2){
      // Slim line arrays hung from either side of the stage.
      const u=i===1 ? .771:.229;
      for(let j=0;j<4;j++){
        const h=4.49-.41*j;
        band(u-.067,u+.067,h-.36,h,-.17,ink);
        band(u-.051,u+.051,h-.22,h-.13,-.15,slate);
      }
      for(const v of [u-.04,u+.04])beam(p(v,4.43,-.2),p(v,5.51,-.2),.031,ink);
      return;
    }
    for(const u of [.04,.96]){
      const [a,,d]=p(u,0,-.58);
      beam([a,.6,d],[a,5.5,d],.25,slate);
    }
    if(i===0){
      band(.05,.95,.61,5.49,-.46,ink);
      for(let j=0;j<=16;j++){
        const u=.06+j*.055;
        beam(p(u,.61,-.58),p(u,5.31,-.58),.051,slate);
      }
      for(const h of [.82,5.19])lamp(band,.918,.082,h,h+.067,-.64,'lobby');
      for(const a of [.082,.91])lamp(band,a+.009,a,.845,5.19,-.64,'steel');
      for(let j=0;j<22;j++){
        const v=.58+.34*j;
        quad(p(.044,.62,-v),p(.948,.62,-v),p(.948,.62,-v-.313),p(.044,.62,-v-.313),j%2?0x856142:0x957050);
      }
      face([p(.924,1.04,-.49),p(.924,5.26,-.49),p(.076,5.26,-.49),p(.076,1.04,-.49)],96,224,160,64);
    }else for(let j=0;j<9;j++){
      const u=(j+.5)/9;
      const [a,,d]=p(u,0,-.61);
      box(a-.23,a+.23,4.91,5.46,d-.21,d+.21,ink);
      lamp(band,u-.009,u+.009,4.97,5.16,-.36,j%2?'glass':'trim');
    }
  });
}
function upper(){
  block(loft,roof,19.19,0xa4a8a7,0);
  block(westVent,deck,13.02,tin,0);
  block(eastVent,deck,13.02,tin,0);
  block(eastLift,deck,13.56,slate,3);
  block(eastWing,deck,13.41,tin,0);
  for(const [a,d] of [[-66.1,-30.3],[67.7,-23.5]]){
    addPolyFrustum(b,{cx:a,cz:d,y0:13.02,y1:14.48,r0:5.62,r1:5.28,sides:24,hex:glass});
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      beam([a+Math.cos(t)*5.66,13.05,d+Math.sin(t)*5.66],[a,14.87,d],.068,tin);
    }
  }
  for(const path of [eastGlass,westGlass,eastLight,westLight]){
    flat(path,roof+.49,glass);
    edges(b,path,(i,L,p,band)=>{
      band(0,1,roof,roof+.49,0,slate);
      lamp(band,0,1,roof+.26,roof+.37,.04,'glass');
      beam(p(0,roof+.49),p(1,roof+.49),.097,tin);
    });
  }
  for(const a of [-6.6,6.6]){
    const path=Array.from({length:24},(_,j)=>[a+4.2*Math.cos(j*Math.PI/12),24.4+4.2*Math.sin(j*Math.PI/12)]);
    hit(path,19.19,top);
    addPolyFrustum(b,{cx:a,cz:24.4,y0:19.19,y1:top,r0:4.51,r1:4.24,sides:24,hex:smoke});
    for(let j=0;j<9;j++){
      const u=j*Math.PI/4.5;
      beam([a,top-.046,24.4],[a+4.26*Math.cos(u),top-.046,24.4+4.26*Math.sin(u)],.038,tin);
    }
  }
  // The raised nameplate follows the front of the arcade. If placed
  // along the inner roof ridge the eave cuts off the bottom of the text.
  const sign=[[-21,-3.86],[-15.76,-1.43],[-10.52,.11],[-5.26,1.32],[0,1.97],
    [5.26,1.46],[10.52,.83],[15.76,-.03],[21,-2.49]];
  const screen=[...sign,[21,7.2],[6,11.42],[-12,10.02],[-21,6.97]];
  flat(screen,19.67,slate);
  hit(screen,roof,19.67);
  edges(b,screen,(i,L,p,band)=>{
    if(i>=8){
      band(0,1,roof,19.67,0,tin);
      return;
    }
    band(0,1,roof,19.65,0,pearl);
    face([p(0,14.66,.028),p(0,19.26,.028),p(1,19.26,.028),p(1,14.66,.028)],32*i,192,32,32);
    for(const h of [14.49,19.38]){
      band(0,1,h-.07,h+.06,.071,slate);
      beam(p(0,h,.12),p(1,h,.12),.047,tin);
    }
    band(0,.017,roof,14.58,.076,tin);
    lamp(band,0,1,roof+.04,roof+.147,.027,'trim');
    band(0,1,19.56,19.7,.018,tin);
  });
}
// Paired globes and the small lights under the handrail read separately
// from the long lines of the parapet, even from the back of the seats.
function lamps(){
  edges(b,main,(i,L,p)=>{
    if(i<15||i>30||i===22||i===23||i%2===0) return;
    beam(p(.5,deck+1,-.18),p(.5,deck+2.42,-.18),.055,smoke);
    for(const k of [-1,1]){
      const u=.5+.21*k/L;
      beam(p(.5,deck+2.23,-.18),p(u,deck+2.43,-.18),.046,tin);
      for(let j=0;j<6;j++){
        const q=(n,h,r)=>p(u+Math.sin(n*Math.PI/3)*r/L,deck+h,-.18+Math.cos(n*Math.PI/3)*r);
        litQuad(q(j,2.39,.064),q(j,2.53,.172),q(j+1,2.53,.172),q(j+1,2.39,.064),'lobby');
        litQuad(q(j,2.53,.172),q(j,2.68,.056),q(j+1,2.68,.056),q(j+1,2.53,.172),'trim');
      }
    }
  });
}
// The two oval end lights, service balustrades and the four roof
// walks are higher than the public balcony but below the upper screen.
function ridges(){
  for(const [path,parts] of [[eastGlass,5],[westGlass,5],[eastLight,4],[westLight,5]]){
    const at=(a,d,t)=>a.map((v,j)=>v*(1-t)+d[j]*t);
    const [left,right]=path===westGlass?[path.slice(1,7),[path[0],...path.slice(7).reverse()]]:
      [path.slice(0,parts+1),path.slice(parts+1).reverse()];
    if(path===westLight)right.splice(3,0,at(right[2],right[3],.61));
    for(let j=0;j<parts;j++){
      const A=left[j],B=left[j+1],C=right[j],D=right[j+1];
      const P=q=>[q[0],roof+.54,q[1]];
      const Q=(u,v)=>P(at(at(A,B,u),at(C,D,u),v));
      for(let k=0;k<4;k++){
        const l=k/4,r=(k+1)/4;
        beam(Q(l,0),Q(l,1),.066,tin);
        litQuad(Q(l+.024,.08),Q(r-.024,.08),Q(r-.024,.92),Q(l+.024,.92),k===j%4?'glass':'steel');
      }
      beam(Q(0,.5),Q(1,.5),.082,tin);
    }
  }
  for(const a of [-6.6,6.6]){
    for(let i=0;i<14;i++){
      const d=20.72+i*.55,w=Math.sqrt(17.56-(d-24.4)**2);
      beam([a-w,top-.046,d],[a+w,top-.046,d],.042,tin);
    }
  }
  edges(b,loft,(i,L,p,band)=>{
    if(i<12||i>=19)return;
    band(0,1,17.48,18.56,.028,smoke);
    const n=Math.ceil(L/4.2);
    for(let j=0;j<n;j++){
      const l=(j+.05)/n,r=(j+.95)/n;
      lamp(band,l,r,17.56,18.43,.048,(i+j)%3?'steel':'shop');
      band(l,r,18,18.12,.063,tin);
    }
    band(0,1,16.88,17.13,.099,tin);
    beam(p(0,18.86,.04),p(1,18.86,.04),.087,tin);
  });
}
// Shrubs below the balcony, in two short planters either side of the steps.
function pots(){
  for(const k of [-1,1]){
    const l=k*9.09-2.26,r=l+4.52;
    box(l,r,-.63,.54,-11.8,-10.47,bronze);
    box(l+.06,r-.06,.52,.65,-11.74,-10.53,0x645442);
    hit(rect(l,r,-11.8,-10.47),-.64,1.72);
    for(let j=0;j<7;j++){
      const cx=l+.43+.61*j,cz=-11.17+.14*Math.sin(3.75*j);
      const h=1.24+.17*Math.cos(4.65*j);
      const hex=[0x6b8734,0x3b713e,0x7d973d][j%3];
      addPolyFrustum(b,{cx,cz,y0:.58,y1:h,r0:.34,r1:.61,sides:6,hex});
      addPolyFrustum(b,{cx,cz,y0:h,y1:h+.37,r0:.61,r1:.234,sides:6,hex});
    }
    beam([l,.33,-11.865],[r,.33,-11.865],.051,concrete);
  }
}
// Set the end lights in the two circular heads. A finite strip of
// glazing leaves the adjoining service walls solid.
function endLights(){
  for(const path of [westVent,eastVent]){
    edges(b,path,(i,L,p,band)=>{
      if((path===westVent&&i>=8)||(path===eastVent&&(i<2||i>=16)))return;
      panel(p,0,1,7.61,11.92,.027,1,L);
      band(0,1,7.16,7.61,.063,pearl);
      band(0,1,11.92,12.24,.063,pearl);
      band(0,.064/L,7.56,11.94,.078,tin);
      lamp(band,0,1,7.44,7.53,.074,'steel');
    });
  }
  edges(b,eastWing,(i,L,p,band)=>{
    if(i!==1&&i!==4&&i!==5)return;
    panel(p,0,1,9.14,11.93,.033,3,L);
    for(let j=0;j<5;j++)band(0,1,9.39+j*.53,9.51+j*.53,.114,tin);
    const n=Math.ceil(L/3);
    for(let k=0;k<n;k++){
      const c=(k+.5)/n;
      band(c-.09/L,c+.09/L,7.33,12.77,.133,tin);
    }
    lamp(band,0,1,8.26,8.39,.066,'lobby');
  });
  for(const k of [-1,1]){
    const a=k*17.94;
    box(a-2.76,a+2.76,19.19,19.72,20.37,22.98,smoke);
    for(let j=0;j<14;j++){
      const x=a-2.6+.4*j;
      box(x,x+.086,19.7,19.79,20.33,23.03,tin);
    }
  }
}
// Shade the covered walk separately from the lit doors at street level.
// Radial beams return to the inner wall instead of crossing the coach roofs.
function soffits(){
  edges(b,hall,(i,L,p,band)=>{
    if(i===22||i===23||L<4)return;
    // At the rear, end the full-depth beams short of the coach canopy.
    const span=i<13||i>32?1.28:2.96;
    const n=Math.ceil(L/6.87);
    for(let j=0;j<n;j++){
      const q=j/n;
      const l=q+.18/L,r=q+.39/L;
      band(l,r,5.5,5.88,span,slate);
      quad(p(l,5.5,0),p(l,5.5,span),p(r,5.5,span),p(r,5.5,0),tin);
      for(const u of [l,r]){
        quad(p(u,5.5,0),p(u,5.5,span),p(u,5.89,span),p(u,5.89,0),slate);
      }
    }
  });
}
function distant(){
  for(const k of [-1,1]){
    farBox(k*65,-24,0,67,deck,46,pearl);
    farBox(k*63,1,deck,42,roof-deck,32,tin);
    farBox(k*63,12,0,43,deck,33,slate);
    farBox(k*43,26,0,36,roof,34,pearl);
    farBox(k*37,15,roof,22,top-roof-.31,18,tin);
  }
  farBox(0,26,0,62,roof,51,tin);
  farBox(0,53,0,57,deck,14,concrete);
  farBox(0,20,roof,56,top-roof,17,pearl);
}
concourse();
galleries();
stairs();
forecourt();
screens();
stage();
upper();
lamps();
ridges();
pots();
endLights();
soffits();
distant();
await write({id,gu:'광주 서구',top,plan:main,dem:36.6,radius:119,treeRadius:34,plat,
  name:'광주종합버스터미널 유스퀘어',title:'Gwangju Bus Terminal, U-Square',
  notes:'Original exterior from scripts/gen-gwangju-mujin-terminal.mjs. OpenStreetMap contributors (ODbL). Height, circulation and lights estimated. See audit/regional-landmarks/gwangju-mujin-terminal.md.'});
