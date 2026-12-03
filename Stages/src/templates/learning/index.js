// The learning projects (per Rich, 2026-11-28): grade 3-12 lessons in science, maths, history, art and
// language, each a project to play, read and change. Grouped by subject, one file per group, all
// written as data with ./kit.js. They join the official GALLERY after the original eleven.
import { galleryEntry } from './kit.js';
import featured from './featured.js';
import earth from './earth.js';
import life from './life.js';
import physical from './physical.js';
import math from './math.js';
import humanities from './humanities.js';
import coding from './coding.js';
import grades35 from './grades35.js';
import grades68 from './grades68.js';
import grades912 from './grades912.js';
import microbit from './microbit.js';
import popup from './popup.js';

export const LEARNING_SPECS = [...popup, ...featured, ...earth, ...life, ...physical, ...math, ...humanities, ...coding, ...grades35, ...grades68, ...grades912, ...microbit];
export const LEARNING = LEARNING_SPECS.map(galleryEntry);
export { SUBJECTS } from './kit.js';
