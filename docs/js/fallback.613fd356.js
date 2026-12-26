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

/* (٢٦/١٢ — إسلام) حارس صور الكروت: أي صورة تفشل أو تفضل فاضية بتتحول لصورة اللوجو،
   فمفيش كارت بيبان أبيض لا مع كاش قديم ولا شبكة بطيئة ولا ملف ناقص.
   وكمان أول كروت في الشاشة بتتحمل فورًا، والباقي بس هو اللي lazy. */
(function () {
  var LOGO = '/assets/logo-draz-2026-384.webp';
  function swap(img) {
    if (!img || img.getAttribute('data-draz-ph') === '1') return;
    img.setAttribute('data-draz-ph', '1');
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    img.setAttribute('src', LOGO);
    if (img.className.indexOf('is-placeholder') < 0) img.className += ' is-placeholder';
    img.style.opacity = '1';
  }
  function check(img) {
    if (!img || img.tagName !== 'IMG') return;
    if (img.getAttribute('data-draz-ph') === '1') return;
    var src = img.getAttribute('src'), ss = img.getAttribute('srcset');
    if ((!src || !src.trim()) && (!ss || !ss.trim())) { swap(img); return; }
    if (img.complete && img.naturalWidth === 0) { swap(img); return; }
    if (!img.getAttribute('data-draz-guard')) {
      img.setAttribute('data-draz-guard', '1');
      img.addEventListener('error', function () { swap(img); });
      /* (٢٦/١٢ — إسلام) الصورة بتظهر بفيد خفيف لما تحمّل، عشان مفيش قفزة بصرية.
         تايلات الأقسام مستثناة: البلاسهولدر بتاعها على الصورة نفسها، فالفيد كان
         بيخفيها هي كمان ويسيب التايل فاضي. */
      var isTile = !!(img.closest && img.closest('.cat-tile'));
      if (!img.complete && !isTile) {
        img.style.transition = 'opacity .25s ease';
        img.style.opacity = '0';
        img.addEventListener('load', function () { img.style.opacity = '1'; });
        setTimeout(function () { img.style.opacity = '1'; }, 6000);
      }
    }
  }
  function scan(root) {
    var imgs = (root || document).querySelectorAll ? (root || document).querySelectorAll('img') : [];
    for (var i = 0; i < imgs.length; i++) check(imgs[i]);
  }
  function eagerFirst() {
    var imgs = document.querySelectorAll('.card .card-media img, .card img');
    /* (٢٦/١٢) تايلات الأقسام: أول ٤ تايلز تحمّل فورًا بدل ما تفضل فاضية */
    var tiles = document.querySelectorAll('.cat-tile img');
    for (var k = 0; k < tiles.length && k < 4; k++) {
      tiles[k].setAttribute('loading', 'eager');
      tiles[k].setAttribute('fetchpriority', 'high');
    }
    for (var i = 0; i < imgs.length && i < 8; i++) {
      imgs[i].setAttribute('loading', 'eager');
      imgs[i].setAttribute('fetchpriority', 'high');
    }
  }
  function boot() {
    eagerFirst();
    scan(document);
    try {
      if (window.MutationObserver) {
        new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var add = muts[i].addedNodes || [];
            for (var j = 0; j < add.length; j++) {
              var n = add[j];
              if (n.nodeType === 1) { if (n.tagName === 'IMG') check(n); else scan(n); }
            }
          }
        }).observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
    window.addEventListener('load', function () {
      scan(document);
      setTimeout(function () { scan(document); }, 2500);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
