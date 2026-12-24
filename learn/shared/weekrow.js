/* Kids Hub weekly row — preview draft (Dec 2026).
   Shows, for the current week (Mon–Sun), which days each lesson was done or missed.
   Reads the pages' own saved day records only; never writes storage, never syncs. */
(function(){
  'use strict';
  try{
    var path = location.pathname;
    if(/\/cube\//.test(path) || /\/review\//.test(path)) return;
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
    var MARK = {done:'✓', missed:'✕', today:'', future:''};
    var WORD = {done:'done', missed:'missed', today:'today, not done yet', future:'still to come'};

    function rowHTML(days, label){
      var cells = WEEK.map(function(d, i){
        var st = stateOf(days, d);
        return '<span class="wk-day wk-' + st + (d === TODAY ? ' wk-isToday' : '') + '" data-day="' + d + '" title="' + NAMES[i] + ': ' + WORD[st] + '">' +
               '<b>' + LETTERS[i] + '</b><i aria-hidden="true">' + MARK[st] + '</i></span>';
      }).join('');
      var summary = WEEK.map(function(d, i){ return NAMES[i] + ' ' + WORD[stateOf(days, d)]; }).join(', ');
      return '<span class="wk-row"' + (label ? ' data-subject="' + label.toLowerCase() + '"' : '') + ' role="img" aria-label="' + (label ? label + ' this week: ' : 'This week: ') + summary + '">' +
             (label ? '<span class="wk-label">' + label + '</span>' : '') + cells + '</span>';
    }

    function kidFromPath(){
      var m = path.match(/\/(alexia|ethan)\//); if(m) return m[1];
      var p = params.get('player'); if(p === 'alexia' || p === 'ethan') return p;
      return null;
    }

    var mode = null, kid = null, subjects = [];
    if(/\/(daily|english|memory)\/(index\.html)?$/.test(path)){
      mode = 'lesson'; kid = kidFromPath();
      subjects = [/\/daily\//.test(path) ? 'daily' : /\/english\//.test(path) ? 'english' : 'memory'];
    } else if(/\/(alexia|ethan)\/(index\.html)?$/.test(path) || /\/(adding|decimals|data)\/(index\.html)?$/.test(path)){
      mode = 'game'; kid = kidFromPath(); subjects = ['daily','english','memory'];
    } else if(/\/learn\/(index\.html)?$/.test(path)){
      mode = 'hub'; subjects = ['daily','english','memory'];
    }
    if(!mode) return;
    var LABEL = {daily:'Maths', english:'English', memory:'Memory'};

    var box = document.createElement('div');
    box.id = 'khWeek'; box.className = 'kh-week kh-' + mode;

    function renderHub(){
      var cur = null; try{ cur = localStorage.getItem('kidsHub.current'); }catch(e){}
      var kidSec = document.getElementById('kid');
      var onKid = kidSec && !kidSec.classList.contains('hidden') && (cur === 'alexia' || cur === 'ethan');
      if(!onKid){ box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      box.innerHTML = subjects.map(function(s){ return rowHTML(daysFor(cur, s), LABEL[s]); }).join('');
    }
    function render(){
      if(mode === 'hub') return renderHub();
      if(!kid){ box.hidden = true; return; }
      if(mode === 'lesson'){
        var home = document.getElementById('home');
        var onHome = !!(home && !home.classList.contains('hidden'));
        box.hidden = !onHome;
        if(!onHome) return;
        box.innerHTML = rowHTML(daysFor(kid, subjects[0]), '');
      }
      else box.innerHTML = subjects.map(function(s){ return rowHTML(daysFor(kid, s), LABEL[s]); }).join('');
    }

    function place(){
      var header = document.querySelector('body > header');
      if(!header) return false;
      if(mode === 'hub'){
        var kidSec = document.getElementById('kid');
        var anchor = kidSec && kidSec.querySelector('.who');
        if(anchor && anchor.parentNode){ anchor.parentNode.insertBefore(box, anchor.nextSibling); return true; }
      }
      header.parentNode.insertBefore(box, header.nextSibling);
      return true;
    }
    function start(){
      if(!place()) return;
      render();
      /* refresh when progress changes (lesson finished, section shown) */
      if(typeof MutationObserver !== 'undefined'){
        var pending = false;
        var mo = new MutationObserver(function(){ if(pending) return; pending = true; setTimeout(function(){ pending = false; try{ render(); }catch(e){} }, 120); });
        mo.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['class']});
      }
      window.addEventListener('pageshow', function(){ try{ render(); }catch(e){} });
      window.addEventListener('storage', function(){ try{ render(); }catch(e){} });
    }
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }catch(e){}
})();
