(function(){
  var q=document.getElementById('print-q'); if(!q) return;
  var groups=[].slice.call(document.querySelectorAll('.print-group'));
  var rows=[].slice.call(document.querySelectorAll('.print-group tr[data-code]'));
  var out=document.querySelector('[data-print-count]');
  /* (٢٥/١٢) التطبيع والمرادفات من ملف مشترك raw/js/search-norm.js — نفس المنطق
     في العربي والإنجليزي وفي اختبار البناء. */
  var NORM = (window.drazSearch && window.drazSearch.norm) ? window.drazSearch.norm
    : function(s){return String(s||'').normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase();};
  function norm(s){return NORM(s);}
  var data=rows.map(function(tr){return {tr:tr,t:norm(tr.textContent)};});
  var counts=groups.map(function(g){
    var el=g.querySelector('.print-count');
    return {el:el, orig:el?el.textContent:''};
  });
  function label(n){
    if(!n) return 'مفيش صنف مطابق — جرّب كلمة تانية';
    if(n===1) return 'صنف واحد مطابق';
    if(n===2) return 'صنفين مطابقين';
    if(n<=10) return n+' أصناف مطابقة';
    return n+' صنف مطابق';
  }
  function run(){
    var toks=norm(q.value).split(/\s+/).filter(Boolean), n=0;
    data.forEach(function(d){
      var hit=!toks.length||toks.every(function(t){return d.t.indexOf(t)>-1;});
      d.tr.hidden=!hit; if(hit) n++;
    });
    groups.forEach(function(g,i){
      var vis=[].slice.call(g.querySelectorAll('tr[data-code]')).filter(function(tr){return !tr.hidden;});
      g.hidden=!vis.length;
      var c=counts[i];
      if(c.el) c.el.textContent = toks.length ? (vis.length + ' من ' + data.filter(function(d){return g.contains(d.tr);}).length) : c.orig;
    });
    if(out) out.textContent=toks.length?label(n):'';
  }
  q.addEventListener('input',run); q.addEventListener('search',run);
})();
