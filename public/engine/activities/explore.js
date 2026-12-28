import { el, stopSpeech } from '../core/dom.js';
import { widgets, loadWidgets } from '../core/widgets.js';
import { evaluate } from '../core/gen.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';

// A simulation to play with: move the sliders, watch what changes, and meet Hooty's challenges one by one. A challenge ticks itself
// when the child gets there, and then says what it means. Nothing is graded and nothing blocks moving on: this is for playing.
export default {
  type: 'explore',
  graded: false,
  render(activity, ctx) {
    const root = el('div', { class: 'activity activity--explore' });
    // The widget file arrives on demand. app.js starts that load when a lesson containing a simulation opens, so this
    // fallback is only seen in the first moments of a cold load.
    const kit = widgets();
    if (!kit) {
      loadWidgets().then(() => ctx.rerender?.()).catch(() => {});
      root.append(el('p', { class: 'explore__say', text: activity.title || t('tryItYourself') }),
        el('div', { class: 'activity__actions' }, [el('button', { class: 'btn btn--primary btn--block', type: 'button', text: t('next'), onclick: () => ctx.submit({}) })]));
      return { root, check() { return true; } };
    }
    const { WIDGETS, W, H, s, slidersOf } = kit;
    const widget = WIDGETS[activity.widget];
    if (!widget) { root.append(el('p', { text: activity.title || '' }), el('div', { class: 'activity__actions' }, [el('button', { class: 'btn btn--primary btn--block', type: 'button', text: t('next'), onclick: () => ctx.submit({}) })])); return { root, check() { return true; } }; }
    const params = { ...(widget.params || {}), ...(activity.params || {}) };
    const sl = slidersOf(activity.widget, params);
    const v = Object.fromEntries(sl.map(([key, , , , , start]) => [key, start]));
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'explore__stage', role: 'img', 'aria-label': activity.title || 'A simulation' });
    // A widget that draws its own read-out on the card (`cardReadout`) still needs its sentence spoken and announced,
    // but printing it under the card duplicated what the picture already says, so it is kept for the screen reader.
    const readout = el('p', { class: `explore__say${widget.cardReadout ? ' explore__say--sr' : ''}`, 'aria-live': 'polite' });
    const tasks = (activity.tasks || []).map((t) => ({ ...t, done: false }));
    const list = el('ol', { class: 'explore__tasks' });
    // On a phone the card is capped at the screen, so on a long card the checklist can outgrow its room even with
    // the drawing at its floor: it then scrolls in its own panel. While more rows are below the edge the panel's
    // foot fades (`.is-cut`), so a half row reads as "scroll" and not as a line cut off mid-sentence.
    const markCut = () => {
      // 4 px of slack: the panel's own foot padding leaves the last row a few px short of scrollTop's maximum, and
      // a fade over a row that is in fact whole reads as a clipped line.
      const more = list.scrollHeight - list.clientHeight - Math.round(list.scrollTop) > 4;
      root.classList.toggle('is-cut', more);
    };
    list.addEventListener('scroll', markCut, { passive: true });
    // The takeaway is the one panel on a finished card: a tick on it says the challenges above are done, so the
    // card does not jump from the last slider straight to a block of text with no completion cue.
    const finished = el('p', { class: 'explore__done', hidden: true }, [icon('check', { size: 18 }), el('span', { text: activity.takeaway || t('wellExplored') })]);
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Which controls the child has actually moved. A slider whose position 0 is a real choice (the first word,
    // the first meaning) must not look chosen before it is touched, or the card pre-judges an answer.
    const touched = new Set();
    const sync = Object.create(null);   // key -> how to move the matching control when the drawing itself is tapped
    // A widget whose slider is a dial (magnification, temperature) can print the number a child reads instead of the
    // raw position, so the read-out under the knob and the drawing never disagree.
    const outText = (key, val) => {
      const t = widget.sliderValue?.(v, key, params);
      if (t != null && t !== '') return String(t);
      // A slider that picks a thing (`sliderText`) has no meaningful number: print the word, so a tray chip reads
      // "the green bin" rather than "2". This is the same rule the row control follows -- never an enum index.
      const word = widget.sliderText?.(v, key, params, touched.has(key));
      return word ? String(word) : String(val);
    };
    // A value that is a word rather than a number needs a smaller type on a chip, or it runs out of the card.
    const paintOut = (node, key, val) => {
      if (!node) return;
      const txt = outText(key, val);
      node.textContent = txt;
      node.classList.toggle('is-word', !/\d/.test(txt));
    };

    const draw = (t = 0) => {
      const out = widget.draw(v, params, still ? 0 : t, sl, touched);
      svg.replaceChildren(...out.kids.filter(Boolean));
      // A drawn thing a child can tap is a control, even when the widget also keeps a slider (the stone
      // key on the numeral tablet). role="img" would hide those buttons from a screen reader, so the
      // stage becomes a group as soon as the drawing carries a choice.
      if (svg.querySelector('[data-choice]')) svg.setAttribute('role', 'group');
      if (readout.textContent !== out.say) readout.textContent = out.say;
      applyHidden();
    };
    // Challenges that belong to different positions of the first slider ("choose what each of four words means") are
    // independent, so the row shown has to be the one the child is on, not always the first in the list: a banner that
    // says "choose what fun means" under a card showing "climb" contradicts the card. A word the pack gave no challenge
    // for gets no row at all, rather than somebody else's row.
    const driver = widget.taskPer || (sl[0] ? sl[0][0] : null);
    const keyed = !!widget.taskPer && !!driver && tasks.some((t) => String(t.when || '').replace(/ /g, '').includes(`${driver}==`));
    const aimAt = (val) => tasks.findIndex((t) => {
      const when = String(t.when || '').replace(/ /g, ''), want = `${driver}==${val}`;
      const at = when.indexOf(want);
      return at >= 0 && !/[0-9.]/.test(when.charAt(at + want.length) || ' ');
    });
    // Which earned row the panel has already been scrolled for, so a later repaint (a driver-slider move)
    // does not yank the panel back after the child has scrolled on to the next challenge themselves.
    let scrolledFor = -1;
    const paintTasks = () => {
      const left = tasks.findIndex((t) => !t.done);
      const aimed = keyed ? aimAt(v[driver]) : -1;
      const cur = keyed ? aimed : left;
      // One challenge is already written in big words above the card: repeating it as a numbered list is noise.
      // Ticked challenges fill a third of a phone with rows that restate the takeaway, and the child has just read
      // each line as it ticked, so a finished card shows the takeaway alone. The rows stay in the DOM, so a
      // screenshot or solve-explore still sees what was done.
      list.hidden = tasks.length <= 1 || (keyed && aimed < 0 && left >= 0);
      list.classList.toggle('is-finished', left < 0 && tasks.length > 1);
      // When every challenge is done the checklist stops being a stack of panels (three green boxes and the takeaway
      // filled 340 px and pushed Next 29 px under the fold): the rows settle into quiet checked lines and the
      // takeaway below becomes the one panel on screen. The rows stay in the DOM, ticked, so the record of what the
      // child did is still there and `solve-explore` can still count `.explore__task.is-done`.
      list.classList.toggle('is-all-done', left < 0);
      // Mid-play on a long card: three green panels under the picture cost 399 px and pushed Next under the fold
      // while the child was still working. The ticked rows stay, as quiet checked lines, and only the line just earned
      // keeps its second sentence -- the earlier ones have been read and are what the column would otherwise be made of.
      const long = left >= 0 && tasks.length >= 3;
      list.classList.toggle('is-long', long);
      // A card with four or more challenges is a journey, not a list: mid-play it keeps the one challenge the child
      // is on and a row of marks for the ones already done. Five ticked rows plus the current one cost 344 px and put
      // Next 248 px under an 844 phone on the money card (six challenges). The rows stay in the DOM (tucked), so
      // `solve-explore` can still count `.explore__task.is-done`.
      const many = left >= 0 && tasks.length >= 4;
      list.classList.toggle('is-many', many);
      const justDone = tasks.reduce((a, t, i) => (t.done ? i : a), -1);
      const marks = many ? [el('li', { class: 'explore__progress', 'aria-hidden': 'true' }, tasks.map((t, i) => el('span',
        { class: `explore__dotmark${t.done ? ' is-done' : i === cur ? ' is-now' : ''}` }, t.done ? [icon('check', { size: 12 })] : [String(i + 1)])))] : [];
      list.replaceChildren(...marks, ...tasks.map((t, i) => (t.done || i === cur ? el('li', { class: `explore__task${t.done ? ' is-done' : ' is-now'}${many && t.done ? ' is-tucked' : ''}` }, [
        el('span', { class: 'explore__mark', 'aria-hidden': 'true' }, t.done ? [icon('check', { size: 18 })] : [String(i + 1)]),
        el('span', {}, [el('span', { class: 'explore__ask', text: t.say }), t.done && t.then && (!long || i === justDone) ? el('span', { class: 'explore__then', text: t.then }) : null]),
      ]) : null)).filter(Boolean));
      finished.hidden = left >= 0;
      // A finished card swaps the checklist for the takeaway, and on a phone the takeaway can then outgrow the
      // card's cap: 123 of 1,199 explore cards measured 17 Dec, worst 139 px over an 844 screen with Next unseen.
      // Where the finished card does not fit, the readout sentence steps aside (kept in the DOM for the screen
      // reader, which still announces it as a control moves) and the takeaway panel sets a step smaller; a
      // card that already fits keeps both.
      root.classList.remove('is-tight');
      if (left < 0 && root.scrollHeight > root.clientHeight + 1) root.classList.add('is-tight');
      // A row that has just ticked can land under the panel's edge; bring the line the child just earned into view.
      // Scrolling the *next* row into view instead did the opposite on a two-challenge card: the panel (87 px,
      // 129 px of rows on science-g8-ch4-l1) scrolled 42 px to show the next challenge whole and sliced the
      // earned sentence in half under the panel's top edge (#565). So the earned row is the one kept whole:
      // if it is already whole, the panel does not move and the foot fade says the next challenge is below;
      // if it is cut, the panel scrolls just enough to set its top inside the edge. Only the panel scrolls,
      // never the page, and only once per earned row. On a many-challenge card the earned rows are tucked
      // away, so there the current row is the one brought into view, as before.
      if (list.scrollHeight > list.clientHeight + 2 && justDone !== scrolledFor) {
        const done = [...list.querySelectorAll('.explore__task.is-done:not(.is-tucked)')];
        const earned = justDone >= 0 ? done[done.length - 1] : null;
        const row = earned || list.querySelector('.explore__task.is-now');
        if (row) {
          if (earned) scrolledFor = justDone;
          const panel = list.getBoundingClientRect(), box = row.getBoundingClientRect();
          if (earned) {
            if (box.top < panel.top + 6 || box.height > panel.height - 6) list.scrollTop += box.top - panel.top - 6;
            else if (box.bottom > panel.bottom) list.scrollTop += box.bottom - panel.bottom;
          } else if (box.bottom > panel.bottom) {
            list.scrollTop += Math.min(box.bottom - panel.bottom + 10, box.top - panel.top - 6);
          } else if (box.top < panel.top + 6) {
            list.scrollTop += box.top - panel.top - 6;
          }
        }
      }
      requestAnimationFrame(markCut);
    };
    // A widget can say which controls belong to the current position of another one ("the meaning choice belongs to
    // the word you are on"): moving the word then starts from a clean choice instead of judging the old one against
    // the new word.
    const resetSiblings = () => {
      for (const k of widget.resets || []) {
        if (!sync[k]) continue;
        touched.delete(k);
        v[k] = Number(sync[k].input.min);
        sync[k].input.value = String(v[k]);
        sync[k].fill(); sync[k].paintName(); sync[k].paintOut?.();
      }
    };
    const check = () => {
      const cur = tasks.find((t) => !t.done);
      if (!cur) return;
      let hit = false;
      try { hit = evaluate(cur.when, v) !== 0; } catch { hit = false; }
      if (hit) { cur.done = true; ctx.sfx?.(tasks.every((t) => t.done) ? 'halfway' : 'pair'); paintTasks(); check(); }   // one move can finish the next challenge too
    };
    // A widget can draw a control instead of asking for a slider (tiles a child taps, a page-turner for the sentences
    // in a pack). Its range input stays in the page as the state holder but hidden, so the child meets only the drawn
    // thing while the QA walker can still drive a task by setting a value on it.
    const drawn = new Set(widget.drawnControls || []);
    // A card with three or four numbers to set read as a settings panel when its sliders were stacked, and four
    // rows of them pushed the Next button off a phone screen. A widget opts into `steppers: true` and every
    // number becomes a chip in a small tray: the value in the middle, a minus and a plus either side, held down
    // to run. The range input still lives in the chip (hidden) so a task can be solved by setting a value on it,
    // the same way a drawn control works, and the tray is what the child actually touches.
    const steppers = !!widget.steppers;
    if (steppers) root.classList.add('is-steppers');
    // A card whose parts are buttons is not one picture: role="img" would hide everything inside it from a screen
    // reader, so the stage becomes a group of labelled controls instead.
    if (drawn.size) { svg.setAttribute('role', 'group'); }
    const pagers = [];
    // A stepper widget can still mean a *choice* by one of its controls: the price on the money card is one of
    // eight prices, not a number to dial up with a minus and a plus, so it is turned like a page and the card
    // prints the price. The range stays in the page (hidden) as its state, the same way a drawn control does.
    const paged = [];
    // The ranges of drawn controls stay in the page (hidden) as their state: the QA walker solves a task by setting
    // a value on them, and the screen reader meets the drawn buttons instead.
    const ghosts = el('div', { hidden: true, 'aria-hidden': 'true' });
    // One way in for every kind of choice: a tap on the drawing, a page turn, or the range itself.
    const choose = (key, val) => {
      const st = sync[key];
      if (!st || !Number.isFinite(val)) return;
      const now = Math.max(st.min, Math.min(st.max, val));
      touched.add(key);
      v[key] = now;
      if (key === driver) { resetSiblings(); paintTasks(); }
      if (st.input) st.input.value = String(now);
      if (st.out) paintOut(st.out, key, now);
      st.fill(); st.paintName();
      for (const paint of pagers) paint();
      draw(performance.now() / 1000); check();
    };
    const chevron = (left) => s('svg', { viewBox: '0 0 24 24', width: '22', height: '22', 'aria-hidden': 'true', focusable: 'false', class: 'explore__chev' },
      [s('path', { d: left ? 'M 15.5 4 L 7.5 12 L 15.5 20' : 'M 8.5 4 L 16.5 12 L 8.5 20', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]);
    // A page-turner for a slider that moves between things a child reads (sentences, words). Dragging a slider to
    // pick the second of four sentences is a form field; two big arrows and a row of dots is how a child turns a page.
    const pager = (key, label, min, max, step) => {
      const lo = Number(min), hi = Number(max), inc = Math.max(1, Number(step) || 1);
      const stops = Math.round((hi - lo) / inc) + 1;
      const dots = el('span', { class: 'explore__dots', 'aria-hidden': 'true' });
      const before = el('button', { class: 'explore__step', type: 'button', 'aria-label': `${label}: previous`, onclick: () => choose(key, v[key] - inc) }, [chevron(true)]);
      const after = el('button', { class: 'explore__step', type: 'button', 'aria-label': `${label}: next`, onclick: () => choose(key, v[key] + inc) }, [chevron(false)]);
      const paint = () => {
        const at = Math.round((v[key] - lo) / inc);
        dots.replaceChildren(...Array.from({ length: stops }, (_, i) => el('span', { class: `explore__dot${i === at ? ' is-on' : ''}` })));
        before.disabled = at <= 0; after.disabled = at >= stops - 1;
      };
      paint(); pagers.push(paint);
      return el('div', { class: 'explore__pager', role: 'group', 'aria-label': label }, [before, dots, after]);
    };
    const controls = sl.filter(([, , min, max]) => Number(max) > Number(min)).map(([key, label, min, max, step]) => {
      const own = drawn.has(key);
      // A small set of positions is a choice, not a measurement: the number means nothing to a child and the
      // old "label 0" row read like a form field. Only show the value when the range is wide enough to matter.
      const showVal = (Number(max) - Number(min)) > 6;
      // A number badge when the range is wide. When the slider picks a thing instead, the badge carries the word
      // ("frog", "the green bin") and sits beside the label: the same information on the label row instead of a
      // line of its own under the track, which is what a card full of choices used to pay for in height.
      const worded = !own && !showVal && !!widget.sliderText;
      const out = !own && (showVal || worded)
        ? el('output', { class: `explore__val${worded ? ' explore__val--word' : ''}`, text: worded ? (widget.sliderText(v, key, params, touched.has(key)) || '') : outText(key, v[key]) })
        : null;
      const input = el('input', { class: 'range explore__range', type: 'range', min: String(min), max: String(max), step: String(step), value: String(v[key]), 'aria-label': label, ...(own ? { hidden: true, tabindex: '-1' } : {}) });
      const fill = () => {
        const lo = Number(min), hi = Number(max), now = Number(input.value);
        const pct = hi > lo ? Math.round(((now - lo) / (hi - lo)) * 100) : 0;
        input.style.setProperty('--fill', `${pct}%`);
      };
      fill();
      // A slider whose positions are sentences or choices has to say which one is chosen: a bare
      // "Which sentence?" with an empty track tells a child nothing.
      // The line under the track is for a choice whose badge has no room for a word. A slider that prints a
      // number in its badge already says what it is set to, and a second line repeating it is a wasted row a
      // phone cannot spare.
      const name = !own && widget.sliderText && !worded && !showVal ? el('span', { class: 'explore__pick' }) : null;
      const paintName = () => { if (name) name.textContent = widget.sliderText(v, key, params, touched.has(key)) || ''; };
      paintName();
      sync[key] = { input, out, fill, paintName, min: Number(min), max: Number(max) };
      // The range stays the state holder even when the card is the control, so a value set on it (by a keyboard,
      // or by the QA walker solving a task) still moves the drawing.
      input.addEventListener('input', () => choose(key, Number(input.value)));
      if (own) { ghosts.append(input); return widget.pagedControl === key ? pager(key, label, min, max, step) : null; }
      if (widget.pagedControl === key) {
        input.hidden = true; input.tabIndex = -1;   // the page-turner is the control; the range is only its state
        ghosts.append(input);
        sync[key] = { input, out: null, fill() {}, paintName() {}, min: Number(min), max: Number(max) };
        paged.push(pager(key, label, min, max, step));
        return null;
      }
      if (steppers) {
        const lo2 = Number(min), hi2 = Number(max), inc2 = Math.max(1, Number(step) || 1), toggle = hi2 - lo2 <= 1;
        input.hidden = true; input.tabIndex = -1;   // the chip is the control; the range is only its state
        const valEl = el('output', { class: 'explore__chip-val' }); paintOut(valEl, key, v[key]);
        const stepBy = (n) => choose(key, v[key] + n * inc2);
        // A big round button, and a hold that keeps stepping, so a jump of 20 or a start of 52 is a press and a
        // pause rather than twenty taps. A tap steps once; a hold repeats and does not also fire the tap.
        // A field that counts in hundreds (the ones place of a big number is 0-999) cannot be crossed a step at a
        // time: 678 held at one a tick was over a minute. The hold therefore accelerates — one a tick, then five,
        // then twenty-five, then a hundred — while a tap still steps exactly one, so a child can land near a value
        // quickly and then nudge it precisely.
        const nudge = (n) => {
          const b = el('button', { class: 'explore__nudge', type: 'button', 'aria-label': `${label}: ${n < 0 ? 'less' : 'more'}`, text: n < 0 ? '−' : '+' });
          let hold = null, rep = null, ran = false, at = 0;
          const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = null; };
          const tick = () => {
            const held = performance.now() - at;
            stepBy(n * (held > 2400 ? 100 : held > 1500 ? 25 : held > 800 ? 5 : 1));
          };
          b.addEventListener('pointerdown', (ev) => {
            if (ev.button) return;
            ran = false;
            hold = setTimeout(() => { ran = true; at = performance.now(); rep = setInterval(tick, 90); }, 420);
          });
          for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
          b.addEventListener('click', () => { stop(); if (ran) { ran = false; return; } stepBy(n); });
          return b;
        };
        const flipIcon = el('span', { class: 'explore__flip-icon', 'aria-hidden': 'true', text: v[key] === hi2 ? '←' : '→' });
        const flip = el('button', { class: `explore__flip${v[key] === hi2 ? ' is-back' : ''}`, type: 'button', 'aria-label': `${label}: change it` },
          [flipIcon, valEl]);
        flip.addEventListener('click', () => choose(key, v[key] === lo2 ? hi2 : lo2));
        sync[key] = { input, out: valEl, fill() {}, paintName() { if (!toggle) return; const back = Number(input.value) === hi2; flip.classList.toggle('is-back', back); flipIcon.textContent = back ? '←' : '→'; }, paintOut() { paintOut(valEl, key, v[key]); }, min: lo2, max: hi2 };
        input.addEventListener('input', () => choose(key, Number(input.value)));
        const chip = el('div', { class: 'explore__chip' }, [
          el('span', { class: 'explore__chip-label', text: label }),
          toggle ? flip : el('div', { class: 'explore__chip-row' }, [nudge(-1), valEl, nudge(1)]),
          input,
        ]);
        chip.dataset.controlKey = key;
        return chip;
      }
      const lab = el('label', { class: 'explore__control' }, [el('span', { class: 'explore__label' }, [label, out]), input, name]);
      lab.dataset.controlKey = key;
      return lab;
    }).filter(Boolean);
    // The chips sit in one tray so they read as a panel of dials rather than four separate fields.
    const controlBlock = steppers && controls.length ? el('div', { class: 'explore__tray' }, controls) : null;
    // A till of six kinds of money is a row of compartments wide enough to read, not two tall columns: a widget
    // asks for three across with `chipCols` and the chips lose their padding, not their 40-unit buttons.
    if (controlBlock && widget.chipCols === 3) controlBlock.classList.add('is-3col');
    // A control that does nothing for the values on screen is a dead control, so a widget can name
    // the ones to keep off the tray while another control selects a mode (a height on a sphere).
    // The range stays in the page inside its hidden chip, so a challenge can still set the value.
    const applyHidden = () => {
      if (!widget.hiddenControls) return;
      const hide = new Set(widget.hiddenControls(v) || []);
      let shown = 0;
      for (const node of controls) {
        const key = node.dataset?.controlKey;
        if (!key) continue;
        node.hidden = hide.has(key);
        if (!node.hidden) shown += 1;
      }
      controlBlock?.classList.toggle('is-solo', shown === 1);
    };
    const pagedBlock = paged.length ? el('div', { class: 'explore__turned' }, paged) : null;
    // A widget can draw its own choices as tappable things (a meaning card, a word tile): the drawn object is the
    // control, and the slider that shares its key follows along, so both ways of choosing stay in step.
    svg.addEventListener('click', (ev) => {
      const hit = ev.target?.closest?.('[data-choice]');
      if (!hit) return;
      const raw = String(hit.getAttribute('data-choice') || '');
      const cut = raw.indexOf(':');
      if (cut < 0) return;
      choose(raw.slice(0, cut), Number(raw.slice(cut + 1)));
    });
    // When the card is the only control, it has to answer the keyboard too: Enter or Space on a drawn tile.
    svg.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
      const hit = ev.target?.closest?.('[data-choice]');
      if (!hit) return;
      ev.preventDefault();
      hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    draw(); paintTasks();
    if (widget.animated && !still) {
      const tick = (ms) => { if (!root.isConnected && ms > 2000 && root.dataset.seen) return; if (root.isConnected) { root.dataset.seen = '1'; draw(ms / 1000); } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    const next = el('button', { class: 'btn btn--primary btn--block', type: 'button', text: t('next'), onclick: () => { stopSpeech(); ctx.submit({ read: true }); } });
    const nodes = [el('p', { class: 'worked__kicker', text: t('tryItYourself') }), el('h2', { class: 'concept-card__title', text: activity.title || '' }), ghosts, svg, readout, ...(pagedBlock ? [pagedBlock] : []), ...(controlBlock ? [controlBlock] : controls), list, finished, el('div', { class: 'activity__actions' }, [next])];
    root.append(...nodes);
    return { root, check() { return true; } };
  },
};
