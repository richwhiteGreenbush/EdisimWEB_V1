// The Grand Pavilion's builders. The keys are PERSISTED: add, never rename.
import { walkPortal } from './Portal.js';
import { pavilionHall, pavilionFloor, pavilionPodium } from './Hall.js';
import { pavilionMural } from './Murals.js';
import { hazelFountain } from './Hazel.js';
import { fairAvenue, fairBooth, fairGate, fairDepartures, fairHeightPost, fairTower } from './Fair.js';

export const PAVILION = {
  'walk-portal': walkPortal,
  'pavilion-hall': pavilionHall,
  'pavilion-floor': pavilionFloor,
  'pavilion-podium': pavilionPodium,
  'pavilion-mural': pavilionMural,
  'hazel-fountain': hazelFountain,
  'fair-avenue': fairAvenue,
  'fair-booth': fairBooth,
  'fair-gate': fairGate,
  'fair-departures': fairDepartures,
  'fair-height-post': fairHeightPost,
  'fair-tower': fairTower,
};
