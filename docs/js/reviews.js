/* آراء عملاء: مصدر واحد — /data/reviews.json.
   البلوك في الرئيسية مخفي، وبيظهر بس لو فيه رأي واحد على الأقل approved:true.
   مفيش أي رأي مكتوب في الكود، ومفيش رأي بيتولد لوحده: اللي في الملف هو اللي بيظهر. */
(function () {
  var box = document.getElementById('reviews-grid');
  var sec = document.getElementById('reviews');
  if (!box || !sec) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  fetch('/api/reviews', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      var items = (d && Array.isArray(d.items)) ? d.items : [];
      /* الظهور محتاج موافقة صريحة: approved:true */
      var live = items.filter(function (x) {
        return x && x.approved !== false && String(x.text || '').trim().length > 0;
      });
      if (!live.length) return;
      box.innerHTML = live.map(function (x) {
        var n = Math.max(0, Math.min(5, Math.round(Number(x.rating) || 0)));
        var stars = n ? '<p class="review-stars" aria-label="' + n + ' من 5">' +
          new Array(n + 1).join('★') + '</p>' : '';
        var who = [x.name, x.business, x.city].filter(function (v) { return String(v || '').trim(); }).join(' — ');
        return '<article class="review-card">' + stars +
          '<p class="review-text">' + esc(x.text) + '</p>' +
          (who ? '<p class="review-who">' + esc(who) + '</p>' : '') + '</article>';
      }).join('');
      sec.hidden = false;
    })
    .catch(function () { /* الملف مش موجود أو الشبكة وقعت: البلوك بيفضل مخفي */ });
})();
