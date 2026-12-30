// Model-local metres in gen_hero_lib_{national_sejong,chuncheon_municipal}.py.
// Enter from the forecourt. The opposite wall and the roof have no desk.
const entrances = {
  'lib-national-sejong': ['국립세종도서관', -26.25, -21.48, 21.8],
  'lib-chuncheon-municipal': ['춘천시립도서관', -4.9, -.1, -22.6],
};

export function create({ id, st, ground }) {
  const [name, left, right, front] = entrances[id];
  const mid = (left + right) / 2, radius = 3.3;
  return {
    near(x, z, out) {
      const site = globalThis.__game?.landmarks?.get(id);
      if (!site?.nearLoaded) return;
      const dx = x - site.x, dz = z - site.z, c = Math.cos(site.ry || 0), s = Math.sin(site.ry || 0);
      const u = dx*c - dz*s, v = dx*s + dz*c - front;
      if (v * Math.sign(front) < 0 || Math.abs(v) > radius) return;
      const d = Math.hypot(Math.min(Math.abs(u-left), Math.abs(u-right)), v);
      if (d > radius || Math.abs(st.pos.y - site.y) > 1.5 || Math.abs(st.pos.y - ground(x,z)) > 1) return;
      // Both doors use the same shop location and the same library card.
      out.push({
        kind: 'shop', sk: 'lib', name, cat: 5, icon: '📖', label: name + ' 책 읽기',
        x: site.x + mid*c + front*s, z: site.z - mid*s + front*c, d, r: radius,
      });
    },
  };
}
