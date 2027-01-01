// NOON SQUARE, 14 Myeongdong-gil, Jung-gu. Parcel 141 is the existing
// streamed building. Keep its first-floor shops, outlines, access and signs.
// Sources for the stepped section, luminous corner and planted west terrace:
// https://www.noonsquare.com/images/hero/noonsquare_img_001.jpg
// https://www.noonsquare.com/images/hero/noonsquare_img_002.jpg
// https://www.noonsquare.com/images/hero/noonsquare_img_003.jpg
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro_and_Aloft_Seoul_Myeongdong_by_night.jpg
// https://commons.wikimedia.org/wiki/File:Namdaemun-ro,_Seoul_02.jpg
// Overture Buildings 2026-11-18, OSM contributors, 5e806fd4-9b83-4cfa-b82c-959ed8255e30.
// The map confirms the site and setback. The podium height is an estimate
// from the angular size shown in the street photo. The high roof keeps its
// original elevation. Hidden elevations, bay counts and fittings are inferred.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail, parcelAt } from './lib/retail-install.mjs';
import { noonWindows } from './lib/noon-windows.mjs';
import { heightAt } from './bake-props.mjs';

const id='myeongdong-noon-square';
const {round,ceil,cos,sin,PI}=Math;
const silver=0x9da9b1,light=0xcfcecb,ink=0x253340,shade=0x374352,grout=0x58616c;
const stepX=408.2;
const beds=[[391.2,394.7,326.2,336.7],[391.3,394.4,340.1,354.6],
  [397.3,400.2,350.9,357.7],[404.5,406.6,327.4,340.7]];
// The timber enclosure returns in two wings around the visible service
// recess. The footprint and the height of the louvres are photo estimates.
const canopyBays=[[415.8,438.6,329.2,356.8],[410.7,415.8,329.2,337.3],
  [411.7,415.8,345.1,356.8],[438.6,449.3,348.4,356.8]];
const risers=[[.22,4.53,.52],[14.88,21.58,.49],[29.1,34.76,.55]];
const plant=[408.56,411.14,337.8,344.3];

export function squareSite(){
  const lot=parcelAt(141,'75f0b672d112dd54136d91a8a568f9a8d0f32fa5dc950a65b7f8fc4b396f3088',29.6);
  const {p}=lot;
  const zEnd=p[0][1]+(stepX-p[0][0])*(p[8][1]-p[0][1])/(p[8][0]-p[0][0]);
  const upper=[[stepX,p[1][1]],...p.slice(2),[stepX,zEnd]];
  return {...lot,upper};
}

// The narrow ribbons of Myeongdong-gil (#113, #126) leave plain terrain
// between them and the shops. Extend only to the edges of those ribbons.
// Keep the service lane #121 and the raised tactile paving to the west.
// Coordinates follow the game's parcel, not cadastral survey points.
function forecourt(face,uv,dem){
  const north=[[375.55,321.37],[433.88,320.28],[433.88,324.37],[376.33,324.37]];
  const west=[[376.33,324.37],[390.08,324.37],[390.266,359.8],[385.095,359.8]];
  const clip=(p,distance)=>{
    const out=[];
    for(let i=0;i<p.length;i++){
      const q=p[i],r=p[(i+1)%p.length],a=distance(...q),b=distance(...r);
      if(a>=0)out.push(q);
      if(a*b<0)out.push(q.map((v,j)=>v+(r[j]-v)*a/(a-b)));
    }
    return out;
  };
  // Each stone sheet is clipped against the same dry 10 m DEM triangles
  // as the city. No ground edits, road edits, collision or traffic nodes.
  for(let x=370;x<440;x+=10)for(let z=320;z<360;z+=5){
    for(const ring of [north,west]){
      let q=clip(ring,u=>u-x);
      q=clip(q,u=>x+10-u);
      q=clip(q,(_,v)=>v-z);
      q=clip(q,(_,v)=>z+5-v);
      for(const s of [1,-1]){
        const p=clip(q,(u,v)=>s*(x+z-z%10+10-u-v));
        for(let j=1;j+1<p.length;j++){
          const tri=[p[0],p[j+1],p[j]];
          const xyz=tri.map(([u,v])=>[u,heightAt(u,v)+.045-dem,v]);
          // At grazing angles the footprint of a single pixel reaches well
          // beyond two texels. Keep 26 / 13 texels of guards on the sides
          // to prevent the window light from bleeding into the pavement.
          const tex=tri.map(([u,v])=>uv('court',.4+(u-x)*.02,0,(11+(v-z)*1.2)/28)[0]);
          face(xyz,tex);
        }
      }
    }
  }
}

export async function makeSquare(site){
  const {x,z,p,upper,low,high}=site;
  const {face,strip,roof,block,finish}=retailMesh(id,x,z);
  const {uv,png}=noonWindows();
  forecourt(face,uv,site.dem);
  const side=i=>strip(p[i],p[(i+1)%p.length]);
  const west=side(0),north=side(1),corner=stepX-p[1][0];

  // Details at true depth. All strips start above the highest shop sign on
  // the respective ground-floor edge. Glazing sits behind the satin frames.
  function post(s,t,y,Y,w=.067,d=.205,c=ink){
    s.extrusion(t-w/2,t+w/2,y,Y,.08,d,c);
  }
  function band(s,l,r,h,w=.105,d=.19,c=shade){
    s.extrusion(l,r,h-w/2,h+w/2,.065,d,c,silver,ink);
  }
  function cornice(s,l,r,y,width,key){
    s.extrusion(l,r,y,y+width,.04,.37,silver,light,shade);
    s.surface(l,r,y+.024,y+width-.024,.39,uv(key));
    s.cap(l,r,y-.012,.34,.15,uv(key));
  }
  function canopy(s,l,r,y,d){
    s.extrusion(l,r,y,y+.215,.02,d,ink,silver,grout);
    s.surface(l,r,y+.11,y+.184,d+.009,uv('white'));
    const n=round((r-l)/.96);
    for(let j=0;j<n;j++){
      const t=l+(j+.5)*(r-l)/n;
      s.cap(t-.11,t+.11,y-.012,d-.19,d-.32,uv('gold'));
    }
  }

  // Seen from the north-west. The silk-screen artwork runs around both
  // sides of the corner. It is deliberately unrelated to any shop logo.
  // The worker places rooftop trim on straight eastern spans only.
  // Fold the western sill over a matching solid parapet of its own.
  const lip=low+1.018;
  function bladeWall(s,l,r,count,reverse){
    const dx=(r-l)/count;
    for(let i=0;i<count;i++){
      const a=l+dx*i,b=a+dx,k=reverse?i:count-i-1, v=k%4;
      s.surface(a,b,1.85,6.31,.09,uv('reed'+v));
      for(let slat=0;slat<4;slat++){
        const t=a+slat*dx/4;
        s.surface(t,t+.038,1.88,6.3,.146,silver);
        s.end(t,1.88,6.3,.09,.146,light);
        if(k!==2&&k!==5 && (slat+2*k)%5!==1){
          const start=2.06+((k*7+slat*3)%8)*.449;
          s.surface(t+.17,t+.224,start,6.32,.132,uv(slat===1?'gold':'white'));
        }
      }
      s.surface(a,b,6.31,7,.091,uv('opal'));
      s.surface(a,b,7,10.48,.09,uv('gallery'+(k<(reverse?2:5)?(reverse?1:0):2+k%2)));
      s.surface(a,b,10.48,11.8,.09,uv(v===3?'steel':'sky3'));
      s.surface(a,b,11.8,16.29,.09,uv('salon'+((v+(reverse?1:0))%4)));
      s.surface(a,b,16.29,17.09,.09,uv('sky2'));
      // The adjacent block masks the first three panes from Namdaemun-ro.
      // Carry the paper sweep westward without moving that building.
      const width=reverse?3:6;
      const art=reverse?.5+k/6:(width-1-k)/12;
      s.surface(a,b,17.09,21.43,.09,k<width?uv('fan',art,art+(reverse?1/6:1/12)):uv('salon'+(v%2?3:2)));
      s.surface(a,b,21.43,22.87,.09,uv('sky1'));
      s.surface(a,b,22.87,lip,.09,uv('sky'+v));
      if(i!==0)post(s,a,6.34,lip,.075,.198,shade);
    }
    for(const y of [6.92,10.47,11.8,16.28,17.11,21.4,22.88])band(s,l,r,y,.111,.225,ink);
    cornice(s,l,r,6.19,.238,'white');
    cornice(s,l,r,22.52,.24,'blue');
    cornice(s,l,r,lip-.261,.246,'ice');
    s.cap(l,r,lip,.075,.228,light);
    s.surface(l,r,lip-.76,lip-.30,.149,uv('blue'));
    canopy(s,l,r,1.75,.68);
  }
  const split=13.68;
  bladeWall(west,split,west.length+.092,10,false);
  bladeWall(north,-.092,corner,8,true);
  // Solid receivers close the right-angle junction of the glass wall.
  post(north,-.155,1.8,lip,.15,.235);
  post(west,west.length+.146,1.8,lip,.14,.236);
  block(389.84,390.15,324.13,324.45,lip-.015,lip+.035,light);

  // The shallower southern return is a separate, paler register with a
  // thick aluminium-edged portal, independent of the radiant corner.
  const levels=[1.8,6.72,11.73,16.68,21.64,lip-.56];
  for(let j=0;j<6;j++){
    const a=j*split/6,b=a+split/6;
    for(let f=0;f<5;f++){
      const bright=(f===2&&j===1)||(f===4&&(j===1||j===3));
      const slot=f===2&&j===1?'opal':f===0||f===1&&j===4?'salon1':bright?'a1':'a0';
      west.surface(a,b,levels[f],levels[f+1],.109,uv(slot));
    }
    if(j)post(west,a,1.85,lip-.5,.084,.179,grout);
  }
  for(let i=1;i<5;i++){
    band(west,0,split,levels[i],.11,.18,grout);
    west.surface(.1,split-.1,levels[i]-.42,levels[i]-.094,.124,uv('steel'));
  }
  canopy(west,0,split,1.75,.92);
  post(west,.16,1.8,lip,.62,.42,light);
  post(west,split,1.8,lip,.39,.42,silver);
  band(west,0,split,lip-.28,.58,.441,light);

  // Upper cinema volume. The fourth side is set back over the garden.
  // A continuous high shell prevents pinholes where the lot turns inward.
  roof(upper,high,0x989490);
  for(let i=0;i<upper.length;i++){
    const wall=strip(upper[i],upper[(i+1)%upper.length]);
    wall.surface(0,wall.length,low-.18,high,0,0x9eaaaf);
  }

  function theater(s,l,r,start,count,phase){
    const dx=(r-l)/count;
    for(let i=0;i<count;i++){
      const a=l+dx*i,b=a+dx,j=i+phase;
      const v=(j*5+2)%4;
      s.surface(a,b,start,8.32,.11,uv('gallery'+(2+j%2)));
      s.surface(a,b,8.32,12.73,.11,uv('salon'+v));
      s.surface(a,b,12.73,17.17,.11,uv('salon'+(j%9===1?1:2)));
      s.surface(a,b,17.17,22.1,.11,uv('sky'+v));
      s.surface(a,b,22.1,26.9,.11,uv('salon'+(j%7===2?1:3)));
      s.surface(a,b,26.9,32.3,.11,uv('sky'+v));
      s.surface(a,b,32.3,37.6,.11,uv('sky'+(3-v)));
      s.surface(a,b,37.6,high,.11,uv('blue'+v));
      if(i!==0)post(s,a,start,high,.087,.212,j%3?shade:silver);
      if(j%4===0){
        const h=j%3===0?19.2:15;
        s.extrusion(a+.17,b-.17,h,h+3.6,.09,.9,silver,light,shade);
        s.surface(a+.27,b-.27,h+.15,h+3.44,.917,uv('blue1'));
        s.cap(a+.2,b-.2,h-.017,.8,.63,uv('cool'));
      }
    }
    for(const y of [8.33,12.74,17.17,22.1,26.9,32.3,37.6])band(s,l,r,y,.147,.236);
    cornice(s,l,r,high-.34,.266,'ice');
    s.surface(l,r,high-.94,high-.46,.155,uv('blue'));
    canopy(s,l,r,start,.89);
  }
  theater(north,corner,north.length,3.32,12,0);
  const cinema=side(2);
  theater(cinema,0,cinema.length,4.12,17,12);
  for(const [s,t,c] of [[north,corner+.56,light],[north,north.length-.3,grout],[cinema,cinema.length-.41,light]]){
    post(s,t,4.12,high,.86,.43,c);
    s.surface(t-.268,t+.268,10.45,high-.48,.447,uv('blue2'));
  }
  // Projecting folded glazing over the north entrance, suspended clear of
  // the sign band and the approach. Downlights are on the underside only.
  for(let j=0;j<8;j++){
    const t=7.1+j*1.18, depth=.88+Math.sin(j*PI/7)*.61;
    cinema.extrusion(t,t+1.171,4.48,5.04,.18,depth,silver,light,grout);
    cinema.surface(t+.018,t+1.15,4.54,4.9,depth+.017,uv('opal'));
    cinema.cap(t+.07,t+1.1,4.465,depth-.08,depth-.16,uv('white'));
  }


  // Silver returns, horizontal seams, service louvers and the upper gallery
  // facing the terrace. Use the existing edge angles, particularly at the
  // eastern service yard. No new objects are added to the footpath.
  function back(s,l,r,start,Y,variant){
    const count=Math.max(1,round((r-l)/3.3)),width=(r-l)/count;
    const floors=Math.max(1,round((Y-start)/4.5));
    for(let i=0;i<count;i++){
      const a=l+i*width,b=a+width,j=i+variant;
      for(let k=0;k<floors;k++){
        const y=start+(Y-start)*k/floors,t=start+(Y-start)*(k+1)/floors;
        const key=k===1&&j%5<3?'a0':'tile'+((j*7+k)%4);
        s.surface(a,b,y,t,.09,uv(key));
        if(width>2 && i===1 && k%3===1){
          s.extrusion(a+.49,a+1.84,y+.92,y+1.63,.09,.149,shade);
          for(let q=0;q<4;q++)
            s.surface(a+.54,a+1.79,y+.96+q*.17,y+1.05+q*.17,.16,silver);
        }
      }
      if(i && i%5===1)post(s,a,start,Y,.09,.18,grout);
    }
    band(s,l,r,Y-.13,.24,.24,light);
  }
  for(let i=3;i<8;i++){
    const s=side(i);
    back(s,-.035,s.length+.035,4.12,high,i);
  }
  const south=side(8);
  const joint=(p[8][0]-stepX)/(-south.dx);
  back(south,0,joint,3.3,high,8);
  back(south,joint,south.length+.04,2.03,lip,9);
  const garden=strip(upper.at(-1),upper[0]);
  // The western plant-room wall faces the terrace. Pale aluminium cassettes
  // with shadowed returns around the deep vents, rather than more shopfronts.
  const length=garden.length,rows=5,columns=19;
  garden.surface(0,length,low,high,.1,0x777f86);
  for(let i=0;i<columns;i++){
    const a=i*length/columns,b=(i+1)*length/columns;
    for(let j=0;j<rows;j++){
      const y=low+j*(high-low)/rows,Y=low+(j+1)*(high-low)/rows;
      const window=(i===7||i===8)&&j===1;
      garden.surface(a+.027,b-.027,y+.025,Y-.025,.136,
        window?uv('a0'):[0xbfc2bf,0xc5c7c5,0xc3c7c8][(i*5+j)%3]);
    }
  }
  for(const [a,b,h] of risers){
    garden.extrusion(a,b,low,high,.087,h,0xbfc2c3,0xcfd3d4);
    for(let j=1;j<rows;j++){
      const y=low+j*(high-low)/rows;
      garden.surface(a,b,y-.026,y+.026,h+.011,0x838686);
    }
    for(let j=1;j<3;j++){
      const t=a+(b-a)*j/3;
      garden.surface(t-.02,t+.02,low,high,h+.011,0x949596);
    }
    garden.extrusion(a-.04,b+.04,high-.14,high,.09,h+.03,grout,silver);
  }
  // Enclosed terrace lounge. Glazing reaches the fore edge of its canopy.
  const edge=3.25,width=9.75,depth=2.68;
  garden.extrusion(edge,edge+width,low,low+.42,.16,depth,shade);
  for(let j=0;j<6;j++){
    const a=edge+j*width/6;
    garden.surface(a,a+width/6,low+.42,low+3.17,depth-.099,uv('salon'+(j===2?2:1)));
  }
  for(let j=0;j<=6;j++){
    const a=edge+j*width/6;
    garden.extrusion(a-.043,a+.043,low,low+3.17,depth-.16,depth,ink);
  }
  garden.end(edge,low+.42,low+3.17,.155,depth-.099,uv('a1'));
  garden.end(edge+width,low+.42,low+3.17,depth-.099,.155,uv('a1'));
  canopy(garden,edge,edge+width,low+3.17,depth);

  // Garden and rooftop screen. The upper deck and the garden are distinct
  // landing surfaces. Keep the broad central paths clear on both levels.
  const paving=[[390.56,325.12],[407.95,325.12],[407.95,358.86],[390.68,358.87]];
  roof(paving,low+.026,0x91877b);
  const horizontal=(l,r,b,t,h,c)=>face([[l,h,b],[l,h,t],[r,h,t],[r,h,b]],c);
  for(let i=0;i<20;i++){
    const z0=325.53+1.64*i;
    horizontal(395.16,404.09,z0,z0+1.59,low+.042,[0xbbb3a7,0xbcb4af,0xbfb9b2][i%3]);
    horizontal(398,398.05,z0,z0+1.59,low+.047,0x9e9789);
  }
  // Low hedging, shaped crowns and offset secondary growth. The foliage is
  // opaque, does not require a cutout pass and uses the same frame material.
  function leaves(cx,cz,y,r,h,i,sides){
    const point=(a,n,k)=>[cx+r*n*cos(a),y+h*k,cz+r*n*sin(a)];
    const ring=(level,scale)=>Array.from({length:sides},(_,j)=>{
      const a=2*PI*(j+.24*i+level*.4)/sides;
      return point(a,scale*(1+.13*sin(3*a+i)),level+.055*sin(j*4+i));
    });
    const base=ring(.23,.87),top=ring(.71,1);
    // Gradient of the local ellipsoid. Smooth the outline without making
    // a new batch, an alpha pass, or a branch for every visible leaf.
    const greens=[0x203727,0x29452c,0x36542f,0x3e622e,0x466e30,0x557b37,0x638940,0x77974a];
    const foliage=(u,Y,v,flat)=>{
      const t=(Y-y)/h;
      const normal=flat.clone().set((u-cx)/(r*r),(t-.51)*3.8/h,(v-cz)/(r*r)).normalize();
      if(normal.dot(flat)<.23)normal.lerp(flat,.44).normalize();
      const band=round(5*t+.7*sin(6*u+v*4.41+i)+.55*cos(3.17*i));
      return {normal,color:greens[Math.max(0,Math.min(7,band+1))]};
    };
    const tip=point(i,.18,.99),foot=point(i,.02,0);
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      face([top[j],tip,top[k]],foliage);
      face([base[j],top[j],top[k]],foliage);
      face([base[j],top[k],base[k]],foliage);
      face([foot,base[j],base[k]],foliage);
    }
  }
  for(const [i,[a,b,c,d]] of beds.entries()){
    block(a,b,c,d,low+.015,low+.36,0x686156,0x888375);
    block(a+.1,b-.1,c+.13,d-.13,low+.36,low+.39,0x384e33);
    const n=ceil((d-c)/1.42);
    for(let j=0;j<n;j++){
      const v=c+(d-c)*(j+.5)/n;
      const cx=(a+b)/2+.26*sin(j*15+i);
      const q=j+i;
      leaves(cx,v,low+.27,.81,.73+.26*cos(2*q),q,6);
      if(j%4!==1)continue;
      const big=i===1 && j>3;
      const r=big?1.63:i===3?.91:1.22,h=big?4.1:2.31+.6*cos(q);
      block(cx-.094,cx+.094,v-.094,v+.094,low+.39,low+1.91,0x645143);
      leaves(cx,v,low+1.08,r,h,q,9);
      for(let k=0;k<3;k++){
        const a=q+2*PI*k/3;
        leaves(cx+r*.79*cos(a),v+r*.79*sin(a),low+1.02+k*.27,r*.61,h*.61,q+k,6);
      }
      if(big)for(let k=0;k<5;k++){
        const a=q+2*PI*k/5;
        leaves(cx+r*.85*cos(a),v+r*.85*sin(a),low+3.13+.52*sin(a),r*.49,h*.39,q+k,6);
      }
    }
  }
  // A narrow garden strip interrupted by stone stepping pads, flush with
  // the terrace landing surface. No new collider for small paving joints.
  horizontal(395.28,397.78,327.06,350.3,low+.052,0x78844d);
  for(let i=0;i<18;i++){
    const z=327.91+i*1.22;
    horizontal(395.46,396.55,z,z+.76,low+.056,0xbebfbd);
  }
  for(const [s,w] of [[west,west.length],[north,corner],[south,south.length-joint]]){
    const a=s===south?joint:0;
    const n=ceil(w/1.96);
    s.surface(a+w,a,low-.02,lip,-.19,grout);
    s.cap(a,a+w,lip,-.19,.065,silver);
    s.end(a,low,lip,-.19,.065,grout);
    s.end(a+w,low,lip,.065,-.19,grout);
    for(let j=0;j<=n;j++){
      const t=a+.2+(w-.4)*j/n;
      s.extrusion(t-.032,t+.032,low+.97,low+1.31,-.14,-.072,shade);
    }
    for(let j=0;j<2;j++){
      const y=low+1.12+j*.18;
      s.extrusion(a+.2,a+w-.2,y,y+.046,-.15,-.06,grout,light);
    }
  }
  // Timber louvres shade the service roof. Keep the external perimeter
  // continuous including the indentations, with no duplicate internal faces.
  const screen=[[410.7,329.2],[438.6,329.2],[438.6,348.4],[449.3,348.4],
    [449.3,356.8],[411.7,356.8],[411.7,345.1],[415.8,345.1],
    [415.8,337.3],[410.7,337.3]];
  roof(screen,high+1.986,0x545453);
  for(const [i,p] of screen.entries()){
    const s=strip(p,screen[(i+1)%screen.length]);
    s.surface(0,s.length,high,high+1.986,0,0x454748);
    const n=ceil(s.length/2.74);
    for(let j=0;j<n;j++){
      const t=j*s.length/n;
      s.extrusion(t,t+.135,high,high+2.05,-.044,.118,0x96714d);
    }
    for(let j=0;j<9;j++){
      const y=high+.31+j*.184;
      const c=j%3?0xbc976a:0xb18c64;
      s.surface(0,s.length,y,y+.095,.154,c);
      s.cap(0,s.length,y+.095,.017,.154,0xdeb783);
    }
  }
  for(const [x1,x2,z1,z2] of canopyBays){
    const nx=ceil((x2-x1)/1.18),nz=ceil((z2-z1)/1.23);
    for(let i=0;i<=nx;i++){
      const x=x1+.14+(x2-x1-.28)*i/nx;
      block(x-.139,x+.139,z1+.01,z2-.01,high+1.84,high+2.01,0x856343,0xc2a177);
    }
    for(let i=0;i<=nz;i++){
      const z=z1+.13+(z2-z1-.26)*i/nz;
      block(x1+.01,x2-.01,z-.126,z+.126,high+2.01,high+2.13,0xac8159,0xe1c193);
    }
  }
  const [a,b,c,d]=plant;
  block(a,b,c,d,high-.02,high+1.12,0x8e9b9e,0xc5ced1);
  const vents=strip([a,d],[a,c]);
  for(let i=0;i<3;i++){
    const t=i*2.06+.22;
    vents.surface(t,t+1.82,high+.16,high+.94,.018,ink);
    for(let j=0;j<4;j++){
      const y=high+.25+.18*j;
      vents.surface(t,t+1.82,y,y+.055,.043,0xb3bbc1);
    }
    horizontal(a+.24,b-.24,c+t,c+t+1.76,high+1.135,0x68767e);
  }
  const result=await finish(await png());
  assert.ok(result.tris<15500 && result.bytes<=192*1024,'Noon Square asset budget');
  return result;
}

async function install(){
  const site=squareSite(),asset=await makeSquare(site);
  const {x,z,low,high,upper}=site;
  const local=([u,v])=>[fixed(u-x),fixed(v-z)];
  const rect=([l,r,b,t],h)=>[fixed(l-x),fixed(r-x),fixed(b-z),fixed(t-z),fixed(h)];
  const zEnd=upper.at(-1)[1];
  const headwall=risers.flatMap(([a,b,h])=>[[stepX,zEnd-a],[stepX-h,zEnd-a],
    [stepX-h,zEnd-b],[stepX,zEnd-b]]);
  const coll=[
    {h:fixed(high),pts:[...upper,...headwall].map(local)},
    ...beds.map(b=>rect(b,low+.39)),
    rect([stepX-2.68,stepX,zEnd-13,zEnd-3.25],low+3.385),
    ...canopyBays.map(r=>rect(r,high+2.13)),
    rect(plant,high+1.12)
  ];
  const far=(u,v,y,w,d,Y,c)=>['b',fixed(u-x),fixed(y),fixed(v-z),w,fixed(Y-y),d,0,c];
  const shapes=[
    // On a cold start HLOD samples 46.02 m here, while the loaded landmark
    // samples 48.50 m. Nest the upper tiers into both possible podiums.
    far(439.55,341.13,low-2,62.6,33.1,high,0x7891a5),
    far(473.79,351.81,low-2,6.15,11.9,high,0x90999d),
    // HLOD is centred on the mean of the vertices. Cover only the west
    // strip that it misses and stay inside the real ground-floor footprint.
    far(397.91,342,-5.6,14.41,34.32,low-.46,0x6083a0),
  ];
  installRetail(site,{
    id,name:'눈스퀘어',h:fixed(high+2.13),r:75,near:570,pre:80,ev:400,
    walkableRoof:true,emissiveNight:1.45,coll
  },asset,shapes,'NOON SQUARE');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await install();
