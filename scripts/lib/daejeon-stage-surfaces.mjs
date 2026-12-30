// Daejeon Arts Center. Offline 256px colour, emissive and material maps,
// hand shaded in the frame of the curved glazing. No photograph goes in.
import { PNG } from 'pngjs';
const {abs, sin, cos, max, min, exp, round, floor} = Math;
const strength=(rgb,k)=>rgb.map(a=>round(a*k));
const pool=(x,y=0)=>exp(-x*x-y*y);
const line=(x,n)=>abs(x*n-round(x*n));
const black=[0,0,0], white=[255,255,255];
function swatch(slot,u,v) {
  const x=min(1,max(0,u)), y=min(1,max(0,v));
  switch(slot) {
    case 0: // Existing wings, stage tower, skylight and tiled hull.
      if (x<.33) return [white,black,179,5];
      if (x<.67) return [white,black,63,61];
      return [white,[105,93,74],85,27];
    case 1:
    case 2:
    case 3: {
      // Read across the bays as one sky. Stair edges and the intermediate
      // landing are baked reflections, with no false opening in the drum.
      const a=slot-1+1-x, d=abs(a-1.5), panel=floor(12*a);
      const tint=.02*cos(9*panel)+.03*sin(2.8*a+7*y);
      const glint=.75*pool(4.5*(a-.65+.28*y))+.57*pool(7.2*(a-1.49+.16*y))+.27*pool(11*(a-2.65-.31*y));
      const shaft=min(line(a+.07,1)*27,1);
      const screen=pool((y-.78)*8), upper=y>.656;
      const flight=.258-.59*max(0,d-.345);
      const stair=pool((flight-y)*45)+.9*pool((flight-y-.113)*48);
      const light=pool((y-.282)*5.3)*(.6+.27*cos((a-1.6)*4))+.54*pool((y-.83)*9.25);
      const level=upper?.86+.17*screen:.58+.23*y;
      const col=[88+68*glint,149+34*glint,171+21*glint];
      const b=.59+.34*shaft;
      const highlight=stair*.34+glint*.15;
      const floorEdge=abs(y-.65)<.022;
      const k=floorEdge?.66:1;
      return [strength(col,(level+highlight+tint)*k*b),
        strength(upper?[168,195,198]:[255,190,123],(.043+.54*light+.09*glint+.31*stair+tint)*b*k),52,79];
    }
    case 4: {
      // The main windbreak uses the full island. Recessed doors on the
      // flanks catch a smaller, cooler version of the same reflection.
      const outer=x<.088||x>.912||y<.045;
      const bar=abs(y-.62)<.016 || (line(x+.02,5)<.095 && y<.62);
      const lobby=(y<.62 && !bar)?(x<.5?.26:.32):.13;
      const light=pool((x-.39)*13,(y-.84)*19)+pool((x-.74)*15,(y-.84)*21);
      const rim=pool((x+.26*y-.59)*7)+.4*pool((x-.18*y-.61)*17);
      const sill=pool(0,(y-.19+x*.09)*34);
      const k=outer?.51:bar?.65:1;
      return [strength([114,158,166],k*(.32+.14*y+.33*rim+.14*light+.24*sill+lobby*.57)),
        strength([247,186,114],k*(.09+.11*y+.13*rim+.38*light+.21*sill+lobby)),48,86];
    }
    case 5: return [strength([47,69,77],.89+.1*y),[10,15,18],93,87];
    case 6: return [strength([196,201,203],.79+.18*sin(y*7+x*3)+.14*y),
       strength([129,141,144],.24+.17*x+.1*y),103,155];
    case 7: {
      const joint=line(x,2)<.024||y<.046||y>.956;
      const grain=sin(96*x+sin(24*y)*4)*sin(75*y);
      return [strength([201,188,169],joint?.76:.9+.082*y+.04*grain),
        strength([128,102,70],joint?.25:.33+.37*pool((x-.5)*1.64,(y-.97)*2.7)),185,7];
    }
    case 8:
    case 9: {
      const face=slot===8, joint=line(x,4)<.038, edge=face?y>.91:y>.94;
      const k=edge?1.21:joint?.79:face?.85+.1*y:1;
      return [strength([196,165,149],k+.036*sin(x*101+sin(y*21))),
        strength([140,117,94],edge?.62:joint?.12:face?.22+.06*y:.32+.034*x),181,8];
    }
    case 10: {
      const joint=line(y,12)<.066||line(x+.0625*(floor(y*12)%2),8)<.074;
      const edge=line(x,1)<.032||line(y,1)<.031;
      const colour=edge?[178,164,154]:floor(12*y)%3?[157,88,69]:[202,146,113];
      return [strength(colour,joint?.76:.98+.045*sin(floor(y*12)+floor(x*8)*2)),[37,27,21],191,5];
    }
    case 11: {
      const joint=line(x,6)<.049||line(y,6)<.049;
      const grain=.96+.028*sin(floor(x*6)+floor(y*6)*1.36);
      const edge=line(y,1)<.045||line(x,1)<.04;
      return [strength([182,163,146],grain*(joint?.74:edge?.84:1)),
        strength([77,62,47],.43+.62*pool((x-.5)*2,(y-.55)*2)),177,5];
    }
    case 12: {
      const joint=line(x,3)<.031||line(y,3)<.032;
      const wash=pool((x-.5)*2.34,(y-.67)*2);
      return [strength([209,201,183],(joint?.68:.81)+.145*wash),
        strength([219,172,111],.19+.37*wash),153,34];
    }
    case 13: {
      const rim=line(y,2)<.03||line(x,3)<.028;
      const sky=pool((x-.45+y*.4)*4);
      return [strength([78,139,151],rim?.36:.65+.2*sky+.15*y),
        strength([144,174,171],rim?.08:.2+.16*sky+.15*y),52,53];
    }
    case 14: return [[239,228,199],[255,215,147],108,23];
    default: return [strength([71,97,41],.61+.33*y+.12*sin(21*x+y*3)+.07*cos(51*x+y*3+sin(28*y))),black,194,4];
  }
}

function atlas(doc) {
  const names = ['Foyer, granite and plaza','Deck and entrance lights','Surface finish'];
  const maps = names.map(() => new PNG({width:256,height:256}));
  for (let j=0;j<256;j++) for (let i=0;i<256;i++) {
    const [base,glow,rough,metal] = swatch(4*(j>>6)+(i>>6),((i%64)-2)/59,1-((j%64)-2)/59);
    for (const [m,rgb] of [base,glow,[255,rough,metal]].entries())
      maps[m].data.set([...rgb.map(x=>min(255,max(x,0))),255],4*(j*256+i));
  }
  return maps.map((m,i)=>doc.createTexture(names[i])
    .setImage(PNG.sync.write(m)).setMimeType('image/png'));
}

// Carry exact UV bytes through the builder's colour-aware weld. Reserve
// red 248..255 for the new Blender loops. Tag ordinary colours by bucket,
// so a dark window and a panel can share RGB without sharing emission.
export function stageFinish({b,d}) {
  const saved=[],index=new Map();
  for(const builder of [b,d])for(const [slot,group] of builder.buckets.entries()){
    const {color}=group;
    for(let i=0;i<color.length;i+=3){
      if(round(color[i]*255)>=248)continue;
      const rgb=color.slice(i,i+3).map(v=>round(v*255));
      const key=slot*16777216+rgb[0]*65536+rgb[1]*256+rgb[2];
      if(!index.has(key))index.set(key,saved.push([slot,...rgb])-1);
      const n=index.get(key);
      if(n>=65536)throw Error('Stage palette overflow');
      color[i]=0;color[i+1]=(n>>8)/255;color[i+2]=(n&255)/255;
    }
  }
  return doc => {
    const [p] = doc.getRoot().listMeshes()[0].listPrimitives();
    const colors = p.getAttribute('COLOR_0').getArray(), uv = new Uint8Array(colors.length/3*2);
    for (let i=0,j=0;i<colors.length;i+=3,j+=2) {
      if (colors[i]>=248) {
        uv[j]=colors[i+1]; uv[j+1]=colors[i+2];
        colors.fill(255-16*(255-colors[i]),i,i+3);
      } else {
        const [slot,r,g,b] = saved[colors[i+1]*256+colors[i+2]];
        colors.set([r,g,b],i);
        uv[j]=slot*21+10; uv[j+1]=32;
      }
    }
    p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
      .setType('VEC2').setArray(uv).setNormalized(true));
    const [base,emission,finish] = atlas(doc);
    const mat = p.getMaterial().setBaseColorTexture(base).setEmissiveTexture(emission).setEmissiveFactor([1,1,1])
      .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(finish).setExtras({receiveShadow:true});
    for (const info of [mat.getBaseColorTextureInfo(),mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
      info.setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729);
  };
}
