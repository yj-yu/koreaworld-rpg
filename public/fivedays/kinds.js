// The kinds of stalls and how a trader stands there. Pure data.
//   share: how common the kind is among a hundred stalls, ESTIMATED by pictures and reports of country markets
//   cover: what is over it, 'tent' on four legs, 'parasol', 'sheet' tied to the lorry or a pole, 'none' for a mat on the ground
//   lorry: whether it comes with a lorry, which stays at the stall where there is room for it
//   age, sex: of the traders. brief: goes home at noon. seat: height of the stool. stand: where the trader is, [along the counter, towards the customers], BEHIND if not given
export const BEHIND = [0, -.74];
export const KINDS = {
  greens: { share: 20, cover: 'none', age: [66, 84], sex: '여자', brief: true, seat: .26, stand: [0, -.62] },
  fruit: { share: 10, cover: 'tent', lorry: true, age: [42, 66], sex: '남자' },
  fish: { share: 8, cover: 'tent', lorry: true, age: [48, 70], sex: '여자', stand: [-.68, -.6] },
  clothes: { share: 9, cover: 'tent', lorry: true, age: [45, 68], sex: '여자', stand: [1.4, -.2] },
  dried: { share: 6, cover: 'parasol', age: [50, 72], sex: '여자' },
  grain: { share: 5, cover: 'parasol', age: [58, 78], sex: '여자' },
  pepper: { share: 4, cover: 'parasol', age: [58, 78], sex: '남자' },
  garlic: { share: 3, cover: 'sheet', lorry: true, age: [48, 70], sex: '남자' },
  seedlings: { share: 9, cover: 'none', lorry: true, age: [48, 68], sex: '남자' },
  jeotgal: { share: 4, cover: 'tent', age: [50, 70], sex: '여자' },
  tofu: { share: 3, cover: 'parasol', age: [48, 70], sex: '여자' },
  cakes: { share: 3, cover: 'parasol', age: [46, 68], sex: '여자' },
  sauce: { share: 1, cover: 'parasol', age: [50, 70], sex: '여자' },
  herbs: { share: 4, cover: 'parasol', age: [55, 76], sex: '남자' },
  hardware: { share: 4, cover: 'sheet', lorry: true, age: [50, 72], sex: '남자', stand: [1.5, -.1] },
  shoes: { share: 4, cover: 'tent', lorry: true, age: [46, 68], sex: '남자' },
  pots: { share: 2, cover: 'none', lorry: true, age: [50, 70], sex: '남자', stand: [0, -.86] },
  baskets: { share: 3, cover: 'sheet', lorry: true, age: [55, 76], sex: '남자', stand: [1.3, 0] },
  popper: { share: 2, cover: 'parasol', lorry: true, age: [55, 75], sex: '남자', stand: [-.62, -.35] },
  soup: { share: 3, cover: 'tent', lorry: true, age: [48, 70], sex: '여자', stand: [-.3, -.74] },
  sweets: { share: 5, cover: 'tent', lorry: true, age: [38, 62], sex: '여자' },
  chicks: { share: 2, cover: 'parasol', lorry: true, age: [52, 72], sex: '남자' },
};
/** Every market has these, however small */
export const ALWAYS = ['greens', 'fish', 'clothes', 'fruit', 'popper', 'sweets'];
/** Not two of them side by side in a small place */
export const FEW = { popper: 1, soup: 3, chicks: 1, sauce: 1, pots: 1, tofu: 2, cakes: 2 };
