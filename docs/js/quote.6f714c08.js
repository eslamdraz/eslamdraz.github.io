/* عرض سعر فوري: بيقرا السلة المحفوظة ويرسم عرض جاهز للطباعة/الحفظ PDF.
   الأرقام كلها من السلة نفسها (نفس أسعار الصفحة بعد الخصم لو موجود)، ومفيش أي
   حساب جديد هنا — عشان عرض السعر ما يختلفش عن الطلب. */
(function () {
  var KEY = 'draz_cart_v2';
  var WA = 'https://wa.me/201044880824';

  function parse(raw) {
    try { var a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function units(arr) { return arr.reduce(function (s, i) { return s + (Number(i.q) || 0); }, 0); }
  /* السلة في الجلسة بس — زي باقي الموقع: أول زيارة جديدة بتبدأ فاضية */
  function readStore() {
    try { return parse(sessionStorage.getItem(KEY) || ''); } catch (e) { return []; }
  }
  function money(n) {
    var v = Number(n) || 0;
    return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function eff(i) { return typeof i.ep === 'number' ? i.ep : i.p; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function today() {
    var d = new Date();
    return two(d.getDate()) + '/' + two(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  var cart = readStore();
  var body = document.getElementById('q-body');
  var empty = document.getElementById('q-empty');
  var rows = document.getElementById('q-rows');
  var totalEl = document.getElementById('q-total');
  var meta = document.getElementById('q-meta');
  var wa = document.getElementById('q-wa');
  var printBtn = document.getElementById('q-print');

  if (!cart.length) {
    empty.hidden = false;
    printBtn.hidden = true;
  } else {
    var html = '';
    var sum = 0;
    cart.forEach(function (i, idx) {
      var q = Number(i.q) || 0;
      var p = eff(i);
      var line = p * q;
      sum += line;
      var name = esc(i.n || '');
      if (i.vn && i.vn.indexOf(i.n || '') !== 0) name += ' — ' + esc(i.vn);
      html += '<tr><td>' + (idx + 1) + ') ' + name + '</td><td>' + esc(i.un || '') + '</td><td>' + q +
        '</td><td>' + money(p) + ' جنيه</td><td>' + money(line) + ' جنيه</td></tr>';
    });
    rows.innerHTML = html;
    totalEl.textContent = money(sum) + ' جنيه';
    body.hidden = false;
    meta.innerHTML = 'التاريخ: ' + today() + ' — عدد الأصناف: ' + cart.length +
      ' — إجمالي الوحدات: ' + units(cart);
    var msg = ['السلام عليكم، عايز أعتمد عرض السعر ده من دراز للتجارة:', ''];
    cart.forEach(function (i, idx) {
      var name = (i.n || '') + (i.vn && i.vn.indexOf(i.n || '') !== 0 ? ' — ' + i.vn : '');
      msg.push((idx + 1) + ') ' + name + ' — ' + (Number(i.q) || 0) + ' ' + (i.un || '') + ' × ' + money(eff(i)) + ' جنيه');
    });
    msg.push('', 'الإجمالي: ' + money(sum) + ' جنيه', '(من موقع دراز للتجارة)');
    wa.href = WA + '?text=' + encodeURIComponent(msg.join('\n'));
  }

  printBtn.addEventListener('click', function () { window.print(); });
  /* ?auto=1: يفتح نافذة الطباعة/الحفظ على طول — عرض فوري بضغطة واحدة */
  if (/[?&]auto=1/.test(location.search) && cart.length) {
    setTimeout(function () { try { window.print(); } catch (e) {} }, 600);
  }
})();
