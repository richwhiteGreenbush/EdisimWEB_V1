// Builds the Edusim Link hex: MicroPython for the micro:bit V2 with microbit/edusim-link/main.py
// in its file system, written to every app's public folder so each can flash it:
//
//   public/microbit/edusim-link.hex          the 3D app (/app/)
//   HiFi/public/microbit/edusim-link.hex     HiFi has its own public folder
//   Stages/public/microbit/edusim-link.hex   Edusim Stages
//
//   node tools/build-microbit-hex.mjs [--runtime path/to/micropython-v2.hex]
//
// THE RUNTIME. The default is microbit/edusim-link/micropython-v2.0.0-beta.5.hex, the V2 half of
// the MicroPython that the `uflash` package (MIT) bundles, because it was the one that could be
// fetched when this was built. It has everything main.py uses (uart, pin_logo, microphone, Sound,
// speaker). A newer release from the micro:bit Foundation
// (github.com/microbit-foundation/micropython-microbit-v2/releases) drops straight in with
// --runtime; a universal hex is fine, only its V2 half is used.
//
// Rebuild after any change to main.py, and bump VERSION there and LINK_VERSION in
// src/microbit/protocol.js together.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MicropythonFsHex } from '@microbit/microbit-fs';
import { isUniversalHex } from '@microbit/microbit-universal-hex';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const runtimeArg = args.indexOf('--runtime');
const runtime = runtimeArg >= 0
  ? path.resolve(args[runtimeArg + 1])
  : path.join(ROOT, 'microbit/edusim-link/micropython-v2.0.0-beta.5.hex');

const V2 = 0x9903;
const main = fs.readFileSync(path.join(ROOT, 'microbit/edusim-link/main.py'), 'utf8');

const pyVersion = Number(/^VERSION = (\d+)/m.exec(main)?.[1]);
const jsVersion = Number(/export const LINK_VERSION = (\d+)/.exec(
  fs.readFileSync(path.join(ROOT, 'src/microbit/protocol.js'), 'utf8'))?.[1]);
if (!pyVersion || pyVersion !== jsVersion) {
  console.error(`main.py VERSION (${pyVersion}) and protocol.js LINK_VERSION (${jsVersion}) differ.`);
  process.exit(1);
}

const runtimeHex = fs.readFileSync(runtime, 'utf8');
// A universal hex carries its own board ids; a plain V2 hex has to be told which board it is for.
const fsHex = new MicropythonFsHex(isUniversalHex(runtimeHex) ? runtimeHex : [{ hex: runtimeHex, boardId: V2 }]);
fsHex.write('main.py', main);
const hex = fsHex.getIntelHex(V2);

for (const dir of ['public', 'HiFi/public', 'Stages/public']) {
  const out = path.join(ROOT, dir, 'microbit');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'edusim-link.hex'), hex);
}
console.log(`Edusim Link v${pyVersion}: ${(hex.length / 1024).toFixed(0)} KB, main.py ${main.length} bytes,`
  + ` runtime ${path.relative(ROOT, runtime)}`);
