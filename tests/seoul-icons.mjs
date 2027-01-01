// Well known Seoul places keep their real shape, and no old block shows through.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeHLOD } from '../src/chunk-format.js';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';

const read=p=>readFileSync('public/'+p), json=p=>JSON.parse(read(p));
execFileSync(process.execPath,['scripts/gen-seoul-icons.mjs','--check'],{stdio:'pipe'});
const catalog=json('data/landmarks-meta.json'), en=json('i18n/en.json'), manifest=json('chunks/manifest.json'), O=manifest.origin;
const inside=(p,a,b)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [c,d]=p[i],[e,f]=p[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
const site=(id,name,english)=>{
  const m=catalog.meta.find(m=>m.id===id); assert.ok(m?.approxDims && m.approxFacade,id); assert.equal(en[name],english);
  const x=(m.lon-O.lon)*O.kx, z=(O.lat-m.lat)*O.kz;
  return (a,b)=>Math.max(0,...m.coll.filter(c=>inside(c.pts,a-x,b-z)).map(c=>c.h));
};
const lots=tile=>decodeChunk(read(`chunks/c_${tile}.bin`)).buildings;
const covered=(roof,b)=>{for(let i=0;i<b.pts.length;i+=2)assert.ok(roof(b.pts[i],b.pts[i+1])>b.h,'old wall outside the model: '+b.h);};

const council=site('council-hall','서울특별시의회 본관','Seoul Metropolitan Council');
assert.ok(council(-104.9,-98)>45,'tower'); assert.ok(council(-111,-140)<22,'street wing'); assert.ok(council(-135,-86)<18,'south-west block');
assert.equal(council(-107,-88),0,'open steps before the door');
covered(council,lots('-1_-1')[72]); assert.ok(isHiddenFootprint(lots('-1_-1')[71].pts),'south-west lot');

const temple=site('cheondogyo-temple','천도교 중앙대교당','Cheondogyo Central Temple');
covered(temple,lots('1_-2')[313]); assert.ok(isHiddenFootprint(lots('1_-2')[314].pts),'second lot');

const arena=site('jangchung-arena','장충체육관','Jangchung Arena');
assert.ok(arena(2540.8,924)>24,'dome'); assert.ok(arena(2571,924)<14,'eaves');
covered(arena,lots('5_1')[626]); assert.ok(isHiddenFootprint(lots('5_1')[186].pts),'shop box before the glass');

const church=site('yoido-gospel-church','여의도순복음교회','Yoido Full Gospel Church');
covered(church,lots('-10_7')[9]);
const shrine=site('jeoldusan','절두산 순교성지',"Jeoldusan Martyrs' Shrine");
covered(shrine,lots('-12_4')[106]);
const photo=site('photography-museum','서울시립 사진미술관','Photography Seoul Museum of Art');
covered(photo,lots('12_-20')[4]);
const robot=site('robot-museum','서울로봇인공지능과학관','Seoul Robot & AI Museum');
assert.ok(robot(6303,-9878)>15,'shell');
for(const i of [5,6,140])assert.ok(isHiddenFootprint(lots('12_-20')[i].pts),'old lot '+i);
for(const [tile,i] of [['-1_-1',72],['1_-2',313],['5_1',626],['-10_7',9],['-12_4',106],['12_-20',4]])
  assert.equal(lots(tile)[i].k,4,'no shop front on '+tile+' #'+i);

// The office lot of the oil tanks (#1) stands on lower ground than the model's origin,
// so its height cannot be compared here. Second group: id, names, tile, lots that stay as unseen bodies, retired lots.
const GROUP=[
  ['kukkiwon','국기원','Kukkiwon','9_14',[125]],
  ['oil-tank-park','문화비축기지','Oil Tank Culture Park','-15_-2',[111,112,113,114]],
  ['oil-tank-park','문화비축기지','Oil Tank Culture Park','-16_-2',[53,54]],
  ['ahn-memorial','안중근의사기념관','Ahn Jung-geun Memorial Hall','0_2',[],[51,294]],
  ['palgakdang','어린이대공원 팔각당','Palgakdang Octagonal Hall','18_3',[32]],
  ['kkummaru','꿈마루','Kkummaru','17_3',[19]],
  ['hangeul-museum','국립한글박물관','National Hangeul Museum','0_10',[90]],
  ['arko-art-center','아르코미술관','Arko Art Center','4_-4',[113]],
  ['arko-theater','아르코예술극장','Arko Arts Theater','4_-4',[103]],
  ['national-library','국립중앙도서관','National Library of Korea','4_15',[104,105,107],[38]],
  ['aviation-museum','국립항공박물관','National Aviation Museum of Korea','-30_2',[266],[263,264]],
  ['salvation-army-hall','구세군중앙회관','Salvation Army Central Hall','-1_-1',[125,126,128],[134]],
  ['kimkoo-museum','백범김구기념관','Kim Koo Museum & Library','-4_4',[22]],
  ['baekje-museum','한성백제박물관','Seoul Baekje Museum','25_11',[26]],
  ['soma-museum','소마미술관','SOMA Museum of Art','24_10',[17,20]],
  ['soma-museum','소마미술관','SOMA Museum of Art','24_11',[24]],
  ['blue-square','블루스퀘어','Blue Square','4_5',[95]],
  ['assembly-library','국회도서관','National Assembly Library','-11_7',[13]],
  ['gyeonggyojang','경교장','Gyeonggyojang House','-2_-1',[159]],
  ['baejae-hall','배재학당역사박물관','Appenzeller Noble Memorial Museum','-1_0',[209]],
  ['buk-seoul-museum','서울시립 북서울미술관','Buk-Seoul Museum of Art','15_-17',[36,43],[42,64]],
  ['sewoon-plaza','세운상가','Sewoon Plaza','3_-1',[0]],
  ['nam-seoul-museum','서울시립 남서울미술관','Nam-Seoul Museum of Art','0_20',[213]],
  ['constitutional-court','헌법재판소','Constitutional Court of Korea','1_-3',[256]],
  ['gugak-center','국립국악원 우면당','National Gugak Center, Umyeondang','5_19',[3]],
  ['dilkusha','딜쿠샤','Dilkusha','-3_-2',[],[422]],
  ['jungmyeongjeon','덕수궁 중명전','Jungmyeongjeon Hall','-1_-1',[121]],
  ['daehan-hospital','대한의원 본관','Daehan Hospital','3_-3',[93,100]],
  ['seoul-science-center','서울시립과학관','Seoul Science Center','17_-17',[],[0, 40]],
  ['heojun-museum','허준박물관','Heojun Museum','-23_-1',[2]],
  ['beonsachang','번사창','Beonsachang Arsenal Workshop','0_-5',[78]],
  ['yundongju-hall','윤동주문학관','Yun Dong-ju Literary Museum','-2_-6',[11],[12, 91]],
  ['craft-museum','서울공예박물관','Seoul Museum of Craft Art','1_-3',[159,163],[162]],
  ['eunpyeong-hanok-museum','은평역사한옥박물관','Eunpyeong History Hanok Museum','-8_-17',[36]],
  ['jeongdok-library','정독도서관','Jeongdok Public Library','0_-4',[430,435,436,437],[438]],
  ['folk-flea-market','서울풍물시장','Seoul Folk Flea Market','8_-2',[326]],
  ['sohn-memorial','손기정기념관','Sohn Kee-chung Memorial Hall','-3_2',[56,59]],
  ['kyungdong-church','경동교회','Kyungdong Presbyterian Church','5_0',[21]],
  ['youngnak-church','영락교회','Youngnak Presbyterian Church','1_0',[309]],
];
for(const [id,name,english,tile,kept,gone=[]] of GROUP) {
  const roof=site(id,name,english), all=lots(tile);
  for(const i of kept) covered(roof,all[i]);
  for(const i of gone) assert.ok(isHiddenFootprint(all[i].pts),`${id}: old lot ${i}`);
}

const far=decodeHLOD(Uint8Array.from(read(manifest.hlod.file)).buffer);
for(const [x,z] of [[-124.08,-113.81],[683.09,-969.08],[2537.13,923.22],[-4834.28,3941.38],[-5859.13,2497.34],[6250.2,-9882.8],[6303,-9878]])
  assert.ok(!far.some(b=>Math.hypot(b.cx-x,b.cz-z)<12&&b.h>14.1),'old block in the far city');
console.log('seoul icons ok');
