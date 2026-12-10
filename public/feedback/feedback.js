// The feedback page's one script. External because the site's CSP allows only 'self' scripts.
//
// It posts to /api/feedback, a Worker on this same hostname (see ~/agent-workspace/hooty-feedback/worker.js),
// so the page makes no third-party request at all.
(function () {
  'use strict';

  var S = {
    en: {
      back: 'Back to Hooty',
      title: 'Tell us what you think',
      lede: 'It is anonymous. No name, no account, and no tracking. We only want to know how to make Hooty better for children.',
      rating: 'How is Hooty for you?',
      ratingHint: 'Optional. One tap is enough.',
      role: 'Who are you?',
      roleHint: 'Optional. It only tells us whose words these are.',
      roles: { child: 'A child', parent: 'A parent', teacher: 'A teacher', other: 'Someone else' },
      message: 'What should we know?',
      messagePlaceholder: 'A book that helped, a question that confused you, something that felt wrong, anything at all.',
      messageHint: 'This is the part we read. Write in English, हिन्दी or ಕನ್ನಡ.',
      contact: 'Want a reply?',
      optional: 'Optional',
      contactPlaceholder: 'An email or a phone number, only if you want an answer',
      contactHint: 'This is the only thing that could ever identify you. Leave it empty to stay fully anonymous.',
      send: 'Send it',
      sending: 'Sending…',
      note: 'What we keep: your words, the page you came from, the language and the country. No IP address, no name, no device fingerprint. 20 messages a day per person, so one person cannot fill the box.',
      thanksTitle: 'Thank you.',
      thanksBody: 'Nobody knows it was you. If you left a way to reach you, a person will read it and reply.',
      short: 'A few more words, please.',
      slow: 'That is a lot of messages for one day. Please try again tomorrow.',
      failed: 'That did not go through. Please try again in a moment.',
      count: '{n} people have written in so far.',
      countOne: '1 person has written in so far.'
    },
    hi: {
      back: 'हूटी पर वापस',
      title: 'आप क्या सोचते हैं, बताइए',
      lede: 'यह गुमनाम है। न नाम, न खाता, न कोई निगरानी। हम बस यह जानना चाहते हैं कि बच्चों के लिए हूटी को और अच्छा कैसे बनाया जाए।',
      rating: 'हूटी आपको कैसा लगता है?',
      ratingHint: 'चाहें तो बताइए। एक टैप काफ़ी है।',
      role: 'आप कौन हैं?',
      roleHint: 'चाहें तो बताइए। इससे बस पता चलता है कि ये शब्द किसके हैं।',
      roles: { child: 'बच्चा', parent: 'माता-पिता', teacher: 'शिक्षक', other: 'कोई और' },
      message: 'हमें क्या जानना चाहिए?',
      messagePlaceholder: 'कोई किताब जिसने मदद की, कोई सवाल जो समझ नहीं आया, कुछ जो गलत लगा, कुछ भी।',
      messageHint: 'यही हिस्सा हम पढ़ते हैं। अंग्रेज़ी, हिन्दी या ಕನ್ನಡ में लिखिए।',
      contact: 'जवाब चाहिए?',
      optional: 'चाहें तो',
      contactPlaceholder: 'ईमेल या फ़ोन नंबर, सिर्फ़ तब जब जवाब चाहिए',
      contactHint: 'सिर्फ़ यही चीज़ आपकी पहचान बता सकती है। पूरी तरह गुमनाम रहना है तो इसे खाली छोड़ दीजिए।',
      send: 'भेजिए',
      sending: 'भेज रहे हैं…',
      note: 'हम क्या रखते हैं: आपके शब्द, आप किस पेज से आए, भाषा और देश। कोई IP पता नहीं, कोई नाम नहीं, कोई डिवाइस पहचान नहीं। एक व्यक्ति एक दिन में 20 संदेश तक, ताकि कोई डिब्बा न भर दे।',
      thanksTitle: 'धन्यवाद।',
      thanksBody: 'किसी को पता नहीं चलेगा कि यह आपने भेजा। अगर आपने संपर्क छोड़ा है, तो कोई व्यक्ति इसे पढ़कर जवाब देगा।',
      short: 'थोड़ा और लिखिए।',
      slow: 'एक दिन में बहुत संदेश हो गए। कल फिर कोशिश कीजिए।',
      failed: 'यह नहीं गया। थोड़ी देर में फिर कोशिश कीजिए।',
      count: 'अब तक {n} लोग लिख चुके हैं।',
      countOne: 'अब तक 1 व्यक्ति ने लिखा है।'
    },
    kn: {
      back: 'ಹೂಟಿಗೆ ಹಿಂತಿರುಗಿ',
      title: 'ನಿಮಗೆ ಹೇಗನಿಸುತ್ತದೆ, ಹೇಳಿ',
      lede: 'ಇದು ಅನಾಮಧೇಯ. ಹೆಸರಿಲ್ಲ, ಖಾತೆಯಿಲ್ಲ, ಯಾವುದೇ ಟ್ರ್ಯಾಕಿಂಗ್ ಇಲ್ಲ. ಮಕ್ಕಳಿಗೆ ಹೂಟಿ ಇನ್ನೂ ಒಳ್ಳೆಯದಾಗಲು ಏನು ಬೇಕು ಎಂದಷ್ಟೇ ನಾವು ತಿಳಿಯಬಯಸುತ್ತೇವೆ.',
      rating: 'ಹೂಟಿ ನಿಮಗೆ ಹೇಗಿದೆ?',
      ratingHint: 'ಬೇಕಿದ್ದರೆ ಮಾತ್ರ. ಒಂದು ಒತ್ತು ಸಾಕು.',
      role: 'ನೀವು ಯಾರು?',
      roleHint: 'ಬೇಕಿದ್ದರೆ ಮಾತ್ರ. ಈ ಮಾತುಗಳು ಯಾರದ್ದು ಎಂದಷ್ಟೇ ತಿಳಿಯುತ್ತದೆ.',
      roles: { child: 'ಮಗು', parent: 'ಪೋಷಕ', teacher: 'ಶಿಕ್ಷಕ', other: 'ಬೇರೆ ಯಾರೋ' },
      message: 'ನಾವು ಏನು ತಿಳಿಯಬೇಕು?',
      messagePlaceholder: 'ಸಹಾಯ ಮಾಡಿದ ಪುಸ್ತಕ, ಅರ್ಥವಾಗದ ಪ್ರಶ್ನೆ, ತಪ್ಪೆನಿಸಿದ ಯಾವುದೋ, ಏನಾದರೂ ಬರೆಯಿರಿ.',
      messageHint: 'ಇದನ್ನೇ ನಾವು ಓದುತ್ತೇವೆ. ಇಂಗ್ಲಿಷ್, हिन्दी ಅಥವಾ ಕನ್ನಡದಲ್ಲಿ ಬರೆಯಿರಿ.',
      contact: 'ಉತ್ತರ ಬೇಕೆ?',
      optional: 'ಬೇಕಿದ್ದರೆ',
      contactPlaceholder: 'ಇಮೇಲ್ ಅಥವಾ ಫೋನ್ ಸಂಖ್ಯೆ, ಉತ್ತರ ಬೇಕಿದ್ದರೆ ಮಾತ್ರ',
      contactHint: 'ನಿಮ್ಮನ್ನು ಗುರುತಿಸಬಹುದಾದ ಏಕೈಕ ವಿಷಯ ಇದೇ. ಸಂಪೂರ್ಣ ಅನಾಮಧೇಯವಾಗಿರಲು ಇದನ್ನು ಖಾಲಿ ಬಿಡಿ.',
      send: 'ಕಳುಹಿಸಿ',
      sending: 'ಕಳುಹಿಸುತ್ತಿದೆ…',
      note: 'ನಾವು ಇಟ್ಟುಕೊಳ್ಳುವುದು: ನಿಮ್ಮ ಮಾತುಗಳು, ನೀವು ಬಂದ ಪುಟ, ಭಾಷೆ ಮತ್ತು ದೇಶ. IP ವಿಳಾಸವಿಲ್ಲ, ಹೆಸರಿಲ್ಲ, ಸಾಧನದ ಗುರುತಿಲ್ಲ. ಒಬ್ಬರಿಗೆ ದಿನಕ್ಕೆ 20 ಸಂದೇಶಗಳಷ್ಟೇ.',
      thanksTitle: 'ಧನ್ಯವಾದ.',
      thanksBody: 'ಇದನ್ನು ನೀವು ಕಳುಹಿಸಿದ್ದೀರಿ ಎಂದು ಯಾರಿಗೂ ತಿಳಿಯದು. ನೀವು ಸಂಪರ್ಕ ಬಿಟ್ಟಿದ್ದರೆ, ಒಬ್ಬ ವ್ಯಕ್ತಿ ಓದಿ ಉತ್ತರಿಸುತ್ತಾರೆ.',
      short: 'ಸ್ವಲ್ಪ ಹೆಚ್ಚು ಬರೆಯಿರಿ.',
      slow: 'ಒಂದು ದಿನಕ್ಕೆ ತುಂಬಾ ಸಂದೇಶಗಳು. ನಾಳೆ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      failed: 'ಇದು ಹೋಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ.',
      count: 'ಇಲ್ಲಿಯವರೆಗೆ {n} ಜನ ಬರೆದಿದ್ದಾರೆ.',
      countOne: 'ಇಲ್ಲಿಯವರೆಗೆ 1 ವ್ಯಕ್ತಿ ಬರೆದಿದ್ದಾರೆ.'
    }
  };

  var lang = 'en';
  try {
    var saved = localStorage.getItem('feedback.lang');
    if (saved && S[saved]) lang = saved;
  } catch (e) { /* private mode: keep English */ }
  if (lang === 'en') {
    var nav = (navigator.language || 'en').slice(0, 2);
    if (nav === 'hi' || nav === 'kn') lang = nav;
  }

  var $ = function (id) { return document.getElementById(id); };
  var state = { rating: null, role: null };

  function copy() { return S[lang]; }

  function paint() {
    var t = copy();
    document.documentElement.lang = lang;
    $('back').textContent = t.back;
    $('title').textContent = t.title;
    $('lede').textContent = t.lede;
    $('rating-label').textContent = t.rating;
    $('rating-hint').textContent = t.ratingHint;
    $('role-label').textContent = t.role;
    $('role-hint').textContent = t.roleHint;
    $('message-label').textContent = t.message;
    $('message').placeholder = t.messagePlaceholder;
    $('message-hint').textContent = t.messageHint;
    $('contact-label').childNodes[0].nodeValue = t.contact + ' ';
    $('contact-label').querySelector('.hint').textContent = t.optional;
    $('contact').placeholder = t.contactPlaceholder;
    $('contact-hint').textContent = t.contactHint;
    $('send').textContent = t.send;
    $('note').textContent = t.note;
    $('thanks-title').textContent = t.thanksTitle;
    $('thanks-body').textContent = t.thanksBody;
    var chips = $('roles').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i += 1) {
      chips[i].textContent = t.roles[chips[i].getAttribute('data-value')] || chips[i].textContent;
    }
    var buttons = document.querySelectorAll('.langs button');
    for (var j = 0; j < buttons.length; j += 1) {
      buttons[j].setAttribute('aria-pressed', String(buttons[j].getAttribute('data-lang') === lang));
    }
    document.title = t.title + ' · Hooty';
    renderCount();
  }

  var total = null;
  function renderCount() {
    if (total === null) return;
    var t = copy();
    $('count').textContent = total === 1 ? t.countOne : t.count.replace('{n}', total);
  }

  function pick(group, value) {
    var nodes = $(group).querySelectorAll('button');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].setAttribute('aria-pressed', String(nodes[i].getAttribute('data-value') === String(value)));
    }
  }

  $('faces').addEventListener('click', function (event) {
    var button = event.target.closest('.face');
    if (!button) return;
    var value = Number(button.getAttribute('data-value'));
    state.rating = state.rating === value ? null : value;
    pick('faces', state.rating);
  });

  $('roles').addEventListener('click', function (event) {
    var button = event.target.closest('.chip');
    if (!button) return;
    var value = button.getAttribute('data-value');
    state.role = state.role === value ? null : value;
    pick('roles', state.role);
  });

  $('message').addEventListener('input', function () {
    $('counter').textContent = this.value.length + ' / 2000';
  });

  document.querySelector('.langs').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-lang]');
    if (!button) return;
    lang = button.getAttribute('data-lang');
    try { localStorage.setItem('feedback.lang', lang); } catch (e) { /* ignore */ }
    paint();
  });

  function whereFrom() {
    try {
      var ref = document.referrer ? new URL(document.referrer) : null;
      if (ref && ref.hostname === location.hostname) return ref.pathname + ref.search;
      return ref ? ref.hostname : '';
    } catch (e) { return ''; }
  }

  $('form').addEventListener('submit', function (event) {
    event.preventDefault();
    var t = copy();
    var message = $('message').value.trim();
    var err = $('err');
    err.className = 'err';
    if (message.length < 4) {
      err.textContent = t.short;
      err.className = 'err on';
      $('message').focus();
      return;
    }
    var send = $('send');
    var label = send.textContent;
    send.disabled = true;
    send.textContent = t.sending;
    fetch('/api/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        rating: state.rating,
        role: state.role,
        message: message,
        contact: $('contact').value.trim(),
        page: whereFrom(),
        lang: lang,
        website: $('website').value
      })
    }).then(function (response) {
      return response.json().catch(function () { return { ok: false }; }).then(function (body) {
        return { status: response.status, body: body };
      });
    }).then(function (result) {
      if (result.body && result.body.ok) {
        $('form').style.display = 'none';
        $('thanks').className = 'card thanks on';
        if (total !== null) { total += 1; renderCount(); }
        return;
      }
      err.textContent = result.status === 429 ? t.slow : (result.status === 400 ? t.short : t.failed);
      err.className = 'err on';
    }).catch(function () {
      err.textContent = t.failed;
      err.className = 'err on';
    }).then(function () {
      send.disabled = false;
      send.textContent = label;
    });
  });

  paint();
  fetch('/api/feedback/count', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(function (body) { if (body && body.ok) { total = body.count; renderCount(); } })
    .catch(function () { /* the count is decoration; the form still works */ });
})();
