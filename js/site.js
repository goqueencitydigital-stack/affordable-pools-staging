(function(){
  var dl = window.dataLayer = window.dataLayer || [];
  // First-touch attribution (no PII): landing page, referrer and UTMs
  try {
    var q = new URLSearchParams(location.search), a = JSON.parse(sessionStorage.getItem('ap_attr') || 'null');
    var utm = {}; ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'].forEach(function(k){ if(q.get(k)) utm[k]=q.get(k); });
    if (!a) { a = {landing_page: location.pathname, referrer: document.referrer || '', utm: utm, first_seen: new Date().toISOString()}; }
    else if (Object.keys(utm).length) { a.utm = utm; }
    sessionStorage.setItem('ap_attr', JSON.stringify(a));
  } catch(e) {}
  // Phone click tracking
  document.addEventListener('click', function(e){
    var t = e.target.closest('a[href^="tel:"]');
    if (t) dl.push({event:'phone_click', phone_location: t.getAttribute('data-loc') || 'body', page_path: location.pathname});
  });
  // Mega menu
  var tops = document.querySelectorAll('.nav-top[aria-controls]');
  function closeAll(except){ tops.forEach(function(b){ if(b!==except){ b.setAttribute('aria-expanded','false'); var p=document.getElementById(b.getAttribute('aria-controls')); if(p) p.classList.remove('open'); } }); }
  tops.forEach(function(b){
    var p = document.getElementById(b.getAttribute('aria-controls')), li = b.parentNode, tm;
    b.addEventListener('click', function(){ var o = b.getAttribute('aria-expanded')==='true'; if (o && Date.now() - (b._hov||0) < 600) return; closeAll(b); b.setAttribute('aria-expanded', String(!o)); p.classList.toggle('open', !o); });
    li.addEventListener('mouseenter', function(){ if (matchMedia('(hover:hover)').matches){ clearTimeout(tm); if (b.getAttribute('aria-expanded')!=='true') b._hov=Date.now(); closeAll(b); b.setAttribute('aria-expanded','true'); p.classList.add('open'); }});
    li.addEventListener('mouseleave', function(){ if (matchMedia('(hover:hover)').matches){ tm=setTimeout(function(){ b.setAttribute('aria-expanded','false'); p.classList.remove('open'); },180); }});
  });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape'){ var open=document.querySelector('.nav-top[aria-expanded=true]'); closeAll(); if(open) open.focus(); closeMobile(true); }});
  document.addEventListener('click', function(e){ if(!e.target.closest('.nav')) closeAll(); });
  // Mobile nav
  var mb = document.querySelector('.menu-btn'), mn = document.getElementById('mnav');
  var outsideMenu = document.querySelectorAll('main,.ftr,.mbar,.skip');
  function navState(open) {
    mn.classList.toggle('open', open);
    mb.setAttribute('aria-expanded', String(open));
    mb.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
    document.body.classList.toggle('menu-open', open);
    outsideMenu.forEach(function(el){ el.inert = open; });
    if (!open) mn.querySelectorAll('details[open]').forEach(function(el){ el.open = false; });
  }
  function closeMobile(restore){ if (mn && mn.classList.contains('open')) { navState(false); if (restore) mb.focus(); } }
  if (mb && mn) {
    mb.addEventListener('click', function(){ navState(!mn.classList.contains('open')); });
    mn.addEventListener('click', function(e){ if (e.target.closest('a')) closeMobile(true); });
    matchMedia('(max-width:1200px)').addEventListener('change', function(e){ if (!e.matches) closeMobile(false); });
    window.addEventListener('pageshow', function(){ closeMobile(false); });
  }
  // Mobile bar: hide while the visitor uses a control that can open the on-screen keyboard.
  var bar = document.querySelector('.mbar');
  if (bar) {
    var editor = 'input:not([type=radio],[type=checkbox],[type=range],[type=file],[type=hidden]),textarea,select';
    document.addEventListener('focusin', function(e){ if (e.target.matches(editor)) bar.classList.add('hide'); });
    document.addEventListener('focusout', function(e){ if (e.target.matches(editor)) setTimeout(function(){ if(!document.activeElement || !document.activeElement.matches(editor)) bar.classList.remove('hide'); }, 50); });
  }
  // Keep the whole opening screen above the action bar, without clipping on very short screens.
  var hdr = document.querySelector('.hdr'), opening = document.querySelector('.hero'), mobile = matchMedia('(max-width:860px)');
  function fitOpening(){
    if (!hdr) return;
    document.documentElement.style.setProperty('--hero-chrome', (hdr.offsetHeight + (bar ? bar.offsetHeight : 0)) + 'px');
    if (opening) {
      opening.removeAttribute('data-fit');
      if (mobile.matches && opening.offsetHeight > window.innerHeight - hdr.offsetHeight - (bar ? bar.offsetHeight : 0) + 2) opening.dataset.fit = 'compact';
    }
  }
  fitOpening();
  if (hdr) {
    var updateHeader = function(){ hdr.classList.toggle('scrolled', window.scrollY > 16); };
    updateHeader();
    window.addEventListener('scroll', updateHeader, {passive:true});
  }
  if (document.fonts) document.fonts.ready.then(fitOpening);
  window.addEventListener('resize', fitOpening, {passive:true});
  // Before / after
  document.querySelectorAll('.ba input[type=range]').forEach(function(r){
    var box = r.closest('.ba'); function set(){ box.style.setProperty('--pos', r.value + '%'); } r.addEventListener('input', set); set();
  });
  // Gallery filters + lightbox
  var gal = document.querySelector('[data-gallery]');
  if (gal) {
    var items = [].slice.call(gal.querySelectorAll('[data-cats]')), btns = document.querySelectorAll('.filters button'), live = document.getElementById('gal-status');
    function apply(f){ var n=0; items.forEach(function(it){ var show = f==='all' || it.getAttribute('data-cats').split(' ').indexOf(f) > -1; it.hidden = !show; if(show) n++; });
      btns.forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-f')===f)); }); if(live) live.textContent = n + ' photos shown'; }
    btns.forEach(function(b){ b.addEventListener('click', function(){ apply(b.getAttribute('data-f')); history.replaceState(null,'', b.getAttribute('data-f')==='all' ? location.pathname : '#'+b.getAttribute('data-f')); }); });
    var h = location.hash.slice(1); if (h && document.querySelector('.filters button[data-f="'+h+'"]')) apply(h);
    var lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img'), lbCount = lb.querySelector('.lb-count'), cur = 0, lastFocus;
    function vis(){ return items.filter(function(i){ return !i.hidden; }); }
    function show(i){ var v = vis(); cur = (i + v.length) % v.length; var b = v[cur].querySelector('button'); lbImg.src = b.getAttribute('data-full'); lbImg.alt = b.querySelector('img').alt; lbCount.textContent = (cur+1) + ' of ' + v.length; }
    function open(i){ lastFocus = document.activeElement; show(i); lb.classList.add('open'); document.body.style.overflow='hidden'; lb.querySelector('.lb-close').focus(); }
    function close(){ lb.classList.remove('open'); document.body.style.overflow=''; if(lastFocus) lastFocus.focus(); }
    items.forEach(function(it){ it.querySelector('button').addEventListener('click', function(){ open(vis().indexOf(it)); }); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function(){ show(cur-1); });
    lb.querySelector('.lb-next').addEventListener('click', function(){ show(cur+1); });
    lb.addEventListener('click', function(e){ if(e.target===lb) close(); });
    document.addEventListener('keydown', function(e){ if(!lb.classList.contains('open')) return; if(e.key==='Escape') close(); if(e.key==='ArrowLeft') show(cur-1); if(e.key==='ArrowRight') show(cur+1);
      if(e.key==='Tab'){ var f=lb.querySelectorAll('button'); if(e.shiftKey && document.activeElement===f[0]){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey && document.activeElement===f[f.length-1]){ e.preventDefault(); f[0].focus(); } } });
    var sx=null; lb.addEventListener('touchstart', function(e){ sx=e.touches[0].clientX; }, {passive:true});
    lb.addEventListener('touchend', function(e){ if(sx===null) return; var dx=e.changedTouches[0].clientX-sx; if(Math.abs(dx)>50) show(cur + (dx<0?1:-1)); sx=null; });
  }
})();
// blog topic filter
(function(){var g=document.querySelector('.chips');if(!g)return;var cards=document.querySelectorAll('.bgrid .bcard[data-cat]');
g.addEventListener('click',function(e){var b=e.target.closest('.chip');if(!b)return;var c=b.dataset.cat;
g.querySelectorAll('.chip').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
cards.forEach(function(k){k.hidden=!(c==='All'||k.dataset.cat===c)})});})();
