import { bodyCavity, tissueFloor, ciliaBank, tissueMound } from './Cavity.js';
import { circulation } from './Vessels.js';
import { swimmingSub } from './MicroSub.js';
import { kidneyFilter, nerveSignal } from './Tissue.js';

// Fantastic Voyage's own places and moving parts. The keys are saved inside worlds: add, never rename.
export const BODY_PLACE = {
  'body-cavity': bodyCavity,
  'tissue-floor': tissueFloor,
  'cilia-bank': ciliaBank,
  'tissue-mound': tissueMound,
  'swimming-sub': swimmingSub,
  circulation,
  'kidney-filter': kidneyFilter,
  'nerve-signal': nerveSignal,
};
