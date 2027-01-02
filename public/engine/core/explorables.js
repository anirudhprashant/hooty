// Explorables: small simulations a child plays with. Each has sliders and a draw function that turns the slider values into a
// picture and a read-out, using the real rule (the law of reflection, T = 2*pi*sqrt(L/g), local time = longitude / 15), so what
// the child sees is right by construction. A lesson only chooses a widget and sets challenges (tools/add-explore.py).
// All drawing is SVG built in code; no files, no network.

import { t as words } from './i18n.js';   // `t` is already a draw() parameter name
import { WORLD_LAND } from './world-land.js';
import { SOUTH_ASIA } from './south-asia.js';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#2a1a4a', C = { o: '#ff7a59', y: '#ffb703', b: '#3a86ff', g: '#06a77d', p: '#8338ec', sky: '#bde0fe', cream: '#fff7e8' };
export const W = 600, H = 300;

export function s(tag, attrs = {}, kids = []) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  for (const c of [].concat(kids)) if (c != null) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}
const T = (x, y, str, o = {}) => s('text', { x, y, 'text-anchor': o.a || 'middle', 'font-size': o.z || 18, 'font-weight': o.w || 700, fill: o.f || INK, 'font-family': 'sans-serif' }, str);
const L = (x1, y1, x2, y2, c = INK, w = 4, extra = {}) => s('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', ...extra });
const CIRC = (cx, cy, r, f, o = {}) => s('circle', { cx, cy, r, fill: f, stroke: o.s || INK, 'stroke-width': o.w ?? 2, ...(o.x || {}) });
const R = (x, y, w, h, f, o = {}) => s('rect', { x, y, width: w, height: h, fill: f, stroke: o.s || INK, 'stroke-width': o.w ?? 2, rx: o.r ?? 0, ...(o.x || {}) });
const rad = (d) => (d * Math.PI) / 180;
const num = (x, p = 2) => String(+Number(x).toFixed(p));
const year = (y) => (y < 0 ? `${-y} ${words('bce')}` : y === 0 ? `1 ${words('ce')}` : `${y} ${words('ce')}`);

function arc(cx, cy, r, a0, a1) {   // angles in degrees, counter-clockwise from the +x axis
  const x0 = cx + r * Math.cos(rad(a0)), y0 = cy - r * Math.sin(rad(a0)), x1 = cx + r * Math.cos(rad(a1)), y1 = cy - r * Math.sin(rad(a1));
  return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${x1} ${y1}`;
}

// A coordinate plane with a light grid and numbered axes. Returns the maps from maths to screen and the drawn parts.
function plane(xmin, xmax, ymin, ymax, u, ox, oy) {
  const X = (x) => ox + x * u, Y = (y) => oy - y * u, kids = [];
  for (let x = xmin; x <= xmax; x++) kids.push(L(X(x), Y(ymin), X(x), Y(ymax), x === 0 ? INK : '#ddd6ee', x === 0 ? 3 : 1.5));
  for (let y = ymin; y <= ymax; y++) kids.push(L(X(xmin), Y(y), X(xmax), Y(y), y === 0 ? INK : '#ddd6ee', y === 0 ? 3 : 1.5));
  // Axis numerals are read at phone size, where a 14-unit label lands at about 8 px: at that size a pale lilac digit
  // is texture, not a number. Bigger and darker, and set a little further off the axis so the digits clear the line.
  // A grid that runs to the card's edge (the parabola's y goes to -4 at y=294) would push its lowest numeral off the
  // card, so the label is kept inside the safe area instead of being pinned to the axis.
  const inCard = (y) => Math.max(14, Math.min(H - 12, y));
  for (let x = xmin; x <= xmax; x++) if (x && x % 2 === 0) kids.push(T(X(x), inCard(Y(0) + 22), x, { z: 19, w: 700, f: '#443a63' }));
  for (let y = ymin; y <= ymax; y++) if (y && y % 2 === 0) kids.push(T(X(0) - 10, inCard(Y(y) + 5), y, { z: 19, w: 700, f: '#443a63', a: 'end' }));
  return { X, Y, kids };
}
const clipTo = (id, x, y, w, h, kids) => [s('clipPath', { id }, R(x, y, w, h, '#000', { w: 0 })), s('g', { 'clip-path': `url(#${id})` }, kids)];
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const signed = (n) => (n < 0 ? `- ${num(-n)}` : `+ ${num(n)}`);
// Longitude as a place a child can say out loud: "-30" is a number, "30° W" is a place on the map.
const lonPlace = (d) => {
  const deg = Math.round(d);
  return deg === 0 ? 'Greenwich' : `${Math.abs(deg)}° ${deg < 0 ? 'W' : 'E'}`;
};
// Latitude in the same shape: "-20" is a developer's number, "20° S" is how it is written on a map.
const latPlace = (d) => {
  const deg = Math.round(d);
  return deg === 0 ? '0°' : `${Math.abs(deg)}° ${deg < 0 ? 'S' : 'N'}`;
};
// A time of day in words: 13 -> "1:00 pm" / "1 pm". Noon and midnight are named, because "12 am" is a riddle.
const tzClock = (h) => {
  const hr = ((Math.round(h) % 24) + 24) % 24, h12 = hr % 12 === 0 ? 12 : hr % 12;
  const part = hr === 12 ? 'noon' : hr === 0 ? 'midnight' : hr < 12 ? 'am' : 'pm';
  return hr === 12 || hr === 0 ? { short: `12 ${part}`, long: `12 ${part}` } : { short: `${h12} ${part}`, long: `${h12}:00 ${part}` };
};

// The prices the money card can be set to, in the order its page-turner walks them. Class 2's `small` money has
// its own set, because a ₹100 note or a ₹2 coin cannot be used on the other card.
const MONEY_PRICES = (p) => (p && p.kind === 'small' ? [66, 54, 85, 50, 65, 25, 40, 20, 15] : [36, 125, 163, 183, 20, 28, 30, 55]);

// Each widget: about (what it can teach, read by the model that picks one), sliders [key, label, min, max, step, start], draw(v, p).
// draw returns { kids: svg nodes, say: the read-out sentence }. p holds lesson-specific settings, listed in "params".
export const WIDGETS = {
  rhyme: {
    subject: 'english', about: 'Word families that rhyme: the same ending gives the same sound. Cat, bat, hat and mat all end in -at; cake, lake, make and take in -ake. For rhyming words, word families, and hearing the ending of a word.',
    sliders: [['family', 'Choose a word family', 0, 3, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ family: ['words ending -at', 'words ending -ake', 'words ending -ing', 'words ending -ock'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const fam = Math.max(0, Math.min(3, v.family | 0));
      const families = [
        ['-at', ['cat', 'bat', 'hat', 'mat'], '#ffd166'],
        ['-ake', ['cake', 'lake', 'make', 'take'], '#a0e7a0'],
        ['-ing', ['ring', 'sing', 'king', 'wing'], '#9ad0f5'],
        ['-ock', ['clock', 'rock', 'sock', 'lock'], '#f5a9c8'],
      ];
      const [ending, words, accent] = families[fam];
      const kids = [R(0, 0, W, H, '#fffdf7', { w: 0 })];
      kids.push(T(24, 40, 'Same ending, same sound.', { z: 15, a: 'start', f: '#6b6a60', w: 600 }));
      // the family's ending, big, as a pill
      kids.push(R(430, 12, 146, 46, accent, { w: 3, s: '#2a1a4a', r: 23 }));
      kids.push(T(503, 43, ending, { z: 24, f: '#2a1a4a' }));
      // four word cards in a two-by-two, with every word split at the same seam so the endings line up
      const cardW = 252, cardH = 74, seam = 116;
      words.forEach((word, i) => {
        const x = 24 + (i % 2) * (cardW + 24), y = 78 + Math.floor(i / 2) * (cardH + 18);
        kids.push(R(x, y, cardW, cardH, '#ffffff', { w: 3, s: '#e3dccb', r: 14 }));
        const stem = word.slice(0, word.length - (ending.length - 1));
        // the shared ending, in the family colour, so the eye lands on what makes the rhyme
        kids.push(T(x + seam, y + 46, stem, { z: 26, a: 'end', f: '#2a1a4a' }));
        const endW = 8 + (ending.length - 1) * 15;
        kids.push(R(x + seam + 6, y + 20, endW, 40, accent, { w: 0, r: 10 }));
        kids.push(T(x + seam + 12, y + 46, word.slice(stem.length), { z: 26, a: 'start', f: '#2a1a4a' }));
      });
      kids.push(T(300, 268, 'say them aloud: the last part sounds the same in every card', { z: 15, f: '#7d7a70', w: 600 }));
      const say = `${words.slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1)).join(', ')} and ${words[3]} all end with the same sound, ${ending}. Words that end with the same sound rhyme.`;
      return { kids, say };
    },
  },
  organs: {
    subject: 'social', about: 'The three organs of government and what each one does with a law: the legislature makes it, the executive carries it out, and the judiciary decides whether it has been followed and whether it is fair. For the three organs of government, the legislature, executive and judiciary, separation of powers, and how each organ checks the others.',
    sliders: [['stage', 'Follow one law through the government', 0, 2, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ stage: ['making the law', 'carrying it out', 'judging the case'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const stage = Math.max(0, Math.min(2, v.stage | 0));
      const cases = [
        ['A new kind of digital fraud is hurting people.', 'Someone has to make a law against it.'],
        ['The law has been passed.', 'Now the offices of government must act on it.'],
        ['A person is accused of breaking the new law.', 'Someone has to judge the case fairly.'],
      ];
      const names = ['Legislature', 'Executive', 'Judiciary'];
      const roles = ['makes the law', 'carries it out', 'judges by it'];
      const kids = [R(0, 0, W, H, '#fbf9f2', { w: 0 })];
      // the case for this step of the journey
      kids.push(R(36, 12, 528, 64, '#ffffff', { w: 2, s: '#e3d9c6', r: 12 }));
      kids.push(T(48, 30, 'One law, three organs', { z: 15, a: 'start', f: '#8a6d3b', w: 700 }));
      kids.push(T(48, 51, cases[stage][0], { z: 18, a: 'start' }));
      kids.push(T(48, 70, cases[stage][1], { z: 18, a: 'start' }));
      // the journey: three stops on one line
      const xs = [70, 240, 410], bw = 152, bh = 112, y0 = 106;
      kids.push(L(30, y0 + bh / 2, 570, y0 + bh / 2, '#d8cdb8', 3, { 'stroke-dasharray': '7 6' }));
      for (let i = 0; i < 3; i++) {
        const on = i === stage;
        const x = xs[i], y = y0;
        kids.push(R(x, y, bw, bh, on ? '#fff4cf' : '#f4f2ea', { w: on ? 4 : 2, s: on ? '#e09f00' : '#d5cdbd', r: 14 }));
        kids.push(T(x + bw / 2, y + 20, names[i], { z: 17, f: on ? '#5c4300' : '#5d6b63', w: 700 }));
        kids.push(T(x + bw / 2, y + 102, roles[i], { z: 18, f: '#7a6a4c', w: 600 }));
        const ink = on ? '#b98600' : '#8fa08f';
        const mid = x + bw / 2, cy = y + 58;
        if (i === 0) {
          // an assembly: a dome on top of columns
          kids.push(s('path', { d: `M ${mid - 30} ${cy - 10} Q ${mid} ${cy - 42} ${mid + 30} ${cy - 10}`, fill: 'none', stroke: ink, 'stroke-width': 4 }));
          for (const dx of [-22, -8, 8, 22]) kids.push(L(mid + dx, cy - 8, mid + dx, cy + 22, ink, 3.5));
          kids.push(L(mid - 32, cy + 24, mid + 32, cy + 24, ink, 3.5));
        } else if (i === 1) {
          // a government building with a flag: the part that carries the law out
          kids.push(R(mid - 26, cy - 8, 44, 32, 'none', { w: 3.5, s: ink, r: 3 }));
          kids.push(L(mid + 24, cy - 34, mid + 24, cy + 24, ink, 3.5));
          kids.push(s('path', { d: `M ${mid + 24} ${cy - 34} L ${mid + 46} ${cy - 28} L ${mid + 24} ${cy - 20} Z`, fill: ink, stroke: ink, 'stroke-width': 1 }));
          kids.push(T(mid - 4, cy + 12, '↑', { z: 15, f: ink, w: 700 }));
        } else {
          // scales: the courts weigh the case
          kids.push(L(mid, cy - 30, mid, cy + 22, ink, 3.5));
          kids.push(L(mid - 34, cy - 22, mid + 34, cy - 22, ink, 3.5));
          kids.push(L(mid - 34, cy - 22, mid - 34, cy - 6, ink, 2), L(mid + 34, cy - 22, mid + 34, cy - 6, ink, 2));
          kids.push(s('path', { d: `M ${mid - 46} ${cy - 6} Q ${mid - 34} ${cy + 14} ${mid - 22} ${cy - 6} Z`, fill: 'none', stroke: ink, 'stroke-width': 3 }));
          kids.push(s('path', { d: `M ${mid + 22} ${cy - 6} Q ${mid + 34} ${cy + 14} ${mid + 46} ${cy - 6} Z`, fill: 'none', stroke: ink, 'stroke-width': 3 }));
          kids.push(L(mid - 12, cy + 22, mid + 12, cy + 22, ink, 3.5));
        }
      }
      kids.push(T(300, 246, 'each organ can check the other two, and none may take over their work', { z: 15, f: '#5d6b63', w: 600 }));
      kids.push(T(300, 272, 'a court can strike down a law; the assembly can question the government', { z: 14.5, f: '#8a7a5c', w: 600 }));
      const say = [
        'The legislature is the assembly of elected representatives. It debates the problem, writes the law against digital fraud and passes it. Making the law is its job alone.',
        'The executive is the part of government that carries laws out: the ministries, the police, the tax offices. It puts the new law to work, but it does not write the law.',
        'The judiciary is the courts. They hear the case, decide whether the law has been broken and whether it is fair, and they can strike down a law that breaks the Constitution.',
      ][stage];
      return { kids, say };
    },
  },
  nagar: {
    subject: 'social', about: 'Who runs a town or a city: the bigger the place, the bigger the body. A town has a Nagar Panchayat, a city of one to ten lakh people has a Municipal Council (Nagar Palika), and a city above ten lakh has a Municipal Corporation (Mahanagar Nigam). For urban local bodies, wards, municipal corporations and councils, and the services a city body looks after.',
    sliders: [['size', 'How big is the place?', 0, 2, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ size: ['under 20,000 people', '1 to 10 lakh people', 'over 10 lakh people'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const size = Math.max(0, Math.min(2, v.size | 0));
      const bands = ['under 20,000 people', '1 to 10 lakh people', 'over 10 lakh people'];
      const bodies = [['Nagar Panchayat'], ['Municipal Council', '(Nagar Palika)'], ['Municipal Corporation', '(Mahanagar Nigam)']];
      const kids = [R(0, 0, W, H, '#f4f8ff', { w: 0 })];
      kids.push(T(24, 28, 'Who runs a town or a city?', { z: 19, a: 'start', f: '#2a1a4a', w: 700 }));
      kids.push(T(24, 48, 'The bigger the place, the bigger the body.', { z: 15, a: 'start', f: '#6b7a8a', w: 600 }));
      const panelW = 168, y0 = 58, panelH = 168;
      for (let i = 0; i < 3; i++) {
        const on = i === size;
        const x = 24 + i * (panelW + 18);
        kids.push(R(x, y0, panelW, panelH, on ? '#fff4cf' : '#ffffff', { w: on ? 4 : 2, s: on ? '#e09f00' : '#cfd8e6', r: 12 }));
        kids.push(T(x + panelW / 2, y0 + 18, bands[i], { z: 14, f: on ? '#5c4300' : '#6b7a8a', w: 600 }));
        const base = y0 + 112;
        const fill = on ? '#f0cf85' : '#cfdcf0', edge = on ? '#b98e12' : '#94a9c4';
        if (i === 0) {
          for (const [hx, hw, hh] of [[22, 30, 22], [58, 34, 30], [98, 26, 18], [130, 24, 25]]) kids.push(R(x + hx, base - hh, hw, hh, fill, { w: 1.6, s: edge, r: 2 }));
        } else if (i === 1) {
          for (const [hx, hw, hh] of [[16, 26, 40], [46, 24, 56], [74, 30, 46], [108, 24, 62], [136, 20, 38]]) kids.push(R(x + hx, base - hh, hw, hh, fill, { w: 1.6, s: edge, r: 2 }));
          for (const [wx, wy] of [[56, 22], [84, 34], [116, 46]]) kids.push(R(x + wx, base - wy, 4, 4, on ? '#b98e12' : '#8fa6c4', { w: 0 }));
        } else {
          for (const [hx, hw, hh] of [[12, 22, 52], [40, 26, 70], [72, 22, 60], [100, 28, 80], [134, 24, 64]]) kids.push(R(x + hx, base - hh, hw, hh, fill, { w: 1.6, s: edge, r: 2 }));
          // a couple of aerials on the tallest tower, kept below the panel's own label
          for (const ax of [108, 114]) kids.push(L(x + ax, base - 80, x + ax, base - 92, edge, 2));
        }
        kids.push(L(x + 10, base, x + panelW - 10, base, edge, 2));
        kids.push(T(x + panelW / 2, y0 + 138, bodies[i][0], { z: 14, f: on ? '#5c4300' : '#3d4a56', w: 700 }));
        if (bodies[i][1]) kids.push(T(x + panelW / 2, y0 + 155, bodies[i][1], { z: 16, f: '#7d8a96', w: 600 }));
      }
      kids.push(T(300, 250, 'roads · water · drains · garbage · street lights · markets · property tax', { z: 16, f: '#4a5a6a', w: 600 }));
      kids.push(T(300, 272, 'each ward elects a councillor for its neighbourhood', { z: 16, f: '#7d8a96', w: 600 }));
      const say = [
        'A town has a Nagar Panchayat. It keeps the streets, the drains, the water and the street lights working, and it collects local taxes to pay for them.',
        'A city of one to ten lakh people has a Municipal Council, also called a Nagar Palika. It looks after the same services for a much larger area, through its elected councillors.',
        'A city of more than ten lakh people has a Municipal Corporation, also called a Mahanagar Nigam. It is the biggest urban body, with the most services to run and the most taxes to collect. Every ward elects a councillor who speaks for that neighbourhood.',
      ][size];
      return { kids, say };
    },
  },
  panchayat: {
    subject: 'social', about: 'Who decides what, from the village up: the Gram Sabha and Gram Panchayat for a village, the Panchayat Samiti for a group of villages, the Zila Parishad for the district, and the State legislature for a rule that covers everyone. Shows how village plans and funds move up the chain. For Panchayati Raj, local self-government, the three levels of rural local government, and democracy at the grass roots.',
    sliders: [['level', 'Climb the chain, from the village up', 0, 3, 1, 0]],
    // The four places on the hill are the control: a child taps the village, the block town, the district town or
    // the State house and the chain climbs to it, so the thing being chosen is the thing drawn. The range input
    // stays in the page (hidden) as the state, so a task that sets a value still reaches the drawing.
    drawnControls: ['level'],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ level: ['Gram Panchayat', 'Panchayat Samiti', 'Zila Parishad', 'State legislature'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const level = Math.max(0, Math.min(3, v.level | 0));
      // the thing being decided at each level, as a note a villager would carry up the hill
      const cases = [
        ['The lanes need cleaning', 'and the school needs a safer wall.'],
        ['Three villages want one road', 'and an ambulance to share.'],
        ['Every school and health centre', 'in the district needs money.'],
        ['A rule about single-use plastic', 'for the whole State.'],
      ];
      const names = ['Gram Panchayat', 'Panchayat Samiti', 'Zila Parishad', 'State legislature'];
      const tiers = ['the village', 'the block', 'the district', 'the State'];
      const base = [248, 210, 168, 126];
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'pc-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE2AC' }), s('stop', { offset: '68%', 'stop-color': '#FFF3D8' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF6' })]),
        s('linearGradient', { id: 'pc-land', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C4DCA6' }), s('stop', { offset: '52%', 'stop-color': '#9DC579' }), s('stop', { offset: '100%', 'stop-color': '#7BA657' })]),
        s('radialGradient', { id: 'pc-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '.6' }), s('stop', { offset: '62%', 'stop-color': '#FFD451', 'stop-opacity': '.22' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('radialGradient', { id: 'pc-glow' }, [s('stop', { offset: '0%', 'stop-color': '#FFD24A', 'stop-opacity': '.55' }), s('stop', { offset: '100%', 'stop-color': '#FFD24A', 'stop-opacity': '0' })]),
      ]), R(0, 0, W, H, 'url(#pc-sky)', { w: 0 })];
      // ---- the sky: a low sun and two slow clouds, so the hill has weather in it
      kids.push(CIRC(412, 32, 32, 'url(#pc-sun)', { w: 0 }), CIRC(412, 32, 13, '#FFD451', { w: 0 }));
      const cloud = (x, y, k) => [
        s('ellipse', { cx: x, cy: y, rx: 26 * k, ry: 9 * k, fill: '#FFFFFF', opacity: '.8' }),
        s('ellipse', { cx: x - 15 * k, cy: y - 5 * k, rx: 12 * k, ry: 8 * k, fill: '#FFFFFF', opacity: '.8' }),
        s('ellipse', { cx: x + 14 * k, cy: y - 4 * k, rx: 11 * k, ry: 7 * k, fill: '#FFFFFF', opacity: '.8' }),
      ];
      kids.push(...cloud(300, 96, 0.85), ...cloud(398, 108, 0.6));
      // ---- the far hills, then the ground: three soft bands, lightest at the far ridge
      kids.push(s('path', { d: 'M 0 148 Q 52 118 116 136 Q 168 151 214 138 Q 262 124 312 142 L 312 300 L 0 300 Z', fill: '#DDECC4', stroke: 'none' }));
      kids.push(s('path', { d: 'M 232 158 Q 300 132 366 150 Q 430 167 500 148 Q 556 133 600 150 L 600 300 L 232 300 Z', fill: '#CDE3B0', stroke: 'none' }));
      kids.push(R(0, 150, W, 150, 'url(#pc-land)', { w: 0 }));
      // furrows, drawn as two long shallow arcs so the field recedes instead of reading as a flat card
      for (const [y, o] of [[196, '.16'], [224, '.13'], [262, '.10']]) kids.push(s('path', { d: `M -10 ${y} Q 200 ${y - 22} 610 ${y - 4}`, fill: 'none', stroke: `rgba(255,253,246,${o})`, 'stroke-width': 6 }));
      // ---- the road up the hill: plans and money travel it, so it is the spine of the picture
      const road = [[96, 258], [232, 222], [346, 180], [498, 138]];
      const pathTo = (n) => {
        let d = `M ${road[0][0]} ${road[0][1]}`;
        for (let i = 1; i <= n; i++) {
          const a = road[i - 1], b = road[i];
          d += ` Q ${(a[0] + b[0]) / 2 + 10} ${(a[1] + b[1]) / 2 - 12} ${b[0]} ${b[1]}`;
        }
        return d;
      };
      kids.push(s('path', { d: pathTo(3), fill: 'none', stroke: 'rgba(90,110,60,.22)', 'stroke-width': 17, 'stroke-linecap': 'round', transform: 'translate(2 3)' }));
      kids.push(s('path', { d: pathTo(3), fill: 'none', stroke: '#E4CD9F', 'stroke-width': 16, 'stroke-linecap': 'round' }));
      kids.push(s('path', { d: pathTo(3), fill: 'none', stroke: '#FFF4D9', 'stroke-width': 12, 'stroke-linecap': 'round' }));
      // the part already climbed, as an amber dashed line that drifts, so a change of level is motion on the card
      if (level > 0) {
        const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const route = s('path', { d: pathTo(level), fill: 'none', stroke: '#E8853A', 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-dasharray': '1 8' },
          calm ? [] : [s('animate', { attributeName: 'stroke-dashoffset', from: '0', to: '-72', dur: '3s', repeatCount: 'indefinite' })]);
        kids.push(route);
      }
      // ---- small living things between the places: trees, a field wall, so the hill is a place
      const tree = (x, y, k) => [
        s('ellipse', { cx: x, cy: y + 1, rx: 9 * k, ry: 2.6, fill: 'rgba(60,80,40,.20)' }),
        L(x, y, x, y - 13 * k, '#8A6D3B', 3.2 * k),
        CIRC(x, y - 20 * k, 12 * k, '#77A259', { w: 2 }),
        CIRC(x - 4 * k, y - 24 * k, 6.5 * k, '#A9CD8B', { w: 0 }),
      ];
      kids.push(...tree(424, 198, 0.7), ...tree(562, 292, 1));
      // ---- the four places, each a small scene with its name cut into the grass below it
      const hut = (x, y, w, h, roofC) => [
        s('ellipse', { cx: x + w / 2, cy: y + 2, rx: w * 0.62, ry: 4, fill: 'rgba(60,80,40,.18)' }),
        R(x, y - h, w, h, '#FFF4E0', { w: 2, r: 2 }),
        s('path', { d: `M ${x - 5} ${y - h + 1} L ${x + w / 2} ${y - h - 13} L ${x + w + 5} ${y - h + 1} Z`, fill: roofC, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        R(x + w / 2 - 4, y - 12, 8, 12, '#8A6D3B', { w: 0, r: 1 }),
      ];
      const flag = (x, y, h, c) => [
        L(x, y, x, y - h, '#6B5330', 2.4),
        s('path', { d: `M ${x} ${y - h} L ${x + 15} ${y - h + 4} L ${x} ${y - h + 10} Z`, fill: c, stroke: 'none' }),
      ];
      const word = (x, y, str, z, f, anchor = 'middle', halo = true) => s('text', {
        x, y, 'text-anchor': anchor, 'font-size': z, 'font-weight': 700, fill: f, 'font-family': 'sans-serif',
        ...(halo ? { 'paint-order': 'stroke', stroke: '#FFFDF6', 'stroke-width': 3.6, 'stroke-linejoin': 'round' } : {}),
      }, str);
      // A real width for a label, so a plate is never wider than its words: the long thin letters
      // (i, l, t, r) take a third of the room a round one does, and m and w take most.
      const textW = (str, z) => [...str].reduce((a, ch) => a + (/[iljtfr]/.test(ch) ? 0.33 : /[mwMW]/.test(ch) ? 0.86 : ch === ' ' ? 0.28 : 0.59) * z, 0);
      const zName = (i) => Math.min(19, (168 / textW(names[i], 19)) * 19);
      const anchor = [['middle', 102], ['middle', 232], ['middle', 346], ['end', 590]];
      const place = (i, scene) => {
        const [an, lx] = anchor[i];
        const z = zName(i), ny = base[i] + 20, ty = ny + 15, on = i === level;
        const parts = [...scene];
        if (on) {
          // the chosen place is the read-out: a cream plate with an amber edge, and a glow on the ground
          parts.unshift(s('ellipse', { cx: lx - (an === 'end' ? 80 : 0), cy: base[i] + 2, rx: 84, ry: 20, fill: 'url(#pc-glow)' }));
          const wName = textW(names[i], z) + 20;
          const x0 = an === 'end' ? lx - wName : lx - wName / 2;
          parts.push(R(x0 + 2, ny - 14, wName, 37, 'rgba(90,70,40,.16)', { w: 0, r: 10 }));
          parts.push(R(x0, ny - 16, wName, 37, '#FFFDF6', { w: 3, s: '#E09F00', r: 10 }));
        }
        parts.push(word(lx, ny, names[i], z, on ? '#5C4300' : INK, an, !on));
        parts.push(word(lx, ty, tiers[i], 16.5, on ? '#7A5A12' : '#44543F', an, !on));
        return s('g', { 'data-choice': `level:${i}`, role: 'button', tabindex: '0', 'aria-label': `${names[i]}, ${tiers[i]}`, style: 'cursor:pointer' }, parts);
      };
      // Gram Panchayat: two huts, a hand pump and the lane the note is about
      kids.push(place(0, [
        ...hut(50, 248, 42, 24, '#E8853A'), ...hut(104, 248, 30, 20, '#D4744A'),
        L(40, 248, 40, 232, '#8A6D3B', 3.4), s('path', { d: 'M 40 232 L 50 232 L 50 237', fill: 'none', stroke: '#8A6D3B', 'stroke-width': 3, 'stroke-linecap': 'round' }),
        ...flag(146, 248, 22, '#E8853A'),
      ]));
      // Panchayat Samiti: three hamlets joined, the block office, and the shared ambulance on the road
      kids.push(place(1, [
        ...hut(206, 210, 15, 11, '#E8853A'), ...hut(224, 210, 15, 11, '#D4744A'), ...hut(242, 210, 15, 11, '#E8853A'),
        R(264, 178, 40, 32, '#FFF4E0', { w: 2, r: 2 }), R(260, 172, 48, 7, '#E8853A', { w: 2, r: 2 }),
        R(276, 194, 7, 16, '#8A6D3B', { w: 0, r: 1 }), R(290, 190, 8, 7, '#BFE4F5', { w: 1.2 }),
        ...flag(284, 172, 20, '#E8853A'),
        // the ambulance the three villages share
        R(158, 192, 34, 16, '#FFFDF6', { w: 2, r: 3 }), R(188, 196, 12, 12, '#E05B4A', { w: 2, r: 2 }),
        R(169, 197, 4, 7, '#E05B4A', { w: 0 }), R(167.5, 198.5, 7, 4, '#E05B4A', { w: 0 }),
        CIRC(167, 210, 5, '#3B3556', { w: 2 }), CIRC(186, 210, 5, '#3B3556', { w: 2 }),
      ]));
      // Zila Parishad: the school with its flag, the clock tower, and the health centre with its cross
      kids.push(place(2, [
        R(300, 148, 30, 20, '#FFF4E0', { w: 2, r: 2 }), R(296, 143, 38, 7, '#E8853A', { w: 2, r: 2 }),
        R(310, 156, 7, 8, '#BFE4F5', { w: 1.2 }), ...flag(306, 144, 20, '#E8853A'),
        R(338, 124, 22, 44, '#FFF4E0', { w: 2, r: 2 }), s('path', { d: 'M 334 125 L 349 110 L 364 125 Z', fill: '#E8853A', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        CIRC(349, 138, 8, '#FFFDF6', { w: 2 }), L(349, 138, 349, 132, INK, 1.8), L(349, 138, 353, 140, INK, 1.8),
        R(368, 140, 26, 28, '#FFF4E0', { w: 2, r: 2 }), R(379, 146, 6, 16, '#E05B4A', { w: 0 }), R(374, 151, 16, 6, '#E05B4A', { w: 0 }),
      ]));
      // State legislature: a colonnade under a dome, standing on the ridge
      const cols = [];
      for (let c = 0; c < 5; c++) cols.push(R(462 + c * 16, 92, 7, 26, '#FFF4E0', { w: 1.6 }));
      kids.push(place(3, [
        R(442, 118, 112, 8, '#E9D9B4', { w: 2, r: 2 }), R(452, 86, 92, 34, '#FFF4E0', { w: 2, r: 2 }),
        ...cols, s('path', { d: 'M 444 87 L 498 62 L 552 87 Z', fill: '#FFF4E0', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        s('path', { d: `${arc(498, 63, 13, 180, 0)}`, fill: '#E8853A', stroke: INK, 'stroke-width': 2 }),
        CIRC(498, 48, 2.6, '#E8853A', { w: 0 }), L(498, 60, 498, 50, INK, 2),
        ...flag(560, 118, 26, '#E8853A'),
      ]));
      // ---- the note: what is being decided, pinned to the card like a paper a villager carries up
      kids.push(R(21, 13, 358, 68, 'rgba(90,70,40,.18)', { w: 0, r: 9 }));
      kids.push(R(18, 10, 358, 68, '#FFFDF6', { w: 2.5, s: '#E3D3AE', r: 9 }));
      kids.push(CIRC(38, 28, 4.6, '#E05B4A', { w: 1.6, s: '#A33A2C' }), CIRC(36.6, 26.6, 1.5, 'rgba(255,255,255,.8)', { w: 0 }));
      kids.push(word(34, 48, cases[level][0], 19, INK, 'start', false));
      kids.push(word(34, 70, cases[level][1], 19, INK, 'start', false));
      // a turned-up corner, so the note reads as paper and not as a panel holding text
      kids.push(s('path', { d: 'M 352 78 L 376 78 L 376 54 Z', fill: '#F3E8CE', stroke: '#E3D3AE', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('path', { d: 'M 352 78 L 376 54', fill: 'none', stroke: '#E3D3AE', 'stroke-width': 2 }));
      const say = [
        'A village decides for itself. All the adults on the voters list meet in the Gram Sabha and say what the village needs; the Gram Panchayat, with its Sarpanch and Panchayat Secretary, carries the work out.',
        'Several villages together make a block. The Panchayat Samiti collects the plans of all the Gram Panchayats in the block, joins them, and sends them up so the road and the ambulance can be paid for together.',
        'The district body is the Zila Parishad. It receives the block plans, decides what the whole district will do this year, and passes the money down to the blocks and villages.',
        'A rule for the whole State is not made by a panchayat. It is made in the State legislature, where the MLAs elected from each area sit. Local bodies carry those rules out; they do not write them.',
      ][level];
      return { kids, say };
    },
  },
  germs: {
    subject: 'science', about: 'A room of a hundred and forty-four people, three of them ill: move the day forward and the illness passes from neighbour to neighbour by contact. People who wash their hands do not pick it up, so the more who wash, the sooner the chain breaks. For communicable diseases, how they spread, and how handwashing and cleanliness prevent them.',
    sliders: [['wash', 'People who wash their hands (in 100)', 0, 100, 1, 0], ['day', 'Day', 0, 14, 1, 0]],
    draw(v) {
      const wash = Math.max(0, Math.min(100, v.wash));
      const day = Math.max(0, Math.min(14, v.day));
      const N = 12, CELL = 21, RAD = 8.2;
      const x0 = (W - N * CELL) / 2 + CELL / 2 - 9, y0 = 26;
      const kids = [R(0, 0, W, H, '#fbfdff', { w: 0 })];
      // The three who start ill, spread out so the illness has room to travel from more than one corner.
      const seeds = [0, 6 * N + 6, N * N - 1];
      // Who washes: a seeded shuffle so the room looks the same every time, and a higher count only adds washers.
      let seedNo = 7;
      const rand = () => { seedNo = (seedNo + 0x6d2b79f5) >>> 0; let t = seedNo; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const pool = [...Array(N * N).keys()].filter((i) => !seeds.includes(i));
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const washers = new Set(pool.slice(0, Math.round((wash / 100) * (N * N - seeds.length))));
      // The illness passes by contact to the four neighbours; a person who washes does not take it in.
      const state = new Array(N * N).fill(0);   // 0 well, 1 ill now, 2 was ill
      const since = new Array(N * N).fill(-1);
      for (const s of seeds) { state[s] = 1; since[s] = 0; }
      for (let d = 1; d <= day; d++) {
        for (let i = 0; i < N * N; i++) if (state[i] === 1 && d - since[i] >= 5) state[i] = 2;
        for (let i = 0; i < N * N; i++) {
          if (state[i] !== 1 || d - since[i] >= 5) continue;
          const x = i % N, y = (i / N) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx > N - 1 || ny < 0 || ny > N - 1) continue;
            const j = ny * N + nx;
            if (state[j] === 0 && !washers.has(j)) { state[j] = 1; since[j] = d; }
          }
        }
      }
      const ill = state.filter((s) => s === 1).length;
      const ever = state.filter((s) => s > 0).length;
      for (let i = 0; i < N * N; i++) {
        const cx = x0 + (i % N) * CELL, cy = y0 + ((i / N) | 0) * CELL;
        const washed = washers.has(i);
        const fill = washed ? '#8ecae6' : state[i] === 1 ? '#ff7a59' : state[i] === 2 ? '#f8d3c8' : '#d5dde1';
        kids.push(CIRC(cx, cy, RAD, fill, { w: 1.6, s: washed ? '#3a86ff' : '#9aa6ad' }));
        if (state[i] === 1) kids.push(CIRC(cx, cy, 2.8, '#7a1f0f', { w: 0 }));
      }
      kids.push(T(300, 18, `day ${day}: ${ill} ill now, ${ever} of ${N * N} have been ill`, { z: 19, f: '#2a1a4a' }));
      const legend = [['washes hands', '#8ecae6', '#3a86ff'], ['ill now', '#ff7a59', '#9aa6ad'], ['was ill', '#f8d3c8', '#9aa6ad'], ['no wash, well', '#d5dde1', '#9aa6ad']];
      legend.forEach(([label, fill, stroke], i) => {
        // Phone screens shrink the whole drawing to about 57 per cent, so the small print has to start bigger than it
        // looks on a laptop: a 16px label reads at about 9px on a 390 wide phone.
        const lx = 26 + i * 146, ly = 288;
        kids.push(CIRC(lx, ly, 7, fill, { w: 1.6, s: stroke }));
        kids.push(T(lx + 11, ly + 5.5, label, { z: 16, a: 'start', f: '#4a5a6a', w: 600 }));
      });
      const say = day === 0
        ? 'Three of these people are ill. The germs of a communicable disease leave a sick person by contact, water, food or air, so move the day forward and watch who catches it.'
        : wash <= 10
          ? `By day ${day}, ${ever} of the ${N * N} have been ill. Hardly anyone washes their hands, so the germs move from neighbour to neighbour almost without stopping.`
          : wash >= 70
            ? `By day ${day}, only ${ever} of the ${N * N} have been ill. Most people here wash their hands, so the germs keep meeting people who do not take them in, and the chain breaks.`
            : `By day ${day}, ${ever} of the ${N * N} have been ill. Each person who washes their hands breaks one link, so the illness spreads more slowly and stops sooner.`;
      return { kids, say };
    },
  },
  levels: {
    subject: 'science', about: 'The levels of organisation in a plant, one step at a time: a cell, a group of similar cells that is a tissue, an organ such as a leaf, an organ system such as the shoot, and the whole plant as an organism. For tissues, organs, organ systems, cells working together, and plant tissues such as the epidermis, xylem and phloem.',
    sliders: [['stage', 'Climb from one cell to the whole plant', 0, 4, 1, 0]],
    // The five rungs of the size scale under the picture are the control: a child taps "tissue" and the card climbs
    // to it, so the thing being chosen is what is drawn. The range stays in the page (hidden) as the state, so a task
    // that sets a value still reaches the drawing and `solve-explore` can still tick it.
    drawnControls: ['stage'],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ stage: ['a cell', 'a tissue', 'an organ', 'an organ system', 'the whole plant'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const stage = Math.max(0, Math.min(4, v.stage | 0));
      const names = ['cell', 'tissue', 'organ', 'organ system', 'organism'];
      const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'lv-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE9BC' }), s('stop', { offset: '56%', 'stop-color': '#FFF6DE' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF6' })]),
        s('linearGradient', { id: 'lv-ground', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C3E0A6' }), s('stop', { offset: '55%', 'stop-color': '#9DC97B' }), s('stop', { offset: '100%', 'stop-color': '#83AC5F' })]),
        s('linearGradient', { id: 'lv-soil', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#B98F62' }), s('stop', { offset: '100%', 'stop-color': '#9A7149' })]),
        s('linearGradient', { id: 'lv-leaf', x1: '0', y1: '0', x2: '1', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#A9E098' }), s('stop', { offset: '100%', 'stop-color': '#6DB25D' })]),
        s('radialGradient', { id: 'lv-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '.55' }), s('stop', { offset: '60%', 'stop-color': '#FFD451', 'stop-opacity': '.2' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('clipPath', { id: 'lv-lens' }, [CIRC(300, 114, 96, '#fff')]),
      ]), R(0, 0, W, H, 'url(#lv-sky)', { w: 0 })];
      // ---- the garden, held constant behind every step: the same plant is what all five levels are about, so the
      // place it grows in must not change when the child climbs. Sky, two far hills, a grass shelf, a slice of soil.
      kids.push(CIRC(512, 48, 36, 'url(#lv-sun)', { w: 0 }), CIRC(512, 48, 12, '#FFD451', { w: 0 }));
      const cloud = (x, y, k) => [
        s('ellipse', { cx: x, cy: y, rx: 26 * k, ry: 8.5 * k, fill: '#FFFFFF', opacity: '.78' }),
        s('ellipse', { cx: x - 14 * k, cy: y - 5 * k, rx: 11 * k, ry: 7.5 * k, fill: '#FFFFFF', opacity: '.78' }),
        s('ellipse', { cx: x + 13 * k, cy: y - 4 * k, rx: 10 * k, ry: 6.5 * k, fill: '#FFFFFF', opacity: '.78' }),
      ];
      kids.push(...cloud(104, 42, 0.9), ...cloud(406, 24, 0.55));
      kids.push(s('path', { d: 'M 0 176 Q 74 146 150 164 Q 214 178 274 166 L 274 216 L 0 216 Z', fill: '#E2EECC', stroke: 'none' }));
      kids.push(s('path', { d: 'M 268 166 Q 352 138 434 158 Q 516 178 600 158 L 600 216 L 268 216 Z', fill: '#D2E6B6', stroke: 'none' }));
      kids.push(R(0, 182, W, 34, 'url(#lv-ground)', { w: 0 }));
      for (const [gx, gh] of [[36, 9], [96, 6], [168, 10], [252, 6], [352, 9], [470, 7], [520, 10], [572, 7]]) {
        kids.push(s('path', { d: `M ${gx} 216 q 2 -${gh} 7 -${gh + 2}`, fill: 'none', stroke: '#6E9A4E', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      }
      kids.push(R(0, 216, W, 34, 'url(#lv-soil)', { w: 0 }));
      kids.push(s('path', { d: 'M 0 216 Q 150 212 300 216 Q 450 220 600 215', fill: 'none', stroke: '#6E5334', 'stroke-width': 2, opacity: '.45' }));
      for (const [px, py, prx, pry] of [[58, 236, 6, 3.4], [128, 244, 4.4, 2.6], [432, 238, 5.6, 3.2], [546, 244, 4.6, 2.8], [372, 246, 4, 2.4]]) {
        kids.push(s('ellipse', { cx: px, cy: py, rx: prx, ry: pry, fill: '#8A6D4C', opacity: '.45' }));
      }
      // ---- one leaf, drawn from the point it joins the stem, pointing away from it
      const leafAt = (x, y, len, wide, rot) => s('g', { transform: `translate(${x} ${y}) rotate(${rot})` }, [
        s('path', { d: `M 0 0 C ${-wide} ${-len * 0.28} ${-wide * 0.7} ${-len * 0.76} 0 ${-len} C ${wide * 0.7} ${-len * 0.76} ${wide} ${-len * 0.28} 0 0 Z`, fill: 'url(#lv-leaf)', stroke: '#2F6B2C', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }),
        s('path', { d: `M 0 -4 L 0 ${-len + 5}`, fill: 'none', stroke: '#3E7A38', 'stroke-width': 1.8 }),
        ...[-1, 1].map((sg) => s('path', { d: `M 0 ${-len * 0.4} Q ${sg * wide * 0.34} ${-len * 0.48} ${sg * wide * 0.6} ${-len * 0.6}`, fill: 'none', stroke: '#3E7A38', 'stroke-width': 1.3 })),
      ]);
      // leaves breathe a little, so a change of level lands on a living picture rather than a poster
      const swaying = (node, cx, cy, deg) => calm ? node : s('g', {}, [node,
        s('animateTransform', { attributeName: 'transform', type: 'rotate', values: `0 ${cx} ${cy}; ${deg} ${cx} ${cy}; 0 ${cx} ${cy}`, dur: '5s', repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;0.5;1', keySplines: '0.4 0 0.6 1;0.4 0 0.6 1' })]);
      const rootAt = (depth) => {
        const parts = [s('path', { d: `M 300 212 C 300 224 302 ${210 + depth * 0.6} 300 ${214 + depth}`, fill: 'none', stroke: '#F0DFBE', 'stroke-width': 5, 'stroke-linecap': 'round' })];
        for (let i = 0; i < 4; i++) {
          const f = 0.26 + i * 0.2, y = 214 + depth * f, sg = i % 2 ? 1 : -1, reach = 20 + i * 3;
          parts.push(s('path', { d: `M 300 ${y} C ${300 + sg * reach * 0.45} ${y + 6} ${300 + sg * reach * 0.8} ${y + 2} ${300 + sg * reach} ${Math.min(248, y + 10)}`, fill: 'none', stroke: '#F0DFBE', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
          parts.push(s('path', { d: `M ${300 + sg * reach * 0.6} ${Math.min(247, y + 6)} c ${sg * 3} 3 ${sg * 4} 5 ${sg * 6} 7`, fill: 'none', stroke: '#F0DFBE', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
        }
        return parts;
      };
      // ---- the specimen: what the lens shows, or the plant itself once the camera has pulled all the way back
      if (stage <= 2) {
        const lens = [];
        lens.push(CIRC(300, 114, 96, '#F2FAE9', { w: 0 }));
        if (stage === 0) {
          // two neighbours peeking under the specimen, so a single cell is clearly one of many
          lens.push(R(196, 14, 74, 40, '#E5F2D3', { w: 2, s: '#CBE1B4', r: 10 }));
          lens.push(R(342, 176, 78, 40, '#E5F2D3', { w: 2, s: '#CBE1B4', r: 10 }));
          lens.push(R(226, 68, 152, 108, 'rgba(74,105,54,.16)', { w: 0, r: 20 }));
          lens.push(R(222, 62, 156, 112, '#E9F6DA', { w: 5, s: '#4E8A3C', r: 18 }));
          lens.push(R(229, 69, 142, 98, '#F8FDEF', { w: 2, s: '#9ECB80', r: 13 }));
          lens.push(s('ellipse', { cx: 332, cy: 122, rx: 38, ry: 25, fill: '#E3F6EA', stroke: '#B7DCC2', 'stroke-width': 1.6 }));
          lens.push(s('ellipse', { cx: 320, cy: 113, rx: 13, ry: 7, fill: 'rgba(255,255,255,.7)' }));
          // chloroplasts: the little green bodies that make the food
          for (const [cx0, cy0, rot] of [[300, 86, -18], [352, 100, 14], [330, 154, -8], [272, 150, 22]]) {
            lens.push(s('g', { transform: `rotate(${rot} ${cx0} ${cy0})` }, [
              s('ellipse', { cx: cx0, cy: cy0, rx: 10, ry: 5.4, fill: '#5FA84A', stroke: '#2F6B2C', 'stroke-width': 1.4 }),
              s('ellipse', { cx: cx0 - 3, cy: cy0 - 1.4, rx: 4, ry: 1.7, fill: 'rgba(255,255,255,.55)' }),
            ]));
          }
          // the nucleus: the control room of the cell
          lens.push(CIRC(258, 96, 21, '#A8CCEF', { w: 2.4, s: '#3D6E9E' }));
          lens.push(CIRC(252, 90, 8, '#4E7FB2', { w: 0 }));
          lens.push(s('ellipse', { cx: 265, cy: 104, rx: 5, ry: 3.2, fill: 'rgba(255,255,255,.55)' }));
          for (const [bx, by, br] of [[290, 110, 2.6], [312, 138, 2], [348, 74, 2.2], [244, 140, 1.8]]) {
            lens.push(CIRC(bx, by, br, 'rgba(255,255,255,.75)', { w: 0 }));
          }
        } else if (stage === 1) {
          // the leaf's own skin at the top, and under it a sheet of similar cells: one of them is lit
          lens.push(R(196, 2, 210, 36, '#BFE3A0', { w: 2.2, s: '#4E8A3C', r: 4 }));
          lens.push(L(206, 13, 396, 11, 'rgba(255,255,255,.55)', 5));
          for (let row = 0; row < 5; row++) {
            const cy0 = 44 + row * 30, off = (row % 2) * 20;
            for (let col = 0; col < 7; col++) {
              const x = 176 + off + col * 40;
              lens.push(R(x, cy0, 34, 24, '#E9F7DA', { w: 2, s: '#4E8A3C', r: 6 }));
              lens.push(CIRC(x + 17, cy0 + 12, 4.6, '#A8CCEF', { w: 1.4, s: '#3D6E9E' }));
            }
          }
          // a soft light down one side of the sheet, so it reads as a surface with depth rather than graph paper
          lens.push(s('ellipse', { cx: 232, cy: 96, rx: 44, ry: 78, fill: 'rgba(255,255,255,.22)', w: 0 }));
        } else {
          // the whole leaf: one organ, with a midrib and veins that carry the food and water
          const veins = [];
          for (let knee = 1; knee <= 4; knee++) {
            const vy = 178 - knee * 30, dx = 40 - knee * 3;
            for (const sg of [-1, 1]) veins.push(s('path', { d: `M 300 ${vy} Q ${300 + sg * dx * 0.5} ${vy - 9} ${300 + sg * dx} ${vy - 17}`, fill: 'none', stroke: '#3E7A38', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
          }
          lens.push(s('g', { transform: 'rotate(-12 300 114)' }, [
            s('path', { d: 'M 300 206 C 236 168 234 78 300 34 C 366 78 364 168 300 206 Z', fill: 'url(#lv-leaf)', stroke: '#2F6B2C', 'stroke-width': 3.4, 'stroke-linejoin': 'round' }),
            s('path', { d: 'M 300 198 L 300 42', fill: 'none', stroke: '#3E7A38', 'stroke-width': 3 }),
            ...veins,
            s('path', { d: 'M 300 200 C 248 164 246 84 300 40 C 268 86 268 158 300 200 Z', fill: 'rgba(255,255,255,.30)', stroke: 'none' }),
          ]));
        }
        // a young plant on either side, so the lens is looking at something in the garden rather than at empty sky
        kids.push(s('path', { d: 'M 104 228 C 108 216 110 208 112 202', fill: 'none', stroke: '#3E7A38', 'stroke-width': 3.2, 'stroke-linecap': 'round' }));
        kids.push(leafAt(108, 206, 44, 16, 56), leafAt(102, 220, 38, 14, -56));
        kids.push(s('path', { d: 'M 462 226 C 458 214 454 204 452 198', fill: 'none', stroke: '#3E7A38', 'stroke-width': 3.2, 'stroke-linecap': 'round' }));
        kids.push(leafAt(454, 202, 48, 18, -58), leafAt(462, 216, 40, 15, 56));
        kids.push(s('g', { 'clip-path': 'url(#lv-lens)' }, lens));
        // the glass: a wooden handle resting on the grass, then a brass-rimmed ring with a catchlight
        kids.push(L(224, 166, 162, 208, '#8A6D3B', 16), L(224, 166, 162, 208, '#B98A4E', 12));
        kids.push(s('ellipse', { cx: 158, cy: 210, rx: 10, ry: 8, fill: '#8A6D3B', stroke: '#6B5330', 'stroke-width': 2, transform: 'rotate(-32 158 210)' }));
        kids.push(s('ellipse', { cx: 218, cy: 170, rx: 9, ry: 7, fill: '#C9A96E', stroke: '#8A6D3B', 'stroke-width': 1.6, transform: 'rotate(-32 218 170)' }));
        kids.push(CIRC(300, 114, 100, 'none', { w: 9, s: '#8A6D3B' }));
        kids.push(CIRC(300, 114, 100, 'none', { w: 5, s: '#C9A96E' }));
        kids.push(CIRC(300, 114, 94, 'none', { w: 2.5, s: 'rgba(60,70,40,.22)' }));
        kids.push(s('path', { d: `${arc(300, 114, 88, 128, 178)}`, fill: 'none', stroke: 'rgba(255,255,255,.8)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
        kids.push(s('path', { d: `${arc(300, 114, 88, 208, 226)}`, fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      } else if (stage === 3) {
        // the shoot above and the root below: several organs working as one system
        kids.push(s('ellipse', { cx: 300, cy: 217, rx: 34, ry: 6, fill: 'rgba(60,80,40,.24)', w: 0 }));
        kids.push(s('ellipse', { cx: 300, cy: 218, rx: 20, ry: 5, fill: '#8A6D4C', opacity: '.55', stroke: 'none' }));
        kids.push(s('path', { d: 'M 293 216 L 296 52 Q 300 44 304 52 L 307 216 Z', fill: '#5E9A46', stroke: '#2F6B2C', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
        kids.push(...rootAt(30));
        kids.push(swaying(leafAt(295, 176, 62, 24, -58), 295, 176, 2.2));
        kids.push(swaying(leafAt(305, 132, 58, 23, 56), 305, 132, -2.2));
        kids.push(swaying(leafAt(296, 96, 50, 20, -50), 296, 96, 2));
        kids.push(s('ellipse', { cx: 300, cy: 50, rx: 9, ry: 14, fill: 'url(#lv-leaf)', stroke: '#2F6B2C', 'stroke-width': 2.2 }));
        kids.push(s('path', { d: 'M 300 40 Q 306 44 300 56', fill: 'none', stroke: '#3E7A38', 'stroke-width': 1.6 }));
      } else {
        // the whole organism: root, shoot, leaves and flower, all of it one living thing
        kids.push(s('ellipse', { cx: 300, cy: 217, rx: 44, ry: 7, fill: 'rgba(60,80,40,.26)', w: 0 }));
        kids.push(s('ellipse', { cx: 300, cy: 218, rx: 24, ry: 5.5, fill: '#8A6D4C', opacity: '.55', stroke: 'none' }));
        kids.push(s('path', { d: 'M 292 216 L 296 84 Q 300 76 304 84 L 308 216 Z', fill: '#5E9A46', stroke: '#2F6B2C', 'stroke-width': 2.8, 'stroke-linejoin': 'round' }));
        kids.push(...rootAt(32));
        kids.push(swaying(leafAt(296, 192, 66, 26, -62), 296, 192, 2));
        kids.push(swaying(leafAt(304, 156, 62, 25, 60), 304, 156, -2));
        kids.push(swaying(leafAt(296, 122, 54, 22, -54), 296, 122, 1.8));
        kids.push(swaying(leafAt(304, 96, 44, 18, 52), 304, 96, -1.8));
        const petals = [];
        for (let i = 0; i < 10; i++) {
          petals.push(s('ellipse', { cx: 300, cy: 74 - 16, rx: 8, ry: 12, fill: '#FFC94D', stroke: '#E8853A', 'stroke-width': 2, transform: `rotate(${i * 36} 300 74)` }));
        }
        kids.push(...petals);
        kids.push(CIRC(300, 74, 11, '#A9743D', { w: 2.4, s: '#6E5334' }));
        for (const [sx, sy] of [[-4, -4], [3, -5], [-1, 1], [5, 2], [-5, 4], [1, 4]]) kids.push(CIRC(300 + sx, 74 + sy, 1.5, '#6E5334', { w: 0 }));
        kids.push(s('g', { transform: 'rotate(-6 428 130)' }, [
          s('ellipse', { cx: 420, cy: 124, rx: 9, ry: 6.5, fill: '#F09046', stroke: '#B5651D', 'stroke-width': 1.6, transform: 'rotate(-28 420 124)' }),
          s('ellipse', { cx: 436, cy: 124, rx: 9, ry: 6.5, fill: '#F09046', stroke: '#B5651D', 'stroke-width': 1.6, transform: 'rotate(28 436 124)' }),
          s('ellipse', { cx: 421, cy: 135, rx: 6.5, ry: 5, fill: '#FFC94D', stroke: '#B5651D', 'stroke-width': 1.4, transform: 'rotate(-20 421 135)' }),
          s('ellipse', { cx: 435, cy: 135, rx: 6.5, ry: 5, fill: '#FFC94D', stroke: '#B5651D', 'stroke-width': 1.4, transform: 'rotate(20 435 135)' }),
          L(428, 120, 428, 140, '#4A3B2A', 2.4),
          L(428, 120, 423, 114, '#4A3B2A', 1.4), L(428, 120, 433, 114, '#4A3B2A', 1.4),
        ]));
      }
      // ---- the size scale: five rungs from one cell to the whole plant, and the rung the child is on is the read-out
      const textW = (str, z) => [...str].reduce((a, ch) => a + (/[iljtfr]/.test(ch) ? 0.33 : /[mwMW]/.test(ch) ? 0.86 : ch === ' ' ? 0.26 : 0.59) * z, 0);
      const widths = names.map((n) => textW(n, 18));
      // five rungs at an even 120 units, so the scale reads as a ruler rather than five labels bunched by their length
      const stops = names.map((n, i) => ({ centre: 56 + i * 120, w: widths[i], i }));
      kids.push(L(stops[0].centre, 262, stops[4].centre, 262, '#D9C9A6', 2.5));
      for (const stop of stops) {
        const on = stop.i === stage;
        const mark = [];
        if (on) {
          mark.push(R(stop.centre - stop.w / 2 - 11, 268, stop.w + 22, 24, 'rgba(90,70,40,.16)', { w: 0, r: 8, x: { transform: 'translate(0 2)' } }));
          mark.push(R(stop.centre - stop.w / 2 - 11, 268, stop.w + 22, 24, '#FFFDF6', { w: 2.6, s: '#E09F00', r: 8 }));
        }
        mark.push(T(stop.centre, 285, names[stop.i], { z: on ? 19.5 : 18, w: on ? 700 : 600, f: on ? '#5C4300' : '#44543F' }));
        mark.push(CIRC(stop.centre, 262, on ? 6.2 : 4.2, on ? '#FFB703' : '#D9C9A6', { w: on ? 2.4 : 1.6, s: on ? '#8A6D3B' : '#B8A379' }));
        if (on && !calm) {
          mark.push(s('circle', { cx: stop.centre, cy: 262, r: 6.2, fill: 'none', stroke: '#FFB703', 'stroke-width': 2 }, [
            s('animate', { attributeName: 'r', values: '6.2;10.5;6.2', dur: '2.8s', repeatCount: 'indefinite' }),
            s('animate', { attributeName: 'opacity', values: '.85;0;.85', dur: '2.8s', repeatCount: 'indefinite' }),
          ]));
        }
        kids.push(s('g', { 'data-choice': `stage:${stop.i}`, role: 'button', tabindex: '0', 'aria-label': `${names[stop.i]}, level ${stop.i + 1} of 5`, style: 'cursor:pointer' }, [
          R(stop.centre - stop.w / 2 - 10, 255, stop.w + 20, 45, 'transparent', { w: 0 }),
          ...mark,
        ]));
      }
      const say = [
        'A cell is the basic unit of life: a stiff wall around the living parts, with a nucleus inside. One cell on its own is the smallest level.',
        'A tissue is a group of similar cells that do the same job together. The epidermis, xylem and phloem are plant tissues.',
        'An organ is different tissues working together to do a bigger job. A leaf is an organ: its epidermis covers it and its veins carry water and food.',
        'An organ system is several organs working together. The shoot, with its stem and leaves, is one system; the root is another.',
        'An organism is all its organ systems working together: here, the whole plant, from root to flower.',
      ][stage];
      return { kids, say };
    },
  },
  microscope: {
    subject: 'science', about: 'A drop of pond water seen through a microscope: moving the slide finds the different groups and turning the magnification up makes them out. Rod-shaped bacteria, yeast that buds, green microalgae and a shape-changing amoeba, all single cells. For the invisible living world, microscopes, microorganisms, bacteria, yeast, algae and amoeba.',
    sliders: [['zoom', 'Magnification', 0, 100, 1, 0], ['at', 'Move the slide', 0, 100, 1, 0]],
    // The dial runs 0-100 but the number a child cares about is the lens power it gives, 50x to 400x: the read-out
    // under the knob and the caption on the drawing must agree, or the first two numbers on the card contradict.
    sliderValue: (v, key) => (key === 'zoom' ? `${Math.round(50 + Math.max(0, Math.min(100, v.zoom)) * 3.5)}x` : null),
    draw(v) {
      const zoom = Math.max(0, Math.min(100, v.zoom));
      const at = Math.max(0, Math.min(100, v.at));
      const mag = Math.round(50 + zoom * 3.5);
      const scale = 6 + zoom * 0.34;
      const p = at * 6;                                  // where the eyepiece is looking, in slide coordinates
      const sx = (home) => home - p + 300;               // slide position -> place on the 600 wide frame
      const kids = [R(0, 0, W, H, '#eef4fa', { w: 0 })];
      const uid = `mc${Math.round(zoom)}-${Math.round(at)}`;
      const field = [];
      const big = zoom > 18;
      // At low magnification a drop still reads as full of life: a scatter of specks in four colours, which is what a
      // child actually sees before turning the lens up.
      if (!big) {
        const specks = [[120, 96, '#7b3fa0'], [180, 124, '#d9a441'], [236, 168, '#3fa34d'], [300, 198, '#3a86ff'],
          [356, 92, '#3fa34d'], [420, 112, '#7b3fa0'], [478, 140, '#d9a441'], [524, 186, '#3fa34d'],
          [560, 210, '#7b3fa0'], [92, 62, '#3a86ff'], [280, 62, '#3a86ff'], [500, 96, '#3a86ff'],
          [548, 170, '#d9a441'], [110, 232, '#3a86ff'], [404, 232, '#7b3fa0']];
        for (const [dx, dy, col] of specks) field.push(CIRC(sx(dx), dy, 2.4, col, { w: 0 }));
      }
      // bacteria: tiny rods, some single and some joined end to end in a pair or a short chain, at every
      // magnification where the read-out says so (a pair used to appear only past zoom 70, overlapping its
      // neighbour, and no chain was ever drawn). Each cluster is centred on its anchor so a chain grows
      // both ways instead of running off the field.
      for (const [bx, by, cells] of [[100, 104, 3], [72, 146, 2], [168, 146, 1], [40, 188, 1], [140, 188, 2]]) {
        const x = sx(bx);
        if (big) {
          const len = scale * 1.35, hgt = scale * 0.55, gap = 4;
          const x0 = x - (cells * len + (cells - 1) * gap) / 2;
          for (let i = 0; i < cells; i++) {
            field.push(R(x0 + i * (len + gap), by - hgt / 2, len, hgt, i % 2 ? '#9a5cbd' : '#7b3fa0', { w: 1.5, r: hgt / 2 }));
          }
        } else field.push(CIRC(x, by, 2.2, '#7b3fa0'));
      }
      // yeast: round cells, one with a bud
      for (const [yx, yy, bud] of [[300, 116, 0], [296, 152, 1], [304, 186, 0]]) {
        const x = sx(yx);
        if (big) {
          field.push(CIRC(x, yy, scale * 0.55, '#d9a441', { w: 2 }));
          if (bud) field.push(CIRC(x + scale * 0.75, yy - scale * 0.5, scale * 0.26, '#e8c27a', { w: 1.5 }));
        } else field.push(CIRC(x, yy, 2.2, '#d9a441'));
      }
      // microalgae: green cells in a small colony
      for (const [gx, gy] of [[498, 120], [524, 138], [504, 160], [530, 178], [498, 188]]) {
        const x = sx(gx);
        if (big) field.push(CIRC(x, gy, scale * 0.42, '#3fa34d', { w: 1.5 }));
        else field.push(CIRC(x, gy, 2.2, '#3fa34d'));
      }
      // amoeba: one cell whose shape changes as it moves
      {
        const x = sx(620), y = 150;
        if (big) {
          const pts = [];
          for (let i = 0; i < 40; i++) {
            const a = (i / 40) * Math.PI * 2;
            const rr = scale * (1 + 0.2 * Math.sin(3 * a + 1) + 0.08 * Math.sin(5 * a));
            pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
          }
          field.push(s('polygon', { points: pts.join(' '), fill: '#bde0fe', stroke: INK, 'stroke-width': 2 }));
          field.push(CIRC(x, y, scale * 0.22, '#3a86ff', { w: 1.5 }));
        } else field.push(CIRC(x, y, 2.2, '#3a86ff'));
      }
      kids.push(s('clipPath', { id: uid }, [CIRC(300, 150, 118, '#fff')]));
      kids.push(s('g', { 'clip-path': `url(#${uid})` }, [CIRC(300, 150, 118, '#f7fcff', { w: 0 }), ...field]));
      kids.push(CIRC(300, 150, 118, 'none', { w: 6, s: '#2a1a4a' }));
      kids.push(T(300, 292, `about ${mag}x`, { z: 18, f: '#4a5a6a' }));
      const group = p < 200 ? 0 : p < 400 ? 1 : p < 560 ? 2 : 3;
      const say = !big
        ? `At ${mag}x a drop of pond water looks almost empty: only tiny specks. Your eyes could never see these at all. Turn the magnification up to make them out.`
        : [
          `Bacteria at ${mag}x: single cells shaped like tiny rods, some in pairs or chains. They are far too small to see without a lens.`,
          `Yeast at ${mag}x: a fungus that is one round cell. The small bump is a bud growing out of it, which can break off as a new cell.`,
          `Microalgae at ${mag}x: green single cells that make their own food from sunlight, as a leaf does.`,
          `Amoeba at ${mag}x: a single cell that keeps changing shape as it moves, with its nucleus inside.`,
        ][group];
      return { kids, say };
    },
  },
  landform: {
    subject: 'social', about: 'A walk across the land from a snow-capped mountain, over a plateau, across a river plain and into a desert, with the read-out saying what makes each landform what it is. For landforms, mountains, plateaus, plains and deserts, and how people live on them.',
    sliders: [['x', 'Walk across the land', 0, 100, 1, 0]],
    draw(v) {
      // The ground line the child walks on, in the 600 x 300 frame: peak at 60, plateau top 170..255, plain, desert dunes.
      const PROFILE = [
        [0, 242], [30, 230], [55, 168], [72, 108], [90, 168], [112, 228], [140, 236],
        [160, 210], [178, 141], [255, 141],
        [272, 205], [300, 205], [420, 197], [452, 206], [480, 199], [520, 209], [560, 201], [600, 210],
      ];
      const groundAt = (px) => {
        for (let i = 1; i < PROFILE.length; i++) {
          if (px <= PROFILE[i][0]) {
            const [x0, y0] = PROFILE[i - 1], [x1, y1] = PROFILE[i];
            return y0 + ((y1 - y0) * (px - x0)) / (x1 - x0 || 1);
          }
        }
        return PROFILE[PROFILE.length - 1][1];
      };
      const px = Math.max(0, Math.min(100, v.x)) * 6;
      const kids = [R(0, 0, W, H, '#eaf6ff', { w: 0 })];
      const outline = [[0, H], ...PROFILE, [W, H]].map(([a, b]) => `${a},${b}`).join(' ');
      kids.push(s('polygon', { points: outline, fill: '#cfe8c2', stroke: INK, 'stroke-width': 3 }));
      // sand over the dry end of the walk
      kids.push(s('polygon', { points: '452,300 452,206 480,199 520,209 560,201 600,210 600,300', fill: '#f0dfb2', stroke: INK, 'stroke-width': 3 }));
      // snow on the summit, where it never melts
      kids.push(s('polygon', { points: '56,152 72,108 88,152', fill: '#ffffff', stroke: INK, 'stroke-width': 2 }));
      // the river that carries sediment across the plain
      kids.push(s('path', { d: 'M 250 146 C 292 172 310 192 344 198 T 440 200', fill: 'none', stroke: '#4a90d9', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      for (const [fx, fw, col] of [[300, 34, '#9cc46f'], [340, 30, '#b8d489'], [386, 32, '#9cc46f'], [420, 26, '#b8d489']]) {
        kids.push(R(fx, groundAt(fx) + 3, fw, 14, col, { w: 1.5, s: '#7f9b5c' }));
      }
      kids.push(s('path', { d: 'M 470 210 Q 490 192 512 208', fill: 'none', stroke: '#c9ab6a', 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 528 212 Q 552 194 578 210', fill: 'none', stroke: '#c9ab6a', 'stroke-width': 3 }));
      kids.push(T(26, 198, 'mountain', { z: 16, a: 'start', f: '#4a5a6a' }));
      kids.push(T(212, 122, 'plateau', { z: 16, f: '#4a5a6a' }));
      kids.push(T(370, 182, 'plain', { z: 16, f: '#4a5a6a' }));
      kids.push(T(530, 186, 'desert', { z: 16, f: '#4a5a6a' }));
      // the child, standing on the ground at this point of the walk
      const gy = groundAt(px);
      kids.push(CIRC(px, gy - 30, 7, C.y, { w: 2 }));
      kids.push(L(px, gy - 23, px, gy - 8, INK, 3));
      kids.push(L(px, gy - 8, px - 7, gy, INK, 3), L(px, gy - 8, px + 7, gy, INK, 3));
      const zone = px < 150 ? 0 : px < 272 ? 1 : px < 452 ? 2 : 3;
      const say = [
        'A mountain is much higher than the land around it, with a broad base, steep slopes and a narrow summit. At very high altitude snow never melts, so the top stays snowcapped.',
        'A plateau is raised land with a broad top that is more or less flat. Some are a few hundred metres high and some are several thousand.',
        'A plain is low and flat: it rises no more than about 300 metres above sea level. Rivers carry sediment and spread it, and those deposits make very fertile soil, which is why the first civilisations grew beside rivers.',
        'A desert gets very little rain. The Sahara and the Thar are hot deserts and the Gobi is a cold one, and people have adapted to living in all of them.',
      ][zone];
      return { kids, say };
    },
  },
  reproduce: {
    subject: 'science', about: 'How one parent makes more of itself: an amoeba splits in two (binary fission), yeast grows a bud that breaks off (budding), spirogyra breaks into pieces that each grow (fragmentation), rhizopus lets spores drift away, and a potato sprouts new plants from its eyes (vegetative propagation). For how organisms reproduce, asexual reproduction, fission, budding, fragmentation, spores, vegetative propagation.',
    sliders: [['mode', 'Choose the living thing', 0, 4, 1, 0], ['grown', 'Let it grow', 0, 10, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ mode: ['Amoeba', 'Yeast', 'Spirogyra', 'Rhizopus', 'Potato'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const names = ['Amoeba', 'Yeast', 'Spirogyra', 'Rhizopus', 'Potato'];
      const how = ['binary fission', 'budding', 'fragmentation', 'spore formation', 'vegetative propagation'];
      const m = Math.max(0, Math.min(4, v.mode | 0)), t = Math.max(0, Math.min(10, v.grown | 0)) / 10;
      const kids = [R(0, 0, W, H, '#fbfdf9', { w: 0 })];
      kids.push(T(16, 30, names[m], { z: 22, a: 'start' }), T(584, 30, how[m], { z: 15, a: 'end', f: '#6b5a8a', w: 600 }));
      const cell = (cx, cy, r, fill) => kids.push(CIRC(cx, cy, r, fill, { w: 3 }));
      // An amoeba has no fixed shape: a wobbly outline reads as one far better than a circle does.
      const blob = (cx, cy, r, phase) => {
        const pts = [];
        for (let i = 0; i < 44; i++) {
          const a = (i / 44) * Math.PI * 2;
          const rr = r * (1 + 0.15 * Math.sin(3 * a + phase) + 0.07 * Math.sin(5 * a - phase));
          pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
        }
        kids.push(s('polygon', { points: pts.join(' '), fill: '#e8f7ff', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
      };
      let say = '';
      if (m === 0) {
        // Binary fission: the one cell copies what is inside it, then the middle pinches until there are two.
        const d = t * 72, r = 62 - t * 13;
        if (t < 0.05) {
          blob(300, 172, 62, 0.4);
          kids.push(CIRC(300, 172, 21, C.b, { w: 2 }));
        } else {
          blob(300 - d, 172, r, 0.4);
          blob(300 + d, 172, r, 2.1);
          kids.push(CIRC(300 - d, 172, 18, C.b, { w: 2 }), CIRC(300 + d, 172, 18, C.b, { w: 2 }));
        }
        say = t >= 0.8
          ? 'One amoeba has become two identical amoebas. One parent made both and no partner was needed: that is binary fission.'
          : 'The amoeba copies the nucleus inside it, then the one cell pinches in the middle.';
      } else if (m === 1) {
        // Budding: a small bud grows out of the parent and then lives on its own.
        const br = 8 + t * 26, bx = 300 + 58 + t * 22, by = 172 - 20 * t;
        cell(300, 172, 62, '#fff6e0');
        kids.push(CIRC(300, 172, 18, C.y, { w: 2 }), CIRC(bx, by, br, '#ffe9b3', { w: 3 }));
        if (br > 16) kids.push(CIRC(bx, by, br * 0.42, C.y, { w: 2 }));
        say = t >= 0.8
          ? 'The bud is nearly as big as its parent and will break off as a new yeast cell. One parent made it: that is budding.'
          : 'A small bud grows out of the yeast cell and slowly gets bigger.';
      } else if (m === 2) {
        // Fragmentation: the green thread breaks, and each piece grows into a new thread.
        const gap = t * 52;
        for (let i = 0; i < 4; i++) {
          const x = 108 + i * 96 + (i > 1 ? gap : -gap * 0.5);
          kids.push(R(x, 146, 90, 52, '#dcf2c8', { w: 3, r: 8 }));
          const pts = [];
          for (let k = 0; k <= 10; k++) pts.push(`${x + 6 + k * 7.8},${k % 2 ? 156 : 188}`);
          kids.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: '#3f7d3a', 'stroke-width': 2.5 }));
        }
        say = t >= 0.8
          ? 'The thread has broken into pieces, and each piece can grow into a whole new spirogyra. That is fragmentation.'
          : 'Spirogyra is a green thread of cells. When the thread breaks, each piece can grow on its own.';
      } else if (m === 3) {
        // Spore formation: the spore case opens and the spores drift away to grow wherever they land.
        kids.push(L(300, 250, 300, 132, '#7a5c3e', 6), L(268, 250, 300, 214, '#7a5c3e', 4), L(332, 250, 300, 214, '#7a5c3e', 4));
        kids.push(CIRC(300, 118, 32, '#f0d3a0', { w: 3 }), CIRC(300, 118, 13, '#b98c4a', { w: 2 }));
        for (let i = 0; i < 5; i++) {
          // Keep every spore inside the frame: the ones that drift straight up would leave the picture at full stretch.
          const a = ((-160 + i * 35) * Math.PI) / 180, dist = 34 + t * 62;
          kids.push(CIRC(300 + Math.cos(a) * dist, 118 + Math.sin(a) * dist, 6, C.o, { w: 2 }));
        }
        say = t >= 0.8
          ? 'The case at the top holds spores. Each spore can grow into a new rhizopus when it lands on food.'
          : 'Rhizopus grows a stalk with a round case on top, and the case fills with spores.';
      } else {
        // Vegetative propagation: a potato's eyes sprout into new plants.
        kids.push(s('ellipse', { cx: 286, cy: 208, rx: 104, ry: 58, fill: '#d9b48a', stroke: INK, 'stroke-width': 3 }));
        for (const [ex, ey] of [[226, 196], [280, 232], [340, 190], [382, 224]]) kids.push(CIRC(ex, ey, 8, '#a97c4d', { w: 2 }));
        const sh = t * 104, x0 = 340, y0 = 190, ly = y0 - sh;
        kids.push(L(x0, y0, x0 + sh * 0.18, ly, '#3f7d3a', 5));
        if (sh > 26) {
          kids.push(s('ellipse', { cx: x0 + sh * 0.18 - 26, cy: ly + 22, rx: 26, ry: 12, fill: '#5fae4f', stroke: INK, 'stroke-width': 2, transform: `rotate(-24 ${x0 + sh * 0.18 - 26} ${ly + 22})` }));
          kids.push(s('ellipse', { cx: x0 + sh * 0.18 + 26, cy: ly + 44, rx: 26, ry: 12, fill: '#5fae4f', stroke: INK, 'stroke-width': 2, transform: `rotate(24 ${x0 + sh * 0.18 + 26} ${ly + 44})` }));
        }
        say = t >= 0.8
          ? 'The eyes of the potato have sprouted into new plants. Each sprout can become a whole potato plant: that is vegetative propagation.'
          : 'The potato has eyes. Left in the soil, each eye can sprout into a new plant.';
      }
      return { kids, say };
    },
  },

  angle: {
    subject: 'maths', about: 'An angle that opens as the slider moves, named acute, right, obtuse, straight or reflex. For angles, turning, measuring with a protractor.',
    sliders: [['angle', 'Turn the arm', 0, 360, 5, 40]],
    draw(v) {
      const a = v.angle, cx = 300, cy = 170, x = cx + 170 * Math.cos(rad(a)), y = cy - 170 * Math.sin(rad(a));
      const name = a === 0 ? 'a zero angle' : a < 90 ? 'an acute angle' : a === 90 ? 'a right angle' : a < 180 ? 'an obtuse angle' : a === 180 ? 'a straight angle' : a < 360 ? 'a reflex angle' : 'a complete turn';
      return { kids: [
        a > 0 ? s('path', { d: a >= 360 ? `M ${cx + 46} ${cy} A 46 46 0 1 0 ${cx - 46} ${cy} A 46 46 0 1 0 ${cx + 46} ${cy}` : `${arc(cx, cy, 46, 0, a)} L ${cx} ${cy} Z`, fill: C.y, stroke: INK, 'stroke-width': 2, opacity: 0.8 }) : null,
        L(cx, cy, cx + 170, cy, INK, 6), L(cx, cy, x, y, C.o, 6), CIRC(cx, cy, 8, INK),
      ], say: `${a} degrees: ${name}.` };
    },
  },
  fraction: {
    subject: 'maths', about: 'A bar cut into equal parts with some shaded, and equal fractions lined up. For fractions, equivalent fractions, comparing fractions.',
    sliders: [['d', 'Equal parts in each bar', 2, 12, 1, 4], ['n', 'Parts shaded', 0, 12, 1, 1]],
    draw(v) {
      const bars = Math.max(1, Math.ceil(v.n / v.d)), bw = 540, kids = [], h = Math.min(70, 200 / bars), pw = bw / v.d;
      for (let b = 0; b < bars; b++) for (let i = 0; i < v.d; i++) kids.push(R(30 + i * pw, 30 + b * (h + 10), pw, h, b * v.d + i < v.n ? C.g : '#fff', { w: 3 }));
      const dec = v.n / v.d;
      // Two sentences: "which is 0.25" read cold attached itself to "one whole", so one whole appeared to equal 0.25.
      const whole = v.n === v.d ? 'one whole' : v.n > v.d ? 'more than one whole' : 'less than one whole';
      return { kids, say: `${v.n}/${v.d} is ${whole}. As a decimal it is ${num(dec, 3)}.` };
    },
  },
  rectangle: {
    subject: 'maths', about: 'A rectangle of unit squares whose length and width change, showing area and perimeter. For area, perimeter, multiplication as rows.',
    sliders: [['l', 'Length', 1, 14, 1, 6], ['b', 'Width', 1, 8, 1, 3]],
    draw(v) {
      // A tiled mat that fills its half of the card: the squares inside are the area, the thick orange
      // border is the walk round the edge, and the panel carries both numbers big. The cell size is set
      // by whichever side runs out of room first, so a 6 by 3 mat is 356 by 178 units instead of the old
      // 204 by 102 pinned to the top of an empty stage (#617), and a long thin 9 by 1 strip sits centred.
      const area = v.l * v.b, per = 2 * (v.l + v.b);
      const c = Math.min(356 / v.l, 184 / v.b, 96), gw = c * v.l, gh = c * v.b;
      const x0 = 78 + (356 - gw) / 2, y0 = 64 + (184 - gh) / 2, kids = [s('defs', {}, [
        s('linearGradient', { id: 'rect-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#CDEBFF' }), s('stop', { offset: '100%', 'stop-color': '#FFF3D6' })]),
      ])];
      kids.push(R(0, 0, W, 266, 'url(#rect-sky)', { w: 0 }));
      kids.push(s('path', { d: 'M 0 266 Q 140 214 300 266 Z', fill: '#A9CD8B', opacity: 0.45 }));
      kids.push(s('path', { d: 'M 300 266 Q 450 222 600 266 Z', fill: '#A9CD8B', opacity: 0.35 }));
      kids.push(R(0, 266, W, H - 266, '#77A259', { w: 0 }), L(0, 266, W, 266, '#4E7A3A', 2.6));
      for (const [fx, fy] of [[40, 284], [150, 290], [356, 286], [430, 291]]) kids.push(CIRC(fx, fy, 3.4, '#FFC94D', { w: 0 }), CIRC(fx + 14, fy + 3, 2.6, '#FFFFFF', { w: 0 }));
      kids.push(s('ellipse', { cx: x0 + gw / 2, cy: y0 + gh + 13, rx: gw / 2 + 6, ry: 7, fill: '#7A4A1E', opacity: 0.16 }));
      for (let i = 0; i < v.b; i++) for (let j = 0; j < v.l; j++)
        kids.push(R(x0 + j * c, y0 + i * c, c, c, (i + j) % 2 ? '#A9CD8B' : C.sky, { w: 1.4 }));
      kids.push(R(x0, y0, gw, gh, 'none', { w: c < 30 ? 5 : 7, s: C.o, r: 4 }));
      for (const [cx, cy] of [[x0, y0], [x0 + gw, y0], [x0, y0 + gh], [x0 + gw, y0 + gh]]) kids.push(CIRC(cx, cy, Math.min(5.5, c * 0.24), INK, { w: 0 }));
      // The two sides, measured off the mat itself: length along the top, width down the left.
      const ly = y0 - 16, wx = x0 - 16;
      kids.push(L(x0, ly, x0 + gw, ly, INK, 2.4), L(x0, ly - 6, x0, ly + 6, INK, 2.4), L(x0 + gw, ly - 6, x0 + gw, ly + 6, INK, 2.4));
      kids.push(L(wx, y0, wx, y0 + gh, INK, 2.4), L(wx - 6, y0, wx + 6, y0, INK, 2.4), L(wx - 6, y0 + gh, wx + 6, y0 + gh, INK, 2.4));
      const longLabel = `${v.l} long`, lpw = 34 + longLabel.length * 11;
      kids.push(R(x0 + gw / 2 - lpw / 2, ly - 17, lpw, 34, 'rgba(255,255,255,0.95)', { w: 2.2, r: 17 }));
      kids.push(T(x0 + gw / 2, ly + 7, longLabel, { z: 20 }));
      kids.push(R(wx - 52, y0 + gh / 2 - 34, 50, 68, 'rgba(255,255,255,0.95)', { w: 2.2, r: 14 }));
      kids.push(T(wx - 27, y0 + gh / 2 - 2, v.b, { z: 24 }));
      kids.push(T(wx - 27, y0 + gh / 2 + 22, 'wide', { z: 18, w: 600, f: '#5A4A6A' }));
      // The read-out panel: squares inside, units round the edge.
      kids.push(R(452, 28, 132, 244, 'rgba(255,255,255,0.94)', { w: 2.4, s: '#E3DCCB', r: 16 }));
      kids.push(T(518, 64, 'Area', { z: 20, w: 600, f: '#5A4A6A' }));
      kids.push(T(518, 112, area, { z: 46 }));
      kids.push(T(518, 138, area === 1 ? 'square unit' : 'square units', { z: 18, w: 600, f: '#5A4A6A' }));
      kids.push(L(472, 158, 564, 158, '#E3DCCB', 2.4));
      kids.push(T(518, 186, 'Perimeter', { z: 20, w: 600, f: '#5A4A6A' }));
      kids.push(T(518, 234, per, { z: 46 }));
      kids.push(T(518, 260, 'units round', { z: 18, w: 600, f: '#5A4A6A' }));
      if (v.l === v.b) {
        kids.push(R(202, 258, 108, 32, C.y, { w: 2.2, r: 16 }));
        kids.push(T(256, 280, 'a square!', { z: 19 }));
      }
      return { kids, say: `Area = ${v.l} x ${v.b} = ${v.l * v.b} square unit${v.l * v.b === 1 ? '' : 's'}. Perimeter = 2 x (${v.l} + ${v.b}) = ${2 * (v.l + v.b)} units.` };
    },
  },
  integers: {
    subject: 'maths', about: 'A number line from -15 to 15 with a jump showing adding a positive or negative number. For integers, negative numbers, zero.',
    sliders: [['start', 'Start at', -10, 10, 1, 3], ['add', 'Add', -5, 5, 1, -5]],
    draw(v) {
      const X = (n) => 300 + n * 18, y = 170, kids = [L(20, y, 580, y)], end = v.start + v.add;
      for (let n = -15; n <= 15; n++) { kids.push(L(X(n), y - 8, X(n), y + 8, INK, n === 0 ? 4 : 2)); if (n % 5 === 0) kids.push(T(X(n), y + 32, n, { z: 16 })); }
      if (v.add) kids.push(s('path', { d: `M ${X(v.start)} ${y - 12} Q ${(X(v.start) + X(end)) / 2} ${y - 30 - Math.abs(v.add) * 10} ${X(end)} ${y - 12}`, fill: 'none', stroke: v.add > 0 ? C.g : C.o, 'stroke-width': 5, 'stroke-linecap': 'round' }));
      kids.push(CIRC(X(v.start), y, 9, '#fff', { w: 4 }), CIRC(X(end), y, 10, C.y, { w: 3 }));
      return { kids, say: `${v.start} ${v.add < 0 ? '-' : '+'} ${Math.abs(v.add)} = ${end}. ${v.add === 0 ? 'Adding zero changes nothing.' : `Adding a ${v.add < 0 ? 'negative moves left' : 'positive moves right'}.`}` };
    },
  },
  balance: {
    subject: 'maths', about: 'A balance scale with a*x + b on one side and c on the other; it levels when x is right. For algebra, equations, the equals sign. Set a, b, c so the answer is a whole number from 1 to 20.',
    params: { a: 2, b: 3, c: 11 },
    sliders: [['x', 'Try a value of x', 0, 20, 1, 1]],
    draw(v, p) {
      const left = p.a * v.x + p.b, diff = left - p.c, tilt = Math.max(-14, Math.min(14, diff * 2)), cx = 300, cy = 90;
      const dx = 170 * Math.cos(rad(tilt)), dy = 170 * Math.sin(rad(tilt));
      // Write the left side the way algebra writes it: "x = 3", not "1x + 0 = 3" (#501).
      const lhs = `${p.a === 1 ? '' : p.a}x${p.b ? ` + ${p.b}` : ''}`;
      return { kids: [
        s('polygon', { points: `${cx - 30},280 ${cx + 30},280 ${cx},${cy}`, fill: C.p, stroke: INK, 'stroke-width': 3 }),
        L(cx - dx, cy + dy, cx + dx, cy - dy, INK, 8),
        R(cx - dx - 70, cy + dy + 6, 140, 56, C.y, { r: 10, w: 3 }), T(cx - dx, cy + dy + 42, `${lhs} = ${left}`, { z: 17 }),
        R(cx + dx - 60, cy - dy + 6, 120, 56, C.sky, { r: 10, w: 3 }), T(cx + dx, cy - dy + 42, p.c, { z: 22 }),
      ], say: diff === 0 ? `Balanced! When x = ${v.x}, both sides equal ${p.c}.` : `Not balanced: ${left} is ${diff > 0 ? 'more' : 'less'} than ${p.c}.` };
    },
  },
  pattern: {
    subject: 'maths', about: 'A growing dot pattern. Param rule is one of "square", "triangle", "odd", "even", "power2". For number patterns and sequences.',
    params: { rule: 'square' },
    sliders: [['n', 'Term number', 1, 8, 1, 3]],
    draw(v, p) {
      const count = { square: v.n * v.n, triangle: (v.n * (v.n + 1)) / 2, odd: 2 * v.n - 1, even: 2 * v.n, power2: 2 ** (v.n - 1) }[p.rule] ?? v.n * v.n, pts = [];
      let g;
      if (p.rule === 'triangle') { g = Math.min(28, 230 / v.n); for (let r = 0; r < v.n; r++) for (let i = 0; i <= r; i++) pts.push([300 + (i - r / 2) * g, r * g]); }
      else if (p.rule === 'odd') {
        // An odd term is an L: a row of n dots across the top and n-1 down the right side (2n-1 in all).
        // Each new term adds one dot to the row and one to the side, so "two more each term" is visible.
        g = Math.min(30, 500 / v.n, 230 / v.n);
        const x0 = 300 - ((v.n - 1) / 2) * g;
        for (let r = 0; r < v.n; r++) pts.push([x0 + r * g, 0]);
        for (let r = 1; r < v.n; r++) pts.push([x0 + (v.n - 1) * g, r * g]);
      }
      else { const per = p.rule === 'square' ? v.n : Math.ceil(Math.sqrt(count * 2)); g = Math.min(30, 500 / per, 230 / Math.ceil(count / per)); for (let i = 0; i < count; i++) pts.push([300 + ((i % per) - (per - 1) / 2) * g, Math.floor(i / per) * g]); }
      // Centre the figure vertically in the 300-unit stage: anchored at the top, the 5-dot term 3 sat in the panel's top fifth.
      const rad = g * 0.38, ys = pts.map((q) => q[1]), dy = 150 - (Math.min(...ys) + Math.max(...ys)) / 2;
      const kids = pts.map(([x, y]) => CIRC(x, y + dy, rad, p.rule === 'triangle' ? C.b : C.o));
      return { kids, say: `Term ${v.n} has ${count} dot${count === 1 ? '' : 's'}.` };
    },
  },
  particles: {
    subject: 'science', about: 'Water in a glass beaker on a bench, its particles drawn: packed in place as ice below 0 °C, sliding past each other as liquid water between 0 °C and 100 °C, and flying apart as steam above 100 °C. At exactly 0 °C and exactly 100 °C the two states sit together and the reading holds at the change point. For states of matter, melting, boiling, evaporation, particle nature of matter.',
    sliders: [['temp', 'Temperature (°C)', -20, 140, 5, 20]], animated: true,
    // One control, one number, and a beaker that shows what the number does to water. At exactly 0 °C and exactly
    // 100 °C two states sit together and the reading holds at the change point, so the card never calls 0 °C plain
    // ice (its own "freeze it" task asks for below zero) and never calls 100 °C plain steam.
    draw(v, p, t = 0) {
      const melting = v.temp === 0, boiling = v.temp === 100;
      const state = melting || boiling ? 'change' : v.temp < 0 ? 'solid' : v.temp > 100 ? 'gas' : 'liquid';
      const SURF = 224, lid = 92, ix = 216, iw = 168, kids = [], bowl = [];
      // The room every science card stands in: a warm wall, one lamp glow, and the bench the apparatus stands on.
      kids.push(s('defs', {}, [
        s('linearGradient', { id: 'pt-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF6E3' }), s('stop', { offset: '100%', 'stop-color': '#FFE9C4' })]),
        s('radialGradient', { id: 'pt-glow', gradientUnits: 'userSpaceOnUse', cx: '118', cy: '10', r: '210' }, [s('stop', { offset: '0%', 'stop-color': '#FFE7A8', 'stop-opacity': '0.6' }), s('stop', { offset: '100%', 'stop-color': '#FFE7A8', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'pt-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F2D9AC' }), s('stop', { offset: '100%', 'stop-color': '#E2B87C' })]),
        s('linearGradient', { id: 'pt-water', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#D6F0FB' }), s('stop', { offset: '100%', 'stop-color': '#A6D8EF' })]),
        s('linearGradient', { id: 'pt-ice', x1: '0', y1: '0', x2: '1', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFFFFF' }), s('stop', { offset: '55%', 'stop-color': '#E9F8FE' }), s('stop', { offset: '100%', 'stop-color': '#C6E6F5' })]),
      ]));
      kids.push(R(0, 0, W, SURF, 'url(#pt-wall)', { w: 0 }));
      kids.push(s('circle', { cx: 118, cy: 10, r: 210, fill: 'url(#pt-glow)' }));
      kids.push(R(0, SURF, W, H - SURF, 'url(#pt-wood)', { w: 0 }));
      kids.push(R(0, SURF, W, 5, 'rgba(255,255,255,0.42)', { w: 0 }));
      kids.push(L(0, SURF, W, SURF, '#C99C5E', 2.2));
      for (const [gy, ga] of [[242, 0.13], [262, 0.1], [282, 0.075]]) kids.push(s('path', { d: `M 8 ${gy} q 110 -3 206 0 t 386 0`, fill: 'none', stroke: '#C99C5E', 'stroke-width': 1.4, opacity: ga }));
      kids.push(R(0, 292, W, 8, '#C2915A', { w: 0 }));
      // The thermometer stands at the left, its two numbers marked: the freezing point and the boiling point.
      // Its scale starts just above the bulb, so even the coldest reading leaves red visible in the glass.
      const tx = 118, yFor = (deg) => 186 - ((deg + 20) / 160) * 116;
      kids.push(s('ellipse', { cx: tx, cy: SURF + 2, rx: 24, ry: 4.5, fill: 'rgba(80,55,20,0.16)' }));
      kids.push(R(tx - 12, 62, 24, 142, '#FFFFFF', { w: 2.6, s: '#8A98A4', r: 12, x: { opacity: 0.92 } }));
      kids.push(R(tx - 6, yFor(v.temp), 12, 210 - yFor(v.temp), '#E0472E', { w: 0, r: 6 }));
      kids.push(CIRC(tx, 210, 13, '#E0472E', { w: 2.6, s: '#8A98A4' }));
      kids.push(s('path', { d: `M ${tx - 5} 74 L ${tx - 5} 120`, stroke: 'rgba(255,255,255,0.85)', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }));
      for (const [deg, word] of [[0, '0°'], [100, '100°']]) {
        const ty = yFor(deg);
        kids.push(L(tx + 12, ty, tx + 21, ty, '#8A98A4', 2.2));
        kids.push(T(tx + 27, ty + 5.5, word, { z: 16, w: 800, a: 'start', f: '#5b4a7a' }));
      }
      // The beaker on the bench: a straight glass vessel, filled, iced or boiled dry by the slider.
      kids.push(s('ellipse', { cx: 300, cy: SURF + 3, rx: 102, ry: 8, fill: 'rgba(80,55,20,0.16)' }));
      kids.push(R(210, lid, 180, SURF - lid, 'rgba(236,248,255,0.55)', { w: 3, s: '#93AEBE', r: 9 }));
      const wl = boiling ? 132 : 118;   // the waterline; boiling has already sent some water off as steam
      // Ice drawn as ice: a bright lit top face and a crack, so a slab reads as a solid block, not a cluster of dots.
      const iceFace = (x, y, w, h) => [
        R(x, y, w, h, 'url(#pt-ice)', { w: 2.4, s: '#86B8D2', r: 7 }),
        s('path', { d: `M ${x + 7} ${y + 4.5} L ${x + w - 7} ${y + 4.5}`, stroke: 'rgba(255,255,255,0.95)', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }),
        s('path', { d: `M ${x + w * 0.28} ${y + h * 0.3} l 9 11 M ${x + w * 0.62} ${y + h * 0.55} l 7 -9`, stroke: 'rgba(255,255,255,0.75)', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none' }),
      ];
      if (state === 'solid') {
        bowl.push(...iceFace(ix + 2, 98, iw - 4, SURF - 10 - 98));
      } else {
        if (state !== 'gas') {
          bowl.push(R(ix, wl, iw, SURF - 6 - wl, 'url(#pt-water)', { w: 0 }));
          bowl.push(s('ellipse', { cx: 300, cy: wl, rx: iw / 2, ry: 5, fill: '#E4F5FC', stroke: '#9FCFE4', 'stroke-width': 1.6 }));
        }
        if (melting) {   // ice floats: a slab straddling the waterline, water and loose particles underneath
          bowl.push(...iceFace(ix + 10, wl - 8, iw - 20, 62));
        }
        if (state === 'gas') bowl.push(s('ellipse', { cx: 300, cy: SURF - 8, rx: 58, ry: 4.5, fill: '#CFEAF6', opacity: 0.75 }));
        if (boiling) {
          const span = SURF - 16 - wl;
          for (let k = 0; k < 6; k++) bowl.push(s('circle', { cx: 240 + k * 22 + Math.sin(t * 3 + k) * 5, cy: SURF - 10 - ((t * 26 + k * 21) % span), r: 3 + (k % 2) * 1.4, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 1.5, opacity: 0.9 }));
        }
      }
      // The particles: packed in a lattice as ice, flowing as water, flying off as steam; at a change point half of
      // them are already in the new state, which is what the two states sitting together looks like.
      const PR = 8.5, air = [];
      let kSolid = 0, kLiquid = 0;
      for (let i = 0; i < 42; i++) {
        const ph = state === 'change' ? (i % 2 ? (boiling ? 'gas' : 'liquid') : (boiling ? 'liquid' : 'solid')) : state;
        const seed = i * 1.7;
        let x, y, rr = PR;
        if (ph === 'solid') {
          const col = kSolid % 7, row = Math.floor(kSolid / 7); kSolid++;
          x = 240 + col * 20 + Math.sin(t * 6 + seed) * 1.3;
          y = (state === 'solid' ? 205 - row * 17.5 : 126 + row * 19) + Math.cos(t * 6 + seed) * 1.3;
        } else if (ph === 'liquid') {
          const col = kLiquid % 7, row = Math.floor(kLiquid / 7); kLiquid++;
          x = 238 + ((col * 24 + t * 16 * (1 + (i % 3) * 0.5) + Math.sin(t * 1.6 + seed) * 5) % 136);
          y = (state === 'change' ? (boiling ? 152 + row * 22 : 184 + row * 11) : 140 + row * 13) + Math.sin(t * 2 + seed) * 4;
        } else {
          rr = 6 + (i % 3);   // smaller up high reads as further away
          x = 310 + 170 * Math.sin(seed * 0.9 + t * 0.5);
          y = 54 + 32 * Math.cos(seed * 1.1 + t * 0.7 + i * 0.6);
        }
        const dot = CIRC(x, y, rr, ph === 'solid' ? '#2F6FD8' : ph === 'liquid' ? '#1E9CCB' : '#E07A2F', { w: 1.4, s: ph === 'gas' ? 'rgba(150,80,20,0.5)' : 'rgba(24,44,86,0.5)' });
        if (ph === 'gas') air.push(dot); else bowl.push(dot);
      }
      kids.push(...clipTo('pt-bowl', ix, 96, iw, SURF - 96 - 4, bowl));
      if (boiling || state === 'gas') {
        for (let k = 0; k < 4; k++) kids.push(s('circle', { cx: 210 + k * 62 + Math.sin(t * 0.5 + k) * 8, cy: 48 + Math.cos(t * 0.6 + k * 1.7) * 12, r: 15 + (k % 2) * 7, fill: 'rgba(224,122,47,0.10)' }));
      }
      kids.push(...air);
      // The glass in front: the open mouth, the highlights and the base.
      kids.push(s('ellipse', { cx: 300, cy: lid, rx: 90, ry: 8, fill: '#F4FBFF', stroke: '#8FA9B9', 'stroke-width': 3 }));
      kids.push(s('path', { d: `M ${ix + 8} 106 L ${ix + 8} ${SURF - 18}`, stroke: 'rgba(255,255,255,0.85)', 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }));
      kids.push(s('path', { d: `M ${ix + iw - 8} 112 L ${ix + iw - 8} ${SURF - 22}`, stroke: 'rgba(255,255,255,0.35)', 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }));
      // One read-out on the wall, in words a child can say.
      const word = state === 'change' ? (boiling ? 'WATER + STEAM' : 'ICE + WATER') : { solid: 'SOLID · ICE', liquid: 'LIQUID · WATER', gas: 'GAS · STEAM' }[state];
      kids.push(R(402, 18, 184, 44, 'rgba(90,60,20,0.12)', { w: 0, r: 12 }));
      kids.push(R(400, 15, 184, 44, '#FFFDF7', { w: 2.2, s: '#D8C49C', r: 12 }));
      kids.push(T(492, 43, word, { z: 20, w: 800, f: '#2F2440' }));
      const say = melting
        ? '0 °C is the freezing point: ice and water sit together, and the reading holds at 0 °C while the ice melts or the water freezes.'
        : boiling
          ? '100 °C is the boiling point: water and steam sit together, and the reading holds at 100 °C until all the water has turned to steam.'
          : state === 'solid' ? `${v.temp} °C: water is a solid, ice. Its particles are held in place and only jiggle.`
            : state === 'liquid' ? `${v.temp} °C: water is a liquid. Its particles slide past each other.`
              : `${v.temp} °C: water is a gas, steam. Its particles fly far apart, fast.`;
      return { kids, say };
    },
  },
  reflection: {
    subject: 'science', about: 'A light ray hitting a mirror; the reflected ray leaves at the same angle to the normal. For light, mirrors, law of reflection.',
    sliders: [['i', 'Angle of the incoming ray', 0, 80, 5, 40]],
    draw(v) {
      const cx = 300, cy = 240, r = 210, a = rad(v.i), ix = cx - r * Math.sin(a), iy = cy - r * Math.cos(a), ox = cx + r * Math.sin(a), oy = iy;
      return { kids: [
        R(90, cy, 420, 14, C.sky, { w: 3 }), L(cx, cy, cx, 20, INK, 2, { 'stroke-dasharray': '8 6' }), T(cx, 16, 'normal', { z: 14 }),
        L(ix, iy, cx, cy, C.y, 6), L(cx, cy, ox, oy, C.o, 6),
        T(cx - 44, cy - 64, `${v.i}`, { z: 18 }), T(cx + 44, cy - 64, `${v.i}`, { z: 18 }),
      ], say: `Angle in = ${v.i} degrees, angle out = ${v.i} degrees. They are always equal.` };
    },
  },
  pendulum: {
    subject: 'science', about: 'A pendulum whose string length changes; a longer string swings more slowly. For time and motion, periodic motion, measuring time.',
    sliders: [['len', 'String length (cm)', 10, 100, 5, 40]], animated: true,
    draw(v, p, t = 0) {
      const T0 = 2 * Math.PI * Math.sqrt(v.len / 100 / 9.8), th = rad(24) * Math.cos((2 * Math.PI * t) / T0), L0 = 40 + v.len * 2.2, x = 300 + L0 * Math.sin(th), y = 20 + L0 * Math.cos(th);
      return { kids: [R(200, 8, 200, 12, INK), L(300, 20, x, y, INK, 3), CIRC(x, y, 20, C.o, { w: 3 })], say: `A ${v.len} cm pendulum takes about ${num(T0, 1)} seconds for one full swing.` };
    },
  },
  daynight: {
    subject: 'science', about: 'Earth spinning with the Sun on one side; a marked place moves from day into night over 24 hours. For rotation, day and night, sunrise and sunset, time.',
    sliders: [['hour', 'Time of day (hour)', 0, 24, 1, 12]],
    draw(v) {
      const cx = 360, cy = 150, r = 110, a = rad(((v.hour - 12) / 24) * 360), px = cx - r * Math.cos(a), py = cy + r * Math.sin(a) * 0.15 - 0, day = v.hour >= 6 && v.hour <= 18;
      const rays = []; for (let i = -2; i <= 2; i++) rays.push(L(90, 150 + i * 40, 215, 150 + i * 40, C.y, 4));
      return { kids: [
        R(0, 0, W, H, '#101437', { w: 0 }), CIRC(40, 150, 40, C.y, { s: C.y }), ...rays,
        CIRC(cx, cy, r, '#0b1b4a', { w: 2 }), s('path', { d: `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`, fill: C.b }),
        CIRC(px, py, 11, C.o, { s: '#fff', w: 3 }),
      ], say: `${v.hour === 24 ? 0 : v.hour}:00. The marked place is in ${day ? 'daylight, facing the Sun' : 'night, facing away from the Sun'}. One full spin takes 24 hours.` };
    },
  },
  seasons: {
    subject: 'science', about: 'Earth at four places on its yearly path with its tilted axis; the northern half leans toward the Sun in June. For revolution, tilt, seasons.',
    sliders: [['month', 'Month', 1, 12, 1, 6]],
    sliderText: (v, key) => (key === 'month' ? ['January','February','March','April','May','June','July','August','September','October','November','December'][v.month - 1] || '' : ''),
    draw(v) {
      const a = rad(((v.month - 6) / 12) * 360), cx = 300 + 210 * Math.cos(a), cy = 150 + 80 * Math.sin(a);
      const north = [12, 1, 2].includes(v.month) ? 'winter' : v.month < 6 ? 'spring' : v.month < 9 ? 'summer' : 'autumn';
      return { kids: [
        R(0, 0, W, H, '#101437', { w: 0 }), s('ellipse', { cx: 300, cy: 150, rx: 210, ry: 80, fill: 'none', stroke: '#fff', 'stroke-dasharray': '6 6' }), CIRC(300, 150, 34, C.y, { s: C.y }),
        CIRC(cx, cy, 30, C.b, { s: '#fff' }), L(cx + 11, cy + 38, cx - 11, cy - 38, '#fff', 3), T(cx - 15, cy - 44, 'N', { f: '#fff', z: 14 }),
      ], say: `Month ${v.month}: the northern half of the Earth has ${north}. The tilt, not distance, makes seasons.` };
    },
  },
  circuit: {
    steppers: true,
    subject: 'science', about: 'A simple circuit laid out on a table: cells lying in a row, bulbs standing in their sockets, a switch and the wire that joins them end to end. The bulb lights only when the switch closes the loop, and it shines brighter with more cells for fewer bulbs. For electricity, circuits, conductors, switches, cells and bulbs.', animated: true,
    sliders: [['closed', 'Switch', 0, 1, 1, 0], ['cells', 'Cells', 1, 3, 1, 1], ['bulbs', 'Bulbs', 1, 3, 1, 1]],
    // the switch's two positions are words, so the chosen word is printed under its track
    sliderText: (v, key) => (key === 'closed' ? (v.closed === 1 ? 'closed' : 'open') : ''),
    draw(v, p, t = 0) {
      const on = v.closed === 1, cells = Math.max(1, Math.min(3, v.cells | 0)), bulbs = Math.max(1, Math.min(3, v.bulbs | 0));
      const per = cells / bulbs, bright = Math.min(1, per / 3);
      const word = !on ? 'not lit' : per >= 2 ? 'bright' : per >= 0.9 ? 'lit' : per >= 0.6 ? 'dim' : 'faint';
      const kids = [s('defs', {}, [
        s('radialGradient', { id: 'hw-glow' }, [s('stop', { offset: '0%', 'stop-color': '#FFE59A', 'stop-opacity': 0.95 }), s('stop', { offset: '60%', 'stop-color': '#FFC94D', 'stop-opacity': 0.4 }), s('stop', { offset: '100%', 'stop-color': '#FFC94D', 'stop-opacity': 0 })]),
      ])];
      // the room: a warm wall, and the wooden table everything stands on
      const top = 226, wy = 216;
      kids.push(R(0, 0, W, top, 'url(#rx-wall)', { w: 0 }), R(0, top, W, H - top, '#E4B983', { w: 0 }), R(0, top, W, 5, '#F3D6AC', { w: 0 }));
      kids.push(s('path', { d: 'M 0 252 Q 150 246 300 252 T 600 250', fill: 'none', stroke: 'rgba(150,100,50,0.13)', 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 0 272 Q 170 278 340 271 T 600 274', fill: 'none', stroke: 'rgba(150,100,50,0.11)', 'stroke-width': 3 }));
      const bulbX = (i) => 330 + (i - (bulbs - 1) / 2) * 96;
      // a bulb's glass gets deeper gold the more current it carries
      const mixc = (h1, h2, f) => {
        const n = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
        const a = n(h1), b = n(h2);
        return '#' + a.map((x, k) => Math.round(x + (b[k] - x) * f).toString(16).padStart(2, '0')).join('');
      };
      const brass = '#C9A227';
      const cellR = 44 + cells * 36 - 4;   // where the last cell's + ends and the wire begins
      // the wire, broken at every part so each one is visibly wired in at both ends
      const leads = [`M ${cellR} ${wy} Q ${(cellR + bulbX(0) - 17) / 2} 228 ${bulbX(0) - 17} ${wy}`];
      for (let i = 1; i < bulbs; i++) leads.push(`M ${bulbX(i - 1) + 17} ${wy} Q ${(bulbX(i - 1) + bulbX(i)) / 2} 228 ${bulbX(i) - 17} ${wy}`);
      leads.push(`M ${bulbX(bulbs - 1) + 17} ${wy} Q 452 228 468 ${wy}`);
      leads.push(`M 562 ${wy} C 592 ${wy} 598 232 578 244 C 556 258 92 260 46 252 C 26 248 20 232 44 ${wy}`);
      for (const d of leads) kids.push(s('path', { d, fill: 'none', stroke: 'rgba(96,54,16,0.18)', 'stroke-width': 5.5, 'stroke-linecap': 'round', transform: 'translate(0,2)' }));
      for (const d of leads) kids.push(s('path', { d, fill: 'none', stroke: '#7A3E1C', 'stroke-width': 3.6, 'stroke-linecap': 'round' }));
      for (const d of leads) kids.push(s('path', { d, fill: 'none', stroke: '#D08B52', 'stroke-width': 1.2, 'stroke-linecap': 'round', transform: 'translate(0,-0.9)' }));
      // current: little arrows round the loop, and only when the switch is closed
      const arrow = (px, py, dx, dy) => {
        const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        kids.push(s('polygon', { points: `${px + ux * 9},${py + uy * 9} ${px - ux * 5 - uy * 7},${py - uy * 5 + ux * 7} ${px - ux * 5 + uy * 7},${py - uy * 5 - ux * 7}`, fill: '#FFC94D', stroke: '#7A3E1C', 'stroke-width': 1.4 }));
      };
      if (on) {
        for (const u of [0.16, 0.5, 0.84]) {
          const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
          arrow(a * 578 + b * 556 + c * 46, a * 244 + b * 258 + c * 252, 2 * (1 - u) * (556 - 578) + 2 * u * (46 - 556), 2 * (1 - u) * (258 - 244) + 2 * u * (252 - 258));
        }
      }
      // the cells, lying end to end on the table: a wire to the flat end on the left and to the nub on the right
      kids.push(s('ellipse', { cx: (44 + cellR) / 2, cy: top + 2, rx: (cellR - 44) / 2 + 8, ry: 4, fill: 'rgba(96,54,16,0.20)' }));
      for (let i = 0; i < cells; i++) {
        const cx0 = 44 + i * 36;
        kids.push(R(cx0, 202, 34, 24, C.g, { w: 2, r: 5 }));
        kids.push(R(cx0 + 4, 207, 26, 5, '#8FE0C0', { w: 0, r: 2 }));
        kids.push(R(cx0 + 24, 202, 10, 24, '#C9D3DD', { w: 0, r: 5 }));
        kids.push(R(cx0 + 34, 209, 5, 10, '#B9C3CE', { w: 1.5, r: 1 }));
      }
      // the bulbs: glass on a neck and a socket standing on the table
      for (let i = 0; i < bulbs; i++) {
        const x = bulbX(i);
        kids.push(s('ellipse', { cx: x, cy: top + 2, rx: 20, ry: 4, fill: 'rgba(96,54,16,0.20)' }));
        if (on) kids.push(CIRC(x, 158, 34 + bright * 20, 'url(#hw-glow)', { w: 0, x: { opacity: 0.35 + bright * 0.65 } }));
        if (on) kids.push(s('ellipse', { cx: x, cy: top + 5, rx: 30, ry: 6, fill: '#FFD75E', opacity: 0.16 + bright * 0.34 }));
        kids.push(R(x - 7, 182, 14, 22, on ? '#FFE08F' : '#E4DCCB', { w: 2, r: 2 }));
        kids.push(R(x - 17, 204, 34, 22, '#8C7BB0', { w: 3, r: 6 }));
        kids.push(R(x - 17, 204, 34, 6, '#A697C9', { w: 0, r: 3 }));
        kids.push(CIRC(x, 158, 24, on ? mixc('#FFF7DE', '#F7BE33', 0.2 + bright * 0.8) : '#F0EADD', { s: INK, w: 3 }));
        kids.push(s('path', { d: `M ${x - 7} 170 L ${x - 7} 159 L ${x - 3} 166 L ${x + 1} 157 L ${x + 5} 166 L ${x + 7} 159 L ${x + 7} 170`, fill: 'none', stroke: on ? '#B24A10' : '#B7AE9E', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
      }
      // the switch: two brass posts on the table, joined by a lever that lifts away when open
      kids.push(s('ellipse', { cx: 515, cy: top + 2, rx: 46, ry: 4, fill: 'rgba(96,54,16,0.20)' }));
      kids.push(R(466, 194, 10, 32, '#B9C3CE', { w: 2, r: 2 }), R(552, 194, 10, 32, '#B9C3CE', { w: 2, r: 2 }));
      if (on) { kids.push(L(465, 197, 563, 197, '#6F6480', 8)); kids.push(CIRC(563, 197, 6, '#6F6480', { w: 2 })); }
      else { kids.push(L(471, 197, 532, 164, '#6F6480', 8)); kids.push(CIRC(532, 164, 6, '#6F6480', { w: 2 })); }
      // the parts named, so a child never has to guess which is which
      kids.push(T((44 + cellR) / 2, 192, 'cell', { z: 16, w: 600, f: '#6d5c8c' }));
      kids.push(T(515, 242, 'switch', { z: 16, w: 600, f: '#6d5c8c' }));
      // the brass contacts, where each wire meets a part
      for (const [cx, cy] of [[44, wy], [cellR, wy], [468, wy], [562, wy]]) kids.push(CIRC(cx, cy, 4, brass, { w: 1.5 }));
      for (let i = 0; i < bulbs; i++) { kids.push(CIRC(bulbX(i) - 17, wy, 4, brass, { w: 1.5 }), CIRC(bulbX(i) + 17, wy, 4, brass, { w: 1.5 })); }
      // the table's front edge
      kids.push(R(0, 292, W, 8, '#C2915A', { w: 0 }));
      // what the child reads: the state on the wall, and one clear readout panel
      kids.push(T(24, 42, on ? 'The switch is closed' : 'The switch is open', { z: 20, w: 700, a: 'start', f: on ? '#2E8B57' : '#C4651F' }));
      kids.push(T(24, 72, on ? 'current flows all the way round' : 'a gap stops the current', { z: 18, w: 600, a: 'start', f: '#5b4a7a' }));
      kids.push(R(346, 12, 240, 104, '#EBD9BC', { w: 0, r: 18 }), R(346, 8, 240, 104, '#FFFFFF', { w: 3, s: '#E6DAC0', r: 18 }));
      kids.push(T(466, 36, 'the bulb is', { z: 18, w: 600, f: '#6d5c8c' }));
      kids.push(T(466, 74, word, { z: 30, w: 800 }));
      kids.push(T(466, 99, `${cells} cell${cells === 1 ? '' : 's'} · ${bulbs} bulb${bulbs === 1 ? '' : 's'}`, { z: 17, w: 600, f: '#5b4a7a' }));
      const say = !on
        ? `The switch has left a gap in the wire, so the path is broken. No current can flow and the ${bulbs === 1 ? 'bulb stays' : 'bulbs stay'} dark, however many cells there are.`
        : `Closed circuit: current flows all the way round the loop${bulbs > 1 ? `, through all ${bulbs} bulbs` : ''}. ${per >= 2 ? `With ${cells} cells for ${bulbs === 1 ? 'one bulb' : `${bulbs} bulbs`} there is plenty of push, so the light is bright.` : per >= 1 ? `With ${cells} cell${cells === 1 ? '' : 's'} for ${bulbs} bulb${bulbs === 1 ? '' : 's'}, each bulb gets about one cell's worth, so it glows steadily.` : `The ${cells} cell${cells === 1 ? '' : 's'} must be shared out among ${bulbs} bulbs, so each bulb gets only a small share and the light is ${word}.`}`;
      return { kids, say };
    },
  },
  floatsink: {
    subject: 'science', about: 'A block in water; compared with water (1 g per cubic cm), a lighter-for-its-size block floats and a denser one sinks. For density, floating and sinking, materials.',
    sliders: [['d', 'How dense the block is (tenths of g per cubic cm)', 2, 20, 1, 5]],
    draw(v) {
      const rho = v.d / 10, floats = rho < 1, hangs = rho === 1;
      const surf = 126, tankB = 250, bw = 104, bh = 78, bx = 152;
      // floating, the part under water is exactly the density fraction; denser than water it rests on the floor
      const by = floats ? surf - bh * (1 - rho) : hangs ? 152 : tankB - bh;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'fs-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF3D6' }), s('stop', { offset: '100%', 'stop-color': '#FFFBF0' })]),
        s('linearGradient', { id: 'fs-water', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#9AD7F5' }), s('stop', { offset: '100%', 'stop-color': '#4FA8DC' })]),
        s('linearGradient', { id: 'fs-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F6A95C' }), s('stop', { offset: '100%', 'stop-color': '#E07F35' })]),
      ])];
      // the room and the bench the tank stands on
      kids.push(R(0, 0, W, 254, 'url(#fs-wall)', { w: 0 }), R(0, 254, W, H - 254, '#E4B983', { w: 0 }), R(0, 254, W, 4, '#F5DCB4', { w: 0 }));
      kids.push(s('path', { d: 'M 0 278 Q 160 272 320 278 T 600 276', fill: 'none', stroke: 'rgba(150,100,50,0.14)', 'stroke-width': 3 }));
      // the glass tank: back wall, water with a wavy top, then the glass over everything
      const tx = 44, tw = 320, tTop = 58;
      kids.push(R(tx, tTop, tw, tankB - tTop, '#EAF6FD', { w: 0 }));
      kids.push(s('path', { d: `M ${tx} ${surf} Q ${tx + 40} ${surf - 7} ${tx + 80} ${surf} T ${tx + 160} ${surf} T ${tx + 240} ${surf} T ${tx + tw} ${surf} L ${tx + tw} ${tankB} L ${tx} ${tankB} Z`, fill: 'url(#fs-water)' }));
      for (const [cx, cy, r] of [[86, 214, 6], [104, 182, 4], [318, 196, 5], [334, 162, 4], [300, 228, 4], [70, 150, 4]])
        kids.push(CIRC(cx, cy, r, 'rgba(255,255,255,0.55)', { w: 0 }));
      // ripples where the block meets the surface
      if (floats) for (const dx of [-66, 66]) kids.push(s('path', { d: `M ${bx + bw / 2 + dx - 22} ${surf + 3} Q ${bx + bw / 2 + dx} ${surf - 4} ${bx + bw / 2 + dx + 22} ${surf + 3}`, fill: 'none', stroke: 'rgba(255,255,255,0.85)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
      // the block: a wooden cube, grain lines, a soft shadow on the tank floor when it rests there
      if (!floats && !hangs) kids.push(s('ellipse', { cx: bx + bw / 2, cy: tankB - 2, rx: bw / 2 + 8, ry: 7, fill: 'rgba(20,60,90,0.25)' }));
      kids.push(R(bx, by, bw, bh, 'url(#fs-wood)', { w: 3, r: 8 }));
      for (const gy of [18, 39, 60]) kids.push(s('path', { d: `M ${bx + 8} ${by + gy} Q ${bx + bw / 2} ${by + gy - 5} ${bx + bw - 8} ${by + gy}`, fill: 'none', stroke: 'rgba(140,70,20,0.35)', 'stroke-width': 3 }));
      kids.push(R(bx, by, bw, 9, 'rgba(255,255,255,0.18)', { w: 0, r: 5 }));
      // the two forces, drawn beside the block at one scale: gravity's pull grows with density,
      // upthrust is the displaced water's share, so the arrows match exactly while it floats or hangs
      const arrow = (x, y0, len, down, col) => {
        const y1 = down ? y0 + len : y0 - len;
        kids.push(L(x, y0, x, y1, col, 7));
        kids.push(s('polygon', { points: `${x - 10},${y1} ${x + 10},${y1} ${x},${down ? y1 + 15 : y1 - 15}`, fill: col }));
      };
      const gLen = 16 + 20 * rho, uLen = 16 + 20 * Math.min(rho, 1);
      arrow(bx - 34, by + 6, gLen, true, '#C0541F');
      arrow(bx + bw + 34, by + bh - 6, uLen, false, '#22754A');
      // legend on the bench, colour-matched to the arrows, so no words sit on the water
      kids.push(L(72, 268, 72, 286, '#C0541F', 6), s('polygon', { points: '64,286 80,286 72,296', fill: '#C0541F' }));
      kids.push(T(88, 288, 'gravity pulls down', { z: 19, w: 800, a: 'start', f: '#7A3A12' }));
      kids.push(L(330, 290, 330, 272, '#22754A', 6), s('polygon', { points: '322,272 338,272 330,262', fill: '#22754A' }));
      kids.push(T(346, 288, 'upthrust pushes up', { z: 19, w: 800, a: 'start', f: '#1B5C38' }));
      // glass front and rim
      kids.push(R(tx, tTop, tw, tankB - tTop, 'rgba(255,255,255,0.10)', { w: 4, s: '#7FB6CF', r: 6 }));
      kids.push(R(tx - 6, tTop - 8, tw + 12, 12, '#BFE3F2', { w: 3, s: '#7FB6CF', r: 6 }));
      // read-out panel: the density big, what it means against water, and a scale with water marked
      const px = 388, pw = 192;
      kids.push(R(px, 22, pw, 216, '#EBD9BC', { w: 0, r: 18 }), R(px, 18, pw, 216, '#FFFFFF', { w: 3, s: '#E6DAC0', r: 18 }));
      kids.push(T(px + pw / 2, 80, rho.toFixed(1), { z: 56, w: 800, f: floats ? '#22754A' : hangs ? '#6d5c8c' : '#A8481A' }));
      kids.push(T(px + pw / 2, 106, 'density of the block', { z: 18, w: 600, f: '#5b4a7a' }));
      kids.push(T(px + pw / 2, 132, floats ? 'lighter than water' : hangs ? 'the same as water' : 'denser than water', { z: 20, w: 800 }));
      const sx = px + 22, sw = pw - 44, sy = 146;
      kids.push(R(sx, sy, sw, 14, '#DCEBF5', { w: 0, r: 7 }));
      kids.push(R(sx, sy, Math.max(20, sw * Math.min(rho, 2) / 2), 14, floats ? '#5FA86B' : hangs ? '#8B7BB8' : '#E07F35', { w: 0, r: 7 }));
      kids.push(L(sx + sw / 2, sy - 6, sx + sw / 2, sy + 20, INK, 3));
      kids.push(T(sx + sw / 2, sy + 42, 'water = 1.0', { z: 18, w: 700, f: '#5b4a7a' }));
      kids.push(R(px + 32, 196, pw - 64, 30, floats ? '#DFF2E2' : hangs ? '#EAE4F7' : '#FBE3D3', { w: 0, r: 15 }));
      kids.push(T(px + pw / 2, 217, floats ? 'it floats!' : hangs ? 'it hangs' : 'it sinks', { z: 21, w: 800, f: floats ? '#22754A' : hangs ? '#5b4a7a' : '#A8481A' }));
      return { kids, say: `Density ${num(rho, 1)}: the block ${rho < 1 ? 'floats, with part of it above the water' : rho === 1 ? 'hangs in the water, neither rising nor sinking' : 'sinks, being denser than water'}.` };
    },
  },
  magnets: {
    subject: 'science', about: 'Two painted bar magnets lying on a table: turn one over with a tap and slide them together or apart. Unlike poles pull together, like poles push apart, and the force grows as they come closer. For magnets, poles, attraction and repulsion, magnetic force.',
    sliders: [['flip', 'Turn the right magnet', 0, 1, 1, 0], ['gap', 'Distance between them', 10, 150, 10, 80]],
    // the magnet is the control: a tap turns it over, the way a child would turn it in their hand
    drawnControls: ['flip'],
    // the pack's challenges name slider numbers ("set the gap to 10"), so the number stays; the word beside it says what it means
    sliderValue: (v, key) => (key === 'gap' ? `${v.gap} · ${v.gap <= 30 ? 'very close' : v.gap <= 90 ? 'close' : 'far apart'}` : ''),
    draw(v) {
      const mw = 180, mh = 72, top = 140, bot = top + mh, midY = top + mh / 2, bench = 196;
      const gap = Math.max(10, Math.min(150, Number(v.gap)));
      const turned = v.flip === 1, pull = !turned;
      const near = Math.max(0, Math.min(1, (150 - gap) / 140));   // touching = 1, farthest = 0
      const force = near >= 0.66 ? 'strong' : near >= 0.33 ? 'medium' : 'weak';
      const RED = '#D6453A', BLUE = '#2F6FBA', GOOD = '#2E8B57', WARN = '#C0541F';
      const x0 = 300 - gap / 2 - mw, x1 = 300 + gap / 2;          // each magnet's left edge
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'mg-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF0D2' }), s('stop', { offset: '58%', 'stop-color': '#FFFBF0' }), s('stop', { offset: '100%', 'stop-color': '#FFF6E4' })]),
        s('linearGradient', { id: 'mg-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#E9C391' }), s('stop', { offset: '45%', 'stop-color': '#E4B983' }), s('stop', { offset: '100%', 'stop-color': '#D8A96F' })]),
        s('radialGradient', { id: 'mg-pull' }, [s('stop', { offset: '0%', 'stop-color': '#7FD3A0', 'stop-opacity': 0.9 }), s('stop', { offset: '65%', 'stop-color': '#8FD8A8', 'stop-opacity': 0.32 }), s('stop', { offset: '100%', 'stop-color': '#8FD8A8', 'stop-opacity': 0 })]),
        s('radialGradient', { id: 'mg-push' }, [s('stop', { offset: '0%', 'stop-color': '#F3A35E', 'stop-opacity': 0.9 }), s('stop', { offset: '65%', 'stop-color': '#F6B072', 'stop-opacity': 0.30 }), s('stop', { offset: '100%', 'stop-color': '#F6B072', 'stop-opacity': 0 })]),
      ])];
      // the room: a warm wall, and the wooden table the magnets lie on
      kids.push(R(0, 0, W, bench, 'url(#mg-wall)', { w: 0 }), R(0, bench, W, H - bench, 'url(#mg-wood)', { w: 0 }), R(0, bench, W, 4, '#F5DCB4', { w: 0 }));
      kids.push(s('path', { d: 'M 0 244 Q 150 238 300 244 T 600 242', fill: 'none', stroke: 'rgba(150,100,50,0.12)', 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 0 274 Q 170 280 340 273 T 600 276', fill: 'none', stroke: 'rgba(150,100,50,0.10)', 'stroke-width': 3 }));
      kids.push(R(0, 292, W, 8, '#C2915A', { w: 0 }));
      // the force between them, drawn in the gap so it is felt before it is read
      const gxL = x0 + mw, gxR = x1, glowX = (gxL + gxR) / 2;
      if (pull) {
        // unlike poles: warm green light gathers in the gap and deepens as the two come closer
        kids.push(s('ellipse', { cx: glowX, cy: midY, rx: Math.max(24, gap * 0.55), ry: 42, fill: 'url(#mg-pull)', opacity: 0.28 + 0.6 * near }));
      } else {
        // like poles: no line can cross, so the gap holds a burst of pressure that grows as they close in
        kids.push(s('ellipse', { cx: glowX, cy: midY, rx: Math.max(26, gap * 0.5), ry: 46, fill: 'url(#mg-push)', opacity: 0.16 + 0.5 * near }));
        for (const a of [20, 75, 130, 180, 230, 285, 335]) {
          const r0 = 11, r1 = 22 + 20 * near;
          kids.push(L(glowX + r0 * Math.cos(rad(a)), midY - r0 * Math.sin(rad(a)), glowX + r1 * Math.cos(rad(a)), midY - r1 * Math.sin(rad(a)), '#C0541F', 4.4, { opacity: 0.45 + 0.5 * near }));
        }
      }
      // a bar magnet, painted red at one end and blue at the other, with its poles named large enough to read at a glance
      const bar = (id, x, northLeft, face) => {
        const parts = [s('ellipse', { cx: x + mw / 2, cy: bot + 4, rx: mw / 2 - 8, ry: 8, fill: 'rgba(96,54,16,0.20)' })];
        parts.push(...clipTo(id, x, top, mw, mh, [
          R(x, top, mw / 2, mh, northLeft ? RED : BLUE, { w: 0 }),
          R(x + mw / 2, top, mw / 2, mh, northLeft ? BLUE : RED, { w: 0 }),
          R(x, top, mw, 14, 'rgba(255,255,255,0.26)', { w: 0 }),
          R(x, bot - 13, mw, 13, 'rgba(40,10,0,0.15)', { w: 0 }),
          L(x + mw / 2, top, x + mw / 2, bot, 'rgba(40,10,0,0.22)', 2),
          // the end that faces the other magnet catches a dark edge, so the eye lands on the gap
          L(face === 'right' ? x + mw - 2 : x + 2, top, face === 'right' ? x + mw - 2 : x + 2, bot, 'rgba(40,10,0,0.30)', 3),
        ]));
        parts.push(R(x, top, mw, mh, 'none', { w: 3, r: 9 }));
        for (const [letter, px] of [['N', northLeft ? x + mw * 0.25 : x + mw * 0.75], ['S', northLeft ? x + mw * 0.75 : x + mw * 0.25]]) {
          parts.push(T(px + 1.5, midY + 12.5, letter, { z: 34, w: 800, f: 'rgba(50,20,10,0.32)' }));
          parts.push(T(px, midY + 11, letter, { z: 34, w: 800, f: '#FFFDF6' }));
        }
        return parts;
      };
      kids.push(...bar('mg-l', x0, false, 'right'));              // N on its right end, facing the other magnet
      // how each magnet would move, drawn on the table under it: together, or apart
      const dir = pull ? 1 : -1, arrow = (x, d) => {
        const len = 30 + 26 * near, col = pull ? '#22754A' : '#A8481A';
        kids.push(L(x, bot + 22, x + d * len, bot + 22, col, 8, { stroke: '#5B3A12', 'stroke-width': 7.2 }));
        kids.push(L(x, bot + 22, x + d * len, bot + 22, col, 6));
        kids.push(s('polygon', { points: `${x + d * (len + 13)},${bot + 22} ${x + d * (len - 4)},${bot + 11} ${x + d * (len - 4)},${bot + 33}`, fill: col, stroke: '#5B3A12', 'stroke-width': 1.4 }));
      };
      arrow(x0 + mw / 2, dir); arrow(x1 + mw / 2, -dir);
      // the right magnet is the control: a tap on it, or on its tab, turns it over on the table
      const right = bar('mg-r', x1, turned, 'left');
      right.push(R(x1 + mw / 2 - 50, top - 16, 100, 33, 'rgba(60,30,10,0.22)', { w: 0, r: 16 }));
      right.push(R(x1 + mw / 2 - 50, top - 19, 100, 33, '#FFC94D', { w: 3, r: 16 }));
      right.push(R(x1 + mw / 2 - 44, top - 16, 88, 8, 'rgba(255,255,255,0.45)', { w: 0, r: 4 }));
      right.push(T(x1 + mw / 2, top + 6, 'flip it', { z: 20, w: 800, f: '#3A2A10' }));
      kids.push(s('g', { 'data-choice': `flip:${turned ? 0 : 1}`, role: 'button', tabindex: '0', 'aria-label': turned ? 'Turn the right magnet back the other way' : 'Turn the right magnet over', style: 'cursor:pointer' }, right));
      // what the child reads: which poles are facing on the wall, what will happen in one panel
      kids.push(T(24, 40, pull ? 'Unlike poles' : 'Like poles', { z: 27, w: 800, a: 'start' }));
      kids.push(T(24, 71, pull ? 'N faces S' : 'N faces N', { z: 21, w: 600, a: 'start', f: '#6d5c8c' }));
      kids.push(R(352, 14, 228, 96, '#EBD9BC', { w: 0, r: 18 }), R(352, 10, 228, 96, '#FFFFFF', { w: 3, s: '#E6DAC0', r: 18 }));
      kids.push(T(466, 60, pull ? 'attract' : 'repel', { z: 33, w: 800, f: pull ? GOOD : WARN }));
      kids.push(T(466, 90, `the ${pull ? 'pull' : 'push'} is ${force}`, { z: 20, w: 600, f: '#5b4a7a' }));
      const say = pull
        ? `Unlike poles pull together, so the magnets come closer. The pull is ${force} at this distance.`
        : `Like poles push apart, so the magnets move away. The push is ${force} at this distance.`;
      return { kids, say };
    },
  },
  timeline: {
    subject: 'social', about: 'A timeline you scrub through BCE and CE, with the lesson\'s own dated events marked. For history, chronology, BCE and CE. Param events is a list of {"year": number (negative for BCE), "label": short text} taken from the facts. Sliders span from just before the first event to just after the last.',
    params: { events: [] }, dynamicSliders: (p) => { const y = (p.events || []).map((e) => e.year); const lo = Math.min(...y), hi = Math.max(...y), pad = Math.max(50, Math.round((hi - lo) / 10)); // Start on the first event, not before it: opening on an empty timeline tells a child "No event yet" at the one
      // moment it is meant to interest them. Scrubbing back is still possible.
      return [['y', words('moveThroughTime'), lo - pad, hi + pad, Math.max(1, Math.round((hi - lo) / 100)), Math.min(...y)]]; },
    // The badge beside the track is a date a child can read. The raw slider value of a BCE card is -5500, which is
    // not a year anyone writes; `year()` turns it into 5500 ई.पू.
    sliderValue: (v, key) => (key === 'y' ? year(Math.round(v.y)) : ''),
    // This card prints its own readout (the year and the stop reached), so the sentence under it is for the screen
    // reader only: printing both put the same two lines on the screen twice, 30 pixels apart.
    cardReadout: true,
    draw(v, p, t, sl) {
      sl = sl && sl.length ? sl : (this.dynamicSliders ? this.dynamicSliders(p) : []);
      const [, , lo, hi] = sl[0];
      const events = (p.events || []).slice().sort((a, b) => a.year - b.year);
      if (!events.length) return { kids: [R(0, 0, W, H, '#FFFDF6', { w: 0 }), T(300, 152, words('noEventYet'), { z: 20, f: '#8A7754' })], say: words('noEventYet') };
      const reached = events.filter((e) => e.year <= v.y), last = reached[reached.length - 1], ahead = events.length - reached.length;
      // A road, not a ruler. The journey is the picture: the road runs off both edges of the card because time does
      // not stop at the last event, and a dated stone stands at each event, painted once the child has walked past it
      // and left as a pale dashed outline while it is still ahead. That contrast is the answer to "the readout called
      // the birth the newest event": what is behind is painted, what is ahead is visibly not yet.
      const AX0 = 46, AX1 = 554, ROAD = 198, LINE = 224, FOOT = 196, stoneH = 50;
      const X = (y) => AX0 + ((y - lo) / Math.max(1, hi - lo)) * (AX1 - AX0);
      // Stones are the same size on every card, sized to the count, so a row of seven is as tidy as a row of two.
      const stoneW = Math.max(56, Math.min(98, (AX1 - AX0) / events.length - 8));
      // Two events a few years apart would draw one stone on top of the other and hide a year, so the row is
      // pushed apart into even slots (order kept, so no stone changes side) and each moved stone takes a thin
      // dashed tie down to the exact place its year sits on the road. Closeness still reads: the ties splay.
      const place = events.map((e) => ({ e, x: X(e.year) }));
      const pitch = stoneW + 7;
      let run = AX0 - 6;
      for (const q of place) { q.x = Math.max(q.x, run); run = q.x + pitch; }
      const over = run - pitch - (AX1 + 6);
      if (over > 0) { for (const q of place) q.x -= over; run = AX0 - 6; for (const q of place) { q.x = Math.max(q.x, run); run = q.x + pitch; } }
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'tl-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFEBCC' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF6' })]),
        s('linearGradient', { id: 'tl-sand', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F7E6C2' }), s('stop', { offset: '100%', 'stop-color': '#EFD8AC' })]),
        s('linearGradient', { id: 'tl-fore', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#8FBC66' }), s('stop', { offset: '100%', 'stop-color': '#74A451' })]),
        s('radialGradient', { id: 'tl-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.5' }), s('stop', { offset: '70%', 'stop-color': '#FFD451', 'stop-opacity': '0.2' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
      ])];
      // back to front: a warm sky, two hills, the road, the grass the child stands in
      kids.push(R(0, 0, W, 188, 'url(#tl-sky)', { w: 0 }));
      kids.push(s('circle', { cx: 534, cy: 58, r: 46, fill: 'url(#tl-sun)' }));
      kids.push(s('circle', { cx: 534, cy: 58, r: 19, fill: '#FFD04A' }));
      kids.push(s('circle', { cx: 534, cy: 58, r: 19, fill: 'none', stroke: '#F7B733', 'stroke-width': 2.2 }));
      kids.push(s('g', { opacity: '0.8' }, [s('ellipse', { cx: 418, cy: 34, rx: 30, ry: 11, fill: '#FFFDF6' }), s('ellipse', { cx: 440, cy: 28, rx: 20, ry: 10, fill: '#FFFDF6' })]));
      kids.push(s('path', { d: 'M 0 164 Q 112 126 236 152 T 462 148 Q 546 144 600 158 L 600 300 L 0 300 Z', fill: '#CBE3B4' }));
      kids.push(s('path', { d: 'M 0 182 Q 150 152 300 176 T 600 172 L 600 300 L 0 300 Z', fill: '#A9CD8B' }));
      kids.push(R(0, ROAD, W, 60, 'url(#tl-sand)', { w: 0 }));
      kids.push(R(0, ROAD, W, 5, 'rgba(122,88,32,0.12)', { w: 0 }));
      kids.push(L(0, LINE, W, LINE, '#FFFCF1', 5, { 'stroke-dasharray': '26 20' }));
      kids.push(s('path', { d: 'M 0 254 Q 130 244 280 250 T 600 246 L 600 300 L 0 300 Z', fill: 'url(#tl-fore)' }));
      for (const [gx, gh] of [[34, 12], [104, 9], [176, 13], [268, 10], [352, 12], [436, 9], [504, 12], [566, 10]]) {
        kids.push(s('path', { d: `M ${gx} 300 q -2 ${-gh * 0.6} -5 ${-gh} M ${gx} 300 q 1 ${-gh * 0.7} 4 ${-gh * 1.1} M ${gx} 300 q -7 ${-gh * 0.4} -10 ${-gh * 0.5}`, fill: 'none', stroke: '#5F8B3C', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.7 }));
      }
      // two flowers and a couple of pebbles in the foreground: the grass the child is standing in, not a green band
      for (const [fx, fy, fc] of [[148, 278, '#FFF3C9'], [292, 289, '#FFD7C2'], [470, 280, '#FFF3C9']]) {
        kids.push(L(fx, fy + 8, fx, fy, '#5F8B3C', 2.2));
        for (let k = 0; k < 5; k++) kids.push(CIRC(fx + Math.cos((k / 5) * 6.28) * 4.6, fy + Math.sin((k / 5) * 6.28) * 4.6, 2.8, fc, { w: 1, s: '#E9A23B' }));
        kids.push(CIRC(fx, fy, 2.2, '#F2B33D', { w: 0 }));
      }
      for (const [rx, ry, rr] of [[392, 296, 4], [404, 297, 3], [356, 296, 3.4]]) {
        kids.push(s('ellipse', { cx: rx, cy: ry, rx: rr + 1.2, ry: rr, fill: '#DCD2BC', stroke: '#B5A98C', 'stroke-width': 1.2 }));
      }
      // the event stones, standing along the far verge of the road
      place.forEach(({ e, x: sx }) => {
        const cx = sx, w = stoneW, x = cx - w / 2, top = FOOT - stoneH, seen = e.year <= v.y, bc = e.year < 0;
        // A stone pushed aside for room takes a hairline tie back to the exact year it stands for, ending in a small
        // dot on the road, so the row can breathe without the years drifting off the scale.
        if (Math.abs(sx - X(e.year)) > 2) {
          kids.push(L(sx, FOOT + 3, X(e.year), LINE, 'rgba(122,92,42,0.34)', 1.5, { 'stroke-dasharray': '2 4' }));
          kids.push(CIRC(X(e.year), LINE, 2.6, seen ? '#C9A96F' : '#BDB49E', { w: 0 }));
        }
        // a milestone, not a label box: a slab with a rounded top standing on a plinth sunk in the verge, a darker
        // side face so it has thickness, the year cut into a chiselled panel, and a shadow pooling at its foot
        const face = seen ? '#F4DDB6' : '#E9E3D4', edge = seen ? '#7A4C21' : '#9C8F74';
        const slab = `M ${x + 1} ${FOOT - 10} L ${x + 1} ${top + 9} L ${x + 9} ${top} L ${x + w - 9} ${top} L ${x + w - 1} ${top + 9} L ${x + w - 1} ${FOOT - 10} Z`;
        kids.push(s('ellipse', { cx, cy: FOOT + 1, rx: w * 0.48, ry: 4.6, fill: 'rgba(84,60,18,0.16)' }));
        // a tuft either side of the plinth: the stone stands in the verge, it is not floating over it
        for (const tx of [x - 7, x + w + 7]) {
          kids.push(s('path', { d: `M ${tx} ${FOOT} q -2 -5 -4 -8 M ${tx} ${FOOT} q 1 -5 3 -8`, fill: 'none', stroke: '#5F8B3C', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.85 }));
        }
        kids.push(R(x - 4, FOOT - 12, w + 8, 12, seen ? '#D8BE92' : '#D5CCB8', { w: 2.2, s: edge, r: 4 }));
        kids.push(s('path', { d: slab, fill: face, stroke: edge, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
        // the shaded right-hand face: a strip inside the slab's right edge, so the stone reads as solid
        kids.push(s('path', { d: `M ${x + w - 13} ${top + 6} L ${x + w - 13} ${FOOT - 10} L ${x + w - 3} ${FOOT - 10} L ${x + w - 3} ${top + 14} Z`, fill: seen ? 'rgba(120,80,24,0.10)' : 'rgba(120,112,96,0.10)', stroke: 'none' }));
        if (seen) kids.push(R(x + 5, top + 6, w - 16, 4, '#FDF5E4', { w: 0, r: 2, x: { opacity: 0.85 } }));
        kids.push(T(cx - 2, bc ? top + 25 : top + 32, String(Math.abs(e.year)), { z: 20, w: 700, f: seen ? '#4A3113' : '#5C5546' }));
        if (bc) kids.push(T(cx - 2, top + 40, words('bce'), { z: 15, w: 600, f: seen ? '#6B4A1E' : '#6E6754' }));
        // a flag planted on every stop the child has already passed: the state reads as shape, not as colour alone
        if (seen) {
          const fd = cx > 520 ? -1 : 1;
          kids.push(L(cx - 2, top, cx - 2, top - 13, '#4A3113', 2.4));
          kids.push(s('path', { d: `M ${cx - 2} ${top - 13} L ${cx - 2 + fd * 16} ${top - 8.5} L ${cx - 2} ${top - 4} Z`, fill: INK, stroke: '#FFFDF6', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
        }
      });
      // The child's place on the road: the one thing that moves. A pin with its point on the centre line, the mark
      // every map uses for "you are here", so it is never mistaken for one of the numbered stones.
      const px = X(v.y);
      // the needle under it runs the height of the road, so the pin is read as a cursor on the road between two
      // stones, not as a label attached to the stone it happens to sit near
      kids.push(L(px, ROAD + 2, px, 251, 'rgba(90,60,20,0.20)', 1.6));
      kids.push(s('circle', { cx: px, cy: LINE - 18, r: 22, fill: C.o, opacity: '0.14' }));
      kids.push(s('path', { d: `M ${px} ${LINE + 1} L ${px - 8.5} ${LINE - 13} L ${px + 8.5} ${LINE - 13} Z`, fill: C.o, stroke: '#A8481A', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('circle', { cx: px, cy: LINE - 18, r: 9, fill: C.o, stroke: '#FFFDF6', 'stroke-width': 3.2 }));
      kids.push(CIRC(px, LINE - 18, 3.2, '#FFFDF6', { w: 0 }));
      // One readout: the year the child is standing at, and the stop that year has reached. The label is what
      // settles "which stone is this" when the pin sits between two of them, so it belongs on the card too.
      kids.push(T(24, 66, year(v.y), { a: 'start', z: 40, w: 800 }));
      // Two lines, broken near the middle rather than as full as possible, so a label does not end on one orphan
      // word. Words only: no break can land inside a Devanagari cluster.
      // Between two stops the caption says which stop it is about, or a child reads "1688" above a sentence about
      // 1668 and takes the two for the same year.
      const cap = last ? (Math.round(v.y) === last.year ? String(last.label) : `${year(last.year)}: ${last.label}`) : words('noEventYet');
      const lines = last ? (() => {
        const all = cap.split(/\s+/).filter(Boolean), full = all.join(' ');
        if (full.length <= 44) return [full];
        let best = null;
        for (let k = 1; k < all.length; k++) {
          const a = all.slice(0, k).join(' '), b = all.slice(k).join(' ');
          if (a.length > 44 || b.length > 44) continue;
          const score = Math.abs(a.length - b.length);
          if (!best || score < best.score) best = { a, b, score };
        }
        if (best) return [best.a, best.b];
        const cut = full.slice(0, 44).replace(/\s+\S*$/, '');
        const rest = full.slice(cut.length).trim();
        return [cut, rest.length > 44 ? `${rest.slice(0, 41).replace(/\s+\S*$/, '')}…` : rest];
      })() : [words('noEventYet')];
      lines.forEach((ln, i) => kids.push(T(24, 92 + i * 22, ln, { a: 'start', z: 21, w: 700, f: last ? INK : '#8A7754' })));
      // 'ई.' already ends in a full stop, so the sentences are joined by the i18n glue, not by a bare dot
      const at = year(v.y);
      const say = !last
        ? words('beforeFirst', { year: at, first: year(events[0].year) })
        : `${Math.round(v.y) === last.year ? words('atStopHere', { year: at, label: last.label }) : words('atStop', { year: at, label: last.label, when: year(last.year) })} ${ahead ? (ahead === 1 ? words('aheadOne') : words('aheadMany', { n: ahead })) : words('lastStop')}`;
      return { kids, say };
    },
  },
  timezone: {
    subject: 'social', about: 'A clock tower standing on the curved surface of the Earth, with the Sun overhead at the meridian where it is noon: local time runs one hour ahead for every 15 degrees east and behind to the west. For longitude, time zones, standard time, the Prime Meridian and the Earth turning.',
    sliders: [['lon', 'Longitude', -180, 180, 15, 0], ['gmt', 'Time at Greenwich', 0, 23, 1, 12]],
    // What the control has chosen, in words a child can read: "-30" is not a place, "30° W" is.
    sliderValue: (v, key) => (key === 'lon' ? lonPlace(v.lon) : tzClock(v.gmt).short),
    // The time is read off the clock on the card, so printing the same two facts again as a paragraph
    // under it only pushed Next off a 390 phone.
    cardReadout: true,
    draw(v) {
      const lon = Math.max(-180, Math.min(180, Math.round(v.lon)));
      const gmt = ((Math.round(v.gmt) % 24) + 24) % 24;
      const hr = (((gmt + lon / 15) % 24) + 24) % 24;
      const at = (d) => 60 + (d + 180) * (4 / 3);                                  // the whole circle of longitudes, left to right
      const land = (x) => 1465 - Math.sqrt(1300 * 1300 - (x - 300) * (x - 300));    // the Earth's surface: a ball so big it reads as a slow curve
      const sunX = at(-15 * (gmt - 12));                                           // the Sun stands over the meridian where it is noon
      const px = at(lon), py = land(px), cy = py - 52, r = 42;                     // the clock, standing where the child has chosen
      const local = tzClock(hr), greenwich = tzClock(gmt), hourA = rad((hr % 12) * 30);
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'tz-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#8FC3EE' }), s('stop', { offset: '62%', 'stop-color': '#D3E9FB' }), s('stop', { offset: '100%', 'stop-color': '#FFF4DC' })]),
        s('linearGradient', { id: 'tz-land', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#B7DA9C' }), s('stop', { offset: '100%', 'stop-color': '#7FA95E' })]),
        s('linearGradient', { id: 'tz-haze', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF9EC', 'stop-opacity': '0.9' }), s('stop', { offset: '100%', 'stop-color': '#FFF9EC', 'stop-opacity': '0' })]),
        s('radialGradient', { id: 'tz-glow' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.55' }), s('stop', { offset: '60%', 'stop-color': '#FFD451', 'stop-opacity': '0.18' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
      ]), R(0, 0, W, H, '#FFFDF6', { w: 0 })];
      // ---- the sky, a pair of clouds for depth, and the Sun standing over the meridian that has noon
      kids.push(R(0, 0, W, 208, 'url(#tz-sky)', { w: 0 }));
      for (const [cx, cy, cs] of [[148, 62, 1], [468, 50, 0.82]]) {
        kids.push(s('g', { opacity: '0.82' }, [
          s('ellipse', { cx, cy, rx: 30 * cs, ry: 9 * cs, fill: '#FFFFFF' }),
          s('ellipse', { cx: cx - 15 * cs, cy: cy - 5 * cs, rx: 16 * cs, ry: 8 * cs, fill: '#FFFFFF' }),
          s('ellipse', { cx: cx + 13 * cs, cy: cy - 6 * cs, rx: 19 * cs, ry: 9 * cs, fill: '#FFFFFF' }),
        ]));
      }
      kids.push(CIRC(sunX, 26, 46, 'url(#tz-glow)', { w: 0 }));
      for (let k = 0; k < 8; k++) {
        const a = rad(k * 45 + 22), r0 = 21, r1 = 28;
        kids.push(L(sunX + Math.cos(a) * r0, 26 - Math.sin(a) * r0, sunX + Math.cos(a) * r1, 26 - Math.sin(a) * r1, '#F0A93B', 2.6));
      }
      kids.push(CIRC(sunX, 26, 15, '#FFC94D', { w: 0 }));
      kids.push(CIRC(sunX, 26, 15, 'none', { s: '#F0A93B', w: 2.2 }));
      // ---- the Earth's surface, and the warm light the Sun lays on it
      kids.push(s('path', { d: 'M 0 200.1 A 1300 1300 0 0 1 600 200.1 L 600 300 L 0 300 Z', fill: 'url(#tz-land)' }));
      kids.push(...clipTo('tz-lit', 0, 150, 600, 150, [
        s('ellipse', { cx: sunX, cy: land(sunX) + 30, rx: 140, ry: 46, fill: 'rgba(255,201,77,0.34)' }),
        s('ellipse', { cx: sunX, cy: land(sunX) + 8, rx: 86, ry: 20, fill: 'rgba(255,201,77,0.32)' }),
      ]));
      kids.push(R(0, 150, W, 44, 'url(#tz-haze)', { w: 0 }));
      kids.push(s('path', { d: 'M 0 200.1 A 1300 1300 0 0 1 600 200.1', fill: 'none', stroke: '#557B3A', 'stroke-width': 3 }));
      // the shoulder of the hill, so the land reads as ground rather than a filled shape
      kids.push(s('path', { d: 'M 0 200.1 A 1300 1300 0 0 1 600 200.1 L 600 214 A 1300 1300 0 0 0 0 214 Z', fill: 'rgba(63,94,42,0.15)' }));
      // two small trees and a scatter of tufts: scale, and something for the eye to catch at the foot of the clock
      for (const [tx, ts] of [[104, 1], [498, 0.82]]) {
        const ty = land(tx);
        kids.push(L(tx, ty, tx, ty - 13 * ts, '#7A5A32', 3.2 * ts));
        kids.push(CIRC(tx, ty - 19 * ts, 9 * ts, '#6E9B4E', { w: 1.4 * ts, s: '#557B3A' }));
        kids.push(CIRC(tx - 5.5 * ts, ty - 14 * ts, 6.5 * ts, '#7FA95E', { w: 1.2 * ts, s: '#557B3A' }));
      }
      // three contour lines under the horizon: rolling land, and the strongest depth cue a flat fill can carry
      for (const k of [16, 34, 58]) kids.push(s('path', { d: `M 0 ${200.1 + k} A 1300 1300 0 0 1 600 ${200.1 + k}`, fill: 'none', stroke: 'rgba(63,94,42,0.13)', 'stroke-width': 2.4 }));
      for (const tx of [172, 232, 372, 436, 552]) {
        const ty = land(tx);
        kids.push(L(tx - 5, ty + 9, tx - 2, ty + 4, 'rgba(63,94,42,0.5)', 1.8), L(tx, ty + 10, tx, ty + 3, 'rgba(63,94,42,0.5)', 1.8), L(tx + 5, ty + 9, tx + 2, ty + 4, 'rgba(63,94,42,0.5)', 1.8));
      }
      // ---- a meridian every 30 degrees, so the clock has a world under it to stand on
      for (let d = -180; d <= 180; d += 30) {
        const x = at(d), deep = d === 0;
        kids.push(L(x, land(x) + 3, x, land(x) + 3 + (deep ? 15 : 8), deep ? '#3F5E2A' : 'rgba(63,94,42,0.55)', deep ? 3 : 1.9));
      }
      kids.push(CIRC(300, land(300) + 1, 5.5, '#FFC94D', { w: 2.2, s: '#B98A17' }));
      kids.push(T(318, land(300) + 30, '0°', { z: 18, w: 700, f: '#3F5E2A', a: 'start' }));
      // ---- the clock: its hands are the reading, one hour per 30 degrees of the dial
      kids.push(s('ellipse', { cx: px + (px >= sunX ? 34 : -34), cy: py + 4, rx: 30, ry: 5.5, fill: 'rgba(70,50,20,0.16)' }));
      kids.push(R(px - 20, py - 8, 40, 9, '#8A7A5A', { w: 0, r: 4 }));
      kids.push(R(px - 7, cy + 36, 14, 20, '#FFF7E8', { w: 2.4, s: '#8A7A5A' }));
      kids.push(CIRC(px, cy, r + 3.5, '#F3E7CE', { w: 2.4, s: '#8A7A5A' }));
      kids.push(CIRC(px, cy, r, '#FFFDF6', { w: 2.4, s: '#8A7A5A' }));
      for (let k = 0; k < 12; k++) {
        const a = rad(k * 30), r0 = r - 6.5, r1 = r - 2.6;
        kids.push(L(px + Math.sin(a) * r0, cy - Math.cos(a) * r0, px + Math.sin(a) * r1, cy - Math.cos(a) * r1, 'rgba(42,26,74,0.5)', k % 3 === 0 ? 2.4 : 1.5));
      }
      kids.push(L(px, cy, px + Math.sin(hourA) * (r * 0.5), cy - Math.cos(hourA) * (r * 0.5), INK, 5.6));
      kids.push(L(px, cy, px, cy - (r * 0.74), INK, 3));
      kids.push(CIRC(px, cy, 3.4, INK, { w: 0 }));
      // ---- the read-out on the ground, in the type a child reads from across the room
      kids.push(T(300, 250, local.long, { z: 44, f: '#2F2440' }));
      kids.push(T(300, 283, lon === 0 ? 'on the line through Greenwich' : `Greenwich: ${greenwich.long}`, { z: 19, w: 600, f: 'rgba(42,26,74,0.82)' }));
      const say = lon === 0
        ? `On the line through Greenwich it is ${local.long}, and it is ${greenwich.long} at Greenwich too. The Sun stands over this line at noon.`
        : `At ${Math.abs(lon)} degrees ${lon < 0 ? 'West' : 'East'} it is ${local.long}, when Greenwich is ${greenwich.long}. Each 15 degrees is one hour, and the Sun stands over the line where it is noon.`;
      return { kids, say };
    },
  },
  latlong: {
    subject: 'social', about: 'A world map with the grid of latitude and longitude on it: the Equator and the Prime Meridian are drawn and named, and a marker moves over the map with the place\'s own parallel and meridian drawn through it, so a child reads a coordinate off the chart and sees the two clues crossing. The spoken line also names the heat zone. For maps, latitude and longitude, hemispheres, coordinates.',
    sliders: [['lat', 'Latitude', -90, 90, 5, 20], ['lon', 'Longitude', -180, 180, 5, 80]],
    // A coordinate is something a child can say out loud: "20° S", never "-20".
    sliderValue: (v, key) => (key === 'lat' ? latPlace(v.lat) : lonPlace(v.lon)),
    // The coordinate and its plain-words reading are printed on the card, so a paragraph under it would say
    // the same thing twice and push Next off the phone.
    cardReadout: true,
    draw(v) {
      const lat = Math.max(-90, Math.min(90, Math.round(v.lat)));
      const lon = Math.max(-180, Math.min(180, Math.round(v.lon)));
      const cardLat = lat === 0 ? '0°' : `${Math.abs(lat)}° ${lat > 0 ? 'N' : 'S'}`;
      const cardLon = lon === 0 ? '0°' : `${Math.abs(lon)}° ${lon > 0 ? 'E' : 'W'}`;
      const north = lat === 0 ? 'on the Equator' : `${lat > 0 ? 'north' : 'south'} of the Equator`;
      const east = lon === 0 ? 'on the Greenwich meridian' : `${lon > 0 ? 'east' : 'west'} of Greenwich`;
      // The sheet is a world map, 2 parts wide to 1 tall, the way a map of the whole Earth is drawn.
      const X0 = 70, Y0 = 68, MW = 460, MH = 214;
      const PX = (d) => X0 + ((d + 180) / 360) * MW;
      const PY = (d) => Y0 + ((90 - d) / 180) * MH;
      // Rings arrive as flat runs of longitude, latitude; the map turns them into polygons.
      const ringPath = (a) => {
        let d = '';
        for (let i = 0; i < a.length; i += 2) d += `${i ? ' L ' : 'M '}${num(PX(a[i]), 1)} ${num(PY(a[i + 1]), 1)}`;
        return `${d} Z`;
      };
      const poly = (a, fill, stroke, w = 1.6) => s('path', {
        d: ringPath(a), fill, stroke, 'stroke-width': w, 'stroke-linejoin': 'round',
      });
      // Land at the poles is ice: a ring that never leaves the top or bottom band is drawn white.
      const isIce = (a) => {
        let hi = -90, lo = 90;
        for (let i = 1; i < a.length; i += 2) { if (a[i] > hi) hi = a[i]; if (a[i] < lo) lo = a[i]; }
        return hi <= -58 || lo >= 59;
      };
      const kids = [R(0, 0, W, H, '#FFFDF6', { w: 0 }), s('defs', {}, [
        s('linearGradient', { id: 'll-sea', x1: '0', y1: '0', x2: '0', y2: '1' }, [
          s('stop', { offset: '0%', 'stop-color': '#DCEFFC' }),
          s('stop', { offset: '55%', 'stop-color': '#BEE0F6' }),
          s('stop', { offset: '100%', 'stop-color': '#A6D0EF' }),
        ]),
        s('clipPath', { id: 'll-map' }, [s('rect', { x: X0, y: Y0, width: MW, height: MH, rx: 10 })]),
      ])];
      // The atlas sheet sits on the card, so it has an edge and a shadow under it.
      kids.push(R(X0, Y0 + 4, MW, MH, 'rgba(42,26,74,0.13)', { w: 0, r: 10 }));
      kids.push(R(X0, Y0, MW, MH, 'url(#ll-sea)', { w: 2.6, s: INK, r: 10 }));
      const inside = [];
      // Land casts a soft shadow onto the sea: the one depth cue a flat map can carry, and it stops the
      // continents reading as coloured patches painted into the water.
      inside.push(s('g', { transform: 'translate(1.5 3)' },
        WORLD_LAND.map((a) => poly(a, 'rgba(34,52,26,0.20)', 'none', 0))));
      for (const a of WORLD_LAND) {
        inside.push(isIce(a) ? poly(a, '#F3F9EE', '#BCD2A9') : poly(a, '#A9CD8B', '#6E9448'));
      }
      // The grid: every 30 degrees, faint, so the two lines this lesson is about can carry the colour.
      for (let d = -150; d <= 150; d += 30) inside.push(L(PX(d), Y0, PX(d), Y0 + MH, 'rgba(42,26,74,0.15)', 1));
      for (let d = -60; d <= 60; d += 30) inside.push(L(X0, PY(d), X0 + MW, PY(d), 'rgba(42,26,74,0.15)', 1));
      inside.push(L(X0, PY(0), X0 + MW, PY(0), '#F0A93B', 3.6));                            // the Equator
      inside.push(L(PX(0), Y0, PX(0), Y0 + MH, '#E8853A', 3));                              // the Prime Meridian
      // The place's own two lines: a coordinate is two clues crossing, and a child can only see that if the
      // clues are drawn. Dashed and quiet, so the Equator and the Prime Meridian stay the reference lines.
      const guide = { 'stroke-dasharray': '6 6', 'stroke-width': 1.8 };
      if (lat !== 0) inside.push(L(X0, PY(lat), X0 + MW, PY(lat), 'rgba(42,26,74,0.38)', 1.8, guide));
      if (lon !== 0) inside.push(L(PX(lon), Y0, PX(lon), Y0 + MH, 'rgba(42,26,74,0.38)', 1.8, guide));
      kids.push(s('g', { 'clip-path': 'url(#ll-map)' }, inside));
      // A label in the print style: a cream halo, not a box, so words over Alaska or Brazil still read
      // without covering the map.
      const tag = (x, y, str, colour, size, anchor = 'start') => s('text', {
        x, y, 'text-anchor': anchor, 'font-size': size, 'font-weight': 700, fill: colour,
        'font-family': 'Nunito, sans-serif', stroke: '#FFFDF6', 'stroke-width': 5,
        'stroke-linejoin': 'round', 'paint-order': 'stroke',
      }, str);
      // The marker's own coordinate, read off the edge of the map the way it is read off a chart. Near an
      // edge the label turns to face inwards instead of hanging over the frame.
      const lonTagX = PX(lon) < X0 + 34 ? X0 + 8 : PX(lon) > X0 + MW - 34 ? X0 + MW - 8 : PX(lon);
      kids.push(tag(lonTagX, Y0 + MH - 7, cardLon, INK, 15, lonTagX === PX(lon) ? 'middle' : lonTagX < PX(lon) ? 'start' : 'end'));
      kids.push(tag(X0 + MW - 8, Math.max(PY(lat) - 6, Y0 + 15), cardLat, INK, 15, 'end'));
      // The two lines this lesson is about are the only ones that carry colour, and each is named where
      // there is empty sea under the words.
      kids.push(tag(X0 + 10, PY(0) - 7, 'Equator', '#B0740A', 17));
      // The meridian is named on the empty ice at its head, where nothing sits under the words.
      kids.push(tag(PX(0), Y0 + 27, 'Prime Meridian', '#B85F14', 17, 'middle'));
      // The marker: a pin head that reads on sea, land and on the amber Equator alike. At the poles the map
      // itself ends, so the pin is eased just inside the sheet rather than losing half its circle to the
      // frame; it still sits on the edge it is reading.
      const mx = Math.min(Math.max(PX(lon), X0 + 8), X0 + MW - 8);
      const my = Math.min(Math.max(PY(lat), Y0 + 8), Y0 + MH - 8);
      kids.push(s('g', { 'clip-path': 'url(#ll-map)' }, [
        s('ellipse', { cx: mx, cy: my + 12, rx: 10.5, ry: 3.8, fill: 'rgba(42,26,74,0.22)' }),
        CIRC(mx, my, 11, '#FFFDF6', { w: 2.6, s: INK }),
        CIRC(mx, my, 5.2, INK, { w: 0 }),
        CIRC(mx - 2.2, my - 2.4, 1.6, 'rgba(255,255,255,0.85)', { w: 0 }),
      ]));
      // The reading: the coordinate in the size a child reads from a phone, and under it the same thing in
      // the words of the lesson, so "20° S" is a place and not a number.
      kids.push(s('text', { x: X0, y: 42, 'text-anchor': 'start', 'font-size': 32, 'font-weight': 700, fill: INK, 'font-family': 'Fredoka, sans-serif' }, `${cardLat}, ${cardLon}`));
      kids.push(s('text', { x: X0, y: 60, 'text-anchor': 'start', 'font-size': 16, 'font-weight': 600, fill: '#5b5670', 'font-family': 'Nunito, sans-serif' }, `${north}, ${east}`));
      const a = Math.abs(lat), zone = a <= 23.5 ? 'Torrid (hot) Zone' : a <= 66.5 ? 'Temperate Zone' : 'Frigid (cold) Zone';
      return { kids, say: `${lat === 0 ? 'On the Equator' : `${a} degrees ${lat > 0 ? 'north' : 'south'}`}, ${lon === 0 ? 'on the Greenwich meridian' : `${Math.abs(lon)} degrees ${lon > 0 ? 'east' : 'west'} of Greenwich`}: the ${zone}.` };
    },
  },
  mapscale: {
    subject: 'social', about: 'A ruler on a map where the scale sets how many kilometres each centimetre stands for. For maps, scale, distance.',
    sliders: [['cm', 'Distance on the map (cm)', 1, 10, 1, 3], ['km', 'Scale: 1 cm stands for (km)', 5, 100, 5, 50]],
    draw(v) {
      const kids = [R(30, 40, 540, 170, '#e9f5db', { w: 3 }), CIRC(70, 125, 10, C.o), CIRC(70 + v.cm * 48, 125, 10, C.b), L(70, 125, 70 + v.cm * 48, 125, INK, 3, { 'stroke-dasharray': '6 5' })];
      for (let c = 0; c <= 10; c++) { kids.push(L(70 + c * 48, 225, 70 + c * 48, c % 5 === 0 ? 250 : 240, INK, 2)); kids.push(T(70 + c * 48, 274, c, { z: 16 })); }
      return { kids, say: `${v.cm} cm x ${v.km} km = ${v.cm * v.km} km on the ground.` };
    },
  },
  symmetry: {
    subject: 'maths', about: 'A regular polygon with its lines of symmetry drawn; a regular shape has as many lines as sides. For lines of symmetry.',
    sliders: [['n', 'Number of sides', 3, 8, 1, 4]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'n' ? `${v.n} sides` : String(v[key])),
    draw(v) {
      const cx = 300, cy = 150, r = 115, pt = (i) => [cx + r * Math.sin((2 * Math.PI * i) / v.n), cy - r * Math.cos((2 * Math.PI * i) / v.n)], pts = [...Array(v.n).keys()].map(pt), kids = [];
      kids.push(s('polygon', { points: pts.map((q) => q.join(',')).join(' '), fill: C.sky, stroke: INK, 'stroke-width': 4 }));
      for (let i = 0; i < v.n; i++) { const a = (Math.PI * i) / v.n; kids.push(L(cx + 135 * Math.sin(a), cy - 135 * Math.cos(a), cx - 135 * Math.sin(a), cy + 135 * Math.cos(a), C.o, 2.5, { 'stroke-dasharray': '7 5' })); }
      return { kids, say: `A regular shape with ${v.n} sides has ${v.n} lines of symmetry.` };
    },
  },
  rotation: {
    subject: 'maths', about: 'A shape with arms that you rotate; it looks the same at certain angles, which gives its order of rotational symmetry. Param arms is 2, 3, 4, 5 or 6. For rotational symmetry.',
    params: { arms: 3 }, sliders: [['turn', 'Turn the shape (degrees)', 0, 360, 10, 0]],
    draw(v, p) {
      const n = p.arms, cx = 300, cy = 150, kids = [], step = 360 / n, same = Math.abs(v.turn % step) < 1e-6 || Math.abs((v.turn % step) - step) < 1e-6;
      for (let i = 0; i < n; i++) { const a = rad(v.turn + i * step - 90), x = cx + 110 * Math.cos(a), y = cy + 110 * Math.sin(a); kids.push(L(cx, cy, x, y, same ? C.g : C.o, 16), CIRC(x, y, 16, same ? C.g : C.o, { w: 3 })); }
      kids.push(CIRC(cx, cy, 14, INK), s('path', { d: `M 300 12 l -8 14 h 16 z`, fill: INK }));
      return { kids, say: same ? `${v.turn} degrees: it looks exactly as it did at the start. This shape has order ${n}.` : `${v.turn} degrees: it does not match yet. It matches every ${num(step)} degrees.` };
    },
  },
  decimal: {
    steppers: true,
    subject: 'maths', about: 'Place value blocks for ones, tenths and hundredths building a decimal number. For decimals, tenths, hundredths, comparing decimals.',
    sliders: [['o', 'Ones', 0, 3, 1, 1], ['t', 'Tenths', 0, 9, 1, 2], ['h', 'Hundredths', 0, 9, 1, 5]],
    draw(v) {
      const kids = []; let x = 24;
      for (let i = 0; i < v.o; i++) { kids.push(R(x, 40, 100, 100, C.b, { w: 3 })); x += 106; }
      for (let i = 0; i < v.t; i++) { kids.push(R(x, 40, 10, 100, C.g, { w: 1.5 })); x += 13; }
      x += 8; for (let i = 0; i < v.h; i++) { kids.push(R(x + (i % 3) * 13, 40 + Math.floor(i / 3) * 13, 10, 10, C.o, { w: 1.5 })); }
      const val = v.o + v.t / 10 + v.h / 100;
      kids.push(T(300, 215, val.toFixed(2), { z: 46 }));
      return { kids, say: `${v.o} one${v.o === 1 ? '' : 's'}, ${v.t} tenth${v.t === 1 ? '' : 's'} and ${v.h} hundredth${v.h === 1 ? '' : 's'} make ${val.toFixed(2)}.` };
    },
  },
  bargraph: {
    steppers: true,
    subject: 'maths', about: 'A bar graph of three days of a count, whose bars and scale can change. For reading and drawing bar graphs, choosing a scale.',
    sliders: [['a', 'Monday', 0, 100, 10, 40], ['b', 'Tuesday', 0, 100, 10, 70], ['c', 'Wednesday', 0, 100, 10, 20], ['scale', 'Scale: 1 mark stands for', 10, 50, 10, 20]],
    draw(v) {
      // A graph a child can read off the card: every bar carries its own number, the side scale is
      // named in a pill at the top, and dashed lines cut each bar at every scale mark, so "1 mark
      // stands for 20" is something they can count on the bar itself, not just hear.
      const base = 238, h = 1.75, kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      kids.push(T(20, 38, 'How many each day?', { z: 26, a: 'start' }));
      kids.push(R(398, 10, 182, 38, '#fffdf7', { w: 2.5, s: '#6b5c88', r: 19 }));
      kids.push(L(420, 18, 420, 40, INK, 3), L(414, 22, 426, 22, INK, 3), L(414, 36, 426, 36, INK, 3));
      kids.push(T(508, 37, `1 mark = ${v.scale}`, { z: 21 }));
      kids.push(R(84, 54, 496, 184, '#fffdf7', { w: 2.5, s: '#6b5c88', r: 12 }));
      for (let m = 0; m <= 100; m += v.scale) {
        const y = base - m * h;
        kids.push(L(84, y, 580, y, m === 0 ? INK : '#d9d4e8', m === 0 ? 3.5 : 1.5));
        kids.push(T(76, y + 6, m, { a: 'end', z: 18, f: '#443a63' }));
      }
      const top = Math.max(v.a, v.b, v.c);
      [['a', 'Monday', C.o, '#ffe3d9'], ['b', 'Tuesday', C.b, '#dbeafe'], ['c', 'Wednesday', C.g, '#d3f2e6']].forEach(([k, l, c, pale], i) => {
        const x = 130 + i * 150, cx = x + 50, y = base - v[k] * h;
        if (v[k] > 0) {
          kids.push(R(x, y, 100, v[k] * h, c, { w: 3, r: 8 }));
          for (let m = v.scale; m < v[k]; m += v.scale) kids.push(L(x + 4, base - m * h, x + 96, base - m * h, '#fffdf7', 2.5, { 'stroke-dasharray': '7 6' }));
          if (v[k] >= 20) {
            const big = v[k] >= 30;
            kids.push(R(cx - 33, y + (big ? 8 : 3), 66, big ? 34 : 29, '#fffdf7', { w: 2, r: 10 }));
            kids.push(T(cx, y + (big ? 33 : 24), v[k], { z: big ? 26 : 22 }));
          } else kids.push(T(cx, y - 10, v[k], { z: 24 }));
        } else {
          kids.push(T(cx, base - 12, 0, { z: 24 }));
        }
        if (v[k] === top && top > 0) {
          kids.push(CIRC(x + 100, y, 15, '#ffd166', { w: 2.5 }));
          kids.push(s('path', { d: `M ${x + 100} ${y - 9} L ${x + 102.7} ${y - 2.8} L ${x + 109.5} ${y - 2.8} L ${x + 104.3} ${y + 1.8} L ${x + 106.2} ${y + 8.2} L ${x + 100} ${y + 4.2} L ${x + 93.8} ${y + 8.2} L ${x + 95.7} ${y + 1.8} L ${x + 90.5} ${y - 2.8} L ${x + 97.3} ${y - 2.8} Z`, fill: '#fffdf7', stroke: INK, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
        }
        kids.push(R(cx - 65, 250, 130, 34, pale, { w: 2, s: c, r: 17 }));
        kids.push(CIRC(cx - 54, 267, 5, c, { w: 1.5 }));
        kids.push(T(cx + 12, 274, l, { z: 19 }));
      });
      const m = top, day = v.a === m ? 'Monday' : v.b === m ? 'Tuesday' : 'Wednesday';
      return { kids, say: `The tallest bar is ${day} with ${m}. In all: ${v.a + v.b + v.c}. One mark on the side stands for ${v.scale}.` };
    },
  },
  speed: {
    steppers: true,
    subject: 'science', about: 'A race between two cars over the same time; speed is distance divided by time. For speed, slow and fast, uniform motion.',
    sliders: [['a', 'Red car speed (m per second)', 5, 40, 5, 10], ['b', 'Blue car speed (m per second)', 5, 40, 5, 20], ['t', 'Time (seconds)', 1, 10, 1, 5]],
    draw(v) {
      // A race on a real track: the front bumper of each car sits exactly on its distance, so the
      // scale underneath reads where the car has got to, and the readout pills show the sum that
      // put it there (speed x time). Motion streaks grow with speed; the faster car flies a flag.
      const X = (d) => 110 + d * 1.05, da = v.a * v.t, db = v.b * v.t, kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      kids.push(R(0, 0, W, 108, '#dcefff', { w: 0 }));
      kids.push(s('ellipse', { cx: 70, cy: 112, rx: 150, ry: 34, fill: '#cde6b8' }), s('ellipse', { cx: 540, cy: 112, rx: 170, ry: 38, fill: '#b7dc9c' }));
      kids.push(CIRC(562, 34, 20, '#ffd166', { w: 2.5 }));
      kids.push(T(20, 38, 'A race in the same time', { z: 26, a: 'start' }));
      const pill = (x, label, speed, dist, col, edge) => {
        kids.push(R(x, 50, 262, 38, '#fffdf7', { w: 2.5, s: edge, r: 19 }));
        kids.push(CIRC(x + 24, 69, 9, col, { w: 2 }));
        kids.push(T(x + 42, 77, `${label}: ${speed} x ${v.t} = ${dist} m`, { z: 22, a: 'start' }));
      };
      pill(20, 'Red', v.a, da, '#e63946', '#c0392b');
      pill(318, 'Blue', v.b, db, C.b, '#2b6cb0');
      // the track: two lanes, distance lines every 100 m, a chequered finish at 400 m
      kids.push(R(0, 108, W, 136, '#4a4458', { w: 0 }), R(0, 244, W, 14, '#77a259', { w: 0 }));
      kids.push(L(0, 114, W, 114, '#fffdf7', 3), L(0, 238, W, 238, '#fffdf7', 3));
      for (let x = 8; x < W; x += 44) kids.push(L(x, 176, x + 24, 176, '#ffd166', 4));
      for (const d of [0, 100, 200, 300]) kids.push(L(X(d), 108, X(d), 244, d === 0 ? '#fffdf7' : '#6b6480', d === 0 ? 4 : 2, d === 0 ? { 'stroke-dasharray': '10 7' } : {}));
      for (let r = 0; r < 8; r++) for (let c = 0; c < 2; c++) if ((r + c) % 2 === 0) kids.push(R(X(400) + c * 9, 108 + r * 17, 9, 17, '#fffdf7', { w: 0 }));
      const car = (dist, speed, laneY, col, dark, ahead) => {
        const front = X(dist), rear = front - 84;
        for (let i = 0; i < 3; i++) kids.push(L(rear - 8 - speed * 1.1, laneY - 14 + i * 13, rear - 8, laneY - 14 + i * 13, '#b9b3cc', 4));
        kids.push(s('ellipse', { cx: front - 42, cy: laneY + 24, rx: 46, ry: 7, fill: '#37314a' }));
        kids.push(s('path', { d: `M ${rear} ${laneY + 14} L ${rear} ${laneY - 4} Q ${rear} ${laneY - 12} ${rear + 10} ${laneY - 12} L ${rear + 20} ${laneY - 12} L ${rear + 30} ${laneY - 28} Q ${rear + 33} ${laneY - 33} ${rear + 40} ${laneY - 33} L ${rear + 58} ${laneY - 33} Q ${rear + 66} ${laneY - 33} ${rear + 72} ${laneY - 20} L ${front - 4} ${laneY - 12} Q ${front} ${laneY - 10} ${front} ${laneY - 2} L ${front} ${laneY + 14} Z`, fill: col, stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${rear + 34} ${laneY - 14} L ${rear + 41} ${laneY - 29} L ${rear + 56} ${laneY - 29} L ${rear + 64} ${laneY - 14} Z`, fill: '#dcefff', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        kids.push(L(rear + 49, laneY - 29, rear + 49, laneY - 14, INK, 2.5));
        kids.push(R(rear + 4, laneY - 2, 72, 6, '#fffdf7', { w: 0, r: 3 }));
        kids.push(CIRC(front - 7, laneY - 4, 4.5, '#ffd166', { w: 1.5 }));
        for (const wx of [rear + 18, front - 18]) {
          kids.push(CIRC(wx, laneY + 15, 11, '#2a2438', { w: 2.5 }));
          kids.push(CIRC(wx, laneY + 15, 4.5, '#d9d4e8', { w: 1.5 }));
        }
        if (ahead) {
          kids.push(L(rear + 8, laneY - 12, rear + 8, laneY - 40, INK, 3));
          kids.push(s('path', { d: `M ${rear + 8} ${laneY - 40} L ${rear + 30} ${laneY - 33} L ${rear + 8} ${laneY - 26} Z`, fill: '#ffd166', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        }
        kids.push(L(front, laneY + 26, front, 252, dark, 2.5, { 'stroke-dasharray': '4 4' }));
      };
      car(da, v.a, 142, '#e63946', '#c0392b', da > db);
      car(db, v.b, 210, C.b, '#2b6cb0', db > da);
      for (const d of [0, 100, 200, 300, 400]) {
        kids.push(L(X(d), 258, X(d), 268, '#6b5c88', 2.5));
        kids.push(T(X(d), 290, d === 0 ? '0 m (start)' : `${d} m`, { z: 18, f: '#443a63' }));
      }
      return { kids, say: `In ${v.t} second${v.t === 1 ? '' : 's'} red goes ${v.a} x ${v.t} = ${da} m and blue goes ${v.b} x ${v.t} = ${db} m. ${da === db ? 'They are level.' : `${da > db ? 'Red' : 'Blue'} is faster.`}` };
    },
  },
  motiongraph: {
    steppers: true,
    subject: 'science', about: 'A car moving in a straight line with its position-time graph drawn as it goes. The slope of the graph is the speed: a flat line means stopped, a straight climbing line means steady speed, and a bend means the car is speeding up or slowing down. For motion, position-time and velocity-time graphs, uniform and non-uniform motion, acceleration and the kinematic equations.',
    sliders: [['u', 'Starting speed (metres per second)', 0, 12, 2, 6], ['acc', 'Acceleration (metres per second squared)', -2, 2, 1, 1], ['t', 'Time shown (seconds)', 1, 10, 1, 5]],
    draw(v) {
      const u = v.u, acc = v.acc, tf = v.t, pos = (x) => u * x + 0.5 * acc * x * x, now = pos(tf), vNow = u + acc * tf;
      const lo = Math.min(0, Math.floor(now / 50) * 50), hi = Math.max(50, Math.ceil(Math.max(now, 0) / 50) * 50);
      const X = (x) => 64 + x * 47, Y = (m) => 268 - ((m - lo) / (hi - lo)) * 220, kids = [];
      for (let x = 0; x <= 10; x++) kids.push(L(X(x), Y(hi), X(x), Y(lo), x === 0 ? '#8a7aa8' : '#ece8f5', 1.5));
      for (let m = Math.ceil(lo / 50) * 50; m <= hi; m += 50) kids.push(L(X(0), Y(m), X(10), Y(m), m === 0 ? '#8a7aa8' : '#ece8f5', 1.5));
      for (let x = 0; x <= 10; x += 2) kids.push(T(X(x), Y(lo) + 20, x, { z: 15, w: 600, f: '#6b5a8a' }));
      for (let m = Math.ceil(lo / 50) * 50; m <= hi; m += 50) kids.push(T(X(0) - 8, Y(m) + 5, m, { z: 15, w: 600, f: '#6b5a8a', a: 'end' }));
      kids.push(T(X(10) - 6, Y(lo) - 14, 'time (s)', { z: 15, f: '#6b5a8a', a: 'end' }), T(X(0) - 44, Y(hi) - 10, 'position (m)', { z: 15, f: '#6b5a8a', a: 'start' }));
      const pts = [];
      for (let x = 0; x <= tf + 1e-9; x += 0.1) pts.push(`${X(x).toFixed(1)},${Y(pos(x)).toFixed(1)}`);
      pts.push(`${X(tf)},${Y(now)}`);
      kids.push(...clipTo('xp-motion', X(0), Y(hi) - 4, X(10) - X(0), Y(lo) - Y(hi) + 8, [s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.p, 'stroke-width': 6, 'stroke-linejoin': 'round' })]));
      kids.push(CIRC(X(tf), Y(now), 8, C.o, { w: 3 }));
      if (tf >= 1) {
        const p0 = pos(tf - 1);
        kids.push(L(X(tf - 1), Y(p0), X(tf), Y(p0), C.g, 3, { 'stroke-dasharray': '6 5' }), L(X(tf), Y(p0), X(tf), Y(now), C.b, 3, { 'stroke-dasharray': '6 5' }));
        kids.push(T(X(tf - 0.5), Y(p0) + (now >= p0 ? 22 : -12), '1 s', { z: 15, f: '#058a68' }), T(X(tf) + 8, Y((p0 + now) / 2), `${num(now - p0)} m`, { z: 15, f: '#3a86ff', a: 'start' }));
      }
      const shape = u === 0 && acc === 0 ? 'The line is flat, so the car is standing still.' : acc === 0 ? 'The line is straight, so the speed is steady.' : acc > 0 ? 'The line bends upward, so the car is speeding up.' : 'The line bends downward, so the car is slowing down.';
      return { kids, say: `After ${tf} second${tf === 1 ? '' : 's'} the car is ${num(now)} m from its start and moving at ${num(vNow)} m/s. ${shape}` };
    },
  },
  shadow: {
    subject: 'science', about: 'A lamp, an object and a screen; moving the object nearer the lamp makes its shadow bigger because light travels in straight lines. For light, shadows.',
    sliders: [['d', 'Distance of the object from the lamp', 10, 45, 5, 25]],
    draw(v) {
      // one scale for the whole bench: the screen face is 420 units from the lamp and the bottle
      // stands 8.75 units per slider step from it, so the magnification is 48/d exactly as the
      // read-out has always said -- but the bottle is 50 units tall, so even at d=10 its shadow
      // (240 units) fits the 262-unit screen instead of being capped by it (defect #573)
      const lx = 60, ly = 150, face = 480, x = lx + v.d * 8.75, hh = 25;
      const ratio = (face - lx) / (x - lx), sh = hh * ratio, top = ly - sh, bot = ly + sh, bench = 276;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'sh-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#232F4D' }), s('stop', { offset: '100%', 'stop-color': '#35486B' })]),
        s('linearGradient', { id: 'sh-beam', x1: '0', y1: '0', x2: '1', y2: '0' }, [s('stop', { offset: '0%', 'stop-color': '#FFE9A8', 'stop-opacity': 0.95 }), s('stop', { offset: '100%', 'stop-color': '#FFE9A8', 'stop-opacity': 0.55 })]),
        s('radialGradient', { id: 'sh-glow' }, [s('stop', { offset: '0%', 'stop-color': '#FFD93D', 'stop-opacity': 0.85 }), s('stop', { offset: '100%', 'stop-color': '#FFD93D', 'stop-opacity': 0 })]),
      ])];
      // the dim room and the bench everything stands on
      kids.push(R(0, 0, W, bench, 'url(#sh-wall)', { w: 0 }), R(0, bench, W, H - bench, '#C99A63', { w: 0 }), R(0, bench, W, 4, '#E4BC85', { w: 0 }));
      // the beam: its edges run from the bulb past the bottle's cap and base to the shadow's
      // top and bottom on the screen, because light travels in straight lines
      kids.push(s('polygon', { points: `${lx},${ly} ${face},${top} ${face},${bot}`, fill: 'url(#sh-beam)' }));
      kids.push(L(lx, ly, face, top, '#FFC94D', 3), L(lx, ly, face, bot, '#FFC94D', 3));
      // the screen: a cream board on the bench, its face the plane the shadow falls on
      kids.push(R(face, 14, 96, bench - 14, '#FFF7E8', { w: 4, s: '#8A6A45', r: 6 }));
      // the shadow itself: the same bottle silhouette, scaled by the magnification, plus the
      // stand pole's shadow running down to the bench
      const bottle = 'M -4 -25 L 4 -25 L 4 -19 L 9 -12 L 9 19 Q 9 25 3 25 L -3 25 Q -9 25 -9 19 L -9 -12 L -4 -19 Z';
      kids.push(R(528 - 2 * ratio, ly + 20 * ratio, 4 * ratio, bench - (ly + 20 * ratio), 'rgba(35,30,60,0.35)', { w: 0 }));
      kids.push(s('g', { transform: `translate(528 ${ly}) scale(${ratio})` }, [s('path', { d: bottle, fill: 'rgba(35,30,60,0.88)' })]));
      // the bottle on its stand, between lamp and screen
      kids.push(L(x, ly + hh, x, bench, '#5B4A7A', 5), s('ellipse', { cx: x, cy: bench, rx: 20, ry: 5, fill: '#5B4A7A' }));
      kids.push(s('g', { transform: `translate(${x} ${ly})` }, [
        s('path', { d: bottle, fill: '#2FA8A0', stroke: INK, 'stroke-width': 2 }),
        R(-4, -25, 8, 7, '#F09046', { w: 1.5 }), R(-9, 0, 18, 14, '#FFF3D6', { w: 0 }), CIRC(0, 7, 4.5, '#F09046', { w: 0 }),
        L(-5, -8, -5, 17, 'rgba(255,255,255,0.55)', 3),
      ]));
      // the lamp: shade, glowing bulb at the beam's point, stand and base
      kids.push(CIRC(lx, ly, 34, 'url(#sh-glow)', { w: 0 }));
      kids.push(L(36, 168, 36, bench, '#3A3358', 6), s('ellipse', { cx: 42, cy: bench, rx: 26, ry: 6, fill: '#3A3358' }));
      kids.push(s('path', { d: 'M 36 168 Q 30 150 36 132', fill: 'none', stroke: '#3A3358', 'stroke-width': 6, 'stroke-linecap': 'round' }));
      kids.push(s('polygon', { points: '30,122 68,136 68,164 30,178', fill: '#F09046', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      kids.push(CIRC(lx, ly, 11, '#FFD93D', { w: 2 }));
      // read-out panel on the wall: the magnification big, what it is measured against beside it
      kids.push(R(182, 16, 204, 58, 'rgba(20,24,48,0.35)', { w: 0, r: 16 }), R(178, 12, 204, 58, '#FFFFFF', { w: 3, s: '#E6DAC0', r: 16 }));
      kids.push(T(232, 55, `${num(ratio, 1)}×`, { z: 42, w: 800, f: '#A8481A' }));
      kids.push(T(326, 36, 'as tall as', { z: 18, w: 700, f: '#5b4a7a' }), T(326, 58, 'the object', { z: 18, w: 700, f: '#5b4a7a' }));
      // names on the bench front, under the thing each one names
      kids.push(T(48, 292, 'lamp', { z: 18, w: 800, f: '#4A3319' }), T(x, 292, 'object', { z: 18, w: 800, f: '#4A3319' }), T(528, 292, 'screen', { z: 18, w: 800, f: '#4A3319' }));
      return { kids, say: `The shadow is ${num(ratio, 1)} times as tall as the object. Nearer the lamp, the shadow grows.` };
    },
  },
  eclipse: {
    subject: 'science', about: 'The Moon going round the Earth with the Sun on one side; lined up between Sun and Earth gives a solar eclipse, behind the Earth gives a lunar eclipse. For eclipses and the Moon.',
    sliders: [['moon', 'Move the Moon round the Earth (degrees)', 0, 360, 15, 90]],
    draw(v) {
      const cx = 400, cy = 150, a = rad(v.moon), mx = cx + 95 * Math.cos(a), my = cy - 95 * Math.sin(a), m = v.moon % 360, solar = m === 180, lunar = m === 0;
      return { kids: [R(0, 0, W, H, '#101437', { w: 0 }), CIRC(40, 150, 46, C.y, { s: C.y }), s('polygon', { points: `${cx},${cy - 32} ${cx},${cy + 32} 590,${cy}`, fill: '#000', opacity: 0.55 }), s('circle', { cx, cy, r: 95, fill: 'none', stroke: '#fff', 'stroke-dasharray': '5 6' }), CIRC(cx, cy, 32, C.b, { s: '#fff' }), CIRC(mx, my, 14, lunar ? '#b5503c' : '#ddd', { s: '#fff' })],
        say: solar ? 'Sun, Moon and Earth in line with the Moon in the middle: a solar eclipse.' : lunar ? 'Sun, Earth and Moon in line with the Earth in the middle: a lunar eclipse.' : 'Not in line, so there is no eclipse here.' };
    },
  },
  moonphase: {
    subject: 'science', about: 'The Moon going round the Earth lit by the Sun, with the shape seen from Earth beside it. Half the Moon is always lit; as the Moon moves round we see more or less of that lit half, so it grows from new Moon to full Moon and shrinks back again. For the phases of the Moon, new Moon, full Moon, waxing and waning, crescent and gibbous, Shukla Paksha, Krishna Paksha, Purnima, Amavasya, the lunar month, calendars and Moon festivals.',
    sliders: [['day', 'Days after the new Moon', 0, 29, 1, 3]],
    draw(v) {
      const day = Math.max(0, Math.min(29, v.day));
      const e = (day / 29.5) * 360;                 // how far the Moon has gone round since the new Moon
      const k = (1 - Math.cos(rad(e))) / 2;         // the part of the face we see that is lit
      const waning = e > 180;
      const cx = 306, cy = 172, orbit = 104, sx = 58, sy = 172;
      const mx = cx - orbit * Math.cos(rad(e));     // at the new Moon the Moon sits between Earth and Sun, on the left
      const my = cy + orbit * Math.sin(rad(e));
      const label = (x, y, str, z, f) => s('text', { x, y, 'text-anchor': 'middle', 'font-size': z, 'font-weight': 800, fill: f, 'font-family': 'sans-serif', stroke: '#12123a', 'stroke-width': 4.5, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, str);
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'mp-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#1B1B4D' }), s('stop', { offset: '100%', 'stop-color': '#0D0D2E' })]),
        s('radialGradient', { id: 'mp-sun', cx: '42%', cy: '40%', r: '75%' }, [s('stop', { offset: '0%', 'stop-color': '#FFF3C4' }), s('stop', { offset: '55%', 'stop-color': '#FFC94D' }), s('stop', { offset: '100%', 'stop-color': '#F39C2C' })]),
        s('radialGradient', { id: 'mp-sunglow', gradientUnits: 'userSpaceOnUse', cx: sx, cy: sy, r: '150' }, [s('stop', { offset: '0%', 'stop-color': '#FFD166', 'stop-opacity': '0.5' }), s('stop', { offset: '100%', 'stop-color': '#FFD166', 'stop-opacity': '0' })]),
        s('radialGradient', { id: 'mp-earth', cx: '36%', cy: '34%', r: '80%' }, [s('stop', { offset: '0%', 'stop-color': '#7FC4F2' }), s('stop', { offset: '60%', 'stop-color': '#3A86FF' }), s('stop', { offset: '100%', 'stop-color': '#1D4E9E' })]),
        s('radialGradient', { id: 'mp-moon', cx: '38%', cy: '36%', r: '80%' }, [s('stop', { offset: '0%', 'stop-color': '#FFFDF4' }), s('stop', { offset: '70%', 'stop-color': '#F5F1E6' }), s('stop', { offset: '100%', 'stop-color': '#D9D2BC' })]),
        s('clipPath', { id: 'mp-earth-clip' }, [CIRC(cx, cy, 33, '#fff')]),
      ]), R(0, 0, W, H, 'url(#mp-sky)', { w: 0 })];
      // a starfield that stays put while the Moon moves, so the motion is the Moon's alone
      const rnd = seeded(29);
      for (let i = 0; i < 70; i++) kids.push(CIRC(8 + rnd() * 584, 8 + rnd() * 284, 0.8 + rnd() * 1.5, '#FFFFFF', { w: 0, x: { opacity: (0.25 + rnd() * 0.65).toFixed(2) } }));
      kids.push(s('circle', { cx: sx, cy: sy, r: 150, fill: 'url(#mp-sunglow)' }));
      // sunlight travelling right, past the Moon to the Earth: the half that faces it is always the lit half
      for (const dy of [-58, 0, 58]) kids.push(s('path', { d: `M ${sx + 44} ${sy + dy} L 424 ${sy + dy * 0.72}`, stroke: '#FFD166', 'stroke-width': dy ? 2.4 : 3.2, 'stroke-linecap': 'round', opacity: 0.38, 'stroke-dasharray': '16 11', fill: 'none' }));
      // the Sun, with rays, clear of the card's edge
      for (let i = 0; i < 12; i++) {
        const a = rad(i * 30);
        kids.push(L(sx + Math.cos(a) * 43, sy + Math.sin(a) * 43, sx + Math.cos(a) * 54, sy + Math.sin(a) * 54, '#F3B23B', 3.4, { opacity: '0.9' }));
      }
      kids.push(CIRC(sx, sy, 38, 'url(#mp-sun)', { w: 2.6, s: '#E9A61C' }), label(sx, sy + 74, 'Sun', 18, '#FFE9A8'));
      kids.push(s('circle', { cx, cy, r: orbit, fill: 'none', stroke: '#8F9BD6', 'stroke-width': 2, 'stroke-dasharray': '6 8', opacity: 0.85 }));
      // the Earth: blue seas, green land, and its night side turned away from the Sun
      kids.push(s('g', { 'clip-path': 'url(#mp-earth-clip)' }, [
        CIRC(cx, cy, 33, 'url(#mp-earth)', { w: 0 }),
        s('path', { d: `M ${cx - 26} ${cy - 14} q 10 -12 24 -8 q 12 3 8 13 q -3 9 -14 8 q -4 10 -13 7 q -10 -3 -8 -12 q 1 -5 3 -8 Z`, fill: '#57B26A' }),
        s('path', { d: `M ${cx + 8} ${cy + 10} q 14 -4 20 6 q 5 10 -6 15 q -12 5 -19 -4 q -6 -9 5 -17 Z`, fill: '#4AA35E' }),
        s('path', { d: `M ${cx - 30} ${cy + 18} q 9 -6 16 0 q 6 6 -2 11 q -10 5 -16 -2 q -4 -5 2 -9 Z`, fill: '#6CBE7C' }),
        R(cx, cy - 33, 33, 66, 'rgba(8,10,44,0.42)', { w: 0 }),
        s('path', { d: `M ${cx - 33} ${cy - 8} q 16 -7 33 -5 M ${cx - 30} ${cy + 24} q 18 6 36 2`, stroke: 'rgba(255,255,255,0.65)', 'stroke-width': 3.4, 'stroke-linecap': 'round', fill: 'none' }),
      ]));
      kids.push(CIRC(cx, cy, 33, 'none', { s: '#BFE0FF', w: 2.2 }), label(cx, cy + 54, 'Earth', 18, '#CFE0FF'));
      // the Moon on its orbit, its sunward half lit wherever it stands
      kids.push(s('circle', { cx: mx, cy: my, r: 21, fill: 'rgba(245,241,230,0.14)' }));
      kids.push(CIRC(mx, my, 15, '#3A3A5E', { s: '#E8E4D8', w: 1.6 }));
      kids.push(...clipTo(`mpMoon${Math.round(mx)}_${Math.round(my)}`, mx - 15, my - 15, 15, 30, [CIRC(mx, my, 15, 'url(#mp-moon)', { s: 'none', w: 0 }), CIRC(mx - 7, my - 4, 3.4, '#D9D2BC', { w: 0 }), CIRC(mx - 4, my + 7, 2.4, '#D9D2BC', { w: 0 })]));
      // the same Moon as a child sees it from Earth, craters and all, inside a soft halo
      const ix = 508, iy = 94, ir = 50, litSide = waning ? -1 : 1;
      const craters = [[-18, -14, 8], [12, -24, 6], [20, 10, 9], [-8, 20, 6.5], [2, -2, 5], [-28, 8, 5.5]].map(([dx, dy, r]) => CIRC(ix + dx, iy + dy, r, '#DDD5BE', { w: 0, x: { opacity: 0.85 } }));
      kids.push(s('circle', { cx: ix, cy: iy, r: ir + 13, fill: 'rgba(245,241,230,0.10)' }));
      kids.push(CIRC(ix, iy, ir, '#232347', { s: '#CFD6FF', w: 2 }));
      kids.push(...clipTo(`mpLit${day}`, litSide < 0 ? ix - ir : ix, iy - ir, ir, 2 * ir, [CIRC(ix, iy, ir, 'url(#mp-moon)', { s: 'none', w: 0 }), ...craters]));
      if (k > 0.5) {
        kids.push(...clipTo(`mpBulge${day}`, litSide < 0 ? ix : ix - ir, iy - ir, ir, 2 * ir, [s('ellipse', { cx: ix, cy: iy, rx: (2 * k - 1) * ir, ry: ir, fill: 'url(#mp-moon)' }), s('clipPath', { id: `mpBulgeClip${day}` }, [s('ellipse', { cx: ix, cy: iy, rx: (2 * k - 1) * ir, ry: ir })]), s('g', { 'clip-path': `url(#mpBulgeClip${day})` }, craters)]));
      } else if (k < 0.5) {
        kids.push(...clipTo(`mpDark${day}`, litSide < 0 ? ix - ir : ix, iy - ir, ir, 2 * ir, [s('ellipse', { cx: ix, cy: iy, rx: (1 - 2 * k) * ir, ry: ir, fill: '#232347' })]));
      }
      kids.push(CIRC(ix, iy, ir, 'none', { s: '#CFD6FF', w: 2 }));
      kids.push(label(ix, iy + ir + 24, 'seen from Earth', 17, '#CFD6FF'));
      const pct = Math.round(k * 100);
      const name = e < 11.25 ? 'new Moon' : e < 78.75 ? 'waxing crescent' : e < 101.25 ? 'first quarter' : e < 168.75 ? 'waxing gibbous' : e < 191.25 ? 'full Moon' : e < 258.75 ? 'waning gibbous' : e < 281.25 ? 'last quarter' : e < 348.75 ? 'waning crescent' : 'new Moon';
      const local = e < 11.25 || e > 348.75 ? 'Amavasya' : e < 168.75 ? 'Shukla Paksha, the growing half' : e < 191.25 ? 'Purnima' : e < 348.75 ? 'Krishna Paksha, the shrinking half' : 'Amavasya';
      kids.push(label(300, 28, `Day ${day} after the new Moon: ${name}`, 20, '#F4F2FF'));
      kids.push(label(300, 290, pct === 0 ? 'None of the face we see is lit.' : pct === 100 ? 'The whole face we see is lit.' : `${pct}% of the face we see is lit, on the ${waning ? 'left' : 'right'}.`, 17, '#CFD6FF'));
      const say = day === 0
        ? 'This is the new Moon: the lit half faces away from us, so we cannot see the Moon at all. This day is called Amavasya.'
        : day === 15
          ? 'This is the full Moon: the lit half faces us completely, so we see a full circle. This day is called Purnima, and the Moon is nearly opposite the Sun.'
          : `On day ${day} after the new Moon we see the ${name}. Half of the Moon is always lit by the Sun, and ${pct}% of the face turned towards us is lit, on the ${waning ? 'left' : 'right'}. ${waning ? 'The bright part is shrinking: this is the waning half, Krishna Paksha.' : 'The bright part is growing: this is the waxing half, Shukla Paksha.'} The Moon's own shape never changes. (${local}.)`;
      return { kids, say };
    },
  },
  watercycle: {
    subject: 'science', about: 'The water cycle in steps: evaporation, cooling into clouds, rain and water returning to the sea. For the water cycle.',
    sliders: [['step', 'Step of the cycle', 1, 4, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ step: ['evaporation', 'condensation', 'precipitation', 'collection'] })[key]?.[v[key] - 1] ?? String(v[key]),
    draw(v) {
      const step = Math.max(1, Math.min(4, v.step | 0));
      const shoreDown = 'M 338 212 C 330 236 314 262 296 282 C 288 291 279 297 270 300';
      const shoreUp = 'M 270 300 C 279 297 288 291 296 282 C 314 262 330 236 338 212';
      const kids = [
        s('defs', {}, [
          s('linearGradient', { id: 'wc-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#B7E0FF' }), s('stop', { offset: '55%', 'stop-color': '#E3F3FF' }), s('stop', { offset: '100%', 'stop-color': '#FFF1D2' }),
          ]),
          s('radialGradient', { id: 'wc-glow', gradientUnits: 'userSpaceOnUse', cx: '88', cy: '64', r: '128' }, [
            s('stop', { offset: '0%', 'stop-color': '#FFE089', 'stop-opacity': '0.78' }), s('stop', { offset: '100%', 'stop-color': '#FFE089', 'stop-opacity': '0' }),
          ]),
          s('linearGradient', { id: 'wc-sea', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#93CEEF' }), s('stop', { offset: '40%', 'stop-color': '#519FD5' }), s('stop', { offset: '100%', 'stop-color': '#2C6EA1' }),
          ]),
          s('linearGradient', { id: 'wc-hill', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#BFDF9C' }), s('stop', { offset: '48%', 'stop-color': '#92C372' }), s('stop', { offset: '100%', 'stop-color': '#6C9B4D' }),
          ]),
          s('linearGradient', { id: 'wc-river', x1: '0', y1: '0', x2: '1', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#A6D8F5' }), s('stop', { offset: '100%', 'stop-color': '#4E9BD6' }),
          ]),
          s('linearGradient', { id: 'wc-cloud', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#FFFFFF' }), s('stop', { offset: '100%', 'stop-color': '#D6E5F2' }),
          ]),
        ]),
        // ---- sky and sun over the sea
        R(0, 0, W, H, 'url(#wc-sky)', { w: 0 }),
        s('circle', { cx: 88, cy: 64, r: 128, fill: 'url(#wc-glow)' }),
      ];
      for (let i = 0; i < 12; i++) {
        const a = rad(i * 30), x0 = 88 + Math.cos(a) * 39, y0 = 64 + Math.sin(a) * 39, x1 = 88 + Math.cos(a) * 50, y1 = 64 + Math.sin(a) * 50;
        kids.push(L(x0, y0, x1, y1, '#F3B23B', 3, { opacity: '0.9' }));
      }
      kids.push(CIRC(88, 64, 28, '#FFC94D', { w: 2.6, s: '#E9A61C' }));
      kids.push(CIRC(80, 56, 9, 'rgba(255,255,255,0.35)', { w: 0, s: 'none' }));
      // ---- a distant ridge behind the headland's left shoulder
      kids.push(s('path', { d: 'M 228 212 C 258 199 292 184 332 179 C 366 175 400 183 434 192 L 434 212 Z', fill: '#C6DDC4', stroke: 'none', opacity: '0.92' }));
      // ---- the headland: one grassy hill running down to the shore
      kids.push(s('path', { d: `${shoreUp} C 366 208 388 198 410 190 C 446 172 482 153 520 148 C 548 146 574 152 600 162 L 600 300 Z`, fill: 'url(#wc-hill)', stroke: '#4C7832', 'stroke-width': 2.4 }));
      const tree = (x, base, sc) => [
        L(x, base, x, base - 16 * sc, '#7A5632', 3.4 * sc),
        CIRC(x, base - 25 * sc, 11 * sc, '#5F9747', { w: 2, s: '#3E6A2C' }),
        CIRC(x - 8 * sc, base - 19 * sc, 7 * sc, '#6EA653', { w: 2, s: '#3E6A2C' }),
        CIRC(x + 8 * sc, base - 19 * sc, 7 * sc, '#6EA653', { w: 2, s: '#3E6A2C' }),
      ];
      kids.push(...tree(556, 152, 1.15), ...tree(509, 152, 0.95));
      // ---- the beach, then the sea, all meeting on the same shore curve
      kids.push(s('path', { d: 'M 338 212 C 330 236 314 262 296 282 C 288 291 279 297 270 300 L 285 300 C 294 294 304 288 312 280 C 330 260 346 236 354 212 Z', fill: '#EAD7A1', stroke: 'none' }));
      kids.push(s('path', { d: 'M 0 212 L 338 212 C 330 236 314 262 296 282 C 288 291 279 297 270 300 L 0 300 Z', fill: 'url(#wc-sea)', stroke: 'none' }));
      kids.push(s('path', { d: 'M 0 212 C 60 210 120 213 180 212 C 240 211 300 212 338 212', fill: 'none', stroke: '#C7E7F9', 'stroke-width': 2.4, opacity: '0.9' }));
      kids.push(s('path', { d: shoreDown, fill: 'none', stroke: '#F7EDC8', 'stroke-width': 2.2, opacity: '0.9' }));
      for (let i = 0; i < 5; i++) kids.push(L(48 - i * 4, 231 + i * 13, 116 - i * 5, 231 + i * 13, 'rgba(255,231,150,0.42)', 3));
      for (const [wx, wy] of [[30, 258], [140, 240], [80, 275], [200, 268], [250, 245], [190, 290], [120, 290]]) kids.push(s('path', { d: `M ${wx} ${wy} q 10 -5 20 0 q 10 5 20 0`, fill: 'none', stroke: '#9FD2F0', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: '0.6' }));
      // ---- the river: a bold ribbon from the ridge, widening as it runs back to the sea (collection)
      if (step === 4) {
        const rp = [[508, 157, 0.2], [482, 169, 2], [460, 184, 3.4], [453, 203, 4.6], [430, 214, 5.8], [401, 219, 6.9], [376, 229, 8], [359, 243, 9], [336, 247, 10], [310, 254, 10.6]];

        const up = [], dn = [];
        rp.forEach((p, i) => {
          const a = rp[Math.max(0, i - 1)], b = rp[Math.min(rp.length - 1, i + 1)];
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
          up.push([p[0] + nx * p[2], p[1] + ny * p[2]]);
          dn.push([p[0] - nx * p[2], p[1] - ny * p[2]]);
        });
        const curve = (pts) => {
          let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
            d += ` Q ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
          }
          const last = pts[pts.length - 1];
          return d + ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
        };
        const lp = rp[rp.length - 1], pv = rp[rp.length - 2], ex = lp[0] - pv[0], ey = lp[1] - pv[1], el = Math.hypot(ex, ey) || 1;
        const back = curve(dn.slice().reverse()).replace(/^M [^Q]+/, '');
        const riverD = curve(up) + ` Q ${(lp[0] + (ex / el) * lp[2] * 1.6).toFixed(1)} ${(lp[1] + (ey / el) * lp[2] * 1.6).toFixed(1)} ${dn[dn.length - 1][0].toFixed(1)} ${dn[dn.length - 1][1].toFixed(1)}` + back + ' Z';
        kids.push(s('path', { d: riverD, fill: 'url(#wc-river)', stroke: 'none' }));
        kids.push(s('path', { d: curve(rp.slice(2, 8).map((p) => [p[0], p[1]])), fill: 'none', stroke: '#D6F0FF', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: '0.65' }));
        kids.push(s('path', { d: 'M 322 252.5 C 310 253 300 254 290 258', fill: 'none', stroke: '#DDF2FF', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: '0.7' }));
      }
      // ---- the cloud: forms on condensation, holds the rain, and stays after
      if (step >= 2) {
        const fill = step === 3 ? '#EAF2FA' : '#FFFFFF';
        kids.push(s('ellipse', { cx: 420, cy: 100, rx: 58, ry: 6, fill: 'rgba(90,120,150,0.14)' }));
        kids.push(s('path', { d: 'M 350 96 C 336 96 332 80 346 72 C 350 66 358 64 366 68 C 370 48 390 36 408 42 C 418 26 444 24 456 42 C 470 34 490 42 496 58 C 512 60 518 78 506 90 C 502 95 496 96 490 96 Z', fill, stroke: '#C9DAE8', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
      }
      // ---- rain falling from the cloud on precipitation
      const ground = (x) => {
        const g = [[338, 212], [370, 206], [392, 197], [412, 189], [446, 171], [482, 152], [520, 148], [560, 150], [600, 162]];
        for (let i = 0; i < g.length - 1; i++) if (x <= g[i + 1][0]) { const u = (x - g[i][0]) / (g[i + 1][0] - g[i][0]); return g[i][1] + u * (g[i + 1][1] - g[i][1]); }
        return 162;
      };
      if (step === 3) {
        for (let i = 0; i < 12; i++) {
          const rx = 372 + i * 10.4, gy = ground(rx), top = 96 + (i % 3) * 5;
          const bot = Math.min(gy - 5, 118 + ((i * 9) % 6) * 12);
          kids.push(L(rx, top, rx - 4.4, bot, '#2F7FD0', 3, { opacity: i % 3 ? 0.8 : 0.95 }));
        }
      }
      // ---- evaporation: warm vapour curving up off the sea (step 1; fainter on 2)
      const vapour = (x, y0, y1, lean, op) => {
        const n = 4, dy = (y0 - y1) / n;
        let d = `M ${x} ${y0}`;
        for (let i = 0; i < n; i++) d += ` q ${(i % 2 ? 1 : -1) * (8 + i)} ${-dy / 2} ${lean / n} ${-dy}`;
        const tx = x + lean, ty = y1;
        return [
          s('path', { d, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.4 * op }),
          s('path', { d, fill: 'none', stroke: '#5FB9EC', 'stroke-width': 3.5, 'stroke-linecap': 'round', opacity: op }),
          s('path', { d: `M ${tx - 7} ${ty + 10} L ${tx} ${ty} L ${tx + 7} ${ty + 10}`, fill: 'none', stroke: '#5FB9EC', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: op }),
        ];
      };
      if (step === 1) kids.push(...vapour(62, 209, 124, 8, 1), ...vapour(120, 211, 134, 12, 0.95), ...vapour(178, 211, 142, 16, 0.82));
      if (step === 2) kids.push(...vapour(62, 209, 156, 6, 0.5), ...vapour(120, 211, 160, 8, 0.42));
      return { kids, say: ['Evaporation: the Sun heats water and it rises as vapour.', 'Condensation: vapour cools high up and forms clouds.', 'Precipitation: drops grow heavy and fall as rain.', 'Collection: rivers carry the water back to the sea, and it all begins again.'][step - 1] };
    },
  },
  energysource: {
    subject: 'science', about: 'A small power station fed by one source at a time: the Sun, wind, water or coal. Sun, wind and water make electricity with no smoke, while burning coal sends up smoke and dirty air. For sources of energy, clean energy, solar panels, windmills and hydel power.',
    sliders: [['source', 'Where the energy comes from', 1, 4, 1, 3]],
    sliderText: (v, key) => (key === 'source' ? [,'the Sun','wind','water','coal'][v.source] : ''),
    draw(v) {
      const k = v.source, kids = [R(0, 0, W, H, k === 4 ? '#e6e2e8' : '#e8f6ff', { w: 0 }), R(0, 236, W, 64, '#cdeac0', { w: 0 })];
      if (k === 1) {
        for (let i = 0; i < 12; i++) { const a = i * 30; kids.push(L(120 + Math.cos(rad(a)) * 46, 92 - Math.sin(rad(a)) * 46, 120 + Math.cos(rad(a)) * 64, 92 - Math.sin(rad(a)) * 64, C.y, 5)); }
        kids.push(CIRC(120, 92, 38, C.y, { w: 3 }), T(120, 154, 'Sun', { z: 17 }));
      }
      if (k === 2) {
        kids.push(L(120, 232, 120, 108, '#8d99ae', 9));
        for (const a of [90, 210, 330]) kids.push(L(120, 104, 120 + Math.cos(rad(a)) * 62, 104 - Math.sin(rad(a)) * 62, C.b, 8, { 'stroke-linecap': 'round' }));
        kids.push(CIRC(120, 104, 9, INK), R(92, 140, 56, 24, '#fff', { w: 0, r: 5 }), T(120, 157, 'Wind', { z: 17 }));
        for (let i = 0; i < 3; i++) kids.push(L(16 + i * 8, 66 + i * 18, 82 + i * 8, 66 + i * 18, C.b, 4, { 'stroke-dasharray': '9 7' }));
      }
      if (k === 3) {
        kids.push(R(16, 168, 210, 34, '#a9def9', { w: 0 }));
        kids.push(s('path', { d: 'M 16 180 Q 54 166 92 180 T 168 180 T 226 180', fill: 'none', stroke: '#0077b6', 'stroke-width': 5 }));
        kids.push(CIRC(120, 180, 34, '#dff3ff', { w: 5 }));
        for (let i = 0; i < 6; i++) { const a = i * 60; kids.push(L(120, 180, 120 + Math.cos(rad(a)) * 30, 180 - Math.sin(rad(a)) * 30, '#0077b6', 4)); }
        kids.push(T(120, 152, 'Water', { z: 17 }));
      }
      if (k === 4) {
        kids.push(R(62, 190, 116, 42, '#3d3d3d', { r: 8 }), CIRC(96, 190, 20, '#3d3d3d'), CIRC(142, 190, 18, '#3d3d3d'));
        kids.push(s('polygon', { points: '146,188 168,140 190,188', fill: C.o, stroke: INK }), CIRC(120, 206, 8, C.y, { w: 0 }));
        kids.push(CIRC(168, 168, 16, '#b8b8c0', { w: 0 }), CIRC(190, 138, 21, '#c9c9d1', { w: 0 }), CIRC(166, 106, 25, '#dadade', { w: 0 }), T(120, 154, 'Coal', { z: 17 }));
        kids.push(T(196, 232, 'smoke and dirty air', { z: 15, w: 600, a: 'start' }));
      }
      kids.push(R(258, 116, 104, 96, '#fff', { r: 12 }), T(310, 154, 'power', { z: 16 }), T(310, 176, 'station', { z: 16 }));
      kids.push(L(362, 164, 414, 164, INK, 5), L(414, 164, 414, 126, INK, 5), L(414, 126, 434, 126, INK, 5));
      kids.push(R(434, 132, 18, 26, '#b9b9c6', { r: 3 }), CIRC(468, 118, 32, k === 4 ? '#ffe28a' : '#ffd60a', { w: 3 }));
      for (let i = 0; i < 8; i++) { const a = i * 45; kids.push(L(468 + Math.cos(rad(a)) * 38, 118 - Math.sin(rad(a)) * 38, 468 + Math.cos(rad(a)) * 50, 118 - Math.sin(rad(a)) * 50, C.y, 4)); }
      kids.push(T(468, 172, 'light', { z: 15 }));
      kids.push(T(300, 280, k === 4 ? 'Burning coal: smoke and harmful gases' : 'Clean energy: no smoke', { z: 16, f: k === 4 ? '#8a4b1f' : '#067a4e' }));
      return { kids, say: [
        'Sunlight gives light and heat, and solar panels turn it into electricity without any smoke. The Sun is the main source of energy for life on Earth.',
        'Moving air turns the blades of a windmill, and the turning makes electricity. Wind is clean energy: it gives no smoke.',
        'Fast rivers and falling water turn machines that make electricity. In hilly areas, gharaats use flowing water to grind grain. Water power is clean energy.',
        'Burning coal makes most of our electricity, but it sends up smoke and harmful gases that dirty the air. Coal is not clean energy.',
      ][k - 1] };
    },
  },
  spinner: {
    steppers: true,
    subject: 'science', about: 'A card on a spindle spun by hand, at any speed from still to fast. As it turns, the corners of a square or triangle card sweep round and the card looks round, and the colours painted on it blur into one mixed colour. For spinners, spinning tops, the charkha, why a spinning square card looks circular and mixing colours by spinning.',
    sliders: [['turn', 'How fast it spins', 0, 10, 1, 0], ['shape', 'Card shape', 0, 2, 1, 0], ['colours', 'Colours painted on it', 0, 2, 1, 0]],
    // Both are a choice, not a count: the chip says which card and how many colours, never a position number.
    sliderText: (v, key) => ({ shape: ['square', 'triangle', 'hexagon'][v.shape], colours: ['two colours', 'four colours', 'six colours'][v.colours] }[key] || ''),
    draw(v) {
      const cx = 185, cy = 155, rr = 108, sides = [4, 3, 6][v.shape], shapeName = ['square', 'triangle', 'hexagon'][v.shape];
      const pal = [['#e63946', '#fff7e8'], ['#e63946', '#ffb703', '#06a77d', '#3a86ff'], ['#e63946', '#ff9505', '#ffd60a', '#06a77d', '#3a86ff', '#8338ec']][v.colours];
      const ncols = pal.length, pt = (i) => { const a = rad(-90 + (360 * i) / sides); return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
      const polyStr = [...Array(sides).keys()].map((i) => pt(i).join(',')).join(' ');
      const clipId = `spinner-card-${sides}-${ncols}`;
      const wedge = (i) => { const a0 = rad(-90 + (360 * i) / ncols), a1 = rad(-90 + (360 * (i + 1)) / ncols), big = rr * 2.2; return `M ${cx} ${cy} L ${cx + big * Math.cos(a0)} ${cy + big * Math.sin(a0)} A ${big} ${big} 0 0 1 ${cx + big * Math.cos(a1)} ${cy + big * Math.sin(a1)} Z`; };
      const wedges = () => pal.map((col, i) => s('path', { d: wedge(i), fill: col, stroke: 'none' }));
      const cardAt = (angle, op) => s('g', { transform: `rotate(${angle} ${cx} ${cy})`, opacity: op }, [s('g', { 'clip-path': `url(#${clipId})` }, wedges()), s('polygon', { points: polyStr, fill: 'none', stroke: INK, 'stroke-width': 3.5 })]);
      const mix = pal.reduce((acc, h) => { const q = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return acc.map((z, i) => z + q[i]); }, [0, 0, 0]).map((z) => Math.round(z / ncols));
      const mixed = `rgb(${mix[0]},${mix[1]},${mix[2]})`;
      const kids = [R(0, 0, W, H, '#fbf8ff', { w: 0 }), s('clipPath', { id: clipId }, s('polygon', { points: polyStr }))];
      const spread = Math.min(24, v.turn * 2.6);
      if (v.turn > 0) for (let k = 4; k >= 1; k--) kids.push(cardAt(k * spread, 0.28 - k * 0.045), cardAt(-k * spread, 0.28 - k * 0.045));
      kids.push(cardAt(0, v.turn > 0 ? 0.9 : 1));
      if (v.turn > 0) kids.push(CIRC(cx, cy, rr, mixed, { w: 0, s: 'none', x: { opacity: 0.72 * (v.turn / 10) } }));
      kids.push(CIRC(cx, cy, 7, '#b9c2cf', { w: 2, s: '#6b7280' }), L(cx, cy + 8, cx, cy + 46, '#6b7280', 5));
      kids.push(T(cx, 292, 'spun by hand', { z: 16, w: 600, f: '#6b5a8a' }));
      kids.push(T(370, 58, v.turn === 0 ? 'Standing still' : v.turn < 6 ? 'Turning slowly' : 'Spinning fast', { z: 19, a: 'start', f: v.turn < 6 ? INK : '#c2510e' }));
      kids.push(T(370, 96, `shape: ${shapeName}`, { z: 15, w: 600, a: 'start', f: '#6b5a8a' }), T(370, 122, `colours: ${ncols}`, { z: 15, w: 600, a: 'start', f: '#6b5a8a' }));
      if (v.turn >= 6) kids.push(CIRC(384, 176, 22, mixed, { w: 2 }), T(384, 225, 'one mixed colour', { z: 16, w: 600 }));
      const say = v.turn === 0 ? `The card is still, so you see its real shape: a ${shapeName} with ${ncols} colours on it.` : v.turn < 6 ? `The ${shapeName} card is turning. Its corners are beginning to smear and its ${ncols} colours are starting to blur.` : `Spinning fast, the ${shapeName} card's corners sweep round too quickly for your eyes to follow, so the card looks like a circle, and its ${ncols} colours blur into one mixed colour. The card itself has not changed shape or colour.`;
      return { kids, say };
    },
  },
  lever: {
    steppers: true,
    subject: 'science', about: 'A lever: a beam on a fulcrum with a load on one arm and an effort pushing down on the other. The beam tips according to load times load arm against effort times effort arm, and the read-out gives the effort needed to balance and the mechanical advantage. For levers, simple machines, effort, load, fulcrum and mechanical advantage.',
    sliders: [['effortArm', 'Effort arm (metres)', 1, 5, 1, 3], ['loadArm', 'Load arm (metres)', 1, 5, 1, 2], ['load', 'Load (newtons)', 20, 100, 20, 60], ['effort', 'Effort you push with (newtons)', 10, 120, 10, 60]],
    draw(v) {
      const px = 44, pivot = 300, beamY = 150, loadX = pivot - v.loadArm * px, effortX = pivot + v.effortArm * px;
      const loadM = v.load * v.loadArm, effortM = v.effort * v.effortArm, diff = effortM - loadM, balanced = Math.abs(diff) < 0.5;
      const tilt = Math.max(-10, Math.min(10, diff / 30)), need = v.load * v.loadArm / v.effortArm, ma = v.load / need;
      const beam = s('g', { transform: `rotate(${tilt} ${pivot} ${beamY})` }, [
        R(pivot - v.loadArm * px - 22, beamY - 9, (v.loadArm + v.effortArm) * px + 44, 18, '#d4a72c', { w: 3, r: 5 }),
        R(loadX - 24, beamY - 58, 48, 48, '#8338ec', { w: 3, r: 4 }),
        T(loadX, beamY - 27, `${v.load} N`, { z: 16, f: '#fff' }),
        L(effortX, beamY - 96, effortX, beamY - 24, C.b, 6),
        s('polygon', { points: `${effortX},${beamY - 10} ${effortX - 11},${beamY - 34} ${effortX + 11},${beamY - 34}`, fill: C.b }),
        T(effortX, beamY - 106, `effort ${v.effort} N`, { z: 16, f: '#2f5fd0' }),
      ]);
      const kids = [R(0, 0, W, H, '#fbf8ff', { w: 0 }), s('polygon', { points: `${pivot},${beamY + 4} ${pivot - 44},${beamY + 88} ${pivot + 44},${beamY + 88}`, fill: '#b9a7d6', stroke: INK, 'stroke-width': 3 }), beam];
      kids.push(L(loadX, 268, pivot, 268, '#6b45c8', 2, { 'stroke-dasharray': '5 4' }), L(pivot, 268, effortX, 268, '#2f5fd0', 2, { 'stroke-dasharray': '5 4' }));
      kids.push(T(300, 292, `load arm ${v.loadArm} m  ·  effort arm ${v.effortArm} m`, { z: 16 }));
      kids.push(T(pivot, beamY + 104, 'fulcrum', { z: 16, f: '#6b5a8a' }), T(300, 24, balanced ? 'balanced' : diff > 0 ? 'the effort end goes down' : 'the load end stays down', { z: 17, f: balanced ? '#058a68' : '#c2510e' }));
      const say = `The ${v.load} N load, ${v.loadArm} m from the fulcrum, turns the beam with ${loadM} N m. Pushing ${v.effort} N at ${v.effortArm} m gives ${effortM} N m. ${balanced ? 'The two turning effects are equal, so the beam stays level.' : diff > 0 ? 'The effort turns harder, so the effort end goes down.' : 'The load turns harder, so the beam will not lift.'} To balance, push with ${num(need, 1)} N. Load divided by the balancing effort is ${num(ma, 2)}.`;
      return { kids, say };
    },
  },
  neutral: {
    subject: 'science', about: 'A beaker where drops of an acid and a base of equal strength are added, with a litmus colour: acid red, base blue, neutral in between. For acids, bases, indicators, neutralisation.',
    sliders: [['acid', 'Drops of acid', 0, 10, 1, 4], ['base', 'Drops of base', 0, 10, 1, 1]],
    draw(v) {
      const d = v.acid - v.base, col = d > 0 ? '#e63946' : d < 0 ? '#3a86ff' : '#9d6bb8', name = d > 0 ? 'acidic' : d < 0 ? 'basic' : 'neutral';
      return { kids: [s('path', { d: 'M 210 40 V 260 Q 210 280 230 280 H 370 Q 390 280 390 260 V 40', fill: '#fff', stroke: INK, 'stroke-width': 5 }), R(213, 110, 174, 167, col, { w: 0, r: 8, x: { opacity: 0.8 } })],
        say: `${v.acid} drops of acid and ${v.base} of base: the solution is ${name}, so litmus shows ${d > 0 ? 'red' : d < 0 ? 'blue' : 'neither colour change'}.` };
    },
  },
  phscale: {
    subject: 'science', about: 'A pH scale from 0 to 14 with the universal indicator colours: the slider sets the pH and the solution turns red for a strong acid, green at neutral 7 and purple for a strong base, with the litmus colour. For acids, bases, pH, strength of acids and bases, indicators.',
    sliders: [['ph', 'pH of the solution', 0, 14, 1, 5]],
    draw(v) {
      const cols = ['#d00000', '#e63946', '#f4511e', '#fb8c00', '#fdd835', '#d4e157', '#9ccc65', '#43a047', '#26a69a', '#29b6f6', '#1e88e5', '#3949ab', '#5e35b1', '#8e24aa', '#6a1b9a'];
      const ph = Math.max(0, Math.min(14, v.ph | 0)), x0 = 30, seg = 36, px = x0 + (ph + 0.5) * seg, kids = [];
      const name = ph === 7 ? 'neutral' : ph < 7 ? (ph <= 2 ? 'a strong acid' : 'a weak acid') : (ph >= 12 ? 'a strong base' : 'a weak base');
      const label = name.replace(/^a /, '');
      const litmus = ph < 7 ? 'Blue litmus paper turns red.' : ph > 7 ? 'Red litmus paper turns blue.' : 'Neither litmus paper changes colour.';
      const litmusShort = ph < 7 ? 'Blue litmus turns red' : ph > 7 ? 'Red litmus turns blue' : 'Litmus does not change';
      // A lab bench: tiled wall, a wooden rack of fifteen test tubes holding the universal
      // indicator colours, and a dropper adding indicator to the tube the slider has chosen.
      // That tube stands taller than its neighbours, so the eye lands on the pH being read.
      kids.push(s('defs', {}, [
        s('linearGradient', { id: 'ph-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF8E8' }), s('stop', { offset: '100%', 'stop-color': '#F7E8C8' })]),
        s('linearGradient', { id: 'ph-bench', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#E9C48C' }), s('stop', { offset: '100%', 'stop-color': '#D9A866' })]),
        s('linearGradient', { id: 'ph-rack', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C98F52' }), s('stop', { offset: '100%', 'stop-color': '#A96F38' })]),
      ]));
      kids.push(R(0, 0, W, 256, 'url(#ph-wall)', { w: 0 }));
      for (let tx = 75; tx < W; tx += 75) kids.push(L(tx, 0, tx, 256, '#D9BE8C', 1.4, { opacity: 0.28 }));
      for (const ty of [86, 172]) kids.push(L(0, ty, W, ty, '#D9BE8C', 1.4, { opacity: 0.28 }));
      kids.push(s('polygon', { points: '0,0 210,0 90,256 0,256', fill: '#FFFFFF', opacity: 0.16 }));
      kids.push(R(0, 256, W, 44, 'url(#ph-bench)', { w: 0 }));
      kids.push(L(0, 256, W, 256, '#B9834A', 2.4));
      for (const gy of [270, 292]) kids.push(s('path', { d: `M 8 ${gy} q 140 -3 292 0 t 292 0`, fill: 'none', stroke: '#B9834A', 'stroke-width': 1.4, opacity: 0.22 }));
      // The read-out gets its own panel on the wall, clear of the tubes.
      kids.push(R(148, 14, 304, 78, 'rgba(255,255,255,0.94)', { w: 2.4, s: '#E3DCCB', r: 16 }));
      kids.push(CIRC(176, 42, 11, cols[ph], { w: 2.4 }));
      kids.push(T(196, 55, `pH ${ph}`, { z: 36, a: 'start' }));
      kids.push(T(438, 52, label, { z: 20, a: 'end', f: ph < 7 ? '#B23A48' : ph > 7 ? '#5E35B1' : '#2F7D32' }));
      kids.push(T(300, 80, litmusShort, { z: 18, w: 600, f: '#5A4A6A' }));
      // Glow behind the chosen tube, then every tube in the rack.
      kids.push(s('ellipse', { cx: px, cy: 206, rx: 31, ry: 60, fill: cols[ph], opacity: 0.2 }));
      for (let i = 0; i <= 14; i++) {
        const cx = x0 + (i + 0.5) * seg, sel = i === ph;
        const top = sel ? 158 : 176, liq = sel ? 174 : 190, tw = 13;
        kids.push(s('path', { d: `M ${cx - tw + 3} ${liq} q 6.5 -4 13 0 t 13 0 L ${cx + tw - 3} 243 Q ${cx + tw - 3} 253 ${cx} 253 Q ${cx - tw + 3} 253 ${cx - tw + 3} ${liq} Z`, fill: cols[i] }));
        kids.push(s('path', { d: `M ${cx - tw} ${top} L ${cx - tw} 240 Q ${cx - tw} 256 ${cx} 256 Q ${cx + tw} 256 ${cx + tw} 240 L ${cx + tw} ${top}`, fill: 'rgba(255,255,255,0.22)', stroke: INK, 'stroke-width': sel ? 3.4 : 2, 'stroke-linecap': 'round' }));
        kids.push(L(cx - 7, top + 12, cx - 7, 218, '#FFFFFF', 3, { opacity: 0.55 }));
        kids.push(s('ellipse', { cx, cy: top, rx: 15, ry: 4.2, fill: 'rgba(255,255,255,0.65)', stroke: INK, 'stroke-width': sel ? 2.6 : 1.8 }));
        if (sel) for (const [bx, by, br] of [[-5, 192, 3.4], [4, 204, 2.6], [-2, 215, 2.1], [6, 186, 1.9]])
          kids.push(s('circle', { cx: cx + bx, cy: by, r: br, fill: '#FFFFFF', opacity: 0.75 }));
      }
      // The dropper that put the indicator in, hovering over the chosen tube.
      kids.push(s('ellipse', { cx: px, cy: 104, rx: 11, ry: 13, fill: '#B23A48', stroke: INK, 'stroke-width': 2.2 }));
      kids.push(R(px - 5, 114, 10, 24, 'rgba(255,255,255,0.6)', { w: 2, s: INK }));
      kids.push(s('path', { d: `M ${px - 5} 138 L ${px + 5} 138 L ${px} 148 Z`, fill: 'rgba(255,255,255,0.6)', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('circle', { cx: px, cy: 153, r: 4.4, fill: cols[ph], stroke: INK, 'stroke-width': 1.4 }));
      // The rack's front bar carries the numbers, like labels glued under each tube.
      kids.push(s('ellipse', { cx: 300, cy: 260, rx: 282, ry: 7, fill: '#7A4A1E', opacity: 0.16 }));
      kids.push(R(22, 224, 556, 34, 'url(#ph-rack)', { w: 2.4, s: '#8A5A2B', r: 9 }));
      for (let i = 0; i <= 14; i++) {
        const cx = x0 + (i + 0.5) * seg;
        if (i === ph) kids.push(R(cx - 16, 228, 32, 26, cols[i], { w: 2, s: INK, r: 13 }));
        kids.push(T(cx, 247, i, { z: 18, f: i === ph ? ([4, 5, 6, 9].includes(i) ? INK : '#FFFFFF') : '#FFF6E3' }));
      }
      kids.push(T(x0 + 2.6 * seg, 286, 'more acidic', { z: 18, w: 700, f: '#8E2434' }));
      kids.push(T(x0 + 7.5 * seg, 286, 'neutral', { z: 18, w: 700, f: '#256B2A' }));
      kids.push(T(x0 + 12.4 * seg, 286, 'more basic', { z: 18, w: 700, f: '#4527A0' }));
      return { kids, say: `pH ${ph} is ${name}. ${litmus} ${ph === 7 ? 'A neutral solution, like pure water, has pH 7.' : ph < 7 ? 'Below 7 the solution is acidic.' : 'Above 7 the solution is basic.'}` };
    },
  },
  solidvol: {
    steppers: true,
    subject: 'maths', about: 'A cylinder, a cone or a sphere whose radius and height change, with the volume and surface area worked out from the formula. For surface areas and volumes of solids, right circular cylinders, cones, spheres and hemispheres, and combined solids.',
    // Radius opens at 5 cm, not 3: at r = 3 a sphere's volume and its surface area are the same
    // number (36 pi either way), and a card that shows 113.1 twice reads as a bug. At 5 they differ.
    sliders: [['pick', 'The solid', 0, 2, 1, 0], ['rr', 'Radius r (cm)', 1, 8, 1, 5], ['ht', 'Height h (cm)', 2, 16, 2, 8]],
    // The three solids are tabs on the card itself, so a child picks the shape by tapping it and
    // the `pick` range is only the card's state.
    drawnControls: ['pick'],
    // A sphere has no height: a height control that changes nothing is a dead control, so the chip
    // goes while a sphere is showing. Its range stays in the page as the state for the other two.
    hiddenControls: (v) => (v.pick === 2 ? ['ht'] : []),
    // Both numbers are printed on the clipboard, so the sentence under the card would only repeat them.
    cardReadout: true,
    draw(v) {
      const solid = Math.max(0, Math.min(2, v.pick | 0));
      const rrCm = Math.max(1, Math.min(8, v.rr | 0)), htCm = Math.max(2, Math.min(16, v.ht | 0));
      const cx = 206, SURF = 244, k = 10, rr = rrCm * k, hh = htCm * k, ry = rr * 0.32;
      const bcy = SURF - ry, top = bcy - hh, kids = [];
      // A shop bench at the back of a classroom: warm wall, lamp, a wooden top with grain, and the
      // solid standing on it where its lowest edge meets the wood instead of sinking through it.
      kids.push(s('defs', {}, [
        s('linearGradient', { id: 'sv-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF8E8' }), s('stop', { offset: '100%', 'stop-color': '#FFE9C4' })]),
        s('radialGradient', { id: 'sv-glow', gradientUnits: 'userSpaceOnUse', cx: '96', cy: '28', r: '170' }, [s('stop', { offset: '0%', 'stop-color': '#FFE7A8', 'stop-opacity': '0.65' }), s('stop', { offset: '100%', 'stop-color': '#FFE7A8', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'sv-bench', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F5DCAF' }), s('stop', { offset: '100%', 'stop-color': '#E7C28A' })]),
        s('linearGradient', { id: 'sv-side', x1: '0', y1: '0', x2: '1', y2: '0' }, [s('stop', { offset: '0%', 'stop-color': '#EFF9FF' }), s('stop', { offset: '24%', 'stop-color': '#D2EEFF' }), s('stop', { offset: '72%', 'stop-color': '#A6D5F0' }), s('stop', { offset: '100%', 'stop-color': '#82BBDE' })]),
        s('radialGradient', { id: 'sv-ball', cx: '34%', cy: '28%', r: '80%' }, [s('stop', { offset: '0%', 'stop-color': '#F6FDFF' }), s('stop', { offset: '46%', 'stop-color': '#CBEAFB' }), s('stop', { offset: '100%', 'stop-color': '#89C2E2' })]),
        s('linearGradient', { id: 'sv-paper', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFFDF7' }), s('stop', { offset: '100%', 'stop-color': '#FFF7E6' })]),
      ]));
      kids.push(R(0, 0, W, 220, 'url(#sv-wall)', { w: 0 }));
      kids.push(s('circle', { cx: 96, cy: 28, r: 170, fill: 'url(#sv-glow)' }));
      kids.push(R(0, 220, W, 80, 'url(#sv-bench)', { w: 0 }));
      kids.push(R(0, 220, W, 5, 'rgba(255,255,255,0.4)', { w: 0 }));
      kids.push(L(0, 220, W, 220, '#C99C5E', 2.2));
      for (const [gy, ga] of [[234, 0.13], [252, 0.1], [274, 0.075]]) kids.push(s('path', { d: `M 8 ${gy} q 110 -3 206 0 t 386 0`, fill: 'none', stroke: '#C99C5E', 'stroke-width': 1.4, opacity: ga }));
      kids.push(s('ellipse', { cx: 552, cy: 282, rx: 12, ry: 4.5, fill: 'none', stroke: '#C99C5E', 'stroke-width': 1.4, opacity: 0.5 }));
      kids.push(s('ellipse', { cx: 552, cy: 282, rx: 5, ry: 2, fill: '#C99C5E', opacity: 0.3 }));
      // The formula is what the picture is proving; it sits on the wall like a note above the bench.
      const formula = solid === 0 ? 'V = π r² h   ;   S = 2 π r (r + h)'
        : solid === 1 ? 'V = π r² h / 3   ;   S = π r (r + slant)'
          : 'V = 4/3 π r³   ;   S = 4 π r²';
      kids.push(T(24, 26, formula, { z: 18.5, w: 800, a: 'start' }));
      // The clipboard is the one read-out: how much the solid fills, and how much paint would cover it.
      kids.push(R(408, 44, 182, 180, 'rgba(90,60,20,0.13)', { w: 0, r: 12 }));
      kids.push(R(404, 40, 182, 180, 'url(#sv-paper)', { w: 2.4, s: '#D8C49C', r: 10 }));
      kids.push(R(480, 33, 30, 15, '#B9C3C9', { w: 1.8, s: '#5E6B72', r: 4 }));
      kids.push(s('circle', { cx: 495, cy: 40.5, r: 2.2, fill: '#5E6B72' }));
      // A shadow on the wood under the solid, then the solid itself. The cylinder's and cone's
      // lowest front edge is placed on SURF, so the object rests on the bench rather than sinking in.
      kids.push(s('ellipse', { cx, cy: SURF + 4, rx: rr * 1.06 + 8, ry: 8, fill: 'rgba(80,55,20,0.18)' }));
      const arrowL = (x, y, col) => s('path', { d: `M ${x} ${y} l 9 -4.5 l 0 9 Z`, fill: col });
      const arrowUp = (x, y, col) => s('path', { d: `M ${x} ${y} l -4 9 l 8 0 Z`, fill: col });
      const arrowDown = (x, y, col) => s('path', { d: `M ${x} ${y} l -4 -9 l 8 0 Z`, fill: col });
      const tag = (x, y, str, anchor = 'middle') => s('text', { x, y, 'text-anchor': anchor, 'font-size': 16, 'font-weight': 800, fill: '#C2510E', 'font-family': 'sans-serif', stroke: '#FFF8E6', 'stroke-width': 4.5, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, str);
      // The two measures the card is about, from the shape's own rule.
      const volFor = (pick, r, h) => (pick === 0 ? Math.PI * r * r * h : pick === 1 ? (Math.PI * r * r * h) / 3 : (4 * Math.PI * r ** 3) / 3);
      const areaFor = (pick, r, h) => (pick === 0 ? 2 * Math.PI * r * (r + h) : pick === 1 ? Math.PI * r * (r + Math.hypot(r, h)) : 4 * Math.PI * r * r);
      if (solid === 0) {
        kids.push(s('ellipse', { cx, cy: bcy, rx: rr, ry, fill: '#A9D8F2', stroke: INK, 'stroke-width': 3 }));
        kids.push(R(cx - rr, top, 2 * rr, hh, 'url(#sv-side)', { w: 0 }));
        kids.push(L(cx - rr, top, cx - rr, bcy, INK, 3), L(cx + rr, top, cx + rr, bcy, INK, 3));
        kids.push(s('path', { d: `M ${cx - rr} ${bcy} A ${rr} ${ry} 0 0 0 ${cx + rr} ${bcy}`, fill: 'none', stroke: INK, 'stroke-width': 3 }));
        kids.push(s('ellipse', { cx, cy: top, rx: rr, ry, fill: '#EAF8FF', stroke: INK, 'stroke-width': 3 }));
        kids.push(s('ellipse', { cx, cy: top, rx: Math.max(2, rr - 7), ry: Math.max(2, ry - 3), fill: 'none', stroke: '#9ED2EF', 'stroke-width': 2 }));
        kids.push(s('path', { d: `M ${cx - rr + 6} ${top + 8} L ${cx - rr + 6} ${bcy - 5}`, stroke: 'rgba(255,255,255,0.75)', 'stroke-width': 6, 'stroke-linecap': 'round' }));
        kids.push(L(cx, top, cx - rr, top, C.o, 2.6), CIRC(cx, top, 3, INK, { w: 0 }), arrowL(cx - rr, top, C.o));
        kids.push(tag(cx - rr - 8, top + 5, `r = ${rrCm} cm`, 'end'));
        const hx = cx + rr + 28;
        kids.push(L(cx + rr, top, hx, top, 'rgba(6,167,125,0.45)', 1.4, { 'stroke-dasharray': '4 4' }));
        kids.push(L(cx + rr, bcy, hx, bcy, 'rgba(6,167,125,0.45)', 1.4, { 'stroke-dasharray': '4 4' }));
        kids.push(L(hx, top, hx, bcy, C.g, 2.4), arrowUp(hx, top, C.g), arrowDown(hx, bcy, C.g));
        kids.push(T(hx + 9, (top + bcy) / 2 + 6, `h = ${htCm} cm`, { z: 16, w: 800, a: 'start', f: '#05795C' }));
      } else if (solid === 1) {
        const apex = bcy - hh, hx = cx + rr + 24;
        kids.push(s('ellipse', { cx, cy: bcy, rx: rr, ry, fill: '#A9D8F2', stroke: INK, 'stroke-width': 3 }));
        kids.push(s('polygon', { points: `${cx},${apex} ${cx - rr},${bcy} ${cx + rr},${bcy}`, fill: 'url(#sv-side)' }));
        kids.push(L(cx, apex, cx - rr, bcy, INK, 3), L(cx, apex, cx + rr, bcy, INK, 3));
        kids.push(s('path', { d: `M ${cx - 3} ${apex + 12} L ${cx - rr + 10} ${bcy - 5}`, stroke: 'rgba(255,255,255,0.7)', 'stroke-width': 5, 'stroke-linecap': 'round' }));
        kids.push(L(cx, apex, cx, bcy, 'rgba(5,121,92,0.7)', 1.8, { 'stroke-dasharray': '5 5' }));
        kids.push(L(cx, apex, hx, apex, 'rgba(6,167,125,0.45)', 1.4, { 'stroke-dasharray': '4 4' }));
        kids.push(L(cx + rr, bcy, hx, bcy, 'rgba(6,167,125,0.45)', 1.4, { 'stroke-dasharray': '4 4' }));
        kids.push(L(hx, apex, hx, bcy, C.g, 2.4), arrowUp(hx, apex, C.g), arrowDown(hx, bcy, C.g));
        kids.push(T(hx + 9, (apex + bcy) / 2 + 6, `h = ${htCm} cm`, { z: 16, w: 800, a: 'start', f: '#05795C' }));
        kids.push(L(cx, bcy, cx - rr, bcy, C.o, 2.6), CIRC(cx, bcy, 3, INK, { w: 0 }), arrowL(cx - rr, bcy, C.o));
        kids.push(tag(cx - rr - 8, bcy + 5, `r = ${rrCm} cm`, 'end'));
      } else {
        const cy = SURF - rr;
        kids.push(CIRC(cx, cy, rr, 'url(#sv-ball)', { w: 3 }));
        kids.push(s('ellipse', { cx, cy, rx: rr, ry: rr * 0.32, fill: 'none', stroke: 'rgba(42,26,74,0.3)', 'stroke-width': 2 }));
        kids.push(s('ellipse', { cx: cx - rr * 0.34, cy: cy - rr * 0.4, rx: rr * 0.27, ry: rr * 0.17, fill: 'rgba(255,255,255,0.72)', transform: `rotate(-24 ${cx - rr * 0.34} ${cy - rr * 0.4})` }));
        kids.push(L(cx, cy, cx - rr, cy, C.o, 2.6), CIRC(cx, cy, 3, INK, { w: 0 }), arrowL(cx - rr, cy, C.o));
        kids.push(tag(cx - rr - 8, cy + 5, `r = ${rrCm} cm`, 'end'));
      }
      // The three shapes are tabs on the bench: the card is the control, and a tap sets the range.
      ['cylinder', 'cone', 'sphere'].forEach((name, i) => {
        const tx = 24 + i * 100, ty = 260, tw = 92, th = 32, on = solid === i;
        kids.push(s('g', { 'data-choice': `pick:${i}`, role: 'button', tabindex: '0', 'aria-label': `Show a ${name}`, style: 'cursor:pointer' }, [
          R(tx + 2, ty + 3, tw, th, 'rgba(80,55,20,0.14)', { w: 0, r: 9 }),
          R(tx, ty, tw, th, on ? '#FFF3D6' : '#F7E7C8', { w: on ? 2.6 : 1.6, s: on ? C.o : '#D9BE8F', r: 9 }),
          T(tx + tw / 2, ty + 21, name, { z: 15, w: on ? 800 : 600, f: on ? INK : '#6B5A3E' }),
        ]));
      });
      // One read-out, printed on the clipboard.
      kids.push(T(418, 66, 'FILLS · VOLUME', { z: 14.5, w: 800, a: 'start', f: '#8A6A3A' }));
      kids.push(T(495, 102, num(volFor(solid, rrCm, htCm), 1), { z: 42, w: 800, f: '#2F2440' }));
      kids.push(T(495, 118, 'cm³', { z: 15, w: 700, f: '#7A6742' }));
      kids.push(L(418, 130, 572, 130, '#E6D8BC', 1.6));
      kids.push(T(418, 156, 'COVERS · SURFACE', { z: 14.5, w: 800, a: 'start', f: '#8A6A3A' }));
      kids.push(T(495, 192, num(areaFor(solid, rrCm, htCm), 1), { z: 42, w: 800, f: '#2F2440' }));
      kids.push(T(495, 208, 'cm²', { z: 15, w: 700, f: '#7A6742' }));
      const vol = volFor(solid, rrCm, htCm), area = areaFor(solid, rrCm, htCm);
      const say = solid === 2
        ? `A sphere with a radius of ${rrCm} cm holds ${num(vol, 1)} cubic centimetres; its whole surface is ${num(area, 1)} square centimetres.`
        : `A ${['cylinder', 'cone'][solid]} with a radius of ${rrCm} cm and a height of ${htCm} cm holds ${num(vol, 1)} cubic centimetres; its whole surface is ${num(area, 1)} square centimetres.`;
      return { kids, say };
    },
  },
  reaction: {
    subject: 'science', about: 'Four reactions from the Class 10 chemistry chapter, one at a time: magnesium burning in oxygen, calcium oxide joining water to make slaked lime, calcium carbonate breaking up on heating, and iron pushing copper out of copper sulphate. Each reaction is drawn as its atoms on a bench, so the same atoms can be seen leaving one group and joining another. For chemical reactions, combination, decomposition, displacement, reactants and products, exothermic and endothermic.',
    sliders: [['pick', 'Choose a reaction', 0, 3, 1, 1]],
    // Four reactions turned between like pages: a slider labelled "Choose a reaction" told a child nothing about which one it was on.
    drawnControls: ['pick'],
    pagedControl: 'pick',
    draw(v) {
      // Atom balls, drawn as a modelling kit: each has a light top-left and a dark rim so it reads as a sphere.
      const AT = {
        Mg: ['#F2F5F8', '#C3CCD5', '#7E8A97', '#6B7784', '#2a1a4a'],
        O: ['#F79C86', '#DD5C41', '#8F3120', '#7C2A1B', '#FFF8F2'],
        H: ['#FFFFFF', '#F7F2E6', '#BDB6A5', '#A79F8D', '#2a1a4a'],
        Ca: ['#AFD692', '#6F9A50', '#415C2C', '#37502A', '#FFFDF6'],
        C: ['#8F99A6', '#5A6470', '#2C333D', '#252B33', '#FFFDF6'],
        Fe: ['#BAC4D1', '#828D9C', '#434A54', '#39404A', '#FFFDF6'],
        Cu: ['#E3A06B', '#BD6C34', '#6F3C18', '#5E3113', '#FFF8F2'],
        SO4: ['#FFE29A', '#E8A93A', '#96690E', '#825B0C', '#2a1a4a'],
      };
      const E = [
        { type: 'Combination reaction', kind: '#2E8B57', energy: 'gives out heat', shape: [2, 1], phrase: 'two join into one', mood: 'hot',
          left: [{ cy: 211, at: [[-24, 0, 21, 'Mg'], [24, 0, 21, 'Mg']], name: 'magnesium' },
            { cy: 204, at: [[-15, -8, 19, 'O'], [15, 8, 19, 'O']], name: 'oxygen' }],
          right: [{ cy: 211, at: [[-71, 0, 21, 'Mg'], [-36, 0, 19, 'O'], [35, 0, 21, 'Mg'], [70, 0, 19, 'O']], name: 'magnesium oxide' }],
          say: 'Magnesium burns in oxygen and the white powder magnesium oxide is formed. Two substances join into one product, so this is a combination reaction, and it gives out heat and light.' },
        { type: 'Combination reaction', kind: '#2E8B57', energy: 'gives out a lot of heat', shape: [2, 1], phrase: 'two join into one', mood: 'hot',
          left: [{ cy: 210, at: [[-18, 0, 22, 'Ca'], [18, 0, 19, 'O']], name: 'calcium oxide' },
            { cy: 205, at: [[-24, -12, 15, 'H'], [0, 4, 19, 'O'], [24, -12, 15, 'H']], name: 'water' }],
          right: [{ cy: 200, at: [[0, 0, 22, 'Ca'], [-32, -17, 19, 'O'], [-58, -31, 14, 'H'], [32, -17, 19, 'O'], [58, -31, 14, 'H']], name: 'slaked lime' }],
          say: 'Calcium oxide reacts vigorously with water and makes slaked lime, which is calcium hydroxide. Two substances join into one product: a combination reaction that gives out a large amount of heat.' },
        { type: 'Decomposition reaction', kind: '#C2510E', energy: 'needs heating', shape: [1, 2], phrase: 'one breaks into two', mood: 'heat',
          left: [{ cy: 192, at: [[-37, 3, 21, 'Ca'], [0, 0, 19, 'C'], [16, -26, 15, 'O'], [32, 0, 15, 'O'], [16, 26, 15, 'O']], name: 'calcium carbonate' }],
          right: [{ cy: 210, at: [[-18, 0, 22, 'Ca'], [18, 0, 19, 'O']], name: 'calcium oxide' },
            { cy: 204, at: [[0, 0, 19, 'C'], [-31, 0, 16, 'O'], [31, 0, 16, 'O']], name: 'carbon dioxide' }],
          say: 'On heating, calcium carbonate breaks into calcium oxide and carbon dioxide. One substance breaking into simpler products is a decomposition reaction, and this one happens only when it is heated.' },
        { type: 'Displacement reaction', kind: '#1F6FB8', energy: 'happens in solution', shape: [2, 2], phrase: 'one pushes one out', mood: 'cool',
          left: [{ cy: 211, at: [[0, 0, 21, 'Fe']], name: 'iron' },
            { cy: 211, at: [[-20, 0, 21, 'Cu'], [20, 0, 24, 'SO4']], name: 'copper sulphate' }],
          right: [{ cy: 211, at: [[-20, 0, 21, 'Fe'], [20, 0, 24, 'SO4']], name: 'iron sulphate' },
            { cy: 211, at: [[0, 0, 21, 'Cu']], name: 'copper' }],
          say: 'Iron is more reactive than copper, so iron takes the sulphate from copper sulphate. Iron sulphate forms and copper is left behind: one element displacing another from its compound is a displacement reaction.' },
      ];
      const e = E[Math.max(0, Math.min(3, v.pick | 0))];
      const kids = [s('defs', {}, [
        ...Object.entries(AT).map(([k, [l, f, d]]) => s('radialGradient', { id: `rx-${k}`, cx: '34%', cy: '30%', r: '78%' },
          [s('stop', { offset: '0%', 'stop-color': l }), s('stop', { offset: '62%', 'stop-color': f }), s('stop', { offset: '100%', 'stop-color': d })])),
        s('radialGradient', { id: 'rx-halo' }, [s('stop', { offset: '0%', 'stop-color': '#FFCE62', 'stop-opacity': 0.5 }), s('stop', { offset: '100%', 'stop-color': '#FFCE62', 'stop-opacity': 0 })]),
        s('radialGradient', { id: 'rx-cool' }, [s('stop', { offset: '0%', 'stop-color': '#7FB6E8', 'stop-opacity': 0.4 }), s('stop', { offset: '100%', 'stop-color': '#7FB6E8', 'stop-opacity': 0 })]),
        s('radialGradient', { id: 'rx-pool' }, [s('stop', { offset: '0%', 'stop-color': '#FFD268', 'stop-opacity': 0.85 }), s('stop', { offset: '72%', 'stop-color': '#FFC24D', 'stop-opacity': 0.34 }), s('stop', { offset: '100%', 'stop-color': '#FFC24D', 'stop-opacity': 0 })]),
        s('linearGradient', { id: 'rx-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF3DC' }), s('stop', { offset: '62%', 'stop-color': '#FFFBF0' }), s('stop', { offset: '100%', 'stop-color': '#FFF7E6' })]),
        s('radialGradient', { id: 'rx-poolcool' }, [s('stop', { offset: '0%', 'stop-color': '#8FC4EF', 'stop-opacity': 0.35 }), s('stop', { offset: '100%', 'stop-color': '#8FC4EF', 'stop-opacity': 0 })]),
      ])];
      // the room: a warm wall, and the bench the models stand on
      const top = 236;
      kids.push(R(0, 0, W, top, 'url(#rx-wall)', { w: 0 }), R(0, top, W, H - top, '#E4B983', { w: 0 }), R(0, top, W, 5, '#F3D6AC', { w: 0 }));
      kids.push(s('path', { d: 'M 0 256 Q 150 250 300 256 T 600 254', fill: 'none', stroke: 'rgba(150,100,50,0.13)', 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 0 276 Q 170 282 340 275 T 600 278', fill: 'none', stroke: 'rgba(150,100,50,0.11)', 'stroke-width': 3 }));
      // the light in the room carries the heat: warm behind a reaction that gives heat out, warm over the
      // cluster being heated, cool for the one happening in solution
      if (e.mood === 'hot') kids.push(s('circle', { cx: 320, cy: 196, r: 210, fill: 'url(#rx-halo)' }));
      else if (e.mood === 'heat') kids.push(s('circle', { cx: 110, cy: 200, r: 170, fill: 'url(#rx-halo)' }));
      else kids.push(s('circle', { cx: 300, cy: 190, r: 190, fill: 'url(#rx-cool)' }));
      // the heat itself: light on the bench. Warm light spills round a product that gave heat out, and round a
      // substance hot enough to break up; a cool spill marks the one happening in solution.
      const pool = (cx, rx) => s('ellipse', { cx, cy: 248, rx, ry: 20, fill: 'url(#rx-pool)' });
      if (e.mood === 'hot') kids.push(pool(464, 132));
      else if (e.mood === 'heat') kids.push(pool(137, 116));
      // an atom, drawn as a ball of the modelling kit with its symbol on it
      const ball = (cx, cy, r, key) => {
        const [, , , rim, ink] = AT[key];
        const g = [CIRC(cx, cy, r, `url(#rx-${key})`, { s: rim, w: 2.2 })];
        if (key === 'SO4') {
          g.push(s('text', { x: cx, y: cy + r * 0.28, 'text-anchor': 'middle', 'font-size': r * 0.7, 'font-weight': 700, fill: ink, 'font-family': 'sans-serif' },
            ['SO', s('tspan', { 'font-size': r * 0.5, dy: r * 0.14 }, '4')]));
        } else {
          g.push(T(cx, cy + r * 0.34, key, { z: Math.max(16, r), w: 800, f: ink }));
        }
        return g;
      };
      // the name under a molecule, wrapped at its space rather than run into its neighbour's
      const wrapName = (name) => {
        if (name.length <= 12) return [name];
        const out = [];
        for (const w of name.split(' ')) {
          const last = out.length - 1;
          if (last >= 0 && out[last].length + 1 + w.length <= 11) out[last] += ` ${w}`;
          else out.push(w);
        }
        return out;
      };
      // one side of the bench: the substances laid out with room between them, and a plus where two meet.
      // A name stays on one line unless the side cannot hold it, so the captions under the balls share a baseline.
      const side = (mols, x0, x1, wrap) => {
        const shape = mols.map((m) => {
          const lo = Math.min(...m.at.map((a) => a[0] - a[2])), hi = Math.max(...m.at.map((a) => a[0] + a[2]));
          return { m, mid: (lo + hi) / 2, atW: hi - lo };
        });
        const spanOf = (b, lines) => Math.max(b.atW, Math.max(...lines.map((l) => l.length)) * 11) + 8;
        const blocks = shape.map((b) => {
          const lines = wrap ? wrapName(b.m.name) : [b.m.name];
          return { ...b, lines, span: spanOf(b, lines) };
        });
        const total = blocks.reduce((n, b) => n + b.span, 0) + 26 * (blocks.length - 1);
        let x = x0 + (x1 - x0 - total) / 2;
        const out = [];
        blocks.forEach((b, i) => {
          const cx = x + b.span / 2;
          out.push(s('g', { class: 'rx-mol' }, [
            s('ellipse', { cx, cy: 234, rx: b.span / 2 - 2, ry: 6, fill: 'rgba(96,54,16,0.22)' }),
            ...b.m.at.flatMap(([dx, dy, r, k]) => ball(cx - b.mid + dx, b.m.cy + dy, r, k)),
            ...b.lines.map((ln, j) => T(cx, b.lines.length === 1 ? 269 : 258 + j * 21, ln, { z: 19, w: 600, f: '#5b4a2e' })),
          ]));
          if (i < blocks.length - 1) out.push(T(x + b.span + 13, 267, '+', { z: 23, w: 700, f: '#7a6448' }));
          x += b.span + 26;
        });
        return { out, from: blocks.length ? x0 + (x1 - x0 - total) / 2 : x0, to: x - 26, centre: (x0 + x1) / 2 };
      };
      // reactants on the left, products on the right, and an arrow where the change happens
      const widest = (mols, x0, x1) => mols.reduce((n, m) => {
        const lo = Math.min(...m.at.map((a) => a[0] - a[2])), hi = Math.max(...m.at.map((a) => a[0] + a[2]));
        return n + Math.max(hi - lo, m.name.length * 11) + 8;
      }, 0) + 26 * (mols.length - 1) > x1 - x0 - 4;
      const wrap = widest(e.left, 24, 248) || widest(e.right, 348, 580);
      const lft = side(e.left, 24, 248, wrap), rgt = side(e.right, 348, 580, wrap);
      kids.push(T((lft.from + lft.to) / 2, 138, 'reactants', { z: 19, w: 700, f: '#6b5a8a' }),
        T((rgt.from + rgt.to) / 2, 138, 'products', { z: 19, w: 700, f: '#6b5a8a' }));
      kids.push(...lft.out, ...rgt.out);
      const shaft = 'M 262 198 L 310 198 L 310 189 L 334 202 L 310 215 L 310 206 L 262 206 Z';
      kids.push(s('path', { d: shaft, fill: 'rgba(60,40,90,0.16)', stroke: 'none', transform: 'translate(1,3)' }));
      kids.push(s('path', { d: shaft, fill: '#3a2b5e', stroke: '#3a2b5e', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
      // what kind of change it is, on the wall; how many things went in and came out, in the panel
      kids.push(T(24, 46, e.type, { z: 21, w: 700, a: 'start', f: e.kind }));
      kids.push(T(24, 78, e.energy, { z: 18, w: 600, a: 'start', f: '#5b4a7a' }));
      kids.push(R(342, 14, 236, 92, '#EBD9BC', { w: 0, r: 18 }), R(342, 10, 236, 92, '#FFFFFF', { w: 3, s: '#E6DAC0', r: 18 }));
      kids.push(T(460, 36, 'substances', { z: 17, w: 600, f: '#8a7aa8' }));
      kids.push(T(406, 76, String(e.shape[0]), { z: 31, w: 700, f: e.kind }), T(514, 76, String(e.shape[1]), { z: 31, w: 700, f: e.kind }));
      kids.push(L(432, 68, 478, 68, e.kind, 4), s('path', { d: 'M 484 68 l -9 -5 l 0 10 Z', fill: e.kind, stroke: e.kind, 'stroke-width': 1 }));
      kids.push(T(460, 97, e.phrase, { z: 18, w: 600, f: '#5b4a7a' }));
      return { kids, say: e.say };
    },
  },
  masskeep: {
    subject: 'science', about: 'A flask of vinegar and baking soda on a digital balance, before the reaction, with the flask open so gas escapes, and with a balloon trapping the gas. The reading falls when the gas escapes and stays the same when it is trapped, so mass is conserved. For conservation of mass, open and closed systems, gas produced in a reaction.',
    sliders: [['pick', 'Set up the flask', 0, 2, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ pick: ['before the reaction', 'after, flask open', 'after, gas trapped'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const mass = [250.0, 248.6, 250.0][v.pick] || 250.0;
      const label = ['Before the reaction', 'After, flask open', 'After, gas trapped'][v.pick] || 'Before the reaction';
      const trapped = v.pick === 2, running = v.pick > 0;
      const kids = [
        R(120, 214, 360, 52, '#37474f', { w: 3, r: 6 }),
        R(150, 198, 300, 18, '#cfd8dc', { w: 3, r: 4 }),
        T(300, 246, 'digital balance', { z: 16, w: 600, f: '#eceff1' }),
      ];
      kids.push(R(400, 30, 170, 66, '#12321e', { w: 3, r: 8 }), T(485, 60, `${mass.toFixed(1)} g`, { z: 26, f: '#7dff9b' }), T(485, 84, label, { z: 16, w: 600, f: '#b9f6ca' }));
      kids.push(s('path', { d: 'M 262 104 L 262 140 L 214 190 Q 206 198 218 198 L 382 198 Q 394 198 386 190 L 338 140 L 338 104 Z', fill: '#e3f2fd', stroke: INK, 'stroke-width': 4 }));
      kids.push(s('path', { d: 'M 248 150 L 240 193 L 360 193 L 352 150 Z', fill: '#b9e6fb', stroke: 'none' }));
      kids.push(R(258, 92, 84, 14, '#d7ccc8', { w: 3, r: 4 }));
      kids.push(T(300, 176, 'vinegar + baking soda', { z: 16, w: 600, f: '#134a86' }));
      if (running) for (const [bx, by, br] of [[282, 166, 5], [314, 158, 4], [296, 148, 6], [320, 176, 4], [272, 154, 4]]) kids.push(CIRC(bx, by, br, 'none', { s: '#90caf9', w: 2 }));
      if (trapped) {
        kids.push(s('path', { d: 'M 300 92 L 300 78', stroke: INK, 'stroke-width': 3 }));
        kids.push(s('ellipse', { cx: 300, cy: 54, rx: 26, ry: 30, fill: C.o, stroke: INK, 'stroke-width': 3 }));
        kids.push(s('path', { d: 'M 300 84 l -7 10 l 14 0 Z', fill: C.o, stroke: INK, 'stroke-width': 2 }));
        kids.push(T(300, 58, 'gas', { z: 16, f: '#fff' }));
      } else if (running) {
        kids.push(L(300, 88, 300, 52, '#90caf9', 3), s('path', { d: 'M 300 50 l -8 12 l 16 0 Z', fill: '#90caf9', stroke: '#90caf9', 'stroke-width': 1 }));
        kids.push(T(300, 40, 'carbon dioxide escapes', { z: 16, w: 600, f: '#1f6fb8' }));
      }
      const say = v.pick === 0
        ? 'The balance reads 250.0 g with the vinegar and baking soda in the flask, before anything happens.'
        : v.pick === 1
          ? 'The reaction made carbon dioxide. With the flask open the gas leaves, so the balance now reads 248.6 g. Nothing was destroyed: the missing mass is the gas in the air.'
          : 'With a balloon over the neck the carbon dioxide cannot escape. The balance still reads 250.0 g, so the mass before and after the reaction is the same.';
      return { kids, say };
    },
  },
  linegraph: {
    subject: 'maths', about: 'A straight line y = m x + c on a coordinate grid, with a rise-over-run step. m is the slope (steepness) and c is where the line crosses the y-axis. For graphs of linear equations, slope, coordinate geometry, y = mx + c.',
    sliders: [['m', 'Slope (m)', -4, 4, 0.5, 1], ['c', 'Crosses the y-axis at (c)', -3, 3, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'c' ? `crosses the y-axis at ${v.c}` : `slope ${v.m}`),
    draw(v) {
      const u = 34, P = plane(-8, 8, -4, 4, u, 300, 150), { X, Y } = P, m = v.m, c = v.c;
      const sp = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : `${num(m)}x`;
      const eq = sp && c ? `${sp} ${signed(c)}` : sp || String(num(c));
      const kids = [...P.kids, ...clipTo('xp-line', X(-8), Y(4), 16 * u, 8 * u, [L(X(-8), Y(-8 * m + c), X(8), Y(8 * m + c), C.o, 6)])];
      if (m !== 0) kids.push(L(X(0), Y(c), X(1), Y(c), C.b, 4, { 'stroke-dasharray': '6 5' }), L(X(1), Y(c), X(1), Y(c + m), C.g, 5), T(X(0.5), Y(c) + (m > 0 ? 22 : -10), '1', { z: 16, f: C.b }), T(X(1) + 8, Math.max(16, Math.min(286, Y(c + m / 2) + 5)), `${num(Math.abs(m))} ${m > 0 ? 'up' : 'down'}`, { z: 15, f: '#058a68', a: 'start' }));
      kids.push(CIRC(X(0), Y(c), 7, C.y, { w: 3 }));
      return { kids, say: `y = ${eq}. ${m === 0 ? 'The slope is 0, so the line is flat.' : `For every 1 step right, the line goes ${num(Math.abs(m))} ${m > 0 ? 'up' : 'down'}.`} It crosses the y-axis at ${num(c)}.` };
    },
  },
  parabola: {
    steppers: true,
    subject: 'maths', about: 'A parabola y = a(x - h)^2 + k. a opens it up or down and makes it wide or narrow, h slides it sideways, k lifts it. Shows the vertex, the axis of symmetry and where it crosses the x-axis. For quadratic equations, quadratic graphs, squares, roots.',
    sliders: [['a', 'Opening (a)', -2, 2, 0.5, 1], ['h', 'Slide right (h)', -4, 4, 1, 0], ['k', 'Lift up (k)', -4, 4, 1, -2]],
    draw(v) {
      const u = 26, P = plane(-10, 10, -4, 7, u, 300, 190), { X, Y } = P, { a, h, k } = v, pts = [];
      for (let x = -10; x <= 10.001; x += 0.2) pts.push(`${X(x).toFixed(1)},${Y(a * (x - h) ** 2 + k).toFixed(1)}`);
      const kids = [...P.kids, ...clipTo('xp-par', X(-10), Y(7), 20 * u, 11 * u, [s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.p, 'stroke-width': 6, 'stroke-linejoin': 'round' })])];
      const hx = h === 0 ? 'x' : `(x ${h < 0 ? '+' : '-'} ${Math.abs(h)})`;
      let say;
      if (a === 0) say = `With a = 0 there is no curve: y = ${num(k)}, a flat line.`;
      else {
        kids.push(L(X(h), Y(7), X(h), Y(-4), C.o, 2.5, { 'stroke-dasharray': '7 6' }), CIRC(X(h), Y(k), 7, C.y, { w: 3 }));
        const d = -k / a, sq = Math.sqrt(Math.max(d, 0)); let roots;
        if (d > 1e-9) { kids.push(CIRC(X(h - sq), Y(0), 6, C.g, { w: 2.5 }), CIRC(X(h + sq), Y(0), 6, C.g, { w: 2.5 })); roots = `It crosses the x-axis at x = ${num(h - sq)} and x = ${num(h + sq)}.`; }
        else if (Math.abs(d) <= 1e-9) { kids.push(CIRC(X(h), Y(0), 6, C.g, { w: 2.5 })); roots = `It just touches the x-axis at x = ${num(h)}.`; }
        else roots = 'It never reaches the x-axis, so there are no roots.';
        say = `y = ${a === 1 ? '' : a === -1 ? '-' : num(a)}${hx === 'x' ? 'x²' : `${hx}²`}${k ? ` ${signed(k)}` : ''}. It opens ${a > 0 ? 'upwards' : 'downwards'}, the vertex is (${h}, ${k}). ${roots}`;
      }
      return { kids, say };
    },
  },
  pythagoras: {
    subject: 'maths', about: 'A right-angled triangle with a square drawn on each side. The two small squares always add up to the big one: a^2 + b^2 = c^2. For the Pythagoras theorem, squares and square roots, right triangles, areas.',
    sliders: [['a', 'Short side a', 1, 8, 1, 3], ['b', 'Short side b', 1, 8, 1, 4]],
    draw(v) {
      const { a, b } = v, u = Math.min(24, 560 / (2 * a + b), 280 / (a + 2 * b)), c = Math.hypot(a, b), rx = 300 - (b * u) / 2, ry = 150 + (a * u) / 2, au = a * u, bu = b * u;
      const kids = [], poly = (pts, f) => s('polygon', { points: pts.map((p) => p.join(',')).join(' '), fill: f, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' });
      kids.push(poly([[rx, ry], [rx, ry - au], [rx - au, ry - au], [rx - au, ry]], C.sky), poly([[rx, ry], [rx + bu, ry], [rx + bu, ry + bu], [rx, ry + bu]], '#ffe3a3'));
      kids.push(poly([[rx, ry - au], [rx + bu, ry], [rx + bu + au, ry - bu], [rx + au, ry - au - bu]].map(([x, y], i) => (i === 3 ? [rx + au, ry - au - bu] : i === 2 ? [rx + bu + au, ry - bu] : [x, y])), '#c9f0dc'));
      for (let i = 1; i < a; i++) { kids.push(L(rx - i * u, ry, rx - i * u, ry - au, INK, 0.8, { opacity: 0.35 }), L(rx, ry - i * u, rx - au, ry - i * u, INK, 0.8, { opacity: 0.35 })); }
      for (let i = 1; i < b; i++) { kids.push(L(rx + i * u, ry, rx + i * u, ry + bu, INK, 0.8, { opacity: 0.35 }), L(rx, ry + i * u, rx + bu, ry + i * u, INK, 0.8, { opacity: 0.35 })); }
      kids.push(poly([[rx, ry], [rx + bu, ry], [rx, ry - au]], C.cream), R(rx, ry - 12, 12, 12, 'none', { w: 2 }));
      kids.push(T(rx - au / 2, ry - au / 2 + 6, `${a * a}`, { z: 20 }), T(rx + bu / 2, ry + bu / 2 + 6, `${b * b}`, { z: 20 }), T(rx + (bu + au) / 2 + 0, ry - (au + bu) / 2 - 0 + 6 + (au - bu) / 2 * 0, `${num(a * a + b * b)}`, { z: 22 }));
      const whole = Math.abs(c - Math.round(c)) < 1e-9;
      return { kids, say: `${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}. So the long side c has c² = ${a * a + b * b}, and c = ${whole ? Math.round(c) : `about ${num(c, 2)}`}.${whole ? ` ${a}, ${b}, ${Math.round(c)} is a Pythagorean triple!` : ''}` };
    },
  },
  trig: {
    subject: 'maths', about: 'A right triangle inside a circle of radius 1 whose angle you turn from 0 to 90 degrees. The height is sin, the width is cos, and tan is the length of the line standing on the right edge. For trigonometry, sine, cosine, tangent, trigonometric ratios, angles of elevation.',
    sliders: [['t', 'Angle in degrees', 0, 90, 5, 30]],
    draw(v) {
      const r = 120, cx = 150, cy = 215, th = rad(v.t), px = cx + r * Math.cos(th), py = cy - r * Math.sin(th), sin = Math.sin(th), cos = Math.cos(th), tan = v.t === 90 ? null : Math.tan(th);
      const kids = [s('path', { d: `M ${cx + r} ${cy} A ${r} ${r} 0 0 0 ${cx} ${cy - r}`, fill: 'none', stroke: '#c9b8e8', 'stroke-width': 3 }), L(cx - 10, cy, cx + r + 40, cy, INK, 3), L(cx, cy + 10, cx, cy - r - 25, INK, 3), L(cx + r, cy, cx + r, cy - r - 30, '#c9b8e8', 2, { 'stroke-dasharray': '5 5' })];
      kids.push(s('polygon', { points: `${cx},${cy} ${px},${cy} ${px},${py}`, fill: C.cream, stroke: 'none' }), L(cx, cy, px, cy, C.g, 7), L(px, cy, px, py, C.o, 7), L(cx, cy, px, py, INK, 4));
      if (tan !== null && v.t > 0) kids.push(L(cx + r, cy, cx + r, Math.max(cy - r * tan, cy - r - 30), C.b, 7));
      kids.push(CIRC(px, py, 8, C.y, { w: 3 }), s('path', { d: `M ${cx + 34} ${cy} A 34 34 0 0 0 ${cx + 34 * Math.cos(th)} ${cy - 34 * Math.sin(th)}`, fill: 'none', stroke: INK, 'stroke-width': 3 }));
      kids.push(T(370, 100, `sin ${v.t}° = ${num(sin, 3)}`, { a: 'start', f: '#d9531e', z: 22 }), T(370, 150, `cos ${v.t}° = ${num(cos, 3)}`, { a: 'start', f: '#058a68', z: 22 }), T(370, 200, `tan ${v.t}° = ${tan === null ? 'not defined' : num(tan, 3)}`, { a: 'start', f: '#1f63d9', z: 22 }));
      kids.push(T(370, 240, 'height  ·  width  ·  steepness', { a: 'start', z: 15, w: 600, f: '#6b5a8a' }));
      return { kids, say: `At ${v.t}°: sin (the height) is ${num(sin, 3)}, cos (the width) is ${num(cos, 3)}${tan === null ? ', and tan is not defined because the line goes straight up' : `, and tan (the steepness) is ${num(tan, 3)}`}. Notice sin² + cos² = ${num(sin * sin + cos * cos, 2)}.` };
    },
  },
  probability: {
    subject: 'maths', about: 'Flipping a coin or rolling a die many times, with a graph of the fraction of times the event happens settling towards the true chance. Param kind is "coin" (chance of heads is 1/2) or "dice" (chance of a six is 1/6). For probability, chance, experiments, fairness.',
    params: { kind: 'coin' },
    sliders: [['n', 'Number of tries', 5, 500, 5, 10]],
    draw(v, p) {
      const dice = p.kind === 'dice', sides = dice ? 6 : 2, rnd = seeded(2026), hit = [];
      for (let i = 0; i < 500; i++) hit.push(Math.floor(rnd() * sides) === 0 ? 1 : 0);
      const X = (i) => 50 + (i / v.n) * 520, Y = (f) => 260 - f * 220, pr = 1 / sides, kids = [L(50, Y(0), 575, Y(0), INK, 3), L(50, Y(0), 50, Y(1), INK, 3), L(50, Y(pr), 575, Y(pr), C.o, 3, { 'stroke-dasharray': '8 6' }), T(560, Y(pr) - 10, dice ? 'true chance 1/6' : 'true chance 1/2', { a: 'end', z: 16, f: '#d9531e' }), T(34, Y(1) + 5, '1', { z: 16, a: 'end' }), T(34, Y(0) + 5, '0', { z: 16, a: 'end' }), T(310, 290, 'number of tries', { z: 16, w: 600, f: '#6b5a8a' }), T(570, 278, v.n, { z: 16, a: 'end' })];
      let h = 0; const pts = [];
      for (let i = 0; i < v.n; i++) { h += hit[i]; pts.push(`${X(i + 1).toFixed(1)},${Y(h / (i + 1)).toFixed(1)}`); }
      kids.push(s('polyline', { points: pts.join(' '), fill: 'none', stroke: C.b, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      const frac = h / v.n;
      return { kids, say: `After ${v.n} ${dice ? 'rolls' : 'flips'}: ${h} ${dice ? 'sixes' : 'heads'}, which is ${num(frac, 3)} of the tries. The true chance is ${dice ? '1/6 = 0.167' : '1/2 = 0.5'}. The more you try, the closer the blue line gets to it.` };
    },
  },
  similar: {
    subject: 'maths', about: 'A small triangle with sides 3, 4 and 5 and a bigger copy made by a scale factor. Lengths grow by the scale factor, angles stay the same, and the area grows by the scale factor squared. For similar figures, scaling, enlargement, ratio and proportion, similar triangles.',
    sliders: [['k', 'Scale factor', 0.5, 3, 0.5, 2]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'k' ? `${v.k} times as big` : String(v[key])),
    draw(v) {
      const u = 16, k = v.k, x0 = 40, y0 = 268, tri = (x, sc, f) => s('polygon', { points: `${x},${y0} ${x + 4 * u * sc},${y0} ${x},${y0 - 3 * u * sc}`, fill: f, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' });
      const x1 = 200, kids = [tri(x0, 1, C.sky), tri(x1, k, '#ffe3a3'), R(x0, y0 - 12, 12, 12, 'none', { w: 2 }), R(x1, y0 - 12, 12, 12, 'none', { w: 2 }),
        T(x0 + 2 * u, y0 + 20, '4', { z: 15 }), T(x0 - 14, y0 - 1.5 * u, '3', { z: 15 }), T(x0 + 2.4 * u + 8, y0 - 1.5 * u - 6, '5', { z: 15 }),
        T(x1 + 2 * u * k, y0 + 20, num(4 * k), { z: 15 }), T(x1 - 18, y0 - 1.5 * u * k, num(3 * k), { z: 15 }), T(x1 + 2 * u * k + 10, y0 - 1.5 * u * k - 8, num(5 * k), { z: 15 })];
      return { kids, say: `Every length is ${num(k)} times as long (3, 4, 5 become ${num(3 * k)}, ${num(4 * k)}, ${num(5 * k)}), and every angle stays the same. The area is ${num(k)} × ${num(k)} = ${num(k * k)} times as big: ${num(6 * k * k)} instead of 6.` };
    },
  },
  circle: {
    subject: 'maths', about: 'A circle whose radius you change, with its circumference unrolled next to the diameter to show the circumference is a little more than 3 diameters (pi). Shows circumference and area. For circles, pi, circumference, area of a circle, radius and diameter.',
    sliders: [['r', 'Radius', 1, 8, 1, 4]],
    draw(v) {
      const u = 9, r = v.r, d = 2 * r * u, cx = 300, cy = 100, total = Math.PI * d, x0 = (600 - total) / 2, kids = [CIRC(cx, cy, r * u, C.sky, { w: 4 }), L(cx - r * u, cy, cx + r * u, cy, C.o, 5), CIRC(cx, cy, 5, INK)];
      kids.push(T(cx, cy - 8, `${2 * r}`, { z: 16, f: '#d9531e' }));
      const cols = [C.y, C.g, C.b];
      for (let i = 0; i < 3; i++) kids.push(R(x0 + i * d, 215, d, 34, cols[i], { w: 3 }), T(x0 + i * d + d / 2, 238, 'd', { z: 17 }));
      kids.push(R(x0 + 3 * d, 215, (Math.PI - 3) * d, 34, C.p, { w: 3 }), T(300, 275, `circumference = ${num(2 * Math.PI * r, 1)}  (3 diameters and a bit more)`, { z: 15, w: 600 }));
      return { kids, say: `Radius ${r}, diameter ${2 * r}. Circumference = 2 × π × ${r} ≈ ${num(2 * Math.PI * r, 1)}, a bit more than 3 diameters. Area = π × ${r}² ≈ ${num(Math.PI * r * r, 1)}.` };
    },
  },
  dotplot: {
    steppers: true,
    subject: 'maths', about: 'Five numbers as dots on a number line from 0 to 10, with the mean (balance point) and the median (middle value) marked, and the range. Change any number and watch what moves. For data handling, statistics, mean, median, mode, range, average.',
    sliders: [['v1', 'Number 1', 0, 10, 1, 2], ['v2', 'Number 2', 0, 10, 1, 4], ['v3', 'Number 3', 0, 10, 1, 5], ['v4', 'Number 4', 0, 10, 1, 6], ['v5', 'Number 5', 0, 10, 1, 8]],
    draw(v) {
      const vals = [v.v1, v.v2, v.v3, v.v4, v.v5], sorted = [...vals].sort((x, y) => x - y), mean = vals.reduce((x, y) => x + y, 0) / 5, med = sorted[2], X = (n) => 50 + n * 50, y = 190;
      const kids = [L(X(0), y, X(10), y, INK, 4)];
      for (let n = 0; n <= 10; n++) kids.push(L(X(n), y - 7, X(n), y + 7, INK, 2), T(X(n), y + 30, n, { z: 15 }));
      const seen = {};
      for (const val of sorted) { seen[val] = (seen[val] || 0) + 1; kids.push(CIRC(X(val), y - 20 - (seen[val] - 1) * 34, 15, C.b, { w: 3 })); }
      kids.push(CIRC(X(med), y - 20 - ((seen[med] || 1) - 1) * 34, 20, 'none', { s: C.y, w: 5 }), s('polygon', { points: `${X(mean)},${y + 40} ${X(mean) - 14},${y + 70} ${X(mean) + 14},${y + 70}`, fill: C.o, stroke: INK, 'stroke-width': 3 }), T(X(mean), y + 90, 'mean', { z: 14, f: '#d9531e' }));
      return { kids, say: `Numbers in order: ${sorted.join(', ')}. Mean = ${num(vals.reduce((x, y2) => x + y2, 0))} ÷ 5 = ${num(mean, 2)} (the balance point). Median = ${med} (the middle one, ringed). Range = ${sorted[4]} − ${sorted[0]} = ${sorted[4] - sorted[0]}.` };
    },
  },
  squarecube: {
    subject: 'maths', about: 'A square grid of n by n and a cube built from n by n by n small cubes, with the counts. For perfect squares, perfect cubes, squares and square roots, cubes and cube roots, powers, exponents.',
    sliders: [['n', 'Side length n', 1, 7, 1, 3]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'n' ? `side ${v.n}` : String(v[key])),
    draw(v) {
      const n = v.n, E = 100, dx = E * 0.866, dy = E * 0.5, cx = 430, cy = 255, kids = [], gx = 70, gy = 100, cell = E / n;
      kids.push(R(gx, gy, E, E, C.sky, { w: 3 }));
      for (let i = 1; i < n; i++) kids.push(L(gx + i * cell, gy, gx + i * cell, gy + E, INK, 1.2), L(gx, gy + i * cell, gx + E, gy + i * cell, INK, 1.2));
      const P = (x, y) => `${(cx + x).toFixed(1)},${(cy - y).toFixed(1)}`;
      kids.push(s('polygon', { points: [P(0, 0), P(dx, dy), P(dx, dy + E), P(0, E)].join(' '), fill: '#ffe3a3', stroke: INK, 'stroke-width': 3 }), s('polygon', { points: [P(0, 0), P(-dx, dy), P(-dx, dy + E), P(0, E)].join(' '), fill: C.sky, stroke: INK, 'stroke-width': 3 }), s('polygon', { points: [P(0, E), P(dx, dy + E), P(0, 2 * dy + E), P(-dx, dy + E)].join(' '), fill: '#c9f0dc', stroke: INK, 'stroke-width': 3 }));
      for (let i = 1; i < n; i++) {
        const f = i / n;
        kids.push(L(cx + dx * f, cy - dy * f, cx + dx * f, cy - dy * f - E, INK, 1.2), L(cx, cy - E * f, cx + dx, cy - dy - E * f, INK, 1.2));
        kids.push(L(cx - dx * f, cy - dy * f, cx - dx * f, cy - dy * f - E, INK, 1.2), L(cx, cy - E * f, cx - dx, cy - dy - E * f, INK, 1.2));
        kids.push(L(cx + dx * f, cy - dy * f - E, cx + dx * f - dx, cy - dy * f - E - dy, INK, 1.2), L(cx - dx * f, cy - dy * f - E, cx - dx * f + dx, cy - dy * f - E - dy, INK, 1.2));
      }
      kids.push(T(gx + E / 2, gy + E + 28, `${n} × ${n} = ${n * n}`, { z: 20 }), T(cx, cy + 32, `${n} × ${n} × ${n} = ${n ** 3}`, { z: 20 }));
      return { kids, say: `A square with side ${n} has ${n}² = ${n * n} small squares, so ${n * n} is a perfect square and its square root is ${n}. A cube with side ${n} has ${n}³ = ${n ** 3} small cubes, so ${n ** 3} is a perfect cube and its cube root is ${n}.` };
    },
  },
  ap: {
    steppers: true,
    subject: 'maths', about: 'An arithmetic progression drawn as bars: first term a, common difference d, and how many terms. Shows each term, the nth term a + (n - 1)d and the sum of the terms. For arithmetic progressions, sequences and series, nth term, sum of n terms.',
    sliders: [['a', 'First term (a)', -5, 10, 1, 2], ['d', 'Difference (d)', -3, 5, 1, 3], ['n', 'Number of terms (n)', 1, 10, 1, 5]],
    draw(v) {
      const { a, d, n } = v, terms = Array.from({ length: n }, (_, i) => a + i * d);
      const vmax = Math.max(0, ...terms), vmin = Math.min(0, ...terms), last = terms[n - 1];
      const ord = (m) => `${m}${m === 1 ? 'st' : m === 2 ? 'nd' : m === 3 ? 'rd' : 'th'}`;
      // A staircase of stone steps on a grassy bank: each term is a step, and every
      // step up (or down, into the earth for a negative term) is the same difference.
      // The ground line is zero, so a term below it is drawn under the bank.
      const y0 = vmin === 0 ? 252 : vmax === 0 ? 118 : 190;
      const k = Math.min(vmax ? (y0 - 136) / vmax : 99, vmin ? (252 - y0) / -vmin : 99, 34);
      const slot = Math.min(96, 548 / n), bw = Math.min(58, slot - 14), x0 = (600 - n * slot) / 2;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'ap-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#CDEBFF' }), s('stop', { offset: '100%', 'stop-color': '#FFF3D6' })]),
        s('linearGradient', { id: 'ap-stone', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#E8DCC4' }), s('stop', { offset: '100%', 'stop-color': '#C4A87E' })]),
        s('linearGradient', { id: 'ap-earth', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#D9A866' }), s('stop', { offset: '100%', 'stop-color': '#A96F38' })]),
      ])];
      kids.push(R(0, 0, W, y0, 'url(#ap-sky)', { w: 0 }));
      for (const [cx, cy] of [[52, 42], [548, 36]]) {
        kids.push(s('ellipse', { cx, cy, rx: 34, ry: 15, fill: '#FFFFFF', opacity: 0.85 }));
        kids.push(s('ellipse', { cx: cx + 22, cy: cy + 6, rx: 26, ry: 12, fill: '#FFFFFF', opacity: 0.85 }));
      }
      if (y0 > 170) {
        kids.push(s('path', { d: `M 0 ${y0} Q 120 ${y0 - 52} 270 ${y0} Z`, fill: '#A9CD8B', opacity: 0.55 }));
        kids.push(s('path', { d: `M 330 ${y0} Q 470 ${y0 - 44} 600 ${y0} Z`, fill: '#A9CD8B', opacity: 0.4 }));
      }
      kids.push(R(0, y0, W, H - y0, 'url(#ap-earth)', { w: 0 }));
      kids.push(R(0, y0, W, 11, '#77A259', { w: 0 }));
      kids.push(L(0, y0, W, y0, '#4E7A3A', 2.6));
      for (let gy = y0 + 34; gy < H - 8; gy += 30)
        kids.push(s('path', { d: `M 8 ${gy} q 140 -3 292 0 t 292 0`, fill: 'none', stroke: '#7A4A1E', 'stroke-width': 1.4, opacity: 0.22 }));
      if (n <= 5 && y0 > 170) for (const tx of [32, 568]) {
        kids.push(R(tx - 4, y0 - 34, 8, 34, '#8A5A2B', { w: 2, r: 3 }));
        kids.push(CIRC(tx, y0 - 52, 21, '#77A259', { w: 2.4 }), CIRC(tx - 15, y0 - 38, 14, '#A9CD8B', { w: 2.2 }), CIRC(tx + 15, y0 - 38, 14, '#A9CD8B', { w: 2.2 }));
      }
      terms.forEach((t, i) => {
        const cx = x0 + (i + 0.5) * slot, x = cx - bw / 2;
        const h = t === 0 ? 12 : Math.max(12, Math.abs(t) * k);
        const top = t >= 0 ? y0 - h : y0, bottom = t >= 0 ? y0 : y0 + h;
        if (t >= 0) kids.push(s('ellipse', { cx, cy: y0 + 7, rx: bw / 2 + 7, ry: 5, fill: '#7A4A1E', opacity: 0.18 }));
        kids.push(R(x, top, bw, h, t >= 0 ? 'url(#ap-stone)' : '#B9834A', { w: 2.4, r: 9 }));
        for (let ly = top + 26; ly < bottom - 12; ly += 26) kids.push(L(x + 7, ly, x + bw - 7, ly, '#8A6A42', 1.6, { opacity: 0.35 }));
        // A grassy cap on a step above ground; a term under the bank gets a dark cap at its foot.
        if (t >= 0) kids.push(R(x - 4, top - 7, bw + 8, 15, '#77A259', { w: 2.4, r: 7 }));
        else kids.push(R(x - 4, bottom - 8, bw + 8, 15, '#7A4A1E', { w: 2.4, r: 7 }));
        const label = String(t), pw = 18 + label.length * 12, cy = t >= 0 ? top - 30 : bottom + 30;
        kids.push(R(cx - pw / 2, cy - 15, pw, 30, 'rgba(255,255,255,0.95)', { w: 2.2, r: 15 }));
        kids.push(T(cx, cy + 7, label, { z: 20 }));
      });
      // The read-out gets its own panel: the term being asked for, big, and the rule under it.
      kids.push(R(150, 12, 300, 74, 'rgba(255,255,255,0.94)', { w: 2.4, s: '#E3DCCB', r: 16 }));
      kids.push(T(300, 48, `${ord(n)} term = ${last}`, { z: 30 }));
      kids.push(T(300, 74, `a = ${a}  ·  ${d === 0 ? 'same every step' : `${signed(d)} each step`}`, { z: 19, w: 600, f: '#5A4A6A' }));
      const sum = (n / 2) * (2 * a + (n - 1) * d), par = (m) => (m < 0 ? `(${m})` : `${m}`);
      return { kids, say: `Terms: ${terms.join(', ')}. Each term ${d === 0 ? 'stays the same' : `${d > 0 ? 'adds' : 'takes away'} ${Math.abs(d)}`}. The ${ord(n)} term = ${a} + (${n} − 1) × ${par(d)} = ${last}. Sum of the ${n} term${n === 1 ? '' : 's'} = ${n}/2 × (${a} + ${par(last)}) = ${num(sum)}.` };
    },
  },
  triarea: {
    steppers: true,
    subject: 'maths', about: 'A triangle whose top corner slides along a line parallel to the base, so the shape changes but the area stays the same, next to the rectangle of the same base and height that is twice as big. For area of a triangle, base and height, area of parallelograms and triangles.',
    sliders: [['b', 'Base', 2, 10, 1, 6], ['h', 'Height', 2, 6, 1, 4], ['p', 'Slide the top corner', -4, 12, 1, 3]],
    draw(v) {
      const { b, h, p } = v, u = 26, minX = Math.min(0, p), maxX = Math.max(b, p), x0 = 300 - ((minX + maxX) / 2) * u, y0 = 250, X = (x) => x0 + x * u, Y = (y) => y0 - y * u;
      const kids = [R(X(0), Y(h), b * u, h * u, 'none', { w: 2.5, s: '#c9b8e8', x: { 'stroke-dasharray': '8 6' } }), L(X(Math.min(-4, minX) - 0.5), Y(h), X(Math.max(maxX, 12) + 0.5), Y(h), C.o, 2.5, { 'stroke-dasharray': '4 6' }),
        s('polygon', { points: `${X(0)},${Y(0)} ${X(b)},${Y(0)} ${X(p)},${Y(h)}`, fill: '#ffe3a3', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }), L(X(p), Y(h), X(p), Y(0), C.g, 3, { 'stroke-dasharray': '6 5' }), CIRC(X(p), Y(h), 8, C.y, { w: 3 }),
        T(X(b / 2), Y(0) + 24, `base ${b}`, { z: 15 }), T(X(p) + 10, Y(h / 2), `height ${h}`, { z: 15, a: 'start', f: '#058a68' })];
      return { kids, say: `Area of the triangle = ½ × base × height = ½ × ${b} × ${h} = ${num((b * h) / 2)} square units, exactly half of the rectangle (${b * h}). Slide the top corner along the dashed line: the shape changes but the area does not.` };
    },
  },
  quadtile: {
    steppers: true,
    subject: 'maths', about: 'One quadrilateral you reshape with sliders, its four angles added up to 360, and then copies of the same four-sided shape fitted edge to edge all around it with no gaps or overlaps. For quadrilaterals, the angle sum of a quadrilateral, tiling and tessellation, 4-gons, parallelograms and the midpoint theorem.',
    // Chip labels stay short enough to sit on one line in the 2x2 tray at 390 wide (the old "Push the top corner
    // sideways" and "Move the right corner" wrapped and added a line to each row of chips, pushing Next 23 px
    // under an 844 phone on all four quadtile cards, #505).
    sliders: [['push', 'Push top corner', -3, 3, 1, 1], ['lift', 'Lift top corner', 2, 6, 1, 4], ['wide', 'Move right corner', 5, 9, 1, 7], ['tiles', 'Fit copies around it', 0, 2, 1, 1]],
    draw(v) {
      const cx = v.wide, cy = v.lift, dx = v.push;
      const base = [[0, 0], [8, 0], [cx, cy], [dx, cy * 0.7]];
      const cen = (q) => [q.reduce((t, p) => t + p[0], 0) / 4, q.reduce((t, p) => t + p[1], 0) / 4];
      const turn = (q, m) => q.map(([x, y]) => [2 * m[0] - x, 2 * m[1] - y]);
      const seen = new Map(), key = (q) => { const c = cen(q); return `${Math.round(c[0] * 20)}:${Math.round(c[1] * 20)}`; };
      let ring = [base]; seen.set(key(base), base);
      for (let k = 0; k < v.tiles; k++) {
        const next = [];
        for (const q of ring) for (let i = 0; i < 4; i++) {
          const a = q[i], b = q[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nq = turn(q, m);
          if (!seen.has(key(nq))) { seen.set(key(nq), nq); next.push(nq); }
        }
        ring = next;
      }
      const all = [...seen.values()], xs = all.flat().map((p) => p[0]), ys = all.flat().map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const u = Math.min(540 / (maxX - minX || 1), 250 / (maxY - minY || 1));
      const ox = 300 - ((minX + maxX) / 2) * u, oy = 158 + ((minY + maxY) / 2) * u;
      const X = (x) => ox + x * u, Y = (y) => oy - y * u;
      const pts = (q) => q.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
      const fills = ['#ffe3a3', '#cfe8ff', '#d9f2e3', '#ffe0ea', '#e6ddff', '#fff0c2'];
      const kids = [];
      all.forEach((q, i) => { if (q !== base) kids.push(s('polygon', { points: pts(q), fill: fills[i % fills.length], stroke: '#b9a8d8', 'stroke-width': 2, 'stroke-linejoin': 'round', opacity: 0.95 })); });
      kids.push(s('polygon', { points: pts(base), fill: '#ffd06b', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      const c0 = cen(base), ang = (i) => {
        const p = base[i], q = base[(i + 3) % 4], r = base[(i + 1) % 4];
        const u1 = [q[0] - p[0], q[1] - p[1]], u2 = [r[0] - p[0], r[1] - p[1]];
        return (Math.acos((u1[0] * u2[0] + u1[1] * u2[1]) / (Math.hypot(...u1) * Math.hypot(...u2))) * 180) / Math.PI;
      };
      const angs = [0, 1, 2, 3].map(ang), names = ['A', 'B', 'C', 'D'];
      base.forEach((p, i) => {
        const lx = X(p[0] + (c0[0] - p[0]) * 0.26), ly = Y(p[1] + (c0[1] - p[1]) * 0.26);
        kids.push(CIRC(X(p[0]), Y(p[1]), u > 15 ? 7 : 5, C.b, { w: 2.5 }));
        if (u > 15) {
          // One decimal, the same precision the readout sums, so the corner label and the sum agree (a corner
          // drawn "93°" beside a sum written "92.7°" reads as a mistake).
          kids.push(T(lx, ly + 5, `${num(angs[i], 1)}°`, { z: 15, f: '#2a1a4a' }));
          kids.push(T(X(p[0]) + (p[0] < c0[0] ? -18 : 18), Y(p[1]) + (p[1] > c0[1] ? -14 : 18), names[i], { z: 14, w: 600, f: '#6b5a8a' }));
        }
      });
      const parts = angs.map((a) => num(a, 1));
      // The readout is the card's one sentence about the state, so it says the sum and what the sum is for in
      // as few lines as the chips leave: the old six-line version (both "one full turn" and "360 degrees",
      // explanations of the tiling repeated) ran the card past an 844 phone at the start (#505).
      const tail = v.tiles === 0
        ? 'Move the corners: the four angles always add up to 360°.'
        : 'Four corners meet at a point with no gaps, so copies fit all around it.';
      return { kids, say: `The four angles are ${parts.join('° + ')}° = 360°, one full turn. ${tail}` };
    },
  },
  factors: {
    subject: 'maths', about: 'A number shown as every rectangle of dots it can make: each rectangle is a factor pair. A prime number can only make one long row. Shows all factors and the prime factorisation. For factors, multiples, prime and composite numbers, prime factorisation, divisibility.',
    sliders: [['n', 'Number', 2, 40, 1, 12]],
    draw(v) {
      const n = v.n, pairs = [];
      for (let a = 1; a * a <= n; a++) if (n % a === 0) pairs.push([a, n / a]);
      const rows = pairs.reduce((t, [a]) => t + a, 0), cell = Math.min(24, 490 / n, 256 / (rows + pairs.length)), kids = [];
      let y = 24;
      for (const [a, b] of pairs) {
        kids.push(T(12, y + (a * cell) / 2 + 6, `${a} × ${b}`, { a: 'start', z: 17 }));
        for (let r = 0; r < a; r++) for (let c = 0; c < b; c++) kids.push(CIRC(92 + c * cell + cell / 2, y + r * cell + cell / 2, cell * 0.38, pairs.length === 1 ? C.o : C.b, { w: 1 }));
        y += a * cell + Math.max(8, cell * 0.8);
      }
      const fs = []; for (let d = 1; d <= n; d++) if (n % d === 0) fs.push(d);
      const pf = []; let m = n; for (let d = 2; d * d <= m; d++) while (m % d === 0) { pf.push(d); m /= d; } if (m > 1) pf.push(m);
      const prime = fs.length === 2;
      return { kids, say: prime ? `${n} can only make one rectangle, 1 × ${n}. Its only factors are 1 and ${n}, so ${n} is a prime number.` : `${n} = ${pairs.map(([a, b]) => `${a} × ${b}`).join(' = ')}. Factors: ${fs.join(', ')} (${fs.length} of them), so ${n} is composite. In primes: ${n} = ${pf.join(' × ')}.` };
    },
  },
  algebratiles: {
    subject: 'maths', about: 'An expression a x + b drawn as algebra tiles: a long bars, each x units long, and b small unit squares. Change x and the bars stretch and the value updates. For algebraic expressions, variables, letter-numbers, evaluating expressions, like terms.',
    params: { a: 3, b: 2 },
    sliders: [['x', 'Value of x', 1, 10, 1, 2]],
    draw(v, p) {
      const { a, b } = p, kids = [];
      const val = a * v.x + b, expr = `${a === 1 ? '' : a}x${b ? ` + ${b}` : ''}`;
      // A tile tray on a bench (#567: the tiles were 22-unit scraps in the top-left corner of a
      // 600x300 stage). The unit is fixed at 33, so a bar really is x units long and visibly
      // stretches as x grows; at x = 10 it just fills the tray.
      const u = 33, x0 = 40;
      kids.push(R(0, 0, W, H, '#fdf3e3', { w: 0 }));
      for (let gx = 0; gx <= W; gx += 50) kids.push(L(gx, 0, gx, 252, '#f3e2c8', 2));
      for (let gy = 0; gy <= 250; gy += 50) kids.push(L(0, gy, W, gy, '#f3e2c8', 2));
      kids.push(R(0, 252, W, 48, '#b07a45', { w: 0 }), L(0, 252, W, 252, '#8a5a2e', 4));
      kids.push(R(22, 26, 384, 232, '#00000022', { w: 0, r: 14 }), R(16, 18, 384, 232, '#e8c890', { w: 3, s: '#8a5a2e', r: 14 }), R(28, 30, 360, 208, '#fff7e8', { w: 2, s: '#c9a25e', r: 10 }));
      const pitch = Math.min(54, Math.floor(150 / Math.max(a, 1))), barH = pitch - 13;
      for (let i = 0; i < a; i++) {
        const y = 44 + i * pitch, bw = v.x * u;
        kids.push(R(x0, y, 10 * u, barH, '#3a86ff10', { w: 2, s: '#b9cdea', r: 8, x: { 'stroke-dasharray': '7 6' } }));
        kids.push(R(x0 + 3, y + 4, bw, barH, '#00000022', { w: 0, r: 8 }), R(x0, y, bw, barH, C.b, { r: 8, w: 3 }), R(x0 + 4, y + 4, bw - 8, 9, '#ffffff55', { w: 0, r: 5 }));
        for (let k = 1; k < v.x; k++) kids.push(L(x0 + k * u, y + 5, x0 + k * u, y + barH - 5, '#ffffff', 2, { opacity: 0.55 }));
        kids.push(T(x0 + bw / 2, y + barH / 2 + 9, 'x', { z: 26, f: '#fff' }));
      }
      if (b) {
        const sq = Math.min(38, Math.floor((340 - (b - 1) * 8) / b)), yb = 44 + a * pitch + 8;
        for (let j = 0; j < b; j++) {
          const sx = x0 + j * (sq + 8);
          kids.push(R(sx + 3, yb + 4, sq, sq, '#00000022', { w: 0, r: 7 }), R(sx, yb, sq, sq, C.y, { r: 7, w: 3 }), T(sx + sq / 2, yb + sq / 2 + 7, '1', { z: 20 }));
        }
      }
      kids.push(T(208, 282, `${a} x-bar${a === 1 ? '' : 's'}${b ? `  +  ${b} one${b === 1 ? '' : 's'}` : ''}`, { z: 19, f: '#fff7e8' }));
      kids.push(R(416, 30, 164, 208, '#ffffff', { w: 3, s: '#c9a25e', r: 14 }));
      kids.push(R(442, 46, 112, 40, C.b, { w: 0, r: 20 }), T(498, 74, `x = ${v.x}`, { z: 24, f: '#fff' }));
      kids.push(T(498, 128, expr, { z: 38 }), T(498, 164, `= ${a} × ${v.x}${b ? ` + ${b}` : ''}`, { z: 22, w: 600 }), T(498, 214, `= ${val}`, { z: 44, f: '#058a68' }));
      return { kids, say: `When x = ${v.x}, ${expr} = ${a} × ${v.x}${b ? ` + ${b}` : ''} = ${val}. Each blue bar is one x, so all ${a} bars grow when x grows; the ${b} small squares always stay ${b}.` };
    },
  },
  identity: {
    subject: 'maths', about: 'A square of side a + b cut into an a-by-a square, a b-by-b square and two a-by-b rectangles, so the child sees that (a + b) squared is a squared plus two ab plus b squared. For algebraic identities, the square of a sum, expanding and factorising perfect squares.',
    sliders: [['a', 'a', 1, 10, 1, 3], ['b', 'b', 1, 10, 1, 2]],
    draw(v) {
      const side = v.a + v.b, u = Math.min(230 / side, 36), x0 = 40, y0 = 32, z = Math.max(14, Math.min(22, u * 0.5)), kids = [];
      const A = v.a * u, B = v.b * u, fc = { a: 'middle', z, f: '#fff' };
      kids.push(R(x0, y0, A, A, C.sky, { w: 3 }), T(x0 + A / 2, y0 + A / 2 + z / 3, A > 52 ? `a² = ${v.a * v.a}` : 'a²', fc));
      kids.push(R(x0 + A, y0 + A, B, B, C.y, { w: 3 }), T(x0 + A + B / 2, y0 + A + B / 2 + z / 3, B > 52 ? `b² = ${v.b * v.b}` : 'b²', { ...fc, f: INK }));
      kids.push(R(x0 + A, y0, B, A, C.g, { w: 3 }), T(x0 + A + B / 2, y0 + A / 2 + z / 3, B > 52 ? `ab = ${v.a * v.b}` : 'ab', fc));
      kids.push(R(x0, y0 + A, A, B, C.o, { w: 3 }), T(x0 + A / 2, y0 + A + B / 2 + z / 3, A > 52 ? `ab = ${v.a * v.b}` : 'ab', fc));
      kids.push(R(x0, y0, A + B, A + B, 'none', { w: 5 }), T(x0 + (A + B) / 2, y0 + A + B + 26, `side = ${v.a} + ${v.b} = ${side}`, { z: 16 }));
      const total = side * side, tx = 580, eq = [`(a + b)² = ${side} × ${side} = ${total}`, `a² + 2ab + b²`, `${v.a * v.a} + ${2 * v.a * v.b} + ${v.b * v.b} = ${total}`];
      kids.push(T(tx, 92, eq[0], { a: 'end', z: 22 }), T(tx, 136, eq[1], { a: 'end', z: 20, w: 600 }), T(tx, 180, eq[2], { a: 'end', z: 20, w: 600, f: '#058a68' }));
      return { kids, say: `The square has side ${v.a} + ${v.b} = ${side}, so its area is ${total}. Its four parts are ${v.a * v.a} + ${v.a * v.b} + ${v.a * v.b} + ${v.b * v.b} = ${total}. The two rectangles each have area ${v.a} × ${v.b} = ${v.a * v.b}, and that is why there is a 2ab in the identity.` };
    },
  },
  ruler: {
    subject: 'science', about: 'A pencil laid along a 15 cm ruler marked in centimetres and millimetres. Slide where it starts and how long it is, and read its length by subtracting the start from the end. For measuring length, standard units, centimetres and millimetres, measuring correctly from the zero mark.',
    sliders: [['start', 'Where the pencil starts (cm mark)', 0, 4, 1, 2], ['len', 'Length of the pencil (mm)', 10, 110, 5, 55]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'start' ? `start at the ${v.start} cm mark` : String(v[key])),
    draw(v) {
      const u = 36, x0 = 30, y = 170, X = (mm) => x0 + (mm / 10) * u, kids = [R(x0 - 10, y, 15 * u + 20, 64, '#ffe9a8', { r: 6, w: 3 })];
      for (let mm = 0; mm <= 150; mm++) { const big = mm % 10 === 0, mid = mm % 5 === 0; kids.push(L(X(mm), y, X(mm), y + (big ? 24 : mid ? 16 : 9), INK, big ? 2.5 : 1.2)); if (big) kids.push(T(X(mm), y + 44, mm / 10, { z: 15 })); }
      kids.push(T(x0 + 15 * u - 2, y + 58, 'cm', { z: 16, a: 'end', w: 600 }));
      const a = v.start * 10, b = a + v.len;
      kids.push(s('polygon', { points: `${X(a)},${y - 30} ${X(b) - 24},${y - 30} ${X(b)},${y - 18} ${X(b) - 24},${y - 6} ${X(a)},${y - 6}`, fill: C.o, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }), R(X(a), y - 30, 18, 24, '#f4b6c2', { w: 3 }));
      kids.push(L(X(a), y - 40, X(a), y + 2, C.b, 2.5, { 'stroke-dasharray': '4 4' }), L(X(b), y - 40, X(b), y + 2, C.b, 2.5, { 'stroke-dasharray': '4 4' }));
      const cm = (mm) => num(mm / 10, 1);
      kids.push(T(300, 70, `${cm(b)} cm − ${cm(a)} cm = ${cm(v.len)} cm`, { z: 24 }), T(300, 104, `= ${v.len} mm`, { z: 18, w: 600, f: '#058a68' }));
      return { kids, say: `The pencil starts at ${cm(a)} cm and ends at ${cm(b)} cm, so it is ${cm(b)} − ${cm(a)} = ${cm(v.len)} cm long, which is ${v.len} mm (1 cm = 10 mm).${a ? ' Starting at 0 makes reading easier, but subtracting works from any mark.' : ''}` };
    },
  },
  thermometer: {
    subject: 'science', about: 'A thermometer whose reading you set. Param kind "clinical" shows 35 to 42 degrees Celsius in tenths, for body temperature and fever; "lab" shows -10 to 110 degrees, for ice, water and air. For temperature, thermometers, reading a scale, range and divisions, degrees Celsius.',
    params: { kind: 'lab' },
    dynamicSliders: (p) => (p.kind === 'clinical' ? [['t', 'Temperature (degrees C)', 35, 42, 0.1, 36]] : [['t', 'Temperature (degrees C)', -10, 110, 1, 25]]),
    draw(v, p) {
      const clin = p.kind === 'clinical', lo = clin ? 35 : -10, hi = clin ? 42 : 110, x0 = 40, x1 = 540, y = 130, X = (d) => x0 + ((d - lo) / (hi - lo)) * (x1 - x0);
      const kids = [R(x0 - 22, y - 22, x1 - x0 + 44, 44, '#f3f7ff', { r: 22, w: 3 }), CIRC(x0 - 6, y, 26, '#e63946', { w: 3 }), R(x0, y - 8, X(v.t) - x0, 16, '#e63946', { r: 8, w: 0 })];
      const step = clin ? 0.1 : 1, major = clin ? 1 : 10, midv = clin ? 0.5 : 5;
      for (let d = lo; d <= hi + 1e-9; d = +(d + step).toFixed(2)) { const big = Math.abs(d / major - Math.round(d / major)) < 1e-6, mid = Math.abs(d / midv - Math.round(d / midv)) < 1e-6; kids.push(L(X(d), y + 24, X(d), y + 24 + (big ? 20 : mid ? 13 : 7), INK, big ? 2.5 : 1)); if (big) kids.push(T(X(d), y + 64, num(d, 1), { z: 14 })); }
      kids.push(T(300, 54, `${num(v.t, 1)} °C`, { z: 30 }));
      const what = clin ? (v.t >= 38 ? 'This is a fever.' : v.t >= 36.1 && v.t <= 37.5 ? 'This is a normal body temperature (about 37 °C).' : v.t < 36.1 ? 'This is lower than normal.' : 'Slightly above normal.') : (v.t <= 0 ? 'Water freezes into ice at 0 °C.' : v.t >= 100 ? 'Water boils at 100 °C.' : '');
      return { kids, say: `The thermometer reads ${num(v.t, 1)} °C. Each small mark is ${clin ? '0.1' : '1'} degree. ${what}`.trim() };
    },
  },
  coordplane: {
    subject: 'maths', about: 'A point you move on a coordinate plane, showing its coordinates (x, y), which quadrant or axis it is on, its distance from the origin, and its mirror image in the y-axis. For coordinate geometry, the Cartesian plane, quadrants, ordered pairs, plotting points, distance from the origin.',
    sliders: [['x', 'x (across)', -6, 6, 1, 2], ['y', 'y (up)', -4, 4, 1, 3]],
    draw(v) {
      const u = 34, P = plane(-8, 8, -4, 4, u, 300, 150), { X, Y } = P, { x, y } = v, d = Math.hypot(x, y);
      const kids = [...P.kids, T(X(7.6), Y(0) - 8, 'x', { z: 15, a: 'end' }), T(X(0) + 10, Y(3.7), 'y', { z: 15, a: 'start' })];
      for (const [q, qx, qy] of [['I', 6, 3.3], ['II', -6, 3.3], ['III', -6, -3.3], ['IV', 6, -3.3]]) kids.push(T(X(qx), Y(qy), q, { z: 20, f: '#c9b8e8' }));
      kids.push(L(X(x), Y(0), X(x), Y(y), C.b, 2.5, { 'stroke-dasharray': '6 5' }), L(X(0), Y(y), X(x), Y(y), C.g, 2.5, { 'stroke-dasharray': '6 5' }), L(X(0), Y(0), X(x), Y(y), C.o, 3));
      if (x) kids.push(CIRC(X(-x), Y(y), 7, '#fff', { w: 3, s: C.p }));
      kids.push(CIRC(X(x), Y(y), 9, C.y, { w: 3 }), T(X(x) + (x >= 0 ? 12 : -12), Math.max(18, Y(y) - 12), `(${x}, ${y})`, { z: 16, a: x >= 0 ? 'start' : 'end' }));
      const where = x === 0 && y === 0 ? 'at the origin' : x === 0 ? 'on the y-axis' : y === 0 ? 'on the x-axis' : `in quadrant ${x > 0 ? (y > 0 ? 'I' : 'IV') : y > 0 ? 'II' : 'III'}`;
      const dist = Math.abs(d - Math.round(d)) < 1e-9 ? `${Math.round(d)}` : `√${x * x + y * y} ≈ ${num(d, 2)}`;
      const lr = x === 0 ? '' : x > 0 ? `${x} right` : `${-x} left`, ud = y === 0 ? '' : y > 0 ? `${y} up` : `${-y} down`, sq = (n) => (n < 0 ? `(${n})` : n);
      return { kids, say: `The point (${x}, ${y}) is ${[lr, ud].filter(Boolean).join(' and ') || 'at the centre'}: it is ${where}. Its distance from the origin is √(${sq(x)}² + ${sq(y)}²) = ${dist}.${x ? ` Its mirror image in the y-axis (hollow dot) is (${-x}, ${y}).` : ''}` };
    },
  },
  fractionadd: {
    steppers: true,
    subject: 'maths', about: 'Two fractions as bars, both re-cut into the same size of piece (a common denominator) and then added into a total bar, with which one is bigger. For adding and subtracting fractions, like and unlike denominators, comparing fractions, equivalent fractions, common denominators.',
    sliders: [['a1', 'First: parts taken', 0, 12, 1, 1], ['d1', 'First: equal parts', 2, 12, 1, 2], ['a2', 'Second: parts taken', 0, 12, 1, 1], ['d2', 'Second: equal parts', 2, 12, 1, 3]],
    draw(v) {
      const g = (p, q) => (q ? g(q, p % q) : p), { a1, d1, a2, d2 } = v, den = (d1 * d2) / g(d1, d2), n1 = (a1 * den) / d1, n2 = (a2 * den) / d2, sum = n1 + n2;
      const x0 = 30, bw = 380, kids = [], fine = den <= 24;
      const bar = (y, n, d, cut, col, label) => {
        const wholes = Math.max(1, Math.ceil(n / d)), h = 30;
        for (let w = 0; w < wholes; w++) {
          const by = y + w * (h + 6), filled = Math.min(d, n - w * d);
          kids.push(R(x0, by, bw, h, '#fff', { w: 2.5 }), R(x0, by, (Math.max(0, filled) / d) * bw, h, col, { w: 0 }));
          if (d <= 24) for (let i = 1; i < d; i++) kids.push(L(x0 + (i / d) * bw, by, x0 + (i / d) * bw, by + h, INK, 2));   // too many pieces would be a smudge
          if (cut && fine) for (let i = 1; i < den; i++) if ((i * d) % den) kids.push(L(x0 + (i / den) * bw, by + 3, x0 + (i / den) * bw, by + h - 3, INK, 1, { 'stroke-dasharray': '3 3', opacity: 0.7 }));
          kids.push(R(x0, by, bw, h, 'none', { w: 3 }));
        }
        kids.push(T(x0 + bw + 16, y + 21, label, { z: 18, a: 'start' }));
        return wholes * (h + 6);
      };
      let y = 18;
      y += bar(y, a1, d1, true, C.b, d1 === den ? `${a1}/${d1}` : `${a1}/${d1} = ${n1}/${den}`) + 8;
      y += bar(y, a2, d2, true, C.o, d2 === den ? `${a2}/${d2}` : `${a2}/${d2} = ${n2}/${den}`) + 18;
      kids.push(L(x0, y - 9, x0 + bw, y - 9, INK, 2));
      const sg = g(sum, den) || 1, simp = den / sg === 1 ? `${sum / sg}` : `${sum / sg}/${den / sg}`;
      bar(y, sum, den, false, C.g, `${sum}/${den}${sg > 1 && sum ? ` = ${simp}` : ''}`);
      const cmp = n1 === n2 ? `${a1}/${d1} and ${a2}/${d2} are equal` : `${n1 > n2 ? `${a1}/${d1}` : `${a2}/${d2}`} is bigger`;
      const f1 = d1 === den ? `${a1}/${d1}` : `${a1}/${d1} = ${n1}/${den}`, f2 = d2 === den ? `${a2}/${d2}` : `${a2}/${d2} = ${n2}/${den}`;
      return { kids, say: `Cut both into pieces of size 1/${den}: ${f1} and ${f2}, so ${a1}/${d1} + ${a2}/${d2} = ${sum}/${den}${sg > 1 && sum ? ` = ${simp}` : ''}${sum > den ? `, which is more than one whole` : sum === den ? ', exactly one whole' : ''}. ${cmp}.` };
    },
  },
  placevalue: {
    steppers: true,
    subject: 'maths', about: 'Build a large number from crores, lakhs, thousands and ones. It is written with Indian commas (12,34,567) and international commas (1,234,567), shown in a place-value chart, and named in both systems (lakh and crore, million). For large numbers, place value, the Indian and international number systems, number names, lakhs and crores.',
    sliders: [['crores', 'Crores', 0, 9, 1, 0], ['lakhs', 'Lakhs', 0, 99, 1, 3], ['thousands', 'Thousands', 0, 99, 1, 45], ['ones', 'Ones', 0, 999, 1, 678]],
    // Both number names are chalked on the board, big enough to read, so a paragraph restating them under it only
    // pushed Next off a phone. The sentence stays for the screen reader and the narrator.
    cardReadout: true,
    draw(v) {
      const n = v.crores * 1e7 + v.lakhs * 1e5 + v.thousands * 1e3 + v.ones, str = String(n);
      const U = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TY = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const two = (k) => (k < 20 ? U[k] : TY[Math.floor(k / 10)] + (k % 10 ? `-${U[k % 10]}` : ''));
      const three = (k) => [k >= 100 ? `${U[Math.floor(k / 100)]} hundred` : '', two(k % 100)].filter(Boolean).join(' ');
      const sayName = (parts) => parts.filter(([k]) => k).map(([k, w]) => (w === 'ones' ? three(k) : `${three(k)} ${w}`)).join(' ') || 'zero';
      const nameIn = sayName([[v.crores, 'crore'], [v.lakhs, 'lakh'], [v.thousands, 'thousand'], [v.ones, 'ones']]);
      const nameInt = sayName([[Math.floor(n / 1e9), 'billion'], [Math.floor(n / 1e6) % 1000, 'million'], [Math.floor(n / 1e3) % 1000, 'thousand'], [n % 1000, 'ones']]);
      // The two ways of writing the same digits: the Indian one groups the last three and then pairs.
      const indianOf = (d) => (d.length > 3 ? `${d.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${d.slice(-3)}` : d);
      const intlOf = (d) => d.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      const inForm = indianOf(str), intlForm = intlOf(str), hasIntl = intlForm !== inForm;

      // The digit groups of a plain digit string, for one system: ["3","45","678"] or ["345","678"].
      const groupsOf = (d, system) => {
        const out = []; let i = d.length;
        out.unshift(d.slice(Math.max(0, i - 3))); i -= 3;
        const by = system === 'indian' ? 2 : 3;
        while (i > 0) { out.unshift(d.slice(Math.max(0, i - by), i)); i -= by; }
        return out;
      };
      // Where each system puts its commas, counted in digits from the right.
      const commaStops = (groups) => { const out = []; let at = 0; for (let i = groups.length - 1; i > 0; i--) { at += groups[i].length; out.push(at); } return out; };
      // A number name is chalked over two lines. The break goes between two whole groups ("… ninety-nine lakh" /
      // "ninety-nine thousand …"), never inside a group: a break between "ninety-nine" and "thousand" makes the
      // scale word start a new line and a child reads it as a separate number.
      const partsIn = [[v.crores, 'crore'], [v.lakhs, 'lakh'], [v.thousands, 'thousand'], [v.ones, 'ones']].filter(([k]) => k);
      const partsWorld = [[Math.floor(n / 1e9), 'billion'], [Math.floor(n / 1e6) % 1000, 'million'], [Math.floor(n / 1e3) % 1000, 'thousand'], [n % 1000, 'ones']].filter(([k]) => k);
      const groupWords = (parts) => parts.map(([k, w]) => (w === 'ones' ? three(k) : `${three(k)} ${w}`));
      const twoLines = (parts) => {
        const ws = groupWords(parts);
        const whole = ws.join(' ');
        if (ws.length < 2 || whole.length <= 40) return [whole || 'zero'];
        let best = [whole], bestOf = Infinity;
        for (let k = 1; k < ws.length; k++) {
          const a = ws.slice(0, k).join(' '), b = ws.slice(k).join(' '), m = Math.max(a.length, b.length);
          if (m < bestOf) { bestOf = m; best = [a, b]; }
        }
        return best;
      };

      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'pv-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF9EC' }), s('stop', { offset: '100%', 'stop-color': '#F1DBB8' })]),
        s('linearGradient', { id: 'pv-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#D2A774' }), s('stop', { offset: '45%', 'stop-color': '#BC8A58' }), s('stop', { offset: '100%', 'stop-color': '#9C6640' })]),
        s('linearGradient', { id: 'pv-board', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#43664A' }), s('stop', { offset: '100%', 'stop-color': '#2E4A38' })]),
        s('radialGradient', { id: 'pv-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFE7B4', 'stop-opacity': '0.55' }), s('stop', { offset: '100%', 'stop-color': '#FFE7B4', 'stop-opacity': '0' })]),
      ]), R(0, 0, W, H, 'url(#pv-wall)', { w: 0 })];
      kids.push(s('ellipse', { cx: 300, cy: 16, rx: 340, ry: 126, fill: 'url(#pv-sun)' }));

      // The board hangs on the wall: a soft shadow behind it, a wooden frame, the green face, then its ledge and
      // the duster and chalk resting on it. Depth comes from the layers, not from a flat panel holding text.
      kids.push(R(40, 28, 528, 246, 'rgba(78,54,30,0.15)', { w: 0, r: 20 }));
      kids.push(R(26, 10, 548, 256, 'url(#pv-wood)', { w: 0, r: 18 }));
      kids.push(R(38, 22, 524, 232, 'url(#pv-board)', { w: 0, r: 9 }));
      kids.push(R(38, 22, 524, 232, 'none', { w: 2.4, s: 'rgba(255,253,246,0.10)', r: 9 }));
      // One soft sweep of the eraser low on the left corner, where no chalk writing sits.
      kids.push(s('ellipse', { cx: 120, cy: 242, rx: 46, ry: 8, fill: '#FFFDF6', opacity: 0.045 }));

      const fs = 36, cw = fs * 0.76, right = 540;
      // One chalked row: its tag on the same line as the digits, on one fixed column grid, then the number name.
      // Putting the tag beside the number (rather than above it) gives the two names a full line each and keeps the
      // row inside the board's lower edge; the columns still line up so only the commas move between the rows.
      const rowAt = (top, tag, form, rows, ink) => {
        kids.push(s('text', { x: 54, y: top + 34, 'font-size': 16.5, 'font-weight': 800, fill: '#FFD98A', 'letter-spacing': 1.1, 'font-family': 'Nunito, sans-serif' }, tag));
        const plain = form.replace(/,/g, '');
        const stops = commaStops(groupsOf(plain, tag === 'World commas' ? 'world' : 'indian'));
        // One chalk underline under each group, cut where the commas fall: the grouping is a shape a child can see,
        // where a pale band behind the digits reads as a text selection on the board.
        const edges = [0, ...stops, plain.length].sort((a, b) => a - b);
        // An underline marks a group. With one group there is nothing to separate, and a dash under a lone digit
        // reads as a stray chalk mark.
        if (edges.length > 2) for (let g = 0; g < edges.length - 1; g++) {
          const x0 = right - cw * edges[g + 1] + 6, x1 = right - cw * edges[g] - 6;
          if (x1 > x0) kids.push(L(x0, top + 45, x1, top + 45, 'rgba(255,217,138,0.78)', 3.2));
        }
        for (let i = 0; i < plain.length; i++) kids.push(s('text', { x: right - cw * (i + 0.5), y: top + 40, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, fill: '#FFFDF6', 'font-family': 'Fredoka, sans-serif' }, plain[plain.length - 1 - i]));
        for (const c of stops) kids.push(s('text', { x: right - cw * c, y: top + 42, 'text-anchor': 'middle', 'font-size': fs * 0.74, 'font-weight': 700, fill: '#FFC94D', 'font-family': 'Fredoka, sans-serif' }, ','));
        rows.forEach((line, i) => kids.push(s('text', { x: 54, y: top + 75 + i * 21, 'font-size': 20, 'font-weight': 600, fill: ink, 'font-family': 'Nunito, sans-serif' }, line)));
      };

      if (hasIntl) {
        rowAt(26, 'Indian commas', inForm, twoLines(partsIn), '#FFFDF6');
        kids.push(L(54, 134, 546, 134, 'rgba(255,253,246,0.20)', 1.5));
        rowAt(142, 'World commas', intlForm, twoLines(partsWorld), 'rgba(255,253,246,0.92)');
      } else {
        rowAt(46, 'Both systems', inForm, twoLines(partsIn), '#FFFDF6');
        kids.push(L(54, 170, 546, 170, 'rgba(255,253,246,0.20)', 1.5));
        kids.push(s('text', { x: 300, y: 196, 'text-anchor': 'middle', 'font-size': 18.5, 'font-weight': 700, fill: '#FFD98A', 'font-family': 'Nunito, sans-serif' }, 'Under a thousand, both systems'));
        kids.push(s('text', { x: 300, y: 217, 'text-anchor': 'middle', 'font-size': 18.5, 'font-weight': 700, fill: '#FFD98A', 'font-family': 'Nunito, sans-serif' }, 'write the number the same way.'));
      }

      // The ledge, the duster, two sticks of chalk, and the shadow the ledge throws on the wall.
      kids.push(R(38, 266, 524, 12, '#8E5B35', { w: 0, r: 5 }));
      kids.push(L(44, 267.5, 556, 267.5, '#D9B081', 2.4));
      kids.push(R(474, 248, 54, 18, '#A9B7C4', { w: 0, r: 4 }));
      kids.push(R(479, 260, 44, 5, '#798797', { w: 0, r: 2.5 }));
      kids.push(R(62, 259, 38, 7, '#FFFDF6', { w: 0, r: 3.5, x: { transform: 'rotate(-2 81 262.5)' } }));
      kids.push(R(110, 260, 26, 6, '#FFC94D', { w: 0, r: 3 }));
      kids.push(R(44, 282, 512, 9, 'rgba(78,54,30,0.16)', { w: 0, r: 4 }));

      const say = `${indianOf(str)} is read "${nameIn}". The world writes the same digits ${intlOf(str)} and reads them "${nameInt}". Indian commas group the digits in twos after the first three; the world groups them in threes.`;
      return { kids, say };
    },
  },
  percent: {
    subject: 'maths', about: 'A hundred-square grid with p squares shaded, the same amount as a fraction and a decimal, and p percent of an amount worked out on a bar. For percentages, per cent, converting fractions, decimals and percentages, percentage of a quantity, discount, profit and loss.',
    sliders: [['p', 'Percent', 0, 100, 1, 25], ['whole', 'The whole amount', 20, 500, 10, 200]],
    draw(v) {
      const { p, whole } = v, g = (a, b) => (b ? g(b, a % b) : a), k = g(p, 100) || 1, cell = 22, gx = 24, gy = 24, kids = [];
      for (let i = 0; i < 100; i++) kids.push(R(gx + (i % 10) * cell, gy + Math.floor(i / 10) * cell, cell, cell, i < p ? C.b : '#fff', { w: 1 }));
      kids.push(R(gx, gy, 10 * cell, 10 * cell, 'none', { w: 3 }));
      const part = (p * whole) / 100, frac = p === 0 ? '0' : p === 100 ? '1' : `${p / k}/${100 / k}`;
      kids.push(T(275, 50, `${p}% = ${p}/100`, { a: 'start', z: 24 }), T(275, 84, frac === `${p}/100` ? `= ${num(p / 100, 2)}` : `= ${frac} = ${num(p / 100, 2)}`, { a: 'start', z: 20, w: 600 }));
      kids.push(R(275, 130, 300, 34, '#fff', { w: 2.5, r: 6 }), R(275, 130, (300 * p) / 100, 34, C.o, { w: 0, r: 6 }), R(275, 130, 300, 34, 'none', { w: 2.5, r: 6 }));
      kids.push(T(275, 190, `${p}% of ${whole} = ${p}/100 × ${whole}`, { a: 'start', z: 16, w: 600 }), T(275, 222, `= ${num(part, 2)}`, { a: 'start', z: 26, f: '#058a68' }));
      return { kids, say: `${p}% means ${p} out of every 100, which is ${frac} or ${num(p / 100, 2)}. ${p}% of ${whole} is ${p} ÷ 100 × ${whole} = ${num(part, 2)}.` };
    },
  },
  solarsystem: {
    subject: 'science', about: 'The eight planets going round the Sun at their real speeds as time passes (distances not to scale). Mercury races round in 88 days, Earth in a year, Saturn in about 29 years. For the solar system, planets, orbits, revolution, years on other planets.',
    sliders: [['days', 'Days that pass', 0, 12000, 10, 0]],
    draw(v) {
      const cx = 300, cy = 150, P = [['Mercury', 88, 34, 4, '#b5a99a'], ['Venus', 225, 52, 6, '#e8c07d'], ['Earth', 365, 72, 6.5, '#3a86ff'], ['Mars', 687, 92, 5, '#e2583e'], ['Jupiter', 4333, 150, 13, '#d9a066'], ['Saturn', 10759, 196, 11, '#e6cf8f'], ['Uranus', 30687, 236, 8, '#7fd1d8'], ['Neptune', 60190, 272, 8, '#4a63d9']];
      const kids = [R(0, 0, W, H, '#0e1233', { w: 0 })];
      for (const [, , r] of P) kids.push(s('ellipse', { cx, cy, rx: r, ry: r * 0.44, fill: 'none', stroke: '#3c4479', 'stroke-width': 1.5 }));
      kids.push(CIRC(cx, cy, 16, '#ffcc33', { s: '#ffb000', w: 3 }));
      const start = [20, 140, 250, 330, 100, 210, 300, 60];   // spread out at day 0 so the names never pile up
      for (const [k, [name, per, r, size, col]] of P.entries()) {
        const a = (2 * Math.PI * v.days) / per + (start[k] * Math.PI) / 180, x = cx + r * Math.cos(a), y = cy + r * 0.44 * Math.sin(a);
        kids.push(CIRC(x, y, size, col, { s: '#0e1233', w: 1.5 }));
        if (r >= 72) kids.push(T(x, y - size - 5, name, { z: 16, w: 600, f: '#dfe3ff' }));
      }
      kids.push(T(12, 22, `${v.days} days = ${num(v.days / 365, 1)} Earth year${num(v.days / 365, 1) === '1' ? '' : 's'}`, { a: 'start', z: 15, f: '#ffffff' }), T(588, 290, 'distances not to scale', { a: 'end', z: 16, w: 600, f: '#9aa3d6' }));
      const laps = (per) => { const n = num(v.days / per, 1); return n === '1' ? 'once' : n === '0' ? '0 times' : `${n} times`; };
      return { kids, say: `${v.days} days have passed. Earth has gone round the Sun ${laps(365)}, Mercury ${laps(88)}, Mars ${laps(687)} and Jupiter ${laps(4333)}. The further a planet is from the Sun, the longer its year.` };
    },
  },
  photosynthesis: {
    steppers: true,
    subject: 'science', about: 'A leaf making food from light, carbon dioxide and water. Each input is a slider; the leaf works only as fast as its scarcest input allows (the limiting factor), shown by the oxygen bubbles it gives off and the sugar it makes. No light, no food. For photosynthesis, leaves as food factories, chlorophyll, stomata, oxygen and carbon dioxide.',
    sliders: [['light', 'Sunlight', 0, 10, 1, 3], ['co2', 'Carbon dioxide', 0, 10, 1, 6], ['water', 'Water', 0, 10, 1, 8]],
    draw(v) {
      const rate = Math.min(v.light, v.co2, v.water), names = { light: 'sunlight', co2: 'carbon dioxide', water: 'water' };
      const limit = Object.keys(names).filter((k) => v[k] === rate);
      const kids = [CIRC(70, 60, 30, v.light ? '#ffcc33' : '#d9d9d9', { s: v.light ? '#ffb000' : '#aaa', w: 3 })];
      for (let i = 0; i < v.light; i++) { const a = rad(18 + (i - (v.light - 1) / 2) * 8); kids.push(L(70 + 38 * Math.cos(a), 60 + 38 * Math.sin(a), 70 + 115 * Math.cos(a), 60 + 115 * Math.sin(a), '#ffcc33', 3)); }   // rays fan out towards the leaf
      kids.push(s('path', { d: 'M 300 250 C 200 230 190 120 300 60 C 410 120 400 230 300 250 Z', fill: rate ? '#3fb36b' : '#8fbf9f', stroke: INK, 'stroke-width': 4 }), L(300, 250, 300, 70, '#246b40', 3), L(300, 290, 300, 250, '#7a5230', 6));
      for (let i = 1; i <= 4; i++) kids.push(L(300, 250 - i * 40, 300 - 45 + i * 4, 250 - i * 40 - 30, '#246b40', 2), L(300, 250 - i * 40, 300 + 45 - i * 4, 250 - i * 40 - 30, '#246b40', 2));
      for (let i = 0; i < v.co2; i++) kids.push(T(150 + (i % 2) * 22, 130 + i * 14, 'CO₂', { z: 14, w: 600, f: '#6b5a8a' }));
      for (let i = 0; i < v.water; i++) kids.push(CIRC(282 - (i % 2) * 10, 285 - i * 3, 4, '#3a86ff', { w: 0 }));
      if (v.water) kids.push(T(262, 292, 'water from the roots', { a: 'end', z: 14, w: 600, f: '#1f63d9' }));
      for (let i = 0; i < rate; i++) kids.push(CIRC(400 + (i % 3) * 18, 210 - i * 18, 6 + (i % 2), '#e9f7ff', { s: '#7fbfff', w: 2 }));
      kids.push(T(400, 30, rate ? `O₂ bubbles: ${rate} a minute` : 'No bubbles', { a: 'start', z: 14 }), T(520, 280, rate ? `sugar made: ${rate}` : 'no sugar made', { a: 'end', z: 15, w: 600, f: '#7a5230' }));
      const say = !v.light ? 'With no light, the leaf cannot make food at all, however much carbon dioxide and water it has.' : rate === 10 ? 'Everything is at the top, so the leaf works at full speed: the most sugar and oxygen. Carbon dioxide + water, with light, become sugar + oxygen.' : `The leaf makes food at speed ${rate} out of 10. It is held back by ${limit.map((k) => names[k]).join(' and ')}, ${limit.length > 1 ? 'the inputs' : 'the input'} in shortest supply. Carbon dioxide + water, with light, become sugar + oxygen.`;
      return { kids, say };
    },
  },
  conduction: {
    subject: 'science', about: 'The wax-and-pins experiment: a strip heated by a candle at one end, with four pins stuck on by wax. Heat travels along the strip and the pins drop one by one, fast on copper, slower on steel, and not at all on wood in two minutes. For conduction, conductors and insulators, heat transfer.',
    sliders: [['material', 'The strip is made of', 0, 2, 1, 0], ['t', 'Seconds of heating', 0, 120, 5, 0]],
    sliderText: (v, key) => (key === 'material' ? ['copper','steel','wood'][v.material] : ''),
    draw(v) {
      const mats = [['copper', 0.1, '#d98c5f'], ['steel', 0.04, '#9aa5b1'], ['wood', 0.003, '#b07a45']], [name, speed, col] = mats[v.material];
      const reach = Math.min(4.6, v.t * speed), x0 = 110, len = 440, X = (d) => x0 + (d / 5) * len, kids = [];
      kids.push(R(30, 250, 560, 10, '#e8e0f0', { w: 0 }), R(70, 210, 18, 40, '#fff6dd', { w: 2 }), s('path', { d: 'M 79 210 Q 64 186 79 166 Q 94 186 79 210 Z', fill: v.t ? '#ff9d2e' : '#ccc', stroke: INK, 'stroke-width': 2 }));
      kids.push(R(x0 - 30, 150, len + 30, 18, col, { w: 3, r: 3 }));
      if (reach > 0) kids.push(s('rect', { x: x0 - 30, y: 150, width: 30 + (reach / 5) * len, height: 18, fill: 'url(#heatgrad)', rx: 3 }), s('defs', {}, [s('linearGradient', { id: 'heatgrad' }, [s('stop', { offset: '0%', 'stop-color': '#ff3b2f', 'stop-opacity': 0.95 }), s('stop', { offset: '100%', 'stop-color': '#ff3b2f', 'stop-opacity': 0 })])]));
      let fallen = 0;
      ['I', 'II', 'III', 'IV'].forEach((lab, i) => {
        const d = i + 1, down = reach >= d, x = X(d);
        if (down) fallen++;
        const py = down ? 238 : 182;
        kids.push(L(x, py - 22, x, py + 8, INK, 3), CIRC(x, py - 24, 6, '#5a6b7c', { w: 1.5 }), T(x, 140, lab, { z: 14, w: 600, f: '#6b5a8a' }));
        if (!down) kids.push(R(x - 8, 168, 16, 10, '#fff3a6', { w: 1.5, r: 3 }));
      });
      kids.push(T(300, 40, `${name} strip, ${v.t} seconds`, { z: 20 }), T(300, 72, fallen ? `${fallen} pin${fallen > 1 ? 's' : ''} fallen` : 'no pins fallen yet', { z: 16, w: 600, f: '#058a68' }));
      return { kids, say: `After ${v.t} seconds on the ${name} strip, ${fallen ? `${fallen} pin${fallen > 1 ? 's have' : ' has'} fallen, nearest the candle first` : 'no pin has fallen yet'}. ${v.material === 2 ? 'Wood is an insulator: heat hardly travels through it.' : `${name[0].toUpperCase()}${name.slice(1)} is a metal, a conductor: heat travels along it from the hot end.`}` };
    },
  },
  seabreeze: {
    subject: 'science', about: 'A coast through the day and night. By day the land heats up faster than the sea, warm air rises over the land and cool air flows in from the sea (a sea breeze); at night the land cools faster and the breeze blows from land to sea (a land breeze). For convection, land and sea breezes, wind, heat transfer by air.',
    sliders: [['hour', 'Time of day (hour)', 0, 23, 1, 7]],
    draw(v) {
      const h = v.hour, day = h >= 10 && h <= 17, night = h >= 21 || h <= 5, kids = [R(0, 0, W, H, day || (!night && h > 5 && h < 21) ? '#d9efff' : '#1d2350', { w: 0 })];
      kids.push(s('path', { d: 'M 0 210 L 270 210 Q 300 212 320 230 L 320 300 L 0 300 Z', fill: '#c8a26b', stroke: INK, 'stroke-width': 2 }), R(320, 230, 280, 70, '#3a86ff', { w: 0 }), T(130, 270, day ? 'land: hotter' : night ? 'land: cooler' : 'land', { z: 14, w: 600 }), T(460, 270, day ? 'sea: cooler' : night ? 'sea: warmer' : 'sea', { z: 14, w: 600, f: '#fff' }));
      kids.push(day || (!night && h > 5 && h < 21) ? CIRC(520, 50, 26, '#ffcc33', { s: '#ffb000', w: 3 }) : CIRC(520, 50, 22, '#f2f2f2', { s: '#ccc', w: 2 }));
      const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1); return [L(x1, y1, x2, y2, night ? '#ffffff' : '#e2583e', 5), s('polygon', { points: `${x2},${y2} ${x2 - 14 * Math.cos(a - 0.45)},${y2 - 14 * Math.sin(a - 0.45)} ${x2 - 14 * Math.cos(a + 0.45)},${y2 - 14 * Math.sin(a + 0.45)}`, fill: night ? '#ffffff' : '#e2583e' })]; };
      if (day) kids.push(...arrow(470, 190, 200, 190), ...arrow(160, 180, 160, 90), ...arrow(200, 70, 470, 70), ...arrow(510, 90, 510, 170));
      else if (night) kids.push(...arrow(150, 190, 430, 190), ...arrow(470, 180, 470, 90), ...arrow(430, 70, 160, 70), ...arrow(120, 90, 120, 170));
      kids.push(T(20, 28, `${String(h).padStart(2, '0')}:00`, { a: 'start', z: 18, f: day || (!night && h > 5 && h < 21) ? INK : '#fff' }));
      const say = day ? 'Daytime: the land heats up faster than the sea. Warm air over the land rises and cooler air from the sea flows in to take its place: a sea breeze.' : night ? 'Night: the land cools down faster than the sea. Warm air over the sea rises and cooler air from the land flows out to sea: a land breeze.' : 'Morning or evening: land and sea are at about the same temperature, so the breeze is weak while it changes direction.';
      return { kids, say };
    },
  },
  radiation: {
    subject: 'science', about: 'Two cans of water in the sunshine: a white one and one whose colour you choose. Over time the darker can warms faster because dark surfaces absorb more of the Sun\'s radiation and light ones reflect it. For radiation, heat from the Sun, absorbing and reflecting heat, light and dark clothes.',
    sliders: [['colour', 'Paint the can', 0, 3, 1, 2], ['t', 'Minutes in the sun', 0, 30, 5, 0]],
    sliderText: (v, key) => (key === 'colour' ? ['white','pale grey','dark grey','black'][v.colour] : ''),
    draw(v) {
      const shades = [['white', '#f7f7f7', 0.2], ['light grey', '#c8c8c8', 0.45], ['dark grey', '#6d6d6d', 0.7], ['black', '#222222', 0.92]];
      const temp = (k) => Math.min(60, 25 + k * 1.1 * v.t), [name, fillc, absorb] = shades[v.colour], tw = temp(0.2), tc = temp(absorb);
      const kids = [CIRC(300, 34, 24, '#ffcc33', { s: '#ffb000', w: 3 })];
      for (let i = 0; i < 7; i++) kids.push(L(250 + i * 17, 64, 160 + i * 47, 140, '#ffcc33', 2.5));
      const can = (x, col, t, label) => [R(x, 150, 90, 110, col, { r: 8, w: 3 }), s('ellipse', { cx: x + 45, cy: 150, rx: 45, ry: 10, fill: col, stroke: INK, 'stroke-width': 3 }), T(x + 45, 286, label, { z: 15, w: 600 }), T(x + 45, 210, `${num(t, 0)} °C`, { z: 20, f: col === '#222222' || col === '#6d6d6d' ? '#ffffff' : INK })];
      kids.push(...can(140, '#f7f7f7', tw, 'white can'), ...can(370, fillc, tc, `${name} can`));
      kids.push(T(14, 24, v.t ? `after ${v.t} minutes (about)` : 'both start at 25 °C', { a: 'start', z: 14, w: 600, f: '#6b5a8a' }));
      return { kids, say: v.t ? `After ${v.t} minutes in the sun the white can is about ${num(tw, 0)} °C and the ${name} can about ${num(tc, 0)} °C. ${v.colour ? 'Darker surfaces absorb more of the Sun’s heat; white reflects most of it.' : 'Both are white, so they warm the same: white reflects most of the heat.'}` : 'Both cans start at 25 °C. Let time pass in the sunshine.' };
    },
  },
  seepage: {
    subject: 'science', about: 'Water poured through gravel, sand and clay in three funnels. Gravel lets it through fastest because the gaps between its particles are widest; clay lets through the least. For seepage, infiltration, groundwater, soil types, water conservation.',
    sliders: [['t', 'Minutes since pouring', 0, 10, 1, 0]],
    draw(v) {
      const soils = [['gravel', 30, '#9a9a9a', 9], ['sand', 12, '#e6c88a', 4], ['clay', 2, '#a0522d', 1.5]], kids = [];
      soils.forEach(([name, rate, col, grain], i) => {
        const x = 70 + i * 180, got = Math.min(100, rate * v.t), left = 100 - got;
        kids.push(s('path', { d: `M ${x} 40 L ${x + 120} 40 L ${x + 70} 130 L ${x + 50} 130 Z`, fill: col, stroke: INK, 'stroke-width': 3 }));
        for (let k = 0; k < 18; k++) kids.push(CIRC(x + 22 + (k % 6) * 14 + (Math.floor(k / 6) * 5), 52 + Math.floor(k / 6) * 16, grain, '#ffffff', { w: 0, x: { opacity: 0.35 } }));
        if (left > 0) kids.push(R(x + 10, 40 - (left / 100) * 26, 100, (left / 100) * 26, '#7fbfff', { w: 0, x: { opacity: 0.8 } }));
        kids.push(L(x + 60, 130, x + 60, 160, INK, 3), R(x + 25, 160, 70, 100, '#fff', { w: 3, r: 4 }), R(x + 27, 258 - (got / 100) * 96, 66, (got / 100) * 96, '#3a86ff', { w: 0 }));
        kids.push(T(x + 60, 285, `${name}: ${got} ml`, { z: 14, w: 600 }));
      });
      return { kids, say: v.t ? `After ${v.t} minute${v.t > 1 ? 's' : ''}, about ${Math.min(100, 30 * v.t)} ml has seeped through the gravel, ${Math.min(100, 12 * v.t)} ml through the sand and ${Math.min(100, 2 * v.t)} ml through the clay. Bigger gaps between particles let water through faster.` : 'The same 100 ml of water has just been poured onto gravel, sand and clay.' };
    },
  },
  airpath: {
    subject: 'science', about: 'Follow a breath of air through the respiratory system step by step: nostrils, nasal passages (hair and mucus trap dust), windpipe, the two branches into the lungs, the tiny air sacs called alveoli where oxygen goes into the blood and carbon dioxide comes out, and breathing out. The rib cage protects the lungs. For breathing, the respiratory system, lungs, alveoli.',
    sliders: [['step', 'Step along the path', 1, 6, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ step: ['the nostrils', 'the nasal passages', 'the windpipe', 'the two branches', 'the lungs', 'the air sacs'] })[key]?.[v[key] - 1] ?? String(v[key]),
    draw(v) {
      const on = (k) => (v.step === k ? C.o : '#e8dff5'), edge = (k) => (v.step === k ? INK : '#9b8db8'), kids = [];
      kids.push(CIRC(170, 50, 34, '#ffe0c7', { w: 3 }), s('path', { d: 'M 160 58 Q 170 74 180 58', fill: on(1), stroke: edge(1), 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 170 70 L 170 92', stroke: v.step === 2 ? C.o : '#c9b8e8', 'stroke-width': 10, 'stroke-linecap': 'round', fill: 'none' }));
      kids.push(L(170, 92, 170, 150, v.step === 3 ? C.o : '#c9b8e8', 12));
      kids.push(s('ellipse', { cx: 120, cy: 210, rx: 42, ry: 62, fill: v.step >= 4 && v.step <= 5 ? '#ffd2c2' : '#f6c9c9', stroke: INK, 'stroke-width': 3 }), s('ellipse', { cx: 220, cy: 210, rx: 42, ry: 62, fill: v.step >= 4 && v.step <= 5 ? '#ffd2c2' : '#f6c9c9', stroke: INK, 'stroke-width': 3 }));
      // the rib cage over the lungs, which it protects
      for (let r = 0; r < 5; r++) kids.push(s('path', { d: `M 80 ${165 + r * 22} Q 170 ${150 + r * 22} 260 ${165 + r * 22}`, fill: 'none', stroke: '#b9a27a', 'stroke-width': 4, opacity: 0.55 }));
      kids.push(s('path', { d: 'M 170 150 L 130 185 M 170 150 L 210 185 M 130 185 L 115 215 M 130 185 L 140 225 M 210 185 L 225 215 M 210 185 L 200 225', fill: 'none', stroke: v.step === 4 ? C.o : '#a58fcf', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      kids.push(CIRC(470, 150, 92, '#fff', { w: 3, s: v.step === 5 ? C.o : '#c9b8e8' }), T(470, 44, 'zoom: alveoli', { z: 16, w: 600, f: '#6b5a8a' }));
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; kids.push(CIRC(470 + 46 * Math.cos(a), 150 + 46 * Math.sin(a), 22, '#ffd2c2', { w: 2.5 })); }
      if (v.step === 5) kids.push(T(470, 262, 'O₂ → blood', { z: 16, w: 700, f: '#c0392b' }), T(470, 284, 'CO₂ ← blood', { z: 16, w: 700, f: '#1f63d9' }));
      if (v.step === 6) kids.push(L(200, 40, 280, 20, C.b, 4), T(286, 20, 'out', { a: 'start', z: 14, f: '#1f63d9' }));
      const say = ['', 'Air comes in through the two nostrils.', 'In the nasal passages, tiny hair and mucus trap dust and dirt from the air.', 'The air travels down the windpipe.', 'The windpipe divides into branches, one into each lung. The rib cage protects the lungs.', 'The branches end in tiny balloon-like sacs called alveoli. Here oxygen passes into the blood and carbon dioxide passes out of it.', 'The air, now carrying more carbon dioxide, is breathed out.'][v.step];
      kids.push(T(300, 288, `Step ${v.step} of 6`, { z: 16, w: 600, f: '#6b5a8a' }));
      return { kids, say };
    },
  },
  separate: {
    subject: 'science', about: 'Separating a mixture. Param kind "winnow": blow wind across threshed wheat falling from a tray, heavy grains drop close and light husk blows away. "sieve": change the size of the holes, small particles fall through and bigger ones stay on top. "settle": let tea stand, the leaves settle at the bottom (sedimentation), then tilt the cup to pour off the liquid (decantation). For separation of substances, winnowing, sieving, sedimentation, decantation.',
    params: { kind: 'winnow' },
    dynamicSliders: (p) => (p.kind === 'sieve' ? [['hole', 'Size of the holes (mm)', 1, 10, 1, 1]] : p.kind === 'settle' ? [['min', 'Minutes left standing', 0, 10, 1, 0], ['tilt', 'Tilt the cup', 0, 1, 1, 0]] : [['wind', 'Wind strength', 0, 10, 1, 0]]),
    sliderText: (v, key) => (key === 'tilt' ? (v.tilt ? 'tipped to pour' : 'upright') : ''),
    draw(v, p) {
      const kids = [], rnd = seeded(11);
      if (p.kind === 'sieve') {
        const bits = [['flour', 0.5, '#f4ead2', 3], ['bran', 2, '#c99a5b', 5], ['small stones', 5, '#8a8a8a', 8], ['big stones', 9, '#5d5d5d', 12]], h = v.hole;
        kids.push(L(100, 140, 500, 140, INK, 4, { 'stroke-dasharray': `${Math.max(4, 30 - h * 2.4)} ${h * 2.4}` }), R(120, 230, 360, 50, '#f3f0ff', { w: 2.5, r: 6 }), T(300, 300 - 6, 'what fell through', { z: 15, w: 600, f: '#6b5a8a' }));
        const thru = bits.filter(([, size]) => size < h).map((b) => b[0]), stay = bits.filter(([, size]) => size >= h).map((b) => b[0]);
        bits.forEach(([name, size, col, r], i) => { for (let k = 0; k < 6; k++) { const x = 140 + i * 90 + rnd() * 50, fell = size < h; kids.push(CIRC(x, fell ? 255 + rnd() * 18 : 128 - rnd() * 22, r, col, { w: 1.2 })); } kids.push(T(165 + i * 90, size < h ? 224 : 80, name, { z: 14, w: 600 })); });
        return { kids, say: `With ${h} mm holes, ${thru.length ? thru.join(', ') : 'nothing'} ${thru.length === 1 ? 'falls' : 'fall'} through and ${stay.length ? stay.join(', ') : 'nothing'} ${stay.length === 1 ? 'stays' : 'stay'} on top. A sieve separates particles by size.` };
      }
      if (p.kind === 'settle') {
        const settled = Math.min(1, v.min / 6), cx = 300, ang = v.tilt ? -32 : 0;
        const leaves = []; for (let k = 0; k < 26; k++) { const x = -60 + rnd() * 120, yTop = 40 + rnd() * 110, y = yTop + (150 - yTop) * settled; leaves.push(CIRC(x, y, 3.5, '#5a3b1e', { w: 0 })); }
        kids.push(s('g', { transform: `translate(${cx} 80) rotate(${ang})` }, [R(-80, 20, 160, 150, '#fff', { w: 3, r: 6 }), R(-77, v.tilt ? 80 : 40, 154, v.tilt ? 87 : 127, `rgba(150, 90, 40, ${0.75 - 0.5 * settled})`, { w: 0 }), ...leaves]));
        if (v.tilt) kids.push(s('path', { d: 'M 210 120 Q 160 170 150 280', stroke: settled >= 1 ? '#c98a4a' : '#7a4a22', 'stroke-width': 10, fill: 'none', opacity: 0.8 }), R(100, 250, 100, 40, '#fff', { w: 2.5 }), R(102, 266, 96, 22, settled >= 1 ? '#c98a4a' : '#7a4a22', { w: 0, x: { opacity: 0.8 } }));
        const say = !v.tilt ? (settled >= 1 ? 'The tea leaves have settled at the bottom: this is sedimentation. Now tilt the cup to pour off the tea.' : `After ${v.min} minute${v.min === 1 ? '' : 's'} the leaves are still settling. Heavier bits that do not dissolve sink to the bottom if the tea is left undisturbed.`) : settled >= 1 ? 'Tilting the cup pours off the tea and leaves the settled leaves behind: this is decantation.' : 'Pouring before the leaves settle carries them along too. Let it stand first.';
        return { kids, say };
      }
      const w = v.wind; kids.push(R(70, 30, 120, 16, '#c8a26b', { w: 2.5, r: 6 }), T(130, 24, 'tray', { z: 15, w: 600 }), L(40, 280, 580, 280, INK, 3));
      for (let k = 0; k < Math.round(w / 2); k++) kids.push(s('path', { d: `M 20 ${80 + k * 30} q 30 -10 60 0 t 60 0`, stroke: '#7fbfff', 'stroke-width': 3, fill: 'none' }));
      for (let k = 0; k < 14; k++) { const gx = 120 + w * 3 + rnd() * 30, hx = 120 + w * 34 + rnd() * 40 * (w / 10 + 0.2); kids.push(s('ellipse', { cx: gx, cy: 270 - rnd() * 6, rx: 6, ry: 4, fill: '#d9a441', stroke: INK, 'stroke-width': 1 }), s('ellipse', { cx: hx, cy: 268 - rnd() * 8, rx: 7, ry: 2, fill: '#efe3b5', stroke: '#b79f5a', 'stroke-width': 1 })); }
      // the falling stream: grain drops nearly straight, husk drifts with the wind
      for (let k = 0; k < 9; k++) { const f = (k + 1) / 10, y = 50 + f * 210; kids.push(CIRC(130 + w * 3 * f, y, 3, '#d9a441', { w: 0.8 }), CIRC(130 + w * 34 * f * f + (w ? 6 : 10), y, 2.5, '#efe3b5', { s: '#b79f5a', w: 0.8 })); }
      kids.push(T(140, 252, 'grain', { z: 15, w: 600 }), T(Math.min(560, 150 + w * 36) + (w < 3 ? 46 : 0), w < 3 ? 232 : 240, 'husk', { z: 15, w: 600 }));
      return { kids, say: w ? `With wind strength ${w}, the heavy grains fall almost straight down while the light husk is blown ${w > 6 ? 'far' : 'a little'} away. Winnowing separates the heavier and lighter parts of a mixture.` : 'With no wind, grain and husk fall into the same heap. Blow some air!' };
    },
  },
  dissolve: {
    subject: 'science', about: 'A glass of water with spoons of sugar stirred in, and a temperature slider. Water can dissolve only a certain amount at each temperature: warm water holds more, and any extra sugar settles at the bottom as crystals, leaving a saturated solution. For solutions, solutes and solvents, solubility, saturation, concentration, dissolving and crystallization.',
    sliders: [['spoons', 'Spoons of sugar added', 0, 14, 1, 5], ['temp', 'Temperature of the water (°C)', 10, 80, 10, 20]],
    draw(v) {
      const lim = 2 + v.temp / 10, dis = Math.min(v.spoons, lim), extra = v.spoons - dis;
      const bx = 190, bw = 220, wtop = 150, floor = 262, strength = Math.min(1, dis / 10);
      const kids = [R(0, 0, W, H, '#f7f4ff', { w: 0 })];
      kids.push(R(bx, wtop, bw, floor - wtop, '#e6f6ff', { w: 4, r: 8 }));
      kids.push(R(bx + 2, floor - 92, bw - 4, 90, `rgba(255, 183, 3, ${0.10 + 0.5 * strength})`, { w: 0, r: 6 }));
      kids.push(L(bx, floor, bx + bw, floor, INK, 4));
      for (let i = 0; i < extra; i++) { const gx = bx + 42 + (i % 6) * 26, gy = floor - 8 - Math.floor(i / 6) * 10; kids.push(s('rect', { x: gx, y: gy, width: 9, height: 7, rx: 1.5, fill: '#ffffff', stroke: '#c9a227', 'stroke-width': 1.2, transform: `rotate(${(i % 3) * 12 - 12} ${gx + 4} ${gy + 3})` })); }
      const tx = 466, ttop = 120, tbot = 250, frac = (v.temp - 10) / 70;
      kids.push(R(tx, ttop, 18, tbot - ttop, '#ffffff', { w: 3, r: 9 }), R(tx + 4, tbot - 4 - (tbot - ttop - 8) * frac, 10, (tbot - ttop - 8) * frac, C.o, { w: 0, r: 5 }), CIRC(tx + 9, tbot + 8, 14, C.o, { w: 3 }), T(tx + 9, ttop - 12, `${v.temp}°C`, { z: 15, f: C.o }));
      kids.push(T(300, 34, `Water at ${v.temp}°C can dissolve ${num(lim, 0)} spoons of sugar`, { z: 20 }));
      kids.push(T(300, 62, `You added ${v.spoons} spoon${v.spoons === 1 ? '' : 's'}`, { z: 15, w: 600, f: '#6b5a8a' }));
      kids.push(T(300, 285, v.spoons === 0 ? `No sugar yet: this water can still take ${num(lim, 0)} spoons` : extra > 0 ? `${num(dis, 0)} dissolve, ${num(extra, 0)} ${extra === 1 ? 'stays' : 'stay'} at the bottom: the solution is saturated` : `${num(dis, 0)} dissolve and none is left over: the solution can still take ${num(lim - dis, 0)} more`, { z: 16, f: extra > 0 ? '#c2510e' : '#058a68' }));
      const say = v.spoons === 0 ? `There is no sugar in the water yet. At ${v.temp}°C this water could dissolve up to ${num(lim, 0)} spoons.`
        : extra > 0 ? `At ${v.temp}°C the water can dissolve ${num(lim, 0)} spoons. You added ${v.spoons}, so ${num(dis, 0)} dissolve and ${num(extra, 0)} ${extra === 1 ? 'settles' : 'settle'} at the bottom as sugar crystals. The solution is saturated: no more sugar will dissolve unless you warm the water.`
        : `At ${v.temp}°C the water can dissolve up to ${num(lim, 0)} spoons. You added ${v.spoons}, and all of it dissolved, so ${num(lim - v.spoons, 0)} more spoon${lim - v.spoons === 1 ? '' : 's'} could still dissolve. The solution is unsaturated.`;
      return { kids, say };
    },
  },
  seethrough: {
    subject: 'science', about: 'Hold different sheets between your eye and a picture. Through transparent materials (glass, water, cellophane) the picture is clear; through translucent ones (butter paper, frosted glass) it is seen but not clearly; through opaque ones (wood, cardboard, metal) it cannot be seen at all. For transparent, translucent and opaque materials, light, properties of materials.',
    sliders: [['m', 'Pick a sheet', 0, 7, 1, 0]],
    draw(v) {
      const mats = [['glass', 0, '#cfeaf7'], ['water', 0, '#9fd3f2'], ['cellophane paper', 0, '#f7c9e4'], ['butter paper', 1, '#f4ecd6'], ['frosted glass', 1, '#e3eef3'], ['wood', 2, '#b07a45'], ['cardboard', 2, '#c9a46a'], ['metal', 2, '#9aa5b1']];
      const [name, kind, col] = mats[v.m], word = ['transparent', 'translucent', 'opaque'][kind];
      const star = (op, blur) => s('g', { opacity: op, filter: blur ? 'url(#seeblur)' : null }, [s('polygon', { points: '450,90 466,135 514,135 476,163 490,208 450,181 410,208 424,163 386,135 434,135', fill: '#ffcc33', stroke: INK, 'stroke-width': 3 })]);
      const kids = [s('defs', {}, [s('filter', { id: 'seeblur' }, [s('feGaussianBlur', { stdDeviation: 7 })])]), star(1, kind === 1)];
      // the eye on the left, the sheet in the middle, the picture behind it
      kids.push(s('ellipse', { cx: 80, cy: 150, rx: 34, ry: 20, fill: '#fff', stroke: INK, 'stroke-width': 3 }), CIRC(92, 150, 10, '#3a2560', { w: 0 }), L(116, 150, 240, 150, '#9b8db8', 2, { 'stroke-dasharray': '6 6' }));
      kids.push(R(250, 40, 40, 220, col, { w: 3, r: 4, x: { opacity: kind === 2 ? 1 : kind === 1 ? 0.92 : 0.55 } }));
      if (kind === 2) kids.push(R(330, 60, 240, 180, '#ffffff', { w: 0 }), T(450, 156, '?', { z: 54, f: '#c9b8e8' }));
      kids.push(T(270, 284, name, { z: 15, w: 600 }), T(450, 284, word, { z: 16, w: 700, f: ['#058a68', '#c27c0e', '#c0392b'][kind] }));
      return { kids, say: [`Through ${name} the star is seen clearly: ${name} is transparent.`, `Through ${name} the star can be seen, but not clearly: ${name} is translucent.`, `Through ${name} the star cannot be seen at all: ${name} is opaque.`][kind] };
    },
  },
  plantparts: {
    subject: 'science', about: 'Tap each part of a plant and see it light up: roots under the soil, the stem, a leaf, the flower, the fruit and a seed. Each part has its own job. For parts of a plant, roots, stem, leaves, flowers, fruits and seeds, getting to know plants.',
    // The drawing is the control. The card's own words say "tap a part", and a slider that picked one of six names
    // was a form field under a picture the child was already reaching for. The range stays hidden in the page as
    // the state, so `solve-explore` still ticks a task by setting a value on it.
    drawnControls: ['part'],
    sliders: [['part', 'Tap a part of the plant', 0, 5, 1, 0]],
    // Nothing is named until the child taps: position 0 is the roots, and printing "You tapped: roots" on arrival
    // told a child the answer before they had looked at the plant.
    sliderText: (v, key, params, touched) => (key === 'part' && touched ? ['roots', 'stem', 'leaf', 'flower', 'fruit', 'seed'][v[key]] : ''),
    draw(v, params, t, sliders, touched) {
      const names = ['roots', 'stem', 'leaf', 'flower', 'fruit', 'seed'];
      const jobs = ['Roots hold the plant in the soil and take in water.', 'The stem holds the plant up and carries water to the leaves.', 'Leaves make food for the plant using sunlight.', 'The flower makes the fruit and the seeds.', 'The fruit protects the seeds inside it.', 'A seed can grow into a new plant.'];
      const picked = !!(touched && touched.has && touched.has('part'));
      const sel = picked ? Math.max(0, Math.min(5, v.part | 0)) : -1;
      const on = (n) => sel === n;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'pp-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [
          s('stop', { offset: '0%', 'stop-color': '#BFE0F2' }), s('stop', { offset: '62%', 'stop-color': '#EAF6FD' }), s('stop', { offset: '100%', 'stop-color': '#FFF6E4' }),
        ]),
        s('linearGradient', { id: 'pp-soil', x1: '0', y1: '0', x2: '0', y2: '1' }, [
          s('stop', { offset: '0%', 'stop-color': '#D2AE74' }), s('stop', { offset: '52%', 'stop-color': '#A9743D' }), s('stop', { offset: '100%', 'stop-color': '#845527' }),
        ]),
        s('radialGradient', { id: 'pp-glow' }, [
          s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.5' }), s('stop', { offset: '56%', 'stop-color': '#FFD451', 'stop-opacity': '0.15' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' }),
        ]),
      ]), R(0, 0, W, H, '#FFFDF6', { w: 0 })];
      // ---- the garden: sky, two clouds, the sun the leaves work in, a soft hill behind a field
      kids.push(R(0, 0, W, 202, 'url(#pp-sky)', { w: 0 }));
      for (const [cx, cy, cs] of [[196, 66, 1], [368, 44, 0.66]]) {
        kids.push(s('g', { opacity: '0.85' }, [
          s('ellipse', { cx, cy, rx: 30 * cs, ry: 9 * cs, fill: '#FFFFFF', stroke: 'none' }),
          s('ellipse', { cx: cx - 15 * cs, cy: cy - 5 * cs, rx: 16 * cs, ry: 8 * cs, fill: '#FFFFFF', stroke: 'none' }),
          s('ellipse', { cx: cx + 13 * cs, cy: cy - 6 * cs, rx: 19 * cs, ry: 9 * cs, fill: '#FFFFFF', stroke: 'none' }),
        ]));
      }
      kids.push(CIRC(508, 84, 44, 'url(#pp-glow)', { w: 0 }));
      for (let k = 0; k < 8; k++) {
        const ang = rad(k * 45 + 22), r0 = 26, r1 = 33;
        kids.push(L(508 + Math.cos(ang) * r0, 84 - Math.sin(ang) * r0, 508 + Math.cos(ang) * r1, 84 - Math.sin(ang) * r1, '#F0A93B', 2.6));
      }
      kids.push(CIRC(508, 84, 19, '#FFC94D', { w: 0 }), CIRC(508, 84, 19, 'none', { s: '#F0A93B', w: 2.2 }));
      kids.push(s('path', { d: 'M 0 172 Q 118 134 232 164 T 458 160 Q 536 146 600 170 L 600 208 L 0 208 Z', fill: '#B7DA9C', stroke: 'none', opacity: '0.9' }));
      kids.push(s('path', { d: 'M 0 190 Q 148 172 318 188 T 600 186 L 600 212 L 0 212 Z', fill: '#8FB864', stroke: 'none' }));
      for (let i = 0; i < 27; i++) {
        const bx = 4 + i * 22.4, tip = 194 + (i % 4) * 2.4;
        kids.push(L(bx, 209, bx + 2.6 + (i % 3) * 1.6, tip, '#5E8F3C', 2));
      }
      // ---- the soil, cut open so the roots are part of the picture rather than a diagram under it
      kids.push(s('ellipse', { cx: 300, cy: 204, rx: 46, ry: 8, fill: '#4E7A32', opacity: '0.22', stroke: 'none' }));
      kids.push(R(0, 208, W, 92, 'url(#pp-soil)', { w: 0 }));
      kids.push(L(0, 208, W, 208, '#6B4423', 3));
      kids.push(R(0, 276, W, 24, '#7A4F22', { w: 0, x: { opacity: '0.3' } }));
      for (const [px, py, prx, pry] of [[62, 234, 9, 4], [118, 258, 7, 3], [44, 282, 11, 5], [152, 246, 5, 2.6], [470, 232, 10, 4], [524, 266, 6, 3], [560, 288, 9, 4], [418, 290, 7, 3], [236, 292, 6, 3]]) {
        kids.push(s('ellipse', { cx: px, cy: py, rx: prx, ry: pry, fill: '#6B4423', opacity: '0.24', stroke: 'none' }));
      }
      // ---- the light: the tapped part sits in a warm glow that fades in, so the card answers the tap with motion
      if (sel >= 0) {
        const halos = { 0: [[300, 252, 70]], 1: [[300, 152, 54]], 2: [[262, 140, 46], [336, 118, 44]], 3: [[300, 74, 50]], 4: [[354, 184, 42]], 5: [[188, 242, 42]] }[sel] || [];
        for (const [hx, hy, hr] of halos) {
          const glow = CIRC(hx, hy, hr, 'url(#pp-glow)', { w: 0 });
          glow.append(s('animate', { attributeName: 'opacity', from: '0', to: '1', dur: '0.3s', fill: 'freeze' }));
          kids.push(glow);
        }
      }
      // ---- each part is built into its own list, then wrapped in a button: a generous invisible target over the
      // part plus its own visible shapes, so a tap anywhere on it selects it and the group is one screen-reader button.
      const rootsB = [], stemB = [], leafB = [], flowerB = [], fruitB = [], seedB = [];
      // ---- the roots, pale against the soil: a taproot with four laterals and the fine hairs that take in water
      const rootTone = on(0) ? '#FFF2D2' : '#F6E2BD', rootEdge = on(0) ? '#C9971F' : '#6B4423';
      const rootPaths = [
        ['M 300 206 C 302 232 296 260 300 288', 7],
        ['M 300 224 C 284 234 262 240 240 248', 5],
        ['M 300 244 C 320 250 340 258 360 266', 5],
        ['M 300 262 C 288 270 274 278 256 282', 4.5],
        ['M 300 272 C 314 280 328 284 340 292', 4],
      ];
      for (const [d, rw] of rootPaths) {
        rootsB.push(s('path', { d, fill: 'none', stroke: rootEdge, 'stroke-width': rw + 2.8, 'stroke-linecap': 'round' }));
        rootsB.push(s('path', { d, fill: 'none', stroke: rootTone, 'stroke-width': rw, 'stroke-linecap': 'round' }));
      }
      for (const [hx, hy, dx, dy] of [[286, 232, -8, -7], [312, 238, 8, -6], [254, 246, -9, 6], [270, 236, -7, -8], [332, 252, 8, 7], [348, 260, 7, -6], [268, 276, -8, 6], [286, 268, -6, 8], [318, 274, 7, 7]]) {
        rootsB.push(L(hx, hy, hx + dx, hy + dy, rootTone, 2.2));
      }
      // ---- the stem, a tapered pipe with a lit left edge
      const stemTone = on(1) ? '#93CE62' : '#6E9B47', stemEdge = on(1) ? '#C9971F' : '#456F2B';
      const stemD = 'M 299 208 C 299 172 297 136 300 100';
      stemB.push(s('path', { d: stemD, fill: 'none', stroke: stemEdge, 'stroke-width': 13, 'stroke-linecap': 'round' }));
      stemB.push(s('path', { d: stemD, fill: 'none', stroke: stemTone, 'stroke-width': 9.5, 'stroke-linecap': 'round' }));
      stemB.push(s('path', { d: 'M 296 204 C 296 172 294 140 297 110', fill: 'none', stroke: '#A9CD8B', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: '0.85' }));
      // ---- the two leaves, each with a midrib; the right one catches the sun
      const leafEdge = on(2) ? '#C9971F' : '#3E6B2C';
      leafB.push(s('path', { d: 'M 298 158 C 274 160 246 152 228 132 C 250 116 284 124 298 146 Z', fill: on(2) ? '#B4DB8C' : '#77A259', stroke: leafEdge, 'stroke-width': 2.4 }));
      leafB.push(s('path', { d: 'M 296 156 Q 262 148 234 134', fill: 'none', stroke: '#4E7A32', 'stroke-width': 2 }));
      leafB.push(s('path', { d: 'M 288 157 Q 266 152 250 143', fill: 'none', stroke: '#A9CD8B', 'stroke-width': 1.6, opacity: '0.7' }));
      leafB.push(s('path', { d: 'M 302 136 C 326 138 352 128 368 108 C 348 94 316 106 302 124 Z', fill: on(2) ? '#C6E6A0' : '#8FBE68', stroke: leafEdge, 'stroke-width': 2.4 }));
      leafB.push(s('path', { d: 'M 306 130 Q 336 124 362 110', fill: 'none', stroke: '#4E7A32', 'stroke-width': 2, opacity: '0.8' }));
      // ---- the flower: a back ring of petals, eight in front, a golden middle
      const petTone = on(3) ? '#FFCFE5' : '#F2A0C6', petEdge = on(3) ? '#C9971F' : '#B0577F';
      for (let i = 0; i < 8; i++) {
        flowerB.push(s('ellipse', { cx: 300, cy: 56, rx: 9, ry: 15, fill: '#E389B4', opacity: '0.55', stroke: 'none', transform: `rotate(${i * 45 + 22.5} 300 74)` }));
      }
      for (let i = 0; i < 8; i++) {
        flowerB.push(s('ellipse', { cx: 300, cy: 53, rx: 10.5, ry: 16.5, fill: petTone, stroke: petEdge, 'stroke-width': 1.8, transform: `rotate(${i * 45} 300 74)` }));
      }
      flowerB.push(CIRC(300, 74, 13.5, '#FFC94D', { s: '#C9971F', w: 2 }));
      for (let i = 0; i < 6; i++) {
        const ang = rad(i * 60);
        flowerB.push(CIRC(300 + 6 * Math.cos(ang), 74 + 6 * Math.sin(ang), 1.5, '#C9971F', { w: 0 }));
      }
      // ---- the fruit on a branch of its own, clear of the leaves, and the seed lying in a hollow in the soil
      fruitB.push(s('path', { d: 'M 302 162 C 316 168 332 174 340 178', fill: 'none', stroke: on(4) ? '#C9971F' : '#4E7A32', 'stroke-width': 3.6 }));
      fruitB.push(CIRC(354, 184, 15.5, on(4) ? '#F4754E' : '#E2603E', { s: on(4) ? '#C9971F' : '#A33A22', w: 2.2 }));
      fruitB.push(s('ellipse', { cx: 348, cy: 178, rx: 5.2, ry: 4, fill: '#F8B7A6', opacity: '0.85', stroke: 'none' }));
      fruitB.push(s('path', { d: 'M 347 170 L 354 163 L 362 170 L 354 175 Z', fill: '#4E7A32', stroke: 'none' }));
      seedB.push(s('ellipse', { cx: 192, cy: 244, rx: 32, ry: 18, fill: '#6B4423', opacity: '0.22', stroke: 'none' }));
      // A kidney bean rather than an oval: an Indian child knows rajma and chana, and two lobes with a dent read as a
      // seed where a plain oval read as a pebble. The pale hilum is the scar it was joined to the pod by, and a fine
      // rootlet has just broken out of the pointed end, so the part a new plant grows from looks alive.
      seedB.push(s('path', { d: 'M 194.4 223.3 C 209.1 224.5 217.6 236.7 214 248.9 C 210.3 261.1 193.2 264.7 181 257.4 C 171.3 251.3 168.8 242.8 173.7 239.1 C 178.6 235.5 184.7 237.9 187.1 242.8 C 192 247.7 199.3 245.2 200.5 237.9 C 201.8 230.6 198.1 223.3 194.4 223.3 Z', fill: on(5) ? '#E9B676' : '#D8A263', stroke: on(5) ? '#C9971F' : '#5E3B1C', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
      seedB.push(s('path', { d: 'M 178.6 246.4 C 182.2 242.8 187.1 241.6 190.8 241.6', fill: 'none', stroke: '#FBEDD4', 'stroke-width': 2.8, 'stroke-linecap': 'round' }));
      seedB.push(s('path', { d: 'M 200.5 253.8 C 206.6 257.4 210.3 261.1 211.5 266', fill: 'none', stroke: '#FBEDD4', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      const part = (n, label, boxes, items) => s('g', { 'data-choice': `part:${n}`, role: 'button', tabindex: '0', 'aria-label': label, style: 'cursor: pointer' }, [
        ...boxes.map(([bx, by, bw, bh]) => R(bx, by, bw, bh, '#000', { w: 0, x: { opacity: '0', 'pointer-events': 'all' } })),
        // The chosen part stays at full strength and the rest of the plant steps back, so "lit up" reads as a
        // spotlight rather than a fifth colour a child has to decode.
        s('g', { opacity: picked && !on(n) ? '0.5' : '1', style: 'transition: opacity .25s ease' }, items),
      ]);
      kids.push(part(0, 'the roots', [[226, 210, 150, 88]], rootsB));
      kids.push(part(1, 'the stem', [[272, 156, 56, 52], [282, 100, 36, 58]], stemB));
      kids.push(part(2, 'the leaves', [[212, 108, 74, 60], [318, 90, 72, 56]], leafB));
      kids.push(part(3, 'the flower', [[252, 34, 96, 76]], flowerB));
      kids.push(part(4, 'the fruit', [[328, 148, 66, 62]], fruitB));
      kids.push(part(5, 'the seed', [[150, 206, 80, 66]], seedB));
      // ---- the marker loop: a warm ring drawn round the part the child chose, so "the one you tapped" is a shape
      // on the card and not just a word in the corner. Drawn over the plant, after the parts, like a pencil circle.
      if (sel >= 0) {
        // Every ring is drawn twice: a cream halo under a warm amber line, so it reads on sky, on leaf and on soil
        // instead of sharing its colour with the thing it circles.
        const ringIt = (tag, attrs) => {
          kids.push(s(tag, { ...attrs, fill: 'none', stroke: '#FFFDF6', 'stroke-width': 6.5, 'stroke-linecap': 'round' }));
          const line = s(tag, { ...attrs, fill: 'none', stroke: '#E8853A', 'stroke-width': 3, 'stroke-linecap': 'round' });
          line.append(s('animate', { attributeName: 'stroke-opacity', from: '0', to: '1', dur: '0.25s', fill: 'freeze' }));
          kids.push(line);
        };
        // The stem is a line, not a blob: a tall ellipse round it crosses the leaves and reads as a stray circle, so
        // it gets a narrow pill along its own length. Everything else is ringed where it sits.
        if (sel === 1) ringIt('rect', { x: 287, y: 98, width: 26, height: 110, rx: 13 });
        else {
          const loops = {
            0: [[300, 252, 80, 44, -3]],
            2: [[298, 127, 74, 33, -12]],
            3: [[300, 74, 38, 38, 0]],
            4: [[354, 184, 25, 25, 0]],
            5: [[192, 245, 36, 24, -20]],
          }[sel] || [];
          for (const [lx, ly, rx, ry, rr] of loops) ringIt('ellipse', { cx: lx, cy: ly, rx, ry, transform: `rotate(${rr} ${lx} ${ly})` });
        }
      }
      // ---- the name of the part the child chose, as a chip on the card. The card's own heading above it already says
      // "Tap the parts of a plant", so a third instruction drawn inside the picture was only repeating it.
      if (picked) {
        kids.push(R(18, 10, 150, 34, '#FFC94D', { w: 2.2, s: '#C9971F', r: 17 }));
        kids.push(s('text', { x: 93, y: 33, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 800, fill: '#4A3A12', 'font-family': 'Fredoka, sans-serif' }, names[sel]));
      }
      return { kids, say: picked ? jobs[sel] : 'Six parts of a plant: roots, stem, leaves, flower, fruit and seed.' };
    },
  },
  eatenparts: {
    subject: 'science', about: 'A plant with roots, stem, leaves, fruit and seeds, and six foods from the book: spinach, carrot, potato, mango, rice and onion. Pick a food, then tap the part of the plant it is, and that part lights up on the plant. For food from plants, the parts of a plant we eat: leaves, roots, stems, fruits and seeds.',
    sliders: [['item', 'Pick a food', 0, 5, 1, 0], ['part', 'Which part of the plant is it?', 0, 4, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ item: ['spinach', 'carrot', 'potato', 'mango', 'rice', 'onion'], part: ['roots', 'stem', 'leaves', 'fruit', 'seeds'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const foods = ['spinach', 'carrot', 'potato', 'mango', 'rice', 'onion'];
      const partNames = ['roots', 'stem', 'leaves', 'fruit', 'seeds'];
      const right = [2, 0, 1, 3, 4, 1];
      const notes = ['Spinach leaves are leaves: we eat the green leaves of the plant.', 'A carrot is a root that grows under the soil.', 'A potato is a swollen stem that grows underground.', 'A mango is a fruit, and the fruit holds the seeds.', 'Rice grains are seeds: each grain can grow into a new plant.', 'An onion is a stem that stores food for the plant.'];
      const food = foods[v.item], want = right[v.item], ok = v.part === want, hot = C.o, calm = '#3f7d3a';
      const on = (n) => v.part === n;
      const kids = [R(0, 0, 600, 300, C.cream, { w: 0 }), R(0, 210, 600, 90, '#c9a46a', { w: 0 }), L(0, 210, 600, 210, '#8a5a2b', 3)];
      for (let i = 0; i < 7; i++) { const bx = 300 + (i - 3) * 7, bx2 = 300 + (i - 3) * 34; kids.push(L(bx, 210, bx2, 210 + 46 + (i % 3) * 12, on(0) ? hot : '#a9743d', on(0) ? 5 : 3)); }
      kids.push(R(294, 88, 12, 122, on(1) ? hot : calm, { w: 2, r: 4 }));
      kids.push(s('ellipse', { cx: 262, cy: 150, rx: 36, ry: 18, fill: on(2) ? hot : '#5fae4f', stroke: INK, 'stroke-width': 2, transform: 'rotate(-24 262 150)' }));
      kids.push(s('ellipse', { cx: 338, cy: 122, rx: 34, ry: 17, fill: on(2) ? hot : '#5fae4f', stroke: INK, 'stroke-width': 2, transform: 'rotate(22 338 122)' }));
      kids.push(L(304, 176, 352, 188, on(3) ? hot : calm, 4), CIRC(362, 196, 18, on(3) ? hot : '#e2583e', { w: 2 }));
      kids.push(L(294, 148, 250, 136, on(4) ? hot : calm, 4), s('ellipse', { cx: 234, cy: 133, rx: 18, ry: 10, fill: on(4) ? hot : '#b07a45', stroke: INK, 'stroke-width': 2, transform: 'rotate(-14 234 133)' }));
      for (let i = 0; i < 3; i++) kids.push(CIRC(226 + i * 8, 133, 2.6, INK, { w: 0 }));
      kids.push(T(300, 22, 'Which part of the plant is it?', { z: 18 }), T(300, 46, `Food: ${food}`, { z: 17, w: 800, f: C.p }));
      kids.push(T(16, 292, `You chose: ${partNames[v.part]}`, { z: 14, w: 600, f: ok ? '#1d7a45' : '#7a6b99', a: 'start' }));
      const say = ok ? `Yes. ${notes[v.item]}` : `Not the ${partNames[v.part]}. ${notes[v.item]}`;
      return { kids, say };
    },
  },
  twobins: {
    subject: 'science', about: 'Throw six everyday things into the right dustbin: the green bin for peels, leaves and eggshells that rot into compost, the blue bin for glass, plastic and paper that can be recycled. For waste, separating waste, green and blue dustbins, compost and recycling.',
    sliders: [['item', 'Pick a thing to throw away', 0, 5, 1, 0], ['bin', 'Which bin?', 0, 2, 1, 2]],
    sliderText: (v, key) => ({ item: ['banana peel', 'glass bottle', 'dry leaves', 'plastic bag', 'eggshell', 'newspaper'], bin: ['the green bin', 'the blue bin', 'not chosen yet'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const items = ['banana peel', 'glass bottle', 'dry leaves', 'plastic bag', 'eggshell', 'newspaper'];
      const kinds = ['green', 'blue', 'green', 'blue', 'green', 'blue'];
      const name = items[v.item], kind = kinds[v.item], chosen = v.bin !== 2, right = chosen && (v.bin === (kind === 'green' ? 0 : 1));
      const kids = [R(0, 0, 600, 300, C.cream, { w: 0 }), T(300, 22, 'Which bin does it go in?', { z: 19 })];
      kids.push(R(180, 34, 240, 84, '#ffffff', { w: 2.5, r: 12 }));
      if (v.item === 0) {
        kids.push(s('path', { d: 'M 264 106 Q 276 56 300 52 Q 324 56 336 106 Q 316 88 300 100 Q 284 88 264 106 Z', fill: '#f2c94c', stroke: INK, 'stroke-width': 2 }), CIRC(265, 106, 4, '#8a5a2b', { w: 1 }), CIRC(336, 106, 4, '#8a5a2b', { w: 1 }));
      } else if (v.item === 1) {
        kids.push(R(288, 50, 24, 52, '#bfe6f5', { w: 2, r: 5 }), R(294, 38, 12, 16, '#bfe6f5', { w: 2, r: 2 }), R(293, 62, 14, 26, '#7fbfff', { w: 0, r: 2 }));
      } else if (v.item === 2) {
        kids.push(s('ellipse', { cx: 284, cy: 76, rx: 24, ry: 12, fill: '#c98b3a', stroke: INK, 'stroke-width': 2, transform: 'rotate(-20 284 76)' }), s('ellipse', { cx: 318, cy: 86, rx: 22, ry: 11, fill: '#a9743d', stroke: INK, 'stroke-width': 2, transform: 'rotate(18 318 86)' }));
      } else if (v.item === 3) {
        kids.push(s('path', { d: 'M 280 56 h 40 l 6 48 h -52 Z', fill: '#dfe9f5', stroke: INK, 'stroke-width': 2 }), s('path', { d: 'M 288 56 q 4 -14 12 -14 q 8 0 12 14', fill: 'none', stroke: INK, 'stroke-width': 3 }));
      } else if (v.item === 4) {
        kids.push(s('path', { d: 'M 274 94 Q 274 54 300 52 Q 326 54 326 94 Q 313 84 300 92 Q 287 84 274 94 Z', fill: '#fff7e8', stroke: INK, 'stroke-width': 2 }));
      } else {
        kids.push(R(272, 54, 56, 42, '#f0ede6', { w: 2, r: 3 }));
        for (let r = 0; r < 3; r++) kids.push(L(280, 65 + r * 10, 320, 65 + r * 10, '#9aa5b1', 2));
      }
      kids.push(T(300, 136, name, { z: 16, w: 700 }));
      const binAt = (x, col, label, lit, ring) => {
        kids.push(R(x - 8, 184, 166, 13, lit ? col : '#d8d3e8', { w: 3, r: 5 }), R(x + 52, 190, 46, 7, lit ? '#ffffff' : '#b7b0cc', { w: 0, r: 3 }));
        kids.push(s('path', { d: `M ${x} 202 L ${x + 16} 274 L ${x + 134} 274 L ${x + 150} 202 Z`, fill: lit ? col : '#f8f5ee', stroke: ring ? '#c0392b' : INK, 'stroke-width': ring ? 6 : 3 }));
        kids.push(T(x + 75, 244, label, { z: 17, w: 700, f: lit ? '#ffffff' : '#3d2d5e' }));
        kids.push(T(x + 75, 288, lit ? 'yes, here' : ring ? 'not here' : 'choose me', { z: 14.5, w: 600, f: lit ? '#1d7a45' : ring ? '#c0392b' : '#7a6b99' }));
      };
      const wantGreen = kind === 'green';
      binAt(70, '#2e9e5b', 'GREEN BIN', right && wantGreen, chosen && !right && v.bin === 0);
      binAt(365, '#1f63d9', 'BLUE BIN', right && !wantGreen, chosen && !right && v.bin === 1);
      let msg;
      if (!chosen) msg = 'Pick a bin: green eats plant and food scraps, blue takes glass, plastic and paper.';
      else if (right) msg = `Yes. The ${name} goes in the ${kind} bin. ${wantGreen ? 'It rots and becomes compost, food for plants.' : 'It is washed and made into new things: recycling.'}`;
      else msg = `Not that one. The ${name} does not belong there. ${wantGreen ? 'It is a plant or food scrap, so it rots into compost.' : 'It is glass, plastic or paper, so it can be made again.'}`;
      return { kids, say: msg };
    },
     },
  mattersort: {
    subject: 'science', about: 'Sort eight substances into mixture, element or compound: air, brass and sand with water are mixtures, oxygen and iron are elements, and water, salt and sugar are compounds. For mixtures and their components, pure substances, elements, compounds and alloys.',
    sliders: [['item', 'Pick a substance', 0, 7, 1, 0], ['group', 'Which group?', 0, 3, 1, 3]],
    sliderText: (v, key) => (key === 'group' ? ['a mixture','an element','a compound','not sorted yet'][v.group] : ''),
    draw(v) {
      const items = [
        ['air', 0, 'Air is a uniform mixture of gases, mostly nitrogen, and each gas keeps its own properties.'],
        ['brass', 0, 'Brass is an alloy: copper and zinc mixed so evenly that it looks like one metal, yet it is still a mixture.'],
        ['water', 2, 'Water is a compound of hydrogen and oxygen in a 2:1 ratio, and current can break it back into the two gases.'],
        ['oxygen', 1, 'Oxygen is an element: every particle is an oxygen atom, one kind throughout.'],
        ['salt', 2, 'Sodium chloride is a compound of sodium and chlorine in a 1:1 ratio.'],
        ['iron', 1, 'Iron is an element, a metal. It cannot be broken down into a simpler substance.'],
        ['sugar', 2, 'Sugar is a compound of carbon, hydrogen and oxygen; heating it gives carbon and water.'],
        ['sand and water', 0, 'Sand and water is a non-uniform mixture: you can still see the sand and the water.'],
      ];
      const names = ['MIXTURE', 'ELEMENT', 'COMPOUND'];
      const [name, kind, why] = items[v.item];
      const chosen = v.group !== 3, right = chosen && v.group === kind;
      const kids = [R(0, 0, 600, 300, C.cream, { w: 0 })];
      kids.push(R(150, 18, 300, 86, '#ffffff', { w: 3, r: 14 }));
      kids.push(T(300, 58, name, { z: 24, w: 700 }));
      kids.push(T(300, 86, 'what is it made of?', { z: 14, w: 600, f: '#6b5a8a' }));
      const boxAt = (x, label, idx) => {
        const lit = chosen && v.group === idx, ok = lit && idx === kind, wrong = lit && idx !== kind;
        const fill = ok ? '#d8f3e0' : wrong ? '#fde3e3' : '#ffffff';
        kids.push(R(x, 150, 170, 110, fill, { w: ok || wrong ? 6 : 3, s: ok ? '#1d7a45' : wrong ? '#c0392b' : INK, r: 12 }));
        kids.push(T(x + 85, 194, label, { z: 18, w: 700, f: ok ? '#1d7a45' : wrong ? '#c0392b' : INK }));
        kids.push(T(x + 85, 226, ok ? 'yes' : wrong ? 'no' : 'choose me', { z: 14.5, w: 600, f: ok ? '#1d7a45' : wrong ? '#c0392b' : '#7a6b99' }));
      };
      boxAt(30, names[0], 0);
      boxAt(215, names[1], 1);
      boxAt(400, names[2], 2);
      const say = !chosen
        ? `What is ${name} made of? Slide to a group: a mixture keeps its parts, an element is one kind of particle, a compound is elements joined in a fixed ratio.`
        : right ? `Yes. ${why}`
        : `Not that one. ${why}`;
      return { kids, say };
    },
  },
  plate: {
    steppers: true,
    subject: 'science', about: 'Fill a plate with servings from the three food groups: energy food (roti, rice), body-building food (dal, egg, milk) and protective food (vegetables, fruit), plus junk food on the side. The pieces of the plate grow with the servings, so protective food as the biggest part shows what a balanced plate looks like. For food groups, energy-giving, body-building and protective food, a balanced plate, junk food and healthy eating.',
    sliders: [['grain', 'Energy food: roti, rice (servings)', 0, 4, 1, 0], ['protein', 'Body-building food: dal, egg (servings)', 0, 4, 1, 0], ['veg', 'Protective food: vegetables, fruit (servings)', 0, 4, 1, 0], ['junk', 'Junk food on the side: chips, soft drink (pieces)', 0, 4, 1, 0]],
    draw(v) {
      const cx = 230, cy = 165, rr = 100, kids = [], groups = [
        ['grain', 'Energy food', '#fbeccd', '#f2c14e'],
        ['protein', 'Body-building food', '#fde3d3', '#e76f51'],
        ['veg', 'Protective food', '#e6f4d8', '#43a047'],
      ];
      const total = v.grain + v.protein + v.veg;
      const point = (a, dist) => [cx + dist * Math.sin(rad(a)), cy - dist * Math.cos(rad(a))];
      kids.push(CIRC(cx, cy + 3, rr + 9, '#e9e2f5', { w: 0 }), CIRC(cx, cy, rr + 8, '#ffffff', { w: 4 }));
      const foodAt = (kind, x, y, k) => {
        if (kind === 'grain') {
          kids.push(CIRC(x, y, 15, '#f2c14e', { w: 2 }));
          kids.push(CIRC(x - 4, y - 3, 1.7, '#b07d18', { w: 0 }), CIRC(x + 4, y - 1, 1.7, '#b07d18', { w: 0 }), CIRC(x, y + 5, 1.7, '#b07d18', { w: 0 }));
        } else if (kind === 'protein') {
          kids.push(s('path', { d: `M ${x - 15} ${y - 4} Q ${x} ${y + 20} ${x + 15} ${y - 4} Z`, fill: '#f4a261', stroke: INK, 'stroke-width': 2 }), CIRC(x - 5, y + 1, 2.6, '#d97706', { w: 0 }), CIRC(x + 5, y + 2, 2.6, '#d97706', { w: 0 }), CIRC(x, y + 7, 2.6, '#d97706', { w: 0 }));
        } else if (k % 2 === 0) {
          kids.push(s('polygon', { points: `${x},${y - 15} ${x + 12},${y + 11} ${x - 12},${y + 11}`, fill: '#e2583e', stroke: INK, 'stroke-width': 2 }), s('polygon', { points: `${x},${y - 15} ${x + 13},${y - 18} ${x + 8},${y - 9}`, fill: '#43a047', stroke: INK, 'stroke-width': 2 }));
        } else {
          kids.push(CIRC(x, y + 2, 13, '#ffb703', { w: 2 }), s('path', { d: `M ${x} ${y - 10} Q ${x + 12} ${y - 20} ${x + 16} ${y - 10} Q ${x + 8} ${y - 5} ${x} ${y - 10}`, fill: '#43a047', stroke: INK, 'stroke-width': 2 }));
        }
      };
      let a0 = 0;
      for (const [key, label, pale, strong] of groups) {
        const n = v[key];
        if (!n) continue;
        const span = (n / total) * 360, a1 = a0 + span, mid = a0 + span / 2;
        if (span > 359.5) kids.push(CIRC(cx, cy, rr, pale, { w: 2 }));
        else { const [x0, y0] = point(a0, rr), [x1, y1] = point(a1, rr); kids.push(s('path', { d: `M ${cx} ${cy} L ${x0} ${y0} A ${rr} ${rr} 0 ${span > 180 ? 1 : 0} 1 ${x1} ${y1} Z`, fill: pale, stroke: INK, 'stroke-width': 2 })); }
        for (let k = 0; k < n; k++) {
          const a = n === 1 ? mid : a0 + (span * (k + 0.5)) / n, [x, y] = point(a, rr * 0.56);
          foodAt(key, x, y, k);
        }
        a0 = a1;
      }
      if (!total) kids.push(T(cx, cy + 6, 'put some food', { z: 18, w: 700, f: '#8a7fa8' }), T(cx, cy + 28, 'on the plate', { z: 18, w: 700, f: '#8a7fa8' }));
      else kids.push(CIRC(cx, cy, 5, '#ffffff', { w: 2 }));
      kids.push(T(cx, 40, 'a thali: fill the plate', { z: 16, w: 700 }));
      // the junk food sits on its own small tray, off the plate
      kids.push(R(24, 108, 92, 104, '#fff7e8', { w: 3, r: 10 }), T(70, 96, 'sometimes food', { z: 15, w: 700, f: '#c2510e' }));
      for (let k = 0; k < v.junk; k++) {
        const x = 47 + (k % 2) * 44, y = 140 + Math.floor(k / 2) * 42;
        if (k % 2 === 0) kids.push(s('polygon', { points: `${x - 14},${y - 16} ${x + 14},${y - 14} ${x + 13},${y + 17} ${x - 13},${y + 16}`, fill: '#e2583e', stroke: INK, 'stroke-width': 2 }), T(x, y + 6, 'chips', { z: 10.5, w: 700, f: '#fff' }));
        else kids.push(s('polygon', { points: `${x - 11},${y - 14} ${x + 11},${y - 14} ${x + 8},${y + 16} ${x - 8},${y + 16}`, fill: '#3a86ff', stroke: INK, 'stroke-width': 2 }), L(x + 2, y - 14, x + 12, y - 26, '#e2583e', 3), T(x, y + 6, 'drink', { z: 10.5, w: 700, f: '#fff' }));
      }
      const balanced = v.grain >= 1 && v.protein >= 1 && v.veg >= 2 && v.veg > v.grain && v.veg > v.protein;
      const missing = [v.grain < 1 ? 'energy food' : null, v.protein < 1 ? 'body-building food' : null, v.veg < 1 ? 'protective food' : null].filter(Boolean);
      const verdict = !total && !v.junk ? 'an empty plate' : !total ? 'only junk food' : balanced ? 'a balanced plate' : missing.length ? `add ${missing.join(' and ')}` : v.veg <= v.grain || v.veg <= v.protein ? 'add more protective food' : 'keep adding food';
      kids.push(T(cx, 288, verdict, { z: 15, w: 700, f: balanced ? '#058a68' : total ? '#c2510e' : '#8a7fa8' }));
      const x0 = 372;
      kids.push(T(x0 + 60, 62, 'on the plate', { z: 16, w: 700 }));
      groups.forEach(([key, label, pale, strong], i) => {
        const y = 92 + i * 30;
        kids.push(CIRC(x0 + 8, y, 8, pale, { w: 2, s: strong }), T(x0 + 24, y + 5, `${label}: ${v[key]}`, { z: 15, w: 700, a: 'start' }));
      });
      kids.push(L(x0, 186, x0 + 190, 186, '#ddd6ee', 2), T(x0 + 95, 208, 'A balanced plate has', { z: 14.5, w: 600, f: '#6b5a8a' }), T(x0 + 95, 230, 'protective food as the', { z: 14.5, w: 600, f: '#6b5a8a' }), T(x0 + 95, 252, 'biggest part.', { z: 14.5, w: 600, f: '#6b5a8a' }));
      if (v.junk) kids.push(T(x0 + 95, 276, 'junk food is not every day', { z: 14, w: 700, f: '#c2510e' }));
      const say = !total && !v.junk ? 'The plate is empty. Put some roti, dal, vegetables or fruit on it.' : !total ? `There are ${v.junk} pieces of junk food and nothing on the plate. Chips and soft drinks have a lot of oil, salt and sugar: they are sometimes food, not a meal.` : `${balanced ? 'This is a balanced plate' : 'This plate is not balanced yet'}: ${v.grain} of energy food, ${v.protein} of body-building food and ${v.veg} of protective food. ${balanced ? 'Protective food is the biggest part, so it has vitamins to fight illness, with some energy food and body-building food.' : missing.length ? `Add ${missing.join(' and ')}.` : 'Make protective food the biggest part of the plate.'}${v.junk ? ' The junk food on the side is a sometimes food.' : ''}`;
      return { kids, say };
    },
  },
  solids: {
    subject: 'maths', about: 'Turn a 3D shape (cube, cuboid, triangular prism, square pyramid, triangular pyramid) and count its faces, corners and edges. The counts come from the shape itself, and F + V - E is always 2. For 3D shapes, faces, edges, vertices or corners, prisms and pyramids, nets.',
    sliders: [['shape', 'Shape: cube, cuboid, triangular prism, square pyramid, triangular pyramid', 0, 4, 1, 0], ['turn', 'Turn it (degrees)', 0, 345, 15, 30]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ shape: ['a cube', 'a cuboid', 'a triangular prism', 'a square pyramid', 'a triangular pyramid'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const tri = [[0, -1], [0.87, 0.5], [-0.87, 0.5]], box = (a, b, c) => [[-a, -b, -c], [a, -b, -c], [a, b, -c], [-a, b, -c], [-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]];
      const boxFaces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
      const shapes = [
        ['cube', box(1, 1, 1), boxFaces],
        ['cuboid', box(1.5, 0.8, 0.8), boxFaces],
        ['triangular prism', [...tri.map(([u, w]) => [-1.3, w * 0.9, u * 0.9]), ...tri.map(([u, w]) => [1.3, w * 0.9, u * 0.9])], [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]],
        ['square pyramid', [[-1, 0.8, -1], [1, 0.8, -1], [1, 0.8, 1], [-1, 0.8, 1], [0, -1.1, 0]], [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]],
        ['triangular pyramid', [...tri.map(([x, z]) => [x * 1.2, 0.7, z * 1.2]), [0, -1.1, 0]], [[0, 1, 2], [0, 1, 3], [1, 2, 3], [2, 0, 3]]],
      ];
      const [name, pts, faces] = shapes[v.shape], edges = new Set();
      for (const f of faces) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; edges.add(a < b ? `${a}-${b}` : `${b}-${a}`); });
      const F = faces.length, V = pts.length, E = edges.size, a = (v.turn * Math.PI) / 180, tilt = 0.6;
      const proj = ([x, y, z]) => { const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a); const y1 = y * Math.cos(tilt) - z1 * Math.sin(tilt); return [200 + x1 * 80, 150 + y1 * 80]; };
      const P = pts.map(proj), kids = [];
      for (const f of faces) kids.push(s('polygon', { points: f.map((i) => P[i].join(',')).join(' '), fill: C.p, 'fill-opacity': 0.12, stroke: 'none' }));
      for (const e of edges) { const [i, j] = e.split('-').map(Number); kids.push(L(P[i][0], P[i][1], P[j][0], P[j][1], INK, 3)); }
      for (const p of P) kids.push(CIRC(p[0], p[1], 5.5, C.o, { w: 1.5 }));
      kids.push(T(470, 40, name, { z: 18 }), T(470, 92, `faces: ${F}`, { z: 17, w: 600, f: '#6b45c8' }), T(470, 128, `corners: ${V}`, { z: 17, w: 600, f: '#c2510e' }), T(470, 164, `edges: ${E}`, { z: 17, w: 600 }));
      kids.push(T(470, 222, `${F} + ${V} − ${E} = ${F + V - E}`, { z: 17, w: 700, f: '#058a68' }));
      return { kids, say: `A ${name} has ${F} faces, ${V} corners and ${E} edges. Faces + corners − edges = ${F} + ${V} − ${E} = ${F + V - E}.` };
    },
  },
  compass: {
    subject: 'maths', about: 'Draw a circle with a compass: open the compass to a radius and every point on the circle is that far from the centre. Turn a fold line: every diameter passes through the centre and is twice the radius. For circles, centre, radius, diameter, using a compass (no pi).',
    sliders: [['r', 'Open the compass (radius in cm)', 1, 6, 1, 3], ['fold', 'Turn the fold line (degrees)', 0, 165, 15, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'r' ? `radius ${v.r} cm` : `turned ${v.fold}°`),
    draw(v) {
      const rCm = Math.max(1, Math.min(6, v.r | 0));
      const fold = Math.max(0, Math.min(165, Math.round((v.fold || 0) / 15) * 15));
      const cx = 198, cy = 158, rad = rCm * 16, kids = [];
      // A sheet of drawing paper on a warm wooden desk, a real drawing compass standing on it: needle
      // at the centre, pencil on the rim, the circle it has drawn, the fold-line diameter, and one
      // taped note carrying the read-out. The compass keeps a fixed leg length, so opening the radius
      // spreads the legs wider and brings the hinge lower, the way a real pair does.
      kids.push(s('defs', {}, [
        s('linearGradient', { id: 'cp-desk', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F6E3BF' }), s('stop', { offset: '100%', 'stop-color': '#E4BE87' })]),
        s('radialGradient', { id: 'cp-glow', gradientUnits: 'userSpaceOnUse', cx: '104', cy: '0', r: '250' }, [s('stop', { offset: '0%', 'stop-color': '#FFE7A8', 'stop-opacity': '0.6' }), s('stop', { offset: '100%', 'stop-color': '#FFE7A8', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'cp-paper', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFFEF9' }), s('stop', { offset: '100%', 'stop-color': '#FFF7E6' })]),
        s('linearGradient', { id: 'cp-metal', x1: '0', y1: '0', x2: '1', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F7FAFB' }), s('stop', { offset: '55%', 'stop-color': '#C9D4DA' }), s('stop', { offset: '100%', 'stop-color': '#8C99A3' })]),
        s('linearGradient', { id: 'cp-note', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFFDF8' }), s('stop', { offset: '100%', 'stop-color': '#FFF5E2' })]),
      ]));
      kids.push(R(0, 0, W, H, 'url(#cp-desk)', { w: 0 }));
      kids.push(s('circle', { cx: 104, cy: 0, r: 250, fill: 'url(#cp-glow)' }));
      for (const [gy, op] of [[10, 0.12], [291, 0.1]]) kids.push(s('path', { d: `M -10 ${gy} Q 150 ${gy - 4} 300 ${gy} T 610 ${gy - 2}`, fill: 'none', stroke: '#C99C5E', 'stroke-width': 2, opacity: op }));
      // the sheet, its soft shadow, and a faint pencil dust at the edge
      kids.push(R(20, 21, 566, 266, 'rgba(90,60,20,0.16)', { w: 0, r: 6 }));
      kids.push(R(16, 16, 566, 266, 'url(#cp-paper)', { w: 2.2, s: '#E3D4B4', r: 6 }));
      // 24 guide dots at the same distance from the centre, then the circle drawn through them
      for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; kids.push(CIRC(cx + rad * Math.cos(t), cy + rad * Math.sin(t), 2.2, '#8D7FB5', { w: 0, x: { opacity: 0.62 } })); }
      kids.push(CIRC(cx, cy, rad, 'none', { s: '#6B45C8', w: 3.2 }));
      // the fold line: a diameter crease rotating about the centre; its two ends are marked on the rim
      const fa = ((fold + 150) * Math.PI) / 180, fx = rad * Math.cos(fa), fy = rad * Math.sin(fa);
      kids.push(L(cx + fx, cy - fy, cx - fx, cy + fy, C.o, 3.6, { 'stroke-dasharray': '10 7' }));
      const endR = Math.max(2.8, Math.min(4.6, rad * 0.085));
      kids.push(CIRC(cx + fx, cy - fy, endR, '#FFFDF7', { s: C.o, w: 2.4 }), CIRC(cx - fx, cy + fy, endR, '#FFFDF7', { s: C.o, w: 2.4 }));
      // the radius: the opening between the needle at the centre and the pencil on the rim
      kids.push(L(cx, cy, cx + rad, cy, C.g, 3.6));
      // label the centre from the corner of the sheet, outside every circle the crease can cross, so
      // the turning diameter never has to cut through the word
      kids.push(L(89, 45, 190, 150, 'rgba(42,26,74,0.5)', 1.8));
      kids.push(T(34, 45, 'centre', { z: 17, w: 800, a: 'start' }));
      // the compass: fixed leg length, hinge above the span, needle leg to the centre, pencil leg to the rim
      const LEG = 116, half = rad / 2, hd = Math.sqrt(LEG * LEG - half * half);
      const hx = cx + half, hy = cy - hd, px = cx + rad, py = cy;
      const poly = (a, b, wa, wb, fill, more = {}, dx = 0, dy = 0) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], len = Math.hypot(ux, uy) || 1;
        const nx = -uy / len, ny = ux / len;
        const pts = [[a[0] + nx * wa, a[1] + ny * wa], [b[0] + nx * wb, b[1] + ny * wb], [b[0] - nx * wb, b[1] - ny * wb], [a[0] - nx * wa, a[1] - ny * wa]]
          .map(([x, y]) => `${num(x + dx)} ${num(y + dy)}`).join(' L ');
        return s('path', { d: `M ${pts} Z`, fill, ...more });
      };
      kids.push(poly([hx, hy], [cx, cy], 4.5, 1.4, 'rgba(70,45,15,0.13)', { stroke: 'none' }, 5, 7));
      kids.push(poly([hx, hy], [px, py], 4.5, 1.4, 'rgba(70,45,15,0.13)', { stroke: 'none' }, 5, 7));
      kids.push(s('ellipse', { cx: hx + 6, cy: hy + 9, rx: 11, ry: 8, fill: 'rgba(70,45,15,0.12)' }));
      // needle leg
      kids.push(poly([hx, hy], [cx, cy], 5, 1.4, 'url(#cp-metal)', { stroke: '#46525A', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      // pencil leg: metal bar down to a clamp, then a pencil whose graphite tip meets the circle
      const ux = (px - hx) / LEG, uy = (py - hy) / LEG, at = (d) => [px - ux * d, py - uy * d];
      kids.push(poly([hx, hy], at(30), 5, 3.4, 'url(#cp-metal)', { stroke: '#46525A', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(poly(at(40), at(9), 3.8, 3.8, C.y, { stroke: '#8A5A00', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }));
      kids.push(poly(at(9), at(2.6), 3.8, 1.2, '#EBC792', { stroke: '#8A5A00', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
      kids.push(poly(at(2.8), at(0), 1.3, 0.4, '#2a1a4a', { stroke: 'none' }));
      kids.push(poly(at(37), at(29), 4.6, 4.6, '#8E9BA5', { stroke: '#46525A', 'stroke-width': 1.6 }));
      // hinge, stem and knob
      kids.push(L(hx, hy - 6, hx, hy - 13, '#5E6B72', 5.5));
      kids.push(CIRC(hx, hy - 15.4, 5.2, 'url(#cp-metal)', { s: '#46525A', w: 1.8 }));
      kids.push(CIRC(hx - 1.5, hy - 17, 1.5, 'rgba(255,255,255,0.75)', { w: 0 }));
      kids.push(CIRC(hx, hy, 10.5, 'url(#cp-metal)', { s: '#46525A', w: 2 }));
      kids.push(CIRC(hx, hy, 5.6, '#DCE5EA', { s: '#5E6B72', w: 1.6 }));
      kids.push(CIRC(hx, hy, 2.2, '#46525A', { w: 0 }));
      kids.push(CIRC(cx, cy, 4.2, INK, { w: 0 }));
      // the taped note is the one read-out: radius and diameter in their own colours, then the sum
      kids.push(R(402, 44, 172, 228, 'rgba(90,60,20,0.14)', { w: 0, r: 10 }));
      kids.push(R(398, 40, 172, 228, 'url(#cp-note)', { w: 2.4, s: '#D8C49C', r: 10 }));
      kids.push(s('g', { transform: 'rotate(-13 422 44)' }, [R(404, 38, 36, 12, '#F4E6BC', { w: 1.2, s: '#D8C49C', r: 1.5, x: { opacity: 0.92 } })]));
      kids.push(s('g', { transform: 'rotate(12 554 44)' }, [R(536, 38, 36, 12, '#F4E6BC', { w: 1.2, s: '#D8C49C', r: 1.5, x: { opacity: 0.92 } })]));
      kids.push(L(412, 80, 438, 80, C.g, 4.2), T(446, 86, 'radius', { z: 18, w: 800, a: 'start', f: '#05795C' }));
      kids.push(T(412, 128, `${rCm} cm`, { z: 36, w: 800, a: 'start', f: '#05795C' }));
      kids.push(L(412, 142, 556, 142, '#E6D8BC', 1.6));
      kids.push(L(412, 164, 438, 164, C.o, 4.2, { 'stroke-dasharray': '7 4' }), T(446, 170, 'diameter', { z: 18, w: 800, a: 'start', f: '#B84A14' }));
      kids.push(T(412, 212, `${2 * rCm} cm`, { z: 44, w: 800, a: 'start', f: '#C2510E' }));
      kids.push(L(412, 226, 556, 226, '#E6D8BC', 1.6));
      kids.push(T(483, 254, `${rCm} + ${rCm} = ${2 * rCm}`, { z: 20, w: 800 }));
      return { kids, say: `Open to ${rCm} cm, the compass draws a circle where every point is ${rCm} cm from the centre: that is the radius. The fold line is a diameter, ${2 * rCm} cm long, twice the radius, and it always passes through the centre.` };
    },
  },
  gridwalk: {
    subject: 'maths', about: 'Walk on a 4 by 4 grid from the bottom-left square. Move right and up (no diagonal moves) and count the steps to reach the flower, the mango or the orange. Rows and columns are counted from the bottom-left corner. For grids, positions, rows and columns, directions, maps and paths.',
    sliders: [['right', 'Steps to the right', 0, 3, 1, 0], ['up', 'Steps up', 0, 3, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ right: ['no step right', '1 to the right', '2 to the right', '3 to the right'], up: ['no step up', '1 up', '2 up', '3 up'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const x0 = 90, y0 = 270, sz = 60, cell = (c, r) => [x0 + c * sz + sz / 2, y0 - r * sz - sz / 2], kids = [];
      const things = [['flower', 2, 3, '\u{1F33C}'], ['mango', 3, 1, '\u{1F96D}'], ['orange', 1, 2, '\u{1F34A}']];
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) kids.push(R(x0 + c * sz, y0 - (r + 1) * sz, sz, sz, (c + r) % 2 ? '#f3f0ff' : '#ffffff', { w: 2 }));
      for (let i = 0; i < 4; i++) kids.push(T(x0 + i * sz + sz / 2, y0 + 20, `col ${i + 1}`, { z: 16, w: 600, f: '#6b5a8a' }), T(x0 - 26, y0 - i * sz - sz / 2 + 4, `row ${i + 1}`, { z: 16, w: 600, f: '#6b5a8a' }));
      for (const [, c, r, e] of things) { const [x, y] = cell(c, r); kids.push(T(x, y + 10, e, { z: 30 })); }
      let path = `M ${cell(0, 0).join(' ')}`; for (let i = 1; i <= v.right; i++) path += ` L ${cell(i, 0).join(' ')}`; for (let j = 1; j <= v.up; j++) path += ` L ${cell(v.right, j).join(' ')}`;
      kids.push(s('path', { d: path, fill: 'none', stroke: C.o, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      const [mx, my] = cell(v.right, v.up); kids.push(CIRC(mx, my, 25, 'none', { s: C.p, w: 5 }));
      const here = things.find(([, c, r]) => c === v.right && r === v.up), steps = v.right + v.up;
      kids.push(T(470, 80, `row ${v.up + 1}, column ${v.right + 1}`, { z: 17, w: 700 }), T(470, 116, `${steps} step${steps === 1 ? '' : 's'}`, { z: 17, w: 700, f: '#c2510e' }));
      if (here) kids.push(T(470, 156, `found the ${here[0]}!`, { z: 17, w: 700, f: '#058a68' }));
      return { kids, say: `${steps ? `${v.right} step${v.right === 1 ? '' : 's'} right and ${v.up} step${v.up === 1 ? '' : 's'} up` : 'Start'}: you are in row ${v.up + 1}, column ${v.right + 1}${here ? `, on the ${here[0]}` : ''}. ${steps} step${steps === 1 ? '' : 's'} in all, with no diagonal moves.` };
    },
  },
  jumps: {
    subject: 'maths', about: 'Two animals jump along a number line from 0: a frog jumps 3, a squirrel 4, a rabbit 6 and a kangaroo 8. Each lands on the multiples of its jump; where both land are the common multiples. For multiples, common multiples, skip counting, times tables.',
    sliders: [['a', 'First animal', 0, 3, 1, 0], ['b', 'Second animal', 0, 3, 1, 1]],
    sliderText: (v, key) => (key === 'a' || key === 'b' ? ['frog', 'squirrel', 'rabbit', 'kangaroo'][v[key]] : ''),
    draw(v) {
      const zoo = [['frog', 3, '#2fa84f'], ['squirrel', 4, '#c2510e'], ['rabbit', 6, '#6b45c8'], ['kangaroo', 8, '#1f63d9']], top = 48;
      const [an, ja, ca] = zoo[v.a], [bn, jb, cb] = zoo[v.b], x = (n) => 30 + (n / top) * 540, y = 160, kids = [L(x(0), y, x(top), y, INK, 3)];
      for (let n = 0; n <= top; n++) kids.push(L(x(n), y - (n % 6 ? 5 : 9), x(n), y + (n % 6 ? 5 : 9), INK, n % 6 ? 1.2 : 2), ...(n % 6 ? [] : [T(x(n), y + (v.a === v.b ? 28 : 34 + jb * 7), String(n), { z: 14, w: 600 })]));
      const arcs = (j, col, up) => { for (let n = 0; n + j <= top; n += j) kids.push(s('path', { d: `M ${x(n)} ${y} Q ${(x(n) + x(n + j)) / 2} ${y + (up ? -1 : 1) * (14 + j * 7)} ${x(n + j)} ${y}`, fill: 'none', stroke: col, 'stroke-width': 2.5 })); };
      arcs(ja, ca, true); if (v.b !== v.a) arcs(jb, cb, false);
      const both = []; for (let n = 1; n <= top; n++) if (n % ja === 0 && n % jb === 0) both.push(n);
      for (const n of both) kids.push(CIRC(x(n), y, 9, '#ffcc33', { w: 2.5 }));
      kids.push(T(20, 30, `${an} jumps ${ja}`, { a: 'start', z: 16, w: 700, f: ca }), T(20, 286, v.a === v.b ? 'pick a different second animal' : `${bn} jumps ${jb}`, { a: 'start', z: 16, w: 700, f: v.a === v.b ? '#6b5a8a' : cb }), T(580, 30, both.length ? `both land on ${both.join(', ')}` : '', { a: 'end', z: 14, w: 700, f: '#a86b00' }));
      return { kids, say: v.a === v.b ? `The ${an} lands on the multiples of ${ja}: ${Array.from({ length: Math.floor(top / ja) }, (_, i) => (i + 1) * ja).join(', ')}.` : `The ${an} lands on multiples of ${ja} and the ${bn} on multiples of ${jb}. Up to ${top}, they both land on ${both.join(', ')}: these are common multiples of ${ja} and ${jb}, and the first is ${both[0]}.` };
    },
  },
  clock: {
    subject: 'maths', about: 'Set an analogue clock and see the same time as AM/PM and on a 24-hour digital clock: 8:00 PM is 20:00, 12:00 AM is 00:00. For telling time, hours and minutes, AM and PM, 24-hour clock, quarter and half past.',
    sliders: [['hour', 'Hour of the day', 0, 23, 1, 8], ['minute', 'Minutes', 0, 55, 5, 0]],
    sliderText: (v, key) => (key === 'hour' ? `${((v.hour + 11) % 12) + 1} ${v.hour < 12 ? 'am' : 'pm'}` + (v.minute ? `:${String(v.minute).padStart(2, '0')}` : '') : ''),
    draw(v) {
      const cx = 160, cy = 150, rr = 105, h12 = v.hour % 12 === 0 ? 12 : v.hour % 12, ampm = v.hour < 12 ? 'AM' : 'PM', pad = (n) => String(n).padStart(2, '0'), kids = [];
      const night = v.hour < 6 || v.hour >= 19;
      kids.push(CIRC(cx, cy, rr, '#ffffff', { w: 4 }));
      for (let i = 1; i <= 12; i++) { const t = (i / 12) * Math.PI * 2; kids.push(T(cx + 82 * Math.sin(t), cy - 82 * Math.cos(t) + 6, String(i), { z: 16, w: 700 })); }
      for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, r1 = i % 5 ? 98 : 93; kids.push(L(cx + r1 * Math.sin(t), cy - r1 * Math.cos(t), cx + rr * Math.sin(t), cy - rr * Math.cos(t), INK, i % 5 ? 1 : 2.5)); }
      const ha = ((h12 % 12) + v.minute / 60) / 12 * Math.PI * 2, ma = (v.minute / 60) * Math.PI * 2;
      kids.push(L(cx, cy, cx + 55 * Math.sin(ha), cy - 55 * Math.cos(ha), INK, 7), L(cx, cy, cx + 82 * Math.sin(ma), cy - 82 * Math.cos(ma), C.o, 4), CIRC(cx, cy, 6, INK, { w: 0 }));
      kids.push(T(440, 70, night ? '\u{1F319}' : '☀️', { z: 34 }), T(440, 128, `${h12}:${pad(v.minute)} ${ampm}`, { z: 26, w: 700 }));
      kids.push(R(350, 158, 180, 58, '#1d2350', { w: 3, r: 8 }), T(440, 198, `${pad(v.hour)}:${pad(v.minute)}`, { z: 30, w: 700, f: '#7dffb0' }), T(440, 240, '24-hour digital clock', { z: 16, w: 600, f: '#6b5a8a' }));
      const words = v.minute === 0 ? `${h12} o’clock` : v.minute === 15 ? `quarter past ${h12}` : v.minute === 30 ? `half past ${h12}` : v.minute === 45 ? `quarter to ${h12 % 12 + 1}` : `${v.minute} minutes past ${h12}`;
      return { kids, say: `It is ${words}, ${h12}:${pad(v.minute)} ${ampm}${v.hour === 12 && v.minute === 0 ? ' (noon)' : v.hour === 0 && v.minute === 0 ? ' (midnight)' : ''}. A 24-hour digital clock shows ${pad(v.hour)}:${pad(v.minute)}.` };
    },
  },
  makeone: {
    steppers: true,
    subject: 'maths', about: 'Make 1 kilogram (or 1 litre) from smaller packets (or bottles) of 500, 250, 100 and 50: a pan balance against a 1 kg packet, or a 1-litre bottle being filled. 1 kg = 1000 g, 1 l = 1000 ml; 250 is a quarter and 100 a tenth. Param kind "g" or "ml". For weight, capacity, grams and kilograms, millilitres and litres, measurement.',
    params: { kind: 'g' },
    sliders: [['h', 'Packs of 500', 0, 2, 1, 0], ['q', 'Packs of 250', 0, 4, 1, 0], ['t', 'Packs of 100', 0, 10, 1, 0], ['f', 'Packs of 50', 0, 20, 1, 0]],
    draw(v, p) {
      const ml = p.kind === 'ml', unit = ml ? 'ml' : 'g', big = ml ? '1 litre' : '1 kg', total = 500 * v.h + 250 * v.q + 100 * v.t + 50 * v.f, kids = [];
      const packs = [[500, v.h, '#e2583e'], [250, v.q, '#f2a33a'], [100, v.t, '#2fa84f'], [50, v.f, '#1f63d9']];
      if (ml) {
        // the 1-litre bottle with a 1000 ml mark, filled by the small bottles
        const bx = 90, by = 50, bw = 120, bh = 220, lvl = Math.min(total, 1000) / 1000;
        kids.push(R(bx, by, bw, bh, '#ffffff', { w: 3, r: 10 }), R(bx + 3, by + bh - 3 - lvl * (bh - 6), bw - 6, lvl * (bh - 6), '#7fbfff', { w: 0 }), L(bx - 10, by + 3, bx + bw + 10, by + 3, '#c0392b', 2, { 'stroke-dasharray': '6 4' }), T(bx + bw / 2, by - 10, '1 litre = 1000 ml', { z: 15, w: 700, f: '#c0392b' }));
        if (total > 1000) kids.push(T(bx + bw / 2, by + 40, 'overflowing!', { z: 15, w: 700, f: '#c0392b' }));
      } else {
        const tilt = Math.max(-1, Math.min(1, (total - 1000) / 1000)) * 14, a = (tilt * Math.PI) / 180, cx = 190, cy = 100, arm = 125;
        const lx = cx - arm * Math.cos(a), ly = cy - arm * Math.sin(a), rx = cx + arm * Math.cos(a), ry = cy + arm * Math.sin(a);
        kids.push(s('polygon', { points: `${cx - 26},270 ${cx + 26},270 ${cx},${cy}`, fill: '#d8cff0', stroke: INK, 'stroke-width': 3 }), L(lx, ly, rx, ry, INK, 6));
        for (const [px, py] of [[lx, ly], [rx, ry]]) kids.push(L(px, py, px - 40, py + 60, INK, 1.5), L(px, py, px + 40, py + 60, INK, 1.5), s('path', { d: `M ${px - 55} ${py + 60} Q ${px} ${py + 85} ${px + 55} ${py + 60} Z`, fill: '#f3f0ff', stroke: INK, 'stroke-width': 3 }));
        kids.push(R(lx - 32, ly + 22, 64, 38, '#8a6bd1', { w: 2.5, r: 5 }), T(lx, ly + 47, '1 kg', { z: 15, w: 700, f: '#fff' }));
        let k = 0; for (const [, n, col] of packs) for (let i = 0; i < n; i++, k++) kids.push(R(rx - 48 + (k % 8) * 12, ry + 50 - Math.floor(k / 8) * 10, 11, 9, col, { w: 1 }));
      }
      // the count of each pack, and the total
      packs.forEach(([size, n, col], i) => kids.push(R(400, 40 + i * 34, 22, 22, col, { w: 2, r: 4 }), T(430, 57 + i * 34, `${n} × ${size} ${unit}`, { a: 'start', z: 15, w: 600 })));
      kids.push(T(470, 200, `${total} ${unit}`, { z: 22, w: 700, f: total === 1000 ? '#058a68' : total > 1000 ? '#c0392b' : INK }), T(470, 230, total === 1000 ? `exactly ${big}!` : total > 1000 ? `${total - 1000} ${unit} too much` : `${1000 - total} ${unit} more to go`, { z: 14, w: 700, f: '#6b5a8a' }));
      const used = packs.filter(([, n]) => n).map(([size, n]) => `${n} × ${size} ${unit}`).join(' + ');
      return { kids, say: total === 1000 ? `${used} = 1000 ${unit} = ${big}. ${ml ? 'The bottle is full.' : 'The pans balance.'}` : total ? `${used} = ${total} ${unit}. ${total > 1000 ? `That is more than ${big}.` : `${1000 - total} ${unit} more makes ${big}.`}` : `Add packs to make ${big}, which is 1000 ${unit}.` };
    },
  },
  calendar: {
    subject: 'maths', about: 'A real calendar: pick a year and a month and see its days laid out by weekday. February has 29 days in a leap year (every four years: 2016, 2020, 2024, 2028) and 28 otherwise; a leap year has 366 days. For calendars, dates, days of the week, months, leap years.',
    sliders: [['year', 'Year', 2016, 2032, 1, 2025], ['month', 'Month', 1, 12, 1, 2]],
    draw(v) {
      const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], wk = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const leap = (v.year % 4 === 0 && v.year % 100 !== 0) || v.year % 400 === 0, first = new Date(Date.UTC(v.year, v.month - 1, 1)).getUTCDay(), days = new Date(Date.UTC(v.year, v.month, 0)).getUTCDate();
      const x0 = 40, y0 = 70, cw = 46, ch = 34, kids = [T(x0 + 3.5 * cw, 32, `${names[v.month - 1]} ${v.year}`, { z: 20 })];
      wk.forEach((d, i) => kids.push(T(x0 + i * cw + cw / 2, y0 - 8, d, { z: 16, w: 700, f: i === 0 ? '#c0392b' : '#6b5a8a' })));
      for (let d = 1; d <= days; d++) {
        const k = first + d - 1, c = k % 7, r = Math.floor(k / 7), extra = v.month === 2 && d === 29;
        kids.push(R(x0 + c * cw + 2, y0 + r * ch + 2, cw - 4, ch - 4, extra ? '#ffcc33' : '#f3f0ff', { w: extra ? 2.5 : 1, r: 5 }), T(x0 + c * cw + cw / 2, y0 + r * ch + ch / 2 + 5, String(d), { z: 16, w: 600, f: c === 0 ? '#c0392b' : INK }));
      }
      kids.push(T(470, 90, `${days} days`, { z: 22, w: 700, f: '#c2510e' }), T(470, 130, leap ? `${v.year} is a leap year` : `${v.year} is not a leap year`, { z: 15, w: 700, f: leap ? '#058a68' : INK }), T(470, 158, `${leap ? 366 : 365} days in the year`, { z: 14, w: 600, f: '#6b5a8a' }), T(470, 200, `1 ${names[v.month - 1]} is a ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][first]}`, { z: 14, w: 600 }));
      return { kids, say: `${names[v.month - 1]} ${v.year} has ${days} days and starts on a ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][first]}. ${v.month === 2 ? (leap ? `${v.year} is a leap year, so February has an extra day, the 29th.` : `${v.year} is not a leap year, so February has 28 days.`) : `${v.year} has ${leap ? 366 : 365} days${leap ? ': it is a leap year' : ''}.`}` };
    },
  },
  money: {
    steppers: true,
    // The price is a choice of eight amounts, not a quantity to count up: turned like a page, and printed on the
    // card, it reads "pay ₹66". A minus and a plus round a number read as a dial a child has to set.
    pagedControl: 'amt',
    // Six kinds of money are a till's six compartments, so they lie three across instead of two tall columns.
    chipCols: 3,
    // The till's own screen carries the total and what is still to pay, so the sentence under the card repeated
    // both and cost the phone 47 px it did not have.
    cardReadout: true,
    subject: 'maths', about: 'A shop counter where a price must be paid from a till: lay down Rs 50, 20 and 10 notes and Rs 5, 2 and 1 coins until the price is met exactly, and the till screen shows the total and how much is still to pay. There is more than one way to pay the same price. For money, rupees, counting money, notes and coins, shopping and change.',
    params: { kind: 'rupees' },   // 'small' is Class 2's money: Rs 50, 20, 10 notes and Rs 5, 2, 1 coins
    dynamicSliders: (p) => (p.kind === 'small'
      ? [['amt', 'Price to pay', 0, 8, 1, 0], ['f', '₹50 note', 0, 3, 1, 0], ['tw', '₹20 note', 0, 4, 1, 0], ['t', '₹10 note', 0, 9, 1, 0], ['v', '₹5 coin', 0, 9, 1, 0], ['two', '₹2 coin', 0, 9, 1, 0], ['o', '₹1 coin', 0, 9, 1, 0]]
      : WIDGETS.money.sliders),
    sliders: [['amt', 'Price to pay', 0, 7, 1, 0], ['h', '₹100 note', 0, 2, 1, 0], ['f', '₹50 note', 0, 3, 1, 0], ['t', '₹10 note', 0, 9, 1, 0], ['v', '₹5 coin', 0, 9, 1, 0], ['o', '₹1 coin', 0, 9, 1, 0]],
    // The page-turner's word is the price, so the card and the control never disagree about what is being paid.
    sliderText: (v, key, p) => (key === 'amt' ? `₹${MONEY_PRICES(p)[v.amt]}` : ''),
    draw(v, p) {
      const small = !!p && p.kind === 'small';
      const prices = MONEY_PRICES(p), want = prices[Math.max(0, Math.min(prices.length - 1, Math.round(v.amt)))];
      // one entry per kind of money in the till: face value, how many are laid down, note or coin, colour
      const kinds = small
        ? [[50, v.f, 'note', '#5FC9B8'], [20, v.tw, 'note', '#B898EE'], [10, v.t, 'note', '#EFA45F'], [5, v.v, 'coin', '#F2C94F'], [2, v.two, 'coin', '#DDB49C'], [1, v.o, 'coin', '#D2D2D6']]
        : [[100, v.h, 'note', '#93C0E0'], [50, v.f, 'note', '#5FC9B8'], [10, v.t, 'note', '#EFA45F'], [5, v.v, 'coin', '#F2C94F'], [1, v.o, 'coin', '#D2D2D6']];
      const got = kinds.reduce((a, [val, n]) => a + val * n, 0);
      const left = want - got;
      const down = kinds.filter(([, n]) => n > 0);
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'mn-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF0D0' }), s('stop', { offset: '100%', 'stop-color': '#FFFCF2' })]),
        s('linearGradient', { id: 'mn-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F8DFB6' }), s('stop', { offset: '100%', 'stop-color': '#E7C08A' })]),
        s('linearGradient', { id: 'mn-lip', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#DDB278' }), s('stop', { offset: '100%', 'stop-color': '#CFA166' })]),
      ]), R(0, 0, W, H, 'url(#mn-wall)', { w: 0 })];
      // ---- the wall: a shelf with a jar, a tin and a ball, so the counter stands in a shop and not on paper
      kids.push(R(246, 96, 168, 6, '#D9B27C', { w: 0 }));
      kids.push(R(246, 102, 168, 4, 'rgba(120, 84, 30, .16)', { w: 0 }));
      kids.push(R(258, 60, 30, 36, '#A9CD8B', { w: 2.2, r: 5 }), R(255, 53, 36, 10, '#7FA259', { w: 2, r: 4 }), T(273, 84, '', {}));
      kids.push(R(258, 60, 8, 36, 'rgba(255,255,255,.45)', { w: 0, r: 4 }));
      kids.push(R(306, 66, 26, 30, '#F0B860', { w: 2.2, r: 4 }), R(303, 59, 32, 9, '#C98B3A', { w: 2, r: 3 }));
      kids.push(CIRC(368, 80, 16, '#93C0E0', { w: 2.2 }), s('path', { d: arc(368, 80, 10, 130, 30), fill: 'none', stroke: 'rgba(255,255,255,.7)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      // ---- the counter: a wooden top with a lit edge and a front lip in shadow
      kids.push(R(0, 186, W, 84, 'url(#mn-wood)', { w: 0 }));
      kids.push(R(0, 270, W, 30, 'url(#mn-lip)', { w: 0 }));
      kids.push(L(0, 186, W, 186, '#C79B60', 3));
      kids.push(L(0, 270, W, 270, 'rgba(120, 84, 30, .30)', 2));
      // ---- the price, on a board hung on the wall
      kids.push(s('g', { transform: 'rotate(-2 116 84)' }, [
        L(40, 0, 48, 28, '#B4874C', 2.4), L(192, 0, 184, 28, '#B4874C', 2.4),
        R(39, 33, 160, 104, 'rgba(120, 84, 30, .20)', { w: 0, r: 12 }),
        R(36, 28, 160, 104, '#FFFDF6', { w: 3, r: 12 }),
        T(116, 56, 'to pay', { z: 17, w: 700, f: '#9A8560' }),
        s('text', { x: 116, y: 110, 'text-anchor': 'middle', 'font-size': 46, 'font-weight': 700, fill: INK, 'font-family': 'Fredoka, sans-serif' }, `₹${want}`),
      ]));
      // ---- the money laid on the counter, one pile per kind, biggest first
      if (!down.length) kids.push(R(24, 198, 378, 62, 'rgba(255,253,246,.5)', { w: 2, s: '#E3C79A', r: 12, x: { 'stroke-dasharray': '7 6' } }));
      const width = (kind) => (kind === 'note' ? 84 : 46);
      const span = down.reduce((a, [, , kind]) => a + width(kind), 0);
      const sc = span > 376 ? 376 / span : 1;
      let x = 26;
      for (const [val, n, kind, col] of down) {
        const w = width(kind) * sc, cx = x + w / 2;
        kids.push(s('ellipse', { cx, cy: 266, rx: w / 2, ry: 5.5, fill: 'rgba(120, 84, 30, .20)' }));
        // A step of 5 units drew four coins as one coin with three hairlines under it at phone size (measured on the
        // 3x shot). Eight units, six once a pile is deep enough to run off the counter, makes a pile countable.
        const step = (n > 4 ? 6 : 8) * sc;
        for (let i = 0; i < n; i++) {
          const dy = i * step;
          if (kind === 'note') {
            const nw = 76 * sc, nh = 32 * sc, top = 264 - nh - dy;
            kids.push(R(x + 3 * sc, top + 4 * sc, nw, nh, 'rgba(120, 84, 30, .18)', { w: 0, r: 5 }));
            kids.push(R(x, top, nw, nh, col, { w: 2.4, r: 5 }));
            kids.push(R(x + 5 * sc, top + 5 * sc, nw - 10 * sc, nh - 10 * sc, 'none', { w: 1.2, s: 'rgba(42, 26, 74, .28)', r: 3 }));
            // only the top piece of a pile carries its value: a number on every note stacked a few units apart
            // printed four jumbled rupee signs on four coins (measured: four 15-unit labels overlapping by 12)
            if (i === n - 1) kids.push(T(x + nw / 2, top + nh / 2 + 6 * sc, `₹${val}`, { z: Math.max(15, Math.round(20 * sc)), w: 800 }));
          } else {
            const r = 17 * sc, cy = 264 - r - dy;
            kids.push(CIRC(cx + 2 * sc, cy + 3 * sc, r, 'rgba(120, 84, 30, .18)', { w: 0 }));
            kids.push(CIRC(cx, cy, r, col, { w: 2.4 }));
            kids.push(s('path', { d: arc(cx, cy - 1, r * 0.6, 148, 34), fill: 'none', stroke: 'rgba(255,255,255,.75)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
            if (i === n - 1) kids.push(T(cx, cy + 5 * sc, `₹${val}`, { z: Math.max(15, Math.round(16 * sc)), w: 800 }));
          }
        }
        if (n > 1) kids.push(T(cx, 288, `×${n}`, { z: 16, w: 800, f: '#7A5F38' }));
        x += w;
      }
      // ---- the till's screen: what has been rung up, and what is still to pay
      kids.push(R(428, 206, 146, 60, 'rgba(120, 84, 30, .22)', { w: 0, r: 12 }));
      kids.push(R(424, 200, 146, 60, '#2F2440', { w: 3, r: 12 }));
      kids.push(R(431, 207, 132, 46, 'none', { w: 1.5, s: '#C9A46A', r: 8 }));
      // exactly right gets a ring as well as the green word, so the state reads without relying on colour
      if (left === 0) kids.push(R(419, 195, 156, 70, 'none', { w: 3.5, s: '#2E8B57', r: 15 }));
      kids.push(s('text', { x: 497, y: 246, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 700, fill: left === 0 ? '#9BF0BE' : '#FFE1A0', 'font-family': 'Fredoka, sans-serif' }, `₹${got}`));
      kids.push(T(497, 290, left === 0 ? 'just right' : left > 0 ? `₹${left} more` : `₹${-left} too much`, { z: 18, w: 800, f: left === 0 ? '#1E6B3C' : left > 0 ? '#6B5330' : '#C0392B' }));
      const used = down.map(([val, n]) => `${n} × ₹${val}`).join(' + ');
      return { kids, say: got ? `${used} = ₹${got}. ${left === 0 ? `That pays ₹${want} exactly.` : left > 0 ? `₹${left} more is needed to pay ₹${want}.` : `That is ₹${-left} more than ₹${want}.`}` : `Nothing is on the counter yet. Put down notes and coins to pay ₹${want}.` };
    },
  },
  blocks: {
    steppers: true,
    subject: 'maths', about: 'Dienes blocks: a cube for 1000, a flat for 100, a rod for 10 and a unit for 1. Build a number from thousands, hundreds, tens and ones, and see 10 ones swap for 1 ten, 10 tens for 1 hundred, 10 hundreds for 1 thousand. For place value, tens and ones, hundreds, thousands, grouping, regrouping.',
    sliders: [['th', 'Thousands', 0, 3, 1, 0], ['hu', 'Hundreds', 0, 9, 1, 2], ['te', 'Tens', 0, 12, 1, 3], ['on', 'Ones', 0, 19, 1, 4]],
    draw(v) {
      const total = 1000 * v.th + 100 * v.hu + 10 * v.te + v.on, kids = [];
      // each kind of block in its own column: a thousand is a big square, a hundred a flat, a ten a rod, a one a dot
      // One label for the whole row: written under every square it had to be tiny to fit, and a child could not read
      // it anyway. The number belongs to the column, so it is said once, above it.
      for (let i = 0; i < v.th; i++) kids.push(R(24 + i * 30, 26, 26, 26, '#9fd3f2', { w: 2.5, r: 3 }));
      if (v.th) kids.push(T(24, 16, '1000', { z: 14, w: 700, a: 'start' }));
      for (let i = 0; i < v.hu; i++) { const c = i % 5, r = Math.floor(i / 5); kids.push(R(24 + c * 34, 70 + r * 34, 30, 30, '#7fb3d5', { w: 2, r: 3 })); for (let g = 1; g < 3; g++) kids.push(L(24 + c * 34 + g * 10, 70 + r * 34, 24 + c * 34 + g * 10, 100 + r * 34, '#4f84ad', 1), L(24 + c * 34, 70 + r * 34 + g * 10, 54 + c * 34, 70 + r * 34 + g * 10, '#4f84ad', 1)); }
      for (let i = 0; i < v.te; i++) { const c = i % 5, r = Math.floor(i / 5); kids.push(R(200 + c * 14, 70 + r * 66, 11, 60, '#5fc9b8', { w: 2, r: 2 })); for (let g = 1; g < 6; g++) kids.push(L(200 + c * 14, 70 + r * 66 + g * 10, 211 + c * 14, 70 + r * 66 + g * 10, '#2f8f82', 1)); }
      for (let i = 0; i < v.on; i++) { const c = i % 5, r = Math.floor(i / 5); kids.push(R(300 + c * 16, 70 + r * 16, 12, 12, '#f2a33a', { w: 2, r: 2 })); }
      kids.push(T(60, 282, 'hundreds', { z: 16, w: 600, f: '#6b5a8a' }), T(228, 282, 'tens', { z: 16, w: 600, f: '#6b5a8a' }), T(335, 282, 'ones', { z: 16, w: 600, f: '#6b5a8a' }));
      kids.push(T(480, 90, String(total), { z: 40, w: 700 }), T(480, 128, `${v.th ? v.th + ' thousand' + (v.th > 1 ? 's' : '') + ', ' : ''}${v.hu} hundred${v.hu === 1 ? '' : 's'}`, { z: 15, w: 600, f: '#4f84ad' }), T(480, 150, `${v.te} ten${v.te === 1 ? '' : 's'}, ${v.on} one${v.on === 1 ? '' : 's'}`, { z: 15, w: 600, f: '#2f8f82' }));
      if (v.on >= 10) kids.push(T(480, 192, `${v.on} ones = 1 ten and ${v.on - 10} one${v.on - 10 === 1 ? '' : 's'}`, { z: 15, w: 700, f: '#c2510e' }));
      if (v.te >= 10) kids.push(T(480, 218, `${v.te} tens = 1 hundred${v.te > 10 ? ` and ${v.te - 10} ten${v.te - 10 === 1 ? '' : 's'}` : ''}`, { z: 15, w: 700, f: '#c2510e' }));
      const nm = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, parts = [v.th && nm(v.th, 'thousand'), v.hu && nm(v.hu, 'hundred'), v.te && nm(v.te, 'ten'), v.on && nm(v.on, 'one')].filter(Boolean);
      return { kids, say: total ? `${parts.join(', ')} make ${total}.${v.on >= 10 ? ` ${v.on} ones can be grouped as 1 ten and ${nm(v.on - 10, 'one')}.` : ''}${v.te >= 10 ? ` ${v.te} tens can be grouped as 1 hundred${v.te > 10 ? ` and ${nm(v.te - 10, 'ten')}` : ''}.` : ''}` : 'Add some blocks to make a number.' };
    },
  },
  column: {
    steppers: true,
    subject: 'maths', about: 'Add or subtract three-digit numbers in columns, one column at a time from the ones: carrying 1 ten or 1 hundred when a column reaches 10 (regrouping), or borrowing when the top digit is too small. Param kind "add" or "sub". For addition, subtraction, regrouping, carrying, column method, taking away.',
    params: { kind: 'add' },
    dynamicSliders: (p) => (p.kind === 'sub' ? [['a', 'Start with', 0, 999, 1, 438], ['b', 'Take away', 0, 999, 1, 215], ['step', 'Columns done', 0, 3, 1, 1]] : [['a', 'First number', 0, 499, 1, 438], ['b', 'Second number', 0, 499, 1, 476], ['step', 'Columns done', 0, 3, 1, 1]]),
    draw(v, p) {
      const sub = p.kind === 'sub', kids = [], cx = [95, 165, 235], nm = ['ones', 'tens', 'hundreds'];
      const A = [v.a % 10, Math.floor(v.a / 10) % 10, Math.floor(v.a / 100)], B = [v.b % 10, Math.floor(v.b / 10) % 10, Math.floor(v.b / 100)];
      if (sub && v.b > v.a) return { kids: [T(300, 150, `${v.b} is more than ${v.a}`, { z: 20, f: '#c0392b' }), T(300, 184, 'you cannot take away more than you have', { z: 17, w: 600, f: '#6b5a8a' })], say: `You cannot take ${v.b} away from ${v.a}: it is more than you have. Make the second number smaller.` };
      // work each column from the ones: carry (add) or borrow (subtract) moves to the next column
      const res = [0, 0, 0], mark = [0, 0, 0];
      let c = 0;
      for (let i = 0; i < 3; i++) {
        if (sub) { let top = A[i] - c; c = 0; if (top < B[i]) { top += 10; c = 1; } res[i] = top - B[i]; mark[i] = c; }
        else { const t = A[i] + B[i] + c; res[i] = t % 10; c = t >= 10 ? 1 : 0; mark[i] = c; }
      }
      const total = sub ? v.a - v.b : v.a + v.b, lead = (i) => i === 2 && !res[2] && !A[2] && !B[2];
      kids.push(L(50, 196, 280, 196, INK, 4), T(62, 178, sub ? '−' : '+', { z: 34, w: 700, f: C.o }));
      for (let i = 0; i < 3; i++) {
        const x = cx[2 - i];
        kids.push(T(x, 112, A[i] || i === 0 || v.a >= 10 ** i ? String(A[i]) : '', { z: 34, w: 700 }), T(x, 168, B[i] || i === 0 || v.b >= 10 ** i ? String(B[i]) : '', { z: 34, w: 700, f: '#1f63d9' }), T(x, 40, nm[i], { z: 16, w: 600, f: '#6b5a8a' }));
      }
      for (let i = 0; i < 3; i++) {
        if (v.step > i) {
          const x = cx[2 - i];
          if (!lead(i)) kids.push(T(x, 246, String(res[i]), { z: 34, w: 700, f: '#058a68' }), R(x - 30, 214, 60, 44, 'none', { s: '#058a68', w: 2.5, r: 6 }));
          if (mark[i] && i < 2) kids.push(T(cx[2 - i - 1], 80, sub ? '−1' : '1', { z: 18, w: 700, f: '#c2510e' }), T(x + 26, 102, sub ? '+10' : '', { z: 15, w: 700, f: '#c2510e' }));
        }
      }
      const i = Math.min(v.step, 3) - 1, lines = [];
      for (let k = 0; k <= i; k++) lines.push(sub ? `${nm[k]}: ${A[k] - (k && mark[k - 1] ? 1 : 0) + (mark[k] ? 10 : 0)} − ${B[k]} = ${res[k]}` : `${nm[k]}: ${A[k]} + ${B[k]}${k && mark[k - 1] ? ' + 1' : ''} = ${A[k] + B[k] + (k && mark[k - 1] ? 1 : 0)}${mark[k] ? `, write ${res[k]} and carry 1` : ''}`);
      lines.forEach((t, k) => kids.push(T(310, 76 + k * 30, t, { a: 'start', z: 14.5, w: 600 })));
      kids.push(T(440, 262, v.step >= 3 ? `${v.a} ${sub ? '−' : '+'} ${v.b} = ${total}` : '', { z: 22, w: 700, f: '#058a68' }));
      const done = v.step >= 3;
      return { kids, say: v.step === 0 ? `${v.a} ${sub ? 'take away' : 'plus'} ${v.b}: start with the ones.` : done ? `${v.a} ${sub ? '−' : '+'} ${v.b} = ${total}.${mark[0] || mark[1] ? (sub ? ' Regrouping 1 ten as 10 ones (or 1 hundred as 10 tens) made the subtraction possible.' : ' Regrouping 10 ones as 1 ten (or 10 tens as 1 hundred) carried the 1 along.') : ' No regrouping was needed.'}` : `After the ${nm.slice(0, v.step).join(' and ')} column${v.step > 1 ? 's' : ''}: ${lines[lines.length - 1]}.` };
    },
  },
  numberjump: {
    subject: 'maths', about: 'A frog hops along a number line from 0 to 100: pick where it starts, how big each jump is, how many jumps, and forward (adding) or back (taking away). It lands on each number in turn, e.g. from 7 jumping 10 at a time: 7, 17, 27, 37. For number lines, counting on and back, jumps, addition and subtraction, skip counting, tens.',
    sliders: [['start', 'From', 0, 99, 1, 7], ['jump', 'Jump size', 1, 20, 1, 10], ['hops', 'Jumps', 0, 9, 1, 3], ['back', 'Direction', 0, 1, 1, 0]],
    // Four stacked sliders pushed Next off a phone screen and read as a settings panel, so the four numbers are
    // set from the stepper tray instead: the number in the middle, a big minus and plus either side.
    steppers: true,
    sliderValue: (v, key) => (key === 'back' ? (v.back ? 'backwards' : 'forwards') : ''),
    draw(v) {
      const LY = 204, dir = v.back ? -1 : 1, stops = [v.start];
      for (let k = 1; k <= v.hops; k++) { const n = stops[k - 1] + dir * v.jump; if (n < 0 || n > 100) break; stops.push(n); }
      const stuck = stops.length - 1 < v.hops, end = stops.length - 1, last = stops[end];
      // The ruler shows the numbers the journey touches. With jumps of ten that is the whole 0-100 line, which is
      // the point of the card; with a jump of one or two the stops live in a sliver ten units wide, so the ruler
      // zooms to the stretch the frog is walking rather than drawing its landings on top of each other.
      const lo = Math.min(...stops), hi = Math.max(...stops), zoom = end > 0 && hi - lo <= 24;
      const L0 = zoom ? Math.max(0, Math.floor((lo - 1) / 5) * 5) : 0;
      const L1 = zoom ? Math.min(100, Math.ceil((hi + 1) / 5) * 5) : 100;
      const X = (n) => 34 + ((n - L0) / (L1 - L0)) * 532;
      const step = zoom ? ((L1 - L0) <= 12 ? 1 : 5) : 10;
      // A landing number with a cream halo, so it reads on the sand over the ruler ticks.
      const tag = (tx, ty, str, col) => s('text', { x: tx, y: ty, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 800,
        fill: col, 'font-family': 'sans-serif', stroke: '#F8EACA', 'stroke-width': 6, 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, str);
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'nj-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFEBC4' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF4' })]),
        s('linearGradient', { id: 'nj-grass', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#BEDCA0' }), s('stop', { offset: '100%', 'stop-color': '#9CC574' })]),
        s('linearGradient', { id: 'nj-fore', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#8FBC66' }), s('stop', { offset: '100%', 'stop-color': '#79A954' })]),
        s('radialGradient', { id: 'nj-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.55' }), s('stop', { offset: '70%', 'stop-color': '#FFD451', 'stop-opacity': '0.22' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
      ])];
      // a warm morning over two hills, and a strip of foreground meadow, so the scene has a back, a middle and a front
      kids.push(R(0, 0, W, 160, 'url(#nj-sky)', { w: 0 }));
      kids.push(s('circle', { cx: 516, cy: 46, r: 54, fill: 'url(#nj-sun)' }));
      kids.push(s('circle', { cx: 516, cy: 46, r: 23, fill: '#FFD04A' }));
      kids.push(s('circle', { cx: 516, cy: 46, r: 23, fill: 'none', stroke: '#F7B733', 'stroke-width': 2.4 }));
      kids.push(s('path', { d: 'M 0 148 Q 104 104 226 136 T 468 130 Q 548 126 600 140 L 600 300 L 0 300 Z', fill: '#A9CD8B' }));
      kids.push(s('path', { d: 'M 0 172 Q 148 146 300 168 T 600 166 L 600 300 L 0 300 Z', fill: 'url(#nj-grass)' }));
      // the sand ribbon carries the number line, so the ruler is a road and not a diagram
      kids.push(R(18, 186, 564, 66, 'rgba(84,120,52,0.16)', { w: 0, r: 13 }));
      kids.push(R(18, 178, 564, 64, '#F8EACA', { w: 0, r: 12 }));
      kids.push(R(18, 178, 564, 9, 'rgba(255,255,255,0.55)', { w: 0, r: 12 }));
      // foreground: a strip of meadow in front of the path, with tufts, so the path sits inside a place
      kids.push(s('path', { d: 'M 0 246 Q 160 238 320 244 T 600 242 L 600 300 L 0 300 Z', fill: 'url(#nj-fore)' }));
      for (const [gx, gh] of [[46, 12], [92, 9], [150, 13], [214, 10], [286, 12], [352, 9], [418, 12], [492, 10], [552, 13]]) {
        kids.push(s('path', { d: `M ${gx} 300 q -2 ${-gh * 0.6} -5 ${-gh} M ${gx} 300 q 1 ${-gh * 0.7} 4 ${-gh * 1.1} M ${gx} 300 q -7 ${-gh * 0.4} -10 ${-gh * 0.5}`, fill: 'none', stroke: '#6C9A48', 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.75 }));
      }
      for (const [fx, fy, fc] of [[128, 286, '#FFF3C9'], [252, 292, '#FFD7C2'], [390, 284, '#FFF3C9'], [520, 291, '#FFD7C2']]) {
        kids.push(CIRC(fx, fy, 3.4, fc, { w: 1.4, s: '#E9A23B' }));
      }
      kids.push(L(34, LY, 566, LY, INK, 3.2));
      for (let n = L0; n <= L1; n++) kids.push(L(X(n), LY, X(n), LY - (n % step ? 4.5 : 10), INK, n % step ? 1.4 : 2.4));
      for (let n = L0; n <= L1; n += step) kids.push(T(X(n), 231, String(n), { z: 19, w: 600, f: '#8A7754' }));
      // the hops, drawn under the frog so the frog stays the one thing the eye lands on, each one ending in a
      // small head so the direction of travel is readable without the word under the card
      for (let k = 1; k < stops.length; k++) {
        const x1 = X(stops[k - 1]), x2 = X(stops[k]), mx = (x1 + x2) / 2;
        kids.push(s('path', { d: `M ${x1} ${LY - 3} Q ${mx} ${LY - 70} ${x2} ${LY - 3}`, fill: 'none', stroke: 'rgba(120,70,20,0.18)', 'stroke-width': 6.5, 'stroke-linecap': 'round' }));
        kids.push(s('path', { d: `M ${x1} ${LY - 3} Q ${mx} ${LY - 70} ${x2} ${LY - 3}`, fill: 'none', stroke: C.o, 'stroke-width': 3.6, 'stroke-linecap': 'round' }));
        // a chevron at the top of each arc, pointing the way the frog travels
        kids.push(s('path', { d: `M ${mx - dir * 5} 128 L ${mx + dir * 5} 134 L ${mx - dir * 5} 140`, fill: 'none', stroke: '#C2510E', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      }
      const everyLabel = stops.length < 2 || Math.abs(X(stops[1]) - X(stops[0])) >= 40;
      stops.forEach((n, k) => {
        const isEnd = k === end && end > 0;
        kids.push(isEnd ? CIRC(X(n), LY, 10, C.p, { w: 3.4, s: '#FFFDF6' }) : CIRC(X(n), LY, 6.5, '#FFFDF6', { w: 2.6, s: '#C2510E' }));
        if (k > 0 && (everyLabel || isEnd) && !(zoom && step === 1)) kids.push(tag(X(n), LY - 19, String(n), '#A8481A'));
      });
      // the frog, sitting on the line where the journey starts and facing the way it jumps. No shadow under it:
      // it stands on the ruler, so a cast shadow would only paint out the line the child is reading.
      const cx = X(v.start), d = dir;
      for (const e of [-1, 1]) {
        kids.push(s('path', { d: `M ${cx + e * 12} ${LY - 14} q ${e * 11} 6 ${e * 12} 13`, fill: 'none', stroke: '#3F5F2A', 'stroke-width': 7.5, 'stroke-linecap': 'round' }));
        kids.push(s('path', { d: `M ${cx + d * 15 + e * 4} ${LY - 9} q ${d * 4} 4 ${d * 2} 7`, fill: 'none', stroke: '#3F5F2A', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      }
      kids.push(s('ellipse', { cx, cy: LY - 18, rx: 23, ry: 16, fill: '#7CB05C', stroke: '#3B5B27', 'stroke-width': 2.6 }));
      kids.push(s('path', { d: `M ${cx - 13} ${LY - 24} q 13 -8 26 -1`, fill: 'none', stroke: '#A9D087', 'stroke-width': 4.6, 'stroke-linecap': 'round', opacity: 0.85 }));
      kids.push(s('ellipse', { cx: cx - d * 3, cy: LY - 11, rx: 14, ry: 7, fill: '#CBE3B0', opacity: 0.7 }));
      for (const e of [-1, 1]) {
        kids.push(s('circle', { cx: cx + e * 10.5, cy: LY - 33, r: 7.8, fill: '#FFFDF6', stroke: '#3B5B27', 'stroke-width': 2.3 }));
        kids.push(s('circle', { cx: cx + e * 10.5 + d * 2.4, cy: LY - 33, r: 3.6, fill: '#16240F' }));
      }
      kids.push(s('path', { d: `M ${cx - 6 + d * 3} ${LY - 21} q 6 4 12 0`, fill: 'none', stroke: '#3B5B27', 'stroke-width': 2.3, 'stroke-linecap': 'round' }));
      // one readout: the sum the child is watching happen, and the words for it
      kids.push(T(24, 46, end > 1 ? `${v.start} ${v.back ? '−' : '+'} ${end} × ${v.jump} = ${last}` : end === 1 ? `${v.start} ${v.back ? '−' : '+'} ${v.jump} = ${last}` : `the frog is at ${v.start}`, { z: 28, w: 800, a: 'start' }));
      kids.push(T(24, 74, end > 0 ? `${end} jump${end === 1 ? '' : 's'} of ${v.jump}, ${v.back ? 'backwards' : 'forwards'}` : 'no jumps yet', { z: 17, w: 600, a: 'start', f: '#7A6742' }));
      if (stuck) kids.push(T(576, 104, 'the next jump leaves the line', { a: 'end', z: 16, w: 700, f: '#C0392B' }));
      const n = end;
      return { kids, say: n === 0 ? (v.hops === 0 ? `The frog starts at ${v.start}.` : `The frog starts at ${v.start}, but a jump of ${v.jump} ${v.back ? 'back' : 'forward'} would go off the number line.`) : `Starting at ${v.start}, ${n} jump${n === 1 ? '' : 's'} of ${v.jump} ${v.back ? 'back' : 'forward'} land${n === 1 ? 's' : ''} on ${last}: ${stops.join(', ')}.${stuck ? ' The next jump would go off the line.' : ''}` };
    },
  },
  between: {
    subject: 'maths', about: 'Place a three-digit number on a number line between two hundreds, like 387 between 300 and 400, and see how far it is from each end (13 to 400, 87 from 300). For number lines, three-digit numbers, hundreds and tens, how far, distance between numbers, estimating where a number sits.',
    sliders: [['n', 'The number', 100, 999, 1, 387]],
    draw(v) {
      const lo = Math.floor(v.n / 100) * 100, hi = lo + 100, x = (m) => 40 + ((m - lo) / 100) * 520, y = 170, kids = [L(x(lo), y, x(hi), y, INK, 4)];
      for (let m = lo; m <= hi; m += 10) kids.push(L(x(m), y - (m % 50 ? 7 : 12), x(m), y + (m % 50 ? 7 : 12), INK, m % 50 ? 2 : 3), ...(m % 50 === 0 ? [T(x(m), y + 34, String(m), { z: 15, w: 700 })] : []));
      const left = v.n - lo, right = hi - v.n;
      kids.push(L(x(lo), y - 52, x(v.n), y - 52, '#1f63d9', 4), L(x(v.n), y - 52, x(hi), y - 52, '#c2510e', 4), T((x(lo) + x(v.n)) / 2, y - 62, `${left} from ${lo}`, { z: 14.5, w: 700, f: '#1f63d9' }), T((x(v.n) + x(hi)) / 2, y - 62, `${right} to ${hi}`, { z: 14.5, w: 700, f: '#c2510e' }));
      kids.push(L(x(v.n), y - 52, x(v.n), y, '#6b45c8', 2, { 'stroke-dasharray': '4 4' }), CIRC(x(v.n), y, 10, C.p, { w: 3 }), T(x(v.n), y + 62, String(v.n), { z: 26, w: 700, f: '#6b45c8' }));
      kids.push(T(300, 40, `${v.n} is between ${lo} and ${hi}`, { z: 18 }));
      return { kids, say: `${v.n} sits between ${lo} and ${hi}. It is ${left} more than ${lo}, and ${right} more makes ${hi}.` };
    },
  },
  flatshape: {
    steppers: true,
    subject: 'maths', about: 'Build a flat shape from sticks and count its sides and corners: a triangle, a four-sided shape that is a square when both sides are the same length and a rectangle when they differ (four square corners, opposite sides equal), and a circle with its centre. For squares, rectangles, triangles, circles, sides, corners, square corner, equal sides.',
    sliders: [['shape', 'Shape', 0, 2, 1, 1], ['w', 'Width (sticks)', 2, 8, 1, 6], ['h', 'Height (sticks)', 2, 8, 1, 3]],
    sliderText: (v, key) => (key === 'shape' ? ['a triangle','a four-sided shape','a circle'][v.shape] : ''),
    draw(v) {
      const u = 26, ox = 70, oy = 250, kids = [];
      for (let i = 0; i <= 10; i++) for (let j = 0; j <= 8; j++) kids.push(CIRC(ox + i * u, oy - j * u, 1.8, '#c9b8e8', { w: 0 }));
      let title, facts = [];
      if (v.shape === 1) {
        const sq = v.w === v.h, W = v.w * u, Hh = v.h * u;
        kids.push(R(ox, oy - Hh, W, Hh, sq ? '#ffe9a8' : '#cfe9ff', { w: 4 }));
        for (const [cx, cy, dx, dy] of [[ox, oy, 1, -1], [ox + W, oy, -1, -1], [ox, oy - Hh, 1, 1], [ox + W, oy - Hh, -1, 1]]) kids.push(s('path', { d: `M ${cx + dx * 12} ${cy} L ${cx + dx * 12} ${cy + dy * 12} L ${cx} ${cy + dy * 12}`, fill: 'none', stroke: '#c0392b', 'stroke-width': 2.5 }));
        const tick = (x1, y1, x2, y2, n) => { const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, vert = x1 === x2; for (let k = 0; k < n; k++) kids.push(L(vert ? mx - 6 : mx + (k - (n - 1) / 2) * 6, vert ? my + (k - (n - 1) / 2) * 6 : my - 6, vert ? mx + 6 : mx + (k - (n - 1) / 2) * 6, vert ? my + (k - (n - 1) / 2) * 6 : my + 6, '#058a68', 2.5)); };
        tick(ox, oy, ox + W, oy, 1); tick(ox, oy - Hh, ox + W, oy - Hh, 1); tick(ox, oy, ox, oy - Hh, sq ? 1 : 2); tick(ox + W, oy, ox + W, oy - Hh, sq ? 1 : 2);
        title = sq ? 'a square' : 'a rectangle';
        facts = sq ? ['4 sides, all the same length', '4 corners, all square corners'] : ['4 sides: opposite sides are equal', '4 corners, all square corners'];
      } else if (v.shape === 0) {
        const bx = ox, by = oy, W = v.w * u, Hh = v.h * u;
        kids.push(s('polygon', { points: `${bx},${by} ${bx + W},${by} ${bx + W / 2},${by - Hh}`, fill: '#ffd2c2', stroke: INK, 'stroke-width': 4 }), ...[[bx, by], [bx + W, by], [bx + W / 2, by - Hh]].map(([px, py]) => CIRC(px, py, 6, C.o, { w: 2 })));
        title = 'a triangle'; facts = ['3 sides', '3 corners'];
      } else {
        const r = Math.min(v.w, 4.5) * u, cx = ox + 4 * u, cy = oy - 4 * u;
        kids.push(CIRC(cx, cy, r, '#d9f2e6', { w: 4 }), L(cx - r, cy, cx + r, cy, '#6b45c8', 3, { 'stroke-dasharray': '8 5' }), L(cx, cy - r, cx, cy + r, '#6b45c8', 3, { 'stroke-dasharray': '8 5' }), CIRC(cx, cy, 6, '#c0392b', { w: 0 }), T(cx + 16, cy - 10, 'centre', { a: 'start', z: 14, w: 700, f: '#c0392b' }));
        title = 'a circle'; facts = ['no straight sides, no corners', 'two folds meet at the centre'];
      }
      kids.push(T(470, 70, title, { z: 22, w: 700 }), ...facts.map((f, i) => T(470, 108 + i * 28, f, { z: 14, w: 600, f: '#6b5a8a' })));
      return { kids, say: v.shape === 1 ? (v.w === v.h ? `Both sticks are ${v.w} long, so the four sides are equal: this is a square, with 4 square corners.` : `The sides are ${v.w} and ${v.h} sticks. Opposite sides are equal and all 4 corners are square corners: this is a rectangle. Make both the same and it becomes a square.`) : v.shape === 0 ? 'A triangle has 3 sides and 3 corners.' : 'A circle has no straight sides and no corners. Folding it in half twice makes two lines that meet at its centre.' };
    },
  },
  arrays: {
    subject: 'maths', about: 'Equal groups in rows: g groups with e in each, counted by repeated addition (3 + 3 + 3), written as a multiplication fact (3 x 3 = 9) and shared back out as division (9 / 3 = 3). Turn the groups round and the total stays the same. For multiplication, times tables, equal groups, repeated addition, sharing, division facts, arrays.',
    sliders: [['g', 'Number of groups', 1, 10, 1, 3], ['e', 'In each group', 1, 10, 1, 3]],
    draw(v) {
      const total = v.g * v.e, cell = Math.min(340 / v.e, 230 / v.g, 36), x0 = 30, y0 = 40, hue = (r) => ['#e2583e', '#f2a33a', '#2fa84f', '#1f63d9', '#6b45c8'][r % 5], kids = [];
      for (let r = 0; r < v.g; r++) {
        kids.push(R(x0 - 4, y0 + r * cell - 1, v.e * cell + 6, cell - 2, 'none', { s: hue(r), w: 1.5, r: 6, x: { opacity: 0.55 } }));
        for (let c = 0; c < v.e; c++) kids.push(CIRC(x0 + c * cell + cell / 2 - 1, y0 + r * cell + cell / 2 - 1, cell * 0.34, hue(r), { w: 1 }));
      }
      const sum = v.g <= 6 ? Array(v.g).fill(v.e).join(' + ') : `${v.g} groups of ${v.e}`;
      kids.push(T(480, 66, `${v.g} × ${v.e} = ${total}`, { z: 30, w: 700 }), T(480, 108, `${v.g} group${v.g === 1 ? '' : 's'} of ${v.e}`, { z: 14, w: 600, f: '#6b5a8a' }), T(480, 142, v.g > 1 ? `${sum} = ${total}` : `${v.e} = ${total}`, { z: 14, w: 600 }), T(480, 192, `${total} ÷ ${v.g} = ${v.e}`, { z: 18, w: 700, f: '#058a68' }), T(480, 220, `${total} ÷ ${v.e} = ${v.g}`, { z: 18, w: 700, f: '#058a68' }));
      const one = v.g === 1;
      return { kids, say: `${v.g} group${one ? '' : 's'} of ${v.e} make${one ? 's' : ''} ${total}: ${v.g} \u00d7 ${v.e} = ${total}. ${one ? `One group of ${v.e} is just ${total}` : `Shared equally into ${v.g} groups, ${total} gives ${v.e} each`}: ${total} \u00f7 ${v.g} = ${v.e}. Turn it round and ${v.e} \u00d7 ${v.g} is also ${total}.` };
    },
  },
  metrerope: {
    subject: 'maths', about: 'A one-metre rod above ropes you lay end to end: a whole metre, a half-metre (the rope folded in half) or a quarter-metre (folded in half again). Lay several and see how long they make compared with one metre. For measuring length, metre, half a metre, quarter of a metre, comparing lengths, longer and shorter.',
    sliders: [['piece', 'The ropes are', 0, 2, 1, 1], ['count', 'How many ropes end to end', 1, 8, 1, 1]],
    sliderText: (v, key) => (key === 'piece' ? ['whole metres','half-metres','quarter-metres'][v.piece] : ''),
    draw(v) {
      const qs = [4, 2, 1][v.piece], name = ['one-metre', 'half-metre', 'quarter-metre'][v.piece], px = 270, kids = [];
      const count = Math.min(v.count, Math.floor(8 / qs)), q = count * qs, x0 = 30, len = (n) => (n / 4) * px;
      kids.push(R(x0, 60, len(4), 18, '#e8d7a8', { w: 3, r: 4 }), T(x0 + len(4) / 2, 52, 'metre rod: 1 metre', { z: 16, w: 700 }));
      for (const k of [1, 2, 3]) kids.push(L(x0 + len(k), 60, x0 + len(k), 78, '#a98c4a', 2));
      kids.push(L(x0 + len(4), 40, x0 + len(4), 164, '#c0392b', 2, { 'stroke-dasharray': '6 5' }), T(x0 + len(4), 180, '1 metre', { z: 16, w: 700, f: '#c0392b' }));
      const cols = ['#e2583e', '#f2a33a', '#2fa84f', '#1f63d9', '#6b45c8', '#e2583e', '#f2a33a', '#2fa84f'];
      for (let i = 0; i < count; i++) { const a = x0 + len(i * qs), w = len(qs); kids.push(R(a, 130, w, 22, cols[i % 8], { w: 2.5, r: 6 }), CIRC(a, 141, 5, INK, { w: 0 }), CIRC(a + w, 141, 5, INK, { w: 0 })); }
      const words = ['', 'a quarter of a metre', 'half a metre', 'three quarters of a metre', 'one metre', 'one and a quarter metres', 'one and a half metres', 'one and three quarters metres', 'two metres'][q];
      kids.push(T(300, 30, `${count} ${name} rope${count === 1 ? '' : 's'}`, { a: 'middle', z: 18 }), T(300, 224, words, { z: 20, w: 700, f: q === 4 ? '#058a68' : q > 4 ? '#c2510e' : INK }), T(300, 248, q < 4 ? 'shorter than one metre' : q === 4 ? 'exactly one metre' : 'longer than one metre', { z: 16, w: 600, f: '#6b5a8a' }));
      return { kids, say: `${count} ${name} rope${count === 1 ? '' : 's'} laid end to end ${count === 1 ? 'is' : 'make'} ${words}${q === 4 ? ': exactly one metre' : `, which is ${q < 4 ? 'shorter than' : 'longer than'} one metre`}. ${v.piece === 1 ? 'Folding a metre in half makes a half-metre.' : v.piece === 2 ? 'Folding the half-metre in half again makes a quarter-metre: four of them make one metre.' : 'This is the whole metre.'}` };
    },
  },
  wholeparts: {
    subject: 'maths', about: 'Make one litre from half-litre mugs and quarter-litre glasses poured into a one-litre bottle, or one kilogram from half-kilogram and quarter-kilogram packets on a pan balance against a one-kilogram packet. Param kind "litre" or "kg". For capacity, litres, weight, kilograms, half and quarter, comparing amounts.',
    params: { kind: 'litre' },
    sliders: [['piece', 'The pieces are', 0, 1, 1, 0], ['count', 'How many', 1, 8, 1, 1]],
    sliderText: (v, key) => (key === 'piece' ? ['halves','quarters'][v.piece] : ''),
    draw(v, p) {
      const kg = p.kind === 'kg', unit = kg ? 'kilogram' : 'litre', ab = kg ? 'kg' : 'l', qs = v.piece === 0 ? 2 : 1, count = Math.min(v.count, Math.floor(8 / qs)), q = count * qs, kids = [];
      const words = ['', `a quarter of a ${unit}`, `half a ${unit}`, `three quarters of a ${unit}`, `one ${unit}`, `one and a quarter ${unit}s`, `one and a half ${unit}s`, `one and three quarters ${unit}s`, `two ${unit}s`][q];
      if (kg) {
        const tilt = Math.max(-1, Math.min(1, (q - 4) / 4)) * 12, a = (tilt * Math.PI) / 180, cx = 140, cy = 90, arm = 80, lx = cx - arm * Math.cos(a), ly = cy - arm * Math.sin(a), rx = cx + arm * Math.cos(a), ry = cy + arm * Math.sin(a);
        kids.push(s('polygon', { points: `${cx - 24},250 ${cx + 24},250 ${cx},${cy}`, fill: '#d8cff0', stroke: INK, 'stroke-width': 3 }), L(lx, ly, rx, ry, INK, 6));
        for (const [px, py] of [[lx, ly], [rx, ry]]) kids.push(L(px, py, px - 36, py + 52, INK, 1.5), L(px, py, px + 36, py + 52, INK, 1.5), s('path', { d: `M ${px - 48} ${py + 52} Q ${px} ${py + 76} ${px + 48} ${py + 52} Z`, fill: '#f3f0ff', stroke: INK, 'stroke-width': 3 }));
        kids.push(R(lx - 28, ly + 22, 56, 30, '#8a6bd1', { w: 2.5, r: 5 }), T(lx, ly + 43, `1 ${ab}`, { z: 16, w: 700, f: '#fff' }));
        for (let i = 0; i < count; i++) kids.push(R(rx - 34 + (i % 4) * 18, ry + 44 - Math.floor(i / 4) * 12, 16, 10, v.piece === 0 ? '#e2583e' : '#f2a33a', { w: 1.5, r: 2 }));
      } else {
        const bx = 55, by = 50, bw = 100, bh = 200, lvl = Math.min(q, 4) / 4;
        kids.push(R(bx, by, bw, bh, '#ffffff', { w: 3, r: 10 }), R(bx + 3, by + bh - 3 - lvl * (bh - 6), bw - 6, lvl * (bh - 6), '#7fbfff', { w: 0 }));
        for (const [k, lab] of [[1, '¼'], [2, '½'], [3, '¾'], [4, '1 l']]) kids.push(L(bx + bw - 18, by + bh - 3 - (k / 4) * (bh - 6), bx + bw, by + bh - 3 - (k / 4) * (bh - 6), INK, 2), T(bx + bw + 8, by + bh - 3 - (k / 4) * (bh - 6) + 6, lab, { z: 16, a: 'start', w: 700 }));
        if (q > 4) kids.push(T(bx + bw / 2, 32, 'overflowing!', { z: 16, w: 700, f: '#c0392b' }));
      }
      // the pieces laid out on the right: bigger for halves, smaller for quarters
      const w = v.piece === 0 ? 62 : 44, h = v.piece === 0 ? 56 : 40;
      for (let i = 0; i < count; i++) { const x = 270 + (i % 4) * (w + 12), y = 60 + Math.floor(i / 4) * (h + 18); kids.push(R(x, y, w, h, v.piece === 0 ? '#e2583e' : '#f2a33a', { w: 2.5, r: 8 }), T(x + w / 2, y + h / 2 + 5, v.piece === 0 ? `½ ${ab}` : `¼ ${ab}`, { z: v.piece === 0 ? 17 : 16, w: 700, f: '#fff' })); }
      kids.push(T(430, 226, words, { z: 18, w: 700, f: q === 4 ? '#058a68' : q > 4 ? '#c2510e' : INK }), T(430, 250, q < 4 ? `less than one ${unit}` : q === 4 ? `exactly one ${unit}` : `more than one ${unit}`, { z: 16, w: 600, f: '#6b5a8a' }));
      const nm = v.piece === 0 ? `half-${unit}` : `quarter-${unit}`;
      return { kids, say: `${count} ${nm} ${kg ? 'packet' : 'vessel'}${count === 1 ? '' : 's'} make ${words}${q === 4 ? `: exactly one ${unit}` : `, which is ${q < 4 ? 'less' : 'more'} than one ${unit}`}. ${v.piece === 0 ? `Two half-${unit}s equal one ${unit}.` : `Four quarter-${unit}s equal one ${unit}.`}` };
    },
  },
  halfdouble: {
    subject: 'maths', about: 'Two children and their marbles: the first child has some marbles, the second has half as many or double as many. Half of 6 is 3 and 6 is double 3; an odd number such as 5 or 13 cannot be shared into two equal whole halves. For half, double, halving and doubling, odd and even, comparing numbers of things.',
    sliders: [['n', 'Marbles the first child has', 1, 20, 1, 6], ['who', 'The second child has', 0, 1, 1, 0]],
    sliderText: (v, key) => (key === 'who' ? ['half as many','double'][v.who] : ''),
    draw(v) {
      const kids = [], r = 8, sp = 21, dots = (count, y, col, x0 = 30) => { for (let i = 0; i < count; i++) kids.push(CIRC(x0 + (i % 10) * sp, y + Math.floor(i / 10) * sp, r, col, { w: 1.5 })); };
      const odd = v.n % 2 === 1, second = v.who === 0 ? Math.floor(v.n / 2) : v.n * 2;
      kids.push(T(30, 40, `First child: ${v.n}`, { a: 'start', z: 15, w: 700, f: '#1f63d9' }));
      dots(v.n, 62, '#1f63d9');
      const y2 = 62 + Math.ceil(v.n / 10) * sp + 44;
      kids.push(T(30, y2 - 22, v.who === 0 ? (odd ? 'Half is not a whole number' : `Second child (half): ${second}`) : `Second child (double): ${second}`, { a: 'start', z: 15, w: 700, f: odd && v.who === 0 ? '#c0392b' : '#c2510e' }));
      if (!(v.who === 0 && odd)) dots(second, y2, '#f2a33a');
      else { dots(second, y2, '#f2a33a'); kids.push(CIRC(30 + (second % 10) * sp + 0, y2 + Math.floor(second / 10) * sp, r, 'none', { s: '#c0392b', w: 2, x: { 'stroke-dasharray': '3 3' } }), T(30 + (second % 10) * sp + 20, y2 + Math.floor(second / 10) * sp + 5, 'one left over', { a: 'start', z: 15, w: 600, f: '#c0392b' })); }
      const lines = v.who === 0 ? (odd ? [`${v.n} is odd`, 'it cannot be shared', 'into two equal halves'] : [`half of ${v.n} is ${second}`, `${v.n} is double ${second}`]) : [`double ${v.n} is ${second}`, `${v.n} is half of ${second}`];
      lines.forEach((t, i) => kids.push(T(470, 70 + i * 34, t, { z: 17, w: 700, f: i === 0 ? '#058a68' : INK })));
      return { kids, say: v.who === 0 ? (odd ? `${v.n} is an odd number: share it between two and one marble is left over, so it has no whole half.` : `Half of ${v.n} is ${second}, and ${v.n} is double ${second}.`) : `Double ${v.n} is ${second}: twice as many. And ${v.n} is half of ${second}.` };
    },
  },
  roundsolids: {
    subject: 'maths', about: 'The solid shapes of everyday objects: cube, cuboid, cone, cylinder and sphere. Pick a shape and highlight its flat faces, its curved surface or its corners, and read the counts: a cube and a cuboid have 6 flat faces, 12 edges and 8 corners; a cone has 1 flat face, 1 curved surface and 1 corner; a cylinder has 2 flat faces, 1 curved surface and no corners; a sphere has only a curved surface. For solid shapes, faces, edges, corners, boxes, balls, drums and cones.',
    sliders: [['shape', 'Shape', 0, 4, 1, 0], ['look', 'Show', 0, 3, 1, 0]],
    sliderText: (v, key) => ({ shape: ['a cube','a cuboid','a cone','a cylinder','a sphere'], look: ['the shape','its flat faces','its corners','its curved surface'] })[key]?.[v[key]] || '',
    draw(v) {
      const names = ['cube', 'cuboid', 'cone', 'cylinder', 'sphere'], info = [[6, 0, '12 straight', 8], [6, 0, '12 straight', 8], [1, 1, '1 curved', 1], [2, 1, '2 curved', 0], [0, 1, 'none', 0]][v.shape];
      const [flat, curved, edges, corners] = info, kids = [], base = '#e7defa', flatC = v.look === 1 ? '#ffb86b' : base, curvC = v.look === 3 ? '#8fd3ff' : base;
      if (v.shape <= 1) {
        const W = v.shape === 0 ? 110 : 160, H = v.shape === 0 ? 110 : 80, d = 38, x = 70, y = 110 + d;
        kids.push(s('polygon', { points: `${x},${y} ${x + d},${y - d} ${x + d + W},${y - d} ${x + W},${y}`, fill: flatC, stroke: INK, 'stroke-width': 3 }), s('polygon', { points: `${x + W},${y} ${x + d + W},${y - d} ${x + d + W},${y - d + H} ${x + W},${y + H}`, fill: flatC, stroke: INK, 'stroke-width': 3 }), R(x, y, W, H, flatC, { w: 3 }));
        if (v.look === 2) for (const [px, py] of [[x, y], [x + W, y], [x, y + H], [x + W, y + H], [x + d, y - d], [x + d + W, y - d], [x + d + W, y - d + H]]) kids.push(CIRC(px, py, 8, '#c0392b', { w: 2 }));
        if (v.look === 2) kids.push(CIRC(x + d, y - d + H, 8, '#c0392b', { w: 2, x: { opacity: 0.45 } }));
      } else if (v.shape === 2) {
        kids.push(s('path', { d: 'M 190 55 L 120 205 A 70 22 0 0 0 260 205 Z', fill: curvC, stroke: INK, 'stroke-width': 3 }), s('ellipse', { cx: 190, cy: 205, rx: 70, ry: 22, fill: flatC, stroke: INK, 'stroke-width': 3 }));
        if (v.look === 2) kids.push(CIRC(190, 55, 9, '#c0392b', { w: 2 }));
      } else if (v.shape === 3) {
        kids.push(s('path', { d: 'M 128 90 L 128 210 A 62 20 0 0 0 252 210 L 252 90 Z', fill: curvC, stroke: INK, 'stroke-width': 3 }), s('ellipse', { cx: 190, cy: 90, rx: 62, ry: 20, fill: flatC, stroke: INK, 'stroke-width': 3 }));
        if (v.look === 1) kids.push(T(190, 262, 'the bottom is flat too', { z: 16, w: 600, f: '#c2510e' }));
      } else {
        kids.push(CIRC(190, 150, 88, curvC, { w: 3 }), s('ellipse', { cx: 160, cy: 112, rx: 22, ry: 13, fill: '#ffffff', opacity: 0.55 }));
      }
      kids.push(T(440, 60, names[v.shape], { z: 24, w: 700 }), T(440, 112, `flat faces: ${flat}`, { z: 15, w: 700, f: '#c2510e' }), T(440, 142, `curved surfaces: ${curved}`, { z: 15, w: 700, f: '#1f6fb8' }), T(440, 172, `edges: ${edges}`, { z: 15, w: 600 }), T(440, 202, `corners: ${corners}`, { z: 15, w: 700, f: '#c0392b' }));
      const sayLook = ['', flat ? ` The ${flat === 1 ? 'flat face is' : `${flat} flat faces are`} lit up.` : ' It has no flat faces.', corners ? ` The ${corners === 1 ? 'corner is' : `${corners} corners are`} marked.` : ' It has no corners.', ' The curved surface is lit up.'][v.look];
      return { kids, say: `A ${names[v.shape]} has ${flat} flat face${flat === 1 ? '' : 's'}, ${curved} curved surface${curved === 1 ? '' : 's'} and ${corners} corner${corners === 1 ? '' : 's'}.${sayLook}` };
    },
  },
  numberchart: {
    steppers: true,
    subject: 'maths', about: 'A number chart from 1 to 100, ten in a row. Pick where to start, how big each step is (forward to count on, negative to count back) and how many numbers, and the chart shades the pattern: 1, 4, 7 jumps by 3; 1, 12, 23 slants down the chart; counting by 10 goes straight down a column. For number charts, number patterns, counting forward and backward, skip counting, what comes before and after.',
    sliders: [['start', 'Start at', 1, 99, 1, 1], ['step', 'Step (negative counts back)', -12, 12, 1, 3], ['n', 'How many numbers', 2, 12, 1, 6]],
    draw(v) {
      const cell = 27, x0 = 24, y0 = 14, seq = [];
      for (let i = 0; i < v.n; i++) { const val = v.start + i * v.step; if (val < 1 || val > 100) break; seq.push(val); }
      const at = (val) => [x0 + ((val - 1) % 10) * cell, y0 + Math.floor((val - 1) / 10) * cell], kids = [], on = new Set(seq);
      for (let val = 1; val <= 100; val++) {
        const [x, y] = at(val), idx = seq.indexOf(val);
        kids.push(R(x, y, cell - 2, cell - 2, idx >= 0 ? (idx === 0 ? '#2fa84f' : '#ffcc33') : (Math.floor((val - 1) / 10) % 2 ? '#f3f0ff' : '#ffffff'), { w: 1, r: 4 }), T(x + (cell - 2) / 2, y + cell / 2 + 3, String(val), { z: 16, w: on.has(val) ? 700 : 500, f: idx === 0 ? '#ffffff' : INK }));
      }
      if ([9, 10, 11].includes(Math.abs(v.step))) for (let i = 1; i < seq.length; i++) { const [ax, ay] = at(seq[i - 1]), [bx, by] = at(seq[i]); kids.push(L(ax + cell / 2 - 1, ay + cell / 2 - 1, bx + cell / 2 - 1, by + cell / 2 - 1, '#c2510e', 2, { opacity: 0.6 })); }
      const rule = v.step === 0 ? 'the same number again' : v.step > 0 ? `add ${v.step} each time` : `take away ${-v.step} each time`;
      const shape = Math.abs(v.step) === 10 ? 'straight down a column' : Math.abs(v.step) === 1 ? 'along a row' : Math.abs(v.step) === 11 ? 'slanting across the chart' : Math.abs(v.step) === 9 ? 'slanting the other way' : '';
      kids.push(T(450, 60, seq.length > 1 ? rule : 'start somewhere', { z: 17, w: 700, f: '#058a68' }));
      const line = seq.join(', ');
      kids.push(T(450, 100, line.length > 34 ? line.slice(0, line.lastIndexOf(',', 34)) + ',' : line, { z: 14, w: 700 }), ...(line.length > 34 ? [T(450, 122, line.slice(line.lastIndexOf(',', 34) + 2), { z: 14, w: 700 })] : []));
      if (shape) kids.push(T(450, 164, `on the chart it goes ${shape}`, { z: 15, w: 600, f: '#6b5a8a' }));
      if (seq.length < v.n) kids.push(T(450, 202, 'the next one is off the chart', { z: 15, w: 600, f: '#c0392b' }));
      return { kids, say: seq.length < 2 ? `Start at ${v.start}.` : `Starting at ${v.start}, ${rule}: ${line}.${shape ? ` On the chart this goes ${shape}.` : ''}${seq.length < v.n ? ' The next one would be off the chart.' : ''}` };
    },
  },
  threadline: {
    subject: 'maths', about: 'A thread held between two hands. Pull it tight and it is a straight line: standing (vertical) when it points up and down, sleeping (horizontal) when it lies flat, slanting in between. Bring the hands closer and the thread droops into a curved line. For types of lines, straight and curved lines, vertical, horizontal, slanting.',
    sliders: [['tilt', 'Tilt the thread (degrees from lying flat)', 0, 90, 15, 90], ['slack', 'Bring the hands closer (0 = pulled tight)', 0, 6, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'slack' ? (v.slack === 0 ? 'pulled tight' : `${v.slack} steps closer`) : `${v.tilt} tilted`),
    draw(v) {
      const a = (v.tilt * Math.PI) / 180, dx = Math.cos(a), dy = -Math.sin(a), cx = 190, cy = 150, dd = 250 - v.slack * 32;
      const p1 = [cx - (dx * dd) / 2, cy - (dy * dd) / 2], p2 = [cx + (dx * dd) / 2, cy + (dy * dd) / 2], bulge = v.slack * 24, ctl = [cx + Math.sin(a) * bulge, cy + Math.cos(a) * bulge];
      const name = v.slack > 0 ? 'a curved line' : v.tilt === 90 ? 'a standing (vertical) line' : v.tilt === 0 ? 'a sleeping (horizontal) line' : 'a slanting line';
      const kids = [s('path', { d: `M ${p1[0]} ${p1[1]} Q ${ctl[0] * 2 - (p1[0] + p2[0]) / 2} ${ctl[1] * 2 - (p1[1] + p2[1]) / 2} ${p2[0]} ${p2[1]}`, fill: 'none', stroke: '#c2510e', 'stroke-width': 5, 'stroke-linecap': 'round' })];
      for (const [px, py] of [p1, p2]) kids.push(CIRC(px, py, 15, '#f2c9a0', { w: 3 }));
      kids.push(T(462, 110, name, { z: 18, w: 700, f: v.slack > 0 ? '#1f6fb8' : '#058a68' }), T(462, 146, v.slack > 0 ? 'the thread is loose' : 'the thread is pulled tight', { z: 15, w: 600, f: '#6b5a8a' }), T(462, 172, v.slack > 0 ? 'so it is not straight' : 'so it is a straight line', { z: 15, w: 600, f: '#6b5a8a' }));
      return { kids, say: v.slack > 0 ? 'With the hands brought closer the thread is loose and droops: it is a curved line, not a straight one.' : v.tilt === 90 ? 'Pulled tight and pointing up and down, the thread is a straight line. A standing line is also called a vertical line.' : v.tilt === 0 ? 'Pulled tight and lying flat, the thread is a straight line. A sleeping line is also called a horizontal line.' : 'Pulled tight but tilted between standing and sleeping, the thread is a slanting line, which is still straight.' };
    },
  },
  compare2: {
    subject: 'maths', about: 'Compare two numbers up to 99 shown as tens rods and ones dots: compare the tens first, and if they are the same look at the ones. 47 is more than 43 because both have 4 tens but 7 ones is more than 3 ones. For comparing numbers, more than, less than, equal, greater and smaller, tens and ones.',
    sliders: [['a', 'First number', 10, 99, 1, 43], ['b', 'Second number', 10, 99, 1, 47]],
    draw(v) {
      const kids = [], show = (n, x0, col) => {
        const te = Math.floor(n / 10), on = n % 10;
        for (let i = 0; i < te; i++) kids.push(R(x0 + i * 15, 56, 12, 70, col[0], { w: 1.8, r: 2 }));
        for (let i = 0; i < on; i++) kids.push(CIRC(x0 + 7 + (i % 5) * 20, 150 + Math.floor(i / 5) * 22, 8, col[1], { w: 1.8 }));
        kids.push(T(x0 + 65, 38, String(n), { z: 26, w: 700 }), T(x0 + 65, 216, `${te} ten${te === 1 ? '' : 's'}, ${on} one${on === 1 ? '' : 's'}`, { z: 15, w: 600, f: '#6b5a8a' }));
      };
      show(v.a, 30, ['#5fc9b8', '#f2a33a']); show(v.b, 340, ['#5fc9b8', '#f2a33a']);
      const sym = v.a === v.b ? '=' : v.a > v.b ? '>' : '<', ta = Math.floor(v.a / 10), tb = Math.floor(v.b / 10);
      kids.push(T(300, 100, sym, { z: 54, w: 700, f: '#6b45c8' }));
      const why = v.a === v.b ? 'the same tens and the same ones: they are equal' : ta !== tb ? `compare the tens first: ${Math.max(ta, tb)} tens is more than ${Math.min(ta, tb)} tens` : `the tens are the same, so look at the ones: ${Math.max(v.a, v.b) % 10} ones is more than ${Math.min(v.a, v.b) % 10} ones`;
      kids.push(T(300, 262, why, { z: 14, w: 700, f: '#058a68' }));
      return { kids, say: v.a === v.b ? `${v.a} and ${v.b} are equal: ${why}.` : `${Math.max(v.a, v.b)} is more than ${Math.min(v.a, v.b)}: ${why}. So ${v.a} ${v.a > v.b ? 'is more than' : 'is less than'} ${v.b}.` };
    },
  },
  addpyramid: {
    steppers: true,
    subject: 'maths', about: 'An addition pyramid: four numbers in the bottom row, and every number above is the sum of the two numbers below it, up to the top. With 3, 9, 6, 5 the next row is 12, 15, 11. For addition pyramids, adding pairs, number pyramids, addition facts and fact families.',
    sliders: [['a', 'First number', 0, 20, 1, 3], ['b', 'Second number', 0, 20, 1, 9], ['c', 'Third number', 0, 20, 1, 6], ['d', 'Fourth number', 0, 20, 1, 5]],
    draw(v) {
      const rows = [[v.a, v.b, v.c, v.d]];
      while (rows[rows.length - 1].length > 1) { const r = rows[rows.length - 1]; rows.push(r.slice(1).map((x, i) => r[i] + x)); }
      const w = 66, gap = 4, h = 40, cx = 170, cols = ['#7fb3d5', '#5fc9b8', '#f2a33a', '#e2583e'], kids = [], eq = [];
      rows.forEach((r, lv) => r.forEach((n, i) => {
        const x = cx - (r.length * (w + gap) - gap) / 2 + i * (w + gap), y = 224 - lv * 54;
        kids.push(R(x, y, w, h, cols[lv], { w: 2.5, r: 6 }), T(x + w / 2, y + 27, String(n), { z: 20, w: 700, f: lv === 3 ? '#ffffff' : INK }));
        if (lv > 0) eq.push(`${rows[lv - 1][i]} + ${rows[lv - 1][i + 1]} = ${n}`);
      }));
      eq.forEach((t, i) => kids.push(T(470, 66 + i * 26, t, { z: 14, w: 600, f: i >= 5 ? '#c0392b' : i >= 3 ? '#c2510e' : INK })));
      const top = rows[3][0];
      return { kids, say: `Each number is the sum of the two below it: ${rows[0][0]} + ${rows[0][1]} = ${rows[1][0]}, ${rows[0][1]} + ${rows[0][2]} = ${rows[1][1]}, ${rows[0][2]} + ${rows[0][3]} = ${rows[1][2]}. Then ${rows[1][0]} + ${rows[1][1]} = ${rows[2][0]}, ${rows[1][1]} + ${rows[1][2]} = ${rows[2][1]}, and the top is ${rows[2][0]} + ${rows[2][1]} = ${top}.` };
    },
  },
  picturechart: {
    steppers: true,
    subject: 'maths', about: 'A picture chart where one face stands for one child: each row is a favourite colour, a way of coming to school or a game, and the child changes how many children chose it. The chart shows which row has the most and which has the fewest, and the total. Param kind: colours, modes, games, foods, toys or things. For data handling, tables and charts, most and least, more and fewer.',
    params: { kind: 'colours' },
    dynamicSliders: (p) => { const n = (WIDGETS.picturechart.sets[p.kind] || WIDGETS.picturechart.sets.things).length, d = [3, 5, 2, 4, 6]; return Array.from({ length: n }, (_, i) => ['abcde'[i], `Children: ${(WIDGETS.picturechart.sets[p.kind] || WIDGETS.picturechart.sets.things)[i]}`, 0, 10, 1, d[i]]); },
    sets: { colours: ['red', 'green', 'blue', 'yellow'], modes: ['on foot', 'autorickshaw', 'bus', 'bike', 'bicycle'], games: ['gilli-danda', 'kabaddi', 'pithu', 'football', 'cricket'], foods: ['fruit chaat', 'sandwich', 'gola', 'chikki', 'pakora'], toys: ['toys', 'board games', 'sports items', 'books'], things: ['first', 'second', 'third', 'fourth'] },
    draw(v, p) {
      const names = this.sets[p.kind] || this.sets.things, counts = names.map((_, i) => v['abcde'[i]] || 0), total = counts.reduce((x, y) => x + y, 0), kids = [];
      names.forEach((nm, r) => {
        const y = 40 + r * 48;
        kids.push(T(18, y + 5, nm, { a: 'start', z: 14, w: 700 }), L(130, y + 20, 130 + 11 * 22, y + 20, '#e6dff5', 1.5));
        for (let i = 0; i < counts[r]; i++) { const x = 142 + i * 22; kids.push(CIRC(x, y, 9, '#ffd86b', { w: 1.8 }), CIRC(x - 3, y - 2, 1.3, INK, { w: 0 }), CIRC(x + 3, y - 2, 1.3, INK, { w: 0 }), s('path', { d: `M ${x - 4} ${y + 2} Q ${x} ${y + 7} ${x + 4} ${y + 2}`, fill: 'none', stroke: INK, 'stroke-width': 1.4, 'stroke-linecap': 'round' })); }
        kids.push(T(130 + 11 * 22 + 10, y + 5, String(counts[r]), { a: 'start', z: 15, w: 700, f: '#6b5a8a' }));
      });
      const hi = Math.max(...counts), lo = Math.min(...counts), most = names.filter((_, i) => counts[i] === hi), least = names.filter((_, i) => counts[i] === lo);
      const list = (a) => (a.length > 2 ? `${a.length} rows` : a.join(' and '));
      const tie = hi === lo ? 'all the same' : null;
      kids.push(T(430, 70, 'one face = one child', { a: 'start', z: 15, w: 600, f: '#6b5a8a' }), T(430, 122, !total ? 'no one yet' : tie ? 'all rows are equal' : `most: ${list(most)}`, { a: 'start', z: 15, w: 700, f: '#058a68' }), T(430, 150, total && !tie ? `fewest: ${list(least)}` : '', { a: 'start', z: 15, w: 700, f: '#c2510e' }), T(430, 196, `${total} children in all`, { a: 'start', z: 14, w: 600 }));
      return { kids, say: !total ? 'Add some faces to the chart.' : hi === lo ? `Every row has ${hi}: they are all equal.` : `${list(most)} ${most.length > 1 ? 'are' : 'is'} liked by the most children (${hi}), and ${list(least)} by the fewest (${lo}). In all there are ${total} children.` };
    },
  },
  seesaw: {
    steppers: true,
    subject: 'maths', about: 'A see-saw: choose what goes on each side (carrot, mango, coconut, cauliflower, bottle gourd, watermelon) and how many, and the heavier side goes down; when the two sides weigh about the same it stays level. The weights are rough relative ones: a coconut is about two mangoes, a watermelon about ten. For heavier and lighter, comparing weights, balancing, how many of one thing balance another.',
    sliders: [['li', 'Left side', 0, 5, 1, 5], ['lc', 'How many on the left', 1, 12, 1, 1], ['ri', 'Right side', 0, 5, 1, 1], ['rc', 'How many on the right', 1, 12, 1, 4]],
    sliderText: (v, key) => ({ li: ['a carrot','a mango','a coconut','a cauliflower','a bottle gourd','a watermelon'], ri: ['a carrot','a mango','a coconut','a cauliflower','a bottle gourd','a watermelon'] })[key]?.[v[key]] || '',
    draw(v) {
      const items = [['carrot', 'carrots', 0.3, '#f2994a', 7], ['mango', 'mangoes', 1, '#f2c94c', 10], ['coconut', 'coconuts', 2, '#8d6e63', 13], ['cauliflower', 'cauliflowers', 2.5, '#f1ecd8', 14], ['bottle gourd', 'bottle gourds', 3, '#9ccc65', 15], ['watermelon', 'watermelons', 10, '#43a047', 26]];
      const A = items[v.li], B = items[v.ri], wl = A[2] * v.lc, wr = B[2] * v.rc, kids = [], close = Math.abs(wl - wr) / Math.max(wl, wr) < 0.04;
      const sign = close ? 0 : wl > wr ? 1 : -1, ang = sign ? (sign * (7 + 7 * Math.min(1, Math.log2(Math.max(wl, wr) / Math.min(wl, wr)) / 3)) * Math.PI) / 180 : 0;
      const px = 190, py = 200, half = 150, ex = (side) => [px + side * half * Math.cos(ang), py + side * -half * Math.sin(ang)];
      const [lx, ly] = ex(-1), [rx, ry] = ex(1);
      kids.push(s('polygon', { points: `${px - 26},262 ${px + 26},262 ${px},${py + 4}`, fill: '#d8cff0', stroke: INK, 'stroke-width': 3 }), L(lx, ly, rx, ry, INK, 8));
      const pile = (it, count, side) => {
        const r = it[4], cols = Math.min(count, r > 20 ? 1 : 4), fx = px + side * 0.62 * half * Math.cos(ang), fy = py - side * 0.62 * half * Math.sin(ang);
        for (let k = 0; k < count; k++) { const c = k % cols, rw = Math.floor(k / cols); kids.push(CIRC(fx + (c - (cols - 1) / 2) * (2 * r + 2), fy - 6 - r - rw * (2 * r), r, it[3], { w: 2 })); }
      };
      pile(A, v.lc, -1); pile(B, v.rc, 1);
      const name = (it, n) => `${n} ${n === 1 ? it[0] : it[1]}`;
      const verdict = close ? 'they balance' : wl > wr ? 'the left side goes down' : 'the right side goes down';
      kids.push(T(470, 78, `left: ${name(A, v.lc)}`, { z: 14, w: 700 }), T(470, 108, `right: ${name(B, v.rc)}`, { z: 14, w: 700 }), T(470, 160, verdict, { z: 18, w: 700, f: close ? '#058a68' : '#c2510e' }), T(470, 188, close ? 'about the same weight' : wl > wr ? 'the left side is heavier' : 'the right side is heavier', { z: 15, w: 600, f: '#6b5a8a' }));
      return { kids, say: close ? `${name(A, v.lc)} and ${name(B, v.rc)} weigh about the same, so the see-saw stays level.` : `${wl > wr ? `${name(A, v.lc)} ${v.lc === 1 ? 'is' : 'are'} heavier than ${name(B, v.rc)}, so the left side goes down` : `${name(B, v.rc)} ${v.rc === 1 ? 'is' : 'are'} heavier than ${name(A, v.lc)}, so the right side goes down`}. The lighter side goes up.` };
    },
  },
  bottles: {
    subject: 'maths', about: 'Two bottles filled with glasses of water: Raghu\'s bottle holds four glasses, and a friend\'s bottle holds more, fewer or the same. Pour glasses into both and see which fills first, which holds more, and when a bottle overflows. For capacity, how many glasses fill a bottle, comparing equal, more and less.',
    sliders: [['friend', 'Friend\'s bottle holds (glasses)', 1, 8, 1, 6], ['poured', 'Glasses poured into each bottle', 0, 8, 1, 0]],
    draw(v) {
      const kids = [], base = 250, bottle = (cap, x0, label, col) => {
        const h = 50 + 22 * cap, w = 64 + cap * 4, filled = Math.min(v.poured, cap), inner = h - 8;
        kids.push(R(x0, base - h, w, h, '#ffffff', { w: 3, r: 10 }), R(x0 + 3, base - 4 - (filled / cap) * inner, w - 6, (filled / cap) * inner, col, { w: 0, x: { opacity: 0.85 } }));
        for (let k = 1; k < cap; k++) kids.push(L(x0, base - 4 - (k / cap) * inner, x0 + 10, base - 4 - (k / cap) * inner, INK, 1.5));
        kids.push(T(x0 + w / 2, base + 22, label, { z: 16, w: 700 }), T(x0 + w / 2, base + 42, `holds ${cap}`, { z: 14, w: 600, f: '#6b5a8a' }));
        if (v.poured > cap) kids.push(T(x0 + w / 2, base - h - 10, 'overflows!', { z: 15, w: 700, f: '#c0392b' }));
        return w;
      };
      bottle(4, 60, 'Raghu’s bottle', '#7fbfff'); bottle(v.friend, 250, 'friend’s bottle', '#5fc9b8');
      const cmp = v.friend === 4 ? 'the same as' : v.friend > 4 ? 'more than' : 'less than';
      kids.push(T(480, 80, `${v.poured} glass${v.poured === 1 ? '' : 'es'} poured into each`, { a: 'middle', z: 14, w: 700 }), T(480, 130, `friend’s bottle holds`, { a: 'middle', z: 16, w: 600, f: '#6b5a8a' }), T(480, 160, cmp, { a: 'middle', z: 20, w: 700, f: v.friend === 4 ? '#058a68' : '#c2510e' }), T(480, 188, 'Raghu’s bottle', { a: 'middle', z: 16, w: 600, f: '#6b5a8a' }));
      return { kids, say: `Raghu’s bottle holds 4 glasses and the friend’s holds ${v.friend}: the friend’s bottle holds ${cmp} Raghu’s.${v.poured ? ` After ${v.poured} glass${v.poured === 1 ? '' : 'es'} in each, ${v.poured >= 4 ? 'Raghu’s bottle is full' + (v.poured > 4 ? ' and overflowing' : '') : 'Raghu’s bottle is not full yet'}${v.poured >= v.friend ? ` and the friend’s is full${v.poured > v.friend ? ' and overflowing' : ''}` : ' and the friend’s is not full yet'}.` : ''}` };
    },
  },
  counting: {
    subject: 'maths', about: 'Count objects in two ten-frames from 0 to 20: each counter you add makes one more. It shows the numeral, the number word, and one more and one less than the number. For counting, numbers up to 20, number names, one more and one less, more and fewer.',
    sliders: [['n', 'How many', 0, 20, 1, 3]],
    draw(v) {
      const names = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
      const kids = [], cw = 40, x0 = 24;
      for (let fr = 0; fr < 2; fr++) for (let i = 0; i < 10; i++) {
        const x = x0 + (i % 5) * cw, y = 50 + fr * 110 + Math.floor(i / 5) * cw, k = fr * 10 + i;
        kids.push(R(x, y, cw - 4, cw - 4, '#f3f0ff', { w: 2, r: 5 }));
        if (k < v.n) kids.push(CIRC(x + (cw - 4) / 2, y + (cw - 4) / 2, 14, fr ? '#f2a33a' : '#5fc9b8', { w: 2 }));
      }
      kids.push(T(x0 + 100, 36, 'a frame holds ten', { z: 16, w: 600, f: '#6b5a8a' }), T(430, 90, String(v.n), { z: 72, w: 700 }), T(430, 140, names[v.n], { z: 24, w: 700, f: '#6b45c8' }));
      kids.push(T(430, 192, v.n < 20 ? `one more is ${v.n + 1}` : 'that is the most here', { z: 15, w: 700, f: '#058a68' }), T(430, 220, v.n > 0 ? `one less is ${v.n - 1}` : 'nothing yet', { z: 15, w: 700, f: '#c2510e' }));
      return { kids, say: v.n === 0 ? 'There are none yet. Add one and there is one.' : `${names[v.n][0].toUpperCase()}${names[v.n].slice(1)}: ${v.n}. ${v.n < 20 ? `One more makes ${names[v.n + 1]}` : 'That is twenty'}, and one less is ${names[v.n - 1]}.` };
    },
  },
  // The room is held still and the ball moves through it: a wall with a window, a floor, a wooden table and a woven
  // basket. One drawing, six places, so "above" and "near" are comparisons a child can make rather than a word printed
  // over a box. The position word lives under the slider and the sentence under the card, so the picture carries no
  // label of its own -- the thing a child reads to act is never shrunk to fit beside an old version of it.
  // `public/engine/core/widgets.js` (HOOK_ART) opens a lesson's hook screen on this card with the ball under the table.
  position: {
    subject: 'maths', about: 'Where is the red ball? Move it above a table, on it, under it or near it, or put it in or out of a basket, and the words follow: above, on, under, near, in (inside), out (outside). For position words, above, below, on, under, inside, outside, near.',
    sliders: [['place', 'Where is the ball?', 0, 5, 1, 1]],
    sliderText: (v, key) => (key === 'place' ? ['above','on','under','near','in','out'][v.place] : ''),
    draw(v) {
      const sent = ['The ball is above the table.', 'The ball is on the table.', 'The ball is under the table.', 'The ball is near the table.', 'The ball is in the basket (inside).', 'The ball is out of the basket (outside).'];
      const kids = [];
      // The room: wall over floor, with the join drawn once so the two planes read as depth and not as bands.
      kids.push(R(0, 0, 600, 214, '#FFF3DC', { w: 0 }));
      kids.push(R(0, 214, 600, 86, '#EFDFBE', { w: 0 }));
      kids.push(L(0, 214.5, 600, 214.5, '#DBC49C', 3));
      // A window with sky and a hill outside: the wall is a room, and every shadow on the floor falls the same way.
      // Kept clear of the tabletop (a sill touching it read as a framed picture standing on the table).
      kids.push(R(24, 20, 120, 92, '#F8EDD3', { w: 3, r: 7 }));
      kids.push(R(32, 28, 104, 76, C.sky, { w: 0 }));
      kids.push(s('path', { d: 'M 32 104 Q 68 60 112 104 Z', fill: '#A9CD8B', stroke: 'none' }));
      kids.push(CIRC(116, 44, 9, C.y, { w: 0 }));
      kids.push(L(80, 28, 80, 104, '#F8EDD3', 4), L(32, 64, 136, 64, '#F8EDD3', 4));
      kids.push(R(16, 111, 136, 8, '#E7CE9E', { w: 3, r: 3 }));
      // The floor shadows, both cast to the right: the light comes through that window.
      kids.push(s('ellipse', { cx: 196, cy: 252, rx: 118, ry: 14, fill: '#C2A46C', 'fill-opacity': '0.32', stroke: 'none' }));
      kids.push(s('ellipse', { cx: 452, cy: 258, rx: 58, ry: 10, fill: '#C2A46C', 'fill-opacity': '0.32', stroke: 'none' }));
      // The table, three parts in the order a child's eye needs them: the back legs behind the ball, the top above it,
      // and the front legs in front, so a ball under the table sits inside the legs instead of on top of the drawing.
      const back = [R(128, 166, 12, 74, '#AD7C40', { w: 2, r: 2 }), R(240, 166, 12, 74, '#AD7C40', { w: 2, r: 2 })];
      const top = [R(78, 154, 224, 15, '#CFA062', { w: 3, r: 5 }), L(84, 168.5, 296, 168.5, '#B6854A', 2)];
      const front = [R(90, 168, 15, 86, '#C4914F', { w: 3, r: 3 }), R(280, 168, 15, 86, '#C4914F', { w: 3, r: 3 })];
      // The basket: a woven belly and one solid rim band drawn last, so a ball inside it peeks over the lip with the
      // band crossing in front of it rather than floating on top.
      const belly = [s('path', { d: 'M 396 216 L 408 252 Q 446 260 484 252 L 496 216 Z', fill: '#D9B36A', stroke: INK, 'stroke-width': 3 }),
        s('path', { d: 'M 400 230 Q 446 236 492 230', fill: 'none', stroke: '#B98C47', 'stroke-width': 2 }),
        s('path', { d: 'M 404 242 Q 446 248 488 242', fill: 'none', stroke: '#B98C47', 'stroke-width': 2 })];
      const rim = [s('ellipse', { cx: 446, cy: 214, rx: 54, ry: 9, fill: '#E7C98C', stroke: INK, 'stroke-width': 3 })];
      // A woven handle behind the mouth: a rim alone read as a bowl or a bin, and the challenge says "in the basket".
      const handle = s('path', { d: 'M 402 212 Q 446 116 490 212', fill: 'none', stroke: INK, 'stroke-width': 4.5 });
      const ball = (x, y) => [CIRC(x, y, 21, '#E2583E', { w: 3 }),
        s('path', { d: `M ${x - 21} ${y} Q ${x} ${y + 7} ${x + 21} ${y}`, fill: 'none', stroke: '#B33A26', 'stroke-width': 2.5 }),
        CIRC(x - 7, y - 8, 5.5, '#FFD9CB', { w: 0 })];
      // A soft-edged pool on the tabletop (a hard ellipse read as a hole): the cue that says "above", not "pasted on".
      const pool = [s('radialGradient', { id: 'pos-pool' }, [
        s('stop', { offset: '0.45', 'stop-color': '#6B4A20', 'stop-opacity': '0.5' }),
        s('stop', { offset: '1', 'stop-color': '#6B4A20', 'stop-opacity': '0' }),
      ]), s('ellipse', { cx: 196, cy: 161, rx: 26, ry: 8, fill: 'url(#pos-pool)', stroke: 'none' })];
      kids.push(...back, ...top);
      if (v.place === 2) kids.push(...ball(190, 231));
      kids.push(...front, ...belly, handle);
      if (v.place === 4) kids.push(...ball(446, 199));
      kids.push(...rim);
      // A soft pool under a ball that is not touching the top: the cue that says "above", not "floating pasted on".
      if (v.place === 0) kids.push(...pool);
      if (v.place === 1) kids.push(s('ellipse', { cx: 196, cy: 156, rx: 18, ry: 4.5, fill: '#7A5228', 'fill-opacity': '0.4', stroke: 'none' }));
      if (v.place === 0) kids.push(...ball(190, 110));
      if (v.place === 1) kids.push(...ball(190, 134));
      if (v.place === 3) {
        kids.push(s('ellipse', { cx: 352, cy: 256, rx: 18, ry: 5, fill: '#C2A46C', 'fill-opacity': '0.3', stroke: 'none' }));
        kids.push(...ball(346, 234));
      }
      if (v.place === 5) kids.push(...ball(538, 232));
      return { kids, say: sent[v.place] };
    },
  },
  rollslide: {
    subject: 'maths', about: 'Push things along a flat surface: a ball rolls (R), a cube or brick slides (S), and a tin or a cone can do both depending on how it sits (rolls lying on its side, slides standing on a flat end). For rolling and sliding, round and flat shapes, features of objects.',
    sliders: [['obj', 'Object', 0, 4, 1, 0], ['sit', 'How it sits', 0, 1, 1, 0]],
    sliderText: (v, key) => ({ obj: ['a ball','a cube','a brick','a tin','a cone'], sit: ['lying on its side','standing on a flat end'] })[key]?.[v[key]] || '',
    draw(v) {
      const names = ['ball', 'cube', 'brick', 'tin', 'cone'], kids = [L(30, 214, 400, 214, '#c9b8e8', 3)], ink = { w: 3 };
      const rolls = v.obj === 0 || ((v.obj === 3 || v.obj === 4) && v.sit === 0), slides = v.obj === 1 || v.obj === 2 || ((v.obj === 3 || v.obj === 4) && v.sit === 1);
      if (v.obj === 0) kids.push(CIRC(130, 180, 34, '#f2c94c', ink));
      else if (v.obj === 1) kids.push(R(100, 154, 60, 60, '#7fb3d5', ink));
      else if (v.obj === 2) kids.push(R(80, 164, 100, 50, '#e2583e', ink));
      else if (v.obj === 3 && v.sit === 0) kids.push(R(90, 164, 80, 50, '#9aa5b1', ink), s('ellipse', { cx: 170, cy: 189, rx: 12, ry: 25, fill: '#c8d0d8', stroke: INK, 'stroke-width': 3 }));
      else if (v.obj === 3) kids.push(R(105, 134, 50, 80, '#9aa5b1', ink), s('ellipse', { cx: 130, cy: 134, rx: 25, ry: 10, fill: '#c8d0d8', stroke: INK, 'stroke-width': 3 }));
      else if (v.sit === 0) kids.push(s('polygon', { points: '90,189 170,163 170,215', fill: '#f2a33a', stroke: INK, 'stroke-width': 3 }), s('ellipse', { cx: 170, cy: 189, rx: 12, ry: 26, fill: '#f6c27a', stroke: INK, 'stroke-width': 3 }));
      else kids.push(s('polygon', { points: '94,208 166,208 130,128', fill: '#f2a33a', stroke: INK, 'stroke-width': 3 }), s('ellipse', { cx: 130, cy: 208, rx: 36, ry: 9, fill: '#f6c27a', stroke: INK, 'stroke-width': 3 }));
      if (rolls) kids.push(s('path', { d: 'M 230 150 Q 290 110 350 150', fill: 'none', stroke: '#058a68', 'stroke-width': 4 }), s('path', { d: 'M 230 175 Q 290 135 350 175', fill: 'none', stroke: '#058a68', 'stroke-width': 4 }), T(290, 108, 'rolls', { z: 14, w: 700, f: '#058a68' }));
      if (slides) kids.push(L(230, 196, 350, 196, '#c2510e', 5), s('polygon', { points: '350,188 366,196 350,204', fill: '#c2510e' }), T(290, 178, 'slides', { z: 14, w: 700, f: '#c2510e' }));
      kids.push(T(470, 90, names[v.obj], { z: 18, w: 700 }));
      if (rolls) kids.push(CIRC(450, 150, 24, '#058a68', { w: 3 }), T(450, 160, 'R', { z: 26, w: 700, f: '#fff' }));
      if (slides) kids.push(CIRC(510, 150, 24, '#c2510e', { w: 3 }), T(510, 160, 'S', { z: 26, w: 700, f: '#fff' }));
      kids.push(T(470, 236, rolls && slides ? 'it can do both' : rolls ? 'it rolls' : 'it slides', { z: 15, w: 700, f: '#6b5a8a' }));
      const sit = v.sit === 0 ? 'lying on its side' : 'standing on a flat end';
      return { kids, say: v.obj === 0 ? 'A ball is round all over, so it rolls. R for rolling.' : v.obj === 1 || v.obj === 2 ? `A ${names[v.obj]} has flat faces, so it slides. S for sliding.` : `A ${names[v.obj]} ${sit} ${rolls ? 'rolls' : 'slides'}. ${v.sit === 0 ? 'Stand it on a flat end and it slides instead.' : 'Lay it on its side and it rolls instead.'} A ${names[v.obj]} can do both, depending on how it sits.` };
    },
  },
  sortbuttons: {
    subject: 'maths', about: 'A pile of twelve buttons that differ in colour (red, blue, yellow), size (big, small) and holes (2 or 4). Choose how to sort them and they fall into groups: three colour groups, two size groups or two groups by holes. The same buttons can be sorted in different ways. For sorting, grouping, same and different, counting each group.',
    sliders: [['by', 'Sort by', 0, 3, 1, 3]],
    sliderText: (v, key) => (key === 'by' ? ['colour','size','holes','not sorted yet'][v.by] : ''),
    draw(v) {
      const cols = ['#e2583e', '#1f63d9', '#f2c94c'], cn = ['red', 'blue', 'yellow'], items = [[0, 1, 2], [0, 0, 4], [0, 1, 4], [1, 0, 2], [1, 1, 2], [1, 0, 4], [1, 1, 4], [2, 0, 2], [2, 1, 2], [2, 0, 4], [0, 0, 2], [2, 1, 4]];
      const button = (x, y, [c, sz, h]) => { const r = sz ? 15 : 10, out = [CIRC(x, y, r, cols[c], { w: 2 })]; for (let k = 0; k < h; k++) { const a = (k / h) * Math.PI * 2 + Math.PI / 4; out.push(CIRC(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, 1.8, INK, { w: 0 })); } return out; };
      const kids = [];
      if (v.by === 3) {
        items.forEach((b, i) => kids.push(...button(110 + (i % 6) * 70, 100 + Math.floor(i / 6) * 70, b)));
        kids.push(T(300, 40, 'a pile of buttons: how could you sort them?', { z: 16, w: 700 }), T(300, 262, '12 buttons', { z: 15, w: 600, f: '#6b5a8a' }));
        return { kids, say: 'Here are 12 buttons. They are different in colour, in size and in the number of holes. How could you put them in groups?' };
      }
      const key = (b) => (v.by === 0 ? b[0] : v.by === 1 ? b[1] : b[2] === 2 ? 0 : 1), names = v.by === 0 ? cn : v.by === 1 ? ['small', 'big'] : ['2 holes', '4 holes'];
      const groups = names.map((_, g) => items.filter((b) => key(b) === g)), bw = 540 / names.length;
      groups.forEach((gr, g) => {
        const x0 = 30 + g * bw;
        kids.push(R(x0 + 4, 70, bw - 8, 180, '#f3f0ff', { w: 2.5, r: 10 }), T(x0 + bw / 2, 60, `${names[g]}: ${gr.length}`, { z: 15, w: 700 }));
        gr.forEach((b, i) => kids.push(...button(x0 + 32 + (i % Math.max(2, Math.floor((bw - 20) / 40))) * 38, 100 + Math.floor(i / Math.max(2, Math.floor((bw - 20) / 40))) * 40, b)));
      });
      kids.push(T(300, 284, `sorted by ${['colour', 'size', 'holes'][v.by]}: ${names.length} groups`, { z: 15, w: 700, f: '#058a68' }));
      return { kids, say: `Sorted by ${['colour', 'size', 'the number of holes'][v.by]}, the 12 buttons make ${names.length} groups: ${groups.map((gr, g) => `${gr.length} ${names[g]}`).join(', ')}. The same buttons can be sorted in a different way.` };
    },
  },
  tumblers: {
    subject: 'science', about: 'Two tumblers with the same capacity (250 mL) holding different amounts of water. The space the water takes up is its volume (in mL, or in litres: 1000 mL = 1 L), and the tumbler with more water has more mass, so it is the heavier one: a balance tips towards it. About 1 mL of water has a mass of about 1 g. For mass, volume, capacity, heavier and lighter, mL and L.',
    sliders: [['a', 'Water in tumbler A (mL)', 0, 250, 10, 100], ['b', 'Water in tumbler B (mL)', 0, 250, 10, 100]],
    draw(v) {
      const cap = 250, kids = [], tumbler = (x0, ml, name, col) => {
        const w = 90, h = 130, top = 70, fill = (ml / cap) * (h - 6);
        kids.push(s('path', { d: `M ${x0} ${top} L ${x0 + 10} ${top + h} L ${x0 + w - 10} ${top + h} L ${x0 + w} ${top} Z`, fill: '#ffffff', stroke: INK, 'stroke-width': 3 }));
        if (ml > 0) kids.push(s('path', { d: `M ${x0 + 10 * (1 - fill / (h - 6)) + 1} ${top + h - 3 - fill} L ${x0 + 10 + 1} ${top + h - 3} L ${x0 + w - 11} ${top + h - 3} L ${x0 + w - 10 * (1 - fill / (h - 6)) - 1} ${top + h - 3 - fill} Z`, fill: col, opacity: 0.85 }));
        kids.push(T(x0 + w / 2, top - 12, name, { z: 18, w: 700 }), T(x0 + w / 2, top + h + 24, `${ml} mL`, { z: 15, w: 700 }), T(x0 + w / 2, top + h + 44, `${ml / 1000} L`, { z: 16, w: 600, f: '#6b5a8a' }));
      };
      tumbler(40, v.a, 'A', '#7fbfff'); tumbler(180, v.b, 'B', '#5fc9b8');
      // the balance: it tips towards the tumbler with more water, which has more mass
      const sign = v.a === v.b ? 0 : v.a > v.b ? 1 : -1, ang = sign * Math.min(1, Math.abs(v.a - v.b) / 120) * 0.2, cx = 440, cy = 120, arm = 80;
      const lx = cx - arm * Math.cos(ang), ly = cy + arm * Math.sin(ang), rx = cx + arm * Math.cos(ang), ry = cy - arm * Math.sin(ang);
      kids.push(s('polygon', { points: `${cx - 20},230 ${cx + 20},230 ${cx},${cy + 3}`, fill: '#d8cff0', stroke: INK, 'stroke-width': 3 }), L(lx, ly, rx, ry, INK, 6));
      for (const [px, py, nm] of [[lx, ly, 'A'], [rx, ry, 'B']]) kids.push(L(px, py, px - 26, py + 34, INK, 1.5), L(px, py, px + 26, py + 34, INK, 1.5), s('path', { d: `M ${px - 34} ${py + 34} Q ${px} ${py + 52} ${px + 34} ${py + 34} Z`, fill: '#f3f0ff', stroke: INK, 'stroke-width': 3 }), T(px, py + 30, nm, { z: 16, w: 700 }));
      const verdict = v.a === v.b ? 'same volume, same mass' : `${v.a > v.b ? 'A' : 'B'} has more water: more volume and more mass`;
      kids.push(T(440, 268, verdict, { z: 16, w: 700, f: v.a === v.b ? '#058a68' : '#c2510e' }), T(300, 22, 'each tumbler holds 250 mL', { z: 16, w: 600, f: '#6b5a8a' }));
      return { kids, say: v.a === v.b ? `Both tumblers hold ${v.a} mL of water, so they have the same volume and about the same mass. The balance stays level.` : `Tumbler ${v.a > v.b ? 'A' : 'B'} holds more water (${Math.max(v.a, v.b)} mL against ${Math.min(v.a, v.b)} mL), so it takes up more space: more volume. It also has more mass, so it is the heavier one. Both tumblers have the same capacity (250 mL), but they do not hold the same amount.` };
    },
  },
  addtake: {
    subject: 'maths', about: 'Join two groups of counters to add (4 + 2 = 6; 7 and 3 make 10) or start with a group and take some away to see how many are left (9 − 6 = 3), shown in ten-frames with the sum written beside. Param kind: "add" or "take". For addition, joining groups, number pairs, taking away, how many are left, subtraction.',
    params: { kind: 'add' },
    dynamicSliders: (p) => (p.kind === 'take' ? [['n', 'Start with', 0, 20, 1, 5], ['k', 'Take away', 0, 20, 1, 1]] : [['a', 'First group', 0, 10, 1, 3], ['b', 'Second group', 0, 10, 1, 4]]),
    draw(v, p) {
      const take = p.kind === 'take', kids = [], cw = 38, x0 = 24;
      const total = take ? v.n : v.a + v.b, gone = take ? Math.min(v.k, v.n) : 0, left = total - gone;
      for (let fr = 0; fr < 2; fr++) for (let i = 0; i < 10; i++) {
        const x = x0 + (i % 5) * cw, y = 50 + fr * 108 + Math.floor(i / 5) * cw, c = fr * 10 + i, inGroup = c < total;
        kids.push(R(x, y, cw - 4, cw - 4, '#f3f0ff', { w: 2, r: 5 }));
        if (!inGroup) continue;
        const col = take ? (c >= left ? '#c9c9d6' : '#5fc9b8') : (c < v.a ? '#5fc9b8' : '#f2a33a'), cx = x + (cw - 4) / 2, cy = y + (cw - 4) / 2;
        kids.push(CIRC(cx, cy, 13, col, { w: 2 }));
        if (take && c >= left) kids.push(L(cx - 9, cy - 9, cx + 9, cy + 9, '#c0392b', 3), L(cx + 9, cy - 9, cx - 9, cy + 9, '#c0392b', 3));
      }
      if (take && v.k > v.n) kids.push(T(400, 250, 'you cannot take away more than you have', { z: 14, w: 600, f: '#c0392b' }));
      kids.push(T(400, 80, take ? `${v.n} − ${Math.min(v.k, v.n)} = ${left}` : `${v.a} + ${v.b} = ${total}`, { z: 34, w: 700 }));
      kids.push(T(400, 130, take ? `${left} left` : total === 10 && v.a > 0 && v.b > 0 ? `${v.a} and ${v.b} make 10` : `${total} in all`, { z: 18, w: 700, f: take ? '#c2510e' : '#058a68' }));
      if (!take) kids.push(T(400, 170, v.b === 0 || v.a === 0 ? 'adding none changes nothing' : v.a === v.b ? 'the same number twice: a double' : '', { z: 14.5, w: 600, f: '#6b5a8a' }));
      return { kids, say: take ? (v.k > v.n ? `You cannot take away ${v.k} from ${v.n}: there are not enough.` : `${v.n} take away ${v.k} leaves ${left}.${left === 0 ? ' None are left.' : ''}`) : `${v.a} and ${v.b} together make ${total}: ${v.a} + ${v.b} = ${total}.${total === 10 && v.a > 0 && v.b > 0 ? ' These two numbers make 10.' : ''}` };
    },
  },
  numberwords: {
    subject: 'maths', about: 'Numbers up to 100 in rows of ten counters (a full row is one ten): the numeral, the number name written in words (36 is thirty-six), and how many tens and ones. For counting to 100, tens and ones, number names, writing numbers in words, tens frames.',
    sliders: [['n', 'The number', 0, 100, 1, 36]],
    draw(v) {
      const small = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
      const word = v.n === 100 ? 'one hundred' : v.n < 20 ? small[v.n] : tens[Math.floor(v.n / 10)] + (v.n % 10 ? '-' + small[v.n % 10] : '');
      const t = Math.floor(v.n / 10), o = v.n % 10, kids = [];
      for (let r = 0; r < 10; r++) {
        const y = 28 + r * 25;
        kids.push(R(18, y - 11, 236, 22, r < t ? '#e3f6f1' : '#f6f3fc', { w: 1.5, r: 5 }));
        for (let c = 0; c < 10; c++) { const k = r * 10 + c; if (k < v.n) kids.push(CIRC(32 + c * 22, y, 8, r < t ? '#5fc9b8' : '#f2a33a', { w: 1.5 })); }
      }
      kids.push(T(430, 88, String(v.n), { z: 64, w: 700 }), T(430, 138, word, { z: 22, w: 700, f: '#6b45c8' }), T(430, 184, `${t} ten${t === 1 ? '' : 's'}${v.n < 100 ? ` and ${o} one${o === 1 ? '' : 's'}` : ''}`, { z: 16, w: 700, f: '#058a68' }), T(430, 212, v.n === 100 ? 'ten tens make one hundred' : t ? 'each full row is a ten' : '', { z: 15, w: 600, f: '#6b5a8a' }));
      return { kids, say: v.n === 0 ? 'Zero: no counters.' : `${word}: ${v.n} is ${t} ${t === 1 ? 'ten' : 'tens'}${v.n < 100 ? ` and ${o} ${o === 1 ? 'one' : 'ones'}` : ', which is one hundred'}.` };
    },
  },
  spans: {
    subject: 'maths', about: 'Measure with handspans or footspans: choose an object (a pencil, a bag, a table, a blackboard, or a bed, the way to the door, a classroom side, a playground edge) and whose hand or foot (small, medium, big), and see about how many spans long it is. A bigger hand or foot fits fewer times, so you need fewer spans. The sizes are rough: a handspan about 10 to 14 cm and a footspan about 20 to 28 cm. Param kind: hand or foot. For measuring with handspans and footspans, non-standard units, comparing lengths.',
    params: { kind: 'hand' },
    dynamicSliders: (p) => (p.kind === 'foot' ? [['obj', 'Measure', 0, 3, 1, 2], ['size', 'Whose foot', 0, 2, 1, 1]] : [['obj', 'Measure', 0, 3, 1, 2], ['size', 'Whose hand', 0, 2, 1, 1]]),
    sliderText: (v, key, p) => { const hand = p.kind !== 'foot'; return ({ obj: hand ? ['a pencil','a bag','a table','a blackboard'] : ['a bed','the way to the door','a classroom side','a playground edge'], size: hand ? ['a small hand','a medium hand','a big hand'] : ['a small foot','a medium foot','a big foot'] })[key]?.[v[key]] || ''; },
    draw(v, p) {
      const foot = p.kind === 'foot', names = foot ? ['bed', 'way to the door', 'classroom side', 'playground edge'] : ['pencil', 'bag', 'table', 'blackboard'], cms = foot ? [120, 240, 480, 960] : [15, 36, 108, 180], sizes = foot ? [20, 24, 28] : [10, 12, 14];
      const unit = foot ? 'footspan' : 'handspan', who = ['small', 'medium', 'big'][v.size], len = cms[v.obj], sz = sizes[v.size], sc = 520 / cms[3], n = Math.round(len / sz), kids = [];
      kids.push(R(40, 100, len * sc, 34, '#e8d7a8', { w: 3, r: 4 }), T(40, 90, names[v.obj], { a: 'start', z: 16, w: 700 }));
      for (let i = 0; i < n; i++) {
        const x = 40 + i * sz * sc, w = Math.min(sz * sc, 40 + len * sc - x);
        if (w > 1) kids.push(R(x, 146, w - 1.5, 26, i % 2 ? '#f2a33a' : '#5fc9b8', { w: 1.5, r: 3 }), ...(w >= 18 ? [T(x + w / 2, 164, String(i + 1), { z: 15, w: 700, f: '#ffffff' })] : []));
      }
      kids.push(T(300, 218, `about ${n} ${unit}${n === 1 ? '' : 's'}`, { z: 26, w: 700, f: '#058a68' }), T(300, 248, `measured with a ${who} ${foot ? 'foot' : 'hand'}`, { z: 14, w: 600, f: '#6b5a8a' }), T(300, 272, v.size === 2 ? 'a bigger one fits fewer times' : v.size === 0 ? 'a smaller one fits more times' : '', { z: 16, w: 600, f: '#c2510e' }));
      return { kids, say: `The ${names[v.obj]} is about ${n} ${unit}${n === 1 ? '' : 's'} long measured with a ${who} ${foot ? 'foot' : 'hand'}. ${v.size === 2 ? 'A bigger ' + (foot ? 'foot' : 'hand') + ' covers more each time, so you need fewer.' : v.size === 0 ? 'A smaller ' + (foot ? 'foot' : 'hand') + ' covers less each time, so you need more.' : 'Try a smaller or a bigger one and see how the number changes.'}` };
    },
  },
  patternstrip: {
    subject: 'maths', about: 'A strip of shapes in a repeating pattern: red circle (A), blue square (B), yellow triangle (C). Choose the pattern (AB, AAB, ABB or ABC) and how many shapes to show, and the dotted shape at the end shows what comes next. For patterns, repeating patterns, extending a pattern, what comes next.',
    sliders: [['unit', 'The pattern', 0, 3, 1, 0], ['count', 'How many shapes to show', 3, 12, 1, 6]],
    sliderText: (v, key) => (key === 'unit' ? ['AB','AAB','ABB','ABC'][v.unit] : ''),
    draw(v) {
      const units = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]], nm = ['red circle', 'blue square', 'yellow triangle'], cols = ['#e2583e', '#1f63d9', '#f2c94c'], u = units[v.unit], kids = [];
      const shape = (k, x, y, ghost) => { const o = ghost ? { w: 2.5, s: '#9b8db8' } : { w: 2.5 }, f = ghost ? '#ffffff' : cols[k]; return k === 0 ? [CIRC(x, y, 17, f, o)] : k === 1 ? [R(x - 16, y - 16, 32, 32, f, { ...o, r: 4 })] : [s('polygon', { points: `${x},${y - 18} ${x + 18},${y + 15} ${x - 18},${y + 15}`, fill: f, stroke: ghost ? '#9b8db8' : INK, 'stroke-width': 2.5, 'stroke-dasharray': ghost ? '5 4' : null })]; };
      for (let i = 0; i < v.count; i++) kids.push(...shape(u[i % u.length], 40 + i * 40, 110, false));
      const next = u[v.count % u.length]; kids.push(...shape(next, 40 + v.count * 40, 110, true), T(40 + v.count * 40, 150, '?', { z: 14, w: 700, f: '#6b5a8a' }));
      kids.push(T(300, 200, `the pattern repeats: ${u.map((k) => nm[k].split(' ')[0]).join(', ')}`, { z: 16, w: 700 }), T(300, 236, `next: ${nm[next]}`, { z: 20, w: 700, f: '#058a68' }));
      return { kids, say: `This pattern repeats ${u.map((k) => nm[k]).join(', ')}. After ${v.count} shapes the next one is the ${nm[next]}.` };
    },
  },
  pihuday: {
    subject: 'maths', about: 'Pihu\'s day from morning to night, in the order the book gives: out of bed as the sun rises, warm water, yoga or exercise, brush teeth, bath, breakfast, get ready for school, school, wash hands and lunch when the sun is high in the afternoon, home to rest, play and study as the sun sets in the evening, then dinner, a story book and sleep under the moon and stars. Step through the day and watch the sky change. For time of day, morning, afternoon, evening and night, daily routine, what comes first and next.',
    sliders: [['step', 'Step in Pihu\'s day', 0, 14, 1, 0]],
    sliderText: (v, key) => (key === 'step' ? ['gets out of bed','drinks warm water','does yoga','brushes her teeth','takes a bath','eats breakfast','gets ready for school','is at school','washes her hands','has lunch','comes home to rest','plays with friends','studies','eats dinner','reads and sleeps'][v.step] : ''),
    draw(v) {
      const acts = [['gets out of bed', '\u{1F6CF}️'], ['drinks a glass of warm water', '\u{1F4A7}'], ['does yoga or exercise', '\u{1F9D8}'], ['brushes her teeth', '\u{1FAA5}'], ['takes a bath', '\u{1F6C1}'], ['eats breakfast', '\u{1F35E}'], ['gets ready for school', '\u{1F392}'], ['studies and plays at school', '\u{1F4DA}'], ['washes her hands', '\u{1F9FC}'], ['has lunch with her friends', '\u{1F371}'], ['comes home and rests', '\u{1F3E0}'], ['plays with her friends', '⚽'], ['studies', '✏️'], ['eats dinner with her family', '\u{1F37D}️'], ['reads a story book and goes to sleep', '\u{1F319}']];
      const phase = v.step <= 6 ? 'morning' : v.step === 7 ? 'day' : v.step <= 10 ? 'afternoon' : v.step <= 12 ? 'evening' : 'night';
      const sky = { morning: '#ffe3b0', day: '#bfe6ff', afternoon: '#9fd8ff', evening: '#f6a56b', night: '#1d2350' }[phase], kids = [R(0, 0, 600, 210, sky, { w: 0 }), R(0, 210, 600, 90, phase === 'night' ? '#2c3f2f' : '#8fcf8a', { w: 0 })];
      // the sun climbs and sets across the sky; at night the moon and stars come out
      const sunAt = { morning: [90 + v.step * 22, 170 - v.step * 12], day: [300, 70], afternoon: [330 + (v.step - 8) * 30, 56 + (v.step - 8) * 20], evening: [470 + (v.step - 11) * 40, 150 + (v.step - 11) * 30] }[phase];
      if (phase !== 'night') kids.push(CIRC(sunAt[0], sunAt[1], 26, '#ffcc33', { s: '#ffb000', w: 4 }));
      else { kids.push(CIRC(420, 70, 22, '#f2f2f2', { s: '#cfcfcf', w: 2 }), CIRC(432, 64, 20, sky, { w: 0 })); for (const [x, y] of [[90, 40], [180, 90], [220, 84], [520, 120], [340, 120], [140, 150]]) kids.push(T(x, y, '✦', { z: 18, f: '#fff3a6' })); }
      kids.push(T(60, 266, '\u{1F467}', { z: 44 }), T(300, 250, acts[v.step][1], { z: 54 }));
      kids.push(T(300, 36, phase === 'day' ? 'at school (daytime)' : phase, { z: 26, w: 700, f: phase === 'night' ? '#ffffff' : INK }), T(300, 290, `Pihu ${acts[v.step][0]}.`, { z: 16, w: 700, f: phase === 'night' ? '#ffffff' : INK }));
      return { kids, say: `${phase === 'day' ? 'In the daytime' : phase === 'night' ? 'At night' : 'In the ' + phase}, step ${v.step + 1} of 15: Pihu ${acts[v.step][0]}.${phase === 'morning' && v.step === 0 ? ' The sun rises as her morning begins.' : phase === 'afternoon' && v.step >= 8 && v.step <= 9 ? ' The sun is high in the sky.' : phase === 'evening' && v.step === 11 ? ' The sun is setting as the evening begins.' : phase === 'night' && v.step === 13 ? ' The moon and stars are visible in the night sky.' : ''}` };
    },
  },
  friction: {
    steppers: true,
    subject: 'science', about: 'A heavy box on a surface, with sliders for the push, how rough the surface is and the weight of the box. Friction pushes back, and the box starts to slide only when the push beats the greatest friction the surface can give. For force, friction, contact forces, balanced and unbalanced forces, roughness, weight.',
    sliders: [['push', 'Your push (newtons)', 0, 20, 1, 6], ['rough', 'How rough the surface is (per cent)', 0, 100, 10, 40], ['weight', 'Weight of the box (newtons)', 10, 60, 10, 30]],
    draw(v) {
      const grip = (v.rough / 100) * v.weight;          // the greatest friction the surface can give
      const slides = v.push > grip + 1e-9, back = Math.min(v.push, grip);
      const floor = 224, shift = slides ? Math.min(120, 18 + (v.push - grip) * 7) : 0;
      const left = 120 + shift, right = left + 96, top = floor - 66;
      const arrow = (x, y, len, dir, col, word) => [L(x, y, x + dir * len, y, col, 6), s('polygon', { points: `${x + dir * (len + 12)},${y} ${x + dir * len},${y - 9} ${x + dir * len},${y + 9}`, fill: col }), T(x + dir * (len / 2), y - 14, word, { z: 14, f: col })];
      const grain = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((i) => i * 9 < v.rough).map((i) => T(34 + i * 48, floor + 22 + (i % 3) * 12, '\\', { z: 12, f: '#8a7fa8' }));
      const kids = [R(0, floor, W, 76, '#efeaf8', { w: 0 }), L(0, floor, W, floor, INK, 4), ...grain];
      kids.push(R(left, top, 96, 66, C.o, { r: 6, w: 3 }), T(left + 48, top + 42, `${v.weight} N`, { z: 18, f: '#fff' }));
      const pushLen = 12 + Math.min(v.push, 20) * 2.6, pullLen = 12 + back * 4;
      if (v.push > 0) kids.push(...arrow(left - 34 - pushLen, top + 33, pushLen, 1, C.p, `${v.push} N push`));
      if (back > 0) kids.push(...arrow(right + 34 + pullLen, top + 33, pullLen, -1, C.b, `friction ${num(back, 1)} N`));
      kids.push(T(300, 40, slides ? 'The box slides!' : 'The box stays still', { z: 24, f: slides ? '#058a68' : INK }), T(300, 68, slides ? `Push ${v.push} N − friction ${num(grip, 1)} N = ${num(v.push - grip, 1)} N left over` : `Friction can rise to ${num(grip, 1)} N, enough to match your ${v.push} N push`, { z: 15, w: 600 }));
      const surface = v.rough === 0 ? 'smooth ice' : v.rough <= 20 ? 'a polished floor' : v.rough <= 50 ? 'a wooden floor' : v.rough <= 80 ? 'a rough road' : 'loose sand';
      const say = slides ? `You push with ${v.push} N. The surface can give up to ${num(grip, 1)} N of friction, and it does, so the box slides with ${num(v.push - grip, 1)} N left over.` : `You push with ${v.push} N. Friction on ${surface} can rise to ${num(grip, 1)} N, which is at least your push, so the box does not move.`;
      return { kids, say: `${say} Friction always pushes back the opposite way to the push.${v.weight >= 50 ? ' A heavy box is harder to move: more weight means more friction.' : ''}` };
    },
  },
  work: {
    subject: 'science', about: 'A bag lifted straight up by a force over a distance. Work = force x distance in joules; no distance means no work, and doubling the force or the distance doubles the work. For work, work done by a force, force and displacement, joules, energy.',
    sliders: [['force', 'Force you lift with (newtons)', 0, 100, 10, 20], ['dist', 'Distance lifted (metres)', 0, 10, 1, 2]],
    draw(v) {
      const wd = v.force * v.dist, floor = 250, up = v.dist * 13, bottom = floor - up, top = bottom - 74;
      const kids = [R(0, floor, W, 50, '#efeaf8', { w: 0 }), L(0, floor, W, floor, INK, 4), R(170, top, 96, 74, C.o, { r: 8, w: 3 }), T(218, top + 46, `${v.force} N`, { z: 17, f: '#fff' })];
      if (v.dist > 0) kids.push(L(318, floor, 318, bottom, C.b, 4, { 'stroke-dasharray': '7 6' }), L(308, bottom, 328, bottom, C.b, 3), L(308, floor, 328, floor, C.b, 3), T(346, (floor + bottom) / 2 + 6, `${v.dist} m`, { z: 17, a: 'start', f: C.b }));
      const reach = Math.min(22 + v.force * 0.55, Math.max(18, top - 34));
      if (v.force > 0) kids.push(L(218, top - 8, 218, top - 8 - reach, C.p, 6), s('polygon', { points: `218,${top - 8 - reach - 14} 209,${top - 8 - reach + 2} 227,${top - 8 - reach + 2}`, fill: C.p }), T(232, top - 8 - reach / 2 + 5, `lift ${v.force} N`, { z: 14, a: 'start', f: C.p }));
      kids.push(T(300, 278, `${v.force} N × ${v.dist} m = ${wd} J`, { z: 26 }), T(300, 296, wd ? 'the work you do' : 'no distance moved, so no work is done', { z: 14, w: 600, f: wd ? '#058a68' : '#c2510e' }));
      return { kids, say: v.dist === 0 ? `You push with ${v.force} N but the bag does not move, so the distance is 0 m and the work is 0 J.` : `You lift with ${v.force} N over ${v.dist} m, so you do ${v.force} x ${v.dist} = ${wd} J of work.${v.force === 20 && v.dist === 4 ? ' Twice the distance with the same force is twice the work.' : ''}` };
    },
  },
  power: {
    steppers: true,
    subject: 'science', about: 'A bag lifted by a force over a distance, with a stopwatch. Work = force x distance in joules, and power = work / time in watts, so the same work done in half the time takes twice the power. For power, rate of doing work, the watt, work and time.',
    sliders: [['force', 'Force you lift with (newtons)', 0, 100, 10, 20], ['dist', 'Distance lifted (metres)', 0, 10, 1, 2], ['secs', 'Time taken (seconds)', 1, 10, 1, 2]],
    draw(v) {
      const floor = 232, up = v.dist * 13, bottom = floor - up, top = bottom - 62, wd = v.force * v.dist, pw = wd / v.secs;
      const kids = [R(0, 0, W, H, '#f6f9ff', { w: 0 }), R(0, floor, W, 68, '#efeaf8', { w: 0 }), L(0, floor, W, floor, INK, 4)];
      kids.push(R(186, top, 90, 62, C.o, { r: 8, w: 3 }), T(231, top + 40, `${v.force} N`, { z: 17, f: '#fff' }));
      if (v.dist > 0) kids.push(L(326, floor, 326, bottom, C.b, 4, { 'stroke-dasharray': '7 6' }), L(316, bottom, 336, bottom, C.b, 3), L(316, floor, 336, floor, C.b, 3), T(352, (floor + bottom) / 2 + 6, `${v.dist} m`, { z: 16, a: 'start', f: C.b }));
      kids.push(CIRC(500, 84, 38, '#fff', { w: 4, s: C.p }), CIRC(500, 84, 4, INK, { w: 0 }), L(500, 84, 500, 58, C.p, 4), T(500, 142, `${v.secs} s`, { z: 18, f: C.p }), T(500, 36, 'stopwatch', { z: 16, w: 600, f: '#6b5a8a' }));
      kids.push(T(300, 270, `work = ${v.force} N × ${v.dist} m = ${num(wd)} J`, { z: 18 }));
      kids.push(T(300, 292, wd ? `power = ${num(wd)} J ÷ ${v.secs} s = ${num(pw, 1)} W` : 'no distance moved, so no work and no power', { z: 14, w: 600, f: wd ? '#058a68' : '#c2510e' }));
      return { kids, say: v.dist === 0 ? `You push with ${v.force} N but the bag does not move, so the work is 0 J and the power is 0 W.` : `You do ${num(wd)} J of work in ${v.secs} s, so the power is ${num(wd)} ÷ ${v.secs} = ${num(pw, 1)} W.${v.secs === 4 && wd === 100 ? ' The same work in twice the time needs only half the power.' : ''}` };
    },
  },
  energy: {
    subject: 'science', about: 'A ball at the top of a ramp, with its mass and the height of the ramp. At the top it stores potential energy, mass x 10 x height, and at the bottom that is all kinetic energy, so the ball speeds up as it falls. For kinetic energy, potential energy, conservation of energy, forms of energy, work and energy, joules.',
    sliders: [['mass', 'Mass of the ball (kilograms)', 1, 5, 1, 2], ['height', 'Height of the ramp (metres)', 1, 10, 1, 4]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'mass' ? `a ${v.mass} kg ball` : `dropped from ${v.height}`),
    draw(v) {
      const pe = v.mass * 10 * v.height, speed = Math.sqrt(2 * 10 * v.height), footY = 250, topY = footY - 20 * v.height;
      const barK = 160 / 500, kids = [R(0, footY, W, 50, '#efeaf8', { w: 0 }), L(0, footY, W, footY, INK, 4), L(70, topY, 410, footY, INK, 5)];
      kids.push(s('polygon', { points: `70,${topY} 410,${footY} 70,${footY}`, fill: C.sky, opacity: 0.35 }));
      kids.push(L(70, topY, 70, footY, C.b, 3, { 'stroke-dasharray': '7 6' }), L(60, footY, 80, footY, C.b, 3), L(60, topY, 80, topY, C.b, 3), T(34, (topY + footY) / 2 + 6, `${v.height} m`, { z: 15, a: 'middle', f: C.b }));
      kids.push(CIRC(70, topY - 13, 13, C.o, { w: 3 }), CIRC(410, footY - 13, 13, '#fff', { w: 3 }), L(426, footY - 13, 450, footY - 13, C.o, 4), s('polygon', { points: `458,${footY - 13} 448,${footY - 21} 448,${footY - 5}`, fill: C.o }));
      const peH = pe * barK, keH = pe * barK;
      kids.push(R(470, footY - peH, 36, peH, C.b, { w: 2 }), R(530, footY - keH, 36, keH, C.o, { w: 2 }));
      kids.push(T(488, footY - peH - 8, 'PE', { z: 14, f: C.b }), T(548, footY - keH - 8, 'KE', { z: 14, f: C.o }));
      kids.push(T(300, 30, `Potential energy = ${v.mass} x 10 x ${v.height} = ${pe} J at the top`, { z: 17 }));
      kids.push(T(300, 286, `At the bottom all ${pe} J is kinetic, so the ball moves at ${num(speed)} m/s`, { z: 17 }));
      // The card says what changed, in two sentences: the ramp algebra is on the drawing, and the full picture is
      // in the lesson text. A three-sentence readout pushed this card's Next off a phone screen.
      return { kids, say: `A ${v.mass} kg ball ${v.height} m up has ${pe} J of potential energy; at the bottom all of it is kinetic and the ball moves at ${num(speed)} m/s. Energy changes form, it is never lost.` };
    },
  },
  newton: {
    steppers: true,
    subject: 'science', about: 'A box pushed one way and held back by friction, with its mass. The net force divided by the mass gives the acceleration, so a heavier box speeds up less and balanced forces leave the speed unchanged. For force, Newton\'s first and second laws, balanced and unbalanced forces, inertia, mass and acceleration.',
    sliders: [['push', 'Your push (newtons)', 0, 20, 1, 10], ['back', 'Friction pulling back (newtons)', 0, 10, 1, 0], ['mass', 'Mass of the box (kilograms)', 1, 10, 1, 2]],
    draw(v) {
      const net = v.push - v.back, acc = net / v.mass, floor = 224;
      const shift = net > 0 ? Math.min(80, (net / v.mass) * 7) : net < 0 ? -Math.min(80, (-net / v.mass) * 7) : 0;
      const left = 240 + shift, right = left + 104;
      const arrow = (x, y, len, dir, colour, word) => [L(x, y, x + dir * len, y, colour, 6), s('polygon', { points: `${x + dir * (len + 12)},${y} ${x + dir * len},${y - 9} ${x + dir * len},${y + 9}`, fill: colour }), T(x + dir * (len / 2), y - 14, word, { z: 16, f: colour })];
      const kids = [R(0, floor, W, 76, '#efeaf8', { w: 0 }), L(0, floor, W, floor, INK, 4), R(left, floor - 66, 104, 66, C.o, { r: 6, w: 3 }), T(left + 52, floor - 24, `${v.mass} kg`, { z: 17, f: '#fff' })];
      const pushLen = 18 + v.push * 3.4, backLen = 18 + v.back * 5;
      if (v.push > 0) kids.push(...arrow(left - 34 - pushLen, floor - 33, pushLen, 1, C.p, `${v.push} N push`));
      if (v.back > 0) kids.push(...arrow(right + 34 + backLen, floor - 33, backLen, -1, C.b, `${v.back} N friction`));
      const moving = Math.abs(net) > 1e-9;
      kids.push(T(300, 40, net === 0 ? 'Balanced: the speed stays the same' : net > 0 ? 'Unbalanced: it speeds up to the right' : 'Unbalanced: it slows down', { z: 22, f: net === 0 ? '#c2510e' : '#058a68' }));
      kids.push(T(300, 70, `Net force = ${v.push} − ${v.back} = ${num(net, 1)} N`, { z: 16, w: 600 }));
      kids.push(T(300, 286, moving ? `a = net force ÷ mass = ${num(net, 1)} ÷ ${v.mass} = ${num(acc, 2)} m/s²` : 'net force 0 N, so a = 0 m/s²: the speed does not change', { z: 17 }));
      const say = net === 0 ? `The push and friction are equal, so the net force is zero. The box keeps the speed it has: this is balanced force, and a still box stays still.` : `The push is ${v.push} N and friction is ${v.back} N, so the net force is ${num(net, 1)} N. On a ${v.mass} kg box that gives an acceleration of ${num(acc, 2)} m/s².${v.mass >= 6 ? ' The same force on a heavier box gives a smaller acceleration.' : ''}`;
      return { kids, say };
    },
  },
  thirdlaw: {
    steppers: true,
    subject: 'science', about: 'Two carts touching, then pushing apart with the same force in opposite directions. Each cart feels the same size force, but the lighter cart gets the bigger acceleration. For Newton\'s third law, action and reaction pairs, equal and opposite forces, recoil, walking and rockets.',
    sliders: [['F', 'Force each cart pushes with (newtons)', 10, 50, 5, 20], ['mA', 'Mass of cart A (kilograms)', 1, 10, 1, 2], ['mB', 'Mass of cart B (kilograms)', 1, 10, 1, 6]],
    draw(v) {
      const aA = v.F / v.mA, aB = v.F / v.mB, floor = 226, cx = 300, hig = 70;
      const wA = 50 + v.mA * 6, wB = 50 + v.mB * 6, ax = cx - wA, bx = cx;
      const arrow = (x, y, len, dir, colour, word) => [L(x, y, x + dir * len, y, colour, 6), s('polygon', { points: `${x + dir * (len + 12)},${y} ${x + dir * len},${y - 9} ${x + dir * len},${y + 9}`, fill: colour }), T(x + dir * (len / 2), y - 12, word, { z: 16, f: colour })];
      const kids = [R(0, floor, W, 74, '#efeaf8', { w: 0 }), L(0, floor, W, floor, INK, 4)];
      kids.push(R(ax, floor - hig, wA, hig, C.b, { r: 6, w: 3 }), T(ax + wA / 2, floor - hig / 2 + 6, 'A', { z: 20, f: '#fff' }));
      kids.push(R(bx, floor - hig, wB, hig, C.o, { r: 6, w: 3 }), T(bx + wB / 2, floor - hig / 2 + 6, 'B', { z: 20, f: '#fff' }));
      const len = 20 + v.F * 2.2;
      kids.push(...arrow(ax - 8, floor - hig / 2, len, -1, C.p, `${v.F} N`));
      kids.push(...arrow(bx + wB + 8, floor - hig / 2, len, 1, C.g, `${v.F} N`));
      kids.push(T(cx, 36, 'The push on A and the push on B are the same size and opposite.', { z: 15, w: 600, f: '#6b5a8a' }));
      kids.push(T(cx, 62, 'Each cart pushes the other: one force is the action, the other is the reaction.', { z: 16, w: 600, f: '#6b5a8a' }));
      kids.push(T(ax + wA / 2, floor + 30, `${v.mA} kg`, { z: 16 }));
      kids.push(T(bx + wB / 2, floor + 30, `${v.mB} kg`, { z: 16 }));
      kids.push(T(cx - 6, floor + 54, `a = ${num(aA, 2)} m/s²`, { z: 14, f: C.b, a: 'end' }));
      kids.push(T(cx + 6, floor + 54, `a = ${num(aB, 2)} m/s²`, { z: 14, f: C.o, a: 'start' }));
      const lighter = v.mA === v.mB ? null : v.mA < v.mB ? 'A' : 'B';
      const say = v.mA === v.mB
        ? `Both carts have the same mass, so the same ${v.F} N force gives each the same acceleration of ${num(aA, 2)} m/s²: they fly apart at the same rate, in opposite directions.`
        : `Each cart feels the same ${v.F} N, but cart ${lighter} is lighter, so it gets the bigger acceleration: ${num(lighter === 'A' ? aA : aB, 2)} m/s² against ${num(lighter === 'A' ? aB : aA, 2)} m/s². Equal forces do not mean equal accelerations.`;
      return { kids, say };
    },
  },
  sound: {
    subject: 'science', about: 'A speaker making a sound wave. More vibrations each second make a higher pitch, and a taller wave means a louder sound. For sound, pitch, loudness, frequency, amplitude, vibration, hearing.',
    sliders: [['freq', 'Vibrations each second (frequency)', 100, 800, 10, 300], ['amp', 'Height of the wave (loudness)', 1, 10, 1, 2]], animated: true,
    draw(v, p, t = 0) {
      // A speaker on the left, its wave travelling through the air to an ear on the right.
      // The cone pulses in time with the wave it launches: more vibrations each second pack
      // the crests closer together (higher pitch), a bigger swing makes the wave taller (louder).
      const cy = 164, x0 = 128, x1 = 514, phase = t * Math.min(v.freq, 800) * 1.1, cycles = v.freq / 45;
      const swing = Math.sin(phase), tall = v.amp >= 7, soft = v.amp <= 3;
      const waveY = (x) => cy - v.amp * 6.6 * Math.sin(((x - x0) / (x1 - x0)) * cycles * 2 * Math.PI + phase);
      const pts = [];
      for (let x = x0; x <= x1; x += 2) pts.push(`${x === x0 ? 'M' : 'L'} ${x} ${waveY(x).toFixed(1)}`);
      const kids = [
        s('defs', {}, [
          s('linearGradient', { id: 'sound-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#F6F1FF' }), s('stop', { offset: '100%', 'stop-color': '#E7DEF9' }),
          ]),
          s('linearGradient', { id: 'sound-wave', x1: '0', y1: '0', x2: '1', y2: '0' }, [
            s('stop', { offset: '0%', 'stop-color': '#8338ec' }), s('stop', { offset: '100%', 'stop-color': '#3a86ff' }),
          ]),
          s('radialGradient', { id: 'sound-cone', cx: '0.5', cy: '0.5', r: '0.5' }, [
            s('stop', { offset: '0%', 'stop-color': '#ffb703' }), s('stop', { offset: '70%', 'stop-color': '#ff7a59' }), s('stop', { offset: '100%', 'stop-color': '#e85d3d' }),
          ]),
        ]),
        R(0, 0, W, H, 'url(#sound-wall)', { w: 0 }),
        R(0, 240, W, 60, '#EFE6D8', { w: 0 }), L(0, 240, W, 240, '#D8C9AE', 3),
      ];
      // the wave itself: a soft filled ribbon under a bold line, from cone to ear
      kids.push(L(x0, cy, x1, cy, '#C9C4D6', 2, { 'stroke-dasharray': '7 7' }));
      kids.push(s('path', { d: `${pts.join(' ')} L ${x1} ${cy} L ${x0} ${cy} Z`, fill: '#8338ec', opacity: 0.13 }));
      kids.push(s('path', { d: pts.join(' '), fill: 'none', stroke: 'url(#sound-wave)', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: 0.22 }));
      kids.push(s('path', { d: pts.join(' '), fill: 'none', stroke: 'url(#sound-wave)', 'stroke-width': 4.5, 'stroke-linecap': 'round' }));
      // speaker cabinet on the floor, woofer cone pulsing with the wave
      const coneShift = swing * Math.min(3, v.amp * 0.4);
      kids.push(s('ellipse', { cx: 78, cy: 244, rx: 58, ry: 7, fill: '#2a1a4a', opacity: 0.16 }));
      kids.push(R(30, 92, 96, 148, '#3B2A63', { r: 12, w: 3 }), R(39, 101, 78, 130, '#4A367A', { r: 9, w: 0 }));
      for (const [sx, sy] of [[46, 108], [110, 108], [46, 224], [110, 224]]) kids.push(CIRC(sx, sy, 3.5, '#C9BEE8', { w: 0 }));
      kids.push(CIRC(78, 122, 17, '#2A1A4A', { w: 3 }), CIRC(78 + coneShift * 0.6, 122, 9 + swing * v.amp * 0.18, '#3a86ff', { w: 2 }), CIRC(78 + coneShift * 0.6, 122, 3.5, '#BDE0FE', { w: 0 }));
      kids.push(CIRC(78, cy + 22, 40, '#2A1A4A', { w: 3 }), CIRC(78 + coneShift, cy + 22, 31, 'url(#sound-cone)', { w: 2 }), CIRC(78 + coneShift, cy + 22, 13 + swing * v.amp * 0.35, '#FFD166', { w: 2 }));
      // vibration marks leaving the cabinet, wider and darker the louder it plays
      for (const dir of [1]) for (let k = 0; k < 2; k++) {
        const mx = 78 + dir * (56 + k * 11 + v.amp * 0.7);
        kids.push(s('path', { d: `M ${mx} ${cy - 26 - k * 12} Q ${mx + dir * 9} ${cy + 6} ${mx} ${cy + 38 + k * 12}`, fill: 'none', stroke: '#8338ec', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.25 + 0.07 * v.amp - k * 0.18 }));
      }
      // the ear the sound reaches, with two arriving arcs sized by loudness
      for (let k = 0; k < 2; k++) {
        const ax = 516 + k * 12;
        kids.push(s('path', { d: `M ${ax} ${cy - 20 - k * 10} Q ${ax + 11} ${cy} ${ax} ${cy + 20 + k * 10}`, fill: 'none', stroke: '#ff7a59', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: 0.3 + 0.07 * v.amp - k * 0.2 }));
      }
      kids.push(s('path', { d: 'M 556 110 C 582 110 594 134 590 160 C 587 182 576 194 572 208 C 568 225 550 230 542 217 C 535 206 541 193 537 175 C 532 151 535 110 556 110 Z', fill: '#F2C49B', stroke: INK, 'stroke-width': 3 }));
      kids.push(s('path', { d: 'M 558 130 C 572 134 577 150 568 164 C 561 175 550 176 547 167', fill: 'none', stroke: '#B5651D', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      kids.push(s('path', { d: 'M 552 158 C 560 160 562 170 556 177', fill: 'none', stroke: '#B5651D', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      kids.push(T(322, 36, v.freq >= 600 ? 'a high, shrill note' : v.freq <= 200 ? 'a low, deep note' : 'a middling note', { z: 22 }));
      kids.push(T(322, 64, `${v.freq} vibrations each second`, { z: 18, w: 600 }));
      kids.push(R(162, 254, 320, 34, '#FFFFFF', { r: 17, w: 2, s: '#C9BEE8' }));
      kids.push(T(322, 278, tall ? 'tall wave: loud sound' : soft ? 'short wave: soft sound' : 'medium wave: medium loudness', { z: 18, f: C.b, w: 700 }));
      kids.push(T(78, 278, 'speaker', { z: 18 }));
      kids.push(T(560, 278, 'ear', { z: 18 }));
      return { kids, say: `The speaker vibrates ${v.freq} times each second, which we hear as ${v.freq >= 600 ? 'a high pitch' : v.freq <= 200 ? 'a low pitch' : 'a middling pitch'}. ${tall ? 'The wave is tall, so the sound is loud.' : soft ? 'The wave is short, so the sound is soft.' : 'The wave is medium height, so the sound is medium loud.'} Bigger amplitude means more energy.` };
    },
  },
  soundtravel: {
    subject: 'science', about: 'A ringing bell sealed inside a glass jar, with a pump that can empty the air out. The bell keeps shaking, but once the air is gone no sound reaches the ear, because sound needs a material medium to travel through. For how sound travels, sound needs a medium, the bell jar and vacuum experiment, vibrations carried by air.',
    sliders: [['air', 'Air inside the jar (%)', 0, 100, 10, 60], ['hit', 'How hard the bell is struck', 10, 100, 10, 40]], animated: true,
    draw(v, p, t = 0) {
      const share = v.air / 100, heard = v.air > 0, loud = share * (v.hit / 100);
      const jx = 120, jy = 62, jw = 330, jh = 178, bx = jx + 74, by = jy + jh - 40;
      const jiggle = (v.hit / 100) * 2.4 * Math.sin(t * 26), kids = [R(0, 0, W, H, '#f4f7ff', { w: 0 })];
      kids.push(R(jx, jy, jw, jh, '#fbfdff', { w: 5, r: 18 }), T(jx + jw / 2, jy - 14, 'glass jar', { z: 16, f: '#6b5a8a' }));
      const bellX = bx + jiggle;
      kids.push(s('path', { d: `M ${bellX - 28} ${by} Q ${bellX - 26} ${by - 52} ${bellX} ${by - 58} Q ${bellX + 26} ${by - 52} ${bellX + 28} ${by} Z`, fill: C.y, stroke: INK, 'stroke-width': 3 }));
      kids.push(T(bellX, by - 72, 'bell', { z: 16, f: '#8a6a2a' }), L(bellX, by - 58, bellX, by - 72, INK, 4), CIRC(bellX, by - 76, 6, 'none', { w: 3 }), CIRC(bellX, by + 7, 7, INK));
      if (heard) for (let k = 0; k < 3; k++) {
        const rr = 34 + k * 22 + 6 * Math.sin(t * 5 - k);
        kids.push(CIRC(bellX, by - 30, rr, 'none', { s: C.o, w: 3, x: { opacity: 0.15 + 0.7 * loud } }));
      }
      const cols = 9, rows = 5, px0 = bx + 92, py0 = jy + 32, dxp = 17.6, dyp = 29, shown = Math.round(cols * rows * share);
      for (let i = 0; i < shown; i++) {
        const col = i % cols, row = Math.floor(i / cols), ph = i * 0.9;
        const x = px0 + col * dxp + Math.sin(t * 10 + ph) * (1 + 6 * loud), y = py0 + row * dyp;
        kids.push(CIRC(x, y, 4, C.b, { w: 1, x: { opacity: 0.4 + 0.6 * share } }));
      }
      const ex = 536, ey = 170;
      kids.push(s('path', { d: `M ${ex - 18} ${ey - 26} Q ${ex - 34} ${ey} ${ex - 18} ${ey + 26}`, fill: 'none', stroke: INK, 'stroke-width': 5 }));
      kids.push(s('path', { d: `M ${ex - 10} ${ey - 16} Q ${ex - 20} ${ey} ${ex - 10} ${ey + 16}`, fill: 'none', stroke: C.p, 'stroke-width': 4 }));
      kids.push(T(ex - 4, ey + 48, 'ear', { z: 16, f: '#6b5a8a' }));
      if (heard) for (let k = 0; k < 2; k++) {
        const wx = 466 + k * 16;
        kids.push(s('path', { d: `M ${wx} ${ey - 18} Q ${wx + 10} ${ey} ${wx} ${ey + 18}`, fill: 'none', stroke: C.o, 'stroke-width': 3, opacity: 0.2 + 0.7 * loud }));
      }
      kids.push(L(jx + 32, jy + jh, jx + 32, jy + jh + 16, INK, 4), R(jx + 8, jy + jh + 16, 80, 24, '#e6e0f2', { w: 3, r: 6 }), T(jx + 48, jy + jh + 34, 'pump', { z: 16 }));
      kids.push(T(300, 30, v.air === 0 ? 'vacuum: the bell shakes, but no sound can travel' : `air inside the jar: ${v.air}%`, { z: 18, f: v.air === 0 ? '#c2510e' : '#058a68', w: 700 }));
      const note = loud >= 0.55 ? 'a loud sound' : loud >= 0.2 ? 'a soft sound' : 'a faint sound';
      const say = v.air === 0
        ? 'The pump has taken all the air out. The bell still shakes, but there is nothing to carry the vibrations to your ear, so you hear nothing at all. Sound needs a medium to travel through.'
        : `With ${v.air}% air in the jar, the bell's shaking is passed from one air particle to the next until it reaches your ear, so you hear ${note}.`;
      return { kids, say };
    },
  },
  lens: {
    subject: 'science', about: 'A convex lens with an object in front of it. Parallel rays bend through the focal point, and the object distance sets whether the image is real and inverted or virtual, upright and magnified. For lenses, convex lens, converging lens, principal focus, focal length, real and virtual images, magnifying glass, the power of a lens.',
    sliders: [['u', 'Distance of the object (centimetres)', 6, 60, 1, 30], ['f', 'Focal length of the lens (centimetres)', 5, 20, 1, 10]],
    draw(v) {
      // An optical bench: a lit candle on a stand, the lens in its holder, and a screen where the
      // real image lands. The flame tip is the object point the two construction rays start from.
      const axis = 150, lensX = 300, scale = 4, objectH = 9.5, benchY = 244;
      const objX = lensX - v.u * scale, objY = axis - objectH * scale;
      const farF = lensX + v.f * scale, nearF = lensX - v.f * scale;
      const denom = v.u - v.f, parallel = Math.abs(denom) < 1e-9;
      let img = 0, imgX = null, imgY = null, real = false, note = '';
      if (!parallel) {
        img = (v.u * v.f) / denom;   // positive on the far side of the lens
        real = img > 0;
        imgX = lensX + img * scale;
        imgY = axis + ((objectH * img) / v.u) * scale;   // real images sit below the axis
        const ratio = Math.abs(img / v.u);
        note = real
          ? `The image is real, inverted and ${ratio > 1.05 ? 'bigger' : ratio < 0.95 ? 'smaller' : 'the same size'}.`
          : `The image is virtual, upright and ${ratio > 1.05 ? 'bigger' : ratio < 0.95 ? 'smaller' : 'the same size'}, on the same side as the object.`;
      }
      // An image further away or taller than the bench is not drawn shrunk to fit: the rays still
      // head for where it really is, and the read-out gives its distance.
      const shown = !parallel && imgX > 34 && imgX < 566 && imgY >= 54 && imgY <= 238;
      const kids = [
        s('defs', {}, [
          s('linearGradient', { id: 'lens-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#F3EEFF' }), s('stop', { offset: '100%', 'stop-color': '#E4DAF7' }),
          ]),
          s('radialGradient', { id: 'lens-glow', gradientUnits: 'userSpaceOnUse', cx: objX, cy: objY, r: '105' }, [
            s('stop', { offset: '0%', 'stop-color': '#FFD98A', 'stop-opacity': '0.55' }), s('stop', { offset: '100%', 'stop-color': '#FFD98A', 'stop-opacity': '0' }),
          ]),
          s('linearGradient', { id: 'lens-glass', x1: '0', y1: '0', x2: '1', y2: '0' }, [
            s('stop', { offset: '0%', 'stop-color': '#8FC7F2' }), s('stop', { offset: '45%', 'stop-color': '#D9F0FF' }), s('stop', { offset: '100%', 'stop-color': '#7FB8EA' }),
          ]),
          s('clipPath', { id: 'lens-clip' }, [R(0, 44, W, benchY - 44, '#000', { w: 0 })]),
        ]),
        R(0, 0, W, H, 'url(#lens-wall)', { w: 0 }),
        s('circle', { cx: objX, cy: objY, r: 105, fill: 'url(#lens-glow)' }),
      ];
      // ---- the bench, with a ruler along its top edge (a tick every 5 cm at this scale)
      kids.push(R(0, benchY, W, 10, '#C08552', { w: 0 }), R(0, benchY + 10, W, H - benchY - 10, '#96633A', { w: 0 }));
      kids.push(L(0, benchY, W, benchY, '#7A4E2A', 2.5));
      for (let x = 60; x <= 540; x += 20) kids.push(L(x, benchY + 2, x, benchY + (x % 100 === 0 ? 9 : 6), 'rgba(255,243,220,0.6)', 2));
      kids.push(L(18, axis, 582, axis, '#A99BC9', 2.5, { 'stroke-dasharray': '10 8' }));
      const stand = (x, topY, half) => [
        s('ellipse', { cx: x, cy: benchY - 2, rx: half + 6, ry: 4, fill: 'rgba(70,45,20,0.25)' }),
        R(x - 3.5, topY, 7, benchY - 6 - topY, '#5B4A72', { w: 0, r: 3 }),
        R(x - half, benchY - 8, half * 2, 8, '#5B4A72', { w: 0, r: 4 }),
      ];
      // ---- the screen a real image lands on, behind the rays so they can be seen meeting on it
      if (real && shown) {
        kids.push(...stand(imgX, 236, 24));
        kids.push(R(imgX - 28, 58, 56, 182, '#FFFDF6', { w: 3, s: '#8D7FB8', r: 6 }));
        kids.push(R(imgX - 21, 65, 42, 168, '#F6F1E4', { w: 1.6, s: '#DCD2BC', r: 4 }));
      }
      // ---- the two construction rays, with arrowheads so the direction of travel reads
      const ray = (pts, colour, dash) => {
        const out = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
          if (!dash) out.push(L(x1, y1, x2, y2, colour, 8, { opacity: 0.22 }));
          out.push(L(x1, y1, x2, y2, colour, 3.6, dash ? { 'stroke-dasharray': '8 7' } : {}));
          const len = Math.hypot(x2 - x1, y2 - y1);
          if (!dash && len > 64) {
            const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55, a = Math.atan2(y2 - y1, x2 - x1);
            const p = (d, w) => `${(mx + Math.cos(a) * d - Math.sin(a) * w).toFixed(1)},${(my + Math.sin(a) * d + Math.cos(a) * w).toFixed(1)}`;
            out.push(s('polygon', { points: `${p(9, 0)} ${p(-7, 6)} ${p(-7, -6)}`, fill: colour }));
          }
        }
        return out;
      };
      const toEdge = (x, y, dx, dy) => {
        let t = 1e9;
        if (dx > 0) t = Math.min(t, (588 - x) / dx); else if (dx < 0) t = Math.min(t, (12 - x) / dx);
        if (dy > 0) t = Math.min(t, (benchY - 6 - y) / dy); else if (dy < 0) t = Math.min(t, (48 - y) / dy);
        return [x + dx * t, y + dy * t];
      };
      const rays = [];
      const slopeP = (axis - objY) / (farF - lensX);   // the parallel ray leaves through F'
      const endP = real && shown ? [imgX, imgY] : toEdge(lensX, objY, 1, slopeP);
      rays.push(...ray([[objX, objY], [lensX, objY], endP], '#E86A33'));
      const endC = shown && real ? [imgX, imgY] : toEdge(lensX, axis, lensX - objX, axis - objY);
      rays.push(...ray([[objX, objY], [lensX, axis], endC], '#2F6FD0'));
      if (!real && !parallel) {
        const tip = shown ? [imgX, imgY] : toEdge(lensX, objY, imgX - lensX, imgY - objY);
        rays.push(...ray([[lensX, objY], tip], '#E86A33', true));
        rays.push(...ray([[lensX, axis], shown ? [imgX, imgY] : toEdge(lensX, axis, imgX - lensX, imgY - axis)], '#2F6FD0', true));
      }
      kids.push(s('g', { 'clip-path': 'url(#lens-clip)' }, rays));
      // ---- a candle whose flame tip is the object (or image) point, base on the axis
      const candle = (x, tipY, o = {}) => {
        const dir = tipY < axis ? -1 : 1, h = Math.abs(tipY - axis);
        const fh = Math.min(19, h * 0.45), waxH = h - fh, waxW = Math.max(o.wide ? 14 : 9, Math.min(17, h * 0.52));
        const waxY = dir < 0 ? axis - waxH : axis, flameBase = axis + dir * waxH;
        const out = [];
        if (o.glow) out.push(s('circle', { cx: x, cy: tipY - dir * fh * 0.4, r: Math.max(21, fh * 1.6), fill: 'rgba(255,201,77,0.32)' }));
        out.push(R(x - waxW / 2, waxY, waxW, waxH, o.wax || '#FFF7E8', { w: 2.4, s: o.edge || INK, r: 3, x: o.dash ? { 'stroke-dasharray': '6 5' } : {} }));
        for (const t of [0.34, 0.67]) out.push(L(x - waxW / 2 + 1.5, waxY + waxH * t, x + waxW / 2 - 1.5, waxY + waxH * t, o.band || '#D98A4A', 2.2, o.dash ? { 'stroke-dasharray': '5 4' } : {}));
        out.push(L(x, flameBase, x, flameBase + dir * Math.min(6, fh * 0.4), '#4A3626', 2.4));
        const flame = (w, hh, fill) => s('path', {
          d: `M ${x} ${tipY} C ${x + w} ${tipY - dir * hh * 0.45}, ${x + w * 0.72} ${flameBase + dir * 1}, ${x} ${flameBase + dir * 1} C ${x - w * 0.72} ${flameBase + dir * 1}, ${x - w} ${tipY - dir * hh * 0.45}, ${x} ${tipY} Z`,
          fill, stroke: o.dash ? '#2F6FD0' : 'none', 'stroke-width': 1.8, ...(o.dash ? { 'stroke-dasharray': '5 4' } : {}),
        });
        out.push(flame(waxW * 0.52, fh, o.flame || '#F09046'), flame(waxW * 0.3, fh * 0.62, o.core || '#FFC94D'));
        return out;
      };
      if (!real && shown) kids.push(...candle(imgX, imgY, { wax: 'rgba(190,220,250,0.55)', edge: '#2F6FD0', band: '#2F6FD0', flame: 'rgba(140,190,245,0.75)', core: 'rgba(210,235,255,0.9)', dash: true }));
      kids.push(...stand(objX, axis + 6, 20));
      kids.push(s('ellipse', { cx: objX, cy: axis + 4, rx: 17, ry: 4.5, fill: '#8D7FB8', stroke: INK, 'stroke-width': 1.8 }));
      kids.push(...candle(objX, objY, { glow: true }));
      if (real && shown) kids.push(...candle(imgX, imgY, { wax: '#FFE9D2', glow: true, wide: true }));
      // ---- the lens itself, drawn over the rays so the bend shows through the glass
      kids.push(...stand(lensX, 226, 26));
      kids.push(s('path', { d: `M ${lensX} 70 C ${lensX + 24} 108, ${lensX + 24} 192, ${lensX} 230 C ${lensX - 24} 192, ${lensX - 24} 108, ${lensX} 70 Z`, fill: 'url(#lens-glass)', stroke: INK, 'stroke-width': 4, opacity: 0.88 }));
      kids.push(s('path', { d: `M ${lensX - 9} 92 C ${lensX - 15} 122, ${lensX - 15} 160, ${lensX - 8} 196`, fill: 'none', stroke: 'rgba(255,255,255,0.85)', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      const label = (x, y, text, colour, anchor = 'middle') => s('text', {
        x, y, 'text-anchor': anchor, 'font-size': 18, 'font-weight': 700, fill: colour,
        'font-family': 'sans-serif', stroke: '#F1EAFF', 'stroke-width': 4, 'paint-order': 'stroke',
      }, text);
      for (const [fx, name] of [[nearF, 'F'], [farF, "F'"]]) {
        kids.push(CIRC(fx, axis, 5.5, '#06A77D', { w: 2, s: '#FFFFFF' }));
        // when the candle stands on F its post would swallow the label, so step it aside
        kids.push(label(Math.abs(fx - objX) < 18 ? fx - 17 : fx, axis + 31, name, '#04775B'));
      }
      kids.push(label(lensX, 60, 'lens', '#5B4A8A'));
      if (objX > 235) kids.push(label(objX - 16, objY - 12, 'object', '#6D28C9', 'end'));
      else kids.push(label(Math.max(50, objX), objY - 14, 'object', '#6D28C9'));
      if (shown) {
        if (real) kids.push(imgX < 496
          ? label(imgX + 38, Math.min(236, imgY + 7), 'image', '#B84A12', 'start')
          : label(imgX - 38, Math.min(236, imgY + 7), 'image', '#B84A12', 'end'));
        else kids.push(imgX > 96
          ? label(imgX - 16, Math.max(58, imgY + 7), 'image', '#1D5FBF', 'end')
          : label(imgX + 16, Math.max(58, imgY + 7), 'image', '#1D5FBF', 'start'));
      }
      // ---- read-outs on their own panels, clear of the drawing
      const panel = (y, text, colour) => {
        const w = Math.min(560, text.length * 9.9 + 42);
        return [R(300 - w / 2, y, w, 34, 'rgba(255,253,246,0.95)', { w: 2, s: '#CFC2EA', r: 17 }),
          T(300, y + 24, text, { z: 18, f: colour })];
      };
      kids.push(...panel(8, `Object ${v.u} cm from the lens · focal length ${v.f} cm`, INK));
      kids.push(...panel(258, parallel ? 'The rays leave parallel, so no image forms.'
        : real ? `Image ${num(img, 1)} cm on the far side: real, inverted`
          : `Image ${num(-img, 1)} cm on the near side: virtual, upright`, parallel ? INK : real ? '#B84A12' : '#1D5FBF'));
      return { kids, say: parallel
        ? `The object sits exactly at the focal point, so the rays leave the lens parallel and never meet: no image forms.`
        : `The object is ${v.u} cm from a convex lens of focal length ${v.f} cm. ${note}${real ? ' A screen on the far side would show it.' : ' You see it by looking through the lens, the way a magnifying glass works.'}` };
    },
  },
  mirror: {
    subject: 'science', about: 'A concave or convex spherical mirror with an object in front of it. Parallel rays reflect through the focus or seem to come from it, and the object distance sets whether the image is real and inverted or virtual and upright. For spherical mirrors, concave mirror, convex mirror, curved mirrors, centre of curvature, focal length, mirror formula, sign convention, real and virtual images.',
    params: { kind: 'concave' },
    sliders: [['u', 'Distance of the object (centimetres)', 6, 60, 1, 30], ['f', 'Focal length of the mirror (centimetres)', 5, 20, 1, 10]],
    draw(v, p = {}) {
      const convex = p.kind === 'convex', axis = 150, mx = 380, scale = 5, objH = 5;
      const fMag = Math.max(5, Math.min(20, v.f)), f = convex ? -fMag : fMag, denom = v.u - f;
      const vi = Math.abs(denom) < 1e-9 ? null : (v.u * f) / denom;   // positive means in front of the mirror
      const objX = mx - v.u * scale, objY = axis - objH * scale;
      const kids = [R(0, 0, W, H, convex ? '#eef7ff' : '#f7f3ff', { w: 0 }), L(20, axis, 580, axis, '#b8aed0', 3, { 'stroke-dasharray': '10 8' })];
      const rBig = 2 * fMag * scale, cX = mx + (convex ? rBig : -rBig);
      kids.push(s('path', { d: convex ? arc(cX, axis, rBig, 125, 235) : arc(cX, axis, rBig, -55, 55), fill: 'none', stroke: INK, 'stroke-width': 6 }));
      kids.push(T(mx + 10, axis - 96, convex ? 'convex mirror' : 'concave mirror', { z: 16, a: 'start', f: '#6b5a8a' }));
      const fX = mx - f * scale, cMark = mx - 2 * f * scale;
      kids.push(CIRC(fX, axis, 5, C.g), T(fX + 12, axis + 26, 'F', { z: 16, a: 'start', f: C.g }));
      kids.push(CIRC(cMark, axis, 4, C.b), T(cMark, axis + 42, 'C', { z: 16, f: C.b }));
      kids.push(L(objX, axis, objX, objY, C.p, 5), s('polygon', { points: `${objX},${objY - 12} ${objX - 7},${objY + 2} ${objX + 7},${objY + 2}`, fill: C.p }), T(objX, objY - 22, 'object', { z: 16, f: C.p }));
      // Two rays: one parallel to the axis (reflects through F, or away from F for a convex mirror) and one to the pole (reflects back at the same angle). Their meeting point is the image.
      const px = mx, py = axis, dx = mx - objX, dy = axis - objY;
      const rayTo = (x0, y0, ux, uy, xEnd, solid) => {
        if (Math.abs(ux) < 1e-6) return;
        const tt = (xEnd - x0) / ux;
        kids.push(L(x0, y0, xEnd, y0 + uy * tt, solid ? C.o : C.b, 3, solid ? {} : { 'stroke-dasharray': '7 6' }));
      };
      const ax0 = convex ? mx - fX : fX - mx, ay0 = convex ? objY - axis : axis - objY;
      rayTo(px, objY, ax0, ay0, 20, true);
      if (!(vi > 0)) rayTo(px, objY, -ax0, -ay0, 580, false);
      rayTo(px, py, -dx, dy, 20, true);
      if (!(vi > 0)) rayTo(px, py, dx, -dy, 580, false);
      let real = false;
      if (vi !== null) {
        real = vi > 0;
        const imgX = mx - vi * scale, m = -vi / v.u, imgY = axis - m * objH * scale, ratio = Math.abs(m);
        if (imgX > 8 && imgX < 592) {
          kids.push(L(imgX, axis, imgX, imgY, real ? C.o : C.b, 5, real ? {} : { 'stroke-dasharray': '8 6' }));
          kids.push(s('polygon', { points: `${imgX},${imgY} ${imgX - 7},${imgY + (real ? -12 : 12)} ${imgX + 7},${imgY + (real ? -12 : 12)}`, fill: real ? C.o : C.b }));
          kids.push(T(Math.max(24, Math.min(576, imgX)), axis - 30, 'image', { z: 16, f: real ? C.o : C.b }));
        }
        kids.push(T(300, 24, `Object ${v.u} cm from the mirror; focal length ${fMag} cm`, { z: 15, w: 600 }));
        kids.push(T(300, 292, real ? `Image ${num(vi, 1)} cm in front: real and inverted.` : `Image ${num(-vi, 1)} cm behind: virtual and upright.`, { z: 15, w: 600, f: real ? C.o : C.b }));
        const note = real
          ? `The image is real, inverted and ${ratio > 1.05 ? 'bigger' : ratio < 0.95 ? 'smaller' : 'the same size'} than the object, ${num(vi, 1)} cm in front of the mirror.`
          : `The image is virtual, upright and ${ratio > 1.05 ? 'bigger' : ratio < 0.95 ? 'smaller' : 'the same size'} than the object, ${num(-vi, 1)} cm behind the mirror.`;
        return { kids, say: `The object is ${v.u} cm in front of a ${convex ? 'convex' : 'concave'} mirror of focal length ${fMag} cm. ${note}${real ? ' A screen in front of the mirror would show it.' : ' No screen can catch it: you see it by looking into the mirror.'}` };
      }
      kids.push(T(300, 24, `Object ${v.u} cm from the mirror; focal length ${fMag} cm`, { z: 15, w: 600 }));
      kids.push(T(300, 292, 'The rays reflect parallel, so no image forms.', { z: 15, w: 600, f: C.b }));
      return { kids, say: `The object sits exactly at the focus of the ${convex ? 'convex' : 'concave'} mirror, so the reflected rays run parallel and never meet: no image forms.` };
    },
  },
  atom: {
    steppers: true,
    subject: 'science', about: 'Build an atom from its protons, neutrons and electrons. The number of protons sets which element it is (the atomic number), neutrons added to protons give the mass number, extra or missing electrons make an ion, and the electrons fill shells around the nucleus in the 2, 8, 8, 2 pattern. For atoms, atomic number, mass number, isotopes, ions, valency, electron shells, the Bohr model, Rutherford and gold foil.',
    sliders: [['p', 'Protons in the nucleus', 1, 20, 1, 1], ['n', 'Neutrons in the nucleus', 0, 25, 1, 0], ['e', 'Electrons around it', 0, 20, 1, 1]],
    draw(v) {
      const SYM = ['', 'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca'];
      const NAMES = ['', 'hydrogen', 'helium', 'lithium', 'beryllium', 'boron', 'carbon', 'nitrogen', 'oxygen', 'fluorine', 'neon', 'sodium', 'magnesium', 'aluminium', 'silicon', 'phosphorus', 'sulphur', 'chlorine', 'argon', 'potassium', 'calcium'];
      const cx = 180, cy = 150, kids = [];
      const prot = Math.max(1, Math.min(20, v.p)), neut = Math.max(0, Math.min(25, v.n)), elec = Math.max(0, Math.min(20, v.e));
      const sym = SYM[prot], name = NAMES[prot], mass = prot + neut, charge = prot - elec;
      // electrons fill the shells in the order a child meets them: 2, 8, 8, then 2
      const caps = [2, 8, 8, 2], shells = [];
      let left = elec;
      for (const cap of caps) { if (left <= 0) break; const take = Math.min(left, cap); shells.push(take); left -= take; }
      const radii = [46, 76, 106, 134];
      for (let i = 0; i < shells.length; i++) kids.push(CIRC(cx, cy, radii[i], 'none', { s: '#cfc6e6', w: 2, x: { 'stroke-dasharray': '5 6' } }));
      // the nucleus: each proton and neutron a small ball, packed into a round cluster
      const total = prot + neut;
      for (let i = 0; i < total; i++) {
        const a = i * 2.399963, rr = 3.1 * Math.sqrt(i + 0.4);
        kids.push(CIRC(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 5, i < prot ? C.o : '#9aa5b1', { s: INK, w: 1 }));
      }
      // electrons on their shells, spaced evenly so none sit on top of another
      let seen = 0;
      shells.forEach((count, sh) => {
        for (let k = 0; k < count; k++) {
          const a = -Math.PI / 2 + (2 * Math.PI * k) / count + sh * 0.35;
          kids.push(CIRC(cx + radii[sh] * Math.cos(a), cy + radii[sh] * Math.sin(a), 5, C.b, { s: INK, w: 1 }));
          seen++;
        }
      });
      // a small key for the three particles
      kids.push(CIRC(360, 274, 6, C.o, { s: INK, w: 1 }), T(372, 279, 'proton', { a: 'start', z: 15, w: 600 }), CIRC(438, 274, 6, '#9aa5b1', { s: INK, w: 1 }), T(450, 279, 'neutron', { a: 'start', z: 15, w: 600 }), CIRC(516, 274, 6, C.b, { s: INK, w: 1 }), T(528, 279, 'electron', { a: 'start', z: 15, w: 600 }));
      const outer = shells[shells.length - 1] || 0;
      const noble = elec === 2 || elec === 10 || elec === 18;
      const val = elec === 0 || noble ? 0 : outer <= 4 ? outer : 8 - outer;
      const chargeText = charge === 0 ? '0, a neutral atom' : charge > 0 ? `+${charge} ion` : `−${-charge} ion`;
      kids.push(T(340, 36, `${name} (${sym})`, { a: 'start', z: 24, f: '#2a1a4a' }));
      kids.push(T(340, 68, `Protons, the atomic number Z = ${prot}`, { a: 'start', z: 15, w: 600 }));
      kids.push(T(340, 92, `Neutrons = ${neut}`, { a: 'start', z: 15, w: 600 }));
      kids.push(T(340, 116, `Mass number A = ${prot} + ${neut} = ${mass}`, { a: 'start', z: 15, w: 600 }));
      kids.push(T(340, 140, `Electrons = ${elec}`, { a: 'start', z: 15, w: 600 }));
      kids.push(T(340, 164, `Shells: ${shells.length ? shells.join(', ') : 'none'}`, { a: 'start', z: 15, w: 600, f: '#1f63d9' }));
      kids.push(T(340, 188, `Outer shell: ${outer} electron${outer === 1 ? '' : 's'}, valency ${val}`, { a: 'start', z: 15, w: 600 }));
      kids.push(T(340, 212, `Charge: ${chargeText}`, { a: 'start', z: 15, w: 600, f: charge === 0 ? '#058a68' : C.p }));
      const say = `${sym ? `This is ${name}. ` : ''}${prot} proton${prot === 1 ? ' makes' : 's make'} it ${name} and set${prot === 1 ? 's' : ''} its atomic number to ${prot}. ${neut === 0 ? 'With no neutrons' : `With ${neut} neutron${neut === 1 ? '' : 's'}`} the mass number is ${mass}. ${elec === 0 ? 'It has no electrons, so there are no filled shells' : `${elec} electron${elec === 1 ? ' fills' : 's fill'} the shells as ${shells.join('-')}, so the outer shell holds ${outer}`}. ${charge === 0 ? 'It is neutral because the protons and electrons balance.' : charge > 0 ? `It is a positive ion: ${charge} more proton${charge === 1 ? '' : 's'} than electrons.` : `It is a negative ion: ${-charge} more electron${-charge === 1 ? '' : 's'} than protons.`}`;
      return { kids, say };
    },
  },
  foodchain: {
    subject: 'science', about: 'A food chain built one living thing at a time, from the Sun and grass at the first trophic level up to a snake. It shows who eats whom, the trophic level of each living thing, that energy flows one way, and that less energy is left at each step. For food chains, food webs, trophic levels, producers, herbivores, consumers, energy flow, and the web of life.',
    sliders: [['links', 'Living things in the chain', 2, 4, 1, 3], ['sun', 'Sunlight falling on the grass (units)', 100, 1000, 100, 500]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ links: { 2: 'grass and one animal', 3: 'grass and two animals', 4: 'grass and three animals' } })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const cards = [
        { name: 'grass', role: 'producer', level: 'trophic level 1', fill: C.g },
        { name: 'grasshopper', role: 'herbivore', level: 'trophic level 2', fill: '#7bbf4a' },
        { name: 'frog', role: 'small carnivore', level: 'trophic level 3', fill: '#2f9e6e' },
        { name: 'snake', role: 'larger carnivore', level: 'trophic level 4', fill: C.p },
      ];
      const shown = Math.max(2, Math.min(4, v.links)), cardTop = 142, cardH = 70, midY = cardTop + cardH / 2;
      const gap = shown > 1 ? (552 - 130) / (shown - 1) : 0;
      const kids = [R(0, 0, W, H, '#f3fbf4', { w: 0 })];
      // the Sun: green plants capture about 1 part in 100 of its energy
      kids.push(CIRC(64, 62, 22, C.y, { w: 3 }));
      for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; kids.push(L(64 + 28 * Math.cos(a), 62 + 28 * Math.sin(a), 64 + 36 * Math.cos(a), 62 + 36 * Math.sin(a), '#d99a00', 3)); }
      kids.push(T(64, 108, 'Sun', { z: 16, f: '#8a6a2a' }));
      const grassX = 130;
      kids.push(s('path', { d: `M 86 82 Q 100 118 ${grassX - 34} ${cardTop - 4}`, fill: 'none', stroke: '#d99a00', 'stroke-width': 3, 'stroke-dasharray': '7 5' }));
      kids.push(s('polygon', { points: `${grassX - 34},${cardTop - 4} ${grassX - 46},${cardTop - 12} ${grassX - 40},${cardTop + 4}`, fill: '#d99a00' }));
      const heights = [1, 0.55, 0.34, 0.21], baseH = 18 + 42 * (v.sun / 1000);
      for (let i = 0; i < shown; i++) {
        const part = cards[i], cx2 = 130 + gap * i, cy2 = midY;
        // the last card sits near the right edge, so its three lines end at the card instead of running past it
        const lastAnchor = i === shown - 1 ? 'end' : undefined, lx = i === shown - 1 ? cx2 + 28 : cx2;
        const h = baseH * heights[i];
        kids.push(R(cx2 - 7, cardTop - 14 - h, 14, h, part.fill, { w: 2, x: { opacity: 0.85 } }));
        kids.push(T(cx2, cardTop - 20 - h, i === 0 ? '1 of 100' : 'less', { z: 15, f: '#5b4a7a', w: 600 }));
        kids.push(R(cx2 - 42, cardTop, 84, cardH, '#fff', { r: 10, w: 2, s: '#7a6b9a' }));
        if (i === 0) {
          for (let b = -1; b <= 1; b++) kids.push(s('path', { d: `M ${cx2 + b * 9} ${cy2 + 22} Q ${cx2 + b * 16} ${cy2 + 2} ${cx2 + b * 20} ${cy2 - 14}`, fill: 'none', stroke: C.g, 'stroke-width': 4, 'stroke-linecap': 'round' }));
          kids.push(L(cx2 - 20, cy2 + 24, cx2 + 20, cy2 + 24, '#6b4a23', 4));
        } else if (i === 1) {
          kids.push(s('ellipse', { cx: cx2 + 2, cy: cy2 + 2, rx: 16, ry: 8, fill: part.fill, stroke: INK, 'stroke-width': 2 }));
          kids.push(CIRC(cx2 - 15, cy2 - 2, 6, part.fill, { w: 2 }), L(cx2 - 13, cy2 + 8, cx2 - 20, cy2 + 18, INK, 2), L(cx2 + 8, cy2 + 9, cx2 + 16, cy2 + 18, INK, 2), L(cx2 - 14, cy2 - 7, cx2 - 22, cy2 - 16, INK, 2), L(cx2 - 17, cy2 - 6, cx2 - 26, cy2 - 12, INK, 2));
        } else if (i === 2) {
          kids.push(s('ellipse', { cx: cx2, cy: cy2 + 4, rx: 18, ry: 12, fill: part.fill, stroke: INK, 'stroke-width': 2 }));
          kids.push(CIRC(cx2 - 9, cy2 - 10, 6, '#fff', { w: 2 }), CIRC(cx2 + 9, cy2 - 10, 6, '#fff', { w: 2 }), CIRC(cx2 - 9, cy2 - 10, 3, INK, { w: 0 }), CIRC(cx2 + 9, cy2 - 10, 3, INK, { w: 0 }));
          kids.push(s('path', { d: `M ${cx2 - 12} ${cy2 + 8} Q ${cx2} ${cy2 + 15} ${cx2 + 12} ${cy2 + 8}`, fill: 'none', stroke: INK, 'stroke-width': 2 }));
        } else {
          kids.push(s('path', { d: `M ${cx2 - 22} ${cy2 + 12} Q ${cx2 - 12} ${cy2 - 12} ${cx2} ${cy2 + 6} Q ${cx2 + 12} ${cy2 + 20} ${cx2 + 20} ${cy2 - 4}`, fill: 'none', stroke: part.fill, 'stroke-width': 7, 'stroke-linecap': 'round' }));
          kids.push(CIRC(cx2 + 22, cy2 - 6, 7, part.fill, { w: 2 }));
        }
        kids.push(T(lx, cardTop + cardH + 20, part.name, { z: 15, a: lastAnchor }));
        kids.push(T(lx, cardTop + cardH + 38, part.role, { z: 15, w: 600, f: '#5b4a7a', a: lastAnchor }));
        kids.push(T(lx, cardTop + cardH + 56, part.level, { z: 14, w: 600, f: '#8338ec', a: lastAnchor }));
        if (i < shown - 1) {
          const x1 = cx2 + 42, x2 = 130 + gap * (i + 1) - 42, y0 = midY;
          kids.push(L(x1 + 2, y0, x2 - 8, y0, C.o, 4));
          kids.push(s('polygon', { points: `${x2 - 2},${y0} ${x2 - 12},${y0 - 7} ${x2 - 12},${y0 + 7}`, fill: C.o }));
        }
      }
      kids.push(T(300, 24, `a food chain with ${shown} living thing${shown === 1 ? '' : 's'}`, { z: 16, f: '#2a1a4a' }));
      kids.push(T(400, 46, 'energy flows this way', { z: 15, f: C.o, w: 600 }));
      const food = Math.round(v.sun / 100 * 10) / 10;
      // Two sentences: the drawing already names each trophic level, and the lecture version of this readout was
      // what pushed Next off a phone screen.
      const say = `The grass keeps about 1 part in every 100 of the sunlight: about ${food} unit${food === 1 ? '' : 's'} from ${v.sun}. Energy flows one way only and less is left at each step, so the top trophic level gets the least.`;
      return { kids, say };
    },
  },
  market: {
    subject: 'social', about: 'A market where buyers and sellers meet: the demand and supply curves cross at the equilibrium price. Move the price to make a shortage or a surplus, and add buyers to shift demand. For the law of demand, the law of supply, market equilibrium, excess demand and excess supply.',
    sliders: [['price', 'Price (₹ per kg)', 40, 160, 5, 85], ['buyers', 'Extra buyers (demand)', 0, 6, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'buyers' ? (v.buyers === 0 ? 'no extra buyers' : `${v.buyers} extra buyers`) : `₹${v.price} a kg`),
    draw(v) {
      const pr = v.price, extra = v.buyers, left = 74, right = 560, top = 34, base = 250;
      const xOf = (q) => left + (q / 30) * (right - left);
      const yOf = (p) => base - (p / 170) * (base - top);
      const want = 22 + extra - 0.1 * pr, bring = 2 + 0.1 * pr;
      const eqP = 100 + 5 * extra, eqQ = 12 + 0.5 * extra;
      const parts = [R(left, top, right - left, base - top, '#fffdf7', { w: 2, s: '#c9bfe0' })];
      for (let p = 0; p <= 150; p += 50) { parts.push(L(left - 7, yOf(p), left, yOf(p), INK, 2)); parts.push(T(left - 13, yOf(p) + 6, String(p), { z: 15, w: 600, f: '#6b5a8a', a: 'end' })); }
      for (let q = 0; q <= 30; q += 10) { parts.push(L(xOf(q), base, xOf(q), base + 7, INK, 2)); parts.push(T(xOf(q), base + 23, String(q), { z: 15, w: 600, f: '#6b5a8a' })); }
      parts.push(L(left, base, right, base, INK, 3), L(left, top, left, base, INK, 3));
      parts.push(T(left + 6, top - 12, 'Price (₹ per kg)', { z: 15, w: 600, f: '#6b5a8a', a: 'start' }), T(right - 4, base + 42, 'Quantity (kg)', { z: 15, w: 600, f: '#6b5a8a', a: 'end' }));
      const curve = (qty, col, word) => {
        const pts = []; for (let p = 0; p <= 170; p += 5) pts.push(`${xOf(qty(p))},${yOf(p)}`);
        return [s('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round' }), T(xOf(qty(150)) + 30, yOf(150) + (word === 'demand' ? 24 : -14), word, { z: 16, f: col, w: 600 })];
      };
      parts.push(...curve((p) => 22 + extra - 0.1 * p, C.b, 'demand'), ...curve((p) => 2 + 0.1 * p, C.o, 'supply'));
      parts.push(L(left, yOf(pr), right, yOf(pr), '#9a8fb8', 2, { 'stroke-dasharray': '6 6' }));
      parts.push(CIRC(xOf(want), yOf(pr), 7, C.b, { w: 2 }), CIRC(xOf(bring), yOf(pr), 7, C.o, { w: 2 }));
      parts.push(CIRC(xOf(eqQ), yOf(eqP), 8, C.g, { w: 3 }));
      const lo = Math.min(xOf(want), xOf(bring)), hi = Math.max(xOf(want), xOf(bring));
      if (Math.abs(want - bring) > 0.05) {
        parts.push(L(lo, yOf(pr) + 26, hi, yOf(pr) + 26, '#c2510e', 3));
        parts.push(T((lo + hi) / 2, yOf(pr) + 48, want > bring ? 'shortage' : 'surplus', { z: 16, f: '#c2510e', w: 700 }));
      }
      const gap = want - bring;
      const where = Math.abs(gap) < 0.05 ? 'balanced' : gap > 0 ? `a shortage of ${num(gap, 1)} kg, so the price would rise` : `a surplus of ${num(-gap, 1)} kg, so the price would fall`;
      return { kids: parts, say: `At ₹${pr} a kg, buyers want ${num(want, 1)} kg and sellers bring ${num(bring, 1)} kg: ${where}. The demand and supply curves cross at ₹${num(eqP, 0)} and ${num(eqQ, 1)} kg.` };
    },
  },
  barter: {
    steppers: true,
    subject: 'social', about: 'A village market where you hold a sack of wheat and need shoes, salt or a blanket. By barter the swap works only when the other person both wants your wheat and has what you need; with money you sell the wheat for coins and then buy the good, so you never need that double match. For barter, the double coincidence of wants, the problems of barter and why money was invented.',
    sliders: [['mode', 'Barter or money?', 0, 1, 1, 0], ['person', 'Who you visit', 0, 3, 1, 1], ['need', 'What you need', 0, 2, 1, 0]],
    sliderText: (v, key) => ({ mode: ['barter','money'], person: ['Meena','Ravi','Sita','Gopal'], need: ['shoes','salt','a blanket'] })[key]?.[v[key]] || '',
    draw(v) {
      const md = v.mode, who = v.person, need = v.need;
      const goods = [{ name: 'shoes', col: C.o, pale: '#fff0eb' }, { name: 'salt', col: C.b, pale: '#e8f0ff' }, { name: 'blanket', col: C.p, pale: '#f1e9fd' }];
      const folks = [{ name: 'Meena', has: 'shoes', wants: 'wheat', good: 0 }, { name: 'Ravi', has: 'salt', wants: 'cloth', good: 1 }, { name: 'Sita', has: 'blanket', wants: 'rice', good: 2 }, { name: 'Gopal', has: 'rice', wants: 'wheat', good: 3 }];
      const f = folks[who], want = goods[need];
      const kids = [R(0, 0, W, H, '#fffdf6', { w: 0 })];
      const icon = (kind, cx, cy, pale) => {
        const out = [];
        if (kind === 'wheat') { out.push(s('path', { d: `M ${cx - 20} ${cy + 20} L ${cx - 12} ${cy - 18} L ${cx + 12} ${cy - 18} L ${cx + 20} ${cy + 20} Z`, fill: '#e8cf8a', stroke: INK, 'stroke-width': 2 })); for (const dy of [-8, 0, 8]) { out.push(L(cx - 9, cy + dy, cx - 3, cy + dy - 9, '#b58b3a', 2)); out.push(L(cx + 9, cy + dy, cx + 3, cy + dy - 9, '#b58b3a', 2)); } }
        else if (kind === 'shoes') { for (const dx of [-22, 2]) { out.push(s('path', { d: `M ${cx + dx} ${cy + 10} L ${cx + dx} ${cy - 4} q 0 -8 8 -8 l 6 0 q 6 0 10 6 l 8 12 l 0 6 l -32 0 Z`, fill: C.o, stroke: INK, 'stroke-width': 2 })); } }
        else if (kind === 'salt') { out.push(s('path', { d: `M ${cx - 26} ${cy + 16} q 26 -34 52 0 Z`, fill: '#f3f7fd', stroke: C.b, 'stroke-width': 2 })); for (const [dx, dy] of [[-8, 6], [6, 8], [0, 0], [-14, 12], [14, 12]]) out.push(CIRC(cx + dx, cy + dy, 2, '#9fb8d8', { w: 0 })); }
        else if (kind === 'blanket') { out.push(R(cx - 26, cy - 14, 52, 32, C.p, { s: INK, w: 2, r: 5 })); for (const dx of [-14, 0, 14]) out.push(L(cx + dx, cy - 14, cx + dx, cy + 18, '#c9aef0', 3)); }
        else if (kind === 'rice') { out.push(s('path', { d: `M ${cx - 28} ${cy} q 28 30 56 0 Z`, fill: '#fff', stroke: INK, 'stroke-width': 2 })); for (const [dx, dy] of [[-10, -2], [0, -4], [10, -2], [-4, 4], [6, 4]]) out.push(s('ellipse', { cx: cx + dx, cy: cy + dy, rx: 4, ry: 2, fill: '#e9e2cc', stroke: '#b9ad8a', 'stroke-width': 1 })); }
        else if (kind === 'coins') { for (const dy of [10, 0, -10]) { out.push(s('ellipse', { cx, cy: cy + dy, rx: 22, ry: 8, fill: '#ffd166', stroke: '#b8860b', 'stroke-width': 2 })); } out.push(T(cx, cy - 6, '\u20b9', { z: 14, f: '#8a6500' })); }
        else { out.push(R(cx - 24, cy - 16, 48, 32, pale || '#e8eef7', { s: INK, w: 2, r: 4 })); for (const dx of [-12, 0, 12]) out.push(L(cx + dx, cy - 16, cx + dx, cy + 16, '#9fb0c8', 2)); }
        return out;
      };
      const card = (x, w, head, col, pale) => { kids.push(R(x, 40, w, 122, pale, { s: col, w: 2, r: 12 })); kids.push(T(x + w / 2, 60, head, { z: 18, f: '#6b5a8a', w: 700 })); };
      card(16, 158, 'YOU', '#c9bfe0', '#fbf8f0');
      kids.push(...icon('wheat', 95, 106));
      kids.push(T(95, 152, 'wheat', { z: 18, w: 600, f: '#6b5a8a' }));
      if (md === 1) {
        card(188, 206, 'SHOP', '#c9bfe0', '#fbf8f0');
        kids.push(...icon('coins', 218, 112));
        kids.push(T(258, 118, 'takes coins', { z: 20, a: 'start', w: 700, f: '#0b6b52' }));
      } else {
        card(188, 206, f.name.toUpperCase(), f.wants === 'wheat' ? C.g : '#c9bfe0', '#fbf8f0');
        kids.push(...icon(f.has, 218, 112));
        kids.push(T(258, 104, `has ${f.has}`, { z: 19, a: 'start', w: 600 }));
        kids.push(T(258, 134, `wants ${f.wants}`, { z: 19, a: 'start', w: 700, f: f.wants === 'wheat' ? '#0b6b52' : '#c2510e' }));
      }
      card(408, 176, 'YOU NEED', want.col, want.pale);
      kids.push(...icon(want.name, 496, 106, want.pale));
      kids.push(T(496, 152, want.name, { z: 18, w: 600, f: '#6b5a8a' }));
      let ok, head, sub;
      if (md === 1) {
        ok = true; head = `With money you can buy the ${want.name}`;
        sub = `You sell your wheat for coins, then buy the ${want.name} with them. Money is accepted by everyone, so no double match is needed.`;
      } else if (f.wants !== 'wheat') {
        ok = false; head = `${f.name} will not take your wheat`;
        sub = `${f.name} wants ${f.wants}, not wheat, so no swap happens. You must find someone who wants your wheat.`;
      } else if (f.good !== need) {
        ok = false; head = `${f.name} has ${f.has}, not ${want.name}`;
        sub = `${f.name} wants your wheat but can only give ${f.has}. You need ${want.name}, so this swap still leaves you without it.`;
      } else {
        ok = true; head = `Swap done: wheat for ${want.name}`;
        sub = `${f.name} wanted your wheat and had ${want.name}. You both wanted what the other had: a double coincidence of wants.`;
      }
      kids.push(R(16, 174, 568, 110, ok ? '#e9f7ef' : '#fdeceb', { s: ok ? C.g : '#d9534f', w: 3, r: 12 }));
      kids.push(T(300, 204, (ok ? '\u2713 ' : '\u2715 ') + head, { z: 21, w: 700, f: ok ? '#0b6b52' : '#a8322d' }));
      const lines = sub.match(/.{1,50}(\s|$)/g) || [sub];
      lines.slice(0, 3).forEach((line, i) => kids.push(T(36, 232 + i * 20, line.trim(), { z: 17, w: 600, a: 'start', f: INK })));
      return { kids, say: `${head}. ${sub}` };
    },
  },
  sectors: {
    subject: 'social', about: 'A crop turned into cloth and then a shirt, with the value each stage adds, and where the workers of a country are: on farms, in factories or in services. For the three sectors of the economy, primary, secondary and tertiary, value added, and how jobs move as a country develops.',
    sliders: [['stage', 'How far the product has gone', 0, 2, 1, 0], ['advance', 'How developed the country is', 0, 2, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ stage: ['on the farm', 'in the factory', 'in the shop'], advance: ['mostly farming', 'half in factories', 'mostly services'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const st = v.stage, ad = v.advance;
      const cards = [
        { x: 16, head: 'Farm', thing: 'raw cotton', worth: 20, colour: C.g, pale: '#e6f7f1' },
        { x: 214, head: 'Factory', thing: 'cloth', worth: 45, colour: C.b, pale: '#e8f0ff' },
        { x: 412, head: 'Shop', thing: 'shirt', worth: 90, colour: C.o, pale: '#fff0eb' },
      ];
      const kids = [R(0, 0, W, H, '#fffdf6', { w: 0 })];
      // One journey left to right: a cotton field, the mill that weaves it, the shop that sells the shirt.
      // A stage the product has not reached yet is drawn pale, so the eye follows how far it has gone.
      const scene = (i, x, on) => {
        const ink = on ? INK : '#b7aed0', soft = (c) => (on ? c : '#e3def0');
        if (i === 0) {
          kids.push(CIRC(x + 138, 38, 13, soft('#ffc94d'), { s: ink, w: 2 }));
          kids.push(s('path', { d: `M ${x + 8} 96 Q ${x + 86} 74 ${x + 164} 96 L ${x + 164} 104 L ${x + 8} 104 Z`, fill: soft('#a9cd8b'), stroke: ink, 'stroke-width': 2 }));
          for (const dx of [34, 86, 138]) {
            kids.push(L(x + dx, 100, x + dx, 66, soft('#4e7a3a'), 4));
            for (const [ox, oy] of [[-9, 0], [9, 0], [0, -9]]) kids.push(CIRC(x + dx + ox, 60 + oy, 9, on ? '#ffffff' : '#f1eef8', { s: ink, w: 2 }));
            kids.push(s('path', { d: `M ${x + dx} 88 q -16 -4 -18 -16 q 14 0 18 10 q 4 -10 18 -10 q -2 12 -18 16`, fill: soft('#77a259'), stroke: ink, 'stroke-width': 2 }));
          }
        } else if (i === 1) {
          for (const [ox, oy, r] of [[38, 30, 8], [52, 22, 10], [68, 26, 7]]) kids.push(CIRC(x + ox, oy, r, on ? '#eef2f8' : '#f1eef8', { s: ink, w: 2 }));
          kids.push(R(x + 30, 38, 16, 34, soft('#c4651f'), { s: ink, w: 2 }));
          kids.push(s('path', { d: `M ${x + 18} 104 L ${x + 18} 66 L ${x + 62} 50 L ${x + 62} 66 L ${x + 106} 50 L ${x + 106} 66 L ${x + 154} 66 L ${x + 154} 104 Z`, fill: soft('#d9e6f7'), stroke: ink, 'stroke-width': 2 }));
          for (const dx of [34, 78, 122]) kids.push(R(x + dx, 76, 20, 18, soft('#ffc94d'), { s: ink, w: 2 }));
        } else {
          kids.push(s('path', { d: `M ${x + 24} 44 L ${x + 148} 44 L ${x + 138} 62 L ${x + 34} 62 Z`, fill: soft('#f09046'), stroke: ink, 'stroke-width': 2 }));
          for (const dx of [52, 86, 120]) kids.push(L(x + dx - 8, 45, x + dx - 4, 61, on ? '#fff3e2' : '#f1eef8', 6));
          kids.push(R(x + 34, 62, 104, 42, on ? '#ffffff' : '#f7f4fc', { s: ink, w: 2 }));
          kids.push(s('path', { d: `M ${x + 74} 70 L ${x + 62} 76 L ${x + 50} 90 L ${x + 64} 96 L ${x + 64} 112 L ${x + 108} 112 L ${x + 108} 96 L ${x + 122} 90 L ${x + 110} 76 L ${x + 98} 70 Q ${x + 86} 80 ${x + 74} 70 Z`, fill: soft('#ffb703'), stroke: ink, 'stroke-width': 2 }));
        }
      };
      cards.forEach((c, i) => {
        const on = i <= st;
        kids.push(R(c.x, 12, 172, 132, on ? c.pale : '#fbfafc', { s: on ? c.colour : '#cfc7e0', w: i === st ? 5 : 2, r: 14 }));
        scene(i, c.x, on);
        kids.push(T(c.x + 14, 132, c.head, { z: 22, a: 'start', f: on ? c.colour : '#a99fc0' }));
        kids.push(T(c.x + 158, 132, `₹${c.worth}`, { z: 27, a: 'end', f: on ? INK : '#a99fc0' }));
        if (i === st) {
          kids.push(CIRC(c.x + 156, 28, 13, C.g, { s: '#ffffff', w: 3 }));
          kids.push(s('path', { d: `M ${c.x + 149} 28 l 5 5 l 9 -10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-linecap': 'round' }));
        }
        if (i < 2) {
          const onNext = i + 1 <= st, mid = c.x + 188;
          kids.push(L(c.x + 174, 72, c.x + 202, 72, onNext ? INK : '#cfc7e0', 5));
          kids.push(s('path', { d: `M ${c.x + 204} 72 l -11 -7 l 0 14 Z`, fill: onNext ? INK : '#cfc7e0' }));
          kids.push(T(mid, 163, `+₹${cards[i + 1].worth - c.worth} added`, { z: 19, f: onNext ? '#0b6b52' : '#a99fc0' }));
        }
      });
      const mix = [[70, 15, 15], [45, 30, 25], [12, 28, 60]][ad];
      const names = ['primary · farms', 'secondary · factories', 'services · shops'];
      const cols = [C.g, C.b, C.o];
      kids.push(T(16, 163, 'Workers:', { z: 20, a: 'start', f: INK }));
      mix.forEach((p, i) => {
        const y = 176 + i * 38;
        kids.push(T(16, y + 20, names[i], { z: 18, a: 'start', w: 600, f: '#443a63' }));
        kids.push(R(238, y, 272, 26, '#efe9f7', { w: 0, r: 8 }));
        kids.push(R(238, y, 2.72 * p, 26, cols[i], { w: 0, r: 8 }));
        kids.push(T(522, y + 21, String(p), { z: 26, a: 'start', f: INK }));
      });
      kids.push(T(16, 292, 'workers out of every 100', { z: 18, a: 'start', f: '#6b5a8a', w: 600 }));
      const step = [
        'The farm grows the cotton and sells it for ₹20.',
        'The factory turns the cotton into cloth and sells it for ₹45, so this stage adds ₹25.',
        'The shop sells the finished shirt for ₹90, so this stage adds ₹45.',
      ][st];
      const dev = [
        'Most workers are on farms.',
        'Many workers have moved to factories, but farms still employ the most.',
        'Most workers are now in services.',
      ][ad];
      return { kids, say: `${step} ${dev} Primary ${mix[0]}, secondary ${mix[1]} and services ${mix[2]} out of every 100 workers.` };
    },
  },
  seats: {
    subject: 'social', about: 'Votes turning into seats: one hundred constituencies, each won outright by whoever has more votes there. Slide a party vote share and how uneven the swings are, and watch the seats. For elections, first past the post, vote share against seat share, and how a party can win more seats than its share of votes.',
    sliders: [['share', 'Votes for party A (%)', 30, 70, 1, 50], ['spread', 'How uneven the swings are', 0, 20, 1, 12]],
    // Two full slider rows plus a three-challenge list pushed Next 34 px under an 844 phone at the
    // second tick, so the house is driven by the chip tray: -/+ with hold-to-run, the value in the middle.
    steppers: true,
    // A share and a number of points are what an adult says out loud; a bare 50 and 12 are not.
    sliderValue: (v, key) => (key === 'share' ? `${Math.round(v.share)}%` : `±${Math.round(v.spread)}`),
    // The count and the vote share are printed on the card, so a paragraph under it would say the same twice.
    cardReadout: true,
    draw(v) {
      const share = Math.max(30, Math.min(70, Math.round(v.share)));
      const spread = Math.max(0, Math.min(20, Math.round(v.spread)));
      // The house seen from above: five benches from the well out to the wall, a hundred chairs in all.
      const CX = 300, CY = 284;
      const rings = [[13, 110], [17, 140], [20, 170], [23, 200], [27, 230]];
      // Local differences come in regions, not in confetti: a coarse random field read with a smooth
      // interpolation, so neighbouring seats usually swing together, the way real areas do.
      const rand = seeded(11);   // the same house every time the child comes back
      const grid = [];
      for (let i = 0; i < 18; i++) grid.push(rand() * 2 - 1);
      const cell = (r, c) => grid[Math.min(2, Math.max(0, r)) * 6 + Math.min(5, Math.max(0, c))];
      const field = (fr, fc) => {
        const r0 = Math.max(0, Math.min(2, Math.floor(fr))), c0 = Math.max(0, Math.min(5, Math.floor(fc)));
        const tr = fr - r0, tc = fc - c0;
        const top = cell(r0, c0) * (1 - tc) + cell(r0, c0 + 1) * tc;
        const bot = cell(r0 + 1, c0) * (1 - tc) + cell(r0 + 1, c0 + 1) * tc;
        return top * (1 - tr) + bot * tr;
      };
      const kids = [
        R(0, 0, W, H, 'url(#seats-hall)', { w: 0 }),
        s('defs', {}, [
          s('linearGradient', { id: 'seats-hall', x1: 0, y1: 0, x2: 0, y2: 1 }, [
            s('stop', { offset: '0%', 'stop-color': '#FCF1D8' }),
            s('stop', { offset: '62%', 'stop-color': '#FFFBF1' }),
            s('stop', { offset: '100%', 'stop-color': '#FFFDF7' }),
          ]),
          // Each chair is lit from the top, so a hundred flat squares become a hundred seats in a room.
          s('linearGradient', { id: 'seats-a', x1: 0, y1: 0, x2: 0, y2: 1 }, [
            s('stop', { offset: '0%', 'stop-color': '#9CCB7C' }),
            s('stop', { offset: '100%', 'stop-color': '#6B9848' }),
          ]),
          s('linearGradient', { id: 'seats-b', x1: 0, y1: 0, x2: 0, y2: 1 }, [
            s('stop', { offset: '0%', 'stop-color': '#BBD5EE' }),
            s('stop', { offset: '100%', 'stop-color': '#8FB4D6' }),
          ]),
        ]),
      ];
      // The floor of the house: a pale carpet under the benches, so the chamber is a room with a floor
      // rather than a hundred tiles floating on the card. The well stays clear for the count.
      kids.push(s('path', { d: `M ${CX - 250} ${CY} A 250 250 0 0 1 ${CX + 250} ${CY} Z`, fill: '#F8EDD5', stroke: '#EADBBE', 'stroke-width': 1.6 }));
      // One soft shadow under the whole house, so the benches stand on the carpet.
      kids.push(s('ellipse', { cx: CX, cy: CY + 2, rx: 232, ry: 10, fill: 'rgba(90,66,30,0.12)' }));
      // The benches, outer first so the inner rows read on top of the room rather than behind it.
      const chairs = [];
      const raw = [];
      rings.forEach(([count, r], ri) => {
        for (let i = 0; i < count; i++) {
          const frac = (i + 0.5) / count;
          raw.push({ frac, r, sw: field(ri * 0.6, frac * 4.4) });
        }
      });
      // Stretch the field over the full swing, so the widest setting really does put some seats on the
      // other side of the line instead of only tinting the ones nearest it.
      let lo = Infinity, hi = -Infinity;
      for (const c of raw) { if (c.sw < lo) lo = c.sw; if (c.sw > hi) hi = c.sw; }
      const span = Math.max(0.001, hi - lo);
      for (const c of raw) {
        const sw = (c.sw - lo) / span * 2 - 1;
        const won = share + sw * spread > 50;
        chairs.push({ frac: c.frac, r: c.r, won });
      }
      const seatsA = chairs.filter((c) => c.won).length;
      for (const c of chairs) {
        const ang = 180 - c.frac * 180;
        const x = CX + c.r * Math.cos(rad(ang)), y = CY - c.r * Math.sin(rad(ang));
        // A chair from above: a backrest along the outer edge and the seat in front of it, so a hundred
        // tiles read as a hundred seats facing the well.
        kids.push(s('g', { transform: `translate(${num(x, 2)} ${num(y, 2)}) rotate(${num(90 - ang, 1)})` }, [
          s('rect', { x: -8.5, y: -6.5, width: 17, height: 4.6, rx: 2, fill: c.won ? '#5C8840' : '#6E97B9', stroke: 'none' }),
          s('rect', { x: -8.5, y: -2.2, width: 17, height: 8.7, rx: 2.6, fill: c.won ? 'url(#seats-a)' : 'url(#seats-b)', stroke: c.won ? '#4F7A37' : '#4C7BA6', 'stroke-width': 1.1 }),
        ]));
      }
      // What the house is: one chair, one constituency. Printed small along the top, beside the key.
      kids.push(T(CX, 29, 'one chair, one constituency', { z: 18, w: 600, f: '#8A7A5C' }));
      kids.push(R(24, 16, 15, 15, 'url(#seats-a)', { w: 1.2, s: '#4F7A37', r: 4 }),
        T(47, 29, 'party A', { z: 18, a: 'start', f: '#3E6B2C' }));
      kids.push(R(552, 16, 15, 15, 'url(#seats-b)', { w: 1.2, s: '#4C7BA6', r: 4 }),
        T(544, 29, 'party B', { z: 18, a: 'end', f: '#39597A' }));
      // The count stands in the well of the house, where everyone in the room can see it. Everything in
      // the well is short enough to sit inside the inner bench: a wider line runs under the chairs.
      kids.push(s('text', { x: CX, y: 241, 'text-anchor': 'middle', 'font-size': 50, 'font-weight': 700, fill: '#1E6B3C', 'font-family': 'Fredoka, sans-serif' }, String(seatsA)));
      kids.push(T(CX, 261, 'seats for party A', { z: 18, w: 600, f: '#6B5A8A' }));
      kids.push(T(CX, 282, `from ${share} votes in 100`, { z: 18, w: 600, f: '#5D6B63' }));
      const gapSeats = seatsA - share;
      const where = spread === 0
        ? share > 50
          ? 'No two constituencies differ here, so a one-point lead took every seat.'
          : share === 50
            ? 'Every constituency voted exactly the same here, so every seat went the same way.'
            : 'No two constituencies differ here, so party A did not win a single seat.'
        : Math.abs(gapSeats) <= 2 ? 'Seats and votes are close here.'
          : gapSeats > 0 ? `A wins ${gapSeats} more seats than its share of the votes.` : `A wins ${-gapSeats} fewer seats than its share of the votes.`;
      return { kids, say: `With ${share}% of the votes, party A wins ${seatsA} of the 100 seats. ${where}` };
    },
  },
  lapse: {
    subject: 'social', about: 'Air cools as you climb: the mountain with a height marker, the temperature at that height, and the snow line where it reaches freezing. For temperature falling with height, hill stations, the snow line, altitude and climate, and why the top of a mountain is cold.',
    sliders: [['height', 'Height above sea level (m)', 0, 6000, 100, 0], ['base', 'Air at sea level (°C)', 10, 40, 1, 30]],
    draw(v) {
      const h = v.height, base = v.base, RATE = 6.5;   // the environmental lapse rate, °C per km
      const temp = base - (h / 1000) * RATE;
      const yOf = (m) => 266 - (m / 6000) * 196;
      const halfAt = (y) => ((266 - y) / 196) * 216;
      const summitY = yOf(6000), y = yOf(h);
      const snowLine = (base / RATE) * 1000;            // metres where the air reaches 0°C
      const snowY = yOf(Math.min(snowLine, 6000));
      const parts = [R(0, 0, W, H, '#eef6ff', { w: 0 })];
      parts.push(s('polygon', { points: `62,266 300,${summitY} 538,266`, fill: '#b9c7de', stroke: 'none' }));
      if (snowLine < 6000) {
        const wl = halfAt(snowY);
        parts.push(s('polygon', { points: `${300 - wl},${snowY} 300,${summitY} ${300 + wl},${snowY}`, fill: '#ffffff', stroke: 'none' }));
      }
      // the outline goes on last, so the peak stays visible through the snow
      parts.push(s('polygon', { points: `62,266 300,${summitY} 538,266`, fill: 'none', stroke: INK, 'stroke-width': 3 }));
      if (snowLine < 6000) parts.push(T(66, snowY + 20, `snow line ${Math.round(snowLine / 100) * 100} m`, { z: 19, w: 600, f: '#3b6ea5', a: 'start' }));

      parts.push(T(66, 40, `${num(base, 0)}°C at the coast`, { z: 20, w: 600, f: '#5a5170', a: 'start' }));
      parts.push(L(56, 266, 546, 266, INK, 4));
      parts.push(T(66, 286, 'sea level', { z: 19, w: 600, f: '#5a5170', a: 'start' }));
      parts.push(L(56, y, 546, y, '#c2510e', 3, { 'stroke-dasharray': '8 6' }));
      parts.push(CIRC(300, y, 9, '#c2510e', { w: 3 }));
      parts.push(T(300, y - 20, `${h} m`, { z: 24, w: 700, f: '#c2510e' }));
      const tx = 470, top = 84, bottom = 244;
      parts.push(R(tx, top, 26, bottom - top, '#ffffff', { w: 3, r: 13 }));
      const frac = Math.max(0, Math.min(1, (temp + 10) / 50));   // -10..40 °C
      const fillTop = bottom - frac * (bottom - top);
      parts.push(R(tx + 4, fillTop, 18, bottom - fillTop - 4, temp <= 0 ? '#7bb7ff' : '#ffb703', { w: 0, r: 9 }));
      parts.push(T(tx + 13, bottom + 42, `${num(temp, 0)}°C`, { z: 22, w: 700, f: INK }));
      const drop = base - temp;
      const snow = temp <= 0 ? ' At this height the air is at or below freezing, so snow can settle.' : '';
      const where = h === 0 ? 'At sea level' : `At ${h} metres`;
      const colder = h === 0 ? '' : `, ${num(drop, 1)}°C colder than at sea level`;
      return { kids: parts, say: `${where} the air is about ${num(temp, 1)}°C${colder}.${snow}` };
    },
  },
  tangent: {
    subject: 'maths', about: 'A point outside a circle and the two tangents drawn from it. The tangent touches the circle once, meets the radius at a right angle, and both tangents from the same point are equal; the sliders move the point and change the radius. For tangents to a circle, tangent length, radius perpendicular to the tangent, and the equal tangents from an external point.',
    sliders: [['r', 'Radius of the circle (cm)', 3, 10, 1, 5], ['d', 'Distance of the point from the centre (cm)', 4, 25, 1, 13]],
    draw(v) {
      const rad0 = Math.max(1, Math.min(v.r, v.d)), dist = Math.max(v.d, rad0);   // the point is never inside the circle
      const cx = 250, cy = 150, scale = Math.min(11, 260 / Math.max(dist, 12));
      const px = cx + dist * scale, rr = rad0 * scale;
      const tl = Math.sqrt(Math.max(0, dist * dist - rad0 * rad0));
      const theta = Math.acos(Math.min(1, rad0 / dist));                 // angle between OP and each touch point
      const touch = (sign) => ({ x: cx + Math.cos(sign * theta) * rr, y: cy - Math.sin(sign * theta) * rr });
      const t1 = touch(1), t2 = touch(-1);
      const kids = [R(0, 0, W, H, '#fbfdff', { w: 0 })];
      kids.push(CIRC(cx, cy, rr, '#e8f0ff', { w: 4 }));
      kids.push(CIRC(cx, cy, 4, INK));
      kids.push(L(cx, cy, px, cy, '#9a8fb8', 2, { 'stroke-dasharray': '7 6' }));
      kids.push(CIRC(px, cy, 7, C.o, { w: 3 }));
      for (const t of [t1, t2]) {
        kids.push(L(px, cy, t.x, t.y, C.o, 4));
        kids.push(CIRC(t.x, t.y, 5, C.g));
        const ux = (t.x - cx) / rr, uy = (t.y - cy) / rr;                // along the radius
        const vx = (px - t.x) / (tl * scale || 1), vy = (cy - t.y) / (tl * scale || 1);
        const a = 12;
        kids.push(s('polyline', { points: `${t.x + ux * a},${t.y + uy * a} ${t.x + (ux + vx) * a},${t.y + (uy + vy) * a} ${t.x + vx * a},${t.y + vy * a}`, fill: 'none', stroke: '#3b6ea5', 'stroke-width': 2 }));
      }
      kids.push(T(cx, cy - rr - 14, `r = ${rad0} cm`, { z: 22, w: 700, f: '#5a5170' }));
      kids.push(T((cx + px) / 2, cy + 84, `d = ${dist} cm`, { z: 22, w: 700, f: '#5a5170' }));
      const mid = { x: (px + t1.x) / 2, y: (cy + t1.y) / 2 };
      kids.push(T(588, mid.y - 6, `tangent ${num(tl, 2)} cm`, { z: 22, w: 700, f: '#c2510e', a: 'end' }));
      
      const kind = Math.abs(dist - rad0) < 0.001 ? 'The point is on the circle, so the tangent has closed up to nothing.' : `Each tangent is about ${num(tl, 2)} cm long, and both are equal.`;
      return { kids, say: `Radius ${rad0} cm, point ${dist} cm from the centre. ${kind}` };
    },
  },
  elevation: {
    subject: 'maths', about: 'Standing a distance from a tall tower and looking up: the angle of elevation sets how far away you are. The sliders change the angle and the tower height, and the drawing shows the right-angled triangle with its distance, height and angle. For angles of elevation, heights and distances, tangent ratios, and finding a distance from an angle.',
    sliders: [['angle', 'Angle of elevation (degrees)', 10, 60, 1, 35], ['height', 'Height of the tower (metres)', 10, 50, 1, 30]],
    draw(v) {
      const deg = v.angle, tall = v.height;
      const dist = tall / Math.tan((deg * Math.PI) / 180);
      const groundY = 252, leftX = 62;
      const scale = Math.min(430 / dist, 178 / tall);
      const footX = leftX + dist * scale, topY = groundY - tall * scale;
      const kids = [R(0, 0, W, H, '#f5fbff', { w: 0 })];
      kids.push(L(36, groundY, 572, groundY, INK, 4));
      // the tower
      kids.push(R(footX - 11, topY, 22, groundY - topY, '#c9d7f0', { w: 3, r: 3 }));
      kids.push(s('polygon', { points: `${footX},${topY - 16} ${footX - 12},${topY} ${footX + 12},${topY}`, fill: C.o, stroke: INK, 'stroke-width': 2 }));
      // the observer and the line of sight
      kids.push(CIRC(leftX, groundY - 10, 9, C.p, { w: 3 }));
      kids.push(L(leftX, groundY - 14, footX, topY, '#c2510e', 3, { 'stroke-dasharray': '9 7' }));
      kids.push(s('path', { d: `${arc(leftX, groundY - 14, 64, 0, deg)} L ${leftX} ${groundY - 14} Z`, fill: C.y, stroke: INK, 'stroke-width': 2, opacity: 0.55 }));
      kids.push(T(leftX + 78, groundY - 24, `${deg}°`, { z: 24, w: 700, f: INK, a: 'start' }));
      // the right angle at the tower's foot
      const m = 14;
      kids.push(s('polyline', { points: `${footX - m},${groundY} ${footX - m},${groundY - m} ${footX},${groundY - m}`, fill: 'none', stroke: '#3b6ea5', 'stroke-width': 2 }));
      kids.push(T((leftX + footX) / 2, groundY + 30, `${num(dist, 1)} m away`, { z: 22, w: 700, f: INK }));
      kids.push(T(footX + 20, (groundY + topY) / 2, `${tall} m`, { z: 22, w: 700, f: INK, a: 'start' }));
      const tan = num(Math.tan((deg * Math.PI) / 180), 2);
      return { kids, say: `Looking up at ${deg}° at a tower ${tall} m high, you stand ${num(dist, 1)} m from its foot. tan ${deg}° is about ${tan}, and distance = height / tan.` };
    },
  },
  hcf: {
    subject: 'maths', about: 'Euclid\'s division algorithm run on two numbers: each line divides, keeps the remainder and starts again, until the remainder is zero and the last divisor is the highest common factor. Two sliders choose the numbers. For highest common factor, HCF, Euclid\'s algorithm, the division algorithm for real numbers.',
    sliders: [['a', 'First number', 12, 200, 1, 84], ['b', 'Second number', 6, 120, 1, 36]],
    draw(v) {
      const big = Math.max(v.a, v.b), small = Math.min(v.a, v.b);
      const rows = [];
      let x = big, y = small, guard = 0;
      while (y > 0 && guard < 12) {
        const q = Math.floor(x / y), r = x - q * y;
        rows.push([x, q, y, r]);
        x = y;
        y = r;
        guard++;
      }
      const kids = [R(0, 0, W, H, '#fbfdff', { w: 0 })];
      kids.push(T(300, 40, `${big} and ${small}`, { z: 26, w: 700, f: INK }));
      const top = 74, lineH = 32;
      rows.slice(0, 7).forEach(([dividend, q, divisor, r], i) => {
        const y0 = top + i * lineH;
        const text = `${dividend} = ${divisor} × ${q}${r ? ` + ${r}` : ' + 0'}`;
        kids.push(T(40, y0, text, { z: 22, w: 600, f: r ? INK : '#0b6b52', a: 'start' }));
        if (!r) kids.push(T(560, y0, 'remainder 0', { z: 20, w: 600, f: '#0b6b52', a: 'end' }));
      });
      if (rows.length > 7) kids.push(T(40, top + 7 * lineH, '…', { z: 22, f: '#5a5170', a: 'start' }));
      const hcf = x;
      kids.push(T(300, 276, `highest common factor = ${hcf}`, { z: 24, w: 700, f: '#0b6b52' }));
      const steps = rows.map(([d, q, s, r]) => (r ? `${d} = ${s} × ${q} + ${r}` : `${d} = ${s} × ${q} + 0`)).slice(0, 5).join(', ');
      return { kids, say: `${big} and ${small}: ${steps}. The last divisor, ${hcf}, is the highest common factor.` };
    },
  },
  osmosis: {
    steppers: true,
    subject: 'science', about: 'Two compartments of water with different amounts of dissolved sugar, separated by a selectively permeable membrane. Water moves from the dilute (weaker) side to the concentrated (stronger) side until the rising level balances the pull; the sugar cannot cross. For osmosis, diffusion of water, selectively permeable membrane, cell membrane, cell wall, plasmolysis.',
    sliders: [['left', 'Sugar on the left (spoonfuls)', 0, 10, 1, 2], ['right', 'Sugar on the right (spoonfuls)', 0, 10, 1, 8], ['mins', 'Minutes left standing', 0, 10, 1, 0]],
    draw(v) {
      const x0 = 110, x1 = 292, x2 = 308, x3 = 490, top = 60, base = 250;
      const diff = v.right - v.left, shift = Math.max(-54, Math.min(54, diff * v.mins * 1.2));
      const yLeft = 145 + shift / 2, yRight = 145 - shift / 2;
      const parts = [R(0, 0, W, H, '#f6f9ff', { w: 0 })];
      parts.push(R(x0, top, x1 - x0, base - top, '#ffffff', { w: 3, r: 4 }), R(x2, top, x3 - x2, base - top, '#ffffff', { w: 3, r: 4 }));
      parts.push(R(x0 + 2, yLeft, x1 - x0 - 4, base - yLeft - 3, '#cfeaff', { w: 0 }), R(x2 + 2, yRight, x3 - x2 - 4, base - yRight - 3, '#cfeaff', { w: 0 }));
      parts.push(L(x0, yLeft, x1, yLeft, C.b, 4), L(x2, yRight, x3, yRight, C.b, 4));
      parts.push(L(300, top, 300, base, '#8338ec', 5, { 'stroke-dasharray': '13 9' }));
      parts.push(T(300, top - 16, 'selectively permeable membrane', { z: 16, f: '#6b45c8' }));
      const rnd = seeded(7), sugarDot = (x, y) => CIRC(x, y, 4.5, '#d99b2b', { w: 1, s: '#a97416' });
      const scatter = (n, xa, xb, ya, yb) => { const out = []; for (let i = 0; i < n; i++) out.push([xa + (xb - xa) * rnd(), ya + (yb - ya) * rnd()]); return out; };
      const leftSugar = scatter(v.left * 2, x0 + 16, x1 - 16, yLeft + 18, base - 20), rightSugar = scatter(v.right * 2, x2 + 16, x3 - 16, yRight + 18, base - 20);
      leftSugar.forEach(([x, y]) => parts.push(sugarDot(x, y))); rightSugar.forEach(([x, y]) => parts.push(sugarDot(x, y)));
      for (const [xa, xb, yTop, n] of [[x0, x1, yLeft, 7], [x2, x3, yRight, 7]]) for (let i = 0; i < n; i++) parts.push(CIRC(xa + 28 + (xb - xa - 56) * ((i * 0.37) % 1), Math.min(base - 26, yTop + 26 + i * 19), 3.2, '#5aa9e6', { w: 0, x: { opacity: 0.75 } }));
      const label = (x, w, text, col) => parts.push(T(x + w / 2, 82, text, { z: 16, w: 700, f: col }));
      const strong = diff > 0 ? 'right' : 'left', weak = diff > 0 ? 'left' : 'right';
      label(x0, x1 - x0, diff === 0 ? 'same strength' : `left side: ${strong === 'left' ? 'strong' : 'dilute'}`, diff === 0 ? '#6b5a8a' : strong === 'left' ? '#c2510e' : '#058a68');
      label(x2, x3 - x2, diff === 0 ? 'same strength' : `right side: ${strong === 'right' ? 'strong' : 'dilute'}`, diff === 0 ? '#6b5a8a' : strong === 'right' ? '#c2510e' : '#058a68');
      if (v.mins > 0 && diff !== 0) {
        const dir = diff > 0 ? 1 : -1, y1 = Math.min(200, Math.max(yLeft, yRight) + 42);
        for (let r = 0; r < 2; r++) {
          const yy = y1 + r * 27, tail = 300 - dir * 62, tip = 300 + dir * 62;
          parts.push(L(tail, yy, tip - dir * 12, yy, C.b, 5), s('polygon', { points: `${tip},${yy} ${tip - dir * 15},${yy - 9} ${tip - dir * 15},${yy + 9}`, fill: C.b }));
        }
      }
      parts.push(T(x3 - 4, 288, 'the sugar cannot cross', { a: 'end', z: 16, w: 600, f: '#a97416' }));
      const level = diff === 0 ? 'The two sides are equally strong, so water crosses each way equally and the levels stay the same.' : v.mins === 0 ? `The ${strong} side has more sugar in the same water, so water will cross towards it once time passes.` : `Water crosses from the dilute ${weak} side to the strong ${strong} side, so the ${strong} level rises and the ${weak} level falls. The sugar itself cannot cross.`;
      return { kids: parts, say: `${level} This movement of water across a selectively permeable membrane is osmosis.` };
    },
  },
  foilshape: {
    subject: 'science', about: 'One piece of aluminium foil shown in three shapes: a tight ball, a cup and a flat sheet. The weight stays the same, but the shape decides how much water it pushes aside: the ball pushes aside too little and sinks, while the cup and the flat sheet push aside more water than the foil weighs and float. For floating and sinking, changing an object\'s shape, why shape matters as well as weight, and making boats.',
    sliders: [['shape', 'Shape of the foil', 0, 2, 1, 0]],
    sliderText: (v, key) => (key === 'shape' ? ['a ball','a cup','a flat sheet'][v.shape] : ''),
    draw(v) {
      const shp = v.shape, disp = [0.35, 1.35, 1.65][shp], mass = 1, floats = disp >= mass;
      const base = 258, wy = 150, kids = [R(0, 0, W, H, '#f6f9ff', { w: 0 }), R(80, 48, 440, 212, '#ffffff', { w: 4, r: 6 }), R(82, wy, 436, 158, '#a9def9', { w: 0 }), L(82, wy, 518, wy, C.b, 4)];
      const tall = shp === 0 ? 68 : shp === 1 ? 84 : 14, frac = floats ? Math.min(1, mass / disp) : 0;
      const topY = floats ? wy - tall * (1 - frac) : base - tall - 4, silver = '#d7dbe2', edge = '#8d95a3';
      if (shp === 0) kids.push(CIRC(300, topY + 34, 34, silver, { w: 3, s: edge }));
      else if (shp === 1) kids.push(s('polygon', { points: `235,${topY} 365,${topY} 345,${topY + 84} 255,${topY + 84}`, fill: silver, stroke: edge, 'stroke-width': 3 }), s('polygon', { points: `245,${topY + 8} 355,${topY + 8} 338,${topY + 76} 262,${topY + 76}`, fill: '#eef1f5', stroke: 'none' }));
      else kids.push(R(150, topY, 300, 14, silver, { w: 3, s: edge, r: 4 }));
      kids.push(T(300, 30, 'the same piece of foil every time', { z: 15, w: 600, f: '#6b5a8a' }));
      if (floats) { kids.push(T(300, topY - 14, 'floats: it pushes aside more water than it weighs', { z: 14.5, f: '#04795c' })); }
      else kids.push(T(300, topY - 16, 'sinks: it pushes aside too little water', { z: 14, f: '#c2510e' }));
      const name = ['a tight ball', 'a cup', 'a flat sheet'][shp];
      const why = shp === 0 ? 'squeezed into a tight ball it pushes aside only a little water, less than it weighs' : shp === 1 ? 'shaped into a cup it traps air and pushes aside more water than it weighs' : 'spread out flat it pushes aside a wide sheet of water, more than it weighs';
      return { kids, say: `${name[0].toUpperCase() + name.slice(1)}: ${why}, so it ${floats ? 'floats' : 'sinks'}. The weight never changed; the shape did.` };
    },
  },
  pressure: {
    subject: 'science', about: 'A block pressing on sand. The same push spread over a wide area hardly sinks, but squeezed into a small area it sinks deep. Pressure is force divided by area, in newtons per square centimetre. For pressure, force per unit area, thrust, why a nail or a knife cuts, snowshoes, liquid pressure growing with depth, atmospheric pressure.',
    sliders: [['force', 'Your push (newtons)', 20, 200, 20, 100], ['area', 'Area it presses on (square cm)', 1, 20, 1, 5]],
    draw(v) {
      // A heavy iron weight on a wooden board over sand. The board's width is the
      // contact area (one tick per cm² along its underside), the arrow and the
      // weight carry the force, and how deep the board sinks into the sand —
      // dent, corner mounds and kicked-up grains — is the pressure made visible.
      const press = v.force / v.area, surface = 214;
      const sink = 34 * (1 - Math.exp(-press / 55));
      const bw = 70 + Math.sqrt(v.area) * 30, bx = 300 - bw / 2, boardH = 15;
      const boardY = surface - boardH + sink, boardBot = boardY + boardH;
      const wx = 252, wy = boardY - 60;
      const kids = [
        s('defs', {}, [
          s('linearGradient', { id: 'pressure-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#DFF1FE' }), s('stop', { offset: '100%', 'stop-color': '#FFF7E8' }),
          ]),
          s('linearGradient', { id: 'pressure-sand', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#F6E3B8' }), s('stop', { offset: '100%', 'stop-color': '#EBCB8F' }),
          ]),
          s('linearGradient', { id: 'pressure-iron', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#57407F' }), s('stop', { offset: '100%', 'stop-color': '#3B2A63' }),
          ]),
          s('linearGradient', { id: 'pressure-wood', x1: '0', y1: '0', x2: '0', y2: '1' }, [
            s('stop', { offset: '0%', 'stop-color': '#E8A15C' }), s('stop', { offset: '100%', 'stop-color': '#C97A35' }),
          ]),
        ]),
        R(0, 0, W, H, 'url(#pressure-sky)', { w: 0 }),
      ];
      // sun and a small cloud, clear of the centred read-outs
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        kids.push(L(54 + Math.cos(a) * 30, 54 + Math.sin(a) * 30, 54 + Math.cos(a) * 38, 54 + Math.sin(a) * 38, '#F5A623', 4));
      }
      kids.push(CIRC(54, 54, 24, '#FFC94D', { w: 3 }));
      kids.push(s('ellipse', { cx: 528, cy: 54, rx: 42, ry: 15, fill: '#FFFFFF', opacity: 0.92 }));
      kids.push(s('ellipse', { cx: 506, cy: 46, rx: 24, ry: 13, fill: '#FFFFFF', opacity: 0.92 }));
      // low grassy dune behind, then the sand with a dent where the board presses
      kids.push(s('path', { d: `M 0 ${surface} Q 90 186 190 204 Q 300 220 410 204 Q 510 186 600 ${surface} Z`, fill: '#CDE3B4' }));
      for (const gx of [36, 64, 536, 564]) {
        kids.push(s('path', { d: `M ${gx} 208 q -4 -16 -10 -22 M ${gx} 208 q 0 -18 3 -26 M ${gx} 208 q 5 -15 12 -20`, fill: 'none', stroke: '#77A259', 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
      }
      kids.push(s('path', {
        d: `M 0 ${surface} L ${bx - 48} ${surface} Q ${bx - 16} ${surface + 2} ${bx} ${boardBot - 3} L ${bx + bw} ${boardBot - 3} Q ${bx + bw + 16} ${surface + 2} ${bx + bw + 48} ${surface} L 600 ${surface} L 600 300 L 0 300 Z`,
        fill: 'url(#pressure-sand)',
      }));
      kids.push(L(0, surface, bx - 48, surface, '#C89B5A', 3), L(bx + bw + 48, surface, 600, surface, '#C89B5A', 3));
      for (let i = 0; i < 46; i++) {
        const sx = 8 + ((i * 137) % 584), sy = 224 + ((i * 53) % 66);
        if (sx > 92 && sx < 508 && sy > 248) continue;
        if (sx > bx - 6 && sx < bx + bw + 6 && sy < boardBot + 6) continue;
        kids.push(CIRC(sx, sy, 2, '#C89B5A', { w: 0, x: { opacity: 0.5 } }));
      }
      // shadow and compression arcs under the board, deeper with pressure
      kids.push(s('ellipse', { cx: 300, cy: boardBot + 10, rx: bw / 2 + 8, ry: 5, fill: '#2a1a4a', opacity: 0.10 }));
      for (let k = 0; k < 3; k++) {
        const aw = bw * (0.44 + k * 0.14), ay = boardBot + 10 + k * 7;
        if (ay > 248) break;
        kids.push(s('path', { d: `M ${300 - aw / 2} ${ay} Q 300 ${ay + 9} ${300 + aw / 2} ${ay}`, fill: 'none', stroke: '#B9834A', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.42 - k * 0.12 }));
      }
      // the board: width is the area, one tick per square centimetre underneath
      kids.push(R(bx, boardY, bw, boardH, 'url(#pressure-wood)', { r: 5, w: 3 }));
      kids.push(s('path', { d: `M ${bx + 10} ${boardY + 5} q ${bw / 4} -3 ${bw / 2} 0 q ${bw / 4} 3 ${bw / 2 - 10} 0`, fill: 'none', stroke: '#9A5A24', 'stroke-width': 2, opacity: 0.45 }));
      kids.push(R(bx + 4, boardBot - 5, bw - 8, 5, '#FFC94D', { w: 0 }));
      for (let i = 1; i < v.area; i++) {
        const tx = bx + (bw * i) / v.area;
        kids.push(L(tx, boardBot - 5, tx, boardBot, INK, 2, { opacity: 0.55 }));
      }
      // the iron weight, labelled with the force it pushes with
      kids.push(R(wx + 40, wy - 2, 16, 16, '#3B2A63', { r: 4, w: 2 }));
      kids.push(s('ellipse', { cx: 300, cy: wy - 4, rx: 21, ry: 8, fill: '#57407F', stroke: INK, 'stroke-width': 3 }));
      kids.push(s('path', {
        d: `M ${wx + 18} ${wy + 14} L ${wx + 78} ${wy + 14} L ${wx + 96} ${wy + 60} L ${wx} ${wy + 60} Z`,
        fill: 'url(#pressure-iron)', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round',
      }));
      kids.push(s('path', { d: `M ${wx + 18} ${wy + 14} L ${wx + 34} ${wy + 14} L ${wx + 24} ${wy + 60} L ${wx} ${wy + 60} Z`, fill: '#FFFFFF', opacity: 0.14 }));
      kids.push(L(wx + 8, wy + 52, wx + 88, wy + 52, '#C9BEE8', 3, { opacity: 0.5 }));
      kids.push(T(300, wy + 44, `${v.force} N`, { z: 20, f: '#FFFFFF' }));
      // the push: one arrow over the handle, longer and thicker with more force
      const tipY = wy - 20, len = 20 + v.force / 7, topY = tipY - len;
      const shaft = 3 + v.force / 36, head = 12 + v.force / 24;
      kids.push(s('polygon', {
        points: `${300 - shaft},${topY} ${300 + shaft},${topY} ${300 + shaft},${tipY - 15} ${300 + head},${tipY - 15} 300,${tipY} ${300 - head},${tipY - 15} ${300 - shaft},${tipY - 15}`,
        fill: C.p, stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round',
      }));
      // sand mounded at the board's corners and grains kicked up when it sinks deep
      kids.push(s('ellipse', { cx: bx - 6, cy: boardBot - 1, rx: 19, ry: 4 + sink * 0.10, fill: '#EBCB8F' }));
      kids.push(s('ellipse', { cx: bx + bw + 6, cy: boardBot - 1, rx: 19, ry: 4 + sink * 0.10, fill: '#EBCB8F' }));
      const grains = Math.min(8, Math.floor(press / 14));
      for (let i = 0; i < grains; i++) {
        kids.push(CIRC(bx - 14 - i * 9 - (i % 3) * 4, surface - 6 - ((i * 41) % 23), 2.6, '#D9A85C', { w: 0 }));
        kids.push(CIRC(bx + bw + 18 + i * 7 + (i % 2) * 6, surface - 9 - ((i * 31) % 19), 2.6, '#D9A85C', { w: 0 }));
      }
      kids.push(T(300, 34, press >= 60 ? 'It presses hard, so it sinks deep' : press >= 15 ? 'It presses firmly and sinks a little' : 'It is spread out, so it hardly sinks', { z: 22 }));
      kids.push(T(300, 62, `Pressure = ${v.force} N ÷ ${v.area} cm² = ${num(press, 1)} N per cm²`, { z: 18, w: 600, f: C.p }));
      kids.push(R(96, 254, 408, 34, '#FFFFFF', { r: 17, w: 2, s: '#D8C9AE' }));
      kids.push(T(300, 277, `${v.area} cm² touching the sand${v.area >= 10 ? ' · shares the push' : v.area <= 3 ? ' · presses hard' : ' · presses firmly'}`, { z: 18 }));
      const areaWords = `${v.area} square centimetre${v.area === 1 ? '' : 's'}`;
      const pressWords = `${num(press, 1)} newton${press === 1 ? '' : 's'} per square centimetre`;
      const say = press >= 60
        ? `You are pushing with ${v.force} newtons on ${areaWords}, so the pressure is ${pressWords}. A small area makes the same push press much harder, which is why a nail goes in and a flat hand does not.`
        : press >= 15
          ? `The pressure is ${v.force} divided by ${v.area}, about ${pressWords}. It sinks a little, and the sand holds it up.`
          : `The same ${v.force} newtons is spread over ${areaWords}, so the pressure is only ${pressWords}. A wide area shares the push out, so it hardly sinks.`;
      return { kids, say };
    },
  },
  interest: {
    steppers: true,
    subject: 'social', about: 'A loan shown as bars year by year: yellow is simple interest on the money borrowed, orange is compound interest, which also charges interest on last year\u2019s interest. For credit, loans, bank deposits, interest rates, simple and compound interest, debt traps.',
    sliders: [['P', 'Money borrowed (rupees)', 1000, 10000, 1000, 5000], ['rate', 'Interest each year (%)', 5, 30, 1, 12], ['years', 'Years before you pay back', 1, 10, 1, 5]],
    draw(v) {
      const base = 228, top = 96;
      const slot = v.years <= 2 ? 90 : v.years <= 5 ? 64 : 48, bw = v.years <= 2 ? 30 : v.years <= 5 ? 22 : 16;
      const rupees = (n) => `\u20b9${Math.round(n).toLocaleString('en-IN')}`;
      const marks = [];
      for (let y = 1; y <= v.years; y++) {
        marks.push({ y, flat: v.P * (1 + (v.rate * y) / 100), owed: v.P * Math.pow(1 + v.rate / 100, y) });
      }
      const last = marks[marks.length - 1], sc = (base - top) / last.owed;
      const startX = W / 2 - (v.years * slot) / 2 + (slot - bw * 2 - 4) / 2;
      const borrowedY = base - v.P * sc;
      const kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      // piles of coins on the counter at either end, when the years leave room for them
      if (v.years <= 8) for (const px of [62, 538]) {
        for (let i = 0; i < 3; i++) kids.push(s('ellipse', { cx: px, cy: base - 7 - i * 11, rx: 27 - i * 4, ry: 8, fill: '#ffd166', stroke: INK, 'stroke-width': 2 }));
        kids.push(CIRC(px, base - 44, 12, '#ffd166', { w: 2 }), T(px, base - 37, '\u20b9', { z: 18 }));
      }
      kids.push(R(0, base, W, H - base, '#f3e2c7', { w: 0 }), L(0, base, W, base, '#c9a86a', 3));
      kids.push(T(300, 34, `Borrow ${rupees(v.P)} at ${v.rate}% a year`, { z: 22 }));
      kids.push(R(84, 48, 18, 18, C.y, { w: 2, r: 4 }), T(110, 63, 'simple interest', { z: 18, a: 'start' }));
      kids.push(R(292, 48, 18, 18, C.o, { w: 2, r: 4 }), T(318, 63, 'interest on interest', { z: 18, a: 'start' }));
      // the borrowed amount as a dashed line: everything stacked above it is the extra you pay.
      // Its label sits top-left, where the shortest first-year stacks never reach.
      kids.push(L(16, borrowedY, 584, borrowedY, '#8a6d3b', 2, { 'stroke-dasharray': '7 6' }));
      kids.push(R(16, 78, 220, 28, '#fffdf7', { w: 2, s: '#8a6d3b', r: 14 }));
      kids.push(L(28, 92, 58, 92, '#8a6d3b', 2.5, { 'stroke-dasharray': '6 5' }));
      kids.push(T(66, 99, `borrowed ${rupees(v.P)}`, { z: 18, a: 'start', f: '#7a5c22' }));
      // each year is a pair of coin stacks; the part above the borrowed line is shaded darker,
      // so the interest itself is the bit you can see growing
      const stack = (x, amount, fill) => {
        const h = amount * sc, y = base - h;
        kids.push(R(x, y, bw, h, fill, { w: 2, r: 5 }));
        if (borrowedY > y + 2) kids.push(R(x + 2, y + 2, bw - 4, borrowedY - y - 2, '#7a2e0e', { w: 0, x: { opacity: 0.3 } }));
        for (let cy = base - 13; cy > y + 8; cy -= 13) kids.push(L(x + 2, cy, x + bw - 2, cy, '#00000033', 2));
        return y;
      };
      for (const m of marks) {
        const x = startX + (m.y - 1) * slot;
        const yFlat = stack(x, m.flat, C.y), yOwed = stack(x + bw + 4, m.owed, C.o);
        if (m.y === v.years) {
          for (const [cx, cy] of [[x + bw / 2, yFlat], [x + bw + 4 + bw / 2, yOwed]]) {
            kids.push(CIRC(cx, cy - 13, 13, '#ffd166', { w: 2 }), T(cx, cy - 6, '\u20b9', { z: 18 }));
          }
        }
        // a little calendar page for the year, on the counter
        const cx = x + bw + 2;
        kids.push(R(cx - 15, base + 7, 30, 27, '#fffdf7', { w: 2, r: 4 }), R(cx - 15, base + 7, 30, 8, C.o, { w: 0 }));
        kids.push(T(cx, base + 30, m.y, { z: 18, f: '#4a3a6b' }));
      }
      // what you actually hand back at the end, in the two colours of the stacks
      kids.push(T(292, 286, `simple ${rupees(last.flat)}`, { z: 20, a: 'end', f: '#8a5a00' }));
      kids.push(T(308, 286, `compound ${rupees(last.owed)}`, { z: 20, a: 'start', f: '#b23c17' }));
      const extra = last.owed - v.P, simpleExtra = last.flat - v.P;
      return { kids, say: `You borrow ${rupees(v.P)} at ${v.rate}% a year. After ${v.years} year${v.years === 1 ? '' : 's'} you owe ${rupees(last.owed)}: that is ${rupees(extra)} more than you borrowed. With simple interest you would owe ${rupees(last.flat)}, only ${rupees(simpleExtra)} extra. Compound interest charges interest on last year\u2019s interest too, so the debt grows faster every year${v.rate >= 20 ? '. At a rate as high as this, a small loan can become a debt trap' : ''}.` };
    },
  },
  income: {
    subject: 'social', about: 'Two countries with the same average income but very different shares: ten families in each, and moving the richest family in one shows how an average can hide inequality. For average and per capita income, how income is distributed, and why a country with a fairer share is preferred.',
    sliders: [['rich', 'Richest family in Country B (rupees thousand a year)', 5, 50, 1, 32]],
    draw(v) {
      const base = 236, top = 84, barW = 16, gap = 6, unit = (base - top) / 50;
      const rest = (50 - v.rich) / 9;
      const kids = [
        T(300, 30, 'Two countries, ten families each', { z: 18 }),
        L(40, base, 560, base, INK, 3),
        L(40, base - 5 * unit, 560, base - 5 * unit, '#8a6d3b', 2, { 'stroke-dasharray': '6 6' }),
        T(556, base - 5 * unit - 7, 'average: 5 thousand', { z: 16, w: 600, a: 'end', f: '#8a6d3b' }),
        T(140, 58, 'Country A', { z: 16 }),
        T(440, 58, 'Country B', { z: 16 }),
        T(300, 290, 'rupees in thousands a year', { z: 16, w: 600, f: '#6b5a8a' }),
      ];
      for (let m = 0; m <= 50; m += 10) kids.push(T(34, base - m * unit + 4, m, { a: 'end', z: 16, w: 600, f: '#6b5a8a' }));
      const bars = (x0, vals, colour, label) => {
        vals.forEach((inc, i) => {
          const h = Math.max(1, inc * unit), x = x0 + i * (barW + gap);
          kids.push(R(x, base - h, barW, h, colour, { w: 2 }));
        });
        kids.push(T(x0 + (vals.length * (barW + gap) - gap) / 2, base + 20, label, { z: 16, w: 600, f: '#6b5a8a' }));
      };
      bars(50, Array(10).fill(5), C.b, 'every family: 5');
      bars(350, [v.rich, ...Array(9).fill(rest)], C.o, 'one family much richer');
      const poor = Math.round(rest * 10) / 10;
      return { kids, say: `Both countries have the same average income: 5 thousand rupees a year for each family. In Country A every family earns 5 thousand. In Country B the richest family earns ${v.rich} thousand and the other nine earn ${num(poor, 1)} thousand each. The average is the same, but the money is shared very differently, so a country where income is distributed more equally is the better place to live.` };
    },
  },
  division: {
    subject: 'maths', about: 'Sweets shared into equal groups. One slider sets how many sweets there are and the other sets how many go in each group; the picture shows the whole groups and the sweets left over, so the child sees quotient and remainder. For division, sharing equally, equal groups, remainders, division facts and division word problems.',
    sliders: [['total', 'Sweets to share', 1, 48, 1, 13], ['size', 'Sweets in each group', 2, 8, 1, 4]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'size' ? `${v.size} in each group` : String(v[key])),
    draw(v) {
      const total = v.total, size = v.size, q = Math.floor(total / size), r = total % size;
      const rows = Math.ceil(total / size), cell = Math.min(44, 460 / size, 200 / rows), dot = cell * 0.3;
      const x0 = 300 - (size * cell) / 2 + cell / 2, y0 = 62 + cell / 2;
      const kids = [R(0, 0, W, H, '#f7f3ff', { w: 0 })];
      for (let row = 0; row < rows; row++) kids.push(R(x0 - cell / 2 + 2, y0 + row * cell - cell / 2 + 1, size * cell - 4, cell - 2, row < q ? '#e2f6ee' : '#ffeadf', { w: 0, r: 10 }));
      for (let i = 0; i < total; i++) {
        const row = Math.floor(i / size), col = i % size, leftOver = i >= q * size;
        kids.push(CIRC(x0 + col * cell, y0 + row * cell, dot, leftOver ? C.o : row % 2 ? C.g : C.b, { w: 1.4 }));
      }
      kids.push(T(300, 28, `${total} ÷ ${size} = ${q}${r ? ` remainder ${r}` : ''}`, { z: 24 }));
      kids.push(T(300, 288, r ? `${q} full group${q === 1 ? '' : 's'} of ${size}, and ${r} left over` : `${q} full group${q === 1 ? '' : 's'} of ${size}, with nothing left over`, { z: 15, w: 600, f: r ? '#c2510e' : '#058a68' }));
      const packed = q * size;
      return { kids, say: r
        ? `You share ${total} sweets into groups of ${size}. You make ${q} full group${q === 1 ? '' : 's'}, using ${packed} sweets, and ${r} ${r === 1 ? 'sweet is' : 'sweets are'} left over. ${size} × ${q} = ${packed}, and ${total} − ${packed} = ${r}, so the remainder is ${r}, which is smaller than ${size}.`
        : `You share ${total} sweets into groups of ${size}. You make ${q} full group${q === 1 ? '' : 's'} and nothing is left over, because ${size} × ${q} = ${total}.` };
    },
  },
  peas: {
    subject: 'science', about: 'A cross between two pea plants, drawn as a Punnett square: each parent gives one copy of the tall gene T or the short gene t, and the four boxes show the children. T is dominant over t, so a Tt plant looks tall but can still pass on shortness. For heredity, inheritance, Mendel, pea plants, dominant and recessive traits, F1 and F2, the 3:1 ratio.',
    sliders: [['g1', 'Parent 1 genes', 0, 2, 1, 0], ['g2', 'Parent 2 genes', 0, 2, 1, 0]],
    sliderText: (v, key) => ({ g1: ['TT, tall','Tt, tall','tt, short'], g2: ['TT, tall','Tt, tall','tt, short'] })[key]?.[v[key]] || '',
    draw(v) {
      const copies = [['T', 'T'], ['T', 't'], ['t', 't']], names = ['TT', 'Tt', 'tt'];
      const left = copies[v.g1], right = copies[v.g2], boxes = [];
      for (const a of left) for (const b of right) boxes.push([a, b].sort().join(''));
      const tall = boxes.filter((x) => x.charAt(0) === 'T' || x.charAt(1) === 'T').length;
      const short = 4 - tall;
      const kids = [R(0, 0, 600, 300, '#f7fdf5', { w: 0 })];
      const plant = (cx, base, isTall, size) => {
        const stem = isTall ? size : size * 0.55;
        return [
          L(cx, base, cx, base - stem, '#3f7d3a', 4),
          s('ellipse', { cx: cx - 9, cy: base - stem + 7, rx: 9, ry: 4, fill: '#7bc96f', transform: `rotate(-28 ${cx - 9} ${base - stem + 7})` }),
          s('ellipse', { cx: cx + 9, cy: base - stem + 13, rx: 9, ry: 4, fill: '#7bc96f', transform: `rotate(28 ${cx + 9} ${base - stem + 13})` }),
          CIRC(cx, base - stem - 4, 4, isTall ? '#ffd166' : '#f4a3c8', { w: 1.2 }),
        ];
      };
      const x0 = 150, y0 = 80, cw = 96, ch = 62;
      kids.push(T(300, 28, `Parent 1 ${names[v.g1]} × Parent 2 ${names[v.g2]}`, { z: 21 }));
      kids.push(T(x0 + cw, 56, 'Parent 2 gives', { z: 15, w: 600, f: '#6b5a8a' }));
      kids.push(T(28, 66, 'Parent 1 gives', { z: 15, w: 600, f: '#6b5a8a', a: 'start' }));
      right.forEach((al, j) => kids.push(T(x0 + j * cw + cw / 2, 76, al, { z: 20, f: '#6b4aa8' })));
      left.forEach((al, i) => kids.push(T(x0 - 24, y0 + i * ch + ch / 2 + 7, al, { z: 20, f: '#6b4aa8' })));
      boxes.forEach((g, k) => {
        const i = Math.floor(k / 2), j = k % 2, x = x0 + j * cw, y = y0 + i * ch;
        const isTall = g.charAt(0) === 'T' || g.charAt(1) === 'T';
        kids.push(R(x, y, cw, ch, isTall ? '#e4f7ee' : '#ffe9e2', { w: 2, r: 10 }));
        kids.push(T(x + cw / 2 - 16, y + ch / 2 + 8, g, { z: 21, f: isTall ? '#058a68' : '#c2510e' }));
        kids.push(...plant(x + cw - 18, y + ch - 8, isTall, 26));
      });
      kids.push(T(372, 96, `${tall} tall`, { z: 24, a: 'start', f: '#058a68' }));
      kids.push(T(372, 128, `${short} short`, { z: 24, a: 'start', f: short ? '#c2510e' : '#8a7aa8' }));
      kids.push(T(372, 166, 'T is the tall gene.', { z: 15, w: 600, a: 'start' }));
      kids.push(T(372, 186, 't is the short gene.', { z: 15, w: 600, a: 'start' }));
      kids.push(T(372, 208, 'T hides t, so Tt looks tall.', { z: 15, w: 600, a: 'start', f: '#058a68' }));
      kids.push(T(300, 276, 'Each child gets one letter from each parent, so it has two copies.', { z: 14.5, w: 600, f: '#6b5a8a' }));
      const allCarriers = boxes.every((x) => x === 'Tt');
      const result = tall === 4 ? 'All four have a T, so all four look tall, and none are short.' : tall === 0 ? 'None of the four has a T, so all four are short.' : `${tall} of the four have a T, so ${tall} look tall, and ${short === 1 ? 'one is short' : `${short} are short`}.`;
      return { kids, say: `Parent 1 is ${names[v.g1]} and Parent 2 is ${names[v.g2]}. The four boxes show the children they can make. ${result}${allCarriers ? ' Every child is Tt: tall, but it still carries the short gene and can pass it on.' : ' T hides t, so TT and Tt both look tall; only tt is short.'}` };
    },
  },
  spelling: {
    subject: 'english', about: 'The changes a word goes through when it is made plural or given -ing: add -s, add -es after s, x, ch or sh, turn a consonant+y into -ies, change some f endings to v, double the last letter before -ing, and drop the silent e. For plurals, verb forms, and spelling rules.',
    sliders: [['w', 'Pick a word', 0, 11, 1, 0]],
    draw(v) {
      const rows = [
        ['car', 'cars', 'most words: just add -s', 'One car, two cars. The -s is enough.'],
        ['bus', 'buses', 'after s, x, ch or sh: add -es', 'Say "buss". You cannot hear the ending, so -es adds a beat.'],
        ['box', 'boxes', 'after s, x, ch or sh: add -es', 'The x already hisses, so the ending needs a beat of its own.'],
        ['baby', 'babies', 'a consonant before y: change y to i, add -es', 'The y becomes i, then -es is added.'],
        ['boy', 'boys', 'a vowel before y: just add -s', 'A vowel in front of the y needs no help.'],
        ['leaf', 'leaves', 'some words ending in f: change f to v, add -es', 'The f turns into v and -es follows.'],
        ['run', 'running', 'before -ing: double the last letter', 'Running keeps the u short; "runing" would sound like "rooning".'],
        ['come', 'coming', 'before -ing: drop the silent e', 'The e is doing no work, so it leaves before -ing.'],
        ['walk', 'walked', 'most words: just add -ed for the past', 'The -ed says the action is over.'],
        ['stop', 'stopped', 'after one short vowel and a consonant: double it, add -ed', 'Stopping doubles the p so the o stays short.'],
        ['carry', 'carried', 'a consonant before y: change y to i, add -ed', 'The y becomes i, then -ed is added.'],
        ['play', 'played', 'a vowel before y: just add -ed', 'The y keeps its place after a vowel.'],
      ];
      const [base, out, rule, why] = rows[v.w];
      const card = (x, word, fill, colour) => [R(x, 62, 190, 78, fill, { w: 3, r: 12 }), T(x + 95, 112, word, { z: 30, f: colour })];
      const kids = [
        ...card(40, base, '#fdf6ff', '#3a2560'),
        L(240, 101, 320, 101, INK, 5),
        s('polygon', { points: '330,101 314,91 314,111', fill: INK }),
        ...card(350, out, '#e4f7ee', '#058a68'),
        T(300, 178, 'one', { z: 16, f: '#6b5a8a' }),
        T(445, 178, 'more than one, or -ing', { z: 16, f: '#6b5a8a', w: 600 }),
        T(40, 222, rule, { z: 20, a: 'start', f: '#c2510e' }),
        T(40, 254, why, { z: 16, a: 'start', w: 600, f: '#6b5a8a' }),
      ];
      return { kids, say: `${base} becomes ${out}. ${rule}. ${why}` };
    },
  },
  wordbuild: {
    subject: 'english', about: 'Prefixes that change a word (un-, re-, dis-, pre-, mis-) and contractions that squeeze two words into one with an apostrophe (do not -> don\'t, I am -> I\'m, will not -> won\'t). For prefixes, contractions, apostrophes and word building.',
    sliders: [['w', 'Pick a pair of words', 0, 9, 1, 0]],
    draw(v) {
      const rows = [
        ['un', 'happy', 'unhappy', 'not happy', 'un- means not. It turns a word into its opposite.'],
        ['re', 'build', 'rebuild', 'build again', 're- means again.'],
        ['dis', 'agree', 'disagree', 'not agree', 'dis- means not, or the opposite of.'],
        ['pre', 'pay', 'prepay', 'pay before', 'pre- means before.'],
        ['mis', 'spell', 'misspell', 'spell wrongly', 'mis- means wrongly.'],
        ['do not', "don't", "don't", 'two words joined', 'The o disappears and an apostrophe takes its place.'],
        ['I am', "I'm", "I'm", 'two words joined', 'The a disappears, and the apostrophe marks the gap.'],
        ['can not', "can't", "can't", 'two words joined', 'Two n\'s become one, and the apostrophe marks the gap.'],
        ['will not', "won't", "won't", 'two words joined', 'Will not is the odd one: the vowels change as well.'],
        ['they are', "they're", "they're", 'two words joined', 'The a disappears and the apostrophe stands in for it.'],
      ];
      const [left, right, out, meaning, rule] = rows[v.w];
      const isContraction = left.includes(' ');
      const card = (x, word, fill, colour) => [R(x, 58, 200, 74, fill, { w: 3, r: 12 }), T(x + 100, 106, word, { z: 30, f: colour })];
      const kids = [
        ...card(30, isContraction ? left : right, '#fdf6ff', '#3a2560'),
        L(240, 95, 310, 95, INK, 5),
        s('polygon', { points: '320,95 304,85 304,105', fill: INK }),
        ...card(340, isContraction ? out : `${left}${right}`, '#e4f7ee', '#058a68'),
        T(130, 156, isContraction ? 'two words' : 'the prefix, then the word', { z: 16, f: '#6b5a8a' }),
        T(440, 156, isContraction ? 'one word, with an apostrophe' : meaning, { z: 16, f: '#6b5a8a' }),
        T(30, 200, rule, { z: 20, a: 'start', w: 620, f: '#c2510e' }),
        T(30, 238, isContraction ? `It means the same as "${left}".` : `"${left}${right}" means ${meaning}.`, { z: 16, a: 'start', w: 620, f: '#6b5a8a' }),
      ];
      const say = isContraction
        ? `${left} becomes ${out}, one word instead of two. ${rule}`
        : `${left}${right} means ${meaning}. ${rule}`;
      return { kids, say };
    },
  },
  monsoon: {
    subject: 'social', about: 'The yearly monsoon over India, month by month. In summer the land heats faster than the sea, low pressure forms over the land and moist winds blow in from the sea and bring rain. In winter the sea stays warmer, the pressure is low over the sea and cool, dry winds blow from the land out to sea. For monsoons, seasonal reversal of winds, summer and winter monsoon, unequal heating of land and sea, rainfall, floods and droughts.',
    sliders: [['month', 'Month of the year', 1, 12, 1, 3]],
    draw(v) {
      const m = v.month, names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const summer = m >= 5 && m <= 9, winter = m === 12 || m <= 2;
      const arrow = (x1, y1, x2, y2, col) => { const a = Math.atan2(y2 - y1, x2 - x1); return [L(x1, y1, x2, y2, col, 6), s('polygon', { points: `${x2},${y2} ${x2 - 16 * Math.cos(a - 0.45)},${y2 - 16 * Math.sin(a - 0.45)} ${x2 - 16 * Math.cos(a + 0.45)},${y2 - 16 * Math.sin(a + 0.45)}`, fill: col })]; };
      const badge = (x, y, word, col) => [R(x - 42, y - 20, 84, 40, col, { r: 10, w: 2.5 }), T(x, y + 6, word, { z: 15, f: '#fff' })];
      const kids = [R(0, 0, W, H, '#eaf6ff', { w: 0 }), R(0, 150, 300, 150, '#8ecae6', { w: 0 }), s('path', { d: 'M 300 150 L 600 150 L 600 300 L 300 300 Z', fill: '#e8dcc0', stroke: INK, 'stroke-width': 2 })];
      for (let k = 0; k < 4; k++) kids.push(s('path', { d: `M 20 ${176 + k * 26} q 18 -8 36 0 t 36 0`, stroke: '#5aa9cc', 'stroke-width': 2.5, fill: 'none' }));
      kids.push(s('path', { d: 'M 330 150 L 380 116 L 426 150 Z', fill: '#cbb98a', stroke: INK, 'stroke-width': 2 }), s('path', { d: 'M 500 150 L 548 126 L 590 150 Z', fill: '#cbb98a', stroke: INK, 'stroke-width': 2 }));
      kids.push(T(110, 286, 'SEA', { a: 'start', z: 15, f: '#0b4a6f' }), T(470, 286, 'LAND', { a: 'end', z: 15, f: '#5b4a2a' }));
      if (summer) {
        kids.push(...badge(110, 60, 'HIGH', '#3a86ff'), ...badge(470, 60, 'LOW', '#c0392b'));
        kids.push(...arrow(110, 190, 390, 190, '#1f63d9'));
        kids.push(CIRC(452, 126, 26, '#ffffff', { s: '#9fb8cc', w: 2.5 }), CIRC(490, 118, 32, '#ffffff', { s: '#9fb8cc', w: 2.5 }), CIRC(526, 128, 24, '#ffffff', { s: '#9fb8cc', w: 2.5 }), R(442, 140, 96, 16, '#ffffff', { w: 0 }));
        for (let k = 0; k < 4; k++) kids.push(L(462 + k * 22, 154, 458 + k * 22, 174, '#1f63d9', 3));
        kids.push(T(300, 222, 'moist wind from the sea', { z: 14, w: 600, f: '#1f63d9' }));
      } else if (winter) {
        kids.push(...badge(110, 60, 'LOW', '#c0392b'), ...badge(470, 60, 'HIGH', '#3a86ff'));
        kids.push(...arrow(410, 190, 130, 190, '#c2510e'));
        kids.push(T(300, 222, 'cool, dry wind from the land', { z: 14, w: 600, f: '#c2510e' }));
      } else {
        kids.push(T(300, 90, 'winds are light and changing', { z: 15, w: 600, f: '#6b5a8a' }));
        kids.push(...arrow(150, 180, 260, 180, '#9b8db8'), ...arrow(460, 202, 350, 202, '#9b8db8'));
      }
      const phase = summer ? 'summer monsoon' : winter ? 'winter monsoon' : 'between the monsoons';
      kids.push(T(16, 30, `${names[m - 1]}: ${phase}`, { a: 'start', z: 18 }));
      const say = summer
        ? `In ${names[m - 1]} the land is hotter than the sea, so the air over the land rises and low pressure forms there. Moist winds blow from the sea towards the land and bring rain.`
        : winter
          ? `In ${names[m - 1]} the sea is warmer than the land, so the air rises over the sea and pressure is low there. Cool, dry winds blow from the land out to sea, so there is little rain.`
          : `In ${names[m - 1]} the land and the sea are close in temperature, so the winds are light and are changing direction. This is between the two monsoons.`;
      return { kids, say };
    },
  },
  wordorder: {
    subject: 'english', about: 'Word order in an English sentence: who, then what they do, then where or when. Swapping the subject and the doer changes the meaning. For sentences, word order, grammar.',
    sliders: [['w', 'Pick a sentence', 0, 7, 1, 0]],
    draw(v) {
      const rows = [
        ['The dog', 'chased', 'the cat', 'Who does it comes first: the dog chases, the cat is chased.'],
        ['The cat', 'chased', 'the dog', 'Swap them and the meaning swaps too.'],
        ['Riya', 'reads', 'a book', 'The person, then the action, then the thing.'],
        ['The bird', 'sings', 'in the tree', 'A place can come last.'],
        ['We', 'eat', 'mangoes', 'The doer, the doing, the thing done.'],
        ['The sun', 'shines', 'in the sky', 'English sentences usually go this way round.'],
        ['Aman', 'kicked', 'the ball', 'Subject, verb, object: the usual order.'],
        ['The cow', 'grazes', 'in the field', 'Even a long sentence keeps this order.'],
      ];
      const [who, what, rest, why] = rows[v.w];
      const box = (x, text, fill, colour, z) => [R(x, 70, 160, 64, fill, { w: 3, r: 12 }), T(x + 80, 112, text, { z, f: colour })];
      const kids = [
        ...box(30, who, '#fdf6ff', '#3a2560', 28),
        ...box(210, what, '#fff5e6', '#c2510e', 28),
        ...box(390, rest, '#e4f7ee', '#058a68', 28),
        T(110, 158, 'who', { z: 16, f: '#6b5a8a' }),
        T(290, 158, 'does what', { z: 16, f: '#6b5a8a' }),
        T(470, 158, rest.startsWith('the ') ? 'the thing done' : 'where it happens', { z: 16, f: '#6b5a8a' }),
        T(30, 210, 'Subject, then verb, then the rest.', { z: 18, a: 'start', f: '#c2510e' }),
        T(30, 242, why, { z: 15, a: 'start', w: 600, f: '#6b5a8a' }),
      ];
      return { kids, say: `${who} ${what} ${rest}. ${why}` };
    },
  },
  opposites: {
    subject: 'english', about: 'Pairs of words that mean the opposite, and the prepositions in, on, under and behind that say where something is. For opposites, prepositions, describing words.',
    sliders: [['w', 'Pick a pair', 0, 5, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ w: ['big and small', 'hot and cold', 'fast and slow', 'light and heavy', 'in and out', 'on and under'] })[key]?.[v[key]] ?? String(v[key]),
    draw(v) {
      const rows = [
        ['big', 'small', 'A big elephant, a small mouse.', null],
        ['hot', 'cold', 'Hot tea, cold ice.', null],
        ['fast', 'slow', 'A fast train, a slow bullock cart.', null],
        ['light', 'heavy', 'A light feather, a heavy stone.', null],
        ['in', 'out', 'The cat is in the box, then out of it.', 'in'],
        ['on', 'under', 'The cat sits on the table, then under it.', 'on'],
      ];
      const [a, b, line, where] = rows[v.w];
      const kids = [];
      const card = (x, word, fill, colour) => [R(x, 60, 200, 70, fill, { w: 3, r: 12 }), T(x + 100, 106, word, { z: 28, f: colour })];
      kids.push(...card(30, a, '#fdf6ff', '#3a2560'));
      kids.push(T(230, 106, '↔', { z: 24 }));
      kids.push(...card(280, b, '#e4f7ee', '#058a68'));
      if (where) {
        // a table drawn in perspective, with the object above it or beneath it, so in/on/under can be seen
        const onTop = where === 'on';
        kids.push(R(120, 210, 200, 16, '#c99a5b', { w: 2, r: 4 }));
        kids.push(T(220, 186, onTop ? 'on' : 'under', { z: 18, f: '#c2510e' }));
        kids.push(onTop ? R(190, 178, 60, 32, '#8a5a2b', { w: 2, r: 6 }) : R(140, 232, 60, 32, '#8a5a2b', { w: 2, r: 6 }));
      }
      kids.push(T(30, where ? 262 : 190, line, { z: 15, a: 'start', w: 620, f: '#6b5a8a' }));
      return { kids, say: `${a} and ${b} are opposites. ${line}` };
    },
  },
  loom: {
    subject: 'science', about: 'A loom that weaves cloth: vertical warp threads and rows of horizontal weft thread crossing over one thread and under the next. For weaving, the warp and weft, handloom cloth, plain and basket weave, and how thread becomes fabric.',
    sliders: [['row', 'Rows of thread woven', 0, 8, 1, 0], ['over', 'Threads crossing: one or two at a time', 1, 2, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => (key === 'over' ? (v.over === 1 ? 'one thread at a time' : 'two threads at a time') : String(v[key])),
    draw(v) {
      const woven = v.row, group = v.over, cols = 8, rows = 8, cw = 40, rh = 24, x0 = 140, y0 = 64;
      const kids = [R(0, 0, W, H, '#fbfdff', { w: 0 })];
      kids.push(T(16, 24, 'Warp: threads up and down', { z: 14, a: 'start', f: '#1d4ed8' }));
      kids.push(T(16, 46, 'Weft: thread side to side', { z: 14, a: 'start', f: '#c2510e' }));
      kids.push(R(x0 - 8, y0 - 8, cols * cw + 16, rows * rh + 16, '#f2ecff', { w: 2, s: '#d9cfef', r: 8 }));
      for (let c = 0; c < cols; c++) { const x = x0 + (c + 0.5) * cw; kids.push(L(x, y0, x, y0 + rows * rh, '#3a86ff', 7)); }
      const overCell = (r, c) => (group === 2 ? (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0 : (r + c) % 2 === 0);
      for (let r = 0; r < woven; r++) {
        const y = y0 + (r + 0.5) * rh;
        for (let c = 0; c < cols; c++) {
          if (!overCell(r, c)) continue;
          const left = x0 + c * cw - (c === 0 ? 0 : 3), right = x0 + (c + 1) * cw + (c === cols - 1 ? 0 : 3);
          kids.push(L(left, y, right, y, '#ff7a59', 9));
        }
      }
      // a small shuttle and an arrow show where the next row of weft will go
      if (woven < rows) {
        const ny = y0 + (woven + 0.5) * rh;
        kids.push(R(x0 - 34, ny - 7, 20, 14, '#ff7a59', { w: 2, r: 4 }));
        kids.push(s('path', { d: `M ${x0 - 10} ${ny} l -8 -5 l 0 10 Z`, fill: '#ff7a59' }));
        kids.push(T(x0 - 38, ny + 4, 'shuttle', { z: 16, a: 'end', f: '#c2510e' }));
      }
      kids.push(T(16, y0 + rows * rh + 34, `${woven} of ${rows} rows woven`, { z: 15, a: 'start', f: '#2a1a4a' }));
      const cloth = group === 2 ? 'Two threads cross together, so the marks are bigger: this is a basket weave.' : 'Each row goes over one thread and under the next, so the threads lock together: this is plain weave.';
      let say = `The up-and-down threads are the warp. The side-to-side thread is the weft. ${cloth}`;
      if (woven === 0) say = 'The up-and-down threads are the warp. The side-to-side thread is the weft. Slide to send the weft across: over one thread, under the next.';
      else if (woven === rows) say = `All ${rows} rows are woven. The warp and the weft have locked together into one piece of cloth. ${cloth}`;
      else say = `${woven} of ${rows} rows are woven. ${cloth}`;
      return { kids, say };
    },
  },
  river: {
    subject: 'science', about: 'A river from its source in the hills to the sea: a small stream grows as tributaries join, flows past fields and forests, can be blocked by a dam and its reservoir, and splits into a delta at the sea. For the journey of a river, tributaries, dams and deltas.',
    sliders: [['stage', 'How far the river has travelled', 1, 5, 1, 1]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ stage: ['the source', 'tributaries join', 'fields and forests', 'dam and reservoir', 'delta and sea'] })[key]?.[v[key] - 1] ?? String(v[key]),
    draw(v) {
      const kids = [R(0, 0, W, H, '#dff3ff', { w: 0 })];
      kids.push(s('polygon', { points: '10,226 120,74 230,226', fill: '#9dbfa5', stroke: INK, 'stroke-width': 2 }));
      kids.push(T(146, 100, 'hills', { z: 16, a: 'start', f: '#3d5a44' }));
      kids.push(R(492, 206, 108, 94, '#a9def9', { w: 0 }));
      kids.push(T(548, 250, 'sea', { z: 16, a: 'end', f: '#1d4ed8' }));
      kids.push(s('path', { d: 'M 118 150 Q 230 168 320 182 T 500 224', fill: 'none', stroke: '#0077b6', 'stroke-width': 7 + v.stage * 1.4, 'stroke-linecap': 'round' }));
      if (v.stage >= 2) {
        kids.push(L(214, 112, 268, 172, '#4cc9f0', 6, { 'stroke-linecap': 'round' }));
        kids.push(L(300, 240, 268, 172, '#4cc9f0', 6, { 'stroke-linecap': 'round' }));
        kids.push(T(268, 116, 'tributary', { z: 15, f: '#0077b6' }));
      }
      if (v.stage >= 3) {
        for (let i = 0; i < 4; i++) kids.push(R(300 + i * 26, 208 + (i % 2) * 8, 14, 16, '#7ac74f', { w: 1, r: 2 }));
        kids.push(T(352, 252, 'fields and forests', { z: 15, f: '#2f6b2f' }));
      }
      if (v.stage === 4) {
        kids.push(s('ellipse', { cx: 392, cy: 176, rx: 34, ry: 15, fill: '#a9def9', stroke: INK, 'stroke-width': 2 }));
        kids.push(R(408, 156, 14, 58, '#8d99ae', { w: 2, r: 2 }));
        kids.push(T(392, 148, 'reservoir', { z: 15, f: '#0077b6' }));
        kids.push(T(415, 236, 'dam', { z: 15, f: '#3d3d3d' }));
      }
      if (v.stage === 5) {
        for (const dy of [-14, 0, 14]) kids.push(L(470, 214, 516, 224 + dy, '#0077b6', 4));
        kids.push(CIRC(506, 198, 5, '#2f6b2f', { w: 1 }), CIRC(520, 210, 5, '#2f6b2f', { w: 1 }));
        kids.push(T(492, 176, 'delta and mangroves', { z: 15, f: '#2f6b2f', a: 'middle' }));
      }
      const at = [[118, 150], [268, 172], [352, 194], [392, 200], [498, 222]][v.stage - 1];
      kids.push(CIRC(at[0], at[1], 9, '#ff7a59', { w: 3 }));
      kids.push(T(16, 274, `${v.stage} of 5: ${['source', 'tributaries join', 'fields and forests', 'dam and reservoir', 'delta and sea'][v.stage - 1]}`, { z: 14, a: 'start', f: '#2a1a4a' }));
      const say = [
        'High in the hills the river begins as a small stream, fed by rain.',
        'Small streams join the river along the way. These tributaries make it wider and stronger.',
        'The river flows through fields and forests, giving water to plants, animals and people.',
        'A dam is a giant wall across the river. It stores water in a reservoir for drinking, crops and electricity.',
        'Near the sea the river splits into many small streams and makes a delta, where mangroves grow.',
      ][v.stage - 1];
      return { kids, say };
    },
  },
  lifecycle: {
    subject: 'science', about: 'The life cycle of a frog, a mosquito, a silk moth or a bean plant, one stage at a time: egg, young, pupa or flower, then the adult that lays eggs or makes seeds. For life cycles, eggs and young, tadpoles, larvae and caterpillars, cocoons, seeds and germination, and how some young look nothing like the adult.',
    sliders: [['creature', 'Choose the living thing', 0, 3, 1, 0], ['stage', 'Move through its life', 0, 3, 1, 0]],
    dynamicSliders: (p) => [['creature', 'Choose the living thing', 0, 3, 1, (p && p.creature) || 0], ['stage', 'Move through its life', 0, 3, 1, 0]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => {
      const creatures = ['Frog', 'Mosquito', 'Silk moth', 'Bean plant'];
      const stages = [['egg', 'tadpole', 'froglet', 'adult frog'], ['egg', 'larva', 'pupa', 'adult mosquito'], ['egg', 'caterpillar', 'cocoon', 'adult moth'], ['seed', 'sprout', 'young plant', 'plant with seeds']];
      if (key === 'creature') return creatures[v.creature] || '';
      if (key === 'stage') return (stages[v.creature] || stages[0])[v.stage] || '';
      return String(v[key]);
    },
    draw(v) {
      const names = ['Frog', 'Mosquito', 'Silk moth', 'Bean plant'];
      const c = Math.max(0, Math.min(3, v.creature | 0)), k = Math.max(0, Math.min(3, v.stage | 0));
      const kids = [R(0, 0, W, H, '#fffdf6', { w: 0 })];
      const stageNames = [
        ['egg', 'tadpole', 'froglet', 'adult frog'],
        ['egg', 'larva', 'pupa', 'adult mosquito'],
        ['egg', 'caterpillar', 'cocoon', 'adult moth'],
        ['seed', 'sprout', 'young plant', 'plant with seeds'],
      ][c];
      kids.push(T(20, 30, names[c], { z: 22, a: 'start' }));
      kids.push(T(580, 30, `step ${k + 1} of 4`, { z: 15, a: 'end', f: '#6b5a8a' }));
      const cw = 128, gap = 16, x0 = 18, y0 = 48, chh = 168;
      const inWater = c === 0 || c === 1;
      const icon = (i, cx, cy) => {
        const out = [];
        if (inWater) { out.push(R(cx - 52, cy + 34, 104, 26, '#bfe6ff', { w: 0 })); out.push(L(cx - 52, cy + 34, cx + 52, cy + 34, '#7cc4ea', 2)); }
        else if (c === 2) { out.push(L(cx - 48, cy + 34, cx + 48, cy + 30, '#8a6d3b', 5)); }
        else { out.push(s('ellipse', { cx, cy: cy + 44, rx: 52, ry: 12, fill: '#cde8b5', stroke: '#7aa85a', 'stroke-width': 2 })); }
        if (c === 0) {
          if (i === 0) { for (const [dx, dy] of [[-16, -4], [0, -12], [16, -4], [-8, 10], [8, 10]]) { out.push(CIRC(cx + dx, cy + dy, 9, '#e8f6ff', { s: '#4a7fa5', w: 2 })); out.push(CIRC(cx + dx, cy + dy, 3, '#2a1a4a', { w: 0 })); } }
          else if (i === 1) { out.push(s('ellipse', { cx: cx - 6, cy, rx: 20, ry: 13, fill: '#5b6b4a', stroke: INK, 'stroke-width': 2 })); out.push(s('path', { d: `M ${cx + 12} ${cy} q 12 -10 24 0 q 10 8 22 -2`, fill: 'none', stroke: '#5b6b4a', 'stroke-width': 5, 'stroke-linecap': 'round' })); out.push(CIRC(cx - 10, cy - 4, 3, INK, { w: 0 })); }
          else if (i === 2) { out.push(CIRC(cx, cy, 16, '#6f9e4a', { s: INK, w: 2 })); out.push(CIRC(cx - 8, cy - 8, 5, '#6f9e4a', { s: INK, w: 1.5 })); out.push(CIRC(cx + 8, cy - 8, 5, '#6f9e4a', { s: INK, w: 1.5 })); out.push(L(cx - 14, cy + 10, cx - 26, cy + 24, '#6f9e4a', 4)); out.push(L(cx + 14, cy + 10, cx + 26, cy + 24, '#6f9e4a', 4)); out.push(s('path', { d: `M ${cx + 16} ${cy + 4} q 14 4 20 12`, fill: 'none', stroke: '#6f9e4a', 'stroke-width': 4 })); }
          else { out.push(s('ellipse', { cx, cy: cy + 2, rx: 24, ry: 17, fill: '#6f9e4a', stroke: INK, 'stroke-width': 2 })); out.push(CIRC(cx - 11, cy - 14, 7, '#6f9e4a', { s: INK, w: 2 })); out.push(CIRC(cx + 11, cy - 14, 7, '#6f9e4a', { s: INK, w: 2 })); out.push(CIRC(cx - 11, cy - 14, 3, INK, { w: 0 })); out.push(CIRC(cx + 11, cy - 14, 3, INK, { w: 0 })); out.push(L(cx - 20, cy + 14, cx - 38, cy + 30, '#6f9e4a', 5)); out.push(L(cx + 20, cy + 14, cx + 38, cy + 30, '#6f9e4a', 5)); out.push(L(cx - 24, cy + 6, cx - 42, cy + 10, '#6f9e4a', 4)); out.push(L(cx + 24, cy + 6, cx + 42, cy + 10, '#6f9e4a', 4)); }
        } else if (c === 1) {
          if (i === 0) { for (let j = 0; j < 5; j++) out.push(s('ellipse', { cx: cx - 30 + j * 15, cy: cy + 28 - (j % 2) * 3, rx: 4, ry: 8, fill: '#3d3d3d', stroke: INK, 'stroke-width': 1 })); }
          else if (i === 1) { out.push(s('path', { d: `M ${cx - 34} ${cy} q 10 -14 20 0 q 10 14 20 0 q 10 -14 20 0`, fill: 'none', stroke: '#3d3d3d', 'stroke-width': 7, 'stroke-linecap': 'round' })); out.push(CIRC(cx - 36, cy, 8, '#3d3d3d', { w: 0 })); out.push(CIRC(cx - 36, cy, 3, '#fff', { w: 0 })); }
          else if (i === 2) { out.push(s('path', { d: `M ${cx - 4} ${cy - 22} q 18 6 14 26 q -3 14 -18 10 q -12 -4 -6 -18 q 4 -8 10 -18 Z`, fill: '#8a6d3b', stroke: INK, 'stroke-width': 2 })); }
          else { out.push(s('ellipse', { cx: cx - 16, cy: cy - 6, rx: 18, ry: 8, fill: '#cfe8f7', stroke: INK, 'stroke-width': 1.5 })); out.push(s('ellipse', { cx: cx + 16, cy: cy - 6, rx: 18, ry: 8, fill: '#cfe8f7', stroke: INK, 'stroke-width': 1.5 })); out.push(L(cx, cy - 8, cx, cy + 22, '#3d3d3d', 6)); out.push(CIRC(cx, cy - 12, 6, '#3d3d3d', { w: 0 })); for (const dx of [-14, -6, 6, 14]) out.push(L(cx, cy + 4, cx + dx, cy + 26, '#3d3d3d', 2)); out.push(L(cx, cy - 18, cx - 10, cy - 30, '#3d3d3d', 2)); out.push(L(cx, cy - 18, cx + 10, cy - 30, '#3d3d3d', 2)); }
        } else if (c === 2) {
          if (i === 0) { out.push(s('ellipse', { cx: cx - 20, cy: cy + 10, rx: 26, ry: 14, fill: '#8fbf6a', stroke: '#5f8f3a', 'stroke-width': 2 })); for (const [dx, dy] of [[0, -6], [10, 2], [-10, 4], [16, -8], [-16, -2]]) out.push(CIRC(cx - 20 + dx, cy + 6 + dy, 4, '#f2e3c0', { s: INK, w: 1 })); }
          else if (i === 1) { for (let j = 0; j < 5; j++) out.push(CIRC(cx - 28 + j * 13, cy - (j % 2) * 5, 10, j === 0 ? '#f2e3c0' : '#e8d9a8', { s: INK, w: 1.5 })); for (let j = 0; j < 4; j++) out.push(L(cx - 28 + j * 13, cy + 8, cx - 30 + j * 13, cy + 18, '#6b5a3a', 2)); out.push(CIRC(cx - 28, cy - 2, 2, INK, { w: 0 })); }
          else if (i === 2) { out.push(s('ellipse', { cx, cy, rx: 20, ry: 30, fill: '#f3e7c9', stroke: INK, 'stroke-width': 2 })); for (let j = -2; j <= 2; j++) out.push(s('path', { d: `M ${cx - 16} ${cy + j * 11} q 16 ${j % 2 ? -6 : 6} 32 0`, fill: 'none', stroke: '#c9b48a', 'stroke-width': 2 })); }
          else { out.push(s('ellipse', { cx: cx - 20, cy: cy - 6, rx: 26, ry: 20, fill: '#f6ecd4', stroke: INK, 'stroke-width': 2 })); out.push(s('ellipse', { cx: cx + 20, cy: cy - 6, rx: 26, ry: 20, fill: '#f6ecd4', stroke: INK, 'stroke-width': 2 })); out.push(s('ellipse', { cx, cy, rx: 9, ry: 24, fill: '#a87f4a', stroke: INK, 'stroke-width': 2 })); out.push(L(cx, cy - 24, cx - 8, cy - 36, '#a87f4a', 2)); out.push(L(cx, cy - 24, cx + 8, cy - 36, '#a87f4a', 2)); }
        } else {
          if (i === 0) { out.push(s('ellipse', { cx, cy, rx: 20, ry: 14, fill: '#b07a3c', stroke: INK, 'stroke-width': 2 })); out.push(s('path', { d: `M ${cx - 4} ${cy + 12} q -2 14 -10 18`, fill: 'none', stroke: '#f2e3c0', 'stroke-width': 4 })); out.push(s('path', { d: `M ${cx + 4} ${cy + 12} q 2 14 10 18`, fill: 'none', stroke: '#f2e3c0', 'stroke-width': 4 })); }
          else if (i === 1) { out.push(L(cx, cy + 34, cx, cy - 6, '#4f8a3a', 5)); out.push(s('path', { d: `M ${cx} ${cy - 4} q -26 -6 -30 -22 q 24 0 30 14 Z`, fill: '#7ac74f', stroke: '#4f8a3a', 'stroke-width': 2 })); out.push(s('path', { d: `M ${cx} ${cy - 4} q 26 -6 30 -22 q -24 0 -30 14 Z`, fill: '#7ac74f', stroke: '#4f8a3a', 'stroke-width': 2 })); }
          else if (i === 2) { out.push(L(cx, cy + 44, cx, cy - 22, '#4f8a3a', 6)); for (const [dy, dir] of [[-14, -1], [-2, 1], [10, -1], [22, 1]]) out.push(s('path', { d: `M ${cx} ${cy + dy} q ${dir * 24} -8 ${dir * 30} -18 q -22 -2 -30 10 Z`, fill: '#7ac74f', stroke: '#4f8a3a', 'stroke-width': 2 })); out.push(CIRC(cx, cy - 30, 9, '#ffd166', { s: '#c99a00', w: 2 })); for (let j = 0; j < 6; j++) { const a = j * 60 * Math.PI / 180; out.push(CIRC(cx + Math.cos(a) * 9, cy - 30 + Math.sin(a) * 9, 3, '#ff9f1c', { w: 0 })); } }
          else { out.push(L(cx, cy + 46, cx, cy - 18, '#4f8a3a', 6)); for (const [dy, dir] of [[-10, -1], [2, 1], [14, -1], [26, 1]]) out.push(s('path', { d: `M ${cx} ${cy + dy} q ${dir * 22} -8 ${dir * 28} -18 q -20 -2 -28 10 Z`, fill: '#7ac74f', stroke: '#4f8a3a', 'stroke-width': 2 })); out.push(s('ellipse', { cx: cx + 26, cy: cy - 6, rx: 8, ry: 22, fill: '#8fd16a', stroke: '#4f8a3a', 'stroke-width': 2, transform: `rotate(24 ${cx + 26} ${cy - 6})` })); for (let j = -1; j <= 1; j++) out.push(CIRC(cx + 20 + j * 5, cy - 12 + j * 12, 3, '#2f6b2f', { w: 0 })); }
        }
        return out;
      };
      for (let i = 0; i < 4; i++) {
        const bx = x0 + i * (cw + gap), cx = bx + cw / 2, cy = y0 + 84;
        kids.push(R(bx, y0, cw, chh, i === k ? '#fff2d6' : '#fbf8f0', { w: i === k ? 4 : 2, s: i === k ? C.o : '#e3dccb', r: 14 }));
        kids.push(...icon(i, cx, cy));
        kids.push(T(cx, y0 + chh - 12, stageNames[i], { z: 15, f: i === k ? INK : '#8a7fa0' }));
        if (i < 3) kids.push(T(bx + cw + gap / 2, cy + 6, '\u203A', { z: 26, f: '#b9aed0' }));
      }
      const tail = (c === 0 || c === 1 || c === 2) ? ' The young looks nothing like the adult: it changes form completely, and that is called metamorphosis.' : ' The new seed can grow into another plant, so the cycle never stops.';
      const sayText = [
        ['A frog begins as an egg in a jelly-like mass in water. Many eggs are laid together, so some survive.',
          'The egg hatches into a tadpole. It lives in water, breathes with gills and swims with a long tail.',
          'The tadpole grows legs and its tail shrinks. It is now a froglet that can hop out of the water.',
          'The adult frog has no tail. It breathes with lungs and lays eggs, so the cycle begins again.'],
        ['A female mosquito lays her eggs on still water. They float together in a small raft.',
          'Each egg hatches into a larva that wriggles in the water. It comes to the surface to breathe.',
          'The larva becomes a pupa. It does not feed now; it is changing inside.',
          'The pupa splits open and an adult mosquito flies out. The cycle starts again with new eggs.'],
        ['The female silk moth lays many tiny eggs on a leaf.',
          'The egg hatches into a caterpillar. It eats leaves and grows fast, shedding its skin as it grows.',
          'The caterpillar spins a silk thread around itself and becomes a pupa inside a cocoon.',
          'The adult moth comes out of the cocoon, mates and lays eggs. The silk we use is the cocoon.'],
        ['A bean seed holds a tiny plant and its own food. It waits for water and warmth.',
          'The seed takes in water and sprouts. A root grows down and a shoot comes up with two leaves.',
          'The young plant grows more leaves and a flower. The flower can make new seeds.',
          'The flower becomes a pod full of seeds. The seeds fall and new plants grow, so the cycle repeats.'],
      ][c][k];
      const full = sayText + (k === 3 ? tail : ''), lines = [];
      let rest = full;
      while (rest && lines.length < 3) {
        if (rest.length <= 78) { lines.push(rest); rest = ''; break; }
        const cut = rest.slice(0, 78).replace(/\s+\S*$/, '');
        lines.push(cut); rest = rest.slice(cut.length).trim();
      }
      if (rest) lines[lines.length - 1] = lines[lines.length - 1].replace(/[,;]?$/, '') + ' ...';
      lines.forEach((ln, j) => kids.push(T(20, 240 + j * 20, ln, { z: 14, a: 'start', f: j === 2 ? '#6b5a8a' : '#2a1a4a', w: 600 })));
      return { kids, say: full };
    },
  },
  reflex: {
    subject: 'science', about: 'A hand touches a hot pan: one signal turns back at the spinal cord (a reflex) while a longer route carries the news up to the brain, so the hand pulls away before the brain knows. For reflex actions, the reflex arc, nerve impulses, neurons, the spinal cord and the brain as the coordinating centre.',
    sliders: [['t', 'Signal on its way (0 to 100)', 0, 100, 1, 0]],
    draw(v) {
      const rp = [[128, 150], [280, 150], [430, 150]];
      const bp = [[128, 166], [280, 166], [280, 112], [290, 82], [300, 112], [300, 166], [430, 166]];
      const seglen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
      const total = (pts) => { let n = 0; for (let i = 1; i < pts.length; i++) n += seglen(pts[i - 1], pts[i]); return n; };
      const along = (pts, d) => {
        let rem = Math.max(0, d);
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], sg = seglen(a, b);
          if (rem <= sg) { const k = sg ? rem / sg : 0; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
          rem -= sg;
        }
        return pts[pts.length - 1];
      };
      const rlen = total(rp), blen = total(bp), dist = (v.t / 100) * blen;
      const [rx, ry] = along(rp, Math.min(dist, rlen));
      const [bx, by] = along(bp, Math.min(dist, blen));
      const home = dist >= rlen;
      const kids = [];
      kids.push(R(38, 150, 60, 46, '#5b5b70', { r: 6 }), L(38, 173, 18, 173, INK, 6));
      for (let i = 0; i < 3; i++) kids.push(s('path', { d: `M ${50 + i * 18} 146 q 6 -10 0 -20 q -6 -10 0 -18`, fill: 'none', stroke: C.o, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.85 }));
      kids.push(T(68, 216, 'hot pan', { z: 16, f: '#6b5a8a' }));
      kids.push(R(270, 118, 40, 132, '#ece4f8', { r: 18 }), T(290, 268, 'spinal cord', { z: 15, f: '#6b5a8a' }));
      kids.push(CIRC(290, 72, 26, '#f6c9d6'), T(322, 78, 'brain', { z: 15, a: 'start', f: '#6b5a8a' }));
      kids.push(R(428, 138, 96, 28, home ? '#bfe9d2' : '#f0c39b', { r: 14 }), CIRC(530, 152, 17, home ? '#bfe9d2' : '#f0c39b'));
      kids.push(T(478, 124, 'muscle', { z: 15, f: '#6b5a8a' }));
      kids.push(s('polyline', { points: rp.map((p) => p.join(',')).join(' '), fill: 'none', stroke: C.o, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.9 }));
      kids.push(s('polyline', { points: bp.map((p) => p.join(',')).join(' '), fill: 'none', stroke: C.b, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.85 }));
      kids.push(CIRC(120, 158, 9, C.y), T(132, 202, 'receptor', { z: 14, a: 'start', f: '#6b5a8a' }));
      kids.push(CIRC(rx, ry, 8, C.o), CIRC(bx, by, 8, C.b));
      kids.push(CIRC(26, 36, 7, C.o), T(42, 41, 'reflex: turns back at the spinal cord', { z: 15, a: 'start', w: 600 }));
      kids.push(CIRC(26, 62, 7, C.b), T(42, 67, 'long way: up to the brain', { z: 15, a: 'start', w: 600 }));
      if (home) kids.push(T(470, 194, 'the hand is already back', { z: 16, f: '#058a68' }));
      let say;
      if (dist < 152) say = 'The signal is still travelling from the fingertip.';
      else if (dist < 237) say = 'The reflex signal has turned back at the spinal cord, while the brain route is still climbing.';
      else if (dist < rlen) say = 'The brain has the news now, but the hand has not pulled back yet.';
      else say = 'The hand has already pulled back: the reflex is quicker because the signal turns back at the spinal cord instead of going all the way to the brain.';
      return { kids, say };
    },
  },
  reactivity: {
    subject: 'science', about: 'A metal strip is dropped into a beaker of cold water, hot water, dilute acid or copper sulphate solution. Sodium fizzes violently even in cold water, magnesium needs hot water, magnesium, zinc and iron fizz in acid, copper and silver do nothing, and a metal above copper pushes copper out of copper sulphate so the blue fades and a brown coat forms. For the reactivity series, metals reacting with water and acids, and displacement reactions.',
    sliders: [['metal', 'Metal', 0, 5, 1, 0], ['liquid', 'Liquid', 0, 3, 1, 0]],
    // Both positions are a choice of substance, so the chip prints the substance, never the index.
    sliderText: (v, key) => ({
      metal: ['sodium', 'magnesium', 'zinc', 'iron', 'copper', 'silver'][v.metal],
      liquid: ['cold water', 'hot water', 'dilute acid', 'copper sulphate'][v.liquid],
    }[key] || ''),
    draw(v) {
      const metalList = [
        { name: 'sodium', sym: 'Na', rank: 0 },
        { name: 'magnesium', sym: 'Mg', rank: 1 },
        { name: 'zinc', sym: 'Zn', rank: 2 },
        { name: 'iron', sym: 'Fe', rank: 3 },
        { name: 'copper', sym: 'Cu', rank: 4 },
        { name: 'silver', sym: 'Ag', rank: 5 },
      ];
      const liquidNames = ['cold water', 'hot water', 'dilute acid', 'copper sulphate solution'];
      const met = metalList[v.metal], liq = v.liquid;
      let kind, head, sub;
      if (liq === 3) {
        if (met.rank < 4) {
          kind = 'displace';
          head = `${met.name} pushes copper out of the solution`;
          sub = `${met.name} is more reactive than copper, so it takes the copper's place. The blue colour fades and a brown coat of copper forms on the metal.`;
        } else {
          kind = 'none';
          head = `${met.name} cannot push copper out`;
          sub = `${met.name} is less reactive than copper, so it cannot take the copper's place. The blue solution stays as it is.`;
        }
      } else if (liq === 0) {
        if (met.name === 'sodium') { kind = 'violent'; head = 'Sodium reacts violently with cold water'; sub = 'Sodium fizzes and darts about on the surface, and may catch fire. It is stored in kerosene to keep water away.'; }
        else { kind = 'none'; head = `${met.name} does not react with cold water`; sub = met.name === 'magnesium' ? 'Magnesium is too slow in cold water: it needs hot water to react.' : `${met.name} does not react with cold water at all.`; }
      } else if (liq === 1) {
        if (met.name === 'sodium') { kind = 'violent'; head = 'Sodium reacts violently with hot water'; sub = 'Sodium fizzes and darts about, giving off hydrogen, and may catch fire.'; }
        else if (met.name === 'magnesium') { kind = 'slow'; head = 'Magnesium reacts with hot water'; sub = 'Magnesium gives off hydrogen slowly and forms magnesium hydroxide in the water.'; }
        else { kind = 'none'; head = `${met.name} does not react with hot water`; sub = `${met.name} does not react with water, even when it is hot.`; }
      } else {
        if (met.name === 'sodium') { kind = 'violent'; head = 'Sodium reacts violently with dilute acid'; sub = 'Sodium fizzes and darts about, giving off hydrogen very fast.'; }
        else if (met.name === 'magnesium') { kind = 'fast'; head = 'Magnesium fizzes fast in dilute acid'; sub = 'Magnesium gives off hydrogen fastest of these metals, leaving a salt in the acid.'; }
        else if (met.name === 'zinc' || met.name === 'iron') { kind = 'fast'; head = `${met.name} fizzes in dilute acid`; sub = `${met.name} gives off hydrogen and forms a salt, but more slowly than magnesium.`; }
        else { kind = 'none'; head = `${met.name} does not react with dilute acid`; sub = `${met.name} is below hydrogen in the activity series, so it cannot push hydrogen out of the acid.`; }
      }
      const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
      head = cap(head); sub = cap(sub);
      const kids = [R(0, 0, W, H, '#fffdf6', { w: 0 })];
      const liquidCol = liq === 3 ? (kind === 'displace' ? '#dbeafb' : '#7fb3e8') : liq === 2 ? '#fdf3d8' : '#dff0fb';
      kids.push(T(300, 28, `${cap(met.name)} in ${liquidNames[liq]}`, { z: 18, w: 700, f: '#6b5a8a' }));
      const beakerPath = 'M 190 64 L 190 236 Q 190 252 206 252 L 394 252 Q 410 252 410 236 L 410 64';
      kids.push(s('path', { d: 'M 192 108 L 192 236 Q 192 250 206 250 L 394 250 Q 408 250 408 236 L 408 108 Z', fill: liquidCol, stroke: 'none' }));
      kids.push(s('path', { d: beakerPath, fill: 'none', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      kids.push(L(186, 64, 414, 64, INK, 3));
      kids.push(T(300, 244, liquidNames[liq], { z: 16, w: 600, f: '#4a6a88' }));
      kids.push(R(278, 104, 44, 124, '#c9cdd6', { r: 4, s: '#8d93a3', w: 2 }));
      if (kind === 'displace') kids.push(R(278, 104, 44, 124, '#b5652e', { r: 4, s: '#8a4a20', w: 2, x: { opacity: 0.8 } }));
      kids.push(T(300, 172, met.sym, { z: 20, w: 700, f: kind === 'displace' ? '#fff3e8' : '#3a3f4a' }));
      const bubPos = [[300, 122], [287, 142], [315, 134], [296, 162], [309, 176], [283, 154], [320, 152], [300, 192], [290, 202]];
      const nbub = kind === 'violent' ? 9 : kind === 'fast' ? 6 : kind === 'slow' ? 3 : 0;
      for (let i = 0; i < nbub; i++) { const [bx, by] = bubPos[i]; kids.push(CIRC(bx, by, 3 + (i % 3), '#ffffff', { s: '#8fb8dc', w: 1 })); }
      if (liq === 1 && kind !== 'violent') { for (const dx of [-50, 0, 50]) kids.push(s('path', { d: `M ${300 + dx} 60 q 8 -10 0 -18 q -8 -8 0 -16`, fill: 'none', stroke: '#b9c4cf', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 })); }
      if (kind === 'violent') {
        kids.push(s('path', { d: 'M 300 100 q 10 -18 0 -34 q -10 8 0 18 q 10 -8 0 -18', fill: 'none', stroke: C.o, 'stroke-width': 4, 'stroke-linecap': 'round' }));
        kids.push(T(352, 116, 'fizz!', { z: 14, w: 700, f: C.o }));
      }
      if (kind === 'displace') for (let i = 0; i < 5; i++) kids.push(CIRC(322 + i * 6, 200 - i * 9, 3, '#b5652e', { s: '#8a4a20', w: 1 }));
      const ok = kind !== 'none';
      kids.push(R(16, 258, 568, 34, ok ? '#e9f7ef' : '#f1eef7', { s: ok ? C.g : '#b8b0c9', w: 2, r: 10 }));
      kids.push(T(300, 280, head, { z: 15, w: 700, f: ok ? '#0b6b52' : '#6b5a8a' }));
      return { kids, say: `${head}. ${sub}` };
    },
  },
  ppc: {
    subject: 'social', about: 'A Production Possibility Curve for a farm that can grow barley and wheat. Move the two sliders to place a combination: on the curve all the land and workers are used, inside the curve some are idle, outside the curve the farm cannot reach. For choices, scarcity, trade-offs and opportunity cost.',
    sliders: [['b', 'Barley (quintals)', 0, 10, 1, 0], ['w', 'Wheat (quintals)', 0, 10, 1, 10]],
    draw(v) {
      const left = 82, right = 556, top = 26, base = 252;
      const X = (q) => left + (q / 10) * (right - left);
      const Y = (q) => base - (q / 10) * (base - top);
      const b = v.b, w = v.w, d = b * b + w * w;
      const kids = [R(0, 0, W, H, '#fffdf6', { w: 0 })];
      for (let q = 0; q <= 10; q += 2) {
        kids.push(L(X(q), base, X(q), base + 7, INK, 2));
        kids.push(T(X(q), base + 22, String(q), { z: 16, w: 600, f: '#6b5a8a' }));
        kids.push(L(left - 7, Y(q), left, Y(q), INK, 2));
        kids.push(T(left - 14, Y(q) + 4, String(q), { z: 16, w: 600, f: '#6b5a8a', a: 'end' }));
      }
      const curvePts = [];
      for (let i = 0; i <= 90; i++) {
        const ang = rad(i);
        curvePts.push(`${X(10 * Math.cos(ang))},${Y(10 * Math.sin(ang))}`);
      }
      kids.push(s('polygon', { points: `${X(0)},${Y(0)} ${X(10)},${Y(0)} ${curvePts.join(' ')}`, fill: '#eef7ff', stroke: 'none' }));
      kids.push(L(left, base, right, base, INK, 3), L(left, top, left, base, INK, 3));
      kids.push(s('polyline', { points: curvePts.join(' '), fill: 'none', stroke: C.p, 'stroke-width': 4, 'stroke-linecap': 'round' }));
      kids.push(T(right - 4, base + 40, 'Barley (quintals)', { z: 16, w: 600, f: '#6b5a8a', a: 'end' }));
      kids.push(T(left + 8, top - 8, 'Wheat (quintals)', { z: 16, w: 600, f: '#6b5a8a', a: 'start' }));
      const on = d === 100, inside = d < 100;
      const col = on ? C.g : inside ? C.b : C.o;
      kids.push(L(X(b), base, X(b), Y(w), col, 2, { 'stroke-dasharray': '5 5' }));
      kids.push(L(left, Y(w), X(b), Y(w), col, 2, { 'stroke-dasharray': '5 5' }));
      kids.push(CIRC(X(b), Y(w), 11, col, { w: 3 }));
      let labX, labY, labAnchor;
      if (Y(w) < top + 34) {
        labAnchor = X(b) < right - 160 ? 'start' : 'end';
        labX = labAnchor === 'start' ? X(b) + 16 : X(b) - 16;
        labY = Y(w) + (X(b) < left + 120 ? 20 : 6);
      } else {
        labAnchor = X(b) < left + 120 ? 'start' : X(b) > right - 120 ? 'end' : 'middle';
        labX = labAnchor === 'start' ? X(b) + 16 : labAnchor === 'end' ? X(b) - 16 : X(b);
        labY = Y(w) - 18;
      }
      kids.push(T(labX, labY, `${b} barley, ${w} wheat`, { z: 16, w: 700, f: col, a: labAnchor }));
      const where = on ? 'exactly on the curve, so all the land and workers are used'
        : inside ? 'inside the curve, so some land or workers are lying idle'
        : 'outside the curve, so the farm cannot grow that much';
      return { kids, say: `${b} quintals of barley and ${w} quintals of wheat: ${where}. More barley means less wheat, and the wheat given up is the opportunity cost.` };
    },
  },
  prism: {
    steppers: true,
    subject: 'science', about: 'A triangular glass prism with a ray of light falling on one face. The ray bends towards the normal as it enters the glass and away as it leaves, so it comes out at an angle to the way it went in: the angle of deviation. White light splits into the colours of the spectrum (VIBGYOR) because violet bends most and red least. For refraction through a prism, the angle of deviation, dispersion, spectrum, VIBGYOR, Newton and the rainbow.',
    sliders: [['i', 'Angle of the ray on the first face (degrees)', 20, 70, 5, 45], ['A', 'Angle of the prism (degrees)', 40, 70, 5, 50], ['w', 'Light', 0, 2, 1, 0]],
    sliderText: (v, key) => (key === 'w' ? ['red', 'white', 'violet'][v.w] : ''),
    draw(v) {
      const apex = { x: 300, y: 66 }, baseY = 250;
      const half = (baseY - apex.y) * Math.tan(rad(v.A / 2));
      const bl = { x: 300 - half, y: baseY }, br = { x: 300 + half, y: baseY };
      const middle = { x: 300, y: (apex.y + baseY + baseY) / 3 };
      const sub2 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
      const add2 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
      const mul2 = (a, k) => ({ x: a.x * k, y: a.y * k });
      const dot2 = (a, b) => a.x * b.x + a.y * b.y;
      const cross2 = (a, b) => a.x * b.y - a.y * b.x;
      const unit2 = (a) => mul2(a, 1 / Math.hypot(a.x, a.y));
      const rot2 = (a, ang) => ({ x: a.x * Math.cos(ang) - a.y * Math.sin(ang), y: a.x * Math.sin(ang) + a.y * Math.cos(ang) });
      const facingOut = (p, q) => { const f = sub2(q, p), mid = mul2(add2(p, q), 0.5); let n = unit2({ x: -f.y, y: f.x }); if (dot2(n, sub2(mid, middle)) < 0) n = mul2(n, -1); return n; };
      const hitFace = (from, dir, p, q) => {
        const edge = sub2(q, p), den = cross2(dir, edge);
        if (Math.abs(den) < 1e-9) return null;
        const ap = sub2(p, from), t = cross2(ap, edge) / den, u = cross2(ap, dir) / den;
        return t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6 ? { t, pt: add2(from, mul2(dir, t)), p, q } : null;
      };
      const bend = (dir, nOut, n1, n2) => {
        let n = nOut, cosi = -dot2(n, dir);
        if (cosi < 0) { n = mul2(n, -1); cosi = -cosi; }
        const eta = n1 / n2, k = 1 - eta * eta * (1 - cosi * cosi);
        if (k < 0) return { dir: unit2(sub2(dir, mul2(n, 2 * dot2(dir, n)))), tir: true };
        const cost = Math.sqrt(k);
        return { dir: unit2(add2(mul2(dir, eta), mul2(n, eta * cosi - cost))), tir: false };
      };
      const pin = add2(bl, mul2(sub2(apex, bl), 0.45));
      const nLeft = facingOut(bl, apex), inward = mul2(nLeft, -1);
      const dIn = unit2(rot2(inward, -rad(v.i)));
      let back = 320;
      if (dIn.x > 1e-6) back = Math.min(back, (pin.x - 8) / dIn.x);
      if (dIn.x < -1e-6) back = Math.min(back, (592 - pin.x) / -dIn.x);
      if (dIn.y > 1e-6) back = Math.min(back, (pin.y - 8) / dIn.y);
      if (dIn.y < -1e-6) back = Math.min(back, (292 - pin.y) / -dIn.y);
      const start = sub2(pin, mul2(dIn, Math.max(20, back)));
      const bands = [['violet', '#7a3cff', 1.532], ['indigo', '#4b3fd4', 1.528], ['blue', '#2f7bf5', 1.524], ['green', '#17a34a', 1.519], ['yellow', '#f5c211', 1.517], ['orange', '#f57c1f', 1.514], ['red', '#e02020', 1.513]];
      const shown = v.w === 1 ? bands : v.w === 2 ? [bands[0]] : [bands[6]];
      const kids = [R(0, 0, W, H, '#fbf8ff', { w: 0 })];
      kids.push(s('polygon', { points: `${apex.x},${apex.y} ${bl.x},${bl.y} ${br.x},${br.y}`, fill: '#dcecfb', stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round', opacity: 0.85 }));
      kids.push(T(300, 56, `prism angle ${v.A} degrees`, { z: 15, w: 600, f: '#6b5a8a' }));
      kids.push(L(start.x, start.y, pin.x, pin.y, v.w === 1 ? '#8a86a0' : shown[0][1], 5));
      const nTip = add2(pin, mul2(nLeft, 46));
      kids.push(L(add2(pin, mul2(nLeft, -8)).x, add2(pin, mul2(nLeft, -8)).y, nTip.x, nTip.y, '#9c93b8', 2, { 'stroke-dasharray': '6 6' }));
      kids.push(T(nTip.x + 10, nTip.y, 'normal', { z: 14, w: 600, f: '#8a80a8' }));
      kids.push(CIRC(pin.x, pin.y, 4, INK));
      const results = [];
      for (const [name, colour, n] of shown) {
        const r1 = bend(dIn, nLeft, 1, n);
        let pos = pin, dir = r1.dir, cameOut = false, outDir = null, exitAt = null, guard = 0, bounced = false;
        const inner = [];
        while (guard < 4) {
          const options = [hitFace(pos, dir, apex, br), hitFace(pos, dir, br, bl), hitFace(pos, dir, bl, apex)].filter(Boolean).sort((a, b) => a.t - b.t);
          const face = options[0];
          if (!face) break;
          inner.push([pos, face.pt]);
          const r2 = bend(dir, facingOut(face.p, face.q), n, 1);
          if (!r2.tir) { outDir = r2.dir; exitAt = face.pt; cameOut = true; break; }
          pos = face.pt; dir = r2.dir; bounced = true; guard++;
        }
        for (const [a, b] of inner) kids.push(L(a.x, a.y, b.x, b.y, colour, 4));
        if (cameOut) {
          const dev = (Math.acos(Math.max(-1, Math.min(1, dot2(dIn, outDir)))) * 180) / Math.PI;
          results.push({ name, colour, dev, exitAt, outDir, bounced });
        }
      }
      const red = results.find((r) => r.name === 'red'), violet = results.find((r) => r.name === 'violet');
      const clean = v.w === 1 && red && violet && !red.bounced && !violet.bounced;
      const fan = (r) => {   // white light only: draw the colours wider apart so the band can be seen
        if (!clean || r.name === 'red') return r.outDir;
        const ang = Math.atan2(cross2(red.outDir, r.outDir), dot2(red.outDir, r.outDir));
        return rot2(red.outDir, ang * 5);
      };
      for (const r of results) {
        const shownDir = fan(r);
        const far = add2(r.exitAt, mul2(shownDir, 340));
        kids.push(L(r.exitAt.x, r.exitAt.y, far.x, far.y, r.colour, 4));
      }
      kids.push(R(566, 30, 22, 240, '#ffffff', { s: '#cfc6e2', w: 2, r: 4 }));
      kids.push(T(566, 22, 'screen', { z: 14, w: 600, f: '#8a80a8', a: 'end' }));
      for (const r of results) {
        const shownDir = fan(r);
        if (shownDir.x <= 0.02) continue;
        const t = (577 - r.exitAt.x) / shownDir.x, sy = r.exitAt.y + shownDir.y * t;
        if (sy > 34 && sy < 266) kids.push(CIRC(577, sy, 6, r.colour, { s: INK, w: 1 }));
      }
      let line, say;
      if (v.w === 1 && red && violet && !red.bounced && !violet.bounced) {
        const spread = violet.dev - red.dev;
        line = 'White light splits into the spectrum: violet bends most, red least.';
        say = `White light enters the prism and comes out as a band of colours, violet to red. Violet is bent ${num(spread, 1)} degrees more than red, so the colours spread apart. The band is drawn wider so you can see it. This splitting is called dispersion, and the band is the spectrum: VIBGYOR.`;
      } else if (v.w === 1) {
        line = 'The light reflects inside the prism before it leaves.';
        say = 'At this steep angle the light hits the second face too flat to get out, so it reflects off the inside of that face and leaves through another face. This is total internal reflection. Slide the ray or the prism angle to let the light come straight out.';
      } else if (red) {
        line = `Red light comes out bent through ${num(red.dev, 1)} degrees.`;
        say = `The red ray enters the glass, bends towards the normal, then bends away from the normal as it leaves, so it comes out at ${num(red.dev, 1)} degrees to its first direction. Red bends the least of all the colours.`;
      } else if (violet) {
        line = `Violet light comes out bent through ${num(violet.dev, 1)} degrees.`;
        say = `The violet ray comes out at ${num(violet.dev, 1)} degrees to its first direction. Violet bends more than red, which is why a prism spreads white light into its colours.`;
      } else {
        line = 'The light reflects inside the prism instead of coming out.';
        say = 'The ray hits the second face too steeply, so it reflects back inside the glass. This is total internal reflection.';
      }
      kids.push(R(12, 8, 300, 26, '#f1eef7', { s: '#d5cde6', w: 1, r: 8 }));
      kids.push(T(20, 26, `ray at ${v.i} degrees on the first face`, { z: 15, w: 600, f: '#6b5a8a', a: 'start' }));
      kids.push(R(14, 262, 572, 28, '#eef7ff', { s: '#b8cde8', w: 1, r: 8 }));
      kids.push(T(300, 281, line, { z: 15, w: 700, f: '#2a4a6a' }));
      return { kids, say };
    },
  },
  arcangle: {
    steppers: true,
    subject: 'maths', about: 'A chord AB of a circle with the angle it makes at the centre, and a point C on the far arc showing the angle there. The angle at the centre is twice the angle at C, and a diameter makes a right angle. A second view draws four points on one circle and shows opposite angles of a cyclic quadrilateral adding to 180. For circles, chord, arc, angle at the centre, angle at the circumference, twice, diameter, semicircle, concyclic, cyclic quadrilateral, opposite angles.',
    sliders: [['a', 'Angle at the centre (degrees)', 40, 180, 10, 120], ['c', 'Move point C or a corner', 0, 100, 5, 50], ['mode', 'The picture', 0, 1, 1, 0]],
    sliderText: (v, key) => (key === 'mode' ? (v.mode ? 'four-sided shape' : 'two angles') : ''),
    draw(v) {
      const cx = 300, cy = 150, rr = 100;
      const P = (ang) => ({ x: cx + rr * Math.cos(rad(ang)), y: cy - rr * Math.sin(rad(ang)) });
      const kids = [CIRC(cx, cy, rr, 'none', { s: '#cfc6e2', w: 3 }), CIRC(cx, cy, 5, INK)];
      if (v.mode === 0) {
        const half = v.a / 2, ptA = P(90 + half), ptB = P(90 - half);
        const cAng = 90 - half - (360 - v.a) * (0.05 + 0.9 * v.c / 100), ptC = P(cAng);
        kids.push(s('path', { d: `${arc(cx, cy, 38, 90 - half, 90 + half)} L ${cx} ${cy} Z`, fill: C.y, stroke: INK, 'stroke-width': 2, opacity: 0.7 }));
        kids.push(L(ptA.x, ptA.y, ptB.x, ptB.y, INK, 4));
        kids.push(L(cx, cy, ptA.x, ptA.y, '#8a80a8', 3), L(cx, cy, ptB.x, ptB.y, '#8a80a8', 3));
        kids.push(L(ptC.x, ptC.y, ptA.x, ptA.y, C.o, 3), L(ptC.x, ptC.y, ptB.x, ptB.y, C.o, 3));
        kids.push(CIRC(ptA.x, ptA.y, 6, C.b), CIRC(ptB.x, ptB.y, 6, C.b), CIRC(ptC.x, ptC.y, 7, C.o));
        kids.push(T(ptA.x + 16, ptA.y - 6, 'A', { z: 17 }), T(ptB.x - 16, ptB.y - 6, 'B', { z: 17 }), T(ptC.x, ptC.y + 26, 'C', { z: 17, f: '#d9531e' }));
        kids.push(T(cx, cy - 14, `${v.a}°`, { z: 15, f: '#8a6a00' }), T(ptC.x, ptC.y - 16, `${half}°`, { z: 15, f: '#d9531e' }));
        kids.push(T(cx, cy + 24, 'centre', { z: 16, w: 600, f: '#6b5a8a' }));
        kids.push(R(96, 262, 408, 30, '#eef7ff', { s: '#b8cde8', w: 1, r: 8 }));
        kids.push(T(300, 282, `angle at centre ${v.a}°, angle at C ${half}°`, { z: 14, w: 700, f: '#2a4a6a' }));
        return { kids, say: `The chord AB makes ${v.a} degrees at the centre. From point C on the far arc it makes ${half} degrees, which is always half. Move C along the arc and watch the angle stay the same.` };
      }
      const angAt = (Q, U, V) => {
        const u1 = { x: U.x - Q.x, y: U.y - Q.y }, u2 = { x: V.x - Q.x, y: V.y - Q.y };
        const d = (u1.x * u2.x + u1.y * u2.y) / (Math.hypot(u1.x, u1.y) * Math.hypot(u2.x, u2.y));
        return (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
      };
      const p1 = P(20), p2 = P(60 + v.c * 0.8), p3 = P(200), p4 = P(290);
      const a1 = angAt(p1, p4, p2), a2 = angAt(p2, p1, p3), a3 = angAt(p3, p2, p4), a4 = angAt(p4, p3, p1);
      kids.push(s('polygon', { points: [p1, p2, p3, p4].map((p) => `${p.x},${p.y}`).join(' '), fill: C.sky, 'fill-opacity': 0.3, stroke: INK, 'stroke-width': 4, 'stroke-linejoin': 'round' }));
      const put = (p, txt, col) => { const ux = (p.x - cx) / rr, uy = (p.y - cy) / rr; kids.push(CIRC(p.x, p.y, 6, col)); kids.push(T(p.x - ux * 26, p.y - uy * 26 + 6, txt, { z: 15, f: col })); };
      put(p1, `${Math.round(a1)}°`, '#d9531e'); put(p2, `${Math.round(a2)}°`, '#3a86ff'); put(p3, `${Math.round(a3)}°`, '#d9531e'); put(p4, `${Math.round(a4)}°`, '#3a86ff');
      const s13 = Math.round(a1 + a3), s24 = Math.round(a2 + a4);
      kids.push(R(96, 262, 408, 30, '#eef7ff', { s: '#b8cde8', w: 1, r: 8 }));
      kids.push(T(300, 282, `opposite pairs: ${Math.round(a1)} + ${Math.round(a3)} = ${s13}°, ${Math.round(a2)} + ${Math.round(a4)} = ${s24}°`, { z: 16, w: 700, f: '#2a4a6a' }));
      return { kids, say: `Four points sit on one circle. The orange angles are opposite each other and add to ${s13} degrees. The blue angles are the other opposite pair and add to ${s24} degrees. Both pairs always add to 180.` };
    },
  },
  wordlab: {
    subject: 'english',
    about: 'A word a chapter teaches and the sentence the book uses it in, with four meanings on big cards. Pick the meaning that fits the sentence. For vocabulary, word meanings, reading a word inside its own sentence, words a chapter teaches, and using context to guess a meaning.',
    params: { words: [], meanings: [], key: [], sents: [], labels: {} },
    // The card is the control, in both directions. The four meanings are tiles a child taps (the whole tile answers,
    // with a ring, a fill and a tick or cross), and the words are turned with the arrows and dots under the card,
    // the same page-turner the finish-the-sentence card uses. Two sliders over a card that already shows the word and
    // the four meanings were the last form chrome left in the app: a blank beige track tells a child nothing.
    drawnControls: ['word', 'meaning'],
    pagedControl: 'word',
    // the meaning choice belongs to the word you are on, so changing the word starts from no meaning chosen, and the
    // challenge shown is the one for the word on screen (a word with no challenge shows no row)
    resets: ['meaning'],
    taskPer: 'word',
    dynamicSliders: (p) => {
      // four cards at most: this is a reading card, so the type must stay big enough to read on a phone
      const n = Math.max(1, Math.min(4, (p.words || []).length)), L = p.labels || {};
      return [['word', L.pickWord || 'Pick a word', 0, n - 1, 1, 0], ['meaning', L.pickMeaning || 'Which meaning fits?', 0, n - 1, 1, 0]];
    },
    draw(v, p, t, sl, touched) {
      const words = p.words || [], meanings = p.meanings || [], sents = p.sents || [], key = p.key || [], L = p.labels || {};
      const n = Math.max(1, Math.min(4, words.length, meanings.length));
      const wi = Math.max(0, Math.min(n - 1, v.word | 0)), mi = Math.max(0, Math.min(n - 1, v.meaning | 0));
      const picked = !!(touched && touched.has && touched.has('meaning'));
      const word = words[wi] || '', sent = sents[wi] || '', good = picked && key[wi] === mi;
      // wrap on spaces: SVG text does not wrap itself, and a Hindi meaning is no longer than an English one
      const fit = (str, max) => { const ws = String(str || '').split(/\s+/).filter(Boolean), out = []; let line = ''; for (const x of ws) { const next = line ? line + ' ' + x : x; if (next.length > max && line) { out.push(line); line = x; } else line = next; } if (line) out.push(line); return out; };
      // Layout is decided by the text before anything is drawn. A 288-wide tile holds three lines of a book
      // meaning, and four of the thirty-four chapters with a long glossary need a fourth: an option a child
      // cannot finish reading is not an option. Those cards switch to a full-width list, where every meaning is
      // set two lines deep and nothing is ever cut off with an ellipsis.
      const opts = meanings.slice(0, n);
      const wide = opts.some((m) => fit(m, 22).length > 3);
      const kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      // No chrome strip. The page-turner under the card already says which word you are on, and the title above the
      // card says what the card is, so a "1 / 4" counter beside the dots and a grey "one word, one sentence" label
      // were a second copy of both. Removing them is what lets the word itself be big.
      if (wide) {
        // Four meanings that each need a fourth line take nearly the whole card, so the word sits in a wash of warm
        // light across the top of the paper — not in a flat beige shelf, which reads as a banner — and the rows fill
        // everything under it.
        kids.push(s('defs', {}, [s('linearGradient', { id: 'wl-wash', x1: '0', y1: '0', x2: '0', y2: '1' }, [
          s('stop', { offset: '0', 'stop-color': C.y, 'stop-opacity': '0.46' }),
          s('stop', { offset: '1', 'stop-color': C.y, 'stop-opacity': '0' }),
        ])]));
        kids.push(R(0, 0, W, 56, 'url(#wl-wash)', { w: 0 }));
        kids.push(T(300, 31, word, { z: 26, w: 800 }));
      } else {
        // The word is the headword of the card: a snug yellow chip in the middle of the top band, sized to the word so
        // a four-letter word does not sit in a slab of yellow, and small enough still to hold "territorial integrity".
        const z = Math.max(20, Math.min(30, (566 - 44) / Math.max(1, word.length * 0.58)));
        const chipW = Math.round(word.length * 0.58 * z) + 44;
        kids.push(R(Math.round((W - chipW) / 2), 10, chipW, 52, C.y, { w: 2.5, r: 14 }));
        kids.push(T(300, 47, word, { z, w: 800 }));
      }
      if (wide) {
        // Rows of 21-unit lines, sized to the lines each meaning needs, then stretched to fill the card: a card
        // whose rows stop halfway down leaves a dead band of cream and looks unfitted. Leading steps down only
        // for the one card whose four meanings all run to three lines, so it still ends inside the card.
        const top = 44, avail = 286 - top;
        const rows = opts.map((m) => fit(m, 48));
        let lh = 21, gap = 8, bases = rows.map((ls) => ls.length * lh + 5);
        for (const [l, g] of [[20, 6], [19, 5]]) {
          if (bases.reduce((a, b) => a + b, 0) + gap * (n - 1) <= avail) break;
          lh = l; gap = g; bases = rows.map((ls) => ls.length * lh + 5);
        }
        const uni = Math.floor((avail - gap * (n - 1)) / n);
        let hs = bases.every((b) => b <= uni) ? bases.map(() => uni) : bases.slice();
        const spare = Math.max(0, avail - (hs.reduce((a, b) => a + b, 0) + gap * (n - 1))) / n;
        hs = hs.map((h) => h + spare);
        let y = top;
        opts.forEach((m, j) => {
          const lines = rows[j], h = hs[j];
          const chosen = j === mi && picked, right = chosen && key[wi] === j, wrong = chosen && key[wi] !== j;
          const fill = right ? '#E7F6E9' : wrong ? '#FDEDE8' : '#FFFFFF';
          const edge = right ? '#2E8B57' : wrong ? '#D06A4E' : '#E6DCC6';
          const tile = [R(12, y + 3, 576, h, '#6B4A1E', { w: 0, r: 13, x: { opacity: 0.08 } }),
            R(10, y, 580, h, fill, { w: chosen ? 4.5 : 2.5, s: edge, r: 13 })];
          const first = y + (h - (lines.length - 1) * lh) / 2 + 6.5;
          lines.forEach((ln, i) => tile.push(T(32, first + i * lh, ln, { z: 19, w: chosen ? 800 : 600, a: 'start', f: right ? '#136134' : wrong ? '#a02d1e' : INK })));
          // a tick means right and a cross means wrong, so the two never look alike in a black-and-white print either
          if (right) tile.push(T(558, y + h / 2 + 7, '\u2713', { z: 21, w: 800, f: '#1d7a45' }));
          if (wrong) tile.push(T(558, y + h / 2 + 7, '\u2715', { z: 21, w: 800, f: '#c0392b' }));
          kids.push(s('g', { 'data-choice': `meaning:${j}`, role: 'button', tabindex: '0', 'aria-label': m, style: 'cursor:pointer' }, tile));
          y += h + gap;
        });
      } else {
        opts.forEach((m, j) => {
          // A card with three meanings is the one odd shape in this family: the third tile is centred under the pair
          // above instead of sitting in the left column with a hole beside it, which read as a missing option.
          const lone = opts.length % 2 === 1 && j === opts.length - 1;
          const x = lone ? (W - 288) / 2 : 10 + (j % 2) * 292, y = 76 + Math.floor(j / 2) * 100;
          const chosen = j === mi && picked, right = chosen && key[wi] === j, wrong = chosen && key[wi] !== j;
          const fill = right ? '#E7F6E9' : wrong ? '#FDEDE8' : '#FFFFFF';
          const edge = right ? '#2E8B57' : wrong ? '#D06A4E' : '#E6DCC6';
          const tile = [R(x + 2, y + 5, 288, 96, '#6B4A1E', { w: 0, r: 14, x: { opacity: 0.09 } }),
            R(x, y, 288, 96, fill, { w: chosen ? 4.5 : 2.5, s: edge, r: 14 })];
          // the meaning block is centred in its card, so a one-line meaning is not pinned to the top of a tall tile
          const lines = fit(m, 22), shown = lines.slice(0, 3);
          const first = y + 48 - ((shown.length - 1) * 24) / 2 + 7;
          shown.forEach((ln, i) => tile.push(T(x + 144, first + i * 24, ln, { z: 19, w: chosen ? 800 : 600, f: right ? '#136134' : wrong ? '#a02d1e' : INK })));
          if (right) tile.push(T(x + 268, y + 24, '\u2713', { z: 19, w: 800, f: '#1d7a45' }));
          if (wrong) tile.push(T(x + 268, y + 24, '\u2715', { z: 19, w: 800, f: '#c0392b' }));
          kids.push(s('g', { 'data-choice': `meaning:${j}`, role: 'button', tabindex: '0', 'aria-label': m, style: 'cursor:pointer' }, tile));
        });
      }
      // the sentence lives in the read-out under the stage, at full size, where a child can actually read it
      const lead = sent ? `${L.sentence || 'From the book'}: "${sent.replace(/[.\u0964]+$/, '')}". ` : '';
      // 237 of 835 words carry no sentence (#370), so nothing is printed above this line. Asking "which meaning fits
      // *here*" points at nothing and "read the sentence again" sends a child back to a line that is not on screen.
      // Without a sentence the card asks about the word itself and the wrong line asks for another try, nothing more.
      const ask = (sent ? (L.pick || 'Which meaning fits "{w}" here?')
        : (L.pickNoSent || 'Which meaning fits "{w}"?')).replace('{w}', word);
      const say = !words.length ? (L.empty || 'No words for this chapter yet.')
        : lead + (good ? `${L.yes || 'Yes.'} ${word} ${L.means || 'means'} ${meanings[mi]}`
          : !picked ? ask
            : `${L.no || 'Not this one.'} ${sent ? (L.readAgain || 'Read the sentence again, then try another meaning.')
              : (L.tryAnother || 'Try another meaning.')}`);
      return { kids, say };
    },
  },
  storyorder: {
    subject: 'english',
    about: 'Four things that happen in a story, jumbled onto four cards, and one question at a time: which happened first, which second, which third. For the order of events in a story, following a narrative, and reading closely enough to say what came before what. Works in English and Hindi.',
    // items: the chapter's own sentences in the order the book tells them, then shuffled for the cards; rank: where each
    // displayed card really belongs (0 = first). The shuffle is fixed when the card is made, so it is the same every visit.
    params: { items: [], rank: [], labels: {} },
    // The slider positions are sentences, so the control has to print the one that is currently chosen.
    sliderText: (v, key, q) => {
      const LB = q.labels || {}, asks = LB.ask || ['Which happened first?', 'Which happened second?', 'Which happened third?'];
      if (key === 'pick') return (q.items || [])[v.pick | 0] || '';
      if (key === 'ask') return asks[v.ask | 0] || '';
      return '';
    },
    dynamicSliders: (q) => {
      const n = Math.max(1, Math.min(4, (q.items || []).length)), LB = q.labels || {};
      return [['ask', LB.pickAsk || 'Which question?', 0, Math.max(0, n - 2), 1, 0], ['pick', LB.pickItem || 'Which sentence?', 0, n - 1, 1, 0]];
    },
    draw(v, q) {
      const items = (q.items || []).slice(0, 4), rank = q.rank || [], LB = q.labels || {};
      const n = Math.max(1, Math.min(4, items.length)), asks = LB.ask || ['Which happened first?', 'Which happened second?', 'Which happened third?'];
      const ai = Math.max(0, Math.min(Math.max(0, n - 2), v.ask | 0)), pi = Math.max(0, Math.min(n - 1, v.pick | 0));
      const rk = rank[pi] ?? 0, good = rk === ai, earlier = rk < ai;
      const ord = LB.ord || ['first', 'second', 'third', 'fourth'], wrap = LB.wrap || 26;
      const fit = (str, max) => { const ws = String(str || '').split(/\s+/).filter(Boolean), out = []; let line = ''; for (const x of ws) { const next = line ? line + ' ' + x : x; if (next.length > max && line) { out.push(line); line = x; } else line = next; } if (line) out.push(line); return out; };
      const kids = [R(0, 0, W, H, '#FFF4E0', { w: 0 })];
      // the question, on its own banner: one line a child reads before anything else
      kids.push(R(16, 12, 392, 42, '#FFFDF7', { w: 0, r: 21, x: { opacity: 0.96 } }));
      kids.push(T(34, 40, asks[ai] || '', { z: 21, w: 800, a: 'start', f: '#2F2440' }));
      // where you are in the three questions, as dots rather than a fraction
      for (let i = 0; i < Math.max(1, n - 1); i++) {
        kids.push(CIRC(500 + i * 22, 33, i === ai ? 7 : 5, i < ai ? '#2E8B57' : i === ai ? '#E8853A' : '#E6D6BC', { w: 0 }));
      }
      const cards = [];
      items.slice(0, 4).forEach((txt, j) => {
        const x = 16 + (j % 2) * 288, y = 68 + Math.floor(j / 2) * 112;
        const sel = j === pi, untouched = ai === 0 && pi === 0, right = sel && rk === ai, wrong = sel && rk !== ai && !untouched;
        cards.push(R(x + 2, y + 5, 280, 100, '#6B4A1E', { w: 0, r: 16, x: { opacity: sel ? 0.16 : 0.10 } }));
        cards.push(R(x, y, 280, 100, right ? '#E7F6E9' : wrong ? '#FDEDE8' : '#FFFDF7', { s: right ? '#2E8B57' : wrong ? '#D06A4E' : sel ? '#E8853A' : '#FFFDF7', w: sel || right || wrong ? 4 : 0, r: 16 }));
        const lines = fit(txt, wrap), shown = lines.slice(0, 3);
        if (lines.length > 3) shown[2] = shown[2].replace(/\s\S*$/, '') + '\u2026';
        const top = y + 52 - (shown.length - 1) * 11;
        shown.forEach((ln, i) => cards.push(T(x + 140, top + i * 23, ln, { z: 18, w: right ? 800 : 600, f: right ? '#1D6B3F' : wrong ? '#A6462C' : '#2F2440' })));
        if (right) {
          cards.push(CIRC(x + 254, y + 20, 12, '#2E8B57', { w: 0 }));
          cards.push(s('path', { d: `M ${x + 248} ${y + 20} l 4 5 l 8 -9`, stroke: '#fff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        }
      });
      kids.push(...cards);
      const shownSentence = String(items[pi] || '').replace(/[.\u0964]+$/, '');
      const say = !items.length ? (LB.empty || 'This story has no sentences to order yet.')
        : good ? `${LB.yes || 'Yes.'} "${shownSentence}" ${LB.isThe || 'is the'} ${ord[ai] || ''}.`
          : earlier ? (LB.earlier || 'That sentence comes earlier in the story.')
            : ai === 0 && pi === 0 ? `${LB.start || 'Read all four sentences.'} ${asks[0]}`
              : `${LB.no || 'Not this one.'} ${LB.readAgain || 'Read all four again, then choose the one that comes next.'}`;
      return { kids, say };
    },
  },
  romannum: {
    subject: 'maths',
    about: 'Roman numerals from 1 to 100: the symbols I, V, X, L and C, the four subtractive pairs (IV, IX, XL, XC), and how a bigger symbol after a smaller one adds while a smaller before a bigger one subtracts. For Roman numerals, number systems, the history of counting, and reading an old inscription.',
    params: {},
    // 24 opens the card: it has both ways of reading (XX adds, IV takes away), so the first frame
    // already teaches instead of showing a single letter.
    sliders: [['n', 'Pick a number', 1, 100, 1, 24]],
    // The numeral, its translation and the key are all carved on the card, so the sentence is spoken
    // and announced but not printed a second time under it.
    cardReadout: true,
    draw(v) {
      const n = Math.max(1, Math.min(100, v.n | 0));
      const table = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      let rest = n, roman = '';
      const parts = [];
      for (const [val, sym] of table) while (rest >= val) { roman += sym; parts.push(sym); rest -= val; }
      const worth = { I: 1, V: 5, X: 10, L: 50, C: 100 };
      // Read it the way an inscription is read. A run of the same sign is one number (XXX is 30), and a
      // small sign before a bigger one is a step of its own (IV is 5 take away 1). The pair stays open,
      // because it is the part the lesson is about.
      const runs = [];
      for (const part of parts) {
        if (part.length === 2) runs.push({ pair: [worth[part[0]], worth[part[1]]], val: worth[part[1]] - worth[part[0]] });
        else {
          const last = runs[runs.length - 1];
          if (last && last.sign === part) last.count += 1;
          else runs.push({ sign: part, count: 1 });
        }
      }
      const pairOnly = runs.length === 1 && runs[0].pair;
      const terms = runs.map((r) => (r.pair ? `(${r.pair[1]} − ${r.pair[0]})` : String(worth[r.sign] * r.count)));
      // A number written with one sign (I, V, X, L, C) has no sum to show; a lone pair (IV, IX, XL, XC)
      // is the whole story; anything else is the signs adding up. A lone letter under "= 1" read as a
      // stray mark (#403), which is what this line removes.
      const gloss = pairOnly ? `${runs[0].pair[1]} − ${runs[0].pair[0]} = ${n}`
        : runs.length > 1 ? `${terms.join(' + ')} = ${n}`
          : `= ${n}`;
      const hasPair = runs.some((r) => r.pair);
      // Fit the longest numeral a pack can produce (LXXXVIII) inside the inscription panel: the browser
      // may render a wider face than this box has, so the estimate errs wide (DejaVu Serif Bold metrics).
      const CHAR = { I: 0.468, V: 0.776, X: 0.776, L: 0.703, C: 0.796 };
      const wide = (str, z) => [...str].reduce((a, ch) => a + (CHAR[ch] ?? 0.6), 0) * z;
      let nz = 72;
      while (nz > 44 && wide(roman, nz) > 258) nz -= 2;
      let gz = 24;
      while (gz > 16 && gloss.length * gz * 0.56 > 258) gz -= 0.5;
      // A slab with a rounded top, the way a Roman stele is cut. The stone edge, the face, the recessed
      // panel and the letters are separate layers, so the tablet has thickness instead of being a box.
      const slab = (x0, y0, x1, y1, r) => `M ${x0} ${y1} L ${x0} ${y0 + r} Q ${x0} ${y0} ${x0 + r} ${y0} L ${x1 - r} ${y0} Q ${x1} ${y0} ${x1} ${y0 + r} L ${x1} ${y1} Z`;
      // A carved letter is a dark groove with a lit lower edge; two offset copies do that at phone size.
      const cut = (x, y, str, z, wt, fill, family = 'sans-serif') => [
        s('text', { x, y: y + Math.max(1.3, z * 0.03), 'text-anchor': 'middle', 'font-size': z, 'font-weight': wt, fill: 'rgba(255,243,211,0.62)', 'font-family': family, 'aria-hidden': 'true' }, str),
        s('text', { x, y, 'text-anchor': 'middle', 'font-size': z, 'font-weight': wt, fill, 'font-family': family }, str),
      ];
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'rn-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F7E6C4' }), s('stop', { offset: '100%', 'stop-color': '#E3C795' })]),
        s('radialGradient', { id: 'rn-glow', gradientUnits: 'userSpaceOnUse', cx: '120', cy: '12', r: '240' }, [s('stop', { offset: '0%', 'stop-color': '#FFE7A8', 'stop-opacity': '0.55' }), s('stop', { offset: '100%', 'stop-color': '#FFE7A8', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'rn-face', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FDF4DD' }), s('stop', { offset: '100%', 'stop-color': '#F3E2BE' })]),
        s('linearGradient', { id: 'rn-panel', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#E6CDA0' }), s('stop', { offset: '100%', 'stop-color': '#F3E3C0' })]),
        s('linearGradient', { id: 'rn-beam', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F2DDB2' }), s('stop', { offset: '100%', 'stop-color': '#DFC392' })]),
        s('linearGradient', { id: 'rn-top', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#EDD6A8' }), s('stop', { offset: '100%', 'stop-color': '#DCBC86' })]),
        s('linearGradient', { id: 'rn-front', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C39A61' }), s('stop', { offset: '100%', 'stop-color': '#A9804A' })]),
        s('linearGradient', { id: 'rn-in', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': 'rgba(90,60,25,0.42)' }), s('stop', { offset: '100%', 'stop-color': 'rgba(90,60,25,0)' })]),
        s('linearGradient', { id: 'rn-out', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': 'rgba(255,249,230,0)' }), s('stop', { offset: '100%', 'stop-color': 'rgba(255,249,230,0.65)' })]),
        s('radialGradient', { id: 'rn-vig', cx: '50%', cy: '44%', r: '72%' }, [s('stop', { offset: '62%', 'stop-color': 'rgba(80,55,20,0)' }), s('stop', { offset: '100%', 'stop-color': 'rgba(80,55,20,0.14)' })]),
        s('radialGradient', { id: 'rn-gild' }, [s('stop', { offset: '0%', 'stop-color': 'rgba(255,200,74,0.55)' }), s('stop', { offset: '100%', 'stop-color': 'rgba(255,200,74,0)' })]),
        s('radialGradient', { id: 'rn-lamp' }, [s('stop', { offset: '0%', 'stop-color': 'rgba(255,201,77,0.28)' }), s('stop', { offset: '100%', 'stop-color': 'rgba(255,201,77,0)' })]),
      ]), R(0, 0, W, H, 'url(#rn-wall)', { w: 0 })];
      kids.push(s('circle', { cx: 120, cy: 12, r: 240, fill: 'url(#rn-glow)' }));
      // The shelf: a lit top and a shadowed edge, so the tablet stands on something.
      kids.push(R(0, 252, W, 32, 'url(#rn-top)', { w: 0 }));
      kids.push(R(0, 284, W, 16, 'url(#rn-front)', { w: 0 }));
      kids.push(L(0, 252, W, 252, 'rgba(120,85,40,0.4)', 2.2));
      kids.push(L(0, 284, W, 284, '#F2DDB2', 1.8));
      kids.push(L(0, 284.6, W, 284.6, 'rgba(110,78,36,0.45)', 1.6));
      kids.push(s('ellipse', { cx: 300, cy: 277, rx: 166, ry: 7.5, fill: 'rgba(80,55,20,0.16)' }));
      // The frieze is a course of the wall, not a floating signboard: it runs the full width, with the
      // five signs cut into bays a child can tap. A used sign is lit like gilt and an unused one stays
      // pale stone, so the card shows which signs this number uses.
      kids.push(R(0, 44, W, 5, 'rgba(110,78,36,0.16)', { w: 0 }));
      kids.push(R(0, 6, W, 38, 'url(#rn-beam)', { w: 0 }));
      kids.push(R(6, 9, W - 12, 3, 'rgba(255,255,255,0.5)', { w: 0 }));
      kids.push(L(0, 6, W, 6, 'rgba(255,249,230,0.55)', 1.4));
      kids.push(L(0, 43.4, W, 43.4, 'rgba(120,85,40,0.32)', 1.6));
      // One continuous frieze with five bays cut into the stone, not five chips: a shallow groove between
      // each sign, and the signs this number uses catch the lamp like gilding.
      [1, 2, 3, 4].forEach((i) => {
        const gx = 64 + i * 96 - 4;
        kids.push(L(gx, 10, gx, 40, 'rgba(110,78,36,0.4)', 1.6));
        kids.push(L(gx + 1.7, 10, gx + 1.7, 40, 'rgba(255,249,230,0.55)', 1.2));
      });
      const used = new Set(roman.split(''));
      [['I', 1], ['V', 5], ['X', 10], ['L', 50], ['C', 100]].forEach(([sym, val], i) => {
        const x = 64 + i * 96, on = used.has(sym);
        kids.push(s('g', { 'data-choice': `n:${val}`, role: 'button', tabindex: '0', 'aria-label': `Set the number to ${val}, written ${sym}`, style: 'cursor:pointer' }, [
          // The whole bay, including the stone above and below the sign, is the touch target.
          R(x, 0, 88, 52, 'transparent', { w: 0, x: { 'pointer-events': 'all' } }),
          on ? s('ellipse', { cx: x + 44, cy: 25, rx: 38, ry: 17, fill: 'url(#rn-gild)' }) : null,
          ...cut(x + 44, 31, `${sym} ${val}`, 18, 700, on ? '#4E3306' : '#6A5334'),
        ]));
      });
      // The tablet: a cast shadow on the wall and shelf, then the stone edge, the face and its panel. It
      // leans less than two degrees, the way a slab set down by hand sits, so it is an object and not a modal.
      kids.push(s('path', { d: slab(148, 62, 480, 284, 50), fill: 'rgba(90,60,25,0.06)' }));
      kids.push(s('path', { d: slab(145, 58, 472, 280, 49), fill: 'rgba(90,60,25,0.11)' }));
      kids.push(s('path', { d: slab(149, 64, 466, 277, 48), fill: 'rgba(90,60,25,0.17)' }));
      kids.push(s('g', { transform: 'rotate(-1.8 300 274)' }, [
        R(142, 274, 316, 4, 'rgba(60,40,15,0.32)', { w: 0, r: 2 }),
        R(150, 276, 300, 5, 'rgba(60,40,15,0.14)', { w: 0, r: 2.5 }),
        s('path', { d: slab(140, 54, 460, 274, 48), fill: '#D8BC8C', stroke: '#A98550', 'stroke-width': 2.6 }),
        s('path', { d: slab(148, 62, 452, 266, 42), fill: 'url(#rn-face)', stroke: '#FFF0CE', 'stroke-width': 1.8 }),
        R(158, 88, 284, 152, 'url(#rn-panel)', { w: 1.6, s: '#C9A874', r: 4 }),
        R(159, 89, 282, 18, 'url(#rn-in)', { w: 0 }),
        R(159, 228, 282, 11, 'url(#rn-out)', { w: 0 }),
        ...cut(300, 172, roman, nz, 800, '#3A2814', 'serif'),
        ...cut(300, 218, gloss, gz, 700, '#6B4F2C'),
      ]));
      // A small oil lamp on the shelf, the one warm thing in the foreground.
      kids.push(s('circle', { cx: 112, cy: 250, r: 52, fill: 'url(#rn-lamp)' }));
      kids.push(s('ellipse', { cx: 86, cy: 278, rx: 27, ry: 5.5, fill: 'rgba(80,55,20,0.22)' }));
      kids.push(s('path', { d: 'M 62 266 Q 64 279 82 279 Q 100 279 104 265 L 96 262 L 90 267 Q 86 269 80 267 L 74 262 Z', fill: '#D3813A', stroke: '#8A4A12', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('polygon', { points: '101,266 114,262 113,268 102,271', fill: '#D3813A', stroke: '#8A4A12', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('path', { d: 'M 112 261 Q 118 252 112 244 Q 106 252 112 261 Z', fill: '#FFC94D', stroke: '#E8853A', 'stroke-width': 1.4 }));
      kids.push(s('path', { d: 'M 112 258 Q 115 254 112 248 Q 109 254 112 258 Z', fill: '#FFF0C6' }));
      kids.push(R(0, 0, W, H, 'url(#rn-vig)', { w: 0, x: { 'pointer-events': 'none' } }));
      const single = parts.length === 1 && parts[0].length === 1;
      const oneRun = runs.length === 1 && !runs[0].pair;
      // Speak the same reading the card prints: grouped values and open pairs ("20 plus 5 take away 1"),
      // not a different decomposition under the same picture.
      const spoken = !single && oneRun
        ? `${parts.map((p) => worth[p]).join(' plus ')} equals ${n}`
        : gloss.replace(/[()]/g, '').replace(/ − /g, ' take away ').replace(/ \+ /g, ' plus ').replace(/ = /g, ' equals ');
      const say = single
        ? `${n} is written ${roman}. ${roman} is one sign, and it is worth ${n}.`
        : `${n} is written ${roman}. ${spoken}.` + (hasPair ? ' A smaller sign before a bigger one takes away.' : '');
      return { kids, say };
    },
  },
  sortlab: {
    subject: 'social',
    about: 'Sort one item at a time into the right labelled group: the Union, State and Concurrent lists of powers, the primary, secondary and tertiary sectors of the economy, or rights and duties. Two or three groups, six items, one right home for each. For classification, lists of powers, economic sectors, rights and duties.',
    params: { bins: [], items: [], labels: {} },
    dynamicSliders: (p) => {
      const n = Math.max(1, Math.min(6, (p.items || []).length)), m = Math.max(2, (p.bins || []).length), L = p.labels || {};
      return [['item', L.pickItem || 'Pick an item', 0, n - 1, 1, 0], ['bin', L.pickBin || 'Which group?', 0, m - 1, 1, 0]];
    },
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key, p) => (key === 'item' ? (((p.items || [])[v.item] || {}).t || '') : key === 'bin' ? ((p.bins || [])[v.bin] || '') : ''),
    draw(v, p) {
      const items = (p.items || []).slice(0, 6), bins = p.bins || [], L = p.labels || {};
      const n = Math.max(1, Math.min(6, items.length)), m = Math.max(2, bins.length);
      const ii = Math.max(0, Math.min(n - 1, v.item | 0)), bi = Math.max(0, Math.min(m - 1, v.bin | 0));
      const item = items[ii] || {}, good = item.b === bi;
      const fit = (str, max) => { const ws = String(str || '').split(/\s+/).filter(Boolean), out = []; let line = ''; for (const x of ws) { const next = line ? line + ' ' + x : x; if (next.length > max && line) { out.push(line); line = x; } else line = next; } if (line) out.push(line); return out; };
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 30, '#efe7d6', { w: 0 })];
      kids.push(T(14, 21, `${ii + 1} / ${n}`, { z: 16, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 21, L.heading || 'Which group does it belong to?', { z: 16, w: 700, a: 'end', f: '#7a6b99' }));
      // the item, big enough to read on a phone
      kids.push(R(10, 38, 580, 56, '#fff3d6', { w: 2.5, s: '#e8b44a', r: 14 }));
      fit(item.t, 42).slice(0, 2).forEach((ln, i) => kids.push(T(300, 63 + i * 20, ln, { z: 19, w: 800, f: '#3a2a00' })));
      // the groups
      const bw = (580 - (m - 1) * 10) / m;
      bins.forEach((name, j) => {
        const x = 10 + j * (bw + 10), y = 108, h = 176;
        // the group slider opens on the first bin, so that is not an attempt: it must not look like a wrong answer
        const untouched = bi === 0;
        const sel = j === bi, right = sel && good, wrong = sel && !good && !untouched;
        kids.push(R(x, y, bw, h, right ? '#d9f5e4' : wrong ? '#fde8e4' : '#ffffff', { w: sel && !untouched ? 5 : 2.5, s: right ? '#1d7a45' : wrong ? '#c0392b' : '#e3dccb', r: 14 }));
        kids.push(R(x + 10, y + 10, bw - 20, 40, right ? '#bfe9cf' : '#f1ecdf', { w: 0, r: 9 }));
        fit(name, Math.max(9, Math.floor(bw / 9))).slice(0, 2).forEach((ln, i) => kids.push(T(x + bw / 2, y + 27 + i * 17, ln, { z: 15, w: 800, f: '#3d2d5e' })));
        if (right) {
          fit(item.t, Math.max(10, Math.floor(bw / 11))).slice(0, 3).forEach((ln, i) => kids.push(T(x + bw / 2, y + 92 + i * 18, ln, { z: 14, w: 700, f: '#136134' })));
          kids.push(T(x + bw - 17, y + 62, '\u2713', { z: 18, w: 800, f: '#1d7a45' }));
        } else {
          const hint = sel && !untouched ? (L.tryAgain || 'try another') : (L.tap || 'choose me');
          kids.push(T(x + bw / 2, y + 96, hint, { z: 15, w: 600, f: sel && !untouched ? '#a02d1e' : '#9b90b5' }));
        }
      });
      const lead = L.sentence || '';
      const say = !n ? (L.empty || 'Nothing to sort here yet.')
        : good ? `${L.yes || 'Yes.'} ${item.t} ${L.goes || 'belongs with'} ${bins[bi]}.${item.why ? ' ' + item.why : ''}`
          : bi === 0 ? `${lead}${(L.pick || 'Where does "{t}" go?').replace('{t}', item.t)}`
            : `${L.no || 'Not that group.'} ${L.readAgain || 'Think about what the groups have in common, then try again.'}`;
      return { kids, say };
    },
  },
  population: {
    subject: 'social',
    about: 'A town of 1,000 people and what births and deaths do to it: births and deaths per thousand each year, the yearly growth rate, the population after ten, twenty and thirty years, and the doubling time. For population, birth rate, death rate, growth rate, and why a population grows or shrinks.',
    params: {},
    sliders: [['b', 'Births each year (per 1,000 people)', 5, 45, 1, 20], ['d', 'Deaths each year (per 1,000 people)', 5, 45, 1, 10]],
    draw(v) {
      const b = v.b, d = v.d, r = (b - d) / 1000;
      const fmt = (n) => n.toLocaleString('en-IN');
      const pop = (t) => Math.round(1000 * Math.pow(1 + r, t));
      const years = [0, 10, 20, 30], vals = years.map(pop);
      const kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      kids.push(T(20, 36, 'A town of 1,000 people', { z: 25, a: 'start' }));
      const verdict = r > 0 ? `\u2191 growing ${Math.round(r * 1000) / 10}% a year` : r < 0 ? `\u2193 falling ${Math.round(-r * 1000) / 10}% a year` : '= not growing';
      const vw = verdict.length * 11 + 28;
      kids.push(R(586 - vw, 10, vw, 36, r > 0 ? '#e6f7f1' : r < 0 ? '#fde8e4' : '#efeaf6', { w: 2.5, s: r > 0 ? '#1d7a45' : r < 0 ? '#c0392b' : '#9b90b5', r: 18 }));
      kids.push(T(586 - vw / 2, 35, verdict, { z: 19, f: r > 0 ? '#136134' : r < 0 ? '#a02d1e' : '#6b5c88' }));
      // what is pushing the town up or down, in the sliders' own units
      kids.push(CIRC(28, 64, 8, C.g, { w: 2 }), T(44, 71, `${b} births`, { z: 19, a: 'start', f: '#136134' }));
      kids.push(CIRC(160, 64, 8, C.o, { w: 2 }), T(176, 71, `${d} deaths`, { z: 19, a: 'start', f: '#a02d1e' }));
      kids.push(T(285, 71, 'per 1,000/yr', { z: 18, w: 600, a: 'start', f: '#6b5c88' }));
      kids.push(T(586, 71, '1 house \u2248 250 people', { z: 18, w: 600, a: 'end', f: '#6b5c88' }));
      // the town itself, four times over: one house for about every 250 people, so a growing town
      // visibly fills its streets and a shrinking one leaves pale empty plots behind. Houses are
      // drawn bigger when there are few of them, so a small town still fills its card.
      const base = 250, counts = vals.map((n) => Math.max(1, Math.round(n / 250))), most = Math.max(...counts);
      const u = most <= 4 ? 1.5 : most <= 5 ? 1.35 : most <= 8 ? 1.15 : 1, cols = most <= 4 ? 2 : most <= 5 ? 3 : 4;
      const hw = 28 * u, sx = 31 * u, sy = 33 * u, gridW = (cols - 1) * sx + hw, rows = Math.ceil(most / cols);
      const hy0 = base - 3 - 17 * u, topRoof = hy0 - (rows - 1) * sy - 13 * u;
      kids.push(R(0, base, W, H - base, '#e9f2dc', { w: 0 }), L(12, base, 588, base, '#b7cf96', 3));
      for (const [cloudX, cloudY] of most > 8 ? [] : [[110, 102], [300, 92], [490, 102]]) {
        kids.push(s('ellipse', { cx: cloudX, cy: cloudY, rx: 42, ry: 13, fill: '#dcefff' }), s('ellipse', { cx: cloudX - 24, cy: cloudY + 5, rx: 26, ry: 10, fill: '#dcefff' }), s('ellipse', { cx: cloudX + 26, cy: cloudY + 5, rx: 28, ry: 10, fill: '#dcefff' }));
      }
      for (const tx of [155, 295, 435]) {
        kids.push(L(tx, base, tx, base - 30, '#8a5a2b', 5));
        kids.push(CIRC(tx, base - 46, 17, '#77a259', { w: 2 }), CIRC(tx - 13, base - 34, 11, '#a9cd8b', { w: 2 }), CIRC(tx + 13, base - 34, 11, '#a9cd8b', { w: 2 }));
      }
      const roofs = [C.o, C.y, C.b, C.g, C.p];
      const house = (x, y, i, ghost) => {
        if (ghost) {
          kids.push(s('path', { d: `M ${x} ${y} L ${x + hw / 2} ${y - 13 * u} L ${x + hw} ${y} L ${x + hw - 3 * u} ${y} L ${x + hw - 3 * u} ${y + 17 * u} L ${x + 3 * u} ${y + 17 * u} L ${x + 3 * u} ${y} Z`, fill: 'none', stroke: '#c3b3d9', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
          return;
        }
        kids.push(R(x + 3 * u, y, hw - 6 * u, 17 * u, '#fffdf7', { w: 2, r: 2 }));
        kids.push(s('path', { d: `M ${x} ${y + u} L ${x + hw / 2} ${y - 13 * u} L ${x + hw} ${y + u} Z`, fill: roofs[i % roofs.length], stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        kids.push(R(x + 11 * u, y + 7 * u, 7 * u, 10 * u, '#8a5a2b', { w: 0, r: 2 }));
        kids.push(CIRC(x + 7 * u, y + 6 * u, 2.2 * u, '#ffd166', { w: 0 }), CIRC(x + 21 * u, y + 6 * u, 2.2 * u, '#ffd166', { w: 0 }));
      };
      years.forEach((t, i) => {
        const cx = 85 + i * 140;
        for (let k = most - 1; k >= 0; k--) {
          house(cx - gridW / 2 + (k % cols) * sx, hy0 - Math.floor(k / cols) * sy, k + i, k >= counts[i]);
        }
        kids.push(T(cx, topRoof - 14, fmt(vals[i]), { z: 28, w: 800, f: INK }));
        kids.push(T(cx, base + 30, t === 0 ? 'now' : `in ${t} years`, { z: 19, w: 700, f: '#4c5a3a' }));
      });
      const words = r > 0
        ? `Births ${b}, deaths ${d} for every thousand people: the town grows by ${Math.round(r * 1000) / 10}% a year. In 30 years it has about ${fmt(vals[3])} people, doubling in about ${Math.round(70 / (r * 100))} years.`
        : r < 0
          ? `Births ${b}, deaths ${d}: more people die than are born, so the town falls to about ${fmt(vals[3])} in 30 years.`
          : `Births and deaths are equal at ${b}: the town stays at about 1,000 people.`;
      return { kids, say: words };
    },
  },
  freight: {
    subject: 'social',
    about: 'Moving one tonne of goods 100 to 2,000 km by road, rail, air or water, with the cost and the time each takes. The cheapest way is slow; the fastest is dear. For transport, roadways, railways, airways, waterways, and the lifelines of a country.',
    params: {},
    sliders: [['mode', 'How is it carried?', 0, 3, 1, 0], ['km', 'Distance (km)', 100, 2000, 100, 500]],
    sliderText: (v, key) => (key === 'mode' ? ['by road', 'by rail', 'by air', 'by water'][v.mode] : ''),
    // The load's cost and time are printed on the card, in the tag hanging on the load, so the sentence is spoken and
    // not printed a second time under the card where it would push Next off a phone.
    cardReadout: true,
    draw(v) {
      const km = Math.max(100, Math.min(2000, Math.round((v.km || 500) / 100) * 100));
      const mode = Math.max(0, Math.min(3, v.mode | 0));
      const ways = [
        { n: 'Road', rate: 8, speed: 45, load: 2, tint: '#E8853A' },
        { n: 'Rail', rate: 2, speed: 55, load: 6, tint: '#3A7BD5' },
        { n: 'Air', rate: 25, speed: 700, load: 4, tint: '#8338EC' },
        { n: 'Water', rate: 1.2, speed: 20, load: 12, tint: '#0E8A6B' },
      ];
      const rows = ways.map((w) => ({ ...w, cost: Math.round(w.rate * km), hours: Math.round((km / w.speed + w.load) * 10) / 10 }));
      const now = rows[mode];
      const cheap = rows.reduce((a, x) => (x.cost < a.cost ? x : a), rows[0]);
      const fast = rows.reduce((a, x) => (x.hours < a.hours ? x : a), rows[0]);
      const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
      const spell = (h) => (h >= 48 ? `${Math.round(h / 24)} days` : h >= 10 ? `${Math.round(h)} hours` : `${h} hours`);

      // ---- the valley, seen from the bank: sky, two hill layers with a town, a railway on the far slope, a river
      // that runs across the middle, and the near bank the load stands on. The bands are not parallel rulers: the
      // road curves up to meet the river's edge at the right, which is what makes it a place rather than a chart.
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'fr-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE2B0' }), s('stop', { offset: '100%', 'stop-color': '#FFF9EC' })]),
        s('linearGradient', { id: 'fr-water', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#CBE7F7' }), s('stop', { offset: '60%', 'stop-color': '#9AC8E8' }), s('stop', { offset: '100%', 'stop-color': '#7CB2D8' })]),
        s('linearGradient', { id: 'fr-bank', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#E8D3A6' }), s('stop', { offset: '100%', 'stop-color': '#D3B985' })]),
        s('radialGradient', { id: 'fr-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.55' }), s('stop', { offset: '70%', 'stop-color': '#FFD451', 'stop-opacity': '0.16' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'fr-tag', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFFDF6' }), s('stop', { offset: '100%', 'stop-color': '#FBF3DF' })]),
      ]), R(0, 0, W, H, '#FFFDF6', { w: 0 })];
      kids.push(R(0, 0, W, 190, 'url(#fr-sky)', { w: 0 }));
      kids.push(CIRC(516, 52, 34, 'url(#fr-sun)', { w: 0 }));
      kids.push(CIRC(516, 52, 15, '#FFC94D', { w: 0 }));
      kids.push(CIRC(516, 52, 15, 'none', { s: '#F0A93B', w: 2 }));
      for (const [cx, cy, rx] of [[286, 44, 32], [326, 38, 21], [92, 78, 25], [124, 73, 17]]) {
        kids.push(s('ellipse', { cx, cy, rx, ry: rx * 0.4, fill: '#FFFDF6', opacity: '0.9' }));
      }
      // far ridge, then the nearer one the town stands on; the near ridge is drawn over the rail line later
      kids.push(s('path', { d: 'M 0 158 Q 70 96 148 132 Q 214 162 280 128 Q 352 90 424 126 Q 486 156 546 122 Q 578 104 600 116 L 600 210 L 0 210 Z', fill: '#D9E9C6' }));
      kids.push(s('path', { d: 'M 0 186 Q 108 150 214 172 Q 312 194 404 168 Q 486 146 600 166 L 600 220 L 0 220 Z', fill: '#B4D497' }));
      for (const [tx, ty, ts] of [[62, 190, 0.95], [104, 182, 0.7]]) {
        kids.push(L(tx, ty, tx, ty - 11 * ts, '#7A5A32', 3.2 * ts));
        kids.push(CIRC(tx, ty - 16 * ts, 9.5 * ts, '#6E9B4E', { w: 1.5 * ts, s: '#557B3A' }));
      }
      const town = (cx, by, sc) => {
        kids.push(s('ellipse', { cx, cy: by + 1, rx: 44 * sc, ry: 3.2 * sc, fill: 'rgba(70,60,20,0.15)' }));
        for (const [dx, w, h, c] of [[-26, 22, 14, '#F7E7C6'], [-2, 18, 18, '#EFD9AE'], [20, 24, 12, '#F7E7C6']]) {
          const x = cx + dx * sc, y = by - h * sc;
          kids.push(R(x, y, w * sc, h * sc, c, { w: 1.5 * sc, s: '#8A6B43', r: 1.2 * sc }));
          kids.push(s('path', { d: `M ${x - 3 * sc} ${y} L ${x + (w / 2) * sc} ${y - 7.5 * sc} L ${x + (w + 3) * sc} ${y} Z`, fill: '#C0533A', stroke: '#8C3626', 'stroke-width': 1.3 * sc, 'stroke-linejoin': 'round' }));
        }
        kids.push(L(cx + 34 * sc, by, cx + 34 * sc, by - 18 * sc, '#8A6B43', 1.8 * sc));
        kids.push(R(cx + 28 * sc, by - 24 * sc, 12 * sc, 7 * sc, '#B9CBD4', { w: 1.2 * sc, s: '#6E7F88', r: 1 * sc }));
      };
      town(468, 168, 0.8);
      // ---- the railway: a sleeper bed with two steel rails, running along the far slope
      const railY = (x) => 200 - x * 0.016;
      for (let x = 4; x < 600; x += 24) {
        const y = railY(x);
        kids.push(R(x, y - 4.6, 11, 10, '#8A6A3E', { w: 0, r: 2 }));
      }
      kids.push(s('path', { d: `M 0 ${railY(0) - 3.2} L 600 ${railY(600) - 3.2}`, fill: 'none', stroke: '#9C9C98', 'stroke-width': 3 }));
      kids.push(s('path', { d: `M 0 ${railY(0) + 3.2} L 600 ${railY(600) + 3.2}`, fill: 'none', stroke: '#9C9C98', 'stroke-width': 3 }));
      // ---- the river: a broad band with a meandering far edge and a hard near edge, the near edge the bank the
      // road and the load stand on
      kids.push(s('path', { d: 'M 0 206 Q 120 198 240 204 Q 360 210 470 200 Q 540 194 600 198 L 600 268 Q 470 262 360 266 Q 220 271 120 266 Q 60 263 0 264 Z', fill: 'url(#fr-water)' }));
      kids.push(s('path', { d: 'M 0 206 Q 120 198 240 204 Q 360 210 470 200 Q 540 194 600 198', fill: 'none', stroke: '#6E9448', 'stroke-width': 4.5 }));
      for (let i = 0; i < 10; i++) {
        const y = 216 + (i % 5) * 9, x = 20 + ((i * 149) % 500);
        kids.push(L(x, y, x + 30 - (i % 3) * 6, y, '#FFFFFF', 1.8, { opacity: String(0.34 - (i % 5) * 0.04), 'stroke-linecap': 'round' }));
      }
      // the sun's reflection sits under it, broken into short strokes
      for (let i = 0; i < 5; i++) {
        kids.push(L(500 - i * 4, 214 + i * 9, 534 + i * 3, 214 + i * 9, '#FFF3C9', 2.6, { opacity: String(0.5 - i * 0.07), 'stroke-linecap': 'round' }));
      }
      // ---- the near bank: the road curves up from the bottom-left and meets the water's edge at the right
      kids.push(s('path', { d: 'M 0 264 Q 120 260 220 268 Q 360 278 600 266 L 600 300 L 0 300 Z', fill: 'url(#fr-bank)' }));
      kids.push(s('path', { d: 'M 0 264 Q 120 260 220 268 Q 360 278 600 266', fill: 'none', stroke: '#B59A68', 'stroke-width': 3 }));
      // the road itself: a pale track worn into the bank, its two ruts following the curve
      kids.push(s('path', { d: 'M 0 284 Q 150 276 300 288 Q 460 300 600 288 L 600 300 L 0 300 Z', fill: '#E8D2A4' }));
      for (const off of [2, 8]) {
        kids.push(s('path', { d: `M 0 ${290 + off} Q 150 ${282 + off} 300 ${294 + off} Q 460 ${306 + off} 600 ${294 + off}`, fill: 'none', stroke: '#CBB083', 'stroke-width': 2.4, opacity: '0.75' }));
      }
      // grass tufts on the near bank, so the frame has something at its own edge
      for (const [gx, gy] of [[26, 296], [58, 299], [404, 296], [470, 299], [540, 297]]) {
        kids.push(s('path', { d: `M ${gx} ${gy} q 2 -9 4 -1 q 3 -8 5 0 q 3 -6 4 1 Z`, fill: '#8FB86A', stroke: '#557B3A', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
      }

      // ---- one tonne of goods: the same crate, on whichever way carries it
      const crate = (cx, by, w, tint) => {
        const h = w * 0.76, x = cx - w / 2, y = by - h;
        kids.push(R(x, y, w, h, '#E0AE63', { w: 2.2, s: '#8A5A2B', r: 2 }));
        kids.push(L(x + 3, y + 3, x + w - 3, y + h - 3, '#B9803C', 2.6));
        kids.push(L(x + w - 3, y + 3, x + 3, y + h - 3, '#B9803C', 2.6));
        kids.push(R(x, y + h * 0.42, w, 3.4, tint, { w: 0 }));
      };
      const shadow = (cx, by, w, a = 0.2) => kids.push(s('ellipse', { cx, cy: by + 2, rx: w * 0.55, ry: 5, fill: `rgba(70,54,20,${a})` }));

      if (mode === 0) {
        // a flatbed lorry in the near foreground, the crate lashed down behind the cab. Every part is measured off
        // the bed, so the load sits on it and the wheels stand on the bank at any scale.
        const bx = 226, by = 294, sc = 1.5;
        const bed = by - 15 * sc, bedW = 54 * sc, bedX = bx - 38 * sc;
        shadow(bx, by, 64 * sc);
        kids.push(R(bedX, bed, bedW, 8 * sc, '#4A3B6B', { w: 2.2, s: '#2F2440', r: 2 * sc }));
        crate(bx - 14 * sc, bed, 22 * sc, '#E8853A');
        kids.push(L(bx - 24 * sc, bed - 2, bx - 24 * sc, bed - 19 * sc, '#8A5A2B', 2.6));
        kids.push(L(bx - 4 * sc, bed - 2, bx - 4 * sc, bed - 19 * sc, '#8A5A2B', 2.6));
        kids.push(s('path', { d: `M ${bedX + bedW} ${by - 4} L ${bedX + bedW} ${by - 28 * sc} L ${bx + 26 * sc} ${by - 34 * sc} L ${bx + 38 * sc} ${by - 33 * sc} L ${bx + 42 * sc} ${by - 6} Z`, fill: '#F2A03C', stroke: '#9A4A0C', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
        // the cab has to look like a cab: a door, a handle, a mirror, a lamp and a driver in the glass
        kids.push(R(bx + 24 * sc, by - 30 * sc, 9.4 * sc, 9.4 * sc, '#CFE6F2', { w: 1.8, s: '#6E7F88', r: 1.4 }));
        kids.push(CIRC(bx + 27.4 * sc, by - 24.6 * sc, 2.1 * sc, '#6B5A8A', { w: 0 }));
        kids.push(s('path', { d: `M ${bx + 24.6 * sc} ${by - 21 * sc} q ${2.4 * sc} ${-3.4 * sc} ${5 * sc} 0 Z`, fill: '#6B5A8A', stroke: 'none' }));
        kids.push(L(bedX + bedW + 8 * sc, by - 30 * sc, bedX + bedW + 8 * sc, by - 9 * sc, '#C97C24', 1.8));
        kids.push(L(bedX + bedW + 10 * sc, by - 17 * sc, bedX + bedW + 13 * sc, by - 17 * sc, '#8A4A0C', 1.8, { 'stroke-linecap': 'round' }));
        kids.push(L(bx + 40 * sc, by - 30 * sc, bx + 47 * sc, by - 30 * sc, '#4A3B6B', 1.6));
        kids.push(R(bx + 45 * sc, by - 33 * sc, 4 * sc, 6 * sc, '#4A3B6B', { w: 1.2, s: '#2F2440', r: 1 }));
        kids.push(CIRC(bx + 39 * sc, by - 11 * sc, 2.3 * sc, '#FFE9A8', { w: 1.2, s: '#C98A20' }));
        kids.push(R(bx + 40 * sc, by - 8 * sc, 5 * sc, 4 * sc, '#2F2440', { w: 0, r: 1 }));
        for (const wx of [bx - 26 * sc, bx + 26 * sc]) {
          kids.push(s('path', { d: `M ${wx - 10.5 * sc} ${by - 10 * sc} A ${10.5 * sc} ${10.5 * sc} 0 0 1 ${wx + 10.5 * sc} ${by - 10 * sc}`, fill: 'none', stroke: '#2F2440', 'stroke-width': 2.4 * sc }));
          kids.push(CIRC(wx, by - 7 * sc, 7 * sc, '#2F2440', { w: 0 }));
          kids.push(CIRC(wx, by - 7 * sc, 3 * sc, '#B9B2C6', { w: 0 }));
        }
      } else if (mode === 1) {
        // a goods engine with an open wagon, on the rails
        const bx = 320, sc = 1.25, by = railY(bx) - 8.6;
        shadow(bx - 26, by, 128, 0.16);
        kids.push(R(bx - 86, by - 17, 56, 12, '#4A3B6B', { w: 2.2, s: '#2F2440', r: 2 }));
        crate(bx - 72, by - 18, 26, '#3A7BD5');
        crate(bx - 44, by - 18, 22, '#3A7BD5');
        kids.push(s('path', { d: `M ${bx - 22} ${by - 4} L ${bx - 22} ${by - 28} L ${bx - 6} ${by - 35} L ${bx + 10} ${by - 35} L ${bx + 15} ${by - 4} Z`, fill: '#3A7BD5', stroke: '#1E4E8C', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
        kids.push(R(bx - 4, by - 31, 11, 9, '#CFE6F2', { w: 1.5, s: '#6E7F88', r: 1.2 }));
        kids.push(L(bx - 15, by - 36, bx - 15, by - 44, '#4A3B6B', 4.5, { 'stroke-linecap': 'round' }));
        kids.push(s('ellipse', { cx: bx - 15, cy: by - 47, rx: 7, ry: 4.6, fill: '#E6E1EE', opacity: '0.9' }));
        kids.push(R(bx - 24, by - 7, 42, 4, '#2F2440', { w: 0, r: 1 }));
        for (const wx of [bx - 76, bx - 56, bx - 36, bx - 12, bx + 6]) {
          kids.push(CIRC(wx, by, 5.4, '#2F2440', { w: 0 }));
          kids.push(CIRC(wx, by, 2.2, '#B9B2C6', { w: 0 }));
        }
      } else if (mode === 2) {
        // a cargo plane climbing over the valley, the crate in its open hold
        const bx = 322, by = 92, sc = 1.15;
        kids.push(s('path', { d: `M ${bx - 58} ${by} Q ${bx - 50} ${by - 13} ${bx - 18} ${by - 14} L ${bx + 32} ${by - 13} Q ${bx + 54} ${by - 13} ${bx + 60} ${by - 2} Q ${bx + 56} ${by + 7} ${bx + 36} ${by + 8} L ${bx - 28} ${by + 9} Q ${bx - 54} ${by + 9} ${bx - 58} ${by} Z`, fill: '#FBF7EE', stroke: '#4A3B6B', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${bx - 8} ${by + 5} L ${bx + 28} ${by + 24} L ${bx + 44} ${by + 24} L ${bx + 20} ${by + 4} Z`, fill: '#DCD3C6', stroke: '#4A3B6B', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${bx - 32} ${by + 1} L ${bx - 44} ${by - 24} L ${bx - 28} ${by - 24} L ${bx - 14} ${by - 3} Z`, fill: '#8338EC', stroke: '#4A1F86', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${bx + 22} ${by - 12} L ${bx + 24} ${by - 27} L ${bx + 33} ${by - 26} L ${bx + 33} ${by - 11} Z`, fill: '#8338EC', stroke: '#4A1F86', 'stroke-width': 2.1, 'stroke-linejoin': 'round' }));
        kids.push(CIRC(bx + 63, by - 1, 7, '#E8E2F2', { w: 0, x: { opacity: 0.5 } }));
        kids.push(L(bx + 61, by - 9, bx + 61, by + 7, '#4A3B6B', 2.2));
        for (let i = 0; i < 3; i++) kids.push(R(bx - 2 + i * 12, by - 5, 5, 4, '#4A3B6B', { w: 0, r: 1 }));
        kids.push(R(bx + 26, by - 8, 10, 8, '#E0AE63', { w: 1.5, s: '#8A5A2B', r: 1 }));
        // speed lines behind the tail
        for (let i = 0; i < 3; i++) kids.push(L(bx - 70 - i * 10, by - 6 + i * 5, bx - 56 - i * 10, by - 6 + i * 5, '#C9BCA6', 2.2, { opacity: String(0.5 - i * 0.12), 'stroke-linecap': 'round' }));
      } else {
        // a barge on the river, the crate on its deck
        const bx = 330, by = 236, sc = 1.3;
        shadow(bx, by + 10, 108, 0.14);
        kids.push(s('path', { d: `M ${bx - 66} ${by - 7} L ${bx + 56} ${by - 11} L ${bx + 70} ${by + 3} L ${bx + 60} ${by + 12} L ${bx - 60} ${by + 14} L ${bx - 72} ${by + 4} Z`, fill: '#6B5A8A', stroke: '#33284F', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
        kids.push(R(bx - 58, by - 9, 9, 18, '#8A7AA8', { w: 1.8, s: '#33284F', r: 1 }));
        kids.push(R(bx - 44, by - 23, 28, 13, '#F7E7C6', { w: 2, s: '#8A6B43', r: 2 }));
        kids.push(R(bx - 37, by - 19, 8, 7, '#CFE6F2', { w: 1.3, s: '#6E7F88', r: 1 }));
        crate(bx + 6, by - 11, 36, '#0E8A6B');
        kids.push(L(bx - 72, by + 19, bx - 44, by + 19, '#FFFFFF', 2.6, { opacity: '0.75', 'stroke-linecap': 'round' }));
        kids.push(L(bx - 82, by + 26, bx - 50, by + 26, '#FFFFFF', 2.2, { opacity: '0.45', 'stroke-linecap': 'round' }));
      }

      // ---- a porter on the near bank, hands shading his eyes, watching the load go: the one figure in the scene, and
      // the thing that gives the lorry and the crate their true size. Feet on the road, so he never floats.
      const porter = (px, py, sc) => {
        kids.push(s('ellipse', { cx: px, cy: py + 1, rx: 9 * sc, ry: 2.4 * sc, fill: 'rgba(70,54,20,0.24)' }));
        kids.push(L(px - 2.6 * sc, py, px - 1.4 * sc, py - 11 * sc, '#3F3459', 2.4 * sc, { 'stroke-linecap': 'round' }));
        kids.push(L(px + 2.6 * sc, py, px + 1.4 * sc, py - 11 * sc, '#3F3459', 2.4 * sc, { 'stroke-linecap': 'round' }));
        kids.push(s('path', { d: `M ${px - 6 * sc} ${py - 10 * sc} L ${px - 4.8 * sc} ${py - 23 * sc} L ${px + 4.8 * sc} ${py - 23 * sc} L ${px + 6 * sc} ${py - 10 * sc} Z`, fill: '#E8853A', stroke: '#9A4A0C', 'stroke-width': 1.2 * sc, 'stroke-linejoin': 'round' }));
        kids.push(L(px - 4.8 * sc, py - 21 * sc, px - 8.4 * sc, py - 15 * sc, '#E8853A', 2.3 * sc, { 'stroke-linecap': 'round' }));
        kids.push(L(px + 4.8 * sc, py - 21 * sc, px + 7.6 * sc, py - 26 * sc, '#E8853A', 2.3 * sc, { 'stroke-linecap': 'round' }));
        kids.push(CIRC(px, py - 27.4 * sc, 4.4 * sc, '#C98A5B', { w: 0 }));
        kids.push(s('path', { d: `M ${px - 5 * sc} ${py - 28.8 * sc} q ${5 * sc} ${-4.6 * sc} ${10 * sc} 0 Z`, fill: '#2F2440' }));
      };
      porter(104, 295, 0.78);

      // A few birds over the water and a bush at the near corner: the frame has something of its own, which is what
      // stops a landscape of bands reading as a chart.
      for (const [bx0, by0, bw] of [[150, 50, 7], [170, 43, 5.6], [188, 52, 6.4]]) {
        kids.push(s('path', { d: `M ${bx0 - bw} ${by0} q ${bw * 0.5} ${-bw * 0.55} ${bw} 0 q ${bw * 0.5} ${-bw * 0.55} ${bw} 0`, fill: 'none', stroke: '#6B5A8A', 'stroke-width': 1.7, 'stroke-linecap': 'round', opacity: '0.75' }));
      }
      kids.push(s('path', { d: 'M -6 300 Q 6 268 26 262 Q 44 258 52 276 Q 60 292 56 300 Z', fill: '#7FA95E', stroke: '#4F7238', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(s('path', { d: 'M 18 300 Q 22 282 34 280 Q 44 279 46 292 Q 47 298 45 300 Z', fill: '#93BC72', stroke: '#4F7238', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }));
      // ---- the consignment note, taped to the corner of the scene: paper, two strips of tape and a tilt, so it hangs
      // on the picture instead of floating over it. Cost and time in large type, the one read-out.
      kids.push(s('g', { transform: 'rotate(-1.6 120 59)' }, [
        R(17.5, 16.5, 208, 90, 'rgba(60,44,18,0.16)', { w: 0, r: 12 }),
        R(16, 14, 208, 90, 'url(#fr-tag)', { w: 2, s: '#D8B96A', r: 12 }),
        R(24, 7, 46, 15, 'rgba(250,241,214,0.82)', { w: 1, s: 'rgba(214,196,156,0.9)', r: 1.5 }),
        R(180, 9, 40, 14, 'rgba(250,241,214,0.8)', { w: 1, s: 'rgba(214,196,156,0.9)', r: 1.5 }),
        T(50, 37, `ONE TONNE · ${km} KM`, { z: 15, w: 700, a: 'start', f: '#8A7AA8' }),
        T(50, 75, rupees(now.cost), { z: 31, w: 800, a: 'start', f: '#2F2440' }),
        T(50, 96, spell(now.hours), { z: 18, w: 700, a: 'start', f: '#4A3B6B' }),
      ]));
      return { kids, say: `By ${now.n.toLowerCase()}: about ${rupees(now.cost)} and ${spell(now.hours)} for one tonne over ${km} km. The cheapest way is ${cheap.n.toLowerCase()} and the fastest is ${fast.n.toLowerCase()}, so the choice depends on what the goods are and how soon they are needed.` };
    },
  },
  cropyear: {
    subject: 'social',
    about: 'India\'s cropping year, month by month: the three seasons (kharif, rabi and zaid), when each is sown, when it grows and when it is harvested, and the crops that belong to each. For cropping seasons, kharif and rabi crops, and the agricultural calendar.',
    params: {},
    sliders: [['month', 'Month of the year', 1, 12, 1, 1]],
    draw(v) {
      const m = Math.max(1, Math.min(12, v.month | 0));
      const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const short = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
      const state = (sow, grow, harvest) => {
        const within = (a, b) => a <= b ? m >= a && m <= b : m >= a || m <= b;
        if (within(...sow)) return 'sowing';
        if (within(...grow)) return 'growing';
        if (within(...harvest)) return 'harvesting';
        return 'not in the field';
      };
      const seasons = [
        { name: 'Kharif', colour: C.g, pale: '#e6f7f1', sow: [6, 7], grow: [8, 9], harv: [10, 11], crops: 'rice, maize, cotton, groundnut' },
        { name: 'Rabi', colour: C.y, pale: '#fff7df', sow: [10, 12], grow: [1, 3], harv: [4, 5], crops: 'wheat, barley, peas, gram, mustard' },
        { name: 'Zaid', colour: C.o, pale: '#fff0eb', sow: [3, 3], grow: [4, 5], harv: [6, 6], crops: 'watermelon, cucumber, fodder' },
      ];
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, "India's cropping year", { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, names[m - 1], { z: 15, w: 800, a: 'end', f: INK }));
      short.forEach((s, i) => {
        const on = i + 1 === m;
        kids.push(R(12 + i * 48, 44, 44, 34, on ? C.hero : '#ffffff', { w: on ? 3 : 1.5, s: on ? C.hero : '#e3dccb', r: 9 }));
        kids.push(T(34 + i * 48, 67, s, { z: 16, w: 800, f: on ? '#ffffff' : '#7a6b99' }));
      });
      seasons.forEach((s, i) => {
        const y = 96 + i * 66, st = state(s.sow, s.grow, s.harv);
        kids.push(R(12, y, 576, 58, s.pale, { w: 2, s: s.colour, r: 12 }));
        kids.push(T(28, y + 24, s.name, { z: 18, w: 800, a: 'start', f: '#3a2a00' }));
        kids.push(T(28, y + 46, st, { z: 14, w: 700, a: 'start', f: st === 'not in the field' ? '#9b90b5' : '#6b5a8a' }));
        kids.push(T(566, y + 24, s.crops, { z: 14, w: 600, a: 'end', f: '#4a3b6b' }));
        kids.push(T(566, y + 45, i === 0 ? 'sown Jun-Jul, harvested Oct-Nov' : i === 1 ? 'sown Oct-Dec, harvested Mar-Apr' : 'grown Mar-Jun', { z: 14, w: 600, a: 'end', f: '#8a7aa8' }));
      });
      const doing = seasons.filter((s) => state(s.sow, s.grow, s.harv) !== 'not in the field').map((s) => `${s.name.toLowerCase()} crops are ${state(s.sow, s.grow, s.harv)}`);
      return { kids, say: `${names[m - 1]}: ${doing.join('; ') || 'the fields are between seasons'}. Kharif is the monsoon crop, rabi the winter crop, and zaid the short summer season.` };
    },
  },
  tigerreserve: {
    subject: 'social',
    about: 'A tiger reserve of a chosen size and how well it is protected: about one tiger needs twenty square kilometres, and poaching takes the rest. For wildlife conservation, Project Tiger, habitat, prey and poaching.',
    params: {},
    sliders: [['area', 'Forest in the reserve (sq km)', 100, 1000, 50, 500], ['protect', 'Protection from poaching (0-100)', 0, 100, 10, 50]],
    draw(v) {
      const area = v.area, prot = v.protect / 100;
      const cap = Math.round(area / 20), alive = Math.round(cap * (0.2 + 0.8 * prot)), lost = cap - alive;
      const kids = [R(0, 0, W, H, '#dff0f7', { w: 0 })];
      // morning sky, sun and far hills behind the reserve
      kids.push(CIRC(300, 30, 26, 'rgba(255,209,102,.35)', { w: 0 }), CIRC(300, 30, 17, '#ffd166', { w: 0 }));
      kids.push(s('path', { d: 'M 0 128 Q 90 92 190 116 Q 280 136 360 112 Q 470 82 600 118 L 600 300 L 0 300 Z', fill: '#b9dcab', stroke: 'none' }));
      kids.push(s('path', { d: 'M 0 168 Q 120 138 250 158 Q 390 178 600 150 L 600 300 L 0 300 Z', fill: '#93c47d', stroke: 'none' }));
      // the reserve boundary grows with the area; land outside it is fields
      const fw = 156 + ((area - 100) / 900) * 148, bx = 14 + fw;
      kids.push(R(14, 52, fw, 202, 'rgba(70,140,70,.20)', { w: 3, s: '#2f7d3a', r: 16, x: { 'stroke-dasharray': '9 7' } }));
      if (bx < 268) {
        // crop rows and a farmhouse on the land that is not reserve
        for (let i = 0; i < 4; i++) kids.push(L(bx + 16, 196 + i * 15, 322, 186 + i * 15, '#c9a86a', 4));
        kids.push(R(282, 150, 38, 28, '#fff4e0', { w: 2, r: 3 }));
        kids.push(s('path', { d: 'M 278 152 L 301 134 L 324 152 Z', fill: '#c96f4a', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        kids.push(R(296, 162, 10, 16, '#8a5a33', { w: 1.5 }));
      }
      // trees inside the boundary only, so a small reserve visibly holds fewer
      const tree = (x, y, k, dark) => {
        kids.push(R(x - 4 * k, y - 26 * k, 8 * k, 28 * k, '#7a4a26', { w: 1.5, r: 3 }));
        kids.push(CIRC(x, y - 46 * k, 24 * k, dark ? '#2e7d46' : '#3f9e57', { w: 2, s: '#256b3a' }));
        kids.push(CIRC(x - 18 * k, y - 32 * k, 16 * k, dark ? '#359052' : '#55b96e', { w: 2, s: '#256b3a' }));
        kids.push(CIRC(x + 18 * k, y - 32 * k, 16 * k, dark ? '#2e7d46' : '#48a862', { w: 2, s: '#256b3a' }));
      };
      [[44, 146, .8, 1], [98, 132, .65, 1], [150, 148, .85, 1], [204, 134, .7, 1], [254, 146, .8, 1], [300, 136, .62, 1],
       [70, 168, .55, 0], [176, 166, .5, 0], [276, 164, .55, 0]].forEach(([x, y, k, d]) => { if (x < bx - 20) tree(x, y, k, d); });
      // a waterhole and grass tufts on the reserve floor
      if (fw > 190) kids.push(s('ellipse', { cx: bx - 44, cy: 240, rx: 34, ry: 10, fill: '#8fd0e8', stroke: '#5aa7c7', 'stroke-width': 2 }));
      for (let i = 0; i < 9; i++) {
        const gx = 30 + i * ((fw - 44) / 8);
        kids.push(s('path', { d: `M ${gx} 252 q 3 -13 8 -16 M ${gx + 7} 252 q 0 -14 -5 -18`, fill: 'none', stroke: '#2f7d3a', 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
      }
      // one tiger, drawn as itself; a cub joins it while more than one survives
      const tiger = (cx, ground, k) => {
        const g = [];
        g.push(s('ellipse', { cx, cy: ground + 3, rx: 58 * k, ry: 7 * k, fill: 'rgba(40,80,40,.25)', stroke: 'none' }));
        g.push(s('path', { d: `M ${cx - 48 * k} ${ground - 52 * k} Q ${cx - 78 * k} ${ground - 66 * k} ${cx - 72 * k} ${ground - 96 * k}`, fill: 'none', stroke: INK, 'stroke-width': 13 * k, 'stroke-linecap': 'round' }));
        g.push(s('path', { d: `M ${cx - 48 * k} ${ground - 52 * k} Q ${cx - 78 * k} ${ground - 66 * k} ${cx - 72 * k} ${ground - 96 * k}`, fill: 'none', stroke: '#f59e2e', 'stroke-width': 8 * k, 'stroke-linecap': 'round' }));
        [-38, -16, 26, 44].forEach((lx) => {
          g.push(R(cx + (lx - 7) * k, ground - 34 * k, 14 * k, 34 * k, '#f59e2e', { w: 2.5, r: 6 * k }));
          g.push(L(cx + (lx - 6) * k, ground - 16 * k, cx + (lx + 6) * k, ground - 16 * k, INK, 3.5 * k));
        });
        g.push(s('ellipse', { cx, cy: ground - 52 * k, rx: 54 * k, ry: 27 * k, fill: '#f59e2e', stroke: INK, 'stroke-width': 3 }));
        g.push(s('ellipse', { cx: cx + 4 * k, cy: ground - 40 * k, rx: 38 * k, ry: 15 * k, fill: '#fff3e0', stroke: 'none' }));
        [-34, -14, 6, 24].forEach((sx) => g.push(s('path', { d: `M ${cx + sx * k} ${ground - 76 * k} q ${5 * k} ${13 * k} 0 ${26 * k}`, fill: 'none', stroke: INK, 'stroke-width': 5 * k, 'stroke-linecap': 'round' })));
        g.push(CIRC(cx + 38 * k, ground - 94 * k, 9 * k, '#f59e2e', { w: 2.5 }), CIRC(cx + 62 * k, ground - 96 * k, 9 * k, '#f59e2e', { w: 2.5 }));
        g.push(CIRC(cx + 52 * k, ground - 72 * k, 25 * k, '#f59e2e', { w: 3 }));
        g.push(s('ellipse', { cx: cx + 68 * k, cy: ground - 62 * k, rx: 15 * k, ry: 11 * k, fill: '#fff3e0', stroke: INK, 'stroke-width': 2 }));
        g.push(s('path', { d: `M ${cx + 74 * k} ${ground - 70 * k} l ${9 * k} ${3 * k} l ${-8 * k} ${6 * k} Z`, fill: '#c94f6d', stroke: INK, 'stroke-width': 1.5 }));
        g.push(CIRC(cx + 58 * k, ground - 78 * k, 3.4 * k, INK, { w: 0 }));
        [42, 52, 62].forEach((sx) => g.push(L(cx + sx * k, ground - 94 * k, cx + sx * k, ground - 85 * k, INK, 3.5 * k)));
        return g;
      };
      const tk = 0.62 + ((fw - 156) / 148) * 0.38, tcx = 14 + fw / 2 - 6;
      if (alive > 1) kids.push(...tiger(tcx - 74 * tk, 246, tk * 0.48));
      kids.push(...tiger(tcx + 18 * tk, 250, tk));
      // the front fence grows post by post with protection: none at 0, whole at 100
      const posts = Math.round(v.protect / 10);
      for (let i = 0; i < posts; i++) {
        const gap = (fw - 28) / posts, px = 24 + gap * (i + 0.5);
        if (i > 0) kids.push(L(px - gap, 240, px, 240, '#a9743f', 4), L(px - gap, 250, px, 250, '#a9743f', 4));
        kids.push(R(px - 3.5, 232, 7, 24, '#8a5a33', { w: 1.5, r: 3 }));
      }
      kids.push(R(22, 58, 104, 30, '#2f7d3a', { w: 0, r: 15 }));
      kids.push(T(74, 79, 'the reserve', { z: 18, w: 800, f: '#ffffff' }));
      kids.push(T(24, 36, 'A tiger reserve', { z: 25, w: 800, a: 'start', f: '#1e5631' }));
      // read-out panel: both bars on the same 50-tiger scale, the lost share greyed
      kids.push(R(334, 52, 254, 208, 'rgba(42,26,74,.18)', { w: 0, r: 16 }));
      kids.push(R(330, 48, 254, 208, '#fffdf6', { w: 2, s: '#cfe3c4', r: 16 }));
      const bar = (y, label, n, colour, extra) => {
        kids.push(T(348, y, label, { z: 19, w: 700, a: 'start', f: '#4a3b6b' }));
        kids.push(R(348, y + 10, 218, 24, '#e9f2e5', { w: 0, r: 9 }));
        if (extra) kids.push(R(348, y + 10, Math.max(8, (cap / 50) * 218), 24, '#c9c2d4', { w: 0, r: 9 }));
        kids.push(R(348, y + 10, Math.max(8, (n / 50) * 218), 24, colour, { w: 0, r: 9 }));
        kids.push(T(348, y + 62, `${n} tiger${n === 1 ? '' : 's'}`, { z: 30, w: 800, a: 'start', f: INK }));
      };
      bar(74, 'the forest can hold', cap, '#3f9e57', false);
      bar(154, 'tigers that survive', alive, '#f07f2e', true);
      if (lost > 0) kids.push(T(566, 216, `${lost} lost`, { z: 19, w: 800, a: 'end', f: '#7a7390' }));
      // shield showing the protection level, filled to the same share
      const sh = 'M 358 230 l 11 -4 l 11 4 v 9 q 0 10 -11 14 q -11 -4 -11 -14 Z';
      kids.push(s('path', { d: sh, fill: '#e9f2e5', stroke: '#2f7d3a', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      if (prot > 0) kids.push(...clipTo('tr-shield', 356, 253 - 27 * prot, 26, 27 * prot,
        [s('path', { d: sh, fill: '#3f9e57', stroke: 'none' })]));
      kids.push(T(390, 248, `${v.protect}% protected`, { z: 19, w: 800, a: 'start', f: '#1e5631' }));
      // front edge: the rule the whole card runs on
      kids.push(R(0, 262, W, 38, '#1e5631', { w: 0 }));
      kids.push(T(18, 288, 'one tiger needs about 20 sq km', { z: 19, w: 700, a: 'start', f: '#ffffff' }));
      kids.push(T(582, 288, `${area} sq km of forest`, { z: 19, w: 800, a: 'end', f: '#ffd166' }));
      return { kids, say: `${area} sq km can hold about ${cap} tigers. With ${v.protect}% protection, about ${alive} survive: poaching, shrinking habitat and fewer prey are what take the rest.` };
    },
  },
  trade: {
    subject: 'social',
    about: 'A tax on an imported toy and what it does to the price, against a toy made at home: the buyer switches when the import becomes dearer, which is what a trade barrier is for. For foreign trade, imports, trade barriers, tariffs and protecting domestic producers.',
    params: {},
    sliders: [['tariff', 'Tax on the imported toy (%)', 0, 100, 5, 0], ['cost', 'Price of the Indian toy (₹)', 150, 400, 10, 250]],
    draw(v) {
      const base = 200, price = Math.round(base * (1 + v.tariff / 100)), home = v.cost, importWins = price < home;
      const tax = price - base, maxP = Math.max(price, home) * 1.1;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'tr-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF6DE' }), s('stop', { offset: '100%', 'stop-color': '#FFE9C4' })]),
      ]), R(0, 0, W, H, 'url(#tr-wall)', { w: 0 })];
      // the shop awning over both toys, and the counter they stand behind
      for (let i = 0; i < 12; i++) kids.push(R(i * 50, 0, 50, 34, i % 2 ? '#FFFDF6' : '#F09046', { w: 0 }));
      for (let i = 0; i < 12; i++) kids.push(s('path', { d: `M ${i * 50} 34 A 25 13 0 0 0 ${(i + 1) * 50} 34 Z`, fill: i % 2 ? '#FFFDF6' : '#F09046' }));
      kids.push(R(0, 252, W, 48, '#B07A45', { w: 0 }), R(0, 244, W, 10, '#8A5A2E', { w: 0 }));
      for (let x = 60; x < W; x += 90) kids.push(L(x, 258, x, 296, '#9A683A', 3));
      kids.push(T(20, 70, 'Two toys in the shop', { z: 20, w: 800, a: 'start', f: '#7A4A21' }));
      kids.push(R(452, 44, 128, 30, '#FFFDF6', { w: 2.5, s: '#C9A25E', r: 16 }), T(516, 65, `tax ${v.tariff}%`, { z: 19, w: 800, f: '#A8481A' }));
      // the same toy car on both shelves, so price is the only difference a buyer sees
      const car = (cx, body, dark) => {
        const y = 196;
        kids.push(s('ellipse', { cx, cy: y + 3, rx: 82, ry: 6, fill: 'rgba(90,64,24,0.22)' }));
        kids.push(R(cx - 74, y - 36, 148, 30, body, { w: 3, r: 14 }));
        kids.push(s('path', { d: `M ${cx - 44} ${y - 36} L ${cx - 29} ${y - 60} Q ${cx - 26} ${y - 65} ${cx - 17} ${y - 65} L ${cx + 22} ${y - 65} Q ${cx + 31} ${y - 65} ${cx + 36} ${y - 58} L ${cx + 50} ${y - 36} Z`, fill: body, stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
        kids.push(R(cx - 25, y - 57, 25, 18, '#DFF2FF', { w: 2, r: 5 }), R(cx + 5, y - 57, 25, 18, '#DFF2FF', { w: 2, r: 5 }));
        kids.push(CIRC(cx + 62, y - 24, 7, '#FFC94D', { w: 2 }), R(cx - 74, y - 21, 10, 9, '#FFF3D6', { w: 0, r: 3 }));
        kids.push(L(cx - 66, y - 14, cx + 66, y - 14, dark, 4));
        for (const wx of [cx - 45, cx + 45]) kids.push(CIRC(wx, y - 7, 15, '#3A3358', { w: 2.5 }), CIRC(wx, y - 7, 6.5, '#FFFDF6', { w: 2 }));
      };
      const cols = [
        { cx: 155, name: 'Imported toy', note: tax ? `₹${base} + ₹${tax} tax` : `₹${base} + no tax`, worth: price, body: importWins ? '#3A86FF' : '#A9C4E8', dark: '#1F63D9', chosen: importWins },
        { cx: 445, name: 'Indian toy', note: 'made at home', worth: home, body: importWins ? '#E3C98F' : '#FFB703', dark: '#C4651F', chosen: !importWins },
      ];
      cols.forEach((c) => {
        // a dashed ring and a tick pill mark the chosen toy, so the winner never rests on colour alone
        if (c.chosen) kids.push(R(c.cx - 102, 84, 204, 120, 'none', { w: 3.5, s: '#77A259', r: 20, x: { 'stroke-dasharray': '9 7' } }));
        kids.push(T(c.cx, 106, c.name, { z: 23, w: 800 }));
        car(c.cx, c.body, c.dark);
        kids.push(R(c.cx - 96, 196, 192, 9, '#8A5A2E', { w: 0, r: 4 }));
        if (c.chosen) kids.push(CIRC(c.cx + 102, 84, 16, '#77A259', { w: 2.5, s: '#4E7038' }), T(c.cx + 102, 91, '✓', { z: 20, w: 800, f: '#FFFDF6' }));
        // the price bar keeps the old comparison, the tag carries the number big
        const bw = Math.max(18, (c.worth / maxP) * 176);
        kids.push(R(c.cx - 88, 210, 176, 10, '#F1E3C8', { w: 0, r: 5 }), R(c.cx - 88, 210, bw, 10, c.chosen ? '#77A259' : '#C9B896', { w: 0, r: 6 }));
        kids.push(T(c.cx, 244, `₹${c.worth}`, { z: 31, w: 800, f: c.chosen ? '#3E6B2A' : '#6B5A3A' }));
        kids.push(T(c.cx, 126, c.note, { z: 18, w: 700, f: '#7A4A21' }));
      });
      // the tax itself, as coins stacking up beside the imported car
      const coins = Math.round(v.tariff / 20);
      for (let i = 0; i < coins; i++) kids.push(CIRC(240, 184 - i * 12, 11, '#FFC94D', { w: 2.5, s: '#C98A1B' }), T(240, 190 - i * 12, '₹', { z: 18, w: 800, f: '#8A5A00' }));
      const chosen = importWins ? 'the imported toy' : 'the Indian toy';
      kids.push(R(112, 260, 376, 34, '#FFFDF6', { w: 2.5, s: '#C9A25E', r: 17 }));
      kids.push(T(300, 284, `buyers choose ${chosen}`, { z: 20, w: 800, f: importWins ? '#1F63D9' : '#A05600' }));
      const say = v.tariff === 0
        ? `With no tax, the imported toy costs ₹${price} and the Indian toy ₹${home}, so buyers choose ${chosen}. A tax is what a government uses to change that.`
        : `With a ${v.tariff}% tax the imported toy costs ₹${price} and the Indian toy ₹${home}, so buyers choose ${chosen}. The tax is a trade barrier: it protects the maker at home, and buyers pay more.`;
      return { kids, say };
    },
  },
  printing: {
    subject: 'social',
    about: 'A hundred-page book made by hand, by woodblock or by printing press, and how many days each takes for a run of copies. For the print revolution, the cost of books, the reading public and why print spread ideas so fast.',
    params: {},
    sliders: [['method', 'How is the book made?', 0, 2, 1, 0], ['copies', 'How many copies?', 1, 1000, 1, 100]],
    sliderText: (v, key) => (key === 'method' ? ['copied by hand','printed from a woodblock','printed on a press'][v.method] : ''),
    draw(v) {
      const pages = 100, copies = v.copies, method = Math.max(0, Math.min(2, v.method | 0));
      const ways = [
        { n: 'Hand copy', pd: 5, note: 'one book at a time' },
        { n: 'Woodblock', pd: 60, note: 'carved blocks' },
        { n: 'Printing press', pd: 5000, note: 'movable type' },
      ];
      const rows = ways.map((w, i) => ({ ...w, i, days: Math.max(1, Math.round((pages * copies) / w.pd)) }));
      const maxDays = Math.max(...rows.map((r) => r.days));
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'pr-wall', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF6DE' }), s('stop', { offset: '100%', 'stop-color': '#FFE9C4' })]),
      ]), R(0, 0, W, H, 'url(#pr-wall)', { w: 0 })];
      kids.push(T(16, 30, `${copies} ${copies === 1 ? 'copy' : 'copies'} of a ${pages}-page book`, { z: 20, w: 800, a: 'start', f: '#7A4A21' }));
      kids.push(T(584, 30, 'how long each takes', { z: 18, w: 700, a: 'end', f: '#7A6B99' }));
      // each way of making the book, drawn as its own bench in the workshop
      const bench = (cx, j) => {
        if (j === 0) {
          // a candle, a sheet on a slanted desk, a quill resting in its ink pot
          kids.push(R(cx - 76, 130, 11, 32, '#FFF3D6', { w: 2, r: 3 }), s('ellipse', { cx: cx - 70, cy: 121, rx: 5, ry: 9, fill: '#FFB703', stroke: '#C4651F', 'stroke-width': 2 }));
          kids.push(s('path', { d: `M ${cx - 56} 166 L ${cx + 34} 166 L ${cx + 22} 136 L ${cx - 44} 136 Z`, fill: '#B07A45', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
          kids.push(s('path', { d: `M ${cx - 40} 160 L ${cx + 16} 160 L ${cx + 8} 112 L ${cx - 32} 112 Z`, fill: '#FFFDF6', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
          for (let i = 0; i < 4; i++) kids.push(L(cx - 30 + i * 2, 124 + i * 10, cx + 2 - i, 124 + i * 10, '#8A7AA8', 3));
          kids.push(s('path', { d: `M ${cx + 34} 152 Q ${cx + 44} 104 ${cx + 74} 84 Q ${cx + 70} 128 ${cx + 42} 156 Z`, fill: '#FFFDF6', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
          kids.push(L(cx + 38, 154, cx + 68, 92, '#C9B896', 3));
          kids.push(R(cx + 28, 148, 22, 18, '#3A3358', { w: 2.5, r: 4 }), R(cx + 32, 143, 14, 7, '#3A3358', { w: 2, r: 3 }));
        } else if (j === 1) {
          // the carved block, its ink dish and brush, and a printed sheet beside it
          kids.push(R(cx - 78, 146, 20, 20, '#3A3358', { w: 2.5, r: 4 }), s('ellipse', { cx: cx - 68, cy: 146, rx: 10, ry: 4, fill: '#14102A' }));
          kids.push(R(cx - 48, 116, 84, 50, '#C98A4B', { w: 2.5, r: 6 }), R(cx - 40, 123, 68, 36, 'none', { w: 2, s: '#8A5A2E', r: 4 }));
          for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) kids.push(L(cx - 32 + k * 17, 133 + i * 11, cx - 23 + k * 17, 133 + i * 11, '#FFF3D6', 4));
          kids.push(L(cx - 6, 82, cx + 22, 118, '#8A5A2E', 7), s('path', { d: `M ${cx + 16} 112 L ${cx + 32} 128 L ${cx + 14} 132 L ${cx + 6} 118 Z`, fill: '#3A3358', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
          kids.push(s('path', { d: `M ${cx + 46} 166 L ${cx + 80} 166 L ${cx + 74} 104 L ${cx + 50} 104 Z`, fill: '#FFFDF6', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
          for (let i = 0; i < 5; i++) kids.push(L(cx + 55, 116 + i * 10, cx + 71, 116 + i * 10, '#8A7AA8', 3));
        } else {
          // the press frame, its screw and handle, and a sheet under the platen
          kids.push(R(cx - 68, 74, 13, 92, '#8A5A2E', { w: 2.5, r: 3 }), R(cx + 55, 74, 13, 92, '#8A5A2E', { w: 2.5, r: 3 }));
          kids.push(R(cx - 76, 60, 152, 16, '#B07A45', { w: 2.5, r: 5 }));
          kids.push(R(cx - 6, 76, 12, 38, '#6B5A3A', { w: 2.5 }));
          kids.push(L(cx - 40, 90, cx + 40, 90, '#6B5A3A', 6), CIRC(cx - 44, 90, 8, '#FFB703', { w: 2.5 }), CIRC(cx + 44, 90, 8, '#FFB703', { w: 2.5 }));
          kids.push(R(cx - 46, 114, 92, 13, '#3A3358', { w: 2.5, r: 4 }));
          kids.push(R(cx - 38, 129, 76, 32, '#FFFDF6', { w: 2.5, r: 3 }));
          for (let i = 0; i < 3; i++) kids.push(L(cx - 28, 139 + i * 9, cx + 28, 139 + i * 9, '#8A7AA8', 3));
          kids.push(R(cx - 58, 161, 116, 7, '#8A5A2E', { w: 0, r: 3 }));
        }
      };
      rows.forEach((r, j) => {
        const x = 14 + j * 194, cx = x + 92, sel = j === method;
        const bw = Math.max(10, (Math.log10(r.days + 1) / Math.log10(maxDays + 1)) * 152);
        kids.push(R(x, 46, 184, 246, sel ? '#FFF3D6' : '#FFFDF6', { w: sel ? 3.5 : 2, s: sel ? '#E8B44A' : '#E3DCCB', r: 16 }));
        bench(cx, j);
        kids.push(R(x + 12, 166, 160, 8, '#B07A45', { w: 0, r: 4 }));
        if (sel) kids.push(CIRC(x + 158, 68, 14, '#77A259', { w: 2.5, s: '#4E7038' }), T(x + 158, 75, '✓', { z: 19, w: 800, f: '#FFFDF6' }));
        kids.push(T(cx, 196, r.n, { z: 22, w: 800 }));
        kids.push(T(cx, 218, r.note, { z: 18, w: 600, f: '#7A6B99' }));
        kids.push(T(cx, 250, r.days >= 365 ? `${(r.days / 365).toFixed(1)} years` : `${r.days} ${r.days === 1 ? 'day' : 'days'}`, { z: 30, w: 800, f: sel ? '#A05600' : '#4A3B6B' }));
        kids.push(R(x + 16, 258, 152, 10, '#F1E3C8', { w: 0, r: 5 }), R(x + 16, 258, Math.min(152, bw), 10, sel ? C.o : C.b, { w: 0, r: 5 }));
        kids.push(T(cx, 286, `${r.pd.toLocaleString('en-IN')} pages a day`, { z: 18, w: 700, f: '#7A4A21' }));
      });
      const chosen = rows[method];
      return { kids, say: `By ${chosen.n.toLowerCase()}, ${copies} copies of a ${pages}-page book take about ${chosen.days >= 365 ? (chosen.days / 365).toFixed(1) + ' years' : chosen.days + ' days'}. The press is so much faster that books became cheap, and more people could read them.` };
    },
  },
  clozeline: {
    subject: 'english',
    about: 'A sentence the book uses, with one word taken out: choose the word that completes it from four the chapter teaches. For reading for meaning, using the words around a gap, and vocabulary in context.',
    params: { items: [], labels: {} },
    // The card is the control: the four words are tiles a child taps, and the sentence is turned between with arrows
    // under the card. Two sliders over a sentence a child can already see read as a form, not as a card.
    drawnControls: ['item', 'choice'],
    pagedControl: 'item',
    resets: ['choice'],
    dynamicSliders: (p) => {
      // Four sentences at most: the card draws four rows of words and slices the pack to four, so the slider must stop
      // where the card does. It used to allow a fifth position that drew the fourth sentence again.
      const n = Math.max(1, Math.min(4, (p.items || []).length)), L = p.labels || {};
      // The word slider has five positions, not four: 0 is "nothing chosen yet", 1-4 are the four words. With four
      // positions the first button could never be picked, because position 0 had to stand for the empty state and
      // choosing it showed no right/wrong at all.
      return [['item', L.pickItem || 'Pick a sentence', 0, n - 1, 1, 0], ['choice', L.pickChoice || 'Which word fills the gap?', 0, 4, 1, 0]];
    },
    draw(v, p) {
      const items = (p.items || []).slice(0, 4), L = p.labels || {};
      const n = Math.max(1, Math.min(4, items.length));
      const ii = Math.max(0, Math.min(n - 1, v.item | 0));
      const it = items[ii] || { before: '', after: '', options: [], answer: 0 };
      // 0 on the word slider is "nothing chosen yet"; 1-4 are the four buttons, so the first button is pickable.
      const pick = Math.max(-1, Math.min(3, (v.choice | 0) - 1));
      const good = pick === it.answer;
      const cap = (str) => { const x = String(str || ''); return x ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
      // Put the pieces together without the bare spaces a gap leaves before its own punctuation: the book's
      // sentence "Both of them skipped the ___." must not read "the ___ ." on a child's screen.
      const glue = (...parts) => parts.join(' ').replace(/\s+/g, ' ').replace(/\s+([,.;:!?…%)\]’”])/g, '$1').replace(/([‘“(\[])\s+/g, '$1').trim();
      const fit = (str, max) => { const ws = String(str || '').split(/\s+/).filter(Boolean), out = []; let line = ''; for (const x of ws) { const next = line ? line + ' ' + x : x; if (next.length > max && line) { out.push(line); line = x; } else line = next; } if (line) out.push(line); return out; };
      // No header strip: the card's own title above it already says "Finish the sentence", and a second copy of the
      // same words inside the picture read as a printing mistake. The sentence is the top of the card.
      const kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      // the sentence, with the gap where the word was
      const gap = it.options[it.answer] === undefined ? '' : '________';
      const lines = fit(cap(glue(it.before, gap, it.after)), 46).slice(0, 3);
      // Centre the block in the space above the four buttons, so a short poem line does not leave the card top-heavy.
      const topY = lines.length <= 1 ? 82 : lines.length === 2 ? 70 : 58;
      lines.forEach((ln, i) => kids.push(T(16, topY + i * 26, ln, { z: 19, w: 600, a: 'start', f: INK })));
      if (!lines.length) kids.push(T(16, topY, gap, { z: 19, w: 600, a: 'start', f: INK }));
      // four words: the answer and three more the chapter teaches
      (it.options || []).slice(0, 4).forEach((word, j) => {
        // 62 units tall so the tile is a thumb-sized target on a phone (about 32 px at 390 wide), not a line of text
        // with a box round it.
        const x = 16 + (j % 2) * 288, y = 148 + Math.floor(j / 2) * 72;
        const sel = j === pick, right = sel && j === it.answer, wrong = sel && j !== it.answer;
        const tile = [
          R(x, y + 4, 280, 62, '#e8ddc3', { w: 0, r: 14 }),
          R(x, y, 280, 62, right ? '#d9f5e4' : wrong ? '#fde8e4' : '#ffffff', { w: sel ? 5 : 2, s: right ? '#1d7a45' : wrong ? '#c0392b' : '#e3dccb', r: 14 }),
          T(x + 140, y + 39, word, { z: 21, w: sel ? 800 : 700, f: right ? '#136134' : wrong ? '#a02d1e' : INK }),
          right ? T(x + 254, y + 24, '\u2713', { z: 18, w: 800, f: '#1d7a45' }) : null,
          wrong ? T(x + 254, y + 24, '\u2715', { z: 18, w: 800, f: '#c0392b' }) : null,
        ];
        // The tile is the button: a child taps the word, and the whole tile answers, not only its lettering.
        kids.push(s('g', { 'data-choice': `choice:${j + 1}`, role: 'button', tabindex: '0', 'aria-label': word, style: 'cursor:pointer' }, tile));
      });
      // Cap the finished sentence, not just its opening words: when the gap is the first word, the answer is the
      // first word of the sentence a child reads back.
      const sentence = cap(glue(it.before, it.options[it.answer] || '', it.after));
      const say = good
        ? `${L.yes || 'Yes.'} ${sentence}`
        : pick < 0
          ? (L.pick || 'Which word completes the sentence? Read the words around the gap.')
          : `${L.no || 'Not that word.'} ${L.readAgain || 'Read the words on both sides of the gap and try again.'}`;
      return { kids, say };
    },
  },
  materials: {
    subject: 'science',
    about: 'Clay, mud and grass turned into the things people use: a pot shaped and fired, a brick moulded and baked, a wall built and plastered. For natural materials, shaping, drying, firing and how a material becomes a useful thing.',
    params: {},
    sliders: [['what', 'What are we making?', 0, 2, 1, 0], ['step', 'Which step?', 0, 2, 1, 0]],
    sliderText: (v, key) => ({ what: ['a clay pot','a brick','a mud wall'], step: ['the raw material','shaped','finished'] })[key]?.[v[key]] || '',
    draw(v) {
      const w = Math.max(0, Math.min(2, v.what | 0)), st = Math.max(0, Math.min(2, v.step | 0));
      const ways = [
        { name: 'Clay pot', steps: [['wet clay', 'dug and pounded'], ['shaped pot', 'shaped by hand'], ['fired pot', 'fired in the kiln']] },
        { name: 'Brick', steps: [['wet mud', 'mixed with water'], ['moulded brick', 'pressed in a mould'], ['baked brick', 'fired in the kiln']] },
        { name: 'Mud wall', steps: [['mud and grass', 'mixed with straw'], ['wall', 'built in layers'], ['plastered house', 'smoothed smooth']] },
      ];
      const way = ways[w];
      // A potter's yard in the morning: sky, hills and a tree behind, three stations on the packed earth,
      // and the names chalked on the yard's front edge. The station the child is on gets the sun's ring;
      // a finished station keeps its tick, so done / here / next never rests on colour alone.
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'mat-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE3AE' }), s('stop', { offset: '100%', 'stop-color': '#FFF6E2' })]),
        s('linearGradient', { id: 'mat-yard', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#EAD3A4' }), s('stop', { offset: '100%', 'stop-color': '#D9B87E' })]),
        s('radialGradient', { id: 'mat-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.55' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('radialGradient', { id: 'mat-fire' }, [s('stop', { offset: '0%', 'stop-color': '#FFB03A', 'stop-opacity': '0.85' }), s('stop', { offset: '100%', 'stop-color': '#FF7A59', 'stop-opacity': '0' })]),
      ]), R(0, 0, W, H, 'url(#mat-sky)', { w: 0 })];
      kids.push(CIRC(300, 42, 52, 'url(#mat-sun)', { w: 0 }), CIRC(300, 42, 17, '#FFC94D', { w: 2, s: '#F0A93B' }));
      for (const [cx, cy, rx] of [[150, 40, 30], [182, 34, 19], [452, 52, 26], [480, 46, 16]]) {
        kids.push(s('ellipse', { cx, cy, rx, ry: rx * 0.38, fill: '#FFFDF6', opacity: '0.9' }));
      }
      kids.push(s('path', { d: 'M 0 196 Q 110 158 230 182 Q 350 204 470 176 Q 545 160 600 178 L 600 246 L 0 246 Z', fill: '#C9DFAC' }));
      kids.push(s('path', { d: 'M 0 214 Q 150 192 300 208 Q 450 224 600 204 L 600 246 L 0 246 Z', fill: '#AECD8C' }));
      // one tree at each end of the yard, behind the stations
      for (const [tx, ty, sc] of [[34, 214, 1], [568, 210, 0.85]]) {
        kids.push(L(tx, ty, tx, ty - 34 * sc, '#7A5A32', 5 * sc, { 'stroke-linecap': 'round' }));
        kids.push(CIRC(tx, ty - 48 * sc, 21 * sc, '#6E9B4E', { w: 2, s: '#557B3A' }));
        kids.push(CIRC(tx - 15 * sc, ty - 36 * sc, 14 * sc, '#7FA95E', { w: 0 }));
        kids.push(CIRC(tx + 15 * sc, ty - 38 * sc, 15 * sc, '#93BC72', { w: 0 }));
      }
      kids.push(R(0, 232, W, 14, 'url(#mat-yard)', { w: 0 }));
      kids.push(L(0, 232, W, 232, '#B59A68', 2.5));

      const BASE = 238;   // every station stands on the same packed earth
      const shadow = (cx, rx) => kids.push(s('ellipse', { cx, cy: BASE + 2, rx, ry: 5, fill: 'rgba(90,64,24,0.22)' }));
      // a heap of wet earth, with the dents of the hands that pounded it
      const mound = (cx, fill, dark, straw) => {
        shadow(cx, 52);
        kids.push(s('path', { d: `M ${cx - 50} ${BASE} Q ${cx - 46} ${BASE - 34} ${cx - 22} ${BASE - 44} Q ${cx} ${BASE - 56} ${cx + 24} ${BASE - 44} Q ${cx + 46} ${BASE - 32} ${cx + 50} ${BASE} Z`, fill, stroke: dark, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
        for (const [dx, dy, rx] of [[-24, -22, 10], [2, -34, 12], [26, -18, 9]]) {
          kids.push(s('ellipse', { cx: cx + dx, cy: BASE + dy, rx, ry: rx * 0.42, fill: dark, opacity: '0.28' }));
        }
        if (straw) for (const [dx, dy, a] of [[-34, -30, -28], [-12, -48, -12], [14, -50, 16], [34, -32, 30], [0, -26, 4]]) {
          kids.push(L(cx + dx, BASE + dy, cx + dx + a * 0.45, BASE + dy - 13, '#E8C95A', 3, { 'stroke-linecap': 'round' }));
        }
      };
      const bucket = (cx) => {
        shadow(cx, 20);
        kids.push(s('path', { d: `M ${cx - 17} ${BASE - 30} L ${cx + 17} ${BASE - 30} L ${cx + 13} ${BASE} L ${cx - 13} ${BASE} Z`, fill: '#7FA8B8', stroke: '#4A6B78', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
        kids.push(s('ellipse', { cx, cy: BASE - 30, rx: 17, ry: 4.6, fill: '#BFE3F2', stroke: '#4A6B78', 'stroke-width': 2 }));
        kids.push(s('path', { d: `M ${cx - 17} ${BASE - 30} Q ${cx} ${BASE - 52} ${cx + 17} ${BASE - 30}`, fill: 'none', stroke: '#4A6B78', 'stroke-width': 2.4 }));
      };
      // a pot with a neck and a rim, so it reads as a pot and not a bucket
      const pot = (cx, by, sc, fill, dark, band) => {
        const top = by - 74 * sc;
        kids.push(s('path', { d: `M ${cx - 19 * sc} ${top} Q ${cx - 18 * sc} ${top + 16 * sc} ${cx - 31 * sc} ${top + 32 * sc} Q ${cx - 36 * sc} ${by - 10 * sc} ${cx - 17 * sc} ${by} L ${cx + 17 * sc} ${by} Q ${cx + 36 * sc} ${by - 10 * sc} ${cx + 31 * sc} ${top + 32 * sc} Q ${cx + 18 * sc} ${top + 16 * sc} ${cx + 19 * sc} ${top} Z`, fill, stroke: dark, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
        kids.push(s('ellipse', { cx, cy: top, rx: 20 * sc, ry: 6 * sc, fill: dark, stroke: dark, 'stroke-width': 2 }));
        kids.push(s('ellipse', { cx, cy: top, rx: 13 * sc, ry: 3.6 * sc, fill: '#3A2410' }));
        if (band) {
          kids.push(s('path', { d: `M ${cx - 33 * sc} ${by - 34 * sc} Q ${cx} ${by - 26 * sc} ${cx + 33 * sc} ${by - 34 * sc}`, fill: 'none', stroke: '#FFE3AE', 'stroke-width': 4 * sc }));
          kids.push(s('path', { d: `M ${cx - 30 * sc} ${by - 22 * sc} Q ${cx} ${by - 15 * sc} ${cx + 30 * sc} ${by - 22 * sc}`, fill: 'none', stroke: '#FFE3AE', 'stroke-width': 3 * sc }));
        }
        kids.push(s('path', { d: `M ${cx - 24 * sc} ${top + 30 * sc} Q ${cx - 28 * sc} ${by - 24 * sc} ${cx - 20 * sc} ${by - 12 * sc}`, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 4 * sc, opacity: '0.35', 'stroke-linecap': 'round' }));
      };
      // the kiln: a brick dome with its mouth open and the fire inside it
      const kiln = (cx) => {
        shadow(cx, 58);
        kids.push(s('path', { d: `M ${cx - 54} ${BASE} L ${cx - 54} ${BASE - 40} Q ${cx - 54} ${BASE - 88} ${cx} ${BASE - 88} Q ${cx + 54} ${BASE - 88} ${cx + 54} ${BASE - 40} L ${cx + 54} ${BASE} Z`, fill: '#B5654A', stroke: '#7A3B26', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
        for (const dy of [-64, -44, -24]) kids.push(s('path', { d: `M ${cx - 52} ${BASE + dy + 8} Q ${cx} ${BASE + dy - 8} ${cx + 52} ${BASE + dy + 8}`, fill: 'none', stroke: '#8A4630', 'stroke-width': 2, opacity: '0.65' }));
        for (const dx of [-36, -18, 18, 36]) kids.push(L(cx + dx, BASE - 66, cx + dx, BASE - 50, '#8A4630', 2, { opacity: '0.65' }));
        kids.push(s('path', { d: `M ${cx - 24} ${BASE} L ${cx - 24} ${BASE - 30} Q ${cx - 24} ${BASE - 54} ${cx} ${BASE - 54} Q ${cx + 24} ${BASE - 54} ${cx + 24} ${BASE - 30} L ${cx + 24} ${BASE} Z`, fill: '#3A1E10', stroke: '#5A2E18', 'stroke-width': 2.4 }));
        kids.push(CIRC(cx, BASE - 22, 26, 'url(#mat-fire)', { w: 0 }));
        for (const [dx, h, c] of [[-11, 26, '#FF7A59'], [0, 36, '#FFB03A'], [11, 24, '#FF7A59'], [0, 20, '#FFE3AE']]) {
          kids.push(s('path', { d: `M ${cx + dx - 7} ${BASE - 2} Q ${cx + dx - 8} ${BASE - h * 0.6} ${cx + dx} ${BASE - h} Q ${cx + dx + 8} ${BASE - h * 0.6} ${cx + dx + 7} ${BASE - 2} Z`, fill: c }));
        }
      };
      const brick = (x, y, fill, dark) => {
        kids.push(R(x, y, 58, 24, fill, { w: 2.2, s: dark, r: 3 }));
        kids.push(L(x + 5, y + 6, x + 53, y + 6, '#FFFFFF', 2.4, { opacity: '0.3', 'stroke-linecap': 'round' }));
      };

      const station = (i, drawStation) => {
        const cx = 104 + i * 196, on = i === st, done = i < st;
        if (on) {
          kids.push(CIRC(cx, 168, 74, 'url(#mat-sun)', { w: 0 }));
          kids.push(s('ellipse', { cx, cy: BASE + 3, rx: 72, ry: 8, fill: 'none', stroke: '#E8853A', 'stroke-width': 3.4 }));
        }
        drawStation(cx);
        const label = done ? '✓ done' : on ? 'here' : 'next';
        kids.push(R(cx - 42, 84, 84, 30, done ? '#DFF2DC' : on ? '#FFE3AE' : '#F1EAD8', { w: 2.2, s: done ? '#4E8A4A' : on ? '#D98A2B' : '#C9BBA0', r: 15 }));
        kids.push(T(cx, 105, label, { z: 18, w: 800, f: done ? '#2E6B2E' : on ? '#8A5200' : '#8A7A5E' }));
      };

      if (w === 0) {
        station(0, (cx) => { mound(cx - 14, '#B07A4E', '#7A4A26', false); bucket(cx + 58); });
        station(1, (cx) => {
          shadow(cx, 54);
          kids.push(s('path', { d: `M ${cx - 20} ${BASE} L ${cx - 12} ${BASE - 34} L ${cx + 12} ${BASE - 34} L ${cx + 20} ${BASE} Z`, fill: '#8A6A42', stroke: '#5E4526', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
          kids.push(s('ellipse', { cx, cy: BASE - 36, rx: 52, ry: 10, fill: '#A9825A', stroke: '#5E4526', 'stroke-width': 2.4 }));
          pot(cx, BASE - 40, 0.92, '#C98A54', '#7A4A26', false);
        });
        station(2, (cx) => { kiln(cx - 34); shadow(cx + 52, 36); pot(cx + 52, BASE, 0.94, '#A9502A', '#6E3016', true); });
      } else if (w === 1) {
        station(0, (cx) => { mound(cx - 14, '#9A6B42', '#66401F', false); bucket(cx + 58); });
        station(1, (cx) => {
          shadow(cx, 62);
          // the wooden mould: corner posts and planks round a brick of wet mud struck flat on top,
          // with a handle at each end for lifting the frame off
          kids.push(R(cx - 48, BASE - 64, 96, 20, '#9A6B42', { w: 2.4, s: '#66401F', r: 4 }));
          for (const dx of [-26, 4, 30]) kids.push(s('ellipse', { cx: cx + dx, cy: BASE - 54, rx: 9, ry: 3.6, fill: '#66401F', opacity: '0.3' }));
          kids.push(R(cx - 56, BASE - 46, 112, 46, '#C49A62', { w: 2.6, s: '#7A5A32', r: 3 }));
          kids.push(L(cx - 56, BASE - 23, cx + 56, BASE - 23, '#7A5A32', 2.2, { opacity: '0.75' }));
          for (const dx of [-56, 44]) kids.push(R(cx + dx, BASE - 52, 12, 52, '#A9825A', { w: 2.2, s: '#7A5A32', r: 2 }));
          for (const dx of [-72, 56]) kids.push(s('path', { d: `M ${cx + dx} ${BASE - 38} q ${dx < 0 ? -14 : 14} 8 0 18`, fill: 'none', stroke: '#7A5A32', 'stroke-width': 4, 'stroke-linecap': 'round' }));
        });
        station(2, (cx) => {
          kiln(cx - 38);
          shadow(cx + 44, 48);
          brick(cx + 12, BASE - 24, '#A9502A', '#6E3016');
          brick(cx + 22, BASE - 50, '#B56527', '#6E3016');
          brick(cx + 12, BASE - 76, '#A9502A', '#6E3016');
        });
      } else {
        station(0, (cx) => { mound(cx - 8, '#9A6B42', '#66401F', true); bucket(cx + 62); });
        station(1, (cx) => {
          shadow(cx, 60);
          // the wall going up in wavy layers, straw showing in every one
          const layers = ['#A97A4C', '#BC8A58', '#A97A4C', '#C49A62'];
          layers.forEach((fill, i) => {
            const y = BASE - (i + 1) * 23;
            kids.push(s('path', { d: `M ${cx - 56} ${y + 23} L ${cx - 56} ${y + 6} Q ${cx - 28} ${y - 3} ${cx} ${y + 5} Q ${cx + 28} ${y - 3} ${cx + 56} ${y + 6} L ${cx + 56} ${y + 23} Z`, fill, stroke: '#66401F', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
            for (const dx of [-38, -8, 24]) kids.push(L(cx + dx, y + 13, cx + dx + 13, y + 9, '#E8C95A', 2.6, { 'stroke-linecap': 'round' }));
          });
        });
        station(2, (cx) => {
          shadow(cx, 66);
          kids.push(R(cx - 52, BASE - 66, 104, 66, '#F3E3C2', { w: 2.6, s: '#9A7A4E', r: 4 }));
          kids.push(s('path', { d: `M ${cx - 64} ${BASE - 64} L ${cx} ${BASE - 104} L ${cx + 64} ${BASE - 64} Z`, fill: '#C9853E', stroke: '#8A5A26', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
          for (const dx of [-40, -20, 0, 20, 40]) kids.push(L(cx + dx, BASE - 66 - (40 - Math.abs(dx)) * 0.62, cx + dx * 1.18, BASE - 63, '#A96E30', 2.2, { opacity: '0.8' }));
          kids.push(s('path', { d: `M ${cx - 13} ${BASE} L ${cx - 13} ${BASE - 34} Q ${cx} ${BASE - 44} ${cx + 13} ${BASE - 34} L ${cx + 13} ${BASE} Z`, fill: '#8A5A34', stroke: '#5E3A1E', 'stroke-width': 2.4 }));
          kids.push(CIRC(cx + 7, BASE - 18, 2.6, '#FFD98A', { w: 0 }));
          for (const dx of [-36, 36]) {
            kids.push(R(cx + dx - 11, BASE - 52, 22, 22, '#BFE3F2', { w: 2.2, s: '#7A5A32', r: 2 }));
            kids.push(L(cx + dx, BASE - 52, cx + dx, BASE - 30, '#7A5A32', 2));
          }
        });
      }
      // arrows along the yard, from each station to the next
      for (const x of [202, 398]) {
        kids.push(s('path', { d: `M ${x - 11} 158 L ${x + 8} 172 L ${x - 11} 186`, fill: 'none', stroke: '#8A6A42', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      }

      kids.push(T(24, 40, way.name, { z: 27, w: 800, a: 'start' }));
      kids.push(R(492, 14, 84, 32, '#FFFDF6', { w: 2.2, s: '#D8B96A', r: 16 }));
      kids.push(T(534, 36, `${st + 1} of 3`, { z: 18, w: 800, f: '#6B5A3E' }));

      // the names on the yard's front edge, big enough for a Class 3 child at phone size
      kids.push(R(0, 246, W, 54, '#FFF7E8', { w: 0 }));
      kids.push(L(0, 246, W, 246, '#D8B96A', 2.5));
      way.steps.forEach(([label, note], i) => {
        const cx = 104 + i * 196;
        if (i) kids.push(L(cx - 98, 254, cx - 98, 292, '#E3D3AC', 2));
        kids.push(T(cx, 270, label, { z: 20, w: 800, f: i === st ? '#8A5200' : INK }));
        kids.push(T(cx, 292, note, { z: 18, w: 600, f: '#6B5A3E' }));
      });
      const [label, note] = way.steps[st];
      return { kids, say: st === 0 ? `${way.name} starts with ${label}: ${note}.` : st === 1 ? `The ${label} is shaped from the ${way.steps[0][0]}.` : `${label}: ${note}. Heat or drying makes it hard and strong.` };
    },
  },
  incomedist: {
    subject: 'social',
    about: 'A country whose average income is $10,000 a person, and who actually gets it: slide how much the richest tenth takes and watch the typical person fall or rise while the average stays still. For average income, distribution, and why one number cannot describe how people live.',
    params: {},
    // The share is a quantity, so a chip stepper would do too, but the card needs the number spelled out where the
    // money is: sliderText prints what the child has just done under the track.
    sliders: [['rich', 'Share of the richest tenth (%)', 10, 80, 5, 40]],
    sliderText: (v, key) => (key === 'rich' ? `${v.rich}% to the richest tenth` : String(v[key])),
    draw(v) {
      const share = Math.max(10, Math.min(80, Math.round(Number(v.rich) / 5) * 5));
      const TOTAL = 1000000, AVG = 10000, COIN = 2000, PER = 4;      // one coin on the street is $2,000 a year
      const richEach = Math.round(share * 1000);                      // the richest tenth, split ten ways
      const poorEach = Math.round(((100 - share) * TOTAL) / 9000);    // the other ninety, split ninety ways
      const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const LANE = 292;                // the piles stand in the lane in front of the homes
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'id-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE5AE' }), s('stop', { offset: '58%', 'stop-color': '#FFF3D6' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF6' })]),
        s('linearGradient', { id: 'id-grass', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C9E0A8' }), s('stop', { offset: '100%', 'stop-color': '#A9CD8B' })]),
        s('linearGradient', { id: 'id-lane', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#EFDCB6' }), s('stop', { offset: '100%', 'stop-color': '#DCC194' })]),
        s('radialGradient', { id: 'id-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '.6' }), s('stop', { offset: '58%', 'stop-color': '#FFD451', 'stop-opacity': '.22' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'id-coin', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F6CD6B' }), s('stop', { offset: '100%', 'stop-color': '#DDA53C' })]),
      ]), R(0, 0, W, H, 'url(#id-sky)', { w: 0 })];
      // ---- sky: a low sun, two slow clouds
      kids.push(...(() => {
        const cloud = (x, y, k) => [
          s('ellipse', { cx: x, cy: y, rx: 25 * k, ry: 8.4 * k, fill: '#FFFFFF', opacity: '.8' }),
          s('ellipse', { cx: x - 15 * k, cy: y - 5 * k, rx: 11 * k, ry: 7.4 * k, fill: '#FFFFFF', opacity: '.8' }),
          s('ellipse', { cx: x + 14 * k, cy: y - 4 * k, rx: 10 * k, ry: 6.4 * k, fill: '#FFFFFF', opacity: '.8' }),
        ];
        return [...cloud(104, 52, 0.9), ...cloud(344, 30, 0.58)];
      })());
      kids.push(CIRC(516, 48, 34, 'url(#id-sun)', { w: 0 }), CIRC(516, 48, 13, '#FFD451', { w: 0 }));
      // ---- far hills, then the bank the street stands on
      kids.push(s('path', { d: 'M 0 152 Q 78 120 158 142 Q 228 160 300 144 L 300 210 L 0 210 Z', fill: '#E3EFCC', stroke: 'none' }));
      kids.push(s('path', { d: 'M 262 150 Q 372 116 462 142 Q 536 160 600 140 L 600 210 L 262 210 Z', fill: '#D3E6B4', stroke: 'none' }));
      // a treeline behind the row of homes, so the street has something behind it
      for (const [tx, ty, tr] of [[24, 168, 13], [74, 172, 11], [134, 166, 14], [196, 172, 11], [262, 167, 13], [318, 173, 10], [376, 167, 13], [430, 172, 11], [470, 168, 12], [588, 170, 13]]) {
        kids.push(s('path', { d: `M ${tx} ${ty + 9} l 0 -${tr * 0.9}`, fill: 'none', stroke: '#8C6B45', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
        kids.push(CIRC(tx, ty - tr * 0.55, tr, '#8FB96E', { w: 0 }));
        kids.push(CIRC(tx - tr * 0.45, ty - tr * 0.2, tr * 0.7, '#9CC57A', { w: 0 }));
      }
      kids.push(R(0, 196, W, 34, 'url(#id-grass)', { w: 0 }));
      // ---- nine modest homes in a row, and one walled compound at the end of the street
      const ROOFS = ['#D0855C', '#C97A50', '#DA9268'];
      const homes = [41, 93, 145, 197, 249, 301, 353, 405, 457];
      homes.forEach((cx, i) => {
        const w = 44, x = cx - w / 2, base = 230, top = base - 52 - (i % 2) * 4;
        kids.push(s('ellipse', { cx: cx + 2, cy: base + 3, rx: 28, ry: 5.4, fill: 'rgba(88,108,58,.20)' }));
        kids.push(R(x, top, w, 52, '#F8ECd6', { w: 1.8, s: '#C6A87C', r: 2 }));
        kids.push(s('path', { d: `M ${x - 5} ${top + 2} L ${cx} ${top - 19} L ${x + w + 5} ${top + 2} Z`, fill: ROOFS[i % 3], stroke: '#9C5B39', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${cx - 7} ${base - 1} L ${cx - 7} ${top + 34} Q ${cx} ${top + 29} ${cx + 7} ${top + 34} L ${cx + 7} ${base - 1} Z`, fill: '#8A5A34', stroke: '#6B4426', 'stroke-width': 1.6 }));
        kids.push(CIRC(cx + 3.6, top + 45, 1.3, '#E8C877', { w: 0 }));
        kids.push(R(cx - 18, top + 12, 11, 11, '#BFE3FB', { w: 1.6, s: '#C6A87C' }));
        kids.push(L(cx - 12.5, top + 12, cx - 12.5, top + 23, '#C6A87C', 1.2));
        kids.push(R(cx - 9, base - 2, 18, 3, '#D8BE93', { w: 1, s: '#B99A6E', r: 1 }));
        // a pot or a bush by the door, so the nine homes are a lived-in street and not nine copies
        if (i % 3 === 0) {
          kids.push(s('path', { d: `M ${cx + 16} ${base - 8} q 5 -1 0 7 l -6 0 q -4 -4 -1 -7 Z`, fill: '#C97A50', stroke: '#9C5B39', 'stroke-width': 1.2 }));
          kids.push(CIRC(cx + 13.5, base - 11, 2.6, '#7FB25E', { w: 0 }));
        } else if (i % 3 === 1) {
          kids.push(CIRC(cx - 16, base - 4, 4.4, '#7FB25E', { w: 0 }), CIRC(cx - 11.5, base - 2.4, 3.2, '#8FB96E', { w: 0 }));
        }
      });
      // the compound: a wall with a gate, a two-storey house, and a tree in the yard
      kids.push(s('ellipse', { cx: 534, cy: 233, rx: 52, ry: 6, fill: 'rgba(88,108,58,.20)' }));
      kids.push(R(486, 156, 74, 54, '#FBF1DE', { w: 2, s: '#C6A87C' }));
      kids.push(R(482, 150, 82, 8, '#E9D3AE', { w: 1.8, s: '#B99A6E' }));
      kids.push(R(492, 120, 62, 32, '#FBF1DE', { w: 2, s: '#C6A87C' }));
      kids.push(R(488, 114, 70, 8, '#E9D3AE', { w: 1.8, s: '#B99A6E' }));
      for (const [wx, wy] of [[496, 128], [526, 128], [494, 166], [540, 166]]) {
        kids.push(R(wx, wy, 13, 13, '#BFE3FB', { w: 1.6, s: '#C6A87C' }));
        kids.push(L(wx + 6.5, wy, wx + 6.5, wy + 13, '#C6A87C', 1.2));
      }
      kids.push(s('path', { d: 'M 516 210 L 516 178 Q 524 172 532 178 L 532 210 Z', fill: '#7A4A2A', stroke: '#5E3720', 'stroke-width': 1.6 }));
      kids.push(L(492, 210, 560, 210, '#B99A6E', 2));
      // the compound wall, with a real gap for the gate so the bars read as a gate and not as a barred window
      kids.push(R(486, 206, 28, 18, '#EFDCB8', { w: 1.8, s: '#C0A276' }));
      kids.push(R(484, 202, 32, 6, '#DCC39A', { w: 1.6, s: '#B99A6E' }));
      kids.push(R(540, 206, 48, 18, '#EFDCB8', { w: 1.8, s: '#C0A276' }));
      kids.push(R(538, 202, 52, 6, '#DCC39A', { w: 1.6, s: '#B99A6E' }));
      for (const gx of [518, 526, 534]) kids.push(L(gx, 200, gx, 224, '#8A6D3B', 2));
      kids.push(L(514, 200, 540, 200, '#8A6D3B', 2), L(514, 212, 540, 212, '#8A6D3B', 1.8));
      kids.push(CIRC(578, 214, 7, '#7FB25E', { w: 0 }), CIRC(585, 209, 5.5, '#8FB96E', { w: 0 }));
      // ---- the lane, and the people of the street in front of their doors
      kids.push(R(0, 224, W, 76, 'url(#id-lane)', { w: 0 }));
      kids.push(s('path', { d: 'M -10 246 Q 200 238 610 250', fill: 'none', stroke: 'rgba(255,253,246,.34)', 'stroke-width': 6 }));
      kids.push(s('path', { d: 'M -10 268 Q 210 260 610 272', fill: 'none', stroke: 'rgba(120,92,52,.10)', 'stroke-width': 5 }));
      const SHIRTS = ['#6FA8DC', '#E08A62', '#79B98F', '#B08BD0', '#D9A24E'];
      const person = (x, feet, i) => [
        s('ellipse', { cx: x, cy: feet + 1.5, rx: 7, ry: 2.4, fill: 'rgba(90,70,40,.22)' }),
        L(x - 2.3, feet, x - 2.3, feet - 7, '#5B4A78', 2.4),
        L(x + 2.3, feet, x + 2.3, feet - 7, '#5B4A78', 2.4),
        R(x - 5.2, feet - 21, 10.4, 15, SHIRTS[i % SHIRTS.length], { w: 1.4, s: '#6B5A8A', r: 4.6 }),
        CIRC(x, feet - 25, 4.8, '#F3C89C', { w: 1.4, s: '#C08E5E' }),
      ];
      homes.forEach((cx, i) => kids.push(...person(cx + 10, 238, i)));
      kids.push(...person(546, 238, 1));
      // ---- the money: one pile per household, standing in the lane, on one fixed scale
      const pile = (x, income) => {
        const h = (income / COIN) * PER, w = 14 + Math.min(7, h / 24);
        const out = [s('ellipse', { cx: x, cy: LANE + 2, rx: w / 2 + 3, ry: 3.2, fill: 'rgba(90,70,40,.24)' })];
        const n = Math.floor(h / PER + 1e-6);
        for (let i = 0; i < n; i++) out.push(R(x - w / 2, LANE - (i + 1) * PER, w, PER, 'url(#id-coin)', { w: 1, s: '#C08A2E', r: 1.6 }));
        const part = h - n * PER;
        if (part > 0.8) out.push(R(x - w / 2, LANE - h, w, part, '#F3C765', { w: 1, s: '#C08A2E', r: 1.4 }));
        return out;
      };
      homes.forEach((cx) => kids.push(...pile(cx - 8, poorEach)));
      kids.push(...pile(574, richEach));
      // ---- the average: a taut line across the lane at the height of five coins, and its brass plate
      const AVG_Y = LANE - (AVG / COIN) * PER;
      kids.push(s('line', { x1: 6, y1: AVG_Y, x2: 594, y2: AVG_Y, stroke: '#E8853A', 'stroke-width': 2.6, 'stroke-dasharray': '10 7', 'stroke-linecap': 'round' },
        calm ? [] : [s('animate', { attributeName: 'stroke-dashoffset', from: '0', to: '-34', dur: '2.6s', repeatCount: 'indefinite' })]));
      // the line is a string stretched between two stakes in the lane, and the label is a board on the left stake
      kids.push(L(12, AVG_Y, 12, LANE + 1, '#8A6D3B', 4));
      kids.push(L(584, AVG_Y, 584, LANE + 1, '#8A6D3B', 4));
      kids.push(R(8, AVG_Y - 26, 206, 24, '#FFFDF6', { w: 1.8, s: '#C9A96E', r: 5 }));
      kids.push(T(18, AVG_Y - 9, 'average  $10,000 a person', { z: 16, w: 800, a: 'start', f: '#8A5A1E' }));
      // a bird over the street, and two tufts on the verge
      kids.push(s('path', { d: 'M 236 96 q 5 -5 10 0 q 5 -5 10 0', fill: 'none', stroke: '#6B5A8A', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      for (const [gx, gh] of [[392, 8], [410, 6], [300, 7]]) kids.push(s('path', { d: `M ${gx} 226 q 2 -${gh} 7 -${gh + 2}`, fill: 'none', stroke: '#7FA35C', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
      // a few tufts at the very front edge, so the lane has a foreground and not a cut-off
      for (const [gx, gh] of [[10, 9], [236, 7], [420, 8], [556, 6]]) kids.push(s('path', { d: `M ${gx} 301 q 2 -${gh} 8 -${gh + 2}`, fill: 'none', stroke: '#6E9A4E', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      return { kids, say: share === 10
        ? `The average is $${AVG.toLocaleString('en-IN')} a person, and here the share is equal: every pile on the street is the same.`
        : `The average stays at $${AVG.toLocaleString('en-IN')} a person. With the richest tenth taking ${share}%, a typical person gets about $${poorEach.toLocaleString('en-IN')} while each of the richest gets $${richEach.toLocaleString('en-IN')}.` };
    },
  },
  startup: {
    subject: 'social',
    about: 'A small business: set the price and how many you sell, and watch revenue, cost and profit, and the number of sales where the business just breaks even. For entrepreneurship, costs, revenue, profit and break-even.',
    params: {},
    sliders: [['price', 'Price of one thing (₹)', 50, 500, 10, 200], ['units', 'How many do you sell?', 10, 200, 10, 50]],
    draw(v) {
      const price = v.price, units = v.units, unitCost = 120, fixed = 2000;
      const revenue = price * units, cost = fixed + unitCost * units, profit = revenue - cost;
      const maxBar = Math.max(revenue, cost, 1);
      const kids = [R(0, 0, W, H, C.cream, { w: 0 })];
      kids.push(T(20, 36, `${units} sold at \u20b9${price} each`, { z: 25, a: 'start' }));
      // the little shop the money comes from: striped awning, shelves of jars, a seller behind the counter
      kids.push(s('ellipse', { cx: 136, cy: 234, rx: 112, ry: 10, fill: '#e8dcc3' }));
      kids.push(R(46, 96, 180, 132, '#fffdf7', { s: '#d8c9a8', w: 2, r: 8 }));
      for (let i = 0; i < 6; i++) {
        const x = 26 + i * 37;
        kids.push(s('path', { d: `M ${x} 94 L ${x + 8} 60 L ${x + 45} 60 L ${x + 37} 94 Z`, fill: i % 2 ? '#fff7e8' : C.o, stroke: INK, 'stroke-width': 2 }));
        kids.push(s('path', { d: `M ${x} 94 a 18.5 12 0 0 0 37 0 Z`, fill: i % 2 ? '#fff7e8' : C.o, stroke: INK, 'stroke-width': 2 }));
      }
      kids.push(R(36, 92, 8, 138, '#a9713d', { w: 0, r: 3 }), R(228, 92, 8, 138, '#a9713d', { w: 0, r: 3 }));
      const jar = (x, y, col) => { kids.push(R(x, y, 24, 30, col, { s: INK, w: 2, r: 6 }), R(x + 3, y - 7, 18, 8, '#8a5a2b', { s: INK, w: 2, r: 3 })); };
      kids.push(L(56, 146, 150, 146, '#a9713d', 5));
      jar(58, 114, C.b); jar(92, 114, C.y); jar(126, 114, C.g);
      kids.push(L(56, 186, 150, 186, '#a9713d', 5));
      jar(58, 154, C.p); jar(92, 154, C.o);
      kids.push(R(124, 158, 28, 28, '#e8cf8a', { s: INK, w: 2, r: 4 }), L(124, 172, 152, 172, '#b58b3a', 3));
      // the seller, behind the counter on the right of the shelves
      kids.push(s('path', { d: 'M 168 228 L 168 188 q 0 -18 22 -18 q 22 0 22 18 L 212 228 Z', fill: '#0b8a6f', stroke: INK, 'stroke-width': 2 }));
      kids.push(CIRC(190, 152, 17, '#f2c49b', { w: 2 }));
      kids.push(s('path', { d: 'M 173 150 a 17 17 0 0 1 34 0 l 0 -4 a 17 13 0 0 0 -34 0 Z', fill: '#4a2f1d' }));
      kids.push(CIRC(184, 154, 2, INK, { w: 0 }), CIRC(196, 154, 2, INK, { w: 0 }));
      kids.push(s('path', { d: 'M 183 162 q 7 6 14 0', fill: 'none', stroke: INK, 'stroke-width': 2.5, 'stroke-linecap': 'round' }));
      kids.push(R(32, 202, 208, 14, '#8a5a2b', { s: INK, w: 2, r: 4 }));
      kids.push(R(40, 216, 192, 18, '#c98a4b', { s: INK, w: 2, r: 4 }));
      for (const x of [76, 124, 172]) kids.push(L(x, 218, x, 232, '#a9713d', 3));
      // a price tag hanging from the awning corner
      kids.push(L(238, 94, 238, 108, INK, 2), CIRC(238, 124, 17, '#ffd166', { w: 2.5 }));
      kids.push(T(238, 132, '\u20b9', { z: 22, f: '#8a6500' }));
      // the money, on the old shared scale so the two bars still compare honestly
      const rows = [
        { name: 'Money coming in', worth: revenue, colour: C.g, y: 66 },
        { name: 'Money going out', worth: cost, colour: C.o, y: 128 },
      ];
      for (const r of rows) {
        const bw = Math.max(10, (r.worth / maxBar) * 312);
        kids.push(T(272, r.y, r.name, { z: 19, a: 'start' }));
        kids.push(T(584, r.y + 2, `\u20b9${r.worth.toLocaleString('en-IN')}`, { z: 26, a: 'end' }));
        kids.push(R(272, r.y + 12, 312, 24, '#f1ecdf', { w: 0, r: 8 }));
        kids.push(R(272, r.y + 12, bw, 24, r.colour, { s: INK, w: 2, r: 8 }));
      }
      kids.push(T(272, 196, `Each one costs \u20b9${unitCost} to make`, { z: 18, w: 600, a: 'start', f: '#6b5a8a' }));
      kids.push(T(272, 222, `+ \u20b9${fixed.toLocaleString('en-IN')} to start the shop`, { z: 18, w: 600, a: 'start', f: '#6b5a8a' }));
      kids.push(R(12, 242, 576, 48, profit >= 0 ? '#e6f7f1' : '#fde8e4', { w: 2.5, s: profit >= 0 ? '#1d7a45' : '#c0392b', r: 14 }));
      kids.push(T(30, 274, `${profit >= 0 ? '\u2713 Profit' : '\u2715 Loss'}  \u20b9${Math.abs(profit).toLocaleString('en-IN')} ${profit >= 0 ? 'kept' : 'short'}`, { z: 26, a: 'start', f: profit >= 0 ? '#136134' : '#a02d1e' }));
      const be = price > unitCost ? Math.ceil(fixed / (price - unitCost)) : null;
      kids.push(T(570, 272, be ? `break even at ${be} sold` : 'each sale loses money', { z: 18, w: 700, a: 'end', f: '#6b5a8a' }));
      const say = profit === 0
        ? `Revenue and cost are both ₹${revenue.toLocaleString('en-IN')}: this is the break-even point, where the business makes no profit and no loss.`
        : profit > 0
          ? `Selling ${units} at ₹${price} brings in ₹${revenue.toLocaleString('en-IN')} and costs ₹${cost.toLocaleString('en-IN')}, so the profit is ₹${profit.toLocaleString('en-IN')}. Cheap sales below ₹120 a piece would lose money on every sale.`
          : `Selling ${units} at ₹${price} brings in ₹${revenue.toLocaleString('en-IN')} but costs ₹${cost.toLocaleString('en-IN')}, so the business loses ₹${Math.abs(profit).toLocaleString('en-IN')}. Profit is what is left after costs, and here nothing is left.`;
      return { kids, say };
    },
  },
  budget: {
    subject: 'social',
    about: 'A town lane with the tax office, a school, a health centre and a road being laid: raise the income tax and watch the money on the tax board turn into coin piles at each doorstep, then send more of it to schools and watch roads and health shrink. For governance, public money, taxes and the public services a government provides.',
    params: {},
    sliders: [['tax', 'Income tax (%)', 5, 40, 1, 20], ['schools', 'Share going to schools (%)', 0, 100, 10, 30]],
    // Both controls choose a quantity, so the line under each track says what the number means: "20% income tax".
    sliderText: (v, key) => ({ tax: `${v.tax}% income tax`, schools: `${v.schools}% to schools` })[key] ?? String(v[key]),
    // The board carries the total and the coin's value and every pile is countable, so the sentence is spoken and
    // announced but not printed: as a third text line under the card it cost a completed card 71 px it did not have.
    cardReadout: true,
    draw(v) {
      const tax = Math.max(5, Math.min(40, Math.round(Number(v.tax) || 20)));
      const share = Math.max(0, Math.min(100, Math.round(Number(v.schools) || 0)));
      const revenue = tax * 100000;                              // 100 people, each paying tax% on ₹1,00,000
      const school = Math.round(revenue * share / 100);
      const rest = Math.round(revenue * (1 - share / 100) / 2);
      const health = revenue - school - rest;                    // the odd rupee of a rounding falls to health
      const COIN = 100000, PER = 5;                              // one coin at a doorstep is ₹1,00,000
      const fmt = (n) => Math.round(n).toLocaleString('en-IN');
      const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'bd-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE1A6' }), s('stop', { offset: '56%', 'stop-color': '#FFF2D2' }), s('stop', { offset: '100%', 'stop-color': '#FFFDF6' })]),
        s('linearGradient', { id: 'bd-grass', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#C9E0A8' }), s('stop', { offset: '100%', 'stop-color': '#A9CD8B' })]),
        s('linearGradient', { id: 'bd-lane', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#EEDBB4' }), s('stop', { offset: '100%', 'stop-color': '#D9BE91' })]),
        s('linearGradient', { id: 'bd-coin', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F8D275' }), s('stop', { offset: '100%', 'stop-color': '#DDA53C' })]),
        s('linearGradient', { id: 'bd-roof', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#DD9269' }), s('stop', { offset: '100%', 'stop-color': '#C4784E' })]),
      ]), R(0, 0, W, H, 'url(#bd-sky)', { w: 0 })];
      // ---- sky: a low sun, two slow clouds
      const cloud = (x, y, k) => [
        s('ellipse', { cx: x, cy: y, rx: 26 * k, ry: 8 * k, fill: '#FFFFFF', opacity: '.82' }),
        s('ellipse', { cx: x - 15 * k, cy: y - 5 * k, rx: 11 * k, ry: 7 * k, fill: '#FFFFFF', opacity: '.82' }),
        s('ellipse', { cx: x + 15 * k, cy: y - 4 * k, rx: 10 * k, ry: 6.4 * k, fill: '#FFFFFF', opacity: '.82' }),
      ];
      const drift = (dist, dur, nodes) => s('g', {}, calm ? nodes : [s('animateTransform', { attributeName: 'transform', type: 'translate', values: `0 0; ${dist} 0; 0 0`, dur: `${dur}s`, repeatCount: 'indefinite' }), ...nodes]);
      kids.push(drift(24, 12, cloud(104, 42, 0.9)), drift(-20, 15, cloud(360, 24, 0.62)));
      kids.push(CIRC(498, 46, 34, 'url(#bd-sun)', { w: 0 }), CIRC(498, 46, 12, '#FFD451', { w: 0 }));
      // ---- far hills, a few trees behind the frontages, the grass verge and the lane
      kids.push(s('path', { d: 'M 0 178 Q 92 142 192 170 Q 262 188 336 172 L 336 210 L 0 210 Z', fill: '#E3EFCC', stroke: 'none' }));
      kids.push(s('path', { d: 'M 300 176 Q 402 140 502 168 Q 554 182 600 166 L 600 210 L 300 210 Z', fill: '#D3E6B4', stroke: 'none' }));
      for (const [tx, ty, tr] of [[176, 206, 11], [324, 204, 10], [440, 207, 11], [584, 205, 12]]) {
        kids.push(L(tx, ty + 8, tx, ty - tr * 0.7, '#8C6B45', 2.2));
        kids.push(CIRC(tx, ty - tr * 0.55, tr, '#8FB96E', { w: 0 }));
        kids.push(CIRC(tx - tr * 0.4, ty - tr * 0.2, tr * 0.68, '#9CC57A', { w: 0 }));
      }
      kids.push(R(0, 204, W, 32, 'url(#bd-grass)', { w: 0 }));
      kids.push(R(0, 236, W, 64, 'url(#bd-lane)', { w: 0 }));
      kids.push(L(0, 236, W, 236, '#C7AD80', 2));
      // ---- a person small enough to stand on the lane
      const person = (x, feet, shirt, k = 1) => [
        s('ellipse', { cx: x, cy: feet + 1.5, rx: 7 * k, ry: 2.4 * k, fill: 'rgba(90,70,40,.22)' }),
        L(x - 2.3 * k, feet, x - 2.3 * k, feet - 7 * k, '#5B4A78', 2.4 * k),
        L(x + 2.3 * k, feet, x + 2.3 * k, feet - 7 * k, '#5B4A78', 2.4 * k),
        R(x - 5.2 * k, feet - 21 * k, 10.4 * k, 15 * k, shirt, { w: 1.2, s: '#6B5A8A', r: 4.6 * k }),
        CIRC(x, feet - 25 * k, 4.8 * k, '#F3C89C', { w: 1.2, s: '#C08E5E' }),
      ];
      // ---- the tax office: the board that says what the 100 people have paid, the clerk, and the queue paying him
      kids.push(s('ellipse', { cx: 86, cy: 238, rx: 76, ry: 5, fill: 'rgba(88,108,58,.20)' }));
      kids.push(R(12, 88, 154, 148, '#FBF1DE', { w: 1.8, s: '#C6A87C' }));
      kids.push(R(6, 78, 166, 11, '#E9D3AE', { w: 1.8, s: '#B99A6E' }));
      kids.push(R(18, 86, 144, 80, '#FFF9EA', { w: 2, s: '#C9A96E', r: 5 }));
      kids.push(s('text', { x: 90, y: 116, 'text-anchor': 'middle', 'font-size': 25, 'font-weight': 700, fill: '#8A5A1E', 'font-family': 'Fredoka, sans-serif' }, `₹${fmt(revenue)}`));
      kids.push(T(90, 138, 'collected in tax', { z: 16, w: 700, f: '#6b5c88' }));
      kids.push(T(90, 158, '1 coin = ₹1,00,000', { z: 14, w: 700, f: '#8a7aa8' }));
      kids.push(R(30, 178, 46, 34, '#BFE3FB', { w: 1.8, s: '#C6A87C' }));
      kids.push(L(53, 178, 53, 212, '#C6A87C', 1.4));
      kids.push(CIRC(53, 191, 6, '#F3C89C', { w: 1.2, s: '#C08E5E' }));
      kids.push(R(44, 196, 18, 16, '#79B98F', { w: 1.2, s: '#4E7F63', r: 5 }));
      kids.push(R(128, 196, 30, 40, '#8A5A34', { w: 1.8, s: '#5E3720', r: 3 }));
      kids.push(R(122, 234, 42, 5, '#E3C9A0', { w: 1.4, s: '#B99A6E' }));
      // three of the hundred, waiting at the window with their tax in a coin
      [[48, '#6FA8DC'], [74, '#E08A62'], [100, '#79B98F']].forEach(([qx, shirt]) => {
        kids.push(...person(qx, 268, shirt));
        kids.push(CIRC(qx + 6.5, 254, 3, 'url(#bd-coin)', { w: 0.8, s: '#C08A2E' }));
      });
      // ---- the school: a tiled roof and the flag, with two children at the gate
      kids.push(s('ellipse', { cx: 242, cy: 238, rx: 64, ry: 5, fill: 'rgba(88,108,58,.20)' }));
      kids.push(R(184, 176, 116, 60, '#FBF1DE', { w: 1.8, s: '#C6A87C' }));
      kids.push(s('path', { d: 'M 178 178 L 242 148 L 306 178 Z', fill: 'url(#bd-roof)', stroke: '#9C5B39', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      kids.push(L(242, 148, 242, 116, '#8A6D3B', 2.6));
      kids.push(s('path', { d: 'M 243 118 q 9 -3 18 1 l 0 12 q -9 -4 -18 -1 Z', fill: '#FF9933', stroke: '#C87A2C', 'stroke-width': 1.2 }));
      kids.push(s('path', { d: 'M 243 125 q 9 -3 18 1 l 0 4 q -9 -4 -18 -1 Z', fill: '#FFFFFF', stroke: '#C87A2C', 'stroke-width': 1 }));
      kids.push(s('path', { d: 'M 243 129 q 9 -3 18 1 l 0 5 q -9 -4 -18 -1 Z', fill: '#138808', stroke: '#0E6605', 'stroke-width': 1 }));
      // the school's nameboard, so the building says what it is without a caption under the card
      kids.push(R(206, 180, 88, 16, '#FFF9EA', { w: 1.4, s: '#C9A96E', r: 3 }));
      kids.push(T(250, 192, 'school', { z: 17, w: 700, f: '#6b4a2a' }));
      kids.push(s('path', { d: 'M 230 236 L 230 216 Q 242 206 254 216 L 254 236 Z', fill: '#8A5A34', stroke: '#5E3720', 'stroke-width': 1.8 }));
      for (const [wx, wy] of [[196, 198], [276, 198]]) {
        kids.push(R(wx, wy, 24, 20, '#BFE3FB', { w: 1.8, s: '#C6A87C' }));
        kids.push(L(wx + 12, wy, wx + 12, wy + 20, '#C6A87C', 1.4));
      }
      // ---- the health centre: a white block with a red cross on its roof, and a mother waiting with her child
      kids.push(s('ellipse', { cx: 372, cy: 238, rx: 58, ry: 5, fill: 'rgba(88,108,58,.20)' }));
      kids.push(R(320, 168, 104, 68, '#FDFBF5', { w: 1.8, s: '#C6A87C' }));
      kids.push(R(314, 160, 116, 9, '#E9D3AE', { w: 1.8, s: '#B99A6E' }));
      kids.push(R(344, 122, 52, 34, '#FFF7E6', { w: 2, s: '#D06A4E', r: 4 }));
      kids.push(R(364, 128, 10, 22, '#D06A4E', { w: 0 }));
      kids.push(R(359, 134, 20, 10, '#D06A4E', { w: 0 }));
      kids.push(R(362, 204, 26, 32, '#8A5A34', { w: 1.8, s: '#5E3720', r: 3 }));
      for (const [wx, wy] of [[332, 190], [388, 190]]) {
        kids.push(R(wx, wy, 24, 20, '#BFE3FB', { w: 1.8, s: '#C6A87C' }));
        kids.push(L(wx + 12, wy, wx + 12, wy + 20, '#C6A87C', 1.4));
      }
      // ---- the road: the lane's last stretch being surfaced, with a roller and cones on it
      kids.push(s('path', { d: 'M 442 238 L 592 238 L 600 244 L 600 276 L 432 276 Z', fill: '#B3AA9B', stroke: '#8C8477', 'stroke-width': 1.8 }));
      kids.push(L(448, 256, 594, 256, '#FFFDF6', 2.4, { 'stroke-dasharray': '9 8' }));
      kids.push(s('path', { d: 'M 450 274 L 458 252 L 466 274 Z', fill: '#E8853A', stroke: '#C0612B', 'stroke-width': 1.4 }));
      kids.push(s('path', { d: 'M 524 274 L 532 252 L 540 274 Z', fill: '#E8853A', stroke: '#C0612B', 'stroke-width': 1.4 }));
      kids.push(CIRC(500, 250, 11, '#A9A296', { w: 1.6, s: '#6B6459' }));
      kids.push(R(510, 234, 30, 17, '#E8853A', { w: 1.6, s: '#B06748', r: 3 }));
      kids.push(R(536, 224, 5, 12, '#6B6459', { w: 0 }));
      kids.push(CIRC(540, 254, 6, '#6B6459', { w: 0 }));
      // ---- the children at the school gate, and the two at the clinic door
      kids.push(...person(226, 266, '#E08A62', 0.8), ...person(292, 266, '#6FA8DC', 0.8));
      kids.push(R(296, 250, 7, 9, '#3f5d4a', { w: 1, s: '#28361F', r: 1 }));
      kids.push(...person(346, 268, '#B08BD0'), ...person(357, 268, '#D9A24E', 0.62));
      // ---- the money: one pile on a tray at each doorstep, on one fixed scale, and nothing at all when the share is zero
      const coinPile = (x, rupees) => {
        const base = 262, h = (rupees / COIN) * PER, w = 20 + Math.min(10, h / 26);
        const out = [s('ellipse', { cx: x + 1.5, cy: base + 2, rx: w / 2 + 4, ry: 3.4, fill: 'rgba(90,70,40,.24)' }),
          R(x - w / 2 - 4, base - 1, w + 8, 4.5, '#E3C9A0', { w: 1.3, s: '#B99A6E', r: 2 })];
        const n = Math.floor(h / PER + 1e-6);
        for (let i = 0; i < n; i++) out.push(R(x - w / 2, base - (i + 1) * PER, w, PER, 'url(#bd-coin)', { w: 1, s: '#C08A2E', r: 2 }));
        const part = h - n * PER;
        if (part > 0.8) out.push(R(x - w / 2, base - h, w, part, '#F6CE73', { w: 1, s: '#C08A2E', r: 1.4 }));
        return out;
      };
      kids.push(...coinPile(200, school), ...coinPile(398, rest), ...coinPile(566, health));
      // ---- a few ruts and tufts, so the lane has a foreground
      kids.push(s('path', { d: 'M -10 276 Q 180 268 400 278', fill: 'none', stroke: 'rgba(120,92,52,.10)', 'stroke-width': 5 }));
      for (const [gx, gh] of [[12, 9], [340, 7], [430, 8], [584, 6]]) kids.push(s('path', { d: `M ${gx} 292 q 2 -${gh} 8 -${gh + 2}`, fill: 'none', stroke: '#6E9A4E', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
      // ---- what a child can say about the street
      const say = share === 0
        ? `At ${tax}% income tax these 100 people pay ₹${fmt(revenue)}, but none of it is sent to schools: roads and health get ₹${fmt(rest)} each. One coin on a doorstep is ₹1,00,000.`
        : share === 50
          ? `Half of the ₹${fmt(revenue)} the 100 people pay goes to schools, so roads and health get a quarter each: ₹${fmt(rest)}. One coin on a doorstep is ₹1,00,000.`
          : `At ${tax}% income tax these 100 people pay ₹${fmt(revenue)}: schools get ₹${fmt(school)}, and roads and health get ₹${fmt(rest)} each. One coin on a doorstep is ₹1,00,000, so raise the tax and every pile grows.`;
      return { kids, say };
    },
  },
  neighbours: {
    subject: 'social',
    about: 'India in the middle of a compass: which country lies in each direction, whether the border is on land or across the sea, and how far each one reaches. For India and her neighbours, directions, land borders and maritime neighbours.',
    params: {},
    sliders: [['pick', 'Which neighbour?', 0, 7, 1, 0]],
    // A child turns the page between countries. A slider dragged to "the fifth neighbour" is a form field, and the
    // number the engine used to print (the range is 7, so it counted) told a child nothing: the card prints the name.
    pagedControl: 'pick',
    // The map carries the read-out: the picked country lights up, and its name and direction sit on the plate, so a
    // sentence repeated under the card would only push Next down a phone screen.
    cardReadout: true,
    draw(v) {
      const all = [
        { id: 'pakistan', n: 'Pakistan', dir: 'north-west', sea: false, note: 'It shares a long land border with India.' },
        { id: 'afghanistan', n: 'Afghanistan', dir: 'north-west', sea: false, note: 'It lies beyond the north-west, on land.' },
        { id: 'china', n: 'China', dir: 'north', sea: false, note: 'It is the largest neighbour, with the Himalayas between.' },
        { id: 'nepal', n: 'Nepal', dir: 'north', sea: false, note: 'It is a Himalayan land neighbour.' },
        { id: 'bhutan', n: 'Bhutan', dir: 'north-east', sea: false, note: 'It is a small Himalayan land neighbour.' },
        { id: 'bangladesh', n: 'Bangladesh', dir: 'east', sea: false, note: 'It shares history, culture and language with India.' },
        { id: 'myanmar', n: 'Myanmar', dir: 'east', sea: false, note: 'It is India\u2019s eastern land neighbour.' },
        { id: 'sri-lanka', n: 'Sri Lanka', dir: 'south', sea: true, note: 'It is an island across the sea.' },
      ];
      const pick = Math.max(0, Math.min(7, v.pick | 0));
      // A window on the subcontinent, drawn from real coastlines and borders at equal scale across and down, so the
      // shapes are the ones on an atlas and not a diagram of them. 600 units is 71 degrees of longitude at India's
      // latitude; the same 8.95 units a degree down puts the card's 300 at 33 degrees, which holds Nepal to Lanka.
      const K = 8.95, CL = Math.cos((21 * Math.PI) / 180), LAT1 = 38.2, LON0 = 55, X0 = 98;
      const lonX = (lon) => +(X0 + (lon - LON0) * K * CL).toFixed(1);
      const latY = (lat) => +((LAT1 - lat) * K).toFixed(1);
      const ring = (a) => {
        let d = '';
        for (let i = 0; i < a.length; i += 2) d += `${i ? ' L ' : 'M '}${lonX(a[i])} ${latY(a[i + 1])}`;
        return `${d} Z`;
      };
      // Where each name sits, and how big. A name is print on a map, not a label on a card: 15 units is the floor and
      // the picked one grows to 18, which is what makes the choice read without colour.
      const NAME = {
        pakistan: [69.6, 29.9, 17], afghanistan: [65.9, 34.2, 16], china: [85.2, 34.8, 17],
        nepal: [83.9, 28.15, 15.5], bhutan: [90.4, 27.45, 15], bangladesh: [90.1, 23.4, 16],
        myanmar: [96.4, 21.0, 16], 'sri-lanka': [86.2, 6.7, 16],
      };
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'nb-sea', x1: '0', y1: '0', x2: '0', y2: '1' }, [
          s('stop', { offset: '0%', 'stop-color': '#DCEFFC' }),
          s('stop', { offset: '55%', 'stop-color': '#B6DAF0' }),
          s('stop', { offset: '100%', 'stop-color': '#A2CBE9' }),
        ]),
        s('radialGradient', { id: 'nb-glow' }, [
          s('stop', { offset: '0%', 'stop-color': '#FFE0A0', 'stop-opacity': '0.85' }),
          s('stop', { offset: '65%', 'stop-color': '#FFD98A', 'stop-opacity': '0.34' }),
          s('stop', { offset: '100%', 'stop-color': '#FFD98A', 'stop-opacity': '0' }),
        ]),
      ]), R(0, 0, W, H, 'url(#nb-sea)', { w: 0 })];
      // A few long swells, so the sea is water and not a blue rectangle.
      for (let i = 0; i < 3; i++) {
        kids.push(s('path', {
          d: `M -20 ${206 + i * 36} q 46 -8 92 0 t 92 0 t 92 0 t 92 0 t 92 0 t 92 0 t 92 0`,
          fill: 'none', stroke: '#ffffff', 'stroke-opacity': String(0.2 - i * 0.05), 'stroke-width': 2,
        }));
      }
      // India is where the child stands: a warm pool of light behind it, no invented border.
      kids.push(CIRC(lonX(79), latY(22), 104, 'url(#nb-glow)', { w: 0 }));
      // Land casts a shadow on the sea, the one depth cue a flat map can carry.
      kids.push(s('g', { transform: 'translate(2 3.6)' },
        SOUTH_ASIA.flatMap((c) => c.rings.map((a) => s('path', { d: ring(a), fill: 'rgba(24,54,58,0.20)', stroke: 'none' })))));
      const ORDER = ['china', 'myanmar', 'bangladesh', 'nepal', 'bhutan', 'pakistan', 'afghanistan', 'sri-lanka', 'india'];
      for (const id of ORDER) {
        const c = SOUTH_ASIA.find((o) => o.id === id);
        const idx = all.findIndex((o) => o.id === id);
        const on = idx === pick;
        const fill = on ? '#FFA24D' : id === 'india' ? '#FBE7C4' : id === 'china' ? '#C9DFAC' : '#A9CD8B';
        const line = on ? '#9A4A0C' : id === 'india' ? '#C08A2A' : '#6E9448';
        for (const a of c.rings) {
          const node = s('path', { d: ring(a), fill, stroke: line, 'stroke-width': on ? 2.6 : 1.3, 'stroke-linejoin': 'round' });
          // The map is a control too: a tap picks that country (the page-turner below is the keyboard's way in).
          if (idx >= 0) node.setAttribute('data-choice', `pick:${idx}`);
          kids.push(node);
        }
      }
      // The picked country is lifted off the map: a white band round its border, so the choice reads by shape and
      // not only by colour, then the darker fill on top. Drawn after India so the band is not cut where they touch.
      {
        const c = SOUTH_ASIA.find((o) => o.id === all[pick].id);
        for (const a of c.rings) kids.push(s('path', { d: ring(a), fill: 'none', stroke: '#FFFDF6', 'stroke-width': 7, 'stroke-linejoin': 'round' }));
        for (const a of c.rings) kids.push(s('path', { d: ring(a), fill: '#FFA24D', stroke: '#9A4A0C', 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'data-choice': `pick:${pick}` }));
      }
      // Names, in the halo style an atlas uses so a word over land or sea still reads.
      const mapTag = (x, y, str, o = {}) => s('text', {
        x, y, 'text-anchor': 'middle', 'font-size': o.z || 15, 'font-weight': o.w || 700,
        fill: o.f || '#33502a', 'font-family': 'Nunito, sans-serif', stroke: o.h || '#F7FCF3',
        'stroke-width': o.hw || 4.2, 'stroke-linejoin': 'round', 'paint-order': 'stroke',
      }, str);
      kids.push(mapTag(lonX(79.0), latY(21.4), 'INDIA', { z: 25, w: 800, f: '#3A2A1E', h: '#FBEBCF', hw: 6 }));
      for (const c of all) {
        const [lo, la, z] = NAME[c.id];
        const on = c.id === all[pick].id;
        kids.push(mapTag(lonX(lo), latY(la), c.n, { z: on ? z + 3 : z, f: on ? '#7A3E00' : '#33502a', h: on ? '#FFF3DF' : '#F7FCF3' }));
      }
      // Sri Lanka is small enough that its name has to stand in the sea: a hairline says which shape it names.
      if (all[pick].id === 'sri-lanka') kids.push(L(lonX(84.6), latY(7.6), lonX(81.6), latY(7.8), '#8A5A16', 1.4, { 'stroke-dasharray': '2 3' }));
      const it = all[pick];
      // The plate is the atlas key: the name and the way it borders India, over water the map leaves empty.
      kids.push(R(8, 226, 214, 60, '#FFFDF6', { w: 1.6, s: '#D8B96A', r: 12, x: { 'fill-opacity': 0.95 } }));
      kids.push(s('text', { x: 20, y: 250, 'font-family': 'Nunito, sans-serif', 'font-size': 19, 'font-weight': 800, fill: '#7A3E00' }, it.n));
      kids.push(s('text', { x: 20, y: 273, 'font-family': 'Nunito, sans-serif', 'font-size': 15, 'font-weight': 600, fill: '#4A3B6B' }, `${it.dir} \u00b7 ${it.sea ? 'by sea' : 'by land'}`));
      // A compass, so "north" is a direction on the page and not a word.
      kids.push(s('g', { transform: 'translate(552 252)' }, [
        CIRC(0, 0, 25, '#FFFDF6', { w: 1.4, s: '#7FA95E', x: { 'fill-opacity': 0.92 } }),
        CIRC(0, 0, 19, 'none', { w: 1, s: '#C4D6BB' }),
        s('path', { d: 'M 0 -16 L 5.2 -2.6 L 0 -6 L -5.2 -2.6 Z', fill: '#E8853A', stroke: '#8C3626', 'stroke-width': 1 }),
        s('path', { d: 'M 0 16 L 5.2 2.6 L 0 6 L -5.2 2.6 Z', fill: '#C4D6BB', stroke: 'none' }),
        s('text', { x: 0, y: -21, 'text-anchor': 'middle', 'font-size': 14.5, 'font-weight': 800, fill: '#33502a', 'font-family': 'Nunito, sans-serif' }, 'N'),
      ]));
      return { kids, say: `${it.n} lies to the ${it.dir} of India${it.sea ? ', across the sea' : ''}. ${it.note}` };
    },
  },
  messages: {
    subject: 'science',
    about: 'How a message crosses a distance: a drum, a runner, a pigeon, the post or a telephone, and the time each takes. For how people communicated long ago and how the post and the telephone changed it.',
    params: {},
    sliders: [['how', 'How is the message sent?', 0, 4, 1, 0], ['km', 'How far away is the other person?', 10, 1000, 10, 100]],
    // what this control has chosen, in words: a bare index tells a child nothing
    sliderText: (v, key) => ({ how: ['drum', 'runner', 'pigeon', 'post', 'telephone'] })[key]?.[v[key]] ?? String(v[key]),
    // The picture carries the read-out: the time sits on the card in large type, so printing the same two facts
    // again as a paragraph under it only pushed Next off a 390 phone.
    cardReadout: true,
    draw(v, p, t = 0) {
      const how = Math.max(0, Math.min(4, v.how | 0));
      const km = Math.max(10, Math.round(v.km));
      const names = ['Drum', 'Runner', 'Pigeon', 'Post', 'Telephone'];
      const hours = how === 0 ? (km <= 10 ? 0 : null)
        : how === 4 ? 0
          : how === 1 ? (km / 40) * 24
            : how === 2 ? km / 60
              : 48 + (km / 500) * 24;
      const size = (h) => (h < 10 ? (Math.round(h * 10) / 10).toFixed(1) : String(Math.round(h)));
      const mins = (h) => Math.max(5, Math.round((h * 60) / 5) * 5);
      const timeText = hours === null ? 'out of reach'
        : hours === 0 ? 'at once'
          : hours < 1 ? `${mins(hours)} minutes`
            : hours < 24 ? `${size(hours)} hours`
              : `${size(hours / 24)} days`;

      // ---- the place: one road running from the near left to a house far off on the right.
      const kids = [s('defs', {}, [
        s('linearGradient', { id: 'mg-sky', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFE6BE' }), s('stop', { offset: '100%', 'stop-color': '#FFF9EC' })]),
        s('linearGradient', { id: 'mg-road', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#F5E2BC' }), s('stop', { offset: '100%', 'stop-color': '#EBD09C' })]),
        s('linearGradient', { id: 'mg-grass', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#BCDA9C' }), s('stop', { offset: '100%', 'stop-color': '#7FA95E' })]),
        s('radialGradient', { id: 'mg-sun' }, [s('stop', { offset: '0%', 'stop-color': '#FFD451', 'stop-opacity': '0.55' }), s('stop', { offset: '70%', 'stop-color': '#FFD451', 'stop-opacity': '0.18' }), s('stop', { offset: '100%', 'stop-color': '#FFD451', 'stop-opacity': '0' })]),
        s('linearGradient', { id: 'mg-haze', x1: '0', y1: '0', x2: '0', y2: '1' }, [s('stop', { offset: '0%', 'stop-color': '#FFF9EC', 'stop-opacity': '0' }), s('stop', { offset: '100%', 'stop-color': '#FFF9EC', 'stop-opacity': '0.75' })]),
      ]), R(0, 0, W, H, '#FFFDF6', { w: 0 })];
      kids.push(R(0, 0, W, 192, 'url(#mg-sky)', { w: 0 }));
      kids.push(CIRC(524, 44, 42, 'url(#mg-sun)', { w: 0 }));
      kids.push(CIRC(524, 44, 16, '#FFD04A', { w: 0 }));
      kids.push(CIRC(524, 44, 16, 'none', { s: '#F7B733', w: 2 }));
      kids.push(s('g', { opacity: '0.85' }, [s('ellipse', { cx: 372, cy: 44, rx: 26, ry: 9, fill: '#FFFDF6' }), s('ellipse', { cx: 390, cy: 39, rx: 17, ry: 8, fill: '#FFFDF6' })]));
      // two hill layers, a haze where the land meets the sky, then the verge
      kids.push(s('path', { d: 'M 0 182 Q 74 132 156 162 Q 216 182 268 160 Q 322 136 386 162 Q 448 184 508 158 Q 556 138 600 156 L 600 300 L 0 300 Z', fill: '#CBE3B4' }));
      kids.push(R(0, 150, W, 46, 'url(#mg-haze)', { w: 0 }));
      kids.push(s('path', { d: 'M 0 194 Q 120 168 250 192 Q 360 212 470 188 Q 540 174 600 190 L 600 300 L 0 300 Z', fill: 'url(#mg-grass)' }));
      // two trees on the far hill, for scale
      for (const [tx, ty, ts] of [[46, 176, 0.9], [104, 170, 0.7]]) {
        kids.push(L(tx, ty, tx, ty - 14 * ts, '#7A5A32', 3.4 * ts, { 'stroke-linecap': 'round' }));
        kids.push(CIRC(tx, ty - 22 * ts, 11 * ts, '#6E9B4E', { w: 1.6 * ts, s: '#557B3A' }));
        kids.push(CIRC(tx - 7 * ts, ty - 16 * ts, 8 * ts, '#7FA95E', { w: 1.4 * ts, s: '#557B3A' }));
        kids.push(CIRC(tx + 7 * ts, ty - 17 * ts, 7.5 * ts, '#7FA95E', { w: 1.4 * ts, s: '#557B3A' }));
      }
      // the road: wide where the child stands, narrowing to a point on the horizon
      kids.push(s('path', { d: 'M 196 300 L 544 178 L 570 178 L 444 300 Z', fill: 'url(#mg-road)' }));
      kids.push(s('path', { d: 'M 196 300 L 544 178 L 552 178 L 244 300 Z', fill: 'rgba(122,88,32,0.09)' }));
      kids.push(s('path', { d: 'M 444 300 L 570 178 L 578 178 L 478 300 Z', fill: 'rgba(122,88,32,0.07)' }));
      // the centre line, its dashes shrinking into the distance
      for (let i = 0; i < 9; i++) {
        const a0 = 0.03 + i * 0.105, a1 = a0 + 0.055 - 0.022 * (a0);
        kids.push(L(320 + a0 * 237, 300 - a0 * 122, 320 + a1 * 237, 300 - a1 * 122, '#FFFCF1', 7 - 4.2 * a0, { 'stroke-linecap': 'round' }));
      }
      // how far away the other person lives: 10 km is just past the field, 1,000 km is on the horizon
      const depth = 0.30 + 0.62 * ((Math.log10(km) - 1) / 2);
      const hsc = 1.02 - 0.52 * depth;
      const hx = 444 + depth * 126 + 10 * hsc, hy = 300 - depth * 122;
      const house = (cx, by, sc) => {
        const w = 58 * sc, h = 32 * sc, x = cx - w / 2, y = by - h;
        kids.push(s('ellipse', { cx, cy: by + 1.5, rx: w * 0.66, ry: 4 * sc + 1.2, fill: 'rgba(84,60,18,0.16)' }));
        kids.push(R(x, y, w, h, '#FBEBD0', { w: 2 * sc, s: '#8A6B43', r: 2 * sc }));
        kids.push(s('path', { d: `M ${x - 6 * sc} ${y + 2} L ${cx} ${y - 20 * sc} L ${x + w + 6 * sc} ${y + 2} Z`, fill: '#C0533A', stroke: '#8C3626', 'stroke-width': 2 * sc, 'stroke-linejoin': 'round' }));
        kids.push(R(cx - 5 * sc, by - 17 * sc, 10 * sc, 17 * sc, '#7A4C21', { w: 1.4 * sc, s: '#5E3A18', r: 1.2 * sc }));
        kids.push(R(x + 6 * sc, y + 8 * sc, 11 * sc, 10 * sc, '#FFC94D', { w: 1.4 * sc, s: '#C98A20' }));
        kids.push(R(cx + w * 0.22, y - 13 * sc, 5 * sc, 11 * sc, '#B4593F', { w: 1.2 * sc, s: '#8C3626' }));
        kids.push(s('path', { d: `M ${cx + w * 0.22 + 2.5 * sc} ${y - 14 * sc} q ${-5 * sc} ${-7 * sc} 0 ${-12 * sc} q ${5 * sc} ${-6 * sc} 0 ${-11 * sc}`, fill: 'none', stroke: '#C9BCA6', 'stroke-width': 2 * sc, 'stroke-linecap': 'round', opacity: 0.7 }));
        // the letter box at the gate: the message has somewhere to land
        kids.push(R(cx + w * 0.42, by - 9 * sc, 8 * sc, 9 * sc, '#C0392B', { w: 1.4 * sc, s: '#8C2218', r: 1 * sc }));
        kids.push(L(cx + w * 0.42, by - 6 * sc, cx + w * 0.42 + 8 * sc, by - 6 * sc, '#FFF3D6', 1.5 * sc));
      };
      house(hx, hy, hsc);

      // ---- one small figure, used standing, running, or with an arm up
      const person = (cx, fy, sc, o) => {
        o = o || {};
        const lean = o.lean || 0, stride = o.stride || 0, cloth = o.cloth || '#E8853A';
        const hipX = cx + lean * 0.6, hipY = fy - 40 * sc;
        const shoX = cx + lean, shoY = fy - 76 * sc;
        const headX = cx + lean * 1.45, headY = fy - 92 * sc;
        const skin = '#A9704A';
        kids.push(s('ellipse', { cx: cx + lean * 0.4, cy: fy + 1.5, rx: 22 * sc, ry: 4.6 * sc, fill: 'rgba(84,60,18,0.22)' }));
        // legs (and feet), striding when they run
        kids.push(L(hipX - 5 * sc, hipY, hipX - (9 + 15 * stride) * sc, fy - 2 * sc, '#4A3B6B', 7 * sc, { 'stroke-linecap': 'round' }));
        kids.push(L(hipX + 5 * sc, hipY, hipX + (9 + 15 * stride) * sc, fy - 2 * sc, '#4A3B6B', 7 * sc, { 'stroke-linecap': 'round' }));
        kids.push(L(hipX - (9 + 15 * stride) * sc, fy - 2 * sc, hipX - (17 + 15 * stride) * sc, fy - 2 * sc, '#2F2440', 5 * sc, { 'stroke-linecap': 'round' }));
        kids.push(L(hipX + (9 + 15 * stride) * sc, fy - 2 * sc, hipX + (17 + 15 * stride) * sc, fy - 2 * sc, '#2F2440', 5 * sc, { 'stroke-linecap': 'round' }));
        // a long kurta
        kids.push(s('path', { d: `M ${shoX - 12 * sc} ${shoY} Q ${shoX} ${shoY - 7 * sc} ${shoX + 12 * sc} ${shoY} L ${hipX + 15 * sc} ${hipY + 12 * sc} Q ${hipX} ${hipY + 18 * sc} ${hipX - 15 * sc} ${hipY + 12 * sc} Z`, fill: cloth, stroke: '#8C4A1A', 'stroke-width': 2 * sc, 'stroke-linejoin': 'round' }));
        // arms: one raised with a stick, one bent up to the ear, or both swinging
        const armY = shoY + 5 * sc;
        if (o.armUp) {
          kids.push(L(shoX - 10 * sc, armY, shoX - 24 * sc, armY + 22 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
          if (o.stick === false) {
            // arm up, the bird just gone
            kids.push(L(shoX + 9 * sc, armY, shoX + 24 * sc, armY - 26 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
          } else {
            // the drumstick, held out level so its tip lands on the near head of the drum
            kids.push(L(shoX + 9 * sc, armY, shoX + 26 * sc, armY - 16 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
            kids.push(L(shoX + 26 * sc, armY - 16 * sc, shoX + 38 * sc, armY + 24 * sc, '#8A5A2B', 4 * sc, { 'stroke-linecap': 'round' }));
          }
        } else if (o.phone) {
          kids.push(L(shoX - 10 * sc, armY, shoX - 20 * sc, armY + 24 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
          kids.push(L(shoX + 9 * sc, armY, shoX + 16 * sc, armY - 6 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
          kids.push(L(shoX + 16 * sc, armY - 6 * sc, headX + 9 * sc, headY + 4 * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
        } else {
          kids.push(L(shoX - 10 * sc, armY, shoX - (18 + 9 * stride) * sc, armY + (20 - 4 * stride) * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
          kids.push(L(shoX + 10 * sc, armY, shoX + (21 + 10 * stride) * sc, armY + (12 - 12 * stride) * sc, skin, 6 * sc, { 'stroke-linecap': 'round' }));
        }
        // head, hair, eye and a small smile
        kids.push(CIRC(headX, headY, 11 * sc, skin, { w: 2 * sc, s: '#6E4426' }));
        kids.push(s('path', { d: `M ${headX - 11 * sc} ${headY - 2 * sc} Q ${headX} ${headY - 20 * sc} ${headX + 11 * sc} ${headY - 2 * sc} Q ${headX} ${headY - 8 * sc} ${headX - 11 * sc} ${headY - 2 * sc} Z`, fill: '#2A1A4A', stroke: 'none' }));
        kids.push(s('path', { d: `M ${headX + 10 * sc} ${headY - 1 * sc} q ${5 * sc} ${1.5 * sc} 0 ${4.5 * sc} Z`, fill: skin, stroke: '#6E4426', 'stroke-width': 1.4 * sc, 'stroke-linejoin': 'round' }));
        kids.push(CIRC(headX + 5 * sc, headY + 0.5 * sc, 1.7 * sc, '#2A1A4A', { w: 0 }));
        kids.push(s('path', { d: `M ${headX + 1 * sc} ${headY + 6 * sc} q ${4 * sc} ${2.6 * sc} ${7 * sc} 0`, fill: 'none', stroke: '#6E4426', 'stroke-width': 1.6 * sc, 'stroke-linecap': 'round' }));
        if (o.satchel) {
          kids.push(L(shoX - 8 * sc, shoY + 4 * sc, hipX + 8 * sc, hipY + 2 * sc, '#8C5A2B', 3 * sc));
          kids.push(R(hipX - 2 * sc, hipY - 2 * sc, 17 * sc, 15 * sc, '#B4703F', { w: 2 * sc, s: '#6E3E18', r: 3 * sc }));
          kids.push(L(hipX - 1 * sc, hipY + 3 * sc, hipX + 15 * sc, hipY + 3 * sc, '#8C4F26', 1.6 * sc));
        }
        return { headX, headY, shoX, shoY };
      };

      // ---- the trail: how far this way of sending has to carry the message
      const ground = 296;
      const P = (u) => ({ x: 320 + u * 237, y: 300 - u * 122 });
      if (how === 0) {
        // sound leaving the drum: the rings reach the house only when the house is close enough to hear
        const hear = hours !== null, sx = 306, sy = ground - 44;
        // within earshot the rings run all the way to the house; beyond it they stop dead on the road
        const far = Math.max(46, hx - sx - 12);
        const rings = hear ? [far * 0.44, far * 0.72, far * 0.99] : [16, 34, 52];
        rings.forEach((rr, k) => {
          kids.push(s('path', { d: arc(sx, sy, rr, -58, 58), fill: 'none', stroke: hear ? '#E8853A' : '#B08A6A', 'stroke-width': 5 - k * 1.1, 'stroke-linecap': 'round', opacity: (hear ? 0.92 : 0.8) - k * 0.22 }));
        });
        if (!hear) for (let k = 0; k < 4; k++) { const q = P(0.21 + k * 0.036); kids.push(CIRC(q.x, q.y - 24, 3.4 - k * 0.5, '#B08A6A', { w: 0, x: { opacity: 0.6 - k * 0.13 } })); }
      }
      if (how === 2) {
        // the flight path, and the bird somewhere along it
        const a = { x: 268, y: 210 }, b = { x: hx - 12 * hsc, y: hy - 58 * hsc };
        const top = Math.min(a.y, b.y) - 48;
        kids.push(s('path', { d: `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${top} ${b.x} ${b.y}`, fill: 'none', stroke: '#C9A98A', 'stroke-width': 2.4, 'stroke-dasharray': '3 8', 'stroke-linecap': 'round', opacity: 0.9 }));
        const u = 0.52;
        const bx = Math.pow(1 - u, 2) * a.x + 2 * (1 - u) * u * ((a.x + b.x) / 2) + u * u * b.x;
        const by = Math.pow(1 - u, 2) * a.y + 2 * (1 - u) * u * top + u * u * b.y;
        const flap = Math.sin(t * 5) * 0.9;
        kids.push(s('path', { d: `M ${bx - 15} ${by + 1} l -17 -6 l 3 8 l 14 2 Z`, fill: '#DCD6EC', stroke: '#8D84A8', 'stroke-width': 1.6 }));
        kids.push(s('ellipse', { cx: bx + 2, cy: by + flap, rx: 17, ry: 9.5, fill: '#F4F1FA', stroke: '#8D84A8', 'stroke-width': 2 }));
        kids.push(CIRC(bx + 16, by - 6 + flap, 6.5, '#F4F1FA', { w: 2, s: '#8D84A8' }));
        kids.push(s('path', { d: `M ${bx + 22} ${by - 7 + flap} l 7 2 l -7 3 Z`, fill: '#E8853A', stroke: '#B45F1E', 'stroke-width': 1.2 }));
        kids.push(CIRC(bx + 17, by - 8 + flap, 1.6, INK, { w: 0 }));
        kids.push(s('path', { d: `M ${bx - 1} ${by - 2 + flap} Q ${bx - 6} ${by - 26 + flap * 3} ${bx - 22} ${by - 20 + flap * 3} Q ${bx - 8} ${by - 12 + flap * 2} ${bx - 1} ${by + 1 + flap} Z`, fill: '#CFC8E4', stroke: '#8D84A8', 'stroke-width': 1.6 }));
        // the letter, held in the beak where a child can see it
        kids.push(s('g', { transform: `rotate(-10 ${bx + 30} ${by - 2 + flap})` }, [
          s('path', { d: `M ${bx + 27} ${by - 2 + flap} l 0 5`, fill: 'none', stroke: '#8D84A8', 'stroke-width': 1.6 }),
          R(bx + 21, by + 2 + flap, 17, 12, '#FFFDF6', { w: 1.8, s: '#8A6B43', r: 1.6 }),
          s('path', { d: `M ${bx + 22} ${by + 3 + flap} L ${bx + 29.5} ${by + 9 + flap} L ${bx + 37} ${by + 3 + flap}`, fill: 'none', stroke: '#C9BFA6', 'stroke-width': 1.4 }),
        ]));
      }
      if (how === 3) {
        // the letters it carries, laid along the road as far as the house
        // four letters in the near lane, big enough to read as letters at 390 and clear of the white centre line
        const marks = [0.20, 0.40, 0.60, 0.80].filter((u) => u < depth + 0.02);
        marks.forEach((u, n) => {
          const q = P(u), ew = 26 - 12 * u, eh = ew * 0.68, ex = q.x + 16 - 10 * u, ey = q.y - eh - 4;
          kids.push(s('g', { transform: `rotate(${-18 + (n % 3) * 10} ${ex} ${ey})` }, [
            R(ex - ew / 2, ey, ew, eh, '#FFF3D6', { w: 1.8, s: '#8A6B43', r: 1.2 }),
            s('path', { d: `M ${ex - ew / 2} ${ey} L ${ex} ${ey + eh * 0.52} L ${ex + ew / 2} ${ey}`, fill: 'none', stroke: '#C9B48C', 'stroke-width': 1.3 }),
            R(ex + ew / 2 - 6, ey + 1.6, 4.4, 4.4, '#D06A4E', { w: 0, r: 0.8 }),
          ]));
        });
      }
      if (how === 4) {
        // a line of poles stepping away down the road, two wires sagging from one to the next
        const poles = [
          { x: 168, top: 174, sc: 1 },
          { x: 444 + 0.34 * 126, top: 300 - 0.34 * 122 - 78 * 0.8, sc: 0.8 },
          { x: 444 + 0.64 * 126, top: 300 - 0.64 * 122 - 78 * 0.6, sc: 0.6 },
        ];
        const attach = { x: hx + 7 * hsc, y: hy - 30 * hsc };
        const nodes = [...poles.map((q) => ({ x: q.x, y: q.top })), attach];
        for (let i = 0; i < nodes.length - 1; i++) {
          for (const off of [0, 6]) {
            const a1 = { x: nodes[i].x, y: nodes[i].y + off }, b1 = { x: nodes[i + 1].x, y: nodes[i + 1].y + off * 0.7 };
            kids.push(s('path', { d: `M ${a1.x} ${a1.y} Q ${(a1.x + b1.x) / 2} ${(a1.y + b1.y) / 2 + 15 + 12 * (1 - i / nodes.length)} ${b1.x} ${b1.y}`, fill: 'none', stroke: '#4A3B6B', 'stroke-width': 2.2 - i * 0.4, 'stroke-linecap': 'round', opacity: 0.7 }));
          }
        }
        // the message, running the wire as fast as speech
        const n0 = nodes[0], n1 = nodes[1];
        kids.push(s('g', {}, [CIRC(n0.x, n0.y, 4.4, '#3A86FF', { w: 1.6, s: '#1D4E9E' }), s('animateMotion', { dur: '1.9s', repeatCount: 'indefinite', path: `M ${n0.x} ${n0.y} Q ${(n0.x + n1.x) / 2} ${(n0.y + n1.y) / 2 + 16} ${n1.x} ${n1.y}` })]));
        poles.forEach((q, i) => {
          if (i === 0) return;   // the near pole is drawn with the sender
          kids.push(R(q.x - 4 * q.sc, q.top, 8 * q.sc, 78 * q.sc, '#8A5A2B', { w: 1.8 * q.sc, s: '#6E3E18', r: 2 }));
          kids.push(L(q.x - 13 * q.sc, q.top + 5 * q.sc, q.x + 13 * q.sc, q.top + 5 * q.sc, '#8A5A2B', 4 * q.sc, { 'stroke-linecap': 'round' }));
          for (const dx of [-10, 0, 10]) kids.push(CIRC(q.x + dx * q.sc, q.top + 1.5 * q.sc, 2.6 * q.sc, '#D9D2C4', { w: 1.2, s: '#8A7A5E' }));
        });
      }

      // ---- the sender, in the near corner of the road: the focal mass of the card
      if (how === 0) {
        // the drum on its stand, both heads stretched, the near one where he strikes
        const dcy = ground - 44;
        kids.push(s('ellipse', { cx: 268, cy: ground + 1, rx: 64, ry: 6, fill: 'rgba(84,60,18,0.2)' }));
        kids.push(L(238, ground, 249, dcy + 22, '#8A5A2B', 6, { 'stroke-linecap': 'round' }));
        kids.push(L(308, ground, 297, dcy + 22, '#8A5A2B', 6, { 'stroke-linecap': 'round' }));
        kids.push(L(234, ground - 2, 312, ground - 2, '#8A5A2B', 4, { 'stroke-linecap': 'round' }));
        kids.push(R(224, dcy - 23, 84, 46, '#B4703F', { w: 2.6, s: '#6E3E18', r: 7 }));
        kids.push(R(224, dcy - 23, 84, 13, 'rgba(255,244,218,0.22)', { w: 0, r: 7 }));
        for (const dx of [250, 274, 298]) kids.push(L(dx, dcy - 21, dx, dcy + 21, '#8C4F26', 3, { 'stroke-linecap': 'round' }));
        for (const hdx of [224, 308]) {
          kids.push(s('ellipse', { cx: hdx, cy: dcy, rx: 9, ry: 22, fill: '#F6E4C0', stroke: '#6E3E18', 'stroke-width': 2.6 }));
          kids.push(s('ellipse', { cx: hdx, cy: dcy, rx: 5.4, ry: 15, fill: 'none', stroke: '#D8BE92', 'stroke-width': 1.5 }));
          for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; kids.push(CIRC(hdx + Math.cos(a) * 6.6, dcy + Math.sin(a) * 19, 1.6, '#8C6A3A', { w: 0 })); }
        }
        person(186, ground, 0.95, { armUp: true, cloth: '#E8853A' });
      }
      if (how === 1) {
        // a runner, leaning into the road: one leg planted, the other lifted behind, arms pumping
        const rx = 252, skin = '#A9704A';
        const hipX = rx - 4, hipY = ground - 44;
        const shoX = rx + 14, shoY = ground - 82;
        const headX = rx + 24, headY = ground - 99;
        kids.push(s('ellipse', { cx: rx + 2, cy: ground + 1.5, rx: 32, ry: 5, fill: 'rgba(84,60,18,0.24)' }));
        // the lifted back leg: knee back, heel up, toes pointing away
        kids.push(L(hipX, hipY, rx - 24, hipY + 2, '#2F2440', 7, { 'stroke-linecap': 'round' }));
        kids.push(L(rx - 24, hipY + 2, rx - 30, hipY - 22, '#2F2440', 6.4, { 'stroke-linecap': 'round' }));
        kids.push(L(rx - 30, hipY - 22, rx - 38, hipY - 18, '#4A3B6B', 5, { 'stroke-linecap': 'round' }));
        // the planted front leg, toe forward
        kids.push(L(hipX, hipY, rx + 18, hipY + 14, '#2F2440', 7, { 'stroke-linecap': 'round' }));
        kids.push(L(rx + 18, hipY + 14, rx + 26, ground - 3, '#2F2440', 6.4, { 'stroke-linecap': 'round' }));
        kids.push(L(rx + 26, ground - 3, rx + 38, ground - 3, '#4A3B6B', 5, { 'stroke-linecap': 'round' }));
        // kurta over the hips
        kids.push(s('path', { d: `M ${shoX - 12} ${shoY} Q ${shoX} ${shoY - 7} ${shoX + 12} ${shoY} L ${hipX + 14} ${hipY + 10} Q ${hipX} ${hipY + 16} ${hipX - 15} ${hipY + 10} Z`, fill: '#3A86FF', stroke: '#1F5DA8', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
        // arms pumping: the front one up with the letter, the back one swung up behind
        kids.push(L(shoX + 8, shoY + 6, shoX + 22, shoY + 18, skin, 6, { 'stroke-linecap': 'round' }));
        kids.push(L(shoX + 22, shoY + 18, shoX + 18, shoY + 2, skin, 5.6, { 'stroke-linecap': 'round' }));
        kids.push(L(shoX - 8, shoY + 6, shoX - 22, shoY + 18, skin, 6, { 'stroke-linecap': 'round' }));
        kids.push(L(shoX - 22, shoY + 18, shoX - 16, shoY + 32, skin, 5.6, { 'stroke-linecap': 'round' }));
        // head, hair, nose, eye
        kids.push(CIRC(headX, headY, 11, skin, { w: 2, s: '#6E4426' }));
        kids.push(s('path', { d: `M ${headX - 11} ${headY - 2} Q ${headX} ${headY - 20} ${headX + 11} ${headY - 2} Q ${headX} ${headY - 8} ${headX - 11} ${headY - 2} Z`, fill: '#2A1A4A' }));
        kids.push(s('path', { d: `M ${headX + 10} ${headY - 1} q 5 1.5 0 4.5 Z`, fill: skin, stroke: '#6E4426', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
        kids.push(CIRC(headX + 5, headY + 1, 1.7, '#2A1A4A', { w: 0 }));
        // the letter he is carrying, in the front hand
        kids.push(R(shoX + 12, shoY - 9, 20, 14, '#FFF3D6', { w: 1.9, s: '#8A6B43', r: 1.6, x: { transform: `rotate(-12 ${shoX + 22} ${shoY})` } }));
        kids.push(s('path', { d: `M ${shoX + 13.5} ${shoY - 8} L ${shoX + 22} ${shoY - 1.5} L ${shoX + 31} ${shoY - 8}`, fill: 'none', stroke: '#C9B48C', 'stroke-width': 1.3 }));
        kids.push(R(shoX + 27, shoY - 7, 3.6, 3.6, '#D06A4E', { w: 0, r: 0.6, x: { transform: `rotate(-12 ${shoX + 22} ${shoY})` } }));
        // dust kicked up behind the push-off foot
        for (let k = 0; k < 3; k++) kids.push(CIRC(rx - 44 - k * 12, ground - 8 - k * 4, 8 - k * 1.6, '#EFE3CD', { w: 0, x: { opacity: 0.85 - k * 0.2 } }));
        for (let k = 0; k < 2; k++) kids.push(L(rx - 30, 236 + k * 16, rx - 50 - k * 6, 232 + k * 18, '#B7A98C', 3, { 'stroke-linecap': 'round', opacity: 0.4 }));
      }
      if (how === 2) {
        person(212, ground, 0.98, { armUp: true, stick: false, cloth: '#E8853A' });
      }
      if (how === 3) {
        // the red post van, loaded
        const vx = 192, vy = ground - 62, vw = 152, vh = 50;
        kids.push(s('ellipse', { cx: vx + vw / 2, cy: ground + 1, rx: vw * 0.58, ry: 6, fill: 'rgba(84,60,18,0.22)' }));
        kids.push(R(vx, vy, vw * 0.72, vh, '#C0392B', { w: 2.6, s: '#8C2218', r: 7 }));
        kids.push(s('path', { d: `M ${vx + vw * 0.70} ${vy + 5} L ${vx + vw * 0.9} ${vy + 5} Q ${vx + vw} ${vy + 7} ${vx + vw} ${vy + 18} L ${vx + vw} ${vy + vh} L ${vx + vw * 0.70} ${vy + vh} Z`, fill: '#C0392B', stroke: '#8C2218', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));
        kids.push(s('path', { d: `M ${vx + vw * 0.75} ${vy + 11} L ${vx + vw * 0.898} ${vy + 11} L ${vx + vw * 0.93} ${vy + 24} L ${vx + vw * 0.75} ${vy + 24} Z`, fill: '#CFE8FA', stroke: '#7C93A8', 'stroke-width': 1.8 }));
        kids.push(R(vx + 10, vy + 15, vw * 0.46, 18, '#FFF3D6', { w: 1.6, s: '#E0C79A', r: 3 }));
        kids.push(T(vx + 10 + vw * 0.23, vy + 29, 'POST', { z: 15, w: 800, f: '#A02D1E' }));
        for (const wx of [vx + vw * 0.2, vx + vw * 0.84]) {
          kids.push(CIRC(wx, vy + vh + 1, 12, '#3A3350', { w: 2, s: '#1F1A2E' }));
          kids.push(CIRC(wx, vy + vh + 1, 4.4, '#D9D2C4', { w: 0 }));
        }
      }
      if (how === 4) {
        // the pole, the box at its foot, and the person with the receiver at their ear
        kids.push(s('ellipse', { cx: 168, cy: ground + 1, rx: 20, ry: 4.5, fill: 'rgba(84,60,18,0.2)' }));
        kids.push(R(163, 170, 10, ground - 170, '#8A5A2B', { w: 2, s: '#6E3E18', r: 3 }));
        for (const yy of [182, 200]) {
          kids.push(L(146, yy, 190, yy, '#8A5A2B', 5, { 'stroke-linecap': 'round' }));
          for (const xx of [148, 168, 188]) kids.push(CIRC(xx, yy - 5, 3.2, '#D9D2C4', { w: 1.4, s: '#8A7A5E' }));
        }
        person(252, ground, 1, { cloth: '#2E8B57', phone: true });
        // the receiver at the ear, and the cord looping down to the box at the pole's foot
        kids.push(R(266, 187, 13, 21, '#3A3350', { w: 1.8, s: '#FFF3D6', r: 4, x: { transform: 'rotate(18 272 197)' } }));
        kids.push(R(269, 190, 7, 15, '#7A6B99', { w: 0, r: 3, x: { transform: 'rotate(18 272 197)' } }));
        kids.push(s('path', { d: 'M 274 204 q 12 14 2 28 q -12 16 0 28', fill: 'none', stroke: '#3A3350', 'stroke-width': 2, 'stroke-linecap': 'round' }));
        kids.push(R(186, ground - 26, 44, 26, '#B4703F', { w: 2.2, s: '#6E3E18', r: 4 }));
        kids.push(R(190, ground - 22, 36, 10, '#F6E4C0', { w: 1.4, s: '#8C6A3A', r: 2 }));
        kids.push(CIRC(198, ground - 7, 3, '#8C6A3A', { w: 0 }));
        kids.push(CIRC(218, ground - 7, 3, '#8C6A3A', { w: 0 }));
        // the drop wire: the set on the ground is wired into the pole, so the call really is on that line
        kids.push(s('path', { d: `M 168 238 q 10 26 34 34`, fill: 'none', stroke: '#4A3B6B', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.8 }));

      }

      // ---- the read-out: one number a child can read at 344 px wide
      kids.push(T(22, 76, timeText, { a: 'start', z: 42, w: 800, f: INK }));
      kids.push(T(22, 102, `${names[how]} \u00b7 ${km} km`, { a: 'start', z: 20, w: 700, f: '#7A6B99' }));

      const say = hours === null
        ? `A drum carries only as far as it can be heard, so a message ${km} km away never reaches the other person.`
        : how === 4 ? 'A telephone message arrives at once, however far away the other person is. Long ago a message this far took days.'
          : how === 0 ? 'Standing in earshot, a drum passes a message at once: it is the distance, not the speed, that stops it.'
            : `By ${names[how].toLowerCase()}, a message ${km} km away takes about ${hours < 1 ? `${mins(hours)} minutes` : hours < 24 ? `${size(hours)} hours` : `${size(hours / 24)} days`}.`;
      return { kids, say };
    },
  },
  landscape: {
    subject: 'science',
    about: 'Four parts of India side by side: the mountains, the plains, the desert and the coast, with their rainfall, their plants and how people build and farm there. For the diversity of landscapes, rainfall, desert plants and how people live in different regions.',
    params: {},
    sliders: [['region', 'Which part of India?', 0, 3, 1, 0]],
    sliderText: (v, key) => (key === 'region' ? ['the mountains','the plains','the desert','the coast'][v.region] : ''),
    draw(v) {
      const r = Math.max(0, Math.min(3, v.region | 0));
      const places = [
        { name: 'The mountains', place: 'the Himalayas', rain: 1000, note: 'cold and steep', grow: 'apples and tea on terraced fields', home: 'stone and wood houses', colour: '#9fb8d9' },
        { name: 'The plains', place: 'Punjab and the Ganga plain', rain: 700, note: 'hot summers, cold winters', grow: 'wheat, rice, sugarcane', home: 'brick houses', colour: C.g },
        { name: 'The desert', place: 'Rajasthan', rain: 200, note: 'very hot days, cold nights', grow: 'cactus, khejri and babool', home: 'mud houses that stay cool', colour: C.o },
        { name: 'The coast', place: 'Odisha and Kerala', rain: 1500, note: 'warm and wet', grow: 'rice and coconut', home: 'tiled roofs, with fishing boats', colour: C.b },
      ];
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'Four parts of India', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, 'rainfall in a year', { z: 14, w: 600, a: 'end', f: '#7a6b99' }));
      places.forEach((p, i) => {
        const y = 44 + i * 58, on = i === r, bw = Math.max(6, (p.rain / 1600) * 220);
        kids.push(R(12, y, 576, 50, on ? '#fff3d6' : '#ffffff', { w: on ? 3 : 1.5, s: on ? '#e8b44a' : '#e3dccb', r: 11 }));
        kids.push(T(28, y + 22, p.name, { z: 15, w: 800, a: 'start', f: INK }));
        kids.push(T(28, y + 40, p.place, { z: 14, w: 600, a: 'start', f: '#8a7aa8' }));
        kids.push(R(220, y + 18, 220, 14, '#f1ecdf', { w: 0, r: 7 }));
        kids.push(R(220, y + 18, bw, 14, p.colour, { w: 0, r: 7 }));
        kids.push(T(568, y + 29, `${p.rain} mm`, { z: 14, w: 700, a: 'end', f: '#4a3b6b' }));
      });
      const p = places[r];
      kids.push(T(300, 280, `${p.note} \u00b7 ${p.grow} \u00b7 ${p.home}`, { z: 14, w: 600, f: '#6b5a8a' }));
      const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
      return { kids, say: `In ${p.place}, about ${p.rain} mm of rain falls in a year: ${p.note}. ${cap(p.grow)} grow there, and people live in ${p.home}.` };
    },
  },
  paper: {
    subject: 'science',
    about: 'Paper: from wood or from old newspaper, through tearing and soaking, beating into pulp, pressing and drying into a sheet. For how things are made, recycling paper, and why paper saves trees.',
    params: {},
    sliders: [['kind', 'What is it made from?', 0, 1, 1, 0], ['step', 'Which step?', 0, 3, 1, 0]],
    sliderText: (v, key) => ({ kind: ['wood','old newspaper'], step: ['collect the paper','soak it','beat it to pulp','press and dry'] })[key]?.[v[key]] || '',
    draw(v) {
      const kind = v.kind | 0, st = Math.max(0, Math.min(3, v.step | 0));
      const steps = kind === 0
        ? [['wood', 'trees are cut into chips'], ['cooked', 'chips are cooked soft'], ['pulp', 'beaten into a wet mash'], ['paper', 'pressed flat and dried']]
        : [['old paper', 'newspapers are collected'], ['soaking', 'torn and left in water'], ['pulp', 'beaten into a wet mash'], ['new paper', 'pressed flat and dried']];
      const wrap = (str, max) => { const ws = String(str || '').split(/\s+/).filter(Boolean), out = []; let line = ''; for (const x of ws) { const next = line ? line + ' ' + x : x; if (next.length > max && line) { out.push(line); line = x; } else line = next; } if (line) out.push(line); return out; };
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, kind === 0 ? 'Paper from wood' : 'Paper from old paper', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, `step ${st + 1} of 4`, { z: 15, w: 700, a: 'end', f: '#7a6b99' }));
      steps.forEach(([label, note], i) => {
        const x = 16 + i * 143, on = i === st, done = i < st;
        kids.push(R(x, 52, 132, 150, on ? '#fff3d6' : '#ffffff', { w: on ? 4 : 2, s: on ? '#e8b44a' : done ? '#a8c98f' : '#e3dccb', r: 12 }));
        // a shape for each step: a log, a bowl, a mash, a sheet
        const cx = x + 66;
        if (i === 0) kids.push(kind === 0 ? R(cx - 26, 86, 52, 20, '#9b6a3f', { w: 2, r: 8 }) : R(cx - 26, 86, 52, 24, '#dfe3ea', { w: 2, r: 3 }));
        if (i === 1) kids.push(R(cx - 30, 92, 60, 22, '#bfe3f5', { w: 2, r: 5 }));
        if (i === 2) kids.push(s('path', { d: `M ${cx - 30} 96 q 30 26 60 0 l 0 14 q -30 20 -60 0 Z`, fill: '#e6d6bd', stroke: '#b39a72', 'stroke-width': 2 }));
        if (i === 3) kids.push(R(cx - 26, 86, 52, 30, '#ffffff', { w: 2, s: '#b9c2cf', r: 2 }));
        kids.push(T(cx, 132, label, { z: 15, w: 800 }));
        wrap(note, 17).slice(0, 2).forEach((ln, j) => kids.push(T(cx, 151 + j * 16, ln, { z: 14, w: 600, f: '#6b5c88' })));
      });
      const [label, note] = steps[st];
      return { kids, say: st === 0 ? `${kind === 0 ? 'Paper starts with wood: trees are cut into chips' : 'Recycling starts with old newspapers, collected and torn up'}.` : st === 1 ? `${label}: ${note}.` : st === 2 ? 'The soft mixture is beaten into pulp: a wet mash of fibres.' : 'The pulp is pressed flat and dried, and a sheet of paper is left. Recycled paper saves the trees new paper would need.' };
    },
  },
  solar: {
    subject: 'science',
    about: 'A village running on solar panels: how many panels, how many hours of sun, and whether the battery fills or the village runs short. For solar energy, sunlight, panels, and storing power for the night.',
    params: {},
    sliders: [['panels', 'How many solar panels?', 1, 20, 1, 6], ['sun', 'Hours of strong sun a day', 2, 10, 1, 6]],
    draw(v) {
      const panels = v.panels, sun = v.sun, demand = 10;
      const made = Math.round(panels * 0.4 * sun * 10) / 10, enough = made >= demand;
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, `The village needs ${demand} kWh a day`, { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, enough ? 'enough power' : 'a shortfall', { z: 14, w: 800, a: 'end', f: enough ? '#136134' : '#a02d1e' }));
      // the panels, a row of them, highlighted by count
      for (let i = 0; i < 20; i++) {
        const x = 24 + (i % 10) * 48, y = 54 + Math.floor(i / 10) * 34;
        kids.push(R(x, y, 42, 26, i < panels ? '#2f63c9' : '#e3dccb', { w: 2, s: i < panels ? '#1d4a9e' : '#cdc4b2', r: 4 }));
      }
      // the sun, in the clear column on the right
      kids.push(s('circle', { cx: 552, cy: 84, r: 24, fill: '#ffc635', stroke: '#d99a00', 'stroke-width': 3 }));
      kids.push(T(552, 122, `${sun} h of sun`, { z: 14, w: 700, f: '#6b5c88' }));
      // the battery bar
      const fill = Math.min(1, made / demand);
      kids.push(T(26, 152, 'Energy made today', { z: 15, w: 800, a: 'start', f: INK }));
      kids.push(R(26, 164, 548, 40, '#f1ecdf', { w: 2, s: '#d8cdbb', r: 10 }));
      kids.push(R(28, 166, Math.max(4, 544 * fill), 36, enough ? C.g : C.o, { w: 0, r: 8 }));
      kids.push(T(300, 191, `${made} kWh`, { z: 20, w: 800, f: INK }));
      kids.push(T(300, 236, enough ? `The battery fills: ${Math.round((made - demand) * 10) / 10} kWh spare for the night.` : `${Math.round((demand - made) * 10) / 10} kWh short, so the village has a brownout.`, { z: 15, w: 700, f: enough ? '#136134' : '#a02d1e' }));
      return { kids, say: `${panels} panels in ${sun} hours of sun make about ${made} kWh. The village needs ${demand} kWh, so ${enough ? 'the battery fills for the night' : 'the village is short and the lights dim'}.` };
    },
  },
  melamap: {
    subject: 'science',
    about: 'A map of the mela ground: the entrance with its map, food stalls, rides, games, the stage, the lost and found booth, first aid, the police post and the toilets. For reading a map of a place, and knowing where to go if you are lost or hurt.',
    params: {},
    sliders: [['place', 'Which place on the map?', 0, 8, 1, 0]],
    drawnControls: ['place'],
    draw(v) {
      const places = [
        { n: 'Food stalls', note: 'hot food and sweets', icon: 'food' },
        { n: 'Rides', note: 'the giant wheel', icon: 'ride' },
        { n: 'Games', note: 'ring toss and hoopla', icon: 'game' },
        { n: 'Stage', note: 'music and dance', icon: 'stage' },
        { n: 'Lost and found', note: 'volunteers who help', icon: 'lost' },
        { n: 'First aid', note: 'a nurse and stretcher', icon: 'aid' },
        { n: 'Police post', note: 'a police jeep waits', icon: 'police' },
        { n: 'Toilets and water', note: 'drinking water taps', icon: 'water' },
        { n: 'Entrance and map', note: 'a map of the ground', icon: 'map' },
      ];
      const pick = Math.max(0, Math.min(8, v.place | 0));
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'The mela ground', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, 'N is up the page', { z: 14, w: 600, a: 'end', f: '#7a6b99' }));
      places.forEach((p, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        const x = 18 + col * 190, y = 46 + row * 78, on = i === pick;
        const tile = [
          R(x, y, 176, 68, on ? '#fff3d6' : '#ffffff', { w: on ? 4 : 2, s: on ? '#e8b44a' : '#e3dccb', r: 12 }),
          T(x + 88, y + 22, p.n, { z: 15, w: 800, f: INK }),
          T(x + 88, y + 44, p.note, { z: 14, w: 600, f: '#8a7aa8' }),
        ];
        if (on) tile.push(T(x + 88, y + 62, 'here', { z: 14, w: 700, f: '#a05600' }));
        kids.push(s('g', { 'data-choice': `place:${i}`, role: 'button', tabindex: '0', 'aria-label': `${p.n}, ${p.note}`, style: 'cursor:pointer' }, tile));
      });
      const p = places[pick];
      return { kids, say: `${p.n}: ${p.note}. ${pick === 4 ? 'If you lose your family at the mela, go to the lost and found booth or the police post and wait there.' : pick === 5 ? 'First aid helps with cuts, bruises and falls.' : pick === 8 ? 'The map at the entrance shows where everything is, with the ambulance, police jeep and fire engine parked beside it.' : ''}` };
    },
  },
  festivals: {
    subject: 'science',
    about: 'The festivals in the Class 3 table placed on the months they come in: Holi and Ugadi around March, Bihu in April, Onam in August and September, Chhath Puja after the monsoon, and Christmas in December. For festivals, seasons and the year.',
    params: {},
    sliders: [['month', 'Month of the year', 1, 12, 1, 1]],
    draw(v) {
      const m = Math.max(1, Math.min(12, v.month | 0));
      const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const short = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
      const fests = [
        { name: 'Holi', month: 3, when: 'at the end of winter, when spring begins' },
        { name: 'Ugadi', month: 3, when: 'the new year in many parts of the south, in spring' },
        { name: 'Bihu', month: 4, when: 'the spring festival of Assam' },
        { name: 'Onam', month: 8, when: 'the harvest festival of Kerala, in the monsoon months' },
        { name: 'Chhath Puja', month: 10, when: 'after the monsoon, when the rivers are full' },
        { name: 'Christmas', month: 12, when: 'in the cool winter month of December' },
      ];
      const here = fests.filter((f) => f.month === m || (f.name === 'Onam' && m === 9));
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'Festivals through the year', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, names[m - 1], { z: 15, w: 800, a: 'end', f: INK }));
      short.forEach((letter, i) => {
        const on = i + 1 === m, has = fests.some((f) => f.month === i + 1);
        kids.push(R(12 + i * 48, 44, 44, 40, on ? C.hero : '#ffffff', { w: on ? 3 : 1.5, s: on ? C.hero : '#e3dccb', r: 9 }));
        kids.push(T(34 + i * 48, 68, letter, { z: 16, w: 800, f: on ? '#ffffff' : '#7a6b99' }));
        if (has) kids.push(s('circle', { cx: 34 + i * 48, cy: 91, r: 4, fill: on ? '#ffc635' : C.o }));
      });
      kids.push(R(12, 110, 576, 156, '#ffffff', { w: 1.5, s: '#e3dccb', r: 14 }));
      if (!here.length) {
        kids.push(T(300, 170, 'No festival from the book\u2019s table this month', { z: 16, w: 700, f: '#8a7aa8' }));
        kids.push(T(300, 198, 'The year has quieter months too, between the big festivals.', { z: 14, w: 600, f: '#a99fc0' }));
      } else {
        here.slice(0, 2).forEach((f, i) => {
          const y = 142 + i * 62;
          kids.push(T(300, y, f.name, { z: 20, w: 800 }));
          kids.push(T(300, y + 24, f.when, { z: 14, w: 600, f: '#7a6b99' }));
        });
      }
      kids.push(T(300, 282, 'lunar festivals move a little each year, so these are the months to look out for', { z: 14, w: 600, f: '#8a7aa8' }));
      const say = here.length
        ? `${names[m - 1]}: ${here.map((f) => f.name).join(' and ')}${here.length > 1 ? ' are' : ' is'} celebrated. ${here[0].when.charAt(0).toUpperCase() + here[0].when.slice(1)}.`
        : `${names[m - 1]} has no festival from the book\u2019s table: the year has quieter months between the big festivals.`;
      return { kids, say };
    },
  },
  villageroad: {
    subject: 'social',
    about: 'One village fifteen kilometres from a hospital and twenty from a market, with no road, a mud track or a paved road: what the journey, the harvest and the school child\u2019s day become. For local roads, how roads help farmers, ambulances and schools, and why difficult terrain still has few highways.',
    params: {},
    sliders: [['road', 'The road to the village', 0, 2, 1, 0]],
    sliderText: (v, key) => (key === 'road' ? ['no road','a mud track','a paved road'][v.road] : ''),
    draw(v) {
      const road = Math.max(0, Math.min(2, v.road | 0));
      const kinds = [
        { name: 'No road', note: 'a footpath through the fields', hospital: '3 hours', crop: 30, school: '1.5 hours', colour: '#c0392b', pale: '#fde8e4' },
        { name: 'Mud track', note: 'passable on a bullock cart, not after rain', hospital: '1.5 hours', crop: 15, school: '45 minutes', colour: C.o, pale: '#fff0eb' },
        { name: 'Paved road', note: 'a bus and an ambulance can come', hospital: '25 minutes', crop: 5, school: '20 minutes', colour: C.g, pale: '#e6f7f1' },
      ];
      const k = kinds[road];
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'A village 15 km from a hospital', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, k.name, { z: 14, w: 800, a: 'end', f: INK }));
      // the three things a road changes
      const rows = [
        { label: 'An ambulance to the hospital', value: k.hospital, icon: 'hospital' },
        { label: 'The harvest that spoils before market', value: `${k.crop}% lost`, icon: 'crop' },
        { label: 'A child\u2019s walk to school', value: k.school, icon: 'school' },
      ];
      rows.forEach((r, i) => {
        const y = 46 + i * 66;
        kids.push(R(12, y, 576, 58, k.pale, { w: 2, s: k.colour, r: 12 }));
        kids.push(T(30, y + 24, r.label, { z: 15, w: 700, a: 'start', f: INK }));
        kids.push(T(30, y + 45, r.icon === 'crop' ? 'produce has to reach the market fresh' : r.icon === 'school' ? 'the school is in the next village' : 'the nearest hospital', { z: 14, w: 600, a: 'start', f: '#8a7aa8' }));
        kids.push(T(566, y + 32, r.value, { z: 19, w: 800, a: 'end', f: k.colour === '#c0392b' ? '#a02d1e' : INK }));
      });
      kids.push(T(300, 270, k.note, { z: 14, w: 600, f: '#6b5a8a' }));
      const say = road === 0
        ? 'With no road, an ambulance takes about three hours over the fields, and nearly a third of the harvest spoils before it reaches the market.'
        : road === 1
          ? 'A mud track lets a bullock cart through, so the ambulance takes about an hour and a half and the harvest loses less, but the rain can close it.'
          : 'A paved road brings the ambulance in about twenty-five minutes, the harvest reaches the market fresh, and a bus takes the children to school.';
      return { kids, say };
    },
  },
  preserve: {
    subject: 'science',
    about: 'A slice of bread kept four ways: on an open plate, under a layer of oil, sealed in an airtight can, or in a fridge. Microbes need moisture, air and the right warmth, so taking one of those away keeps the food good for longer. For food spoilage, microbes, and preserving food.',
    params: {},
    sliders: [['how', 'How is the bread kept?', 0, 3, 1, 0]],
    sliderText: (v, key) => (key === 'how' ? ['on an open plate','under oil','in an airtight can','in the fridge'][v.how] : ''),
    draw(v) {
      const how = Math.max(0, Math.min(3, v.how | 0));
      const ways = [
        { name: 'Open plate', short: 'Open plate', days: 2, why: 'moisture, air and warmth all reach it', ok: false },
        { name: 'Under a layer of oil', short: 'Under oil', days: 60, why: 'the oil keeps the air out, like a pickle', ok: true },
        { name: 'Airtight can', short: 'Airtight can', days: 365, why: 'no air, so the microbes cannot grow', ok: true },
        { name: 'In the fridge', short: 'In the fridge', days: 7, why: 'the cold slows them down', ok: true },
      ];
      const w = ways[how];
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'A slice of bread, kept four ways', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, w.name, { z: 14, w: 800, a: 'end', f: INK }));
      // four cards, the chosen one lit
      ways.forEach((p, i) => {
        const x = 14 + i * 145, on = i === how;
        kids.push(R(x, 46, 132, 128, on ? '#fff3d6' : '#ffffff', { w: on ? 4 : 2, s: on ? '#e8b44a' : '#e3dccb', r: 12 }));
        kids.push(T(x + 66, 70, p.short, { z: 15, w: 800 }));
        // a tiny drawing: a plate, a jar of oil, a can, a fridge
        const cx = x + 66;
        if (i === 0) { kids.push(R(cx - 34, 96, 68, 6, '#d8cbb6', { w: 2, r: 3 })); kids.push(R(cx - 22, 86, 44, 10, '#c98a54', { w: 2, r: 4 })); }
        if (i === 1) { kids.push(R(cx - 22, 84, 44, 30, '#ffd966', { w: 2, r: 6 })); kids.push(R(cx - 22, 84, 44, 10, '#e8b44a', { w: 2, r: 3 })); }
        if (i === 2) { kids.push(R(cx - 20, 84, 40, 32, '#b9c2cf', { w: 2, s: '#8a97a8', r: 4 })); kids.push(L(cx - 20, 94, cx + 20, 94, '#8a97a8', 2)); }
        if (i === 3) { kids.push(R(cx - 22, 82, 44, 34, '#cfe3f5', { w: 2, s: '#8fb3d9', r: 4 })); kids.push(T(cx, 104, '\u2744', { z: 14, w: 800, f: '#4a7ab5' })); }
        kids.push(T(cx, 138, p.ok ? 'microbes slowed' : 'microbes grow', { z: 14, w: 700, f: p.ok ? '#1d7a45' : '#a02d1e' }));
        kids.push(T(cx, 158, `keeps ${p.days} ${p.days === 1 ? 'day' : 'days'}`, { z: 14, w: 700, f: '#6b5a8a' }));
      });
      // a bar for the days, on a log scale so two days and a year both fit
      const bw = Math.max(6, (Math.log10(w.days + 1) / Math.log10(366)) * 520);
      kids.push(T(24, 200, 'How long the bread stays good', { z: 14, w: 800, a: 'start', f: INK }));
      kids.push(R(24, 212, 548, 30, '#f1ecdf', { w: 2, s: '#d8cdbb', r: 9 }));
      kids.push(R(26, 214, Math.min(544, bw), 26, w.ok ? C.g : C.o, { w: 0, r: 8 }));
      kids.push(T(300, 262, `${w.name}: ${w.why}.`, { z: 14, w: 700 }));
      const say = how === 0
        ? 'On an open plate, moisture, air and warmth all reach the bread, so microbes grow and it spoils in about two days.'
        : how === 1
          ? 'Under a layer of oil there is no air, so the bread keeps for weeks, the way a pickle keeps.'
          : how === 2
            ? 'In an airtight can there is no air at all, so microbes cannot grow and the bread keeps for months.'
            : 'In the fridge the cold slows the microbes down, so the bread keeps about a week, not a year.';
      return { kids, say };
    },
  },
  migration: {
    subject: 'science',
    about: 'The rosy starling\u2019s year: nesting in southern Russia and Mongolia in summer, flying thousands of kilometres to India for the winter, and back again, crossing borders that no bird stops at. For migration, how animals move with the seasons, and why nature has no boundaries.',
    params: {},
    sliders: [['month', 'Month of the year', 1, 12, 1, 1]],
    draw(v) {
      const m = Math.max(1, Math.min(12, v.month | 0));
      const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      // 0 at the breeding grounds, 1 in India; the bird is on the move in October, March and April
      let pos, where, why;
      if (m >= 4 && m <= 9) { pos = 0.08; where = 'in southern Russia and Mongolia'; why = 'it is summer there, with long days and plenty of insects to nest and raise chicks'; }
      else if (m === 10 || m === 3 || m === 11) { pos = 0.5; where = 'on the way, flying thousands of kilometres'; why = m === 10 ? 'it leaves the north as the cold comes' : 'it heads back north as spring returns'; }
      else { pos = 0.94; where = 'in India'; why = 'it is warm here, and the fields and grasslands are full of insects'; }
      const kids = [R(0, 0, W, H, C.cream, { w: 0 }), R(0, 0, W, 34, '#efe7d6', { w: 0 })];
      kids.push(T(14, 23, 'The rosy starling\u2019s year', { z: 15, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(586, 23, names[m - 1], { z: 15, w: 800, a: 'end', f: INK }));
      // the route: a curve from the north (top) to India (bottom)
      const x0 = 300, yTop = 56, yBot = 250;
      kids.push(s('path', { d: `M ${x0 - 70} ${yTop} C ${x0 - 120} 120, ${x0 + 120} 180, ${x0 + 60} ${yBot}`, fill: 'none', stroke: '#b9a8d6', 'stroke-width': 4, 'stroke-dasharray': '8 8' }));
      kids.push(T(x0 - 140, yTop - 6, 'Russia and Mongolia', { z: 14, w: 700, a: 'start', f: '#7a6b99' }));
      kids.push(T(x0 + 120, yBot - 2, 'India', { z: 14, w: 800, a: 'end', f: '#4b2597' }));
      // a bird marker on the route, following the curve from the north to India
      const by = yTop + (yBot - yTop) * pos;
      const px = (x0 - 70) + 130 * pos + Math.sin(pos * Math.PI) * 26;
      kids.push(s('path', { d: `M ${px - 16} ${by} l 10 -7 l 0 6 l 8 -4 l -8 10 l 0 -5 Z`, fill: '#c42b78', stroke: '#8a1c50', 'stroke-width': 1.5 }));
      // the month strip
      const short = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
      short.forEach((letter, i) => {
        const on = i + 1 === m;
        kids.push(R(12 + i * 48, 262, 44, 26, on ? C.hero : '#ffffff', { w: on ? 3 : 1.5, s: on ? C.hero : '#e3dccb', r: 8 }));
        kids.push(T(34 + i * 48, 280, letter, { z: 14, w: 800, f: on ? '#ffffff' : '#7a6b99' }));
      });
      return { kids, say: `In ${names[m - 1]} the rosy starling is ${where}: ${why}. It crosses borders on the way, but no border stops a bird: nature has no boundaries.` };
    },
  },
};

export function slidersOf(id, params) { const w = WIDGETS[id]; return w?.dynamicSliders ? w.dynamicSliders(params || w.params || {}) : w?.sliders || []; }
export const CATALOG = Object.entries(WIDGETS).map(([id, w]) => ({ id, subject: w.subject, about: w.about, params: w.params || null, sliders: w.dynamicSliders ? 'set from the events' : w.sliders.map(([key, label, min, max, step, start]) => ({ key, label, min, max, step, start })) }));
