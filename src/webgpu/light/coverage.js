// Thin alpha such as winter twigs and small letters. The old renderer spreads it over the samples of a pixel.
// This one draws a single sample, so it spreads the same share over frames, and the temporal pass averages them.
import { If, Discard, diffuseColor, frameId, interleavedGradientNoise, screenCoordinate } from 'three/tsl';

export const softCoverage = node => {
  const paint = node.setupDiffuseColor;
  node.setupDiffuseColor = function (builder) {
    paint.call(this, builder);
    const shift = frameId.mod(64).toFloat().mul(5.588238);
    If(diffuseColor.a.lessThanEqual(interleavedGradientNoise(screenCoordinate.xy.add(shift))), () => { Discard(); });
    diffuseColor.a.assign(1);
  };
};
