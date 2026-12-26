/* (٢٦/١٢) حارس الصفحة البديلة — كان inline وكان الـCSP بيرفضه.
   دلوقتي ملف خارجي مسموح بـ'self'، من غير أي unsafe-inline. */
(function () {
  var t = setTimeout(function () {
    try {
      var f = document.getElementById('draz-fallback');
      if (!f) return;
      var h = document.querySelector('header');
      var n = ((document.body && document.body.innerText) || '').replace(/\s+/g, ' ').trim();
      if (!h || n.length < 200) { f.style.display = 'block'; }
    } catch (e) {}
  }, 5000);
  window.addEventListener('load', function () { clearTimeout(t); });
})();
