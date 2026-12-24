/* التحليلات مش بتتحمّل مع أول رسم الصفحة: بتتنفّذ أول ما المستخدم يعمل حاجة
   حقيقية (لمسة، ضغطة، تمرير، كتابة)، أو بعد 8 ثواني لو مفيش تفاعل خالص.
   كده الخيط الرئيسي بيفضل فاضي للصفحة نفسها، ومفيش أي تغيير في الشكل. */
(function () {
  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    var a = document.createElement('script');
    a.src = '/js/analytics.config.js?v=da27862c';
    a.async = false;
    a.onload = function () {
      var b = document.createElement('script');
      b.src = '/js/analytics.js?v=d97939a1';
      b.async = false;
      document.head.appendChild(b);
    };
    document.head.appendChild(a);
  }
  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(function (ev) {
    window.addEventListener(ev, load, { once: true, passive: true });
  });
  setTimeout(load, 8000);
})();
