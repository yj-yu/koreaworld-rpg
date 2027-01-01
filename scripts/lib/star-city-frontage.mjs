// The shop worker keeps each street polygon, address, sign and door. Fit
// the display glazing directly against those walls in the offline build.
// The landmarks' simplified upper plans do not have their lower setbacks.
import { ShapeUtils, Vector2 } from 'three';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../../src/chunk-format.js';

export function windowDisplays(cell,y,shop){
  // Two display bays, one with a brass frame and one with a deeper
  // reflection. The warm clerestory and sill stay at the same level.
  const stone=shop?[207,195,174]:[217,199,169],shadow=[116,110,99];
  const frame=[55,68,69],silver=[171,178,172],off=[7,9,10];
  const gold=[241,194,128],amber=[143,106,62];
  for(let k=0;k<2;k++){
    cell('display'+k,k*128,y,128,96,(u,v,i,j)=>{
      const end=Math.min(i,123-i),border=shop?4:k?21:14;
      const pane=end-border;
      if(j<4 || j>=88)return [j<2?silver:frame,off];
      if(pane<0){
        const joint=j%14===2||end===0;
        const shade=Math.min(1,Math.max(0,v*2-.5));
        return [joint?shadow:stone,joint?off:[84*shade,58*shade,29*shade]];
      }
      if(pane<=3 || j>84 || j<7)return [pane===0||j===7?silver:frame,off];
      const jamb=shop?Math.abs(Math.abs(i-62)-28)<1:Math.abs(i-62)<1;
      if(jamb || j===24 || j===25)return [frame,off];
      if(j===22 || j===23)return [silver,gold];
      if(j<22)return [[41,65,76],j<10?amber:[23,24,19]];
      // Reflected windows meet their neighbours across the frame. Keep
      // the contrast low, especially where a long street turns a corner.
      const x=k?123-i:i;
      const top=39+Math.floor(x/43)*8+Math.floor(x/59)*12;
      const reflect=j<top || pane<9;
      const rack=j>56&&j<78&&i>28&&i<94;
      if(rack && (j<59||j>74||i%20===7) && (k||shop))return [[131,128,113],amber];
      if(rack && shop && j<73 && j>62+(i>>3)%6 && i%10>2)
        return [i<50?[127,129,131]:[121,142,148],i<50?[118,87,69]:gold];
      const glint=(x+Math.floor(j*.3))%37<2;
      const glass=glint?[86,113,125]:reflect?[73,104,115]:[59,86,100];
      return [j>78?[43,58,65]:glass,j<31?gold:reflect?[109,84,59]:amber];
    });
  }
}

export function streetGlazing(site,outline,{strip,face,uv}){
  const shop=site.id==='lotte-star-city';
  const raw=readFileSync('public/chunks/c_'+site.tile+'.bin');
  const {pts}=decodeChunk(raw).buildings[site.index];
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const ring=Array.from({length:pts.length/2},(_,i)=>{
    const x=pts[2*i]-site.x,z=pts[2*i+1]-site.z;
    return [x*c-z*s,z*c+x*s];
  });
  const next=i=>(i+1)%ring.length;
  const walls=ring.map((p,i)=>strip(p,ring[next(i)]));
  // Mitre the end of each pane at 48 mm, behind even the flush shop
  // signs. The original wall remains solid all the way to the kerb.
  const rim=walls.map(({dx,dz},i)=>{
    const last=walls[i?i-1:walls.length-1];
    const k=.048/(1+dx*last.dx+dz*last.dz);
    return [ring[i][0]+k*(dz+last.dz),ring[i][1]-k*(dx+last.dx)];
  });
  const top=shop?4.75:4.8;
  for(let i=0;i<ring.length;i++){
    if(shop?i===13||i===14:i===9)continue; // recessed lobby doors
    const {surface,length:w}=strip(rim[i],rim[next(i)]);
    const n=Math.max(1,Math.round(w/(shop?4.2:5.2)));
    for(let j=0;j<n;j++){
      const a=j*w/n,b=(j+1)*w/n;
      // Neighbouring panes share the jamb vertices and the UV seam.
      const side=j%2;
      surface(a,b,shop?-.25:0,top,0,uv('display'+(i%2),side,1-side));
    }
    if(shop && i===8){
      // Carry the coloured lights over the two Neungdong-ro vitrines.
      for(const [l,r] of [[1.4,11.7],[16.9,24.45]])
        surface(l,r,3.59,top-.16,.02,uv('mosaic',0,1,.25,0));
    }
  }
  // The shallow return spans exactly to the overhang above the glass,
  // including the recessed sections on the street. Its normal faces down.
  const plan=outline.map(([x,z])=>new Vector2(x,z));
  for(const tri of ShapeUtils.triangulateShape(plan,[]))
    face(tri.map(i=>[plan[i].x,top,plan[i].y]),0xb9ab86);
}
