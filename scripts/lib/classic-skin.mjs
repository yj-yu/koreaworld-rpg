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
const glyph=(text,col,row)=>glyphs[text[Math.floor(col/6)]]?.[row] & (16>>(col%6));
export function classicSkin() {
  const {cell,uv,png}=displayAtlas(320,916);
  const north=[[161,196,210],[145,183,204],[121,163,185],[92,136,155],[78,119,143],[60,97,119]];
  const lamp=[[232,191,126],[235,215,169],[167,191,209],[135,114,84],[184,143,95]];
  cell('suite',0,0,196,364,(u,v,i,j)=>{
    const x=i%8,y=j%8,pane=i>>3,row=j>>3,bay=Math.floor((pane+row%3)/4);
    // Alternating bright mullions break up the long reflected bands.
    if(y===0)return [[40,58,71],off];
    if(x===0)return [pane%2?[62,88,105]:[124,148,161],off];
    if(y===7)return [[104,126,141],off];
    if(y===6)return [[172,189,194],[9,12,15]];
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
    if(j>=159&&j<169)return [j%2===0?[42,53,62]:ink,off];
    if(i>=56){
      if(i<59)return [j%3===0?[102,119,131]:ink,off];
      if(j>=350)return [j%3?[213,217,215]:[197,204,204],off];
      if(j%8===0)return [[145,151,153],off];
      if((i<66||i===67)&&j%8>=2&&j%8<5)
        return [[70,86,92],(j>>3)%11<2?gold:off];
      return [[207,211,206],off];
    }
    if(j%8===0)return [[127,127,118],off];
    if(i%18>10 && j%8>1 && j%8<6)
      return [[57,67,73],(Math.floor(j/8)*7+i/18)%11<2?gold:off];
    return [i%18===0?[168,167,154]:[197,195,180],off];
  });
  cell('slot',272,0,48,364,(_u,_v,i,j)=>[
    j%3===0?[102,119,131]:i%16===0?[55,65,76]:ink,off,
  ]);
  // Build the stone reveals into the wall. Three texels span the
  // 52 cm head, keeping the shadow and sill off the lobby glass.
  cell('stone',0,364,148,100,(u,v,i,j)=>{
    const x=i%24,y=j%24;
    if(j<3)return [j===0?[211,196,167]:[114,100,79],off];
    if(j>=94)return [[197,186,167],off];
    if(y>5 && y<18 && x>6 && x<17) {
      if(y===17)return [[229,221,202],off];
      if(y===6 || x===7)return [ink,off];
      if(x===8 || y===7)return [[152,141,123],off];
      if(x===12)return [silver,off];
      return [y<10?[43,65,75]:[68,84,89],(i>>5)%2===0&&j>30?gold:[21,14,10]];
    }
    const warm=j%12===0 || i%24===0;
    return [warm?[172,157,131]:j%12===1?[211,196,167]:[204,186,156],
      j>75?[74,48,25]:[31,21,13]];
  });
  cell('glass',148,364,100,100,(u,v,i,j)=>{
    // Fine horizontal joints, paired ribs and slanted reflections in
    // the upper panes of the folded corner at Neungdong-ro.
    const x=i%8,y=j%7;
    if(y===0||x===0||j===95)return [ink,off];
    if(y===1||i===47)return [silver,[26,22,16]];
    if(x===4&&y===4&&j<34&&i%24<16)return [[206,216,209],gold];
    const left=i<48,ref=left?i+Math.floor(.27*j):i-Math.floor(.31*j);
    const mullion=j<43&&(ref+16)%16<2;
    const lit=j<34&&x===5&&y===4;
    const cool=mullion?[172,189,194]:j<35?(left?[76,111,130]:[113,153,168]):
      j>60&&j<69?[43,65,75]:j<74?[142,161,154]:[104,126,141];
    return [cool,lit?gold:v<.17?[53,39,21]:y<4?[221,196,139]:[112,85,51]];
  });
  cell('crown',248,364,72,100,(_u,v,i,j)=>{
    if(v<.083)return [silver,[154,175,245]];
    if(i>=59)return [j%16===0?silver:[201,210,211],off];
    if(i%24===1)return [[58,72,85],[21,25,35]];
    return [j%6<2?[95,112,126]:ink,off];
  });
  cell('letters',0,464,184,44,(_u,_v,i,j)=>{
    const col=Math.floor(i/2),row=Math.floor((j-9)/3);
    const mark=glyph('THE CLASSIC 500',col,row);
    return mark?[[241,235,210],[255,240,205]]:[[41,56,70],[14,21,26]];
  });
  // A reflection across the pair, with stationary transoms and a deep
  // bronze frame. Keep the central mullion on the door itself.
  cell('door',184,464,80,48,(u,v,i,j)=>{
    const x=i%38,left=i<38;
    if(x<2||x>35||j===0||j>42)return [x===1||x===36?silver:ink,off];
    if(j<3||j===10||j===11)return [j===10?silver:ink,off];
    if(j<10)return [x<4?ink:[45,67,78],j===5?gold:[63,45,26]];
    if(j===38||j===39)return [[144,161,160],[83,70,43]];
    if(i===10||i===66)return [[53,67,77],[50,42,31]];
    if(j===29||j===30)return [[156,168,164],[97,74,51]];
    const high=j<15||x<5||x>33;
    const sky=i-5*(j-19);
    const lit=j<=17||j>31;
    const deep=i<17||i>61;
    const tint=high?[43,64,74]:sky>4?[91,127,145]:sky>-5?[73,105,121]:[58,84,96];
    const lamp=j===14&&x>=11&&x<26?gold:high?[61,45,33]:
      deep?[85,63,42]:lit?[128,90,55]:left?[182,142,90]:[169,134,82];
    return [tint,lamp];
  });
  for(const [i,letter] of ['A','B'].entries()){
    cell(letter,264+i*24,464,24,48,(_u,_v,x,y)=>{
      const mark=x>=4&&x<14&&glyphs[letter][Math.floor((y-4)/5)] & (16>>Math.floor((x-4)/2));
      if(x===17&&y>4&&y<39)return [[221,201,161],[106,90,66]];
      return mark?[[250,242,210],[250,242,210]]:[[41,56,70],[14,21,26]];
    });
  }
  cell('tip',312,464,8,8,()=>[[167,177,185],[149,166,246]]);
  cell('hedge',312,472,8,40,(_u,_v,i,j)=>{
    if(i===0)return [[100,82,68],off];
    return [(j*7+i*5)%11<4?[66,93,47]:i===1?[33,57,36]:[83,112,55],off];
  });
  // Neungdong-ro has three square openings in each row, red heads
  // above the tall windows and dark type directly on the limestone.
  cell('front',0,512,148,100,(_u,_v,i,j)=>{
    const col=116-i;
    if(col>=0&&col<90&&j>=8&&j<15&&glyph('THE CLASSIC 500',col,j-8))
      return [[55,50,42],[254,239,201]];
    const x=(i+3)%30;
    if(i>29&&i<114&&x>5&&x<21){
      const y=j>=61?j-61:j>=39?j-39:j-19;
      if(y>=0&&(y<12||j>=61)){
        if(j>=61&&j<65)return [[137,40,42],[47,12,9]];
        if(x===6||y===0||j===65)return [ink,off];
        if(x<10||y<3)return [[152,141,123],[31,21,13]];
        if(j===77||j===89||x===15&&j>61)return [silver,[42,37,26]];
        return [[62,78,81],j>66?gold:[54,41,28]];
      }
    }
    const seam=i%12===0||j%6===0;
    return [seam?[197,186,167]:j%12<6?[229,221,202]:[224,211,191],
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
  cell('flank',224,512,96,100,(_u,_v,i,j)=>{
    const x=i%46,y=j>=60?j-60:j>=38?j-38:j-18;
    if(x>9&&x<34&&(x<19||x>24)&&y>=0&&(y<11||j>=60)){
      const left=x===10||x===25;
      if(i>46&&j>=60&&j<64)return [[137,40,42],[47,12,9]];
      if(y===0||left)return [ink,off];
      if(y<3||x===11||x===26)return [[152,141,123],[31,21,13]];
      if(j===77||j===89)return [silver,[42,37,26]];
      return [[62,78,81],j>66?gold:[54,41,28]];
    }
    const seam=i%9===0||j%6===0;
    return [seam?[197,186,167]:j%12<6?[229,221,202]:[224,211,191],
      j>76?[144,91,46]:j>46?[78,51,28]:[36,24,17]];
  });
  cell('planks',304,764,16,152,(_u,_v,i,j)=>{
    const joint=j%4===0;
    return [joint?[143,121,103]:i%3?[172,149,131]:[166,141,121],[37,21,8]];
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
  cell('soffit',209,612,111,56,(u,v,i,j)=>{
    const x=i%13;
    if(j===2||j===3)return [[218,218,206],[245,204,143]];
    if(x===0||j%17===0)return [ink,off];
    if(x>=5&&x<8&&(j===9||j===10||j===42||j===43))return [[229,224,204],[255,238,195]];
    return [j%17===1?silver:[56,68,78],[23,20,16]];
  });
  windowDisplays(cell,668,false);
  // Paint the 21.12 m pad at full size rather than stacking faces over
  // its surface. The two circles are different sizes in the aerial views.
  cell('spine',268,668,20,32,(u)=>[u>.79?silver:ink,off]);
  // Keep six louvred bays flush with the walkable equipment roof.
  // Number and spacing are estimates from the earlier rooftop model.
  cell('plant',256,700,64,64,(u,v,i,j)=>{
    const x=i%20,y=j%30;
    if(x<3||x>16||y<6||y>23)return [i%10===0||j%10===0?[104,126,141]:silver,off];
    if(x===3||y===6)return [[201,210,211],off];
    if(x===16||y===23)return [ink,off];
    return [y%3===0?[85,97,106]:x===9?[102,119,131]:[42,53,62],off];
  });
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
