// Blinds, ceilings and curtains stand behind a pane: the sun passes the glass on its way in and again on its way out. 65 percent is an estimate.
// A flat pane mirrors the sun as one small point. The roughness that keeps the reflections calm smeared it over whole windows,
// which stood white as paper in a sunlit wall. A faint haze of it stays (estimated).
float paneSun=wWm*(1.-uNight)*(1.-wLod);
reflectedLight.directDiffuse*=1.-.35*paneSun;
reflectedLight.directSpecular*=1.-.88*paneSun;
