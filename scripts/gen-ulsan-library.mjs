// Ulsan Metropolitan Library. OpenStreetMap contributors (ODbL), way
// 821853010. The aluminium belt runs across the entrance court and the
// Yeocheon side. Both reading rooms project past it on a different axis.
import {BUCKET,addBox,addBlob,addStrut,addZelkovaTree,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,letters,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=208825,z=225671,ry=.158,skirt=-4.7,deck=5.92,top=21.44;
const outline=[
  [-50.42,-22.23],[12.51,-22.24],[20.46,-40.39],[53.64,-28.3],[47.67,-12.75],
  [48.6,17.16],[37.56,17.02],[31.6,32.57],[-1.85,21.3],[-1.5,17.6],
  [-14.69,17.44],[-18.32,36.27],[-48.84,35.3],[-49.05,18.76],[-50.48,18.81]
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
// The courtyard connects the two wings. Keep yard rows on the rest
// of the parcel even where an old rectangular building spans the site.
const plan=projected(inset([
  ...outline.slice(0,5),[48.76,19.66],[37.56,19.56],outline[7],[12.28,51.52],[-39.21,51.52],[-49.52,40.88]
],1.78));
const facade=civicGlass({seed:821853010,base:[69,105,124],occupancy:.26,rough:.19,metal:.24});
const {b,day,night,glass,lit,entrance}=facade,coll=[],viewColl=[],plat=[],viewWalls=[];
const aluminium=0xdce3e9,white=0xf3f4f2,steel=0x768693,silver=0xbdc8cd,slate=0x404957;
const ink=0x1d3440,frame=0x2f4759,sill=0x697575,bronze=0x8c7662;
const warm=0xb9885b,stone=0xd1c8bb,ash=0xb2aba1,paving=0xdccfbb,grit=0x92938e;
const box=(...args)=>addBox(b,...args),beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
function solid(pts,h,low){
  viewColl.push(coll.length);
  coll.push({pts,h,low});
}

// Paint the three-storey book wall behind the lobby glass. Reuse its
// two maps for the return along the children's wing. The gaps between
// the shelves and the descending stair stay dark at night.
const random=mulberry32(821853011);
const covers=[[222,203,156],[142,81,55],[215,161,99],[88,130,152],[130,151,122],[211,208,182],[97,92,96]];
for(let j=0;j<17;j++)for(let i=0;i<368;){
  const w=1+Math.floor(3*random()),size=5+Math.floor(4*random()),tone=.68+.3*random();
  const tint=covers[Math.floor(covers.length*random())];
  for(let k=0;k<w&&i<368;k++,i++)for(let v=0;v<10;v++){
    const t=j*10+v,p=4*((511-t)*512+i);
    const post=i%46<3,strip=v===9,light=strip&&j%3===2&&!post;
    const stair=56+Math.abs(i-184)*.35-t,rail=stair<0&&stair>-18;
    const stairEdge=Math.abs(stair)<4||Math.abs(stair+18)<1||rail&&i%7===0;
    const rgb=stairEdge?[67,55,52]:post||v===0?[152,99,60]:light?[240,206,157]:v<size?tint:[66,61,58];
    const sky=.29+.34*t/170+.13*Math.cos(i*.076+t*.014)+.15*(i%23<2);
    for(let c=0;c<3;c++){
      day.data[p+c]=Math.round((1-sky)*rgb[c]*tone+sky*[75,134,164][c]);
      night.data[p+c]=Math.round(rgb[c]*(light?.87:stairEdge?.21:rail?.35:tone*.67));
    }
  }
}

// Tall east windows look down on the court. Venetian blinds obscure
// part of the stacks. A line of desk lights sits below the reflections
// of trees, clear glass above. This swatch ends before the hall panes.
const shade=mulberry32(821853012);
for(let i=0;i<24;i++)for(let j=0;j<3;j++){
  const blind=shade()<.4?Math.floor(3+shade()*11):0;
  const lantern=shade()<.36,desk=shade()<.62;
  const sky=shade()*9+16*j;
  for(let u=0;u<20;u++)for(let v=0;v<24;v++){
    const a=i*20+u,d=j*24+v,p=4*((159-d)*512+a);
    const frame=u===0||v<=1;
    const ceiling=v===20&&u>4&&u<18;
    const pillar=(a+11)%77<4;
    const stacks=j<2&&i%8<5&&v<14;
    const table=desk&&(v===7||v===6&&u%12<2);
    const lamp=desk&&v===9&&u>6&&u<13;
    const tint=covers[(4*a+Math.floor(v/5)+i)%covers.length];
    const books=v%4===0||u%12<2?[76,65,62]:tint;
    const interior=frame?[23,49,61]:pillar?[72,79,86]:lamp?[249,219,154]:table?[147,87,45]:
      v>=24-blind?(v%2?[156,163,157]:[128,136,136]):ceiling?[190,183,163]:stacks?books:[36,55,72];
    const reflection=sky+Math.sin((a+d*.11)*.175)*11+v*.72;
    const leaf=22+9*Math.cos(a*.108)+4*Math.sin(a*.43)+4*Math.sin(a*.32);
    const shadeTree=d<leaf&&Math.sin(a*.108)>.26;
    const tintSky=shadeTree?[42,69,75]:[74+reflection,128+reflection,149+reflection];
    const factor=frame ? .19 : shadeTree ? .67 : .55+.0031*d;
    const intensity=frame||pillar ? .08 : lamp ? .86 : lantern ? (ceiling ? .96 : stacks ? .43 : .32) : .066;
    for(let channel=0;channel<3;channel++){
      day.data[p+channel]=Math.round(factor*tintSky[channel]+(1-factor)*interior[channel]);
      night.data[p+channel]=Math.round(intensity*(.44*interior[channel]+.56*[242,203,150][channel]));
    }
  }
}
function tallPane(P){
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Invalid reading room pane');
  facade.uv.push(.5/512,159.5/512,479.5/512,159.5/512,479.5/512,88.5/512,.5/512,88.5/512);
}

// Full-height mullions, separate metal sills and an opaque foundation.
// Wrap the window grids around each corner. Long panes do not repeat
// the entrance or the painted stacks on the rest of the building.
function curtain(P,h,{base=-.37,pitch=1.52,books=-1,tall=-1,fins=1,frameTop=.32}={}){
  prism(b,P,skirt,base,sill,{top:false});
  const Q=outward(P);
  Q.forEach((p,i)=>{
    const f=wallFrame(p,Q[(i+1)%Q.length]),{L,at}=f;
    const bays=i===tall?24:Math.max(1,Math.round(L/pitch)),rows=Math.max(2,Math.round((h-base)/4.2));
    const panel=(a,d,y,H,off=0)=>[at(d,y,off),at(a,y,off),at(a,H,off),at(d,H,off)];
    const face=panel(0,L,base,h-frameTop);
    if(i===tall)tallPane(face);
    else if(i===books)glass(face,46,14,0,0);
    else for(let a=0;a<bays;a+=48){
      const n=Math.min(48,bays-a);
      glass(panel(a*L/bays,(a+n)*L/bays,base,h-frameTop),n,rows,(i*11+5)%(65-n),16+3*(i%4));
    }
    for(let j=0;j<bays;j+=fins){
      const a=j*L/bays;
      rib(b,f,a-.033,a+.033,base,h-frameTop,-.012,.089,j%4?frame:steel,{under:false,ends:false});
    }
    for(let j=1;j<rows;j++){
      const y=base+(h-frameTop-base)*j/rows;
      quad(panel(0,L,y-.065,y+.023,.101),slate);
    }
    if(i===tall){
      for(let j=0;j<=24;j+=4){
        const a=L*j/24;
        rib(b,f,a-.063,a+.063,base,h-frameTop+.034,.051,.213,silver);
      }
      for(let j=0;j<3;j++){
        const y=base+(h-base-frameTop)*(j+.78)/3;
        quad(panel(0,L,y-.025,y+.037,.106),steel);
      }
    }
    rib(b,f,0,L,h-frameTop,h,-.02,.135,frame,{ends:false});
  });
  flat(b,P,h,steel);
  solid(P,h);
}
const hall=rect(-48.62,46.82,-20.24,15.27);
curtain(hall,16.58,{fins:2,pitch:1.73});
const west=[[-48.92,13.52],[-14.2,14.86],[-18.32,36.27],[-48.84,35.3]];
const east=[[-1.12,13.6],[38.87,13.6],[31.6,32.57],outline[8]];
const creek=[[20.46,-40.39],[53.64,-28.3],[46.83,-10.46],[10.23,-17.1]];
curtain(west,8.42,{books:2,base:-.44,frameTop:1.16});
curtain(east,11.06,{base:-.62,tall:2,frameTop:.37});
curtain(creek,10.62,{tall:0,frameTop:.38});

// The belly of the whale rises above the tall east lobby. The bank
// has the opposite fold. Each reveal is cut into the actual sloping
// face so the small punched windows retain a shadow from oblique views.
const strips=54,panels=8,axis=t=>-50.3+98.74*t;
const crown=t=>18.39+5.22*t*(1-t);
const heel=(s,t)=>s>0?8.89+6.46*t-2.22*t*(1-t):14.79-3.85*t-1.47*t*(1-t);
const edge=(s,t,h,d=0)=>[axis(t),heel(s,t)*(1-h)+crown(t)*h,
  (s>0?18.35:-22.16)+s*(1.19*h+d)];
const pearl=[0xcedbe2,0xe1e7eb,0xe9edef,0xf4f4f2,0xd2dfe7,0xdde7ec];
const row=(i,s)=>Math.floor(2.87+1.08*Math.sin(i*.24+s*2)+.66*Math.cos(i*.83));
for(const s of [-1,1]){
  const face=P=>s>0?P:P.reverse();
  for(let i=0;i<strips;i++){
    const l=i/strips,r=(i+1)/strips;
    const at=(u,v,d=0)=>edge(s,(i+u)/strips,v/panels,d);
    const patch=(a,c,y,h,d)=>face([at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d)]);
    for(let j=0;j<panels;j++){
      const colour=pearl[Math.floor(random()*pearl.length)];
      const range=j-row(i,s);
      const hole=j>0&&j<panels-1&&i>1&&i<strips-2&&Math.abs(range)<2&&random()<(range===0?.59:.28);
      if(!hole){
        quad(patch(0,1,j,j+1,0),colour);
        continue;
      }
      // Fold all four sides in towards a smaller, dark reveal.
      const corners=patch(0,1,j,j+1,0);
      const rim=patch(.057,.943,j+.17,j+.83,0);
      const rebate=patch(.094,.906,j+.265,j+.735,-.173);
      for(let k=0;k<4;k++){
        const K=(k+1)%4;
        quad([corners[k],corners[K],rim[K],rim[k]],colour);
        quad([rim[k],rim[K],rebate[K],rebate[k]],k===0?aluminium:steel);
      }
      lit(rebate,random()<.19?'frost':'shade');
    }
    // A narrow seam at each joint also reads from the street below.
    if(i>0)quad(patch(0,.015,0,8,.015),0x88969c);
    for(let j=1;j<panels;j++)quad(patch(0,1,j-.018,j+.018,.012),0x9da9ae);
    quad(face([edge(s,l,0,-.37),edge(s,r,0,-.37),edge(s,r,0,.025),edge(s,l,0,.025)]),slate);
    quad(face([edge(s,l,1,.014),edge(s,r,1,.014),edge(s,r,1,-.29),edge(s,l,1,-.29)]),white);
    const lip=t=>[axis(t),crown(t)+.106,edge(s,t,1,.014)[2]];
    quad(face([edge(s,l,1,.014),edge(s,r,1,.014),lip(r),lip(l)]),white);
    quad(face([lip(l),lip(r),[axis(r),crown(r),edge(s,r,1,-.29)[2]],[axis(l),crown(l),edge(s,l,1,-.29)[2]]]),silver);
  }
}
for(let i=0;i<strips;i++){
  const l=i/strips,r=(i+1)/strips;
  const base=(t,s)=>edge(s,t,0,-.369),cap=(t,s)=>edge(s,t,1,-.29);
  quad([base(l,-1),base(r,-1),base(r,1),base(l,1)],i%3?0x827a72:0x867f78);
  quad([cap(l,1),cap(r,1),cap(r,-1),cap(l,-1)],i%2?0xb1bdc1:0xb5c0c5);
  // Short soffit ribs and softly lit strips stop at the glazed hall.
  for(const s of [1,-1]){
    const soffit=(t,d)=>{
      const a=base(t,-1),b=base(t,1),v=base(t,s)[2]-d*s;
      return [axis(t),a[1]+(b[1]-a[1])*(v-a[2])/(b[2]-a[2])-.075,v];
    };
    const strip=(a,b,d)=>[soffit(a,0),soffit(b,0),soffit(b,d),soffit(a,d)];
    const p=strip(l,l+.0007,s>0?2.89:1.69);
    quad(s>0?p.reverse():p,slate);
    if(i%3===1){
      const lamp=strip(l+.008,l+.0094,s>0?2.24:1.24);
      lit(s>0?lamp.reverse():lamp,'warm');
    }
  }
}
for(const t of [0,1]){
  const at=(u,v)=>{
    const [a,y,c]=edge(-1,t,v),[,h,d]=edge(1,t,v);
    return [a,y*(1-u)+h*u,c*(1-u)+d*u];
  };
  for(let i=0;i<20;i++)for(let j=0;j<8;j++){
    const a=i/20,d=(i+1)/20,y=j/8,h=y+.125;
    const q=[at(a,y),at(d,y),at(d,h),at(a,h)];
    quad(t?q.reverse():q,pearl[(7*i+j)%pearl.length]);
  }
}
solid(rect(-50.3,48.44,-23.35,19.54),19.81,8.89);

// A low frame of warm stone wraps the west reading room. Its eastern
// return leads to the doors without a post in the glazed corner.
for(const [i,p] of west.entries()){
  if(i===0)continue;
  const f=wallFrame(p,west[(i+1)%4]),n=Math.ceil(f.L/1.51);
  for(let j=0;j<n;j++){
    const a=j*f.L/n,d=(j+1)*f.L/n;
    for(let k=0;k<2;k++){
      const y=7.18+.706*k;
      rib(b,f,a+.012,d-.012,y,y+.692,.025,.35,(k+j)%3?stone:0xc9c0b5,{ends:false});
    }
  }
  const a=i===1?0:i===2?f.L-2.13:0,d=i===1?1.16:i===2?f.L:2.15;
  rib(b,f,a,d,skirt,7.18,-.185,.342,stone);
}
prism(b,inset(west,.34),8.41,8.63,ash,{roofHex:silver});
parapet(b,inset(west,.12),8.63,.29,stone,{copeHex:white});
box(-49.33,-48.75,skirt,8.47,33.14,35.59,stone);
const door=-8.09,step=.342;
const porch=rect(-14.75,-1.43,14.36,17.53);
prism(b,porch,skirt,deck,frame);
solid(porch,deck);
// The east corner projects past the doors. Keep a full camera boom
// outside both end leaves, including the corner blending distance.
const leaf=entrance({left:24,top:42,leaves:6,slot:2,glow:.84});
for(let j=0;j<3;j++){
  const a=door+3.26*(j-1);
  for(const d of [-1,1]){
    const u=a+d*.728;
    leaf(front(u-.674,u+.674,.393,3.28,17.584),2*j+(d>0?1:0));
    box(u-.674,u+.674,.343,.436,17.56,17.646,steel);
    box(u-.674,u+.674,1.33,1.413,17.568,17.646,silver);
    const h=a+d*.208;
    box(h-.037,h+.037,.826,1.98,17.642,17.765,aluminium);
    for(const y of [.94,1.86])box(h-.045,h+.045,y,y+.068,17.57,17.74,steel);
    box(a+1.494*d-.056,a+1.494*d+.056,.24,3.51,17.568,17.701,steel);
  }
  lit(front(a-1.433,a+1.433,3.36,3.67,17.57),'lobby');
  box(a-.278,a+.278,3.26,3.427,17.56,17.79,slate);
}
for(const d of [-1,1]){
  const a=door+5.744*d;
  glass(front(a-.817,a+.817,-.42,3.6,17.561),1,1,9+(d+1)*3,18);
  box(a+d*.844-.044,a+d*.844+.044,-.51,3.72,17.53,17.702,steel);
}
box(-14.76,-1.42,3.73,5.146,17.52,17.741,ink);
const text={pushQuad:(_,a,d,p,q)=>lit([a,d,p,q],'white')};
letters(text,'울산도서관',{x:door,y:3.946,z:17.746,h:.923,weight:.085,track:.193,depth:.028});
// The door pulls project 23.5 cm beyond the structural wall. Let the
// camera stop at the trim, including the steel jambs between pairs.
viewWalls.push([-14.76,-1.42,17.53,17.79,step,5.146]);
box(-14.94,-1.26,5.18,5.67,15.01,20.61,silver);
box(-14.85,-1.35,5.64,5.76,15.07,20.59,white);
// Include the light strips below the metal soffit in the camera box.
solid(rect(-14.94,-1.26,15.01,20.61),5.76,5.13);
for(let j=0;j<12;j++){
  const u=-14.64+j*1.103;
  flat(b,rect(u,u+.96,17.56,20.399),5.157,j%3?bronze:warm,{up:false});
  lit([[u+.04,5.13,20.21],[u+.04,5.13,17.74],[u+.106,5.13,17.74],[u+.106,5.13,20.21]],'warm');
}
glass(front(-14.27,-1.18,5.953,10.49,15.51),46,14,0,0);
for(let j=0;j<=8;j++){
  const u=-14.27+j*13.09/8;
  box(u-.043,u+.043,5.927,10.53,15.43,15.628,frame);
}
box(-14.27,-1.18,8.34,8.416,15.48,15.66,steel);

// The outer courses of the apron fall away on three sides. On the
// fast tile the yard is more than a metre lower than on the offline
// tile. Let the sloping stone enter the terrain in both cases. Cut
// the two corners diagonally, sharing each break with platformAt.
const westEdge=-29.43,eastEdge=2.84,end=41.98,ramp=8.96;
const left=westEdge-ramp,right=eastEdge+ramp,foot=end+ramp;
function yard(P,u,v,y,c){
  const Q=outward(P),[a,d]=toWorld(u,v,ry),h=(x,z)=>y+u*x+v*z;
  prism(b,Q,-2.3,h,grit);
  quad([...Q].reverse().map(([x,z])=>[x,h(x,z),z]),c);
  plat.push({pts:projected(Q),slope:[y,d,0,a]});
  return (A,col,off=.016)=>quad([...outward(A)].reverse().map(([x,z])=>[x,h(x,z)+off,z]),col);
}
const tile=yard(rect(westEdge,eastEdge,17.32,end),0,0,step,paving);
const grade=.204;
const approach=yard([[westEdge,end],[eastEdge,end],[right,foot],[left,foot]],0,-grade,step+end*grade,stone);
yard([[left,17.32],[westEdge,17.32],[westEdge,end],[left,foot]],grade,0,step-westEdge*grade,ash);
yard([[eastEdge,17.32],[right,17.32],[right,foot],[eastEdge,end]],-grade,0,step+eastEdge*grade,ash);
for(let j=0;j<19;j++){
  const v=18.876+j*1.23;
  tile(rect(westEdge,eastEdge,v,v+.031),ash);
  for(let i=0;i<12;i++){
    const a=westEdge+.69+2.64*i+(j%2)*1.32;
    if(a+.02<eastEdge)tile(rect(a,a+.021,v,v+1.224),ash);
  }
}
for(const u of [door-5.81,door+5.53]){
  tile(rect(u,u+.28,17.58,end),grit,.024);
  approach(rect(u,u+.28,end,foot),grit);
}
for(const v of [23.79,30.4,36.91,41.36]){
  tile(rect(westEdge,eastEdge,v,v+.196),bronze,.027);
  tile(rect(westEdge,eastEdge,v+.238,v+.314),stone,.031);
}
for(let i=0;i<5;i++){
  const a=door-.151+.077*i;
  tile(rect(a,a+.039,19.49,end),0xdaa640,.036);
  approach(rect(a,a+.039,end,foot),0xdaa640,.036);
}
for(let i=0;i<6;i++){
  const v=end+i*1.42;
  approach(rect(westEdge,eastEdge,v,v+.046),grit);
}
for(let j=0;j<3;j++){
  const u=door+3.26*(j-1);
  flat(b,rect(u-1.422,u+1.422,17.57,18.78),step+.022,steel);
  for(let k=0;k<7;k++){
    const z=17.67+k*.159;
    flat(b,rect(u-1.381,u+1.381,z,z+.035),step+.028,slate);
  }
  for(let k=0;k<8;k++){
    const a=u-1.24+k*.31;
    flat(b,rect(a,a+.292,19.19,19.48),step+.036,0xd09b40);
  }
}

// Terrace on the low roof. The planted troughs are broken around the
// rooflights to leave a path from the tall central hall to either end.
for(const [p,q,h] of [[east,11.06,11.58],[creek,10.62,11.14]]){
  parapet(b,p,q,h-q,aluminium,{copeHex:white});
  coll.push({pts:p,low:q,h});
}
for(const [p,q,h] of [[east[2],east[3],11.06],[creek[0],creek[1],10.62]]){
  const f=wallFrame(p,q),{at,L}=f;
  for(let j=0;j<16;j++){
    const u=j*L/16;
    beam(at(u,h+.21,-.39),at(u,h+1.09,-.39),.045,steel);
    beam(at(u,h+1.05,-.39),at(u+L/16,h+1.05,-.39),.041,white);
  }
  for(let j=0;j<6;j++){
    const a=1.22+j*(L-1.22)/6,d=a+(L-1.22)/6-.76;
    const P=[at(a,h,-1.26),at(d,h,-1.26),at(d,h,-2.61),at(a,h,-2.61)].map(([u,,v])=>[u,v]);
    prism(b,P,h,h+.43,ash,{roofHex:0x594637});
    for(let k=0;k<4;k++){
      const [x,y,z]=at(a+.49+(d-a-1)*k/3,h+.63,-1.93);
      addBlob(b,{x,y,z,rx:.85,ry:.45+.24*random(),rz:.76,seed:31*j+k,sub:0,hex:k%2?0x6e8849:0x517144});
    }
  }
}
for(let i=0;i<3;i++){
  const a=-46.34+8.38*i,d=a+7.077;
  const P=rect(a,d,29.66,33.15);
  prism(b,P,8.62,9.02,ash,{roofHex:0x726353});
  for(let k=0;k<8;k++){
    addBlob(b,{x:a+.98+k%4*1.62,z:30.61+Math.floor(k/4)*1.59,y:9.25,rx:1.1,ry:.58,rz:.88,
      hex:k%3?0x698441:0x8b9953,seed:i*10+k,sub:0});
  }
  coll.push({pts:P,low:8.63,h:9.79});
}
for(const a of [-44.9,-41.14,-37.38,-33.61,-29.84,-26.07]){
  box(a,a+2.92,8.55,9.18,22.34,26.81,steel);
  flat(b,rect(a+.12,a+2.8,22.46,26.69),9.2,0x8db5c3);
  for(const v of [23.46,24.55,25.64])box(a+.08,a+2.84,9.19,9.29,v,v+.081,aluminium);
}
coll.push({pts:west,low:8.42,h:9.28});

// The long upper roof has an arched cross section. A group of parallel
// strips over the stacks follows the crest instead of cutting through it.
for(let i=12;i<42;i++){
  const t=i/strips,T=(i+1)/strips;
  for(let j=0;j<3;j++){
    const v=4.14+j*3.63,V=v+2.92;
    const pane=(a,d,y)=>[[axis(t),crown(t)+y,d],[axis(T),crown(T)+y,d],
      [axis(T),crown(T)+y,a],[axis(t),crown(t)+y,a]];
    const P=pane(v,V,.194);
    quad(P,0x7094a6);
    for(let k=0;k<4;k++){
      const a=P[k],d=P[(k+1)%4];
      if(k%2===0||k===1&&i===41||k===3&&i===12)
        quad([[a[0],a[1]-.23,a[2]],[d[0],d[1]-.23,d[2]],d,a],steel);
    }
    quad(pane(v,v+.096,.212),silver);
    quad(pane(V-.096,V,.212),silver);
    beam(P[0],P[3],.04,white);
  }
}
const plant=rect(-8.74,6.48,-14.14,-5.61);
prism(b,plant,19.39,21.23,silver,{roofHex:steel});
parapet(b,plant,21.23,top-21.23,aluminium);
solid(plant,top,19.39);
for(let i=0;i<5;i++){
  const a=-8.36+i*2.935;
  for(let j=0;j<5;j++){
    const y=19.87+j*.247;
    quad(front(a,a+2.47,y,y+.162,-5.577),slate);
    box(a,a+2.47,y,y+.046,-5.59,-5.41,aluminium);
  }
}

// A shallow fold at the middle of each seat echoes the roof. The
// legs run into the slope so the underside stays closed on low detail.
for(const [u,v,y] of [[-22.49,40.15,.62],[-16.67,40.15,.62],[.035,35.49,.62]]){
  for(let i=0;i<16;i++){
    const a=u-2.86+i*.3575,d=a+.3575;
    const h=t=>y+.24-.177*Math.cos(Math.PI*(t-u)/2.86);
    const profile=(x,z)=>[x,h(x),z];
    quad([profile(a,v+.49),profile(d,v+.49),profile(d,v-.49),profile(a,v-.49)],i%2?warm:0xaa7446);
    for(const s of [1,-1]){
      const A=profile(a,v+s*.49),D=profile(d,v+s*.49);
      const face=[[a,A[1]-.168,A[2]],[d,D[1]-.168,D[2]],D,A];
      quad(s>0?face:face.reverse(),slate);
    }
    quad([[a,h(a)-.168,v-.49],[d,h(d)-.168,v-.49],[d,h(d)-.168,v+.49],[a,h(a)-.168,v+.49]],steel);
  }
  for(const a of [u-2.86,u+2.58])box(a,a+.28,-.72,y+.411,v-.492,v+.492,slate);
  coll.push({pts:rect(u-2.86,u+2.86,v-.49,v+.49),h:y+.42});
}

// Low planting keeps the reading windows and all six leaves visible.
// The two tree wells are beyond the benches, clear of the line from
// the drop-off point to the tactile strip.
for(const [u,v,y,r,key] of [[-27.45,40.16,step,1.39,19],[8.49,32.3,1.16,1.76,74]]){
  const P=ellipse(u,v,r,r,20);
  prism(b,P,-2.31,y+.41,stone,{roofHex:0x645442});
  flat(b,inset(P,-.152),y+.42,0x647e46);
  addZelkovaTree(b,{x:u,y:y+.39,z:v,scale:.71,seed:key,detail:'low'});
  coll.push({pts:P,h:y+.44},{pts:ellipse(u,v,.25,.25,8),h:y+4.18});
}
for(const [u,v] of [[-25,41.13],[-18.85,41.13],[-2.62,34.46]]){
  const P=rect(u,u+5.23,v-.39,v+.39);
  prism(b,P,step,step+.43,grit,{roofHex:0x6b5037});
  coll.push({pts:P,h:step+.62});
  for(let j=0;j<7;j++)addBlob(b,{x:u+.41+j*.728,y:step+.57,z:v,rx:.54,ry:.32+.14*random(),rz:.569,
    hex:[0x67813e,0x8e9c4d,0x556b42][j%3],sub:0,seed:137+j*77});
}
for(const [u,v] of [[-16.19,27.26],[-17.37,33.25],[-1.95,28.14],[-1.02,32.3]]){
  const P=rect(u-.119,u+.119,v-.112,v+.112);
  prism(b,P,step,step+.91,slate);
  lit(front(u-.087,u+.087,step+.57,step+.825,v+.12),'warm');
  coll.push({pts:P,h:step+.91});
}

const far=[
  farBox(-.9,-2.44,95.44,35.5,skirt,16.58-skirt,'#7198aa',ry),
  farBox(-.94,-1.82,98.66,41.8,11.18,7.64,'#e1e8ee',ry),
  farBox(-.94,-1.82,58.15,41.8,18.81,.86,'#d1dee5',ry),
  farBox(-32.61,25.78,31.91,19.83,skirt,8.92-skirt,'#afbcb9',ry,-.032),
  farBox(17.67,18.77,35.28,17.42,skirt,11.58-skirt,'#7e9eac',ry,-.325),
  farBox(33.4,-24.88,35.72,19.53,skirt,11.14-skirt,'#698da0',ry,-.351),
  farBox(-1.13,-9.875,15.22,8.53,19.39,top-19.39,'#acbcc2',ry),
];
const name='울산도서관';
await writeOffice({id:'ulsan-library',name,title:'Ulsan Metropolitan Library',gu:'울산 남구',
  x,z,ry,deck,top,dem:5.12,groundOffset:[...toWorld(door,17.53,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),
  radius:82,treeRadius:40,treeOffset:toWorld(-9,12,ry),excludeYards:true,preserveYardRows:true,
  ...facade,glassShadow:true,shareVertices:true,
  notes:'Original model and window maps by scripts/gen-ulsan-library.mjs. OpenStreetMap contributors (ODbL), way 821853010. Facade, heights and planting estimated. See audit/regional-landmarks/ulsan-library.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-39.3,-11.6,17,'서북쪽'],[-39.7,9.6,13.5,'서쪽'],[-35.7,26.3,17.5,'어린이실'],
  [-14.9,-10.71,18.67,'북쪽'],[7.78,-9.21,17,'열람실'],
  [26.2,-24.91,18.43,'여천천'],[40.12,-17.36,18.36,'북동쪽'],
  [35.87,5.08,18.68,'동쪽'],[21.18,16.75,19.42,'남동쪽'],
]);
