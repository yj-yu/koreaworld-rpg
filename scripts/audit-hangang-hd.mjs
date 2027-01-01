// Compare the game surface against NGII A2 heights (VWorld WFS, KOGL Type 1).
// Uses the same one-metre stations and projection for both versions. This is
// an in-sample fit, not an independent survey or a measurement of headroom.
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { HAN_RIVER } from './lib/han-river.mjs';
import { HAN_BRIDGE_PROFILES, offsetAt, deckYAt } from '../src/han-geo.js';

const b=HAN_BRIDGE_PROFILES[HAN_RIVER.bridges.findIndex(row=>row[0]==='한강대교')];
const {x1,z1,ux,uz,decks:[deck]}=b;
const O=JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
const input=process.argv[2] || 'raw/ngii-hdmap/seoul-links-02.geojson.gz';
const {features}=JSON.parse(gunzipSync(fs.readFileSync(input)));
const stations=Array.from({length:deck.sB-deck.sA+1},()=>[]);
for (const {geometry:g,properties:p} of features) {
  for (const line of g.coordinates) {
    const [lon,lat]=line[0];
    if (lat<37.505 || lat>37.531 || lon<126.947 || lon>126.971) continue;
    const pts=line.map(([lo,la,y])=>{
      const x=(lo-O.lon)*O.kx-x1,z=(O.lat-la)*O.kz-z1,s=x*ux+z*uz;
      return [s,z*ux-x*uz-offsetAt(b.curve,s),y];
    });
    if (Math.abs(pts.at(-1)[0]-pts[0][0])<=p.length*.95) continue;
    for (let i=1;i<pts.length;i++) {
      const [a,x,y]=pts[i-1], [c,u,v]=pts[i];
      if (!Number.isFinite(y) || !Number.isFinite(v) || a===c) continue;
      for (let s=Math.ceil(Math.min(a,c));s<=Math.max(a,c);s++) {
        const t=(s-a)/(c-a);
        if (t>=0 && t<1 && Math.abs(x+t*(u-x))<22) stations[s-deck.sA]?.push(y+t*(v-y));
      }
    }
  }
}
const previous=[[deck.sA,deck.yA],[25,19.5],[39,20.4],[76,20.4],[deck.sa,deck.D],
  [deck.sb,deck.D],[976,20.2],[1014,20.2],[deck.sB,deck.yB]];
const samples=stations.map((ys,i)=>{
  const s=i+deck.sA;
  if (!ys.length) throw Error('Missing lane observations at '+s);
  ys.sort((a,b)=>a-b);
  const y=(ys[Math.floor((ys.length-1)/2)]+ys[Math.floor(ys.length/2)])/2;
  return [s,y,offsetAt(previous,s),deckYAt(deck,s),ys.length];
});
const mae=k=>samples.reduce((sum,r)=>sum+Math.abs(r[1]-r[k]),0)/samples.length;
console.log({stations:samples.length,previousMAE:mae(2),gameMAE:mae(3)});
if (process.argv[3]) fs.writeFileSync(process.argv[3],JSON.stringify(samples));
