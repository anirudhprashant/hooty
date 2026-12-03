# hindi-g1 explanation-only files, held back

These 68 files are the text-repair lane's explanation-only rewrites for hindi-g1, written on 2 Dec.
They were never applied. They are held here, outside the directory apply-question-fixes.py scans,
because shipping them as they stand would break the question bar rather than raise it:

- Most are the same template: the answer restated, then "यह इसलिए है क्योंकि" and the same fact again.
  On 12 of them the second half repeats the first in different words (75%, 67%, 60% content overlap),
  so a child still learns no reason.
- hindi-g1-ch4-l2-d3's reason is drawn from a later lesson (माँ ने रानी को स्कूल नहीं जाने दिया) and
  is not in that lesson's body at all.
- hindi-g1-ch7-l2-a2 invents a reason ('घोड़ा एक कदम, दो कदम, तीन कदम चलता है') that the poem does
  not give for the word 'चल'.

They need the repair lane to rewrite the explanation, not to re-append the fact. The critic pass of
4 Dec left them here so a later `apply-question-fixes.py --all` cannot ship them unnoticed.

The two question ids in this folder that the critic judged PASS are ch1-l4-x1 and ch4-l1-d1; their
bulk files were held back for the same circularity reason.
