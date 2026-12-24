/* Kids Hub graphics refresh - PREVIEW ONLY (24 Dec 2026).
   Swaps platform emoji used as interface pictures (headers, avatars, cards, buttons, level tiles)
   for one consistent custom SVG icon set (graphics-icons.js, drawn by Gemini).
   Look only: never touches lesson questions, answers, grading, storage or sync.
   Question areas (#stage and anything marked data-gfx-skip) are left exactly as they are. */
(function(){
  'use strict';
  var ICONS = window.KH_GFX_ICONS || {};
  if(!document.body) return;

  var MAP = {
    '\u{1F3AE}':'gamepad', '\u{1F465}':'people', '\u{1F483}':'avatarA', '\u{1F4CB}':'clipboard',
    '\u{1F44B}':'wave', '\u{1F4DA}':'books', '\u{1F4D6}':'openbook', '\u{1F9E0}':'brain',
    '\u{1F9CA}':'cube3d', '\u{1F4CA}':'barchart', '\u{1F9E9}':'puzzle', '\u{1F50E}':'magnifier',
    '\u{1F50D}':'magnifier', '\u2795':'plus', '\u{1F355}':'pizza', '\u270F\uFE0F':'pencil', '\u270F':'pencil',
    '\u2600\uFE0F':'sun', '\u2600':'sun', '\u{1F4C5}':'calendar', '\u{1F3E0}':'home', '\u{1F512}':'lock',
    '\u{1F3C6}':'trophy', '\u25B6\uFE0F':'play', '\u25B6':'play', '\u{1F4A1}':'bulb',
    '\u23F8\uFE0F':'pause', '\u23F8':'pause',
    /* round 2 (gemini-3.5-flash): game pages, memory, parent review */
    '\u{1F3C3}':'runner', '\u{1F5A8}\uFE0F':'printer', '\u{1F5A8}':'printer', '\u{1F500}':'shuffle',
    '\u{1F51F}':'tenframe', '\u{1F9F1}':'bricks', '\u{1F7E7}':'tiles', '\u{1F522}':'numbers',
    '\u{1F5FA}\uFE0F':'map', '\u{1F5FA}':'map', '\u{1F517}':'link', '\u{1F5DD}\uFE0F':'key', '\u{1F5DD}':'key',
    '\u{1F381}':'gift', '\u{1F449}':'point', '\u{1F440}':'eyes', '\u{1F5C2}\uFE0F':'files', '\u{1F5C2}':'files',
    '\u2B07':'download', '\u2B06':'upload', '\u26A1':'bolt', '\u{1F3C1}':'flag',
    '\u{1F468}\u200D\u{1F469}\u200D\u{1F466}':'family', '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}':'family'
  };
  var KEYS = Object.keys(MAP).sort(function(a,b){ return b.length - a.length; });
  var RE = new RegExp('(' + KEYS.map(function(k){ return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\uFE0F?', 'gu');

  var UI = [
    'body > header', 'footer', '#parentReviewLink', '.parentReviewLink',
    '#picker', '#kid',
    'section#home', '#home',
    '#results', '.results',
    '#quitBtn', '#hintBtn', '#checkBtn', '#controls',
    '#medCard', '.kh-parent-skip',
    'main .hero', '.lvl .ic',
    '#worksheet', '.wstool',
    'main details', 'main summary',
    '#walkthrough', '#walkCard', '.filters', '.backup', '#emptyNote', '#modeWalk', '#modeList'
  ].join(',');
  var ALLOW_IN_PLAY = '#controls, #quitBtn, #hintBtn, #checkBtn, .playhead';
  var SKIP = '#stage, #play .card:not(.results), [data-gfx-skip], .kh-gfx, script, style, textarea, input, svg, .wk-day';

  function svgFor(id, cls){
    var s = ICONS[id]; if(!s) return null;
    var span = document.createElement('span');
    span.className = 'kh-gfx kh-gfx-' + cls + ' kh-gfx-' + id;
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = s;
    return span;
  }
  function allowed(node){
    var p = node.parentElement; if(!p) return false;
    if(p.closest(ALLOW_IN_PLAY)) return !p.closest('#stage, [data-gfx-skip]');
    if(p.closest(SKIP)) return false;
    return !!p.closest(UI);
  }
  function kindFor(p){
    if(p.closest('.avatar')) return 'avatar';
    if(p.closest('.ti, .gi, .big, .lvl .ic, .ic')) return 'tile';
    if(p.matches('.rf-season') || p.closest('.rf-season')) return 'season';
    if(p.closest('h1')) return 'title';
    return 'inline';
  }
  function process(root){
    var nodes = [];
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n; while((n = w.nextNode())){ if(n.nodeValue && RE.test(n.nodeValue)) nodes.push(n); RE.lastIndex = 0; }
    nodes.forEach(function(t){
      if(!allowed(t)) return;
      var p = t.parentElement, kind = kindFor(p);
      var parts = t.nodeValue.split(RE);
      var frag = document.createDocumentFragment();
      for(var i=0;i<parts.length;i++){
        var part = parts[i];
        if(i % 2 === 1){
          var id = MAP[part] || MAP[part.replace(/\uFE0F/g,'')];
          var el = id && svgFor(id, kind);
          if(el) frag.appendChild(el); else frag.appendChild(document.createTextNode(part));
        } else if(part){
          frag.appendChild(document.createTextNode(part));
        }
      }
      t.parentNode.replaceChild(frag, t);
    });
  }
  var pending = false;
  function run(){ pending = false; try{ process(document.body); }catch(e){} }
  function schedule(){ if(pending) return; pending = true; (window.requestAnimationFrame || setTimeout)(run, 16); }
  run();
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  window.addEventListener('load', run);
  try{
    new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var m = muts[i];
        if(m.type === 'characterData'){ if(m.target.parentElement && !m.target.parentElement.closest('.kh-gfx')){ schedule(); return; } }
        else { for(var j=0;j<m.addedNodes.length;j++){ var a = m.addedNodes[j]; if(!(a.nodeType===1 && a.classList && a.classList.contains('kh-gfx'))){ schedule(); return; } } }
      }
    }).observe(document.body, {childList:true, subtree:true, characterData:true});
  }catch(e){}
})();
