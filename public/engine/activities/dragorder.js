import { el, shuffle } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { icon } from '../core/icons.js';

// Tap-to-order. Works on a phone with a thumb, no drag library needed.
// Every tap places an item into the answer row; tap again in the row to remove.
// Positions are tracked as indexes into `items`, not by their text, so a list with
// a repeated item (2, 2, 2, 7) can still be placed and checked.
//
// The answer row only exists once something is placed, and a placed row is one quiet
// line with its number, not a second pill the height of the pool chip: six long Hindi
// sentences pushed "check order" 10 px under an 844 phone when both lists were drawn.

export default {
  type: 'dragorder',
  render(activity, ctx) {
    const root = el('div', { class: 'activity activity--order' });
    const pool = el('div', { class: 'order-pool', role: 'group', 'aria-label': t('itemsToArrange') });
    const answerRow = el('div', { class: 'order-answer', role: 'group', 'aria-label': t('yourAnswer'), hidden: true });
    const checkBtn = el('button', { class: 'btn btn--primary', type: 'button' }, [t('checkOrder')]);

    const items = activity.items || [];
    const placed = [];
    // Shuffled once and kept in that order: reshuffling the pool on every tap made the chip
    // a child was reaching for move away from the thumb.
    const poolOrder = shuffle(items.map((_, i) => i));
    let justPlaced = -1;   // index in `placed` that this render just added, so only that row animates
    let finished = false;  // checked once: the rows stop being editable while the feedback is read

    function chipFor(i) {
      const b = el('button', { class: 'order-chip', type: 'button' }, [items[i]]);
      b.addEventListener('click', () => {
        if (finished || ctx.locked) return;
        placed.push(i);
        justPlaced = placed.length - 1;
        render();
      });
      return b;
    }

    function rowFor(idx, i) {
      const text = items[idx];
      const row = el('button', {
        class: `order-entry${i === justPlaced ? ' is-new' : ''}`,
        type: 'button',
        'aria-label': `Position ${i + 1}: ${text}`,
      }, [
        el('span', { class: 'order-num', 'aria-hidden': 'true', text: String(i + 1) }),
        el('span', { class: 'order-entry__text', text }),
        el('span', { class: 'order-entry__undo', 'aria-hidden': 'true' }, [icon('close', { size: 16 })]),
      ]);
      row.addEventListener('click', () => {
        if (finished || ctx.locked) return;
        placed.splice(i, 1);
        justPlaced = -1;
        render();
      });
      return row;
    }

    function renderPool() {
      pool.replaceChildren();
      // The pool keeps the chips still to place; its count is the child's "left to do".
      const rest = poolOrder.filter((i) => !placed.includes(i));
      rest.forEach((i) => pool.append(chipFor(i)));
      pool.hidden = rest.length === 0;
    }

    function renderAnswer() {
      answerRow.replaceChildren();
      answerRow.hidden = placed.length === 0;
      placed.forEach((idx, i) => answerRow.append(rowFor(idx, i)));
    }

    function render() {
      renderPool();
      renderAnswer();
      checkBtn.disabled = placed.length !== items.length;
    }

    checkBtn.addEventListener('click', () => {
      if (ctx.locked) return;
      ctx.submit({ order: placed.slice() });
    });

    render();
    root.append(
      el('p', { class: 'activity__prompt', text: activity.prompt }),
      answerRow,
      pool,
      el('div', { class: 'activity__actions' }, [checkBtn]),
    );

    return {
      root,
      check(response) {
        justPlaced = -1;
        finished = true;
        const given = response.order || [];
        const correct = given.length === items.length && given.every((idx, i) => items[idx] === items[i]);
        checkBtn.disabled = true;
        pool.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        const nodes = answerRow.querySelectorAll('.order-entry');
        nodes.forEach((node, i) => {
          node.disabled = true;
          node.querySelector('.order-entry__undo')?.remove();
          if (items[given[i]] !== items[i]) node.classList.add('order-entry--wrong');
          else node.classList.add('order-entry--correct');
        });
        return correct;
      },
    };
  },
};
