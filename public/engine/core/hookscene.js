// The opening picture for a hook that has no photograph of its own.
//
// A lesson's `topicScene` is a cover shared by the chapter; when a lesson has no honest picture of its own
// it now shows none (#423) instead of a classmate's. Without a picture the hook screen was a question and a
// button on an empty white card. This draws the one picture that is always true of a hook: the child's
// guide wondering, on a hill at sunrise, with a thought bubble. No words, so it reads the same in English,
// Hindi and Kannada, and it uses the same engine colours and ink outlines as the simulation cards.
//
// The picture is cropped from the top (preserveAspectRatio xMidYMax slice): on a 16:10 tablet the top
// quarter of the sky is trimmed, so every element a child needs to read — sun, question bubble, guide,
// hills — sits below y=225 in the 600-unit box. The shell around the sky is disposable.

const NS = 'http://www.w3.org/2000/svg';

function n(tag, attrs = {}, kids = []) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) node.setAttribute(k, v);
  for (const kid of kids) if (kid) node.append(kid);
  return node;
}

// One blade cluster, like the timeline's roadside grass.
function tuft(x, y, h, col = '#4F7C32') {
  return n('path', {
    d: `M ${x} ${y} q -2 ${-h * 0.6} -5 ${-h} M ${x} ${y} q 1 ${-h * 0.7} 4 ${-h * 1.1} M ${x} ${y} q -7 ${-h * 0.4} -10 ${-h * 0.5}`,
    fill: 'none', stroke: col, 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.7,
  });
}

function daisy(x, y, petal = '#FFF3C9', scale = 1) {
  const kids = [
    n('line', { x1: x, y1: y + 9 * scale, x2: x, y2: y, stroke: '#5F8B3C', 'stroke-width': 2.2, 'stroke-linecap': 'round' }),
  ];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    kids.push(n('circle', {
      cx: (x + Math.cos(a) * 4.6 * scale).toFixed(1), cy: (y + Math.sin(a) * 4.6 * scale).toFixed(1),
      r: (2.8 * scale).toFixed(1), fill: petal, stroke: '#E9A23B', 'stroke-width': 1,
    }));
  }
  kids.push(n('circle', { cx: x, cy: y, r: 2.3 * scale, fill: '#F2B33D' }));
  return kids;
}

/**
 * Build the drawn hook scene.
 * @param {string} mascotSrc current guide art (Hooty blob or the theme's explorer), transparent WebP.
 * @param {string} label accessible name for the picture (the guide wondering about the question).
 */
export function hookScene(mascotSrc, label) {
  const svg = n('svg', {
    class: 'lesson__scene-svg',
    viewBox: '0 0 600 600',
    preserveAspectRatio: 'xMidYMax slice',
    role: 'img',
    'aria-label': label || '',
  });

  // Palette: the engine's own cards (explorables.js) — cream sky, hills, leaf greens, sun yellow, ink.
  const INK = '#2a1a4a';
  svg.append(n('defs', {}, [
    n('linearGradient', { id: 'hs-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [
      n('stop', { offset: '0%', 'stop-color': '#FFF0D0' }),
      n('stop', { offset: '52%', 'stop-color': '#FFE9C7' }),
      n('stop', { offset: '100%', 'stop-color': '#FFF8E9' }),
    ]),
    n('radialGradient', { id: 'hs-glow', gradientUnits: 'userSpaceOnUse', cx: '462', cy: '280', r: '200' }, [
      n('stop', { offset: '0%', 'stop-color': '#FFE3A0', 'stop-opacity': '0.85' }),
      n('stop', { offset: '55%', 'stop-color': '#FFE3A0', 'stop-opacity': '0.35' }),
      n('stop', { offset: '100%', 'stop-color': '#FFE3A0', 'stop-opacity': '0' }),
    ]),
    n('linearGradient', { id: 'hs-fore', x1: '0', y1: '0', x2: '0', y2: '1' }, [
      n('stop', { offset: '0%', 'stop-color': '#8FBC66' }),
      n('stop', { offset: '100%', 'stop-color': '#74A451' }),
    ]),
  ]));

  // Sky, sun and high clouds.
  svg.append(n('rect', { x: 0, y: 0, width: 600, height: 600, fill: 'url(#hs-sky)' }));
  svg.append(n('circle', { cx: 462, cy: 280, r: 200, fill: 'url(#hs-glow)' }));
  svg.append(n('circle', { cx: 462, cy: 280, r: 48, fill: '#FFD04A', stroke: '#F7B733', 'stroke-width': 3 }));
  svg.append(n('path', {
    d: 'M 438 262 a 30 30 0 0 1 19 -19', fill: 'none', stroke: '#FFF3C4', 'stroke-width': 6.5,
    'stroke-linecap': 'round', opacity: 0.9,
  }));
  svg.append(n('g', { opacity: 0.88, fill: '#FFFDF6' }, [
    n('ellipse', { cx: 104, cy: 146, rx: 52, ry: 17 }),
    n('ellipse', { cx: 130, cy: 138, rx: 33, ry: 15 }),
    n('ellipse', { cx: 79, cy: 140, rx: 26, ry: 12 }),
    n('ellipse', { cx: 322, cy: 232, rx: 34, ry: 11 }),
    n('ellipse', { cx: 344, cy: 226, rx: 22, ry: 10 }),
    n('ellipse', { cx: 428, cy: 132, rx: 34, ry: 12 }),
    n('ellipse', { cx: 448, cy: 125, rx: 22, ry: 10 }),
  ]));
  // Two small birds, far off.
  svg.append(n('path', {
    d: 'M 300 196 q 8 -8 16 0 q 8 -8 16 0 M 342 172 q 6 -6 12 0 q 6 -6 12 0',
    fill: 'none', stroke: '#7a6b99', 'stroke-width': 3, 'stroke-linecap': 'round',
  }));

  // Far ridge, then the near hill.
  svg.append(n('path', {
    d: 'M 0 402 Q 84 370 176 389 T 360 375 Q 470 364 600 396 L 600 600 L 0 600 Z', fill: '#CFE4BA',
  }));

  // A tree on the left of the far ridge.
  svg.append(n('ellipse', { cx: 98, cy: 446, rx: 32, ry: 7, fill: 'rgba(50,70,20,0.16)' }));
  svg.append(n('path', {
    d: 'M 88 444 L 93 396 L 107 396 L 112 444 Z', fill: '#8A5A2B', stroke: INK, 'stroke-width': 3,
    'stroke-linejoin': 'round',
  }));
  svg.append(n('circle', { cx: 82, cy: 378, r: 24, fill: '#77A259', stroke: INK, 'stroke-width': 3 }));
  svg.append(n('circle', { cx: 110, cy: 374, r: 22, fill: '#77A259', stroke: INK, 'stroke-width': 3 }));
  svg.append(n('circle', { cx: 96, cy: 396, r: 20, fill: '#77A259', stroke: INK, 'stroke-width': 3 }));
  svg.append(n('circle', { cx: 90, cy: 366, r: 10, fill: '#A9CD8B' }));

  svg.append(n('path', {
    d: 'M 0 462 Q 120 418 286 450 T 600 438 L 600 600 L 0 600 Z', fill: '#A9CD8B',
  }));
  // A low bush on the right shoulder of the near hill.
  svg.append(n('g', {}, [
    n('circle', { cx: 502, cy: 462, r: 22, fill: '#6f9e4a', stroke: INK, 'stroke-width': 2.8 }),
    n('circle', { cx: 524, cy: 468, r: 17, fill: '#6f9e4a', stroke: INK, 'stroke-width': 2.8 }),
    n('circle', { cx: 482, cy: 470, r: 15, fill: '#6f9e4a', stroke: INK, 'stroke-width': 2.8 }),
  ]));

  // Foreground grass.
  svg.append(n('path', {
    d: 'M 0 518 Q 150 488 314 508 T 600 500 L 600 600 L 0 600 Z', fill: 'url(#hs-fore)',
  }));
  for (const [gx, gh] of [[28, 15], [78, 11], [150, 14], [222, 10], [398, 12], [464, 15], [540, 11], [582, 14]]) {
    svg.append(tuft(gx, 568, gh));
  }
  for (const [fx, fy, fc, sc] of [[88, 552, '#FFF3C9', 1.25], [486, 548, '#FFD7C2', 1.2], [430, 574, '#FFF3C9', 1.05]]) {
    svg.append(n('g', {}, daisy(fx, fy, fc, sc)));
  }
  for (const [rx, ry, rr] of [[236, 582, 4.5], [250, 585, 3.2], [206, 583, 3]]) {
    svg.append(n('ellipse', { cx: rx, cy: ry, rx: rr + 1.2, ry: rr, fill: '#DCD2BC', stroke: '#B5A98C', 'stroke-width': 1.2 }));
  }

  // The guide stands on the grass, with a soft shadow under its feet.
  svg.append(n('ellipse', { cx: 305, cy: 546, rx: 88, ry: 17, fill: 'rgba(40,60,20,0.18)' }));
  if (mascotSrc) {
    svg.append(n('image', {
      href: mascotSrc, x: 165, y: 265, width: 280, height: 280,
      preserveAspectRatio: 'xMidYMax meet',
    }));
  }

  // The thought bubble: one big question mark, and three dots leading down to the guide.
  const think = n('g', { class: 'hookscene__think' }, [
    n('circle', { cx: 196, cy: 300, r: 72, fill: 'rgba(42,26,74,0.10)', transform: 'translate(5 7)' }),
    n('circle', { cx: 196, cy: 300, r: 72, fill: '#FFFDF6', stroke: INK, 'stroke-width': 4.5 }),
    n('text', {
      x: 196, y: 301, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-family': 'Fredoka, "Baloo 2", sans-serif', 'font-size': 104, 'font-weight': 700, fill: '#E8853A',
    }, ['?']),
  ]);
  svg.append(think);
  svg.append(n('g', {}, [
    n('circle', { cx: 261, cy: 355, r: 11, fill: '#FFFDF6', stroke: INK, 'stroke-width': 4 }),
    n('circle', { cx: 275, cy: 369, r: 7.5, fill: '#FFFDF6', stroke: INK, 'stroke-width': 3.6 }),
    n('circle', { cx: 286, cy: 380, r: 5.5, fill: '#FFFDF6', stroke: INK, 'stroke-width': 3.2 }),
  ]));

  return svg;
}
