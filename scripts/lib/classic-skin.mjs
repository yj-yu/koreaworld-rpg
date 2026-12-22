// Paint paired day and night UVs for The Classic 500. Each room belongs
// to one suite, so curtains vary by pane but neighbours share a light.
import { displayAtlas } from './myeong-retail.mjs';
import { windowDisplays } from './star-city-frontage.mjs';

const off=[0,0,0], gold=[231,178,94], silver=[165,179,180], ink=[24,35,44];
const glyphs={
  B:[30,17,17,30,17,17,30], T:[31,4,4,4,4,4,4], H:[17,17,17,31,17,17,17], E:[31,16,16,30,16,16,31],
  C:[14,17,16,16,16,17,14], L:[16,16,16,16,16,16,31], A:[14,17,17,31,17,17,17],
  S:[15,16,16,14,1,1,30], I:[14,4,4,4,4,4,14],
  5:[31,16,16,30,1,1,30], 0:[14,17,17,17,17,17,14],
};
export function classicSkin() {
  const {cell,uv,png}=displayAtlas(320,916);
  const north=[[161,196,210],[145,183,204],[121,163,185],[92,136,155],[78,119,143],[60,97,119]];
  const lamp=[[232,191,126],[235,215,169],[167,191,209],[135,114,84],[184,143,95]];
  cell('suite',0,0,196,364,(u,v,i,j)=>{
    const x=i%8,y=j%8,pane=i>>3,row=j>>3,bay=Math.floor((pane+row%3)/4);
    if(y===0||x===0)return [[34,51,60],off];
    if(y===7)return [[75,92,102],off];
    if(y===6)return [[142,158,166],[9,12,15]];
    const circuit=((bay+9)*(row+3)*67+row*47+bay*9)%103;
    const blind=((pane+12)*(row+4)*31+row*11)%43;
    const reflected=v>(pane<4?.52:pane<10?.63:pane<14?.41:.78);
    const shade=Math.min(5,(reflected?3:0)+(v>.34?1:0)+(pane%7===1?0:1)+(blind<8?1:0));
    const light=circuit<47 && blind>2;
    if(y===5 && blind>23)return [[62,80,94],light?[82,68,51]:off];
    if(blind>32 && y<blind-30)return [[124,148,161],light?[115,98,74]:off];
    return [north[shade],light?lamp[y===1?1:x===7?3:circuit%5]:[4,7,10]];
  });
  cell('core',196,0,76,364,(u,v,i,j)=>{
    if(j===159||j===160||j===161||j===162)return [ink,off];
    if(j%8===0)return [[127,127,118],off];
    if(i%18>10 && j%8>1 && j%8<6)
      return [[57,67,73],(Math.floor(j/8)*7+i/18)%11<2?gold:off];
    return [i%18===0?[168,167,154]:[197,195,180],off];
  });
  cell('slot',272,0,48,364,(_u,_v,i,j)=>[
    j%8===0?[85,97,106]:i%4===0?[55,65,76]:ink,off,
  ]);
  // Two courses of stone between each floor of the street wing.
  cell('stone',0,364,148,100,(u,v,i,j)=>{
    const x=i%24,y=j%24;
    if(y>5 && y<17 && x>6 && x<17) {
      if(y===6 || x===7)return [ink,off];
      if(x===12)return [silver,off];
      return [[68,84,89],(i>>5)%2===0&&j>30?gold:[21,14,10]];
    }
    const warm=j%12===0 || i%24===0;
    return [warm?[172,157,131]:j%12===1?[211,196,167]:[204,186,156],
      j>75?[74,48,25]:[31,21,13]];
  });
  cell('glass',148,364,100,100,(_u,v,i,j)=>{
    if(i%12===0 || j%18===0)return [ink,off];
    if(j%18===1 || i%12===1)return [silver,[28,21,14]];
    return [j%18===15?[92,130,145]:[54,90,108],v<.16?[53,39,21]:j%18<5?[225,201,146]:[115,89,51]];
  });
  cell('crown',248,364,72,100,(_u,v,i,j)=>{
    if(v<.1)return [silver,[154,175,245]];
    if(i%8===1)return [silver,[27,34,49]];
    return [j%5===0?[101,120,136]:[41,56,71],off];
  });
  cell('letters',0,464,184,44,(_u,_v,i,j)=>{
    const col=Math.floor(i/2),row=Math.floor((j-6)/4);
    const mark=glyphs['THE CLASSIC 500'[Math.floor(col/6)]]?.[row] & (16>>(col%6));
    return mark?[[241,235,210],[255,240,205]]:[[109,98,83],[16,12,10]];
  });
  cell('door',184,464,80,48,(_u,_v,i,j)=>{
    const x=i%38;
    if(x===0||x===37||j===0||j>41)return [silver,[24,25,21]];
    if(j<6||x<3)return [ink,off];
    return [j<31?[65,101,128]:[48,71,90],j<10?gold:j<32?[112,87,54]:[63,44,28]];
  });
  for(const [i,letter] of ['A','B'].entries()){
    cell(letter,264+i*20,464,20,48,(u,v)=>{
      const mark=glyphs[letter][Math.floor(v*9)-1] & (16>>Math.floor(u*5));
      return mark?[[250,242,210],[250,242,210]]:[ink,[14,21,26]];
    });
  }
  cell('tip',304,464,16,48,()=>[[167,177,185],[149,166,246]]);
  // The road frontage has staggered punched openings, a solid sign band
  // and pairs of tall ground windows separated by warm stone.
  cell('front',0,512,148,100,(u,v,i,j)=>{
    const x=i%24,bay=Math.floor(i/24);
    if(bay>0 && bay<5 && x>5 && x<18){
      if((bay===1||bay===4 ? j>=19&&j<30 : j>=33&&j<44) || j>=50&&j<84){
        if(x===6||j===50)return [ink,off];
        if(j===61||j===73||x===11)return [silver,[32,27,19]];
        return [[59,78,82],j>46?gold:[56,44,29]];
      }
    }
    const seam=i%12===0||j%6===0;
    return [seam?[195,184,161]:j%12<6?[223,209,185]:[217,199,174],
      j>76?[144,91,46]:j>46?[78,51,28]:[36,24,17]];
  });
  // The fixed transoms sit flush against the glass. The sliding doors,
  // canopy, handles and signs remain separate surfaces in front of them.
  cell('lobby',148,512,76,100,(u,v,i,j)=>{
    const x=u*8.9,y=(1-v)*12.4;
    if([0,1.62,3.03,4.45,5.87,7.28,8.9].some(p=>Math.abs(x-p)<.067)||
      y>6 && (y-6.04)%2<.15)return [silver,[47,43,39]];
    const reflect=i<34?j<29+i*.33:j<60-i*.4;
    return [reflect?[94,135,159]:j<72?[59,93,117]:[38,61,75],
      j<49?[86,70,54]:j<78?[210,170,95]:[114,87,52]];
  });
  cell('planks',224,512,96,100,(_u,_v,i,j)=>{
    const joint=j%2===0 || (i+5*Math.floor(j/2))%18===0;
    return [joint?[152,115,89]:[196,159,123],[37,21,8]];
  });
  cell('pool',0,612,209,56,(u,v,i,j)=>{
    if(j===0||j===51||i===0||i===204)return [silver,[18,25,27]];
    if(j===15)return [i%7<3?[211,91,56]:[244,242,214],[33,42,49]];
    const crest=Math.sin(i*.28+j*.45)+Math.sin(i*.13-j*.57);
    const ripple=crest+Math.sin(i*.33+j*1.34)*.43+Math.sin(i*.6-j*.28)*.39;
    const shallow=Math.min(j,51-j,i,204-i)<3;
    const c=shallow?[17,111,148]:ripple>1.97?[140,202,216]:
      ripple>.74?[67,175,199]:ripple<-.85?[35,143,176]:[44,159,187];
    return [c,[12,47,65]];
  });
  windowDisplays(cell,668,false);
  // Paint the 21.12 m pad at full size rather than stacking faces over
  // its surface. The two circles are different sizes in the aerial views.
  cell('spine',268,668,20,32,(u)=>[u>.79?silver:ink,off]);
  cell('plant',256,700,64,64,(u,v,i)=>[
    v>.06&&v<.94&&i%15>=5&&i%15<12?ink:silver,off,
  ]);
  cell('vent',288,668,32,32,(u,v,i)=>[
    u<.045||u>.955||v<.085||v>.92?silver:i%3===0?[85,97,106]:ink,off,
  ]);
  cell('edge',256,668,12,30,(_u,v)=>[v>.44&&v<.82?ink:silver,off]);
  for(const k of [0,1])cell('pad'+k,k*152,764,152,152,(u,v)=>{
    const x=Math.abs(u-.5)*21.12,z=Math.abs(v-.5)*21.12;
    const r=k?5.42:4.74;
    const h=x<2.35 && (x>1.46 && z<2.93 || z<.41);
    const border=Math.max(x,z);
    const mark=h || Math.abs(r-Math.hypot(x,z))<.18 || border>10.03 && border<10.24;
    return [mark?[240,241,233]:[139,142,138],off];
  });
  return {uv,png};
}
