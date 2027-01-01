// District offices. Each whole site stood as one block of the height of its tower:
// Mapo-gu 58 m over 6,300 m2, Dobong-gu 86 m over 5,800 m2, Seongbuk-gu 55 m with its open gate
// closed, Seongdong-gu 65 m over 2,200 m2. The new Dongjak-gu Office replaces the old market of Sangdo-dong.
// Geumcheon-gu 60 m over all 139 m, with its open gate and the low council and health centre closed.
// Yongsan-gu was an upright block, its glass walls lean out by up to 14 m.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { hideParcels, installSlab, pruneSigns } from './lib/slab-site.mjs';
import { dobongOffice } from './lib/dobong-office.mjs';
import { dongjakOffice } from './lib/dongjak-office.mjs';
import { geumcheonOffice } from './lib/geumcheon-office.mjs';
import { guroOffice } from './lib/guro-office.mjs';
import { mapoOffice } from './lib/mapo-office.mjs';
import { seongbukOffice } from './lib/seongbuk-office.mjs';
import { seongdongOffice } from './lib/seongdong-office.mjs';
import { yongsanOffice } from './lib/yongsan-office.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
// A far block over a rectangle given clockwise.
const block=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-6,(b[1]+d[1])/2,w,h+6,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
{
  const x=-6745,z=35,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=16;
  const north=[-6786.6,-9.9], south=[-6801,9.8], tip=[-6712.9,43.9];
  const site={
    id:'mapo-gu-office',name:'마포구청',english:'Mapo-gu Office',gu:'마포구',x,z,dem,h:rel(base+57.9),r:85,
    north:at(north),south:at(south),tip:at(tip),bar:[north,tip,south].map(at),
    hall:[[-6769.5,27.6],[-6712.9,43.9],[-6721.7,61.9],[-6735.6,55],[-6764.8,41.1],[-6774,36.6]].map(at),
    council:[[-6816.1,37.9],[-6806.4,15.6],[-6771.2,30.9],[-6774,36.6],[-6764.8,41.1],[-6771.8,57.1]].map(at),
    east:[[-6735.6,55],[-6721.7,61.9],[-6707.3,68.7],[-6719.3,83.8],[-6743.8,72.2]].map(at),
    youth:[[-6727.5,32.5],[-6711.9,18.9],[-6674.3,53.6],[-6683.2,64.1],[-6712.9,43.9]].map(at),
    yard:[[-6764.8,41.5],[-6736,55.3],[-6744.5,72.5],[-6750,84],[-6780,73],[-6772,57.5]].map(at), pots:[[-6757,58],[-6750,61],[-6763,62],[-6754,68],[-6767,68],[-6759,73]].map(at),
    flags:[[-6741.5,60.5],[-6742.6,63],[-6743.7,65.5]].map(at), stone:at([-6768,73]),
    levels3:{ground:rel(base),deck:rel(base+18.4),hall:rel(base+18),council:rel(base+13.6),east:rel(base+11),youth:rel(base+15),top:rel(base+57.9),floors:9},
    tile:'-14_0',
    pins:[{x,z,h:58,name:'마포구청',previous:'마포구청,마포구의회,마포구보건소',english:'Mapo-gu Office'}],
    // The nursing home behind has five storeys, not 43 m.
    parcels:[
      {index:37,was:57.9,h:10,tint:[150,168,176],at:[-6739.45,37.25],key:'f3d069cf5f787c31ceaddf5fba16e109a5f7b7799d8ea5e5429141d3fc310d1f',pts:[[-6783,2],[-6748,27],[-6756,33],[-6789,9]]},
      {index:38,was:42.8,h:19,tint:[186,180,170],at:[-6662.34,3.79],key:'c6f06a3f1bffa2dfe1c68684241c707d842eb2473038acc6f7454016bf6cad4a'},
    ],
    neighbours:[{tile:'-14_-1',parcels:[{index:9,was:42,h:19,tint:[186,180,170],at:[-6714.06,-14.01],key:'3a0d2eb506abb31b4ddd60a5fa63a382c5bb50190cbd7160e4e87043600c880d'}]}],
  };
  const {asset,coll}=await mapoOffice(site), L=site.levels3;
  report(site.name,asset);
  // The bar tapers: two far blocks, the wide west half and the point.
  const mix=(p,q,t)=>p.map((v,i)=>+(v+(q[i]-v)*t).toFixed(2)), n=site.north, s=site.south, t=site.tip;
  installSlab(site,asset,coll,[block([mix(n,t,.07),mix(n,t,.5),t,mix(s,t,.2)],L.top,0x9fb0b4),block([mix(n,t,.5),mix(n,t,.92),t,mix(s,t,.66)],L.top,0xa6b9be)],[2,2]);
}
{
  const x=6094,z=-11336,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=30;
  // Metres along the north wall and back from it, from the north west corner.
  const at=([a,b])=>[+(6044.2+.9955*a-.0948*b-x).toFixed(2),+(-11382.8+.0948*a+.9955*b-z).toFixed(2)];
  const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]].map(at);
  const site={
    id:'dobong-gu-office',name:'도봉구청',english:'Dobong-gu Office',gu:'도봉구',x,z,dem,h:rel(base+85.6),r:85,
    tower:box(64,17,98.5,41.3),plant:box(84,19,97,30),frame:[2,3],
    wing:box(.3,0,48.5,24.8),slats:box(2,2,24,17),mid:[[48.5,0],[105.5,0],[105.4,24.6],[100.3,24.7],[100.3,41.5],[89.7,41.7],[89.7,46],[48.6,46]].map(at),
    southBody:[[46,46],[89.7,46],[89.7,55.3],[98.2,54.4],[97.8,74],[94,82.9],[38.5,82.4],[38.4,60]].map(at),
    drum:Array.from({length:20},(_,i)=>[45.6+14.3*Math.cos(i*Math.PI/10),58.7+14.3*Math.sin(i*Math.PI/10)]).map(at),
    porch:box(36,27,48.4,41),
    yard:[[1,25.5],[48,25.5],[48,43],[34,44],[30,52],[1,52]].map(at),
    bowls:[[1.5,28],[1.5,31],[1.5,34],[1.5,37]].map(at), posts:[27,30,33,36,39,42,45].map(y=>at([-1,y])), flags:[14,17,20,23].map(a=>at([a,27.5])),
    rings:at([9,31]), rock:at([14,46]), beds:[box(3,49,24,53)],
    levels3:{ground:rel(base),wing:rel(base+16),mid:rel(base+14),south:rel(base+13),drum:rel(base+17),tower:rel(base+15.4),crown:rel(base+77.2),top:rel(base+85.6),rows:16},
    tile:'12_-23',
    pins:[{x,z,h:86,name:'도봉구청',previous:'도봉구종합청사',english:'Dobong-gu Office'}],
    parcels:[{index:0,was:85.6,h:9,tint:[196,190,187],at:[6089.43,-11333.69],key:'73d7299ac6079dcb5e4c833bdb1b3d31e3d147275fd09cb605207e8cf07fa2fc',pts:[[52,5],[86,5],[86,38],[52,38]].map(at).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])}],
  };
  const {asset,coll}=await dobongOffice(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.tower,L.top,0xb9b6b6),block(site.wing,L.wing,0xc4bfbb),block(box(48.5,1,99,82),L.south,0xbab6b2)],[2,2,2]);
}
// Metres along the street wall from its right end as seen, and metres back from it, in metres from x, z.
const facing=([bx,bz],[ax,az],x,z)=>{
  const wide=Math.hypot(ax-bx,az-bz), u=[(ax-bx)/wide,(az-bz)/wide], at=(a,d)=>[+(bx+u[0]*a-u[1]*d-x).toFixed(2),+(bz+u[1]*a+u[0]*d-z).toFixed(2)];
  const box=(a,b,d,e)=>[[b,e],[a,e],[a,d],[b,d]].map(p=>at(...p));
  return {wide,at,box,lot:(...q)=>box(...q).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])};
};
{
  const x=3420,z=-2536,dem=heightAt(x,z),{wide,at,box,lot}=facing([3423.2,-2508.7],[3393.1,-2538.5],x,z);
  const deep=34.7, ground=+(35-dem).toFixed(2), up=v=>+(ground+v).toFixed(2);
  const site={
    id:'seongbuk-gu-office',name:'성북구청',english:'Seongbuk-gu Office',gu:'성북구',x,z,dem,h:up(55.2),r:60,
    at,wide,deep,gate:[13,25.2],hall:9.5,
    levels3:{ground,floors:12,left:up(55.2),right:up(51.05),bridge:up(46.9)},
    yard:[[-1,-7],[wide+1,-7],[wide+1,10],[-1,10]],flags:[[30,-3.2],[32,-3.2],[34,-3.2]],stone:[11.2,-2.4],beds:[[26.5,29,-3.5,-1.2],[35.5,41.5,-3.5,-1.2],[1,9,-3.5,-1.2]],
    tile:'6_-6',pins:[{x,z,h:55,name:'성북구청',english:'Seongbuk-gu Office'}],
    parcels:[{index:521,was:55.2,h:20,tint:[126,160,156],at:[3416.5,-2531.44],key:'c85da9d25e254144a46f2f484d0bdf85f9e4a0c1017c9da7d4e45d785b4ad286',pts:lot(2,40,12,33)}],
  };
  const {asset,coll}=await seongbukOffice(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(box(25.2,wide,0,deep),L.left,0x79a5a0),block(box(0,13,1,deep),L.right,0x79a5a0),block(box(13,25.2,2.4,deep),L.bridge,0x8a6a5e)],[2,2,2]);
}
{
  const x=5196,z=338,dem=heightAt(x,z),{wide,at,box,lot}=facing([5167.9,349.5],[5170.8,320.5],x,z);
  const back=32.2, ground=+(26-dem).toFixed(2), up=v=>+(ground+v).toFixed(2), tower=[1,23,3.6,30], wing=[-23,43.8,55.4];
  const site={
    id:'seongdong-gu-office',name:'성동구청',english:'Seongdong-gu Office',gu:'성동구',x,z,dem,h:up(65),r:75,
    at,wide,back,tower,wing,
    levels3:{ground,podium:up(17),top:up(65),wing:up(13),floors:11},
    yard:[[-3,-13],[wide+2,-13],[wide+2,4],[-3,4]],flags:[[25,-5],[27,-5],[29,-5]],stone:[13.5,-8.5],beds:[[1,5.4,-5,-2.6],[13.5,18,-5,-2.6],[-2,6,-11.5,-9.5],[17,24,-11.5,-9.5]],
    tile:'10_0',pins:[{x,z,h:65,name:'성동구청',english:'Seongdong-gu Office'}],
    parcels:[{index:424,was:65,h:11,tint:[176,170,158],at:[5194.19,329.5],key:'185131bda19faa22da07d175ec0ad749561f30291e88ca6ac2eb4f4a8e844266',pts:lot(2,27,6,53)}],
  };
  const {asset,coll}=await seongdongOffice(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(box(...tower),L.top,0x86aea0),block(box(0,wide,0,back),L.podium,0xb0a898),block(box(wing[0],wing[1],back,wing[2]),L.wing,0xb0a898)],[2,2,2]);
}
{
  const x=-3331,z=6916,{wide,at,box,lot}=facing([-3361.7,6958.9],[-3380.8,6912],x,z), D=84.6;
  // The market halls stood on a slope. The plaza is one level, so the ground nodes under it follow.
  const level=39.2, dem=level, ground=.06;
  const slope={'-3380':[6910,37.6,37.4,37.5],'-3370':[6900,37.5,37.8,38.8,39.3,39.7,39.1],'-3360':[6900,38,38,38.8,39.3,39.8,40.5,40.8],'-3350':[6900,38,38,38.8,39.3,39.8,40.2],'-3340':[6890,38,38.1,38.2,38.8,39.3,39.8,40],'-3330':[6890,38.3,38.5,38.8,39.2,39.5,39.8,40.2],'-3320':[6900,38.9,39,39.6,39.9,40],'-3310':[6930,40.1,40.2]};      // x: first z, then heights every 10 m
  const site={
    id:'dongjak-gu-office',name:'동작구청',english:'Dongjak-gu Office',gu:'동작구',x,z,dem,h:ground+49.6,r:90,
    at,wide,back:D,rear:95,tower:[1.4,32.6,8.4,56.6],hall:[0,59.9],tail:[19.9,43.3,95],
    levels3:{ground,low:15,mid:29.4,box:24.6,top:49.6,row:4.15},
    yards:[[[-4,-5],[54,-5],[54,7],[-4,7]],[[44,5],[59,5],[59,58],[44,58]]],lawns:[[-4,45,-15,-5.4],[60.5,69,10,56]],flags:[[14,-2.6],[17,-2.6],[20,-2.6]],
    beds:[[-3,6,-9,-6],[8,17,-9,-6],[19,28,-9,-6],[30,39,-9,-6],[59,62,28,40],[59,62,42,54]],pines:[[52.5,-7,7.6],[42,-9,8.6],[33,-10.5,8],[14,-10,8.4],[2,-10,7.4]],
    tile:'-7_13',levels:Object.entries(slope).flatMap(([a,[b,...r]])=>r.map((h,i)=>[+a,b+i*10,h,level])),pins:[{x,z,h:50,name:'동작구청',english:'Dongjak-gu Office'}],
    parcels:[{index:442,was:7,h:11,tint:[176,170,160],at:[0,0],key:'082e7a8c788b1f46293fc8048e61182880be15379cdf50e467035d3bae8d2ee1',pts:lot(5,40,12,80)}],
  };
  const {asset,coll}=await dongjakOffice(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(box(...site.tower),L.top,0xb0aaa0),block(box(0,34,5.9,14),L.mid,0xb0aaa0),block(box(32.6,57,14,60),L.box,0xa8a49c),block(box(0,59.9,57,D),L.low,0xb0aaa0)],[2,2,2,2]);
  hideParcels(site.tile,[
    {index:439,key:'69e896463e3eeef95869ee3fde8517c7c6d23f9c5e00945266195b567e9d9ee5'},
    {index:440,key:'71520924323a2a2af856b59a303ec52e7f9317431cef33d154ec6a073614a23c'},
    {index:445,key:'9817faed484f1a9f3e9790c67e3429fbcb84111d4c7897940860a4c55f7a93d9'},
    {index:446,key:'53f3d7fe70f171254a19dda1a242f53174877fedc6e333fc802c11457ab10761'},
    {index:447,key:'029ee888db77babf2cb7ebf8599b9d17bb16aafda4d75e0c865b2097d8230570'},
    {index:448,key:'c54d23d322b9cb63b6877c380a621fd84c829b48e4b507c3645b531bef1b61a9'},
    {index:449,key:'475cd45153a8be23db62a7c9ee7c9edf5cc359bdd1140c51ba8642042b747583'},
    {index:450,key:'781901bddfe69cfe4b87887b1872be349158396d05e93066f6cb04232d92ac98'},
    {index:451,key:'efb8501996e34888ad09dddfd7c2cb35b9a6b1f3ea0da8cdfcfe6ea183853862'},
    {index:452,key:'03398b16e55ae0bd418db9e35676dd1e02388649800e542df782af2bdbe7c856'},
    {index:453,key:'4ccf8a95f79bbf507ad93e6650016531a156f6ce00d7304777de737337606493'},
    {index:454,key:'a9403abdd420ead22ac887d96a9efd1ec432f1d27a11751a57720d700c2062fd'},
    {index:455,key:'82516d4eecf78a968b741aa83f6a754ae4d3168b3afcf47b42872da34a0aa52a'},
    {index:456,key:'87b600bdc6b6b1afc3dcde5f96afce8f7341e7f29bd28cb2b01e364a57152f69'},
    {index:457,key:'a7810d68c3e1aa74ff275d13c26db49904f17569fb8adbf2cb9376409c6ea98b'},
    {index:458,key:'c936087fe17c7f85b5f207891509b22c334f563c6ec66063d0309ed21111cf8c'},
    {index:459,key:'6b6b6da9076f7efad8a6e31d84499751f05c94c187a579320d9329fa621ebefe'},
    {index:461,key:'4893ace1fba5c3acf26ed96cab3b54caecb76c996abc0264d4f1510c588118e9'},
    {index:462,key:'5e17bbd9e93c835924a760496a409fb93def901f78a73949b297b11686f84738'},
    {index:465,key:'c715ca9439e2b162bcb4c93d7fc56da05355dccd41b0f744d6476d670a81ac06'},
    {index:464,key:'886b066816ee9a9426e390c290398cdf2ff0859f2d95a453dcf214a593d1400a'},
  ]);
}
{
  const x=-7992,z=7895,dem=heightAt(x,z),ground=+(20.2-dem).toFixed(2),up=v=>+(ground+v).toFixed(2);
  const m=facing([-7941.9,7863],[-8024.2,7916.9],x,z), a=facing([-8025.6,7923.3],[-8001,7959.9],x,z);
  const site={
    id:'guro-gu-office',name:'구로구청',english:'Guro-gu Office',gu:'구로구',x,z,dem,h:up(32),r:95,
    main:{...m,back:20},annex:{...a,back:13},levels3:{ground},
    yard:[[8,-10],[40,-10],[40,-4.6],[8,-4.6]],flags:[[46,-3.4],[48.5,-3.4],[51,-3.4]],beds:[[2,11,-4,-1.4],[36,43,-4,-1.4],[53,70,-3.4,-1.4],[80,96,-3,-1],[4,26,-58,-56.6],[42,90,-58,-56.6]],
    pines:[[6,-53,8],[14,-54.5,9],[22,-52.5,8.4],[45,-54,7.4]],lawns:[[1,28,-56.6,-50],[41,91,-56.6,-51]],
    tile:'-16_15',pins:[{x,z,h:35,name:'구로구청',english:'Guro-gu Office'}],
    parcels:[{index:183,was:17.5,h:14,tint:[186,186,182],at:[0,0],key:'88d6d8020ef3436d3ef640f33fb5a2afd760b3a4449d73425f8069fba157b7cd',pts:m.lot(3,95,3,17)}],
  };
  const {asset,coll}=await guroOffice(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[block(m.box(0,m.wide,0,20),up(21),0xb8b8b4),block(a.box(0,a.wide,0,13),up(31),0x8c9290)],[2,2]);
  // Two old blocks on what is a parking lot today (open satellite imagery, photographs).
  hideParcels(site.tile,[{index:180,key:'20a94ba5dbff7080c2ad7310553abbb253f48856a644d000641864e1fc5ee753'},{index:181,key:'1d6ba5ccc16e9beebbfc54af595fd0a57ade252e0ad6df360ac80581937bbe1a'}]);
}
{
  const x=-7286,z=12158,dem=heightAt(x,z),ground=+(20.6-dem).toFixed(2),up=v=>+(ground+v).toFixed(2);
  const {wide,at,box,lot}=facing([-7217.54,12146.99],[-7350.33,12188.07],x,z), D=21.9;
  const site={
    id:'geumcheon-gu-office',name:'금천구청',english:'Geumcheon-gu Office',gu:'금천구',x,z,dem,h:up(54.4),r:90,
    at,wide,back:D,tower:[15,99,2.6,20.6],gate:[31,49.5],recess:3.2,link:[63,84.5],council:[63,wide],terrace:47.6,canopy:[103,wide-2],clinic:[0,25],sign:87,
    levels3:{ground,deck:up(15.6),foot:up(22),health:up(16.4),top:up(54.4),floors:8},
    yard:[[50,-13],[118,-13],[118,2],[50,2]],flags:[[58,-9],[60.5,-9],[63,-9]],pines:[[92,-9.5,8.4],[103,-11,7.6],[114,-9,9]],
    tile:'-15_24',pins:[{x,z,h:54,name:'금천구청',english:'Geumcheon-gu Office'}],
    parcels:[{index:99,was:59.6,h:11,tint:[176,176,170],at:[-7281.63,12157.13],key:'92d7ccd8c863da80db1cf07370e618eed20609db615cce1343af716d082ea905',pts:lot(66,128,5,20)}],
  };
  const {asset,coll}=await geumcheonOffice(site), L=site.levels3;
  report(site.name,asset);
  const lift=([a,,c,w,,d,t,col],y,Y)=>[a,y,c,w,+(Y-y).toFixed(2),d,t,col];      // the slab leaves the gate open from afar too
  installSlab(site,asset,coll,[lift(block(box(...site.tower),L.top,0x8fb0aa),L.foot,L.top),block(box(63,wide-2,0,D),L.deck,0xa8aaa6),lift(block(box(...site.link,3.6,19.6),L.foot,0x9aa4a2),L.deck,L.foot),block(box(0,25,0,D),L.health,0xa9b4b0)],[2,2,2,2]);
}
{
  const x=1100,z=3770,dem=heightAt(x,z),ground=+(40.8-dem).toFixed(2),up=v=>+(ground+v).toFixed(2);
  const {wide,at,lot}=facing([1106.5,3820.3],[1064,3731.5],x,z);
  // Plan rings from the south end of the street side: under the walls, under the eave, and the mapped edge of the roof.
  const rings={foot:[[15,7.5],[83,7.5],[78,26],[17,30]],head:[[3,4.2],[95,4.2],[88.4,28.4],[6.2,33.4]],roof:[[0,0],[wide,0],[91,30.8],[3.6,36.3]]};
  const site={
    id:'yongsan-gu-office',name:'용산구청',english:'Yongsan-gu Office',gu:'용산구',x,z,dem,h:up(44.6),r:75,
    at,wide,rings,podium:[18,77,11,25.5],band:[13,46,8],wedge:[54,66],sign:12,columns:[[16,9.5],[24,9.5],[75,9,1],[70,23,1]],
    levels3:{ground,base:up(16.6),prow:up(10.2),eave:up(39.6),top:up(44.6),floors:6},
    yard:[[30,-14],[96,-14],[96,9],[30,9]],flags:[[58,-6],[60.5,-6],[63,-6]],pines:[[84,-6,8],[91,-3,7],[90,-11,8.6],[36,-9,7.4],[44,-11,8]],beds:[[66,72,-3.4,-1.4],[74,80,-3.4,-1.4],[34,40,-3.4,-1.4],[43,49,-3.4,-1.4]],
    tile:'2_7',pins:[{x,z,h:45,name:'용산구청',english:'Yongsan-gu Office'}],
    parcels:[{index:91,was:41.4,h:9,tint:[92,132,152],at:[1100.8,3769.53],key:'427c2b3799bba2863943f441c4f5c59ea6cb971b34c9288dbe8bfa5e0b704cdd',pts:lot(22,73,13,24)}],
  };
  const {asset,coll}=await yongsanOffice(site), L=site.levels3, slab=(a,b,d,e,y,Y,c)=>{const q=block([[b,e],[a,e],[a,d],[b,d]].map(p=>at(...p)),Y,c);q[1]=y;q[4]=+(Y-y).toFixed(2);return q;};
  report(site.name,asset);
  installSlab(site,asset,coll,[slab(18,77,11,25.5,-8,L.base,0x7c98a4),slab(12,86,6.4,30,L.base,up(28),0x4f7f98),slab(7,91,5.2,31.4,up(28),L.eave,0x4f7f98),slab(2,95,2,33,L.eave,L.top,0x36424c)],[2,2,2,2]);
}
// Shop signs that hung on the old blocks.
for(const tile of ['-14_0','-14_-1','12_-23','6_-6','10_0','-7_13','-16_15','-15_24','2_7'])pruneSigns(tile);
