// A 5-row font for the on-screen micro:bit's scrolling text, close enough to the board's own
// that a student comparing the two sees the same message. Each glyph is its columns, left to
// right, as 5-bit numbers with the top row as the highest bit.

const G = {
  ' ': [0, 0, 0],
  A: [15, 20, 20, 15], B: [31, 21, 21, 10], C: [14, 17, 17, 17], D: [31, 17, 17, 14],
  E: [31, 21, 21, 17], F: [31, 20, 20, 16], G: [14, 17, 21, 23], H: [31, 4, 4, 31],
  I: [17, 31, 17], J: [2, 1, 17, 30], K: [31, 4, 10, 17], L: [31, 1, 1, 1],
  M: [31, 8, 4, 8, 31], N: [31, 8, 4, 2, 31], O: [14, 17, 17, 14], P: [31, 20, 20, 8],
  Q: [14, 17, 19, 15], R: [31, 20, 22, 9], S: [9, 21, 21, 18], T: [16, 16, 31, 16, 16],
  U: [30, 1, 1, 30], V: [28, 2, 1, 2, 28], W: [30, 1, 6, 1, 30], X: [27, 4, 4, 27],
  Y: [24, 4, 7, 4, 24], Z: [19, 21, 21, 25],
  0: [14, 17, 17, 14], 1: [9, 31, 1], 2: [19, 21, 21, 9], 3: [17, 21, 21, 10],
  4: [6, 10, 31, 2], 5: [29, 21, 21, 18], 6: [14, 21, 21, 2], 7: [16, 19, 20, 24],
  8: [10, 21, 21, 10], 9: [8, 21, 21, 14],
  '!': [29], '?': [16, 21, 24], '.': [1], ',': [1, 2], ':': [10], '-': [4, 4, 4],
  '+': [4, 14, 4], '=': [10, 10, 10], "'": [24], '/': [3, 4, 24], '%': [19, 4, 25],
  '$': [9, 31, 18], '(': [14, 17], ')': [17, 14], '*': [10, 4, 10], '#': [10, 31, 10, 31, 10],
};

// The whole message as a list of columns, with a blank column between letters and the screen's
// width of blank on both ends, so it scrolls in from the right and out to the left.
export function textColumns(text) {
  const cols = [0, 0, 0, 0, 0];
  for (const ch of String(text).toUpperCase()) {
    const glyph = G[ch] ?? G['?'];
    cols.push(...glyph, 0);
  }
  cols.push(0, 0, 0, 0, 0);
  return cols;
}
