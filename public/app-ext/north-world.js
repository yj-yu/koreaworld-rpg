import { nearSpan } from './north-spans.js';
import { cartRoads, cartVerge } from './north-cart-book.js';
// KP terrain, city index and scenery. Only the map and terrain horizon span both datasets.
// The KR atlas, place lists, administrative identifiers and population pools stay unchanged.
// Ground trams only. The order of the first eight fields comes from
// railways.js. Reserve field 8 for the rail finish and 9 for the rise.
// 0 distant, 1 exposed track, 2 embedded. The road can arrive after the
// terrain. Re-evaluate only when the parent rebuilds this local track.
export function tramGrade(row,px,pz,radius,collider){
  for(const s of row){
    const x=s[0],z=s[1];
    s[8]=(x-px)**2+(z-pz)**2<radius*radius?1:0;
    if(!s[8]||s[3]===1||!collider?.roadAt)continue;
    const h=s[2]+.31, y=collider.roadAt(x,z,h+.45);
    // Exclude viaducts. Leave a narrow exposed rail head above the
    // estimated street level, including the raised pavement.
    if(y>h+.055){
      s[8]=2;
      s[9]=Math.max(0,y-h+.04-.16);
    }
  }
  // A point can be in the asphalt while its neighbour is on the kerb.
  // Hold the higher clearance for one sample across either edge.
  for(let i=0;i<row.length;i++){
    const s=row[i];
    if(!s[8]||s[3]===1)continue;
    const lift=Math.max(row[i-1]?.[9]||0,s[9]||0,row[i+1]?.[9]||0);
    s[2]+=lift;
    if(lift>0)s[8]=2;
  }
  namchongjin(row);
}

// The two tram spans over the Pyongra Line (ways 122712886 and
// 122712887) end at four separate ground ways. The 6.5 m allowance
// belongs over the railway, not at the join with each street track.
// Use the same elevation on both sides of each shared vertex. The
// abutments and the length of the approaches are visual estimates.
const abutments=[
  [242345.5,-462720.3,1],[242482.3,-462662.8,-1],
  [242345.7,-462737,1],[242478.9,-462681.8,-1]
];
function fall(d,g){
  return g*(d<=0?0:d<28?d*d/56:d-14);
}
function namchongjin(row){
  if(row.length<2)return;
  const a=row[0],b=row[row.length-1];
  if((a[0]<242340||a[0]>242485)&&(b[0]<242340||b[0]>242485))return;
  for(const [x,z,west] of abutments){
    const joint=abut(a,x,z)?a:abut(b,x,z)?b:null;
    if(!joint)continue;
    const bridge=joint[3]===1,span=b[4]-a[4];
    if(bridge&&(span<143||span>150))return;
    const start=joint===a,forward=start?1:-1;
    for(let i=start?0:row.length-1;i>=0&&i<row.length;i+=forward){
      const p=row[i],d=(p[4]-joint[4])*forward;
      if(!bridge&&d>122)break;
      const along=bridge?d:-d;
      const left=west>0?along:span-along,right=west<0?along:span-along;
      const y=13.21-fall(26-left,.055)-fall(88-right,.044);
      if(bridge){p[2]=y;continue;}
      // Round the valley where the grade meets the uphill road.
      const diff=y-p[2];
      if(diff<=-.93)break;
      const rise=diff>=.93?diff:(diff+.93)**2/3.72;
      p[2]+=rise;
      if(rise>.13)p[3]=1;
    }
    return;
  }
}
function abut(p,x,z){return Math.abs(p[0]-x)<.06&&Math.abs(p[1]-z)<.06;}

const M = 16000, T = 1000, C = 500, floor = Math.floor;
const keyOf = (gx, gz) => gx + '_' + gz;
const td = new TextDecoder();

// 256 m cells from scripts/north/grain-yards.mjs.
const yardCells=new Set([
  -7775181,-7545867,-7382080,-7332914,-7324740,-7291909,-7250986,-7054329,-7013477,-6751148,-6726580,-6710190,
  -6702006,-6701990,-6652831,-6628260,-6595509,-6562723,-6480804,-6464419,-6005015,-5587223,-5587221,-5587217,
  -5464981,-5391252,-5383055,-5194183,-5194112,-5177802,-5169401,-5161403,-5153203,-5153202,-5145008,-5128649,
  -5112831,-5112333,-5104637,-5104064,-5088254,-5087399,-5087396,-5079452,-5071258,-5071015,-5063074,-5062820,
  -5046673,-5038489,-5038488,-5030406,-5022095,-5013915,-5013681,-5013676,-5005726,-4899719,-4874832,-4866346,
  -4808994,-4727135,-4702559,-4694881,-4694226,-4678488,-4653425,-4645235,-4628881,-4628846,-4628838,-4628832,
  -4628702,-4628549,-4620672,-4612654,-4604298,-4596576,-4596268,-4596109,-4596081,-4588082,-4587898,-4587883,
  -4587587,-4571509,-4563806,-4563746,-4563291,-4555102,-4539156,-4538735,-4530556,-4514174,-4514167,-4506089,
  -4505946,-4497961,-4497898,-4489602,-4481577,-4473210,-4464712,-4456821,-4448833,-4448831,-4448825,-4440645,
  -4440465,-4432250,-4432242,-4424235,-4424064,-4424053,-4415889,-4415879,-4407888,-4407691,-4407680,-4399475,
  -4399438,-4391441,-4391289,-4383239,-4383053,-4382802,-4374921,-4374911,-4374901,-4367191,-4358519,-4358472,
  -4350490,-4342142,-4334175,-4334109,-4333951,-4325766,-4325754,-4317996,-4317730,-4317724,-4317700,-4317581,
  -4317550,-4317545,-4309792,-4309556,-4309333,-4301612,-4301335,-4301192,-4301183,-4301180,-4293406,-4292998,
  -4292978,-4292975,-4292937,-4285228,-4285056,-4284960,-4284788,-4284746,-4276768,-4276767,-4276620,-4276574,
  -4276573,-4276568,-4276564,-4276550,-4268815,-4268619,-4268423,-4268408,-4268397,-4260631,-4260414,-4260392,
  -4260390,-4260230,-4260223,-4260217,-4260206,-4260197,-4252185,-4244008,-4243854,-4243842,-4243836,-4243819,
  -4243621,-4235615,-4227947,-4227457,-4227433,-4227427,-4219898,-4219448,-4219428,-4219414,-4219410,-4219238,
  -4219160,-4211706,-4211497,-4211288,-4211237,-4211226,-4211081,-4211041,-4203352,-4203304,-4202894,-4202854,
  -4194834,-4194814,-4194726,-4194652,-4194551,-4186694,-4186501,-4186487,-4178489,-4178295,-4170508,-4170497,
  -4170098,-4170074,-4170057,-4169945,-4162101,-4162097,-4161915,-4153740,-4153695,-4145560,-4145529,-4145485,
  -4145326,-4137499,-4137358,-4137356,-4137343,-4137191,-4129333,-4129124,-4121043,-4120968,-4120874,-4112791,
  -4112761,-4112735,-4112714,-4112710,-4112583,-4104564,-4104538,-4096378,-4096372,-4088624,-4088260,-4088201,
  -4088180,-4088002,-4080013,-4080006,-4079967,-4079947,-4071827,-4071783,-4071737,-4071647,-4063739,-4063669,
  -4063623,-4063622,-4063609,-4063586,-4063562,-4055609,-4055424,-4055413,-4055386,-4055379,-4055344,-4047350,
  -4047254,-4047227,-4047197,-4039071,-4039055,-4038907,-4038873,-4038857,-4031339,-4031336,-4030886,-4030877,
  -4030838,-4030836,-4022777,-4014484,-4014480,-4014436,-4014333,-4014284,-4006275,-4006086,-3998226,-3998096,
  -3998078,-3998066,-3997919,-3997890,-3989944,-3989890,-3989871,-3989857,-3989838,-3982188,-3981833,-3981828,
  -3981742,-3981705,-3981687,-3974035,-3973649,-3973535,-3973354,-3973333,-3965300,-3965280,-3965265,-3965131,
  -3957145,-3957120,-3957116,-3957113,-3957095,-3957084,-3957054,-3956944,-3948961,-3948750,-3948749,-3940797,
  -3940781,-3940779,-3940744,-3940572,-3940560,-3932592,-3932566,-3932528,-3932512,-3932510,-3932501,-3924415,
  -3924414,-3924371,-3916193,-3908021,-3908010,-3907934,-3899827,-3899815,-3899796,-3899605,-3891619,-3891577,
  -3891419,-3891413,-3875319,-3875295,-3875253,-3875250,-3867072,-3867047,-3867037,-3858873,-3858862,-3858652,
  -3850669,-3850664,-3842494,-3826109,-3826086,-3825926,-3825925,-3809715,-3809712,-3809700,-3801533,-3793251,
  -3776895,-3760600,-3760598,-3752304,-3752302,-3744474,-3744099,-3735896,-3728091,-3727854,-3727745,-3670900,
  -3637589,-3621608,-3613415,-3613197,-3613192,-3596604,-3580235,-3572221,-3572051,-3572038,-3564041,-3564030,
  -3564001,-3563992,-3555829,-3548103,-3539447,-3539282,-3531104,-3523528,-3506539,-3506527,-3465737,-3457563,
  -3441137,-3440998,-3432805,-3424767,-3408357,-3400160,-3375472,-3359227,-3334516,-3334478,-3318086,-3301895,
  -3285463,-3277250,-3236725,-3228118,-3178946,-3081082,-3080944,-3072444,-3056059,-3047891,-3040130,-2982067,
  -2982065,-2973827,-2965890,-2949243,-2941121,-2941064,-2941056,-2924720,-2883780,-2883770,-2883712,-2876336,
  -2875517,-2875513,-2868004,-2859468,-2859205,-2859187,-2851638,-2850942,-2850936,-2850934,-2834606,-2834599,
  -2818232,-2818220,-2810070,-2810020,-2802489,-2801847,-2801826,-2785766,-2785498,-2760851,-2760847,-2752734,
  -2752673,-2752654,-2744538,-2744461,-2728120,-2711788,-2711690,-2703587,-2695305,-2678937,-2678928,-2662620,
  -2662578,-2662558,-2654438,-2654407,-2654396,-2646421,-2646250,-2638029,-2637983,-2630266,-2629871,-2629781,
  -2621671,-2621637,-2621590,-2605217,-2597050,-2588914,-2588832,-2588831,-2588790,-2581364,-2572756,-2572401,
  -2564259,-2564244,-2556360,-2556086,-2548583,-2548168,-2547929,-2547860,-2547826,-2547816,-2539999,-2539978,
  -2539635,-2531469,-2523345,-2515074,-2515066,-2515048,-2515046,-2506897,-2506866,-2506855,-2498683,-2498673,
  -2490826,-2490509,-2490489,-2482320,-2474120,-2457708,-2449538,-2449516,-2441326,-2433147,-2424941,-2424939,
  -2416769,-2408599,-2408598,-2400397,-2400380,-2392193,-2384003,-2375810,-2367578,-2359421,-2359417,-2359416,
  -2351233,-2351196,-2343047,-2343037,-2343036,-2326649,-2302079,-2294712,-2277511,-2269343,-2269315,-2261146,
  -2261114,-2252936,-2244733,-2237373,-2236550,-2220971,-2212796,-2212002,-2204592,-2203775,-2179230,-2171627,
  -2155442,-2155439,-2146464,-2130514,-2130050,-2122671,-2121865,-2114123,-2113678,-2113672,-2105489,-2089098,
  -2080916,-2072722,-2064543,-2064534,-2056331,-2039998,-2031777,-2031759,-2031745,-2007231,-2007175,-1998977,
  -1991603,-1983412,-1974396,-1958025,-1949834,-1949832,-1941639,-1900686,-1843338,-1785995,-1769612,-1721929,
  -1704079,-1606620,-1417389,-1393043,-1327589,-1311274,-1294823,-1278330,-1147297,-1057207,-999608,-999588,
  -950423,-942252,-942249,-925858,-917669,-917668,-827713,-770583,-754002,-533280,-377511,-262455,
  -108329,24160,73374,171282,442018,646339,654534,662734,679137,679143,687308,711879,
  720056,720096,752868,769193,769237,818397,835220,851114,859320,867514,876171,883895,
  883925,892104,900277,908468,908487,916689,924585,924586,924869,924893,933068,941255,
  941259,957624,957637,957660,965837,990412,1015000,1015005,1039565,1047488,1055939,1055951,
  1064143,1088795,1088882,1089066,1129413,1195216,1195372,1203533,1219796,1227803,1235996,1236181,
  1244102,1244419,1268760,1269093,1276954,1276958,1285082,1285146,1310142,1317850,1317860,1350607,
  1350623,1375225,1391563,1399727,1416120,1424351,1424754,1440681,1448932,1457063,1457205,1465285,
  1465723,1473442,1473927,1481646,1489850,1489974,1498053,1498091,1498096,1498102,1498109,1498110,
  1506285,1506298,1506302,1506303,1522531,1530777,1530788,1547181,1555474,1563495,1563666,1571865,
  1579944,1596458,1604460,1612836,1637384,1645552,1645569,1645606,1653808,1661993,1661999,1670000,
  1670018,1686400,1694591,1694708,1694766,1702950,1743712,1743895,1743912,1751908,1768296,1792863,
  1801075,1809246,1809247,1833814,2481578,2513913,2554850,2555303,3291914,3628573,3653174,3726131,
  3800611,3808802,3808803,3922846,3922847,3938833,3939233,3947426,3963812,3996593,4029361,4037553,
  4152213,4160419,4307857,4340628,4545369,4553571,4561750,4578150,4594552,4594561,4602746,4610909,
  4610938,4619100,4619117,4701006,4733774,4758352,5372721,5692121,5749518,5790471,6511172,6519384,
  6535751,6543963,6560340,6593115,6609497,6625877,6773220,6789612,6789615,7150213,7231939,7281268,
  7313864,7313866,7346798,7346803,7403460,7551601,7567643,7584015,7592204,7657525,7764187,7780576,
  7903238,7911250,8009718,8025871,8034295,8108031,8115940,8189649,8222739,8247304,8288069,8345298,
  8345299,8361689,8386671,8386672,8386673,8394865,8402653,8411242,8427641,8452210,8533733,8550493,
  8632430,8730702,8730704,8779682,8787915,8796236,8804322,8828841,9131885,9164844,9181108,9304116,
  9336696,9541647,9959299,9967499,10065862,10123204,10123209,10213327,10229728
]);

const walls=new URL('north-homes.js',import.meta.url).href;
const shops=new URL('north-fronts.js',import.meta.url).href;
// Approach cells from scripts/north/street-walls.mjs.
const courtWallCells=new Set([
  -6751148,-6677421,-5972247,-5407127,-5398935,-4932630,-4603973,-4579391,-4563012,-4538447,-4497927,-4497926,
  -4489736,-4481104,-4472913,-4472912,-4472911,-4464718,-4464714,-4448329,-4399188,-4317741,-4309826,-4301634,
  -4293435,-4285244,-4277059,-4277052,-4252162,-4243970,-4047065,-3825925,-3654168,-3645976,-3637783,-3449238,
  -3367884,-3334505,-3334504,-2941104,-2941103,-2752890,-2744699,-2728943,-2687148,-2605939,-2548578,-2442090,
  -1975829,-1770996,-1163372,-1089714,-1048738,-377379,-369547,-369187,-361356,-361355,146933,744253,
  769193,843405,1195372,1269093,1276954,1285146,1465684,1473876,1531265,1547318,1547319,1547320,
  1555510,1555511,1555512,1645560,1768978,1768979,1981470,2227210,2227211,2235402,2243593,3774730,
  3782920,3782922,3791111,3791112,4168614,4176807,4176808,4176809,4176810,4184999,4185000,4610938,
  4701014,4709204,4709205,4717396,4725588,4733780,5397298,6789638,6797831,6814138,7231939,7551292,
  7551337,7567720,7617133,7755812,7788745,8009718,8042487,8042488,8115943,8165381,8181779,8189961,
  8198153,8222739,8312906,8345542,8533733,8575071,8583263,8607811,8616039,8755154,8763341,8763342,
  8763348,8771541,8788048,8951733,9435049,9500573,9500574,9500577,9508765,9508766,10205138,10213330
]);

const tanchonHomes=new URL('./north-tanchon.js',import.meta.url).href;
const pohangHomes=new URL('./north-pohang.js',import.meta.url).href;
const ryongrim=new URL('./north-ryongrim-block.js',import.meta.url).href;
const kangbukBlock=new URL('./north-kangbuk-block.js',import.meta.url).href;
const suyang=new URL('./north-suyang-row.js',import.meta.url).href;
const haejuHotel=new URL('./north-haeju-hotel.js',import.meta.url).href;
const majonHomes=new URL('./north-majon.js',import.meta.url).href;
const noodleHouse=new URL('./north-sinhung.js',import.meta.url).href;
const hotelRooms=new URL('./north-jangsusan.js',import.meta.url).href;
const chongsanHomes=new URL('./north-chongsan-homes.js',import.meta.url).href;
const jadeShops=new URL('./north-rajin-shops.js',import.meta.url).href;
const sephoPens=new URL('./north-sepho-yards.js',import.meta.url).href;
const pukanHouses=new URL('./north-pukan-courts.js',import.meta.url).href;
const pujonLots=new URL('./north-pujon-yards.js',import.meta.url).href;
const hyoksinHall=new URL('./north-hyoksin-yards.js',import.meta.url).href;
const jangjaBoat=new URL('./north-jangja-mooring.js',import.meta.url).href;
const onjongHomes=new URL('./north-onjong-gables.js',import.meta.url).href;
const insamHall=new URL('./north-insam-hall.js',import.meta.url).href;
const chilboHall=new URL('./north-chilbo-hall.js',import.meta.url).href;
const jogangBlock=new URL('./north-jogang-flats.js',import.meta.url).href;
const kowonBlock=new URL('./north-kowon-block.js',import.meta.url).href;
const fuelOffice=new URL('./north-fuel-block.js',import.meta.url).href;
const unhungRoof=new URL('./north-unhung-block.js',import.meta.url).href;
const myongsasimniRoof=new URL('./north-myongsasimni-block.js',import.meta.url).href;
const songgokRoof=new URL('./north-songgok-block.js',import.meta.url).href;
const sabongHomes=new URL('./north-sabong-block.js',import.meta.url).href;
const munakRoof=new URL('./north-munak-block.js',import.meta.url).href;
const tongchonRoof=new URL('./north-tongchon-block.js',import.meta.url).href;
const raksanRoof=new URL('./north-raksan-block.js',import.meta.url).href;
const riverWalls=new URL('./north-riverpark-block.js',import.meta.url).href;
const songoWalls=new URL('./north-songo-block.js',import.meta.url).href;
const jongjuWalls=new URL('./north-jongju-block.js',import.meta.url).href;
const restaurantRowWalls=new URL('./north-changgwang-block.js',import.meta.url).href;
const phungdokWalls=new URL('./north-phungdok-block.js',import.meta.url).href;
const pegaeUpper=new URL('./north-pegae-summit.js',import.meta.url).href;
const pegaeShop=new URL('./north-pegae-block.js',import.meta.url).href;
const taechonBlock=new URL('./north-taechon-block.js',import.meta.url).href;
const sasumRoof=new URL('./north-sasum-block.js',import.meta.url).href;
const changsonggakRoof=new URL('./north-changsonggak-block.js',import.meta.url).href;
const kumyaWalls=new URL('./north-kumya-block.js',import.meta.url).href;
const sunchonWalls=new URL('./north-sunchon-block.js',import.meta.url).href;
const martWalls=new URL('./north-mart-block.js',import.meta.url).href;
const chonsamWalls=new URL('./north-chonsam-block.js',import.meta.url).href;
const shoreHomes=new URL('./north-rajin-homes.js',import.meta.url).href;
const samjiyonHomes=new URL('./north-samjiyon.js',import.meta.url).href;
const musanRoofs=new URL('./north-musan-market.js',import.meta.url).href;
const ryonphoHomes=new URL('./north-ryonpho.js',import.meta.url).href;
const huichonRooms=new URL('./north-huichon.js',import.meta.url).href;
const namphoRow=new URL('./north-nampho-flats.js',import.meta.url).href;
const rimhanHomes=new URL('./north-rimhan.js',import.meta.url).href;
const namyangHomes=new URL('./north-namyang-roofs.js',import.meta.url).href;
const songhakHomes=new URL('./north-songhak.js',import.meta.url).href;
const jungphyongHomes=new URL('./north-jungphyong.js',import.meta.url).href;
const sinanjuHomes=new URL('./north-sinanju.js',import.meta.url).href;
const jangchonHomes=new URL('./north-jangchon.js',import.meta.url).href;
// OSM shop=kiosk points facing the nearest walk or street. East and south
// are game metres, angle is clockwise from the x axis. Finishes are estimates.
export const kioskSites=[
  {x:-105102.59,z:-161608.13,y:16.84,lat:39.02309,angle:60.22},
  {x:-106581.37,z:-161629.29,y:11.81,angle:192.20,dry:true},
  {x:-106730.53,z:-159905.81,y:12.39,lat:39.00774,angle:283.21},
  {x:-110309.30,z:-162065.33,y:7.69,lat:39.02721,angle:137.86},
  {x:-110301.57,z:-162071.87,y:7.58,angle:137.86,dry:true},
  {x:-110956.43,z:-160503.62,y:12.36,angle:4.11,dry:true},
  {x:-108183.57,z:-165474.21,y:17.63,lat:39.05793,angle:341.70},
];
// Pyongyang post boxes. Keep the first stand off the roadway and the
// second outside the apartment fence. The Sinwon box fits between
// windows. The museum box is based on the 2013 close-up.
export const postBoxes=[
  {x:-106685.318,z:-160218.888,y:13.278,angle:192.771,stand:true},
  {x:-107214.342,z:-160203.392,y:12.965,angle:67.0323,stand:true},
  {x:-109325.923,z:-162508.29,y:8.5,angle:226.7358},
  {x:-109513.78,z:-159882.536,y:11.928,angle:-83.4,museum:true},
];
// Long axis of the mapped stable w588002201. Keep its yard on the
// slope of the existing terrain.
export const stockyard={x:-119237.53275,z:-66577.46425,angle:76.422459};
// The channel turns northeast beyond the small road bridge on
// Pidan Island. Keep the existing road, the pump house and its yard
// above the water between the reeds. Heights are estimates.
export const sindo={x:-242668,z:-250309.98,y:3,angle:-17.984,lat:39.823,
  pads:[[.79,17.7,23.2,14,5.16,5.1],
    [1.84,25.234,36.56,13.33,5.16,9.41],
    [-.64,-29.24,18.2,30.47,2.75,7.12],
    [8.48,-43.99,32.13,17.46,2.75,7,-46.21],
    [29.16,-57.63,36.5,18.58,2.75,7.74,-23.38],
    [69.15,-66.49,68.7,19.4,2.75,7.91,-6.18],
    [0,.041,20.2,14.7,4.72,5.8,0,.0298]],
};
// The lower edge of the Jangdok fan at w799294166.
export const jangdokBank={x:40882.5679724,z:-178465.666895,y:0,angle:7.1921663674};

// A harvest scene off the farm track west of Posang-ri. No grading.
export const taehongdan={x:165276.16157,z:-493340.51871,y:935,angle:-21.13348473};
// Footpath near Ondaejin, farm track near Tosong and a yard in Chongsong.
// Positions use two mapped points and the centre of the mapped circular wall.
export const wellCourts=[
  {x:236442.8705,y:11.576,z:-443728.3263,angle:29.475,kind:'path'},
  {x:-94033.0059,y:27.953,z:-98960.9316,angle:180,kind:'field'},
  {x:-189602.2158,y:51.649,z:-314397.6586,angle:-25,kind:'lane'}
];
export const posangField={x:-75159.31195,z:-389016.56662,y:186.46,angle:-40.1157};

// The higher terrace follows the rose blocks. The lower, oblique
// strip is behind the highway shoulder, clear of the junction.
export const manpoHomes={x:-69107.6,z:-393166.3,angle:150.2,y:196.5,
  pads:[[-7,0,122,40,196.5,19],[-2.119,69.399,164,16,183.85,6.4,-17.55,.023]],
  clear:[[-6,21,119,14],[-1.4,80,168,9,null,0,-17.55]]};

// A loaded truck on the dirt verge beyond both pavement and kerb.
// The two axle lines settle on the rendered relief at build time.
export const manpoCargo={x:-69132.486,z:-393294.522,angle:132.8683};

// Centre of the three rows of low houses east of Jangchonwon.
export const kitchenGardens={x:-100164,z:-157604};
// Local datum at the middle of the eastern facade of Chongsan Store.
export const chongsanStore={x:-130041.602,z:-151078.844,y:14.56,lat:38.928184038,angle:-69.4774};
// Musu faces a road on the Sinuiju mainland. The riverfront shops and
// greenhouses occupy different parts of Wihwa Island.
export const musuStore={x:-228529,z:-280822.545,y:7,angle:-47.42331};
export const hadanQuay={x:-227047.39,z:-284044.15,y:5.3,angle:105};
// Salt pans south of Hwado station. The gravel way stays clear
// of the existing public bridge and meets the dry approach at its
// north end. The banks follow the rows in four satellite views.
export const hwado={x:-155582,z:-138514,y:2.3,angle:17.4,
  pads:[[-5,0,376,284,2.3,12]]};

// Estimated site along the west side of w1023997485, farmyard w1052336363.
export const harvestYard={x:-44120.85567,z:-44138.44103,angle:-18.91565725,y:16};

// South facade of w1102151872, within the school grounds w1102151613.
export const countrySchool={x:-131914.605,z:-148285.945,angle:20.7813914,y:20.165};

export const wihwaFarm={x:-225751.331,z:-284482.43,y:5,angle:-1.91};
// Musan Market. Keep the apron within the rebuilt lot (w1112243829).
export const musanMarket={x:198152,z:-517259,y:465.5,angle:35.10167,
  pads:[[-1.5,5.8,84,92,465.5,11]]};
// Crossroads of the orchard access lanes southeast of the reservoir.
export const chongbongWalk={x:118470.530,z:-469667.173,angle:9.2,y:1355,lat:41.7996,
  clear:[[0,-9.4,187,5.8],[0,9.4,187,5.8]]};
// Centre of the two clearings beyond the gate, between the mapped paths.
export const haeanPlay={x:293323.867,z:-518637.864,angle:-6.649};
// Three roof sections above footway w1159666819. The park continues
// through the opening, from the car parks towards the bay.
export const haeanGate={x:293284,z:-518945.316,angle:-6.649,y:2.532,
  clear:[[0,0,32.4,11.2],[2.1,49.25,30.5,88.51]]};
// Surveyed outline of Haeju Hotel, w1024098227. Keep the steps on the
// axis of the packed front edge, to line up with the worker's canopy.
export const hotelSteps={x:-112124.05078125,z:-52712.599609375,angle:-72.834684182,y:57.112,lat:38.042};

// OSM n6813636348, looking back towards Puyong Pavilion.
export const taebong={x:-112529.9,z:-52789.42,angle:14.22,y:54.565,lat:38.0423,
  clear:[[0,0,16.84,12.94]]};

// OpenStreetMap w1183790040. The arch and road layout draw on Pyongyang.
export const practicePark={x:266050.14,z:-597656.73,y:89.498,angle:14.22};

// Majon Guest House w1420038895. The centre and bearing are the
// midpoint and direction of the mapped wall facing the beach.
export const majon={x:62064.0078125,z:-251075.15625,y:6.64,angle:-68.344823285,lat:39.82946,
  pads:[[1.4,-37.7,28,30,7.18,14],[0,-6,66.5,35,6.64,14]],
  clear:[[0,16.5,59,11],[-1.82,29,11,17]]};

// Sinanju Chongnyon station, Anju. Origin midway along the east wall
// of w378041859. The forecourt meets the avenue across w1415628657.
export const sinanju={x:-121237.235,z:-225806.52,y:10.2,angle:-106.341554345,lat:39.60171,
  pads:[[0,-13,184,49,10.2,13],[0,11,80,21,10.2,13]],
  clear:[[4.92,29.7,80.96,28.1],[-71.47,-51.63,273.3,27.8]]};
// The two rows along the shore road and beyond the junction.
// The shop fronts w1159667062 on the west of Rajin's central avenue.
// A graded shoulder keeps the mapped road behind the block open.
export const jadeRow={x:293144.25,z:-519740.5,angle:174.831,y:14.75,lat:42.2509566,
  pads:[[0,5.8,70.3,38.7,14.75,18.6]],clear:[[0,10.6,66,21.7]]};

// Two branches of the Wonsan road, then the retail forecourt at
// Sariwon. Choose the apron layouts from the approach lanes.
export const fuelCourts=[
  {x:35684.74897,z:-174503.79494,angle:121.3,y:24,court:0,pads:[[0,0,31,29,24,28]]},
  {x:35931.23878,z:-174827.59983,angle:124,y:16.4,court:1,pads:[[0,0,28,26,16.4,26]]},
  {x:-109335.57509,z:-107021.15121,angle:253.72,y:39.8,court:2,pads:[[0,0,31,23,39.8,10]]}
];

// Photo of a shop and a handcart in Hamhung. The address is
// uncertain. Use the street edge of w247891470 by the divided road.
export const fishSoup={x:49506.951172,z:-259919.796875,y:10,angle:134.836958,lat:39.909175051};

// Sepho Tableland, six mapped buildings. One terrace for each
// barn and the accompanying house. Leave the road at its mapped height.
export const pasture={x:33360.812174,z:-112738.657551,y:645.31,angle:53.9547941,lat:38.58262,
  pads:[[-61.6,-7,51.4,46,644.12,11.4],[0,-7,51.4,46,645.31,11.4],
    [62.4,-7,51.4,46,646.31,11.4]],
  clear:[[0,-19.5,207,56],[0,40,185,79]]};

// Pukan-dong. Keep the existing road slope in the old town.
export const namphoLane={x:-146024.515818,z:-128461.122916,y:5.073,angle:116.745226};

export const pukan={x:-37608.54,z:-45333.26,angle:-11.77,y:44.77,lat:37.9750918,
  clear:[[0,-2,104,32]]};

// Two mild terraces behind the curved quay in Ragwon and a small
// landing for the round hall. Keep the shore in the northern relief.
export const ragwon={x:74300,z:-258150,angle:0,y:0,lat:39.893223749,
  pads:[[-36,22,32,65,4.56,14,0,-.088],
    [10,8,64,94,2.64,14,0,-.028],
    [47,8,27,97,1.75,13],[-58,-34,44,43,11.17,12]],
  grassEstimated:[0,1,2,3],clear:[[18,18,135,108],[16,73,181,34],[-58,-34,44,43]]};

// A farm lane above the road in Ipal-ri. Leave the existing slope
// under both rows. Keep trees out of the vegetable beds.
export const pujon={x:61510,z:-328150,y:1291.82,angle:-5,lat:40.524138576,
  clear:[[-6,-6,212,52],[-6,29,102,32]]};

// Hyoksin Station, w53302964. Its northwest side faces the paved
// apron beside the roundabout. Retain the two small buildings beyond it.
export const hyoksin={x:-109196.76,z:-164425.67,y:8.5,angle:151.5,lat:39.04848,
  clear:[[0,17,42,32]]};

// Sokhyon, inside the trolleybus loop at n10016829559.
export const sokhyon={x:-32560.64,z:-373207.4,angle:.501720634,y:288.357};

// Use the axis of Inpung Health Complex for the bank below its
// existing promenade. Keep the complex's entrance, grade and walks.
export const jangja={x:-34388,z:-377343,angle:-129.83,y:285.5,lat:40.967518477,
  clear:[[0,48,102,41]]};

// Align the nearby details to the same grid as the worker houses.
export const onjong={x:-13940,z:-181799,y:325,angle:0,lat:39.20504,
  clear:[
    [49.33,88.91,55.48,23.83,null,0,-51.65],
    [115.15,7.13,41.04,23.88,null,0,-49.12],
    [51.72,25.13,41.08,23.84,null,0,-49.07],
    [28.42,15.07,42.57,24.17,null,0,-48.36],
    [4.55,5.79,42.5,24.17,null,0,-48.36],
    [-20.5,-4.71,42.5,24.24,null,0,-48.36],
    [-46.98,-14.7,42.53,24.2,null,0,-48.31],
    [81.32,48.52,42.49,24.16,null,0,-48.25]
  ]};

// Tea rows along w1216211445. The hedge positions and the crop
// within this farmland parcel are estimates. Retain the hill grade.
export const tungam={x:-143283,z:-17831,y:8.4,angle:46.5,lat:37.7272,
  clear:[[-12,-20,146,36],[-15,-50,142,26],[-18,-73,139,23]]};

// OSM w1333387226, crop=ginseng. The two rectangles leave the
// corner building south of the L and the museum road untouched.
export const insam={x:-35830.5,z:-47152,y:53.2,angle:8.3,lat:37.99149,
  clear:[[7.3,-30.62,54.74,66.63],[-4.01,30.67,31.46,61.86],[-23.52,4.03,8.15,5.27]]};

// Kumgol 1-dong, east of the valley road. A break between the
// terraces leaves the cross paths and the older low sheds intact.
export const kumgol={x:162161,z:-373100,y:630.2,lat:40.92928,angle:9.1,
  clear:[[36,-47,64,90],[36,-140,64,40],[36,26,64,45],
    [89,25,19,34],[90,-134,19,37],[138,-135,50,28],[153,-90,17,39]]};

// Approximate lodging rows, based on the numbered sketch at the
// homestay. The first three buildings have two numbers each.
const cabins=[
  [1,-181,-29,18,8],
  [3,-142,-19,16.9,8.24],
  [5,-114.9,-7.93,17.86,9.35],
  [7,-92,-10.37,14.7,8.84],
  [8,-65,-9.44,14.7,8.84],
  [9,-35,-8.91,14.7,8.84],
  [10,-85,25.22,14.6,8.79],
  [11,-56,25.44,14.61,8.85],
  [12,34,-7.87,14.7,8.84],
  [13,61,-14.71,14.7,8.84],
  [14,99.312,-12.98,12.44,8.83],
  [15,119.61,-12.09,14.7,8.84],
  [16,140,-10.85,14.7,8.84],
  [17,51,25.25,14.7,8.84],
  [18,86.24,22.66,12.12,8.84],
  [19,124,24,14.7,8.84],
  [20,173.225,23.915,12.85,8.84]
];
export const chilbo={x:241650,z:-384650,y:6.8,angle:-69.25,lat:41.03338,cabins,
  clear:[[1,2,36,32],[-28.86,29.37,25,16],[2,24,13,19],
    ...cabins.map(([,x,z,w,d])=>[x,z+2.5,w+5.4,d+12.8])]};

// Four existing footprints on the road west of Kowon station.
export const kowon={x:23657,z:-207923,y:4,angle:-7,lat:39.440524,
  clear:[[18,-16,211,25],[-.31,-35.216,23.78,14.002]]};

// The crossing in front of the broad nursery beds is the origin.
// Grade only the two production terraces and the high service yard.
// Their nearest mapped through road lies outside both work areas.
export const unhung={x:-99627,z:-198493,y:60.6,angle:32,lat:39.3555311,
  pads:[[97,-8,461,219,58.8055,41,0,-.0185],
    [-6,-171,123,57,66.19,18]],
  clear:[[0,-130,24,42]],
  grassEstimated:[0,1]};

// The two entrances and the island between the mapped tracks
// share this origin at the middle of the passenger building.
export const myongsasimni={x:44569,z:-175986,y:1.5,angle:-80.6,lat:39.152674};


// The meeting of farm lane w1562145235 with w1095703385, along
// the southern edge of orchard w1562145236 in Songgok-ri.
export const songgok={x:-177175,z:-94376,y:34.4,lat:38.417117,angle:-10.95};


// Street origin on the tram path at the Sabong stop (OSM n8807715255).
// The two frontages are interpretations of street photos from Chongjin.
export const sabong={x:243627.2389,z:-465172.05144,y:5,lat:41.759127773,angle:115.19945};

// Inside the bend of farm road w802736240, west of Munak.
export const munak={x:-58730.65,z:-404360.69,y:189,lat:41.2110308,angle:15.162};

// Rounded shop corner on the town side of the Tongchon bridge.
// Hwangju. Estimated beside w222607499, inside farmyard w1215186821.
export const hwangju={x:-106354.2,z:-126009.7,y:15.8,lat:38.702234,angle:-17.3293137};

export const tongchon={x:80569.84,z:-153950.21,y:2.67,angle:37.45,lat:38.954064};

// Coastal lane northeast of Raksan station on the Pyongra line.
export const raksan={x:283210,z:-505700,y:7.4,angle:0,lat:42.124409};

// The court between w1137882944 and w1137882943. Estimate the
// threshing floor here, beside the track to the eastern paddies.
// Courtyard on the uphill side of w202467494. The house positions are estimates.
export const pochon={x:116662.57722,z:-438655.06472,y:783.4,lat:41.520128,angle:25.02425445};

export const songo={x:-128062,z:-87979,y:16.5,lat:38.35946,angle:-32.3};

// Way 220786862. The short west face overlooks the river.
export const jongju={x:-156099.55,z:-235497.195,y:9.8,lat:39.6890525,angle:102.707};

// The west row on Changgwang Street. Its long axis runs north.
export const restaurantRow={x:-109467.34,z:-160238.97,y:12,lat:39.01074,angle:-82.61095,
  clear:[[2,-3.82,284,19.6]]};

// Phungdok-ri. Keep the roadside and the gap between the two rows open.
export const phungdok={x:-95061,z:-199591,y:45,lat:39.3655,angle:-40.6,
  clear:[[-30,-41,105,55],[57,-41,65,63],[-32,-79,97,26],[74,-78,72,32],
    [26,-53,7,99],[2,-10,35,6],[-86,-66,8,6],[-86,-41,8,6]]};

// Pegaebong, lower wheel and linked run. The line climbs west.
export const pegae={x:117245.51,y:1398,z:-470057.25,lat:41.804,angle:5.33,
  clear:[[-405,-1.4,823,15],[-606,-26,296,55,0,0,-4.41],
    [-375,-36,212,74,0,0,-4.41],[-173,-47,217,88,0,0,-4.41],
    [-39,-64,105,126],[44,-25,80,84],[0,14,33,57],
    [-782,-10,74,44]]};
const pegaeHill={x:116886.84,z:-470109.795,base:pegae};

// Taechon county seat. The pin opens on the footpath beside way 223509159.
export const taechon={x:-130777.672,z:-260817.257,angle:71.46,y:40,lat:39.9172};

// An estimated site among the lakeside lanes, OSM w1010901589.
export const sasum={x:-53274.75,y:250,z:-244812.625,angle:72.12,lat:39.773};

// A representative site on an unlabelled lot near the town centre.
export const changsonggak={x:-155508.75,y:211,z:-319965.375,angle:169.544,lat:40.45};

// The cart route and crop are estimates west of Kumya.
export const kumyaLane={x:21131.715,z:-219863.13,y:19.35,angle:4.73,lat:39.54814};

// The rooftops and street scene are estimates around the east bank.
export const sunchonLane={x:-89557.16,z:-207908.26,y:42.5,angle:-3.04,lat:39.44039};

// The southern hall of Rajin Market. Leave the service road and
// the raised strip opposite the cycle parking at their own levels.
export const rajinHall={x:294418.046875,z:-519825.859375,y:21.38,angle:23.232242,lat:42.25173,
  clear:[[0,-25.93,112.6,68.742]]};

// Preserve the grade down to the fish pond. Only clear the trees
// inferred inside the seven house plots and their narrow front yards.
export const chonsamLane={x:45012.7,z:-166533.13,angle:63.35,y:7.68,lat:39.06747,
  clear:[[-26.4,1.722,136.2,15.24]]};

export const kangbukLane={x:-50513.87806,y:16.87655,z:-55409.65907};
export const shoreYards={x:294359,z:-514192,angle:21.95,lat:42.201,y:5,clear:[
  [-.47,-11.9,122,14.4],[-.47,10.2,122,11.3],[105,-12.89,58,16.71],[105,10.94,58,12.84]
]};

// Estimated pier axes and the clear, paved yard in Phungo-dong.
export const phungo={x:102709,z:-273681,angle:28.82,
  pads:[[34,-34,70,150,2.104,11,90,-.0034]],clear:[[34,6,143,24]]};

// Mean of the inner corners of w1283011346. Leave the adjacent
// warehouse yards alone and open a narrow passage to the landing.
export const rajinLanding={x:294031.835,z:-514038.695,angle:-135.510341,clear:[[-23,0,46,9.5]]};
// Platform side of w1025520335 at Tanchon Chongnyon, n1907353221.
// The angle follows the long wall. Keep the two tracks on the old grade.
export const tanchonStation={x:170075.06,z:-320396.515,y:7,angle:7.960013083,
  pads:[[-2,-3,84,39.4,7,7],[0,-18,31,24,7,9]],clear:[[-3,20,86,12]]};

// Landward node of pier w453024151. The eastern end is 83.74 m away.
export const bipaPier={x:301450.48,z:-525369.02,angle:7.361792,clear:[[-6.1,0,18.1,10.6]]};
export const ryonphoGardens={x:48804,z:-248020.42,angle:-.67,lat:39.8,y:3,clear:
  [-73.37,-36.4,.47,37.94,75.16].flatMap(u=>[[u,25.24,26.8,39.76],[u,69.93,26.8,41.66]])};
// Taechong-ri, Unpha. Fit the estimated rows to the mapped lanes.
// The second block in the north already has three mapped outlines.
export const taechong={x:-104498.12,z:-96426.91,angle:-9.5,y:9,clear:[]};
{
  const columns=[-136.76,-118.48,-92.42,-75.40,-49.66,-30.56,-4.66,13.3,39.43,57.21,83.34,101.76,127.87];
  for(const v of [-74.01,-51.59,-16,19.98,39.04,58.11,77.21]){
    for(const [i,u]of columns.entries()){
      const old=i===2||i===3;
      if((old&&v===-74.01)||.817*u+v>117.4)continue;
      // clearTrees adds 3.1 metres on every side. Leave the lanes alone.
      taechong.clear.push([u,old&&v===-51.59?-50.13:v,8.42,9.61]);
    }
  }
}
export const namyang={x:253778.45,z:-596851.39,y:97.3,angle:0};
export const songhak={x:223430.22,z:-534972.56,angle:29.69,lat:42.388,y:301};
// Rimhan-ri. The houses and the lane share terraces fitted to the terrain.
// Straight part of w239436384. The harvest scene and its marker are estimates.
export const paddyLane={x:-29522.63,z:-25496.795,y:5,angle:13.995,lat:37.796304371};
// From w125410087 along the first segment of w203371205.
export const hoeryongTurn={x:244633.91,y:243.8,z:-540666.15,angle:52.76092};

// Hoeryong. The pin is on the pavement beside w199577919.
// The individual doors and interior are estimates.
export const foodStreet={x:245516.23,z:-539600.61,y:251.5,angle:51.83634,lat:42.43003202,
  clear:[[-7,-17.3,258,19.8],[30,22,243,20]]};

export const rimhanLane={x:-30016.9592,z:-26555.6121,y:14.5,angle:-39};
const rimhan={x:-30027.7,z:-26545.82,y:14.5,angle:-46.3,pads:[
  [27.25,2.6,101,20,14.09,9,7.3,-.036],
  [49,29.2,52,12.5,11.57,9,7.3,-.019],
  [-47,-7,48,15,17.63,11,7.3,-.019],
  [-64,-37,48,14,21.88,10,5.3,.018],
  [-101,-112,16,19,29.89,9,-23.7],[-85,-79,16,19,26.69,10,-23.7],
  [-129,-96,15,18,26.84,8,-23.7],[-101,-142,14,16,32.47,7,-23.7],
  [98.5,-24.7,110,14,13.63,9,4.3],
  [95,-49.2,110,14,16.45,10,4.3,-.005],
  [135,15,23,41,13.5,10,4.3],
  [169.5,53,49,22,13.62,9,4.3]
],clear:[[12.45,17.14,44,5.2,null,0,7.3]]};

// The field inside the bend in the Chongchon. OSM w401717984.
export const harrowSite={x:-77021.50876,z:-265725.99645,y:71.315,angle:45.64958};

export const jungphyongGreen={x:232700,z:-443489};
export const kosan={x:42184.368,z:-144346.483,angle:9.925};
// The tank and fish pens are an estimated scene west of Samjigang-ri.
export const ricePaths=[
  {x:55298.1,z:-174920.7,y:1.5,angle:20.92,lat:39.143},
  {x:-197519,z:-243401,y:2.5,angle:-18.624,lat:39.76,west:true}
];
export const samjigang={x:-114092,z:-94331.49,y:11,angle:5.71,lat:38.417};
// Western farm entrance on lane 178262155 outside Sariwon.
export const migok={x:-109438.463,z:-102149.76,angle:-179.781904,clear:[[111,0,308,12]]};

// OSM n3766185774, at w269143540 and w210350333. The rail page
// rounds the intersection to decimetres. All heights are estimated
// from the two kerbs and both approaches in the game, in metres.
export const chimchon={x:-110689.2,z:-115550.4,y:7.21,angle:14};
export function fitChimchon(samples,crossings,px,pz){
  const {x,z,y,angle}=chimchon;
  const reach=(px-x)**2+(pz-z)**2;
  if(reach>1200**2)return;
  // Only the surveyed intersection. Ignore a reordered or rebuilt
  // page which no longer contains this sample.
  const anchor=samples.findIndex(p=>Math.abs(p[0]-x)<.08&&Math.abs(p[1]-z)<.08&&p[3]===0);
  if(anchor<0)return;
  for(const q of samples){
    const dx=q[0]-x,dz=q[1]-z,r2=dx*dx+dz*dz;
    if(r2>95**2||q[3]!==0)continue;
    // The track in this tile starts about 1.12 km away. Use the local
    // approach for rail heads and sleepers, even on a long section.
    if(reach<340**2)q[8]=r2<10.6**2?2:1;
    if(r2>=46**2)continue;
    // Match wheel height (+.47) to the rail on the crossing panels.
    // Ease back into the ballast beyond the two footways.
    const t=Math.min(1,(46-Math.sqrt(r2))/34);
    const along=-.654*dx+.7565*dz;
    q[2]+=(y-.0067*along-.47-q[2])*t*t*(3-2*t);
  }
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a),p=[];
  // Mark the two incoming lanes separately so a driver already over
  // the tracks can leave even when the alert starts mid-crossing.
  for(const side of [-1,1])for(const offset of [1.4,3.9]){
    const u=-side*11.1,v=side*offset;
    p.push([x+u*c-v*s,y,z+u*s+v*c]);
  }
  // The train controller handles the warning, both traffic queues and
  // the six second movement. The local display owns the two arms.
  crossings.push({x,z,p,posts:[],chimchon:true,resumeApproach:true});
}

// Kimchaek. Both scenes keep the original relief and road surfaces.
export const jangsusan={x:-98714.5727,z:-186493.7381,y:56.97,angle:198.10909956};
// Eojeok Island, Uiju. The stepped roofline dates from the rebuilding
// after the 2024 floods. Both sides of the lane are estimates.
export const eojeok={x:-216088.78543,z:-294524.38222,angle:-38,y:11,lat:40.221068564,
  pads:[[0,-2,99,65,11,7],[-173,33,47,76,11,8]]};

export const washingStones={x:195727.796875,z:-344300.5,y:4.2,angle:-12.35284442835};
// Kilju. The OSM bridge runs almost due north. Preserve its two 12 m
// approaches. The coarse DEM includes the road, so cut a shallow channel
// beneath it before sampling the road. The bed and grades are estimates.
export const kilju={key:'kilju',x:206980.8984375,z:-379000.90625,
  angle:-84.709117,y:147,lat:40.9824613,
  pads:[[0,-8,69,45,146.8,15,0,.008],
    [0,-5,22,37,141.52,7],
    [16,-29,21,20,141.52,7],
    [34,-49,20,27,141.54,16],
    [-1,32,15,38,141.53,10]],
  clear:[[0,0,48,18]]};

// In the gallery to the west of the central doors, clear of the columns.
export const squareDesk={x:-107970.82594,z:-161255.16313,y:13.05,angle:13.29};

export const tiledLane={x:194359.85,z:-344872.453125,y:26.9,angle:-178.921};

// Chongjin's city beach. Along coastline way 157989423 the 40 m
// cover grid puts isolated pools above the ocean. Sample the slope
// in the same frame on both sides of x=250000, including the halo.
// The road and the lake in Youth Park lie beyond the inland blend.
export const chongjinBeach={x:249826.332,z:-467366.674,angle:-24.35,clear:[[-27,-34,658,47]]};
// Estimated site of the two wings and forecourt on the uphill side
// of the main street, west of the junction. Leave room for the kerb.
export const musanCentre={x:197381.58,z:-517314.81,angle:45.84,y:475.25,lat:42.229087772,
  pads:[[-1,-8,84,82,475.25,10]]};

// Bridges at Chongjin Youth Park. The four spans start on the bank
// (tile-local metres), followed by bearing, deck bounds and half width.
// Keep generic roadside trees clear of the same four approaches.
export const chongjinLake={x:249368,z:-467536,angle:0,lat:41.78173,y:3,spans:[
  [317.6,331.94,139.481,-14.18,32.79,1.77],
  [458.02,496.44,95.395,-14.73,65.96,1.536],
  [232.12,324.76,70.875,-10.7,28.2,1.432],
  [259.38,430.63,57.464,-13.1,49.5,1.436]
],course:[
  356.9,235.4,381.9,247,420.1,264.5,447.2,282.3,501.3,334,
  516.9,354.1,524.8,377.5,527,405,546,445,557,466,
  565.6,517.6,579.2,549.8,581.7,576.8,578.8,603.4,574.1,616.3,
  544.8,630.3,511.7,644.1,478.4,654.5,437.4,656.1,422.3,650.8,
  404.1,636.4,380.2,620.1,356.9,607.3,325.7,589.5,299.7,578.5,
  266.8,560.5,248.8,521,208,461.8,170,405.9,163,381,
  163.4,360.5,169.5,343.9,193.1,331.4,223.5,318.5,239.3,303.9,
  255.6,295.9,282,291.6,291.8,279.9,313.5,269.4,329.2,258.1
],tack:[280.16,282.48,-35.2],clear:[]};
{
  const [x,z,yaw]=chongjinLake.tack;
  chongjinLake.clear.push([x-368,z-464,6.4,4.8,null,0,yaw]);
}
for(const [x,z,angle,a,b,w] of chongjinLake.spans){
  const t=(a+b)/2,r=angle*Math.PI/180;
  chongjinLake.clear.push([x-368+t*Math.cos(r),z-464+t*Math.sin(r),b-a+7,2*w+2,null,0,angle]);
}

// The same control polygon sets the turns on the ground and a clear
// strip on each side of the riding circuit. All distances in metres.
for(let i=0,j=chongjinLake.course.length-2;i<chongjinLake.course.length;j=i,i+=2){
  const p=chongjinLake.course,x=p[i],z=p[i+1],a=p[j],b=p[j+1];
  const w=Math.hypot(a-x,b-z),r=Math.atan2(b-z,a-x)*180/Math.PI;
  chongjinLake.clear.push([(x+a)/2-368,(z+b)/2-464,w+4,12.7,null,0,r]);
}
function shoreDistance(u,v){
  return v-.018*Math.max(0,-245-u)-.078*Math.max(0,u-215);
}

// The open-sea map normally reads a 40 m coast bit. This bay is outside
// that survey. Its 2 km fallback covers the beach and part of the sea
// with one land cell. Use the same 10 m section before and after the
// detailed terrain arrives. Keep the lake and harbour on their own maps.
export function beachMap(px,pz,drawn,regional){
  const {x,z,angle}=chongjinBeach;
  if(Math.abs(x-px)>3100||Math.abs(z-pz)>3100)return;
  const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  function strip(a,b){
    const dx=a-x,dz=b-z;
    if(Math.abs(dx)>631||Math.abs(dz)>682)return;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    if(u< -392||u>333||v< -35||v>550)return;
    return shoreDistance(u,v);
  }
  return {
    land(a,b){
      const d=strip(a,b);
      return d==null?regional(a,b):d>=0?1:-1;
    },
    cover(a,b){
      const d=strip(a,b);
      return d==null||d>26?drawn(a,b):d>=0?3:8;
    }
  };
}
function beachReach(x0,z0,n,h,cover,wet){
  const {x,z,angle}=chongjinBeach,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(let j=0;j<n;j++){
    const dz=z0+j*10-z;
    if(dz< -208||dz>210)continue;
    for(let i=0;i<n;i++){
      const dx=x0+i*10-x;
      const u=dx*c+dz*s,v=dz*c-dx*s;
      if(u< -423||u>369||v< -67||v>40)continue;
      const d=shoreDistance(u,v);
      const k=j*n+i;
      if(d>=0){
        // Continue the slope below zero. A level shelf at zero
        // snapped the wet edge to the first submerged 10 m vertex.
        h[k]=-Math.min(.06*d,1.25,Math.max(0,(40-v)*.094));
        cover[k]=3;
        wet[k]=0;
        continue;
      }
      const edge=Math.min(67,58+Math.max(0,280-u)*.041);
      const a=Math.min(1,(u+423)/31,(369-u)/36,(v+edge)/5);
      if(a<=0)continue;
      if(a<1 && cover[k]===3 && a<.5)continue;
      const ramp=Math.min(2.1,-d*.06);
      h[k]+=(ramp-h[k])*a;
      if(a===1 || cover[k]===3)cover[k]=d< -36?2:8;
      wet[k]=0;
    }
  }
}

// At Gyenam-ri the 10 m cover samples miss the channel between the
// playground (588002019) and the opposite bank. The two sides of
// 588001979 diverge above the bend. Cut the bed only between them,
// using the same water mesh and ice surface as the rest of this tile.
export const gyenam={
  x:-119306.289,z:-66557.535,angle:74.78,clear:[[0,1,61,16]],
};
function farmReach(x0,z0,n,h,cover,wet){
  const {x,z,angle}=gyenam,r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  for(let j=0;j<n;j++){
    const dz=z0+j*10-z;
    if(dz< -120||dz>98)continue;
    for(let i=0;i<n;i++){
      const dx=x0+i*10-x;
      const u=dx*c+dz*s,v=dz*c-dx*s;
      if(u< -114||u>84)continue;
      const bend=Math.max(0,-74.6-u);
      const east=6.81+.0223*Math.min(144.4,u+74.57)+.0942*bend;
      const west=18.68-.0014*(u+74.65)+.076*bend+.0475*Math.max(0,u-52);
      // The sloping outer bank is narrower than two grid cells. Set the
      // heights on both sides of the waterline from one cross section,
      // so long, alternating triangles do not make a sawtooth shore.
      const level=179.66+.004*u;
      const d=v-west,apron=u> -30&&u<33;
      if(v<(apron?4:east-.68)||d>8.5)continue;
      const k=j*n+i;
      if(v>13.32){
        const amount=Math.min(1,(8.5-d)/3.7);
        const slope=.28+.135*Math.max(0,1-Math.abs(u+36)/28);
        h[k]+=(level+Math.max(-1.56,d*slope)-h[k])*amount;
      }else h[k]=level-(apron?1.56:1.1);
      if(h[k]<level){
        cover[k]=3;
        wet[k]=level;
      }
    }
  }
}

// Kaesong-bound carriageway, about 742 m before the loop exit.
// Road centre and foot heights sampled separately on way 209139258.
export const kaesongExit={
  x:-38210.365586,z:-44048.647029,y:90.494,angle:98.394469,
  median:89.989,shoulder:90.725
};

// The entrance map faces the path to the first gate at the Koryo Museum.
export const museumPlan=[
  {x:-35886.584,z:-47055.482,y:52.336,angle:108.9784},
];
// OSM advertising=poster_box, facing the adjacent walk. One Hwasong
// location (11128504099) is inside the generated carriageway, so omit it.
// The first four illustrations are for Pyongyang, the other four for Rajin.
export const posterSites=[
  {x:-105597.31,z:-168922.72,y:15.081,angle:166.62,art:0},
  {x:-106613.32,z:-170387.26,y:20.800,angle:227.00,art:1},
  {x:-106137.29,z:-169891.71,y:18.223,angle:226.09,art:2},
  {x:-105585.29,z:-169308.67,y:16.413,angle:257.74,art:3},
  {x:-105482.52,z:-168857.75,y:15.303,angle:77.66,art:1},
  {x:-106414.40,z:-170187.17,y:19.800,angle:227.07,art:0},
  {x:-105359.26,z:-168722.73,y:15.507,angle:165.89,art:2},
  {x:293457.37,z:-519600.70,y:4.593,angle:354.71,art:5},
  {x:293445.21,z:-519600.17,y:4.898,angle:354.71,art:7},
  {x:293521.99,z:-519606.48,y:3.804,angle:354.81,art:4},
  {x:293526.05,z:-519606.75,y:3.777,angle:354.81,art:6},
  {x:293529.89,z:-519606.92,y:3.807,angle:354.81,art:5},
];
// Rajin bicycle parking. Slopes follow the packed ground along the
// local X and Z axes. Keep the terrain and adjacent road unmodified.
export const cycleLots=[
  {x:294468.36,z:-519771.56,y:20.531,angle:204.766,dx:-.01196,dz:.03337,covered:true,clear:[[0,0,42.3,9.16]]},
  {x:292117.22,z:-521687.22,y:17.486,angle:139.277,dx:-.00887,dz:-.0078,covered:false,clear:[[0,0,6,4.36]]},
];
// scripts/north/windbreaks.mjs, OSM tree rows next to fields.
const beltCells=new Set([
  -125053,-125052,-118916,-106610,-101532,-99382,-91175,-82986,-82985,-81962,-81961,-77958,
  -75864,-74840,-74760,-74759,-73768,-73736,-73735,-72715,-72714,-71748,-71747,-71691,
  -71690,-70724,-70723,-70668,-70667,-70666,-69643,-68756,-68755,-67732,-67731,-67659,
  -67658,-66635,-66634,-66574,-66573,-64590,-64547,-64546,-63523,-63522,-62541,-55348,
  -54324,-53296,-52336,-52335,-48152,-48151,-47127,-46105,-46103,-45081,-45080,-44133,
  -44111,-44082,-44057,-44056,-43109,-43058,-41010,-38955,-38924,-38923,-37931,-37900,
  -37899,-36876,-27702,-26678,-22697,-15495,-3217,-3216,-3150,-3149,-2126,-2125,
  -67,1980,1981,13158,13159,13165,13166,14182,14183,15271,16243,16244,
  16245,16330,16331,18346,18347,19370,19371,20342,20343,21363,21366,21367,
  22378,22384,22387,22388,22403,23386,23387,23402,23408,23409,23410,24410,
  24411,24425,24426,24427,25449,25450,25452,25453,25468,26452,26464,26476,
  26477,28509,33662,59330,60354,61212,62322,62323,63346,63347,73577,73578,
  108341,109365,113396,120601,120605,124670,131794,132874,133896,133898,134922,137973,
  140015,140016,140018,140019,140021,140035,140036,141039,141040,148219,149243,151276,
  152300,158440,159466
]);

// Generated from the final packed seats by scripts/north/park-seats.mjs.
export const seatCells=new Set([
  -15532357,-14549304,-14483786,-14352704,-14352703,-14287168,-14221644,
  -14221635,-14221633,-14156101,-14090563,-14090562,-13959498,-13959497,
  -13893962,-13893961,-13893959,-13500751,-13369679,-5111898,-4915290,
  -4718687,15531092,38403056,38468592,
]);

// Exclude inferred KR layouts (including automatically filled forecourts).
// A Seoul trip can keep using the same prop generators and their caches.
const localProps = new Set(['apt-blocks','apt-grounds','apt-lots','apt-night','block-yards',
  'school-yards','school-yards-clock','rooftop-signs','corner-stores','terminal-bays',
  'hanok-roofs','hanok-lanes','metal-roofs','giwa-ridges','roof-life','shop-fronts',
  'town-fronts','roof-clutter','wall-units','window-rails','house-roof-ends','rural-stops','market-arcades','ktx-forecourts','station-fronts','station-skins','church-lights-neon']);

// Squares where estimated houses (scripts/north/infill.py) outnumber the mapped
// ones stay plain: no potted plants and no window parts, which nobody recorded.
const yardProps = new Set(['alley-pots']);
export function mostlyGuessed(dv, slot) {
  let o = dv.getUint32(4+slot*4,true), guessed = 0;
  if (dv.getUint32(8+slot*4,true) < o+2) return false;
  const n = dv.getUint16(o,true); o += 2;
  for (let i=0;i<n;i++) {
    const corners = dv.getUint8(o) & 15;
    if (corners && dv.getUint8(o+3)) guessed++;
    o += corners ? 4+corners*4 : 10;
  }
  return guessed*2 > n;
}

async function inflate(stream) {
  return new Response(stream.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
}
// A file that its reader alone holds and has finished with leaves memory now. Otherwise it waits for the browser's next big clean up,
// and on a phone a flight over the capital runs out of memory first (tests/flight-waste.mjs counts these as `file`).
export const emptied = buf => { if (buf instanceof ArrayBuffer && buf.byteLength) buf.transfer?.(0); };
// Text files are read once: the parsed value keeps nothing of the bytes.
export function json(buf) {
  const value = JSON.parse(td.decode(buf));
  emptied(buf);
  return value;
}

// Each plane stores one of the 13 vertex bytes as unsigned differences.
// Uint8Array assignment preserves wraparound, including signed positions.
export function unpackDetail(planes) {
  if (!planes.length || planes.length % 39) throw Error('Invalid KP detail length');
  const vertices=new Uint8Array(planes.length);
  for (let byte=0, i=0;byte<13;byte++) {
    let value=0;
    for (let j=byte;j<vertices.length;j+=13) vertices[j]=value+=planes[i++];
  }
  return vertices;
}

// The streetcar archive uses the same delta planes as detail meshes,
// following a plain model directory. Each request owns its decoded bytes.
export function unpackCars(buffer) {
  const offset=4+new DataView(buffer).getUint32(0,true);
  const vertices=new Uint8Array(buffer,offset);
  vertices.set(unpackDetail(vertices));
  return buffer;
}

// Add the detailed pack to a normal one as a third level, `fine`, next to
// near and far. Without it the renderers stay on the normal cars.
export function withDetail(decode, fine) {
  if(!fine)return decode;
  return (T,cars)=>{
    const base=decode(T,cars),close=decode(T,fine),own=new Set(),directory=new Map();
    for(const [key,p] of base.directory){
      const q=close.directory.get(key);
      own.add(q.near);
      directory.set(key,{...p,fine:q.near,fineMotion:q.motion});
    }
    return {directory,geo:entry=>(own.has(entry)?close:base).geo(entry)};
  };
}

function cache(read, cap) {
  const memo = new Map();
  return key => {
    let p = memo.get(key);
    if (p) memo.delete(key);
    else p = read(key).catch(e => { if (memo.get(key) === p) memo.delete(key); throw e; });
    memo.set(key, p);
    if (memo.size > cap) memo.delete(memo.keys().next().value);
    return p;
  };
}

function surface(buf) {
  const data = new DataView(buf);
  if (data.getUint32(0, true) !== 0x3149504b) throw Error('Invalid KPI1');
  const x0 = data.getInt32(4, true), z0 = data.getInt32(8, true);
  const nx = data.getUint16(12, true), nz = data.getUint16(14, true), n = nx * nz;
  const h = new Int16Array(buf, 16, n), lc = new Uint8Array(buf, 16 + 2*n, n);
  const owned = new Uint8Array(buf, 16 + 3*n, n*4);
  const province = new Uint8Array(buf, 16 + 7*n, n*64);
  const at = (x, z, values, mult) => {
    const i = floor((x-x0)*mult/2000), j = floor((z-z0)*mult/2000);
    return i < 0 || j < 0 || i >= nx*mult || j >= nz*mult ? 0 : values[j*nx*mult + i];
  };
  const terrainAt = (tx, tz) => !!at(tx*T, tz*T, owned, 2);
  const codeAt = (x, z) => at(x, z, province, 8);
  function merge(ov) {
    const { cell } = ov, di = (ov.x0-x0)/cell, dj = (ov.z0-z0)/cell;
    const dx = di + ov.nx, dz = dj + ov.nz, heights = new Float32Array(dx*dz);
    const cover = new Uint8Array(dx*dz).fill(3);
    for (let j = 0; j < ov.nz; j++) {
      const q = (j+dj)*dx + di;
      heights.set(ov.heights.subarray(j*ov.nx, (j+1)*ov.nx), q);
      cover.set(ov.cover.subarray(j*ov.nx, (j+1)*ov.nx), q);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0+i*cell, z = z0+j*cell, q = j*dx+i, k = j*nx+i;
      if (codeAt(x, z) || (cover[q] === 3 && terrainAt(x/T, z/T))) {
        heights[q] = h[k] * .1;
        cover[q] = lc[k];
      }
    }
    return { ...ov, x0, z0, nx: dx, nz: dz, heights, cover };
  }
  return { codeAt, terrainAt, merge };
}

// Wire pages store record headers in byte planes, followed by the first
// point of each path and its signed steps. Only restore the 500 m slots
// requested by the chunk reader. Warming a district just builds its index.
export function vectorSlots(buf, buildings) {
  const src=new DataView(buf), magic=src.getUint32(0,true);
  const raw=buildings?0x42524b53:0x52524b53; // SKRB, SKRR
  if(magic===raw) {
    const legacy={dv:src,u8:new Uint8Array(buf)};
    return ()=>legacy;
  }
  if(magic!==(buildings?0x3242504b:0x3252504b))throw Error('Invalid KP vector type');
  const head=buildings?4:6, size=src.getUint32(4,true), count=src.getUint32(8,true);
  const fields=12+1024*2, anchor=fields+head*count, steps=anchor+4*count;
  if(size<4104 || size>buf.byteLength+4104 || steps>buf.byteLength || (buf.byteLength-steps)%4)
    throw Error('Invalid KP vector planes');
  const bytes=new Uint8Array(buf), high=(buf.byteLength-steps)/2;
  const out=new Uint8Array(size), dv=new DataView(out.buffer), result={u8:out,dv};
  dv.setUint32(0,raw,true);
  const records=new Uint32Array(1024), deltas=new Uint32Array(1024);
  let k=0, at=4104, d=0;
  for(let slot=0;slot<1024;slot++) {
    dv.setUint32(4+slot*4,at,true);
    const n=src.getUint16(12+slot*2,true);
    if(!n)continue;
    records[slot]=k;
    deltas[slot]=d;
    at+=2+n*head;
    if(k+n>count)throw Error('Invalid KP cell count');
    for(let j=0;j<n;j++,k++){
      const len=buildings ? bytes[fields+k]&15 :
        bytes[fields+4*count+k] | bytes[fields+5*count+k]<<8;
      if(len<(buildings?3:2))throw Error('Invalid KP point count');
      d+=2*(len-1);
      at+=4*len;
    }
  }
  if(k!==count || d!==high || at!==size)throw Error('Incomplete KP vector tile');
  dv.setUint32(4100,at,true);
  return slot=>{
    const n=src.getUint16(12+slot*2,true);
    let at=dv.getUint32(4+slot*4,true);
    if(!n || dv.getUint16(at,true))return result;
    let k=records[slot],d=deltas[slot];
    dv.setUint16(at,n,true);
    at+=2;
    for(let j=0;j<n;j++,k++){
      for(let b=0;b<head;b++)out[at+b]=bytes[fields+b*count+k];
      const len=buildings ? out[at]&15 : dv.getUint16(at+4,true);
      at+=head;
      const a=anchor+2*k;
      let x=bytes[a] | bytes[a+2*count]<<8, z=bytes[a+1] | bytes[a+2*count+1]<<8;
      dv.setUint16(at,x,true);dv.setUint16(at+2,z,true);
      at+=4;
      let dx=0,dz=0;
      for(let i=1;i<len;i++,d+=2){
        const u=bytes[steps+d] | bytes[steps+d+high]<<8;
        const v=bytes[steps+d+1] | bytes[steps+d+high+1]<<8;
        x+=(u>>>1)^-(u&1);
        z+=(v>>>1)^-(v&1);
        // The fourth corner of a quadrilateral uses the opposite edge
        // as its predictor. Writes wrap at 16 bits for either format.
        if(buildings && len===4) {
          if(i===1){dx=(u>>>1)^-(u&1);dz=(v>>>1)^-(v&1);}
          if(i===3){x-=dx;z-=dz;}
        }
        dv.setUint16(at,x,true);dv.setUint16(at+2,z,true);
        at+=4;
      }
    }
    return result;
  };
}

// The folded sign keeps small differences in one byte on the wire.
export function unpackField(buf) {
  const dv = new DataView(buf);
  const tag = dv.getUint32(0, true), folded = tag===0x3254504b;
  if (!folded && tag !== 0x3154504b) throw Error('Invalid KP terrain');
  const cell = dv.getUint16(4, true), res = dv.getUint16(6, true), n = M/cell+1;
  const m = M/res+1;
  if(!Number.isInteger(n) || !Number.isInteger(m) || 8+2*n*n+m*m !== buf.byteLength)
    throw Error('Invalid KP terrain size');
  const u8 = new Uint8Array(buf, 8), values = new Int16Array(n*n);
  for (let j = 0, k = 0; j < n; j++) {
    let delta = 0;
    for (let i = 0; i < n; i++, k++) {
      const v = u8[k] | u8[k+n*n] << 8;
      delta += folded ? (v >>> 1) ^ -(v & 1) : v << 16 >> 16;
      values[k] = delta + (j ? values[k-n] : 0);
    }
  }
  return { cell, res, n, values, cover: u8.subarray(2*n*n) };
}

// Same 10 m world grid in every halo. Inland water is a separate reflective surface.
// Ocean cells use the game's sea plane. Never lift a wet bank above adjacent dry land.
function inland(x0, z0, n, h, cover, wet) {
  let lo = Infinity, hi = -Infinity;
  const pos = [], idx = [], refs = new Int32Array(h.length);
  function vertex(k) {
    if (refs[k]) return refs[k]-1;
    let y = wet[k];
    if (!y) {
      let v = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) v = Math.max(v, wet[k+j*n+i]);
      y = Math.min(h[k]-.12, v);
    }
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
    refs[k] = pos.length/3+1;
    pos.push(x0 + k%n*10, y, z0 + floor(k/n)*10);
    return refs[k]-1;
  }
  for (let j = 2; j < n-3; j++) for (let i = 2; i < n-3; i++) {
    const q = j*n+i;
    if (!(wet[q] || wet[q+1] || wet[q+n] || wet[q+n+1])) continue;
    const a = vertex(q), b = vertex(q+1), c = vertex(q+n), d = vertex(q+n+1);
    idx.push(a, c, b, b, c, d);
  }
  emptied(refs.buffer); // a working list of this call
  if (!idx.length) return null;
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx),
    bs: [x0+520, (lo+hi)/2, z0+520, Math.hypot(500, 500, (hi-lo)/2)] };
}

// Busy forecourts are cut in two by roads. On a fresh daytime visit, use
// one of the walkers already in the budget on a nearby verified path.
// Never move a live walker or add people to a quiet scene.
function firstPasser(chains,E,rand) {
  let best,score=Infinity;
  for(const ch of chains) {
    if(ch.courtY==null || Math.abs(ch.x-E.px)>28+ch.l || Math.abs(ch.z-E.pz)>28+ch.l)continue;
    const t=ch.l*(.24+.52*rand());
    let a=1;
    while(ch.u[a]<t)a++;
    const j=a*2,f=(t-ch.u[a-1])/(ch.u[a]-ch.u[a-1]);
    const x=ch.p[j-2]+(ch.p[j]-ch.p[j-2])*f,z=ch.p[j-1]+(ch.p[j+1]-ch.p[j-1])*f;
    const r=Math.hypot(x-E.px,z-E.pz);
    if(r<8 || r>26)continue;
    const w=Math.abs(15-r)+(E.seen?.(x,z,ch.courtY)?0:12);
    if(w<score){best={ch,t};score=w;}
  }
  return best;
}

// On promenades a far walker can change direction between sparse updates.
// Spread the correction across the intervening frames and bound the
// lateral catch-up on tight corners. Speeds are visual estimates in m/s.
function strideGain(dt,frames,speed,dx,dz){
  const k=Math.min(1,dt*frames*7)/frames;
  const limit=Math.max(1.92,speed+.38)*dt;
  const d2=dx*dx+dz*dz;
  return k*k*d2>limit*limit?limit/Math.sqrt(d2):k;
}

// A few modelled approaches have no sidewalk graph. Anchor their footpaths
// to the same local frame as the actual plaza, including its rotation.
// The anonymous crowd uses arc lengths and links at matching endpoints.
function plazaNet(site) {
  const yaw=site.angle*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
  const ends=new Map();
  // The trusses leave room for single-file traffic beside the rail.
  const width=site.key==='taedongSpan'?.36:.59;
  const chs=site.walks.map(line=>{
    const p=[],u=[0];
    let l=0;
    for(let i=0;i<line.length;i+=2) {
      const x=line[i],z=line[i+1];
      p.push(site.x+c*x-s*z,site.z+s*x+c*z);
      if(i)u.push(l+=Math.hypot(x-line[i-2],z-line[i-1]));
    }
    const x=(p[0]+p.at(-2))/2,z=(p[1]+p.at(-1))/2;
    const ch={p,u,l,x,z,tx:floor(x/C),tz:floor(z/C),c:4,v:1.3,plaza:true,kp:true,strideGain,groundDelay:.075,
      _wr:width,_wl:width,n0:[],n1:[]};
    if(site.key==='station'||site.key==='square')ch.courtY=site.y;
    for(const e of [0,1]){
      const id=e?line.slice(-2).join():line.slice(0,2).join();
      if(!ends.has(id))ends.set(id,[]);
      const links=ends.get(id);
      for(const [other,j] of links) {
        ch[e?'n1':'n0'].push([other,j,false]);
        other[j?'n1':'n0'].push([ch,e,false]);
      }
      links.push([ch,e]);
    }
    return ch;
  });
  return {site:site.key,chs,_pzOk:1};
}
// The DEM cannot resolve individual terraces or temple courts. Apply the
// documented absolute levels in order, on the same 10 m grid on both sides
// of every seam. An optional slope follows the long approach to a bridge.
// The positions are relative to the local metre grid named on the map.
// Remove trees in the OSM runs without grading the soil or removing
// lights, roadside props or trees elsewhere on the mountain.
function runEdges(pistes){
  const sections=new Map();
  if(!pistes)return sections;
  const {x,z,ways}=pistes;
  for(const w of ways){
    const r=w[2]+2;
    for(let k=3;k+3<w.length;k+=2){
      const a=w[k]+x,b=w[k+1]+z,u=w[k+2]+x,v=w[k+3]+z;
      const dx=u-a,dz=v-b,den=dx*dx+dz*dz;
      if(!den)continue;
      const line={a,b,dx,dz,den,r2:r*r};
      for(let i=floor((Math.min(a,u)-r)/T);i<=floor((Math.max(a,u)+r)/T);i++)
        for(let j=floor((Math.min(b,v)-r)/T);j<=floor((Math.max(b,v)+r)/T);j++){
          const key=keyOf(i,j);
          if(!sections.has(key))sections.set(key,[]);
          sections.get(key).push(line);
        }
    }
  }
  return sections;
}
function onRun(near,x,z){
  for(const {a,b,dx,dz,den,r2} of near){
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/den));
    if((a+t*dx-x)**2+(b+t*dz-z)**2<=r2)return true;
  }
  return false;
}

// Only replace the automatic lamp rows. Shelters share the ordinary
// prop blocker and the packed road and pavement stay in place.
let lampRows;
export function onsongRow(x,z){
  if(x<265370||x>270200||z< -598410||z> -597450)return false;
  lampRows??=runEdges({x:266000,z:-598000,ways:[
    [0,0,12,-597,-230,-508,-200,62,-10,-48,265,-83,342],
    [0,0,12,-42,267,27,285,484,388,649,409],
    [0,0,11,533,394,1284,494,1360,489,1522,440,2920,8,3481,-167,3798,-266,4157,-374]
  ]});
  const near=lampRows.get(keyOf(floor(x/T),floor(z/T)));
  return !!near&&onRun(near,x,z);
}

// Inferred utility poles and hillside scrub do not belong on the tiled
// station forecourt. Leave mapped furniture, survey filters, road grades
// and trolley wires untouched. The traffic island is a separate grass way.
function stationCourt({x,z,h,rot,tr}) {
  const a=x+109432;
  // The utility-pole generator (tr is the transformer flag) also
  // proposes a cable right across the entrance and its colonnades.
  if(tr!=null && Math.abs(a+102)<77){
    const dx=x+109534.37,dz=z+159603.04;
    const depth=.873*dx-.487*dz,along=.487*dx+.873*dz;
    if(depth>10 && depth<38 && Math.abs(along)<81)return true;
  }
  if(a>49 || a< -56)return false;
  const b=z+159565.58;
  if(b>56 || b< -84)return false;
  const r2=(a+41.33)**2+(b+67.66)**2;
  // The inferred boulevard trees would intersect existing road lights
  // around the island. Retain the lights and the adjacent street trees.
  if(r2<12.77**2 || (r2<18**2 && h>0 && rot!=null))return true;
  const u=.883*a-.469*b,v=.469*a+.883*b;
  return u> -34 && u<24 && v> -54 && v<38;
}

// The old bus stand by Pyongsong market on a 2012 image.
// The three bays, the cart path and the water stand are estimates.
export const coachYard={x:-98089,z:-186455,y:49.35,angle:12.7,lat:39.247031771};

// Jongphyong. A photographed field shelter and roadside repair
// share this approximate location on the approach to the county town.
export const jongphyong={x:37101,z:-247696,y:8.01,angle:23.69,lat:39.799001127};

// Unbong. Two residential blocks and a green facade are
// approximate. Use the existing terrain on both sides of the road.
export const unbong={x:-129326,z:-186157,y:17.85,angle:-3.25,lat:39.244345877};

// Rotated surfaces are feathered into the unmodified hillside.
function siteGrades(sites) {
  sites.push(musanCentre);
  // The market replaces one estimated volume outside the landmark list.
  sites.push(musanMarket,kilju);
  sites.push(tungam);
  sites.push(insam);
  sites.push(kumgol);
  sites.push(chilbo);
  sites.push(kowon);
  sites.push(...fuelCourts);
  sites.push(unhung);
  sites.push(myongsasimni);
  sites.push(songgok);
  sites.push(munak);
  sites.push(tongchon);
  sites.push(raksan);
  sites.push(songo);
  sites.push(jongju);
  sites.push(restaurantRow);
  sites.push(phungdok);
  sites.push(pegae);
  sites.push(sasum);
  sites.push(changsonggak);
  sites.push(kumyaLane);
  sites.push(sunchonLane);
  sites.push(rajinHall);
  sites.push(chonsamLane);
  sites.push(rimhan);
  sites.push(onjong);
  sites.push(jangja);
  sites.push(hyoksin);
  sites.push(pujon);
  sites.push(ragwon);
  sites.push(pukan);
  sites.push(pasture);
  sites.push(jadeRow);
  const cells=new Map(),runs=runEdges(sites.find(p=>p.pistes)?.pistes);
  sites.push(eojeok);
  // The estimated lots at Unpha use the tree clearance index without
  // registering their individual homes on the map or grading the road.
  for(const p of [taechong,tanchonStation,sinanju,...sites])for(const [index,area] of [...(p.pads||[]),...(p.clear||[])].entries()){
    const [x,z,w,d,y,f=0,a=0,slope=0]=area;
    const ground=p.grassEstimated?.includes(index)?2:0;
    const yaw=p.angle*Math.PI/180,r=yaw+a*Math.PI/180;
    const cx=p.x+x*Math.cos(yaw)-z*Math.sin(yaw),cz=p.z+x*Math.sin(yaw)+z*Math.cos(yaw);
    const c=Math.cos(r),s=Math.sin(r),bw=w/2,bd=d/2;
    const rx=Math.abs(c)*bw+Math.abs(s)*bd+f,rz=Math.abs(s)*bw+Math.abs(c)*bd+f;
    const pad={cx,cz,c,s,bw,bd,y,f,rx,rz,slope,ground};
    for(let i=floor((cx-rx-20)/T);i<=floor((cx+rx+20)/T);i++)
      for(let j=floor((cz-rz-20)/T);j<=floor((cz+rz+20)/T);j++){
        const k=keyOf(i,j);
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(pad);
      }
  }
  const blocked=(x,z,margin=1.25)=>{
    const list=cells.get(keyOf(floor(x/T),floor(z/T)));
    if(!list)return false;
    for(const {cx,cz,c,s,bw,bd} of list) {
      const dx=x-cx,dz=z-cz;
      if(Math.abs(dx*c+dz*s)<=bw+margin && Math.abs(dz*c-dx*s)<=bd+margin)return true;
    }
    return false;
  };
  function grade(tx,tz,x0,z0,n,h,cover,wet){
    const list=cells.get(keyOf(tx,tz));
    if(!list)return;
    for(const {cx,cz,c,s,bw,bd,y,f,rx,rz,slope,ground} of list) {
      if(y==null)continue;
      const i0=Math.max(0,Math.ceil((cx-rx-x0)/10)),i1=Math.min(n-1,floor((cx+rx-x0)/10));
      const j0=Math.max(0,Math.ceil((cz-rz-z0)/10)),j1=Math.min(n-1,floor((cz+rz-z0)/10));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
        const dx=x0+10*i-cx,dz=z0+10*j-cz,k=j*n+i;
        const along=dx*c+dz*s;
        const dist=Math.hypot(Math.max(0,Math.abs(along)-bw),Math.max(0,Math.abs(dz*c-dx*s)-bd));
        if(dist>=f)continue;
        const t=dist/f;
        if(dist===0){cover[k]=ground;wet[k]=0;}
        else if(cover[k]===3)continue;
        const target=slope?y+slope*Math.max(-bw,Math.min(bw,along)):y;
        h[k]=target+(h[k]-target)*t*t*(3-2*t);
      }
    }
  }
  // A hedge or a lamp inferred for a through road must not stand inside
  // a pavilion, a flight of steps or a photo-documented open court.
  function clearTrees(built) {
    const id=keyOf(built.tx>>1,built.tz>>1),near=runs.get(id);
    if(!cells.has(id)&&!near)return;
    for(const key of ['trees0Mats','trees1Mats']){
      const a=built[key];
      if(!a)continue;
      let end=0;
      for(let i=0;i<a.length;i+=16){
        if(blocked(a[i+12],a[i+14],3.1)||near&&onRun(near,a[i+12],a[i+14]))continue;
        if(end!==i)a.copyWithin(end,i,i+16);
        end+=16;
      }
      if(end!==a.length)built[key]=end?a.subarray(0,end):null;
    }
  }
  const filterProps=items=>items?.filter(p=>!blocked(p.x,p.z) && !stationCourt(p));
  return {grade,blocked,clearTrees,filterProps};
}

export function terrainReader(tile, bank, grade) {
  return async function terrain(tx, tz) {
    const x0 = tx*T-20, z0 = tz*T-20, n = 105;
    const quay = tx>=-109 && tx<=-108 && tz>=-162 && tz<=-161;
    const gx = floor(x0/M), gz = floor(z0/M);
    const sx = floor((x0+1040)/M)-gx, sz = floor((z0+1040)/M)-gz;
    const tiles = [];
    for (let j = 0; j <= sz; j++) for (let i = 0; i <= sx; i++) tiles.push(tile(keyOf(gx+i, gz+j)));
    const grid = await Promise.all(tiles);
    const heights = new Float32Array(n*n), cover = new Uint8Array(n*n).fill(3), wet = new Float32Array(n*n);
    let anyWet = false;
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) {
      const x = x0+i*10, z = z0+j*10, a = floor(x/M), b = floor(z/M);
      const f = grid[(b-gz)*(sx+1)+(a-gx)];
      if (!f) continue;
      const u = x-a*M, v = z-b*M, w = f.n, s = f.res, y = f.values;
      const fx = u/f.cell, fz = v/f.cell, ix = floor(fx), iz = floor(fz), k = iz*w+ix;
      const dx = fx-ix, dz = fz-iz;
      const value = ((y[k]*(1-dx)+y[k+1]*dx)*(1-dz) + (y[k+w]*(1-dx)+y[k+w+1]*dx)*dz)*.5;
      const c = cover[q] = f.cover[Math.round(v/s)*(M/s+1)+Math.round(u/s)];
      if (c !== 3) {
        heights[q] = Math.max(1, value);
      } else if (value > .3) {
        // Use the low bank sample to avoid the DSM sloping onto a quay.
        const level = Math.min(y[k], y[k+1], y[k+w], y[k+w+1]) * .5;
        if (level > .3) {
          wet[q] = level;
          heights[q] = level - 1.1;
          anyWet = true;
        }
      }
    }
    if (quay) for (let j=0,k=0;j<n;j++) for(let i=0;i<n;i++,k++)
      bank.grade(x0+10*i,z0+10*j,heights,cover,wet,k);
    grade(tx,tz,x0,z0,n,heights,cover,wet);
    if(tx===102&&tz===-274){
      // The old shore extended up to 26 m beyond the face of the quay.
      // End the dry slope under its apron, inside this one tile. Use
      // the sea plane for the whole basin, including both mooring rows.
      const {x,z,angle}=phungo,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
      for(let j=0;j<n;j++){
        const dz=z0+10*j-z;
        if(dz< -16||dz>106)continue;
        for(let i=0;i<n;i++){
          const dx=x0+10*i-x,u=dx*c+dz*s,v=dz*c-dx*s;
          if(u< -22||u>91||v< -1||v>49)continue;
          const k=j*n+i;
          cover[k]=3;wet[k]=0;heights[k]=-.833;
        }
      }
    }
    if((tx===249||tx===250)&&tz===-468)beachReach(x0,z0,n,heights,cover,wet);
    if(tx===249 && tz===-468){
      const {lakebed}=await import('./north-chongjin-lakebed.js');
      lakebed(n,heights,cover,wet,chongjinLake);
      anyWet=true;
    }
    if(tx===-120&&tz===-67){
      farmReach(x0,z0,n,heights,cover,wet);
      anyWet=true;
    }
    // The 10 m grass mask leaves four square corners beyond the kerb
    // of way 411125629. The station model supplies the exact lawn edge.
    if(tx===-110 && tz===-160){
      for(const x of [-109480,-109470])for(const z of [-159640,-159630]){
        const i=(z-z0)/10*n+(x-x0)/10;
        if(cover[i]===2)cover[i]=0;
      }
    }
    const lake = anyWet || quay ? inland(x0, z0, n, heights, cover, wet) : null;
    // The water levels are only a working grid of this call: the lake mesh has its own numbers. Each caller owns `heights` and
    // `cover` of its answer and empties them itself when it keeps a copy (korea-stream.js buildTerrain).
    emptied(wet.buffer);
    return { heights, cover, lake };
  };
}

// Switch both the terrain and its provider in the same turn. Preserve the
// original grid and carry the visible clip masks across either transition.
export async function attachNorth(options, host) {
  const { scene, horizon, loadHeritage } = options;
  const kp = await loadNorth({ ...options,
    loadScenery: () => loadHeritage('pyongyang.js'),
    loadTransit: () => loadHeritage('north-transit.js'),
    loadStops: () => loadHeritage('north-stops.js')
  });
  function install(next) {
    const { southern, chC, chI, lakeC } = host;
    const base = next && southern ? next.merge(southern) : southern;
    const old = horizon(), rebuilt = host.buildHorizon(base);
    host.onWorldChange?.(kp);
    if (!next) kp.dispose();
    for (const cache of [chC, chI, lakeC]) for (const k of cache.keys()) {
      if ((cache === lakeC ? kp.terrainAt : kp.owns)(...k.split(',').map(Number))) cache.delete(k);
    }
    host.replace(next,base,rebuilt);
    if (!old) return;
    scene.remove(old.mesh);
    old.mesh.geometry.dispose();
    old.mat.dispose();
    for (const k of old.mT) {
      const tx = Math.round(k / 65536);
      host.setTileMasked(tx,k - tx * 65536,true);
    }
  }
  kp.leave = () => install(null);
  install(kp);
  return kp;
}

// The figure packs store index steps and millimetre steps on each
// axis. Restore once, before the renderer makes read-only views. The
// original version remains valid in a cache and for repeated visits.
export function restoreFigure(bytes){
  const d=new DataView(bytes);
  if(bytes.byteLength<4)throw Error('Missing northern figure data');
  const id=d.getUint32(0);
  if((id&255)===49)return bytes;
  function row(at,n,count){
    const ends=count+n*3;
    if(!n||!count||count%3||at+ends*2>bytes.byteLength)throw Error('Incomplete figure row');
    const a=new Uint16Array(bytes,at,ends);
    for(let i=1;i<count;i++)a[i]+=a[i-1];
    for(let i=count+3;i<ends;i++)a[i]+=a[i-3];
  }
  const u16=at=>d.getUint16(at,true);
  if(id===0x4b505332){ // KPS2, five passengers with three poses each
    let at=4;
    for(let i=0;i<5;i++){
      const n=u16(at),count=u16(at+2);
      row(at+4,n,count);
      at+=4+count*2+n*31+(n&1);
    }
    if(at!==bytes.byteLength)throw Error('Incomplete passenger data');
  }else if(id===0x4b505732)row(8,u16(4),u16(6)*3); // KPW2, wedding portrait
  else if(id===0x4b505432)row(12+u16(10)*4,u16(4),u16(6)); // KPT2, signal
  else if(id===0x4b504632)row(16+u16(12)*4,u16(4),u16(6)); // KPF2, anglers
  else if(id===0x4b504832)row(36+u16(10)*4,u16(4),u16(6)); // KPH2, station forecourt
  else throw Error('Unknown northern figure layout');
  d.setUint8(3,49);
  return bytes;
}

// A fixed offline sky controls lights and reflections. Station clocks,
// passenger service and the daily schedule keep the simulation hour.
export function lightHour(preset=globalThis.__game?.env?.pinnedTod){
  switch(preset){
    case 'night':return 22;
    case 'sunset':return 18.25;
    case 'morning':return 8;
    case 'noon':return 12;
  }
}

// The south wing of Unjong Rest House, across the footway from its windows.
export function unjongPitch(site){
  const a=site.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [site.x+12.478*c-26.32*s,site.z+12.478*s+26.32*c];
}

export const districtName = p => p.pack ? 'KP '+p.pack : p.city || '평양';

// The browser shares live materials per provider. The offline cooker
// asks the same selector for the source file and the panel variant.
export function districtPaint(){
  const shared={};
  // Packs with the same drawn finishes can share diffuse and night maps.
  // Keep packs using a paired panel separate, regardless of arrival order.
  const palettes={
    culture:{file:'north-culture.js',plain:{},panel:{}},
    regional:{file:'north-regional.js',plain:{},panel:{}},
    sights:{file:'north-sights.js',plain:{},panel:{}},
    landscape:{file:'north-landscape.js',plain:{},panel:{}},
    cooperative:{file:'north-cooperative.js',plain:{},panel:{}},
    village:{file:'north-village.js',plain:{},panel:{}},
    sportvillage:{file:'north-sport-village.js',plain:{},panel:{}},
    chongchuneast:{file:'north-chongchun-east.js',plain:{},panel:{}},
    ophthalmic:{file:'north-ophthalmic.js',plain:{},panel:{}},
    maternity:{file:'north-maternity.js',plain:{},panel:{}},
    chongchuncourts:{file:'north-chongchun-courts.js',plain:{},panel:{}},
    sosanstadium:{file:'north-sosan-stadium.js',plain:{},panel:{}},
    hamhungquarter:{file:'north-hamhung-quarter.js',plain:{},panel:{}},
    goldLane:{file:'north-gold-lane.js',plain:{},panel:{}},
    riverIce:{file:'north-river-ice.js',plain:{},panel:{}},
    generalHospital:{file:'north-general-hospital.js',plain:{},panel:{}},
    hyesanStation:{file:'north-hyesan-station.js',plain:{},panel:{}},
    ryanggangRiver:{file:'north-ryanggang-river.js',plain:{},panel:{}},
    hyesanSquare:{file:'north-hyesan-square.js',plain:{},panel:{}},
    songdowonShore:{file:'north-songdowon-shore.js',plain:{},panel:{}},
    songdowonAquarium:{file:'north-songdowon-aquarium.js',plain:{},panel:{}},
    songdowonField:{file:'north-songdowon-field.js',plain:{},panel:{}},
    songdowonHall:{file:'north-songdowon-hall.js',plain:{},panel:{}},
    rungnaPark:{file:'north-rungna-park.js',plain:{},panel:{}},
    rungnaWater:{file:'north-rungna-water.js',plain:{},panel:{}},
    jangchonwon:{file:'north-jangchonwon.js',plain:{},panel:{}},
    chongjinWalk:{file:'north-chongjin-walk.js',plain:{},panel:{}},
    inpungwon:{file:'north-inpungwon.js',plain:{},panel:{}},
    daesongStore:{file:'north-daesong-store.js',plain:{},panel:{}},
    yokjonStore:{file:'north-yokjon-store.js',plain:{},panel:{}},
    hwasongHomes:{file:'north-hwasong-homes.js',plain:{},panel:{}},
    hwasonggak:{file:'north-hwasonggak.js',plain:{},panel:{}},
    rajinSquare:{file:'north-rajin-square.js',plain:{},panel:{}},
    chongchun:{file:'north-chongchun.js',plain:{},panel:{}},
    farmhomes:{file:'north-farmhomes.js',plain:{},panel:{}},
    changjon:{file:'north-changjon.js',plain:{},panel:{}},
    aviation:{file:'north-aviation.js',plain:{},panel:{}},
    frontier:{file:'north-frontier.js',plain:{},panel:{}},
    outings:{file:'north-outings.js',plain:{},panel:{}},
    grounds:{file:'north-grounds.js',plain:{},panel:{}},
    relics:{file:'north-relics.js',plain:{},panel:{}},
    places:{file:'north-places.js',plain:{},panel:{}},
    monuments:{file:'north-monuments.js',plain:{},panel:{}},
    masikryong:{file:'north-masikryong.js',plain:{},panel:{}},
    masikSki:{file:'north-masik-ski.js',plain:{},panel:{}},
    sinuijuSquare:{file:'north-sinuiju-square.js',plain:{},panel:{}},
    courts:{file:'north-courts.js',plain:{},panel:{}},
    eastbank:{file:'north-fountains.js',plain:{},panel:{}},
    pothong:{file:'north-pothong.js',plain:{},panel:{}},
    treasures:{file:'north-treasures.js',plain:{},panel:{}},
    antiquities:{file:'north-antiquities.js',plain:{},panel:{}},
    tongsin:{file:'north-tongsin.js',plain:{},panel:{}},
    legacy:{file:'north-legacy.js',plain:{},panel:{}},
    legacyEast:{file:'north-legacyEast.js',plain:{},panel:{}},
    keepsakes:{file:'north-keepsakes.js',plain:{},panel:{}},
    hillShrines:{file:'north-hillShrines.js',plain:{},panel:{}},
    river:{file:'north-river.js',plain:{},panel:{}},
    foyers:{file:'north-foyers.js',plain:{},panel:{}},
    courtyards:{file:'north-courtyards.js',plain:{},panel:{}},
    gorges:{file:'north-gorges.js',plain:{},panel:{}},
    bays:{file:'north-bays.js',plain:{},panel:{}},
    traditions:{file:'north-traditions.js',plain:{},panel:{}},
    streets:{file:'north-streets.js',plain:{},panel:{}},
    moran:{file:'north-moran.js',plain:{},panel:{}},
    archives:{file:'north-archives.js',plain:{},panel:{}},
    towns:{file:'north-towns.js',plain:{},panel:{}},
    stonework:{file:'north-stonework.js',plain:{},panel:{}},
    carvings:{file:'north-carvings.js',plain:{},panel:{}},
    civic:{file:'north-civic.js',plain:{},panel:{}},
    avenues:{file:'north-avenues.js',plain:{},panel:{}},
    valleys:{file:'north-valleys.js',plain:{},panel:{}},
    traces:{file:'north-traces.js',plain:{},panel:{}},
    crafts:{file:'north-crafts.js',plain:{},panel:{}},
    galleries:{file:'north-galleries.js',plain:{},panel:{}},
    headlands:{file:'north-headlands.js',plain:{},panel:{}},
    riverside:{file:'north-riverside.js',plain:{},panel:{}},
  };
  return d=>{
    const palette=palettes[d.sites[0]?.finish];
    const station=d.sites.find(s=>['station','kwaksan','goeup','sinuiju'].includes(s.key));
    const panel=station || d.sites.some(s=>s.key==='pyArena'||s.key==='kumsusan'||s.key==='tokwonAcademy'||s.key==='hungnamRail'||
      s.key==='hamhungRail'||s.key==='rajinRail'||
      s.key==='jongjuStation'||s.key==='unjonStation'||s.key==='chongjinStation'||
      s.key==='aprilHall'||s.key==='tongsin');
    const finish=d.pack ? palette?.file||'heritage.js'
      : d.sites.some(p=>p.key==='walkway')?'north-wonsan.js':null;
    return {panel,station:station?.name.slice(0,-1),finish,shared:d.pack && (palette ? (panel?palette.panel:palette.plain) : shared)};
  };
}

export async function loadNorth({ toXZ, scene, sampleTri, loadScenery, loadTransit, loadStops, loadHeritage, land, ...overview }) {
  // These files ship in the site build, including when the older KR chunks have an R2 origin.
  const controller = new AbortController(), { signal } = controller;
  const get = async (name,cancel=signal) => {
    const response = await fetch('north/' + name + '.bin', { signal:cancel });
    if (!response.ok) throw Error('North tile ' + response.status);
    return response;
  };
  const file = async (name,cancel) => {
    const r = await get(name,cancel);
    return inflate(r.body || new Blob([await r.arrayBuffer()]).stream());
  };
  // Medium graphics and above also load the detailed models of the same cars.
  const detail = (name,cancel) => {
    const g=globalThis.__game,q=g?.env?.quality;
    return q&&q!=='low'&&!g.mobile?.lowSpecActive?file(name+'-detail',cancel):null;
  };
  const [meta, surf] = await Promise.all([file('atlas').then(json), file('surface').then(surface)]);
  const kinds = ['t', 'r', 'rw', 'm'], cells = new Map();
  for (const row of meta.pages) {
    for (let i = 1, offset = 0; i < row.length; i += 4) {
      const key = kinds[row[i]]+'_'+keyOf(row[i+1], row[i+2]);
      cells.set(key, [row[0], offset, row[i+3]]);
      offset = row[i+3];
    }
  }
  const cart=cartRoads(file),verge=cartVerge(loadHeritage,scene,signal);
  const page = cache(async name => (await get('p_'+name)).blob(), 12);
  const fetchTile = async (kind, key) => {
    const ref = cells.get(kind+'_'+key);
    if (!ref) return null;
    const [name, a, b] = ref;
    return inflate((await page(name)).slice(a, b).stream());
  };
  const terrainField = cache(async k => {
    const buf = await fetchTile('t', k);
    return buf && unpackField(buf);
  }, 8);
  const relief = scene && overview.horizon && land.createRelief({ scene, field: terrainField, surf, water, ...overview });
  const vectors = cache(async k => {
    const buf = await fetchTile(k[0], k.slice(2));
    if (!buf) return null;
    return vectorSlots(buf,k[0]==='m');
  }, 16);
  const at = (lat, lon) => {
    const [x, z] = toXZ(lat, lon);
    return { x, z, lat, lon, countryCode: 'KP' };
  };
  const plain = new Set();
  const shopCells = new Set((meta.fronts || []).map(([tx,tz])=>tx*65536+tz));
  const regions = meta.cities.map(([sigungu, en, a, o]) => ({ ...at(a, o), sido: '북한', sigungu, en }));
  const sites = meta.sites.map(p => ({ ...p, ...at(p.lat, p.lon), near:p.key==='rungrado'?1400:p.near||870 }));
  const bank = land.embankment(sites.find(p=>p.key==='square'),sites.find(p=>p.key==='juche'));
  // The coarse water mask reaches onto the west approach of Hamhung
  // bridge w170477817. Support the four mapped lanes up to the abutment.
  // The estimated bank grade follows the dry road at either end.
  const hamhungBank={x:46929.45,z:-259534.61,angle:-35.55,
    pads:[[-32.7,0,47,31,9.96,12,0,0.009]]};
  // Keep the other abutment and the sharp change of crossfall on the
  // Seomun approach on the same interpolated surface for both axles.
  const seomunBank={x:47861.4,z:-260048,angle:-28.58,pads:[[0,0,48,32,10.37,15,0,.044]]};
  const eastBend={x:48800,z:-260620,angle:-48,pads:[[0,0,10,16,11.56,15]]};
  const kiosks=kioskSites.map(p=>({...p,clear:[[0,.19,4.28,3.28]]}));
  const {grade,blocked,clearTrees,filterProps}=siteGrades([...sites,foodStreet,hwado,majon,hamhungBank,seomunBank,eastBend,gyenam,chongjinBeach,chongjinLake,chongbongWalk,ryonphoGardens,manpoHomes,bipaPier,phungo,shoreYards,rajinLanding,haeanGate,taebong,migok,sindo,...kiosks,...cycleLots]);
  // Index only explicitly authored platforms and treads. The same four
  // points drive both floor contact and collision, even after rotation.
  const treads = new Map();
  // A rotated, centimetre-quantized rectangle can straddle a cell by
  // less than a centimetre. Index the full accepted edge, including
  // the far corner of the Songdowon island landing.
  const edge=.023;
  const cell=(x,z)=>floor(x/16)*65536+floor(z/16);
  // A curved drive has trapezoidal sections. Evaluate its two rendered
  // triangles using the same diagonal, even at the inside of a bend.
  function rampFloor({pts,top},rise){
    const [x,z,a,b,u,v,c,d]=pts;
    function half(x,z,a,b,c,d,h,change){
      const ax=a-x,az=b-z,bx=c-x,bz=d-z,det=ax*bz-bx*az;
      if(Math.abs(det)<.0001)throw Error('Degenerate ramp');
      return (px,pz)=>{
        const dx=px-x,dz=pz-z,s=(dx*bz-bx*dz)/det,t=(ax*dz-az*dx)/det;
        if(s>=-.00001 && t>=-.00001 && s+t<=1.00001)return h+t*change;
      };
    }
    const left=half(x,z,a,b,c,d,top-Math.max(0,rise),rise);
    const right=half(u,v,c,d,a,b,top+Math.min(0,rise),-rise);
    return (px,pz)=>left(px,pz)??right(px,pz);
  }
  function registerTread(b,owner,rise) {
    const [x,z,a,c,,,d,e] = b.pts;
    const w=Math.hypot(a-x,c-z),h=Math.hypot(d-x,e-z);
    // Derive both axes from the long edge. Quantizing the short edge of a
    // narrow 300 m deck to centimetres would displace its far end.
    const ux=w>=h?(a-x)/w:(e-z)/h, uz=w>=h?(c-z)/w:(x-d)/h;
    const t={owner,x,z,ux,uz,vx:-uz,vz:ux,w,h,top:b.top};
    if(rise!=null)t.floor=rampFloor(b,rise);
    indexTread(b,t);
  }
  function indexTread(b,t){
    for(let i=floor((b.x0-edge)/16);i<=floor((b.x1+edge)/16);i++)
      for(let j=floor((b.z0-edge)/16);j<=floor((b.z1+edge)/16);j++) {
        const k=i*65536+j;
        if(!treads.has(k))treads.set(k,[]);
        treads.get(k).push(t);
      }
  }
  function releaseTreads(owner){
    for(const [k,list] of treads){
      if(!list.some(t=>t.owner===owner))continue;
      const rest=list.filter(t=>t.owner!==owner);
      if(rest.length)treads.set(k,rest);
      else treads.delete(k);
    }
  }
  function footing(x,z) {
    const list=treads.get(cell(x,z));
    if(!list)return;
    let height;
    for(const t of list) {
      if(t.floor){
        const h=t.floor(x,z);
        if(h!=null && !(height>=h))height=h;
        continue;
      }
      const u=(x-t.x)*t.ux+(z-t.z)*t.uz, v=(x-t.x)*t.vx+(z-t.z)*t.vz;
      if(u>=-edge && v>=-edge && u<=t.w+edge && v<=t.h+edge && !(height>=t.top)) height=t.top;
    }
    return height;
  }
  const pier = land.shoreDeck(sites);
  const bridge = nearSpan([...sites,kilju]);
  const crossing = sites.find(p=>p.key==='friendship');
  const truss = crossing && { x:crossing.x, z:crossing.z, y:crossing.y,
    c:Math.cos(crossing.angle*Math.PI/180), s:Math.sin(crossing.angle*Math.PI/180) };
  const places = meta.places.map(([name, en, a, o, kind]) => ({ ...at(a, o), name, en, kind, sub: '북한' }))
    .concat(sites.map(p => ({ ...p, sub: '북한 '+(p.city || '평양시'), kind: 'l' })));
  const detect = (x, z) => {
    const code = surf.codeAt(x, z);
    if (!code) return null;
    let sigungu = meta.provinces[code] || '', bd = 12000, nearPlace = null, nearDistM = 18000;
    for (const r of regions) {
      const d = Math.hypot(x-r.x, z-r.z);
      if (d < bd && surf.codeAt(r.x, r.z) === code) { bd = d; sigungu = r.sigungu; }
    }
    for (const p of places) {
      const d = Math.hypot(x-p.x, z-p.z);
      if (d < nearDistM) { nearDistM = d; nearPlace = p; }
    }
    return { sido: '북한', sigungu, countryCode: 'KP', label: ('북한 '+sigungu).trim(), nearPlace, nearDistM };
  };
  // Street-level arrivals use a clear approach on a mapped road. Flight and raw coordinate links
  // keep the requested point. The original mapped position is also used for the map and distance.
  const approaches = {
    square: [39.019318,125.754338,283,-.075], study: [39.020088917,125.750531858,280.842,-0.19],
    ryugyong: [39.0334316,125.7348511,314.3,-.395], juche: [39.01656272,125.76162174,49.967,-.54],
    arch: [39.04376238,125.75366852,337.828,-0.246], rungrado: [39.04837366,125.7731204,53,-.152],
    station: [39.0054224,125.7374688,238.18,-0.198], koryo: [39.00931126,125.7385188,248.648,-0.292],
    yanggakdo: [38.99716148,125.75111878,13.726,-0.311], theatre: [39.00974116,125.75042362,187.203,-0.127],
    tv: [39.04802,125.757786,20.9,-.34],
    science: [38.98868918, 125.71424885, 267.103, -0.246], atom: [38.988822, 125.71101623, 5.272, -0.284],
    jangchon: [38.98696237,125.843229234,311.113,-0.109],
    cropView: [37.964247917, 126.478055137, -29.8211, 0.02887],
    schoolGate: [38.902299083, 125.48266821, 19.2766, 0.126],
    sinhung: [39.913941691, 127.527108259, 280.2105878, -0.158],
    jangsusan: [39.247631555, 125.859314877, 186.7671004, -0.214],
    eojeok: [40.220800812, 124.52930958, -37.4533855, -0.104],
    washingStones: [40.669643113,129.195826417,103.69491,.171],
    kilju: [40.982308402, 129.323346032, 63.2854998, -0.074],
    tiledLane: [40.674896449,129.180665718,167.01824,.067],
    musanCentre: [42.228897363, 129.214781679, 31.81493565, -0.117],
    chongjinLake: [41.781728235,129.803685313,229.481,-.013],
    chongjinBeach: [41.778657303,129.807562452,103.56,-0.112],
    haejuHotel: [38.041500256, 125.707663832, -71.0584, -0.203],
    taebong: [38.042164328, 125.702649755, 14.22, -0.124],
    sinanju: [39.601679578, 125.604427882, 275.1908507, -0.149],
    wonsanPumps: [39.139393168, 127.382172495, 111.9185, -0.1],
    munmyongPumps: [38.531009145, 125.739045751, 303.7425, -0.084],
    fishSoup: [39.909248467, 127.538968476, 132.5973, -0.025],
    haeanGate: [42.244025588, 130.301780519, 174.94, -0.135],
    jadeRow: [42.251290228, 130.300043733, 150.0399838, -0.064],
    shoreLane: [42.201138892, 130.313498937, 114.5234, 0.006],
    taehongdan: [42.013111778, 128.851095417, 190.0442089, 0.126],
    sindo: [39.822610382, 124.227694084, 30.0785776, 0.16],
    posangLane: [41.07267841, 126.126272587, -40.1157, 0.218],
    paddyLane: [37.796273941, 126.643340125, 69.6214, -0.102],
    foodStreet: [42.430171155, 129.760392561, 130.0757206, -0.048],
    pasture: [38.582678697, 127.356202942, -120.7714422, -0.053],
    pukan: [37.97501858, 126.551803309, -14.3239535, -0.049],
    ragwon: [39.8926379, 127.820318748, -50.042451, -0.031],
    pujon: [40.523818456, 127.675060166, -5.2046269, 0.107],
    hyoksin: [39.048725967, 125.740175997, 114.8926887, 0.179],
    sokhyon: [40.930193521, 126.609152066, -45.0045, 0.045],
    jangja: [40.967553853, 126.588806959, 3.5788597, -0.16],
    onjong: [39.204682109, 126.820686933, 13.9786164, 0.094],
    tungam: [37.727244211, 125.354176249, 72.9695415, -0.064],
    insam: [37.991462866, 126.571756721, 54.2909156, -0.067],
    kumgol: [40.929248477, 128.816184489, 43.3747879, 0.082],
    chilbo: [41.033278029, 129.717024394, -70.4673402, 0.08],
    kowon: [39.440580322, 127.246035226, -59.5456764, 0.026],
    unhung: [39.353835704, 125.851841782, -84.3470068, 0.026],
    myongsasimni: [39.152794136, 127.483925282, -98.2267524, 0.068],
    songgok: [38.417190395, 124.96981362, 44.5856145, -0.079],
    sabong: [41.75924044, 129.739042067, 178.524469, -0.029],
    munak: [41.210739149, 126.312237054, 44.5217444, -0.099],
    hwangju: [38.7021808, 125.77274076, -54.157328, -0.104],
    tongchon: [38.954053712, 127.890905768, 89.7498063, -0.24],
    raksan: [42.123937584, 130.187073614, 56.4, -0.107],
    pochonStreet: [41.520011304, 128.300241879, -74.58039, 0.017],
    songo: [38.359414033, 125.526672511, -44.8137, -0.039],
    jongju: [39.689082639, 125.208152992, 83.1605, -0.126],
    restaurantRow: [39.010826849, 125.737485988, 236.9891, -0.083],
    phungdok: [39.365481752, 125.900579095, 287.9545, -0.052],
    pegae: [41.80333643, 128.307090613, 258.245, -0.03],
    taechon: [39.917024946, 125.495838978, -15.100758, -0.047],
    sasum: [39.772860131, 126.373952026, 69.325984, -0.034],
    changsonggak: [40.450917098, 125.215364509, 157.849858, -0.05],
    kumyaLane: [39.548100631, 127.21743303, 65.65864, -0.095],
    sunchonLane: [39.440678802, 125.963094611, 22.740105, -0.045],
    rajinHall: [42.251689075, 130.314501101, 60.455, -0.181],
    chonsamLane: [39.067535584, 127.48790571, 99.441, 0.037],
    rimhanLane: [37.805698019, 126.637876091, -4.627, -0.102],
    manpoVillage: [41.110280446, 126.194694294, 150.2, -0.113],
    tanchonStation: [40.454127845, 128.905305779, 47.4892629, -0.211],
    rajinLanding: [42.19929712, 130.310624805, 318.8309, -0.012],
    majon: [39.829297706, 127.681713216, 296.370347, -0.153],
    phungo: [40.032248624, 128.14140425, 52.8918592, -0.119],
    bipaPier: [42.301702275, 130.394202967, 100.4749, -0.027],
    chongsanStore: [38.928084859, 125.504320656, 346.255293, -0.14],
    musuStore: [40.097586969, 124.388224918, 255.009394, -0.143],
    musanMarket: [42.228293136, 129.223450078, 30.3684595, -0.093],
    hadanQuay: [40.12660157, 124.404510987, 89.346751, -0.251],
    hwado: [38.8149149, 125.214762867, 31.069129, -0.048],
    wihwaFarm: [40.130152295, 124.419823307, 112.065398, 0.033],
    chongbong: [41.799690387, 128.319593499, 99.2, -0.201],
    ryonphoVillage: [39.801930904, 127.530554985, 128.519, -.094],
    taechong: [38.435540373, 125.793451873, 327.6617555, 0.038],
    ryongrimBank: [40.541155006, 126.64998826, 85.818004, -0.234],
    kangbukLane: [38.065812472, 126.405565861, 22.220608, -0.076],
    innHuichon: [40.191996761, 126.243425667, 344.1310993, -0.24],
    namyang: [42.945947237, 129.853646445, 332.2588997, 0.068],
    songhak: [42.388055734, 129.509577848, 31.4667, 0.046],
    jungphyongVillage: [41.564182311, 129.615972765, 215.12, 0.123],
    jungphyong: [41.553774708, 129.633210193, 163.232, 0.016],
    ryonpho: [39.793062768, 127.524497378, 346.864, 0.016],
    sangumRice: [39.143354776, 127.604720511, 215.70823, 0.11423],
    subuRice: [39.760388242, 124.739877863, 166.49278, 0.18366],
    samjigang: [38.416858408, 125.684989613, 42.14608316, 0.122],
    migok: [38.487188303,125.737943464,270.218,-0.052],
    kosan: [38.867371766,127.456157078,63.158,-0.092],
    coachYard: [39.246987791, 125.866213583, 67.7534, -0.031],
    jongphyong: [39.798955822, 127.398494881, 157.4325, -0.286],
    unbong: [39.244164766, 125.512327621, -3.25, -0.084],
    gyenam: [38.166645141,125.625618024,143.23,-.048],
    chimchon: [38.608068713,125.723330355,134.22,-0.062],
    unha: [38.991605757,125.726913222,46.5,-0.334], island:[38.99195279,125.74522766,257.682,-0.137],
    ryomyong: [39.05913456,125.76137367,311.766,-0.3284], park: [39.04405713,125.75575394,92.467,-0.189],
    river: [39.01903403,125.7561247,103.162,-0.102],
    launch: [39.01450304,125.7548688,58.237,0.2647],
    kwaksan: [39.6846435,125.0792739,3.4,-.128],
    goeup: [39.6070951,125.3080657,68.4,-.096],
    friendship: [40.11184377,124.397123,312.56,-0.0601],
    walkway: [39.1754139,127.4294073,73,-.04],
    wonsan: [39.1722413,127.4344845,37.6,-.045],
  };
  // A city search and its start pin share a walkable, street-facing position.
  const cityViews = new Map(Object.entries({
    평양:'square',개성:'namdae',원산:'walkway',신의주:'friendship',
    문천:'munchon',해주:'puyong',강계:'inpung',남포:'namphoStation',
    함흥:'hgrand',청진:'pohangPlaza',라선:'rajinHotel',혜산:'gwaegung',
    사리원:'folkstreet',회령:'hoeryongStation',송림:'songstad',삼지연:'samjiyonHotel',
    만포:'manpoRail',정주:'jongjuStation',구성:'kuju',안주:'paeksang',
    평성:'pyongsong',덕천:'tokchonStreet',김책:'songjinStation',
    순천:'sunchon',희천:'huichon',단천:'tanchon',개천:'kaechon',신포:'sinpho',
  }));
  function view(name, x, z) {
    const p = sites.find(s => s.name === name && Math.hypot(x-s.x, z-s.z) < 12);
    if (!p && !surf.codeAt(x, z)) return;
    const city = cityViews.get(name?.replace(/^북한 |시$/g,''));
    const k = name==='백두산' ? 'janggunPeak' : city ? city
      : name === '대동강' || p?.key === 'ship' ? 'river'
      : name === '려명거리' || p?.key.startsWith('ryomyong') ? 'ryomyong'
      : name === '미래과학자거리' ? 'unha'
      : name === '평성 버스 주차장 (위치 추정)' ? 'coachYard'
      : name === '정평군 밭머리 원두막 (위치 추정)' ? 'jongphyong'
      : name === '평원군 운봉리 김장마당 (위치 추정)' ? 'unbong'
      : name === '계남리 물가놀이터' ? 'gyenam'
      : name === '장천리 농장마을' ? 'jangchon'
      : name === '개성 서쪽 강냉이 건조마당 (위치 추정)' ? 'cropView'
      : name === '청산리 남서쪽 학교' ? 'schoolGate'
      : name === '함흥 신흥관' ? 'sinhung'
      : name === '평성 장수산려관' ? 'jangsusan'
      : name === '의주군 어적도 살림집 (위치 추정)' ? 'eojeok'
      : name === '김책역 북쪽 빨래터' ? 'washingStones'
      : name === '길주읍 북쪽 개울다리 (위치 추정)' ? 'kilju'
      : name === '김책시장 북쪽 기와골목' ? 'tiledLane'
      : name === '무산군 종합봉사소 (위치 추정)' ? 'musanCentre'
      : name === '청진청년공원 호수' ? 'chongjinLake'
      : name === '청진해수욕장' ? 'chongjinBeach'
      : name === '대홍단 감자밭' ? 'taehongdan'
      : name === '신도군 비단섬 갈대밭 (위치 추정)' ? 'sindo'
      : name === '만포 포상 농로' ? 'posangLane'
      : name === '개풍군 논길 (위치 추정)' ? 'paddyLane'
      : name === '회령 음식점거리' ? 'foodStreet'
      : name === '세포등판 목장 (위치 추정)' ? 'pasture'
      : name === '개성 북안동 기와골목' ? 'pukan'
      : name === '락원군 어촌문화주택지구' ? 'ragwon'
      : name === '부전고원 배추밭길 (위치 추정)' ? 'pujon'
      : name === '평양 혁신역 출근길' ? 'hyoksin'
      : name === '강계 석현 무궤도전차 종점' ? 'sokhyon'
      : name === '강계 장자강 선착장 (위치 추정)' ? 'jangja'
      : name === '양덕 온정리 붉은지붕길 (위치 추정)' ? 'onjong'
      : name === '강령군 등암리 은정차밭 (위치 추정)' ? 'tungam'
      : name === '개성 고려박물관 옆 인삼밭' ? 'insam'
      : name === '단천시 금골1동 비탈길 (위치 추정)' ? 'kumgol'
      : name === '해칠보 민박마을 (위치 추정)' ? 'chilbo'
      : name === '고원읍 고원상점거리 (위치 추정)' ? 'kowon'
      : name === '평성 운흥리 평안남도양묘장 (위치 추정)' ? 'unhung'
      : name === '원산 명사십리역' ? 'myongsasimni'
      : name === '과일군 송곡리 과수원' ? 'songgok'
      : name === '청진 사봉 전차정류장' ? 'sabong'
      : name === '만포 문악동 농로' ? 'munak'
      : name === '황주 양봉장 (위치 추정)' ? 'hwangju'
      : name === '통천 종합상점' ? 'tongchon'
      : name === '락산 바닷마을' ? 'raksan'
      : name === '보천보 옛거리 (위치 추정)' ? 'pochonStreet'
      : name === '신천군 송오리 탈곡마당 (위치 추정)' ? 'songo'
      : name === '정주청년체육관' ? 'jongju'
      : name === '창광음식점거리' ? 'restaurantRow'
      : name === '순천 풍덕리 살림집 (위치 추정)' ? 'phungdok'
      : name === '삼지연 베개봉스키장' ? 'pegae'
      : name === '태천읍 중심거리' ? 'taechon'
      : name === '덕천 사슴골분교 (위치 추정)' ? 'sasum'
      : name === '창성각 앞골목 (위치 추정)' ? 'changsonggak'
      : name === '금야읍 강냉이밭길 (위치 추정)' ? 'kumyaLane'
      : name === '순천 련포동 기와골목 (위치 추정)' ? 'sunchonLane'
      : name === '라선시 라진시장' ? 'rajinHall'
      : name === '안변군 천삼리 감나무길 (위치 추정)' ? 'chonsamLane'
      : name === '개성 림한리 살림집' ? 'rimhanLane'
      : name === '만포 강변마을' ? 'manpoVillage'
      : name === '해주려관' ? 'haejuHotel'
      : name === '해주 태봉각' ? 'taebong'
      : name === '신안주청년역' ? 'sinanju'
      : name === '라진 해안공원' ? 'haeanGate'
      : name === '라진 청록색 상가 (위치 추정)' ? 'jadeRow'
      : name === '라진 어촌길' ? 'shoreLane'
      : name === '단천청년역' ? 'tanchonStation'
      : name === '라진 바닷가 부두' ? 'rajinLanding'
      : name === '함흥 마전해수욕장' ? 'majon'
      : name === '신포시 바다가양식사업소' ? 'phungo'
      : name === '비파 유람선 선착장' ? 'bipaPier'
      : name === '청산리 청산상점' ? 'chongsanStore'
      : name === '신의주 무수식료상점' ? 'musuStore'
      : name === '무산시장' ? 'musanMarket'
      : name === '신의주 위화도 하단동 상가' ? 'hadanQuay'
      : name === '광량만염전' ? 'hwado'
      : name === '신의주 위화도 온실농장' ? 'wihwaFarm'
      : name === '삼지연 청봉거리' ? 'chongbong'
      : name === '련포 농장마을' ? 'ryonphoVillage'
      : name === '은파군 대청리 살림집' ? 'taechong'
      : name === '룡림읍 장자강 살림집 (위치 추정)' ? 'ryongrimBank'
      : name === '금천군 강북리 붉은지붕길 (위치 추정)' ? 'kangbukLane'
      : name === '희천려관' ? 'innHuichon'
      : name === '원산 연유판매소 (외관 추정)' ? 'wonsanPumps'
      : name === '사리원 문명 연유판매소' ? 'munmyongPumps'
      : name === '함흥 생선국집과 배추 수레 (위치 추정)' ? 'fishSoup'
      : name === '온성 남양농장' ? 'namyang'
      : name === '송학리 농촌마을' ? 'songhak'
      : name === '중평 농장마을' ? 'jungphyongVillage'
      : name === '중평남새온실농장' ? 'jungphyong'
      : name === '련포온실농장' ? 'ryonpho'
      : name === '안변 상음리 부근 논길' ? 'sangumRice'
      : name === '철산 수부리 부근 논길' ? 'subuRice'
      : name === '재령 삼지강농장 논판양어 (위치 추정)' ? 'samjigang'
      : name === '미곡농장' ? 'migok'
      : name === '고산과수종합농장' ? 'kosan'
      : name === '침촌리 철길건널목' ? 'chimchon' : p?.key;
    const entry = p?.view || approaches[k] || sites.find(s=>s.key===k)?.view;
    if (!entry) return;
    const [lat,lon,heading,pitch] = entry;
    return [...toXZ(lat,lon), -heading*Math.PI/180, pitch];
  }
  const districts = new Map();
  for (const p of sites) {
    const name = districtName(p);
    if (!districts.has(name)) districts.set(name, { name, pack:p.pack, sites: [], detail:new Map() });
    const district=districts.get(name);
    district.sites.push(p);
    // Bring in a replacement before the former 500 m skyline tile
    // would become visible. Detail still has its own short range.
    if(p.horizon)district.reach=Math.max(district.reach||0,p.horizon+250);
  }
  // Keep the low-detail model and its walkable surfaces available during
  // every transition. An early turn back usually reuses the same vertices.
  // The models of a district that has its own pack are decoded from a file read for that visit. Once the district is disposed nobody
  // draws from it again: a return reads the file anew.
  function leaveCity(d) {
    d.city?.dispose();
    d.city=null;
    emptied(d.own);
    d.own=null;
  }
  function releaseDetail(d) {
    for(const job of d.detail.values()){
      job.controller?.abort();
      // As in approach(): the district and its shapes are gone, and the list that served this file is cleared below
      emptied(job.data?.buffer);
    }
    d.detail.clear();
  }
  function approach(d,x,z,details) {
    for(const p of d.sites) {
      // Older atlases have interleaved vertices. A new index name also
      // lets an older tab keep drawing the district silhouette safely.
      const hash=(meta.detailPlanes || meta.detail)?.[p.key];
      if(!hash)continue;
      let job=d.detail.get(hash);
      if((p.x-x)**2+(p.z-z)**2>(p.near+(job?575:225))**2){
        job?.controller?.abort();
        d.detail.delete(hash);
        // The fine model file of a place left behind (about 1 MB each): shapes copy from it when they are made and keep nothing of it
        job?.data?.buffer.transfer?.(0);
        continue;
      }
      if(!job) {
        job={controller:new AbortController()};
        d.detail.set(hash,job);
        job.task=file('detail/'+hash,job.controller.signal).then(buf=>{
          if(d.detail.get(hash)!==job)return emptied(buf); // the place was left while its file came in
          job.data=new DataView(meta.detailPlanes ? unpackDetail(new Uint8Array(buf)).buffer : buf);
          if(meta.detailPlanes)buf.transfer?.(0); // the packed planes are unpacked: nobody reads them again
          job.controller=null;
        }).catch(e=>{
          if(d.detail.get(hash)!==job)return;
          d.detail.delete(hash);
          if(!signal.aborted)console.warn(e);
        });
      }
      if(!job.data)details?.push(job.task);
    }
  }
  let river, panel;
  function stationArt() {
    // A small, static pair of original paintings. No panels on unrelated
    // civic buildings or on a station without a photographic reference.
    if (!globalThis.createImageBitmap) return;
    return panel ||= fetch('north/station-art.webp', { signal })
      .then(r => { if (!r.ok) throw Error('Station panel '+r.status); return r.blob(); })
      .then(b => createImageBitmap(b))
      .catch(e => { if (!signal.aborted) console.warn(e); panel = null; });
  }
  const modelData = cache(file, 2);
  // Winter Sentinel-2 observations show the main Taedong channel remaining
  // open even with snow on the banks. Keep weather, time and wave inputs live.
  function water(tx, tz, mat) {
    const dx = (tx+.5)*T-regions[0].x, dz = (tz+.5)*T-regions[0].z;
    if (Math.abs(dx)>12000 || Math.abs(dz)>15000) return;
    if (!river) {
      river = mat.clone();
      const ice = { get value() {
        const month = new Date(Date.now()+9*3600000).getUTCMonth();
        return mat.uniforms.uIce.value * (month === 0 ? .43 : month === 1 ? .32 : .15);
      } };
      river.uniforms = { ...mat.uniforms, uIce: ice };
    }
    return river;
  }
  const courts=sites.filter(s=>s.walks?.length).map(p=>{
    // A viewpoint can sit across the district from the main doorway.
    // Keep the complete 200 m crowd radius and its 25 m retirement band
    // around the outermost path, even when leaving the landmark behind.
    let reach=315**2;
    for(const line of p.walks)for(let j=0;j<line.length;j+=2)
      reach=Math.max(reach,line[j]**2+line[j+1]**2);
    return {p,district:districts.get(districtName(p)),range2:(Math.sqrt(reach)+225)**2};
  });
  const paintFor=districtPaint();
  let lastX=Infinity,lastZ=Infinity;
  const capitalAt=(x,z)=>meta.provinces[surf.codeAt(x,z)]==='평양시';
  const stopCells=new Set(meta.stopCells);
  let shelters,stopJob;
  function inRange(cells,x,z) {
    const cell=floor(x/C)*65536+floor(z/C);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(cells.has(cell+i*65536+j))return true;
    return false;
  }
  // Only loaded KP tiles with greenhouse film carry cover positions.
  // A flight past an empty field needs no material or draw call.
  let film,filmJob,nearby,scanAt=0,retryFilm=0,scanX=Infinity,scanZ=Infinity;
  function clearFilm(){
    nearby=null;
    film?.dispose();
    film=null;
  }
  let corn,cornJob,rails,retryCorn=0;
  function clearCorn(){
    rails=null;
    corn?.dispose();
    corn=null;
  }
  function hang(rows,x,y,z,now,read,game,low){
    const wx=game?.weather?.mode;
    if(!rows||wx==='rain'||wx==='snow'||wx==='storm')return clearCorn();
    const range=low?31:58,limit=low?2:5;
    const dist=r=>(r.x-x)**2+(r.z-z)**2+(r.y-(y??r.y))**2;
    rows=rows.filter(r=>dist(r)<range*range);
    if(!rows.length)return clearCorn();
    rows.sort((a,b)=>dist(a)-dist(b));
    // Use the same latitude and height rule as the local trees.
    const season=typeof read==='function'?read(Date.now(),37.5665-z/110950,rows[0].y-3):read;
    if(season?.k!=='autumn')return clearCorn();
    rails=rows.slice(0,limit);
    if(corn)return corn.show(rails);
    if(cornJob||!game?.THREE||now<retryCorn)return;
    cornJob=loadHeritage('north-corn-strings.js').then(({ears})=>{
      if(!rails||signal.aborted)return;
      corn=ears(game.THREE,scene,5);
      corn.show(rails);
    }).catch(e=>{
      clearCorn();
      retryCorn=performance.now()+12000;
      if(!signal.aborted)console.warn('KP maize under the eaves',e);
    }).finally(()=>{cornJob=null;});
  }
  function covers({x,y,z},collider,read) {
    if (!scene || !loadHeritage || !collider?.byChunk || signal.aborted) return;
    const now=performance.now();
    if ((x-scanX)**2+(z-scanZ)**2<12**2 && now<scanAt) return;
    scanX=x; scanZ=z; scanAt=now+575;
    if (!surf.codeAt(x,z)){ clearCorn();return clearFilm(); }
    let drying;
    const game=globalThis.__game, low=game?.mobile?.lowSpecActive;
    const radius=low ? 66 : 116, limit=low ? 12 : 36;
    const a=floor(x/C), b=floor(z/C), rows=[];
    for (let i=a-1;i<=a+1;i++) for (let j=b-1;j<=b+1;j++) {
      const list=collider.byChunk.get(i+','+j);
      if(list?.cornRails)(drying ||= []).push(...list.cornRails);
      if (!list?.covers) continue;
      for (const cover of list.covers) {
        const row=list[cover.index];
        const d=Math.max(row.x0-x,0,x-row.x1)**2+Math.max(row.z0-z,0,z-row.z1)**2+Math.max(0,(y??0)-row.top)**2;
        if (d<radius*radius) rows.push({row,cover,d});
      }
    }
    hang(drying,x,y,z,now,read,game,low);
    if (!rows.length) return clearFilm();
    if (rows.length>limit) rows.sort((l,r)=>l.d-r.d).length=limit;
    nearby={rows,radius};
    if (film) return film.show(nearby);
    if (filmJob || !game?.THREE || now<retryFilm) return;
    filmJob=loadHeritage('north-film.js').then(({bindings})=>{
      if (!nearby || signal.aborted) return;
      film=bindings(game.THREE,scene);
      film.show(nearby);
    }).catch(e=>{
      retryFilm=performance.now()+12000;
      if (!signal.aborted) console.warn('KP greenhouse film',e);
    }).finally(()=>{filmJob=null;});
  }

  let fieldEdge,fieldJob,makeEdge,retryEdge=0,nextEdge=0,edgeX,edgeZ,lastFieldX,lastFieldZ;
  function leaveEdge(){
    fieldEdge?.dispose();
    fieldEdge=null;
  }
  function atFieldBoundary(x,z,r){
    return !surf.codeAt(x,z)||capitalAt(x,z)||blocked(x,z,r);
  }
  // A drive through the fields. Reuse the streamed road polylines.
  // No extra map request, no page of flowers kept after leaving.
  function visitFields({x,y,z},loaded,collider,season){
    if(!scene||!loadHeritage||signal.aborted)return;
    if(!loaded?.get||!collider?.roadReady)return leaveEdge();
    const now=performance.now();
    if(now<nextEdge&&(x-edgeX)**2+(z-edgeZ)**2<9**2)return;
    nextEdge=now+825;edgeX=x;edgeZ=z;
    const game=globalThis.__game;
    if(!game?.coverAt||!game.heightAt||!game.THREE||!surf.codeAt(x,z)||capitalAt(x,z))return leaveEdge();
    const ground=game.heightAt(x,z);
    if(!Number.isFinite(ground)||Math.abs((y??ground)-ground)>21)return leaveEdge();
    let farm=false;
    for(let i=-1;i<=1&&!farm;i++)for(let j=-1;j<=1;j++){
      if(game.coverAt(x+22*i,z+22*j)===11){farm=true;break;}
    }
    if(!farm)return leaveEdge();
    // Calling kindAt before the grid is ready forces an entire road
    // tile to build synchronously. Recheck after the normal warm pass.
    if(!collider.roadReady(x,z,60)){
      nextEdge=now+240;
      if((x-lastFieldX)**2+(z-lastFieldZ)**2>24**2)leaveEdge();
      return;
    }
    const ways=[];
    for(let i=floor((x-64)/C);i<=floor((x+64)/C);i++)
      for(let j=floor((z-64)/C);j<=floor((z+64)/C);j++){
        const tile=loaded.get(i+','+j);
        if(tile?.lod==='near'&&tile.rs?.length)ways.push(tile.rs);
      }
    if(!ways.length)return leaveEdge();
    const k=typeof season==='function'?season(Date.now(),37.5665-z/110950,ground)?.k:season?.k;
    const bloom=(k==='summer'||k==='autumn')&&game.weather?.mode!=='snow';
    if(makeEdge){
      lastFieldX=x;lastFieldZ=z;
      fieldEdge??=makeEdge(game.THREE,scene);
      return fieldEdge.visit({x,z,ways,collider,blocked:atFieldBoundary,bloom,game});
    }
    if(fieldJob||now<retryEdge)return;
    fieldJob=loadHeritage('north-field-edges.js').then(({edges})=>{
      // Re-read the player's position, the available roads and snow
      // next frame instead of planting from a stale camera sample.
      if(signal.aborted)return;
      makeEdge=edges;nextEdge=0;
    }).catch(e=>{
      leaveEdge();
      retryEdge=performance.now()+12000;
      if(!signal.aborted)console.warn('KP field edges',e);
    }).finally(()=>{fieldJob=null;});
  }

  // The three station parks span 360 m along the railway. Keep their
  // trunks in the walking collider until the farthest one is out of reach.
  let square,squareJob;
  // The centre can sit just beyond the current cell. Test a small
  // window across the seam, once per 32 m step, before requesting art.
  let courtWalls,wallTicket,wallAgain=0,wallX,wallZ,nearWallRun=false;
  function releaseStreetWalls(){
    wallTicket?.abort();
    wallTicket=null;
    courtWalls?.dispose();
    courtWalls=null;
  }
  function wallsNearby(i,j){
    for(let a=floor((i-6)/8);a<=floor((i+6)/8);a++)
      for(let b=floor((j-6)/8);b<=floor((j+6)/8);b++)
        if(courtWallCells.has(a*8192+b))return true;
    return false;
  }
  function frontWalls(pos,collider){
    if(!scene||!loadHeritage||signal.aborted||!collider?.addExtra)return;
    const i=floor(pos.x/32),j=floor(pos.z/32);
    if(i!==wallX||j!==wallZ){
      wallX=i;wallZ=j;nearWallRun=wallsNearby(i,j);
      if(!nearWallRun)releaseStreetWalls();
    }
    if(!nearWallRun)return;
    if(courtWalls)return courtWalls.update(pos,collider);
    if(wallTicket){
      wallTicket.at={pos,collider};
      return;
    }
    const T=globalThis.__game?.THREE;
    if(!T||Date.now()<wallAgain)return;
    const job=wallTicket=new AbortController();
    job.at={pos,collider};
    Promise.all([loadHeritage('north-court-walls.js'),file('street-walls',job.signal)])
      .then(([m,buf])=>{
        if(job!==wallTicket||job.signal.aborted||signal.aborted)return;
        const a=job.at;
        courtWalls=m.boundaryWalls({T,scene,buf,blocked});
        courtWalls.update(a.pos,a.collider);
      }).catch(e=>{
        if(job!==wallTicket||job.signal.aborted)return;
        job.abort();
        courtWalls?.dispose();
        courtWalls=null;
        wallAgain=Date.now()+15000;
        console.warn('KP walls',e);
      }).finally(()=>{if(job===wallTicket)wallTicket=null;});
  }


  function releaseSquare(){
    squareJob?.abort();
    squareJob=null;
    if(square)releaseTreads(square);
    square?.dispose();
    square=null;
  }
  function stationGardens(x,z,collider){
    if(!loadHeritage || signal.aborted)return;
    const d2=(x+109432)**2+(z+159570)**2;
    if(d2>420**2)return releaseSquare();
    if(square || d2>335**2)return;
    if(squareJob)return squareJob.task;
    const job=squareJob=new AbortController();
    job.task=Promise.all([loadHeritage('north-gardens.js'),file('station-gardens',job.signal)])
      .then(async ([m,buf])=>{
        if(job.signal.aborted || job!==squareJob)return;
        const park=await m.createScenery({T:globalThis.__game.THREE,scene,collider,
          data:json(buf),signal:job.signal});
        if(job.signal.aborted || job!==squareJob)return park?.dispose();
        square=park;
        indexTread(square.surface,{owner:square,floor:square.surface.floor});
      }).catch(error=>{
        if(!job.signal.aborted)console.warn('KP station gardens',error);
      }).finally(()=>{if(job===squareJob)squareJob=null;});
    return job.task;
  }

  // A 2 km mask keeps the row file out of cities and unvisited fields.
  // The closer test in north-windbreaks.js controls the meshes and trunks.
  let belts,beltJob,beltRetry=0;
  function releaseBelts(){
    beltJob?.abort();
    beltJob=null;
    belts?.dispose();
    belts=null;
  }
  function fieldEdges(pos,collider,season){
    if(!scene||!loadHeritage||signal.aborted||!collider?.addExtra)return;
    const k=floor(pos.x/2000)*1024+floor(pos.z/2000);
    if(!beltCells.has(k)){
      if(belts||beltJob)releaseBelts();
      return;
    }
    if(belts)return belts.update(pos,collider,season);
    if(beltJob){
      beltJob.at={pos,collider,season};
      return;
    }
    const T=globalThis.__game?.THREE;
    if(!T||Date.now()<beltRetry)return;
    const job=beltJob=new AbortController();
    job.at={pos,collider,season};
    Promise.all([loadHeritage('north-windbreaks.js'),file('windbreaks',job.signal)])
      .then(([m,buf])=>{
        if(job!==beltJob||job.signal.aborted||signal.aborted)return;
        const a=job.at;
        belts=m.createRows({T,scene,buf,blocked});
        belts.update(a.pos,a.collider,a.season);
      }).catch(e=>{
        if(job!==beltJob||job.signal.aborted)return;
        belts?.dispose();
        belts=null;
        beltRetry=Date.now()+15000;
        console.warn('KP field trees',e);
      }).finally(()=>{if(job===beltJob)beltJob=null;});
  }

  const terrain=terrainReader(terrainField,bank,grade);
  // Reuse the normal 90 m scenery refresh,
  // including after a teleport that overtakes the first module request.
  function streetDisplays(points,name,range=270,margin=78) {
    let view,job,art,displayed=[];
    function release(){
      if(view?.surface)releaseTreads(view);
      view?.dispose();
      view=null;
      displayed=[];
    }
    function refresh(x,z,collider){
      if(!loadHeritage || signal.aborted)return;
      const next=points.filter(p=>(p.x-x)**2+(p.z-z)**2<(displayed.includes(p)?range+margin:range)**2);
      if(next.length===displayed.length && next.every((p,i)=>p===displayed[i]))return;
      release();
      if(!next.length)return;
      if(!art){
        return job ||= loadHeritage(name).then(m=>{
          art=m;
          return refresh(lastX,lastZ,collider);
        }).catch(error=>{
          if(!signal.aborted)console.warn(name,error);
        }).finally(()=>{job=null;});
      }
      view=art.createScenery({T:globalThis.__game.THREE,scene,collider,sites:next,terrain,sampleTri});
      displayed=next;
      if(view.surface){
        const tread={owner:view,floor:view.surface.floor};
        if(view.surface.zones)for(const b of view.surface.zones)indexTread(b,tread);
        else indexTread(view.surface,tread);
      }
      if(view.ready)return view.ready.catch(error=>{
        if(displayed===next)release();
        if(!signal.aborted)console.warn(name,error);
      });
    }
    return {refresh,release,get current(){return view;}};
  }
  const exitBoards=streetDisplays([kaesongExit],'north-kaesong-gantry.js',378,84);
  const farmBank=streetDisplays([gyenam],'north-gyenam.js',268);
  const intercity=streetDisplays([coachYard],'north-pyongsong-turn.js',235,58);
  const beanPatch=streetDisplays([jongphyong],'north-jongphyong-turn.js',275,62);
  const cabbageYard=streetDisplays([unbong],'north-unbong-court.js',294,66);
  const potatoField=streetDisplays([taehongdan],'north-taehongdan.js',214);
  const reeds=streetDisplays([sindo],'north-sindo.js',254);
  const wellViews=streetDisplays(wellCourts,'north-well-courts.js',96,32);
  const tidal=streetDisplays([jangdokBank],'north-foreshore-pools.js',162,49);
  const posang=streetDisplays([posangField],'north-posang.js',178);
  const cargoTruck=streetDisplays([manpoCargo],'north-manpo-yard.js',106,36);
  const manpo=streetDisplays([manpoHomes],'north-manpo.js',485);
  const vegetables=streetDisplays([kitchenGardens],'north-kitchen-gardens.js',192);
  const noodleGarden=streetDisplays([{x:48390.09,z:-260492.23}],'north-sinhung-street.js',244);
  const hotelCourt=streetDisplays([jangsusan],'north-jangsusan-yard.js',188);
  const riverHomes=streetDisplays([eojeok],'north-eojeok.js',834,98);
  const shallows=streetDisplays([washingStones],'north-kimchaek-river.js',325);
  const brook=streetDisplays([kilju],'north-kilju.js',391,71);
  const phones=streetDisplays([squareDesk],'north-square-telephones.js',112,18);
  const cottages=streetDisplays([tiledLane],'north-kimchaek-lane.js',228);
  const beach=streetDisplays([chongjinBeach],'north-beach.js',503);
  const track=streetDisplays([chongjinLake],'north-chongjin-track.js',475);
  const centre=streetDisplays([musanCentre],'north-musan-centre.js',426);
  const lakeGarden=streetDisplays([chongjinLake],'north-chongjin-lake.js',437);
  // The two Haeju walks are 413 m apart. Keep both release circles
  // disjoint. The hotel volume and its lit windows stay on the tile.
  const hotelSquare=streetDisplays([hotelSteps],'north-haeju-square.js',180,22);
  const hotelEntry=streetDisplays([hotelSteps],'north-haeju-steps.js',180,22);
  const oxLane=streetDisplays([paddyLane],'north-gaepung-lane.js',243,59);
  const piers=streetDisplays([hoeryongTurn],'north-hoeryong-walk-street.js',218,43);
  const diners=streetDisplays([foodStreet],'north-hoeryong-row.js',409,73);
  const grazing=streetDisplays([pasture],'north-sepho-pasture.js',395,76);
  const schoolLane=streetDisplays([namphoLane],'north-nampho-gate.js',125,49);
  const tileAlley=streetDisplays([pukan],'north-pukan-lane.js',227,47);
  const portHomes=streetDisplays([ragwon],'north-ragwon-bay.js',411,68);
  const hillFarms=streetDisplays([pujon],'north-pujon-farm.js',377,64);
  const hyoksinSquare=streetDisplays([hyoksin],'north-hyoksin-apron.js',286,64);
  const sokhyonStop=streetDisplays([sokhyon],'north-sokhyon-stand.js',148,42);
  const jangjaLanding=streetDisplays([jangja],'north-jangja-quay.js',314,71);
  const onjongLane=streetDisplays([onjong],'north-onjong-lane.js',343,76);
  const teaPlot=streetDisplays([tungam],'north-tungam-hill.js',343,76);
  const insamField=streetDisplays([insam],'north-insam-plot.js',343,76);
  const terracedHomes=streetDisplays([kumgol],'north-kumgol-slope.js',868,123);
  const chilboCourt=streetDisplays([chilbo],'north-chilbo-play.js',324,68);
  const chilboYards=streetDisplays([chilbo],'north-chilbo-village.js',934,102);
  const kowonCourt=streetDisplays([kowon],'north-kowon-activity.js',284,88);
  const countyWalk=streetDisplays([taechon],'north-taechon-street.js',313,57);
  const kowonShops=streetDisplays([kowon],'north-kowon-fronts.js',432,93);
  const pots={x:-99422.53552,z:-198319.24846,base:unhung};
  const stock=streetDisplays([pots],'north-unhung-stock.js',184,53);
  const unhungYard=streetDisplays([unhung],'north-unhung-nursery.js',596,72);
  const myongsasimniYard=streetDisplays([myongsasimni],'north-myongsasimni-concourse.js',465,76);
  const songgokYard=streetDisplays([songgok],'north-songgok-orchard.js',331,65);
  const maizeYard=streetDisplays([harvestYard],'north-kaesong-harvest.js',196,45);
  const schoolyard=streetDisplays([countrySchool],'north-schoolyard-gates.js',215,51);
  const chongjinYard=streetDisplays(sites.filter(p=>p.key==='chongjinStation'),
    'north-chongjin-forecourt.js',392,74);
  const sabongStop=streetDisplays([sabong],'north-sabong-stop.js',268,42);
  const munakYard=streetDisplays([munak],'north-munak-lane.js',248,43);
  const apiary=streetDisplays([hwangju],'north-hwangju-apiary.js',148,33);
  const tongchonYard=streetDisplays([tongchon],'north-tongchon-lane.js',207,34);
  const raksanYard=streetDisplays([raksan],'north-raksan-lane.js',246,41);
  const oldStreet=streetDisplays([pochon],'north-pochon-yard.js',243,57);
  const songoYard=streetDisplays([songo],'north-songo-yard.js',235,48);
  const kujuYard=streetDisplays(sites.filter(p=>p.key==='kuju'),'north-kuju-yard.js',195,52);
  const jongjuYard=streetDisplays([jongju],'north-jongju-yard.js',269,64);
  const restaurantRowYard=streetDisplays([restaurantRow],'north-changgwang-yard.js',328,52);
  const phungdokYard=streetDisplays([phungdok],'north-phungdok-yard.js',485,63);
  const pegaeCrest=streetDisplays([{x:116451,z:-470125,base:pegae}],'north-pegae-crest.js',276,58);
  const pegaeSlope=streetDisplays([pegaeHill],'north-pegae-descent.js',614,69);
  const pegaeLift=streetDisplays([pegaeHill],'north-pegae-yard.js',614,69);
  const sasumYard=streetDisplays([sasum],'north-sasum-lane.js',234,43);
  const changsonggakYard=streetDisplays([changsonggak],'north-changsonggak-lane.js',234,43);
  const kumyaCart=streetDisplays([kumyaLane],'north-kumya-lane.js',219,53);
  const sunchonHouses=streetDisplays([sunchonLane],'north-sunchon-lane.js',242,59);
  const martRoom=streetDisplays([rajinHall],'north-mart-room.js',214,55);
  const chonsamHouses=streetDisplays([chonsamLane],'north-chonsam-lane.js',225,57);
  const kangbukCourt=streetDisplays([kangbukLane],'north-kangbuk-court.js',348,78);
  const rimhanYards=streetDisplays([rimhanLane],'north-rimhan-courts.js',226,36);
  const bookWalk=streetDisplays([taebong],'north-reading-walk.js',180,22);
  const pavilion=streetDisplays([taebong],'north-taebong.js',180,22);
  const stationSquare=streetDisplays([sinanju],'north-sinanju-square.js',331);
  const clearings=streetDisplays([haeanPlay],'north-haean-play.js',139,39);
  const parkGate=streetDisplays([haeanGate],'north-haean.js',420);
  const shoreFences=streetDisplays([shoreYards],'north-rajin-yards.js',334);
  const practice=streetDisplays([practicePark],'north-onsong-park.js',192,47);
  const foreshore=streetDisplays([majon],'north-majon-beach.js',224);
  const concourse=streetDisplays([tanchonStation],'north-tanchon-platform.js',322);
  const inshore=streetDisplays([rajinLanding],'north-rajin-landing.js',265);
  const farmPier=streetDisplays([phungo],'north-sinpho.js',385);
  const jetty=streetDisplays([bipaPier],'north-bipa-pier.js',334);
  const cottagesAtUnpha=streetDisplays([taechong],'north-taechong.js',494);
  const pumps=streetDisplays(fuelCourts,'north-fuel-court.js',172,52);
  const broth=streetDisplays([fishSoup],'north-hamhung-turn.js',246,63);
  const jade=streetDisplays([jadeRow],'north-rajin-front.js',306,84);
  const portico=streetDisplays([{x:-64828.89,z:-291320.115}],'north-huichon-street.js',209);
  const threshing=streetDisplays([namyang],'north-namyang.js',234);
  const lattice=streetDisplays([songhak],'north-songhak-walls.js',454);
  const smallPlots=streetDisplays([ryonphoGardens],'north-ryonpho-gardens.js',254);
  const dryingCourt=streetDisplays([chongsanStore],'north-chongsan.js',209);
  const fuelYard=streetDisplays([musuStore],'north-musu-fuel.js',84,29);
  const porters=streetDisplays([musuStore],'north-musu.js',185);
  const marketRows=streetDisplays([musanMarket],'north-musan-stalls.js',203);
  const arcade=streetDisplays([hadanQuay],'north-hadan.js',355);
  const pans=streetDisplays([hwado],'north-hwado.js',440);
  const wihwa=streetDisplays([wihwaFarm],'north-wihwa.js',670);
  const onsong=streetDisplays([{x:267780,z:-597951}],'north-onsong.js',2950);
  const birches=streetDisplays([chongbongWalk],'north-chongbong.js',297);
  const pergola=streetDisplays([jungphyongGreen],'north-jungphyong-green.js',245);
  const tiller=streetDisplays([harrowSite],'north-paddy-road.js',151,38);
  const riceWorks=streetDisplays(ricePaths,'north-rice-fields.js',257,51);
  const paddyFish=streetDisplays([samjigang],'north-samjigang.js',248);
  const harvest=streetDisplays([migok],'north-migok.js',382);
  const orchard=streetDisplays([kosan],'north-kosan.js',232);
  const applePicker=streetDisplays([kosan],'north-apple-picker.js',99);
  const fields=streetDisplays([chimchon],'north-furrows.js',306);
  const gates=streetDisplays([chimchon],'north-chimchon.js',355);
  const pens=streetDisplays([stockyard],'north-yard.js',186);
  const folk=districts.get('KP sariwon');
  // Match the frame of the three shops, off to one side of the entrance.
  const counters=streetDisplays(folk?.sites.filter(p=>p.key==='folkstreet').map(p=>{
    const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return {x:p.x+43.28*c-57.85*s,z:p.z+43.28*s+57.85*c,
      y:p.y+.879,angle:p.angle+180-.193*180/Math.PI};
  })||[],'north-sariwon-street.js',162);
  const hotel=districts.get('KP folk');
  const guideBoard=streetDisplays(hotel?.sites.filter(p=>p.key==='folkhotel')||[],'north-hotel-guide.js',108);
  const guide=streetDisplays(museumPlan,'north-koryo-map.js',194);
  const fanDance=streetDisplays(sites.filter(p=>p.key==='ryanggangTheatre'),
    'north-hyesan-fans-square.js',179,55);
  const platformSites=sites.filter(p=>p.key==='hyesanStation');
  const handcarts=streetDisplays(platformSites,'north-hyesan-handcarts.js',96);
  const mail=streetDisplays(postBoxes,'north-postboxes.js',172);
  const stalls=streetDisplays(kiosks,'north-kiosks.js');
  const posters=streetDisplays(posterSites,'north-posters.js');
  const parking=streetDisplays(cycleLots,'north-cycle-parking.js');
  const repairs=streetDisplays(sites.filter(p=>p.key==='namphoStation'),'north-nampho-workbench.js',145);
  const drinks=streetDisplays(sites.filter(p=>p.key==='namphoStreet'),'north-nampho-stand.js',137);

  let seating,seatJob;
  function releaseSeats(){
    seatJob?.abort();
    seatJob=null;
    seating?.dispose();
    seating=null;
  }
  function parkSeats(x,z,collider){
    if(!loadHeritage || signal.aborted)return;
    if(!inRange(seatCells,x,z))return releaseSeats();
    if(seating)return seating.rebuild(x,z);
    if(seatJob)return seatJob.task;
    const job=seatJob=new AbortController();
    job.task=Promise.all([loadHeritage('north-seats.js'),file('park-seats',job.signal)])
      .then(([m,buf])=>{
        if(job.signal.aborted || job!==seatJob)return;
        seating=m.createScenery({T:globalThis.__game.THREE,scene,collider,rows:json(buf)});
        seating.rebuild(lastX,lastZ);
      }).catch(error=>{
        if(!job.signal.aborted)console.warn('KP benches',error);
      }).finally(()=>{if(job===seatJob)seatJob=null;});
    return job.task;
  }

  function roadside(x,z,collider) {
    if(shelters)return shelters.rebuild(x,z);
    if(!loadStops || !stopCells.size)return;
    if(!inRange(stopCells,x,z)) {
      stopJob?.controller.abort();
      stopJob=null;
      return;
    }
    if(stopJob)return stopJob.task;
    const job=stopJob={controller:new AbortController()};
    job.task=Promise.all([loadStops(),file('stops',job.controller.signal)])
      .then(([module,data])=>{
        if(signal.aborted || stopJob!==job)return;
        shelters=module.shelters({T:globalThis.__game.THREE,scene,collider,rows:json(data),
          capitalAt,loadWaiting:loadHeritage && (stopSignal=>Promise.all([
            loadHeritage('north-waiting.js'),file('stop-passengers',stopSignal).then(restoreFigure)
          ]))});
        shelters.rebuild(lastX,lastZ);
      }).catch(error=>{
        if(!signal.aborted && stopJob===job)console.warn('KP shelters',error);
      }).finally(()=>{if(stopJob===job)stopJob=null;});
    return job.task;
  }
  const cycleCells=new Set(meta.cycleCells);
  // These vignettes use independent requests. Traversing the rest of the
  // city should never allocate their meshes or keep an old collider alive.
  function streetFigure(key,offset,moduleName,fileName,make,open,close,dry,sharedFile,enter=95,leave=126){
    const site=sites.find(p=>p.key===key);
    if(!site || !scene || !loadHeritage)return;
    const [x,z,spot]=offset(site);
    let actor,pending,retryAt=0;
    function clear(){
      pending?.abort();
      if(pending && sharedFile?.loading===pending)sharedFile.loading=null;
      pending=null;
      actor?.dispose();
      actor=null;
    }
    function watch(pos,light,collider){
      if(signal.aborted)return;
      const d2=(pos.x-x)**2+(pos.z-z)**2;
      if(d2>leave**2){
        if(actor||pending)clear();
        return;
      }
      if(actor?.update)return actor.update(pos,light);
      const game=globalThis.__game,h=light??game?.clockH?.()??12,wx=game?.weather?.mode;
      if(h<open||h>=close||wx==='storm'||(dry&&(wx==='rain'||wx==='snow'))){
        if(pending||actor)clear();
        return;
      }
      if(actor||pending || sharedFile?.loading || !game?.THREE || d2>enter**2 || Date.now()<retryAt)return;
      const job=pending=new AbortController();
      if(sharedFile)sharedFile.loading=job;
      const data=sharedFile?.bytes??(fileName&&file(fileName,job.signal).then(restoreFigure));
      Promise.all([loadHeritage(moduleName),data])
        .then(([module,bytes])=>{
          if(job!==pending || signal.aborted)return;
          actor=module[make]({T:game.THREE,scene,site,collider,bytes,x,z,spot});
          if(sharedFile)sharedFile.bytes=bytes;
        }).catch(error=>{
          if(!signal.aborted && pending===job){
            retryAt=Date.now()+30000;
            console.warn('KP figure unavailable',key,error);
          }
        }).finally(()=>{
          if(sharedFile?.loading===job)sharedFile.loading=null;
          if(pending===job)pending=null;
        });
    }
    return {watch,clear,get frame(){return actor?.frame;}};
  }
  const southShop=districts.get('KP unjong');
  const counter=streetFigure('unjong',unjongPitch,'north-unjong-table.js',null,'tasting',8.25,18,true,null,72,91);
  const plaza=streetFigure('pohangPlaza',p=>[p.x,p.z],
    'north-plaza.js',null,'plazaCyclists',6.5,19,true);
  // Ice under cover, open pavement in the next block. Load each set of
  // visitors only while its own course is near and open.
  const skating=districts.get('KP river-ice');
  const gliders=streetFigure('outdoorRink',p=>[p.x,p.z],
    'north-skaters.js',null,'skaters',10,18,false,null,75,93);
  const rollers=streetFigure('skatePark',p=>[p.x,p.z],
    'north-skaters.js',null,'skaters',8,20,true,null,106,125);
  const fair=streetFigure('electronicsHall',p=>{
    const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return [p.x+15*c-43.5*s,p.z+15*s+43.5*c];
  },'north-fair.js','fair-stall','exhibition',9,17.5,true);
  // The photographed parasol stands back from the doors. Anchor its
  // estimated position to the same junction as the curved flats.
  const florist=streetFigure('hamhungCorner',p=>[p.x-57.226,p.z-49.072],
    'north-fair.js','seomun-flowers','flowers',8,18,true,null,72,89);
  const coach=streetFigure('hamhungRail',p=>{
    const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return [p.x-1.65*c-26.2*s,p.z-1.65*s+26.2*c];
  },'north-forecourt.js','hamhung-pair','forecourt',7,18.5,true);
  // A short radius keeps the station forecourt and the city approach
  // independent of these figures. Only the two raised decks can host them.
  const passengers=streetFigure('station',p=>{
    const a=p.angle*Math.PI/180;
    return [p.x-56*Math.cos(a),p.z-56*Math.sin(a),footing];
  },'north-waiting.js','stop-passengers','platformGroup',6,20.5,false,null,46,65);
  const garden=streetFigure('mansuFountainPark',p=>{
    const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return [p.x-40.521346*c-26.476198*s,p.z-40.521346*s+26.476198*c];
  },'north-park.js','park-portrait','portrait',8,17.5,true);
  // On the pavement at the junction of ways 23715226 and 1105574676.
  const corner=streetFigure('okryugwan',p=>[p.x-42.4,p.z-35.57],
    'north-signals.js','okryu-signal','signalFigure',7,18.5,false);

  // The two fits share the same vertex stream. Keep just the decoded
  // bytes between the two bays. Each mesh and collider still leaves at 126 m.
  const walkway=sites.find(p=>p.key==='walkway'),tackle={};
  const fishMarket=streetFigure('walkway',p=>{
    const spot=land.seafoodBay();
    return [p.x+spot.x,p.z+spot.z,spot];
  },'north-seafood.js','wonsan-seafood','seafood',8,20.5,true,null,109,136);
  const anglers=land.pierSpots.map(spot=>streetFigure('walkway',
    p=>[p.x+spot.x,p.z+spot.z,spot],'north-anglers.js','shore-fishing','fishing',6.5,18.5,true,tackle));

  // The centre can sit just beyond the current cell. Test a small
  // window across the seam, once per 32 m step, before requesting art.
  let grainPads,grainJob,grainRetry=0,grainX,grainZ,nearGrainPad=false;
  function releaseGrainPads(){
    grainJob?.abort();
    grainJob=null;
    grainPads?.dispose();
    grainPads=null;
  }
  function yardNearby(i,j){
    for(let a=floor((i-6)/8);a<=floor((i+6)/8);a++)
      for(let b=floor((j-6)/8);b<=floor((j+6)/8);b++)
        if(yardCells.has(a*8192+b))return true;
    return false;
  }
  function farmyards(pos,collider,season){
    if(!scene||!loadHeritage||signal.aborted||!collider?.addExtra)return;
    const i=floor(pos.x/32),j=floor(pos.z/32);
    if(i!==grainX||j!==grainZ){
      grainX=i;grainZ=j;nearGrainPad=yardNearby(i,j);
      if(!nearGrainPad)releaseGrainPads();
    }
    if(!nearGrainPad)return;
    if(grainPads)return grainPads.update(pos,collider,season);
    if(grainJob){
      grainJob.at={pos,collider,season};
      return;
    }
    const T=globalThis.__game?.THREE;
    if(!T||Date.now()<grainRetry)return;
    const job=grainJob=new AbortController();
    job.at={pos,collider,season};
    Promise.all([loadHeritage('north-grain-yards.js'),file('grain-yards',job.signal)])
      .then(([m,buf])=>{
        if(job!==grainJob||job.signal.aborted||signal.aborted)return;
        const a=job.at;
        grainPads=m.grainYards({T,scene,buf,blocked});
        grainPads.update(a.pos,a.collider,a.season);
      }).catch(e=>{
        if(job!==grainJob||job.signal.aborted)return;
        job.abort();
        grainPads?.dispose();
        grainPads=null;
        grainRetry=Date.now()+15000;
        console.warn('KP farmyards',e);
      }).finally(()=>{if(job===grainJob)grainJob=null;});
  }

  let cycles,cycleJob;
  function cycleways(x,z,collider) {
    if(!loadHeritage || !cycleCells.size)return;
    if(!inRange(cycleCells,x,z)){
      cycleJob?.controller.abort();cycleJob=null;
      cycles?.dispose();cycles=null;
      return;
    }
    if(cycles)return cycles.rebuild(x,z);
    if(cycleJob)return;
    const job=cycleJob={controller:new AbortController()};
    // Ambient movement must never delay the crossing or the first frame.
    Promise.all([loadHeritage('north-cycles.js'),file('cycles',job.controller.signal)])
      .then(([mod,data])=>{
        if(signal.aborted || cycleJob!==job)return;
        cycles=mod.cyclists({T:globalThis.__game.THREE,scene,collider,rows:json(data)});
        cycles.rebuild(lastX,lastZ);
      }).catch(error=>{
        if(!signal.aborted && cycleJob===job)console.warn('KP cycles',error);
      }).finally(()=>{if(cycleJob===job)cycleJob=null;});
  }
  // The bridge and its overhead road service can be visited before the
  // railway renderer has seen a tram. Keep the two loaders independent.
  // One visible road fleet at a time. Keep the 125 m index cheap when
  // neither route is close, including on a direct trip between cities.
  let bus,rideJob,currentRoute;
  function corridor(file,cells=[]){
    const xs=cells.map(([i])=>(i+.5)*125),zs=cells.map(([,j])=>(j+.5)*125);
    const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
    return {file,near(x,z,r){
      if(x<x0-r||x>x1+r||z<z0-r||z>z1+r)return false;
      for(let i=0;i<xs.length;i++)if((xs[i]-x)**2+(zs[i]-z)**2<r*r)return true;
      return false;
    }};
  }
  const routes=[corridor('trolley',meta.trolleyCells),
    corridor('hamhung-trolley',meta.hamhungTrolleyCells)];
  function electric(x,z){
    if(!loadHeritage)return;
    const next=routes.find(r=>r.near(x,z,bus&&r===currentRoute?925:702));
    if(next!==currentRoute){
      rideJob?.controller.abort();
      rideJob=null;
      bus?.dispose();bus=null;
      currentRoute=next;
    }
    if(!next)return;
    if(bus)return bus.rebuild(x,z);
    if(rideJob)return rideJob.task;
    const job=rideJob={controller:new AbortController()};
    const fetchRide=name=>file(name,job.controller.signal);
    job.task=Promise.all([loadScenery(),loadHeritage('north-trolley.js'),
      fetchRide(next.file),fetchRide(next.file+'-cars'),detail(next.file+'-cars',job.controller.signal)]).then(([models,rides,data,cars,fine])=>{
      if(signal.aborted || rideJob!==job)return;
      bus=rides.trolleybus({T:globalThis.__game.THREE,scene,decode:withDetail(models.decoder,fine),
        data:json(data),cars});
      bus.rebuild(lastX,lastZ);
    }).catch(error=>{
      if(!signal.aborted && rideJob===job)console.warn('KP trolleybus',error);
    }).finally(()=>{if(rideJob===job)rideJob=null;});
    return job.task;
  }
  const fleet={frame(now,pos){
    const light=lightHour();
    vehicles?.frame(now,pos,light);
    bus?.frame(now,pos,light);
    cycles?.frame(now,pos,light);
    potatoField.current?.frame(now,pos);
    practice.current?.frame(now,pos,light);
    oxLane.current?.frame(now,pos,light);
    broth.current?.frame(now,pos,light);
    jade.current?.frame(now,pos,light);
    tidal.current?.frame(now,pos,light);
    cargoTruck.current?.frame(now,pos);
    diners.current?.frame(now,pos,light);
    intercity.current?.frame(now,pos,light);
    beanPatch.current?.frame(now,pos,light);
    cabbageYard.current?.frame(now,pos,light);
    grazing.current?.frame(now,pos,light);
    schoolLane.current?.frame(now,pos,light);
    tileAlley.current?.frame(now,pos,light);
    portHomes.current?.frame(now,pos,light);
    hillFarms.current?.frame(now,pos,light);
    hyoksinSquare.current?.frame(now,pos,light);
    fanDance.current?.frame(now,pos);
    jangjaLanding.current?.frame(now,pos,light);
    onjongLane.current?.frame(now,pos,light);
    teaPlot.current?.frame(now,pos,light);
    riceWorks.current?.frame(now,pos,light);
    insamField.current?.frame(now,pos,light);
    terracedHomes.current?.frame(now,pos,light);
    chongjinYard.current?.frame(now,pos,light);
    chilboCourt.current?.frame(now,pos,light);
    kowonCourt.current?.frame(now,pos,light);
    stock.current?.frame(now,pos,light);
    songgokYard.current?.frame(now,pos,light);
    sabongStop.current?.frame(now,pos,light);
    munakYard.current?.frame(now,pos,light);
    apiary.current?.frame(now,pos,light);
    tongchonYard.current?.frame(now,pos,light);
    songoYard.current?.frame(now,pos,light);
    jongjuYard.current?.frame(now,pos,light);
    pegaeSlope.current?.frame(now,pos);
    pegaeLift.current?.frame(now,pos,light);
    sasumYard.current?.frame(now,pos,light);
    changsonggakYard.current?.frame(now,pos,light);
    maizeYard.current?.frame(now,pos);
    kumyaCart.current?.frame(now,pos,light);
    sunchonHouses.current?.frame(now,pos,light);
    martRoom.current?.frame(now,pos,light);
    chonsamHouses.current?.frame(now,pos,light);
    kangbukCourt.current?.frame();
    plaza?.frame?.(now,pos,light);
    counter?.frame?.(now,pos,light);
    gliders?.frame?.(now,pos);
    brook.current?.frame(now,pos,light);
    rollers?.frame?.(now,pos);
    pens.current?.frame(now,pos,light);
  }};
  // A trip can put several independently loaded districts in sight. Wait for
  // all of them at spawn, reuse neighbouring paints and release old geometry,
  // collider rings and walkable platforms together after leaving the area.
  function primeCity(x, z, collider, landing=false) {
    if (!scene || signal.aborted) return;
    lastX=x;lastZ=z;
    const work=[],details=landing?[]:null;
    const unphaRows=cottagesAtUnpha.refresh(x,z,collider);
    if(unphaRows)work.push(unphaRows);
    const gardens=stationGardens(x,z,collider);
    if(gardens)work.push(gardens);
    const atPyongsong=intercity.refresh(x,z,collider);
    if(atPyongsong)work.push(atPyongsong);
    const boards=exitBoards.refresh(x,z,collider);
    if(boards)work.push(boards);
    const atJongphyong=beanPatch.refresh(x,z,collider);
    if(atJongphyong)work.push(atJongphyong);
    const nearUnbong=cabbageYard.refresh(x,z,collider);
    if(nearUnbong)work.push(nearUnbong);
    const farm=farmBank.refresh(x,z,collider);
    if(farm)work.push(farm);
    const potatoBeds=potatoField.refresh(x,z,collider);
    if(potatoBeds)work.push(potatoBeds);
    const marsh=reeds.refresh(x,z,collider);
    if(marsh)work.push(marsh);
    const well=wellViews.refresh(x,z,collider);
    if(well)work.push(well);
    const ebb=tidal.refresh(x,z,collider);
    if(ebb)work.push(ebb);
    const oxCart=posang.refresh(x,z,collider);
    if(oxCart)work.push(oxCart);
    const cargo=cargoTruck.refresh(x,z,collider);
    if(cargo)work.push(cargo);
    const hillside=manpo.refresh(x,z,collider);
    if(hillside)work.push(hillside);
    const beds=vegetables.refresh(x,z,collider);
    if(beds)work.push(beds);
    const balcony=noodleGarden.refresh(x,z,collider);
    if(balcony)work.push(balcony);
    const forecourt=hotelCourt.refresh(x,z,collider);
    if(forecourt)work.push(forecourt);
    const village=riverHomes.refresh(x,z,collider);
    if(village)work.push(village);
    const waterline=shallows.refresh(x,z,collider);
    if(waterline)work.push(waterline);
    const running=brook.refresh(x,z,collider);
    if(running)work.push(running);
    const desk=phones.refresh(x,z,collider);
    if(desk)work.push(desk);
    const homes=cottages.refresh(x,z,collider);
    if(homes)work.push(homes);
    const coast=beach.refresh(x,z,collider);
    if(coast)work.push(coast);
    const loop=track.refresh(x,z,collider);
    if(loop)work.push(loop);
    const shops=centre.refresh(x,z,collider);
    if(shops)work.push(shops);
    const lakeside=lakeGarden.refresh(x,z,collider);
    if(lakeside)work.push(lakeside);
    const courtyard=hotelSquare.refresh(x,z,collider);
    if(courtyard)work.push(courtyard);
    const doormat=hotelEntry.refresh(x,z,collider);
    if(doormat)work.push(doormat);
    const fieldLane=oxLane.refresh(x,z,collider);
    if(fieldLane)work.push(fieldLane);
    const turn=piers.refresh(x,z,collider);
    if(turn)work.push(turn);
    const inHoeryong=diners.refresh(x,z,collider);
    if(inHoeryong)work.push(inHoeryong);
    const atSepho=grazing.refresh(x,z,collider);
    if(atSepho)work.push(atSepho);
    const toSchool=schoolLane.refresh(x,z,collider);
    if(toSchool)work.push(toSchool);
    const inAlley=tileAlley.refresh(x,z,collider);
    if(inAlley)work.push(inAlley);
    const atQuay=portHomes.refresh(x,z,collider);
    if(atQuay)work.push(atQuay);
    const inPujon=hillFarms.refresh(x,z,collider);
    if(inPujon)work.push(inPujon);
    const inHyoksin=hyoksinSquare.refresh(x,z,collider);
    if(inHyoksin)work.push(inHyoksin);
    const atSokhyon=sokhyonStop.refresh(x,z,collider);
    if(atSokhyon)work.push(atSokhyon);
    const atJangja=jangjaLanding.refresh(x,z,collider);
    if(atJangja)work.push(atJangja);
    const atOnjong=onjongLane.refresh(x,z,collider);
    if(atOnjong)work.push(atOnjong);
    const atTungam=teaPlot.refresh(x,z,collider);
    if(atTungam)work.push(atTungam);
    const atInsam=insamField.refresh(x,z,collider);
    if(atInsam)work.push(atInsam);
    const atKumgol=terracedHomes.refresh(x,z,collider);
    if(atKumgol)work.push(atKumgol);
    const atCourt=chilboCourt.refresh(x,z,collider);
    if(atCourt)work.push(atCourt);
    const atChilbo=chilboYards.refresh(x,z,collider);
    if(atChilbo)work.push(atChilbo);
    const atCart=kowonCourt.refresh(x,z,collider);
    if(atCart)work.push(atCart);
    const atTaechon=countyWalk.refresh(x,z,collider);
    if(atTaechon)work.push(atTaechon);
    const atKowon=kowonShops.refresh(x,z,collider);
    if(atKowon)work.push(atKowon);
    const atStock=stock.refresh(x,z,collider);
    if(atStock)work.push(atStock);
    const atUnhung=unhungYard.refresh(x,z,collider);
    if(atUnhung)work.push(atUnhung);
    const atMyongsasimni=myongsasimniYard.refresh(x,z,collider);
    if(atMyongsasimni)work.push(atMyongsasimni);
    const atSonggok=songgokYard.refresh(x,z,collider);
    if(atSonggok)work.push(atSonggok);
    const maizeWork=maizeYard.refresh(x,z,collider);
    if(maizeWork)work.push(maizeWork);
    const school=schoolyard.refresh(x,z,collider);
    if(school)work.push(school);
    const atStation=chongjinYard.refresh(x,z,collider);
    if(atStation)work.push(atStation);
    const atSabong=sabongStop.refresh(x,z,collider);
    if(atSabong)work.push(atSabong);
    const atMunak=munakYard.refresh(x,z,collider);
    if(atMunak)work.push(atMunak);
    const atHwangju=apiary.refresh(x,z,collider);
    if(atHwangju)work.push(atHwangju);
    const atTongchon=tongchonYard.refresh(x,z,collider);
    if(atTongchon)work.push(atTongchon);
    const atRaksan=raksanYard.refresh(x,z,collider);
    if(atRaksan)work.push(atRaksan);
    const atPochon=oldStreet.refresh(x,z,collider);
    if(atPochon)work.push(atPochon);
    const atSongo=songoYard.refresh(x,z,collider);
    if(atSongo)work.push(atSongo);
    const atKuju=kujuYard.refresh(x,z,collider);
    if(atKuju)work.push(atKuju);
    const atJongju=jongjuYard.refresh(x,z,collider);
    if(atJongju)work.push(atJongju);
    const atRow=restaurantRowYard.refresh(x,z,collider);
    if(atRow)work.push(atRow);
    const newCourts=phungdokYard.refresh(x,z,collider);
    if(newCourts)work.push(newCourts);
    const upper=pegaeCrest.refresh(x,z,collider);
    if(upper)work.push(upper);
    const downhill=pegaeSlope.refresh(x,z,collider);
    if(downhill)work.push(downhill);
    const hill=pegaeLift.refresh(x,z,collider);
    if(hill)work.push(hill);
    const atSasum=sasumYard.refresh(x,z,collider);
    if(atSasum)work.push(atSasum);
    const atChangsonggak=changsonggakYard.refresh(x,z,collider);
    if(atChangsonggak)work.push(atChangsonggak);
    const atKumya=kumyaCart.refresh(x,z,collider);
    if(atKumya)work.push(atKumya);
    const atSunchon=sunchonHouses.refresh(x,z,collider);
    if(atSunchon)work.push(atSunchon);
    const atMarketHall=martRoom.refresh(x,z,collider);
    if(atMarketHall)work.push(atMarketHall);
    const atChonsam=chonsamHouses.refresh(x,z,collider);
    if(atChonsam)work.push(atChonsam);
    const atKangbuk=kangbukCourt.refresh(x,z,collider);
    if(atKangbuk)work.push(atKangbuk);
    const yards=rimhanYards.refresh(x,z,collider);
    if(yards)work.push(yards);
    const reading=bookWalk.refresh(x,z,collider);
    if(reading)work.push(reading);
    const memorial=pavilion.refresh(x,z,collider);
    if(memorial)work.push(memorial);
    const platform=stationSquare.refresh(x,z,collider);
    if(platform)work.push(platform);
    const play=clearings.refresh(x,z,collider);
    if(play)work.push(play);
    const tiledGate=parkGate.refresh(x,z,collider);
    if(tiledGate)work.push(tiledGate);
    const washing=shoreFences.refresh(x,z,collider);
    if(washing)work.push(washing);
    const onTrack=practice.refresh(x,z,collider);
    if(onTrack)work.push(onTrack);
    const stairs=foreshore.refresh(x,z,collider);
    if(stairs)work.push(stairs);
    const apron=concourse.refresh(x,z,collider);
    if(apron)work.push(apron);
    const nets=inshore.refresh(x,z,collider);
    if(nets)work.push(nets);
    const hulls=farmPier.refresh(x,z,collider);
    if(hulls)work.push(hulls);
    const launch=jetty.refresh(x,z,collider);
    if(launch)work.push(launch);
    const pumpView=pumps.refresh(x,z,collider);
    if(pumpView)work.push(pumpView);
    const atHamhung=broth.refresh(x,z,collider);
    if(atHamhung)work.push(atHamhung);
    const shopsAtRajin=jade.refresh(x,z,collider);
    if(shopsAtRajin)work.push(shopsAtRajin);
    const stepsAtHotel=portico.refresh(x,z,collider);
    if(stepsAtHotel)work.push(stepsAtHotel);
    const yard=threshing.refresh(x,z,collider);
    if(yard)work.push(yard);
    const fences=lattice.refresh(x,z,collider);
    if(fences)work.push(fences);
    const lowWalls=smallPlots.refresh(x,z,collider);
    if(lowWalls)work.push(lowWalls);
    const court=dryingCourt.refresh(x,z,collider);
    if(court)work.push(court);
    const fuels=fuelYard.refresh(x,z,collider);
    if(fuels)work.push(fuels);
    const shopFront=porters.refresh(x,z,collider);
    if(shopFront)work.push(shopFront);
    const tables=marketRows.refresh(x,z,collider);
    if(tables)work.push(tables);
    const riverStreet=arcade.refresh(x,z,collider);
    if(riverStreet)work.push(riverStreet);
    const salt=pans.refresh(x,z,collider);
    if(salt)work.push(salt);
    const glasshouses=wihwa.refresh(x,z,collider);
    if(glasshouses)work.push(glasshouses);
    const avenue=onsong.refresh(x,z,collider);
    if(avenue)work.push(avenue);
    const streetLights=birches.refresh(x,z,collider);
    if(streetLights)work.push(streetLights);
    const green=pergola.refresh(x,z,collider);
    if(green)work.push(green);
    const plough=tiller.refresh(x,z,collider);
    if(plough)work.push(plough);
    const wetFields=riceWorks.refresh(x,z,collider);
    if(wetFields)work.push(wetFields);
    const pond=paddyFish.refresh(x,z,collider);
    if(pond)work.push(pond);
    const rice=harvest.refresh(x,z,collider);
    if(rice)work.push(rice);
    const apples=orchard.refresh(x,z,collider);
    if(apples)work.push(apples);
    const picker=applePicker.refresh(x,z,collider);
    if(picker)work.push(picker);
    const plots=fields.refresh(x,z,collider);
    if(plots)work.push(plots);
    const level=gates.refresh(x,z,collider);
    if(level)work.push(level);
    const animals=pens.refresh(x,z,collider);
    if(animals)work.push(animals);
    const row=counters.refresh(x,z,collider);
    if(row)work.push(row);
    const drawing=guideBoard.refresh(x,z,collider);
    if(drawing)work.push(drawing);
    const plan=guide.refresh(x,z,collider);
    if(plan)work.push(plan);
    const dancers=fanDance.refresh(x,z,collider);
    if(dancers)work.push(dancers);
    const freight=handcarts.refresh(x,z,collider);
    if(freight)work.push(freight);
    const letters=mail.refresh(x,z,collider);
    if(letters)work.push(letters);
    const lane=stalls.refresh(x,z,collider);
    if(lane)work.push(lane);
    const prints=posters.refresh(x,z,collider);
    if(prints)work.push(prints);
    const racks=parking.refresh(x,z,collider);
    if(racks)work.push(racks);
    const shop=repairs.refresh(x,z,collider);
    if(shop)work.push(shop);
    const booth=drinks.refresh(x,z,collider);
    if(booth)work.push(booth);
    const rest=parkSeats(x,z,collider);
    if(rest)work.push(rest);
    const waiting=roadside(x,z,collider);
    if(waiting)work.push(waiting);
    cycleways(x,z,collider);
    const ride=electric(x,z);
    if(ride)work.push(ride);
    for (const d of districts.values()) {
      const capital=d.name==='평양';
      const reach=d.reach||(capital?15000:d.pack?(d.sites.some(p=>p.h>=35)?3100:1850):6500);
      const limit=(reach+(d.task?900:0))**2;
      if (!d.sites.some(p=>(p.x-x)**2+(p.z-z)**2<limit)) {
        if(d.city) {
          leaveCity(d);
          releaseTreads(d);
        }
        if(d.detail.size)releaseDetail(d);
        d.task=null;
        continue;
      }
      approach(d,x,z,details);
      if (d.task){work.push(d.task);continue;}
      const {panel,station,finish,shared}=paintFor(d);
      const task=Promise.all([loadScenery(), capital && file('skyline'),
        d.pack ? file(d.pack) : modelData(capital?'models':'cities'),
        panel && stationArt(), finish && loadHeritage?.(finish)]).then(([m,buf,models,art,paint])=>{
        if (signal.aborted || d.task!==task){
          // Left before it was drawn. A district's own pack was read for this visit alone (the two shared ones stay in modelData).
          emptied(buf);
          if(d.pack)emptied(models);
          return;
        }
        d.own=d.pack?models:null;
        d.city=m.createPyongyang({
          scene, name:d.name, sites:d.sites, collider, models, detail:d.detail, blocks:buf && json(buf),
          art, registerTread:(b,rise)=>registerTread(b,d,rise), station,
          shared, ink:paint?.paintHeritage, animate:paint?.animateRides, fountains:paint?.createFountains,
          postWind:paint?.postWind, scenery:paint?.createScenery,
        });
      }).catch(e=>{
        if(d.task===task) {
          d.task=null;
          releaseTreads(d);
          releaseDetail(d);
          if(!signal.aborted)console.warn(e);
        }
      });
      work.push(d.task=task);
    }
    if(details?.length){
      // Wait briefly for the near meshes while the district is loading.
      // Its base includes collision and stairs. Late art swaps in on update
      // and leaving the area still cancels the original requests.
      let timer;
      const grace=new Promise(done=>{timer=setTimeout(done,800);});
      work.push(Promise.race([Promise.all(details),grace]).finally(()=>clearTimeout(timer)));
    }
    return Promise.all(work);
  }
  // Preserve provenance through the common track mesh. The traffic
  // controller activates the newest rebuild only after these files load.
  let regional, preparingRail;
  function railTraffic(sections) {
    if(!scene || !loadHeritage || !sections?.length || signal.aborted)return;
    preparingRail ||= Promise.all([loadScenery(),loadHeritage('north-trains.js'),file('rail-lines'),file('rail-cars'),detail('rail-cars')])
      .then(([models,routes,data,cars,fine])=>{
        if(signal.aborted)return;
        regional=routes.railFleet({T:globalThis.__game.THREE,scene,decode:withDetail(models.decoder,fine&&unpackCars(fine)),
          service:json(data),cars:unpackCars(cars)});
        return regional;
      }).catch(error=>{
        preparingRail=null;
        if(!signal.aborted)console.warn('KP rail',error);
      });
    return preparingRail.then(fleet=>fleet && !signal.aborted
      ? (join,x,z)=>fleet.rebuild(sections,join,x,z) : null);
  }
  // Do not load vehicle meshes in a city until the railway renderer
  // publishes an actual surface tram track. Keep the last request if the
  // player moves again before the modules arrive.
  let vehicles, preparing, pending;
  function tramTracks(tracks, x, z) {
    if(!scene || !loadTransit || signal.aborted) return;
    if(vehicles) return vehicles.rebuild(tracks,x,z);
    if(!tracks.length){pending=null;return;}
    pending=[tracks,x,z];
    return preparing ||= Promise.all([loadScenery(),loadTransit(),file('transit'),file('tram-cars'),detail('tram-cars')])
      .then(([models,rides,data,cars,fine])=>{
        if(signal.aborted)return;
        vehicles=rides.streetcars({ T:globalThis.__game.THREE,scene,decode:withDetail(models.decoder,fine&&unpackCars(fine)),
          lines:json(data),cars:unpackCars(cars) });
        if(pending)vehicles.rebuild(...pending);
        pending=null;
      }).catch(error=>{
        preparing=null;
        if(!signal.aborted)console.warn('KP trams',error);
      });
  }
  return {
    dispose() {
      if (signal.aborted) return;
      controller.abort();
      pending = null;
      verge.release();
      relief?.dispose();
      leaveEdge();
      river?.dispose();
      panel?.then(bitmap => bitmap?.close());
      vehicles?.dispose();
      regional?.dispose();
      counter?.clear();
      plaza?.clear();
      releaseStreetWalls();
      gliders?.clear();
      rollers?.clear();
      fair?.clear();
      clearFilm();
      clearCorn();
      florist?.clear();
      releaseGrainPads();
      coach?.clear();
      passengers?.clear();
      garden?.clear();
      corner?.clear();
      fishMarket?.clear();
      for(const person of anglers)person?.clear();
      tackle.bytes=null;
      cycleJob?.controller.abort();
      cycles?.dispose();cycles=null;
      rideJob?.controller.abort();
      bus?.dispose();bus=null;
      stopJob?.controller.abort();
      releaseBelts();
      releaseSquare();
      shelters?.dispose();
      intercity.release();
      exitBoards.release();
      beanPatch.release();
      cabbageYard.release();
      farmBank.release();
      potatoField.release();
      reeds.release();
      wellViews.release();
      tidal.release();
      posang.release();
      cargoTruck.release();
      manpo.release();
      vegetables.release();
      noodleGarden.release();
      hotelCourt.release();
      riverHomes.release();
      shallows.release();
      brook.release();
      phones.release();
      cottages.release();
      beach.release();
      track.release();
      centre.release();
      lakeGarden.release();
      hotelSquare.release();
      hotelEntry.release();
      oxLane.release();
      piers.release();
      diners.release();
      grazing.release();
      schoolLane.release();
      tileAlley.release();
      portHomes.release();
      hillFarms.release();
      hyoksinSquare.release();
      sokhyonStop.release();
      jangjaLanding.release();
      onjongLane.release();
      teaPlot.release();
      insamField.release();
      terracedHomes.release();
      chilboCourt.release();
      chilboYards.release();
      kowonCourt.release();
      countyWalk.release();
      kowonShops.release();
      stock.release();
      unhungYard.release();
      myongsasimniYard.release();
      songgokYard.release();
      maizeYard.release();
      schoolyard.release();
      chongjinYard.release();
      sabongStop.release();
      munakYard.release();
      apiary.release();
      tongchonYard.release();
      raksanYard.release();
      oldStreet.release();
      songoYard.release();
      kujuYard.release();
      jongjuYard.release();
      restaurantRowYard.release();
      phungdokYard.release();
      pegaeCrest.release();
      pegaeSlope.release();
      pegaeLift.release();
      sasumYard.release();
      changsonggakYard.release();
      kumyaCart.release();
      sunchonHouses.release();
      martRoom.release();
      chonsamHouses.release();
      kangbukCourt.release();
      rimhanYards.release();
      bookWalk.release();
      pavilion.release();
      stationSquare.release();
      clearings.release();
      parkGate.release();
      shoreFences.release();
      practice.release();
      foreshore.release();
      concourse.release();
      inshore.release();
      farmPier.release();
      jetty.release();
      cottagesAtUnpha.release();
      pumps.release();
      broth.release();
      jade.release();
      portico.release();
      threshing.release();
      lattice.release();
      smallPlots.release();
      dryingCourt.release();
      fuelYard.release();
      porters.release();
      marketRows.release();
      arcade.release();
      pans.release();
      wihwa.release();
      onsong.release();
      birches.release();
      pergola.release();
      tiller.release();
      riceWorks.release();
      paddyFish.release();
      harvest.release();
      orchard.release();
      applePicker.release();
      fields.release();
      gates.release();
      pens.release();
      counters.release();
      guideBoard.release();
      guide.release();
      fanDance.release();
      handcarts.release();
      mail.release();
      stalls.release();posters.release();parking.release();
      repairs.release();drinks.release();
      releaseSeats();
      for (const d of districts.values()) {
        leaveCity(d);
        releaseDetail(d);
      }
      districts.clear();
      treads.clear();
    },
    firstPasser,
    addPromenades(nets,x,z) {
      const garden=lakeGarden.current;
      if(garden?.walks)nets.push(garden.net ||= plazaNet({...chongjinLake,key:'chongjinLake',walks:garden.walks}));
      const shore=beach.current;
      if(shore?.walks)nets.push(shore.net ||= plazaNet({...chongjinBeach,key:'chongjinBeach',walks:shore.walks}));
      for(const court of courts) {
        const {p}=court;
        // The plaza cannot be visible outside this range. Build each network
        // once, preserving the crowd's chain identity across frames.
        if((x-p.x)**2+(z-p.z)**2<court.range2 && court.district.city)
          nets.push(court.net ||= plazaNet(p));
      }
    },
    tramGrade,
    tramTracks,
    get vehicles() {
      return bus||cycles||chonsamHouses.current||martRoom.current||sunchonHouses.current||kumyaCart.current||changsonggakYard.current||sasumYard.current||jongjuYard.current||songoYard.current||tongchonYard.current
        ||apiary.current
        ||kangbukCourt.current
        ||munakYard.current||sabongStop.current||songgokYard.current||stock.current
        ||unhungYard.current||kowonCourt.current||kowonShops.current||chilboCourt.current
        ||chilboYards.current||terracedHomes.current||riceWorks.current||insamField.current||teaPlot.current
        ||sokhyonStop.current
        ||onjongLane.current||jangjaLanding.current||hyoksinSquare.current||hillFarms.current
        ||tidal.current
        ||portHomes.current||schoolLane.current||tileAlley.current||grazing.current||cargoTruck.current||diners.current
        ||practice.current
        ||maizeYard.current
        ||schoolyard.current
        ||fanDance.current||broth.current||jade.current||chongjinYard.current||oxLane.current
        ||pegaeSlope.current||pegaeLift.current||plaza?.frame||counter?.frame||gliders?.frame||rollers?.frame
        ||brook.current||pens.current||intercity.current||beanPatch.current||potatoField.current||cabbageYard.current ? fleet : vehicles;
    },
    ...(!scene && {registerTread,releaseTreads}),
    ...surf, regions, places, sites, routes: meta.roads, relief, detect, view, water, seaMap:beachMap,
    async warm(x,z) {
      // Stage the destination page before leaving the previous position.
      // Missing ocean cells can be empty, HTTP failures must be retryable.
      const k = keyOf(floor(x/M),floor(z/M));
      await Promise.all([terrainField(k),vectors('m_'+k),vectors('r_'+k)]);
    },
    prime(x,z,collider) {
      return Promise.all([relief?.update(x,z),primeCity(x,z,collider,true)]);
    },
    skipProps(name, tx, tz) {
      return (localProps.has(name) || yardProps.has(name) && plain.has(tx*65536+tz)) && this.owns(tx, tz);
    },
    plain: (tx, tz) => plain.has(tx*65536+tz),
    // A single deck datum for both the mapped road and the railway truss.
    crossing(tx,tz) {
      if (truss && Math.abs((tx+.5)*C-truss.x)<700 && Math.abs((tz+.5)*C-truss.z)<640) return truss;
      return bridge(tx,tz);
    },
    walls(tx, tz) {
      if(!this.owns(tx,tz))return;
      if((tx===236 || tx===237) && tz===-940)return samjiyonHomes;
      if(tx===-69&&tz===-755)return jangjaBoat;
      if(tx===-28&&tz===-364)return onjongHomes;
      if(tx===-72&&tz===-95)return insamHall;
      if(tx===483&&(tz===-770||tz===-769))return chilboHall;
      if((tx===-69||tx===-68)&&tz===-49)return jogangBlock;
      if(tx===47&&tz===-416)return kowonBlock;
      if((tx===-219&&tz===-215)||(tx===71&&tz===-350))return fuelOffice;
      if((tx===-200||tx===-199)&&tz===-398)return unhungRoof;
      if(tx===89&&tz===-352)return myongsasimniRoof;
      if(tx===-355&&tz===-189)return songgokRoof;
      if(tx===487&&tz===-931)return sabongHomes;
      if(tx===-118&&tz===-809)return munakRoof;
      if(tx===161&&tz===-308)return tongchonRoof;
      if(tx===566&&tz===-1012)return raksanRoof;
      if(tx===-456&&tz===-565)return riverWalls;
      if(tx===-257&&(tz===-176||tz===-177))return songoWalls;
      if(tx===-313&&tz===-471)return jongjuWalls;
      if(tx===-219&&tz===-321)return restaurantRowWalls;
      if(tx===-191&&tz===-400)return phungdokWalls;
      if(tx===232&&tz===-941)return pegaeUpper;
      if(tx===234&&tz===-941)return pegaeShop;
      if(tx===-262&&tz===-522)return taechonBlock;
      if(tx===-107&&tz===-490)return sasumRoof;
      if(tx===-312&&(tz===-640||tz===-641))return changsonggakRoof;
      if(tx===42&&tz===-440)return kumyaWalls;
      if(tx===-180&&(tz===-416||tz===-417))return sunchonWalls;
      if(tx===588&&tz===-1040)return martWalls;
      if(tz===-334&&(tx===89||tx===90))return chonsamWalls;
      if(shopCells.has(tx*65536+tz))return shops;
      if(tx===-243 && tz===-452)return sinanjuHomes;
      if(tx===97 && (tz===-496 || tz===-497))return ryonphoHomes;
      if(tx===-58 && tz===-661)return ryongrim;
      if((tx===-102&&tz===-111)||(tx===-101&&(tz===-112||tz===-111)))return kangbukBlock;
      if(tx===-225 && tz===-107)return suyang;
      if(tx===-225 && tz===-106)return haejuHotel;
      if(tx===124&&tz===-503)return majonHomes;
      if(tx===-130 && tz===-583)return huichonRooms;
      if(tx===396 && tz===-1035)return musanRoofs;
      if(tx===507 && tz===-1194)return namyangHomes;
      if(tx===340 && tz===-641)return tanchonHomes;
      if(tx===586 && tz===-1040)return jadeShops;
      if(tx===66 && tz===-226)return sephoPens;
      if(tx===-76 && tz===-91)return pukanHouses;
      if((tx===122||tx===123)&&tz===-657)return pujonLots;
      if(tx===-219&&tz===-329)return hyoksinHall;
      if(tx===588 && tz===-1029)return shoreHomes;
      if((tx===446 && (tz===-1071 || tz===-1070)) || (tx===447 && tz===-1071))return songhakHomes;
      if((tx===-293||tx===-292)&&tz===-257)return namphoRow;
      if((tx===-61||tx===-60) && tz===-54)return rimhanHomes;
      if(tx===465 && (tz===-887 || tz===-888))return jungphyongHomes;
      if(tx===96 && tz===-521)return noodleHouse;
      if(tx===-198 && tz===-373)return hotelRooms;
      if(tx===-261 && tz===-303)return chongsanHomes;
      if(tx===-201 && tz===-316)return jangchonHomes;
      if((tx===497 && (tz===-937 || tz===-936)) || (tx===498 && tz===-936))return pohangHomes;
      return walls;
    },
    has: (x, z) => !!surf.codeAt(x, z),
    capitalAt,
    owns: (tx, tz) => tz < -260 ? surf.terrainAt(tx >> 1, tz >> 1)
      : !!(surf.codeAt(tx*C, tz*C) || surf.codeAt(tx*C+250, tz*C) ||
           surf.codeAt(tx*C, tz*C+250) || surf.codeAt(tx*C+250, tz*C+250)),
    cartRoads:cart.paint,
    async macro(kind, tx, tz) {
      const pick = await vectors(kind+'_'+keyOf(tx >> 5, tz >> 5));
      const slot = (tz & 31)*32+(tx & 31), page = pick ? pick(slot) : null;
      if(kind==='r'&&page&&page.dv.getUint32(4+4*slot,true)<page.dv.getUint32(8+4*slot,true)){
        const pending=cart.prepare(tx,tz,cells.get('r_'+keyOf(tx>>5,tz>>5))[0]);
        if(pending)await pending;
      }
      if (kind==='m' && page && mostlyGuessed(page.dv,slot)) plain.add(tx*65536+tz);
      return page;
    },
    terrain,
    lampRow:onsongRow,
    blocked,clearTrees,filterProps,
    deck(x,z) { return bank.deck(x,z) ?? pier(x,z) ?? footing(x,z); },
    railTiles: meta.tiles.rw,
    railTraffic, railPlatform:footing,
    async rail(key) {
      const tile=json(await fetchTile('rw',key));
      tile.t.forEach(([cls,path],slot)=>{
        if(cls!==0)return;
        path.tile=key;path.slot=slot;
        if(key==='-7_-8'&&slot===9)path.crossing=fitChimchon;
      });
      return tile;
    },
    update(pos, loaded, collider, treeSeason, seasonTint) {
      verge.update(pos,collider,treeSeason);
      relief?.update(pos.x,pos.z);
      visitFields(pos,loaded,collider,treeSeason);
      if((pos.x-lastX)**2+(pos.z-lastZ)**2>90**2)primeCity(pos.x,pos.z,collider);
      else shelters?.rebuild(pos.x,pos.z);
      fieldEdges(pos,collider,treeSeason);
      const light=lightHour();
      gates.current?.watch(light);
      repairs.current?.watch(light,pos);
      stalls.current?.watch(treeSeason,light,pos);
      drinks.current?.watch(treeSeason,light,pos);
      pens.current?.watch(treeSeason);
      intercity.current?.watch(treeSeason);
      beanPatch.current?.watch(treeSeason);
      cabbageYard.current?.watch(treeSeason);
      farmBank.current?.watch(treeSeason);
      vegetables.current?.watch(treeSeason);
      noodleGarden.current?.watch(treeSeason);
      hotelCourt.current?.watch(treeSeason);
      riverHomes.current?.watch(treeSeason,light,pos);
      shallows.current?.watch(treeSeason,light,pos);
      brook.current?.watch(treeSeason,light,pos);
      cottages.current?.watch(treeSeason,light,pos);
      beach.current?.watch();
      centre.current?.watch(treeSeason,light,pos);
      lakeGarden.current?.watch(treeSeason);
      shoreFences.current?.watch(pos,treeSeason);
      foreshore.current?.watch(treeSeason);
      farmPier.current?.watch(pos,undefined,light);
      inshore.current?.watch(pos);
      concourse.current?.watch(light,pos);
      hotelSquare.current?.watch(treeSeason,light);
      oxLane.current?.watch(treeSeason,light,pos);
      piers.current?.watch(treeSeason);
      diners.current?.watch(treeSeason,light,pos);
      grazing.current?.watch(treeSeason);
      tileAlley.current?.watch(treeSeason);
      portHomes.current?.watch(treeSeason,light);
      hillFarms.current?.watch(treeSeason,light,pos);
      hyoksinSquare.current?.watch(treeSeason,light,pos);
      fanDance.current?.watch(treeSeason,light,pos);
      jangjaLanding.current?.watch(treeSeason,light,pos);
      onjongLane.current?.watch(treeSeason,light,pos);
      teaPlot.current?.watch(treeSeason,light,pos);
      insamField.current?.watch(treeSeason,light,pos);
      terracedHomes.current?.watch(treeSeason,light,pos);
      chilboCourt.current?.watch(treeSeason,light,pos);
      chilboYards.current?.watch(treeSeason,light,pos);
      kowonCourt.current?.watch(treeSeason,light,pos);
      countyWalk.current?.watch(treeSeason,light);
      kowonShops.current?.watch(treeSeason,light,pos);
      stock.current?.watch(treeSeason,light,pos);
      unhungYard.current?.watch(treeSeason,light,pos);
      myongsasimniYard.current?.watch(treeSeason,light,pos);
      songgokYard.current?.watch(treeSeason,light,pos);
      chongjinYard.current?.watch(treeSeason,light,pos);
      sabongStop.current?.watch(treeSeason,light,pos);
      munakYard.current?.watch(treeSeason,light,pos);
      apiary.current?.watch(treeSeason);
      tongchonYard.current?.watch(treeSeason,light,pos);
      raksanYard.current?.watch(treeSeason);
      oldStreet.current?.watch(treeSeason);
      songoYard.current?.watch(treeSeason,light,pos);
      kujuYard.current?.watch(treeSeason);
      jongjuYard.current?.watch(treeSeason,light,pos);
      restaurantRowYard.current?.watch(treeSeason,light,pos);
      phungdokYard.current?.watch(treeSeason,light,pos);
      pegaeSlope.current?.watch(treeSeason,light);
      pegaeLift.current?.watch(treeSeason,light,pos);
      sasumYard.current?.watch(treeSeason,light,pos);
      changsonggakYard.current?.watch(treeSeason,light,pos);
      kumyaCart.current?.watch(treeSeason,light,pos);
      sunchonHouses.current?.watch(treeSeason,light,pos);
      martRoom.current?.watch(treeSeason,light,pos);
      chonsamHouses.current?.watch(treeSeason,light,pos);
      rimhanYards.current?.watch(treeSeason);
      bookWalk.current?.watch(treeSeason);
      stationSquare.current?.watch(treeSeason,light,pos);
      parkGate.current?.watch(treeSeason);
      cottagesAtUnpha.current?.watch(pos,treeSeason,light);
      broth.current?.watch(treeSeason);
      jade.current?.watch(treeSeason,light,pos);
      portico.current?.watch(treeSeason);
      threshing.current?.watch(treeSeason,light,pos);
      lattice.current?.watch(pos,treeSeason);
      potatoField.current?.watch(treeSeason,light,pos);
      reeds.current?.watch(treeSeason,light,pos);
      maizeYard.current?.watch(treeSeason,light,pos);
      posang.current?.watch(treeSeason,light,pos);
      cargoTruck.current?.watch(treeSeason,light,pos);
      manpo.current?.watch(treeSeason);
      smallPlots.current?.watch(treeSeason);
      dryingCourt.current?.watch(treeSeason,light,pos);
      fuelYard.current?.watch(treeSeason,light,pos);
      porters.current?.watch(treeSeason,light,pos);
      marketRows.current?.watch(treeSeason,light,pos);
      arcade.current?.watch(treeSeason,light,pos);
      pans.current?.watch(treeSeason,light,pos);
      wihwa.current?.watch(treeSeason,light,pos);
      onsong.current?.watch(light,pos);
      birches.current?.watch(treeSeason,light);
      riceWorks.current?.watch(treeSeason,light,pos);
      paddyFish.current?.watch(treeSeason,light,pos);
      harvest.current?.watch();
      orchard.current?.watch(treeSeason);
      applePicker.current?.watch(orchard.current?.ripe?light:0,pos);
      fields.current?.watch(treeSeason);
      counters.current?.watch(folk?.city&&folk.detail.get((meta.detailPlanes||meta.detail)?.folkstreet)?.data,light,pos);
      guideBoard.current?.watch(hotel?.city&&hotel.detail.get((meta.detailPlanes||meta.detail)?.folkhotel)?.data);
      shelters?.watch(pos,light);
      if(seating && !seating.bound)seating.bind(globalThis.__game?.interact);
      if(southShop?.city&&southShop.detail.get(meta.detailPlanes?.unjong)?.data)
        counter?.watch(pos,light,collider);
      else counter?.clear();
      plaza?.watch(pos,light,collider);
      square?.watch(treeSeason,seasonTint,light??globalThis.__game.clockH?.()??12);
      if(skating?.city&&skating.detail.get(meta.detailPlanes?.outdoorRink)?.data)
        gliders?.watch(pos,light,collider);
      else gliders?.clear();
      if(skating?.city&&skating.detail.get(meta.detailPlanes?.skatePark)?.data)
        rollers?.watch(pos,light,collider);
      else rollers?.clear();
      fair?.watch(pos,light,collider);
      florist?.watch(pos,light,collider);
      farmyards(pos,collider,treeSeason);
      coach?.watch(pos,light,collider);
      passengers?.watch(pos,light,collider);
      covers(pos,collider,treeSeason);
      garden?.watch(pos,light,collider);
      corner?.watch(pos,light,collider);
      fishMarket?.watch(pos,light,collider);
      frontWalls(pos,collider);
      for(const person of anglers)person?.watch(pos,light,collider);
      if(tackle.bytes && (pos.x-walkway.x)**2+(pos.z-walkway.z)**2>500**2)tackle.bytes=null;
      for (const d of districts.values()) d.city?.update(pos, loaded, treeSeason, seasonTint, light);
    },
  };
}
