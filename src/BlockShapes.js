// The outlines of the coding blocks: the shapes anyone who has used Scratch already knows. A notch
// in the top edge takes the tab of the block above, a `when` block has a curved top because nothing
// can go over it, and a block with a mouth wraps round what it holds.
//
// Each block is ONE outline drawn in SVG behind its words, worked out from the size the words came
// to. Stacked blocks touch, so the tab of one shows through the notch cut in the next. Two
// overlapping CSS boxes cannot do that: the border has to run round the notch.

export const ARM = 13; // px, how thick the left side of a mouth is
export const DOME = 14; // px, how far a `when` block's curve rises above its own box

const R = 4; // corner radius
const NOTCH_X = 10; // from the corner to where the notch starts
const NOTCH_IN = 'c1.6 0 2.4 .8 3.2 1.6l3.2 3.2c.8 .8 1.6 1.6 3.2 1.6h9.6c1.6 0 2.4 -.8 3.2 -1.6l3.2 -3.2c.8 -.8 1.6 -1.6 3.2 -1.6'; // left to right
const NOTCH_OUT = 'c-1.6 0 -2.4 .8 -3.2 1.6l-3.2 3.2c-.8 .8 -1.6 1.6 -3.2 1.6h-9.6c-1.6 0 -2.4 -.8 -3.2 -1.6l-3.2 -3.2c-.8 -.8 -1.6 -1.6 -3.2 -1.6'; // right to left
const NOTCH_W = 28.8;

// w, h: the row of words. `mouth` is the height of the space inside a C-block and `foot` of the bar
// under it. `cap` is a block nothing can follow (`forever`), which has no tab.
export function blockPath({ w, h, hat = false, cap = false, mouth = 0, foot = 0 }) {
  const tab = (x) => `H${x + NOTCH_X + NOTCH_W}${NOTCH_OUT}`;
  let d = hat ? 'M0 0c20 -17.6 56.8 -17.6 76.8 0' : `M0 ${R}a${R} ${R} 0 0 1 ${R} -${R}H${NOTCH_X}${NOTCH_IN}`;
  d += `H${w - R}a${R} ${R} 0 0 1 ${R} ${R}V${h - R}a${R} ${R} 0 0 1 -${R} ${R}`;
  let bottom = h;
  if (foot) {
    bottom = h + mouth + foot;
    d += `${tab(ARM)}H${ARM + R}a${R} ${R} 0 0 0 -${R} ${R}V${h + mouth - R}a${R} ${R} 0 0 0 ${R} ${R}`;
    d += `H${w - R}a${R} ${R} 0 0 1 ${R} ${R}V${bottom - R}a${R} ${R} 0 0 1 -${R} ${R}`;
  }
  if (!cap) d += tab(0);
  return `${d}H${R}a${R} ${R} 0 0 1 -${R} -${R}Z`;
}

const SVG = 'http://www.w3.org/2000/svg';

export function shapeElement() {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'pe-shape');
  svg.setAttribute('aria-hidden', 'true');
  svg.appendChild(document.createElementNS(SVG, 'path'));
  return svg;
}

// Redraws the outline of every block in `root`. Call it after anything that changes a block's size:
// a render, a keystroke in a field, a menu choice. Everything is measured before anything is
// written, so a long program costs one layout and not one per block. A block that is not on
// screen measures 0 and is left alone.
export function drawShapes(root) {
  const wraps = [...root.querySelectorAll('.pe-block-wrap')];
  if (root.matches?.('.pe-block-wrap')) wraps.push(root);
  const jobs = [];
  for (const wrap of wraps) {
    const head = wrap.querySelector(':scope > .pe-block');
    if (!head?.offsetWidth) continue;
    const foot = wrap.querySelector(':scope > .pe-footer');
    jobs.push([wrap, foot, {
      w: head.offsetWidth,
      h: head.offsetHeight,
      hat: wrap.classList.contains('pe-hat'),
      cap: wrap.classList.contains('pe-cap'),
      mouth: foot ? wrap.querySelector(':scope > .pe-body').offsetHeight : 0,
      foot: foot?.offsetHeight ?? 0,
    }]);
  }
  for (const [wrap, foot, size] of jobs) {
    if (foot) foot.style.width = `${size.w}px`; // the turning arrow sits at its right end
    wrap.querySelector(':scope > .pe-shape > path').setAttribute('d', blockPath(size));
  }
}

// --- fields that are as wide as what is in them -----------------------------------------------

const FONT = '600 13px "Helvetica Neue", Helvetica, Arial, sans-serif'; // .pe-field in blocks.css
let ruler = null;

function textWidth(text) {
  ruler ??= document.createElement('canvas').getContext('2d');
  ruler.font = FONT;
  return ruler.measureText(text).width;
}

export function fitField(el) {
  if (el.type === 'color') return;
  if (el.tagName === 'SELECT') {
    // Beside a number, a picker is only its arrow, and blocks.css says how wide that is.
    const bare = el.classList.contains('pe-var-picker') && !el.classList.contains('pe-var-active');
    el.style.width = bare ? '' : `${Math.ceil(textWidth(el.selectedOptions[0]?.textContent ?? '')) + 37}px`;
    return;
  }
  const w = Math.ceil(textWidth(el.value || el.placeholder || '')) + 20;
  el.style.width = `${Math.min(220, Math.max(el.classList.contains('pe-field-text') ? 46 : 36, w))}px`;
}

// Halfway between a category's two colours: Scratch's middle shade, for menus set into a block.
export function midShade(a, b) {
  const at = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map((i) => Math.round(at(a, i) * 0.55 + at(b, i) * 0.45)).join(', ')})`;
}
