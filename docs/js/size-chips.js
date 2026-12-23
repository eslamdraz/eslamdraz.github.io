/* شيبس المقاسات على كارت القسم (٢٣/١٢)
   مصدر واحد للتجميع: /data/families.json (نفس اللي بيبني كارت العائلة).
   بنحوّل قائمة «اختار المقاس» لشيبس، والشيب بينقل لصفحة المنتج على نفس المقاس (?vi=).
   عائلة = المقاسات المتاحة. صنف بمقاس واحد = مفيش عائلة = مفيش شيبس، والقائمة بتفضل زي ما هي. */
(function () {
  'use strict';
  var AR = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9' };
  function norm(s) { return String(s || '').replace(/[٠-٩]/g, function (d) { return AR[d]; }).replace(/\s+/g, ' ').trim(); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var CSS = '.size-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px;direction:rtl;justify-content:flex-start}'
    + '.size-chip{display:inline-flex;align-items:center;min-height:32px;padding:5px 9px;border:1px solid rgba(20,40,80,.18);border-radius:999px;font-size:12.5px;line-height:1.2;text-decoration:none;color:inherit;background:#fff;white-space:nowrap}'
    + '.size-chip:hover,.size-chip:focus-visible{border-color:rgba(20,40,80,.45)}'
    + '.size-chip.is-out{color:#9aa3af;background:#f5f6f8;border-style:dashed;pointer-events:none}'
    + '@media(max-width:760px){.size-chip{min-height:34px;font-size:12px;padding:6px 8px}}'
    + '.size-ctl-hidden{display:none !important}';
  function injectCss() {
    if (document.getElementById('size-chips-css')) return;
    var st = document.createElement('style'); st.id = 'size-chips-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function slugOf(card) {
    var a = card.querySelector('a[href^="/p/"]');
    var m = a ? (a.getAttribute('href') || '').match(/^\/p\/([^\/?#]+)/) : null;
    return m ? m[1] : '';
  }
  function keyOf(card) { return slugOf(card) + '|' + norm(card.getAttribute('data-vn')); }
  function priceOf(card) {
    var el = card.querySelector('.amount[data-price]');
    var p = el ? Number(el.getAttribute('data-price')) : NaN;
    if (!isFinite(p)) p = Number(norm((card.querySelector('.card-price') || {}).textContent || '').replace(/[^\d.]/g, '')) || 0;
    return p;
  }
  function labelOf(card, famName) {
    var badge = card.querySelector('.card-size');
    if (badge && norm(badge.textContent)) return norm(badge.textContent);
    var vn = norm(card.getAttribute('data-vn'));
    var fn = norm(famName);
    if (fn && vn.indexOf(fn) === 0) vn = vn.slice(fn.length).replace(/^[\s\-—–:]+/, '');
    vn = vn.replace(/^كوبيات\s+/, '');
    return vn || norm(card.getAttribute('data-vn'));
  }

  function build(families, viMap) {
    var cards = [].slice.call(document.querySelectorAll('article.card'));
    var byKey = {};
    cards.forEach(function (c) { byKey[keyOf(c)] = c; });

    var bars = [].slice.call(document.querySelectorAll('.card-family'));
    var done = 0, chips = 0, left = 0;
    bars.forEach(function (bar) {
      if (bar.getAttribute('data-chips') === '1') return;
      var host = bar.closest('article.card');
      if (!host) return;
      var hk = keyOf(host), fam = null;
      families.forEach(function (f) {
        if (f.members.some(function (m) { return norm(m.k) === hk; })) fam = f;
      });
      if (!fam) return;
      var members = fam.members.map(function (m) { return byKey[norm(m.k)]; })
        .filter(Boolean);
      if (members.length < 2) return;
      members.sort(function (a, b) { return priceOf(a) - priceOf(b); });

      var box = document.createElement('div');
      box.className = 'size-chips';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', 'المقاسات');
      members.forEach(function (c) {
        var slug = slugOf(c), vn = norm(c.getAttribute('data-vn'));
        var vi = viMap[slug + '|' + vn];
        var p = priceOf(c);
        var hasPrice = p > 0;
        var el = document.createElement(hasPrice ? 'a' : 'span');
        el.className = 'size-chip' + (hasPrice ? '' : ' is-out');
        el.textContent = labelOf(c, fam.name) + (hasPrice ? ' · ' + fmt(p) : ' · غير متاح');
        /* المقاس مش موجود في صفحة المنتج = لينك للصفحة من غير ?vi= (مفيش رقم غلط) */
        if (hasPrice) el.href = '/p/' + slug + '/' + (vi != null ? '?vi=' + vi : '');
        else el.setAttribute('aria-disabled', 'true');
        box.appendChild(el);
        chips++;
      });
      /* الشيبس مكان القائمة، وجوه نفس البار فوق زرار «شوف التفاصيل» */
      var sel = bar.querySelector('select'), lab = bar.querySelector('.card-family__label');
      if (lab) lab.classList.add('size-ctl-hidden');
      if (sel) { sel.classList.add('size-ctl-hidden'); sel.setAttribute('tabindex', '-1'); }
      var head = bar.querySelector('.card-family__head');
      if (head && head.nextSibling) bar.insertBefore(box, head.nextSibling); else bar.appendChild(box);
      bar.setAttribute('data-chips', '1');
      done++;
    });
    /* أي قائمة مقاس لسه ظاهرة في كارت عنده شيبس = خطأ */
    [].slice.call(document.querySelectorAll('article.card')).forEach(function (c) {
      if (c.querySelector('.size-chips')) {
        [].slice.call(c.querySelectorAll('select')).forEach(function (s) {
          if (!s.classList.contains('size-ctl-hidden')) left++;
        });
      }
    });
    window.__sizeChips = { cards: cards.length, families: done, chips: chips, visibleSelectsWithChips: left };
  }

  var data = null;
  function load() {
    if (data) return Promise.resolve(data);
    var famP = fetch('/data/families.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var itemP = fetch('/data/items.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return Promise.all([famP, itemP]).then(function (res) {
      var fams = (res[0] && res[0].families) || [];
      var viMap = {};
      (res[1] || []).forEach(function (r) { if (r && r.s && r.vn != null && r.vi != null) viMap[r.s + '|' + norm(r.vn)] = r.vi; });
      data = { fams: fams, vi: viMap };
      return data;
    });
  }

  function tick() {
    if (!document.querySelector('.card-family')) return;
    injectCss();
    load().then(function (d) { build(d.fams, d.vi); }).catch(function () {});
  }
  function start() {
    injectCss();
    tick();
    var n = 0;
    var iv = setInterval(function () { tick(); if (++n > 40) clearInterval(iv); }, 250);
    try {
      new MutationObserver(function () { if (document.querySelector('.card-family')) tick(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
