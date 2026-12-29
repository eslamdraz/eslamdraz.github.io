/* رصد أخطاء المتصفح — بيتبعت أول ٥ أخطاء في الصفحة، من غير أي بيانات عميل.
   الهدف: نعرف إن حاجة اتكسرت عند العميل قبل ما يتصل أو يسيب الموقع. */
(function () {
  try {
    /* (٢١/١٢) errguard.js بقى المصدر الوحيد للحارس وبيتحمّل في كل صفحة.
       لو حمّل قبالي، ما نركّبش نسخة تانية (وإلا كل خطأ يتسجل مرتين). */
    if (window.__drazErrGuard) return;
    window.__drazErrGuard = 1;
    var sent = 0, seen = {};
    /* (٢١/١٢) خطأ «Script error.» بييجي من سكربت خارجي والمتصفح بيرفض يقول اسمه
       أو رقم السطر (cross-origin). بدل ما نسيب السجل أعمى، بنسجل أسماء النطاقات
       الخارجية اللي محمّلة في الصفحة وقت الخطأ — دي المرشحين الوحيدين. */
    function thirdParty() {
      try {
        var hosts = [];
        var ss = document.querySelectorAll('script[src]');
        for (var i = 0; i < ss.length && hosts.length < 5; i++) {
          var src = ss[i].src || '';
          if (!src) continue;
          var m = /^https?:\/\/([^\/]+)/.exec(src);
          if (!m) continue;
          if (m[1] === location.hostname) continue;
          if (hosts.indexOf(m[1]) < 0) hosts.push(m[1]);
        }
        return hosts.join(', ');
      } catch (e) { return ''; }
    }
  /* (٢٢/١٢) أول ٣ أسطر من الستاك بتتبعت مع الرسالة، والرسالة نفسها بتتبعت
     بالحرف زي ما المتصفح قالها (اسم الخاصية جوّاها). السبب: إنذار /p/coasters/
     وصل من غير اسم الخاصية، فاضطرينا نخمّن. */
  function withStack(msg, st) {
    var m = String(msg || '');
    var s = String(st || '');
    if (!s) return m.slice(0, 300);
    var lines = s.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (lines.length && lines[0].indexOf(m) === 0) lines = lines.slice(1);
    var frames = lines.slice(0, 3).map(function (x) { return x.replace(/^at\s+/, '').slice(0, 70); });
    if (!frames.length) return m.slice(0, 300);
    var tail = ' ⟵ ' + frames.join(' ⟵ ');
    return (m + tail).slice(0, 300);
  }
    function report(msg, src, line, col, st) {
      if (sent >= 5 || !msg) return;
      var key = String(msg).slice(0, 120) + '|' + (line || 0);
      if (seen[key]) return;
      seen[key] = 1; sent++;
      var where = String(src || '');
      if (!where || where === 'undefined') {
        var tp = thirdParty();
        where = tp ? ('third-party: ' + tp) : 'third-party: (none loaded)';
      }
      try {
        var body = JSON.stringify({
          msg: withStack(msg, st),
          src: where.slice(0, 200),
          line: Number(line) || 0,
          col: Number(col) || 0,
          page: location.pathname
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/js-error', new Blob([body], { type: 'application/json' }));
        } else {
          fetch('/api/js-error', { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
        }
      } catch (e) {}
    }
    window.addEventListener('error', function (e) {
      /* أخطاء تحميل الصور/الملفات مش أخطاء JS — بنسيبها */
      if (e && e.target && e.target !== window && e.target.tagName) return;
      report(e && e.message, e && e.filename, e && e.lineno, e && e.colno, e && e.error && e.error.stack);
    }, true);
    window.addEventListener('unhandledrejection', function (e) {
      var r = e && e.reason;
      report('unhandledrejection: ' + (r && (r.message || r)), '', 0, 0, r && r.stack);
    });
  } catch (e) {}
})();

/* helpers الواتساب: معرّفين قبل أي رندر للكروت */
window.drazWaSvg = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.02c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.48-.72-2.95-1.16-4.8-4.22-4.94-4.42-.14-.2-1.17-1.56-1.17-2.98 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36.2 0 .39.01.56.01.18 0 .42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.09.2-.14.32-.28.49-.14.17-.29.38-.42.51-.14.14-.28.29-.12.57.16.28.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.16-.19.7-.81.88-1.09.19-.28.38-.23.64-.14.26.09 1.65.78 1.94.92.28.14.47.21.54.33.07.12.07.68-.17 1.36z"/></svg>';
window.drazWaCard = function (it) { return 'https://wa.me/201044880824?text=' + encodeURIComponent('السلام عليكم، عايز أطلب: ' + it.n + ' من موقع دراز للتجارة.'); };

/* DRAZ FOR TRADE — storefront JS (vanilla, no deps) */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const WA = '201044880824';
  const KEY = 'draz_cart_v2';
  // صور المنتجات الحالية: أي سلة قديمة مخزنة عند العميل فيها اسم صورة قديم بتتعرض بصورتها الحالية
  const IMGMAP = window.DrazImg || {};
  /* بعض العائلات ليها صورة مختلفة لكل مقاس (زي الشفاطات): الأولوية للمقاس */
  const IMGVAR = window.DrazImgVar || {};
  const imgName = i => {
    const vi = (i.vi !== undefined && i.vi !== null) ? i.vi : i.v;
    const key = (vi !== undefined && vi !== null) ? i.s + '|' + vi : '';
    return (key && IMGVAR[key]) || IMGMAP[i.s] || i.img;
  };
  /* أصناف الطباعة ملهاش صورة منتج، فبنحط مربع محايد بدل صورة مكسورة */
  const thumb = (i, sz) => imgName(i)
    ? withWebp(imgName(i), `<img src="${imgUrl(imgName(i), 400)}" alt="" width="${sz}" height="${sz}"${NOIMG} loading="lazy">`)
    : `<span class="line-ph" aria-hidden="true" style="width:${sz}px;height:${sz}px"><svg viewBox="0 0 24 24" width="${Math.round(sz/2)}" height="${Math.round(sz/2)}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg></span>`;
  // panel items keep their own uploaded image path (/img/<id>); site assets use a base name
  /* (٢٦/١٢ — إسلام) مسار صورة مطلق من غير امتداد كان بيرجع زي ما هو → 404 → كارت أبيض
     (زي «أكياس سلوفان» و«واحد عين»). دلوقتي بنكمّل نسخة العرض الموجودة على القرص. */
  const imgUrl = (name, w) => {
    const n = name || '';
    if (/^\//.test(n)) return /\.(webp|jpe?g|png|avif|svg)$/i.test(n) ? n : n + '-' + w + '.webp';
    return '/assets/' + n + '-' + w + '.webp';
  };
  /* وصف الصورة للقارئ وللبيع: صورة الكوباية المطبوعة بشعار DRAZ بتحل محل صورة
     المخزون لكل كوبايات الكرتون السبعة. */
  const webpAssets = new Set(['/assets/cup-paper-real-draz.jpg','/assets/hinged-box-size-8-real.jpg','/assets/holder-2-real-v2.jpg','/assets/stretch-film-real.jpg']);
  const withWebp = (name, html) => webpAssets.has(name)
    ? `<picture><source type="image/webp" srcset="${name.replace(/\.jpg$/,'.webp')}">${html}</picture>`
    : html;
  const IMG_ALT = { 'hinged-box-rect-250': 'علبة بلاستيك شفافة مستطيلة بغطاء مفصلي، سعة 250cc',
                   'tk-paper-cups': 'كوباية كرتون بيضاء مطبوعة بشعار DRAZ بغطاء أسود',
                   'plastic-lids-paper-cups': 'أغطية بلاستيك سوداء لكوبايات الكرتون' };
  /* الوصف بياخد المقاس بس من اسم المقاس، مش الاسم كله مكرر */
  /* وصف خاص بمقاس واحد لما الصورة تخص مقاس معين */
  const IMG_ALT_VAR = { 'hinged-box-round|1': 'علبة بلاستيك شفافة مدورة بغطاء مفصلي، سعة 250cc',
                        'hinged-box-rect-250|0': 'علبة بلاستيك شفافة مستطيلة بغطاء مفصلي، سعة 250cc' };
  const ALT_STRIP = /^(?:أكواب ورقية تيك أواي — |غطاء بلاستيك لكوبايات كرتون\s*)/;
  const imgAlt = (it) => (IMG_ALT_VAR[it.s + '|' + (it.vi || 0)]
    ? IMG_ALT_VAR[it.s + '|' + (it.vi || 0)]
    : (IMG_ALT[it.s] ? IMG_ALT[it.s] + (it.chip ? ' — ' + it.chip : '') : (it.n || '')));
  /* الصورة اللي ما تحمّلتش بنشيلها ونحط علامة noimg. زمان كان ده onerror مكتوب
     في الـHTML، وسياسة الأمان (CSP) بتمنع الأكواد المكتوبة جوه الوسم، فبقى
     مستمع واحد على الصفحة كلها — نفس النتيجة من غير ما السياسة توقفه. */
  const NOIMG = ' data-noimg="1"';
  document.addEventListener('error', (ev) => {
    const t = ev.target;
    /* اي صورة ما حمّلتش (كارت، صفحة صنف، سلة): بنشيل الصورة خالص وبنحط العلامة
       على الحاوية، عشان أيقونة الصورة المكسورة ما تظهرش في الركن. */
    if (t && t.tagName === 'IMG' && t.classList.contains('noimg') === false) {
      t.removeAttribute('src');
      t.removeAttribute('srcset');
      t.classList.add('noimg');
      t.style.display = 'none';
      if (t.parentElement) t.parentElement.classList.add('has-noimg');
    }
  }, true);
  const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  /* الأرقام الكسرية (سعر القطعة ٢٫٨ جنيه مثلاً) بتظهر بكسرها، عشان اللي العميل
     يشوفه يبقى نفس اللي اتسجل في الطلب بالظبط */
  const money = n => {
    const v = Number(n) || 0;
    return nf.format(Math.abs(v - Math.round(v)) > 1e-9 ? Math.round(v * 100) / 100 : Math.round(v));
  };
  /* قاعدة التقريب: القرش هو أصغر وحدة. بنقرّب مجموع السطر لقرشين، وبنجمع السطور
     المقرّبة. الإجمالي بيتعرض من غير كسور لو رقم صحيح (الأسعار كلها أعداد صحيحة)،
     وبقرشين لو فيه كسر حقيقي. سعر الوحدة نفسه ما بيتقرّبش أبدًا. */
  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const nf2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  /* العرض: الأعداد الصحيحة من غير كسور (1,630)، وأي كسر حقيقي بيتعرض بقرشين (7.50).
     الحساب نفسه ما اتغيرش: round2 لسه بتقرّب القرش. */
  const money2 = n => { const v = round2(n); return Number.isInteger(v) ? nf.format(v) : nf2.format(v); };
  /* زرار واتساب في الهيدر: نفس الرقم التجاري، والرسالة بتاخد سياق الصفحة اللي العميل فيها */
  (() => {
    const a = document.querySelector('a.header-wa');
    if (!a) return;
    const head = 'السلام عليكم، عايز أستفسر عن ';
    const tail = ' من موقع دراز للتجارة.';
    let what = '';
    const pdp = document.getElementById('pdp-data');
    if (pdp) { try { what = (JSON.parse(pdp.textContent) || {}).name || ''; } catch (e) { what = ''; } }
    if (!what && /^\/print\/?/.test(location.pathname)) what = 'أسعار الطباعة';
    if (!what) return;
    a.href = 'https://wa.me/201044880824?text=' + encodeURIComponent(head + what + tail);
  })();
  const ORDER_KEY = 'draz_order_no';
  const track = (n, p) => { try { if (window.drazAnalytics) window.drazAnalytics.track(n, p); } catch (e) {} };
  function orderNo() {
    try {
      let n = sessionStorage.getItem(ORDER_KEY);
      if (!n) {
        const d = new Date();
        const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        let rnd = '';
        const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        for (let i = 0; i < 4; i++) rnd += abc[Math.floor(Math.random() * abc.length)];
        n = 'DRZ-' + ymd + '-' + rnd;
        sessionStorage.setItem(ORDER_KEY, n);
      }
      return n;
    } catch (e) { return 'DRZ-000000-0000'; }
  }

  /* ---------------- order intake (server side: /api/order) ---------------- */
  // المفاتيح بقت على السيرفر. المتصفح بيبعت الطلب لـ/api/order والرد هو الحقيقة.
  /* MIRROR: النسخة الاحتياطية — مفيش سيرفر، الطلب بيروح واتساب على طول */
  window.__DRAZ_MIRROR = true;
  const ORDER_API = '/api/order';
  /* وقت ما الصفحة فتحت: السيرفر بيرفض نموذج اتعبّى في أقل من ١.٥ ثانية */
  /* عدّاد السرعة بيبدأ من أول تفاعل حقيقي مع الفورم، مش من تحميل الصفحة:
     الأوتوفيل بيملا الاسم والرقم في أقل من ثانية، وكان بيتحسب روبوت. */
  let FORM_T0 = 0;
  const markT0 = () => { if (!FORM_T0) FORM_T0 = Date.now(); };
  ['pointerdown', 'keydown', 'focusin', 'input'].forEach(ev =>
    document.addEventListener(ev, markT0, { once: true, capture: true }));

  /* معرّف الإرسال: بيتولد لكل سلة، وبيتبعت مع الطلب.
     السيرفر بيستخدمه عشان يفرق بين «نفس الطلب اتبعت مرتين» (نفس المعرّف:
     ضغطة تانية أو إعادة محاولة بعد قطع النت) و«طلب جديد» (معرّف جديد:
     العميل عدّل السلة أو طلب تاني فعلًا). */
  const SUB_KEY = 'draz_sub';
  function subId() {
    let v = '';
    try { v = sessionStorage.getItem(SUB_KEY) || ''; } catch (e) {}
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(v)) {
      v = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
      try { sessionStorage.setItem(SUB_KEY, v); } catch (e) {}
    }
    return v;
  }
  function newSubId() { try { sessionStorage.removeItem(SUB_KEY); } catch (e) {} return subId(); }

  /* ---- تأكيد إن اللي بيبعت مش روبوت (Cloudflare Turnstile) ----
     الودجت بتحمّل مع الصفحة مش عند الضغط، فالتوكن بيكون جاهز والعميل بيكمّل
     بياناته. عند الإرسال بنستنى ٦ ثواني بالكتير لو لسه مش جاهز، وبعدها بنبعت
     من غير توكن والسيرفر هو اللي يقرر — ما بنحبسش عميل حقيقي على نت بطيء. */
  /* الودجت بتركّب من ملف turnstile المستقل: هو اللي بيحمّل سكربت كلاودفلير
     ويركّب الودجت. app.js بيقرا التوكن بس، ومبيديش أي أمر تركيب. */
  const tsOK = () => !!(window.DRAZ_TS && typeof window.DRAZ_TS.token === 'function');
  function tsToken() { try { return tsOK() ? (window.DRAZ_TS.token() || '') : ''; } catch (e) { return ''; } }
  async function tsWait(ms) { try { return tsOK() ? (await window.DRAZ_TS.wait(ms || 6000)) : ''; } catch (e) { return ''; } }
  function tsReset() { try { if (tsOK()) window.DRAZ_TS.reset(); } catch (e) {} }
  async function tsFresh(ms) { try { return tsOK() ? (await window.DRAZ_TS.fresh(ms || 6000)) : ''; } catch (e) { return ''; } }
  /* التوكن بيموت بعد ٥ دقايق — بنجدده كل ٤ دقايق وهو ظاهر، ولما العميل يرجع للتاب. */
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (!tsOK()) return;
    tsReset();
  }, 240000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (tsToken()) return;
    tsReset();
  });

  /* ---- إعادة المحاولة التلقائية ----
     قطع نت لحظي كان بيدّي العميل رسالة فشل وهو ممكن يسيب الطلب. دلوقتي ٣ محاولات
     بنفس المفتاح (نفس رقم الطلب ونفس sub) وفاصل ثانية ثم ثانيتين، والرسالة النهائية
     بتظهر بس بعد ما التلاتة يفشلوا. نفس المفتاح معناه إن المحاولة الأولى لو وصلت
     للسيرفر وردّها ضاع، المحاولة التانية بترجّع نفس رقم الطلب — مفيش طلب مكرر.
     إعادة المحاولة بتشتغل مع قطع الشبكة وأخطاء السيرفر (5xx) بس: ردود 4xx رد نهائي. */
  const ATTEMPT_TIMEOUTS = [25000, 12000, 12000];
  const RETRY_BACKOFF = [1000, 2000];
  function orderTry(body, ms) {
    /* MIRROR: مفيش API هنا — فشل فوري عشان الصفحة تحوّل واتساب */
    if (window.__DRAZ_MIRROR) return Promise.resolve({ status: 400, body: { ok: false, error: 'mirror' } });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    return fetch(ORDER_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body,
      signal: ctrl.signal
    }).then(r => r.json().catch(() => ({ ok: false, error: 'حصلت مشكلة في الاتصال بالسيرفر — جرب تاني أو ابعت على واتساب.' }))
      .then(body => ({ status: r.status, body: body || {} })))
      .catch(() => ({ status: 0, body: { ok: false, error: 'مفيش اتصال بالإنترنت — ابعت الطلب على واتساب.' } }))
      .then(res => { clearTimeout(timer); return res; });
  }
  try {
    const _of = document.getElementById('order-form');
    if (_of && !_of.__noSubmitBound) {
      _of.__noSubmitBound = true;
      _of.addEventListener('submit', (e) => { e.preventDefault(); });
    }
  } catch (e) {}

  async function submitOrder(meta, lines, ts, onRetry) {
    const items = lines.map(l => ({ s: l.s, v: l.v, u: l.u, q: l.q }));
    const payload = {
      order: meta.order, name: meta.name, phone: meta.phone, phone2: meta.phone2 || '', gov: meta.gov || '',
      email: meta.email || '',
      area: meta.area || '', notes: meta.notes || '', items: items, hp: meta.hp || '',
      place: meta.place || '', when: meta.when || '',
      logoKey: (typeof logoInfo === 'function' && logoInfo()) ? logoInfo().key : '',
      logoName: (typeof logoInfo === 'function' && logoInfo()) ? logoInfo().name : '',
      sub: subId(), ts: ts || '', t0: FORM_T0,
      /* معرّف السلة: السيرفر بيعلّم السلة إنها بقت أوردر */
      sid: (window.drazCartSid || ''),
      /* الإجمالي اللي العميل شايفه على الشاشة — السيرفر بيرفض لو حسابه اختلف */
      shown_total: total(),
      /* كود الخصم اللي العميل كتبه — السيرفر بيتحقق منه ويحسبه بنفسه */
      code: COUPON,
      /* مفتاح الطلب — السيرفر بيرجّع نفس الطلب لو المفتاح ده وصله تاني */
      idem: meta.idem || ''
    };
    /* الـpayload بيتبني مرة واحدة وبيتبعت زي ما هو في كل محاولة: نفس الرقم ونفس sub */
    const body = JSON.stringify(payload);
    let res = null;
    for (let i = 0; i < ATTEMPT_TIMEOUTS.length; i++) {
      res = await orderTry(body, ATTEMPT_TIMEOUTS[i]);
      const again = res.status === 0 || res.status >= 500;
      if (!again || i === ATTEMPT_TIMEOUTS.length - 1) return res;
      if (typeof onRetry === 'function') { try { onRetry(i + 2, ATTEMPT_TIMEOUTS.length); } catch (e) {} }
      await new Promise(r => setTimeout(r, RETRY_BACKOFF[i]));
    }
    return res;
  }

  /* ---------------- أسعار الشيت الحية ----------------
     السعر المطبوع في الصفحة هو الاحتياطي؛ الخريطة اللي جاية من /api/prices
     (مكتوبة من مزامنة الشيت كل ساعة) هي اللي بتتعرض. */
  let LIVE = null;                              // { "slug|المقاس|الوحدة": {p,l,off} }
  let LIVE_SLUG = null;                         // slug -> أقل سعر معروض
  const pKey = (slug, vn, un) => String(slug || '') + '|' + String(vn || '') + '|' + String(un || '');
  const liveFor = (slug, vn, un) => (LIVE ? LIVE[pKey(slug, vn, un)] : null);
  const priceOfSlug = (slug, fallback) => (LIVE_SLUG && LIVE_SLUG[slug] != null ? LIVE_SLUG[slug] : fallback);
  /* (٢٧/١٢) مطابقة مرنة لمفتاح السعر — عيب «كارت بلا سعر» على الحي:
     الكارت بيحمل اسم العرض («أطباق مسطح ربع») والشيت بيحمل اسم المقاس («ربع»)،
     أو الوحدة المعروضة اتغيّرت («كرتونة» → «بالة»)، فالمفتاح الكامل مايلاقيش
     صاحبه والسعر يفضل فاضي (والسطر بيتشال). الترتيب:
       ١. المفتاح الكامل (slug|اسم المقاس|الوحدة) — نفس قاعدة الشيت.
       ٢. نفس الـslug + نفس اسم المقاس بأي وحدة (تغيّر اسم الوحدة للعرض).
       ٣. لاحقة فريدة بنفس الـslug والوحدة (اسم العرض ينتهي باسم المقاس).
     أي مطابقة لازم تكون وحيدة — لو فيه أكتر من مفتاح واحد مفيش سعر خالص،
     عشان ما نعرضش رقم غلط. */
  const liveResolve = (slug, vn, un) => {
    if (!LIVE) return null;
    const exact = liveFor(slug, vn, un);
    if (exact) return exact;
    const keys = Object.keys(LIVE);
    const same = (k, i) => k.split('|')[i];
    if (vn) {
      const pair = keys.filter(k => same(k, 0) === slug && same(k, 1) === vn);
      if (pair.length === 1) return LIVE[pair[0]];
      const suf = keys.filter(k => {
        const nm = same(k, 1) || '';
        if (same(k, 0) !== slug || !nm || nm === vn) return false;
        if (un && same(k, 2) !== un) return false;
        return vn.length > nm.length && vn.slice(-nm.length) === nm;
      });
      if (suf.length === 1) return LIVE[suf[0]];
    }
    return null;
  };
  try { window.__drazLiveFor = liveFor; window.__drazLiveResolve = liveResolve; window.__drazMoney = money; } catch (e) {}

  /* ---------------- حالة السعر (٢٤/١٢) ----------------
     السعر الظاهر بييجي من آخر لقطة محفوظة وقت البناء، وحد الأمان ٤٥ دقيقة
     بيتحكم فيه: طازج = رقم، قديم/مفقود = مفيش نص خالص. */
  const PRICE = { state: 'ready', at: null, source: 'snapshot' };
  try { window.__drazPrice = PRICE; } catch (e) {}
  const priceReady = () => PRICE.state === 'ready';

  /* ---------------- حد أمان عمر اللقطة (٢٤/١٢) ----------------
     قرار إسلام: السعر مرجعه الشيت، وسعر قديم معروض = وعد غلط.
     أقل من الحد: السعر يظهر عادي. أقدم من الحد: **مفيش رقم خالص** — ولا شرح
     ولا لافتة، والزرار «اطلب السعر على واتساب».
     الحد من التردد الفعلي: قياس /api/prices في ٢٣–٢٤/١٢ طلع ageMin بين ٨ و١١
     دقيقة (المزامنة بترفع دفعة كل ~١٠ دقايق)، فالحد ٤٥ دقيقة = ٤ أضعاف التأخر. */
  const PRICE_MAX_AGE_MIN = 45;
  let PRICE_VERIFIED = false;
  function stampAgeMin() {
    try {
      const m = document.querySelector('meta[name="draz-prices"]');
      const at = m && String(m.getAttribute('content') || '').split('@')[1];
      if (!at) return null;
      const t = Date.parse(at);
      return isFinite(t) ? (Date.now() - t) / 60000 : null;
    } catch (e) { return null; }
  }
  /* (٢٦/١٢) إسلام: كارت بيقول «من جنيه / كرتونة» من غير رقم = أخطر من صورة ناقصة.
     أي كارت سعره فاضي بعد ما الأسعار تستقر، بنشيل سطر السعر كله بدل ما نسيبه فاضي. */
  function hideEmptyPrices() {
    try {
      document.querySelectorAll('.card-price').forEach((cp) => {
        const a = cp.querySelector('.amount');
        if (!a) return;
        cp.style.display = String(a.textContent || '').trim() ? '' : 'none';
      });
    } catch (e) {}
  }
  try {
    window.addEventListener('load', () => { hideEmptyPrices(); setTimeout(hideEmptyPrices, 2500); setTimeout(hideEmptyPrices, 6000); });
    /* (٢٨/١٢) الرقم بيترسم بعد التحميل (من /api/prices)، فالمؤقتات لوحدها كانت
       بتسيب سطر السعر مخفي لحد ٢٫٥ ثانية — وده اللي إسلام شافه «السعر مش ظاهر».
       المراقب ده بيشغّل نفس الفحص أول ما الرقم يتغيّر، فالسطر بيرجع في نفس اللحظة. */
    try {
      const mo = new MutationObserver(() => { hideEmptyPrices(); });
      document.querySelectorAll('.card-price .amount').forEach((a) => {
        mo.observe(a, { childList: true, characterData: true, subtree: true });
      });
    } catch (e) {}
  } catch (e) {}

  function blankPrices() {
    PRICE_VERIFIED = false;
    try { window.__drazPriceVerified = false; } catch (e) {}
    document.querySelectorAll('#pdp-price, #bar-price, .amount').forEach((el) => { el.textContent = ''; });
    document.querySelectorAll('.price-cur, .price-unit').forEach((el) => { el.textContent = ''; });
  }
  /* (٢٤/١٢) الاستبدال بقى قابل للتراجع: بنسجّل الزرار الأصلي والبديل، فلما
     الأسعار الحية تتحقق بنرجّع **نفس العنصر** (مش زرار جديد) عشان مستمعي
     الأحداث يفضلوا شغالين. قبل كده hidePriceUI كانت بتستبدل نهائيًا، والبصمة
     المطبوعة على الصفحة بتقدم بعد ٤٥ دقيقة من النشرة — فكل صفحات الأصناف كانت
     تفقد «أضف» لحد النشرة الجاية. */
  /* (٢٧/١٢ ١١:٠٥م) مفتاح الحالة في CSS: الأسعار مخفية افتراضيًا في الستايل،
     والكشف بيحصل بس لما نتأكد. أي مسار بيثبت إن الأسعار سليمة لازم ينادي
     setPricesOk(true)، وأي مسار بيشكّ فيها لازم ينادي setPricesOk(false). */
  function setPricesOk(on) {
    try {
      const h = document.documentElement;
      if (on) h.classList.add('prices-ok'); else h.classList.remove('prices-ok');
    } catch (e) {}
  }
  try { window.__drazSetPricesOk = setPricesOk; } catch (e) {}
  const WA_SWAPS = [];
  let WA_SEND_TEXT = null;
  function restorePriceUI() {
    setPricesOk(true);
    restoreHiddenEls();
    document.querySelectorAll('.card-actions .btn-wa-card').forEach(function (a) { a.style.display = ''; });
    while (WA_SWAPS.length) {
      const s = WA_SWAPS.pop();
      try {
        if (s.a && s.a.parentNode && s.b) { s.a.replaceWith(s.b); s.b.disabled = false; s.b.removeAttribute('aria-disabled'); }
      } catch (e) {}
    }
    const sb = document.getElementById('order-send');
    if (sb && sb.getAttribute('data-price-unverified')) {
      if (WA_SEND_TEXT != null) sb.textContent = WA_SEND_TEXT;
      sb.removeAttribute('data-price-unverified');
    }
    /* (٢٨/١٢) سطر السعر بيرجع يظهر في نفس اللحظة اللي بنتأكد فيها من الأسعار.
       قبل كده كان بيستنى مؤقت ٢٫٥ ثانية، وفي الفترة دي إسلام شاف كروت من غير
       سعر في السكرين شوت. */
    try { hideEmptyPrices(); } catch (e) {}
  }
  try { window.__drazRestorePriceUI = restorePriceUI; } catch (e) {}
  /* (٢٧/١٢ ١٠:٥٨م — ملاحظات إسلام على الحالة المخفية) عناصر مالهاش معنى من غير
     سعر وكانت بتفضل ظاهرة: عدّاد الكمية (+ ١ −) بيعدّ إيه والسعر مخفي؟ وشارة
     الخصم بلا سعر. وبنخفي زرار «أضف» بتاع الشريط السفلي بدل ما نبدّله — عشان
     يبقى فيه زرار واتساب واحد على الصفحة، و«شوف التفاصيل» يبان. */
  const HIDDEN_ELS = [];
  const hideEl = (el) => {
    if (!el || el.dataset.hidForPrice === '1') return;
    HIDDEN_ELS.push({ el, prev: el.style.display });
    el.dataset.hidForPrice = '1';
    el.style.display = 'none';
  };
  function restoreHiddenEls() {
    while (HIDDEN_ELS.length) {
      const h = HIDDEN_ELS.pop();
      try { h.el.style.display = h.prev || ''; delete h.el.dataset.hidForPrice; } catch (e) {}
    }
  }
  function hidePriceUI() {
    setPricesOk(false);
    blankPrices();
    document.querySelectorAll('.qty-row, .card-qty, .qty-step, .qs-val, .qty').forEach(hideEl);
    document.querySelectorAll('.badge-disc, [data-disc-badge], .disc-badge').forEach(hideEl);
    /* (٢٨/١٢) الحالة المخفية كانت بتطلّع **زرارين واتساب** على الكارت: زرار
       «أضف» اللي بيتحوّل لـ«اطلب السعر على واتساب»، وزرار الكارت الثابت
       «اطلب على واتساب». الاتنين مع بعض شكلهم مكسور — بنسيب واحد بس. */
    document.querySelectorAll('.card-actions .btn-wa-card').forEach(function (a) { a.style.display = 'none'; });
    const wa = 'https://wa.me/201044880824';
    const asWa = (b) => {
      const a = document.createElement('a');
      a.className = b.className || 'btn btn-whatsapp btn-lg';
      a.href = wa; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = 'اطلب السعر على واتساب';
      if (b.id) a.id = b.id + '-wa';
      WA_SWAPS.push({ a: a, b: b });
      b.replaceWith(a);
      return a;
    };
    ['pdp-add', 'pdp-buynow', 'bar-add'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) asWa(b);
    });
    document.querySelectorAll('[data-add]').forEach((b) => { asWa(b); });
    const sb = document.getElementById('order-send');
    if (sb) {
      if (WA_SEND_TEXT == null) WA_SEND_TEXT = (sb.textContent || '').trim();
      sb.textContent = 'اطلب السعر على واتساب';
      sb.setAttribute('data-price-unverified', '1');
    }
  }
  function markPriceVerified(atIso) {
    const t = atIso ? Date.parse(atIso) : NaN;
    const age = isFinite(t) ? (Date.now() - t) / 60000 : stampAgeMin();
    if (age != null && age <= PRICE_MAX_AGE_MIN) {
      PRICE_VERIFIED = true;
      try { window.__drazPriceVerified = true; window.__drazPriceAgeMin = Math.round(age); } catch (e) {}
      restorePriceUI();
      return true;
    }
    hidePriceUI();
    return false;
  }
  try { window.__drazHidePriceUI = hidePriceUI; } catch (e) {}
  /* (٢٤/١٢) اتشال شريط حالة السعر نهائيًا — مفيش أي كلام تقني للعميل. */
  function lockBuy() {
    ['pdp-add', 'bar-add', 'pdp-buynow', 'order-send'].forEach((id) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.disabled = true;
      b.setAttribute('aria-disabled', 'true');
      /* (٢٣/١٢) وقت تحميل السعر: الزر معطّل بصريًا والنص زي ما هو.
         «غير متوفر» بتتكتب بس لما الصنف نفسه مش متاح. */
      if (id !== 'order-send') { b.classList.add('is-loading'); b.setAttribute('aria-busy', 'true'); }
    });
    $$('[data-add]').forEach((b) => { b.disabled = true; b.setAttribute('aria-disabled', 'true'); });
  }
  /* الخدمة مش رادة (أو بترجّع نسخة قديمة): مفيش سعر معروض ومفيش شراء. */
  function priceUnavailable() {
    /* (٢٤/١٢) خدمة الأسعار مش رادة: مفيش رسالة للعميل ومفيش قفل للشراء.
       الصفحة بتفضل على السعر المولّد من آخر لقطة محفوظة وقت البناء. */
    PRICE.state = 'stale';
  }

  /* جمع العدد بالعربي: من ٣ لـ١٠ «أصناف»، وغير كده «صنف» (١، ٢، ١١ وفوق) */
  const pluralWord = (n, one, few) => {
    const v = Number(n) || 0;
    return (v >= 3 && v <= 10) ? few : one;
  };
  const itemsWord = (n) => pluralWord(n, 'صنف', 'أصناف');

  /* ---------------- cart ---------------- */
  /* (٢١/١٢ — قرار إسلام «نفذ كله»): السلة بتتحفظ على جهاز الزبون نفسه ٣٠ يوم في
     localStorage، فلو قفل التاب ورجع تاني يلاقي سلته زي ما سيبتها. مفيش أي حاجة
     بتتحفظ على السيرفر، وبعد ٣٠ يوم من آخر تعديل السلة بتتمسح لوحدها.
     (القرار القديم «مفيش حاجة تفضل بعد الزيارة» اتلغى بكلمة إسلام ٢١/١٢ ١٢:٢٩.) */
  const CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  function parseCart(raw) {
    let arr = [];
    try { arr = JSON.parse(raw || '[]'); } catch (e) { arr = []; }
    return Array.isArray(arr) ? arr : [];
  }
  const unitsOf = (arr) => arr.reduce((s, i) => s + (Number(i.q) || 0), 0);
  function readStore() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (Array.isArray(o)) return o;                       /* صيغة قديمة */
        if (o && Array.isArray(o.items)) {
          if (!o.t || Date.now() - o.t > CART_TTL_MS) { localStorage.removeItem(KEY); return []; }
          return o.items;
        }
      }
    } catch (e) {}
    /* ترحيل لمرة واحدة: سلة كانت محفوظة في الجلسة قبل التحديث */
    try {
      const s = parseCart(sessionStorage.getItem(KEY) || '');
      if (s.length) return s;
    } catch (e) {}
    return [];
  }
  let cart = readStore();
  /* (٢١/١٢) تسجيل السلة على السيرفر: معرّف سلة عشوائي بيتخزن على الجهاز،
     والسلة بتتبعت بعد تبريد ٢.٥ ثانية — يعني سلة ساكنة مش بتعمل ولا طلب.
     مفيش أي بيانات عميل في اللي بيتبعت: أصناف وكميات وسعر بس. */
  const SID_KEY = 'draz_sid';
  const cartSid = (() => {
    try {
      let v = localStorage.getItem(SID_KEY);
      if (!v || !/^[A-Za-z0-9_-]{8,64}$/.test(v)) {
        v = 'c' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(SID_KEY, v);
      }
      return v;
    } catch (e) { return ''; }
  })();
  window.drazCartSid = cartSid;
  let cartSyncT = null;
  const queueCartSync = () => {
    if (!cartSid) return;
    clearTimeout(cartSyncT);
    cartSyncT = setTimeout(() => {
      try {
        if (!cart.length) return;
        const body = JSON.stringify({
          sid: cartSid,
          items: cart.map(i => ({ s: i.s, q: i.q, p: (typeof i.ep === 'number' ? i.ep : i.p) }))
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/cart', new Blob([body], { type: 'application/json' }));
        } else {
          fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: body, keepalive: true }).catch(() => {});
        }
      } catch (e) {}
    }, 2500);
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), items: cart })); } catch (e) {}
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    queueCartSync();
  };
  /* فحص وجود أصناف طباعة في السلة — بيستخدمه شرط اللوجو في صفحة الطلب */
  window.drazCartHasPrint = () => cart.some(i => /^PRT-/.test(String((i && i.s) || '')));
  const count = () => cart.reduce((a, i) => a + i.q, 0);
  /* الخصم محسوب على السيرفر ومدموج في بيانات الصفحة (ep = السعر النهائي، pc = النسبة).
     مفيش أي حساب خصم في المتصفح، ومفيش لحظة يظهر فيها سعر كامل لصنف عليه خصم. */
  const eff = i => (typeof i.ep === 'number' ? i.ep : i.p);
  const pctOf = i => (i.pc || 0);
  const keyOf = i => i.s + '|' + i.v + '|' + i.u;
  /* أقل كمية للصنف: بتيجي من صفحة /print/ مع السطر (mn). السلة القديمة اللي اتحفظت
     قبل التغيير مفيهاش mn، فبتتعامل كأنها ١ وبتفضل شغالة زي ما هي. */
  const minOf = i => Math.max(1, Math.floor(Number(i && i.mn) || 1));

  /* ---------------- عرض سعر السلة + كود الخصم (٢٠/١٢) ----------------
     بعد أي تغيير في السلة بنسأل /api/quote، والرد هو الأرقام اللي بتتعرض:
     سعر السطر بعد شريحة الكمية، وخصم إجمالي السلة، وكود الخصم. نفس الدالة دي
     هي اللي /api/order بيحسب بيها، فالإجمالي اللي على الشاشة هو اللي بيتسجل.
     لو النداء فشل بنرجع لحساب الصفحة العادي (نفس اللي كان قبل الخصومات). */
  const COUPON_KEY = 'draz_coupon';
  let COUPON = '';
  try { COUPON = String(sessionStorage.getItem(COUPON_KEY) || '').toUpperCase(); } catch (e) {}
  let QUOTE = null;
  let paintingQuote = false;
  const qsig = () => cart.map(i => keyOf(i) + ':' + i.q).join(',') + '|' + COUPON;
  const quoteOk = () => !!(QUOTE && QUOTE.sig === qsig());
  const quoteLine = i => {
    if (!quoteOk()) return null;
    const l = QUOTE.lines[keyOf(i)];
    return (l && typeof l.price === 'number' && l.price > 0) ? l : null;
  };
  const unitPrice = i => { const q = quoteLine(i); return q ? q.price : eff(i); };
  const isOff = i => unitPrice(i) < i.p;
  const lineTotal = i => round2(unitPrice(i) * i.q);
  const gross = () => round2(cart.reduce((a, i) => a + round2(i.p * i.q), 0));
  const localTotal = () => round2(cart.reduce((a, i) => a + lineTotal(i), 0));
  const total = () => (quoteOk() ? QUOTE.total : localTotal());
  const savedAmount = () => round2(gross() - total());
  const pricePair = (i, qty) => isOff(i)
    ? `<s class="price-was">${money2(i.p * qty)}</s> <span class="price-off">${money2(unitPrice(i) * qty)}</span>`
    : money2(unitPrice(i) * qty);

  let quoteSeq = 0, quoteTimer = 0;
  function refreshQuote(now) {
    clearTimeout(quoteTimer);
    const go = () => {
      if (!cart.length) { QUOTE = null; paintQuote(); return; }
      const sig = qsig();
      const seq = ++quoteSeq;
      fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: cart.map(i => ({ s: i.s, v: i.v, u: i.u, q: i.q })), code: COUPON })
      }).then(r => r.json().catch(() => null)).then(d => {
        if (seq !== quoteSeq) return;
        if (!d || !d.ok) { QUOTE = null; }
        else {
          const lines = {};
          (d.lines || []).forEach(l => { lines[l.k] = l; });
          QUOTE = {
            sig, total: d.total, subtotal: d.subtotal, lines,
            cart_disc: d.cart_disc || null, coupon: d.coupon || null,
            coupon_state: d.coupon_state || 'none', coupon_msg: d.coupon_msg || '',
            disc_lines: d.disc_lines || []
          };
        }
        paintQuote();
      }).catch(() => { if (seq === quoteSeq) { QUOTE = null; paintQuote(); } });
    };
    if (now) return go();
    quoteTimer = setTimeout(go, 300);
  }
  /* الرسم بعد وصول العرض من غير ما نعيد إطلاق طلب جديد (الحلقة اللي بتلف) */
  function paintQuote() {
    paintingQuote = true;
    try { renderCart(); renderCartPage(); } catch (e) {}
    paintingQuote = false;
    paintCouponBoxes();
    document.dispatchEvent(new CustomEvent('quote:updated'));
  }
  const normCoupon = v => String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, '').slice(0, 20);
  function setCoupon(v) {
    COUPON = normCoupon(v);
    try { if (COUPON) sessionStorage.setItem(COUPON_KEY, COUPON); else sessionStorage.removeItem(COUPON_KEY); } catch (e) {}
    QUOTE = null;
    paintCouponBoxes();
    refreshQuote(true);
  }
  function paintCouponBoxes() {
    $$('[data-coupon-code]').forEach(el => { if (document.activeElement !== el && el.value !== COUPON) el.value = COUPON; });
    let msg = '';
    let ok = false;
    if (COUPON) {
      if (quoteOk() && QUOTE.coupon) { msg = 'تم تطبيق الكود: −' + money2(QUOTE.coupon.amount) + ' جنيه'; ok = true; }
      else if (quoteOk()) msg = QUOTE.coupon_msg || 'الكود مش شغال.';
      else msg = 'بنتحقق من الكود…';
    }
    $$('[data-coupon-msg]').forEach(el => { el.textContent = msg; el.classList.toggle('ok', ok); });
    $$('[data-coupon-clear]').forEach(el => { el.hidden = !COUPON; });
  }
  /* صفوف الخصومات اللي على مستوى السلة (إجمالي السلة + الكود) — بتترسم من رد السيرفر */
  function paintDiscRows(sel) {
    $$(sel).forEach(box => {
      const rows = (quoteOk() && QUOTE.disc_lines) ? QUOTE.disc_lines : [];
      box.innerHTML = rows.map(d => `<div class="summary-row is-off"><span>${esc(d.label)}</span><b>− ${money2(d.amount)} جنيه</b></div>`).join('');
    });
  }
  function wireCoupon() {
    $$('[data-coupon-apply]').forEach(b => {
      b.onclick = () => {
        const box = b.closest('[data-coupon-box]');
        const inp = box && box.querySelector('[data-coupon-code]');
        setCoupon(inp ? inp.value : '');
      };
    });
    $$('[data-coupon-code]').forEach(inp => {
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); setCoupon(inp.value); } });
    });
    $$('[data-coupon-clear]').forEach(b => { b.onclick = () => setCoupon(''); });
    paintCouponBoxes();
  }

  /* نفس سقوف السيرفر بالحرف: أقصى كمية للسطر ٩٩٩، وأقصى إجمالي قطع ٥٠٠٠.
     من غير كده العميل يوصل لرقم والسيرفر يرفضه بعد ما يملا الفورم كله. */
  const MAX_Q = 2000;
  const MAX_TOTAL = 5000;
  const OVER_MSG = 'الطلب أكبر من الحد المسموح، كلمنا على واتساب';
  const say = (m) => { if (barAlwaysOn()) flashBar(m); else toast(m); };

  function add(item, qty) {
    const k = keyOf(item);
    const found = cart.find(x => keyOf(x) === k);
    const cartTotal = cart.reduce((s, x) => s + x.q, 0);
    if (cartTotal + qty > MAX_TOTAL) { say(OVER_MSG); return; }
    const before = found ? found.q : 0;
    if (found) {
      found.q = Math.min(MAX_Q, Math.max(found.q + qty, minOf(found)));
      /* (٢٤/١٢) سعر الصنف في السلة يتحدّث مع كل إضافة. */
      if (item.p != null) found.p = item.p;
      if (item.ep != null) found.ep = item.ep; else delete found.ep;
    }
    else cart.push(Object.assign({}, item, { q: Math.min(MAX_Q, Math.max(qty, minOf(item))) }));
    save(); renderCart();
    /* لو الكمية ما زادتش (وصلنا للسقف) مينفعش نقول «اتضاف» — العميل لازم يعرف إن مفيش حاجة اتضافت */
    const added = found ? found.q > before : true;
    if (!added) say('وصلت للحد الأقصى ' + MAX_Q + ' للصنف الواحد');
    /* على الموبايل التأكيد بيظهر جوه شريط السلة نفسه، عشان مفيش توست يغطي كارت */
    else if (barAlwaysOn()) flashBar('اتضاف للسلة ✓'); else toast('اتضاف للسلة ✓');
    if (typeof setCartBarClosed === 'function') setCartBarClosed(false);
    popBar();
  }
  /* جسر لصفحة الطباعة: نفس دالة الإضافة بتاعة السلة */
  try { window.drazAddToCart = add; } catch (e) {}
  function setQty(k, q) {
    const it = cart.find(x => keyOf(x) === k);
    if (!it) return;
    const othersTotal = cart.reduce((s, x) => s + (keyOf(x) === k ? 0 : x.q), 0);
    if (othersTotal + q > MAX_TOTAL) { say(OVER_MSG); return; }
    it.q = Math.min(MAX_Q, Math.max(minOf(it), q));
    save(); renderCart();
  }
  function removeItem(k) { cart = cart.filter(x => keyOf(x) !== k); save(); renderCart(); }

  /* (٢٤/١٢) «فرّغ السلة»: زرار نصّي هادي بنفس لغة «احذف»، بتأكيد على خطوتين
     (ضغطة أولى تسلّح، ضغطة تانية تفرّغ). مفيش نافذة تأكيد من المتصفح. */
  function clearAllCart() { cart = []; save(); renderCart(); toast('السلة اتفضّت'); }

  function mountClearCart() {
    const mk = () => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'text-button clear-cart';
      b.setAttribute('data-clear-cart', '');
      b.textContent = 'فرّغ السلة';
      return b;
    };
    const links = document.querySelector('#cart-drawer .drawer-links');
    if (links && !links.parentNode.querySelector('[data-clear-cart]')) links.insertAdjacentElement('afterend', mk());
    const items = document.getElementById('cart-page-items');
    if (items && !items.parentNode.querySelector('[data-clear-cart]')) items.insertAdjacentElement('afterend', mk());
    syncClearCart();
  }

  function syncClearCart() {
    const has = cart.length > 0;
    $$('#cart-page-main [data-clear-cart]').forEach(b => { b.hidden = !has; });
  }

  const waMsg = (lines, meta) => {
    const t = ['السلام عليكم، عايز أطلب من دراز للتجارة:', ''];
    lines.forEach((l, i) => {
      const nm = l.name || l.n || '';
      const lab = (l.vn && l.vn.indexOf(nm) === 0) ? l.vn : nm + (l.vn ? ' — ' + l.vn : '');
      t.push(`${i + 1}) ${lab}`);
      if (isOff(l)) {
        t.push(`   الأساسي: ${l.q} ${l.un} × ${money(l.p)} جنيه = ${money2(l.p * l.q)} جنيه`,
          `   بعد الخصم${pctOf(l) ? ' ' + pctOf(l) + '٪' : ''}: ${l.q} ${l.un} × ${money(eff(l))} جنيه = ${money2(eff(l) * l.q)} جنيه`);
      } else {
        t.push(`   ${l.q} ${l.un} × ${money(l.p)} جنيه = ${money2(l.p * l.q)} جنيه`);
      }
    });
    const g = lines.reduce((a, l) => a + l.p * l.q, 0);
    const n = lines.reduce((a, l) => a + eff(l) * l.q, 0);
    /* سطور الخصم تظهر بس لو فيه صنف فعلاً عليه خصم — السلة اللي كلها مستثناة تتكلم سعر واحد */
    const anyDisc = lines.some(l => isOff(l));
    if (anyDisc) {
      t.push('', `الإجمالي الأساسي: ${money2(g)} جنيه`,
        `الخصم: ${money2(g - n)} جنيه`,
        `الإجمالي بعد الخصم: ${money2(n)} جنيه`);
    } else {
      t.push('', `الإجمالي: ${money2(n)} جنيه`);
    }
    if (meta && meta.order) t.push(`رقم الطلب: ${meta.order}`);
    if (meta) { if (meta.name) t.push('الاسم: ' + meta.name);
      if (meta.phone) t.push('رقم 1: ' + meta.phone);
      if (meta.phone2) t.push('رقم 2: ' + meta.phone2);
      /* المكان كامل في الرسالة: المحافظة — العنوان */
      const place = meta.gov ? (meta.area ? meta.gov + ' — ' + meta.area : meta.gov) : meta.area;
      if (place) t.push('العنوان: ' + place); if (meta.notes) t.push('ملاحظات: ' + meta.notes); }
    t.push('', '(من موقع دراز للتجارة)');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t.join('\n'));
  };

  /* «اطلب عرض سعر بالكمية»: رسالة جاهزة فيها اسم الصنف والكود والكمية المطلوبة،
     فالعميل مش بيكتب حاجة. الكمية بتتاخد من اللي اختاره في الصفحة. */
  const quoteMsg = (o) => {
    const nm = String(o.name || '').trim();
    const vn = String(o.vn || '').trim();
    const lab = (vn && vn.indexOf(nm) === 0) ? vn : nm + (vn ? ' — ' + vn : '');
    const t = ['السلام عليكم، عايز عرض سعر للكمية دي من دراز للتجارة:', '', 'الصنف: ' + lab];
    if (o.code) t.push('الكود: ' + o.code);
    if (o.qty) t.push('الكمية المطلوبة: ' + o.qty + (o.unit ? ' ' + o.unit : ''));
    t.push('', '(من موقع دراز للتجارة)');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t.join('\n'));
  };

  /* صفحة منتج من الشيت (من غير pdp-data): الزرار بياخد الكمية من الإنبوت اللي جنبه */
  (() => {
    if (document.getElementById('pdp-data')) return;
    const a = document.getElementById('pdp-quote');
    if (!a) return;
    const q = document.getElementById('pdp-qty');
    const clamp = () => Math.max(1, Math.min(999, parseInt(q && q.value, 10) || 1));
    const paintQ = () => {
      a.href = quoteMsg({ name: a.dataset.quoteName || '', code: a.dataset.quoteCode || '', qty: clamp(), unit: a.dataset.quoteUnit || '' });
    };
    if (q) {
      q.addEventListener('input', paintQ);
      q.addEventListener('blur', () => { q.value = clamp(); paintQ(); });
    }
    paintQ();
  })();

  /* (٢٩/١٢) إسلام: «امنع القفزات دي نهائيًا». كان هنا بلوك بيسحب صفحة
     الطلب لملخص الطلب بعد ٢٢٠ms وعلى load — هو اللي كان بيخلي الصفحة تفتح
     على ~٢٢٥٠px من غير لمسة من العميل. اتشال بالكامل: الصفحة تفضل مكانها. */

  /* ---------------- drawer ---------------- */
  let lastFocus = null;
  function openCart() {
    const d = $('#cart-drawer'), o = $('#cart-overlay');
    if (!d) return;
    lastFocus = document.activeElement;
    o.hidden = false; d.hidden = false;
    requestAnimationFrame(() => { o.classList.add('open'); d.classList.add('open'); });
    document.body.style.overflow = 'hidden'; document.body.classList.add('drawer-open');
    $$('[data-cart-open]').forEach(b => b.setAttribute('aria-expanded', 'true'));
    document.addEventListener('keydown', cartKeys);
    const c = $('#cart-close'); if (c) { try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } }
  }
  function cartKeys(e) {
    const d = $('#cart-drawer'); if (!d || d.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeCart(); return; }
    if (e.key !== 'Tab') return;
    const f = [...d.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function closeCart() {
    document.body.classList.remove('drawer-open');
    const d = $('#cart-drawer'), o = $('#cart-overlay');
    if (!d || d.hidden) return;
    o.classList.remove('open'); d.classList.remove('open');
    document.body.style.overflow = '';
    $$('[data-cart-open]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    document.removeEventListener('keydown', cartKeys);
    setTimeout(() => { o.hidden = true; d.hidden = true; }, 280);
    if (lastFocus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); } }
  }

  $$('[data-cart-count], #cart-total, #order-total').forEach(el => el.setAttribute('aria-live', 'polite'));
  /* على الموبايل شريط السلة ظاهر دايمًا (حتى وهو فاضي) عشان العميل يلاقي
     السلة قدامه في أي صفحة؛ على الديسكتوب بيظهر بس لما يكون فيه حاجة فيها. */
  /* شريط السلة مش بيتحط فوق شريط تاني: صفحات المنتج فيها شريط الشراء، وصفحة
     مراجعة الطلب فيها زرار الإرسال. وفي أي صفحة تانية بيظهر بس لما يكون فيه
     حاجة في السلة — مش شريط فاضي واقف على طول. */
  const ownBarPage = () => {
    const p = String(location.pathname || '/');
    return /^\/p\//.test(p) || /^\/order\/?$/.test(p) || /^\/checkout\/?$/.test(p);
  };
  const barAlwaysOn = () => false;
  /* (٢٥/١٢) الزائر يقدر يقفل شريط السلة، والشريط يرجع لو أضاف حاجة جديدة. */
  let cartBarClosed = false;
  function setCartBarClosed(v) {
    const bar = $('#cartbar'); if (!bar) return;
    cartBarClosed = !!v;
    bar.classList.toggle('is-closed', cartBarClosed);
    if (cartBarClosed) {
      bar.classList.remove('is-on');
      document.body.classList.remove('has-cartbar');
      document.documentElement.style.setProperty('--cartbar-h', '0px');
    } else {
      renderCartBar();
    }
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('.cartbar-close');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    setCartBarClosed(true);
  });
  function renderCartBar() {
    const bar = $('#cartbar'); if (!bar) return;
    const n = count();
    const bt = $('#cartbar-total'); if (bt) bt.textContent = money2(total());
    if (cartBarClosed) { bar.classList.add('is-closed'); bar.classList.remove('is-on'); return; }
    if (n > 0 && !ownBarPage()) {
      document.body.classList.add('has-cartbar');
      if (bar.hidden) {
        bar.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('is-on')));
      } else {
        bar.classList.add('is-on');
      }
      /* ارتفاع الشريط بيتقاس هنا عشان شريط الشراء يقف فوقه بالظبط */
      document.documentElement.style.setProperty('--cartbar-h', bar.offsetHeight + 'px');
    } else {
      bar.classList.remove('is-on');
      document.body.classList.remove('has-cartbar');
      setTimeout(() => { if (count() === 0) bar.hidden = true; }, 320);
    }
  }
  /* رسالة قصيرة جوه شريط السلة: مساحة محجوزة أصلاً، فمفيش حاجة بتتغطى */
  function flashBar(msg) {
    const bar = $('#cartbar'), inner = bar && bar.querySelector('.cartbar-inner');
    if (!inner) return;
    let f = inner.querySelector('.cartbar-flash');
    if (!f) { f = document.createElement('div'); f.className = 'cartbar-flash'; f.setAttribute('role', 'status'); inner.appendChild(f); }
    f.textContent = msg;
    f.classList.add('show');
    clearTimeout(flashBar._t);
    flashBar._t = setTimeout(() => f.classList.remove('show'), 1800);
  }
  function popBar() {
    const bar = $('#cartbar'); if (!bar) return;
    bar.classList.remove('is-pop'); void bar.offsetWidth; bar.classList.add('is-pop');
    clearTimeout(popBar._t);
    popBar._t = setTimeout(() => bar.classList.remove('is-pop'), 700);
    const btn = $('.cart-btn'); if (btn) {
      btn.classList.remove('is-pop'); void btn.offsetWidth; btn.classList.add('is-pop');
      clearTimeout(popBar._b);
      popBar._b = setTimeout(() => btn.classList.remove('is-pop'), 700);
    }
  }

  function renderCartPage() {
    const box = $('#cart-page-items'); if (!box) return;
    const has = cart.length > 0;
    syncClearCart();
    const empty = $('#cart-page-empty'), main = $('#cart-page-main');
    if (empty) empty.hidden = has;
    if (main) main.hidden = !has;
    box.innerHTML = cart.map(i => `
      <div class="cpline">
        <a class="cpline-img" aria-label="شوف تفاصيل ${esc(i.n)}" href="/p/${esc(i.s)}/${i.v !== undefined ? '?vi=' + i.v + '&ui=' + (i.u || 0) : ''}">${thumb(i, 84)}</a>
        <div class="cpline-body">
          <a class="cpline-name" href="/p/${esc(i.s)}/${i.v !== undefined ? '?vi=' + i.v + '&ui=' + (i.u || 0) : ''}">${esc(i.n)}</a>
          <small class="cpline-meta">${esc(i.vn || '')}${i.vn ? ' · ' : ''}${esc(i.ul || i.un)}</small>
          <div class="cpline-unit">${pricePair(i, 1)} جنيه لل${esc(i.ul || i.un)}</div>
          <div class="cpline-pill">
            <div class="line-qty">
              <button type="button" data-cq="${esc(keyOf(i))}" data-d="1" aria-label="زود كمية ${esc(i.n)}">+</button>
              <span>${i.q}</span>
              <button type="button" data-cq="${esc(keyOf(i))}" data-d="-1" aria-label="قلل كمية ${esc(i.n)}"${i.q <= minOf(i) ? ' disabled' : ''}>−</button>
            </div>
            <span class="cpline-pill-div" aria-hidden="true"></span>
            <span class="cpline-total">${pricePair(i, i.q)} <small class="unit">جنيه</small></span>
          </div>
          ${minOf(i) > 1 ? `<small class="cpline-min">أقل كمية ${minOf(i)} ${esc(i.un)}</small>` : ''}
          <button type="button" class="text-button cpline-del" data-del="${esc(keyOf(i))}">احذف</button>
        </div>
      </div>`).join('');
    /* (٢١/١٢) بند ٧: آخر طلب محفوظ على جهازه بيظهر في صفحة السلة بزر تتبع */
    (function () {
      const box = document.getElementById('cart-last-order');
      if (!box) return;
      let o = null;
      try { o = JSON.parse(localStorage.getItem('draz_lastorder_v1') || 'null'); } catch (e) { o = null; }
      if (!o || !o.no) { box.hidden = true; return; }
      const d = new Date(Number(o.at) || Date.now());
      const when = d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
      const href = '/track/?order=' + encodeURIComponent(o.no) + (o.phone ? '&phone=' + encodeURIComponent(o.phone) : '');
      box.innerHTML = '<div class="last-order-in"><div class="last-order-txt"><b>آخر طلب ليك</b>'
        + '<span>' + esc(o.no) + ' · ' + esc(when) + ' · ' + money2(Number(o.total) || 0) + ' جنيه</span></div>'
        + '<a class="btn btn-outline btn-sm" href="' + href + '">تابع طلبك</a></div>';
      box.hidden = false;
    })();
    const showSave = savedAmount() > 0;
    const t = $('#cart-page-total'); if (t) t.innerHTML = showSave
      ? `<s class="price-was">${money2(gross())}</s><span class="price-off">${money2(total())}</span> <small class="unit">جنيه</small>`
      : money2(total()) + ' <small class="unit">جنيه</small>';
    const gr = $('#cart-page-gross-row'), gv = $('#cart-page-gross'), sr = $('#cart-page-save-row'), sv = $('#cart-page-save');
    if (gr) gr.hidden = !showSave; if (gv) gv.textContent = money2(gross()) + ' جنيه';
    if (sr) sr.hidden = !showSave; if (sv) sv.textContent = '− ' + money2(savedAmount()) + ' جنيه';
    paintDiscRows('[data-disc-rows]');
    const wa = $('#cart-page-wa'); if (wa) wa.href = waMsg(cart, {});
    const c = $('#cart-page-count'); if (c) c.textContent = cart.length;
    const cw = document.querySelector('[data-w-cart]');
    if (cw) cw.textContent = (cart.length >= 3 && cart.length <= 10) ? 'أصناف' : 'صنف';
    const u = $('#cart-page-units'); if (u) u.textContent = count();
    const c2 = $('#cart-page-lines'); if (c2) c2.textContent = cart.length;
    fitPills();
  }

  /* (٢٠/١٢) الرقم الطويل ما يكسرش الكبسولة: نصغّر خط الإجمالي، ولو لسه، نضيّق
     أزرار الكمية وحواف الكبسولة — الكمية نفسها ما بتختفيش ولا الرقم بيتقص. */
  function fitPills() {
    $$('.cpline-pill').forEach(pill => {
      const tot = pill.querySelector('.cpline-total');
      if (!tot) return;
      pill.classList.remove('is-tight');
      tot.style.fontSize = '';
      /* القياس على حدود النص نفسه: لو النص طالع بره الكبسولة أو لازق في حرفها، نصغّره */
      const fits = () => {
        const pr = pill.getBoundingClientRect();
        const r = document.createRange(); r.selectNodeContents(tot);
        const rr = r.getBoundingClientRect();
        return rr.width > 0 && rr.left >= pr.left + 7 && rr.right <= pr.right - 7;
      };
      let size = 15;
      while (size > 11 && !fits()) { size -= 1; tot.style.fontSize = size + 'px'; }
      if (!fits()) { pill.classList.add('is-tight'); size = 12; tot.style.fontSize = size + 'px'; }
      while (size > 10 && !fits()) { size -= 0.5; tot.style.fontSize = size + 'px'; }
    });
  }
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => fitPills()).catch(() => {});
  }
  if (typeof window !== 'undefined') window.addEventListener('resize', () => fitPills());

  /* (٢٧/١٢ — إسلام «عدّاد واحد») الكارت بقى ليه عدّاد واحد بس: .qty-step اللي
     بيتعمل في addQtyStep. اتشال خالص حقن .card-step ومنطق التبديل بـ hidden،
     فمفيش أي مسار تاني بيكتب «الكمية» في الكارت. الدالة دي بتعيد الرسم بس
     (idempotent) — تقدر تتنادى أي عدد مرات. */
  function cardKeyOf(btn) {
    let it; try { it = JSON.parse(btn.getAttribute('data-add')); } catch (e) { return null; }
    return it ? (it.s + '|' + (it.v || 0) + '|' + (it.u || 0)) : null;
  }
  function syncCardSteps() {
    $$('[data-add]').forEach(btn => {
      const k = cardKeyOf(btn); if (!k) return;
      const found = cart.find(x => keyOf(x) === k);
      const card = btn.closest('.card') || btn.parentNode;
      /* أي عدّاد سلة قديم من النسخة اللي قبل التعديل بيتشال */
      [].slice.call(card.querySelectorAll('.card-step')).forEach(s => s.remove());
      const step = card.querySelector('.qty-step');
      const qty = found ? found.q : (parseInt((step && step.querySelector('.qs-val') && step.querySelector('.qs-val').value) || '1', 10) || 1);
      if (step) {
        step.setAttribute('data-k', k);
        step.setAttribute('data-incart', found ? '1' : '0');
        const out = step.querySelector('.qs-val');
        /* (٢٩/١٢) العدّاد بيفضل «الكمية اللي هتتضاف» = ١؛ الكمية اللي في السلة
           بتظهر في اسم الزرار («في السلة · N») مش في العدّاد، وإلا كل ضغطة
           كانت بتضاعف بدل ما تزوّد واحد. */
        if (out && out.tagName === 'INPUT' && !found) out.value = String(qty);
        const minus = step.querySelector('.qs-minus');
        if (minus) {
          const del = found && qty <= 1;
          minus.textContent = del ? '🗑' : '−';
          minus.setAttribute('aria-label', del ? 'إزالة من السلة' : 'كمية أقل');
        }
      }
      /* (٢٩/١٢) اسم الزرار المسموع = نفس عنوان الكارت الظاهر بالحرف. كان
         aria-label بيتبني من مصدر تاني ف٦ كروت شاليموه كانوا كلهم بينادوا
         «شاليموه مانجو اسموزى» بينما الكارت بيقول مقاس تاني. مصدر واحد للاتنين. */
      const ttl = card.querySelector('.card-title');
      if (ttl && btn.setAttribute) {
        const tn = String(ttl.innerText || '').replace(/\s+/g, ' ').trim();
        if (tn) btn.setAttribute('aria-label', 'أضف ' + tn + ' للسلة');
      }
      const lbl = btn.querySelector('span');
      /* (٢٩/١٢) الزرار بيفضل شغّال، وبيعرض الكمية اللي في السلة للصنف ده */
      if (lbl) lbl.textContent = found ? ('في السلة · ' + found.q) : 'أضف';
      btn.setAttribute('data-incart', found ? '1' : '0');
      card.setAttribute('data-incart', found ? '1' : '0');
      /* سطر الإجمالي: «6 رول = 1,110 جنيه» — بيظهر بس لما الكمية في السلة أكبر من ١ */
      let tot = card.querySelector('.dc-total');
      const price = Number(card.querySelector('.amount') && card.querySelector('.amount').getAttribute('data-price')) || 0;
      const unitTxt = (btn.dataset.add && (JSON.parse(btn.dataset.add).un || '')) || '';
      if (found && found.q > 1 && price > 0) {
        if (!tot) {
          tot = document.createElement('p');
          tot.className = 'dc-total';
          const host = card.querySelector('.card-price');
          if (host && host.parentNode) host.parentNode.insertBefore(tot, host.nextSibling);
        }
        tot.hidden = false;
        tot.textContent = found.q + ' ' + unitTxt + ' = ' + (found.q * price).toLocaleString('en-US') + ' جنيه';
      } else if (tot) { tot.hidden = true; tot.textContent = ''; }
    });
  }

  function renderCart() {
    $$('[data-cart-count]').forEach(el => {
      const n = count();
      el.textContent = n;
      el.dataset.empty = n === 0 ? 'true' : 'false';
    });
    const box = $('#cart-items'), empty = $('#cart-empty'), foot = $('#cart-foot');
    if (!box) return;
    box.innerHTML = cart.map(i => `
      <div class="line">
        ${thumb(i, 64)}
        <div class="line-info">
          <div class="line-top">
            <b>${esc(i.n)}</b>
            <span class="line-price">${pricePair(i, i.q)} <small>جنيه</small></span>
            <button type="button" class="line-del" data-del="${esc(keyOf(i))}" aria-label="احذف ${esc(i.n)} من السلة">✕</button>
          </div>
          <small>${esc(i.vn || '')}${i.vn ? ' · ' : ''}${esc(i.ul || i.un)}</small>
          <div class="line-qty">
            <button type="button" data-cq="${esc(keyOf(i))}" data-d="1" aria-label="زود">+</button>
            <span>${i.q}</span>
            <button type="button" data-cq="${esc(keyOf(i))}" data-d="-1" aria-label="قلل">−</button>
          </div>
        </div>
      </div>`).join('');
    const has = cart.length > 0;
    empty.hidden = has; box.hidden = !has; foot.hidden = !has;
    const showSave2 = savedAmount() > 0;
    const t = $('#cart-total'); if (t) t.innerHTML = showSave2
      ? `<s class="price-was">${money2(gross())}</s><span class="price-off">${money2(total())}</span> <small class="unit">جنيه</small>`
      : money2(total()) + ' <small class="unit">جنيه</small>';
    syncCardSteps();
    const dWa = $('#drawer-wa'); if (dWa) dWa.href = waMsg(cart, {});
    let sv2 = $('#cart-save');
    if (showSave2) {
      if (!sv2 && t && t.parentNode && t.parentNode.parentNode) {
        sv2 = document.createElement('div'); sv2.id = 'cart-save'; sv2.className = 'total-save';
        t.parentNode.parentNode.insertBefore(sv2, t.parentNode.nextSibling);
      }
      if (sv2) sv2.textContent = 'وفّرت ' + money2(savedAmount()) + ' جنيه';
    } else if (sv2) { sv2.remove(); }
    renderCartBar();
    renderCartPage();
    document.dispatchEvent(new CustomEvent('cart:changed'));
  }

  /* (٢١/١٢) الزائر الراجع: لو رجع بعد غياب وفيه حاجة في سلته، بنقوله بصراحة
     إن سلته مستنياه. بتظهر مرة واحدة كل ١٢ ساعة، وبتتقفل بزرار. */
  const VISIT_KEY = 'draz_visit_v1', BACK_KEY = 'draz_back_v1';
  /* (٢١/١٢) بند ٩: بنفتكر آخر صنف الزبون فتحه */
  const SEEN_KEY = 'draz_lastseen_v1';
  function rememberSeen() {
    try {
      if (location.pathname.indexOf('/p/') !== 0) return;
      const h1 = document.querySelector('h1');
      const name = (h1 && h1.textContent || document.title || '').trim().slice(0, 80);
      localStorage.setItem(SEEN_KEY, JSON.stringify({ u: location.pathname + location.search, n: name, t: Date.now() }));
    } catch (e) {}
  }
  function showContinue() {
    try {
      if (location.pathname !== '/') return;
      const o = JSON.parse(localStorage.getItem(SEEN_KEY) || 'null');
      if (!o || !o.u || !o.n) return;
      if (Date.now() - (Number(o.t) || 0) > 30 * 24 * 3600 * 1000) return;
      if (document.querySelector('.continue-strip')) return;
      const el = document.createElement('div');
      el.className = 'continue-strip';
      el.innerHTML = '<div class="continue-in"><span class="continue-txt">كمّل من حيث ما وقفت: <b>' + o.n.replace(/[<>&]/g, '') + '</b></span>'
        + '<a class="continue-go" href="' + o.u.replace(/"/g, '') + '">ارجع للصنف</a></div>';
      const main = document.querySelector('main') || document.body;
      main.insertBefore(el, main.firstChild);
    } catch (e) {}
  }
  function showBackBanner() {
    if (!cart.length) return;
    if (location.pathname.indexOf('/order') === 0) return;   /* صفحة الطلب ما تتغطاش بأي شريط */
    let last = 0;
    try { last = Number(localStorage.getItem(VISIT_KEY) || 0) || 0; } catch (e) {}
    try { localStorage.setItem(VISIT_KEY, String(Date.now())); } catch (e) {}
    if (!last) return;                                   /* أول زيارة — مفيش ترحيب برجوع */
    const gap = Date.now() - last;
    if (gap < 30 * 60 * 1000) return;                     /* نفس الجلسة تقريبًا */
    try { if (Date.now() - (Number(localStorage.getItem(BACK_KEY) || 0) || 0) < 12 * 3600 * 1000) return; } catch (e) {}
    if (document.querySelector('.back-banner')) return;
    const n = cart.length, units = count();
    const nWord = n === 1 ? 'صنف واحد' : (n === 2 ? 'صنفين' : (n <= 10 ? n + ' أصناف' : n + ' صنف'));
    const el = document.createElement('div');
    el.className = 'back-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="back-banner-in">'
      + '<div class="back-banner-row">'
      + '<span class="back-banner-txt">أهلاً بيك تاني — سلتك فيها <b>' + nWord + '</b> (' + units + ' وحدة) مستنياك</span>'
      + '<button type="button" class="back-banner-x" aria-label="اقفل الرسالة">✕</button>'
      + '</div>'
      + '<a class="back-banner-go" href="/cart/">كمّل من هنا</a>'
      + '</div>';
    const x = el.querySelector('.back-banner-x');
    if (x) x.addEventListener('click', () => { el.remove(); });
    /* بيتحط جوّه <main> كأول عنصر: بياخد مكانه في التدفق، فمستحيل يتغطى بالهيدر
       ومستحيل يتقص. لو مفيش main بيرجع لأول عنصر في body. */
    const main = document.querySelector('main') || document.body;
    main.insertBefore(el, main.firstChild);
    try { localStorage.setItem(BACK_KEY, String(Date.now())); } catch (e) {}
  }
  if (typeof document !== 'undefined') {
    const boot = () => { rememberSeen(); showContinue(); showBackBanner(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else setTimeout(boot, 0);
  }

  document.addEventListener('click', ev => {
    const csb = ev.target.closest && ev.target.closest('[data-cstep]');
    if (csb) {
      const step = csb.closest('.card-step');
      const k = step && step.getAttribute('data-k');
      const it = k && cart.find(x => keyOf(x) === k);
      if (it) setQty(k, it.q + (+csb.dataset.cstep));
      return;
    }
    const open = ev.target.closest('[data-cart-open]');
    if (open) { ev.preventDefault(); openCart(); return; }
    if (ev.target.closest('[data-cart-close]')) { closeCart(); return; }
    if (ev.target.id === 'cart-overlay') { closeCart(); return; }
    const del = ev.target.closest('[data-del]');
    if (del) { removeItem(del.dataset.del); toast('اتشال من السلة'); return; }
    const clr = ev.target.closest('[data-clear-cart]');
    if (clr) {
      if (clr.dataset.armed === '1') {
        clr.dataset.armed = '0';
        clearTimeout(clr._t);
        clearAllCart();
        return;
      }
      clr.dataset.armed = '1';
      clr.dataset.label = clr.textContent;
      clr.textContent = 'متأكد؟ اضغط تاني للتفريغ';
      clearTimeout(clr._t);
      clr._t = setTimeout(() => { clr.dataset.armed = '0'; clr.textContent = clr.dataset.label || 'فرّغ السلة'; }, 5000);
      return;
    }
    const addBtn = ev.target.closest('[data-add]');
    if (addBtn) {
      ev.preventDefault();
      try {
        const it = JSON.parse(addBtn.dataset.add);
        /* (٢٩/١٢) إسلام: «لما اضغط عليها مش ينفع اضغط على سلة تاني». الزرار
           ما بقاش بيتقفل ولا بيفتح السلة — كل ضغطة بتزوّد سطر الصنف نفسه،
           ولو المقاس مختلف بتتعمل/بتتزوّد خانته الصح. */

        /* (٢٤/١٢) السعر اللي بيدخل السلة بيتقرا من /api/prices وقت الإضافة،
           مش من data-add. السبب: data-add رقم مولّد وقت البناء، ولو السعر
           اتغيّر في الشيت بعد البناء، العميل كان بيضيف للسلة بسعر قديم
           (اتقاس: ٥ أصناف من ٣٩ كانوا أقل من سعر الشيت). */
        const lv = liveFor(it.s, it.vn, it.un);
        const priced = Object.assign({}, it, lv ? { p: lv.l, ep: lv.off ? lv.p : undefined } : {});
        const stepEl = addBtn.closest('.card') ? addBtn.closest('.card').querySelector('.qs-val') : null;
        const qty = Math.min(99, Math.max(1, parseInt((stepEl && (stepEl.value || stepEl.textContent)) || '1', 10) || 1));
        add(priced, qty);
        /* (٢٩/١٢) بعد الإضافة العدّاد يرجع ١: كل ضغطة بعد كده تزوّد واحد */
        if (stepEl && stepEl.tagName === 'INPUT') stepEl.value = '1';
        if (stepEl && stepEl.tagName !== 'INPUT') stepEl.textContent = '1';
        track('add_to_cart', { item_id: priced.s, item_name: priced.n + (priced.vn ? ' — ' + priced.vn : ''), value: priced.p, quantity: qty, currency: 'EGP' });
      } catch (e) {}
      return;
    }
    const q = ev.target.closest('[data-cq]');
    if (q) {
      const k = q.dataset.cq, d = +q.dataset.d;
      const it = cart.find(x => keyOf(x) === k);
      if (it) setQty(k, it.q + d);
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href^="https://wa.me/"]');
    if (a && a.id !== 'pdp-wa' && a.id !== 'order-send') track('whatsapp_click', { location: a.closest('.pfoot, footer, .contact-strip') ? 'page' : 'header' });
  }, true);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  let toastT;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    const d = $('#cart-drawer'), foot = $('#cart-foot');
    const sheet = window.matchMedia('(max-width:900px)').matches;
    /* والسلة مفتوحة، الـCSS بيحط التوست فوق الشاشة، فمنسيبش bottom مكتوب في العنصر نفسه */
    const topMode = document.body.classList.contains('drawer-open');
    t.style.insetBlockEnd = (sheet && !topMode && d && !d.hidden && foot && !foot.hidden)
      ? Math.round(foot.getBoundingClientRect().height + 14) + 'px' : '';
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }
  renderCart();
  mountClearCart();
  wireCoupon();
  document.addEventListener('cart:changed', () => { if (!paintingQuote) refreshQuote(); });
  if (cart.length) refreshQuote(true);

  if (location.hash === '#cart') setTimeout(openCart, 60);

  /* ---------------- product page ---------------- */
  const pdpEl = $('#pdp-data');
  if (pdpEl) {
    const p = JSON.parse(pdpEl.textContent);
    let vi = 0, ui = p.variants[0].default, qty = 1;
    const priceEl = $('#pdp-price'), unitEl = $('#pdp-unit'), subEl = $('#pdp-sub'),
      totalEl = $('#pdp-total'), qtyEl = $('#pdp-qty'),
      unitLabel = $('#pdp-unitlabel'), barPrice = $('#bar-price'), barUnit = $('#bar-unit'),
      waBtn = $('#pdp-wa');
    /* الوحدات: لو الصفحة فيها أكتر من وحدة للسعر، بنبني اختيار الوحدة تحت اختيار الصنف */
    let unitsBox = $('#pdp-units');
    if (!unitsBox) {
      const vBox = $('#pdp-variants');
      if (vBox && vBox.parentElement && vBox.parentElement.parentElement) {
        const blk = document.createElement('div');
        blk.className = 'opt-block';
        blk.id = 'pdp-units-block';
        blk.innerHTML = '<div class="opt-label">اختار الوحدة</div><div class="opt-grid" id="pdp-units"></div>';
        vBox.parentElement.parentElement.insertAdjacentElement('afterend', blk);
        unitsBox = $('#pdp-units');
      }
    }

    /* صورة المقاس: أي مقاس ممكن يكون له صورته، واللي ملهوش صورة بياخد صورة المنتج */
    const imgEl = $('#pdp-img');
    const baseSrc = imgEl ? imgEl.getAttribute('src') : '';
    const baseSet = imgEl ? imgEl.getAttribute('srcset') : '';
    function paintImg(v) {
      if (!imgEl) return;
      if (v.img) {
        imgEl.src = imgUrl(v.img, 800);
        imgEl.srcset = /^\//.test(v.img || '') ? imgUrl(v.img, 800) : imgUrl(v.img, 400) + ' 400w, ' + imgUrl(v.img, 800) + ' 800w';
        imgEl.setAttribute('data-vimg', v.img);
      } else if (imgEl.hasAttribute('data-vimg')) {
        imgEl.src = baseSrc;
        imgEl.srcset = baseSet;
        imgEl.removeAttribute('data-vimg');
      }
      /* كوبايات الكرتون: وصف واحد للصورة المطبوعة بشعار DRAZ + المقاس المعروض */
      const cupAlt = IMG_ALT[p.slug || p.s];
      const varAlt = IMG_ALT_VAR[(p.slug || p.s) + '|' + vi];
      imgEl.alt = varAlt
        ? varAlt
        : (cupAlt
          ? cupAlt + ' — ' + String(vname() || p.name || '').replace(ALT_STRIP, '')
          : p.name + (vname() ? ' — ' + vname() : ''));
    }

    const opt = () => p.variants[vi].opts[ui];
    const vname = () => { const v = p.variants[vi].name; return v === p.name ? '' : v; };

    function paintUnits() {
      const blk = $('#pdp-units-block');
      if (blk) blk.hidden = p.variants[vi].opts.length < 2;
      if (!unitsBox) return;
      unitsBox.innerHTML = p.variants[vi].opts.map((o, k) =>
        `<button type="button" class="opt" data-ui="${k}" aria-pressed="${k === ui}">${esc(o.unit)}<small>${money(o.price)} جنيه</small></button>`).join('');
    }
    /* (٢٥/١٢) العنوان يتبع الخيار المحدد. عيب الفحص اليومي: لينك بـ?vi=&ui=
       كان بيعرض المقاس والسعر الصح والعنوان يفضل على المقاس الافتراضي (١١ لينك
       من ٥٥). الشكل محفوظ زي السيرفر بالحرف: «<اسم الخيار> — <الوحدة> | دراز للتجارة». */
    let TITLE_TAIL = null;
    function syncTitle() {
      try {
        const v = p.variants[vi];
        if (!v || !v.name) return;
        const cur = String(document.title || '');
        /* الذيول بتتحسب مرة واحدة من عنوان السيرفر الأصلي: اسم الخيار نفسه فيه
           «—» (زي «أطباق فوم — ثمن كيلو»)، فلو حسبناها كل مرة من العنوان الحالي
           الاسم كان بيتراكم على نفسه. */
        if (TITLE_TAIL === null) {
          const i = cur.lastIndexOf(' — ');
          TITLE_TAIL = i > 0 ? cur.slice(i) : ' | دراز للتجارة';
        }
        const next = v.name + TITLE_TAIL;
        if (next !== cur) document.title = next;
      } catch (e) {}
    }

    function paint() {
      const o = opt(), v = p.variants[vi];
      paintImg(v);
      const d = o.d || null;
      const lv = liveFor(p.slug, v.name, o.unit);
      /* مفيش سعر من الخدمة = مفيش بيع. الرقم المطبوع مش بديل للسعر الحي. */
      /* (٢٣/١٢) قرار إسلام: الصنف اللي ملهوش سعر في الخدمة ما يتباعش برقم مطبوع.
         priced = الخدمة جاهزة + الصنف موجود فيها. لو مش موجود: الحالة المحايدة والقفل. */
      const priced = priceReady() && !!lv;
      /* لسه مفيش خريطة أسعار (أول رسم قبل ما /api/prices يرد): بنعرض السعر
         المحقون وقت البناء، والقفل بيتقرر من حالة السعر مش من وجود الخريطة. */
      const listP = lv ? lv.l : o.price;
      const effP = lv ? lv.p : (d ? d.p : o.price);
      const off = priced && !!lv && effP < listP;
      if (!priced) {
        /* (٢٤/١٢) مفيش رقم جديد من الخدمة: بنرسم سعر المقاس المختار من نفس
           أرقام الصفحة (اللي الكارت والشرائح بيعرضوها). قبل كده كان بيسيب رقم
           اللقطة (سعر المقاس الافتراضي) بينما الاسم بيتغيّر — اسم مقاس وسعر
           مقاس تاني على نفس الشاشة. لو السعر مش متحقق، مفيش رقم خالص. */
        if (priceEl && listP > 0 && window.__drazPriceVerified !== false) priceEl.innerHTML = money(listP);
      } else {
        priceEl.innerHTML = off
          ? `<s class="price-was">${money(listP)}</s> <span class="price-off">${money(effP)}</span>`
          : money(listP);
        /* (٢٣/١٢) فك القفل لما السعر يبقى جاهز. المشكلة اللي اتصلحت: أول رسم بيحصل
           قبل ما /api/prices يرجع، فـlockBuy() بيقفل الأزرار — وما كانش فيه أي مسار
           بيفك القفل بعد كده، فالزرار يفضل مقفول للأبد حتى والسعر ظاهر والصنف متاح.
           الشرط بيسيب حالة «غير متوفر» زي ما هي (النص بيتحط في مسار /api/state). */
        ['pdp-price', 'bar-price'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.classList.remove('price-pending');
        });
        ['pdp-add', 'bar-add', 'pdp-buynow'].forEach((id) => {
          const b = document.getElementById(id);
          if (!b) return;
          if ((b.textContent || '').trim() === 'غير متوفر') return;
          b.disabled = false;
          b.removeAttribute('aria-disabled');
          b.classList.remove('is-loading');
          b.removeAttribute('aria-busy');
        });
      }
            syncTitle();
const offBadge = $('#pdp-offer');
      if (offBadge) {
        const pct = (lv && lv.pc) || (d && d.pct) || 0;
        offBadge.hidden = !off;
        if (off) offBadge.textContent = 'خصم' + (pct ? ' ' + pct + '٪' : '');
      }
      unitEl.textContent = '/ ' + o.unit;
      /* المقاس المختار مكتوب فوق السعر، وفي الشريط السفلي الثابت كمان —
         نفس نمط أمازون: العميل اللي بيسكرول للسعر يتأكد هو بيشتري أنهي مقاس
         من غير ما يرجع لأزرار المقاسات. النص بيتحط في سطره لوحده، مش على أي
         عنصر بيتداس. */
      /* الاسم من زرار المقاس نفسه — هو بالظبط اللي العميل شافه في الشبكة،
         من غير السعر اللي جوّه <small>. */
      const pickBtn = document.querySelectorAll('#pdp-variants .opt')[vi];
      let pickName = '';
      if (pickBtn) {
        const pSmall = pickBtn.querySelector('small');
        pickName = String(pickBtn.textContent || '');
        if (pSmall) pickName = pickName.replace(String(pSmall.textContent || ''), '');
        pickName = pickName.replace(/\s+/g, ' ').trim();
      }
      const priceBox = priceEl && priceEl.closest ? priceEl.closest('.price-box') : null;
      if (priceBox) {
        let pick = document.getElementById('pdp-pick');
        if (!pick) {
          pick = document.createElement('p');
          pick.id = 'pdp-pick';
          pick.className = 'price-pick';
          priceBox.insertBefore(pick, priceBox.firstChild);
        }
        pick.textContent = pickName ? ('المقاس المختار: ' + pickName) : '';
        pick.hidden = !pickName;
      }
      const barBox = barPrice && barPrice.parentElement ? barPrice.parentElement : null;
      if (barBox) {
        let bp = document.getElementById('bar-pick');
        if (!bp) {
          bp = document.createElement('div');
          bp.id = 'bar-pick';
          bp.className = 'bar-pick';
          barBox.insertBefore(bp, barBox.firstChild);
        }
        bp.textContent = pickName;
        bp.hidden = !pickName;
      }
      const subRaw = String(o.qty || v.cartonQty || '');
      /* الوحدة هي اللي تحدد الكلام: رول/كيلو/طبق مش «قطعة»، والعدد ١ مش بيتكتب
         «١ قطعة» على صنف بيتباع بالرول. */
      subEl.textContent = o.uc
        ? ('الوحدة: ' + o.unit + ' (' + o.uc + ')')
        : (String(subRaw) === '1'
          ? ('الوحدة: ' + o.unit)
          : (/^\d+$/.test(subRaw) ? subRaw + ' ' + (o.piece || 'قطعة') : subRaw));
      /* (٢٣/١٢) قرار إسلام: لما الوحدة أكبر من القطعة (كرتونة/باكت/شكارة) بنكتب
         سعر القطعة الواحدة تحت سطر الوحدة — السعر ÷ عدد القطع، من غير أي رقم مخترع. */
      (function perPiece() {
        var box = subEl.parentNode;
        if (!box) return;
        var el = document.getElementById('pdp-perpiece');
        var m = /(\d[\d,]*)/.exec(String(subRaw || ''));
        var n = m ? Number(m[1].replace(/,/g, '')) : 0;
        var p = Number(effP);
        var show = n >= 2 && isFinite(p) && p > 0 && o.unit !== 'قطعة';
        if (!show) { if (el) el.hidden = true; return; }
        if (!el) {
          el = document.createElement('div');
          el.id = 'pdp-perpiece';
          el.className = 'price-perpiece';
          box.insertBefore(el, subEl.nextSibling);
        }
        var per = p / n;
        el.hidden = false;
        el.textContent = per >= 1
          ? ('القطعة بـ ' + money(Math.round(per * 100) / 100) + ' جنيه')
          : ('القطعة بـ ' + Math.round(per * 100) + ' قرش');
      })();
      /* توضيح الوحدة على صفحة الصنف — نفس الأربعة اللي في _unitfactor.js.
         الشيت بيبيعهم بالعمود والموقع بالكرتونة (20 عمود = كرتونة). */
      const qcEl = document.querySelector('[data-quote-code]');
      const pdpCode = qcEl ? String(qcEl.getAttribute('data-quote-code') || '') : '';
      const UNIT_NOTE = { 'ITM-012': '20 عمود', 'ITM-016': '20 عمود', 'ITM-017': '20 عمود', 'ITM-018': '20 عمود' };
      const uNote = UNIT_NOTE[pdpCode] || '';
      unitLabel.textContent = '× ' + o.unit + (uNote ? ' (' + uNote + ')' : '');
      const sellEl = $('#pdp-sell');
      if (sellEl) {
        const un = o.unit, m = /^(?:شوال|شكارة)\s*(.*)$/.exec(un);
        sellEl.textContent = 'الوحدة: ' + un + (uNote ? ' (' + uNote + ')' : '');
        
      }
      totalEl.innerHTML = !priced
        ? ''
        : (off
          ? `الإجمالي بعد الخصم: <b>${money2(effP * qty)} جنيه</b> <span class="sum-line-off">· الأساسي ${money2(listP * qty)} جنيه · وفّرت ${money2((listP - effP) * qty)} جنيه</span>`
          : `الإجمالي: <b>${money2(listP * qty)} جنيه</b>`);
      /* (٢٤/١٢) مفيش سعر من الخدمة: الشريط بيفضل على الرقم المولّد من اللقطة. */
      if (priced) {
        barPrice.innerHTML = ('<span class="pair">' + (off
          ? `<s class="price-was">${money(listP)}</s><span class="price-off">${money(effP)}</span>`
          : money(listP)) + '</span> <span style="font-size:13px;font-weight:700">جنيه</span>');
      } else if (priceEl && priceEl.innerHTML.trim()) {
        /* (٢٤/١٢) تناقض سعر: الشريط الثابت كان بيفضل على رقم اللقطة بينما سعر
           الصفحة بيتغيّر مع المقاس المختار — نفس الصنف برقمين على نفس الشاشة.
           الشريط بقى ينسخ سعر الصفحة نفسه بالحرف، فمستحيل يختلفوا. */
        barPrice.innerHTML = priceEl.innerHTML;
      }
      barUnit.textContent = o.unit;
      /* رسالة واتساب من غير سعر لما السعر لسه مش مؤكد — بنسأل عن السعر الحالي. */
      waBtn.href = priced
        ? waMsg([{ name: p.name, vn: vname(), q: qty, un: o.unit, p: listP, ep: lv ? effP : undefined, s: p.slug, v: vi, u: ui }])
        : ('https://wa.me/201044880824?text=' + encodeURIComponent('السلام عليكم، عايز أعرف سعر ' + p.name + (vname() ? ' — ' + vname() : '') + ' (' + o.unit + ') من موقع دراز للتجارة.'));
      const qBtn = $('#pdp-quote');
      if (qBtn) qBtn.href = quoteMsg({ name: p.name, vn: vname(), code: v.code || '', qty, unit: o.unit });
    }
    try { window.__drazPdpPaint = paint; } catch (e) {}
    function selectVariant(k) {
      vi = k;
      const v = p.variants[vi];
      ui = Math.min(v.default, v.opts.length - 1);
      $$('#pdp-variants .opt').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.vi === vi)));
      paintUnits(); paint();
    }
    $$('#pdp-variants .opt').forEach(b => b.addEventListener('click', () => selectVariant(+b.dataset.vi)));
    if (unitsBox) unitsBox.addEventListener('click', e => {
      const b = e.target.closest('[data-ui]'); if (!b) return;
      ui = +b.dataset.ui;
      $$('.opt', unitsBox).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.ui === ui)));
      paint();
    });
    $$('[data-q]').forEach(b => b.addEventListener('click', () => {
      qty = Math.max(1, Math.min(MAX_Q, qty + (+b.dataset.q)));
      qtyEl.value = qty; paint();
    }));
    qtyEl.addEventListener('input', () => {
      const n = parseInt(qtyEl.value, 10);
      qty = isNaN(n) || n < 1 ? 1 : Math.min(MAX_Q, n);
      paint();
    });
    qtyEl.addEventListener('blur', () => { qtyEl.value = qty; });

    /* (٢٣/١٢) الكمية تتزامن مع السلة: لو الصنف بنفس المقاس والوحدة موجود أصلًا،
       الحقل يفتح على كميته بدل ١. */
    try {
      const inCart = (cart || []).find(i => i && i.s === p.slug && (+i.v || 0) === vi && (+i.u || 0) === ui);
      if (inCart && inCart.q) {
        qty = Math.max(1, Math.min(MAX_Q, parseInt(inCart.q, 10) || 1));
        qtyEl.value = qty;
      }
    } catch (e) {}

    function doAdd() {
      const o = opt(), v = p.variants[vi];
      /* مش بنفتح السلة فوق الصفحة: العميل يفضل في مكانه، والشريط تحت بيعدّل
         العدد والإجمالي، فمش حاسس إنه خرج من الموقع ولا فقد السلة. */
      const dd = o.d || null;
      const lv = liveFor(p.slug, v.name, o.unit);
      /* الخدمة واقعة = مفيش إضافة للسلة. سعر البناء هو سعر الخدمة وقت البناء. */
      add({ s: p.slug, v: vi, u: ui, n: p.name, vn: vname(), un: o.unit,
        p: lv ? lv.l : o.price,
        ep: lv && lv.off ? lv.p : undefined,
        pc: dd ? dd.pct : undefined, img: (v.img || p.img) }, qty);
      track('add_to_cart', { item_id: p.slug, item_name: p.name + (vname() ? ' — ' + vname() : ''), value: o.price * qty, quantity: qty, currency: 'EGP' });
    }
    $('#pdp-add').addEventListener('click', doAdd);
    /* (٢٣/١٢) «اشتري الآن»: يضيف الكمية المختارة ويودّي على /order/ على طول.
       بيضاف جنب «ضيف للسلة» — من غير أي تغيير في ترتيب أو شكل الموجود. */
    (function () {
      const addBtn = $('#pdp-add');
      if (!addBtn || document.getElementById('pdp-buynow')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'pdp-buynow';
      b.className = 'btn btn-buynow btn-lg';
      b.textContent = 'اشتري الآن';
      addBtn.insertAdjacentElement('afterend', b);
      b.addEventListener('click', () => {
        if (b.disabled) return;
        doAdd();
        if (!priceReady()) return;
        location.href = '/order/';
      });
    })();
    try { document.documentElement.dataset.pdpBound = '1'; } catch (e) {}
    if (waBtn) waBtn.addEventListener('click', () => track('whatsapp_click', { item_id: p.slug, item_name: p.name, location: 'pdp' }));
    const barAdd = $('#bar-add'); if (barAdd) barAdd.addEventListener('click', doAdd);
    paint();
    /* نبدأ على أرخص اختيار بعد أول رسم، عشان السعر اللي العميل شافه على الكارت
       هو اللي يلاقيه هنا، ومهما كان ترتيب السكربتات */
    setTimeout(function () {
      /* الكارت بيشاور على مقاس معيّن: نفتح عليه بدل أرخص مقاس */
      try {
        const qp = new URLSearchParams(location.search);
        if (qp.has('vi')) {
          const pv = parseInt(qp.get('vi'), 10);
          if (p.variants[pv]) {
            vi = pv;
            const pu = parseInt(qp.get('ui') || '0', 10);
            ui = Math.min(isNaN(pu) ? 0 : pu, p.variants[pv].opts.length - 1);
            $$('#pdp-variants .opt').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.vi === vi)); });
            paintUnits(); paint();
            return;
          }
        }
      } catch (e) {}
      let best = Infinity, bv = 0, bu = p.variants[0].default;
      p.variants.forEach(function (v, i) {
        v.opts.forEach(function (o, k) {
          if (o && o.price > 0 && o.price < best) { best = o.price; bv = i; bu = k; }
        });
      });
      const v = p.variants[bv];
      if (!v || !v.opts[bu]) return;
      vi = bv; ui = bu;
      $$('#pdp-variants .opt').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.vi === vi)); });
      paintUnits(); paint();
    }, 0);
    paint();
    track('view_item', { item_id: p.slug, item_name: p.name, value: opt().price, currency: 'EGP' });
  }

  /* (٢٤/١٢) هدف «أضف»: المفرد بمعرّفه، وكارت العائلة بأرخص مقاس لحد ما العميل
     يدوس على شريحة — ساعتها الهدف بيتغيّر للمقاس المختار. */
  /* (٢٤/١٢) اسم عربي مضمون للسلة: ٨ أزرار «أضف» على /products/ كانت بتبعت الـslug
     كاسم (tk-paper-cups…) لأن الكارت بيتبني من مصدر مش فيه الاسم. بنقرا خريطة
     slug → اسم من items-data اللي على الصفحة نفسها، وبنسقط عليها لو الاسم لاتيني. */
  let NAME_BY_SLUG = null;
  function nameBySlug(slug) {
    if (NAME_BY_SLUG === null) {
      NAME_BY_SLUG = {};
      try {
        const el = document.getElementById('items-data');
        const rows = el ? JSON.parse(el.textContent || '[]') : [];
        for (const r of rows) {
          if (r && r.s && r.n && !NAME_BY_SLUG[r.s]) NAME_BY_SLUG[r.s] = r.n;
        }
      } catch (e) { NAME_BY_SLUG = {}; }
    }
    return NAME_BY_SLUG[slug] || '';
  }
  function cartName(it) {
    const raw = String((it && (it.n || it.vn)) || '').trim();
    if (raw && !/^[a-z0-9\-]+$/.test(raw)) return raw;
    return nameBySlug(it && it.s) || raw || String((it && it.s) || '');
  }

  function addTarget(it, flat, sizes) {
    /* (٢٨/١٢) اسم الصنف اللي بيروح للسلة = اسم الكارت الظاهر، مش اسم المقاس.
       قبل كده كروت المقاسات كانت بتبعت n='ثمن' فالسلة والواتساب يقولوا «ثمن». */
    const nm = disp(it) || cartName(it);
    if (flat) return { s: it.s, v: it.vi, u: it.ui, n: nm, vn: it.vn || '', un: it.un, p: it.p, img: it.i };
    if (sizes && sizes.length > 1) {
      let cheap = sizes[0];
      sizes.forEach(s => { if (Number(s.p) < Number(cheap.p)) cheap = s; });
      return { s: it.s, v: cheap.vi, u: cheap.ui, n: nm, vn: cheap.vn || '', un: cheap.un || it.b, p: cheap.p, img: it.i };
    }
    return { s: it.s, v: 0, u: 0, n: nm, vn: it.vn || '', un: it.u, p: it.p, img: it.i };
  }

  /* كارت المنتج — نفس الشكل في الرئيسية وصفحة المنتجات */
  function disp(it) { return ((it && (it.dn || it.n)) || '').replace(/\s*بالأغطية\s*/g, ' ').replace(/\s+/g, ' ').trim(); }
  function cardMarkup(it, eager) {
      const cartSvg = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11.2h10.1L20 7.4H6.4"/><circle cx="9.6" cy="19.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.2" cy="19.4" r="1.5" fill="currentColor" stroke="none"/></svg>';

      const load = eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"';
      /* (٢٦/١٢ — إسلام) صف مقاس واحد كان بيتعامل كـ«كارت مسطّح» حتى لو الصنف عنده
         أكتر من مقاس في sizes-data — فكان بيفضل كارت لوحده بدون شرائح (زي الاسكوتش). */
      const _pre = (window.__drazSizesOf ? window.__drazSizesOf(it) : (Array.isArray(it.sizes) ? it.sizes : null));
      const flat = it.vi !== undefined && !(_pre && _pre.length > 1);
      const sizes = (!flat && it.v > 1)
        ? (window.__drazSizesOf ? window.__drazSizesOf(it) : (Array.isArray(it.sizes) ? it.sizes : null))
        : null;
      const hasSizes = !!(sizes && sizes.length > 1);
      /* (٢٦/١٢ — إسلام) شارة «N مقاسات» مكررة مع «يوجد N أصناف» — اتشالت */
      const tag = '';
      /* صورة مشتركة بين أكتر من صنف: شيب صغير بقيمة الصنف المميزة فوق الصورة */
      /* (٢٦/١٢ — إسلام ٣:٥٦م) الشريحة السودا اللي على الصورة بتعرض اسم المقاس المختار
         اتشالت خلاص — الاسم موجود في صف الشرائط تحت، وكانت بتزحم الصورة. */
      const sizeChip = '';
      /* حالة واحدة للصنف من سجل الشيت: ظاهر / غير متوفر */
      const outTag = it.st === 'out' ? '<span class="card-out">غير متوفر</span>' : '';
      const dtag = it.op ? `<span class="card-offer">${it.dp > 1 ? 'خصم ' + it.dp + '٪' : 'خصم'}</span>` : '';
      /* صورة حقيقية بصيغة عمودية أو عريضة (اسمها real-) بتتعرض كاملة على أرضية كريمي،
         مش مقصوصة، ومفيش أي تكبير أو تحسين عليها. */
      const fitCls = (it.f || /real-/.test(it.i || '')) ? ' is-contain' : '';
      const dims = it.f ? `width="${it.iw}" height="${it.ih}"` : 'width="400" height="400"';
      return `<article class="card"${flat ? ` data-flat="1" data-vn="${esc(it.vn || it.n)}" data-un="${esc(it.un)}"` : ''}>
        <a class="card-media${fitCls}${it.i ? '' : ' has-noimg'}" href="/p/${it.s}/${flat ? '?vi=' + it.vi + '&ui=' + it.ui : ''}" aria-label="${esc(disp(it))}">
          ${it.i ? withWebp(it.i, `<img data-fb="1" onerror="this.onerror=null;this.src='/assets/og-logo-1200.png';this.classList.add('img-fallback')" src="${imgUrl(it.i, 400)}" srcset="${/^\//.test(it.i) ? imgUrl(it.i, 400) + ' 400w, ' + imgUrl(it.i, 800) + ' 800w' : imgUrl(it.i, 400) + ' 400w, ' + imgUrl(it.i, 800) + ' 800w'}" sizes="(max-width:760px) 45vw, 280px" alt="${esc(imgAlt(it))}" ${dims} ${load}>`) : ''}
          ${sizeChip}${tag}${dtag}
        </a>
        <div class="card-body">
          <span class="card-cat">${esc(it.c)}</span>
          <h3 class="card-title"><a href="${flat ? `/p/${it.s}/?vi=${it.vi}&ui=${it.ui}` : `/p/${it.s}/`}">${esc(disp(it)).replace("(مصنع برج)", '<span class="maker-line">(مصنع برج)</span>')}</a></h3>
          ${outTag}
          ${flat ? `<div class="card-qty">الوحدة: ${esc(it.ul || it.un)}${it.uq ? ' (' + esc(it.uq) + ')' : ''}</div>` : ''}
          ${hasSizes ? `<div class="card-sizes" role="group" aria-label="المقاسات">${sizes.map((s, si) => `<button type="button" class="size-chip${si === 0 ? ' is-on' : ''}" data-vi="${s.vi}" data-ui="${s.ui}" data-p="${s.p}" data-vn="${esc(s.vn || '')}" data-un="${esc(s.un || '')}" data-img="${esc(s.img || '')}" data-s="${esc(s.s || '')}" aria-pressed="${si === 0 ? 'true' : 'false'}">${esc((function(){try{var _sd=JSON.parse(document.getElementById('sizes-data').textContent)[s.s]||[];for(var _q=0;_q<_sd.length;_q++){if(_sd[_q].vi===s.vi&&_sd[_q].ui===s.ui&&_sd[_q].l)return _sd[_q].l;}}catch(e){}return s.l||s.un||'';})())}</button>`).join('')}</div>` : ''}
          <div class="card-price">${(!flat && it.v > 1) ? '<span class="from">من</span>' : ''}${it.op ? `<s class="price-was">${money(it.op)}</s> ` : ''}<span class="amount" data-price="${it.p != null ? it.p : priceOfSlug(it.s, it.p)}" data-slug="${esc(it.s)}">${money(it.p != null ? it.p : priceOfSlug(it.s, it.p))}</span><span class="cur">جنيه / ${esc(flat ? it.un : (it.b || it.un || ''))}</span></div>
          <div class="card-actions"><a class="btn btn-primary" href="${flat ? `/p/${it.s}/?vi=${it.vi}&ui=${it.ui}` : `/p/${it.s}/`}">شوف التفاصيل</a>${(!it.noCart && it.st !== 'out') ? `<button type="button" class="btn btn-add" data-add='${esc(JSON.stringify(addTarget(it, flat, sizes)))}' aria-label="أضف ${esc(disp(it))}${it.un ? ' — ' + esc(it.un) : ''} للسلة">${cartSvg}<span>أضف</span></button>` : ''}<a class="btn-wa-card" href="${(window.drazWaCard ? window.drazWaCard(it) : 'https://wa.me/201044880824')}" target="_blank" rel="noopener noreferrer" aria-label="اطلب ${esc(it.n)} على واتساب">${(window.drazWaSvg || '')}<span>اطلب على واتساب</span></a></div>
        </div></article>`;
    
  }

  try { window.__drazCard = cardMarkup; } catch (e) {}

  /* (٢٩/١٢) حارس التكرار: إسلام شاف أصناف مكررة في الشريط. أي قائمة أصناف
     بتترسم بتعدي من هنا، فالصنف الواحد ما ينفعش يظهر مرتين مهما كانت البيانات. */
  window.__drazDedupe = function (list) {
    const seen = new Set();
    const seenName = new Set();
    return (list || []).filter(function (it) {
      const k = String((it && (it.s || it.slug || it.n)) || '');
      if (k) { if (seen.has(k)) return false; seen.add(k); }
      /* (٢٩/١٢) إسلام شاف «أصنافه مكررة»: صنفين بسلاجات مختلفة وبنفس الاسم
         الظاهر كانوا بيظهروا مرتين (علب مفصلي مدور - 150cc). الاسم الظاهر نفسه
         بيمنع التكرار كمان، مش السلاج بس. */
      const nm = String((it && (it.vn || it.dn || it.n)) || '').replace(/\s+/g, ' ').trim();
      if (nm) { if (seenName.has(nm)) return false; seenName.add(nm); }
      return true;
    });
  };

  /* (٢٤/١٢) بيانات المقاسات: البناء بيكتب بلوك sizes-data في كل صفحة فيها كروت
     (المقاس وأسماؤه وأسعاره من نفس مصدر الأسعار). ده مصدر الشرائح على أي صفحة. */
  let SIZE_DATA = null;
  function sizeData() {
    if (SIZE_DATA) return SIZE_DATA;
    SIZE_DATA = {};
    const el = document.getElementById('sizes-data');
    if (el) {
      try { SIZE_DATA = JSON.parse(el.textContent) || {}; } catch (e) { SIZE_DATA = {}; }
    }
    if (!Object.keys(SIZE_DATA).length) {
      ['items-data', 'home-more-data'].forEach(function (id) {
        const b = document.getElementById(id);
        if (!b) return;
        let rows = [];
        try { rows = JSON.parse(b.textContent) || []; } catch (e) { return; }
        const by = {};
        rows.forEach(function (r) { if (r && r.s && r.vi !== undefined) (by[r.s] = by[r.s] || []).push(r); });
        Object.keys(by).forEach(function (k) {
          const arr = by[k];
          if (arr.length < 2) return;
          SIZE_DATA[k] = arr.slice().sort(function (a, b2) { return (a.vi - b2.vi) || (a.ui - b2.ui); })
            .map(function (r) {
              return { vi: r.vi, ui: r.ui, vn: r.vn || '', un: r.un || '', p: r.p, l: r.chip || r.vn || r.un || '' };
            });
        });
      });
    }
    return SIZE_DATA;
  }
  function sizesForSlug(slug) {
    const d = sizeData()[slug];
    return (d && d.length > 1) ? d : null;
  }
  try { window.__drazSizesForSlug = sizesForSlug; } catch (e) {}

  /* ملاحظة معمارية (٢٤/١٢، طلب إسلام): الكارت **ملك السيرفر**. الشرائح وزرار
     «أضف» بيتولّدوا في البناء (deploy/bake_prices.py) وبيوصلوا في الـHTML.
     الكلاينت بيحدّث **قيم** بس (سعر، وحدة، هدف الزرار) — ممنوع يضيف عناصر أو
     يعيد بناء كارت. أي إعادة بناء هنا بتمسح شغل السيرفر، وده اللي كان بيلغي v3.1. */

  /* (٢٤/١٢) شريحة المقاس على كارت العائلة: بتغيّر السعر والوحدة، و«أضف» بيضيف
     المقاس المختار. السعر من نفس خريطة الأسعار الحية لو موجود، وإلا من اللقطة. */
  /* (٢٦/١٢ — إسلام) نص ظاهر على كارت العائلة: «متوفر مقاسات أخرى» جنب الشرائح */
  /* (٢٨/١٢) الشريحة المختارة لازم تبقى ظاهرة بالكامل في وضع السكون.
     القياس على الحي (٣٩٠): الصف 221–353 والشريحة المختارة 539–635 — يعني
     كانت بره حدود الكارت خالص وبتظهر مقطوعة. بنزحزح الصف لحد ما تبان كاملة. */
  function keepChipVisible(row) {
    try {
      if (!row || !row.getBoundingClientRect) return;
      var on = row.querySelector('.size-chip.is-on');
      if (!on) return;
      var rr = row.getBoundingClientRect();
      var cr = on.getBoundingClientRect();
      if (!rr.width) return;
      if (cr.left >= rr.left - 1 && cr.right <= rr.right + 1) return;
      /* (٢٩/١٢) كان هنا scrollIntoView({block:'nearest'}) — وده اللي كان بيسحب
         الصفحة رأسيًا كل ما العميل يقلب في المقاسات على الموبايل. التمرير
         الأفقي تحت بيحسبه بنفسه من غير ما يلمس موضع الصفحة. */
      rr = row.getBoundingClientRect(); cr = on.getBoundingClientRect();
      if (cr.right > rr.right + 1) row.scrollLeft -= (cr.right - rr.right) + 6;
      else if (cr.left < rr.left - 1) row.scrollLeft += (rr.left - cr.left) + 6;
    } catch (e) {}
  }
  function keepAllChipsVisible() {
    try {
      var all = document.querySelectorAll('.card-sizes');
      for (var i = 0; i < all.length; i++) keepChipVisible(all[i]);
    } catch (e) {}
  }
  if (typeof window !== 'undefined') {
    window.keepChipVisible = keepChipVisible;
    window.keepAllChipsVisible = keepAllChipsVisible;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', keepAllChipsVisible);
    else keepAllChipsVisible();
    window.addEventListener('load', keepAllChipsVisible);
    setTimeout(keepAllChipsVisible, 1200);
    setTimeout(keepAllChipsVisible, 3000);
  }

  function addSizesNote(root) {
    var scope = root || document;
    var rows = scope.querySelectorAll ? scope.querySelectorAll('.card-sizes') : [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r.parentNode) continue;
      keepChipVisible(r);
      var hostCheck = (r.parentNode && r.parentNode.classList && r.parentNode.classList.contains('sizes-wrap')) ? r.parentNode : r;
      var next = hostCheck.nextElementSibling;
      if (next && next.classList && next.classList.contains('sizes-note')) continue;
      if (r.closest('.card') && r.closest('.card').querySelector('.sizes-badge')) continue;
      /* (٢٦/١٢) غلاف ثابت حوالين شريط المقاسات + تلاشي فوق الطرفين */
      try {
        if (!r.parentNode.classList || !r.parentNode.classList.contains('sizes-wrap')) {
          var wrap = document.createElement('div');
          wrap.className = 'sizes-wrap';
          r.parentNode.insertBefore(wrap, r);
          wrap.appendChild(r);
        }
      } catch (e) {}
      var d = document.createElement('div');
      d.className = 'sizes-note';
      var n = r.querySelectorAll('.size-chip').length;
      var card = r.closest('.card');
      if (card) {
        var oldB = card.querySelector('.sizes-badge');
        if (oldB) { oldB.textContent = 'يوجد ' + n + ' مقاسات'; continue; }
        d.className = 'sizes-badge';
        d.textContent = 'يوجد ' + n + ' مقاسات';
        card.appendChild(d);
        continue;
      }
      d.textContent = (n > 1 ? 'يوجد ' + n + ' مقاسات' : 'متوفر مقاسات أخرى');
      var host = (r.parentNode && r.parentNode.classList && r.parentNode.classList.contains('sizes-wrap')) ? r.parentNode : r;
      host.parentNode.insertBefore(d, host.nextSibling);
    }
  }
  /* (٢٦/١٢ — إسلام) كمية جنب «أضف»: ١..٤ وأكتر، والقيمة تروح للسلة للمقاس المختار */
  function addQtyStep(root) {
    var scope = root || document;
    var acts = scope.querySelectorAll ? scope.querySelectorAll('.card-actions') : [];
    for (var i = 0; i < acts.length; i++) {
      var a = acts[i];
      if (a.querySelector('.qty-step')) continue;
      var addBtn = a.querySelector('[data-add]');
      if (!addBtn) continue;
      var box = document.createElement('div');
      box.className = 'qty-step';
      box.innerHTML = '<button type="button" class="qs-btn qs-minus" aria-label="كمية أقل">−</button>' +
                      '<input class="qs-val" type="number" inputmode="numeric" pattern="[0-9]*" min="1" max="99" step="1" value="1" aria-label="الكمية">' +
                      '<button type="button" class="qs-btn qs-plus" aria-label="كمية أكثر">+</button>';
      var buy = document.createElement('div');
      buy.className = 'buy-box';
      a.insertBefore(buy, addBtn);
      buy.appendChild(box);
      buy.appendChild(addBtn);
    }
  }
  document.addEventListener('click', function (e) {
    var q = e.target && e.target.closest ? e.target.closest('.qs-btn') : null;
    if (!q) return;
    e.preventDefault();
    var box = q.closest('.qty-step');
    var out = box ? box.querySelector('.qs-val') : null;
    if (!out) return;
    var d = q.classList.contains('qs-plus') ? 1 : -1;
    /* (٢٧/١٢) لو الصنف في السلة، العدّاد بيكتب على السلة على طول —
       مفيش عدّاد تاني ولا صف تاني بيظهر بعد الإضافة. */
    var k = box.getAttribute('data-k');
    if (k && cart.find(function (x) { return keyOf(x) === k; })) {
      var line = cart.find(function (x) { return keyOf(x) === k; });
      if (d < 0 && line.q <= 1) { removeItem(k); if (out.tagName === 'INPUT') out.value = '1'; syncCardSteps(); return; }
      setQty(k, line.q + d);
      syncCardSteps();
      return;
    }
    var v = parseInt(out.value || out.textContent, 10) || 1;
    v += d;
    v = Math.min(99, Math.max(1, v));
    /* العنصر دايمًا input رقمي — مفيش كتابة نصية عامة */
    if (out.tagName === 'INPUT') out.value = String(v);
    var minus = box.querySelector('.qs-minus');
    if (minus) { minus.textContent = '−'; minus.setAttribute('aria-label', 'كمية أقل'); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || !el.classList || !el.classList.contains('qs-val')) return;
    el.value = String(Math.min(99, Math.max(1, parseInt(el.value, 10) || 1)));
  });
  /* أي كارت جديد بيتضاف للصفحة لازم ياخد العدّاد والكمية */
  try {
    var _enhT = null;
    var _enh = function () { try { addSizesNote(); addQtyStep(); } catch (e) {} };
    new MutationObserver(function () {
      if (_enhT) return;
      _enhT = setTimeout(function () { _enhT = null; _enh(); }, 250);
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  try { window.__drazQtyStep = addQtyStep; } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { addQtyStep(); });
  else { addQtyStep(); }
  setTimeout(function () { addQtyStep(); }, 600);
  setTimeout(function () { addQtyStep(); }, 1500);
  setTimeout(function () { addQtyStep(); }, 3000);

  try { window.__drazSizesNote = addSizesNote; } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { addSizesNote(); });
  else { addSizesNote(); }
  setTimeout(function () { addSizesNote(); }, 600);
  setTimeout(function () { addSizesNote(); }, 1500);
  setTimeout(function () { addSizesNote(); }, 3000);

  document.addEventListener('click', function (e) {
    const chip = e.target && e.target.closest ? e.target.closest('.size-chip') : null;
    if (!chip) return;
    const card = chip.closest('article.card');
    if (!card) return;
    e.preventDefault();
    Array.prototype.forEach.call(card.querySelectorAll('.size-chip'), function (c) {
      const on = c === chip;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', String(on));
    });
    const p = Number(chip.getAttribute('data-p')) || 0;
    const un = chip.getAttribute('data-un') || '';
    const vn = chip.getAttribute('data-vn') || '';
    const link = card.querySelector('a[href^="/p/"]');
    const slug = link ? link.getAttribute('href').split('/')[2] : '';
    let live = null;
    try {
      live = window.__drazLiveResolve ? window.__drazLiveResolve(slug, vn, un)
        : (window.__drazLiveFor ? window.__drazLiveFor(slug, vn, un) : null);
    } catch (err) { live = null; }
    const eff = (live && Number(live.l || live.p)) ? Number(live.l || live.p) : p;
    const amt = card.querySelector('.amount');
    if (amt) {
      /* لو الأسعار مش متأكدة، منسيبش السطر فاضي — بنعرض سعر الشريحة نفسه */
      const ok = (window.__drazPriceVerified !== false);
      amt.textContent = (ok || eff > 0) ? (window.__drazMoney ? window.__drazMoney(eff) : String(eff)) : '';
      amt.setAttribute('data-price', eff);
    }
    /* (٢٦/١٢ — إسلام) كل شريحة بصورتها: لو الشريحة معاها صورة، صورة الكارت تتغيّر معاها */
    const imgAttr = chip.getAttribute('data-img') || '';
    if (imgAttr) {
      const im = card.querySelector('.card-media img');
      if (im) {
        const base = imgAttr.replace(/\.(webp|jpe?g|png)$/i, '');
        const w4 = base + '-400.webp', w8 = base + '-800.webp';
        /* (٢٦/١٢) الـfallback بـjpg: الـ<img> بيفضل jpg والـsource هو اللي webp */
        const j4 = base + '-400.jpg', j8 = base + '-800.jpg';
        im.removeAttribute('data-draz-ph');
        im.style.opacity = '1';
        im.setAttribute('src', j4);
        im.setAttribute('srcset', j4 + ' 400w, ' + j8 + ' 800w');
        /* لو الكارت فيه <picture><source>، الـsource هو اللي بياخد الأولوية */
        const srcEl = card.querySelector('.card-media picture source');
        if (srcEl) { srcEl.setAttribute('srcset', w4 + ' 400w, ' + w8 + ' 800w'); srcEl.setAttribute('type', 'image/webp'); }
      }
    }
    const from = card.querySelector('.card-price .from');
    if (from) from.remove();
    const cur = card.querySelector('.card-price .cur');
    if (cur) {
      const curUn = un || (cur.textContent || '').replace(/^\s*جنيه\s*\/\s*/, '').trim() || 'كرتونة';
      cur.textContent = 'جنيه / ' + curUn;
    }
    const add = card.querySelector('[data-add]');
    if (add) {
      let t = {};
      try { t = JSON.parse(String(add.getAttribute('data-add') || '{}').replace(/&quot;/g, '"').replace(/&#39;/g, "'")); } catch (err) { t = {}; }
      const chipSlug = chip.getAttribute('data-s') || '';
      if (chipSlug) t.s = chipSlug;
      t.s = t.s || slug;
      t.v = Number(chip.getAttribute('data-vi')) || 0;
      t.u = Number(chip.getAttribute('data-ui')) || 0;
      t.vn = vn; t.un = un; t.p = eff;
      if (imgAttr) t.img = imgAttr;
      add.setAttribute('data-add', JSON.stringify(t));
    }
    /* (٢٦/١٢) لينك «شوف التفاصيل» بيحفظ الشريحة المختارة: الدوس على «ربع»
       كان بيفتح صفحة الصنف على «ثمن». صفحة الصنف بتقرا ?vi=&ui= من زمان. */
    const vq = '?vi=' + (Number(chip.getAttribute('data-vi')) || 0) +
      '&ui=' + (Number(chip.getAttribute('data-ui')) || 0);
    Array.prototype.forEach.call(card.querySelectorAll('a[href^="/p/"]'), function (a) {
      const h = String(a.getAttribute('href') || '').split('?')[0];
      if (h) a.setAttribute('href', h + vq);
    });
    /* (٢٧/١٢) إعادة الرسم بعد تغيير المقاس: الزرار والعدّاد بيتبعوا المفتاح
       الجديد (slug|variant|unit). من غير السطر ده الكارت كان يفضل يقول
       «في السلة» وهو على مقاس تاني مش في السلة أصلاً. */
    try { syncCardSteps(); } catch (err) {}
  });

  /* ---------------- shop page ---------------- */
  const shopEl = $('#shop-data');
  if (shopEl) {
    const flatEl = $('#items-data');
    /* (٢٤/١٢) الكارت المجمّع (v3.1) هو اللي بيتعرض. قبل كده كان items-data
       (صف لكل مقاس) بياخد الأولوية، فالـJS كان بيستبدل كارت العائلة بكارت لكل
       مقاس بعد التحميل — v3.1 كان بيتلغي عند العميل. دلوقتي: العائلات من
       shop-data، وitems-data بيانات شرائح المقاسات بس. */
    const shopRows = (function () { try { return JSON.parse(shopEl.textContent); } catch (e) { return null; } })();
    const flatRows = (function () { try { return flatEl ? JSON.parse(flatEl.textContent) : null; } catch (e) { return null; } })();
    const items = shopRows || flatRows || [];
    const grid = $('#grid'), countEl = $('#count'), moreBtn = $('#more'),
      emptyEl = $('#empty'), resetBtn = $('#reset'), qInput = $('#q'), sortSel = $('#sort'),
      loadEndEl = $('#load-end');
    const PAGE = 36;
    let cat = 'all', q = '', sort = 'default', shown = PAGE;
    /* المقاسات: صف لكل مقاس من items-data (أو sizes اللي البناء بيحطها في shop-data) */
    const sizesBySlug = {};
    (flatRows || []).forEach(r => {
      if (r && r.s && r.vi !== undefined) (sizesBySlug[r.s] = sizesBySlug[r.s] || []).push(r);
    });
    /* (٢٦/١٢ — إسلام ٤:٠٣م) لافتة الشريحة: اسم المقاس/النوع بس. بناخد لافتة
       sizes-data لو موجودة وأقصر، وإلا الاسم من غير اسم العيلة. */
    let __sdCache = null;
    function __sd() {
      if (__sdCache) return __sdCache;
      __sdCache = {};
      try {
        const el = document.getElementById('sizes-data');
        if (el) __sdCache = JSON.parse(el.textContent) || {};
      } catch (e) {}
      return __sdCache;
    }
    /* (٢٦/١٢) لافتة الشريحة لصنف واحد داخل عيلة (سلوفان جوه أكياس) — من غير ما
       ندخّله sizes-data (ده كان بيخلط شرائح عيلة تانية على كارت الصنف). */
    const CHIP_LABEL_FIX = { 'sachet-bags-clear': 'سلوفان' };
    function shortLabel(r) {
      let raw = (r.chip || r.vn || r.un || '');
      if (CHIP_LABEL_FIX[r.s]) return CHIP_LABEL_FIX[r.s];
      let fam = '';
      try { fam = (window.__drazFamBySlug || {})[r.s] || ''; } catch (e) {}
      if (fam && raw.indexOf(fam) === 0) raw = raw.slice(fam.length).replace(/^[\s\-—]+/, '');
      let sdL = '';
      try {
        const g = __sd()[r.s] || [];
        for (let q = 0; q < g.length; q++) { if (g[q].vi === r.vi && g[q].ui === r.ui && g[q].l) { sdL = g[q].l; break; } }
      } catch (e) {}
      return (sdL && sdL.length < raw.length) ? sdL : raw;
    }
    const sizesOf = (it) => {
      if (Array.isArray(it.sizes) && it.sizes.length > 1) return it.sizes;
      if (window.__drazSizesForSlug) { const g = window.__drazSizesForSlug(it.s); if (g) return g; }
      const arr = sizesBySlug[it.s];
      if (!arr || arr.length < 2) return null;
      return arr.slice().sort((a, b) => (a.vi - b.vi) || (a.ui - b.ui))
        .map(r => ({ vi: r.vi, ui: r.ui, vn: r.vn || '', un: r.un || '', p: r.p, l: shortLabel(r) }));
    };
    try { window.__drazSizesOf = sizesOf; } catch (e) {}
    /* اللي ظاهر فعلًا في HTML هو المرجع: بنشيل من العائلات أي صنف البناء مخفيه،
       عشان الرسم بعد أي فلتر يطلع نفس اللي الزائر شافه بالظبط. */
    try {
      const shownSlugs = new Set($$('#grid article.card a[href^="/p/"]')
        .map(a => (a.getAttribute('href') || '').split('/')[2]).filter(Boolean));
      if (shownSlugs.size) {
        const keep = items.filter(it => shownSlugs.has(it.s));
        if (keep.length) { items.length = 0; keep.forEach(it => items.push(it)); }
      }
    } catch (e) {}
    const norm = s => String(s).normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .toLowerCase();

    /* (٢٨/١٢ ٨:٢٥ص — عيب #٢) سطر «N صنف · M مقاس» فوق الشبكة كان ثابت على
       إجمالي الكتالوج، فبعد بحث بدون نتيجة كان لسه بيقول ٤٦ صنف. بنحفظ الأرقام
       الأصلية وبنبدّلها بعدد النتائج وقت الفلترة، وبنرجّعها لما الفلتر يتفضّى. */
    const famEl = document.querySelector('[data-n-fams]');
    const szEl = document.querySelector('[data-n-sizes]');
    const CANON_FAMS = famEl ? famEl.textContent.trim() : '';
    const CANON_SIZES = szEl ? szEl.textContent.trim() : '';
    const params = new URLSearchParams(location.search);
    if (params.get('c')) cat = params.get('c');
    if (params.get('q')) { q = params.get('q'); qInput.value = q; }

    const UNIT_WORDS = new Set(['كرتونه', 'كرتون', 'كراتين', 'عمود', 'اعمده', 'باكت', 'باكيت', 'شوال', 'كيلو', 'علبه', 'علب']);
    const cleanQ = v => norm(v).split(' ').map(t => (t.length > 3 && t.startsWith('ال')) ? t.slice(2) : t)
      .filter(t => t && !UNIT_WORDS.has(t)).join(' ');
    function list() {
      const nq = cleanQ(q);
      const toks = nq ? nq.split(' ').filter(Boolean) : [];
      let out = items.filter(it => {
        if (cat !== 'all' && it.cs !== cat) return false;
        if (!toks.length) return true;
        /* البحث بيغطي الاسم والمقاس والقسم والكود مش الوصف بس — الاسم هو أول
           حاجة الزائر بيكتبها، ولازم يتبع السجل زي الكارت بالظبط. */
        const blob = norm([it.n, it.vn, it.un, it.c, it.code, it.x].filter(Boolean).join(' '));
        return toks.every(t => blob.includes(t));
      });
      if (sort === 'price-asc') out = out.slice().sort((a, b) => a.p - b.p);
      else if (sort === 'price-desc') out = out.slice().sort((a, b) => b.p - a.p);
      else if (sort === 'name') out = out.slice().sort((a, b) => a.n.localeCompare(b.n, 'ar'));
      return out;
    }
    const cartSvg = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2l2.3 11.2h10.1L20 7.4H6.4"/><circle cx="9.6" cy="19.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="17.2" cy="19.4" r="1.5" fill="currentColor" stroke="none"/></svg>';
    function cardHtml(it, eager) { return cardMarkup(it, eager); }
    /* ⚠️ الكارت ملك السيرفر — ممنوع إعادة بناء كروت المنتجات في المتصفح.
       (٢٤/١٢، طلب إسلام: الحل الجذري مش موضعي). الصفحة بتتبني مرتين — سيرفر
       وكلاينت — وأي اختلاف بينهم الكلاينت كان بيكسب ويتمسح شغل السيرفر، وده
       اللي كان بيلغي v3.1 ويفلطح الكارت بعد التحميل.
       القاعدة هنا: الفلترة بتخفي/تظهر الكروت الموجودة، والترتيب بنقل نفس
       العناصر (appendChild). مفيش innerHTML لكروت، ومفيش كارت جديد بيتولد
       إلا لصنف مش موجود في الصفحة خالص (بعد تحديث الكتالوج). */
    function cardSlugOf(card) {
      const a = card.querySelector('a[href^="/p/"]');
      return a ? (a.getAttribute('href') || '').split('/')[2] : '';
    }
    function render() {
      const out = list();
      const order = new Map(out.map((it, i) => [it.s, i]));
      const cards = $$('#grid article.card');
      const bySlug = new Map();
      cards.forEach(c => {
        const sl = cardSlugOf(c);
        const idx = order.has(sl) ? order.get(sl) : -1;
        /* (٢٤/١٢) من غير فلتر ولا بحث: كل الكروت ظاهرة. قبل كده كارت صنف
           مش موجود في صفوف البيانات كان بيتخفي، فالعدّاد يقول ٤٩ والشيب ٥٢. */
        const unfiltered = cat === 'all' && !cleanQ(q);
        c.hidden = unfiltered ? false : !(idx >= 0 && idx < shown);
        if (!bySlug.has(sl)) bySlug.set(sl, []);
        bySlug.get(sl).push(c);
      });
      /* الترتيب: نقل نفس عناصر الكروت — مش بناء كروت جديدة */
      if (grid) {
        out.slice(0, shown).forEach(it => {
          const arr = bySlug.get(it.s);
          if (arr && arr.length) grid.appendChild(arr.shift());
        });
      }
      /* (٢٤/١٢) العدّاد بعدد الكروت الظاهرة مش بعدد صفوف البيانات: بقى للصنف
         الواحد أكتر من كارت (أنواع مختلفة بنفس الـslug)، فكان العدّاد يقول ٣٩
         والشيب يقول ٥٢ على نفس الشاشة. رقم واحد. */
      const shownCards = cards.filter(c => !c.hidden).length;
      /* العدّاد فوق الشبكة يتبع الفلتر — ويرجع للرقم الكانوني لما يتفضّى */
      try {
        const filtering = (cat !== 'all') || !!cleanQ(q);
        if (famEl && CANON_FAMS) famEl.textContent = filtering ? String(shownCards) : CANON_FAMS;
        if (szEl && CANON_SIZES) szEl.textContent = filtering ? String(out.length) : CANON_SIZES;
      } catch (e) {}
      emptyEl.hidden = shownCards > 0;
      countEl.textContent = shownCards ? `${shownCards} ${itemsWord(shownCards)}` : '';
      moreBtn.hidden = shownCards <= shown;
      if (loadEndEl) {
        const finished = shownCards > 0 && shownCards <= shown;
        loadEndEl.hidden = !finished;
        loadEndEl.textContent = finished ? 'دي كل الأصناف — ' + shownCards + ' ' + itemsWord(shownCards) : '';
      }
      resetBtn.hidden = !(cat !== 'all' || q.trim());
      $$('#chips .chip').forEach(c => {
        const on = c.dataset.cat === cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      syncCardSteps();
    }
    try { window.__drazGridRender = render; } catch (e) {}
    /* الفلتر بيتكتب في العنوان عشان الصفحة المفلترة تتبعت وتتحفظ وترجع بـBack */
    const urlState = (push) => {
      const p = new URLSearchParams(location.search);
      if (cat && cat !== 'all') p.set('c', cat); else p.delete('c');
      const term = String(q || '').trim();
      if (term) p.set('q', term); else p.delete('q');
      if (sort && sort !== 'default') p.set('sort', sort); else p.delete('sort');
      const qs = p.toString();
      const next = location.pathname + (qs ? '?' + qs : '') + location.hash;
      const now = location.pathname + location.search + location.hash;
      if (next === now) return;
      try { push ? history.pushState({}, '', next) : history.replaceState({}, '', next); } catch (e) {}
    };
    const applyUrl = () => {
      const p = new URLSearchParams(location.search);
      cat = p.get('c') || 'all';
      q = p.get('q') || '';
      if (qInput.value !== q) qInput.value = q;
      sort = p.get('sort') || 'default';
      if (sortSel.value !== sort) sortSel.value = sort;
      shown = PAGE;
      render();
    };
    window.addEventListener('popstate', applyUrl);
    $('#chips').addEventListener('click', e => {
      const c = e.target.closest('.chip'); if (!c) return;
      cat = c.dataset.cat; shown = PAGE; render(); urlState(true);
    });
    let t, st;
    const logSearch = term => {
      const v = String(term || '').replace(/\s+/g, ' ').trim();
      if (v.length < 2) return;
      track('search', { search_term: v });
      clearTimeout(st);
      st = setTimeout(() => {
        try {
          fetch('/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: v }), keepalive: true }).catch(() => {});
        } catch (e) {}
      }, 900);
    };
    qInput.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { q = qInput.value; shown = PAGE; render(); urlState(false); }, 120);
      logSearch(qInput.value);
    });
    sortSel.addEventListener('change', () => { sort = sortSel.value; render(); urlState(false); });
    const loadMore = () => { if (moreBtn.hidden) return; shown += PAGE; render(); };
    moreBtn.addEventListener('click', loadMore);
    /* باقي الأصناف بتنزل لوحدها مع السكرول بدل ما تقف على زرار */
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (!moreBtn.hidden && entries.some(e => e.isIntersecting)) setTimeout(loadMore, 120);
      }, { rootMargin: '500px 0px' });
      io.observe(moreBtn);
    }
    resetBtn.addEventListener('click', () => { cat = 'all'; q = ''; qInput.value = ''; shown = PAGE; render(); urlState(true); });
    $('#empty-reset').addEventListener('click', () => { cat = 'all'; q = ''; qInput.value = ''; shown = PAGE; render(); urlState(true); });
    if (location.hash === '#q') { setTimeout(() => { try { qInput.focus({ preventScroll: true }); } catch (e) { qInput.focus(); } qInput.select(); }, 60); }
    render();
    /* الشيت هو مصدر الكتالوج: القائمة بتيجي من /api/catalog كاملة (فيها حالة كل
       صنف: ظاهر/غير متوفر، والمخفي مش بيرجع أصلًا). الملف الثابت يبقى fallback لو
       الطلب فشل. قبل كده كنا بنضيف الأصناف الغايبة بس، فالصنف اللي في الملف الثابت
       كان مستحيل يتشال أو يتغيّر من الشيت. */
    (function () {
      fetch('/api/catalog', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
        const list = ((j && j.items) || []).filter(it => it && it.s);
        if (!list.length) return;
        /* (٢٤/١٢) الكتالوج صف لكل مقاس — قبل كده كنا بنستبدل بيه العائلات،
           فالكارت المجمّع كان بيتفلطح لحظة التحميل. دلوقتي العائلات بتفضل زي
           ما هي، والكتالوج بيحدّث الحالة ويضيف أي صنف جديد مش في الصفحة. */
        const have = new Set(items.map(it => it.s));
        /* (٢٤/١٢) ممنوع نضيف كروت من الكتالوج هنا: أي كارت جديد = الكلاينت بيبني
           كارت، وده اللي بيلغي v3.1. الصنف الجديد بيظهر مع أول نشرة بتبني الصفحة. */
        const stBySlug = {};
        list.forEach(it => { (stBySlug[it.s] = stBySlug[it.s] || []).push(it.st || ''); });
        items.forEach(f => {
          const sts = stBySlug[f.s];
          if (!sts || !sts.length) return;
          if (sts.every(x => x === 'out')) f.st = 'out'; else delete f.st;
        });
        if (window.__drazGridRender) { try { window.__drazGridRender(); } catch (e) {} }
      }).catch(() => {});
    })();
  }

  /* ---------------- صفحات الأقسام: نفس الدمج على شبكة ثابتة ---------------- */
  (function () {
    if (document.getElementById('shop-data')) return;
    const grid = document.querySelector('.product-grid');
    const m = /^\/c\/([^\/]+)\/?$/.exec(location.pathname);
    if (!grid || !m) return;
    const catSlug = m[1];
    const have = new Set($$('a[href^="/p/"]', grid).map(a => (a.getAttribute('href') || '').split('/')[2] || ''));
    fetch('/api/catalog', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => {
      const extra = ((j && j.items) || []).filter(it => it && it.s && it.cs === catSlug && !have.has(it.s));
      if (!extra.length) return;
      grid.insertAdjacentHTML('beforeend', window.__drazDedupe(extra).map(it => cardMarkup(it, false)).join(''));
      const n = grid.querySelectorAll('article.card').length;
      $$('[data-n-rendered]').forEach(el => { el.textContent = n + ' ' + itemsWord(n); });
      try { syncCardSteps(); } catch (e) {}
    }).catch(() => {});
  })();
  /* ---------------- صف الأقسام: نبين إن فيه أقسام كمان على الجنب ---------------- */
  (function () {
    const rows = $$('.cat-row');
    rows.forEach(row => {
      const sync = () => {
        const scrollable = row.scrollWidth - row.clientWidth > 4;
        row.classList.toggle('can-scroll', scrollable);
        if (!scrollable) { row.classList.remove('at-start', 'at-end'); return; }
        const max = row.scrollWidth - row.clientWidth;
        const x = Math.abs(row.scrollLeft);
        row.classList.toggle('at-start', x > 6);
        row.classList.toggle('at-end', x > max - 6);
      };
      row.addEventListener('scroll', sync, { passive: true });
      window.addEventListener('resize', sync);
      sync();
      setTimeout(sync, 300);
    });
  })();

  /* ---------------- الرئيسية: أصناف أكتر كل ما تنزل ---------------- */
  (function () {
    const dataEl = document.getElementById('home-more-data');
    const grid2 = document.getElementById('home-more-grid');
    const statusEl = document.getElementById('home-more-status');
    const moreA = document.getElementById('home-more-btn');
    if (!dataEl || !grid2 || !statusEl) return;
    let all = [];
    try { all = JSON.parse(dataEl.textContent) || []; } catch (e) { all = []; }
    if (!all.length) return;
    /* الصف الأول في الرئيسية بقى أيتم أيتم زي صفحة المنتجات */
    const featured = document.querySelector('.product-grid:not(#home-more-grid)');
    /* الأكثر طلبًا: قائمة مختارة بأسمائها، مش أول أصناف الملف — عشان الصنف الجديد
       ما ينطش للأول من نفسه. لو القائمة مش موجودة بنرجع لأول ٨ أصناف بالترتيب. */
    let feat = [];
    try {
      const fe = document.getElementById('home-featured-data');
      feat = fe ? (JSON.parse(fe.textContent) || []) : [];
    } catch (e) { feat = []; }
    const bySlug = new Map();
    all.forEach(it => { if (!bySlug.has(it.s)) bySlug.set(it.s, it); });
    let featItems = feat.map(sl => bySlug.get(sl)).filter(Boolean);
    if (!featItems.length) featItems = all.slice(0, Math.min(8, all.length));
    let baseCount = 0;
    /* ⚠️ الكارت ملك السيرفر — ممنوع إعادة بناء كروت المنتجات في المتصفح.
       (٢٤/١٢، طلب إسلام). الرئيسية كانت بتعيد بناء صف الأصناف من بيانات
       home-more-data (صف لكل مقاس)، فالكارت المجمّع وشارة «مقاسات» كانوا
       بيتمسحوا بعد التحميل. دلوقتي: لو الصف جاي بكروته من البناء، بنسيبه زي
       ما هو؛ البناء بس هو اللي بيبني كارت جديد. */
    if (featured) {
      const already = featured.querySelectorAll('article.card').length;
      if (!already) {
        featured.innerHTML = window.__drazDedupe(featItems).map(it => cardMarkup(it, true)).join('');
        try { syncCardSteps(); } catch (e) {}
        try { if (window.__drazSizesNote) window.__drazSizesNote(document); } catch (e) {}
        try { if (window.__drazQtyStep) window.__drazQtyStep(document); } catch (e) {}
        baseCount = featItems.length;
      } else {
        baseCount = already;
      }
    }
    const usedSlugs = new Set(featItems.map(it => it.s));
    if (featured) {
      $$('article.card', featured).forEach(c => {
        const a = c.querySelector('a[href^="/p/"]');
        if (a) usedSlugs.add((a.getAttribute('href') || '').split('/')[2]);
      });
    }
    /* (٢٦/١٢) إسلام: الرئيسية تعرض كل الكروت مرة واحدة، وبلوك الطباعة بعد آخر
       كارت فعليًا. والكارت كارت عائلة واحد — قبل كده كان صف لكل مقاس فيطلع
       كارت مكرر لنفس العائلة والعدّاد يقول ٦٤ وهو مش ٤٤. */
    /* (٢٦/١٢ — إسلام) الصف الواحد لكل مقاس كان بيدي كارت مسطّح بدون شرائح
       (الاسكوتش وعلب الوجبات). دلوقتي بنلم صفوف نفس الـslug في كارت عائلة واحد
       وشرايحه جنب بعض، وكل شريحة بصورتها. */
    /* (٢٦/١٢ — إسلام) التجميع بالعائلة مش بالـslug: «أكياس» + «سلوفان» كارت واحد،
       و«أكياس قمامة رول» بره العائلة (كارت لوحده). اسم العائلة من sizes-data. */
    const famBySlug = {};
    try {
      const foEl = document.getElementById('family-of');
      if (foEl) Object.assign(famBySlug, JSON.parse(foEl.textContent) || {});
    } catch (e) {}
    try {
      const sdEl = document.getElementById('sizes-data');
      if (sdEl) {
        const o = JSON.parse(sdEl.textContent) || {};
        Object.keys(o).forEach(sl => {
          const a = o[sl];
          if (a && a[0] && a[0].fn) famBySlug[sl] = a[0].fn;
        });
      }
    } catch (e) {}
    try { window.__drazFamBySlug = famBySlug; } catch (e) {}
    const famKey = (it) => famBySlug[it.s] || it.s;
    const rowsBySlug = new Map();
    all.forEach(it => {
      if (!it || !it.s) return;
      const k = famKey(it);
      if (!rowsBySlug.has(k)) rowsBySlug.set(k, []);
      rowsBySlug.get(k).push(it);
    });
    const seenSlug = new Set();
    const pool = all.map(it => {
      const fk = famKey(it);
      if (!it || usedSlugs.has(it.s) || seenSlug.has(fk)) return null;
      seenSlug.add(fk);
      const rows = rowsBySlug.get(fk) || [];
      if (rows.length > 1) {
        const sizes = rows.slice().sort((a, b) => (a.vi - b.vi) || (a.ui - b.ui)).map(r => ({
          vi: r.vi, ui: r.ui, vn: r.vn || r.n || '', un: r.un || '', p: r.p,
          l: (function () {
            /* (٢٦/١٢ — إسلام ٤:٠٣م) لافتة الشريحة من sizes-data اللي البناء كتبها
               (اسم المقاس/النوع بس، من غير اسم العيلة) — وأي صنف مش موجود هناك
               بيرجع للاسم ناقص اسم العيلة. */
            var raw = (r.chip || r.vn || r.n || '');
            var fam = famBySlug[r.s] || '';
            if (fam && raw.indexOf(fam) === 0) raw = raw.slice(fam.length).replace(/^[\s\-—]+/, '');
            var sdLabel = '';
            try {
              var sd = sizeData()[r.s];
              if (sd) {
                for (var q = 0; q < sd.length; q++) {
                  if (sd[q].vi === r.vi && sd[q].ui === r.ui && sd[q].l) { sdLabel = sd[q].l; break; }
                }
              }
            } catch (e) {}
            /* الأقصر بيكسب: لافتة sizes-data لو أقصر، وإلا الاسم من غير اسم العيلة */
            return (sdLabel && sdLabel.length < raw.length) ? sdLabel : raw;
          })(), img: r.i, s: r.s, fn: famBySlug[r.s] || ''
        }));
        /* لو اسم الشريحة مكرر (زي «عين» ×٣) بنستخدم اسم المقاس الكامل */
        const labels = sizes.map(z => z.l);
        if (new Set(labels).size < labels.length) {
          sizes.forEach(z => { z.l = z.vn || z.l; });
        }
        /* عنوان الكارت = اسم العائلة (من families.json)، مش اسم أول مقاس */
        const famName = (sizes[0] && sizes[0].fn) || '';
        const fam = Object.assign({}, it, { v: rows.length, sizes: sizes });
        /* (٢٦/١٢) سعر الكارت لازم يكون سعر الشريحة الأولى (الافتراضية) — بوابة
           card variants مسكت ٦٠ حالة كارت بيعرض سعر مقاس تاني غير المختار. */
        if (sizes.length) { fam.p = sizes[0].p; if (sizes[0].op != null) fam.op = sizes[0].op; }
        if (famName) { fam.n = famName; fam.vn = famName; fam.dn = famName; }
        delete fam.vi; delete fam.ui;
        return fam;
      }
      return it;
    }).filter(Boolean);
    if (!pool.length) { statusEl.innerHTML = 'دي كل الأصناف (<b>' + new Set(all.map(x => x.s).filter(Boolean)).size + '</b> صنف · <b>' + all.length + '</b> مقاس)'; return; }
    /* (٢٨/١٢ ٨:٢٢ص — عيب #٣) الرئيسية بتعرض **كروت عائلات** (٣٧) بينما
       /products/ بيعرض كارت لكل صنف (٤٦). العدّاد كان بيقول «٣٧ صنف» فيخالف
       /products/ والـsitemap. الحل: الرقم الكانوني (عدد الأصناف والمقاسات)
       بيتحسب من نفس بيانات الكتالوج اللي الصفحة شايلاها، والعدّاد بيوضّح
       إن الـ٣٧ «مجموعة» مش «صنف». */
    const canonItems = new Set(all.map(x => x.s).filter(Boolean)).size;
    const canonSizes = all.length;
    const total = baseCount + pool.length;
    const BATCH = pool.length || 8;
    let shown = 0, done = false;
    const paint = () => {
      statusEl.innerHTML = 'عرضنا <b>' + (baseCount + shown) + '</b> من <b>' + total + '</b> مجموعة · <b>' + canonItems + '</b> صنف · <b>' + canonSizes + '</b> مقاس';
    };
    const finish = () => {
      if (done) return;
      done = true;
      statusEl.innerHTML = 'دي كل الأصناف (<b>' + canonItems + '</b> صنف · <b>' + canonSizes + '</b> مقاس)';
      if (moreA) moreA.style.display = 'none';
    };
    const append = () => {
      if (done) return;
      const slice = pool.slice(shown, shown + BATCH);
      if (!slice.length) { finish(); return; }
      grid2.insertAdjacentHTML('beforeend', window.__drazDedupe(slice).map(it => cardMarkup(it, false)).join(''));
      shown += slice.length;
      paint();
      try { syncCardSteps(); } catch (e) {}
      if (shown >= pool.length) finish();
    };
    paint();
    if (moreA) moreA.addEventListener('click', e => { if (!done) { e.preventDefault(); append(); } });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) setTimeout(append, 140);
      }, { rootMargin: '500px 0px' });
      io.observe(statusEl);
    }
  })();


  /* ---------------- order page ---------------- */
  const orderMain = $('#order-main');
  if (orderMain) {
    const itemsBox = $('#order-items'), sumBox = $('#order-summary'), totalEl = $('#order-total'),
      emptyEl = $('#order-empty');
    /* (٢١/١٢) بند ٥: خطوات مرقّمة + شريط تقدّم بيتحدث مع السلة والفورم */
    const stepsEl = document.getElementById('order-steps');
    const stepsFill = document.getElementById('order-steps-fill');
    function updateSteps() {
      if (!stepsEl) return;
      const has = cart.length > 0;
      stepsEl.hidden = !has;
      if (!has) return;
      const need = [['o-name'], ['o-phone'], ['o-gov'], ['o-area']];
      let filled = 0;
      need.forEach(([id]) => { const el = document.getElementById(id); if (el && String(el.value || '').trim()) filled++; });
      const detailsDone = filled === need.length;
      const step = detailsDone ? 3 : 2;
      stepsEl.querySelectorAll('.ostep').forEach(li => {
        const n = Number(li.getAttribute('data-step'));
        li.classList.toggle('is-done', n < step);
        li.classList.toggle('is-current', n === step);
      });
      if (stepsFill) {
        const pct = step === 2 ? 50 : 100;
        stepsFill.style.width = pct + '%';
        const bar = stepsFill.parentElement;
        if (bar) bar.setAttribute('aria-valuenow', String(pct));
      }
    }
    window.drazUpdateSteps = updateSteps;
    document.addEventListener('input', updateSteps, true);
    document.addEventListener('change', updateSteps, true);
    document.addEventListener('cart:changed', updateSteps);

    function renderOrder() {
      const has = cart.length > 0;
      /* (٢١/١٢) لو لوحة النجاح ظاهرة، «طلبك فاضي» ما تظهرش تحتها — السلة بتفضى بعد
         الطلب فكانت بتطلع للزبون اللي لسه مخلّص. */
      const donePanel = document.getElementById('order-done');
      const doneShown = !!(donePanel && !donePanel.hidden);
      emptyEl.hidden = has || doneShown;
      orderMain.hidden = !has;
      if (typeof updateSteps === 'function') updateSteps();
      const leadEl = $('#order-lead');
      if (leadEl) { if (!leadEl.dataset.full) leadEl.dataset.full = leadEl.textContent.trim();
        leadEl.textContent = has ? leadEl.dataset.full : leadEl.dataset.empty; }
      if (!has) return;
      itemsBox.innerHTML = cart.map(i => `
        <div class="order-item">
          ${thumb(i, 48)}
          <div>
            <div class="oi-name">${esc(i.n)}</div>
            <div class="oi-meta">${esc(i.vn || '')}${i.vn ? ' · ' : ''}${i.q} ${esc(i.ul || i.un)}</div>
            <div class="line-qty" style="margin-top:6px">
              <button type="button" data-cq="${esc(keyOf(i))}" data-d="-1" aria-label="قلل"${i.q <= minOf(i) ? ' disabled' : ''}>−</button>
              <span>${i.q}</span>
              <button type="button" data-cq="${esc(keyOf(i))}" data-d="1" aria-label="زود">+</button>
            </div>
          </div>
          <div class="oi-price">${pricePair(i, i.q)} جنيه
            <button type="button" class="line-del" data-del="${esc(keyOf(i))}" aria-label="احذف ${esc(i.n)} من السلة">✕</button>
          </div>
        </div>`).join('');
      sumBox.innerHTML = cart.map(i =>
        `<div class="summary-line"><span>${esc(i.n)}${i.vn ? ' — ' + esc(i.vn) : ''} × ${i.q} ${esc(i.ul || i.un)}</span><b>${pricePair(i, i.q)}</b></div>`).join('');
      const showSave3 = savedAmount() > 0;
      totalEl.innerHTML = showSave3
        ? `<s class="price-was">${money2(gross())}</s><span class="price-off">${money2(total())}</span> <small class="unit">جنيه</small>`
        : money2(total()) + ' <small class="unit">جنيه</small>';
      paintDiscRows('[data-disc-rows]');
      const og = $('#order-gross-row'), ogv = $('#order-gross'), os = $('#order-save-row'), osv = $('#order-save');
      if (og) og.hidden = !showSave3; if (ogv) ogv.textContent = money2(gross()) + ' جنيه';
      if (os) os.hidden = !showSave3; if (osv) osv.textContent = '− ' + money2(savedAmount()) + ' جنيه';
    }
    renderOrder();
    document.addEventListener('cart:changed', renderOrder);
    /* زرار «كلمنا على واتساب» في صفحة الطلب: نفس رقم الشغل، والرسالة فيها ملخص الطلب الحالي */
    const syncOrderWa = () => {
      const a = $('#order-wa'); if (!a) return;
      const meta = (typeof readMeta === 'function') ? readMeta() : {};
      a.href = cart.length ? waMsg(cart.map(i => ({ name: i.n, vn: i.vn, q: i.q, un: i.un, p: i.p, s: i.s, v: i.v, u: i.u })), meta) : 'https://wa.me/201044880824';
    };
    document.addEventListener('cart:changed', syncOrderWa);
    setTimeout(syncOrderWa, 0);
    const noEl = $('#order-no');
    if (noEl) {
      // a fresh order page must never show the number of the order just sent
      try {
        if (sessionStorage.getItem(ORDER_KEY) === sessionStorage.getItem('draz_last_sent')) sessionStorage.removeItem(ORDER_KEY);
      } catch (e) {}
      noEl.textContent = orderNo();
    }
    if (cart.length) track('begin_checkout', { value: total(), currency: 'EGP', quantity: count(), items: cart.length });

    $('#order-clear').addEventListener('click', () => {
      if (!confirm('تفريغ الطلب بالكامل؟')) return;
      cart = []; save(); renderCart(); renderOrder();
    });

    const fName = $('#o-name'), fPhone = $('#o-phone'), fPhone2 = $('#o-phone2'), fArea = $('#o-area'), fNotes = $('#o-notes'), fGov = $('#o-gov');
    const bad = (el, on, msg) => {
      const f = el.closest('.field');
      if (!f) return;
      f.classList.toggle('invalid', on);
      const e = f.querySelector('.err');
      if (e) {
        /* رسالة الخانة نفسها بتقول المطلوب بالظبط، مش «غلط» وبس */
        if (on && msg) e.textContent = msg;
        if (!e.id) e.id = 'err-' + (el.id || 'f' + Math.random().toString(36).slice(2, 7));
        e.setAttribute('role', 'alert');
        if (on) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', e.id); }
        else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      }
    };
    /* نفس تطبيع رقم الموبايل المصري في الفورم والسيرفر */
    const normPh = (v) => {
      v = String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
      let p = String(v || '').replace(/[^\d+]/g, '');
      if (p.startsWith('+20')) p = '0' + p.slice(3);
      else if (p.startsWith('0020')) p = '0' + p.slice(4);
      else if (p.startsWith('20') && p.length === 12) p = '0' + p.slice(2);
      return p;
    };
    function validate() {
      let ok = true;
      /* المحافظة إجبارية: من غير اختيار مفيش إرسال */
      if (!fGov || !fGov.value.trim()) { if (fGov) bad(fGov, true, 'اختار المحافظة من القايمة'); ok = false; } else if (fGov) bad(fGov, false);
      /* العنوان إجباري */
      if (fArea.value.trim().length < 4) { bad(fArea, true, 'اكتب المنطقة أو العنوان — 4 حروف على الأقل'); ok = false; } else bad(fArea, false);
      if (fName.value.trim().length < 2) { bad(fName, true, 'اكتب الاسم أو اسم النشاط'); ok = false; } else bad(fName, false);
      if (!/^01[0125]\d{8}$/.test(normPh(fPhone.value))) { bad(fPhone, true, 'رقم الموبايل لازم 11 رقم ويبدأ بـ01'); ok = false; } else { bad(fPhone, false); fPhone.value = normPh(fPhone.value); }
      /* رقم ٢ اختياري: لو متسيب فاضي الطلب بيعدي، ولو مكتوب بيتحقق بنفس قواعد الموبايل المصري */
      if (fPhone2) {
        const raw2 = fPhone2.value.trim();
        const p2 = normPh(raw2);
        if (!raw2) { bad(fPhone2, false); fPhone2.value = ''; }
        else if (!/^01[0125]\d{8}$/.test(p2)) { bad(fPhone2, true, 'رقم 2 غير صحيح — 11 رقم ويبدأ بـ01، أو سيبه فاضي'); ok = false; }
        else { bad(fPhone2, false); fPhone2.value = p2; }
      }
      return ok;
    }
    [fName, fPhone, fPhone2, fArea].filter(Boolean).forEach(el => el.addEventListener('input', () => { if (el.value.trim()) bad(el, false); }));
    /* مسودة تلقائية: اللي العميل كتبه يفضل موجود لو ساب الصفحة ورجع. بتتمسح بعد النجاح بس. */
    const DRAFT_KEY = 'draz_order_draft_v1';
    function saveDraft() {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
          name: fName.value, phone: fPhone.value, phone2: fPhone2 ? fPhone2.value : '',
          email: (($('#o-email') || {}).value || ''), gov: fGov ? fGov.value : '',
          area: fArea.value, notes: fNotes.value,
          place: (($('#o-place') || {}).value || ''), when: (($('#o-when') || {}).value || ''), t: Date.now()
        }));
      } catch (e) {}
    }
    /* (٢١/١٢) بيانات التوصيل بتتحفظ على جهاز الزبون بس بعد أول طلب ناجح،
       فطلبه التاني بيتعبّى لوحده. مفيش أي حاجة منها بتتحفظ على السيرفر. */
    const DELIV_KEY = 'draz_deliv_v1';
    function loadDraft() {
      try {
        let d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
        if (!d) { try { d = JSON.parse(localStorage.getItem(DELIV_KEY) || 'null'); } catch (e2) { d = null; } }
        if (!d) return;
        if (d.name) fName.value = d.name;
        if (d.phone) fPhone.value = d.phone;
        if (fPhone2 && d.phone2) fPhone2.value = d.phone2;
        const em = $('#o-email'); if (em && d.email) em.value = d.email;
        if (fGov && d.gov) fGov.value = d.gov;
        if (d.area) fArea.value = d.area;
        if (fNotes && d.notes) fNotes.value = d.notes;
      } catch (e) {}
    }
    [fName, fPhone, fPhone2, fArea, fNotes].filter(Boolean).forEach(el => el.addEventListener('input', saveDraft));
    if (fGov) fGov.addEventListener('change', saveDraft);
    (function () { const em = $('#o-email'); if (em) em.addEventListener('input', saveDraft); })();
    loadDraft();
    if (fGov) fGov.addEventListener('change', () => { if (fGov.value.trim()) bad(fGov, false); });

    /* رفع لوجو الطباعة من جوه صفحة الطلب — العميل ما يسيبش الصفحة */
    (function () {
      const pick = $('#order-logo-pick'), inp = $('#order-logo-file'), st = $('#order-logo-state');
      if (!pick || !inp) return;
      const TYPES = ['application/pdf'];
      const fmt = (n) => n >= 1048576 ? (Math.round(n / 104857.6) / 10) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' كيلو';
      const box = document.getElementById('order-logo-box');
      const done = document.getElementById('order-logo-done');
      const doneTxt = document.getElementById('order-logo-done-text');
      const otitle = document.getElementById('order-logo-title');
      const boxState = (state) => {
        if (box) box.setAttribute('data-state', state);
        if (otitle) otitle.innerHTML = state === 'done' ? 'تم رفع لوجو الطباعة' : (state === 'error' ? 'مشكلة في اللوجو' : 'ارفع لوجو الطباعة <span class="logo-opt">اختياري</span>');
        if (pick) pick.hidden = state === 'done';
        if (done) done.hidden = state !== 'done';
      };
      const say = (t, isErr) => {
        if (st) { st.textContent = t || ''; st.classList.toggle('is-err', !!isErr); }
        boxState(isErr ? 'error' : (logoInfo() ? 'done' : 'empty'));
      };
      const showDone = () => {
        const l = logoInfo();
        if (doneTxt) doneTxt.textContent = l ? (l.name + ' — ' + fmt(l.size || 0)) : '';
        boxState(l ? 'done' : 'empty');
      };
      showDone();
      /* شرط اللوجو بيظهر عند الخانة نفسها قبل الإرسال، وبيتحدث مع أي تغيير في السلة */
      const field = $('#order-logo-field');
      function refreshNeed() {
        let printed = false;
        try { printed = !!(window.drazCartHasPrint && window.drazCartHasPrint()); } catch (e) {}
        const has = !!logoInfo();
        if (field) field.classList.remove('invalid');
        if (st && st.textContent === 'مطلوب لوجو للطباعة') { st.textContent = ''; }
        showDone();
      }
      function cur2() { return logoInfo(); }
      document.addEventListener('cart:changed', refreshNeed);
      refreshNeed();
      pick.addEventListener('click', () => inp.click());
      const repBtn = document.getElementById('order-logo-replace');
      if (repBtn) repBtn.addEventListener('click', () => inp.click());
      const clrBtn = document.getElementById('order-logo-clear');
      if (clrBtn) clrBtn.addEventListener('click', () => {
        const prevLogo = logoInfo();
        try { sessionStorage.removeItem(DRAZ_LOGO_STORE); } catch (e) {}
        if (prevLogo && prevLogo.key) fetch('/api/logo/' + prevLogo.key, { method: 'DELETE' }).catch(() => {});
        showDone();
        if (st) { st.textContent = 'اتشال — ارفع ملف تانى'; st.classList.remove('is-err'); }
        if (window.renderLogo) window.renderLogo();
      });
      inp.addEventListener('change', async () => {
        const f = inp.files && inp.files[0];
        inp.value = '';
        if (!f) return;
        if (TYPES.indexOf(f.type) === -1) { say('ارفع اللوجو PDF — الملفات التانية مش مقبولة', true); return; }
        if (f.size > 20 * 1024 * 1024) { say('حجم الملف أكبر من 20 ميجا — اضغطه أو ابعته على واتساب', true); return; }
        say('بيترفع… (' + fmt(f.size) + ')');
        try {
          const tk1 = (window.DRAZ_TS && window.DRAZ_TS.wait) ? (await window.DRAZ_TS.wait(6000).catch(() => '') || '') : '';
          const r = await fetch('/api/logo', { method: 'POST', headers: { 'content-type': f.type, 'x-file-name': encodeURIComponent(f.name), 'x-turnstile': tk1 }, body: f });
          const d = await r.json().catch(() => null);
          if (!d || !d.ok) { say((d && d.error) || 'الرفع فشل — جرب تاني', true); return; }
          const prevLogo = logoInfo();
          try { sessionStorage.setItem(DRAZ_LOGO_STORE, JSON.stringify({ key: d.key, name: d.name, size: d.size, url: d.url, type: d.type })); } catch (e) {}
          if (prevLogo && prevLogo.key && prevLogo.key !== d.key) fetch('/api/logo/' + prevLogo.key, { method: 'DELETE' }).catch(() => {});
          showDone();
          if (st) { st.textContent = ''; st.classList.remove('is-err'); }
          if (window.renderLogo) window.renderLogo();
          if (field) field.classList.remove('invalid');
        } catch (e) { say('مفيش اتصال بالإنترنت — جرب تاني', true); }
      });
    })();

    let sendLock = 0, sending = false;
    const sendBtn = $('#order-send');
    /* (٢٢/١٢) مفيش إرسال طلب بأسعار مش مؤكدة من الخدمة. */
    const errBox = $('#order-error'), errMsg = $('#order-error-msg'), errWa = $('#order-error-wa');
    const hpEl = $('#o-hp');
    const BTN_LABEL = sendBtn ? sendBtn.textContent : 'ابعت الطلب';
    const lineData = () => cart.map(i => ({ name: i.n, vn: i.vn, q: i.q, un: i.un, p: i.p, s: i.s, v: i.v, u: i.u }));
    /* ---------------- مفتاح المحاولة (منع الطلب المكرر) ----------------
       مفتاح واحد + رقم طلب واحد لكل محاولة إرسال، محفوظين في الجلسة ومرتبطين
       ببصمة السلة والرقم. الضغطة التانية أو إعادة الإرسال بعد ما النت يقطع
       بيروحوا بنفس المفتاح، فالسيرفر بيرجّع نفس الطلب بدل ما يعمل طلب تاني.
       المفتاح بيتغير بس لما السلة أو الرقم يتغيروا، أو بعد نجاح الطلب. */
    function idemSig(lines, phone) {
      return String(phone || '') + '|' + String(total()) + '|' +
        lines.map(l => [l.s, l.v, l.u, l.q].join(':')).join(',');
    }
    function attemptKey(sig) {
      try {
        const raw = sessionStorage.getItem('draz:attempt');
        const cur = raw ? JSON.parse(raw) : null;
        if (cur && cur.sig === sig && cur.idem && cur.order) return cur;
      } catch (e) {}
      const idem = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : ('idem-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
      const fresh = { sig: sig, idem: idem, order: orderNo() };
      try { sessionStorage.setItem('draz:attempt', JSON.stringify(fresh)); } catch (e) {}
      return fresh;
    }
    function clearAttempt() { try { sessionStorage.removeItem('draz:attempt'); } catch (e) {} }

    function readMeta(order) {
      const govEl = $('#o-gov');
      return {
        name: fName.value.trim(), phone: fPhone.value.trim(),
        phone2: fPhone2 ? fPhone2.value.trim() : '',
        email: (($('#o-email') || {}).value || '').trim(),
        gov: govEl ? govEl.value.trim() : '', area: fArea.value.trim(),
        notes: fNotes.value.trim(),
        place: (($('#o-place') || {}).value || '').trim(), when: (($('#o-when') || {}).value || '').trim(),
        order: order || orderNo(),
        hp: hpEl ? hpEl.value : ''
      };
    }
    function showErr(msg) {
      if (!errBox) { toast(msg); return; }
      if (errMsg) errMsg.textContent = msg;
      if (errWa) errWa.href = waMsg(lineData(), readMeta());
      errBox.hidden = false;
      /* (٢٩/١٢) مفيش سحب تلقائي: الخطأ بيظهر في مكانه */
      /* التركيز يروح على الرسالة نفسها، مش يفضل على body */
      try { errBox.focus({ preventScroll: true }); } catch (e) {}
    }
    /* مؤشر تقدّم تحت الزرار: كل مرحلة بتقول للعميل إحنا فين، والعدّاد بيظهر
       بعد ٤ ثواني عشان يبان إن فيه انتظار حقيقي مش تعليق. قبل كده كان العميل
       بيفضل شايف زرار واقف على «بيتم إرسال الطلب…» لحد ٢٠ ثانية من غير أي رد. */
    let progTick = 0;
    function progress(msg) {
      const box = $('#order-progress'), txt = $('#order-progress-text');
      if (!box || !txt) return;
      clearInterval(progTick);
      if (!msg) { box.hidden = true; txt.textContent = ''; return; }
      box.hidden = false; txt.textContent = msg;
      const t0 = Date.now();
      progTick = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        if (s >= 4) txt.textContent = msg + ' — ' + s + ' ثانية';
      }, 1000);
    }
    // أي تعديل في السلة يفتح الباب لطلب جديد وي رجّع الزرار لحالته
    document.addEventListener('cart:changed', () => {
      sendLock = 0; sending = false;
      newSubId();                       // سلة مختلفة = طلب جديد، مش تكرار للقديم
      clearAttempt();                   // ومفتاح الطلب بيتجدد معاها
      if (sendBtn) { sendBtn.disabled = false; sendBtn.style.opacity = ''; sendBtn.textContent = BTN_LABEL; }
    });
    [fName, fPhone, fPhone2, fArea, fGov].filter(Boolean).forEach(el => {
      el.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter') return;
        if (el.tagName === 'TEXTAREA') return;
        ev.preventDefault();
        if (sendBtn) sendBtn.click();
      });
    });
    if (sendBtn) sendBtn.addEventListener('click', async (ev) => {
      if (sending || Date.now() < sendLock) return;      // ضغطة واحدة على الطلب
      if (!cart.length) return;
      /* (٢٤/١٢) ممنوع طلب برقم غير متحقق: بيتحوّل «طلب سعر» على واتساب من غير إجمالي. */
      if (!PRICE_VERIFIED) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const txt = cart.map(i => i.n + (i.vn ? ' — ' + i.vn : '') + ' × ' + i.q + ' ' + (i.un || '')).join('\n');
        const waUrl = 'https://wa.me/201044880824?text=' + encodeURIComponent('السلام عليكم، عايز أعرف السعر:\n' + txt + '\n\n(من موقع دراز للتجارة)');
        window.open(waUrl, '_blank', 'noopener');
        return;
      }
      if (!validate()) {
        /* مفيش أي خانة بتتمسح هنا: اللي العميل كتبه بيفضل زي ما هو،
           وبنحفظه كمان كمسودة لو الصفحة اتقفلت أو اتعمل لها تحديث. */
        saveDraft();
        /* رسالة واحدة بتقول الناقص بالاسم، تحت الزرار — مش بس خط أحمر على الحقل */
        const missing = [];
        if (fGov && !fGov.value.trim()) missing.push('المحافظة');
        if (fArea.value.trim().length < 4) missing.push('العنوان');
        if (fName.value.trim().length < 2) missing.push('الاسم');
        if (!/^01[0125]\d{8}$/.test(normPh(fPhone.value))) missing.push('رقم موبايل صحيح');
        if (missing.length) showErr('ناقص: ' + missing.join('، ') + '. الحقل الناقص معلّم بالأحمر وجنبه المطلوب بالظبط. بياناتك اللي كتبتها محفوظة زي ما هي.');
        /* أول خانة غلط في ترتيب الصفحة هي اللي بتاخد الفوكس */
        const firstBad = document.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea');
        const target = firstBad || fName || fPhone;
        if (target) {
          /* (٢٩/١٢) فوكس بس، من غير سحب الصفحة */
          try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
        }
        return;
      }
      /* اللوجو اختياري (قرار إسلام): الطلب بيعدي من غيره. */
      sending = true; sendLock = Date.now() + 8000;
      if (errBox) errBox.hidden = true;
      sendBtn.disabled = true; sendBtn.style.opacity = '.6'; sendBtn.textContent = 'بيتم إرسال الطلب…';
      /* شبكة أمان: لو حصل أي استثناء مش متوقع والمسار ما وصلش لرسالة، العميل
         لازم يشوف فشل واضح — مش زرار واقف ولا شاشة ساكتة. المدة أطول من مجموع
         محاولات الإرسال (٢٥ + ١ + ١٢ + ٢ + ١٢) عشان ما تسبقش إعادة المحاولة. */
      setTimeout(() => {
        if (!sending) return;
        sending = false; sendLock = 0;
        sendBtn.disabled = false; sendBtn.style.opacity = ''; sendBtn.textContent = BTN_LABEL;
        progress(null);
        showErr('السيرفر واخد وقت أطول من المتوقع. جرب تاني، أو ابعت الطلب على واتساب.');
      }, 55000);
      // الرقم الظاهر على الشاشة هو اللي بيتبعت — من غير ما نمسحه هنا
      const lines = lineData();
      /* محاولة واحدة لكل سلة: نفس المفتاح ونفس الرقم في كل ضغطة وكل إعادة إرسال */
      const attempt = attemptKey(idemSig(lines, fPhone.value.trim()));
      const meta = readMeta(attempt.order);
      meta.idem = attempt.idem;
      /* سياسة أمازون (١٧ ديسمبر): ممنوع نعمل reset للويدجت قبل الإرسال — الـreset
         بيرمي توكن شغال وبيفتح سباق مع التحدي. بناخد التوكن اللي موجود، ولو مفيش
         بنستنى الودجت نفسه ٦ ثواني من غير تصفير. ولو ما جاش، السيرفر بيقبل الطلب
         وبيعلّمه «محتاج مراجعة» — مفيش عميل بيضيع. */
      /* (٢٦/١٢) بند ٤: لوحة «طلبك وصلنا» ممنوع تبان أثناء الإرسال — لا رقم «—»
         ولا إجمالي ٠ جنيه. بتتقفل قبل الشبكة وبتتفتح بس بعد رد السيرفر بالنجاح. */
      try {
        const dPre = document.getElementById('order-done');
        if (dPre) dPre.hidden = true;
        const stPre = document.getElementById('done-state');
        if (stPre) { stPre.hidden = true; stPre.textContent = ''; }
      } catch (e) {}
      progress('بيتم الإرسال…');
      let tsTok = tsToken();
      if (!tsTok && !window.__DRAZ_MIRROR) { progress('بنأكد إنك مش روبوت…'); tsTok = await tsWait(6000); }
      progress('بنبعت الطلب للسيرفر…');
      let res = await submitOrder(meta, lines, tsTok, (n, of) => progress('النت قطع — بنعيد المحاولة (' + n + '/' + of + ')…'));
      if (res.status === 403) {
        progress('بنأكد تاني ونعيد الإرسال…');
        const ts2 = await tsFresh(2500);
        if (ts2) res = await submitOrder(meta, lines, ts2, (n, of) => progress('النت قطع — بنعيد المحاولة (' + n + '/' + of + ')…'));
      }
      sending = false;
      progress(null);
      if (!(res.status === 200 && res.body && res.body.ok === true)) {
        sendLock = 0;
        sendBtn.disabled = false; sendBtn.style.opacity = ''; sendBtn.textContent = BTN_LABEL;
        /* الرسالة تظهر فورًا. تصفير الودجت بيمشي في الخلفية بعد كده، ومش بيمنع
           الرسالة — قبل كده كان فيه انتظار ٤ ثواني قبل ما العميل يشوف أي حاجة. */
        if (window.__DRAZ_MIRROR) {
          /* MIRROR: العميل بيكمل الطلب على واتساب بنفس ملخص السلة */
          try {
            const w = waMsg(cart, meta);
            showErr('النسخة الاحتياطية شغالة — بنحوّلك على واتساب عشان تبعت طلبك.');
            location.href = w;
          } catch (e) { showErr('ابعت طلبك على واتساب: 01044880824'); }
          return;
        }
        showErr((res.body && res.body.error) || 'مقدرناش نسجل الطلب. جرب تاني أو ابعت على واتساب.');
        if (res.status === 403) {
          /* (٢٥/١٢) التوكن المرفوض هو السبب الوحيد الباقي للـ403 — لو الإعادة
             بفشل، العميل لازم يشوف مسار بديل شغال (لينك الواتساب في نفس الصندوق). */
          showErr('مقدرناش نتأكد إنك مش روبوت على الشبكة دي. ابعت طلبك على واتساب من اللينك اللي تحت وبنكمله معاك فورًا.');
          try { tsReset(); tsWait(1500); } catch (e) {}
        }
        track('order_failed', { item_id: meta.order, value: total(), currency: 'EGP' });
        return;
      }
      const order = (res.body && res.body.order) || meta.order;
      /* الرقم اللي على الشاشة هو اللي بيتسجل. لو السيرفر ولّد بديل (الرقم كان مستخدم)،
         بنحدّث الرقم الظاهر وقولنا للعميل، بدل ما يفضل شايف رقم مش اللي اتسجل. */
      if (order !== meta.order) {
        /* الرقم اللي اتسجل غير اللي كان على الشاشة (رقم مستخدم، أو نفس الطلب اتبعت تاني):
           بنعرض اللي اتسجل فعلًا وبنخزنه، عشان العميل ما يفضلش شايف رقم مش بتاعه */
        try { sessionStorage.setItem(ORDER_KEY, order); } catch (e) {}
        const noEl = $('#order-no');
        if (noEl) noEl.textContent = order;
        if (res.body && res.body.order_changed) toast('رقم طلبك بقى ' + order + ' — الرقم القديم كان مستخدم قبل كده.');
      }
      meta.order = order;
      clearAttempt();                 // الطلب اتسجل: المحاولة الجاية مفتاح جديد
      try { sessionStorage.setItem('draz_last_sent', order); } catch (e) {}
      if (noEl) noEl.textContent = order;
      try { sessionStorage.setItem('draz_customer', JSON.stringify({ name: meta.name, phone: meta.phone, phone2: meta.phone2 || '', area: meta.area, t: Date.now() })); } catch (e) {}
      try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
      /* (٢١/١٢) طلب اختبار ما يتبعتش كإيراد: السيرفر بيرجّع test:true، وقبل كده
         كانت أوردرات اختبار بتظهر في GA4 كفلوس حقيقية (حادثة ٢٠/١٢: 2,655 جنيه). */
      const isTestOrder = !!(res.body && res.body.test);
      if (!isTestOrder) {
        track('generate_lead', { item_id: order, item_name: 'order ' + order, value: total(), currency: 'EGP', quantity: count() });
        /* purchase كمان (قرار ١٩/١٢): ده الحدث اللي إعلانات جوجل وميتا بتقراه.
           الاتنين بيتبعتوا بنفس القيمة والعملة، فالتقارير متطابقة. */
        track('purchase', {
          transaction_id: order, value: total(), currency: 'EGP',
          quantity: count(), items: cart.length
        });
      }
      /* زرار «تابع طلبك» بعد التأكيد: بياخد رقم الاستلام */
      const dtrack = document.getElementById('done-track');
      if (dtrack) dtrack.href = '/track/?order=' + encodeURIComponent(order) + (meta.phone ? '&phone=' + encodeURIComponent(String(meta.phone).replace(/\D/g, '')) : '');
      const done = $('#order-done');
      if (done) {
        /* السطور والإجمالي هنا من رد السيرفر — ده السعر اللي اتسجل فعلاً في الطلب.
           لو الرد قديم ومفيهوش سطور، بنرجع لسلة المتصفح. */
        const srv = (res.body && Array.isArray(res.body.lines) && res.body.lines.length) ? res.body.lines : null;
        const doneItems = srv
          ? srv.map(l => ({ n: l.label, vn: '', q: l.q, un: l.unit, p: l.list_price, ep: l.price }))
          : cart;
        const doneTotal = srv ? Number(res.body.total) : total();
        const doneGross = doneItems.reduce((a, i) => a + i.p * i.q, 0);
        const dn = $('#done-no'); if (dn) dn.textContent = order;
        const dl = $('#done-lines');
        if (dl) dl.innerHTML = doneItems.map(i => {
          const lst = i.p * i.q, effQ = eff(i) * i.q;
          const px = effQ < lst ? `<s class="price-was">${money(lst)}</s> <span class="price-off">${money(effQ)}</span>` : money(effQ);
          return `<li><span>${esc(i.n)}${i.vn ? ' — ' + esc(i.vn) : ''}</span><b>${i.q} ${esc(i.un)} · ${px} جنيه</b></li>`;
        }).join('');
        const dt = $('#done-total'); if (dt) dt.innerHTML = (doneGross - doneTotal > 0)
          ? `<s class="price-was">${money2(doneGross)}</s><span class="price-off">${money2(doneTotal)}</span> <small class="unit">جنيه</small>`
          : money(doneTotal) + ' <small class="unit">جنيه</small>';
        const dwa = $('#done-wa');
        if (dwa) dwa.href = waMsg(doneItems, meta);
        const stEl = $('#done-state');
        if (stEl) {
          /* العميل بيشوف نجاح بس. الطلب اتقبل وله رقم استلام — أي حالة داخلية
             (كتابة دفتر الطلبات/المزامنة) بتتسجل عندنا وبتتنبّه للإدارة، ومبتظهرش هنا. */
          stEl.hidden = false;
          stEl.className = 'done-state ok';
          stEl.textContent = 'طلبك وصل ✓ — رقم الاستلام ' + order + '. بنراجعه ونأكد معاك الأسعار على واتساب.';
        }
        /* (٢١/١٢) بند ٧+٨: بنحفظ آخر طلب على جهازه (رقم + إجمالي + الأصناف) */
        try {
          localStorage.setItem('draz_lastorder_v1', JSON.stringify({
            no: order, at: Date.now(), total: doneTotal,
            phone: String((meta && meta.phone) || '').replace(/\D/g, ''),
            items: cart.slice(0, 40)
          }));
        } catch (e) {}
        const reorderBtn = document.getElementById('done-reorder');
        if (reorderBtn) {
          reorderBtn.hidden = false;
          reorderBtn.onclick = () => {
            try {
              const o = JSON.parse(localStorage.getItem('draz_lastorder_v1') || 'null');
              if (o && Array.isArray(o.items) && o.items.length) {
                cart = o.items.slice();
                save(); renderCart();
                location.href = '/order/';
              }
            } catch (e) {}
          };
        }
        /* بيانات التوصيل تتحفظ على جهازه عشان الطلب الجاي يبقى ضغطة */
        try {
          const gv = (id) => { const el = document.getElementById(id); return el ? String(el.value || '') : ''; };
          const deliv = { name: gv('o-name'), phone: gv('o-phone'), phone2: gv('o-phone2'), gov: gv('o-gov'), area: gv('o-area'), t: Date.now() };
          if (deliv.name && deliv.phone) localStorage.setItem(DELIV_KEY, JSON.stringify(deliv));
        } catch (e) {}
        done.hidden = false;
        /* (٢١/١٢) بعد النجاح مفيش معنى نظهر «طلبك فاضي» تحت لوحة النجاح */
        try { const em = document.getElementById('order-empty'); if (em) em.hidden = true; const om = document.getElementById('order-main'); if (om) om.hidden = true; } catch (e) {}
        /* (٢٩/١٢) مفيش سحب لشاشة النجاح */
        try { sessionStorage.setItem('draz_last_order', JSON.stringify({ order: order, total: doneTotal, items: srv || lines })); } catch (e) {}
      }
      // الطلب اتسجل فعلًا: السلة تتفضى والزرار يتقفل
      /* تجديد الودجت بعد الاستخدام (التوكن بيتحرق مرة واحدة) — بعد ما الطلب
         خلص، مش قبله. كده الطلب الجاي بيلاقي توكن جاهز. */
      try { tsReset(); } catch (e) {}
      cart = []; save(); renderCart(); renderOrder();
      if (emptyEl) emptyEl.hidden = true;
      sendBtn.disabled = true; sendBtn.style.opacity = '.6'; sendBtn.textContent = 'تم إرسال الطلب ✓';
    });
    /* علامة للاختبارات: مستمع الضغط على «ابعت الطلب» اتركّب فعلًا. */
    try { document.documentElement.dataset.orderBound = '1'; } catch (e) {}
    $('#order-copy').addEventListener('click', async () => {
      const govEl2 = $('#o-gov');
      const meta = { name: fName.value.trim(), phone: fPhone.value.trim(), area: fArea.value.trim(), notes: fNotes.value.trim(), order: orderNo(), gov: govEl2 ? govEl2.value.trim() : '' };
      const url = waMsg(cart.map(i => ({ name: i.n, vn: i.vn, q: i.q, un: i.un, p: i.p, s: i.s, v: i.v, u: i.u })), meta);
      const text = decodeURIComponent(url.split('text=')[1] || '');
      try { await navigator.clipboard.writeText(text); toast('اتنسخ الطلب ✓'); }
      catch (e) { toast('مش قادر أنسخ — استخدم زرار واتساب'); }
    });

    // governorate: free shipping inside Alexandria, agreed on WhatsApp elsewhere
    const govSel = $('#o-gov'), shipNote = $('#ship-note');
    if (govSel && shipNote) {
      const syncShip = () => { shipNote.hidden = govSel.value === 'الإسكندرية'; };
      govSel.addEventListener('change', syncShip); syncShip();
    }
    try {
      /* بيانات آخر عميل بتفضل ٣٠ يوم بس — نفس مدة كوكي السلة. بعدها الحقول تفتح فاضية
         من غير أي رسالة، لأن الجهاز ممكن يكون مشترك أو بيتفتح بعد شهر. */
      const CUST_TTL = 30 * 24 * 60 * 60 * 1000;
      let c = JSON.parse(sessionStorage.getItem('draz_customer') || 'null');
      if (c) {
        const t = Number(c.t) || 0;
        if (!t) {
          /* نسخة قديمة محفوظة قبل الصلاحية: بنختمها من دلوقتي بدل ما نمسحها على العميل */
          c.t = Date.now();
          try { sessionStorage.setItem('draz_customer', JSON.stringify(c)); } catch (e) {}
        } else if (Date.now() - t > CUST_TTL) {
          try { sessionStorage.removeItem('draz_customer'); } catch (e) {}
          c = null;
        }
      }
      /* ممنوع نملأ بيانات آخر عميل لوحده: الجهاز ممكن يكون مشترك أو العميل بيطلب
         لحساب حد تاني. بنسيبها زرار يضغطه بنفسه. */
      const useLast = $('#use-last-cust');
      if (c && useLast && (c.name || c.phone)) {
        useLast.hidden = false;
        useLast.addEventListener('click', () => {
          fName.value = c.name || '';
          fPhone.value = c.phone || '';
          if (fPhone2) fPhone2.value = c.phone2 || '';
          fArea.value = c.area || '';
          useLast.hidden = true;
          toast('اتملت بيانات آخر طلب ✓');
        });
      }
    } catch (e) {}
  }

  // deep link: /products/?cart=1 opens the order drawer
  try {
    if (new URLSearchParams(location.search).get('cart') === '1') setTimeout(openCart, 80);
  } catch (e) {}

  /* أسعار الشيت: بتتقرأ مرة واحدة عند فتح الصفحة، وبتتطبق على الكروت وصفحة
     الصنف وسطور السلة. السعر اللي العميل بيشوفه هو نفسه اللي السيرفر بيتحقق منه. */
  /* ---------------- أرقام صفحة المنتج المطبوعة -------------
     أزرار المقاسات وجدول «كل المقاسات والأسعار» وسطر «السعر يبدأ من» بتتكتب
     وقت البناء، فبتتحدّث هنا من نفس الخريطة الحية اللي السعر الكبير بياخد منها،
     عشان مستحيل يظهر رقمين مختلفين لنفس الصنف في نفس الصفحة. */
  function paintPdpPrinted() {
    const el = $('#pdp-data');
    if (!el || !LIVE) return;
    let p;
    try { p = JSON.parse(el.textContent); } catch (e) { return; }
    const slug = p.slug || p.s, vs = p.variants || [];
    const priceOf = (v, unit) => {
      const h = liveFor(slug, v && v.name, unit);
      if (!h) return null;
      const n = Number(h.off ? h.p : (h.l || h.p));
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    /* بنبدّل أول رقم في النص بس: أسماء وحدات كتير فيها أرقام (شوال 20 كيلو)
       وكانت بتخلي المطابقة تفشل ويفضل السعر القديم مكتوب. */
    const setNum = (node, np) => {
      const t = node.textContent;
      const m = /^(\D*?)(\d[\d,]*)/.exec(t);
      if (!m) return;
      node.textContent = m[1] + money(np) + t.slice(m[0].length);
    };
    /* أزرار المقاسات */
    $$('#pdp-variants .opt').forEach(btn => {
      const v = vs[Number(btn.getAttribute('data-vi'))], small = btn.querySelector('small');
      if (!v || !small || !v.opts || !v.opts.length) return;
      const np = priceOf(v, v.opts[0].unit);
      if (np != null) setNum(small, np);
    });
    /* جدول كل المقاسات والأسعار */
    const tbl = $('table.price-table');
    if (tbl) {
      const units = $$('thead th', tbl).slice(1).map(th => th.textContent.trim());
      $$('tbody tr', tbl).forEach(tr => {
        const tds = $$('td', tr);
        if (tds.length < 2) return;
        const label = tds[0].textContent.trim();
        const v = vs.find(x => {
          const n = String(x.name || '');
          return n === label || (label && n.slice(-label.length) === label);
        });
        if (!v) return;
        tds.slice(1).forEach((td, k) => {
          const unit = units[k];
          const opt = (v.opts || []).find(o => !unit || String(o.unit).trim() === unit);
          if (!opt) return;
          const np = priceOf(v, opt.unit);
          if (np != null) setNum(td, np);
        });
      });
    }
    /* ممنوع رقم سعر في الوصف: بنشيل أي عبارة سعر لو ظهرت من بيانات قديمة */
    const lead = $('.pdp-lead');
    if (lead) {
      const cleaned = lead.textContent.replace(/\s*السعر\s*يبدأ\s*من\s*[^.،]{0,80}?\./g, '').replace(/\s*يبدأ\s*من\s*\d[\d,]*\s*جنيه[^.،]{0,40}?\./g, '').trim();
      if (cleaned !== lead.textContent.trim()) lead.textContent = cleaned;
    }
  }

  function applyLivePrices() {
    if (window.__drazPriceVerified === false) return;
    let changed = false;
    cart.forEach(i => {
      const lv = liveFor(i.s, i.vn || i.n, i.un);
      if (!lv) return;
      if (i.p !== lv.l) { i.p = lv.l; changed = true; }
      if (lv.off) { if (i.ep !== lv.p) { i.ep = lv.p; changed = true; } }
      else if (i.ep !== undefined) { delete i.ep; changed = true; }
    });
    if (changed) { save(); renderCart(); }
    /* الشبكة بتترسم من البيانات، فبنخلي الرسم يحصل الأول وبعدين نلوّن الأسعار —
       غير كده الرسم بيمسح الشارة والسعر المخفّض. */
    /* (٢٤/١٢) مفيش إعادة رسم للشبكة هنا: الأسعار بتتكتب على العناصر الموجودة
       تحت. إعادة الرسم كانت بتمسح شغل السيرفر (الشرائح وزرار «أضف»). */
    /* (٢٠/١٢) الخصم على الكارت: شارة على الصورة + «كان … جنيه» مشطوب تحت السعر.
       نفس أرقام /api/prices، فالكارت والصفحة والسلة بيقولوا نفس الكلام. */
    const paintDisc = (card, eff, list, pc) => {
      const amt = card.querySelector('.amount');
      if (!amt || !(list > eff)) return;
      amt.textContent = money(eff); amt.setAttribute('data-price', eff);
      const price = card.querySelector('.card-price');
      const cur = price && price.querySelector('.cur');
      /* السعر القديم جنب الجديد في نفس السطر: «بدلاً من ٥١٢ جنيه» — وبنجيب
         «/ كرتونة» من السطر لأنها مكتوبة فوقه في «الوحدة:» وبتكسّر السطر. */
      if (cur) cur.textContent = 'جنيه';
      if (price && !price.querySelector('.card-was')) {
        const was = document.createElement('span');
        was.className = 'card-was';
        was.innerHTML = 'بدلاً من <s>' + money(list) + '</s> جنيه';
        price.appendChild(was);
      }
      const media = card.querySelector('.card-media');
      if (media && !media.querySelector('.card-disc-badge')) {
        const b = document.createElement('span');
        b.className = 'card-disc-badge';
        b.textContent = 'خصم ' + (pc || Math.max(1, Math.round((1 - eff / list) * 100))) + '٪';
        media.appendChild(b);
      }
    };
    const slugDisc = {};
    Object.keys(LIVE || {}).forEach((k) => {
      const it = LIVE[k];
      if (!it || !it.off) return;
      const slug = k.split('|')[0];
      const cur = slugDisc[slug];
      if (!cur || it.p < cur.p) slugDisc[slug] = { p: it.p, l: it.l, pc: it.pc };
    });
    $$('.card').forEach(c => {
      const a = c.querySelector('a[href^="/p/"]');
      if (!a) return;
      const slug = a.getAttribute('href').split('/')[2];
      const amt = c.querySelector('.amount');
      if (!amt) return;
      /* شرائح المقاسات: كل شريحة بتاخد سعرها من نفس الخريطة الحية */
      Array.prototype.forEach.call(c.querySelectorAll('.size-chip'), ch => {
        const hit3 = liveResolve(slug, ch.getAttribute('data-pvn') || ch.getAttribute('data-vn') || '', ch.getAttribute('data-un') || '');
        const own3 = hit3 && Number(hit3.l || hit3.p);
        if (own3) ch.setAttribute('data-p', own3);
      });
      /* الكارت المفرد (صنف/مقاس واحد) بياخد سعره هو من الخريطة، مش أقل سعر في العائلة */
      if (c.hasAttribute('data-flat')) {
        /* (٢٧/١٢) data-pvn = اسم المقاس في الشيت، وdata-vn = اسم العرض. */
        const hit = liveResolve(slug, c.getAttribute('data-pvn') || c.getAttribute('data-vn') || '',
                                c.getAttribute('data-un') || '');
        const own = hit && Number(hit.l || hit.p);
        if (own) { amt.textContent = money(own); amt.setAttribute('data-price', own); }
        if (hit && hit.off) paintDisc(c, Number(hit.p), Number(hit.l), hit.pc);
        return;
      }
      /* كارت العائلة: أقل سعر **بنفس وحدة الكارت** — الوحدة جزء من مفتاح السعر،
         وأقل سعر في العائلة ممكن يكون لوحدة تانية (كيلو بدل كرتونة). */
      const mc = c.querySelector('.cur');
      const unit = mc ? String(mc.textContent || '').split('/').pop().trim() : '';
      let v = null;
      /* (٢٤/١٢) كارت العائلة: أقل سعر **بين مقاسات الكارت نفسه** (الشرائح المرسومة عليه)،
         مش أقل سعر في الـslug كله. الشاليموه: الـslug فيه ٧ أنواع، فأقل سعر بوحدة باكت
         (١٥ جنيه لسوستة صغير) كان بيظهر على كارت ١٠٠/١٥٠ عود اللي أرخص مقاس فيه ٥٥. */
      const chips = c.querySelectorAll('.size-chip');
      if (chips.length) {
        Array.prototype.forEach.call(chips, ch => {
          const p = Number(ch.getAttribute('data-p'));
          if (p > 0 && (v == null || p < v)) v = p;
        });
      }
      /* (٢٤/١٢) كارت مقاس واحد من غير data-flat (الأكياس، الشاليموه، أكواب العصير):
         سعره هو من مفتاحه الكامل (slug|الاسم|الوحدة) — مش أقل سعر في الـslug.
         هويته من data-vn، وإلا من payload زرار «أضف» (فيه vn و un). */
      if (v == null) {
        let vn0 = c.getAttribute('data-vn') || '';
        let un0 = unit;
        const ab = c.querySelector('.btn-add[data-add]');
        if (ab) {
          try {
            const pl = JSON.parse(ab.getAttribute('data-add') || '{}');
            if (pl && pl.vn) { vn0 = pl.vn; un0 = pl.un || un0; }
          } catch (e) {}
        }
        if (vn0) {
          const hit0 = liveResolve(slug, vn0, un0);
          const own0 = hit0 && Number(hit0.l || hit0.p);
          if (own0) v = own0;
        }
      }
      if (v == null && unit && LIVE) {
        Object.keys(LIVE).forEach((k) => {
          const parts = k.split('|');
          if (parts[0] !== slug || parts[2] !== unit) return;
          const p = Number(LIVE[k].l || LIVE[k].p);
          if (v == null || p < v) v = p;
        });
      }
      if (v == null) v = LIVE_SLUG && LIVE_SLUG[slug];
      if (v == null) return;
      /* شريحة مختارة: الكارت بيعرض سعر المقاس المختار مش أقل سعر في العائلة */
      const selChip = c.querySelector('.size-chip.is-on');
      if (selChip) {
        const hit2 = liveResolve(slug, selChip.getAttribute('data-pvn') || selChip.getAttribute('data-vn') || '',
                                 selChip.getAttribute('data-un') || '');
        const own2 = hit2 && Number(hit2.l || hit2.p);
        if (own2) v = own2;
      }
      amt.textContent = money(v); amt.setAttribute('data-price', v);
      const sd = slugDisc[slug];
      if (sd && sd.p <= v) paintDisc(c, sd.p, sd.l, sd.pc);
    });
    paintPdpPrinted();
    if (window.__drazPdpPaint) { try { window.__drazPdpPaint(); } catch (e) {} }
  }
  try { window.__drazApplyLive = applyLivePrices; } catch (e) {}
  /* (٢٤/١٢) الحكم من بصمة البناء قبل أي شبكة — **بس على الأسعار، مش على الزرار**.
     الاستبدال بالواتساب بيتم بس لو الشبكة فشلت أو الأسعار الحية نفسها قديمة. */
  (function () {
    const age = stampAgeMin();
    if (age == null || age > PRICE_MAX_AGE_MIN) blankPrices();
    else { PRICE_VERIFIED = true; setPricesOk(true); try { window.__drazPriceVerified = true; window.__drazPriceAgeMin = Math.round(age); } catch (e) {} }
  })();
  fetch('/api/prices').then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.ok || !d.items) { priceUnavailable(); markPriceVerified(null); return; }
    /* (٢٤/١٢) قبل أي رسم: لقطة أقدم من حد الأمان = مفيش رقم خالص. */
    if (!markPriceVerified(d.at || d.fallback_at)) return;
    /* الوحدة جزء من مفتاح سعر المزامنة. لو الوحدة اللي على الموقع اتغيّرت
       والسطر في الشيت لسه بالوحدة القديمة، السطر ده قديم وبيتجاهل لحد ما
       الشيت يتصحّح (سينا باك: الشيت لسه «عمود» والموقع بقى «كرتونة»). */
    const STALE = { 'sina-pack-8': 'عمود' };
    const items = {};
    Object.keys(d.items || {}).forEach(k => {
      const parts = k.split('|'), st = STALE[parts[0]];
      if (st && parts[2] === st) return;
      items[k] = d.items[k];
    });
    LIVE = items;
    LIVE_SLUG = Object.assign({}, d.bySlug || {});
    Object.keys(STALE).forEach(slug => { delete LIVE_SLUG[slug]; });
    /* fallback:true معناها KV مش متاح والموقع بيستخدم نسخة الأسعار المرفوعة معه.
       بنعرض التاريخ بنفس الشكل + سطر واضح إن دي نسخة احتياطية. */
    const synced = (d.fallback && d.fallback_at) ? new Date(d.fallback_at) : (d.at ? new Date(d.at) : null);
    let shown = '';
    if (synced && Number.isFinite(synced.getTime())) {
      shown = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(synced) + ' — ' + new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false}).format(synced);
      $$('[data-price-sync]').forEach(el => {
        const time = document.createElement('time');
        time.dateTime = synced.toISOString();
        time.dir = 'ltr';
        time.textContent = shown;
        el.replaceChildren(d.fallback ? 'أسعار احتياطية — آخر تحديث للأسعار: ' : 'آخر تحديث لأسعار الموقع: ', time);
      });
    } else {
      /* مفيش تاريخ متاح: السطر يختفي خالص. نص نظام زي «غير متاح حاليًا»
         ماينفعش يظهر للعميل. */
      $$('[data-price-sync]').forEach(el => { el.textContent = 'مش قادرين نعرض وقت آخر تحديث للأسعار دلوقتي.'; });
    }
    /* (٢٢/١٢) نسخة احتياطية = أسعار قديمة محتملة → نفس قاعدة «مفيش بيع بسعر قديم». */
    PRICE.state = d.fallback ? 'stale' : 'ready';
    PRICE.at = d.at || null;
    applyLivePrices();
    if (PRICE.state !== 'ready') priceUnavailable();
  }).catch(() => { priceUnavailable(); markPriceVerified(null); });
})();

/* --- mobile nav drawer --- */
(function(){
  var btn = document.querySelector('.nav-toggle');
  var drawer = document.getElementById('navDrawer');
  if(!btn || !drawer) return;
  function openDrawer(){
    document.body.classList.add('nav-open');
    drawer.setAttribute('aria-hidden','false');
    btn.setAttribute('aria-expanded','true');
    var f = drawer.querySelector('.nav-drawer__nav a');
    if(f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }
  function closeDrawer(){
    document.body.classList.remove('nav-open');
    drawer.setAttribute('aria-hidden','true');
    btn.setAttribute('aria-expanded','false');
  }
  btn.addEventListener('click', function(){
    if(document.body.classList.contains('nav-open')) closeDrawer(); else openDrawer();
  });
  drawer.addEventListener('click', function(e){
    if(e.target.closest('[data-nav-close]') || e.target.closest('.nav-drawer__nav a')) closeDrawer();
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeDrawer(); });
})();

/* --- product image zoom (tap the photo) --- */
(function(){
  var img = document.getElementById('pdp-img');
  if (!img) return;
  var fig = img.closest('.pdp-figure') || img.parentNode;
  fig.setAttribute('role','button');
  fig.setAttribute('tabindex','0');
  fig.setAttribute('aria-label','كبّر صورة المنتج');
  fig.style.cursor = 'zoom-in';
  var box = null;
  function open(){
    if (box) return;
    var src = img.currentSrc || img.src;
    var big = src.replace('-400.webp','-800.webp');
    box = document.createElement('div');
    box.className = 'pdp-zoom';
    box.setAttribute('role','dialog');
    box.setAttribute('aria-modal','true');
    box.setAttribute('aria-label','صورة المنتج');
    box.innerHTML = '<button type="button" class="pdp-zoom-close" aria-label="اقفل الصورة">\u00d7</button><img alt="'+(img.alt||'')+'" src="'+big+'">';
    document.body.appendChild(box);
    document.body.style.overflow = 'hidden';
    box.addEventListener('click', function(e){ if (e.target === box || e.target.classList.contains('pdp-zoom-close')) close(); });
    var btn = box.querySelector('.pdp-zoom-close'); if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); } }
  }
  function close(){ if (!box) return; box.remove(); box = null; document.body.style.overflow = ''; try { fig.focus({ preventScroll: true }); } catch (e) { fig.focus(); } }
  fig.addEventListener('click', open);
  fig.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') close(); });
})();

/* --- آراء العملاء ---
   البيانات في /data/reviews.json. طول ما mode = placeholder، البلوك بيظهر
   وعليه شارة «نموذج تجريبي» وكل تقييم عليه علامة، ومفيش أي structured data
   بيتولّد. لما mode يبقى live وبيانات حقيقية معتمدة، الشارة بتختفي
   والـ JSON-LD بيتولّد لوحده. */
(function () {
  var hostHome = document.getElementById('reviews');
  var hostPdp = document.getElementById('pdp-reviews');
  /* مفيش return هنا: صفحات الأقسام والمنتجات مفيهاش القسمين دول، بس محتاجة
     نجوم التقييم الصغيرة على الكروت */
  var FORCE_EMPTY = /[?&]rv=empty(&|$)/.test(location.search);
  var WA = 'https://wa.me/201044880824?text=' + encodeURIComponent('السلام عليكم، عايز أبعت رأيي في طلب جاني من دراز للتجارة:');

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stars(n) {
    var r = Math.max(0, Math.min(5, Math.round(+n || 0)));
    var out = '';
    for (var i = 1; i <= 5; i++) out += '<span class="star' + (i <= r ? ' is-on' : '') + '" aria-hidden="true">★</span>';
    return '<span class="stars" role="img" aria-label="' + r + ' من 5">' + out + '</span>';
  }
  /* تقييم يظهر بس لو: فيه كلام واسم، ومعتمد، ومش نص بديل وقت ما الموقع شغال
     على بيانات حقيقية (mode = live). */
  function ok(x, ph) { return x && x.text && x.name && x.approved !== false && (ph === true || x.placeholder !== true); }
  function avgOf(list) { var s = 0; list.forEach(function (x) { s += (+x.rating || 5); }); return list.length ? s / list.length : 0; }
  function wordCount(n) { return n === 1 ? 'تقييم واحد' : (n === 2 ? 'تقييمين' : n + ' تقييمات'); }
  function initials(n) { var p = String(n || '').trim().split(/\s+/); return (p[0] || 'ع').slice(0, 1); }

  function cardHTML(x, ph) {
    var who = [x.business, x.city].filter(Boolean).join(' · ');
    return '<article class="rv-card">' +
      stars(x.rating) +
      '<p class="rv-quote">' + esc(x.text) + '</p>' +
      '<div class="rv-who"><span class="rv-avatar" aria-hidden="true">' + esc(initials(x.name)) + '</span>' +
      '<span><b>' + esc(x.name) + '</b>' + esc(who) + '</span>' +
      (ph ? '<span class="rv-mark">نموذج</span>' : '') + '</div></article>';
  }

  function setHTML(el, html) { if (el) el.innerHTML = html; }

  function renderHome(list, ph) {
    if (!hostHome) return;
    var grid = document.getElementById('reviews-grid');
    var chip = document.getElementById('rv-chip-slot');
    var badge = document.getElementById('rv-badge-slot');
    var empty = document.getElementById('rv-empty-slot');
    if (!list.length) {
      /* (٢٢/١٢) الآراء المكتوبة في الصفحة نفسها هي المحتوى الأساسي: لو الـAPI
         رجع فاضي ممنوع نمسحها — القسم لازم يشتغل حتى لو الـJS وقع. */
      hostHome.hidden = false;
      return;
    }
    var avg = avgOf(list);
    setHTML(chip, '<span class="rv-chip">' + stars(avg) + '<b>' + avg.toFixed(1) + '</b> من 5 <small>· ' + wordCount(list.length) + '</small></span>');
    setHTML(badge, ph ? '<span class="rv-badge">نموذج تجريبي — دي نصوص بديلة للتصميم، مش تقييمات عملاء حقيقيين</span>' : '');
    setHTML(empty, '');
    setHTML(grid, list.slice(0, 6).map(function (x) { return cardHTML(x, ph); }).join(''));
    hostHome.hidden = false;
  }

  function renderPdp(bySlug, ph) {
    if (!hostPdp) return;
    var slug = hostPdp.getAttribute('data-slug');
    var list = (bySlug && bySlug[slug]) || [];
    var slot = document.getElementById('pdp-rv-compact');
    if (!list.length) {
      hostPdp.hidden = true;
      if (slot) {
        slot.innerHTML = '<span class="rv-r1"><span class="stars" aria-hidden="true">' + stars(0) + '</span>' +
          '<span>لسه مفيش تقييمات للصنف ده</span>' +
          '<a href="/review/?slug=' + encodeURIComponent(slug) + '">لو جربته، قيّمه</a></span>';
        slot.hidden = false;
      }
      return;
    }
    var avg = avgOf(list);
    if (slot) {
      slot.innerHTML = '<span class="rv-r1">' + stars(avg) + '<b>' + avg.toFixed(1) + '</b>' +
        '<span>من 5 · ' + wordCount(list.length) + '</span>' +
        (ph ? '<span class="rv-mark">نموذج</span>' : '') +
        '<a href="#pdp-reviews">كل التقييمات</a></span>' +
        '<span class="rv-cq">' + esc(list[0].text) + '</span>';
      slot.hidden = false;
    }
    document.getElementById('reviews-sum').innerHTML = stars(avg) + ' <b>' + avg.toFixed(1) + '</b> من 5 — ' + wordCount(list.length);
    document.getElementById('reviews-list').innerHTML = list.map(function (x) {
      var who = [x.business, x.city, x.date].filter(Boolean).join(' · ');
      return '<li class="rv-card"><div class="review-head"><b>' + esc(x.name) + '</b>' + stars(x.rating) + '</div>' +
        '<p class="review-text">' + esc(x.text) + '</p><small class="review-meta">' + esc(who) + '</small>' +
        (ph ? '<span class="rv-mark">نموذج</span>' : '') + '</li>';
    }).join('');
    hostPdp.hidden = false;
  }

  function renderCards(bySlug) {
    var cards = document.querySelectorAll('article.card');
    if (!cards.length || !bySlug) return;
    Array.prototype.forEach.call(cards, function (c) {
      var a = c.querySelector('a[href*="/p/"]');
      if (!a) return;
      var m = /\/p\/([a-z0-9-]+)\//.exec(a.getAttribute('href') || '');
      if (!m) return;
      var list = (bySlug[m[1]] || []).filter(function (x) { return ok(x, true); });
      if (!list.length) return;
      if (c.querySelector('.rv-cardmini')) return;
      var price = c.querySelector('.card-price');
      if (!price) return;
      var el = document.createElement('div');
      el.className = 'rv-cardmini';
      el.innerHTML = stars(avgOf(list)) + '<span>' + avgOf(list).toFixed(1) + ' · ' + wordCount(list.length) + '</span>';
      price.parentNode.insertBefore(el, price.nextSibling);
    });
  }


  /* المصدر بقى D1: آراء متأكدة من أوردر مسلَّم ومعتمدة من اللوحة.
     مفيش ملف تقييمات ثابت، ومفيش نماذج — اللي بيظهر حقيقي بس. */
  var slugNow = hostPdp && hostPdp.getAttribute('data-slug');
  var jobs = [fetch('/api/reviews', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })];
  if (slugNow) jobs.push(fetch('/api/reviews?slug=' + encodeURIComponent(slugNow), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
  Promise.all(jobs).then(function (res) {
    var g = res[0] || {}, pg = res[1] || {};
    var ph = false;
    var general = (g.items || []).filter(function (x) { return ok(x, ph); });
    var bySlug = {};
    if (slugNow && (pg.items || []).length) bySlug[slugNow] = pg.items.filter(function (x) { return ok(x, ph); });
    if (FORCE_EMPTY) { general = []; bySlug = {}; }
    renderHome(general, ph);
    renderPdp(bySlug, ph);
    /* الكروت بتترسم بالجافاسكريبت بعد ما الصفحة تحمّل، فبنعيد الرسم كام مرة
       وبنسيب دالة عامة تنادي عليها شبكة المنتجات بعد أي رسم */
    window.__drazReviewsPaint = function () { renderCards(bySlug); };
    renderCards(bySlug);
    [400, 900, 1600, 2600].forEach(function (t) { setTimeout(function () { renderCards(bySlug); }, t); });
  }).catch(function () {});
})();


// live catalogue totals (static items + items added from the panel)
(function () {
  var els = document.querySelectorAll('[data-n-items],[data-n-cats],[data-n-cat]');
  if (!els.length) return;
  /* جمع العدد: من ٣ لـ١٠ «أصناف»، وغير كده «صنف» */
  var itemsWord = function (n) { var v = Number(n) || 0; return (v >= 3 && v <= 10) ? 'أصناف' : 'صنف'; };
  fetch('/api/stats', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.total) return;
    els.forEach(function (el) {
      /* (٢٤/١٢) ممنوع أي «وإلا» عامة بتكتب رقم: كل عنصر بيتحكم بسمته.
         الشارة <b data-n-items>82</b> كانت بتقع في else وتاخد عدد الأقسام (٧)
         لأن نصها مش فاضي. العنصر اللي مالوش سمة معروفة يتساب زي ما هو. */
      if (el.hasAttribute('data-n-items')) {
        /* (٢٤/١٢) الرقم ملك البناء (عدد كروت /products/ = ٥٢). /api/stats بيرجع
           عدد الأصناف المميزة (٤٧) لأن الصنف الواحد بقى له أكتر من كارت، فلو
           الجافاسكريبت كتبه فوق الرقم المرسوم هيبقى فيه رقمين تانيين. */
        return;
      }
      if (el.hasAttribute('data-n-cat')) {
        var k = el.getAttribute('data-n-cat');
        if (d.cats && d.cats[k] != null) el.textContent = d.cats[k] + ' ' + itemsWord(d.cats[k]);
        return;
      }
      if (el.hasAttribute('data-n-cats')) {
        if (!el.textContent.trim()) el.textContent = Object.keys(d.cats || {}).length;
      }
    });
    /* الكلمة اللي بعد الرقم لازم تطابق الجمع: ٣–١٠ «أصناف/أقسام»، غير كده «صنف/قسم» */
    var catsWord = function (n) { var v = Number(n) || 0; return (v >= 3 && v <= 10) ? 'أقسام' : 'قسم'; };
    var wi = document.querySelector('[data-w-items]');
    if (wi) wi.textContent = itemsWord(d.total);
    var wc = document.querySelector('[data-w-cats]');
    if (wc) wc.textContent = catsWord(Object.keys(d.cats || {}).length);
  }).catch(function () {});
})();

/* ---------------- لوجو الطباعة ----------------
   الملف بيترفع على /api/logo، والتخزين بمفتاح عشوائي ٣٢ حرف.
   اللي بيتحفظ في المتصفح هو المفتاح والاسم بس. */
var DRAZ_LOGO_STORE = 'draz_logo_v1';
function logoInfo() {
  try { var v = JSON.parse(sessionStorage.getItem(DRAZ_LOGO_STORE) || 'null'); return (v && v.key && v.url) ? v : null; } catch (e) { return null; }
}
(function () {
  var LOGO_MAX = 20 * 1024 * 1024;   /* نفس سقف السيرفر: 20 ميجا */
  var LOGO_TYPES = ['application/pdf'];   /* الرفع الجديد PDF بس */
  function fmtSize(n) { return n >= 1048576 ? (Math.round(n / 104857.6) / 10) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' كيلو'; }
  function boxState(state) {
    var box = document.getElementById('logo-box');
    if (box) box.setAttribute('data-state', state);
    var title = document.getElementById('logo-box-title');
    if (title) title.innerHTML = state === 'done' ? 'تم رفع لوجو الطباعة' : (state === 'error' ? 'مشكلة في اللوجو' : 'ارفع لوجو الطباعة <span class="logo-opt">اختياري</span>');
  }
  function setState(txt, isErr) {
    var el = document.getElementById('logo-state');
    if (el) { el.textContent = txt || ''; el.classList.toggle('is-err', !!isErr); }
    if (isErr) boxState('error');
  }
  function renderLogo() {
    var l = logoInfo();
    var pick = document.getElementById('logo-pick');
    if (pick) { pick.hidden = !!l; }
    var done = document.getElementById('logo-done');
    var doneTxt = document.getElementById('logo-done-text');
    if (done) done.hidden = !l;
    if (doneTxt) doneTxt.textContent = l ? (l.name + ' — ' + fmtSize(l.size || 0)) : '';
    var clr = document.getElementById('logo-clear');
    if (clr) clr.hidden = !l;
    var st = document.getElementById('logo-state');
    if (st) { st.textContent = ''; st.classList.remove('is-err'); }
    boxState(l ? 'done' : 'empty');
    var row = document.getElementById('order-logo');
    if (row) {
      row.hidden = !l;
      var nm = document.getElementById('order-logo-name');
      var lnk = document.getElementById('order-logo-link');
      if (nm) nm.textContent = l ? l.name : '';
      if (lnk && l) lnk.href = l.url;
    }
    /* تحذير في صفحة الطلب لو فيه أصناف طباعة من غير لوجو */
    var warn = document.getElementById('order-logo-warn');
    if (warn) {
      var printed = false;
      try { printed = !!(window.drazCartHasPrint && window.drazCartHasPrint()); } catch (e) {}
      warn.hidden = !(printed && !l);
    }
  }
  window.renderLogo = renderLogo;

  function upload(file) {
    if (!file) return;
    if (LOGO_TYPES.indexOf(file.type) === -1) { setState('ارفع اللوجو PDF — الملفات التانية مش مقبولة', true); return; }
    if (file.size > LOGO_MAX) { setState('حجم الملف أكبر من 20 ميجا — اضغطه أو ابعته على واتساب', true); return; }
    setState('بيترفع… (' + fmtSize(file.size) + ')');
    /* التوكن: بنستخدم الموجود لو جاهز، ولو مش جاهز بنستنى لحد ٨ ثواني،
       وبعدها بس بنعيد التحدي — عشان ما نضيّعش توكن صالح ونجيب ٤٠٣. */
    var tkp = (async function () {
      if (!window.DRAZ_TS) return '';
      try {
        var t0 = window.DRAZ_TS.token ? window.DRAZ_TS.token() : '';
        if (t0) return t0;
        var t1 = window.DRAZ_TS.wait ? await window.DRAZ_TS.wait(8000) : '';
        if (t1) return t1;
        var t2 = window.DRAZ_TS.fresh ? await window.DRAZ_TS.fresh(8000) : '';
        return t2 || '';
      } catch (e) { return ''; }
    })();
    tkp.catch(function () { return ''; }).then(function (tk) {
      return fetch('/api/logo', {
        method: 'POST',
        headers: { 'content-type': file.type, 'x-file-name': encodeURIComponent(file.name), 'x-turnstile': tk || '' },
        body: file
      });
    }).then(function (r) { return r.json().catch(function () { return { ok: false, error: 'رد غير مفهوم من السيرفر' }; }); })
      .then(function (d) {
        if (!d || !d.ok) { setState((d && d.error) || 'الرفع فشل — جرب تاني', true); return; }
        var prev = logoInfo();
        try { sessionStorage.setItem(DRAZ_LOGO_STORE, JSON.stringify({ key: d.key, name: d.name, size: d.size, url: d.url, type: d.type })); } catch (e) {}
        if (prev && prev.key && prev.key !== d.key) fetch('/api/logo/' + prev.key, { method: 'DELETE' }).catch(function () {});
        renderLogo();
      })
      .catch(function () { setState('مفيش اتصال بالإنترنت — جرب تاني', true); });
  }

  var inp = document.getElementById('logo-file');
  var pick = document.getElementById('logo-pick');
  if (pick && inp) {
    pick.addEventListener('click', function () { inp.click(); });
    inp.addEventListener('change', function () { upload(inp.files && inp.files[0]); inp.value = ''; });
  }
  var clr = document.getElementById('logo-clear');
  if (clr) clr.addEventListener('click', function () {
    var cur = logoInfo();
    try { sessionStorage.removeItem(DRAZ_LOGO_STORE); } catch (e) {}
    renderLogo();
    setState('اتشال — ارفع ملف تانى', false);
    if (cur && cur.key) fetch('/api/logo/' + cur.key, { method: 'DELETE' }).catch(function () {});
  });
  var rep = document.getElementById('logo-replace');
  if (rep && inp) rep.addEventListener('click', function () { inp.click(); });

  /* زر «أضف» في جداول الطباعة */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('.print-add');
    if (!b || !window.drazAddToCart) return;
    var tr = b.closest('tr');
    var tds = tr ? tr.querySelectorAll('td') : null;
    if (!tds || tds.length < 3) return;
    var nameEl = tds[0].querySelector('b');
    var name = (nameEl ? nameEl.textContent : tds[0].textContent).replace(/\s+/g, ' ').trim();
    var min = parseInt((tds[1].textContent.match(/\d+/) || ['1'])[0], 10) || 1;
    var price = parseFloat(String(tds[2].textContent).replace(/[^\d.]/g, '')) || 0;
    var unit = 'قطعة';
    var sp = tds[2].querySelector('span');
    if (sp) { var m = sp.textContent.match(/\/\s*([^\d/]+)\s*$/); if (m) unit = m[1].trim(); }
    window.drazAddToCart({ s: b.getAttribute('data-print-code'), v: 0, u: 0, n: name, vn: '', un: unit, p: price, mn: min }, min);
    b.classList.add('is-added');
    setTimeout(function () { b.classList.remove('is-added'); }, 900);
    if (!logoInfo()) {
      // eslint-disable-next-line no-undef -- الحماية typeof: toast معرّفة في سكوب تاني، والنداء ده آمن
      try { if (typeof toast === 'function') toast('الصنف اتضاف — لو عندك لوجو جاهز ارفعه من خانة اللوجو (اختياري)'); } catch (e) {}
    }
  });

  document.addEventListener('cart:changed', renderLogo);
  if (document.readyState !== 'loading') renderLogo(); else document.addEventListener('DOMContentLoaded', renderLogo);
})();

/* ===== واتساب: زرار عايم في كل صفحة + نص جاهز باسم الصفحة أو الصنف (2026-12-13) =====
   مستقل عن باقي الملف عشان يشتغل على كل الصفحات اللي بتحمّل app.js. */
(function () {
  'use strict';
  var WA_BASE = 'https://wa.me/201044880824';
  var SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.02c-.24.68-1.4 1.3-1.93 1.35-.53.05-1.03.24-3.48-.72-2.95-1.16-4.8-4.22-4.94-4.42-.14-.2-1.17-1.56-1.17-2.98 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36.2 0 .39.01.56.01.18 0 .42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.09.2-.14.32-.28.49-.14.17-.29.38-.42.51-.14.14-.28.29-.12.57.16.28.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.6-.07.16-.19.7-.81.88-1.09.19-.28.38-.23.64-.14.26.09 1.65.78 1.94.92.28.14.47.21.54.33.07.12.07.68-.17 1.36z"/></svg>';
  function waLink(text) { return WA_BASE + '?text=' + encodeURIComponent(text); }
    function pageName() {
    var pdp = document.querySelector('.pdp');
    if (pdp) {
      var h1 = pdp.querySelector('h1');
      if (h1) return String(h1.textContent || '').trim();
      var cat = pdp.querySelector('.pdp-cat');
      if (cat) return String(cat.textContent || '').trim();
    }
    var mh = document.querySelector('main h1');
    if (mh) return String(mh.textContent || '').trim();
    return String((document.title || '').split('|')[0]).trim() || 'منتجاتكم';
  }
  function mount() {
    /* الزرار العايم اتشال: التواصل بقى من أيقونة واتساب في الهيدر الثابت — زرار واحد ظاهر دايماً */
    if (document.querySelector('.product-grid')) document.body.classList.add('has-grid');
    /* (٢٥/١٢) مفيش عرض توفّر على صفحة الصنف: جملة التوصيل بقت ثابتة في الصفحة. */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

})();

// زرار «رجوع» في شريط التنقّل: بيرجع في تاريخ المتصفح لو الزائر جاي من نفس الموقع،
// وإلا بيمشي على لينك المستوى الأعلى (مفيش زرار بيعمل حاجة ولا زرار مسدود).
document.addEventListener('click', function (e) {
  var el = e.target && e.target.closest ? e.target.closest('[data-back]') : null;
  if (!el) return;
  var ref = document.referrer || '';
  var fromSite = ref.indexOf(location.origin) === 0;
  if (fromSite && window.history.length > 1) {
    e.preventDefault();
    window.history.back();
  }
}, { passive: true });

// سهم «تقدّم»: بيظهر بس لما يكون فيه صفحة رجع منها الزائر فعلًا.
// زرار «رجوع» بيسجّل الصفحة اللي بيسيبها، فلما يوصل الصفحة اللي قبلها بيلاقي السهم
// ظاهر وبياخده لنفس الصفحة اللي كان فيها. مفيش تخمين ومفيش زرار بيعمل لا شيء.
(function () {
  var btn = document.querySelector('[data-forward]');
  var KEY = 'draz_fwd_url';
  function read() { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function clear() { try { sessionStorage.removeItem(KEY); } catch (e) {} }
  function sync() {
    if (!btn) return;
    var target = read();
    if (target && target !== location.href) btn.hidden = false;
    else { btn.hidden = true; if (target) clear(); }
  }
  if (btn) {
    sync();
    btn.addEventListener('click', function () { var t = read(); clear(); if (t) location.assign(t); });
  }
  /* الرجوع ممكن يحصل جوه نفس الصفحة (فلترة الأقسام بتغيّر العنوان من غير تحميل)،
     فبنعيد الفحص على popstate كمان. */
  window.addEventListener('popstate', sync);
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-back]') : null;
    if (!b) return;
    var ref = document.referrer || '';
    if (ref.indexOf(location.origin) === 0 && window.history.length > 1) {
      try { sessionStorage.setItem(KEY, location.href); } catch (e) {}
    }
  }, true);
  /* ---- بصمة النشرة: تحديث تلقائي هادي ----
     أول ما الموقع يلاقي نسخة جديدة بيعمل reload لنفسه من غير ما يسأل الزائر
     (زي أي موقع كبير). الاستثناء الوحيد: لو الزائر واقف بيكتب في فورم الطلب أو
     الطلب في الطريق — ساعتها بنستنى وما بنلمسش شغله، وبنحدّث أول ما يبعد عن
     الفورم. السلة في sessionStorage فمش بتضيع بالـreload. */
  (function buildWatch() {
    const meta = document.querySelector('meta[name="draz-build"]');
    const mine = meta ? String(meta.getAttribute('content') || '') : '';
    if (!mine) return;
    let pending = false;
    let banner = null;
    let busyTries = 0;

    /* الزائر «بيكتب» لو فيه حقل عليه تركيز، أو الفورم فيه بيانات مكتوبة.
       الاتنين لازم يوقفوا التحديث — ما نمسحش شغل حد. */
    const formDirty = () => {
      const ids = ['#o-name', '#o-phone', '#o-phone2', '#o-area', '#o-notes'];
      for (let i = 0; i < ids.length; i++) {
        const el = document.querySelector(ids[i]);
        if (el && String(el.value || '').trim().length > 0) return true;
      }
      return false;
    };
    const inForm = () => {
      const a = document.activeElement;
      if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('form, #order-form, .order-form, #o-name, #o-phone, #o-area')) return true;
      return formDirty();
    };
    const orderDone = () => { const d = document.querySelector('#order-done'); return !!(d && !d.hidden); };
    /* (٢٩/١٢) ممنوع عميل يطلب من صفحة قديمة: أول محاولة إرسال بنحدّث الصفحة
       مرة واحدة، والبيانات محفوظة في sessionStorage فمش بتضيع. */
    let refreshedOnce = false;
    const guardSubmit = (ev) => {
      if (!pending || refreshedOnce) return;
      refreshedOnce = true;
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
      try { sessionStorage.setItem('draz_stale_reload', String(mine)); } catch (e) {}
      location.reload();
    };
    const sending = () => {
      const b = document.querySelector('#order-send');
      return !!(b && b.disabled && /بيتم/.test(String(b.textContent || '')));
    };
    const showBanner = () => {
      if (banner) return;
      banner = document.createElement('div');
      banner.id = 'build-banner';
      banner.setAttribute('role', 'status');
      banner.style.cssText = 'position:fixed;inset-inline:12px;bottom:12px;z-index:9999;background:#182040;color:#fff;border-radius:12px;padding:12px 14px;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)';
      /* (٢٩/١٢) إسلام: «محدش يعرف يطلب». البانر بقى فيه زرار بيعمل تحديث
         فورًا — مش رسالة سلبية مستنية حاجة تحصل. */
      banner.textContent = '';
      const txt = document.createElement('span');
      txt.textContent = 'في نسخة جديدة من الموقع. ';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'حدّث الآن';
      btn.style.cssText = 'background:#fff;color:#182040;border:0;border-radius:8px;padding:6px 12px;font:700 14px system-ui,sans-serif;margin-inline-start:8px;cursor:pointer';
      btn.addEventListener('click', () => location.reload());
      banner.appendChild(txt);
      banner.appendChild(btn);
      document.body.appendChild(banner);
    };
    const hideBanner = () => { if (banner) { banner.remove(); banner = null; } };

    function apply() {
      if (!pending) return;
      if (sending()) {                       /* ممنوع reload والطلب في الطريق */
        if (busyTries++ < 40) setTimeout(apply, 1500);
        return;
      }
      if (inForm() && !orderDone()) {        /* الزائر بيكتب: استنى وما نلمسش */
        showBanner();
        return;
      }
      hideBanner();
      location.reload();
    }
    function check() {
      fetch('/build-id.json?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.id && j.id !== mine && !pending) { pending = true; apply(); }
        })
        .catch(function () {});
    }
    document.addEventListener('focusout', function () {
      if (!pending) return;
      /* بعد ما يبعد عن الفورم بلحظة — عشان ما نخطفش التركيز وهو بينقل بين الحقول */
      setTimeout(function () { if (!inForm()) apply(); }, 400);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      check();
      /* رجع للتاب والنسخة قديمة ومش بيكتب: نحدّث على طول بدل ما نستنى focusout
         (على الموبايل focusout ممكن ما يجيش أبدًا). */
      if (pending && !inForm()) setTimeout(apply, 600);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) check(); });
    /* (٢٩/١٢) الفحص بيبدأ فورًا مش بعد ٢٠ ثانية — التاب اللي اتفتح قبل النشرة
       ما يفضلش قديم نص دقيقة كاملة. */
    setTimeout(check, 800);
    setInterval(check, 120000);
    /* اعتراض الإرسال في صفحة الطلب والسلة */
    ['#order-form', '#order-send', '#cart-form'].forEach((sel) => {
      const el = document.querySelector(sel);
      if (el) el.addEventListener('click', guardSubmit, true);
    });
    document.addEventListener('submit', guardSubmit, true);
  })();
})();

/* ---------------- حالة الصنف على صفحة الصنف ----------------
   نفس السجل الواحد اللي الكتالوج بيقرا منه: ظاهر / غير متوفر.
   الصفحة الثابتة بتفضل تخدم للزوار والمحركات، والحالة بتتكتب بعد التحميل. */
(function () {
  if (!/^\/p\//.test(location.pathname)) return;
  const slug = (location.pathname.split('/')[2] || '').trim();
  if (!slug) return;
  fetch('/api/state?slug=' + encodeURIComponent(slug), { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j || !j.ok) return;
      /* اسم الصنف على الصفحة هو اسم الموقع المعتمد — السجل بيدي السعر والوحدة بس. */
      const rec = j.rec || null;
      if (rec && !document.querySelector('.pdp h1') && rec.name) {
        const h1 = document.querySelector('h1');
        if (h1) h1.textContent = rec.name;
      }
      /* السعر من السجل بس لو وحدة الشيت مطابقة لوحدة الصفحة — عشان سعر العمود
         ما يظهرش مكان سعر الكرتونة (نفس قاعدة الكتالوج). */
      const unitEl = document.getElementById('pdp-unit');
      const pageUnit = unitEl ? unitEl.textContent.replace('/', '').trim() : '';
      const unitOk = rec && rec.unit && pageUnit && rec.unit === pageUnit;
      /* (٢٣/١٢) ممنوع أي سعر من مصدر ثابت (رد /api/state) يترسم على الصفحة:
         السعر مصدره الوحيد خريطة الأسعار الحية. كان السطر ده بيرسم السعر المخزّن
         على الخانة والشريط حتى لو الخدمة واقفة — وده اللي كسر قاعدة «مفيش سعر
         قديم يظهر». الوحدة بس اللي بتتحدّث من هنا. */
      if (rec && rec.price > 0 && unitOk) {
        if (rec.unit) {
          const u1 = document.getElementById('pdp-unit');
          if (u1) u1.textContent = '/ ' + rec.unit;
          const u2 = document.getElementById('pdp-unitlabel');
          if (u2) u2.textContent = '× ' + rec.unit;
        }
      }
      /* (٢٥/١٢) قرار إسلام (١٤/١٢): الموقع مبيبيّنش توفّر ولا كميات — ولا حتى
         بتعطيل زرار. الحالة الداخلية بتتسجل عندنا في اللوحة، والشاشة مابتعلنش عنها. */
      if (j.state !== 'out') return;
      return;
    })
    .catch(() => {});
})();

/* (٢٩/١٢) إسلام: شريط «ضيف للسلة» الثابت لازم يبقى له × واضح، والقرار يتفكر في نفس
   الزيارة (sessionStorage) — والفوتر/زر واتساب ما يتغطّوش: لما الشريط يتقفل بنشيل
   المسافة اللي كان واخدها من تحت الصفحة. */
(function buybarClose() {
  const KEY = 'draz-buybar-closed';
  function apply(bar) {
    bar.classList.add('is-closed');
    document.body.classList.add('buybar-closed');
  }
  function init() {
    const bar = document.querySelector('.buybar');
    if (!bar) return;
    let closed = false;
    try { closed = sessionStorage.getItem(KEY) === '1'; } catch (e) { closed = false; }
    if (closed) apply(bar);
    if (!bar.querySelector('.buybar-close')) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'buybar-close';
      b.setAttribute('aria-label', 'اقفل شريط الإضافة للسلة');
      b.innerHTML = '&times;';
      bar.appendChild(b);
      b.addEventListener('click', () => {
        apply(bar);
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
      });
    }
  }
  /* (٢٩/١٢) حارس الصور: خطأ أو مهلة ٨ ثواني → لوجو دراز بدل مربع أبيض فاضي. */
  function imgFallbackGuard() {
    var imgs = document.querySelectorAll('img[data-fb="1"]');
    for (var i = 0; i < imgs.length; i++) {
      (function (im) {
        if (im.dataset.fbDone) return;
        im.dataset.fbDone = '1';
        var swap = function () {
          if (im.dataset.fbSwapped) return;
          im.dataset.fbSwapped = '1';
          im.src = '/assets/og-logo-1200.png';
          im.classList.add('img-fallback');
        };
        im.addEventListener('error', swap);
        setTimeout(function () { if (!im.complete || im.naturalWidth === 0) swap(); }, 8000);
      })(imgs[i]);
    }
  }
  try { imgFallbackGuard(); document.addEventListener('DOMContentLoaded', imgFallbackGuard); } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
