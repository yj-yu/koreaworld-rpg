import {rod} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {sides} from './north-chongjin-yard-paint.js';

const cloth=0x4b4d3a,canvas=0x565742,strap=0x807257,iron=0x62594b;
export function parcel(k){
  // A half-full canvas holdall. The flatter bottom rests on the
  // planks. Follow the bulge of the bag with the two webbing straps.
  const v=.071;
  rings(k,[
    [-.213,.139,v,.327,.229],[-.214,.181,v,.392,.27,cloth],
    [-.217,.263,v,.408,.277,0x454737],[-.219,.39,v,.376,.266,cloth],
    [-.239,.464,v,.356,.203,canvas],[-.258,.513,v,.333,.124,canvas],
    [-.253,.53,v,.274,.043,cloth],[-.253,.531,v,.176,.004,iron]
  ],16);
  k.box(-.255,.53,v,.545,.017,.026,0x372f24);
  k.box(-.476,.546,v,.051,.014,.032,0xb5996b);
  for(const s of sides){
    const z=v+s*.194;
    for(const d of sides){
      const x=-.232+d*.183;
      const edge=[[x,.146,z],[x,.223,v+s*.26],[x,.358,v+s*.25],
        [x,.419,v+s*.219],[x,.482,v+s*.169],[x,.511,v+s*.111]];
      for(let j=1;j<edge.length;j++)rod(k,edge[j-1],edge[j],.014,strap);
      k.box(x,.423,v+s*.217,.044,.057,.019,0x918970);
      rod(k,edge.at(-1),[-.277+d*.107,.602,v+s*.049],.016,0x373729);
    }
    rod(k,[-.386,.599,v+s*.049],[-.168,.602,v+s*.049],.022,strap);
  }
  k.box(.145,.259,.081,.08,.164,.246,0x3f4333);
  k.box(.183,.309,.089,.025,.036,.22,0x5f5d42);
  k.box(.195,.271,.09,.021,.029,.039,0xb79961);
}
