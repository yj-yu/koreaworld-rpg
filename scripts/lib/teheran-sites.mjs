// Existing office parcels, in metres along and across Teheran-ro.
// Preserve worker indices, signs, shops, doors, paths and the ground collider.
// Only the upper storeys move to the near model and the shared far skyline.
import { installHighrise } from './highrise-site.mjs';
import { yeoksamGrade } from './yeoksam-grade.mjs';

const gs={
  id:'gs-tower',name:'GS타워',english:'GS Tower',
  tile:'10_14', index:166, previous:166.9, flags:48,
  key:'5dc67caeae65efae2a9050f772b74217fad3f0aac7a98fc6339a4e28a7dd572c',
  x:5260.9,z:7140.6,ry:Math.acos(.9365),h:177.1,r:96,
  floors:38,landing:[-24.7,10.35],
  porch:[5184.1,7183.3,15.8],lobby:167,
};
const db={
  id:'db-financial-center',name:'DB금융센터',english:'DB Financial Center',oldLabel:'동부금융센터',
  tile:'13_13',index:244,previous:122.5,flags:12,
  key:'21568333571150847c43f7a323caaa06860c71987ecf88cadafc4b6cbd1a3433',
  x:6771.4,z:6731.3,ry:Math.acos(.932),h:158.3,r:44,
  floors:35,landing:[-2.1,-.6],
  porch:[6767.2,6718.9,10.3],lobby:244,
};
const si={
  id:'seoul-international-tower',name:'서울 인터내셔널 타워',english:'Seoul International Tower',
  sign:'SI타워',oldLabel:'서울인터네셔널타워',
  tile:'10_14',index:168,previous:108.5,flags:20,
  key:'ed90586f9116ef5507a8d7083a87719ee88136c0324b62d7e6ba901ed50f2526',
  x:5270.9,z:7203.9,ry:Math.acos(.931),h:108.5,r:43,
  floors:25,landing:[0,-12.95],
  porch:[5278.5,7223.3,8],lobby:168,
};
const aju={
  id:'aju-building',name:'아주빌딩',english:'Aju Building',
  tile:'10_14',index:169,previous:886*.1,flags:12,
  key:'84540f8bae31e66613f56362df54159dfc2c65593dac5ac623c9b6113f0be5f6',
  x:5222.15,z:7232.65,ry:Math.acos(.93445),h:88.6,r:28,
  floors:20,landing:[13.6,0],
  porch:[5224.1,7245.5,6.6],lobby:169,
};
export const sites=[gs,db,si,aju];

export function installTower(site,asset,coll,far) {
  // Negative tags align night courses across the high and low blocks.
  // Do not light the helipad or the plant rooms.
  const walls=site===gs?[-14,-14,0,9,9,9,...far.slice(6).map(()=>-14)]:
    site===db?[-14,-8,-8,-8,0]:site===si?[-14,0,0,6]:[-14,0];
  installHighrise(site,asset,coll,far,walls,site===gs?yeoksamGrade:undefined);
}
