// One atlas row per floor, reading from the parapet down. The wider
// family rooms, narrow bedrooms, screened service windows and railings
// have different transoms. The night circuit belongs to the same room.
const {floor,round,exp,min}=Math;
const mix=(a,b,t)=>a.map((v,i)=>round(v+t*(b[i]-v)));
const shade=(a,m)=>a.map(v=>min(255,round(v*m)));
const dim=[6,10,16],limestone=[235,236,231],silver=[164,177,181];
function rand(u,v){
  const n=Math.imul(u+163,741103597)^Math.imul(v+27,13816793);
  const a=Math.imul(n^(n>>>16),243717817);
  return ((a^(a>>>14))>>>0)/4294967296;
}
const glint=(x,c,width)=>exp(-(((x-c)/width)**2));

function windows(first){
  return (u,v,i,j)=>{
    const col=floor(i/16),row=floor(j/9);
    const x=i%16,y=j%9;
    const wide=col<8, pair=col>=8&&col<12, balcony=col>=12&&col<16;
    const narrow=col>=16&&col<19,slit=col===19;
    const choice=rand(first+col,row),open=rand(col+51,2*row+first);
    const curtain=rand(floor(i/8)+first,3*row);
    const light=choice>.55&&open>.086;
    const stone=col===20?[105,119,130]:limestone;
    const sill=col===20||balcony?silver:stone;
    // The lower glass is darker where the other towers are reflected.
    const sky=.22+.47*(1-v)+.114*open+.19*glint(u,.31,.14);
    let day=mix([36,62,81],[161,196,218],sky);
    if(v>.4+.33*rand(col,22))day=mix(day,[36,63,81],.23);
    let night=light?shade(choice>.76?[239,199,145]:[183,216,225],.63+curtain*.31):dim;
    if(slit){
      const louver=y%2?[75,80,79]:[99,102,100];
      return [y===0?silver:y===1?stone:x<=1||x>=14?limestone:louver,dim];
    }
    if(y===0)return [shade(sill,.89),dim];
    if(y===8)return [sill,dim];
    if(y===1)return [[47,61,72],dim];
    if(y===2||y<2+floor(5.62*curtain**4)){
      day=mix(day,[183,190,191],y===2?.17:.59);
      night=shade(night,y===2?.97:.46);
    }
    if(x===0||x===15||!narrow&&x===8||wide&&(x===4||x===12)){
      return [balcony?limestone:shade(silver,x===0?.38:.86),shade(night,.18)];
    }
    if(balcony&&y>=5){
      if(y===5||x%2===0)return [shade(limestone,y===5?1:.81),dim];
      return [shade(day,.62),shade(night,.38)];
    }
    if(y===6&&!balcony&&(!narrow||col!==16)){
      day=mix(day,[33,45,57],.36);
      night=shade(night,.44);
    }
    if(y===7){
      day=shade(day,.83);
      night=shade(night,.48);
    }
    if((wide||pair)&&open>.81&&x>11)day=shade(day,x===12||y===3?.48:1.16);
    return [day,night];
  };
}

export function forestGlass(site){
  const first=site.index+31,rows=site.floors-4;
  return cell=>{
    cell('flat',0,0,340,4+rows*9,windows(first));
    // Cladding and service wing have their own coursing. The base
    // changes colour across the arc without breaking the joints.
    cell('stone',340,0,64,4+rows*9,(u,v,i,j)=>{
      const band=floor(i/20),x=i%20;
      const slab=[limestone,[109,126,136],[161,173,181]][band];
      const grain=rand(first+floor(i/10),floor(j/4.5));
      const seam=x%10===0||j%9===0||j%9===4;
      return [shade(slab,(.977+.041*grain)*(seam?.874:1)),shade(dim,band===1?.62:1.6)];
    });
    // The two upper rows of shops share a band of recessed display
    // windows. In daylight the upper glass reflects the pale terrace.
    cell('shops',0,346,404,66,(u,v,i,j)=>{
      const x=i%20,y=j%31,k=floor(i/20);
      const seed=rand(k+first,floor(j/31));
      if(y<2||y>28)return [[113,123,127],dim];
      if(y===3||y===4)return [limestone,[53,45,33]];
      if(x===0||x===10||y===6||y===23)return [[48,60,66],dim];
      const lamp=glint(y,10,2.1)*(.38+.62*glint(x,12,8));
      const reveal=glint(x,4,2)+glint(x,14,2);
      const door=y>13&&x>6&&x<14;
      const glass=shade([71,100,113],.64+.19*seed+.28*lamp+.27*(1-v)+.08*reveal);
      const inside=shade(seed>.28?[236,195,145]:[133,177,182],
        .16+.18*seed+.51*lamp+(door?.11:.21)*reveal);
      if(y===7)return [shade(glass,.58),dim];
      // Recessed jambs and a warm light well, seen through cooler
      // reflected glazing at street level. Keep the upper row darker.
      const base=j>=31,light=base?1:.72;
      const pier=x===1||x===19||x===11;
      const display=base&&y>=16&&y<23&&((x>2&&x<8)||(x>12&&x<18));
      const glow=display?(y===16||y===20?.56:.28):.18;
      const liner=shade(inside,light*(pier?.35:display?.84:1));
      return [mix(shade(glass,pier?.7:1),liner,glow),liner];
    });
    // The same 34 panel courses need only six samples apiece. Reserve
    // the rest of the strip for the promenade, aprons and terrace door.
    cell('panels',404,0,20,208,(u,v,i,j)=>{
      const x=i%8,y=j%6;
      if(!x||!y)return [[147,148,143],dim];
      const warm=rand(floor(i/8)+first,floor(j/6));
      const tint=y===1?1.013:.91+.08*warm;
      return [shade([209,208,201],tint),shade([23,22,19],tint)];
    });
    cell('path',404,208,20,100,(u,v,i,j)=>{
      const row=floor(j/6),a=i+2*(row%2);
      const grout=a%4===0||j%6===0;
      const value=(.948+.072*rand(floor(a/4),row))*(grout?.961:1);
      return [shade([225,216,198],value),shade([27,27,23],value)];
    });
    cell('paving',404,308,20,40,(u,v,i,j)=>{
      const border=i===0||i===15||j>33;
      const entry=i>=4&&i<=11&&j<14;
      const tile=.94+.09*rand(floor((i+1)/3),floor(j/6));
      const value=border?.69:entry?(j%2?.46:.31):tile*(j%6&&(i+1)%3?1:.87);
      return [shade([176,174,164],value),shade([36,34,27],value)];
    });
    cell('lift',404,348,20,36,(u,v,i,j)=>{
      if(i===0||i===15||j===31)return [[77,86,87],dim];
      if(j<4)return [[144,153,148],[25,28,32]];
      if(j===18)return [[184,197,190],[57,58,53]];
      const dark=i%8===1||i%8===7;
      const wash=glint(j,7,2.7)+.6*glint(j,12,6);
      const glow=(dark?.44:1)*(.37+.52*wash+.12*glint(i,8,3));
      const reflection=mix([39,65,76],[110,146,163],glow);
      return [reflection,shade([197,158,114],glow)];
    });
    cell('coping',404,384,20,28,(u,v,i,j)=>{
      const gap=i%4===0||j%6===0;
      const t=(gap?.977:1)*(.965+.043*rand(floor(i/4),floor(j/6)));
      return [shade([203,201,185],t),dim];
    });
  };
}
