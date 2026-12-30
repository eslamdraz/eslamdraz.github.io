/* النسخة الاحتياطية — مفيش سيرفر هنا. الطلب بيروح واتساب.
   مولّد آليًا من tools/mirror.py — متعدّلوش باليد. */
(function () {
  if (window.__DRAZ_MIRROR_SHIM) return;
  window.__DRAZ_MIRROR_SHIM = 1;
  window.__DRAZ_MIRROR = true;
  var WA = 'https://wa.me/201044880824';
  var of = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/api/order') === -1) return of.apply(this, arguments);
    var text = 'السلام عليكم، عايز أطلب من دراز للتجارة (النسخة الاحتياطية).';
    try {
      var b = init && init.body ? JSON.parse(init.body) : null;
      var lines = [];
      if (b && b.items && b.items.length) {
        for (var k = 0; k < b.items.length; k++) {
          var it = b.items[k] || {};
          lines.push('• ' + (it.name || it.n || '') + ' — ' + (it.qty || it.q || 1));
        }
      }
      if (b && (b.total || b.sum)) lines.push('الإجمالي: ' + (b.total || b.sum));
      if (lines.length) text = 'السلام عليكم، عايز أطلب:\n' + lines.join('\n');
    } catch (e) {}
    try { window.open(WA + '?text=' + encodeURIComponent(text), '_blank'); } catch (e) {}
    return Promise.resolve(new Response(JSON.stringify({
      ok: false,
      error: 'دي النسخة الاحتياطية — طلبك اتفتح على واتساب.'
    }), { status: 400, headers: { 'content-type': 'application/json' } }));
  };
})();
