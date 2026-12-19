(function () {
  var form = document.getElementById('trackForm');
  var out = document.getElementById('trackOut');
  var input = document.getElementById('trackOrder');
  var phoneInput = document.getElementById('trackPhone');
  var paneOrder = document.getElementById('paneOrder');
  var panePhone = document.getElementById('panePhone');
  var tabOrder = document.getElementById('tabOrder');
  var tabPhone = document.getElementById('tabPhone');
  var WA = 'https://wa.me/201044880824';
  var mode = 'order';
  var lastOrder = '';
  /* مفتاح «اطلب نفس الأوردر تانى»: مقفول لحد ما تسليم السلة يشتغل ويتأكد من طلب حقيقي */
  /* مفتوح: اتأكد من طلب حقيقي إن الأصناف والمقاسات والكميات بتوصل /order/ بأسعار النهاردة */
  var REORDER_ON = true;

  /* نفس حالات اللوحة (admin/_orders.js) بس بكلام العميل */
  var STATUS_LABEL = {
    new: 'استلمنا طلبك',
    confirmed: 'تم التأكيد',
    preparing: 'تحت التنفيذ',
    shipping: 'مع المندوب',
    delivered: 'تم التسليم',
    cancelled: 'ملغي'
  };
  var STEP_LABEL = {
    new: 'استلمناه',
    confirmed: 'تم التأكيد',
    preparing: 'تحت التنفيذ',
    shipping: 'مع المندوب',
    delivered: 'تم التسليم'
  };
  var STEP_ORDER = ['new', 'confirmed', 'preparing', 'shipping', 'delivered'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* صيغة العدد بالعربي: ١ يوم واحد، ٢ يومين، ٣–١٠ أيام، ١١+ يوم */
  function daysAr(n) {
    var v = Number(n) || 0;
    var ar = String(v).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; });
    if (v === 1) return 'يوم واحد';
    if (v === 2) return 'يومين';
    if (v >= 3 && v <= 10) return ar + ' أيام';
    return ar + ' يوم';
  }
  function dmy(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function wa(text) { return WA + '?text=' + encodeURIComponent(text); }
  function itemsAr(n) {
    var v = Number(n) || 0;
    if (v === 1) return 'صنف واحد';
    if (v === 2) return 'صنفين';
    if (v >= 3 && v <= 10) return arNum(v) + ' أصناف';
    return arNum(v) + ' صنف';
  }
  function arNum(n) { return String(n == null ? '' : n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[Number(d)]; }); }

  /* ---------- التابات: رقم الطلب / رقم الموبايل ---------- */
  function setMode(m) {
    mode = m === 'phone' ? 'phone' : 'order';
    var on = mode === 'phone';
    paneOrder.hidden = on;
    panePhone.hidden = !on;
    tabOrder.classList.toggle('is-on', !on);
    tabPhone.classList.toggle('is-on', on);
    tabOrder.setAttribute('aria-selected', String(!on));
    tabPhone.setAttribute('aria-selected', String(on));
    out.hidden = true;
    out.innerHTML = '';
    (on ? phoneInput : input).focus();
  }
  if (tabOrder && tabPhone) {
    tabOrder.addEventListener('click', function () { setMode('order'); });
    tabPhone.addEventListener('click', function () { setMode('phone'); });
  }

  /* ---------- خط الحالة: ٥ خطوات من حالات اللوحة ---------- */
  function stepsHtml(steps) {
    var byS = {};
    (steps || []).forEach(function (x) { byS[String(x.s)] = x; });
    return '<ol class="track-steps">' + STEP_ORDER.map(function (s) {
      var x = byS[s] || {};
      var done = x.done ? ' is-done' : '';
      var mark = x.done ? '✓' : '•';
      var when = x.at ? dmy(x.at) : '';
      return '<li class="track-step' + done + '"><span class="dot" aria-hidden="true">' + mark + '</span>' +
        '<span class="lbl">' + esc(STEP_LABEL[s]) + '</span>' +
        (when ? '<span class="when">' + esc(when) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function statusChip(st) {
    var cls = 'track-status';
    if (st === 'delivered') cls += ' is-done';
    if (st === 'cancelled') cls += ' is-cancel';
    return '<span class="' + cls + '">' + esc(STATUS_LABEL[st] || STATUS_LABEL.new) + '</span>';
  }

  /* ---------- كارت الطلب الواحد ---------- */
  function orderHtml(d, order, phone) {
    var st = String(d.status || 'new');
    lastOrder = String(d.order || '');
    var rows = [];
    rows.push('<div class="track-line"><span>رقم الطلب</span><b dir="ltr">' + esc(d.order) + '</b></div>');
    if (d.ordered_on) rows.push('<div class="track-line"><span>تاريخ الطلب</span><b>' + esc(dmy(d.ordered_on)) + '</b></div>');
    if (st !== 'cancelled') rows.push('<div class="track-line"><span>وصل لفين</span><b>' + esc(STATUS_LABEL[st] || '') + '</b></div>');
    if (!d.recorded) rows.push('<div class="track-line"><span>حالة التسجيل</span><b>قيد التسجيل</b></div>');

    var html = '<div class="track-card">' +
      '<div style="margin:0 0 6px">' + statusChip(st) + '</div>' +
      (st === 'cancelled'
        ? '<p>الطلب ده ملغي. لو محتاج تفاصيل أو ترجع الطلب، كلّمنا على واتساب.</p>'
        : stepsHtml(d.steps)) +
      rows.join('') +
      '</div>';

    /* أصناف الطلب: الاسم والكمية والوحدة — من غير أي سعر */
    var lines = Array.isArray(d.lines) ? d.lines : [];
    if (lines.length) {
      html += '<div class="track-card"><p class="track-big">أصناف الطلب</p><ul class="track-lines">' +
        lines.map(function (l) {
          var q = l.q ? (arNum(l.q) + (l.un ? ' ' + esc(l.un) : '')) : '';
          return '<li><span>' + esc(l.n) + '</span><span class="q">' + q + '</span></li>';
        }).join('') + '</ul></div>';
    }

    /* «اطلب نفس الأوردر تانى»: بيظهر بس لما الطلب فيه سلة محفوظة */
    if (REORDER_ON && Array.isArray(d.cart) && d.cart.length && st !== 'cancelled') {
      html += '<div class="track-card"><p class="track-big">تطلب نفس الأوردر تانى؟</p>' +
        '<p>هنجيب نفس الأصناف والكميات لسلتك بأسعار النهاردة، وتراجعها قبل ما تبعتها.</p>' +
        '<button type="button" class="btn btn-primary" id="track-again">اطلب نفس الأوردر تانى</button>' +
        '<p class="track-note" id="track-again-note" hidden></p></div>';
    }

    var WA_EDIT = '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + d.order + '.') + '">عدّل الطلب على واتساب</a>';
    /* المدة المتبقية: بتبدأ من تأكيد الطلب وبتقف عند التسليم أو الإلغاء */
    if (st === 'delivered') {
      html += '<div class="track-card"><p class="track-big">طلبك اتسلّم</p><p>شكرًا لتعاملك مع دراز للتجارة. لو محتاج حاجة تاني، إحنا على واتساب.</p>' + WA_EDIT + '</div>';
    } else if (st === 'cancelled') {
      html += '<div class="track-card">' + WA_EDIT + '</div>';
    } else if (d.has_print) {
      html += '<div class="track-card track-print">';
      if (d.countdown && d.days_left > 0) {
        html += '<p class="track-big">فاضل ' + daysAr(d.days_left) + ' على أقصى مدة تسليم</p>';
        html += '<p>شغل الطباعة مدته ١٥–٢٠ يوم من تاريخ تأكيد الطلب، والاستلام المتوقع بين ' + esc(dmy(d.eta_from)) + ' و' + esc(dmy(d.eta_to)) + '.</p>';
      } else if (d.countdown) {
        html += '<p class="track-big">وصلت مدة التسليم المتوقعة</p>';
        html += '<p>المدة المتوقعة كانت بين ' + esc(dmy(d.eta_from)) + ' و' + esc(dmy(d.eta_to)) + '. كلّمنا على واتساب نأكدلك موعد الاستلام.</p>';
      } else if (st === 'new') {
        html += '<p class="track-big">طلبك تحت المراجعة</p>';
        html += '<p>مدة التسليم بتتحسب من لحظة تأكيد الطلب، مش من لحظة الإرسال. بنأكد معاك الأسعار والمدة على واتساب، وبعد التأكيد بيظهرلك هنا تاريخ الاستلام المتوقع.</p>';
      } else {
        html += '<p class="track-big">طلبك متأكد</p>';
        html += '<p>مدة التسليم مدتها ١٥–٢٠ يوم من تاريخ التأكيد. بنأكدلك تاريخ الاستلام على واتساب.</p>';
      }
      html += '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + d.order + ' (شغل مطبوع). ملاحظة: شغل الطباعة بيتأكد بشرط ٥٠٪ مقدم.') + '">عدّل الطلب على واتساب</a>';
      html += '<p class="track-note">تعديل طلب مطبوع بيتم على واتساب مع خدمة العملاء، وبيتأكد بشرط ٥٠٪ مقدم من قيمة الشغل المطبوع.</p>';
      html += '</div>';
    } else {
      var READY = {
        new: 'وصلنا طلبك وهنراجعه ونأكده معاك على واتساب، وبعدها نبدأ التجهيز.',
        confirmed: 'تم تأكيد طلبك. بنجهز الأصناف وهنكلمك على واتساب قبل التسليم.',
        preparing: 'بنجهز طلبك دلوقتي. هنكلمك على واتساب لما يطلع مع المندوب.',
        shipping: 'طلبك مع المندوب في الطريق إليك. راجع رقم تليفونك عشان يوصلك.'
      };
      html += '<div class="track-card"><p class="track-big">طلب أصناف جاهزة</p><p>' + esc(READY[st] || READY.new) + '</p>';
      html += '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + d.order + '.') + '">عدّل الطلب على واتساب</a></div>';
    }
    /* إلغاء أونلاين: في «جديد» و«متأكد» بس (نفس شرط السيرفر) */
    if (st === 'new' || st === 'confirmed') {
      html += '<div class="track-card" id="cancel-box"><p class="track-big">إلغاء الطلب</p>' +
        '<p class="track-note" style="margin:0 0 10px;padding:0;border:0">لو غيّرت رأيك، تقدر تلغي الطلب دلوقتي من غير ما تكلم حد. بعد ما يبدأ التجهيز الإلغاء بيبقى على واتساب.</p>' +
        '<label class="track-muted" for="cancel-reason">السبب (اختياري)</label>' +
        '<input id="cancel-reason" maxlength="200" placeholder="مثال: غيّرت الكمية">' +
        '<p><button type="button" class="btn" id="cancel-btn">إلغاء الطلب</button></p>' +
        '<p class="track-error" id="cancel-msg" hidden></p></div>';
    }
    return html;
  }

  /* ١٩/١٢: رقم الطلب لوحده مايفتحش الحالة (نمط أمازون/نون) — لازم تأكيد
     برقم الموبايل. الرد على أي رقم مش موجود وعلى الرقم الغلط واحد، فمحدش
     يقدر يعرف إن رقم طلب معيّن موجود. */
  function askPhone(order) {
    out.hidden = false;
    out.innerHTML = '<div class="track-card"><p class="track-big">أكّد رقمك</p>' +
      '<p class="track-note" style="margin:0 0 12px;padding:0;border:0">' +
      'عشان نعرض حالة الطلب <b dir="ltr">' + esc(order) + '</b>، اكتب رقم الموبايل اللي طلبت بيه (أو آخر ٤ أرقام).</p>' +
      '<form id="track-phone-form" class="track-row">' +
      '<input id="track-phone-in" inputmode="numeric" autocomplete="tel" placeholder="01xxxxxxxxx" aria-label="رقم الموبايل">' +
      '<button type="submit" class="btn btn-primary">اعرض الحالة</button></form>' +
      '<p class="track-muted" id="track-phone-err" hidden></p></div>';
    var f = document.getElementById('track-phone-form');
    var inp = document.getElementById('track-phone-in');
    var err = document.getElementById('track-phone-err');
    if (f) f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = String(inp.value || '').replace(/\D/g, '');
      if (v.length < 4) { err.hidden = false; err.textContent = 'اكتب آخر ٤ أرقام على الأقل.'; return; }
      showOrder(order, v);
    });
    if (inp) inp.focus();
  }

  function showOrder(order, phone) {
    out.hidden = false;
    out.innerHTML = '<p class="track-muted">بنجيب حالة الطلب…</p>';
    var url = '/api/order-status?order=' + encodeURIComponent(String(order || '').trim().toUpperCase());
    if (phone) url += '&phone=' + encodeURIComponent(String(phone).trim());
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.need === 'phone') { askPhone(String(order || '').trim().toUpperCase()); return; }
        if (!d || !d.ok) { out.innerHTML = '<p class="track-error">' + esc((d && d.error) || 'رقم الطلب مش مظبوط') + '</p>'; return; }
        out.innerHTML = orderHtml(d, String(order || '').trim().toUpperCase(), phone || '');
        bindCancel(String(order || '').trim().toUpperCase(), phone || '');
      })
      .catch(function () { out.innerHTML = '<p class="track-error">مش قادرين نجيب حالة الطلب دلوقتي. جرّب تاني أو كلّمنا على واتساب.</p>'; });
  }

  /* إلغاء الطلب من عند العميل — بيبعت رقم الطلب + نفس رقم الموبايل اللي فتح بيه الحالة */
  function bindCancel(order, phone) {
    var b = document.getElementById('cancel-btn');
    if (!b) return;
    var msg = document.getElementById('cancel-msg');
    var reason = document.getElementById('cancel-reason');
    b.addEventListener('click', function () {
      if (b.disabled) return;
      if (!window.confirm('متأكد إنك عايز تلغي الطلب ' + order + '؟')) return;
      b.disabled = true;
      b.textContent = 'بنلغي…';
      fetch('/api/order-cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ order: order, phone: phone, reason: String(reason && reason.value || '').trim() })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.ok) { showOrder(order, phone); return; }
          b.disabled = false;
          b.textContent = 'إلغاء الطلب';
          if (msg) { msg.hidden = false; msg.textContent = (d && d.error) || 'مقدرناش نلغي الطلب دلوقتي.'; }
        })
        .catch(function () {
          b.disabled = false;
          b.textContent = 'إلغاء الطلب';
          if (msg) { msg.hidden = false; msg.textContent = 'مش قادرين نوصل للسيرفر. جرّب تاني أو كلّمنا على واتساب.'; }
        });
    });
  }

  /* ---------- قايمة طلبات رقم الموبايل ---------- */
  function showPhone(phone) {
    out.hidden = false;
    out.innerHTML = '<p class="track-muted">بندور على طلباتك…</p>';
    fetch('/api/order-status?phone=' + encodeURIComponent(String(phone || '').trim()), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.orders)) {
          out.innerHTML = '<p class="track-error">' + esc((d && d.error) || 'مفيش طلبات بالرقم ده') + '</p>';
          return;
        }
        var html = '<div class="track-card"><p class="track-big">طلباتك</p>' +
          '<p class="track-note" style="margin:0 0 12px;padding:0;border:0">' + itemsAr(d.orders.length).replace('صنف','طلب').replace('أصناف','طلبات') + ' مسجلة بالرقم ده</p>' +
          '<div class="track-list">' + d.orders.map(function (o) {
            return '<div class="track-item"><div><div class="no" dir="ltr">' + esc(o.order) + '</div>' +
              '<div class="meta">' + esc(dmy(o.ordered_on)) + ' · ' + esc(STATUS_LABEL[o.status] || '') +
              (o.items_count ? ' · ' + itemsAr(o.items_count) : '') + '</div></div>' +
              '<button type="button" data-order="' + esc(o.order) + '">اعرض الحالة</button></div>';
          }).join('') + '</div></div>';
        out.innerHTML = html;
      })
      .catch(function () { out.innerHTML = '<p class="track-error">مش قادرين نجيب طلباتك دلوقتي. جرّب تاني أو كلّمنا على واتساب.</p>'; });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mode === 'phone') {
      var ph = (phoneInput.value || '').trim();
      if (!/^(\+?20)?0?1[0125]\d{8}$/.test(ph.replace(/[\s-]/g, ''))) {
        out.hidden = false;
        out.innerHTML = '<p class="track-error">اكتب رقم موبايل صح (١١ رقم يبدأ بـ010 أو 011 أو 012 أو 015).</p>';
        return;
      }
      showPhone(ph);
      return;
    }
    var order = (input.value || '').trim().toUpperCase();
    if (!order) {
      out.hidden = false;
      out.innerHTML = '<p class="track-error">اكتب رقم الطلب الأول.</p>';
      return;
    }
    showOrder(order);
  });

  /* زرار «اعرض الحالة» جوه قايمة الموبايل */
  out.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-order]') : null;
    if (!b) return;
    setMode('order');
    input.value = b.getAttribute('data-order') || '';
    showOrder(input.value);
  });

  /* ---------- اطلب نفس الأوردر تانى ----------
     بنجهّز السلة من /api بس: الأسماء من order-status، والسعر الحالي من /api/prices.
     مفيش قراءة HTML لصفحات المنتجات (كانت بتفشل بسبب تحويل الدومين). */
  var CART_KEY = 'draz_cart_v2';
  function saveCart(lines) {
    var raw = JSON.stringify(lines);
    try { sessionStorage.setItem(CART_KEY, raw); } catch (e) {}
  }
  function buildCart(cart, prices) {
    var lines = [];
    cart.forEach(function (c) {
      var p = prices[c.s + '|' + c.n + '|' + c.un];
      if (!p || !(p.p > 0)) return;
      lines.push({
        s: c.s, v: c.v, u: c.u, q: c.q,
        n: c.n, vn: '', un: c.un,
        p: p.p, ep: p.p, pc: 0, mn: 1, img: ''
      });
    });
    return lines;
  }
  function reorder(cart) {
    return fetch('/api/prices', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !d.items) return [];
        return buildCart(cart, d.items);
      });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#track-again') : null;
    if (!btn) return;
    var note = document.getElementById('track-again-note');
    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'بنجهّز السلة…';
    var order = lastOrder || (input.value || '').trim().toUpperCase();
    fetch('/api/order-status?order=' + encodeURIComponent(order), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.cart) || !d.cart.length) throw new Error('no-cart');
        return reorder(d.cart);
      })
      .then(function (lines) {
        if (!lines.length) throw new Error('empty');
        saveCart(lines);
        location.href = '/order/';
      })
      .catch(function () {
        btn.disabled = false;
        btn.textContent = label;
        if (note) {
          note.hidden = false;
          note.textContent = 'مقدرناش نجهّز السلة دلوقتي. جرّب تانى، أو ابعتلنا على واتساب وهنعمله لك.';
        }
      });
  });

  /* رابط مباشر: /track/?order=DRZ-… أو /track/?phone=01… */
  try {
    var q = new URLSearchParams(location.search);
    var qo = q.get('order');
    var qp = q.get('phone');
    if (qo) { input.value = qo.toUpperCase(); showOrder(qo, q.get('phone') || ''); }
    else if (qp) { setMode('phone'); phoneInput.value = qp; showPhone(qp); }
  } catch (e) {}
})();
