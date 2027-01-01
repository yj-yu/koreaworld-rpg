import {level} from './north-sasum-yard.js';
import {rod} from './north-moorings.js';

const green=0x286449,iron=0x566059,stone=0xb5a893,seat=0x8a502c;
export function fixtures(k,block){
  // Three bars of successively lower height at the right of the yard.
  const h=level;
  for(let i=0;i<4;i++){
    const x=8.93+i*1.269,z=6.337,y=h+2.093-.223*Math.max(0,i-1);
    k.barrel(x,z,[[h-.031,.158,stone],[h+.066,.14,iron],[h+.113,.069,green],
      [h+.412,.052,green],[y,.046,iron],[y+.04,.044]],7);
    block(x,h,z,.221,.221,y-h+.096);
    if(i===3)continue;
    const at=y-(i?.286:.068);
    rod(k,[x,at,z],[x+1.269,at,z],.024,iron);
    for(const s of [0,1]){
      k.box(x+s*1.269,at,z,.124,.082,.105,0x36463a);
      k.box(x+s*1.269,at,z+.06,.023,.026,.019,0x97978d);
    }
  }
  block(10.833,h+.937,6.337,3.886,.106,1.246);
  // A slatted bench under the side windows.
  const x=-6.763,z=6.54;
  for(const s of [-1,1]){
    const a=x+s*.824;
    for(const d of [-.137,.137]){
      rod(k,[a+.079*s,h,z+d*1.34],[a,h+.414,z+d],.031,green);
    }
    rod(k,[a,h+.377,z-.238],[a,h+.377,z+.238],.032,green);
    rod(k,[a,h+.359,z-.181],[a,h+.827,z-.284],.026,green);
  }
  for(let i=0;i<4;i++)k.box(x,h+.432,z-.167+i*.111,2.124,.051,.096,seat);
  for(let j=0;j<2;j++)k.box(x,h+.672+.126*j,z-.244-j*.027,2.144,.104,.039,seat);
  block(x,h,z,2.149,.531,.883);
  // The line is lowered and tied off. No event is being staged.
  const m=-9.619,b=4.236;
  k.box(m,h+.084,b,.803,.181,.741,stone);
  k.box(m,h+.249,b,.598,.18,.528,0x958c7b);
  k.barrel(m,b,[[h+.34,.12,iron],[h+.81,.074,0xb5ada2],[h+4.767,.038,0xb5ada2],
    [h+5.475,.034,0xcbab65],[h+5.561,.077,0xd0aa5a],[h+5.649,.022]],8);
  k.box(m+.053,h+1.071,b,.15,.044,.049,iron);
  for(const s of [-1,1])rod(k,[m+.101,h+1.099,b],[m+.057,h+5.487,b+s*.038],.006,0xc1b898);
  block(m,h,b,.663,.58,5.647);
}
