// A real micro:bit on a USB cable, through the micro:bit Foundation's own connection library
// (@microbit/microbit-connection, MIT), which is what their Python Editor and CreateAI run on.
// One WebUSB connection does all three jobs: choosing the board, flashing the Edusim Link onto
// it, and the serial line the protocol travels over.
//
// Imported lazily: the library is only fetched when a student actually presses Connect or Set
// up, so a page that never meets a micro:bit pays nothing for it.
//
// THE LIBRARY PAUSES THE CONNECTION WHEN THE TAB IS HIDDEN (its `pauseOnHidden` default) and
// takes it back when the tab is shown. That is exactly what Edusim needs: /app/, /hifi/ and
// /stages/ share an origin and only one page can hold a USB device at a time, and a hidden tab
// has stopped requestAnimationFrame anyway, so its programs lose nothing by letting go.

export function usbSupported() {
  return typeof navigator !== 'undefined' && !!navigator.usb;
}

const STATUS = {
  Connected: 'connected',
  Connecting: 'connecting',
  Paused: 'paused',
  Disconnected: 'disconnected',
  NoAuthorizedDevice: 'none',
};

export class UsbTransport {
  constructor(hub, { hexUrl }) {
    this.hub = hub;
    this.hexUrl = hexUrl;
    this.conn = null;
    this.buffer = '';
    this.queue = Promise.resolve();
    hub.attach(this);
  }

  async ensure() {
    if (this.conn) return this.conn;
    const { createUSBConnection, DeviceSelectionMode } = await import('@microbit/microbit-connection/usb');
    // UseAnyAllowed: a board this site has been allowed before is reconnected with no chooser,
    // which is what makes the second visit a single click.
    const conn = createUSBConnection({ deviceSelectionMode: DeviceSelectionMode.UseAnyAllowed });
    conn.addEventListener('status', ({ status }) => this.hub.setUsbStatus(STATUS[status] ?? 'disconnected'));
    conn.addEventListener('serialdata', ({ data }) => this.onData(data));
    conn.addEventListener('serialreset', () => { this.buffer = ''; });
    conn.addEventListener('backgrounderror', ({ error }) => console.warn('micro:bit:', error?.code, error?.message));
    await conn.initialize();
    this.conn = conn;
    return conn;
  }

  onData(text) {
    this.buffer += text;
    let i;
    while ((i = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, i);
      this.buffer = this.buffer.slice(i + 1);
      this.hub.receiveLine(line);
    }
    if (this.buffer.length > 512) this.buffer = '';
  }

  // Must be called from a click: the browser's device chooser needs a user gesture.
  async connect() {
    const conn = await this.ensure();
    await conn.connect();
  }

  // Reconnects a board this site has been allowed before, with no chooser and no click. Does
  // nothing (and asks nothing) if there is none.
  async reconnectQuietly() {
    if (!usbSupported()) return false;
    const devices = await navigator.usb.getDevices().catch(() => []);
    if (!devices.length) return false;
    try {
      const conn = await this.ensure();
      if (conn.status === 'Connected') return true;
      await conn.connect();
      return true;
    } catch {
      return false;
    }
  }

  async disconnect() {
    await this.conn?.disconnect();
  }

  // Writes are queued so lines never interleave, and a failed write (the cable pulled out) is
  // dropped rather than thrown into the middle of somebody's program.
  write(line) {
    const conn = this.conn;
    if (!conn) return;
    this.queue = this.queue.then(() => conn.serialWrite(`${line}\n`)).catch(() => {});
  }

  // Puts the Edusim Link on the board. `progress(fraction)` is 0 to 1. Leaves the connection
  // open, and the board says hello again once it restarts.
  async flash(progress = () => {}) {
    const conn = await this.ensure();
    if (conn.status !== 'Connected') await conn.connect();
    const hex = await fetch(this.hexUrl).then((r) => {
      if (!r.ok) throw new Error(`Could not fetch the Edusim Link (${r.status}).`);
      return r.text();
    });
    await conn.flash(async () => hex, {
      partial: true,
      progress: (stage, pct) => progress(pct == null ? 0 : pct > 1 ? pct / 100 : pct),
    });
    this.hub.linkVersion = 0;
    setTimeout(() => this.write('H'), 1500);
  }
}
