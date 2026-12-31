import {paintKey,stripeFlags} from '../traffic-ext/paint-key.js';
import {taperLoss} from '../traffic-ext/carriageway.js';
import * as stripes from '../traffic-ext/street-lines.js';
import {STATIONS,SAMSEONG,SIDE_STREETS,DIAGONALS} from './station-paint.js';

// East edge of the A4 footway on Sejong-daero, shared by the curb
// mesh and the adjacent lane count. Never extend beyond the survey.
export function sejongKerb(edge,z) {
  if(z<edge[0][0] || z>edge.at(-1)[0])return;
  let k=1;
  while(edge[k][0]<z)k++;
  const [a,l]=edge[k-1],[b,r]=edge[k];
  return l+(z-a)*(r-l)/(b-a);
}

// A directed motorway uses 3.4 m lanes. Keep the through dividers
// parallel as an outside lane opens up. Both edges of the pavement move
// towards the narrower measured axis, including the underside of a deck.
// A normal's third component reserves detail fractions from 12/32 up
// for the width reduction. Survey lane counts occupy the lower fractions.
function motorwayTaper(P,r,packed) {
  const code=packed>>12;
  if(!code || r.c!==0 || !r.o || (r.f&176)!==48)return false;
  if(r.beforeClip)return true;
  const at=[0];
  for(let i=1;i<P.length;i++)
    at.push(at[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const loss=taperLoss(code,at.at(-1));
  for(let i=0;i<P.length;i++) {
    const narrow=loss(at[i]);
    const a=P[i-1]||P[i],b=P[i+1]||P[i],dx=b[0]-a[0],dz=b[1]-a[1];
    const factor=(1-narrow/r.w)/(Math.hypot(dx,dz)||1);
    P[i].n=[-dz*factor,dx*factor,.375+narrow/64];
  }
  r.pts.taper=P.taper=code;
  return true;
}

// RPL1. Carry coordinates on the temporary ribbon only. Sidewalks, ramps and
// the path supplied to traffic and pedestrians keep their original points.
export function setPaint(rp,P,r,paint) {
  const code=lanePattern(rp,P,r,paint);
  if(r.mouth)meetKerb(rp,P,r.mouth);
  return code;
}

// A clipped branch retains its real centreline and node coordinates.
// Move the hidden rows of its rendered strip together, keeping their
// order, the first visible cross-section and the original dash phase.
function meetKerb(rp,P,trim) {
  const i=trim<0?P.length-1:0,step=trim<0?-1:1;
  if(!P[i+step] || rp[i].n || rp.transition)return;
  const [x,z]=P[i],dx=P[i+step][0]-x,dz=P[i+step][1]-z,len=Math.hypot(dx,dz);
  if(!len)return;
  const u=dx/len,v=dz/len,cut=Math.abs(trim);
  const along=([a,b])=>(a-x)*u+(b-z)*v;
  const start=along(rp[i]);
  let j=i;
  const offAxis=([a,b])=>Math.abs((a-x)*v-(b-z)*u)>.05;
  while(rp[j] && along(rp[j])<cut+.25) {
    if(rp[j].n || offAxis(rp[j]))return;
    j+=step;
  }
  if(!rp[j] || start>0 || offAxis(rp[j]))return;
  const end=along(rp[j]);
  for(let k=i;k!==j;k+=step) {
    const p=rp[k],t=(cut-start)*(end-along(p))/(end-start);
    rp[k]=[p[0]+u*t,p[1]+v*t];
  }
  if(!i)rp.arc=(rp.arc||0)+cut-start;
}

function lanePattern(rp,P,r,paint) {
  if(!paint || r.w<5)return 0;
  const original=r.paintPath || r.beforeClip || r.pts;
  const record=paint.get(paintKey(r.c,r.w,stripeFlags(r.c,r.w,r.f),original));
  if(!record)return 0;
  const [packed,a,b]=record;
  const same=(u,v)=>u[0]===v[0] && u[1]===v[1];
  const start=a && same(original[0],P[0]), finish=b && same(original.at(-1),P.at(-1));
  const length=pts=>{
    let s=0;
    for(let i=1;i<pts.length;i++)s+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
    return s;
  };
  function end(i,angle) {
    if(!angle)return;
    if(angle===65535) {
      rp.transition=(rp.transition||0)|(i?2:1);
      return;
    }
    const t=(angle-1)*Math.PI/32767;
    const p=rp[i]=P[i].slice();
    p.n=[-Math.sin(t),Math.cos(t)];
  }
  if(start)end(0,a);
  if(finish)end(P.length-1,b);
  // Non-joined ends still overlap the intersection pavement. That apron
  // precedes the measured path and cannot count towards the first dash.
  if(start||finish) {
    // A portal may cut the original path in two. Preserve only the outside
    // join of each surviving piece and measure the far piece from its end.
    const cut=!start && original!==r.pts ? length(original)-length(P) : 0;
    rp.arc=(packed&4095)/512+cut-Math.hypot(rp[0][0]-P[0][0],rp[0][1]-P[0][1]);
  }
  r.lanes=motorwayTaper(rp,r,packed) ? 0 : (packed>>12)/32;
  return r.lanes;
}

// Four Uiam spans in the 4_-3 RPL1 pack. Keep their dash origins and
// both end rises together when the pack is missing. The geometry key
// includes every vertex, so a rerouted road cannot inherit an old ramp.
const uiamSpans = {
  2657840422: [3717, 1162, 731],
  2407453564: [1209, 948, 1162],
  2989214526: [1930, 1602, 1],
  1911049906: [2443, 1, 1602],
};

// On bridge records the two bearing fields store distances from a known
// abutment. Never override explicit layers or guess across missing tiles.
export function deckPaint(r,P,paint) {
  // Narrow routed ramps use the deck profile but never acquire painted lanes.
  if(r.c>4 || r.beforeClip || (r.w<5 && (r.f&176)!==48))return;
  const uiam = r.b && !r.x && P[0][0] > 64000 && P[0][0] < 66300 && P[0][1] > -37000 && P[0][1] < -35000;
  if(!paint && !uiam)return;
  const key=paintKey(r.c,r.w,r.f,r.pts);
  const record=paint?.get(key) ?? (uiam && uiamSpans[key]);
  if(!record)return;
  const [phase,a,b]=record;
  if(r.w>=5) {
    P.arc=(phase&4095)/512;
    motorwayTaper(P,r,phase);
  }
  if(!r.x && (a || b)) {
    P.approach=true;
    return [a,b].map(n=>n===0 ? undefined : n===1 ? 0 :
      Math.min(r.dh,Math.max(.01,(n-2)*.005)));
  }
}

// Consult the same ground-only neighbours already decoded for sidewalk cuts.
// Ignore shallow merges, overpasses and nearly parallel service lanes.
export function neighbourCrossings(at,dist) {
  return (x,z,ux,uz,d)=>{
    for(const s of at(x,z)) if(s[7]>.1 && Math.abs(ux*s[5]+uz*s[6])<.5)
      d=Math.min(d,dist(x,z,s[0],s[1],s[2],s[3])-s[4]-1.5);
    return d;
  };
}

// Fit the 2020 Samseong movement endpoints to the current approaches.
// The later diversion has different stop lines and crosses the original
// zebras. Keep separate survey versions out of the same intersection.
function samseong(hd,{stops,crossings,bars}) {
  // Preserve HDR1 row numbers. The ASEM crossing fit shares the west tile.
  hd.crossings=hd.crossings.map((p,i)=>crossings.includes(i)?null:p);
  hd.stops=hd.stops.map((p,i)=>stops.includes(i)?null:p).concat(bars);
  const outside=([x,z,X,Z])=>Math.hypot(x+X-15030,z+Z-12788)>106;
  if(hd.border)hd.border=hd.border.filter(p=>p.length!==4 || outside(p));
  const other=(hd.survey?.paths||[]).filter(p=>outside([p[1],p[2],p.at(-2),p.at(-1)]));
  hd.survey={...hd.survey,paths:other.concat(SAMSEONG)};
  if(hd.city)hd.city=hd.city.filter(outside);
  if(hd.lanes)hd.lanes=hd.lanes.filter(outside);
}

// ASEM Tower crossing during the Yeongdong-daero works. On the two
// separated carriageways the old boxes stop in traffic. Only extend
// their original survey axes to the current kerbs. Keep the HDR1
// records, elevation, two staggered pairs and distances to stop bars.
// tests/road-paint.mjs reprojects all six rows on the source paths.
function workZone(ch,hd) {
  // Mojeongyo. See scripts/fit-mojeongyo-crossings.mjs. Preserve the HD traffic layer.
  if(hd && ch?.tx===0 && ch.tz===-1 && medianSignature(ch,hd)===3402734698)return {
    ...hd,crossings:Object.assign(hd.crossings.slice(),{
      3:[100.491879,-271.606385,0.994478,0.104945,4.45,2.354144],
      4:null,
      5:[122.814902,-269.28093,0.994863,0.101231,4.15,2.383712],
      6:null,
      7:[126.20572,-310.537257,-0.999133,-0.041631,4.9,2.403123],
      8:null,
      9:[104.852619,-311.052375,-0.998752,-0.049938,5.05,1.3],
      10:[101.865088,-311.201752,-0.998752,-0.049938,5.05,1.3],
      12:[115.367883,-321.670681,0.025097,-0.999685,3.95,1],
      13:[115.30303,-319.087372,0.025097,-0.999685,3.95,1.1],
      14:[112.51636,-260.680857,0.045928,-0.998945,4.5,2.389548],
      15:null
    }),stops:Object.assign(hd.stops.slice(),{
      12:[94.02117,-268.317293,94.850237,-276.173669],
      16:[116.215792,-254.051573,108.224234,-254.419],
      18:[134.275205,-314.604843,133.908852,-305.812472]
    })
  };
  if(!hd || ch?.tx!==14 || ch.tz!==12 || medianSignature(ch,hd)!==3493406944)return;
  const crossings=hd.crossings.slice(), stops=hd.stops.slice();
  for(const [i,d,r] of [[34,-9.2485,11.01],[35,-8.8257,11.01],[36,8.9366,11.03],[37,-9.5027,11.04]]) {
    const [x,z,u,v,,h]=crossings[i];
    crossings[i]=[x+v*d,z-u*d,u,v,r,h];
  }
  stops[24]=[7407.897,6119.281,7427.371,6111.159];
  stops[25]=[7370.948,6095.726,7351.629,6104.210];
  return {...hd,crossings,stops};
}

// End a side street just inside the through pavement. Otherwise its
// overhang can surface through a sloping carriageway and hide dashes.
// Both arms must meet at the actual ground node, face opposite ways
// and provide asphalt under both corners of the narrower strip.
function sideMouth(r,ways,nearby) {
  // Only extend the side-arm trim to demonstrably resampled strips.
  // A clipped path of the same or shorter length is ambiguous here.
  if(r.paintPath && r.pts.length<=r.paintPath.length)return;
  const path=wholeStreet(r);
  if(!path)return;
  const slip=r.f===2;
  let found;
  for(const end of [false,true]) {
    const [x,z]=path.at(end?-1:0),[X,Z]=path.at(end?-2:1);
    const len=Math.hypot(X-x,Z-z);
    if(len<8)continue;
    const u=(X-x)/len,v=(Z-z)/len;
    let depth=Infinity,arms=0,sign=0;
    for(const s of nearby(x,z)) {
      if(s[9] || s[8]>4 || ways[s[7]]===r)continue;
      const a=s[0]===x && s[1]===z?1:s[2]===x && s[3]===z?2:0;
      if(!a)continue;
      const road=ways[s[7]];
      const dot=Math.abs(u*s[5]+v*s[6]),cross=u*s[6]-v*s[5];
      // An outbound service lane can leave a flared two-way street.
      // The narrow arm still governs the cut across the entire mouth.
      const through=slip ? road.c===3 && !road.f && s[4]>=7 && dot<.08 :
        road.c===1 && road.f===2 && s[4]>8 && dot<=.06;
      const source=through && wholeStreet(road);
      let run=Math.hypot(s[0]-s[2],s[1]-s[3]);
      // The first sampled piece can end before the corner even
      // though its intact source segment continues past both kerbs.
      if(source && road.paintPath) {
        const [A,B]=source.at(a===1?0:-1);
        const [C,D]=source.at(a===1?1:-2);
        if(A===x && B===z)run=Math.hypot(C-A,D-B);
      }
      if((arms&a) || sign*cross<0 || !source || road.t || run<r.w/2+1) {
        arms=0;
        break;
      }
      arms|=a;
      sign=cross;
      depth=Math.min(depth,(s[4]-.18-dot*r.w/2)/Math.sqrt(1-dot*dot));
    }
    if(arms!==3 || len<=depth+1)continue;
    if(found || path.length===2 && len<2*depth+3)return;
    found=end?-depth:depth;
  }
  return found;
}

// Separate driveways with verified zebra approaches from the many
// parking aisles drawn under sidewalks. This is physical pavement, so
// it must not depend on HD pack availability or request order.
export function entrances(ch,ways,nearby) {
  const {entrances:keys,opening}=STATIONS[ch.tx+','+ch.tz]||{};
  if(nearby && ways.some(r=>r.c===1 && r.f===2 && r.w>16 || r.c===3 && !r.f && r.w>=14)) {
    for(const r of ways)if(r.c===4 && (!r.f || r.f===2) && !r.t &&
        r.w>7 && r.w<12 && r.pts.length>=2) {
      const depth=sideMouth(r,ways,nearby);
      if(depth)r.mouth=depth;
    }
  }
  if(keys)for(const r of ways)if(r.c===5 && (!r.f || r.f===2) && !r.paintPath) {
    const key=paintKey(r.c,r.w,r.f,r.pts);
    if(keys.includes(key))r.entrance=opening?.[0]===key ? opening.slice(1) : true;
  }
}

// The Han bridge filter inserts samples every eight metres even on a
// street that was not cut. Match its source key only when the entire
// original path survives, including the two ends and every bend.
function wholeStreet(r) {
  if(r.beforeClip)return;
  const p=r.pts,q=r.paintPath;
  if(!q)return p;
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  if(!same(p[0],q[0]) || !same(p.at(-1),q.at(-1)))return;
  let j=0;
  for(const point of p)if(same(point,q[j]) && ++j===q.length)return q;
}

// At a shallow urban fork the through lanes must keep their dashes.
// Clip only the two facing kerb lines, where they enter the other carriageway.
// The centre-dash bits are unused on ordinary one-way roads.
export function forkEdges(hd,ch,worker) {
  const fit=ch && MEDIANS[ch.tx]?.[ch.tz];
  const station=ch && STATIONS[ch.tx+','+ch.tz];
  const rows=hd && (fit ? medianSignature(ch,hd)===fit[0] : ch?.tx===0 && ch.tz===19) && new Map();
  const windows=rows && Array.isArray(fit?.[10]) && fit[10];
  let extra;
  const arms=new Map();
  // The last metres of both 501s are projected from the west tile.
  // Do not repeat the estimated stripes on the east side up to B3.
  let seam;
  function add(P,r,base) {
    if(marks?.station?.islands && ch.tx===-1 && ch.tz===-3 && !r.beforeClip && r.f===2) {
      const key=paintKey(r.c,r.w,r.f,r.pts);
      if(key===4048726199 || key===1221121847) {
        const n=r.w>16?5:3;
        for(let i=0;i<P.length;i++)if(P[i][0]<-494)(seam??=[]).push(base+i*n,n);
      }
    }
    // The measured 501s belong to the two through arms. Both must be
    // present before replacing the slip's estimated centre and dividers.
    const path=(routes || measured) && wholeStreet(r);
    if(routes && path && (busArms ?
      (r.f===6 || r.f===2) && r.c===1 && r.w>16 : through ?
      (r.f===2 || !r.f) && r.c<=2 && r.w>8 : r.f===2 && r.w>16)) {
      const key=paintKey(r.c,r.w,r.f,path);
      for(const {route,spans} of routes) {
        const keys=route?.keys||connector[1],k=keys.indexOf(key);
        if(k<0)continue;
        // Select whole rows. A long road can continue past the last
        // surveyed cross-section. Preserve that tail on either bearing.
        let i=0,j=P.length;
        if(route && !route.cut) {
          const outside=([x,z])=>x<route.minX || z<route.minZ || z>route.maxZ;
          while(i<j && outside(P[i]))i++;
          while(j>i && outside(P[j-1]))j--;
        }
        const columns=r.w>16?5:3;
        spans[k]=j-i>=2 && [base+i*columns,base+j*columns];
        if(keys.every((_,j)=>spans[j])) {
          const [start,end]=spans[0];
          const paths=route?.paths||connector.slice(2);
          (marks.undivided??=[]).push({start,end,support:spans.slice(1),paths,replace:route && spans,
            kerbs:route?.footway && spans.slice(1),
            dashZ:route?.dashZ,bearing:route?.bearing,cut:route?.cut,
            dividers:route===dividers?dividers:undefined});
        }
      }
    }
    if(measured && path && !r.f && r.c>=2 && r.c<=4 && r.w>7 && r.w<16) {
      const paths=measured.get(paintKey(r.c,r.w,r.f,path));
      if(paths) {
        const end=base+P.length*3;
        // Both 515s are part of this survey. Clear the two procedural
        // edges only after the complete measured arm has landed.
        const kerbs=paths===kerbed ? [[base,end],[base+2,end]] : undefined;
        (marks.undivided??=[]).push({start:base,end,paths,kerbs});
      }
    }
    if(rows && (fit ? r.f===2 && !r.beforeClip : r.c===1 || r.c===4))
      rows.set(paintKey(r.c,r.w,r.f,r.pts),[base,P.length]);
    if (!r.o || !r.c || r.c>2 || r.u || r.v || r.b || r.t || r.beforeClip || r.w<=7 || r.w>=12.9) return;
    for(const s of [1,-1]) {
      const n=s>0?0:r.pts.length-1,[x,z]=r.pts[n],[u,v]=r.pts[n+s];
      const len=Math.hypot(u-x,v-z);
      if(len<10) continue;
      const k=x+','+z+','+s, group=arms.get(k)||[];
      group.push({x,z,dx:(u-x)/len,dz:(v-z)/len,len,edge:r.w/2-.52,s,
        i:base+(s>0?0:3*(P.length-1))+1});
      arms.set(k,group);
    }
  }
  function apply(road) {
    const {pos,col}=road;
    if(seam)for(let i=0;i<seam.length;i+=2)for(let j=seam[i];j<seam[i]+seam[i+1];j++)
      col[3*j+2]|=(128<<8)|(64<<16);
    if(rows) {
      if(fit)(fit[11]?corridor:paired)(rows,fit,road,extra);
      else sadang(rows,hd,road);
    }
    for(const pair of arms.values()) {
      if(pair.length!==2) continue;
      const [a,b]=pair,d=a.dx*b.dx+a.dz*b.dz,h=a.dx*b.dz-a.dz*b.dx;
      if(d<.78 || d>.965) continue;
      const u=(a.edge*d+b.edge+.52)/Math.abs(h),v=(b.edge*d+a.edge+.52)/Math.abs(h);
      if(u+1.6>a.len || v+1.6>b.len) continue;
      cut(a,u,Math.sign(h));cut(b,v,-Math.sign(h));
    }
    function cut({i,s,x,z,dx,dz,len},end,side) {
      for(let j=0;j<Math.ceil(len/3);j++,i+=s*3) {
        const t=(pos[3*i]-x)*dx+(pos[3*i+2]-z)*dz;
        const level=Math.min(3,Math.round(1.5+(end-t)*.67));
        if (level<=0) break;
        const k=3*(i-s*side)+2;
        col[k]=(col[k]|0)|(level<<6);
      }
    }
  }
  // Two cross sections per window. Reserve them before packing the arrays
  // so the worker never needs a second copy of a tile or extra triangles.
  const reserve=windows && (B=>{
    if(!fit[1].every((k,r)=>rows.get(k)?.[1]===windows[r][0]))return;
    extra=B.p.length/3;
    for(const [r,[,a,b]] of windows.entries())for(const row of [a,b]){
      const start=rows.get(fit[1][r])[0]+3*row;
      for(let j=start;j<start+3;j++)
        B.v(B.p[3*j],B.p[3*j+1],B.p[3*j+2],0,1,0,[0,0,0]);
    }
  });
  // Keep the national records unchanged for traffic. If a road, crossing
  // or stop has moved, the extra station fit automatically falls away.
  let marks=workZone(ch,hd);
  if(station && hd && stationSignature(ch,hd)===station.sig &&
      (!station.corridor || station.corridor===streetSignature(ch,hd,!!(station.stopPairs || station.approach)))) {
    marks={...(marks||hd),station};
    if(station.works)samseong(marks,station.works);
    // A narrow slip can have bands deeper than the road is wide.
    // Keep HDR1 indices and traffic's original records intact.
    if(station.rotated)marks.crossings=hd.crossings.map((p,i)=>station.rotated.includes(i)?null:p);
    // Preserve the survey and its indices for traffic. A side
    // crossing can be deeper than the narrow road is wide. The
    // longer axis of its bounding rectangle then follows traffic.
    if(station.bands) {
      marks.crossings=marks.crossings.slice();
      for(const [i,...row] of station.bands)marks.crossings[i]=row;
    }
  }
  const laneSet=marks?.station?.undivided;
  const measured=laneSet && new Map();
  let kerbed;
  if(laneSet)for(const [sig,key,...paths] of [laneSet,...marks.station.branches||[]])
    if(stripeSignature(ch,hd,paths)===sig)measured.set(key,paths);
  const connector=marks?.station?.connector;
  // Earlier street-lines workers replace the bus paint as well.
  const dividers=worker?.slip && stripes.DIVIDER_MASK && marks?.station?.dividers;
  const through=dividers || marks?.station?.through;
  const busArms=stripes.BUS_DASH && marks?.station?.busArms;
  // One road can support two independently surveyed approaches. A
  // missing trace or a stale signature must only revoke its own rows.
  const routes=through || connector || busArms ? [] : null;
  if(busArms) {
    // The blue lines need both opposing bus carriageways. A stale
    // median must not remove the independent guides in the junction.
    if(marks.station.busSig===streetSignature(ch,hd,true))for(const route of busArms) {
      if(stripeSignature(ch,hd,route.paths)===route.sig)routes.push({route,spans:[]});
    }
  } else if(through) {
    // Older modules recognise 'continuation' without the new corner.
    // Expose that name only after both the worker and the survey match.
    const north=marks.station.forecourt || marks.station.continuation;
    for(const route of [through,north])if(route) {
      // A cached worker may predate the new shoulder, stop bar or
      // paint budget. Keep the old kerb and dividers together then.
      const fit=(route!==north || worker?.forecourt && stripes.FORECOURT_SPAN && north.corner) &&
        stripeSignature(ch,hd,route.paths)===route.sig;
      if(fit)routes.push({route,spans:[]});
      if(route===north)marks.station=fit ?
        {...marks.station,continuation:north,verge:[...marks.station.verge,north.corner]} :
        {...marks.station,continuation:null,verge:marks.station.verge?.slice(0,3)};
    }
    const bay=marks.station.turnBay;
    if(bay) {
      // Requires the same western shoulder as the forecourt and a
      // worker which can reclaim redundant crossing edge vertices.
      if(worker?.turnBay && marks.station.continuation && bay.footway &&
        stripeSignature(ch,hd,bay.paths)===bay.sig) {
        routes.push({route:bay,spans:[]});
        const {footway}=bay,walks=marks.station.walks.slice();
        for(const [i,...row] of footway.walks)walks[i]=row;
        marks.station={...marks.station,walks,islands:[footway.island],aprons:footway.aprons,
          verge:[...marks.station.verge,footway]};
      }
      else marks.station={...marks.station,turnBay:null};
    }
  } else if(connector && stripeSignature(ch,hd,connector.slice(2))===connector[0])
    routes.push({spans:[]});
  // Only a worker that can compact the Gwanghwamun crossing meshes
  // has room for the extra arm without dropping a cycle crossing.
  if(measured && worker?.kerbed && marks.station.verge?.[4] && marks.station.kerbed) {
    const [sig,key,...paths]=marks.station.kerbed;
    if(sig===stripeSignature(ch,hd,paths))measured.set(key,kerbed=paths);
  }
  const streets=ch && SIDE_STREETS[ch.tx+','+ch.tz];
  if(streets && hd?.survey?.medians?.length && streetSignature(ch,hd)===streets[0])
    marks={...(marks||hd),streets:streets.slice(1)};
  const diagonals=ch && DIAGONALS[ch.tx+','+ch.tz];
  return {add,apply,fitted:!!(rows || fit),reserve:reserve||null,marks,diagonals};
}

// Sadang. A short east arm ends inside the northbound roadway. Two HD
// 501/111 chains run straight past it. The 22 and 15.6 m bus ribbons
// overlap, so use one transverse paint frame on both. Keep all mesh,
// collision and outer turn geometry. Match the complete original paths.
function sadang(roads,hd,{pos,col,uv,detail}) {
  const keys=[962218763,2574403871,2027883435,779270477,2892074347];
  if(!keys.every(k=>roads.has(k)))return;
  const inRoad=(x,z,u,v)=>Math.min(x,u)<357 && Math.max(x,u)>317 &&
    Math.min(z,v)<9775 && Math.max(z,v)>9610;
  if(hd.stops?.some(a=>a && inRoad(...a)) || hd.crossings?.some(a=>{
    if(!a)return false;
    const [x,z,,,w,h]=a,r=Math.hypot(w,h);
    return inRoad(x-r,z-r,x+r,z+r);
  }))return;
  const stop=hd.stops?.find(a=>a && a[0]===339.4 && a[1]===9608.6 && a[2]===342.6 && a[3]===9608.8);
  if(!stop || !hd.lanes)return;
  for(const s of [1,-1]) {
    let end=9610,last;
    const lanes=[];
    for(const a of hd.lanes) if(a && a[4]===501 && a[5]===111 &&
       Math.abs(a[0]-336)<5 && Math.abs(a[2]-336)<5 && (a[3]-a[1])*s>0)
      lanes.push(s>0?a:[a[2],a[3],a[0],a[1]]);
    for(const [x,z,u,v] of lanes.sort((a,b)=>a[1]-b[1])) {
      if(v<=end || (last===undefined?z>end:z!==end || x!==last))continue;
      end=v; last=u;
    }
    if(end<9775)return;
  }
  for(const key of keys.slice(0,3)) {
    const [i,n]=roads.get(key), step=key===2027883435 ? 3 : 5;
    for(let j=i;j<i+n*step;j+=step){
      const row=pos[3*(j+(step>>1))+2];
      for(let m=0;m<step;m++){
        const h=j+m,x=pos[3*h],z=pos[3*h+2],dz=z-9660.9;
        // Outer kerbs from the three straight source segments. Ease
        // back to the separated section at the HD 91 merge (z=9726.5).
        const east=353.4-(dz<0?1/75.4:1.3/38.8)*dz,west=320.4-3.8/121.8*(z-9586.9);
        const b=Math.min(1,Math.max(0,(z-9672.3)/54.2)), mid=(east+west)/2;
        const center=mid+(east-21.5-mid)*b*b*(3-2*b);
        uv[2*h]=3.52*(x-center)/(x<center?center-west:east-center);
        uv[2*h+1]=(9785-row)/5;
        // 17.6 m median to kerb, four HD through lanes per direction.
        detail[h]=176*16+2+4/32;
        if(step===3 ? m>0 : m>=(z<9620?2:3))
          col[3*h+1]=Math.min(1,Math.max(0,Math.min(z-stop[3]+10.85,9786.7-z)/24));
      }
    }
  }
}

// Offline fits from scripts/build-road-medians.mjs. Change neither the
// route graph nor the two overlapping road surfaces. Invalidate the fit
// if a side street, island, stop or even one HD centre segment changes.
// Rows start with a tile checksum, path keys, origin and unit axis.
// Then either paired widths and windows, or a corridor profile and
// masks for existing projected dashes. HD links are checked offline.
export const MEDIANS={
  14:{13:[798755415,[2344292750,3640270382],7030.1,6846.3,.3981158,.9173352,107,3,
    [[45.11,112.558,-5.702,.0057422,10.7,0,2]],null,[[44,11,40,1137],[98,30,59,1233]]]},
  "-1":{"-2":[2227462288,[24620080,2295332707,2451313982,4119216388],
    -81.3,-930.9,0.02189544,0.99976027,196.199,-3.65358,-0.00488337,-0.0047064,0.7432881,
    [872956892,[[134,5,1553],[53,3,881],[43,3,1153.125],[15,3,1009.125]],67,254,270,266.15,75,88.5,246.4,220,6.59,
      [[111,28],[217,0],[270,28]],[[102,28],[144,0],[177,16],[183,0],[214.5,8],[270,28]],
      [[81,108,-1,1.2,0,0.04],[145,179,-14,-12,0.75,0],[179,210,-11,-9,-0.93,0.03]]]]},
  "-12":{19:[3662814837,[2979103663,952757524],
    -5552.519,9853.588,-.9866702,.1627326,67,2,[[0,99.594,0,0,6.816,-.0028011,1.5]]]},
  "-7":{12:[3460404580,[3026765541,3898871425,1910096454],
    -3338.5,6447.7,.0418855,-.9991224,55,2,
    [[11.4,77.717,-3.488,.0041417,7.303,0,3],[109.117,156.484,-1.171,-.022663,7.345,0,3]],0]}
};
function geometrySignature(ch,layers,walks=false) {
  let h=0;
  for(const r of ch.roads) {
    // 2.4 m paths to the porches of estates never touch a street fit.
    // Nor do the 2.7 and 3 m paths added on river banks.
    if(r.c===7 && (Math.abs(r.w-2.4)<.01 || Math.abs(r.w-2.7)<.01 || Math.abs(r.w-3)<.01))continue;
    // Street fits depend on the shape and direction of a large road.
    // A change of bus designation elsewhere in the tile cannot move a
    // crossing. Keep explicit continuation bits and every median key.
    const f=r.flags;
    const w=r.c===7 && (Math.abs(r.w-2.5)<.01 || Math.abs(r.w-3.1)<.01 || Math.abs(r.w-2.1)<.01)?2.6:r.w; // paved footways of estates, cycle paths
    const flags=walks && r.c>0 && r.c<=3 && r.w>=9 && f<=10?f&~12:f;
    h=Math.imul(h^paintKey(r.c,w,flags,r.pts),16777619);
  }
  for(const a of layers) {
    if(!a)return;
    for(const row of a) {
      if(!row)return;
      for(const v of row)h=Math.imul(h^Math.round(v*1e4),16777619);
    }
  }
  return h>>>0;
}
export function medianSignature(ch,hd) {
  return geometrySignature(ch,[hd.stops,hd.crossings,hd.bumps,hd.lanes]);
}
// A change to one corridor must not revoke an independent set of
// stripes on a different street in the same tile. Include the road
// shape, crossing and bump masks, and every lane reaching the approach.
export function stripeSignature(ch,hd,paths) {
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const row of paths)for(let i=1;i<row.length;i+=2) {
    const x=row[i],z=row[i+1];
    l=Math.min(l,x-6);r=Math.max(r,x+6);
    t=Math.min(t,z-6);b=Math.max(b,z+6);
  }
  const lanes=hd.lanes?.filter(row=>row && Math.max(row[0],row[2])>=l &&
    Math.min(row[0],row[2])<=r && Math.max(row[1],row[3])>=t && Math.min(row[1],row[3])<=b);
  return geometrySignature(ch,[hd.stops,hd.crossings,hd.bumps,lanes],true);
}
// Do not discard measured walking routes because a distant lane style
// has changed. Stops and crossing shapes are part of the fit. The two
// yellow endpoints at a U-turn are checked separately when used.
export function stationSignature(ch,hd) {
  return geometrySignature(ch,[hd.stops,hd.crossings],true);
}
export function streetSignature(ch,hd,junction=false) {
  const survey=hd.survey;
  const layers=[hd.stops,hd.crossings,survey?.medians,hd.border?.filter(p=>p.length===4)||[]];
  // A stop-to-stop fit depends on opposing A2 lanes, bus flags and clear
  // space between the platforms. Older tiles can have the same median
  // vertices but different side widths or no reference points at all.
  if(junction) {
    if(!hd.movements || !survey?.medians || !survey.platforms)return;
    layers.push(hd.movements,hd.city?.filter(p=>p[4]===14)||[]);
    for(const m of survey.medians)
      layers.push([[m.length,m.refs?.length??-1,...(m.sides||[])]],m.refs||[]);
    for(const p of survey.platforms)layers.push([[p.profile.length]],p.profile);
  }
  return geometrySignature(ch,layers,!junction);
}
function paired(roads,[,keys,x,z,dx,dz,half,count,sections,clip,windows],{pos,uv,col,detail,idx},extra) {
  if(windows && extra==null)return;
  const sides=keys.map(k=>roads.get(k)),edge=half*.02;
  for(const [r,side] of sides.entries()) {
    if(!side)return;
    const [base,N]=side,[,from,to,expected]=windows?.[r]||[N,0,N-1];
    const [i,n]=sides[r]=[base+3*from,to-from+1];
    for(let j=i;j<i+3*n;j++){
      if(windows && detail[j]!==expected)return;
      if((detail[j]&15)!==1 || (col[j*3+2]&255)>=4 ||
        (detail[j]%1 && detail[j]%1!==count/32))return;
    }
  }
  // A single ribbon can continue past both ends of this approach. Share
  // positions but never interpolate material flags across the cut.
  if(windows)for(const [i,n] of sides)for(const lo of [i,i+3*(n-1)]){
    for(let j=lo;j<lo+3;j++){
      const t=extra+j-lo;
      detail[t]=detail[j];
      uv.set(uv.subarray(2*j,2*j+2),2*t);
      col.set(col.subarray(3*j,3*j+3),3*t);
      col[3*t+1]=0;
    }
    for(let k=0;k<idx.length;k+=3){
      const a=idx[k],b=idx[k+1],c=idx[k+2];
      if(lo===i ? Math.min(a,b,c)>=lo : Math.max(a,b,c)<lo+3)continue;
      for(let t=k;t<k+3;t++)if(idx[t]>=lo&&idx[t]<lo+3)idx[t]+=extra-lo;
    }
    extra+=3;
  }
  for(const [i,n] of sides)for(let j=i;j<i+3*n;j++){
    const X=pos[j*3]-x,Z=pos[j*3+2]-z,s=X*dx+Z*dz,t=Z*dx-X*dz;
    if(clip!=null && s<clip+3){
      if(s>=clip)col[j*3+1]=0;
      continue;
    }
    let best=-Infinity,active;
    for(const w of sections){
      const dist=Math.min(s-w[0],w[1]-s);
      if(dist>best){best=dist;active=w;}
    }
    const [,,mid,rate,radius,growth,fade]=active;
    const u=edge*(t-mid-s*rate)/(radius+s*growth);
    uv[2*j]=clip==null?u:Math.min(edge,Math.max(-edge,u));
    uv[2*j+1]=s*.2;
    detail[j]=half*16+count/32;
    col[j*3+1]=Math.min(1,Math.max(0,(best*fade+10.3)/24));
  }
}

// Only the middle of a long avenue belongs to this fit. Verify the original
// HD divider slots before writing, including at the projection budget cap.
function corridor(roads,[,keys,x,z,dx,dz,turn,mid,before,after,k,controls],{pos,uv,col,detail}) {
  const [sig,sizes,start,cut,end,exit,north,enter,stop,taper,phase,positive,negative,shifts]=controls;
  const sides=keys.map(key=>roads.get(key));
  let slots=0;
  for(const [r,[n,step,code]] of sizes.entries()){
    const side=sides[r];
    if(!side||side[1]!==n)return;
    for(let j=side[0];j<side[0]+step*n;j++){
      if(detail[j]!==code)return;
      slots=Math.imul(slots^(col[3*j+2]&255),16777619);
    }
  }
  if((slots>>>0)!==sig)return;
  for(const [r,[i,n]] of sides.entries()){
    const step=sizes[r][1];
    for(let j=i;j<i+step*n;j++){
      const X=pos[j*3]-x,Z=pos[j*3+2]-z,s=X*dx+Z*dz,d=Z*dx-X*dz;
      // The plaza is pedestrian space. The old connector across it
      // happened to hide the material change. Use the stop line itself.
      if(s<start && (r===0 || r===3))
        col[3*j+1]=Math.min(col[3*j+1],Math.max(0,(10.3+(start-4-s)*3)/24));
      if(s<start||s>end)continue;
      const b=3*j+1;
      if(r===3){if(s>north)col[b]=0;continue;}
      if(r===2||s>cut){
        col[b]=Math.max(0,Math.min(col[b],(10.3+(s-exit)*3)/24));
        continue;
      }
      const center=mid+(s-turn)*(s<turn?before:after);
      uv[2*j]=(d-center)*k*.2;
      uv[2*j+1]=(s+phase)*.2;
      detail[j]=1552.125;
      const gate=Math.min(s-enter,(r?taper:stop)-s);
      col[b]=Math.min(1,Math.max(0,(10.3+gate*2.6)/24));
      // G encodes distance, not colour. Lower the kerb at the entrance
      // while keeping J above 13.5 at the last divider so it stays dashed.
      if(r && Math.abs(s-turn)<6.2){
        if((j-i)%step===1)col[b]=1.11;
        if((j-i)%step===0&&Math.abs(s-turn)<4)col[b]=.065;
      }
      for(const [to,mask] of d>-2?positive:negative)if(s<to){col[b+1]=(col[b+1]&~255)|mask;break;}
    }
  }
  // Only end phase on existing HD strips. Never move or hide a triangle.
  for(let j=Math.max(0,detail.length-4096);j<detail.length;j++)if(detail[j]===4){
    const X=pos[j*3]-x,Z=pos[j*3+2]-z,s=X*dx+Z*dz,d=Z*dx-X*dz;
    for(const [a,b,l,h,v,slope] of shifts)
      if(s>a&&s<b&&d>l&&d<h)uv[j*2+1]+=v+slope*(s-a);
  }
}

// Verified SXWK patches. Each drop pairs a mapped crossing with one conflicting
// estimate. Lifts in mm at the left, middle and right of a sloping road.
export const CROSSING_FITS={
  // Yongsan station. OSM 849367528 crosses both halves of Hangang-daero
  // 23-gil once. The 5.2 m side arm produces a second bar and zebra.
  '-3':{8:{
    drop:[[1822098058,3512329336],[3181425960,1486808344]],
    lift:[[4043300066,[42,37,0]],[673977927,[0,10,10]]]
  }}
};

// scripts/fit-station-crossings.mjs checks diagonal corners, width, length
// and stop/one-way flags. The near worker uses 3 columns x 4 rows here.
export function fitCrossings(road,start,{drop,lift}) {
  const {detail:d,uv,pos:p,col:c}=road, pads=new Map();
  for(let i=start;i+11<d.length;i++) {
    if(d[i]!==2 || uv[2*i]>=0 || uv[2*i+1]!==0 || uv[2*i+2]!==0)continue;
    const j=i+11;
    if(d[j]!==2 || uv[2*j]!==-uv[2*i])continue;
    const type=+(c[3*i+1]>.5)+2*(c[3*i+2]>.5);
    const key=paintKey(2,uv[2*j],type,[p[3*i],p[3*i+2],p[3*j],p[3*j+2],uv[2*j+1]]);
    pads.set(key,i);
    i=j;
  }
  for(const [key,mm] of lift){
    const i=pads.get(key);
    if(i!=null)for(let k=0;k<12;k++)p[3*(i+k)+1]+=mm[k%3]*.001;
  }
  // Missing survey or mismatched pair: retain the original estimates.
  if(!drop.every(([real])=>pads.has(real)))return;
  for(const [,key] of drop){
    const i=pads.get(key), ix=road.idx;
    if(i==null)continue;
    const k=ix.indexOf(i);
    if(k<0 || k+36>ix.length || !ix.subarray(k,k+36).every(v=>v>=i && v<i+12))continue;
    ix.copyWithin(k,k+36);
    road.idx=ix.subarray(0,ix.length-36);
  }
}

// The national bake requires identical widths and no third arm. Locally we
// can also align the dashes through driveways and modest changes of width.
// Only adjust longitudinal texture coordinates. Never move a baked seam.
export function alignDashes(ribbons,turns,uv) {
  const nodes=new Map(), paths=[];
  for(const path of ribbons) {
    const {r,P,n,start,count}=path;
    if(count<2 || turns.has(r) || r.beforeClip)continue;
    path.fixed=P.arc!=null;
    path.ends=[];
    paths.push(path);
    for(const end of [0,1]) {
      const p=r.pts,i=end?p.length-1:0,j=end?i-1:1;
      const [x,z]=p[i],dx=p[j][0]-x,dz=p[j][1]-z;
      const q=end?P.length-1:0,ext=Math.hypot(P[q][0]-x,P[q][1]-z);
      const id=Math.round(x*10)*16777216+Math.round(z*10);
      const node={path,end,dx,dz,len:Math.hypot(dx,dz),k:2*(start+n*q)+1,ext:end?-ext:ext};
      if(!nodes.has(id))nodes.set(id,[]);
      nodes.get(id).push(node);
      path.ends.push(node);
    }
  }
  for(const arms of nodes.values()) {
    if(arms.length!==2)continue;
    const [a,b]=arms,p=a.path.r,q=b.path.r;
    // A change of the bus paint flag alone does not reset dash spacing.
    if(p===q || p.c!==q.c || ((p.f^q.f)&~4) || a.path.count!==b.path.count ||
       Math.abs(p.w-q.w)>Math.min(1.2,.06*p.w,.06*q.w) || p.o && a.end===b.end ||
       a.dx*b.dx+a.dz*b.dz>=-.985*a.len*b.len)continue;
    a.other=b;
    b.other=a;
  }
  const queue=paths.filter(p=>p.fixed);
  function spread() {
    while(queue.length)for(const a of queue.pop().ends) {
      const b=a.other;
      if(!b || b.path.fixed)continue;
      const p=b.path,arc=5*uv[a.k]+a.ext;
      const diff=(a.end===b.end?3-arc:arc)-5*uv[b.k]-b.ext;
      const shift=(diff-8*Math.round(diff/8))/5;
      for(let i=2*p.start+1;i<2*(p.start+p.n*p.P.length);i+=2)uv[i]+=shift;
      p.fixed=true;
      queue.push(p);
    }
  }
  spread();
  for(const p of paths)if(!p.fixed) {
    p.fixed=true;
    queue.push(p);
    spread();
  }
}
