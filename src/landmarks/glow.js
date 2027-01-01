// Material intent and time-of-day factors for placed GLBs. All light
// channels are linear. The tint alone is an sRGB hex colour.
export const glowName = name => /emissive|glow/i.test(name || '');
export const glowAmount = (site, phase) => phase === 'night' ? 1 : phase === 'sunset' ? 0.55 : site.emissiveDay || 0;
export const skylineGain = (id, skyline, lit) => (lit && skyline?.gain?.[id]) || 1;

// Keep the original material identity. A named light can share its
// material with another mesh that appeared earlier in the scene.
export function prepareGlow(m, site, named) {
  const e = m.emissive;
  const colored = e && e.r + e.g + e.b > 0.01;
  if (named || glowName(m.name) || colored) {
    if (e && !colored) e.setHex(0xffd28a);
    m._em ||= site.emissiveNight ?? (m.emissiveIntensity || 1.6);
    return true;
  }
  if (m.emissiveIntensity) m.emissiveIntensity = 0;
  return false;
}
