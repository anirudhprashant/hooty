import { el, stopSpeech } from '../core/dom.js';
import { bookWord } from '../core/bookwords.js';

// A written answer, the way school papers ask for one. The child answers in their own words, then sees a good answer and the
// points a marker looks for, and ticks the ones they covered. Hooty does not pretend a computer can mark it; checking your
// own answer against the points is itself strong practice. Nothing typed here is stored or sent anywhere.
export default {
  type: 'explain',
  graded: false,
  render(activity, ctx) {
    const w = (t) => bookWord(ctx.bookLang, t);
    const root = el('div', { class: 'activity activity--explain' });
    const box = activity.spoken ? null : el('textarea', { class: 'text-input explain__box', rows: '5', maxlength: '1500', 'aria-label': w('Write your answer'), placeholder: w('Write your answer') });
    const reveal = el('div', { class: 'explain__reveal', hidden: true }, [
      el('h4', { class: 'explain__head', text: w('A good answer') }),
      el('p', { class: 'explain__answer', text: activity.answer }),
      el('h4', { class: 'explain__head', text: w('Did you say these?') }),
      el('ul', { class: 'explain__points' }, (activity.points || []).map((p) => el('li', {}, [
        el('label', {}, [el('input', { type: 'checkbox' }), el('span', { text: p })]),
      ]))),
    ]);
    const next = el('button', { class: 'btn btn--primary btn--block', type: 'button', text: w('Show a good answer') });
    let shown = false;
    // A checkpoint asks the child to produce the answer first. Without this gate the only visible button is the
    // reveal, so tapping it is the path of least resistance and the checkpoint checks nothing. Exam answers keep
    // the old behaviour: there the child is comparing, not being caught skimming.
    if (box && (activity.tags || []).includes('checkpoint')) {
      next.disabled = true;
      if (activity.hint) {
        const note = el('p', { class: 'explain__hint', text: activity.hint });
        root.appendChild(note);
        box.addEventListener('input', () => { const short = box.value.trim().length < 8; next.disabled = short; note.hidden = !short; });
      } else {
        box.addEventListener('input', () => { next.disabled = box.value.trim().length < 8; });
      }
    }
    next.addEventListener('click', () => {
      stopSpeech();
      if (!shown) {
        shown = true;
        reveal.hidden = false;
        if (box) box.readOnly = true;
        next.textContent = w('Next');
        ctx.markWords?.(reveal);
        // A good answer plus its ticks is taller than a phone, so the answer used to push Next off the screen and
        // the reveal scrolled under the lesson bar. The bar is pinned to the bottom while this card is open (css),
        // and the answer is put just below the lesson bar, so the child reads it from the first line with the way
        // forward already in reach. Measured after the panel has laid out, or the reveal's height is still zero.
        root.classList.add('is-revealed');
        requestAnimationFrame(() => {
          // A long good answer now reads in its own panel on a phone, so the question above it stays on screen. The
          // fade marks that there are more points below only while that is true; on a wide screen the panel is not
          // a scroller at all and the class never lands.
          root.classList.toggle('is-cut', reveal.scrollHeight > reveal.clientHeight + 2);
          // On a phone the card is one screen and the answer reads in its own panel under the question, so there is
          // nothing to scroll to: moving the page here would only slide the question up under the lesson bar.
          if (window.matchMedia?.('(max-width: 699px)')?.matches) return;
          const head = document.querySelector('.lesson__bar');
          const under = head ? head.getBoundingClientRect().bottom : 0;
          const delta = reveal.getBoundingClientRect().top - (under + 10);
          if (Math.abs(delta) < 3) return;
          const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
          window.scrollBy({ top: delta, behavior: still ? 'auto' : 'smooth' });
        });
      } else ctx.submit({ read: true });
    });
    root.append(...[
      el('p', { class: 'worked__kicker', text: activity.kicker || w('Answer in your own words') }),
      el('p', { class: 'activity__prompt', text: activity.prompt }),
      box, reveal,
      el('div', { class: 'activity__actions' }, [next]),
    ].filter(Boolean));
    return { root, check() { return true; } };
  },
};
