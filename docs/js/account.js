/* حساب العميل: دخول بكود على الإيميل، أو برقم أوردر + الموبايل لو مفيش إيميل.
   بعد الدخول: قايمة أوردراته وحالتها. كل اللي بيظهر جاي من /api/account/orders
   بجلسة موقعة — مفيش بيانات عميل تاني. */
(function () {
  var login = document.getElementById('acc-login');
  var home = document.getElementById('acc-home');
  if (!login || !home) return;
  var phoneEl = document.getElementById('acc-phone');
  var codeBox = document.getElementById('acc-code-box');
  var codeEl = document.getElementById('acc-code');
  var noteEl = document.getElementById('acc-note');
  var errBox = document.getElementById('acc-err');
  var errMsg = document.getElementById('acc-err-msg');
  var list = document.getElementById('acc-list');
  var who = document.getElementById('acc-who');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dmy(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function ar(n) { return String(n == null ? '' : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; }); }
  function money(n) { var v = Number(n) || 0; return ar(v.toLocaleString('en-US')) + ' ج'; }
  function showErr(m) { errMsg.textContent = m; errBox.hidden = false; }
  function clearErr() { errBox.hidden = true; }
  function note(m) { noteEl.textContent = m || ''; noteEl.hidden = !m; }

  function render(o) {
    var st = String(o.status || 'new');
    var cls = st === 'delivered' ? ' is-done' : (st === 'cancelled' ? ' is-cancel' : '');
    var parts = [dmy(o.ordered_on)];
    if (o.items_count) parts.push(ar(o.items_count) + ' صنف');
    if (o.total) parts.push(money(o.total));
    return '<div class="track-item"><div>' +
      '<div class="no" dir="ltr">' + esc(o.order) + '</div>' +
      '<div class="meta">' + esc(parts.join(' · ')) + '</div></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      '<span class="track-status' + cls + '">' + esc(o.status_label) + '</span>' +
      '<a class="btn btn-outline" style="padding:8px 12px" href="/track/?order=' + encodeURIComponent(o.order) + '">التفاصيل</a>' +
      '</div></div>';
  }

  function loadOrders() {
    list.innerHTML = '<p class="rv-hint">لحظة…</p>';
    fetch('/api/account/orders', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, b: j || {} }; }); })
      .then(function (res) {
        if (res.s === 401) { login.hidden = false; home.hidden = true; return; }
        if (!res.b.ok) { list.innerHTML = '<p class="rv-hint">مقدرناش نجيب أوردراتك دلوقتي.</p>'; return; }
        login.hidden = true; home.hidden = false;
        who.textContent = 'مسجل برقم ' + res.b.phone;
        var os = res.b.orders || [];
        list.innerHTML = os.length ? '<div class="track-list">' + os.map(render).join('') + '</div>'
          : '<p class="rv-hint">مفيش أوردرات مسجلة بالرقم ده لسه.</p>';
      })
      .catch(function () { list.innerHTML = '<p class="rv-hint">النت قطع. جرّب تحديث الصفحة.</p>'; });
  }

  document.getElementById('acc-send').addEventListener('click', function () {
    clearErr(); note('');
    var ph = (phoneEl.value || '').trim();
    if (!ph) return showErr('اكتب رقم الموبايل.');
    var b = this; b.disabled = true; var t = b.textContent; b.textContent = 'بيبعت…';
    fetch('/api/account/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone: ph }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        b.disabled = false; b.textContent = t;
        if (!d || !d.ok) return showErr((d && d.error) || 'مقدرناش نبعت الكود.');
        note(d.message || '');
        if (d.sent) { codeBox.hidden = false; try { codeEl.focus({ preventScroll: true }); } catch (e) { codeEl.focus(); } }
        if (d.debug_code) note((d.message || '') + ' — كود التجربة على الستينج: ' + d.debug_code);
      })
      .catch(function () { b.disabled = false; b.textContent = t; showErr('النت قطع. جرّب تاني.'); });
  });

  document.getElementById('acc-verify').addEventListener('click', function () {
    clearErr();
    var code = (codeEl.value || '').replace(/\D/g, '');
    if (code.length !== 6) return showErr('الكود ٦ أرقام.');
    var b = this; b.disabled = true; var t = b.textContent; b.textContent = 'بندخل…';
    fetch('/api/account/verify', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: (phoneEl.value || '').trim(), code: code }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        b.disabled = false; b.textContent = t;
        if (!d || !d.ok) return showErr((d && d.error) || 'الكود مش مظبوط.');
        loadOrders();
      })
      .catch(function () { b.disabled = false; b.textContent = t; showErr('النت قطع. جرّب تاني.'); });
  });

  document.getElementById('acc-order-login').addEventListener('click', function () {
    clearErr();
    var o = (document.getElementById('acc-order').value || '').trim().toUpperCase();
    var ph = (document.getElementById('acc-phone2').value || '').trim();
    if (!o || !ph) return showErr('اكتب رقم الأوردر ورقم الموبايل.');
    var b = this; b.disabled = true; var t = b.textContent; b.textContent = 'بندخل…';
    fetch('/api/account/verify', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: ph, order: o }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        b.disabled = false; b.textContent = t;
        if (!d || !d.ok) return showErr((d && d.error) || 'مقدرناش ندخّلك.');
        loadOrders();
      })
      .catch(function () { b.disabled = false; b.textContent = t; showErr('النت قطع. جرّب تاني.'); });
  });

  document.getElementById('acc-logout').addEventListener('click', function () {
    fetch('/api/account/logout', { method: 'POST' }).then(function () { location.reload(); }).catch(function () { location.reload(); });
  });

  loadOrders();
})();
