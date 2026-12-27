import * as THREE from 'three';
import {
  standard,
  box,
  cyl,
  group,
  cardTexture,
  signPanel,
  canvasTexture,
  relief,
  wrapText,
  wrapLines,
} from '../PropKit.js';
import { CATEGORIES } from '../BlockDefs.js';

// Props shared by more than one preset world: the info placards that carry each
// world's teaching text, plain signage, benches, and lamp posts.

export { bench, lampPost, planter, infoPlacard } from './park/Furniture.js';

// A flat wall-mounted plaque (no stand) -- for hanging next to artwork or on a
// building. `depth` pushes it off whatever surface it is placed against.
export function wallPlacard({ title, body, eyebrow, accent = '#8c6b3f', width = 1.6 } = {}) {
  const height = width * 0.625;
  const frame = standard({ color: 0x2f2b26, roughness: 0.6 });
  const g = group(box(width + 0.06, height + 0.06, 0.05, frame, 0, 0, 0));
  const face = signPanel(width, height, cardTexture({ title, body, eyebrow, accent }));
  face.position.z = 0.031;
  g.add(face);
  return g;
}

// Free-standing signage on two posts: a building name, an aisle heading, a trail sign.
export function standingSign({
  lines = ['SIGN'],
  subtitle = '',
  width = 8,
  height = 2.4,
  postHeight = 5,
  face = '#1d3b2a',
  ink = '#f3ead6',
  accent = '#c9a227',
} = {}) {
  const post = standard({ color: 0x4a4136, roughness: 0.85, ...relief('wood', { seed: 17, repeat: 4 }) });
  const g = group();

  const inset = width / 2 - 0.5;
  g.add(cyl(0.16, 0.2, postHeight, post, -inset, postHeight / 2, 0, 12));
  g.add(cyl(0.16, 0.2, postHeight, post, inset, postHeight / 2, 0, 12));

  const texture = canvasTexture(1024, 1024 * (height / width), (ctx, w, h) => {
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';

    // SHRINK TO FIT. Both the title and the subtitle were drawn at a fixed fraction of the
    // panel height with no measurement, so any string too long for the board simply ran off
    // BOTH edges and was clipped mid-word -- Ellis Island's "1907 - twelve million people
    // came through this door" arrived as "07 - twelve million people came through this do".
    // The same fixed-size mistake `welcomeBoard` and `organelleTag` each had, and the same
    // fix: measure, and step the size down until it fits the drawable width.
    const fit = (text, size, maxWidth, weight = '', family = 'Georgia, "Times New Roman", serif') => {
      let s = size;
      for (let i = 0; i < 24; i++) {
        ctx.font = `${weight}${s}px ${family}`;
        if (ctx.measureText(text).width <= maxWidth) break;
        s *= 0.94;
      }
      return s;
    };
    const inner = w - 80;
    const titleSize = subtitle ? h * 0.3 : h * 0.4;
    const startY = subtitle ? h * 0.42 : h * 0.62;
    lines.forEach((line, i) => {
      const s = fit(line, titleSize, inner, 'bold ');
      ctx.font = `bold ${s}px Georgia, "Times New Roman", serif`;
      ctx.fillText(line, w / 2, startY + i * titleSize * 1.1);
    });

    if (subtitle) {
      ctx.fillStyle = accent;
      const s = fit(subtitle, h * 0.15, inner, '', '"Helvetica Neue", Arial, sans-serif');
      ctx.font = `${s}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(subtitle, w / 2, h * 0.78);
    }
  });

  const panelY = postHeight - height / 2 - 0.4;
  const panel = signPanel(width, height, texture);
  panel.position.set(0, panelY, 0.001);
  g.add(box(width + 0.12, height + 0.12, 0.1, post, 0, panelY, -0.06), panel);

  return g;
}

export { shadeTree } from './park/Foliage.js';

// A "your turn" board: a big, bright sign setting a programming challenge for one
// particular object in the world, with the exact blocks to snap together.
//
// Deliberately loud, and deliberately unlike infoPlacard. A placard is a museum label —
// cream card, brown rule, read it if you like. This is a call to action, and it has to
// win against a T. rex or a heart the size of a car for a student's attention, so it is
// twice the size, chest-height on two posts, and led by a saturated colour band.
//
// The step chips are coloured from `CATEGORIES` in BlockDefs.js, NOT from a copy of
// those hex values. That import is the whole trick of this prop: the orange chip on the
// sign is the same orange as the `repeat` block the student is about to go and drag, so
// the sign is teaching the palette at the same time as the task. Redefining the colours
// locally would let the two drift apart silently, which is exactly the confusion this is
// meant to prevent.
export function activityBoard({
  number = 1,
  title = 'Your turn',
  target = '',
  steps = [],
  tip = '',
  accent = '#ff7a3d',
  width = 6.4,
  height = 5.5,
  postHeight = 9,
} = {}) {
  const post = standard({ color: 0x39332b, roughness: 0.7, metalness: 0.3, ...relief('metal', { seed: 97, repeat: 3 }) });
  const g = group();

  // Posts OUTSIDE the panel, not tucked inside its edges the way standingSign puts
  // them. That works there because its text is centred; here every line is left-aligned
  // and starts a few inches in from the edge, so an inset post stands directly in front
  // of the first character of every single line.
  const inset = width / 2 + 0.28;
  g.add(cyl(0.17, 0.22, postHeight, post, -inset, postHeight / 2, 0, 12));
  g.add(cyl(0.17, 0.22, postHeight, post, inset, postHeight / 2, 0, 12));

  const texture = canvasTexture(1024, 880, (ctx, w, h) => {
    const round = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    };

    ctx.fillStyle = '#fdfaf3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Header band.
    ctx.fillStyle = accent;
    ctx.fillRect(16, 16, w - 32, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('⚡ ACTIVITY', 46, 94);
    ctx.textAlign = 'right';
    ctx.font = 'bold 62px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(String(number), w - 46, 98);
    ctx.textAlign = 'left';

    // One pass measures and the same pass draws, so what fits is what is painted: a board with little on
    // it gets big type, and a long tip shrinks the lot rather than running off the bottom.
    const SANS = '"Helvetica Neue", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
    const lay = (k, paint) => {
      const text = (body, font, size, lead, x, y, room, color) => {
        ctx.font = `${font[0]} ${size}px ${font[1]}`;
        const lines = wrapLines(ctx, body, room);
        if (paint) { ctx.fillStyle = color; lines.forEach((line, i) => ctx.fillText(line, x, y + size * 0.8 + i * lead)); }
        return y + lines.length * lead;
      };
      let y = 132 + 26 * k;
      y = text(title, ['bold', SERIF], 50 * k, 57 * k, 46, y, w - 92, '#241f1a') + 8 * k;
      if (target) y = text(target, ['', SANS], 31 * k, 38 * k, 46, y, w - 92, '#4a4137') + 14 * k;
      // The blocks, drawn as the chips they will look like in the editor. Indented by
      // depth, because a student's first real difficulty with a C-block is not knowing
      // that "inside" is a place.
      for (const step of steps) {
        const x = 46 + (step.depth || 0) * 42, room = w - 46 - x;
        let size = 32 * k;
        ctx.font = `bold ${size}px ${SANS}`;
        const wide = ctx.measureText(step.text).width;
        if (wide > room - 48) { size *= (room - 48) / wide; ctx.font = `bold ${size}px ${SANS}`; }
        if (paint) {
          const chip = Math.min(room, wide + 48), high = 54 * k;
          ctx.fillStyle = CATEGORIES[step.cat]?.dark || '#5f5f5f'; round(x, y + 5, chip, high, 16); ctx.fill();
          ctx.fillStyle = CATEGORIES[step.cat]?.fill || '#8d8d8d'; round(x, y, chip, high, 16); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.fillText(step.text, x + 24, y + high / 2 + size * 0.36);
        }
        y += 66 * k;
      }
      if (!tip) return y + 20;
      const size = Math.min(36, 29 * k), lead = size * 1.24;
      ctx.font = `italic ${size}px ${SERIF}`;
      const high = wrapLines(ctx, tip, w - 112).length * lead + 34, top = paint ? h - 28 - high : y + 10;
      if (paint) {
        ctx.fillStyle = 'rgba(0,0,0,0.055)'; round(30, top, w - 60, high, 18); ctx.fill();
        text(tip, ['italic', SERIF], size, lead, 56, top + 17, w - 112, '#3f372e');
      }
      return top + high + 28;
    };
    let k = 1.5;
    while (k > 0.5 && lay(k, false) > h) k -= 0.03;
    lay(k, true);
  });

  // Self-lit, using its own artwork as the emissive map.
  //
  // A big flat panel facing away from the sun is a black silhouette -- the trap this
  // project has already hit on Mars -- and it bites hardest here, because this is the one
  // sign a student MUST be able to read. On the Moon, with the hemisphere fill at 0.35
  // and no atmosphere to bounce anything, a board turned even slightly away from the sun
  // came out as a solid black rectangle. Aiming every board at the sun is not a fix
  // either: they can be approached from any direction, in any world.
  //
  // The intensity is a balance -- high enough to stay legible in lunar shadow, low enough
  // that it is not a backlit advertising hoarding at noon in the park.
  const panelY = postHeight - height / 2 - 0.5;
  const panel = signPanel(width, height, texture, { emissive: '#ffffff', emissiveIntensity: 0.5 });
  panel.position.set(0, panelY, 0.001);
  g.add(box(width + 0.16, height + 0.16, 0.12, post, 0, panelY, -0.07), panel);

  return g;
}

// A big greeting board: a few lines of large centred type saying what this place is for.
//
// Deliberately NOT an infoPlacard or a standingSign. A placard is a museum label you
// stoop to read, and standingSign is built around one line plus a subtitle -- give it
// three and the third falls off the bottom of its own canvas, because it sizes its type
// off the panel height and starts at a fixed fraction of it. This one measures its whole
// block of text first and centres it, so the caller can pass one line or four.
//
// The face is dark, unlike the two cream boards it stands beside. In an open field the
// only things to see are green ground and blue sky, and a third cream rectangle in the
// row would read as one more of the same; the dark panel with white type is the one a
// student's eye goes to first.
export function welcomeBoard({
  eyebrow = '',
  lead = '',
  lines = [],
  footnote = '',
  face = '#15334d',
  ink = '#f6f2e7',
  accent = '#ffc457',
  width = 12,
  height = 4.6,
  postHeight = 9.2,
} = {}) {
  const post = standard({ color: 0x39332b, roughness: 0.7, metalness: 0.3, ...relief('metal', { seed: 41, repeat: 3 }) });
  const g = group();

  const inset = width / 2 + 0.3;
  g.add(cyl(0.2, 0.26, postHeight, post, -inset, postHeight / 2, 0, 12));
  g.add(cyl(0.2, 0.26, postHeight, post, inset, postHeight / 2, 0, 12));

  const texture = canvasTexture(1400, Math.round(1400 * (height / width)), (ctx, w, h) => {
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    const eyebrowSize = Math.round(h * 0.075);
    const leadSize = Math.round(h * 0.115);
    const bigSize = Math.round(h * 0.185);
    const footSize = Math.round(h * 0.08);

    // The big lines are SHRUNK TO FIT, and every line takes the same reduced size so the
    // block still reads as one block.
    //
    // Without this they are drawn at a fixed size with no measurement at all, so one line
    // a few words too long simply runs off both edges of the board -- clipped mid-word,
    // with nothing on screen to say why. A caller cannot predict the limit either, since
    // it depends on the board's width and on how many lines there are. This is the same
    // treatment cardTexture() already gives its body text, and for the same reason.
    //
    // It is measured HERE, above blockH, because blockH is what centres the whole stack
    // vertically -- computed from the unfitted size, a shrunk block sits visibly low.
    const maxLineWidth = w - 130;                 // inside the accent rule, with air
    // The font string has to be the REAL one -- the footnote is set in an italic serif and
    // measuring it in the sans the headings use gets its width wrong by about a tenth.
    const shrunk = (size, font, text) => {
      let px = size;
      ctx.font = font(px);
      while (px > 12 && ctx.measureText(text).width > maxLineWidth) {
        px -= 2;
        ctx.font = font(px);
      }
      return px;
    };
    const sans = (weight) => (px) => `${weight}${px}px "Helvetica Neue", Arial, sans-serif`;
    const serifItalic = (px) => `italic ${px}px Georgia, "Times New Roman", serif`;

    let fitted = bigSize;
    for (const line of lines) fitted = Math.min(fitted, shrunk(fitted, sans('bold '), line));

    // THE LEAD AND THE FOOTNOTE ARE FITTED TOO, and they did not used to be. They were drawn
    // at a fixed fraction of the board's height with no measurement at all, so one sentence a
    // few words too long ran off BOTH edges, clipped mid-word, with nothing on screen to say
    // why -- which is exactly what "Five robots. Five programs. Each one harder than the
    // last." did on the Robot Challenge Field's board. It is the same failure `lines` was
    // given a fitter for, and the same one standingSign's title needed; a caller cannot
    // predict the limit either, since it depends on the board's width.
    const leadFitted = lead ? shrunk(leadSize, sans(''), lead) : leadSize;
    const footFitted = footnote ? shrunk(footSize, serifItalic, footnote) : footSize;

    // Measured and centred as a block, rather than laid out from a fixed top: the
    // caller decides how many lines there are, and only the total tells us where to start.
    const blockH =
      (eyebrow ? eyebrowSize * 1.9 : 0) +
      (lead ? leadFitted * 1.6 : 0) +
      lines.length * fitted * 1.2 +
      (footnote ? footFitted * 2.1 : 0);

    ctx.textAlign = 'center';
    let y = (h - blockH) / 2;

    if (eyebrow) {
      ctx.fillStyle = accent;
      ctx.font = `bold ${eyebrowSize}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(eyebrow, w / 2, y + eyebrowSize);
      y += eyebrowSize * 1.9;
    }

    if (lead) {
      ctx.fillStyle = 'rgba(246,242,231,0.78)';
      ctx.font = `${leadFitted}px "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(lead, w / 2, y + leadFitted);
      y += leadFitted * 1.6;
    }

    // The last line takes the accent colour. On a board whose whole job is one sentence,
    // that is what stops it reading as a paragraph and makes it land as a call to action.
    ctx.font = `bold ${fitted}px "Helvetica Neue", Arial, sans-serif`;
    lines.forEach((line, i) => {
      ctx.fillStyle = i === lines.length - 1 ? accent : ink;
      ctx.fillText(line, w / 2, y + fitted);
      y += fitted * 1.2;
    });

    if (footnote) {
      ctx.fillStyle = 'rgba(246,242,231,0.62)';
      ctx.font = serifItalic(footFitted);
      ctx.fillText(footnote, w / 2, y + footFitted * 1.4);
    }

    ctx.textAlign = 'left';
  });

  // Emissive for the same reason activityBoard is: a big flat panel with the sun behind
  // it renders as a black slab, and this is the first thing a student is meant to read.
  const panelY = postHeight - height / 2 - 0.5;
  const panel = signPanel(width, height, texture, { emissive: '#ffffff', emissiveIntensity: 0.45 });
  panel.position.set(0, panelY, 0.001);
  g.add(box(width + 0.18, height + 0.18, 0.14, post, 0, panelY, -0.08), panel);

  return g;
}

// A walkthrough on a board: the steps of one tutorial, standing in the world the student
// is meant to follow them in.
//
// It carries BOTH numbered instructions and block chips because the two tutorials it was
// built for need one each -- building a rocket is a list of things to do with the mouse,
// programming it is a stack of blocks to copy -- and a student meets them back to back.
// Two prop kinds that differed only in which half they drew would drift apart.
//
// The chips come from `CATEGORIES` in BlockDefs.js, exactly as activityBoard's do: the
// orange chip painted here is the same orange as the block being described, so the board
// teaches the palette while it teaches the task.
export function tutorialBoard({
  kicker = 'HOW TO',
  number = null,
  title = '',
  intro = '',
  steps = [],
  blocks = [],
  tip = '',
  accent = '#c2521f',
  width = 9,
  height = 7.6,
  postHeight = 10.6,
  // Dark iron by default, because that is what a board stands on in every outdoor world
  // here. Somewhere with no weather to rust in wants its own answer -- Space Station
  // Survival passes station grey, since two brown posts on a plated deck read as timber.
  postColor = 0x39332b,
} = {}) {
  const post = standard({ color: postColor, roughness: 0.7, metalness: 0.3, ...relief('metal', { seed: 73, repeat: 3 }) });
  const g = group();

  // Posts outside the panel, not inset -- every line here is left-aligned and starts a
  // few inches in, so an inset post stands in front of the first character of all of them.
  const inset = width / 2 + 0.28;
  g.add(cyl(0.17, 0.22, postHeight, post, -inset, postHeight / 2, 0, 12));
  g.add(cyl(0.17, 0.22, postHeight, post, inset, postHeight / 2, 0, 12));

  const texture = canvasTexture(1200, Math.round(1200 * (height / width)), (ctx, w, h) => {
    const round = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + rw, y, x + rw, y + rh, r);
      ctx.arcTo(x + rw, y + rh, x, y + rh, r);
      ctx.arcTo(x, y + rh, x, y, r);
      ctx.arcTo(x, y, x + rw, y, r);
      ctx.closePath();
    };

    ctx.fillStyle = '#fdfaf3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);

    ctx.fillStyle = accent;
    ctx.fillRect(18, 18, w - 36, 122);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(kicker, 50, 100);
    if (number !== null) {
      ctx.textAlign = 'right';
      ctx.font = 'bold 62px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(String(number), w - 50, 102);
      ctx.textAlign = 'left';
    }

    const LEFT = 50;
    const COL = w - LEFT * 2;

    let headY = 216;
    if (title) {
      ctx.fillStyle = '#241f1a';
      ctx.font = 'bold 58px Georgia, "Times New Roman", serif';
      headY = wrapText(ctx, title, LEFT, headY, COL, 66);
    }
    if (intro) {
      ctx.fillStyle = '#5d5348';
      ctx.font = '31px "Helvetica Neue", Arial, sans-serif';
      headY = wrapText(ctx, intro, LEFT, headY + 20, COL, 39);
    }

    // One routine, run twice: once to measure and once to draw. Doing it any other way
    // means two pieces of layout arithmetic that have to agree and eventually will not.
    const body = (startY, size, paint) => {
      const lineH = Math.round(size * 1.3);
      const indent = Math.round(size * 2);
      const colW = COL - indent;
      let y = startY;

      const line = (text, x) => {
        if (paint) ctx.fillText(text, x, y + size * 0.82);
        y += lineH;
      };

      // Blocks BEFORE steps. A coding card reads "here is the stack, now go and change
      // it", so the thing to copy has to come first and the numbered steps are what to do
      // once it is running. A building card passes no blocks at all, so this costs it
      // nothing. Indented by depth, because a student's first real difficulty with a
      // C-block is not knowing that "inside" is a place.
      for (const block of blocks) {
        const depth = block.depth || 0;
        const x = LEFT + depth * 44;
        const chipH = Math.round(size * 1.7);
        ctx.font = `bold ${size}px "Helvetica Neue", Arial, sans-serif`;
        const chipW = Math.min(COL - depth * 44, ctx.measureText(block.text).width + 52);
        if (paint) {
          ctx.fillStyle = CATEGORIES[block.cat]?.dark || '#5f5f5f';
          round(x, y + 5, chipW, chipH, 16);
          ctx.fill();
          ctx.fillStyle = CATEGORIES[block.cat]?.fill || '#8d8d8d';
          round(x, y, chipW, chipH, 16);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(block.text, x + 26, y + chipH * 0.7);
        }
        y += chipH + Math.round(size * 0.36);
      }
      if (blocks.length && steps.length) y += Math.round(size * 0.5);

      steps.forEach((step, i) => {
        const top = y;
        if (step.lead) {
          ctx.font = `bold ${size}px "Helvetica Neue", Arial, sans-serif`;
          if (paint) ctx.fillStyle = '#241f1a';
          for (const l of wrapLines(ctx, step.lead, colW)) line(l, LEFT + indent);
        }
        if (step.text) {
          ctx.font = `${size}px "Helvetica Neue", Arial, sans-serif`;
          if (paint) ctx.fillStyle = '#4a4137';
          for (const l of wrapLines(ctx, step.text, colW)) line(l, LEFT + indent);
        }
        // The number disc last, from the row's remembered top: it has to be positioned
        // against the first line of the step, which is only known once the step is laid out.
        if (paint) {
          const r = size * 0.62;
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(LEFT + r + 2, top + r + 3, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.round(size * 0.8)}px "Helvetica Neue", Arial, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), LEFT + r + 2, top + r * 1.35 + 3);
          ctx.textAlign = 'left';
        }
        y += Math.round(size * 0.44);
      });

      return y - startY;
    };

    // THE TIP HAS TO BE MEASURED TOO, and until it was this line took two decisions blind
    // at once. `tipTop` was a fixed `h - 156` -- room for about three lines of the 28px
    // italic below -- so the steps were fitted to whatever was left ABOVE a line that had
    // nothing to do with how long the tip actually was, and the tip was then drawn from it
    // at a fixed size with no fit at all. Hand the board a four-line tip and both halves
    // fail together: the last step runs INTO the tip, and the tip runs off the bottom of
    // the panel. The Sunflower world's first building board did exactly that, printing
    // "move and program." on top of "The green ball decides lift-or-slide".
    //
    // This is the fifth time this project has found the same bug -- cardTexture's body,
    // standingSign's title, welcomeBoard's lead, the chalk blackboard's headline, now
    // this. Text drawn at a guessed size instead of a measured one.
    //
    // A three-line tip at 28px lands within three pixels of the old fixed number, so every
    // board already shipped is untouched; it is only the long ones that move.
    const tipLineH = (s) => Math.round(s * 1.25);
    const tipFirst = (s) => Math.round(s * 1.64);
    let tipSize = 28;
    let tipLines = [];
    if (tip) {
      const maxTipH = Math.round(h * 0.36);
      for (;;) {
        ctx.font = `italic ${tipSize}px Georgia, "Times New Roman", serif`;
        tipLines = wrapLines(ctx, tip, w - 112);
        const needed = tipFirst(tipSize) + (tipLines.length - 1) * tipLineH(tipSize) + Math.round(tipSize * 0.45);
        if (needed <= maxTipH || tipSize <= 18) break;
        tipSize -= 2;
      }
    }
    const tipH = tip
      ? tipFirst(tipSize) + (tipLines.length - 1) * tipLineH(tipSize) + Math.round(tipSize * 0.45)
      : 0;

    // Fit the steps to whatever room the title and the tip left, the way cardTexture fits
    // its body. How many lines a wrapped title runs to is not something a caller can
    // predict from the outside, and a board with its last step cut off is worse than one
    // set smaller. The floor is 18 rather than 22 because bottoming out used to mean
    // drawing over the tip; now it means small text, which is a thing a reader can walk
    // closer to. Below 18 the answer is to cut the words, not to shrink them further.
    const tipTop = tip ? h - 30 - tipH : h - 34;
    const available = tipTop - (headY + 26);
    let size = 34;
    while (size > 18 && body(0, size, false) > available) size -= 2;
    body(headY + 26, size, true);

    if (tip) {
      ctx.fillStyle = 'rgba(0,0,0,0.055)';
      round(30, tipTop, w - 60, h - tipTop - 30, 18);
      ctx.fill();
      ctx.fillStyle = '#4a4137';
      ctx.font = `italic ${tipSize}px Georgia, "Times New Roman", serif`;
      let ty = tipTop + tipFirst(tipSize);
      for (const l of tipLines) {
        ctx.fillText(l, 56, ty);
        ty += tipLineH(tipSize);
      }
    }
  });

  const panelY = postHeight - height / 2 - 0.5;
  const panel = signPanel(width, height, texture, { emissive: '#ffffff', emissiveIntensity: 0.5 });
  panel.position.set(0, panelY, 0.001);
  g.add(box(width + 0.16, height + 0.16, 0.12, post, 0, panelY, -0.07), panel);

  return g;
}

// The stand a web browser panel sits on.
//
// A browser panel is a WebGL bezel with a CSS3D <iframe> welded to its transform, and
// nothing else -- so left on its own it hangs in mid-air with clear sky underneath,
// which reads as a bug rather than as a screen. This is the missing furniture: a plinth,
// a column and a surround sized to the panel, so the thing looks bolted down.
//
// It is a SEPARATE placed object from the panel, not part of it. The panel has to stay
// exactly what it is -- one bezel mesh that Size/Move/Program and persistence already
// understand -- and welding scenery into it would mean every one of those paths growing
// a special case. The cost is that resizing the panel does not resize the stand, which
// is the right trade: a student who shrinks a panel has moved on from caring about its
// furniture.
export function browserKiosk({ width = 4, panelHeight = 2.6, centreY = 4 } = {}) {
  const steel = standard({ color: 0x2a2f35, roughness: 0.45, metalness: 0.65, ...relief('metal', { seed: 53, repeat: 3 }) });
  const g = group();

  const sillY = centreY - panelHeight / 2; // the panel's bottom edge -- where the column stops
  const inset = width / 2 - 0.18;

  g.add(cyl(1.15, 1.45, 0.22, steel, 0, 0.11, 0, 24));
  g.add(box(0.85, sillY - 0.22, 0.5, steel, 0, 0.22 + (sillY - 0.22) / 2, -0.1));
  g.add(box(width + 0.36, 0.26, 0.42, steel, 0, sillY - 0.05, -0.1));

  // A surround rather than a solid backing board: the panel is double-sided DOM content
  // and a backing board behind it would be the only thing visible from behind.
  for (const side of [-1, 1]) {
    g.add(box(0.22, panelHeight + 0.5, 0.32, steel, side * inset, centreY, -0.1));
  }
  g.add(box(width + 0.36, 0.22, 0.32, steel, 0, centreY + panelHeight / 2 + 0.15, -0.1));

  return g;
}

// A billboard that is a DOOR to another world: clicking it loads the world named in
// `world` instead of opening the usual Size/Move/Program panel.
//
// The travelling itself is not done here. This builder only stamps `portalWorld` onto the
// group it returns; ObjectMenu reads that off the picked object and reroutes the click.
// That split is deliberate -- a prop builder has no business knowing what a world store
// is, and putting the flag in userData means the whole existing pipeline (records,
// IndexedDB, world files, the duplicate block) carries a portal with no special cases at
// all, since the flag is rebuilt from the record's options on every load like everything
// else about a preset prop.
//
// It is deliberately LOUD and it deliberately says what it does. Every other object in
// this app opens a menu when you click it, so a sign that silently replaces the entire
// world would be a nasty surprise; the call-to-action strip along the bottom is what
// makes it a door rather than a trapdoor.
export function worldPortal({
  title = 'ANOTHER WORLD',
  subtitle = '',
  world = '',
  accent = '#c1272d',
  face = '#141c2e',
  width = 15,
  height = 8.5,
  postHeight = 14,
} = {}) {
  const post = standard({ color: 0x33383d, roughness: 0.6, metalness: 0.45, ...relief('metal', { seed: 67, repeat: 3 }) });
  const g = group();

  // Posts outside the panel, for activityBoard's reason: this artwork is edge-to-edge,
  // and an inset post stands in front of it.
  const inset = width / 2 + 0.4;
  g.add(cyl(0.22, 0.3, postHeight, post, -inset, postHeight / 2, 0, 12));
  g.add(cyl(0.22, 0.3, postHeight, post, inset, postHeight / 2, 0, 12));
  g.add(box(width + 1.6, 0.3, 0.5, post, 0, postHeight - 0.2, 0));

  const texture = canvasTexture(1024, Math.round((1024 * height) / width), (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, face);
    grad.addColorStop(1, '#2a3550');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = accent;
    ctx.fillRect(20, 20, w - 40, h * 0.16);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = `bold ${h * 0.1}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText('✦  TRAVEL TO  ✦', w / 2, h * 0.135);

    ctx.fillStyle = '#f7f1de';
    let size = h * 0.26;
    ctx.font = `bold ${size}px Georgia, "Times New Roman", serif`;
    while (size > 12 && ctx.measureText(title).width > w * 0.88) {
      size -= 2;
      ctx.font = `bold ${size}px Georgia, "Times New Roman", serif`;
    }
    ctx.fillText(title, w / 2, h * 0.5);

    // Fitted to the gap between the title and the call-to-action strip, the same way
    // cardTexture sizes its body: how many lines a subtitle wraps to is not something the
    // caller can predict, and a sentence running under the yellow bar and off the bottom
    // of the board is worse than one set a point smaller.
    if (subtitle) {
      ctx.fillStyle = '#c8d3e8';
      const top = h * 0.61;
      const room = h * 0.77 - top;
      let lines = [];
      let lineHeight = h * 0.095;
      for (const size of [0.075, 0.068, 0.061, 0.054, 0.048]) {
        ctx.font = `${h * size}px "Helvetica Neue", Arial, sans-serif`;
        lineHeight = h * size * 1.28;
        lines = wrapLines(ctx, subtitle, w * 0.84);
        if (lines.length * lineHeight <= room) break;
      }
      lines.forEach((line, i) => ctx.fillText(line, w / 2, top + lineHeight * (i + 0.85)));
    }

    ctx.fillStyle = '#ffd766';
    ctx.fillRect(w * 0.16, h * 0.79, w * 0.68, h * 0.14);
    ctx.fillStyle = '#241f1a';
    ctx.font = `bold ${h * 0.085}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText('👆  CLICK THIS SIGN TO GO', w / 2, h * 0.885);
  });

  const panelY = postHeight - height / 2 - 0.6;
  // Self-lit for activityBoard's reason: this one has to be legible from whichever side
  // of it a student happens to walk up on, and it is often standing in a building's shade.
  const panel = signPanel(width, height, texture, { emissive: '#ffffff', emissiveIntensity: 0.55 });
  panel.position.set(0, panelY, 0.001);
  g.add(box(width + 0.3, height + 0.3, 0.16, post, 0, panelY, -0.09), panel);

  g.userData.portalWorld = world;
  return g;
}
