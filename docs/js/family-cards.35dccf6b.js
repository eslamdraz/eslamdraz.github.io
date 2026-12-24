/* تجميع كروت الأصناف في عائلات (صفحات الأقسام بس).
   الكروت نفسها هي اللي في الصفحة — مفيش كارت جديد بيتولّد. العائلة بتخلي كارت واحد
   ظاهر، وجواه اختيار المقاس، وباقي كروت العائلة بتستخبى. اختيار المقاس بيبدّل الكارت
   الظاهر، فالسعر والوحدة وزرار الإضافة بيفضلوا بتاعين المقاس المختار بالظبط.
   لو الملف مش موجود أو حصل خطأ، الصفحة بتفضل زي ما هي (كروت لكل مقاس). */
(function () {
  var grid = document.querySelector('.cards-grid, .product-grid, .grid, main .grid');
  var cards = [].slice.call(document.querySelectorAll('article.card'));
  if (!cards.length) return;

  function money(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function priceOf(card) {
    var el = card.querySelector('.amount[data-price]');
    var p = el ? Number(el.getAttribute('data-price')) : NaN;
    if (!isFinite(p)) {
      var m = (card.querySelector('.card-price') || {}).textContent || '';
      p = Number(String(m).replace(/[^\d.]/g, '')) || 0;
    }
    return p;
  }
  /* سطر السعر على الكارت: «من <الأرخص> جنيه — للوحدة». app.js بيحدّث السعر بعد ما
     /api/prices يرد، فبنعيد الصياغة كل ما الرقم يتغير (بشرط إنها مش متصاغة خلاص،
     عشان ما نعملش حلقة mutations). */
  function paintPrice(card) {
    var priceEl = card.querySelector('.card-price');
    if (!priceEl) return;
    var amt = priceEl.querySelector('.amount[data-price]');
    var raw = amt ? String(amt.getAttribute('data-price') || '') : '';
    var n = Number(raw.replace(/[^\d.]/g, ''));
    if (!isFinite(n) || !n) return;
    var unit = unitOf(card);
    var amtTxt = money(n);
    var curTxt = unit ? 'جنيه — لل' + unit : 'جنيه';
    var curEl = priceEl.querySelector('.cur');
    if (priceEl.querySelector('.from') && amt && amt.textContent === amtTxt && curEl && curEl.textContent === curTxt) return;
    priceEl.innerHTML = '<span class="from">من</span><span class="amount" data-price="' + raw + '">' +
      amtTxt + '</span><span class="cur">' + curTxt + '</span>';
  }

  function watchPrice(card) {
    var priceEl = card.querySelector('.card-price');
    if (!priceEl || typeof MutationObserver === 'undefined') return;
    var mo = new MutationObserver(function () { paintPrice(card); });
    mo.observe(priceEl, { childList: true, subtree: true, characterData: true });
  }
  /* تسمية قصيرة للمقاس: شارة المقاس اللي على الكارت، وإلا اسم الصنف من غير اسم العائلة */
  function sizeLabel(card, famName) {
    var badge = card.querySelector('.card-size');
    if (badge && badge.textContent.trim()) return badge.textContent.trim();
    var vn = (card.getAttribute('data-vn') || '').trim();
    if (famName && vn.indexOf(famName) === 0) {
      vn = vn.slice(famName.length).replace(/^[\s\-—–]+/, '');
    }
    return String(vn || (card.getAttribute('data-vn') || '')).replace(/\s*بالأغطية\s*/g, ' ').trim();
  }
  /* كارت العائلة: العنوان اسم العائلة بس، وشيب المقاس بيتشال — الاختيار تحت كفاية */
  function applyFamilyLook(card, fam) {
    var t = card.querySelector('.card-title a') || card.querySelector('.card-title');
    if (t) t.textContent = fam.name;
    var badge = card.querySelector('.card-size');
    if (badge) badge.style.display = 'none';
  }
  function unitOf(card) {
    return card.getAttribute('data-un') || '';
  }
  /* السلاج مش على الكارت نفسه — بياخده من لينك صفحة الصنف */
  function slugOf(card) {
    var a = card.querySelector('a[href^="/p/"]');
    var m = a ? (a.getAttribute('href') || '').match(/^\/p\/([^\/?]+)/) : null;
    return m ? m[1] : '';
  }

  fetch('/data/families.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !Array.isArray(d.families)) return;
      var byKey = {};
      d.families.forEach(function (f) {
        f.members.forEach(function (m) { byKey[m.k] = f; });
      });

      var groups = {};
      cards.forEach(function (c) {
        var k = slugOf(c) + '|' + (c.getAttribute('data-vn') || '');
        var f = byKey[k];
        if (!f) return;
        (groups[f.id] = groups[f.id] || { fam: f, cards: [] }).cards.push(c);
      });

      Object.keys(groups).forEach(function (id) {
        var g = groups[id];
        if (g.cards.length < 2) return;
        /* ترتيب حسب سعر المقاس (الأرخص الأول) */
        g.cards.sort(function (a, b) { return priceOf(a) - priceOf(b); });
        var min = priceOf(g.cards[0]);
        var n = g.cards.length;

        var bar = document.createElement('div');
        bar.className = 'card-family';
        bar.innerHTML =
          '<div class="card-family__head">' +
          '<span class="card-family__count">متوفر بـ ' + n + ' ' + ((n >= 3 && n <= 10) ? 'مقاسات' : 'مقاس') + '</span>' +
          (n > 1 ? '' : '') +
          '</div>' +
          '<label class="card-family__label" for="fam-' + id + '">اختار المقاس</label>' +
          '<select class="card-family__select" id="fam-' + id + '">' +
          g.cards.map(function (c, i) {
            return '<option value="' + i + '">' + sizeLabel(c, g.fam.name) + '</option>';
          }).join('') +
          '</select>';

        var shown = 0;
        function show(i) {
          g.cards.forEach(function (c, j) {
            if (j === i) {
              c.hidden = false;
              c.classList.add('card--family');
              applyFamilyLook(c, g.fam);
              paintPrice(c);
              watchPrice(c);
              /* الزرار بيختار المقاس الظاهر: بيفتح صفحة المقاس المختار */
              var act = c.querySelector('.card-actions a, .card-actions button');
              if (act) act.textContent = 'شوف التفاصيل';
              var body = c.querySelector('.card-body');
              var anchor = body ? body.querySelector('.card-actions') : null;
              if (body && bar.parentNode !== body) {
                if (anchor) body.insertBefore(bar, anchor); else body.appendChild(bar);
              }
            } else {
              c.hidden = true;
              c.classList.remove('card--family');
            }
          });
          shown = i;
        }
        bar.querySelector('select').addEventListener('change', function (e) {
          show(Number(e.target.value) || 0);
          var sel = bar.querySelector('select');
          if (sel) sel.focus();
        });
        show(0);
      });
    })
    .catch(function () { /* مفيش تجميع: الصفحة بتفضل زي ما هي */ });
})();
