import {stone,screen,path,oak,bed,basket,greens,gravel} from './north-taechong-paint.js';

// The narrow frontage leaves enough room at the ends of the
// blocks for the gravel walk. Send the main path through the gate.
const cream=0xf0eee4,washed=0xc6c4bb;
export const wallX=6.82,wallZ=7.56,gateL=-3.446,gateR=-1.254;
export function* enclosure({place,box,front,face,barrel},near){
  function run(x,z,yaw,n,w,first=0,last=n){
    place(x,0,z,yaw);
    front(0,.05,0,w,.594,0xe0dacc,stone,.735);
    front(0,.734,0,w,.806,0xffefd5,screen,.87);
    if(near){
      front(0,.709,.12,w,.763,0xfff3df,screen,.842);
      box(0,.317,.039,w,.098,.237,washed);
      box(0,1.128,.047,w,.089,.253,cream);
      // Shallow gravel channels outside the low wall. The opening in
      // front of the gate is bridged by the last slab of the path.
      const a=-w/2,b=w/2;
      face([a,.062,.568],[b,.062,.568],[b,.023,.219],[a,.023,.219],0xbba685,gravel);
      face([a,.023,.219],[b,.023,.219],[b,.174,.042],[a,.174,.042],0x887962,gravel);
      face([a,-.314,.568],[b,-.314,.568],[b,.062,.568],[a,.062,.568],0x877050);
      for(const u of [a,b]){
        face([u,-.314,.568],[u,.062,.568],[u,.023,.219],[u,-.314,.219],0x98856d);
      }
    }else front(0,1.128,.021,w,.12,cream);
    for(let j=first;j<=last;j++){
      const u=w*(j/n-.5);
      if(!near){
        front(u,.657,.06,.254,1.258,cream);
        continue;
      }
      box(u,.485,.055,.254,1.528,.301,cream);
      box(u,1.21,.056,.312,.101,.37,washed);
      box(u,1.287,.056,.363,.073,.42,cream);
    }
  }
  const X=wallX,Z=wallZ;
  run(0,-Z,180,5,2*X,1,4);
  run(-X,0,90,5,2*Z);
  yield;
  run(X,0,-90,5,2*Z);
  run((X+gateR)*.5,Z,0,3,X-gateR,0,2);
  run((gateL-X)*.5,Z,0,1,X+gateL,1);
  yield;
  place(0,0,0,0);
  // The two doors fold against the inside of the fence. Model the latch
  // and diagonal brace on both faces, away from the passage.
  if(near)for(const [x,side] of [[gateL,-1],[gateR,1]]){
    const m=x+side*.577;
    front(m,.678,Z-.253,1,1.087,0xe5c288,oak);
    for(const y of [.186,1.182])box(m,y,Z-.244,1,.086,.068,0x9d7445);
    for(const u of [-.477,.477])box(m+u,.679,Z-.254,.076,1.128,.072,0xad7946);
    const a=m-side*.424,b=m+side*.424;
    face([a,.21,Z-.297],[b,1.046,Z-.297],[b,1.144,Z-.297],[a,.308,Z-.297],0xd5954c);
    box(m+side*.392,.69,Z-.3,.159,.058,.059,0x3e3931);
  }

  function paving(x,z,w,d,h,art,col){
    face([x-w/2,h,z+d/2],[x+w/2,h,z+d/2],[x+w/2,h,z-d/2],[x-w/2,h,z-d/2],col,art,.963);
    if(near)box(x,h-.187,z,w,.358,d,col===cream?0xb9a991:0x845e40);
  }
  paving(-2.35,5.897,1.53,4.379,.07,path,cream);
  paving(2.714,5.62,5.461,2.924,.119,bed,0xfff9ed);
  paving(-5.148,5.614,2.137,2.934,.122,bed,0xf6ebda);
  if(!near)return;
  yield;
  // Three glazed earthenware jars on low flat stones. A woven cover
  // leans on the shortest one under the kitchen window.
  box(-5.142,-.01,1.88,1.997,.289,1.129,0xada397);
  for(const [x,z,h,r,col]of [[-5.733,1.8,.631,.255,0x593828],[-5.117,1.747,.725,.31,0x50312a],[-4.514,1.97,.43,.222,0x76503e]]){
    const p=(f,w,c=col)=>[.137+f*h,w*r,c];
    barrel(x,z,[p(0,.6),p(.22,.836),p(.537,1),p(.671,.99,0x92684c),p(.69,.978),
      p(.866,.681),p(.892,.671,0x35271f),p(.942,.748),p(.973,.748),p(1,.301)],9);
  }
  box(-4.536,.214,2.357,.466,.066,.116,0xb49462);
  face([-4.772,.217,2.39],[-4.31,.217,2.39],[-4.31,.55,2.212],[-4.772,.55,2.212],0xffefd2,basket);
  // Thin raised lips in the larger bed keep its furrows readable along
  // the length of the road, even without real-time shadows.
  for(let j=0;j<6;j++){
    const x=.429+j*.902;
    const a=x-.276,b=x+.27;
    face([a,.127,7.01],[x,.194,7.01],[x,.194,4.231],[a,.127,4.231],0xc6ad92,bed);
    face([x,.194,7.01],[b,.127,7.01],[b,.127,4.231],[x,.194,4.231],0xb69c84,bed);
  }
}

// This suffix disappears after the autumn harvest. The paths, jars,
// front gates and cultivated ridges remain through the winter.
export function seedlings({face},near){
  function row(x,z,w,d,level,col){
    face([x-w,level,z+d],[x+w,level,z+d],[x+w,level,z-d],[x-w,level,z-d],col,greens);
    if(!near)return;
    for(const t of [-1,1]){
      const u=x+t*w*.5;
      for(const q of [-1,1]){
        const a=u+q*w*.401,b=u-q*w*.529;
        face([a,level-.126,z+d],[b,level+.144,z+d],[b,level+.144,z-d],[a,level-.126,z-d],
          q===1?0xc4d39c:0xe1eaac,greens,.817);
      }
    }
  }
  for(const z of [4.976,6.333]){
    for(const x of [.887,2.691,4.496])row(x,z,.84,.664,.306,0xe1ed9b);
    row(-5.084,z,.887,.661,.246,0xfcd899);
  }
}
