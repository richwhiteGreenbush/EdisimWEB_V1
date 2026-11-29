// Every world's intro spec, by key. See ./kit.js. One file per batch of worlds.
import a from './worlds-a.js';
import b from './worlds-b.js';
import c from './worlds-c.js';
import d from './worlds-d.js';
import e from './worlds-e.js';

export const INTRO_SPECS = [...a, ...b, ...c, ...d, ...e];
export const INTRO_BY_KEY = new Map(INTRO_SPECS.map((s) => [s.key, s]));
