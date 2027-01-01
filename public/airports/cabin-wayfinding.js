// Fixed cabin fittings. All faces go into the same baked interior as the
// seats. In particular a parked plane need not load the in-flight atlas.
const graphite=0x192c40, silver=0xc6d4de, mint=0x8fffd2;
const up=[0,1,0], down=[0,-1,0];

// The light lenses and adjustable air vents sit flush with the passenger
// service panel. Only their downward faces are exposed to the cabin.
export function servicePanel(k,side,z,seats) {
  k.box(side*1.3,1.535,z,.3,.022,.44,0xb3bac0,'t');
  for(const x of seats) {
    const c=side*Math.min(1.42,Math.max(1.18,1.3+(x-1.02)*.24));
    function inset(d,y,r,color,gain) {
      const a=z+d-r,b=z+d+r;
      k.face([c-r,y,a],[c+r,y,a],[c+r,y,b],[c-r,y,b],color,down,gain);
    }
    inset(-.13,1.532,.022,0xfff1cc,2.1);
    inset(.02,1.532,.027,0x737e88);
    inset(.02,1.529,.017,graphite);
  }
}

// Each row number is legible from both ends of the aisle, including while
// boarding. The existing letter labels sit underneath in flight. Coordinates
// below are in the sign's local plane, with v increasing towards the floor.
// A continuous vertical bar uses a single face instead of two half bars.
const digits=['aRdL','R','abdeg','aRdg','Rfg','acdfg','acdLg','aR','aRdLg','aRdfg'];
const strokes={
  a:[.45,0,4.55,1.15], b:[3.85,.45,5,4.5], c:[3.85,4.5,5,8.55],
  d:[.45,7.85,4.55,9], e:[0,4.5,1.15,8.55], f:[0,.45,1.15,4.5],
  g:[.45,3.925,4.55,5.075], L:[0,.45,1.15,8.55], R:[3.85,.45,5,8.55]
};
export function rowMarker(k,side,z,row,section) {
  const text=String(row);
  const edge=section==='first'?0xffcf7b:section==='business'?0x9bc9ee:mint;
  for(const toward of [-1,1]) {
    const normal=[0,0,toward];
    // Outer ends tuck into the curved luggage bin. The inner ends stay
    // outside the walkway even in the wider premium cabins.
    // Both the gate and the flying cabin reflect the longitudinal axis.
    const at=(u,v,depth)=>[side*.657-u*toward,1.873-v,z+toward*depth];
    function rect(x,y,w,h,depth,color,gain=1) {
      k.face(at(x,y,depth),at(x+w,y,depth),at(x+w,y+h,depth),at(x,y+h,depth),color,normal,gain);
    }
    rect(-.12,-.018,.24,.132,.003,graphite);
    rect(-.12,.104,.24,.01,.005,edge,1.9);
    for(let i=0;i<text.length;i++) {
      const left=(i-(text.length-1)/2)*.071-.025;
      for(const segment of digits[text[i]]) {
        const [x,y,r,b]=strokes[segment];
        rect(left+x*.01,y*.01,(r-x)*.01,(b-y)*.01,.006,0xfff8e9,2.4);
      }
    }
  }
}

// The parked jet has one open door. The rear-facing side of each monitor
// points down the aisle, then the little sign above the door marks the
// turn onto the bridge. Cabin +x is left when looking towards the nose.
export function bridgeSign(k,z,door=false) {
  const scale=door?.46:1, depth=z+(door?.026:.04);
  const at=(u,v,d)=>[-u*scale,(door?2.06:2)+v*scale,depth+d];
  function stroke(x,y,r,b,width=.027) {
    const dx=r-x,dy=b-y,f=width/2/Math.hypot(dx,dy);
    const p=(u,v,s)=>at(u+s*dy*f,v-s*dx*f,.002);
    k.face(p(x,y,1),p(r,b,1),p(r,b,-1),p(x,y,-1),0xf6fff9,[0,0,1],3);
  }
  const corner=(x,y)=>at(x*.438,y*.111,0);
  k.face(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),0x087354,[0,0,1],2.5);
  // E X I T
  stroke(-.177,-.073,-.177,.073);
  for(const y of [-.06,0,.06])stroke(-.165,y,-.088,y);
  stroke(-.056,-.067,.018,.067);
  stroke(-.056,.067,.018,-.067);
  stroke(.065,-.073,.065,.073);
  stroke(.106,.06,.212,.06);
  stroke(.159,.047,.159,-.073);
  for(const x of [-.31,.31]) {
    const point=(u,v)=>door?[x-v,u]:[x+u,v];
    stroke(...point(0,-.078),...point(0,.065));
    for(const s of [-1,1])stroke(...point(.061*s,.009),...point(-.008*s,.078));
  }
}

// At the gate a departure display covers this side. During flight the
// video faces seated passengers and the ventilation slots face the front.
export function monitorBack(k,z) {
  const back=z-.037;
  for(const side of [-1,1]) {
    const x=side*.375;
    for(let i=0;i<4;i++) {
      const y=1.975+i*.023;
      k.face([x-.106,y,back],[x+.106,y,back],[x+.106,y+.01,back],[x-.106,y+.01,back],0x394452,[0,0,-1]);
    }
  }
  k.face([.42,1.902,back],[.464,1.902,back],[.464,1.912,back],[.42,1.912,back],mint,[0,0,-1],2);
}

export function floorGuides(k,exits) {
  function lane(x0,x1,a,b,color,gain) {
    k.face([x0,.006,a],[x1,.006,a],[x1,.006,b],[x0,.006,b],color,up,gain);
  }
  for(const side of [-1,1]) {
    let previous=.62;
    for(const z of exits) {
      // Break the runner at each cross aisle and take it to the door.
      lane(side*.315,side*.337,previous,z-.24,silver,2);
      for(const edge of [z-.24,z+.215])
        lane(side*.315,side*1.52,edge,edge+.025,mint,3);
      previous=z+.24;
    }
    lane(side*.315,side*.337,previous,28,silver,2);
  }
}
