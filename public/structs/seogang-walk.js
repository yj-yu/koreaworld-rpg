// North end of Seogang Bridge. OSM 634521301 to 634521303 and
// 634521306 to 634521308. Stations and offsets in the bridge frame.
// The road meshes are independent. Fit the walk outside their
// parapets and meet the north bank stairs at the game's ground level.
// Approach grades and sections are estimates from the road profiles.
const west = [
  [890,-14.03,24.18], [934,-14.14,24.16], [1100,-13.61,24.18],
  [1140,-13.5,24.17], [1148,-13.71,24.16], [1186,-21.19,24],
  [1205,-23.4,23.93], [1220,-25.18,23.84], [1223,-25.56,23.84],
];
const east = [
  [890,12.12,24.18], [937,11.98,24.17], [1100,11.86,24.17],
  [1159,11.84,24.15], [1186,14.09,24.06], [1207,15.87,24],
  [1212,17.04,23.97], [1218,19.97,23.9], [1221.2,21.48,23.86], [1226,23.5,23.86],
];
const westEnd = [1313,-15.23,23.84], eastEnd = [1372.35,9.66,22.82];
const westLink = [
  [1220,-14.64,23.86], [1224,-14.7,23.91], [1229,-14.51,24.1],
  [1250,-14.59,24.16], [1300,-15.08,23.97], westEnd,
];
const eastLink = [
  [1222.8,10.97,23.85], [1226,10.89,23.93], [1231,10.82,24.14],
  [1250,10.62,24.16], [1300,10.08,23.97], [1340,9.64,23.41], eastEnd,
];
const rail = [.64,.65,.64], brick = [.31,.115,.082], concrete = [.31,.32,.315];
const {abs, hypot, min, max, ceil} = Math;

// B3 5321/5, B3238C800446 and B3238C800447, survey of 2023-10-17.
// Project the zebra onto the final one-way ramp above the cycleway.
function crossing(b, g, at, out, extrude, cap) {
  const s = g<0 ? 1221.65 : 1224.05, l = g<0 ? -19.94 : 17.16;
  // The same ramp comes back to this station after a long curve.
  // Limit the opening in both axes to keep that distant rail intact.
  const gate = (x,z,pad=0) => abs((x-b.x1)*b.ux+(z-b.z1)*b.uz-s)<2.13+pad &&
    abs((z-b.z1)*b.ux-(x-b.x1)*b.uz-l)<6.4+pad;
  function slab(B,P,Y,hw,colour) {
    // A vertical edge over 44 cm is a collision wall. Bevel the lip
    // only at the crossing and its immediate neighbours. The ordinary
    // slab and the parapets elsewhere retain their full depth.
    const lip=P.map(([x,z])=>gate(x,z,4.2) ? -.4 : -.48), bw=.64*hw;
    extrude(B,P,Y,[[hw,0],[hw,lip],[bw,-1.38],[-bw,-1.38],[-hw,lip],[-hw,0]],colour);
  }
  function paint(B,P,Y,hw,colour) {
    slab(B,P,Y,hw,colour);
    const white = [.78,.78,.73], width = g<0 ? 5.17 : 5.91;
    const n = Math.round(width/.9), step=width/(n-.5);
    function road(x,z) {
      let best=Infinity, top;
      for (let i=1; i<P.length; i++) {
        const [a,c]=P[i-1], [d,e]=P[i], u=d-a, v=e-c;
        const f=max(0,min(1,((x-a)*u+(z-c)*v)/(u*u+v*v||1)));
        const q=(x-a-u*f)**2+(z-c-v*f)**2;
        if(q<best){best=q;top=Y[i-1]+(Y[i]-Y[i-1])*f;}
      }
      return top;
    }
    const bar=(a,k)=>{
      const [x,z]=at(s+a-g*.08*k,l+k);
      return B.v(x,road(x,z)+.021,z,0,1,0,white,-1,.5,0);
    };
    for(let i=0; i<n; i++){
      const a=i*step-width*.5, d=a+.5*step;
      B.q(bar(-1.54,a),bar(-1.54,d),bar(1.54,d),bar(1.54,a));
    }
    // A triangular verge fills the opening between the main walk
    // and the flaring exit. Its outside corners sit on the ramp edge.
    const link = g<0 ? westLink : eastLink;
    const corners = g<0 ? [-16.37,-16.96] : [12.51,14.09];
    const pad = [];
    for(let i=0;i<2;i++){
      const [u,v,y]=link[i];
      const [x,z]=at(u,corners[i]);
      pad.push([...at(u,v+g*1.28),y-.006], [x,z,road(x,z)+.034]);
    }
    // Wind the top up on either bank, then close its bottom.
    const foot = ([x,z,y],up)=>B.v(x,up>0?y:y-.4,z,0,up,0,up>0?brick:concrete,-1,.5,0);
    for(const up of [-1,1]){
      const [a,c,d,e]=pad.map(p=>foot(p,up));
      if(up*g>0) B.q(a,c,e,d);
      else B.q(c,a,d,e);
    }
    // Close the exposed edge of the turn, including the corner
    // where the path changes sides. The opening faces the zebra.
    const [start,d,h]=link[0];
    cap([start,d-g*1.27,h],[start,corners[0],pad[1][2]]);
    const [end,t,k]=link[1];
    cap([end,corners[1],pad[3][2]],[end,t+g*1.21,k]);
    for (const j of [0,1,3]) {
      const a=pad[j], c=pad[j===3 ? 2 : j+1], dx=c[0]-a[0], dz=c[1]-a[1];
      const len=hypot(dx,dz);
      const side=(p,dy)=>B.v(p[0],p[2]+dy,p[1],dz/len,0,-dx/len,concrete,-1,.5,0);
      B.q(side(a,0),side(c,0),side(c,-.4),side(a,-.4));
    }
    // The walk turns across the ramp. Keep the route on the actual
    // camber between both landings; leave the road surface intact.
    const points=g<0 ? [-25.15,-23.8,-16.8,-14.68] : [10.91,13.17,21.1,22.68];
    const pts=points.map(k=>at(s-g*.08*(k-l),k));
    out.push({c:7, w:3.08, b:true, pts, ys:pts.map(([x,z],i)=>road(x,z)+(i===0 || i===3 ? .12 : 0))});
  }
  // The regular road shader derives both the edge and divider
  // opacities from junction distance. Keep paint out of this gap.
  const mask = (x,z) => gate(x,z,1.72) ? .22 : 1;
  return {gate,mask,paint};
}

// B3239C702052 and 053 run under the west edge of the southbound
// approach. B2 402, 409 and A2 234 are on the ground at about 12 m.
// Ignore the upper ribbon only in that window. Its triangles must never
// veto these stripes on the lower street, or take any of their paint.
export function overCrossing(b, hd, {pos,detail}, start, end, skip) {
  const s=(x,z)=>(x-b.x1)*b.ux+(z-b.z1)*b.uz;
  const l=(x,z)=>(z-b.z1)*b.ux-(x-b.x1)*b.uz;
  const found=(a,d)=>hd.crossings?.some(p=>p && abs(s(p[0],p[1])-a)<.3 &&
    abs(l(p[0],p[1])-d)<.3 && abs(p[4]-2.9)<.1 && abs(p[5]-1.5)<.1);
  if(!found(1519.2,-16.4) || !found(1516,-15.8))return;
  for(let j=start;j<end;j++) {
    const i=3*j;
    // 11 m one-way deck. A face can start on either side of it.
    if(pos[i+1]<18 || Math.round(detail[j])!==55*16+9)continue;
    if(abs(s(pos[i],pos[i+2])-1517.6)<9 && abs(l(pos[i],pos[i+2])+8.45)<6)
      skip.add(j);
  }
}

// In Yeouido the single westbound lane of Yeouiseo-ro passes BELOW
// Gukhoe-daero (OSM 475190608). The DEM here follows that lower road.
// Identify only the six pieces above it, in their direction of travel.
function south(P) {
  const point=([x,z],u,v)=>abs(x-u)<.15 && abs(z-v)<.15;
  const a=P[0],e=P[P.length-1];
  if(point(a,-4941.5,3792.7) && point(e,-4932.9,3775.7))return 1;
  if(point(a,-4944.9,3770.1) && point(e,-4956.2,3792.8))return 2;
  if(point(a,-4971.3,3831.3) && point(e,-4941.5,3792.7))return 3;
  if(point(a,-4956.2,3792.8) && point(e,-4971.3,3831.3))return 4;
  if(point(a,-4956.2,3792.8) && point(e,-4997.2,3814.4))return 5;
  if(point(a,-4917.7,3851.4) && point(e,-4941.5,3792.7))return 6;
}

// Only the portion over the lower road is a bridge. End each upper
// strip on the surveyed bank before the four B3 pedestrian crossings.
export function seogangRoad(b,r,P) {
  const n=south(P);
  if(!n || (n<=2 ? r.flags!==(n===1?147:139) : r.flags!==2))return;
  let deck=P,rows;
  if(n>2){
    const s=([x,z])=>(x-b.x1)*b.ux+(z-b.z1)*b.uz;
    for(let i=1;i<P.length;i++){
      const a=s(P[i-1]),d=s(P[i]);
      if((a< -139)===(d< -139))continue;
      const t=(-139-a)/(d-a),p=P[i-1].map((v,k)=>v+t*(P[i][k]-v));
      if(n===3 || n===4){
        const l=n===3 ? 5.96 : -5.57;
        p[0]=b.x1-139*b.ux-b.uz*l; p[1]=b.z1-139*b.uz+b.ux*l;
      }
      rows=[[...P.slice(0,i),p],[p,...P.slice(i)]];
      deck=rows[+(d>a)];
      break;
    }
    if(!rows)return;
  }
  // Explicit shallow slab, one way. Continue the 11 m through roads
  // and 5.5 m turning lanes only to the abutment.
  deck.arm=n;
  deck.flags=128 | 3<<5 | 2 | 1;
  deck.w=n<5 ? 11 : 5.5;
  P.arm=n;
  return rows || [deck];
}

// NGII A2 links reach 18.2 m at the south abutment, 16.1 m at the
// crossing 57 m back. Over the underpass allow extra height: its
// terrain sits higher than the surveyed road. Leave room for a bus.
function rampLevel(s,base) {
  return s< -126 ? 18.31+(base-18.31)*((-126-s)/13) : 18.31+.04*min(1,(s+126)/28);
}
export function seogangGrade(b,P,Y,r,ht) {
  const n=r.pts.arm;
  const foot=P[n===3 || n===6 ? 0 : P.length-1];
  // The metre-grid intersection carries 135 mm of asphalt with paint
  // up to 176 mm. Meet the finished surface above the end of the line.
  const base=ht(...foot)+.18;
  for(let i=0;i<P.length;i++){
    const [x,z]=P[i],s=(x-b.x1)*b.ux+(z-b.z1)*b.uz;
    Y[i]=rampLevel(s,base);
  }
  r.piers=true;
}

// Two 11 m one-way ribbons meet the surveyed six-lane deck. Keep
// the independent collision strips but measure paint from the shared
// median. Both mesh rows start at the outside of their carriageway.
export function seogangPaint(b,{pos,uv,col,detail},rows) {
  const project=i=>{
    const x=.5*(pos[3*i]+pos[3*i+3])-b.x1, z=.5*(pos[3*i+2]+pos[3*i+5])-b.z1;
    return [x*b.ux+z*b.uz,z*b.ux-x*b.uz];
  };
  for(const [i,j] of rows) {
    if(j-i<4 || detail[i]!==detail[j-1])continue;
    if(detail[i]===457){
      // Reproject the turn lane's inside edge onto the main slope.
      // The centreline alone tilted the two surfaces through each other.
      const [a]=project(i),[d]=project(j-2);
      if(min(a,d)>-139.1 && min(a,d)<-138.9 && max(a,d)<-114 && max(a,d)>-124){
        const foot=a<d ? i : j-2;
        const base=pos[3*foot+1];
        for(let k=i;k<j;k++){
          const x=pos[3*k]-b.x1,z=pos[3*k+2]-b.z1;
          const s=x*b.ux+z*b.uz,l=abs(z*b.ux-x*b.uz);
          const bias=.044*max(0,min(1,(16-l)/3,(s+139)/3));
          pos[3*k+1]=rampLevel(s,base)-bias;
        }
      }
      continue;
    }
    if(detail[i]!==889)continue;
    const [s,l]=project(i), [end,r]=project(j-2);
    const a=min(s,end), c=max(s,end), north=a>885 && c<1140;
    if(!north && !(a>-140 && c< -87))continue;
    const sign=end>s ? 1 : -1;
    if(min(l*sign,r*sign)<4 || max(l*sign,r*sign)>7.5)continue;
    // One median code per 5 cm, plus one. Lane count and the double
    // yellow bit use the same packing as the Nodeul approaches.
    const mid=north ? 25 : 32, width=north ? 118 : 121;
    const phase=((sign>0 ? s-6 : 4.5-s)*.2)-uv[2*i+1];
    for(let k=i;k<j;k++){
      uv[2*k]+=(5+mid*.05)*.2;
      uv[2*k+1]+=phase;
      detail[k]=width*16+8+3/32;
      col[3*k]=-col[3*k]-(mid+1)*128;
      col[3*k+2]=Math.round(col[3*k+2])|32;
    }
  }
}

export function seogangWalk(b, B, ways, out, {extrude, shells, ht, column}) {
  const at = (s,l) => [b.x1+b.ux*s-b.uz*l, b.z1+b.uz*s+b.ux*l];
  const point = (p,x,z) => abs(p[0]-x)<.23 && abs(p[1]-z)<.23;
  const match = (c,x,z,u,v) => ways.find(r=>r.c===c && r.b &&
    point(r.pts[0],x,z) && point(r.pts.at(-1),u,v));
  function take(...ends) {
    const r=match(7,...ends);
    if(!r || r.f!==1 || abs(r.w-2.6)>.01)return false;
    // The stock path follows the river surface. Replace only this
    // clipped fragment, never the riverside cycle path crossing below.
    r.c=9;
    r.pts=[r.pts[0]];
    return true;
  }

  function edge(P,Y,o,stair) {
    const h=stair?1.02:1.2;
    const o1=o-.06, o2=o+.06;
    const fence = [[o,-.08],[o,h]];
    extrude(shells(B),P,Y,o>0 ? fence : fence.reverse(),rail);
    const tube=[[o1,h-.1],[o1,h],[o2,h],[o2,h-.1]];
    if(stair)tube.push(tube[0]);
    extrude(B,P,Y,tube,rail);
    if (stair) {
      // A second, lower tube on the stair and its short landings.
      extrude(B,P,Y,[[o-.03,.55],[o+.03,.55],[o+.03,.51],[o-.03,.51],[o-.03,.55]],rail);
    }
    // A narrow post every four metres. The continuous rail above is
    // the collision surface. Leave the river visible between posts.
    for(let i=1;i<P.length;i++) {
      const [x,z]=P[i-1], dx=P[i][0]-x, dz=P[i][1]-z, len=hypot(dx,dz);
      const n=ceil(len/(stair?2.2:4)), ux=dx/len, uz=dz/len;
      for(let j=stair && i===1 ? 0 : 1;j<=n;j++){
        const t=stair ? j/n : (j-.5)/n, a=x+dx*t-uz*o, d=z+dz*t+ux*o, y=Y[i-1]+(Y[i]-Y[i-1])*t;
        if (stair && (j===0 || j===n && i===P.length-1)) {
          column(B,a,d,.052,y-.08,y+h-.055,rail);
          continue;
        }
        // The worker winds each triangle from its normal. Reversing
        // the indices alone would draw the same side twice.
        for(const g of [-1,1]){
          const v=(u,k)=>B.v(a+ux*u,y+k,d+uz*u,-uz*g,0,ux*g,rail,-1,.5,k);
          B.q(v(-.056,-.08),v(.056,-.08),v(.056,h-.08),v(-.056,h-.08));
        }
      }
    }
  }

  function path(rows,side=0,w=2.6,{turn=false,open=false,exit=false}={}) {
    const P=rows.map(([s,l])=>at(s,l)), Y=rows.map(p=>p[2]);
    const h=w/2, stair=!side;
    const pts=P.slice();
    if(turn){
      // End the walking line at the centre of the turn.
      const j=P.length-1;
      pts[j]=P[j].map((p,i)=>(p+P[j-1][i])/2);
    }
    // The head of an open link is the middle of the crosswalk.
    // Its extra paving behind that point ends against the safety rail.
    if(open)pts[0]=pts[0].map((p,i)=>p+(pts[1][i]-p)*.4);
    out.push({c:7, b:true, w, pts, ys:Y.slice()});
    // The solid sides and soffit. The top face is separate so it can
    // carry the brown surface or individual stone treads without overlap.
    extrude(B,P,Y,[[h,0],[h,-.4],[-h,-.4],[-h,0]],concrete);
    if(stair){
      // Interpolate both edges between the same cross sections as the
      // slab. Rotating whole rectangular steps leaves wedges on a bend.
      const normals = P.map((p,i)=>{
        const [a,c]=P[i-1]||p, [d,e]=P[i+1]||p, len=hypot(d-a,e-c);
        return [(c-e)/len,(d-a)/len];
      });
      for(let i=1;i<P.length;i++){
        const [x,z]=P[i-1], dx=P[i][0]-x, dz=P[i][1]-z, len=hypot(dx,dz);
        const n=max(1,ceil(abs(Y[i]-Y[i-1])/.18));
        const y=k=>Y[i-1]+(Y[i]-Y[i-1])*k/n;
        function step(j,o,top,rise,colour=concrete) {
          const t=j/n, u=1-t;
          const a=x+dx*t+o*(u*normals[i-1][0]+t*normals[i][0]);
          const c=z+dz*t+o*(u*normals[i-1][1]+t*normals[i][1]);
          return B.v(a,top,c,rise?dx/len:0,rise?0:1,rise?dz/len:0,colour,-1,.5,0);
        }
        // Match the smooth walking grade halfway up each riser, even
        // at a change in direction. Both landings meet a level tread.
        for(let k=0;k<=n;k++){
          const a=max(k-.5,0), j=min(k+.5,n), top=y(k);
          B.q(step(a,-h,top),step(a,h,top),step(j,h,top),step(j,-h,top));
          if(k<n && top!==y(k+1)){
            // The nosing wraps down the face. From below, the eye can
            // see the edge even when a tread hides the next one.
            const lip=top-.033, edge=k===0 || k===n-1 ? [.58,.36,.09] : [.095,.11,.12];
            B.q(step(j,-h,top,1,edge),step(j,h,top,1,edge),step(j,h,lip,1,edge),step(j,-h,lip,1,edge));
            B.q(step(j,-h,lip,1),step(j,h,lip,1),step(j,h,y(k+1),1),step(j,-h,y(k+1),1));
          }
        }
      }
      for (const g of [-1,1]) {
        const o=h*g;
        // Each exposed curb faces away from the steps. Its inner
        // edge reaches below the lowest corner of each tread.
        const curb=[[o,0],[o,.18],[o-.1*g,.18],[o-.1*g,-.1]];
        extrude(B,P,Y,g>0 ? curb.reverse() : curb,concrete);
      }
    } else extrude(B,P,Y,[[-h,0],[h,0]],brick);
    if(exit){P.pop();Y.pop();}
    if(open){P.shift();Y.shift();}
    for(const g of side ? [side] : [-1,1]) edge(P,Y,g*(h-.09),stair);
  }

  // Only the chunk owning the original line emits the new surface.
  if(take(-4395.8,2705.6,-4494.2,2895.8))path(west.slice(0,3),-1);
  if(take(-4296.9,2517.2,-4395.8,2705.6)){
    path(west.slice(2),-1,2.6,{turn:true});
    cap([1222.84,-26.85,23.84],[1223.16,-24.27,23.84]);
    path(westLink,-1,2.6,{open:true});
    const ramp=match(0,-4506.8,2514.9,-4369.1,2675.6);
    if(ramp)ramp.zebra=crossing(b,-1,at,out,extrude,cap);
  }
  if(take(-4470.4,2908.4,-4244.9,2477.5)){
    path(east,1,2.6,{turn:true});
    cap([1226.5,22.3,23.86],[1225.5,24.7,23.86]);
    path(eastLink,1,2.6,{open:true});
    const ramp=match(0,-4358.9,2681.3,-4084.2,2728.9);
    if(ramp)ramp.zebra=crossing(b,1,at,out,extrude,cap);
  }
  // A flat turning area at the head of each staircase. Stop the outside
  // rail one stair width before the end. The stair meets that opening
  // at the edge of the slab so there is no wall across the treads.
  const land=(s,l,kerb=.257)=>[s,l,ht(...at(s,l))+kerb];
  // Yeouido. The OSM footways stop at the clipped abutment, not at
  // the tunnel. Continue on the two outer edges of the elevated road.
  // The two short OSM paths belong to tile 6 but lie more than 250 m
  // from its edge. Continue them in tile 7 so the walking sampler and
  // the rail grid both see the last metres.
  take(-4947.27,3758.15,-4951.9,3766.9);
  take(-4926.6,3778.7,-4922.67,3771.17);

  // NGII A4239C700002 and 004. Stations, distances to the two edges,
  // height of the paving. Preserve the wide walk round each turn and
  // narrow it to meet the deck. Follow the fitted ramp in height.
  function bank(road,side,rows) {
    if(!road)return;
    const pts=[],ys=[],fence=[],brickTop=brick.map(v=>v*.88);
    const fill=[.137,.141,.144];
    let prev;
    for(const [s,i,o,h] of rows){
      const centre=at(s,side*(i+o)/2), y=h ?? ht(...centre)+.21;
      pts.push(centre);
      ys.push(y);
      fence.push(at(s,side*(o-.1)));
      // A closed skirt between the kerb and the two diverging lanes.
      // It stays below the existing paint and leaves the road below open.
      function v(d,t,n,up,color=concrete){
        const [x,z]=at(s,side*d);
        return B.v(x,t,z,-b.uz*n*side,up,b.ux*n*side,color,-1,d,s);
      }
      const toe=s< -119 ? 9 : 11.6;
      const top=y-(s===-139 ? .047 : s< -125 ? .35 : .27);
      const rim=s===-139 ? top : top+.045;
      const row=[v(i,y,0,1,brickTop),v(o,y,0,1,brickTop),
        v(o,y,1,0),v(o,y-.52,1,0),v(o,y-.52,0,-1),v(toe,y-.52,0,-1),
        v(toe,top,0,1,fill),v(i,rim,0,1,fill),v(i,rim,-1,0),v(i,y,-1,0)];
      if(prev)for(let k=0;k<row.length;k+=2)B.q(prev[k],prev[k+1],row[k+1],row[k]);
      prev=row;
    }
    edge(fence,ys,0,false);
    const j=rows.length-3;
    out.push({c:7,b:true,w:3.8,pts:pts.slice(0,j+1),ys:ys.slice(0,j+1)},
      {c:7,b:true,w:1.8,pts:pts.slice(j),ys:ys.slice(j)});
    // Keep the original connections on the park side of the crossings.
    const rest=road.pts.filter(([x,z])=>(x-b.x1)*b.ux+(z-b.z1)*b.uz< -139);
    road.pts=side<0 ? [pts[0],...rest] : [...rest,pts[0]];
  }
  bank(match(7,-4951.9,3766.9,-4991.2,3808),-1,[
    [-139,21.46,26.33],[-134,18.6,23.35,17.86],[-130,16.8,21.3,18.16],
    [-126,15.3,19.7,18.4],[-118,13.2,17.5,18.45],[-109,12.3,16.6,18.47],
    [-97.2,12.32,16.5,18.48],[-94,12.32,14.3,18.48],[-92,12.25,14.05,18.48],
  ]);
  bank(match(7,-4988.2,3815.8,-4926.6,3778.7),1,[
    [-139,26.5,33.2],[-134,21.8,27.5,17.86],[-130,18.9,24,18.16],
    [-126,16.6,21.3,18.4],[-118,13.4,17.8,18.45],[-109,12.24,16.14,18.47],
    [-96,12.12,15.5,18.48],[-94,12.12,14.05,18.48],[-92,12.15,13.95,18.48],
  ]);
  // Seal the open slot between the two slabs. The concrete strip
  // tapers into the flush double line ahead of the stop bar.
  if(ways.some(r=>r.pts.arm===3) && ways.some(r=>r.pts.arm===4)) {
    const street=ht(...at(-139,0));
    let prev;
    for(const [s,a,d] of [
      [-139,-.24,.57],[-134,-.32,.77],[-126,-.68,1.27],
      [-122.87,-.75,1.32],[-115.93,-.89,1.5],[-108,-1.06,1.38],
      [-100,-1.25,1.24],[-96,-1.34,1.21],
    ]) {
      // Flush with the junction, below its double yellow line.
      const y=s===-139 ? street+.144 : rampLevel(s,street+.18)-.08;
      const v=(l,h,up)=>{
        const [x,z]=at(s,l);
        return B.v(x,h,z,0,up,0,concrete,-1,.5,0);
      };
      const row=[v(a,y,1),v(d,y,1),v(a,y-.36,-1),v(d,y-.36,-1)];
      if(prev) {
        B.q(prev[0],prev[1],row[1],row[0]);
        B.q(prev[2],row[2],row[3],prev[3]);
      }
      prev=row;
    }
  }

  function cap(a,b) {
    edge([at(...a),at(...b)],[a[2],b[2]],0,true);
  }
  if(take(-4209.5,2350.5,-4296.9,2517.2)) {
    path([westEnd,[1340,-15.46,23.44],[1380,-15.45,22.78],[1420,-15.38,22.13],
      [1470,-15.27,21.04],[1500.04,-15.23,20.23],[1502.36,-15.23,20.23]],-1,2.6,{turn:true,exit:true});
    cap([1502.36,-16.53,20.23],[1502.36,-13.93,20.23]);
  }
  if(take(-4244.9,2477.5,-4182.2,2356.2)) {
    path([eastEnd,[1420,9.62,21.99],[1470,9.62,21.05],[1507.81,9.67,20.14],[1509.99,9.67,20.14]],1,2.6,{turn:true,exit:true});
    cap([1509.99,8.37,20.14],[1509.99,10.97,20.14]);
  }
  // Estimated support under each turning platform, on the footway.
  function support(s,l,y) {
    const [x,z]=at(s,l), base=ht(x,z);
    column(B,x,z,.34,base-.28,y-.37,concrete);
    column(B,x,z,.47,base-.28,base+.55,concrete);
    column(B,x,z,.49,y-.75,y-.37,concrete);
  }
  // Hajung-dong. OSM 398014823, 1111917513 and 634521309. Number of
  // risers and the elevations of the intermediate landings are estimates.
  if(take(-4215.5,2333.2,-4209.5,2350.5)){
    // Outside the A4 island. A full clear lane remains beneath the
    // level start. The lower flight turns beyond the shop on the west.
    path([[1501.2,-16.53,20.23],[1501.2,-17.68,20.23],[1501.2,-19.98,19]],0,2.32);
    path([[1500.04,-21.14,19],[1502.36,-21.14,19]],-1,2.32);
    support(1501.2,-21.14,19);
    if(take(-4212.8,2349,-4217.6,2358))
      path([[1500.04,-21.14,19],land(1489.79,-21.14)],0,2.06);
    path([[1502.36,-21.14,19],[1509.4,-22.32,15.9],[1511.6,-23.54,15.02],
      [1512.6,-24.96,15.02],land(1513.74,-30.15,.05)],0,2.2);
  }
  if(take(-4182.2,2356.2,-4182.8,2373.4)) {
    path([[1508.9,10.97,20.14],[1508.9,16.46,20.14],[1508.9,18.64,20.14]],-1,2.18,{turn:true});
    support(1508.9,17.55,20.14);
    cap([1507.81,10.97,20.14],[1507.81,16.46,20.14]);
    cap([1509.99,18.64,20.14],[1507.81,18.64,20.14]);
    path([[1507.81,17.55,20.14],[1507.16,17.55,20.14],land(1493.4,17.55)],0,2.18);
  }
}
