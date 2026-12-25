(function(){
  var KEY='draz_cart_v2';
  var $=function(s){return document.querySelector(s);};
  function read(){ try{ var o=JSON.parse(localStorage.getItem(KEY)||'null'); if(Array.isArray(o)) return o; if(o&&Array.isArray(o.items)) return o.items; }catch(e){} return []; }
  function save(items){ try{ localStorage.setItem(KEY, JSON.stringify({t:Date.now(), items:items})); }catch(e){} }
  function money(n){ return Number(n||0).toLocaleString('en-US'); }
  function lines(){ return read().map(function(it){ return {s:it.s, v:(it.v!=null?it.v:it.vi)||0, u:(it.u!=null?it.u:it.ui)||0, q:Number(it.q)||0, p:Number(it.p)||0, n:it.n||it.vn||'', un:it.un||it.u||''}; }); }
  function total(){ return lines().reduce(function(a,l){ return a + l.p*l.q; },0); }
  var T0=0;
  ['pointerdown','keydown','focusin','input'].forEach(function(ev){ document.addEventListener(ev,function(){ if(!T0) T0=Date.now(); },{once:true,capture:true}); });
  function orderNo(){
    try{
      var k='draz_order_no', n=sessionStorage.getItem(k);
      if(!n){ var d=new Date(), ymd=String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
        var abc='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r='';
        for(var i=0;i<4;i++) r+=abc[Math.floor(Math.random()*abc.length)];
        n='DRZ-'+ymd+'-'+r; sessionStorage.setItem(k,n); }
      return n;
    }catch(e){ return 'DRZ-000000-0000'; }
  }
  function attempt(){
    var ls=lines(), sig=($('#f-phone').value||'')+'|'+total()+'|'+ls.map(function(l){return [l.s,l.v,l.u,l.q].join(':');}).join(',');
    try{ var raw=sessionStorage.getItem('draz:attempt'), cur=raw?JSON.parse(raw):null;
      if(cur&&cur.sig===sig&&cur.idem&&cur.order) return cur; }catch(e){}
    var idem=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('idem-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12));
    var fresh={sig:sig,idem:idem,order:orderNo()};
    try{ sessionStorage.setItem('draz:attempt',JSON.stringify(fresh)); }catch(e){}
    return fresh;
  }
  function render(){
    var ls=lines(), main=$('#en-order-main'), empty=$('#en-order-empty');
    if(!ls.length){ if(empty) empty.hidden=false; if(main) main.hidden=true; return; }
    if(empty) empty.hidden=true; if(main) main.hidden=false;
    var box=$('#en-order-lines'); box.innerHTML='';
    ls.forEach(function(l){
      var d=document.createElement('div'); d.className='cpline';
      d.innerHTML='<div class="cpline-body"><b class="cpline-name"></b><small class="cpline-meta"></small></div>'+
                  '<div class="cpline-total"></div>';
      d.querySelector('.cpline-name').textContent=l.n||l.s;
      d.querySelector('.cpline-meta').textContent=l.q+' × '+money(l.p)+' EGP / '+(l.un||'unit');
      d.querySelector('.cpline-total').textContent=money(l.p*l.q)+' EGP';
      box.appendChild(d);
    });
    $('#en-order-count').textContent=String(ls.length);
    $('#en-order-total').textContent=money(total());
  }
  function err(msg){
    var box=$('#order-error'); if(box){ box.hidden=false; $('#order-error-msg').textContent=msg; }
    var wa=$('#order-error-wa'); if(wa) wa.href=waLink();
  }
  function waLink(){
    var t='Hello, I want to order from DRAZ FOR TRADE:\n'+lines().map(function(l){return '- '+(l.n||l.s)+' × '+l.q+' ('+(l.un||'')+')';}).join('\n')+'\nTotal: '+money(total())+' EGP';
    return 'https://wa.me/201044880824?text='+encodeURIComponent(t);
  }
  function progress(txt){ var p=$('#order-progress'); if(!p) return; if(!txt){p.hidden=true;return;} p.hidden=false; $('#order-progress-text').textContent=txt; }
  function tsToken(){ try{ return (window.turnstile&&window.turnstile.getResponse)?(window.turnstile.getResponse()||''):''; }catch(e){ return ''; } }
  async function send(){
    var ls=lines();
    if(!ls.length){ err('Your cart is empty.'); return; }
    var btn=$('#order-send'); btn.disabled=true; btn.textContent='Sending…'; progress('Sending your order…');
    var at=attempt();
    var payload={order:at.order,name:($('#f-name').value||'').trim(),phone:($('#f-phone').value||'').trim(),
      phone2:($('#f-phone2').value||'').trim(),gov:$('#f-gov').value,area:($('#f-area').value||'').trim(),
      notes:($('#f-notes').value||'').trim(),items:ls.map(function(l){return {s:l.s,v:l.v,u:l.u,q:l.q};}),
      hp:'',email:'',place:'',when:'',logoKey:'',logoName:'',
      shown_total:total(),code:'',ts:tsToken(),t0:T0,idem:at.idem,
      sid:(window.drazCartSid||'')};
    var res=null;
    try{
      res=await fetch('/api/order',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
      var body=await res.json().catch(function(){return null;});
      if(!(res.status===200&&body&&body.ok===true)){
        btn.disabled=false; btn.textContent='Send order'; progress(null);
        err((body&&body.error)||'We could not record the order. Try again, or send it on WhatsApp.');
        return;
      }
      var no=body.order||at.order;
      try{ sessionStorage.setItem('draz_order_no',no); sessionStorage.removeItem('draz:attempt'); }catch(e){}
      save([]);
      $('#order-done').hidden=false;
      $('#done-no').textContent=no;
      $('#done-total').textContent=money(body.total!=null?body.total:total());
      var dl=$('#done-lines'); dl.innerHTML='';
      (body.items||ls).forEach(function(it){
        var d=document.createElement('div'); d.className='cpline';
        var nm=it.n||it.name||it.s, q=it.q, p=it.p;
        d.innerHTML='<div class="cpline-body"><b class="cpline-name"></b><small class="cpline-meta"></small></div><div class="cpline-total"></div>';
        d.querySelector('.cpline-name').textContent=nm;
        d.querySelector('.cpline-meta').textContent=q+' × '+money(p)+' EGP';
        d.querySelector('.cpline-total').textContent=money((Number(p)||0)*(Number(q)||0))+' EGP';
        dl.appendChild(d);
      });
      $('#en-order-main').hidden=true;
      progress(null);
      try{ window.scrollTo(0,0); }catch(e){}
    }catch(e){
      btn.disabled=false; btn.textContent='Send order'; progress(null);
      err('The connection dropped. Try again, or send it on WhatsApp.');
    }
  }
  document.addEventListener('DOMContentLoaded',function(){
    render();
    var b=$('#order-send'); if(b) b.addEventListener('click',send);
    var wa=$('#order-error-wa'); if(wa) wa.href=waLink();
  });
})();