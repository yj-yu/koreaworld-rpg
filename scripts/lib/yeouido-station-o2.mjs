// 83 Uisadang-daero. The floor plates are capsules with different
// radii at the office and plant levels. Follow the actual rounded lot
// for all 23 occupied floors, including both slightly unequal ends.
import {office,offset} from './yeouido-station-lobby.mjs';
import {blueAtlas} from './yeouido-station-glazing.mjs';

const silver=0xdae3e9,edge=0x435469,slate=0x555263;
const deck=0x588376,core=0x344354,blue=0x396499;
const cx=-.735,cz=-.94;
const top=120;

function glass(k){
  const outline=offset(k.outline,-.174);
  const podium=15.48;
  const sides=k.tier(outline,6.88,top,0x6d7d78);
  // Carry the same reflection across the curves and the flat glass.
  // Only the ends of the two long runs snap to whole panel joints.
  // Splitting at each short arc segment would stretch the outer panes.
  for(const [start,flat,end] of [[0,9,25],[25,33,sides.length]]){
    const cuts=[start,flat,flat+1,end];
    const lengths=cuts.slice(1).map((b,i)=>
      sides.slice(cuts[i],b).reduce((total,w)=>total+w.length,0));
    const span=lengths.reduce((t,l)=>t+l,0);
    const marks=bays=>[0,Math.round(lengths[0]*bays/span),
      bays-Math.round(lengths[2]*bays/span),bays];
    const blue=marks(42),grey=marks(28);
    for(let j=0;j<3;j++){
      const at=(marks,t)=>marks[j]+(marks[j+1]-marks[j])*t;
      let l=0;
      for(const w of sides.slice(cuts[j],cuts[j+1])){
        const r=l+w.length/lengths[j];
        w.surface(0,w.length,6.88,podium,0,
          k.uv('smoked',at(grey,l)/28,at(grey,r)/28));
        w.surface(0,w.length,podium,top,0,
          k.uv('cobalt',at(blue,l)/42,at(blue,r)/42));
        // Both the metal and its texture run through the same seam.
        // Leave a clear lane behind the building by staying inside the lip.
        if(j===1)k.detail(()=>{
          const upper=blue[j+1]-blue[j],lower=grey[j+1]-grey[j];
          for(let i=1;i<upper;i++){
            const x=(i+.05)*w.length/upper;
            w.surface(x-.022,x+.022,podium+.05,top,.018,0x203658);
          }
          for(let i=1;i<lower;i++){
            const x=(i+.5/9)*w.length/lower;
            w.surface(x-.035,x+.035,7.15,podium,.061,0x333343);
            w.end(x-.035,7.15,podium,.006,.061,edge);
          }
        });
        l=r;
      }
    }
  }

  // Silver nosings follow the full sweep of the glass. The lower levels
  // have much deeper charcoal spandrels and recessed smoked panes.
  const outer=offset(outline,.145),lip=k.sides(outer);
  function course(y,Y,color,lit=false){
    for(const [i,w] of lip.entries()){
      const n=(i+1)%outline.length;
      const at=(path,j,h=y)=>[path[j][0],h,path[j][1]];
      w.surface(0,w.length,y,Y,0,color);
      if(lit){
        w.surface(0,w.length,y+.08,y+.137,.007,k.uv('liner'));
        // Close the outer lip against the edge of the roof deck.
        k.face([at(outline,i,Y),at(outline,n,Y),at(outer,n,Y),at(outer,i,Y)],silver);
      }
      k.detail(()=>k.face([at(outer,i),at(outer,n),at(outline,n),at(outline,i)],edge));
    }
  }
  for(const y of [6.93,11.14,15.29]){
    course(y-.889,y+.331,slate);
    for(const w of lip)w.surface(0,w.length,y+.239,y+.331,.014,0xaba9b5);
  }
  for(let i=1;i<=20;i++){
    const y=podium+(top-podium)*i/20;
    course(y-.317,y,silver,i===20);
  }
  const street=sides[9];
  k.nameplate(street,street.length*.26,podium-.86,.249,.69,'오투타워');
  // Thicker frames at the transfer floor divide the street entrance
  // from the dark tenant bays. Keep the central canopy opening clear.
  for(let i=-5;i<=5;i++){
    if(Math.abs(i)<3)continue;
    const u=street.length/2+i*2.996;
    const y=k.grade(street.p(u,0,.26));
    street.extrusion(u-.13,u+.13,y-.35,6.97,.02,.426,slate,edge);
    street.surface(u-.05,u+.05,y+.32,6.56,.437,0xabb3bc);
  }
  // Complete the transition from the shop header to the smoked glass.
  for(const w of k.sides(k.outline))
    w.surface(0,w.length,6.177,7.197,.061,slate);
}

function oval(){
  const r=6.56,d=8.47;
  const points=[];
  for(const end of [-1,1])for(let i=0;i<=16;i++){
    const a=i*Math.PI/16;
    points.push([cx+end*r*Math.cos(a),cz+end*(d+r*Math.sin(a))]);
  }
  return points;
}

function crown(k,h){
  // The rounded mechanical storey sits within an open perimeter screen.
  // The visible green deck projects above the louvres at its centre.
  const base=132.67;
  const plan=oval(),walls=k.tier(plan,top,base,deck);
  for(const w of walls){
    const l=w.length,n=Math.max(1,Math.round(l/1.7));
    w.surface(0,l,top,base,0,core);
    w.surface(.04,l-.04,top+.78,base-1.12,.018,k.uv('vent',0,Math.min(1,l/11)));
    w.surface(0,l,base-.96,base-.17,.038,0x839299);
    for(let j=0;j<n;j++){
      const s=l*j/n;
      w.surface(s,s+.126,top+.35,base,.063,silver);
    }
    k.detail(()=>{
      // The cap starts on the same oval as the green deck.
      w.extrusion(0,l,base-.19,base,0,.14,edge,silver);
      w.surface(0,l,base-.45,base-.365,.058,k.uv('liner'));
    });
  }
  const pad=k.helipad(cx,cz,12.64,12.64,base,h,0x76998a,{turn:true});
  k.volume(k.rect(...pad.slice(0,4)),base,h,0);

  const edgeRing=offset(k.outline,-.44);
  for(const [i,w] of k.sides(edgeRing).entries()){
    const l=w.length;
    k.edge(w,0,l,top,.86);
    // A taller slatted rim is visible around both rounded ends. Leave
    // gaps along the long service paths either side of the oval.
    if(i===9||i===33){
      for(let j=0;j<=8;j++){
        const s=.3+(l-.6)*j/8;
        w.extrusion(s-.081,s+.081,top+.78,top+2.94,-.18,.002,edge,silver);
        // Close the faces seen from the service path between the rails.
        w.surface(s+.081,s-.081,top+.86,top+2.7,-.18,edge);
      }
      w.extrusion(0,l,top+2.7,top+2.98,-.2,.046,edge,silver);
      w.surface(l,0,top+2.7,top+2.98,-.2,edge);
      continue;
    }
    // The frame above the mechanical screen is open to the sky.
    // Leave it open from the rooftop too, without office lighting.
    w.surface(0,l,top+.86,top+1.49,-.075,k.uv('vent',0,.28,1,.59));
    w.surface(l,0,top+.86,top+1.49,-.095,edge);
    w.surface(0,.114,top+.79,top+3.24,.022,silver);
    w.surface(.114,0,top+.79,top+3.24,-.124,edge);
    w.surface(0,l,top+3,top+3.22,.028,silver);
    w.surface(l,0,top+3,top+3.22,-.132,edge);
    k.detail(()=>{
      w.end(.114,top+.86,top+3.22,.022,-.124,edge);
      w.cap(0,l,top+3.22,-.132,.028,silver);
      w.cap(0,l,top+3,.028,-.132,edge);
    });
  }
  for(const end of [-1,1]){
    const z=cz+end*19.29;
    k.plant(cx-1.97,z,6.24,3.84,top,2.34);
    k.volume(k.rect(cx-5.09,cx+1.15,z-1.92,z+1.92),top,top+2.404);
    k.shed([cx+2.16,cx+5.41,z-2.15,z+2.15],top,top+3.4);
    for(const a of [-1,1]){
      const x=cx+a*8.76;
      const [lo,hi]=[cz+end*8,cz+end*16.82].sort((a,b)=>a-b);
      k.box([x-.46,x+.46,lo,hi],top,top+.77,edge,0xaab6bc);
      k.detail(()=>{
        for(let p=lo+.42;p<hi;p+=1.32)k.block(x-.51,x+.51,p-.08,p+.08,top+.77,top+.843,edge);
      });
    }
  }
}

export function o2Tower(site){
  const k=office(site,6.92,blueAtlas);
  k.entrance(k.sides(k.outline)[9],'83','오투타워',slate,silver);
  glass(k);
  crown(k,site.h);

  // Five nested spans preserve the rounded silhouette from the avenue
  // when the landmark mesh and the streamed parcel are both unloaded.
  for(const [x,z] of [[11.93,15.48],[10.9,20.4],[8.82,23.26],[6.57,25.1],[3.71,26.72]])
    k.proxy([cx-x,cx+x,cz-z,cz+z],6.5,top,blue);
  for(const [x,z] of [[6.47,10.58],[4.93,14.11]])
    k.proxy([cx-x,cx+x,cz-z,cz+z],top,132.67,core);
  k.proxy([cx-6.32,cx+6.32,cz-6.32,cz+6.32],132.67,site.h,deck);
  return k.finish([cx,cz]);
}
