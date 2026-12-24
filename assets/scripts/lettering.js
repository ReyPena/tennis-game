// A 5 x 7 pixel alphabet, used on the canvas and on the cabinet.
// Each glyph is seven rows; the bits of a row are its pixels, left to right.

const GLYPHS = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 17, 17, 17, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8],
};

const ADVANCE = 6;

const textWidth = (text) => text.length * ADVANCE - 1;

function eachPixel(text, visit) {
  [...text.toUpperCase()].forEach((char, index) => {
    (GLYPHS[char] ?? []).forEach((row, y) => {
      for (let x = 0; x < 5; x += 1) {
        if (row & (16 >> x)) visit(index * ADVANCE + x, y);
      }
    });
  });
}

export function drawText(context, text, centreX, top, size) {
  const left = centreX - (textWidth(text) * size) / 2;
  context.beginPath();
  eachPixel(text, (x, y) => context.rect(left + x * size, top + y * size, size, size));
  context.fill();
}

// Shows an element's text in pixel lettering. The real text stays for screen readers.
export function setLettering(element, text = element.textContent.trim()) {
  const hidden = document.createElement('span');
  hidden.className = 'visually-hidden';
  hidden.textContent = text;

  // One image per word, so that long lines can still wrap.
  const words = text.split(/\s+/).map((word) => {
    let path = '';
    eachPixel(word, (x, y) => { path += `M${x} ${y}h1v1h-1z`; });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${textWidth(word)} 7`);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--columns', textWidth(word));
    svg.innerHTML = `<path d="${path}"/>`;
    return svg;
  });
  element.classList.add('lettering');
  element.replaceChildren(hidden, ...words);
}
