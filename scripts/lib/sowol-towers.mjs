// Step the long white stone building back at the mechanical floors.
// A narrow glazed seam runs all the way up the centre of the stair.
import { grid } from './saemunan-glass.mjs';
import { gatewayCrown,stationDeck,houseDeck,centreRoof } from './sowol-roofs.mjs';

const {max,min,round}=Math;
const stone=0xd4d1c6,ivory=0xe2dfd4,pewter=0x848e91,greige=0xb4aea5;
const blue=0x556f86,ink=0x233545,steel=0x506071,terra=0xb97b60;
const tile=0xb18e7d,clay=0x966654;

function skirt(k,ring,y,Y,n,color,ends){
  for(const [i,w] of k.tier(ring,y,Y,greige).entries()){
    const {length:l,surface,extrusion:rib}=w;
    if(l<.52){surface(0,l,y,Y,0,color);continue;}
    grid(k,w,0,l,y,Y,n,max(1,round(l/1.71)),i,.006,ends&&i%4===2);
    rib(-.027,l+.027,Y-.33,Y,-.059,.19,color,ivory);
    if(l>1.36)surface(0,l,Y-.57,Y-.48,.027,steel);
    for(let j=1;j<n;j++){
      const h=y+(Y-y)*j/n;
      surface(0,l,h-.21,h+.22,.023,color);
    }
  }
}

const points=(x,z,plan)=>plan.map(([u,v])=>[+(x+u).toFixed(3),+(z+v).toFixed(3)]);

function shoulders(span){
  // Broad stepped wings on the two diagonals. The joint in the
  // north elevation is left in the same place at every setback.
  const positive=[
    [3.06,-15.26],[5.41,-12.99],[6.89,-12.99],
    [9.18,-10.7],[10.58,-10.7],[span-1.13,.97],[span,2.24],
    [span,7.07],[span-2.14,9.21],[span-5.67,9.21],
    [span-7.61,11.15],[4.74,11.15],[3.38,9.79],
  ];
  return points(-3.49,0,[...positive,...positive.toReversed().map(([u,v])=>[-u,v])]);
}

function gatewayWall(k,ring,y,Y,rows){
  for(const [i,w] of k.tier(ring,y,Y,greige).entries()){
    const {length:l,surface,extrusion:rib}=w;
    const north=i===ring.length-1,back=i===ring.length/2-1;
    if(north||back||l<1.71){
      surface(0,l,y,Y,0,stone);
      if(north||back){
        const a=l/2;
        rib(a-.49,a+.49,y,Y,-.047,.068,steel);
        grid(k,w,a-.32,a+.32,y,Y,rows,1,0,.08);
        for(const d of [-1,1]){
          const t=a+d*1.99;
          for(let j=0;j<rows;j++){
            const h=y+(j+.65)*(Y-y)/rows;
            surface(t-.31,t+.31,h-.17,h+.17,.026,ink);
          }
        }
      }
    }else{
      const end=l<4.61&&(i<5||i>ring.length-7);
      grid(k,w,0,l,y,Y,rows,max(1,round(l/1.61)),i,.008,end);
      if(l>6.11){
        for(const t of [.56,l-.56])rib(t-.35,t+.35,y,Y,-.051,.127,stone);
      }
    }
    // Seal every bed joint around the corner. Cills on the lower
    // and upper edge of a strip of windows have different depths.
    for(let j=0;j<rows;j++){
      const a=y+(Y-y)*j/rows,b=y+(Y-y)*(j+1)/rows;
      if(!north&&!back){
        surface(0,l,a+.22,a+.32,.034,pewter);
        surface(0,l,b-.58,b-.46,.035,greige);
      }else for(const u of [0,l/2+.51])surface(u,u+l/2-.51,a+.31,a+.37,.034,pewter);
    }
    rib(-.032,l+.032,Y-.23,Y,-.097,.162,ivory);
    surface(0,l,Y-.78,Y-.59,.048,steel);
  }
}

export function gateway(k,lot){
  const {base,roof}=k.site;
  const low=19.61,high=73.41,shoulder=87.92;
  skirt(k,lot,base,low,3,stone,true);
  const full=shoulders(24.8),upper=shoulders(16.17);
  const top=points(-3.49,0,[[3.06,-15.26],[5.41,-12.99],[6.89,-12.99],
    [10.38,-9.5],[12.03,-6.37],[12.03,2.45],[10.42,5.36],
    [7.01,7.36],[3.14,7.36],[2.06,8.29],[-2.06,8.29],[-3.14,7.36],
    [-7.01,7.36],[-10.42,5.36],[-12.03,2.45],[-12.03,-6.37],
    [-10.38,-9.5],[-6.89,-12.99],[-5.41,-12.99],[-3.06,-15.26]]);
  gatewayWall(k,full,low,high,14);
  gatewayWall(k,upper,high,shoulder,4);
  gatewayWall(k,top,shoulder,roof,1);
  k.proxy([-26.6,19.7,-4.05,10.61],base,high,stone);
  k.proxy([-16.71,9.71,-12.44,-4.05],base,roof,greige);
  k.proxy([-18.84,11.9,-4.05,8.61],high,shoulder,stone);
  k.proxy([-14.15,7.15,-4.05,5.93],shoulder,roof,ivory);
  gatewayCrown(k,top);
}

export function station(k,lot){
  const {base,roof}=k.site;
  const low=base+4.62;
  skirt(k,lot,base,low,1,blue,false);
  // The long face rounds the corner above a curved retail apron.
  // Keep the angled office seam at the west end of the lobby.
  const plan=[[-17.87,-13.73],[25.68,-13.73],[25.68,3.93],
    [12.44,3.93],[11.67,4.52],[-10.81,4.52],[-13.83,4.33],
    [-15.7,3.64],[-16.99,2.39],[-17.87,.67]];
  const top=roof-2.68;
  const glass=k.tier(plan,low,roof,greige);
  for(const [i,w] of glass.entries()){
    const {length:l,extrusion:rib,surface}=w;
    const n=max(1,round(l/1.63));
    grid(k,w,0,l,low,top,19,n,i+1,0);
    // Alternate broad mirror bands with slim stone string courses.
    for(let j=0;j<19;j++){
      const h=low+(top-low)*(j+1)/19;
      rib(-.03,l+.03,h-.18,h+.084,-.046,.145,ivory);
      surface(0,l,h-.37,h-.22,.03,pewter);
    }
    const corner=i===1||i===9;
    for(let a=0;a<n;a+=corner?1:3){
      const t=l*a/n;
      const half=corner?.079:.043;
      rib(t-half,t+half,low,top,-.022,.088,blue);
    }
    if(corner)for(const a of [.81,l-.81]){
      rib(a-.42,a+.42,low,top,-.03,.192,greige);
      surface(a-.18,a+.18,low,top,.204,ivory);
    }
    surface(0,l,top,roof,.004,steel);
    if(l>.85)surface(.2,l-.2,top+.29,roof-.48,.026,k.uv('vent'));
    rib(-.056,l+.056,roof-.34,roof,-.12,.26,ivory);
  }
  k.proxy([-17.4,25.36,-13.62,3.91],base,roof,blue);
  k.proxy([-14.52,31.71,3.91,8.54],base,low,pewter);
  stationDeck(k,plan);
}

export function apartments(k,lot){
  const {base,roof,wing}=k.site;
  const west=wing==='W';
  const low=base+6.56;
  skirt(k,lot,base,low,2,greige,true);
  const path=west?
    [[-18.96,-19.22],[9.51,-19.22],[9.51,-13.46],[10.11,-12.91],
      [10.11,-2.24],[7.91,-2.24],[7.91,1.63],[5.23,1.63],
      [5.23,8.05],[-9.4,8.05],[-9.4,6.82],[-18.96,6.82]]:
    [[-9.57,.22],[-3.34,.22],[-3.34,-8.63],[12.06,-8.63],
      [12.06,-7.89],[19.41,-7.89],[19.41,15.31],
      [13.09,15.31],[13.09,14.66],[1.06,14.66],[1.06,15.44],[-9.57,15.44]];
  for(const [i,w] of k.tier(path,low,roof,0xb4afa3).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const red=west?i===0||i===11||i===8:i===8||i===5||i===2;
    if(l<1.57){
      surface(0,l,low,roof,0,stone);
      continue;
    }
    const width=red?2.12:1.68;
    const n=max(1,round(l/width));
    // Narrow end walls look toward the neighbouring wing. The
    // external faces have pairs of windows between full-height piers.
    const short=l<6;
    grid(k,w,0,l,low,roof,33,n,i+3,.014,red||short);
    if(!short){
      const count=max(1,round(n/(red?1:2)));
      for(let j=0;j<count;j++){
        const t=l*j/count,stonework=j===0||!red&&j%2===1;
        const a=j===0?.31:red?.17:.28;
        rib(t-a,t+a,low,roof,-.054,.224,stonework?stone:terra);
        if(a>.24)surface(t-.094,t+.094,low,roof,.243,steel);
      }
    }
    if(l>10.5){
      // Narrow pearl uprights and end glazing frame the salmon bays.
      const a=(west?i===0:i===8)?l-4.68:.82;
      const b=a+3.71;
      grid(k,w,a,b,low,roof,33,3,12,.258,false);
      for(const t of [a,b])rib(t-.46,t+.46,low,roof,-.04,.46,ivory);
      for(const t of [a+.66,a+3.05])rib(t-.055,t+.055,low,roof,.182,.333,steel);
      for(let j=0;j<33;j++){
        const h=low+j*(roof-low)/33;
        surface(a,b,h,h+.32,.273,pewter);
      }
    }
    const dy=(roof-low)/33;
    for(let j=0;j<33;j++){
      const y=low+j*dy;
      const thick=j===0||j===16||j>=31;
      if(thick)rib(0,l,y,y+.39,-.05,.253,j===16?tile:ivory);
      else surface(0,l,y+.02,y+.18,.026,red?clay:stone);
      if(!red)surface(0,l,y+dy-.38,y+dy-.28,.033,ivory);
    }
    rib(-.025,l+.025,roof-.41,roof,-.087,.34,stone,ivory);
    if(l>3.2)surface(.17,l-.17,roof-1.78,roof-.67,.046,k.uv('vent'));
  }
  k.proxy(west?[-18.6,8.92,-18.96,2.39]:[-3.28,19.36,-7.83,14.55],base,roof,west?terra:tile);
  k.proxy(west?[-15.61,4.94,2.39,7.52]:[-9.5,-3.28,.22,15.19],base,roof,greige);
  houseDeck(k,path,west);
}

// Stone voussoirs follow the head of each arch. A rectangular window
// below continues into the curved transom without a hole in the wall.
function arch(k,w,m,y,head,r){
  const {surface,extrusion:rib,p}=w;
  const a=m-r,b=m+r,dy=head-y;
  for(let i=0;i<4;i++){
    const u=a+i*r/2;
    surface(u,u+r/2,y,head,.09,i%2?0x40566f:0x3b536a);
  }
  for(const t of [a,b]){
    rib(t-.18,t+.18,y,head,.02,.246,greige);
    surface(t-.074,t+.074,y,head,.264,ink);
  }
  for(const h of [y+dy*.44,y+dy*.92])rib(a,b,h-.06,h+.06,.047,.21,ink);
  const point=(t,R,d)=>p(m+Math.cos(t)*R,head+Math.sin(t)*R,d);
  const n=16;
  for(let i=0;i<n;i++){
    const left=Math.PI*(1-i/n),right=left-Math.PI/n;
    const quad=(lo,hi,z,Z,color)=>k.face([
      point(left,lo,z),point(left,hi,Z),point(right,hi,Z),point(right,lo,z),
    ],color);
    k.face([p(m,head,.087),point(left,r,.087),point(right,r,.087)],i%5?0x425671:0x4d5d78);
    quad(r-.058,r+.116,.139,.139,ink);
    quad(r+.116,r+.39,.235,.235,i%2?greige:stone);
    quad(r+.39,r+.47,.235,.022,pewter);
  }
  for(let i=1;i<=3;i++){
    const x=(i-2)*r*.49;
    const Y=head+Math.sqrt(r*r-x*x);
    rib(m+x-.041,m+x+.041,y,Y,.11,.157,ink);
  }
}

export function centre(k){
  const {base,roof}=k.site;
  const plan=k.rect(-13.31,14.44,-15.19,15.58);
  const high=roof-3.12;
  // The street and rear elevations have three arches. Their two short
  // outer openings start higher than the main window over the portico.
  for(const [i,w] of k.tier(plan,base,roof,greige).entries()){
    const {length:l,surface,extrusion:rib}=w;
    const front=i%2===1;
    const dy=(high-base)/17;
    const w0=l/11;
    const upper=base+14*dy;
    if(front){
      surface(0,l,upper,roof,.002,stone);
      for(const [j,n,h] of [[0,4,16],[4,3,14],[7,4,16]]){
        const a=w0*j,b=a+w0*n,top=base+h*dy;
        grid(k,w,a,b,base,top,h,n*2,5,.035);
        for(let col=0;col<n;col++){
          const t=a+col*w0;
          rib(t-.39,t+.39,base,top,-.07,.259,ivory);
          rib(t+w0*.5-.053,t+w0*.5+.053,base,top,.027,.126,steel);
        }
        rib(b-.24,b,base,top,-.05,.28,ivory);
        for(let row=1;row<=h;row++){
          const Y=base+row*dy;
          rib(a,b,Y-.21,Y+.09,-.044,.31,stone,ivory);
        }
      }
      const head=high-2.19;
      arch(k,w,2*w0,base+16*dy,head,2.52);
      arch(k,w,5.5*w0,upper,head,3.64);
      arch(k,w,9*w0,base+16*dy,head,2.52);
    }else{
      surface(0,l,base,roof,0,stone);
      grid(k,w,1.38,l-1.41,base,high,17,17,i,.028,true);
      for(let row=1;row<17;row++){
        const y=base+row*dy;
        rib(0,l,y-.066,y+.149,-.061,.23,greige,ivory);
      }
      for(const t of [1.03,l-1.07])rib(t-.33,t+.33,base,roof,-.03,.26,stone);
    }
    rib(-.1,l+.1,roof-.54,roof,-.055,.63,stone,ivory);
    // The projecting blocks cast individual shadows under the cornice.
    const count=round(l/1.22);
    for(let j=0;j<count;j++){
      const t=l*(j+.5)/count;
      rib(t-.19,t+.19,roof-1.02,roof-.54,-.05,.51,ivory);
    }
  }
  k.proxy([-13.31,14.44,-15.19,15.58],base,roof,0xbdbbb0);
  centreRoof(k,plan);
}
