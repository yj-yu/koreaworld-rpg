// Only the offline join needs district polygons. Use the source point,
// never a displaced game arrival, to validate the authority's coordinates.
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { xz } from '../lib/korea-cells.mjs';
import { loadAreas } from '../regional-services/areas.mjs';

const areas = loadAreas();
const region = (lat, lon) => areas.names[areas.at(...xz(lon, lat))];
const stations = RAIL_DATA.stations.map(([name, lat, lon]) => [name, lat, lon, region(lat, lon)]);
process.stdout.write(JSON.stringify(stations));
