import {slat,rock} from './north-chilbo-canvas.js';
import {X,Z,H} from './north-chilbo-clay.js';

export function* benches(k,floor,block){
  for(const x of [-7.248,-3.681,3.721,7.292]){
    const z=6.226,base=floor(X+x,Z+z)-H;
    k.place(X+x,H+base,Z+z,0);
    for(const u of [-1.224,1.224]){
      k.box(u,-.003,0,.263,.757,.391,0xb8a995,rock);
      k.box(u,.289,0,.105,.147,.421,0x47352d);
      k.box(u,.631,.216,.062,.731,.061,0x3c4948);
    }
    for(const s of [-1,1]){
      k.box(0,.419,.109*s,3.121,.087,.197,0xb8885e,slat);
      k.box(0,.813+s*.096,.166,3.112,.167,.056,0xa6794f,slat);
    }
    for(const u of [-1.224,1.224])for(const y of [.731,.898]){
      k.front(u,y,.131,.044,.042,0x5c5148);
    }
    block(x,base-.388,z,3.137,.545,1.427);
    yield;
  }
  // Water flasks and the small enamel cups used during a break.
  k.place(X+7.565,floor(X+7.292,Z+6.226)+.465,Z+6.187,0);
  for(const s of [-1,1]){
    const u=.281*s;
    const ink=s<0?0x296d71:0xbc4931;
    k.barrel(u,0,[[0,.071,0x27363a],[.03,.076,ink],[.266,.073,ink],
      [.296,.047,0xd2c5b3],[.342,.049,ink],[.363,.039]],10);
    k.barrel(u*.489,-.026,[[0,.041,0xeae5d0],[.075,.048,0x294d69],[.089,.048]],9);
  }
}
