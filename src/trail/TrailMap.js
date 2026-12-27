// The picture of a world's trail: one drawing, used twice. The map board standing at the entrance
// (props/TrailProps.js) paints it on its face, and the Map panel (trail/Trail.js) shows the same picture
// with real buttons over the stops. One description, so the two cannot disagree.
//
// HEADS UP: whatever is ahead of the student on arrival is at the top. A north-up map asks a seven-year-old
// to turn it in their head before they can use it.

export const STOP_COLORS = ['#e0455f', '#f08a24', '#e6b800', '#35a56f', '#169db0', '#3d7ff0', '#8a5cf5', '#d14fa8', '#a8623a', '#5b6b7f'];
export const stopColor = (number, color) => color || STOP_COLORS[(number - 1) % STOP_COLORS.length];

// Which way is up and which is right on the map, for a student who arrives facing `yaw`.
const axes = (yaw = 0) => ({ fx: -Math.sin(yaw), fz: -Math.cos(yaw), rx: Math.cos(yaw), rz: -Math.sin(yaw) });

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const FONT = '"Fredoka", "Trebuchet MS", "Helvetica Neue", sans-serif';

/**
 * Draws the map and returns where each stop landed, as { number, u, v } with u and v 0..1 from the TOP
 * LEFT, plus the disc radius in the same units of width.
 */
export function drawTrailMap(ctx, w, h, {
  title = '', stops = [], path = [], you = [0, 0], yaw = 0, features = [], ground = '#a9d68a', paper = '#fffaf0', hint = true, heading = null,
} = {}) {
  const ink = '#1e2a3a';
  const head = title ? h * 0.13 : 0;
  const foot = hint ? h * 0.085 : 0;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  // The land.
  const m = w * 0.022;
  // Past a dozen stops there is no room for a name beside every number: the numbers stay on the map and the
  // names go in a list next to it. (The Map panel has its own list, of buttons.)
  const many = stops.length > 12, list = many && title ? w * 0.4 : 0;
  const box = { x: m, y: head + m * 0.6, w: w - 2 * m - list, h: h - head - foot - m * 1.2 };
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, w * 0.028);
  ctx.fillStyle = ground;
  ctx.fill();
  ctx.clip();

  const { fx, fz, rx, rz } = axes(yaw);
  const flat = ([x, z]) => [(x - you[0]) * rx + (z - you[1]) * rz, (x - you[0]) * fx + (z - you[1]) * fz];
  const all = [[...you], ...stops.map((s) => [s.x, s.z]), ...path].map(flat);
  let x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  let y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
  const padX = w * (many ? 0.05 : 0.12), padTop = w * 0.055, padBottom = w * (title ? 0.092 : 0.07);
  const scale = Math.min((box.w - 2 * padX) / Math.max(20, x1 - x0), (box.h - padTop - padBottom) / Math.max(20, y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const midX = box.x + box.w / 2, midY = box.y + (box.h - padBottom + padTop) / 2;
  const at = (p) => { const [a, b] = flat(p); return [midX + (a - cx) * scale, midY - (b - cy) * scale]; };

  // Soft ground variation, so it reads as a place rather than a coloured rectangle.
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#20401c';
    ctx.beginPath();
    ctx.ellipse(box.x + ((i * 0.7549) % 1) * box.w, box.y + ((i * 0.5698 + 0.13) % 1) * box.h, w * (0.05 + (i % 5) * 0.012), w * (0.028 + (i % 3) * 0.01), i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const f of features) {
    const [px, py] = at([f.x, f.z]);
    ctx.fillStyle = f.color || '#7fb0d8';
    ctx.strokeStyle = 'rgba(30, 42, 58, 0.35)';
    ctx.lineWidth = w * 0.003;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate((f.turn || 0) + yaw);
    ctx.beginPath();
    if (f.r) ctx.ellipse(0, 0, f.r * scale, (f.r2 || f.r) * scale, 0, 0, Math.PI * 2);
    else ctx.rect((-f.w / 2) * scale, (-f.d / 2) * scale, f.w * scale, f.d * scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // The trail.
  if (path.length > 1) {
    const line = path.map(at);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const trace = () => { ctx.beginPath(); line.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke(); };
    ctx.strokeStyle = 'rgba(30, 42, 58, 0.28)'; ctx.lineWidth = w * 0.021; trace();
    ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = w * 0.015; trace();
    ctx.strokeStyle = '#c98f3c'; ctx.lineWidth = w * 0.0038; ctx.setLineDash([w * 0.011, w * 0.011]); trace();
    ctx.setLineDash([]);
  }

  // Labels: beside the disc, on whichever side is clearest.
  const R = w * (title ? 0.031 : 0.0265) * (many ? (title ? 0.74 : 1.26) : 1);
  const marks = stops.map((s) => ({ s, p: at([s.x, s.z]) }));
  const youAt = at(you);
  const taken = marks.map(({ p }) => [p[0] - R, p[1] - R, p[0] + R, p[1] + R]);
  taken.push([youAt[0] - R * 1.2, youAt[1] - R * 1.2, youAt[0] + R * 1.2, youAt[1] + R * 1.2]);
  const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  // The board is read from twelve feet away, the panel from two.
  const size = Math.min(w * 0.0285, h * 0.045) * (title ? 1.32 : 1);
  const labels = [];
  // The path is worth keeping clear too, though not as much as another name.
  const track = path.map(at);
  const label = (text, p, r, bold) => {
    ctx.font = `600 ${size}px ${FONT}`;
    const tw = ctx.measureText(text).width + size * 0.9, th = size * 1.5;
    let best = null;
    // Round the disc, close in first; then further out, joined to it by a line.
    for (const far of [0, th * 0.9, th * 1.9, th * 3]) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
        const cx2 = p[0] + c * (r + 3 + far + tw / 2) * (Math.abs(c) > 0.35 ? 1 : 0.5) , cy2 = p[1] + d * (r + 3 + far + th / 2);
        const b = [cx2 - tw / 2, cy2 - th / 2, cx2 + tw / 2, cy2 + th / 2];
        const out = Math.max(0, box.x + 4 - b[0]) + Math.max(0, b[2] - box.x - box.w + 4) + Math.max(0, box.y + 4 - b[1]) + Math.max(0, b[3] - box.y - box.h + 4);
        const own = overlap(b, [p[0] - r, p[1] - r, p[0] + r, p[1] + r]);
        const crossed = track.reduce((n, [tx, ty]) => n + (tx > b[0] && tx < b[2] && ty > b[1] && ty < b[3] ? 1 : 0), 0);
        const cost = taken.reduce((sum, t) => sum + overlap(b, t), 0) * 4 + own * 4 + out * th * 6 + crossed * th * 2 + far * th * 0.5 + (Math.abs(d) > 0.3 ? th * 2 : 0) + (c < 0 ? th : 0);
        if (!best || cost < best.cost) best = { cost, b, far };
      }
    }
    taken.push(best.b);
    labels.push({ text, b: best.b, bold, from: best.far ? p : null });
  };
  // Those with most neighbours choose first.
  const crowd = (m) => marks.reduce((n, o) => n + (o !== m && Math.hypot(o.p[0] - m.p[0], o.p[1] - m.p[1]) < w * 0.16 ? 1 : 0), 0);
  if (!many) for (const { s, p } of [...marks].sort((a, b) => crowd(b) - crowd(a))) label(s.title, p, R);
  label('You are here', youAt, R * 1.2, true);
  ctx.strokeStyle = 'rgba(30, 42, 58, 0.55)';
  ctx.lineWidth = w * 0.0022;
  for (const { b, from } of labels) {
    if (!from) continue;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(Math.max(b[0], Math.min(b[2], from[0])), Math.max(b[1], Math.min(b[3], from[1])));
    ctx.stroke();
  }
  for (const { text, b, bold } of labels) {
    roundRect(ctx, b[0], b[1], b[2] - b[0], b[3] - b[1], (b[3] - b[1]) / 2);
    ctx.fillStyle = bold ? ink : 'rgba(255, 255, 255, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 42, 58, 0.55)';
    ctx.lineWidth = w * 0.0016;
    ctx.stroke();
    ctx.fillStyle = bold ? '#ffffff' : ink;
    ctx.font = `600 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2 + size * 0.05);
  }

  // The student: a star, and which way they are looking when that is known.
  ctx.save();
  ctx.translate(...youAt);
  if (heading != null) {
    const a = yaw - heading - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, R * 3.6, a - 0.55, a + 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 210, 63, 0.55)';
    ctx.fill();
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = R * (i % 2 ? 0.62 : 1.35), a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = ink;
  ctx.lineJoin = 'round';
  ctx.lineWidth = w * 0.004;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const spots = [];
  for (const { s, p } of marks) {
    ctx.beginPath();
    ctx.arc(p[0], p[1], R, 0, Math.PI * 2);
    ctx.fillStyle = stopColor(s.number, s.color);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = w * 0.005;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p[0], p[1], R + w * 0.0028, 0, Math.PI * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = w * 0.0024;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${R * 1.35}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s.number), p[0], p[1] + R * 0.07);
    spots.push({ number: s.number, u: p[0] / w, v: p[1] / h });
  }
  ctx.restore();

  if (list) {
    const rowH = box.h / stops.length, x = w - m - list + w * 0.03, r = rowH * 0.43;
    stops.forEach((s, i) => {
      const y = box.y + rowH * (i + 0.5);
      ctx.fillStyle = stopColor(s.number, s.color);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${r * 1.25}px ${FONT}`; ctx.fillText(String(s.number), x, y + r * 0.07);
      ctx.fillStyle = ink; ctx.textAlign = 'left';
      let t = rowH * 0.78;
      do { ctx.font = `600 ${t}px ${FONT}`; t -= 1; } while (t > 8 && ctx.measureText(s.title).width > list - w * 0.075);
      ctx.fillText(s.title, x + r + w * 0.012, y + rowH * 0.03);
    });
  }

  if (title) {
    let t = head * 0.6;
    const text = `Map of ${title}`;
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    do { ctx.font = `700 ${t}px ${FONT}`; t -= 1; } while (t > 10 && ctx.measureText(text).width > w * 0.92);
    ctx.fillText(text, w / 2, head * 0.56);
  }
  if (hint) {
    ctx.fillStyle = ink;
    ctx.font = `600 ${foot * 0.5}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Click a number to go there', w / 2, h - foot * 0.5);
  }
  return { spots, radius: R / w };
}

/** The canvas is drawn before the web font has arrived on a first visit: draw it again when it has. */
export function whenFontReady(redraw) {
  const fonts = typeof document !== 'undefined' ? document.fonts : null;
  if (!fonts?.load || fonts.check?.(`700 40px Fredoka`)) return;
  fonts.load('700 40px Fredoka').then((faces) => { if (faces.length) redraw(); }, () => {});
}
