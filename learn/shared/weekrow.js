/* Kids Hub weekly tracker — preview draft (Dec 2026).
   Home page only. Shows, for the current week (Mon–Sun), which days each lesson was done or missed.
   Day letters appear once, as a header over each day column.
   Compact: Maths and English side by side on one row, Memory centred on the row under them.
   Reads the pages' own saved day records only; never writes storage, never syncs. */
(function(){
  'use strict';
  try{
    var path = location.pathname;
    /* home page only: not lesson pages, not game pages, not the cube or review */
    if(!/\/learn\/(index\.html)?$/.test(path)) return;
    var params = new URLSearchParams(location.search);
    var LETTERS = ['M','T','W','T','F','S','S'];
    var NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

    function pad(n){ return (n < 10 ? '0' : '') + n; }
    function ymd(d){ return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
    function sydneyYmd(){
      try{
        var parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
        var g = function(k){ var p = parts.find(function(x){return x.type===k;}); return p ? p.value : ''; };
        var s = g('year') + '-' + g('month') + '-' + g('day');
        if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      }catch(e){}
      return ymd(new Date());
    }
    var qd = params.get('date');
    var TODAY = (qd && /^\d{4}-\d{2}-\d{2}$/.test(qd)) ? qd : sydneyYmd();
    function parseD(s){ var a = s.split('-'); return new Date(+a[0], +a[1]-1, +a[2], 12); }
    function addDays(s, n){ var d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); }
    function dow(s){ return parseD(s).getDay(); }
    var monday = addDays(TODAY, -((dow(TODAY) + 6) % 7));
    var WEEK = []; for(var i=0;i<7;i++) WEEK.push(addDays(monday, i));
    var todayIdx = WEEK.indexOf(TODAY);

    function load(key){ try{ return JSON.parse(localStorage.getItem(key) || 'null'); }catch(e){ return null; } }
    function daysFor(kid, subject){
      var s = load('kidsHub.p.' + kid + '.' + subject);
      if(!s) return {};
      if(subject === 'memory'){ var tr = s.tr && s.tr.main; return (tr && tr.days) || {}; }
      return s.days || {};
    }
    function isDone(days, d){ var r = days[d]; return !!(r && (r.done === undefined ? true : r.done)); }

    function stateOf(days, d){
      if(isDone(days, d)) return 'done';
      if(d < TODAY) return 'missed';
      if(d === TODAY) return 'today';
      return 'future';
    }
    var WORD = {done:'done', missed:'missed', today:'today, not done yet', future:'still to come'};
    var LABEL = {daily:'Maths', english:'English', memory:'Memory'};

    function lettersHTML(){
      var cells = WEEK.map(function(d, i){
        return '<span class="wk-letter' + (d === TODAY ? ' wk-isToday' : '') + '" title="' + NAMES[i] + '">' + LETTERS[i] + '</span>';
      }).join('');
      return '<span class="wk-letters" aria-hidden="true"><span class="wk-label"></span>' + cells + '</span>';
    }

    function rowHTML(days, label){
      var cells = WEEK.map(function(d, i){
        var st = stateOf(days, d);
        return '<span class="wk-day wk-' + st + (d === TODAY ? ' wk-isToday' : '') + '" data-day="' + d + '" title="' + NAMES[i] + ': ' + WORD[st] + '"><i aria-hidden="true"></i></span>';
      }).join('');
      var summary = WEEK.map(function(d, i){ return NAMES[i] + ' ' + WORD[stateOf(days, d)]; }).join(', ');
      return '<span class="wk-row" data-subject="' + label.toLowerCase() + '" role="img" aria-label="' + label + ' this week: ' + summary + '">' +
             '<span class="wk-label">' + label + '</span>' + cells + '</span>';
    }

    var box = document.createElement('div');
    box.id = 'khWeek'; box.className = 'kh-week kh-hub';

    function renderHub(){
      var cur = null; try{ cur = localStorage.getItem('kidsHub.current'); }catch(e){}
      var kidSec = document.getElementById('kid');
      var onKid = kidSec && !kidSec.classList.contains('hidden') && (cur === 'alexia' || cur === 'ethan');
      if(!onKid){ box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      /* day letters once over each day column: Maths and English side by side,
         Memory under Maths so its marks share the same day columns */
      box.innerHTML = '<span class="wk-board">' +
        '<span class="wk-pair wk-heads" aria-hidden="true">' + lettersHTML() + lettersHTML() + '</span>' +
        '<span class="wk-pair">' +
          rowHTML(daysFor(cur, 'daily'), 'Maths') +
          rowHTML(daysFor(cur, 'english'), 'English') +
        '</span>' +
        '<span class="wk-pair wk-memrow">' + rowHTML(daysFor(cur, 'memory'), 'Memory') + '</span>' +
      '</span>';
    }

    function place(){
      var kidSec = document.getElementById('kid');
      var anchor = kidSec && kidSec.querySelector('.who');
      if(anchor && anchor.parentNode){ anchor.parentNode.insertBefore(box, anchor.nextSibling); return true; }
      return false;
    }
    function start(){
      if(!place()) return;
      renderHub();
      if(typeof MutationObserver !== 'undefined'){
        var pending = false;
        var mo = new MutationObserver(function(){ if(pending) return; pending = true; setTimeout(function(){ pending = false; try{ renderHub(); }catch(e){} }, 120); });
        mo.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
      }
      window.addEventListener('pageshow', function(){ try{ renderHub(); }catch(e){} });
      window.addEventListener('storage', function(){ try{ renderHub(); }catch(e){} });
    }
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }catch(e){}
})();
