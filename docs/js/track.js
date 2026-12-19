(function () {
  var form = document.getElementById('trackForm');
  var out = document.getElementById('trackOut');
  var input = document.getElementById('trackOrder');
  var WA = 'https://wa.me/201044880824';
  /* مفتاح «اطلب نفس الأوردر تانى»: مقفول لحد ما تسليم السلة يشتغل ويتأكد من طلب حقيقي */
  /* مفتوح: اتأكد من طلب حقيقي إن الأصناف والمقاسات والكميات بتوصل /order/ بأسعار النهاردة */
  var REORDER_ON = true;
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
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var order = (input.value || '').trim().toUpperCase();
    out.hidden = false;
    out.innerHTML = '<p class="track-muted">بنجيب حالة الطلب…</p>';
    fetch('/api/order-status?order=' + encodeURIComponent(order))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok) { out.innerHTML = '<p class="track-error">' + esc((d && d.error) || 'رقم الطلب مش مظبوط') + '</p>'; return; }
        var rows = [];
        rows.push('<div class="track-line"><span>رقم الطلب</span><b dir="ltr">' + esc(d.order) + '</b></div>');
        if (d.ordered_on) rows.push('<div class="track-line"><span>تاريخ الإرسال</span><b>' + esc(dmy(d.ordered_on)) + '</b></div>');
        rows.push('<div class="track-line"><span>حالة التسجيل</span><b>' + (d.recorded ? 'متسجل عندنا' : 'قيد التسجيل') + '</b></div>');
        var st = String(d.status || 'new');
        var ST_LABEL = { new: 'جديد — تحت المراجعة', confirmed: 'متأكد', preparing: 'تحت التجهيز', shipping: 'مع الشحن', delivered: 'تم التسليم', cancelled: 'ملغي' };
        if (ST_LABEL[st]) rows.push('<div class="track-line"><span>حالة الطلب</span><b>' + esc(ST_LABEL[st]) + '</b></div>');
        var html = '<div class="track-card">' + rows.join('') + '</div>';
        /* «اطلب نفس الأوردر تانى»: بيظهر بس لما الطلب فيه سلة محفوظة */
        if (REORDER_ON && Array.isArray(d.cart) && d.cart.length) {
          html += '<div class="track-card"><p class="track-big">تطلب نفس الأوردر تانى؟</p>' +
            '<p>هنجيب نفس الأصناف والكميات لسلتك بأسعار النهاردة، وتراجعها قبل ما تبعتها.</p>' +
            '<button type="button" class="btn btn-primary" id="track-again">اطلب نفس الأوردر تانى</button>' +
            '<p class="track-note" id="track-again-note" hidden></p></div>';
        }
        var WA_EDIT = '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + order + '.') + '">عدّل الطلب على واتساب</a>';
        /* المدة المتبقية: بتبدأ من تأكيد الطلب وبتقف عند التسليم أو الإلغاء */
        if (st === 'delivered') {
          html += '<div class="track-card"><p class="track-big">طلبك اتسلّم</p><p>شكرًا لتعاملك مع دراز للتجارة. لو محتاج حاجة تاني، إحنا على واتساب.</p>' + WA_EDIT + '</div>';
        } else if (st === 'cancelled') {
          html += '<div class="track-card"><p class="track-big">الطلب ده ملغي</p><p>لو محتاج ترجع الطلب أو تعرف التفاصيل، كلّمنا على واتساب.</p>' + WA_EDIT + '</div>';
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
          html += '<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + order + ' (شغل مطبوع). ملاحظة: شغل الطباعة بيتأكد بشرط ٥٠٪ مقدم.') + '">عدّل الطلب على واتساب</a>';
          html += '<p class="track-note">تعديل طلب مطبوع بيتم على واتساب مع خدمة العملاء، وبيتأكد بشرط ٥٠٪ مقدم من قيمة الشغل المطبوع.</p>';
          html += '</div>';
        } else {
          html += '<div class="track-card"><p class="track-big">طلب أصناف جاهزة</p><p>الأصناف متوفرة — التوريد فوري. هنأكدلك موعد التسليم على واتساب.</p>';
          html += '<a class="btn" target="_blank" rel="noopener noreferrer" href="' + wa('السلام عليكم، عايز أعدّل طلب رقم ' + order + '.') + '">عدّل الطلب على واتساب</a></div>';
        }
        out.innerHTML = html;
      })
      .catch(function () { out.innerHTML = '<p class="track-error">مش قادرين نجيب حالة الطلب دلوقتي. جرّب تاني أو كلّمنا على واتساب.</p>'; });
  });

  /* ---------- اطلب نفس الأوردر تانى ----------
     بنقرا بيانات الصنف من صفحته (نفس مصدر الصفحة اللي العميل بيشوفه)، فالسعر
     اللي بيروح للسلة هو سعر النهاردة — مش سعر الطلب القديم. */
  var CART_KEY = 'draz_cart_v2';
  function saveCart(lines) {
    var raw = JSON.stringify(lines);
    try { sessionStorage.setItem(CART_KEY, raw); } catch (e) {}

  }
  /* بنجهّز السلة من /api بس: الأسماء من order-status، والسعر الحالي من /api/prices.
     مفيش قراءة HTML لصفحات المنتجات (كانت بتفشل بسبب تحويل الدومين). */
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
    var order = (input.value || '').trim().toUpperCase();
    fetch('/api/order-status?order=' + encodeURIComponent(order))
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
})();
