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
  }catch(e){}
})();
