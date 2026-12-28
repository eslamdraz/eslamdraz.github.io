/* (٢٨/١٢ ٨:٢٠ص) بوابة الأسعار للصفحات الإنجليزية.
   السبب: صفحات /en/ مفيهاش app.js، فمفيش أي حاجة بتتأكد من عمر الأسعار —
   وكانت بتعرض ٢٦/٢٦ سعر حتى لو الرد قديم (نفس عيب إسلام على نسخة تانية).
   المنطق نفس العربي: الأسعار مخفية افتراضيًا في CSS، والكشف بس لو
   /api/prices رد بتاريخ عمره ≤ ٤٥ دقيقة. أي فشل = تفضل مخفية (اتجاه آمن). */
(function () {
  var MAX_AGE_MIN = 45;
  function setOk(on) {
    try {
      var h = document.documentElement;
      if (on) h.classList.add('prices-ok'); else h.classList.remove('prices-ok');
    } catch (e) {}
  }
  function run() {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
    fetch('/api/prices', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        clearTimeout(t);
        if (!d || !d.ok) { setOk(false); return; }
        var iso = d.at || d.fallback_at || null;
        var age = iso ? (Date.now() - Date.parse(iso)) / 60000 : Infinity;
        setOk(Number.isFinite(age) && age <= MAX_AGE_MIN);
      })
      .catch(function () { clearTimeout(t); setOk(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
