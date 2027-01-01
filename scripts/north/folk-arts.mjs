// The Kanggye inn and the Sea Chilbo homestays. The inns are in separate
// districts and share a palette. Room displays are shallow exterior views.
// OpenStreetMap constrains the plots. Dimensions and hidden faces are inferred.
import { PI, TAU, abs, min, max, cos, sin, hypot, mix, tint } from './model-kit.mjs';

const old=13,coast=14,garden=15,both=[-1,1];
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const sheet=(i,x,y,r,b)=>[i,[uv(x,b),uv(r,b),uv(r,y),uv(x,y)]];
const clay=sheet(old,4,4,148,95),ochre=sheet(old,154,4,252,95);
const lattice=sheet(old,4,101,53,176),block=sheet(old,60,101,150,176);
const oak=sheet(old,157,101,251,175),ruby=sheet(old,5,182,82,252);
const jade=sheet(old,90,182,167,252),straw=sheet(old,174,182,252,251);
const redTile=sheet(coast,4,4,148,98),pebble=sheet(coast,154,5,252,98);
const glass=sheet(coast,4,104,78,176),door=sheet(coast,83,103,135,176);
const lime=sheet(coast,139,104,194,175),grey=sheet(coast,200,104,252,176);
const motif=sheet(coast,5,182,142,251),panes=sheet(coast,149,182,252,251);
const sand=sheet(garden,4,4,128,93),furrow=sheet(garden,134,4,251,93);
const vine=sheet(garden,4,99,80,174),elm=sheet(garden,86,99,155,174);
const glaze=sheet(garden,161,99,252,174),bark=sheet(garden,4,181,95,251);
const stone=sheet(garden,100,181,176,251),slate=sheet(garden,181,181,252,251);
const milk=0xfffdf8,coal=0x353035,dark=0x2e2724,post=0x392e28;
const chalk=0xf2ead9,iron=0x393632,soil=0x685238,seed=0x8d724f;
const lift=([x,y,z],h)=>[x,y+h,z];
const line=(a,b,n,f)=>{for(let j=0;j<n;j++)f(a+(b-a)*j/n,a+(b-a)*(j+1)/n,j)};
const soft=k=>sin(12.61*k+5.28*cos(k*9.3));
function panel(m,x,z,w,b,t,col,skin) {
  const l=x-w/2,r=x+w/2;
  m.face([l,b,z],[r,b,z],[r,t,z],[l,t,z],col,...skin);
}
function pave(m,x,z,w,d,y,col,skin) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.face([l,y,b],[r,y,b],[r,y,a],[l,y,a],col,...skin);
}
function casework(m,x,z,w,d,b,t,col,skin,top,base=0) {
  const a=x-w/2,e=x+w/2,f=z+d/2,g=z-d/2;
  const rim=[[a,b,f],[e,b,f],[e,b,g],[a,b,g]];
  const cover=rim.map(([u,,v])=>[u,t,v]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.face(rim[i],rim[j],cover[j],cover[i],tint(col,[1,.91,.85,.95][i]),...skin);
  }
  if(top)m.face(...cover,top,...skin);
  if(base)m.face(...rim.reverse(),base);
}
function endcap(m,p,q,r,c,n=6) {
  const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],size=hypot(dx,dz);
  if(size<.001)return;
  const len=hypot(size,dy),u=dz/size,v=-dx/size;
  const at=a=>{
    const h=r*cos(a),w=r*sin(a);
    return [p[0]+h*u+w*v*dy/len,p[1]+w*size/len,p[2]+h*v-w*u*dy/len];
  };
  const a=at(0);
  for(let i=1;i<n-1;i++)m.tri(a,at(TAU*i/n),at(TAU*(i+1)/n),c);
}
// Close each trapezoid against its neighbours. Choose courses from the
// actual length so the ribs retain their pitch on short hips and long eaves.
function roofPanel(m,a,b,c,d,local,hue,detail) {
  const west=local===old,baked=west?clay:redTile;
  const width=hypot(a[0]-b[0],a[2]-b[2]);
  const cap=c[0]===d[0]&&c[2]===d[2],depth=west?.143:.127;
  const count=detail?Math.max(4,Math.round(width/(west?.255:.301))):1;
  const cols=detail?Math.ceil(count/(west?16:12)):1;
  const rows=detail?4:1;
  // A concave fall ends at the same height on each side of a corner.
  const p=(u,v)=>{
    const t=mix(mix(a,b,u),mix(c,d,u),v);
    return lift(t,-(west?.068:.115)*4*v*(1-v));
  };
  const under=west?0x5c4335:0x916740,edge=west?0x514038:0x9a6e43;
  for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const u=j/cols,v=(j+1)/cols,f=k/rows,g=(k+1)/rows;
    const A=p(u,f),B=p(v,f),D=p(u,g),C=p(v,g);
    const coord=(s,z)=>mix(mix(baked[1][0],baked[1][1],s),mix(baked[1][3],baked[1][2],s),z);
    if(cap&&k+1===rows){
      m.tri(A,B,C,hue,local,[coord(0,f),coord(1,f),coord(.5,1)]);
      if(detail)m.tri(lift(B,-depth),lift(A,-depth),lift(C,-depth),under);
    }else{
      m.face(A,B,C,D,hue,local,[coord(0,f),coord(1,f),coord(1,g),coord(0,g)]);
      if(detail)m.face(lift(B,-depth),lift(A,-depth),lift(D,-depth),lift(C,-depth),under);
    }
  }
  if(!detail)return;
  m.face(lift(a,-depth),lift(b,-depth),b,a,edge);
  m.beam(lift(a,-depth),lift(b,-depth),.092,edge);
  for(let j=0;j<count;j++){
    const u=(j+.5)/count;
    const tip=lift(p(u,0),.018);
    let last=tip;
    const n=cap?1:3;
    for(let k=1;k<=n;k++){
      const next=lift(p(u,cap?.43:k/n),.022);
      m.beam(last,next,west?.075:.099,tint(west?0x655f59:0xb07c56,1+.065*soft(j)),4);
      last=next;
    }
    endcap(m,tip,last,west?.054:.069,west?0x837263:0xc69865);
    if(j%2===0){
      const fore=lift(p(u,.016),-.192),aft=lift(p(u,.44),-.183);
      m.beam(fore,aft,.126,under);
      endcap(m,fore,aft,.075,west?0x886248:0xcf975e,4);
    }
  }
}
function crest(m,a,b,c,detail,faced=true){
  if(!detail){m.beam(a,b,.206,c);return}
  const n=max(1,Math.round(hypot(a[0]-b[0],a[2]-b[2])/.51));
  m.beam(a,b,.183,tint(c,1.08));
  for(let j=0;j<n;j++){
    const p=lift(mix(a,b,j/n),.104),q=lift(mix(a,b,(j+.985)/n),.104);
    m.beam(p,q,.162,tint(c,.95+.054*soft(j)),6);
  }
  if(faced)for(const [p,q]of[[a,b],[b,a]]){
    const low=lift(p,-.049),high=lift(p,.264),u=mix(p,q,.036);
    m.beam(low,high,.149,tint(c,1.14),6);
    m.beam(lift(p,.182),lift(u,.182),.143,c,6);
    endcap(m,lift(p,.182),lift(u,.182),.084,tint(c,1.3),8);
  }
}
// Keep winter wood and evergreen needles when the broad leaves fall.
function crown(m,x,z,b,h,w,k,col,pine=false,full=true) {
  const move=([a,u,v],dx,dy,dz)=>[a+dx,u+dy,v+dz];
  const foot=[x,b-.292,z],joint=[x+.024*h*soft(k),b+h*.414,z+.022*h*soft(k+.6)];
  const tip=move(joint,.095*w*soft(k-1),h*(pine?.487:.321),.087*w*soft(k-3));
  const leaves=f=>pine?f():m.foliage(f);
  if(m.near)m.rect(x,z,max(.17,h*.044),max(.17,h*.044),b+h*.664);
  const tuft=(p,w,t,y,s)=>{
    const n=full&&m.near?6:4;
    const rim=Array.from({length:n},(_,i)=>{
      const r=w*(.97+.172*soft(i+s)),a=TAU*i/n+s;
      return move(p,r*cos(a),t*.216*soft(i*7+s),r*sin(a));
    });
    const top=move(p,w*.086,t,-w*.082),low=lift(p,-t*.721);
    for(let i=0;i<n;i++){
      const a=rim[i],q=rim[(i+1)%n];
      m.tri(a,q,top,tint(y,1.13+.126*soft(i+s)));
      m.tri(q,a,low,tint(y,.78+.146*soft(3*i+s)));
    }
  };
  if(!m.near){
    // Two crossing wedges for the trunk preserve both side views.
    m.tri(move(foot,-h*.032,0,0),move(foot,h*.032,0,0),tip,0x51432d);
    m.tri(move(foot,0,0,-h*.032),move(foot,0,0,h*.032),tip,0x59462e);
    leaves(()=>{
      const stem=[x,b+(pine?.526:.673)*h,z];
      const head=lift(stem,h*(pine?.459:.336)),butt=lift(stem,-h*(pine?.238:.365));
      const n=full?6:4;
      const ring=j=>{
        const a=(j+.5)*TAU/n;
        const r=w*(full?1.335:1.483);
        return move(stem,r*cos(a),0,r*sin(a));
      };
      for(let j=0;j<n;j++){
        const a=ring(j),c=ring(j+1);
        m.tri(a,c,head,tint(col,1+.073*soft(j)));
        m.tri(c,a,butt,tint(col,.771));
      }
    });
    return;
  }
  if(!full){
    m.beam(foot,tip,.048*h,0x55442d,3);
    leaves(()=>tuft(lift(tip,pine?-.21*h:0),w,pine?.332*h:.272*h,col,k));
    if(m.near)for(const s of both){
      const d=k+2.411*s;
      const end=move(tip,.579*w*sin(d),(-.187+.085*s)*h,.649*w*cos(d));
      m.beam(mix(foot,tip,.517),end,.021*h,0x65503c,3);
      leaves(()=>tuft(end,w*(pine?.578:.666),h*.169,tint(col,.971+.132*s),k+s));
    }
    return;
  }
  m.beam(foot,joint,.046*h,0x564733,5);
  m.beam(joint,tip,.032*h,0x625039);
  const n=pine?14:7;
  for(let j=0;j<n;j++){
    const t=j/n,a=j*2.44+k,q=mix(joint,tip,t*.97);
    const r=w*(.727+.226*sin(j+k))*(1-t*(pine?.63:.22));
    const end=move(q,r*cos(a),h*(pine?.048:.128),r*sin(a));
    const crook=move(mix(q,end,.46),-.053*w*sin(a),-h*.066,.048*w*cos(a));
    m.beam(q,crook,max(.039,h*.022),0x564432,3);
    m.beam(crook,end,max(.037,h*.015),0x58442e,3);
    const hue=tint(col,.91+t*.245+.089*soft(k+j));
    leaves(()=>{
      tuft(end,w*(pine?.6:.69)*(1-t*.32),h*(pine?.108:.154),hue,k+j);
      if(j%2)tuft(move(end,-w*.32*sin(a),-.041*h,w*.32*cos(a)),w*.415,h*(pine?.069:.108),tint(hue,.94),k+j+.6);
    });
  }
  leaves(()=>tuft(tip,w*(pine?.34:.68),h*(pine?.136:.239),tint(col,1.12),k+84));
}

// The long eave turns into a narrow gable above the earthen wing.
// The oblique winter view gives the post spacing, door sizes and short
// ladder. The doors can also be seen open in a July 2003 photograph.
function innRoof(m){
  const a=[-5.05,3.69,-4.62],b=[4.77,3.74,-4.62];
  const c=[4.77,3.74,1.86],d=[-.87,3.6,1.86];
  const e=[-.87,3.68,5.02],f=[-5.05,3.68,5.02];
  const p=[-2.96,5.245,-1.38],q=[3.56,5.245,-1.38],r=[-2.96,5.245,5.02];
  const sections=[[b,a,q,p],[c,b,q,q],[d,c,p,q],[a,f,p,r],[e,d,r,p]];
  for(const [A,B,C,D]of sections)roofPanel(m,A,B,C,D,old,0xe7e6ee,m.near);
  for(const [A,B]of[[p,q],[p,r],[p,a],[q,b],[q,c]])crest(m,A,B,0x444145,m.near,false);
  if(m.near){
    for(const [A,B]of[[r,f],[r,e]]){
      const pts=[A,mix(A,B,.25),mix(A,B,.5),mix(A,B,.75),B];
      for(let i=1;i<4;i++)pts[i][1]-=.068*(i===2?1:.75);
      for(let i=1;i<=4;i++){
        const u=pts[i-1],v=pts[i];
        m.beam(lift(u,-.088),lift(v,-.088),.171,0x493932);
        m.beam(lift(u,.045),lift(v,.045),.113,0x6b645c,6);
      }
    }
    m.beam(d,p,.112,0x3a3430);
    m.beam(lift(r,-.061),lift(r,.231),.165,0x565153,6);
    m.beam(lift(q,-.061),lift(q,.209),.168,0x565153,6);
  }
  // Gable cheeks, wind boards and a recessed triangular screen.
  for(const s of both){
    const u=-2.96+1.42*s;
    const front=[u,3.53,4.526],corner=[u,3.944,4.526],top=[-2.96,5.098,4.526];
    m.tri([-2.96,3.53,4.526],front,top,milk,old,[uv(204,93),uv(153,93),uv(204,5)]);
    m.tri(front,corner,top,milk,old,[uv(154,93),uv(154,64),uv(204,5)]);
    if(m.near)m.beam([u+s*.47,3.595,4.56],[-2.96,4.97,4.56],.143,post);
  }
  if(!m.near)return;
  m.box(-2.96,4.581,.102,.066,3.47,4.991,post);
  m.box(-2.96,4.537,3.14,.154,3.386,3.574,dark);
  for(const [x,z,w,d]of[[1.23,1.12,5.73,.23],[1.23,-.48,5.73,.16],[1.23,-3.97,5.73,.17],[4.04,-1.43,.262,5.3],[-4.35,.29,.216,8.51],[-1.53,2.65,.15,3.97]]){
    m.box(x,z,w,d,3.29,3.52,post);
    m.box(x,z,w+.045,d+.045,3.48,3.651,0x432f28);
  }
  for(const x of [-1.53,.925,4.04]){
    m.box(x,.248,.317,2.16,3.1,3.32,post);
    m.box(x,1.127,.451,.456,3.13,3.279,0x44342a);
    for(const s of both)m.beam([x,2.946,1.105],[x+s*.261,3.29,1.105],.126,dark);
  }
  // Underside along the gallery. A low collision ceiling follows the eave.
  casework(m,1.26,.31,5.67,1.731,3.439,3.575,0xe2d7c4,oak,null,0x594435);
  m.rect(1.25,.54,6.57,2.4,5.25,3.28);
}
function foundation(m,x,z,w,d,t,seed){
  casework(m,x,z,w,d,-.26,t,milk,block,0xe8ceb1);
  if(!m.near)return;
  for(const s of both)for(const [dx,dz,a,len]of[[0,s*d/2,s>0?0:PI,w],[s*w/2,0,-s*PI/2,d]]){
    m.frame(x+dx,z+dz,a,()=>{
      const n=max(2,Math.round(t/.245));
      for(let j=0;j<n;j++){
        const bottom=t*j/n,top=t*(j+1)/n;
        let last=-len/2;
        for(let i=0;last<len/2-.035;i++){
          const k=i*2.123+36*j+seed,v=.067+.023*soft(k);
          const end=len/2-last<.71?len/2:min(len/2,last+.55+.146*soft(k+2));
          const x=(last+end)*.5,wide=end-last-.016;
          const lo=bottom+.013+.007*soft(k+3),hi=top-.005+.006*soft(k+4);
          const edge=[[x-wide/2+.041,lo,v],[x+wide/2-.036,lo,v],[x+wide/2,lo+.061,v],
            [x+wide/2-.02,hi-.041,v],[x+wide/2-.049,hi,v],[x-wide/2+.035,hi,v],
            [x-wide/2,hi-.061,v],[x-wide/2,lo+.039,v]];
          const hue=tint(0xc39156,.98+.12*soft(k+.2));
          for(let q=0;q<edge.length;q++){
            const p=edge[q],r=edge[(q+1)%edge.length];
            m.tri([x,(lo+hi)*.5,v+.014],p,r,hue);
            m.face(p,[p[0],p[1],-.01],[r[0],r[1],-.01],r,tint(hue,q<2?.63:q<5?1.21:.85));
          }
          last=end;
        }
      }
    });
  }
}
function guestDoor(m,x,b,fold){
  const z=-.392;
  for(const s of both){
    m.box(x+s*.678,z,.089,.112,b,3.256,post);
    m.box(x+s*.625,z-.056,.039,.125,b+.032,3.11,0x75533d);
    const hinge=x+s*.637;
    m.frame(hinge,z+.118,s*(fold===s?.085:.25),()=>{
      const a=s*.313,lo=b+.083,hi=b+1.897;
      m.box(a,0,.563,.054,lo+.022,hi-.026,0xb8aa91);
      panel(m,a,.044,.545,lo+.222,hi-.04,milk,lattice);
      panel(m,a,-.049,.536,lo+.16,hi-.055,0xf4ede0,lime);
      for(const j of both)m.box(a+.285*j,0,.072,.132,lo,hi,dark);
      for(const h of [lo+.032,lo+.211,hi-.025])m.box(a,0,.529,.147,h-.024,h+.024,dark);
      m.box(a,-.003,.498,.104,lo+.053,lo+.184,0x392b22);
      m.box(a*1.75,.012*s,.038,.192,lo+.926,lo+1.013,0xb38d57);
    });
    for(const y of [b+.206,b+1.764])m.box(hinge,z+.067,.15,.065,y,y+.042,0x977751);
  }
  m.box(x,z,1.42,.124,3.13,3.217,post);
  m.box(x,z,1.46,.125,b-.036,b+.051,dark);
  panel(m,x,z+.021,1.266,3.18,3.334,0xf3ece1,ochre);
}
function shutters(m,x,z,ang,y,w){
  m.frame(x,z,ang,()=>{
    panel(m,0,.018,w,y,y+.61,0xf3e9d7,lime);
    for(let i=0;i<=8;i++)m.box(-w/2+w*i/8,.067,i%8?.027:.07,.04,y-.025,y+.654,post);
    for(let j=0;j<=5;j++)m.box(0,.082,w+.045,.043,y+.122*j-.016,y+.122*j+(j%5?.012:.04),dark);
  });
}
function guestWalls(m){
  // Low wing with one small square lattice opening to the gallery.
  casework(m,-2.962,m.near?.281:.237,2.833,8.47,.367,3.56,milk,ochre,0xe5d7bd);
  m.rect(-2.962,.27,3.08,8.61,4.89);
  m.rect(1.265,-2.208,5.538,3.58,5.414);
  if(!m.near){
    casework(m,1.26,-2.17,5.63,3.61,.82,3.59,milk,ochre,0xaba096);
    for(const x of [-1.541,.926,4.003])m.beam([x,.816,1.063],[x,3.496,1.063],.193,post);
    for(const x of [-4.347,-1.53])m.beam([x,.385,4.437],[x,3.54,4.437],.164,post);
    m.beam([-4.378,3.442,4.487],[-1.463,3.442,4.487],.187,post);
    m.beam([-1.625,3.451,1.033],[4.143,3.451,1.033],.216,post);
    m.frame(-1.502,2.29,-PI/2,()=>{
      panel(m,0,.018,1.102,2.033,2.643,0x988879,lime);
      for(const t of [-.519,0,.519])panel(m,t,.047,.066,2.014,2.684,post,oak);
      for(const v of [2.031,2.334,2.625])panel(m,0,.075,1.138,v,v+.071,post,oak);
    });
    for(const x of [-.285,2.303])panel(m,x,-.335,1.295,1.21,3.096,milk,lattice);
    return;
  }
  const w=.062;
  for(const z of [-3.976,-1.585,1.16,4.51]){
    m.box(-4.344,z,.158,.167,.389,3.45,post);
    if(z>2)m.box(-1.53,z,.214,.173,.367,3.445,post);
  }
  for(const x of [-4.366,-1.53]){
    m.box(x,.277,.145,8.54,.88,.993,0x42362b);
    m.box(x,.266,.099,8.486,3.322,3.46,post);
  }
  m.box(-2.95,4.537,2.692,.076,.889,.991,post);
  m.box(-2.96,-4.019,2.935,w,.887,.987,post);
  shutters(m,-1.54,2.29,-PI*.5,2.033,1.06);
  // Leave the front bays open enough to see the documented display objects.
  const b=1.18;
  casework(m,1.254,-3.002,5.56,1.939,.84,3.49,milk,ochre,0x916744);
  for(const x of [-1.49,.94,4.034]){
    casework(m,x,-1.285,.076,1.756,b,3.375,0xc8b698,ochre);
    m.box(x,-.434,.135,.151,b-.096,3.34,post);
    m.box(x,-4.033,.225,.174,.853,3.42,dark);
  }
  for(const [x,w]of[[-1.257,.51],[.66,.523],[1.268,.644],[3.61,.818]])
    casework(m,x,-.473,w,.084,b-.029,3.35,milk,ochre);
  for(const x of [-.29,2.303]){
    panel(m,x<0?-.291:2.489,-2.01,x<0?2.439:3.054,b,3.35,0xa49889,lime);
    pave(m,x<0?-.291:2.489,-1.223,x<0?2.423:3.045,1.609,b,0xebe5d9,straw);
    guestDoor(m,x,b,x<0?-1:1);
  }
  m.box(1.24,-1.21,5.469,1.73,3.287,3.424,0x674d37);
  m.box(1.241,-2.175,5.462,3.563,.81,b-.014,0x4a3928);
  m.box(1.24,-.434,5.612,.153,1.145,1.252,dark);
  for(const x of [-1.544,4.003])m.box(x,1.097,.327,.385,.7,3.399,post);
  m.box(.911,1.094,.189,.171,.73,3.39,post);
  for(const x of [-.274,2.326])shutters(m,x,-4.019,PI,2.08,1.082);
  // The end wall behind the timber flue carries a low dark stringer.
  m.frame(4.103,-2.189,-PI*.5,()=>{
    panel(m,0,.011,3.606,.878,3.466,milk,ochre);
    m.box(0,.059,3.667,.056,1.062,1.151,post);
    m.box(0,.071,.097,.076,.91,3.38,post);
  });
}
function gallery(m){
  const deck=1.18;
  m.tread(1.315,.43,5.693,1.643,deck);
  if(m.near){
    m.box(1.323,.421,5.57,1.476,.954,1.106,0x271e1b);
    for(let i=0;i<3;i++)m.box(-1.406+i*2.595,1.091,.164,.209,.766,1.136,0x594537);
    for(let i=0;i<8;i++){
      const z=-.364+.202*i;
      casework(m,1.31,z+.101,5.67,.194,1.113,deck,tint(milk,.91+.083*soft(i)),oak,0xfaf1e1);
    }
    m.box(1.301,1.22,5.72,.09,1.052,1.136,0x44312b);
    m.box(4.15,.423,.093,1.638,1.048,1.136,post);
  }else m.box(1.285,.401,5.734,1.705,.914,deck,post);
  // The narrow stair is open between the two rails.
  const stepX=1.87,gw=1.27;
  const rail=(x,z,length,ang,n)=>{
    m.frame(x,z,ang,()=>{
      m.box(0,0,length+.041,.116,1.865,1.946,post);
      if(m.near){
        for(let i=0;i<=n;i++){
          const w=(i%n)? .043:.089;
          m.box((i/n-.5)*length,0,w,w,1.161,i%n?1.881:2.03,dark);
        }
        m.box(0,0,length,.06,1.241,1.287,0x2a221e);
      }
      m.rect(0,0,length+.046,.11,1.97);
    });
  };
  rail((stepX-gw/2-1.475)/2,1.182,stepX-gw/2+1.475,0,7);
  rail((stepX+gw/2+4.021)/2,1.182,4.021-stepX-gw/2,0,4);
  rail(4.004,.43,1.338,PI/2,4);
  if(m.near){
    // Six short open treads take the player up the photographed ladder.
    for(let j=0;j<6;j++){
      const top=deck-(j+1)*.162,z=1.251+(j+.5)*.186;
      m.box(stepX,z,1.185,.187,top-.069,top,0x503c30);
      m.tread(stepX,z,1.199,.186,top);
    }
    for(const s of both){
      const x=stepX+s*.582;
      m.beam([x,1.152,1.221],[x,.098,2.475],.126,0x332725);
      m.rect(x,1.826,.113,1.28,1.119);
    }
  }else{
    for(const s of both){
      const x=stepX+s*.571;
      m.beam([x,1.115,1.234],[x,.086,2.434],.136,post);
      panel(m,x,1.217,.073,1.152,1.972,post,oak);
    }
    for(let j=0;j<6;j++){
      const z=2.386-.187*j,b=.228+.159*j;
      panel(m,stepX,z,1.032,b-.161,b,0x694b32,oak);
      pave(m,stepX,z-.096,1.032,.193,b,milk,oak);
    }
  }
}
function innFlue(m){
  const x=4.932,z=-2.192;
  m.frame(x,z,0,()=>{
    m.ring(0,0,.152,.145,.381,.137,.128,5.74,0x675747,m.near?9:5,null);
    m.rect(0,0,.72,.69,5.74);
    m.box(-.312,0,.736,.406,.162,.54,0x766345);
    if(!m.near)return;
    for(let i=0;i<9;i++){
      const p=(j,r,t)=>[r*cos(TAU*j/9),t,.946*r*sin(TAU*j/9)];
      m.face(p(i,.137,5.74),p(i+1,.137,5.74),p(i+1,.099,5.72),p(i,.099,5.72),0x9d8d73);
      m.face(p(i,.099,5.72),p(i+1,.099,5.72),p(i+1,.098,5.448),p(i,.098,5.448),0x211a18);
      if(i%2)m.beam(p(i,.14,1.17),p(i,.137,5.449),.034,0x564836);
    }
    for(const y of [1.02,3.12,5.46])m.ring(0,0,.164,.16,y,.164,.16,y+.038,0x514431,9,null);
    for(let i=0;i<8;i++){
      const t=TAU*i/8,u=.276*cos(t),v=.247*sin(t);
      m.ring(u,v,.171,.151,-.08,.124,.119,.381+.069*soft(i),tint(0xb68a55,1+.09*soft(i+5)),5);
    }
  });
}
function enclosure(m){
  // Low clay walls behind the inn. The open west edge connects with
  // the street to Mangmi Pavilion without intersecting the carriageway.
  const parts=[[.07,-9.284,19.76,0],[9.936,-3.682,11.241,PI/2],[-9.799,-5.73,7.131,PI/2],[-9.799,5.825,9.166,PI/2],[-6.758,10.309,6.246,0]];
  for(const [x,z,w,a]of parts)m.frame(x,z,a,()=>{
    m.rect(0,0,w,.389,1.438);
    casework(m,0,0,w,.307,-.36,1.29,0xe9e1cf,ochre,0xb69565);
    const n=m.near?max(2,Math.round(w/2.36)):1;
    for(let j=0;j<n;j++)for(const s of both){
      const x=w*(j/n-.5),u=x+w/n;
      m.face([x,1.287,.274*s],[u,1.287,.274*s],[u,1.472,0],[x,1.472,0],0xcdc5bb,...clay);
    }
    if(m.near){
      m.box(0,0,w-.18,.412,-.117,.229,0x977250);
      m.beam([-w/2,1.465,0],[w/2,1.465,0],.095,coal);
      for(const s of both)m.box((w*.5-.164)*s,0,.226,.446,-.21,1.235,0xad8759);
    }
  });
  if(m.near){
    line(-8.765,8.489,5,(a,b,i)=>{
      line(-8.417,9.568,5,(u,v,j)=>{
        const h=.061+.002*soft(i+17*j);
        pave(m,(a+b)/2,(u+v)/2,b-a,v-u,h,tint(0xfaf2df,1+.026*soft(i+j*3)),sand);
      });
    });
    m.tread(-.138,.575,17.254,17.985,.061);
    for(let i=0;i<9;i++){
      const z=9.89+i*.588;
      casework(m,-12.85,-z+7.21,1.63,.563,-.191,.077+.012*soft(i),0xf7e3c7,grey,0xfdf1d8);
      m.tread(-12.85,-z+7.21,1.64,.588,.077+.012*soft(i));
    }
  }
  if(!m.near){
    pave(m,-.138,.575,17.254,17.985,.061,0xf9ecd6,sand);
    pave(m,-12.85,-5.028,1.632,5.276,.079,0xffefcd,grey);
  }
  for(const [x,z,h,w,pine]of[[-6.74,-6.71,8.76,1.8,true],[6.16,-6.64,6.47,1.59,true],[-4.36,-7.57,5.232,1.26,false],[-7.93,7,5.85,1.294,true],[9.25,4.22,4.59,1.45,false],[-13.84,6.15,5.19,1.75,false],[2.61,-7.583,4.387,1.37,false]]){
    crown(m,x,z,0,h,w,x,pine?0x354e34:0x77913e,pine);
  }
}
export function kanggyeInn(m){
  foundation(m,1.183,-1.435,5.653,5.021,.836,4);
  foundation(m,-3.002,.28,3.128,8.781,.39,7);
  guestWalls(m);
  gallery(m);
  innRoof(m);
  innFlue(m);
  enclosure(m);
  if(m.near)innDisplay(m);
}

// Woven travelling shoes and a low red lacquered chest in the left bay.
// The objects match the published display. Their arrangement is inferred.
function wovenPair(m,x,z,b){
  for(const s of both)m.frame(x+s*.066,z,-s*.089,()=>{
    const sole=[[-.041,.107],[.041,.107],[.055,.055],[.045,-.08],[.026,-.119],[-.027,-.119],[-.051,-.047],[-.056,.066]];
    const p=(i,h)=>[sole[i][0],h,sole[i][1]];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      m.face(p(i,b),p(j,b),p(j,b+.032),p(i,b+.032),0xb78a46);
      m.tri([0,b+.033,0],p(i,b+.032),p(j,b+.032),0xd9b363);
    }
    for(const t of both){
      const q=[t*.044,b+.062,-.064],u=[t*.038,b+.072,.092];
      m.beam(q,u,.032,0xd4ae65);
      m.beam(q,[-t*.031,b+.069,.028],.029,0xf5da93);
      m.beam([t*.044,b+.035,-.016],u,.03,0xcdac5c);
    }
    for(const v of [.056,.102])m.beam([-.043,b+.065,v],[.043,b+.069,v],.032,0xf2db98);
  });
}
function bedding(m,x,z,b){
  const bronze=0x8b663b,red=0x842c20;
  m.box(x,z,.965,.574,b,b+.594,red);
  m.box(x,z,1.017,.61,b+.561,b+.647,0x972d20);
  m.box(x,z+.286,.962,.049,b+.258,b+.33,0x43251e);
  for(const s of both){
    m.box(x+s*.386,z+.29,.079,.088,b+.032,b+.583,0x312722);
    m.box(x+s*.443,z+.337,.065,.034,b+.329,b+.503,bronze);
    for(const y of [b+.079,b+.47])m.box(x+s*.177,z+.31,.038,.048,y,y+.052,bronze);
  }
  m.box(x,z+.325,.109,.043,b+.217,b+.39,bronze);
  m.box(x,z+.355,.043,.026,b+.268,b+.329,dark);
  // Rounded padded edges with two plain ends and a patterned satin centre.
  const roll=(x,z,b,w,d,h,silk)=>{
    const r=min(.047,h*.303),k=d*.5,arr=[[-k+r,0],[k-r,0],[k,r],[k,h-r],[k-r,h],[-k+r,h],[-k,h-r],[-k,r]];
    const p=(j,u)=>[x+u,b+arr[j][1],z+arr[j][0]];
    const col=0xf4efe1;
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      for(const s of both)m.tri([x+w*.5*s,b+h*.5,z],p(i,w*.5*s),p(j,w*.5*s),tint(col,.89));
      if(i===0)continue;
      if(!silk)m.face(p(i,-w*.5),p(i,w*.5),p(j,w*.5),p(j,-w*.5),col);
      else{
        const l=-w*.5+.246,r=w*.5-.073;
        m.face(p(i,-w*.5),p(i,l),p(j,l),p(j,-w*.5),col);
        const [a,b,c,d]=silk[1];
        const view=t=>[mix(a,d,t),mix(b,c,t)];
        m.face(p(i,l),p(i,r),p(j,r),p(j,l),milk,old,[...view(.263),...view(.625).reverse()]);
        m.face(p(i,r),p(i,w*.5),p(j,w*.5),p(j,r),col);
      }
    }
  };
  let bottom=b+.647;
  for(let j=0;j<4;j++){
    const h=[.101,.125,.173,.181][j];
    roll(x+.026*soft(j),z+.019*soft(j+6),bottom,.959-.012*j,.494,h,j===2?ruby:jade);
    bottom+=h-.008;
  }
  roll(x-.041,z,bottom,.703,.431,.156);
}
function shortDesk(m,x,z,b){
  casework(m,x,z,1,.472,b+.466,b+.526,0xd1c3b6,oak,0xddd3ca,0x211c1d);
  m.box(x,z,.89,.398,b+.261,b+.475,0x352a25);
  for(const s of both)for(const t of both){
    const u=x+.396*s,v=z+.172*t;
    const dims=[[0,.052],[.05,.065],[.09,.043],[.151,.061],[.19,.043],[.244,.062],[.311,.057]];
    for(let i=1;i<dims.length;i++){
      const [a,r]=dims[i-1],[y,q]=dims[i];
      m.ring(u,v,r,r,b+a,q,q,b+y,tint(post,.85+.049*i),6,null);
    }
  }
}
function dining(m,x,z,b){
  const green=0x264037,y=b+.338;
  m.ring(x,z,.427,.322,y-.041,.444,.344,y,green,10,0x224338,.17);
  for(const s of both)for(const t of both){
    const u=x+s*.224,v=z+t*.174;
    m.beam([u,b+.014,v],[u+s*.034,y-.058,v+t*.024],.056,0x1e3b36);
    m.beam([u,b+.011,v],[u-s*.067,b+.064,v],.046,green);
    m.beam([u,b+.169,v],[u-s*.13,b+.283,v],.047,green);
    m.beam([u,b+.194,v],[u,b+.274,v-t*.106],.045,green);
  }
  for(const s of both)m.box(x,z+s*.185,.561,.044,y-.089,y-.028,0x264538);
  const bowl=(u,v,r,h,col,cover)=>{
    u+=x;v+=z;
    m.ring(u,v,r*.5,r*.5,y,r,r,y+h,col,6,tint(col,.73));
    m.ring(u,v,r*.983,r*.983,y+h-.022,r,r,y+h+.008,tint(col,1.13),6,null);
    if(cover){
      m.ring(u,v,r*.92,r*.92,y+h+.024,r*.48,r*.48,y+h+.061,col,6,tint(col,1.07));
      m.box(u,v,.047,.047,y+h+.043,y+h+.104,tint(col,1.112));
    }
  };
  bowl(-.22,.078,.119,.123,0xe9debe,false);
  bowl(.113,.138,.087,.088,0x913a1f,true);
  bowl(.258,.035,.071,.076,0xd89f44,true);
  bowl(-.21,-.126,.073,.076,0x9f7840,true);
  bowl(-.021,-.11,.067,.055,0xe9e3d5,false);
  bowl(.138,-.123,.073,.089,0x61864b,true);
  bowl(-.05,.047,.057,.045,0xeae2c9,false);
  for(const d of [0,.043])m.beam([x-.22,y+.129,z+.016+d],[x-.386,y+.177,z+.096+d],.025,0xd4b473);
}
function innDisplay(m){
  bedding(m,-.244,-1.633,1.207);
  const x=-.309,z=-.939,y=1.203;
  casework(m,x,z,.74,.387,y,y+.136,0xeaaf65,elm,0x866238);
  for(const s of both){
    wovenPair(m,x+.153*s,z,y+.147);
    for(const t of both)m.box(x+.356*s,z+.161*t,.035,.053,y+.127,y+.345,0x9b5428);
    m.box(x,z+.179*s,.727,.044,y+.346,y+.394,0xb47033);
    m.box(x+s*.341,z,.036,.298,y+.331,y+.417,0xbe7836);
  }
  shortDesk(m,2.354,-1.73,1.196);
  dining(m,2.266,-.938,1.193);
}

// The coastal houses have smaller copper-red tiles and white jointing.
// The main roof rises over a recessed triangular screen. Its lower skirt
// turns up on all four corners, including the short returns beside it.
const mortar=0xe7dcc5,rust=0x9a6346,board=0x806345,quartz=0xb7ab98;
const shift=([x,y,z],u,v,w)=>[x+u,y+v,z+w];

// A plaster saddle with dark moulded ends. Lay the red coping above it
// and cap the little upright return at each junction of the slopes.
function saddle(m,a,b,h,fine,cap=false){
  const hi=lift(a,h),end=lift(b,h);
  m.face(lift(a,-.042),lift(b,-.042),end,hi,mortar);
  if(!fine)return;
  m.beam(hi,end,.093,0x926749);
  m.beam(lift(a,h*.526),lift(b,h*.528),.114,0xf6ebd5);
  m.beam(lift(a,-.029),lift(b,-.029),.161,0xae7859);
  if(!cap)return;
  const t=shift(hi,0,.086,0),low=lift(a,-.105);
  m.beam(low,t,.173,rust,6);
  m.beam(shift(low,.018,0,0),shift(t,.018,0,0),.128,0xcc9b73);
  m.beam(lift(t,-.102),lift(t,.044),.118,0xb3805b,6);
  m.ring(t[0],t[2],.066,.066,t[1]+.033,.038,.038,t[1]+.077,0xa67559,6);
  // Raised leaf on the face of the standing end tile.
  const theta=Math.atan2(b[0]-a[0],a[2]-b[2]);
  m.frame(a[0],a[2],theta,()=>{
    const y=a[1];
    m.box(0,.094,.152,.041,y-.048,y+h+.071,0xb98957);
    for(const v of [y+.008,y+.149])for(const s of both){
      const k=[.068*s,v+.124,.151];
      m.tri([0,v,.141],[.013*s,v+.092,.174],k,0xf0c884);
      m.tri([0,v,.141],k,[.057*s,v+.024,.15],0x8e6543);
    }
  });
}

function roofSet(m,x,z,angle,w,d,y,rise,col,rank=0){
  m.frame(x,z,angle,()=>{
    const fine=m.near&&rank===2,show=m.near&&rank>0;
    const a=w/2,b=d/2,n=min(a*.408,b*.348,1.186),u=a-n,v=b-n;
    const lip=rise*.257,high=show?.331:.256;
    const steps=show?[0,.143,.327,.5,.673,.857,1]:[0,.5,1];
    const arch=t=>Math.pow(abs(2*t-1),4);
    const rot=(p,s)=>s>0?p:[-p[0],p[1],-p[2]];
    const at=(p,j)=>{
      let i=1;
      while(i<steps.length-1&&steps[i]<j)i++;
      return mix(p[i-1],p[i],(j-steps[i-1])/(steps[i]-steps[i-1]));
    };
    function course(lo,hi,len,bay,visible){
      // Adjacent strips share actual corner positions. Do not offset
      // individual tiles to close a seam, as that opens it at the return.
      const detailed=show&&visible;
      const thickness=detailed?.121:.156;
      const span=show?Math.ceil(len/5.4):1;
      for(let j=0;j<steps.length-1;j++){
        const A=lo[j],B=lo[j+1],C=hi[j+1],D=hi[j],s=steps[j],t=steps[j+1];
        const tex=(p,q)=>mix(mix(redTile[1][0],redTile[1][1],p),mix(redTile[1][3],redTile[1][2],p),q);
        const x0=span===1?s:span===2?(s<.5?s*2:s*2-1):0;
        const x1=span===1?t:span===2?(t<=.5?t*2:t*2-1):1;
        m.face(A,B,C,D,col,coast,[tex(x0,0),tex(x1,0),tex(x1,1),tex(x0,1)]);
        if(m.near){
          const L=lift(A,-thickness),R=lift(B,-thickness);
          m.face(R,L,lift(D,-thickness),lift(C,-thickness),board);
          if(bay){
            m.face(L,R,B,A,0x82593b);
            if(detailed)m.beam(L,R,.075,0x986e4d);
          }
        }
      }
      if(!detailed||!bay)return;
      const count=Math.max(7,Math.round(len/(fine?.254:.361)));
      for(let i=0;i<count;i++){
        const t=(i+.5)/count;
        const A=at(lo,t),C=at(hi,t);
        const p=lift(mix(A,C,-.061),.026),q=lift(mix(A,C,fine?1.014:.367),.027);
        m.beam(p,q,.128,tint(0xa27556,1+.086*soft(i)),4);
        endcap(m,p,q,.085,0xbb8c6c,7);
        if(fine){
          endcap(m,mix(p,q,-.024),q,.052,0x905937,6);
          endcap(m,mix(p,q,-.043),q,.029,0xe9c398,4);
        }
        if((i%2)===0){
          const l=lift(mix(A,C,.039),-.187),r=lift(mix(A,C,1.121),-.176);
          m.beam(l,r,.126,0xa7794d);
          endcap(m,l,r,.086,0xb88c56,4);
        }
      }
    }
    for(const s of both){
      const rightFront=steps.map(t=>rot([a,y+high*arch(t),b*(1-2*t)],s));
      const rightBack=steps.map(t=>rot([u,y+lip,v*(1-2*t)],s));
      const front=steps.map(t=>rot([a*(2*t-1),y+high*arch(t),b],s));
      const shelf=steps.map(t=>rot([u*(2*t-1),y+lip,v],s));
      const ridge=steps.map(t=>rot([0,y+rise+.125*arch(t),v*(1-2*t)],s));
      course(front,shelf,w,true,s>0);
      course(rightFront,rightBack,d,true,fine&&(angle>0?s>0:s<0));
      if(show){
        const bend=rightBack.map((q,j)=>lift(mix(q,ridge[j],.431),-.096));
        course(rightBack,bend,d-2*n,false,false);
        course(bend,ridge,d-2*n,false,false);
      }else course(rightBack,ridge,d-2*n,false,false);
      const A=shelf[0],B=shelf.at(-1),C=ridge[0];
      // Two small dark vents and trellis work are keyed to the face.
      const [l,r,p,q]=motif[1];
      const tip=mix(p,q,.5),paint=s>0?milk:0xe1cdad;
      if(show){
        const aa=lift(mix(A,C,.431),-.096),bb=lift(mix(B,C,.431),-.096);
        const aaUV=mix(l,tip,.411),bbUV=mix(r,tip,.411);
        m.face(A,B,bb,aa,paint,coast,[l,r,bbUV,aaUV]);
        m.tri(aa,bb,C,paint,coast,[aaUV,bbUV,tip]);
      }else m.tri(A,B,C,paint,coast,[l,r,tip]);
      if(m.near){
        const tf=show&&s>0;
        const skew=[A,B];
        for(let j=0;j<2;j++){
          const S=front[j?front.length-1:0],E=skew[j];
          saddle(m,S,E,show?.327:.146,tf,tf);
          if(tf){
            const k=lift(mix(E,C,.431),-.085);
            for(const [start,end]of[[E,k],[k,C]]){
              m.beam(shift(start,0,.03,s*.113),shift(end,0,.03,s*.113),.138,0x81583a);
              m.beam(shift(start,0,.152,s*.035),shift(end,0,.152,s*.035),.148,mortar);
              m.beam(shift(start,0,-.13,s*.096),shift(end,0,-.13,s*.096),.089,0xa98053);
            }
            const count=max(5,Math.round(u/.256));
            for(let i=0;i<count;i++){
              const t=(i+.5)/count;
              const f=shift(t<.431?mix(E,k,t/.431):mix(k,C,(t-.431)/.569),0,.065,s*.231);
              const g=shift(f,0,.037,-s*.301);
              m.beam(f,g,.139,0xa76a4f);
              endcap(m,f,g,.091,0xdfaa72,7);
              endcap(m,shift(f,0,0,s*.024),g,.044,0x8c5437,6);
            }
          }else if(show){
            const k=lift(mix(E,C,.431),-.096);
            m.beam(E,k,.135,mortar);
            m.beam(k,C,.135,mortar);
          }else m.beam(E,C,.131,mortar);
        }
        if(tf){
          m.beam(shift(C,0,-.024,.032),shift(C,0,.391,.032),.176,0x845337,6);
          m.beam(shift(C,0,.164,.043),shift(C,0,.379,.043),.111,0xc19168);
          m.beam(shift(A,0,.019,.086),shift(B,0,.019,.086),.103,0x9f7145);
          m.beam(shift(mix(A,B,.5),0,0,.027),shift(C,0,-.086,.027),.069,0x856142);
        }
      }
    }
    if(m.near){
      for(const s of both)saddle(m,[0,y+rise+.125,v*s],[0,y+rise,0],.161,show);
    }else{
      // A single white return at either end is legible from the lane.
      for(const s of both){
        const a0=[0,y+rise+.125,v*s];
        m.face(lift(a0,.205),a0,[0,y+rise,0],[0,y+rise+.084,0],mortar);
      }
    }
  });
}

// The large cold frame, pale square lintels and the plaster fields each
// have a separate reveal. The closed doors set the limit of the porch.
function windowBay(m,x,z,width,y,h,kind,detail){
  const l=width/2,sill=0xd1bea1;
  panel(m,x,z+.033,width,y,y+h,milk,kind);
  if(!detail)return;
  for(const s of both){
    m.box(x+s*(l+.061),z+.015,.122,.168,y-.082,y+h+.105,0xf0e6d0);
    m.box(x+s*(l-.008),z+.041,.053,.063,y,y+h,0x90653b);
  }
  m.box(x,z+.051,width+.266,.206,y-.112,y-.026,sill);
  m.box(x,z+.069,width+.226,.141,y+h-.027,y+h+.075,0xe4d5bd);
  if(kind===glass){
    for(const s of both)m.box(x+s*width/6,z+.081,.053,.047,y+.012,y+h-.017,0xbd945f);
    m.box(x,z+.11,width,.059,y+h*.637,y+h*.673,0xb78d61);
  }else{
    m.box(x-width*.344,z+.089,.059,.08,y+.82,y+1.01,0x9d774c);
    m.box(x-width*.403,z+.122,.108,.052,y+.956,y+1.021,0xc99b62);
  }
}

function pilaster(m,x,z,w,b,t,fine){
  if(!fine){m.box(x,z,w,w,b,t,quartz);return}
  casework(m,x,z,w,w,b,t,milk,stone,milk);
  m.box(x,z,w+.153,w+.179,b-.124,b+.181,0xaa9982);
  m.box(x,z,w+.047,w+.047,b+.166,b+.237,0xd4c4aa);
  const k=w+.236;
  m.box(x,z,k,w+.137,t-.334,t-.156,0xbca689);
  m.box(x,z,w+.061,k,t-.242,t-.136,0xd7c4aa);
  m.box(x,z,k+.039,k+.037,t-.16,t+.059,0xac8f6b);
  for(const s of both)m.box(x+w*.359*s,z+w*.544,.058,.148,t-.39,t-.095,0xe2d7be);
}
function doorstep(m,x,z,w,d,y,b,n,detail){
  const top=(u,v,a,h)=>{
    const Y=y+(b-y)*h/n;
    pave(m,x,u,w,a,Y,0xf6eadd,stone);
    panel(m,x,v,w,y-.207,Y,0xf4ebdd,stone);
    for(const s of both)m.frame(x+s*w*.5,u,-s*PI/2,()=>panel(m,0,0,a,y-.207,Y,0xd7c9b8,stone));
    m.tread(x,u,w,a,Y);
    if(detail){
      m.box(x,u+a/2-.014,w+.053,.115,Y-.109,Y-.037,0xc5b5a1);
      const cells=Math.max(2,Math.round(w/.62));
      for(let j=1;j<cells;j++){
        const xx=x+w*(j/cells-.5);
        panel(m,xx,v+.018,.023,Y-.146,Y-.029,0x746853,stone);
      }
    }
  };
  for(let i=1;i<n;i++){
    const a=d/(n-1),v=z+a*(n-i);
    top(v-a/2,v,a,i);
  }
}
function seaVilla(m,index){
  const height=index===0?0:index===1?.177:-.173;
  const deck=.679,low=3.354+height,high=6.106+height;
  const red=index===0?0xb1a29d:index===1?0xffeace:0xc9afa3;
  const tier=index===0?2:index===1?1:0;
  const fine=m.near&&tier>0;
  const window=(x,z,w,y,h,kind=glass)=>windowBay(m,x,z,w,y,h,kind,fine);
  const house=(x,z,w,d,b,t,tone=milk)=>casework(m,x,z,w,d,b,t,tone,lime,tint(tone,.76));
  // The cross wing, gabled porch and upper apron form one stepped outline.
  house(-2.835,-.285,6.257,6.886,-.092,low+.245);
  house(3.059,-.947,5.618,5.635,-.071,low+.102,0xf0e8d9);
  house(5.132,2.436,1.595,1.818,-.093,low+.143);
  house(2.202,-1.266,6.749,4.945,low-.205,high+.245);
  house(4.086,1.606,3.58,1.296,low-.338,high+.078,0xf9f6e9);
  m.rect(-2.836,-.286,6.291,6.923,low+1.173);
  m.rect(3.055,-.944,5.624,5.659,high+1.513);
  m.rect(5.133,2.46,1.602,1.816,low+1.124);
  // No solid collider below the porch roof.
  m.rect(2.316,3.426,4.084,2.852,low+1.227,low-.368);
  for(const x of [.665,4.193]){
    pilaster(m,x,4.233,.271,deck-.058,low-.114,fine);
    m.rect(x,4.233,.341,.342,low-.063);
  }
  casework(m,2.34,3.176,4.267,2.635,-.166,deck,milk,stone,0xccbba3);
  m.tread(2.34,3.176,4.267,2.635,deck);
  if(m.near){
    // Ceramic red edges over the pale stone steps.
    pave(m,2.354,3.204,4.241,2.569,deck+.025,0xfff8e8,glaze);
    m.box(2.373,4.483,4.183,.084,deck-.112,deck+.047,0x9b4837);
    doorstep(m,index===0?2.574:2.273,4.494,2.873,1.099,.079,deck,4,fine);
  }
  house(.616,2.113,3.675,.198,low+.024,low+.946,0xd8c7ae);
  m.box(.591,2.107,3.805,.298,low+.913,low+1.013,0xebe2cd);
  window(.651,1.226,1.779,low+.566,1.497);
  window(-2.65,3.162,1.609,1.233,1.315);
  window(-.671,3.162,1.101,1.235,1.29);
  window(2.408,1.884,1.576,deck+.079,2.128,door);
  if(m.near){
    m.frame(-5.968,-.396,PI/2,()=>{
      window(-1.455,0,1.213,1.349,1.104);
      window(1.526,0,1.146,1.273,1.144);
    });
    m.frame(5.893,-.854,-PI/2,()=>{
      window(-1.263,0,1.392,1.471,1.074);
      window(1.224,0,1.285,1.367,1.165);
    });
    m.frame(0,-3.869,PI,()=>{
      for(const t of [-4.16,-1.519,2.362,4.811])window(t,0,t>0?1.114:1.541,1.502,1.138);
      for(const t of [-4.18,-.585])window(t,0,1.46,low+.972,1.179);
    });
    m.frame(-1.192,-1.454,PI/2,()=>window(.344,0,1.371,low+.881,1.188));
    m.frame(5.608,-1.528,-PI/2,()=>window(-.491,0,1.467,low+.693,1.425));
    // Stone-dust render, receding panels and square girt ends.
    for(const [x,z,b,t] of [[-5.9,3.12,.416,low],[-4.375,3.151,.426,low],[-1.659,3.122,.43,low],
      [.229,3.123,.491,low],[5.88,3.291,.401,low],[4.415,3.32,.481,low],[-1.085,2.072,low+.068,high],[2.325,2.121,low,high],[5.817,2.204,low,high]]){
      pilaster(m,x,z,.194,b,t-.132,fine);
    }
    for(const [x,z,len,b,t] of [[-2.851,3.258,6.339,.058,deck],[5.158,3.437,1.687,.051,deck-.055],
      [-2.871,3.12,6.296,low-.516,low-.27],[.583,1.986,3.622,high-.611,high-.262],[3.972,2.284,4.008,high-.542,high-.221],
      [2.445,4.221,3.941,low-.378,low-.162]]){
      casework(m,x,z,len,.24,b,t,0xe4ded2,stone,0xd9c7a9);
    }
    for(const t of [low,high]){
      const x=t===low?2.591:2.464,z=t===low?3.14:.63;
      casework(m,x,z,t===low?5.013:7.107,t===low?2.748:3.586,t-.263,t+.226,0xcdb793,elm,0x9d886c,0x916844);
    }
    for(const x of [.717,4.147])m.box(x,3.121,.207,2.586,low-.394,low-.197,0x937459);
    // Pale rectangular mouldings around the plastered bays.
    if(fine)for(const [x,z,w,b,t]of[[-5.116,3.215,1.104,.923,low-.743],[5.123,3.414,1.102,.871,low-.635],[4.054,2.308,2.967,low+.347,high-.689]]){
      for(const s of both)m.box(x+s*w*.5,z,.068,.071,b,t,0xd3c2aa);
      for(const y of [b,t])m.box(x,z+.046,w,.051,y-.032,y+.043,0xc9bda4);
    }
  }
  roofSet(m,-3.152,-.217,PI*.5,8.989,7.741,low,1.583,red,tier);
  roofSet(m,3.308,3.273,0,7.337,4.739,low+.076,1.512,tint(red,.96),tier);
  roofSet(m,2.391,-.761,0,8.961,8.574,high,1.631,tint(red,1.09),tier);
}

// Each guest house has two storeys. In the lower rows a recessed upper
// bay leaves the low side wing and broad hip visible from the rear lane.
function lowerHouse(m,index,x,z,b,style){
  m.frame(x,z,0,()=>{
    const w=11.47+.881*soft(index*17),d=7.39+.614*soft(index*15);
    const y=b+3.185+.189*soft(index+34),step=b+.496;
    const A=style?1:-1;
    const col=[0xf4e5d4,0xe5e1d7,0xecdbc4,0xd9d0bf][index%4];
    const tone=[0xe3c6b6,0xb5a393,0xc6aa9e,0xffeace,0xdab6a3][index%5];
    const xx=A*2.02,r=d/2;
    casework(m,0,0,w,d,b-.627,y+.171,col,lime,0xcab197);
    m.rect(0,0,w+.043,d+.039,y+1.401);
    const suite=-A*(1.941+.464*soft(index+20));
    const tier=y+2.488+.177*soft(index+6),upper=style===2?5.667:5.213+.499*soft(index);
    const over=r-.717-.376*soft(index+2),depth=over+r-.012,center=over-depth/2;
    casework(m,suite,center,upper,depth,y-.291,tier+.248,0xf8efdd,lime,0x867461);
    m.rect(suite,center,upper,depth,tier+1.309);
    panel(m,suite,over+.045,upper-.275,y+.267,tier-.163,0xfffdf5,panes);
    m.frame(suite,-r-.057,PI,()=>panel(m,0,0,upper-.366,y+.374,tier-.216,0xe4d4ba,panes));
    roofSet(m,suite,center,0,upper+1.983,depth+2.014,tier,1.463,tone);
    if(m.near){
      for(const s of both)m.frame(suite+s*(upper/2+.042),center,-s*PI/2,()=>{
        panel(m,-.549,0,1.533,y+.792,tier-.487,0xe4d3b7,glass);
      });
      m.box(suite,over,upper+.139,.326,y+.478,y+.659,0xdcc5a7);
      m.box(suite,over,upper+.31,.277,tier-.293,tier-.073,quartz);
      if(style===2)for(const sign of both)
        m.box(suite+sign*upper*.485,over,.217,.183,y+.126,tier-.119,quartz);
    }
    roofSet(m,0,0,PI/2,d+1.709,w+2.044,y,1.278,tone);
    roofSet(m,xx,r+.336,0,5.589,3.576,y+.037,1.237,tint(tone,.939));
    const other=A>0?-2.455:2.455;
    panel(m,other,r+.046,5.541,step-.039,y-.344,milk,panes);
    panel(m,xx,r+.05,1.364,step,step+2.106,milk,door);
    m.frame(0,-r-.039,PI,()=>panel(m,0,0,w-.68,step+.085,y-.46,0xf0e7da,panes));
    if(!m.near)return;
    for(const s of both)m.frame(s*(w/2+.062),0,-s*PI/2,()=>{
      for(const u of [-1.528,1.394])panel(m,u,0,1.437,step+.799,y-.636,milk,glass);
    });
    panel(m,A*4.611,r+.07,1.205,step+.451,y-.597,milk,glass);
    casework(m,0,0,w+.278,d+.218,b-.437,step-.104,0xd9cdbb,stone,milk);
    m.box(0,r-.067,w+.203,.297,y-.344,y-.092,quartz);
    for(const s of both){
      m.box(s*w*.481,r,.191,.316,step-.194,y-.166,quartz);
      m.box(xx+1.615*s,r+1.312,.254,.244,step-.122,y-.169,quartz);
      m.rect(xx+1.615*s,r+1.312,.287,.266,y-.154);
    }
    m.box(xx,r+1.301,3.793,.334,y-.325,y-.046,0x9b896b);
    casework(m,xx,r+.803,3.647,1.619,b-.449,step,milk,stone,0xf9f2df);
    pave(m,xx,r+.818,3.556,1.566,step+.026,0xf5e8d2,glaze);
    m.tread(xx,r+.803,3.647,1.619,step);
    doorstep(m,xx,r+1.613,2.286,.729,b-.008,step,3,false);
    m.rect(xx,r+1.119,4.082,2.22,y+1.128,y-.352);
  });
}

// A chain-driven utility bicycle rests beside the door in the broad view.
// Keep the two wheels open, including the small fork around the front hub.
function pushBike(m,x,z,y,angle){
  m.frame(x,z,angle,()=>{
    const iron=0x302e2c,tyre=0x21201e,alloy=0x918d76;
    const p=(u,h,d=0)=>[u,y+h,d-.093*h];
    const bar=(a,b,w=.046,c=iron)=>m.beam(a,b,w,c);
    const left=p(-.538,.355),right=p(.538,.355),pedal=p(-.086,.302);
    const saddle=p(-.262,.832),head=p(.302,.816);
    for(const s of both){
      const hub=s<0?left:right;
      const point=(a,r,z)=>p(s*.538+r*cos(a),.355+r*sin(a),z);
      m.beam(shift(hub,0,0,-.092),shift(hub,0,0,.092),.073,alloy);
      line(0,TAU,20,(u,v,i)=>{
        bar(point(u,.322,0),point(v,.322,0),.059,tyre);
        bar(point(u,.282,.002),point(v,.282,.002),.03,alloy);
        if(i%2===0){
          const a=shift(hub,0,0,i%4?.047:-.047),b=point(u,.301,0);
          m.tri(shift(a,.009,.009,.009),b,shift(a,-.009,-.023,-.022),alloy);
        }
      });
      line(.22,PI-.043,10,(u,v)=>bar(point(u,.377,0),point(v,.377,0),.037,iron));
      bar(shift(left,0,0,s*.081),pedal,.035);
      bar(shift(left,0,0,s*.081),saddle,.04);
      bar(shift(right,0,0,s*.079),p(.339,.729,s*.023),.044);
      const a=shift(left,0,0,s*.087),b=shift(left,0,.477,s*.087);
      bar(a,b,.034);
      bar(shift(b,-.217,0,0),shift(b,.236,0,0),.047);
    }
    for(const [a,b]of [[saddle,pedal],[pedal,head],[saddle,head],[head,p(.206,1.118)]])bar(a,b,.049);
    for(const z of [-.094,.094]){
      bar(p(.206,1.115),p(.192,1.108,2.084*z),.038,alloy);
      bar(p(.192,1.108,z*2.084),p(.025,1.067,z*2.417),.046,iron);
      bar(shift(pedal,0,0,z),p(-.086+1.18*z,.322,z),.034,alloy);
      bar(p(-.086+1.18*z,.322,z),p(-.086+1.18*z,.322,z*2),.055,tyre);
    }
    const hub=shift(pedal,0,0,.082);
    line(0,TAU,10,(u,v)=>{
      const a=shift(hub,.091*cos(u),.091*sin(u),0),b=shift(hub,.091*cos(v),.091*sin(v),0);
      bar(a,b,.028,alloy);
    });
    for(const s of both)bar(shift(left,0,s*.047,.098),shift(hub,0,s*.091,.016),.029,iron);
    bar(saddle,p(-.306,.992),.067,alloy);
    m.ring(-.321,-.094,.104,.079,y+.949,.145,.104,y+.999,0x332922,7);
    m.ring(-.321,-.094,.141,.104,y+.971,.121,.093,y+1.035,0x453021,7);
    bar(p(-.282,1.01),p(-.172,.995),.069,0x493127);
    for(const u of [-.749,-.54,-.33])bar(p(u,.857,-.082),p(u,.857,.082),.043);
    for(const s of both)bar(shift(left,0,0,.049*s),p(-.668,.82,.079*s),.029);
    bar(p(-.139,.289),p(-.183,.023,.17),.034);
    m.rect(0,-.056,1.806,.426,y+1.125);
  });
}

function peppers(m,x,z,t,k){
  const point=[x,t,z];
  m.beam(point,lift(point,-.894),.031,0x6e3520);
  for(let i=0;i<20;i++){
    const v=i/20,q=TAU*(i*.386+k),a=.034+.023*soft(k+i),r=.167-.051*v;
    const p=shift(point,a*cos(q),-.041-.763*v,a*sin(q));
    const j=shift(p,r*.668*cos(q),-.071,r*.611*sin(q));
    const l=shift(p,r*cos(q+.193),-.201,r*sin(q+.193));
    const c=[0xb6361c,0xa12d17,0x84210c,0xc32a12,0x8d160c][i%5];
    m.beam(p,j,.055,c,3);
    for(let h=0;h<4;h++){
      const f=g=>shift(j,.041*cos(g*PI*.5),0,.041*sin(g*PI*.5));
      m.tri(f(h),f(h+1),l,tint(c,.944+.106*soft(h)));
    }
    if(!(i%3))m.beam(lift(p,.046),p,.036,0x74702d,3);
  }
}
function dryingLine(m){
  const l=-5.489,r=.156,z=5.536;
  for(const x of [l,r]){
    casework(m,x,z,.092,.085,.035,1.836,milk,bark,0x60472e);
    m.box(x,z,.133,.118,1.635,1.711,0x72523c);
  }
  m.rect((l+r)/2,z,r-l+.109,.154,1.782);
  // Unequal strips hang from knots on a sagging cord in the reference.
  // Their contents are uncertain, so these are simple folded shapes.
  const anchor=s=>[l+s*(r-l),1.69-.118*sin(PI*s),z-.039*sin(PI*s)];
  line(0,1,12,(a,b)=>m.beam(anchor(a),anchor(b),.031,0x97714a));
  for(let i=0;i<34;i++){
    const p=anchor((i+.591+.146*soft(i))/34);
    const a=shift(p,.021*soft(i+4),-.072,.026*soft(i+3));
    const b=shift(a,.048*soft(i+7),-.129-.051*soft(i+6),.041*soft(i+2));
    const c=tint(0xe1cb96,.945+.091*soft(i));
    const x=shift(a,-.055,.015,-.008),q=shift(a,.05,.027,.032);
    const d=shift(b,-.037,.021,-.024),e=shift(b,.033,-.018,.03);
    m.beam(lift(p,.044),a,.038,0xad8a51,3);
    m.tri(p,x,q,tint(c,.92));
    m.face(x,q,e,d,c);
    m.face(x,d,shift(b,.01,.01,-.072),shift(a,.034,.02,-.051),tint(c,.74));
    m.face(q,e,shift(b,.03,.046,-.043),shift(a,0,-.017,-.043),tint(c,1.093));
  }
}
function trellis(m,x,z,b){
  for(const s of both)for(const k of both){
    casework(m,x+s*1.173,z+k*1.991,.131,.145,b-.181,b+2.453,0xc0b69c,stone,0x958067);
    m.rect(x+s*1.173,z+k*1.991,.152,.158,b+2.478);
    m.beam([x+s*1.171,b+2.003,z+k*1.992],[x+s*.733,b+2.414,z+k*1.992],.097,0xaf9c78);
  }
  for(let j=0;j<6;j++)m.box(x+(j-2.5)*.481,z,.077,4.478,b+2.412,b+2.488,0xc7af7c);
  for(let j=0;j<7;j++)m.box(x,z+(j-3)*.664,2.771,.083,b+2.316,b+2.423,0xb7ab91);
  m.rect(x,z,2.79,4.528,b+2.778,b+2.285);
  for(const s of both){
    const p=[x+s*1.098,b-.132,z+1.878];
    const k=shift(p,.189*s,1.04,.146),l=shift(p,-s*.062,1.991,.167);
    m.beam(p,k,.082,0x725139,5);
    m.beam(k,l,.077,0x593b22,5);
    m.beam(l,[x+s*.506,b+2.618,z+1.938],.068,0x66442c);
  }
  m.foliage(()=>{
    const leaf=(u,y,v,w,h,r)=>{
      const a=[u-w,y,v-.05],c=[u+w,y+h*.281,v+.018];
      const p=[u-w*.66,y+h,v+r*.91],q=[u+w*.515,y+h*.931,v+r];
      const col=tint(0xc3dba9,1+.097*soft(u));
      m.face(a,c,q,p,col,...vine);
      m.tri(a,[u,y-h*.41,v-.072],c,0x5c7937);
      m.tri(p,[u,y+h*1.106,v+r+.094],q,0x94a852);
    };
    for(const s of both)for(let j=0;j<14;j++){
      const v=z-1.871+j*.288;
      leaf(x+1.062*s,b+2.346+.114*soft(j),v,.355,.223,.514);
      leaf(x+.419*s,b+2.443+.152*soft(j+3),v,.566,.196,.711);
    }
    for(let j=0;j<8;j++){
      const u=x-1.314+j*.384;
      leaf(u,b+1.808+.199*soft(j+2),z+2.284,.352,.609,-.172);
      leaf(u,b+2.178+.083*soft(j),z+2.141,.329,.524,-.163);
      const l=[u,b+1.811,z+2.29];
      m.tri(l,shift(l,.107,.356,-.096),shift(l,-.184,.399,.094),0x51671e);
    }
    for(let j=0;j<17;j++){
      const a=x+1.108*soft(j*8),v=z+.283*soft(j+1)+j*.229-1.767;
      leaf(a,b+2.466+.109*soft(j),v,.473,.179,.718);
      if(j<11)leaf(a,b+1.855+.128*soft(j+8),z+2.146+.14*soft(j),.319,.741,-.156);
    }
    for(const s of both)for(let j=0;j<15;j++){
      const u=x+s*1.177+.131*soft(j),v=z+2.052+.241*soft(j+1);
      leaf(u,b+.348+.13*j,v,.257,.452,.189*soft(4*j));
    }
  });
}

// Rounded stones laid alternately left and right across a recessed band.
// At the gate the front course projects from the dark bedding mortar.
function riverStone(m,x,z,b,tilt,c){
  const mid=[x,b,z+.061],n=7;
  const rim=Array.from({length:n},(_,i)=>{
    const th=TAU*i/n,l=.115*cos(th),s=.063*sin(th);
    return [x+l*tilt*.541+s*.841,b+l*.841-s*.541*tilt,z];
  });
  for(let j=0;j<n;j++)m.tri(mid,rim[j],rim[(j+1)%n],tint(c,.94+.16*cos(TAU*j/n)));
}
function gardenWall(m,x,z,a,w,b,h,detail=false,bold=false){
  m.frame(x,z,a,()=>{
    const t=b+h;
    const u=b+.211,v=t-.226;
    if(!m.near){
      if(h<1){
        panel(m,0,0,w,b-.298,t,0xe2dfd6,pebble);
      }else casework(m,0,0,w,.302,b-.298,t,0xe2dfd6,pebble,0x91765d);
      return;
    }
    m.rect(0,0,w,.336,t);
    casework(m,0,0,w,.331,b-.403,u+.043,milk,stone,milk);
    casework(m,0,0,w,.182,u-.045,t-.065,0x736956,stone,0xaa9b83);
    const courses=max(1,Math.round(w/2.567));
    line(-w/2,w/2,courses,(l,r)=>{
      for(const s of both)panel(m,(l+r)*.5,s*.127,r-l,u,v,0xfbfffe,pebble);
    });
    m.box(0,0,w+.009,.379,v-.037,t,0xb6aa90);
    if(!detail)return;
    const courses2=max(1,Math.round(w/2.42));
    line(-w/2,w/2,courses2,(l,r)=>{
      for(const s of both){
        panel(m,(l+r)/2,s*.219,r-l,v+.027,t-.036,0x282a29,stone);
        panel(m,(l+r)/2,s*.238,r-l,v-.025,v+.023,0xebdcc9,stone);
      }

      for(let j=0;j<4;j++){
        const y=u+(v-u)*j/4;
        if(j>0)m.box((l+r)/2,0,r-l-.023,.318,y-.018,y+.016,0x534f45);
        if(!bold)continue;
        const n=Math.floor((r-l)/.172);
        for(let k=0;k<n;k++){
          const x=l+(k+.5)*(r-l)/n;
          riverStone(m,x,.149,y+(v-u)*.122,j%2?1:-1,tint(0xb4afa1,.98+.078*soft(j*17+k)));
        }
      }
    });
    m.box(0,0,w+.027,.443,t-.022,t+.039,0xeee1c8);
  });
}
function stoneGatepost(m,x,z,b,h,detail){
  const w=detail?.575:.531;
  m.rect(x,z,w,w,b+h+.048);
  casework(m,x,z,w,w,b-.203,b+h,milk,stone,milk);
  if(detail){
    for(const y of [.128,.276])m.box(x,z,w+.043,w+.043,b+h-y,b+h-y+.034,0xe7ddca);
    for(const s of both){
      m.box(x+s*(w*.5-.043),z+w/2,.034,.076,b+.026,b+h-.036,0xe3dace);
      m.box(x+w/2,z+s*(w*.5-.051),.067,.033,b+.021,b+h-.016,0xe7dac6);
    }
    m.box(x,z,w+.099,w+.094,b+h-.038,b+h+.047,0xcec1aa);
  }
}
function pickets(m,x,z,a,w,b,gate=false,col=0xede2c3){
  const n=Math.round(w/(gate?.128:.156)),h=gate?.994:.449;
  m.frame(x,z,a,()=>{
    m.rect(0,0,w,.095,b+h);
    for(const y of [b+.059,b+h-.157])m.box(0,0,w,.055,y,y+.058,col);
    for(let j=0;j<n;j++){
      const a=-w/2+(j+.5)*w/n,l=a-.039,r=a+.039,hi=b+h+(gate?.069*sin(PI*j/n):0);
      const q=[a,hi,.056],c=tint(col,1+.063*soft(j));
      m.face([l,b+.012,.046],[r,b+.012,.046],[r,hi-.072,.046],[l,hi-.072,.046],c);
      m.tri([l,hi-.072,.046],[r,hi-.072,.046],q,c);
      m.face([l,b+.014,.046],[l,b+.014,.012],[l,hi-.086,.012],[l,hi-.082,.046],tint(c,.692));
    }
    if(gate){
      m.box(0,0,w-.011,.042,b+.061,b+.542,tint(col,.93));
      for(const s of both)m.box(s*(w*.5-.037),0,.084,.118,b+.034,b+h+.033,col);
      m.beam([-w*.46,b+.526,-.035],[w*.461,b+h-.089,-.035],.054,col);
    }
  });
}
function homeFence(m,index){
  const top=1.248,gate=3.318,z=9.378,L=-9.862,R=10.181,P=gate-1.598,Q=gate+1.598;
  const part=(l,r,h,high=false)=>gardenWall(m,(l+r)/2,z,0,r-l,0,h,high&&index<2,high&&!index);
  part(L,P-.987,top,true);part(P-.987,P,.69);
  part(Q,Q+.957,.727);part(Q+.957,R,top-.033,index===1);
  if(!m.near){
    for(const x of [L,R])m.frame(x,.58,PI/2,()=>panel(m,0,0,17.481,-.082,1.093,0xe5dcc8,pebble));
    panel(m,.167,-8.245,19.898,-.079,1.084,0xdecfb2,pebble);
    return;
  }
  for(const x of [L,P-.987,Q+.957,R])stoneGatepost(m,x,z,0,top+.017,false);
  for(const x of [P,Q])stoneGatepost(m,x,z,0,1.373,index<2);
  const col=index===0?0x427559:0xe7ddcc;
  for(const s of both)pickets(m,gate+s*1.342,z-.761,-s*1.527,1.295,.097,true,col);
  gardenWall(m,R,.579,PI/2,17.483,0,1.092,index===0);
  gardenWall(m,L,4.009,PI/2,10.329,0,1.088,index===1);
  gardenWall(m,L,-6.044,PI/2,4.623,0,1.028);
  gardenWall(m,.168,-8.245,PI,19.896,0,1.081);
  for(const x of [L,R])stoneGatepost(m,x,-8.224,0,1.114,false);
  if(index===0){
    pickets(m,-3.867,7.373,0,8.172,.053);
    pickets(m,.336,6.412,PI/2,1.825,.075);
    pickets(m,-8.047,4.127,PI/2,6.476,.042);
    pickets(m,7.243,6.271,0,4.718,.04);
  }
}
function simpleFence(m,x,z,b,side){
  const gate=x+(side>0?2.146:-2.146),w=8.226;
  const L=x-w,R=x+w;
  const part=(a,c)=>gardenWall(m,(a+c)/2,z,0,c-a,b,.971);
  part(L,gate-1.343);part(gate+1.343,R);
  if(!m.near){
    for(const u of [L,R])m.frame(u,z-4.106,PI/2,()=>panel(m,0,0,7.931,b-.15,b+.847,0xcebaa9,pebble));
    return;
  }
  for(const p of [L,gate-1.343,gate+1.343,R])stoneGatepost(m,p,z,b,1.091,false);
  for(const p of [L,R])gardenWall(m,p,z-4.107,PI/2,7.931,b,.851);
}

// Orchard trees above the walled kitchen gardens, with uneven shrubs
// beside the rising path. Keep the stems when the broad leaves are hidden.
function hillside(m){
  const hedge=(x,z,b,k,w=.741,h=.614)=>{
    if(!m.near)return;
    const a=[x,b-.12,z],q=[x+.064*soft(k),b+h*.634,z+.129*soft(k+2)];
    m.beam(a,q,.059,0x695137,3);
    m.foliage(()=>{
      const rim=Array.from({length:6},(_,i)=>{
        const ang=TAU*i/6+k,t=w*(.931+.141*soft(i*3+k));
        return shift(q,cos(ang)*t,.19*h*soft(k+i),sin(ang)*t);
      });
      const p=shift(q,w*.155,h*.683,-w*.123);
      const hue=tint(0x60752a,.954+.179*soft(k));
      for(let j=0;j<6;j++){
        const L=rim[j],R=rim[(j+1)%6];
        m.tri(L,R,p,tint(hue,1.169+.152*soft(k+j+1)));
        m.tri(R,L,a,tint(hue,.897+.101*soft(k+j+6)));
      }
    });
  };
  for(const s of both){
    for(let j=0;j<9;j++){
      const z=10.511+j*1.043;
      hedge(22+s*(2.117+.167*soft(j)),z,-.291-j*.265,31*j+s,.594,.573+.1*soft(j+s));
    }
    for(let j=0;j<8;j++){
      const z=51.212+j*1.104;
      hedge(22+s*(2.348+.395*soft(j+2)),z,-3.641-j*.177,6*j+s,.782,.823+.17*soft(j+s));
    }
  }
  for(let j=0;j<10;j++){
    const u=-127+j*17.327,k=j*21;
    if(abs(u-22)<6)continue;
    crown(m,u,54.375+.94*soft(k),-4.174,4.781+.501*soft(k),1.864,k,0x5b7941,false,false);
    for(let i=0;i<3;i++)hedge(u-4+i*1.45,55.871+.313*soft(k+i),-4.379,k+i);
  }
  for(let j=0;j<9;j++){
    const u=-129+j*16.309;
    crown(m,u,22.793+.356*soft(j),u<-28?-3.111:-2.91,4.171+.64*soft(j+4),1.823,j*7,0x5f7943,false,false);
  }
  for(let j=0;j<8;j++)hedge(27.31+1.91*j,15.708+.296*soft(j),-1.672,j+5,.851,.752);
}

// Low stone garden paths between three strips of houses. The surface
// heights follow the ten metre local ground facets, including the lanes
// between the rows. Every riser has a real tread and a solid leading edge.
function lane(m,x,z,w,d,y,skin=slate,shade=0xf1e6cc){
  if(!m.near){
    if(w*d>15||x===22||d>2.68)pave(m,x,z,w,d,y,shade,skin);
    return;
  }
  const n=max(1,Math.round(w/3.252)),h=max(1,Math.round(d/2.4));
  m.tread(x,z,w,d,y);
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;
  line(l,r,n,(a,c,i)=>line(b,f,h,(u,v,j)=>{
    pave(m,(a+c)*.5,(u+v)*.5,c-a,v-u,y,tint(shade,1+.035*soft(i*11+j)),skin);
  }));
  for(const s of both)m.frame(x+s*w/2,z,-s*PI/2,()=>panel(m,0,0,d,y-.366,y,0xa5977f,stone));
  panel(m,x,f,w,y-.385,y,0xb1a288,stone);
}
function terraceSteps(m){
  const x=22,w=2.56;
  let z=7.376;
  const through=(end,h,cap=false)=>{
    lane(m,x,(end+z)*.5,w,end-z,h,grey,0xf7ecdb);
    if(cap&&m.near){
      for(const s of both)casework(m,x+s*(w*.5+.132),z*.5+end*.5,.243,end-z-.019,h-.316,h+.023,0xcfbc9d,stone,0xe2d0a9);
    }
    z=end;
  };
  through(10.07,.079);
  for(let j=1;j<=15;j++)through(10.07+j*.62,.079-j*.1575,true);
  through(22.386,-2.441);
  through(25.316,-2.594);
  through(28.083,-2.73);
  through(30.649,-2.865);
  through(43.307,-2.992);
  through(47.583,-3.116);
  through(49.972,-3.224);
  for(let j=0;j<10;j++)through(51+j*1.002,-3.38-j*.16,true);
  through(79.351,-4.888);
  // Leave a continuous shoulder before the OSM road.
  const cross=(l,r,z,w,y,skin)=>lane(m,(l+r)/2,z,r-l,w,y,skin);
  const split=(l,r,z,w,y,skin)=>{
    cross(l,x-1.28,z,w,y,skin);
    cross(x+1.28,r,z,w,y,skin);
  };
  cross(-15.116,73.546,6.321,2.11,.079,grey);
  split(-139.528,56.317,76.091,2.203,-4.888,slate);
  split(-24.3,57.06,44.372,1.993,-3.116,slate);
  cross(-139.888,-24.3,44.372,1.993,-3.154,slate);
  cross(-14.306,70.325,-6.361,2.038,.081,slate);
  for(const u of [-7.31,2.318,13.639,22,32.318,45.769,62.318])
    lane(m,u,-.038,1.846,10.608,.076,slate);
}

// Leave the soil when the deciduous leaves go. The fine beds add folded
// leaf shapes in groups, with openings where a narrow path crosses the row.
function plantBed(m,x,z,w,d,b,k,level=1){
  if(!m.near){
    pave(m,x,z,w,d,b+.053,0x7d6738,sand);
    m.foliage(()=>pave(m,x,z,w,d,b+.239,0xd2dba4,furrow));
    return;
  }
  const n=max(1,Math.round(w/(level===2?.62:1.343)));
  const courses=max(1,Math.round(w/4.738));
  const color=tint(0x947044,.941+.087*soft(k));
  const top=b+.052;
  casework(m,x,z,w,d,b-.179,top,0x836241,sand);
  line(x-w/2,x+w/2,courses,(l,r)=>pave(m,(l+r)/2,z,r-l,d,top,color,sand));
  if(level>0)line(x-w/2,x+w/2,n,(l,r)=>{
    const q=.2*(r-l);
    const A=[l+q,top+.012,z+d*.5],B=[r-q,top+.012,z+d*.5];
    const C=[r-q,top+.012,z-d*.5],D=[l+q,top+.012,z-d*.5];
    const E=lift(mix(A,B,.5),.056),F=lift(mix(D,C,.5),.056);
    m.face(A,E,F,D,0x624a2c);
    m.face(E,B,C,F,0x805c37);
  });
  m.foliage(()=>{
    casework(m,x,z,w,d,top,top+.109,0x8f7a49,furrow);
    const field=tint(0xeeeab8,.994+.113*soft(k+8));
    line(x-w/2,x+w/2,courses,(l,r)=>pave(m,(l+r)/2,z,r-l,d,top+.109,field,furrow));
    if(!level)return;
    if(level===1){
      line(x-w/2,x+w/2,n,(l,r,i)=>{
        const A=[l+.054,top+.099,z+d*.493];
        const B=[r-.111,top+.099,z+d*.493];
        const p=lift(mix(A,B,.487),.155+.053*soft(i+k));
        const uv=sheet(garden,5,101,79,154);
        const rear=t=>shift(t,.03,.027,-d*.973);
        m.face(A,p,rear(p),rear(A),field,...uv);
        m.face(p,B,rear(B),rear(p),tint(field,.82),...uv);
        m.tri(A,p,B,0x627c34);
      });
      return;
    }
    const reps=max(1,Math.floor(d/.693));
    line(x-w/2,x+w/2,n,(l,r,i)=>line(z-d/2,z+d/2,reps,(a,c,j)=>{
      const id=k*.339+i*19+j*1.64,h=.121+.033*soft(id),y=top+.111;
      const center=[(l+r)/2+.053*soft(id+.6),y+h*.41,(a+c)/2+.052*soft(id+2)];
      for(let s=0;s<4;s++){
        const angle=PI*.5*s+id*.369,cs=cos(angle),sn=sin(angle);
        const p=shift(center,cs*.237,h*(1+.385*soft(id+s)),sn*.237);
        const A=shift(p,-sn*.12,-.073,cs*.12),B=shift(p,sn*.12,-.047,-cs*.12);
        const tip=shift(p,cs*.082,-.043,sn*.071);
        const hue=tint(0x71923d,.83+.286*sin(id+s));
        m.tri(center,A,p,tint(hue,1.214));
        m.tri(center,p,B,hue);
        m.tri(A,p,tip,tint(hue,1.163));
        m.tri(B,tip,p,tint(hue,.87));
      }
    }));
  });
}

function yard(m,index){
  const gate=3.318;
  homeFence(m,index);
  lane(m,gate,8.626,1.999,3.988,.083);
  if(m.near){
    // Join the open gate to the porch and give the bicycle its own space.
    const cx=index?2.425:2.617;
    lane(m,cx,6.112,3.468,1.039,.076);
    lane(m,5.721,4.447,2.396,2.292,.083,slate);
    lane(m,5.527,6.113,2.348,1.029,.081);
    plantBed(m,-3.985,5.269,7.426,3.758,0,index+10,index?1:2);
    plantBed(m,8.154,3.953,2.472,3.85,0,index+11);
    if(!index){
      pushBike(m,5.526,3.881,.083,-.155);
      peppers(m,-3.682,3.433,2.64,2);
      peppers(m,-1.481,3.484,2.69,4);
      dryingLine(m);
    }
    if(index!==1)trellis(m,-6.874,3.516,0);
  }
  if(!m.near)plantBed(m,-3.985,5.269,7.426,3.758,0,index+10);
  crown(m,8.622,-1.919,0,5.013-.2*index,1.579,index+16,0x60823a);
  crown(m,index?-4.571:8.758,7.58,0,3.611+.2*index,1.28,index+13,0x819132);
}

function treeRows(m,axes){
  for(let j=0;j<17;j++){
    const x=-16+j*5.514,k=j*7;
    crown(m,x,-30.944+1.455*soft(k),-.14,7.54+.729*soft(k+2),2.697,k+5,j%3?0x5d7136:0x294a31,j%3===0,m.near&&!(j%2));
  }
  for(let j=0;j<21;j++){
    const x=-21+j*4.447,k=j*.647;
    crown(m,x,-34.744+1.234*soft(k),.239,8.657+.464*soft(j),3.334,k+23,j%4?0x374e32:0x4b6b35,j%4===0,false);
  }
  for(const [x,z,y]of[[-13.42,3.376,0],[5.237,3.937,0],[16.427,3.806,0],[29.1,3.754,0],[48.237,3.443,0],[66.21,3.993,0],
    [-17.3,21.39,-2.729],[9.44,20.64,-2.603],[34.725,22.541,-2.683],[57.32,20.45,-2.478],
    [-36.279,49.168,-3.427],[3.182,49.744,-3.438],[39.118,49.869,-3.451]]){
    crown(m,x,z,y-.039,4.537+.724*soft(x),1.712,x*.725,0x719136,false,m.near);
  }
  for(let j=0;j<21;j++){
    const x=-136+j*9.353;
    if(abs(x-22)<2.32)continue;
    for(const [z,y] of [[46.774,-3.443],[78.609,-5.012]]){
      const lateral=soft(j+(z>50?2:0));
      let u=x+.682*lateral;
      for(const gate of axes[z>50?1:0])if(abs(u-gate)<2.29)u=gate+(u<gate?-2.386:2.386);
      crown(m,u,z+.317*soft(j+1),y,3.539+.582*lateral,1.224-.132*lateral,j*11,0x6f843e,j%4===1,false);
    }
  }
}

export function chilboHomes(m){
  for(let i=0;i<3;i++)m.frame(-1+30*i,-18,0,()=>{
    seaVilla(m,i);
    yard(m,i);
  });
  // The household count is documented. Individual locations and the
  // terraces are estimates within the western residential patch.
  const axes=[[],[]];
  const middle=[-131,-111,-91,-71,-51,-31,-11,8,44],lower=[-130,-109,-87,-66,-44,-21,1,43];
  for(const [j,row]of [middle,lower].entries())for(const [i,x]of row.entries()){
    const z=j?64.941+.791*soft(i):i<2?28.354+i:33.074+.706*soft(i);
    const b=j?-4.97:-3.07;
    const style=(i+j)%4===1?2:(i+j)%2;
    lowerHouse(m,i+10*j,x,z,b,style);
    simpleFence(m,x,z+7.777,b,style);
    const center=x+(style?2.146:-2.146);
    axes[j].push(center);
    if(j)lane(m,center,(z+6.713+74.989)/2,1.812,74.989-z-6.713,-4.899);
    const side=style?-1:1;
    plantBed(m,x+3.955*side,z+5.673,5.011,2.927,b,i+7,i%3===1?1:0);
  }
  for(const [x,w]of[[-11.799,5.651],[-2.412,7.312],[8.067,8.498],[17.61,5.419],
    [26.997,6.905],[39.274,10.691],[53.874,13.769],[66.966,6.395]])
    plantBed(m,x,-.068,w,9.518,0,x,x<0?2:1);
  plantBed(m,18.433,34.832,3.278,9.413,-3.07,46);
  plantBed(m,29.887,34.935,10.311,9.144,-3.07,48);
  plantBed(m,15.717,68.154,8.406,11.583,-4.97,49);
  plantBed(m,28.933,68.197,8.628,11.774,-4.97,52);
  for(const [x,z,y,id]of[[11.178,65.346,-4.97,12],[27.663,61.376,-4.953,17],
    [33.829,71.048,-4.968,4],[29.137,28.645,-3.029,6]])
    crown(m,x,z,y,4.837+.481*soft(id),1.546,id,0x6e8744,false,m.near);
  terraceSteps(m);
  treeRows(m,axes);
  hillside(m);
}
