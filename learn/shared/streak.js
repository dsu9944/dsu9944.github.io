/* Kids Hub in-lesson streak (preview draft, 26 Dec 2026): encourages consecutive correct answers in the
   daily maths and English lessons. Display only: reads the lesson's own streak (window.DAILY.RUN.streak) after each
   answer and draws a combo badge in the feedback panel. Never changes grading, the queue, the fix-up rule, storage or sync.
   No listeners on answer controls; decorations use pointer-events:none. */
(function(){
  'use strict';
  if(!/\/(daily|english)\/(index\.html)?$/.test(location.pathname)) return;
  if(!/\/(ethan|alexia)\/(daily|english)\//.test(location.pathname)) return;

  var streak = 0;      /* consecutive correct first-try answers in this lesson */
  var lastRun = null;  /* detect a new lesson run */
  var seenFb = null;   /* feedback content already handled */

  function level(n){
    if(n >= 10) return {cls:'l10', word:'Unstoppable!'};
    if(n >= 7)  return {cls:'l7',  word:'Amazing!'};
    if(n >= 5)  return {cls:'l5',  word:'Smashing it!'};
    if(n >= 3)  return {cls:'l3',  word:'On a roll!'};
    if(n === 2) return {cls:'l2',  word:'Nice!'};
    return {cls:'l1', word:'Great!'};
  }
  /* small drawn badge: a ring with the count, plus a flame that grows and gains a glow/rays as the streak builds */
  function badgeSVG(n, lv){
    var flame = '';
    if(n >= 3){
      var sc = n >= 10 ? 1.25 : n >= 7 ? 1.12 : n >= 5 ? 1.0 : 0.82;
      flame = '<g class="ks-flame" transform="translate(30 ' + (n >= 5 ? 3 : 5) + ') scale(' + sc + ')">' +
        '<path d="M0 14 C-9 8 -7 -1 -2 -6 C-2 -1 1 -2 2 -9 C8 -4 10 3 6 9 C5 12 3 14 0 14 Z" fill="url(#ksF)"/>' +
        '<path d="M0 12 C-4 9 -3 4 0 1 C0 4 2 4 2 1 C5 4 5 8 3 11 C2 12 1 12 0 12 Z" fill="#fff3c4" opacity=".95"/></g>';
    }
    var rays = '';
    if(n >= 5){
      rays = '<g class="ks-rays">';
      var cnt = n >= 10 ? 12 : 8;
      for(var i=0;i<cnt;i++){
        var a = (Math.PI*2*i)/cnt, r1 = 27, r2 = n >= 10 ? 33 : 31;
        rays += '<line x1="' + (30 + Math.cos(a)*r1).toFixed(1) + '" y1="' + (36 + Math.sin(a)*r1).toFixed(1) +
                '" x2="' + (30 + Math.cos(a)*r2).toFixed(1) + '" y2="' + (36 + Math.sin(a)*r2).toFixed(1) + '"/>';
      }
      rays += '</g>';
    }
    var sparkle = n >= 10 ? '<g class="ks-sp"><path d="M8 12 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z"/><path d="M52 50 l1.3 3.2 3.2 1.3 -3.2 1.3 -1.3 3.2 -1.3 -3.2 -3.2 -1.3 3.2 -1.3z"/></g>' : '';
    return '<svg class="ks-badge" viewBox="0 0 60 66" width="60" height="66" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="ksR" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b7cf6"/><stop offset="1" stop-color="#4f46e5"/></linearGradient>' +
      '<linearGradient id="ksF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#f97316"/></linearGradient>' +
      '<linearGradient id="ksG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs>' +
      rays +
      '<circle cx="30" cy="36" r="22" fill="#fff" stroke="' + (n >= 10 ? 'url(#ksG)' : 'url(#ksR)') + '" stroke-width="' + (n >= 5 ? 3.5 : 3) + '"/>' +
      '<text class="ks-num" x="30" y="' + (n >= 3 ? 45 : 44) + '" text-anchor="middle">' + n + '</text>' +
      flame + sparkle + '</svg>';
  }
  function dots(n){
    var goal = n < 3 ? 3 : n < 5 ? 5 : n < 10 ? 10 : 10;
    var h = '<span class="ks-dots" aria-hidden="true">';
    for(var i=1;i<=goal;i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return h + '</span>';
  }

  function handle(){
    var fb = document.getElementById('feedback');
    if(!fb || fb.classList.contains('hidden') || !fb.innerHTML.trim()) return;
    var D = window.DAILY; if(!D || !D.RUN || !D.q) return;
    if(D.RUN !== lastRun){ lastRun = D.RUN; streak = 0; }
    var key = fb.className + '|' + fb.innerHTML;
    if(key === seenFb) return;
    if(fb.querySelector('.ks-streak, .ks-ended')) { seenFb = key; return; }
    var redo = !!D.q.redo;
    var ok = fb.classList.contains('good');
    var node = null;
    if(!redo){
      if(ok){
        streak++;
        var lv = level(streak);
        /* the old plain "🔥 N in a row!" line is replaced by the new badge */
        Array.prototype.forEach.call(fb.children, function(c){ if(c.tagName === 'DIV' && /^\s*🔥\s*\d+ in a row!\s*$/.test(c.textContent)) c.parentNode.removeChild(c); });
        node = document.createElement('div');
        node.className = 'ks-streak ' + lv.cls; node.setAttribute('role', 'status');
        node.innerHTML = badgeSVG(streak, lv) + '<span class="ks-copy"><b class="ks-word">' + lv.word + '</b>' +
          '<span class="ks-count">' + streak + ' in a row</span>' + dots(streak) + '</span>';
      }else{
        if(streak >= 2){
          node = document.createElement('div');
          node.className = 'ks-ended'; node.setAttribute('role', 'status');
          node.textContent = 'Your streak of ' + streak + ' ended. No worries, start a new one!';
        }
        streak = 0;
      }
    }
    if(node){
      var title = fb.querySelector('.fbtitle');
      if(title && title.nextSibling) fb.insertBefore(node, title.nextSibling);
      else if(title) fb.appendChild(node);
      else fb.insertBefore(node, fb.firstChild);
    }
    seenFb = fb.className + '|' + fb.innerHTML;
  }

  function start(){
    var fb = document.getElementById('feedback'); if(!fb) return;
    if(typeof MutationObserver !== 'undefined'){
      new MutationObserver(function(){ try{ handle(); }catch(e){} })
        .observe(fb, {attributes:true, attributeFilter:['class'], childList:true, subtree:false});
    }
    try{ handle(); }catch(e){}
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
