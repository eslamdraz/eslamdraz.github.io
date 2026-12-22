/* Turnstile: المكان الوحيد اللي بيركّب الودجت ويقرا التوكن.
   أي صفحة عايزة التحقق بتحط <div class="cf-turnstile" data-sitekey="..."></div>
   وتحمّل الملف ده — ممنوع أي صفحة تضيف سكربت Turnstile بنفسها أو تنادي render،
   عشان مايحصلش تاني إن صفحة تتصلح وصفحة تتساب على طريقة قديمة. */
(function () {
  var API = 'https://challenges.cloudflare.com/turnstile/v0/api.js?hl=ar';
  var loading = false;
  var ready = false;

  function slot() { return document.querySelector('.cf-turnstile[data-sitekey]'); }
  function isReady() { return !!(window.turnstile && typeof window.turnstile.getResponse === 'function'); }

  /* تركيب الودجت: بنحمّل سكربت كلاودفلير مرة واحدة بس، وهو بيرسم الودجت
     على أي div عنده class="cf-turnstile" و data-sitekey (الطريقة الرسمية). */
  function ensure() {
    if (isReady()) { ready = true; return; }
    if (ready || loading || !slot()) return;
    loading = true;
    var s = document.createElement('script');
    s.src = API;
    s.async = true;
    s.defer = true;
    s.onload = function () { loading = false; ready = isReady(); };
    s.onerror = function () { loading = false; };
    document.head.appendChild(s);
  }

  function token() {
    try { return isReady() ? (window.turnstile.getResponse() || '') : ''; } catch (e) { return ''; }
  }

  function reset() {
    try { if (isReady()) window.turnstile.reset(); } catch (e) {}
  }

  function wait(ms) {
    var until = Date.now() + (ms || 6000);
    return new Promise(function (resolve) {
      (function loop() {
        var t = token();
        if (t) return resolve(t);
        if (Date.now() >= until) return resolve('');
        setTimeout(loop, 250);
      })();
    });
  }

  /* توكن طازة لحظة الإرسال: تصفير + انتظار توكن فعلي. لو ما طلعش، بيرجع فاضي
     والسيرفر هو اللي يقرر — ما بنحبسش عميل حقيقي على نت بطيء. */
  function fresh(ms) { reset(); return wait(ms); }

  window.DRAZ_TS = { ensure: ensure, token: token, reset: reset, wait: wait, fresh: fresh };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensure);
  else ensure();
})();
