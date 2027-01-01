// The hotel and KT office share the commercial levels, but their
// tenants, terrain, street approaches and lift landings are distinct.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {PNG} from 'pngjs';
import {parseGlbBuffer} from '../scripts/lib/glb-watermark.mjs';
import {officeGlass} from '../scripts/lib/teheran-glass.mjs';
import {splitPalette} from '../scripts/lib/split-palette.mjs';
import {hotelGlazing} from '../scripts/lib/songpa-hotel-glass.mjs';
import {Vector3} from 'three';
import {heightAt} from '../scripts/bake-props.mjs';
import {checkFittedTowers} from './helpers/fitted-towers.mjs';
import {checkRoofStairs} from './helpers/roof-stairs.mjs';

const sites=new Map([
  ['jamsil-sofitel',{
    index:86,center:[11314.217,5838],landing:[-6.5,-2.15,130],
    tile:'22_11',surveyHeight:130,floors:32,detail:true,inward:[.00013,-1],
    pinRow:[11314,5838,130,'소피텔 앰배서더',11322.709,5871.309],
    shops:['공감약국','덴푸라감춘','현대그린푸드씨젠KT송','스타벅스','더이탈리안클럽','라온코',
      '젤라띠젤라띠KT송파','컨플릭트','소피텔앰배서더서울호텔','스시우미잠실','본우리집밥소피텔점',
      '썬앳푸드모던샤브하우스','반디인하우스잠실소피텔','헤아','모던눌랑','도꼭지'],
    blades:['공감약국','스타벅스','컨플릭트','스시우미잠실','헤아','모던눌랑','도꼭지'],
  }],
  ['kt-songpa-tower',{
    index:88,podium:13,center:[11354.05,5817.917],landing:[1.05,-6.075,130],
    tile:'22_11',surveyHeight:130,floors:28,detail:true,inward:[.00226,-1],
    pinRow:[11354,5818,130,'KT송파빌딩',11375.025,5836.974],
    shops:['후라토식당','Baeboo 베이부','동일문','앤한의원','아우다헤어','다룸','명화손만두',
      '남자가발지배자 주치원','금복주류','송리단취향','180한의원','스모크브라더스',
      '브레드바이문정','느티각','호이안로스터리송리단길','금수복국 잠실 소피텔'],
    blades:['후라토식당','명화손만두','금복주류','브레드바이문정','느티각'],
  }],
]);
for(const id of sites.keys()){
  assert.ok(gzipSync(readFileSync('public/models/heroes/'+id+'.glb')).length<196*1024,id);
}

// Check the glass actually packed into the GLB, including the unused
// strip of the room atlas that now contains the pool and the gallery.
{
  const {json,bin}=parseGlbBuffer(readFileSync('public/models/heroes/jamsil-sofitel.glb'));
  const view=json.bufferViews[json.images[0].bufferView];
  const png=officeGlass(false,hotelGlazing).png(splitPalette);
  assert.ok(png.equals(bin.subarray(view.byteOffset,view.byteOffset+view.byteLength)));
  const {data,width}=PNG.sync.read(png);
  function tint(x,y,w,h){
    let rb=0;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const off=(j*width+512+i)*4;
      rb+=data[off]-data[off+2];
    }
    return rb/(w*h);
  }
  assert.ok(tint(2,380,216,30)>32,'warm gallery');
  assert.ok(tint(222,397,192,13)<-65,'cool pool');
}

const deck=125.4,down=new Vector3(0,-1,0),up=new Vector3(0,1,0);
function entrance({site,point,coll,close,ray},hotel){
  assert.deepEqual(site.pin,site.pinRow);
  for(const signs of [site.signs,site.brandedSigns]){
    for(const blade of [true,false]){
      const labels=signs.filter(row=>(row[6]===5)===blade).map(row=>row[8]);
      assert.deepEqual(labels.sort(),[...(blade?site.blades:site.shops)].sort());
    }
  }
  const [x,z]=hotel?[-4.70074,34.10629]:[12.16353,25.57561];
  const top=heightAt(site.pin[4],site.pin[5])+4.27;
  for(let j=-3;j<=3;j++){
    const p=point(x+j,z);
    p.setY(heightAt(p.x,p.z)+1.57);
    close(ray(p,up).y,top-(hotel?.34:.27),.04);
    assert.ok(!coll.push(p,.35,p.y));
  }
  // The six thresholds follow the crossfall of the paving.
  for(let j=-3;j<3;j++){
    const p=point(x+(j+.5)*(hotel?1.12:1.06),z-.909);
    const y=heightAt(p.x,p.z);
    close(ray(p.setY(y+.42),down).y,y+.076,.02);
  }
}

function bridge({point,coll,ray,close,roof}){
  for(const x of [11.33,17,22,27,32.65]){
    for(const z of [-12.48,-10.27,-7.96]){
      const p=point(x,z);
      const ground=heightAt(p.x,p.z);
      assert.ok(!coll.push(p,.35,ground+.5));
      const ceiling=ray(p.setY(ground+1.61),up).y;
      close(ceiling,27.79,.025);
      assert.ok(ceiling>ground+5);
      roof(x,z,12.44);
    }
  }
}

function hotelRooms({point,ray,close,roof}){
  const east=point(1,0).sub(point(0,0)).normalize();
  const north=point(0,-1).sub(point(0,0)).normalize();
  // Four rakes towards the lake, then the long pool sill on floor 16.
  for(let i=0;i<4;i++)for(const t of [.23,.78]){
    const z=32.4-i*14-11.98*t,x=-19.04-2.42*t;
    close(ray(point(-25,z,48.27),east).distanceTo(point(x,z,48.27)),0,.022);
  }
  for(const x of [-14.23,-5.71,4.8]){
    for(const [y,z] of [[63.67,32.877],[65.22,32.4]]){
      close(ray(point(x,36,y),north).distanceTo(point(x,z,y)),0,.024);
    }
  }
  for(const x of [-6.2,-.52,4.02])roof(x,22.32,129.39);
  roof(5.99,22.32,128.92);
  for(const x of [-9,3])roof(x,-17.25,127.71);
}

function offices({point,coll,close,ray,roof}){
  const south=point(0,1).sub(point(0,0)).normalize();
  const north=point(0,-1).sub(point(0,0)).normalize();
  // The skyline screen changes depth across a single plate.
  for(const [x,z] of [[-2.16,-19.119],[13.7,-18.737]]){
    close(ray(point(x,-23,15.75),south).distanceTo(point(x,z,15.75)),0,.024);
  }
  const level=n=>14.64+(n-4)*(deck-14.64)/25;
  for(const [j,mid] of [[8,-3.45],[14,2.54],[20,8.64],[26,14.83]]){
    const y=level(j),h=level(j+1);
    for(const x of [mid-2.46,mid+.8,mid+2.46]){
      const p=point(x,22.21,y+1.75);
      close(ray(p,down).y,point(x,22.21,y).y,.022);
      close(ray(p,up).y,point(x,22.21,h).y,.022);
      close(ray(p,north).distanceTo(point(x,20.55,y+1.75)),0,.024);
      close(coll.roofAt(p.x,p.z,p.y),point(x,22.21,y).y);
      assert.ok(!coll.push(p,.35,p.y));
    }
  }
  for(const z of [-11.32,-5.37])roof(15,z,127.71);
}

function outlook(ctx,hotel){
  const {point,coll,close,roof,u,v,h}=ctx;
  const [x,z]=hotel?[-12,5.4]:[-4.05,1.25];
  checkRoofStairs(ctx,[x,z],[0,1],deck);
  const walk=(path,y)=>{
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j],n=Math.ceil(Math.hypot(c-a,d-b)/.24);
      for(let k=0;k<=n;k++){
        const p=point(a+(c-a)*k/n,b+(d-b)*k/n,y);
        close(coll.roofAt(p.x,p.z,Infinity),p.y);
        assert.ok(!coll.push(p,.35,p.y+.5));
      }
      roof(c,d,y);
    }
  };
  walk([[u,v],[x,v],[x,z-.54]],h);
  const [via,to,limit]=hotel?[-17.5,30.85,32.4]:[-7.72,22.36,23.89];
  walk([[x,z+11.12],[via,z+11.12],[via,to],[0,to]],deck);
  const p=point(0,limit-.45,deck);
  assert.ok(coll.push(p,.35,p.y+.5),'missing lake parapet');
}

function inspect(ctx){
  const hotel=ctx.site.index===86;
  entrance(ctx,hotel);
  if(hotel){
    bridge(ctx);
    hotelRooms(ctx);
  }else offices(ctx);
  outlook(ctx,hotel);
}

await checkFittedTowers(sites,'11_5',inspect);
