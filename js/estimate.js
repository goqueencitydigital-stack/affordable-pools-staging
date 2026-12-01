(function(){
  var form = document.getElementById('estimate'); if (!form) return;
  var cfg = window.AP_FORM || {}, dl = window.dataLayer = window.dataLayer || [];
  var KEY = 'ap_estimate_v1', steps = [].slice.call(form.querySelectorAll('.step')), prog = form.querySelectorAll('.est-progress li');
  var alertBox = form.querySelector('.form-alert'), submitBtn = form.querySelector('[type=submit]'), started = false, sending = false, cur = 0;
  var q = new URLSearchParams(location.search);
  var PLAN = {residential:'Residential pool renovation', construction:'New pool construction', commercial:'Commercial pool project', unsure:"I'm not sure yet"};
  function $(n){ return form.elements[n]; }
  function save(){ try { var d = {}; [].forEach.call(form.elements, function(el){ if(!el.name || el.type==='file' || el.name==='ap_note') return; if(el.type==='radio'){ if(el.checked) d[el.name]=el.value; } else d[el.name]=el.value; }); d._step = cur; sessionStorage.setItem(KEY, JSON.stringify(d)); } catch(e){} }
  function restore(){ try { var d = JSON.parse(sessionStorage.getItem(KEY)||'null'); if(!d) return null; Object.keys(d).forEach(function(k){ if(k[0]==='_') return; var el=form.elements[k]; if(!el) return; if(el.length && el[0] && el[0].type==='radio'){ [].forEach.call(el,function(r){ r.checked = r.value===d[k]; }); } else el.value = d[k]; }); return d; } catch(e){ return null; } }
  // Context from the source page (query params win over saved values so a new entry point is respected)
  var saved = restore();
  var svc = q.get('service'), proj = q.get('project'), src = q.get('source'), plan = q.get('plan'), fac = q.get('facility');
  if (svc) $('service').value = svc; if (proj) $('project_ref').value = proj; if (src) $('source_page').value = src;
  if (plan && PLAN[plan]) [].forEach.call($('plan'), function(r){ r.checked = r.value===plan; });
  if (fac && $('facility_type')) $('facility_type').value = fac;
  if (![].some.call($('plan'), function(r){ return r.checked; })) [].forEach.call($('plan'), function(r){ r.checked = r.value==='unsure'; });
  var ctx = form.querySelector('.ctx');
  function showCtx(){ var parts=[]; if($('service').value) parts.push('<strong>Service:</strong> '+esc($('service').value)); if($('project_ref').value) parts.push('<strong>Similar to:</strong> '+esc($('project_title').value || $('project_ref').value));
    if (proj && cfg.projects && cfg.projects[proj]) $('project_title').value = cfg.projects[proj];
    ctx.innerHTML = parts.join(' &nbsp;·&nbsp; '); ctx.hidden = !parts.length; }
  if (proj && cfg.projects && cfg.projects[proj]) $('project_title').value = cfg.projects[proj];
  showCtx();
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function planVal(){ var v='unsure'; [].forEach.call($('plan'), function(r){ if(r.checked) v=r.value; }); return v; }
  function syncPlan(){ var p = planVal(); form.querySelectorAll('[data-for]').forEach(function(el){ var show = el.getAttribute('data-for').split(' ').indexOf(p) > -1; el.hidden = !show; el.querySelectorAll('input,select,textarea').forEach(function(i){ i.disabled = !show; }); }); }
  form.addEventListener('change', function(e){ if(e.target.name==='plan') syncPlan(); save(); });
  form.addEventListener('input', function(e){ if(!started){ started = true; dl.push({event:'form_start', form_id:'estimate', plan: planVal(), page_path: location.pathname}); } var f=e.target.closest('.field'); if(f && f.classList.contains('bad')) validateField(e.target); save(); });
  syncPlan();
  // Validation
  var rules = {
    zip: function(v){ return /^\d{5}$/.test(v.trim()) || 'Enter your 5-digit ZIP code.'; },
    description: function(v){ return v.trim().length >= 10 || 'Tell us a little about the project (a sentence or two is fine).'; },
    name: function(v){ return v.trim().length >= 2 || 'Enter your name.'; },
    phone: function(v){ return v.replace(/\D/g,'').length >= 10 || 'Enter a phone number with area code.'; },
    email: function(v){ return !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Check the email address, or leave it blank.'; },
    facility_type: function(v){ return !!v || 'Choose the type of facility.'; }
  };
  function validateField(el){ var r = rules[el.name]; if(!r || el.disabled) return true; var res = r(el.value), ok = res===true, f = el.closest('.field');
    el.setAttribute('aria-invalid', String(!ok)); if(f){ f.classList.toggle('bad', !ok); var m=f.querySelector('.err'); if(m) m.textContent = ok ? '' : res; } return ok; }
  function validateStep(i){ var bad = null; steps[i].querySelectorAll('input,select,textarea').forEach(function(el){ if(!validateField(el) && !bad) bad = el; }); if(bad){ bad.focus(); return false; } return true; }
  form.querySelectorAll('input,select,textarea').forEach(function(el){ el.addEventListener('blur', function(){ if(el.value) validateField(el); }); });
  function go(i, push){ cur = Math.max(0, Math.min(i, steps.length-1)); steps.forEach(function(s,k){ s.hidden = k!==cur; }); prog.forEach(function(p,k){ p.classList.toggle('on', k<=cur); if(k===cur) p.setAttribute('aria-current','step'); else p.removeAttribute('aria-current'); });
    var lg = steps[cur].querySelector('legend'); if (lg){ lg.setAttribute('tabindex','-1'); if(push!==null) lg.focus({preventScroll:true}); }
    if (push) history.pushState({apStep:cur}, '', '#step-'+(cur+1)); save();
    var top = form.getBoundingClientRect().top + scrollY - 100; if (push!==null && scrollY > top) scrollTo({top: top, behavior: 'smooth'}); }
  form.querySelectorAll('[data-next]').forEach(function(b){ b.addEventListener('click', function(){ if(validateStep(cur)) go(cur+1, true); }); });
  form.querySelectorAll('[data-back]').forEach(function(b){ b.addEventListener('click', function(){ history.back(); }); });
  addEventListener('popstate', function(e){ var s = (e.state && typeof e.state.apStep==='number') ? e.state.apStep : 0; go(s, false); });
  history.replaceState({apStep:0}, '', location.pathname + location.search);
  go(0, null);
  // Photos: resize in the browser so uploads stay small
  var files = [], fileInput = $('photos'), fileList = form.querySelector('.files-list');
  function resize(file){ return new Promise(function(res){ var img = new Image(), url = URL.createObjectURL(file); img.onload = function(){ var m = 1600, s = Math.min(1, m/Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width*s); c.height = Math.round(img.height*s); c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); res({name: file.name.replace(/\.[^.]+$/,'')+'.jpg', type:'image/jpeg', data: c.toDataURL('image/jpeg', .82).split(',')[1]}); }; img.onerror = function(){ URL.revokeObjectURL(url); res(null); }; img.src = url; }); }
  if (fileInput) fileInput.addEventListener('change', function(){ var list = [].slice.call(fileInput.files).filter(function(f){ return /^image\//.test(f.type); }).slice(0,5);
    fileList.textContent = 'Preparing ' + list.length + ' photo(s)…';
    Promise.all(list.map(resize)).then(function(r){ files = r.filter(Boolean); fileList.textContent = files.length ? files.length + ' photo(s) ready: ' + files.map(function(f){return f.name;}).join(', ') : ''; if (fileInput.files.length > 5) fileList.textContent += ' (first 5 kept)'; }); });
  function showAlert(type, html){ alertBox.className = 'form-alert show ' + type; alertBox.innerHTML = html; alertBox.setAttribute('tabindex','-1'); alertBox.focus(); }
  var idem = (crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  var t0 = Date.now();
  form.addEventListener('submit', function(e){
    e.preventDefault(); if (sending) return;
    for (var i=0;i<steps.length;i++){ if(!validateStep(i)){ go(i, true); return; } }
    var attr = {}; try { attr = JSON.parse(sessionStorage.getItem('ap_attr')||'{}'); } catch(x){}
    var p = planVal();
    var payload = { env: cfg.env || 'production', idempotency_key: idem, plan: p, plan_label: PLAN[p], service: $('service').value, project_ref: $('project_ref').value, project_title: $('project_title').value,
      source_page: $('source_page').value || document.referrer, form_page: location.pathname, landing_page: attr.landing_page || '', referrer: attr.referrer || '', utm: attr.utm || {},
      zip: $('zip').value.trim(), description: $('description').value.trim(), timing: $('timing').value,
      facility_type: p==='commercial' ? $('facility_type').value : '', closure_window: p==='commercial' ? $('closure_window').value.trim() : '', facility_name: p==='commercial' ? $('facility_name').value.trim() : '',
      name: $('name').value.trim(), phone: $('phone').value.trim(), email: $('email').value.trim(), contact_pref: $('contact_pref').value,
      ap_note: $('ap_note').value, elapsed_ms: Date.now() - t0, photos: files, submitted_at: new Date().toISOString() };
    if (!cfg.endpoint) { showAlert('info', 'This is a review preview. Form delivery is turned off here, so nothing was sent. On the live site this request goes straight to the Affordable Pools office.'); return; }
    sending = true; submitBtn.disabled = true; var label = submitBtn.textContent; submitBtn.textContent = 'Sending…'; alertBox.className = 'form-alert';
    var wait = Math.max(0, 4000 - (Date.now() - t0));
    setTimeout(function(){ send(payload, label, p); }, wait);
  });
  function send(payload, label, p){
    var ctl = ('AbortController' in window) ? new AbortController() : null, to = setTimeout(function(){ if(ctl) ctl.abort(); }, 45000);
    fetch(cfg.endpoint, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload), redirect:'follow', signal: ctl ? ctl.signal : undefined})
      .then(function(r){ return r.text().then(function(t){ var j; try { j = JSON.parse(t); } catch(x){ j = null; } if(!r.ok || !j || !j.ok) throw new Error((j && j.error) || 'bad response'); return j; }); })
      .then(function(j){ clearTimeout(to); dl.push({event:'form_submit_confirmed', form_id:'estimate', plan: p, service: payload.service || '', project_ref: payload.project_ref || ''});
        try { sessionStorage.removeItem(KEY); sessionStorage.setItem('ap_done', JSON.stringify({plan:p, ref: j.ref || ''})); } catch(x){}
        location.href = cfg.thanks + (j.ref ? '?ref=' + encodeURIComponent(j.ref) : ''); })
      .catch(function(){ clearTimeout(to); sending = false; submitBtn.disabled = false; submitBtn.textContent = label;
        showAlert('error', 'Your request did not go through, and nothing was lost: your answers are still here. Please try again, or call <a href="tel:'+cfg.tel+'" data-loc="form-error">'+cfg.phone+'</a> and we will take it by phone.'); });
  }
})();
