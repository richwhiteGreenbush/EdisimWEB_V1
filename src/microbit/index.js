// The one micro:bit for this page. Everything else asks for it here, so the 3D app, HiFi and
// Edusim Stages each have exactly one hub, one USB connection and one panel.
//
// Nothing here touches the DOM or USB until it is asked to (a program reading a sensor in node,
// in the check tools, gets a hub and nothing else).

import { MicrobitHub } from './MicrobitHub.js';

let hub = null;
let usb = null;
let panel = null;
let toastFn = null;

// Where the Edusim Link hex is served: each app's own public folder (tools/build-microbit-hex.mjs
// writes all three), resolved against the page, so /app/, /hifi/ and /stages/ each fetch their own.
export function linkHexUrl() {
  return new URL('microbit/edusim-link.hex', document.baseURI).href;
}

export function getMicrobit() {
  hub ??= new MicrobitHub();
  return hub;
}

// Optional: how the panel reports problems. Each app passes its own toast.
export function setMicrobitToast(fn) {
  toastFn = fn;
}

async function ensurePanel() {
  if (panel) return panel;
  const [{ UsbTransport }, { MicrobitPanel }] = await Promise.all([
    import('./UsbTransport.js'),
    import('./MicrobitPanel.js'),
  ]);
  const h = getMicrobit();
  const hexUrl = linkHexUrl();
  usb ??= new UsbTransport(h, { hexUrl });
  panel ??= new MicrobitPanel({ hub: h, usb, hexUrl, toast: (m) => toastFn?.(m) });
  return panel;
}

// Opens the panel (the Connect button on a palette's micro:bit category).
export async function openMicrobitPanel() {
  (await ensurePanel()).open();
}

// Shows the folded pill: a project or world that uses a micro:bit has just opened. A board this
// site was allowed before is reconnected quietly at the same time, so a student who plugged in
// yesterday is ready with no clicks at all.
export async function showMicrobitPill() {
  const p = await ensurePanel();
  p.showPill();
  usb?.reconnectQuietly();
}
