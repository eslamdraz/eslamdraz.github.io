
(function(){
  var KEY='draz_cart_v2', MAXQ=999;
  function read(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||'null'); if(Array.isArray(o)) return o; if(o&&Array.isArray(o.items)) return o.items; }catch(e){} return []; }
  function save(items){ try{ localStorage.setItem(KEY, JSON.stringify({t:Date.now(), items:items})); }catch(e){} }
  function money(n){ return Number(n||0).toLocaleString('en-US'); }
  function render(){
    var items=read(), box=document.getElementById('en-cart-lines'), tot=0, q=0;
    if(!box) return;
    box.innerHTML='';
    if(!items.length){ document.getElementById('en-cart-empty').hidden=false; document.getElementById('en-cart-main').hidden=true; return; }
    document.getElementById('en-cart-empty').hidden=true; document.getElementById('en-cart-main').hidden=false;
    items.forEach(function(it,idx){
      var line=(Number(it.p)||0)*(Number(it.q)||0); tot+=line; q+=(Number(it.q)||0);
      var row=document.createElement('div'); row.className='cpline';
      row.innerHTML='<div class="cpline-body"><b class="cpline-name"></b>'+
        '<small class="cpline-meta"></small>'+
        '<div class="cpline-pill"><div class="line-qty">'+
        '<button type="button" data-a="1">+</button><span>'+it.q+'</span><button type="button" data-a="-1">\u2212</button></div>'+
        '<span class="cpline-total">'+money(line)+' EGP</span></div>'+
        '<button type="button" class="text-button" data-del="1">Remove</button></div>';
      row.querySelector('.cpline-name').textContent=it.n||it.s;
      row.querySelector('.cpline-meta').textContent=(it.un||'')+' \u00b7 '+money(it.p)+' EGP / '+(it.un||'unit');
      row.querySelector('[data-a="1"]').onclick=function(){ it.q=Math.min(MAXQ,(Number(it.q)||1)+1); save(items); render(); };
      row.querySelector('[data-a="-1"]').onclick=function(){ it.q=Math.max(1,(Number(it.q)||1)-1); save(items); render(); };
      row.querySelector('[data-del]').onclick=function(){ items.splice(idx,1); save(items); render(); };
      box.appendChild(row);
    });
    document.getElementById('en-cart-total').textContent=money(tot)+' EGP';
    document.getElementById('en-cart-units').textContent=q;
    document.getElementById('en-cart-count').textContent=items.length;
    var wa='https://wa.me/201044880824?text='+encodeURIComponent(
      'Hello DRAZ FOR TRADE, I would like to order:\n'+items.map(function(it,i){
        return (i+1)+') '+(it.n||it.s)+' \u2014 '+it.q+' \u00d7 '+(it.un||'unit')+' \u2014 '+money((Number(it.p)||0)*it.q)+' EGP';
      }).join('\n')+'\nTotal: '+money(tot)+' EGP');
    var w=document.getElementById('en-cart-wa'); if(w) w.href=wa;
  }
  document.addEventListener('click', function(e){
    var b=e.target.closest('[data-en-add]'); if(!b) return;
    e.preventDefault();
    var it; try{ it=JSON.parse(b.getAttribute('data-en-add')); }catch(err){ return; }
    var items=read(), k=it.s+'|'+it.vi+'|'+it.ui;
    var f=null; items.forEach(function(x){ if((x.s+'|'+(x.vi||x.v||0)+'|'+(x.ui||x.u||0))===k) f=x; });
    if(f){ f.q=(Number(f.q)||1)+1; if(it.p!=null) f.p=it.p; } else { it.q=1; items.push(it); }
    save(items);
    if(document.getElementById('en-cart-lines')) render();
    b.textContent='Added'; setTimeout(function(){ b.textContent='Add to cart'; },1200);
  });
  document.addEventListener('DOMContentLoaded', function(){
    render();
    var clr=document.getElementById('en-cart-clear');
    if(clr) clr.onclick=function(){ if(clr.dataset.armed==='1'){ save([]); clr.dataset.armed=''; clr.textContent='Clear cart'; render(); }
      else { clr.dataset.armed='1'; clr.textContent='Press again to clear'; setTimeout(function(){ if(clr.dataset.armed!=='1') return; clr.dataset.armed=''; clr.textContent='Clear cart'; },5000); } };
  });
})();
