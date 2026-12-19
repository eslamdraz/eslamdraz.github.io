/* صفحة رأي العميل — خطوتين:
   ١) تأكيد الأوردر (رقم الأوردر + الموبايل) → توكن من السيرفر.
   ٢) اختيار الصنف + النجوم + الرأي، والإرسال بالتوكن.
   السيرفر هو اللي بيقرر: مفيش رأي من غير أوردر مسلَّم، ومفيش نشر قبل الموافقة. */
(function () {
  var step1 = document.getElementById('rv-step1');
  var main = document.getElementById('rv-main');
  var done = document.getElementById('rv-done');
  var form = document.getElementById('rv-form');
  if (!step1 || !main || !form) return;

  var orderInput = document.getElementById('rv-order');
  var phoneInput = document.getElementById('rv-phone');
  var verifyBtn = document.getElementById('rv-verify');
  var vErr = document.getElementById('rv-v-error');
  var vErrMsg = document.getElementById('rv-v-error-msg');
  var productSel = document.getElementById('rv-product');
  var orderLine = document.getElementById('rv-order-line');
  var errBox = document.getElementById('rv-error');
  var errMsg = document.getElementById('rv-error-msg');
  var sendBtn = document.getElementById('rv-send');
  var stars = [].slice.call(document.querySelectorAll('.rv-star'));
  var rating = 0, sending = false, verifying = false;
  var token = '', order = '';

  function paint(n) { stars.forEach(function (s, i) { s.classList.toggle('on', i < n); }); }
  stars.forEach(function (s) {
    s.addEventListener('click', function () {
      rating = Number(s.getAttribute('data-v')) || 0;
      paint(rating);
    });
  });
  paint(0);

  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function showErr(box, msgEl, m) { if (msgEl) msgEl.textContent = m; if (box) { box.hidden = false; try { box.focus({ preventScroll: true }); } catch (e) {} } }

  /* ---------- الخطوة ١: تأكيد الأوردر ---------- */
  function verify() {
    if (verifying) return;
    vErr.hidden = true;
    var o = val('rv-order').toUpperCase();
    var ph = val('rv-phone').replace(/[\s-]/g, '');
    if (!/^DRZ-\d{6}-[A-Z0-9]{4}$/.test(o)) return showErr(vErr, vErrMsg, 'اكتب رقم الأوردر زي ما وصلك (مثال: DRZ-261215-ABCD).');
    if (!/^(\+?20)?0?1[0125]\d{8}$/.test(ph)) return showErr(vErr, vErrMsg, 'اكتب رقم الموبايل اللي طلبت بيه (١١ رقم).');
    verifying = true;
    verifyBtn.disabled = true;
    var label = verifyBtn.textContent;
    verifyBtn.textContent = 'بنتأكد…';
    fetch('/api/review/verify', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ order: o, phone: ph }),
    }).then(function (r) { return r.json().then(function (j) { return { s: r.status, b: j || {} }; }); })
      .then(function (res) {
        verifying = false; verifyBtn.disabled = false; verifyBtn.textContent = label;
        if (res.s !== 200 || !res.b.ok) {
          showErr(vErr, vErrMsg, res.b.error || 'مش قادرين نتأكد من الأوردر دلوقتي. جرّب تاني.');
          return;
        }
        token = res.b.token; order = res.b.order;
        /* اختيار الصنف: كل أصناف الأوردر + رأي عام على التعامل */
        var opts = ['<option value="">التعامل مع دراز عموماً</option>'];
        (res.b.items || []).forEach(function (it) {
          opts.push('<option value="' + it.slug.replace(/"/g, '&quot;') + '">' + (it.name || it.slug).replace(/</g, '&lt;') + '</option>');
        });
        productSel.innerHTML = opts.join('');
        var pre = '';
        try { pre = new URLSearchParams(location.search).get('slug') || ''; } catch (e) { pre = ''; }
        if (pre) {
          for (var i = 0; i < productSel.options.length; i++) {
            if (productSel.options[i].value === pre) { productSel.selectedIndex = i; break; }
          }
        }
        orderLine.textContent = 'أوردر ' + order + ' — اختر الصنف اللي عايز تقيّمه، أو قيّم التعامل عموماً.';
        step1.hidden = true;
        main.hidden = false;
        try { window.scrollTo(0, 0); } catch (e) {}
        var nm = document.getElementById('rv-name'); if (nm) { try { nm.focus(); } catch (e) {} }
      })
      .catch(function () {
        verifying = false; verifyBtn.disabled = false; verifyBtn.textContent = label;
        showErr(vErr, vErrMsg, 'النت قطع في النص. جرّب تاني.');
      });
  }
  verifyBtn.addEventListener('click', verify);
  [orderInput, phoneInput].forEach(function (el) {
    if (!el) return;
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verify(); } });
  });

  /* ---------- الخطوة ٢: إرسال الرأي ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    errBox.hidden = true;
    if (!rating) return showErr(errBox, errMsg, 'اختار تقييمك بالنجوم الأول.');
    if (val('rv-name').length < 2) return showErr(errBox, errMsg, 'اكتب اسمك.');
    if (val('rv-text').length < 10) return showErr(errBox, errMsg, 'اكتب رأيك في سطرين على الأقل.');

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
        token: token, order: order, slug: productSel ? productSel.value : '',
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
        showErr(errBox, errMsg, res.body.error || 'مقدرناش نسجل رأيك دلوقتي. جرّب تاني بعد شوية.');
        return;
      }
      main.hidden = true;
      done.hidden = false;
      try { window.scrollTo(0, 0); } catch (err) {}
    }).catch(function () {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      showErr(errBox, errMsg, 'النت قطع في النص. جرّب تاني.');
    });
  });

  /* رابط مباشر من صفحة الصنف: /review/?slug=xxx (أو ?order=&phone=) */
  try {
    var q = new URLSearchParams(location.search);
    var qo = q.get('order'); var qp = q.get('phone');
    if (qo) orderInput.value = qo.toUpperCase();
    if (qp) phoneInput.value = qp;
  } catch (e) {}
})();
