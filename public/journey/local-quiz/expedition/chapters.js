import {decision} from './decision.js';
import {cases} from './decision-cases.js';
import {catchment, irrigation, metering} from './workshop-water.js';
import {solar, battery, cinema} from './workshop-powerLab.js';
import {cups, pulp, cloth} from './workshop-reuse.js';
import {cue, seating, tickets} from './workshop-stageLab.js';
import {layout, printRun, delivery} from './workshop-pressLab.js';
import {interval, backup, gallery} from './workshop-photoLab.js';
import {fixtures, relayClock, podium} from './workshop-gamesLab.js';
import {build as tree} from './tree.js';
import {build as tides} from './tides.js';
import {build as harvest} from './harvest.js';
import {build as canteen} from './canteen.js';
import {build as twilight} from './twilight.js';
import {build as starfix} from './starfix.js';
import {build as optics} from './optics.js';
import {build as rail} from './rail.js';
import {build as metro} from './metro.js';
import {build as ledger} from './ledger.js';
import {build as festival} from './festival.js';
import {build as steward} from './steward.js';
import {build as relay} from './relay.js';
import {build as market} from './market.js';
import {build as museum} from './museum.js';
import {build as library} from './library.js';
import {build as park} from './park.js';
import {build as forest} from './forest.js';
import {build as attraction} from './attraction.js';
import {build as heritage} from './heritage.js';
import {build as tour} from './tour.js';
import {build as map} from './map.js';

export const chapters = {
  tree,
  tides,
  harvest,
  canteen,
  twilight,
  starfix,
  optics,
  rail,
  metro,
  ledger,
  festival,
  steward,
  relay,
  market,
  museum,
  library,
  park,
  forest,
  attraction,
  heritage,
  tour,
  map,
  catchment,
  irrigation,
  metering,
  solar,
  battery,
  cinema,
  cups,
  pulp,
  cloth,
  cue,
  seating,
  tickets,
  layout,
  printRun,
  delivery,
  interval,
  backup,
  gallery,
  fixtures,
  relayClock,
  podium,
  ...Object.fromEntries(Object.entries(cases).map(([kind, model]) => [kind, decision(model)])),
};
