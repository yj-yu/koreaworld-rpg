// Worldmark Westend, Gamsam-dong. Local x east and z south in metres.
// OpenStreetMap contributors (ODbL), ways 1413830056 through 1413830058
// and 1413867193 through 1413867196. See the audit for height references.
import {ShapeUtils,Vector2} from 'three';
import {highriseAtlas} from './lib/highrise-atlas.mjs';
import {edges} from './lib/residential-shell.mjs';
import {addBox,addQuad,addStrut,addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';

const id='daegu-gamsam-westend',x=137429,z=190640,ground=35.99;
// Narrow joins between footprints keep the centre, northwest service
// building and northeast shops outside the replacement polygon.
const outline=[
  [42.3,-91.0],[50.9,-101.9],[42.7,-108.5],[34.7,-98.5],[26.7,-97.4],[19.8,-103.5],
  [12.1,-94.5],[21.1,-86.5],[21.21,-84.32],[-23.02,-74.19],[-22.9,-77.3],[-33.3,-77.8],
  [-33.9,-63.9],[-45.7,-51.7],[-30.4,-36.4],[-21.0,-46.2],[-10.24,-46.11],[-8.58,-19.59],
  [-8.8,-19.6],[-9.4,-5.6],[-21.1,6.6],[-5.8,21.8],[3.6,12.0],[14.49,12.09],
  [25.69,41.1],[25.1,54.9],[13.4,67.1],[28.6,82.4],[38.0,72.5],[49.44,72.6],
  [57.96,79.24],[57.5,90.4],[69.4,90.9],[82.5,105.8],[98.4,91.2],[83.3,74.0],
  [83.4,60.0],[83.18,60.0],[85.98,34.56],[101.5,20.4],[86.3,3.2],[86.4,-10.7],
  [86.12,-10.7],[87.02,-29.58],[102.4,-43.7],[87.3,-60.9],[87.4,-72.29],[76.9,-72.38],
  [76.8,-62.0],[71.1,-56.0],[62.0,-56.5],[61.5,-44.6],[73.4,-44.0],[86.04,-29.62],
  [85.14,-10.71],[76.0,-10.8],[75.8,2.1],[70.2,8.1],[61.0,7.6],[60.5,19.6],
  [72.4,20.1],[85.01,34.44],[82.19,60.0],[72.9,60.0],[72.8,72.9],[67.1,78.9],
  [58.52,78.43],[50.01,71.8],[50.1,60.7],[40.9,60.6],[35.6,54.4],[36.2,41.4],
  [26.68,40.95],[15.5,11.99],[15.6,0.2],[6.5,0.1],[1.1,-6.1],[1.7,-19.1],
  [-7.59,-19.54],[-9.26,-46.1],[-9.0,-46.1],[-9.0,-58.1],[-18.1,-58.1],[-23.4,-64.4],
  [-23.06,-73.17],[21.26,-83.33],[21.8,-72.8],[43.1,-73.9],
];

// In order from 101 through 107. Local grade, floor count, overall height,
// threshold elevation, centre of the lift overrun, ground plan.
// The north tip of 101 steps back 2.62 m to clear the existing shops.
const towers=[
  [0.62,40,143,0.54,[81.78,-50.37],
    [[86.5,-29.1],[73.4,-44.0],[61.5,-44.6],[62.0,-56.5],[71.1,-56.0],
     [76.8,-62.0],[76.9,-72.38],[87.4,-72.29],[87.3,-60.9],[102.4,-43.7]]],
  [0.74,43,152,0.68,[80.83,13.73],
    [[85.5,35.0],[72.4,20.1],[60.5,19.6],[61.0,7.6],[70.2,8.1],
     [75.8,2.1],[76.0,-10.8],[86.4,-10.7],[86.3,3.2],[101.5,20.4]]],
  [0.91,42,149,0.8,[77.78,84.53],
    [[82.5,105.8],[69.4,90.9],[57.5,90.4],[58.0,78.4],[67.1,78.9],
     [72.8,72.9],[72.9,60.0],[83.4,60.0],[83.3,74.0],[98.4,91.2]]],
  [0.45,35,126,0.48,[31.66,64.09],
    [[28.6,82.4],[38.0,72.5],[50.0,72.6],[50.1,60.7],[40.9,60.6],
     [35.6,54.4],[36.2,41.4],[25.7,40.9],[25.1,54.9],[13.4,67.1]]],
  [0,45,153.7,0.04,[-2.79,3.57],
    [[-5.8,21.8],[3.6,12.0],[15.5,12.1],[15.6,0.2],[6.5,0.1],
     [1.1,-6.1],[1.7,-19.1],[-8.8,-19.6],[-9.4,-5.6],[-21.1,6.6]]],
  [-0.15,33,119,-0.16,[-27.36,-54.68],
    [[-30.4,-36.4],[-21.0,-46.2],[-9.0,-46.1],[-9.0,-58.1],[-18.1,-58.1],
     [-23.4,-64.4],[-22.9,-77.3],[-33.3,-77.8],[-33.9,-63.9],[-45.7,-51.7]]],
  [0.03,38,137,0.01,[31.37,-88.55],
    [[21.8,-72.8],[21.1,-86.5],[12.1,-94.5],[19.8,-103.5],[26.7,-97.4],
     [34.7,-98.5],[42.7,-108.5],[50.9,-101.9],[42.3,-91.0],[43.1,-73.9]]],
];

const snow=0xf2f2ed,alabaster=0xe4e3db,silver=0xb5b8ba,pearl=0xd7d5cb,
  clay=0xb6a28a,malt=0x948674,wood=0x7a5e49,shade=0x373a3d,
  slate=0x545d65,steel=0x88969c,lawn=0x687449;
const tau=Math.PI*2,basement=-8.27;
// Sixteen sets of two openings across a row. Select whole flats for
// occupancy, then vary the blinds, transoms and spill between the panes.
const rng=mulberry32(x+z);
const flats=Array.from({length:44},()=>{
  const order=Array.from({length:16},(_,i)=>i);
  for(let j=15;j>0;j--){
    const k=Math.floor(rng()*(j+1));
    [order[k],order[j]]=[order[j],order[k]];
  }
  const count=3+Math.floor(rng()*4);
  return order.map(n=>({
    on:n<count,warm:rng()<.77,blind:Math.floor(rng()*3),strength:.66+.32*rng(),
  }));
});
function paint(x,y){
  if(y>=352){
    if(y>=368){
      const u=x%16,v=y-368;
      const reveal=u===0||v===0||v===15;
      const shadow=9-(x>>4)*5%21+(v<2?-15:0);
      const wall=reveal?[126,120,117]:[195+shadow,179+shadow,156+shadow];
      const wash=17+54*(Math.cos(Math.PI*(x%64-31.5)/64)**6)*(v/15)**2;
      return [wall,[wash,.81*wash,.53*wash]];
    }
    const u=x%16,v=y-352;
    const m=u===0||v===0||v===15||v===4||u===8;
    const s=14*Math.sin(x*.19)+14*(u<8?1:0)+5*Math.cos(x*.8)+7*(v<4?1:0);
    const sign=v===2||v===3;
    const glow=sign?.78:v===6?.83:v===7?.32:.41-.019*v;
    const hue=(x>>4)%3===1?[179,205,228]:[249,197,136];
    return [m?[85,96,98]:[61+s,93+s,114+s],m?[14,16,19]:hue.map(n=>glow*n)];
  }
  const row=y>>3,flat=flats[row][x>>4],bay=x>>3;
  const u=x%8,v=y%8;
  if(v===0||v>5||u===0||u===7){
    const n=v===0?-11:v===6?-24:u===0?-7:0;
    const pigment=row>39?[202,190,173]:[234,235,231];
    return [pigment.map(a=>a+n),[16,17,18]];
  }
  if(u===4||v===5)return [[89,108,123],[14,18,24]];
  if((bay%4===0&&u===1)||(bay%4===3&&u===6))return [[237,237,227],[19,19,19]];
  const curtains=flat.blind>0&&v<=flat.blind;
  const reflection=12*(1+Math.cos(.201*x+.46*y))+(44-row)*.47+(bay%7)*2+(curtains?44:0);
  const glass=[44+reflection,79+reflection,94+reflection];
  const hue=flat.warm?[255,194,127]:[172,201,248];
  const spill=(u===1?.73:u===3?.96:.84)*(v===4?.73:1)*(curtains?.46:1)*(bay%2?.89:1);
  return [glass,flat.on?hue.map(a=>a*flat.strength*spill):[9,17,25]];
}
const kit=highriseAtlas(z,{paint,trim:[241,201,146]});
const {b,face,litQuad}=kit,coll=[],far=[],walls=[];
const beam=(...args)=>addStrut(b,...args);
const quad=(...args)=>addQuad(b,...args);
const box=(...args)=>addBox(b,...args);
const mark=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const glow=(p,l,r,y,h,d,c='trim')=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
function panel(p,l,r,y,h,d,u,v,w,t){
  face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],u,v,w,t);
}
function slab(p,l,r,y,h,a,d,c){
  mark(p,l,r,y,h,d,c);
  for(const s of [l,r])quad(p(s,y,a),p(s,h,a),p(s,h,d),p(s,y,d),c);
  for(const v of [y,h])quad(p(l,v,a),p(r,v,a),p(r,v,d),p(l,v,d),v===y?shade:c);
}
function flat(points,y,c){
  for(const tri of ShapeUtils.triangulateShape(points.map(v=>new Vector2(...v)),[])){
    b.pushTri(0,...tri.reverse().map(k=>[points[k][0],y,points[k][1]]),c);
  }
}
const rect=(l,r,f,t)=>[[l,f],[r,f],[r,t],[l,t]];
function distant(a,d,y,w,h,l,angle,hex,wall=0){
  far.push(['b',a,y,d,w,h,l,-angle,hex]);
  walls.push(wall);
}

// Inset entrances on the short wall between the two wings. Building
// numbers are raised strokes on the panel at the lip of each awning.
// From the street the edge coordinate increases to the viewer's left.
function numberAt(p,number,mid,y,w,depth,night){
  const strokes=[[1,1,9,1],[9,1,9,9],[9,9,9,17],[1,17,9,17],[1,9,1,17],[1,1,1,9],[1,9,9,9]];
  const masks=['012345','12','01643','01623','5612','05623','056234','012'];
  for(const [k,marking] of Array.from(String(number)).entries()){
    const a=mid-(k-1)*w*1.24+(marking==='1'?.4*w:0);
    for(const n of masks[Number(marking)]){
      const [l,f,r,t]=strokes[n],u=x=>a-(x-5)*w/10,v=x=>y+(18-x)*w/10;
      if(night)glow(p,u(l-.7),u(r+.7),v(t+.7),v(f-.7),depth,'trim');
      else mark(p,u(l-.7),u(r+.7),v(t+.7),v(f-.7),depth,steel);
    }
  }
}
function lobby(p,len,door,no){
  const l=.16,r=len-.16,m=.5*len,h=door+4.82;
  slab(p,l,r,door-.67,h+.73,.04,.29,malt);
  mark(p,l+.31,r-.31,door-.42,h+.22,.35,shade);
  for(let j=0;j<6;j++){
    const a=m+(j-3)*.983,b=a+.91;
    glow(p,a,b,door-.23,door+3.04,.407,j===2||j===3?'lobby':'glass');
    panel(p,a,b,door+3.12,h-.01,.42,16*(j+1),352,16,16);
    mark(p,a-.079,a,door-.32,h,.469,silver);
    if(j===2||j===3){
      const k=a+(j===2?.828:.084);
      mark(p,k-.039,k+.039,door+.68,door+1.68,.61,pearl);
      mark(p,a,b,door+1.42,door+1.51,.573,snow);
    }
  }
  for(const s of [-1,1]){
    const a=m+3.27*s;
    slab(p,a-.173,a+.173,door-.83,h+.15,.26,.62,slate);
    glow(p,a-.062,a+.062,door+.33,h-.23,.65);
    beam(p(a,h+1.86,.21),p(a-s*.26,h+.26,3.71),.054,steel);
    mark(p,a-.23,a+.23,door+.21,door+.38,.66,silver);
  }
  // Two glass flanks and five recessed fixtures under the canopy.
  slab(p,l+.16,r-.16,h,h+.33,.16,3.91,pearl);
  mark(p,l+.17,r-.17,h+.025,h+.26,3.936,wood);
  glow(p,l+.31,r-.31,h+.061,h+.133,3.95);
  for(let i=-2;i<=2;i++){
    const a=m+1.17*i;
    quad(p(a-.53,h-.016,.77),p(a+.53,h-.016,.77),p(a+.53,h-.016,3.68),p(a-.53,h-.016,3.68),slate);
    litQuad(p(a-.28,h-.034,2.89),p(a+.28,h-.034,2.89),p(a+.28,h-.034,3.07),p(a-.28,h-.034,3.07),'trim');
  }
  slab(p,m-.94,m+.94,h-.6,h+.32,3.8,4.05,slate);
  mark(p,m-.89,m+.89,h-.55,h+.27,4.069,wood);
  numberAt(p,no,m,h-.45,.34,4.101,true);
}
function facade(shape,index,base,door,floors,deck){
  const curb=base+7.33,rows=floors-2;
  const step=(deck-.39-curb)/rows;
  // The western plans mirror the east row. edges() normalises their
  // winding, so map the panel number back to the plan before placing doors.
  const mirrored=index>=3&&index<6;
  edges(b,shape,(edge,len,P)=>{
    const j=mirrored?(18-edge)%10:edge;
    const p=(u,h,d=0)=>P(u/len,h,d);
    const rear=j===4,side=j===2||j===6;
    const wide=j===8||j===9||j===0;
    const m=len*.5;
    mark(p,0,len,basement,curb+.22,0,clay);
    panel(p,0,len,base-.64,curb,.018,0,368,Math.ceil(len/2)*16,16);
    if(rear){
      lobby(p,len,door,101+index);
      threshold(p,m,door,index);
    }else{
      const n=Math.max(2,Math.round(len/3.53)),w=len/n;
      for(let i=0;i<n;i++){
        const l=i*w,r=l+w;
        panel(p,l+.23,r-.23,base+.47,base+4.39,.067,((i+j)%7)*32,352,32,16);
        mark(p,l+.171,l+.249,base+.31,base+4.73,.129,wood);
        if(i%2===0)glow(p,l+.41,r-.41,base+4.49,base+4.58,.117,'shop');
      }
      mark(p,0,len,base+4.62,base+4.89,.18,malt);
      mark(p,0,len,base+4.89,base+5.01,.164,pearl);
      panel(p,.57,len-.57,base+5.12,curb-.51,.047,(j%3)*16,352,16*n,16);
      mark(p,0,len,base-.75,base+.32,.084,slate);
    }
    slab(p,0,len,curb-.42,curb+.03,-.02,.31,pearl);
    mark(p,0,len,curb-.45,curb-.36,.336,steel);
    const top=deck-.39;
    mark(p,0,len,curb,deck,.003,alabaster);
    const count=Math.min(14,Math.max(2,Math.round(len/1.63)));
    const start=(5*index+7*j)%(33-count);
    const offset=(index*7+j*3)%(45-rows);
    if(!rear){
      panel(p,.26,len-.26,curb+.064,top,.047,8*start,8*offset,8*count,8*rows);
      // The long faces have paired fins at the apartment boundaries.
      const sections=wide?4:side?2:3;
      for(let k=0;k<=sections;k++){
        const a=.183+k*(len-.366)/sections;
        const w=k===0||k===sections?.223:wide?.293:.157;
        slab(p,a-w,a+w,curb,top+.06,.025,wide?.396:.24,side?pearl:snow);
        mark(p,a+w,a+w+.086,curb+.27,top-.124,wide?.318:.176,steel);
      }
      if(wide){
        for(const sign of [-1,1]){
          const a=m+len*.32*sign;
          mark(p,a-.144,a+.144,curb,top,.131,pearl);
          mark(p,a-.053,a+.053,curb-.07,top-.39,.194,silver);
        }
        for(const row of [6,rows-5]){
          const y=curb+step*row;
          slab(p,.19,len-.19,y-.21,y-.033,.065,.31,alabaster);
        }
        // Recesses in the warm stone base catch the light at street level.
        for(let i=0;i<3;i++){
          const a=len*(i+.5)/3;
          mark(p,a-.61,a+.61,curb-.29,curb-.054,.347,slate);
          glow(p,a-.44,a+.44,curb-.21,curb-.105,.36,'shop');
        }
      }
      if(side){
        // Stairs rise between two blank return panels.
        for(const a of [m-2.21,m+2.21])mark(p,a-1.38,a+1.38,curb,top,.27,pearl);
        mark(p,m-1.03,m+1.03,deck-8.69,deck-2.86,.278,snow);
        numberAt(p,101+index,m,deck-6.53,.49,.313,false);
      }
    }else{
      mark(p,.47,len-.47,curb,deck,.079,silver);
      panel(p,m-1.65,m+1.65,curb,top,.145,8*start,8*offset,16,8*rows);
      for(const a of [m-1.91,m+1.91])slab(p,a-.29,a+.29,curb,top,.013,.27,pearl);
    }
    for(const row of [3,rows-3]){
      const y=curb+row*step;
      mark(p,0,len,y-.14,y+.1,.29,pearl);
      mark(p,0,len,y-.21,y-.14,.307,steel);
    }
    slab(p,0,len,top,deck+.28,-.19,.287,pearl);
    mark(p,0,len,deck-.29,deck-.094,.302,slate);
    if(wide)glow(p,.29,len-.29,deck-.14,deck-.038,.33,'steel');
    if(j===1||j===6)air(p,len,deck,j);
  });
}

// Square lift tower in the angle of each plan, with an open frame below
// the landing pad. The white H sits inside an ochre and white ring.
function crown(a,d,angle,deck,peak){
  const c=Math.cos(angle),s=Math.sin(angle);
  const p=(u,h,v)=>[a+c*u-s*v,h,d+s*u+c*v];
  const point=(u,v)=>{
    const [x,,z]=p(u,deck,v);
    return [x,z];
  };
  const ledge=peak-.38;
  function floor(l,r,f,t,h,k){
    quad(p(l,h,f),p(l,h,t),p(r,h,t),p(r,h,f),k);
  }
  floor(-5.94,5.94,-5.94,5.94,deck+3.19,steel);
  floor(-6.81,6.81,-6.81,6.81,peak-.032,0xbcb8a9);
  floor(-6.81,6.81,-6.81,6.81,ledge,shade);
  for(let j=0;j<4;j++){
    const q=(u,h,v)=>j===0?p(u,h,v):j===1?p(v,h,-u):j===2?p(-u,h,-v):p(-v,h,u);
    mark(q,-5.94,5.94,deck,deck+3.19,5.94,silver);
    mark(q,-5.78,5.78,deck+.19,deck+2.89,5.99,slate);
    for(let k=0;k<6;k++){
      const y=deck+.29+.42*k;
      mark(q,-5.66,5.66,y,y+.104,6.047,steel);
    }
    for(const x of [-5.72,-1.9,1.9,5.72]){
      beam(q(x,deck+.16,6.13),q(x,ledge+.1,6.13),.169,slate);
    }
    for(const dir of [-1,1]){
      beam(q(5.75*dir,deck+3.14,6.11),q(4.02*dir,ledge,6.11),.117,silver);
    }
    mark(q,-6.81,6.81,ledge,peak,6.81,pearl);
    mark(q,-6.81,6.81,ledge+.063,ledge+.16,6.837,steel);
    glow(q,-5.86,5.86,ledge+.17,ledge+.257,6.856,'steel');
    glow(q,6.14,6.66,peak-.29,peak-.076,6.868,'red');
    litQuad(q(6.12,peak-.016,6.11),q(6.58,peak-.016,6.11),
      q(6.58,peak-.016,6.63),q(6.12,peak-.016,6.63),'red');
  }
  const circle=(j,r)=>p(r*Math.cos(tau*j/32),peak,r*Math.sin(tau*j/32));
  for(let j=0;j<32;j++){
    quad(circle(j,5.49),circle(j,5.82),circle(j+1,5.82),circle(j+1,5.49),snow);
    quad(circle(j,5.05),circle(j,5.27),circle(j+1,5.27),circle(j+1,5.05),0xd6ac5b);
  }
  floor(-2.14,-1.29,-3.02,3.02,peak,snow);
  floor(1.29,2.14,-3.02,3.02,peak,snow);
  floor(-1.29,1.29,-.51,.51,peak,snow);
  coll.push({pts:rect(-6.81,6.81,-6.81,6.81).map(q=>point(...q)),low:deck,h:peak});
  distant(a,d,deck,13.6,peak-deck,13.6,angle,silver);
}

// Lower service structures sit on the outer tips of each wing. Keep
// them outside the square landing pad and leave a path around the vents.
function air(p,len,y,j){
  const l=len*.5-3.36,r=l+6.72;
  const f=-4.51,t=-1.43,h=y+(j===6?1.67:1.14);
  slab(p,l,r,y,h,f,t,silver);
  mark(p,l+.14,r-.14,y+.16,h-.13,t+.043,slate);
  mark(p,l,r,y,h,f-.038,steel);
  for(let i=0;i<4;i++){
    const a=y+.21+i*(h-y-.29)*.24;
    mark(p,l+.23,r-.23,a,a+.051,t+.09,pearl);
  }
  const points=[[l,f],[l,t],[r,t],[r,f]].map(([a,d])=>{
    const [u,,v]=p(a,0,d);
    return [u,v];
  });
  coll.push({pts:points,low:y,h:h+.18});
  for(let n=0;n<2;n++){
    const a=l+1.68+n*3.36,d=(t+f)/2;
    const [u,,v]=p(a,0,d);
    addPolyFrustum(b,{cx:u,cz:v,y0:h,y1:h+.18,r0:1.21,r1:1.08,sides:10,hex:slate});
    for(let k=-3;k<=3;k++){
      const z=k*.26,w=Math.sqrt(.88-z*z);
      quad(p(a-w,h+.22,d+z),p(a+w,h+.22,d+z),p(a+w,h+.22,d+z+.051),p(a-w,h+.22,d+z+.051),steel);
    }
    addPolyFrustum(b,{cx:u,cz:v,y0:h+.18,y1:h+.26,r0:.22,r1:.19,sides:6,hex:silver});
  }
  for(const a of [l+.58,r-.58]){
    beam(p(a,y+.09,f-1.02),p(a,y+.51,f-1.02),.091,steel);
    beam(p(a,y+.51,f-1.02),p(a,y+.51,f),.091,steel);
  }
}

// Seven independent paving planes follow the local terrain. Keep the guide
// clear between the glass and the end of the approach.
const plat=[];
const gradients=[[.00878,.00233],[.01008,.00907],[.01007,.00007],[.01037,-.00032],
  [.00971,.00026],[-.00369,-.00947],[-.00473,-.00824]];
function threshold(p,m,door,index){
  const [x0,,z0]=p(m,0),[dx,dz]=gradients[index];
  const foot=(u,v,h=0)=>{
    const [a,,d]=p(m+u,0,v);
    return [a,door+.063+dx*(a-x0)+dz*(d-z0)+h,d];
  };
  const polygon=(l,r,f,t)=>rect(l,r,f,t).map(([u,v])=>{
    const [a,,d]=foot(u,v);
    return [a,d];
  });
  const stone=(l,r,f,t,h,k)=>quad(foot(l,f,h),foot(l,t,h),foot(r,t,h),foot(r,f,h),k);
  const l=-3.22,r=3.22,t=7.6;
  plat.push({pts:polygon(l,r,0,t),slope:[door+.063,dz,-z0,dx,-x0]});
  stone(l,r,.02,t,0,0xad9e8c);
  for(const u of [l,r]){
    quad(foot(u,0),foot(u,t),foot(u,t,-.19),foot(u,0,-.19),malt);
  }
  quad(foot(l,t),foot(r,t),foot(r,t,-.19),foot(l,t,-.19),malt);
  for(let j=1;j<7;j++)stone(l,r,j*1.07,j*1.07+.049,.015,malt);
  for(const s of [-1,1]){
    stone(2.97*s,3.19*s,.04,t,.02,pearl);
    stone(1.79*s,1.84*s,.04,t,.024,malt);
    for(const v of [4.33,6.95]){
      const u=s*2.79;
      const q=(a,y,d)=>foot(a+u,v+d,y);
      slab(q,-.121,.121,-.06,.58,-.121,.121,slate);
      mark(q,-.12,.12,-.06,.58,-.121,slate);
      for(const off of [-.131,.131])glow(q,-.098,.098,.43,.55,off);
      const [,y]=q(0,0,0);
      coll.push({pts:polygon(u-.12,u+.12,v-.12,v+.12),low:y-.12,h:y+.61});
    }
  }
  for(let j=0;j<3;j++)stone(-.217+.163*j,-.104+.163*j,.73,t,.03,0xd0a347);
  for(const v of [1.72,7.26])stone(-.46,.46,v,v+.18,.046,0xd2ad56);
}

// The east forecourt has a square stone grid interrupted by a dark ring.
// Fit a separate sloping platform rather than levelling the neighbouring road.
function forecourt(){
  const pts=[[99,-26],[108,-32],[121,-32],[121,4],[112,4],[99,-2],[97,-10],[97,-19]];
  const slope=[1.003,.0038,14,.00862,-109];
  const pave=(a,d,h=0)=>[a,1.003+.0038*(d+14)+.00862*(a-109)+h,d];
  plat.push({pts,slope});
  for(const [i,[x,z]] of pts.entries()){
    const [u,v]=pts[(i+1)%pts.length];
    b.pushTri(0,pave(109,-14),pave(u,v),pave(x,z),0xc8bca8);
    quad(pave(x,z),pave(u,v),pave(u,v,-.16),pave(x,z,-.16),malt);
  }
  // Clip every joint to the diagonal edges of the forecourt.
  for(const axis of [0,1]){
    const project=(u,v)=>axis===0?pave(u,v,.012):pave(v,u,.012);
    const gap=k=>{
      const cuts=[];
      for(const [i,p] of pts.entries()){
        const q=pts[(i+1)%pts.length];
        if((p[axis]<k)===(q[axis]<k))continue;
        const t=(k-p[axis])/(q[axis]-p[axis]);
        cuts.push(p[1-axis]+t*(q[1-axis]-p[1-axis]));
      }
      return cuts.sort((a,b)=>a-b);
    };
    for(let n=1;n<(axis?18:12);n++){
      const k=(axis?-32:97)+2*n;
      const [l,r]=gap(k-.032),[f,t]=gap(k+.032);
      quad(project(k-.032,l),project(k-.032,r),project(k+.032,t),project(k+.032,f),malt);
    }
  }
  const radial=(i,r,h=.028)=>pave(109+r*Math.cos(i*tau/48),-14+r*Math.sin(i*tau/48),h);
  for(let i=0;i<48;i++){
    for(const [l,r,c] of [[5.8,6,pearl],[6,7.7,i%3?0x776d5c:0x857668],[7.7,7.93,pearl]]){
      quad(radial(i,l),radial(i+1,l),radial(i+1,r),radial(i,r),c);
    }
    if(i%4===0){
      litQuad(radial(i-.2,7.13,.041),radial(i+.2,7.13,.041),
        radial(i+.2,7.31,.041),radial(i-.2,7.31,.041),'trim');
    }
  }
  // Cut-off fixtures light the edge facing Waryong-ro.
  for(const d of [-28,-20,-8,0]){
    const a=119.86,[,y]=pave(a,d);
    box(a-.178,a+.178,y-.14,y+.23,d-.178,d+.178,slate);
    box(a-.079,a+.079,y+.23,y+3.66,d-.079,d+.079,shade);
    box(a-.92,a+.14,y+3.56,y+3.77,d-.19,d+.19,slate);
    const glass=(x,z)=>[a+x,y+3.54,d+z];
    litQuad(glass(-.83,-.14),glass(-.83,.14),glass(-.18,.14),glass(-.18,-.14),'trim');
    for(const s of [-.084,.084]){
      glow((u,h,v)=>[a+v,y+h,d+u],-.063,.063,2.76,3.42,s);
    }
    coll.push({pts:rect(a-.18,a+.18,d-.18,d+.18),low:y-.15,h:y+3.78});
  }
  // Three planted seats beside the paving, clear of the east approach.
  for(const [x,z] of [[100,-19],[115,-29],[115,1.5]]){
    const [,y]=pave(x,z);
    const spin=x===100;
    const seat=(a,d,h)=>spin?[x+d,y+h,z+a]:[x+a,y+h,z+d];
    const bed=(l,r,f,t,h,k,c)=>{
      const [a,,v]=seat(l,f,h),[g,,w]=seat(r,t,k);
      box(a,g,y+h,y+k,v,w,c);
    };
    bed(-2.4,2.4,-.83,.83,-.14,.47,slate);
    bed(-2.47,2.47,-.9,.9,.47,.56,pearl);
    bed(-2.26,2.26,-.69,.69,.56,.632,lawn);
    const s=z>0?-1:1;
    for(let j=0;j<4;j++){
      const a=.84+.142*j;
      bed(-2.24,2.24,Math.min(s*a,s*(a+.117)),Math.max(s*a,s*(a+.117)),.42,.51,wood);
    }
    for(const a of [-1.84,0,1.84]){
      bed(a-.12,a+.12,Math.min(s*.7,s*1.3),Math.max(s*.7,s*1.3),.07,.42,slate);
    }
    for(const a of [-.91,.91]){
      litQuad(seat(a-.81,s*1.37,.433),seat(a+.81,s*1.37,.433),
        seat(a+.81,s*1.37,.499),seat(a-.81,s*1.37,.499),'shop');
    }
    for(let j=-2;j<=2;j++){
      const [cx,,cz]=seat(j*.87,.07*Math.cos(j*3),0);
      const size=j===0?1.05:1.24;
      addPolyFrustum(b,{cx,cz,y0:y+.61,y1:y+size,r0:.38,r1:.464,sides:7,hex:0x52623a,altHex:lawn});
      addPolyFrustum(b,{cx,cz,y0:y+size,y1:y+size+.28,r0:.464,r1:.228,sides:7,hex:0x79854f,altHex:lawn});
    }
    const bounds=rect(-2.47,2.47,s>0?-.9:-1.4,s>0?1.4:.9);
    coll.push({pts:bounds.map(([a,d])=>{const [u,,v]=seat(a,d,0);return [u,v];}),low:y-.17,h:y+1.52});
  }
}

for(const [i,[level,n,height,door,roof,plan]] of towers.entries()){
  const peak=level+height,deck=peak-5.14;
  const [a,d]=roof,[f,t]=plan[0],[u,v]=plan.at(-1);
  const angle=Math.atan2(t-v,f-u)+(i>=3&&i<6?Math.PI:0);
  coll.push({pts:plan,low:basement,h:deck});
  facade(plan,i,level,door,n,deck);
  flat(plan,deck,0xaaa593);
  // The broad wing and two returns retain the three-leaf plan at distance.
  const [mx,mz]=[(u+f)/2,(v+t)/2];
  const c=Math.cos(angle),s=Math.sin(angle);
  distant(mx-9.46*s,mz+9.46*c,basement,21.36,deck-basement,18.92,angle,snow,1);
  for(const index of [1,6]){
    const [l,r]=plan[index],[g,h]=plan[index+1];
    const dx=(l+g)/2,dz=(r+h)/2,len=Math.hypot(l-g,r-h);
    const direction=Math.atan2(h-r,g-l);
    const side=i>=3&&i<6?-1:1;
    distant(dx-side*6*Math.sin(direction),dz+side*6*Math.cos(direction),
      basement,len,deck-basement,12,direction,alabaster,1);
  }
  crown(a,d,angle,deck,peak);
}
forecourt();
await kit.write({id,x,z,top:153.7,plat,coll,far,walls,plan:outline,radius:152,gu:'대구 달서구',dem:ground,treeRadius:13,
  name:'월드마크 웨스트엔드',title:'Worldmark Westend',
  notes:'Original exterior by scripts/gen-daegu-gamsam-westend.mjs. Plans by OpenStreetMap contributors (ODbL). Floor heights, details and night lighting estimated. See audit/regional-landmarks/daegu-gamsam-westend.md.'});
