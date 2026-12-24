// Where fan palms line the roads of Jeju [x, z, r]: Jungmun resort, Ieodo-ro by the convention centre, the airport forecourt (stretches ESTIMATED).
//   Read by jeju-palms.js, which plants them, and props/regional-trees.js, which keeps the usual street trees out.
export const PALMS = [[-50030, 479100, 1250], [-48700, 479900, 620], [-42790, 450450, 420]];
export const palmy = (x, z) => PALMS.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2]);
