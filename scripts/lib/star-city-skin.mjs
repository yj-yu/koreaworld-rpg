// Paired daylight and evening surfaces. No external fonts, billboards or
// photographs. Horizontal stone courses use a shared datum on all four walls.
import { displayAtlas } from './myeong-retail.mjs';
import { windowDisplays } from './star-city-frontage.mjs';

export function storeSkin(){
  const {cell,uv,png}=displayAtlas(512,608);
  const off=[0,0,0],frame=[82,103,108],light=[181,200,201],dark=[34,57,67];
  const gold=[253,206,136], warm=[156,111,74], silver=[152,195,213];
  const limestone=[[221,203,179],[225,209,184],[215,198,173],[190,176,154]];
  cell('stone',0,0,260,260,(_u,v,i,j)=>{
    const coarse=j%24, line=j%6===0;
    const shaded=(i+Math.floor(j/6)%2*6)%12===0;
    const tone=coarse<6?3:coarse<12?1:(coarse<18?0:2);
    const cut=line?8:shaded?5:0;
    const flare=(i%64-32)**2/1024;
    const glow=Math.floor(Math.max(0,v*1.48-.43-flare*v*v)*7);
    return [limestone[tone].map(c=>c-cut),[12+glow*14,9+glow*9,6+glow*5]];
  });
  cell('arcade',260,0,252,260,(u,v,i,j)=>{
    const pane=i%31,rail=j%32;
    if(pane===0 || rail===0)return [frame,off];
    if(pane<3 || rail===1)return [light,[24,26,24]];
    const bay=Math.floor(i/31),level=Math.floor(j/32);
    const mirror=v<.36+.05*bay || u>.78;
    const glass=rail>26?dark:mirror?[109,161,173]:[61,110,126];
    const lamp=(bay*7+level*11)%9;
    if(rail===5||rail===6)return [[176,196,184],lamp?gold:warm];
    const shade=pane<6||rail>26;
    return [shade?frame:glass,shade?[35,36,33]:lamp<2?[50,73,85]:lamp<7?warm:[194,152,106]];
  });
  // The colored display windows flank the street door on Neungdong-ro.
  const mosaic=[[46,112,142],[100,180,193],[189,225,203],[218,176,66],
    [130,184,196],[45,138,154],[56,118,166],[179,209,213]];
  cell('mosaic',0,260,164,132,(_u,_v,i,j)=>{
    if(i%16<2 || j%16<2)return [[213,216,206],[55,48,38]];
    const a=i>>4,b=j>>4;
    const paint=mosaic[(a*7+b*11+a*b*3+Math.floor(a/3))%8];
    return [paint,paint.map(c=>Math.floor(c*.81))];
  });
  cell('lobby',164,260,164,132,(u,v,i,j)=>{
    if(i%20===0||j%32===0)return [frame,[34,28,23]];
    if(j%32<3||i%20===1)return [light,[79,68,49]];
    const reflection=u<.28 || v<.38-.15*u || u>.83;
    return [reflection?[78,131,157]:[44,83,97],j%32<8?gold:j%32<26?warm:[80,64,48]];
  });
  cell('door',328,260,124,132,(u,v,i,j)=>{
    if(j<3||j>123||i<4||i>115||Math.abs(i-60)<3)return [light,[29,30,31]];
    if(v<.12)return [dark,gold];
    if(i%60<7||j===98)return [frame,[69,56,47]];
    return [v<.72?[46,76,91]:[70,102,110],v>.7?[83,65,45]:[164,133,91]];
  });
  cell('vent',452,260,60,132,(_u,_v,i,j)=>[
    i%8===0?frame:j%4<2?dark:light,off,
  ]);
  cell('blade',0,392,164,120,(u,v,i,j)=>[
    i%16===0||j%12===0?[142,149,148]:v<.38?[215,220,218]:[179,198,201],
    v<.6?[21,32,38]:[36,49,51],
  ]);
  cell('floor',164,392,136,120,(_u,_v,i,j)=>[
    i%6===0||j%5===0?[150,129,103]:[172,147,117],off,
  ]);
  cell('light',300,392,20,120,()=>[[212,200,155],gold]);
  cell('letters',320,392,20,120,()=>[[39,66,88],silver]);
  cell('marquee',340,392,20,120,()=>[[245,227,190],[245,226,177]]);
  cell('front',360,392,152,120,(u,v,i,j)=>{
    const y=j%29, x=i%37;
    if(x>=11 && x<26 && y>7 && y<24 && (j>57||i<74)){
      if(x===11||y===8)return [dark,off];
      return [x===18?frame:[60,88,105],y<13?gold:warm];
    }
    return [j%4===0||i%12===0?[174,153,132]:limestone[(j>>3)%4],v>.74?[88,54,30]:[27,18,12]];
  });
  windowDisplays(cell,512,true);
  return {uv,png};
}
