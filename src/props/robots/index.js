import { championRobot } from './Champion.js';
import { arenaFloor, robotStage, bayGate, arenaStands, arenaRig, droneShow, controlTower } from './Arena.js';
import { robotWorkcell, gearWall, robotWorkshop, famePlinth, fameArch } from './Workshop.js';

// Robot Challenge World's arena, workshop and moving parts. The keys are saved inside worlds: add, never rename.
export const ROBOT_ARENA = {
  'champion-robot': championRobot,
  'arena-floor': arenaFloor,
  'robot-stage': robotStage,
  'bay-gate': bayGate,
  'arena-stands': arenaStands,
  'arena-rig': arenaRig,
  'drone-show': droneShow,
  'control-tower': controlTower,
  'robot-workcell': robotWorkcell,
  'gear-wall': gearWall,
  'robot-workshop': robotWorkshop,
  'fame-plinth': famePlinth,
  'fame-arch': fameArch,
};
