// For Node tests and scripts. The code is public/props/civic-props.js, outside the bundle: src/street-props-bundle.js fetches it by address, so the game must not import this file.
import { createStreetProps, pip, run, ring, edge, roadIndex } from './street-props.js';
import { rnd, lin, insideWithMargin, buildGeometry } from './rooftop-props.js';
import { make } from '../public/props/civic-props.js';

export const { placeCivic, placeCivicSteps, create: createCivicProps } = make({ createStreetProps, pip, run, ring, edge, roadIndex, rnd, lin, insideWithMargin, buildGeometry });
