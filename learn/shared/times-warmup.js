/* Ethan's multiplication start, preview only.
   About 2 minutes before maths, for a few weeks.
   Method: judge first (know it / work it out), then recall, then a strategy
   built from a fact he already knows, then try again. Missed facts come back
   later in the same few minutes and on later days. */
(function(){
  const KID=/\/alexia\//.test(location.pathname) ? 'alexia' : 'ethan';
  const KEY='kidsHub.p.'+KID+'.timesWarm';
  const FROM='2026-12-24';
  const UNTIL='2027-01-21';
  const LIMIT_MS=120000;
  const FACTS={
    '8x4':{show:'8 × 4',ans:32,how:'Double 8 is 16. Double 16.'},
    '5x6':{show:'5 × 6',ans:30,how:'5 × 5 is 25. Add one more 5.'},
    '6x5':{show:'6 × 5',ans:30,how:'5 × 5 is 25. Add one more 5.'},
    '9x4':{show:'9 × 4',ans:36,how:'10 × 4 is 40. Take away 4.'},
    '9x3':{show:'9 × 3',ans:27,how:'10 × 3 is 30. Take away 3.'},
    '7x6':{show:'7 × 6',ans:42,how:'5 × 6 is 30. 2 × 6 is 12. Add them.'},
    '7x2':{show:'7 × 2',ans:14,how:'Double 7.'},
    'm2x7':{show:'? × 2 = 14',ans:7,how:'What number do you double to get 14?'},
    '8x3':{show:'8 × 3',ans:24,how:'Double 8 is 16. Add another 8.'},
    'm10x3':{show:'? × 10 = 30',ans:3,how:'How many 10s make 30?'},
    '5x5':{show:'5 × 5',ans:25,how:'Count by 5s: 5, 10, 15, 20, 25.'},
    '2x6':{show:'2 × 6',ans:12,how:'Double 6.'},
    '10x4':{show:'10 × 4',ans:40,how:'4 tens is 40.'},
    '4x4':{show:'4 × 4',ans:16,how:'Double 4 is 8. Double 8.'},
    '3x6':{show:'3 × 6',ans:18,how:'Double 6 is 12. Add one more 6.'},
    '6x6':{show:'6 × 6',ans:36,how:'5 × 6 is 30. Add one more 6.'},
    '7x7':{show:'7 × 7',ans:49,how:'5 × 7 is 35. 2 × 7 is 14. Add them.'},
    '8x6':{show:'8 × 6',ans:48,how:'4 × 6 is 24. Double 24.'},
    '8x8':{show:'8 × 8',ans:64,how:'4 × 8 is 32. Double 32.'},
    '9x6':{show:'9 × 6',ans:54,how:'10 × 6 is 60. Take away 6.'}
  };
  const SEED=['8x4','5x6','9x4','9x3','7x6','m2x7','8x3','m10x3'];
  const ANCHOR=['5x5','2x6','10x4','4x4'];
  const ALEXIA={
    '6x4':{show:'6 × 4',ans:24,how:'Double 6 is 12. Double 12.'},
    '5x8':{show:'5 × 8',ans:40,how:'Count by 5s, eight times. Or half of 10 × 8.'},
    '7x3':{show:'7 × 3',ans:21,how:'Double 7 is 14. Add another 7.'},
    '10x7':{show:'10 × 7',ans:70,how:'7 tens is 70.'},
    '4x9':{show:'4 × 9',ans:36,how:'10 × 4 is 40. Take away 4.'},
    '8x2':{show:'8 × 2',ans:16,how:'Double 8.'},
    '9x5':{show:'9 × 5',ans:45,how:'10 × 5 is 50. Take away 5.'},
    '3x8':{show:'3 × 8',ans:24,how:'Double 8 is 16. Add another 8.'},
    '7x8':{show:'7 × 8',ans:56,how:'5 × 8 is 40. 2 × 8 is 16. Add them.'},
    '8x6':{show:'8 × 6',ans:48,how:'4 × 6 is 24. Double 24.'},
    '9x7':{show:'9 × 7',ans:63,how:'10 × 7 is 70. Take away 7.'},
    '6x7':{show:'6 × 7',ans:42,how:'5 × 7 is 35. Add one more 7.'},
    '26x8':{show:'26 × 8',ans:208,how:'20 × 8 is 160. 6 × 8 is 48. Add them.'},
    '60x6':{show:'60 × 6',ans:360,how:'6 × 6 is 36. Then add the zero.'}
  };
  const A_KNOWN=['6x4','5x8','7x3','10x7','4x9','8x2','9x5','3x8'];
  const A_STRETCH=['7x8','8x6','9x7','6x7','26x8','60x6'];

  function today(){
    try{ if(typeof TODAY==='string') return TODAY; }catch(e){}
    const d=new Date();
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function load(){ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } }
  function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }
  function addDays(ymd,n){ const d=new Date(ymd+'T12:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function active(day){ return day>=FROM && day<=UNTIL; }

  function pickAlexia(day, store){
    const facts=store.facts||{};
    const missed=A_STRETCH.filter(id=>facts[id] && facts[id].miss && (!facts[id].due || facts[id].due<=day));
    const stretch=[];
    missed.forEach(id=>stretch.push(id));
    const offset=Math.floor((parseD(day)-parseD(FROM))/86400000) % A_STRETCH.length;
    for(let k=0;k<A_STRETCH.length && stretch.length<2;k++){
      const id=A_STRETCH[(offset+k)%A_STRETCH.length];
      if(stretch.indexOf(id)<0) stretch.push(id);
    }
    const known=[];
    const koff=offset % A_KNOWN.length;
    for(let k=0;k<A_KNOWN.length && known.length<4;k++) known.push(A_KNOWN[(koff+k)%A_KNOWN.length]);
    return known.concat(stretch);
  }
  function parseD(s){ const a=s.split('-'); return new Date(+a[0], +a[1]-1, +a[2], 12); }

  function pick(day, store){
    if(KID==='alexia') return pickAlexia(day, store);
    const facts=store.facts||{};
    const due=[], later=[];
    Object.keys(FACTS).forEach(id=>{
      const f=facts[id];
      if(f && f.due && f.due<=day) due.push(id);
      else if(!f && SEED.indexOf(id)>=0) due.push(id);
    });
    due.sort((a,b)=>SEED.indexOf(a)-SEED.indexOf(b));
    const chosen=[];
    due.forEach(id=>{ if(chosen.length<4 && chosen.indexOf(id)<0) chosen.push(id); });
    ANCHOR.forEach(id=>{ if(chosen.length<6 && chosen.indexOf(id)<0) chosen.push(id); });
    Object.keys(FACTS).forEach(id=>{ if(chosen.length<6 && chosen.indexOf(id)<0) chosen.push(id); });
    return chosen.slice(0,6);
  }

  function ensure(){
    let sec=document.getElementById('timesWarm');
    if(sec) return sec;
    sec=document.createElement('section');
    sec.id='timesWarm';
    sec.className='hidden';
    sec.innerHTML='<div class="card" id="timesWarmCard"></div>';
    const home=document.getElementById('home');
    home.parentNode.insertBefore(sec, home);
    if(!document.getElementById('timesWarmCss')){
      const st=document.createElement('style');
      st.id='timesWarmCss';
      st.textContent=`
#timesWarm .tw{ text-align:center; padding:8px 4px 4px; }
#timesWarm .tw-kicker{ color:var(--rf-muted,#5b6472); font-size:.95rem; margin:0 0 10px; }
#timesWarm .tw-fact{ font-size:3.2rem; font-weight:750; letter-spacing:.5px; margin:8px 0 18px; color:var(--rf-ink,#1d2330); }
#timesWarm .tw-ask{ font-size:1.15rem; margin:0 0 14px; }
#timesWarm .tw-how{ background:var(--soft,#eaf1fe); border-radius:14px; padding:12px 14px; font-size:1.15rem; margin:0 auto 14px; max-width:420px; }
#timesWarm .tw-row{ display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:8px; }
#timesWarm .tw-choice{ min-width:150px; min-height:52px; font-size:1.05rem; }
#timesWarm .tw-ans{ font-size:2.2rem; font-weight:700; min-height:2.6rem; margin:4px 0 10px; }
#timesWarm .tw-note{ margin:12px 0 0; font-size:1.05rem; }
#timesWarm .tw-note.bad{ color:#9a3412; }
#timesWarm .tw-note.ok{ color:#166534; }
#timesWarm .keypad{ margin:8px auto 0; }
`;
      document.head.appendChild(st);
    }
    return sec;
  }

  function showOnly(){
    ['bodyScanGate','home','play','results','review','timesWarm'].forEach(id=>{
      const el=document.getElementById(id);
      if(el) el.classList.toggle('hidden', id!=='timesWarm');
    });
    window.scrollTo(0,0);
  }

  let session=null;

  function start(done){
    const day=today();
    const store=load();
    store.days=store.days||{};
    if(store.days[day] && store.days[day].done){ done(); return; }
    const queue=(store.days[day] && store.days[day].queue && store.days[day].queue.length)
      ? store.days[day].queue.slice()
      : pick(day, store);
    session={day, store, queue, i:0, started:Date.now(), known:0, worked:0, phase:'judge', typed:'', judge:null, retried:false, done};
    store.days[day]={queue:queue.slice(), done:false};
    save(store);
    ensure();
    showOnly();
    render();
  }

  function bank(){ return KID==='alexia' ? ALEXIA : FACTS; }
  function current(){ return bank()[session.queue[session.i]]; }

  function render(){
    const card=document.getElementById('timesWarmCard');
    const f=current();
    if(!f){ finish(); return; }
    const n=session.queue.length;
    const pos=Math.min(session.i+1, n);
    let body=`<div class="tw"><p class="tw-kicker">Multiplication</p><div class="tw-fact">${f.show}</div>`;
    if(session.phase==='judge'){
      body+=`<p class="tw-ask">Before you answer, how will you get it?</p>
        <div class="tw-row">
          <button class="btn tw-choice" type="button" data-judge="know">I know it</button>
          <button class="btn tw-choice" type="button" data-judge="work">I'll work it out</button>
        </div>`;
    } else if(session.phase==='answer' || session.phase==='retry'){
      if(session.phase==='retry' || session.judge==='work'){
        body+=`<div class="tw-how">${f.how}</div>`;
      }
      body+=`<div class="tw-ans" id="twAns">${session.typed||'&nbsp;'}</div>
        <div class="keypad">${[1,2,3,4,5,6,7,8,9,0].map(k=>`<button type="button" data-tw="${k}">${k}</button>`).join('')}<button type="button" data-tw="del" class="wide">⌫ Delete</button></div>
        <div class="tw-row"><button class="btn green" type="button" id="twCheck">Check</button></div>`;
      if(session.note) body+=`<p class="tw-note ${session.noteKind||''}">${session.note}</p>`;
    } else if(session.phase==='ok'){
      body+=`<p class="tw-note ok">${session.note}</p>
        <div class="tw-row"><button class="btn green" type="button" id="twNext">Next</button></div>`;
    }
    body+='</div>';
    card.innerHTML=body;
    card.querySelectorAll('[data-judge]').forEach(b=>b.onclick=()=>{
      session.judge=b.getAttribute('data-judge');
      session.phase='answer'; session.typed=''; session.note='';
      render();
    });
    card.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>{
      const k=b.getAttribute('data-tw');
      if(k==='del') session.typed=session.typed.slice(0,-1);
      else if(session.typed.length<(KID==='alexia'?4:3)) session.typed+=k;
      const el=document.getElementById('twAns');
      if(el) el.textContent=session.typed||' ';
    });
    const chk=document.getElementById('twCheck');
    if(chk) chk.onclick=check;
    const nx=document.getElementById('twNext');
    if(nx) nx.onclick=advance;

    if (!window._twKeydownBound) {
      window._twKeydownBound = true;
      document.addEventListener('keydown', e => {
        const tw = document.getElementById('timesWarm');
        if (!tw || tw.hidden || tw.style.display === 'none' || tw.offsetWidth === 0) return;
        const ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
        if (e.ctrlKey || e.altKey || e.metaKey) return;

        const twAns = document.getElementById('twAns');
        const twCheck = document.getElementById('twCheck');
        const twNext = document.getElementById('twNext');

        const isInputPhase = twAns && twCheck && twCheck.offsetWidth > 0 && twCheck.style.display !== 'none' && !twCheck.disabled;
        const isNextPhase = twNext && twNext.offsetWidth > 0 && twNext.style.display !== 'none' && !twNext.disabled;

        if (e.key === 'Enter') {
          e.preventDefault();
          if (ae && typeof ae.blur === 'function') ae.blur();
          if (isNextPhase) {
            twNext.click();
          } else if (isInputPhase) {
            twCheck.click();
          }
          return;
        }

        if (!isInputPhase) return;

        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          if ((session.typed || '').length < (KID==='alexia'?4:3)) {
            session.typed = (session.typed || '') + e.key;
            twAns.textContent = session.typed || ' ';
          }
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          session.typed = (session.typed || '').slice(0, -1);
          twAns.textContent = session.typed || ' ';
        }
      });
    }
  }

  function record(id, ok, knew){
    const store=session.store;
    store.facts=store.facts||{};
    const f=store.facts[id]||{okDays:[], miss:0};
    if(ok && knew){
      if(f.okDays.indexOf(session.day)<0) f.okDays.push(session.day);
      const gap=f.okDays.length>=2?4:2;
      f.due=addDays(session.day, gap);
    } else if(ok){
      f.due=addDays(session.day, 1);
    } else {
      f.miss=(f.miss||0)+1;
      f.due=addDays(session.day, 1);
    }
    f.last=session.day;
    store.facts[id]=f;
    save(store);
  }

  function check(){
    const f=current();
    if(!session.typed) return;
    const ok=Number(session.typed)===f.ans;
    const id=session.queue[session.i];
    if(ok){
      const knew=session.judge==='know' && !session.retried;
      if(knew) session.known++; else session.worked++;
      record(id, true, knew);
      session.note=knew ? 'Yes. You knew it.' : 'Yes. You worked it out.';
      session.phase='ok';
      render();
      return;
    }
    if(!session.retried){
      session.retried=true;
      record(id, false, false);
      session.note=session.judge==='know' ? 'Not yet. Use this way to work it out.' : 'Not yet. Try this way.';
      session.noteKind='bad';
      session.phase='retry';
      session.typed='';
      if(session.queue.indexOf(id, session.i+1)<0) session.queue.push(id);
      render();
      return;
    }
    session.note='The answer is '+f.ans+'. '+f.how;
    session.noteKind='bad';
    session.phase='ok';
    session.typed='';
    render();
  }

  function advance(){
    session.i++;
    session.phase='judge'; session.typed=''; session.judge=null; session.retried=false; session.note='';
    const elapsed=Date.now()-session.started;
    if(session.i>=session.queue.length || (elapsed>=LIMIT_MS && session.i>=3)){ finish(); return; }
    render();
  }

  function finish(){
    const store=session.store;
    store.days[session.day]={done:true, known:session.known, worked:session.worked};
    save(store);
    const card=document.getElementById('timesWarmCard');
    showOnly();
    card.innerHTML=`<div class="tw">
      <p class="tw-kicker">Multiplication</p>
      <p class="tw-ask">You knew ${session.known}. You worked out ${session.worked}.</p>
      <div class="tw-row"><button class="btn green huge" type="button" id="twGo">Start maths</button></div>
    </div>`;
    const go=document.getElementById('twGo');
    const done=session.done;
    go.onclick=()=>{ document.getElementById('timesWarm').classList.add('hidden'); done(); };
  }

  window.KidsHubTimesWarm={
    shouldRun:function(){
      const day=today();
      if(!active(day)) return false;
      const store=load();
      return !(store.days && store.days[day] && store.days[day].done);
    },
    start:start
  };
})();
