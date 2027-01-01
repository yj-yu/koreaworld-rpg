import {sash} from './north-nampho-sashes.js';

const putty=0xc5c8c3,shale=0xa6aca6,paint=0x467087;
export function ends(m,a,b,old,pad,near){
  const {block}=m;
  for(const s of [-1,1]){
    const x=a*s,tall=old?2.458:2.71;
    for(const t of [-1,1]){
      const z=b*t*(old?.449:.646);
      for(let j=0;j<3;j++)sash(m,x,.931+j*tall,z,1.36,1.316,0,-s,8+j+t,near);
      if(!old){
        for(let j=0;j<3;j++)sash(m,x,.726+j*tall,1.487*t,1.621,1.603,0,-s,7+j+t,near);
      }
      if(near){
        // Thin blue concrete hoods above the windows below the hips.
        for(let k=0;k<3;k++){
          block(x+.088*s,.762+tall*k,z,.236,.082,1.673,old?putty:shale,true);
          block(x+.044*s,2.394+tall*k,z,.145,.09,1.572,old?0x8c9ea3:putty,true);
        }
      }
    }
    if(old){
      // Shared entry off the end of the lane. The ground varies by a metre.
      const h=pad(x,0);
      block(x+s*.046,h-.228,0,.172,2.425,2.294,0xf2eee2);
      block(x+s*.142,h-.061,0,.088,2.143,1.932,0x45545a);
      for(const q of [-1,1]){
        block(x+s*.189,h-.1,q*.416,.073,2.073,.794,paint);
        block(x+s*.228,h+1.112,q*.416,.026,.708,.55,0x789498);
        if(near){
          block(x+s*.254,h+1.471,q*.416,.026,.045,.597,0x36576c,true);
          block(x+s*.272,h+.821,q*.13,.076,.182,.043,0xadad9a,true);
        }
      }
      block(x+s*.441,h+2.187,0,.933,.139,2.727,0xb3b6b2);
      block(x+s*.479,h+2.317,0,.994,.091,2.826,paint);
      for(let j=1;j<3;j++)sash(m,x,.528+j*tall,0,1.077,1.61,0,-s,19+j,near);
      block(x+s*.068,2.535,-1.473*s,.158,.426,.354,0x55798f);
      if(near){
        for(const i of [-1,1])block(x+s*.153,2.721+i*.091,-1.473*s,.028,.043,.23,0xd4d5bf,true);
      }
    }else{
      for(let j=1;j<3;j++){
        const h=.266+j*tall;
        block(x+.403*s,h,0,.871,.167,5.911,shale);
        block(x+.795*s,h+.162,0,.124,.735,5.817,putty);
        block(x+.791*s,h+.893,0,.164,.086,5.882,0x7f8987);
        for(const q of [-1,1])block(x+s*.396,h+.158,2.841*q,.788,.741,.146,putty);
        if(near){
          block(x+.543*s,h+.168,-1.003,.478,.782,.604,0x728878,true);
          block(x+.543*s,h+.954,-1.003,.492,.05,.624,0x535c59,true);
        }
      }
    }
  }
}

export function ledges(m,a,b,old,pad){
  for(const s of [-1,1]){
    const u=(2*a-2.86)*s*(old?2.5/9:3.5/13),v=-b-.451;
    const door=pad(u,-b);
    m.hit(u,v,2.637,.998,door+2.528,door+2.333);
    if(old){
      const h=pad(a*s,0);
      m.hit((a+.466)*s,0,.978,2.826,h+2.408,h+2.187);
      continue;
    }
    for(let j=1;j<3;j++){
      const h=.266+j*2.71;
      m.hit((a+.414)*s,0,.851,5.911,h+.979,h);
      for(const t of [-1,1])m.hit(t*(2*a-2.86)*5/13,s*(b+.426),5.473,.866,h+1.036,h);
    }
  }
}
