// Build original parametric geometry. See docs/NORTH.md for source measurements and estimates.
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { packModels, detailPlanes } from './model-kit.mjs';
import { unpackDetail } from '../../public/app-ext/north-world.js';
import * as riverfront from './riverfront.mjs';
import * as towers from './towers.mjs';
import * as venues from './venues.mjs';
import * as regional from './regional.mjs';
import * as stations from './stations.mjs';
import * as streetscape from './streetscape.mjs';
import * as historic from './py-heritage.mjs';
import * as kaesong from './kae-heritage.mjs';
import * as temples from './temples.mjs';
import * as tombs from './royal-tombs.mjs';
import * as east from './east-heritage.mjs';
import * as west from './west-heritage.mjs';
import * as hill from './mansu.mjs';
import * as ring from './founding.mjs';
const file = name => new URL('../../public/north/' + name + '.bin', import.meta.url);
import * as culture from './py-cultural.mjs';
import * as ruins from './kae-ruins.mjs';
import * as coast from './east-views.mjs';
import * as village from './kae-hanok.mjs';
import * as exhibition from './hyang-exhibition.mjs';
import * as hwang from './hwang-heritage.mjs';
import * as daesong from './daesong.mjs';
import * as westTemples from './west-temples.mjs';
import * as diamond from './kumgang.mjs';
import * as koguryo from './koguryo-sites.mjs';
import * as valley from './kae-pass.mjs';
import * as falls from './east-falls.mjs';
import * as palaces from './py-palaces.mjs';
import * as paektu from './paektu.mjs';
import * as kaecity from './kae-civic.mjs';
import * as uphill from './mountain-paths.mjs';
import * as amrok from './amrok.mjs';
import * as murals from './mural-tombs.mjs';
import * as metro from './metro-entrances.mjs';
import * as arena from './py-arena.mjs';
import * as northeast from './northeast.mjs';
import * as walls from './kae-walls.mjs';
import * as monastery from './mountain-east.mjs';
import * as sariwon from './sariwon.mjs';
import * as relics from './west-relics.mjs';
import * as galleries from './py-galleries.mjs';
import * as ports from './east-ports.mjs';
import * as lanes from './kae-lanes.mjs';
import * as trails from './kumgang-trails.mjs';
import * as westCivic from './west-civic.mjs';
import * as sanctuaries from './py-sanctuaries.mjs';
import * as palace from './kumsusan.mjs';
import * as parks from './py-parks.mjs';
import * as hamgyong from './hamgyong-heritage.mjs';
import * as peace from './kae-peace.mjs';
import * as highland from './highland-sights.mjs';
import * as northwest from './northwest-heritage.mjs';
import * as ancientWest from './ancient-west.mjs';
import * as ridge from './mansu-ridge.mjs';
import * as moran from './moran-relics.mjs';
import * as rason from './northeast-coast.mjs';
import * as outings from './hwanghae-outings.mjs';
import * as plateau from './plateau.mjs';
import * as pyongan from './pyongan-relics.mjs';
import * as capital from './capital-places.mjs';
import * as eastern from './eastern-relics.mjs';
import * as forest from './forested-relics.mjs';
import * as tumuli from './koguryo-relics.mjs';
import * as hyang from './hyang-relics.mjs';
import * as songdo from './songdo-relics.mjs';
import * as hamgyongSites from './hamgyong-relics.mjs';
import * as westernTombs from './koguryo-west.mjs';
import * as railHalls from './rail-halls.mjs';
import * as hwanghaeSites from './hwanghae-relics.mjs';
import * as diamondSites from './diamond-relics.mjs';
import * as artsSites from './arts-places.mjs';
import * as retail from './retail-places.mjs';
import * as antiquity from './ancient-relics.mjs';
import * as leisure from './leisure-places.mjs';
import * as southwest from './southwest-relics.mjs';
import * as inland from './inland-relics.mjs';
import * as easttown from './easttown-relics.mjs';
import * as riverSites from './river-places.mjs';
import * as fortSites from './forts-relics.mjs';
import * as showSites from './show-places.mjs';
import * as hwangSites from './hwang-relics.mjs';
import * as templeSites from './temple-relics.mjs';
import * as ski from './masik-lifts.mjs';
import * as rajinSquare from './rajin-square.mjs';
import * as coastSites from './coast-places.mjs';
import * as haedongSites from './haedong-relics.mjs';
import * as kwansoSites from './kwanso-relics.mjs';
import * as songakSites from './songak-relics.mjs';
import * as sanSites from './san-relics.mjs';
import * as kogoSites from './kogo-relics.mjs';
import * as citySites from './city-places.mjs';
import * as crossingSites from './mansu-bridge.mjs';
import * as museumSites from './museum.mjs';
import * as shipSites from './pueblo.mjs';
import * as riverHalls from './river-halls.mjs';
import * as easternStone from './eastern-stone.mjs';
import * as royalGrounds from './royal-grounds.mjs';
import * as northernForts from './northern-forts.mjs';
import * as valleySights from './valley-sights.mjs';
import * as capitalHeritage from './capital-heritage.mjs';
import * as westernArt from './western-art.mjs';
import * as kaesongWalls from './kaesong-walls.mjs';
import * as eastGarden from './east-gardens.mjs';
import * as donghae from './donghae.mjs';
import * as seohae from './seohae.mjs';
import * as ancestors from './ancestors.mjs';
import * as mountainShrines from './mountain-shrines.mjs';
import * as tongsin from './tongsin.mjs';
import * as haedong from './haedong.mjs';
import * as songdoHeritage from './songdo-heritage.mjs';
import * as oldSites from './old-sites.mjs';
import * as sorae from './sorae.mjs';
import * as crags from './crags.mjs';
import * as streets from './munchon.mjs';
import * as inlandHeritage from './inland-heritage.mjs';
import * as strandHeritage from './strand-heritage.mjs';
import * as necropolis from './necropolis.mjs';
import * as namphoCentre from './nampho-centre.mjs';
import * as pyongsong from './pyongsong.mjs';
import * as tokchon from './tokchon.mjs';
import * as kimchaek from './kimchaek.mjs';
import * as koryoCarvings from './koryo-carvings.mjs';
import * as sunchonCentre from './sunchon-centre.mjs';
import * as huichon from './huichon.mjs';
import * as tanchon from './tanchon.mjs';
import * as kaechon from './kaechon.mjs';
import * as sinphoCentre from './sinpho-centre.mjs';
import * as kogoValley from './kogo-valley.mjs';
import * as kwanbuk from './kwanbuk.mjs';
import * as peaks from './peaks.mjs';
import * as westernCourts from './western-courts.mjs';
import * as songhwaAvenue from './songhwa-avenue.mjs';
import * as heritageDetail from './heritage-detail.mjs';
import * as industrialHistory from './industrial-history.mjs';
import * as westCarvings from './west-carvings.mjs';
import * as folkArts from './folk-arts.mjs';
import * as miraeRiverside from './mirae-riverside.mjs';
import * as pottery from './pottery.mjs';
import * as arts from './arts.mjs';
import * as atelier from './atelier.mjs';
import * as seacoast from './seacoast.mjs';
import * as estuary from './estuary.mjs';
import * as ridge22 from './ridge22.mjs';
import * as miraeScience from './mirae-science.mjs';
import * as tokwonAcademy from './tokwon-academy.mjs';
import * as unpyong from './unpyong.mjs';
import * as westCoast from './west-coast.mjs';
import * as oldMuseum from './old-museum.mjs';
import * as hungnamStation from './hungnam-station.mjs';
import * as songdoPavilion from './songdo-pavilion.mjs';
import * as ansimStupas from './ansim-stupas.mjs';
import * as riverBridges from './river-bridges.mjs';
import * as seopohang from './seopohang.mjs';
import * as amnokTheatre from './amnok-theatre.mjs';
import * as electronicsHall from './electronics-hall.mjs';
import * as habiro from './habiro.mjs';
import * as chongjinGallery from './chongjin-gallery.mjs';
import {chongjinTheatre} from './chongjin-theatre.mjs';
import {jangchonwon} from './jangchonwon.mjs';
import {chongjinWalk} from './chongjin-walk.mjs';
import {inpungwon} from './inpungwon.mjs';
import * as mokchong from './mokchong.mjs';
import * as frontier from './dmz-scenery.mjs';
import * as chongsan from './chongsan.mjs';
import * as villageHall from './village-hall.mjs';
import * as sportVillage from './sport-village.mjs';
import * as chongchunEast from './chongchun-east.mjs';
import * as courts from './chongchun-courts.mjs';
import * as stadium from './sosan-stadium.mjs';
import * as quarter from './hamhung-quarter.mjs';
import * as bowling from './gold-lane.mjs';
import * as ice from './river-ice.mjs';
import * as general from './general-hospital.mjs';
import * as hyesan from './hyesan-station.mjs';
import * as ryanggang from './ryanggang-river.mjs';
import * as hyesanSquare from './hyesan-square.mjs';
import * as songdowonShore from './songdowon-shore.mjs';
import * as songdowonAquarium from './songdowon-aquarium.mjs';
import * as songdowonField from './songdowon-field.mjs';
import * as songdowonHall from './songdowon-hall.mjs';
import * as rungnaPark from './rungna-park.mjs';
import * as rungnaWater from './rungna-water.mjs';
import * as daesongStore from './daesong-store.mjs';
import * as yokjonStore from './yokjon-store.mjs';
import * as hwasongHomes from './hwasong-homes.mjs';
import * as hwasonggak from './hwasonggak.mjs';
import * as sinuijuSquare from './sinuiju-square.mjs';
import * as maternity from './maternity.mjs';
import * as ophthalmic from './eye-hospital.mjs';
import * as chongchun from './chongchun-hotels.mjs';
import * as farmhomes from './hill-farm.mjs';
import * as changjon from './changjon-blocks.mjs';
import * as sunan from './sunan-terminal.mjs';
import * as kwangbok from './kwangbok-cycles.mjs';
const heritage = {
  ...chongsan,
  ...villageHall,
  ...sportVillage,
  ...chongchunEast,
  ...courts,
  ...stadium,
  ...quarter,
  ...bowling,
  ...ice,
  ...general,
  ...hyesan,
  ...ryanggang,
  ...hyesanSquare,
  ...songdowonShore,
  ...songdowonAquarium,
  ...songdowonField,
  ...songdowonHall,
  ...rungnaPark,
  ...rungnaWater,
  ...daesongStore,
  ...yokjonStore,
  ...hwasongHomes,
  ...hwasonggak,
  ...sinuijuSquare,
  ...maternity,
  ...ophthalmic,
  ...chongchun,
  ...farmhomes,
  ...changjon,
  ...sunan,
  ...kwangbok,
  ...frontier,
  ...habiro, ...chongjinGallery, chongjinTheatre, chongjinWalk, jangchonwon, inpungwon, ...mokchong,
  ...seopohang, ...amnokTheatre, ...electronicsHall,
  ...riverBridges,
  ...ansimStupas,
  ...hungnamStation, ...songdoPavilion,
  ...unpyong, ...westCoast, ...oldMuseum,
  ...tokwonAcademy,
  ...miraeScience,
  ...seacoast, ...estuary, ...ridge22,
  ...pottery, ...arts, ...atelier,
  ...miraeRiverside,
  ...industrialHistory, ...westCarvings, ...folkArts,
  ...westernCourts, ...songhwaAvenue, ...heritageDetail,
  ...kogoValley, ...kwanbuk, ...peaks,
  ...kaechon, ...sinphoCentre,
  ...sunchonCentre, ...huichon, ...tanchon,
  ...koryoCarvings,
  ...pyongsong, ...tokchon, ...kimchaek,
  ...namphoCentre,
  ...inlandHeritage, ...strandHeritage, ...necropolis,
  ...streets,
  ...crags,
  ...haedong, ...songdoHeritage, ...oldSites, ...sorae,
  ...tongsin,
  ...donghae, ...seohae, ...ancestors, ...mountainShrines,
  ...eastGarden,
  ...royalGrounds, ...northernForts, ...valleySights, ...capitalHeritage, ...westernArt, ...kaesongWalls,
  ...museumSites, ...shipSites, ...riverHalls, ...easternStone,
  ...crossingSites,
  ...ski,
  ...rajinSquare,
  ...riverSites, ...fortSites, ...showSites, ...hwangSites, ...templeSites, ...coastSites,
  ...haedongSites, ...kwansoSites, ...songakSites, ...sanSites, ...kogoSites, ...citySites,
  ...leisure, ...southwest, ...inland, ...easttown,
  ...retail, ...antiquity,
  ...hwanghaeSites, ...diamondSites, ...artsSites,
  ...hamgyongSites, ...westernTombs, ...railHalls,
  ...capital, ...eastern, ...forest, ...tumuli, ...hyang, ...songdo,
  ...moran, ...rason, ...outings, ...plateau, ...pyongan,
  ...parks, ...hamgyong, ...peace, ...highland, ...northwest, ...ancientWest, ...ridge,
  ...galleries, ...ports, ...lanes, ...trails, ...westCivic, ...sanctuaries, ...palace,
  ...arena, ...northeast, ...walls, ...monastery, ...sariwon, ...relics,
  ...palaces, ...paektu, ...kaecity, ...uphill, ...amrok, ...murals, ...metro,
  ...daesong, ...westTemples, ...diamond, ...koguryo, ...valley, ...falls,
  ...culture, ...ruins, ...coast, ...village, ...exhibition, ...hwang,
  ...historic, ...kaesong, ...temples, ...tombs, ...east, ...west, ...hill, ...ring,
};

// The offline check loads every source recipe without writing to public/.
// Keep the grouping here so the check follows exactly the build path.
export function modelGroups(sites) {
  const packs = [...new Set(sites.map(p=>p.pack).filter(Boolean))];
  return [
    ['models', sites.filter(s => !s.city), { ...riverfront, ...towers, ...venues, ...streetscape }],
    ['cities', sites.filter(s => s.city && !s.pack), { ...regional, ...stations }],
    ...packs.map(key => [key, sites.filter(s => s.pack===key), heritage]),
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { sites } = JSON.parse(inflateRawSync(readFileSync(file('atlas'))));
  const detailDir=new URL('../../public/north/detail/',import.meta.url);
  mkdirSync(detailDir,{recursive:true});
  const active=new Set();
  function writeDetail(bytes){
    const data=deflateRawSync(detailPlanes(bytes),{level:9});
    if(!bytes.equals(unpackDetail(inflateRawSync(data))))throw Error('KP detail did not round trip');
    const digest=createHash('sha256').update(data).digest('hex').slice(0,16);
    active.add(digest+'.bin');
    writeFileSync(file('detail/'+digest),data);
    return digest;
  }
  for (const [key, group, recipes] of modelGroups(sites)) {
    const data = packModels(group, recipes, writeDetail);
    writeFileSync(file(key), data);
    console.log(key, 'bytes', data.length);
  }
  for(const f of readdirSync(detailDir)){
    if(/^[0-9a-f]{16}\.bin$/.test(f)&&!active.has(f))unlinkSync(new URL(f,detailDir));
  }
}
