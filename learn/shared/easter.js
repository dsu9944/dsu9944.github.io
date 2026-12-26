/* Kids Hub Easter eggs — preview draft (Dec 2026). Decorative only:
   never blocks, delays or intercepts answering; no preventDefault/stopPropagation; no storage or network use. */
(function(){
  'use strict';
  try{
    if(/\/cube\//.test(location.pathname)) return; /* leave the Speedcubing page alone */
    var reduce = false;
    try{ reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

    /* (a) Tap the weekly row (or the hub title) 5 times within 3 seconds -> gentle sparkle burst */
    /* the weekly row is not a control, so tapping it never navigates; fall back to the hub/review title */
    var wk = document.getElementById('khWeek');
    var target = (wk && !wk.hidden && wk.querySelector('.wk-row')) ? wk : document.querySelector('body > header h1');
    if(/\/review\//.test(location.pathname)) target = null;
    var taps = 0, first = 0;
    function burst(el){
      if(reduce) return;
      var r = el.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
      var icons = ['✨','⭐','🌟','💫','✨','⭐'];
      for(var i=0;i<14;i++){
        var s = document.createElement('span');
        s.className = 'rf-spark'; s.setAttribute('aria-hidden','true');
        s.textContent = icons[i % icons.length];
        var a = (Math.PI*2*i)/14 + Math.random()*0.3, d = 60 + Math.random()*70;
        s.style.left = cx + 'px'; s.style.top = cy + 'px';
        s.style.setProperty('--dx', Math.round(Math.cos(a)*d) + 'px');
        s.style.setProperty('--dy', Math.round(Math.sin(a)*d + 30) + 'px');
        s.style.setProperty('--rot', Math.round((Math.random()-0.5)*180) + 'deg');
        s.style.animationDelay = Math.round(Math.random()*120) + 'ms';
        document.body.appendChild(s);
        (function(n){ setTimeout(function(){ if(n.parentNode) n.parentNode.removeChild(n); }, 1800); })(s);
      }
    }
    if(target){
      target.addEventListener('click', function(){
        var now = Date.now();
        if(!first || now - first > 3000){ first = now; taps = 0; }
        taps++;
        if(taps >= 5){ taps = 0; first = 0; try{ burst(target); }catch(e){} }
      }, {passive:true});
    }

    /* (b) Tiny seasonal touch: a small sun in the Australian summer holidays (mid-Dec to end of Jan) */
    var hdr = document.querySelector('body > header h1') || document.querySelector('body > header');
    if(hdr){
      var d = new Date(), m = d.getMonth(), day = d.getDate();
      var summer = (m === 11 && day >= 15) || m === 0;
      if(summer && !hdr.querySelector('.rf-season')){
        var s2 = document.createElement('span');
        s2.className = 'rf-season'; s2.setAttribute('aria-hidden','true'); s2.textContent = '\u2600\ufe0f';
        hdr.appendChild(s2);
      }
    }

    /* (c) Lesson-complete surprise: a small badge pops in under the stars on the results screen */
    var res = document.getElementById('results');
    if(res && typeof MutationObserver !== 'undefined'){
      var msgs = ['🌟 Secret star earned!', '🎈 You found a hidden balloon!', '🚀 Bonus rocket boost!', '🦄 A unicorn says well done!', '🐬 A dolphin cheers for you!'];
      var wasHidden = res.classList.contains('hidden');
      var check = function(){
        var hidden = res.classList.contains('hidden');
        if(wasHidden && !hidden){
          setTimeout(function(){
            try{
              var card = res.querySelector('.results') || res;
              if(card.querySelector('.rf-egg-complete')) return;
              var b = document.createElement('div');
              b.className = 'rf-egg-complete'; b.setAttribute('aria-hidden','true');
              b.textContent = msgs[Math.floor(Math.random()*msgs.length)];
              var stars = card.querySelector('.stars');
              if(stars && stars.nextSibling) card.insertBefore(b, stars.nextSibling);
              else if(stars) card.appendChild(b);
              else card.insertBefore(b, card.firstChild);
            }catch(e){}
          }, reduce ? 0 : 700);
        }
        wasHidden = hidden;
      };
      new MutationObserver(check).observe(res, {attributes:true, attributeFilter:['class']});
    }

    /* ---------- more hidden eggs (26 Dec 2026). Same rules: passive listeners only, decorations have
       pointer-events:none, nothing is stored or fetched, and nothing touches answering. ---------- */
    function multiTap(el, n, ms, fn){
      if(!el) return;
      var c = 0, t0 = 0;
      el.addEventListener('click', function(){
        var now = Date.now();
        if(!t0 || now - t0 > ms){ t0 = now; c = 0; }
        c++;
        if(c >= n){ c = 0; t0 = 0; try{ fn(el); }catch(e){} }
      }, {passive:true});
    }
    function later(node, ms){ setTimeout(function(){ if(node && node.parentNode) node.parentNode.removeChild(node); }, ms); }

    /* (d) Tap the small summer sun in the header 3 times -> the sun gives a little spin and a soft glow */
    var sun = hdr && hdr.querySelector('.rf-season');
    if(sun){
      sun.classList.add('rf-sun-tap');
      multiTap(sun, 3, 2500, function(s){
        s.classList.remove('rf-sun-spin'); void s.offsetWidth; s.classList.add('rf-sun-spin');
        setTimeout(function(){ s.classList.remove('rf-sun-spin'); }, 1600);
      });
    }

    /* (e) Tap your avatar on your home page 3 times -> a tiny friend peeks out from behind it and waves */
    var av = document.getElementById('kidAvatar');
    if(av){
      multiTap(av, 3, 2500, function(a){
        var old = a.querySelector('.rf-peek'); if(old) old.parentNode.removeChild(old);
        var p = document.createElement('span');
        p.className = 'rf-peek'; p.setAttribute('aria-hidden','true');
        var hello = (document.getElementById('kidHello') || {}).textContent || '';
        p.textContent = /Alexia/i.test(hello) ? '🦋' : '🐨';
        a.appendChild(p);
        later(p, reduce ? 2200 : 2800);
      });
    }

    /* (f) Tap "Who's playing today?" 3 times -> a shooting star glides across the top of the page */
    var pick = document.querySelector('#picker h2');
    if(pick){
      multiTap(pick, 3, 2500, function(){
        if(document.querySelector('.rf-shoot')) return;
        var st = document.createElement('span');
        st.className = 'rf-shoot'; st.setAttribute('aria-hidden','true');
        document.body.appendChild(st);
        later(st, 2400);
      });
    }

    /* (g) Tap the Parent Review title 3 times -> a small magnifying glass pops up beside it */
    if(/\/review\//.test(location.pathname)){
      var rh = document.querySelector('body > header h1');
      multiTap(rh, 3, 2500, function(h){
        if(h.querySelector('.rf-mag')) return;
        var g = document.createElement('span');
        g.className = 'rf-mag'; g.setAttribute('aria-hidden','true'); g.textContent = '🔍';
        h.appendChild(g);
        later(g, 2400);
      });
    }
  }catch(e){}
})();
