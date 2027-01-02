// KTX forecourts and station approach props from the original game. Door
// and platform data retain their surveyed or estimated source status. The
// station building, collision, passengers and vehicle movement stay with
// their owners. This provider only emits the non-interactive fixtures.
import { BoxGeometry } from 'three';
import { isBldg,pip,run,segD } from '../../../src/street-props.js';
import { FIX_SLIDE,SHELTER_DEPTH,SHELTER_LEN,SIGN_DX } from '../../../src/props/bus-stop-placement.js';
import { make as makeForecourt,SPAN,DEPTH } from '../../../public/props/ktx-forecourts.js';
import { make as makeFront,LABELS,RANGE,SEARCH } from '../../../public/props/station-fronts.js';
import { make as makeTerminal,mid,BAY_L } from '../../../public/props/terminal-bays.js';
import { TERMINAL_BAYS } from '../../../public/props/terminal-bays-data.js';
import { readFileSync } from './build-inputs.mjs';
import { manifest } from './terrain.mjs';
import { sitePlacement,siteRoads,solidSite } from './site-geometry.mjs';

const deps={isBldg,pip,run},unit=new BoxGeometry();
const data=key=>JSON.parse(readFileSync(new URL('../../../public/'+key+'.json',import.meta.url)));
const raw=data('props-ext/ktx-stations');
const ktx=makeForecourt(deps).groupsOf(raw.s);
const st=makeFront(deps).stationsOf(manifest.origin);
const terminal=TERMINAL_BAYS.filter(([id])=>id==='dongdaegu-terminal');
export const stationNames=Object.freeze([...LABELS]);

const stations=new Map(),active=new Set();
const COURT=1,FRONT=2,TERMINAL=4;
function mark(tx,tz,flag) {
  const key=tx+','+tz;
  if (manifest.chunks[key]) return;
  stations.set(key,(stations.get(key)||0)|flag);
  active.add(Math.floor(tx/2)+','+Math.floor(tz/2));
}
for (const {cx,cz,ux,uz,ox,oz,us} of ktx) {
  // The original owner test uses the centre of each emitted component.
  // A metre of margin includes the 65 cm bench offsets and rack legs.
  const xs=[],zs=[];
  for (const u of [us[0]-SPAN-1,us.at(-1)+SPAN+1]) for (const d of [-1,DEPTH+1]) {
    xs.push(Math.floor((cx+ux*u+ox*d)/500));
    zs.push(Math.floor((cz+uz*u+oz*d)/500));
  }
  for (let x=Math.min(...xs);x<=Math.max(...xs);x++) for (let z=Math.min(...zs);z<=Math.max(...zs);z++)
    if (Math.hypot(cx-(x+.5)*500,cz-(z+.5)*500)<400) mark(x,z,COURT);
}
for (const {x,z} of st) mark(Math.floor(x/500),Math.floor(z/500),FRONT);
for (const [,ring] of terminal) {
  const [x,z]=mid(ring);
  mark(Math.floor(x/500),Math.floor(z/500),TERMINAL);
}
export function hasStationSites(tx,tz) {
  return Number.isSafeInteger(tx) && Number.isSafeInteger(tz) && active.has(tx+','+tz);
}

// ktx-stations.js supplies the door yaw. In regional-crowd.js passengers
// emerge 1.2 m inside, then walk 3 m plus up to 18 m along its outward ray.
// Keep a 45 cm walking radius clear of the widest bollard stripe. All
// three boxes of a post share one centre and one clearance decision.
const paths=raw.s.flatMap(([,,,doors])=>doors.map(([x,z,deg])=>{
  const yaw=deg*Math.PI/180,u=-Math.sin(yaw),v=-Math.cos(yaw);
  return [x-1.2*u,z-1.2*v,x+21*u,z+21*v];
}));
function onWalk({x,z,s}) {
  if (s[0]!==.18 && s[0]!==.2) return false;
  return paths.some(p=>segD(x,z,...p)<.45+Math.SQRT2*.1);
}

// Station signage and the taxi rank are decorative. The actual bus
// shelter, pole, waiting line and accessible kerb take precedence. Keep
// their full slide range free even if a later road changes fitFixedStops.
// Only the two public station-front providers read these regional files.
function protectStops(site,rd) {
  const stops=[],tiles=data('data/korea-bus-stops').k;
  const slide=Math.max(...FIX_SLIDE.map(Math.abs));
  const length=slide+Math.max(SHELTER_LEN/2,SIGN_DX)+.8;
  const width=SHELTER_DEPTH/2+1.7;
  const reach=RANGE+SEARCH+length;
  for (let i=0;i<tiles.length;i+=2) {
    const a=tiles[i],b=tiles[i+1],size=16000;
    const dx=Math.max(0,a*size-site.x,site.x-(a+1)*size);
    const dz=Math.max(0,b*size-site.z,site.z-(b+1)*size);
    // korea-stops.js indexes the survey point before a 64 m fitting margin.
    if (Math.hypot(dx,dz)>reach+64) continue;
    for (const [u,v,p,q] of data('korea/bs_'+a+'_'+b)) {
      const x=u/10,z=v/10,n=Math.hypot(p,q);
      if (n>0 && Math.hypot(x-site.x,z-site.z)<reach) stops.push({x,z,ux:p/n,uz:q/n});
    }
  }
  return (x,z,d=0,...rest)=>rd(x,z,d,...rest) || stops.some(s=>{
    const a=x-s.x,b=z-s.z;
    return Math.abs(a*s.ux+b*s.uz)<length+d && Math.abs(a*s.uz-b*s.ux)<width+d;
  });
}

function finish(key,{s}) {
  if (key==='ktx-forecourts' && s[0]===1.6) return [6,0];
  if (key==='station-fronts') {
    if (s[0]===3.8 && s[1]===.5) return [1,0];
    if (s[0]===2.4 && s[1]===.06) return [6,0];
  }
  return [0,0];
}

// The web layer uses level boxes centred 3 cm above a sloping coach bay.
// Fit the two axes to the actual terrain without rotating the plan or
// moving the centre. The ten painted stripes keep their source thickness.
function fitStripe(item,heightAt) {
  const {x,z,yaw,s}=item,c=Math.cos(yaw),v=Math.sin(yaw);
  const rise=(u,w)=>heightAt(x+u,z+w)-heightAt(x-u,z-w);
  return {...item,rise:rise(c*s[0]/2,-v*s[0]/2),cross:rise(v*s[2]/2,c*s[2]/2)};
}

export function stationSites({tx,tz,heightAt,coll,roads=[]}) {
  if (!hasStationSites(tx,tz)) return [];
  const forecourt=makeForecourt(deps),front=makeFront(deps),bays=makeTerminal(deps);
  const rd=siteRoads(roads),courts=[],fronts=[],labels=[],lines=[];
  for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
    const x=tx*2+i,z=tz*2+j,flags=stations.get(x+','+z);
    if (!flags) continue;
    const ctx={tx:x,tz:z,H:heightAt,bAt:sitePlacement(x,z,coll),rd,roads};
    if (flags&COURT) for (const it of forecourt.place({...ctx,ktx})) if (!onWalk(it)) courts.push(it);
    if (flags&FRONT) {
      const owner=st.find(s=>Math.floor(s.x/500)===x && Math.floor(s.z/500)===z);
      for (const it of front.place({...ctx,st,rd:protectStops(owner,rd)})) {
        if (it.t===0) fronts.push(it);
        else labels.push({text:LABELS[it.g],x:it.x,y:it.y,z:it.z,yaw:it.yaw,w:it.s[0],h:it.s[1]});
      }
    }
    if (flags&TERMINAL) {
      // Only the original painted lines are independent of the raised
      // walking surface. Keep slabs, gates, parked coaches and their
      // boarding logic out of the static presentation layer.
      const {boxes}=bays.bays({...ctx,X:terminal});
      for (const it of boxes)
        if (it.s[0]===.12 && it.s[1]===.02 && it.s[2]===BAY_L) lines.push(fitStripe(it,heightAt));
    }
  }
  const ox=tx*1000,oz=tz*1000,out=[];
  if (courts.length) out.push(solidSite('ktx-forecourts',courts,unit,ox,oz,finish));
  if (fronts.length) out.push({...solidSite('station-fronts',fronts,unit,ox,oz,finish),labels});
  if (lines.length) out.push(solidSite('terminal-bay-lines',lines,unit,ox,oz,finish));
  return out;
}
