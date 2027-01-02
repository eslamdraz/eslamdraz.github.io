/* DRAZ FOR TRADE — analytics (GA4 + Meta Pixel). No deps.
   Every event goes through drazTrack(name, params). Names are GA4 names;
   the Meta equivalent is mapped in FB_MAP below.

   التحميل مؤجّل: أكواد التتبع (gtag/fbq) وطوابيرها بتتعرّف فورًا زي الأول،
   لكن ملفات الشبكة (gtag.js و fbevents.js — حوالي ٢٨٠ كيلو) مش بتتحمّل غير
   بعد أول تفاعل حقيقي (لمس/ضغط/تمرير) أو بعد مؤقت احتياطي. أي حدث بيحصل قبل
   كده بيتخزن في الطابور وبيتبعت لما الملفات تحمّل — فمفيش حدث بيضيع. */
(() => {
  'use strict';
  const cfg = window.DRAZ_ANALYTICS_CONFIG || {};
  const envMeta = document.querySelector('meta[name="draz-env"]');
  const env = envMeta ? envMeta.getAttribute('content') : 'prod';
  const debug = env === 'staging';
  const log = [];

  const hasGA = /^G-[A-Z0-9]{4,}$/i.test(cfg.ga4 || '');
  const hasFB = /^\d{8,}$/.test(cfg.pixel || '');
  const FB_MAP = {
    view_item: 'ViewContent',
    add_to_cart: 'AddToCart',
    begin_checkout: 'InitiateCheckout',
    generate_lead: 'Lead',
    purchase: 'Purchase',
    quote_request: 'Lead',
    whatsapp_click: 'Contact'
  };

  /* ---------- الأكواد والطوابير: فورًا، من غير أي طلب شبكة ---------- */
  if (hasGA) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4, debug ? { debug_mode: true } : {});
  }
  if (hasFB) {
    /* نفس تعريف السنابيت الرسمي، بس من غير إدخال ملف الشبكة */
    (function (f, n) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    })(window);
    window.fbq('init', cfg.pixel);
    /* (٢٦/١٢) PageView من الطابور الرسمي بعد init مباشرة، من غير currency ولا
       value: ميتا كانت بترفض باراميتر العملة على PageView («Invalid parameter
       format for currency») فماكانش بيطلع أي طلب facebook.com/tr خالص. */
    window.fbq('track', 'PageView');
  }

  /* ---------- ملفات الشبكة: بعد أول تفاعل أو مؤقت احتياطي ---------- */
  const LOAD_AFTER_MS = 9000;
  let tagsLoaded = false;
  /* net: نتيجة تحميل ملفات الشبكة — بتتقرأ في وضع الستيجننج بس (selfcheck) */
  const net = { ga: 'not-requested', fb: 'not-requested' };
  let fbPvSent = false;
  function loadTags() {
    if (tagsLoaded) return;
    tagsLoaded = true;
    try {
      if (hasGA) {
        const s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4);
        s.onload = () => { net.ga = 'loaded'; selfcheck(); };
        s.onerror = () => { net.ga = 'blocked-or-failed'; selfcheck(); };
        document.head.appendChild(s);
      }
      loadFB();
    } catch (e) { /* التحليلات ما تكسرش الصفحة */ }
  }
  /* (٣١/١٢) بيكسل ميتا لوحده بيتحمّل بدري — PageView لازم يتبعت مع الزيارة نفسها،
     مش مع أول تفاعل. جوجل (gtag) بيفضل مؤجّل لحد أول تفاعل زي ما هو. */
  let fbLoaded = false;
  function loadFB() {
    if (fbLoaded || !hasFB) return;
    fbLoaded = true;
    try {
      const t = document.createElement('script');
      t.async = true;
      t.src = 'https://connect.facebook.net/en_US/fbevents.js';
      t.onload = () => {
        net.fb = 'loaded';
        /* الـPageView سايبه في الطابور الرسمي (اتنادى بعد init فوق) — الإرسال هنا
           كان بيطلع بلا طلب tr وبعت PageView مرتين في تجارب ٢٦/١٢. */
        selfcheck();
      };
      t.onerror = () => { net.fb = 'blocked-or-failed'; selfcheck(); };
      document.head.appendChild(t);
    } catch (e) { /* ما تكسرش الصفحة */ }
  }
  const TRIGGERS = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'];
  function onFirst() {
    TRIGGERS.forEach(ev => window.removeEventListener(ev, onFirst, true));
    loadTags();
  }
  TRIGGERS.forEach(ev => window.addEventListener(ev, onFirst, { passive: true, capture: true }));
  /* احتياطي: لو العميل ما تفاعلش خالص، الصفحة بتتحسب برضه — بس بعد ما الصفحة
     تخلص تحميل وتبقى فاضية من الشغل، عشان ملفات التتبع ما تزاحمش الرندر ولا
     تزوّد وقت الحجب على المعالج. الأحداث اللي بتحصل قبل كده بتستنى في الطابور. */
  function idleLoad() {
    if ('requestIdleCallback' in window) requestIdleCallback(loadTags, { timeout: 4000 });
    else setTimeout(loadTags, 1200);
  }
  if (document.readyState === 'complete') idleLoad();
  else window.addEventListener('load', idleLoad, { once: true });
  setTimeout(loadTags, LOAD_AFTER_MS);
  /* البيكسل: أول وقت فاضي بعد ما الصفحة تتوفر — قبل أي تفاعل */
  if (hasFB) {
    if ('requestIdleCallback' in window) requestIdleCallback(loadFB, { timeout: 2000 });
    else setTimeout(loadFB, 1200);
  }

  /* ---------- فحص ذاتي: على الستيجننج بس ----------
     بيكتب حالة التتبع في عنصر مخفي عشان نقدر نتأكد من غير ما نفتح الكونسول. */
  function selfcheck() {
    if (!debug || !document.body) return;
    try {
      let el = document.getElementById('draz-analytics-selfcheck');
      if (!el) {
        el = document.createElement('div');
        el.id = 'draz-analytics-selfcheck';
        /* على الستيجننج بس: شريط صغير ظاهر عشان نقدر نقراه بالعين وأدوات القراءة */
        el.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:2147483647;' +
          'background:#ffe97a;color:#000;font:11px/1.4 monospace;padding:4px;' +
          'direction:ltr;text-align:left;max-height:40vh;overflow:auto';
        document.body.appendChild(el);
      }
      el.textContent = JSON.stringify({
        env, hasGA, hasFB, ga4: cfg.ga4 || '', pixel: cfg.pixel || '',
        tagsLoaded, net, dataLayer: (window.dataLayer || []).length,
        fbqQueue: (window.fbq && window.fbq.queue ? window.fbq.queue.length : -1),
        events: log.map(r => r.name)
      });
    } catch (e) { /* ما تكسرش الصفحة */ }
  }
  if (debug) setInterval(selfcheck, 1000);

  function track(name, params) {
    params = params || {};
    const rec = { name, params, at: new Date().toISOString() };
    log.push(rec);
    selfcheck();
    try {
      if (hasGA && window.gtag) {
        const p = Object.assign({}, params);
        if (debug) p.debug_mode = true;
        window.gtag('event', name, p);
      }
      const fbName = FB_MAP[name];
      if (hasFB && window.fbq && fbName) {
        /* (٢٦/١٢) currency/value على أحداث الشراء بس — PageView/ViewContent/Lead
           مش بياخدوا عملة، وأي باراميتر عملة غلط بيوقف الإرسال عند ميتا. */
        const MONEY = { AddToCart: 1, InitiateCheckout: 1, Purchase: 1 };
        const p = {};
        if (MONEY[fbName]) {
          /* (٣١/١٢) العملة نص ثابت "EGP" بالحرف، والقيمة رقم عشري موجب — أي نص
             منسّق ("1,150 جنيه") كان بيطلع NaN وميتا بترفضه. */
          /* (٢/١) ميتا: العملة ما تتبعتش لوحدها أبدًا. كان بيتبعت currency='EGP'
             من غير value لما القيمة صفر أو مش موجودة، فميتا تطبع في الكونسول
             «Invalid currency-parameter format» وترفض الحدث. دلوقتي الاتنين
             بيتبعتوا مع بعض أو مايتبعتوش خالص. */
          const v = Number(String(params.value == null ? '' : params.value).replace(/[^0-9.\-]/g, ''));
          if (Number.isFinite(v) && v > 0) {
            p.currency = 'EGP';
            p.value = Math.round(v * 100) / 100;
          }
        }
        if (params.item_id) p.content_ids = [String(params.item_id)];
        if (params.item_name) p.content_name = params.item_name;
        p.content_type = 'product';
        if (params.quantity) p.num_items = params.quantity;
        if (cfg.metaTestEventCode) window.fbq('track', fbName, p, { test_event_code: cfg.metaTestEventCode });
        else window.fbq('track', fbName, p);
      }
    } catch (e) { /* never break the page for analytics */ }
  }

  window.drazAnalytics = { track, log, env, debug, loadTags, ready: { ga4: hasGA, pixel: hasFB } };
})();
