/* DRAZ — الخصم بقى محسوب على السيرفر ومدموج في بيانات الصفحة نفسها
   (bake_discounts.py + functions/api/_discounts.js). الملف ده مبقى فيه أي
   قاعدة خصم ولا قراءة شبكة، وبنسيبه موجود عشان الصفحات القديمة ما تبوظش. */
window.DrazOffer = window.DrazOffer || {
  active: function () { return false; },
  eff: function (i) { return i && typeof i.ep === 'number' ? i.ep : (i ? i.p : 0); },
  pctOf: function (i) { return (i && i.pc) || 0; },
  decorate: function () {}
};
