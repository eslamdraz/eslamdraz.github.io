/* (٢٥/١٢) تطبيع البحث — ملف واحد بيستخدمه البحث العربي والإنجليزي واختبار البناء،
   عشان المنطق ما يتفرّقش بين نسختين.

   القاعدة: كلمة-كلمة (كل كلمة لازم تطلع في الصف)، وتوحيد الحروف العربية،
   ومرادفات الكلام اللي العميل بيكتبه فعلًا (كوباية/أكواب = كوب). */
(function (root) {
  var SYN = [
    ['كوبايات', 'كوب'], ['كوبايه', 'كوب'], ['كوباية', 'كوب'], ['كوبيات', 'كوب'], ['اكواب', 'كوب'], ['أكواب', 'كوب'],
    ['علب', 'علبه'], ['اطباق', 'طبق'], ['أطباق', 'طبق'],
    ['اغطيه', 'غطاء'], ['أغطية', 'غطاء'], ['اغطية', 'غطاء'],
    ['اكياس', 'كيس'], ['أكياس', 'كيس'],
    ['شاليموه', 'شاليمو'], ['شاليموهات', 'شاليمو'],
    ['cups', 'cup'], ['lids', 'lid'], ['boxes', 'box'], ['bags', 'bag'],
    ['glasses', 'glass'], ['colours', 'colour'], ['colors', 'colour']
  ];

  function norm(s) {
    var t = String(s == null ? '' : s).normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
      .trim();
    if (!t) return '';
    var words = t.split(' ');
    for (var i = 0; i < words.length; i++) {
      for (var j = 0; j < SYN.length; j++) {
        if (words[i] === normSyn(SYN[j][0])) { words[i] = normSyn(SYN[j][1]); break; }
      }
    }
    return words.join(' ');
  }

  /* مرادفات مكتوبة بحروف عادية — بنطبّعها بنفس القواعد من غير ما ندخل في لوب */
  var cache = {};
  function normSyn(w) {
    if (cache[w]) return cache[w];
    var t = String(w).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
    cache[w] = t;
    return t;
  }

  function tokens(q) {
    var t = norm(q);
    return t ? t.split(' ').filter(Boolean) : [];
  }

  function matches(text, q) {
    var toks = tokens(q);
    if (!toks.length) return true;
    var hay = norm(text);
    for (var i = 0; i < toks.length; i++) if (hay.indexOf(toks[i]) === -1) return false;
    return true;
  }

  var api = { norm: norm, tokens: tokens, matches: matches };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.drazSearch = api;
})(typeof window !== 'undefined' ? window : globalThis);
