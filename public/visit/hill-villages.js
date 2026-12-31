// Shopkeepers at their doors in Buam-dong (부암동), Seongbuk-dong (성북동) and before the cafes of the Eunpyeong hanok village (은평한옥마을).
//   They are people of the street crowd (../markets/merchants.js): no draw of their own, and every player of a channel sees the same one at the same work.
//   Where: before shop fronts that were looked at in the road view of Kakao Map (June and July 2026, data/streets). Who is out, for how long and what they do are estimates (추정). Nobody is a real person.
import { merchants, hash } from '../markets/merchants.js';

// x, z in world metres, the way the shop looks (degrees, 0 north, 90 east), 1: food and drink
export const DOORS = {
  buam:
    '-1409.6,-3499.2,35,0 -1381.6,-3448.2,140,0 -1378.6,-3474.4,42,0 -1320.1,-3076.1,168,0 -1289.7,-3071.6,82,0 -1280.9,-3087.9,84,0 -1276.3,-3035.7,86,0 -1277.4,-3412.8,224,1 -1274.4,-3015.8,86,1' + ' ' +
    '-1270,-2956.7,85,0 -1260.2,-3338.2,71,0 -1257.5,-3288.6,98,0 -1252.4,-2907.1,350,0 -1245.6,-3150.9,43,0 -1244.4,-3378.1,240,0 -1242.1,-3212.4,287,0 -1238.2,-3229.4,285,0 -1222,-3140.9,215,0' + ' ' +
    '-1195.5,-2930.7,198,0 -1176.3,-2925.2,191,0 -1155.5,-2925,196,0 -1137.4,-2919.1,201,0 -1116.6,-3150.9,158,1 -1116.6,-2910.6,201,1 -1097,-2888.7,19,0 -1086.4,-2966.4,128,0 -1084.8,-2918.4,82,1' + ' ' +
    '-1077.7,-2981,131,0 -1071.4,-3095.1,223,0 -1064.4,-2900.8,208,1',
  seongbuk:
    '1572.8,-2997.4,72,1 1593.8,-2988.8,68,0 1639.3,-2918.6,52,1 1668.6,-2955.1,215,0 1691,-2947.8,188,1 1702.6,-2903.8,33,0 1719.1,-2946.9,266,0 1776.3,-2912.9,263,1 1791.4,-2929,345,0 1827.2,-2934.9,350,0' + ' ' +
    '1839.5,-2896.4,203,0 1845.1,-2936.3,359,1 1876.4,-3050.3,252,0 1883,-2940,355,0 1910.1,-2921.7,5,0 1919.5,-3000.5,76,0 1927,-2984.6,165,1 1935.2,-2954.6,346,0 1966.8,-2961,348,0 1966.4,-2993.2,169,0' + ' ' +
    '1980.8,-3020.4,53,0 1997.8,-3013.2,231,0 2016.5,-2997.9,186,0 2051.1,-2950.8,25,1 2068.1,-3035.3,30,1 2087.6,-2979.5,203,0 2096.2,-2917.4,38,0 2110.1,-2968.6,217,0 2126.7,-2890.3,42,0' + ' ' +
    '2131.6,-2947.8,225,1 2139.7,-2878.5,42,0 2143.7,-2933.1,225,0 2160.9,-2915.9,230,0 2172.5,-2903.7,231,0 2191.6,-2874.3,234,0 2201,-2859,238,0 2165.8,-2844.1,51,0 2182.1,-2828.6,59,0 2197.7,-2805.2,52,0' + ' ' +
    '2209.9,-2845.1,238,0 2240.5,-2804.7,321,0 2246.1,-2694.4,215,0 2257.4,-2764.4,236,0 2262.6,-2491.7,18,0 2270.1,-2751.3,238,0 2275.4,-2662.6,39,0 2288.1,-2717,240,0 2289.4,-2624.4,283,1' + ' ' +
    '2289.3,-2492.6,252,0 2303.2,-2510.2,246,1 2310.5,-2615.6,57,0 2309.7,-2686.1,123,0 2312.8,-2493.3,246,1 2319.7,-2662.1,234,0 2323,-2707.7,123,0 2325.1,-2594.3,59,0 2330.5,-2729,123,1 2329,-2648.7,240,0' + ' ' +
    '2336.2,-2573.3,58,0 2335,-2539.1,154,1 2338.4,-2625.9,237,0',
  eunpyeong:
    '-3627.6,-8160.9,311,1 -3482.4,-7947.3,128,1',
};
const WORK = { food: [null, null, 'call'], goods: [null, null, null, 'call'] }; // they look at the street, and now and then call out
const CALLS = ['어서 오세요, 천천히 둘러보세요', '오늘 날이 차네요', '따뜻한 거 한 잔 하고 가세요'];
/** The doors of a village: [{ id, x, z, yaw, trade, work }] */
export const doors = name => DOORS[name].split(' ').map((s, i) => {
  const [x, z, face, food] = s.split(',').map(Number), a = face * Math.PI / 180, trade = food ? 'food' : 'goods';
  return { id: String(i), x, z, yaw: Math.atan2(Math.sin(a), -Math.cos(a)), trade, work: WORK[trade] };
});
/** A shopkeeper is in the shop most of the time: about two in five are at the door in any four minutes, the same ones for everybody */
export const outside = (id, seconds) => hash(id + '/' + Math.floor(seconds / 240)) % 100 < 42;

const make = name => K => {
  const rows = doors(name), men = merchants(K, { most: K.low ? 4 : 6, seen: 32, prefix: 'door-' + name, calls: CALLS });
  let set = false, wait = 0;
  return {
    men,
    step(dt) {
      if ((wait -= dt) < 0) {
        wait = 2;
        const S = K.G().streamer, P = K.G().st.pos;
        // the ground is only right where the tile is loaded, so the heights are read again as the player walks
        for (const q of rows) if (Math.hypot(q.x - P.x, q.z - P.z) < 60 || !set) q.y = K.ground(q.x, q.z);
        if (!set && S?.isChunkLoaded(Math.floor(P.x / 500), Math.floor(P.z / 500))) { men.set(rows); set = true; }
        const now = Date.now() / 1e3;
        men.list.forEach((m, i) => { m.floor = rows[i].y; m.away = !outside(m.id, now); });
      }
      const h = K.hour(); men.step(dt, set && h >= 9.5 && h < 20.5);
    },
    dispose() { men.clear(); },
  };
};
export const buam = { create: make('buam') }, seongbuk = { create: make('seongbuk') }, eunpyeong = { create: make('eunpyeong') };
