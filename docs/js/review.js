/* صفحة رأي العميل: النجوم، التحقق، والإرسال. السيرفر هو اللي بيقرر — الشكر بيظهر
   بس لما الرأي يتسجل فعلًا. */
(function () {
  var form = document.getElementById('rv-form');
  if (!form) return;
  var main = document.getElementById('rv-main');
  var done = document.getElementById('rv-done');
  var errBox = document.getElementById('rv-error');
  var errMsg = document.getElementById('rv-error-msg');
  var sendBtn = document.getElementById('rv-send');
  var stars = [].slice.call(document.querySelectorAll('.rv-star'));
  var rating = 0;
  var sending = false;

  function paint(n) {
    stars.forEach(function (s, i) { s.classList.toggle('on', i < n); });
  }
  stars.forEach(function (s) {
    s.addEventListener('click', function () {
      rating = Number(s.getAttribute('data-v')) || 0;
      paint(rating);
    });
  });
  paint(0);

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function showErr(m) { errMsg.textContent = m; errBox.hidden = false; try { errBox.focus({ preventScroll: true }); } catch (e) {} }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    errBox.hidden = true;
    if (!rating) return showErr('اختار تقييمك بالنجوم الأول.');
    if (val('rv-name').length < 2) return showErr('اكتب اسمك.');
    if (val('rv-text').length < 10) return showErr('اكتب رأيك في سطرين على الأقل.');

    sending = true;
    sendBtn.disabled = true;
    var label = sendBtn.textContent;
    sendBtn.textContent = 'بيتبعت…';
    var ts = '';
    try { ts = (window.DRAZ_TS && window.DRAZ_TS.token()) || ''; } catch (err) {}

    fetch('/api/review', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: val('rv-name'), business: val('rv-business'), city: val('rv-city'),
        text: val('rv-text'), rating: rating, ts: ts, draz_hp: val('rv-hp'),
      }),
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, body: j || {} }; });
    }).then(function (res) {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      if (res.status !== 200 || !res.body.ok) {
        showErr(res.body.error || 'مقدرناش نسجل رأيك دلوقتي. جرّب تاني بعد شوية.');
        return;
      }
      main.hidden = true;
      done.hidden = false;
      try { window.scrollTo(0, 0); } catch (err) {}
    }).catch(function () {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      showErr('النت قطع في النص. جرّب تاني.');
    });
  });
})();
