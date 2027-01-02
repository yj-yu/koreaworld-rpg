import assert from 'node:assert/strict';
import { source as deskServices, attach as attachDesks } from '../public/journey/regional-pass/desks/services.js';
import { source as deskRegister, validate as validateDesks } from '../public/journey/regional-pass/desks/register.js';
import { regions as campRegions, validate as checkCamps } from '../public/journey/trails/camps/catalog.js';
import { areas as mealAreas } from '../public/journey/meals/areas.js';
import { pageUrl as mealUrl, menu as readMenu } from '../public/journey/meals/menu.js';
import { provinces as villageRegions } from '../public/journey/rural/villages/catalog.js';
import { files as villageRideFiles } from '../public/journey/rural/villages/ride-files.js';
import { matchPage as checkVillageRides } from '../public/journey/rural/villages/ride-data.js';
import { validate as checkVillages } from '../public/journey/rural/villages/directory.js';
import { regions as waterRegions, pageUrl as irrigationPage, records as waterRows } from '../public/journey/waterways/catalog.js';
import { districtRows as heritageRows } from '../public/journey/local-heritage/catalog.js';
import { regions as marketRegions, checkPage as checkMarkets } from '../public/journey/daily-markets/catalog.js';
import { pages as marketParking } from '../public/journey/daily-markets/parking-files.js';
import { bindLots } from '../public/journey/daily-markets/parking-data.js';
import { xz as marketXZ } from '../scripts/lib/korea-cells.mjs';
import { tours } from '../public/journey/tour-index.js';
import { libraryAreas } from '../public/journey/reading-areas.js';
import { libraryRows as readingRows } from '../public/journey/reading-catalog.js';
import { FILES as STOREFRONTS } from '../public/props-ext/storefronts.js';
import { BOARDS, STREETS } from '../public/props-ext/street-areas-list.js';
import { SIGNED } from '../public/props-ext/street-signs-list.js';
import { PLACES } from '../public/industry/places.js';
import { parkBuses } from '../public/app-ext/regional/district/park-bus-index.js';
import { STATIONS } from '../public/powersites/places.js';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { urls as ruralFiles } from '../public/app-ext/regional/district/rural-index.js';
import { urls as villageFiles } from '../public/app-ext/regional/district/village-index.js';
import { sheets as atlasSheets } from '../public/ui/atlas-sheets.js';
import { regions as historyRegions } from '../public/journey/community-decades/regions.js';
import { checkPage as checkHistory } from '../public/journey/community-decades/round.js';
import { districts as hallDistricts } from '../public/journey/village-halls/catalog.js';
import { stopPages as hallStopPages } from '../public/journey/village-halls/stop-pages.js';
import { linkStops as linkHallStops } from '../public/journey/village-halls/stops.js';
import { validate as checkHalls } from '../public/journey/village-halls/core.js';
import { REGIONS } from '../public/traffic-ext/bases.js';
import { railSources } from '../public/journey/connection-onward-core.js';
import { areas as connectionAreas } from '../public/journey/connection-index.js';
import { townshipHubs,villageHubs } from '../public/journey/township-index.js';
import { districts as arrivalDistricts } from '../public/journey/township-arrivals/districts.js';
import { checkDistrict as checkArrivals } from '../public/journey/township-arrivals/core.js';
import { pages as storagePages } from '../public/journey/trails/storage/pages.js';
import { readAreas as storageAreas, readSites as storageSites } from '../public/journey/trails/storage/catalog.js';
import { areas as cycleAreas } from '../public/journey/trails/cycle-roads/areas.js';
import { decode as decodeCycleRoads } from '../public/journey/trails/cycle-roads/catalog.js';
import { regions as parcelRegions, postalGroups } from '../public/countryside/town/postal-pages.js';
import { regions as sportsRegions, validate as validateSports } from '../public/journey/trails/sports/catalog.js';
import { packs as trailTransitPacks, servedKeys } from '../public/journey/trail-transit/packs.js';
import { pages as dockPages } from '../public/phone/dock-pages.js';
import { districts as libraryDistricts } from '../public/journey/library-bus-index.js';
import { districts as schoolDistricts } from '../public/journey/school-bus-index.js';
import { loadWorkerData } from '../src/worker-init-data.js';
import { createArchPool } from '../src/arch-instancing.js';
import { CHUNK_MAGIC, CHUNK_VERSION, chunkCoords, chunkKey } from '../src/chunk-format.js';
import { setSeoulDistricts, setSeoulDistrictBoundaries } from '../src/districts.js';
import { setHanRiverData } from '../src/hanriver.js';
import { setNpcTemplates } from '../public/npc/core.js';
import { HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { Scene } from '../src/three-ns.js';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a); // [6c7b890f] 워커가 전역 postMessage 직접 호출

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = name => JSON.parse(read('public/data/' + name));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.length > 0;
const rows = (value, check) => Array.isArray(value) && value.length > 0 && value.every(check);
const tuple = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite);
const record = (value, check) => object(value) && rows(Object.values(value), check);
const location = value => object(value) && Number.isFinite(value.lat) && Number.isFinite(value.lon);
const labeled = value => location(value) && text(value.name) && text(value.gu);
const hash = value => createHash('sha256').update(value).digest('hex');
const color = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);

function files(dir, extensions) {
  return readdirSync(new URL(dir + '/', root), { withFileTypes: true }).flatMap(entry => {
    const path = dir + '/' + entry.name;
    return entry.isDirectory() ? files(path, extensions) : extensions.test(entry.name) ? [path] : [];
  });
}

// Fetch entry points, including imports of shared URL constants. The only archived reader
// is world.js: its monolithic source is generated into data/, outside public/.
// 빌드 단계 소비자: 이 데이터는 런타임이 받지 않고 빌드 스크립트가 읽어 chunks/bake.json 행으로 구움(따릉이 대여소,공원,한강공원)
const buildConsumers = {
  'local-heritage/index.json': ['public/journey/local-heritage/load.js'],
  'regional-pass/atlas.json': ['public/journey/regional-pass/atlas-index.js'],
  'regional-pass/port-yeosu.json': ['public/journey/regional-pass/port-extra.js'],
  'regional-pass/transit-bus.json': ['public/journey/regional-pass/transit-extra.js'],
  'regional-pass/market-circuits.json': ['public/journey/regional-pass/market-extra.js'],
  'regional-pass/heritage-tourism.json': ['public/journey/regional-pass/heritage-extra.js'],
  'cycle-atlas/sites.json': ['public/journey/cycle-atlas/register.js'],
  'regional-pass/heritage-trails.json': ['public/journey/regional-pass/heritage-extra.js'],
  'regional-pass/summits.json': ['public/journey/regional-pass/summits.js'],
  // Survey layers outside Seoul (data/ngii/README.md). Each index is found from the module that reads the packs.
  'safety-zones/index.json': ['public/structs/safety-zones/page.js'],
  'regional-street-trees/index.json': ['scripts/bake-regional-street-trees.mjs'],
  'road-marks/index.json': ['public/traffic-ext/road-marks/source.js'],
  'regional-footways/index.json': ['public/structs/footways/page.js'],
  'grounds/index.json': ['public/grounds/store.js'],
  'regional-speed/index.json': ['scripts/bake-regional-speed.mjs'],
  'regional-signals/index.json': ['scripts/build-regional-signals.mjs'],
  'regional-turns/index.json': ['scripts/bake-regional-turns.mjs'],
  'enforcement/index.json': ['scripts/bake-enforcement-cameras.mjs'],
  'road-furniture/index.json': ['public/props-ext/road-furniture-tiles.js'],
  'credits.json': ['scripts/credits.mjs'], // written there, read by public/ui/menu.js and public/project/index.html
  'ddareungi-parks.json': ['scripts/bake-bike-parks.mjs'],
  'energy/power-plants.json': ['public/energy/plants.js', 'scripts/bake-power-plants.mjs'], // fetched when the place search first opens
  'hanriver-parks.json': ['scripts/bake-bike-parks.mjs'],
  'seoul-parks.json': ['scripts/bake-bike-parks.mjs', 'scripts/import-nemotron-personas.mjs'],
  // 디지털 트윈 패널(번들 밖, public/twin): 출처 목록은 손으로, 검증표는 scripts/build-twin-validation.mjs 가 굽는다
  'twin/sources.json': ['public/twin/twin.js'],
  'twin/validation.json': ['public/twin/twin.js', 'scripts/build-twin-validation.mjs'],
  'turn-bans.json': ['public/carjack/street-traffic.js'],
  'road-lanes.json': ['public/carjack/street-traffic.js', 'scripts/build-road-paint.mjs', 'scripts/match-osm-lanes.mjs'],
  'seoul-emergency.json': ['public/carjack/carjack.js', 'scripts/bake-seoul-bases.mjs'], // hospitals of the player's own 119 jobs, and the names missing from the city's list
  'stop-signs.json': ['public/props-ext/stop-signs.js'],
  'median-stops.json': ['public/props-ext/median-stops.js'],
  'height-bars.json': ['public/props-ext/height-bars.js'],
  'lift-gates.json': ['public/props-ext/lift-gates.js'],
  'parking-entrances.json': ['public/props-ext/parking-entrances.js'],
  'route-shields.json': ['public/props-ext/route-shields.js'],
  'exit-signs.json': ['public/props-ext/exit-signs.js'],
  'speed-limits.json': ['public/carjack/street-traffic.js'],
  'bus-lane-roads.json': ['public/traffic-ext/autopilot.js'],
  // 역 가까이에서 낮 일과가 있는 이름 있는 시민 (scripts/build-spawn-pool.mjs)
  'npc/spawn-pool.json': ['public/npc/national-citizens.js', 'scripts/build-who-deck.mjs'],
  'npc/citizen-areas.json': ['public/npc/national-citizens.js'],
  // 그 시민들의 활동, 직업, 마음 모형 입력 (scripts/build-who-pick.mjs). 시작 화면 묶음 public/who에 들어간다
  'npc/who-pick.json': ['scripts/build-who-deck.mjs'],
  'junction-gantries.json': ['public/structs/tunnels.js'],
  'npc/places.json': ['public/npc/npc-places.js'],
  // 산책, 운동을 가는 실제 공원 (scripts/bake-npc-parks.mjs)
  'npc/parks.json': ['public/npc/leisure-places.js'],
  'npc/life.json': ['public/npc/life-spawn.js'],
  'npc/stories.json': ['public/npc/npc-ui.js'],
  // 시정 대시보드(번들 밖, research/seoulsim/governance.mjs 가 굽는다)
  'gov/seoul-gov.json': ['public/gov/gov.js'],
  'gov/korea-gov.json': ['public/gov/gov.js', 'public/npc/npc-sim.js', 'public/npc/capacity-window.js'],
  'korea-demography.json': ['public/npc/capacity-window.js'],
  // 사회문제 실험실(번들 밖, research/seoulsim/social.mjs 가 굽는다)
  'social/seoul-social.json': ['public/social/social.js'],
  'social/korea-social.json': ['public/social/social.js'],
  'social/seoul-social-cells.json': ['public/social/social-boot.js'],
  'npc/social.json': ['public/npc/npc-sim.js'],
  'npc/psyche.json': ['public/npc/psyche.js', 'public/whatif/whatif.js'],
  // 깃든 하루 장면과 선택 (번들 밖 public/god/vignette.js, docs/STORY.md)
  'god/vignettes.json': ['public/god/vignette.js'],
  // 깃든 사람의 오늘 소원 (번들 밖 public/god/wish.js)
  'god/wishes.json': ['public/god/wish.js'],
  // The letter and the diary share the same on-demand catalog.
  'god/prayers.json': ['public/god/after-wish.js'],
  // 이어지는 이야기 (번들 밖 public/god/day.js)
  'god/stories.json': ['public/god/day.js'],
  // 폰 피드: 시뮬레이션 세계의 창 (번들 밖 public/phone/feed.js)
  'phone-feed.json': ['public/phone/feed.js'],
  'npc/ko-personas-tables.json': ['public/npc/national-citizens.js', 'public/npc/npc-sim.js'],
  'npc/korea-capacity.json': ['public/npc/capacity-window.js'],
  // 서울 밖 대도시 맥박: news.js가 korea.json pulses 목록으로 'data/news/pulse-' + id 를 읽는다
  'news/pulse-busan.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-daegu.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-incheon.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-gwangju.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-daejeon.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-ulsan.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-suwon.json': ['scripts/bake-korea-pulses.mjs'],
  'news/pulse-changwon.json': ['scripts/bake-korea-pulses.mjs'],
  'economy/base.json': ['public/economy/economy.js', 'public/npc/npc-sim.js'],
  'economy/national.json': ['public/economy/economy.js', 'public/npc/capacity-window.js'],
  // 서울시 교차로 원자료 -> intersections.json(신호등 교차로명판)
  'seoul-intersections-raw.json': ['scripts/build-intersections.mjs'],
  // 폰 AI 신의 시선 앱 및 외부 에이전트용 저장소/한국 통계 컨텍스트
  'repo-context.json': ['public/phone/ai.js'],
  'cheonggye-track.json': ['public/props-ext/cheonggye-stream.js'], // cycle tracks and railings above the stream
  'riverside-cycle.json': ['public/props-ext/riverside-cycle.js'], // cycle path from Gosanja Bridge to Ttukseom
};
for (const url of ruralFiles) {
  const name = 'rural-rides/'+url.pathname.split('/').at(-1);
  assert.match(name,/^rural-rides\/[1-9]\d*-\d+\.json$/);
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).v,1);
  buildConsumers[name] = ['public/app-ext/regional/district/rural-index.js'];
}
for (const url of villageFiles) {
  const name = 'village-rides/'+url.pathname.split('/').at(-1);
  assert.match(name,/^village-rides\/[1-9]\d*-\d+\.json$/);
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).v,1);
  buildConsumers[name] = ['public/app-ext/regional/district/village-index.js'];
}
for (const [file, paths] of Object.entries(buildConsumers)) for (const path of paths) assert.ok(read(path).toString().includes(`${file}'`), `${path} must read data/${file}`);
const staticConsumers = {
  'cableways/ropeways.json': ['public/cableways/index.js'],
  'cableways/rail-bikes.json': ['public/cableways/rails/index.js'],
  'regional-docks.json': ['public/phone/phone.js'],
  // The phone, nearby shops and residents share the same city menu and age fares.
  'city-interact.json': ['public/lib/city-rules.js'],
  // 휴대폰 택시 앱의 시계외 할증(lib/taxi-out.js)이 시군구 중심점을 읽는다
  'gov/korea-gov.json': ['public/phone/phone.js'],
  'arch-shaders.json': ['src/arch-instancing.js'],
  'avatar-meta.json': ['public/avatar/avatar.js'],
  'base-buildings/seoul.json': ['src/streamer.js'], // the same file is read by public/traffic-ext/base-buildings.js
  'building-archetypes.json': ['src/arch-instancing.js'],
  'building-colors.json': ['public/props-ext/sign-extras.js', 'src/worker-init-data.js'],
  'seongbukcheon.json': ['public/npc/npc.js', 'src/seoul-boot.js'], // second channel of src/cheonggyecheon.js
  'seongbukcheon-trees.json': ['public/props-ext/stream-trees.js'], // rows of trees beside it
  'cheonggyecheon.json': ['public/npc/npc.js', 'src/seoul-boot.js'], // npc.js: far crowd lines on the stream walkways (stream-walks.js)
  'seoul-metro-hours.json': ['public/npc/npc.js'], // npc.js loads it for regional-crowd stationHourF (Seoul exits by station and hour, OA-12252)
  'seoul-bus-stop-hours.json': ['public/npc/npc.js'], // npc.js loads it for regional-crowd busStopF (Seoul shelter lines by stop and hour, OA-12913)
  'citizens/curves.json': ['public/npc/npc.js'],
  'tunnel-roads.json': ['src/lazy-entry.js'],
  'road-links.json': ['src/lazy-entry.js'],
  'side-roads.json': ['src/lazy-entry.js'],
  'turn-links.json': ['src/lazy-entry.js'],
  'community.json': ['src/worker-init-data.js'],
  'fleet-meta.json': ['public/carjack/parts.js', 'src/fleet/models.js'],
  'apt-dong-numbers.json': ['public/props-ext/sign-extras.js'],
  'stars-bsc5.json': ['src/environment.js'],
  'guide-sign-dests.json': ['src/props/guide-signs.js'],
  'guide-masts.json': ['src/props/guide-signs.js'],
  'han-river.json': ['src/seoul-boot.js'],
  'hangang-lanes.json': ['public/hanriver/han-water.js'],
  'hangang-water.json': ['public/hanriver/han-water.js'],
  'hangang-park-houses.json': ['public/hanriver/park-houses.js'],
  'hangang-pools.json': ['public/hanriver/han-water.js'],
  'korea-atlas.json': ['public/app-ext/korea-stream.js'],
  'kr-dong-points.json': ['src/main.js'],
  'landmark-tree-clear.json': ['src/worker-init-data.js'],
  'landmarks-meta.json': ['src/landmarks/index.js'],
  'npc/seoul-citizens.json': ['public/npc/npc.js'],
  'npc/korea-capacity.json': ['public/npc/npc.js'],
  'npc/routines.json': ['public/npc/npc.js'],
  'npc/templates.json': ['public/npc/npc.js'],
  'phone.json': ['public/phone/phone.js'],
  'demography.json': ['public/population/population.js'],
  'life.json': ['public/life/life.js'],
  'life-ui.json': ['public/life/life-ui.js'],
  'korea-demography.json': ['public/population/population.js'],
  'news/events.json': ['public/news/news.js'],
  'news/pulse.json': ['public/news/news.js'],
  'news/korea.json': ['public/news/news.js'],
  'quests-catalog.json': ['public/quests/quests.js'],
  'racing-circuits.json': ['public/racing/racing.js'],
  'racing-lines.json': ['public/racing/cup.js'],
  'racing-maps.json': ['public/racing/racing.js'],
  'racing-meta.json': ['public/racing/racing.js'],
  'road-names/index.json': ['src/traffic/index.js'],
  'intersections.json': ['src/traffic/index.js'],
  'sign-brands.json': ['src/streamer.js'],
  'roof-records.json': ['src/walking.js'],
  'rooftop-props-meta.json': ['src/props/rooftop-props.js'],
  'prop-levels.json': ['src/props/rooftop-props.js'],
  'intermodal/directory.json': ['public/phone/intermodal/load.js'],
  'seoul-community-props.json': ['src/props/rooftop-props.js'],
  'seoul-district-boundaries.json': ['src/seoul-boot.js'],
  'seoul-dongs.json': ['src/seoul-boot.js'],
  // 서울 소방서, 경찰서, 병원 자리 (번들 밖 public/traffic-ext/dispatch.js 도 읽음)
  'seoul-bases.json': ['src/traffic/index.js'], // public/traffic-ext/dispatch.js도 읽음
  'seoul-markets.json': ['public/news/news.js', 'public/npc/npc.js', 'src/props/rooftop-props.js'],
  'school-zones.json': ['src/streamer.js', 'src/traffic/index.js'],
  'estate-gates.json': ['public/props-ext/estate-gates.js'],
  'market-directory.json': ['public/journey/market-directory.js'],
  'market-gates-seoul.json': ['public/props-ext/market-gates-seoul.js'],
  'seoul-small-parks.json': ['public/props-ext/small-parks-seoul.js'],
  // 서울 공영차고지에 세워 둔 버스와 마당 테두리(테두리는 scripts/paint-bus-depots.mjs도 읽는다)
  'bus-depots.json': ['public/props-ext/bus-depots.js'],
  'han-parks.json': ['public/props-ext/park-planting.js'],
  'seoul-park-boundaries.json': ['src/props/park-props.js'],
  'seoul-streams.json': ['src/props/rooftop-props.js'],
  'streamer-shaders.json': ['src/seoul-boot.js'],
  'subway-meta.json': ['src/subway.js'],
  'subway-stations.json': ['public/app-ext/large-map.js', 'src/main.js'], // rooftop-props 역 소품은 빌드 단계(scripts/bake-street-props.mjs)로
  'tower-names.json': ['public/props-ext/sign-extras.js'],
  'power-grid.json': ['public/props-ext/power-lines.js'],
  'regional-trains.json': ['public/props-ext/timetable/store.js'],
  'small-stations.json': ['public/props-ext/small-stations/data.js'],
  'airports/domestic-flights.json': ['public/airports/timetable.js'],
  'airports/international-flights.json': ['public/airports/timetable.js'],
  'port-freight.json': ['public/traffic-ext/freight.js'],
  'korea-highway.json': ['src/traffic/index.js'],
  'peninsula.json': ['src/map.js'],
  'seoul-labels.json': ['public/app-ext/large-map.js'],
  'regional-names.json': ['public/app-ext/regional-atlas.js'],
  'regional/index.json': ['public/app-ext/regional-atlas.js'],
  'lot-gates.json': ['src/traffic/index.js'],
  'bus-boards.json': ['public/props-ext/bus-boards.js'],
  // 서울시 가로 쓰레기통 (OA-15069, scripts/build-seoul-street-bins.py)
  'seoul-street-bins.json': ['src/props/rooftop-props.js'],
  // 서울 실제 버스 노선,배차,정류소 승하차와 지하철 시간표,역 승하차 (scripts/build-seoul-transit-real.mjs, 길거리 버스 번호는 public/carjack/street-traffic.js 도 읽음)
  'seoul-bus-real.json': ['public/phone/phone.js'],
  'regional-decks/index.json': ['public/structs/deck-survey/page.js'],
  'railways.json': ['public/props-ext/railways.js'],
  'korea-bus-stops.json': ['public/props-ext/korea-stops.js'],
  'myeongdong-street.json': ['public/props-ext/myeongdong-street.js'],
  'hongdae-street.json': ['public/props-ext/myeongdong-street.js'],
  'sharosu-street.json': ['public/props-ext/myeongdong-street.js'],
  'traffic-meta.json': ['src/traffic/index.js'],
  // 길거리,빼앗은 순찰차 무늬 판과 교통 차 운전석 문 (scripts/bake-fleet-models.mjs)
  'traffic-parts.json': ['public/carjack/parts.js'],
  'parked-tiles.json': ['src/traffic/index.js'],
  'worker-tables.json': ['src/worker-init-data.js'],
  'world-static.json': ['src/seoul-boot.js'],
  'world.json': ['src/world.js'],
  'country/fivedays.json': ['public/npc/npc.js'],
  'deck-ends.json': ['public/structs/road-structs.js'],
  'pier-veto.json': ['public/structs/road-structs.js'],
  'skywalks/footbridges.json': ['public/skywalks/index.js'],
  'caves/caves.json': ['public/caves/index.js'],
  'forest-street-trees.json': ['public/props-ext/stream-trees.js'],
  'sailgu-street-trees.json': ['public/props-ext/stream-trees.js'],
};
const sources = ['public/journey/market-directory.js', 'public/lib/city-rules.js',
  'public/cableways/index.js', 'public/cableways/rails/index.js', 'public/caves/index.js',
  ...files('src', /\.(?:js|mjs)$/), 'public/hanriver/park-houses.js', 'public/carjack/parts.js', 'public/props-ext/stream-trees.js', 'public/props-ext/estate-gates.js', 'public/props-ext/bus-depots.js', 'public/app-ext/korea-stream.js', 'public/structs/deck-survey/page.js', 'public/app-ext/regional-atlas.js', 'public/app-ext/large-map.js', 'public/phone/phone.js', 'public/npc/npc.js', 'public/avatar/avatar.js', 'public/news/news.js', 'public/population/population.js', 'public/life/life.js', 'public/life/life-ui.js', 'public/props-ext/sign-extras.js', 'public/props-ext/park-planting.js', 'public/props-ext/power-lines.js', 'public/props-ext/timetable/store.js', 'public/props-ext/small-stations/data.js', 'public/traffic-ext/freight.js', 'public/props-ext/bus-boards.js', 'public/props-ext/railways.js', 'public/props-ext/korea-stops.js', 'public/props-ext/market-gates-seoul.js', 'public/props-ext/small-parks-seoul.js', 'public/props-ext/myeongdong-street.js', 'public/quests/quests.js', 'public/racing/cup.js', 'public/racing/racing.js', 'public/hanriver/han-water.js', 'public/structs/road-structs.js', 'public/airports/timetable.js', 'public/skywalks/index.js'].map(path => [
  path, read(path).toString().replace(/^\s*\/\/.*$/gm, ''),
]);
const timetableLoader = 'public/phone/intermodal/load.js';
sources.push([timetableLoader, read(timetableLoader).toString()]);
const urls = new Map();
for (const [, source] of sources) {
  // A build may read a packed copy (scripts/pack-chunks-v2.mjs): the source file is the contract.
  for (const [, name, file] of source.matchAll(/\bconst\s+(\w+)\s*=\s*(?:import\.meta\.env\?\.PROD\s*\?\s*['"][^'"]+['"]\s*:\s*)?['"]data\/([^'"]+\.json)['"]/g)) urls.set(name, file);
}
// A loader may first resolve a URL to key its in-flight request cache.
const observed = new Map();
for (const [path, source] of sources) {
  const calls = /\b(?:fetch|ask|getJ|assetUrl|fetchWorkerJson|readTable|new\s+URL)\s*\(\s*(?:(?:new\s+URL|assetUrl)\(\s*)?(?:['"`](?:\.\.\/)*data\/([^'"`]+\.json)['"`]|(\w+)\b)/g;
  for (const [, direct, symbol] of source.matchAll(calls)) {
    const file = direct || urls.get(symbol);
    if (!file) continue;
    if (!observed.has(file)) observed.set(file, new Set());
    observed.get(file).add(path);
  }
}
assert.deepEqual(Object.fromEntries([...observed].map(([key, paths]) => [key, [...paths].sort()])), staticConsumers);
// The hiking and cycling atlas loads its pages by content key. Check the
// entire manifest here, and leave unrelated files for the general inventory.
const trailAtlas = json('trails/index.json');
assert.equal(trailAtlas.version, 1);
assert.ok(Array.isArray(trailAtlas.routes) && trailAtlas.routes.length);
const trailPages = new Set(['trails/index.json']);
for (const route of trailAtlas.routes) {
  assert.ok(Array.isArray(route.pages) && route.pages.length);
  for (const key of route.pages) {
    assert.match(key, /^[a-f0-9]{16}$/);
    const page = 'trails/' + key + '.json';
    assert.ok(!trailPages.has(page), 'multiple owners for ' + page);
    trailPages.add(page);
  }
}
const trailReader = 'public/trails/reader.js';
const loader = read(trailReader).toString();
assert.ok(loader.includes("'../data/trails/index.json'") && loader.includes("'../data/trails/' + key + '.json'"));
const consumers = {
  ...staticConsumers,
  ...Object.fromEntries([...trailPages].map(path => [path, [trailReader]])),
};
// public/nature modules read data/nature/<module>.json through env.json (public/nature/index.js): every file has its module
const industryJson = files('public/data', /\.json$/).map(path => path.slice('public/data/'.length)).filter(name => name.startsWith('industry/'));
const powerJson = files('public/data', /\.json$/).map(path => path.slice('public/data/'.length)).filter(name => name.startsWith('powersites/'));
const natureJson = files('public/data', /\.json$/).map(path => path.slice('public/data/'.length)).filter(name => name.startsWith('nature/'));
// The regional planner loads only packs named in its manifest.
const busIndex = 'regional-transit/index.json';
const busAreas = json(busIndex).regions;
assert.ok(busAreas.length && busAreas.every(a => /^[a-z0-9_-]+$/.test(a.id) && text(a.name) && tuple(a.bbox, 4)));
assert.equal(new Set(busAreas.map(a => a.id)).size, busAreas.length);
const busReader = 'public/phone/transit/controller.js';
const busSource = read(busReader).toString();
assert.ok(busSource.includes("'data/regional-transit/'") && busSource.includes("directory + 'index.json'"));
assert.ok(busSource.includes("directory + id + '.json'"));
consumers[busIndex] = [busReader];
for (const area of busAreas) {
  const file = 'regional-transit/' + area.id + '.json';
  assert.ok(!Object.hasOwn(consumers, file), 'duplicate bus manifest entry ' + file);
  const pack = json(file);
  assert.deepEqual([pack.id, pack.name, pack.stops.length, pack.routes.length],
    [area.id, area.name, area.stops, area.routes], 'regional directory mismatch for ' + file);
  consumers[file] = [busReader];
}

// Rock peaks share one module: rock-domes.js names each set (`file: 'maisan'`) and reads data/nature/<file>.json.
const peaks = [...readFileSync('public/nature/rock-domes.js', 'utf8').matchAll(/file: '([\w-]+)'/g)].map(m => `nature/${m[1]}.json`);
// Granite crags share crags.js: PLACES names each mountain and reads data/nature/crags-<name>.json.
peaks.push(...Object.keys((await import('../public/app-ext/crags.js')).PLACES).map(k => `nature/crags-${k}.json`));
// pageFor produces one byte. Every possible query bucket needs a file,
// even when a release has no places for a particular prefix.
const natureReader = 'public/app-ext/nature-search.js';
assert.ok(read(natureReader).toString().includes("'data/nature-search/' + plan.page + '.json'"));
const { pageFor: naturePage } = await import('../public/app-ext/nature-query.js');
for (let byte = 0; byte < 256; byte++) {
  const page = byte.toString(16).padStart(2, '0');
  const path = 'nature-search/' + page + '.json';
  const [districts, groups] = json(path);
  assert.ok(Array.isArray(districts) && record(groups, text), path);
  for (const key of Object.keys(groups)) assert.equal(naturePage(key), page, key + ' in ' + path);
  consumers[path] = [natureReader];
}
for (const name of peaks) assert.ok(natureJson.includes(name), `${name} of rock-domes.js exists`);
assert.deepEqual(industryJson.map(name => name.slice(9, -5)), PLACES.map(([id]) => id).sort(), 'one plan for every complex of industry/places.js');
assert.deepEqual(powerJson.map(name => name.slice(11, -5)), STATIONS.map(([id]) => id).sort(), 'one plan for every station of powersites/places.js');
for (const name of natureJson) if (!peaks.includes(name)) assert.ok(readFileSync(`public/${name.replace(/json$/, 'js')}`, 'utf8').includes(name), `${name} is read by its module`);
// public/sights modules fetch data/sights/<module>.json when the player comes near: every file has its module
const sightJson = files('public/data', /\.json$/).map(path => path.slice('public/data/'.length)).filter(name => name.startsWith('sights/'));
for (const name of sightJson) assert.ok(readFileSync(`public/${name.replace(/json$/, 'js')}`, 'utf8').includes(name), `${name} is read by its module`);
// public/countryside reads data/country: the index of the village tiles in villages.js, the list of a theme in its own index.js
const COUNTRY = { 'country/index.json': 'villages.js', 'country/harbours.json': 'harbour/index.js', 'country/birds.json': 'birds/index.js', 'country/towns.json': 'town/index.js', 'country/ranches.json': 'animals/index.js',
  'country/temples.json': '../temples/theme.js',
  'country/cemeteries.json': 'cemetery/index.js', 'country/springs.json': 'springs/index.js', 'country/gardens.json': '../gardens/theme.js', 'country/works.json': 'works/index.js', 'country/irrigation.json': 'irrigation/index.js', 'country/ponds.json': 'ponds/index.js', 'country/houses.json': 'houses/index.js', 'country/substations.json': 'substation/index.js', 'country/fivedays.json': '../fivedays/theme.js', 'country/fivedays-pitches.json': '../fivedays/theme.js', 'country/retreats.json': '../retreats/theme.js', 'country/beaches.json': '../beaches/places.js' };
for (const [id,url] of Object.entries(parkBuses)) {
  assert.match(id,/^[1-9]\d*$/);
  const name = 'park-buses/'+id+'.json';
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).district,Number(id));
  buildConsumers[name] = ['public/app-ext/regional/district/park-bus-index.js'];
}
const countryJson = files('public/data/country', /\.json$/).map(path => path.slice('public/data/'.length));
COUNTRY['country/fishing-survey.json'] = 'harbour/survey.js';
COUNTRY['country/fair-errands.json'] = '../journey/errand-core.js';
COUNTRY['country/fair-errands-east.json'] = '../journey/errand-core.js';
COUNTRY['country/fair-errands-south.json'] = '../journey/errand-core.js';
COUNTRY['country/crop-trail.json'] = '../journey/crops/view.js';
COUNTRY['country/freight.json'] = 'freight/index.js';
COUNTRY['country/workshops.json'] = 'workshops/index.js';
COUNTRY['country/zoos.json'] = '../zoos/theme.js';
COUNTRY['country/termini.json'] = 'termini/index.js';
COUNTRY['country/relics.json'] = 'relics/index.js';
COUNTRY['country/yard-records.json'] = 'town/yard-guide.js';
COUNTRY['country/crafts.json'] = '../workshops-kr/theme.js';
for (const name of countryJson) assert.ok(readFileSync(`public/countryside/${COUNTRY[name]}`, 'utf8').includes(name.slice('country/'.length)), `${name} is read by its module`);
for (const [province, url] of parcelRegions) {
  const name = 'parcel-codes/' + url.pathname.split('/').at(-1);
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), 'duplicate postal record page');
  postalGroups(json(name), province);
  buildConsumers[name] = ['public/countryside/town/postal-pages.js'];
}
// public/visit/east/ski reads data/ski/<resort>.json when the player comes near (scripts/ski/resort.py): Yongpyong by itself, the others named in the list of places
const skiJson = files('public/data/ski', /\.json$/).map(path => path.slice('public/data/'.length)), skiList = readFileSync('public/visit/east/list.js', 'utf8');
assert.ok(readFileSync('public/visit/east/ski/index.js', 'utf8').includes('data/ski/${id}.json') && skiJson.includes('ski/yongpyong.json'));
for (const name of skiJson) assert.ok(name === 'ski/yongpyong.json' || skiList.includes(`['${name.slice(4, -5)}',`), `${name} is a place of the list`);
for (const [region, , url] of campRegions) {
  const name = 'camp-fields/' + url.pathname.split('/').pop();
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), 'duplicate camping page');
  checkCamps(json(name), region);
  buildConsumers[name] = ['public/journey/trails/camps/catalog.js'];
}
// Load only registered product pages. A five-day market calendar cannot substitute for a province.
const trailStages = new Set(servedKeys);
for (const [index, url] of Object.entries(trailTransitPacks)) {
  const name = 'trail-transit/' + index + '.json';
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  const pack = json(name);
  assert.equal(pack.version, 1);
  for (const key of Object.keys(pack.stages)) {
    assert.ok(trailStages.delete(key), 'duplicate or unexpected bus stage ' + key);
  }
  buildConsumers[name] = ['public/journey/trail-transit/packs.js'];
}
assert.equal(trailStages.size, 0, 'missing trail bus stages');
for (const [province, url] of marketRegions) {
  const name = 'daily-markets/' + url.pathname.split('/').pop();
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), 'duplicate market page');
  const page = checkMarkets(json(name), province);
  buildConsumers[name] = ['public/journey/daily-markets/catalog.js'];
  const parking = name.replace('daily-markets/', 'market-parking/');
  assert.equal(marketParking.get(province)?.href, new URL('../public/data/' + parking, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, parking), 'duplicate market parking page');
  const toXZ = (lat, lon) => marketXZ(lon, lat);
  const markets = page.rows.map(([name,, lat, lon]) => {
    const [x, z] = toXZ(lat / 1e6, lon / 1e6);
    return { name, x, z };
  });
  bindLots(json(parking), province, markets, toXZ);
  buildConsumers[parking] = ['public/journey/daily-markets/parking-files.js'];
}
for (const [key] of waterRegions) {
  const name = 'irrigation/' + key + '.json';
  assert.equal(irrigationPage(key).href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers,name), 'duplicate irrigation page');
  waterRows(json(name),key);
  buildConsumers[name] = ['public/journey/waterways/catalog.js'];
}
// One heritage page can serve multiple districts. Resolve each district
// through the same catalog entry that drives the lazy mobile loader.
const heritageIndex = json('local-heritage/index.json');
assert.equal(heritageIndex.v, 1);
assert.ok(heritageIndex.index.length);
for (const entry of heritageIndex.index) {
  assert.match(entry[1], /^[a-f0-9]{16}$/);
  const name = 'local-heritage/' + entry[1] + '.json';
  heritageRows(json(name), entry);
  buildConsumers[name] = ['public/journey/local-heritage/load.js'];
}
const provincialGuides = ['gg','gw','cb','cn','jb','jn','gb','gn','jeju'].flatMap(id =>
  [`heritage-local/${id}.json`, `tree-local/${id}.json`, `walk-local/${id}.json`]);
for (const [, , , areas] of mealAreas) {
  for (const [key, , , hash] of areas) {
    const name = 'local-meals/' + hash + '.json';
    assert.equal(mealUrl(key).href, new URL('../public/data/' + name + '?v=' + hash.slice(0,10), import.meta.url).href);
    assert.ok(!Object.hasOwn(buildConsumers, name), 'duplicate district menu');
    readMenu(json(name), key);
    buildConsumers[name] = ['public/journey/meals/menu.js'];
  }
}
const villagePages = new Set(), villageRidePages = new Set();
for (const [province, , url] of villageRegions) {
  const name = 'village-programs/' + url.pathname.split('/').at(-1);
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!villagePages.has(name), 'duplicate village pack ' + name);
  const villages = checkVillages(json(name), province);
  villagePages.add(name);
  provincialGuides.push(name);
  const ride = villageRideFiles.get(province);
  if (!ride) continue;
  const path = name.replace('village-programs/', 'program-rides/');
  assert.equal(ride.href, new URL('../public/data/' + path, import.meta.url).href);
  assert.ok(!villageRidePages.has(path), 'duplicate village bus pack ' + path);
  assert.ok(checkVillageRides(json(path), villages).size, 'empty village bus pack ' + path);
  villageRidePages.add(path);
  provincialGuides.push(path);
}
assert.equal(villagePages.size, 16, 'village program provinces');
assert.equal(villageRidePages.size, villageRideFiles.size, 'unknown village bus province');
assert.equal(villageRidePages.size, 14, 'village bus provinces');
const tourGuides = tours.map(([id, , url]) => {
  const name = `connection-tours/${id}.json`;
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  return name;
});
assert.equal(new Set(tourGuides).size, tourGuides.length, 'duplicate tour pack');
for (const region of historyRegions) {
  const name = 'community-decades/' + region[2].pathname.split('/').pop();
  assert.equal(region[2].href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name));
  checkHistory(json(name), region);
  buildConsumers[name] = ['public/journey/community-decades/regions.js'];
}
for (const district of hallDistricts) {
  const key = createHash('sha256').update(district[0]).digest('hex').slice(0, 12);
  const name = 'village-halls/' + key + '.json';
  assert.equal(district[2].href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name));
  const rows = checkHalls(json(name), district);
  const stops = hallStopPages.get(district[0]);
  if (stops) {
    const pack = 'hall-stops/' + key + '.json';
    assert.equal(stops.href, new URL('../public/data/' + pack, import.meta.url).href);
    assert.ok(!Object.hasOwn(buildConsumers, pack));
    linkHallStops(json(pack), district[0], rows.map(([,,lat,lon]) => ({ lat, lon })));
    buildConsumers[pack] = ['public/journey/village-halls/stop-pages.js'];
  }
  buildConsumers[name] = ['public/journey/village-halls/catalog.js'];
}
const libraryFiles = new Set();
for (const [region,,url] of libraryAreas) {
  const name = 'library-local/'+url.pathname.split('/').at(-1);
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.ok(!libraryFiles.has(name),name);
  libraryFiles.add(name);
  const page = json(name);
  assert.equal(readingRows(page,region,{x:0,z:0},s=>s).length,page.rows.length,name);
  provincialGuides.push(name);
}
assert.equal(libraryFiles.size,15);
const museumReader = read('public/journey/museum-directory-core.js').toString();
for (const [id, province] of Object.entries({
  gg:'경기', gw:'강원', cb:'충북', cn:'충남', jb:'전북', jn:'전남', gb:'경북', gn:'경남', jj:'제주',
  bs:'부산', dg:'대구', dj:'대전', gj:'광주', ic:'인천', sj:'세종', us:'울산',
})) {
  const district = id === 'sj' ? /^세종시$/ : ['bs','dg','dj','gj','ic','us'].includes(id) ? /[구군]$/ : /[시군]$/;
  const name = 'museum-local/' + id + '.json';
  assert.ok(museumReader.includes("'../data/" + name + "'"), name);
  const data = json(name);
  assert.equal(data.v, 1, name);
  assert.equal(data.province, province, name);
  assert.ok(rows(data.rows, row => Array.isArray(row) && row.length === 4 &&
    text(row[0]) && district.test(row[0]) && text(row[1]) && row[1].length <= 72 &&
    Number.isFinite(row[2]) && row[2] > 33 && row[2] < 39 &&
    Number.isFinite(row[3]) && row[3] > 124 && row[3] < 132), name);
  assert.ok(data.rows.length <= 180, name);
  provincialGuides.push(name);
}
const terminalGuides = [
  'busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong',
  'gyeonggi', 'gangwon', 'chungbuk', 'chungnam', 'jeonbuk', 'jeonnam', 'gyeongbuk', 'gyeongnam', 'jeju',
].map(id => `connection-local/${id}.json`);
// Every pack is referenced by the stage catalog. regional-trails checks the individual paths.
const trailPacks = new Set(json('trails/catalog.json').rows.map(row => {
  assert.ok(Number.isSafeInteger(row.pack) && row.pack >= 0);
  return 'trails/pack-' + row.pack + '.json';
}));
for (const [district, id, url] of arrivalDistricts) {
  const name = 'township-arrivals/' + id + '.json';
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), name);
  checkArrivals(json(name), district, id);
  buildConsumers[name] = ['public/journey/township-arrivals/districts.js'];
}
// Check the generated URL against each hub identity, including its coordinates.
// The complete inventory check below also rejects abandoned pages.
const missingGuides = new Set(terminalGuides);
for (const [area,, guide] of connectionAreas) {
  const file = `connection-local/${area}.json`;
  assert.ok(missingGuides.delete(file), 'duplicate or unexpected connection guide ' + file);
  assert.equal(guide.href, new URL('../public/data/' + file, import.meta.url).href);
  assert.equal(json(file).area, area, file);
  for (const [folder, directory, consumer] of [
    ['township-buses', townshipHubs, 'public/journey/township-index.js'],
    ['village-buses', villageHubs, 'public/journey/township-index.js'],
  ]) {
    const hubs = directory(area);
    assert.ok(hubs.length, area);
    for (const [hub, url] of hubs) {
      const key = createHash('sha256').update(JSON.stringify(hub)).digest('hex').slice(0, 12);
      const name = folder + '/' + area + '-' + key + '.json';
      assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
      assert.ok(!Object.hasOwn(buildConsumers, name), name);
      const pack = json(name);
      assert.equal(pack.area, area);
      assert.equal(pack.township, 1);
      assert.deepEqual(pack.terms, [hub]);
      buildConsumers[name] = [consumer];
    }
  }
}
for (const [area,,url] of railSources) {
  const name = 'connection-rail/'+area+'.json';
  assert.equal(url.href, new URL('../public/data/'+name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), name);
  const subset = json(name);
  assert.equal(subset.area, area);
  assert.ok(subset.terms.length && subset.terms.every(t => t[4] === 1));
  buildConsumers[name] = ['public/journey/connection-onward-core.js'];
}
assert.deepEqual([...missingGuides], [], 'connection guides missing from the area index');
for (const [index, area] of cycleAreas.entries()) {
  const name = 'cycle-roads/' + index + '.json';
  assert.equal(area[4].href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), name);
  decodeCycleRoads(json(name), area);
  buildConsumers[name] = ['public/journey/trails/cycle-roads/areas.js'];
}
for (const [province,, url] of sportsRegions) {
  const name = 'regional-sports/' + url.pathname.split('/').pop();
  assert.match(name, /^regional-sports\/[a-z]{2}\.json$/);
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  assert.ok(!Object.hasOwn(buildConsumers, name), name);
  validateSports(json(name), province);
  buildConsumers[name] = ['public/journey/trails/sports/catalog.js'];
}
// Bike storage shares a small page among neighbouring districts.
const storageIndex = 'cycle-storage/index.json';
const inventory = storageAreas(json(storageIndex), storagePages.length);
buildConsumers[storageIndex] = ['public/journey/trails/storage/load.js'];
for (const [id, url] of storagePages.entries()) {
  const name = 'cycle-storage/' + id + '.json';
  assert.equal(url.href, new URL('../public/data/' + name, import.meta.url).href);
  const pack = json(name);
  const selected = inventory.filter(area => area.page === id);
  assert.ok(selected.length && selected.length === pack.districts.length);
  for (const area of selected) storageSites(pack, area);
  buildConsumers[name] = ['public/journey/trails/storage/pages.js'];
}
// The optional library directory loads one file for the selected district.
for (const [id,url] of dockPages.entries()) {
  const name = 'dock-trips/'+id+'.json';
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).v,1);
  buildConsumers[name] = ['public/phone/dock-pages.js'];
}
for (const [area,id,url] of libraryDistricts) {
  assert.ok(Number.isSafeInteger(id) && id>0);
  const name = 'library-buses/'+id+'.json';
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).area,area);
  buildConsumers[name] = ['public/journey/library-bus-index.js'];
}
// School stop results reuse the district picker but have no shared payload.
for (const [area,id,url] of schoolDistricts) {
  assert.ok(Number.isSafeInteger(id) && id>0);
  const name = 'school-buses/'+id+'.json';
  assert.equal(url.href,new URL('../public/data/'+name,import.meta.url).href);
  assert.equal(json(name).area,area);
  buildConsumers[name] = ['public/journey/school-bus-index.js'];
}
for (const id of ['index', ...json('road-signs/index.json').tiles]) buildConsumers[`road-signs/${id}.json`] = ['public/props-ext/road-signs/tiles.js']; // tests/road-signs-bake.mjs
for (const id of ['index', ...json('guide-boards/index.json').tiles]) buildConsumers[`guide-boards/${id}.json`] = ['public/props-ext/road-signs/index.js']; // tests/guide-boards-bake.mjs
buildConsumers['skywatch/sites.json'] = ['public/skywatch/site.js']; // tests/skywatch-hours.mjs
// The door list and per-house pages are generated together. Only count
// referenced pages, so an orphaned or misplaced exhibit fails this inventory.
const { PLACES: literatureDoors } = await import('../public/lithouses/places.js');
for (const [id, x, z] of literatureDoors) {
  const name = 'lithouses/' + id + '.json';
  assert.ok(!Object.hasOwn(buildConsumers, name), name);
  const house = json(name);
  assert.equal(house.id, id, name);
  assert.deepEqual([Math.round(house.gate.x), Math.round(house.gate.z)], [x, z], name);
  buildConsumers[name] = ['public/lithouses/places.js'];
}
for (const path of files('public/data/museums', /\.json$/)) buildConsumers[path.slice('public/data/'.length)] = ['public/museums/index.js']; // tests/museums.mjs
for (const f of ['index', 'towers', ...json('building-names/index.json').tiles.map(id => 't_' + id)]) buildConsumers[`building-names/${f}.json`] = ['public/props-ext/building-names/' + (f === 'towers' ? 'towers.js' : 'numbers.js')]; // tests/building-names-bake.mjs
for (const path of files('public/data/raceways', /\.json$/)) buildConsumers[path.slice('public/data/'.length)] = ['public/raceways/read.js']; // tests/raceways-data.mjs
assert.equal(deskRegister.href, new URL('../public/data/regional-desks.json', import.meta.url).href);
assert.equal(deskServices.href, new URL('../public/data/desk-services.json', import.meta.url).href);
attachDesks(validateDesks(json('regional-desks.json')), json('desk-services.json'));
buildConsumers['desk-services.json'] = ['public/journey/regional-pass/desks/services.js'];
buildConsumers['regional-desks.json'] = ['public/journey/regional-pass/desks/register.js'];
buildConsumers['grounds/grounds.json'] = ['public/grounds/site.js']; // tests/grounds-data.mjs
for (const id of ['index', ...json('junction-names/index.json').tiles]) buildConsumers[`junction-names/${id}.json`] = ['public/traffic-ext/junction-names/index.js']; // tests/junction-names-bake.mjs
// public/waterworks/site.js reads data/waterworks/<file>.json for a row of <file> in its list (tests/waterworks-data.mjs checks the figures)
const waterJson = files('public/data/waterworks', /\.json$/).map(path => path.slice('public/data/'.length)), waterList = readFileSync('public/waterworks/list.js', 'utf8');
for (const name of waterJson) assert.ok(waterList.includes(`\n  ${name.slice('waterworks/'.length, -5)}: [`), `${name} is a group of the list`);
const publicJson = files('public/data', /\.json$/).map(path => path.slice('public/data/'.length)).filter(name => !natureJson.includes(name) && !waterJson.includes(name) && !skiJson.includes(name) && !industryJson.includes(name) && !powerJson.includes(name) && !sightJson.includes(name) && !countryJson.includes(name) && !name.startsWith('heritage-kr/') /* listed by its index, tests/heritage-kr.mjs */);
assert.deepEqual(publicJson.sort(), [...new Set([...Object.keys(consumers).filter(name => name !== 'world.json' && !countryJson.includes(name)), ...Object.keys(buildConsumers), ...provincialGuides, 'trails/catalog.json', ...trailPacks, ...terminalGuides, ...tourGuides, ...[...atlasSheets].map(id => 'atlas-poi/' + id + '.json') /* tests/atlas-poi-data.mjs */, ...STOREFRONTS.map(a => `storefronts/${a}.json`) /* tests/storefronts.mjs */, ...Object.keys(STREETS).map(a => `street-walls/${a}.json`) /* tests/streets.mjs */, ...BOARDS.map(a => `street-boards/${a}.json`) /* tests/street-boards.mjs */, ...Object.keys(SIGNED).map(a => `street-signs/${a}.json`) /* tests/street-signs.mjs */, ...REGIONS.map(r => `bases/${r.id}.json`) /* tests/regional-bases.mjs */, ...['seoul', ...REGIONS.map(r => r.id)].map(id => `base-buildings/${id}.json`) /* tests/base-buildings.mjs */, 'bases/heli.json' /* tests/air-ambulance.mjs */, 'civic-kr/index.json', ...Object.keys(json('civic-kr/index.json').tiles).map(k => `civic-kr/t_${k}.json`) /* tests/civic-kr.mjs */, ...['busan', 'daegu', 'daejeon', 'gwangju'].map(c => `metro-times/${c}.json`) /* tests/kr-metro-times.mjs */, ...['index', 'seoul', 'busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong', 'gyeonggi', 'gangwon', 'chungbuk', 'chungnam', 'jeonbuk', 'jeonnam', 'gyeongbuk', 'gyeongnam', 'jeju'].map(n => `bus-terminals/${n}.json`) /* tests/bus-terminals.mjs */, ...['index', 'PUS', 'CJJ', 'TAE', 'MWX'].map(n => `airport-bus/${n}.json`) /* tests/airport-bus.mjs */, ...['index', 'seoul', 'busan', 'daegu', 'incheon', 'gwangju', 'daejeon', 'ulsan', 'sejong', 'gyeonggi', 'gangwon', 'chungbuk', 'chungnam', 'jeonbuk', 'jeonnam', 'gyeongbuk', 'gyeongnam'].map(n => `coach-real/${n}.json`) /* tests/tago-coach.mjs */, 'arch-map/index.json', 'npc/manifest.json', 'hd/index.json', 'hd/sources.json', 'lane-arrows/index.json', 'hd-guides/index.json', 'paint/index.json', 'seoul-lines/index.json'])].sort()); // 한 파일이 두 표에 다 있을 수 있음(gov/korea-gov.json)

// HD tiles are resolved relative to the external traffic module, not a
// literal fetch path. Account for all deployed tiles and verify their revisions.
const hdIndex = json('hd/index.json'), hdSources = json('hd/sources.json');
assert.ok(record(hdSources.inputs, sha => /^[a-f0-9]{64}$/.test(sha)));
assert.ok(record(hdSources.regions, r => ['crossings','stops','signals','lanes','bumps','links']
  .every(k => Number.isSafeInteger(r[k]) && r[k]>=0)));
assert.deepEqual(files('public/data/hd', /\.bin$/).sort(), Object.keys(hdIndex).map(id=>'public/data/hd/'+id+'.bin').sort());
const {index:cityIndex,source:citySource}=json('seoul-lines/index.json');
assert.deepEqual(files('public/data/seoul-lines', /\.bin$/).sort(),
  Object.keys(cityIndex).map(id=>'public/data/seoul-lines/'+id+'.bin').sort());
let cityCount=0;
for(const [id,rev] of Object.entries(cityIndex)) {
  assert.match(id,/^-?\d+_-?\d+$/);
  const b=read('public/data/seoul-lines/'+id+'.bin');
  assert.equal(b.toString('ascii',0,4),'SLN1');
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0,10),rev);
  assert.equal(b.readUInt16LE(4),0);
  assert.equal(b.readUInt16LE(132)*9+134,b.length);
  for(let i=4;i<132;i+=2)assert.ok(b.readUInt16LE(i)<=b.readUInt16LE(i+2));
  for(let i=134;i<b.length;i+=9) {
    const k=b[i+8];
    assert.ok([14,17,111,112,121,211,212].includes(k) || k>=32 && k<52);
    assert.ok(Math.hypot(b.readInt16LE(i)-b.readInt16LE(i+4),b.readInt16LE(i+2)-b.readInt16LE(i+6))<=402);
    cityCount++;
  }
}
assert.ok(cityCount>0);
const {index:arrowIndex}=json('lane-arrows/index.json');
assert.deepEqual(files('public/data/lane-arrows', /\.bin$/).sort(),
  Object.keys(arrowIndex).map(id=>'public/data/lane-arrows/'+id+'.bin').sort());
assert.equal(cityCount,citySource.segments);
const {ids:guidePacks,totals,survey}=json('hd-guides/index.json');
assert.match(survey,/^[a-f0-9]{64}$/);
const features={guides:0,bus:0,turns:0,bikes:0,medians:0,corridors:0,platforms:0,raised:0,outlines:0};
const outlines=new Set();
const inboard=new Set(),requiredPlatforms=new Set(),stations=new Map(),shortRuns=[];
assert.deepEqual(files('public/data/hd-guides',/\.bin$/).sort(),
  Object.keys(guidePacks).map(id=>'public/data/hd-guides/'+id+'.bin').sort());
for(const [id,rev] of Object.entries(guidePacks)) {
  assert.match(id,/^-?\d+_-?\d+$/);
  const b=read('public/data/hd-guides/'+id+'.bin');
  const [I,J]=id.split('_').map(Number);
  let hasBikes=false,hasMedians=false,hasPlatforms=false,hasRaised=false,hasOutlines=false;
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0,10),rev);
  const n=b.readUInt16LE(4);
  assert.ok(n>0 && n<=1024);
  let prev=-1,p=6+6*n;
  for(let i=0;i<n;i++) {
    const cell=b.readUInt16LE(6+6*i),end=i+1<n?b.readUInt32LE(14+6*i):b.length;
    assert.ok(cell>prev && cell<1024 && end>p);
    assert.equal(b.readUInt32LE(8+6*i),p);
    prev=cell;
    const key=q=>[25000*(I*32+(cell&31)-16)+b.readInt16LE(q),
      25000*(J*32+(cell>>5)-16)+b.readInt16LE(q+2)].join('/');
    while(p<end) {
      const style=b[p++],count=b[p++];
      assert.ok(style<=8 && count>=2 && p+4*count<=end);
      if(style===8) {
        hasOutlines=true;
        const id=b.readUInt32LE(p+4);
        assert.ok(count>=3 && count<=14 && !outlines.has(id));
        outlines.add(id);
        for(const j of [p,p+2])assert.ok(Math.abs(b.readInt16LE(j))<=12500);
        for(let q=p+8;q<p+4*count;q+=4) {
          assert.ok(Math.abs(b.readInt16LE(q))<=31416 && b.readInt16LE(q+2)>=100);
        }
        features.outlines++;
      }
      if(style===7) {
        hasRaised=true;
        assert.ok(count===3 || count===6,'one complete raised crossing');
        let first;
        for(let q=p;q<p+4*count;q+=12) {
          const [x,z,u,v,w,h]=Array.from({length:6},(_,i)=>b.readInt16LE(q+2*i));
          assert.ok(Math.abs(Math.hypot(u,v)-10000)<1,'unit approach axis');
          assert.ok(w>=200 && w<=3200 && h>=75 && h<=460 && w>=1.12*h);
          if(first) {
            const [a,b,U,V,H]=first;
            assert.ok(u===-U && v===-V,'shared raised crossing orientation');
            const gap=Math.abs((x-a)*u+(z-b)*v)/5000-h-H;
            assert.ok(gap>=2 && gap<=95,'distinct parallel bands');
            assert.ok(Math.abs((x-a)*v-(z-b)*u)/5000<=224,'kerb offset');
          } else {
            assert.ok(Math.abs(x)<=12500 && Math.abs(z)<=12500,'first band in owner tile');
            first=[x,z,u,v,h];
          }
          features.raised++;
        }
      }
      if(style===3) {
        hasBikes=true;
        assert.equal(count,4);
        const [x,z,X,Z,u,v,w,h]=Array.from({length:8},(_,i)=>b.readInt16LE(p+2*i));
        assert.ok(Math.hypot(x-X,z-Z)<450,'adjoining bands within 9 m');
        assert.ok(Math.abs(Math.hypot(u,v)-10000)<1,'unit axis');
        assert.ok(w>=200 && w<=3200 && h>=44 && h<=190 && w+1>=2*h);
      }
      if(style===4 || style===6) {
        hasMedians=true;
        const gap=b[p],refs=b[p+1],packed=b.readUInt16LE(p+2),width=packed&511;
        const header=style===6?2+refs:1;
        assert.ok(packed<=32767,'six bits of footway clearance');
        assert.ok(refs<=(style===6?2:0) && count-header>=2 && count-header<=96);
        assert.ok((!gap || gap>=13 && gap<=195) && width>=220 && width<=472);
        if(style===6) {
          features.corridors++;
          const bounds=[b.readUInt16LE(p+4),b.readUInt16LE(p+6)];
          assert.ok(bounds.every(d=>d>=270 && d<=1050) && Math.max(...bounds)>=590);
          for(let j=0;j<refs;j++)requiredPlatforms.add(key(p+8+4*j));
        }
        const first=p+4*header,last=p+4*count-4;
        let length=0;
        for(let q=first+4;q<=last;q+=4)length+=.02*Math.hypot(
          b.readInt16LE(q)-b.readInt16LE(q-4),b.readInt16LE(q+2)-b.readInt16LE(q-2));
        assert.ok(length>.5 && length<=100,'bounded bus median length '+length);
        const ends=[key(first),key(last)];
        for(const k of ends)stations.set(k,1+(stations.get(k)||0));
        if(length<4)shortRuns.push(ends);
      }
      if(style===5) {
        hasPlatforms=true;
        inboard.add(key(p));
        assert.ok(count>=18 && count<=222 && count%2===0);
        let prev;
        for(let q=p;q<p+4*count;q+=8) {
          const [x,z,X,Z]=[0,2,4,6].map(k=>b.readInt16LE(q+k)*.02);
          const w=Math.hypot(X-x,Z-z);
          assert.ok(w>=.01 && w<=7);
          if(prev) {
            const [a,c,A,C]=prev;
            assert.ok(Math.hypot(x-a,z-c)<5 && Math.hypot(X-A,Z-C)<5);
            assert.ok((x-a)*(C-c)>(z-c)*(A-a) && (X-A)*(Z-z)>(Z-C)*(X-x),
              'platform edges in the same order');
          }
          prev=[x,z,X,Z];
        }
      }
      if(style<7)features[['guides','bus','turns','bikes','medians','platforms','medians'][style]]++;
      p+=4*count;
    }
    assert.equal(p,end);
  }
  assert.equal(b.toString('ascii',0,4),hasOutlines?'HGP7':hasRaised?'HGP6':hasMedians?'HGP5':hasPlatforms?'HGP4':hasBikes?'HGP2':'HGP1');
}
for(const k of requiredPlatforms)assert.ok(inboard.has(k),'missing platform '+k);
for(const ends of shortRuns)assert.ok(ends.some(k=>stations.get(k)>1),'detached taper '+ends);
assert.deepEqual(features,totals);
const paintIndex = json('paint/index.json');
assert.deepEqual(files('public/data/paint', /\.bin$/).sort(), Object.keys(paintIndex).map(id=>'public/data/paint/'+id+'.bin').sort());
for (const [id,rev] of Object.entries(paintIndex)) {
  assert.match(id,/^-?\d+_-?\d+$/);
  const b=read('public/data/paint/'+id+'.bin');
  assert.equal(b.toString('ascii',0,4),'RPL1');
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0,10),rev);
  assert.equal(b.length,2054+10*b.readUInt16LE(2052));
  assert.equal(b.readUInt16LE(4),0);
  for(let k=4;k<2052;k+=2)assert.ok(b.readUInt16LE(k)<=b.readUInt16LE(k+2));
}
const hdCounts = [0,0,0,0,0,0];
for (const [id,rev] of Object.entries(hdIndex)) {
  assert.match(id,/^-?\d+_-?\d+$/);
  const b = read('public/data/hd/'+id+'.bin');
  assert.equal(b.toString('ascii',0,4),'HDR1');
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0,10),rev);
  let size = 28;
  for (const [i,width] of [4,3,5,5,6,6].entries()) {
    const n = b.readUInt32LE(4+4*i);
    hdCounts[i]+=n;
    size+=n*2*width;
  }
  assert.equal(b.length,size);
}
for (const [i,k] of ['stops','signals','bumps','crossings','links','lanes'].entries()) {
  assert.ok(hdCounts[i]>0);
  assert.equal(hdCounts[i],Object.values(hdSources.regions).reduce((n,r)=>n+r[k],0));
}

const world = json('world-static.json');
assert.ok(object(world));
assert.ok(rows(world.districts, d => location(d) && text(d.name) && text(d.code) && text(d.en) && tuple(d.bbox, 4)));
const districtNames = world.districts.map(d => d.name).sort();
assert.ok(rows(world.heroLandmarks, h => labeled(h) && text(h.id) && Number.isFinite(h.h) &&
  (h.exclusionRadius === undefined || Number.isFinite(h.exclusionRadius))));
assert.ok(rows(world.photoSpots, p => labeled(p) && text(p.id) && text(p.tip)));
assert.ok(rows(world.todPresets, p => text(p.id) && text(p.label) && ['phi', 'theta', 'exposure', 'nightFactor'].every(key => Number.isFinite(p[key]))));
assert.ok(rows(world.hanBridgeNames, text));
assert.ok(record(world.landmarkDemY, Number.isFinite));

const dongs = json('seoul-dongs.json');
assert.ok(rows(dongs, d => labeled(d) && districtNames.includes(d.gu)));
const boundaries = json('seoul-district-boundaries.json');
assert.ok(record(boundaries, polygons => rows(polygons, polygon => rows(polygon, text))));
assert.deepEqual(Object.keys(boundaries).sort(), districtNames);
setSeoulDistricts(world.districts);
setSeoulDistrictBoundaries(boundaries);
const roofs = json('roof-records.json');
assert.ok(record(roofs, roof => tuple(roof, 3) && roof[0] > 0));
assert.deepEqual(Object.keys(roofs).sort(), districtNames);

const han = json('han-river.json');
assert.ok(rows(han.spine, point => tuple(point, 3)));
assert.ok(rows(han.bridges, bridge => bridge.length === 7 && text(bridge[0]) && tuple(bridge.slice(1, 6), 5) && text(bridge[6])));
assert.deepEqual(han.bridges.map(bridge => bridge[0]), world.hanBridgeNames);
// One or two decks of seven numbers. A surveyed bridge ends with its tables: heights, roadways and rail openings, all by rising station.
const rising = line => Array.isArray(line) && line.length > 0 && line.every((p, i) => tuple(p, 2) && (!i || p[0] > line[i - 1][0]));
const hanTables = { up: rising, low: rising,
  ways: w => rows(w, r => rising(r.in) && rising(r.out) && rising(r.n)),
  gaps: g => Array.isArray(g) && g.length === 2 && g.every(side => side.length % 2 === 0 && side.every((v, i) => Number.isFinite(v) && (!i || v > side[i - 1]))) };
assert.ok(rows(han.packed, p => {
  const more = typeof p.at(-1) === 'object' ? p.at(-1) : null, n = more ? p.length - 1 : p.length;
  return [15, 22].includes(n) && tuple(p.slice(0, n), n) && (!more || Object.keys(more).length > 0 && Object.entries(more).every(([k, v]) => hanTables[k]?.(v)));
}));
assert.equal(han.packed.length, han.bridges.length);
setHanRiverData(han);
assert.equal(HAN_BRIDGE_PROFILES.length, han.bridges.length);
const treeClear = json('landmark-tree-clear.json');
assert.ok(rows(treeClear.circles, c => Array.isArray(c) && tuple(c.slice(0, 3), 3) && c[2] > 0));
const buildingColors = json('building-colors.json');
assert.equal(buildingColors.version, 1);
assert.ok(record(buildingColors.styles, text) && record(buildingColors.details, text));
assert.ok(rows(buildingColors.buildings, b => location(b) && text(b.n) && Number.isFinite(b.r) && color(b.wall) &&
  (b.roof === undefined || color(b.roof)) && (b.accent === undefined || color(b.accent)) &&
  Object.hasOwn(buildingColors.styles, b.style) &&
  (b.detail === undefined || (Array.isArray(b.detail) && b.detail.every(key => Object.hasOwn(buildingColors.details, key))))));
const community = json('community.json');
assert.equal(community.version, 1);
assert.ok(rows(community.places, p => location(p) && text(p.id) && text(p.n) && text(p.reg) && text(p.by)));
assert.ok(rows(community.buildings, b => location(b) && text(b.id) && text(b.n) && Number.isFinite(b.r) && color(b.wall) && Object.hasOwn(buildingColors.styles, b.style)));
assert.ok(rows(community.signs, s => Array.isArray(s) && s.length === 5 && text(s[0]) && Number.isFinite(s[1]) && Number.isFinite(s[2]) && Number.isInteger(s[3]) && text(s[4])));
assert.ok(rows(json('ddareungi-parks.json'), p => tuple(p, 2)));
const parkBoundaries = json('seoul-park-boundaries.json');
assert.match(parkBoundaries.license, /ODbL/);
assert.ok(rows(parkBoundaries.parks, park => rows(park.rings, ring => ring.length >= 3 && rows(ring, point => tuple(point, 2)))));
assert.ok(rows(json('seoul-parks.json'), p => tuple(p.c, 2) && [p.p, p.b].every(points => Array.isArray(points) && points.every(point => tuple(point, 3)))));
assert.ok(rows(json('hanriver-parks.json'), p => text(p.id) && text(p.name) && tuple(p.c, 2) && [p.r, p.g, p.k].every(points => Array.isArray(points) && points.every(point => tuple(point, 3)))));
const seoulStreams = json('seoul-streams.json');
assert.ok(rows(seoulStreams, s => text(s.id) && text(s.name) && tuple(s.c, 2) && [s.s, s.l].every(points => Array.isArray(points) && points.length > 0 && points.every(point => tuple(point, 3)))));
const seoulMarkets = json('seoul-markets.json');
assert.ok(rows(seoulMarkets, m => text(m.id) && text(m.name) && tuple(m.c, 2) &&
  (m.id === 'myeongdong-central'
    ? rows(m.v, p => tuple(p, 3)) && [m.a, m.m, m.s].every(points => Array.isArray(points) && points.length === 0)
    : [m.a, m.m, m.s].every(points => Array.isArray(points) && points.length > 0 && points.every(point => tuple(point, 3))))));
const seoulCommunity = json('seoul-community-props.json');
const communityKeys = ['f', 'w', 'p', 'd', 'b', 't', 'g', 's', 'a', 'r', 'h', 'u', 'l', 'o', 'e', 'n', 'k', 'C', 'v', 'q', 'x', 'i', 'm', 'j', 'y', 'z', 'B', 'D', 'F', 'S', 'K', 'H', 'R', 'P', 'G', 'W', 'U', 'L', 'T', 'M', 'O', 'E', 'A', 'Z', 'V', 'X', 'I', 'Q', 'N', 'Y', 'J', 'S5', 'E6', 'F6', 'S6', 'W6', 'D6', 'B6', 'T6', 'P6', 'L7', 'H7', 'C7', 'G7', 'M7', 'N7', 'P7', 'D7', 'W8', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'R8', 'M9', 'H9', 'T9', 'G9', 'B9', 'C0', 'Q0', 'B0', 'V0', 'D0', 'T0', 'P1', 'N1', 'H1', 'R1', 'B2', 'S2', 'M2', 'C2', 'K3', 'B3', 'W3', 'R3', 'S3', 'W4', 'G4', 'T4', 'C4', 'B4', 'P4'];
assert.ok(rows(seoulCommunity, s => text(s.id) && text(s.name) && tuple(s.c, 2) &&
  communityKeys.every(k => Array.isArray(s[k]) && s[k].every(point => tuple(point, 3) || tuple(point, 4))) &&
  communityKeys.some(k => s[k].length > 0)));

const subway = json('subway-stations.json');
assert.ok(object(subway) && record(subway.lines, line => text(line.id) && text(line.name) && /^#[\da-f]{6}$/i.test(line.color)));
assert.ok(record(subway.routes, route => rows(route, text)));
assert.ok(rows(subway.stations, s => labeled(s) && text(s.id) && Number.isFinite(s.depth) &&
  rows(s.lines, line => Object.hasOwn(subway.lines, line))));

const subwayMeta = json('subway-meta.json');
assert.equal(subwayMeta.version, 1);
assert.ok(['modalHtml', 'searchPh', 'allLines', 'cutBtn', 'rideBtn', 'bannerSub', 'bannerLive', 'toastOn', 'toastOff', 'toastRide', 'prompt'].every(k => text(subwayMeta[k])));
assert.ok(['canopy', 'totem', 'platform', 'train'].every(k => rows(subwayMeta.geo?.[k], b => Array.isArray(b) && (b.length === 7 || b.length === 10) && b.every(Number.isFinite))));

const questsCatalog = json('quests-catalog.json');
assert.equal(questsCatalog.version, 1);
assert.ok(record(questsCatalog.zoneGu, text) && rows(questsCatalog.dirs, text) && questsCatalog.dirs.length === 8);
assert.ok(text(questsCatalog.modalHtml) && text(questsCatalog.hudHtml) && record(questsCatalog.titles, text) && record(questsCatalog.btn, text) && record(questsCatalog.hud, text) && record(questsCatalog.toast, text));

const avatarMeta = json('avatar-meta.json');
assert.equal(avatarMeta.version, 1);
assert.ok(object(avatarMeta.ui) && text(avatarMeta.ui.panelHtml) && rows(avatarMeta.ui.faceRows, r => Array.isArray(r) && r.length === 2 && r.every(text)));
assert.ok(record(avatarMeta.brows, b => Array.isArray(b) && b.length === 7 && text(b[0]) && b.slice(1).every(Number.isFinite)));
assert.ok(record(avatarMeta.mouths, list => rows(list, p => Array.isArray(p) && p.length === 9 && text(p[0]) && p.slice(1).every(Number.isFinite))));
assert.ok(record(avatarMeta.eyes, list => rows(list, p => Array.isArray(p) && p.length === 9 && text(p[0]) && p.slice(1).every(Number.isFinite))));
assert.ok(rows(avatarMeta.freckles, f => tuple(f, 2)));

const racing = json('racing-circuits.json');
const gate = value => object(value) && ['x', 'z', 'yaw', 'w'].every(key => Number.isFinite(value[key]));
assert.equal(racing.version, 1);
assert.ok(rows(racing.circuits, c => ['id', 'nameKo', 'nameEn', 'descKo', 'descEn', 'vehicle', 'difficulty'].every(key => text(c[key])) &&
  ['recTod', 'lengthM', 'parSec'].every(key => Number.isFinite(c[key])) && gate(c.grid) &&
  rows(c.checkpoints, gate) && c.checkpoints.length >= 2));
assert.ok(record(racing.fx, f => rows(f.t, t => tuple(t, 7)) && rows(f.g, g => tuple(g, 7)) &&
  tuple(f.b, 4) && Number.isFinite(f.z) && rows(f.n, n => tuple(n, 3))));

const racingMeta = json('racing-meta.json');
assert.equal(racingMeta.version, 1);
assert.ok(['pbKey', 'modalHtml', 'hudHtml', 'elIds', 'itemTpl', 'finTpl', 'newPb', 'toastEnd', 'propFrag'].every(k => text(racingMeta[k])));
assert.ok(rows(racingMeta.tods, text) && rows(racingMeta.podCols, Number.isFinite) &&
  rows(racingMeta.fanfare, Number.isFinite) && rows(racingMeta.trimQ, q => rows(q, p => tuple(p, 3))) && rows(racingMeta.chevZ, Number.isFinite));

const fleetMeta = json('fleet-meta.json');
assert.equal(fleetMeta.version, 1);
assert.ok(object(fleetMeta.markings) && rows(fleetMeta.markings.shield, p => Array.isArray(p) && (p.length === 2 || p.length === 6) && p.every(Number.isFinite)) && rows(fleetMeta.markings.texts, t => Array.isArray(t) && t.length >= 5 && text(t[0]) && text(t[1]) && text(t[2])));
// 낙하산 칸 색. 기체 형상은 scripts/lib/craft/aircraft-models.mjs (tests/aircraft-models.mjs)
assert.ok(rows(fleetMeta.para, Number.isFinite));

const landmarksMeta = json('landmarks-meta.json');
assert.equal(landmarksMeta.version, 1);
assert.ok(rows(landmarksMeta.meta, m => object(m) && text(m.id)));
// Every placed GLB needs its own ground height before a terrain tile arrives.
// Both the browser and the PC placement list use this table.
for (const m of landmarksMeta.meta) if (m.glb) assert.ok(Number.isFinite(world.landmarkDemY[m.id]), 'Missing ground height for ' + m.id);
assert.ok(object(landmarksMeta.ashlar) && ['vCommon', 'vProj', 'fCommon', 'fColor', 'fRough', 'fNorm', 'glowFrag', 'gateTimberFrag'].every(k => text(landmarksMeta.ashlar[k])));
assert.ok(record(landmarksMeta.matCfg, c => Array.isArray(c) && c.length >= 4) && object(landmarksMeta.specs) &&
  record(landmarksMeta.farShapes, list => rows(list, s => Array.isArray(s) && text(s[0]))) &&
  record(landmarksMeta.fpRects, list => rows(list, r => Array.isArray(r) && r.length === 5 && tuple(r.slice(0, 4), 4) && (r[4] === null || Number.isFinite(r[4])))) &&
  record(landmarksMeta.radMap, r => tuple(r, 2)));

const rooftopMeta = json('rooftop-props-meta.json');
assert.equal(rooftopMeta.version, 1);
assert.ok(Object.values(json('prop-levels.json')).every(v => object(v) && Object.values(v).flat().every(n => Number.isInteger(n) && n > 0)));
assert.ok(rows(rooftopMeta.files, text) && rows(rooftopMeta.fac, f => tuple(f, 5)) &&
  rows(rooftopMeta.swY, Number.isFinite) && rows(rooftopMeta.gr, g => tuple(g, 2)) &&
  rows(rooftopMeta.shade, s => tuple(s, 2)) && record(rooftopMeta.obstacles, list => rows(list, o => tuple(o, 5))) &&
  rows(rooftopMeta.kit, k => Array.isArray(k) && k.length === 14) && record(rooftopMeta.offs, a => rows(a, Number.isFinite)) &&
  rows(rooftopMeta.ck, text) && rows(rooftopMeta.cr, Number.isFinite) && text(rooftopMeta.frag));

const streamerShaders = json('streamer-shaders.json');
const shaderPair = p => Array.isArray(p) && p.length === 2 && text(p[0]) && text(p[1]);
assert.equal(streamerShaders.version, 1);
assert.ok(['px', 'wall', 'shop', 'road'].every(k => rows(streamerShaders[k], shaderPair)) &&
  rows(streamerShaders.plaza, text) && streamerShaders.plaza.length === 4);

const citizens = json('npc/seoul-citizens.json'), templates = json('npc/templates.json');
assert.equal(citizens.schemaVersion, 'seoulsim.npc.v1');
assert.ok(rows(citizens.citizens, c => text(c.uuid) && text(c.displayName) && districtNames.includes(c.districtShort)));
assert.equal(citizens.count, citizens.citizens.length);
assert.equal(templates.schemaVersion, 'seoulsim.templates.v1');
assert.ok(object(templates.reg) && object(templates.re) && object(templates.ui?.dc) &&
  rows(templates.ui.ir, entry => text(entry.id) && text(entry.label)) && rows(templates.ui.st, text) &&
  rows(templates.ui.gl, pair => Array.isArray(pair) && pair.length === 2 && pair.every(text)) &&
  rows(templates.soc?.tp, text));
setNpcTemplates(templates); // Includes the regex compilation used by browser and Node consumers.
const npcManifest = json('npc/manifest.json'); // generated provenance / offline inventory
const citizenFile = npcManifest.files.citizens;
assert.equal(citizenFile.path, 'public/data/npc/seoul-citizens.json');
const citizenRaw = read(citizenFile.path);
// [FIX-WIN] 예전 Windows 작업트리는 Git CRLF 변환 바이트를 가질 수 있다, 매니페스트 해시와 다르면 LF로 되돌려 비교
const citizenBytes = hash(citizenRaw) === citizenFile.sha256 ? citizenRaw : Buffer.from(citizenRaw.toString('utf8').replaceAll('\r\n', '\n'));
assert.equal(citizenFile.bytes, citizenBytes.length);
assert.equal(citizenFile.sha256, hash(citizenBytes));
assert.equal(citizenFile.citizenCount, citizens.count);

const catalog = json('building-archetypes.json');
assert.ok(rows(catalog.archetypes, a => Number.isInteger(a.id) && a.id > 0 && Number.isFinite(a.style.floorHeightM) &&
  rows(a.style.facadePaletteSrgb, color => /^#[\da-f]{6}$/i.test(color))));
const ids = new Set(catalog.archetypes.map(a => a.id));
assert.equal(ids.size, catalog.archetypes.length);
const residualCounts = new Map(catalog.archetypes.filter(a => a.activatedAdditional > 0).map(a => [a.id, 0]));

const peninsula = json('peninsula.json');
for (const [name, en, lat, lon] of [...peninsula.cities, ...peninsula.places]) {
  assert.ok(name && typeof en === 'string' && lat > 37.6 && lat < 43.3 && lon > 124 && lon < 131);
}
assert.match(peninsula.outline, /^M[0-9.MLZ ]+Z$/);
const koreaAtlas = json('korea-atlas.json');
assert.equal(koreaAtlas.version, 1);
assert.ok(object(koreaAtlas.bounds) && koreaAtlas.bounds.latMin < 33.5 && koreaAtlas.bounds.latMax > 38.5);
assert.ok(rows(koreaAtlas.regions, r => Array.isArray(r) && r.length === 5 && text(r[0]) && text(r[1]) && tuple(r.slice(2), 3)));
assert.ok(rows(koreaAtlas.places, p => Array.isArray(p) && p.length === 5 && text(p[0]) && text(p[1]) && text(p[2]) && tuple(p.slice(3), 2)));
assert.ok(rows(koreaAtlas.roads, r => Array.isArray(r) && r.length >= 6 && r.every(Number.isFinite)));

const archive = json('arch-map/index.json'); // offline consumer: scripts/style-hlod.mjs
const assignments = read('public/data/arch-map/assignments.bin');
assert.equal(archive.version, 1);
assert.equal(archive.chunkVersion, CHUNK_VERSION);
assert.equal(archive.total, assignments.length);
assert.equal(archive.sha256, hash(assignments));
const binaries = files('public/data/arch-inst', /\.bin$/);
const binaryNames = binaries.map(path => path.split('/').at(-1));
assert.deepEqual(binaryNames.sort(), Object.keys(archive.chunks).map(name => name.slice(2)).sort());
let sample, recordCount = 0, byteCount = 0, assignmentOffset = 0;
const seoul = JSON.parse(read('public/chunks/manifest.json'));
let tileBytes = 0, tileRoads = 0, signCount = 0, signFiles = 0;
for (const [name, ref] of Object.entries(archive.chunks).sort(([, a], [, b]) => a.offset - b.offset || a.count - b.count)) {
  const [tx, tz] = name.slice(2, -4).split('_').map(Number);
  const chunk = read('public/chunks/' + name);
  const instance = read('public/data/arch-inst/' + name.slice(2));
  assert.equal(ref.offset, assignmentOffset, name);
  assignmentOffset += ref.count;
  assert.equal(chunk.readUInt32LE(0), CHUNK_MAGIC, name);
  assert.equal(chunk.readUInt16LE(4), CHUNK_VERSION, name);
  const tile = seoul.chunks[tx + ',' + tz];
  const sync = name + ' (run node scripts/sync-chunk-index.mjs --write)';
  assert.equal(tile.file, name, sync);
  assert.equal(tile.bytes, chunk.length, sync);
  assert.equal(tile.b, chunk.readUInt16LE(10), sync);
  assert.equal(tile.r, chunk.readUInt16LE(12), sync);
  tileBytes += tile.bytes;
  tileRoads += tile.r;
  if (tile.sFile) {
    assert.equal(tile.s, JSON.parse(read('public/chunks/' + tile.sFile)).length, sync);
    signCount += tile.s;
    signFiles++;
  }
  assert.equal(instance.toString('ascii', 0, 4), 'ARCH', name);
  assert.equal(instance.readUInt16LE(4), 2, name);
  assert.equal(instance.readUInt16LE(6), 48, name);
  assert.equal(instance.readInt16LE(8), tx, name);
  assert.equal(instance.readInt16LE(10), tz, name);
  const n = instance.readUInt16LE(12), count = instance.readUInt16LE(14);
  assert.equal(instance.length, 48 + 28 * n, name);
  assert.equal(count, chunk.readUInt16LE(10), name);
  assert.equal(count, ref.count, name);
  assert.equal(instance.toString('hex', 16, 48), ref.chunkSha256, name);
  assert.equal(ref.chunkSha256, hash(chunk), name);
  let previous = -1;
  for (let offset = 48; offset < instance.length; offset += 28) {
    const id = instance.readUInt16LE(offset + 24), building = instance.readUInt16LE(offset + 26);
    assert.ok(building > previous && building < count && ids.has(id), name);
    // appends residual IDs to arch-inst without rewriting the original clustering archive.
    if (residualCounts.has(id)) residualCounts.set(id, residualCounts.get(id) + 1);
    else assert.equal(assignments[ref.offset + building], id, name);
    previous = building;
  }
  recordCount += n;
  byteCount += instance.length;
  if (!sample && n >= 2) sample = { tx, tz, instance, chunk };
}
assert.equal(assignmentOffset, assignments.length);
assert.equal(seoul.stats.totalChunkBytes, tileBytes);
assert.equal(seoul.stats.roads, tileRoads);
assert.equal(seoul.stats.signs, signCount);
assert.equal(seoul.stats.signChunks, signFiles);
assert.equal(seoul.stats.buildings, assignmentOffset);
for (const [id, count] of residualCounts) {
  assert.equal(count, catalog.archetypes.find(a => a.id === id).activatedAdditional, 'residual archetype ' + id);
}
assert.deepEqual(catalog.instanceData, {
  version: 2, path: 'data/arch-inst/{tx}_{tz}.bin', files: binaries.length,
  records: recordCount, headerBytes: 48, recordBytes: 28, bytes: byteCount,
});

// Feed real deployed data through the runtime paths which can otherwise silently fall back.
const originalFetch = globalThis.fetch;
let props;
try {
  async function loadWorkerFixtures(fixtures) {
    const fetchBefore = globalThis.fetch;
    globalThis.fetch = async path => {
      assert.ok(Object.hasOwn(fixtures, path), path);
      return Response.json(fixtures[path]);
    };
    try {
      return await loadWorkerData(path => path);
    } finally {
      globalThis.fetch = fetchBefore;
    }
  }
  const workerTables = json('worker-tables.json');
  const eqDeep = (a, b) => (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) < 1e-12
    : Array.isArray(a) ? (Array.isArray(b) && a.length === b.length && a.every((v, i) => eqDeep(v, b[i])))
    : (a && b && typeof a === 'object' && typeof b === 'object') ? (Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.hasOwn(b, k) && eqDeep(a[k], b[k])))
    : a === b;
  assert.ok(eqDeep(workerTables, WORKER_TABLES), 'worker-tables.json matches WORKER_TABLES within 1e-12, 다르면 node scripts/gen-worker-tables.mjs 로 다시 생성(--check로 확인)');
  const trafficMeta = json('traffic-meta.json');
  assert.ok(object(trafficMeta) && rows(trafficMeta.shelterPal, c => tuple(c, 3)) && rows(trafficMeta.shelterSpecs, s => tuple(s, 8)));
  assert.ok(rows(trafficMeta.shelterVert, text) && rows(trafficMeta.shelterFrag, text) && text(trafficMeta.busPoolFrag));
  assert.ok(rows(trafficMeta.polePal, c => tuple(c, 3)) && text(trafficMeta.poleEmissive) && text(trafficMeta.poolVert) && text(trafficMeta.lightPoolFrag));
  assert.ok(rows(trafficMeta.carPalette, Number.isFinite) && rows(trafficMeta.trafficPoleSpecs, s => tuple(s, 7)) && rows(trafficMeta.agentSpec, a => Array.isArray(a) && a.length === 8 && Number.isFinite(a[3]) && Number.isFinite(a[7])));
  assert.ok(rows(trafficMeta.lensVert, text) && rows(trafficMeta.lensFrag, text) && record(trafficMeta.toast, text));

  const packed = await loadWorkerFixtures({
    'data/building-colors.json': buildingColors,
    'data/landmark-tree-clear.json': treeClear,
    'data/worker-tables.json': workerTables,
    'data/community.json': community,
  });
  assert.ok(packed.bldgColors.length >= buildingColors.buildings.length);
  assert.ok(typeof packed.commSigns?.get === 'function' && packed.commSigns.size >= 5);
  assert.equal([...packed.commSigns.values()].flat().length, community.signs.length);
  for (const [key, signs] of packed.commSigns) for (const [x, z] of signs)
    assert.equal(key, chunkKey(...chunkCoords(x, z)), 'the streamer can find each contributed sign');
  assert.equal(packed.treeClear.length, treeClear.circles.length);
  assert.ok(eqDeep(packed.tables, WORKER_TABLES), 'packed.tables matches WORKER_TABLES within 1e-12');
  assert.ok(packed.bldgColors.every(row => tuple(row, 14)));
  assert.ok(packed.treeClear.every(row => tuple(row.slice(0, 3), 3) && row.length === 4));
  const fallback = await loadWorkerFixtures({
    'data/building-colors.json': { buildings: {} },
    'data/landmark-tree-clear.json': { circles: {} },
    'data/worker-tables.json': {},
    'data/community.json': {},
  });
  assert.equal(fallback.bldgColors.length, 0);
  assert.equal(fallback.treeClear.length, 0);
  assert.equal(fallback.tables, null);
  let ready;
  globalThis.self = { postMessage: message => { ready = message; } };
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a); // 6c7b890f: 워커가 전역 postMessage를 씀, 목은 self로 보냄
  await import('../src/chunk-worker.js');
  self.onmessage({ data: { type: 'init', grid: {}, ...packed } });
  assert.deepEqual(ready, { type: 'ready' });

  const archShaders = json('arch-shaders.json');
  assert.ok(object(archShaders) && ['common', 'norm', 'begin', 'fog'].every(k => text(archShaders[k])));
  const { tx, tz, instance, chunk } = sample;
  let response = instance;
  globalThis.fetch = async url => {
    if (url === 'data/building-archetypes.json') return Response.json(catalog);
    if (url === 'data/arch-shaders.json') return Response.json(archShaders);
    if (url.startsWith('models/arch/')) {
      try { return new Response(read('public/' + url)); }
      catch (error) { if (error.code === 'ENOENT') return new Response(null, { status: 404 }); throw error; }
    }
    assert.equal(url, 'data/arch-inst/' + tx + '_' + tz + '.bin');
    return new Response(response);
  };
  const pool = createArchPool({ mats: {}, assetUrl: path => path });
  const raw = Uint8Array.from(chunk).buffer;
  const valid = await pool.prep({ tx, tz }, raw);
  assert.equal(valid.inst.length, instance.readUInt16LE(12) * 14); // + 원본 지붕색, 기단 낙차
  assert.notDeepEqual([...valid.inst.subarray(9, 12)], [Math.fround(.7), Math.fround(.7), Math.fround(.68)]);
  for (const [offset, value] of [[4, 1], [6, 46], [14, instance.readUInt16LE(14) + 1], [74, 65535], [102, instance.readUInt16LE(74)]]) {
    response = Buffer.from(instance);
    response.writeUInt16LE(value, offset);
    assert.equal(await pool.prep({ tx, tz }, raw), null, 'invalid ARCH field at byte ' + offset);
  }

  const station = subway.stations.find(s => s.name === '가산디지털단지');
  assert.ok(station);
  const scene = new Scene();
  globalThis.fetch = async url => {
    if (url === 'data/rooftop-props-meta.json') return Response.json(rooftopMeta);
    if (url === 'data/subway-stations.json') return Response.json(subway);
    if (url === 'data/seoul-streams.json') return Response.json(seoulStreams);
    if (url === 'data/seoul-markets.json') return Response.json(seoulMarkets);
    if (url === 'data/seoul-community-props.json') return Response.json(seoulCommunity);
    // 대여소는 빌드 단계 배치, 런타임은 chunks/bake.json 행([slot 13, x, y, z, yaw])을 넣기만 함
    // 행은 1km 타일로: 행 있는 타일 키 목록(chunks/bake-tiles.json) → bake_0_0.json
    if (url.endsWith('chunks/bake-tiles.json')) return Response.json(['0_0']);
    if (url.endsWith('chunks/bake_0_0.json')) return Response.json([[13, 3, 0, 4, 0]]);
    if (url.endsWith('/ddareungi-station.glb')) return new Response(read('public/models/ddareungi-station.glb'));
    return new Response(null, { status: 404 });
  };
  props = createRooftopProps({
    scene, manifest: { origin: { lat: station.lat, lon: station.lon, kx: 88000, kz: 111000 } },
    heightAt: () => 0, coll: new ChunkCollider(),
    streamer: { committedCount: 1, roadSegsAround: () => [{ ax: -100, az: 0, bx: 100, bz: 0, c: 1, w: 8 }] },
  });
  await props.readyPromise;
  props.update(1, { x: 0, z: 0 }, 'noon');
  await new Promise(r => setTimeout(r, 20)); props.update(1, { x: 0, z: 0 }, 'noon'); // bake 타일 도착 뒤 다시 rebuild
  assert.ok(scene.getObjectByName('ddareungi-station')?.count > 0, 'bake.json bike rows must seed bike placement');
  const bikeAt = scene.getObjectByName('ddareungi-station').instanceMatrix.array;
  assert.deepEqual([bikeAt[12], bikeAt[14]], [3, 4], 'bike station sits at its bake row');
} finally {
  props?.dispose();
  delete globalThis.self;
  globalThis.fetch = originalFetch;
}
console.log('[PASS] ' + publicJson.length + ' JSON contracts and ' + binaries.length + ' ARCH instance headers');
