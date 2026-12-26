/* Kids Hub preview tools (Dec 2026): parent skip on the 5-minute sit, and Back/Forward review of answered questions.
   Read-only with respect to progress: never writes storage, never marks the sit or meditation done, never syncs. */
(function(){
  'use strict';
  var path = location.pathname;
  var MEM = /\/memory\/(index\.html)?$/.test(path);
  if(!MEM && !/\/(daily|english)\/(index\.html)?$/.test(path)) return;

  /* ---------- 1. Parent skip on the body-scan gate (and on the meditation cards) ---------- */
  function skipNow(){
    try{ window.__KH_PARENT_SKIP = true; }catch(e){}
    try{ if(window.DAILY && typeof window.DAILY.home === 'function') window.DAILY.home(); }catch(e){}
    try{
      /* if the meditation cards are showing, move past them to the lesson home without recording anything */
      var m = document.getElementById('medCard');
      if(m && !m.classList.contains('hidden') && window.DAILY && typeof window.DAILY.home === 'function'){
        m.classList.add('hidden');
        window.DAILY.home();
      }
    }catch(e){}
  }
  function addSkip(container, where){
    if(!container || container.querySelector('.kh-parent-skip')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'kh-parent-skip'; b.id = where === 'gate' ? 'parentSkipSit' : 'parentSkipMed';
    b.textContent = 'Parent: skip the 5-minute sit';
    b.addEventListener('click', function(e){ e.preventDefault(); skipNow(); });
    container.appendChild(b);
  }
  function scan(){
    var gate = document.getElementById('bodyScanGate');
    if(gate && !gate.classList.contains('hidden')) addSkip(document.getElementById('bodyScanCard'), 'gate');
    var med = document.getElementById('medCard');
    if(med && !med.classList.contains('hidden') && !window.__KH_PARENT_SKIP) addSkip(med.querySelector('.card') || med, 'med');
  }

  /* ---------- 2. Back / Forward review ---------- */
  var hist = [];       /* answered questions, in order: {html, label} */
  var view = -1;       /* -1 = live current question; otherwise index into hist */
  var liveHTML = null; /* snapshot of the live card while reviewing (display only) */
  var nav = null;

  function playVisible(){ var p = document.getElementById('play'); return p && !p.classList.contains('hidden'); }
  function card(){ var p = document.getElementById('play'); if(!p) return null; return MEM ? document.getElementById('pbody') : p.querySelector('.card'); }
  function fbEl(){ if(MEM){ var f = document.getElementById('fbBox'); return (f && f.innerHTML.trim()) ? f : null; } return document.getElementById('feedback'); }
  function promptEl(){ return MEM ? (card() && card().querySelector('.q')) : document.getElementById('prompt'); }

  function ensureNav(){
    var play = document.getElementById('play'); if(!play) return null;
    if(nav && nav.parentNode) return nav;
    nav = document.createElement('div'); nav.className = 'kh-qn'; nav.id = 'khQNav';
    nav.innerHTML = '<button type="button" class="kh-qn-btn" id="khBack" aria-label="Back to the previous question">‹ Back</button>' +
                    '<span class="kh-qn-lbl" id="khQnLbl" aria-live="polite"></span>' +
                    '<button type="button" class="kh-qn-btn" id="khFwd" aria-label="Forward">Forward ›</button>';
    /* one compact row directly above the question card (Pause stays on its own line above) */
    var c0 = card();
    var anchor = MEM ? document.getElementById('pcard') : c0;
    if(anchor && anchor.parentNode) anchor.parentNode.insertBefore(nav, anchor); else play.insertBefore(nav, play.firstChild);
    nav.querySelector('#khBack').addEventListener('click', function(){ go(-1); });
    nav.querySelector('#khFwd').addEventListener('click', function(){ go(+1); });
    return nav;
  }
  function updateNav(){
    var n = ensureNav(); if(!n) return;
    var show = playVisible() && hist.length > 0;
    n.hidden = !show;
    var back = n.querySelector('#khBack'), fwd = n.querySelector('#khFwd'), lbl = n.querySelector('#khQnLbl');
    var pos = view < 0 ? hist.length : view; /* index of what's shown; hist.length = live */
    back.disabled = !(hist.length && pos > 0);
    fwd.disabled = view < 0;
    lbl.textContent = view < 0 ? '' : 'Looking back · ' + (view + 1) + ' of ' + hist.length;
    n.classList.toggle('kh-reviewing', view >= 0);
  }
  function cloneClean(el){
    var c = el.cloneNode(true);
    /* strip ids so the live page's lookups never hit the review copy */
    if(c.id) c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach(function(x){ x.removeAttribute('id'); });
    c.querySelectorAll('button,input,textarea,select').forEach(function(x){ x.disabled = true; });
    return c;
  }
  var reviewBox = null;
  function showReview(i){
    var c = card(); if(!c) return;
    if(!reviewBox){ reviewBox = document.createElement('div'); reviewBox.id = 'khReview'; reviewBox.className = 'kh-review'; c.parentNode.insertBefore(reviewBox, c.nextSibling); }
    reviewBox.innerHTML = '';
    var copy = document.createElement('div'); copy.className = 'card'; copy.innerHTML = hist[i].html;
    copy.querySelectorAll('[id]').forEach(function(x){ x.removeAttribute('id'); });
    copy.querySelectorAll('button,input,textarea,select').forEach(function(x){ x.disabled = true; });
    copy.querySelectorAll('button').forEach(function(x){ if(/next|results|fix/i.test(x.textContent) && !x.classList.contains('say')) x.classList.add('kh-hide-in-review'); });
    reviewBox.appendChild(copy);
    c.classList.add('kh-live-hidden');
    view = i; updateNav();
    try{ window.scrollTo(0, 0); }catch(e){}
  }
  function showLive(){
    var c = card();
    if(reviewBox){ reviewBox.remove(); reviewBox = null; }
    if(c) c.classList.remove('kh-live-hidden');
    view = -1; updateNav();
    try{ if(typeof window.mabFitAll==='function') requestAnimationFrame(function(){ try{ window.mabFitAll(); }catch(e){} }); else window.dispatchEvent(new Event('resize')); }catch(e){}
  }
  function go(dir){
    if(!hist.length) return;
    var pos = view < 0 ? hist.length : view;
    var next = pos + dir;
    if(next < 0) return;
    if(next >= hist.length){ showLive(); return; }
    showReview(next);
  }
  function recordAnswered(){
    var fb = fbEl(); var c = card();
    if(!fb || !c || fb.classList.contains('hidden') || !fb.innerHTML.trim()) return;
    if(view >= 0) return; /* never record while reviewing */
    var snap = c.cloneNode(true);
    var live = c.querySelectorAll('input,textarea,select'), cp = snap.querySelectorAll('input,textarea,select');
    for(var k=0;k<live.length;k++){ if(live[k].tagName==='TEXTAREA') cp[k].textContent = live[k].value; else if(live[k].tagName==='SELECT'){ for(var o=0;o<live[k].options.length;o++) cp[k].options[o].selected = live[k].options[o].selected; } else { cp[k].setAttribute('value', live[k].value); if(live[k].type==='checkbox'||live[k].type==='radio'){ if(live[k].checked) cp[k].setAttribute('checked',''); else cp[k].removeAttribute('checked'); } } }
    try{
      var qq = (!MEM && window.DAILY) ? window.DAILY.q : null;
      if(qq && qq.f){
        snap.querySelectorAll('.ebox').forEach(function(b){
          var fid = b.getAttribute('data-field');
          if(fid && qq.f[fid] != null && String(qq.f[fid]).trim() && !b.textContent.replace(/\u00a0/g,'').trim()) b.textContent = String(qq.f[fid]);
        });
      }
    }catch(e){}
    var html = snap.innerHTML;
    var pr = promptEl(); pr = pr ? pr.innerHTML : '';
    if(hist.length && hist[hist.length-1].fb === fb.innerHTML && hist[hist.length-1].prompt === pr) return;
    hist.push({html: html, fb: fb.innerHTML, prompt: pr});
    updateNav();
  }
  function resetIfNewRun(){
    if(!playVisible() && hist.length){ hist = []; showLive(); }
  }

  function start(){
    scan(); ensureNav(); updateNav();
    if(typeof MutationObserver !== 'undefined'){
      var pending = false;
      new MutationObserver(function(){
        if(pending) return; pending = true;
        setTimeout(function(){ pending = false; try{ scan(); recordAnswered(); resetIfNewRun(); updateNav(); }catch(e){} }, 30);
      }).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
