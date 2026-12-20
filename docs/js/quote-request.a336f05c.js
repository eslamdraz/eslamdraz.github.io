/* صفحة «اطلب عرض سعر للكميات»: سطور الأصناف، التحقق، الإرسال، وشاشة التأكيد.
   السيرفر هو الحقيقة: مفيش رقم عرض سعر بيظهر للعميل غير اللي رجع من /api/quote-request. */
(function () {
  var form = document.getElementById('qr-form');
  if (!form) return;
  var rowsBox = document.getElementById('qr-rows');
  var addBtn = document.getElementById('qr-add');
  var sendBtn = document.getElementById('qr-send');
  var errBox = document.getElementById('qr-error');
  var errMsg = document.getElementById('qr-error-msg');
  var done = document.getElementById('qr-done');
  var main = document.getElementById('qr-main');
  var doneNo = document.getElementById('qr-done-no');
  var doneNoLine = document.getElementById('qr-done-noline');
  var waBtn = document.getElementById('qr-wa');
  var sending = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  /* ---------- سطور الأصناف ---------- */
  function rowHtml(n, q) {
    return '<div class="qr-row">' +
      '<input type="text" class="qr-item" maxlength="90" placeholder="اسم الصنف — مثال: كوب ورقي 8 أونصة" value="' + esc(n || '') + '">' +
      '<input type="text" class="qr-qty" maxlength="40" placeholder="الكمية — مثال: 50 كرتونة" value="' + esc(q || '') + '">' +
      '<button type="button" class="qr-del" aria-label="احذف السطر">×</button>' +
      '</div>';
  }
  function addRow(n, q) {
    var wrap = document.createElement('div');
    wrap.innerHTML = rowHtml(n, q);
    rowsBox.appendChild(wrap.firstChild);
  }
  function rows() {
    var out = [];
    var list = rowsBox.querySelectorAll('.qr-row');
    for (var i = 0; i < list.length; i++) {
      var n = (list[i].querySelector('.qr-item').value || '').trim();
      var q = (list[i].querySelector('.qr-qty').value || '').trim();
      if (n || q) out.push({ n: n, q: q });
    }
    return out;
  }
  rowsBox.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.qr-del') : null;
    if (!b) return;
    var row = b.closest('.qr-row');
    if (rowsBox.querySelectorAll('.qr-row').length <= 1) {
      row.querySelector('.qr-item').value = '';
      row.querySelector('.qr-qty').value = '';
      return;
    }
    row.parentNode.removeChild(row);
  });
  addBtn.addEventListener('click', function () {
    if (rowsBox.querySelectorAll('.qr-row').length >= 12) return;
    addRow('', '');
    var items = rowsBox.querySelectorAll('.qr-item');
    items[items.length - 1].focus();
  });
  addRow('', '');
  addRow('', '');

  /* بيانات العميل اللي اتحفظت من آخر طلب — تعبئة تلقائية للاسم والرقم */
  try {
    var c = JSON.parse(sessionStorage.getItem('draz_customer') || 'null');
    if (c && c.name && !val('qr-name')) document.getElementById('qr-name').value = c.name;
    if (c && c.phone && !val('qr-phone')) document.getElementById('qr-phone').value = c.phone;
  } catch (e) {}

  function showErr(m) {
    errMsg.textContent = m;
    errBox.hidden = false;
    try { errBox.focus({ preventScroll: true }); } catch (e) {}
  }
  function clearErr() { errBox.hidden = true; }

  function localCheck() {
    if (val('qr-name').trim().length < 2) return 'اكتب اسمك.';
    var ph = val('qr-phone').replace(/[^\d]/g, '');
    if (!/^01[0125]\d{8}$/.test(ph)) return 'اكتب رقم موبايل مصري صحيح (11 رقم يبدأ ب 01).';
    if (val('qr-business').trim().length < 2) return 'اكتب اسم النشاط.';
    if (val('qr-city').trim().length < 2) return 'اكتب المدينة.';
    var r = rows();
    if (!r.length) return 'اكتب صنف واحد على الأقل والكمية المطلوبة.';
    for (var i = 0; i < r.length; i++) {
      if (!r[i].n) return 'اكتب اسم الصنف في كل سطر.';
      if (!r[i].q) return 'اكتب الكمية المطلوبة في كل سطر.';
    }
    return '';
  }

  function tsToken() {
    try { return (window.DRAZ_TS && window.DRAZ_TS.token()) || ''; } catch (e) { return ''; }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    clearErr();
    var bad = localCheck();
    if (bad) { showErr(bad); return; }
    sending = true;
    sendBtn.disabled = true;
    var label = sendBtn.textContent;
    sendBtn.textContent = 'بيتبعت…';

    var payload = {
      name: val('qr-name').trim(),
      phone: val('qr-phone').trim(),
      business: val('qr-business').trim(),
      city: val('qr-city').trim(),
      items: rows(),
      notes: val('qr-notes').trim(),
      draz_hp: val('qr-hp'),
      ts: tsToken(),
    };

    fetch('/api/quote-request', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, body: j || {} }; });
    }).then(function (res) {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      if (res.status !== 200 || !res.body.ok) {
        showErr(res.body.error || 'مقدرناش نسجل الطلب دلوقتي. جرّب تاني، أو ابعتلنا على واتساب.');
        return;
      }
      /* الطلب اتسجل: بنعرض رقم عرض السعر ونوجهه على واتساب */
      if (res.body.quote) {
        doneNo.textContent = res.body.quote;
        doneNoLine.hidden = false;
        try { history.replaceState(null, '', '/quote-request/?q=' + encodeURIComponent(res.body.quote)); } catch (err) {}
      } else {
        doneNoLine.hidden = true;
      }
      if (res.body.wa) waBtn.href = res.body.wa;
      /* حدث عرض السعر (قرار ١٩/١٢) — اسمه quote_request وبيتعلم «مهم» بعد النشر */
      try {
        if (window.drazAnalytics) window.drazAnalytics.track('quote_request', { item_id: res.body.quote || '', currency: 'EGP' });
      } catch (err) {}
      main.hidden = true;
      done.hidden = false;
      try { done.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) {}
      try { window.scrollTo(0, 0); } catch (err) {}
    }).catch(function () {
      sending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = label;
      showErr('النت قطع في النص. جرّب تاني، أو ابعتلنا على واتساب.');
    });
  });

  /* رجوع لصفحة الفورم من شاشة التأكيد */
  var again = document.getElementById('qr-again');
  if (again) again.addEventListener('click', function (ev) {
    ev.preventDefault();
    done.hidden = true;
    main.hidden = false;
    form.reset();
    rowsBox.innerHTML = '';
    addRow('', '');
    addRow('', '');
    try { history.replaceState(null, '', '/quote-request/'); } catch (err) {}
    try { window.scrollTo(0, 0); } catch (err) {}
  });
})();
