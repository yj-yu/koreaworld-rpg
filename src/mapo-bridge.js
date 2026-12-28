import {lamps} from './mapo-survey.js';
import {mapoEdge} from './mapo-section.js';

import {buildMapo as build} from '../public/app-ext/mapo-bridge.js';
export const buildMapo=(...args)=>build(lamps,mapoEdge,...args);
