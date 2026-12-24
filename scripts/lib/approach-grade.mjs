// Geometry shared by the approach fits and the upstream levee bake.
// Heights use the game's vertical datum. Only relative survey Z is fitted.
import assert from 'node:assert/strict';
import fs from 'node:fs';

export const sample = JSON.parse(fs.readFileSync(new URL('../../data/roads/approach-sections.json',import.meta.url)));
const { x1, z1, ux, uz } = sample.southAndNorth;
const { abs, round } = Math;
const dm = v => round(v * 10) / 10;
export const local = ([x,z]) => [(z-z1)*ux-(x-x1)*uz, (x-x1)*ux+(z-z1)*uz];
export const centre = (name, t) => {
  const {start,lanes} = sample.sections[name];
  const f = (t-start)/sample.step;
  const i = Math.min(Math.floor(f), lanes[0].values.length-2);
  assert.ok(i >= 0 && f-i <= 1, 'Outside survey ' + [name,t]);
  const at = ({values:a}) => a[i]+(a[i+1]-a[i])*(f-i);
  return lanes.length === 3 ? at(lanes[1]) : .5*(at(lanes[0])+at(lanes.at(-1)));
};

export function noryangHeight(x,z,height) {
  const ramp=(t,L)=>t<=0?0:t<L?t*t/(2*L):t-L/2;
  const [t,s]=local([x,z]);
  if (x===-2640 && z===5450) height=Math.min(height,17.9);
  if (t<-825 || t>-500) return height;
  const lateral=s-centre('southWest',t);
  // Keep the eastbound ground road clear of the railway too. The local
  // DEM rises over 5 m in a single 10 m cell near the apron. Smooth
  // the blend toward the parallel road (10549). The fork at t=-535
  // joins the two eastern ramps at an estimated 20.9 m in game datum.
  if (lateral>(t< -680 ? -43.5 : -49.5) && lateral<-.5) {
    const w=Math.min(1,Math.max(0,(lateral+44.5)/11));
    const street=.016*ramp(t+614,34);
    const road=.008*ramp(t+690,36)-.024*ramp(t+560,40);
    height=dm(15.32+.016*(t+820)+w*road-(1-w)*street);
  }
  if (t< -640 || lateral< -21 || lateral>15) return height;
  height=Math.min(height,dm(17.3+.058*(t+680)));
  return height;
}

export function northHeight(x,z,height) {
  // The south shoulder of the Ichon eastbound lanes also skirts
  // a low grid sample (-1130,5160) next to the river bank.
  if (x===-1130 && z===5160) height = 19;
  // Three isolated low cells alongside the Ichon underpass, over 4 m
  // below both neighbours. Continue the 0.8% surface above them.
  if (x===-1000 && z===5190 || (x===-990 || x===-980) && z===5200)
    height = dm(19.9 + (x+1000)*.008);
  const [l,s] = local([x,z]);
  // The grid clipped the outside lane at the next bend in Ichon.
  if (l>=880 && l<=954 && s>998 && s<1018)
    height=Math.max(height,dm(22.3-.0067*(l-890)));
  // Join the lower lanes under A2238C800393. Keep the upper branch
  // a road deck. Reconcile the coarse DEM at both abutments.
  if (l > -850 && l < -600 && s>=916 && s<=1120) {
    const mid=centre('northEast',Math.max(l,-840));
    const d=Math.max(0,mid-20-s,s-mid-49);
    const bed=Math.min(l>-746?14.7:15.6,11.35+.055*Math.max(0,abs(l+746)-17));
    if (d===0 && l>=-833 && l<-610) height=dm(bed);
    else if (d<12) height=Math.min(height,dm(bed+.3*d));
  }
  if (l < -700 || l > 300 || s < 864 || s > 1072) return height;
  const east = centre('northEast',l);
  const west = l < -600 ? east+20 : centre('northWest',Math.min(80,l));
  const side = Math.max(0,east-20-s,s-west-20);
  const shoulder = l < -240 ? .23 : .47;
  const westCap = 14.7 + .03*Math.max(0,-600-l) + Math.min(1.1,.008*Math.max(0,l+510));
  const ramp = 11.8 + .035*Math.max(0,abs(l+12)-60);
  const cap = (l<0 ? Math.min(westCap,ramp) : ramp) + shoulder*side;
  height = Math.min(height, dm(cap));
  return height;
}

export const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
export const sites = [
  // Mapo north, road 70. B2238C800431 between A2238C800706 and A2238C800707.
  // Surveyed drop 0.443 m. Hold the fork beside the 13.775 m ramp lip.
  { tile:'-4_3', chunk:'-7_6', x:-3138.1, z:3304.95, dx:-17.2, dz:-31.1,
    before:'175763620325df46360ecb08fd637f97b1c979b0c7ac4174b63adbd509f335c7',
    // settle-lots (8d8e0a3dd) lowered 38 yard vertices elsewhere in this tile; none under this grade.
    // The ground under raised roads (grade-road-terrain --decks, 2026-12-24) lowered 25 vertices 300 m west of it.
    after:'450255b0cef0f3a3b99dbc079c35837acd212c1b9083a9169b9bd6d5f9877ab6',
    profile:[
      [-143,12.35,-.035945],[-117,11.58,-.021724],[-92,11.15,0],[-69,11.45,.021141],
      [-45,12.82,.054810],[-32,13.51,.001620],[-20,13.52,0],[0,13.04,-.003692],
      [20,13,-.001863],[43,12.96,0],[60,12.98,.001932],[80,13.1,.006974],
      [120,13.45,.003804],[139,13.5,.000661]],
    weight:(s,u)=>smooth((u+35)/8)*smooth((28-u)/12)*smooth((s+125)/35)*smooth((126-s)/35),
    fork:(s,u,y)=>y+(13.73-y)*smooth((-u-2)/10)*smooth((s+24)/43)*smooth((62-s)/25) },
  // Cheonho south, road 88. B2234B610103 between A2239B206360 and A2239B206657.
  // Surveyed rise 0.45 m. Pass under both existing bridge carriageways.
  { tile:'12_2', chunk:'24_5', x:12340.65, z:2827.7, dx:-12.7, dz:14.2,
    before:'a90f066bda1c90c615fd6f03cb1bfb1fd2414e7e70cd3e6f28c1620238a723b7',
    // settle-lots (8d8e0a3dd) lowered 375 yard vertices and estate lawn (f12693089) recovered 11 cells elsewhere in this tile;
    //   grade-road-terrain --decks (2026-12-24) lowered 8 vertices 250 m west of it;
    //   none under this grade.
    after:'2693115814ae5a4f4d533325d4c136f44f3756ae52f9ee744d11df5103efbb91',
    profile:[
      [-190,22.8,0],[-150,22.6,-.009475],[-117,20.65,-.065273],[-85,18.32,-.07241],
      [-50,15.8,-.04223],[-32,15.23,0],[-20,15.28,.006587],[0,15.7,.02218],
      [20,16.17,.029094],[38,16.85,.048745],[70,19.25,.076418],
      [125,23.55,.069858],[165,26.1,.0316],[195,26.75,.003631]],
    weight:(s,u)=>smooth((u+47+Math.max(0,s-50)*.03)/13)*smooth((32-u-Math.max(0,-s-60)*.06)/17)*
      smooth((s+176)/43)*smooth((177-s)/31) }
];

export function siteOffset(site,x,z) {
  const len=Math.hypot(site.dx,site.dz), ux=site.dx/len, uz=site.dz/len;
  return [(x-site.x)*ux+(z-site.z)*uz,(x-site.x)*uz-(z-site.z)*ux];
}

// Independent ground fits own their cut, including shoulder tapers.
// Never restamp the estimated levee on the lower of two stacked roads.
export function fittedBank(x,z) {
  for (const site of sites) {
    if (abs(x-site.x)>220 || abs(z-site.z)>220) continue;
    if (site.weight(...siteOffset(site,x,z))>0) return true;
  }
  if (x < -3000 || x > -400 || z < 4200 || z > 5900) return false;
  if (Number.isFinite(noryangHeight(x,z,Infinity))) return true;
  if (Number.isFinite(northHeight(x,z,Infinity))) return true;
  const [l,s]=local([x,z]);
  // Include a single DEM cell beyond the steep outer shoulder at the
  // lower fork. It is the fourth corner of a shared terrain quad.
  if (l > -850 && l < -700) {
    const d=s-centre('northEast',Math.max(-840,l));
    if (d>=61 && d<71) return true;
  }
  // The Ichon passage is below the bank. Preserve its original mouths
  // and the landing of the adjoining ramp on the surface.
  return l>745 && l<810 && s>987 && s<1077;
}
