// Busan, The Sharp Centum Park I. OpenStreetMap contributors (ODbL).
import {buildCentumPark} from './lib/centum-park.mjs';

const sites=[
  // OpenStreetMap way 779898630
  {id:'centum-park-101',name:'더샵 센텀파크 1차 101동',title:'The Sharp Centum Park I 101',x:189096,z:264726,dem:80.06,top:128,floors:41,entry:4,
    plan:[[-7,-11],[-1.2,-22.4],[10.4,-16.2],[4.3,-4.2],[23.1,25.9],[14,31.8],[-4.2,2.6],[-19.5,3.9],[-20.6,-9.9]]},
  // OpenStreetMap way 779898636
  {id:'centum-park-102',name:'더샵 센텀파크 1차 102동',title:'The Sharp Centum Park I 102',x:189046,z:264729,dem:77.29,top:157,floors:51,entry:8,
    plan:[[-14.2,23.3],[-10.6,-0.3],[-17.2,-10.3],[-6.8,-17.5],[0.8,-6],[11.7,-13.6],[18,-4.1],[9.7,1.7],[5.9,26.5]]},
  // OpenStreetMap way 779898631
  {id:'centum-park-103',name:'더샵 센텀파크 1차 103동',title:'The Sharp Centum Park I 103',x:189134,z:264800,dem:83.2,top:128,floors:41,entry:4,
    plan:[[-7.3,-11.2],[-1.5,-22.6],[10.1,-16.4],[4,-4.4],[22.7,25.7],[13.7,31.6],[-4.5,2.4],[-19.9,3.7],[-21,-10.1]]},
  // OpenStreetMap way 779898633
  {id:'centum-park-104',name:'더샵 센텀파크 1차 104동',title:'The Sharp Centum Park I 104',x:189072,z:264803,dem:79.78,top:157,floors:51,entry:8,
    plan:[[-13.6,22.6],[-10,-0.9],[-15.1,-8.6],[-4.6,-15],[1.3,-6.2],[10.6,-12.9],[16.8,-3.5],[10.4,1],[6.6,25.9]]},
  // OpenStreetMap way 779898632
  {id:'centum-park-105',name:'더샵 센텀파크 1차 105동',title:'The Sharp Centum Park I 105',x:189173,z:264873,dem:83.06,top:128,floors:41,entry:4,
    plan:[[-7,-10.8],[-1.2,-22.2],[10.4,-15.9],[4.3,-3.9],[23,26.1],[14,32.1],[-4.2,2.9],[-19.6,4.2],[-20.7,-9.6]]},
  // OpenStreetMap way 779898634
  {id:'centum-park-106',name:'더샵 센텀파크 1차 106동',title:'The Sharp Centum Park I 106',x:189101,z:264876,dem:82.41,top:157,floors:51,entry:8,
    plan:[[-13.7,23.5],[-10.1,0],[-16.7,-10],[-6.3,-17.3],[1.3,-5.7],[12.3,-13.3],[18.5,-3.8],[10.3,1.9],[6.5,26.8]]},
  // OpenStreetMap way 779898635
  {id:'centum-park-107',name:'더샵 센텀파크 1차 107동',title:'The Sharp Centum Park I 107',x:189126,z:264946,dem:79.68,top:157,floors:51,entry:8,
    plan:[[-14.2,23.7],[-10.6,0.2],[-17.2,-9.9],[-6.8,-17.1],[0.7,-5.5],[11.7,-13.2],[18,-3.6],[9.7,2.1],[5.9,26.9]]},
  // OpenStreetMap way 779898637
  {id:'centum-park-108',name:'더샵 센텀파크 1차 108동',title:'The Sharp Centum Park I 108',x:189152,z:265019,dem:75.12,top:157,floors:51,entry:8,
    plan:[[-13.7,23.7],[-10.1,0.1],[-16.7,-9.9],[-6.3,-17.1],[1.3,-5.5],[12.2,-13.2],[18.5,-3.7],[10.2,2.1],[6.4,26.9]]},
  // OpenStreetMap way 779898642
  {id:'centum-park-109',name:'더샵 센텀파크 1차 109동',title:'The Sharp Centum Park I 109',x:189212,z:264965,dem:77.23,top:134,floors:43,entry:6,
    plan:[[-23.8,-22.7],[-15.4,-8.8],[10.1,-9.8],[17.5,-22.7],[29.6,-15.3],[22,-2],[42.1,30.7],[33.3,36.4],[13,3.3],[-14,4.3],[-20.4,17.6],[-34.8,10.3],[-28.2,-3.5],[-35.4,-15.3]]},
  // OpenStreetMap way 779898638
  {id:'centum-park-110',name:'더샵 센텀파크 1차 110동',title:'The Sharp Centum Park I 110',x:189178,z:265092,dem:70.52,top:157,floors:51,entry:8,
    plan:[[-14.1,23.7],[-10.6,0.1],[-17.2,-9.9],[-6.8,-17.1],[0.8,-5.6],[11.8,-13.2],[18.1,-3.7],[9.8,2.1],[6,26.9]]},
  // OpenStreetMap way 779898639
  {id:'centum-park-114',name:'더샵 센텀파크 1차 114동',title:'The Sharp Centum Park I 114',x:189205,z:265170,dem:65.65,top:157,floors:51,entry:8,
    plan:[[-17.4,22],[-11,-1.2],[-17.1,-12.3],[-7.2,-18],[-0.2,-4.9],[16.6,-14.5],[21.7,-4.9],[10.9,1.3],[3.5,28.1]]},
];
for(const site of sites)await buildCentumPark(site,'one');
