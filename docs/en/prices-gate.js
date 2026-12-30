/* (٣٠/١٢) بوابة الأسعار للصفحات الإنجليزية — بقت تقرا السعر الحيّ مش المبكوك.
   قبل كده: كانت بتفتح/تقفل ظهور السعر بس، والرقم نفسه كان سعر البناء —
   يعني لو الشيت اتغيّر، الإنجليزي يفضل بالسعر القديم لحد النشرة الجاية.
   دلوقتي: نفس مصدر العربي (/api/prices). الرقم الظاهر و JSON-LD بيتحدّثوا من
   الخريطة. لو النداء فشل أو الرد أقدم من ٤٥ دقيقة: السعر يفضل مخفي —
   نفس قرار إسلام «سعر قديم معروض = وعد غلط» (مفيش fallback للسعر المبكوك).
   لو للصنف أكتر من سعر في الخريطة (مقاسات/وحدات): منلمسش الرقم — الحالة
   الغامضة تفضل على الحياد بدل ما نعرض رقم غلط. */
(function () {
  var MAX_AGE_MIN = 45;
  var root = document.documentElement;

  function setOk(on) {
    try {
      if (on) root.classList.add('prices-ok');
      else root.classList.remove('prices-ok');
    } catch (e) {}
  }

  function slugFromPath() {
    var m = String(location.pathname || '').match(/\/en\/p\/([^\/]+)\/?/);
    return m ? m[1] : '';
  }

  function fmt(n) {
    try { return Number(n).toLocaleString('en-US'); } catch (e) { return String(n); }
  }

  function pricesFor(items, slug) {
    var out = [];
    if (!items || !slug) return out;
    for (var k in items) {
      if (!Object.prototype.hasOwnProperty.call(items, k)) continue;
      if (String(k).split('|')[0] !== slug) continue;
      var p = Number(items[k] && items[k].p);
      if (isFinite(p) && p > 0 && out.indexOf(p) === -1) out.push(p);
    }
    return out;
  }

  function updateJsonLd(p) {
    var list = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < list.length; i++) {
      try {
        var data = JSON.parse(list[i].textContent);
        var nodes = [data];
        if (data && data['@graph'] && data['@graph'].length) nodes = data['@graph'];
        var touched = false;
        for (var n = 0; n < nodes.length; n++) {
          var node = nodes[n];
          if (!node || typeof node !== 'object') continue;
          var offers = node.offers;
          var arr = Object.prototype.toString.call(offers) === '[object Array]' ? offers : (offers ? [offers] : []);
          for (var o = 0; o < arr.length; o++) {
            if (arr[o] && typeof arr[o] === 'object' && 'price' in arr[o]) {
              arr[o].price = p;
              if (!arr[o].priceCurrency) arr[o].priceCurrency = 'EGP';
              touched = true;
            }
          }
        }
        if (touched) list[i].textContent = JSON.stringify(data);
      } catch (e) {}
    }
  }

  function applyPrice(p) {
    var els = document.querySelectorAll('.card-price .amount, #pdp-price, #bar-price');
    for (var i = 0; i < els.length; i++) els[i].textContent = fmt(p);
    updateJsonLd(p);
    try { window.__drazEnPrice = p; } catch (e) {}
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
        var fresh = Number.isFinite(age) && age <= MAX_AGE_MIN;
        setOk(fresh);
        if (!fresh) return;
        var found = pricesFor(d.items, slugFromPath());
        if (found.length === 1) applyPrice(found[0]);
        else { try { window.__drazEnPrice = found.length ? 'ambiguous:' + found.join('/') : 'none'; } catch (e) {} }
      })
      .catch(function () { clearTimeout(t); setOk(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
