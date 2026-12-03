// The micro:bit, wired into the 3D app and HiFi: one call from each main.js, so the two editions
// cannot drift. (Edusim Stages wires itself; this file is the 3D side only, which is why it may
// import the 3D app's BlockDefs and index.js may not.)
//
// What it connects:
//   - the hub to ProgramManager, both ways: `ctx.microbit` for the blocks, and the hub's button and
//     gesture events into ProgramManager.microbitEvent, which starts the matching hats;
//   - the pill: shown when a running program first touches the board, and when a world arrives
//     whose programs use one, even an idle one (its hats cannot be pressed without the pill);
//   - a world being replaced: the board stops sending the costly sensors (light, compass,
//     sound) and its display is cleared, so the last world's heart does not sit on the next one.
//
// Never called by the studio (?studio) or the inspect space (?inspect=): neither meets a board.

import { getMicrobit, showMicrobitPill, setMicrobitToast } from './index.js';
import { programUsesMicrobit } from '../BlockDefs.js';

export function wireMicrobit({ programManager, worldStore, toast }) {
  const hub = getMicrobit();
  setMicrobitToast(toast);
  programManager.microbit = hub;
  hub.on('event', (e) => programManager.microbitEvent(e));

  const pill = () => {
    showMicrobitPill().catch((err) => console.error('Could not show the micro:bit pill:', err));
  };
  programManager.onMicrobitProgram = pill;

  // Once per world, not once per record: a world of thirty programmed copies is one pill.
  let shownForWorld = false;
  worldStore.onRecordAdded = (record) => {
    if (shownForWorld || !programUsesMicrobit(record?.program)) return;
    shownForWorld = true;
    pill();
  };

  const release = () => {
    shownForWorld = false;
    hub.releaseWants();
    hub.clear();
  };
  worldStore.onWorldReplaced = release;
  return { hub, release };
}
