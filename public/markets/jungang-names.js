// Which shop stands where along Seoul Jungang market: a name per panel of the lime green band, for each house front of FRONTS (jungang-plan.js), from north to south.
//   Order and look were read by eye from the road view inside the market (March 2013), with the shops that have changed since from city photographs of 2023 and 2025 and from
//   the game's shop data. Which house a shop stands in is good to a few metres (추정). The signs themselves: scripts/markets/jungang-fronts.py, sheets jungang-front1 to 3.
//   [name, share of the front it takes]
export const NAMES = {
  1: [
    [['daeyoung', 3.2], ['deokseong', 6.3]], [['bare1', 2.2], ['mujinjang', 7.2]],
    [['jungang_a', 3.6], ['gukje', 4.6], ['bbang', 2.8]], [['maeil', 3.2], ['jiwon', 3.4], ['bare1', 3.2]],
    [['busan', 3.4], ['jungang_b', 3.3], ['suwon', 3.2]], [['hana', 3.3], ['won', 3.2], ['bare1', 2.6]],
    [['hangang', 7], ['hyeongje_n', 4]], [['chungnam_s', 5.2], ['hwanghae', 3.3]],
    [['chungbuk', 3.7], ['seoul', 3.7], ['chungnam_m', 3.6]], [['samseong', 3.3], ['buheung', 3.4], ['mulsan', 3.3]],
    [['daseong', 2.9], ['imsil', 2.7], ['changdeok', 2.9]], [['bossam', 5.6], ['hama', 4.4]],
    [['hanbang', 3.2], ['haemul', 3], ['tojong', 3.3]], [['dongbang', 2.4], ['icheon', 2.4], ['nakwon', 2.2]],
    [['bare1', 2.6], ['jeil', 3.6], ['jeil2', 6]], [['sinyeong', 3.1], ['gyeongbuk', 3.2], ['daecheon', 3.3], ['gangwon', 3.4]],
    [['donghae', 2.9], ['chungnam_d', 2.9], ['seonju', 2.7]], [['uri', 2.9], ['seonpung', 3.1]], [['bare1', 2.5]], [['bare1', 2.5]],
    [['sinheung', 3.4], ['hyeongje_s', 3.3], ['jonggak', 3.3]], [['samgwang', 3.4], ['hoe', 3.6]],
  ],
  '-1': [
    [['gangnam', 3.2], ['junggu', 3.4], ['gangnam', 3.2]], [['honam', 3], ['geonu', 3.2], ['sinyong', 3.3]],
    [['gwangjin', 3.6], ['haein_u', 3.6], ['haein', 3.6]], [['bare1', 1.6], ['giho', 5.1], ['miseong', 3.3]],
    [['nongsusan', 3.2], ['hwangje', 3.3], ['gyerim', 3.4]], [['hyeondae', 3.4], ['sangmin', 3.4], ['sinbal', 3.7]],
    [['daeseong', 3.6], ['geumbaekman', 3.6], ['ilgwang', 3.4]], [['masan', 4.4], ['hyangi', 3.6], ['bare1', 1.6]],
    [['geumseong', 3.5], ['nune', 3.5], ['sunhui', 3.5]], [['bare1', 2.6], ['gohyang', 3.8], ['jeilnong', 4.6]],
    [['oseong', 3.2], ['bbanggo', 2.6], ['chungnam_j', 3.2]], [['gongju', 2.6], ['syabang', 2.4], ['dakjip', 2.3], ['flower', 2.5]],
    [['chadol', 3], ['bare1', 3], ['daeseong_u', 3.8]], [['daechang', 3], ['teotgol', 5]], [['seori', 5]], [['hampyeong', 2.7], ['haenam', 2.3]],
    [['oryukdo', 3.7], ['iga', 3.7], ['samyeong_s', 3.5], ['samyeong', 3.6]], [['okgyeong', 4], ['pureun', 3], ['hongdukkae', 3.8], ['dubu', 2.7]],
    [['okgyeong', 5.2], ['jinheung', 4.6]], [['gopchang', 5.6], ['bubu', 4.2], ['bare1', 3], ['zhonghua', 3.4], ['jeiljeong', 4.6], ['makguksu', 4], ['wangjok', 4]],
  ],
};
/** The plates over the side streets, in the order of GAPS (north to south): number and what is sold there. No plate hangs over the two narrow ways on the east side */
export const ALLEYS = { '-1': ['a16', 'a14', 'a12', 'a10', 'a08', 'a06', 'a04', 'a02'], 1: ['a15', 'a13', 'a11', 'a09', 'a07', 'a05', 'a03', null, 'a01', null] };
/** What hangs over the aisle, from the photographs: [name, z, side, metres from the middle line, height of the lower edge, width, height]. Along the street good to a few metres (추정) */
export const HANGING = [
  ['h_mak', 66, -1, 4.4, 3.0, 1.0, 1.5], ['r_yachae', 60.5, 1, 4.0, 3.9, 1.05, 1.05], ['r_chungnam', 24, 1, 3.9, 3.1, .95, .95], ['r_seonju', 21, 1, 3.4, 3.9, .9, .9], ['r_kal', 25, -1, 3.9, 3.7, 1.05, 1.05], ['r_ok', 16.5, -1, 4.2, 3.2, .85, .85],
  ['r_yang', -29, 1, 3.9, 3.7, 1.35, 1.35], ['h_jang', -34.5, 1, 4.1, 2.9, .72, 1.75], ['p_gongju', -47, -1, 4.2, 3.2, .62, .9], ['p_jinu', -50.5, -1, 4.2, 3.2, .62, .9], ['r_sinbal', -125, -1, 4.0, 3.4, .9, .9], ['h_giho', -150, -1, 4.0, 2.8, .85, 1.7],
];
/** The cloth banner across the street, behind the first crossing from Toegye-ro */
export const BANNER = { z: 28, w: 8, h: .95, y: 5.0 };
/** What a shop shows below its sign: [inside, front]. Inside: store (dried goods), grocer (vegetables), butcher (meat, chicken), diner, ceramics (kitchen ware). Front: open (shutter
 *  rolled up), glass (sliding doors of aluminium), shut. third: a cloth strip under the band. Fronts by eye from the road view where it shows them, else estimated (추정) */
const S = 'in_store', R = 'in_grocer', B = 'in_butcher', D = 'in_diner', C = 'ceramics', O = 'open', L = 'glass', X = 'shut';
export const FACES = {
  bare1: [S, X], daeyoung: [S, O], deokseong: [S, O, 'clothB'], mujinjang: [S, L], jungang_a: [S, O], gukje: [S, L], bbang: [D, L], maeil: [B, O], jiwon: [R, O], busan: [B, O, 'clothY'], jungang_b: [B, L], suwon: [B, O], hana: [B, L], won: [S, O],
  hangang: [B, O, 'clothR'], hyeongje_n: [R, O, 'clothB'], chungnam_s: [R, O, 'clothY'], hwanghae: [R, O], chungbuk: [S, L], seoul: [S, L], chungnam_m: [S, L], samseong: [S, X], buheung: [D, L], mulsan: [S, O], daseong: [S, O], imsil: [S, L], changdeok: [C, O],
  bossam: [D, L], hama: [D, L], hanbang: [S, L], haemul: [D, O], tojong: [D, L], dongbang: [S, L], icheon: [R, O], nakwon: [D, L], jeil: [S, O], jeil2: [S, L], sinyeong: [S, L], gyeongbuk: [S, O], daecheon: [S, L], gangwon: [S, O], donghae: [B, X], chungnam_d: [B, O],
  seonju: [D, L], uri: [R, O, 'clothW'], seonpung: [S, O], sinheung: [S, X], hyeongje_s: [S, O], jonggak: [D, L], samgwang: [S, L], hoe: [D, L],
  gangnam: [S, O], junggu: [B, O], honam: [R, O], geonu: [S, L], sinyong: [S, X], gwangjin: [S, O], haein_u: [B, L], haein: [B, O], giho: [B, L], miseong: [S, O], nongsusan: [R, O, 'clothW'], hwangje: [B, O], gyerim: [B, O, 'clothR'], hyeondae: [S, L], sangmin: [S, O],
  sinbal: [B, X], daeseong: [B, O], geumbaekman: [S, L], ilgwang: [R, O], masan: [B, O, 'clothY'], hyangi: [D, L], geumseong: [S, O], nune: [D, L], sunhui: [R, O, 'clothW'], gohyang: [R, O], jeilnong: [R, O, 'clothW'], oseong: [S, X], bbanggo: [D, L], chungnam_j: [B, O],
  gongju: [D, L], syabang: [D, L], dakjip: [B, O], flower: [R, L], chadol: [B, L], daeseong_u: [B, O], daechang: [S, O], teotgol: [D, L], seori: [D, L], hampyeong: [D, L], haenam: [D, L], oryukdo: [B, O], iga: [S, X], samyeong_s: [B, L], samyeong: [B, L],
  okgyeong: [B, O], pureun: [R, O], hongdukkae: [D, L], dubu: [D, O], jinheung: [S, L], gopchang: [D, L], bubu: [D, L], zhonghua: [S, L], jeiljeong: [B, O], makguksu: [D, L], wangjok: [D, L],
};
