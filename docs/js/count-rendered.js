/* عدد الأصناف في صفحة القسم — كان سكربت inline وCSP بيمنعه، فنقلناه ملف خارجي.
   بيعدّ الكروت الظاهرة ويحدّث النص، وبيعيد العدّ بعد أي إعادة رسم للشبكة. */
(function () {
  function paint() {
    var n = document.querySelectorAll('main article.card').length;
    if (!n) return;
    var els = document.querySelectorAll('[data-n-rendered]');
    /* جمع العدد بالعربي: من ٣ لـ١٠ «أصناف»، وغير كده «صنف» */
    var word = (n >= 3 && n <= 10) ? 'أصناف' : 'صنف';
    for (var i = 0; i < els.length; i++) els[i].textContent = n + ' ' + word;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint);
  else paint();
  window.addEventListener('load', paint);
  var tries = 0;
  var t = setInterval(function () { paint(); if (++tries > 6) clearInterval(t); }, 400);
  var grid = window.__drazGridRender;
  if (typeof grid === 'function') {
    window.__drazGridRender = function () { try { grid.apply(this, arguments); } catch (e) {} paint(); };
  }
})();
